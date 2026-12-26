-- Apply in the House of Elsewhere Supabase project. Account cosmetics only.
begin;
create table if not exists public.avatar_appearances (
 user_id uuid primary key references auth.users(id) on delete cascade,
 appearance jsonb not null check (jsonb_typeof(appearance)='object' and octet_length(appearance::text)<=16384)
);
alter table public.avatar_appearances enable row level security;
revoke all on public.avatar_appearances from public, anon, authenticated;
grant select, insert, update on public.avatar_appearances to authenticated;
drop policy if exists "Read own avatar" on public.avatar_appearances;
create policy "Read own avatar" on public.avatar_appearances for select to authenticated using ((select auth.uid())=user_id);
drop policy if exists "Insert own avatar" on public.avatar_appearances;
create policy "Insert own avatar" on public.avatar_appearances for insert to authenticated with check ((select auth.uid())=user_id);
drop policy if exists "Update own avatar" on public.avatar_appearances;
create policy "Update own avatar" on public.avatar_appearances for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
commit;
