
/* =================================================================
   ENGINE 6: map kernel (1 pixel = 1 metre) and working venue crews
   ================================================================= */

/* ---- the replication matrix: one 72 m tile of street rules, plus one code per block ---- */
const rgb = h => (0xff000000 | (h & 255) << 16 | (h & 0xff00) | h >>> 16) >>> 0;
const MC = { sea: rgb(0x1d5f7a), sand: rgb(0xe4cd9a), pier: rgb(0x6d5a44), road: rgb(0x2c303b), line: rgb(0xd9b84a), walk: rgb(0x6f7584), lot: rgb(0x8b909c), park: rgb(0x4f8a4a), district: rgb(0x454a57), glass: rgb(0x7fe0ff), shard: rgb(0xff5a5a), scorch: rgb(0x14100e), edge: rgb(0x2b2a2c) };
const TILE = new Uint8Array(CELL * CELL);              // 0 road, 1 lane paint, 2 pavement, 3 block
for (let v = 0; v < CELL; v++) for (let u = 0; u < CELL; u++) {
  const du = Math.min(u, CELL - u), dv = Math.min(v, CELL - v), r = ROAD / 2;
  TILE[v * CELL + u] = du < r && dv < r ? 0 : du < r ? (du === 0 && v % 8 < 4 ? 1 : 0) : dv < r ? (dv === 0 && u % 8 < 4 ? 1 : 0) : du < r + WALK || dv < r + WALK ? 2 : 3;
}
const MATRIX = new Uint8Array(N * N);
for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) MATRIX[j * N + i] = PARKS.includes(i + ',' + j) ? 1 : 0;
/* flat features that have no collider: [x0, z0, x1, z1, colour] */
const PAINTS = [[match.cx - 32, -52, match.cx + 32, 52, rgb(0x2a8a3c)], [match.cx - 32, 0, match.cx + 32, 1, rgb(0xffffff)], [EDGE + 144, 83, EDGE + 164, 117, rgb(0x21b6d8)], [EDGE + 36 + 78, -137, EDGE + 36 + 92, -123, rgb(0x3aa8c8)]];
const scars = [], dirty = [];
let mapVersion = 0;

