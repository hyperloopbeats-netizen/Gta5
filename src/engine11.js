/* =================================================================
   ENGINE 11: dry indoors, radio, solid people, street fights,
   a working casino, busy shops, shoppers, a bigger fleet, cyclists,
   day and night, a far skyline, and a way out of every window
   ================================================================= */

/* ---------- what counts as being inside a building ---------- */
const roofRects = [
  ...roofs.map(r => [r.x0, r.x1, r.z0, r.z1, r.h]),
  ...units.filter(u => u.kind !== 'station').map(u => [u.cx - u.W / 2, u.cx + u.W / 2, Math.min(u.f, u.f + u.s * u.D), Math.max(u.f, u.f + u.s * u.D), 10]),
  [HM.x0, HM.g1, HM.z0, HM.z1, 9],
];
const roofAt = (x, z) => roofRects.some(r => x > r[0] && x < r[1] && z > r[2] && z < r[3]);
function underRoof() { return roofAt(P.x, P.z) && !(P.car && P.car.def.air) && (P.y || 0) < 9; }
/* drops are thrown away wherever they would fall inside a building, also when you look in from the street */
const rainRects = Array.from({ length: 16 }, () => new T.Vector4(0, 0, 0, 0)), rainTops = new Float32Array(16);
rainMesh.material.onBeforeCompile = sh => {
  sh.uniforms.uRoof = { value: rainRects }; sh.uniforms.uTop = { value: rainTops };
  sh.vertexShader = 'uniform vec4 uRoof[16];uniform float uTop[16];\n' + sh.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\n{ vec4 w = modelMatrix * vec4(transformed, 1.); for (int i = 0; i < 16; i++) if (w.x > uRoof[i].x - .6 && w.x < uRoof[i].y + .6 && w.z > uRoof[i].z - .6 && w.z < uRoof[i].w + .6 && w.y < uTop[i] + 1.) gl_Position = vec4(3., 3., 3., 1.); }');
};
rainMesh.material.needsUpdate = true;
daemon('roofs', .5, () => {
  const near = roofRects.map(r => [Math.hypot(Math.max(r[0] - P.x, 0, P.x - r[1]), Math.max(r[2] - P.z, 0, P.z - r[3])), r]).sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < 16; i++) { const r = near[i] && near[i][0] < 60 ? near[i][1] : null; if (r) { rainRects[i].set(r[0], r[1], r[2], r[3]); rainTops[i] = r[4]; } else { rainRects[i].set(0, 0, 0, 0); rainTops[i] = -99; } }
});

/* ---------- my radio: your own playlist, in shops and vehicles, with a radio sound ---------- */
MOODS.unshift(['radio', 'My radio: shops and vehicles']);
music.lists.radio ||= [];
SYNTH.radio = Object.assign({}, SYNTH.drive, { name: 'Calder FM' });
if (save.radioFx === undefined) save.radioFx = true;
const inShop = () => underRoof() && !inHouse() && !inGarage(P);
const _moodNow11 = moodNow;
moodNow = () => {
  const m = _moodNow11();
  if (!music.lists.radio.length) return m;
  if (P.ride || (P.car && !P.car.def.air) || (!P.car && inShop())) return m === 'chase' && music.lists.chase.length ? m : 'radio';
  return m;
};
function buildRadio() {
  if (!music.ac || music.bus || !music.decks) return;
  const ac = music.ac, bus = music.bus = ac.createGain(), dry = music.dry = ac.createGain(), wet = music.wet = ac.createGain();
  const filt = (type, f, q = .7, g = 0) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = g; return n; };
  const hp = filt('highpass', 240), peak = filt('peaking', 1800, .9, 5), lp = music.lp = filt('lowpass', 4800), comp = ac.createDynamicsCompressor();
  comp.threshold.value = -24; comp.ratio.value = 5; wet.gain.value = 0;
  bus.connect(dry).connect(music.master); bus.connect(hp).connect(peak).connect(lp).connect(comp).connect(wet).connect(music.master);
  const buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (Math.random() < .002 ? 1 : .12);
  const hiss = ac.createBufferSource(); hiss.buffer = buf; hiss.loop = true; music.hiss = ac.createGain(); music.hiss.gain.value = 0; hiss.connect(filt('bandpass', 3200, .5)).connect(music.hiss).connect(music.master); hiss.start();
  for (const d of music.decks) if (!d.raw) { d.g.disconnect(); d.g.connect(bus); }
  music.synthG.disconnect(); music.synthG.connect(bus);
}
daemon('radio', .25, () => {
  buildRadio(); if (!music.bus) return;
  const car = !!P.ride || !!P.car, on = save.radioFx !== false && (car || inShop()), t = music.ac.currentTime;
  music.wet.gain.setTargetAtTime(on ? 1.25 : 0, t, .25); music.dry.gain.setTargetAtTime(on ? 0 : 1, t, .25);
  music.lp.frequency.setTargetAtTime(car ? 4800 : 3600, t, .2);
  music.hiss.gain.setTargetAtTime(on && music.on && soundOn && state === 'play' ? .012 : 0, t, .3);
});
{ const foot = panel.querySelector('.foot'), b = document.createElement('button'); b.id = 'mp3fx';
  const label = () => b.textContent = 'Radio sound: ' + (save.radioFx !== false ? 'on' : 'off');
  b.onclick = () => { save.radioFx = save.radioFx === false; persist(); label(); }; label(); foot.insertBefore(b, $('mp3close'));
  panel.querySelector('p').textContent = 'Add your own songs. "My radio" plays in shops and vehicles with a radio sound. Other rows play for their activity; empty rows use the built-in station.';
  drawMusic(); }

/* ---------- one close button for every window ---------- */
const xb = document.createElement('button'); xb.id = 'xclose'; xb.innerHTML = '&#10005;'; xb.setAttribute('aria-label', 'Close and go back to the game'); xb.hidden = true; document.body.appendChild(xb);
function openWindow() {
  if (!panel.hidden) return 'music';
  if (!hp9.hidden) return 'home';
  if (!$('casino').hidden) return 'casino';
  if (!$('koq').hidden) return null;
  if (mapOpen) return 'map';
  for (const id of ['pause', 'phone', 'shop', 'crew', 'lab']) if ($(id).classList.contains('on')) return id;
  return wbar.classList.contains('on') ? 'guns' : null;
}
function closeWindow() {
  const w = openWindow();
  if (w === 'music') closeMusic();
  else if (w === 'home') closeHome();
  else if (w === 'casino') closeCasino();
  else if (w === 'map') { mapOpen = false; $('bigmap').style.display = 'none'; }
  else if (w === 'pause') setPause(false);
  else if (w === 'guns') wbar.classList.remove('on');
  else if (w === 'lab' && labFrom === 'title') { show('title'); }
  else if (w) { state = 'play'; show(null); Audio_.pause(false); lock(); }
  xb.hidden = !openWindow() || openWindow() === 'pause';
}
xb.onclick = closeWindow;
setInterval(() => { const w = openWindow(); xb.hidden = !w || w === 'pause'; document.body.classList.toggle('win', !!w || !$('koq').hidden); }, 120);
addEventListener('keydown', e => { if (e.code === 'Escape' && ['music', 'home', 'casino'].includes(openWindow())) { e.stopImmediatePropagation(); closeWindow(); } }, true);

