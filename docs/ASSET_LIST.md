# Asset List & Priority Inventory — The Last Login

Every visual asset required for the complete game, tagged by priority:
- **P0 (Critical):** Required for core gameplay, story clues, or playable character identity. Game cannot ship without these.
- **P1 (Important):** Strongly establishes *Counter-Strike 1.6* retro-realistic atmosphere and distinct locations.
- **P2 (Polish):** Secondary dressing or subtle environmental detail; safe to replace with simple primitives or defer if budget tightens.

> **Reminder:** Audio assets are **strictly excluded (0 files)**.  
> **Workflow Note:** During Phase 1 (Greybox), every P0/P1 GLB can be represented by a clean primitive proxy through the `AssetLoader` manifest until real CC0/Mixamo GLBs are dropped in.

---

## 1. Characters & Animations

| ID | Asset | Type / Pipeline | Used In | Target Spec | Priority |
|---|---|---|---|---|---|
| `char_elliot` | Elliot Alderson (black hoodie, dark pants/sneakers) | CC0 humanoid GLB + hoodie recolor | All scenes | 4k–8k tris, 1024px diffuse | **P0** |
| `anim_elliot_idle` | Idle breathing loop | Mixamo GLB clip | All scenes | Looping, in-place | **P0** |
| `anim_elliot_walk` | Walk cycle | Mixamo GLB clip | All scenes | Looping, in-place | **P0** |
| `anim_elliot_run` | Run / jog cycle | Mixamo GLB clip | All scenes | Looping, in-place | **P0** |
| `char_silhouette` | Distant hooded figure | Simple dark unlit clone of `char_elliot` (no anim needed) | Act II | Reused mesh, dark material | **P1** |

---

## 2. Hero & Clue-Bearing 3D Props

| ID | Asset | Type / Pipeline | Used In | Target Spec | Priority |
|---|---|---|---|---|---|
| `prop_aquarium` | Glass tank + stand/gravel + **Qwerty** low-poly fish | CC0 GLB or simple Blockbench + procedural swim | Act I, III (echo), IV (echo) | 1.5k–3k tris, reused ×3 | **P0** |
| `prop_desk_pc` | Computer desk, dark chair, CRT/LCD monitor, keyboard, mouse | CC0 low-poly GLB | Act I, Act III (`WS-07-04`) | 800–2.5k tris | **P0** |
| `prop_door_frame` | Interior / security door + frame + LED status quad | Modular / CC0 GLB | All airlocks | 300–800 tris, reused | **P0** |
| `prop_kiosk` | Urban payphone / maintenance utility terminal | CC0 GLB or simple Blockbench | Act II | 500–1.5k tris | **P0** |
| `prop_server_rack` | 42U dark server rack cabinet w/ LED strip plane | CC0 GLB (instanced/reused) | Act IV | 500–1.2k tris, reused ×10–14 | **P0** |
| `prop_srv_console` | Industrial stand-up central terminal console | Reused modified terminal/pedestal GLB | Act IV | 600–1.5k tris | **P0** |
| `prop_badge_prop` | Flat ID keycard (`M.ALDERSON / 704-C`) | Box mesh + Canvas texture | Act III | 12 tris + 256px | **P0** |
| `prop_bed` | Simple studio bed (messy dark blanket) | CC0 GLB | Act I | 500–1.2k tris | **P1** |
| `prop_desk_lamp` | Articulated desk lamp (warm glow anchor) | CC0 GLB | Act I | 300–700 tris | **P1** |
| `prop_wall_clock` | Minimal round/digital wall clock w/ dynamic face canvas | Cylinder + Canvas texture | Act I, Act III | 100 tris + 256px | **P0** |

---

## 3. Environment Dressing Props

| ID | Asset | Type / Pipeline | Used In | Target Spec | Priority |
|---|---|---|---|---|---|
| `prop_office_chair` | Swivel desk chair | CC0 GLB (reused) | Act I, III | 400–1k tris | **P1** |
| `prop_cubicle_panel` | Low fabric office partition | Modular code box + tiled fabric | Act III | 12 tris/panel | **P0** |
| `prop_bookshelf` | Dark narrow shelf + generic books block | CC0 GLB | Act I | 300–900 tris | **P2** |
| `prop_trash_bin` | Metal apartment bin / street dumpster & bin | CC0 GLB | Act I, II | 200–700 tris | **P1** |
| `prop_streetlamp` | NYC-style overhead street lamp post | CC0 GLB (reused) | Act II | 300–800 tris | **P1** |
| `prop_car_sedan` | Dark parked low-poly sedan (road blocker) | CC0 GLB (reused ×2–3) | Act II | 800–2k tris | **P1** |
| `prop_barricade` | Street barrier / chain-link fence gate | CC0 GLB / modular | Act II | 200–600 tris | **P1** |
| `prop_fire_escape` | Facade metal balcony/ladder silhouette | Modular / CC0 GLB | Act II | 400–1k tris | **P2** |
| `prop_break_table` | Minimal steel utility table (holds Qwerty echo) | Simple modular / CC0 GLB | Act III | 150–400 tris | **P1** |
| `prop_elevator_panel` | Floor LED indicator strip (`G → 02 → 04 → 07`) | Plane + Canvas texture | Act II→III airlock | 2 tris + 256px | **P0** |
| `prop_cable_tray` | Overhead wire duct / floor cable bundle | Simple modular boxes/cylinders | Act IV | 100–400 tris | **P2** |
| `prop_clutter_boxes` | Cardboard moving boxes / stacked paper reams | Textured box primitives | Act I, III | 12 tris each | **P2** |
| `prop_mug_cans` | Coffee mug / soda can on desk | CC0 GLB / tiny cylinders | Act I, III | 100–300 tris | **P2** |
| `prop_blinds` | Slatted apartment window blinds | Modular thin planes | Act I | 100–300 tris | **P1** |

