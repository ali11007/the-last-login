import type { EventBus } from '../core/EventBus';
import type { GameState } from '../core/GameState';
import type { TerminalSystem } from '../systems/TerminalSystem';
import { TitleScreen } from './TitleScreen';
import { HUD } from './HUD';
import { DialogueUI } from './DialogueUI';
import { ClueCardUI } from './ClueCardUI';
import { TerminalUI } from './TerminalUI';
import { PauseMenu } from './PauseMenu';
import { EndingUI } from './EndingUI';

export class UIManager {
  readonly title: TitleScreen;
  readonly hud: HUD;
  readonly dialogue: DialogueUI;
  readonly clueCard: ClueCardUI;
  readonly terminal: TerminalUI;
  readonly pause: PauseMenu;
  readonly ending: EndingUI;

  private screenFade: HTMLDivElement;
  private psychPulse: HTMLDivElement;
  private pulseTimer = 0;

  constructor(
    root: HTMLElement,
    bus: EventBus,
    terminalSystem: TerminalSystem,
    getState: () => GameState,
    callbacks: {
      onPlay: () => void;
      onResume: () => void;
      onRestart: () => void;
      onTerminalClosed: () => void;
      onClueClosed: () => void;
      onSettingsChange: (sens: number, bright: number) => void;
      onChoiceSelected: (choiceId: string, option: 1 | 2 | 3, tone: 'skeptical' | 'detached' | 'guilty', response: string) => void;
    },
  ) {
    this.title = new TitleScreen(callbacks.onPlay);
    this.hud = new HUD();
    this.dialogue = new DialogueUI(callbacks.onChoiceSelected);
    this.clueCard = new ClueCardUI(callbacks.onClueClosed);
    this.terminal = new TerminalUI(terminalSystem, getState, callbacks.onTerminalClosed);
    this.pause = new PauseMenu({
      onResume: callbacks.onResume,
      onRestart: callbacks.onRestart,
      onSettingsChange: callbacks.onSettingsChange,
    });
    this.ending = new EndingUI(callbacks.onRestart);

    this.screenFade = document.createElement('div');
    this.screenFade.className = 'screen-fade';

    this.psychPulse = document.createElement('div');
    this.psychPulse.className = 'psych-pulse';

    root.append(
      this.psychPulse,
      this.title.el,
      this.hud.el,
      this.dialogue.el,
      this.dialogue.choiceEl,
      this.clueCard.el,
      this.terminal.el,
      this.pause.el,
      this.screenFade,
      this.ending.el,
    );

    // Wire EventBus listeners
    bus.on('interact:prompt', (p) => this.hud.setPrompt(p));
    bus.on('dialogue:show', (p) => this.dialogue.showDialogue(p));
    bus.on('dialogue:clear', () => this.dialogue.clearDialogue());
    bus.on('clue:toast', (p) => this.hud.showToast(p.label));
    bus.on('clue:card', (p) => {
      if (p) this.clueCard.show(p);
      else this.clueCard.hide();
    });
    bus.on('choice:open', (p) => this.dialogue.openChoice(p));
    bus.on('choice:close', () => this.dialogue.closeChoice());
    bus.on('terminal:open', (p) => this.terminal.open(p.hostId));
    bus.on('terminal:close', () => this.terminal.close());
    bus.on('terminal:flash', (p) => this.terminal.triggerFlash(p.text, p.durationMs, p.color));
    bus.on('hint:show', (p) => this.hud.showHint(p));
    bus.on('hint:available', (p) => this.hud.setHintAvailable(p.available));
    bus.on('objective:whisper', (p) => this.hud.showObjective(p.text));
    bus.on('elevator:update', (p) => this.hud.setElevator(p));
    bus.on('psych:screenfade', (p) => {
      this.screenFade.style.transitionDuration = `${p.durationMs}ms`;
      this.screenFade.style.opacity = String(p.opacity);
    });
    bus.on('psych:vignette', (p) => {
      const rgb =
        p.color === 'crimson'
          ? '158, 45, 45'
          : p.color === 'cyan'
            ? '58, 208, 198'
            : '12, 16, 22';
      this.psychPulse.style.background = `radial-gradient(ellipse at center, transparent 35%, rgba(${rgb}, ${p.intensity}) 100%)`;
      this.psychPulse.style.opacity = '1';
      window.clearTimeout(this.pulseTimer);
      this.pulseTimer = window.setTimeout(() => {
        this.psychPulse.style.opacity = '0';
      }, p.durationMs ?? 550);
    });
    bus.on('ending:start', () => this.ending.start());
    bus.on('ending:reset', () => this.ending.hide());
  }

  update(dt: number): void {
    this.dialogue.update(dt);
  }

  syncMode(mode: GameState['mode']): void {
    this.title.setVisible(mode === 'TITLE');
    this.hud.setVisible(mode === 'EXPLORING');
    this.pause.setVisible(mode === 'PAUSED');
  }

  resetAll(): void {
    this.hud.reset();
    this.dialogue.reset();
    this.clueCard.hide();
    this.terminal.close();
    this.ending.hide();
    this.screenFade.style.opacity = '0';
    this.psychPulse.style.opacity = '0';
  }
}