/* ---------- nobody walks through anybody, or anything ---------- */
const solidProp = (x, z, rx, rz, h = 1.2) => addCollider(x - rx, x + rx, z - rz, z + rz, h);
for (const t of trees10) { solidProp(t.x, t.z, .32 * (t.s || 1), .32 * (t.s || 1), 3); t.col = colliders[colliders.length - 1]; }
for (const t of palms10) solidProp(t.x, t.z, .3, .3, 6);
for (const t of benches) { const turned = Math.abs(Math.sin(t.r || 0)) > .7; solidProp(t.x, t.z, turned ? .35 : 1.2, turned ? 1.2 : .35, 1); }
for (const t of planters) { const turned = Math.abs(Math.sin(t.r || 0)) > .7; solidProp(t.x, t.z, turned ? .4 : 1, turned ? 1 : .4, .9); }
for (const t of bins10) solidProp(t.x, t.z, .36, .36);
for (const t of hydrants) solidProp(t.x, t.z, .26, .26, .9);
for (const t of brollies) solidProp(t.x, t.z, .12, .12, 2.4);
for (const t of flags) solidProp(t.x, t.z, .12, .12, 5);
for (const [x, z] of lamps) solidProp(x, z, .18, .18, 5);
/* the hotel sofas and the mall food court */
for (const dx of [-36, 36]) for (const dz of [20, 32, 44]) solidProp(EDGE + 81 + dx, 70 + dz + .2, 2.5, 1.2, 1.2);
for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) solidProp(EDGE + 36 + 170 - 40 + i * 9, -130 - 30 + j * 9, 1.1, 1.1, 1.1);
/* your own furniture */
const pieceBox = q => {
  if (!q.box || q.px !== q.p.x || q.pz !== q.p.z || q.py !== q.p.y || q.r !== q.p.r) {
    q.g.updateMatrixWorld(true);
    if (q.p.id === 'xmastree') {
      q.box = new T.Box3(
        new T.Vector3(q.p.x - .58, q.p.y, q.p.z - .58),
        new T.Vector3(q.p.x + .58, q.p.y + 3.6, q.p.z + .58)
      );
    } else {
      q.box = new T.Box3().setFromObject(q.g);
    }
    q.px = q.p.x; q.pz = q.p.z; q.py = q.p.y; q.r = q.p.r;
  }
  return q.box;
};
function pushOffFurniture(o) {
  for (const q of placedG) {
    if (q.p.id === 'rug' || q.p.id === 'art' || q.p.id === 'picture' || q.p.id === 'curtain' || q.p.id === 'toolboard' || Math.abs(q.p.y - (o.y || 0)) > 1.5) continue;
    if (typeof carry !== 'undefined' && q === carry) continue;
    const b = pieceBox(q), r = .32;
    if (o.x <= b.min.x - r || o.x >= b.max.x + r || o.z <= b.min.z - r || o.z >= b.max.z + r) continue;
    const d = [o.x - (b.min.x - r), b.max.x + r - o.x, o.z - (b.min.z - r), b.max.z + r - o.z], m = d.indexOf(Math.min(...d));
    if (m === 0) o.x -= d[0]; else if (m === 1) o.x += d[1]; else if (m === 2) o.z -= d[2]; else o.z += d[3];
  }
}
const roadFolk = [], cell = new Map(), bodies = [];
const onRoad = (x, z) => (Math.abs(x) < EDGE && Math.abs(z) < EDGE && (Math.abs((((x + HALF) % CELL) + CELL * 1.5) % CELL - CELL / 2) < 8 || Math.abs((((z + HALF) % CELL) + CELL * 1.5) % CELL - CELL / 2) < 8)) || (Math.abs(x) > HALF && lanes.some(l => !l.city && Math.abs((l.axis === 'x' ? z : x) - l.fixed) < 3.5 && (l.axis === 'x' ? x : z) > l.a && (l.axis === 'x' ? x : z) < l.b));
function separate(dt) {
  cell.clear(); bodies.length = 0; roadFolk.length = 0;
  const add = (o, w, kind) => { bodies.push({ o, w, kind }); };
  if (!P.car && !P.ride && !P.slide && !swim.on) add(P, KO ? 0 : .35, 'me');
  for (const p of peds) if (!p.dead && !p.sat && Math.abs(p.x - P.x) < 80 && Math.abs(p.z - P.z) < 80) add(p, p.job && Math.hypot((p.job.at?.[0] ?? 1e9) - p.x, (p.job.at?.[1] ?? 0) - p.z) < 1 ? 0 : 1, 'ped');
  for (const q of crowd) if (Math.abs(q.x - P.x) < 75 && Math.abs(q.z - P.z) < 75) add(q, q.still ? 0 : q.dance ? .3 : 1, 'crowd');
  for (const a of bodies) {
    const o = a.o, ci = Math.floor(o.x / 1.2), cj = Math.floor(o.z / 1.2);
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (const b of cell.get(i * 8192 + j) || []) {
      const p = b.o; if (Math.abs((o.y || 0) - (p.y || 0)) > 1.5) continue;
      let dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz);
      if (d >= .72) continue;
      if (d < .001) { dx = .01; dz = .01; d = .014; }
      const total = a.w + b.w; if (!total) continue;
      const push = (.72 - d) / d / total;
      o.x += dx * push * a.w; o.z += dz * push * a.w; p.x -= dx * push * b.w; p.z -= dz * push * b.w;
      a.moved = b.moved = true;
    }
    const k = ci * 8192 + cj; (cell.get(k) || cell.set(k, []).get(k)).push(a);
  }
  const rolling = cars.filter(c => !c.dead && Math.abs(c.x - P.x) < 80 && Math.abs(c.z - P.z) < 80);
  for (const a of bodies) {
    const o = a.o;
    if (a.kind === 'crowd') {
      /* walls, then give up on a corner that cannot be reached */
      if (!o.still) collide(o, .3);
      if (o.path && (o.check = (o.check || 0) + dt) > 3) { if (Math.hypot(o.x - (o.ox0 ?? 1e9), o.z - (o.oz0 ?? 0)) < 1.2) o.leg = (o.leg + 1) % o.path.length; o.ox0 = o.x; o.oz0 = o.z; o.check = 0; }
      for (const c of rolling) {
        if (Math.abs(c.x - o.x) > 6 || Math.abs(c.z - o.z) > 6 || Math.abs(c.y || 0) > 2) continue;
        const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), lz = (o.x - c.x) * fx + (o.z - c.z) * fz, lx = (o.x - c.x) * fz - (o.z - c.z) * fx, W = c.def.w / 2 + .35, L = c.def.l / 2 + .35;
        if (Math.abs(lx) >= W || Math.abs(lz) >= L) continue;
        const sp = Math.hypot(c.vx, c.vz);
        if (sp > 8) { const p = wake(o); if (p) killPed(p, c === P.car); }
        else { const push = (W - Math.abs(lx)) * (Math.sign(lx) || 1); o.x += fz * push; o.z -= fx * push; }
      }
    } else if (a.moved) collide(o, a.kind === 'me' ? .45 : .4);
    if (a.kind !== 'me' && onRoad(o.x, o.z)) roadFolk.push(o);
  }
  if (!P.car && !P.slide) pushOffFurniture(P);
  for (const a of bodies) if (a.moved && a.o.mesh && a.kind !== 'crowd') { a.o.mesh.position.x = a.o.x; a.o.mesh.position.z = a.o.z; }
}
/* traffic waits for people instead of driving into them */
const _trafficDrive11 = trafficDrive;
trafficDrive = (c, dt) => {
  if (c.ai.rage > 0) return rageDrive(c, dt);
  _trafficDrive11(c, dt);
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
  for (const o of roadFolk) { const f = (o.x - c.x) * fx + (o.z - c.z) * fz; if (f > 0 && f < 9 && Math.abs((o.x - c.x) * fz - (o.z - c.z) * fx) < c.def.w / 2 + .6) { const k = f < 5 ? .7 : .9; c.vx *= k; c.vz *= k; break; } }
};

/* ---------- people in the crowd become real the moment trouble starts ---------- */
const woken = [];
function wake(q) {
  const i = crowd.indexOf(q); if (i < 0) return null;
  crowd.splice(i, 1);
  const bi = clamp(Math.floor((q.x + HALF) / CELL), 0, N - 1);
  const bj = clamp(Math.floor((q.z + HALF) / CELL), 0, N - 1);
  const p = civilian(q.x, q.z, { shirt: q.shirt.getHex(), pants: q.pants.getHex(), temper: Math.random(), from: q, walker: true, bi, bj, k: Math.random() * 4 | 0, speed: Math.max(q.v || rand(1.2, 2.0), 1.0) });
  p.yaw = q.yaw; p.mesh.rotation.y = q.yaw; woken.push(p); return p;
}
daemon('rest', 2, () => {
  for (let i = woken.length - 1; i >= 0; i--) {
    const p = woken[i], gone = !peds.includes(p), far = Math.hypot(p.x - P.x, p.z - P.z) > 70;
    if (!gone && !(far && !p.foe)) continue;
    if (!gone) removePed(p);
    if (p.from) {
      if (p.from.path || !p.from.dance) p.from.still = false;
      p.from.v = Math.max(p.from.v || 1.2, 0.9);
      crowd.push(p.from);
    }
    woken.splice(i, 1);
  }
});
function wakeAround(x, z, r, max) {
  const near = crowd.filter(q => Math.abs(q.x - x) < r && Math.abs(q.z - z) < r).map(q => [Math.hypot(q.x - x, q.z - z), q]).filter(e => e[0] < r).sort((a, b) => a[0] - b[0]);
  for (const [, q] of near.slice(0, Math.max(0, max - woken.filter(p => !p.dead).length))) wake(q);
}

