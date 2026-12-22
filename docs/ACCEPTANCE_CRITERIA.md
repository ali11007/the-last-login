# Acceptance Criteria — The Last Login

Every criterion below is **binary (Pass / Fail)**. Items verified by automated build, static audit, headless logic suite, or headless Chrome smoke check are marked `[x]`. Items requiring an interactive desktop mouse/keyboard visual playthrough are marked `[ ]` for owner sign-off.

---

## 1. Core Technical & Policy Compliance
- [x] **TC-01 (Zero Audio):** Zero audio files (`.mp3`, `.wav`, `.ogg`, `.flac`, `.m4a`) and zero references to `AudioContext`, `HTMLAudioElement`, Howler, Tone.js, or `<audio>`. *(Verified by grep & find audit.)*
- [x] **TC-02 (No Save System):** Zero writes to `localStorage`, `sessionStorage`, or `IndexedDB`. *(Verified by grep audit.)*
- [x] **TC-03 (TypeScript & Build):** `tsc --noEmit` and `npm run build` succeed with zero errors and valid relative paths in `dist/`. *(Built in 312ms; served HTTP 200.)*
- [x] **TC-04 (Bundle & Asset Budget):** Total shipped `dist/` is **684 KB** (~173 KB gzipped), well under **38 MB** ceiling.
- [ ] **TC-05 (Runtime Performance):** Manual 1080p desktop framerate check (`≤ 100` draw calls, `≤ 80k` tris, max 1 shadow light/scene enforced in `LightingRig.ts`).
- [x] **TC-06 (Spoiler Protection):** Zero decoded text from `docs/confidential/CONFIDENTIAL_ENDING.md` appears in any public doc, README, log, or report.
- [x] **TC-07 (Language):** All visible UI, clues, dialogue, terminal output, and controls are in English.

---

## 2. Controls, Camera & Movement
- [ ] **CM-01:** Interactive desktop check of `WASD` + `Shift` run feel, animation blend, and FOV push.
- [ ] **CM-02:** Interactive desktop check of Pointer Lock right-shoulder mouse look & pitch clamp (`[-40°, +50°]`).
- [x] **CM-03:** Raycast wall-clip pull-in implemented & slab ray-vs-AABB test passed (`raycastAABBs`).
- [ ] **CM-04:** Interactive check of Pointer Lock auto-release/re-acquire across Terminal, Choice, Clue Card, and Pause.
- [x] **CM-05:** Sliding circle-vs-AABB collision test passed (`resolveCircleAABBs`). Full perimeter wall checks in all 4 scenes.
- [x] **CM-06:** `0.25s` `E`-key interaction debounce implemented in `InputManager.ts`.

---

## 3. World Progression & Airlock Streaming
- [ ] **LV-01:** Interactive walkthrough check of Act I → II → III → IV airlock transitions.
- [x] **LV-02:** Previous scene geometries/materials/textures call `.dispose()` on swap inside `SceneManager.ts` + `AssetLoader.ts`.
- [x] **LV-03:** One-way doors close & lock on airlock commit trigger.
- [x] **LV-04:** Act II silent elevator indicator ticks `G → 02 → 04 → 07` with micro-shake.

---

## 4. Hacking Terminal, Puzzles & Hints
- [x] **PZ-01 (Act I — `puzzle_apt_login`):** Verified via headless suite (`ls -a`, `grep 02:11 auth.log`, wrong key rejected, `decode trace_01.b64 --key 0419` unlocks door).
- [x] **PZ-02 (Act II — `puzzle_str_access`):** Verified via headless suite (`connect corridor-b.local --pin 072311 --suffix 92` unlocks service door + flashes `WELCOME BACK, ELLIOT`).
- [x] **PZ-03 (Act III — `puzzle_off_pivot`):** Verified via headless suite (override rejected before SSH; `ssh e_shadow@srv-gate` + `override --gate b2 --code 7420` unlocks stairwell).
- [x] **PZ-04 (Act IV — `puzzle_srv_trace`):** Verified via headless suite (`ls /sessions`, `trace --sync 02:11 02:14`, `whoami` hijack arming recall confirm, `Y` sets `ending_triggered`).
- [x] **PZ-05 (Usability):** Tab autocomplete, `↑/↓` history, `NOTES` drawer, and case-insensitive parsing implemented & tested.
- [x] **PZ-06 (Hints):** 3-tier progressive hints verified for active puzzles (`tier 1 → 2 → 3`).

---

## 5. Narrative, Choices & Psychological Events
- [x] **NR-01:** All 3 perception choices (`choice_apt_login`, `choice_str_silhouette`, `choice_off_badge`) wired to `toneProfile` & monologue variants.
- [x] **NR-02:** Qwerty appears physically in Act I, as storefront reflection echo in Act II, and reused 3D `QwertyProp` in Acts III and IV.
- [x] **NR-03:** Clock shift, silhouette blink + kiosk flash, Act III crimson non-Euclidean loop, and Act IV `whoami` hijack + rack blackout all implemented deterministically.
- [x] **NR-04:** Slow atmospheric pulse/flicker frequencies stay well below `3 Hz`.

---

## 6. UI/UX & Silent Feedback
- [x] **UX-01:** Live 3D Title Screen verified in headless Chrome (`THE LAST LOGIN`, `PLAY`, `CONTROLS`, Three.js r188 canvas rendered with zero JS errors).
- [ ] **UX-02:** Interactive desktop check of Pause Menu sliders (Mouse Sensitivity & Brightness/Exposure) and Restart confirmation.
- [x] **UX-03:** Visual feedback implemented for locked/unlocked doors, hover prompts, invalid command shake, green unlock flash, and clue toasts.
- [ ] **UX-04:** Visual inspection of Clue Cards (`sticky`, `receipt`, `badge`, `memo`) at `1280×720` and `1920×1080`.
- [ ] **UX-05:** Full interactive playthrough through ending sequence & `PLAY AGAIN` session reset.
