
/* =================================================================
   ENGINE 7: one unified world from the supplied art, denser streets,
   travel to the big buildings, smoke and film look, new menus
   ================================================================= */

/* ---- people are baked into a few meshes each, so crowds stay affordable ---- */
const bakedM = new Map();
function bake(parent, keep) {
  const kids = parent.children.filter(c => c.isMesh && c !== keep && !c.children.length);
  if (kids.length < 2) return;
  const pos = [], nor = [], col = [];
  for (const k of kids) {
    k.updateMatrix(); const g = k.geometry.index ? k.geometry.toNonIndexed() : k.geometry.clone(); g.applyMatrix4(k.matrix);
    const c = k.material.color, n = g.attributes.position.count;
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (let i = 0; i < n; i++) col.push(c.r, c.g, c.b);
    g.dispose(); parent.remove(k);
  }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  const C = kids[0].material.constructor; if (!bakedM.has(C)) bakedM.set(C, new C({ vertexColors: true }));
  const m = new T.Mesh(out, bakedM.get(C)); m.castShadow = true; m.userData.baked = true; parent.add(m);
}
const _person7 = person;
person = (shirt, pants, hat) => { const g = _person7(shirt, pants, hat); bake(g, g.gun); for (const l of g.legs) bake(l); for (const a of g.arms) bake(a, g.gun); return g; };
const _removePed7 = removePed;
removePed = p => { p.mesh.traverse(o => { if (o.userData.baked) o.geometry.dispose(); }); _removePed7(p); };
{ const old = P.mesh; scene.remove(old); P.mesh = person(save.who ? CREW[1].shirt : 0xe8286e, 0x17181d, 0x14151a); P.mesh.position.set(P.x, 0, P.z); }

/* ---- more traffic and more people, thinning itself if the phone struggles ---- */
let density = 1, slowFor = 0, fastFor = 0, lastT = performance.now();
TYPES.garbage = Object.assign({}, TYPES.truck, { name: 'Bin lorry', max: 22, acc: 9, hp: 220 });
TYPES.scooter = Object.assign({}, TYPES.bike, { name: 'Pepper scooter', max: 24 });
const _makeCar7 = makeCar;
makeCar = (type, x, z, yaw, color) => {
  const c = _makeCar7(type, x, z, yaw, type === 'garbage' ? 0x3f8a4a : type === 'scooter' ? 0xe9ecef : color);
  if (type === 'garbage') { const m = cm(0x4a9a52); box(2.5, 1.7, 2.9, m, 0, 2.05, -1.15, c.mesh); for (const s of [-1, 1]) for (const dz of [-2, -1, 0]) box(.08, 1.5, .18, cm(0x2f6a38), s * 1.28, 2.05, dz, c.mesh); box(2.55, .25, 3, cm(0x2f6a38), 0, 3, -1.15, c.mesh); }
  if (type === 'scooter') c.mesh.scale.setScalar(.82);
  return c;
};
const EXTRA_TYPES = ['taxi', 'taxi', 'muscle', 'van', 'bike', 'garbage', 'scooter'];
for (const d of Daemons) {
  if (d.name === 'traffic') { d.every = .25; d.run = () => {
    const cap = (TOUCH ? 24 : 40) * density * (night() ? .65 : 1);
    if (cars.filter(c => c.driver === 'ai' && c.type !== 'police').length < cap) { const c = spawnTraffic(); if (c && Math.random() < .4) reskin(c, pick(EXTRA_TYPES)); }
  }; }
  if (d.name === 'pedestrians') { d.every = .2; d.run = () => {
    const cap = (TOUCH ? 40 : 60) * density * (night() ? .65 : 1) * (weather.rain > .3 ? .6 : 1);
    let n = peds.filter(p => !p.cop && !p.target && !p.dead && !p.group).length;
    for (let i = 0; i < 2 && n < cap; i++, n++) spawnPed(n < cap * .5);
  }; }
}
const curbed = [];
daemon('curb', .6, () => {
  for (let i = curbed.length - 1; i >= 0; i--) { const c = curbed[i]; if (c === P.car || c.driver) curbed.splice(i, 1); else if (!cars.includes(c)) curbed.splice(i, 1); else if (Math.hypot(c.x - P.x, c.z - P.z) > 130) { removeCar(c); curbed.splice(i, 1); } }
  if (curbed.length >= Math.round((TOUCH ? 9 : 14) * density)) return;
  for (let n = 0; n < 8; n++) {
    const along = Math.random() < .5, line = roadAt(1 + (Math.random() * (N - 1) | 0)), u = blockC(Math.random() * N | 0) + pick([-17, -6, 6, 17]), side = pick([-6.7, 6.7]);
    const x = along ? u : line + side, z = along ? line + side : u, d = Math.hypot(x - P.x, z - P.z);
    if (d < 18 || d > 95 || cars.some(c => Math.hypot(c.x - x, c.z - z) < 7)) continue;
    const c = makeCar(pick(['sedan', 'hatch', 'taxi', 'sport', 'truck', 'van', 'bike', 'scooter', 'muscle']), x, z, along ? Math.PI / 2 : 0); curbed.push(c); break;
  }
});
/* far cars keep only their large parts, so heavy traffic costs less to draw */
const bulk = new T.Vector3();
function carDetail(c, near) {
  for (const o of c.mesh.children) {
    if (near) { if (o.userData.lod) { o.visible = true; o.userData.lod = false; } continue; }
    if (!o.visible || o === c.bodyMesh || o === c.cabMesh) continue;
    let size = 0;
    o.traverse(q => { if (q.isMesh) { if (!q.geometry.boundingBox) q.geometry.computeBoundingBox(); q.geometry.boundingBox.getSize(bulk).multiply(q.scale); size = Math.max(size, Math.abs(bulk.x * bulk.z), Math.abs(bulk.x * bulk.y), Math.abs(bulk.y * bulk.z)); } });
    if (size < .55) { o.visible = false; o.userData.lod = true; }
  }
}
daemon('budget', .5, () => {
  for (const c of cars) { const d = Math.hypot(c.x - P.x, c.z - P.z); if (c !== P.car) c.mesh.visible = d < (c.keep ? 220 : 140); carDetail(c, c === P.car || d < 30); }
  if (slowFor > 1.5 && density > .45) { density -= .15; slowFor = 0; }
  if (fastFor > 6 && density < 1) { density += .1; fastFor = 0; }
});
function watchLoad() { const now = performance.now(), d = now - lastT; lastT = now; if (d > 400) return; if (d > 48) slowFor += d / 1000, fastFor = 0; else if (d < 28) fastFor += d / 1000, slowFor = Math.max(0, slowFor - d / 1000); }