/* ---------- fights: they hit back, shoot back, or come for you in a car ---------- */
const fight = { heat: 0, hit: 0, grace: 0, run: 0, driverT: 0, rams: 0 };
let KO = null;
function sendDriver(p) {
  if (fight.driverT > 0 || cars.some(c => c.ai && c.ai.rage > 0) || underRoof()) return false;
  let c = cars.filter(q => q !== P.car && !q.dead && q.driver === 'ai' && q.ai && q.type !== 'police' && dist(q, P) > 10 && dist(q, P) < 45).sort((a, b) => dist(a, P) - dist(b, P))[0];
  if (!c) {
    for (let k = 0; k < 16 && !c; k++) {
      const a = rand(0, 6.3), x = P.x + Math.cos(a) * 24, z = P.z + Math.sin(a) * 24;
      if (!onRoad(x, z) || cars.some(q => Math.hypot(q.x - x, q.z - z) < 7)) continue;
      c = makeCar(pick(['sedan', 'muscle', 'suv', 'boxtruck']), x, z, Math.atan2(P.x - x, P.z - z));
    }
  }
  if (!c) return false;
  c.driver = 'ai'; c.ai = Object.assign(c.ai || { i: clamp(Math.round((c.x + HALF) / CELL), 0, N), j: clamp(Math.round((c.z + HALF) / CELL), 0, N), dir: 0, stuck: 0 }, { rage: 14, back: 0 });
  fight.driverT = 25;
  if (p) say('Driver', pick(['Right. You asked for it.', 'Get out of the road!', 'I saw what you did!']));
  return true;
}
function rageDrive(c, dt) {
  const ai = c.ai; ai.rage -= dt;
  const err = angDiff(Math.atan2(P.x - c.x, P.z - c.z), c.yaw), d = dist(c, P), f = speedOf(c);
  ai.stuck = Math.abs(f) < 1 ? ai.stuck + dt : 0;
  if (ai.stuck > 1.5) { ai.back = 1.1; ai.stuck = 0; }
  if (ai.back > 0) { ai.back -= dt; driveCar(c, dt, -.7, -clamp(err * 2, -1, 1), false); }
  else driveCar(c, dt, f < 17 ? (Math.abs(err) > 1.2 ? .45 : .9) : 0, clamp(err * 2.4, -1, 1), false);
  if (ai.rage <= 0 || state !== 'play' || d > 90) { ai.rage = 0; }
}
function ramCheck() {
  if (P.car || P.ride || KO || fight.grace > 0 || state !== 'play' || P.y > 1) return;
  for (const c of cars) {
    if (c.dead || c.driver !== 'ai') continue;
    const sp = Math.hypot(c.vx, c.vz); if (sp < 5 || dist(c, P) > 5) continue;
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), lz = (P.x - c.x) * fx + (P.z - c.z) * fz, lx = (P.x - c.x) * fz - (P.z - c.z) * fx;
    if (Math.abs(lx) > c.def.w / 2 + .45 || Math.abs(lz) > c.def.l / 2 + .5) continue;
    fight.rams++; hurt(Math.min(45, sp * 2.4)); P.x += fx * 2.2; P.z += fz * 2.2; collide(P, .45); shake = .8; Audio_.noise(.35, .6, 260);
    if (c.ai) c.ai.rage = 0;
    if (state === 'play' && P.hp > 0) knockDown('Run over');
    break;
  }
}
const _hurt11 = hurt;
hurt = n => {
  if (KO || fight.grace > 0) return;
  _hurt11(n);
  if (state !== 'play' || P.car) return;
  fight.hit += n;
  if (fight.heat > 0 && P.hp > 0 && (fight.hit >= 30 || P.hp < MAX_HP * .3)) knockDown('Knocked down');
};
function knockDown(title) {
  if (KO || state !== 'play' || P.car) return;
  KO = { t: 0 }; firing = false; fight.hit = 0; P.vy = 0; P.y = floorAt(P);
  P.hp = Math.max(P.hp, 6);
  banner(title, 'Stay down a moment', '#ff6a6a', 2.6); Audio_.noise(.3, .5, 220);
}
const koq = document.createElement('div'); koq.id = 'koq'; koq.hidden = true;
koq.innerHTML = '<div class="box"><h2>You are back on your feet</h2><p></p><div class="foot"><button id="kofight">Keep fighting</button><button id="korun">Run away</button></div></div>';
document.body.appendChild(koq);
const angry = () => peds.filter(p => !p.dead && p.foe === 'me' && !p.cop && dist(p, P) < 45);
function getUp(run) {
  koq.hidden = true; state = 'play'; KO = null; fight.grace = 2.5; P.mesh.rotation.x = 0;
  P.hp = Math.min(MAX_HP, Math.max(P.hp, run ? 140 : 220));
  if (run) {
    for (const p of peds) if (p.foe === 'me') { p.foe = null; p.mad = 0; p.aiming = false; }
    for (const c of cars) if (c.ai) c.ai.rage = 0;
    fight.heat = 0; fight.run = 9; fight.driverT = 30; move.stamina = 1; move.tired = false;
    banner('Run', 'Faster for a few seconds', '#3fe0c5', 2);
  } else { fight.heat = 20; move.stamina = 1; move.tired = false; banner('Fight', 'Second wind', '#ffb347', 1.6); }
}
$('kofight').onclick = () => getUp(false); $('korun').onclick = () => getUp(true);
const _updatePlayer11 = updatePlayer;
updatePlayer = dt => {
  if (KO) {
    firing = false; KO.t += dt;
    const up = clamp((KO.t - 2.4) / 1.4, 0, 1);
    P.mesh.visible = true; P.mesh.position.set(P.x, P.y + .25 * (1 - up), P.z); P.mesh.rotation.x = -Math.PI / 2 * (1 - up * up);
    if (KO.t > 3.9 && koq.hidden) {
      P.mesh.rotation.x = 0;
      const n = angry().length;
      koq.querySelector('p').textContent = n ? `${n} ${n > 1 ? 'people are' : 'person is'} still coming for you.` : 'Nobody is chasing you right now.';
      koq.hidden = false; state = 'phone';
    }
    return;
  }
  const x = P.x, z = P.z;
  _updatePlayer11(dt);
  if (fight.run > 0 && !P.car) { fight.run -= dt; const dx = P.x - x, dz = P.z - z; if (Math.hypot(dx, dz) < 1) { P.x += dx * .35; P.z += dz * .35; collide(P, .45); move.stamina = 1; P.mesh.position.x = P.x; P.mesh.position.z = P.z; } }
};
/* what a victim and the people who saw it do about you */
function retaliate(p, roll) {
  if (p.dead || p.cop || p.target || p.foe) return;
  p.smart = true; p.coward = false; p.walker = false;
  if (roll < .2 && sendDriver(p)) { p.flee = rand(5, 8); return; }
  p.flee = 0; p.foe = 'me'; p.mad = 24; p.cool = rand(.3, .9); p.strafe = 1;
  if (roll > .68 && !p.weapon) giveGun(p, roll > .9 ? 2 : 1);
}
const _hitPed11 = hitPed;
hitPed = (p, dmg, by) => {
  const fresh = !p.foe;
  _hitPed11(p, dmg, by);
  if (!by) return;
  fight.heat = 25;
  if (fresh && !p.dead && !p.cop) { if (p.temper > .2) retaliate(p, Math.random()); else p.flee = rand(5, 9); }
  let helpers = 0;
  for (const q of peds) {
    if (helpers >= 2) break;
    if (q === p || q.dead || q.cop || q.foe || q.target || (q.job && q.job.role !== 'guard' && q.job.role !== 'visitor') || dist(q, p) > 14) continue;
    if ((q.temper ?? (q.temper = Math.random())) > .6) { retaliate(q, Math.random()); helpers++; }
  }
};
const _attack11 = attack;
attack = () => {
  if (KO) return;
  if (!P.car) { if (P.weapon) wakeAround(P.x + Math.sin(camYaw) * 10, P.z + Math.cos(camYaw) * 10, 13, 14); else wakeAround(P.x, P.z, 3.4, 14); }
  _attack11();
};

