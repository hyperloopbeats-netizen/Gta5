/* ================================================================================
   ENGINE 5: ballistics and glass, armed citizens, gangs and crews, big venues
   ================================================================================ */

/* ================= pooled effects ================= */
const M4 = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), S = new T.Vector3(), UP = new T.Vector3(0, 1, 0), FWD = new T.Vector3(0, 0, 1);
const HIDE = new T.Matrix4().makeScale(0, 0, 0);
function pool(geo, material, n) {
  const im = new T.InstancedMesh(geo, material, n); im.frustumCulled = false; for (let i = 0; i < n; i++) im.setMatrixAt(i, HIDE); scene.add(im);
  let next = 0; return { im, n, put(m) { const i = next; next = (next + 1) % n; im.setMatrixAt(i, m); im.instanceMatrix.needsUpdate = true; return i; }, set(i, m) { im.setMatrixAt(i, m); im.instanceMatrix.needsUpdate = true; } };
}
Sprites.tex('crack', 9);
const wallHoleM = new T.MeshBasicMaterial({ map: Sprites.tex('bullethole', 5), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
const shatterTex = (() => canvasTex(256, 256, g => {
  g.fillStyle = '#05080d'; g.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, r = 34 + (i % 3) * 20 + Math.random() * 14; i ? g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r) : g.moveTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.fill();
  g.strokeStyle = '#d8efff'; g.lineWidth = 2.5; for (let i = 0; i < 15; i++) { let a = i / 15 * 6.283, x = 128 + Math.cos(a) * 30, y = 128 + Math.sin(a) * 30; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { a += Math.random() * .5 - .25; x += Math.cos(a) * 25; y += Math.sin(a) * 25; g.lineTo(x, y); } g.stroke(); }
}))();
const wallHoles = pool(new T.PlaneGeometry(.34, .34), wallHoleM, 260);
const broken = pool(new T.PlaneGeometry(1.7, 1.7), new T.MeshStandardMaterial({ map: shatterTex, transparent: true, roughness: .12, metalness: .7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5 }), 120);
function decalAt(p, pt, n, scale = 1) { Q.setFromUnitVectors(FWD, n); V.copy(pt).addScaledVector(n, .09); p.put(M4.compose(V, Q, S.setScalar(scale))); }

/* glass shards with their own little physics */
const shardG = new T.BufferGeometry().setFromPoints([new T.Vector3(-.09, -.06, 0), new T.Vector3(.1, -.02, 0), new T.Vector3(-.01, .11, 0)]); shardG.computeVertexNormals();
const shardPool = pool(shardG, new T.MeshPhysicalMaterial({ color: 0xbfe6ff, metalness: .1, roughness: .04, clearcoat: 1, transparent: true, opacity: .7, side: T.DoubleSide, emissive: 0x25465c }), 320);
const shards = Array.from({ length: 320 }, () => ({ t: 0 }));
function shatter(x, y, z, n, dx = 0, dz = 0) {
  if (Math.hypot(x - P.x, z - P.z) > 110) return;
  if (!high()) n >>= 1;
  for (let k = 0; k < n; k++) {
    const i = shardPool.put(M4.makeTranslation(x, y, z));
    Object.assign(shards[i], { t: rand(1.6, 3.2), x: x + rand(-.5, .5), y: y + rand(-.3, .3), z: z + rand(-.5, .5), vx: dx + rand(-3, 3), vy: rand(-1, 4), vz: dz + rand(-3, 3), r: rand(7), w: rand(-12, 12), s: rand(.5, 1.6) });
  }
  const d = Math.hypot(x - P.x, z - P.z); for (let k = 0; k < 5; k++) Audio_.tone(rand(2400, 6500), rand(.04, .16), clamp(.09 - d / 900, 0, .09), 'triangle');
}
function updateShards(dt) {
  shards.forEach((s, i) => {
    if (s.t <= 0) return; s.t -= dt;
    if (s.t <= 0) return shardPool.set(i, HIDE);
    s.vy -= 16 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.r += s.w * dt;
    if (s.y < .06) { s.y = .06; s.vy = -s.vy * .3; s.vx *= .6; s.vz *= .6; s.w *= .5; }
    Q.setFromEuler(new T.Euler(s.y > .08 ? s.r : -Math.PI / 2, s.r * .7, 0)); shardPool.set(i, M4.compose(V.set(s.x, s.y, s.z), Q, S.setScalar(s.s)));
  });
}

/* glowing tracer streaks that travel */
const tracerPool = pool(new T.BoxGeometry(.045, .045, 1), new T.MeshBasicMaterial({ color: 0xffd58a, transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }), 80);
const streaks = Array.from({ length: 80 }, () => null);
function streak(a, b) { const d = b.clone().sub(a), len = d.length(); if (len < .5) return; streaks[tracerPool.put(HIDE)] = { a: a.clone(), d: d.divideScalar(len), len, at: 0 }; }
function updateStreaks(dt) {
  streaks.forEach((s, i) => {
    if (!s) return; s.at += 230 * dt;
    const head = Math.min(s.at, s.len), tail = Math.max(0, s.at - 9);
    if (tail >= s.len) { streaks[i] = null; return tracerPool.set(i, HIDE); }
    Q.setFromUnitVectors(FWD, s.d); V.copy(s.a).addScaledVector(s.d, (head + tail) / 2); tracerPool.set(i, M4.compose(V, Q, S.set(1, 1, Math.max(.1, head - tail))));
  });
}
tracer = (a, b) => streak(a, b);

/* floating damage numbers and explosion rings */
const numTex = new Map(), nums = [], rings = [];
function damageNumber(x, y, z, n, head) {
  if (nums.length > 14) { const o = nums.shift(); scene.remove(o.s); o.s.material.dispose(); }
  const key = n + (head ? 'h' : '');
  if (!numTex.has(key)) numTex.set(key, (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.font = '800 46px ' + SIGN_FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.strokeStyle = '#000'; g.strokeText(n, 64, 33); g.fillStyle = head ? '#ff4d6d' : '#ffe9a8'; g.fillText(n, 64, 33); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })());
  const s = new T.Sprite(new T.SpriteMaterial({ map: numTex.get(key), depthTest: false, transparent: true })); s.position.set(x + rand(-.3, .3), y, z); s.scale.set(1.3, .65, 1); scene.add(s); nums.push({ s, t: .8 });
}
const ringG = new T.RingGeometry(.82, 1, 48).rotateX(-Math.PI / 2);
function shockwave(x, y, z, r) { const m = new T.Mesh(ringG, new T.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false })); m.position.set(x, y + .25, z); scene.add(m); rings.push({ m, t: 0, r }); }
function updatePops(dt) {
  for (let i = nums.length - 1; i >= 0; i--) { const n = nums[i]; n.t -= dt; n.s.position.y += dt * 1.6; n.s.material.opacity = Math.min(1, n.t * 2.5); if (n.t <= 0) { scene.remove(n.s); n.s.material.dispose(); nums.splice(i, 1); } }
  for (let i = rings.length - 1; i >= 0; i--) { const q = rings[i]; q.t += dt * 2.6; q.m.scale.setScalar(.5 + q.t * q.r * 1.6); q.m.material.opacity = Math.max(0, 1 - q.t); if (q.t >= 1) { scene.remove(q.m); q.m.material.dispose(); rings.splice(i, 1); } }
}

/* ================= glass: cars are see-through and break ================= */
for (const m of [glassM, probeGlass]) Object.assign(m, { transparent: true, opacity: .62, depthWrite: false, needsUpdate: true });
Object.assign(crackM, { transparent: true, opacity: .84, depthWrite: false, needsUpdate: true });
const seatM = mat(0x23201f, { roughness: .9 });
function fitInterior(c) {
  if (c.seats || !isCarBody(c) || !c.cabMesh) return c;
  const d = c.def, [cw, ch, cl, cz] = d.cab, y = .42 + d.h;
  c.seats = new T.Mesh(merge([...[-1, 1].flatMap(s => [gbox(cw * .3, ch * .6, .16, s * cw * .23, y + ch * .3, cz - cl * .12), gbox(cw * .18, ch * .2, .14, s * cw * .23, y + ch * .68, cz - cl * .12)]), gbox(cw * .86, .1, .28, 0, y + .06, cz + cl * .3), new T.TorusGeometry(.16, .025, 5, 14).translate(cw * .23, y + .24, cz + cl * .2), ...[-1, 1].flatMap(s => [gbox(.08, ch, .1, s * (cw / 2 - .04), y + ch / 2, cz + cl * .06), gbox(.08, ch, .1, s * (cw / 2 - .04), y + ch / 2, cz - cl / 2 + .42)])]), seatM);
  c.mesh.add(c.seats); return c;
}
const _makeCar5 = makeCar;
makeCar = (...a) => fitInterior(_makeCar5(...a));
for (const c of cars) fitInterior(c);
function hitCarGlass(c, pt, force) {
  c.glass = (c.glass ?? 3) - force;
  const [dx, dz] = [pt.x - c.x, pt.z - c.z];
  if (c.glass <= 0 && c.cabMesh.visible) { c.cabMesh.visible = false; shatter(pt.x, pt.y, pt.z, 60, dx * 2 + c.vx * .5, dz * 2 + c.vz * .5); if (c === P.car) banner('', 'Windows shot out', '#ff9a3c', 1.2); }
  else if (c.cabMesh.visible) { c.cabMesh.material = crackM; shatter(pt.x, pt.y, pt.z, 6, dx, dz); }
}
const _repair5 = repair;
repair = c => { _repair5(c); c.glass = 3; if (c.cabMesh) c.cabMesh.visible = true; };
const _damage5 = damageAt;
damageAt = (c, amount, wx, wz) => { _damage5(c, amount, wx, wz); if (amount > .35 && c.cabMesh && c.cabMesh.visible && c.dm && c.dm.wear > .55 && !c.invincible) { c.cabMesh.visible = false; shatter(c.x, 1.5, c.z, 50, c.vx * .4, c.vz * .4); } };

