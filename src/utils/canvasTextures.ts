import * as THREE from 'three';

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context');
  }
  return [canvas, ctx];
}

function finalizeTiledTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  srgb = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function finalizeCardTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function addGrimeNoise(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number,
  alpha = 0.08,
  count = 4000,
): void {
  const rng = createRng(seed);
  for (let i = 0; i < count; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 1 + rng() * 3;
    const v = rng() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha * rng()})`;
    ctx.fillRect(x, y, r, r);
  }
}

/* ==================== TILED ARCHITECTURE TEXTURES ==================== */

export function createPlasterTexture(rx = 2, ry = 1): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#484d54';
  ctx.fillRect(0, 0, 512, 512);
  const rng = createRng(101);
  // Subtle blotches
  for (let i = 0; i < 65; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const rad = 20 + rng() * 90;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    const dark = rng() > 0.5;
    g.addColorStop(0, dark ? 'rgba(20,24,30,0.14)' : 'rgba(98,104,112,0.1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  addGrimeNoise(ctx, 512, 512, 102, 0.07, 5000);
  // Subtle lower baseboard scuff gradient
  const low = ctx.createLinearGradient(0, 380, 0, 512);
  low.addColorStop(0, 'rgba(10,12,16,0)');
  low.addColorStop(1, 'rgba(10,12,16,0.38)');
  ctx.fillStyle = low;
  ctx.fillRect(0, 380, 512, 132);
  return finalizeTiledTexture(c, rx, ry);
}

export function createWoodFloorTexture(rx = 3, ry = 3): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const rng = createRng(202);
  ctx.fillStyle = '#31241c';
  ctx.fillRect(0, 0, 512, 512);
  const plankH = 64;
  for (let row = 0; row < 512 / plankH; row++) {
    const y = row * plankH;
    const offset = (row % 2) * 140;
    for (let col = -1; col < 3; col++) {
      const x = col * 256 + offset;
      const shade = 38 + Math.floor(rng() * 18);
      ctx.fillStyle = `rgb(${shade + 12}, ${shade - 2}, ${shade - 14})`;
      ctx.fillRect(x + 2, y + 2, 252, plankH - 4);
      // Grain lines
      ctx.strokeStyle = 'rgba(12, 8, 4, 0.25)';
      ctx.lineWidth = 1;
      for (let g = 0; g < 6; g++) {
        const gy = y + 8 + rng() * (plankH - 16);
        ctx.beginPath();
        ctx.moveTo(x + 2, gy);
        ctx.lineTo(x + 254, gy + (rng() - 0.5) * 4);
        ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(8,5,3,0.75)';
    ctx.fillRect(0, y, 512, 2);
  }
  addGrimeNoise(ctx, 512, 512, 203, 0.08, 4000);
  return finalizeTiledTexture(c, rx, ry);
}

export function createConcreteTexture(rx = 2, ry = 2): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#2c3035';
  ctx.fillRect(0, 0, 512, 512);
  const rng = createRng(303);
  for (let i = 0; i < 80; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const rad = 16 + rng() * 64;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, rng() > 0.5 ? 'rgba(15,17,20,0.2)' : 'rgba(84,90,96,0.14)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  ctx.strokeStyle = 'rgba(12,14,18,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 254, 254);
  ctx.strokeRect(256, 256, 254, 254);
  addGrimeNoise(ctx, 512, 512, 304, 0.12, 6500);
  return finalizeTiledTexture(c, rx, ry);
}

export function createAsphaltTexture(rx = 6, ry = 2): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#181b20';
  ctx.fillRect(0, 0, 512, 512);
  const rng = createRng(404);
  // Subtle wet puddle patches
  for (let i = 0; i < 24; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const rad = 28 + rng() * 75;
    const g = ctx.createRadialGradient(x, y, 4, x, y, rad);
    g.addColorStop(0, 'rgba(10,12,16,0.42)');
    g.addColorStop(1, 'rgba(10,12,16,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // Fine grit
  for (let i = 0; i < 12000; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const shade = 20 + Math.floor(rng() * 38);
    ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }
  // Faint double-yellow faded dashed divider across middle
  ctx.fillStyle = 'rgba(166, 126, 52, 0.36)';
  ctx.fillRect(0, 248, 512, 4);
  ctx.fillRect(0, 258, 512, 4);
  // Subtle crack
  ctx.strokeStyle = 'rgba(6, 7, 9, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(80, 40);
  ctx.lineTo(130, 110);
  ctx.lineTo(118, 175);
  ctx.lineTo(165, 220);
  ctx.stroke();
  return finalizeTiledTexture(c, rx, ry);
}

export function createSidewalkTexture(rx = 6, ry = 1): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#33363b';
  ctx.fillRect(0, 0, 512, 512);
  const rng = createRng(505);
  for (let gy = 0; gy < 4; gy++) {
    for (let gx = 0; gx < 4; gx++) {
      const s = 44 + Math.floor(rng() * 14);
      ctx.fillStyle = `rgb(${s},${s + 2},${s + 5})`;
      ctx.fillRect(gx * 128 + 2, gy * 128 + 2, 124, 124);
    }
  }
  addGrimeNoise(ctx, 512, 512, 506, 0.1, 5500);
  return finalizeTiledTexture(c, rx, ry);
}

export function createBrickTexture(rx = 4, ry = 2): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#1e1918';
  ctx.fillRect(0, 0, 512, 512);
  const rng = createRng(606);
  const bh = 32;
  const bw = 64;
  for (let row = 0; row < 512 / bh; row++) {
    const off = (row % 2) * (bw / 2);
    for (let col = -1; col < 512 / bw + 1; col++) {
      const r = 64 + Math.floor(rng() * 28);
      const g = 38 + Math.floor(rng() * 16);
      const b = 34 + Math.floor(rng() * 12);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(col * bw + off + 2, row * bh + 2, bw - 4, bh - 4);
    }
  }
  addGrimeNoise(ctx, 512, 512, 607, 0.12, 5000);
  return finalizeTiledTexture(c, rx, ry);
}

export function createCarpetTexture(rx = 6, ry = 5): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#2d3238';
  ctx.fillRect(0, 0, 512, 512);
  const rng = createRng(707);
  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 2; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#2b3036' : '#31363d';
      ctx.fillRect(x * 256, y * 256, 256, 256);
    }
  }
  for (let i = 0; i < 14000; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const s = rng() > 0.5 ? 62 : 24;
    ctx.fillStyle = `rgba(${s},${s + 4},${s + 8},0.22)`;
    ctx.fillRect(x, y, 2, 2);
  }
  return finalizeTiledTexture(c, rx, ry);
}

export function createCeilingTileTexture(rx = 6, ry = 5): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#3b4046';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#1f2328';
  ctx.lineWidth = 4;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      ctx.strokeRect(x * 128 + 2, y * 128 + 2, 124, 124);
    }
  }
  addGrimeNoise(ctx, 512, 512, 808, 0.08, 3500);
  return finalizeTiledTexture(c, rx, ry);
}

export function createFabricTexture(rx = 2, ry = 1): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#444950';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(20,24,28,0.28)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 256; i += 4) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  return finalizeTiledTexture(c, rx, ry);
}

export function createServerFloorTexture(rx = 5, ry = 7): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#1a1f26';
  ctx.fillRect(0, 0, 512, 512);
  for (let ty = 0; ty < 2; ty++) {
    for (let tx = 0; tx < 2; tx++) {
      const bx = tx * 256;
      const by = ty * 256;
      ctx.strokeStyle = '#333b45';
      ctx.lineWidth = 4;
      ctx.strokeRect(bx + 2, by + 2, 252, 252);
      // Perforated grid dots
      ctx.fillStyle = '#0d1014';
      for (let py = 24; py < 236; py += 22) {
        for (let px = 24; px < 236; px += 22) {
          ctx.fillRect(bx + px, by + py, 10, 10);
        }
      }
    }
  }
  addGrimeNoise(ctx, 512, 512, 909, 0.06, 2500);
  return finalizeTiledTexture(c, rx, ry);
}

export function createServerRackFrontTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = '#11151b';
  ctx.fillRect(0, 0, 256, 512);
  const rng = createRng(950);
  // Blades / drive bays
  for (let y = 16; y < 496; y += 22) {
    ctx.fillStyle = '#1a2029';
    ctx.fillRect(14, y, 228, 16);
    ctx.fillStyle = '#0c1015';
    ctx.fillRect(22, y + 4, 145, 8);
    // Tiny vent slots
    ctx.fillStyle = '#090c10';
    for (let vx = 26; vx < 160; vx += 10) {
      ctx.fillRect(vx, y + 4, 4, 8);
    }
    // Small status LEDs
    const c1 = rng() > 0.7 ? '#d99b43' : rng() > 0.4 ? '#4f83d9' : '#4fbf7c';
    ctx.fillStyle = c1;
    ctx.fillRect(188, y + 5, 6, 5);
    if (rng() > 0.3) {
      ctx.fillStyle = rng() > 0.5 ? '#5ec4d4' : '#3a4a5a';
      ctx.fillRect(202, y + 5, 6, 5);
    }
  }
  ctx.strokeStyle = '#2b333f';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 504);
  return finalizeCardTexture(c);
}

export function createCityNightTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#09101a');
  g.addColorStop(1, '#121d2d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);
  const rng = createRng(1111);
  // Distant building silhouettes
  let bx = 0;
  while (bx < 512) {
    const bw = 32 + Math.floor(rng() * 58);
    const bh = 80 + Math.floor(rng() * 140);
    ctx.fillStyle = '#060a10';
    ctx.fillRect(bx, 256 - bh, bw, bh);
    // Scattered warm/cool windows
    for (let wy = 256 - bh + 12; wy < 248; wy += 14) {
      for (let wx = bx + 6; wx < bx + bw - 8; wx += 12) {
        if (rng() > 0.82) {
          ctx.fillStyle = rng() > 0.4 ? 'rgba(130,175,210,0.45)' : 'rgba(218,162,92,0.45)';
          ctx.fillRect(wx, wy, 5, 7);
        }
      }
    }
    bx += bw + 4;
  }
  return finalizeCardTexture(c);
}

/* ==================== 2D STORY SURFACES & CLUE GRAPHICS ==================== */

export function createMonitorScreenTexture(
  lines: string[],
  accent = '#5ec4d4',
  bg = '#071116',
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);
  // Subtle CRT horizontal lines
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let y = 0; y < 256; y += 4) {
    ctx.fillRect(0, y, 512, 1);
  }
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, 492, 236);
  ctx.globalAlpha = 1;

  ctx.fillStyle = accent;
  ctx.font = 'bold 20px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lineH = 34;
  const startY = 128 - ((lines.length - 1) * lineH) / 2;
  lines.forEach((line, idx) => {
    ctx.fillText(line, 256, startY + idx * lineH);
  });
  return finalizeCardTexture(c);
}

export function createStickyNoteTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#e0cd6e';
  ctx.fillRect(0, 0, 256, 256);
  // Slight adhesive top strip
  ctx.fillStyle = '#cab556';
  ctx.fillRect(0, 0, 256, 36);
  ctx.fillStyle = '#1d1a10';
  ctx.font = 'bold 22px "Courier New", monospace';
  ctx.fillText('qwerty never', 22, 92);
  ctx.fillText('forgets —', 22, 126);
  ctx.fillText('check .hidden', 22, 174);
  return finalizeCardTexture(c);
}

export function createTankTagTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#d4d8dc';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#1d2630';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 244, 116);
  ctx.fillStyle = '#15202b';
  ctx.font = 'bold 26px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('TANK-ID:', 128, 52);
  ctx.fillStyle = '#0e5b68';
  ctx.font = 'bold 34px "Courier New", monospace';
  ctx.fillText('0419', 128, 96);
  return finalizeCardTexture(c);
}

export class DynamicClockCanvas {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  readonly texture: THREE.CanvasTexture;
  private currentTime: string;

  constructor(initialTime: string, accent = '#5ec4d4') {
    const [c, ctx] = makeCanvas(256, 128);
    this.canvas = c;
    this.ctx = ctx;
    this.currentTime = initialTime;
    this.texture = new THREE.CanvasTexture(c);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.render(initialTime, accent);
  }

  get time(): string {
    return this.currentTime;
  }

  render(time: string, accent = '#5ec4d4'): void {
    this.currentTime = time;
    const { ctx } = this;
    ctx.fillStyle = '#0a0d11';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#2c353f';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 248, 120);
    ctx.fillStyle = accent;
    ctx.font = 'bold 60px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(time, 128, 66);
    this.texture.needsUpdate = true;
  }

  dispose(): void {
    this.texture.dispose();
  }
}

export function createGraffitiTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.clearRect(0, 0, 512, 256);
  ctx.fillStyle = 'rgba(218, 224, 228, 0.85)';
  ctx.font = 'bold 54px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('07 → 23 → 11', 256, 120);
  ctx.font = 'bold 20px "Courier New", monospace';
  ctx.fillStyle = 'rgba(217, 155, 67, 0.85)';
  ctx.fillText('RELAY JUMPER', 256, 178);
  return finalizeCardTexture(c);
}

export function createReceiptTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 384);
  ctx.fillStyle = '#cfd3d0';
  ctx.fillRect(0, 0, 256, 384);
  ctx.fillStyle = '#181e1d';
  ctx.font = 'bold 20px "Courier New", monospace';
  ctx.fillText('HOST:', 20, 64);
  ctx.fillText('corridor-b.local', 20, 96);
  ctx.fillText('KEY_TAIL: **92', 20, 150);
  ctx.font = '18px "Courier New", monospace';
  ctx.fillText('You already', 20, 232);
  ctx.fillText('walked this', 20, 260);
  ctx.fillText('block once.', 20, 288);
  return finalizeCardTexture(c);
}

export function createStorefrontReflectionTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, 'rgba(18, 42, 52, 0.72)');
  g.addColorStop(0.55, 'rgba(32, 92, 98, 0.58)');
  g.addColorStop(1, 'rgba(10, 24, 30, 0.82)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle aqua ripple rings
  ctx.strokeStyle = 'rgba(72, 214, 204, 0.32)';
  ctx.lineWidth = 3;
  for (let r = 50; r <= 190; r += 45) {
    ctx.beginPath();
    ctx.ellipse(256, 290, r, r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Stylized fish silhouette echo
  ctx.fillStyle = 'rgba(235, 118, 62, 0.75)';
  ctx.beginPath();
  ctx.ellipse(240, 275, 42, 18, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(278, 272);
  ctx.lineTo(318, 248);
  ctx.lineTo(312, 296);
  ctx.closePath();
  ctx.fill();

  // Painted sticker digits "92"
  ctx.fillStyle = 'rgba(232, 238, 242, 0.9)';
  ctx.font = 'bold 94px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('92', 392, 128);
  ctx.strokeStyle = 'rgba(232, 238, 242, 0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(326, 48, 134, 108);

  return finalizeCardTexture(c);
}

export function createBadgeTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 384);
  ctx.fillStyle = '#dde3e8';
  ctx.fillRect(0, 0, 256, 384);
  ctx.fillStyle = '#1b3552';
  ctx.fillRect(0, 0, 256, 72);
  ctx.fillStyle = '#e5edf4';
  ctx.font = 'bold 20px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('E-CORP ACCESS', 128, 44);
  ctx.fillStyle = '#25313e';
  ctx.fillRect(68, 104, 120, 120);
  ctx.fillStyle = '#0e1620';
  ctx.font = 'bold 22px "Courier New", monospace';
  ctx.fillText('M.ALDERSON', 128, 274);
  ctx.fillStyle = '#1e5b72';
  ctx.font = 'bold 28px "Courier New", monospace';
  ctx.fillText('704-C', 128, 326);
  return finalizeCardTexture(c);
}

export function createMemoTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#cfd4d8';
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#1c242c';
  ctx.font = 'bold 24px "Courier New", monospace';
  ctx.fillText('INCIDENT MEMO — FL 07', 36, 72);
  ctx.fillRect(36, 92, 440, 3);
  ctx.font = '20px "Courier New", monospace';
  ctx.fillText('GATE: SUBLEVEL-B2', 36, 152);
  ctx.fillText('KEY ROTATION ACTIVE:', 36, 206);
  ctx.fillStyle = '#8b2b2b';
  ctx.font = 'bold 26px "Courier New", monospace';
  ctx.fillText('code = reverse(HHMM)', 36, 258);
  ctx.fillStyle = '#1c242c';
  ctx.font = '18px "Courier New", monospace';
  ctx.fillText('Use wall clock at halt.', 36, 326);
  ctx.fillText('Do not log alias in chat.', 36, 368);
  return finalizeCardTexture(c);
}

export function createWetDecalTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  const g = ctx.createRadialGradient(128, 128, 30, 128, 128, 118);
  g.addColorStop(0, 'rgba(10, 20, 28, 0.72)');
  g.addColorStop(0.7, 'rgba(12, 24, 34, 0.55)');
  g.addColorStop(1, 'rgba(12, 24, 34, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  // Crisp tank footprint rectangle
  ctx.strokeStyle = 'rgba(58, 208, 198, 0.28)';
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 72, 160, 112);
  return finalizeCardTexture(c);
}

export function createPlateLabelTexture(
  line1: string,
  line2: string,
  accent: string,
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#10151c';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 244, 116);
  ctx.fillStyle = '#d8e2e8';
  ctx.font = 'bold 26px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(line1, 128, 48);
  ctx.fillStyle = accent;
  ctx.font = 'bold 30px "Courier New", monospace';
  ctx.fillText(line2, 128, 92);
  return finalizeCardTexture(c);
}

export function createPosterTexture(
  title: string,
  sub: string,
  bg = '#24292f',
  fg = '#b9c4cc',
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 384);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 384);
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, 232, 360);
  ctx.fillStyle = fg;
  ctx.font = 'bold 30px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(title, 128, 165);
  ctx.font = '16px "Courier New", monospace';
  ctx.fillStyle = '#7d8b99';
  ctx.fillText(sub, 128, 224);
  return finalizeCardTexture(c);
}

/* ==================== PROCEDURAL PBR NORMAL & ROUGHNESS MAPS ==================== */

export interface PBRMapSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  emissiveMap?: THREE.CanvasTexture;
}

/**
 * Generates a tileable tangent-space normal map via 3x3 Sobel gradients from a grayscale height canvas.
 */
function createNormalMapFromHeight(
  heightCanvas: HTMLCanvasElement,
  strength: number,
  repeatX: number,
  repeatY: number,
): THREE.CanvasTexture {
  // Downsample large height canvases to 128x128 for 4x faster Sobel generation on mount
  const maxDim = 128;
  let w = heightCanvas.width;
  let h = heightCanvas.height;
  let srcCanvas = heightCanvas;
  if (w > maxDim || h > maxDim) {
    const scale = maxDim / Math.max(w, h);
    w = Math.max(16, Math.round(w * scale));
    h = Math.max(16, Math.round(h * scale));
    const [tmp, tctx] = makeCanvas(w, h);
    tctx.drawImage(heightCanvas, 0, 0, w, h);
    srcCanvas = tmp;
  }

  const srcCtx = srcCanvas.getContext('2d');
  if (!srcCtx) throw new Error('Could not read height canvas context');
  const src = srcCtx.getImageData(0, 0, w, h).data;

  const [out, outCtx] = makeCanvas(w, h);
  const dst = outCtx.createImageData(w, h);
  const d = dst.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);

      const idx = (y * w + x) * 4;
      d[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  outCtx.putImageData(dst, 0, 0);
  return finalizeTiledTexture(out, repeatX, repeatY, false);
}

function finalizeLinearTiled(canvas: HTMLCanvasElement, rx: number, ry: number): THREE.CanvasTexture {
  return finalizeTiledTexture(canvas, rx, ry, false);
}

export function createPlasterMaps(rx = 3, ry = 1): PBRMapSet {
  const [c, ctx] = makeCanvas(512, 512);
  const [hc, hctx] = makeCanvas(256, 256);
  const [rc, rctx] = makeCanvas(256, 256);

  ctx.fillStyle = '#4c525a';
  ctx.fillRect(0, 0, 512, 512);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, 256, 256);
  rctx.fillStyle = '#e0e0e0';
  rctx.fillRect(0, 0, 256, 256);

  const rng = createRng(101);
  for (let i = 0; i < 80; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const rad = 18 + rng() * 90;
    const dark = rng() > 0.5;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, dark ? 'rgba(18,22,28,0.18)' : 'rgba(105,112,122,0.12)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);

    const hg = hctx.createRadialGradient(x * 0.5, y * 0.5, 1, x * 0.5, y * 0.5, rad * 0.5);
    hg.addColorStop(0, dark ? 'rgba(60,60,60,0.35)' : 'rgba(195,195,195,0.28)');
    hg.addColorStop(1, 'rgba(128,128,128,0)');
    hctx.fillStyle = hg;
    hctx.fillRect((x - rad) * 0.5, (y - rad) * 0.5, rad, rad);

    rctx.fillStyle = dark ? 'rgba(245,245,245,0.18)' : 'rgba(180,180,180,0.18)';
    rctx.fillRect((x - rad * 0.5) * 0.5, (y - rad * 0.5) * 0.5, rad * 0.5, rad * 0.5);
  }
  addGrimeNoise(ctx, 512, 512, 102, 0.09, 6500);
  addGrimeNoise(hctx, 256, 256, 103, 0.16, 4000);
  // Subtle damp/scuff near floor & ceiling
  const low = ctx.createLinearGradient(0, 360, 0, 512);
  low.addColorStop(0, 'rgba(10,12,16,0)');
  low.addColorStop(1, 'rgba(10,12,16,0.44)');
  ctx.fillStyle = low;
  ctx.fillRect(0, 360, 512, 152);
  const top = ctx.createLinearGradient(0, 0, 0, 90);
  top.addColorStop(0, 'rgba(8,10,14,0.28)');
  top.addColorStop(1, 'rgba(8,10,14,0)');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, 512, 90);

  return {
    map: finalizeTiledTexture(c, rx, ry),
    normalMap: createNormalMapFromHeight(hc, 1.3, rx, ry),
    roughnessMap: finalizeLinearTiled(rc, rx, ry),
  };
}

export function createWoodFloorMaps(rx = 4, ry = 3): PBRMapSet {
  const [c, ctx] = makeCanvas(512, 512);
  const [hc, hctx] = makeCanvas(256, 256);
  const [rc, rctx] = makeCanvas(256, 256);

  const rng = createRng(202);
  ctx.fillStyle = '#31241c';
  ctx.fillRect(0, 0, 512, 512);
  hctx.fillStyle = '#909090';
  hctx.fillRect(0, 0, 256, 256);
  rctx.fillStyle = '#9a9a9a';
  rctx.fillRect(0, 0, 256, 256);

  const plankH = 64;
  for (let row = 0; row < 512 / plankH; row++) {
    const y = row * plankH;
    const offset = (row % 2) * 140;
    for (let col = -1; col < 3; col++) {
      const x = col * 256 + offset;
      const shade = 40 + Math.floor(rng() * 22);
      ctx.fillStyle = `rgb(${shade + 14}, ${shade - 1}, ${shade - 15})`;
      ctx.fillRect(x + 2, y + 2, 252, plankH - 4);

      // Vary satin sheen slightly per plank (worn wood catches moonlight!)
      const rVal = 115 + Math.floor(rng() * 65);
      rctx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rctx.fillRect((x + 2) * 0.5, (y + 2) * 0.5, 126, plankH * 0.5 - 2);

      const hVal = 148 + Math.floor(rng() * 24);
      hctx.fillStyle = `rgb(${hVal},${hVal},${hVal})`;
      hctx.fillRect((x + 2) * 0.5, (y + 2) * 0.5, 126, plankH * 0.5 - 2);

      // Grain lines in both color & height
      ctx.strokeStyle = 'rgba(12, 8, 4, 0.28)';
      ctx.lineWidth = 1;
      hctx.strokeStyle = 'rgba(95, 95, 95, 0.45)';
      hctx.lineWidth = 1;
      for (let g = 0; g < 7; g++) {
        const gy = y + 8 + rng() * (plankH - 16);
        const endShift = (rng() - 0.5) * 4;
        ctx.beginPath();
        ctx.moveTo(x + 2, gy);
        ctx.lineTo(x + 254, gy + endShift);
        ctx.stroke();
        hctx.beginPath();
        hctx.moveTo((x + 2) * 0.5, gy * 0.5);
        hctx.lineTo((x + 254) * 0.5, (gy + endShift) * 0.5);
        hctx.stroke();
      }

      // Vertical seam groove
      ctx.fillStyle = 'rgba(8,5,3,0.8)';
      ctx.fillRect(x, y, 2, plankH);
      hctx.fillStyle = '#202020';
      hctx.fillRect(x * 0.5, y * 0.5, 2, plankH * 0.5);
      rctx.fillStyle = '#f0f0f0';
      rctx.fillRect(x * 0.5, y * 0.5, 2, plankH * 0.5);
    }
    // Horizontal seam groove
    ctx.fillStyle = 'rgba(8,5,3,0.85)';
    ctx.fillRect(0, y, 512, 3);
    hctx.fillStyle = '#181818';
    hctx.fillRect(0, y * 0.5, 256, 2);
    rctx.fillStyle = '#f0f0f0';
    rctx.fillRect(0, y * 0.5, 256, 2);
  }
  addGrimeNoise(ctx, 512, 512, 203, 0.08, 4200);
  // Subtle worn specular patches in center of floor tiles
  for (let i = 0; i < 8; i++) {
    const gx = rng() * 256;
    const gy = rng() * 256;
    const gr = rctx.createRadialGradient(gx, gy, 4, gx, gy, 42);
    gr.addColorStop(0, 'rgba(65,65,65,0.45)');
    gr.addColorStop(1, 'rgba(65,65,65,0)');
    rctx.fillStyle = gr;
    rctx.fillRect(gx - 42, gy - 42, 84, 84);
  }

  return {
    map: finalizeTiledTexture(c, rx, ry),
    normalMap: createNormalMapFromHeight(hc, 2.2, rx, ry),
    roughnessMap: finalizeLinearTiled(rc, rx, ry),
  };
}

export function createConcreteMaps(rx = 2, ry = 2): PBRMapSet {
  const [c, ctx] = makeCanvas(512, 512);
  const [hc, hctx] = makeCanvas(256, 256);
  const [rc, rctx] = makeCanvas(256, 256);

  ctx.fillStyle = '#2d3138';
  ctx.fillRect(0, 0, 512, 512);
  hctx.fillStyle = '#888888';
  hctx.fillRect(0, 0, 256, 256);
  rctx.fillStyle = '#d8d8d8';
  rctx.fillRect(0, 0, 256, 256);

  const rng = createRng(303);
  for (let i = 0; i < 90; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const rad = 16 + rng() * 68;
    const damp = rng() > 0.65;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, damp ? 'rgba(12,15,20,0.28)' : 'rgba(84,92,102,0.14)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);

    if (damp) {
      const rg = rctx.createRadialGradient(x * 0.5, y * 0.5, 2, x * 0.5, y * 0.5, rad * 0.5);
      rg.addColorStop(0, 'rgba(85,85,85,0.55)');
      rg.addColorStop(1, 'rgba(85,85,85,0)');
      rctx.fillStyle = rg;
      rctx.fillRect((x - rad) * 0.5, (y - rad) * 0.5, rad, rad);
    }
  }
  // Slab expansion joints
  ctx.strokeStyle = 'rgba(10,12,16,0.6)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1, 1, 254, 254);
  ctx.strokeRect(256, 256, 254, 254);
  hctx.strokeStyle = '#181818';
  hctx.lineWidth = 2;
  hctx.strokeRect(0, 0, 127, 127);
  hctx.strokeRect(128, 128, 127, 127);
  addGrimeNoise(ctx, 512, 512, 304, 0.12, 7000);
  addGrimeNoise(hctx, 256, 256, 305, 0.24, 5500);

  return {
    map: finalizeTiledTexture(c, rx, ry),
    normalMap: createNormalMapFromHeight(hc, 2.0, rx, ry),
    roughnessMap: finalizeLinearTiled(rc, rx, ry),
  };
}

export function createAsphaltMaps(rx = 7, ry = 2): PBRMapSet {
  const [c, ctx] = makeCanvas(512, 512);
  const [hc, hctx] = makeCanvas(256, 256);
  const [rc, rctx] = makeCanvas(256, 256);

  ctx.fillStyle = '#16191f';
  ctx.fillRect(0, 0, 512, 512);
  hctx.fillStyle = '#7e7e7e';
  hctx.fillRect(0, 0, 256, 256);
  // Base damp asphalt roughness ~0.78
  rctx.fillStyle = '#c8c8c8';
  rctx.fillRect(0, 0, 256, 256);

  const rng = createRng(404);
  // High-contrast wet puddle patches: darker color + smooth mirror-like roughness + flat height
  for (let i = 0; i < 16; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const rxRad = 36 + rng() * 88;
    const ryRad = rxRad * (0.55 + rng() * 0.4);

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ryRad / rxRad);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, rxRad);
    g.addColorStop(0, 'rgba(7,9,13,0.68)');
    g.addColorStop(0.65, 'rgba(9,12,17,0.42)');
    g.addColorStop(1, 'rgba(9,12,17,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rxRad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    rctx.save();
    rctx.translate(x * 0.5, y * 0.5);
    rctx.scale(1, ryRad / rxRad);
    const rg = rctx.createRadialGradient(0, 0, 2, 0, 0, rxRad * 0.5);
    rg.addColorStop(0, 'rgba(18,18,18,0.95)'); // very glossy puddle core!
    rg.addColorStop(0.7, 'rgba(38,38,38,0.85)');
    rg.addColorStop(1, 'rgba(200,200,200,0)');
    rctx.fillStyle = rg;
    rctx.beginPath();
    rctx.arc(0, 0, rxRad * 0.5, 0, Math.PI * 2);
    rctx.fill();
    rctx.restore();

    hctx.save();
    hctx.translate(x * 0.5, y * 0.5);
    hctx.scale(1, ryRad / rxRad);
    const hg = hctx.createRadialGradient(0, 0, 2, 0, 0, rxRad * 0.5);
    hg.addColorStop(0, 'rgba(128,128,128,0.9)'); // flat water surface
    hg.addColorStop(1, 'rgba(128,128,128,0)');
    hctx.fillStyle = hg;
    hctx.beginPath();
    hctx.arc(0, 0, rxRad * 0.5, 0, Math.PI * 2);
    hctx.fill();
    hctx.restore();
  }

  // Fine asphalt grit (fast pass, only adds micro texture outside flat puddles)
  for (let i = 0; i < 4200; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const shade = 20 + Math.floor(rng() * 42);
    ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 6})`;
    ctx.fillRect(x, y, 2.5, 2.5);
    const hv = 85 + Math.floor(rng() * 88);
    hctx.fillStyle = `rgba(${hv},${hv},${hv},0.35)`;
    hctx.fillRect(x * 0.5, y * 0.5, 2, 2);
  }

  // Faded double-yellow divider
  ctx.fillStyle = 'rgba(176, 134, 52, 0.42)';
  ctx.fillRect(0, 248, 512, 4);
  ctx.fillRect(0, 258, 512, 4);
  // Subtle paint wear
  ctx.fillStyle = 'rgba(20, 24, 30, 0.42)';
  for (let i = 0; i < 36; i++) {
    ctx.fillRect(rng() * 512, 247, 4 + rng() * 14, 16);
  }

  // Tar crack
  ctx.strokeStyle = 'rgba(5, 6, 8, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(80, 40);
  ctx.lineTo(130, 110);
  ctx.lineTo(118, 175);
  ctx.lineTo(165, 220);
  ctx.stroke();
  hctx.strokeStyle = '#121212';
  hctx.lineWidth = 2;
  hctx.beginPath();
  hctx.moveTo(40, 20);
  hctx.lineTo(65, 55);
  hctx.lineTo(59, 87);
  hctx.lineTo(82, 110);
  hctx.stroke();

  return {
    map: finalizeTiledTexture(c, rx, ry),
    normalMap: createNormalMapFromHeight(hc, 2.2, rx, ry),
    roughnessMap: finalizeLinearTiled(rc, rx, ry),
  };
}

