/* =================================================================
   ENGINE 15: one car model everywhere, puddles that dry out, people
   who run from a drawn gun, birds, street planting, pay phones, and
   using the things at home together
   ================================================================= */

/* ---------- the far and parked traffic is drawn from the same models you drive ---------- */
const FLEET15 = ['sedan', 'hatch', 'sport', 'muscle', 'coupe', 'suv', 'wagon', 'citybus', 'coach', 'shuttle', 'boxtruck', 'tanker', 'tipper'];
const paint15 = new T.MeshPhysicalMaterial({ color: 0xffffff, metalness: .45, roughness: .32, clearcoat: 1, clearcoatRoughness: .08 });
const solid15 = new T.MeshStandardMaterial({ vertexColors: true, metalness: .35, roughness: .5 });
const lit15 = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
gloss(paint15);
function template15(type) {
  const c = makeCar(type, 0, 0, 0, 0xffffff), root = c.mesh, bins = {};
  root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.updateMatrixWorld(true);
  const driver = c.d14 && c.d14.driver;
  const visit_ = (o, inDriver) => {
    const isDriver = inDriver || o === driver;
    if (o === c.beam || o.isPoints || o.isLine || o.isSprite || (!o.visible && o !== driver)) return;
    if (o.isMesh) {
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      const glowing = m.isMeshBasicMaterial || (m.emissive && m.emissive.getHex() && m.emissiveIntensity > .2);
      const bin = isDriver ? 'driver' : m === c.body ? 'paint' : (m === chromeM || m === rimM) ? 'chrome' : m.transparent ? 'glass' : glowing ? 'lit' : 'solid';
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(o.matrixWorld);
      const col = m.emissive && m.emissive.getHex() && glowing ? m.emissive : m.color;
      (bins[bin] ||= []).push([g, col.getHex(), m.vertexColors]);
    }
    for (const k of o.children) visit_(k, isDriver);
  };
  visit_(root, false);
  removeCar(c);
  const parts = {};
  for (const [bin, list] of Object.entries(bins)) {
    const pos = [], nor = [], col = [], tint = new T.Color();
    for (const [g, hex, own] of list) {
      const n = g.attributes.position.count; tint.setHex(hex);
      pos.push(g.attributes.position.array); nor.push(g.attributes.normal.array);
      if (own && g.attributes.color) col.push(g.attributes.color.array);
      else { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([tint.r, tint.g, tint.b], i * 3); col.push(a); }
    }
    const join = arrs => { const out = new Float32Array(arrs.reduce((s, a) => s + a.length, 0)); let at = 0; for (const a of arrs) { out.set(a, at); at += a.length; } return out; };
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(join(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(join(nor), 3)); g.setAttribute('color', new T.BufferAttribute(join(col), 3));
    g.computeBoundingSphere(); parts[bin] = g;
  }
  return parts;
}
const fleet15 = new Map();
for (const type of FLEET15) {
  const cap_ = flowCars.filter(q => q.type === type).length + lotSlots.filter(s => LOT_TYPES[s.i % 5] === type).length;
  if (!cap_) continue;
  const parts = template15(type), meshes = {};
  for (const [bin, geo] of Object.entries(parts)) {
    const m = bin === 'paint' ? paint15 : bin === 'chrome' ? chromeM : bin === 'glass' ? glassM : bin === 'lit' ? lit15 : solid15;
    const im = new T.InstancedMesh(geo, m, cap_); im.frustumCulled = false; im.count = 0; im.visible = false;
    im.castShadow = bin === 'paint'; if (bin === 'glass') im.renderOrder = 2;
    if (bin === 'paint') for (let i = 0; i < cap_; i++) im.setColorAt(i, new T.Color(0xffffff));
    scene.add(im); meshes[bin] = im;
  }
  fleet15.set(type, { meshes, n: 0, nd: 0, tris: Object.values(parts).reduce((s, g) => s + g.attributes.position.count / 3, 0) });
}
const fleetGlow = [glowPt(0xfff0c0, 1.6), glowPt(0xff2020, 1.2)].map(m => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array((flowCars.length + lotSlots.length) * 6), 3)); const p = new T.Points(g, m); p.frustumCulled = false; scene.add(p); return p; });
const o15 = new T.Object3D(), col15 = new T.Color(), fwd15 = new T.Vector3();
function drawFleet() {
  camera.getWorldDirection(fwd15);
  const fl = Math.hypot(fwd15.x, fwd15.z) || 1, fx = fwd15.x / fl, fz = fwd15.z / fl, cx = camera.position.x, cz = camera.position.z;
  const fr = VIEW_TIER.fleetR, skipDriver = VIEW_TIER.air || VIEW_TIER.fast;
  for (const f of fleet15.values()) f.n = f.nd = 0;
  let lamps = 0; const dark = darkness() > .35, pa = fleetGlow[0].geometry.attributes.position, pb = fleetGlow[1].geometry.attributes.position;
  const put = (type, x, z, yaw, color, driven) => {
    if (Math.abs(x - P.x) > fr || Math.abs(z - P.z) > fr) return;
    if ((x - cx) * fx + (z - cz) * fz < -14) return;                       /* behind the camera */
    const f = fleet15.get(type); if (!f) return;
    o15.position.set(x, 0, z); o15.rotation.set(0, yaw, 0); o15.updateMatrix();
    for (const [bin, im] of Object.entries(f.meshes)) if (bin !== 'driver') im.setMatrixAt(f.n, o15.matrix);
    if (f.meshes.paint) f.meshes.paint.setColorAt(f.n, col15.setHex(color));
    f.n++;
    if (!driven || skipDriver) return;
    if (f.meshes.driver) f.meshes.driver.setMatrixAt(f.nd++, o15.matrix);
    if (dark) {
      const d = TYPES[type], s = Math.sin(yaw), c = Math.cos(yaw), y = .45 + d.h * .65, L = d.l / 2 + .2, W = d.w * .33;
      [-W, W].forEach((w, j) => { pa.setXYZ(lamps * 2 + j, x + w * c + L * s, y, z - w * s + L * c); pb.setXYZ(lamps * 2 + j, x + w * c - L * s, y, z - w * s - L * c); });
      lamps++;
    }
  };
  for (const q of flowCars) if (!q.real) { const p = at_(q); put(q.type, p.x, p.z, p.yaw, q.color, true); }
  for (const s of lotSlots) if (s.shown) { const moving = s.lot.move && s.lot.move.s === s; put(LOT_TYPES[s.i % 5], s.px, s.pz, s.pyaw, s.color, moving); }
  for (const f of fleet15.values()) for (const [bin, im] of Object.entries(f.meshes)) {
    if (bin === 'paint') im.castShadow = !VIEW_TIER.air;
    im.count = bin === 'driver' ? f.nd : f.n; im.visible = im.count > 0; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }
  fleetGlow.forEach(p => { p.visible = dark && !VIEW_TIER.air; p.geometry.setDrawRange(0, lamps * 2); p.geometry.attributes.position.needsUpdate = true; });
}

/* ---------- puddles fill while it rains and dry once the sun is out ---------- */
function updatePuddles(dt) {
  if (weather.rain > .15) PUD.value = Math.min(1, PUD.value + dt * weather.rain / 11);
  else if (PUD.value > 0) PUD.value = Math.max(0, PUD.value - dt / (darkness() < .35 ? 80 : 170));
  const damp = Math.max(weather.rain, PUD.value * .45);
  for (const m of wetMats) { m.roughness = .9 - damp * .8; m.metalness = damp * .55; }
  /* raindrops ring on the water */
  if (weather.rain > .3 && PUD.value > .2 && !INNER.on && !VIEW_TIER.air && !VIEW_TIER.fast) for (let k = 0; k < 2; k++) {
    const x = P.x + rand(-11, 11), z = P.z + rand(-11, 11);
    if (paved14(x, z) && wetNow(x, z) && Math.random() < .3) ripple(x, .17, z, .45);
  }
}

/* ---------- a gun out in the open clears the street ---------- */
let armedT = 0, wasArmed = false;
const gunOut = () => state === 'play' && P.weapon > 0 && !P.car && !P.ride && !onLot(P);
function updateGunFear(dt) {
  const out = gunOut();
  if (out && (!wasArmed || (armedT -= dt) <= 0)) {
    armedT = .5;
    let n = scare(P.x, P.z, 20);
    for (const p of peds) if (!p.dead && !p.cop && !p.target && p.foe !== 'me' && !(p.flee > 1) && Math.hypot(p.x - P.x, p.z - P.z) < 20) { p.flee = rand(5, 9); n++; }
    if (!wasArmed && n) { SFX.crowd(.4, Math.min(5, 2 + (n >> 2))); SFX.scream(.3, 0); banner('', 'Gun! People scatter', '#ff5a5a', 1.6); }
  }
  wasArmed = out;
}

/* ---------- birds ---------- */
const wing15 = (span, chord, hex, side) => mergeC([[new T.BoxGeometry(span, .025, chord).translate(side * span / 2, 0, 0), hex]]);
const BIRDS = {
  pigeon: { body: 0x8b90a0, head: 0x596478, beak: 0x3a3a40, wing: 0x6c7284, size: 1, n: 14 },
  gull: { body: 0xf4f6f8, head: 0xffffff, beak: 0xf2a134, wing: 0xb9c2cc, size: 1.5, n: 10 },
  cardinal: { body: 0xd6252f, head: 0xb3121c, beak: 0xf2a134, wing: 0x8c1420, size: .75, n: 10 },
};
const birdM = new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 });
const birds15 = [];
for (const [kind, b] of Object.entries(BIRDS)) {
  const body = mergeC([
    [new T.SphereGeometry(.13, 10, 8).scale(.8, .85, 1.35).translate(0, .17, 0), b.body],
    [new T.SphereGeometry(.075, 8, 6).translate(0, .31, .15), b.head],
    [new T.ConeGeometry(.028, .09, 5).rotateX(Math.PI / 2).translate(0, .3, .25), b.beak],
    [new T.BoxGeometry(.11, .025, .18).translate(0, .18, -.24), b.wing],
    [new T.BoxGeometry(.015, .09, .015).translate(-.04, .04, 0), b.beak], [new T.BoxGeometry(.015, .09, .015).translate(.04, .04, 0), b.beak],
    ...(kind === 'cardinal' ? [[new T.ConeGeometry(.035, .11, 5).translate(0, .41, .13), b.head]] : []),
  ]);
  const wl = wing15(.28, .17, b.wing, -1), wr = wing15(.28, .17, b.wing, 1);
  for (let i = 0; i < b.n; i++) {
    const g = new T.Group(), body_ = new T.Mesh(body, birdM), l = new T.Mesh(wl, birdM), r = new T.Mesh(wr, birdM);
    l.position.set(-.08, .2, 0); r.position.set(.08, .2, 0); g.add(body_, l, r); g.scale.setScalar(b.size); g.userData.dyn = true; scene.add(g);
    birds15.push({ kind, g, l, r, x: 1e7, y: 0, z: 1e7, yaw: 0, mode: 'ground', t: rand(3), phase: rand(7), vx: 0, vz: 0 });
  }
}
/* birds never land inside your house or your garage */
const birdIndoors15 = (x, z) => x > HM.x0 - .8 && x < HM.g1 + .8 && z > HM.z0 - .8 && z < HM.z1 + .8;
function placeBird(q) {
  const who = P.car || P;
  for (let k = 0; k < 8; k++) {
    const a = rand(6.3), d = rand(8, 36), x = who.x + Math.cos(a) * d, z = who.z + Math.sin(a) * d;
    if (Math.abs(x) > XW || Math.abs(z) > EDGE + 110 || !freeSpot(x, z, .3) || (q.kind !== 'gull' && onRoad(x, z)) || birdIndoors15(x, z)) continue;
    q.x = x; q.z = z; q.y = 0; q.mode = q.kind === 'gull' && Math.random() < .6 ? 'soar' : 'ground';
    if (q.mode === 'soar') { q.cx = x; q.cz = z; q.rad = rand(6, 16); q.y = rand(7, 15); q.t = rand(10, 30); }
    return;
  }
}
function updateBirds(dt) {
  const who = P.car || P;
  for (const q of birds15) {
    if (Math.abs(q.x - who.x) > 48 || Math.abs(q.z - who.z) > 48) { placeBird(q); if (q.x > 1e6) continue; }
    q.phase += dt;
    if (q.mode === 'ground') {
      const near = Math.hypot(q.x - who.x, q.z - who.z);
      if (near < (P.car ? 9 : 3.6) || (firing && near < 30)) { q.mode = 'fly'; q.t = 4; const a = Math.atan2(q.x - who.x, q.z - who.z) + rand(-.7, .7); q.yaw = a; q.vx = Math.sin(a) * rand(4, 7); q.vz = Math.cos(a) * rand(4, 7); if (near < 20 && Math.random() < .3) Audio_.noise(.16, .1, 1500); }
      else if ((q.t -= dt) <= 0) { q.t = rand(.5, 2.5); q.yaw += rand(-1.6, 1.6); q.hop = .35; if (Math.random() < .12 && near < 18) Audio_.tone(q.kind === 'cardinal' ? rand(2400, 3200) : q.kind === 'gull' ? rand(900, 1200) : rand(380, 460), .09, .05, 'sine'); }
      if (q.hop > 0) { q.hop -= dt; const nx = q.x + Math.sin(q.yaw) * dt * .7, nz = q.z + Math.cos(q.yaw) * dt * .7; if (freeSpot(nx, nz, .2) && !birdIndoors15(nx, nz)) { q.x = nx; q.z = nz; } q.y = q.kind === 'cardinal' ? Math.abs(Math.sin(q.hop * 20)) * .09 : 0; }
      q.l.rotation.z = 1.38; q.r.rotation.z = -1.38;
      q.g.rotation.set(q.hop > 0 ? 0 : Math.max(0, Math.sin(q.phase * 7)) * .5, q.yaw, 0);   /* pecking */
    } else {
      if (q.mode === 'soar') {
        const a = q.phase * .35; q.x = q.cx + Math.cos(a) * q.rad; q.z = q.cz + Math.sin(a) * q.rad; q.yaw = -a;
        if ((q.t -= dt) <= 0) { q.x = 1e7; continue; }
      } else {
        q.x += q.vx * dt; q.z += q.vz * dt; q.y += dt * 3.2;
        if ((q.t -= dt) <= 0) { q.x = 1e7; continue; }
      }
      const flap = Math.sin(q.phase * (q.mode === 'soar' ? 5 : 22)) * (q.mode === 'soar' ? .35 : .9);
      q.l.rotation.z = -flap; q.r.rotation.z = flap; q.g.rotation.set(0, q.yaw, 0);
    }
    q.g.position.set(q.x, q.y + .02, q.z);
  }
}