/* ---- the art in the streets: props, shop signs, billboards ---- */
const texOf = src => { const t = new T.Texture(), i = new Image(); i.onload = () => { t.image = i; t.needsUpdate = true; }; i.src = src; t.colorSpace = T.SRGBColorSpace; return t; };
function propKind(parts, spots) {
  const holder = new T.Group(); for (const [w, h, d, c, x, y, z] of parts) box(w, h, d, cm(c), x, y, z, holder);
  const tmp = new T.Group(); tmp.add(...holder.children); bake(tmp);
  const src = tmp.children[0], im = new T.InstancedMesh(src.geometry, src.material, spots.length), o = new T.Object3D();
  spots.forEach(([x, z, ry], i) => { o.position.set(x, 0, z); o.rotation.y = ry; o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.castShadow = true; im.frustumCulled = false; scene.add(im); return im;
}
const vendings = [], atms = [];
{ const signal = [], hydrant = [], cone = [], bin = [], meter = [], stop = [], booth = [], atm = [], vend = [], barrier = [];
  for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) signal.push([roadAt(i) - 9.2, roadAt(j) - 9.2, (i + j) % 2 ? 0 : Math.PI / 2]);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const bx = blockC(i), zs = roadAt(j) + 9.6, zn = roadAt(j + 1) - 9.6, k = (i * 5 + j * 3) % 8;
    hydrant.push([bx - 20, zs, 0]); bin.push([bx + 8, zn, 0]); if (k % 2) for (const d of [-12, -6]) meter.push([bx + d, zs, 0]);
    if (k === 1) stop.push([bx + 16, zs, 0]); if (k === 3) { booth.push([bx + 18, zn, Math.PI]); booth.push([bx + 20, zn, Math.PI]); }
    if (k === 5) { atm.push([bx - 14, zn, Math.PI]); atms.push({ x: bx - 14, z: zn }); } if (k === 6) { vend.push([bx + 14, zs, 0]); vendings.push({ x: bx + 14, z: zs }); }
    if (k === 7) { barrier.push([bx - 2, zn, 0]); for (const d of [-5, 2, 4]) cone.push([bx + d, zn + .6, 0]); }
  }
  propKind([[.18, 4.2, .18, 0x3a3f46, 0, 2.1, 0], [.4, 1.1, .3, 0x23262b, 0, 4.4, 0], [.2, .22, .08, 0xff4040, 0, 4.75, .16], [.2, .22, .08, 0xffd23f, 0, 4.42, .16], [.2, .22, .08, 0x40ff70, 0, 4.09, .16]], signal);
  propKind([[.34, .62, .34, 0xd6453d, 0, .31, 0], [.52, .14, .2, 0xd6453d, 0, .42, 0], [.22, .14, .22, 0xa8322c, 0, .7, 0]], hydrant);
  propKind([[.5, .06, .5, 0x23262b, 0, .03, 0], [.34, .25, .34, 0xf2792e, 0, .18, 0], [.26, .2, .26, 0xf4f1e8, 0, .4, 0], [.16, .24, .16, 0xf2792e, 0, .62, 0]], cone);
  propKind([[.7, .9, .7, 0xb8353a, 0, .45, 0], [.8, .1, .8, 0x8a262c, 0, .95, 0]], bin);
  propKind([[.1, 1.1, .1, 0x8c929a, 0, .55, 0], [.28, .36, .18, 0x5b616a, 0, 1.28, 0], [.18, .14, .04, 0xbfe6ff, 0, 1.34, .1]], meter);
  propKind([[.1, 2.8, .1, 0x8c929a, 0, 1.4, 0], [.6, .6, .08, 0x2e6fd1, 0, 2.7, 0], [.34, .22, .02, 0xffffff, 0, 2.7, .06]], stop);
  propKind([[1.2, .12, 1.2, 0x3a5f8f, 0, 2.5, 0], [.1, 2.45, 1.1, 0x9fc8e8, -.55, 1.22, 0], [.1, 2.45, 1.1, 0x9fc8e8, .55, 1.22, 0], [1.1, 2.45, .1, 0x4a78a8, 0, 1.22, -.55], [.3, .5, .15, 0x23262b, 0, 1.4, -.42]], booth);
  propKind([[.9, 1.7, .6, 0x6c737d, 0, .85, 0], [.62, .44, .04, 0x3fe0c5, 0, 1.2, .32], [.5, .14, .06, 0x23262b, 0, .82, .33], [.9, .25, .62, 0x2e4f8f, 0, 1.82, 0]], atm);
  propKind([[1.2, 2, .7, 0x23262e, 0, 1, 0], [.8, 1.3, .04, 0x9fd8ff, -.12, 1.25, .37], [.22, .5, .05, 0xd6453d, .42, 1.3, .37], [.7, .2, .06, 0x0d0f16, -.1, .35, .37]], vend);
  propKind([[2.6, .34, .2, 0xf4f1e8, 0, .95, 0], [.45, .36, .22, 0xf2792e, -.6, .95, 0], [.45, .36, .22, 0xf2792e, .6, .95, 0], [.14, .9, .5, 0x8c929a, -1.1, .45, 0], [.14, .9, .5, 0x8c929a, 1.1, .45, 0]], barrier);
}
function sprite(src, x, y, z, w, h) { const s = new T.Sprite(new T.SpriteMaterial({ map: texOf(src), transparent: true, depthWrite: false })); s.position.set(x, y, z); s.scale.set(w, h, 1); scene.add(s); return s; }
const shopSigns = [['b_garage', PLACES.garage], ['b_clinic', PLACES.clinic], ['b_shop', PLACES.paint], ['b_diner', PLACES.guns], ['b_flats', PLACES.police]].map(([a, p]) => sprite(ART[a], p.x, 8.4, p.z, 5.2, 4.2));
function billboard(art, x, z, ry, w, h, y = 3.2) {
  const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
  box(w + .5, h + .5, .25, cm(0x14151d), 0, y + h / 2, 0, g); for (const s of [-1, 1]) box(.3, y, .3, cm(0x3a3f46), s * w * .35, y / 2, 0, g);
  const m = new T.MeshBasicMaterial({ map: texOf(ART[art]), toneMapped: false, color: 0xd8d0e0 });
  for (const s of [1, -1]) { const f = new T.Mesh(new T.PlaneGeometry(w, h), m); f.position.set(0, y + h / 2, s * .14); f.rotation.y = s > 0 ? 0 : Math.PI; g.add(f); }
  scene.add(g); addCollider(x - .6, x + .6, z - .6, z + .6, y);
}
billboard('poster', blockC(3) + 6, EDGE + 30, Math.PI, 7.5, 10);
billboard('poster', EDGE + 24, -48, -Math.PI / 2, 6, 8);
billboard('art_street', -(EDGE + 24), 34, Math.PI / 2, 9, 7.4);
billboard('art_skyline', EDGE + 24, 40, -Math.PI / 2, 5.2, 9);
billboard('art_bike', blockC(1), EDGE + 30, Math.PI, 8, 9.5);
billboard('art_neon', blockC(6), EDGE + 30, Math.PI, 7.5, 9);

