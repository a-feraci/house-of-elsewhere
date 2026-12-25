# Elsewhere v0.1.2 — Membership terminal
Apply the SQL migration in the **house-of-elsewhere** Supabase project, not the wishlist database. Then fill .env.local with the project URL and sb_publishable_ key; never use a secret key or database password. .env.local is already ignored by Git.

Local:
  cd ~/Projects/house-of-elsewhere
  cp .env.example .env.local
  nano .env.local
  npm run lint
  npm run build
  npm run dev

From the project root, copy SQL for the Supabase SQL Editor:
  pbcopy < supabase/migrations/202612250001_membership.sql

For GitHub Pages, set the two repository variables before pushing the new workflow:
  gh variable set VITE_SUPABASE_URL --body "$(sed -n 's/^VITE_SUPABASE_URL=//p' .env.local)"
  gh variable set VITE_SUPABASE_PUBLISHABLE_KEY --body "$(sed -n 's/^VITE_SUPABASE_PUBLISHABLE_KEY=//p' .env.local)"

Test from the membership kiosk or the GUEST button. Register by email, confirm it and return, choose a unique username, inspect your membership card, sign out, sign back in. The default Supabase SMTP service restricts recipient addresses to the project's team and has a tight send limit; a public launch requires custom SMTP. Leave email confirmation on. SMS and phone authentication are not part of this build.

No real backend has been queried or changed by the code author. The build and lint were tested against a copy of your local project. The migration and end-to-end auth need verification in your newly created project.
