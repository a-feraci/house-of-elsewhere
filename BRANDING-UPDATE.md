# Elsewhere v0.1.3 — Official House identity

Brand assets: public/assets/branding/
- elsewhere-mark.svg: standalone transparent orbital-doorway emblem
- elsewhere-wordmark.svg: outlined serif logotype
- elsewhere-lockup.svg: full scalable transparent logo with tagline
- elsewhere-logo-dark.svg: dark background version
- elsewhere-lockup.png: 1360×800 transparent image (email and graphics)
- elsewhere-logo-dark.png: 1360×800 dark background image
- elsewhere-favicon.svg: square browser icon

The original user-approved emblem and wordmark were reconstructed as vectors, based on the supplied reference; proportions have minor refinements. The UI, in-world sign, and membership card now use this identity.

Install in the existing project after applying the v0.1.2 membership update:
  cd ~/Projects/house-of-elsewhere
  unzip -o ~/Downloads/elsewhere-branding-v0.1.3.zip -d .
  npm run lint
  npm run build
  npm run dev

No database schema, keys, player accounts, wallet, or workflow changes.
