
/* ================= ENGINE 13: falls, residents, gardens, casino tables, fixtures, hunger ================= */

/* ---------- bodies fall with the force that killed them ---------- */
const rags = [], Y13 = new T.Vector3(0, 1, 0);
let shot13 = { x: 0, z: 1, t: -9 }, blast13 = { x: 0, z: 0, t: -9 };
const now13 = () => performance.now() / 1000;
const _bullet13 = bullet;
bullet = (o, d, ...rest) => { const l = Math.hypot(d.x, d.z) || 1; shot13 = { x: d.x / l, z: d.z / l, t: now13() }; return _bullet13(o, d, ...rest); };
const _blast13 = blast;
blast = (x, y, z, r, ...rest) => {
  blast13 = { x, z, t: now13() };
  const out = _blast13(x, y, z, r, ...rest);
  if (typeof crowd !== 'undefined' && typeof wake === 'function') {
    const rad = Math.max(8, r || 10);
    for (let i = crowd.length - 1; i >= 0; i--) {
      const q = crowd[i];
      if (Math.hypot(q.x - x, q.z - z) <= rad) {
        const p = wake(q);
        if (p) killPed(p, true);
      }
    }
  }
  return out;
};
function ragdoll(o, mesh, byPlayer) {
  const base = o.y || 0;
  let car = null, cs = 4;
  for (const c of cars) { const s = Math.hypot(c.vx, c.vz); if (s > cs && Math.abs(c.x - o.x) < 5 && Math.abs(c.z - o.z) < 5 && Math.abs((c.y || 0) - base) < 2) { car = c; cs = s; } }
  let dx, dz, speed, up, spin, roll = false;
  if (car) { dx = car.vx / cs; dz = car.vz / cs; speed = Math.min(16, cs * .75); up = 2 + Math.min(5, cs * .18); spin = 3 + cs * .2; roll = true; }
  else if (now13() - blast13.t < .3 && Math.hypot(o.x - blast13.x, o.z - blast13.z) < 14) { const d = Math.hypot(o.x - blast13.x, o.z - blast13.z) || 1; dx = (o.x - blast13.x) / d; dz = (o.z - blast13.z) / d; speed = 8; up = 6; spin = 7; roll = true; }
  else {
    if (byPlayer && now13() - shot13.t < .5) { dx = shot13.x; dz = shot13.z; }
    else {
      let a = null, bd = 60; for (const q of peds) if (q !== o && !q.dead && (q.aiming || q.foe)) { const d = Math.hypot(q.x - o.x, q.z - o.z); if (d < bd) { bd = d; a = q; } }
      const s = a || (o !== P ? P : { x: o.x - Math.sin(o.yaw || 0), z: o.z - Math.cos(o.yaw || 0) }); const d = Math.hypot(o.x - s.x, o.z - s.z) || 1; dx = (o.x - s.x) / d; dz = (o.z - s.z) / d;
    }
    speed = 2.2; up = .8; spin = 2.6;
    if (o.flee > 0) speed += 1.5;
  }
  const i = rags.findIndex(r => r.o === o); if (i >= 0) rags.splice(i, 1);
  rags.push({ o, mesh, base, dx, dz, vx: dx * speed, vz: dz * speed, vy: up, h: 1, tilt: 0, tiltV: spin, roll: 0, rolls: roll, yaw: mesh.rotation.y || o.yaw || 0, t: 0 });
}
const qa = new T.Quaternion(), qb = new T.Quaternion(), va = new T.Vector3();
function updateRags(dt) {
  for (let i = rags.length - 1; i >= 0; i--) {
    const r = rags[i], o = r.o, m = r.mesh; r.t += dt;
    if (r.t > 6 || (o !== P && !o.dead) || (o === P && state !== 'down')) { rags.splice(i, 1); continue; }
    r.vy -= 17 * dt; r.h += r.vy * dt; o.x += r.vx * dt; o.z += r.vz * dt;
    if (collide(o, .35)) { r.vx *= -.2; r.vz *= -.2; }
    const speed = Math.hypot(r.vx, r.vz), floor = .22 + .78 * Math.max(0, Math.cos(Math.min(r.tilt, Math.PI / 2)));
    const air = r.h > floor + .05;
    if (r.rolls && air) r.tilt += r.tiltV * dt;
    else {
      const rest = Math.PI / 2 + Math.round((r.tilt - Math.PI / 2) / (Math.PI * 2)) * Math.PI * 2;
      if (r.tilt < rest) { r.tiltV += 11 * dt * Math.sin(Math.min(r.tilt, 1.4) + .25); r.tilt = Math.min(rest, r.tilt + r.tiltV * dt); }
      else r.tilt = Math.max(rest, r.tilt - 9 * dt);
      if (r.tilt === rest) r.tiltV = 0;
    }
    if (r.h <= floor) {
      r.h = floor; if (r.vy < -4) { r.vy *= -.28; if (o !== P) SFX.thud(.2 * loud(o.x, o.z, 40)); } else r.vy = 0;
      const k = Math.exp(-dt * (r.rolls ? 1.7 : 5)); r.vx *= k; r.vz *= k;
    }
    if (r.rolls && !air && r.tilt > 1.3) r.roll += speed / .34 * dt;
    /* orientation: tip the head along the travel direction, or sideways and roll over and over */
    va.set(r.rolls ? r.dx : r.dz, 0, r.rolls ? r.dz : -r.dx).normalize();
    qa.setFromAxisAngle(va, r.tilt); qb.setFromAxisAngle(Y13, r.yaw); qa.multiply(qb);
    if (r.roll) { va.set(r.dz, 0, -r.dx); qb.setFromAxisAngle(va, r.roll); qa.premultiply(qb); }
    m.quaternion.copy(qa); va.set(0, 1, 0).applyQuaternion(qa);
    m.position.set(o.x - va.x, r.base + r.h - va.y, o.z - va.z);
    for (let k = 0; k < 2; k++) { const fl = r.t < 1.2 || speed > 1.5 ? Math.sin(r.t * 13 + k * 2.4) * .8 : (k ? .25 : -.35); m.arms[k].rotation.x = -1.2 * (k ? 1 : .4) + fl; m.legs[k].rotation.x = fl * (k ? -.5 : .5); }
  }
}
const _killPed13 = killPed;
killPed = (p, by) => { const was = !!p.dead; _killPed13(p, by); if (!was && p.dead && p.mesh) ragdoll(p, p.mesh, by); };
const _down13 = down;
down = kind => { const was = state; _down13(kind); if (kind === 'wasted' && was === 'play' && state === 'down' && !P.car && !swim.on) ragdoll(P, P.mesh, false); };

