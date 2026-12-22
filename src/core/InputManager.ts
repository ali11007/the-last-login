export class InputManager {
  private keys = new Set<string>();
  private justPressed = new Map<string, number>();
  private mouseDeltaX = 0;
  private mouseDeltaY = 0;
  private isPointerLocked = false;
  private lastInteractTime = 0;
  private lastHintTime = 0;
  private domElement: HTMLElement;
  private onPointerLockChangeCb?: (locked: boolean) => void;
  private onEscapeCb?: () => void;
  private onKeyDownCb?: (e: KeyboardEvent) => void;
  private enabledForMovement = false;

  constructor(
    domElement: HTMLElement,
    callbacks: {
      onPointerLockChange?: (locked: boolean) => void;
      onEscape?: () => void;
      onKeyDown?: (e: KeyboardEvent) => void;
    } = {},
  ) {
    this.domElement = domElement;
    this.onPointerLockChangeCb = callbacks.onPointerLockChange;
    this.onEscapeCb = callbacks.onEscape;
    this.onKeyDownCb = callbacks.onKeyDown;

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('mousemove', this.handleMouseMove);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;

    // Ignore typing inside terminal inputs for game movement keys
    const target = e.target as HTMLElement | null;
    const isTyping =
      target !== null &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

    if (e.repeat && (code === 'KeyE' || code === 'Escape' || code === 'KeyH')) {
      return;
    }

    if (code === 'Escape') {
      e.preventDefault();
      this.onEscapeCb?.();
      return;
    }

    if (!isTyping) {
      if (this.onKeyDownCb) {
        this.onKeyDownCb(e);
        if (e.defaultPrevented) {
          this.justPressed.delete(code);
          return;
        }
      }
      if (!this.keys.has(code)) {
        this.justPressed.set(code, performance.now());
      }
      this.keys.add(code);
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleMouseMove = (e: MouseEvent): void => {
    if (!this.isPointerLocked || !this.enabledForMovement) return;
    // Clamp extreme browser jump spikes on pointer lock acquisition
    const dx = Math.max(-120, Math.min(120, e.movementX));
    const dy = Math.max(-120, Math.min(120, e.movementY));
    this.mouseDeltaX += dx;
    this.mouseDeltaY += dy;
  };

  private handleBlur = (): void => {
    this.clearKeys();
  };

  private handlePointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.domElement;
    this.isPointerLocked = locked;
    this.onPointerLockChangeCb?.(locked);
  };

  setMovementEnabled(enabled: boolean): void {
    this.enabledForMovement = enabled;
    if (!enabled) {
      this.mouseDeltaX = 0;
      this.mouseDeltaY = 0;
    }
  }

  clearKeys(): void {
    this.keys.clear();
    this.justPressed.clear();
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
  }

  requestPointerLock(): void {
    if (document.pointerLockElement === this.domElement) return;
    try {
      const maybePromise = this.domElement.requestPointerLock() as unknown as Promise<void> | undefined;
      if (maybePromise && typeof maybePromise.catch === 'function') {
        maybePromise.catch(() => {
          // Silently ignore browser gesture/focus rejection; pause menu handles click-to-resume
        });
      }
    } catch {
      // Ignored cleanly
    }
  }

  exitPointerLock(): void {
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock();
      } catch {
        // Ignored cleanly
      }
    }
  }

  get pointerLocked(): boolean {
    return this.isPointerLocked;
  }

  isDown(code: string): boolean {
    return this.enabledForMovement && this.keys.has(code);
  }

  getMoveAxis(): { x: number; z: number; run: boolean } {
    if (!this.enabledForMovement) {
      return { x: 0, z: 0, run: false };
    }
    let x = 0;
    let z = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) z += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) z -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;

    const len = Math.hypot(x, z);
    if (len > 1) {
      x /= len;
      z /= len;
    }
    const run = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    return { x, z, run };
  }

  consumeMouseDelta(): { dx: number; dy: number } {
    const dx = this.mouseDeltaX;
    const dy = this.mouseDeltaY;
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
    return { dx, dy };
  }

  markInteractUsed(): void {
    this.lastInteractTime = performance.now();
    this.justPressed.delete('KeyE');
  }

  consumeInteract(): boolean {
    if (!this.justPressed.has('KeyE')) return false;
    this.justPressed.delete('KeyE');
    const now = performance.now();
    if (now - this.lastInteractTime < 250) return false;
    this.lastInteractTime = now;
    return true;
  }

  consumeHint(): boolean {
    if (!this.justPressed.has('KeyH')) return false;
    this.justPressed.delete('KeyH');
    const now = performance.now();
    if (now - this.lastHintTime < 350) return false;
    this.lastHintTime = now;
    return true;
  }

  consumeDigitChoice(): 1 | 2 | 3 | null {
    if (this.justPressed.has('Digit1') || this.justPressed.has('Numpad1')) {
      this.justPressed.delete('Digit1');
      this.justPressed.delete('Numpad1');
      return 1;
    }
    if (this.justPressed.has('Digit2') || this.justPressed.has('Numpad2')) {
      this.justPressed.delete('Digit2');
      this.justPressed.delete('Numpad2');
      return 2;
    }
    if (this.justPressed.has('Digit3') || this.justPressed.has('Numpad3')) {
      this.justPressed.delete('Digit3');
      this.justPressed.delete('Numpad3');
      return 3;
    }
    return null;
  }

  consumeAdvance(): boolean {
    const space = this.justPressed.has('Space');
    const enter = this.justPressed.has('Enter');
    if (space) this.justPressed.delete('Space');
    if (enter) this.justPressed.delete('Enter');
    return space || enter;
  }

  endFrame(): void {
    this.justPressed.clear();
  }

  dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('mousemove', this.handleMouseMove);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
  }
}
