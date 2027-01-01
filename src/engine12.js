/* =================================================================
   ENGINE 12: solid traffic, carjacking, tills, five guns with blood
   and recoil, recorded-feel sound, two-floor buildings, a private
   furnished home, glossy cars and a new sky
   ================================================================= */

/* ---------- sound effects, synthesised on the game's own audio graph ---------- */
const SFX = (() => {
  let buf = null, live = 0; const last = {};
  const A = () => { const ac = Audio_.ctx; if (!ac || !Audio_.out) return null; if (!buf) { buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return ac; };
  const sink = (ac, pan) => { if (!pan || !ac.createStereoPanner) return Audio_.out; const p = ac.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); p.connect(Audio_.out); return p; };
  const env = (ac, t, a, vol, dur) => { const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.001, t + dur); return g; };
  function hiss(vol, dur, type, f0, f1, q = .8, pan = 0, at = 0, attack = .004) {
    const ac = A(); if (!ac || vol < .006 || live > 40) return; const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = env(ac, t, attack, vol, dur);
    s.buffer = buf; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    s.connect(f).connect(g).connect(sink(ac, pan)); s.start(t, Math.random()); s.stop(t + dur + .02); live++; s.onended = () => live--;
  }
  function osc(vol, dur, type, f0, f1, pan = 0, at = 0, attack = .004) {
    const ac = A(); if (!ac || vol < .006 || live > 40) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = env(ac, t, attack, vol, dur);
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); o.connect(g).connect(sink(ac, pan)); o.start(t); o.stop(t + dur + .02); live++; o.onended = () => live--;
  }
  function scream(vol, pan, at = 0) {
    const ac = A(); if (!ac || vol < .01) return; const t = ac.currentTime + at, high = Math.random() < .6, base = high ? rand(620, 900) : rand(330, 480), dur = rand(.55, 1.1);
    const o = ac.createOscillator(), lfo = ac.createOscillator(), depth = ac.createGain(), mix = ac.createGain(), g = env(ac, t, .05, vol, dur), dest = sink(ac, pan);
    o.type = 'sawtooth'; o.frequency.setValueAtTime(base, t); o.frequency.linearRampToValueAtTime(base * rand(1.35, 1.7), t + dur * .3); o.frequency.linearRampToValueAtTime(base * .8, t + dur);
    lfo.frequency.value = rand(7, 11); depth.gain.value = base * .045; lfo.connect(depth).connect(o.frequency);
    for (const [f, q, k] of [[high ? 1150 : 850, 5, 1], [high ? 2850 : 2300, 7, .7]]) { const b = ac.createBiquadFilter(), bg = ac.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; bg.gain.value = k * 2.2; o.connect(b).connect(bg).connect(mix); }
    mix.connect(g).connect(dest); o.start(t); lfo.start(t); o.stop(t + dur + .05); lfo.stop(t + dur + .05);
  }
  const gate = (k, gap) => { const n = performance.now(); if (n - (last[k] || 0) < gap) return false; last[k] = n; return true; };
  return {
    hiss, osc, scream, gate,
    crowd(vol, n = 4) { if (!gate('crowd', 1400)) return; for (let i = 0; i < n; i++) scream(vol * rand(.5, 1), rand(-.9, .9), i * rand(.08, .3)); hiss(vol * .5, 1.6, 'bandpass', 900, 700, .6, 0, 0, .25); },
    glass(vol) { if (!gate('glass', 90)) return; hiss(vol, .35, 'highpass', 3800, 2200, .7); for (let i = 0; i < 12; i++) osc(vol * rand(.15, .45), rand(.05, .22), 'sine', rand(2200, 7200), rand(1800, 6000), rand(-.6, .6), rand(0, .28)); },
    pass(vol, pan, speed) { const k = clamp(speed / 20, .5, 1.3); hiss(vol, 1.25, 'bandpass', 260, 1500 * k, .9, pan, 0, .55); osc(vol * .34, 1.2, 'sawtooth', 120 * k, 62 * k, pan, 0, .5); },
    gun(i, vol) {
      const cfg = ({
        1: [.58, 3000, 145, 'slide', .09],
        2: [.42, 4100, 185, 'bolt', .055],
        3: [.92, 1300, 72, 'pump', .32],
        4: [.62, 3100, 128, 'bolt', .075],
        5: [.88, 1900, 88, 'revolver', .18],
        6: [1.0, 1500, 54, 'cycle', .42],
        7: [.78, 1450, 82, 'bolt', .12],
        8: [.56, 2400, 102, 'belt', .07],
        11: [.38, 4600, 210, 'bolt', .045],
        12: [1.0, 1050, 52, 'crack', .22],
        13: [.76, 2300, 96, 'bolt', .085],
        14: [.84, 1950, 76, 'bolt', .11],
        15: [1.0, 860, 38, 'heavy', .52],
      })[i] || [.55, 2600, 120, 'bolt', .08];
      const [v, cut, low, mech, actDelay] = cfg, k = v * vol;
      /* 1. supersonic crack transient */
      hiss(k * .85, .032, 'highpass', 3200, 2100, .9);
      /* 2. gunpowder combustion boom */
      hiss(k * 1.05, .14 + (220 - low) * .0013, 'lowpass', cut * 2.2, cut * .22);
      /* 3. chest punch sub drop */
      osc(k * .88, .12 + (220 - low) * .0012, 'triangle', low * 2.2, low * .42);
      if (v > .72) osc(k * .55, .24, 'sine', low * 1.2, 32);
      /* 4. mechanical action sound per firearm class */
      if (mech === 'pump') {
        hiss(k * .28, .08, 'bandpass', 2200, 1100, 2.2, 0, actDelay);
        hiss(k * .26, .08, 'bandpass', 1700, 2800, 2.2, 0, actDelay + .14);
      } else if (mech === 'cycle' || mech === 'heavy') {
        osc(k * .2, .05, 'square', 820, 460, 0, actDelay);
        hiss(k * .24, .09, 'bandpass', 2600, 1200, 2.4, 0, actDelay + .06);
        osc(k * .22, .05, 'triangle', 520, 280, 0, actDelay + .18);
      } else if (mech === 'slide' || mech === 'bolt') {
        hiss(k * .16, .04, 'highpass', 3600, 2400, 1.4, 0, actDelay);
      } else if (mech === 'belt') {
        osc(k * .14, .03, 'triangle', 1480, 920, 0, actDelay);
      }
      /* 5. urban street slap-back echo */
      if (v > .5) hiss(k * .32, .85, 'bandpass', 820, 240, .65, rand(-.25, .25), .075, .04);
      if (v > .8) hiss(k * .22, 1.25, 'lowpass', 640, 160, .6, rand(-.35, .35), .21, .06);
    },
    horn(vol, pan) { if (!gate('horn', 2200)) return; const f = rand(330, 420); for (const k of [1, 1.26]) osc(vol * .3, .5, 'square', f * k, f * k * .995, pan, 0, .02); },
    step(vol, wet) { hiss(vol, wet ? .16 : .06, wet ? 'bandpass' : 'lowpass', wet ? 1800 : 700, wet ? 900 : 200, 1); },
    till() { for (const [f, at] of [[1975, 0], [2637, .09], [3136, .17]]) osc(.2, .4, 'triangle', f, f, 0, at); hiss(.2, .12, 'highpass', 4000, 3000, .7, 0, .02); },
    alarm() { for (let i = 0; i < 8; i++) osc(.14, .16, 'square', i % 2 ? 1180 : 880, i % 2 ? 1180 : 880, 0, i * .17); },
    door() { hiss(.16, .28, 'lowpass', 500, 160); osc(.14, .09, 'sine', 180, 80, 0, .22); },
    thud(vol) { if (!gate('thud', 90)) return; osc(vol, .18, 'sine', 120, 38); hiss(vol * .6, .12, 'lowpass', 420, 140); },
    splat(vol) { if (!gate('splat', 80)) return; hiss(vol, .12, 'bandpass', 1500, 320, 1.4); },
  };
})();
const panOf = (x, z) => Math.sin(-angDiff(Math.atan2(x - P.x, z - P.z), camYaw)) * .85;
const loud = (x, z, range = 60) => clamp(1 - Math.hypot(x - P.x, z - P.z) / range, 0, 1);
function gunSound(i) { SFX.gun(i, 1); }
const _shatter12 = shatter;
shatter = (x, y, z, n, dx, dz) => { _shatter12(x, y, z, n, dx, dz); SFX.glass(.5 * loud(x, z, 70)); };

/* ---------- gunfire and violence empty the street ---------- */
const scared = new Set();
function scare(x, z, r) {
  let n = 0;
  for (const q of crowd) {
    const d = Math.hypot(q.x - x, q.z - z); if (d > r) continue; n++;
    if (!q.calm) { q.calm = { path: q.path, v: q.v, still: q.still, dance: q.dance }; q.path = null; q.still = q.dance = false; scared.add(q); }
    q.v = rand(4.2, 5.8); q.scare = rand(5, 9); q.yaw = Math.atan2(q.x - x, q.z - z) + rand(-.5, .5);
  }
  return n;
}
function updateScared(dt) {
  for (const q of scared) {
    if ((q.scare -= dt) > 0 && crowd.includes(q)) {
      const was = { x: q.x, z: q.z }; q.x += Math.sin(q.yaw) * q.v * dt; q.z += Math.cos(q.yaw) * q.v * dt;
      if (collide(q, .35) && Math.hypot(q.x - was.x, q.z - was.z) < q.v * dt * .5) q.yaw += rand(1.4, 2.4);
    } else {
      if (q.calm) { Object.assign(q, q.calm); q.calm = null; }
      q.v = Math.max(q.v || 1.2, 0.9);
      if (q.path || !q.dance) q.still = false;
      scared.delete(q);
    }
  }
}
const _panic12 = panic;
panic = (x, z, r) => {
  _panic12(x, z, r);
  if (r < 8) return;
  const n = scare(x, z, r) + peds.filter(p => !p.dead && !p.cop && p.flee > 0 && Math.hypot(p.x - x, p.z - z) < r).length;
  if (n) SFX.crowd(.34 * loud(x, z, 90), Math.min(5, 1 + (n >> 2)));
};
for (const k of ['mousedown']) void k;