/* ---------- benches, bushes, flowers and pay phones along the pavements ---------- */
const benches15 = [], phones15 = [];
{ const bush = [], bed = [], bench = [], phone = [];
  const clearOf = (x, z, r) => freeSpot(x, z, r) && !onRoad(x, z) && !doors.some(d => Math.hypot(d.x - x, d.z - z) < 3.2) && !lots.some(l => x > l.x0 - 9 && x < l.x1 + 2 && z > l.z0 - 2 && z < l.z1 + 2) && !bays.some(b => Math.hypot(b.dx - x, b.dz - z) < 9) && !onLot({ x, z });
  const SLOTS = [['bush', -20], ['bench', -8], ['bed', 3], ['bush', 7.5], ['phone', 18], ['bed', 21]];
  let n = 0;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    n++;
    for (const [what, at] of SLOTS) {
      if (what === 'phone' && n % 3) continue;
      if (what === 'bench' && n % 2) continue;
      const x = blockC(i) + (nx ? nx * 27.4 : at), z = blockC(j) + (nz ? nz * 27.4 : at), yaw = Math.atan2(nx, nz);   /* faces the road */
      if (!clearOf(x, z, what === 'bench' ? 1.2 : .8)) continue;
      const item = [x, 0, z, yaw, 1, 1, 1];
      if (what === 'bush') { const s = .8 + (n * 7 + at) % 5 * .09; bush.push([x, 0, z, n, s, s, s]); }
      if (what === 'bed') bed.push(item);
      if (what === 'bench') { bench.push(item); benches15.push({ p: { id: 'bench', x, z, y: 0, r: yaw + Math.PI } }); addCollider(x - (nx ? .3 : 1), x + (nx ? .3 : 1), z - (nz ? .3 : 1), z + (nz ? .3 : 1), 1); }
      if (what === 'phone') { phone.push(item); phones15.push({ x, z, fx: nx, fz: nz }); addCollider(x - .3, x + .3, z - .3, z + .3, 2.4); }
    }
  }
  const vm = new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 });
  const B = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y, z);
  const leaf = (r, x, y, z) => new T.IcosahedronGeometry(r, 1).translate(x, y, z);
  const put = (parts, list, shadow) => { if (list.length) instanced(mergeC(parts), vm, list, shadow); };
  put([[leaf(.55, 0, .42, 0), 0x2f7d3a], [leaf(.4, .45, .32, .15), 0x3f9145], [leaf(.38, -.42, .3, -.1), 0x276b34], [leaf(.3, .1, .75, -.1), 0x4aa24e]], bush, true);
  const blooms = [];
  for (let k = 0; k < 26; k++) { const x = (k % 9 - 4) * .2 + Math.sin(k * 7.3) * .07, z = (k / 9 | 0) * .2 - .2, y = .3 + Math.sin(k * 3.1) * .05; blooms.push([B(.025, y - .1, .025, x, y / 2 + .05, z), 0x2f7d3a], [new T.IcosahedronGeometry(.075, 0).translate(x, y, z), [0xe85d75, 0xf2b134, 0x9b6bd1, 0xf4f1e8, 0xff5a3c, 0x4f9cff][(k * 5) % 6]]); }
  put([[B(2, .16, .7, 0, .08, 0), 0x3a2a1c], [leaf(.18, -.7, .2, 0), 0x3f8f45], [leaf(.18, .7, .2, 0), 0x3f8f45], ...blooms], bed, false);
  put([[B(2, .08, .55, 0, .52, 0), 0xa0622f], [B(2, .1, .08, 0, .82, -.28), 0xa0622f], [B(2, .1, .08, 0, 1.02, -.3), 0xa0622f], [B(.08, .52, .5, -.9, .26, 0), 0x1c2028], [B(.08, .52, .5, .9, .26, 0), 0x1c2028], [B(.07, .6, .07, -.9, .8, -.3), 0x1c2028], [B(.07, .6, .07, .9, .8, -.3), 0x1c2028]], bench, true);
  put([[B(.14, 1.2, .14, 0, .6, -.2), 0x2a3140], [B(.62, .9, .2, 0, 1.5, -.16), 0x1f6f8a], [B(.8, .1, .55, 0, 2.3, .02), 0x14213a], [B(.06, .9, .5, -.38, 1.85, .02), 0x14213a], [B(.06, .9, .5, .38, 1.85, .02), 0x14213a], [B(.22, .24, .04, .12, 1.45, -.04), 0xc4ccd4], [B(.1, .4, .08, -.17, 1.55, -.02), 0x0c0d12], [B(.5, .14, .05, 0, 2.1, -.05), 0xffd23f], [B(.07, .07, .05, .12, 1.72, -.04), 0x3fe0ff]], phone, true);
}
function callFromPhone() {
  Audio_.tone(440, .25, .12); Audio_.tone(480, .25, .12);
  if (!mate) hire('lucia');
  if (mate) { if (mate.ride) return banner('', 'She is already with you', '#3fe0c5', 1.4); mate.order = 'follow'; mate.x = P.x + rand(6, 10) * (Math.random() < .5 ? -1 : 1); mate.z = P.z + rand(-2, 2); collide(mate, .4); banner('Pay phone', 'Lucia is on her way', '#3fe0c5', 2); }
}
const _updateContext15 = updateContext;
updateContext = () => {
  _updateContext15();
  if (ctxNow || state !== 'play' || P.car) return;
  if (phones15.some(f => Math.hypot(f.x - P.x, f.z - P.z) < 2.1)) { ctxNow = { label: 'Call Lucia on the pay phone', run: callFromPhone }; ctxBtn.hidden = false; if (ctxBtn.textContent !== ctxNow.label) ctxBtn.textContent = ctxNow.label; }
};

/* ---------- using things at home, together (choreography + cinematic cutscenes) ---------- */
/* [label, kind, seatHeight, standDist, bannerText] */
const USE15 = {
  bed: ['Lie down', 'lie', .78, 1.9, 'Lying back'], lounger: ['Sunbathe', 'lie', .52, 1.6, 'Soaking it up'],
  sofa: ['Sit', 'sit', .56, 1.25, 'Feet up'], armchair: ['Sit', 'sit', .6, 1.2, 'Comfortable'], chair: ['Sit', 'sit', .6, .95, ''], stool: ['Sit', 'sit', .85, .85, ''], bench: ['Sit', 'sit', .57, .95, ''], bathtub: ['Soak in the tub', 'sit', .32, 1.3, 'Warm bubbles & steam'],
  table: ['Sit at table', 'sit', .6, 1.35, 'Taking a seat'],
  piano: ['Play the piano', 'play', 0, 1.1, 'A slow tune'], arcade: ['Play the arcade', 'play', 0, 1.05, 'High score hunting'], desk: ['Work at the desk', 'play', 0, .95, 'Catching up'],
  tv: ['Watch TV', 'stand', 0, 2.2, 'Relaxing by the TV'], gym: ['Run on the treadmill', 'run', .25, 0, 'Working out'],
  kitchen: ['Cook something', 'play', 0, 1.15, 'Something smells good'], bbq: ['Fire up the grill', 'play', 0, 1.05, 'Burgers on the grill'], fridge: ['Get a drink', 'reach', 0, 1.15, 'Ice cold'],
  wardrobe: ['Look through clothes', 'reach', 0, 1, 'So many choices'], dresser: ['Freshen up', 'play', 0, .95, 'Looking good'], basin: ['Wash up', 'play', 0, .95, 'Refreshed'], shelf: ['Pick out a book', 'reach', 0, .95, 'A good read'],
  aquarium: ['Feed the fish', 'reach', 0, 1.05, 'The fish are happy'], lamp: ['Switch the lamp', 'reach', 0, .85, 'Warm glow'], plant: ['Water the plant', 'reach', 0, .95, 'Growing nicely'], planter: ['Water the planter', 'reach', 0, 1, 'Growing nicely'],
  workbench: ['Tinker at the bench', 'play', 0, 1.05, 'Tightening bolts'], toolchest: ['Grab a tool', 'reach', 0, .95, 'Got the spanner'], coatrack: ['Grab a jacket', 'reach', 0, .85, ''], art: ['Admire the art', 'stand', 0, 1.35, 'Nice piece'], picture: ['Look at the photo', 'stand', 0, 1.25, 'Good memories'],
};
const local15 = (p, lx, lz) => ({ x: p.x + lx * Math.cos(p.r) + lz * Math.sin(p.r), z: p.z - lx * Math.sin(p.r) + lz * Math.cos(p.r) });
const sameFloor15 = (a, b) => Math.abs((a.y || 0) - (b.y || 0)) < 1.2;
const stairCenter15 = () => HM.x0 + 1.45;
const stairYAt15 = z => clamp((z - (HM.cz - 4)) / 7.6, 0, 1) * 4;
const onStairs15 = (x, z) => x > HM.x0 - .2 && x < HM.x0 + 3.0 && z > HM.cz - 4.7 && z < HM.cz + 4.3;

/* build clean floor- and doorway-aware waypoints for Lucia inside/outside the residence */
function planHomeRoute15(from, to) {
  const pts = [];
  const fIn = inHouseAt(from), tIn = inHouseAt(to);
  const fLot = onLot(from), tLot = onLot(to);
  const fy = (from.y || 0) > 2 ? 4 : 0, ty = (to.y || 0) > 2 ? 4 : 0;
  const gateOut = { x: HM.cx, y: 0, z: HM.lot.z0 - 1.5 };
  const gateIn = { x: HM.cx, y: 0, z: HM.lot.z0 + 2.0 };
  const doorOut = { x: HM.cx, y: 0, z: HM.z0 - 2.6 };
  const doorIn = { x: HM.cx, y: 0, z: HM.z0 + 2.3 };
  const sx = stairCenter15();
  const sBot = { x: sx, y: 0, z: HM.cz - 5.3 };
  const sMid = { x: sx, y: 2, z: HM.cz - .2 };
  const sTop = { x: sx, y: 4, z: HM.cz + 4.9 };

  /* step 1: go downstairs if exiting or switching floors */
  if (fIn && fy > 2 && (!tIn || ty < 2)) {
    pts.push(sTop, sMid, sBot);
  }
  if (fIn && !tIn) {
    pts.push(doorIn, doorOut);
    if (!tLot) pts.push(gateIn, gateOut);
  } else if (!fIn && tIn) {
    if (!fLot) pts.push(gateOut, gateIn);
    else if (from.z > HM.z0 - .2 && (from.x < HM.x0 || from.x > HM.x1)) {
      pts.push({ x: from.x < HM.cx ? HM.x0 - 1.8 : HM.x1 + 1.8, y: 0, z: HM.z0 - 2.6 });
    }
    pts.push(doorOut, doorIn);
    if (ty > 2) pts.push(sBot, sMid, sTop);
  } else if (!fLot && tLot) {
    pts.push(gateOut, gateIn);
  } else if (fLot && !tLot) {
    pts.push(gateIn, gateOut);
  } else if (fIn && tIn && fy < 2 && ty > 2) {
    pts.push(sBot, sMid, sTop);
  }
  pts.push({ x: to.x, y: to.y || 0, z: to.z });
  return pts;
}

