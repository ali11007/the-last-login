import type { EventBus } from '../core/EventBus';
import { addClue, type GameState } from '../core/GameState';
import { HOSTS, type HostConfig } from '../data/terminalData';
import { TONE_REACTIONS } from '../data/dialogue';
import type { PuzzleSystem } from './PuzzleSystem';

export type TermLineKind = 'normal' | 'cmd' | 'ok' | 'warn' | 'err' | 'muted';

export interface TermLine {
  text: string;
  kind: TermLineKind;
  highlightTerm?: string;
}

export interface CommandResult {
  lines: TermLine[];
  flashBorder?: 'green' | 'red';
  shakeInput?: boolean;
  shouldClose?: boolean;
  startHijackGlitch?: boolean;
  clearScreen?: boolean;
}

export class TerminalSystem {
  private bus: EventBus;
  private puzzleSystem: PuzzleSystem;
  private onSolvedSceneSync: () => void;
  private onTriggerEnding: () => void;
  private activeHostId: HostConfig['id'] = 'apt_pc';
  private awaitingFinalRecallConfirm = false;

  constructor(
    bus: EventBus,
    puzzleSystem: PuzzleSystem,
    callbacks: {
      onSolvedSceneSync: () => void;
      onTriggerEnding: () => void;
    },
  ) {
    this.bus = bus;
    this.puzzleSystem = puzzleSystem;
    this.onSolvedSceneSync = callbacks.onSolvedSceneSync;
    this.onTriggerEnding = callbacks.onTriggerEnding;
  }

  get host(): HostConfig {
    return HOSTS[this.activeHostId];
  }

  get isAwaitingRecallConfirm(): boolean {
    return this.awaitingFinalRecallConfirm;
  }

  openHost(hostId: string): HostConfig {
    if (hostId === 'apt_pc' || hostId === 'str_kiosk' || hostId === 'off_terminal' || hostId === 'srv_console') {
      this.activeHostId = hostId;
    } else {
      this.activeHostId = 'apt_pc';
    }
    this.awaitingFinalRecallConfirm = false;
    return this.host;
  }

  autocomplete(partial: string): string | null {
    const trimmed = partial.trimStart();
    if (!trimmed) return null;
    const host = this.host;
    const parts = trimmed.split(/\s+/);
    const cmds = ['help', 'ls', 'cat', 'grep', 'decode', 'connect', 'ssh', 'override', 'trace', 'whoami', 'clear', 'hint', 'exit'];
    if (parts.length === 1) {
      const match = cmds.find((c) => c.startsWith(parts[0].toLowerCase()));
      return match ?? null;
    }
    const last = parts[parts.length - 1];
    const fileMatch = host.files.find((f) => f.name.toLowerCase().startsWith(last.toLowerCase()));
    if (fileMatch) {
      parts[parts.length - 1] = fileMatch.name;
      return parts.join(' ');
    }
    return null;
  }