/* ---------- five more guns ---------- */
const NEWGUNS = [
  ['Machine pistol', { dmg: 13, rate: .055, range: 45, spread: .05, pellets: 1, auto: true, drive: true, kick: .008, rl: 1.1 }, 32, 800, 160],
  ['Double barrel', { dmg: 22, rate: .42, range: 26, spread: .1, pellets: 10, kick: .13, rl: 1.8 }, 2, 1300, 30],
  ['Battle rifle', { dmg: 55, rate: .2, range: 190, spread: .007, pellets: 1, auto: true, kick: .028, rl: 2.1 }, 20, 2800, 100],
  ['Marksman DMR', { dmg: 98, rate: .45, range: 270, spread: .003, pellets: 1, kick: .055, rl: 2, scope: true }, 10, 3600, 50],
  ['Anti-materiel .50', { dmg: 340, rate: 1.8, range: 430, spread: .001, pellets: 1, kick: .16, rl: 3.2, scope: true }, 5, 6000, 25],
];
const gunPic = draw => { const c = document.createElement('canvas'); c.width = 256; c.height = 112; const g = c.getContext('2d'); g.scale(2, 2); draw((x, y, w, h, col = '#e9e4da') => { g.fillStyle = col; g.fillRect(x, y, w, h); }); return c.toDataURL(); };
const M1 = '#9aa0ab', M2 = '#e8a23a';
const ART12 = [
  r => { r(36, 14, 52, 14); r(88, 17, 14, 6, M1); r(58, 28, 10, 24, M1); r(40, 28, 16, 14); r(30, 18, 8, 6, M1); },
  r => { r(52, 16, 70, 6); r(52, 24, 70, 6); r(40, 16, 14, 18, M1); r(6, 26, 36, 14, M2); r(10, 38, 18, 8, M2); },
  r => { r(28, 16, 64, 15); r(92, 20, 32, 6, M1); r(58, 31, 14, 20, M1); r(4, 18, 24, 16); r(40, 31, 10, 14); r(44, 8, 30, 6, M1); },
  r => { r(26, 20, 66, 11); r(92, 23, 34, 5, M1); r(40, 6, 40, 9, M1); r(54, 14, 6, 6, M1); r(4, 22, 24, 16, M2); r(58, 31, 9, 14); },
  r => { r(22, 20, 62, 13); r(84, 23, 40, 7, M1); r(118, 20, 8, 13); r(36, 4, 44, 11, M1); r(4, 18, 20, 24); r(56, 33, 14, 16); r(96, 30, 3, 20, M1); r(108, 30, 3, 20, M1); },
];
const PARTS12 = [
  /* 11: MAC-10 machine pistol */
  [[.10, .14, .38, 0, .02, .02], [.072, .34, .082, 0, -.21, -.02], [.058, .058, .18, 0, .02, .28], [.03, .03, .16, 0, .05, -.24]],
  /* 12: Coach double barrel shotgun */
  [[.055, .055, .74, -.035, .04, .32], [.055, .055, .74, .035, .04, .32], [.13, .12, .18, 0, .01, -.06], [.11, .19, .34, 0, -.06, -.36]],
  /* 13: SCAR-H battle rifle */
  [[.11, .15, .58, 0, .02, .04], [.05, .05, .36, 0, .025, .52], [.075, .28, .11, 0, -.19, .08], [.075, .16, .09, 0, -.12, -.16], [.09, .18, .28, 0, -.02, -.42], [.07, .09, .24, 0, .135, 0]],
  /* 14: MK14 EBR Marksman DMR (4x ACOG) */
  [[.10, .13, .66, 0, .015, .02], [.045, .045, .54, 0, .02, .62], [.075, .075, .12, 0, .02, .92], [.095, .095, .34, 0, .14, -.02], [.075, .22, .095, 0, -.16, .06], [.10, .19, .36, 0, -.04, -.48]],
  /* 15: Barrett M82 .50 anti-materiel */
  [[.15, .16, .82, 0, .02, .02], [.072, .072, .68, 0, .02, .76], [.17, .12, .18, 0, .02, 1.16], [.115, .115, .54, 0, .17, -.04], [.10, .28, .17, 0, -.19, .08], [.12, .22, .34, 0, -.04, -.54], [.03, .28, .03, .11, -.16, .66], [.03, .28, .03, -.11, -.16, .66]],
];
const BASE = WEAPONS.length;
NEWGUNS.forEach(([name, stats, mag, price, rounds], k) => {
  const i = BASE + k; WEAPONS.push({ name, ...stats }); MAG.push(mag); clip.push(mag);
  GUNS.push(PARTS12[k]); gunGeo.push(merge(PARTS12[k].map(([w, h, d, x = 0, y = 0, z = 0]) => gbox(w, h, d, x, y, z))));
  EXTRA.push([steelM, []]); extraG.push(merge([gbox(.05, .05, k === 4 ? .5 : .2, 0, k < 2 ? .06 : .13, k < 2 ? .2 : .1)]));
  GUNICON[i] = gunPic(ART12[k]);
  SHOPS.guns.splice(SHOPS.guns.length - 1, 0, [`${name} (${rounds} rounds)`, price, () => { save.owned[i] = true; save.ammo[i] += rounds; }, i]);
});
normalise();
function giftGuns() { if (save.gift12) return; save.gift12 = 1; NEWGUNS.forEach((g, k) => { save.owned[BASE + k] = true; save.ammo[BASE + k] += g[4]; }); persist(); banner('Five new guns', 'Open the weapon wheel', '#ffb347', 3); }

/* tracers: heavier rounds leave a thicker line */
let roundW = 1;
streak = (a, b) => { const d = b.clone().sub(a), len = d.length(); if (len < .5) return; streaks[tracerPool.put(HIDE)] = { a: a.clone(), d: d.divideScalar(len), len, at: 0, w: roundW }; };
updateStreaks = dt => {
  streaks.forEach((s, i) => {
    if (!s) return; s.at += (170 + 60 * s.w) * dt;
    const head = Math.min(s.at, s.len), tail = Math.max(0, s.at - 7 - 5 * s.w);
    if (tail >= s.len) { streaks[i] = null; return tracerPool.set(i, HIDE); }
    Q.setFromUnitVectors(FWD, s.d); V.copy(s.a).addScaledVector(s.d, (head + tail) / 2); tracerPool.set(i, M4.compose(V, Q, S.set(s.w, s.w, Math.max(.1, head - tail))));
  });
};
let kickT = 0;
const _fire12 = fireGun;
fireGun = () => {
  const i = P.weapon, w = WEAPONS[i], before = save.ammo[i];
  /* people in the line of fire stop being scenery, so they can be hit */
  if (before > 0 && clip[i] > 0 && reloading <= 0) {
    const near = crowd.filter(q => { const dx = q.x - P.x, dz = q.z - P.z, d = Math.hypot(dx, dz); return d < Math.min(w.range, 75) && d > .6 && Math.abs(angDiff(Math.atan2(dx, dz), camYaw)) < Math.max(.14, w.spread * 2.5); }).slice(0, 10);
    for (const q of near) { if (q.calm) { Object.assign(q, q.calm); q.calm = null; scared.delete(q); } wake(q); }
  }
  roundW = w.dmg >= 90 ? 2.6 : w.dmg >= 45 || w.pellets > 1 ? 1.7 : .9;
  _fire12();
  roundW = 1;
  if (save.ammo[i] >= before) return;
  const power = Math.min(1, (w.dmg * w.pellets) / 260);
  kickT = .09 + power * .14; shake = Math.max(shake, .06 + power * .55);
  if (!P.car) { P.x -= Math.sin(P.yaw) * power * .22; P.z -= Math.cos(P.yaw) * power * .22; collide(P, .45); }
  if (power > .45) { const tx = P.x + Math.sin(P.yaw) * 1.5, tz = P.z + Math.cos(P.yaw) * 1.5; puff('smoke', tx, P.y + 1.45, tz, 4, .7, .2, .9, .4); puff('fire', tx, P.y + 1.45, tz, 3, 1.4, .16, .12, .2); }
};

