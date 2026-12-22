# Gameplay Systems Specification — The Last Login

Each system below specifies **entry conditions, runtime behavior, exit conditions, dependencies, and edge/error handling** so it can be implemented directly in TypeScript without guesswork.

---

## 1. Player Mode State Machine (`GameMode`)

```text
TITLE ──(Click PLAY)──► EXPLORING ◄──(ESC / Close)──► TERMINAL
                            │  ▲                         │
                            │  └──(Choice selected)──► CHOICE
                            │  ▲
                            ├──(ESC)──────────────────► PAUSED
                            │
                            └──(ending_triggered)─────► ENDING_CINEMATIC
```

- **Strict input ownership:** Only the active `GameMode` consumes keyboard/mouse events.
- `Pointer Lock` is requested **only** in `EXPLORING` and automatically released in `TITLE`, `TERMINAL`, `CHOICE`, `PAUSED`, and `ENDING_CINEMATIC`.

---

## 2. Movement & Collision System

**Dependencies:** `InputManager`, `SceneManager` (active AABBs), `PlayerController`.

- **Speeds:** Walk = `2.6 m/s`, Run (`Shift`) = `4.4 m/s`. Smooth acceleration/deceleration (`lerp` factor ~`10/s`) so starts/stops feel grounded.
- **Facing:** Character model smoothly turns (`slerp` yaw) toward the movement direction vector relative to active camera yaw.
- **Collision:** Horizontal circle-vs-AABB sliding collision (player radius `0.35m`). Vertical position is fixed to scene floor elevation `y` (elevators/stairs interpolate `y` deterministically inside scripted airlock zones; no jumping or gravity physics needed).
- **Animation Sync:**
  - Speed `< 0.15` → `Idle`
  - Speed `0.15–3.2` → `Walk` (playback rate scaled slightly with speed)
  - Speed `> 3.2` → `Run`
- **Edge Cases:** Holding movement when entering `TERMINAL` / `CHOICE` / `PAUSED` clears active velocity immediately so Elliot never slides while reading.

---

## 3. Over-the-Shoulder Camera System (Locked 2A)

**Dependencies:** `PointerLockControls` (custom lightweight mouse-delta listener), `SceneManager` raycast colliders.

- **Offset (right-shoulder):** Pivot at Elliot's shoulder height (`y = 1.48m`), right offset `+0.52m`, default boom distance `2.4m`.
- **Look Angles:** Yaw `360°` unrestricted; Pitch clamped to `[-40°, +50°]` to prevent flipping or floor clipping.
- **Sensitivity:** Base `0.0022 rad/px`, multiplied by session setting `mouseSensitivity` (`0.4x – 2.0x`, default `1.0x`).
- **Wall-Clip Prevention:** Cast a ray from shoulder pivot toward desired camera position against scene wall AABBs/meshes. If blocked, pull camera forward to `hitDistance - 0.18m` (min `0.65m`).
- **Micro-Feedback (Zero Audio Replacement):**
  - Subtle FOV push when running (`60° → 64°`).
  - Gentle vertical bob on walk/run (tiny amplitude `0.02m` / `0.035m`, zero nausea).
  - Brief soft zoom-in (`2.4m → 1.6m`) when focusing an object or terminal.
- **Pointer Lock Recovery:** If user exits Pointer Lock via browser `ESC` outside terminal, smoothly enter `PAUSED` overlay with a `RESUME` button that re-acquires Pointer Lock on click.

---

## 4. Interaction System

**Dependencies:** Active scene `Interactable[]` registry, `PlayerController`, `HUD`, `GameState`.

- **Detection:** Every frame in `EXPLORING`, check interactables within `maxDistance` (default `2.6m`, doors `2.8m`) and within camera forward cone (`dot > 0.55`). Pick highest score (`dot * 0.6 + (1 - dist/max) * 0.4`).
- **Conditions:** Each interactable has an optional `canInteract(state)` predicate (e.g., locked doors show `[E] Locked — Check Terminal` instead of opening).
- **Visual Highlight:** Target prop receives subtle rim/emissive highlight bump (zero flashing outline spam) + floating prompt `[E] <Verb> <Label>`.
- **Action Types:**
  - `inspect`: Triggers bottom-screen monologue line(s), optionally sets a flag, displays a close-up clue card if text-dense (sticky note / receipt / badge / memo).
  - `choice`: Opens 2–3 bottom-screen options (`1/2/3` or mouse click).
  - `terminal`: Releases Pointer Lock and opens the Hybrid Terminal overlay scoped to that machine's filesystem/host.
  - `switch`: Toggles physical state (`Rack A`, `Rack B`), changes LED emissive color (`amber/blue → green`), sets flag.
  - `door`: Opens if unlocked; otherwise shows brief locked message.
- **Error Handling:** Debounce `E` key (`0.25s`) so rapid pressing never skips dialogue or double-opens terminals.

---

## 5. Dialogue & Choice System (Locked 1A)

**Dependencies:** `dialogue.ts` data tables, `GameState.toneProfile`, `UI`.

- **Display:** Bottom-center text bar, no character portraits, typewriter reveal (`45 chars/sec`; pressing `E`/`Space`/`Click` completes current line immediately or advances to next).
- **Auto-Hold:** Non-blocking ambient lines auto-clear after `max(3.2s, length * 0.055s)`. Important story beats wait for player advance or auto-advance cleanly if configured.
- **Perception Choices:** 3 key prompts (`choice_apt_login`, `choice_str_silhouette`, `choice_off_badge`).
  - Stores choice in `GameState.choices[id]`.
  - Increments affinity count and recalculates `toneProfile` (`'skeptical' | 'detached' | 'guilty'`).
  - Plays a 1-line immediate monologue response matching the chosen tone.
  - Never blocks forward progress and never changes the single ending.