/* the kernel: redraws any rectangle of the world from the rules above, into any pixel target */
function kernel(t, x0, z0, x1, z1) {
  x0 = Math.floor(x0); z0 = Math.floor(z0); x1 = Math.ceil(x1); z1 = Math.ceil(z1);
  x0 = Math.max(x0, t.ox); z0 = Math.max(z0, t.oz); x1 = Math.min(x1, t.ox + t.w); z1 = Math.min(z1, t.oz + t.h);
  if (x1 <= x0 || z1 <= z0) return;
  const W = t.w, H = t.h, px = t.px;
  const at = t.ring ? (x, z) => (((z % H) + H) % H) * W + (((x % W) + W) % W) : (x, z) => (z - t.oz) * W + (x - t.ox);
  const fill = (a, b, c, d, col) => { a = Math.max(x0, Math.floor(a)); b = Math.max(z0, Math.floor(b)); c = Math.min(x1, Math.ceil(c)); d = Math.min(z1, Math.ceil(d)); for (let z = b; z < d; z++) for (let x = a; x < c; x++) px[at(x, z)] = col; };
  t.painted += (x1 - x0) * (z1 - z0);
  fill(x0, z0, x1, z1, MC.sea);
  fill(-EDGE, EDGE, EDGE, EDGE + 46, MC.sand);
  fill(roadAt(4) - 7, -EDGE - 60, roadAt(4) + 7, -EDGE, MC.pier);
  for (const s of [-1, 1]) fill(s > 0 ? EDGE : -XW, -EDGE, s > 0 ? XW : -EDGE, EDGE, MC.district);
  /* replicate the tile across the block matrix */
  for (let z = Math.max(z0, -EDGE); z < Math.min(z1, EDGE); z++) for (let x = Math.max(x0, -EDGE); x < Math.min(x1, EDGE); x++) {
    const gx = x + HALF, gz = z + HALF;
    let col;
    if (gx < -ROAD / 2 || gx >= N * CELL + ROAD / 2 || gz < -ROAD / 2 || gz >= N * CELL + ROAD / 2) col = MC.walk;
    else {
      const k = TILE[(((gz % CELL) + CELL) % CELL) * CELL + (((gx % CELL) + CELL) % CELL)];
      col = k === 0 ? MC.road : k === 1 ? MC.line : k === 2 ? MC.walk : MATRIX[clamp(gz / CELL | 0, 0, N - 1) * N + clamp(gx / CELL | 0, 0, N - 1)] ? MC.park : MC.lot;
    }
    px[at(x, z)] = col;
  }
  for (const v of venues) fill(v.x0, v.z0, v.x1, v.z1, rgb(v.name.includes('Grand') ? 0x6b4a55 : v.name.includes('Gall') ? 0x8f887c : 0x8f5a48));
  for (const p of PAINTS) fill(p[0], p[1], p[2], p[3], p[4]);
  /* footprints come straight from the live collision boxes, outlined where neighbouring pixels differ */
  const seen = new Set();
  for (let i = Math.floor(x0 / 24); i <= Math.floor((x1 - 1) / 24); i++) for (let j = Math.floor(z0 / 24); j <= Math.floor((z1 - 1) / 24); j++) for (const c of buckets.get(bkey(i, j)) || []) {
    if (seen.has(c)) continue; seen.add(c);
    if (c.pane) { fill(c.x0, c.z0, Math.max(c.x1, c.x0 + 1), Math.max(c.z1, c.z0 + 1), MC.glass); continue; }
    const g = Math.round(clamp(120 + c.h * 3.2, 120, 225)), face = rgb((g << 16) | ((g - 6) << 8) | (g - 16));
    if (c.x1 - c.x0 > 3 && c.z1 - c.z0 > 3) { fill(c.x0, c.z0, c.x1, c.z1, MC.edge); fill(c.x0 + 1, c.z0 + 1, c.x1 - 1, c.z1 - 1, face); } else fill(c.x0, c.z0, c.x1, c.z1, face);
  }
  for (const s of scars) {
    if (s.pane) { for (let x = Math.floor(s.x0); x < s.x1; x += 2) fill(x, s.z0, x + 1, s.z0 + 1, MC.shard); for (let z = Math.floor(s.z0); z < s.z1; z += 2) fill(s.x0, z, s.x0 + 1, z + 1, MC.shard); }
    else for (let dz = -s.r; dz <= s.r; dz++) { const w = Math.floor(Math.sqrt(s.r * s.r - dz * dz)); for (let x = s.x - w; x <= s.x + w; x++) if ((x + dz) & 1) fill(x, s.z + dz, x + 1, s.z + dz + 1, MC.scorch); }
  }
}

