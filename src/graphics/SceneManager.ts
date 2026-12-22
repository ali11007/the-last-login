import * as THREE from 'three';
import type { GameState, SceneId } from '../core/GameState';
import type { EventBus } from '../core/EventBus';
import { disposeObject3D } from './AssetLoader';
import type { BuiltScene } from '../scenes/SceneBuilder';
import { buildApartmentScene } from '../scenes/apartment';
import { buildStreetScene } from '../scenes/street';
import { buildOfficeScene } from '../scenes/office';
import { buildServerScene } from '../scenes/server';

export class SceneManager {
  readonly threeScene = new THREE.Scene();
  private active: BuiltScene | null = null;
  private bus: EventBus;
  private onMountCallback: (scene: BuiltScene) => void;
  private onRequestTerminal: (hostId: string) => void;
  private onLoopTeleport: (x: number, y: number, z: number, yaw: number) => void;

  constructor(
    bus: EventBus,
    callbacks: {
      onMount: (scene: BuiltScene) => void;
      onRequestTerminal: (hostId: string) => void;
      onLoopTeleport: (x: number, y: number, z: number, yaw: number) => void;
    },
  ) {
    this.bus = bus;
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
    this.threeScene.add(built.root);
    this.active = built;

    state.activeScene = sceneId;
    built.onStateSync?.(state);
    this.bus.emit('scene:changed', { sceneId });
    this.onMountCallback(built);
    return built;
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
    this.active = null;
  }
}
