# FateL00p VIP Loop — isolated practice update

Base revision: 99c527a (character studio brows and layout).

Open the FateL00p cabinet on the gaming floor. The VIP Loop practice tab opens by default; standard Practice and Wallet CR tabs still work as before. VIP starts with a separate 222 practice credits, has 5–25 CR stakes, four independently stopping reels, original weighted symbols, five paylines (first two paying lines), free spins, four VIP charge meters, and three fictional collectible token tiers. No wallet calls are made in VIP practice. The balance, charge meters, tokens and free spins are saved only in this browser. Reset is local; forced boards are available only in the Vite development build.

The original reward math is not suitable for a persistent economy as-is. A seeded 100,000-spin simulation at 10 CR yielded 92.85% regular line return before free spins and VIP meter payments. With all bonuses enabled the free-spin queue grew by 38,171; only four paid spins were needed in that run. This is one diagnostic simulation, not an exact theoretical RTP. Do not migrate these settings to the server wallet without balancing and reviewing the bonus recurrence. Existing wallet implementation is unchanged.

Run:
- `node --test tests/unit/*.test.mjs`
- `npm run lint`
- `npm run build`
- `npm run dev`

No Supabase migration, new dependencies, or environment files are included.
