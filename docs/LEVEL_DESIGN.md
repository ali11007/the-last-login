# Level Design Specification — The Last Login

All spatial coordinates use **meters** (`1 unit = 1m`, Right-Handed Y-Up, player height ≈ `1.75m`, collision capsule/AABB radius `0.35m`, doorway clear width ≥ `1.2m`). Every environment follows **one-way forward airlock progression** (Locked 3A) and is constructed primarily from **modular code geometry + tiled textures** with **CC0 GLB prop dressing**.

---

## Global Spatial & Sightline Rules
- **Lighting guides the eye:** Every primary objective (PC, Aquarium, Kiosk, Workstation, Server Console, Airlock Exit) sits under a distinct accent light pool (cyan, aqua, amber, or green LED).
- **Zero invisible walls in open space:** Boundaries are justified by locked doors, stacked boxes, construction barricades, parked cars, glass partitions, or fenced cages.
- **Airlock Commit Rule:** An airlock contains two doors (`Entry Door` → `Commit Trigger` → `Exit Door`). Walking past `Commit Trigger` closes and locks the entry door visually, swaps the next scene asynchronously behind the closed exit door, disposes the previous scene, and unlocks the exit door automatically (no loading bar).

---

## 1. Act I — Elliot's Apartment (`scene_apartment`)

**Footprint:** ~`9m × 7m` main studio + `3m × 3m` entry hallway/bathroom alcove (closed door) + `airlock_stairwell` (`3m × 4m`).  
**Visual Theme:** Cramped Brooklyn studio past midnight. Scuffed plaster walls, dark worn hardwood floor, slatted blinds cutting blue streetlight slices.

```text
+-----------------------------------+
| [Blinds/Window]     [Aquarium]    |
|   Blue Moon Glow      Qwerty      |
|                                   |
| [Desk + PC]   [Chair]    [Bed]    |
|  Sticky Note             (Spawn)  |
|  (Cyan Glow)                      |
|                      [Clock 02:14]|
|       [Bookshelf / Trash]         |
|                          [Closed] |
|  [Apt Door + LED]        [Bath]   |
+---------|  |----------------------+
          |  | airlock_stairwell
          v  v (commit → load scene_street)
```

| Object ID | Type | Position Role | Interaction / Clue |
|---|---|---|---|
| `spawn_apt` | Spawn | Beside bed, facing PC glow | Starts facing desk so opening sightline is unmistakable |
| `obj_apt_pc` | Interactable (Terminal) | Desk center, cyan pool | Intro message → `choice_apt_login` → `puzzle_apt_login` |
| `obj_apt_sticky` | Interactable (Inspect) | Edge of desk / lamp pool | Reads `"qwerty never forgets — check .hidden"` |
| `obj_apt_qwerty` | Interactable (Inspect) | Side table/stand, aqua pool | Emotional beat + tag `TANK-ID: 0419` |
| `obj_apt_clock` | Ambient / Dynamic | Wall opposite desk | Psychological shift `02:14 → 02:11 → 02:14` |
| `obj_apt_bed` | Optional Flavor | Spawn corner | Short monologue (*"Still warm. Like I just got up."*) |
| `door_apt_exit` | Airlock Trigger | South wall | Unlocks on `apt_puzzle_solved` (LED red → green) |

**Pacing Check:** Player can inspect all items in 15–25 seconds of walking. No tight maze corners that trap the third-person camera.

---

## 2. Act II — New York Streets (`scene_street`)

**Footprint:** L-shaped enclosed city block: main street `36m × 10m` + narrow service alcove `6m × 8m` + `airlock_lobby` (`3m × 3m` vestibule + `2.5m × 2.5m` elevator).  
**Visual Theme:** Damp post-midnight Mercer Street. Wet-look dark asphalt, brick facades, fire escapes, sodium-orange streetlamps, parked low-poly cars sealing road ends, distant fog fading ends into darkness.

```text
[Barricade / Parked Car — West End]
=========================================================
  [Brick Facades]   [Storefront Glass]   [Office Rear]
                         (92 + Qwerty)      [Door LED]
  (Streetlamp 1)      (Streetlamp 2)       |   |
                                           v   v
  === Damp Asphalt Road (Fog + Cars) ===  airlock_lobby
                                          (Elevator -> 07)
  [Alley Alcove]  [Utility Kiosk]  [Distant Lamp]
   Chalk 07-23-11   (Amber Glow)    (Silhouette!)
   [Trash/Drop]
=========================================================
[Barricade / Construction Fence — East End]
```

| Object ID | Type | Placement | Interaction / Clue |
|---|---|---|---|
| `spawn_str` | Spawn | Apartment stairwell exit | Faces west/east toward warm streetlamps & storefront |
| `trig_str_silhouette` | Event Trigger | Mid-block pavement | Spawns brief hooded figure under distant lamp → fades on blink → `choice_str_silhouette` |
| `obj_str_reflection` | Interactable (Inspect) | Dark storefront window | Aqua ripple echo + Qwerty silhouette + sticker `92` |
| `obj_str_graffiti` | Interactable (Inspect) | Side alley brick wall | Stenciled relay code `07 → 23 → 11` |
| `obj_str_deaddrop` | Interactable (Inspect) | Behind metal trash bin | Receipt: `corridor-b.local` + `KEY_TAIL: **92` |
| `obj_str_kiosk` | Interactable (Terminal) | Curbside under amber pool | `puzzle_str_access` → grants `DOOR-OPEN` token |
| `door_str_exit` | Airlock Trigger | Office rear service door | Unlocks on `str_puzzle_solved`; enters elevator (`B1 → 07`) |