/* find nearby matching furniture so TV uses the couch, dining chairs pair across the table, etc. */
function findNearFurn15(origin, id, maxD, skip = null) {
  let best = null, bd = maxD;
  for (const q of placedG) {
    const p = q.p;
    if (p.id !== id || p === skip || !sameFloor15(origin, p)) continue;
    const d = Math.hypot(p.x - origin.x, p.z - origin.z);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

const HOME_LINES15 = {
  watch_tv: ['Scoot over, what are we watching?', 'Ooh, my favorite part is coming up.', 'Perfect night for the couch.'],
  dine: ['Sitting right across from you.', 'Smells amazing — save me a seat!', 'Always love eating together.'],
  bar_sit: ['Pour me one too!', 'Love hanging out at the counter.'],
  cuddle: ['Coming, make room for me.', 'Best spot in Saltline.', 'Move over, sleepyhead.'],
  sunbathe: ['Passing the sunglasses.', 'Sun feels amazing today.'],
  cook: ['Need a sous-chef?', 'Ooh, that smells so good!'],
  snack: ['Grab me a cold one too!', 'Cheers to a quiet break.'],
  duet: ['Play that one again!', 'I love listening to you play.'],
  versus: ['Winner buys dinner — I got next!', 'Let me see that high score!'],
  study: ['Working hard or hardly working?', 'Show me what you are working on.'],
  workout: ['Go, go, go! You got this!', 'Keep that pace up!'],
  soak: ['Room for one more by the bubbles?', 'Feels so peaceful in here.'],
  bench: ['Mind if I share the bench?', 'Nice view from right here.'],
  read: ['Ooh, what are you reading?', 'Save me a chapter!'],
  lounge: ['Coming to keep you company.', 'Always nice to unwind with you.'],
};

const CAM_SPECS15 = {
  watch_tv: { dist: 3.7, height: 1.75, yawOff: 2.25, sweep: .28, speed: .09, fov: 54, lookY: .92 },
  dine:     { dist: 3.6, height: 1.85, yawOff: 1.52, sweep: .46, speed: .12, fov: 55, lookY: 1.05 },
  bar_sit:  { dist: 3.2, height: 1.85, yawOff: 2.05, sweep: .38, speed: .13, fov: 56, lookY: 1.05 },
  cuddle:   { dist: 3.4, height: 2.55, yawOff: -.48, sweep: .34, speed: .09, fov: 52, lookY: .95 },
  sunbathe: { dist: 4.1, height: 2.25, yawOff: .95,  sweep: .40, speed: .11, fov: 58, lookY: .72 },
  cook:     { dist: 3.4, height: 1.9,  yawOff: -.82, sweep: .42, speed: .12, fov: 56, lookY: 1.08 },
  snack:    { dist: 3.0, height: 1.78, yawOff: -.72, sweep: .30, speed: .13, fov: 57, lookY: 1.1 },
  duet:     { dist: 3.4, height: 1.85, yawOff: 1.12, sweep: .44, speed: .11, fov: 55, lookY: 1.08 },
  versus:   { dist: 3.1, height: 1.82, yawOff: -.78, sweep: .32, speed: .13, fov: 56, lookY: 1.12 },
  study:    { dist: 3.1, height: 1.82, yawOff: 1.05, sweep: .32, speed: .11, fov: 56, lookY: 1.06 },
  workout:  { dist: 3.8, height: 1.92, yawOff: .92,  sweep: .48, speed: .13, fov: 58, lookY: 1.08 },
  soak:     { dist: 2.65, height: 1.72, yawOff: .82, sweep: .34, speed: .10, fov: 50, lookY: .82 },
  bench:    { dist: 3.6, height: 1.85, yawOff: 2.28, sweep: .36, speed: .11, fov: 58, lookY: .92 },
  read:     { dist: 3.2, height: 1.85, yawOff: -.68, sweep: .28, speed: .11, fov: 57, lookY: 1.12 },
  lounge:   { dist: 3.4, height: 1.85, yawOff: 1.0,  sweep: .34, speed: .11, fov: 55, lookY: .96 },
};

/* Multiple alternate home camera angles per activity (cycle on demand with Angle button or slowly auto-rotate) */
const CAM_ALTS15 = {
  watch_tv: [
    CAM_SPECS15.watch_tv,
    { dist: 3.0, height: 1.48, yawOff: 0.42, sweep: .24, speed: .10, fov: 50, lookY: 1.05 }, // front cozy couch portrait
    { dist: 4.3, height: 2.15, yawOff: 3.12, sweep: .30, speed: .08, fov: 58, lookY: 1.18 }, // over-shoulder watching the live screen
    { dist: 3.5, height: 1.38, yawOff: -1.65, sweep: .36, speed: .11, fov: 52, lookY: 1.02 }, // low side profile
  ],
  cuddle: [
    CAM_SPECS15.cuddle,
    { dist: 2.8, height: 1.78, yawOff: 0.92, sweep: .28, speed: .08, fov: 50, lookY: .96 },  // cozy bedside + bedroom tree view
    { dist: 3.9, height: 2.95, yawOff: 2.35, sweep: .26, speed: .07, fov: 55, lookY: .90 },  // high dreamy overhead drift
    { dist: 3.2, height: 1.55, yawOff: -1.45, sweep: .32, speed: .09, fov: 48, lookY: 1.02 }, // warm intimate close angle
  ],
  soak: [
    CAM_SPECS15.soak,
    { dist: 2.25, height: 1.35, yawOff: -0.78, sweep: .26, speed: .09, fov: 48, lookY: .85 }, // steamy low side view
    { dist: 3.15, height: 2.48, yawOff: 1.62, sweep: .32, speed: .08, fov: 52, lookY: .72 },  // spa overhead view
    { dist: 2.55, height: 1.55, yawOff: 2.45, sweep: .24, speed: .10, fov: 50, lookY: .82 },  // candlelit corner angle
  ],
  dine: [
    CAM_SPECS15.dine,
    { dist: 2.9, height: 1.65, yawOff: -1.25, sweep: .35, speed: .11, fov: 52, lookY: 1.08 },
    { dist: 4.1, height: 2.42, yawOff: 0.25, sweep: .40, speed: .09, fov: 56, lookY: .96 },
  ],
  lounge: [
    CAM_SPECS15.lounge,
    { dist: 2.8, height: 1.52, yawOff: -0.92, sweep: .32, speed: .10, fov: 50, lookY: 1.02 },
    { dist: 4.0, height: 2.35, yawOff: 2.15, sweep: .38, speed: .09, fov: 58, lookY: .94 },
  ],
};
let camAngleIdx15 = 0;
let camAutoAngleT15 = 0;
let freeLook15 = false;
const freeCam15 = { on: false, pos: new T.Vector3(), look: new T.Vector3() };
let freeYaw15 = 0, freePitch15 = 0.28, freeDist15 = 3.8;
let freeLookDrag15 = null;
const freePointers15 = new Map();
let freePinchDist15 = 0;

function seedFreeLookFromCamera15() {
  const anchor = (me15 && me15.spec) ? ((me15.spec.mode === 'dine' && me15.spec.pairTable) ? me15.spec.pairTable : me15.spec.p) : P;
  const ly = (anchor.y || 0) + 1.05;
  const dx = camera.position.x - anchor.x;
  const dy = camera.position.y - ly;
  const dz = camera.position.z - anchor.z;
  const flat = Math.hypot(dx, dz);
  const d = Math.hypot(flat, dy);
  freeDist15 = clamp(d || 3.8, 1.4, 12.5);
  freeYaw15 = Math.atan2(dx, dz);
  freePitch15 = clamp(Math.atan2(dy, Math.max(0.05, flat)), -0.22, 1.18);
}

function setFreeLook15(on) {
  const active = !!(me15 && me15.phase !== 'exit');
  const next = !!on && active;
  if (next && !freeLook15) seedFreeLookFromCamera15();
  freeLook15 = next;
  if (!next) {
    freeLookDrag15 = null;
    freePointers15.clear();
    freePinchDist15 = 0;
  }
  return freeLook15;
}

window.__homeFreeLook15 = {
  get active() { return freeLook15; },
  toggle: () => setFreeLook15(!freeLook15),
  set: v => setFreeLook15(v),
  zoomBy: delta => { freeDist15 = clamp(freeDist15 + delta, 1.35, 13.0); return freeDist15; },
  get dist() { return freeDist15; },
  get yaw() { return freeYaw15; },
  get cam() { return [camera.position.x, camera.position.y, camera.position.z]; },
  get stick() { return stick; },
};

/* Free Look drag-to-orbit, two-finger pinch-to-zoom, and desktop wheel zoom */
if (typeof canvas !== 'undefined' && canvas) {
  /* the drag is read from the whole screen, not only the canvas: on phones the touch look layer sits
     over the canvas, so a canvas-only listener never heard the finger and Free Look seemed dead */
  addEventListener('pointerdown', e => {
    if (!freeLook15 || !(me15 && me15.phase !== 'exit')) return;
    if (e.target && e.target.closest && e.target.closest('button, #home15, #pad, #stick, #lucia-bar, #deckLeft, .dlg, #ask, #pause')) return;
    freePointers15.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (freePointers15.size === 1) {
      freeLookDrag15 = { id: e.pointerId, x: e.clientX, y: e.clientY };
    } else if (freePointers15.size === 2) {
      const pts = Array.from(freePointers15.values());
      freePinchDist15 = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      freeLookDrag15 = null;
    }
    e.stopPropagation();
  }, true);

  addEventListener('pointermove', e => {
    if (!freeLook15 || !freePointers15.has(e.pointerId)) return;
    freePointers15.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (freePointers15.size >= 2) {
      const pts = Array.from(freePointers15.values());
      const nd = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (freePinchDist15 > 4) {
        const delta = freePinchDist15 - nd;
        freeDist15 = clamp(freeDist15 + delta * 0.022, 1.35, 13.0);
      }
      freePinchDist15 = nd;
      e.stopPropagation();
    } else if (freeLookDrag15 && e.pointerId === freeLookDrag15.id) {
      const dx = e.clientX - freeLookDrag15.x;
      const dy = e.clientY - freeLookDrag15.y;
      freeYaw15 -= dx * 0.0085;
      freePitch15 = clamp(freePitch15 + dy * 0.0068, -0.22, 1.18);
      freeLookDrag15.x = e.clientX;
      freeLookDrag15.y = e.clientY;
      e.stopPropagation();
    }
  }, true);

  const endFreePtr15 = e => {
    if (!freePointers15.has(e.pointerId)) return;
    freePointers15.delete(e.pointerId);
    if (freeLookDrag15 && freeLookDrag15.id === e.pointerId) freeLookDrag15 = null;
    if (freePointers15.size < 2) freePinchDist15 = 0;
    if (freePointers15.size === 1) {
      const [id, pt] = freePointers15.entries().next().value;
      freeLookDrag15 = { id, x: pt.x, y: pt.y };
    }
  };
  addEventListener('pointerup', endFreePtr15, true);
  addEventListener('pointercancel', endFreePtr15, true);

  /* a touch fallback, used only while no pointer drag is running, so a drag is never counted twice */
  let tDrag15 = null;
  const skipT15 = e => e.target && e.target.closest && e.target.closest('button, input, #home15, #pad, #stick, #lucia-bar, #deckLeft, #ask, #pause');
  document.addEventListener('touchstart', e => {
    if (!freeLook15 || !(me15 && me15.phase !== 'exit') || skipT15(e) || freePointers15.size) return;
    const t = e.touches[0]; if (t) tDrag15 = { x: t.clientX, y: t.clientY, n: e.touches.length, pinch: e.touches.length > 1 ? Math.hypot(e.touches[1].clientX - t.clientX, e.touches[1].clientY - t.clientY) : 0 };
  }, { passive: true, capture: true });
  document.addEventListener('touchmove', e => {
    if (!freeLook15 || !tDrag15 || freePointers15.size) return;
    const t = e.touches[0]; if (!t) return;
    if (e.touches.length > 1) { const nd = Math.hypot(e.touches[1].clientX - t.clientX, e.touches[1].clientY - t.clientY); if (tDrag15.pinch > 4) freeDist15 = clamp(freeDist15 + (tDrag15.pinch - nd) * 0.022, 1.35, 13.0); tDrag15.pinch = nd; return; }
    freeYaw15 -= (t.clientX - tDrag15.x) * 0.0085; freePitch15 = clamp(freePitch15 + (t.clientY - tDrag15.y) * 0.0068, -0.22, 1.18);
    tDrag15.x = t.clientX; tDrag15.y = t.clientY;
  }, { passive: true, capture: true });
  document.addEventListener('touchend', e => { if (!e.touches.length) tDrag15 = null; }, { passive: true, capture: true });

  canvas.addEventListener('wheel', e => {
    if (!freeLook15 || !(me15 && me15.phase !== 'exit')) return;
    e.preventDefault();
    e.stopPropagation();
    freeDist15 = clamp(freeDist15 + Math.sign(e.deltaY) * Math.min(1.1, Math.abs(e.deltaY) * 0.0045 + 0.25), 1.35, 13.0);
  }, { passive: false, capture: true });
}

const getCamSpec15 = mode => {
  const list = CAM_ALTS15[mode];
  if (list && list.length) return list[camAngleIdx15 % list.length];
  const base = CAM_SPECS15[mode] || CAM_SPECS15.lounge;
  const alt = camAngleIdx15 % 3;
  if (alt === 1) return { ...base, dist: base.dist * 0.84, height: Math.max(1.3, base.height - 0.35), yawOff: -base.yawOff * 0.9, fov: Math.max(46, base.fov - 4) };
  if (alt === 2) return { ...base, dist: base.dist * 1.12, height: base.height + 0.55, yawOff: base.yawOff + 1.55, fov: base.fov + 3 };
  return base;
};
window.__cycleHomeCam15 = () => {
  freeLook15 = false;
  freeLookDrag15 = null;
  freePointers15.clear();
  const mode = (me15 && me15.spec) ? me15.spec.mode : 'lounge';
  const count = CAM_ALTS15[mode] ? CAM_ALTS15[mode].length : 3;
  camAngleIdx15 = (camAngleIdx15 + 1) % count;
  camAutoAngleT15 = 0;
  return camAngleIdx15;
};

/* build exact player + Lucia choreography metadata for any home station */
function resolveHomePair15(raw) {
  let p = raw;
  let mode = 'lounge', focusP = raw, pairTable = null, oppChair = null, adjPiece = null;

  /* Watching TV automatically moves you to the facing couch when one is nearby */
  if (p.id === 'tv') {
    const sofa = findNearFurn15(p, 'sofa', 8.5);
    if (sofa) { focusP = p; p = sofa; mode = 'watch_tv'; }
  } else if (p.id === 'sofa') {
    const tv = findNearFurn15(p, 'tv', 8.5);
    if (tv) { focusP = tv; mode = 'watch_tv'; }
    else mode = 'lounge';
  } else if (p.id === 'chair') {
    const tbl = findNearFurn15(p, 'table', 3.6);
    if (tbl) {
      pairTable = tbl; mode = 'dine'; focusP = tbl;
      const dx = p.x - tbl.x, dz = p.z - tbl.z;
      let best = null, bestScore = -1e9;
      for (const q of placedG) {
        if (q.p.id !== 'chair' || q.p === p || !sameFloor15(p, q.p)) continue;
        const odx = q.p.x - tbl.x, odz = q.p.z - tbl.z, od = Math.hypot(odx, odz);
        if (od > 3.6) continue;
        /* prefer the chair most directly opposite across the table */
        const score = -(dx * odx + dz * odz) / Math.max(.2, Math.hypot(dx, dz) * od) - od * .15;
        if (score > bestScore) { bestScore = score; best = q.p; }
      }
      oppChair = best;
    } else {
      mode = 'lounge';
    }
  } else if (p.id === 'table') {
    pairTable = p; focusP = p; mode = 'dine';
    const nearChairs = placedG
      .filter(q => q.p.id === 'chair' && sameFloor15(p, q.p) && Math.hypot(q.p.x - p.x, q.p.z - p.z) < 3.4)
      .map(q => q.p)
      .sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z));
    if (nearChairs.length) {
      p = nearChairs[0];
      if (nearChairs.length > 1) oppChair = nearChairs[nearChairs.length - 1];
    }
  } else if (p.id === 'stool') {
    mode = 'bar_sit';
    adjPiece = findNearFurn15(p, 'stool', 2.8, p);
  } else if (p.id === 'bed') {
    mode = 'cuddle';
  } else if (p.id === 'lounger') {
    mode = 'sunbathe';
    adjPiece = findNearFurn15(p, 'lounger', 3.4, p);
  } else if (p.id === 'kitchen' || p.id === 'bbq') {
    mode = 'cook';
  } else if (p.id === 'fridge') {
    mode = 'snack';
  } else if (p.id === 'piano') {
    mode = 'duet';
  } else if (p.id === 'arcade') {
    mode = 'versus';
  } else if (p.id === 'desk') {
    mode = 'study';
  } else if (p.id === 'gym') {
    mode = 'workout';
  } else if (p.id === 'bathtub') {
    mode = 'soak';
  } else if (p.id === 'bench') {
    mode = 'bench';
  } else if (p.id === 'shelf' || p.id === 'art' || p.id === 'picture') {
    mode = 'read';
  } else if (p.id === 'armchair') {
    mode = 'lounge';
    adjPiece = findNearFurn15(p, 'armchair', 4.4, p) || findNearFurn15(p, 'sofa', 4.8, p);
  }

  const label = mode === 'watch_tv' ? 'Watch TV on the couch' : mode === 'dine' ? 'Sit down for dinner' : (USE15[p.id] ? USE15[p.id][0] : 'Use');
  const actBanner = mode === 'watch_tv' ? 'Relaxing on the couch' : mode === 'dine' ? 'Dinner for two' : (USE15[p.id] ? USE15[p.id][4] : '');
  const herLine = pick(HOME_LINES15[mode] || HOME_LINES15.lounge);
  return { p, raw, mode, focusP, pairTable, oppChair, adjPiece, label, actBanner, herLine, cam: CAM_SPECS15[mode] || CAM_SPECS15.lounge };
}

/* compute exact approach/seat/exit points + target yaws for Rook (her=false) or Lucia (her=true) */
function stationPoses15(spec, her) {
  const p = spec.p, base = p.y + .08, mode = spec.mode;
  let targetP = p, kind = USE15[p.id][1];
  let seat, approach, yaw, seatY = p.y;
  let routeOff = null;

  if (mode === 'watch_tv') {
    kind = 'sit';
    seat = local15(p, her ? .45 : -.45, -.05);
    approach = local15(p, her ? .54 : -.54, -1.16);
    yaw = p.r + Math.PI + (her ? -.12 : .12);
    seatY = base + USE15.sofa[2] - .86;
  } else if (mode === 'dine') {
    kind = 'sit';
    if (p.id === 'chair' && spec.pairTable) {
      const tbl = spec.pairTable;
      if (!her) {
        seat = local15(p, 0, -.04);
        approach = local15(p, .85, .35);
        yaw = Math.atan2(tbl.x - seat.x, tbl.z - seat.z);
        seatY = base + USE15.chair[2] - .86;
      } else if (spec.oppChair) {
        targetP = spec.oppChair;
        seat = local15(targetP, 0, -.04);
        approach = local15(targetP, -.85, .35);
        yaw = Math.atan2(tbl.x - seat.x, tbl.z - seat.z);
        seatY = targetP.y + .08 + USE15.chair[2] - .86;
        routeOff = local15(tbl, 0, -2.0);
      } else {
        /* synthesize seat directly across the table */
        const dx = tbl.x - p.x, dz = tbl.z - p.z;
        seat = { x: tbl.x + dx, z: tbl.z + dz };
        const sideLen = Math.hypot(dx, dz) || 1, nx = -dz / sideLen, nz = dx / sideLen;
        approach = { x: seat.x + dx * .42 + nx * .78, z: seat.z + dz * .42 + nz * .78 };
        yaw = Math.atan2(tbl.x - seat.x, tbl.z - seat.z);
        seatY = base + USE15.chair[2] - .86;
        routeOff = { x: tbl.x + nx * 2.1, z: tbl.z + nz * 2.1 };
      }
    } else {
      const tbl = spec.pairTable || p;
      const side = her ? 1 : -1;
      seat = local15(tbl, 0, side * 1.15);
      approach = local15(tbl, side * .95, side * 1.45);
      yaw = Math.atan2(tbl.x - seat.x, tbl.z - seat.z);
      seatY = base + USE15.chair[2] - .86;
    }
  } else if (mode === 'bar_sit' && her && spec.adjPiece) {
    targetP = spec.adjPiece; kind = 'sit';
    seat = local15(targetP, 0, -.04);
    approach = local15(targetP, .4, -.95);
    yaw = targetP.r + Math.PI - .24;
    seatY = targetP.y + .08 + USE15.stool[2] - .86;
  } else if (mode === 'cuddle') {
    kind = 'lie';
    seat = local15(p, her ? .48 : -.48, -.86);
    approach = local15(p, her ? 1.55 : -1.55, -.15);
    yaw = p.r + Math.PI;                         /* head to the pillows at the headboard end */
    seatY = base + USE15.bed[2] + .12;
  } else if (mode === 'sunbathe' && her && spec.adjPiece) {
    targetP = spec.adjPiece; kind = 'lie';
    seat = local15(targetP, 0, -.68);
    approach = local15(targetP, 1.1, -.45);
    yaw = targetP.r + Math.PI;
    seatY = targetP.y + .08 + USE15.lounger[2] + .12;
  } else if (p.id === 'sofa') {
    kind = 'sit';
    seat = local15(p, her ? .45 : -.45, -.05);
    approach = local15(p, her ? .54 : -.54, -1.16);
    yaw = p.r + Math.PI + (her ? -.12 : .12);
    seatY = base + USE15.sofa[2] - .86;
  } else if (p.id === 'bench') {
    kind = 'sit';
    seat = local15(p, her ? .46 : -.46, -.05);
    approach = local15(p, her ? .54 : -.54, -.95);
    yaw = p.r + Math.PI;
    seatY = base + USE15.bench[2] - .86;
  } else if (mode === 'soak') {
    if (!her) {
      kind = 'sit';
      seat = local15(p, -.42, 0);
      approach = local15(p, -.42, -1.18);
      yaw = p.r + Math.PI / 2;
      seatY = base + USE15.bathtub[2] - .78;
    } else {
      kind = 'sit';
      seat = local15(p, .68, -.92);
      approach = local15(p, .95, -1.45);
      yaw = Math.atan2(p.x - .42 - seat.x, p.z - seat.z);
      seatY = p.y - .18;
    }
  } else if (mode === 'lounge' && her && spec.adjPiece && (spec.adjPiece.id === 'armchair' || spec.adjPiece.id === 'sofa')) {
    targetP = spec.adjPiece; kind = 'sit';
    seat = local15(targetP, targetP.id === 'sofa' ? -.4 : 0, -.05);
    approach = local15(targetP, 0, -1.15);
    yaw = targetP.r + Math.PI;
    seatY = targetP.y + .08 + USE15[targetP.id][2] - .86;
  } else if (kind === 'sit') {
    if (!her) {
      seat = local15(p, 0, -.04);
      approach = local15(p, 0, -USE15[p.id][3]);
      yaw = p.r + Math.PI;
      seatY = base + USE15[p.id][2] - .86;
    } else {
      kind = 'stand';
      seat = local15(p, 1.05, -1.0);
      approach = local15(p, 1.25, -1.45);
      yaw = Math.atan2(p.x - seat.x, p.z - seat.z);
      seatY = p.y;
    }
  } else if (p.id === 'gym') {
    if (!her) {
      kind = 'run';
      seat = local15(p, 0, 0);
      approach = local15(p, 0, -1.35);
      yaw = p.r;
      seatY = base + .2;
    } else {
      kind = 'cheer';
      seat = local15(p, 1.05, .15);
      approach = local15(p, 1.35, -.85);
      yaw = Math.atan2(p.x - seat.x, p.z - seat.z);
      seatY = p.y;
    }
  } else if (mode === 'cook') {
    kind = 'play';
    seat = local15(p, her ? 1.05 : -.15, -USE15[p.id][3]);
    approach = local15(p, her ? 1.25 : -.15, -USE15[p.id][3] - .85);
    yaw = her ? p.r - .22 : p.r;
    seatY = p.y;
  } else if (mode === 'duet') {
    kind = her ? 'sway' : 'play';
    seat = local15(p, her ? 1.15 : 0, her ? -.9 : -USE15[p.id][3]);
    approach = local15(p, her ? 1.35 : 0, -USE15[p.id][3] - .9);
    yaw = her ? p.r - .45 : p.r;
    seatY = p.y;
  } else if (mode === 'versus') {
    kind = 'play';
    seat = local15(p, her ? .78 : -.18, -USE15[p.id][3]);
    approach = local15(p, her ? 1.05 : -.18, -USE15[p.id][3] - .9);
    yaw = her ? p.r - .2 : p.r;
    seatY = p.y;
  } else {
    /* reach / desk / stand / read / snack / workbench */
    const d = USE15[p.id][3] || 1.1;
    seat = local15(p, her ? .95 : 0, -d);
    approach = local15(p, her ? 1.15 : 0, -d - .85);
    yaw = her ? Math.atan2(p.x - seat.x, p.z - seat.z) * .5 + p.r * .5 : p.r;
    seatY = p.y;
  }

  return {
    targetP, kind, mode,
    seat: { x: seat.x, y: seatY, z: seat.z },
    approach: { x: approach.x, y: p.y, z: approach.z },
    yaw,
    baseY: p.y,
    routeOff,
    enterDur: mode === 'cuddle' ? 2.65 : kind === 'lie' ? 1.05 : kind === 'sit' ? .88 : .68,
    exitDur: mode === 'cuddle' ? 1.95 : kind === 'lie' ? .95 : kind === 'sit' ? .78 : .62,
  };
}

