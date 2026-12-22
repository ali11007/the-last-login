import * as THREE from 'three';
import { QwertyProp } from '../entities/QwertyProp';
import { LightingRig, createAccentPointLight } from '../graphics/LightingRig';
import { createAABBFromCenter, type AABB } from '../utils/collision';
import {
  DynamicClockCanvas,
  createBadgeTexture,
  createCarpetTexture,
  createCeilingTileTexture,
  createConcreteTexture,
  createFabricTexture,
  createMemoTexture,
  createMonitorScreenTexture,
  createWetDecalTexture,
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
import { OBJECT_MONOLOGUE, TONE_REACTIONS } from '../data/dialogue';
import { addClue, type GameState } from '../core/GameState';
import type { EventBus } from '../core/EventBus';

export function buildOfficeScene(
  bus: EventBus,
  onCommitToServer: () => void,
  onRequestTerminal: (hostId: string) => void,
  onLoopTeleport: (x: number, y: number, z: number, yaw: number) => void,
): BuiltScene {
  const root = new THREE.Group();
  root.name = 'scene_office';

  const colliders: AABB[] = [];
  const interactables: Interactable[] = [];
  const triggers: TriggerVolume[] = [];

  const lighting = new LightingRig({
    background: 0x070a0e,
    fogColor: 0x0c1117,
    fogDensity: 0.036,
    ambientColor: 0x1a222c,
    ambientIntensity: 0.5,
    hemiSky: 0x586b7e,
    hemiGround: 0x1a1d22,
    hemiIntensity: 0.55,
    keyColor: 0x98adc0,
    keyIntensity: 1.4,
    keyPosition: [0, 8, -4],
    keyTarget: [0, 0, 1],
    shadowBounds: 12,
  });
  root.add(lighting.group);

  const carpetMat = new THREE.MeshStandardMaterial({ map: createCarpetTexture(7, 5), roughness: 0.96 });
  const ceilMat = new THREE.MeshStandardMaterial({ map: createCeilingTileTexture(7, 5), roughness: 0.92 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x3b4149, roughness: 0.88 });
  const fabricMat = new THREE.MeshStandardMaterial({ map: createFabricTexture(2, 1), roughness: 0.92 });
  const concreteMat = new THREE.MeshStandardMaterial({ map: createConcreteTexture(2, 2), roughness: 0.9 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x262c34, roughness: 0.55, metalness: 0.55 });

  // Main floorplate (18m x 14m)
  addFloorPlane(root, 'off_floor', 0, 0, 0, 18.2, 14.2, carpetMat);
  addCeilingPlane(root, 'off_ceil', 0, 3.1, 0, 18.2, 14.2, ceilMat);

  // Perimeter walls
  // North wall split for elevator alcove X in [-1.4, 1.4]
  addWallBox(root, colliders, 'off_w_nl', -5.2, 1.55, -7.1, 7.6, 3.1, 0.2, wallMat);
  addWallBox(root, colliders, 'off_w_nr', 5.2, 1.55, -7.1, 7.6, 3.1, 0.2, wallMat);
  addWallBox(root, colliders, 'off_elev_floor', 0, 0.01, -8.3, 2.8, 0.02, 2.6, steelMat, { collide: false });
  addWallBox(root, colliders, 'off_elev_w', -1.45, 1.55, -8.3, 0.16, 3.1, 2.6, steelMat);
  addWallBox(root, colliders, 'off_elev_e', 1.45, 1.55, -8.3, 0.16, 3.1, 2.6, steelMat);
  addWallBox(root, colliders, 'off_elev_back', 0, 1.55, -9.55, 3.0, 3.1, 0.16, steelMat);

  // East & West walls
  addWallBox(root, colliders, 'off_w_e', 9.1, 1.55, 0, 0.2, 3.1, 14.2, wallMat);
  addWallBox(root, colliders, 'off_w_w', -9.1, 1.55, 0, 0.2, 3.1, 14.2, wallMat);

  // South wall split around stairwell door X in [-6.8, -5.4]
  addWallBox(root, colliders, 'off_w_sl', -7.95, 1.55, 7.1, 2.3, 3.1, 0.2, wallMat);
  addWallBox(root, colliders, 'off_w_sr', 1.85, 1.55, 7.1, 14.5, 3.1, 0.2, wallMat);
  addWallBox(root, colliders, 'off_w_stop', -6.1, 2.7, 7.1, 1.5, 0.8, 0.2, wallMat, { collide: false });

  // Stairwell airlock landing (Z in [7.1, 11.4])
  addFloorPlane(root, 'off_stair_floor', -6.1, 0, 9.25, 3.6, 4.4, concreteMat);
  addCeilingPlane(root, 'off_stair_ceil', -6.1, 3.1, 9.25, 3.6, 4.4, concreteMat);
  addWallBox(root, colliders, 'off_stair_w', -7.9, 1.55, 9.25, 0.2, 3.1, 4.4, concreteMat);
  addWallBox(root, colliders, 'off_stair_e', -4.3, 1.55, 9.25, 0.2, 3.1, 4.4, concreteMat);
  addWallBox(root, colliders, 'off_stair_end', -6.1, 1.55, 11.4, 3.8, 3.1, 0.2, concreteMat);
  const stairLight = createAccentPointLight(0x8aa0b5, 1.4, 5.5, -6.1, 2.6, 9.2);
  root.add(stairLight);

  // Overhead cold fluorescent strips (some dead for dread)
  const stripMatOn = new THREE.MeshBasicMaterial({ color: 0xbdd2e6 });
  const stripMatOff = new THREE.MeshBasicMaterial({ color: 0x20262e });
  const stripLights: Array<{ mesh: THREE.Mesh; light?: THREE.PointLight }> = [];
  for (const [sx, sz, on] of [
    [-4, -3.5, true],
    [4, -3.5, false],
    [0, 1.2, true],
    [6.8, 1.5, false],
    [-6.1, 4.4, true],
  ] as const) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.05, 0.26), on ? stripMatOn : stripMatOff);
    strip.position.set(sx, 3.06, sz);
    root.add(strip);
    if (on) {
      const l = createAccentPointLight(0x9cb4c9, 1.45, 9.5, sx, 2.75, sz, 1.8);
      root.add(l);
      stripLights.push({ mesh: strip, light: l });
    } else {
      stripLights.push({ mesh: strip });
    }
  }

  // Exit stairwell door
  const exitDoor = createDoorAssembly(root, colliders, 'door_off_exit', -6.1, 7.1, 0, 1.32, 2.25);

  // Reception desk with misprinted badge M.ALDERSON / 704-C
  addWallBox(root, colliders, 'off_reception', -4.8, 0.52, -3.5, 2.6, 1.04, 0.85, steelMat, { blocksCamera: false });
  const badgeMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.18, 0.27),
    new THREE.MeshBasicMaterial({ map: createBadgeTexture() }),
  );
  badgeMesh.rotation.x = -Math.PI / 2;
  badgeMesh.rotation.z = -0.2;
  badgeMesh.position.set(-4.35, 1.055, -3.45);
  root.add(badgeMesh);

  // Frozen wall clock (02:47) + incident memo table on West wall
  const clockCanvas = new DynamicClockCanvas('02:47', '#d99b43');
  const clockMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.3, 0.62),
    [
      new THREE.MeshBasicMaterial({ map: clockCanvas.texture }),
      new THREE.MeshBasicMaterial({ map: clockCanvas.texture }),
      steelMat, steelMat, steelMat, steelMat,
    ],
  );
  clockMesh.position.set(-8.92, 2.02, 0.8);
  root.add(clockMesh);

  addWallBox(root, colliders, 'off_memo_table', -8.0, 0.42, 0.8, 1.1, 0.84, 1.4, steelMat, { blocksCamera: false });
  const memoMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.36),
    new THREE.MeshStandardMaterial({ map: createMemoTexture(), roughness: 0.85 }),
  );
  memoMesh.rotation.x = -Math.PI / 2;
  memoMesh.position.set(-7.9, 0.85, 0.8);
  root.add(memoMesh);

  // Modular Cubicle Row A (dark partitions flanking central aisle)
  for (const cx of [-3.4, 3.4]) {
    addWallBox(root, colliders, `off_cub_${cx}_1`, cx, 0.72, -0.8, 3.2, 1.44, 0.14, fabricMat);
    addWallBox(root, colliders, `off_cub_${cx}_2`, cx, 0.72, 3.0, 3.2, 1.44, 0.14, fabricMat);
  }
  // Divider screen dark desks
  const darkScreen = createMonitorScreenTexture(['NO SIGNAL', 'LOCKED'], '#3b4a56', '#0a0d11');
  buildDeskWithMonitor(root, colliders, 'off_desk_dark_1', -3.4, 0.25, 0, darkScreen);
  buildDeskWithMonitor(root, colliders, 'off_desk_dark_2', 3.4, 0.25, 0, darkScreen);

  // Hero WS-07-04 cyan terminal in center aisle sightline
  const normalScreenTex = createMonitorScreenTexture(
    ['WS-07-04 // ACTIVE', 'SUBLEVEL-B2: SEALED', '', 'SSH session required'],
    '#5ec4d4',
    '#051015',
  );
  const loopScreenTex = createMonitorScreenTexture(
    ['STOP LOOKING AWAY.', '', 'STOP LOOKING AWAY.'],
    '#d94f4f',
    '#160606',
  );
  const heroDesk = buildDeskWithMonitor(root, colliders, 'obj_off_terminal', 0.0, 1.25, Math.PI, normalScreenTex, {
    withGlow: true,
    glowColor: 0x4cc3d9,
    monitorScale: 1.15,
  });

  // Corner Break Alcove (East side) — impossible 3D Qwerty echo!
  addWallBox(root, colliders, 'off_break_div', 5.2, 1.2, -1.6, 0.14, 2.4, 3.4, fabricMat);
  addWallBox(root, colliders, 'off_break_table', 7.3, 0.42, 1.5, 1.35, 0.84, 0.9, steelMat, { blocksCamera: false });

  const qwertyEcho = new QwertyProp({ withStand: false, withTag: false, lightIntensity: 1.45, lightDistance: 4.8 });
  qwertyEcho.group.position.set(7.3, 0.84, 1.5);
  root.add(qwertyEcho.group);

  // Wet square decal revealed when Qwerty tank vanishes during crimson loop
  const wetDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.65),
    new THREE.MeshBasicMaterial({ map: createWetDecalTexture(), transparent: true }),
  );
  wetDecal.rotation.x = -Math.PI / 2;
  wetDecal.position.set(7.3, 0.85, 1.5);
  wetDecal.visible = false;
  root.add(wetDecal);

  // State tracking
  let stateRef: GameState | null = null;
  let loopTriggered = false;
  let flickerTimer = 0;

  // Non-Euclidean loop trigger inside stairwell landing
  triggers.push({
    id: 'airlock_sublevel_commit',
    box: createAABBFromCenter('airlock_sublevel_commit', -6.1, 1.1, 9.4, 3.2, 2.4, 2.4, true, false),
    once: false,
    fired: false,
    onEnter: () => {
      if (!loopTriggered) {
        // First pass: Non-Euclidean crimson loop!
        loopTriggered = true;
        if (stateRef) {
          stateRef.flags['off_loop_triggered'] = true;
          stateRef.psychLevel = 3;
        }
        // Switch Office preset -> crimson_loop
        lighting.setMood({
          keyColor: 0x9e2d2d,
          keyIntensity: 1.25,
          hemiSky: 0x6b2020,
          hemiGround: 0x160707,
          ambientColor: 0x290c0c,
          ambientIntensity: 0.62,
        });
        stairLight.color.setHex(0xc84b4b);
        for (const s of stripLights) {
          if (s.light) s.light.color.setHex(0xbf3a3a);
        }
        qwertyEcho.group.visible = false;
        wetDecal.visible = true;
        if (heroDesk.screenMesh.material instanceof THREE.MeshBasicMaterial) {
          heroDesk.screenMesh.material.map = loopScreenTex;
          heroDesk.screenMesh.material.needsUpdate = true;
        }
        bus.emit('psych:vignette', { intensity: 0.72, color: 'crimson', durationMs: 900 });
        const tone = stateRef?.toneProfile ?? 'skeptical';
        bus.emit('dialogue:show', { text: TONE_REACTIONS.off_loop[tone], important: true });
        onLoopTeleport(0.0, 0, -4.6, Math.PI);
        exitDoor.setUnlocked(true);
        exitDoor.setOpen(true);
      } else {
        // Second pass: Proceed cleanly into Sublevel B2 Server Room!
        exitDoor.setOpen(false);
        exitDoor.setUnlocked(false);
        onCommitToServer();
      }
    },
  });

  // Interactables
  interactables.push(
    {
      id: 'obj_off_badge',
      verb: 'Inspect',
      label: 'ID Keycard',
      type: 'inspect',
      worldPos: new THREE.Vector3(-4.35, 1.1, -3.45),
      maxDistance: 2.8,
      highlightMeshes: [badgeMesh],
      onInteract: (state) => {
        if (addClue(state, 'clue_off_badge', '704-C', 'M.ALDERSON badge')) {
          bus.emit('clue:toast', { label: 'Clue noted: 704-C' });
        }
        bus.emit('clue:card', {
          id: 'card_off_badge',
          title: 'EMPLOYEE KEYCARD',
          variant: 'badge',
          lines: ['E-CORP FLOOR 07', '', 'M.ALDERSON', 'SECTOR: 704-C'],
          extractedCode: '704-C',
        });
        if (!state.flags['off_saw_badge']) {
          state.flags['off_saw_badge'] = true;
          bus.emit('choice:open', {
            choiceId: 'choice_off_badge',
            prompt: 'ACCESS CARD: M.ALDERSON / 704-C',
            options: [
              { id: 1, text: 'This is a setup. A bad plant.', tone: 'skeptical', response: 'Wrong initial. Right last name. Sloppy work.' },
              { id: 2, text: "Typo in the directory. Doesn't matter.", tone: 'detached', response: 'Just a card on a desk. Find the terminal.' },
              { id: 3, text: 'Maybe I never stopped working here.', tone: 'guilty', response: 'The plastic edge feels worn where my thumb always rests.' },
            ],
          });
        }
      },
    },
    {
      id: 'obj_off_memo',
      verb: 'Inspect',
      label: 'Incident Memo',
      type: 'inspect',
      worldPos: new THREE.Vector3(-7.9, 0.9, 0.8),
      maxDistance: 2.8,
      highlightMeshes: [memoMesh],
      onInteract: (state) => {
        if (addClue(state, 'clue_off_code', '7420', 'reverse(02:47)')) {
          bus.emit('clue:toast', { label: 'Clue noted: 7420' });
        }
        bus.emit('clue:card', {
          id: 'card_off_memo',
          title: 'INCIDENT MEMO — FLOOR 07',
          variant: 'memo',
          lines: [
            'GATE: SUBLEVEL-B2',
            'FROZEN CLOCK: 02:47',
            'ROTATION: reverse(HHMM)',
            '',
            'Emergency override requires',
            'active SSH session to srv-gate.',
          ],
          extractedCode: '7420',
        });
        bus.emit('dialogue:show', { text: OBJECT_MONOLOGUE.offMemo });
      },
    },
    {
      id: 'obj_off_qwerty_echo',
      verb: 'Inspect',
      label: 'Aquarium',
      type: 'inspect',
      worldPos: new THREE.Vector3(7.3, 1.05, 1.5),
      maxDistance: 2.9,
      getPrompt: () =>
        loopTriggered
          ? { verb: 'Inspect', label: 'Wet Outline', locked: false }
          : { verb: 'Inspect', label: 'Aquarium', locked: false },
      onInteract: (state) => {
        if (loopTriggered) {
          bus.emit('dialogue:show', { text: 'Just water cooling on steel. It was right here.' });
          return;
        }
        state.flags['off_saw_qwerty_tank_echo'] = true;
        if (addClue(state, 'clue_off_alias', 'e_shadow', 'SSH user alias')) {
          bus.emit('clue:toast', { label: 'Clue noted: e_shadow' });
        }
        bus.emit('psych:vignette', { intensity: 0.48, color: 'cyan', durationMs: 650 });
        bus.emit('dialogue:show', {
          text: `${OBJECT_MONOLOGUE.offQwertyEcho}  [USER_ALIAS=e_shadow]`,
          important: true,
        });
      },
    },
    {
      id: 'obj_off_terminal',
      verb: 'Use',
      label: 'Workstation WS-07-04',
      type: 'terminal',
      worldPos: new THREE.Vector3(0.0, 1.05, 1.05),
      maxDistance: 2.9,
      onInteract: () => {
        onRequestTerminal('off_terminal');
      },
    },
    {
      id: 'door_off_exit',
      verb: 'Open',
      label: 'Sublevel Stairwell',
      type: 'door',
      worldPos: new THREE.Vector3(-6.1, 1.25, 7.05),
      maxDistance: 2.9,
      getPrompt: (state) =>
        state.flags['off_puzzle_solved']
          ? { verb: exitDoor.open ? 'Descend' : 'Open', label: 'Sublevel B2 Stairwell', locked: false }
          : { verb: 'Locked', label: 'Override at WS-07-04', locked: true },
      onInteract: (state) => {
        if (!state.flags['off_puzzle_solved']) {
          bus.emit('dialogue:show', { text: OBJECT_MONOLOGUE.offDoorLocked });
          return;
        }
        exitDoor.setOpen(true);
      },
    },
  );

  return {
    id: 'scene_office',
    root,
    lighting,
    background: 0x070a0e,
    fogColor: 0x0c1117,
    fogDensity: 0.036,
    colliders,
    interactables,
    triggers,
    spawn: { x: 0.0, y: 0, z: -7.6, yaw: Math.PI },
    onStateSync: (state) => {
      stateRef = state;
      if (state.flags['off_puzzle_solved']) {
        exitDoor.setUnlocked(true);
        exitDoor.setOpen(true);
      }
    },
    onAssetsReady: (loader) => {
      const tank = loader.instantiateProp('prop_aquarium');
      if (tank) qwertyEcho.attachGLTFTank(tank);
    },
    update: (dt, _elapsed, _playerPos, cameraPos) => {
      if (qwertyEcho.group.visible) {
        qwertyEcho.update(dt, cameraPos);
      }
      // Gentle slow flicker (< 2 Hz, never strobing)
      flickerTimer += dt;
      const firstStrip = stripLights[0];
      if (firstStrip?.light) {
        const wave = Math.sin(flickerTimer * 2.1) > 0.92 ? 0.65 : 1.45;
        firstStrip.light.intensity = loopTriggered ? wave * 0.72 : wave;
      }
    },
    disposeExtra: () => {
      clockCanvas.dispose();
    },
  };
}