/* ================= ballistics ================= */
const panes = [];
function removeCollider(col) { for (const list of buckets.values()) { const i = list.indexOf(col); if (i >= 0) list.splice(i, 1); } const i = colliders.indexOf(col); if (i >= 0) colliders.splice(i, 1); }
function slab(o, d, x0, x1, y0, y1, z0, z1, max) {
  let t0 = 0, t1 = max, axis = -1;
  const a = [[o.x, d.x, x0, x1], [o.y, d.y, y0, y1], [o.z, d.z, z0, z1]];
  for (let i = 0; i < 3; i++) {
    const [oo, dd, lo, hi] = a[i];
    if (Math.abs(dd) < 1e-9) { if (oo < lo || oo > hi) return null; continue; }
    let u = (lo - oo) / dd, v = (hi - oo) / dd; if (u > v) [u, v] = [v, u];
    if (u > t0) { t0 = u; axis = i; } t1 = Math.min(t1, v); if (t0 > t1) return null;
  }
  return axis < 0 ? null : { t: t0, axis };
}
const caster = new T.Raycaster();
/* first thing a ray meets: wall, ground, glass pane, vehicle, person or you */
function cast(o, d, range, from) {
  let best = { t: range, kind: 'none' };
  for (const c of colliders) { const h = slab(o, d, c.x0, c.x1, c.y0 || 0, c.h, c.z0, c.z1, best.t); if (h && h.t < best.t) best = { t: h.t, kind: c.pane ? 'pane' : 'wall', col: c, axis: h.axis }; }
  if (d.y < 0 && o.y / -d.y < best.t) best = { t: o.y / -d.y, kind: 'ground' };
  const sphere = (x, y, z, r) => { const vx = x - o.x, vy = y - o.y, vz = z - o.z, along = vx * d.x + vy * d.y + vz * d.z; if (along < 0 || along > best.t) return null; return vx * vx + vy * vy + vz * vz - along * along < r * r ? along : null; };
  for (const p of peds) if (!p.dead && p !== from) { let t = sphere(p.x, 1.78, p.z, .3); if (t !== null) best = { t, kind: 'ped', p, head: true }; else { t = sphere(p.x, 1.15, p.z, .55) ?? sphere(p.x, .5, p.z, .4); if (t !== null) best = { t, kind: 'ped', p }; } }
  for (const c of cars) {
    if ((from === 'me' && c === P.car) || c.dead || Math.hypot(c.x - o.x, c.z - o.z) > best.t + 6) continue;
    const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), rx = o.x - c.x, rz = o.z - c.z, y = c.y || 0;
    const lo = { x: rx * cs - rz * sn, y: o.y - y, z: rx * sn + rz * cs }, ld = { x: d.x * cs - d.z * sn, y: d.y, z: d.x * sn + d.z * cs }, df = c.def;
    const top = df.air ? 2.6 : df.bike ? 1.25 : .42 + df.h + df.cab[1] + .1;
    const h = slab(lo, ld, -df.w / 2 - .1, df.w / 2 + .1, .3, top, -df.l / 2 - .1, df.l / 2 + .1, best.t); if (!h || h.t >= best.t) continue;
    if (isCarBody(c) && c.bodyMesh) {
      c.mesh.updateMatrixWorld(true); caster.set(o, d); caster.far = best.t;
      const parts_ = [c.bodyMesh]; if (c.cabMesh && c.cabMesh.visible) parts_.push(c.cabMesh);
      const x = caster.intersectObjects(parts_, false)[0];
      if (x) best = { t: x.distance, kind: 'car', c, glass: x.object === c.cabMesh, normal: x.face.normal.clone() };
      else if (Math.abs(lo.y + ld.y * h.t - .42) < .45) best = { t: h.t, kind: 'car', c, tyre: true };
    } else best = { t: h.t, kind: 'car', c };
  }
  if (from !== 'me' && from !== 'mate' && !P.car) { const t = sphere(P.x, P.y + 1.2, P.z, .5); if (t !== null) best = { t, kind: 'me' }; }
  best.point = new T.Vector3().copy(o).addScaledVector(d, best.t); return best;
}
function normalOf(h, d) { const n = new T.Vector3(); n.setComponent(h.axis, -Math.sign(d.getComponent(h.axis)) || 1); return n; }
function breakPane(col, at, d) {
  const q = col.pane; if (q.broken) return; q.broken = true; q.mesh.visible = false; removeCollider(col);
  const w = col.x1 - col.x0, dp = col.z1 - col.z0;
  for (let i = 0; i < 6; i++) shatter(col.x0 + (w > dp ? w * (i + .5) / 6 : w / 2), rand(.8, col.h - .5), col.z0 + (dp >= w ? dp * (i + .5) / 6 : dp / 2), 14, d.x * 4, d.z * 4);
  shatter(at.x, at.y, at.z, 30, d.x * 5, d.z * 5);
}
/* carry one bullet through the world and apply what it does */
function bullet(o, d, range, dmg, from, visualFrom) {
  const h = cast(o, d, range, from), pt = h.point, near = Math.hypot(pt.x - P.x, pt.z - P.z) < 120;
  streak(visualFrom || o, pt);
  const fall = 1 - clamp((h.t - range * .45) / (range * .55), 0, 1) * .45;
  if (h.kind === 'wall') {
    const n = normalOf(h, d), tall = h.col.h > 7.9 && pt.y > 4.8 && n.y === 0;
    if (near) {
      if (tall && dmg > 12) { decalAt(broken, pt, n, rand(.7, 1.15)); shatter(pt.x + n.x * .2, pt.y, pt.z + n.z * .2, 14, n.x * 3, n.z * 3); }
      else { decalAt(wallHoles, pt, n, rand(.8, 1.3)); puff('smoke', pt.x + n.x * .15, pt.y, pt.z + n.z * .15, 2, .5, .12, .5, .2); }
      sparks(pt.x + n.x * .1, pt.y, pt.z + n.z * .1, Math.abs(d.dot(n)) < .35 ? 14 : 5, n.x * 5, n.z * 5, 3);
      for (let k = 0; k < 3; k++) { const m = new T.Mesh(BOX, cm(0x9a9288)); m.scale.setScalar(rand(.05, .11)); if (debris.length < 45) throwPiece(m, pt.x + n.x * .15, pt.y, pt.z + n.z * .15, n.x * rand(1, 3) + rand(-1, 1), rand(0, 3), n.z * rand(1, 3) + rand(-1, 1)); }
    }
  } else if (h.kind === 'pane') breakPane(h.col, pt, d);
  else if (h.kind === 'ground' && near) { decalAt(wallHoles, pt, UP, rand(.7, 1.1)); puff('smoke', pt.x, .15, pt.z, 2, .6, .14, .45, .4); }
  else if (h.kind === 'ped') {
    const p = h.p, n = Math.round(dmg * fall * (h.head ? 2.2 : 1));
    if (from === 'me') damageNumber(pt.x, pt.y + .3, pt.z, n, h.head);
    p.x += d.x * .12; p.z += d.z * .12; hitPed(p, n, from === 'me'); if (from !== 'me') p.lastHit = from;
  } else if (h.kind === 'me') { hurt(dmg * .22); hitFrom(o.x, o.z); }
  else if (h.kind === 'car') {
    const c = h.c, mine = from === 'me';
    hurtCar(c, dmg * fall * (mine ? .6 : .12), mine);
    sparks(pt.x, pt.y, pt.z, 14, -d.x * 4, -d.z * 4, 4); flashAt(pt.x, pt.y - .6, pt.z, 7);
    if (h.glass) hitCarGlass(c, pt, dmg >= 60 ? 3 : 1);
    else if (h.normal && c.bodyMesh) {
      const m = new T.Mesh(decalG, holeM), local = c.mesh.worldToLocal(pt.clone()); m.scale.setScalar(rand(.17, .28)); m.position.copy(local).addScaledVector(h.normal, .025); m.quaternion.setFromUnitVectors(FWD, h.normal);
      const dm = dmgOf(c); c.mesh.add(m); dm.holes.push(m); if (dm.holes.length > 24) c.mesh.remove(dm.holes.shift());
      damageAt(c, dmg > 60 ? .16 : .018, pt.x, pt.z);
    } else damageAt(c, .04, pt.x, pt.z);
    if (h.tyre && Math.random() < .5) { const [lx, lz] = toLocal(c, pt.x, pt.z); blowTyre(c, (lz > 0 ? 0 : 2) + (lx > 0 ? 1 : 0)); }
    if (from === 'me' && c.driver === 'ai') { if (c.type !== 'police') c.flee = true; addHeat(c.type === 'police' ? .4 : .08); }
    if (c === P.car && from !== 'me') hitFrom(o.x, o.z);
  }
  return h;
}
/* police and gunmen shooting at your vehicle leave real holes */
function npcCarHit(p, c) {
  const o = new T.Vector3(p.x, 1.45, p.z), d = new T.Vector3(c.x + rand(-.8, .8), (c.y || 0) + rand(.7, 1.7), c.z + rand(-.8, .8)).sub(o).normalize();
  bullet(o, d, 70, 24, p);
}
let hitDirT = 0, hitDirA = 0;
function hitFrom(x, z) { hitDirA = -angDiff(Math.atan2(x - P.x, z - P.z), camYaw + Math.PI) + 0; hitDirT = 1; }
const hitEl = document.createElement('div'); hitEl.id = 'hitdir'; document.querySelector('.hud').appendChild(hitEl);