/* ---------- landscapes and parked cars around homes, offices and towers ---------- */
const gardens = { lawn: [], sand: [], slab: [], hedge: [], shrub: [], flower: [], rock: [], bamboo: [], trunk: [], crown: [], basin: [], water: [], mail: [] };
const parkedCars = [];
{ const used = [];
  const clear = (x, z, r) => !onRoad(x, z) && freeSpot(x, z, r) && !doors.some(d => Math.abs(d.x - x) < 1.4 && Math.abs(d.z - z) < 1.4) && !used.some(u => Math.hypot(u[0] - x, u[1] - z) < u[2] + r);
  const colours = [0xd6453d, 0x2e7dd1, 0xf2c14e, 0xf4f6f8, 0x17181d, 0x3fa06a, 0x8e5bd0, 0xc4ccd4, 0xc2622a];
  doors.forEach((d, n) => {
    const tx = d.fz, tz = -d.fx, ry = Math.atan2(d.fx, d.fz), style = d.seed % 4;
    const at = (side, out) => [d.ex + tx * side + d.fx * out, d.ez + tz * side + d.fz * out];
    /* a car at the kerb or in the drive */
    if (n % 2 === 0) for (const side of [5.6, -5.6, 8.5, -8.5]) {
      const [x, z] = at(side, 2.1);
      if ([-1.6, 0, 1.6].every(k => clear(x + tx * k, z + tz * k, 1.05))) { parkedCars.push({ x, z, yaw: Math.atan2(tx, tz), color: colours[(n * 5) % colours.length], type: ['sedan', 'hatch', 'sport', 'coupe', 'suv'][n % 5], car: null }); used.push([x, z, 2.4]); break; }
    }
    for (let k = 0; k < 4; k++) { const [x, z] = at(0, .8 + k * .75); if (!onRoad(x, z)) gardens.slab.push([x, .06, z, ry]); }
    for (const e of [-1, 1]) for (const [side, out] of [[2.6, .8], [4.2, 1.5], [3.2, 2.8]]) {
      const [x, z] = at(e * side, out); if (!clear(x, z, .7)) continue; used.push([x, z, .8]);
      const bed_ = (style === 1 ? gardens.sand : gardens.lawn); bed_.push([x, .045 + (out > 2 ? .004 : 0), z, ry, 1.7, 1, 1.5]);
      if (out < 1) {
        if (style === 0) for (let f = 0; f < 7; f++) gardens.flower.push([x + rand(-.6, .6), .22, z + rand(-.5, .5), rand(6), 1, 1, 1]);
        else if (style === 1) for (let f = 0; f < 3; f++) gardens.rock.push([x + rand(-.5, .5), .15, z + rand(-.4, .4), rand(6), rand(.6, 1.6), rand(.5, 1), rand(.6, 1.4)]);
        else if (style === 2) for (let f = 0; f < 3; f++) gardens.shrub.push([x + rand(-.5, .5), .3, z + rand(-.4, .4), rand(6), rand(.6, 1.1), rand(.6, 1.2), rand(.6, 1.1)]);
        else { gardens.hedge.push([x, .42, z, ry, 1, 1, 1]); addCollider(x - .45, x + .45, z - .45, z + .45, .9); }
      } else if (out < 2) {
        if (style === 1) for (let f = 0; f < 5; f++) { const h = rand(.8, 1.5); gardens.bamboo.push([x + rand(-.4, .4), h, z + rand(-.4, .4), 0, 1, h, 1]); }
        else if (style === 2) { gardens.trunk.push([x, 1.4, z, 0, 1, 1, 1]); for (let f = 0; f < 6; f++) gardens.crown.push([x, 2.8, z, f * 1.047, 1, 1, 1]); addCollider(x - .15, x + .15, z - .15, z + .15, 3); }
        else if (style === 3 && e > 0) { gardens.basin.push([x, .22, z]); gardens.water.push([x, .45, z]); addCollider(x - .7, x + .7, z - .7, z + .7, .5); }
        else gardens.shrub.push([x, .5, z, rand(6), 1.2, 1.5, 1.2]);
      } else if (d.house && e > 0) gardens.mail.push([x, .6, z, ry]);
      else for (let f = 0; f < 3; f++) gardens.flower.push([x + rand(-.5, .5), .22, z + rand(-.5, .5), rand(6)]);
    }
  });
  const inst = (geo, m, list) => { if (list.length) instanced(geo, m, list, false); };
  inst(new T.BoxGeometry(1, .03, 1), mat(0x3f8f3f, { roughness: .95 }), gardens.lawn);
  inst(new T.BoxGeometry(1, .03, 1), mat(0xd9c9a0, { roughness: .95 }), gardens.sand);
  inst(new T.BoxGeometry(.9, .03, .55), mat(0xb9b4a8, { roughness: .8 }), gardens.slab);
  inst(new T.BoxGeometry(.9, .8, .7), mat(0x2f6f35, { roughness: .9 }), gardens.hedge);
  inst(new T.IcosahedronGeometry(.42, 0), mat(0x4a9a48, { roughness: .9 }), gardens.shrub);
  const petals = instanced(new T.IcosahedronGeometry(.13, 0), mat(0xffffff, { roughness: .7 }), gardens.flower.length ? gardens.flower : [[0, -9, 0]], false), fc = new T.Color();
  for (let i = 0; i < petals.count; i++) petals.setColorAt(i, fc.setHex([0xe85d75, 0xf2b134, 0x9b6bd1, 0xf4f1e8, 0xff7f50][(i / 7 | 0) % 5]));
  inst(new T.DodecahedronGeometry(.28, 0), mat(0x8a8a86, { roughness: .95 }), gardens.rock);
  inst(new T.CylinderGeometry(.045, .06, 2, 5), mat(0x8aa83a, { roughness: .7 }), gardens.bamboo);
  inst(new T.CylinderGeometry(.1, .18, 2.8, 6), mat(0x8a6a48), gardens.trunk);
  inst(new T.ConeGeometry(.3, 1.9, 4).scale(1, 1, .2).rotateZ(-Math.PI / 2 - .3).translate(.85, 0, 0), mat(0x2f8a4a, { roughness: .8 }), gardens.crown);
  inst(new T.CylinderGeometry(.75, .85, .45, 14), mat(0xc8c2b4, { roughness: .6 }), gardens.basin);
  inst(new T.CylinderGeometry(.62, .62, .04, 14), mat(0x4ab8e0, { roughness: .08, metalness: .6 }), gardens.water);
  inst(new T.BoxGeometry(.34, .3, .5), mat(0x2f4a6f, { roughness: .5, metalness: .3 }), gardens.mail);
}
const parkMesh = flowGeo.map(([g, m, tint]) => { const im = new T.InstancedMesh(g, m, Math.max(1, parkedCars.length)); im.frustumCulled = false; if (tint) for (let i = 0; i < parkedCars.length; i++) im.setColorAt(i, new T.Color(parkedCars[i].color)); im.count = parkedCars.length; scene.add(im); return im; });
parkedCars.forEach((p, i) => {
  const o = new T.Object3D(); o.position.set(p.x, 0, p.z); o.rotation.y = p.yaw; o.updateMatrix(); for (const im of parkMesh) im.setMatrixAt(i, o.matrix);
  const hx = Math.abs(Math.sin(p.yaw)) * 2 + Math.abs(Math.cos(p.yaw)) * .95, hz = Math.abs(Math.cos(p.yaw)) * 2 + Math.abs(Math.sin(p.yaw)) * .95;
  addCollider(p.x - hx, p.x + hx, p.z - hz, p.z + hz, 1.4); p.col = colliders[colliders.length - 1];
});
/* walk up to a parked car and it becomes one you can take */
function updateParked() {
  if (INNER.on) return;
  const who = P.car || P;
  parkedCars.forEach((p, i) => {
    if (p.car || Math.abs(p.x - who.x) > 7 || Math.abs(p.z - who.z) > 7) return;
    removeCollider(p.col); for (const im of parkMesh) { im.setMatrixAt(i, zero); im.instanceMatrix.needsUpdate = true; }
    p.car = makeCar(p.type, p.x, p.z, p.yaw, p.color); p.car.keep = true; p.car.driver = null;
  });
}

