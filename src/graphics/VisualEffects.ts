import * as THREE from 'three';
import {
  createBlindProjectionTexture,
  createLightConeAlphaTexture,
  createMistTexture,
  createRippleRingTexture,
} from '../utils/canvasTextures';

/* ==================== SHARED CACHED VFX TEXTURES ==================== */
// Marked userData.shared = true so AssetLoader.disposeObject3D preserves them across scenes.
// Eliminates duplicate 256x256 texture uploads & minimizes WebGL texture binding changes.

let sharedRadialTex: THREE.CanvasTexture | null = null;
let sharedMistTex: THREE.CanvasTexture | null = null;
let sharedBlindTex: THREE.CanvasTexture | null = null;
let sharedRippleTex: THREE.CanvasTexture | null = null;

function markShared<T extends THREE.Texture>(tex: T): T {
  tex.userData['shared'] = true;
  return tex;
}

function getSharedRadialTex(): THREE.CanvasTexture {
  if (!sharedRadialTex) sharedRadialTex = markShared(createLightConeAlphaTexture());
  return sharedRadialTex;
}

function getSharedMistTex(): THREE.CanvasTexture {
  if (!sharedMistTex) sharedMistTex = markShared(createMistTexture());
  return sharedMistTex;
}

function getSharedBlindTex(): THREE.CanvasTexture {
  if (!sharedBlindTex) sharedBlindTex = markShared(createBlindProjectionTexture());
  return sharedBlindTex;
}

function getSharedRippleTex(): THREE.CanvasTexture {
  if (!sharedRippleTex) sharedRippleTex = markShared(createRippleRingTexture());
  return sharedRippleTex;
}

export function disposeSharedVFXTextures(): void {
  sharedRadialTex?.dispose();
  sharedMistTex?.dispose();
  sharedBlindTex?.dispose();
  sharedRippleTex?.dispose();
  sharedRadialTex = null;
  sharedMistTex = null;
  sharedBlindTex = null;
  sharedRippleTex = null;
}

/* ==================== PROCEDURAL PMREM ENVIRONMENT (IBL) ==================== */

export interface EnvMoodConfig {
  skyColor: number;
  groundColor: number;
  ceilingColor: number;
  accentA: { color: number; pos: [number, number, number]; scale: [number, number, number]; intensity?: number };
  accentB?: { color: number; pos: [number, number, number]; scale: [number, number, number]; intensity?: number };
  accentC?: { color: number; pos: [number, number, number]; scale: [number, number, number]; intensity?: number };
}

/**
 * Generates a lightweight scene-tuned PMREM environment texture in memory
 * with zero network fetches. Gives wet asphalt, steel server racks, glass,
 * car bodies, and Elliot's hoodie realistic specular rim reflections.
 */
export function createMoodEnvironment(
  renderer: THREE.WebGLRenderer,
  config: EnvMoodConfig,
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(config.skyColor);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshBasicMaterial({ color: config.groundColor }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -4;
  envScene.add(floor);

  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshBasicMaterial({ color: config.ceilingColor }),
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = 6;
  envScene.add(ceil);

  const addPanel = (
    p: { color: number; pos: [number, number, number]; scale: [number, number, number]; intensity?: number },
  ): void => {
    const col = new THREE.Color(p.color).multiplyScalar(p.intensity ?? 2.2);
    const mat = new THREE.MeshBasicMaterial({ color: col });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...p.scale), mat);
    mesh.position.set(...p.pos);
    envScene.add(mesh);
  };

  addPanel(config.accentA);
  if (config.accentB) addPanel(config.accentB);
  if (config.accentC) addPanel(config.accentC);

  const rt = pmrem.fromScene(envScene, 0.04);

  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      const mat = obj.material;
      if (mat instanceof THREE.Material) mat.dispose();
    }
  });
  pmrem.dispose();
  return rt.texture;
}

/* ==================== GLOW SPRITES & LIGHT POOLS ==================== */

