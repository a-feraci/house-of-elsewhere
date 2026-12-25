-- Run in the House of Elsewhere Supabase project after the membership migration.
-- The currency is fictional and cannot be purchased, sold, redeemed, or cashed out.
begin;
create table if not exists public.wallets (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  balance integer not null check (balance >= 0),
  created_at timestamptz not null default now()
);
create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.wallets(user_id) on delete cascade,
  delta integer not null check (delta <> 0),
  balance_after integer not null check (balance_after >= 0),
  reason text not null check (length(reason) between 1 and 100),
  created_at timestamptz not null default now()
);
create index if not exists elsewhere_wallet_transactions_user_time
  on public.wallet_transactions (user_id, created_at desc);
create unique index if not exists elsewhere_welcome_credit_once
  on public.wallet_transactions (user_id) where reason = 'welcome_credit';

alter table public.wallets enable row level security;
alter table public.wallet_transactions enable row level security;
revoke all on table public.wallets, public.wallet_transactions from public, anon, authenticated;
grant select on table public.wallets, public.wallet_transactions to authenticated;

drop policy if exists "Elsewhere members read their wallet" on public.wallets;
create policy "Elsewhere members read their wallet"
  on public.wallets for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Elsewhere members read their ledger" on public.wallet_transactions;
create policy "Elsewhere members read their ledger"
  on public.wallet_transactions for select to authenticated
  using ((select auth.uid()) = user_id);

-- A fixed, one-time 500-credit starting allocation. No client-controlled amounts
-- or target user IDs. The wallet and ledger commit together or both roll back.
create or replace function public.initialize_elsewhere_wallet()
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  current_balance integer;
  created_wallet boolean;
begin
  if caller is null then
    raise exception 'Sign in before opening a wallet' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles p where p.id = caller) then
    raise exception 'Complete membership before opening a wallet' using errcode = '42501';
  end if;

  insert into public.wallets(user_id, balance)
  values (caller, 500)
  on conflict (user_id) do nothing;
  created_wallet := found;

  if created_wallet then
    insert into public.wallet_transactions(user_id, delta, balance_after, reason)
    values (caller, 500, 500, 'welcome_credit');
  end if;

  select w.balance into strict current_balance from public.wallets w where w.user_id = caller;
  return current_balance;
end;
$$;
revoke all on function public.initialize_elsewhere_wallet() from public, anon, authenticated;
grant execute on function public.initialize_elsewhere_wallet() to authenticated;
commit;
