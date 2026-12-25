# Elsewhere v0.1.4 — Wallet & Gaming Floor
Requires the v0.1.3 branding build and the earlier membership migration.

From the existing project root, unzip the patch and copy the migration:
  pbcopy < supabase/migrations/202612250002_wallet.sql

In the House of Elsewhere Supabase SQL Editor (not the wishlist project), paste and run it. The browser never receives a privileged key.

The SQL creates two RLS-protected tables and one narrow authenticated function. It grants a fixed 500 fictional credits once per completed profile, and records the grant atomically. A signed-in player can read only their own wallet and ledger, cannot change balances, and cannot insert ledger entries directly. No real-money transactions.

Run:
  npm run lint
  npm run build
  npm run dev

Verify your existing username is shown and the credit HUD displays 500 CR. Open the wallet to see a Welcome credit entry; refresh and sign out/back in to verify no duplicate welcome credit. Walk to FATE//SYSTEM in reception and interact, or use the Visit gaming floor button. Explore the original cabinet prototypes, then return via the doorway or navigation button.

The cabinet models are previews only; no slot outcomes, spin rewards or bets are implemented yet. The existing FateL00p source should be audited before introducing real simulated spins.

Optional SQL Editor verification after opening the wallet:
  select balance from public.wallets;
  select reason, delta, balance_after from public.wallet_transactions;

This code was built and linted against a copy of your local project. The database migration and browser interactions have not been end-to-end checked against your hosted project.