---

## 6. Hybrid Terminal & Hacking System (Locked 2A & 4A)

**Dependencies:** `terminalData.ts` (per-machine virtual filesystem + command scripts), `GameState.flags`, `PsychEngine`.

### 6.1 Core Command Set
| Command | Behavior |
|---|---|
| `help` | Lists commands available on the **current host** only (keeps scope crisp) |
| `ls` / `ls -a` | Lists files (hidden dotfiles like `.last_login` appear with `-a`) |
| `cat <file>` | Prints file contents; logs clue discovery if applicable |
| `grep <term> <file>` | Filters matching lines with amber highlight |
| `decode <file> --key <pin>` | Decodes stub payload if correct physical key is supplied |
| `connect <host>` / `ssh <user>@<host>` | Authenticates to target host using discovered alias/credentials |
| `override --gate <id> --code <pin>` | Unlocks sublevel stairwell gate (`b2`, `7420`) |
| `trace --sync <t1> <t2>` | Final server-room timestamp reconciliation (`02:11`, `02:14`) |
| `whoami` | Standard user check (triggers Act IV unreliable self-typing glitch) |
| `clear` | Clears terminal output buffer |
| `hint` | Prints next progressive hint (max 3 tiers) for active puzzle |
| `exit` | Closes terminal and resumes `EXPLORING` |

### 6.2 Usability & Forgiveness Rules
- **Tab Autocomplete:** Completes commands and visible filenames on current host.
- **Command History:** `↑` / `↓` cycles last 20 entered commands.
- **Flexible Parsing:** Case-insensitive commands; forgiving whitespace; clear inline errors (e.g., `Permission denied: missing --key <PIN>` instead of cryptic failure).
- **No Soft-Locks:** Clues discovered on physical notes can also be reviewed from a small `NOTES` chip inside the terminal header showing exact discovered strings (e.g., `0419`, `07 → 23 → 11`, `**92`, `e_shadow`).
- **Psychological Terminal Hooks:** Selected commands trigger scripted visual glitches (e.g., kiosk flashes `WELCOME BACK, ELLIOT` for `0.4s`; Act IV `whoami` types/backspaces `ellio—` before showing `UNKNOWN` → `RECALL READY`).

---

## 7. Progressive Hint System (Locked 5A)

- Triggered by pressing `H` (outside terminal input focus) or typing `hint` in the terminal.
- Every signature puzzle has **3 ordered hint tiers**:
  1. **Tier 1 (Nudge):** Points to the uninspected room/object area.
  2. **Tier 2 (Mechanism):** Names the command or clue pairing concept.
  3. **Tier 3 (Explicit):** Gives the exact command/code pattern so no player is ever permanently stuck.
- Hint text appears subtly as a muted diagnostic line (`[HINT 1/3] ...`) to preserve atmosphere.

---

## 8. Psychological Events Engine (Locked 4A)

**Dependencies:** `SceneManager`, `LightingController`, `CameraRig`, `TerminalUI`, `GameState`.

A small deterministic event scheduler (NO random spam!) keyed to story flags and gaze checks:

| Event ID | Trigger | Effect |
|---|---|---|
| `psych_apt_clock` | After `apt_checked_pc_intro` | Wall clock canvas flips `02:14 → 02:11` once player looks away; flips back on second glance |
| `psych_apt_qwerty_turn` | Second inspection of Qwerty | Subtle ambient light dip + fish rotation pauses facing camera for `1.2s` |
| `psych_str_silhouette` | Enter `trig_str_silhouette` | Distant hooded mesh appears under lamp; lamp cuts off for `0.6s`; mesh is gone when light returns |
| `psych_str_kiosk_flash` | Solve `puzzle_str_access` | Terminal flashes `WELCOME BACK, ELLIOT` for `0.4s` before replacing with `AUTH OK` |
| `psych_off_tank_echo` | Enter break alcove | Reused `prop_aquarium` GLB appears with faint aqua point light; vanishes after loop |
| `psych_off_crimson_loop` | First pass into `airlock_sublevel` | Lighting flips to dim crimson, wet decal replaces tank, monitor reads `STOP LOOKING AWAY.`, player smoothly repositioned into identical aisle facing back |
| `psych_srv_terminal_glitch` | Run `whoami` in Act IV | Terminal temporarily hijacks input line (self-types, backspaces, resolves to `RECALL READY`) |
| `psych_srv_blackout` | Confirm `EXECUTE FINAL RECALL` | Sequential rack LED shutdown back-to-front → fade to black → `ENDING_CINEMATIC` |

---

## 9. Progression & Airlock Streaming System (Locked 3A)

- **Scene Order:** `['scene_apartment', 'scene_street', 'scene_office', 'scene_server']`.
- **Single Active Scene Rule:** At most **1 primary scene** stays mounted during normal play. During an airlock crossing, the next scene's GLBs/textures preload behind the closed exit door (`await sceneLoader.preload(nextId)`).
- **Commit Trigger:** Once player enters the airlock commit box:
  1. Entry door closes + locks behind player.
  2. Next scene mounts invisibly on the far side of the exit door.
  3. Old scene calls `.dispose()` on geometries, materials, and non-shared textures (shared assets like `prop_aquarium` and `Elliot` stay cached!).
  4. Exit door opens automatically (elevator airlock plays a silent ~4.5s floor tick first).
- **Restart:** Refreshing the page or choosing `Restart` in Pause Menu resets `GameState` completely and reloads `scene_apartment`.
