import * as THREE from 'three';
import type { EventBus } from '../core/EventBus';
import type { GameState } from '../core/GameState';
import type { Interactable } from '../scenes/SceneBuilder';

export class InteractionSystem {
  private bus: EventBus;
  private currentTarget: Interactable | null = null;
  private highlightedMats = new Map<THREE.MeshStandardMaterial, { color: number; intensity: number }>();
  private readonly tmpVec = new THREE.Vector3();
  private readonly camFwd = new THREE.Vector3();

  constructor(bus: EventBus) {
    this.bus = bus;
  }

  get target(): Interactable | null {
    return this.currentTarget;
  }

  update(
    camera: THREE.PerspectiveCamera,
    playerPos: THREE.Vector3,
    interactables: readonly Interactable[],
    state: GameState,
  ): void {
    camera.getWorldDirection(this.camFwd);

    let best: Interactable | null = null;
    let bestScore = -Infinity;

    for (const item of interactables) {
      const maxD = item.maxDistance ?? 2.6;
      const dx = item.worldPos.x - playerPos.x;
      const dz = item.worldPos.z - playerPos.z;
      const horizDist = Math.hypot(dx, dz);
      if (horizDist > maxD) continue;

      this.tmpVec.copy(item.worldPos).sub(camera.position);
      const dist = this.tmpVec.length();
      if (dist < 0.01) continue;
      this.tmpVec.divideScalar(dist);

      const dot = this.camFwd.dot(this.tmpVec);
      if (dot < 0.45) continue;

      const score = dot * 0.65 + (1 - Math.min(1, horizDist / maxD)) * 0.35;
      if (score > bestScore) {
        bestScore = score;
        best = item;
      }
    }

    if (best !== this.currentTarget) {
      this.clearHighlight();
      this.currentTarget = best;
      this.applyHighlight(best);
    }

    if (best) {
      const p = best.getPrompt
        ? best.getPrompt(state)
        : { verb: best.verb, label: best.label, locked: false };
      this.bus.emit('interact:prompt', p);
    } else {
      this.bus.emit('interact:prompt', null);
    }
  }

  interact(state: GameState): boolean {
    if (!this.currentTarget) return false;
    this.currentTarget.onInteract(state);
    return true;
  }

  clear(): void {
    this.clearHighlight();
    this.currentTarget = null;
    this.bus.emit('interact:prompt', null);
  }

  private applyHighlight(item: Interactable | null): void {
    if (!item?.highlightMeshes) return;
    for (const mesh of item.highlightMeshes) {
      if (mesh.material instanceof THREE.MeshStandardMaterial) {
        this.highlightedMats.set(mesh.material, {
          color: mesh.material.emissive.getHex(),
          intensity: mesh.material.emissiveIntensity,
        });
        mesh.material.emissive.setHex(0x2a5a64);
        mesh.material.emissiveIntensity = 0.55;
      }
    }
  }

  private clearHighlight(): void {
    for (const [mat, prev] of this.highlightedMats.entries()) {
      mat.emissive.setHex(prev.color);
      mat.emissiveIntensity = prev.intensity;
    }
    this.highlightedMats.clear();
  }
}
