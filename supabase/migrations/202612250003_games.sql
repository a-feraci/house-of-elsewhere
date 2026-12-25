-- House of Elsewhere only. Requires the membership and wallet migrations.
begin;
create table if not exists public.elsewhere_board (
  user_id uuid primary key references public.wallets(user_id) on delete cascade,
  revision uuid not null default gen_random_uuid(),
  board jsonb not null default '{"bet":10,"free":0,"drawing":false,"active":false,"held":[],"cards":[],"picks":[],"traps":[],"hits":[],"history":[],"reels":[1,3,0,5,2,4,5,0,3,1,0,2],"result":{"legacy":"Match three or four","neon":"Deal five cards","quantum":"Find the crystals"}}'
);
alter table public.elsewhere_board enable row level security;
revoke all on public.elsewhere_board from public,anon,authenticated;

-- Every action consumes one server-issued revision, scoped to the authenticated player.
-- No caller-supplied awards, hidden cards, balances, or target accounts.
create or replace function public.elsewhere_play(
  p_revision uuid default null, p_game text default 'load',
  p_bet integer default 10, p_index integer default -1
) returns jsonb language plpgsql security definer set search_path=''
as $$
declare
  uid_ uuid:=auth.uid();
  rev uuid; s jsonb; bal integer; cost integer:=0; paid integer:=0;
  b integer; free_ integer; drawing_ boolean; active_ boolean;
  cards integer[]; held integer[]; picks integer[]; traps integer[];
  reels integer[]:='{}'; hits integer[]:='{}'; line_ integer[]; vals integer[];
  i integer; j integer; k integer; sym integer; extra integer:=0;
  ranks integer[]; suits integer; pairs integer; top_ integer; highpair boolean;
  straight boolean; tier integer;
  label_ text; title_ text; done boolean:=false; stake integer;
