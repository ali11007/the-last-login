import * as THREE from 'three';
import { EventBus } from './EventBus';
import {
  createInitialGameState,
  getActivePuzzleId,
  recomputeToneProfile,
  type GameMode,
  type GameState,
  type ToneProfile,
} from './GameState';
import { InputManager } from './InputManager';
import { AssetLoader } from '../graphics/AssetLoader';
import { CameraRig } from '../graphics/CameraRig';
import { SceneManager } from '../graphics/SceneManager';
import { PostProcessPipeline } from '../graphics/VisualEffects';
import { PlayerController } from '../entities/PlayerController';
import { InteractionSystem } from '../systems/InteractionSystem';
import { PuzzleSystem } from '../systems/PuzzleSystem';
import { TerminalSystem } from '../systems/TerminalSystem';
import { UIManager } from '../ui/UIManager';
import { isPointInAABB } from '../utils/collision';
import { OBJECT_MONOLOGUE } from '../data/dialogue';

export class GameEngine {
  private renderer: THREE.WebGLRenderer;
  private bus = new EventBus();
  private state: GameState = createInitialGameState();
  private input: InputManager;
  private assetLoader = new AssetLoader();
  private cameraRig: CameraRig;
  private postProcess: PostProcessPipeline;
  private player = new PlayerController();
  private sceneManager: SceneManager;
  private interaction = new InteractionSystem(this.bus);
  private puzzleSystem = new PuzzleSystem(this.bus);
  private terminalSystem: TerminalSystem;
  private ui: UIManager;

  private rafId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private endingTimers: number[] = [];
  private disposed = false;

  // Elevator vibration flag
  private elevatorActive = false;
  // Pointer-lock guard to prevent programmatic unlocks or clue dismissal from opening Pause
  private expectedPointerUnlock = false;
  private clueDismissGuardUntil = 0;

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'default',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.cameraRig = new CameraRig(window.innerWidth / Math.max(1, window.innerHeight));

    this.terminalSystem = new TerminalSystem(this.bus, this.puzzleSystem, {
      onSolvedSceneSync: () => {
        this.sceneManager.current?.onStateSync?.(this.state);
      },
      onTriggerEnding: () => {
        this.startEndingChoreography();
      },
    });

    this.sceneManager = new SceneManager(this.renderer, this.bus, this.assetLoader, {
      onMount: (scene) => {
        // Ensure persistent Elliot model sits inside active scene graph
        if (this.player.group.parent) {
          this.player.group.parent.remove(this.player.group);
        }
        this.sceneManager.threeScene.add(this.player.group);
        this.player.setPosition(scene.spawn.x, scene.spawn.y, scene.spawn.z, scene.spawn.yaw);
        this.cameraRig.setAngles(scene.spawn.yaw, -0.09);
        this.cameraRig.clearOverrideImmediate();
        this.cameraRig.snapToPlayer(this.player.getPosition(), scene.colliders);
        this.interaction.clear();

        if (this.postProcess) {
          this.postProcess.setBloom(scene.bloomStrength ?? 0.32, scene.bloomThreshold ?? 0.78, 0.42);
        }

        if (scene.id === 'scene_street') {
          this.bus.emit('objective:whisper', { text: 'ACT II — MERCER STREET' });
          this.bus.emit('dialogue:show', { text: OBJECT_MONOLOGUE.strEntered });
        } else if (scene.id === 'scene_office') {
          this.bus.emit('objective:whisper', { text: 'ACT III — CORPORATE OFFICE, FLOOR 07' });
          this.bus.emit('dialogue:show', { text: OBJECT_MONOLOGUE.offEntered });
        } else if (scene.id === 'scene_server') {
          this.bus.emit('objective:whisper', { text: 'ACT IV — SERVER ROOM, SUBLEVEL B2' });
          this.bus.emit('dialogue:show', { text: OBJECT_MONOLOGUE.srvEntered });
        }
      },
      onRequestTerminal: (hostId) => {
        this.openTerminal(hostId);
      },
      onLoopTeleport: (x, y, z, yaw) => {
        this.player.setPosition(x, y, z, yaw);
        this.cameraRig.setAngles(yaw, -0.08);
        this.cameraRig.snapToPlayer(this.player.getPosition(), this.sceneManager.current?.colliders ?? []);
      },
    });

    this.postProcess = new PostProcessPipeline(
      this.renderer,
      this.sceneManager.threeScene,
      this.cameraRig.camera,
      window.innerWidth,
      window.innerHeight,
    );