let me15 = null, her15 = { mode: 'free', t: 3, use: null, spec: null, route: [], leaveGoal: null }, near15 = null, nearSpec15 = null;
const bar15 = document.createElement('div'); bar15.id = 'home15'; bar15.hidden = true;
bar15.innerHTML = '<button data-a="use"></button><button data-a="call">Call Lucia</button><button data-a="up">Get up</button>';
document.body.appendChild(bar15);
for (const b of bar15.children) b.onclick = e => { e.preventDefault(); act15(b.dataset.a); };
const standAt = (p, side = 0) => { const u = USE15[p.id] || USE15.sofa, q = local15(p, side, -u[3]); q.y = p.y; collide(q, .3); return q; };

function beginLuciaJoin15(spec) {
  if (!spec) return;
  if (!mate) hire('lucia');
  if (!mate || mate.ride) return;
  if (luciaAct) endLuciaAct();
  const herPose = stationPoses15(spec, true);
  if (Math.hypot(mate.x - HM.cx, mate.z - HM.z0) > 55 && (inHouseAt(spec.p) || onLot(spec.p))) {
    mate.x = HM.cx;
    mate.z = HM.lot.z0 - 3.5;
    mate.y = 0;
    mate.yaw = 0;
  }
  const route = planHomeRoute15(mate, herPose.routeOff ? { ...herPose.routeOff, y: herPose.baseY } : herPose.approach);
  if (herPose.routeOff) route.push(herPose.approach);
  mate.order = 'follow';
  her15 = {
    mode: 'go',
    t: 0,
    use: herPose.targetP,
    spec,
    pose: herPose,
    route,
    called: true,
    roll: 0,
    stuck: 0,
    steerT: 0,
    steerDir: Math.random() < .5 ? 1 : -1,
    phaseT: 0,
    leaveDelay: 0,
  };
  say('Lucia', spec.herLine || 'On my way.');
}

function act15(a) {
  if (a === 'up') return release15();
  if (a === 'use') {
    const p = near15; if (!p || state !== 'play' || me15) return;
    if (luciaAct) endLuciaAct();
    const spec = nearSpec15 || resolveHomePair15(p);
    const myPose = stationPoses15(spec, false);
    me15 = {
      p: spec.p,
      spec,
      pose: myPose,
      phase: 'enter',
      pt: 0,
      t: 0,
      roll: 0,
      start: { x: P.x, y: P.y || 0, z: P.z, yaw: P.yaw },
      stand: { x: myPose.approach.x, y: myPose.approach.y, z: myPose.approach.z },
      camOrbitDir: Math.random() < .5 ? 1 : -1,
    };
    if (her15.use === spec.p && !her15.called) {
      beginLuciaExit15(0);
    }
    if (spec.actBanner) banner('', spec.actBanner, '#3fe0c5', 1.5);
    sound15(spec.p.id);
    return;
  }
  if (a === 'call') {
    if (!me15 || me15.phase === 'exit') return;
    beginLuciaJoin15(me15.spec);
  }
}

function sound15(id) {
  if (id === 'piano') [262, 330, 392, 523, 392].forEach((f, i) => setTimeout(() => Audio_.tone(f, .35, .14, 'sine'), i * 230));
  else if (id === 'arcade') [520, 660, 880].forEach((f, i) => setTimeout(() => Audio_.tone(f, .1, .1, 'square'), i * 110));
  else if (id === 'bathtub' || id === 'basin') Audio_.noise(.6, .12, 1200);
  else if (id === 'tv') { Audio_.tone(360, .09, .08, 'sine'); setTimeout(() => Audio_.tone(510, .1, .07, 'sine'), 80); }
  else Audio_.tone(420, .08, .1);
}

const rest15 = m => {
  if (!m) return;
  m.rotation.order = 'XYZ';
  m.rotation.set(0, m.userData.yaw15 || 0, 0);
  for (const l of m.legs) l.rotation.set(0, 0, 0);
  for (const a of m.arms) a.rotation.set(0, 0, 0);
};

function beginLuciaExit15(delay = .22) {
  if (!mate || !mate.mesh) { her15 = { mode: 'free', t: 4, use: null, spec: null, route: [] }; return; }
  if (her15.mode === 'free' || her15.mode === 'leave') return;
  if (her15.mode === 'go') {
    her15.called = false;
    her15.mode = 'leave';
    her15.t = 0;
    her15.leaveGoal = pickLeaveSpot15(mate, her15.spec && her15.spec.p);
    her15.route = planHomeRoute15(mate, her15.leaveGoal);
    return;
  }
  her15.called = false;
  her15.mode = 'exit';
  her15.phaseT = 0;
  her15.leaveDelay = delay;
  her15.exitFrom = { x: mate.x, y: mate.y || 0, z: mate.z, yaw: mate.yaw };
  her15.exitTo = (her15.pose && her15.pose.approach) ? { ...her15.pose.approach } : { x: mate.x, y: mate.y || 0, z: mate.z };
}

function pickLeaveSpot15(who, avoidP) {
  const inside = inHouseAt(who);
  const fy = (who.y || 0) > 2 ? 4 : 0;
  const cands = placedG.filter(q =>
    q.p !== avoidP &&
    USE15[q.p.id] &&
    Math.abs((q.p.y || 0) - fy) < 1 &&
    inHouseAt(q.p) === inside &&
    Math.hypot(q.p.x - who.x, q.p.z - who.z) > 3.2 &&
    Math.hypot(q.p.x - who.x, q.p.z - who.z) < 9.5 &&
    q.p.id !== 'bed' && q.p.id !== 'bathtub'
  );
  if (cands.length) {
    const t = pick(cands).p;
    const s = standAt(t, 0);
    return { x: s.x, y: fy, z: s.z };
  }
  const a = Math.atan2(who.x - (avoidP ? avoidP.x : P.x), who.z - (avoidP ? avoidP.z : P.z)) + rand(-.8, .8);
  const g = { x: who.x + Math.sin(a) * 3.8, y: fy, z: who.z + Math.cos(a) * 3.8 };
  collide(g, .35);
  return g;
}

/* trigger graceful exit sequence for player AND staggered Lucia stand-up & walk-away */
function release15(instant = false) {
  if (instant) {
    if (me15) {
      P.x = me15.stand.x; P.z = me15.stand.z; P.y = me15.pose.baseY;
      P.mesh.position.set(P.x, P.y, P.z);
      P.mesh.userData.yaw15 = P.yaw;
      rest15(P.mesh);
      me15 = null;
    }
    if (her15.mode !== 'free' && mate) {
      mate.mesh.userData.yaw15 = mate.yaw;
      rest15(mate.mesh);
      her15 = { mode: 'free', t: 4, use: null, spec: null, route: [] };
    }
    return;
  }
  if (me15 && me15.phase !== 'exit') {
    me15.phase = 'exit';
    me15.pt = 0;
    me15.exitFrom = { x: P.x, y: P.y || 0, z: P.z, yaw: P.yaw };
    const exitPt = { x: me15.pose.approach.x, y: me15.pose.baseY, z: me15.pose.approach.z };
    collide(exitPt, .3);
    me15.exitTo = exitPt;
    if (her15.mode === 'enter' || her15.mode === 'use' || her15.mode === 'go') {
      beginLuciaExit15(.24);
    }
  } else if (!me15 && (her15.called || (mate && her15.mode === 'use' && her15.use && her15.use.id === 'bed'))) {
    beginLuciaExit15(.12);
  }
}

const qy15 = new T.Quaternion(), qs15 = new T.Quaternion(), qx15 = new T.Quaternion(), qr15 = new T.Quaternion(), UP15 = new T.Vector3(0, 1, 0), RT15 = new T.Vector3(1, 0, 0);