/* ---- travel: the big buildings are one tap away ---- */
const TRAVEL = [
  { id: 'mall', name: 'Calder Galleria', sub: 'Mall · shops and food court', art: 'b_shop', x: EDGE + 121, z: -66, yaw: Math.PI },
  { id: 'hotel', name: 'The Calder Grand', sub: 'Hotel · lobby and pool', art: 'b_flats', x: EDGE + 81, z: 52, yaw: 0 },
  { id: 'stadium', name: 'Saltline Stadium', sub: 'Live match · lap challenge', art: 'b_diner', x: -(EDGE + 56), z: 0, yaw: -Math.PI / 2 },
  { id: 'garage', name: "Juno's Garage", sub: 'Story home', art: 'b_garage', x: PLACES.garage.x, z: PLACES.garage.z + 14, yaw: Math.PI },
];
function travel(id) {
  const t = TRAVEL.find(q => q.id === id);
  if (wanted) return banner('', 'Lose the police before travelling', '#ffb347', 2);
  if (M) { const s = M.steps[M.step]; if (M.timer !== null || s.car) return banner('', 'Finish this job step first', '#ffb347', 2); }
  if (P.car) return banner('', 'Get out of the vehicle to travel', '#ffb347', 2);
  P.x = t.x; P.z = t.z; P.y = P.vy = 0; P.yaw = camYaw = t.yaw; camPitch = .14; lookIdle = 0; collide(P, 1); scrollMap();
  banner(t.name, t.sub, '#3fe0c5', 2.6); Audio_.tone(523, .2, .2);
}
/* searchlights over the venues so they can be seen from town */
const beams = venues.map((v, i) => {
  const g = new T.Group(); g.position.set(v.x, 14, v.z);
  for (const s of [-1, 1]) { const c = new T.Mesh(new T.ConeGeometry(6, 90, 14, 1, true).translate(0, -45, 0).rotateX(Math.PI), new T.MeshBasicMaterial({ color: v.c, transparent: true, opacity: .07, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false })); c.rotation.z = s * .35; g.add(c); }
  scene.add(g); return g;
});

