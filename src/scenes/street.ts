import * as THREE from 'three';
import { PlayerController } from '../entities/PlayerController';
import { LightingRig, createAccentPointLight } from '../graphics/LightingRig';
import {
  createFloorPool,
  createGlowSprite,
  createMistWisps,
  createPuddleRipples,
  createRainSystem,
  createVolumetricCone,
} from '../graphics/VisualEffects';
import { createAABBFromCenter, type AABB } from '../utils/collision';
import {
  createAsphaltMaps,
  createBrickMaps,
  createConcreteMaps,
  createFacadeWindowsTexture,
  createGraffitiTexture,
  createMonitorScreenTexture,
  createPosterTexture,
  createReceiptTexture,
  createSidewalkMaps,
  createStorefrontReflectionTexture,
} from '../utils/canvasTextures';
import {
  addCeilingPlane,
  addFloorPlane,
  addWallBox,
  createDoorAssembly,
  type BuiltScene,
  type Interactable,
  type TriggerVolume,
} from './SceneBuilder';
import { OBJECT_MONOLOGUE } from '../data/dialogue';
import { addClue, type GameState } from '../core/GameState';
import type { EventBus } from '../core/EventBus';

function buildLowPolySedan(
  colliders: AABB[],
  id: string,
  x: number,
  z: number,
  rotY: number,
  colorHex: number,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.28, metalness: 0.65 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0a121b, roughness: 0.08, metalness: 0.92 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0c0e11, roughness: 0.88 });

  const solidGroup = new THREE.Group();
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.62, 4.2), bodyMat);
  chassis.position.y = 0.56;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.56, 2.2), bodyMat);
  cabin.position.set(0, 1.12, -0.15);
  cabin.castShadow = true;
  const win = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.36, 1.85), glassMat);
  win.position.set(0, 1.14, -0.15);
  solidGroup.add(chassis, cabin, win);

  // Subtle parked hazard/taillight glow dots + wet road reflection
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xd93f3f });
  const headMat = new THREE.MeshBasicMaterial({ color: 0xe8b97c });
  for (const side of [-0.66, 0.66] as const) {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.04), tailMat);
    tl.position.set(side, 0.62, -2.11);
    const tlHalo = createGlowSprite(0xc83232, 0.55, 0.35);
    tlHalo.position.set(side, 0.62, -2.18);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.04), headMat);
    hl.position.set(side, 0.6, 2.11);
    const hlHalo = createGlowSprite(0xd99b52, 0.65, 0.3);
    hlHalo.position.set(side, 0.6, 2.2);
    solidGroup.add(tl, hl);
    g.add(tlHalo, hlHalo);
  }
  const tailPool = createFloorPool(0xb82e2e, 1.25, 0.9, 0.14);
  tailPool.position.set(0, 0.015, -2.6);
  const headPool = createFloorPool(0xd4964f, 1.5, 1.4, 0.16);
  headPool.position.set(0, 0.015, 2.85);
  g.add(solidGroup, tailPool, headPool);

  const wGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 10);
  wGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [
    [-0.95, -1.25],
    [0.95, -1.25],
    [-0.95, 1.25],
    [0.95, 1.25],
  ] as const) {
    const w = new THREE.Mesh(wGeo, wheelMat);
    w.position.set(wx, 0.32, wz);
    solidGroup.add(w);
  }

  // Exact world-space AABB derived directly from solid car geometry (+0.10m limb clearance)
  g.updateMatrixWorld(true);
  const carBox = new THREE.Box3().setFromObject(solidGroup);
  const pad = 0.1;
  colliders.push({
    id,
    minX: carBox.min.x - pad,
    maxX: carBox.max.x + pad,
    minY: 0,
    maxY: Math.max(1.5, carBox.max.y),
    minZ: carBox.min.z - pad,
    maxZ: carBox.max.z + pad,
    enabled: true,
    blocksCamera: true,
  });

  return g;
}

