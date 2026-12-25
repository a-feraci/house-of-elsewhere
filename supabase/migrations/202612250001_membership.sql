-- Apply once in the Elsewhere project, NOT the Sugarbyte wishlist database.
begin;
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (username ~ '^[A-Za-z0-9_]{3,24}$'),
  created_at timestamptz not null default now()
);
create unique index if not exists elsewhere_profiles_username_ci
  on public.profiles (lower(username));
alter table public.profiles enable row level security;

-- Keep the client surface narrow even if automatic grants are enabled later.
revoke all on table public.profiles from public, anon, authenticated;
grant select on table public.profiles to authenticated;
grant insert (id, username) on table public.profiles to authenticated;

drop policy if exists "Elsewhere members read their own profile" on public.profiles;
create policy "Elsewhere members read their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Elsewhere members establish their profile" on public.profiles;
create policy "Elsewhere members establish their profile"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);
commit;
