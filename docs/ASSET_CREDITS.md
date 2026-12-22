# Asset Credits & Licenses — The Last Login

This file tracks the source, license, and attribution status of every asset used in *The Last Login*.

## External Assets

| Asset ID | File | Source / Origin | License | Notes |
|---|---|---|---|---|
| `char_elliot` | `public/assets/models/char_elliot.glb` | Derived from user-provided `Casual_Hoodie.gltf` (likely Quaternius *Ultimate Animated Character Pack* — **please verify exact source URL & license**) | Verify (CC0 if Quaternius) | Recolored to Elliot's black hoodie palette, trimmed to `Idle` / `Walk` / `Run` / `Interact`, packed to binary `.glb` (`857.9 KB`, `6,206` tris). |

## Procedural / First-Party Assets

All other geometry, animations, surface textures, and 2D narrative graphics currently shipped are generated procedurally in TypeScript / HTML5 Canvas as part of the project source code:

| Asset Group | Location | License | Notes |
|---|---|---|---|
| Modular Architecture & Props | `src/scenes/*`, `src/entities/*`, `src/graphics/AssetLoader.ts` | Project Original | Three.js procedural retro-realistic low-poly geometry |
| Tiled Architecture Textures | `src/utils/canvasTextures.ts` | Project Original | Runtime 512×512 Canvas textures (plaster, wood, concrete, asphalt, sidewalk, brick, carpet, ceiling, fabric, steel grating, rack fronts, city backdrop) |
| 2D Story Surfaces & Clues | `src/utils/canvasTextures.ts` | Project Original | Runtime 2D Canvas textures (PC screen, sticky note, tank tag, wall clocks, graffiti, dead-drop receipt, reflection, badge, memo, loop monitor, wet decal, rack labels, posters) |
| UI Typography | `src/styles/main.css` | System Fonts | System-safe monospace & sans-serif stacks (zero external font downloads) |

## Zero-Audio Verification

- Audio files bundled: **0**
- Audio APIs or dependencies: **0**
