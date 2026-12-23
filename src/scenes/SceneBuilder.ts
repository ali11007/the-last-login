import * as THREE from 'three';
import type { GameState, SceneId } from '../core/GameState';
import { createAABBFromCenter, type AABB } from '../utils/collision';
import type { AssetLoader } from '../graphics/AssetLoader';
import type { LightingRig } from '../graphics/LightingRig';
import {
  createFloorPool,
  createGlowSprite,
  type EnvMoodConfig,
} from '../graphics/VisualEffects';

export type InteractActionType = 'inspect' | 'choice' | 'terminal' | 'switch' | 'door';

export interface Interactable {
  id: string;
  verb: string;
  label: string;
  type: InteractActionType;
  worldPos: THREE.Vector3;
  maxDistance?: number;
  highlightMeshes?: THREE.Mesh[];
  getPrompt?: (state: GameState) => { verb: string; label: string; locked?: boolean } | null;
  onInteract: (state: GameState) => void;
}

export interface TriggerVolume {
  id: string;
  box: AABB;
  once: boolean;
  fired: boolean;
  onEnter: () => void;
}

export interface DoorHandle {
  group: THREE.Group;
  panel: THREE.Mesh;
  ledMat: THREE.MeshBasicMaterial;
  collider: AABB;
  open: boolean;
  closedX: number;
  setUnlocked: (unlocked: boolean) => void;
  setOpen: (open: boolean) => void;
}

export interface BuiltScene {
  id: SceneId;
  root: THREE.Group;
  lighting: LightingRig;
  background: number;
  fogColor: number;
  fogDensity: number;
  envConfig?: EnvMoodConfig;
  envIntensity?: number;
  bloomStrength?: number;
  bloomThreshold?: number;
  colliders: AABB[];
  interactables: Interactable[];
  triggers: TriggerVolume[];
  spawn: { x: number; y: number; z: number; yaw: number };
  update: (dt: number, elapsed: number, playerPos: THREE.Vector3, cameraPos: THREE.Vector3) => void;
  onStateSync?: (state: GameState) => void;
  onAssetsReady?: (loader: AssetLoader) => void;
  disposeExtra?: () => void;
  getTitleCamera?: (elapsed: number) => { pos: THREE.Vector3; look: THREE.Vector3 };
  getEndingFocus?: () => { pos: THREE.Vector3; look: THREE.Vector3 };
  triggerBlackoutStep?: (stepIndex: number) => void;
  blackoutStepCount?: number;
}

export function addWallBox(
  parent: THREE.Group,
  colliders: AABB[],
  id: string,
  cx: number,
  cy: number,
  cz: number,
  w: number,
  h: number,
  d: number,
  material: THREE.Material,
  opts?: { collide?: boolean; blocksCamera?: boolean; castShadow?: boolean; receiveShadow?: boolean },
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.name = id;
  mesh.position.set(cx, cy, cz);
  mesh.castShadow = opts?.castShadow ?? false;
  mesh.receiveShadow = opts?.receiveShadow ?? true;
  parent.add(mesh);

  if (opts?.collide !== false) {
    colliders.push(createAABBFromCenter(id, cx, cy, cz, w, h, d, true, opts?.blocksCamera ?? true));
  }
  return mesh;
}

export function addFloorPlane(
  parent: THREE.Group,
  id: string,
  cx: number,
  y: number,
  cz: number,
  w: number,
  d: number,
  material: THREE.Material,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material);
  mesh.name = id;
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(cx, y, cz);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function addCeilingPlane(
  parent: THREE.Group,
  id: string,
  cx: number,
  y: number,
  cz: number,
  w: number,
  d: number,
  material: THREE.Material,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material);
  mesh.name = id;
  mesh.rotation.x = Math.PI / 2;
  mesh.position.set(cx, y, cz);
  parent.add(mesh);
  return mesh;
}

