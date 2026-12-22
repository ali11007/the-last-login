# The Last Login

> Working Title — 3D Browser-Based Psychological Thriller  
> Inspired by the atmosphere and themes of *Mr. Robot* (original story, not an adaptation).

---

## Project Snapshot

| Field | Locked Decision |
|---|---|
| **Title** | *The Last Login* (working title) |
| **Platform** | Desktop Web Browser |
| **Genre** | Psychological Thriller |
| **Target Playtime** | 15–30 minutes |
| **Perspective** | Third-Person Over-the-Shoulder (Pointer Lock mouse-look) |
| **Controls** | `WASD` Move · `Mouse` Look · `Shift` Run · `E` Interact · `1/2/3` Choice · `H` Hint · `ESC` Pause |
| **Language** | English (UI, terminal, dialogue, docs) |
| **Audio** | **None (100% silent)** — zero audio system, zero audio assets |
| **Save System** | **None** — refreshing or closing the tab restarts from the beginning |
| **Visual Style** | Retro Realistic / Low Poly with Cinematic Lighting (*Counter-Strike 1.6* fidelity target) |
| **Tech Stack** | Three.js + Vite + TypeScript (strict) + Lightweight Custom AABB / Raycast Collision |
| **Bundle Size** | **684 KB** production `dist/` (~173 KB gzipped) |

---

## Current Phase

**Playable Build Complete — Ready for Interactive Desktop Playtest.**  
All 4 environments (`scene_apartment`, `scene_street`, `scene_office`, `scene_server`), player controller, OTS camera, custom collision, interaction system, hybrid terminal, 4 signature puzzles, 3 perception choices, Qwerty echoes, psychological events, UI screens, and spoiler-isolated cinematic ending are implemented and verified by automated checks (`tsc --noEmit`, `vite build`, headless logic tests, zero-audio/zero-persistence audits, and headless Chrome startup check).

See [PROJECT_ROADMAP.md](docs/PROJECT_ROADMAP.md), [ACCEPTANCE_CRITERIA.md](docs/ACCEPTANCE_CRITERIA.md), [ASSET_CREDITS.md](docs/ASSET_CREDITS.md), and [KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md) for current verification and optional future GLB replacement details.

---

## Quick Start

Requires **Node.js ≥ 20** (tested on Node `v24.16.0`).

```bash
# Install dependencies (already installed if cloning locally)
npm install

# Start development server
npm run dev

# Type-check only
npm run typecheck

# Production build (runs tsc --noEmit && vite build)
npm run build

# Preview production build locally
npm run preview
```

Open the local URL printed by Vite (default `http://localhost:5173`) in a desktop browser with keyboard & mouse.

---

## Premise

Elliot Alderson wakes up in his apartment past midnight. His computer is already powered on, displaying a single line:

```text
You need to remember what you did.
```

The system's `last login` timestamp is from only a few minutes earlier — yet Elliot has no memory of touching the keyboard. Guided by fragments around his apartment, his fish **Qwerty**, and a trail leading out into the empty midnight streets, a corporate office, and a sublevel server room, the player must reconstruct the truth while Elliot's perception steadily unravels.

---

## Documentation Index

| Document | Purpose |
|---|---|
| [GAME_DESIGN_DOCUMENT.md](docs/GAME_DESIGN_DOCUMENT.md) | Master overview, pillars, mechanics, controls, UX, constraints |
| [STORY_AND_NARRATIVE.md](docs/STORY_AND_NARRATIVE.md) | Four-act story structure, timeline, clues, choices, Qwerty echoes |
| [LEVEL_DESIGN.md](docs/LEVEL_DESIGN.md) | Spatial layouts, golden paths, interactables, airlock transitions |
| [GAMEPLAY_SYSTEMS.md](docs/GAMEPLAY_SYSTEMS.md) | Operational specs for movement, camera, terminal, puzzles, psych events |
| [UI_UX_SPECIFICATION.md](docs/UI_UX_SPECIFICATION.md) | Title screen, HUD, dialogue, clue cards, terminal, pause menu, ending |
| [ART_AND_ASSET_GUIDE.md](docs/ART_AND_ASSET_GUIDE.md) | Retro-realistic art direction, 1-shadow-light budget, 3-layer pipeline |
| [ASSET_LIST.md](docs/ASSET_LIST.md) | Complete prioritized asset inventory |
| [ASSET_CREDITS.md](docs/ASSET_CREDITS.md) | Licensing and attribution log |
| [TECHNICAL_DESIGN_DOCUMENT.md](docs/TECHNICAL_DESIGN_DOCUMENT.md) | Architecture, folder layout, scene disposal, optimization |
| [PROJECT_ROADMAP.md](docs/PROJECT_ROADMAP.md) | Milestone & phase status tracker |
| [ACCEPTANCE_CRITERIA.md](docs/ACCEPTANCE_CRITERIA.md) | Testable pass/fail checklists |
| [KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md) | Tracked limitations and follow-up notes |
| `docs/confidential/CONFIDENTIAL_ENDING.md` | **SPOILER-PROTECTED** — Sealed ending specification (never expose in public docs/logs) |
