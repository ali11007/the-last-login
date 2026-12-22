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
