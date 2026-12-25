-- Run as a single transaction in a test project with a fresh fixture wallet.
begin;
do $test$
declare
  member_id uuid; s jsonb; original integer; r uuid; n int;
begin
  if has_table_privilege('authenticated','public.elsewhere_board','SELECT')
    or has_function_privilege('anon','public.elsewhere_play(uuid,text,integer,integer)','execute') then
    raise exception 'Unexpected privileges';
  end if;
  select user_id,balance into strict member_id,original from public.wallets limit 1 for update;
  perform set_config('request.jwt.claim.sub',member_id::text,true);
  update public.wallets set balance=500 where user_id=member_id;
  s:=public.elsewhere_play();
  r:=(s->>'revision')::uuid;
  s:=public.elsewhere_play(r,'neon',10,-1);
  assert (s->>'credits')::int=490 and jsonb_array_length(s->'cards')=5;
  begin
    perform public.elsewhere_play(r,'neon',10,-1);
    raise exception 'Replay accepted';
  exception when others then
    if sqlerrm not like 'Round changed%' then raise; end if;
  end;
  s:=public.elsewhere_play((s->>'revision')::uuid,'neon',10,0);
  n:=(s->'cards'->>0)::int;
  s:=public.elsewhere_play((s->>'revision')::uuid,'neon',10,-1);
  assert (s->'cards'->>0)::int=n and not (s->>'drawing')::boolean;
  s:=public.elsewhere_play((s->>'revision')::uuid,'quantum',10,-1);
  assert s->'traps'='[]'::jsonb;
  select i into n from generate_series(0,11) i where not exists
    (select 1 from public.elsewhere_board where user_id=member_id and board->'traps' @> jsonb_build_array(i)) limit 1;
  s:=public.elsewhere_play((s->>'revision')::uuid,'quantum',10,n);
  n:=(s->>'credits')::int;
  s:=public.elsewhere_play((s->>'revision')::uuid,'quantum',10,-1);
  assert (s->>'credits')::int=n+12;
  s:=public.elsewhere_play((s->>'revision')::uuid,'legacy',10,-1);
  assert jsonb_array_length(s->'reels')=12 and (s->>'credits')::int=(select balance from public.wallets where user_id=member_id);
end;
$test$;
rollback;