/* ---------- citizens with a home and a job ---------- */
const citizens = [];
const ringOf = (d) => {                        // where the doorway meets the pavement
  const inCity = Math.abs(d.x) < HALF && Math.abs(d.z) < HALF;
  if (!inCity) return { x: d.x + d.fx * 2.4, z: d.z + d.fz * 2.4, inCity };
  const i = Math.floor((d.x + HALF) / CELL), j = Math.floor((d.z + HALF) / CELL);
  return { x: d.fx ? blockC(i) + d.fx * 26.6 : d.x, z: d.fz ? blockC(j) + d.fz * 26.6 : d.z, inCity, i, j, edge: d.fx ? (d.fx > 0 ? 1 : 3) : d.fz > 0 ? 2 : 0 };
};
function routeBetween(a, b) {
  const A = ringOf(a), B = ringOf(b), pts = [[a.x, a.z], [A.x, A.z]];
  if (A.inCity && B.inCity && A.i === B.i && A.j === B.j) {
    const cx = blockC(A.i), cz = blockC(A.j), corner = [[cx + 26.6, cz - 26.6], [cx + 26.6, cz + 26.6], [cx - 26.6, cz + 26.6], [cx - 26.6, cz - 26.6]];   // after edge 0,1,2,3
    let e = A.edge; const fwd = (B.edge - A.edge + 4) % 4;
    if (fwd <= 2) for (let k = 0; k < fwd; k++, e = (e + 1) % 4) pts.push(corner[e]); else pts.push(corner[(A.edge + 3) % 4]);
  }
  pts.push([B.x, B.z], [b.x, b.z]); return pts;
}
{ const pool = doors.filter(d => freeSpot(d.x, d.z, .35));
  const near = (d, want) => { let best = null, bd = 95; for (const o of pool) if (o !== d && want(o)) { const r = Math.hypot(o.x - d.x, o.z - d.z) * (.6 + Math.random()); if (r < bd) { bd = r; best = o; } } return best; };
  pool.forEach((d, n) => {
    const home = d, work = near(d, o => !o.house) || near(d, () => true) || d;
    const errand = near(d, o => o !== work) || work;
    const q = member({ x: 1e7, z: 1e7, yaw: 0, still: false });
    citizens.push({ q, home, work, errand, at: home, inside: true, t: rand(1, 40), path: null, leg: 0, stuck: 0, n });
  });
}
function nextPlace(c) {
  const h = clock / 60;
  if (c.at === c.home) return h > 6.5 && h < 17 ? (Math.random() < .75 ? c.work : c.errand) : h < 23 && h >= 17 ? (Math.random() < .55 ? c.errand : c.home) : c.home;
  if (c.at === c.work) return h >= 17 || h < 6.5 ? c.home : Math.random() < .5 ? c.errand : c.work;
  return h >= 20 || h < 6.5 ? c.home : Math.random() < .5 ? c.work : c.home;
}
function updateCitizens(dt) {
  for (const c of citizens) {
    const q = c.q;
    if (woken.some(p => p.from === q) || !crowd.includes(q)) continue;
    if (c.inside) {
      if ((c.t -= dt) > 0) continue;
      const to = nextPlace(c);
      if (to === c.at) { if (c.at === c.home && (clock < 390 || clock > 1380)) { c.t = rand(20, 60); continue; } const out = { x: c.at.x + c.at.fx * 1.6, z: c.at.z + c.at.fz * 1.6 }; c.path = [[c.at.x, c.at.z], [out.x, out.z], [c.at.x, c.at.z]]; }
      else c.path = routeBetween(c.at, to);
      c.to = to; c.inside = false; c.leg = 1; c.stuck = 0; c.pause = 0; q.x = c.path[0][0]; q.z = c.path[0][1]; q.still = false; continue;
    }
    const g = c.path[c.leg], dx = g[0] - q.x, dz = g[1] - q.z, d = Math.hypot(dx, dz);
    const far = Math.abs(q.x - P.x) > 110 || Math.abs(q.z - P.z) > 110;
    if (c.pause > 0) { c.pause -= dt; q.still = true; continue; }
    q.still = false;
    if (d < .7) {
      if (++c.leg >= c.path.length) { c.at = c.to; c.inside = true; c.t = rand(8, 45); q.x = q.z = 1e7; }
      else if (Math.random() < .12) c.pause = rand(2, 5);
      c.stuck = 0; continue;
    }
    const s = Math.min(d, q.v * dt); q.yaw = Math.atan2(dx, dz); q.x += dx / d * s; q.z += dz / d * s;
    if (!far) { c.stuck += dt; if (c.stuck > 4) { if (Math.hypot(q.x - (c.ox ?? 1e9), q.z - (c.oz ?? 0)) < 1.5) { q.x = g[0]; q.z = g[1]; } c.ox = q.x; c.oz = q.z; c.stuck = 0; } }
  }
}