/* ================= guns and firing ================= */
const woodM = mat(0x8a5a34, { roughness: .55 }), steelM = mat(0x9aa2ad, { metalness: .95, roughness: .22 }), brassM = mat(0xd8a93a, { metalness: .9, roughness: .3 });
const EXTRA = [null,
  /* 1: M9/Glock */ [steelM, [[.088, .048, .35, 0, .078, .03], [.022, .032, .025, 0, .112, .19], [.022, .032, .025, 0, .112, -.11], [.04, .04, .06, 0, .045, .24]]],
  /* 2: MP5 */ [steelM, [[.03, .05, .04, 0, .10, .24], [.05, .06, .16, 0, .09, -.02], [.04, .05, .14, 0, .03, .52], [.025, .03, .22, 0, .04, -.26]]],
  /* 3: Remington 870 */ [woodM, [[.115, .085, .26, 0, -.03, .28], [.092, .19, .30, 0, -.06, -.38], [.03, .03, .04, 0, .085, .74]]],
  /* 4: M4A1 */ [steelM, [[.055, .055, .24, 0, .125, -.02], [.03, .09, .04, 0, .09, .48], [.08, .05, .28, 0, .085, .30], [.055, .055, .08, 0, .03, .76]]],
  /* 5: .44 Magnum */ [woodM, [[.082, .185, .10, 0, -.12, -.115], [.13, .13, .11, 0, .03, .06]]],
  /* 6: M24/AWM Sniper */ [steelM, [[.115, .115, .03, 0, .13, .24], [.115, .115, .03, 0, .13, -.20], [.04, .07, .04, 0, .19, .02], [.025, .22, .025, .08, -.12, .48], [.025, .22, .025, -.08, -.12, .48]]],
  /* 7: AA-12 */ [steelM, [[.06, .08, .28, 0, .13, .06], [.04, .04, .18, 0, .04, .68], [.23, .23, .04, 0, -.18, .15]]],
  /* 8: M249 SAW */ [brassM, [[.14, .06, .24, -.11, -.04, .04], [.028, .24, .028, .1, -.18, .58], [.028, .24, .028, -.1, -.18, .58], [.05, .06, .16, 0, .12, .22]]],
  /* 9: RPG-7 */ [woodM, [[.155, .155, .44, 0, .02, .16], [.055, .13, .14, -.1, .14, .08]]],
  /* 10: M67 Frag */ [steelM, [[.04, .12, .04, .06, .08, 0], [.06, .06, .02, 0, .14, .04]]]];
const extraG = EXTRA.map(e => e && merge(e[1].map(([w, h, d, x = 0, y = 0, z = 0]) => gbox(w, h, d, x, y, z))));
const _arm5 = arm;
arm = (mesh, w) => {
  _arm5(mesh, w);
  if (!mesh.accent) { mesh.accent = new T.Mesh(extraG[1], steelM); mesh.model.add(mesh.accent); }
  if (w > 0) { mesh.accent.geometry = extraG[w]; mesh.accent.material = EXTRA[w][0]; }
};
const muzzleStar = new T.Mesh(merge([new T.PlaneGeometry(.55, .55), new T.PlaneGeometry(.55, .55).rotateY(Math.PI / 2), new T.PlaneGeometry(.55, .55).rotateX(Math.PI / 2)]), new T.MeshBasicMaterial({ color: 0xffffff, map: Sprites.tex('flare', 7), transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false }));
/* merge() drops uv, so give the star its own */
muzzleStar.geometry.setAttribute('uv', new T.Float32BufferAttribute(Array.from({ length: 3 }, () => [...new T.PlaneGeometry(1, 1).toNonIndexed().attributes.uv.array]).flat(), 2));
muzzleStar.visible = false; scene.add(muzzleStar);

const MODES = ['auto', 'burst', 'single'];
const fireMode = () => WEAPONS[P.weapon].auto ? MODES[(save.mode | 0) % 3] : 'single';
const autoNow = () => WEAPONS[P.weapon].auto && fireMode() === 'auto';
let burstLeft = 0;
function nextMode() { if (!WEAPONS[P.weapon].auto) return banner('', 'This gun only fires single shots', '#ffb347', 1.2); save.mode = ((save.mode | 0) + 1) % 3; banner('', 'Fire mode: ' + fireMode(), '#3fe0c5', 1.2); Audio_.tone(1200, .04, .1); }
function assist(o, d) {
  let best = null, ba = TOUCH ? .11 : .025;
  for (const p of peds) if (!p.dead && hostile(p)) { V.set(p.x - o.x, 1.2 - o.y, p.z - o.z); if (V.length() > 60) continue; const a = V.normalize().angleTo(d); if (a < ba) { ba = a; best = V.clone(); } }
  if (best) d.lerp(best, .8).normalize();
}
function fireGun() {
  const i = P.weapon, w = WEAPONS[i];
  if (reloading > 0) return;
  if (save.ammo[i] <= 0) { Audio_.tone(900, .04, .1); P.cool = .4; return banner('', 'Out of ammo: visit Gill & Son', '#ffb347', 1.2); }
  if (clip[i] <= 0) return reload();
  P.cool = w.rate; P.aim = .7; save.ammo[i]--; clip[i]--;
  const eye = new T.Vector3(), dir = new T.Vector3(); camera.getWorldPosition(eye); camera.getWorldDirection(dir);
  if (!P.car) P.yaw = camYaw;
  const start = new T.Vector3(P.x, P.y + 1.45, P.z), len = i >= 6 ? 1.5 : 1.1;
  const tip = new T.Vector3(P.x + Math.sin(P.yaw) * len - Math.cos(P.yaw) * .36, P.y + 1.45, P.z + Math.cos(P.yaw) * len + Math.sin(P.yaw) * .36);
  eye.addScaledVector(dir, Math.max(0, start.clone().sub(eye).dot(dir)));
  assist(eye, dir);
  const moving = Math.hypot(move.vx, move.vz), spread = w.spread * (w.scope && aimAmt < .5 ? 14 : 1 - aimAmt * .6) * (1 + bloom + (P.car ? 0 : moving * .09) + (airH() > .04 ? 1 : 0));
  for (let n = 0; n < w.pellets; n++) {
    const d = dir.clone(); d.x += rand(-spread, spread); d.y += rand(-spread, spread); d.z += rand(-spread, spread); d.normalize();
    const h = bullet(eye, d, w.range, w.dmg, 'me', tip);
    if (w.scope) { let prev = h; for (let k = 0; k < 2 && (prev.kind === 'ped' || prev.kind === 'pane'); k++) prev = bullet(prev.point.clone().addScaledVector(d, .9), d, w.range - prev.t, w.dmg * .7, 'me'); }
  }
  bloom = Math.min(1.6, bloom + (w.auto ? .16 : .45)); recoil += w.kick * (1 - aimAmt * .35); muzzleT = .055;
  muzzleStar.position.copy(tip); muzzleStar.rotation.set(rand(7), P.yaw, rand(7));
  const big = w.pellets > 1 || w.dmg >= 60; gunSound(i);
  if (i !== 1 && Math.random() < .35) puff('smoke', tip.x, tip.y, tip.z, 1, .2, .1, .7, .3);
  if (shells.length < 30) { const m = new T.Mesh(BOX, shellM); m.scale.set(.05, .05, big ? .16 : .11); m.position.set(P.x, P.y + 1.35, P.z); scene.add(m); const s = P.yaw - Math.PI / 2; shells.push({ m, vx: Math.sin(s) * rand(1.5, 3), vy: rand(2, 3.5), vz: Math.cos(s) * rand(1.5, 3), t: 1.6 }); }
  panic(P.x, P.z, 35);
  if (peds.some(p => p.cop && !p.dead && dist(p, P) < 45)) addHeat(.25); else addHeat(.012);
}
const _attack5 = attack;
attack = () => {
  const i = P.weapon, w = WEAPONS[i];
  if (!i || w.proj) return _attack5();
  if (P.cool > 0 || move.roll > 0 || (P.car && !w.drive)) return;
  if (fireMode() === 'burst') burstLeft = 2;
  fireGun();
};
const _blast5 = blast;
blast = (x, y, z, radius, power) => {
  _blast5(x, y, z, radius, power); shockwave(x, y, z, radius);
  for (const c of [...colliders]) {
    const cx = clamp(x, c.x0, c.x1), cz = clamp(z, c.z0, c.z1), d = Math.hypot(x - cx, z - cz); if (d > radius) continue;
    if (c.pane) { breakPane(c, new T.Vector3(cx, 2, cz), new T.Vector3(cx - x, 0, cz - z).normalize()); continue; }
    if (c.h < 3) continue;
    const n = new T.Vector3(x - cx, 0, z - cz); if (n.lengthSq() < .01) continue; n.normalize(); if (Math.abs(n.x) > Math.abs(n.z)) n.set(Math.sign(n.x), 0, 0); else n.set(0, 0, Math.sign(n.z));
    for (let k = 0; k < 9; k++) { const pt = new T.Vector3(cx + Math.abs(n.z) * rand(-3, 3), rand(1, Math.min(c.h, 9)), cz + Math.abs(n.x) * rand(-3, 3)); pt.x = clamp(pt.x, c.x0, c.x1); pt.z = clamp(pt.z, c.z0, c.z1); decalAt(k % 2 ? broken : wallHoles, pt, n, k % 2 ? rand(1, 1.8) : rand(2, 3)); }
    for (let k = 0; k < 8 && debris.length < 55; k++) { const m = new T.Mesh(BOX, cm(0x8d857a)); m.scale.setScalar(rand(.18, .45)); throwPiece(m, cx + n.x * .4, rand(1, 4), cz + n.z * .4, n.x * rand(3, 8) + rand(-2, 2), rand(2, 7), n.z * rand(3, 8) + rand(-2, 2)); }
  }
};