/* ---------- blood ---------- */
const bloodM = new T.MeshStandardMaterial({ color: 0x8e0d14, roughness: .16, metalness: .25, polygonOffset: true, polygonOffsetFactor: -3 });
const dropMesh = new T.InstancedMesh(new T.BoxGeometry(.07, .07, .07), new T.MeshBasicMaterial({ color: 0xa3121b }), 220);
const stainGeo = (() => { const g = new T.CircleGeometry(1, 14), p = g.attributes.position; for (let i = 1; i < p.count; i++) { const k = .65 + .7 * Math.abs(Math.sin(i * 7.3)); p.setXY(i, p.getX(i) * k, p.getY(i) * k); } return g; })();
const stainMesh = new T.InstancedMesh(stainGeo, bloodM, 110);
const bO = new T.Object3D(), zero = new T.Matrix4().makeScale(0, 0, 0);
for (const m of [dropMesh, stainMesh]) { m.frustumCulled = false; m.userData.dyn = true; for (let i = 0; i < m.count; i++) m.setMatrixAt(i, zero); scene.add(m); }
const bDrops = [], growing = []; let dropAt = 0, stainAt = 0;
function stain(x, y, z, size, nx = 0, ny = 1, nz = 0) {
  const i = stainAt++ % stainMesh.count; bO.position.set(x, y, z); bO.quaternion.setFromUnitVectors(V.set(0, 0, 1), new T.Vector3(nx, ny, nz)); bO.rotateZ(rand(6.3)); bO.scale.setScalar(size); bO.updateMatrix(); stainMesh.setMatrixAt(i, bO.matrix); stainMesh.instanceMatrix.needsUpdate = true; return i;
}
function gore(p, dmg, dx, dz, fatal) {
  const base = p.y || 0, n = Math.min(34, 7 + dmg / 4 | 0);
  for (let k = 0; k < n; k++) bDrops[dropAt++ % dropMesh.count] = { x: p.x, y: base + rand(1, 1.6), z: p.z, vx: dx * rand(1, 6) + rand(-1.6, 1.6), vy: rand(-.5, 3.2), vz: dz * rand(1, 6) + rand(-1.6, 1.6), t: 1.2, floor: base };
  stain(p.x + dx * rand(.4, 1.4), base + .09 + Math.random() * .01, p.z + dz * rand(.4, 1.4), rand(.18, .4));
  if (dmg > 25) { const o = { x: p.x, y: base + 1.25, z: p.z }, d = { x: dx, y: 0, z: dz }, t = rayWorld(o, d, 3.2); if (t < 3.1) stain(p.x + dx * (t - .05), base + rand(.9, 1.6), p.z + dz * (t - .05), rand(.35, .7), -dx, 0, -dz); }
  if (fatal) growing.push({ i: stainAt % stainMesh.count, x: p.x + dx * .5, y: base + .085, z: p.z + dz * .5, s: .2, max: rand(.85, 1.3), a: rand(6) }), stainAt++;
}
function updateGore(dt) {
  let moved = false;
  for (let i = 0; i < bDrops.length; i++) {
    const d = bDrops[i]; if (!d || d.t <= 0) continue; d.t -= dt; d.vy -= 13 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; moved = true;
    if (d.y < d.floor + .1) { d.t = 0; if (i % 4 === 0) stain(d.x, d.floor + .088, d.z, rand(.08, .2)); }
    bO.position.set(d.x, d.y, d.z); bO.rotation.set(0, 0, 0); bO.scale.setScalar(d.t > 0 ? 1 : 0); bO.updateMatrix(); dropMesh.setMatrixAt(i, bO.matrix);
  }
  if (moved) dropMesh.instanceMatrix.needsUpdate = true;
  for (let k = growing.length - 1; k >= 0; k--) { const g = growing[k]; g.s += dt * .45; bO.position.set(g.x, g.y, g.z); bO.rotation.set(-Math.PI / 2, 0, g.a); bO.scale.setScalar(Math.min(g.s, g.max)); bO.updateMatrix(); stainMesh.setMatrixAt(g.i % stainMesh.count, bO.matrix); stainMesh.instanceMatrix.needsUpdate = true; if (g.s >= g.max) growing.splice(k, 1); }
}
const _hitPed12 = hitPed;
hitPed = (p, dmg, by) => {
  const alive = !p.dead; _hitPed12(p, dmg, by);
  if (!alive || !(dmg > 0)) return;
  let dx = p.x - P.x, dz = p.z - P.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
  if (!by) { const a = rand(6.3); dx = Math.cos(a); dz = Math.sin(a); }
  const push = p.dead ? Math.min(1.1, dmg / 130) : .18; p.x += dx * push; p.z += dz * push; collide(p, .35); if (p.mesh) { p.mesh.position.x = p.x; p.mesh.position.z = p.z; }
  gore(p, dmg, dx, dz, !!p.dead);
  SFX.splat(.4 * loud(p.x, p.z, 45));
  if (p.dead) { SFX.thud(.5 * loud(p.x, p.z, 45)); SFX.crowd(.25 * loud(p.x, p.z, 70), 2); } else if (Math.random() < .5) { if (SFX.screamAt) SFX.screamAt(p.x, p.z, .9); else SFX.scream(.2 * loud(p.x, p.z, 45), panOf(p.x, p.z)); }
};

/* ---------- vehicles are solid to each other ---------- */
function overlap(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > ((a.l + b.l) / 2 + 1) ** 2) return null;
  let best = null;
  for (const yaw of [a.yaw, a.yaw + Math.PI / 2, b.yaw, b.yaw + Math.PI / 2]) {
    const ax = Math.sin(yaw), az = Math.cos(yaw), half = o => Math.abs(Math.sin(o.yaw) * ax + Math.cos(o.yaw) * az) * o.l / 2 + Math.abs(Math.cos(o.yaw) * ax - Math.sin(o.yaw) * az) * o.w / 2;
    const d = dx * ax + dz * az, depth = half(a) + half(b) - Math.abs(d); if (depth <= 0) return null;
    if (!best || depth < best.depth) best = { depth, nx: ax * Math.sign(d || 1), nz: az * Math.sign(d || 1) };
  }
  return best;
}
const flowDim = [[2.05, 4.3], [2.6, 8.8], [2.55, 6.9]];
const boxOf = c => ({ x: c.x, z: c.z, yaw: c.yaw, w: c.def.w, l: c.def.l, c });
function solidCars() {
  const list = cars.filter(c => Math.abs(c.x - P.x) < 120 && Math.abs(c.z - P.z) < 120);
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j]; if (Math.abs((a.y || 0) - (b.y || 0)) > 1.8) continue;
    const h = overlap(boxOf(a), boxOf(b)); if (!h) continue;
    const ma = a.def.w * a.def.l * (a === P.car ? 1.3 : 1), mb = b.def.w * b.def.l * (b === P.car ? 1.3 : 1), ka = mb / (ma + mb), kb = 1 - ka;
    a.x -= h.nx * h.depth * ka; a.z -= h.nz * h.depth * ka; b.x += h.nx * h.depth * kb; b.z += h.nz * h.depth * kb;
    const rel = (a.vx - b.vx) * h.nx + (a.vz - b.vz) * h.nz;
    if (rel > 0) { a.vx -= h.nx * rel * ka * 1.2; a.vz -= h.nz * rel * ka * 1.2; b.vx += h.nx * rel * kb * 1.2; b.vz += h.nz * rel * kb * 1.2; if (rel > 4) SFX.thud(.6 * loud(a.x, a.z, 60)); }
    for (const c of [a, b]) { c.mesh.position.x = c.x; c.mesh.position.z = c.z; }
    if (P.car === a || P.car === b) { P.x = P.car.x; P.z = P.car.z; }
  }
}
const _updateCars12 = updateCars;
function hitCrowdByCars() {
  if (typeof VIEW_TIER !== 'undefined' && VIEW_TIER.air && VIEW_TIER.alt > 14) return;
  for (const c of cars) {
    if (c.dead || (c.y || 0) > 1.8) continue;
    const sp = Math.hypot(c.vx || 0, c.vz || 0);
    if (sp < 3.8 || Math.abs(c.x - P.x) > 85 || Math.abs(c.z - P.z) > 85) continue;
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), hw = c.def.w / 2 + .35, hl = c.def.l / 2 + .45;
    for (let i = crowd.length - 1; i >= 0; i--) {
      const q = crowd[i];
      if (Math.abs(q.x - c.x) > hl + 1 || Math.abs(q.z - c.z) > hl + 1) continue;
      const dx = q.x - c.x, dz = q.z - c.z;
      const lz = dx * fx + dz * fz, lx = dx * fz - dz * fx;
      if (Math.abs(lx) > hw || Math.abs(lz) > hl) continue;
      if (q.calm) { Object.assign(q, q.calm); q.calm = null; scared.delete(q); }
      const p = wake(q);
      if (p) { killPed(p, c === P.car); SFX.thud(.5 * loud(p.x, p.z, 50)); panic(p.x, p.z, 18); }
    }
  }
}
updateCars = dt => { _updateCars12(dt); solidCars(); hitCrowdByCars(); };
/* the instanced traffic: whoever is about to drive into something stops short */
const _updateFlow12 = updateFlow;
updateFlow = dt => {
  if (VIEW_TIER.skipTrafficGrid) { _updateFlow12(dt); return; }
  const fr = VIEW_TIER.fleetR;
  const near = [];
  for (const q of flowCars) { if (q.real) continue; const p = at_(q); if (Math.abs(p.x - P.x) < fr && Math.abs(p.z - P.z) < fr) near.push({ q, s0: q.s }); }
  _updateFlow12(dt);
  const grid = new Map(), G = 14;
  near.forEach((e, i) => { if (e.q.real) return; const p = at_(e.q), d = flowDim[e.q.kind] || flowDim[0]; Object.assign(e, { x: p.x, z: p.z, yaw: p.yaw, w: d[0], l: d[1], i }); e.key = [Math.floor(p.x / G), Math.floor(p.z / G)]; const k = e.key[0] * 4096 + e.key[1]; (grid.get(k) || grid.set(k, []).get(k)).push(e); });
  const rolling = cars.filter(c => !(c.y > 2) && Math.abs(c.x - P.x) < fr + 6 && Math.abs(c.z - P.z) < fr + 6).map(boxOf);
  const ahead = (a, b) => (b.x - a.x) * Math.sin(a.yaw) + (b.z - a.z) * Math.cos(a.yaw) > .3;
  const hold = e => { e.q.s = e.s0; e.q.v = 0; e.q.stuck = (e.q.stuck || 0) + dt; e.held = true; };
  for (const e of near) {
    if (e.q.real || e.key === undefined) continue;
    for (const c of rolling) if (overlap(e, c) && ahead(e, c)) { hold(e); break; }
    if (e.held) continue;
    for (let i = -1; i <= 1 && !e.held; i++) for (let j = -1; j <= 1 && !e.held; j++) for (const o of grid.get((e.key[0] + i) * 4096 + e.key[1] + j) || []) {
      if (o === e || !overlap(e, o) || !ahead(e, o)) continue;
      if (ahead(o, e) && e.i < o.i) continue;                          /* both see each other: one of them goes */
      hold(e); break;
    }
    if (!e.held) e.q.stuck = Math.max(0, (e.q.stuck || 0) - dt * 2);
  }
  for (const e of near) if (e.q.stuck > 7 && Math.hypot(e.x - P.x, e.z - P.z) > 35) { const l = e.q.lane; e.q.s = l.a + Math.random() * (l.b - l.a); e.q.stuck = 0; }
};
const _updateCyc12 = updateCyclists;
updateCyclists = dt => {
  if (VIEW_TIER.air && VIEW_TIER.alt > 16) { _updateCyc12(dt); return; }
  const cr = Math.min(110, VIEW_TIER.nearR + 20);
  const vehicles = cars.filter(c => !(c.y > 2) && c.type !== 'bicycle' && Math.abs(c.x - P.x) < cr && Math.abs(c.z - P.z) < cr), held = [];
  for (const q of cyclists) {
    if (q.ragOff) continue;
    const l = q.l, off = l.fixed + (l.axis === 'x' ? l.dir : -l.dir) * 2.1, x = l.axis === 'x' ? q.s : off, z = l.axis === 'x' ? off : q.s;
    if (Math.abs(x - P.x) > cr || Math.abs(z - P.z) > cr) continue;
    const fx = l.axis === 'x' ? l.dir : 0, fz = l.axis === 'x' ? 0 : l.dir;
    for (const c of vehicles) {
      if (Math.abs(c.x - x) > 9 || Math.abs(c.z - z) > 9) continue;
      const inside = (px, pz, m) => { const lz = (px - c.x) * Math.sin(c.yaw) + (pz - c.z) * Math.cos(c.yaw), lx = (px - c.x) * Math.cos(c.yaw) - (pz - c.z) * Math.sin(c.yaw); return Math.abs(lx) < c.def.w / 2 + m && Math.abs(lz) < c.def.l / 2 + m; };
      if (inside(x, z, .35) && Math.hypot(c.vx, c.vz) > 4) { q.s = l.a + Math.random() * (l.b - l.a); SFX.thud(.6 * loud(x, z)); const p = civilian(x, z, { temper: Math.random() }); p.flee = 8; SFX.scream(.3 * loud(x, z), panOf(x, z)); break; }
      if (inside(x + fx * 1.5, z + fz * 1.5, .5) || inside(x, z, .35)) { held.push([q, q.v]); q.v = 0; break; }
    }
  }
  _updateCyc12(dt);
  for (const [q, v] of held) q.v = v;
};