/* ---- the moving window: a 384 m ring buffer around the player, never the whole map ---- */
const SPAN = 384;
const win = { w: SPAN, h: SPAN, ring: true, ox: 0, oz: 0, painted: 0, ready: false, changed: true, fixed: 0, audits: 0 };
win.canvas = document.createElement('canvas'); win.canvas.width = win.canvas.height = SPAN;
win.ctx = win.canvas.getContext('2d'); win.img = win.ctx.createImageData(SPAN, SPAN); win.px = new Uint32Array(win.img.data.buffer);
function scrollMap() {
  const nx = Math.floor(P.x) - SPAN / 2, nz = Math.floor(P.z) - SPAN / 2, dx = nx - win.ox, dz = nz - win.oz;
  if (win.ready && !dx && !dz) return;
  win.ox = nx; win.oz = nz;
  if (!win.ready || Math.abs(dx) >= SPAN || Math.abs(dz) >= SPAN) kernel(win, nx, nz, nx + SPAN, nz + SPAN);
  else {                                                   // only the newly exposed strips
    if (dx) kernel(win, dx > 0 ? nx + SPAN - dx : nx, nz, dx > 0 ? nx + SPAN : nx - dx, nz + SPAN);
    if (dz) kernel(win, nx, dz > 0 ? nz + SPAN - dz : nz, nx + SPAN, dz > 0 ? nz + SPAN : nz - dz);
  }
  win.ready = true; win.changed = true;
}
function redress(x0, z0, x1, z1) { dirty.push([x0 - 1, z0 - 1, x1 + 1, z1 + 1]); mapVersion++; }
function scar(s) { s.t = 90; scars.push(s); if (scars.length > 160) { const o = scars.shift(); redress(o.x0 ?? o.x - o.r, o.z0 ?? o.z - o.r, o.x1 ?? o.x + o.r, o.z1 ?? o.z + o.r); } redress(s.x0 ?? s.x - s.r, s.z0 ?? s.z - s.r, s.x1 ?? s.x + s.r, s.z1 ?? s.z + s.r); }
daemon('map-scroll', .05, scrollMap);
daemon('map-redress', .2, () => { for (let n = 0; n < 6 && dirty.length; n++) { kernel(win, ...dirty.shift()); win.changed = true; } });
daemon('map-heal', 1, dt => { for (let i = scars.length - 1; i >= 0; i--) if ((scars[i].t -= dt) <= 0) { const s = scars.splice(i, 1)[0]; redress(s.x0 ?? s.x - s.r, s.z0 ?? s.z - s.r, s.x1 ?? s.x + s.r, s.z1 ?? s.z + s.r); } });
daemon('map-audit', .5, () => {                            // re-derive one random patch and repair any stale pixel
  if (!win.ready) return;
  const x = win.ox + (Math.random() * (SPAN - 32) | 0), z = win.oz + (Math.random() * (SPAN - 32) | 0), was = [], idx = [];
  for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { const k = ((((z + j) % SPAN) + SPAN) % SPAN) * SPAN + ((((x + i) % SPAN) + SPAN) % SPAN); idx.push(k); was.push(win.px[k]); }
  kernel(win, x, z, x + 32, z + 32); win.audits++;
  let bad = 0; idx.forEach((k, i) => { if (win.px[k] !== was[i]) bad++; }); if (bad) { win.fixed += bad; win.changed = true; }
});
const _removeCollider6 = removeCollider;
removeCollider = col => { _removeCollider6(col); if (col.pane) scar({ pane: true, x0: col.x0, z0: col.z0, x1: col.x1, z1: col.z1 }); else redress(col.x0, col.z0, col.x1, col.z1); };
const _blast6 = blast;
blast = (x, y, z, radius, power) => { _blast6(x, y, z, radius, power); scar({ x: Math.round(x), z: Math.round(z), r: Math.max(2, Math.round(radius * .45)) }); };