export function createSidewalkMaps(rx = 7, ry = 1): PBRMapSet {
  const [c, ctx] = makeCanvas(512, 512);
  const [hc, hctx] = makeCanvas(256, 256);
  const [rc, rctx] = makeCanvas(256, 256);

  ctx.fillStyle = '#2d3138';
  ctx.fillRect(0, 0, 512, 512);
  hctx.fillStyle = '#181818';
  hctx.fillRect(0, 0, 256, 256);
  rctx.fillStyle = '#d0d0d0';
  rctx.fillRect(0, 0, 256, 256);

  const rng = createRng(505);
  for (let gy = 0; gy < 4; gy++) {
    for (let gx = 0; gx < 4; gx++) {
      const s = 44 + Math.floor(rng() * 16);
      ctx.fillStyle = `rgb(${s},${s + 2},${s + 6})`;
      ctx.fillRect(gx * 128 + 3, gy * 128 + 3, 122, 122);
      hctx.fillStyle = `rgb(${155 + Math.floor(rng() * 20)},${155},${155})`;
      hctx.fillRect(gx * 64 + 2, gy * 64 + 2, 60, 60);
      // Damp patches on select flagstones
      const rv = rng() > 0.6 ? 95 : 185;
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(gx * 64 + 2, gy * 64 + 2, 60, 60);
    }
  }
  addGrimeNoise(ctx, 512, 512, 506, 0.11, 6000);
  addGrimeNoise(hctx, 256, 256, 507, 0.18, 3500);

  return {
    map: finalizeTiledTexture(c, rx, ry),
    normalMap: createNormalMapFromHeight(hc, 2.4, rx, ry),
    roughnessMap: finalizeLinearTiled(rc, rx, ry),
  };
}