/* ---------- casino: every table and machine, each with someone working it ---------- */
const cas = halls.find(h => h.kind === 'casino');
const CARD = () => ({ r: 1 + Math.random() * 13 | 0, s: Math.random() * 4 | 0 });
const face = c => `<i class="card${c.s === 1 || c.s === 2 ? ' red' : ''}">${['A', 2, 3, 4, 5, 6, 7, 8, 9, 10, 'J', 'Q', 'K'][c.r - 1]}<u>${['♠', '♥', '♦', '♣'][c.s]}</u></i>`;
const backCard = '<i class="card back"></i>';
const d6 = () => 1 + Math.random() * 6 | 0;
const die = n => `<i class="die">${'⚀⚁⚂⚃⚄⚅'[n - 1]}</i>`;
const cz_ = document.createElement('div'); cz_.id = 'casino'; cz_.hidden = true;
cz_.innerHTML = '<div class="box"><h2 id="cztitle"></h2><p id="czrule"></p><div id="czstage"></div><div id="czchips"></div><p id="czmsg"></p><div id="czopts"></div><div id="czstake"></div><div class="foot"><button id="czleave">Leave the table</button></div></div>';
document.body.appendChild(cz_);
let stake = 10, czBusy = false, czHand = null, czT = null;
const CZ = id => $(id);
function closeCasino() { if (czHand) { czHand = null; } czBusy = false; clearTimeout(czT); clearInterval(czT); cz_.hidden = true; state = 'play'; }
CZ('czleave').onclick = closeCasino;
const stage = html => CZ('czstage').innerHTML = html;
const msg = (t, win) => { CZ('czmsg').textContent = t; CZ('czmsg').className = win > 0 ? 'win' : win < 0 ? 'lose' : ''; };
const buttons = list => { const o = CZ('czopts'); o.textContent = ''; for (const [label, fn, off] of list) { const b = document.createElement('button'); b.textContent = label; b.disabled = !!off; b.onclick = () => { if (!czBusy) fn(); }; o.appendChild(b); } };
function drawStake(locked) {
  const s = CZ('czstake'); s.textContent = '';
  for (const v of [10, 50, 100, 500]) { const b = document.createElement('button'); b.textContent = '$' + v; b.className = v === stake ? 'on' : ''; b.disabled = !!locked; b.onclick = () => { stake = v; drawStake(); }; s.appendChild(b); }
  const bank = document.createElement('b'); bank.textContent = `You have $${save.money.toLocaleString()}`; s.appendChild(bank);
}
const bet = (n = stake) => { if (save.money < n) { msg(`You need $${n} for that bet.`, -1); return false; } cash(-n); CZ('czchips').innerHTML = '<i></i>'.repeat(Math.min(14, 2 + Math.round(n / 25))) + `<b>$${n} on the table</b>`; save.gambled = 1; drawStake(czHand !== null); return true; };
const pay = (amount, text, staked) => { if (amount > 0) cash(amount); msg(text + (amount > staked ? ` You win $${amount - staked}.` : amount === staked && amount > 0 ? ' Your bet comes back.' : ' The house wins.'), amount > staked ? 1 : amount < staked ? -1 : 0); Audio_.tone(amount > staked ? 880 : amount ? 440 : 180, .3, .18); drawStake(); };
/* a short show before the result */
function reveal(frame, done, ms = 1100) { czBusy = true; msg(''); const t0 = performance.now(); clearInterval(czT); czT = setInterval(() => { if (performance.now() - t0 < ms) return frame(); clearInterval(czT); czBusy = false; done(); }, 80); }
const bjValue = h => { let v = 0, a = 0; for (const c of h) { v += Math.min(10, c.r); if (c.r === 1) a++; } if (a && v + 10 <= 21) v += 10; return v; };
const hi = r => r === 1 ? 14 : r;
function rank5(h) {
  const v = h.map(c => hi(c.r)).sort((a, b) => a - b), flush = h.every(c => c.s === h[0].s), counts = {}; for (const x of v) counts[x] = (counts[x] || 0) + 1;
  const n = Object.values(counts).sort((a, b) => b - a), straight = n.length === 5 && (v[4] - v[0] === 4 || v.join() === '2,3,4,5,14');
  if (straight && flush) return v[0] === 10 ? ['Royal flush', 250] : ['Straight flush', 50];
  if (n[0] === 4) return ['Four of a kind', 25];
  if (n[0] === 3 && n[1] === 2) return ['Full house', 9];
  if (flush) return ['Flush', 6];
  if (straight) return ['Straight', 4];
  if (n[0] === 3) return ['Three of a kind', 3];
  if (n[0] === 2 && n[1] === 2) return ['Two pair', 2];
  if (n[0] === 2 && Object.entries(counts).some(([x, c]) => c === 2 && +x >= 11)) return ['Jacks or better', 1];
  return ['Nothing', 0];
}
function rank3(h) {
  const v = h.map(c => hi(c.r)).sort((a, b) => b - a), flush = h.every(c => c.s === h[0].s), straight = (v[0] - v[1] === 1 && v[1] - v[2] === 1) || v.join() === '14,3,2';
  const trips = v[0] === v[2], pair = v[0] === v[1] || v[1] === v[2];
  const cat = straight && flush ? 5 : trips ? 4 : straight ? 3 : flush ? 2 : pair ? 1 : 0;
  const key = pair && !trips ? [v[1], v[0] === v[1] ? v[2] : v[0], 0] : v;
  return { cat, score: cat * 1e6 + key[0] * 1e4 + key[1] * 100 + key[2], name: ['High card', 'Pair', 'Flush', 'Straight', 'Three of a kind', 'Straight flush'][cat], top: v[0] };
}
const RED = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
const GAMES = {
  slots: ['Slot machines', 'Three the same pays 12×. Three sevens pays 40×. Two the same pays your bet back.', () => {
    const sym = ['7', 'BAR', '🔔', '🍒', '🍋', '★'], reels = l => stage(`<div class="reels">${l.map(s => `<b>${s}</b>`).join('')}</div>`);
    reels(['7', '7', '7']);
    buttons([['Spin', () => { if (!bet()) return; const s = stake; reveal(() => reels([pick(sym), pick(sym), pick(sym)]), () => {
      const l = [pick(sym), pick(sym), pick(sym)]; reels(l); const same = l[0] === l[1] && l[1] === l[2], two = l[0] === l[1] || l[1] === l[2] || l[0] === l[2];
      pay(same ? s * (l[0] === '7' ? 40 : 12) : two ? s : 0, same ? 'Three of a kind!' : two ? 'A pair.' : 'No match.', s); }); }]]);
  }],
  videopoker: ['Video poker', 'Jacks or better. Tap the cards to hold, then draw.', () => {
    let hand = null; const held = new Set();
    const draw = () => { stage(`<div class="cards">${(hand || [0, 0, 0, 0, 0]).map((c, i) => `<span data-i="${i}" class="${held.has(i) ? 'held' : ''}">${c ? face(c) : backCard}</span>`).join('')}</div>`); for (const e of CZ('czstage').querySelectorAll('span')) e.onclick = () => { if (!czHand) return; const i = +e.dataset.i; held.has(i) ? held.delete(i) : held.add(i); draw(); }; };
    const start = () => buttons([['Deal', () => { if (!bet()) return; const s = stake; czHand = s; drawStake(true); held.clear(); hand = [CARD(), CARD(), CARD(), CARD(), CARD()]; draw(); msg('Hold what you like, then draw.');
      buttons([['Draw', () => { hand = hand.map((c, i) => held.has(i) ? c : CARD()); czHand = null; draw(); const [name, x] = rank5(hand); pay(x ? s * (x + 1) : 0, name + '.', s); start(); }]]); }]]);
    draw(); start();
  }],
  roulette: ['Roulette', 'Colours, odd and even pay 2×. Dozens pay 3×. Zero pays 36×.', () => {
    const wheel = n => { let w = CZ('czstage').querySelector('.rwheel'); if (!w) { stage('<div class="rwheel"><i class="pk"></i><i class="orb"></i><b></b></div>'); w = CZ('czstage').querySelector('.rwheel'); } const b = w.querySelector('b'); b.textContent = n; b.className = n === 0 ? 'zero' : RED.includes(n) ? 'red' : 'black'; w.classList.toggle('spin', czBusy); };
    wheel(0);
    const spin = (name, wins, x) => () => { if (!bet()) return; const s = stake; reveal(() => wheel(Math.random() * 37 | 0), () => { const n = Math.random() * 37 | 0; wheel(n); CZ('czstage').querySelector('.rwheel').classList.remove('spin'); pay(wins(n) ? s * x : 0, `${n} ${n === 0 ? 'green' : RED.includes(n) ? 'red' : 'black'}. You bet ${name}.`, s); }, 1500); };
    buttons([['Red', spin('red', n => RED.includes(n), 2)], ['Black', spin('black', n => n && !RED.includes(n), 2)], ['Odd', spin('odd', n => n % 2 === 1, 2)], ['Even', spin('even', n => n && n % 2 === 0, 2)], ['1 to 12', spin('1 to 12', n => n >= 1 && n <= 12, 3)], ['13 to 24', spin('13 to 24', n => n >= 13 && n <= 24, 3)], ['25 to 36', spin('25 to 36', n => n >= 25, 3)], ['Zero', spin('zero', n => n === 0, 36)]]);
  }],
  blackjack: ['Blackjack', 'Beat the dealer without passing 21. Dealer stands on 17. Blackjack pays 3 to 2.', () => {
    let me = [], them = [];
    const draw = open => stage(`<small>Dealer ${open ? bjValue(them) : ''}</small><div class="cards">${them.length ? them.map((c, i) => i && !open ? backCard : face(c)).join('') : backCard + backCard}</div><small>You ${me.length ? bjValue(me) : ''}</small><div class="cards">${me.length ? me.map(face).join('') : backCard + backCard}</div>`);
    const start = () => buttons([['Deal', () => { if (!bet()) return; let s = stake; czHand = s; drawStake(true); me = [CARD(), CARD()]; them = [CARD(), CARD()]; msg(''); draw(false);
      const end = () => { czHand = null; while (bjValue(me) <= 21 && bjValue(them) < 17) them.push(CARD()); draw(true); const a = bjValue(me), b = bjValue(them), nat = a === 21 && me.length === 2 && !(b === 21 && them.length === 2);
        pay(a > 21 ? 0 : nat ? Math.round(s * 2.5) : b > 21 || a > b ? s * 2 : a === b ? s : 0, a > 21 ? 'Bust.' : nat ? 'Blackjack!' : b > 21 ? 'Dealer busts.' : `${a} against ${b}.`, s); start(); };
      const turn = () => buttons([['Hit', () => { me.push(CARD()); draw(false); if (bjValue(me) >= 21) end(); else turn(); }], ['Stand', end], ['Double', () => { if (!bet(s)) return; s *= 2; me.push(CARD()); end(); }, me.length > 2 || save.money < s]]);
      if (bjValue(me) === 21) end(); else turn(); }]]);
    draw(false); start();
  }],
  poker: ['Three card poker', 'Ante, look at your cards, then play (matching the ante) or fold. Dealer needs queen high.', () => {
    let me = [], them = [];
    const draw = open => stage(`<small>Dealer</small><div class="cards">${them.length && open ? them.map(face).join('') : backCard.repeat(3)}</div><small>You</small><div class="cards">${me.length ? me.map(face).join('') : backCard.repeat(3)}</div>`);
    const start = () => buttons([['Ante', () => { if (!bet()) return; const s = stake; czHand = s; drawStake(true); me = [CARD(), CARD(), CARD()]; them = [CARD(), CARD(), CARD()]; draw(false); msg(`You hold: ${rank3(me).name.toLowerCase()}.`);
      buttons([['Play', () => { if (!bet(s)) return; czHand = null; draw(true); const a = rank3(me), b = rank3(them);
        if (b.cat === 0 && b.top < 12) pay(s * 3, 'Dealer does not qualify.', s * 2); else pay(a.score > b.score ? s * 4 : a.score === b.score ? s * 2 : 0, `${a.name} against ${b.name.toLowerCase()}.`, s * 2); start(); }], ['Fold', () => { czHand = null; draw(true); pay(0, 'You fold.', s); start(); }]]); }]]);
    draw(false); start();
  }],
  baccarat: ['Baccarat', 'Back the player, the banker or a tie. Closest to 9 wins. Tie pays 9×.', () => {
    const val = h => h.reduce((a, c) => a + (c.r >= 10 ? 0 : c.r), 0) % 10;
    const draw = (p, b) => stage(`<small>Player ${p.length ? val(p) : ''}</small><div class="cards">${p.length ? p.map(face).join('') : backCard + backCard}</div><small>Banker ${b.length ? val(b) : ''}</small><div class="cards">${b.length ? b.map(face).join('') : backCard + backCard}</div>`);
    draw([], []);
    const play = side => () => { if (!bet()) return; const s = stake; reveal(() => draw([CARD(), CARD()], [CARD(), CARD()]), () => {
      const p = [CARD(), CARD()], b = [CARD(), CARD()];
      if (val(p) < 8 && val(b) < 8) {
        let third = null; if (val(p) <= 5) { third = CARD(); p.push(third); }
        const t = val(b), x = third ? (third.r >= 10 ? 0 : third.r) : null;
        if (x === null ? t <= 5 : t <= 2 || (t === 3 && x !== 8) || (t === 4 && x >= 2 && x <= 7) || (t === 5 && x >= 4 && x <= 7) || (t === 6 && x >= 6 && x <= 7)) b.push(CARD());
      }
      draw(p, b); const win = val(p) > val(b) ? 'Player' : val(b) > val(p) ? 'Banker' : 'Tie';
      pay(side === win ? Math.floor(s * (win === 'Tie' ? 9 : win === 'Banker' ? 1.95 : 2)) : win === 'Tie' ? s : 0, `${win === 'Tie' ? 'A tie' : win + ' wins'}, ${val(p)} to ${val(b)}.`, s); }); };
    buttons([['Player', play('Player')], ['Banker', play('Banker')], ['Tie', play('Tie')]]);
  }],
  craps: ['Craps', 'Pass line. 7 or 11 wins at once, 2, 3 or 12 loses. Otherwise roll the point again before a 7.', () => {
    let point = 0;
    const show_ = (a, b) => stage(`<div class="dice">${die(a)}${die(b)}</div><small>${point ? 'Point is ' + point : 'Come out roll'}</small>`);
    show_(3, 4);
    const roll = () => { const s = czHand ?? stake; if (czHand === null) { if (!bet()) return; czHand = s; drawStake(true); }
      reveal(() => show_(d6(), d6()), () => { const a = d6(), b = d6(), n = a + b;
        if (!point) { if (n === 7 || n === 11) { czHand = null; pay(s * 2, `Natural ${n}.`, s); } else if (n === 2 || n === 3 || n === 12) { czHand = null; pay(0, `Craps, ${n}.`, s); } else { point = n; msg(`Point is ${n}. Roll again.`); } }
        else if (n === point) { point = 0; czHand = null; pay(s * 2, `Made the point, ${n}.`, s); } else if (n === 7) { point = 0; czHand = null; pay(0, 'Seven out.', s); } else msg(`Rolled ${n}. Point is ${point}.`);
        show_(a, b); }, 800); };
    buttons([['Roll the dice', roll]]);
  }],
  sicbo: ['Sic bo', 'Three dice. Small (4 to 10) and big (11 to 17) pay 2×. Any triple pays 30×.', () => {
    const show_ = l => stage(`<div class="dice">${l.map(die).join('')}</div>`);
    show_([1, 3, 5]);
    const play = (name, wins, x) => () => { if (!bet()) return; const s = stake; reveal(() => show_([d6(), d6(), d6()]), () => { const l = [d6(), d6(), d6()], t = l[0] + l[1] + l[2], trip = l[0] === l[1] && l[1] === l[2]; show_(l); pay(wins(t, trip) ? s * x : 0, `${trip ? 'Triple, ' : ''}${t}. You bet ${name}.`, s); }); };
    buttons([['Small', play('small', (t, tr) => !tr && t <= 10, 2)], ['Big', play('big', (t, tr) => !tr && t >= 11, 2)], ['Triple', play('triple', (t, tr) => tr, 30)]]);
  }],
  wheel: ['Big six wheel', 'Back a number. It pays that many times your bet, plus the bet.', () => {
    const slots = [...Array(24).fill(1), ...Array(15).fill(2), ...Array(7).fill(5), ...Array(4).fill(10), ...Array(2).fill(20), ...Array(2).fill(40)];
    const show_ = n => stage(`<div class="ball gold">${n}</div>`);
    show_(1);
    buttons([1, 2, 5, 10, 20, 40].map(k => [`${k} to 1`, () => { if (!bet()) return; const s = stake; reveal(() => show_(pick(slots)), () => { const n = pick(slots); show_(n); pay(n === k ? s * (k + 1) : 0, `The wheel stops on ${n}.`, s); }, 1600); }]));
  }],
  keno: ['Keno', 'Pick up to five numbers. Ten are drawn. Matching 2, 3, 4 or 5 pays 1×, 4×, 20× or 100×.', () => {
    const mine = new Set(); let out = [];
    const draw = () => { stage(`<div class="keno">${Array.from({ length: 40 }, (_, i) => `<button data-n="${i + 1}" class="${mine.has(i + 1) ? 'mine' : ''}${out.includes(i + 1) ? ' out' : ''}">${i + 1}</button>`).join('')}</div>`); for (const b of CZ('czstage').querySelectorAll('button')) b.onclick = () => { if (czBusy) return; const n = +b.dataset.n; out = []; if (mine.has(n)) mine.delete(n); else if (mine.size < 5) mine.add(n); draw(); }; };
    const sample = k => { const s = new Set(); while (s.size < k) s.add(1 + Math.random() * 40 | 0); return [...s]; };
    draw();
    buttons([['Quick pick', () => { mine.clear(); out = []; sample(5).forEach(n => mine.add(n)); draw(); }], ['Play', () => { if (!mine.size) return msg('Pick at least one number first.'); if (!bet()) return; const s = stake; reveal(() => { out = sample(10); draw(); }, () => { out = sample(10); draw(); const hit = out.filter(n => mine.has(n)).length; pay(s * [0, 0, 1, 4, 20, 100][hit], `${hit} matched.`, s); }); }]]);
  }],
};
function openCasino(id) {
  if (state !== 'play') return;
  const [name, rule, setup] = GAMES[id]; czHand = null; czBusy = false; state = 'phone'; firing = false; if (document.pointerLockElement) document.exitPointerLock();
  CZ('czchips').innerHTML = ''; CZ('cztitle').textContent = name; CZ('czrule').textContent = rule; msg(''); drawStake(); setup(); cz_.hidden = false;
}
const casinoFx = { wheels: [], dice: [], cardsMoving: [], screens: [] };
{ const u = cas, B = u.B;
  /* the old one-tap tables make way for the full games */
  for (let i = spots.length - 1; i >= 0; i--) { const s = spots[i]; if (Math.abs(s.x - u.cx) < 32 && (s.z - u.f) > 0 && (s.z - u.f) < 56 && s.cost > 0) spots.splice(i, 1); }
  const spot_ = (ux, v, id, r = 2.6) => { const [x, z] = u.at(ux, v); activity(x, z, `Play ${GAMES[id][0].toLowerCase()}`, 0, () => openCasino(id), r); };
  spot_(-19.5, 22, 'slots', 3); spot_(-24.5, 13, 'slots'); spot_(-24.5, 31, 'slots'); spot_(12, 26, 'roulette'); spot_(12, 14, 'roulette'); spot_(12, 38, 'roulette');
  spot_(-6, 17, 'blackjack'); spot_(4, 17, 'blackjack'); spot_(-6, 31, 'poker'); spot_(4, 31, 'poker');
  /* video poker along the right wall */
  for (let v = 8; v <= 40; v += 4) { B(29, v, 1.3, 1.5, 1.8, 0x14213a, 0, true); B(28.3, v, .08, 1.1, .7, lit(0x3fe0ff), 1.15); B(27.3, v, .8, .8, .7, 0x8a1c2c); }
  spot_(26.4, 14, 'videopoker'); spot_(26.4, 30, 'videopoker');
  /* craps, sic bo and baccarat across the back */
  B(-14, 46, 6.4, 3, .95, 0x3a2418, 0, true); B(-14, 46, 5.8, 2.4, .1, 0x146b3a, .95); for (const e of [-3, 3]) B(-14 + e, 46, .3, 3, .35, 0x4a2c18, 1); spot_(-14, 43, 'craps');
  B(0, 45.5, 4.2, 2.4, .95, 0x3a2418, 0, true); B(0, 45.5, 3.8, 2, .1, 0x8a1c3c, .95); spot_(0, 42.8, 'sicbo');
  B(14, 46, 6, 3, .95, 0x3a2418, 0, true); B(14, 46, 5.4, 2.4, .1, 0x146b5a, .95); spot_(14, 43, 'baccarat');
  for (let k = 0; k < 4; k++) for (const [ux, v] of [[-14, 46], [0, 45.5], [14, 46]]) { const die_ = dyn(box(.28, .28, .28, cm(0xf8f6f0), u.cx + ux - .6 + k * .4, 1.25, u.f + v + (k % 2) * .5 - .25, scene)); if (ux === 14) die_.scale.set(.3, .04, .46); else casinoFx.dice.push(die_); }
  /* big six wheel */
  { const g = dyn(new T.Group()); g.position.set(u.cx + 24, 3.4, u.f + 50);
    for (let k = 0; k < 24; k++) { const seg = new T.Mesh(new T.CircleGeometry(2.4, 3, k / 24 * Math.PI * 2, Math.PI / 12), new T.MeshBasicMaterial({ color: [0xffd23f, 0xd6453d, 0x2e7dd1, 0x2fa37b, 0xf4f1e8, 0x8e5bd0][k % 6], side: T.DoubleSide, toneMapped: false })); seg.rotation.y = Math.PI; g.add(seg); }
    scene.add(g); casinoFx.wheels.push({ g, axis: 'z', rate: .9 }); B(24, 50.4, .5, .5, 3.4, 0x4a2c18, 0, true); B(24, 49.8, .2, .2, .8, gold9, 5.5); spot_(24, 46.5, 'wheel'); }
  /* keno lounge */
  B(-26, 52, 8, .3, 3.2, 0x14151a, 1); for (let k = 0; k < 40; k++) B(-29 + (k % 10) * .66, 51.8, .42, .06, .42, lit(k % 7 ? 0x2a4a6a : 0xffd23f), 1.4 + (k / 10 | 0) * .66); for (const ux of [-29, -26, -23]) B(ux, 48.5, 1.6, .9, .7, 0x8a1c2c, 0, true); spot_(-26, 46.5, 'keno');
  /* wheels that turn on the roulette tables */
  for (const v of [14, 26, 38]) { const g = dyn(new T.Group()); g.position.set(u.cx + 15.4, 1.56, u.f + v); for (let k = 0; k < 12; k++) { const s = new T.Mesh(new T.CircleGeometry(.72, 3, k / 12 * Math.PI * 2, Math.PI / 6).rotateX(-Math.PI / 2), lit(k % 2 ? 0x17181d : 0xc22a2a)); g.add(s); } const ball = box(.14, .14, .14, lit(0xffffff), .55, .12, 0, g); g.userData.ball = ball; scene.add(g); casinoFx.wheels.push({ g, axis: 'y', rate: 2.4 }); }
  /* cards that slide out to the seats */
  for (const [ux, v] of [[-6, 22], [4, 22], [-6, 36], [4, 36], [14, 46]]) for (let k = 0; k < 3; k++) { const c = dyn(box(.32, .02, .46, cm(0xf8f6f0), u.cx + ux, 1.1, u.f + v, scene)); casinoFx.cardsMoving.push({ c, x: u.cx + ux, z: u.f + v, k }); }
  /* a dealer behind every table, and floor staff between the machines */
  const jobs = [[15.4, 16.6, 'clerk'], [15.4, 28.6, 'clerk'], [15.4, 40.6, 'clerk'], [-6, 24.2, 'clerk'], [4, 24.2, 'clerk'], [-6, 38.2, 'clerk'], [4, 38.2, 'clerk'], [-14, 48.3, 'clerk'], [0, 47.8, 'clerk'], [14, 48.3, 'clerk'], [21, 49, 'clerk'], [-26, 50, 'clerk']].map(([ux, v, role]) => ({ role, at: u.at(ux, v), face: u.face, act: 'work' }));
  const floor = [[[-24.5, 8], [-24.5, 42], 'cleaner'], [[26.4, 8], [26.4, 42], 'waiter'], [[-10, 8], [-10, 40], 'waiter'], [[9, 8], [9, 40], 'guard']].map(([a, b, role]) => ({ role, prop: role === 'waiter' ? 'tray' : role === 'cleaner' ? 'mop' : undefined, speed: 1.3, route: [[...u.at(...a), 'work', 0], [...u.at(...b), 'work', 0]] }));
  crew({ venue: { x: u.cx, z: u.z, x0: u.cx - 32, x1: u.cx + 32, z0: u.f, z1: u.f + 56 }, jobs: jobs.concat(floor), near: 60, far: 85 });
}
function updateCasinoFx(dt) {
  if (Math.hypot(P.x - cas.cx, P.z - cas.z) > 60) return;
  const t = performance.now() / 1000;
  for (const w of casinoFx.wheels) w.g.rotation[w.axis] += dt * w.rate;
  casinoFx.dice.forEach((d, i) => { const j = (t * .7 + i * .13) % 2.4; d.position.y = 1.2 + (j < .6 ? Math.abs(Math.sin(j * 10.5)) * (.6 - j) : 0); if (j < .6) { d.rotation.x += dt * 9; d.rotation.z += dt * 7; } });
  for (const q of casinoFx.cardsMoving) { const j = clamp((t * .5 + q.k * .33) % 1.6, 0, 1); q.c.position.set(q.x + (q.k - 1) * 1.5 * j, 1.12 + q.k * .01, q.z + .6 - 1.5 * j); }
}

