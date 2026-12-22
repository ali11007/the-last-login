# UI / UX Specification — The Last Login

**Visual Aesthetic:** Minimal, sharp, utilitarian dark-mode interface inspired by late-night Linux terminals and monochrome CRT diagnostics. **Zero audio feedback** means every hover, keypress, unlock, choice, and error must show an unmistakable visual response.

---

## 1. Typography & Color Palette

- **UI / Terminal Font:** Monospace system-safe stack (`"JetBrains Mono", "IBM Plex Mono", "Courier New", monospace`) — zero heavy external webfont downloads needed (or 1 tiny self-hosted subset `.woff2` < 40 KB if desired).
- **Body / Monologue Font:** Clean sans-serif (`"Inter", system-ui, sans-serif`) for comfortable reading against dark scenes.

| Token | Hex | Usage |
|---|---|---|
| `--bg-overlay` | `#05070acc` | Semi-transparent backdrop for Terminal / Pause |
| `--panel-border` | `#23303d` | Subtle 1px structural borders |
| `--text-primary` | `#d8e2e8` | Monologue, titles, readable clues |
| `--text-muted` | `#7d8b99` | Hints, secondary metadata, controls |
| `--accent-cyan` | `#5ec4d4` | Interactive prompts, PC focus, active terminal cursor |
| `--accent-amber` | `#d99b43` | Warnings, grep highlights, street kiosk, Rack A |
| `--accent-green` | `#4fbf7c` | Unlocked doors, auth OK, synced nodes |
| `--accent-red` | `#c84b4b` | Locked doors, Act III crimson loop / errors |

---

## 2. Screen & Overlay Specifications

### 2.1 Live 3D Title Screen (`TITLE`)
- **Background:** Real-time rendered `scene_apartment` at low gentle camera drift framing Elliot's lit desk PC (`You need to remember what you did.` blinking softly on the screen) and Qwerty's aqua glow in the distance.
- **Foreground (Left/Lower-Center, unobstructed):**
  - Title: `THE LAST LOGIN` (subtle horizontal scanline shimmer, very restrained)
  - Subtle tagline: `02:11 — SESSION ACTIVE`
  - Buttons: **`PLAY`** (primary) and **`CONTROLS`** (toggles compact key map overlay)
- **Corner note:** `No audio · Desktop keyboard & mouse · Single session (no saves)`
- Clicking **`PLAY`** smoothly eases the camera behind Elliot's shoulder (`~1.2s`), locks the pointer, and begins `EXPLORING`.

### 2.2 Exploration HUD (`EXPLORING`)
Ultra-minimal — no health bars, no compass, no minimap, no quest tracker bloat:
- **Center Reticle:** Tiny 3px translucent dot (`#d8e2e8` at 45% opacity; expands to 6px cyan ring when targeting an interactable).
- **Interaction Prompt (below reticle or lower-center):** `[E] Inspect Sticky Note` / `[E] Use Terminal` / `[E] Open Door (Locked)`.
- **Micro Objective Whisper (top-left, optional/fade-in only after 20s idle or on act start):** e.g., `ACT I — CHECK THE COMPUTER`, fades out after `4s`.
- **Clue Toast (top-right):** Brief subtle chip when discovering a clue: `Clue noted: 0419` (fades after `3.5s`).
- **Hint Key Reminder (bottom-right, very faint):** `[H] Hint` (only shown when a puzzle is active).

### 2.3 Dialogue & Perception Choices (`EXPLORING` / `CHOICE`)
- **Bottom-Center Caption Bar:** Soft bottom gradient vignette (no opaque boxed cartoon speech bubble). Max 2 short lines, readable contrast, max width `680px`.
- **No Portraits:** Pure text with subtle cursor/dash styling.
- **Choice Layout:** When a perception choice opens, 3 crisp selectable rows appear cleanly above the bottom edge:
  ```text
  [1] Someone broke in. Local access.
  [2] Glitch. Bad clock sync. Ignore it.
  [3] My fingers know this terminal better than I do.
  ```
  Selectable by pressing `1 / 2 / 3` or clicking with the unlocked cursor. Selected row flashes cyan briefly (`0.18s`), then collapses.