/* ================= people who fight back ================= */
const GANGS = [
  { id: 'kings', name: 'Tide Kings', shirt: 0x12b8a6, hat: 0x063b36, c: '#14d8c0', home: [1, 4] },
  { id: 'vipers', name: 'Neon Vipers', shirt: 0xc0267a, hat: 0x2a0a20, c: '#ff3fa0', home: [5, 1] },
  { id: 'rats', name: 'Dock Rats', shirt: 0xd9711c, hat: 0x3a1d05, c: '#ff9a2e', home: [6, 6] },
  { id: 'saints', name: 'Lot Saints', shirt: 0x6d4bd1, hat: 0x1d1040, c: '#a98bff', home: [2, 5] },
];
const groups = [];
const spot = (p, x, z, r) => Math.hypot(p.x - x, p.z - z) < r;
function civilian(x, z, o) {
  const p = Object.assign({ x, z, smart: true, hp: 60, flee: 0, dead: 0, yaw: rand(7), cool: rand(.5, 1.5), speed: 1.6, phase: rand(7), temper: Math.random(), weapon: null, foe: null, mad: 0, strafe: 1 }, o);
  p.mesh = person(p.shirt ?? pick(shirts), p.pants ?? pick([0x2b3348, 0x5a4a3a, 0x1f2024, 0x7a8aa0]), p.hat ?? pick([0x20140c, 0x4a2c18, 0xc9a24a, 0x14151a]));
  p.mesh.position.set(x, 0, z); peds.push(p); return p;
}
function giveGun(p, w) { p.weapon = w; arm(p.mesh, w); }
/* turn an ordinary pedestrian into one who stands their ground */
function provoke(p, foe = 'me') {
  if (p.dead || p.cop || p.target) return;
  if (!p.smart) {
    if (p.temper === undefined) p.temper = Math.random();
    if (p.temper < .45) return;
    p.smart = true; p.walker = true; p.cool = rand(.4, 1); p.strafe = 1;
    if (p.temper > .68) giveGun(p, p.temper > .9 ? 3 : p.temper > .82 ? 2 : 1);
  }
  if (p.coward) { p.flee = rand(5, 9); return; }
  p.foe = foe; p.mad = 22; p.flee = 0;
  if (p.group && p.group.gang) rouse(p.group, foe);
}
function rouse(g, foe = 'me') {
  if (foe === 'me') { if (g.grudge <= 0 && g.gang) say(g.gang.name, pick(['That is one of ours! Light them up!', 'Wrong crew, friend.', 'Nobody touches the family.'])); g.grudge = 90; }
  for (const p of g.members) if (!p.dead && !p.foe) { p.foe = foe; p.mad = 30; if (!p.weapon && p.temper > .3) giveGun(p, pick([1, 1, 2, 3])); }
}
function alarm(x, z, r) {
  for (const p of peds) {
    if (p.cop || p.target || p.dead || !spot(p, x, z, r)) continue;
    if (p.temper === undefined) p.temper = Math.random();
    if (p.temper > .86 && spot(p, x, z, 18)) provoke(p);
    else if (!p.smart) p.flee = rand(5, 9);
    else if (!p.foe && (p.coward || !p.group || !p.group.gang)) p.flee = rand(4, 7);
  }
}
panic = alarm;
const _hitPed5 = hitPed;
hitPed = (p, dmg, by) => {
  _hitPed5(p, dmg, by);
  const foe = by ? 'me' : p.lastHit;
  if (!foe || foe === 'mate') return;
  if (!p.dead) provoke(p, foe);
  if (p.group) { if (p.group.gang) rouse(p.group, foe); else for (const q of p.group.members) if (!q.dead && !q.foe) { if (q.temper > .75) provoke(q, foe); else q.flee = rand(6, 10); } }
  if (by) for (const q of peds) if (q !== p && !q.dead && !q.cop && spot(q, p.x, p.z, 16) && (q.temper ?? (q.temper = Math.random())) > .8) provoke(q);
};
function shootFrom(p, tx, ty, tz) {
  const w = WEAPONS[p.weapon], o = new T.Vector3(p.x + Math.sin(p.yaw) * .9, 1.45, p.z + Math.cos(p.yaw) * .9);
  const dd = Math.hypot(tx - o.x, tz - o.z), miss = .02 + dd * .0011 + (move.sprinting ? .03 : 0);
  const d = new T.Vector3(tx, ty, tz).sub(o).normalize(); d.x += rand(-miss, miss); d.y += rand(-miss, miss) * .6; d.z += rand(-miss, miss); d.normalize();
  for (let n = 0; n < Math.min(4, w.pellets); n++) bullet(o, d.clone().add(V.set(rand(-.03, .03), rand(-.02, .02), rand(-.03, .03)).multiplyScalar(w.pellets > 1 ? 1 : 0)).normalize(), 60, w.pellets > 1 ? 12 : 26, p);
  Audio_.noise(.12, clamp(.45 - Math.hypot(p.x - P.x, p.z - P.z) / 110, 0, .45), 2400); flashAt(o.x, .9, o.z, 8);
}
/* returns where to walk and how fast; the ordinary pedestrian code does the rest */
function think(p, dt) {
  const g = p.group;
  p.aiming = false;
  if (p.foe) {
    p.mad -= dt;
    const me = p.foe === 'me', t = me ? P : p.foe;
    const d = Math.hypot(t.x - p.x, t.z - p.z);
    if ((!me && (t.dead || !peds.includes(t))) || p.mad <= 0 || d > 70 || (me && state !== 'play')) { p.foe = null; p.mad = 0; return [p.x, p.z, 0]; }
    if (me && d < 30) p.mad = Math.max(p.mad, 6);
    const see = d < 2 || rayWorld({ x: p.x, y: 1.5, z: p.z }, { x: (t.x - p.x) / d, y: 0, z: (t.z - p.z) / d }, d) >= d - .7;
    if (!p.weapon) {
      if (d < 1.5 && (p.cool -= dt) <= 0) { p.cool = .85; p.swing = .25; Audio_.noise(.07, .25, 500); if (me) { if (!P.car) { hurt(7); hitFrom(p.x, p.z); } else hurtCar(P.car, 3); } else { t.lastHit = p; hitPed(t, 12, false); } }
      return [t.x, t.z, d > 1.3 ? 4.6 : 0];
    }
    p.aiming = see;
    if (see && (p.cool -= dt) <= 0 && d < 45) {
      p.cool = p.weapon === 2 ? rand(.35, .7) : rand(.9, 1.7);
      if (me && P.car) { npcCarHit(p, P.car); if (Math.random() < .2) hurt(3); }
      else shootFrom(p, t.x, me ? P.y + 1.15 : 1.15, t.z);
    }
    if (!see) return [t.x, t.z, 4.2];
    if (d > 18) return [t.x, t.z, 4];
    if ((p.side = (p.side || 0) - dt) <= 0) { p.side = rand(1, 2.4); p.strafe = pick([-1, 0, 1]); }
    const ax = (t.x - p.x) / d, az = (t.z - p.z) / d, back = d < 7 ? -3 : 0;
    p.yawLock = Math.atan2(ax, az);
    return [p.x + ax * back - az * p.strafe * 3, p.z + az * back + ax * p.strafe * 3, p.strafe || back ? 2.2 : 0];
  }
  if (p.flee > 0) { p.flee -= dt; return [p.x * 2 - P.x, p.z * 2 - P.z, 5.2]; }
  if (p.job) return doJob(p, dt);
  if (g) {
    if (g.dance) return [p.hx, p.hz, Math.hypot(p.hx - p.x, p.hz - p.z) > .6 ? 2 : 0];
    const tx = g.x + p.ox, tz = g.z + p.oz, gap = Math.hypot(tx - p.x, tz - p.z);
    return [tx, tz, gap > .7 ? Math.min(5, g.speed * (1 + gap * .25)) : 0];
  }
  if (p.walker) { const q = ringPoint(p.bi, p.bj, p.k); if (spot(p, q.x, q.z, 1)) p.k = (p.k + 1) % 4; return [q.x, q.z, Math.max(p.speed || 1.4, 1.0)]; }
  if (!p.anchor && !p.sat && !p.target) {
    p.bi = clamp(Math.floor((p.x + HALF) / CELL), 0, N - 1);
    p.bj = clamp(Math.floor((p.z + HALF) / CELL), 0, N - 1);
    p.k = Math.random() * 4 | 0;
    p.speed = Math.max(p.speed || rand(1.2, 2.0), 1.0);
    p.walker = true;
    const q = ringPoint(p.bi, p.bj, p.k);
    return [q.x, q.z, p.speed];
  }
  return [p.x, p.z, 0];
}

