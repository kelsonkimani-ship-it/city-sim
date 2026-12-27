import * as THREE from 'three';

export interface ProceduralTexturePack {
  grassTile: THREE.CanvasTexture;
  sandTile: THREE.CanvasTexture;
  plazaTile: THREE.CanvasTexture;
  roadTextures: Map<number, THREE.CanvasTexture>;
  windowResDay: THREE.CanvasTexture;
  windowResEmissive: THREE.CanvasTexture;
  windowComDay: THREE.CanvasTexture;
  windowComEmissive: THREE.CanvasTexture;
  windowIndDay: THREE.CanvasTexture;
  windowIndEmissive: THREE.CanvasTexture;
  roofTile: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  warningRoad: THREE.CanvasTexture;
  warningPower: THREE.CanvasTexture;
  warningWater: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(size: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return { canvas, ctx };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  srgb = true,
  repeat = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, anisotropy);
  if (repeat !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
  }
  tex.needsUpdate = true;
  return tex;
}

/** Deterministic subtle grain so textures feel handcrafted and tactile */
function drawGrain(
  ctx: CanvasRenderingContext2D,
  size: number,
  count: number,
  lightAlpha: number,
  darkAlpha: number,
  seedOffset = 0,
): void {
  let s = 1234567 + seedOffset * 913;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < count; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.8 + rand() * 2.2;
    ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${lightAlpha})` : `rgba(20,32,20,${darkAlpha})`;
    ctx.fillRect(x, y, r, r);
  }
}

function createRoadTexture(mask: number, anisotropy: number): THREE.CanvasTexture {
  const S = 256;
  const { canvas, ctx } = makeCanvas(S);

  // Sidewalk concrete base
  ctx.fillStyle = '#d8d4cb';
  ctx.fillRect(0, 0, S, S);
  drawGrain(ctx, S, 420, 0.08, 0.05, mask + 3);

  // Sidewalk tile seams
  ctx.strokeStyle = 'rgba(120,115,105,0.22)';
  ctx.lineWidth = 2;
  for (let p = 32; p < S; p += 32) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, S);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(S, p);
    ctx.stroke();
  }

  const N = (mask & 1) !== 0; // -Z (top of canvas)
  const E = (mask & 2) !== 0; // +X (right)
  const S_ = (mask & 4) !== 0; // +Z (bottom)
  const W = (mask & 8) !== 0; // -X (left)

  const roadMin = 48;
  const roadW = S - roadMin * 2; // 160
  const center = S / 2;

  // Curb shadow border
  const drawRoadShape = (pad: number, color: string) => {
    ctx.fillStyle = color;
    const x0 = roadMin - pad;
    const w = roadW + pad * 2;
    // Center square
    ctx.fillRect(x0, x0, w, w);
    if (N) ctx.fillRect(x0, 0, w, roadMin + 4);
    if (S_) ctx.fillRect(x0, S - roadMin - 4, w, roadMin + 4);
    if (W) ctx.fillRect(0, x0, roadMin + 4, w);
    if (E) ctx.fillRect(S - roadMin - 4, x0, roadMin + 4, w);
  };

  // Raised curb edge
  drawRoadShape(8, '#b5b0a5');
  drawRoadShape(4, '#e5e2d9');
  // Asphalt roadbed
  drawRoadShape(0, '#444b54');

  // Subtle asphalt aggregate texture
  ctx.save();
  ctx.beginPath();
  ctx.rect(roadMin, roadMin, roadW, roadW);
  if (N) ctx.rect(roadMin, 0, roadW, roadMin);
  if (S_) ctx.rect(roadMin, S - roadMin, roadW, roadMin);
  if (W) ctx.rect(0, roadMin, roadMin, roadW);
  if (E) ctx.rect(S - roadMin, roadMin, roadMin, roadW);
  ctx.clip();
  drawGrain(ctx, S, 700, 0.05, 0.07, mask * 17 + 11);

  // Subtle tire wear tracks along straights
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 14;
  if (N || S_) {
    ctx.beginPath();
    ctx.moveTo(center - 38, N ? 0 : center);
    ctx.lineTo(center - 38, S_ ? S : center);
    ctx.moveTo(center + 38, N ? 0 : center);
    ctx.lineTo(center + 38, S_ ? S : center);
    ctx.stroke();
  }
  if (W || E) {
    ctx.beginPath();
    ctx.moveTo(W ? 0 : center, center - 38);
    ctx.lineTo(E ? S : center, center - 38);
    ctx.moveTo(W ? 0 : center, center + 38);
    ctx.lineTo(E ? S : center, center + 38);
    ctx.stroke();
  }

  // Crisp lane markings
  const connCount = (N ? 1 : 0) + (E ? 1 : 0) + (S_ ? 1 : 0) + (W ? 1 : 0);
  const drawCrosswalk = (dir: 'N' | 'E' | 'S' | 'W') => {
    ctx.fillStyle = 'rgba(242,240,234,0.88)';
    for (let i = -3; i <= 3; i++) {
      const offset = i * 20;
      if (dir === 'N') ctx.fillRect(center + offset - 6, roadMin - 24, 12, 22);
      if (dir === 'S') ctx.fillRect(center + offset - 6, S - roadMin + 2, 12, 22);
      if (dir === 'W') ctx.fillRect(roadMin - 24, center + offset - 6, 22, 12);
      if (dir === 'E') ctx.fillRect(S - roadMin + 2, center + offset - 6, 22, 12);
    }
  };

  if (connCount >= 3) {
    if (N) drawCrosswalk('N');
    if (S_) drawCrosswalk('S');
    if (E) drawCrosswalk('E');
    if (W) drawCrosswalk('W');
  } else {
    // Dashed cream-amber center dashes
    ctx.strokeStyle = '#f0dfb4';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.setLineDash([18, 16]);
    if (N) {
      ctx.beginPath();
      ctx.moveTo(center, 0);
      ctx.lineTo(center, connCount === 2 ? center : center - 8);
      ctx.stroke();
    }
    if (S_) {
      ctx.beginPath();
      ctx.moveTo(center, S);
      ctx.lineTo(center, connCount === 2 ? center : center + 8);
      ctx.stroke();
    }
    if (W) {
      ctx.beginPath();
      ctx.moveTo(0, center);
      ctx.lineTo(connCount === 2 ? center : center - 8, center);
      ctx.stroke();
    }
    if (E) {
      ctx.beginPath();
      ctx.moveTo(S, center);
      ctx.lineTo(connCount === 2 ? center : center + 8, center);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  ctx.restore();

  return finalizeTexture(canvas, anisotropy, true, 1);
}

function createWindowTextures(
  anisotropy: number,
  style: 'res' | 'com' | 'ind',
): { day: THREE.CanvasTexture; emissive: THREE.CanvasTexture } {
  const S = 256;
  const day = makeCanvas(S);
  const em = makeCanvas(S);

  const wallColor =
    style === 'res' ? '#efe7d8' : style === 'com' ? '#d7e2ea' : '#cfd3d6';
  day.ctx.fillStyle = wallColor;
  day.ctx.fillRect(0, 0, S, S);
  drawGrain(day.ctx, S, 360, 0.05, 0.04, style === 'res' ? 1 : style === 'com' ? 2 : 3);

  em.ctx.fillStyle = '#000000';
  em.ctx.fillRect(0, 0, S, S);

  const cols = style === 'com' ? 6 : style === 'ind' ? 4 : 4;
  const rows = style === 'com' ? 8 : style === 'ind' ? 3 : 4;
  const cellW = S / cols;
  const cellH = S / rows;

  let seed = style === 'res' ? 17 : style === 'com' ? 53 : 97;
  const rand = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let r = 0; r < rows; r++) {
    // Subtle floor band on commercial towers
    if (style === 'com') {
      day.ctx.fillStyle = 'rgba(72,96,118,0.16)';
      day.ctx.fillRect(0, r * cellH, S, 5);
    }
    for (let c = 0; c < cols; c++) {
      const padX = style === 'com' ? 5 : style === 'ind' ? 10 : 12;
      const padY = style === 'com' ? 7 : style === 'ind' ? 18 : 14;
      const x = c * cellW + padX;
      const y = r * cellH + padY;
      const w = cellW - padX * 2;
      const h = cellH - padY * 2;

      // Window frame
      day.ctx.fillStyle = style === 'com' ? '#4f6478' : '#736d63';
      day.ctx.fillRect(x - 2, y - 2, w + 4, h + 4);

      // Glazing gradient
      const grad = day.ctx.createLinearGradient(x, y, x, y + h);
      if (style === 'com') {
        grad.addColorStop(0, '#7cb2d6');
        grad.addColorStop(1, '#3b6485');
      } else if (style === 'ind') {
        grad.addColorStop(0, '#9fb0ba');
        grad.addColorStop(1, '#586975');
      } else {
        grad.addColorStop(0, '#6a96b8');
        grad.addColorStop(1, '#354f66');
      }
      day.ctx.fillStyle = grad;
      day.ctx.fillRect(x, y, w, h);

      // Crisp mullion
      day.ctx.fillStyle = 'rgba(255,255,255,0.22)';
      day.ctx.fillRect(x + w * 0.5 - 1, y, 2, h);

      // Warm dusk emissive mask for most windows
      const litChance = style === 'com' ? 0.68 : style === 'ind' ? 0.45 : 0.62;
      if (rand() < litChance) {
        em.ctx.fillStyle =
          style === 'com' ? '#ffe0a3' : style === 'ind' ? '#ffd088' : '#ffcb7a';
        em.ctx.fillRect(x, y, w, h);
      }
    }
  }

  return {
    day: finalizeTexture(day.canvas, anisotropy, true, 1),
    emissive: finalizeTexture(em.canvas, anisotropy, true, 1),
  };
}

function createWarningIcon(
  anisotropy: number,
  bg: string,
  drawGlyph: (ctx: CanvasRenderingContext2D) => void,
): THREE.CanvasTexture {
  const S = 128;
  const { canvas, ctx } = makeCanvas(S);
  ctx.clearRect(0, 0, S, S);

  // Soft shadow
  ctx.fillStyle = 'rgba(15,24,34,0.25)';
  ctx.beginPath();
  ctx.arc(64, 68, 46, 0, Math.PI * 2);
  ctx.fill();

  // Crisp badge disc
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(64, 62, 46, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.stroke();

  drawGlyph(ctx);

  return finalizeTexture(canvas, anisotropy, true, 1);
}

export function createProceduralTextures(anisotropy: number): ProceduralTexturePack {
  // Grass tile
  const grass = makeCanvas(128);
  grass.ctx.fillStyle = '#7dad68';
  grass.ctx.fillRect(0, 0, 128, 128);
  drawGrain(grass.ctx, 128, 520, 0.08, 0.06, 101);
  // Subtle mow/lot border edge
  grass.ctx.strokeStyle = 'rgba(65, 98, 52, 0.14)';
  grass.ctx.lineWidth = 2;
  grass.ctx.strokeRect(1, 1, 126, 126);
  const grassTile = finalizeTexture(grass.canvas, anisotropy, true, 1);

  // Sand / waterfront tile
  const sand = makeCanvas(128);
  sand.ctx.fillStyle = '#ded1ad';
  sand.ctx.fillRect(0, 0, 128, 128);
  drawGrain(sand.ctx, 128, 480, 0.09, 0.05, 202);
  const sandTile = finalizeTexture(sand.canvas, anisotropy, true, 1);

  // Plaza / concrete base
  const plaza = makeCanvas(128);
  plaza.ctx.fillStyle = '#e5e1d8';
  plaza.ctx.fillRect(0, 0, 128, 128);
  drawGrain(plaza.ctx, 128, 300, 0.06, 0.05, 303);
  plaza.ctx.strokeStyle = 'rgba(130,124,112,0.22)';
  plaza.ctx.lineWidth = 2;
  for (let p = 0; p <= 128; p += 32) {
    plaza.ctx.beginPath();
    plaza.ctx.moveTo(p, 0);
    plaza.ctx.lineTo(p, 128);
    plaza.ctx.stroke();
    plaza.ctx.beginPath();
    plaza.ctx.moveTo(0, p);
    plaza.ctx.lineTo(128, p);
    plaza.ctx.stroke();
  }
  const plazaTile = finalizeTexture(plaza.canvas, anisotropy, true, 1);

  // Roof tile texture
  const roof = makeCanvas(128);
  roof.ctx.fillStyle = '#c26142';
  roof.ctx.fillRect(0, 0, 128, 128);
  roof.ctx.fillStyle = 'rgba(80,25,12,0.16)';
  for (let y = 0; y < 128; y += 16) {
    roof.ctx.fillRect(0, y, 128, 3);
  }
  drawGrain(roof.ctx, 128, 220, 0.07, 0.06, 404);
  const roofTile = finalizeTexture(roof.canvas, anisotropy, true, 2);

  // Contact shadow disc
  const sh = makeCanvas(128);
  const shGrad = sh.ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  shGrad.addColorStop(0, 'rgba(18, 28, 24, 0.34)');
  shGrad.addColorStop(0.65, 'rgba(18, 28, 24, 0.14)');
  shGrad.addColorStop(1, 'rgba(18, 28, 24, 0)');
  sh.ctx.fillStyle = shGrad;
  sh.ctx.fillRect(0, 0, 128, 128);
  const contactShadow = finalizeTexture(sh.canvas, anisotropy, true, 1);

  // Road masks 0..15
  const roadTextures = new Map<number, THREE.CanvasTexture>();
  for (let mask = 0; mask < 16; mask++) {
    roadTextures.set(mask, createRoadTexture(mask, anisotropy));
  }

  const resWin = createWindowTextures(anisotropy, 'res');
  const comWin = createWindowTextures(anisotropy, 'com');
  const indWin = createWindowTextures(anisotropy, 'ind');

  const warningRoad = createWarningIcon(anisotropy, '#c44d38', (ctx) => {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(46, 86);
    ctx.lineTo(54, 38);
    ctx.moveTo(82, 86);
    ctx.lineTo(74, 38);
    ctx.stroke();
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(64, 84);
    ctx.lineTo(64, 40);
    ctx.stroke();
  });

  const warningPower = createWarningIcon(anisotropy, '#d99518', (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(69, 32);
    ctx.lineTo(44, 67);
    ctx.lineTo(62, 67);
    ctx.lineTo(57, 92);
    ctx.lineTo(84, 56);
    ctx.lineTo(66, 56);
    ctx.closePath();
    ctx.fill();
  });

  const warningWater = createWarningIcon(anisotropy, '#2187b3', (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(64, 32);
    ctx.bezierCurveTo(86, 58, 88, 72, 88, 75);
    ctx.arc(64, 72, 24, 0, Math.PI, false);
    ctx.bezierCurveTo(40, 72, 42, 58, 64, 32);
    ctx.fill();
  });

  const all: THREE.Texture[] = [
    grassTile,
    sandTile,
    plazaTile,
    roofTile,
    contactShadow,
    resWin.day,
    resWin.emissive,
    comWin.day,
    comWin.emissive,
    indWin.day,
    indWin.emissive,
    warningRoad,
    warningPower,
    warningWater,
    ...roadTextures.values(),
  ];

  return {
    grassTile,
    sandTile,
    plazaTile,
    roadTextures,
    windowResDay: resWin.day,
    windowResEmissive: resWin.emissive,
    windowComDay: comWin.day,
    windowComEmissive: comWin.emissive,
    windowIndDay: indWin.day,
    windowIndEmissive: indWin.emissive,
    roofTile,
    contactShadow,
    warningRoad,
    warningPower,
    warningWater,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
