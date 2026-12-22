import { ENDING_BEATS } from '../data/endingScript';

export class EndingUI {
  readonly el: HTMLDivElement;
  private linesContainer: HTMLDivElement;
  private titleCard: HTMLDivElement;
  private playAgainBtn: HTMLButtonElement;
  private timers: number[] = [];

  constructor(onPlayAgain: () => void) {
    this.el = document.createElement('div');
    this.el.className = 'ending-overlay ui-hidden';

    this.linesContainer = document.createElement('div');

    this.titleCard = document.createElement('div');
    this.titleCard.className = 'ending-card-title';
    this.titleCard.textContent = 'THE LAST LOGIN';

    this.playAgainBtn = document.createElement('button');
    this.playAgainBtn.type = 'button';
    this.playAgainBtn.className = 'btn-primary ending-play-again';
    this.playAgainBtn.textContent = 'PLAY AGAIN';
    this.playAgainBtn.addEventListener('click', onPlayAgain);

    this.el.append(this.linesContainer, this.titleCard, this.playAgainBtn);
  }

  start(): void {
    this.clearTimers();
    this.linesContainer.innerHTML = '';
    this.titleCard.classList.remove('visible');
    this.playAgainBtn.classList.remove('visible');
    this.el.classList.remove('ui-hidden');

    window.setTimeout(() => {
      this.el.classList.add('visible');
    }, 60);

    let elapsed = 900;
    for (const beat of ENDING_BEATS) {
      const p = document.createElement('div');
      p.className = `ending-line ${beat.kind === 'muted' ? 'muted' : beat.kind === 'accent' ? 'accent' : ''}`;
      p.textContent = beat.text;
      this.linesContainer.appendChild(p);

      const t = window.setTimeout(() => {
        p.classList.add('visible');
      }, elapsed);
      this.timers.push(t);
      elapsed += beat.durationMs;
    }

    this.timers.push(
      window.setTimeout(() => {
        this.titleCard.classList.add('visible');
      }, elapsed + 700),
    );
    this.timers.push(
      window.setTimeout(() => {
        this.playAgainBtn.classList.add('visible');
      }, elapsed + 1900),
    );
  }

  hide(): void {
    this.clearTimers();
    this.el.classList.remove('visible');
    this.el.classList.add('ui-hidden');
  }

  private clearTimers(): void {
    for (const id of this.timers) {
      window.clearTimeout(id);
    }
    this.timers = [];
  }
}