/* ================= gangs and crews that stick together ================= */
function makeGroup(o) {
  const g = Object.assign({ members: [], route: null, leg: 0, x: 0, z: 0, speed: 1.4, size: 4, live: false, dance: false, gang: null, grudge: 0, cool: 0 }, o);
  if (g.route) { g.x = g.route[0][0]; g.z = g.route[0][1]; } else { g.x = g.at[0]; g.z = g.at[1]; }
  g.home = [g.x, g.z]; groups.push(g); return g;
}
for (const G_ of GANGS) { const [i, j] = G_.home; makeGroup({ gang: G_, name: G_.name, size: TOUCH ? 4 : 5, route: [0, 1, 2, 3].map(k => { const q = ringPoint(i, j, k); return [q.x, q.z]; }) }); }
function fill(g) {
  g.live = true; g.members = [];
  for (let i = 0; i < g.size; i++) {
    const col = i % 3, row = i / 3 | 0, ox = (col - 1) * 1.5 + rand(-.3, .3), oz = row * 1.5 + rand(-.3, .3), a = i / g.size * 6.283;
    const x = g.x + (g.dance ? Math.cos(a) * 3.2 : ox), z = g.z + (g.dance ? Math.sin(a) * 3.2 : oz);
    const p = civilian(x, z, Object.assign({ group: g, ox, oz, hx: x, hz: z }, g.gang ? { shirt: g.gang.shirt, pants: 0x1a1b22, hat: g.gang.hat, temper: .6 + Math.random() * .4, hp: 90 } : g.look ? g.look(i) : {}));
    if (g.gang && i < 3) giveGun(p, [1, 2, 3][i]);
    g.members.push(p);
  }
}
function empty(g) { for (const p of g.members) if (peds.includes(p)) removePed(p); g.members = []; g.live = false; }
function updateGroups(dt) {
  for (const g of groups) {
    const d = Math.hypot(g.x - P.x, g.z - P.z);
    g.grudge -= dt; g.cool -= dt;
    if (!g.live) { if (d < 135 && g.cool <= 0) fill(g); continue; }
    if (d > 175) { empty(g); g.x = g.home[0]; g.z = g.home[1]; continue; }
    const alive = g.members.filter(p => !p.dead && peds.includes(p));
    if (!alive.length) { g.live = false; g.members = []; g.cool = 80; continue; }
    const fighting = alive.some(p => p.foe);
    if (g.route && !fighting && !alive.some(p => p.flee > 0)) {
      const [tx, tz] = g.route[g.leg], gap = Math.hypot(tx - g.x, tz - g.z), lag = alive.reduce((s, p) => Math.max(s, Math.hypot(p.x - g.x - p.ox, p.z - g.z - p.oz)), 0);
      if (gap < .5) g.leg = (g.leg + 1) % g.route.length; else if (lag < 5) { g.x += (tx - g.x) / gap * g.speed * dt; g.z += (tz - g.z) / gap * g.speed * dt; }
    } else if (!g.dance) { g.x = alive.reduce((s, p) => s + p.x - p.ox, 0) / alive.length; g.z = alive.reduce((s, p) => s + p.z - p.oz, 0) / alive.length; }
    if (!g.gang) continue;
    if (g.grudge > 0 && !fighting && d < 30 && state === 'play') rouse(g);
    if (!fighting && d < 6 && !P.car && P.weapon > 0 && state === 'play') { if (!g.warned) { g.warned = 2.5; say(g.gang.name, 'Put that away and keep walking.'); } else if ((g.warned -= dt) <= 0) { g.warned = 0; rouse(g); } } else g.warned = 0;
    if (!fighting) for (const o of groups) if (o !== g && o.gang && o.live && Math.hypot(o.x - g.x, o.z - g.z) < 24) { const foes = o.members.filter(p => !p.dead); if (foes.length) for (const p of alive) { p.foe = pick(foes); p.mad = 20; if (!p.weapon) giveGun(p, 1); } }
  }
}

/* ================= big venues: mall, hotel, stadium ================= */
for (const s of [-1, 1]) {
  box(XW - EDGE, 1.4, EDGE * 2, mat(0x383b43), s * (EDGE + XW) / 2, -.72, 0, scene);
  for (let z = -EDGE + 20; z < EDGE; z += 40) flat(14, .35, cm(0xe8c24a), s * (EDGE + 7), .02, z);
}
const venues = [], roofs = [], spots = [];
const solid = (x0, x1, z0, z1, h, m, shadow = true) => { const b = box(x1 - x0, h, z1 - z0, m, (x0 + x1) / 2, h / 2, (z0 + z1) / 2, scene); b.castShadow = shadow; addCollider(x0, x1, z0, z1, h); return b; };
const lit = c => new T.MeshBasicMaterial({ color: c, toneMapped: false });
const paneM = new T.MeshPhysicalMaterial({ color: 0x8fd4ff, metalness: .2, roughness: .03, clearcoat: 1, transparent: true, opacity: .3, side: T.DoubleSide, depthWrite: false });
function pane(x0, x1, z0, z1, h) {
  const m = new T.Mesh(BOX, paneM); m.scale.set(x1 - x0, h, z1 - z0); m.position.set((x0 + x1) / 2, h / 2, (z0 + z1) / 2); scene.add(m);
  addCollider(x0, x1, z0, z1, h); const col = colliders[colliders.length - 1]; col.pane = { mesh: m, broken: false, col }; panes.push(col);
}
function paneRun(a, b, fixed, alongX, h) { const n = Math.max(1, Math.round((b - a) / 4)), w = (b - a) / n; for (let i = 0; i < n; i++) { const u = a + i * w; alongX ? pane(u + .08, u + w - .08, fixed - .1, fixed + .1, h) : pane(fixed - .1, fixed + .1, u + .08, u + w - .08, h); box(alongX ? .18 : .3, h, alongX ? .3 : .18, chromeM, alongX ? u : fixed, h / 2, alongX ? fixed : u, scene); } }
function roof(x0, x1, z0, z1, y) {
  const m = box(x1 - x0, .6, z1 - z0, mat(0x2b2f38, { emissive: 0x151922 }), (x0 + x1) / 2, y + .3, (z0 + z1) / 2, scene); m.castShadow = false; roofs.push({ x0, x1, z0, z1, h: y + .6 });
  const lamps = []; for (let x = x0 + 6; x < x1 - 3; x += 11) for (let z = z0 + 6; z < z1 - 3; z += 11) lamps.push([x, y - .08, z, 0, 3.4, .1, 1.2]);
  instanced(BOX, lit(0xfff1d0), lamps, false);
}
const _floorAt5 = floorAt;
floorAt = c => { let f = _floorAt5(c); for (const r of roofs) if (r.h > f && r.h <= (c.y || 0) + .8 && c.x > r.x0 && c.x < r.x1 && c.z > r.z0 && c.z < r.z1) f = r.h; return f; };
const activity = (x, z, label, cost, run, r = 3.2) => { spots.push({ x, z, label, cost, run, r }); const m = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, .08, 24), lit(0x3fe0c5)); m.position.set(x, .12, z); m.material.transparent = true; m.material.opacity = .55; scene.add(m); };
const fade = () => { state = 'play'; hurtFx = 0; Audio_.tone(523, .2, .2); Audio_.tone(784, .35, .2); };