export function createBrickMaps(rx = 6, ry = 3): PBRMapSet {
  const [c, ctx] = makeCanvas(512, 512);
  const [hc, hctx] = makeCanvas(256, 256);
  const [rc, rctx] = makeCanvas(256, 256);

  ctx.fillStyle = '#1b1716';
  ctx.fillRect(0, 0, 512, 512);
  hctx.fillStyle = '#1c1c1c'; // recessed mortar
  hctx.fillRect(0, 0, 256, 256);
  rctx.fillStyle = '#f2f2f2'; // matte mortar
  rctx.fillRect(0, 0, 256, 256);

  const rng = createRng(606);
  const bh = 32;
  const bw = 64;
  for (let row = 0; row < 512 / bh; row++) {
    const off = (row % 2) * (bw / 2);
    for (let col = -1; col < 512 / bw + 1; col++) {
      const r = 64 + Math.floor(rng() * 34);
      const g = 36 + Math.floor(rng() * 18);
      const b = 32 + Math.floor(rng() * 14);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(col * bw + off + 2, row * bh + 2, bw - 4, bh - 4);

      const hv = 165 + Math.floor(rng() * 45);
      hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hctx.fillRect((col * bw + off + 2) * 0.5, (row * bh + 2) * 0.5, (bw - 4) * 0.5, (bh - 4) * 0.5);

      const rv = 175 + Math.floor(rng() * 55);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect((col * bw + off + 2) * 0.5, (row * bh + 2) * 0.5, (bw - 4) * 0.5, (bh - 4) * 0.5);
    }
  }
  addGrimeNoise(ctx, 512, 512, 607, 0.14, 5500);
  // Subtle rain streaks darkening brick vertically
  for (let i = 0; i < 18; i++) {
    const sx = rng() * 512;
    const sg = ctx.createLinearGradient(0, 0, 0, 512);
    sg.addColorStop(0, 'rgba(8,8,10,0.34)');
    sg.addColorStop(1, 'rgba(8,8,10,0.06)');
    ctx.fillStyle = sg;
    ctx.fillRect(sx, 0, 6 + rng() * 14, 512);
    rctx.fillStyle = 'rgba(110,110,110,0.35)';
    rctx.fillRect(sx * 0.5, 0, 5, 256);
  }

  return {
    map: finalizeTiledTexture(c, rx, ry),
    normalMap: createNormalMapFromHeight(hc, 2.8, rx, ry),
    roughnessMap: finalizeLinearTiled(rc, rx, ry),
  };
}

