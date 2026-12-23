import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  createBlindProjectionTexture,
  createLightConeAlphaTexture,
  createMistTexture,
  createRippleRingTexture,
} from '../utils/canvasTextures';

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
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(config.skyColor);

  // Room bounding gradient cards
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshBasicMaterial({ color: config.groundColor, side: THREE.DoubleSide }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -4;
  envScene.add(floor);

  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshBasicMaterial({ color: config.ceilingColor, side: THREE.DoubleSide }),
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = 6;
  envScene.add(ceil);

  const addPanel = (
    p: { color: number; pos: [number, number, number]; scale: [number, number, number]; intensity?: number },
  ): void => {
    const col = new THREE.Color(p.color).multiplyScalar(p.intensity ?? 2.2);
    const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...p.scale), mat);
    mesh.position.set(...p.pos);
    envScene.add(mesh);
  };

  addPanel(config.accentA);
  if (config.accentB) addPanel(config.accentB);
  if (config.accentC) addPanel(config.accentC);

  const rt = pmrem.fromScene(envScene, 0.035);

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
    map: createLightConeAlphaTexture(),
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
      map: createLightConeAlphaTexture(),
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
      map: createBlindProjectionTexture(),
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
 * Soft additive volumetric haze cone using view-angle Fresnel edge fade and height attenuation.
 */