/* ---------- indoors: whoever lives or works there is using the place ---------- */
const occupants = [];
const SPOTS = {                                 // x, z, yaw, what they do
  living: [[2.2, 2.5, Math.PI, 'sit'], [-3, -7.3, Math.PI, 'cook'], [-4.1, -4.8, 0, 'eat'], [3.9, 2.5, Math.PI, 'sit']],
  bed: [[3, -5.2, 0, 'sleep'], [-4, -6.45, Math.PI, 'type'], [5, 6.5, Math.PI, 'sit']],
  office: [[-4, -5.65, Math.PI, 'type'], [3, -5.65, Math.PI, 'type'], [9.55, .3, -Math.PI / 2, 'sit'], [0, -4.5, 0, 'work']],
  desks: [[-4, -4.35, Math.PI, 'type'], [1, -4.35, Math.PI, 'type'], [6, -4.35, Math.PI, 'type'], [1, 1.35, Math.PI, 'type'], [6, 1.35, Math.PI, 'type']],
  studio: [[-4, -3.9, Math.PI, 'work'], [1, -4.9, Math.PI, 'work'], [-3, 5.9, Math.PI, 'sit']],
  lounge: [[1, -7.2, 0, 'work'], [-1, -4.4, Math.PI, 'sit'], [3, -4.4, Math.PI, 'sit'], [5, 4.9, Math.PI, 'sit']],
  stock: [[-3, 1.5, Math.PI / 2, 'carry'], [8, -5.8, Math.PI, 'type'], [6, 5.9, Math.PI, 'sit']],
};
const _goInside13 = goInside;
goInside = o => {
  _goInside13(o); occupants.length = 0;
  o.themes.forEach((th, level) => {
    const spots = (SPOTS[th] || []).slice(); if (o.upstairs && !level) return;
    const h = clock / 60, night = h > 22 || h < 6;
    const count = Math.min(spots.length, th === 'bed' && night ? 1 : th === 'desks' && !night ? 4 : 1 + ((o.seed + level) % 2) + (night ? 0 : 1));
    for (let k = 0; k < count; k++) {
      const s = spots.splice(night && th === 'bed' ? 0 : (o.seed * 7 + k * 3) % spots.length, 1)[0];
      if (s[3] === 'sleep' && !night) s[3] = 'sit';
      const mesh = person(pick(shirts), pick([0x2b3348, 0x5a4a3a, 0x1f2024, 0x7a8aa0]), pick([0x20140c, 0x4a2c18, 0xc9a24a, 0x14151a]));
      const item = box(.22, .14, .22, cm(s[3] === 'eat' ? 0xf2b134 : s[3] === 'carry' ? 0xc9a878 : s[3] === 'cook' ? 0x23262e : 0xf4f1e8), 0, -.72, .12, mesh.arms[1]);
      item.visible = ['eat', 'carry', 'cook', 'work', 'sit'].includes(s[3]); if (s[3] === 'carry') item.scale.set(.6, .45, .5);
      inner[level ? 'up' : 'low'].add(mesh); occupants.push({ mesh, x: IX + s[0], z: IZ + s[1], y: level * 4, yaw: s[2], act: s[3], phase: rand(6) });
    }
  });
};
function updateOccupants() {
  if (!inner) { occupants.length = 0; return; }
  const t = now13();
  for (const o of occupants) {
    const m = o.mesh, k = t * 3 + o.phase, a = m.arms, l = m.legs;
    let x = o.x, z = o.z, y = o.y, yaw = o.yaw;
    a[0].rotation.x = a[1].rotation.x = 0; l[0].rotation.x = l[1].rotation.x = 0; m.rotation.order = 'YXZ'; m.rotation.x = 0;
    if (o.act === 'sit' || o.act === 'type' || o.act === 'eat') { y -= .3; l[0].rotation.x = l[1].rotation.x = -1.5; }
    if (o.act === 'sit') { a[0].rotation.x = -.5; a[1].rotation.x = -.6 - Math.max(0, Math.sin(k * .5)) * 1.3; }
    if (o.act === 'type') { a[0].rotation.x = -1.2 + Math.sin(k * 5) * .14; a[1].rotation.x = -1.2 - Math.sin(k * 5) * .14; }
    if (o.act === 'eat') { a[0].rotation.x = -.9; a[1].rotation.x = -1 - Math.abs(Math.sin(k * .8)) * 1.3; }
    if (o.act === 'cook') { x += Math.sin(k * .3) * 1.4; a[0].rotation.x = -1; a[1].rotation.x = -1.1 + Math.sin(k * 3) * .35; }
    if (o.act === 'work') { a[0].rotation.x = -.6; a[1].rotation.x = -1.5 + Math.sin(k * 2) * .4; }
    if (o.act === 'carry') { const s = Math.sin(k * .25); x += s * 3.6; z += 2.8; yaw = Math.cos(k * .25) > 0 ? Math.PI / 2 : -Math.PI / 2; a[0].rotation.x = a[1].rotation.x = -1.2; l[0].rotation.x = Math.sin(k * 3) * .6; l[1].rotation.x = -l[0].rotation.x; }
    if (o.act === 'sleep') { y += 1.02; z += 1.3; m.rotation.x = -Math.PI / 2; yaw = 0; }
    m.position.set(x, y, z); m.rotation.y = yaw;
  }
}

