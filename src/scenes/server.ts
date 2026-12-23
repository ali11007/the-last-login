import * as THREE from 'three';
import { QwertyProp } from '../entities/QwertyProp';
import { LightingRig, createAccentPointLight } from '../graphics/LightingRig';
import {
  createDustMotes,
  createFloorPool,
  createGlowSprite,
  createMistWisps,
  createVolumetricCone,
} from '../graphics/VisualEffects';
import { createAABBFromCenter, type AABB } from '../utils/collision';
import {
  createConcreteMaps,
  createMonitorScreenTexture,
  createPlateLabelTexture,
  createServerFloorMaps,
  createServerRackMaps,
} from '../utils/canvasTextures';
import {
  addCeilingPlane,
  addFloorPlane,
  addWallBox,
  type BuiltScene,
  type Interactable,
  type TriggerVolume,
} from './SceneBuilder';
import { OBJECT_MONOLOGUE, TONE_REACTIONS } from '../data/dialogue';
import type { GameState } from '../core/GameState';
import type { EventBus } from '../core/EventBus';

export function buildServerScene(
  bus: EventBus,
  onRequestTerminal: (hostId: string) => void,
): BuiltScene {
  const root = new THREE.Group();
  root.name = 'scene_server';

  const colliders: AABB[] = [];
  const interactables: Interactable[] = [];
  const triggers: TriggerVolume[] = [];

  const lighting = new LightingRig({
    background: 0x04070b,
    fogColor: 0x070c12,
    fogDensity: 0.048,
    ambientColor: 0x131d28,
    ambientIntensity: 0.34,
    hemiSky: 0x4f6d8a,
    hemiGround: 0x0e1318,
    hemiIntensity: 0.44,
    keyColor: 0x90aec9,
    keyIntensity: 1.7,
    keyPosition: [0, 8, -2],
    keyTarget: [0, 0, 3],
    shadowBounds: 10,
  });
  root.add(lighting.group);

  const floorMaps = createServerFloorMaps(5, 7);
  const concreteMaps = createConcreteMaps(3, 2);
  const rackMaps = createServerRackMaps();

  // Brushed perforated steel floor catches dramatic cyan, amber, and blue rack reflections
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorMaps.map,
    normalMap: floorMaps.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: floorMaps.roughnessMap,
    roughness: 0.85,
    metalness: 0.72,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    map: concreteMaps.map,
    roughnessMap: concreteMaps.roughnessMap,
    roughness: 0.94,
  });
  const rackSideMat = new THREE.MeshStandardMaterial({ color: 0x141921, roughness: 0.38, metalness: 0.78 });
  const rackFrontMat = new THREE.MeshStandardMaterial({
    map: rackMaps.map,
    normalMap: rackMaps.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughnessMap: rackMaps.roughnessMap,
    emissive: 0xffffff,
    emissiveMap: rackMaps.emissiveMap,
    emissiveIntensity: 1.05,
    roughness: 0.55,
    metalness: 0.65,
  });

  // Main server hall (12m x 16m)
  addFloorPlane(root, 'srv_floor', 0, 0, 0, 12.2, 16.2, floorMat);
  addCeilingPlane(root, 'srv_ceil', 0, 3.5, 0, 12.2, 16.2, concreteMat);

  // Perimeter walls
  addWallBox(root, colliders, 'srv_w_e', 6.1, 1.75, 0, 0.2, 3.5, 16.2, concreteMat);
  addWallBox(root, colliders, 'srv_w_w', -6.1, 1.75, 0, 0.2, 3.5, 16.2, concreteMat);
  addWallBox(root, colliders, 'srv_w_s', 0, 1.75, 8.1, 12.2, 3.5, 0.2, concreteMat);
  // North wall split for mantrap entry X in [-1.5, 1.5]
  addWallBox(root, colliders, 'srv_w_nl', -3.8, 1.75, -8.1, 4.6, 3.5, 0.2, concreteMat);
  addWallBox(root, colliders, 'srv_w_nr', 3.8, 1.75, -8.1, 4.6, 3.5, 0.2, concreteMat);
  // Mantrap vestibule
  addFloorPlane(root, 'srv_mantrap_floor', 0, 0, -9.5, 3.2, 2.8, concreteMat);
  addCeilingPlane(root, 'srv_mantrap_ceil', 0, 3.2, -9.5, 3.2, 2.8, concreteMat);
  addWallBox(root, colliders, 'srv_mantrap_w', -1.55, 1.6, -9.5, 0.2, 3.2, 2.8, concreteMat);
  addWallBox(root, colliders, 'srv_mantrap_e', 1.55, 1.6, -9.5, 0.2, 3.2, 2.8, concreteMat);
  addWallBox(root, colliders, 'srv_mantrap_back', 0, 1.6, -10.85, 3.2, 3.2, 0.2, concreteMat);

  // Overhead cable trays flanking aisle
  const trayMat = new THREE.MeshStandardMaterial({ color: 0x222830, metalness: 0.7, roughness: 0.5 });
  addWallBox(root, colliders, 'srv_tray_l', -3.4, 3.0, -0.5, 0.65, 0.14, 12.5, trayMat, { collide: false });
  addWallBox(root, colliders, 'srv_tray_r', 3.4, 3.0, -0.5, 0.65, 0.14, 12.5, trayMat, { collide: false });

  // Symmetrical rows of 42U server racks (5 per side = 10 racks)
  const blackoutGroups: Array<{
    lights: THREE.PointLight[];
    ledMats: THREE.MeshBasicMaterial[];
    halos: THREE.Sprite[];
    guideMats: THREE.MeshBasicMaterial[];
  }> = [];
  const zPositions = [-5.0, -2.8, -0.6, 1.6, 3.8];

  let rackALedMat: THREE.MeshBasicMaterial | null = null;
  let rackBLedMat: THREE.MeshBasicMaterial | null = null;
  let rackALight: THREE.PointLight | null = null;
  let rackBLight: THREE.PointLight | null = null;
  let rackAHalo: THREE.Sprite | null = null;
  let rackBHalo: THREE.Sprite | null = null;
  let rackAPool: THREE.Mesh | null = null;
  let rackBPool: THREE.Mesh | null = null;
  const volCones: THREE.Mesh[] = [];

  for (let i = 0; i < zPositions.length; i++) {
    const rz = zPositions[i];
    const rowLights: THREE.PointLight[] = [];
    const rowLeds: THREE.MeshBasicMaterial[] = [];
    const rowHalos: THREE.Sprite[] = [];
    const rowGuides: THREE.MeshBasicMaterial[] = [];

    // Subtle overhead aisle bar strip + guide floor strips leading eye to central console
    const guideMat = new THREE.MeshBasicMaterial({ color: 0x3b7a94 });
    for (const side of [-1, 1] as const) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 1.65), guideMat);
      strip.position.set(side * 1.45, 0.008, rz);
      root.add(strip);
    }
    rowGuides.push(guideMat);

    for (const side of [-1, 1] as const) {
      const rx = side * 3.45;
      const isRackA = side === -1 && i === 2;
      const isRackB = side === 1 && i === 2;

      const rack = new THREE.Group();
      rack.position.set(rx, 0, rz);
      rack.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;

      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 2.35, 0.9),
        [rackSideMat, rackSideMat, rackSideMat, rackSideMat, rackFrontMat, rackSideMat],
      );
      body.position.y = 1.175;
      body.castShadow = true;
      body.receiveShadow = true;
      rack.add(body);

      const ledColor = isRackA ? 0xd99b43 : isRackB ? 0x4f83d9 : 0x3f7096;
      const ledMat = new THREE.MeshBasicMaterial({ color: ledColor });
      const ledBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.05), ledMat);
      ledBar.position.set(0, 2.24, 0.46);
      rack.add(ledBar);
      rowLeds.push(ledMat);

      const halo = createGlowSprite(ledColor, isRackA || isRackB ? 1.55 : 0.95, isRackA || isRackB ? 0.36 : 0.22);
      halo.position.set(0, 2.24, 0.56);
      rack.add(halo);
      rowHalos.push(halo);

      if (isRackA) {
        rackALedMat = ledMat;
        rackAHalo = halo;
        const plate = new THREE.Mesh(
          new THREE.PlaneGeometry(0.55, 0.27),
          new THREE.MeshBasicMaterial({ map: createPlateLabelTexture('NODE-01', '02:11', '#d99b43') }),
        );
        plate.position.set(0, 1.5, 0.46);
        rack.add(plate);

        rackALight = createAccentPointLight(0xd99b43, 2.55, 5.8, rx + 0.95, 1.6, rz);
        rackAPool = createFloorPool(0xd99b43, 1.45, 1.25, 0.24);
        rackAPool.position.set(rx + 1.05, 0.015, rz);
        root.add(rackALight, rackAPool);
        rowLights.push(rackALight);
      }
      if (isRackB) {
        rackBLedMat = ledMat;
        rackBHalo = halo;
        const plate = new THREE.Mesh(
          new THREE.PlaneGeometry(0.55, 0.27),
          new THREE.MeshBasicMaterial({ map: createPlateLabelTexture('NODE-02', '02:14', '#4f83d9') }),
        );
        plate.position.set(0, 1.5, 0.46);
        rack.add(plate);

        rackBLight = createAccentPointLight(0x4f83d9, 2.55, 5.8, rx - 0.95, 1.6, rz);
        rackBPool = createFloorPool(0x4f83d9, 1.45, 1.25, 0.24);
        rackBPool.position.set(rx - 1.05, 0.015, rz);
        root.add(rackBLight, rackBPool);
        rowLights.push(rackBLight);
      }

      root.add(rack);
      colliders.push(createAABBFromCenter(`srv_rack_${side}_${i}`, rx, 1.18, rz, 0.95, 2.35, 1.2, true, true));
    }

    // Alternating cold overhead ceiling haze cones down the center aisle
    if (i === 0 || i === 2) {
      const aCone = createVolumetricCone({
        color: 0x7da4c4,
        height: 3.35,
        topRadius: 0.28,
        bottomRadius: 2.0,
        opacity: 0.075,
      });
      aCone.position.set(0, 3.45, rz);
      root.add(aCone);
      volCones.push(aCone);
    }

    blackoutGroups.push({ lights: rowLights, ledMats: rowLeds, halos: rowHalos, guideMats: rowGuides });
  }

  // Central pedestal console (stark cyan spotlight)
  const consoleGroup = new THREE.Group();
  consoleGroup.position.set(0, 0, 4.4);
  const pedestal = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 1.05, 0.65),
    rackSideMat,
  );
  pedestal.position.y = 0.525;
  pedestal.castShadow = true;
  const monitor = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.58, 0.08),
    rackSideMat,
  );
  monitor.position.set(0, 1.38, -0.05);
  const screenTex = createMonitorScreenTexture(
    ['SUBLEVEL B2 CONSOLE', 'SYNC RACKS A + B', 'RECALL STANDBY'],
    '#52cde0',
    '#041016',
  );
  const consoleScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 0.5),
    new THREE.MeshBasicMaterial({ map: screenTex }),
  );
  consoleScreen.position.set(0, 1.38, -0.095);
  consoleScreen.rotation.y = Math.PI;
  consoleGroup.add(pedestal, monitor, consoleScreen);
  root.add(consoleGroup);
  colliders.push(createAABBFromCenter('srv_console_col', 0, 0.75, 4.4, 1.2, 1.5, 0.7, true, false));

  const consoleSpotLight = createAccentPointLight(0x52cde0, 3.2, 8.2, 0, 2.45, 3.3);
  root.add(consoleSpotLight);

  // Dramatic cyan volumetric spotlight beam pouring onto the central console
  const consoleBeam = createVolumetricCone({
    color: 0x52cde0,
    height: 3.45,
    topRadius: 0.22,
    bottomRadius: 2.05,
    opacity: 0.145,
    softness: 1.75,
  });
  consoleBeam.position.set(0, 3.48, 4.15);
  volCones.push(consoleBeam);
  const consolePool = createFloorPool(0x52cde0, 2.15, 1.85, 0.28);
  consolePool.position.set(0, 0.015, 3.95);
  const consoleHalo = createGlowSprite(0x52cde0, 1.45, 0.34);
  consoleHalo.position.set(0, 1.42, 4.0);
  root.add(consoleBeam, consolePool, consoleHalo);

  // Cold rising server mist hugging far wall + floating cyan data motes
  const mist = createMistWisps({
    positions: [
      [-2.4, 0.95, 6.9],
      [0.4, 1.0, 7.1],
      [2.8, 0.9, 6.6],
      [-3.2, 0.85, 4.6],
    ],
    color: 0x4b748f,
    size: 4.5,
    opacity: 0.2,
    driftSpeed: 0.24,
  });
  root.add(mist.object);

  const motes = createDustMotes({
    count: 75,
    bounds: [10.4, 3.1, 13.5],
    center: [0, 1.65, -0.5],
    color: 0x62d9eb,
    size: 15,
    opacity: 0.32,
    riseSpeed: 0.08,
    seed: 9001,
  });
  root.add(motes.object);

  // Far-side glass enclosure housing final Qwerty echo directly on steel grating!
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x4b8091,
    transparent: true,
    opacity: 0.16,
    roughness: 0.06,
    metalness: 0.35,
    depthWrite: false,
  });
  const glassPanel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 0.06), glassMat);
  glassPanel.position.set(-3.4, 1.1, 5.2);
  // Crisp thin steel frame trim around glass enclosure
  const encTop = new THREE.Mesh(new THREE.BoxGeometry(2.66, 0.06, 0.1), rackSideMat);
  encTop.position.set(-3.4, 2.22, 5.2);
  const encBase = new THREE.Mesh(new THREE.BoxGeometry(2.66, 0.06, 0.1), rackSideMat);
  encBase.position.set(-3.4, 0.03, 5.2);
  root.add(glassPanel, encTop, encBase);
  colliders.push(createAABBFromCenter('srv_glass_enc_col', -3.4, 1.12, 5.2, 2.66, 2.24, 0.14, true, false));

  const qwertyFinal = new QwertyProp({ withStand: false, withTag: false, lightIntensity: 1.85, lightDistance: 5.5 });
  qwertyFinal.group.position.set(-3.4, 0, 6.45);
  root.add(qwertyFinal.group);
  colliders.push(createAABBFromCenter('srv_qwerty_col', -3.4, 0.3, 6.45, 0.78, 0.6, 0.44, true, false));

  // Rack sync helper
  const syncVisuals = (state: GameState): void => {
    if (state.flags['srv_rack_a_synced'] && rackALedMat && rackALight) {
      rackALedMat.color.setHex(0x4fbf7c);
      rackALight.color.setHex(0x4fbf7c);
      if (rackAHalo) rackAHalo.material.color.setHex(0x4fbf7c);
      if (rackAPool) (rackAPool.material as THREE.MeshBasicMaterial).color.setHex(0x4fbf7c);
    }
    if (state.flags['srv_rack_b_synced'] && rackBLedMat && rackBLight) {
      rackBLedMat.color.setHex(0x4fbf7c);
      rackBLight.color.setHex(0x4fbf7c);
      if (rackBHalo) rackBHalo.material.color.setHex(0x4fbf7c);
      if (rackBPool) (rackBPool.material as THREE.MeshBasicMaterial).color.setHex(0x4fbf7c);
    }
  };

  // Interactables
  interactables.push(
    {
      id: 'obj_srv_rack_a',
      verb: 'Sync',
      label: 'Rack A (NODE-01: 02:11)',
      type: 'switch',
      worldPos: new THREE.Vector3(-2.85, 1.35, -0.6),
      maxDistance: 2.9,
      getPrompt: (state) =>
        state.flags['srv_rack_a_synced']
          ? { verb: 'Synced', label: 'NODE-01 (02:11)', locked: false }
          : { verb: 'Sync', label: 'Rack A (02:11)', locked: false },
      onInteract: (state) => {
        if (state.flags['srv_rack_a_synced']) return;
        state.flags['srv_rack_a_synced'] = true;
        syncVisuals(state);
        bus.emit('clue:toast', { label: 'NODE-01 SYNCED' });
        if (state.flags['srv_rack_b_synced']) {
          bus.emit('dialogue:show', { text: TONE_REACTIONS.srv_racks_synced[state.toneProfile], important: true });
        } else {
          bus.emit('dialogue:show', { text: OBJECT_MONOLOGUE.srvRackA });
        }
      },
    },
    {
      id: 'obj_srv_rack_b',
      verb: 'Sync',
      label: 'Rack B (NODE-02: 02:14)',
      type: 'switch',
      worldPos: new THREE.Vector3(2.85, 1.35, -0.6),
      maxDistance: 2.9,
      getPrompt: (state) =>
        state.flags['srv_rack_b_synced']
          ? { verb: 'Synced', label: 'NODE-02 (02:14)', locked: false }
          : { verb: 'Sync', label: 'Rack B (02:14)', locked: false },
      onInteract: (state) => {
        if (state.flags['srv_rack_b_synced']) return;
        state.flags['srv_rack_b_synced'] = true;
        syncVisuals(state);
        bus.emit('clue:toast', { label: 'NODE-02 SYNCED' });
        if (state.flags['srv_rack_a_synced']) {
          bus.emit('dialogue:show', { text: TONE_REACTIONS.srv_racks_synced[state.toneProfile], important: true });
        } else {
          bus.emit('dialogue:show', { text: OBJECT_MONOLOGUE.srvRackB });
        }
      },
    },
    {
      id: 'obj_srv_qwerty_echo',
      verb: 'Inspect',
      label: 'Qwerty',
      type: 'inspect',
      worldPos: new THREE.Vector3(-3.4, 0.45, 6.45),
      maxDistance: 3.1,
      onInteract: (state) => {
        state.flags['srv_saw_qwerty_final_echo'] = true;
        bus.emit('psych:vignette', { intensity: 0.42, color: 'cyan', durationMs: 700 });
        bus.emit('dialogue:show', { text: OBJECT_MONOLOGUE.srvQwertyEcho, important: true });
      },
    },
    {
      id: 'obj_srv_console',
      verb: 'Use',
      label: 'Central Console',
      type: 'terminal',
      worldPos: new THREE.Vector3(0, 1.25, 4.15),
      maxDistance: 3.1,
      getPrompt: (state) =>
        state.flags['srv_rack_a_synced'] && state.flags['srv_rack_b_synced']
          ? { verb: 'Use', label: 'Central Console', locked: false }
          : { verb: 'Locked', label: 'Sync Rack A & Rack B first', locked: true },
      onInteract: (state) => {
        if (!state.flags['srv_rack_a_synced'] || !state.flags['srv_rack_b_synced']) {
          bus.emit('dialogue:show', { text: OBJECT_MONOLOGUE.srvConsoleLocked });
          return;
        }
        onRequestTerminal('srv_console');
      },
    },
  );

  return {
    id: 'scene_server',
    root,
    lighting,
    background: 0x04070b,
    fogColor: 0x070c12,
    fogDensity: 0.048,
    envConfig: {
      skyColor: 0x08101a,
      groundColor: 0x0c1118,
      ceilingColor: 0x162433,
      accentA: { color: 0x52cde0, pos: [0, 2.5, 6], scale: [3.2, 2.2, 0.3], intensity: 2.8 },
      accentB: { color: 0xd99b43, pos: [-5, 1.6, 0], scale: [0.3, 1.8, 2.5], intensity: 2.2 },
      accentC: { color: 0x4f83d9, pos: [5, 1.6, 0], scale: [0.3, 1.8, 2.5], intensity: 2.2 },
    },
    envIntensity: 0.78,
    bloomStrength: 0.42,
    bloomThreshold: 0.72,
    colliders,
    interactables,
    triggers,
    spawn: { x: 0, y: 0, z: -8.6, yaw: Math.PI },
    onStateSync: syncVisuals,
    onAssetsReady: (loader) => {
      const tank = loader.instantiateProp('prop_aquarium');
      if (tank) qwertyFinal.attachGLTFTank(tank);
    },
    getEndingFocus: () => ({
      pos: new THREE.Vector3(0, 1.55, 1.35),
      look: new THREE.Vector3(0, 1.35, 4.4),
    }),
    blackoutStepCount: blackoutGroups.length + 1,
    triggerBlackoutStep: (stepIndex: number) => {
      // Shut down back-to-front (from far wall index 4 -> 0 -> console)
      const revIdx = blackoutGroups.length - 1 - stepIndex;
      if (revIdx >= 0 && revIdx < blackoutGroups.length) {
        const g = blackoutGroups[revIdx];
        for (const l of g.lights) l.intensity = 0;
        for (const m of g.ledMats) m.color.setHex(0x0b0e12);
        for (const h of g.halos) h.visible = false;
        for (const gm of g.guideMats) gm.color.setHex(0x0b1015);
        if (revIdx === 2) {
          if (rackAPool) rackAPool.visible = false;
          if (rackBPool) rackBPool.visible = false;
        }
      } else {
        consoleSpotLight.intensity = 0;
        consolePool.visible = false;
        consoleHalo.visible = false;
        for (const vc of volCones) vc.visible = false;
        rackFrontMat.emissiveIntensity = 0.08;
        lighting.setMood({ keyIntensity: 0.05, hemiIntensity: 0.04, ambientIntensity: 0.03, rimIntensity: 0.02 });
      }
    },
    update: (dt, elapsed, _playerPos, cameraPos) => {
      qwertyFinal.update(dt, cameraPos);
      mist.update(dt, elapsed);
      motes.update(dt, elapsed);
      for (const vc of volCones) {
        (vc.material as THREE.ShaderMaterial).uniforms['uTime'].value = elapsed;
      }
    },
  };
}
