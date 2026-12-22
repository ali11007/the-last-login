# Art & Asset Guide — The Last Login

**Visual Target:** **Retro Realistic / Low Poly with Cinematic Lighting**  
**Quality Benchmark:** *Counter-Strike 1.6* geometry restraint paired with modern moody directional lighting, fog, and crisp 2D surface graphics.  
**Strict Rule:** Realistic dark urban proportions and muted textures — **no** cartoon proportions, **no** vibrant fantasy low-poly shading, **no** flat unlit plastic surfaces.

---

## 1. The 3-Layer Hybrid Pipeline (Locked 1A)

Chosen specifically for **fast build speed, low AI token usage, simple tooling, and small browser download size**.

| Layer | What Goes Here | Tool / Source | Why |
|---|---|---|---|
| **Layer 1: Modular Architecture** | Walls, floors, ceilings, baseboards, cubicle partitions, stairwells, elevator box, server cage frame, asphalt street | Built in Three.js from JSON scene manifests + tiled 512/1024 CC0 textures | Exact match between visuals & collision AABBs; tiny code footprint; nails *CS 1.6* sharp architecture |
| **Layer 2: Character & Key Props** | Elliot (+ Mixamo rig/anims), Qwerty + aquarium, desk, chair, monitor, bed, trash bin, streetlight, parked car, server rack | Free CC0 low-poly `.glb` packs (Quaternius, Kenney, Poly Pizza, Sketchfab CC0) + Mixamo; optional **Blockbench** tweaks | Zero expensive mesh generation in code; fast drop-in via `AssetLoader` keys |
| **Layer 3: Story Surfaces & UI** | Monitor screens, sticky note, receipt, ID badge, incident memo, wall clocks, warning decals, graffiti `07→23→11`, wet puddle/tank outline | HTML `<canvas>` generated textures or tiny PNG/WebP (`256–512px`) | Ultra-low size, razor-sharp readable clues, trivially editable |

**Tooling Policy:** Before installing any external CLI tool or package (e.g., `@gltf-transform/cli` for compressing GLBs), ask the project owner first. **Blockbench** is recommended only if a simple custom retro prop cannot be found cleanly in CC0 packs.

---

## 2. Environment Color & Lighting Direction

Every scene obeys a **1-Shadow-Light Budget**: max **1 real-time shadow-casting light** per scene (1024×1024 shadow map max, tight frustum). All secondary pools use non-shadow `PointLight` (short `distance` + quadratic `decay`) or emissive meshes + soft floor light-pool decals.

| Environment | Base Palette | Key Light (Shadow Caster) | Accent Pools (Non-Shadow) | Fog / Post |
|---|---|---|---|---|
| **Act I: Apartment** | Warm wood `#3a2d24`, cool plaster `#4a4f55`, slate blue shadows `#0e1621` | Cool moonlight directional slicing blinds (`#6d8fb8`) | Desk lamp warm amber (`#d89a56`), PC cyan (`#4cc3d9`), Aquarium aqua (`#3ad0c6`) | Subtle dark room fog |
| **Act II: NY Streets** | Wet asphalt `#171a1f`, aged brick `#4b2f2a`, rusty iron `#2c2e32` | Faint moon/overhead directional (`#455873`) | Sodium streetlamps (`#e08e3f`), alley cool strip (`#88a7a8`), Kiosk amber | `FogExp2` (`#0c1118`, dense enough to hide road ends cleanly) |
| **Act III: Office** | Grey carpet `#2e3238`, cubicle fabric `#464b52`, ceiling tile `#5d6268` | Overhead cold strip directional (`#98adc0`) | `WS-07-04` cyan (`#4cc3d9`), Aquarium aqua (`#3ad0c6`); **Loop Mode:** dim crimson (`#9e2d2d`) | Slight cold haze |
| **Act IV: Server Room** | Dark steel `#181c22`, concrete `#2b2e33`, perforated floor `#20252b` | Cold cage overhead directional (`#89a2b8`) | Console cyan (`#52cde0`), Rack A amber (`#d99b43`), Rack B blue (`#4f83d9`), sync green (`#4fbf7c`) | Tight cold mist near far wall |

