# Story & Narrative Specification — The Last Login

> **Spoiler Isolation Notice:** This document intentionally does **not** decode, inspect, summarize, or reveal the contents of `docs/confidential/CONFIDENTIAL_ENDING.md`. All public story beats build suspense cleanly from the confirmed premise (`You need to remember what you did.`, recent unremembered login, Qwerty, memory gaps, uncanny echoes, corporate office, server room). During final ending integration, run a single spoiler-isolated continuity check to confirm the transition lines entering the ending align seamlessly with the confidential script.

---

## 1. Narrative Premise & Tone

- **Opening Hook:** Midnight (`02:14` on the wall clock; `02:11` on the PC login log). Elliot wakes at the edge of his apartment desk/bed. The CRT/LCD monitor is already glowing with a single line:  
  `You need to remember what you did.`
- **Voice Style:** Spare, precise, paranoid, self-interrogating. Short sentences. Avoid melodramatic horror clichés, exposition dumps, and long paragraphs.
- **Unreliable Narration:** As `psychLevel` rises from `0` (grounded) to `3` (uncanny), captions subtly contradict prior observations — slightly shifted timestamps, mirrored phrasing, or doubts about whether Elliot *found* a note or *wrote* it.

---

## 2. Perception Choice System (`toneProfile`)

Across Acts I–III, the player encounters **3 concise tone/perception choices** (no branching endings; all converge on the single cinematic ending). Each choice adjusts `GameState.toneProfile` and unlocks slightly different inner monologue reactions and 1–2 log annotations.

| Choice ID | Act | Prompt Context | Option 1 (`skeptical`) | Option 2 (`detached`) | Option 3 (`guilty`) |
|---|---|---|---|---|---|
| `choice_apt_login` | I | Reacting to the `02:11` login message | `"Someone broke in. Local access."` | `"Glitch. Bad clock sync. Ignore it."` | `"My fingers know this terminal better than I do."` |
| `choice_str_silhouette` | II | After the distant street figure vanishes | `"Wait—was I being followed?"` | `"Shadow. Tired eyes. Keep moving."` | `"It looked like I was watching myself leave."` |
| `choice_off_badge` | III | Finding the misprinted `M.ALDERSON / 704-C` badge | `"This is a setup. A bad plant."` | `"Typo in the directory. Doesn't matter."` | `"Maybe I never stopped working here."` |

---

## 3. Four-Act Narrative & Clue Structure

### Act I — Elliot's Apartment (`scene_apartment`, ~0–6 min)
**Emotional Beat:** Quiet disorientation, intimate isolation, first crack in certainty.  
**Lighting Mood:** Deep cold blue outside blinds, warm dim desk lamp, harsh cyan PC monitor glow, soft aqua glow from Qwerty's aquarium.

**Sequence of Beats:**
1. `apt_woke_up`: Player regains control near bed/desk; subtle caption: *"I don't remember turning it on."*
2. `apt_checked_pc_intro`: Inspecting `obj_apt_pc` displays `You need to remember what you did.` and unlocks `choice_apt_login`.
3. **Optional / Emotional Grounding + Clue (`obj_apt_qwerty`):** Inspecting Qwerty's aquarium calms the lighting pulse briefly. Caption notes Qwerty's slow circle and reveals the taped tank tag `TANK-ID: 0419`.
4. **Physical Clue (`obj_apt_sticky`):** Yellow sticky note near keyboard reads: `"qwerty never forgets — check .hidden"` in cramped handwriting Elliot vaguely recognizes.
5. **Subtle Psychological Event (`apt_psych_clock_shift`):** After checking the PC or note, the wall clock silently jumps back from `02:14` → `02:11` (and returns to `02:14` when looking away and back).
6. **Puzzle (`puzzle_apt_login`):** Terminal commands reveal an unremembered encrypted trace (`trace_01.b64`), decoded using `0419`, outputting:
   - `ORIGIN: MERCER-ST / KIOSK-07`
   - `REF: corridor-b.local`
   - `MSG: "Don't trust the gap between 02:11 and 02:14."`
