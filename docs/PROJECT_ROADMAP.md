# Project Roadmap — The Last Login

**Development Strategy:** Greybox-First → Core Systems → Environments & Procedural Assets → Story & Spoiler-Isolated Ending → Polish & QA.  
**Status Values:** `Not Started` | `In Progress` | `Blocked` | `Completed` | `Needs Review`

---

## Phase Tracking (Synchronized with Implementation)

| Phase | Scope | Status | Notes |
|---|---|---|---|
| **Phase 0 — Project Setup** | Vite + TypeScript strict + Three.js + folder layout + responsive renderer + RAF loop | **Completed** | Installed `three`, `@types/three`, `vite`, `typescript` only (0 audio deps, 0 optional CLIs). |
| **Phase 1 — Core Architecture** | `GameEngine`, `SceneManager`, `AssetLoader`, `InputManager`, `GameState`, `EventBus`, disposal | **Completed** | Strict TypeScript, `dt <= 0.05s` clamp, zero `localStorage`/`sessionStorage`/`IndexedDB`. |
| **Phase 2 — Player Controller** | Articulated Elliot hoodie silhouette, `WASD`, `Shift` run, mouse-look OTS camera, procedural `Idle`/`Walk`/`Run`, collision | **Completed** | Ready for interactive desktop Pointer Lock feel check (`Needs Review` for human playtest). |
| **Phase 3 — Collision & Interaction** | AABB helpers, horizontal circle-vs-AABB sliding, ray-vs-AABB camera pull-in, `InteractionSystem`, `[E]` debounce, prompts | **Completed** | Headless unit checks passed for sliding collision and raycast distance. |
| **Phase 4 — Complete Four-Act Greybox** | `scene_apartment`, `scene_street`, `scene_office`, `scene_server`, airlock transitions, doors, triggers | **Completed** | All 4 spaces connected with one-way airlock disposal and silent elevator (`G → 02 → 04 → 07`). |
| **Phase 5 — Core UI & Gameplay Framework** | Live 3D `TitleScreen`, `HUD`, `DialogueUI`, `ClueCardUI`, `TerminalUI`, `PuzzleSystem` (3-tier hints), `PauseMenu` | **Completed** | Includes Tab autocomplete, history, `NOTES` drawer, sensitivity/brightness sliders, restart confirm. |
| **Phase 6 — Asset Integration** | 3-layer hybrid pipeline: modular code architecture + procedural low-poly models + runtime 512px Canvas textures | **Needs Review** | Procedural assets & 2D Canvas graphics are fully integrated. Optional drop-in Mixamo `char_elliot.glb` / CC0 prop GLBs remain unbundled (`public/assets/models/` is empty; see `ASSET_LIST.md` & `KNOWN_ISSUES.md`). |
| **Phase 7 — Final Environment Production** | Textured retro-realistic *CS 1.6*-style apartment, Mercer St, Floor 07 office, Sublevel B2 server hall, lighting rigs | **Completed** | Enforces 1 shadow-casting light (`1024×1024`) per scene + non-shadow accent pools + `FogExp2`. |
| **Phase 8 — Gameplay Systems** | Object inspection, hybrid terminal hacking, 4 signature puzzles, 3 perception choices, Qwerty echoes, psychological events | **Completed** | All 4 puzzles verified end-to-end via automated headless suite. |
| **Phase 9 — Story Integration & Ending** | Complete sequence, clock shift, street silhouette + kiosk flash, Act III crimson non-Euclidean loop, Act IV `whoami` hijack & blackout, confidential ending | **Completed** | `src/data/endingScript.ts` generated spoiler-isolated from `docs/confidential/CONFIDENTIAL_ENDING.md` without exposing contents in logs/docs. |
| **Phase 10 — Visual Polish & Optimization** | Pixel ratio clamp (`<= 1.5`), `ACESFilmicToneMapping`, disposal cleanup, Qwerty swim drift fix, `dist/` bundle verification | **Completed** | Total production `dist/` = **684 KB** (~173 KB gzipped). |
| **Phase 11 — Testing & Final Delivery** | `tsc --noEmit`, `npm run build`, TC-01/TC-02 static audits, headless logic suite, headless Chrome `dist/` smoke test | **Needs Review** | Automated checks all passed with zero JS errors. Manual desktop cold playthrough (15–30 min Pointer Lock, visual lighting calibration, full ending feel check) remains recommended for the project owner. |

---

## Key Risk Register

| Risk | Likelihood | Mitigation |
|---|---|---|
| Sourcing external CC0 / Mixamo GLBs requires manual login & license check | Active | Procedural articulated Elliot + Qwerty + retro-realistic props ship playable now; drop-in GLB manifest ready under `src/data/assetManifest.ts`. |
| Camera clips into tight apartment/elevator walls | Low | Raycast boom pull-in (`min 0.65m`) + doorways `1.4m` wide. |
| Player gets stuck in terminal puzzles | Low | `NOTES` chip + Tab autocomplete + 3-tier `H`/`hint` system. |
| Accidental ending spoiler during dev | Mitigated | Ending decoded silently into `src/data/endingScript.ts` only; never printed in chat, logs, or public docs. |