/* ---------- casino: cards, chips, a ball that runs round the wheel, and players ---------- */
const casino13 = { sitters: [], chips: [], balls: [] };
{ const u = cas, at = (ux, v) => u.at(ux, v);
  const cardTex = (r, s) => canvasTex(64, 92, g => { g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, 64, 92); g.strokeStyle = '#999'; g.strokeRect(1, 1, 62, 90); g.fillStyle = s === '♥' || s === '♦' ? '#c22a2a' : '#111'; g.textAlign = 'center'; g.font = '900 30px sans-serif'; g.fillText(r, 20, 32); g.font = '46px sans-serif'; g.fillText(s, 34, 76); });
  const faces = [['A', '♠'], ['K', '♥'], ['Q', '♣'], ['J', '♦'], ['10', '♠'], ['7', '♥']].map(([r, s]) => new T.MeshBasicMaterial({ map: cardTex(r, s) }));
  const backM = new T.MeshBasicMaterial({ map: canvasTex(64, 92, g => { g.fillStyle = '#8a1c2c'; g.fillRect(0, 0, 64, 92); g.strokeStyle = '#f4f1e8'; g.lineWidth = 4; g.strokeRect(5, 5, 54, 82); for (let k = 8; k < 90; k += 12) { g.beginPath(); g.moveTo(8, k); g.lineTo(56, k + 8); g.stroke(); } }) });
  const cardG = new T.PlaneGeometry(.3, .43).rotateX(-Math.PI / 2);
  const card = (x, y, z, m, ry = 0) => { const c = new T.Mesh(cardG, m); c.position.set(x, y, z); c.rotation.y = ry; c.userData.dyn = true; scene.add(c); return c; };
  const chipList = [];
  const stack = (x, y, z, col, n) => { for (let k = 0; k < n; k++) chipList.push([x, y + k * .036, z, col]); };
  const tones = [0xd6453d, 0x2e7dd1, 0x2fa37b, 0x17181d, 0xf2c14e];
  const player = (x, z, yaw, table, y) => {
    const mesh = person(pick(shirts), pick([0x2b3348, 0x1f2024, 0x5a4a3a]), pick([0x20140c, 0x4a2c18, 0xc9a24a, 0x14151a])); mesh.visible = false;
    const chip = box(.13, .1, .13, cm(pick(tones)), 0, 0, 0, scene); chip.userData.dyn = true; chip.visible = false;
    casino13.sitters.push({ mesh, chip, x, z, yaw, table, y, phase: rand(9) });
  };
  for (const [ux, v] of [[-6, 22], [4, 22], [-6, 36], [4, 36]]) {
    const [x, z] = at(ux, v), y = 1.075;
    for (let k = 0; k < 2; k++) card(x - .2 + k * .34, y, z + .55, k ? faces[(ux + v + 60) % 6] : backM);
    for (const e of [-1.5, 0, 1.5]) {
      for (let k = 0; k < 2; k++) card(x + e - .14 + k * .22, y + k * .003, z - .55 - k * .04, faces[(k * 3 + Math.abs(e * 2 | 0) + v) % 6], (k - .5) * .3);
      for (let k = 0; k < 3; k++) stack(x + e + .34 + k * .15, 1.08, z - .9, tones[(k + v) % 5], 3 + ((k * 5 + v + (e * 2 | 0)) % 6 + 6) % 6);
      stack(x + e, 1.08, z - .2, tones[(v + (e | 0) + 5) % 5], 3);
      player(x + e, z - 2.15, 0, [x, z], -.2);
    }
    for (let k = 0; k < 8; k++) stack(x - .7 + k * .2, 1.08, z + 1, tones[k % 5], 6);
  }
  for (const v of [14, 26, 38]) {
    const [x, z] = at(17, v), y = 1.115;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const c = box(.36, .006, .5, cm((i + j) % 2 ? 0xb8222c : 0x14151a), x + .1 + i * .4, y, z - .55 + j * .55, scene); c.userData.dyn = false; }
    for (let k = 0; k < 9; k++) stack(x + .1 + (k * 7 % 6) * .4, 1.13, z - .55 + (k % 3) * .55, tones[k % 5], 1 + k % 4);
    for (const [ex, ez, yaw] of [[-.2, -2.2, 0], [1.6, -2.2, 0], [1.6, 2.2, Math.PI], [3.6, 0, -Math.PI / 2]]) player(x + ex, z + ez, yaw, [x + .9, z], 0);
  }
  for (const [ux, v] of [[-14, 46], [0, 45.5], [14, 46]]) {
    const [x, z] = at(ux, v);
    for (let k = 0; k < 8; k++) stack(x - 1.5 + k * .42, 1.07, z - .6 + (k % 3) * .5, tones[k % 5], 2 + k % 5);
    if (ux === 14) for (let k = 0; k < 6; k++) card(x - .9 + k * .36, 1.075, z - .1, faces[k]);
    for (const e of [-1.8, 0, 1.8]) player(x + e, z - 2.1, 0, [x, z], 0);
  }
  const chips = new T.InstancedMesh(new T.CylinderGeometry(.075, .075, .03, 10), mat(0xffffff, { roughness: .45 }), chipList.length), o = new T.Object3D(), c = new T.Color();
  chipList.forEach(([x, y, z, col], i) => { o.position.set(x, y, z); o.updateMatrix(); chips.setMatrixAt(i, o.matrix); chips.setColorAt(i, c.setHex(col)); }); chips.userData.dyn = true; scene.add(chips);
  /* roulette: a bowl, numbered pockets and a ball that drops in */
  for (const w of casinoFx.wheels) if (w.g.userData.ball) {
    const p = w.g.position;
    const rim = new T.Mesh(new T.TorusGeometry(.86, .09, 8, 30).rotateX(Math.PI / 2), mat(0x6a3a18, { roughness: .2, metalness: .4 })); rim.position.set(p.x, p.y + .06, p.z); rim.userData.dyn = true; scene.add(rim);
    for (let k = 0; k < 24; k++) { const s = box(.02, .05, .16, gold9, Math.cos(k / 24 * 6.283) * .63, .02, Math.sin(k / 24 * 6.283) * .63, w.g); s.rotation.y = -k / 24 * 6.283 + Math.PI / 2; }
    box(.1, .3, .1, gold9, 0, .15, 0, w.g); box(.5, .04, .06, gold9, 0, .3, 0, w.g); box(.06, .04, .5, gold9, 0, .3, 0, w.g);
    const ball = w.g.userData.ball; ball.visible = false;
    const real = new T.Mesh(new T.SphereGeometry(.075, 10, 8), lit(0xffffff)); real.userData.dyn = true; scene.add(real);
    casino13.balls.push({ m: real, wheel: w.g, t: rand(0, 9), a: 0, pocket: 0 });
  }
}
function updateCasino13(dt) {
  const near = !INNER.on && Math.hypot(P.x - cas.cx, P.z - cas.z) < 55, t = now13();
  for (const s of casino13.sitters) { s.mesh.visible = near; s.chip.visible = false; }
  if (!near) return;
  for (const b of casino13.balls) {
    b.t += dt; const k = b.t % 9, p = b.wheel.position;
    let r, a, y = .1;
    if (k < 5) { b.a -= dt * (11 - k * 1.7); a = b.a; r = k < 3.6 ? .78 : .78 - (k - 3.6) * .15; if (k > 3.6) y += Math.abs(Math.sin(k * 17)) * .12 * (5 - k); b.pocket = b.a + b.wheel.rotation.y; }
    else { a = b.pocket - b.wheel.rotation.y; r = .57; y = .06; b.a = a; }
    b.m.position.set(p.x + Math.cos(a) * r, p.y + y, p.z + Math.sin(a) * r);
  }
  for (const s of casino13.sitters) {
    const m = s.mesh, k = (t * .45 + s.phase) % 4;
    m.position.set(s.x, s.y, s.z); m.rotation.y = s.yaw;
    if (s.y < 0) { m.legs[0].rotation.x = m.legs[1].rotation.x = -1.5; }
    const reach = k < 1 ? Math.sin(k * Math.PI) : 0, cheer = (t * .11 + s.phase) % 6 < .35;
    m.arms[1].rotation.x = cheer ? -2.8 : -.7 - reach * .8; m.arms[0].rotation.x = cheer ? -2.8 : -.7 - Math.sin(t * 1.3 + s.phase) * .15;
    if (reach > .02) { const f = .45 + Math.min(1, k) * .9; s.chip.visible = true; s.chip.position.set(s.x + Math.sin(s.yaw) * f, 1.12 + reach * .18, s.z + Math.cos(s.yaw) * f); }
  }
}

