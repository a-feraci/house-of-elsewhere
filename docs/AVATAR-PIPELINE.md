# Avatar Engine 2.0 — first milestone

## Import an original model
1. Download VRoid Studio from https://vroid.com/en/studio (free, macOS).
2. Create and save your editable source as a .vroid file.
3. Use the top-right export icon > Export VRM. Choose VRM 1.0.
4. Keep the export under 32 MiB. Reduce textures and polygon complexity if needed, especially for mobile.
5. Launch Elsewhere, open Menu > Avatar Lab, and select the exported .vrm.
6. Preview the model, orbit and zoom, test walk and available facial expressions, then click Equip this avatar.
7. Resume the game in third-person view. Test walking, room changes, mirror and dialogue.
8. Restore original avatar in Avatar Lab if the model does not fit. The original Studio appearance remains saved.

Reference: https://vroid.pixiv.help/hc/en-us/articles/15760756822297-I-want-to-learn-more-about-the-VRM-export-feature

## Scope and storage
- The official MIT-licensed @pixiv/three-vrm loader runs locally, loaded only when used.
- Supports embedded binary VRM 0.x and 1.x; no external textures/buffers.
- Imported model bytes stay in IndexedDB, scoped to the current game profile, not sent to Supabase. Browser storage is not permanent; retain the original export. Local imports do not synchronize between devices.
- Original customizable avatar and its existing cloud appearance save are unaffected.
- Imported models retain their own authored meshes, clothing, textures, and expressions. Existing procedural clothing sliders and carry props are not automatically fitted to them. Existing NPCs still use their established characters.
- The locomotion and expression system is an initial procedural pose adapter, not a finished motion-capture animation set.

## Next art milestone
Design one original neutral base character, then one Vesper and Cipher concept.
For eventual modular customization, use a consistent rig with matching bone names and compatible clothing geometry. Author outfit variants, separate accessories, face morph targets and hair spring bones. Build a licensed curated asset catalogue rather than storing every shared model file in account appearance JSON.
Test GPU memory, draw calls, clipping, proportions, frame rate and mobile compatibility before distributing. Only include original or appropriately licensed models and textures in the repository. Keep attribution/license records for third-party assets.