function buildStreetlamp(
  colliders: AABB[],
  id: string,
  x: number,
  z: number,
  color = 0xe08e3f,
  intensity = 6.2,
): {
  group: THREE.Group;
  light: THREE.PointLight;
  bulbMat: THREE.MeshBasicMaterial;
  halo: THREE.Sprite;
  cone: THREE.Mesh;
  pool: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const armDir = z < 0 ? 1 : -1;
  const bulbZ = armDir * 1.05;

  const iron = new THREE.MeshStandardMaterial({ color: 0x1e2228, metalness: 0.72, roughness: 0.42 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.095, 5.2, 8), iron);
  pole.position.y = 2.6;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.2), iron);
  arm.position.set(0, 5.15, armDir * 0.55);
  const bulbMat = new THREE.MeshBasicMaterial({ color });
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.2), bulbMat);
  bulb.position.set(0, 5.06, bulbZ);
  group.add(pole, arm, bulb);

  // Pole base collider (thin pole doesn't pull camera in)
  colliders.push(createAABBFromCenter(id, x, 2.6, z, 0.22, 5.2, 0.22, true, false));

  // Soft sodium halo around fixture
  const halo = createGlowSprite(color, 2.35, 0.48);
  halo.position.set(0, 4.98, bulbZ);
  group.add(halo);

  // Volumetric hazy light cone descending through rain drizzle
  const cone = createVolumetricCone({
    color,
    height: 4.9,
    topRadius: 0.24,
    bottomRadius: 2.95,
    opacity: 0.125,
    softness: 1.65,
  });
  cone.position.set(0, 5.0, bulbZ);
  group.add(cone);

  // Ground wet specular pool decal
  const pool = createFloorPool(color, 3.2, 3.0, 0.22);
  pool.position.set(0, 0.014, bulbZ);
  group.add(pool);

  const light = createAccentPointLight(color, intensity, 17, 0, 4.8, bulbZ, 1.65);
  group.add(light);
  return { group, light, bulbMat, halo, cone, pool };
}