**Optional Lightweight Post-Processing:** Keep minimal to protect integrated GPU framerates — simple CSS/WebGL subtle vignette + optional tiny film grain (`opacity ≤ 0.04`). Avoid heavy real-time SSAO or multi-pass bloom unless benchmarked ≥ 55 FPS on modest hardware.

---

## 3. Character & Hero Prop Standards

### 3.1 Elliot Alderson (`char_elliot`)
- **Silhouette Target:** Slim average build, pale skin, short dark hair, **black hoodie** (hood down preferred for cleaner OTS visibility or slightly raised), dark jeans, dark sneakers.
- **Sourcing:** One clean CC0 low-poly humanoid (e.g., Quaternius / Sketchfab CC0 / Ready Player Me export if available, recolored to dark hoodie palette) rigged via **Mixamo**.
- **Required Animations (Embedded in GLB or separate tiny anim GLBs):**
  - `Idle` (subtle breathing weight shift)
  - `Walk` (natural slow urban walk)
  - `Run` (leaned-forward brisk jog)
- **Triangle Budget:** `4,000 – 8,000 tris`.
- **Textures:** Single `512×512` or `1024×1024` diffuse/roughness atlas.

### 3.2 Qwerty & Aquarium (`prop_aquarium`)
- **Design:** Simple rectangular dark-rimmed glass tank (`~0.7m × 0.35m × 0.4m`) on a light-transmissive material (`opacity ~0.25`, cool tint), gravel base, 1–2 tiny low-poly plants, **Qwerty** (small vibrant orange-red betta/goldfish low-poly mesh, ~120 tris).
- **Animation:** Simple procedural swimming figure-eight loop + tail-fin sin-wave wobble in TypeScript (0 animation-clip overhead!).
- **Reuse:** This exact GLB/group is reused in `scene_apartment`, `scene_office` (Act III echo), and `scene_server` (Act IV echo).
- **Triangle Budget:** `1,500 – 3,000 tris` total.

---

## 4. Technical Asset Budgets

| Metric | Target | Hard Ceiling |
|---|---|---|
| Total initial project assets (GLB + textures) | 18–26 MB | **38 MB** |
| Single prop GLB size | 50–400 KB | 1.2 MB |
| Elliot GLB (with 3 anims) | 1–3 MB | 5 MB |
| Active scene visible triangles | ≤ 50,000 tris | **80,000 tris** |
| Standard prop triangles | 300–2,000 tris | 4,000 tris |
| Draw calls per frame | ≤ 70 | **100** |
| Tiled architecture texture size | `512×512` | `1024×1024` |
| Hero / unique texture size | `512×512` | `1024×1024` |
| Texture format | WebP / optimized PNG | Never raw BMP/TGA/4K |
| Shadow map resolution | `1024×1024` (1 light/scene) | `1024×1024` |
| Audio files | **0** | **0** |

---

## 5. Naming, Pivot & Orientation Conventions

- **Format:** Binary `.glb` (glTF 2.0) only.
- **Scale:** Applied in meters (`1.0` = `1m`).
- **Pivot:** Centered horizontally (`X=0, Z=0`), **bottom resting cleanly on `Y=0`** (floor-placed props) so JSON manifests can simply set `y: 0` without manual offset guessing.
- **Forward Direction:** `+Z` forward (or consistent per loader wrapper).
- **Naming:** `snake_case` matching `ASSET_LIST.md` (`prop_desk_pc.glb`, `tex_asphalt_wet.webp`).
- **Licensing:** Only **CC0 / Public Domain** or clearly permissive MIT/CC-BY (recorded in `public/assets/CREDITS.md` during implementation if CC-BY is used).

---

## 6. Greybox-First Visual Upgrade Workflow
1. Build and playtest all 4 acts using colored Three.js primitive placeholders (boxes, cylinders, glowing planes) — **proves scale, sightlines, lighting pools, puzzles, and airlocks fast**.
2. Drop in tiled `512px` textures for immediate *CS 1.6* atmosphere boost.
3. Swap **P0** hero GLBs (Elliot, Aquarium, PC, Server Rack, Kiosk) first.
4. Add **P1** dressing props and **P2** polish decals only if well inside the 38 MB & 60 FPS target.
