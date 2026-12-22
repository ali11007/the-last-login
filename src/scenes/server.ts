import * as THREE from 'three';
import { QwertyProp } from '../entities/QwertyProp';
import { LightingRig, createAccentPointLight } from '../graphics/LightingRig';
import { createAABBFromCenter, type AABB } from '../utils/collision';
import {
  createConcreteTexture,
  createMonitorScreenTexture,
  createPlateLabelTexture,
  createServerFloorTexture,
  createServerRackFrontTexture,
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
    background: 0x05080c,
    fogColor: 0x070b10,
    fogDensity: 0.045,
    ambientColor: 0x161f2a,
    ambientIntensity: 0.42,
    hemiSky: 0x4b627a,
    hemiGround: 0x101318,
    hemiIntensity: 0.48,
    keyColor: 0x89a2b8,
    keyIntensity: 1.4,
    keyPosition: [0, 8, -2],
    keyTarget: [0, 0, 3],
    shadowBounds: 10,
  });
  root.add(lighting.group);

  const floorMat = new THREE.MeshStandardMaterial({
    map: createServerFloorTexture(5, 7),
    roughness: 0.48,
    metalness: 0.55,
  });
  const concreteMat = new THREE.MeshStandardMaterial({ map: createConcreteTexture(3, 2), roughness: 0.92 });
  const rackFrontTex = createServerRackFrontTexture();
  const rackSideMat = new THREE.MeshStandardMaterial({ color: 0x14181f, roughness: 0.55, metalness: 0.65 });
  const rackFrontMat = new THREE.MeshStandardMaterial({
    map: rackFrontTex,
    emissive: 0x1a2836,
    emissiveMap: rackFrontTex,
    emissiveIntensity: 0.75,
    roughness: 0.45,
    metalness: 0.55,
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
  const blackoutGroups: Array<{ lights: THREE.PointLight[]; ledMats: THREE.MeshBasicMaterial[] }> = [];
  const zPositions = [-5.0, -2.8, -0.6, 1.6, 3.8];

  let rackALedMat: THREE.MeshBasicMaterial | null = null;
  let rackBLedMat: THREE.MeshBasicMaterial | null = null;
  let rackALight: THREE.PointLight | null = null;
  let rackBLight: THREE.PointLight | null = null;

  for (let i = 0; i < zPositions.length; i++) {
    const rz = zPositions[i];
    const rowLights: THREE.PointLight[] = [];
    const rowLeds: THREE.MeshBasicMaterial[] = [];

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

      const ledColor = isRackA ? 0xd99b43 : isRackB ? 0x4f83d9 : 0x3b6588;
      const ledMat = new THREE.MeshBasicMaterial({ color: ledColor });
      const ledBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.05), ledMat);
      ledBar.position.set(0, 2.24, 0.46);
      rack.add(ledBar);
      rowLeds.push(ledMat);

      if (isRackA) {
        rackALedMat = ledMat;
        const plate = new THREE.Mesh(
          new THREE.PlaneGeometry(0.55, 0.27),
          new THREE.MeshBasicMaterial({ map: createPlateLabelTexture('NODE-01', '02:11', '#d99b43') }),
        );
        plate.position.set(0, 1.5, 0.46);
        rack.add(plate);

        rackALight = createAccentPointLight(0xd99b43, 2.2, 5.2, rx + 0.95, 1.6, rz);
        root.add(rackALight);
        rowLights.push(rackALight);
      }
      if (isRackB) {
        rackBLedMat = ledMat;
        const plate = new THREE.Mesh(
          new THREE.PlaneGeometry(0.55, 0.27),
          new THREE.MeshBasicMaterial({ map: createPlateLabelTexture('NODE-02', '02:14', '#4f83d9') }),
        );
        plate.position.set(0, 1.5, 0.46);
        rack.add(plate);

        rackBLight = createAccentPointLight(0x4f83d9, 2.2, 5.2, rx - 0.95, 1.6, rz);
        root.add(rackBLight);
        rowLights.push(rackBLight);
      }

      root.add(rack);
      colliders.push(createAABBFromCenter(`srv_rack_${side}_${i}`, rx, 1.18, rz, 0.95, 2.35, 1.2, true, true));
    }

    blackoutGroups.push({ lights: rowLights, ledMats: rowLeds });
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

  const consoleSpotLight = createAccentPointLight(0x52cde0, 2.8, 7.5, 0, 2.45, 3.3);
  root.add(consoleSpotLight);

  // Far-side glass enclosure housing final Qwerty echo directly on steel grating!
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x385e6b,
    transparent: true,
    opacity: 0.18,
    roughness: 0.15,
    depthWrite: false,
  });
  const glassPanel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 0.06), glassMat);
  glassPanel.position.set(-3.4, 1.1, 5.2);
  root.add(glassPanel);

  const qwertyFinal = new QwertyProp({ withStand: false, withTag: false, lightIntensity: 1.65, lightDistance: 5.0 });
  qwertyFinal.group.position.set(-3.4, 0, 6.45);
  root.add(qwertyFinal.group);

  // Rack sync helper
  const syncVisuals = (state: GameState): void => {
    if (state.flags['srv_rack_a_synced'] && rackALedMat && rackALight) {
      rackALedMat.color.setHex(0x4fbf7c);
      rackALight.color.setHex(0x4fbf7c);
    }
    if (state.flags['srv_rack_b_synced'] && rackBLedMat && rackBLight) {
      rackBLedMat.color.setHex(0x4fbf7c);
      rackBLight.color.setHex(0x4fbf7c);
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
    background: 0x05080c,
    fogColor: 0x070b10,
    fogDensity: 0.045,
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
      } else {
        consoleSpotLight.intensity = 0;
        lighting.setMood({ keyIntensity: 0.05, hemiIntensity: 0.04, ambientIntensity: 0.03 });
      }
    },
    update: (dt, _elapsed, _playerPos, cameraPos) => {
      qwertyFinal.update(dt, cameraPos);
    },
  };
}