export function createVolumetricCone(opts: VolumetricConeOptions): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(
    opts.topRadius,
    opts.bottomRadius,
    opts.height,
    24,
    1,
    true,
  );
  // Shift pivot to the apex/top of the cone for easy lamp mounting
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
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      uniform float uSoftness;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      void main() {
        vec3 V = normalize(vViewPos);
        float ndotv = abs(dot(normalize(vNormalView), V));
        float edgeFade = pow(ndotv, uSoftness);

        // Smooth fade out at both ends (strongest near upper-mid, gone at floor)
        float heightFade = smoothstep(0.0, 0.45, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
        // Subtle slow shimmer band
        float haze = 0.88 + 0.12 * sin(vUv.y * 10.0 - uTime * 0.45 + vUv.x * 6.2831);
        float alpha = edgeFade * heightFade * haze * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 3;
  return mesh;
}

/**
 * Soft additive angled light shaft quad (ideal for moonlight through apartment blinds).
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
        // Subtle slatted blind rays
        float slats = 0.72 + 0.28 * sin(vUv.x * 38.0 + sin(uTime * 0.2) * 0.15);
        float drift = 0.88 + 0.12 * sin(vUv.y * 8.0 - uTime * 0.4);
        float alpha = sideFade * lenFade * slats * drift * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 3;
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
 * Drifting illuminated dust / digital motes with gentle sinusoidal sway in GPU shader.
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
      uSize: { value: opts.size ?? 18.0 },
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
        gl_PointSize = clamp((uSize * aSize) / max(1.0, -mvPos.z), 1.0, 12.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vTwinkle;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float dist = length(d);
        if (dist > 0.5) discard;
        float soft = pow(1.0 - dist * 2.0, 1.8);
        gl_FragColor = vec4(uColor, soft * vTwinkle * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;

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
 * Crisp angled night drizzle streaks for Mercer Street (GPU-looped, zero GC).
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
  const speeds = new Float32Array(opts.count);
  const [bx, by, bz] = opts.bounds;
  const [cx, cy, cz] = opts.center;
  const streakLen = 0.52;
  const windX = 0.1;

  for (let i = 0; i < opts.count; i++) {
    const x = cx + (rng() - 0.5) * bx;
    const y = cy + (rng() - 0.5) * by;
    const z = cz + (rng() - 0.5) * bz;
    const idx = i * 6;
    pos[idx] = x;
    pos[idx + 1] = y;
    pos[idx + 2] = z;
    pos[idx + 3] = x + windX * streakLen;
    pos[idx + 4] = y + streakLen;
    pos[idx + 5] = z;
    speeds[i] = 10.5 + rng() * 5.0;
  }

  const geo = new THREE.BufferGeometry();
  const attr = new THREE.BufferAttribute(pos, 3);
  geo.setAttribute('position', attr);

  const mat = new THREE.LineBasicMaterial({
    color: opts.color ?? 0x7b9ab8,
    transparent: true,
    opacity: opts.opacity ?? 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const lines = new THREE.LineSegments(geo, mat);
  lines.frustumCulled = false;
  const minY = cy - by * 0.5;
  const maxY = cy + by * 0.5;

  return {
    object: lines,
    update: (dt) => {
      const arr = attr.array as Float32Array;
      for (let i = 0; i < opts.count; i++) {
        const idx = i * 6;
        const drop = speeds[i] * dt;
        let y0 = arr[idx + 1] - drop;
        let x0 = arr[idx] - windX * drop;
        if (y0 < minY) {
          y0 = maxY - (minY - y0) * 0.2;
          x0 = cx + (((i * 73.13 + y0 * 11.7) % 1) - 0.5) * bx;
        }
        arr[idx] = x0;
        arr[idx + 1] = y0;
        arr[idx + 3] = x0 + windX * streakLen;
        arr[idx + 4] = y0 + streakLen;
      }
      attr.needsUpdate = true;
    },
  };
}

/**
 * Subtle expanding rain ripple rings on wet street puddles.
 */
export function createPuddleRipples(
  positions: Array<[number, number]>,
  y = 0.012,
  color = 0x9ec0de,
): ParticleSystemHandle {
  const group = new THREE.Group();
  const tex = createRippleRingTexture();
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

  return {
    object: group,
    update: (dt) => {
      for (const r of rings) {
        r.phase = (r.phase + dt * r.speed) % 1;
        const scale = 0.2 + r.phase * 1.6;
        r.mesh.scale.set(scale, scale, 1);
        r.mat.opacity = Math.sin(r.phase * Math.PI) * 0.22 * (1 - r.phase * 0.5);
      }
    },
  };
}

/**
 * Soft drifting low mist wisps (great for street alley vents & server room far wall).
 */
export function createMistWisps(opts: {
  positions: Array<[number, number, number]>;
  color: number;
  size: number;
  opacity?: number;
  driftSpeed?: number;
}): ParticleSystemHandle {
  const group = new THREE.Group();
  const tex = createMistTexture();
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

/* ==================== LIGHTWEIGHT CINEMATIC POST-PROCESSING ==================== */

const CinematicShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrain: { value: 0.022 },
    uVignette: { value: 0.36 },
    uChromatic: { value: 0.0007 },
    uTint: { value: new THREE.Color(0xffffff) },
    uTintAmount: { value: 0.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uGrain;
    uniform float uVignette;
    uniform float uChromatic;
    uniform vec3 uTint;
    uniform float uTintAmount;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float dist = length(centered);

      // Subtle edge chromatic aberration (scales up during psych moments)
      float ca = uChromatic * (0.4 + dist * 2.2);
      vec2 dir = centered * ca;
      float r = texture2D(tDiffuse, vUv + dir).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - dir).b;
      vec3 col = vec3(r, g, b);

      // Soft cinematic shadow/edge vignette
      float vig = smoothstep(0.92, 0.25, dist);
      col *= mix(1.0 - uVignette, 1.0, vig);

      // Subtle monochrome film grain (<= 0.03)
      float n = rand(vUv * 512.0 + vec2(fract(uTime * 1.7), fract(uTime * 0.9))) - 0.5;
      col += n * uGrain;

      // Subtle psych tint wash
      col = mix(col, col * uTint * 1.15, uTintAmount * (1.0 - vig * 0.55));

      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `,
};

export class PostProcessPipeline {
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;
  private cinematicPass: ShaderPass;
  private outputPass: OutputPass;
  private renderer: THREE.WebGLRenderer;
  private enabled = true;
  private baseChromatic = 0.00055;
  private pulseAmount = 0;
  private pulseTint = new THREE.Color(0xffffff);

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    width: number,
    height: number,
  ) {
    this.renderer = renderer;
    this.composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);

    // Quarter-res bloom pass keeps integrated GPUs fast while giving LEDs/lamps soft halation
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2))),
      0.32,
      0.42,
      0.78,
    );

    this.cinematicPass = new ShaderPass(CinematicShader);
    this.outputPass = new OutputPass();

    this.composer.addPass(renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.cinematicPass);
    this.composer.addPass(this.outputPass);
  }

  setBloom(strength: number, threshold = 0.78, radius = 0.42): void {
    this.bloomPass.strength = strength;
    this.bloomPass.threshold = threshold;
    this.bloomPass.radius = radius;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  triggerPsychPulse(intensity: number, color?: 'default' | 'crimson' | 'cyan'): void {
    this.pulseAmount = Math.min(1, intensity);
    if (color === 'crimson') this.pulseTint.setHex(0xd94545);
    else if (color === 'cyan') this.pulseTint.setHex(0x46d8d2);
    else this.pulseTint.setHex(0xffffff);
  }

  resize(width: number, height: number): void {
    this.composer.setSize(width, height);
    this.bloomPass.resolution.set(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2)));
  }

  render(dt: number, elapsed: number, psychLevel: number, scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    if (!this.enabled) {
      this.renderer.render(scene, camera);
      return;
    }

    if (this.pulseAmount > 0.001) {
      this.pulseAmount = Math.max(0, this.pulseAmount - dt * 1.45);
    }

    const u = this.cinematicPass.uniforms;
    u['uTime'].value = elapsed;
    u['uChromatic'].value = this.baseChromatic + psychLevel * 0.00035 + this.pulseAmount * 0.0038;
    u['uTint'].value.copy(this.pulseTint);
    u['uTintAmount'].value = this.pulseAmount * 0.55;
    u['uGrain'].value = 0.02 + psychLevel * 0.004;

    this.composer.render(dt);
  }

  dispose(): void {
    this.composer.dispose();
  }
}