export function createCarpetMaps(rx = 7, ry = 5): PBRMapSet {
  const [c, ctx] = makeCanvas(512, 512);
  const [hc, hctx] = makeCanvas(256, 256);
  const [rc, rctx] = makeCanvas(256, 256);

  const rng = createRng(707);
  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 2; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#2b3037' : '#323840';
      ctx.fillRect(x * 256, y * 256, 256, 256);
      hctx.fillStyle = (x + y) % 2 === 0 ? '#787878' : '#8a8a8a';
      hctx.fillRect(x * 128, y * 128, 128, 128);
    }
  }
  rctx.fillStyle = '#ebebeb';
  rctx.fillRect(0, 0, 256, 256);
  // Subtle carpet tile seam
  ctx.strokeStyle = 'rgba(14,17,22,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 254, 254);
  ctx.strokeRect(256, 256, 254, 254);

  for (let i = 0; i < 4200; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const s = rng() > 0.5 ? 64 : 24;
    ctx.fillStyle = `rgba(${s},${s + 4},${s + 9},0.24)`;
    ctx.fillRect(x, y, 3, 3);
    const hv = rng() > 0.5 ? 165 : 95;
    hctx.fillStyle = `rgba(${hv},${hv},${hv},0.35)`;
    hctx.fillRect(x * 0.5, y * 0.5, 2, 2);
  }

  return {
    map: finalizeTiledTexture(c, rx, ry),
    normalMap: createNormalMapFromHeight(hc, 1.35, rx, ry),
    roughnessMap: finalizeLinearTiled(rc, rx, ry),
  };
}

