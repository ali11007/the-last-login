import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { SceneId } from '../core/GameState';
import { ASSET_MANIFEST } from '../data/assetManifest';

interface ModelsManifestFile {
  installed?: string[];
}

/**
 * Clean resource disposal utility for non-shared scene groups.
 * Ensures airlock scene swaps keep GPU memory flat without disposing cached GLB templates.
 */
export function disposeObject3D(root: THREE.Object3D, forceShared = false): void {
  const disposedGeometries = new Set<THREE.BufferGeometry>();
  const disposedMaterials = new Set<THREE.Material>();
  const disposedTextures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    if (
      obj instanceof THREE.Mesh ||
      obj instanceof THREE.Line ||
      obj instanceof THREE.Points ||
      obj instanceof THREE.Sprite
    ) {
      if (
        'geometry' in obj &&
        obj.geometry &&
        (forceShared || !obj.geometry.userData['shared']) &&
        !disposedGeometries.has(obj.geometry)
      ) {
        disposedGeometries.add(obj.geometry);
        obj.geometry.dispose();
      }
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (!mat || (!forceShared && mat.userData['shared']) || disposedMaterials.has(mat)) continue;
        disposedMaterials.add(mat);
        const std = mat as THREE.MeshStandardMaterial & { bumpMap?: THREE.Texture | null; aoMap?: THREE.Texture | null };
        const maps: Array<THREE.Texture | null | undefined> = [
          std.map,
          std.roughnessMap,
          std.metalnessMap,
          std.emissiveMap,
          std.normalMap,
          std.bumpMap,
          std.aoMap,
          std.alphaMap,
        ];
        for (const tex of maps) {
          if (tex && (forceShared || !tex.userData['shared']) && !disposedTextures.has(tex)) {
            disposedTextures.add(tex);
            tex.dispose();
          }
        }
        mat.dispose();
      }
    }
  });
}

function markTreeShared(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.userData['shared'] = true;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        mat.userData['shared'] = true;
        const std = mat as THREE.MeshStandardMaterial;
        for (const tex of [std.map, std.roughnessMap, std.metalnessMap, std.emissiveMap, std.normalMap, std.alphaMap]) {
          if (tex) tex.userData['shared'] = true;
        }
      }
    }
  });
}

/**
 * Scales an arbitrary GLB scene uniformly to targetHeight, centers X/Z at 0,
 * and rests its bottom cleanly on Y = 0.
 */
export function normalizeModelToHeight(model: THREE.Object3D, targetHeight: number): THREE.Group {
  const wrapper = new THREE.Group();
  wrapper.add(model);
  wrapper.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(model);
  if (box.isEmpty()) return wrapper;

  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  if (size.y > 0.0001) {
    const scale = targetHeight / size.y;
    model.scale.multiplyScalar(scale);
    model.updateMatrixWorld(true);
    box.setFromObject(model);
    box.getCenter(center);
  }

  model.position.x -= center.x;
  model.position.z -= center.z;
  model.position.y -= box.min.y;
  return wrapper;
}

/**
 * Real GLTFLoader-backed asset manager with safe procedural fallback.
 * Reads public/assets/models/manifest.json once to avoid 404 console spam when
 * optional external GLBs are not installed.
 */
export class AssetLoader {
  private gltfLoader = new GLTFLoader();
  private installedIds = new Set<string>();
  private gltfCache = new Map<string, GLTF>();
  private inFlight = new Map<string, Promise<GLTF | null>>();
  private sharedCache = new Map<string, THREE.Object3D>();
  private scenePreloaded = new Set<string>();
  private initPromise: Promise<void> | null = null;
  private initialized = false;

  init(): Promise<void> {
    if (this.initPromise) return this.initPromise;
    this.initPromise = (async () => {
      try {
        const res = await fetch('./assets/models/manifest.json', { cache: 'no-store' });
        if (!res.ok) {
          this.initialized = true;
          return;
        }
        const json = (await res.json()) as ModelsManifestFile;
        if (Array.isArray(json.installed)) {
          for (const id of json.installed) {
            if (typeof id === 'string' && id.trim()) {
              this.installedIds.add(id.trim());
            }
          }
        }
      } catch {
        // Optional manifest unavailable — remain cleanly on procedural assets
      } finally {
        this.initialized = true;
      }
    })();
    return this.initPromise;
  }