/* the big map is derived when opened and dropped when closed */
const big = { canvas: null, version: -1 };
function bigLayer() {
  const size = XW * 2 + 40;
  if (!big.canvas) { big.canvas = document.createElement('canvas'); big.canvas.width = big.canvas.height = size; big.version = -1; }
  if (big.version !== mapVersion) {
    const g = big.canvas.getContext('2d'), img = g.createImageData(size, size), t = { w: size, h: size, ox: -size / 2, oz: -size / 2, ring: false, painted: 0, px: new Uint32Array(img.data.buffer) };
    kernel(t, t.ox, t.oz, t.ox + size, t.oz + size); g.putImageData(img, 0, 0); big.version = mapVersion;
  }
  return big.canvas;
}
const mapDot = (g, x, z, r, c) => { g.fillStyle = c; g.fillRect(x - r, z - r, r * 2, r * 2); };
drawCity = (g) => {
  g.fillStyle = '#1d5f7a'; g.fillRect(-XW * 3, -XW * 3, XW * 6, XW * 6);
  g.imageSmoothingEnabled = false;
  const whole = g === bigG;
  if (whole) { const c = bigLayer(); g.drawImage(c, -c.width / 2, -c.height / 2); }
  else {
    if (!win.ready) scrollMap();
    if (win.changed) { win.ctx.putImageData(win.img, 0, 0); win.changed = false; }
    const a = ((win.ox % SPAN) + SPAN) % SPAN, b = ((win.oz % SPAN) + SPAN) % SPAN;
    for (const [sx, sw, dx] of [[a, SPAN - a, win.ox], [0, a, win.ox + SPAN - a]]) for (const [sz, sh, dz] of [[b, SPAN - b, win.oz], [0, b, win.oz + SPAN - b]]) if (sw && sh) g.drawImage(win.canvas, sx, sz, sw, sh, dx, dz, sw + .3, sh + .3);
  }
  /* things that move are painted over the top and never stored */
  for (const c of cars) { if (!whole && (Math.abs(c.x - P.x) > 160 || Math.abs(c.z - P.z) > 160)) continue; g.save(); g.translate(c.x, c.z); g.rotate(-c.yaw); g.fillStyle = c.type === 'police' ? '#5080ff' : '#e8ecf2'; g.fillRect(-1, -2, 2, 4); g.restore(); }
  for (const p of peds) { if (p.dead || (!whole && (Math.abs(p.x - P.x) > 160 || Math.abs(p.z - P.z) > 160))) continue; mapDot(g, p.x, p.z, 1, p.foe === 'me' || (p.cop && wanted) ? '#ff3b3b' : p.group?.gang ? p.group.gang.c : p.staff ? '#ffffff' : '#ffd23f'); }
};
const _drawMap6 = drawMap;
drawMap = (g, size, view, cx, cz, rot, clampR) => {
  if (g === bigG) { const n = XW * 2 + 40; if (g.canvas.width !== n) g.canvas.width = g.canvas.height = n; size = n; view = n; }
  _drawMap6(g, size, view, cx, cz, rot, clampR);
  if (g === bigG) { g.font = '700 20px sans-serif'; g.textAlign = 'left'; g.fillStyle = '#fff'; g.fillText(`1 pixel = 1 metre · street rules held: ${((TILE.length + MATRIX.length) / 1024).toFixed(1)} KB`, 24, size - 24); }
};
daemon('map-close', 1, () => { if (!mapOpen && big.canvas) { big.canvas.width = big.canvas.height = 1; big.canvas = null; bigG.canvas.width = bigG.canvas.height = 1; } });