/* ---------- shop staff at work: goods on the counter, stock carried out ---------- */
const goods = [];
const shops = units.filter(u => KIND[u.kind] && u.kind !== 'station');
for (const u of shops) {
  const at = (ux, v) => [u.cx + ux, u.f + u.s * v];
  goods.push({ u, a: at(-2.4, u.D - 3.4), b: at(2.4, u.D - 3.4), y: 1.33 });
  const c = crews.find(c => c.venue && c.venue.x === u.cx && c.venue.z === u.z);
  if (c) c.jobs.push({ role: 'clerk', prop: 'crate', speed: 1.2, route: [[...at(u.W / 2 - 2, u.D - 2), 'work', 0, 2.5], [...at(u.W / 2 - 2.4, 5), 'work', 0, 2], [...at(2.4, u.D - 6), 'look', 0, 1.5]] });
}
for (const u of halls.filter(h => h.kind === 'outlet')) goods.push({ u, a: [u.cx - 2, u.f + u.s * (u.D - 1.6)], b: [u.cx + 2, u.f + u.s * (u.D - 1.6)], y: 1.22 });
for (const u of halls.filter(h => h.kind === 'outlet')) crew({ venue: { x: u.cx, z: u.z, x0: u.cx - u.W / 2, x1: u.cx + u.W / 2, z0: Math.min(u.f, u.f + u.s * u.D), z1: Math.max(u.f, u.f + u.s * u.D) }, jobs: [{ role: 'sales', at: [u.cx, u.f + u.s * (u.D - .8)], face: u.face, act: 'work' }, { role: 'clerk', prop: 'bags', speed: 1.1, route: [[u.cx - 5, u.f + u.s * (u.D - 3), 'work', 0, 2], [u.cx - 4, u.f + u.s * 3.5, 'work', 0, 2], [u.cx + 4, u.f + u.s * 3.5, 'work', 0, 2]] }], near: 40, far: 60 });
const ITEMS = 6, goodsM = new T.InstancedMesh(new T.BoxGeometry(.34, .26, .34), mat(0xffffff, { roughness: .6 }), 40 * ITEMS); goodsM.frustumCulled = false; scene.add(goodsM);
const gO = new T.Object3D(), gC = new T.Color();
function updateGoods() {
  const t = performance.now() / 1000; let n = 0;
  for (const g of goods) {
    if (Math.hypot(g.u.cx - P.x, g.u.z - P.z) > 45 || n > 39 * ITEMS) continue;
    for (let k = 0; k < ITEMS; k++) { const j = (t * .16 + k / ITEMS) % 1, hop = j > .84 ? (j - .84) * 3 : 0; gO.position.set(lerp(g.a[0], g.b[0], j), g.y + hop, lerp(g.a[1], g.b[1], j)); gO.rotation.set(0, hop * 4, 0); gO.updateMatrix(); goodsM.setMatrixAt(n, gO.matrix); goodsM.setColorAt(n, gC.setHex([0xd6453d, 0xf2c14e, 0x3fa06a, 0x2e7dd1, 0xf4f1e8, 0xc2622a][k])); n++; }
  }
  goodsM.count = n; goodsM.instanceMatrix.needsUpdate = true; if (goodsM.instanceColor) goodsM.instanceColor.needsUpdate = true;
}

