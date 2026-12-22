# Asset Credits & Licenses — The Last Login

This file tracks the source, license, and attribution status of every asset used in *The Last Login*.

## External Assets

No third-party external `.glb`, image, font, or audio files are currently bundled in this build.

## Procedural / First-Party Assets

All geometry, animations, surface textures, and 2D narrative graphics currently shipped are generated procedurally in TypeScript / HTML5 Canvas as part of the project source code:

| Asset Group | Location | License | Notes |
|---|---|---|---|
| Modular Architecture & Props | `src/scenes/*`, `src/entities/*`, `src/graphics/AssetLoader.ts` | Project Original | Three.js procedural retro-realistic low-poly geometry |
| Tiled Architecture Textures | `src/utils/canvasTextures.ts` | Project Original | Runtime 512×512 Canvas textures (plaster, wood, concrete, asphalt, sidewalk, brick, carpet, ceiling, fabric, steel grating, rack fronts, city backdrop) |
| 2D Story Surfaces & Clues | `src/utils/canvasTextures.ts` | Project Original | Runtime 2D Canvas textures (PC screen, sticky note, tank tag, wall clocks, graffiti, dead-drop receipt, reflection, badge, memo, loop monitor, wet decal, rack labels, posters) |
| UI Typography | `src/styles/main.css` | System Fonts | System-safe monospace & sans-serif stacks (zero external font downloads) |

## Zero-Audio Verification

- Audio files bundled: **0**
- Audio APIs or dependencies: **0**

## Drop-In GLB Replacement Policy

When adding external CC0 or CC-BY `.glb` assets under `public/assets/models/` (such as a Mixamo-rigged Elliot model), verify the license, record source URL, author, license type, and any required attribution here and in `docs/ASSET_LIST.md`.