export function createGlowSprite(
  color: number,
  size: number,
  opacity = 0.55,
): THREE.Sprite {
  const mat = new THREE.SpriteMaterial({
    map: getSharedRadialTex(),
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(size, size, 1);
  return sprite;
}

export function createFloorPool(
  color: number,
  radiusX: number,
  radiusZ: number,
  opacity = 0.24,
): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2),
    new THREE.MeshBasicMaterial({
      map: getSharedRadialTex(),
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

export function createBlindLightDecal(
  width: number,
  height: number,
  color = 0x6f9ed4,
  opacity = 0.28,
): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({
      map: getSharedBlindTex(),
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

/* ==================== VOLUMETRIC LIGHT CONES & SHAFTS ==================== */

export interface VolumetricConeOptions {
  color: number;
  height: number;
  topRadius: number;
  bottomRadius: number;
  opacity?: number;
  softness?: number;
}

/**
 * Lightweight additive volumetric haze cone.
 * Uses FrontSide + 12 radial segments to minimize overdraw while preserving soft Fresnel edges.
 */
export function createVolumetricCone(opts: VolumetricConeOptions): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(
    opts.topRadius,
    opts.bottomRadius,
    opts.height,
    12,
    1,
    true,
  );
  geo.translate(0, -opts.height / 2, 0);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(opts.color) },
      uOpacity: { value: opts.opacity ?? 0.14 },
      uTime: { value: 0 },
      uSoftness: { value: opts.softness ?? 1.8 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying float vEdge;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vec3 nView = normalize(normalMatrix * normal);
        vec3 vDir = normalize(-mvPos.xyz);
        vEdge = abs(dot(nView, vDir));
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      uniform float uSoftness;
      varying vec2 vUv;
      varying float vEdge;

      void main() {
        float edgeFade = pow(vEdge, uSoftness);
        float heightFade = smoothstep(0.0, 0.45, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
        float haze = 0.9 + 0.1 * sin(vUv.y * 8.0 - uTime * 0.45);
        gl_FragColor = vec4(uColor, edgeFade * heightFade * haze * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.AdditiveBlending,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 3;
  mesh.userData['fxOptional'] = true;
  return mesh;
}

/**
 * Soft additive angled light shaft quad (moonlight through apartment blinds).
 */
export function createVolumetricShaft(
  width: number,
  length: number,
  color: number,
  opacity = 0.11,
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width, length);
  geo.translate(0, -length / 2, 0);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float sideFade = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
        float lenFade = smoothstep(0.0, 0.55, vUv.y) * smoothstep(1.0, 0.9, vUv.y);
        float slats = 0.74 + 0.26 * sin(vUv.x * 36.0);
        float drift = 0.9 + 0.1 * sin(vUv.y * 8.0 - uTime * 0.4);
        gl_FragColor = vec4(uColor, sideFade * lenFade * slats * drift * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 3;
  mesh.userData['fxOptional'] = true;
  return mesh;
}

/* ==================== ATMOSPHERIC PARTICLE SYSTEMS ==================== */

export interface ParticleSystemHandle {
  object: THREE.Object3D;
  update: (dt: number, elapsed: number) => void;
  setColor?: (hex: number) => void;
}

function seededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Drifting illuminated dust / digital motes animated 100% on the GPU.
 */
export function createDustMotes(opts: {
  count: number;
  bounds: [number, number, number];
  center: [number, number, number];
  color: number;
  size?: number;
  opacity?: number;
  seed?: number;
  riseSpeed?: number;
}): ParticleSystemHandle {
  const rng = seededRng(opts.seed ?? 4201);
  const positions = new Float32Array(opts.count * 3);
  const phases = new Float32Array(opts.count);
  const sizes = new Float32Array(opts.count);

  const [bx, by, bz] = opts.bounds;
  const [cx, cy, cz] = opts.center;

  for (let i = 0; i < opts.count; i++) {
    positions[i * 3] = cx + (rng() - 0.5) * bx;
    positions[i * 3 + 1] = cy + (rng() - 0.5) * by;
    positions[i * 3 + 2] = cz + (rng() - 0.5) * bz;
    phases[i] = rng() * Math.PI * 2;
    sizes[i] = 0.65 + rng() * 0.9;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(opts.color) },
      uSize: { value: opts.size ?? 16.0 },
      uOpacity: { value: opts.opacity ?? 0.35 },
      uRise: { value: opts.riseSpeed ?? 0.04 },
      uMinY: { value: cy - by * 0.5 },
      uHeight: { value: by },
    },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      attribute float aSize;
      uniform float uTime;
      uniform float uSize;
      uniform float uRise;
      uniform float uMinY;
      uniform float uHeight;
      varying float vTwinkle;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.32 + aPhase) * 0.14;
        p.z += cos(uTime * 0.27 + aPhase * 1.3) * 0.14;
        float relY = mod((p.y - uMinY) + uTime * uRise, uHeight);
        p.y = uMinY + relY;
        float edgeY = smoothstep(0.0, 0.15, relY / uHeight) * smoothstep(1.0, 0.85, relY / uHeight);
        vTwinkle = (0.55 + 0.45 * sin(uTime * 0.9 + aPhase * 2.1)) * edgeY;

        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp((uSize * aSize) / max(1.0, -mvPos.z), 1.0, 10.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vTwinkle;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float dist = dot(d, d);
        if (dist > 0.25) discard;
        float soft = (1.0 - dist * 4.0);
        gl_FragColor = vec4(uColor, soft * soft * vTwinkle * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.userData['fxOptional'] = true;

  return {
    object: points,
    update: (_dt, elapsed) => {
      mat.uniforms['uTime'].value = elapsed;
    },
    setColor: (hex) => {
      mat.uniforms['uColor'].value.setHex(hex);
    },
  };
}

/**
 * 100% GPU-animated night drizzle streaks (zero per-frame JS vertex updates or buffer uploads).
 */
export function createRainSystem(opts: {
  count: number;
  bounds: [number, number, number];
  center: [number, number, number];
  color?: number;
  opacity?: number;
}): ParticleSystemHandle {
  const rng = seededRng(7711);
  const pos = new Float32Array(opts.count * 2 * 3);
  const speedAttr = new Float32Array(opts.count * 2);
  const endAttr = new Float32Array(opts.count * 2);
  const [bx, by, bz] = opts.bounds;
  const [cx, cy, cz] = opts.center;

  for (let i = 0; i < opts.count; i++) {
    const x = cx + (rng() - 0.5) * bx;
    const y = rng() * by;
    const z = cz + (rng() - 0.5) * bz;
    const sp = 10.5 + rng() * 4.5;
    const i6 = i * 6;
    const i2 = i * 2;
    pos[i6] = x;
    pos[i6 + 1] = y;
    pos[i6 + 2] = z;
    pos[i6 + 3] = x;
    pos[i6 + 4] = y;
    pos[i6 + 5] = z;
    speedAttr[i2] = sp;
    speedAttr[i2 + 1] = sp;
    endAttr[i2] = 0.0;
    endAttr[i2 + 1] = 1.0;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speedAttr, 1));
  geo.setAttribute('aEnd', new THREE.BufferAttribute(endAttr, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(opts.color ?? 0x8fb0cf) },
      uOpacity: { value: opts.opacity ?? 0.22 },
      uMinY: { value: cy - by * 0.5 },
      uHeight: { value: by },
    },
    vertexShader: /* glsl */ `
      attribute float aSpeed;
      attribute float aEnd;
      uniform float uTime;
      uniform float uMinY;
      uniform float uHeight;
      void main() {
        vec3 p = position;
        float relY = mod(p.y - uTime * aSpeed, uHeight);
        float y = uMinY + relY + aEnd * 0.48;
        float x = p.x + aEnd * 0.05;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(x, y, p.z, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      void main() {
        gl_FragColor = vec4(uColor, uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const lines = new THREE.LineSegments(geo, mat);
  lines.frustumCulled = false;

  return {
    object: lines,
    update: (_dt, elapsed) => {
      mat.uniforms['uTime'].value = elapsed;
    },
  };
}

/**
 * Subtle expanding rain ripple rings on wet street puddles (uses shared cached texture).
 */
export function createPuddleRipples(
  positions: Array<[number, number]>,
  y = 0.012,
  color = 0x9ec0de,
): ParticleSystemHandle {
  const group = new THREE.Group();
  const tex = getSharedRippleTex();
  const rings: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number; speed: number }> = [];

  positions.forEach(([x, z], idx) => {
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      color,
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    group.add(mesh);
    rings.push({
      mesh,
      mat,
      phase: (idx * 0.37) % 1,
      speed: 0.55 + (idx % 3) * 0.12,
    });
  });

  group.userData['fxOptional'] = true;

  return {
    object: group,
    update: (dt) => {
      for (const r of rings) {
        r.phase = (r.phase + dt * r.speed) % 1;
        const scale = 0.2 + r.phase * 1.55;
        r.mesh.scale.set(scale, scale, 1);
        r.mat.opacity = Math.sin(r.phase * Math.PI) * 0.22 * (1 - r.phase * 0.5);
      }
    },
  };
}

/**
 * Soft drifting low mist wisps (uses shared cached texture).
 */
export function createMistWisps(opts: {
  positions: Array<[number, number, number]>;
  color: number;
  size: number;
  opacity?: number;
  driftSpeed?: number;
}): ParticleSystemHandle {
  const group = new THREE.Group();
  const tex = getSharedMistTex();
  const cards: Array<{ sprite: THREE.Sprite; baseX: number; baseY: number; phase: number }> = [];

  opts.positions.forEach(([x, y, z], idx) => {
    const mat = new THREE.SpriteMaterial({
      map: tex,
      color: opts.color,
      transparent: true,
      opacity: opts.opacity ?? 0.2,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(x, y, z);
    sprite.scale.set(opts.size * (0.85 + (idx % 3) * 0.18), opts.size * 0.62, 1);
    group.add(sprite);
    cards.push({ sprite, baseX: x, baseY: y, phase: idx * 1.7 });
  });

  group.userData['fxOptional'] = true;
  const drift = opts.driftSpeed ?? 0.25;

  return {
    object: group,
    update: (_dt, elapsed) => {
      for (const c of cards) {
        c.sprite.position.x = c.baseX + Math.sin(elapsed * drift + c.phase) * 0.45;
        c.sprite.position.y = c.baseY + Math.cos(elapsed * drift * 0.8 + c.phase) * 0.12;
      }
    },
    setColor: (hex) => {
      for (const c of cards) {
        c.sprite.material.color.setHex(hex);
      }
    },
  };
}

/* ==================== ADAPTIVE PERFORMANCE RENDERER ==================== */

export type QualityTier = 0 | 1 | 2;

/**
 * Zero-overhead direct renderer with an automatic frame-time adaptive quality algorithm.
 * Replaces multi-pass EffectComposer/UnrealBloomPass (the main lag source on integrated GPUs)
 * with direct ACES-tonemapped rendering + dynamic resolution scaling + optional FX shedding.
 */
export class AdaptiveRenderer {
  private renderer: THREE.WebGLRenderer;
  private tier: QualityTier = 2;
  private avgFrameMs = 16.6;
  private slowAccum = 0;
  private fastAccum = 0;
  private warmupSec = 1.6;
  private lastScene: THREE.Scene | null = null;
  private baseDpr = 1;
  private currentWidth = 1;
  private currentHeight = 1;

  constructor(renderer: THREE.WebGLRenderer, width: number, height: number) {
    this.renderer = renderer;
    this.currentWidth = width;
    this.currentHeight = height;
    this.baseDpr = Math.min(window.devicePixelRatio || 1, 1.25);
    this.applyTier(2);
  }

  get qualityTier(): QualityTier {
    return this.tier;
  }

  resize(width: number, height: number): void {
    this.currentWidth = width;
    this.currentHeight = height;
    this.baseDpr = Math.min(window.devicePixelRatio || 1, 1.25);
    this.applyPixelRatio();
    this.renderer.setSize(width, height, false);
  }

  onSceneMounted(scene: THREE.Scene): void {
    this.lastScene = scene;
    this.applyOptionalFXVisibility(scene);
    this.warmupSec = 1.2;
    this.slowAccum = 0;
    this.fastAccum = 0;
  }

  private getTargetPixelRatio(): number {
    if (this.tier === 2) return this.baseDpr;
    if (this.tier === 1) return Math.min(this.baseDpr, 1.0);
    return Math.min(this.baseDpr, 0.78);
  }

  private applyPixelRatio(): void {
    this.renderer.setPixelRatio(this.getTargetPixelRatio());
    this.renderer.setSize(this.currentWidth, this.currentHeight, false);
  }

  private applyOptionalFXVisibility(scene: THREE.Scene | null): void {
    if (!scene) return;
    const showOptionalFX = this.tier >= 1;
    scene.traverse((obj) => {
      if (obj.userData['fxOptional']) {
        obj.visible = showOptionalFX;
      }
    });
  }

  private applyTier(next: QualityTier): void {
    this.tier = next;
    this.applyPixelRatio();
    this.applyOptionalFXVisibility(this.lastScene);
  }

  /**
   * Monitors raw frame time (pre-clamped) using EMA + hysteresis to adapt resolution
   * and optional volumetric/mist FX cleanly without flickering between tiers.
   */
  render(rawFrameMs: number, scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    this.lastScene = scene;

    // Ignore tab-switch spikes (> 250ms) and initial scene-compile frames
    if (this.warmupSec > 0) {
      this.warmupSec -= Math.min(rawFrameMs, 100) / 1000;
    } else if (rawFrameMs > 0 && rawFrameMs < 250) {
      this.avgFrameMs = this.avgFrameMs * 0.9 + rawFrameMs * 0.1;
      const dtSec = rawFrameMs / 1000;

      if (this.avgFrameMs > 28 && this.tier > 0) {
        this.slowAccum += dtSec;
        this.fastAccum = 0;
        if (this.slowAccum > 1.35) {
          this.slowAccum = 0;
          this.applyTier((this.tier - 1) as QualityTier);
        }
      } else if (this.avgFrameMs < 13.5 && this.tier < 2) {
        this.fastAccum += dtSec;
        this.slowAccum = 0;
        if (this.fastAccum > 4.5) {
          this.fastAccum = 0;
          this.applyTier((this.tier + 1) as QualityTier);
        }
      } else {
        this.slowAccum = Math.max(0, this.slowAccum - dtSec * 0.5);
        this.fastAccum = Math.max(0, this.fastAccum - dtSec * 0.5);
      }
    }

    this.renderer.render(scene, camera);
  }

  dispose(): void {
    this.lastScene = null;
  }
}
