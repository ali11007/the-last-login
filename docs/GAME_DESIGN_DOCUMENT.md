# Game Design Document (GDD) — The Last Login

**Version:** 1.0 (Pre-Implementation Locked Draft)  
**Working Title:** *The Last Login*  
**Language:** English  

---

## 1. High Concept

*The Last Login* is a 15–30 minute, single-session, third-person 3D psychological thriller playable in a desktop web browser. Inspired by the moody, paranoid, tech-grounded tone of *Mr. Robot*, it tells an original midnight mystery starring **Elliot Alderson** and anchored emotionally by his fish, **Qwerty**.

The game is **completely silent**. Tension, pacing, feedback, and narrative dread are delivered exclusively through cinematic lighting, low-poly retro-realistic environments, crisp English writing, visual glitches, subtle spatial anomalies, and hands-on terminal investigation.

---

## 2. Design Pillars

1. **Atmospheric Restraint**  
   Inspired by *Counter-Strike 1.6*'s crisp, grounded architectural simplicity paired with dramatic modern cinematic lighting. No cartoon shading, no fantasy clutter, no jump-scare noise.
2. **Earned Discovery**  
   Players never passively watch a movie. Every beat moves forward because the player inspects rooms, cross-references physical clues, types lightweight terminal commands, and confronts uncanny changes.