/* compute living station pose angles and apply smooth blend weight k (0 = standing, 1 = full station pose) */
function applyStationPose15(m, pose, her, t, k, roll, paired, lookAtPt) {
  const kind = pose.kind, mode = pose.mode;
  const [al, ar] = m.arms, [ll, lr] = m.legs;
  const sk = smooth14(clamp(k, 0, 1));
  const breath = Math.sin(t * 1.9 + (her ? 1.1 : 0)) * .018 * sk;

  /* smooth subtle head/torso turn toward partner when conversing/sharing */
  let yaw = pose.yaw;
  if (paired && lookAtPt && kind !== 'lie' && mode !== 'workout') {
    const toMate = Math.atan2(lookAtPt.x - pose.seat.x, lookAtPt.z - pose.seat.z);
    const glance = (Math.sin(t * .65 + (her ? .8 : 0)) > .25 || mode === 'dine') ? .55 : .14;
    const diff = clamp(angDiff(toMate, yaw), -.72, .72);
    yaw += diff * glance * sk;
  }

  /* interpolate position smoothly between approach (standing) and seat (active) */
  const x = lerp(pose.approach.x, pose.seat.x, sk);
  const z = lerp(pose.approach.z, pose.seat.z, sk);
  const yBase = lerp(pose.baseY, pose.seat.y, sk) + breath;

  m.visible = true;
  if (kind === 'lie') {
    if (mode === 'cuddle' && pose.targetP) {
      /* 3-stage bed cinematic: sit on side edge -> swing legs & recline back -> relax onto pillow */
      const sideSign = her ? 1 : -1;
      const edgeSeat = local15(pose.targetP, sideSign * .92, .05);
      const edgeSitY = pose.baseY + USE15.bed[2] - .82;
      const edgeYaw = pose.targetP.r + sideSign * Math.PI * .5;
      const p1 = smooth14(clamp(k / .36, 0, 1));           // step onto bed & sit on edge facing outward
      const p2 = smooth14(clamp((k - .32) / .48, 0, 1));   // swing legs up, pivot yaw, lower back to mattress
      const p3 = smooth14(clamp((k - .76) / .24, 0, 1));   // settle head on pillow & relax arms/legs
      const cx = k < .36 ? lerp(pose.approach.x, edgeSeat.x, p1) : lerp(edgeSeat.x, pose.seat.x, p2);
      const cz = k < .36 ? lerp(pose.approach.z, edgeSeat.z, p1) : lerp(edgeSeat.z, pose.seat.z, p2);
      const cy = (k < .36 ? lerp(pose.baseY, edgeSitY, p1) : lerp(edgeSitY, pose.seat.y, p2)) + Math.sin(p2 * Math.PI) * .22 + breath + Math.abs(roll) * .06 * p3;
      const sitEdgeQ = qs15.setFromAxisAngle(UP15, edgeYaw);
      const lieBedQ = qy15.setFromAxisAngle(UP15, pose.yaw)
        .multiply(qx15.setFromAxisAngle(RT15, -Math.PI / 2))
        .multiply(qr15.setFromAxisAngle(UP15, roll * p3));
      const curYaw = k < .36 ? edgeYaw : pose.yaw;
      m.position.set(cx, cy, cz);
      if (k < .36) {
        m.quaternion.setFromAxisAngle(UP15, edgeYaw);
        const stepIn = Math.sin(p1 * Math.PI);
        m.rotation.order = 'XYZ';
        m.rotation.set(stepIn * .22, edgeYaw, 0);
        ll.rotation.set(-1.38 * p1 + stepIn * .18, 0, 0);
        lr.rotation.set(-1.38 * p1 - stepIn * .14, 0, 0);
        al.rotation.set(-.38 * p1, 0, -.12 * p1);
        ar.rotation.set(-.38 * p1, 0, .12 * p1);
      } else {
        m.quaternion.copy(sitEdgeQ).slerp(lieBedQ, p2);
        const bendLegs = (1 - p3) * (1 - p2 * .55);
        const hold = Math.min(1, Math.abs(roll)) * p3;
        ll.rotation.set(-1.32 * bendLegs - .24 * hold * (her ? 1 : .35), 0, 0);
        lr.rotation.set(-1.32 * bendLegs - .08 * hold, 0, 0);
        al.rotation.set(-.45 * (1 - p3) - 1.15 * hold + Math.sin(t * 1.2) * .04 * p3, 0, -.14 * p3);
        ar.rotation.set(-.45 * (1 - p3) - 1.15 * hold - Math.sin(t * 1.2) * .04 * p3, 0, .14 * p3);
      }
      return { x: cx, y: cy, z: cz, yaw: curYaw };
    }
    const standQ = qs15.setFromAxisAngle(UP15, pose.yaw);
    const lieQ = qy15.setFromAxisAngle(UP15, pose.yaw)
      .multiply(qx15.setFromAxisAngle(RT15, -Math.PI / 2))
      .multiply(qr15.setFromAxisAngle(UP15, roll * sk));
    /* slight vertical lift while swinging onto bed/lounger */
    const arcY = Math.sin(sk * Math.PI) * .28;
    m.position.set(x, yBase + arcY + Math.abs(roll) * .08 * sk, z);
    m.quaternion.copy(standQ).slerp(lieQ, sk);
    const hold = Math.min(1, Math.abs(roll)) * sk;
    al.rotation.set(-1.25 * hold + Math.sin(t * 1.2) * .04 * sk, 0, -.12 * sk);
    ar.rotation.set(-1.25 * hold - Math.sin(t * 1.2) * .04 * sk, 0, .12 * sk);
    ll.rotation.set(-.32 * hold * (her ? 1 : .42), 0, 0);
    lr.rotation.set(-.1 * hold, 0, 0);
    return { x, y: yBase + arcY, z, yaw: pose.yaw };
  }

  m.rotation.order = 'XYZ';
  let tiltX = 0, tiltZ = 0;
  let llx = 0, lrx = 0, alx = 0, arx = 0, alz = 0, arz = 0;
  const w = Math.sin(t * 7.5 + (her ? 1.2 : 0));

  if (kind === 'sit') {
    /* natural hip-hinge forward dip mid sit-down / stand-up */
    tiltX = Math.sin(sk * Math.PI) * .28;
    llx = lrx = -1.48;
    if (mode === 'watch_tv') {
      const relax = Math.sin(t * 1.25 + (her ? .6 : 0)) * .045;
      tiltX += -.1 * sk;
      tiltZ = (paired ? (her ? -.11 : .11) : 0) * sk + Math.sin(t * .85) * .02 * sk;
      alx = -.54 + relax;
      if (paired && !her) {
        arx = -1.12; arz = -.32;
      } else if (paired && her) {
        alx = -.62 + relax; alz = .18;
        arx = -.5 - relax; arz = .06;
      } else {
        arx = -.54 - relax; alz = -.06; arz = .06;
      }
    } else if (mode === 'dine') {
      const talk = Math.sin(t * 3.8 + (her ? 1.8 : 0));
      const toast = paired && Math.sin(t * .85) > .72 ? Math.sin(((t * .85) % 1) * Math.PI) : 0;
      alx = -.78 + talk * .18;
      arx = -.95 - talk * .16 - toast * .65;
      alz = -.08; arz = .12;
      tiltZ = Math.sin(t * 1.6 + (her ? 2.1 : 0)) * .025;
    } else if (mode === 'soak') {
      if (!her) {
        tiltX += -.22 * sk;
        tiltZ = Math.sin(t * .8) * .025 * sk;
        alx = -.38 + Math.sin(t * 1.35) * .12;
        arx = -.38 - Math.sin(t * 1.35) * .12;
        alz = -.18; arz = .18;
      } else {
        tiltX += .08 * sk;
        tiltZ = Math.sin(t * 1.1) * .03 * sk;
        alx = -.65 + Math.sin(t * 1.6) * .08;
        arx = -.65 - Math.sin(t * 1.6) * .08;
      }
    } else {
      alx = -.52 + Math.sin(t * 1.8) * .05;
      arx = -.52 - Math.sin(t * 1.8) * .05;
    }
  } else if (kind === 'play') {
    const f = mode === 'cook' ? 5.2 : mode === 'duet' ? 6.4 : 8.2;
    const sw = Math.sin(t * f + (her ? 1.4 : 0));
    alx = -1.08 + sw * .2;
    arx = -1.08 - sw * .22;
    alz = -.08; arz = .08;
    tiltZ = Math.sin(t * 2.1 + (her ? .8 : 0)) * .03;
  } else if (kind === 'sway') {
    const b = Math.sin(t * 2.6);
    tiltZ = b * .08;
    alx = -.65 + Math.sin(t * 5.2) * .18;
    arx = -.65 - Math.sin(t * 5.2) * .18;
  } else if (kind === 'cheer') {
    const b = Math.abs(Math.sin(t * 5.2));
    alx = -1.85 + Math.sin(t * 5.2) * .35;
    arx = -1.85 - Math.sin(t * 5.2) * .35;
    llx = Math.sin(t * 2.6) * .12;
    lrx = -llx;
    tiltZ = b * .04;
  } else if (kind === 'reach') {
    arx = -1.42 + Math.sin(t * 2.3) * .32;
    alx = -.25;
  } else if (kind === 'run') {
    llx = w * .74; lrx = -w * .74;
    alx = -w * .62; arx = w * .62;
    tiltX = .08;
  } else if (kind === 'stand') {
    alx = -.12 + Math.sin(t * 1.6) * .05;
    arx = -.12 - Math.sin(t * 1.6) * .05;
    tiltZ = Math.sin(t * 1.2) * .02;
  }

  /* add subtle footstep motion during the step-in / step-out part of enter/exit */
  const stepWave = Math.sin(sk * Math.PI) * .35;
  m.position.set(x, yBase + (kind === 'run' ? Math.abs(w) * .04 * sk : 0), z);
  m.rotation.set(tiltX * sk, yaw, tiltZ * sk);
  ll.rotation.set(llx * sk + stepWave, 0, 0);
  lr.rotation.set(lrx * sk - stepWave, 0, 0);
  al.rotation.set(alx * sk, 0, alz * sk);
  ar.rotation.set(arx * sk, 0, arz * sk);
  return { x, y: yBase, z, yaw };
}

const hearts15 = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#ff4f7a';
  g.beginPath(); g.moveTo(32, 56); g.bezierCurveTo(2, 36, 4, 8, 22, 10); g.bezierCurveTo(28, 11, 31, 15, 32, 20); g.bezierCurveTo(33, 15, 36, 11, 42, 10); g.bezierCurveTo(60, 8, 62, 36, 32, 56); g.fill();
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace;
  return Array.from({ length: 6 }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false })); s.visible = false; s.scale.setScalar(.26); scene.add(s); return { s, k: i / 6 }; });
})();
const steam15 = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const rg = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  rg.addColorStop(0, 'rgba(255,255,255,0.62)');
  rg.addColorStop(0.55, 'rgba(225,245,255,0.28)');
  rg.addColorStop(1, 'rgba(220,245,255,0)');
  g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace;
  return Array.from({ length: 9 }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; s.scale.setScalar(.65); scene.add(s); return { s, k: i / 9 }; });
})();
const homeSpot = o => onLot(o);
/* ---------- direct interaction with Lucia (only inside the house, or at a club/pub/bar) ---------- */
let luciaHeartT = 0;
let luciaAct = null;

const inHouseOnly = o => !!o && (typeof inHouseAt === 'function' ? inHouseAt(o) : (o.x > HM.x0 && o.x < HM.x1 && o.z > HM.z0 && o.z < HM.z1));
const isSocialVenueName = n => /\b(club|pub|bar)\b/i.test(n || '') && !/\b(salad|barber)\b/i.test(n || '');
function atClubPubBar(o) {
  if (!o) return false;
  if (typeof INNER !== 'undefined' && INNER.on && typeof inner !== 'undefined' && inner && isSocialVenueName(inner.name)) return true;
  if (typeof units !== 'undefined') {
    for (const u of units) {
      if (!['club', 'pub', 'bar'].includes(u.kind)) continue;
      const hx = (u.W || 24) / 2 + 2.5, hz = (u.D || 20) / 2 + 2.5;
      if (Math.abs(o.x - u.cx) <= hx) {
        const z0 = Math.min(u.f, u.f + (u.s || 1) * (u.D || 20)) - 2.5;
        const z1 = Math.max(u.f, u.f + (u.s || 1) * (u.D || 20)) + 2.5;
        if (o.z >= z0 && o.z <= z1) return true;
      }
      if (u.z !== undefined && Math.hypot(o.x - u.cx, o.z - u.z) <= Math.max(hx, hz)) return true;
    }
  }
  if (typeof venues !== 'undefined') {
    for (const v of venues) {
      if (!isSocialVenueName(v.name)) continue;
      if (o.x >= v.x0 - 2.5 && o.x <= v.x1 + 2.5 && o.z >= v.z0 - 2.5 && o.z <= v.z1 + 2.5) return true;
    }
  }
  return false;
}

const LUCIA_LINES = {
  home: [
    'Place feels really cozy with you here.',
    'Want to chill on the couch or soak in the tub?',
    'I love having a quiet moment away from the streets.',
    'Everything feels peaceful when we are home.',
  ],
  club: [
    'This track is great — come dance with me!',
    'Best night out in Saltline, hands down.',
    'Grab a drink and stay right here with me.',
    'I love the neon lights in this place.',
  ],
  compliment: [
    'Stop it, you are making me blush!',
    'You always know how to make me smile.',
    'Right back at you, handsome.',
    'That is the sweetest thing I heard all day.',
  ],
};

function endLuciaAct() {
  if (!luciaAct) return;
  if (P.mesh) { P.mesh.userData.yaw15 = P.yaw; rest15(P.mesh); }
  if (mate && mate.mesh) { mate.mesh.userData.yaw15 = mate.yaw; rest15(mate.mesh); }
  luciaAct = null;
}

let hugStyleIdx15 = 0;
function startLuciaAct(kind) {
  if (!mate || !mate.mesh || !P.mesh) return;
  if (me15) release15();
  if (her15.mode !== 'free') { mate.mesh.userData.yaw15 = mate.yaw; rest15(mate.mesh); her15.mode = 'free'; her15.use = null; }
  const dx = mate.x - P.x, dz = mate.z - P.z;
  const d = Math.hypot(dx, dz) || 1;
  const ux = dx / d, uz = dz / d;
  const midX = (P.x + mate.x) * 0.5, midZ = (P.z + mate.z) * 0.5;
  const hugStyle = kind === 'hug' ? (hugStyleIdx15++ % 5) : 0;
  const gap = kind === 'kiss' ? 0.34 : kind === 'hug' ? (hugStyle === 2 ? 0.48 : hugStyle === 1 ? 0.36 : 0.42) : kind === 'compliment' ? 1.05 : kind === 'highfive' ? 1.12 : kind === 'toast' ? 1.24 : kind === 'dance' ? 1.32 : kind === 'talk' ? 1.36 : 1.5;
  const dur = kind === 'hug' ? (hugStyle === 3 ? 4.0 : 3.5) : kind === 'kiss' ? 2.8 : kind === 'dance' ? 4.0 : kind === 'compliment' ? 2.6 : kind === 'talk' ? 2.8 : kind === 'toast' ? 2.4 : 2.0;
  luciaAct = {
    kind,
    hugStyle,
    t: 0,
    dur,
    chime: false,
    pStart: { x: P.x, y: P.y || 0, z: P.z },
    lStart: { x: mate.x, y: mate.y || 0, z: mate.z },
    pSpot: { x: midX - ux * (gap * 0.5), z: midZ - uz * (gap * 0.5) },
    lSpot: { x: midX + ux * (gap * 0.5), z: midZ + uz * (gap * 0.5) },
    yawP: Math.atan2(ux, uz),
    yawL: Math.atan2(-ux, -uz),
  };
}