/* ---------- people walk in off the street, look around, and leave ---------- */
const shoppers = [];
function shopper(path, k) {
  const leg = k % path.length, a = path[leg];
  shoppers.push(member({ x: a[0] + rand(-.4, .4), z: a[1] + rand(-.4, .4), path, leg: (leg + 1) % path.length, v: rand(.9, 1.4) }));
}
for (let k = 0; k < 14; k++) { const e = k % 2 ? 1.5 : -1.5, at = (ux, v) => cas.at(ux, v); shopper([at(e * 2, -10), at(e, -1), at(e, 8), at((k % 4) * 5 - 9, 11 + (k % 3) * 9), at((k % 3) * 7 - 7, 29), at(-e, 8), at(-e, -1), at(-e * 2, -10)], k); }
{ const x0 = EDGE + 36, mx = x0 + 85;                                  /* the mall */
  for (let k = 0; k < 24; k++) { const door = mx + [-23, 0, 23][k % 3], side = k % 2 ? 1 : -1; shopper([[door, -66], [door, -79], [door, -96], [door + side * 30, -112 - (k % 3) * 4], [door + side * 14, -146], [door, -100], [door, -79]], k); }
  const hx = EDGE + 81;                                                 /* the hotel lobby */
  for (let k = 0; k < 10; k++) { const e = k % 2 ? 4 : -4; shopper([[hx + e, 58], [hx + e, 73], [hx + e * 2, 92], [hx + e * 5, 104], [hx + e, 116], [hx - e, 90], [hx - e, 73], [hx - e, 58]], k); } }
daemon('guests', .3, () => {
  for (const h of halls) if (h.doors) h.guest = 0;
  for (const h of halls) { if (!h.doors || Math.abs(h.cx - P.x) > 90 || Math.abs(h.f - P.z) > 90) continue; for (const q of shoppers) if (Math.abs(q.x - h.cx) < 5 && Math.abs(q.z - h.f) < 3.5) { h.guest = 1; break; } }
});
/* and they use the new roads too */
for (const z of CONNECT_E) for (let k = 0; k < 5; k++) { const e = (k % 2 ? 7.2 : -7.2) + rand(-.6, .6), path = [[HALF + 14, z + e], [EW0 - 12, z + e]]; member({ x: lerp(HALF + 14, EW0 - 12, (k + rand(0, 1)) / 5), z: z + e, path, leg: k % 2, v: rand(.85, 1.65) }); }
for (const z of CONNECT_W) for (let k = 0; k < 5; k++) { const e = (k % 2 ? 7.2 : -7.2) + rand(-.6, .6), path = [[-(EDGE + 240), z + e], [-HALF - 14, z + e]]; member({ x: lerp(-(EDGE + 240), -HALF - 14, (k + rand(0, 1)) / 5), z: z + e, path, leg: k % 2, v: rand(.85, 1.65) }); }
/* paving from the road to each front door */
const walk = (x, z0, z1) => flat(5, Math.abs(z1 - z0), pave, x, .058, (z0 + z1) / 2);
walk(cas.cx, -50.5, cas.f - .4); for (const dx of [-23, 0, 23]) walk(EDGE + 121 + dx, -61.5, -75); walk(EDGE + 81, 37.5, 62);
for (const [x0, z0] of [[EDGE + 40, 208], [EDGE + 40, -224]]) flat(EDGE + 40 - HALF - 8 + 8, 4, pave, (HALF + 8 + x0 + 8) / 2, .052, z0 - 4);