/* ---- Calder Galleria mall: 170 x 110 ---- */
{ const x0 = EDGE + 36, x1 = x0 + 170, z0 = -185, z1 = -75, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, H = 13, wall = cm(0xe6e0d4), t = 1;
  flat(x1 - x0, z1 - z0, mat(0xa89f92, { roughness: .2, metalness: .2 }), cx, .05, cz);
  solid(x0, x1, z0, z0 + t, H, wall); solid(x1 - t, x1, z0, z1, H, wall);
  /* glass front and west side with wide doorways */
  for (const [a, b] of [[x0, cx - 30], [cx - 16, cx - 8], [cx + 8, cx + 16], [cx + 30, x1]]) paneRun(a, b, z1 - .5, true, 6);
  for (const [a, b] of [[z0, cz - 9], [cz + 9, z1]]) paneRun(a, b, x0 + .5, false, 6);
  for (const s of [[x0, x1, z1 - 1, z1], [x0, x0 + 1, z0, z1]]) box(s[1] - s[0], H - 6, s[3] - s[2], wall, (s[0] + s[1]) / 2, 6 + (H - 6) / 2, (s[2] + s[3]) / 2, scene);
  roof(x0, x1, z0, z1, H);
  /* two rows of shops */
  const shopM = i => new T.MeshStandardMaterial({ map: Sprites.tex('storefront', 40 + i), emissiveMap: Sprites.tex('storefront', 40 + i), emissive: 0xffffff, emissiveIntensity: .55 });
  for (let k = 0; k < 7; k++) {
    const x = x0 + 16 + k * 23;
    for (const [z, face_] of [[z0 + 12, 1], [z1 - 34, -1]]) {
      if (face_ < 0 && Math.abs(x - cx) < 34) continue;
      solid(x - 9, x + 9, face_ > 0 ? z0 + 1 : z - 5, face_ > 0 ? z : z + 5, 5.4, cm([0x7a5f8f, 0x4f7f8f, 0x8f6a4f, 0x5f8f6a][k % 4]));
      const f = new T.Mesh(new T.PlaneGeometry(17.4, 5.4), shopM(k + (face_ > 0 ? 0 : 7))); f.position.set(x, 2.7, face_ > 0 ? z + .06 : z - 5.06); f.rotation.y = face_ > 0 ? 0 : Math.PI; scene.add(f);
      if (face_ < 0) { const b2 = f.clone(); b2.position.z = z + 5.06; b2.rotation.y = 0; scene.add(b2); }
    }
  }
  /* atrium: fountain, palms, benches */
  const water = new T.Mesh(new T.CylinderGeometry(7, 7, .5, 36), mat(0x3aa8c8, { roughness: .05, metalness: .6 })); water.position.set(cx, .35, cz); scene.add(water);
  const rim = new T.Mesh(new T.TorusGeometry(7.2, .45, 8, 40).rotateX(Math.PI / 2), cm(0xd9d2c4)); rim.position.set(cx, .5, cz); scene.add(rim); addCollider(cx - 6, cx + 6, cz - 6, cz + 6, 1);
  for (const r of [3.4, 1.6]) { const b = new T.Mesh(new T.CylinderGeometry(r, r * .6, .4, 24), cm(0xd9d2c4)); b.position.set(cx, r > 2 ? 1.5 : 2.8, cz); scene.add(b); }
  box(.6, 3, .6, cm(0xd9d2c4), cx, 1.5, cz, scene);
  for (const dx of [-55, -28, 28, 55]) { solid(cx + dx - 1.2, cx + dx + 1.2, cz - 1.2, cz + 1.2, .9, cm(0x6b6f76), false); const tr = new T.Mesh(new T.CylinderGeometry(.18, .3, 6, 7), cm(0x8a6a48)); tr.position.set(cx + dx, 3.6, cz); scene.add(tr); const lf = new T.Mesh(new T.ConeGeometry(2.4, 1.2, 8), cm(0x2f8a4d)); lf.position.set(cx + dx, 7, cz); scene.add(lf); for (const s of [-1, 1]) box(3.6, .5, 1, cm(0x7a5535), cx + dx, .5, cz + s * 4, scene); }
  /* food court */
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = x1 - 40 + i * 9, z = cz - 30 + j * 9; const tb = new T.Mesh(new T.CylinderGeometry(1.2, 1.2, .1, 20), cm(0xf4f1e8)); tb.position.set(x, 1, z); scene.add(tb); box(.15, 1, .15, chromeM, x, .5, z, scene); for (const s of [-1, 1]) box(.8, .6, .8, cm(0xd6453d), x + s * 1.7, .35, z, scene); }
  sign('CALDER GALLERIA', '#3fe0c5', cx, 10, z1 + .2, 0, 56); sign('CALDER GALLERIA', '#3fe0c5', x0 - .2, 10, cz, -Math.PI / 2, 44); sign('FOOD COURT', '#ffb347', x1 - 26, 7, z0 + 1.2, 0, 18);
  activity(x1 - 26, cz - 14.6, 'Eat at the food court', 15, () => { P.hp = MAX_HP; banner('Full up', 'Health restored', '#8ff0a4', 2); });
  activity(x0 + 40, cz + 8, 'New outfit', 120, () => { const c = pick(shirts); scene.remove(P.mesh); P.mesh = person(c, pick([0x222a3a, 0xe4cd9a, 0x1f2024]), pick([0x14151a, c])); P.mesh.position.set(P.x, 0, P.z); banner('Looking sharp', 'New outfit', '#c99bff', 2); });
  activity(cx + 24, cz - 14, 'Buy armour and ammo', 300, () => { P.armor = 100; save.owned.forEach((o, i) => { if (o && i) save.ammo[i] += MAG[i] * 3; }); banner('Stocked up', 'Armour and ammo', '#ffb347', 2); });
  const shopper = () => ({ look: () => ({ temper: Math.random() }) });
  for (const [a, b, size] of [[-60, -14, 4], [30, 14, 3], [-20, 22, 4]]) makeGroup(Object.assign({ name: 'Shoppers', size, speed: 1.2, route: [[cx + a, cz + b], [cx + a + 40, cz + b], [cx + a + 40, cz + (b < 0 ? -16 : 16)], [cx + a, cz + (b < 0 ? -16 : 16)]] }, shopper()));
  venues.push({ name: 'Calder Galleria', x: cx, z: cz, x0, x1, z0, z1, c: '#3fe0c5', icon: 'M' });
}

/* ---- Calder Grand hotel: lobby, tower and pool deck ---- */
{ const x0 = EDGE + 36, x1 = x0 + 90, z0 = 70, z1 = 130, cx = (x0 + x1) / 2, H = 11, wall = cm(0xf0e6d2), gold = mat(0xd8b25a, { metalness: .9, roughness: .25 });
  flat(x1 - x0, z1 - z0, mat(0x5a2f3a, { roughness: .12, metalness: .3 }), cx, .05, (z0 + z1) / 2);
  solid(x0, x0 + 1, z0, z1, H, wall); solid(x1 - 1, x1, z0, z1, H, wall);
  for (const [a, b] of [[x0 + 1, cx - 8], [cx + 8, x1 - 1]]) { paneRun(a, b, z0 + .5, true, 6); }
  box(x1 - x0, H - 6, 1, wall, cx, 6 + (H - 6) / 2, z0 + .5, scene);
  roof(x0, x1, z0, z1, H);
  /* the tower behind the lobby */
  const g = new T.BoxGeometry(x1 - x0, 74, 26), uv = g.attributes.uv, nr = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.round((Math.abs(nr.getX(i)) > .5 ? 26 : 90) / 12), uv.getY(i) * 6);
  const tw = new T.Mesh(g, [STYLES[3], STYLES[3], roofMat, roofMat, STYLES[3], STYLES[3]]); tw.position.set(cx, 37, z1 + 13); tw.castShadow = true; scene.add(tw); addCollider(x0, x1, z1, z1 + 26, 74);
  box(x1 - x0 + 2, 2.2, 28, gold, cx, 75, z1 + 13, scene);
  sign('THE CALDER GRAND', '#ffd86b', cx, 8.6, z0 - .2, Math.PI, 40); sign('CALDER GRAND', '#ffd86b', cx, 68, z1 - .2, Math.PI, 60);
  /* entrance canopy and red carpet */
  box(20, .5, 9, gold, cx, 6.2, z0 - 4.5, scene); for (const s of [-1, 1]) solid(cx + s * 9 - .3, cx + s * 9 + .3, z0 - 8.6, z0 - 8, 6, gold, false); flat(7, 24, cm(0x9c1f2e), cx, .08, z0);
  /* lobby: desk, columns, sofas, chandeliers, lift doors */
  solid(cx - 10, cx + 10, z1 - 9, z1 - 7.6, 1.2, cm(0x4a2c18)); box(20.4, .12, 1.8, gold, cx, 1.28, z1 - 8.3, scene);
  for (const dx of [-30, -15, 15, 30]) for (const z of [z0 + 16, z1 - 18]) { solid(cx + dx - .8, cx + dx + .8, z - .8, z + .8, H, wall, false); box(2, .4, 2, gold, cx + dx, .25, z, scene); box(2, .4, 2, gold, cx + dx, H - .3, z, scene); }
  for (const dx of [-36, 36]) for (const dz of [20, 32, 44]) { box(5, .7, 1.8, cm(0x2f4a6f), cx + dx, .55, z0 + dz, scene); box(5, 1, .5, cm(0x2f4a6f), cx + dx, 1.1, z0 + dz + .8, scene); }
  for (const dx of [-20, 0, 20]) for (const [r, y] of [[2.6, 8.8], [1.6, 8], [.7, 7.3]]) { const c = new T.Mesh(new T.TorusGeometry(r, .12, 6, 28).rotateX(Math.PI / 2), lit(0xffe2a0)); c.position.set(cx + dx, y, z0 + 28); scene.add(c); }
  for (let i = 0; i < 4; i++) box(4, 5, .2, gold, x0 + 8 + i * 6, 2.5, z1 - .3, scene);
  activity(cx, z1 - 11.5, 'Book a room and sleep until morning', 200, () => { clock = 8 * 60; P.hp = MAX_HP; P.armor = 100; setWanted(0); clearCops(); persist(); fade(); banner('Good morning', 'Rested, healed and saved', '#ffd86b', 2.5); });
  /* pool deck */
  const px = x1 + 28;
  flat(40, 60, mat(0xe8dcc4, { roughness: .6 }), px, .05, 100);
  flat(20, 34, mat(0x21b6d8, { roughness: .04, metalness: .55, normalMap: seaN, emissive: 0x0a4a5a }), px, .11, 100);
  for (const s of [-1, 1]) { box(.6, .3, 35, wall, px + s * 10.3, .15, 100, scene); box(21, .3, .6, wall, px, .15, 100 + s * 17.3, scene); }
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { box(1.2, .4, 3, cm([0xff5d8f, 0x3fe0c5, 0xffb347][i % 3]), px + s * 15, .4, 82 + i * 7, scene); if (!(i % 2)) { box(.1, 2.6, .1, chromeM, px + s * 17, 1.3, 82 + i * 7, scene); const u = new T.Mesh(new T.ConeGeometry(2, .7, 10), cm(0xf4f1e8)); u.position.set(px + s * 17, 2.8, 82 + i * 7); scene.add(u); } }
  makeGroup({ name: 'Pool party', size: 6, dance: true, at: [px, 124], look: () => ({ temper: Math.random() * .8 }) });
  makeGroup({ name: 'Wedding party', size: 5, at: [cx + 16, z0 + 30], route: [[cx + 16, z0 + 30], [cx - 16, z0 + 30]], speed: .7, look: i => ({ shirt: i ? 0x6a5acd : 0xffffff, pants: 0x1a1b22, temper: .5 }) });
  venues.push({ name: 'The Calder Grand', x: cx, z: 100, x0, x1: x1 + 48, z0, z1: z1 + 26, c: '#ffd86b', icon: 'H' });
}