function stepLuciaAct(dt) {
  const a = luciaAct;
  if (!a) return;
  if (state !== 'play' || P.car || P.ride || !mate || mate.ride || mate.down > 0 || !edit14.hidden || hurtFx > 0.15 || (a.t > 0.5 && Math.hypot(stick.x, stick.y) > 0.35)) {
    endLuciaAct();
    return;
  }
  a.t += dt;
  const pm = P.mesh, lm = mate.mesh;
  const moveIn = smooth14(clamp(a.t / 0.42, 0, 1));
  const moveOut = smooth14(clamp((a.dur - a.t) / 0.48, 0, 1));
  const k = Math.min(moveIn, moveOut);

  const px = lerp(a.pStart.x, a.pSpot.x, k), pz = lerp(a.pStart.z, a.pSpot.z, k);
  const lx = lerp(a.lStart.x, a.lSpot.x, k), lz = lerp(a.lStart.z, a.lSpot.z, k);
  const py = a.pStart.y, ly = a.lStart.y;
  P.yaw = P.yaw + angDiff(a.yawP, P.yaw) * Math.min(1, dt * 10);
  mate.yaw = mate.yaw + angDiff(a.yawL, mate.yaw) * Math.min(1, dt * 10);
  P.x = px; P.z = pz; mate.x = lx; mate.z = lz;

  pm.rotation.order = 'XYZ'; lm.rotation.order = 'XYZ';
  pm.rotation.set(0, P.yaw, 0); lm.rotation.set(0, mate.yaw, 0);
  pm.position.set(px, py, pz); lm.position.set(lx, ly, lz);
  const [pal, par] = pm.arms, [pll, plr] = pm.legs;
  const [lal, lar] = lm.arms, [lll, llr] = lm.legs;
  pal.rotation.set(0, 0, 0); par.rotation.set(0, 0, 0); pll.rotation.set(0, 0, 0); plr.rotation.set(0, 0, 0);
  lal.rotation.set(0, 0, 0); lar.rotation.set(0, 0, 0); lll.rotation.set(0, 0, 0); llr.rotation.set(0, 0, 0);

  if (a.kind === 'hug') {
    const hs = a.hugStyle || 0;
    if (hs === 0) {
      // 0: Warm slow sway embrace
      const sway = Math.sin(a.t * 2.5) * 0.068 * k;
      pm.rotation.set(0.11 * k, P.yaw, sway);
      lm.rotation.set(0.11 * k, mate.yaw, -sway);
      pal.rotation.set(-1.55 * k, 0.34 * k, -0.32 * k);
      par.rotation.set(-1.55 * k, -0.34 * k, 0.32 * k);
      lal.rotation.set(-1.58 * k, 0.36 * k, -0.34 * k);
      lar.rotation.set(-1.58 * k, -0.36 * k, 0.34 * k);
    } else if (hs === 1) {
      // 1: Tight squeeze lift-off hug
      const lift = Math.sin(clamp((a.t - 0.35) / (a.dur - 0.75), 0, 1) * Math.PI);
      const sq = Math.sin(a.t * 6.0) * 0.03 * lift;
      pm.rotation.set((0.14 + sq) * k, P.yaw, Math.sin(a.t * 3.1) * 0.05 * k);
      lm.rotation.set((0.18 + sq) * k, mate.yaw, -Math.sin(a.t * 3.1) * 0.06 * k);
      lm.position.y = ly + lift * 0.24;
      lll.rotation.set(-0.42 * lift, 0, -0.08 * lift);
      llr.rotation.set(-0.55 * lift, 0, 0.08 * lift);
      pal.rotation.set(-1.35 * k, 0.42 * k, -0.38 * k);
      par.rotation.set(-1.35 * k, -0.42 * k, 0.38 * k);
      lal.rotation.set(-1.72 * k, 0.38 * k, -0.28 * k);
      lar.rotation.set(-1.72 * k, -0.38 * k, 0.28 * k);
    } else if (hs === 2) {
      // 2: Cozy shoulder-wrap side cuddle & head tilt
      const sway = Math.sin(a.t * 2.1) * 0.09 * k;
      pm.rotation.set(0.06 * k, P.yaw + 0.32 * k, sway);
      lm.rotation.set(0.08 * k, mate.yaw - 0.32 * k, -0.14 * k + sway);
      par.rotation.set(-1.45 * k, -0.52 * k, 0.38 * k);
      pal.rotation.set(-0.75 * k, 0.24 * k, -0.16 * k);
      lal.rotation.set(-1.38 * k, 0.44 * k, -0.32 * k);
      lar.rotation.set(-0.92 * k, -0.28 * k, 0.14 * k);
    } else if (hs === 3) {
      // 3: Romantic slow twirl dip hug
      const spin = a.t * 1.45 * k;
      const dip = Math.sin(clamp((a.t - 0.5) / (a.dur - 1.1), 0, 1) * Math.PI);
      const halfG = 0.22;
      const mx = (a.pSpot.x + a.lSpot.x) * 0.5, mz = (a.pSpot.z + a.lSpot.z) * 0.5;
      pm.position.set(mx - Math.sin(P.yaw + spin) * halfG, py, mz - Math.cos(P.yaw + spin) * halfG);
      lm.position.set(mx + Math.sin(P.yaw + spin) * halfG, ly - dip * 0.10, mz + Math.cos(P.yaw + spin) * halfG);
      pm.rotation.set(0.18 * k + 0.14 * dip, P.yaw + spin, 0.05 * Math.sin(a.t * 3));
      lm.rotation.set(-0.18 * dip + 0.08 * k, mate.yaw + spin, -0.08 * dip);
      pal.rotation.set(-1.5 * k, 0.38 * k, -0.3 * k);
      par.rotation.set(-1.5 * k, -0.38 * k, 0.3 * k);
      lal.rotation.set(-1.68 * k, 0.34 * k, -0.25 * k);
      lar.rotation.set(-1.68 * k, -0.34 * k, 0.25 * k);
    } else {
      // 4: Comforting double-pat bear hug
      const pat = Math.abs(Math.sin(a.t * 7.8)) * 0.26 * k;
      const sway = Math.sin(a.t * 3.0) * 0.05 * k;
      pm.rotation.set(0.14 * k, P.yaw, sway);
      lm.rotation.set(0.13 * k, mate.yaw, -sway);
      pal.rotation.set(-1.62 * k, 0.36 * k, -0.34 * k);
      par.rotation.set(-1.62 * k + pat, -0.36 * k, 0.34 * k);
      lal.rotation.set(-1.6 * k + pat * 0.8, 0.36 * k, -0.34 * k);
      lar.rotation.set(-1.6 * k, -0.36 * k, 0.34 * k);
    }
    if (!a.chime && a.t > 0.36) {
      a.chime = true;
      Audio_.tone(440, 0.32, 0.07, 'sine');
      Audio_.tone(554, 0.36, 0.06, 'sine');
      luciaHeartT = Math.max(luciaHeartT, 3.6);
    }
  } else if (a.kind === 'kiss') {
    const sway = Math.sin(a.t * 1.9) * 0.032 * k;
    const lean = Math.sin(clamp((a.t - 0.15) / 2.2, 0, 1) * Math.PI);
    pm.rotation.set(0.16 * k + 0.05 * lean, P.yaw + 0.12 * k, sway);
    lm.rotation.set(0.16 * k + 0.05 * lean, mate.yaw - 0.12 * k, -sway);
    pal.rotation.set(-1.25 * k, 0.28 * k, -0.22 * k);
    par.rotation.set(-1.42 * k, -0.22 * k, 0.18 * k);
    lal.rotation.set(-1.48 * k, 0.24 * k, -0.2 * k);
    lar.rotation.set(-1.48 * k, -0.24 * k, 0.2 * k);
    pm.position.y = py + 0.02 * lean;
    lm.position.y = ly + 0.03 * lean;
    if (!a.chime && a.t > 0.55) {
      a.chime = true;
      Audio_.tone(587, 0.26, 0.08, 'sine');
      Audio_.tone(740, 0.34, 0.07, 'triangle');
      Audio_.tone(880, 0.4, 0.05, 'sine');
      luciaHeartT = 4.0;
    }
  } else if (a.kind === 'compliment') {
    const shy = Math.sin(a.t * 3.6) * 0.08 * k;
    pm.rotation.z = Math.sin(a.t * 2.1) * 0.025 * k;
    lm.rotation.set(0.05 * k, mate.yaw + shy, -shy * 0.8);
    par.rotation.set(-1.15 * k, -0.18 * k, 0.12 * k);
    lal.rotation.set(-1.6 * k, 0.25 * k, -0.14 * k);
    lar.rotation.set(-0.4 * k, 0, 0.14 * k);
    if (!a.chime && a.t > 0.35) { a.chime = true; Audio_.tone(660, 0.18, 0.07, 'sine'); luciaHeartT = 2.6; }
  } else if (a.kind === 'talk') {
    const gp = Math.sin(a.t * 6.4), gl = Math.sin(a.t * 5.6 + 1.4);
    pm.rotation.z = Math.sin(a.t * 2.8) * 0.03 * k;
    lm.rotation.z = Math.sin(a.t * 2.5 + 1.0) * 0.035 * k;
    pal.rotation.set((-0.75 + gp * 0.35) * k, 0, -0.1 * k);
    par.rotation.set((-0.55 - gp * 0.32) * k, 0, 0.1 * k);
    lal.rotation.set((-0.65 - gl * 0.36) * k, 0, -0.12 * k);
    lar.rotation.set((-0.78 + gl * 0.34) * k, 0, 0.12 * k);
  } else if (a.kind === 'highfive') {
    const clap = Math.sin(clamp(a.t / 1.1, 0, 1) * Math.PI);
    const hop = a.t > 0.45 && a.t < 0.85 ? Math.sin((a.t - 0.45) / 0.4 * Math.PI) * 0.14 : 0;
    pm.position.y = py + hop; lm.position.y = ly + hop;
    par.rotation.set(-2.25 * clap, 0, 0.18 * clap);
    lar.rotation.set(-2.25 * clap, 0, 0.18 * clap);
    pal.rotation.set(-0.25 * clap, 0, -0.1); lal.rotation.set(-0.25 * clap, 0, -0.1);
    if (!a.chime && a.t > 0.52) {
      a.chime = true;
      Audio_.noise(0.06, 0.3, 1800);
      luciaHeartT = 1.6;
    }
  } else if (a.kind === 'wave') {
    const wv = Math.sin(a.t * 14) * 0.32 * k;
    par.rotation.set(-2.5 * k, 0, 0.38 * k + wv);
    lar.rotation.set(-2.5 * k, 0, 0.38 * k - wv);
  } else if (a.kind === 'dance') {
    const beat = a.t * 7.2;
    const bounce = Math.abs(Math.sin(beat)) * 0.12 * k;
    const sway = Math.sin(beat * 0.5) * 0.16 * k;
    pm.position.y = py + bounce; lm.position.y = ly + bounce;
    pm.rotation.z = sway; lm.rotation.z = -sway;
    pm.rotation.y = P.yaw + Math.sin(beat * 0.5) * 0.25 * k;
    lm.rotation.y = mate.yaw - Math.sin(beat * 0.5) * 0.25 * k;
    pal.rotation.set((-1.5 + Math.sin(beat) * 0.55) * k, 0, -0.25 * k);
    par.rotation.set((-1.5 - Math.sin(beat) * 0.55) * k, 0, 0.25 * k);
    lal.rotation.set((-1.5 - Math.sin(beat) * 0.55) * k, 0, -0.25 * k);
    lar.rotation.set((-1.5 + Math.sin(beat) * 0.55) * k, 0, 0.25 * k);
    pll.rotation.x = Math.sin(beat) * 0.28 * k; plr.rotation.x = -Math.sin(beat) * 0.28 * k;
    lll.rotation.x = -Math.sin(beat) * 0.28 * k; llr.rotation.x = Math.sin(beat) * 0.28 * k;
  } else if (a.kind === 'toast') {
    const lift = Math.sin(clamp(a.t / 1.5, 0, 1) * Math.PI);
    par.rotation.set(-1.75 * lift, -0.15 * lift, 0.12 * lift);
    lar.rotation.set(-1.75 * lift, -0.15 * lift, 0.12 * lift);
    pm.position.y = py + lift * 0.06; lm.position.y = ly + lift * 0.06;
    if (!a.chime && a.t > 0.72) {
      a.chime = true;
      Audio_.tone(1680, 0.18, 0.09, 'triangle');
      Audio_.tone(2120, 0.16, 0.06, 'sine');
      luciaHeartT = 1.8;
    }
  }

  if (a.t >= a.dur) {
    endLuciaAct();
  }
}

async function talkToLucia() {
  if (!mate || state !== 'play') return;
  const atHome = inHouseOnly(P);
  const atVenue = atClubPubBar(P);
  if (!atHome && !atVenue) return;
  const id = mate.id || 'lucia';
  const pts = Math.round((save.partners && save.partners[id]) || 0);
  const lv = typeof level === 'function' ? level(id) : 1;
  const mood = atVenue ? 'Happy & dancing over the music' : lv >= 3 ? 'In love · totally relaxed at home' : 'Warm & smiling at you';
  const opts = atVenue
    ? [
        ['Talk', 'talk', 'Catch up together (+15 bond)'],
        ['Give a Hug', 'hug', 'Pull her in close (+30 bond)'],
        ['Share a Kiss', 'kiss', 'Romantic moment (+40 bond)'],
        ['Compliment', 'compliment', 'Make her smile (+22 bond)'],
        ['Dance Together', 'dance', 'Move to the beat (+25 bond)'],
        ['Cheers / Toast', 'toast', 'Raise a glass (+20 bond)'],
        ['High-Five', 'highfive', 'Playful clap (+18 bond)'],
        ['Close', null],
      ]
    : [
        ['Talk', 'talk', 'Sweet conversation (+15 bond)'],
        ['Give a Hug', 'hug', 'Warm tight embrace (+30 bond)'],
        ['Share a Kiss', 'kiss', 'Romantic kiss (+40 bond)'],
        ['Compliment', 'compliment', 'Make her blush (+22 bond)'],
        ['Dance Together', 'dance', 'Slow groove at home (+25 bond)'],
        ['High-Five', 'highfive', 'Playful jump clap (+18 bond)'],
        [mate.order === 'hold' ? 'Follow Me' : 'Relax Here', 'toggle', mate.order === 'hold' ? 'Walk with me again' : 'Stay cozy right here'],
        ['Close', null],
      ];
  const choice = await dialog.ask(
    `Lucia · Bond Lv.${lv} (${pts})`,
    mood,
    opts
  );
  if (!choice) return;
  if (choice === 'talk') {
    bond(15);
    startLuciaAct('talk');
    say('Lucia', pick(atVenue ? LUCIA_LINES.club : LUCIA_LINES.home));
  } else if (choice === 'hug') {
    bond(30);
    luciaHeartT = 3.6;
    startLuciaAct('hug');
    say('Lucia', 'Aww, come here.');
    banner('Lucia', 'Shared a warm hug', '#ff5d8f', 2.2);
  } else if (choice === 'kiss') {
    bond(40);
    luciaHeartT = 4.2;
    startLuciaAct('kiss');
    say('Lucia', 'Come a little closer...');
    banner('Lucia', 'Shared a kiss', '#ff5d8f', 2.4);
  } else if (choice === 'compliment') {
    bond(22);
    luciaHeartT = 2.6;
    startLuciaAct('compliment');
    say('Lucia', pick(LUCIA_LINES.compliment));
    banner('Lucia', 'She loved that!', '#ff92b6', 1.9);
  } else if (choice === 'highfive') {
    bond(18);
    startLuciaAct('highfive');
    say('Lucia', 'Up top!');
    banner('Lucia', 'High-five!', '#3fe0c5', 1.6);
  } else if (choice === 'dance') {
    bond(25);
    luciaHeartT = 3.8;
    startLuciaAct('dance');
    say('Lucia', atVenue ? 'Love this beat!' : 'Dance with me right here!');
    banner('Lucia', 'Dancing together', '#ff5d8f', 2.2);
  } else if (choice === 'toast') {
    bond(20);
    startLuciaAct('toast');
    say('Lucia', 'Cheers to us!');
    banner('Lucia', 'Cheers!', '#ffd166', 1.8);
  } else if (choice === 'toggle') {
    if (mate.order === 'hold') {
      mate.order = 'follow';
      say('Lucia', 'Right behind you.');
    } else {
      mate.order = 'hold'; mate.hx = mate.x; mate.hz = mate.z;
      say('Lucia', 'I will hang out right here for a bit.');
    }
  }
}

const _updateContextLucia = updateContext;
updateContext = () => {
  _updateContextLucia();
  if (ctxNow || luciaAct || state !== 'play' || P.car || P.ride || !edit14.hidden || !mate || mate.ride || mate.down > 0) return;
  const allowed = inHouseOnly(P) || atClubPubBar(P);
  if (!allowed) return;
  if (Math.hypot(mate.x - P.x, mate.z - P.z) < 3.6 && Math.abs((mate.y || 0) - (P.y || 0)) < 1.8) {
    ctxNow = { label: `Talk to ${PARTNERS[mate.id] ? PARTNERS[mate.id].name : 'Lucia'}`, run: talkToLucia };
    ctxBtn.hidden = false;
    if (ctxBtn.textContent !== ctxNow.label) ctxBtn.textContent = ctxNow.label;
  }
};

const _updatePlayer15 = updatePlayer;
updatePlayer = dt => {
  /* while inside a home station enter/active/exit sequence, choreography owns player transform */
  if (me15 && state === 'play' && !P.car && !P.ride && !INNER.on) {
    /* in Free Look the thumbstick turns the camera instead of getting you up */
    if (me15.phase !== 'exit' && (me15.phase === 'active' || me15.pt > .35) && Math.hypot(stick.x, stick.y) > .42 && !freeLook15) {
      release15();
    }
    P.vx = P.vz = P.vy = 0;
    return;
  }
  _updatePlayer15(dt);
};

function stepHomeRoute15(h, dt, goalFallback) {
  if (!h.route || !h.route.length) {
    if (goalFallback) h.route = [{ x: goalFallback.x, y: goalFallback.y || 0, z: goalFallback.z }];
    else return { done: true, moved: 0 };
  }
  const wp = h.route[0];
  const dx = wp.x - mate.x, dz = wp.z - mate.z, d = Math.hypot(dx, dz);
  const last = h.route.length === 1;
  const reachR = last ? .38 : .72;

  if (d <= reachR) {
    if (last) return { done: true, moved: 0 };
    h.route.shift();
    return { done: false, moved: 0 };
  }

  const was = { x: mate.x, z: mate.z };
  /* gentle ease-in acceleration & ease-out deceleration approaching final point */
  const maxSpd = last ? Math.min(2.15, Math.max(.65, d * 1.35)) : 2.35;
  const ramp = clamp(h.t * 1.8, .35, 1);
  const spd = maxSpd * ramp;
  const s = Math.min(d, spd * dt);
  let ang = Math.atan2(dx, dz);
  if (h.steerT > 0) {
    h.steerT -= dt;
    ang += h.steerDir * .85;
  }
  mate.x += Math.sin(ang) * s;
  mate.z += Math.cos(ang) * s;
  const nearDoor = Math.abs(mate.x - HM.cx) < 3.2 && Math.abs(mate.z - HM.z0) < 4.5 && (mate.y || 0) < 2.2;
  if (typeof doorMate !== 'undefined') doorMate = nearDoor;
  if (nearDoor && Math.abs(mate.z - HM.z0) < 2.1 && Math.abs(mate.x - HM.cx) < 2.2 && Math.abs(wp.z - HM.z0) < 3.2) {
    mate.x = lerp(mate.x, HM.cx, Math.min(1, dt * 4.5));
  }
  collide(mate, .26);

  /* smooth floor & stair height interpolation so Lucia walks cleanly up/down stairs */
  const inH = inHouseAt(mate);
  if (!inH) {
    mate.y = 0;
  } else if (onStairs15(mate.x, mate.z)) {
    const sy = stairYAt15(mate.z);
    mate.y = lerp(mate.y || 0, sy, Math.min(1, dt * 8));
  } else {
    mate.y = lerp(mate.y || 0, wp.y || 0, Math.min(1, dt * 5));
  }

  const moved = Math.hypot(mate.x - was.x, mate.z - was.z);
  if (moved < s * .38) {
    h.stuck += dt;
    if (h.steerT <= 0) { h.steerT = .6; h.steerDir = -h.steerDir; }
    /* gently glide past the doorway frame or inner obstacle when closing in or called inside */
    if ((h.stuck > .65 && nearDoor && Math.abs(mate.z - HM.z0) < 2.6 && Math.abs(mate.x - HM.cx) < 2.4) || (h.stuck > 1.15 && (last || h.called))) {
      const f = Math.min(1, dt * 2.4);
      mate.x = lerp(mate.x, wp.x, f);
      mate.z = lerp(mate.z, wp.z, f);
    }
  } else {
    h.stuck = Math.max(0, h.stuck - dt * .65);
  }
  const moveYaw = moved > .004 ? Math.atan2(mate.x - was.x, mate.z - was.z) : ang;
  mate.yaw += angDiff(moveYaw, mate.yaw) * Math.min(1, dt * 7.5);
  mate.mesh.position.set(mate.x, mate.y || 0, mate.z);
  mate.mesh.rotation.order = 'XYZ';
  mate.mesh.rotation.set(0, mate.yaw, 0);
  animate(mate, dt, moved / Math.max(dt, .001), false);
  return { done: false, moved };
}

