export type TechniqueKey =
  | 'proceduralNoise'
  | 'normalMaps'
  | 'roughnessMap'
  | 'ambientOcclusion'
  | 'hdriSky'
  | 'softShadows'
  | 'planarReflection'
  | 'subsurfaceScattering'
  | 'particles'
  | 'volumetricLight'
  | 'motionBlur'
  | 'colorGrade';

export interface TechniqueDefinition {
  key: TechniqueKey;
  number: number;
  label: string;
  shortLabel: string;
  description: string;
}

export const TECHNIQUE_DEFS: TechniqueDefinition[] = [
  {
    key: 'proceduralNoise',
    number: 1,
    label: 'Procedural noise',
    shortLabel: 'Noise',
    description: 'Layered noise shapes snow terrain, lumpy road banks, snow tint & car/tree snow patches.',
  },
  {
    key: 'normalMaps',
    number: 2,
    label: 'Normal maps',
    shortLabel: 'Normals',
    description: 'Tyre-tread pattern pressed into snow tracks plus fine snow grain catching low light.',
  },
  {
    key: 'roughnessMap',
    number: 3,
    label: 'Roughness map',
    shortLabel: 'Roughness',
    description: 'Ice (~0.2), loose snow (0.9), rubber (0.95) — only icy patches catch the sky.',
  },
  {
    key: 'ambientOcclusion',
    number: 4,
    label: 'Ambient occlusion',
    shortLabel: 'Blue-Grey AO',
    description: 'Soft blue-grey contact darkening under the 4x4, tree bases, and inside tyre tracks.',
  },
  {
    key: 'hdriSky',
    number: 5,
    label: 'HDRI sky',
    shortLabel: 'HDRI Sky',
    description: 'Evening sky lighting (warm low sun, blue zenith, pink clouds) reflected on paint & glass.',
  },
  {
    key: 'softShadows',
    number: 6,
    label: 'Soft shadows',
    shortLabel: 'Soft Shadows',
    description: 'Long shadows from trees and 4x4 across the road, softening further from each object.',
  },
  {
    key: 'planarReflection',
    number: 7,
    label: 'Planar reflection',
    shortLabel: 'Frozen Lake',
    description: 'Frozen lake mirror rendered from below the ice with Fresnel boost, cracks & snow patches.',
  },
  {
    key: 'subsurfaceScattering',
    number: 8,
    label: 'Subsurface scattering',
    shortLabel: 'Snow SSS',
    description: 'Sunlight glows warm pink through thin snow bank tops and wraps past shadow edges.',
  },
  {
    key: 'particles',
    number: 9,
    label: 'Particles',
    shortLabel: 'Snow Spray',
    description: 'Thousands of snow grains & mist puffs thrown from every wheel with gravity and air drag.',
  },
  {
    key: 'volumetricLight',
    number: 10,
    label: 'Volumetric light',
    shortLabel: 'Volumetrics',
    description: 'Visible headlight beams in cold air, low ground haze, and sun shafts past tree silhouettes.',
  },
  {
    key: 'motionBlur',
    number: 11,
    label: 'Motion blur',
    shortLabel: 'Motion Blur',
    description: 'Streaks road and trees along velocity while keeping the lead 4x4 tack-sharp.',
  },
  {
    key: 'colorGrade',
    number: 12,
    label: 'Color grade',
    shortLabel: 'Film Grade',
    description: 'Warm highlights, blue shadows, contrast curve, bloom, soft vignette & fine film grain.',
  },
];

export type RallyToggles = Record<TechniqueKey, boolean>;

export function createAllToggles(enabled: boolean): RallyToggles {
  return {
    proceduralNoise: enabled,
    normalMaps: enabled,
    roughnessMap: enabled,
    ambientOcclusion: enabled,
    hdriSky: enabled,
    softShadows: enabled,
    planarReflection: enabled,
    subsurfaceScattering: enabled,
    particles: enabled,
    volumetricLight: enabled,
    motionBlur: enabled,
    colorGrade: enabled,
  };
}

export function countEnabledToggles(toggles: RallyToggles): number {
  let count = 0;
  for (const def of TECHNIQUE_DEFS) {
    if (toggles[def.key]) count += 1;
  }
  return count;
}

// ---------------------------------------------------------------------------
// Deterministic Procedural Noise (2D Value Noise + FBM)
// ---------------------------------------------------------------------------

export function fract(v: number): number {
  return v - Math.floor(v);
}