/* ---------- the stadium has a fixture list ---------- */
const TEAMS = [['Tide', 0x2e7dd1], ['Palms', 0x2fa37b], ['Rovers', 0xd6453d], ['Gulls', 0xf4f6f8], ['Lanterns', 0xf2c14e], ['Dockers', 0x8e5bd0]];
const SLOTS13 = [[540, 660], [780, 900], [1020, 1140], [1200, 1320]];       // 09:00, 13:00, 17:00, 20:00
const hhmm = m => `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60 | 0).padStart(2, '0')}`;
let day13 = 0, lastClock = clock, fixtureKey = '';
const pairOf = i => { const a = (i * 5 + 0) % 6, b = (a + 1 + (i * 3 + (i / 6 | 0)) % 5) % 6; return [TEAMS[a], TEAMS[b]]; };
function fixtureAt() {
  for (let s = 0; s < 4; s++) { const [from, to] = SLOTS13[s]; if (clock < to) return { i: day13 * 4 + s, from, to, live: clock >= from }; }
  return { i: day13 * 4 + 4, from: SLOTS13[0][0], to: SLOTS13[0][1], live: false };
}
for (let k = 0; k < 4; k++) { const team = k < 2 ? 0 : 1, m = person(0xffffff, 0xffffff, 0x20140c), hx = (k % 2 ? 1 : -1) * 6, hz = (team ? 1 : -1) * 34; m.visible = false; match.players.push({ m, x: match.cx + hx, z: hz, team, hx, hz, yaw: 0, phase: rand(7) }); }
function paintTeams(a, b) {
  for (const q of match.players) q.m.children[3].material = q.m.children[2].material = cm(q.team ? b[1] : a[1]);
  const col = new T.Color(); match.fans.forEach((f, i) => match.crowd.setColorAt(i, col.setHex(i % 5 === 0 ? 0xeeeae0 : f[0] < match.cx ? a[1] : b[1]))); match.crowd.instanceColor.needsUpdate = true;
}
const _updateStadium13 = updateStadium;
updateStadium = dt => {
  if (clock < lastClock - 600) day13++; lastClock = clock;
  const fx = fixtureAt(), [a, b] = pairOf(fx.i), key = fx.i + (fx.live ? 'live' : 'next'), mid = (fx.from + fx.to) / 2;
  match.idle = !fx.live; match.half = fx.live && clock > mid - 6 && clock < mid + 6;
  match.names = a[0].toUpperCase() + '  v  ' + b[0].toUpperCase();
  match.note = fx.live ? (match.half ? 'HALF TIME' : '') : 'KICK OFF ' + hhmm(fx.from);
  const sig = key + (match.half ? 'h' : '');
  if (sig !== fixtureKey) {
    const near = Math.hypot(P.x - match.cx, P.z) < 120, ended = fixtureKey.includes('live') && !key.startsWith(fixtureKey.split('live')[0] + 'live');
    if (ended) { match.result = match.last + '  ' + match.score.join(' : '); if (near) banner('Full time', match.result, '#ffd23f', 3); }
    if (!fixtureKey.startsWith(fx.i + '')) { match.score = [0, 0]; match.ball.position.set(match.cx, .5, 0); match.vx = match.vz = 0; paintTeams(a, b); }
    if (fx.live && near) banner(match.half ? 'Half time' : 'Kick off', `${a[0]} v ${b[0]}`, '#ff5d8f', 2.5);
    fixtureKey = sig; match.last = a[0] + ' v ' + b[0]; match.board();
  }
  match.crowd.visible = !match.idle;
  _updateStadium13(dt);
};

