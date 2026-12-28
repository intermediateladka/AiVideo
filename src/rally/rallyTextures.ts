import * as THREE from 'three';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface RallyTexturePack {
  hdriSkyTexture: THREE.CanvasTexture;
  snowGrainNormalMap: THREE.DataTexture;
  tyreTreadNormalMap: THREE.DataTexture;
  snowRoughnessMap: THREE.DataTexture;
  lakeCrackTexture: THREE.CanvasTexture;
  lakeSnowPatchTexture: THREE.CanvasTexture;
  aoDiscTexture: THREE.CanvasTexture;
  snowGrainSprite: THREE.CanvasTexture;
  snowPuffSprite: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Procedural equirectangular evening Kashmir sky (Prompt 5):
 * Low warm sun ahead, deep crisp blue zenith overhead, rose-pink clouds.
 */
function createEveningHdriTexture(): THREE.CanvasTexture {
  const width = 1024;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Vertical sky gradient: zenith blue -> dusk violet-rose -> golden horizon -> snowy valley bounce
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0.0, '#163567');
  skyGrad.addColorStop(0.24, '#2a5899');
  skyGrad.addColorStop(0.42, '#7d6e9d');
  skyGrad.addColorStop(0.49, '#f3a188');
  skyGrad.addColorStop(0.54, '#ffd7a8');
  skyGrad.addColorStop(0.62, '#627999');
  skyGrad.addColorStop(1.0, '#36465f');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // Low warm setting sun ahead (+X/+Z azimuth around u=0.52, v=0.49)
  const sunX = width * 0.52;
  const sunY = height * 0.495;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 210);
  sunGlow.addColorStop(0.0, 'rgba(255, 248, 224, 1.0)');
  sunGlow.addColorStop(0.08, 'rgba(255, 206, 134, 0.96)');
  sunGlow.addColorStop(0.28, 'rgba(255, 146, 114, 0.55)');
  sunGlow.addColorStop(0.65, 'rgba(235, 128, 165, 0.18)');
  sunGlow.addColorStop(1.0, 'rgba(235, 128, 165, 0.0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, width, height);

  // Pink evening cloud ribbons across upper-mid sky
  const rand = mulberry32(4219);
  for (let i = 0; i < 65; i++) {
    const cx = rand() * width;
    const cy = height * (0.21 + rand() * 0.25);
    const rx = 55 + rand() * 140;
    const ry = 8 + rand() * 18;
    const nearSun = Math.exp(-Math.pow((cx - sunX) / 280, 2));
    const r = Math.round(232 + 23 * nearSun);
    const g = Math.round(138 + 48 * nearSun);
    const b = Math.round(166 - 24 * nearSun);
    const alpha = 0.08 + rand() * 0.14;
    const cg = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
    cg.addColorStop(0, `rgba(${r},${g},${b},${alpha})`);
    cg.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Normal map encoding heightfield -> RGB tangent-space normal (NoColorSpace).
 */
function heightToNormalDataTexture(
  size: number,
  heightFn: (u: number, v: number) => number,
  strength: number
): THREE.DataTexture {
  const heights = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      heights[y * size + x] = heightFn(x / size, y / size);
    }
  }

  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const dX = (heights[y * size + xp] - heights[y * size + xm]) * strength;
      const dY = (heights[yp * size + x] - heights[ym * size + x]) * strength;

      let nx = -dX;
      let ny = -dY;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * size + x) * 4;
      data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSnowGrainNormalMap(): THREE.DataTexture {
  const rand = mulberry32(9912);
  const grid = 128;
  const field = new Float32Array(grid * grid);
  for (let i = 0; i < field.length; i++) {
    field[i] = rand();
  }
  const sampleBilinear = (u: number, v: number) => {
    const fx = ((u % 1) + 1) % 1 * grid;
    const fy = ((v % 1) + 1) % 1 * grid;
    const x0 = Math.floor(fx) % grid;
    const y0 = Math.floor(fy) % grid;
    const x1 = (x0 + 1) % grid;
    const y1 = (y0 + 1) % grid;
    const tx = fx - Math.floor(fx);
    const ty = fy - Math.floor(fy);
    const a = field[y0 * grid + x0];
    const b = field[y0 * grid + x1];
    const c = field[y1 * grid + x0];
    const d = field[y1 * grid + x1];
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  };

  return heightToNormalDataTexture(
    256,
    (u, v) =>
      sampleBilinear(u * 2, v * 2) * 0.55 +
      sampleBilinear(u * 5, v * 5) * 0.3 +
      Math.sin(u * Math.PI * 4) * 0.08,
    2.6
  );
}

/**
 * Tyre-tread pattern pressed into snow (chevron lugs + compacted rut shoulders).
 */
function createTyreTreadNormalMap(): THREE.DataTexture {
  return heightToNormalDataTexture(
    256,
    (u, v) => {
      // Twin chevron tread pattern across tile width u in [0,1]
      const chevronOffset = Math.abs(u - 0.5) * 1.4;
      const lugWave = Math.sin((v * 14 + chevronOffset) * Math.PI * 2);
      const centerGroove = Math.exp(-Math.pow((u - 0.5) / 0.09, 2)) * 0.5;
      const shoulderRim = Math.exp(-Math.pow((Math.abs(u - 0.5) - 0.38) / 0.08, 2)) * 0.4;
      const treadMask = 1 - Math.max(0, (Math.abs(u - 0.5) - 0.36) / 0.14);
      const fine = Math.sin(u * 40) * Math.cos(v * 64) * 0.08;
      return -Math.max(0, treadMask) * (0.45 + 0.38 * lugWave) - centerGroove + shoulderRim + fine;
    },
    3.6
  );
}

