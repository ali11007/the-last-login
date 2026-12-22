# Technical Design Document (TDD) — The Last Login

**Stack Decision (Locked 5-1):** **Three.js + Vite + TypeScript + Lightweight Custom Collision (AABB / Raycast)**  
**Audio Architecture:** **NONE** (strictly zero audio code, zero Web Audio API, zero audio packages).  
**Persistence Architecture:** **NONE** for game progress (refresh/close restarts session).

---

## 1. Dependency Policy & Pre-Install Notice

Per project agreement, **no npm package or external CLI tool will be installed without notifying the project owner beforehand.**

### Planned Core Dependencies (Implementation Phase)
| Package | Purpose | Size Impact |
|---|---|---|
| `three` | 3D WebGL renderer, glTF loader, math, lights, animation mixer | ~160 KB gzipped |
| `@types/three` | TypeScript definitions (devDependency) | 0 KB runtime |
| `vite` | Fast dev server + optimized production bundler (devDependency) | 0 KB runtime |
| `typescript` | Static type safety for state, scenes, terminals, puzzles (devDependency) | 0 KB runtime |

### Optional Tooling (Ask Before Installing)
- `@gltf-transform/cli` — One-command GLB optimization (resize textures, deduplicate, prune unused data) if any CC0 GLB exceeds size budgets.
- **No heavy libraries allowed:** Do **not** add Cannon/Ammo/Rapier physics engines, React/Vue/Angular UI frameworks (vanilla TS + lightweight DOM templates keep bundle tiny and fast), Tone.js/Howler.js, or heavyweight post-processing suites.

---

## 2. Why This Stack Fits Best

1. **Three.js** directly powers GLB loading, cinematic lighting, fog, raycasting, skeletal animation playback (`AnimationMixer`), and fine-grained memory `.dispose()` control across airlock swaps.
2. **TypeScript** eliminates whole classes of silent runtime bugs across scene IDs, flag keys, puzzle definitions, virtual filesystem nodes, and dialogue tone mappings — while keeping AI-assisted edits compact and reliable.
3. **Vite** produces a lean static ES-module bundle suitable for any static browser host with instant HMR during greybox tuning.
4. **Custom Circle-vs-AABB Collision + Raycast Camera** removes ~1–2 MB of WASM physics overhead, guarantees zero tunneling through walls, and reuses the exact wall definitions that render architecture.

---

## 3. Proposed Project Folder Structure

```text
the-last-login/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── docs/
│   ├── ... (all public markdown specs)
│   └── confidential/
│       └── CONFIDENTIAL_ENDING.md
├── public/
│   └── assets/
│       ├── CREDITS.md
│       ├── models/           # char_elliot.glb, prop_*.glb
│       └── textures/         # 512/1024 tiled WebP/PNG
└── src/
    ├── main.ts               # App bootstrap, WebGLRenderer, resize, RAF loop
    ├── core/
    │   ├── GameEngine.ts     # Owns loop, mode machine, delta clamping (dt <= 0.05s)
    │   ├── GameState.ts      # Flags, toneProfile, discoveredClues, activePuzzle
    │   ├── InputManager.ts   # Keyboard, Pointer Lock mouse delta, debounce
    │   └── EventBus.ts       # Tiny typed pub/sub decoupling 3D <-> DOM UI
    ├── graphics/
    │   ├── AssetLoader.ts    # GLB + texture cache, proxy fallback for greybox
    │   ├── SceneManager.ts   # Mounts active scene, airlock preload & dispose
    │   ├── LightingRig.ts    # 1 shadow caster + non-shadow accents + brightness
    │   └── CameraRig.ts      # OTS boom, pitch clamp, raycast wall pull-in
    ├── entities/
    │   ├── PlayerController.ts  # WASD/Shift, sliding AABB collision, anim mixer
    │   └── QwertyProp.ts        # Reused aquarium + procedural swim wobble
    ├── scenes/
    │   ├── SceneBuilder.ts   # Builds modular boxes/planes + AABBs from JSON defs
    │   ├── apartment.ts      # Act I manifest & scene hooks
    │   ├── street.ts         # Act II manifest & scene hooks
    │   ├── office.ts         # Act III manifest, crimson loop preset
    │   └── server.ts         # Act IV manifest, rack sync & blackout sequence
    ├── systems/
    │   ├── InteractionSystem.ts # Range + forward cone picking, prompts
    │   ├── TerminalSystem.ts    # Command parser, Tab autocomplete, host FS
    │   ├── PuzzleSystem.ts      # Progress checks + 3-tier progressive hints
    │   ├── PsychEngine.ts       # Deterministic story-keyed visual anomalies
    │   └── EndingSequence.ts    # Real-time fade/dolly + ending script playback
    ├── data/
    │   ├── dialogue.ts       # Monologue lines, tone variants, 3 choices
    │   ├── terminalData.ts   # Per-host virtual files, clues, puzzle answers
    │   └── assetManifest.ts  # Maps asset IDs to GLB/texture paths + proxy sizes
    ├── ui/
    │   ├── UIManager.ts      # Mounts lightweight HTML/CSS overlays
    │   ├── TitleScreen.ts
    │   ├── HUD.ts
    │   ├── DialogueUI.ts
    │   ├── ClueCardUI.ts
    │   ├── TerminalUI.ts
    │   ├── PauseMenu.ts
    │   └── EndingUI.ts
    ├── utils/
    │   ├── collision.ts      # Circle-vs-AABB resolve & ray-vs-AABB check
    │   └── canvasTextures.ts # Runtime 2D clue/screen/clock texture generator
    └── styles/
        └── main.css
```