/* ---------- hunger ---------- */
/* a missing or broken value (older saves stored NaN as null) starts you fed, not starving */
if (!Number.isFinite(save.food)) save.food = 80;
let eating = 0, hungerSaid = 0, foodT = 0;
function feed13(n, name) {
  save.food = clamp(save.food + n, 0, 100); eating = 2.6; hungerSaid = 0; persist(); SFX.munch();
  if (name) banner(name, 'Hunger ' + Math.round(save.food) + '%', '#8ff0a4', 1.8);
}
if (save.hunger !== 'off') save.hunger = 'on';
function setHunger13(mode) {
  save.hunger = mode === 'off' ? 'off' : 'on';
  if (foodBar && foodBar.parentNode) foodBar.parentNode.style.display = save.hunger === 'off' ? 'none' : '';
  if (save.hunger === 'off') save.food = Math.max(save.food, 80);
  persist();
}
if (typeof TABS !== 'undefined' && TABS.settings) {
  const _setTab13 = TABS.settings;
  TABS.settings = () => {
    const row = el7('div', 'hungerTab', '', PAGE);
    row.innerHTML = '<b>Hunger</b><div class="seg"><button type="button" data-h="on">ON</button><button type="button" data-h="off">OFF</button></div>';
    const paint = () => { for (const b of row.querySelectorAll('button')) b.classList.toggle('on', b.dataset.h === (save.hunger === 'off' ? 'off' : 'on')); };
    for (const b of row.querySelectorAll('button')) b.onclick = () => { setHunger13(b.dataset.h); paint(); };
    paint();
    _setTab13();
  };
}
/* add a few visitors & nurses outside the downtown hospital */
{ const dh = units.find(u => u.kind === 'hospital' && Math.abs(u.cx) < HALF);
  if (dh) for (let k = 0; k < 6; k++) member({ x: dh.cx + (k - 2.5) * 4.5, z: dh.f - dh.s * 3.8, yaw: dh.s > 0 ? Math.PI : 0, keep14: true, shirt: new T.Color(k % 2 ? 0x3fc1c9 : 0xf4f6f8), pants: new T.Color(0x227093), still: k % 2 === 0 });
}
SFX.munch = () => { for (let k = 0; k < 4; k++) setTimeout(() => Audio_.noise(.07, .14, 1300), k * 260); };
const foodBar = $('food');
function updateHunger(dt) {
  if (state !== 'play') { eating = 0; return; }
  if (!Number.isFinite(save.food)) save.food = 80;
  if (foodBar) foodBar.parentNode.style.display = save.hunger === 'off' ? 'none' : '';
  if (save.hunger === 'off') { save.food = Math.max(save.food, 60); return; }
  /* full to empty takes about 20 minutes (12 when tired); it stops at home and inside buildings */
  if (!inHouse() && !INNER.on) save.food = clamp(save.food - dt * (move.tired ? .15 : .085), 0, 100);
  if ((foodT += dt) > 10) { foodT = 0; persist(); }
  if (foodBar) { foodBar.style.width = save.food + '%'; foodBar.style.background = save.food < 25 ? '#ff6a4a' : '#8ff0a4'; }
  if (save.food < 25 && hungerSaid < 1) { hungerSaid = 1; banner('Hungry', 'Find a food stall, cafe or your fridge', '#ffb347', 3); }
  if (save.food <= 0) {
    if (hungerSaid < 2) { hungerSaid = 2; banner('Starving', 'Health is draining', '#ff5a5a', 3); }
    if (P.hp > 40) P.hp = Math.max(40, P.hp - dt * 4); move.stamina = Math.min(move.stamina, .35);
  }
  if (eating > 0 && !P.car) { eating -= dt; const a = P.mesh.arms[1]; a.rotation.x = -1.9 - Math.abs(Math.sin(eating * 7)) * .5; }
}
const MENU13 = [['Hot dog', 6, 30, '#ff5a5a', 0xd6453d], ['Tacos', 8, 40, '#ffd23f', 0xf2c14e], ['Noodles', 11, 55, '#3fe0c5', 0x2fa37b], ['Ice cream', 4, 15, '#ff8ad0', 0xff9ac0], ['Fish and chips', 12, 60, '#3fa7d6', 0x2e7dd1]];
const stalls = [];
{ const spots_ = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if ((i + j * 3) % 3 === 0) spots_.push([blockC(i) - 8, blockC(j) + 28.6, Math.PI]);
  for (let x = -X1 + 70; x < X1 - 160; x += 130) spots_.push([x, EDGE + 14, Math.PI]);
  spots_.push([EDGE + 34, -12, -Math.PI / 2], [-(EDGE + 56), 24, Math.PI / 2], [-(EDGE + 56), -24, Math.PI / 2], [EDGE + 36, 40, -Math.PI / 2]);
  let n = 0;
  for (const [sx, sz, face] of spots_) {
    let x = sx, z = sz, ok = false;
    for (let k = 0; k < 12 && !ok; k++) { x = sx + (k % 3) * 3 * (k % 2 ? 1 : -1); z = sz + (k / 3 | 0) * 1.5; ok = freeSpot(x, z, 1.5) && !onRoad(x, z) && freeSpot(x + Math.sin(face) * 1.7, z + Math.cos(face) * 1.7, .5); }
    if (!ok) continue;
    const [name, price, fill, col, hex] = MENU13[n++ % MENU13.length];
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = face; scene.add(g);
    box(2.2, 1, .9, cm(hex), 0, .55, 0, g); box(2.3, .08, 1, chromeM, 0, 1.1, 0, g);
    for (const e of [-1.05, 1.05]) box(.07, 2.4, .07, chromeM, e, 1.2, -.35, g);
    for (let k = 0; k < 6; k++) box(.4, .08, 1.5, cm(k % 2 ? 0xf4f1e8 : hex), -1 + k * .4, 2.45, 0, g);
    for (let k = 0; k < 4; k++) box(.2, .14, .2, cm([0xf2b134, 0xc2622a, 0xf4f1e8, 0x57a44e][k]), -.7 + k * .45, 1.2, .15, g);
    for (const e of [-.8, .8]) { box(.4, .7, .4, cm(0x23262e), e, .35, -1, g); }
    const cook = person(0xffffff, 0x2b3348, 0xffffff); cook.position.set(0, 0, -.75); g.add(cook);
    const fx = Math.sin(face), fz = Math.cos(face), hw = Math.abs(fz) * 1.15 + Math.abs(fx) * .5, hd = Math.abs(fx) * 1.15 + Math.abs(fz) * .5;
    addCollider(x - hw, x + hw, z - hd, z + hd, 1.2);
    sign(name.toUpperCase() + '  $' + price, col, x + fx * .52, 2.9, z + fz * .52, face, 2.8);
    stalls.push({ x: x + fx * 1.4, z: z + fz * 1.4, g, cook, name, price, fill });
  }
}
function buyFood(s) {
  if (save.money < s.price) return banner('', `You need $${s.price}`, '#ffb347', 1.6);
  cash(-s.price); feed13(s.fill, s.name); Audio_.tone(660, .1, .2);
}
function updateStalls() {
  const t = now13();
  for (const s of stalls) { const near = !INNER.on && Math.abs(s.x - P.x) < 90 && Math.abs(s.z - P.z) < 90; s.g.visible = near; if (near) s.cook.arms[1].rotation.x = -1 + Math.sin(t * 4 + s.x) * .35; }
}
const _updateContext13 = updateContext;
updateContext = () => {
  _updateContext13();
  if (ctxNow || state !== 'play' || P.car || P.ride) return;
  let c = null;
  if (inner) {
    const th = floor12 > .9 ? inner.themes[1] : floor12 < .1 ? inner.themes[0] : null;
    const spot = th === 'living' ? [-1, -7.4] : th === 'lounge' ? [-1, -4.4] : th === 'stock' ? [7, 1.5] : null;
    if (spot && Math.hypot(P.x - IX - spot[0], P.z - IZ - spot[1]) < 2.4) c = { label: 'Eat something', run: () => feed13(35, 'Home cooking') };
  } else if (placedG.some(q => q.p.id === 'fridge' && Math.abs(q.p.y - P.y) < 1.5 && Math.hypot(P.x - q.p.x, P.z - q.p.z) < 2.2)) c = { label: 'Eat from your fridge', run: () => feed13(45, 'Home cooking') };
  else { const s = stalls.find(s => Math.hypot(s.x - P.x, s.z - P.z) < 1.9); if (s) c = { label: `Eat ${s.name.toLowerCase()} $${s.price}`, run: () => buyFood(s) }; }
  if (c) { ctxNow = c; ctxBtn.hidden = false; if (ctxBtn.textContent !== c.label) ctxBtn.textContent = c.label; }
};

