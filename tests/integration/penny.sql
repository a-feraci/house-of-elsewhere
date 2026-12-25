-- Run together in one transaction with a fixture wallet.
begin;
do $test$
declare
  who uuid; s jsonb; before_ jsonb; machine text; original int; rev uuid;
begin
  if has_function_privilege('anon','public.elsewhere_penny(uuid,text)','execute')
    or not has_function_privilege('authenticated','public.elsewhere_penny(uuid,text)','execute') then
    raise exception 'Unexpected penny privileges';
  end if;
  select user_id into strict who from public.wallets where balance>=3 limit 1 for update;
  perform set_config('request.jwt.claim.sub',who::text,true);
  foreach machine in array array['moon','berry','bell'] loop
    before_:=public.elsewhere_play();
    original:=(before_->>'credits')::int;
    rev:=(before_->>'revision')::uuid;
    s:=public.elsewhere_penny(rev,machine);
    assert jsonb_array_length(s->'penny'->'reels')=3;
    assert (s->>'credits')::int=original-1+(s->'penny'->>'paid')::int;
    assert (s-'credits'-'penny'-'revision')=(before_-'credits'-'revision');
    begin
      perform public.elsewhere_penny(rev,machine);
      raise exception 'Duplicate accepted';
    exception when others then
      if sqlerrm not like 'Reload the wallet%' then raise; end if;
    end;
  end loop;
end;
$test$;
rollback;
