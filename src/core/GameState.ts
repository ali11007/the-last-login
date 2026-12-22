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

export interface GameSettings {
  mouseSensitivity: number; // 0.4 - 2.0 (session-only)
  brightness: number;       // 0.8 - 1.4 (session-only)
}

export interface GameState {
  mode: GameMode;
  activeScene: SceneId;
  psychLevel: 0 | 1 | 2 | 3;
  toneProfile: ToneProfile;
  toneScores: Record<ToneProfile, number>;
  choices: Record<string, 1 | 2 | 3>;
  flags: Record<string, boolean>;
  discoveredClues: string[];
  clueNotes: Array<{ code: string; label: string }>;
  hintTierUsed: Record<string, number>;
  settings: GameSettings;
}

export function createInitialGameState(): GameState {
  return {
    mode: 'TITLE',
    activeScene: 'scene_apartment',
    psychLevel: 0,
    toneProfile: 'skeptical',
    toneScores: {
      skeptical: 0,
      detached: 0,
      guilty: 0,
    },
    choices: {},
    flags: {},
    discoveredClues: [],
    clueNotes: [],
    hintTierUsed: {},
    settings: {
      mouseSensitivity: 1.0,
      brightness: 1.0,
    },
  };
}

export function recomputeToneProfile(state: GameState): ToneProfile {
  const { skeptical, detached, guilty } = state.toneScores;
  if (guilty >= skeptical && guilty >= detached && guilty > 0) {
    state.toneProfile = 'guilty';
  } else if (detached >= skeptical && detached >= guilty && detached > 0) {
    state.toneProfile = 'detached';
  } else {
    state.toneProfile = 'skeptical';
  }
  return state.toneProfile;
}

export function addClue(state: GameState, id: string, code: string, label: string): boolean {
  if (state.discoveredClues.includes(id)) return false;
  state.discoveredClues.push(id);
  state.clueNotes.push({ code, label });
  return true;
}

export function getActivePuzzleId(state: GameState): string | null {
  switch (state.activeScene) {
    case 'scene_apartment':
      return state.flags['apt_puzzle_solved'] ? null : 'puzzle_apt_login';
    case 'scene_street':
      return state.flags['str_puzzle_solved'] ? null : 'puzzle_str_access';
    case 'scene_office':
      return state.flags['off_puzzle_solved'] ? null : 'puzzle_off_pivot';
    case 'scene_server':
      return state.flags['ending_triggered'] ? null : 'puzzle_srv_trace';
  }
}
