import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TECHNIQUE_DEFS,
  countEnabledToggles,
  createAllToggles,
  createInitialVehicleState,
  fbm2D,
  getRoadPoint,
  lakeNormDistance,
  queryNearestRoad,
  sampleTerrain,
  stepRallyVehicle,
} from './rallyLogic.ts';

test('all 12 prompt techniques are registered cleanly', () => {
  assert.equal(TECHNIQUE_DEFS.length, 12);
  const numbers = TECHNIQUE_DEFS.map((d) => d.number);
  assert.deepEqual(numbers, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);

  const allOn = createAllToggles(true);
  assert.equal(countEnabledToggles(allOn), 12);

  const allOff = createAllToggles(false);
  assert.equal(countEnabledToggles(allOff), 0);
});

test('procedural fbm2D noise is deterministic and bounded', () => {
  const a = fbm2D(12.4, -7.8, 4);
  const b = fbm2D(12.4, -7.8, 4);
  assert.equal(a, b);
  assert.ok(a >= -1.1 && a <= 1.1);
});

test('road loop is continuous and lake basin stays flat inside radius', () => {
  const p0 = getRoadPoint(0);
  const pWrap = getRoadPoint(0.9999);
  const wrapDist = Math.hypot(p0.x - pWrap.x, p0.z - pWrap.z);
  assert.ok(wrapDist < 0.5, `Expected closed road wrap, got ${wrapDist}`);

  const roadQuery = queryNearestRoad(p0.x + p0.rx * 2.0, p0.z + p0.rz * 2.0);
  assert.ok(Math.abs(roadQuery.signedLateral - 2.0) < 0.6);

  const lakeSample = sampleTerrain(-18, -4);
  assert.ok(lakeNormDistance(-18, -4) < 0.4);
  assert.ok(lakeSample.lakeMask > 0.8);
});

test('4x4 kinematics clamp lateral offset inside snow banks and accelerate with throttle', () => {
  let state = createInitialVehicleState();
  state.autoPilot = false;
  state.speed = 4;

  for (let i = 0; i < 40; i++) {
    state = stepRallyVehicle(state, { throttle: 1, steer: 1, brake: false }, 0.03);
  }

  assert.ok(state.speed > 10);
  assert.ok(Math.abs(state.lateralOffset) <= 3.0);
  assert.ok(state.wheelSpin > 0);
});
