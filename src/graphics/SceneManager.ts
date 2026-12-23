import * as THREE from 'three';
import type { GameState, SceneId } from '../core/GameState';
import type { EventBus } from '../core/EventBus';
import { AssetLoader, disposeObject3D } from './AssetLoader';
import { createMoodEnvironment } from './VisualEffects';
import type { BuiltScene } from '../scenes/SceneBuilder';
import { buildApartmentScene } from '../scenes/apartment';
import { buildStreetScene } from '../scenes/street';
import { buildOfficeScene } from '../scenes/office';
import { buildServerScene } from '../scenes/server';

const NEXT_SCENE_MAP: Partial<Record<SceneId, SceneId>> = {
  scene_apartment: 'scene_street',
  scene_street: 'scene_office',
  scene_office: 'scene_server',
};

export class SceneManager {
  readonly threeScene = new THREE.Scene();
  private active: BuiltScene | null = null;
  private activeEnvTex: THREE.Texture | null = null;
  private renderer: THREE.WebGLRenderer;
  private bus: EventBus;
  private assetLoader: AssetLoader;
  private onMountCallback: (scene: BuiltScene) => void;
  private onRequestTerminal: (hostId: string) => void;
  private onLoopTeleport: (x: number, y: number, z: number, yaw: number) => void;

  constructor(
    renderer: THREE.WebGLRenderer,
    bus: EventBus,
    assetLoader: AssetLoader,
    callbacks: {
      onMount: (scene: BuiltScene) => void;
      onRequestTerminal: (hostId: string) => void;
      onLoopTeleport: (x: number, y: number, z: number, yaw: number) => void;
    },
  ) {
    this.renderer = renderer;
    this.bus = bus;
    this.assetLoader = assetLoader;
    this.onMountCallback = callbacks.onMount;
    this.onRequestTerminal = callbacks.onRequestTerminal;
    this.onLoopTeleport = callbacks.onLoopTeleport;
  }

  get current(): BuiltScene | null {
    return this.active;
  }

  mount(sceneId: SceneId, state: GameState): BuiltScene {
    // Cleanly dispose previous scene before mounting next (single active scene rule)
    this.disposeCurrent();

    let built: BuiltScene;
    switch (sceneId) {
      case 'scene_apartment':
        built = buildApartmentScene(
          this.bus,
          () => {
            this.transitionTo('scene_street', state);
          },
          this.onRequestTerminal,
        );
        break;
      case 'scene_street':
        built = buildStreetScene(
          this.bus,
          () => {
            this.transitionTo('scene_office', state);
          },
          this.onRequestTerminal,
        );
        break;
      case 'scene_office':
        built = buildOfficeScene(
          this.bus,
          () => {
            this.transitionTo('scene_server', state);
          },
          this.onRequestTerminal,
          this.onLoopTeleport,
        );
        break;
      case 'scene_server':
        built = buildServerScene(this.bus, this.onRequestTerminal);
        break;
    }

    this.threeScene.background = new THREE.Color(built.background);
    this.threeScene.fog = new THREE.FogExp2(built.fogColor, built.fogDensity);

    if (built.envConfig) {
      this.activeEnvTex = createMoodEnvironment(this.renderer, built.envConfig);
      this.threeScene.environment = this.activeEnvTex;
      this.threeScene.environmentIntensity = built.envIntensity ?? 0.65;
    } else {
      this.threeScene.environment = null;
    }

    this.threeScene.add(built.root);
    this.active = built;

    state.activeScene = sceneId;
    built.onStateSync?.(state);
    built.onAssetsReady?.(this.assetLoader);
    this.bus.emit('scene:changed', { sceneId });
    this.onMountCallback(built);

    // Preload any installed GLBs for the upcoming act in the background
    const nextId = NEXT_SCENE_MAP[sceneId];
    if (nextId) {
      void this.assetLoader.preloadSceneAssets(nextId);
    }

    return built;
  }

  applyLoadedAssetsToActive(): void {
    this.active?.onAssetsReady?.(this.assetLoader);
  }

  transitionTo(nextId: SceneId, state: GameState): void {
    // Subtle dark veil fade (zero loading screens / zero white flashes)
    this.bus.emit('psych:screenfade', { opacity: 1, durationMs: 360 });
    window.setTimeout(() => {
      this.mount(nextId, state);
      this.bus.emit('psych:screenfade', { opacity: 0, durationMs: 550 });
    }, 340);
  }

  disposeCurrent(): void {
    if (!this.active) return;
    this.active.disposeExtra?.();
    this.threeScene.remove(this.active.root);
    disposeObject3D(this.active.root);
    if (this.activeEnvTex) {
      this.threeScene.environment = null;
      this.activeEnvTex.dispose();
      this.activeEnvTex = null;
    }
    this.active = null;
  }
}