/* ---- venue title card ---- */
const el7 = (tag, id, html = '', parent = $('app')) => { const e = document.createElement(tag); if (id) e.id = id; e.innerHTML = html; parent.appendChild(e); return e; };
const film = el7('div', 'film', '<div class="card"><img alt=""><b></b><span></span></div>');
$('view').after(film);
let inVenue = null, cardT = 0;
function updateCard(dt) {
  const v = venues.find(q => inside(q, P.x, P.z, -1));
  if (v !== inVenue) {
    inVenue = v;
    if (v && state === 'play') { const t = TRAVEL.find(q => q.name === v.name); const c = film.querySelector('.card'); c.querySelector('img').src = ART[t.art]; c.querySelector('b').textContent = v.name; c.querySelector('span').textContent = t.sub; film.classList.add('movie'); cardT = 3.2; }
  }
  if (cardT > 0 && (cardT -= dt) <= 0) film.classList.remove('movie');
}

/* ---- icons ---- */
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I7 = {
  play: svg('<path d="M7 4l13 8-13 8z"/>'), map: svg('<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/>'), flag: svg('<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>'), people: svg('<circle cx="9" cy="8" r="3"/><path d="M3 20c0-4 3-6 6-6s6 2 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14c3 0 5 2 5 5"/>'),
  chart: svg('<path d="M4 20h17M7 17v-6M12 17V5M17 17v-9"/>'), gear: svg('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.500v3M2.500 12h3M18.500 12h3M5.3 5.3l2.100 2.100M16.600 16.600l2.100 2.100M18.700 5.300l-2.100 2.100M7.400 16.600l-2.100 2.100"/>'), gun: svg('<path d="M3 7h17v4h-8l-1 2H9l-1 6H4l2-8H3z"/>'), phone: svg('<rect x="7" y="2.500" width="10" height="19" rx="2.500"/><path d="M11 18.500h2"/>'),
  home: svg('<path d="M4 11l8-7 8 7M6 10v10h12V10"/>'), chat: svg('<path d="M4 5h16v11H10l-5 4v-4H4z"/>'), bank: svg('<path d="M3 9l9-5 9 5H3zM6 11v6M10 11v6M14 11v6M18 11v6M3 20h18"/>'), car: svg('<path d="M4 16v-4l2-5h12l2 5v4H4zM4 12h16M7 16v3M17 16v3"/>'), call: svg('<path d="M6 3l4 1 1 5-3 2c1 3 3 5 6 6l2-3 5 1 0 4c-1 2-3 2-5 2C9 20 4 14 4 7c0-2 0-3 2-4z"/>'),
  plane: svg('<path d="M21 3L3 11l7 3 3 7z"/>'), image: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.800"/><path d="M5 18l5-5 4 4 3-3 4 4"/>'), x: svg('<path d="M6 6l12 12M18 6L6 18"/>'), sound: svg('<path d="M4 10v4h4l5 4V6L8 10zM17 9c2 2 2 4 0 6"/>'),
};
const GUNICON = {};
const gunArt = i => GUNICON[i] || [ART.i_fist, ART.i_pistol, ART.i_smg, ART.i_shotgun][i] || (i === 5 ? ART.i_pistol2 : Sprites.url('weapon', 1, i));
const vehicleArt = type => ART[{ sedan: 'v_sedan', hatch: 'v_hatch', sport: 'v_sport', truck: 'v_pickup', police: 'v_police', taxi: 'v_taxi', van: 'v_truck', muscle: 'v_sport', garbage: 'v_van', bike: 'm_bike', scooter: 'm_scooter', heli: 'h_news' }[type]] || ART.v_sedan;
/* the sheet's lorry names are swapped relative to mine */
const vehicleIcon = type => type === 'van' ? ART.v_van : type === 'garbage' ? ART.v_truck : vehicleArt(type);
const roleArt = who => ART[/Officer|Police|Dispatch/i.test(who) ? 'p_cop' : /Medic|Ivy|Clinic/i.test(who) ? 'p_medic' : /Bo|Cleaner|Grounds|Vendor/.test(who) ? 'p_worker' : /Juno/.test(who) ? 'p_hoodie' : /Guard|Kings|Vipers|Rats|Saints|Crane|Dex/.test(who) ? 'p_cap' : /Reception|Doorman|Referee|Steward/.test(who) ? 'p_suit' : /Rook/.test(who) ? 'p_hero' : 'p_casual'];
function decorate(id, make) {
  const e = $(id); if (!e) return;
  new MutationObserver(() => { if (e.firstChild && !e.querySelector(':scope > img')) { const src = make(e); if (src) { const i = document.createElement('img'); i.alt = ''; i.src = src; e.prepend(i); } } }).observe(e, { childList: true, characterData: true, subtree: true });
}
decorate('say', e => { const b = e.querySelector('b'); return b && roleArt(b.textContent); });
decorate('prompt', e => { const t = e.textContent, c = !P.car && nearCar(); if (c && /drive|take/.test(t)) return vehicleIcon(c.type); return /Eat|food/i.test(t) ? ART.b_diner : /room|sleep/i.test(t) ? ART.b_flats : /armour|ammo/i.test(t) ? ART.i_pistol : /outfit/i.test(t) ? ART.p_hero : /Lap/.test(t) ? ART.v_sport : /snack|drink/i.test(t) ? ART.s_vending : /cash|ATM/i.test(t) ? ART.s_atm : ART.i_compass; });