/* ================= venue crews: staff with jobs, visitors with plans ================= */
const crews = [];
const GREET = {
  clerk: ['Welcome in. Have a look around.', 'New stock landed this morning.'], cook: ['Hot food, right here.', 'Order up!'], reception: ['Welcome to The Calder Grand.', 'Checking in? The desk is open.'],
  doorman: ['Good to see you. Come on in.'], bellhop: ['Mind the luggage.'], waiter: ['Drinks by the pool?'], guard: ['Keep it friendly in here.', 'No trouble, please.'], cleaner: ['Careful, wet floor.'],
  lifeguard: ['No running by the pool.'], steward: ['Enjoy the match.'], vendor: ['Snacks! Cold drinks!'], medic: ['Stay safe out there.'], ref: ['Off the pitch, please!'], grounds: ['Watch the grass.'],
};
const yawTo = (ax, az, bx, bz) => Math.atan2(bx - ax, bz - az);
function crew(o) { const c = Object.assign({ members: [], live: false, cool: 0, gang: null, staffed: true }, o); crews.push(c); return c; }
function prop(m, kind) {
  if (kind === 'tray') { box(.55, .05, .55, chromeM, 0, 1.12, .5, m); for (const x of [-.14, .12]) box(.1, .22, .1, lit(x < 0 ? 0xff5d8f : 0x3fe0c5), x, 1.26, .5, m); }
  if (kind === 'bags') { box(.7, .5, .4, cm(0x7a4a2a), .55, .55, .1, m); box(.6, .4, .36, cm(0x2f4a6f), .55, 1.02, .1, m); }
  if (kind === 'mop') { box(.06, 1.5, .06, cm(0x9a7a55), .28, .75, .42, m); box(.5, .12, .24, cm(0x3aa8c8), .28, .08, .42, m); }
  if (kind === 'crate') box(.6, .3, .4, cm(0xd6453d), 0, 1.05, .45, m);
  if (kind === 'medic') { box(.5, .38, .24, cm(0xffffff), .5, .5, 0, m); box(.28, .08, .02, cm(0xd6453d), .5, .5, .13, m); box(.08, .28, .02, cm(0xd6453d), .5, .5, .13, m); }
}
const UNIFORM = { clerk: [0x3fe0c5, 0x1a1b22], cook: [0xffffff, 0x2b3348], reception: [0x8c1c2c, 0x18181c], doorman: [0x8c1c2c, 0x18181c], bellhop: [0xb8283a, 0x14151a], waiter: [0xf4f1e8, 0x14151a], guard: [0x1c2740, 0x10131c], cleaner: [0x4f7f8f, 0x2b3348], lifeguard: [0xff3b30, 0xf4f1e8], steward: [0xf2c14e, 0x23262e], vendor: [0xd6453d, 0xeeeae0], medic: [0xf4f4f4, 0x2e7dd1], ref: [0x14151a, 0x14151a], grounds: [0x2f8a4d, 0x5a4a3a] };
function hireStaff(c, job) {
  const [x, z] = job.at ? job.at : [match.cx, 8], u = UNIFORM[job.role] || [pick(shirts), 0x2b3348];
  const p = civilian(x, z, { group: c, job, staff: job.role !== 'visitor', station: Math.max(0, job.route ? job.route.findIndex(r => r[0] === x && r[1] === z) : 0), wait: rand(1, 3), stuck: 0, speed: job.speed || 1.4, hp: job.role === 'guard' ? 110 : 60, temper: job.role === 'guard' ? 1 : Math.random() * .8, coward: job.role !== 'guard' && job.role !== 'visitor', shirt: job.role === 'visitor' ? pick(shirts) : u[0], pants: job.role === 'visitor' ? pick([0x2b3348, 0x5a4a3a, 0x1f2024, 0x7a8aa0]) : u[1], hat: job.role === 'cook' ? 0xffffff : job.role === 'guard' ? 0x10131c : undefined });
  if (job.role === 'visitor' && p.temper < .7) p.coward = true;
  if (job.role === 'guard') giveGun(p, 1);
  if (job.prop) prop(p.mesh, job.prop);
  p.yaw = job.face ?? p.yaw; p.mesh.rotation.y = p.yaw; job.who = p; c.members.push(p);
}
/* called by think(): returns where this person wants to walk */
function doJob(p, dt) {
  const j = p.job;
  if (j.role === 'ref') { const b = match.ball.position, tx = b.x + 5, tz = b.z + 3; return [tx, tz, Math.hypot(tx - p.x, tz - p.z) > 1.5 ? 4.2 : 0]; }
  const list = j.route, s = list ? list[p.station % list.length] : j.at;
  const gap = Math.hypot(s[0] - p.x, s[1] - p.z);
  if (gap > .8) {
    p.stuck += dt; if (gap < (p.best ?? 1e9) - .5) { p.best = gap; p.stuck = 0; }
    if (p.stuck > 2.5) { p.stuck = 0; p.best = null; if (list) p.station++; else if (Math.hypot(p.x - P.x, p.z - P.z) > 40) { p.x = s[0]; p.z = s[1]; } }
    return [s[0], s[1], p.speed];
  }
  p.best = null; p.stuck = 0;
  if (list && (p.wait -= dt) <= 0) { p.station = j.random ? Math.random() * list.length | 0 : p.station + 1; p.wait = j.random ? rand(3, 10) : (s[3] ?? rand(1.5, 4)); }
  return [p.x, p.z, 0];
}
/* poses are applied after walking animation */
function poseCrews(dt) {
  const t = performance.now() / 1000;
  for (const c of crews) for (const p of c.members) {
    if (p.dead || p.foe || p.flee > 0) { if (p.sat) { p.sat = false; p.mesh.position.y = 0; } continue; }
    const j = p.job, list = j.route, s = list ? list[p.station % list.length] : j.at, here = s && Math.hypot(s[0] - p.x, s[1] - p.z) <= .8;
    const act = here ? (list ? s[2] : j.act) : null, m = p.mesh, k = t * 6 + p.phase;
    if (j.role === 'ref') continue;
    if (here) {
      const face = list ? s[4] : j.face; const near = p.staff && Math.hypot(P.x - p.x, P.z - p.z) < 6;
      p.yaw = near ? yawTo(p.x, p.z, P.x, P.z) : face ?? p.yaw; m.rotation.y = p.yaw;
    }
    if (act === 'sit') { m.legs[0].rotation.x = m.legs[1].rotation.x = -1.5; m.arms[0].rotation.x = m.arms[1].rotation.x = -.5; m.position.y = -.28; p.sat = true; continue; }
    if (p.sat) { p.sat = false; m.position.y = 0; }
    if (act === 'work') { m.arms[0].rotation.x = -1.1 + Math.sin(k) * .35; m.arms[1].rotation.x = -1.1 - Math.sin(k) * .35; }
    if (act === 'cheer') { const up = Math.sin(k * .6) > 0; m.arms[0].rotation.x = m.arms[1].rotation.x = up ? -2.7 : -.2; m.position.y = up ? Math.abs(Math.sin(k)) * .2 : 0; }
    if (act === 'wave') m.arms[1].rotation.x = -2.5 + Math.sin(k) * .4;
    if (act === 'look') m.arms[0].rotation.x = -.9;
    if (j.prop === 'tray' || j.prop === 'crate') m.arms[0].rotation.x = m.arms[1].rotation.x = -1.2;
    if (j.prop === 'mop') { m.arms[0].rotation.x = -.9 + Math.sin(k * .6) * .3; m.arms[1].rotation.x = -.9 + Math.sin(k * .6) * .3; }
  }
}