export function buildStreetScene(
  bus: EventBus,
  onCommitToOffice: () => void,
  onRequestTerminal: (hostId: string) => void,
): BuiltScene {
  const root = new THREE.Group();
  root.name = 'scene_street';

  const colliders: AABB[] = [];
  const interactables: Interactable[] = [];
  const triggers: TriggerVolume[] = [];

  const lighting = new LightingRig({
    background: 0x060a10,
    fogColor: 0x0b1018,
    fogDensity: 0.05,
    ambientColor: 0x16202e,
    ambientIntensity: 0.38,
    hemiSky: 0x3b5270,
    hemiGround: 0x151313,
    hemiIntensity: 0.45,
    keyColor: 0x5d7ba3,
    keyIntensity: 1.5,
    keyPosition: [-6, 14, -8],
    keyTarget: [2, 0, 1],
    shadowBounds: 18,
  });
  root.add(lighting.group);

  const asphaltMaps = createAsphaltMaps(7, 2);
  const sidewalkMaps = createSidewalkMaps(7, 1);
  const brickMaps = createBrickMaps(6, 3);
  const concreteMaps = createConcreteMaps(2, 2);

  // Glossy wet asphalt puddles driven by high-contrast roughnessMap
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: asphaltMaps.map,
    normalMap: asphaltMaps.normalMap,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: asphaltMaps.roughnessMap,
    roughness: 0.92,
    metalness: 0.24,
  });
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: sidewalkMaps.map,
    roughnessMap: sidewalkMaps.roughnessMap,
    roughness: 0.92,
    metalness: 0.1,
  });
  const brickMat = new THREE.MeshStandardMaterial({
    map: brickMaps.map,
    normalMap: brickMaps.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: brickMaps.roughnessMap,
    roughness: 0.96,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    map: concreteMaps.map,
    roughnessMap: concreteMaps.roughnessMap,
    roughness: 0.94,
  });

  // Road & sidewalks (36m x 10m)
  addFloorPlane(root, 'str_road', 0, 0, 0, 38, 6.4, asphaltMat);
  addFloorPlane(root, 'str_walk_n', 0, 0.025, -4.1, 38, 1.9, sidewalkMat);
  addFloorPlane(root, 'str_walk_s', 0, 0.025, 4.1, 38, 1.9, sidewalkMat);

  // Curb lip edges separating wet road from raised sidewalks
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x383d44, roughness: 0.78, metalness: 0.08 });
  addWallBox(root, colliders, 'str_curb_n', 0, 0.015, -3.14, 38, 0.04, 0.12, curbMat, { collide: false });
  addWallBox(root, colliders, 'str_curb_s_l', -12.2, 0.015, 3.14, 12.2, 0.04, 0.12, curbMat, { collide: false });
  addWallBox(root, colliders, 'str_curb_s_r', 9.2, 0.015, 3.14, 18.2, 0.04, 0.12, curbMat, { collide: false });

  // North brick facade (doorway opening at X in [10.8, 12.2] for office rear door)
  addWallBox(root, colliders, 'str_facade_n_l', -3.6, 5.2, -5.2, 28.8, 10.4, 0.4, brickMat);
  addWallBox(root, colliders, 'str_facade_n_r', 15.6, 5.2, -5.2, 6.8, 10.4, 0.4, brickMat);
  addWallBox(root, colliders, 'str_facade_n_top', 11.5, 6.3, -5.2, 1.6, 8.2, 0.4, brickMat, { collide: false });

  // South brick facade (alley alcove opening X in [-6, 0])
  addWallBox(root, colliders, 'str_facade_s_l', -12.0, 5.2, 5.2, 12.0, 10.4, 0.4, brickMat);
  addWallBox(root, colliders, 'str_facade_s_r', 9.0, 5.2, 5.2, 18.0, 10.4, 0.4, brickMat);

  // Side alley alcove (X in [-6, 0], Z in [5, 11])
  addFloorPlane(root, 'str_alley_floor', -3.0, 0.01, 8.0, 6.4, 6.2, concreteMat);
  addWallBox(root, colliders, 'str_alley_w', -6.1, 4.2, 8.0, 0.3, 8.4, 6.2, brickMat);
  addWallBox(root, colliders, 'str_alley_e', 0.1, 4.2, 8.0, 0.3, 8.4, 6.2, brickMat);
  addWallBox(root, colliders, 'str_alley_end', -3.0, 4.2, 11.1, 6.4, 8.4, 0.3, brickMat);
  root.add(createAccentPointLight(0x88a7a8, 1.9, 8.5, -3.0, 3.3, 8.2));

  // Stenciled relay graffiti ("07 -> 23 -> 11") on alley west wall
  const graffitiMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 1.1),
    new THREE.MeshBasicMaterial({ map: createGraffitiTexture(), transparent: true }),
  );
  graffitiMesh.position.set(-5.92, 1.65, 8.2);
  graffitiMesh.rotation.y = Math.PI / 2;
  root.add(graffitiMesh);

  // Metal trash bin + dead-drop receipt inside alley
  const trashBin = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.95, 0.8),
    new THREE.MeshStandardMaterial({ color: 0x26312d, roughness: 0.72, metalness: 0.4 }),
  );
  trashBin.position.set(-1.15, 0.475, 9.5);
  trashBin.castShadow = true;
  root.add(trashBin);
  colliders.push(createAABBFromCenter('str_bin_col', -1.15, 0.48, 9.5, 1.15, 0.96, 0.85, true, false));

  const receiptMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.4),
    new THREE.MeshStandardMaterial({ map: createReceiptTexture(), roughness: 0.85 }),
  );
  receiptMesh.position.set(-1.92, 0.55, 10.88);
  receiptMesh.rotation.y = Math.PI;
  root.add(receiptMesh);

  // Storefront reflection window with Qwerty aqua echo + "92" sticker
  const reflectionMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 2.2),
    new THREE.MeshStandardMaterial({
      map: createStorefrontReflectionTexture(),
      emissive: 0x1a5a61,
      emissiveIntensity: 0.72,
      roughness: 0.06,
      metalness: 0.82,
    }),
  );
  reflectionMesh.position.set(1.2, 1.48, -4.96);
  root.add(reflectionMesh);
  root.add(createAccentPointLight(0x3ad0c6, 1.55, 5.8, 1.2, 1.8, -4.0));

  const storePool = createFloorPool(0x3ad0c6, 2.35, 1.45, 0.22);
  storePool.position.set(1.2, 0.036, -4.05);
  root.add(storePool);

  // Upper facade apartment windows (gives depth & vertical New York skyline scale)
  const winTex = createFacadeWindowsTexture();
  const winFacadeMat = new THREE.MeshStandardMaterial({
    map: winTex,
    emissive: 0x806a4d,
    emissiveMap: winTex,
    emissiveIntensity: 0.35,
    transparent: true,
    roughness: 0.14,
    metalness: 0.75,
  });
  for (const wx of [-9.5, -1.5, 6.2]) {
    const wf = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 3.6), winFacadeMat);
    wf.position.set(wx, 6.4, -4.96);
    root.add(wf);
  }
  for (const wx of [-10.5, 5.8, 12.6]) {
    const wf = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 3.6), winFacadeMat);
    wf.position.set(wx, 6.4, 4.96);
    wf.rotation.y = Math.PI;
    root.add(wf);
  }

  // Decorative dark posters
  const poster1 = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 1.3),
    new THREE.MeshStandardMaterial({ map: createPosterTexture('MERCER', 'SUBWAY ALERT', '#211c1c', '#b49a80'), roughness: 0.9 }),
  );
  poster1.position.set(-5.8, 1.85, -4.97);
  root.add(poster1);

  // Simple fire escape balcony silhouettes on north facade
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.65, metalness: 0.7 });
  for (const fx of [-6.0, 5.5]) {
    const plat = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 1.0), ironMat);
    plat.position.set(fx, 4.1, -4.55);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.85, 0.06), ironMat);
    rail.position.set(fx, 4.55, -4.08);
    root.add(plat, rail);
  }

  // Streetlamps
  const lamp1 = buildStreetlamp(colliders, 'str_lamp_1_col', -8.5, -3.5);
  const lamp2 = buildStreetlamp(colliders, 'str_lamp_2_col', 0.5, 3.6);
  const distantLamp = buildStreetlamp(colliders, 'str_lamp_3_col', 10.8, -3.5, 0xe08e3f, 5.8);
  root.add(lamp1.group, lamp2.group, distantLamp.group);

  // Parked cars & barricades sealing East and West road ends (zero invisible walls)
  root.add(buildLowPolySedan(colliders, 'str_car_w1_col', -14.2, -1.6, Math.PI / 2, 0x1e252e));
  root.add(buildLowPolySedan(colliders, 'str_car_w2_col', -13.8, 1.9, Math.PI / 2 + 0.06, 0x261f20));
  root.add(buildLowPolySedan(colliders, 'str_car_e1_col', 14.8, 1.2, -Math.PI / 2 - 0.04, 0x1d232b));
  colliders.push(createAABBFromCenter('str_block_w', -15.6, 1.5, 0, 1.2, 3.0, 10.6, true, true));
  colliders.push(createAABBFromCenter('str_block_e', 16.0, 1.5, 0, 1.2, 3.0, 10.6, true, true));

  const barrierMat = new THREE.MeshStandardMaterial({ color: 0x3b2c1d, roughness: 0.88 });
  const barW = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.0, 9.8), barrierMat);
  barW.position.set(-15.6, 0.5, 0);
  const barE = barW.clone();
  barE.position.x = 16.0;
  root.add(barW, barE);

  // Distant hooded silhouette (Act II psych event)
  const silhouette = PlayerController.createSilhouetteClone();
  silhouette.position.set(10.6, 0, -2.0);
  silhouette.visible = false;
  root.add(silhouette);

  // Street Utility Kiosk (amber pool, South curb)
  const kioskGroup = new THREE.Group();
  kioskGroup.position.set(4.5, 0, 4.15);
  const kioskBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 2.05, 0.65),
    new THREE.MeshStandardMaterial({ color: 0x262b30, roughness: 0.55, metalness: 0.55 }),
  );
  kioskBody.position.y = 1.025;
  kioskBody.castShadow = true;
  const kioskScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.36),
    new THREE.MeshBasicMaterial({
      map: createMonitorScreenTexture(['KIOSK-07', 'RELAY STANDBY', 'LOCKED'], '#d99b43', '#141008'),
    }),
  );
  kioskScreen.position.set(0, 1.42, -0.335);
  kioskScreen.rotation.y = Math.PI;
  kioskGroup.add(kioskBody, kioskScreen);
  root.add(kioskGroup);
  const kioskHalo = createGlowSprite(0xd99b43, 1.15, 0.3);
  kioskHalo.position.set(4.5, 1.42, 3.72);
  const kioskPool = createFloorPool(0xd99b43, 1.9, 1.75, 0.24);
  kioskPool.position.set(4.5, 0.036, 3.25);
  root.add(kioskHalo, kioskPool);
  root.add(createAccentPointLight(0xd99b43, 2.75, 6.8, 4.5, 1.65, 3.2));
  colliders.push(createAABBFromCenter('str_kiosk_col', 4.5, 1.0, 4.15, 1.0, 2.0, 0.72, true, false));

  // Alley cool strip overhead light cone + halo
  const alleyCone = createVolumetricCone({ color: 0x88a7a8, height: 3.4, topRadius: 0.2, bottomRadius: 2.2, opacity: 0.1 });
  alleyCone.position.set(-3.0, 3.7, 8.2);
  root.add(alleyCone);

  // Night drizzle rain streaks (GPU-animated) + puddle ripples + drifting alley/street mist wisps
  const rain = createRainSystem({
    count: 260,
    bounds: [32, 9.5, 13],
    center: [0, 4.5, 0.5],
    color: 0x8fb0cf,
    opacity: 0.24,
  });
  root.add(rain.object);

  const ripples = createPuddleRipples([
    [-8.2, -1.6], [-5.4, 0.8], [-2.1, -0.7], [0.4, 1.7],
    [2.8, -1.2], [7.6, -1.8], [-3.0, 6.8],
  ]);
  root.add(ripples.object);

  const mist = createMistWisps({
    positions: [
      [-11.2, 0.9, -0.6],
      [-3.1, 0.85, 7.6],
      [-2.8, 0.9, 10.2],
      [6.8, 0.8, -1.6],
      [11.6, 0.95, -2.5],
    ],
    color: 0x566c82,
    size: 4.8,
    opacity: 0.18,
    driftSpeed: 0.22,
  });
  root.add(mist.object);

  // Rear corporate service door + airlock lobby & elevator (North wall at X=11.5)
  const exitDoor = createDoorAssembly(root, colliders, 'door_str_exit', 11.5, -5.2, 0, 1.32, 2.25);

  addFloorPlane(root, 'str_lobby_floor', 11.5, 0, -7.8, 3.2, 5.4, concreteMat);
  addCeilingPlane(root, 'str_lobby_ceil', 11.5, 2.8, -7.8, 3.2, 5.4, concreteMat);
  addWallBox(root, colliders, 'str_lobby_w', 9.95, 1.4, -7.8, 0.2, 2.8, 5.4, concreteMat);
  addWallBox(root, colliders, 'str_lobby_e', 13.05, 1.4, -7.8, 0.2, 2.8, 5.4, concreteMat);
  addWallBox(root, colliders, 'str_lobby_end', 11.5, 1.4, -10.5, 3.2, 2.8, 0.2, concreteMat);
  root.add(createAccentPointLight(0x88a7a8, 1.6, 5.5, 11.5, 2.3, -8.2));

  // Psych event state
  let silhouetteState: 'hidden' | 'showing' | 'blink_off' | 'done' = 'hidden';
  let silhouetteTimer = 0;
  let elevatorRiding = false;
  let elevatorTimer = 0;
  let lastFloorShown = '';

  // Trigger silhouette event mid-block
  triggers.push({
    id: 'trig_str_silhouette',
    box: createAABBFromCenter('trig_str_silhouette', -2.5, 1.2, -0.5, 6.0, 2.5, 9.5, true, false),
    once: true,
    fired: false,
    onEnter: () => {
      silhouette.visible = true;
      silhouetteState = 'showing';
      silhouetteTimer = 0;
    },
  });

  // Elevator commit trigger inside airlock_lobby
  triggers.push({
    id: 'airlock_lobby_commit',
    box: createAABBFromCenter('airlock_lobby_commit', 11.5, 1.1, -8.5, 2.6, 2.4, 2.4, true, false),
    once: true,
    fired: false,
    onEnter: () => {
      exitDoor.setOpen(false);
      exitDoor.setUnlocked(false);
      elevatorRiding = true;
      elevatorTimer = 0;
      lastFloorShown = 'G';
      bus.emit('elevator:update', { active: true, floor: 'G' });
    },
  });

  // Interactables
  interactables.push(
    {
      id: 'obj_str_reflection',
      verb: 'Inspect',
      label: 'Storefront Glass',
      type: 'inspect',
      worldPos: new THREE.Vector3(1.2, 1.45, -4.85),
      maxDistance: 3.1,
      onInteract: (state) => {
        state.flags['str_checked_qwerty_reflection'] = true;
        if (addClue(state, 'clue_str_92', '92', 'Storefront sticker tail')) {
          bus.emit('clue:toast', { label: 'Clue noted: 92' });
        }
        bus.emit('psych:vignette', { intensity: 0.4, color: 'cyan', durationMs: 550 });
        bus.emit('dialogue:show', { text: `${OBJECT_MONOLOGUE.strReflection}  [92]`, important: true });
      },
    },
    {
      id: 'obj_str_graffiti',
      verb: 'Inspect',
      label: 'Stenciled Wall Code',
      type: 'inspect',
      worldPos: new THREE.Vector3(-5.8, 1.6, 8.2),
      maxDistance: 3.2,
      onInteract: (state) => {
        if (addClue(state, 'clue_str_pin', '072311', 'Alley relay PIN')) {
          bus.emit('clue:toast', { label: 'Clue noted: 072311' });
        }
        bus.emit('dialogue:show', { text: `${OBJECT_MONOLOGUE.strGraffiti}  [072311]`, important: true });
      },
    },
    {
      id: 'obj_str_deaddrop',
      verb: 'Inspect',
      label: 'Damp Receipt',
      type: 'inspect',
      worldPos: new THREE.Vector3(-1.92, 0.65, 10.6),
      maxDistance: 3.0,
      onInteract: (state) => {
        if (addClue(state, 'clue_str_host', 'corridor-b.local', 'Dead-drop host')) {
          bus.emit('clue:toast', { label: 'Clue noted: corridor-b.local' });
        }
        bus.emit('clue:card', {
          id: 'card_str_receipt',
          title: 'DAMP RECEIPT — ALLEY',
          variant: 'receipt',
          lines: [
            'HOST: corridor-b.local',
            'KEY_TAIL: **92',
            '------------------------',
            'You already walked',
            'this block once.',
          ],
          extractedCode: 'corridor-b.local',
        });
      },
    },
    {
      id: 'obj_str_kiosk',
      verb: 'Use',
      label: 'Utility Kiosk',
      type: 'terminal',
      worldPos: new THREE.Vector3(4.5, 1.35, 3.85),
      maxDistance: 2.9,
      onInteract: () => {
        onRequestTerminal('str_kiosk');
      },
    },
    {
      id: 'door_str_exit',
      verb: 'Open',
      label: 'Office Service Door',
      type: 'door',
      worldPos: new THREE.Vector3(11.5, 1.25, -5.1),
      maxDistance: 2.9,
      getPrompt: (state) =>
        state.flags['str_puzzle_solved']
          ? { verb: exitDoor.open ? 'Enter' : 'Open', label: 'Elevator Vestibule', locked: false }
          : { verb: 'Locked', label: 'Use Utility Kiosk', locked: true },
      onInteract: (state) => {
        if (!state.flags['str_puzzle_solved']) {
          bus.emit('dialogue:show', { text: OBJECT_MONOLOGUE.strDoorLocked });
          return;
        }
        exitDoor.setOpen(true);
      },
    },
  );

  let stateRef: GameState | null = null;

  return {
    id: 'scene_street',
    root,
    lighting,
    background: 0x060a10,
    fogColor: 0x0b1018,
    fogDensity: 0.05,
    envConfig: {
      skyColor: 0x0a1320,
      groundColor: 0x101318,
      ceilingColor: 0x152233,
      accentA: { color: 0xe08e3f, pos: [-4, 4, 2], scale: [4, 0.4, 2], intensity: 3.0 },
      accentB: { color: 0x3ad0c6, pos: [2, 1.6, -6], scale: [2.5, 1.8, 0.3], intensity: 2.2 },
      accentC: { color: 0x6286b0, pos: [5, 5, -4], scale: [6, 1.2, 2], intensity: 1.8 },
    },
    envIntensity: 0.72,
    bloomStrength: 0.38,
    bloomThreshold: 0.74,
    colliders,
    interactables,
    triggers,
    spawn: { x: -10.0, y: 0, z: -3.2, yaw: -Math.PI / 2 },
    onStateSync: (state) => {
      stateRef = state;
      if (state.flags['str_puzzle_solved']) {
        exitDoor.setUnlocked(true);
        exitDoor.setOpen(true);
      }
    },
    update: (dt, elapsed) => {
      rain.update(dt, elapsed);
      ripples.update(dt, elapsed);
      mist.update(dt, elapsed);
      (lamp1.cone.material as THREE.ShaderMaterial).uniforms['uTime'].value = elapsed;
      (lamp2.cone.material as THREE.ShaderMaterial).uniforms['uTime'].value = elapsed;
      (distantLamp.cone.material as THREE.ShaderMaterial).uniforms['uTime'].value = elapsed;
      (alleyCone.material as THREE.ShaderMaterial).uniforms['uTime'].value = elapsed;

      // Distant silhouette lamp blink sequence
      if (silhouetteState === 'showing') {
        silhouetteTimer += dt;
        if (silhouetteTimer >= 1.5) {
          silhouetteState = 'blink_off';
          silhouetteTimer = 0;
          distantLamp.light.intensity = 0.2;
          distantLamp.bulbMat.color.setHex(0x1f1912);
          distantLamp.halo.visible = false;
          distantLamp.cone.visible = false;
          distantLamp.pool.visible = false;
          silhouette.visible = false;
        }
      } else if (silhouetteState === 'blink_off') {
        silhouetteTimer += dt;
        if (silhouetteTimer >= 0.6) {
          silhouetteState = 'done';
          distantLamp.light.intensity = 6.2;
          distantLamp.bulbMat.color.setHex(0xe08e3f);
          distantLamp.halo.visible = true;
          distantLamp.cone.visible = true;
          distantLamp.pool.visible = true;
          if (stateRef && !stateRef.flags['str_saw_silhouette']) {
            stateRef.flags['str_saw_silhouette'] = true;
            stateRef.psychLevel = Math.max(stateRef.psychLevel, 2) as 0 | 1 | 2 | 3;
            bus.emit('choice:open', {
              choiceId: 'choice_str_silhouette',
              prompt: 'THE STREETLAMP CUT OUT. NOBODY IS THERE.',
              options: [
                { id: 1, text: 'Wait—was I being followed?', tone: 'skeptical', response: 'They want me to look down the block. Stay sharp.' },
                { id: 2, text: 'Shadow. Tired eyes. Keep moving.', tone: 'detached', response: 'Sleep deprivation invents patterns. Keep walking.' },
                { id: 3, text: 'It looked like I was watching myself leave.', tone: 'guilty', response: 'I know that posture. Black hood. Hands in pockets.' },
              ],
            });
          }
        }
      }

      // Silent elevator ride (G -> 02 -> 04 -> 07)
      if (elevatorRiding) {
        elevatorTimer += dt;
        const floor =
          elevatorTimer < 1.0 ? 'G' : elevatorTimer < 2.0 ? '02' : elevatorTimer < 3.0 ? '04' : '07';
        if (floor !== lastFloorShown) {
          lastFloorShown = floor;
          bus.emit('elevator:update', { active: true, floor });
        }
        if (elevatorTimer >= 4.0) {
          elevatorRiding = false;
          bus.emit('elevator:update', { active: false, floor: '07' });
          onCommitToOffice();
        }
      }
    },
  };
}