/* ---------- carjacking: the driver is pulled out, and does not take it well ---------- */
const jacked = [];
const _promote12 = promote;
promote = (q, p) => { _promote12(q, p); if (q.real && !q.real.driver) { q.real.driver = 'ai'; } };
const _enterCar12 = enterCar;
enterCar = c => {
  if (c.driver !== 'ai' || c === P.car) return _enterCar12(c);
  c.driver = null; c.ai = null; SFX.door();
  _enterCar12(c);
  const side = c.def.w / 2 + 1, at = { x: c.x + Math.cos(c.yaw) * side, z: c.z - Math.sin(c.yaw) * side }; collide(at, .4);
  const p = civilian(at.x, at.z, { temper: Math.random(), hp: 70 });
  p.fall = 1.1; p.mesh.rotation.order = 'YXZ'; p.fight = Math.random() < .55; jacked.push({ p, t: 4.5, called: false });
  addHeat(c.type === 'police' ? 1 : .15);
};
function updateJacked(dt) {
  for (let i = jacked.length - 1; i >= 0; i--) {
    const j = jacked[i], p = j.p;
    if (p.dead || !peds.includes(p)) { jacked.splice(i, 1); continue; }
    if (p.fall > 0) {
      p.fall -= dt; p.mesh.rotation.x = p.fall > .35 ? -1.45 : -1.45 * Math.max(0, p.fall / .35); p.mesh.position.y = p.fall > .35 ? .25 : 0; p.flee = 0; p.speed = 0;
      if (p.fall <= 0) {
        p.mesh.rotation.x = 0; p.speed = 1.6;
        if (p.fight) { p.coward = false; if (Math.random() < .3) giveGun(p, 1); provoke(p); fight.heat = 20; say('Driver', pick(['Hey! That is my car!', 'Get out of my seat!', 'You picked the wrong car.'])); }
        else { p.coward = true; p.flee = 9; if (SFX.screamAt) SFX.screamAt(p.x, p.z, 1.1); else SFX.scream(.3 * loud(p.x, p.z), panOf(p.x, p.z)); say('Driver', pick(['Help! He took my car!', 'Somebody call the police!', 'Please, just take it!'])); }
      }
    }
    if ((j.t -= dt) <= 0) { setWanted(Math.max(wanted, 1)); banner('Police called', 'The driver reported you', '#6aa8ff', 2.2); SFX.alarm(); jacked.splice(i, 1); }
  }
}

/* ---------- one button for whatever is in reach ---------- */
const ctxBtn = document.createElement('button'); ctxBtn.id = 'ctx'; ctxBtn.hidden = true; document.body.appendChild(ctxBtn);
let ctxNow = null;
ctxBtn.onclick = () => { if (ctxNow && state === 'play') { const run = ctxNow.run; ctxNow = null; ctxBtn.hidden = true; run(); } };
const _action12 = action;
action = code => { if (code === 'KeyG' && ctxNow) return ctxBtn.onclick(); _action12(code); };

/* ---------- every till holds cash, and it can be taken ---------- */
const tills = [];
const freeSpot = (x, z, r = .9) => !collide({ x, z, y: 0 }, r);
function till(u, x, z, y, amount, stand) {
  const g = new T.Group(); g.position.set(x, y, z); scene.add(g);
  if (stand) { box(1.3, 1.05, .7, cm(0x4a3a2c), x, .52, z, scene); addCollider(x - .65, x + .65, z - .35, z + .35, 1.1); g.position.y = 1.07; }
  box(.62, .26, .44, cm(0x23262e), 0, .13, 0, g); box(.5, .28, .06, lit(0x6fffb0), 0, .4, .14, g);
  const money = new T.Group(); g.add(money); for (let k = 0; k < 5; k++) box(.28, .05, .15, cm(0x63b36c), -.62 + (k % 2) * .06, .04 + k * .055, 0, money);
  g.traverse(o => o.userData.dyn = true);
  tills.push({ u, x, z, base: amount, amount, money, g, t: 0 });
}
const RICH = { bank: 2600, motors: 900, tech: 420, clothes: 380, outlet: 620, casino: 3200, hall: 360, hospital: 300, pharmacy: 260, grocery: 320 };
for (const u of units) {
  if (['station', 'park', 'home'].includes(u.kind)) continue;
  const amount = RICH[u.kind] || Math.round(rand(90, 260) / 5) * 5;
  if (!u.doors && u.W <= 60 && u.D === 20 && u.kind !== 'casino' && u.kind !== 'outlet') { till(u, u.cx + 1.9, u.f + u.s * (u.D - 3.4), 1.28, amount, false); continue; }
  for (const [ux, v] of [[-u.W / 2 + 4, 7], [u.W / 2 - 4, 7], [-u.W / 2 + 4, u.D - 5], [u.W / 2 - 4, u.D - 5], [6, u.D / 2], [-6, u.D / 2]]) { const x = u.cx + ux, z = u.f + u.s * v; if (freeSpot(x, z)) { till(u, x, z, 0, amount, true); break; } }
}
for (const [name, cx, cz, amount] of [['Calder Galleria', EDGE + 121, -96, 780], ['Grand Saltline Hotel', EDGE + 81, 82, 690]]) {
  for (let k = 0; k < 24; k++) { const x = cx + Math.cos(k * 2.4) * (3 + k * .6), z = cz + Math.sin(k * 2.4) * (3 + k * .6); if (freeSpot(x, z, 1.1)) { till({ name, cx: x, cz: z }, x, z, 0, amount, true); break; } }
}
function rob(t) {
  const got = t.amount; t.amount = 0; t.money.visible = false; t.t = 240; cash(got); persist(); SFX.till(); SFX.alarm();
  banner('+$' + got.toLocaleString(), 'You emptied the till', '#8ff0a4', 2.4);
  let staff = 0;
  for (const p of peds) {
    if (p.dead || p.cop || Math.hypot(p.x - t.x, p.z - t.z) > 16) continue;
    if (p.staff && p.temper > .55) { p.coward = false; if (p.temper > .88) giveGun(p, 1); provoke(p); fight.heat = 20; staff++; } else p.flee = rand(5, 9);
  }
  if (staff) say('Clerk', pick(['Put it back!', 'Not in my shop!']));
  scare(t.x, t.z, 18); SFX.crowd(.25, 3);
  setWanted(Math.max(wanted, got > 1500 ? 3 : got > 500 ? 2 : 1));
}
daemon('tills', 2, () => { for (const t of tills) { if (t.amount === 0 && (t.t -= 2) <= 0) { t.amount = t.base; t.money.visible = true; } t.g.visible = Math.abs(t.x - P.x) < 70 && Math.abs(t.z - P.z) < 70; } });

