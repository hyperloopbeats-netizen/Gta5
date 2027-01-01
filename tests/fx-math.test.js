const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./load');

const { FXM } = load('fx-math.js', ['FXM']);
/* values made inside the sandbox have its own Object and Array, so compare them as plain data */
const plain = v => JSON.parse(JSON.stringify(v));

test('every gun but fists and grenades has its own tracer colour and muzzle blast', () => {
  const colours = new Set();
  for (let i = 1; i <= 16; i++) {
    if (i === 10) { assert.equal(FXM.tracerStyle(i), null); continue; }
    const t = FXM.tracerStyle(i), m = FXM.muzzleStyle(i);
    assert.ok(t && t.width > 0 && t.speed > 0, `tracer for ${i}`);
    assert.ok(m && m.size > 0 && m.life > 0, `muzzle for ${i}`);
    colours.add(t.color);
  }
  assert.equal(FXM.tracerStyle(0), null);
  assert.ok(colours.size >= 9, `only ${colours.size} tracer colours`);
});

test('recoil climbs over a string of shots and is calmer when aiming', () => {
  const first = FXM.recoilKick('rifle', 0, false), later = FXM.recoilKick('rifle', 6, false), aimed = FXM.recoilKick('rifle', 6, true);
  assert.ok(later.pitch > first.pitch);
  assert.ok(aimed.pitch < later.pitch);
  assert.deepEqual(plain(FXM.recoilKick('fist', 3, false)), { pitch: 0, yaw: 0 });
});

test('a wall spot that keeps being hit throws more and bigger pieces, then cools', () => {
  let heat = 0;
  const cold = FXM.spotEmission(heat);
  for (let k = 0; k < 20; k++) heat = FXM.spotHeat(heat, FXM.hitEnergy(34));
  const hot = FXM.spotEmission(heat);
  assert.ok(hot.chunks > cold.chunks && hot.size > cold.size && hot.dust > cold.dust);
  assert.ok(hot.drip > 0 && cold.drip === 0);
  assert.ok(heat <= 12);
  let t = 0; while (heat > 0 && t < 60) { heat = FXM.coolSpot(heat, .1); t += .1; }
  assert.equal(heat, 0);
});

test('bigger blasts throw more debris, within caps', () => {
  const small = FXM.blastDebris(3, 1), big = FXM.blastDebris(9, 2), huge = FXM.blastDebris(200, 10);
  assert.ok(big.chunks > small.chunks && big.size > small.size);
  assert.ok(huge.chunks <= 90 && huge.size <= .9 && huge.dust <= 40);
});

test('police gear upgrades on every 5th wave', () => {
  assert.equal(FXM.gearTier(1), 0);
  assert.equal(FXM.gearTier(5), 1);
  assert.equal(FXM.gearTier(14), 2);
  assert.equal(FXM.gearTier(15), 3);
  assert.equal(FXM.gearTier(99), 4);
  assert.deepEqual(plain(FXM.wavePlan(4).gear), []);
  assert.deepEqual(plain(FXM.wavePlan(5).gear), ['mg']);
  assert.deepEqual(plain(FXM.wavePlan(10).gear), ['mg', 'rocket']);
  assert.deepEqual(plain(FXM.wavePlan(15).gear), ['mg', 'rocket', 'grenade']);
  assert.deepEqual(plain(FXM.wavePlan(20).gear), ['mg', 'rocket', 'grenade', 'chopper']);
  assert.equal(FXM.wavePlan(19).choppers, 0);
  assert.ok(FXM.wavePlan(20).choppers >= 1);
});

test('wave sizes: one car, then two, up to four, and a SWAT unit every fifth wave', () => {
  assert.equal(FXM.wavePlan(1).cars, 1);
  assert.equal(FXM.wavePlan(2).cars, 2);
  assert.equal(FXM.wavePlan(4).cars, 4);
  assert.equal(FXM.wavePlan(5).cars, 4);
  assert.equal(FXM.wavePlan(4).units, 0);
  assert.equal(FXM.wavePlan(5).units, 1);
  assert.equal(FXM.wavePlan(10).units, 2);
  assert.ok(FXM.wavePlan(40).units <= 3);
  assert.equal(FXM.wavePlan(9).footCops, 0);
});