3. **Escalating Unreliability**  
   Early anomalies are subtle enough to doubt (a clock three minutes off, a file that shouldn't exist). Later anomalies break physical expectations (reappearing objects, short non-Euclidean loops, unreliable UI/terminal output).
4. **Silent Visual Storytelling**  
   Zero audio means every interaction, warning, transition, and emotional moment must read clearly through light, motion, micro-camera cues, typography, and environmental contrast.
5. **Lean Production & Fast Browser Load**  
   Small footprint (~14–38 MB target), modular code-built architecture, reused CC0 GLBs, and greybox-first iteration keep both performance and development cost low.

---

## 3. Target Audience & Experience Goals

- **Audience:** Fans of psychological thrillers, narrative walking/mystery sims, *Mr. Robot*-style hacker atmosphere, and short indie web experiences.
- **Session Model:** One uninterrupted 15–30 minute sitting on desktop keyboard + mouse. Refreshing or closing the browser restarts from the title screen.
- **Emotional Arc:**  
  `Disorientation (Act I)` → `Paranoid Isolation (Act II)` → `Institutional Dread & Self-Doubt (Act III)` → `Fractured Recognition & Stillness (Act IV → Ending)`

---

## 4. Characters & Key Narrative Anchors

### 4.1 Elliot Alderson (Playable Protagonist)
- **Visual Identity:** Faithful simplified silhouette — pale complexion, short dark hair, **black zip-up hoodie** (hood down/semi-up option documented in `ASSET_LIST.md`), dark pants, dark sneakers.
- **Animation Set:** Minimal Mixamo set — `Idle`, `Walk`, `Run`, plus subtle breathing/head offset via procedural transform when inspecting.
- **Voice (Text Only):** First-person inner monologue at bottom of screen — terse, observant, guarded, occasionally addressing an ambiguous "you" or doubting his own memory.

### 4.2 Qwerty (Fish / Emotional & Psychological Anchor)
- **Physical Home:** Glass aquarium on a stand inside Elliot's apartment (`scene_apartment`).
- **Role:** Both grounding emotional anchor and narrative compass. Inspecting Qwerty unlocks an early clue and anchors Elliot's sense of time.
- **Recurring Presence (Locked 3A):** Reuses the **same aquarium GLB** as an impossible 3D echo later in the story (`scene_office` and `scene_server`), plus a subtle glass/reflection echo in `scene_street`. Zero extra modeling overhead, maximum uncanny payoff.

### 4.3 World Population (Locked 1A)
- Spaces are intentionally **empty and liminal** — it is past midnight.
- No full conversational NPCs exist. At most 1–2 rare, distant, ambiguous human silhouettes appear briefly (e.g., far end of Mercer Street, flickering out of sight behind a corner or glass reflection).

---

## 5. Core Gameplay Loop

```text
Explore Environment
        ↓
Spot Lighting/Visual Cues → Inspect Physical Objects ([E])
        ↓
Read Monologue / Optional Tone Choice / Physical Clues
        ↓
Open Hybrid Terminal / Access Node ([E]) → Run Commands & Cross-Reference Clues
        ↓
Trigger Story State & Psychological Escalation
        ↓
Walk Through Natural Airlock Transition → Next Environment (Old Scene Unloaded)
```

### Four Core Pillars
1. **Exploration:** Controlled, moderately open rooms/blocks. No open world, no dead-end padding.
2. **Hacking (Hybrid Terminal — Locked 2A):** Overlay terminal accepting simple real-feeling commands (`help`, `ls`, `cat`, `grep`, `ssh`, `decode`, `override`, `trace`, `whoami`, `hint`) with Tab autocomplete and physical-world clues.
3. **Psychological Events (Grounded → Uncanny — Locked 4A):** Scripted, narrative-tied visual distortions: timestamp drift, duplicate files, light temperature shifts, distant silhouette, impossible Qwerty tank echoes, one short non-Euclidean hallway loop, and unreliable terminal text.
4. **Dialogue & Choices (Locked 1A):** Bottom-of-screen text with no character portraits. **3 tone/perception choices** shape Elliot's inner monologue, `toneProfile` (`skeptical` | `detached` | `guilty`), and minor optional log flavor — all converging on the single cinematic ending.

---

## 6. World Overview & One-Way Progression (Locked 3A)

| Act | Scene ID | Environment | Target Time | Airlock Exit | Signature Puzzle |
|---|---|---|---|---|---|
| I | `scene_apartment` | Elliot's Apartment | 0–6 min | Dark stairwell | `puzzle_apt_login` |
| II | `scene_street` | New York Streets (Mercer St Block) | 6–12 min | Office rear vestibule & elevator | `puzzle_str_access` |
| III | `scene_office` | Corporate Office (Floor 07) | 12–20 min | Restricted stairwell → B2 corridor | `puzzle_off_pivot` |
| IV | `scene_server` | Server Room (Sublevel B2) | 20–27 min | Mantrap / Cold Aisle → Ending | `puzzle_srv_trace` |

No backtracking between unlocked acts. Once the player walks past an airlock commit plane, the previous scene disposes its geometry/textures from memory to stay lean.

---

## 7. Controls Summary

| Input | Context | Action |
|---|---|---|
| `W / A / S / D` | Exploration | Move relative to camera yaw |
| `Mouse Move` | Exploration (Pointer Lock) | Rotate over-the-shoulder camera |
| `Shift` (hold) | Exploration | Run (faster movement, subtle FOV/bob shift) |
| `E` | Exploration | Interact with highlighted object / door / terminal |
| `1 / 2 / 3` or Click | Choice Prompt | Select tone/perception response |
| `Type + Enter` | Terminal Overlay | Execute command |
| `Tab` | Terminal Overlay | Autocomplete command / filename |
| `↑ / ↓` | Terminal Overlay | Command history |
| `H` | Exploration / Terminal | Request next progressive hint (when puzzle active) |
| `ESC` | Any | Unlock cursor / toggle Pause Menu (or close Terminal if open) |

---

## 8. Ending & Confidentiality Rule

The game concludes with a single **Cinematic Ending** triggered at the end of Act IV (`ending_triggered` → `cinematic_ending`).  
The ending script is stored exclusively in `docs/confidential/CONFIDENTIAL_ENDING.md` in Base64 format. Public documentation never reveals, summarizes, or decodes it.

---

## 9. Explicit Non-Goals & Hard Constraints

- **No Audio:** No Web Audio API, no `<audio>` tags, no SFX, no footsteps, no ambient hum, no music.
- **No Save System:** No game-progress persistence across reloads (`Refresh` = full restart).
- **No Mobile/Touch Support:** Desktop keyboard + mouse only.
- **No Combat / Health / Inventory Grid:** Pure investigative psychological thriller.
- **No Heavy Physics Engine:** Custom AABB + raycast collision only.
- **No Loading Screens Between Acts:** Natural walk-through airlocks perform asynchronous scene swap invisibly.

---

## 10. Locked vs. Proposed Items

| Status | Item |
|---|---|
| **LOCKED** | Title, English language, 15–30 min, 3rd-person OTS Pointer Lock, WASD/Mouse/Shift/E, 4 environments, one-way airlocks, Qwerty 3D echoes, hybrid terminal, 4 signature puzzles, tone choices converging on single ending, grounded→uncanny events, zero audio, no saves, Three.js + Vite + TypeScript + custom collision, 3-layer hybrid assets, live 3D title + ESC menu + progressive hints |
| **PROPOSED (Implementation Default)** | Exact street/office names (`Mercer St`, `Floor 07`, `Sublevel B2`), specific clue strings/PINs (`0419`, `072311`, `7420`), session-only brightness/sensitivity sliders |
| **DEFERRED TO IMPLEMENTATION** | Final CC0 GLB asset URLs, exact pixel/FOV tuning during greybox playtest, isolated continuity pass checking final pre-ending lines against decoded `CONFIDENTIAL_ENDING.md` |