/* ---------- inside: two real floors behind every door ---------- */
const IX = 0, IZ = -2000, STAIR = { x0: -10.8, x1: -8.2, z0: -4, z1: 4 };
let inner = null, floor12 = 0;
const innerG = () => { const g = new T.Group(); scene.add(g); return g; };
const innerLights = [3, 7].map(y => { const l = new T.PointLight(0xffe2b8, 0, 34, 1.1); l.position.set(IX, y, IZ); scene.add(l); return l; });
const srand = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
function buildInner(themes, seed) {
  const r = srand(seed * 977 + 13), pickR = a => a[r() * a.length | 0];
  const low = innerG(), up = innerG(), lid = innerG(), cols = [];
  const col = (x0, x1, z0, z1, h, y0) => { addCollider(IX + x0, IX + x1, IZ + z0, IZ + z1, h); const c = colliders[colliders.length - 1]; if (y0 !== undefined) c.y0 = y0; cols.push(c); };
  const put = (g, x, y, z, w, h, d, c) => { const m = box(w, h, d, typeof c === 'number' ? cm(c) : c, IX + x, y + h / 2, IZ + z, g); m.castShadow = false; return m; };
  const wallC = pickR([0xe9dcc4, 0xcfd9e2, 0xdfc4b4, 0xd6e2cc, 0xd9d0e6]), floorC = pickR([0x9a6a42, 0xb08a62, 0x6b6e78, 0x8a5a40]), accent = pickR([0xc23a4a, 0x2f6f9a, 0x2f8a5a, 0xd9901f, 0x6a4aa8]);
  const feature = r() < .5 ? brickW(pickR([0xa85a44, 0x8a6a58])) : stoneW(pickR([0x9a948a, 0x7a808a]));
  /* shell */
  put(low, 0, -.4, 0, 22, .4, 18, floorC);
  for (const [x, z, w, d, m] of [[0, -9.15, 22.6, .3, feature], [0, 9.15, 22.6, .3, wallC], [-11.15, 0, .3, 18, wallC], [11.15, 0, .3, 18, feature]]) { put(low, x, 0, z, w, 4, d, m); put(up, x, 4, z, w, 4, d, m); col(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 8.2); }
  const glassSky = lit(0x9fd0f5);
  for (const g of [low, up]) { const y = g === low ? 1.3 : 5.3; for (const x of [-4, 4]) { put(g, x, y, -8.97, 3, 1.7, .04, glassSky); put(g, x, y - .1, -8.95, 3.2, .1, .08, 0xf4f1e8); put(g, x, y, -8.94, .08, 1.7, .04, 0xf4f1e8); } }
  put(low, 0, 0, 8.96, 2.2, 3, .1, 0x4a2c18); put(low, .7, 1.3, 8.88, .14, .14, .08, 0xd8b25a); put(low, 0, 3.05, 8.95, 2.6, .18, .12, accent);
  /* stairs, landing rail and the upper floor with its stairwell left open */
  for (let k = 0; k < 16; k++) put(low, -9.5, 0, 4 - (k + .5) * .5, 2.6, (k + 1) * .25, .5, k % 2 ? 0x7a5030 : 0x8a5f3c);
  for (const [x, z, w, d] of [[1.45, 0, 19.3, 18], [-9.5, 6.5, 2.6, 5], [-9.5, -6.5, 2.6, 5]]) put(up, x, 3.82, z, w, .18, d, floorC);
  col(-8.25, -8.1, -4, 4, 8.2); for (let k = 0; k <= 8; k++) { put(low, -8.18, k * .5, 4 - k, .1, 1.05, .1, 0x23262e); put(up, -8.18, 4, 4 - k, .1, 1.05, .1, 0x23262e); } put(up, -8.18, 5.05, 0, .14, .1, 8, 0x23262e);
  col(-11, -8.2, 3.95, 4.1, 8.2, 3.5); put(up, -9.5, 4, 4.03, 2.7, 1.05, .1, 0x23262e);
  col(-11, -8.2, -4.15, -4, 3.2, 0);
  put(lid, 0, 8, 0, 22.6, .2, 18.6, 0xd8d4cc);
  for (const x of [-4, 4]) for (const z of [-4, 4]) { put(up, x, 3.76, z, 1.8, .06, .5, lit(0xfff1d0)); put(lid, x, 7.93, z, 1.8, .06, .5, lit(0xfff1d0)); }
  const loot = [];
  themes.forEach((theme, level) => {
    const g = level ? up : low, Y = level * 4;
    const F = (x, z, w, h, d, c, y = 0, solid = h >= .4 && y < .5) => { put(g, x, Y + y, z, w, h, d, c); if (solid) col(x - w / 2, x + w / 2, z - d / 2, z + d / 2, Y + y + h + .3, Y); };
    const plant = (x, z) => { F(x, z, .6, .5, .6, 0xc2622a); F(x, z, 1, .8, 1, 0x2f8a3f, .5, false); F(x, z, .55, .55, .55, 0x3fa050, 1.3, false); };
    const rug = (x, z, w, d) => { F(x, z, w, .03, d, accent); F(x, z, w - 1, .045, d - 1, 0xd8b25a); F(x, z, w - 1.8, .06, d - 1.8, 0x23243a); };
    const art = (x, z, c, side) => { if (side) { F(x, z, .06, 1.3, 1.8, 0xd8b25a, 1.5, false); F(x - Math.sign(x) * .04, z, .04, 1.05, 1.55, c, 1.62, false); } else { F(x, z, 1.8, 1.3, .06, 0xd8b25a, 1.5, false); F(x, z - Math.sign(z) * .04, 1.55, 1.05, .04, c, 1.62, false); } };
    const sofa = (x, z, c = accent) => { F(x, z, 3.6, .55, 1.3, c); F(x, z + .55, 3.6, .75, .3, c, .55, false); for (const e of [-1.65, 1.65]) F(x + e, z, .3, .35, 1.3, c, .55, false); for (const e of [-.8, .8]) F(x + e, z + .3, .7, .45, .2, 0xf4f1e8, .6, false); };
    const tv = (x, z) => { F(x, z, 3, .55, .7, 0x23262e); F(x, z, 3.2, 1.7, .12, 0x0c0d12, .85, false); F(x, z + .08, 2.95, 1.5, .03, lit(pickR([0x3f8fd0, 0x8fe0c0, 0xd06fa0])), .95, false); };
    const desk = (x, z) => { F(x, z, 2.2, .1, 1.1, 0xf4f1e8, .8, false); for (const e of [-1, 1]) F(x + e, z, .12, .8, 1, 0x23262e); F(x, z - .3, 1, .65, .08, 0x0c0d12, 1, false); F(x, z - .25, .9, .55, .02, lit(0x8fe0c0), 1.05, false); F(x, z + .15, .8, .05, .3, 0x23262e, .9, false); F(x + .75, z, .18, .2, .18, 0xd6453d, .9, false); F(x, z + 1.2, .8, .5, .8, accent); F(x, z + 1.6, .8, .7, .1, accent, .5, false); };
    const table = (x, z, w = 3, d = 1.8) => { F(x, z, w, .1, d, 0x8a5f3c, .8, false); F(x, z, .3, .8, .3, 0x4a2c18); F(x, z, .5, .24, .5, 0xd6453d, .9, false); for (const e of [-1, 1]) for (const f of [-.6, .6]) { F(x + f, z + e * (d / 2 + .55), .7, .5, .7, 0xc2622a); F(x + f, z + e * (d / 2 + .85), .7, .7, .1, 0xc2622a, .5, false); F(x + f, z + e * d * .3, .5, .03, .5, 0xffffff, .9, false); } };
    const shelf = (x, z, side) => { const w = side ? .6 : 2.6, d = side ? 2.6 : .6; F(x, z, w, 2.4, d, 0x4a2c18); for (let row = 0; row < 3; row++) for (let k = 0; k < 8; k++) { const o = -1.05 + k * .3; F(side ? x - Math.sign(x) * .32 : x + o, side ? z + o : z - Math.sign(z) * .32, side ? .08 : .2, .5, side ? .2 : .08, [0xd6453d, 0x2e7dd1, 0xf2b134, 0x6bbf59, 0xf4f1e8][(row + k) % 5], .2 + row * .72, false); } };
    const lamp = (x, z) => { F(x, z, .5, .06, .5, 0x23262e); F(x, z, .08, 1.7, .08, 0xd8b25a); F(x, z, .65, .45, .65, lit(0xffe2a8), 1.65, false); };
    const bed = (x, z) => { F(x, z, 3.2, .5, 3.8, 0x6b4a30); F(x, z - .1, 3, .28, 3.5, 0xf4f1e8, .5, false); F(x, z + .5, 3.02, .1, 2.3, accent, .76, false); F(x, z + 1.9 * -1, 3.4, 1.5, .2, 0x4a2c18); for (const e of [-.75, .75]) F(x + e, z - 1.3, 1.1, .2, .6, 0xffffff, .78, false); for (const e of [-2.2, 2.2]) { F(x + e, z - 1.5, .8, .6, .8, 0x6b4a30); F(x + e, z - 1.5, .3, .35, .3, lit(0xffe2a8), .6, false); } };
    const kitchen = () => { F(-3, -8.4, 8, 1, 1.1, 0x2f3a48); F(-3, -8.4, 8.2, .1, 1.2, 0xeef0f2, 1, false); F(1.8, -8.3, 1.4, 2.6, 1.2, 0xc4ccd4); F(-4.6, -8.4, 1.3, .06, .9, 0x17181d, 1.1, false); for (let k = 0; k < 6; k++) F(-6.4 + k * 1.3, -8.7, 1.15, .8, .5, accent, 2.3, false); for (let k = 0; k < 4; k++) F(-2.4 + k * .5, -8.3, .25, .35, .25, [0xd6453d, 0xf2c14e, 0x57a44e, 0xf4f1e8][k], 1.1, false); };
    if (theme === 'living') { rug(3, 0, 8, 6); sofa(3, 2.6); tv(3, -3.2); F(3, .1, 2, .4, 1.1, 0x4a2c18); F(2.6, .1, .5, .12, .35, 0x2e7dd1, .4, false); kitchen(); table(-3.5, -3.4); shelf(10.6, -4, true); shelf(10.6, 3.5, true); lamp(9.6, 7.8); plant(-6, 7.8); plant(9.8, -7.8); art(10.96, 0, 0x2f6f9a, true); art(5, 8.96, 0xc23a4a); }
    if (theme === 'bed') { rug(3, -3, 7, 6); bed(3, -5.6); shelf(10.6, -4, true); F(10.4, 1.5, 1, 2.6, 2.6, 0x6b4a30); F(9.88, 1.5, .04, 2, 1, 0xbfe6ff, .3, false); desk(-4, -7.6); sofa(5, 6.6); F(-4.5, 6.6, 3.2, .75, 1.7, 0xf4f6f8); F(-4.5, 6.6, 2.7, .06, 1.25, lit(0x5fc0e0), .72, false); F(-6.9, 7.8, .8, .55, .9, 0xf4f6f8); plant(9.8, -7.8); lamp(-1, -8.2); art(10.96, 6, 0xf2b134, true); art(0, -8.96, 0x6a4aa8); loot.push([8.6, -7.8]); }
    if (theme === 'office') { F(0, -3, 6, 1.15, 1.2, 0x6a5a48); F(0, -3, 6.3, .1, 1.4, 0xeef0f2, 1.15, false); desk(-4, -6.8); desk(3, -6.8); for (let k = 0; k < 4; k++) { F(9.6, -1 + k * 1.3, 1, .55, 1, accent); F(10.2, -1 + k * 1.3, .2, .7, 1, accent, .55, false); } F(-6.5, 7.8, .8, 1.3, .8, 0xeef0f2); F(-6.5, 7.8, .55, .6, .55, lit(0x5fc0e0), 1.3, false); rug(4, 3, 6, 5); F(4, 3, 2, .45, 1.2, 0x23262e); plant(9.8, 7.8); plant(-6.5, -7.8); shelf(10.6, -6, true); art(10.96, 6, 0x2f8a5a, true); art(-4, 8.96, 0x2f6f9a); }
    if (theme === 'desks') { for (const x of [-4, 1, 6]) for (const z of [-5.5, .2]) desk(x, z); table(2, 6, 5, 1.8); shelf(10.6, -5, true); F(10.5, 1, .8, 1.6, 2.4, 0x8c929a); F(-6.5, -7.8, 1.2, 1.9, 1, 0x23262e); F(-6.5, -7.25, .9, .5, .08, lit(0x3fe0c5), 1.1, false); plant(9.8, 7.8); art(10.96, 5, 0xc23a4a, true); loot.push([9.6, -7.8]); }
    if (theme === 'studio') { rug(2, 0, 9, 7); for (const [x, z] of [[-4, -5], [1, -6], [6, -5]]) { F(x, z, .12, 1.8, .12, 0x6b4a30); F(x, z + .1, 1.3, 1.1, .08, 0xf4f1e8, .9, false); F(x, z + .16, .9, .7, .02, pickR([0xc23a4a, 0x2e7dd1, 0xf2b134]), 1.1, false); } F(7.5, 2, 2.4, 1.3, 1, 0x0c0d12); F(7.5, 1.4, 2.2, .1, .5, 0xf4f1e8, .85, false); F(7.5, .4, 1, .55, .6, 0x23262e); sofa(-3, 6); table(1.5, 3.2, 2.4, 1.2); shelf(10.6, -5, true); plant(9.8, 7.8); plant(-6.5, -7.8); lamp(9.8, -2); art(10.96, 5.5, 0x6a4aa8, true); }
    if (theme === 'lounge') { F(1, -6, 11, 1.2, 1.2, 0x4a2c18); F(1, -6, 11.4, .12, 1.4, 0xc9a24a, 1.2, false); F(1, -8.6, 10, .12, .5, 0x8a6a48, 1.6, false); F(1, -8.6, 10, .12, .5, 0x8a6a48, 2.4, false); for (let k = 0; k < 24; k++) F(-3.6 + k * .4, -8.6, .2, .5 + (k % 3) * .1, .2, [0x2f8a4d, 0xc27a1a, 0x8c2a2a, 0x3a8fe0][k % 4], k % 2 ? 1.72 : 2.52, false); for (let k = 0; k < 5; k++) { F(-3 + k * 2, -4.4, .8, .18, .8, 0x8a2f55, .85, false); F(-3 + k * 2, -4.4, .16, .85, .16, 0x8c929a); } rug(5, 3.5, 7, 5); sofa(5, 5); F(5, 2.6, 1.6, .45, 1, 0x23262e); sofa(-3, 5, 0x2f3a48); plant(9.8, -7.8); plant(9.8, 7.8); lamp(1.5, 7.8); art(10.96, -2, 0xf2b134, true); }
    if (theme === 'stock') { for (const x of [-5, -1, 3]) { F(x, -2, 1.4, 2.4, 7, 0x6a6d74); for (let k = 0; k < 9; k++) F(x, -5.2 + k * .8, 1.5, .5, .6, [0xc9a878, 0xb08a5e, 0xd8c090][k % 3], .5 + (k % 3) * .7, false); } desk(8, -7); F(9.8, -8, 1.2, 1.4, 1.1, 0x4a4f5a); F(9.8, -7.43, .35, .35, .05, 0xd8b25a, .6, false); sofa(6, 6); table(7, 1.5, 2.2, 1.4); for (let k = 0; k < 7; k++) F(-6 + (k % 3) * 1.3, 6.5 + (k > 2 ? 1.2 : 0), 1.1, 1, 1.1, 0xb08a5e); plant(10, 7.8); art(10.96, 0, 0x2f6f9a, true); loot.push([9.8, -6.4]); }
  });
  return { low, up, lid, cols, loot: loot.map(([x, z], i) => ({ x: IX + x, z: IZ + z, taken: false })) };
}
function dropInner() {
  if (!inner) return; for (const g of [inner.low, inner.up, inner.lid]) { scene.remove(g); g.traverse(o => { if (o.geometry && o.geometry !== BOX) o.geometry.dispose(); }); }
  for (const c of inner.cols) removeCollider(c); inner = null;
}
const fadeEl = document.createElement('div'); fadeEl.id = 'fade12'; document.body.appendChild(fadeEl);
const blink = () => { fadeEl.style.transition = 'none'; fadeEl.style.opacity = 1; setTimeout(() => { fadeEl.style.transition = 'opacity .5s'; fadeEl.style.opacity = 0; }, 60); };
const roofIn = [IX - 11, IX + 11, IZ - 9, IZ + 9, 9]; roofRects.push(roofIn);
function goInside({ themes, seed, name, upstairs, back }) {
  dropInner(); inner = buildInner(themes, seed); inner.name = name; inner.back = back; inner.themes = themes; INNER.on = true;
  floor12 = upstairs ? 1 : 0;
  Object.assign(P, upstairs ? { x: IX - 6.6, z: IZ - 5.4, y: 4, vy: 0 } : { x: IX, z: IZ + 6.6, y: 0, vy: 0 });
  P.yaw = camYaw = upstairs ? Math.PI / 2 : Math.PI; camPitch = .3; lookIdle = 0; P.mesh.position.set(P.x, P.y, P.z);
  if (mate && !mate.ride) Object.assign(mate, { x: P.x + 1.2, z: P.z + .4 });
  SFX.door(); blink(); banner(name, upstairs ? 'Upstairs' : 'Stairs are on your left', '#3fe0c5', 2);
}
function goOut() {
  const b = inner && inner.back; dropInner(); INNER.on = false; floor12 = 0; for (const l of innerLights) l.intensity = 0;
  if (!b) return; Object.assign(P, { x: b.x, z: b.z, y: 0, vy: 0, yaw: b.yaw }); camYaw = b.yaw; camPitch = .2; lookIdle = 0; P.mesh.position.set(P.x, 0, P.z);
  if (mate && !mate.ride) Object.assign(mate, { x: P.x + 1.2, z: P.z + .4 });
  SFX.door(); blink(); scrollMap();
}
/* a door on every building */
const doors = [];
{ const themesFor = i => [['living', 'bed'], ['office', 'desks'], ['studio', 'bed'], ['lounge', 'bed'], ['living', 'studio']][i % 5];
  const names = ['Apartments', 'Offices', 'Art lofts', 'Residents lounge', 'Townhouse'];
  BLD.forEach(([x, z, w, d, face, dx], i) => {
    const faces = face !== undefined ? [[0, face]] : [[0, 1], [0, -1], [1, 0], [-1, 0]];
    for (const [fx, fz] of faces) {
      const ex = fx ? x + fx * w / 2 : (dx ?? x), ez = fz ? z + fz * d / 2 : z, ox = ex + fx * 1.1, oz = ez + fz * 1.1;
      if (!freeSpot(ox, oz, .45)) continue;
      const kind = face !== undefined ? (i % 4 === 3 ? 4 : 0) : i % 4;
      doors.push({ x: ox, z: oz, ex, ez, fx, fz, seed: i + 1, themes: themesFor(kind), name: face !== undefined ? 'Family home' : names[kind], house: face !== undefined });
      break;
    }
  });
  const inst = (geo, m, list) => { const im = new T.InstancedMesh(geo, m, list.length), o = new T.Object3D(); list.forEach((q, i) => { o.position.set(q.ex + q.fx * .1, 0, q.ez + q.fz * .1); o.rotation.y = Math.atan2(q.fx, q.fz); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.userData.dyn = true; scene.add(im); return im; };
  const commercial = doors.filter(q => !q.house);
  inst(new T.BoxGeometry(2, 2.9, .12).translate(0, 1.45, 0), mat(0x2a3a4a, { metalness: .7, roughness: .12 }), commercial);
  inst(new T.BoxGeometry(2.5, .2, .9).translate(0, 3.1, .35), mat(0x3fe0c5, { emissive: 0x17604f }), commercial);
  inst(mergeG([boxAt(.14, 3, .18, 1.5, 0).translate(-1.07, 0, 0), boxAt(.14, 3, .18, 1.5, 0).translate(1.07, 0, 0), boxAt(.08, 2.9, .18, 1.45, 0), boxAt(.07, .6, .2, 1.3, .03).translate(.22, 0, 0)]), mat(0xd8b25a, { metalness: .85, roughness: .25 }), commercial);
}
/* stairs inside shops and halls lead to their own second floor */
const flights = [];
function flight(name, x, z, dir, seed, backYaw) {
  for (let k = 0; k < 8; k++) { const m = box(1.6, (k + 1) * .42, .55, cm(k % 2 ? 0x7a5030 : 0x8a5f3c), x, (k + 1) * .21, z + dir * k * .55, scene); m.userData.dyn = false; }
  box(.12, 1.1, .12, cm(0xd8b25a), x - .85, .55, z, scene); box(.12, 1.1, .12, cm(0xd8b25a), x + .85, .55, z, scene);
  addCollider(x - .8, x + .8, Math.min(z, z + dir * 4.1), Math.max(z, z + dir * 4.1), 3.6);
  flights.push({ name, x, z: z - dir * 1.2, seed, back: { x, z: z - dir * 1.6, yaw: backYaw } });
}
for (const [i, u] of units.entries()) {
  if (['station', 'park', 'home'].includes(u.kind)) continue;
  for (const [ux, v] of [[-u.W / 2 + 1.4, u.D - 5.6], [u.W / 2 - 1.4, u.D - 5.6], [-u.W / 2 + 1.4, 5], [u.W / 2 - 1.4, 5], [-u.W / 2 + 3, u.D - 5.6]]) {
    const x = u.cx + ux, z = u.f + u.s * v;
    if ([-1.2, 0, 1.4, 2.8, 4].every(k => freeSpot(x, z + u.s * k, .75))) { flight(u.name, x, z, u.s, 500 + i, u.s > 0 ? Math.PI : 0); break; }
  }
}
for (const [name, cx, cz, seed] of [['Calder Galleria', EDGE + 46, -170, 700], ['Grand Saltline Hotel', EDGE + 60, 92, 701]]) {
  for (let k = 0; k < 60; k++) { const x = cx + (k % 10) * 3, z = cz + Math.floor(k / 10) * 3; if ([-1.2, 0, 1.4, 2.8, 4].every(q => freeSpot(x, z + q, .9))) { flight(name, x, z, 1, seed, Math.PI); break; } }
}
function takeLoot(l) { l.taken = true; const got = 40 + (Math.random() * 160 | 0); cash(got); persist(); SFX.till(); banner('+$' + got, 'Found in a drawer', '#8ff0a4', 1.8); if (Math.random() < .5) setWanted(Math.max(wanted, 1)); }
function updateContext() {
  let c = null;
  if (state === 'play' && !P.car && !P.ride) {
    if (inner) {
      const l = floor12 > .9 || floor12 < .1 ? inner.loot.find(q => !q.taken && Math.hypot(q.x - P.x, q.z - P.z) < 2.2) : null;
      if (l && floor12 > .9) c = { label: 'Take the cash', run: () => takeLoot(l) };
      else if (floor12 < .1 && Math.hypot(P.x - IX, P.z - (IZ + 8.4)) < 2.6) c = { label: 'Go outside', run: goOut };
      else if (floor12 > .9 && flights.some(f => f.name === inner.name) && Math.hypot(P.x - (IX - 6.6), P.z - (IZ - 5.4)) < 2) c = { label: 'Back downstairs', run: goOut };
    } else {
      const t = tills.find(t => t.amount > 0 && Math.hypot(t.x - P.x, t.z - P.z) < 2.7);
      const f = !t && flights.find(f => Math.hypot(f.x - P.x, f.z - P.z) < 1.9);
      const d = !t && !f && doors.find(d => Math.abs(d.x - P.x) < 1.6 && Math.abs(d.z - P.z) < 1.6);
      if (t) c = { label: 'Grab the cash', run: () => rob(t) };
      else if (f) c = { label: 'Go upstairs', run: () => goInside({ themes: ['stock', ['stock', 'desks', 'lounge', 'bed'][f.seed % 4]], seed: f.seed, name: f.name, upstairs: true, back: f.back }) };
      else if (d) c = { label: 'Enter building', run: () => goInside({ themes: d.themes, seed: d.seed, name: d.name, back: { x: d.x + d.fx * .2, z: d.z + d.fz * .2, yaw: Math.atan2(d.fx, d.fz) } }) };
    }
  }
  ctxNow = c; ctxBtn.hidden = !c; if (c && ctxBtn.textContent !== c.label) ctxBtn.textContent = c.label;
}
const _updatePlayer12 = updatePlayer;
updatePlayer = dt => {
  const before = floor12;
  _updatePlayer12(dt);
  if (!inner) return;
  const x = P.x - IX, z = P.z - IZ;
  if (x < STAIR.x1 && z > STAIR.z0 - .1 && z < STAIR.z1 + .1) floor12 = clamp((STAIR.z1 - z) / 8, 0, 1); else floor12 = before > .5 ? 1 : 0;
  P.y = floor12 * 4; P.gy = P.y; P.vy = 0; P.mesh.position.set(P.x, P.y, P.z);
};
const _updateCamera12 = updateCamera;
updateCamera = dt => {
  _updateCamera12(dt);
  if (!inner) return;
  camera.position.x = clamp(camera.position.x, IX - 10.7, IX + 10.7); camera.position.z = clamp(camera.position.z, IZ - 8.7, IZ + 8.7); camera.position.y = Math.min(camera.position.y, floor12 > .6 ? 7.7 : 7.2);
  inner.up.visible = floor12 > .6 || camera.position.y < 3.65; inner.lid.visible = inner.up.visible && camera.position.y < 7.85;
};

/* ---------- your house: furnished, and only you have a key ---------- */
const homeSet = new T.Group(); scene.add(homeSet);
let doorPet = false, doorMate = false;
const frontDoor = dyn(box(2.8, 3, .14, mat(0x3a2414, { metalness: .4, roughness: .3 }), HM.cx, 1.5, HM.z0, scene));
const knob = box(.14, .14, .1, cm(0xd8b25a), .34, -.05, -.6, frontDoor); knob.scale.set(.05, .05, .8);
let doorBlock = null, doorOpen = 0;
const lockDoor = on => { if (on && !doorBlock) { addCollider(HM.cx - 1.4, HM.cx + 1.4, HM.z0 - .15, HM.z0 + .15, 3); doorBlock = colliders[colliders.length - 1]; } else if (!on && doorBlock) { removeCollider(doorBlock); doorBlock = null; } };
lockDoor(true);
function updateDoor(dt) {
  const mateNear = typeof mate !== 'undefined' && mate && !mate.ride && (mate.y || 0) < 2.2 && Math.abs(mate.x - HM.cx) < 3.4 && Math.abs(mate.z - HM.z0) < 4.0;
  const near = doorPet || doorMate || mateNear || (!P.car && P.y < 2 && Math.abs(P.x - HM.cx) < 3.0 && Math.abs(P.z - HM.z0) < 3.0);
  if (near && doorBlock) { lockDoor(false); SFX.door(); } else if (!near && !doorBlock && doorOpen < .25) { lockDoor(true); SFX.door(); }
  doorOpen += ((near ? 1 : 0) - doorOpen) * Math.min(1, dt * 11);
  frontDoor.position.x = HM.cx + doorOpen * 2.75; frontDoor.position.z = HM.z0 + doorOpen * .28;
  homeSet.visible = Math.hypot(P.x - HM.cx, P.z - HM.cz) < 70;
}

/* ---------- cars mirror the street ---------- */
const gloss = m => { if (!m || m.userData.gloss) return; m.userData.gloss = 1; m.envMap = cubeRT.texture; m.envMapIntensity = 1.6; m.metalness = .72; m.roughness = .14; m.needsUpdate = true; };
for (const c of cars) gloss(c.body);
const _makeCar12 = makeCar;
makeCar = (...a) => { const c = _makeCar12(...a); gloss(c.body); return c; };
gloss(flowMesh[0].material); for (const k of bigMesh) if (k) gloss(k.parts[0].material);
for (const m of [probeGlass, glassM]) { m.envMap = cubeRT.texture; m.envMapIntensity = 1.5; m.needsUpdate = true; }
for (const m of [roadMat, walkMat, asphalt, pave]) { m.envMap = cubeRT.texture; m.envMapIntensity = .9; m.needsUpdate = true; }
probeAttach = () => {};
let probeN = 0;
renderProbe = () => {
  if (probeReady && (VIEW_TIER.air || VIEW_TIER.fast)) return;
  const c = P.car, x = c ? c.x : P.x, z = c ? c.z : P.z, y = (c ? c.y || 0 : P.y) + 1.6;
  const every = c ? 14 : high() ? 18 : 28;
  if (probeReady && ++probeN % every) return;
  const hide = c ? c.mesh : P.mesh, vis = hide.visible, au = renderer.shadowMap.autoUpdate; hide.visible = false; renderer.shadowMap.autoUpdate = false;
  cubeCam.position.set(x, y, z);
  if (!probeReady) { cubeCam.update(renderer, scene); cubeRT.texture.needsPMREMUpdate = true; probeReady = true; }
  else {
    cubeCam.updateMatrixWorld(true);
    const prev = renderer.getRenderTarget(); renderer.setRenderTarget(cubeRT, probeFace); renderer.render(scene, cubeCam.children[probeFace]); renderer.setRenderTarget(prev);
    if (++probeFace > 5) { probeFace = 0; cubeRT.texture.needsPMREMUpdate = true; }
  }
  hide.visible = vis; renderer.shadowMap.autoUpdate = au;
};

/* ---------- a richer sky ---------- */
skyM.fragmentShader = `uniform vec3 horizon,sunDir,sunCol;uniform float dark,rain,time,flash,dusk;varying vec3 vD;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=mat2(1.62,1.18,-1.18,1.62)*p;a*=.5;}return v;}
void main(){vec3 d=normalize(vD);float y=max(d.y,0.);float day=(1.-dark)*(1.-rain);
 vec3 zen=mix(horizon*vec3(.2,.45,1.02),horizon*vec3(.22,.26,.55),dark);zen=mix(zen,horizon*.62,rain);
 vec3 c=mix(horizon,zen,pow(y,.42));
 c=mix(c,horizon*1.14+vec3(.03),exp(-y*14.)*(1.-dark*.7));
 float s=max(dot(d,sunDir),0.),low=exp(-y*3.6);
 vec3 band=mix(vec3(1.,.36,.12),vec3(.95,.2,.45),smoothstep(.02,.32,y));
 c=mix(c,band,clamp(dusk*low*(.3+.7*pow(max(dot(normalize(d.xz+1e-5),normalize(sunDir.xz+1e-5)),0.),2.))*(1.-rain),0.,.85));
 c+=sunCol*(smoothstep(.99925,.99955,s)*5.+pow(s,900.)*.9+pow(s,90.)*.28+pow(s,9.)*.11)*(1.-rain)*(1.-dark);
 c+=vec3(1.,.82,.55)*exp(-pow((acos(min(s,1.))-.38)*55.,2.))*.05*day;
 if(dark>.02){
  float m=max(dot(d,-sunDir),0.);
  vec2 mp=(d.xy+sunDir.xy)*90.;
  c+=vec3(.92,.95,1.)*dark*(1.-rain)*(smoothstep(.99935,.9995,m)*(.62+.5*fbm(mp*1.7))+pow(m,500.)*.3+pow(m,30.)*.07);
  float mw=exp(-pow(dot(d,normalize(vec3(.62,.28,-.73)))*4.2,2.));
  c+=vec3(.16,.17,.3)*mw*fbm(d.xz*7.+d.y*5.)*dark*(1.-rain)*smoothstep(.04,.4,d.y);
  for(int i=0;i<2;i++){float k=i==0?230.:420.;vec3 q=floor(d*k);float st=h(q.xy+q.z*7.3+float(i));
   float on=step(i==0?.9978-mw*.003:.9962-mw*.004,st);vec3 sc=mix(vec3(1.,.8,.6),vec3(.7,.82,1.),h(q.yz));
   c+=sc*on*(i==0?1.:.45)*dark*(1.-rain)*smoothstep(.03,.28,d.y)*(.6+.4*sin(time*3.+st*90.));}
 }
 if(d.y>.005){
  vec2 uv=d.xz/(d.y+.11);
  float ci=fbm(vec2(uv.x*.55+time*.006,uv.y*2.6));
  ci=smoothstep(.52,.86,ci)*(1.-rain)*smoothstep(.05,.3,d.y);
  c=mix(c,mix(mix(vec3(1.),vec3(1.,.62,.5),dusk),horizon*1.4,dark),ci*.34);
  vec2 p=uv*1.05+vec2(time*.013,time*.004);
  float cv=fbm(p+fbm(p*2.1)*.42);
  float cl=smoothstep(mix(.56,.24,rain),mix(.83,.62,rain),cv);
  if(cl>.002){
   float lit=fbm(p+sunDir.xz*.13+fbm((p+sunDir.xz*.13)*2.1)*.42);
   float shade=clamp((cv-lit)*3.6+.5,0.,1.);
   vec3 cc=mix(horizon*vec3(.55,.6,.78),vec3(1.12,1.07,1.),shade);
   cc=mix(cc,mix(vec3(.5,.22,.42),vec3(1.25,.66,.36),shade),dusk*.8);
   cc=mix(cc,horizon*(1.1+.9*shade)+.008,dark);cc=mix(cc,horizon*(.5+.5*shade),rain);
   cc+=sunCol*pow(s,14.)*(1.-cl)*1.6*day;
   c=mix(c,cc,cl*smoothstep(.005,.16,d.y)*.96);}
 }
 c+=vec3(.55,.62,.8)*flash*(.35+y);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
skyM.needsUpdate = true; envKey = '';

/* ---------- the street can be heard ---------- */
let stepPhase = 0, passT = 0;
const heard = new WeakMap();
function updateSounds(dt) {
  passT -= dt;
  const t = performance.now() / 1000, me = P.car || P;
  if (passT <= 0 && !inner) {
    const test = (key, x, z, v) => {
      if (passT > 0 || v < 5) return; const d = Math.hypot(x - me.x, z - me.z); if (d > 13) return;
      const h = heard.get(key); if (h && t - h < 5) return; heard.set(key, t); passT = .4;
      SFX.pass(.32 * (1 - d / 16) * (P.car ? .5 : 1) * (underRoof() ? .3 : 1), panOf(x, z), v);
    };
    for (const c of cars) if (c !== P.car) test(c, c.x, c.z, Math.hypot(c.vx, c.vz));
    for (const q of flowCars) if (!q.real) { const p = at_(q); test(q, p.x, p.z, q.v); }
  }
  for (const c of cars) {
    if (c.ai && c !== P.car && Math.abs(speedOf(c)) < .6 && !P.car && Math.hypot(c.x - P.x, c.z - P.z) < 7 && Math.random() < dt * .8) SFX.horn(.5, panOf(c.x, c.z));
  }
  if (P.car) { const c = P.car, v = Math.hypot(c.vx, c.vz), side = Math.abs(c.vx * Math.cos(c.yaw) - c.vz * Math.sin(c.yaw)); if (side > 5 && v > 9 && SFX.gate('skid', 260)) SFX.hiss(.14, .3, 'bandpass', 1900, 1500, 9); }
  else {
    const moving = Math.hypot(move.vx, move.vz);
    if (moving > 1.5 && (airH() < .04 || inner) && !swim.on && !P.ride) { stepPhase += moving * dt * .42; if (stepPhase > 1) { stepPhase = 0; SFX.step(underRoof() ? .1 : .16, weather.rain > .2 && !underRoof()); } }
  }
}

/* ---------- keep it all running ---------- */
let startT = 0;
const _tick12 = tick;
tick = dt => {
  if (!save.home) save.home = {}; save.home.inv ||= {}; save.home.placed ||= [];      /* a new game starts with no home record */
  _tick12(dt);
  if (state === 'play' || state === 'down') {
    updateScared(dt); updateGore(dt); updateJacked(dt); updateDoor(dt); updateSounds(dt); updateContext();
    if (kickT > 0) { kickT -= dt; if (!P.car && P.weapon) { P.mesh.arms[1].rotation.x = -1.55 - Math.max(0, kickT) * 4.5; if (P.weapon !== 1 && P.weapon !== 5 && P.weapon !== 11) P.mesh.arms[0].rotation.x = -1.2 - Math.max(0, kickT) * 3; } }
    if (inner && (Math.abs(P.z - IZ) > 30 || Math.abs(P.x - IX) > 30)) { dropInner(); INNER.on = false; floor12 = 0; for (const l of innerLights) l.intensity = 0; }   /* taken to hospital, jail or across town */
    if (inner) { for (const l of innerLights) l.intensity = 26; skyline.visible = false; } else skyline.visible = true;
    if (state === 'play') { if (!save.gift12 && (startT += dt) > 2) giftGuns(); if (!mate && !save.alone && !P.car && !P.ride) spawnMate('lucia'); }
  } else { ctxBtn.hidden = true; }
};
/* Lucia */
function feminine(m) {
  /* rebuild the figure: hourglass top, hips, long hair, a made-up face */
  for (const o of [...m.children]) if (o.isMesh && o !== m.gun) m.remove(o);
  /* fresh materials: the shared box ones expect vertex colours these shapes do not have */
  const top = mat(0xe0245e, { roughness: .55 }), skin = mat(0xc98d68, { roughness: .7 });
  const jeans = mat(0x2a4a7a, { roughness: .6 }), hair = mat(0x2a150e, { roughness: .42, metalness: .18 }), lips = mat(0xc0143c, { roughness: .2 }), ink = cm(0x140c0c), blush = mat(0xd9707a, { roughness: .9 }), shade = mat(0x8a3f7a, { roughness: .5 }), gold = mat(0xffd86b, { metalness: .9, roughness: .25 }), white = cm(0xf6f2ee);
  const add = (p, geo, mt, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const o = new T.Mesh(geo, mt); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; p.add(o); return o; };
  const ball = new T.SphereGeometry(1, 14, 10);
  const lathe = pts => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), 16);
  /* hips, waist, ribs, shoulders */
  add(m, lathe([[0, .76], [.2, .78], [.29, .9], [.27, .98], [.18, 1.02]]), jeans, 0, 0, -.01, 1, 1, .68);
  add(m, lathe([[.18, 1.02], [.155, 1.12], [.19, 1.24], [.25, 1.38], [.265, 1.5], [.23, 1.58], [.09, 1.63], [0, 1.64]]), top, 0, 0, 0, 1, 1, .66);
  add(m, new T.TorusGeometry(.19, .022, 6, 20).rotateX(Math.PI / 2), gold, 0, 1.015, -.005, 1, 1, .7);
  for (const s of [-1, 1]) { add(m, ball, top, s * .1, 1.39, .1, .108, .1, .098); add(m, ball, jeans, s * .115, .87, -.13, .145, .14, .125); }
  add(m, new T.CylinderGeometry(.062, .075, .14, 10), skin, 0, 1.67, 0);
  /* face */
  add(m, ball, skin, 0, 1.84, .005, .165, .2, .16);
  for (const s of [-1, 1]) {
    add(m, ball, white, s * .062, 1.855, .15, .03, .018, .012); add(m, ball, cm(0x3a2012), s * .062, 1.855, .161, .013, .015, .006);
    add(m, BOX, shade, s * .064, 1.879, .153, .066, .014, .008); add(m, BOX, ink, s * .066, 1.869, .161, .07, .009, .006); add(m, BOX, ink, s * .104, 1.876, .148, .026, .008, .008).rotation.z = s * .6;
    add(m, BOX, ink, s * .066, 1.908, .152, .074, .011, .008).rotation.z = -s * .12;
    add(m, ball, blush, s * .092, 1.805, .128, .028, .018, .014);
    add(m, new T.TorusGeometry(.036, .008, 5, 12), gold, s * .17, 1.77, .02).rotation.y = Math.PI / 2;
  }
  add(m, ball, skin, 0, 1.815, .165, .018, .028, .02);
  add(m, ball, lips, 0, 1.762, .148, .05, .014, .02); add(m, ball, lips, 0, 1.744, .145, .042, .018, .022);
  /* long hair: crown, a fall down her back to the waist, locks over each shoulder */
  add(m, new T.SphereGeometry(1, 18, 12, 0, 6.283, 0, 1.55), hair, 0, 1.875, -.012, .188, .19, .19).rotation.x = -.28;
  add(m, ball, hair, 0, 1.83, -.085, .19, .2, .12);
  add(m, lathe([[0, 1.14], [.12, 1.17], [.2, 1.34], [.19, 1.56], [.17, 1.76], [.13, 1.93], [0, 1.99]]), hair, 0, 0, -.165, 1.05, 1, .42);
  for (const s of [-1, 1]) { add(m, new T.CapsuleGeometry(.045, .2, 3, 8), hair, s * .165, 1.77, .02, 1, 1, 1.3); add(m, new T.CapsuleGeometry(.036, .2, 3, 8), hair, s * .19, 1.54, .07, 1, 1, 1).rotation.z = s * .16; }
  add(m, ball, hair, -.06, 1.985, .085, .12, .05, .09).rotation.z = .3;
  /* slimmer arms and shaped legs */
  for (const [i, a] of m.arms.entries()) {
    a.position.x = (i ? 1 : -1) * .31; a.position.y = 1.52; for (const o of [...a.children]) if (o !== m.gun) a.remove(o);
    add(a, ball, top, 0, -.02, 0, .078, .085, .082); add(a, new T.CylinderGeometry(.052, .042, .34, 10), skin, 0, -.21, 0); add(a, new T.CylinderGeometry(.042, .03, .3, 10), skin, 0, -.52, 0); add(a, ball, skin, 0, -.7, 0, .04, .06, .03);
  }
  for (const l of m.legs) {
    l.position.x *= .82; for (const o of [...l.children]) l.remove(o);
    add(l, new T.CylinderGeometry(.125, .085, .46, 12), jeans, 0, -.22, 0); add(l, new T.CylinderGeometry(.085, .052, .38, 12), jeans, 0, -.63, 0); add(l, ball, jeans, 0, -.45, 0, .086, .08, .086);
    add(l, BOX, cm(0x14151a), 0, -.86, .05, .13, .09, .27); add(l, BOX, cm(0x14151a), 0, -.82, -.05, .09, .12, .08);
  }
}
if (save.partner && !PARTNERS[save.partner]) save.partner = 'lucia';
if (mate) feminine(mate.mesh);
const hooks12 = ({ SFX, doors, flights, tills, goInside, goOut, rob, scare, inner12: () => inner, floor12: () => floor12, ctxNow: () => ctxNow, overlap, BLD, WEAPONS, save: () => save, enterCar: c => enterCar(c), jacked, lockDoor, P, peds, weaponSet: i => { P.weapon = i; }, shoot: () => fireGun() });
