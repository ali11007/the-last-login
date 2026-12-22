import type { GameState } from '../core/GameState';
import type { TerminalSystem, TermLine } from '../systems/TerminalSystem';

export class TerminalUI {
  readonly el: HTMLDivElement;
  private frame: HTMLDivElement;
  private hostLabel: HTMLSpanElement;
  private notesDrawer: HTMLDivElement;
  private output: HTMLDivElement;
  private inputRow: HTMLDivElement;
  private promptLabel: HTMLSpanElement;
  private input: HTMLInputElement;
  private flashOverlay: HTMLDivElement;

  private history: string[] = [];
  private historyIdx = -1;
  private hijacking = false;
  private terminalSystem: TerminalSystem;
  private getState: () => GameState;
  private onClose: () => void;

  constructor(
    terminalSystem: TerminalSystem,
    getState: () => GameState,
    onClose: () => void,
  ) {
    this.terminalSystem = terminalSystem;
    this.getState = getState;
    this.onClose = onClose;

    this.el = document.createElement('div');
    this.el.className = 'terminal-backdrop ui-hidden';

    this.frame = document.createElement('div');
    this.frame.className = 'terminal-frame';

    // Header bar
    const header = document.createElement('div');
    header.className = 'terminal-header';

    this.hostLabel = document.createElement('span');
    this.hostLabel.className = 'terminal-host';

    const right = document.createElement('div');
    right.className = 'terminal-header-right';

    const notesBtn = document.createElement('button');
    notesBtn.type = 'button';
    notesBtn.className = 'terminal-chip';
    notesBtn.textContent = 'NOTES';
    notesBtn.addEventListener('click', () => {
      this.renderNotes();
      this.notesDrawer.classList.toggle('ui-hidden');
      this.input.focus();
    });

    const exitBtn = document.createElement('button');
    exitBtn.type = 'button';
    exitBtn.className = 'terminal-chip';
    exitBtn.textContent = '[ESC] Exit';
    exitBtn.addEventListener('click', () => this.close());

    right.append(notesBtn, exitBtn);
    header.append(this.hostLabel, right);

    this.notesDrawer = document.createElement('div');
    this.notesDrawer.className = 'terminal-notes-drawer ui-hidden';

    this.output = document.createElement('div');
    this.output.className = 'terminal-output';

    this.inputRow = document.createElement('div');
    this.inputRow.className = 'terminal-input-row';

    this.promptLabel = document.createElement('span');
    this.promptLabel.className = 'terminal-prompt-label';
    this.promptLabel.textContent = '$';

    this.input = document.createElement('input');
    this.input.type = 'text';
    this.input.className = 'terminal-input';
    this.input.autocomplete = 'off';
    this.input.spellcheck = false;

    this.inputRow.append(this.promptLabel, this.input);

    this.flashOverlay = document.createElement('div');
    this.flashOverlay.className = 'terminal-flash-overlay ui-hidden';

    this.frame.append(header, this.notesDrawer, this.output, this.inputRow, this.flashOverlay);
    this.el.appendChild(this.frame);

    this.input.addEventListener('keydown', (e) => this.handleKeyDown(e));
    this.el.addEventListener('click', (e) => {
      if (e.target === this.frame || e.target === this.output) {
        this.input.focus();
      }
    });
  }

  open(hostId: string): void {
    const host = this.terminalSystem.openHost(hostId);
    this.hostLabel.textContent = host.promptHost;
    this.promptLabel.textContent = `${host.promptHost.split('@')[0]} $`;
    this.output.innerHTML = '';
    this.historyIdx = -1;
    this.hijacking = false;
    this.input.disabled = false;
    this.input.value = '';
    this.notesDrawer.classList.add('ui-hidden');
    this.flashOverlay.classList.add('ui-hidden');

    for (const line of host.welcomeLines) {
      this.appendLine({ text: line, kind: 'muted' });
    }
    this.renderNotes();
    this.el.classList.remove('ui-hidden');
    window.setTimeout(() => this.input.focus(), 30);
  }

  close(): void {
    if (this.el.classList.contains('ui-hidden')) return;
    this.el.classList.add('ui-hidden');
    this.input.blur();
    this.onClose();
  }

  triggerFlash(text: string, durationMs: number, color: 'cyan' | 'green' | 'amber' | 'red' = 'red'): void {
    this.flashOverlay.textContent = text;
    this.flashOverlay.style.color =
      color === 'green'
        ? '#4fbf7c'
        : color === 'amber'
          ? '#d99b43'
          : color === 'cyan'
            ? '#5ec4d4'
            : '#c84b4b';
    this.flashOverlay.classList.remove('ui-hidden');
    window.setTimeout(() => {
      this.flashOverlay.classList.add('ui-hidden');
    }, durationMs);
  }