/* ---- Saltline Stadium ---- */
const match = { players: [], ball: null, score: [0, 0], vx: 0, vz: 0, lap: null, cx: -(EDGE + 130), cz: 0, board: null };
{ const cx = match.cx, cz = 0, W = 130, D = 180, conc = cm(0x9aa0a8), seatC = [0x2e7dd1, 0xd6453d, 0xf2c14e, 0xeeeae0];
  const turf = canvasTex(256, 512, g => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#2f8a3f' : '#279138'; g.fillRect(0, i * 32, 256, 32); } g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(10, 10, 236, 492); g.beginPath(); g.moveTo(10, 256); g.lineTo(246, 256); g.stroke(); g.beginPath(); g.arc(128, 256, 44, 0, 7); g.stroke(); for (const y of [10, 422]) g.strokeRect(60, y, 136, 80); });
  flat(W, D, cm(0x8f4b36), cx, .04, cz); flat(64, 104, new T.MeshStandardMaterial({ map: turf, roughness: .9 }), cx, .09, cz);
  /* stands with a wide tunnel on each long side */
  const fans = [];
  const stand = (x0, x1, z0, z1, dir, alongZ) => {
    for (let step = 0; step < 8; step++) {
      const h = 2 + step * 1.6, depth = 2.6, off = step * depth;
      const bx0 = alongZ ? (dir > 0 ? x0 + off : x1 - off - depth) : x0, bx1 = alongZ ? bx0 + depth : x1, bz0 = alongZ ? z0 : (dir > 0 ? z0 + off : z1 - off - depth), bz1 = alongZ ? z1 : bz0 + depth;
      solid(bx0, bx1, bz0, bz1, h, step % 2 ? conc : cm(0x7f8690), step > 5);
      const len = alongZ ? bz1 - bz0 : bx1 - bx0;
      for (let u = 1; u < len - 1; u += 1.25) if (Math.random() < .78) fans.push([alongZ ? (bx0 + bx1) / 2 : bx0 + u, h + .45, alongZ ? bz0 + u : (bz0 + bz1) / 2, 0, .6, .9, .5]);
    }
  };
  for (const s of [-1, 1]) {
    const xa = s > 0 ? cx + 40 : cx - 62, xb = xa + 22;
    stand(xa, xb, cz - 70, cz - 9, s, true); stand(xa, xb, cz + 9, cz + 70, s, true);
    stand(cx - 38, cx + 38, s > 0 ? cz + 66 : cz - 88, s > 0 ? cz + 88 : cz - 66, s, false);
  }
  const crowd = instanced(BOX, new T.MeshStandardMaterial({ roughness: .8 }), fans, false), col = new T.Color();
  fans.forEach((f, i) => crowd.setColorAt(i, col.setHex(seatC[(i * 7 + (i >> 3)) % 4]))); crowd.instanceColor.needsUpdate = true; match.crowd = crowd; match.fans = fans;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = cx + sx * 62, z = cz + sz * 84; solid(x - .7, x + .7, z - .7, z + .7, 34, cm(0x6a7078)); const l = box(7, 3.4, .6, lit(0xf4f8ff), x, 35, z, scene); l.lookAt(cx, 0, cz); }
  for (const s of [-1, 1]) { for (const dx of [-5, 5]) box(.25, 2.6, .25, cm(0xffffff), cx + dx, 1.4, cz + s * 50, scene); box(10.25, .25, .25, cm(0xffffff), cx, 2.7, cz + s * 50, scene); }
  const bc = document.createElement('canvas'); bc.width = 512; bc.height = 192; const bt = new T.CanvasTexture(bc); bt.colorSpace = T.SRGBColorSpace;
  match.board = () => { const g = bc.getContext('2d'); g.fillStyle = '#07090e'; g.fillRect(0, 0, 512, 192); g.fillStyle = '#ffb347'; g.font = '900 56px sans-serif'; g.textAlign = 'center'; g.fillText(match.names || 'TIDE   v   PALMS', 256, 70); g.fillStyle = '#fff'; g.font = '900 100px sans-serif'; if (match.idle) { g.font = '900 52px sans-serif'; g.fillText(match.note || '', 256, 140); g.font = '600 28px sans-serif'; g.fillText(match.result ? 'LAST: ' + match.result.toUpperCase() : 'SALTLINE STADIUM', 256, 180); } else g.fillText(match.score[0] + ' : ' + match.score[1], 256, 166); bt.needsUpdate = true; };
  match.board();
  for (const s of [-1, 1]) { const m = new T.Mesh(new T.PlaneGeometry(28, 10.5), new T.MeshBasicMaterial({ map: bt })); m.position.set(cx, 20, cz + s * 88); m.rotation.y = s > 0 ? Math.PI : 0; scene.add(m); }
  sign('SALTLINE STADIUM', '#ff5d8f', cx + 62.4, 17, cz, Math.PI / 2, 50); sign('SALTLINE STADIUM', '#ff5d8f', cx - 62.4, 17, cz, -Math.PI / 2, 50);
  match.ball = new T.Mesh(new T.SphereGeometry(.45, 14, 10), mat(0xffffff, { roughness: .4 })); match.ball.position.set(cx, .5, cz); match.ball.castShadow = true; scene.add(match.ball);
  for (let i = 0; i < 10; i++) { const m = person(i < 5 ? 0x2e7dd1 : 0x2fa37b, 0xffffff, 0x20140c); m.visible = false; match.players.push({ m, x: cx + (i % 5 - 2) * 11, z: cz + (i < 5 ? -1 : 1) * (8 + (i % 3) * 9), team: i < 5 ? 0 : 1, hx: (i % 5 - 2) * 11, hz: (i < 5 ? -1 : 1) * (8 + (i % 3) * 9), yaw: 0, phase: rand(7) }); }
  activity(cx + 36, cz, 'Lap challenge: beat 40 seconds', 50, () => { match.lap = { i: 0, t: 40 }; banner('Lap challenge', 'Run the four markers on the track', '#ff5d8f', 3); }, 3);
  match.marks = [[cx + 34, -56], [cx - 34, -56], [cx - 34, 56], [cx + 34, 56]];
  match.flag = new T.Mesh(new T.CylinderGeometry(3, 3, 14, 20, 1, true), new T.MeshBasicMaterial({ color: 0xff5d8f, transparent: true, opacity: .3, side: T.DoubleSide, depthWrite: false })); match.flag.visible = false; scene.add(match.flag);
  venues.push({ name: 'Saltline Stadium', x: cx, z: cz, x0: cx - 64, x1: cx + 64, z0: cz - 90, z1: cz + 90, c: '#ff5d8f', icon: 'S' });
}
function updateStadium(dt) {
  const near = Math.hypot(P.x - match.cx, P.z - match.cz) < 140;
  for (const q of match.players) q.m.visible = near && !match.idle;
  if (match.lap) {
    const l = match.lap, [mx, mz] = match.marks[l.i]; l.t -= dt; match.flag.visible = true; match.flag.position.set(mx, 7, mz);
    if (Math.hypot(P.x - mx, P.z - mz) < 4.5) { l.i++; Audio_.tone(880, .1, .2); }
    if (l.i >= 4) { const pay = 120 + Math.round(l.t * 10); cash(pay); match.lap = null; banner('Lap beaten', '+$' + pay, '#8ff0a4', 2.5); }
    else if (l.t <= 0) { match.lap = null; banner('Too slow', 'Try the lap again', '#ff5a5a', 2); }
  } else match.flag.visible = false;
  if (!near || match.idle || match.half) return;
  const b = match.ball.position, cx = match.cx;
  b.x += match.vx * dt; b.z += match.vz * dt; match.vx *= Math.exp(-dt * .7); match.vz *= Math.exp(-dt * .7); match.ball.rotation.x += match.vz * dt * 2; match.ball.rotation.z -= match.vx * dt * 2;
  if (Math.abs(b.x - cx) > 31) { b.x = cx + Math.sign(b.x - cx) * 31; match.vx *= -1; }
  if (Math.abs(b.z) > 50) {
    if (Math.abs(b.x - cx) < 5) { match.score[b.z > 0 ? 0 : 1]++; match.board(); match.cheer = 3; Audio_.noise(2.4, clamp(.6 - Math.hypot(P.x - cx, P.z) / 260, 0, .6), 1400); if (Math.hypot(P.x - cx, P.z) < 100) banner('GOAL', match.score.join(' : '), '#ffd23f', 1.6); b.set(cx, .5, 0); match.vx = match.vz = 0; }
    else { b.z = Math.sign(b.z) * 50; match.vz *= -1; }
  }
  for (const team of [0, 1]) {
    const lead = match.players.filter(q => q.team === team).sort((a, c) => Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(c.x - b.x, c.z - b.z))[0];
    for (const q of match.players) if (q.team === team) {
      const chase = q === lead, tx = chase ? b.x : cx + q.hx * .7 + (b.x - cx) * .4, tz = chase ? b.z : q.hz * .6 + b.z * .5, d = Math.hypot(tx - q.x, tz - q.z), v = d > .8 ? (chase ? 6 : 3.5) : 0;
      if (v) { q.yaw = Math.atan2(tx - q.x, tz - q.z); q.x += Math.sin(q.yaw) * v * dt; q.z += Math.cos(q.yaw) * v * dt; }
      if (chase && Math.hypot(q.x - b.x, q.z - b.z) < 1.1) { const gz = team ? -50 : 50, a = Math.atan2(cx + rand(-8, 8) - b.x, gz - b.z) + rand(-.35, .35), pow = rand(11, 22); match.vx = Math.sin(a) * pow; match.vz = Math.cos(a) * pow; }
      q.mesh = q.m; q.m.position.set(q.x, 0, q.z); q.m.rotation.y = q.yaw; animate(q, dt, v, false);
    }
  }
  if (match.cheer > 0) { match.cheer -= dt; match.crowd.position.y = Math.abs(Math.sin(performance.now() / 110)) * .35; } else match.crowd.position.y = 0;
}
/* parked cars at the venues */
for (const [type, x, z, yaw] of [['sport', EDGE + 70, -62, 0], ['sedan', EDGE + 82, -62, 0], ['muscle', EDGE + 150, -62, 0], ['sport', EDGE + 60, 56, Math.PI / 2], ['van', -(EDGE + 40), 30, 0], ['hatch', -(EDGE + 40), 42, 0], ['bike', EDGE + 44, -58, 0], ['bike', -(EDGE + 56), -12, 1.6]]) makeCar(type, x, z, yaw).keep = true;