export function createCeilingTileMaps(rx = 7, ry = 5): PBRMapSet {
  const [c, ctx] = makeCanvas(512, 512);
  const [hc, hctx] = makeCanvas(256, 256);
  const [rc, rctx] = makeCanvas(256, 256);

  ctx.fillStyle = '#3d434a';
  ctx.fillRect(0, 0, 512, 512);
  hctx.fillStyle = '#a8a8a8';
  hctx.fillRect(0, 0, 256, 256);
  rctx.fillStyle = '#e6e6e6';
  rctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#1e2228';
  ctx.lineWidth = 5;
  hctx.strokeStyle = '#181818';
  hctx.lineWidth = 3;
  rctx.strokeStyle = '#707070';
  rctx.lineWidth = 3;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      ctx.strokeRect(x * 128 + 2, y * 128 + 2, 124, 124);
      hctx.strokeRect(x * 64 + 1, y * 64 + 1, 62, 62);
      rctx.strokeRect(x * 64 + 1, y * 64 + 1, 62, 62);
    }
  }
  addGrimeNoise(ctx, 512, 512, 808, 0.08, 4000);
  addGrimeNoise(hctx, 256, 256, 809, 0.14, 2800);

  return {
    map: finalizeTiledTexture(c, rx, ry),
    normalMap: createNormalMapFromHeight(hc, 2.2, rx, ry),
    roughnessMap: finalizeLinearTiled(rc, rx, ry),
  };
}