7. **Exit (`apt_door_unlocked`):** Apartment deadbolt turns visually (brief camera focus + green indicator LED shifts off); player walks into `airlock_stairwell` to descend seamlessly to the street.

---

### Act II — New York Streets (`scene_street`, ~6–12 min)
**Emotional Beat:** Exposed, watched, liminal urban silence.  
**Lighting Mood:** Damp dark asphalt, sodium-orange streetlamps, sickly fluorescent alley light, faint cool mist/fog (`FogExp2`).

**Sequence of Beats:**
1. `str_entered`: Exit stairwell into empty Mercer Street block. Caption: *"No cabs. No sirens. Just concrete waiting."*
2. **Distant Silhouette (`str_saw_silhouette`):** Far down the block under a flickering lamp, a vague hooded silhouette stands still for 1.5s, then disappears when the lamp blinks out. Triggers `choice_str_silhouette`.
3. **Qwerty Reflection Echo (`str_checked_qwerty_reflection`):** Looking into a dark storefront window (`obj_str_reflection`), the reflection faintly shows aqua ripples and a tiny fish silhouette drifting across the glass with the painted sticker digits `92` catching the streetlight.
4. **Physical Clues:**
   - `obj_str_graffiti` (chalk/stenciled maintenance mark inside side alcove): `07 → 23 → 11`
   - `obj_str_deaddrop` (damp receipt tucked under loose brick near trash bin): `HOST: corridor-b.local` + `KEY_TAIL: **92` + smudged note: *"You already walked this block once."*
5. **Puzzle (`puzzle_str_access`):** Interact with street utility kiosk (`obj_str_kiosk`), connect to `corridor-b.local`, supply jumper PIN `072311` and suffix `92` to issue temporary unlock token `DOOR-OPEN`.
6. **Subtle Psychological Event:** When the token prints on screen, the kiosk briefly flashes `WELCOME BACK, ELLIOT` for 0.4s before overwriting with `AUTH OK`.
7. **Exit (`str_lobby_unlocked`):** Rear corporate service door indicator switches from **Red → Green**; player walks into `airlock_lobby` (dim vestibule → short elevator ride with moving floor display `B1 → 07`).

---

### Act III — Corporate Office, Floor 07 (`scene_office`, ~12–20 min)
**Emotional Beat:** Sterile dread, creeping sense of self-implication, reality slipping.  
**Lighting Mood:** Cold desaturated fluorescent strips (some dead/buzzing-visual flicker), dark tinted glass overlooking dead city blocks, deep navy cubicle shadows.

**Sequence of Beats:**
1. `off_entered`: Elevator doors open silently onto Floor 07. Row of identical darkened cubicles; one monitor (`WS-07-04`) hums softly in cyan light.
2. **Uncanny Clue (`obj_off_badge`):** Abandoned keycard on a reception/corner desk: `M.ALDERSON / 704-C`. Triggers `choice_off_badge`.
3. **Physical Clue (`obj_off_memo`):** Printed incident sheet beside frozen wall clock (`02:47`): mentions emergency key rotation to `SUBLEVEL-B2` using `reverse(HHMM)` → `7420`.
4. **Impossible 3D Qwerty Echo (`off_saw_qwerty_tank_echo`):** In a darkened corner break area, **the exact aquarium from Elliot's apartment** sits silently on an empty steel table — aqua light illuminating the linoleum. Inspecting it yields:
   - Caption: *"How did he get up seven floors? ...Wait. The water is warmer here."*
   - Behind the glass sits a folded slip: `USER_ALIAS=e_shadow`.
5. **Puzzle (`puzzle_off_pivot`):** At `obj_off_terminal` (`WS-07-04`), run `ssh e_shadow@srv-gate`, inspect `incident_report.txt` & `audit.log`, and issue `override --gate b2 --code 7420`.
6. **Major Psychological Event (`off_loop_triggered`):**  
   Opening the newly unlocked stairwell door (`airlock_sublevel`) performs **one short non-Euclidean loop**: after walking 4 meters down a dim landing, the player exits **back into the same cubicle aisle**, now bathed in dim crimson emergency light. The Qwerty tank is **gone** (leaving only a dark wet square on the table), and the wall monitor displays a single line: `STOP LOOKING AWAY.`  
   Walking back to the stairwell door a second time transitions cleanly down into the basement corridor and Sublevel B2.

