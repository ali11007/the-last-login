import * as THREE from 'three';
import { raycastAABBs, type AABB } from '../utils/collision';

const DEG2RAD = Math.PI / 180;

export class CameraRig {
  readonly camera: THREE.PerspectiveCamera;
  yaw = Math.PI;
  pitch = -0.1;

  private readonly pivotHeight = 1.48;
  private readonly rightOffset = 0.52;
  private readonly baseBoom = 2.4;
  private currentBoom = 2.4;
  private targetBoom = 2.4;

  private currentFov = 60;
  private targetFov = 60;
  private bobTimer = 0;
  private shakeIntensity = 0;

  private readonly desiredPos = new THREE.Vector3();
  private readonly lookTarget = new THREE.Vector3();
  private readonly smoothedPos = new THREE.Vector3();
  private readonly smoothedLook = new THREE.Vector3();
  private initialized = false;

  // Transition / cinematic override
  private overrideActive = false;
  private overridePos = new THREE.Vector3();
  private overrideLook = new THREE.Vector3();
  private easeProgress = 1;
  private easeFromPos = new THREE.Vector3();
  private easeFromLook = new THREE.Vector3();
  private easeDuration = 1.1;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 120);
  }

  resize(width: number, height: number): void {
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
  }

  applyMouseDelta(dx: number, dy: number, sensitivity: number): void {
    const scale = 0.0022 * sensitivity;
    this.yaw -= dx * scale;
    this.pitch -= dy * scale;
    this.pitch = Math.max(-40 * DEG2RAD, Math.min(50 * DEG2RAD, this.pitch));
  }

  setAngles(yaw: number, pitch = -0.08): void {
    this.yaw = yaw;
    this.pitch = Math.max(-40 * DEG2RAD, Math.min(50 * DEG2RAD, pitch));
  }

  setFocusZoom(focused: boolean): void {
    this.targetBoom = focused ? 1.65 : this.baseBoom;
  }

  setShake(intensity: number): void {
    this.shakeIntensity = intensity;
  }

  setCinematicOverride(pos: THREE.Vector3, look: THREE.Vector3): void {
    this.overrideActive = true;
    this.overridePos.copy(pos);
    this.overrideLook.copy(look);
  }

  releaseOverrideWithEase(durationSec = 1.15): void {
    if (!this.overrideActive) return;
    this.overrideActive = false;
    this.easeFromPos.copy(this.camera.position);
    this.easeFromLook.copy(this.overrideLook);
    this.easeProgress = 0;
    this.easeDuration = Math.max(0.2, durationSec);
  }

  clearOverrideImmediate(): void {
    this.overrideActive = false;
    this.easeProgress = 1;
    this.initialized = false;
  }

  getForwardXZ(): THREE.Vector3 {
    return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();
  }

  getRightXZ(): THREE.Vector3 {
    return new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).normalize();
  }

  snapToPlayer(playerPos: THREE.Vector3, colliders: readonly AABB[]): void {
    this.computePlayerTarget(playerPos, colliders, 0, false);
    this.smoothedPos.copy(this.desiredPos);
    this.smoothedLook.copy(this.lookTarget);
    this.camera.position.copy(this.smoothedPos);
    this.camera.lookAt(this.smoothedLook);
    this.initialized = true;
  }

  private computePlayerTarget(
    playerPos: THREE.Vector3,
    colliders: readonly AABB[],
    speed: number,
    isRunning: boolean,
  ): void {
    // Subtle vertical walk/run bob (zero nausea)
    const bobAmp = isRunning ? 0.032 : speed > 0.25 ? 0.018 : 0.0;
    const bob = Math.sin(this.bobTimer) * bobAmp;

    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);
    const fwdX = -Math.sin(this.yaw) * Math.cos(this.pitch);
    const fwdY = Math.sin(this.pitch);
    const fwdZ = -Math.cos(this.yaw) * Math.cos(this.pitch);

    const shoulderX = playerPos.x + rightX * this.rightOffset;
    const shoulderY = playerPos.y + this.pivotHeight + bob;
    const shoulderZ = playerPos.z + rightZ * this.rightOffset;

    // Desired camera behind shoulder along -forward
    const dirX = -fwdX;
    const dirY = -fwdY;
    const dirZ = -fwdZ;

    // Wall-clip pull-in raycast
    const hit = raycastAABBs(
      shoulderX,
      shoulderY,
      shoulderZ,
      dirX,
      dirY,
      dirZ,
      this.currentBoom,
      colliders,
    );
    const safeDist = hit !== null ? Math.max(0.28, hit - 0.18) : this.currentBoom;

    this.desiredPos.set(
      shoulderX + dirX * safeDist,
      Math.max(playerPos.y + 0.45, shoulderY + dirY * safeDist),
      shoulderZ + dirZ * safeDist,
    );

    this.lookTarget.set(
      shoulderX + fwdX * 8,
      shoulderY + fwdY * 8,
      shoulderZ + fwdZ * 8,
    );
  }

  update(
    dt: number,
    playerPos: THREE.Vector3,
    colliders: readonly AABB[],
    speed: number,
    isRunning: boolean,
    psychLevel = 0,
    elapsed = 0,
  ): void {
    // FOV shift when running + subtle Act IV breathing
    const breath = psychLevel >= 3 ? Math.sin(elapsed * 0.9) * 0.65 : 0;
    this.targetFov = (isRunning ? 64 : 60) + breath;
    this.currentFov += (this.targetFov - this.currentFov) * Math.min(1, dt * 8);
    if (Math.abs(this.camera.fov - this.currentFov) > 0.02) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    if (this.overrideActive) {
      this.camera.position.copy(this.overridePos);
      this.camera.lookAt(this.overrideLook);
      return;
    }

    this.currentBoom += (this.targetBoom - this.currentBoom) * Math.min(1, dt * 6);
    if (speed > 0.25) {
      this.bobTimer += dt * (isRunning ? 12 : 7.5);
    }

    this.computePlayerTarget(playerPos, colliders, speed, isRunning);

    if (!this.initialized) {
      this.smoothedPos.copy(this.desiredPos);
      this.smoothedLook.copy(this.lookTarget);
      this.initialized = true;
    } else {
      const followAlpha = Math.min(1, dt * 16);
      this.smoothedPos.lerp(this.desiredPos, followAlpha);
      this.smoothedLook.lerp(this.lookTarget, Math.min(1, dt * 20));
    }

    let finalPosX = this.smoothedPos.x;
    let finalPosY = this.smoothedPos.y;
    let finalPosZ = this.smoothedPos.z;
    let finalLookX = this.smoothedLook.x;
    let finalLookY = this.smoothedLook.y;
    let finalLookZ = this.smoothedLook.z;

    if (this.easeProgress < 1) {
      this.easeProgress = Math.min(1, this.easeProgress + dt / this.easeDuration);
      // Smoothstep
      const t = this.easeProgress * this.easeProgress * (3 - 2 * this.easeProgress);
      finalPosX = THREE.MathUtils.lerp(this.easeFromPos.x, finalPosX, t);
      finalPosY = THREE.MathUtils.lerp(this.easeFromPos.y, finalPosY, t);
      finalPosZ = THREE.MathUtils.lerp(this.easeFromPos.z, finalPosZ, t);
      finalLookX = THREE.MathUtils.lerp(this.easeFromLook.x, finalLookX, t);
      finalLookY = THREE.MathUtils.lerp(this.easeFromLook.y, finalLookY, t);
      finalLookZ = THREE.MathUtils.lerp(this.easeFromLook.z, finalLookZ, t);
    }

    if (this.shakeIntensity > 0.0001) {
      finalPosX += (Math.random() - 0.5) * this.shakeIntensity;
      finalPosY += (Math.random() - 0.5) * this.shakeIntensity;
    }

    this.camera.position.set(finalPosX, finalPosY, finalPosZ);
    this.camera.lookAt(finalLookX, finalLookY, finalLookZ);
  }
}