### 2.4 Close-Up Clue Card (Physical Paper / Badge Inspect)
For text-heavy props (`sticky note`, `receipt`, `badge`, `incident memo`), pressing `E` displays a crisp diegetic card overlay (paper/plastic aesthetic matching the object) so the player can read exact codes effortlessly regardless of screen resolution. Pressing `E` or `ESC` dismisses it and adds the extracted key to the terminal's `NOTES` bar.

### 2.5 Hybrid Terminal Overlay (`TERMINAL`)
- **Visual Style:** Centered dark framed monitor (`min(860px, 88vw) × min(560px, 78vh)`), ultra-subtle CRT vignette & faint scanlines (must never reduce legibility).
- **Header Bar:** Active host (`elliot@localhost`, `kiosk-07@mercer`, `e_shadow@srv-gate`, `root@b2-console`) | `NOTES` chip (expandable drawer showing discovered clue codes) | `[ESC] Exit`.
- **Scrollback Area:** Crisp monospace output; color-coded (`cyan` = command echo, `green` = success, `amber` = highlight/grep/hint, `red` = error/glitch).
- **Input Line:** Prompt (`$ `) + real `<input>` element with blinking block cursor, Tab autocomplete ghost suggestion, and `↑ / ↓` history.
- **Silent Visual Feedback:**
  - Invalid command: tiny `4px` horizontal shake on input line (`0.15s`) + red message.
  - Successful puzzle unlock: green flash border pulse (`0.3s`) + clear status banner.
  - Psychological hijack (`whoami` glitch): simulated typing lock for `~2.2s` showing deliberate backspace/overwrite animation.

### 2.6 Pause & Settings Menu (`PAUSED` via `ESC`)
Minimal centered panel over softly dimmed/blurred live frame:
- **`RESUME`** (re-locks pointer)
- **Mouse Sensitivity** slider (`0.4x – 2.0x`, default `1.0x`, session-only)
- **Brightness / Gamma** slider (`0.8 – 1.4`, default `1.0`, adjusts exposure/filter live so dark rooms remain comfortable on all monitors)
- **Controls Reference** (compact table)
- **`RESTART`** (confirmation prompt: *"Progress is not saved. Restart from beginning?"*)

### 2.7 Ending Transition & Credits (`ENDING_CINEMATIC`)
- All HUD/reticle elements fade out smoothly (`0.5s`) when `ending_triggered` fires.
- Camera push + light shutdown → smooth fade to black (`1.5s`).
- Displays the cinematic ending sequence defined in `docs/confidential/CONFIDENTIAL_ENDING.md` with calm, readable pacing (no rushed auto-scroll).
- Ends with minimal `THE LAST LOGIN` card and a single **`PLAY AGAIN`** button (restarts clean session).

---

## 3. Silent-Game Feedback Mapping (Replacing Audio)

| Event | Audio Equivalent (Forbidden) | Visual Replacement (Required) |
|---|---|---|
| Footsteps / running | Step SFX | Gentle camera bob + subtle FOV shift on `Shift` |
| Interact target in range | Hover tick | Reticle expands to cyan ring + prop rim highlight + `[E]` prompt |
| Door unlocked | Deadbolt clack | LED changes Red → Green + slight door ajar crack / pulse |
| Door locked | Rattle | Brief `2px` door/prompt nudge + red `[E] Locked` tag |
| Terminal keypress / submit | Key click | Instant echoed line + cursor blink reset |
| Wrong command | Error beep | Red border flash + `4px` input shake |
| Clock / Qwerty anomaly | Audio sting | Subtle light dip / shadow shift / 1-frame vignette pulse |
| Elevator moving | Motor hum | Moving floor counter LED (`G→02→04→07`) + tiny camera vibration |
| Game hint available | Chime | Faint `[H] Hint` pulse once after 25s stuck |

---

## 4. Accessibility & Readability Floor
- Minimum UI text size: `14px` (monologue `16–18px`).
- All puzzle clues use text + color (never color alone — e.g., Rack A/B are labeled `02:11` / `02:14` and `SYNCED`).
- Subtle glitch/scanline effects must never strobe faster than `3 Hz` (photosensitivity safety).
- Brightness slider ensures dark retro lighting remains playable on glossy/bright displays.
