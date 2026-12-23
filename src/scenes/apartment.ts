import * as THREE from 'three';
import { QwertyProp } from '../entities/QwertyProp';
import { LightingRig, createAccentPointLight } from '../graphics/LightingRig';
import {
  createBlindLightDecal,
  createDustMotes,
  createFloorPool,
  createGlowSprite,
  createVolumetricCone,
  createVolumetricShaft,
} from '../graphics/VisualEffects';
import { createAABBFromCenter, type AABB } from '../utils/collision';
import {
  DynamicClockCanvas,
  createCityNightTexture,
  createConcreteMaps,
  createMonitorScreenTexture,
  createPlasterMaps,
  createPosterTexture,
  createRugTexture,
  createStickyNoteTexture,
  createWoodFloorMaps,
} from '../utils/canvasTextures';
import {
  addCeilingPlane,
  addFloorPlane,
  addWallBox,
  buildDeskWithMonitor,
  createDoorAssembly,
  type BuiltScene,
  type Interactable,
  type TriggerVolume,
} from './SceneBuilder';
import { OBJECT_MONOLOGUE } from '../data/dialogue';
import { addClue, type GameState } from '../core/GameState';
import type { EventBus } from '../core/EventBus';

export function buildApartmentScene(
  bus: EventBus,
  onCommitToStreet: () => void,
  onRequestTerminal: (hostId: string) => void,
): BuiltScene {
  const root = new THREE.Group();
  root.name = 'scene_apartment';

  const colliders: AABB[] = [];
  const interactables: Interactable[] = [];
  const triggers: TriggerVolume[] = [];

  const lighting = new LightingRig({
    background: 0x060b12,
    fogColor: 0x080e16,
    fogDensity: 0.036,
    ambientColor: 0x162233,
    ambientIntensity: 0.36,
    hemiSky: 0x456388,
    hemiGround: 0x1d1612,
    hemiIntensity: 0.45,
    keyColor: 0x769ec9,
    keyIntensity: 1.95,
    keyPosition: [-2.4, 3.6, -7.2],
    keyTarget: [0.8, 0.2, 1.2],
    shadowBounds: 7.5,
    rimColor: 0x3b6380,
    rimIntensity: 0.45,
    rimPosition: [4.5, 2.8, 5.2],
  });
  root.add(lighting.group);

  // PBR Materials with paired normal & roughness maps
  const plasterMaps = createPlasterMaps(3, 1);
  const woodMaps = createWoodFloorMaps(4, 3);
  const concreteMaps = createConcreteMaps(2, 2);
  const wallMat = new THREE.MeshStandardMaterial({
    map: plasterMaps.map,
    normalMap: plasterMaps.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: plasterMaps.roughnessMap,
    roughness: 0.95,
    metalness: 0.02,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    map: woodMaps.map,
    normalMap: woodMaps.normalMap,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: woodMaps.roughnessMap,
    roughness: 0.88,
    metalness: 0.06,
  });
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.96 });
  const stairMat = new THREE.MeshStandardMaterial({
    map: concreteMaps.map,
    normalMap: concreteMaps.normalMap,
    roughnessMap: concreteMaps.roughnessMap,
    roughness: 0.95,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: 0.55, metalness: 0.2 });

  // Main studio floor & ceiling (9m x 7m)
  addFloorPlane(root, 'apt_floor', 0, 0, 0, 9.2, 7.2, floorMat);
  addCeilingPlane(root, 'apt_ceiling', 0, 3.1, 0, 9.2, 7.2, ceilMat);

  // Perimeter walls
  // North wall (window at X = -1.6)
  addWallBox(root, colliders, 'apt_wall_n', 0, 1.55, -3.55, 9.2, 3.1, 0.16, wallMat);
  // East wall
  addWallBox(root, colliders, 'apt_wall_e', 4.55, 1.55, 0, 0.16, 3.1, 7.2, wallMat);
  // West wall
  addWallBox(root, colliders, 'apt_wall_w', -4.55, 1.55, 0, 0.16, 3.1, 7.2, wallMat);
  // South wall split around doorway X in [-2.7, -1.3]
  addWallBox(root, colliders, 'apt_wall_s_l', -3.65, 1.55, 3.55, 1.9, 3.1, 0.16, wallMat);
  addWallBox(root, colliders, 'apt_wall_s_r', 1.65, 1.55, 3.55, 5.9, 3.1, 0.16, wallMat);
  addWallBox(root, colliders, 'apt_wall_s_top', -2.0, 2.75, 3.55, 1.5, 0.7, 0.16, wallMat, { collide: false });

  // Closed bathroom door on south-east wall (grounded realism detail)
  const bathDoor = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 2.15, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x24282e, roughness: 0.78 }),
  );
  bathDoor.position.set(2.5, 1.075, 3.43);
  root.add(bathDoor);

  // Baseboards
  addWallBox(root, colliders, 'apt_trim_n', 0, 0.07, -3.45, 9.0, 0.14, 0.04, trimMat, { collide: false });
  addWallBox(root, colliders, 'apt_trim_e', 4.45, 0.07, 0, 0.04, 0.14, 7.0, trimMat, { collide: false });
  addWallBox(root, colliders, 'apt_trim_w', -4.45, 0.07, 0, 0.04, 0.14, 7.0, trimMat, { collide: false });

  // Window with city-night backdrop & slatted blinds on North wall
  const cityTex = createCityNightTexture();
  const winGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 1.55),
    new THREE.MeshBasicMaterial({ map: cityTex }),
  );
  winGlow.position.set(-1.5, 1.75, -3.45);
  root.add(winGlow);

  // Window frame + horizontal slats
  const frameH = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.09, 0.08), trimMat);
  frameH.position.set(-1.5, 2.55, -3.42);
  const frameBot = frameH.clone();
  frameBot.position.y = 0.96;
  root.add(frameH, frameBot);
  for (let i = 0; i < 12; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.03, 0.04), trimMat);
    slat.position.set(-1.5, 1.12 + i * 0.12, -3.41);
    slat.rotation.x = 0.38;
    root.add(slat);
  }
  root.add(createAccentPointLight(0x5d88bd, 1.75, 6.8, -1.5, 1.9, -2.5));

  // Volumetric moonlight shafts streaming from slatted blinds + floor gobo stripes
  const shaftMain = createVolumetricShaft(2.25, 4.3, 0x73a0d4, 0.13);
  shaftMain.position.set(-1.5, 2.22, -3.32);
  shaftMain.rotation.set(-0.78, 0.05, 0);
  root.add(shaftMain);

  const shaftCross = createVolumetricShaft(1.9, 3.8, 0x6794c9, 0.09);
  shaftCross.position.set(-1.5, 2.1, -3.28);
  shaftCross.rotation.set(-0.68, -0.35, -0.25);
  root.add(shaftCross);

  const blindFloor = createBlindLightDecal(2.7, 3.2, 0x6f9fd6, 0.32);
  blindFloor.position.set(-1.1, 0.014, -1.25);
  blindFloor.rotation.z = -0.14;
  root.add(blindFloor);

  // Subtle soft glow haze hugging window glass
  const winHalo = createGlowSprite(0x5c8dc4, 3.2, 0.2);
  winHalo.position.set(-1.5, 1.78, -3.22);
  root.add(winHalo);

  // Airlock stairwell (Z from 3.55 to 7.7)
  addFloorPlane(root, 'apt_stair_floor', -2.0, 0, 5.65, 3.2, 4.4, stairMat);
  addCeilingPlane(root, 'apt_stair_ceil', -2.0, 3.1, 5.65, 3.2, 4.4, ceilMat);
  addWallBox(root, colliders, 'apt_stair_w', -3.55, 1.55, 5.65, 0.16, 3.1, 4.4, stairMat);
  addWallBox(root, colliders, 'apt_stair_e', -0.45, 1.55, 5.65, 0.16, 3.1, 4.4, stairMat);
  addWallBox(root, colliders, 'apt_stair_end', -2.0, 1.55, 7.8, 3.2, 3.1, 0.16, stairMat);
  // Warm stairwell bulkhead lamp + volumetric cone + halo
  const stairBulb = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.08, 0.18),
    new THREE.MeshBasicMaterial({ color: 0xe8a85e }),
  );
  stairBulb.position.set(-2.0, 3.04, 5.4);
  root.add(stairBulb);
  const stairCone = createVolumetricCone({ color: 0xd99248, height: 2.9, topRadius: 0.14, bottomRadius: 1.55, opacity: 0.13 });
  stairCone.position.set(-2.0, 3.02, 5.4);
  root.add(stairCone);
  const stairHalo = createGlowSprite(0xe0964c, 1.4, 0.35);
  stairHalo.position.set(-2.0, 2.98, 5.4);
  root.add(stairHalo);
  root.add(createAccentPointLight(0xd99248, 1.55, 5.6, -2.0, 2.55, 5.4));

  // Exit door + LED
  const exitDoor = createDoorAssembly(root, colliders, 'door_apt_exit', -2.0, 3.55, 0, 1.32, 2.25);

  // Computer Desk + PC (West wall, facing +X)
  const pcScreenTex = createMonitorScreenTexture(
    ['02:11 — SESSION ACTIVE', '', 'You need to remember', 'what you did.'],
    '#62d5e8',
    '#051015',
  );
  const desk = buildDeskWithMonitor(root, colliders, 'obj_apt_pc', -3.72, -0.3, Math.PI / 2, pcScreenTex, {
    withGlow: true,
    glowColor: 0x4cc3d9,
  });

  // Warm articulated desk lamp on desk corner
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.5, metalness: 0.6 });
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.03, 8), lampMat);
  lampBase.position.set(-0.56, 0.805, -0.18);
  const lampArm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.36, 0.03), lampMat);
  lampArm.position.set(-0.56, 0.98, -0.18);
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.14, 8), lampMat);
  lampShade.position.set(-0.48, 1.16, -0.12);
  lampShade.rotation.z = 0.55;
  const lampBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xffc882 }),
  );
  lampBulb.position.set(-0.45, 1.1, -0.1);
  const lampCone = createVolumetricCone({ color: 0xe6a357, height: 0.42, topRadius: 0.04, bottomRadius: 0.34, opacity: 0.16 });
  lampCone.position.set(-0.45, 1.11, -0.1);
  lampCone.rotation.z = 0.35;
  const lampDeskPool = createFloorPool(0xd89a56, 0.42, 0.42, 0.28);
  lampDeskPool.position.set(-0.34, 0.795, 0.04);
  const lampHalo = createGlowSprite(0xefa85b, 0.48, 0.42);
  lampHalo.position.set(-0.45, 1.09, -0.09);
  desk.group.add(lampBase, lampArm, lampShade, lampBulb, lampCone, lampDeskPool, lampHalo);
  root.add(createAccentPointLight(0xe09a4e, 1.75, 4.4, -3.45, 1.14, 0.2));

  // Woven studio rug beneath bed & center
  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.9),
    new THREE.MeshStandardMaterial({ map: createRugTexture(), roughness: 0.96 }),
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(1.3, 0.008, 0.95);
  rug.receiveShadow = true;
  root.add(rug);

  // Drifting moonlit dust motes across the apartment volume
  const dust = createDustMotes({
    count: 95,
    bounds: [7.6, 2.7, 5.8],
    center: [-0.4, 1.45, -0.5],
    color: 0x99bce0,
    size: 16,
    opacity: 0.32,
    riseSpeed: 0.03,
    seed: 1007,
  });
  root.add(dust.object);

  // Sticky note on desk edge
  const stickyTex = createStickyNoteTexture();
  const stickyMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.22, 0.22),
    new THREE.MeshStandardMaterial({ map: stickyTex, roughness: 0.85, emissive: 0x3b3314, emissiveIntensity: 0.3 }),
  );
  stickyMesh.rotation.x = -Math.PI / 2;
  stickyMesh.rotation.z = 0.18;
  stickyMesh.position.set(-0.44, 0.798, 0.18);
  desk.group.add(stickyMesh);

  // Small mug on desk
  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.038, 0.095, 8),
    new THREE.MeshStandardMaterial({ color: 0x3c434a, roughness: 0.55 }),
  );
  mug.position.set(0.55, 0.84, 0.14);
  desk.group.add(mug);

  // Qwerty Aquarium on stand (North-East corner)
  const qwerty = new QwertyProp({ withStand: true, withTag: true, lightIntensity: 1.5, lightDistance: 4.8 });
  qwerty.group.position.set(2.45, 0, -2.75);
  root.add(qwerty.group);
  colliders.push(createAABBFromCenter('qwerty_apt_col', 2.45, 0.6, -2.75, 0.85, 1.2, 0.5, true, false));

  // Studio Bed (East-South corner)
  const bedGroup = new THREE.Group();
  bedGroup.position.set(3.25, 0, 1.2);
  const bedFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.34, 2.05),
    new THREE.MeshStandardMaterial({ color: 0x1d1a18, roughness: 0.85 }),
  );
  bedFrame.position.y = 0.17;
  bedFrame.castShadow = true;
  bedFrame.receiveShadow = true;
  const mattress = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 0.22, 1.98),
    new THREE.MeshStandardMaterial({ color: 0x383e46, roughness: 0.92 }),
  );
  mattress.position.y = 0.44;
  const blanket = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.14, 1.38),
    new THREE.MeshStandardMaterial({ color: 0x222933, roughness: 0.96 }),
  );
  blanket.position.set(0, 0.52, -0.26);
  const pillow = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.12, 0.38),
    new THREE.MeshStandardMaterial({ color: 0x5c646d, roughness: 0.9 }),
  );
  pillow.position.set(0, 0.59, 0.72);
  bedGroup.add(bedFrame, mattress, blanket, pillow);
  root.add(bedGroup);
  colliders.push(createAABBFromCenter('apt_bed_col', 3.25, 0.35, 1.2, 1.5, 0.7, 2.1, true, false));

  // Minimalist bookshelf & trash bin & wall poster
  const shelf = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 1.85, 0.34),
    new THREE.MeshStandardMaterial({ color: 0x1f1b18, roughness: 0.85 }),
  );
  shelf.position.set(0.35, 0.925, 3.24);
  shelf.castShadow = true;
  shelf.receiveShadow = true;
  root.add(shelf);
  colliders.push(createAABBFromCenter('apt_shelf_col', 0.35, 0.925, 3.24, 1.3, 1.85, 0.42, true, true));

  const bin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.14, 0.36, 10),
    new THREE.MeshStandardMaterial({ color: 0x2c3238, metalness: 0.55, roughness: 0.6 }),
  );
  bin.position.set(-3.95, 0.18, 1.15);
  root.add(bin);

  const poster = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 1.02),
    new THREE.MeshStandardMaterial({
      map: createPosterTexture('FSOCIETY', 'MIDNIGHT SESSION', '#1c2026', '#9daab5'),
      roughness: 0.88,
    }),
  );
  poster.position.set(-4.45, 1.75, -2.0);
  poster.rotation.y = Math.PI / 2;
  root.add(poster);

  // Dynamic psychological wall clock (East wall opposite desk)
  const clockCanvas = new DynamicClockCanvas('02:14', '#5ec4d4');
  const clockMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.28, 0.56),
    [
      new THREE.MeshBasicMaterial({ map: clockCanvas.texture }),
      new THREE.MeshBasicMaterial({ map: clockCanvas.texture }),
      trimMat,
      trimMat,
      trimMat,
      trimMat,
    ],
  );
  clockMesh.position.set(4.44, 2.02, -0.5);
  root.add(clockMesh);

  let clockPhase: '02:14' | '02:11' | 'restored' = '02:14';
  let clockGlanceCooldown = 0;

  // Monitor subtle brightness pulse state
  let pulsePhase = 0;
  let qwertyInspectCount = 0;
  let aptStateRef: GameState | null = null;

  // Interactables
  interactables.push(
    {
      id: 'obj_apt_pc',
      verb: 'Use',
      label: 'Computer Terminal',
      type: 'terminal',
      worldPos: new THREE.Vector3(-3.45, 1.05, -0.3),
      maxDistance: 2.8,
      getPrompt: (state) =>
        state.flags['apt_checked_pc_intro']
          ? { verb: 'Open', label: 'Terminal (elliot@localhost)', locked: false }
          : { verb: 'Inspect', label: 'Computer Screen', locked: false },
      onInteract: (state) => {
        aptStateRef = state;
        if (!state.flags['apt_checked_pc_intro']) {
          state.flags['apt_checked_pc_intro'] = true;
          bus.emit('dialogue:show', { text: OBJECT_MONOLOGUE.aptPcFirst, important: true });
          bus.emit('choice:open', {
            choiceId: 'choice_apt_login',
            prompt: '02:11 — SOMEONE LOGGED IN WHILE YOU SLEPT',
            options: [
              { id: 1, text: 'Someone broke in. Local access.', tone: 'skeptical', response: 'Clean timestamps. Too clean. Somebody staged this.' },
              { id: 2, text: 'Glitch. Bad clock sync. Ignore it.', tone: 'detached', response: 'Just a sequence of states. Input. Output. Check the logs.' },
              { id: 3, text: 'My fingers know this terminal better than I do.', tone: 'guilty', response: 'If someone erased this, why does the shortcut feel like mine?' },
            ],
          });
          return;
        }
        onRequestTerminal('apt_pc');
      },
    },
    {
      id: 'obj_apt_sticky',
      verb: 'Inspect',
      label: 'Sticky Note',
      type: 'inspect',
      worldPos: new THREE.Vector3(-3.55, 0.85, 0.14),
      maxDistance: 2.6,
      highlightMeshes: [stickyMesh],
      onInteract: (state) => {
        if (addClue(state, 'clue_apt_sticky', '.hidden', 'Check hidden dotfiles')) {
          bus.emit('clue:toast', { label: 'Clue noted: .hidden' });
        }
        state.flags['apt_checked_sticky'] = true;
        bus.emit('clue:card', {
          id: 'card_apt_sticky',
          title: 'DESK STICKY NOTE',
          variant: 'sticky',
          lines: [
            'qwerty never forgets —',
            'check .hidden',
            '',
            '(cramped handwriting you almost recognize)',
          ],
          extractedCode: '.hidden',
        });
      },
    },
    {
      id: 'obj_apt_qwerty',
      verb: 'Inspect',
      label: 'Qwerty',
      type: 'inspect',
      worldPos: new THREE.Vector3(2.45, 1.0, -2.75),
      maxDistance: 2.8,
      onInteract: (state) => {
        qwertyInspectCount += 1;
        if (addClue(state, 'clue_apt_tank', '0419', 'Tank ID')) {
          bus.emit('clue:toast', { label: 'Clue noted: 0419' });
        }
        state.flags['apt_checked_qwerty'] = true;
        if (qwertyInspectCount === 1) {
          bus.emit('dialogue:show', {
            text: `${OBJECT_MONOLOGUE.aptQwertyFirst}  [TANK-ID: 0419]`,
            important: true,
          });
        } else {
          // Psych event: psych_apt_qwerty_turn
          state.flags['psych_apt_qwerty_turn'] = true;
          qwerty.triggerStare(1.4);
          bus.emit('psych:vignette', { intensity: 0.45, color: 'cyan', durationMs: 600 });
          bus.emit('dialogue:show', {
            text: OBJECT_MONOLOGUE.aptQwertySecond,
            important: true,
          });
        }
      },
    },
    {
      id: 'obj_apt_bed',
      verb: 'Inspect',
      label: 'Bed',
      type: 'inspect',
      worldPos: new THREE.Vector3(3.15, 0.55, 1.2),
      maxDistance: 2.7,
      onInteract: () => {
        bus.emit('dialogue:show', { text: OBJECT_MONOLOGUE.aptBed });
      },
    },
    {
      id: 'door_apt_exit',
      verb: 'Open',
      label: 'Apartment Door',
      type: 'door',
      worldPos: new THREE.Vector3(-2.0, 1.25, 3.5),
      maxDistance: 2.9,
      getPrompt: (state) =>
        state.flags['apt_puzzle_solved']
          ? { verb: exitDoor.open ? 'Proceed' : 'Open', label: 'Stairwell Door', locked: false }
          : { verb: 'Locked', label: 'Check Terminal', locked: true },
      onInteract: (state) => {
        if (!state.flags['apt_puzzle_solved']) {
          bus.emit('dialogue:show', { text: OBJECT_MONOLOGUE.aptDoorLocked });
          return;
        }
        exitDoor.setOpen(true);
      },
    },
  );

  // Airlock stairwell commit trigger
  triggers.push({
    id: 'airlock_stairwell_commit',
    box: createAABBFromCenter('airlock_stairwell_commit', -2.0, 1.0, 5.8, 2.8, 2.4, 2.2, true, false),
    once: true,
    fired: false,
    onEnter: () => {
      exitDoor.setOpen(false);
      exitDoor.setUnlocked(false);
      onCommitToStreet();
    },
  });

  return {
    id: 'scene_apartment',
    root,
    lighting,
    background: 0x060b12,
    fogColor: 0x080e16,
    fogDensity: 0.036,
    envConfig: {
      skyColor: 0x0d1826,
      groundColor: 0x161210,
      ceilingColor: 0x152030,
      accentA: { color: 0x5c89c4, pos: [-2, 2.2, -5], scale: [5, 2.5, 0.2], intensity: 2.6 },
      accentB: { color: 0xd89a56, pos: [-5, 1.2, 0.5], scale: [0.3, 1.6, 2.2], intensity: 2.2 },
      accentC: { color: 0x3ad0c6, pos: [3.5, 1.5, -3.5], scale: [1.6, 1.2, 0.3], intensity: 2.0 },
    },
    envIntensity: 0.65,
    bloomStrength: 0.32,
    bloomThreshold: 0.78,
    colliders,
    interactables,
    triggers,
    spawn: { x: 1.9, y: 0, z: 1.35, yaw: 1.28 },
    onStateSync: (state) => {
      aptStateRef = state;
      if (state.flags['apt_puzzle_solved']) {
        exitDoor.setUnlocked(true);
        exitDoor.setOpen(true);
      }
    },
    onAssetsReady: (loader) => {
      const tank = loader.instantiateProp('prop_aquarium');
      if (tank) qwerty.attachGLTFTank(tank);
    },
    getTitleCamera: (elapsed) => ({
      pos: new THREE.Vector3(
        1.15 + Math.sin(elapsed * 0.22) * 0.28,
        1.62 + Math.sin(elapsed * 0.17) * 0.05,
        2.35 + Math.cos(elapsed * 0.18) * 0.15,
      ),
      look: new THREE.Vector3(-2.5, 1.15, -0.75),
    }),
    update: (dt, elapsed, _playerPos, cameraPos) => {
      qwerty.update(dt, cameraPos);
      dust.update(dt, elapsed);

      // Update slow volumetric haze shimmer
      const sMain = shaftMain.material as THREE.ShaderMaterial;
      sMain.uniforms['uTime'].value = elapsed;
      const sCross = shaftCross.material as THREE.ShaderMaterial;
      sCross.uniforms['uTime'].value = elapsed;
      const sCone = stairCone.material as THREE.ShaderMaterial;
      sCone.uniforms['uTime'].value = elapsed;
      const lCone = lampCone.material as THREE.ShaderMaterial;
      lCone.uniforms['uTime'].value = elapsed;

      // Very gentle slow monitor glow breathing (< 0.5 Hz)
      pulsePhase += dt;
      if (desk.screenMesh.material instanceof THREE.MeshBasicMaterial) {
        const b = 0.92 + Math.sin(pulsePhase * 1.4) * 0.06;
        desk.screenMesh.material.color.setRGB(b, b, b);
      }

      // Deterministic psychological clock shift (psych_apt_clock)
      if (aptStateRef?.flags['apt_checked_pc_intro'] && !aptStateRef.flags['apt_psych_clock_done']) {
        clockGlanceCooldown += dt;
        if (clockPhase === '02:14' && clockGlanceCooldown > 2.2) {
          clockPhase = '02:11';
          clockGlanceCooldown = 0;
          clockCanvas.render('02:11', '#d99b43');
          aptStateRef.psychLevel = Math.max(aptStateRef.psychLevel, 1) as 0 | 1 | 2 | 3;
          aptStateRef.flags['apt_psych_clock_shift'] = true;
          bus.emit('dialogue:show', { text: OBJECT_MONOLOGUE.aptClockShift });
        } else if (clockPhase === '02:11' && clockGlanceCooldown > 4.5) {
          clockPhase = 'restored';
          clockCanvas.render('02:14', '#5ec4d4');
          aptStateRef.flags['apt_psych_clock_done'] = true;
        }
      }
      void elapsed;
    },
    disposeExtra: () => {
      clockCanvas.dispose();
    },
  };
}