begin
  if uid_ is null then raise exception 'Sign in first'; end if;
  select balance into bal from public.wallets where user_id=uid_ for update;
  if not found then raise exception 'Open your wallet first'; end if;
  insert into public.elsewhere_board(user_id) values(uid_) on conflict do nothing;
  select revision,board into rev,s from public.elsewhere_board where user_id=uid_;
  if p_game is distinct from 'load' then
    if p_revision is distinct from rev then raise exception 'Round changed. Refresh your wallet.'; end if;
    if p_game is null or p_game not in ('legacy','neon','quantum') or
       p_bet is null or p_bet not in (10,20,50) or p_index is null then
      raise exception 'Invalid action';
    end if;
    b:=(s->>'bet')::int;
    free_:=(s->>'free')::int;
    drawing_:=(s->>'drawing')::boolean;
    active_:=(s->>'active')::boolean;
    if (drawing_ or active_ or free_>0) and b<>p_bet then raise exception 'Stake locked'; end if;
    b:=p_bet;
    title_:=case p_game when 'legacy' then 'FateL00p.exe' when 'neon' then 'Neon Circuit' else 'Quantum Fracture' end;
    if (p_game='legacy' and free_=0) or (p_game='neon' and not drawing_) or
       (p_game='quantum' and not active_) then
      if p_index<>-1 then raise exception 'Start a round first'; end if;
      if bal<b then raise exception 'Insufficient credits'; end if;
      cost:=b;
    end if;
    stake:=case when p_game='legacy' then cost else b end;
    if p_game='legacy' then
      if p_index<>-1 then raise exception 'Invalid spin'; end if;
      for i in 1..12 loop
        -- Discard the last 36 of 65536 equally likely values before taking modulo 100.
        loop
          k:=('x'||left(gen_random_uuid()::text,4))::bit(16)::integer;
          exit when k<65500;
        end loop;
        k:=k%100;
        reels:=array_append(reels,case when k<28 then 0 when k<52 then 1 when k<74 then 2
          when k<90 then 3 when k<98 then 4 else 5 end);
      end loop;
      for i in 1..5 loop
        line_:=case i when 1 then array[1,2,3,4] when 2 then array[5,6,7,8]
          when 3 then array[9,10,11,12] when 4 then array[1,6,11] else array[4,7,10] end;
        sym:=reels[line_[2]];
        if reels[line_[3]]<>sym then continue; end if;
        vals:=array[line_[2],line_[3]];
        if reels[line_[1]]=sym then vals:=array_prepend(line_[1],vals); end if;
        if reels[line_[4]]=sym then vals:=array_append(vals,line_[4]); end if;
        if cardinality(vals)<3 then continue; end if;
        foreach j in array vals loop hits:=array_append(hits,j-1); end loop;
        if cardinality(vals)=4 then
          paid:=paid+b*(array[4,5,6,7,9,16])[sym+1];
          extra:=extra+(array[1,1,1,3,3,5])[sym+1];
        else
          paid:=paid+b*(array[20,22,25,30,40,70])[sym+1]/10;
          extra:=extra+(array[0,0,1,1,1,3])[sym+1];
        end if;
      end loop;
      label_:=case when paid>0 then 'Line win' else 'No match' end||
        case when extra>0 then ' • +'||extra||' free' else '' end;
      s:=s||jsonb_build_object('reels',reels,'hits',hits,'free',greatest(0,free_-1)+extra);
      done:=true;
    elsif p_game='neon' then
      cards:=array(select value::int from jsonb_array_elements_text(s->'cards'));
      held:=array(select value::int from jsonb_array_elements_text(s->'held'));
      if not drawing_ then
        cards:=array(select n from generate_series(0,51) n order by gen_random_uuid() limit 5);
        held:='{}'; drawing_:=true; label_:='Hold cards and draw once';
      elsif p_index between 0 and 4 then
        held:=case when p_index=any(held) then array_remove(held,p_index) else array_append(held,p_index) end;
        label_:='Hold cards and draw once';
      elsif p_index=-1 then
        vals:=array(select n from generate_series(0,51) n where not(n=any(cards)) order by gen_random_uuid() limit 5);
        for i in 1..5 loop
          if not((i-1)=any(held)) then cards[i]:=vals[i]; end if;
        end loop;
        select count(distinct n/13) into suits from unnest(cards) n;
        select array_agg(r order by r),max(cnt),count(*) filter(where cnt=2),bool_or(cnt=2 and r>=9)
          into ranks,top_,pairs,highpair from
          (select n%13 r,count(*) cnt from unnest(cards) n group by 1) q;
        straight:=cardinality(ranks)=5 and (ranks[5]-ranks[1]=4 or ranks=array[0,1,2,3,12]);
        tier:=case when straight and suits=1 and ranks[1]=8 then 9 when straight and suits=1 then 8
          when top_=4 then 7 when top_=3 and pairs=1 then 6 when suits=1 then 5
          when straight then 4 when top_=3 then 3 when pairs=2 then 2 when highpair then 1 else 0 end;
        paid:=b*(array[0,1,2,3,4,6,9,25,50,250])[tier+1];
        label_:=(array['No paying hand','Jacks or better','Two pair','Three of a kind','Straight',
          'Flush','Full house','Four of a kind','Straight flush','Royal flush'])[tier+1];
        done:=true; drawing_:=false;
      else raise exception 'Invalid card'; end if;
      s:=s||jsonb_build_object('cards',cards,'held',held,'drawing',drawing_);
    else
      picks:=array(select value::int from jsonb_array_elements_text(s->'picks'));
      traps:=array(select value::int from jsonb_array_elements_text(s->'traps'));
      if not active_ then
        traps:=array(select n from generate_series(0,11) n order by gen_random_uuid() limit 3);
        picks:='{}'; active_:=true; label_:='Choose a sealed tile';
      elsif p_index=-1 and cardinality(picks)>0 then
        done:=true; label_:='Banked';
      elsif p_index between 0 and 11 and not(p_index=any(picks)) then
        picks:=array_append(picks,p_index);
        if p_index=any(traps) then done:=true; label_:='Fracture • Round lost';
        elsif cardinality(picks)=9 then done:=true; label_:='Perfect sweep';
        else label_:='Safe • Bank or pick again'; end if;
      else raise exception 'Invalid tile or bank'; end if;
      if done and not (picks && traps) then
        paid:=b*(array[12,17,24,36,58,101,202,505,2020])[cardinality(picks)]/10;
      end if;
      s:=s||jsonb_build_object('active',not done,'picks',picks,'traps',traps);
    end if;
    if cost>0 then
      bal:=bal-cost;
      insert into public.wallet_transactions(user_id,delta,balance_after,reason,created_at)
        values(uid_,-cost,bal,title_||' stake',clock_timestamp());
    end if;
    if paid>0 then
      bal:=bal+paid;
      insert into public.wallet_transactions(user_id,delta,balance_after,reason,created_at)
        values(uid_,paid,bal,title_||' payout',clock_timestamp());
    end if;
    update public.wallets set balance=bal where user_id=uid_;
    if done then
      s:=jsonb_set(s,'{history}',(jsonb_build_array(title_||' / '||label_||' / '||
        case when paid>stake then '+' else '' end||(paid-stake)::text||' CR')||(s->'history'))-8);
    end if;
    s:=jsonb_set(s,array['result',p_game],to_jsonb(label_||
      case when paid>0 then ' · '||paid||' CR paid' else '' end));
    s:=s||jsonb_build_object('bet',b);
    rev:=gen_random_uuid();
    update public.elsewhere_board set revision=rev,board=s where user_id=uid_;
  end if;
  if (s->>'active')::boolean then s:=jsonb_set(s,'{traps}','[]'); end if;
  return s||jsonb_build_object('credits',bal,'revision',rev);
end;
$$;
revoke all on function public.elsewhere_play(uuid,text,integer,integer) from public,anon,authenticated;
grant execute on function public.elsewhere_play(uuid,text,integer,integer) to authenticated;
commit;