export function createDoorAssembly(
  parent: THREE.Group,
  colliders: AABB[],
  id: string,
  x: number,
  z: number,
  rotationY = 0,
  width = 1.25,
  height = 2.25,
): DoorHandle {
  const group = new THREE.Group();
  group.name = id;
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;
  parent.add(group);

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1c2128, roughness: 0.6, metalness: 0.5 });
  const panelMat = new THREE.MeshStandardMaterial({ color: 0x2a313a, roughness: 0.68, metalness: 0.3 });

  // Frame posts + header
  const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.1, height + 0.1, 0.2), frameMat);
  leftPost.position.set(-width / 2 - 0.05, (height + 0.1) / 2, 0);
  const rightPost = leftPost.clone();
  rightPost.position.x = width / 2 + 0.05;
  const header = new THREE.Mesh(new THREE.BoxGeometry(width + 0.2, 0.12, 0.22), frameMat);
  header.position.set(0, height + 0.06, 0);
  group.add(leftPost, rightPost, header);

  // Sliding/opening door leaf
  const panel = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.08), panelMat);
  panel.position.set(0, height / 2, 0);
  panel.castShadow = true;
  panel.receiveShadow = true;
  group.add(panel);

  // Metallic handle bar
  const handle = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.24, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x7c8691, metalness: 0.8, roughness: 0.3 }),
  );
  handle.position.set(width / 2 - 0.16, 1.05, 0);
  group.add(handle);

  // Status LED strip (Red locked -> Green unlocked) + soft glow halo
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xc84b4b });
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.25), ledMat);
  led.position.set(0, height + 0.22, 0);
  group.add(led);

  const ledHalo = createGlowSprite(0xc84b4b, 0.85, 0.42);
  ledHalo.position.set(0, height + 0.22, 0.16);
  const ledHaloBack = createGlowSprite(0xc84b4b, 0.85, 0.42);
  ledHaloBack.position.set(0, height + 0.22, -0.16);
  group.add(ledHalo, ledHaloBack);

  // Subtle floor light bleed strip beneath door gap
  const seamMat = new THREE.MeshBasicMaterial({
    color: 0xc84b4b,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const seam = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.92, 0.36), seamMat);
  seam.rotation.x = -Math.PI / 2;
  seam.position.set(0, 0.012, 0.18);
  group.add(seam);

  // Collider sized according to orientation
  const isRotated = Math.abs(Math.sin(rotationY)) > 0.7;
  const cw = isRotated ? 0.24 : width;
  const cd = isRotated ? width : 0.24;
  const collider = createAABBFromCenter(`${id}_col`, x, height / 2, z, cw, height, cd, true, true);
  colliders.push(collider);

  const doorHandle: DoorHandle = {
    group,
    panel,
    ledMat,
    collider,
    open: false,
    closedX: 0,
    setUnlocked: (unlocked: boolean) => {
      const col = unlocked ? 0x4fbf7c : 0xc84b4b;
      ledMat.color.setHex(col);
      ledHalo.material.color.setHex(col);
      ledHaloBack.material.color.setHex(col);
      seamMat.color.setHex(col);
    },
    setOpen: (open: boolean) => {
      doorHandle.open = open;
      collider.enabled = !open;
      panel.position.x = open ? width * 0.92 : 0;
    },
  };
  return doorHandle;
}