    this.input = new InputManager(canvas, {
      onPointerLockChange: (locked) => {
        this.bus.emit('pointerlock:changed', { locked });
        if (locked) {
          this.expectedPointerUnlock = false;
          return;
        }
        if (this.expectedPointerUnlock) {
          this.expectedPointerUnlock = false;
          return;
        }
        if (performance.now() < this.clueDismissGuardUntil) {
          return;
        }
        // Dropping pointer lock during active exploration opens Pause cleanly
        if (this.state.mode === 'EXPLORING' && !this.ui.clueCard.isOpen) {
          this.setMode('PAUSED');
        }
      },
      onEscape: () => this.handleEscape(),
      onKeyDown: (e) => {
        if (this.ui.clueCard.isOpen && (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter')) {
          e.preventDefault();
          this.ui.clueCard.hide();
        }
      },
    });

    this.ui = new UIManager(uiRoot, this.bus, this.terminalSystem, () => this.state, {
      onPlay: () => this.startGame(),
      onResume: () => this.resumeGame(),
      onRestart: () => this.restartGame(),
      onTerminalClosed: () => {
        if (this.state.mode === 'TERMINAL') {
          this.setMode('EXPLORING');
          this.input.requestPointerLock();
        }
      },
      onClueClosed: () => {
        this.clueDismissGuardUntil = performance.now() + 350;
        this.input.clearKeys();
        this.input.markInteractUsed();
        if (this.state.mode === 'EXPLORING') {
          this.input.setMovementEnabled(true);
          this.input.requestPointerLock();
        }
      },
      onSettingsChange: (sens, bright) => {
        this.state.settings.mouseSensitivity = sens;
        this.state.settings.brightness = bright;
        this.renderer.toneMappingExposure = 1.08 * bright;
        this.bus.emit('settings:changed', { mouseSensitivity: sens, brightness: bright });
      },
      onChoiceSelected: (choiceId, option, tone: ToneProfile, response: string) => {
        this.state.choices[choiceId] = option;
        this.state.toneScores[tone] += 1;
        recomputeToneProfile(this.state);
        this.bus.emit('choice:selected', { choiceId, option, tone });
        this.bus.emit('dialogue:show', { text: response, important: true });
        if (this.state.mode === 'CHOICE') {
          this.setMode('EXPLORING');
          this.input.requestPointerLock();
        }
      },
    });

    // Listen to choice opens so mode & pointer lock switch deterministically
    this.bus.on('choice:open', () => {
      if (this.state.mode === 'EXPLORING') {
        this.setMode('CHOICE');
      }
    });
    this.bus.on('psych:vignette', (p) => {
      this.postProcess.triggerPsychPulse(p.intensity, p.color);
    });
    this.bus.on('elevator:update', (p) => {
      this.elevatorActive = p.active;
      this.cameraRig.setShake(p.active ? 0.012 : 0);
    });
    this.bus.on('clue:card', (p) => {
      if (p) {
        this.player.stopImmediately();
        this.input.clearKeys();
        this.input.setMovementEnabled(false);
        if (this.input.pointerLocked) {
          this.expectedPointerUnlock = true;
          this.input.exitPointerLock();
        }
      }
    });

    // Mount Act I live 3D scene behind Title Screen
    this.sceneManager.mount('scene_apartment', this.state);
    this.setMode('TITLE');

    // Asynchronously load any installed optional GLBs listed in public/assets/models/manifest.json
    void this.initOptionalGLTFs();

    window.addEventListener('resize', this.handleResize);
    canvas.addEventListener('mousedown', this.handleCanvasClick);
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  private async initOptionalGLTFs(): Promise<void> {
    await this.assetLoader.init();
    const elliotBundle = await this.assetLoader.loadElliotBundle();
    if (this.disposed) return;
    if (elliotBundle) {
      this.player.attachGLTFModel(elliotBundle.gltf, elliotBundle.extraClips);
    }
    await this.assetLoader.preloadSceneAssets(this.state.activeScene);
    if (this.disposed) return;
    this.sceneManager.applyLoadedAssetsToActive();
  }

  private handleCanvasClick = (): void => {
    if (this.state.mode === 'EXPLORING' && !this.ui.clueCard.isOpen && !this.input.pointerLocked) {
      this.input.requestPointerLock();
    }
  };

  private handleResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(w, h);
    this.cameraRig.resize(w, h);
    this.postProcess.resize(w, h);
  };

  private setMode(next: GameMode): void {
    const prev = this.state.mode;
    this.state.mode = next;
    this.ui.syncMode(next);

    if (next === 'EXPLORING') {
      this.input.setMovementEnabled(true);
      this.cameraRig.setFocusZoom(false);
    } else {
      this.input.setMovementEnabled(false);
      this.player.stopImmediately();
      this.interaction.clear();
      if (this.input.pointerLocked) {
        this.expectedPointerUnlock = true;
        this.input.exitPointerLock();
      }
    }

    if (next === 'TERMINAL') {
      this.cameraRig.setFocusZoom(true);
    }

    this.bus.emit('mode:changed', { prev, next });
  }

  private startGame(): void {
    this.cameraRig.releaseOverrideWithEase(1.15);
    this.setMode('EXPLORING');
    this.input.requestPointerLock();
    this.state.flags['apt_woke_up'] = true;
    this.bus.emit('objective:whisper', { text: 'ACT I — CHECK THE COMPUTER' });
    this.bus.emit('dialogue:show', { text: OBJECT_MONOLOGUE.aptWake, important: true });
  }

  private resumeGame(): void {
    this.setMode('EXPLORING');
    this.input.requestPointerLock();
  }