test('officers in an upgraded wave carry a mix of gear', () => {
  const plan = FXM.wavePlan(16), kinds = new Set();
  for (let n = 0; n < 10; n++) kinds.add(FXM.officerGear(plan, n));
  for (const k of ['rocket', 'grenade', 'mg', 'pistol']) assert.ok(kinds.has(k), k);
  const early = FXM.wavePlan(2);
  for (let n = 0; n < 10; n++) assert.equal(FXM.officerGear(early, n), 'pistol');
});

test('a person steps out of the way of a car heading at them, and not of one passing by', () => {
  const hit = FXM.dodge(0, 10, 0, 0, 0, 12);
  assert.ok(hit && hit.t > 0 && hit.t < 1.2);
  assert.ok(Math.abs(hit.x) > .9);
  assert.equal(FXM.dodge(8, 10, 0, 0, 0, 12), null);      // passes well to the side
  assert.equal(FXM.dodge(0, -10, 0, 0, 0, 12), null);     // driving away
  assert.equal(FXM.dodge(0, 10, 0, 0, 0, 2), null);       // barely moving
});

test('home repair is free when nothing is broken and glass costs more when smashed', () => {
  assert.equal(FXM.repairCost([{ kind: 'glass', hp: 100, max: 100 }, { kind: 'wall', hp: 200, max: 200 }]), 0);
  const cracked = FXM.repairCost([{ kind: 'glass', hp: 50, max: 100 }]), smashed = FXM.repairCost([{ kind: 'glass', hp: 0, max: 100 }]);
  assert.ok(smashed > cracked && cracked > 0);
  assert.equal(FXM.repairCost([{ kind: 'wall', hp: 0, max: 200 }]) % 5, 0);
  assert.equal(FXM.panelStage(100, 100), 0);
  assert.equal(FXM.panelStage(60, 100), 1);
  assert.equal(FXM.panelStage(20, 100), 2);
  assert.equal(FXM.panelStage(0, 100), 3);
});

test('lanes meet at a corner and the curve through it stays between the lanes', () => {
  const c = FXM.laneCorner({ x: 0, z: -4 }, 1, 0, { x: 4, z: 0 }, 0, 1);
  assert.deepEqual(plain(c), { x: 4, z: -4 });
  assert.equal(FXM.laneCorner({ x: 0, z: 0 }, 1, 0, { x: 0, z: 3 }, 1, 0), null);
  const p0 = { x: -6, z: -4 }, p2 = { x: 4, z: 6 };
  const mid = FXM.bez(p0, c, p2, .5);
  assert.ok(mid.x > -6 && mid.x < 4 && mid.z > -4 && mid.z < 6);
  assert.ok(FXM.nearestT(p0, c, p2, mid.x, mid.z) > .4 && FXM.nearestT(p0, c, p2, mid.x, mid.z) < .6);
});

test('walkers round corners and traffic slows for turns and for the car ahead', () => {
  const far = FXM.roundCorner(0, 0, { x: 10, z: 0 }, { x: 10, z: 10 });
  assert.deepEqual(plain(far), { x: 10, z: 0 });
  const near = FXM.roundCorner(9, 0, { x: 10, z: 0 }, { x: 10, z: 10 });
  assert.ok(near.z > 0);
  assert.ok(FXM.turnSpeed(Math.PI / 2) < FXM.turnSpeed(0));
  assert.equal(FXM.followSpeed(3, 11), 0);
  assert.ok(FXM.followSpeed(7, 11) > 0 && FXM.followSpeed(7, 11) < 11);
  assert.equal(FXM.followSpeed(40, 11), 11);
});