export function createFabricMaps(rx = 2, ry = 1): PBRMapSet {
  const [c, ctx] = makeCanvas(256, 256);
  const [hc, hctx] = makeCanvas(256, 256);
  const [rc, rctx] = makeCanvas(256, 256);

  ctx.fillStyle = '#444a52';
  ctx.fillRect(0, 0, 256, 256);
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, 256, 256);
  rctx.fillStyle = '#ececec';
  rctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(20,24,28,0.28)';
  hctx.strokeStyle = '#b4b4b4';
  ctx.lineWidth = 1;
  hctx.lineWidth = 1;
  for (let i = 0; i < 256; i += 4) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
    hctx.beginPath();
    hctx.moveTo(i, 0);
    hctx.lineTo(i, 256);
    hctx.stroke();
  }

  return {
    map: finalizeTiledTexture(c, rx, ry),
    normalMap: createNormalMapFromHeight(hc, 1.3, rx, ry),
    roughnessMap: finalizeLinearTiled(rc, rx, ry),
  };
}

export function createServerFloorMaps(rx = 5, ry = 7): PBRMapSet {
  const [c, ctx] = makeCanvas(512, 512);
  const [hc, hctx] = makeCanvas(256, 256);
  const [rc, rctx] = makeCanvas(256, 256);

  ctx.fillStyle = '#1b212a';
  ctx.fillRect(0, 0, 512, 512);
  hctx.fillStyle = '#b8b8b8';
  hctx.fillRect(0, 0, 256, 256);
  // Sleek brushed metallic tile surface catches crisp blue/cyan/amber reflections
  rctx.fillStyle = '#585858';
  rctx.fillRect(0, 0, 256, 256);

  for (let ty = 0; ty < 2; ty++) {
    for (let tx = 0; tx < 2; tx++) {
      const bx = tx * 256;
      const by = ty * 256;
      ctx.strokeStyle = '#3b4553';
      ctx.lineWidth = 5;
      ctx.strokeRect(bx + 2, by + 2, 252, 252);
      hctx.strokeStyle = '#181818';
      hctx.lineWidth = 3;
      hctx.strokeRect(bx * 0.5 + 1, by * 0.5 + 1, 126, 126);
      rctx.strokeStyle = '#303030';
      rctx.lineWidth = 3;
      rctx.strokeRect(bx * 0.5 + 1, by * 0.5 + 1, 126, 126);

      // Perforated grid recesses
      ctx.fillStyle = '#090c10';
      hctx.fillStyle = '#101010';
      rctx.fillStyle = '#f0f0f0';
      for (let py = 24; py < 236; py += 22) {
        for (let px = 24; px < 236; px += 22) {
          ctx.fillRect(bx + px, by + py, 10, 10);
          hctx.fillRect((bx + px) * 0.5, (by + py) * 0.5, 5, 5);
          rctx.fillRect((bx + px) * 0.5, (by + py) * 0.5, 5, 5);
        }
      }
    }
  }
  addGrimeNoise(ctx, 512, 512, 909, 0.06, 2500);

  return {
    map: finalizeTiledTexture(c, rx, ry),
    normalMap: createNormalMapFromHeight(hc, 2.8, rx, ry),
    roughnessMap: finalizeLinearTiled(rc, rx, ry),
  };
}