  get isInitialized(): boolean {
    return this.initialized;
  }

  hasInstalled(id: string): boolean {
    return this.installedIds.has(id);
  }

  async loadGLTF(id: string): Promise<GLTF | null> {
    await this.init();
    const entry = ASSET_MANIFEST[id];
    if (!entry || !this.installedIds.has(id)) return null;

    const cached = this.gltfCache.get(id);
    if (cached) return cached;

    const pending = this.inFlight.get(id);
    if (pending) return pending;

    const promise = this.gltfLoader
      .loadAsync(entry.url)
      .then((gltf) => {
        gltf.scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
        markTreeShared(gltf.scene);
        this.gltfCache.set(id, gltf);
        return gltf;
      })
      .catch((err) => {
        console.warn(`[AssetLoader] Failed to load "${id}" from ${entry.url}; falling back to procedural mesh.`, err);
        return null;
      })
      .finally(() => {
        this.inFlight.delete(id);
      });

    this.inFlight.set(id, promise);
    return promise;
  }

  getCachedGLTF(id: string): GLTF | null {
    return this.gltfCache.get(id) ?? null;
  }

  /**
   * Returns a cloned, height-normalized instance of a cached GLB template.
   * Shared GPU geometry/materials stay intact when individual scenes dispose.
   */
  instantiateProp(id: string): THREE.Group | null {
    const entry = ASSET_MANIFEST[id];
    const gltf = this.gltfCache.get(id);
    if (!entry || !gltf) return null;
    const cloned = gltf.scene.clone(true);
    if (entry.targetHeight) {
      return normalizeModelToHeight(cloned, entry.targetHeight);
    }
    const wrapper = new THREE.Group();
    wrapper.add(cloned);
    return wrapper;
  }

  async preloadSceneAssets(sceneId: SceneId): Promise<void> {
    await this.init();
    if (this.scenePreloaded.has(sceneId)) return;
    const tasks: Array<Promise<GLTF | null>> = [];
    for (const entry of Object.values(ASSET_MANIFEST)) {
      if (entry.scenes?.includes(sceneId) && this.installedIds.has(entry.id)) {
        tasks.push(this.loadGLTF(entry.id));
      }
    }
    await Promise.all(tasks);
    this.scenePreloaded.add(sceneId);
  }

  async loadElliotBundle(): Promise<{ gltf: GLTF; extraClips: THREE.AnimationClip[] } | null> {
    await this.init();
    const gltf = await this.loadGLTF('char_elliot');
    if (!gltf) return null;

    const clipIds: Array<{ id: string; alias: string }> = [
      { id: 'anim_elliot_idle', alias: 'Idle' },
      { id: 'anim_elliot_walk', alias: 'Walk' },
      { id: 'anim_elliot_run', alias: 'Run' },
    ];
    const extraClips: THREE.AnimationClip[] = [];
    const results = await Promise.all(clipIds.map((c) => this.loadGLTF(c.id)));
    for (let i = 0; i < results.length; i++) {
      const clipGltf = results[i];
      if (clipGltf && clipGltf.animations.length > 0) {
        const clip = clipGltf.animations[0].clone();
        clip.name = clipIds[i].alias;
        extraClips.push(clip);
      }
    }
    return { gltf, extraClips };
  }

  registerShared(id: string, object: THREE.Object3D): void {
    markTreeShared(object);
    this.sharedCache.set(id, object);
  }

  getShared(id: string): THREE.Object3D | undefined {
    return this.sharedCache.get(id);
  }

  isPreloaded(sceneId: string): boolean {
    return this.scenePreloaded.has(sceneId);
  }

  disposeAll(): void {
    for (const gltf of this.gltfCache.values()) {
      disposeObject3D(gltf.scene, true);
    }
    this.gltfCache.clear();
    this.inFlight.clear();
    for (const obj of this.sharedCache.values()) {
      disposeObject3D(obj, true);
    }
    this.sharedCache.clear();
    this.scenePreloaded.clear();
  }
}