/* ---- weapon bar ---- */
const wbar = el7('div', 'wbar');
function openWeapons() {
  if (wbar.classList.contains('on')) return wbar.classList.remove('on');
  if (state !== 'play') return;
  wbar.innerHTML = '';
  WEAPONS.forEach((w, i) => { if (i && !save.owned[i]) return; const b = document.createElement('button'); b.className = i === P.weapon ? 'on' : ''; b.innerHTML = `<img alt="" src="${gunArt(i)}"><b>${w.name}</b><small>${i ? save.ammo[i] : ''}</small>`; b.onclick = () => { P.weapon = i; wbar.classList.remove('on'); Audio_.tone(700, .05, .12); }; wbar.appendChild(b); });
  wbar.classList.add('on');
}
$('gunicon').style.pointerEvents = 'auto'; $('gunicon').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); openWeapons(); });

/* ---- snacks and cash points from the street props ---- */
const nearProp = list => !P.car && list.find(q => Math.hypot(q.x - P.x, q.z - P.z) < 2.2);
let atmT = 0;
const _action7 = action;
action = code => {
  if (state === 'play') {
    if (code === 'KeyQ' && TOUCH) return openWeapons();
    if (code === 'KeyE' && !nearCar()) {
      if (nearProp(vendings)) { if (save.money < 2) return banner('', 'A snack costs $2', '#ffb347', 1.4); cash(-2); P.hp = Math.min(MAX_HP, P.hp + 100); Audio_.tone(880, .1, .2); return banner('', 'Snack: health up', '#8ff0a4', 1.4); }
      if (nearProp(atms)) { if (atmT > 0) return banner('', 'This cash point is empty for now', '#ffb347', 1.4); atmT = 90; const n = 20 + (Math.random() * 40 | 0); cash(n); Audio_.tone(990, .15, .2); return banner('', `Cash back: +$${n}`, '#8ff0a4', 1.6); }
    }
  }
  _action7(code);
};

