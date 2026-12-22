import type { GameMode, SceneId, ToneProfile } from './GameState';

export interface ClueCardPayload {
  id: string;
  title: string;
  variant: 'sticky' | 'receipt' | 'badge' | 'memo';
  lines: string[];
  extractedCode?: string;
}

export interface ChoiceOption {
  id: 1 | 2 | 3;
  text: string;
  tone: ToneProfile;
  response: string;
}

export interface ChoicePayload {
  choiceId: string;
  prompt?: string;
  options: [ChoiceOption, ChoiceOption, ChoiceOption];
}

export interface DialoguePayload {
  text: string;
  tone?: ToneProfile;
  durationMs?: number;
  important?: boolean;
  speaker?: string;
}

export interface HintPayload {
  puzzleId: string;
  tier: number;
  maxTier: number;
  text: string;
}

export interface InteractPromptPayload {
  verb: string;
  label: string;
  locked?: boolean;
}

export interface ElevatorPayload {
  active: boolean;
  floor: string;
}

export interface GameEventMap {
  'mode:changed': { prev: GameMode; next: GameMode };
  'scene:changed': { sceneId: SceneId };
  'state:updated': void;
  'interact:prompt': InteractPromptPayload | null;
  'dialogue:show': DialoguePayload;
  'dialogue:clear': void;
  'clue:toast': { label: string };
  'clue:card': ClueCardPayload | null;
  'choice:open': ChoicePayload;
  'choice:close': void;
  'choice:selected': { choiceId: string; option: 1 | 2 | 3; tone: ToneProfile };
  'terminal:open': { hostId: string };
  'terminal:close': void;
  'terminal:flash': { text: string; durationMs: number; color?: 'cyan' | 'green' | 'amber' | 'red' };
  'hint:show': HintPayload;
  'objective:whisper': { text: string };
  'elevator:update': ElevatorPayload;
  'psych:vignette': { intensity: number; color?: 'default' | 'crimson' | 'cyan'; durationMs?: number };
  'psych:screenfade': { opacity: number; durationMs: number };
  'ending:start': void;
  'ending:reset': void;
  'game:restart': void;
  'settings:changed': { mouseSensitivity: number; brightness: number };
  'pointerlock:changed': { locked: boolean };
  'hint:available': { available: boolean };
}

type Handler<K extends keyof GameEventMap> = (payload: GameEventMap[K]) => void;

export class EventBus {
  private listeners = new Map<keyof GameEventMap, Set<(payload: never) => void>>();

  on<K extends keyof GameEventMap>(event: K, handler: Handler<K>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    const wrapped = handler as (payload: never) => void;
    set.add(wrapped);
    return () => {
      set?.delete(wrapped);
    };
  }

  emit<K extends keyof GameEventMap>(event: K, payload: GameEventMap[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const handler of set) {
      (handler as Handler<K>)(payload);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}
