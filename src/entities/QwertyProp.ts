import * as THREE from 'three';
import { createTankTagTexture } from '../utils/canvasTextures';

export interface QwertyPropOptions {
  withStand?: boolean;
  standHeight?: number;
  withTag?: boolean;
  lightIntensity?: number;
  lightDistance?: number;
}

/**
 * Reusable Qwerty Aquarium hero prop (Acts I, III echo, IV echo).
 * Built with clean low-poly retro-realistic proportions and zero animation-clip overhead:
 * procedural figure-eight swim loop + tail-fin sine wobble.
 */
export class QwertyProp {
  readonly group = new THREE.Group();
  private fishGroup = new THREE.Group();
  private tailPivot = new THREE.Group();
  private proceduralTank = new THREE.Group();
  private gltfTank: THREE.Group | null = null;
  private tankBaseY = 0;
  private swimTime = 0;
  private stareTimer = 0;
  private baseFishY = 0.24;
  private waterGlowLight: THREE.PointLight | null = null;
  private baseLightIntensity: number;

  constructor(opts: QwertyPropOptions = {}) {
    this.group.name = 'prop_aquarium';
    const standH = opts.withStand ? (opts.standHeight ?? 0.78) : 0;
    this.baseLightIntensity = opts.lightIntensity ?? 1.2;

    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x181c22,
      roughness: 0.55,
      metalness: 0.65,
    });

    // Optional minimalist wooden/metal stand
    if (opts.withStand) {
      const standTop = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.04, 0.42), frameMat);
      standTop.position.y = standH - 0.02;
      standTop.castShadow = true;
      standTop.receiveShadow = true;
      this.group.add(standTop);

      const legGeo = new THREE.BoxGeometry(0.04, standH - 0.04, 0.04);
      const legOffsets: Array<[number, number]> = [
        [-0.34, -0.17],
        [0.34, -0.17],
        [-0.34, 0.17],
        [0.34, 0.17],
      ];
      for (const [lx, lz] of legOffsets) {
        const leg = new THREE.Mesh(legGeo, frameMat);
        leg.position.set(lx, (standH - 0.04) / 2, lz);
        leg.castShadow = true;
        this.group.add(leg);
      }

      const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.025, 0.34), frameMat);
      shelf.position.y = 0.22;
      this.group.add(shelf);
    }

    // Tank base & dark gravel (wrapped so an optional prop_aquarium GLB can replace it)
    const tankBaseY = standH;
    this.tankBaseY = tankBaseY;
    this.group.add(this.proceduralTank);

    const baseRim = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.03, 0.38), frameMat);
    baseRim.position.y = tankBaseY + 0.015;
    this.proceduralTank.add(baseRim);

    const gravelMat = new THREE.MeshStandardMaterial({ color: 0x262d30, roughness: 0.95 });
    const gravel = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.04, 0.32), gravelMat);
    gravel.position.y = tankBaseY + 0.045;
    this.proceduralTank.add(gravel);

    // Top light hood
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.045, 0.38), frameMat);
    hood.position.y = tankBaseY + 0.42;
    this.proceduralTank.add(hood);

    const lightStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.012, 0.08),
      new THREE.MeshBasicMaterial({ color: 0x62f2ea }),
    );
    lightStrip.position.y = tankBaseY + 0.395;
    this.proceduralTank.add(lightStrip);

    // Translucent aqua water volume
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x2ec2b8,
      emissive: 0x165e5d,
      emissiveIntensity: 0.85,
      transparent: true,
      opacity: 0.24,
      roughness: 0.15,
      depthWrite: false,
    });
    const water = new THREE.Mesh(new THREE.BoxGeometry(0.67, 0.33, 0.33), waterMat);
    water.position.y = tankBaseY + 0.22;
    this.proceduralTank.add(water);

    // Corner frame pillars
    const postGeo = new THREE.BoxGeometry(0.02, 0.4, 0.02);
    const posts: Array<[number, number]> = [
      [-0.35, -0.18],
      [0.35, -0.18],
      [-0.35, 0.18],
      [0.35, 0.18],
    ];
    for (const [px, pz] of posts) {
      const post = new THREE.Mesh(postGeo, frameMat);
      post.position.set(px, tankBaseY + 0.21, pz);
      this.proceduralTank.add(post);
    }

    // Two minimal aquatic plants
    const plantMat = new THREE.MeshStandardMaterial({
      color: 0x1f5a44,
      roughness: 0.8,
      emissive: 0x0b251c,
      emissiveIntensity: 0.35,
    });
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.18 + (i % 2) * 0.06, 0.008), plantMat);
      blade.position.set(-0.22 + i * 0.032, tankBaseY + 0.14, -0.08 + (i % 2) * 0.04);
      blade.rotation.z = (i - 1.5) * 0.12;
      this.proceduralTank.add(blade);
    }
    for (let i = 0; i < 3; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.14 + (i % 2) * 0.05, 0.008), plantMat);
      blade.position.set(0.2 + i * 0.028, tankBaseY + 0.12, -0.07);
      blade.rotation.z = (i - 1) * -0.14;
      this.proceduralTank.add(blade);
    }

    // Qwerty (vibrant orange-red low-poly betta/goldfish)
    this.baseFishY = tankBaseY + 0.24;
    this.fishGroup.position.set(0, this.baseFishY, 0.02);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xe66530,
      emissive: 0x6b260c,
      emissiveIntensity: 0.55,
      roughness: 0.38,
    });
    const finMat = new THREE.MeshStandardMaterial({
      color: 0xf2934c,
      emissive: 0x5c2c10,
      emissiveIntensity: 0.45,
      roughness: 0.5,
      side: THREE.DoubleSide,
    });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), bodyMat);
    body.scale.set(1.55, 0.82, 0.58);
    this.fishGroup.add(body);

    // Subtle dark eyes
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0b0d10 });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 4), eyeMat);
    eyeL.position.set(0.035, 0.008, 0.015);
    const eyeR = eyeL.clone();
    eyeR.position.z = -0.015;
    this.fishGroup.add(eyeL, eyeR);

    // Dorsal fin
    const dorsal = new THREE.Mesh(new THREE.PlaneGeometry(0.045, 0.024), finMat);
    dorsal.position.set(-0.005, 0.03, 0);
    dorsal.rotation.z = 0.2;
    this.fishGroup.add(dorsal);

    // Tail fin pivot
    this.tailPivot.position.set(-0.048, 0, 0);
    const tail = new THREE.Mesh(new THREE.PlaneGeometry(0.055, 0.045), finMat);
    tail.position.set(-0.028, 0, 0);
    this.tailPivot.add(tail);
    this.fishGroup.add(this.tailPivot);

    this.group.add(this.fishGroup);

    // Optional taped tank tag ("TANK-ID: 0419")
    if (opts.withTag) {
      const tagTex = createTankTagTexture();
      const tag = new THREE.Mesh(
        new THREE.PlaneGeometry(0.19, 0.095),
        new THREE.MeshBasicMaterial({ map: tagTex }),
      );
      tag.position.set(0.21, tankBaseY + 0.085, 0.196);
      this.group.add(tag);
    }

    // Soft aqua glow pool (non-shadow PointLight)
    if ((opts.lightIntensity ?? 1.2) > 0) {
      this.waterGlowLight = new THREE.PointLight(
        0x3ad0c6,
        this.baseLightIntensity,
        opts.lightDistance ?? 4.2,
        2,
      );
      this.waterGlowLight.position.set(0, tankBaseY + 0.34, 0.15);
      this.waterGlowLight.castShadow = false;
      this.group.add(this.waterGlowLight);
    }
  }

  triggerStare(durationSec = 1.4): void {
    this.stareTimer = durationSec;
  }

  /**
   * Optional drop-in GLB tank replacement (keeps stand, optional tag, aqua light, and Qwerty swim).
   */
  attachGLTFTank(model: THREE.Group): void {
    if (this.gltfTank) {
      this.group.remove(this.gltfTank);
    }
    model.position.y = this.tankBaseY;
    this.gltfTank = model;
    this.group.add(model);
    this.proceduralTank.visible = false;
  }

  update(dt: number, cameraPos?: THREE.Vector3): void {
    if (this.stareTimer > 0) {
      this.stareTimer = Math.max(0, this.stareTimer - dt);
      if (cameraPos) {
        this.fishGroup.lookAt(cameraPos.x, this.fishGroup.position.y + (this.group.position.y || 0), cameraPos.z);
        this.fishGroup.rotateY(-Math.PI / 2);
      }
      this.tailPivot.rotation.y = Math.sin(this.swimTime * 2) * 0.12;
      if (this.waterGlowLight) {
        this.waterGlowLight.intensity = this.baseLightIntensity * 0.52;
      }
      return;
    }

    if (this.waterGlowLight) {
      this.waterGlowLight.intensity = this.baseLightIntensity;
    }

    this.swimTime += dt;
    const t = this.swimTime * 0.58;
    const nx = Math.sin(t) * 0.2;
    const nz = Math.sin(t * 2) * 0.065;
    const dx = Math.cos(t) * 0.2;
    const dz = Math.cos(t * 2) * 0.13;
    this.fishGroup.position.x = nx;
    this.fishGroup.position.z = nz;
    this.fishGroup.position.y = this.baseFishY + Math.sin(this.swimTime * 1.1) * 0.012;
    this.fishGroup.rotation.y = Math.atan2(-dz, dx);
    this.tailPivot.rotation.y = Math.sin(this.swimTime * 6.5) * 0.34;
  }
}
