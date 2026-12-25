# Elsewhere v0.1.1 — Reception prototype

This update contains three source files only:
- src/App.tsx
- src/index.css
- src/world/reception/ReceptionWorld.ts

Install from your project root, after downloading the ZIP to Downloads:
    cd ~/Projects/house-of-elsewhere
    unzip -o ~/Downloads/elsewhere-reception-v0.1.1.zip -d .
    npm run dev

If Terminal displays a localhost URL with /house-of-elsewhere/, use that exact URL.

Controls: WASD or arrow keys, on-screen movement arrows, drag to look, click scene for mouse lock, Escape to release, E or the interaction button by a destination, toggle first/third-person from the toolbar.

The scene is an original procedural 3D blockout with chrome geometry, glowing material accents, concierge, membership kiosk, three arcade cabinet previews, and future doors. No real authentication, game engine/wallet, NPC animation system, or final custom assets yet.

Test npm run lint and npm run build before committing. The Vite bundle-size advisory is expected at this early stage due to Three.js.

The update does not modify package files, Vite settings, Git configuration, or deployment workflow.