/* ---- title ---- */
{ const t = $('title'); t.style.setProperty('--poster', `url(${ART.poster})`);
  el7('div', 'titleart', '', t); t.prepend($('titleart'));
  $('lab1').innerHTML = I7.image + 'Art gallery'; $('new').innerHTML = I7.flag + 'New game';
  const go = $('go'), label = () => { go.innerHTML = I7.play + go.textContent.trim(); }; setTimeout(label, 0);
}

/* ---- pause menu, as in the interface sheet ---- */
const pm = el7('div', 'pm', `<div class="win"><header><h2>Pause</h2><button class="close" aria-label="Resume">${I7.x}</button></header><nav></nav><div class="body"><div class="page"></div><aside><img alt=""><strong></strong><small></small><p></p></aside></div></div>`, $('pause'));
const PAGE = pm.querySelector('.page'), parked = el7('div', 'parked', '', $('pause'));
for (const b of [...$('pause').querySelectorAll(':scope > .row button')]) parked.appendChild(b);
let tab = 'game';
const item = (icon, label, fn, sub = '', art = '') => { const b = document.createElement('button'); b.className = 'item'; b.innerHTML = `${art ? `<img alt="" src="${art}">` : I7[icon] || ''}<span>${label}${sub ? `<small>${sub}</small>` : ''}</span>`; b.onclick = fn; PAGE.appendChild(b); return b; };
const resume = () => { setPause(false); };
const then = fn => () => { resume(); fn(); };
const TABS = {
  game: () => { item('play', 'Resume game', resume); item('map', 'Map and GPS', then(() => action('KeyM'))); item('people', 'Crew management', then(openCrew)); item('gun', 'Weapon inventory', then(openWeapons)); item('phone', 'Phone', then(openPhone)); if (M) item('flag', 'Quit this job', () => { $('abort').click(); }); item('home', 'Main menu', () => { state = 'title'; show('title'); }); },
  map: () => { for (const t of TRAVEL) item('plane', t.name, then(() => travel(t.id)), t.sub, ART[t.art]); item('map', 'Open the full map', then(() => action('KeyM'))); },
  story: () => MISSIONS.forEach((m, i) => { const done = i < save.mission, next = i === save.mission; const b = item(done ? 'flag' : next ? 'play' : 'x', m.title, resume, done ? 'Done' : next ? `Next · ${m.who} · $${m.pay}` : 'Locked'); b.classList.toggle('dim', !done && !next); }),
  crew: () => { for (const [id, d] of Object.entries(PARTNERS)) item('people', `${d.name} · ${d.role}`, then(openCrew), mate && mate.id === id ? 'With you now' : save.partners[id] !== undefined ? 'On your books' : `$${d.fee} to hire`, ART[{ dex: 'p_cap', ivy: 'p_medic', bo: 'p_worker' }[id]]); },
  stats: () => { for (const [a, k, v] of [['i_cash', 'Cash', '$' + save.money.toLocaleString()], ['i_pistol', 'Weapons owned', save.owned.filter((o, i) => o && i).length], ['v_taxi', 'Cab fares', save.fares], ['b_shop', 'Businesses', save.biz.length + ' of 3'], ['v_sport', 'Stunt jumps', save.jumps.length + ' of 4'], ['i_compass', 'Jobs finished', save.mission + ' of ' + MISSIONS.length]]) { const b = item('', k, () => {}, String(v), ART[a]); b.classList.add('stat7'); } },
  settings: () => { const wrap = el7('div', '', '', PAGE); wrap.className = 'set'; for (const b of [...parked.children]) if (b.id !== 'resume' && b.id !== 'abort') wrap.appendChild(b); },
};
function renderPause() {
  for (const b of [...PAGE.querySelectorAll('.set > button')]) parked.appendChild(b);
  PAGE.innerHTML = '';
  const nav = pm.querySelector('nav'); nav.innerHTML = '';
  for (const k of Object.keys(TABS)) { const b = document.createElement('button'); b.textContent = k; b.className = k === tab ? 'on' : ''; b.onclick = () => { tab = k; renderPause(); }; nav.appendChild(b); }
  TABS[tab]();
  const a = pm.querySelector('aside'); a.querySelector('img').src = ART.p_hero; a.querySelector('strong').textContent = CREW[save.who].name; a.querySelector('small').textContent = '$' + save.money.toLocaleString();
  a.querySelector('p').textContent = M ? M.def.title + ': ' + M.steps[M.step].text : save.mission < MISSIONS.length ? "Walk into the teal light at Juno's Garage" : 'Free roam';
}
pm.querySelector('.close').onclick = resume;