/* ---------- three more cars, three trucks, three buses, and bicycles ---------- */
const NEW = {
  coupe:    { name: 'Lynx coupe', w: 2.05, l: 4.2, h: .62, cab: [1.75, .52, 1.9, -.45], max: 41, acc: 19, grip: 9, hp: 85 },
  suv:      { name: 'Highland SUV', w: 2.3, l: 4.8, h: .95, cab: [2.15, .8, 2.9, -.55], max: 32, acc: 13, grip: 7, hp: 140 },
  wagon:    { name: 'Tidewater wagon', w: 2.1, l: 4.9, h: .72, cab: [1.95, .65, 3.2, -.65], max: 31, acc: 12, grip: 7, hp: 105 },
  boxtruck: { name: 'Haulmark box truck', w: 2.5, l: 6.6, h: .9, cab: [2.35, 1, 1.6, 2.1], max: 27, acc: 9, grip: 6, hp: 230 },
  tanker:   { name: 'Meridian tanker', w: 2.5, l: 7.4, h: .7, cab: [2.35, 1.1, 1.6, 2.5], max: 25, acc: 8, grip: 6, hp: 260 },
  tipper:   { name: 'Ironside tipper', w: 2.55, l: 6.2, h: .95, cab: [2.35, 1, 1.6, 1.9], max: 25, acc: 9, grip: 6, hp: 270 },
  citybus:  { name: 'Calder city bus', w: 2.6, l: 9.4, h: 1.15, cab: [2.5, 1.2, 8.9, 0], max: 24, acc: 8, grip: 6, hp: 300 },
  coach:    { name: 'Coastline coach', w: 2.6, l: 10.2, h: 1.35, cab: [2.5, 1.05, 9.6, 0], max: 29, acc: 9, grip: 6, hp: 300 },
  shuttle:  { name: 'Harbour shuttle', w: 2.3, l: 6.2, h: .95, cab: [2.2, 1.1, 5.4, -.1], max: 29, acc: 12, grip: 7, hp: 180 },
};
Object.assign(TYPES, NEW);
TYPES.bicycle = { name: 'Pedal bicycle', w: .7, l: 1.8, h: .5, cab: [.4, .1, .4, 0], max: 11, acc: 7, grip: 9, hp: 40, bike: true };
const BUSC = { citybus: 0x1f9fb0, coach: 0x7a2c8a, shuttle: 0xf2a134 };
EXTRA_TYPES.push('coupe', 'suv', 'wagon', 'coupe', 'suv', 'wagon', 'citybus', 'boxtruck', 'tanker', 'tipper', 'shuttle');
const _makeCar11 = makeCar;
makeCar = (type, x, z, yaw, color) => {
  const c = _makeCar11(type, x, z, yaw, color ?? BUSC[type]), g = c.mesh, d = c.def, L = d.l / 2, top = .42 + d.h;
  if (type === 'suv') { for (const s of [-.8, .8]) box(.08, .1, 2.6, chromeM, s, top + d.cab[1] + .18, -.55, g); box(.5, .5, .2, tyreM, 0, 1.2, -L - .1, g); }
  if (type === 'wagon') for (const s of [-.75, .75]) box(.07, .08, 2.8, chromeM, s, top + d.cab[1] + .16, -.65, g);
  if (BIG[type] === 1) { for (let k = -L + 1.1; k < L - .8; k += 1.5) for (const s of [-1, 1]) box(.08, d.cab[1], .14, c.body, s * (d.cab[0] / 2 + .02), top + d.cab[1] / 2, k, g); box(d.cab[0] + .1, .22, d.cab[2] + .1, c.body, 0, top + d.cab[1] + .1, 0, g); for (const s of [-1, 1]) box(.04, .14, d.l * .92, white10, s * (d.w / 2 + .03), top - .25, 0, g); box(1.6, .3, .06, lit(0xffd23f), 0, top + d.cab[1] - .1, L - .2, g); }
  if (type === 'boxtruck') box(2.55, 2.1, 4.2, white10, 0, top + 1.05, -1.05, g);
  if (type === 'tanker') { const t = new T.Mesh(new T.CylinderGeometry(1.15, 1.15, 4.9, 16).rotateX(Math.PI / 2), chromeM); t.position.set(0, top + 1.1, -1); t.castShadow = true; g.add(t); for (const k of [-2.6, -1, .6]) box(2.34, 2.34, .1, cm(0xd6453d), 0, top + 1.1, k, g); }
  if (type === 'tipper') { const m = cm(0xf2a134); box(2.6, .2, 3.9, m, 0, top + .1, -1, g); for (const s of [-1.22, 1.22]) box(.16, 1, 3.9, m, s, top + .7, -1, g); for (const k of [-2.9, .9]) box(2.6, 1, .16, m, 0, top + .7, k, g); box(2.2, .5, 3.4, cm(0x6b5a44), 0, top + .45, -1, g); }
  return c;
};
const _updateCars11 = updateCars;
updateCars = dt => { _updateCars11(dt); const c = P.car; if (c && c.type === 'bicycle') { const k = Math.sin(performance.now() / 130) * Math.min(1, Math.abs(speedOf(c)) / 3) * .5; P.mesh.legs[0].rotation.x = -.8 + k; P.mesh.legs[1].rotation.x = -.8 - k; } };
/* the motor depot: one of each, keys in */
const DEPOT = { x: EDGE + 160, z: -6 };
flat(96, 30, cm(0x3a3f4a), DEPOT.x + 40, .048, DEPOT.z); sign('MOTOR DEPOT', '#ffd23f', DEPOT.x + 40, 4.4, DEPOT.z + 15, Math.PI, 14);
Object.keys(NEW).forEach((type, i) => { const c = makeCar(type, DEPOT.x + i * 10, DEPOT.z + 1, 0); c.keep = true; c.driver = null; });
for (let i = 0; i < 5; i++) { const c = makeCar('bicycle', DEPOT.x - 8, DEPOT.z - 8 + i * 3, Math.PI / 2, pick([0xd6453d, 0x2e7dd1, 0x2fa37b, 0xf2c14e])); c.keep = true; c.driver = null; }
for (let i = 0; i < 4; i++) { const c = makeCar('bicycle', -30 + i * 2.4, -12.5, 0, pick([0xd6453d, 0x2e7dd1, 0x2fa37b, 0xf2c14e])); c.keep = true; c.driver = null; }
TRAVEL.push({ id: 'depot', name: 'Motor Depot', sub: 'Cars, trucks, buses and bicycles', art: 'b_shop', x: DEPOT.x + 40, z: DEPOT.z - 12, yaw: 0 });
/* buses and trucks in the flowing traffic */
const wheels6 = (w, zs) => mergeG(zs.flatMap(z => [-w, w].map(x => new T.CylinderGeometry(.46, .46, .3, 12).rotateZ(Math.PI / 2).translate(x, .46, z))));
const boxAt = (w, h, d, y, z) => new T.BoxGeometry(w, h, d).translate(0, y, z);
const darkGlass = mat(0x13202e, { roughness: .05, metalness: .9 }), tyre11 = mat(0x111216, { roughness: .9 });
const bigKinds = [null,
  [[boxAt(2.5, 1.2, 8.6, 1.15, 0), 'tint'], [boxAt(2.42, 1, 8.2, 2.25, -.05), darkGlass], [boxAt(2.5, .22, 8.6, 2.86, 0), 'tint'], [wheels6(1.2, [-2.8, 2.7]), tyre11], [mergeG([-.8, .8].map(x => new T.BoxGeometry(.45, .18, .08).translate(x, .9, 4.33))), lit(0xfff1c8)]],
  [[mergeG([boxAt(2.4, 1.5, 1.7, 1.35, 2.5), boxAt(2.4, .3, 6.6, .75, 0)]), 'tint'], [boxAt(2.45, 2.2, 4.4, 2, -1), white10], [boxAt(2.3, .7, .1, 1.75, 3.37), darkGlass], [wheels6(1.14, [-2.4, -1.2, 2.5]), tyre11], [mergeG([-.8, .8].map(x => new T.BoxGeometry(.45, .18, .08).translate(x, .9, 3.38))), lit(0xfff1c8)]],
];
const BIGN = 90;
const bigMesh = bigKinds.map(k => k && { n: 0, parts: k.map(([geo, m]) => { const im = new T.InstancedMesh(geo, m === 'tint' ? mat(0xffffff, { roughness: .3, metalness: .4 }) : m, BIGN); im.frustumCulled = false; im.castShadow = true; im.userData.tint = m === 'tint'; if (m === 'tint') for (let i = 0; i < BIGN; i++) im.setColorAt(i, gC.setHex(0xffffff)); scene.add(im); return im; }) });
function bigFlush() { for (const k of bigMesh) if (k) { for (const im of k.parts) { im.count = k.n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; } k.n = 0; } }
/* cyclists ride the kerb side of every road */
const CYC = TOUCH ? 90 : 130;
const inst11 = (geo, m, n) => { const im = new T.InstancedMesh(geo, m, n); im.frustumCulled = false; im.castShadow = true; scene.add(im); return im; };
const cycParts = {
  wheel: inst11(new T.TorusGeometry(.4, .05, 5, 16).rotateY(Math.PI / 2), tyre11, CYC * 2),
  frame: inst11(mergeG([boxAt(.07, .07, .9, .86, 0), new T.BoxGeometry(.07, .07, .7).rotateX(.9).translate(0, .66, -.3), new T.BoxGeometry(.07, .07, .7).rotateX(-.9).translate(0, .66, .42), boxAt(.55, .06, .06, 1.1, .5), boxAt(.16, .08, .3, 1.0, -.3)]), mat(0xc2362a, { roughness: .3, metalness: .6 }), CYC),
  torso: inst11(new T.BoxGeometry(.46, .66, .3).rotateX(.45).translate(0, 1.38, -.1), mat(0xffffff, { roughness: .8 }), CYC),
  head: inst11(mergeG([boxAt(.32, .34, .32, 1.86, .1), boxAt(.38, .12, .42, 2.05, .1)]), mat(0xd8a47a, { roughness: .7 }), CYC),
  leg: inst11(new T.BoxGeometry(.17, .72, .2).translate(0, -.36, 0), mat(0x222a3a, { roughness: .8 }), CYC * 2),
};
for (let i = 0; i < CYC; i++) cycParts.torso.setColorAt(i, gC.setHex(pick([0xe85d75, 0x3fa7d6, 0xf2b134, 0x6bbf59, 0xf4f1e8, 0x9b6bd1])));
const cyclists = [];
{ const total = lanes.reduce((a, l) => a + l.b - l.a, 0); for (const l of lanes) { const n = Math.round(CYC * (l.b - l.a) / total + Math.random() * .5); for (let k = 0; k < n && cyclists.length < CYC; k++) cyclists.push({ l, s: rand(l.a, l.b), v: rand(3.5, 6), phase: rand(0, 6) }); } }
const yO = new T.Object3D(), yL = new T.Object3D(); yL.rotation.order = 'YXZ';
function updateCyclists(dt) {
  let n = 0;
  for (const q of cyclists) {
    const l = q.l, side = l.axis === 'x' ? l.dir : -l.dir, off = l.fixed + side * 2.1;
    const x = l.axis === 'x' ? q.s : off, z = l.axis === 'x' ? off : q.s, yaw = l.axis === 'x' ? l.dir * Math.PI / 2 : l.dir > 0 ? 0 : Math.PI;
    let v = q.v; if (Math.abs(x - P.x) < 6 && Math.abs(z - P.z) < 6) { const f = (P.x - x) * Math.sin(yaw) + (P.z - z) * Math.cos(yaw); if (f > 0 && f < 4) v = 0; }
    if (!P.car && !P.ride && !KO && !P.slide && (P.y || 0) < 1) { const dx = P.x - x, dz = P.z - z, d = Math.hypot(dx, dz); if (d < .8 && d > .001) { P.x += dx / d * (.8 - d); P.z += dz / d * (.8 - d); collide(P, .45); P.mesh.position.x = P.x; P.mesh.position.z = P.z; } }
    q.s += l.dir * v * dt; q.phase += v * dt * 2; if (q.s > l.b) q.s -= l.b - l.a; else if (q.s < l.a) q.s += l.b - l.a;
    if (Math.abs(x - P.x) > 110 || Math.abs(z - P.z) > 110) continue;
    const s = Math.sin(yaw), c = Math.cos(yaw);
    yO.rotation.set(0, yaw, 0); yO.position.set(x, 0, z); yO.updateMatrix(); for (const k of ['frame', 'torso', 'head']) cycParts[k].setMatrixAt(n, yO.matrix);
    [-.62, .62].forEach((dz, i) => { yO.position.set(x + s * dz, .44, z + c * dz); yO.updateMatrix(); cycParts.wheel.setMatrixAt(n * 2 + i, yO.matrix); });
    [-.14, .14].forEach((dx, i) => { yL.position.set(x + c * dx - s * .25, 1.05, z - s * dx - c * .25); yL.rotation.set(-.75 + Math.sin(q.phase + i * Math.PI) * .45, yaw, 0); yL.updateMatrix(); cycParts.leg.setMatrixAt(n * 2 + i, yL.matrix); });
    n++;
  }
  for (const [k, im] of Object.entries(cycParts)) { im.count = k === 'wheel' || k === 'leg' ? n * 2 : n; im.instanceMatrix.needsUpdate = true; }
}

