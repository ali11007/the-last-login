import type { ChoicePayload } from '../core/EventBus';
import type { ToneProfile } from '../core/GameState';

export const CHOICES: Record<string, ChoicePayload> = {
  choice_apt_login: {
    choiceId: 'choice_apt_login',
    prompt: '02:11 — SOMEONE LOGGED IN WHILE YOU SLEPT',
    options: [
      {
        id: 1,
        text: 'Someone broke in. Local access.',
        tone: 'skeptical',
        response: 'Clean timestamps. Too clean. Somebody staged this.',
      },
      {
        id: 2,
        text: 'Glitch. Bad clock sync. Ignore it.',
        tone: 'detached',
        response: 'Just a sequence of states. Input. Output. Check the logs.',
      },
      {
        id: 3,
        text: 'My fingers know this terminal better than I do.',
        tone: 'guilty',
        response: 'If someone erased this, why does the shortcut feel like mine?',
      },
    ],
  },
  choice_str_silhouette: {
    choiceId: 'choice_str_silhouette',
    prompt: 'THE STREETLAMP CUT OUT. NOBODY IS THERE.',
    options: [
      {
        id: 1,
        text: 'Wait—was I being followed?',
        tone: 'skeptical',
        response: 'They want me to look down the block. Stay sharp.',
      },
      {
        id: 2,
        text: 'Shadow. Tired eyes. Keep moving.',
        tone: 'detached',
        response: 'Sleep deprivation invents patterns. Keep walking.',
      },
      {
        id: 3,
        text: 'It looked like I was watching myself leave.',
        tone: 'guilty',
        response: 'I know that posture. Black hood. Hands in pockets.',
      },
    ],
  },
  choice_off_badge: {
    choiceId: 'choice_off_badge',
    prompt: 'ACCESS CARD: M.ALDERSON / 704-C',
    options: [
      {
        id: 1,
        text: 'This is a setup. A bad plant.',
        tone: 'skeptical',
        response: 'Wrong initial. Right last name. Sloppy work.',
      },
      {
        id: 2,
        text: "Typo in the directory. Doesn't matter.",
        tone: 'detached',
        response: 'Just a card on a desk. Find the terminal.',
      },
      {
        id: 3,
        text: 'Maybe I never stopped working here.',
        tone: 'guilty',
        response: 'The plastic edge feels worn where my thumb always rests.',
      },
    ],
  },
};

export const TONE_REACTIONS: Record<
  'apt_door_unlocked' | 'str_kiosk_solved' | 'off_loop' | 'srv_racks_synced',
  Record<ToneProfile, string>
> = {
  apt_door_unlocked: {
    skeptical: 'Deadbolt clicked open from the inside. Somebody wanted me to follow this trail.',
    detached: 'Door unlocked. Next variable is down the stairs.',
    guilty: 'I left myself a way out. Or a way back in.',
  },
  str_kiosk_solved: {
    skeptical: 'That welcome banner was hardcoded. Whoever set this up knows my name.',
    detached: 'Token accepted. Service door is open.',
    guilty: 'Welcome back. Like I never actually left.',
  },
  off_loop: {
    skeptical: 'Same floor. Different light. That stairwell wasn’t a stairwell.',
    detached: 'Spatial discontinuity. Tank is gone. Try the door again.',
    guilty: 'Stop looking away. Even the room knows what I keep hiding.',
  },
  srv_racks_synced: {
    skeptical: 'Two logs. Three missing minutes. Someone spliced the gap.',
    detached: 'Nodes synced: 02:11 and 02:14. Console is ready.',
    guilty: 'Three missing minutes. Two separate logs. One keyboard.',
  },
};

export const OBJECT_MONOLOGUE = {
  aptWake: "I don't remember turning it on.",
  aptBed: 'Still warm. Like I just got up.',
  aptPcFirst: 'You need to remember what you did.',
  aptQwertyFirst: 'Slow circle. Only thing in this room that never forgets.',
  aptQwertySecond: 'Wait... he stopped swimming. He was looking right at me.',
  aptClockShift: 'Wait. The wall clock just said 02:11. No—02:14.',
  aptDoorLocked: 'Locked. I need to check the terminal first.',
  strEntered: 'No cabs. No sirens. Just concrete waiting.',
  strReflection: 'For a second the glass looked like an aquarium. And the number 92.',
  strGraffiti: 'Stenciled into the brick. 07 → 23 → 11.',
  strDeadDrop: 'Damp receipt tucked behind the bin. My own crease along the corner.',
  strDoorLocked: 'Service door is locked. There’s an amber utility kiosk down the curb.',
  offEntered: 'Floor 07. Everything is powered down except that one terminal.',
  offMemo: 'Incident memo beside the frozen clock: 02:47. Reverse the digits.',
  offQwertyEcho: 'How did he get up seven floors? ...Wait. The water is warmer here.',
  offDoorLocked: 'Stairwell to Sublevel B2 is sealed. Need to override from WS-07-04.',
  srvEntered: 'Sublevel B2. Cold air. Only one console left awake.',
  srvQwertyEcho: "You stayed awake through all of it. Didn't you?",
  srvRackA: 'NODE-01 locked at 02:11. Switched to sync.',
  srvRackB: 'NODE-02 locked at 02:14. Switched to sync.',
  srvConsoleLocked: 'Both server racks need to be synced first.',
};
