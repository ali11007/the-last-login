import type { ClueCardPayload } from '../core/EventBus';

export class ClueCardUI {
  readonly el: HTMLDivElement;
  private card: HTMLDivElement;
  private titleEl: HTMLDivElement;
  private bodyEl: HTMLDivElement;
  private codeEl: HTMLSpanElement;
  private open = false;
  private onDismiss: () => void;

  constructor(onDismiss: () => void) {
    this.onDismiss = onDismiss;

    this.el = document.createElement('div');
    this.el.className = 'clue-backdrop ui-hidden';

    this.card = document.createElement('div');
    this.card.className = 'clue-card';

    this.titleEl = document.createElement('div');
    this.titleEl.className = 'clue-card-title';

    this.bodyEl = document.createElement('div');
    this.bodyEl.className = 'clue-card-body';

    const foot = document.createElement('div');
    foot.className = 'clue-card-foot';

    this.codeEl = document.createElement('span');

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'clue-dismiss-btn';
    closeBtn.textContent = '[E / ESC] Close';
    closeBtn.addEventListener('click', () => this.hide());

    foot.append(this.codeEl, closeBtn);
    this.card.append(this.titleEl, this.bodyEl, foot);
    this.el.appendChild(this.card);

    this.el.addEventListener('click', (e) => {
      if (e.target === this.el) this.hide();
    });
  }

  get isOpen(): boolean {
    return this.open;
  }

  show(payload: ClueCardPayload): void {
    this.open = true;
    this.card.className = `clue-card ${payload.variant}`;
    this.titleEl.textContent = payload.title;
    this.bodyEl.textContent = payload.lines.join('\n');
    this.codeEl.textContent = payload.extractedCode ? `Logged: ${payload.extractedCode}` : '';
    this.el.classList.remove('ui-hidden');
  }

  hide(): void {
    if (!this.open) return;
    this.open = false;
    this.el.classList.add('ui-hidden');
    this.onDismiss();
  }
}