  execute(rawInput: string, state: GameState): CommandResult {
    const input = rawInput.trim();
    if (!input) return { lines: [] };

    // Final recall confirmation branch (Act IV)
    if (this.awaitingFinalRecallConfirm) {
      const ans = input.toLowerCase();
      if (ans === 'y' || ans === 'yes' || ans === 'execute') {
        this.awaitingFinalRecallConfirm = false;
        state.flags['ending_triggered'] = true;
        this.bus.emit('state:updated', undefined);
        window.setTimeout(() => this.onTriggerEnding(), 520);
        return {
          lines: [
            { text: 'FINAL RECALL CONFIRMED.', kind: 'ok' },
            { text: 'Closing active session...', kind: 'muted' },
          ],
          flashBorder: 'green',
          shouldClose: true,
        };
      }
      if (ans === 'n' || ans === 'no') {
        this.awaitingFinalRecallConfirm = false;
        return {
          lines: [{ text: 'Recall deferred. Run "whoami" when ready.', kind: 'warn' }],
        };
      }
      return {
        lines: [{ text: 'Confirm execution: enter Y or N.', kind: 'warn' }],
        shakeInput: true,
      };
    }

    const tokens = input.split(/\s+/);
    const cmd = tokens[0].toLowerCase();
    const args = tokens.slice(1);
    const host = this.host;

    if (cmd === 'clear') {
      return { lines: [], clearScreen: true };
    }
    if (cmd === 'exit' || cmd === 'quit') {
      return { lines: [], shouldClose: true };
    }
    if (cmd === 'help') {
      return {
        lines: [
          { text: `Available commands on ${host.promptHost}:`, kind: 'muted' },
          ...host.availableCommands.map((c) => ({ text: `  ${c}`, kind: 'normal' as const })),
        ],
      };
    }
    if (cmd === 'hint') {
      const h = this.puzzleSystem.requestHint(state, host.puzzleId);
      if (!h) return { lines: [{ text: 'No active hint for this terminal.', kind: 'muted' }] };
      return {
        lines: [{ text: `[HINT ${h.tier}/${h.maxTier}] ${h.text}`, kind: 'warn' }],
      };
    }
    if (cmd === 'ls') {
      const showHidden = args.includes('-a') || args.includes('-la') || args.includes('-al');
      const targetSessions = args.some((a) => a.toLowerCase().includes('session'));
      if (host.id === 'srv_console' && targetSessions) {
        return {
          lines: [
            { text: 'session_0211.raw', kind: 'normal' },
            { text: 'session_0214.raw', kind: 'normal' },
            { text: 'session_diff.log', kind: 'ok' },
          ],
        };
      }
      const list = host.files
        .filter((f) => showHidden || !f.hidden)
        .map((f) => f.name);
      return {
        lines: list.length
          ? list.map((name) => ({
              text: name,
              kind: name.startsWith('.') ? 'warn' : 'normal',
            }))
          : [{ text: '(empty directory)', kind: 'muted' }],
      };
    }
    if (cmd === 'cat') {
      const fileName = args[0];
      if (!fileName) {
        return { lines: [{ text: 'Usage: cat <filename>', kind: 'err' }], shakeInput: true };
      }
      const norm = fileName.replace(/^\/sessions\//i, '').toLowerCase();
      const file = host.files.find((f) => f.name.toLowerCase() === norm);
      if (!file) {
        return { lines: [{ text: `cat: ${fileName}: No such file`, kind: 'err' }], shakeInput: true };
      }
      if (file.clue && addClue(state, file.clue.id, file.clue.code, file.clue.label)) {
        this.bus.emit('clue:toast', { label: `Clue noted: ${file.clue.code}` });
      }
      return {
        lines: file.content.split('\n').map((text) => ({ text, kind: 'normal' as const })),
      };
    }
    if (cmd === 'grep') {
      if (args.length < 2) {
        return { lines: [{ text: 'Usage: grep <term> <filename>', kind: 'err' }], shakeInput: true };
      }
      const term = args[0].replace(/^["']|["']$/g, '');
      const fileName = args[1];
      const file = host.files.find((f) => f.name.toLowerCase() === fileName.toLowerCase());
      if (!file) {
        return { lines: [{ text: `grep: ${fileName}: No such file`, kind: 'err' }], shakeInput: true };
      }
      const hits = file.content
        .split('\n')
        .filter((line) => line.toLowerCase().includes(term.toLowerCase()));
      if (!hits.length) {
        return { lines: [{ text: `(no matches for "${term}")`, kind: 'muted' }] };
      }
      return {
        lines: hits.map((text) => ({ text, kind: 'warn', highlightTerm: term })),
      };
    }

    // Host-specific commands
    if (host.id === 'apt_pc' && cmd === 'decode') {
      const fileArg = (args[0] ?? '').toLowerCase();
      const keyIdx = args.findIndex((a) => a.toLowerCase() === '--key');
      const keyVal = keyIdx >= 0 ? args[keyIdx + 1] : undefined;
      if (fileArg !== 'trace_01.b64') {
        return { lines: [{ text: 'Usage: decode trace_01.b64 --key <4-digit-PIN>', kind: 'err' }], shakeInput: true };
      }
      if (!keyVal) {
        return { lines: [{ text: 'Permission denied: missing --key <PIN>', kind: 'err' }], shakeInput: true };
      }
      if (keyVal !== '0419') {
        return { lines: [{ text: `Invalid key "${keyVal}". Check Qwerty's tank tag.`, kind: 'err' }], flashBorder: 'red', shakeInput: true };
      }
      if (!state.flags['apt_puzzle_solved']) {
        state.flags['apt_puzzle_solved'] = true;
        this.onSolvedSceneSync();
        this.bus.emit('clue:toast', { label: 'Door Unlocked' });
        this.bus.emit('dialogue:show', { text: TONE_REACTIONS.apt_door_unlocked[state.toneProfile], important: true });
      }
      return {
        flashBorder: 'green',
        lines: [
          { text: 'DECODING trace_01.b64 WITH KEY 0419...', kind: 'muted' },
          { text: 'ORIGIN: MERCER-ST / KIOSK-07', kind: 'ok' },
          { text: 'REF: corridor-b.local', kind: 'ok' },
          { text: 'MSG: "Don\'t trust the gap between 02:11 and 02:14."', kind: 'warn' },
          { text: '>>> APARTMENT EXIT DOOR UNLOCKED <<<', kind: 'ok' },
        ],
      };
    }

    if (host.id === 'str_kiosk' && (cmd === 'connect' || cmd === 'ssh')) {
      const target = (args[0] ?? '').toLowerCase();
      const pinIdx = args.findIndex((a) => a.toLowerCase() === '--pin');
      const sufIdx = args.findIndex((a) => a.toLowerCase() === '--suffix');
      const pinVal = pinIdx >= 0 ? args[pinIdx + 1] : undefined;
      const sufVal = sufIdx >= 0 ? args[sufIdx + 1] : undefined;

      if (!target.includes('corridor-b.local')) {
        return {
          lines: [{ text: 'Usage: connect corridor-b.local --pin <6digits> --suffix <2digits>', kind: 'err' }],
          shakeInput: true,
        };
      }
      if (!pinVal || !sufVal) {
        return {
          lines: [{ text: 'Missing relay parameters: provide --pin and --suffix.', kind: 'err' }],
          shakeInput: true,
        };
      }
      const cleanPin = pinVal.replace(/[^0-9]/g, '');
      const cleanSuf = sufVal.replace(/[^0-9]/g, '');
      if (cleanPin !== '072311' || cleanSuf !== '92') {
        return {
          lines: [{ text: 'Relay auth failed. Verify alley stencil (6 digits) and storefront tail (2 digits).', kind: 'err' }],
          flashBorder: 'red',
          shakeInput: true,
        };
      }
      if (!state.flags['str_puzzle_solved']) {
        state.flags['str_puzzle_solved'] = true;
        this.onSolvedSceneSync();
        this.bus.emit('clue:toast', { label: 'TOKEN: DOOR-OPEN' });
        // Psychological kiosk flash (0.4s)
        this.bus.emit('terminal:flash', { text: 'WELCOME BACK, ELLIOT', durationMs: 420, color: 'red' });
        this.bus.emit('dialogue:show', { text: TONE_REACTIONS.str_kiosk_solved[state.toneProfile], important: true });
      }
      return {
        flashBorder: 'green',
        lines: [
          { text: 'AUTH OK — TOKEN ISSUED: DOOR-OPEN', kind: 'ok' },
          { text: '>>> OFFICE REAR SERVICE DOOR UNLOCKED <<<', kind: 'ok' },
        ],
      };
    }

    if (host.id === 'off_terminal' && cmd === 'ssh') {
      const target = (args[0] ?? '').toLowerCase();
      if (target !== 'e_shadow@srv-gate') {
        return {
          lines: [{ text: 'SSH denied. Expected format: ssh <user>@srv-gate (check break alcove slip).', kind: 'err' }],
          flashBorder: 'red',
          shakeInput: true,
        };
      }
      state.flags['off_ssh_connected'] = true;
      return {
        flashBorder: 'green',
        lines: [
          { text: 'Authenticated as e_shadow@srv-gate.', kind: 'ok' },
          { text: 'Gate control ready: override --gate b2 --code <PIN>', kind: 'muted' },
        ],
      };
    }

    if (host.id === 'off_terminal' && cmd === 'override') {
      if (!state.flags['off_ssh_connected']) {
        return {
          lines: [{ text: 'Permission denied: connect with "ssh e_shadow@srv-gate" first.', kind: 'err' }],
          shakeInput: true,
        };
      }
      const gateIdx = args.findIndex((a) => a.toLowerCase() === '--gate');
      const codeIdx = args.findIndex((a) => a.toLowerCase() === '--code');
      const gateVal = gateIdx >= 0 ? (args[gateIdx + 1] ?? '').toLowerCase() : '';
      const codeVal = codeIdx >= 0 ? (args[codeIdx + 1] ?? '') : '';
      if (gateVal !== 'b2' || codeVal !== '7420') {
        return {
          lines: [{ text: 'Override rejected. Hint: gate "b2", code = reverse(02:47).', kind: 'err' }],
          flashBorder: 'red',
          shakeInput: true,
        };
      }
      if (!state.flags['off_puzzle_solved']) {
        state.flags['off_puzzle_solved'] = true;
        this.onSolvedSceneSync();
        this.bus.emit('clue:toast', { label: 'Sublevel B2 Unlocked' });
        this.bus.emit('dialogue:show', { text: 'Stairwell gate released. South-west exit is open.', important: true });
      }
      return {
        flashBorder: 'green',
        lines: [
          { text: 'OVERRIDE ACCEPTED — SUBLEVEL B2 GATE RELEASED.', kind: 'ok' },
          { text: '>>> STAIRWELL DOOR UNLOCKED <<<', kind: 'ok' },
        ],
      };
    }

    if (host.id === 'srv_console' && cmd === 'trace') {
      const joined = args.join(' ');
      if (!joined.includes('02:11') || !joined.includes('02:14')) {
        return {
          lines: [{ text: 'Usage: trace --sync 02:11 02:14', kind: 'err' }],
          shakeInput: true,
        };
      }
      state.flags['srv_trace_synced'] = true;
      return {
        flashBorder: 'green',
        lines: [
          { text: 'RECONCILING 02:11 <-> 02:14...', kind: 'muted' },
          { text: 'MATCH CONFIRMED: SAME SESSION KEY. SAME HARDWARE.', kind: 'ok' },
          { text: 'Identity query ready. Run: whoami', kind: 'warn' },
        ],
      };
    }

    if (cmd === 'whoami') {
      if (host.id === 'srv_console') {
        if (!state.flags['srv_trace_synced']) {
          return {
            lines: [{ text: 'Session unsynced. Run "trace --sync 02:11 02:14" first.', kind: 'warn' }],
            shakeInput: true,
          };
        }
        state.flags['srv_whoami_glitched'] = true;
        this.awaitingFinalRecallConfirm = true;
        return {
          startHijackGlitch: true,
          lines: [{ text: 'resolving session owner...', kind: 'muted' }],
        };
      }
      return { lines: [{ text: host.promptHost.split('@')[0], kind: 'normal' }] };
    }

    return {
      lines: [{ text: `Command not found: ${cmd}. Type "help" for options.`, kind: 'err' }],
      shakeInput: true,
    };
  }
}
