import * as THREE from 'three';

/**
 * Clean resource disposal utility for non-shared scene groups.
 * Ensures airlock scene swaps keep GPU memory flat.
 */
export function disposeObject3D(root: THREE.Object3D): void {
  const disposedGeometries = new Set<THREE.BufferGeometry>();
  const disposedMaterials = new Set<THREE.Material>();
  const disposedTextures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
      if (obj.geometry && !obj.geometry.userData['shared'] && !disposedGeometries.has(obj.geometry)) {
        disposedGeometries.add(obj.geometry);
        obj.geometry.dispose();
      }
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (!mat || mat.userData['shared'] || disposedMaterials.has(mat)) continue;
        disposedMaterials.add(mat);
        const std = mat as THREE.MeshStandardMaterial;
        const maps: Array<THREE.Texture | null | undefined> = [
          std.map,
          std.roughnessMap,
          std.metalnessMap,
          std.emissiveMap,
          std.normalMap,
          std.alphaMap,
        ];
        for (const tex of maps) {
          if (tex && !tex.userData['shared'] && !disposedTextures.has(tex)) {
            disposedTextures.add(tex);
            tex.dispose();
          }
        }
        mat.dispose();
      }
    }
  });
}

/**
 * Lightweight AssetLoader keeping shared assets cached across airlock transitions.
 * Uses clean procedural retro-realistic builders directly until optional CC0 GLBs
 * are enabled under public/assets/models/.
 */
export class AssetLoader {
  private sharedCache = new Map<string, THREE.Object3D>();
  private scenePreloaded = new Set<string>();

  registerShared(id: string, object: THREE.Object3D): void {
    this.sharedCache.set(id, object);
  }

  getShared(id: string): THREE.Object3D | undefined {
    return this.sharedCache.get(id);
  }

  markPreloaded(sceneId: string): void {
    this.scenePreloaded.add(sceneId);
  }

  isPreloaded(sceneId: string): boolean {
    return this.scenePreloaded.has(sceneId);
  }

  disposeAll(): void {
    for (const obj of this.sharedCache.values()) {
      disposeObject3D(obj);
    }
    this.sharedCache.clear();
    this.scenePreloaded.clear();
  }
}
