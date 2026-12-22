# Drop-In GLB Models — The Last Login

`AssetLoader` reads `manifest.json` once at startup so missing optional models never cause 404 console errors. When an ID is listed in `installed`, the game loads the corresponding `.glb` via Three.js `GLTFLoader` and falls back to procedural geometry if loading fails.

## How to Add a Model

1. Place the optimized `.glb` file in this directory matching the filename in `src/data/assetManifest.ts`.
2. Add its asset ID to `installed` in `manifest.json`, e.g.:
   ```json
   {
     "installed": ["char_elliot", "prop_aquarium"]
   }
   ```
3. Verify the asset license and record source, author, and license in `docs/ASSET_CREDITS.md` and `docs/ASSET_LIST.md`.

## Conventions

- **Scale:** meters (`1 unit = 1m`) — `AssetLoader` also auto-normalizes models with `targetHeight`.
- **Pivot:** centered horizontally (`X = 0, Z = 0`), bottom resting cleanly on `Y = 0`.
- **Forward:** `+Z`.
- **Elliot animations (`char_elliot.glb`):** embed clips named containing `Idle`, `Walk`, and `Run` (case-insensitive), or provide separate clip GLBs (`anim_elliot_idle.glb`, `anim_elliot_walk.glb`, `anim_elliot_run.glb`) and list their IDs in `manifest.json`.
- **Audio:** never include audio files.