/**
 * Roughness map (Prompt 3):
 * Glazed ice patches ~0.20 (dark channels) vs loose snow ~0.90 (bright channels).
 */
function createSnowRoughnessMap(): THREE.DataTexture {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  const rand = mulberry32(3021);
  const cell = 32;
  const nGrid = new Float32Array(cell * cell);
  for (let i = 0; i < nGrid.length; i++) nGrid[i] = rand();

  const noise = (u: number, v: number) => {
    const fx = u * cell;
    const fy = v * cell;
    const x0 = Math.floor(fx) % cell;
    const y0 = Math.floor(fy) % cell;
    const x1 = (x0 + 1) % cell;
    const y1 = (y0 + 1) % cell;
    const tx = fx - Math.floor(fx);
    const ty = fy - Math.floor(fy);
    const a = nGrid[y0 * cell + x0];
    const b = nGrid[y0 * cell + x1];
    const c = nGrid[y1 * cell + x0];
    const d = nGrid[y1 * cell + x1];
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const patch = noise(u, v) * 0.7 + noise((u * 2.3) % 1, (v * 2.3) % 1) * 0.3;
      // Smooth icy puddles (~0.20) in ~28% of patches, loose snow (~0.90) elsewhere
      const iceT = Math.max(0, Math.min(1, (patch - 0.56) / 0.16));
      const rough = 0.9 - iceT * 0.7; // 0.90 snow -> 0.20 ice
      const byte = Math.round(rough * 255);
      const idx = (y * size + x) * 4;
      data[idx] = byte;
      data[idx + 1] = byte;
      data[idx + 2] = byte;
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Crisp branching white ice fractures for the frozen lake (Prompt 7).
 */
function createLakeCrackTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const rand = mulberry32(7104);
  ctx.lineCap = 'round';

  for (let i = 0; i < 34; i++) {
    let x = rand() * size;
    let y = rand() * size;
    let angle = rand() * Math.PI * 2;
    const steps = 10 + Math.floor(rand() * 14);
    ctx.strokeStyle = `rgba(235, 246, 255, ${0.32 + rand() * 0.45})`;
    ctx.lineWidth = 0.9 + rand() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < steps; s++) {
      angle += (rand() - 0.5) * 0.9;
      const len = 10 + rand() * 18;
      x += Math.cos(angle) * len;
      y += Math.sin(angle) * len;
      ctx.lineTo(x, y);
      if (rand() < 0.25) {
        ctx.moveTo(x, y);
        const bAng = angle + (rand() > 0.5 ? 0.65 : -0.65);
        ctx.lineTo(x + Math.cos(bAng) * 16, y + Math.sin(bAng) * 16);
        ctx.moveTo(x, y);
      }
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Thin wind-swept snow patches drifting across the frozen lake surface.
 */
function createLakeSnowPatchTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const rand = mulberry32(8832);
  for (let i = 0; i < 48; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rx = 22 + rand() * 55;
    const ry = 8 + rand() * 20;
    const rot = rand() * 0.5 - 0.25;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
    const alpha = 0.28 + rand() * 0.38;
    g.addColorStop(0, `rgba(241, 246, 255, ${alpha})`);
    g.addColorStop(0.55, `rgba(222, 234, 249, ${alpha * 0.55})`);
    g.addColorStop(1, 'rgba(222, 234, 249, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft blue-grey contact AO shadow disc (Prompt 4: never black!).
 */
function createBlueGreyAoDiscTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(58, 78, 108, 0.84)');
  g.addColorStop(0.45, 'rgba(72, 95, 130, 0.52)');
  g.addColorStop(0.78, 'rgba(88, 112, 148, 0.16)');
  g.addColorStop(1, 'rgba(88, 112, 148, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSoftParticleTexture(coreAlpha: number, radiusFalloff: number): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  g.addColorStop(0, `rgba(255, 255, 255, ${coreAlpha})`);
  g.addColorStop(radiusFalloff, `rgba(236, 244, 255, ${coreAlpha * 0.55})`);
  g.addColorStop(1, 'rgba(220, 234, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createRallyTexturePack(): RallyTexturePack {
  const hdriSkyTexture = createEveningHdriTexture();
  const snowGrainNormalMap = createSnowGrainNormalMap();
  const tyreTreadNormalMap = createTyreTreadNormalMap();
  const snowRoughnessMap = createSnowRoughnessMap();
  const lakeCrackTexture = createLakeCrackTexture();
  const lakeSnowPatchTexture = createLakeSnowPatchTexture();
  const aoDiscTexture = createBlueGreyAoDiscTexture();
  const snowGrainSprite = createSoftParticleTexture(0.95, 0.35);
  const snowPuffSprite = createSoftParticleTexture(0.32, 0.45);

  return {
    hdriSkyTexture,
    snowGrainNormalMap,
    tyreTreadNormalMap,
    snowRoughnessMap,
    lakeCrackTexture,
    lakeSnowPatchTexture,
    aoDiscTexture,
    snowGrainSprite,
    snowPuffSprite,
    dispose: () => {
      hdriSkyTexture.dispose();
      snowGrainNormalMap.dispose();
      tyreTreadNormalMap.dispose();
      snowRoughnessMap.dispose();
      lakeCrackTexture.dispose();
      lakeSnowPatchTexture.dispose();
      aoDiscTexture.dispose();
      snowGrainSprite.dispose();
      snowPuffSprite.dispose();
    },
  };
}