export function hash2D(ix: number, iz: number): number {
  const h = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return fract(h);
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function valueNoise2D(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;

  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm2D(x: number, z: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * (valueNoise2D(x * freq, z * freq) * 2 - 1);
    norm += amp;
    amp *= 0.5;
    freq *= 2.04;
  }
  return norm > 0 ? sum / norm : 0;
}

// ---------------------------------------------------------------------------
// Kashmir Mountain Road Spline & Valley Topology
// ---------------------------------------------------------------------------

export const ROAD_HALF_WIDTH = 4.4;
export const SNOW_BANK_OUTER = 9.4;
export const LAKE_CENTER_X = -18;
export const LAKE_CENTER_Z = -4;
export const LAKE_RADIUS_X = 28;
export const LAKE_RADIUS_Z = 20;
export const LAKE_LEVEL = -0.35;

export interface RoadPoint {
  t: number; // [0, 1)
  x: number;
  y: number;
  z: number;
  tx: number; // unit tangent X
  ty: number;
  tz: number; // unit tangent Z
  rx: number; // unit right vector X (tx, tz rotated +90 deg)
  rz: number; // unit right vector Z
}

export interface RoadQueryResult {
  t: number;
  distance: number;
  signedLateral: number; // +right, -left
  point: RoadPoint;
}

const LOOP_SAMPLES = 360;

/**
 * Closed scenic Kashmir mountain pass loop:
 * Passes alongside a frozen alpine lake basin near (LAKE_CENTER_X, LAKE_CENTER_Z)
 * on the left side while winding through deodar forests and wooden huts.
 */
function rawRoadPosition(t: number): { x: number; y: number; z: number } {
  const theta = t * Math.PI * 2;
  const x = 68 * Math.cos(theta) + 14 * Math.cos(2 * theta) - 6 * Math.sin(3 * theta);
  const z = 54 * Math.sin(theta) + 12 * Math.sin(2 * theta) + 5 * Math.cos(3 * theta);

  // Smooth elevation climb across the northern pass, dipping flat beside the frozen lake
  const lakeProximity = Math.exp(-((x - 16) * (x - 16) + (z + 24) * (z + 24)) / 2400);
  const mountainClimb = 2.6 * Math.sin(theta - 0.8) + 1.15 * Math.cos(2 * theta + 0.4);
  const y = Math.max(0.15, 0.35 + mountainClimb * (1 - 0.72 * lakeProximity));

  return { x, y, z };
}

const ROAD_TABLE: RoadPoint[] = (() => {
  const pts: RoadPoint[] = [];
  const eps = 1 / 2048;
  for (let i = 0; i < LOOP_SAMPLES; i++) {
    const t = i / LOOP_SAMPLES;
    const p = rawRoadPosition(t);
    const pPrev = rawRoadPosition((t - eps + 1) % 1);
    const pNext = rawRoadPosition((t + eps) % 1);
    const dx = pNext.x - pPrev.x;
    const dy = pNext.y - pPrev.y;
    const dz = pNext.z - pPrev.z;
    const len = Math.hypot(dx, dy, dz) || 1;
    const tx = dx / len;
    const ty = dy / len;
    const tz = dz / len;
    const horizLen = Math.hypot(tx, tz) || 1;
    // Right-hand perpendicular in XZ plane
    const rx = -tz / horizLen;
    const rz = tx / horizLen;
    pts.push({ t, x: p.x, y: p.y, z: p.z, tx, ty, tz, rx, rz });
  }
  return pts;
})();

export function getRoadPoint(tInput: number): RoadPoint {
  const t = fract(tInput);
  const scaled = t * LOOP_SAMPLES;
  const idx0 = Math.floor(scaled) % LOOP_SAMPLES;
  const idx1 = (idx0 + 1) % LOOP_SAMPLES;
  const frac = scaled - Math.floor(scaled);

  const a = ROAD_TABLE[idx0];
  const b = ROAD_TABLE[idx1];

  const tx = a.tx + (b.tx - a.tx) * frac;
  const ty = a.ty + (b.ty - a.ty) * frac;
  const tz = a.tz + (b.tz - a.tz) * frac;
  const len = Math.hypot(tx, ty, tz) || 1;
  const ntx = tx / len;
  const nty = ty / len;
  const ntz = tz / len;
  const hLen = Math.hypot(ntx, ntz) || 1;

  return {
    t,
    x: a.x + (b.x - a.x) * frac,
    y: a.y + (b.y - a.y) * frac,
    z: a.z + (b.z - a.z) * frac,
    tx: ntx,
    ty: nty,
    tz: ntz,
    rx: -ntz / hLen,
    rz: ntx / hLen,
  };
}

export function queryNearestRoad(x: number, z: number): RoadQueryResult {
  let bestIdx = 0;
  let bestDistSq = Infinity;
  // Coarse scan every 4 samples then local refine
  for (let i = 0; i < LOOP_SAMPLES; i += 4) {
    const p = ROAD_TABLE[i];
    const dx = x - p.x;
    const dz = z - p.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestIdx = i;
    }
  }

  let refinedIdx = bestIdx;
  let refinedDistSq = bestDistSq;
  for (let offset = -5; offset <= 5; offset++) {
    const idx = (bestIdx + offset + LOOP_SAMPLES) % LOOP_SAMPLES;
    const p = ROAD_TABLE[idx];
    const dx = x - p.x;
    const dz = z - p.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < refinedDistSq) {
      refinedDistSq = d2;
      refinedIdx = idx;
    }
  }

  const p = ROAD_TABLE[refinedIdx];
  // Project onto local tangent segment for sub-sample precision
  const dx = x - p.x;
  const dz = z - p.z;
  const along = dx * p.tx + dz * p.tz;
  const approxLoopCircumference = 420;
  const tRefined = fract(p.t + along / approxLoopCircumference);
  const exact = getRoadPoint(tRefined);
  const ex = x - exact.x;
  const ez = z - exact.z;
  const signedLateral = ex * exact.rx + ez * exact.rz;
  const distance = Math.hypot(ex, ez);

  return {
    t: tRefined,
    distance,
    signedLateral,
    point: exact,
  };
}