/* ---- phone, with a home screen ---- */
const ph = el7('div', 'ph', '<div class="device"><div class="status"><span>Saltline Mobile</span><span class="time"></span></div><div class="apps"></div><div class="sheet"></div><button class="homebtn" aria-label="Back to home"></button></div>', $('phone'));
const APPS = ph.querySelector('.apps'), SHEET = ph.querySelector('.sheet');
let phoneButtons = [];
const sheet = fill => { APPS.hidden = true; SHEET.hidden = false; SHEET.innerHTML = ''; fill(); };
const appHome = () => { APPS.hidden = false; SHEET.hidden = true; };
function buildPhone() {
  phoneButtons = [...$('phonelist').children];
  const press = re => { const b = phoneButtons.find(q => re.test(q.textContent)); if (b) b.click(); };
  APPS.innerHTML = ''; appHome();
  ph.querySelector('.time').textContent = $('clock').textContent;
  for (const [icon, label, color, fn] of [
    ['call', 'Juno', '#2fbf6a', () => press(/Juno/)], ['people', 'Crew', '#3a8fe0', openCrew], ['map', 'Map / GPS', '#e8734a', () => { closePhone(); action('KeyM'); }],
    ['gun', 'Weapons', '#6a7280', () => { closePhone(); openWeapons(); }], ['car', 'Cab', '#e0a526', () => press(/Cab/)], ['plane', 'Travel', '#8a5bd6', () => sheet(() => { for (const t of TRAVEL) { const b = el7('button', '', `<img alt="" src="${ART[t.art]}"><span>${t.name}<small>${t.sub}</small></span>`, SHEET); b.onclick = () => { closePhone(); travel(t.id); }; } })],
    ['chat', 'Messages', '#22b8a8', () => sheet(() => { SHEET.appendChild($('feed')); })], ['bank', 'Bank', '#d99a2b', () => sheet(() => { el7('p', '', `<img alt="" src="${ART.i_cash}">${$('bank').textContent}`, SHEET); })], ['image', 'Gallery', '#c04f9a', () => { closePhone(); state = 'paused'; openLab('pause'); }],
  ]) { const b = document.createElement('button'); b.innerHTML = `<i style="background:${color}">${I7[icon]}</i>${label}`; b.onclick = fn; APPS.appendChild(b); }
}
ph.querySelector('.homebtn').onclick = () => (APPS.hidden ? appHome() : closePhone());
const _openPhone7 = openPhone;
openPhone = () => { if ($('feed').parentElement !== $('phone')) $('phone').appendChild($('feed')); _openPhone7(); if (state === 'phone') buildPhone(); };