/* ---------- day, night, shade and a skyline on the horizon ---------- */
const TIMES = [['auto', 'Auto'], ['day', 'Day', 720], ['sunset', 'Sunset', 1075], ['night', 'Night', 1350]];
if (save.time === undefined) save.time = 'auto';
const timeNow = () => TIMES.find(t => t[0] === save.time) || TIMES[0];
menuBtn(() => 'Time: ' + timeNow()[1], () => { save.time = TIMES[(TIMES.findIndex(t => t[0] === save.time) + 1) % TIMES.length][0]; const t = timeNow(); if (t[2]) clock = t[2]; updateSky(); });
if (save.quality === undefined) save.quality = 'auto';
menuBtn(() => 'Quality: ' + { auto: 'Auto', high: 'High', smooth: 'Smooth' }[save.quality || 'auto'], () => { save.quality = { auto: 'high', high: 'smooth', smooth: 'auto' }[save.quality || 'auto']; setQuality(save.quality === 'smooth' ? 0 : 1); });
/* later toggles join the Settings tab of the pause screen */
for (const b of [...$('pause').querySelectorAll(':scope > .row button')]) parked.appendChild(b);
for (const im of crowdParts) { im.castShadow = true; im.receiveShadow = true; }
for (const im of flowMesh) { im.castShadow = true; }
let shadowSize = 0;
function setQuality(level) {
  crowdCap = level ? CROWD : Math.round(CROWD * .55);
  const size = level ? (TOUCH ? 1536 : 2048) : 1024;
  if (size !== shadowSize) { shadowSize = size; sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null; renderer.shadowMap.needsUpdate = true; }
}
setQuality(save.quality === 'smooth' || (save.quality !== 'high' && DEVICE === 'low') ? 0 : 1);
let lagFor = 0;
daemon('quality', 1, () => { if (save.quality === 'high' || save.quality === 'smooth') return; lagFor = gov.fps < 27 ? lagFor + 1 : gov.fps > 50 ? lagFor - 1 : lagFor; lagFor = clamp(lagFor, -8, 8); if (lagFor >= 6) setQuality(0); else if (lagFor <= -8) setQuality(1); });
const moonCol = new T.Color(0x9ab4ff);
daemon('daylight', 0, () => {
  const t = timeNow(); if (t[2]) clock = t[2];
  const h = clock / 60, a = (h - 6) / 12 * Math.PI, el = Math.sin(a), dark = darkness();
  /* the sun crosses east to west; after dusk the moon takes its place, so there is always a shadow to see */
  const up = el > -.04, arc = up ? a : a - Math.PI, high = Math.abs(el);
  sun.position.set(P.x + Math.cos(arc) * 90, 24 + high * 96, P.z + 30 + (1 - high) * 26);
  sun.target.position.set(P.x, 0, P.z); sun.target.updateMatrixWorld();
  if (up) { sun.intensity *= 1.16; hemi.intensity *= .82 + dark * .18; }
  else { sun.color.copy(moonCol); sun.intensity = .75; hemi.intensity *= .9; }
  sun.castShadow = true;
});
function skylineTex(lights) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 256; const g = c.getContext('2d');
  let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  if (!lights) { g.fillStyle = '#8a8a8a'; g.beginPath(); g.moveTo(0, 256); for (let x = 0; x <= 2048; x += 32) g.lineTo(x, 196 - Math.sin(x / 2048 * Math.PI * 6) * 22 - Math.sin(x / 2048 * Math.PI * 14) * 12); g.lineTo(2048, 256); g.fill(); }
  for (let x = 0; x < 2040;) {
    const w = 14 + r() * 34 | 0, cluster = Math.pow(Math.max(0, Math.sin(x / 2048 * Math.PI * 5)), 2), h = 24 + r() * 46 + cluster * r() * 150 | 0, y = 256 - h, tall = h > 110;
    if (!lights) { const v = 70 + r() * 60 | 0; g.fillStyle = `rgb(${v},${v + 4},${v + 14})`; g.fillRect(x, y, w, h); if (tall) { g.fillRect(x + w * .25, y - 14, w * .5, 14); g.fillRect(x + w / 2 - 1, y - 30, 2, 18); } g.fillStyle = 'rgba(255,255,255,.13)'; for (let yy = y + 6; yy < 250; yy += 7) g.fillRect(x + 2, yy, w - 4, 2); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x, y, 2, h); }
    else { for (let yy = y + 5; yy < 250; yy += 6) for (let xx = x + 3; xx < x + w - 3; xx += 5) if (r() < .24) { g.fillStyle = r() < .75 ? '#ffd38a' : '#bfe6ff'; g.fillRect(xx, yy, 2, 3); } if (tall) { g.fillStyle = '#ff3b30'; g.fillRect(x + w / 2 - 2, y - 32, 4, 4); } }
    x += w + (r() * 6 | 0);
  }
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.wrapS = T.RepeatWrapping; tex.repeat.set(2, 1); return tex;
}
const skyline = dyn(new T.Group()); scene.add(skyline);
const ringGeo = r => new T.CylinderGeometry(r, r, 120, 72, 1, true).translate(0, 58, 0);
const sil = new T.MeshBasicMaterial({ map: skylineTex(false), transparent: true, fog: false, side: T.BackSide, depthWrite: false });
const glowM = new T.MeshBasicMaterial({ map: skylineTex(true), transparent: true, fog: false, side: T.BackSide, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
const silMesh = new T.Mesh(ringGeo(640), sil), glowMesh = new T.Mesh(ringGeo(638), glowM); silMesh.renderOrder = -2; glowMesh.renderOrder = -1; skyline.add(silMesh, glowMesh);
function updateSkyline() {
  const dark = darkness();
  skyline.position.set(camera.position.x, -4, camera.position.z);
  sil.color.copy(scene.background).multiplyScalar(lerp(.95, .55, dark)); sil.opacity = .92 - weather.rain * .5;
  glowM.opacity = clamp(dark * 1.2 - .1, 0, 1) * (1 - weather.rain * .6); glowMesh.visible = glowM.opacity > .02;
}

/* ---------- keep it all running ---------- */
const _tick11 = tick;
tick = dt => {
  _tick11(dt);
  if (state === 'play' || state === 'down') {
    fight.heat = Math.max(0, fight.heat - dt); fight.hit = Math.max(0, fight.hit - dt * 5); fight.grace = Math.max(0, fight.grace - dt); fight.driverT = Math.max(0, fight.driverT - dt);
    if (KO && state === 'down') { KO = null; koq.hidden = true; }
    separate(dt); ramCheck(); updateCasinoFx(dt); updateGoods(); updateCyclists(dt);
  }
  updateSkyline();
};
const hooks11 = ({ fight, knockDown, getUp, openCasino, GAMES, wake, wakeAround, crowdAll: crowd, roadFolk, cyclists, DEPOT, TYPES, goods, shoppers, roofRects, underRoof, rainMesh, sendDriver, openWindow, closeWindow, setTime: v => { save.time = v; }, hitPed: (p, n) => hitPed(p, n, true), attack: () => attack(), makeCar: (...a) => makeCar(...a) });
for (const t of trains) for (const g of t.cars) fold(g, 0);
for (const u of halls) fold(u.lid, 0);
fold(upper, 0); fold(homeTop, 0); fold(scene, 160);
