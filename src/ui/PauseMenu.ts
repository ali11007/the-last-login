export class PauseMenu {
  readonly el: HTMLDivElement;
  private sensInput: HTMLInputElement;
  private sensVal: HTMLSpanElement;
  private brightInput: HTMLInputElement;
  private brightVal: HTMLSpanElement;
  private confirmBox: HTMLDivElement;

  constructor(callbacks: {
    onResume: () => void;
    onRestart: () => void;
    onSettingsChange: (mouseSensitivity: number, brightness: number) => void;
  }) {
    this.el = document.createElement('div');
    this.el.className = 'pause-backdrop ui-hidden';

    const panel = document.createElement('div');
    panel.className = 'pause-panel';

    const title = document.createElement('div');
    title.className = 'pause-title';
    title.textContent = 'PAUSED';

    // Mouse sensitivity slider (session-only)
    const sensRow = document.createElement('div');
    sensRow.className = 'setting-row';
    const sensHead = document.createElement('div');
    sensHead.className = 'setting-header';
    const sensLabel = document.createElement('span');
    sensLabel.textContent = 'Mouse Sensitivity';
    this.sensVal = document.createElement('span');
    this.sensVal.textContent = '1.0x';
    sensHead.append(sensLabel, this.sensVal);
    this.sensInput = document.createElement('input');
    this.sensInput.type = 'range';
    this.sensInput.min = '0.4';
    this.sensInput.max = '2.0';
    this.sensInput.step = '0.1';
    this.sensInput.value = '1.0';
    sensRow.append(sensHead, this.sensInput);

    // Brightness slider (session-only)
    const brightRow = document.createElement('div');
    brightRow.className = 'setting-row';
    const brightHead = document.createElement('div');
    brightHead.className = 'setting-header';
    const brightLabel = document.createElement('span');
    brightLabel.textContent = 'Brightness / Exposure';
    this.brightVal = document.createElement('span');
    this.brightVal.textContent = '1.0x';
    brightHead.append(brightLabel, this.brightVal);
    this.brightInput = document.createElement('input');
    this.brightInput.type = 'range';
    this.brightInput.min = '0.8';
    this.brightInput.max = '1.4';
    this.brightInput.step = '0.05';
    this.brightInput.value = '1.0';
    brightRow.append(brightHead, this.brightInput);

    const emitSettings = (): void => {
      const s = parseFloat(this.sensInput.value);
      const b = parseFloat(this.brightInput.value);
      this.sensVal.textContent = `${s.toFixed(1)}x`;
      this.brightVal.textContent = `${b.toFixed(2)}x`;
      callbacks.onSettingsChange(s, b);
    };
    this.sensInput.addEventListener('input', emitSettings);
    this.brightInput.addEventListener('input', emitSettings);

    // Controls summary
    const controls = document.createElement('div');
    controls.className = 'controls-grid';
    controls.innerHTML = `
      <span class="controls-key">WASD / Shift</span><span>Move / Run</span>
      <span class="controls-key">E</span><span>Interact / Inspect</span>
      <span class="controls-key">H</span><span>Progressive hint</span>
      <span class="controls-key">ESC</span><span>Resume / Close</span>
    `;

    // Buttons
    const actions = document.createElement('div');
    actions.className = 'pause-actions';

    const resumeBtn = document.createElement('button');
    resumeBtn.type = 'button';
    resumeBtn.className = 'btn-primary';
    resumeBtn.textContent = 'RESUME';
    resumeBtn.addEventListener('click', callbacks.onResume);

    const restartBtn = document.createElement('button');
    restartBtn.type = 'button';
    restartBtn.className = 'btn-secondary btn-danger';
    restartBtn.textContent = 'RESTART';
    restartBtn.addEventListener('click', () => {
      this.confirmBox.classList.remove('ui-hidden');
    });

    this.confirmBox = document.createElement('div');
    this.confirmBox.className = 'restart-confirm ui-hidden';
    const warn = document.createElement('div');
    warn.textContent = 'Progress is not saved. Restart from beginning?';
    const cbtns = document.createElement('div');
    cbtns.className = 'restart-confirm-btns';
    const yesBtn = document.createElement('button');
    yesBtn.type = 'button';
    yesBtn.className = 'btn-secondary btn-danger';
    yesBtn.textContent = 'CONFIRM';
    yesBtn.addEventListener('click', () => {
      this.confirmBox.classList.add('ui-hidden');
      callbacks.onRestart();
    });
    const noBtn = document.createElement('button');
    noBtn.type = 'button';
    noBtn.className = 'btn-secondary';
    noBtn.textContent = 'CANCEL';
    noBtn.addEventListener('click', () => {
      this.confirmBox.classList.add('ui-hidden');
    });
    cbtns.append(yesBtn, noBtn);
    this.confirmBox.append(warn, cbtns);

    actions.append(resumeBtn, restartBtn, this.confirmBox);
    panel.append(title, sensRow, brightRow, controls, actions);
    this.el.appendChild(panel);
  }

  setVisible(visible: boolean): void {
    this.el.classList.toggle('ui-hidden', !visible);
    if (!visible) {
      this.confirmBox.classList.add('ui-hidden');
    }
  }
}