export function createServerRackMaps(): PBRMapSet {
  const [c, ctx] = makeCanvas(256, 512);
  const [e, ectx] = makeCanvas(256, 512);
  const [hc, hctx] = makeCanvas(256, 512);
  const [rc, rctx] = makeCanvas(256, 512);

  ctx.fillStyle = '#11161d';
  ctx.fillRect(0, 0, 256, 512);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, 256, 512);
  hctx.fillStyle = '#606060';
  hctx.fillRect(0, 0, 256, 512);
  rctx.fillStyle = '#707070';
  rctx.fillRect(0, 0, 256, 512);

  const rng = createRng(950);
  for (let y = 16; y < 496; y += 22) {
    ctx.fillStyle = '#1b222c';
    ctx.fillRect(14, y, 228, 16);
    hctx.fillStyle = '#d4d4d4';
    hctx.fillRect(14, y, 228, 16);

    ctx.fillStyle = '#0b0f14';
    ctx.fillRect(22, y + 4, 145, 8);
    hctx.fillStyle = '#202020';
    hctx.fillRect(22, y + 4, 145, 8);

    // Vent slats
    ctx.fillStyle = '#070a0e';
    for (let vx = 26; vx < 160; vx += 10) {
      ctx.fillRect(vx, y + 4, 4, 8);
    }

    // Crisp glowing emissive-only LEDs so bloom catches only the LED dots!
    const c1 = rng() > 0.7 ? '#f0a642' : rng() > 0.4 ? '#5596ff' : '#4fe08f';
    ctx.fillStyle = c1;
    ctx.fillRect(188, y + 5, 7, 5);
    ectx.fillStyle = c1;
    ectx.fillRect(188, y + 5, 7, 5);

    if (rng() > 0.25) {
      const c2 = rng() > 0.45 ? '#66e4f2' : '#2f5870';
      ctx.fillStyle = c2;
      ctx.fillRect(202, y + 5, 7, 5);
      ectx.fillStyle = c2;
      ectx.fillRect(202, y + 5, 7, 5);
    }
    if (rng() > 0.55) {
      const c3 = '#4fe08f';
      ctx.fillStyle = c3;
      ctx.fillRect(216, y + 5, 5, 5);
      ectx.fillStyle = c3;
      ectx.fillRect(216, y + 5, 5, 5);
    }
  }
  ctx.strokeStyle = '#313a48';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 504);
  hctx.strokeStyle = '#f0f0f0';
  hctx.lineWidth = 4;
  hctx.strokeRect(4, 4, 248, 504);
  rctx.strokeStyle = '#404040';
  rctx.lineWidth = 4;
  rctx.strokeRect(4, 4, 248, 504);

  return {
    map: finalizeCardTexture(c),
    normalMap: createNormalMapFromHeight(hc, 2.2, 1, 1),
    roughnessMap: finalizeLinearTiled(rc, 1, 1),
    emissiveMap: finalizeCardTexture(e),
  };
}

