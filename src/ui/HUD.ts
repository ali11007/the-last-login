import type { ElevatorPayload, HintPayload, InteractPromptPayload } from '../core/EventBus';

export class HUD {
  readonly el: HTMLDivElement;
  private reticle: HTMLDivElement;
  private prompt: HTMLDivElement;
  private objective: HTMLDivElement;
  private toast: HTMLDivElement;
  private hintReminder: HTMLDivElement;
  private hintBanner: HTMLDivElement;
  private elevator: HTMLDivElement;
  private elevatorFloor: HTMLDivElement;

  private toastTimer = 0;
  private objectiveTimer = 0;
  private hintBannerTimer = 0;

  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'hud-layer ui-hidden';

    this.reticle = document.createElement('div');
    this.reticle.className = 'hud-reticle';

    this.prompt = document.createElement('div');
    this.prompt.className = 'hud-prompt ui-hidden';

    this.objective = document.createElement('div');
    this.objective.className = 'hud-objective';

    this.toast = document.createElement('div');
    this.toast.className = 'hud-toast';

    this.hintReminder = document.createElement('div');
    this.hintReminder.className = 'hud-hint-reminder ui-hidden';
    this.hintReminder.textContent = '[H] Hint';

    this.hintBanner = document.createElement('div');
    this.hintBanner.className = 'hud-hint-banner';

    this.elevator = document.createElement('div');
    this.elevator.className = 'elevator-indicator ui-hidden';
    this.elevatorFloor = document.createElement('div');
    this.elevatorFloor.textContent = 'G';
    const sub = document.createElement('div');
    sub.className = 'elevator-sub';
    sub.textContent = 'ASCENDING';
    this.elevator.append(this.elevatorFloor, sub);

    this.el.append(
      this.reticle,
      this.prompt,
      this.objective,
      this.toast,
      this.hintReminder,
      this.hintBanner,
      this.elevator,
    );
  }

  setVisible(visible: boolean): void {
    this.el.classList.toggle('ui-hidden', !visible);
  }

  setPrompt(data: InteractPromptPayload | null): void {
    if (!data) {
      this.prompt.classList.add('ui-hidden');
      this.reticle.classList.remove('active', 'locked');
      return;
    }
    this.prompt.classList.remove('ui-hidden');
    this.prompt.classList.toggle('locked', !!data.locked);
    this.reticle.classList.toggle('active', !data.locked);
    this.reticle.classList.toggle('locked', !!data.locked);
    this.prompt.innerHTML = '';
    const key = document.createElement('span');
    key.className = 'key-badge';
    key.textContent = data.locked ? '[LOCKED]' : '[E]';
    const label = document.createElement('span');
    label.textContent = `${data.verb} ${data.label}`;
    this.prompt.append(key, label);
  }

  showObjective(text: string): void {
    this.objective.textContent = text;
    this.objective.classList.add('visible');
    window.clearTimeout(this.objectiveTimer);
    this.objectiveTimer = window.setTimeout(() => {
      this.objective.classList.remove('visible');
    }, 4500);
  }

  showToast(label: string): void {
    this.toast.textContent = label;
    this.toast.classList.add('visible');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toast.classList.remove('visible');
    }, 3400);
  }

  setHintAvailable(available: boolean): void {
    this.hintReminder.classList.toggle('ui-hidden', !available);
  }

  showHint(payload: HintPayload): void {
    this.hintBanner.textContent = `[HINT ${payload.tier}/${payload.maxTier}] ${payload.text}`;
    this.hintBanner.classList.add('visible');
    this.hintReminder.classList.add('pulse');
    window.clearTimeout(this.hintBannerTimer);
    this.hintBannerTimer = window.setTimeout(() => {
      this.hintBanner.classList.remove('visible');
      this.hintReminder.classList.remove('pulse');
    }, 7500);
  }

  setElevator(payload: ElevatorPayload): void {
    this.elevator.classList.toggle('ui-hidden', !payload.active);
    this.elevatorFloor.textContent = payload.floor;
  }

  reset(): void {
    this.setPrompt(null);
    this.toast.classList.remove('visible');
    this.objective.classList.remove('visible');
    this.hintBanner.classList.remove('visible');
    this.elevator.classList.add('ui-hidden');
  }
}
