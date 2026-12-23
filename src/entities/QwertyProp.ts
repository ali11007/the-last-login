import * as THREE from 'three';
import { createTankTagTexture } from '../utils/canvasTextures';
import { createFloorPool, createGlowSprite } from '../graphics/VisualEffects';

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
 * procedural figure-eight swim loop, tail-fin sine wobble, rising bubbles,
 * glossy reflective glass, and animated water-surface caustic shimmer.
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
  private bubbles: Array<{ mesh: THREE.Mesh; speed: number; baseX: number; baseZ: number; phase: number }> = [];
  private surfaceMat: THREE.MeshBasicMaterial | null = null;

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

    // Translucent aqua water volume with glossy reflective outer glass sheen
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x2ec2b8,
      emissive: 0x165e5d,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.22,
      roughness: 0.08,
      metalness: 0.18,
      depthWrite: false,
    });
    const water = new THREE.Mesh(new THREE.BoxGeometry(0.67, 0.33, 0.33), waterMat);
    water.position.y = tankBaseY + 0.22;
    this.proceduralTank.add(water);

    // Subtle crisp glass rim panes catching IBL specular highlights
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x9bf0ec,
      transparent: true,
      opacity: 0.09,
      roughness: 0.05,
      metalness: 0.35,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.36), glassMat);
    frontGlass.position.set(0, tankBaseY + 0.215, 0.178);
    const backGlass = frontGlass.clone();
    backGlass.position.z = -0.178;
    this.proceduralTank.add(frontGlass, backGlass);

    // Animated water surface shimmer plane
    this.surfaceMat = new THREE.MeshBasicMaterial({
      color: 0x76fff6,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const surface = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.31), this.surfaceMat);
    surface.rotation.x = -Math.PI / 2;
    surface.position.y = tankBaseY + 0.382;
    this.proceduralTank.add(surface);

    // Top hood soft aqua glow halo
    const hoodHalo = createGlowSprite(0x52f2e8, 0.92, 0.24);
    hoodHalo.position.set(0, tankBaseY + 0.38, 0.16);
    this.proceduralTank.add(hoodHalo);

    // Subtle rising micro-bubbles
    const bubbleGeo = new THREE.SphereGeometry(0.006, 6, 5);
    const bubbleMat = new THREE.MeshBasicMaterial({
      color: 0xbafef9,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (let i = 0; i < 10; i++) {
      const b = new THREE.Mesh(bubbleGeo, bubbleMat);
      const bx = -0.24 + (i % 5) * 0.03 + (i > 4 ? 0.36 : 0);
      const bz = -0.05 + ((i * 3) % 4) * 0.03;
      b.position.set(bx, tankBaseY + 0.08 + (i / 10) * 0.28, bz);
      const sc = 0.7 + (i % 3) * 0.45;
      b.scale.setScalar(sc);
      this.proceduralTank.add(b);
      this.bubbles.push({
        mesh: b,
        speed: 0.09 + (i % 4) * 0.032,
        baseX: bx,
        baseZ: bz,
        phase: i * 0.9,
      });
    }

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

    // Soft aqua glow pool (non-shadow PointLight) + floor aqua spill decal
    if ((opts.lightIntensity ?? 1.2) > 0) {
      this.waterGlowLight = new THREE.PointLight(
        0x3ad0c6,
        this.baseLightIntensity * 1.15,
        opts.lightDistance ?? 4.6,
        2,
      );
      this.waterGlowLight.position.set(0, tankBaseY + 0.34, 0.18);
      this.waterGlowLight.castShadow = false;
      this.group.add(this.waterGlowLight);

      const floorPool = createFloorPool(0x3ad0c6, 1.05, 0.85, 0.17);
      floorPool.position.set(0, 0.014, 0.18);
      this.group.add(floorPool);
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
    // Animate rising bubbles & gentle surface shimmer even while staring
    const bMin = this.tankBaseY + 0.07;
    const bMax = this.tankBaseY + 0.375;
    for (const b of this.bubbles) {
      b.mesh.position.y += b.speed * dt;
      if (b.mesh.position.y > bMax) b.mesh.position.y = bMin;
      b.mesh.position.x = b.baseX + Math.sin(this.swimTime * 3.2 + b.phase) * 0.012;
      b.mesh.position.z = b.baseZ + Math.cos(this.swimTime * 2.6 + b.phase) * 0.008;
    }
    if (this.surfaceMat) {
      this.surfaceMat.opacity = 0.2 + Math.sin(this.swimTime * 2.8) * 0.06;
    }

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
      this.waterGlowLight.intensity = this.baseLightIntensity * (1.1 + Math.sin(this.swimTime * 1.9) * 0.07);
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
