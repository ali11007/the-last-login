import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { normalizeModelToHeight } from '../graphics/AssetLoader';
import { resolveCircleAABBs, type AABB } from '../utils/collision';

type LocomotionState = 'idle' | 'walk' | 'run' | 'interact';

/**
 * Elliot Alderson playable character controller.
 * Starts immediately with the retro-realistic procedural black-hoodie rig,
 * and seamlessly swaps to a Mixamo-compatible GLB + AnimationMixer when
 * char_elliot.glb is enabled in public/assets/models/manifest.json.
 */
export class PlayerController {
  readonly group = new THREE.Group();
  readonly radius = 0.35;
  readonly height = 1.75;

  velocity = new THREE.Vector3();
  currentSpeed = 0;
  isRunning = false;

  private readonly walkSpeed = 2.6;
  private readonly runSpeed = 4.4;
  private modelYaw = Math.PI;
  private animPhase = 0;
  private breatheTime = 0;

  // Procedural rig root & pivots (fallback active immediately on frame 1)
  private proceduralRoot = new THREE.Group();
  private bodyPivot = new THREE.Group();
  private headPivot = new THREE.Group();
  private leftArmPivot = new THREE.Group();
  private rightArmPivot = new THREE.Group();
  private leftLegPivot = new THREE.Group();
  private rightLegPivot = new THREE.Group();

  // Optional Mixamo / GLTF rig state
  private gltfRoot: THREE.Group | null = null;
  private mixer: THREE.AnimationMixer | null = null;
  private actions: Partial<Record<LocomotionState, THREE.AnimationAction>> = {};
  private activeActionKey: LocomotionState | null = null;
  private interactTimer = 0;

  constructor() {
    this.group.name = 'char_elliot';
    this.group.add(this.proceduralRoot);
    this.buildElliotMesh();
  }