function updatePlayHome(dt) {
  const free = state === 'play' && !P.car && !P.ride && !INNER.on;
  if (!free) {
    if (me15 || her15.mode !== 'free') release15(true);
    bar15.hidden = true;
    for (const h of hearts15) h.s.visible = false;
    return;
  }

  /* find nearest usable station */
  near15 = null; nearSpec15 = null;
  if (!me15) {
    const tx = P.x + Math.sin(P.yaw) * .95, tz = P.z + Math.cos(P.yaw) * .95, floor = P.y > 2 ? 4 : 0;
    let bd = 2.4;
    for (const q of [...placedG, ...benches15]) {
      const p = q.p;
      if (!USE15[p.id] || Math.abs(p.y - floor) > 1 || Math.abs(p.x - P.x) > 6 || Math.abs(p.z - P.z) > 6) continue;
      const d = Math.hypot(p.x - tx, p.z - tz);
      if (d < bd) { bd = d; near15 = p; }
    }
    if (near15) nearSpec15 = resolveHomePair15(near15);
  }

  const h = her15, m = mate && mate.mesh;
  const luciaPaired = !!(me15 && me15.phase !== 'exit' && h.spec && h.spec.p === me15.p && (h.mode === 'enter' || h.mode === 'use'));
  const luciaActiveWithMe = !!(luciaPaired && h.mode === 'use');

  /* update player multi-phase choreography: enter -> active -> exit */
  if (me15) {
    const pose = me15.pose;
    me15.t += dt;
    me15.pt += dt;
    const lookPt = luciaPaired && mate ? { x: mate.x, z: mate.z } : null;

    if (me15.phase === 'enter') {
      const dur = pose.enterDur;
      const u = clamp(me15.pt / dur, 0, 1);
      const walkEnd = pose.mode === 'cuddle' ? .28 : .4;
      if (u < walkEnd) {
        /* step smoothly from standing spot to station approach & align yaw */
        const k = smooth14(u / walkEnd);
        const x = lerp(me15.start.x, pose.approach.x, k);
        const z = lerp(me15.start.z, pose.approach.z, k);
        const y = lerp(me15.start.y, pose.baseY, k);
        const turnYaw = Math.atan2(pose.approach.x - me15.start.x, pose.approach.z - me15.start.z);
        const targetYaw = Math.hypot(pose.approach.x - me15.start.x, pose.approach.z - me15.start.z) > .25 ? turnYaw : pose.yaw;
        P.yaw = me15.start.yaw + angDiff(targetYaw, me15.start.yaw) * k;
        P.x = x; P.z = z; P.y = y;
        P.mesh.position.set(x, y, z);
        P.mesh.rotation.order = 'XYZ';
        P.mesh.rotation.set(0, P.yaw, 0);
        animate({ mesh: P.mesh, phase: me15.t * 4.5 }, dt, 2.0, false);
      } else {
        const k = (u - walkEnd) / (1 - walkEnd);
        const r = applyStationPose15(P.mesh, pose, false, me15.t, k, 0, false, null);
        P.x = r.x; P.y = r.y; P.z = r.z; P.yaw = r.yaw;
      }
      if (u >= 1) {
        me15.phase = 'active';
        me15.pt = 0;
      }
    } else if (me15.phase === 'active') {
      const cuddle = me15.spec.mode === 'cuddle' && luciaActiveWithMe && h.t > 1.2;
      me15.roll = lerp(me15.roll, cuddle ? -.52 : 0, Math.min(1, dt * 1.8));
      const r = applyStationPose15(P.mesh, pose, false, me15.t, 1, me15.roll, luciaActiveWithMe, lookPt);
      P.x = r.x; P.y = r.y; P.z = r.z; P.yaw = r.yaw;
    } else if (me15.phase === 'exit') {
      const dur = pose.exitDur;
      const u = clamp(me15.pt / dur, 0, 1);
      if (u < .72) {
        /* reverse smoothly out of station pose back to standing */
        const k = 1 - u / .72;
        const r = applyStationPose15(P.mesh, pose, false, me15.t, k, me15.roll * k, false, null);
        P.x = r.x; P.y = r.y; P.z = r.z; P.yaw = r.yaw;
      } else {
        /* settle & step calmly to safe standing spot */
        const k = smooth14((u - .72) / .28);
        const x = lerp(pose.approach.x, me15.exitTo.x, k);
        const z = lerp(pose.approach.z, me15.exitTo.z, k);
        P.x = x; P.z = z; P.y = pose.baseY;
        P.mesh.position.set(x, P.y, z);
        P.mesh.rotation.order = 'XYZ';
        P.mesh.rotation.set(0, pose.yaw, 0);
        const [al, ar] = P.mesh.arms, [ll, lr] = P.mesh.legs;
        al.rotation.set(0, 0, 0); ar.rotation.set(0, 0, 0);
        ll.rotation.set(0, 0, 0); lr.rotation.set(0, 0, 0);
      }
      if (u >= 1) {
        P.x = me15.exitTo.x; P.z = me15.exitTo.z; P.y = me15.pose.baseY;
        P.mesh.position.set(P.x, P.y, P.z);
        P.mesh.userData.yaw15 = P.yaw;
        rest15(P.mesh);
        me15 = null;
      }
    }
  }

  /* Lucia: smooth home navigation, enter, synchronized partner use, staggered exit & walk-away */
  const atHouse = mate && !mate.ride && mate.order === 'follow' && !(mate.down > 0) && (homeSpot(P) || h.called || h.mode === 'exit' || h.mode === 'leave');
  if (!atHouse) {
    if (h.mode !== 'free' && m) rest15(m);
    her15 = { mode: 'free', t: 3, use: null, spec: null, route: [] };
  } else if (h.mode === 'free') {
    const insideHouse = inHouseAt(mate);
    const pInside = inHouseAt(P);
    const pFloor = pInside && P.y > 2 ? 4 : 0;
    const floor = insideHouse ? (mate.y > 2 ? 4 : 0) : 0;
    const distP = Math.hypot(P.x - mate.x, P.z - mate.z);
    const wantY = !insideHouse ? 0 : (pInside ? pFloor : 0);
    if (m) {
      if (!insideHouse) mate.y = 0;
      else if (onStairs15(mate.x, mate.z)) mate.y = lerp(mate.y || 0, stairYAt15(mate.z), Math.min(1, dt * 6));
      else mate.y = lerp(mate.y || 0, wantY, Math.min(1, dt * 4));
      if (Math.abs(mate.y) < .05) mate.y = 0;
      if (distP < 5 && Math.abs(pFloor - floor) < 1) {
        const wantYaw = Math.atan2(P.x - mate.x, P.z - mate.z);
        mate.yaw += angDiff(wantYaw, mate.yaw) * Math.min(1, dt * 3.5);
      }
      m.position.set(mate.x, mate.y || 0, mate.z);
      m.rotation.order = 'XYZ';
      m.rotation.set(0, mate.yaw, 0);
      animate(mate, dt, 0, false);
    }
    if ((h.t -= dt) <= 0 && !me15) {
      const inn = insideHouse;
      const list = placedG.filter(q =>
        USE15[q.p.id] &&
        Math.abs(q.p.y - (inn ? wantY : 0)) < 1 &&
        inHouseAt(q.p) === inn &&
        (inn || q.p.y < 1) &&
        Math.hypot(q.p.x - mate.x, q.p.z - mate.z) > 1.4 &&
        Math.hypot(q.p.x - mate.x, q.p.z - mate.z) < 12 &&
        q.p.id !== 'bed' && q.p.id !== 'bathtub'
      );
      h.t = rand(4.5, 8.0);
      if (list.length) {
        const spec = resolveHomePair15(pick(list).p);
        const pose = stationPoses15(spec, true);
        h.mode = 'go';
        h.use = pose.targetP;
        h.spec = spec;
        h.pose = pose;
        h.route = planHomeRoute15(mate, pose.approach);
        h.called = false;
        h.stuck = 0;
        h.t = 0;
        h.steerT = 0;
        h.steerDir = Math.random() < .5 ? 1 : -1;
      }
    }
  } else if (h.mode === 'go') {
    h.t += dt;
    /* if player leaves before Lucia arrives, smoothly redirect her to leave */
    if (h.called && (!me15 || me15.phase === 'exit')) {
      beginLuciaExit15(0);
    } else {
      const res = stepHomeRoute15(h, dt, h.pose && h.pose.approach);
      if (res.done) {
        h.mode = 'enter';
        h.phaseT = 0;
        h.t = 0;
        h.roll = 0;
        h.start = { x: mate.x, y: mate.y || 0, z: mate.z, yaw: mate.yaw };
        h.left = h.called ? 1e9 : rand(9, 16);
      } else if ((!h.called && (h.stuck > 2.8 || h.t >= 20)) || (h.called && h.t >= 45)) {
        /* never teleport or freeze — gracefully pause nearby */
        if (typeof doorMate !== 'undefined') doorMate = false;
        h.mode = 'free'; h.use = null; h.spec = null; h.called = false; h.t = rand(2.5, 4.5);
      }
    }
  } else if (h.mode === 'enter') {
    h.t += dt;
    h.phaseT += dt;
    const pose = h.pose || stationPoses15(h.spec || resolveHomePair15(h.use), true);
    const u = clamp(h.phaseT / pose.enterDur, 0, 1);
    if (u < .35) {
      const k = smooth14(u / .35);
      const x = lerp(h.start.x, pose.approach.x, k);
      const z = lerp(h.start.z, pose.approach.z, k);
      const y = lerp(h.start.y, pose.baseY, k);
      mate.yaw = h.start.yaw + angDiff(pose.yaw, h.start.yaw) * k;
      mate.x = x; mate.y = y; mate.z = z;
      m.position.set(x, y, z);
      m.rotation.order = 'XYZ';
      m.rotation.set(0, mate.yaw, 0);
      animate(mate, dt, 1.5, false);
    } else {
      const k = (u - .35) / .65;
      const r = applyStationPose15(m, pose, true, h.t, k, 0, false, null);
      mate.x = r.x; mate.y = r.y; mate.z = r.z; mate.yaw = r.yaw;
    }
    if (u >= 1) {
      h.mode = 'use';
      h.t = 0;
      if (h.called && h.spec && h.spec.mode === 'cuddle') banner('', 'Lucia cuddles up', '#ff5d8f', 2.4);
      else if (h.called && h.spec && h.spec.mode === 'watch_tv') banner('', 'Watching together', '#3fe0c5', 2.0);
      else if (h.called && h.spec && h.spec.mode === 'dine') banner('', 'Dining together', '#3fe0c5', 2.0);
    }
  } else if (h.mode === 'use') {
    h.t += dt;
    const pose = h.pose || stationPoses15(h.spec || resolveHomePair15(h.use), true);
    const isPaired = !!(me15 && me15.phase === 'active' && h.spec && h.spec.p === me15.p);
    const cuddle = h.spec && h.spec.mode === 'cuddle' && h.t > .9;
    h.roll = lerp(h.roll, cuddle ? 1.28 : 0, Math.min(1, dt * 1.6));
    const lookPt = isPaired ? { x: P.x, z: P.z } : null;
    const r = applyStationPose15(m, pose, true, h.t + 1.3, 1, h.roll, isPaired, lookPt);
    mate.x = r.x; mate.y = r.y; mate.z = r.z; mate.yaw = r.yaw;
    if (!h.called && (h.left -= dt) <= 0) {
      beginLuciaExit15(0);
    }
  } else if (h.mode === 'exit') {
    /* brief human stagger so Lucia reacts right after you start getting up */
    if (h.leaveDelay > 0) {
      h.leaveDelay -= dt;
      h.t += dt;
      const pose = h.pose;
      if (pose) {
        const r = applyStationPose15(m, pose, true, h.t + 1.3, 1, h.roll, false, null);
        mate.x = r.x; mate.y = r.y; mate.z = r.z;
      }
    } else {
      h.phaseT += dt;
      const pose = h.pose;
      if (!pose) {
        h.mode = 'free'; h.use = null; h.spec = null; h.t = 3;
      } else {
        const u = clamp(h.phaseT / pose.exitDur, 0, 1);
        const k = 1 - u;
        const r = applyStationPose15(m, pose, true, h.t + 1.3, k, h.roll * k, false, null);
        mate.x = r.x; mate.y = r.y; mate.z = r.z; mate.yaw = r.yaw;
        if (u >= 1) {
          mate.x = pose.approach.x; mate.z = pose.approach.z; mate.y = pose.baseY;
          m.position.set(mate.x, mate.y, mate.z);
          m.userData.yaw15 = mate.yaw;
          rest15(m);
          /* now Lucia calmly walks away from the station */
          h.mode = 'leave';
          h.t = 0;
          h.stuck = 0;
          h.steerT = 0;
          h.leaveGoal = pickLeaveSpot15(mate, h.spec && h.spec.p);
          h.route = planHomeRoute15(mate, h.leaveGoal);
          h.use = null;
          h.spec = null;
        }
      }
    }
  } else if (h.mode === 'leave') {
    h.t += dt;
    const res = stepHomeRoute15(h, dt, h.leaveGoal);
    if (res.done || h.stuck > 2.0 || h.t > 10) {
      h.mode = 'free';
      h.use = null;
      h.spec = null;
      h.route = [];
      h.t = rand(4.5, 7.5);
    }
  }

  /* warm rising steam over the bathtub when soaking */
  const soaking = !!(me15 && me15.phase !== 'exit' && me15.spec.mode === 'soak');
  for (const q of steam15) {
    q.s.visible = soaking; if (!soaking) continue;
    q.k = (q.k + dt * .28) % 1;
    const c = local15(me15.p, Math.sin(q.k * 6.5 + q.s.id) * .8, Math.cos(q.k * 4.5 + q.s.id) * .35);
    q.s.position.set(c.x, me15.p.y + .95 + q.k * 1.15, c.z);
    q.s.scale.setScalar(.48 + q.k * .65);
    q.s.material.opacity = Math.sin(q.k * Math.PI) * .45;
  }

  /* hearts over a cuddle, toast, kiss, hug, or compliment interaction */
  const love = me15 && me15.phase === 'active' && me15.spec.mode === 'cuddle' && h.mode === 'use' && h.spec && h.spec.p === me15.p && h.t > 1.2;
  if (luciaHeartT > 0) luciaHeartT -= dt;
  const showHearts = love || (luciaHeartT > 0 && !!mate);
  for (const q of hearts15) {
    q.s.visible = !!showHearts; if (!showHearts) continue;
    q.k = (q.k + dt * .35) % 1;
    const c = love ? local15(me15.p, Math.sin(q.k * 9) * .3, .55) : { x: (P.x + mate.x) * .5 + Math.sin(q.k * 9) * .3, z: (P.z + mate.z) * .5 + Math.cos(q.k * 6) * .12 };
    const hy = love ? me15.p.y : (mate.y || 0);
    q.s.position.set(c.x, hy + 1.55 + q.k * 1.1, c.z); q.s.material.opacity = 1 - q.k;
  }
  if (m && m.gun) m.gun.visible = !homeSpot(mate);

  /* station button bar */
  const editing = !edit14.hidden, show = !editing && (me15 || near15);
  bar15.hidden = !show;
  if (show) {
    const [use, call, up] = bar15.children;
    const exiting = !!(me15 && me15.phase === 'exit');
    use.hidden = !!me15;
    call.hidden = !me15 || exiting || (h.called && (h.mode === 'go' || h.mode === 'enter' || h.mode === 'use'));
    up.hidden = !me15 || exiting;
    if (me15) {
      const t = /sit|lie/.test(me15.pose.kind) ? 'Get up' : 'Stop';
      if (up.textContent !== t) up.textContent = t;
    }
    if (near15) {
      const t = nearSpec15 ? nearSpec15.label : USE15[near15.id][0];
      if (use.textContent !== t) use.textContent = t;
    }
  }
}