  private renderNotes(): void {
    const notes = this.getState().clueNotes;
    this.notesDrawer.innerHTML = '';
    if (notes.length === 0) {
      const empty = document.createElement('span');
      empty.textContent = 'No clues logged yet. Inspect physical objects around the room.';
      this.notesDrawer.appendChild(empty);
      return;
    }
    for (const n of notes) {
      const item = document.createElement('div');
      item.className = 'terminal-note-item';
      item.innerHTML = `${n.label}: <span>${n.code}</span>`;
      this.notesDrawer.appendChild(item);
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (this.hijacking) {
      e.preventDefault();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const completed = this.terminalSystem.autocomplete(this.input.value);
      if (completed) this.input.value = completed;
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (this.history.length === 0) return;
      this.historyIdx = Math.min(this.history.length - 1, this.historyIdx + 1);
      this.input.value = this.history[this.history.length - 1 - this.historyIdx];
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (this.historyIdx <= 0) {
        this.historyIdx = -1;
        this.input.value = '';
        return;
      }
      this.historyIdx -= 1;
      this.input.value = this.history[this.history.length - 1 - this.historyIdx];
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      const raw = this.input.value;
      this.input.value = '';
      if (raw.trim()) {
        this.history.push(raw.trim());
        if (this.history.length > 20) this.history.shift();
      }
      this.historyIdx = -1;

      this.appendLine({ text: `$ ${raw}`, kind: 'cmd' });
      const res = this.terminalSystem.execute(raw, this.getState());
      if (res.clearScreen) {
        this.output.innerHTML = '';
        return;
      }
      for (const line of res.lines) {
        this.appendLine(line);
      }
      this.renderNotes();

      if (res.flashBorder) {
        const cls = res.flashBorder === 'green' ? 'flash-green' : 'flash-red';
        this.frame.classList.add(cls);
        window.setTimeout(() => this.frame.classList.remove(cls), 320);
      }
      if (res.shakeInput) {
        this.inputRow.classList.remove('shake');
        void this.inputRow.offsetWidth;
        this.inputRow.classList.add('shake');
      }
      if (res.startHijackGlitch) {
        this.runWhoamiHijack();
      }
      if (res.shouldClose) {
        this.close();
      }
    }
  }

  private runWhoamiHijack(): void {
    this.hijacking = true;
    this.input.disabled = true;
    const seq: Array<{ delay: number; val: string }> = [
      { delay: 220, val: 'e' },
      { delay: 320, val: 'el' },
      { delay: 420, val: 'ell' },
      { delay: 520, val: 'elli' },
      { delay: 620, val: 'ellio' },
      { delay: 740, val: 'ellio—' },
      { delay: 1120, val: 'elli' },
      { delay: 1220, val: 'el' },
      { delay: 1320, val: '' },
    ];
    for (const s of seq) {
      window.setTimeout(() => {
        this.input.value = s.val;
      }, s.delay);
    }
    window.setTimeout(() => {
      this.appendLine({ text: 'USER: UNKNOWN', kind: 'err' });
      this.triggerFlash('UNKNOWN', 320, 'red');
    }, 1520);
    window.setTimeout(() => {
      this.appendLine({ text: 'STATUS: RECALL READY', kind: 'warn' });
      this.appendLine({ text: 'EXECUTE FINAL RECALL [Y/N]', kind: 'ok' });
      this.input.disabled = false;
      this.hijacking = false;
      this.input.focus();
    }, 2050);
  }

  private appendLine(line: TermLine): void {
    const div = document.createElement('div');
    const kindCls =
      line.kind === 'cmd'
        ? 'term-cmd'
        : line.kind === 'ok'
          ? 'term-ok'
          : line.kind === 'warn'
            ? 'term-warn'
            : line.kind === 'err'
              ? 'term-err'
              : line.kind === 'muted'
                ? 'term-muted'
                : '';
    div.className = `term-line ${kindCls}`;
    if (line.highlightTerm) {
      const idx = line.text.toLowerCase().indexOf(line.highlightTerm.toLowerCase());
      if (idx >= 0) {
        const before = line.text.slice(0, idx);
        const match = line.text.slice(idx, idx + line.highlightTerm.length);
        const after = line.text.slice(idx + line.highlightTerm.length);
        div.append(document.createTextNode(before));
        const span = document.createElement('span');
        span.className = 'term-highlight';
        span.textContent = match;
        div.append(span, document.createTextNode(after));
      } else {
        div.textContent = line.text;
      }
    } else {
      div.textContent = line.text;
    }
    this.output.appendChild(div);
    this.output.scrollTop = this.output.scrollHeight;
  }
}