---

### Act IV — Server Room, Sublevel B2 (`scene_server`, ~20–27 min)
**Emotional Beat:** Claustrophobic clarity, cold confrontation, quiet finality.  
**Lighting Mood:** Stark dark steel racks, blinking amber/blue status LEDs, overhead cold white cage lights, dramatic shadow corridors.

**Sequence of Beats:**
1. `srv_entered`: Exit concrete mantrap into the symmetrical server cage. A central console glows straight ahead (`obj_srv_console`), flanked by **Rack A** and **Rack B**.
2. **Final Qwerty Echo (`srv_saw_qwerty_final_echo`):** Inside the side glass enclosure, the aquarium sits once more — no table, just resting directly on the perforated cold-aisle floor tile. Cyan water ripples over the steel grating. Inspecting it displays a quiet emotional line: *"You stayed awake through all of it. Didn't you?"*
3. **Physical Rack Sync:**
   - Inspect/flip `obj_srv_rack_a` (`NODE-01: 02:11`, amber → green)
   - Inspect/flip `obj_srv_rack_b` (`NODE-02: 02:14`, blue → green)
   - Caption observes: *"Three missing minutes. Two separate logs. One keyboard."*
4. **Puzzle (`puzzle_srv_trace`):** At `obj_srv_console`, player runs:
   - `ls /sessions`
   - `cat session_diff.log` (reveals fragments of Elliot's own typing pattern and timestamp overlap)
   - `trace --sync 02:11 02:14`
   - `whoami` (triggers **unreliable terminal UI glitch**: screen types `ellio—`, backspaces itself, flashes `UNKNOWN`, settles on `RECALL READY` → prompts `EXECUTE FINAL RECALL [Y/N]`).
5. **Transition to Ending (`ending_triggered`):** Player selects `Y` (or presses `Enter` on confirmation). Controls release smoothly, camera pulls into a slow cinematic push toward the central console glow, lights dim outward rack by rack, screen fades to black, and the **Cinematic Ending sequence** plays from `docs/confidential/CONFIDENTIAL_ENDING.md`.

---

## 4. Psychological Escalation Curve

| Act | `psychLevel` | Subtle / Uncanny Visual Events |
|---|---|---|
| I | `0 → 1` | Clock shifts `02:14 ↔ 02:11`; faint 1-frame monitor brightness pulse; Qwerty briefly faces straight at camera when turning back. |
| II | `1 → 2` | Distant hooded silhouette vanishes on lamp blink; storefront reflection shows Qwerty + `92`; kiosk flashes `WELCOME BACK, ELLIOT`. |
| III | `2 → 3` | Misprinted `M.ALDERSON` badge; full 3D aquarium echo on Floor 07; **1× non-Euclidean crimson hallway loop**; aquarium disappears leaving wet outline. |
| IV | `3` | Aquarium resting on steel cage floor; subtle micro-FOV breathing (no motion-sickness wobble); terminal self-typing / backspace glitch; rack lights collapsing row by row into ending blackout. |

---

## 5. Sample Monologue Tone Bank (By `toneProfile`)

Used across key inspection lines so choices feel genuinely heard:

- **Default / `skeptical`:** Sharp, defensive, assumes external intrusion.
  - *"Clean timestamps. Too clean. Somebody staged this."*
- **`detached`:** Flat, clinical, numbing distance.
  - *"Just a sequence of states. Input. Output. Keep moving."*
- **`guilty`:** Heavy, self-aware, quiet dread.
  - *"If someone erased this, why does the shortcut feel like mine?"*

*(Full dialogue lines are stored in structured JSON/TS tables under `src/data/dialogue.ts` during implementation so editing wording requires zero logic changes.)*