export function buildDeskWithMonitor(
  parent: THREE.Group,
  colliders: AABB[],
  id: string,
  x: number,
  z: number,
  rotationY: number,
  screenTex: THREE.Texture,
  opts?: { withGlow?: boolean; glowColor?: number; monitorScale?: number },
): { group: THREE.Group; screenMesh: THREE.Mesh; chair: THREE.Group } {
  const group = new THREE.Group();
  group.name = id;
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;
  parent.add(group);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x2f251e, roughness: 0.58, metalness: 0.08 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1a1f26, roughness: 0.42, metalness: 0.68 });

  // Tabletop
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.06, 0.76), woodMat);
  top.position.y = 0.76;
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  // Subtle front bevel edge trim
  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.018, 0.02), darkMetal);
  trim.position.set(0, 0.76, 0.382);
  group.add(trim);

  // Legs
  const legGeo = new THREE.BoxGeometry(0.06, 0.74, 0.06);
  for (const [lx, lz] of [
    [-0.7, -0.32],
    [0.7, -0.32],
    [-0.7, 0.32],
    [0.7, 0.32],
  ] as const) {
    const leg = new THREE.Mesh(legGeo, darkMetal);
    leg.position.set(lx, 0.37, lz);
    leg.castShadow = true;
    group.add(leg);
  }

  // Monitor stand + housing
  const ms = opts?.monitorScale ?? 1;
  const standBase = new THREE.Mesh(new THREE.BoxGeometry(0.24 * ms, 0.025, 0.2), darkMetal);
  standBase.position.set(0, 0.805, -0.18);
  const standNeck = new THREE.Mesh(new THREE.BoxGeometry(0.06 * ms, 0.18 * ms, 0.05), darkMetal);
  standNeck.position.set(0, 0.89, -0.22);
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.68 * ms, 0.42 * ms, 0.1), darkMetal);
  housing.position.set(0, 1.08 * ms, -0.2);
  housing.castShadow = true;
  group.add(standBase, standNeck, housing);

  // Glowing 2D canvas screen face
  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.61 * ms, 0.35 * ms),
    new THREE.MeshBasicMaterial({ map: screenTex }),
  );
  screenMesh.position.set(0, 1.08 * ms, -0.146);
  group.add(screenMesh);

  // Keyboard & mouse
  const kb = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.022, 0.15), darkMetal);
  kb.position.set(0, 0.802, 0.12);
  const mouse = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.024, 0.1), darkMetal);
  mouse.position.set(0.32, 0.802, 0.14);
  group.add(kb, mouse);

  // Simple PC tower on floor
  const tower = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.46, 0.48), darkMetal);
  tower.position.set(0.56, 0.23, -0.05);
  tower.castShadow = true;
  const powerLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.025, 0.015, 0.01),
    new THREE.MeshBasicMaterial({ color: opts?.withGlow ? (opts.glowColor ?? 0x5ec4d4) : 0x3b6370 }),
  );
  powerLed.position.set(0.56, 0.4, 0.195);
  group.add(tower, powerLed);

  // Tiny soft halo on PC power LED
  const pwrHalo = createGlowSprite(opts?.withGlow ? (opts.glowColor ?? 0x5ec4d4) : 0x3b6370, 0.16, 0.45);
  pwrHalo.position.set(0.56, 0.4, 0.215);
  group.add(pwrHalo);

  // Swivel chair pulled back slightly
  const chair = new THREE.Group();
  chair.position.set(0.12, 0, 0.72);
  chair.rotation.y = -0.25;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.07, 0.46), new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.86 }));
  seat.position.y = 0.48;
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.06), new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.86 }));
  back.position.set(0, 0.77, 0.21);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.44, 6), darkMetal);
  stem.position.y = 0.24;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 6), darkMetal);
  base.position.y = 0.04;
  chair.add(seat, back, stem, base);
  group.add(chair);

  if (opts?.withGlow) {
    const gc = opts.glowColor ?? 0x4cc3d9;
    const pt = new THREE.PointLight(gc, 2.5, 5.8, 2);
    pt.position.set(0, 1.15, 0.35);
    group.add(pt);

    // Subtle tabletop screen bounce & floor pool spill
    const deskPool = createFloorPool(gc, 0.65, 0.38, 0.22);
    deskPool.position.set(0, 0.794, 0.08);
    group.add(deskPool);

    const floorPool = createFloorPool(gc, 1.35, 1.15, 0.16);
    floorPool.position.set(0, 0.015, 0.82);
    group.add(floorPool);

    const screenHalo = createGlowSprite(gc, 1.1, 0.16);
    screenHalo.position.set(0, 1.08 * ms, -0.05);
    group.add(screenHalo);
  }

  // Collider for desk footprint
  const isRotated = Math.abs(Math.sin(rotationY)) > 0.7;
  const cw = isRotated ? 0.85 : 1.6;
  const cd = isRotated ? 1.6 : 0.85;
  colliders.push(createAABBFromCenter(`${id}_col`, x, 0.5, z, cw, 1.0, cd, true, false));

  // Collider for swivel chair in world space
  const cSin = Math.sin(rotationY);
  const cCos = Math.cos(rotationY);
  const chx = x + 0.12 * cCos + 0.72 * cSin;
  const chz = z - 0.12 * cSin + 0.72 * cCos;
  colliders.push(createAABBFromCenter(`${id}_chair_col`, chx, 0.52, chz, 0.5, 1.04, 0.5, true, false));

  return { group, screenMesh, chair };
}
