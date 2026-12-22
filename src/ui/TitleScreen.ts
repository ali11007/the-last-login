export class TitleScreen {
  readonly el: HTMLDivElement;
  private controlsDrawer: HTMLDivElement;

  constructor(onPlay: () => void) {
    this.el = document.createElement('div');
    this.el.className = 'title-overlay';

    const kicker = document.createElement('div');
    kicker.className = 'title-kicker';
    kicker.textContent = '02:11 — SESSION ACTIVE';

    const heading = document.createElement('h1');
    heading.className = 'title-heading';
    heading.textContent = 'THE LAST LOGIN';

    const actions = document.createElement('div');
    actions.className = 'title-actions';

    const playBtn = document.createElement('button');
    playBtn.className = 'btn-primary';
    playBtn.type = 'button';
    playBtn.textContent = 'PLAY';
    playBtn.addEventListener('click', onPlay);

    const ctrlBtn = document.createElement('button');
    ctrlBtn.className = 'btn-secondary';
    ctrlBtn.type = 'button';
    ctrlBtn.textContent = 'CONTROLS';
    ctrlBtn.addEventListener('click', () => {
      this.controlsDrawer.classList.toggle('ui-hidden');
    });

    actions.append(playBtn, ctrlBtn);

    const footnote = document.createElement('div');
    footnote.className = 'title-footnote';
    footnote.textContent = 'No audio  ·  Desktop keyboard & mouse  ·  Single session (no saves)';

    this.controlsDrawer = document.createElement('div');
    this.controlsDrawer.className = 'title-controls-drawer ui-hidden';
    this.controlsDrawer.innerHTML = `
      <div class="controls-grid">
        <span class="controls-key">WASD</span><span>Move</span>
        <span class="controls-key">Mouse</span><span>Look (Pointer Lock)</span>
        <span class="controls-key">Shift</span><span>Run</span>
        <span class="controls-key">E</span><span>Interact / Inspect</span>
        <span class="controls-key">1 / 2 / 3</span><span>Perception choice</span>
        <span class="controls-key">H</span><span>Progressive hint</span>
        <span class="controls-key">ESC</span><span>Pause / Close overlay</span>
      </div>
    `;

    this.el.append(kicker, heading, actions, footnote, this.controlsDrawer);
  }

  setVisible(visible: boolean): void {
    this.el.classList.toggle('ui-hidden', !visible);
  }
}