export function createRugTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#1e242b';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#2d3742';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 228, 228);
  ctx.strokeStyle = '#394654';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, 200, 200);
  addGrimeNoise(ctx, 256, 256, 1205, 0.14, 3000);
  return finalizeCardTexture(c);
}

export function createFacadeWindowsTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.clearRect(0, 0, 512, 256);
  const rng = createRng(1313);
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 5; col++) {
      const wx = 24 + col * 98;
      const wy = 24 + row * 116;
      const lit = rng();
      // Window recess frame
      ctx.fillStyle = '#12161c';
      ctx.fillRect(wx - 4, wy - 4, 62, 86);
      if (lit > 0.72) {
        const g = ctx.createLinearGradient(wx, wy, wx, wy + 78);
        if (lit > 0.86) {
          g.addColorStop(0, '#5a7ea8');
          g.addColorStop(1, '#26384d');
        } else {
          g.addColorStop(0, '#c28342');
          g.addColorStop(1, '#4f3117');
        }
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = '#090f17';
      }
      ctx.fillRect(wx, wy, 54, 78);
      // Cross mullions
      ctx.fillStyle = '#181c22';
      ctx.fillRect(wx + 25, wy, 4, 78);
      ctx.fillRect(wx, wy + 38, 54, 4);
    }
  }
  return finalizeCardTexture(c);
}

export function createLightConeAlphaTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 6, 128, 128, 124);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.24, 'rgba(255,255,255,0.48)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.14)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return finalizeCardTexture(c);
}

export function createMistTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  const rng = createRng(1515);
  for (let i = 0; i < 16; i++) {
    const x = 64 + rng() * 128;
    const y = 78 + rng() * 100;
    const r = 42 + rng() * 58;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, 'rgba(210,224,238,0.16)');
    g.addColorStop(1, 'rgba(210,224,238,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeCardTexture(c);
}

export function createBlindProjectionTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  const slats = 11;
  for (let i = 0; i < slats; i++) {
    const y = 14 + (i / slats) * 228;
    const barH = 11;
    const g = ctx.createLinearGradient(0, y, 256, y);
    g.addColorStop(0, 'rgba(130,175,232,0)');
    g.addColorStop(0.2, 'rgba(130,175,232,0.52)');
    g.addColorStop(0.8, 'rgba(130,175,232,0.52)');
    g.addColorStop(1, 'rgba(130,175,232,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, y, 256, barH);
  }
  // Vertical edge fade
  const mask = ctx.createLinearGradient(0, 0, 0, 256);
  mask.addColorStop(0, 'rgba(0,0,0,1)');
  mask.addColorStop(0.15, 'rgba(0,0,0,0)');
  mask.addColorStop(0.82, 'rgba(0,0,0,0)');
  mask.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, 256, 256);
  ctx.globalCompositeOperation = 'source-over';
  return finalizeCardTexture(c);
}

export function createRippleRingTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(200,224,242,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(64, 64, 48, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(200,224,242,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(64, 64, 34, 0, Math.PI * 2);
  ctx.stroke();
  return finalizeCardTexture(c);
}
