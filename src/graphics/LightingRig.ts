import * as THREE from 'three';

export interface SceneLightConfig {
  background: number;
  fogColor: number;
  fogDensity: number;
  ambientColor: number;
  ambientIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  keyColor: number;
  keyIntensity: number;
  keyPosition: [number, number, number];
  keyTarget: [number, number, number];
  shadowBounds?: number;
  /** Optional non-shadow rim/fill directional light to sculpt character and prop silhouettes. */
  rimColor?: number;
  rimIntensity?: number;
  rimPosition?: [number, number, number];
}

/**
 * Enforces the 1-Shadow-Light Budget (1024x1024 max, tight frustum) per scene.
 * All secondary accent pools (and optional rim light) are strictly non-shadow.
 */
export class LightingRig {
  readonly group = new THREE.Group();
  private ambient: THREE.AmbientLight;
  private hemi: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight | null = null;

  constructor(config: SceneLightConfig) {
    this.group.name = 'lighting_rig';

    this.ambient = new THREE.AmbientLight(config.ambientColor, config.ambientIntensity);
    this.group.add(this.ambient);

    this.hemi = new THREE.HemisphereLight(config.hemiSky, config.hemiGround, config.hemiIntensity);
    this.group.add(this.hemi);

    this.keyLight = new THREE.DirectionalLight(config.keyColor, config.keyIntensity);
    this.keyLight.position.set(...config.keyPosition);
    this.keyLight.target.position.set(...config.keyTarget);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);

    const b = config.shadowBounds ?? 12;
    this.keyLight.shadow.camera.left = -b;
    this.keyLight.shadow.camera.right = b;
    this.keyLight.shadow.camera.top = b;
    this.keyLight.shadow.camera.bottom = -b;
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 45;
    this.keyLight.shadow.bias = -0.0006;
    this.keyLight.shadow.normalBias = 0.025;

    this.group.add(this.keyLight);
    this.group.add(this.keyLight.target);

    if (config.rimColor !== undefined && (config.rimIntensity ?? 0) > 0) {
      this.rimLight = new THREE.DirectionalLight(config.rimColor, config.rimIntensity);
      this.rimLight.position.set(...(config.rimPosition ?? [6, 5, 7]));
      this.rimLight.castShadow = false;
      this.group.add(this.rimLight);
    }
  }

  get key(): THREE.DirectionalLight {
    return this.keyLight;
  }

  get rim(): THREE.DirectionalLight | null {
    return this.rimLight;
  }

  get hemiLight(): THREE.HemisphereLight {
    return this.hemi;
  }

  get ambientLight(): THREE.AmbientLight {
    return this.ambient;
  }

  setMood(opts: {
    keyColor?: number;
    keyIntensity?: number;
    hemiSky?: number;
    hemiGround?: number;
    hemiIntensity?: number;
    ambientColor?: number;
    ambientIntensity?: number;
    rimColor?: number;
    rimIntensity?: number;
  }): void {
    if (opts.keyColor !== undefined) this.keyLight.color.setHex(opts.keyColor);
    if (opts.keyIntensity !== undefined) this.keyLight.intensity = opts.keyIntensity;
    if (opts.hemiSky !== undefined) this.hemi.color.setHex(opts.hemiSky);
    if (opts.hemiGround !== undefined) this.hemi.groundColor.setHex(opts.hemiGround);
    if (opts.hemiIntensity !== undefined) this.hemi.intensity = opts.hemiIntensity;
    if (opts.ambientColor !== undefined) this.ambient.color.setHex(opts.ambientColor);
    if (opts.ambientIntensity !== undefined) this.ambient.intensity = opts.ambientIntensity;
    if (this.rimLight) {
      if (opts.rimColor !== undefined) this.rimLight.color.setHex(opts.rimColor);
      if (opts.rimIntensity !== undefined) this.rimLight.intensity = opts.rimIntensity;
    }
  }
}

export function createAccentPointLight(
  color: number,
  intensity: number,
  distance: number,
  x: number,
  y: number,
  z: number,
  decay = 2,
): THREE.PointLight {
  const light = new THREE.PointLight(color, intensity, distance, decay);
  light.position.set(x, y, z);
  light.castShadow = false;
  return light;
}