  private buildElliotMesh(): void {
    const hoodieMat = new THREE.MeshStandardMaterial({
      color: 0x16181c,
      roughness: 0.88,
      metalness: 0.04,
    });
    const hoodieTrimMat = new THREE.MeshStandardMaterial({
      color: 0x22262c,
      roughness: 0.82,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: 0x1b1e24,
      roughness: 0.9,
    });
    const shoeMat = new THREE.MeshStandardMaterial({
      color: 0x0e1013,
      roughness: 0.72,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xcab0a0,
      roughness: 0.78,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: 0x1c1714,
      roughness: 0.92,
    });

    this.bodyPivot.position.y = 0.9;
    this.proceduralRoot.add(this.bodyPivot);

    // Torso (slim black zip-up hoodie)
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.56, 0.22), hoodieMat);
    torso.position.y = 0.28;
    torso.castShadow = true;
    torso.receiveShadow = true;
    this.bodyPivot.add(torso);

    // Subtle front zipper strip
    const zip = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.54, 0.01), hoodieTrimMat);
    zip.position.set(0, 0.28, 0.112);
    this.bodyPivot.add(zip);

    // Hood collar & draped hood at back
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.24), hoodieTrimMat);
    collar.position.set(0, 0.58, -0.02);
    collar.castShadow = true;
    this.bodyPivot.add(collar);

    const hoodBack = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.18, 0.11), hoodieMat);
    hoodBack.position.set(0, 0.55, -0.14);
    hoodBack.rotation.x = 0.25;
    this.bodyPivot.add(hoodBack);

    // Head
    this.headPivot.position.set(0, 0.62, 0.01);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.08, 8), skinMat);
    neck.position.y = 0.02;
    this.headPivot.add(neck);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.23, 0.21), skinMat);
    head.position.y = 0.15;
    head.castShadow = true;
    this.headPivot.add(head);

    // Short dark hair cap
    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.215, 0.09, 0.225), hairMat);
    hairTop.position.set(0, 0.24, -0.01);
    this.headPivot.add(hairTop);
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.212, 0.16, 0.06), hairMat);
    hairBack.position.set(0, 0.16, -0.09);
    this.headPivot.add(hairBack);
    this.bodyPivot.add(this.headPivot);

    // Arms
    this.leftArmPivot.position.set(-0.245, 0.51, 0);
    this.rightArmPivot.position.set(0.245, 0.51, 0);
    const buildArm = (pivot: THREE.Group): void => {
      const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.52, 0.12), hoodieMat);
      sleeve.position.y = -0.24;
      sleeve.castShadow = true;
      pivot.add(sleeve);
      const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.114, 0.05, 0.124), hoodieTrimMat);
      cuff.position.y = -0.49;
      pivot.add(cuff);
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.08, 0.06), skinMat);
      hand.position.y = -0.54;
      pivot.add(hand);
    };
    buildArm(this.leftArmPivot);
    buildArm(this.rightArmPivot);
    this.bodyPivot.add(this.leftArmPivot, this.rightArmPivot);

    // Legs
    this.leftLegPivot.position.set(-0.105, 0.89, 0);
    this.rightLegPivot.position.set(0.105, 0.89, 0);
    const buildLeg = (pivot: THREE.Group): void => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.78, 0.16), pantsMat);
      leg.position.y = -0.39;
      leg.castShadow = true;
      leg.receiveShadow = true;
      pivot.add(leg);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.25), shoeMat);
      shoe.position.set(0, -0.84, 0.04);
      shoe.castShadow = true;
      pivot.add(shoe);
    };
    buildLeg(this.leftLegPivot);
    buildLeg(this.rightLegPivot);
    this.proceduralRoot.add(this.leftLegPivot, this.rightLegPivot);
  }

  /**
   * Swaps Elliot's visual mesh to a loaded GLB and binds Idle/Walk/Run clips
   * from embedded animations or separate Mixamo clip GLBs.
   */
  attachGLTFModel(gltf: GLTF, extraClips: THREE.AnimationClip[] = []): void {
    if (this.gltfRoot) {
      this.group.remove(this.gltfRoot);
      this.mixer?.stopAllAction();
      this.mixer = null;
      this.actions = {};
      this.activeActionKey = null;
    }

    const normalized = normalizeModelToHeight(gltf.scene, this.height);
    normalized.name = 'char_elliot_gltf';
    this.gltfRoot = normalized;
    this.group.add(normalized);
    this.proceduralRoot.visible = false;

    const allClips = [...gltf.animations, ...extraClips];
    if (allClips.length === 0) return;

    this.mixer = new THREE.AnimationMixer(gltf.scene);
    const findClip = (keyword: string): THREE.AnimationClip | undefined =>
      allClips.find((c) => c.name.toLowerCase().includes(keyword));

    const idleClip = findClip('idle') ?? allClips[0];
    const walkClip = findClip('walk');
    const runClip = findClip('run') ?? findClip('jog');
    const interactClip = findClip('interact');

    if (idleClip) this.actions.idle = this.mixer.clipAction(idleClip);
    if (walkClip) this.actions.walk = this.mixer.clipAction(walkClip);
    if (runClip) this.actions.run = this.mixer.clipAction(runClip);
    if (interactClip) {
      const action = this.mixer.clipAction(interactClip);
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = false;
      this.actions.interact = action;
    }

    if (this.actions.idle) {
      this.actions.idle.play();
      this.activeActionKey = 'idle';
    }
  }

  triggerInteract(): void {
    if (!this.actions.interact || !this.mixer) return;
    this.interactTimer = Math.min(1.0, this.actions.interact.getClip().duration);
    const prev = this.activeActionKey ? this.actions[this.activeActionKey] : undefined;
    this.actions.interact.reset().fadeIn(0.12).play();
    prev?.fadeOut(0.12);
    this.activeActionKey = 'interact';
  }

  /**
   * Build a dark unlit silhouette clone for Act II street moment.
   */
  static createSilhouetteClone(): THREE.Group {
    const clone = new THREE.Group();
    const darkMat = new THREE.MeshBasicMaterial({ color: 0x05070a });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.24), darkMat);
    torso.position.y = 1.2;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.26), darkMat);
    head.position.y = 1.66;
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.9, 0.2), darkMat);
    legs.position.y = 0.45;
    clone.add(legs, torso, head);
    return clone;
  }

  setPosition(x: number, y: number, z: number, yaw?: number): void {
    this.group.position.set(x, y, z);
    if (yaw !== undefined) {
      this.modelYaw = yaw;
      this.group.rotation.y = yaw;
    }
    this.stopImmediately();
  }

  stopImmediately(): void {
    this.velocity.set(0, 0, 0);
    this.currentSpeed = 0;
    this.isRunning = false;
  }

  update(
    dt: number,
    moveInput: { x: number; z: number; run: boolean },
    cameraForwardXZ: THREE.Vector3,
    cameraRightXZ: THREE.Vector3,
    colliders: readonly AABB[],
  ): void {
    const hasInput = Math.abs(moveInput.x) > 0.01 || Math.abs(moveInput.z) > 0.01;
    this.isRunning = hasInput && moveInput.run;
    const maxSpeed = this.isRunning ? this.runSpeed : this.walkSpeed;

    const targetVel = new THREE.Vector3();
    if (hasInput) {
      targetVel
        .addScaledVector(cameraForwardXZ, moveInput.z)
        .addScaledVector(cameraRightXZ, moveInput.x);
      if (targetVel.lengthSq() > 1) targetVel.normalize();
      targetVel.multiplyScalar(maxSpeed);
    }

    // Smooth accel/decel (lerp factor ~10/s)
    const smooth = Math.min(1, dt * 10);
    this.velocity.x += (targetVel.x - this.velocity.x) * smooth;
    this.velocity.z += (targetVel.z - this.velocity.z) * smooth;

    const nx = this.group.position.x + this.velocity.x * dt;
    const nz = this.group.position.z + this.velocity.z * dt;
    const resolved = resolveCircleAABBs(
      nx,
      nz,
      this.group.position.y,
      this.height,
      this.radius,
      colliders,
    );
    // Cancel velocity along blocked axes so Elliot stops cleanly instead of running into obstacles
    if (Math.abs(resolved.x - nx) > 1e-4) this.velocity.x = 0;
    if (Math.abs(resolved.z - nz) > 1e-4) this.velocity.z = 0;
    this.group.position.x = resolved.x;
    this.group.position.z = resolved.z;

    this.currentSpeed = Math.hypot(this.velocity.x, this.velocity.z);

    // Smoothly orient character model along velocity direction (+Z is front of Elliot mesh)
    if (this.currentSpeed > 0.18) {
      const targetYaw = Math.atan2(this.velocity.x, this.velocity.z);
      let diff = targetYaw - this.modelYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.modelYaw += diff * Math.min(1, dt * 12);
      this.group.rotation.y = this.modelYaw;
    }

    this.updateAnimation(dt);
  }

  private updateAnimation(dt: number): void {
    if (this.mixer && this.gltfRoot) {
      if (this.interactTimer > 0 && this.currentSpeed < 0.2) {
        this.interactTimer = Math.max(0, this.interactTimer - dt);
        this.mixer.update(dt);
        return;
      }
      this.interactTimer = 0;

      const desired: LocomotionState =
        this.currentSpeed < 0.15
          ? 'idle'
          : this.currentSpeed > 3.2 && this.actions.run
            ? 'run'
            : this.actions.walk
              ? 'walk'
              : 'idle';

      if (desired !== this.activeActionKey) {
        const nextAction = this.actions[desired];
        const prevAction = this.activeActionKey ? this.actions[this.activeActionKey] : undefined;
        if (nextAction) {
          nextAction.reset().fadeIn(0.18).play();
          prevAction?.fadeOut(0.18);
          this.activeActionKey = desired;
        }
      }

      if (this.activeActionKey === 'walk' && this.actions.walk) {
        this.actions.walk.timeScale = Math.max(0.7, this.currentSpeed / this.walkSpeed);
      } else if (this.activeActionKey === 'run' && this.actions.run) {
        this.actions.run.timeScale = Math.max(0.85, this.currentSpeed / this.runSpeed);
      }

      this.mixer.update(dt);
      return;
    }

    if (this.gltfRoot) {
      // Static GLB without animation clips: skip procedural hidden rig updates
      return;
    }

    this.breatheTime += dt;

    if (this.currentSpeed < 0.15) {
      // Idle subtle breathing
      const b = Math.sin(this.breatheTime * 1.9);
      this.bodyPivot.position.y = 0.9 + b * 0.009;
      this.bodyPivot.rotation.x *= 1 - Math.min(1, dt * 8);
      this.headPivot.rotation.x = b * 0.025;
      this.leftArmPivot.rotation.x *= 1 - Math.min(1, dt * 10);
      this.rightArmPivot.rotation.x *= 1 - Math.min(1, dt * 10);
      this.leftLegPivot.rotation.x *= 1 - Math.min(1, dt * 10);
      this.rightLegPivot.rotation.x *= 1 - Math.min(1, dt * 10);
      this.leftArmPivot.rotation.z = -0.05;
      this.rightArmPivot.rotation.z = 0.05;
      return;
    }

    // Walk (0.15-3.2) / Run (>3.2)
    const freq = this.currentSpeed > 3.2 ? 11.2 : 6.4 * (this.currentSpeed / this.walkSpeed);
    const legAmp = this.currentSpeed > 3.2 ? 0.62 : 0.36;
    const armAmp = this.currentSpeed > 3.2 ? 0.56 : 0.28;
    const lean = this.currentSpeed > 3.2 ? 0.14 : 0.03;

    this.animPhase += dt * freq;
    const s = Math.sin(this.animPhase);

    this.bodyPivot.position.y = 0.9 + Math.abs(Math.cos(this.animPhase)) * (this.currentSpeed > 3.2 ? 0.032 : 0.015);
    this.bodyPivot.rotation.x += (lean - this.bodyPivot.rotation.x) * Math.min(1, dt * 10);
    this.headPivot.rotation.x = -lean * 0.5;

    this.leftLegPivot.rotation.x = s * legAmp;
    this.rightLegPivot.rotation.x = -s * legAmp;
    this.leftArmPivot.rotation.x = -s * armAmp;
    this.rightArmPivot.rotation.x = s * armAmp;
    this.leftArmPivot.rotation.z = -0.07;
    this.rightArmPivot.rotation.z = 0.07;
  }

  getPosition(): THREE.Vector3 {
    return this.group.position;
  }
}