/** Normalized distance from frozen lake basin (< 1 is inside the frozen lake). */
export function lakeNormDistance(x: number, z: number): number {
  const lx = (x - LAKE_CENTER_X) / LAKE_RADIUS_X;
  const lz = (z - LAKE_CENTER_Z) / LAKE_RADIUS_Z;
  // Slight organic kidney curve
  const warp = 0.08 * Math.sin(x * 0.09 + 0.5) + 0.06 * Math.cos(z * 0.11);
  return Math.hypot(lx, lz) + warp;
}

export interface TerrainHeightSample {
  flatY: number;
  noiseDeltaY: number;
  roadBlend: number; // 1 = center of road, 0 = outside road corridor
  bankMask: number; // 0..1 snow bank intensity along road edges
  lakeMask: number; // 1 = inside frozen lake depression
  snowVariation: number; // -1..1 procedural snow tint variation
}

export function sampleTerrain(x: number, z: number): TerrainHeightSample {
  const road = queryNearestRoad(x, z);
  const absLat = Math.abs(road.signedLateral);
  const lakeD = lakeNormDistance(x, z);

  // Road mask (smooth crown inside +/- ROAD_HALF_WIDTH)
  const roadBlend = 1 - smoothstep(ROAD_HALF_WIDTH - 0.85, ROAD_HALF_WIDTH + 0.5, absLat);

  // Ploughed snow bank ridge along both shoulders of the road (excluding lake shore)
  const bankCenter = ROAD_HALF_WIDTH + 1.55;
  const bankShape = Math.exp(-Math.pow((absLat - bankCenter) / 1.95, 2));
  const lakeSuppress = smoothstep(0.95, 1.32, lakeD);
  const bankMask = bankShape * lakeSuppress;

  // Frozen lake basin depression
  const lakeMask = 1 - smoothstep(0.82, 1.16, lakeD);

  // Broad valley & towering Himalayan snow peaks beyond the road loop
  const distOrigin = Math.hypot(x, z);
  const valleyBowl = Math.pow(Math.max(0, (distOrigin - 74) / 68), 1.55) * 44;
  const meadowRoll = 1.6 * Math.sin(x * 0.045) * Math.cos(z * 0.04) + 1.1 * Math.cos((x + z) * 0.025);

  const rawGround =
    road.point.y * roadBlend +
    (road.point.y * 0.55 + meadowRoll + valleyBowl) * (1 - roadBlend);

  const flatBankLift = bankMask * 1.15;
  const lakeDepthY = LAKE_LEVEL - 1.65;
  const flatY = (rawGround + flatBankLift) * (1 - lakeMask) + lakeDepthY * lakeMask;

  // Layered procedural noise (applied when Prompt 1: Procedural noise is ON)
  const macroNoise = fbm2D(x * 0.032, z * 0.032, 4);
  const driftNoise = fbm2D(x * 0.14 + 19.3, z * 0.14 - 7.1, 3);
  const lumpNoise = fbm2D(x * 0.42 - 4.2, z * 0.42 + 11.7, 2);

  // Keep road driving surface relatively smooth, plough lumpy snow banks on edges, sculpt ridged peaks
  const offRoadFactor = 1 - roadBlend * 0.92;
  const peakFactor = Math.max(0, (distOrigin - 72) / 56);
  const bankLumps = bankMask * (0.65 + 0.85 * (driftNoise * 0.5 + 0.5) + 0.45 * lumpNoise);
  const ridgeBoost = (1 - Math.abs(macroNoise)) * peakFactor * 16.0;
  const terrainSculpt =
    offRoadFactor *
    (macroNoise * (2.2 + peakFactor * 14.0) + ridgeBoost + driftNoise * 0.75 + lumpNoise * 0.22);

  const noiseDeltaY = (bankLumps + terrainSculpt) * (1 - lakeMask * 0.95);
  const snowVariation = fbm2D(x * 0.085 + 31.1, z * 0.085 + 5.7, 3);

  return {
    flatY,
    noiseDeltaY,
    roadBlend,
    bankMask,
    lakeMask,
    snowVariation,
  };
}