/* ---- shop, partner and gallery pictures ---- */
const shopArtOf = { guns: 'b_diner', paint: 'b_shop', clinic: 'b_clinic' };
const _openShop7 = openShop;
openShop = (k, msg) => {
  _openShop7(k, msg);
  let h = $('shopart'); if (!h) { h = document.createElement('img'); h.id = 'shopart'; h.alt = ''; $('shopname').before(h); }
  h.src = ART[shopArtOf[k] || 'b_garage'];
  [...$('shoplist').children].forEach(b => { if (b.querySelector('img')) return; const t = b.textContent, a = /Patch|health|Medkit/i.test(t) ? 'i_medkit' : /armour|armor/i.test(t) ? 'i_medkit' : /respray|paint|repair|Fix/i.test(t) ? 'v_sport' : /Leave/.test(t) ? '' : 'i_cash'; if (a) b.insertAdjacentHTML('afterbegin', `<img alt="" src="${ART[a]}">`); });
};
const _openCrew7 = openCrew;
openCrew = () => { _openCrew7(); for (const b of $('crewlist').children) { const i = b.querySelector('img'); if (i) i.src = PARTNERS.lucia.img || ART[{}[b.dataset.id]]; } };
const _drawLab7 = drawLab;
drawLab = () => {
  _drawLab7();
  const g = $('labgrid');
  const block = document.createElement('div'); block.innerHTML = '<h3>Your art</h3><div class="sprites gallery">' + Object.entries(ART).map(([n, src]) => `<img alt="${n}" src="${src}">`).join('') + '</div>'; g.prepend(block);
};
const _show7 = show;
show = id => { _show7(id); wbar.classList.remove('on'); if (id === 'pause' || id === 'phone') { const e = $(id); e.classList.add('arming'); setTimeout(() => e.classList.remove('arming'), 420); } if (id === 'pause') { tab = 'game'; renderPause(); } };

/* ---- world map panel ---- */
const mi = el7('div', 'mapinfo', `<header><b>Saltline City</b><button aria-label="Close map">${I7.x}</button></header><p></p><div></div>`);
mi.querySelector('header button').onclick = () => { if (mapOpen) action('KeyM'); };
for (const t of TRAVEL) { const b = el7('button', '', `<img alt="" src="${ART[t.art]}"><span>${t.name.replace(/^The |Saltline /, '')}</span>`, mi.querySelector('div')); b.onclick = () => { action('KeyM'); travel(t.id); }; }
const pinImg = {}; for (const k of ['b_shop', 'b_flats', 'b_diner', 'b_garage']) { pinImg[k] = new Image(); pinImg[k].src = ART[k]; }
const _drawMap7 = drawMap;
drawMap = (g, size, view, cx, cz, rot, clampR) => {
  _drawMap7(g, size, view, cx, cz, rot, clampR);
  if (g !== bigG) return;
  const s = bigG.canvas.width / (XW * 2 + 40), half = bigG.canvas.width / 2;
  for (const t of TRAVEL) { const i = pinImg[t.art], v = venues.find(q => q.name === t.name); if (i.complete && i.width) g.drawImage(i, half + (v ? v.x : PLACES.garage.x) * s - 45, half + (v ? v.z : PLACES.garage.z) * s - 100, 90, 90 * i.height / i.width); }
};
let mapWas = false;
const _updateHud7 = updateHud;
updateHud = dt => {
  _updateHud7(dt);
  const w = P.weapon, gi = $('gunicon'), want = gunArt(w);
  if (gi.getAttribute('src') !== want) gi.src = want;
  if ($('face').getAttribute('src') !== ART.p_hero) $('face').src = ART.p_hero;
  if (mapOpen !== mapWas) { mapWas = mapOpen; $('app').classList.toggle('mapopen', mapOpen); if (mapOpen) { wbar.classList.remove('on'); mi.querySelector('p').textContent = M ? M.def.title + ': ' + M.steps[M.step].text : save.mission < MISSIONS.length ? `Next job · ${MISSIONS[save.mission].title} · $${MISSIONS[save.mission].pay}` : 'Free roam. Tap the map to set a waypoint.'; } }
  if (!P.car && !$('prompt').textContent) { if (nearProp(vendings)) $('prompt').textContent = (TOUCH ? 'CAR: ' : 'E: ') + 'buy a snack · $2'; else if (nearProp(atms)) $('prompt').textContent = (TOUCH ? 'CAR: ' : 'E: ') + 'use the ATM'; }
};
const _tick7 = tick;
tick = dt => {
  _tick7(dt);
  if (state !== 'play' && state !== 'title' && state !== 'down') return;
  atmT -= dt; updateCard(dt);
  for (let i = 0; i < beams.length; i++) { beams[i].rotation.y += dt * (.3 + i * .07); beams[i].visible = darkness() > .5; }
  for (let i = 0; i < shopSigns.length; i++) shopSigns[i].position.y = 8.4 + Math.sin(performance.now() / 600 + i) * .25;
};
daemon('load', 0, watchLoad);