/* ---- rosters ---- */
const F = (x, z, yaw, act) => ({ at: [x, z], face: yaw, act });
const attendants = {};
function counter(x, z, col) { solid(x - 1.6, x + 1.6, z - .45, z + .45, 1.05, cm(col), false); box(3.4, .1, 1.1, chromeM, x, 1.1, z, scene); }
const visitors = (n, route) => Array.from({ length: TOUCH ? Math.ceil(n * .7) : n }, (_, i) => ({ role: 'visitor', at: route[(i * 3) % route.length].slice(0, 2), route, random: true, speed: rand(1, 1.6) }));
{ const x0 = EDGE + 36, x1 = x0 + 170, cx = x0 + 85, cz = -130;
  const jobs = [];
  for (const k of [0, 2, 4, 6]) { const x = x0 + 16 + k * 23; counter(x, -170.2, 0x4a2c18); jobs.push(Object.assign({ role: 'clerk' }, F(x, -171.4, 0, 'work'))); }
  counter(x1 - 26, -142.6, 0xd6453d); jobs.push(Object.assign({ role: 'cook' }, F(x1 - 26, -141.3, Math.PI, 'work'))); attendants['Eat at the food court'] = jobs.at(-1);
  jobs.push(Object.assign({ role: 'clerk' }, F(x0 + 40, -119.5, Math.PI, 'wave'))); attendants['New outfit'] = jobs.at(-1);
  jobs.push(Object.assign({ role: 'clerk' }, F(cx + 24, -141.6, Math.PI, 'work'))); attendants['Buy armour and ammo'] = jobs.at(-1);
  jobs.push({ role: 'guard', at: [x0 + 14, -124], route: [[x0 + 14, -124, 'look', 3], [cx - 14, -119, 'look', 3]] });
  jobs.push({ role: 'guard', at: [cx + 3, -88], route: [[cx + 3, -88, 'look', 5, 0], [cx + 3, -106, 'look', 3, Math.PI]] });
  jobs.push({ role: 'cleaner', prop: 'mop', speed: .9, at: [x0 + 24, -140], route: [[x0 + 24, -140], [cx - 14, -142], [x1 - 60, -96], [x0 + 30, -94]] });
  const stops = [];
  for (let k = 0; k < 7; k++) stops.push([x0 + 16 + k * 23 + 2.5, -168.4, 'look', 0, Math.PI]);
  for (const d of [-28, 28]) for (const s of [-1, 1]) stops.push([cx + d, cz + s * 4, 'sit', 0, s < 0 ? Math.PI : 0]);
  for (let i = 0; i < 4; i++) stops.push([x1 - 40 + i * 9 - 1.7, -160, 'sit', 0, Math.PI / 2]);
  stops.push([cx - 10, cz, 'look', 0, Math.PI / 2], [cx + 10, cz, 'look', 0, -Math.PI / 2], [cx - 40, -91], [cx + 44, -91], [cx, -100]);
  crew({ venue: venues[0], jobs: jobs.concat(visitors(8, stops)) });
}
{ const x0 = EDGE + 36, cx = x0 + 45, z0 = 70, z1 = 130, px = x0 + 118;
  const jobs = [];
  jobs.push(Object.assign({ role: 'reception' }, F(cx, z1 - 6, Math.PI, 'work'))); attendants['Book a room and sleep until morning'] = jobs.at(-1);
  jobs.push(Object.assign({ role: 'reception' }, F(cx - 6, z1 - 6, Math.PI, 'work')));
  jobs.push(Object.assign({ role: 'doorman' }, F(cx - 6, z0 - 3, Math.PI, 'wave')));
  jobs.push({ role: 'guard', at: [cx + 11, z0 + 6], route: [[cx + 11, z0 + 6, 'look', 6, Math.PI], [cx + 24, z0 + 40, 'look', 3]] });
  jobs.push({ role: 'bellhop', prop: 'bags', speed: 1.3, at: [cx + 4, 66], route: [[cx + 4, 66, 'look', 3, Math.PI], [cx + 4, 108], [x0 + 14, 126, 'look', 3, 0], [cx + 4, 108]] });
  jobs.push({ role: 'cleaner', prop: 'mop', speed: .8, at: [cx - 24, 96], route: [[cx - 24, 96], [cx + 24, 96], [cx + 24, 104], [cx - 24, 104]] });
  for (const k of [0, 2]) { const r = [[px - 12, 80], [px - 12, 121], [px + 12, 121], [px + 12, 80]]; jobs.push({ role: 'waiter', prop: 'tray', speed: 1.3, at: r[k], route: [0, 1, 2, 3].map(i => r[(i + k) % 4]) }); }
  jobs.push(Object.assign({ role: 'lifeguard' }, F(px + 12.5, 100, -Math.PI / 2, 'look')));
  const lobby = [];
  for (const d of [-36, 36]) for (const dz of [20, 32, 44]) lobby.push([cx + d, z0 + dz - .1, 'sit', 0, Math.PI]);
  lobby.push([cx, z1 - 10.5, 'look', 0, 0], [cx - 20, z0 + 28], [cx + 20, z0 + 28], [cx, z0 + 12]);
  const pool = [];
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) pool.push([px + s * 15, 82 + i * 7, 'sit', 0, -s * Math.PI / 2]);
  crew({ venue: venues[1], jobs: jobs.concat(visitors(5, lobby), visitors(3, pool)) });
}
{ const cx = match.cx;
  const jobs = [];
  jobs.push({ role: 'ref', at: [cx + 5, 3] });
  for (const s of [-1, 1]) { jobs.push(Object.assign({ role: 'steward' }, F(cx + s * 38, -10, -s * Math.PI / 2, 'wave'))); jobs.push({ role: 'vendor', prop: 'crate', speed: 1.1, at: [cx + s * 36, -55], route: [[cx + s * 36, -55, 'look', 4, s * Math.PI / 2], [cx + s * 36, -20, 'look', 3, s * Math.PI / 2], [cx + s * 36, 30, 'look', 3, s * Math.PI / 2], [cx + s * 36, 55, 'look', 4, s * Math.PI / 2]] }); }
  jobs.push(Object.assign({ role: 'medic', prop: 'medic' }, F(cx + 36, 12, -Math.PI / 2, 'look')));
  jobs.push({ role: 'guard', at: [cx + 50, 5], route: [[cx + 58, 5, 'look', 4, Math.PI / 2], [cx + 40, 5, 'look', 4, -Math.PI / 2]] });
  jobs.push({ role: 'grounds', prop: 'mop', speed: .8, at: [cx - 33, -52], route: [[cx - 33, -52], [cx + 33, -54], [cx + 33, 54], [cx - 33, 54]] });
  attendants['Lap challenge: beat 40 seconds'] = jobs[1];
  const rail = [];
  for (const s of [-1, 1]) for (const z of [-50, -38, -26, -14, 14, 26, 38, 50]) rail.push([cx + s * 38.5, z + (s > 0 ? 2 : 0), 'cheer', 0, -s * Math.PI / 2]);
  crew({ venue: venues[2], jobs: jobs.concat(visitors(9, rail)) });
}
for (const s of spots) { const job = attendants[s.label]; if (!job) continue; const run = s.run; s.run = () => { const p = job.who; if (p && (p.dead || p.foe || p.flee > 0)) { cash(s.cost); return banner('', 'Nobody is serving right now', '#ffb347', 1.8); } run(); }; }
const inside = (v, x, z, m = 0) => x > v.x0 - m && x < v.x1 + m && z > v.z0 - m && z < v.z1 + m;
let greetT = 0;
function updateCrews(dt) {
  greetT -= dt;
  for (const c of crews) {
    const d = Math.hypot(c.venue.x - P.x, c.venue.z - P.z);
    c.cool -= dt;
    if (!c.live) { if (d < (c.near || 150) && c.cool <= 0) { c.live = true; for (const j of c.jobs) hireStaff(c, j); } continue; }
    if (d > (c.far || 200)) { empty(c); continue; }
    if (!c.members.some(p => !p.dead && peds.includes(p))) { c.live = false; c.members = []; c.cool = 60; continue; }
    if (greetT <= 0 && !P.car) for (const p of c.members) if (p.staff && !p.dead && !p.foe && p.flee <= 0 && Math.hypot(p.x - P.x, p.z - P.z) < 3.4 && p.greeted !== true) { const lines = GREET[p.job.role]; if (lines) { say(p.job.role === 'ref' ? 'Referee' : p.job.role[0].toUpperCase() + p.job.role.slice(1), pick(lines)); p.greeted = true; greetT = 5; break; } }
  }
  poseCrews(dt);
}
const _panic6 = panic;
panic = (x, z, r) => {
  _panic6(x, z, r);
  for (const c of crews) if (c.live && inside(c.venue, x, z, 6)) for (const p of c.members) if (p.job.role === 'guard' && !p.dead && Math.hypot(p.x - x, p.z - z) < 60) provoke(p);
};
const _tick6 = tick;
tick = dt => { _tick6(dt); if (state === 'play') updateCrews(dt); };