/* ---------- far things cost less ---------- */
let lodT = 0;
/* where a thing really is in the world: its own position and, for a set of copies, every copy. (The shape's own
   sphere sits at the middle of the map, which hid fences, walls and whole groups that are still solid to walk into.) */
function lodSphere13(o) {
  const u = o.userData;
  if (u.lodS && u.lodV === o.matrixWorld.elements[12] + o.matrixWorld.elements[14] * 7 + (o.isInstancedMesh ? o.count : 0)) return u.lodS;
  let sp;
  if (o.isInstancedMesh) { o.computeBoundingSphere(); sp = o.boundingSphere.clone(); }
  else sp = o.geometry.boundingSphere.clone();
  sp.applyMatrix4(o.matrixWorld);
  u.lodS = sp; u.lodV = o.matrixWorld.elements[12] + o.matrixWorld.elements[14] * 7 + (o.isInstancedMesh ? o.count : 0);
  return sp;
}
function updateLod(dt) {
  if ((lodT -= dt) > 0) return; lodT = VIEW_TIER.air || VIEW_TIER.fast ? .2 : .35;
  const cx = camera.position.x, cz = camera.position.z;
  const rSmall = VIEW_TIER.nearR + 30, rMid = VIEW_TIER.midR + 90, rFar = VIEW_TIER.farR;
  const rCar = VIEW_TIER.fleetR + 20, rPed = VIEW_TIER.crowdR + 20;
  for (const o of scene.children) {
    if (!o.isMesh || o.matrixAutoUpdate || !o.geometry.boundingSphere) continue;
    const s = lodSphere13(o), d = Math.hypot(s.center.x - cx, s.center.z - cz) - s.radius;
    o.visible = d < (s.radius < 6 ? rSmall : s.radius < 30 ? rMid : rFar);
  }
  for (const c of cars) if (c !== P.car) c.mesh.visible = Math.hypot(c.x - cx, c.z - cz) < rCar;
  for (const p of peds) if (p.mesh) p.mesh.visible = Math.hypot(p.x - cx, p.z - cz) < rPed;
}

/* ---------- glue ---------- */
const _tick13 = tick;
tick = dt => {
  _tick13(dt);
  if (state !== 'play' && state !== 'down') return;
  updateRags(dt); updateParked(); updateCitizens(dt); updateOccupants(); updateCasino13(dt); updateStalls(); updateHunger(dt); updateLod(dt);
};
const hooks13 = ({ rags, citizens, parkedCars, stalls, casino13, occupants, feed: feed13, fixtureAt, hurtMe: n => hurt(n), killPed: (p, b) => killPed(p, b), stateNow: () => state, match13: () => match });