  private openTerminal(hostId: string): void {
    this.setMode('TERMINAL');
    this.bus.emit('terminal:open', { hostId });
  }

  private handleEscape(): void {
    if (this.ui.clueCard.isOpen) {
      this.ui.clueCard.hide();
      return;
    }
    if (this.state.mode === 'TERMINAL') {
      this.ui.terminal.close();
      return;
    }
    if (this.state.mode === 'EXPLORING') {
      this.setMode('PAUSED');
      return;
    }
    if (this.state.mode === 'PAUSED') {
      this.resumeGame();
    }
  }

  private startEndingChoreography(): void {
    this.clearEndingTimers();
    this.setMode('ENDING_CINEMATIC');
    this.ui.hud.setVisible(false);
    this.ui.dialogue.clearDialogue();

    const scene = this.sceneManager.current;
    const focus = scene?.getEndingFocus?.();
    if (focus) {
      this.cameraRig.setCinematicOverride(focus.pos, focus.look);
    }

    // Sequential back-to-front rack shutdown
    const steps = scene?.blackoutStepCount ?? 6;
    for (let i = 0; i < steps; i++) {
      this.endingTimers.push(
        window.setTimeout(() => {
          scene?.triggerBlackoutStep?.(i);
        }, 450 + i * 380),
      );
    }

    const fadeAt = 450 + steps * 380 + 350;
    this.endingTimers.push(
      window.setTimeout(() => {
        this.bus.emit('psych:screenfade', { opacity: 1, durationMs: 1400 });
      }, fadeAt),
    );
    this.endingTimers.push(
      window.setTimeout(() => {
        this.bus.emit('ending:start', undefined);
      }, fadeAt + 1450),
    );
  }

  private clearEndingTimers(): void {
    for (const id of this.endingTimers) {
      window.clearTimeout(id);
    }
    this.endingTimers = [];
  }

  private restartGame(): void {
    this.clearEndingTimers();
    const prevSettings = { ...this.state.settings };
    this.state = createInitialGameState();
    this.state.settings = prevSettings;
    this.elevatorActive = false;
    this.cameraRig.setShake(0);
    this.ui.resetAll();
    this.sceneManager.mount('scene_apartment', this.state);
    this.setMode('TITLE');
    this.bus.emit('game:restart', undefined);
  }

  private loop = (now: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsed += dt;

    const scene = this.sceneManager.current;
    this.ui.update(dt);

    if (scene) {
      if (this.state.mode === 'TITLE' && scene.getTitleCamera) {
        const tc = scene.getTitleCamera(this.elapsed);
        this.cameraRig.setCinematicOverride(tc.pos, tc.look);
      }

      if (this.state.mode === 'EXPLORING' && !this.ui.clueCard.isOpen) {
        const { dx, dy } = this.input.consumeMouseDelta();
        this.cameraRig.applyMouseDelta(dx, dy, this.state.settings.mouseSensitivity);

        const move = this.input.getMoveAxis();
        this.player.update(
          dt,
          move,
          this.cameraRig.getForwardXZ(),
          this.cameraRig.getRightXZ(),
          scene.colliders,
        );

        // Interact [E]
        this.interaction.update(
          this.cameraRig.camera,
          this.player.getPosition(),
          scene.interactables,
          this.state,
        );
        if (this.input.consumeInteract()) {
          if (this.interaction.interact(this.state)) {
            this.player.triggerInteract();
          }
        }

        // Progressive Hint [H]
        const activePuzzle = getActivePuzzleId(this.state);
        this.bus.emit('hint:available', { available: activePuzzle !== null });
        if (this.input.consumeHint() && activePuzzle) {
          this.puzzleSystem.requestHint(this.state, activePuzzle);
        }

        // Check spatial trigger volumes
        const pPos = this.player.getPosition();
        for (const trig of scene.triggers) {
          if (trig.once && trig.fired) continue;
          if (isPointInAABB(pPos.x, pPos.y + 0.9, pPos.z, trig.box)) {
            trig.fired = true;
            trig.onEnter();
          }
        }
      } else if (this.state.mode === 'CHOICE') {
        const pick = this.input.consumeDigitChoice();
        if (pick !== null) {
          this.ui.dialogue.selectChoiceOption(pick);
        }
      }

      // Keep subtle elevator shake updated even during airlock transitions
      if (this.elevatorActive) {
        this.cameraRig.setShake(0.012);
      }

      this.cameraRig.update(
        dt,
        this.player.getPosition(),
        scene.colliders,
        this.player.currentSpeed,
        this.player.isRunning,
        this.state.psychLevel,
        this.elapsed,
      );

      scene.update(dt, this.elapsed, this.player.getPosition(), this.cameraRig.camera.position);
    }

    this.input.endFrame();
    this.postProcess.render(dt, this.elapsed, this.state.psychLevel, this.sceneManager.threeScene, this.cameraRig.camera);
  };

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.clearEndingTimers();
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('mousedown', this.handleCanvasClick);
    this.input.dispose();
    this.sceneManager.disposeCurrent();
    this.postProcess.dispose();
    this.assetLoader.disposeAll();
    this.renderer.dispose();
  }
}
