import type { ChoicePayload, DialoguePayload } from '../core/EventBus';
import type { ToneProfile } from '../core/GameState';

export class DialogueUI {
  readonly el: HTMLDivElement;
  readonly choiceEl: HTMLDivElement;
  private textEl: HTMLDivElement;
  private advanceEl: HTMLDivElement;
  private choicePromptEl: HTMLDivElement;
  private choiceRows: HTMLButtonElement[] = [];

  private fullText = '';
  private shownChars = 0;
  private typing = false;
  private autoClearTimer = 0;
  private currentChoice: ChoicePayload | null = null;
  private onChoiceSelect: (choiceId: string, option: 1 | 2 | 3, tone: ToneProfile, response: string) => void;

  constructor(
    onChoiceSelect: (choiceId: string, option: 1 | 2 | 3, tone: ToneProfile, response: string) => void,
  ) {
    this.onChoiceSelect = onChoiceSelect;

    this.el = document.createElement('div');
    this.el.className = 'dialogue-layer';

    this.textEl = document.createElement('div');
    this.textEl.className = 'dialogue-text';

    this.advanceEl = document.createElement('div');
    this.advanceEl.className = 'dialogue-advance ui-hidden';
    this.advanceEl.textContent = '';

    this.el.append(this.textEl, this.advanceEl);

    this.choiceEl = document.createElement('div');
    this.choiceEl.className = 'choice-panel ui-hidden';
    this.choicePromptEl = document.createElement('div');
    this.choicePromptEl.className = 'choice-prompt';
    this.choiceEl.appendChild(this.choicePromptEl);
  }

  showDialogue(payload: DialoguePayload): void {
    this.fullText = payload.text;
    this.shownChars = 0;
    this.typing = true;
    this.textEl.textContent = '';
    this.el.classList.add('visible');

    window.clearTimeout(this.autoClearTimer);
    const readMs = payload.durationMs ?? Math.max(3600, payload.text.length * 62 + 1200);
    this.autoClearTimer = window.setTimeout(() => {
      this.clearDialogue();
    }, readMs);
  }

  clearDialogue(): void {
    this.typing = false;
    this.el.classList.remove('visible');
    window.clearTimeout(this.autoClearTimer);
  }

  openChoice(payload: ChoicePayload): void {
    this.currentChoice = payload;
    this.choiceEl.innerHTML = '';
    this.choicePromptEl.textContent = payload.prompt ?? '';
    this.choiceEl.appendChild(this.choicePromptEl);
    this.choiceRows = [];

    for (const opt of payload.options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-row';
      const num = document.createElement('span');
      num.className = 'choice-num';
      num.textContent = `[${opt.id}]`;
      const txt = document.createElement('span');
      txt.textContent = opt.text;
      btn.append(num, txt);
      btn.addEventListener('click', () => {
        this.selectChoiceOption(opt.id);
      });
      this.choiceEl.appendChild(btn);
      this.choiceRows.push(btn);
    }

    this.choiceEl.classList.remove('ui-hidden');
  }

  selectChoiceOption(optionId: 1 | 2 | 3): boolean {
    if (!this.currentChoice) return false;
    const choice = this.currentChoice;
    const opt = choice.options.find((o) => o.id === optionId);
    if (!opt) return false;

    const btn = this.choiceRows[optionId - 1];
    if (btn) btn.classList.add('selected');

    this.currentChoice = null;
    window.setTimeout(() => {
      this.choiceEl.classList.add('ui-hidden');
      this.onChoiceSelect(choice.choiceId, opt.id, opt.tone, opt.response);
    }, 180);
    return true;
  }

  closeChoice(): void {
    this.currentChoice = null;
    this.choiceEl.classList.add('ui-hidden');
  }

  update(dt: number): void {
    if (!this.typing) return;
    // 45 chars/sec typewriter reveal
    this.shownChars += dt * 48;
    const count = Math.min(this.fullText.length, Math.floor(this.shownChars));
    this.textEl.textContent = this.fullText.slice(0, count);
    if (count >= this.fullText.length) {
      this.typing = false;
    }
  }

  reset(): void {
    this.clearDialogue();
    this.closeChoice();
  }
}