const _updatePartner15 = updatePartner;
updatePartner = dt => {
  if (!mate) {
    if (typeof doorMate !== 'undefined') doorMate = false;
    return _updatePartner15(dt);
  }
  if (her15.mode === 'free' && typeof doorMate !== 'undefined') {
    doorMate = !mate.ride && (mate.y || 0) < 2.2 && Math.abs(mate.x - HM.cx) < 3.4 && Math.abs(mate.z - HM.z0) < 4.2;
  }
  if (luciaAct || her15.mode !== 'free') {
    const x = mate.x, z = mate.z, y = mate.y, yaw = mate.yaw;
    _updatePartner15(dt);
    if (mate && !mate.ride) { mate.x = x; mate.z = z; mate.y = y; mate.yaw = yaw; }
    return;
  }
  /* when relaxing on the home lot or crossing the front door to follow, route cleanly through gate & doorway */
  if (!P.car && !P.ride && !mate.ride && !wanted && mate.order === 'follow' && !(mate.down > 0)) {
    const pIn = inHouseAt(P), mIn = inHouseAt(mate);
    const pHome = homeSpot(P), mHome = homeSpot(mate);
    if (pIn !== mIn && Math.hypot(mate.x - HM.cx, mate.z - HM.z0) < 60) {
      let tx = HM.cx, tz = pIn ? HM.z0 + 2.3 : HM.z0 - 2.6;
      if (!mIn && !mHome) {
        tx = HM.cx;
        tz = mate.z < HM.lot.z0 - .5 ? HM.lot.z0 + 1.8 : HM.lot.z0 - 2.0;
      } else if (!mIn && mate.z > HM.z0 - .2 && (mate.x < HM.x0 || mate.x > HM.x1)) {
        tx = mate.x < HM.cx ? HM.x0 - 1.8 : HM.x1 + 1.8;
        tz = HM.z0 - 2.6;
      } else if (mIn && (mate.y || 0) > 1.2) {
        const sx = stairCenter15();
        tx = sx;
        tz = onStairs15(mate.x, mate.z) ? HM.cz - 5.3 : HM.cz + 4.9;
      } else if (mIn && mate.z > HM.z0 + 1.2 && Math.abs(mate.x - HM.cx) > 1.15) {
        tx = HM.cx;
        tz = HM.z0 + 2.3;
      } else if (!mIn && mate.z < HM.z0 - 1.2 && Math.abs(mate.x - HM.cx) > 1.15) {
        tx = HM.cx;
        tz = HM.z0 - 2.6;
      }
      if (typeof doorMate !== 'undefined' && Math.abs(mate.x - HM.cx) < 3.4 && Math.abs(mate.z - HM.z0) < 4.5 && (mate.y || 0) < 2.2) {
        doorMate = true;
      }
      const dx = tx - mate.x, dz = tz - mate.z, d = Math.hypot(dx, dz), spd = 2.6;
      const ang = d > .05 ? Math.atan2(dx, dz) : mate.yaw;
      if (Math.abs(mate.x - HM.cx) < 1.8 && Math.abs(mate.z - HM.z0) < 2.6 && (mate.y || 0) < 2.2) {
        mate.x = lerp(mate.x, HM.cx, Math.min(1, dt * 4.5));
      }
      if (d > .05) {
        mate.x += Math.sin(ang) * Math.min(d, spd * dt);
        mate.z += Math.cos(ang) * Math.min(d, spd * dt);
      }
      collide(mate, .28);
      if (!inHouseAt(mate)) mate.y = 0;
      else if (onStairs15(mate.x, mate.z)) mate.y = lerp(mate.y || 0, stairYAt15(mate.z), Math.min(1, dt * 8));
      else if (Math.abs(mate.y || 0) < .4) mate.y = 0;
      mate.yaw += angDiff(ang, mate.yaw) * Math.min(1, dt * 6.5);
      if (mate.mesh) { mate.mesh.position.set(mate.x, mate.y || 0, mate.z); mate.mesh.rotation.set(0, mate.yaw, 0); animate(mate, dt, spd, false); }
      return;
    }
    if (pHome && mHome) {
      if (!mIn) mate.y = 0;
      const d = Math.hypot(P.x - mate.x, P.z - mate.z);
      if (d < 10) {
        if (mate.mesh) mate.mesh.position.y = mate.y || 0;
        return;
      }
      const ang = Math.atan2(P.x - mate.x, P.z - mate.z), spd = 2.4;
      mate.x += Math.sin(ang) * spd * dt;
      mate.z += Math.cos(ang) * spd * dt;
      collide(mate, .3);
      if (!inHouseAt(mate)) mate.y = 0;
      mate.yaw += angDiff(ang, mate.yaw) * Math.min(1, dt * 6);
      if (mate.mesh) { mate.mesh.position.set(mate.x, mate.y || 0, mate.z); mate.mesh.rotation.set(0, mate.yaw, 0); animate(mate, dt, spd, false); }
      return;
    }
  }
  if (!inHouseAt(mate)) mate.y = 0;
  _updatePartner15(dt);
};

/* ---------- smooth slow rotating cinematic camera cutscenes ---------- */
const _updateCamera15 = updateCamera;
let camK15 = 0, camOrbitT15 = 0, camSpec15 = null, camDir15 = 1, camJoinK15 = 0;
const camTargetPos15 = new T.Vector3(), camTargetLook15 = new T.Vector3(), camSmoothLook15 = new T.Vector3(), camCurLook15 = new T.Vector3(), camOutFov15 = 68;
updateCamera = dt => {
  _updateCamera15(dt);
  const romanticAct = luciaAct && (luciaAct.kind === 'hug' || luciaAct.kind === 'kiss') && mate;
  if (romanticAct) {
    const midX = (P.x + mate.x) * .5, midZ = (P.z + mate.z) * .5, midY = (P.y || 0) + 1.28;
    const sideAng = luciaAct.yawP + Math.PI * .5 + Math.sin(luciaAct.t * .55) * .28;
    const dist = luciaAct.kind === 'kiss' ? 2.35 : 2.65;
    let cx = midX + Math.sin(sideAng) * dist, cz = midZ + Math.cos(sideAng) * dist, cy = midY + .38;
    if (inHouseOnly(P)) {
      cx = clamp(cx, HM.x0 + .6, HM.x1 - .6);
      cz = clamp(cz, HM.z0 + .6, HM.z1 - .6);
    }
    const ease = smooth14(Math.min(clamp(luciaAct.t / .45, 0, 1), clamp((luciaAct.dur - luciaAct.t) / .45, 0, 1)));
    camTargetPos15.set(cx, cy, cz);
    camTargetLook15.set(midX, midY, midZ);
    camera.position.lerp(camTargetPos15, ease * .88);
    camCurLook15.set(0, 0, -1).applyQuaternion(camera.quaternion).multiplyScalar(dist).add(camera.position);
    camSmoothLook15.copy(camCurLook15).lerp(camTargetLook15, ease * .92);
    camera.lookAt(camSmoothLook15);
    return;
  }
  const active = !!(me15 && me15.phase !== 'exit');
  if (me15) {
    camSpec15 = me15.spec;
    camDir15 = me15.camOrbitDir || 1;
  }
  /* silky slower blend in, smooth gentle release on exit */
  const rate = active ? dt * .95 : (me15 && me15.phase === 'exit' ? -dt * 1.15 : -dt * 1.65);
  camK15 = clamp(camK15 + rate, 0, 1);
  if (camK15 <= .001 || !camSpec15) {
    camOrbitT15 = 0;
    camJoinK15 = 0;
    if (freeLook15) setFreeLook15(false);
    return;
  }
  if (!active && freeLook15) setFreeLook15(false);

  const spec = camSpec15, p = spec.p;
  if (!freeLook15) {
    camOrbitT15 += dt;
    camAutoAngleT15 += dt;
    if (active && camAutoAngleT15 > 9.5) {
      camAutoAngleT15 = 0;
      const nAng = CAM_ALTS15[spec.mode] ? CAM_ALTS15[spec.mode].length : 3;
      camAngleIdx15 = (camAngleIdx15 + 1) % nAng;
    }
  }
  const cfg = getCamSpec15(spec.mode);
  const withHer = !!(mate && her15.spec && her15.spec.p === p && (her15.mode === 'go' && Math.hypot(mate.x - p.x, mate.z - p.z) < 5.2 || her15.mode === 'enter' || her15.mode === 'use'));
  camJoinK15 = lerp(camJoinK15, withHer ? 1 : 0, Math.min(1, dt * 1.8));

  /* frame midpoint between Rook and Lucia (or table/TV center) so both sit comfortably in shot */
  const anchor = (spec.mode === 'dine' && spec.pairTable) ? spec.pairTable : p;
  let lx = anchor.x, lz = anchor.z;
  if (!freeLook15 && spec.mode === 'watch_tv' && spec.focusP) {
    lx = lerp(p.x, spec.focusP.x, .28);
    lz = lerp(p.z, spec.focusP.z, .28);
  }
  if (withHer && mate) {
    const midX = (P.x + mate.x) * .5, midZ = (P.z + mate.z) * .5;
    lx = lerp(lx, midX, camJoinK15 * .58);
    lz = lerp(lz, midZ, camJoinK15 * .58);
  }
  const ly = (p.y || 0) + cfg.lookY;

  let cx, cy, cz, dist;
  if (freeLook15) {
    /* Allow gentle keyboard orbit & zoom too while in Free Look */
    const kbTurn = (keys.ArrowRight ? -1 : 0) + (keys.ArrowLeft ? 1 : 0);
    const kbTilt = (keys.ArrowUp ? 1 : 0) + (keys.ArrowDown ? -1 : 0);
    if (kbTurn) freeYaw15 += kbTurn * dt * 1.75;
    if (Math.abs(stick.x) > .08 || Math.abs(stick.y) > .08) { freeYaw15 -= stick.x * dt * 2.1; freePitch15 = clamp(freePitch15 + stick.y * dt * 1.3, -0.22, 1.18); }
    if (kbTilt) freePitch15 = clamp(freePitch15 + kbTilt * dt * 1.15, -0.22, 1.18);
    const maxR = inHouseAt(p) ? 6.8 : 13.0;
    freeDist15 = clamp(freeDist15, 1.35, maxR);
    dist = freeDist15;
    const horiz = Math.cos(freePitch15) * dist;
    cx = lx + Math.sin(freeYaw15) * horiz;
    cz = lz + Math.cos(freeYaw15) * horiz;
    cy = ly + Math.sin(freePitch15) * dist;
  } else {
    /* slow, gradual orbital rotation & breathing drift */
    const bedEnterU = (me15 && me15.phase === 'enter' && spec.mode === 'cuddle') ? clamp(me15.pt / me15.pose.enterDur, 0, 1) : 1;
    const bedSweep = spec.mode === 'cuddle' && bedEnterU < 1 ? (1 - smooth14(bedEnterU)) * -1.15 : 0;
    const orbitYaw = p.r + cfg.yawOff + bedSweep + Math.sin(camOrbitT15 * cfg.speed) * cfg.sweep * camDir15;
    dist = cfg.dist + (spec.mode === 'cuddle' && bedEnterU < 1 ? (1 - smooth14(bedEnterU)) * .85 : 0) + camJoinK15 * .55 + Math.sin(camOrbitT15 * cfg.speed * .6) * .16;
    const lift = cfg.height + (spec.mode === 'cuddle' && bedEnterU < 1 ? (1 - smooth14(bedEnterU)) * -.4 : 0) + Math.sin(camOrbitT15 * .42) * .08;
    cx = lx + Math.sin(orbitYaw) * dist;
    cz = lz + Math.cos(orbitYaw) * dist;
    cy = (p.y || 0) + lift;
  }

  /* keep indoor camera comfortably inside the house walls & ceiling */
  if (inHouseAt(p)) {
    cx = clamp(cx, HM.x0 + .65, HM.x1 - .65);
    cz = clamp(cz, HM.z0 + .65, HM.z1 - .65);
    const fy = (p.y || 0) > 2 ? 4 : 0;
    cy = clamp(cy, fy + 0.85, fy + 3.45);
  } else {
    cy = Math.max(0.55, cy);
  }

  /* out of walls and furniture, and far enough back that both of you are in the picture */
  let fitFov15 = 0;
  if (!freeLook15 && window.__homeCamFit) {
    const fit = window.__homeCamFit(lx, ly, lz, cx, cy, cz, { key: 'home15', fov: cfg.fov,
      ignore: [p, spec.pairTable, spec.oppChair, spec.focusP, spec.adjPiece].filter(Boolean),
      bodies: [P.mesh, withHer && mate && mate.mesh].filter(Boolean) });
    if (fit) {
      cx = fit.x; cy = fit.y; cz = fit.z; fitFov15 = fit.fov;
      if (inHouseAt(p)) { const fy = (p.y || 0) > 2 ? 4 : 0; cx = clamp(cx, HM.x0 + .5, HM.x1 - .5); cz = clamp(cz, HM.z0 + .5, HM.z1 - .5); cy = clamp(cy, fy + .85, fy + 3.5); }
    }
  }
  camTargetPos15.set(cx, cy, cz);
  camTargetLook15.set(lx, ly, lz);

  const ease = freeLook15 ? Math.min(1, dt * 11) : smooth14(camK15);
  if (freeLook15) {
    /* Free Look keeps its own smoothed camera: it never starts from the gameplay camera's spot for this
       frame (which moves with breathing, shake and collisions), so the view stays perfectly steady */
    if (!freeCam15.on) { freeCam15.on = true; freeCam15.pos.copy(camera.position); camCurLook15.set(0, 0, -1).applyQuaternion(camera.quaternion).multiplyScalar(Math.max(2, dist)).add(camera.position); freeCam15.look.copy(camCurLook15); }
    freeCam15.pos.lerp(camTargetPos15, ease);
    freeCam15.look.lerp(camTargetLook15, Math.min(1, dt * 14));
    camera.position.copy(freeCam15.pos);
    camera.lookAt(freeCam15.look);
  } else {
    freeCam15.on = false;
    camera.position.lerp(camTargetPos15, ease);
    /* smoothly blend lookAt direction from the gameplay camera target without snapping */
    camCurLook15.set(0, 0, -1).applyQuaternion(camera.quaternion).multiplyScalar(Math.max(2, dist)).add(camera.position);
    camSmoothLook15.copy(camCurLook15).lerp(camTargetLook15, ease);
    camera.lookAt(camSmoothLook15);
  }

  /* subtle cinematic FOV tightening during preset cutscene; neutral crisp zoom in Free Look */
  const wantFov = freeLook15 ? 64 : lerp(camOutFov15, Math.max(cfg.fov, fitFov15), ease);
  if (Math.abs(camera.fov - wantFov) > .08) {
    camera.fov = lerp(camera.fov, wantFov, Math.min(1, dt * 4));
    camera.updateProjectionMatrix();
  }
};

/* whatever was parked where the two shops now stand moves up beside the yard */
{ let n = 0; for (const c of cars) if (units.filter(u => (u.kind === 'bakery' || u.kind === 'grocery') && u.cz !== 0 && u.f === blockC(4) + 23).some(u => Math.abs(c.x - u.cx) < u.W / 2 + 1 && c.z > blockC(4) + 1 && c.z < blockC(4) + 25)) { c.x = [-58, -51, -15, -9, -44][n++ % 5]; c.z = blockC(4) - 2; c.yaw = Math.PI; c.mesh.position.set(c.x, 0, c.z); c.mesh.rotation.y = c.yaw; } }

/* ---------- glue ---------- */
const _tick15 = tick;
tick = dt => {
  _tick15(dt);
  if (state !== 'play' && state !== 'down') { bar15.hidden = true; endLuciaAct(); return; }
  updatePuddles(dt); updateGunFear(dt); updateBirds(dt); updatePlayHome(dt); stepLuciaAct(dt); drawFleet();
};
const hooks15 = ({ fleet15, PUD, birds15, benches15, phones15, USE15, act15, me15: () => me15, her15: () => her15, near15: () => near15, mate15: () => mate, gunOut, cuts: () => scared.size, hire, rain: v => { weather.goal = v; weather.rain = v; weather.next = 999; } });