/* street crews around town */
makeGroup({ name: 'Tourists', size: 4, speed: 1.1, route: [0, 1, 2, 3].map(k => { const q = ringPoint(3, 3, k); return [q.x, q.z]; }), look: () => ({ shirt: pick([0xffffff, 0xff7f50, 0x8fd4ff]), pants: 0xe4cd9a, temper: Math.random() * .7 }) });
makeGroup({ name: 'Joggers', size: 3, speed: 3.6, route: [[-200, EDGE + 14], [200, EDGE + 14]], look: () => ({ shirt: 0x8ff0a4, temper: Math.random() }) });
makeGroup({ name: 'Beach party', size: 6, dance: true, at: [roadAt(3) + 30, EDGE + 24], look: () => ({ temper: Math.random() }) });
makeGroup({ name: 'Dock workers', size: 4, speed: 1.2, route: [[roadAt(3), -EDGE + 12], [roadAt(5), -EDGE + 12]], look: () => ({ shirt: 0xf2b134, hat: 0xffd23f, temper: .7 + Math.random() * .3 }) });
let beatT = 0;
function updateParties(dt) {
  beatT += dt;
  for (const g of groups) if (g.dance && g.live) {
    const d = Math.hypot(g.x - P.x, g.z - P.z);
    for (const p of g.members) if (!p.dead && !p.foe && p.flee <= 0 && Math.hypot(p.hx - p.x, p.hz - p.z) < 1) { const k = beatT * 7.5 + p.phase; p.mesh.position.y = Math.abs(Math.sin(k)) * .18; p.mesh.arms[0].rotation.x = -2.6 + Math.sin(k) * .5; p.mesh.arms[1].rotation.x = -2.6 - Math.sin(k) * .5; p.mesh.rotation.y = p.yaw = Math.atan2(g.x - p.x, g.z - p.z) + Math.sin(k * .5) * .5; }
    if (d < 45 && !P.car && Math.floor(beatT * 2.1) !== Math.floor((beatT - dt) * 2.1)) { Audio_.tone(62, .18, .4 * (1 - d / 45), 'sine'); if (Math.floor(beatT * 2.1) % 2) Audio_.noise(.05, .2 * (1 - d / 45), 5000); }
  }
}

/* ================= maps, prompts, input ================= */
function drawDistricts(g) {
  g.fillStyle = '#3a3f4c'; for (const s of [-1, 1]) g.fillRect(s > 0 ? EDGE : -XW, -EDGE, XW - EDGE, EDGE * 2);
  for (const v of venues) { g.fillStyle = v.c + '99'; g.fillRect(v.x0, v.z0, v.x1 - v.x0, v.z1 - v.z0); }
}
const _drawMap5 = drawMap;
drawMap = (g, size, view, cx, cz, rot, clampR) => {
  _drawMap5(g, size, view, cx, cz, rot, clampR);
  const s = size / view, cos = Math.cos(rot), sin = Math.sin(rot), to = (x, z) => { const dx = (x - cx) * s, dz = (z - cz) * s; return [size / 2 + dx * cos - dz * sin, size / 2 + dx * sin + dz * cos]; };
  for (const grp of groups) if (grp.gang) { const [x, y] = to(grp.x, grp.z); circ2(g, x, y, clampR ? 8 : 10, grp.gang.c); }
  if (!clampR) { g.font = '900 24px sans-serif'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = '#000'; for (const v of venues) { const [x, y] = to(v.x, v.z); g.strokeText(v.name, x, y); g.fillStyle = '#fff'; g.fillText(v.name, x, y); } }
  for (const p of peds) if (p.foe === 'me' && !p.dead) { const [x, y] = to(p.x, p.z); circ2(g, x, y, 6, '#ff3b3b'); }
};
const spotNear = () => !P.car && spots.find(s => Math.hypot(s.x - P.x, s.z - P.z) < s.r);
window.__spots = spots;
const _action5 = action;
action = code => {
  if (state === 'play') {
    if (code === 'KeyN') return nextMode();
    if ((code === 'KeyE' || code === 'KeyF') && spotNear() && !(match.lap && spotNear().cost === 50)) {
      const s = spotNear(); if (save.money < s.cost) return banner('', `You need $${s.cost}`, '#ffb347', 1.4);
      cash(-s.cost); s.run(); persist(); return Audio_.tone(990, .1, .2);
    }
  }
  _action5(code);
};
const _updateHud5 = updateHud;
updateHud = dt => {
  _updateHud5(dt);
  const s = spotNear(); if (s) $('prompt').textContent = `${TOUCH ? 'CAR' : 'E'}: ${s.label}${s.cost ? ' · $' + s.cost : ''}`;
  if (match.lap) $('obj').innerHTML = objSig = `<small>Stadium lap</small>Marker ${match.lap.i + 1} of 4 · ${Math.ceil(match.lap.t)}s`;
  if (WEAPONS[P.weapon].auto) { const w = $('wpn'), tag = ' · ' + fireMode(); if (!w.textContent.endsWith(tag)) w.textContent = w.textContent.split(' · ')[0] + tag; }
  hitEl.style.opacity = Math.max(0, hitDirT); hitEl.style.transform = `rotate(${hitDirA}rad)`;
};

const _tick5 = tick;
tick = raw => {
  _tick5(raw);
  if (state !== 'play' && state !== 'down') return;
  updateShards(raw); updateStreaks(raw); updatePops(raw); updateGroups(raw); updateStadium(raw); updateParties(raw);
  hitDirT -= raw * 1.6;
  muzzleStar.visible = muzzleT > 0;
  if (burstLeft > 0 && P.cool <= 0 && state === 'play') { burstLeft--; if (P.weapon && WEAPONS[P.weapon].auto) fireGun(); }
  if (!INNER.on && !P.ride && Math.abs(P.x) > EDGE && !inAirport(P.x, P.z, 2)) { P.z = clamp(P.z, -EDGE - 108, inSouth(P.x, P.z, 3) ? EDGE + 515 : EDGE + 130); if (P.car) P.car.z = clamp(P.car.z, -EDGE + 1.5, inSouth(P.car.x, P.car.z, 3) ? EDGE + 515 : EDGE + 44); }
  for (const p of peds) { p.mesh.visible = Math.abs(p.x - P.x) < 120 && Math.abs(p.z - P.z) < 120; if (p.swing > 0) { p.swing -= raw; p.mesh.arms[1].rotation.x = -1.6; } }
};