---

## 4. Core State Schema (`GameState.ts`)

```ts
export type GameMode =
  | 'TITLE'
  | 'EXPLORING'
  | 'TERMINAL'
  | 'CHOICE'
  | 'PAUSED'
  | 'ENDING_CINEMATIC';

export type SceneId =
  | 'scene_apartment'
  | 'scene_street'
  | 'scene_office'
  | 'scene_server';

export type ToneProfile = 'skeptical' | 'detached' | 'guilty';

export interface GameState {
  mode: GameMode;
  activeScene: SceneId;
  psychLevel: 0 | 1 | 2 | 3;
  toneProfile: ToneProfile;
  choices: Record<string, 1 | 2 | 3>;
  flags: Record<string, boolean>;
  discoveredClues: string[];
  hintTierUsed: Record<string, number>;
  settings: {
    mouseSensitivity: number; // 0.4 - 2.0 (session-only)
    brightness: number;       // 0.8 - 1.4 (session-only)
  };
}
```

- **Reset:** `resetGameState()` returns a fresh clone for `Restart`; refreshing the tab naturally initializes fresh memory.
- **No `localStorage`:** Strict adherence to the no-save requirement.

---

## 5. Scene Lifecycle & Airlock Streaming (`SceneManager.ts`)

1. **Shared Persistent Group:** `char_elliot` (and camera rig) lives in a persistent root group across scenes. `prop_aquarium` is cached in `AssetLoader` as a shared asset so Acts I, III, and IV reuse the exact loaded GLB without re-downloading.
2. **Preload:** Entering a scene kicks off idle background preload of the **next** scene's assets once the player approaches/solves the act puzzle (so by the time they walk into the airlock, assets are already resident or nearly complete).
3. **Swap inside Airlock:**
   - Entry door locks behind player.
   - `await mountScene(nextId)` constructs the new group in `sceneRoot`.
   - Player transform resets cleanly to matching spawn offset inside the airlock exit seam (`seamless visual alignment`).
   - `disposeScene(prevId)` traverses non-shared meshes and calls `geometry.dispose()`, `material.dispose()`, and `texture.dispose()` (disposing textures owned solely by that scene).
   - Exit door opens automatically.
4. **Error Fallback:** If a non-critical GLB fails to fetch, `AssetLoader` logs a warning and falls back to the manifest's typed greybox proxy mesh so gameplay never crashes or soft-locks.

---

## 6. Rendering & Optimization Standards

- **Pixel Ratio Clamp:** `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))` — big GPU win on high-DPI laptops with negligible loss in retro-realistic aesthetic.
- **Color & Tone Mapping:** `renderer.outputColorSpace = THREE.SRGBColorSpace`; `ACESFilmicToneMapping` with exposure driven by `settings.brightness`.
- **Shadows:** `THREE.PCFSoftShadowMap`, max `1` shadow-casting light per scene (`1024×1024`), static shadow map bounds tightened to room size.
- **Draw Call Control:**
  - Merge or `InstancedMesh` repeated elements (`prop_server_rack` rows, cubicle panels, streetlamp posts).
  - Reuse shared `MeshStandardMaterial` instances across modular walls/floors.
- **Delta Clamp:** `const dt = Math.min((now - last) / 1000, 0.05)` prevents huge jumps after tab switching.
- **Zero Audio Enforcement:** No imports matching audio APIs; CI/review check verifies zero `.mp3/.wav/.ogg` files under `public/`.

---

## 7. Confidential Ending Integration Rule

During production implementation, the ending sequence text/timing stored in `docs/confidential/CONFIDENTIAL_ENDING.md` is decoded **only when authoring `src/systems/EndingSequence.ts` / `src/ui/EndingUI.ts`** (the compiled game does **not** need runtime Base64 decoding — plain text inside the ending data module is fine per owner instructions). Build logs, PR notes, and public docs must continue hiding the ending text.