// ---------------------------------------------------------------------------
// 4x4 Vehicle Kinematics & Steering
// ---------------------------------------------------------------------------

export interface RallyInputState {
  throttle: number; // -1..1
  steer: number; // -1..1 (negative = left, positive = right)
  brake: boolean;
}

export interface RallyVehicleState {
  t: number; // loop progress [0, 1)
  lateralOffset: number; // -2.4 .. 2.4 meters from road center
  speed: number; // meters / sec
  steerAngle: number; // radians visual front wheel angle
  headingOffset: number; // radians relative to road tangent
  wheelSpin: number; // radians
  bodyRoll: number; // radians
  bodyPitch: number; // radians
  autoPilot: boolean;
}

export function createInitialVehicleState(): RallyVehicleState {
  return {
    t: 0.56, // Scenic bend overlooking the frozen lake, deodar trees, hut, snow peaks & low evening sun
    lateralOffset: 0.45,
    speed: 13.5,
    steerAngle: 0,
    headingOffset: 0,
    wheelSpin: 0,
    bodyRoll: 0,
    bodyPitch: 0,
    autoPilot: true,
  };
}

export function stepRallyVehicle(
  state: RallyVehicleState,
  input: RallyInputState,
  dtRaw: number
): RallyVehicleState {
  const dt = Math.min(0.05, Math.max(0.001, dtRaw));
  const maxSpeed = 24;
  const cruiseTarget = 14.5;

  let nextSpeed = state.speed;
  const hasThrottle = Math.abs(input.throttle) > 0.05;
  const hasSteer = Math.abs(input.steer) > 0.05;

  if (input.brake) {
    nextSpeed = Math.max(0, nextSpeed - 26 * dt);
  } else if (hasThrottle) {
    nextSpeed = Math.max(-6, Math.min(maxSpeed, nextSpeed + input.throttle * 14 * dt));
  } else if (state.autoPilot) {
    nextSpeed += (cruiseTarget - nextSpeed) * Math.min(1, dt * 2.2);
  } else {
    // Natural snow rolling drag
    nextSpeed *= Math.max(0, 1 - dt * 1.15);
  }

  const targetSteer = hasSteer
    ? input.steer * 0.42
    : state.autoPilot
    ? Math.sin(state.t * Math.PI * 6) * 0.07
    : 0;
  const steerAngle = state.steerAngle + (targetSteer - state.steerAngle) * Math.min(1, dt * 8);

  // Lateral drift & bank containment
  const lateralVelocity = steerAngle * Math.abs(nextSpeed) * 0.55;
  let lateralOffset = state.lateralOffset + lateralVelocity * dt;
  if (state.autoPilot && !hasSteer) {
    // Gently hug an exciting rally line near center-right
    const desiredLine = 0.55 * Math.sin(state.t * Math.PI * 4);
    lateralOffset += (desiredLine - lateralOffset) * Math.min(1, dt * 1.5);
  }
  const maxLateral = ROAD_HALF_WIDTH - 1.55;
  lateralOffset = Math.max(-maxLateral, Math.min(maxLateral, lateralOffset));

  const loopMeters = 420;
  const t = fract(state.t + (nextSpeed * dt) / loopMeters);
  const wheelRadius = 0.44;
  const wheelSpin = state.wheelSpin + (nextSpeed * dt) / wheelRadius;

  const targetHeading = steerAngle * 0.48;
  const headingOffset = state.headingOffset + (targetHeading - state.headingOffset) * Math.min(1, dt * 7);

  const accel = (nextSpeed - state.speed) / dt;
  const targetPitch = Math.max(-0.07, Math.min(0.07, -accel * 0.004));
  const targetRoll = Math.max(-0.1, Math.min(0.1, -steerAngle * (nextSpeed / maxSpeed) * 0.22));
  const bodyPitch = state.bodyPitch + (targetPitch - state.bodyPitch) * Math.min(1, dt * 6);
  const bodyRoll = state.bodyRoll + (targetRoll - state.bodyRoll) * Math.min(1, dt * 6);

  return {
    ...state,
    t,
    lateralOffset,
    speed: nextSpeed,
    steerAngle,
    headingOffset,
    wheelSpin,
    bodyRoll,
    bodyPitch,
  };
}
