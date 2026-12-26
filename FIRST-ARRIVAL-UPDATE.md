# The House of Elsewhere — The First Arrival Update

Base commit: e802c9a (original VIP Loop).

## What changed
- A skippable six-stop orientation, selectable for desktop or mobile. Vesper physically walks to a marked point at each stop using the room's collision map. Advance by interacting with the correct person or object, and enter the gaming floor to finish at FateL00p. Start again from Menu → Settings. Completion is browser-local per profile; an unfinished tour restarts after reload.
- Meet Möbius (a living little black cat with blinking/winking eyes and moving tail), Ione in Reception, Cipher in the Gaming Floor and Lumi in Lost & Found. Each has its own 3D body/face or feline model and scripted dialogue.
- Five hotbar slots, auto-assign newly found clues and claimed prizes to empty slots. Assign/clear from Menu → Inventory; 1–5 or tap to equip/put away. Clues open their existing descriptions on equip. Both clues and prizes show in the first/third person model.
- Six additional style sliders (head size, nose projection, mouth width, brow height, iris size, hair length), and Twin tails. Existing save values are preserved, new settings default to neutral.
- VIP bars above reels, character-specific charge motion and mechanical synthesized effects, animated paylines, optional Anomaly 4×4 mode with six paylines and four-corner resonance collectibles. Original 3×4 practice progress is preserved. The expanded mode has its own browser-only balance and bonuses, with no wallet changes. Dev-only forced outcomes for Robot and Orbital charge.
- Responsive HUD and cabinet spacing, including reduced-motion support.

## Scope and next milestones
The 3D human and cat models remain procedural prototypes, not production character assets. NPC dialogue is scripted and limited; full branching relationships, actual elevator animation and server-synced inventory are future work. Both VIP modes are fictional-credit practice only; the original bonus math is not balanced for a persistent economy. Existing Supabase auth and wallet files/logic are unchanged.

## Verify
1. Open the game in a fresh browser tab.
2. Start Desktop or Mobile tour (Menu → Settings can restart it).
3. Interact with the reception desk, Möbius, brass key and membership terminal; enter the cyan gaming floor door and open FateL00p.
4. Press 1 to equip/inspect the key, press 1 again to put it away. Edit slots in Menu → Inventory.
5. Choose Original 3×4 and Anomaly 4×4. In local dev, expand Developer Lab and use Robot charge or Orbital charge.
6. Open Menu → Style to see added controls.

Tests: 25 unit tests passed; lint and production build passed. Browser test walked all six tutorial stages in desktop mode, collected/equipped key, opened cabinet, switched to 4×4 and verified forced Robot charge and resonance. Final compact CSS was adjusted following the browser check; actual mobile devices and audio listening were not verified.

No migrations, dependencies, secrets or environment files are included.
