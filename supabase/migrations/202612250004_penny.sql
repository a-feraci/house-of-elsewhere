-- Add a flat one-credit action without changing open hands or bonus stakes.
begin;
create or replace function public.elsewhere_penny(p_revision uuid,p_game text)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
  who uuid:=auth.uid();
  current_ jsonb; bal integer; rolls integer[]:='{}';
  i integer; k integer; paid integer:=0; title_ text; triple boolean;
begin
  if who is null or p_game is null or p_game not in ('moon','berry','bell') then raise exception 'Invalid machine'; end if;
  -- The existing RPC locks the wallet until the caller transaction ends.
  current_:=public.elsewhere_play();
  if (current_->>'revision')::uuid is distinct from p_revision then raise exception 'Reload the wallet'; end if;
  bal:=(current_->>'credits')::integer;
  if bal<1 then raise exception 'Insufficient credits'; end if;
  for i in 1..3 loop
    loop
      k:=('x'||left(gen_random_uuid()::text,4))::bit(16)::integer;
      exit when k<65535;
    end loop;
    rolls:=array_append(rolls,k%5);
  end loop;
  triple:=rolls[1]=rolls[2] and rolls[2]=rolls[3];
  if p_game='moon' then
    title_:='Moon Milk';
    paid:=case when triple then 12 when rolls[1]=rolls[2] or rolls[2]=rolls[3] or rolls[1]=rolls[3] then 1 else 0 end;
  elsif p_game='berry' then
    title_:='Cherry Hex';
    paid:=case when triple then 10 when cardinality(array_positions(rolls,0))=2 then 5 else 0 end;
  else
    title_:='Bellhop';
    paid:=case when triple and rolls[1]=0 then 40 when rolls[1]=rolls[3] then 3 else 0 end;
  end if;
  insert into public.wallet_transactions(user_id,delta,balance_after,reason,created_at)
    values(who,-1,bal-1,title_||' stake',clock_timestamp());
  bal:=bal-1+paid;
  if paid>0 then
    insert into public.wallet_transactions(user_id,delta,balance_after,reason,created_at)
      values(who,paid,bal,title_||' payout',clock_timestamp());
  end if;
  update public.wallets set balance=bal where user_id=who;
  update public.elsewhere_board set revision=gen_random_uuid() where user_id=who;
  return public.elsewhere_play()||jsonb_build_object('penny',jsonb_build_object('reels',rolls,'paid',paid));
end;
$$;
revoke all on function public.elsewhere_penny(uuid,text) from public,anon,authenticated;
grant execute on function public.elsewhere_penny(uuid,text) to authenticated;
commit;