---

## 4. Tiled Architecture Textures (`512×512` WebP/PNG — CC0)

| ID | Surface | Used In | Target Size | Priority |
|---|---|---|---|---|
| `tex_apt_plaster` | Scuffed muted dark-grey plaster wall | Act I | 512px | **P0** |
| `tex_apt_wood` | Worn dark hardwood planks | Act I | 512px | **P0** |
| `tex_stair_concrete` | Gritty painted concrete wall/stairs | Airlocks | 512px | **P1** |
| `tex_str_asphalt` | Damp dark cracked asphalt (subtle specular/roughness) | Act II | 512–1024px | **P0** |
| `tex_str_sidewalk` | Wet sidewalk concrete slabs | Act II | 512px | **P1** |
| `tex_str_brick` | Dark aged NYC apartment brick | Act II | 512–1024px | **P0** |
| `tex_off_carpet` | Dark muted commercial carpet tile | Act III | 512px | **P0** |
| `tex_off_ceiling` | Acoustic grid ceiling tile | Act III | 512px | **P1** |
| `tex_off_fabric` | Grey cubicle divider fabric | Act III | 512px | **P1** |
| `tex_srv_floor` | Perforated raised server-room steel tile | Act IV | 512px | **P0** |
| `tex_srv_rack_front` | Blinking server bezel texture (emissive mask) | Act IV | 512px | **P0** |
| `tex_window_city` | Dark tinted city-night silhouette backdrop | Act I, III | 512–1024px | **P1** |

---

## 5. Story-Specific 2D Canvas / Graphic Textures

Generated cleanly via HTML Canvas helper (`src/utils/canvasTextures.ts`) or tiny static PNGs:

| ID | Content | Used In | Size | Priority |
|---|---|---|---|---|
| `gfx_pc_intro` | `"You need to remember what you did."` dark glow | Act I PC | 512×256 | **P0** |
| `gfx_sticky_note` | `"qwerty never forgets — check .hidden"` yellow note | Act I Desk | 256×256 | **P0** |
| `gfx_tank_tag` | `TANK-ID: 0419` taped label | Act I Tank | 256×128 | **P0** |
| `gfx_clock_face` | Dynamic clock renderer (`02:14`, `02:11`, `02:47`) | Act I, III | 256×256 | **P0** |
| `gfx_str_graffiti` | Stenciled relay chalk `07 → 23 → 11` | Act II Alcove | 512×256 | **P0** |
| `gfx_str_deaddrop` | Receipt: `corridor-b.local` / `KEY_TAIL: **92` | Act II Dead drop | 256×384 | **P0** |
| `gfx_str_reflection` | Translucent storefront glass w/ faint fish & `92` | Act II Storefront | 512×512 | **P0** |
| `gfx_off_badge` | Corporate ID: `M.ALDERSON / 704-C` | Act III Reception | 256×384 | **P0** |
| `gfx_off_memo` | Incident memo referencing `reverse(HHMM)` & `SUBLEVEL-B2` | Act III Desk | 512×512 | **P0** |
| `gfx_off_loop_msg` | `"STOP LOOKING AWAY."` red monitor canvas | Act III Loop | 512×256 | **P0** |
| `gfx_off_wet_decal` | Dark damp square decal where aquarium vanished | Act III Loop | 256×256 | **P1** |
| `gfx_srv_rack_a` | `NODE-01: 02:11` label plate | Act IV Rack A | 256×128 | **P0** |
| `gfx_srv_rack_b` | `NODE-02: 02:14` label plate | Act IV Rack B | 256×128 | **P0** |
| `gfx_ny_posters` | Faded dark flyers / subway warning signs | Act II Walls | 256×384 | **P2** |
| `gfx_apt_poster` | Muted minimalist wall poster / band flyer | Act I Wall | 256×384 | **P2** |

---

## 6. Estimated Footprint Summary

| Category | Estimated Size (Compressed) |
|---|---|
| `char_elliot` + 3 Mixamo clips | ~2.5 – 4.5 MB |
| Reusable GLB props (P0 + P1 + P2) | ~6.0 – 14.0 MB |
| Tiled WebP/PNG architecture textures | ~3.0 – 6.0 MB |
| Canvas-generated story graphics | ~0 MB (runtime generated) |
| JS/TS + Three.js + CSS bundle (gzipped) | ~0.2 – 0.4 MB |
| **Total Estimate** | **~12 – 25 MB** *(comfortably inside the 14–38 MB initial target)* |

---

## Implementation Status Note

Currently shipped with **Layer 1 modular code architecture + Layer 2 procedural low-poly geometry (articulated Elliot, Qwerty aquarium with procedural swim, sedans, streetlamps, racks, kiosk, desks) + Layer 3 runtime 512×512 HTML Canvas textures & 2D story graphics** (`dist/` = **684 KB**).

External `.glb` files in `public/assets/models/` remain optional drop-in upgrades (none downloaded yet; see `docs/ASSET_CREDITS.md` and `docs/KNOWN_ISSUES.md` KI-001).

---

## 7. Explicitly Excluded Assets
- **Audio files (`.mp3`, `.wav`, `.ogg`, `.flac`):** 0 files (strict zero-audio policy).
- **4K textures / PBR normal+AO+ORM bloated maps where diffuse+roughness suffices:** Excluded to stay lean.
- **Pre-rendered video cutscenes (`.mp4` / `.webm`):** Excluded; ending is real-time camera/fade + text choreography.