**Airlock Transition Note:** Inside the elevator, doors close, a minimalist floor LED indicator ticks upward silently (`G → 02 → 04 → 07`, ~4.5 seconds) while `scene_street` unloads and `scene_office` mounts. Slight micro-vibration camera shake simulates movement without audio.

---

## 3. Act III — Corporate Office, Floor 07 (`scene_office`)

**Footprint:** Open-plan floorplate `18m × 14m` + corner break alcove (`5m × 4m`) + `airlock_sublevel` stairwell landing (`4m × 5m`).  
**Visual Theme:** Sterile late-night corporate interior. Tiled acoustic ceiling, low grey fabric cubicle walls, cold overhead fluorescent strips (a few subtly flickering), dark perimeter glass.

```text
[Elevator Doors] (Entry)
+-----------------------------------------+
| [Reception]    [Cubicle Row A]          |
|  Badge 704-C    (dark screens)          |
|                                         |
|  [Whiteboard/   [Cubicle Row B]   [Break|
|   Memo + Clock]  WS-07-04 Cyan     Alcove|
|    02:47          Terminal         Qwerty|
|                                    Tank! |
|  [Stairwell Door - LED]           +-----+
+---------|  |----------------------------+
          |  | airlock_sublevel (1st pass = LOOPS back to
          v  v  crimson-lit aisle! 2nd pass = B2 corridor)
```

| Object ID | Type | Placement | Interaction / Clue |
|---|---|---|---|
| `spawn_off` | Spawn | Elevator interior facing floor | Strong cyan sightline straight to `WS-07-04` |
| `obj_off_badge` | Interactable (Inspect) | Reception desk corner | `M.ALDERSON / 704-C` → `choice_off_badge` |
| `obj_off_memo` | Interactable (Inspect) | Wall table beside clock | Incident memo (`reverse(HHMM)`) + frozen clock `02:47` |
| `obj_off_qwerty_echo` | Interactable (Inspect) | Dark break alcove table | Reused `prop_aquarium` GLB; note `USER_ALIAS=e_shadow` |
| `obj_off_terminal` | Interactable (Terminal) | Cubicle `WS-07-04` | `puzzle_off_pivot` → unlocks `off_sublevel_unlocked` |
| `door_off_exit` | Airlock Trigger | South-west stairwell door | 1st entry triggers `off_loop_triggered` (crimson reset); 2nd entry streams `scene_server` |

**Non-Euclidean Loop Implementation Note:** Rather than duplicating the whole floor in memory, walking past the stairwell bend flips a room lighting/state preset (`officeMode: 'normal' → 'crimson_loop'`), hides `obj_off_qwerty_echo`, shows a wet decal quad + `"STOP LOOKING AWAY."` monitor canvas, and teleports Elliot seamlessly at a matching dark landing corner facing back up the aisle.

---

## 4. Act IV — Server Room, Sublevel B2 (`scene_server`)

**Footprint:** Symmetrical caged hall `12m × 16m` + concrete mantrap vestibule (`3m × 3m`).  
**Visual Theme:** Cold concrete + perforated steel floor tiles, symmetrical rows of dark 42U server racks flanking one dramatic central aisle lit by cyan/amber/blue LED strips.

```text
[Mantrap Door] (Entry)
+-----------------------------------+
|  [Rack Row L]       [Rack Row R]  |
|   [Rack A]           [Rack B]     |
|   Amber 02:11        Blue 02:14   |
|                                   |
|         [Central Console]         |
|          Cyan Spotlight           |
|                                   |
|  [Glass Cage Enclosure]           |
|   Qwerty Tank on Steel Grating    |
+-----------------------------------+
```

| Object ID | Type | Placement | Interaction / Clue |
|---|---|---|---|
| `spawn_srv` | Spawn | Concrete mantrap exit | Symmetrical leading lines straight to central console |
| `obj_srv_qwerty_echo` | Interactable (Inspect) | Side glass enclosure on floor | Reused `prop_aquarium` GLB; emotional pre-climax beat |
| `obj_srv_rack_a` | Interactable (Switch) | Mid-left aisle | `NODE-01: 02:11` (amber → green) |
| `obj_srv_rack_b` | Interactable (Switch) | Mid-right aisle | `NODE-02: 02:14` (blue → green) |
| `obj_srv_console` | Interactable (Terminal) | Far center aisle | `puzzle_srv_trace` → `ending_triggered` → `cinematic_ending` |

**Ending Choreography:** Once `ending_triggered` fires, controls lock, camera eases into a slow dolly toward the glowing console, rack light pools extinguish row by row from back to front, fade to black (`1.5s`), then run the cinematic ending sequence from `docs/confidential/CONFIDENTIAL_ENDING.md`.

---

## 5. Error & Soft-Lock Prevention Rules
- No player can clip out of bounds or fall through floors (flat horizontal ground plane + closed perimeter AABBs).
- Every required physical clue remains inspectable even after the puzzle is opened.
- Pressing `H` during any active puzzle gives progressive hints without blocking normal play.
- If a player misses an optional choice or object (e.g., bed flavor), progression is never blocked.
