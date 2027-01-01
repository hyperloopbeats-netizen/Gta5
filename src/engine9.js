/* =================================================================
   ENGINE 9: towers, casino, outlets, posters, night spots, crowd,
   your own music, easing camera, finishing pass, frame budget
   ================================================================= */

const dyn = o => (o.userData.dyn = true, o);
const glassTowerTex = (tint, litC) => {
  const draw = (lit_) => canvasTex(256, 256, g => {
    g.fillStyle = lit_ ? '#000' : tint; g.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) {
      if (lit_) { if (Math.random() < .42) { g.fillStyle = litC; g.globalAlpha = .35 + Math.random() * .65; g.fillRect(x * 32 + 3, y * 32 + 5, 26, 22); g.globalAlpha = 1; } }
      else { const q = g.createLinearGradient(x * 32, y * 32, x * 32 + 32, y * 32 + 32); q.addColorStop(0, '#ffffff38'); q.addColorStop(.5, '#ffffff08'); q.addColorStop(1, '#00000030'); g.fillStyle = q; g.fillRect(x * 32 + 2, y * 32 + 2, 28, 28); }
    }
    if (!lit_) { g.fillStyle = '#cfd6de'; for (let i = 0; i <= 8; i++) { g.fillRect(i * 32 - 1, 0, 2, 256); g.fillRect(0, i * 32 - 1, 256, 3); } }
  });
  return new T.MeshStandardMaterial({ map: draw(false), emissiveMap: draw(true), emissive: 0xffffff, emissiveIntensity: 0, metalness: .82, roughness: .09, envMapIntensity: 2.2 });
};
const curtain = [glassTowerTex('#1d4a6e', '#ffe3a8'), glassTowerTex('#14333a', '#bff2ff'), glassTowerTex('#4a3a2a', '#ffd48a'), glassTowerTex('#2a2440', '#ffc6e8')];
const gold9 = mat(0xd8b25a, { metalness: .95, roughness: .2 }), marble = mat(0xe9e4da, { roughness: .12, metalness: .25 });

/* ---------- walk-in halls with sliding doors (all fronts face north or south) ---------- */
const halls = [];
const ceilM = mat(0x4a4650, { emissive: 0x2c2620, roughness: .9 });
function hall(o) {
  const { name, cx, f, s, W = 32, D = 24, H = 7, col = '#ffd86b', wall = 0x2a2e38, floor = 0xd8d0c0, door = 8 } = o, mid = f + s * D / 2, back = f + s * D;
  const u = { kind: o.kind || 'hall', name, cx, f, s, W, D, col, x: cx, z: mid };
  flat(W, D, mat(floor, { roughness: .1, metalness: .3 }), cx, .065, mid);
  const wm = stoneW(wall), zz = (a, b) => [Math.min(a, b), Math.max(a, b)];
  const wallBox = (x0, x1, z0, z1, h, m) => { box(x1 - x0, h, z1 - z0, m, (x0 + x1) / 2, h / 2, (z0 + z1) / 2, scene); addCollider(x0, x1, z0, z1, h); };
  wallBox(cx - W / 2, cx + W / 2, back - .3, back + .3, H, wm);
  for (const e of [-1, 1]) wallBox(cx + e * W / 2 - .3, cx + e * W / 2 + .3, ...zz(f, back), H, wm);
  const seg = (W - door) / 2;
  for (const e of [-1, 1]) {
    const m = cx + e * (door / 2 + seg / 2), g = new T.Mesh(BOX, paneM); g.scale.set(seg, H - 1.4, .14); g.position.set(m, .9 + (H - 1.4) / 2, f); scene.add(g);
    box(seg, .9, .4, cm(0x15171d), m, .45, f, scene); addCollider(m - seg / 2, m + seg / 2, f - .2, f + .2, H);
    for (let k = 0; k <= seg / 4; k++) box(.14, H - .5, .34, chromeM, cx + e * (door / 2 + k * 4), (H - .5) / 2, f, scene);
    box(.4, H, .5, o.trim || gold9, cx + e * door / 2, H / 2, f, scene);
  }
  box(W, .6, .6, o.trim || gold9, cx, H - .3, f, scene);
  if (o.slide !== false) {
    u.doors = [-1, 1].map(e => { const d = dyn(new T.Mesh(BOX, paneM)); d.scale.set(door / 2 - .1, H - 1.2, .1); d.position.set(cx + e * door / 4, (H - 1.2) / 2, f); scene.add(d); const h = dyn(box(.1, 1.6, .2, gold9, 0, 1.4, f, scene)); return { m: d, h, e }; });
    addCollider(cx - door / 2, cx + door / 2, f - .2, f + .2, H); u.block = colliders[colliders.length - 1]; u.bx = [u.block.x0, u.block.x1]; u.open = 0;
  }
  const lid = new T.Group(); scene.add(lid); u.lid = lid;
  box(W + .6, .6, D + .6, ceilM, cx, H + .3, mid, lid).castShadow = false;
  if (o.tower) {
    const th = o.tower, style = curtain[(o.style || 0) % curtain.length];
    const storey = (w, d, h, y) => { const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, nr = g.attributes.normal; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round((Math.abs(nr.getX(i)) > .5 ? d : w) / 20)), uv.getY(i) * h / 26); const m = new T.Mesh(g, [style, style, roofMat, roofMat, style, style]); m.position.set(cx, y + h / 2, mid); m.castShadow = true; lid.add(m); };
    storey(W - 1, D - 1, th * .62, H + .6); storey(W * .74, D * .74, th * .26, H + .6 + th * .62); storey(W * .46, D * .46, th * .12, H + .6 + th * .88);
    for (const [w, d, y] of [[W, D, H + .6 + th * .62], [W * .76, D * .76, H + .6 + th * .88], [W * .48, D * .48, H + .6 + th]]) box(w, .5, d, gold9, cx, y, mid, lid);
    box(.5, th * .14, .5, chromeM, cx, H + .6 + th * 1.07, mid, lid); box(1.1, 1.1, 1.1, lit(0xff3030), cx, H + .6 + th * 1.14, mid, lid);
  }
  const ceil = new T.MeshBasicMaterial({ color: 0xffedc8, toneMapped: false });
  for (let x = -W / 2 + 5; x < W / 2 - 3; x += 8) for (let v = 5; v < D - 2; v += 7) box(2.6, .08, .5, ceil, cx + x, H - .05, f + s * v, lid);
  sign(name.toUpperCase(), col, cx, H + 1.7, f - s * .5, s > 0 ? Math.PI : 0, Math.min(18, W - 6));
  box(door + 4, .24, 3.4, o.trim || gold9, cx, 4.9, f - s * 1.7, scene);
  flat(door - 1, 8, cm(o.carpet || 0x8a1c2c), cx, .07, f - s * 3.6);
  u.B = (ux, v, w, d, h, color, y = 0, solid_ = false) => { const m = typeof color === 'number' ? cm(color) : color; const b = box(w, h, d, m, cx + ux, y + h / 2 + .07, f + s * v, scene); if (solid_ || (h > .55 && y < .5 && w > .35 && d > .35)) addCollider(cx + ux - w / 2, cx + ux + w / 2, f + s * v - d / 2, f + s * v + d / 2, y + h); return b; };
  u.at = (ux, v) => [cx + ux, f + s * v]; u.face = s > 0 ? Math.PI : 0;
  u.stock = new T.Group(); halls.push(u); units.push(u); return u;
}
function staffHall(u, staff, extra = 3) {
  const jobs = staff.map(([role, ux, v, act = 'work']) => ({ role, at: u.at(ux, v), face: u.face, act }));
  const route = [[...u.at(0, 3), 'look', 0], [...u.at(-u.W / 3, u.D / 2), 'look', 0], [...u.at(u.W / 3, u.D / 2), 'look', 0], [...u.at(2, u.D - 8), 'look', 0], [...u.at(-3, u.D / 2 + 2), 'look', 0]];
  crew({ venue: { x: u.cx, z: u.z, x0: u.cx - u.W / 2, x1: u.cx + u.W / 2, z0: Math.min(u.f, u.f + u.s * u.D), z1: Math.max(u.f, u.f + u.s * u.D) }, jobs: jobs.concat(visitors(extra, route)), near: 55, far: 80 });
  u.boss = jobs[0];
}

/* ---- side jobs: handed out by concierges and the casino host ---- */
const around = (x, z, n, r, hp = 80) => { for (let i = 0; i < n; i++) { const p = { x: x + Math.cos(i * 2.4) * r, z: z + Math.sin(i * 2.4) * r, bi: 0, bj: 0, k: 0, hp, flee: 0, dead: 0, yaw: 0, cool: 1.5 + i * .4, speed: 1, target: true, armed: true, mesh: person(0x23262e, 0x17181d, 0xc9a24a) }; scene.add(p.mesh); peds.push(p); M.enemies.push(p); } };
const SIDE = [
  { title: 'VIP Pickup', who: 'Concierge', pay: 650, side: true, build() {
    const c = missionCar('hyper', { x: roadAt(0) + 3, z: blockC(5) }, 0x17181d), club = units.find(u => u.kind === 'club');
    say('Concierge', 'A guest of ours wants her car at Club Riptide. It is the black Hyperion on the west avenue. Not a scratch.');
    return [getIn(c, 'Get the black Hyperion'), { ...goTo({ x: club.cx, z: club.f - club.s * 7 }, 'Drive it to Club Riptide in time', { car: () => c, r: 9 }), enter: () => { M.timer = 70; }, fail: () => c.hp < c.def.hp * .55 && 'The guest will not accept that paintwork' }];
  } },
  { title: 'Skyline Tour', who: 'Concierge', pay: 1100, side: true, build() {
    const c = missionCar('superheli', { x: -(EDGE + 40), z: 0 }, 0x20242e);
    say('Concierge', 'Our investors want footage. Fly the gunship over the towers, then set it down where you found it.');
    const pts = [{ x: -340, z: 130 }, { x: -490, z: 130 }, { x: -490, z: -130 }, { x: -340, z: -130 }];
    return [getIn(c, 'Get in the gunship by the stadium'), ...pts.map((p, n) => goTo(p, `Fly over tower point ${n + 1} of 4`, { car: () => c, r: 26 })), { ...goTo({ x: -(EDGE + 40), z: 0 }, 'Land by the stadium', { car: () => c, r: 14 }), done: () => P.car === c && (c.y || 0) < 1 && Math.hypot(P.x + EDGE + 40, P.z) < 16 }];
  } },
  { title: 'Marked Cards', who: 'Host', pay: 1500, side: true, build() {
    const x = blockC(6), z = blockC(1);
    say('Host', 'Some gentlemen walked out with our marked deck and our money. They are counting it a few blocks over.');
    save.ammo[1] = Math.max(save.ammo[1], 48);
    return [goTo({ x, z: z + 30 }, 'Find the card cheats', { r: 16 }), { text: 'Deal with the card cheats', at: { x, z: z + 30 }, enter: () => around(x, z + 32, 4, 5), done: () => M.enemies.every(p => p.dead) },
      { text: 'Lose the police', done: () => !wanted }, goTo({ x: EDGE + 90, z: -40 }, 'Return to the casino', { r: 8 })];
  } },
  { title: 'Dress Code', who: 'Concierge', pay: 900, side: true, build() {
    const shop = units.find(u => u.kind === 'outlet'), tw = halls[0], had = save.fits || 0;
    say('Concierge', 'Tonight is formal. Pick up something designer, then come and collect the invitation.');
    return [{ text: `Buy a designer piece at ${shop.name} or any outlet`, at: { x: shop.cx, z: shop.f }, done: () => (save.fits || 0) > had }, goTo({ x: tw.cx, z: tw.f + tw.s * 14 }, `Report to the desk at ${tw.name}`, { r: 7, foot: true })];
  } },
  { title: 'Night Set', who: 'DJ Rue', pay: 800, side: true, build() {
    const c = missionCar('van', { x: blockC(6), z: roadAt(2) + 3 }, 0x8e5bd0);
    say('DJ Rue', 'My speakers are in that purple van and the crowd is already waiting on the boardwalk. Move!');
    return [getIn(c, 'Get in the purple van'), { ...goTo({ x: 0, z: EDGE - 5 }, 'Get the speakers to the boardwalk', { car: () => c, r: 10 }), enter: () => { M.timer = 80; } }];
  } },
];
let sideNext = 0;
function offerSide() {
  if (M) return banner('', 'Finish your current job first', '#ffb347', 1.8);
  if (P.car) return;
  const def = SIDE[sideNext++ % SIDE.length];
  M = { def, step: -1, props: [], enemies: [], timer: null, stageT: 0 }; M.steps = def.build(); nextStep(); banner(def.title, 'Side job · $' + def.pay, '#ffd86b', 3);
}

/* ---- skyscrapers around the stadium ---- */
const TOWERS = [['Aurum Tower', 92], ['The Meridian', 116], ['Saltglass One', 78], ['Vantage Residences', 104]];
for (let i = 0; i < 8; i++) {
  const north = i >= 4, k = i % 4, [base, th] = TOWERS[k], name = north ? ['Harbour Spire', 'Orchid Place', 'Obsidian House', 'Solace Heights'][k] : base;
  const t = hall({ name, kind: 'tower', cx: -(EDGE + 44 + k * 52), f: north ? -122 : 122, s: north ? -1 : 1, W: 34, D: 28, H: 8, tower: th + (north ? (k * 29 % 40) - 18 : 0), style: k + (north ? 1 : 0), col: '#ffd86b', wall: 0x20242e, floor: k % 2 ? 0xe9e4da : 0x3a3f4c });
  const B = t.B;
  B(0, t.D - 6, 12, 1.6, 1.15, 0x3a2418, 0, true); B(0, t.D - 6, 12.4, 1.8, .12, gold9, 1.15);
  B(0, t.D - .5, 14, .15, 4.6, marble, 1); B(0, t.D - .7, 8, .1, .5, lit(0xffe2a0), 4);
  for (const ux of [-12, -6, 6, 12]) { B(ux, 8, 1, 1, 7.6, marble, 0, true); B(ux, 8, 1.3, 1.3, .3, gold9, .1); }
  for (const e of [-1, 1]) { B(e * 12, 15, 5, 1.8, .6, [0x2f4a6f, 0x6b2438, 0x2f5a46, 0x3a3044][k], .25); B(e * 12, 16, 5, .4, .9, [0x2f4a6f, 0x6b2438, 0x2f5a46, 0x3a3044][k], .7); B(e * 12, 12.6, 2.4, 1.2, .5, marble); B(e * 15.6, 4, 1, 1, 1, 0x6b4a30); B(e * 15.6, 4, 1.6, 1.6, 1.4, 0x3f8a42, 1); B(e * 9, t.D - .7, 3, .2, 4, 0x8c929a); B(e * 9, t.D - .85, .08, .1, 3.8, 0x23262e, .1); }
  staffHall(t, [['reception', 0, t.D - 4], ['doorman', t.W / 2 - 11.5, -1.6], ['bellhop', -9, 6]], 3);
  const [ax, az] = t.at(0, t.D - 9);
  activity(ax, az, `Ask the concierge for a job · ${name}`, 0, offerSide, 2.2);
  const [bx, bz] = t.at(-9, t.D - 9);
  if (k % 2) activity(bx, bz, 'Rest in a sky suite until morning', 150, () => { clock = 8 * 60; P.hp = MAX_HP; P.armor = 100; setWanted(0); clearCops(); persist(); fade(); banner('Good morning', 'Rested and saved', '#ffd86b', 2.5); }, 2);
  else activity(bx, bz, 'Valet: bring a supercar round', 400, () => { const c = makeCar('hyper', t.cx + 9, t.f - t.s * 9, Math.PI / 2, pick([0xd6453d, 0xf2c14e, 0x3fe0c5, 0xf4f6f8])); c.keep = true; banner('Valet', 'Your car is waiting outside', '#ffd86b', 2); }, 2);
}

/* ---- the casino ---- */
{ const u = hall({ name: 'The Gilded Tide Casino', kind: 'casino', cx: EDGE + 92, f: -34, s: 1, W: 64, D: 56, H: 9, door: 14, col: '#ff4f9a', wall: 0x3a0f22, floor: 0x3a1228, carpet: 0x9c1f2e }), B = u.B;
  for (let x = -24; x <= 24; x += 12) for (let v = 6; v < 52; v += 11) B(x, v, 6, 6, .02, (x + v) % 2 ? 0x6a1a3a : 0x25406a);
  for (const x of [-27, -22, -17]) for (let v = 10; v <= 40; v += 6) { const c = pick([0xff4f9a, 0x3fe0ff, 0xffd23f, 0x8e5bd0]); B(x, v, 1.5, 1.3, 1.9, 0x17181d, 0, true); B(x, v - .7, 1.1, .08, .7, lit(c), 1.1); B(x, v - .74, .8, .06, .25, lit(0xfff1d0), 1.95); B(x, v - 1.7, .8, .8, .7, 0x8a1c2c); }
  for (const v of [14, 26, 38]) { B(17, v, 6, 3.4, 1, 0x4a2c18, 0, true); B(17, v, 5.6, 3, .1, 0x146b3a, 1); B(15.4, v, 1.8, 1.8, .2, gold9, 1.12); B(15.4, v, .9, .9, .18, 0x8a1c2c, 1.3); for (let k = 0; k < 8; k++) B(17.6 + (k % 4) * .5, v - .6 + (k / 4 | 0) * .8, .3, .3, .12 + (k % 3) * .08, [0xd6453d, 0x2e7dd1, 0xf4f1e8, 0x17181d][k % 4], 1.1); }
  for (const x of [-6, 4]) for (const v of [22, 36]) { B(x, v, 4.6, 2.6, .95, 0x3a2418, 0, true); B(x, v, 4.2, 2.2, .1, 0x146b3a, .95); for (const e of [-1.5, 0, 1.5]) { B(x + e, v - 2.2, .9, .9, .7, 0x8a1c2c); B(x + e, v - .5, .4, .55, .03, 0xf4f1e8, 1.06); } }
  B(0, u.D - 3.5, 22, 1.6, 1.2, 0x2a1420, 0, true); B(0, u.D - 3.5, 22.4, 1.8, .14, gold9, 1.2); B(0, u.D - .5, 26, .2, 5, 0x6a1a3a, .8); for (let k = 0; k < 13; k++) B(-12 + k * 2, u.D - .7, .5, .1, .5, lit(k % 2 ? 0xffd23f : 0xff4f9a), 5);
  for (const x of [-31, 31]) for (let v = 4; v < 54; v += 5) B(x, v, .2, .6, 6, lit(0xffb347), 1);
  for (const x of [-10, 10]) for (const v of [12, 30, 46]) for (const [r, y] of [[2.2, 7.6], [1.3, 7]]) { const c = new T.Mesh(new T.TorusGeometry(r, .1, 6, 28).rotateX(Math.PI / 2), lit(0xffe2a0)); c.position.set(u.cx + x, y, u.f + v); u.lid.add(c); }
  for (let k = 0; k <= 32; k++) { box(.45, .45, .2, lit(k % 2 ? 0xffd23f : 0xfff1d0), u.cx - 32 + k * 2, 8.6, u.f - .5, scene); }
  sign('SLOTS · ROULETTE · CARDS', '#ffd23f', u.cx - 19, 6, u.f - .5, Math.PI, 14); sign('OPEN ALL NIGHT', '#3fe0ff', u.cx + 19, 6, u.f - .5, Math.PI, 14);
  staffHall(u, [['bartender', 0, u.D - 2], ['doorman', 9, -1.6], ['doorman', -9, -1.6], ['clerk', 20.5, 26], ['clerk', -6, 38], ['waiter', 9, 16]], 8);
  const table = (ux, v, label, cost, run) => { const [x, z] = u.at(ux, v); activity(x, z, label, cost, () => { run(); save.gambled = 1; }, 2); };
  const out = (win, text) => { if (win) cash(win); banner(win ? 'Winner' : 'House wins', win ? text + ' · $' + win : text, win ? '#8ff0a4' : '#ff6a6a', 2); Audio_.tone(win ? 880 : 180, .3, .2); };
  table(-19.5, 22, 'Play the slots', 20, () => { const r = Math.random(), sym = ['7', 'BAR', 'BELL', 'CHERRY']; const a = r < .02 ? '7' : pick(sym); const line = r < .14 ? [a, a, a] : [a, pick(sym.filter(q => q !== a)), pick(sym)]; out(r < .02 ? 500 : r < .14 ? 75 : 0, line.join(' · ')); });
  table(12, 26, 'Roulette: $50 on red', 50, () => { const n = Math.random() * 37 | 0, red = n && n % 2 === 1; out(red ? 100 : 0, n + (n === 0 ? ' green' : red ? ' red' : ' black')); });
  table(-6, 17, 'Play a hand of blackjack', 100, () => { const you = 15 + (Math.random() * 7 | 0), them = 16 + (Math.random() * 7 | 0), win = them > 21 || you > them; out(win ? 200 : you === them ? 100 : 0, `You ${you}, dealer ${them}`); });
  table(4, 17, 'High roller table', 500, () => { const w = Math.random() < .47; out(w ? 1000 : 0, w ? 'The card you needed' : 'Not tonight'); });
  const [hx, hz] = u.at(0, u.D - 6.5); activity(hx, hz, 'Speak to the casino host', 0, () => { sideNext = 2; offerSide(); }, 2.4);
}

/* ---- designer outlet villages ---- */
const BRANDS = [['Maison Verrat', '#e8d8b0', 0x17181d, 420], ['Orielle', '#ff9ac0', 0xf4e8ec, 360], ['Castavo', '#ff8a4a', 0x3a2418, 300], ['Noire et Lune', '#d8d8ff', 0x0d0f16, 520], ['Halden', '#8fe0c0', 0x1f3a34, 260],
  ['Sevrin', '#ff5a5a', 0xf4f1e8, 450], ['Kiro Studio', '#3fe0ff', 0x202838, 220], ['Auberon', '#ffd86b', 0x1a2a4a, 600], ['Velluto', '#c99bff', 0x2a1a3a, 380], ['Tessaro', '#ffffff', 0x4a4a52, 340], ['Lys Atelier', '#bfe6ff', 0xe6eef6, 480], ['Morrow and Vane', '#c8ff8a', 0x2a3020, 290]];
const WEAR = [[0x17181d, 0x17181d], [0xff9ac0, 0xf4f1e8], [0xc2622a, 0x3a2418], [0xf4f6f8, 0x14151a], [0x2fa37b, 0x1a1b22], [0xc22a2a, 0x17181d], [0x3fe0ff, 0x202838], [0xd8b25a, 0x14213a], [0x8e5bd0, 0x17181d], [0xe9ecef, 0x55555f], [0x9fd0ff, 0xf4f1e8], [0x8fbf4a, 0x2a3020]];
[['Harbour Row Outlets', EDGE + 40, 200], ['Northgate Designer Village', EDGE + 40, -232], ['Westside Luxe', -(EDGE + 214), 226]].forEach(([village, x0, z0], vi) => {
  flat(92, 44, mat(0xd8d0c4, { roughness: .35, metalness: .15 }), x0 + 40, .05, z0);
  for (let i = 0; i < 4; i++) {
    const n = vi * 4 + i, [brand, col, wallC, price] = BRANDS[n], u = hall({ name: brand, kind: 'outlet', cx: x0 + 10 + i * 20, f: z0 + 8, s: 1, W: 17, D: 13, H: 6, door: 6, col, wall: wallC, floor: 0xf0ece4, slide: false, trim: chromeM, carpet: 0x23262e }), B = u.B, [shirt, pants] = WEAR[n];
    B(0, u.D - 1.6, 5, 1, 1.05, marble, 0, true);
    for (const e of [-1, 1]) {
      B(e * 6.6, 6, .1, 6, .1, chromeM, 1.9); for (let k = 0; k < 10; k++) B(e * 6.6, 3.4 + k * .58, .8, .14, 1.1, k % 2 ? shirt : pants, .75);
      /* mannequin in the window */
      B(e * 5.4, 1.4, 1.2, 1.2, .25, marble); B(e * 5.4, 1.4, .22, .22, .9, 0xd8d0c8, .25); B(e * 5.45, 1.4, .26, .26, .9, 0xd8d0c8, .25); B(e * 5.4, 1.4, .62, .34, .8, shirt, 1.15); B(e * 5.4, 1.4, .34, .34, .34, 0xd8d0c8, 2);
      B(e * 2.8, u.D - .6, 2.6, .2, 3, lit(0xfff1d8), 1.2); B(e * 2.8, u.D - .9, 1.6, .5, .5, pants, 1.3);
    }
    staffHall(u, [['sales', 0, u.D - .9]], 1);
    const [ax, az] = u.at(0, u.D - 3.4);
    activity(ax, az, `Buy a ${brand} look`, price, () => { scene.remove(P.mesh); P.mesh = person(shirt, pants, pick([0x14151a, shirt])); P.mesh.position.set(P.x, P.y, P.z); save.fits = (save.fits || 0) + 1; banner(brand, 'New designer look', col, 2); }, 1.8);
  }
  sign(village.toUpperCase(), '#e8d8b0', x0 + 40, 9, z0 - 18, Math.PI, 30); for (const e of [-1, 1]) box(.6, 9, .6, gold9, x0 + 40 + e * 15.4, 4.5, z0 - 18, scene);
  for (let k = 0; k < 5; k++) { box(2.2, .6, 2.2, marble, x0 + k * 20, .3, z0 - 8, scene); box(1.6, 1.4, 1.6, cm(0x3f8a42), x0 + k * 20, 1.3, z0 - 8, scene); addCollider(x0 + k * 20 - 1.1, x0 + k * 20 + 1.1, z0 - 9.1, z0 - 6.9, 2); }
});

/* ---------- posters: one atlas, many places ---------- */
const PW = 256, PH = 384, atlas = document.createElement('canvas'); atlas.width = PW * 4; atlas.height = PH * 3;
const AG = atlas.getContext('2d'), atlasTex = new T.CanvasTexture(atlas); atlasTex.colorSpace = T.SRGBColorSpace; atlasTex.anisotropy = 4;
const ADS = [
  ['MAISON VERRAT', 'THE NIGHT COAT', '#17181d', '#4a3a2a', '#e8d8b0', 'figure'], ['GILDED TIDE', 'CASINO · OPEN LATE', '#3a0f22', '#c22a5a', '#ffd23f', 'dice'],
  ['RIPTIDE NIGHTS', 'DJ RUE · FRIDAY', '#1a1040', '#7a3ac0', '#3fe0ff', 'disc'], ['ORIELLE', 'SUMMER SKIN', '#f4d8e0', '#ff9ac0', '#3a1428', 'sun'],
  ['SALTWATER', 'THE BEACH IS OPEN', '#1d6f8a', '#f2c97a', '#ffffff', 'sun'], ['VESPER HYPERION', 'OWN THE COAST', '#0d0f16', '#8a1c2c', '#ffffff', 'art:v_sport'],
  ['SALTLINE STADIUM', 'DERBY NIGHT', '#123a2a', '#2f8a3f', '#f4f1e8', 'disc'], ['AURUM TOWER', 'LIVE ABOVE IT', '#14333a', '#d8b25a', '#ffffff', 'towers'],
  ['CASTAVO', 'HAND MADE LEATHER', '#3a2418', '#c2622a', '#ffe8d0', 'figure'], ['GTAIM 6', 'PORT CALDER', '#101018', '#2a2a40', '#ffd86b', 'art:poster'],
  ['AUBERON', 'TIME, KEPT WELL', '#14213a', '#35507a', '#ffd86b', 'dice'], ['KESTREL RR', 'FASTER THAN TIDE', '#0f2a2a', '#3fe0c5', '#ffffff', 'art:art_bike']];
ADS.forEach(([brand, line, c0, c1, ink, motif], i) => {
  const x = i % 4 * PW, y = (i / 4 | 0) * PH;
  const paint = img => {
    AG.save(); AG.beginPath(); AG.rect(x, y, PW, PH); AG.clip(); AG.translate(x, y);
    const q = AG.createLinearGradient(0, 0, PW * .4, PH); q.addColorStop(0, c0); q.addColorStop(1, c1); AG.fillStyle = q; AG.fillRect(0, 0, PW, PH);
    if (img) { const k = Math.max(PW / img.width, 260 / img.height); AG.drawImage(img, (PW - img.width * k) / 2, 30 + (260 - img.height * k) / 2, img.width * k, img.height * k); }
    else {
      AG.fillStyle = ink; AG.strokeStyle = ink;
      if (motif === 'sun') { AG.globalAlpha = .85; AG.beginPath(); AG.arc(128, 160, 66, 0, 7); AG.fill(); AG.globalAlpha = .5; for (let k = 0; k < 5; k++) AG.fillRect(24, 236 + k * 14, 208, 3 + k); }
      if (motif === 'disc') { for (let r = 90; r > 10; r -= 11) { AG.globalAlpha = .2 + r / 200; AG.lineWidth = 4; AG.beginPath(); AG.arc(128, 160, r, 0, 7); AG.stroke(); } }
      if (motif === 'dice') for (const [dx, dy, a] of [[86, 140, -.3], [168, 188, .4]]) { AG.save(); AG.translate(dx, dy); AG.rotate(a); AG.fillRect(-38, -38, 76, 76); AG.fillStyle = c0; for (const [px, py] of [[-18, -18], [0, 0], [18, 18]]) { AG.beginPath(); AG.arc(px, py, 8, 0, 7); AG.fill(); } AG.restore(); AG.fillStyle = ink; }
      if (motif === 'towers') [[40, 130], [80, 220], [128, 170], [176, 240], [216, 110]].forEach(([tx, h]) => { AG.globalAlpha = .7; AG.fillRect(tx - 17, 290 - h, 34, h); AG.fillStyle = c0; for (let r = 300 - h; r < 280; r += 14) AG.fillRect(tx - 11, r, 22, 5); AG.fillStyle = ink; });
      if (motif === 'figure') { AG.globalAlpha = .92; AG.beginPath(); AG.arc(132, 88, 28, 0, 7); AG.fill(); AG.beginPath(); AG.moveTo(100, 122); AG.lineTo(166, 122); AG.lineTo(198, 300); AG.lineTo(72, 300); AG.fill(); }
    }
    AG.globalAlpha = 1; AG.fillStyle = '#000a'; AG.fillRect(0, 292, PW, 92);
    AG.fillStyle = ink === '#3a1428' ? '#ffd8e4' : ink; AG.textAlign = 'center'; AG.font = '800 34px "Barlow Condensed", Impact, sans-serif'; AG.fillText(brand, 128, 332, 236);
    AG.font = '600 20px "Barlow Condensed", sans-serif'; AG.fillStyle = '#fff'; AG.fillText(line, 128, 362, 232);
    AG.strokeStyle = '#ffffff55'; AG.lineWidth = 6; AG.strokeRect(3, 3, PW - 6, PH - 6); AG.restore(); atlasTex.needsUpdate = true;
  };
  paint(null);
  if (motif.startsWith('art:') && ART[motif.slice(4)]) { const img = new Image(); img.onload = () => paint(img); img.src = ART[motif.slice(4)]; }
});
const posterM = new T.MeshStandardMaterial({ map: atlasTex, emissiveMap: atlasTex, emissive: 0xffffff, emissiveIntensity: .2, roughness: .35, metalness: .1 });
const posterGeo = ADS.map((_, i) => { const g = new T.PlaneGeometry(1, 1), uv = g.attributes.uv, c = i % 4, r = i / 4 | 0; for (let k = 0; k < uv.count; k++) uv.setXY(k, (c + uv.getX(k)) / 4, 1 - (r + 1 - uv.getY(k)) / 3); return g; });
let adN = 0;
function poster(x, y, z, ry, w, h, i) { const m = new T.Mesh(posterGeo[(i ?? adN++ * 5) % ADS.length], posterM); m.position.set(x, y, z); m.rotation.y = ry; m.scale.set(w, h, 1); scene.add(m); return m; }
/* bus stops */
for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
  const key = i + ',' + j; if ((i + j * 3) % 3 || OPEN.has(key) || PARKS.includes(key)) continue;
  const x = blockC(i) + 9, z = blockC(j) + 26.7;
  box(4.4, .14, 1.7, cm(0x23262e), x, 2.75, z - .2, scene); for (const e of [-2, 2]) box(.12, 2.7, .12, chromeM, x + e, 1.35, z - .9, scene);
  box(2.4, .12, .5, cm(0x8a6a48), x - .7, .55, z - .7, scene); box(1.5, 2.2, .16, cm(0x17181d), x + 1.3, 1.45, z - .9, scene);
  poster(x + 1.3, 1.45, z - .81, 0, 1.35, 2.02); poster(x + 1.3, 1.45, z - .99, Math.PI, 1.35, 2.02);
  addCollider(x - 2.1, x + 2.1, z - 1, z - .6, 2.6); sign('BUS 6 · HARBOUR LOOP', '#3fe0c5', x - .7, 2.4, z - .86, 0, 2.6);
}
/* banners on the lamp posts, windows of the walk-in places, billboards */
lamps.forEach(([x, z], i) => { if (i % 3) return; const e = i % 2 ? 1 : -1; for (const [ry, dz] of [[0, .03], [Math.PI, -.03]]) poster(x + e * .62, 3.5, z + dz, ry, .9, 1.5, i % ADS.length); });
units.forEach(u => { if (u.kind === 'outlet' || u.kind === 'tower' || u.kind === 'casino') return; const door = u.W > 30 ? 18 : 12, seg = (u.W - door) / 2, ry = u.s > 0 ? Math.PI : 0; for (const e of [-1, 1]) poster(u.cx + e * (door / 2 + seg * .5), 2.3, u.f - u.s * .14, ry, Math.min(1.8, seg - .6), 2.5); });
function adBoard(x, z, ry, i) {
  const c = Math.cos(ry), s = Math.sin(ry);
  for (const e of [-3.4, 3.4]) { box(.3, 5, .3, cm(0x3a3d45), x + c * e, 2.5, z - s * e, scene); addCollider(x + c * e - .2, x + c * e + .2, z - s * e - .2, z - s * e + .2, 5); }
  const back = box(9.4, 6.4, .2, cm(0x17181d), x, 7.6, z, scene); back.rotation.y = ry;
  for (const [d, r] of [[.13, ry], [-.13, ry + Math.PI]]) { poster(x + s * d - c * 2.25, 7.6, z + c * d + s * 2.25, r, 4.3, 6, i); poster(x + s * d + c * 2.25, 7.6, z + c * d - s * 2.25, r, 4.3, 6, i + 5); }
}
LOTS.forEach((k, n) => { const [i, j] = k.split(',').map(Number); adBoard(blockC(i) - 18, blockC(j) - 18, .7, n * 2); adBoard(blockC(i) + 18, blockC(j) + 18, -2.4, n * 2 + 1); });
[[EDGE + 24, -40, -1.57], [EDGE + 24, 46, -1.57], [EDGE + 24, 172, -1.57], [-(EDGE + 24), -74, 1.57], [-(EDGE + 24), 74, 1.57], [-(EDGE + 24), 190, 1.57], [-(EDGE + 24), -190, 1.57]].forEach(([x, z, r], i) => adBoard(x, z, r, i + 1));

/* ---------- night spots: music, lights and dancing ---------- */
const nightSpots = [['Boardwalk Beats', 0, EDGE + 12, 'sand'], ['Stadium Plaza', -(EDGE + 40), 62, ''], ['Lantern Park', blockC(5), blockC(5), ''], ['Casino Forecourt', EDGE + 92, -58, '']];
const danceTiles = [], sweeps = [];
nightSpots.forEach(([name, x, z], n) => {
  for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) { const t = dyn(flat(2.2, 2.2, new T.MeshBasicMaterial({ color: 0x23262e, toneMapped: false }), x - 4.6 + a * 2.3, .075, z - 3 + b * 2.3)); danceTiles.push({ t, k: a * 3 + b * 5 + n, n }); }
  box(5, 1.3, 1.6, cm(0x17181d), x, .65, z - 6.4, scene); box(4.6, .12, .9, lit(0x3fe0ff), x, 1.35, z - 6.4, scene); addCollider(x - 2.5, x + 2.5, z - 7.2, z - 5.6, 1.3);
  for (const e of [-1, 1]) { box(1.8, 2.8, 1.4, cm(0x1a1d26), x + e * 5.4, 1.4, z - 6.4, scene); for (const y of [.8, 1.9]) box(1.1, .8, .06, cm(0x3a3d45), x + e * 5.4, y, z - 5.68, scene); box(.25, 6, .25, chromeM, x + e * 7.5, 3, z + 5.5, scene); box(.25, 6, .25, chromeM, x + e * 7.5, 3, z - 7, scene); addCollider(x + e * 5.4 - .9, x + e * 5.4 + .9, z - 7.1, z - 5.7, 2.8);
    for (let k = 0; k <= 12; k++) box(.18, .18, .18, lit([0xffd86b, 0xff5d8f, 0x3fe0c5][k % 3]), x + e * 7.5, 6 - Math.sin(k / 12 * Math.PI) * .8, z - 7 + k * 12.5 / 12, scene);
    const beam = dyn(new T.Mesh(new T.ConeGeometry(1.6, 11, 14, 1, true).translate(0, -5.5, 0), new T.MeshBasicMaterial({ color: e > 0 ? 0xff4f9a : 0x3fe0ff, transparent: true, opacity: .1, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }))); beam.position.set(x + e * 7.5, 6.2, z - 7); scene.add(beam); sweeps.push({ m: beam, e, x, z }); }
  sign(name.toUpperCase(), '#ff4f9a', x, 4.4, z - 6.8, 0, 7);
});

/* ---------- a big light crowd: instanced, so hundreds cost a handful of draws ---------- */
const CROWD = TOUCH ? 260 : 400;
let crowdCap = CROWD;
const limb = (w, h, d) => new T.BoxGeometry(w, h, d).translate(0, -h / 2, 0);
const crowdParts = [new T.BoxGeometry(.6, .72, .34), new T.BoxGeometry(.4, .42, .4), limb(.23, .82, .26), limb(.23, .82, .26), limb(.17, .7, .2), limb(.17, .7, .2)].map(g => { const im = new T.InstancedMesh(g, mat(0xffffff, { roughness: .8 }), CROWD); im.frustumCulled = false; for (let i = 0; i < CROWD; i++) im.setColorAt(i, new T.Color(0xffffff)); scene.add(im); return im; });
const crowd = [];
function member(o) { const q = Object.assign({ phase: rand(0, 6.3), v: rand(1, 1.7), yaw: rand(0, 6.3), shirt: new T.Color(pick([0xe85d75, 0x3fa7d6, 0xf2b134, 0x6bbf59, 0xf4f1e8, 0x9b6bd1, 0x2d3142, 0xff7f50, 0x17181d])), pants: new T.Color(pick([0x222a3a, 0x17181d, 0xe4cd9a, 0x3a4a6a])), skin: new T.Color(pick(skinTones)) }, o); crowd.push(q); return q; }
nightSpots.forEach(([, x, z]) => { for (let k = 0; k < 8; k++) member({ x: x + rand(-5, 5), z: z + rand(-3, 4.5), dance: true, style: k % 3, yaw: Math.PI + rand(-.7, .7) }); });
/* strollers circle the blocks and fill the new districts */
const loopOf = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const beats = [];
for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) beats.push(loopOf(blockC(i) - 26.6, blockC(j) - 26.6, blockC(i) + 26.6, blockC(j) + 26.6));
for (let i = 0; i < 140; i++) { const path = beats[i % beats.length], k = i / 32 & 3, a = path[k], b = path[(k + 1) % 4], t = Math.random(); member({ x: lerp(a[0], b[0], t), z: lerp(a[1], b[1], t), path, leg: (k + 1) % 4 }); }
for (const [x0, z0, x1, z1, n] of [[-505, -110, -322, -97, 4], [-505, 97, -322, 110, 4], [EDGE + 42, 184, EDGE + 118, 204, 4], [EDGE + 42, -248, EDGE + 118, -228, 4], [-(EDGE + 212), 210, -(EDGE + 138), 230, 3], [EDGE + 62, -60, EDGE + 122, -40, 3]])
  for (let i = 0; i < n; i++) member({ x: rand(x0, x1), z: rand(z0, z1), path: loopOf(x0, z0 + rand(-1.5, 1.5), x1, z1 + rand(-1.5, 1.5)), leg: i % 4 });
const cObj = new T.Object3D(), cArm = new T.Object3D(); cObj.rotation.order = cArm.rotation.order = 'YXZ';
function updateCrowd(dt) {
  const cdt = Math.min(Math.max(dt || 0, 0), 0.12);
  const dark = darkness(), t = performance.now() / 1000; let n = 0;
  const cr = VIEW_TIER.crowdR;
  const capEff = VIEW_TIER.air ? Math.min(crowdCap, 48) : VIEW_TIER.fast ? Math.min(crowdCap, 90) : crowdCap;
  const skipFarMove = VIEW_TIER.air && VIEW_TIER.alt > 45;
  for (const q of crowd) {
    const far = Math.abs(q.x - P.x) > cr || Math.abs(q.z - P.z) > cr;
    if (q.path && (!skipFarMove || !far)) {
      const g = q.path[q.leg], d = Math.hypot(g[0] - q.x, g[1] - q.z);
      const qv = Math.max(q.v || 1.3, 0.85);
      q.still = false;
      if (d < .8) q.leg = (q.leg + 1) % q.path.length; else { q.yaw = Math.atan2(g[0] - q.x, g[1] - q.z); q.x += (g[0] - q.x) / d * qv * cdt; q.z += (g[1] - q.z) / d * qv * cdt; }
    }
    if (far || n >= capEff || (q.dance && dark < .45)) continue;
    const reactHop = q.reactT > 0 ? Math.abs(Math.sin(t * 14 + q.phase)) * 0.16 : 0;
    const reactArms = q.reactT > 0 && (q.reactKind === 'startle' || q.reactKind === 'dodge' || q.reactKind === 'honk');
    const animV = Math.max(q.v || 1.3, 0.9);
    const beat = t * 7.6 + q.phase, step = q.dance || (q.still && !q.path) ? 0 : Math.sin(t * animV * 5 + q.phase) * .55, bob = (q.dance ? Math.abs(Math.sin(beat)) * .14 : Math.abs(step) * .05) + reactHop;
    const yaw = q.yaw + (q.dance ? Math.sin(t * 1.9 + q.phase) * .7 : 0), c = Math.cos(yaw), s = Math.sin(yaw);
    const put = (im, lx, ly, rx, rz, color) => { cArm.position.set(q.x + c * lx, ly + bob, q.z - s * lx); cArm.rotation.set(rx, yaw, rz); cArm.updateMatrix(); im.setMatrixAt(n, cArm.matrix); im.setColorAt(n, color); };
    put(crowdParts[0], 0, 1.18, 0, q.dance ? Math.sin(beat) * .12 : (reactArms ? Math.sin(t * 16 + q.phase) * .14 : 0), q.shirt); put(crowdParts[1], 0, 1.76, 0, 0, q.skin);
    const kick = q.dance ? Math.sin(beat) * (q.style === 1 ? .35 : .12) : step;
    put(crowdParts[2], -.15, .83, kick, 0, q.pants); put(crowdParts[3], .15, .83, -kick, 0, q.pants);
    const up = q.dance ? (q.style === 0 ? -2.7 + Math.sin(beat) * .4 : q.style === 1 ? -1.3 + Math.sin(beat) * 1 : -.5 + Math.sin(beat * .5) * 1.6) : 0;
    const rArmL = reactArms ? -2.25 + Math.sin(t * 18 + q.phase) * .35 : -step * .8;
    const rArmR = reactArms ? -2.25 - Math.sin(t * 18 + q.phase) * .35 : step * .8;
    put(crowdParts[4], -.42, 1.52, q.dance ? up : rArmL, q.dance ? -.3 : (reactArms ? -.35 : 0), q.shirt); put(crowdParts[5], .42, 1.52, q.dance ? (q.style === 2 ? -up - 1 : up) : rArmR, q.dance ? .3 : (reactArms ? .35 : 0), q.shirt);
    n++;
  }
  for (const im of crowdParts) { im.count = n; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
}

/* ---------- glass and light details ---------- */
paneM.envMapIntensity = 2.4; paneM.roughness = .02; glassM.envMapIntensity = 2;
const halo = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(lamps.flatMap(([x, z]) => [x, 4.75, z]), 3)), new T.PointsMaterial({ map: blobTex, color: 0xffc478, size: 3.4, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }));
halo.frustumCulled = false; scene.add(halo);
const spill = decalField(blobTex, units.map(u => [u.cx, u.f - u.s * 2.6, u.W * .95, 7]), 0, .085, true);
const nightFacade = () => { const d = darkness(); for (const m of curtain) m.emissiveIntensity = d * 1.25; posterM.emissiveIntensity = .12 + d * .75; halo.material.opacity = d * .75; halo.visible = d > .05; spill.material.opacity = d * .34; spill.visible = d > .05; };

/* ---------- your music, by what you are doing ---------- */
const MOODS = [['walk', 'Walking'], ['drive', 'Driving'], ['indoor', 'Indoors'], ['fly', 'Flying'], ['chase', 'Police chase']];
const music = { lists: { walk: [], drive: [], indoor: [], fly: [], chase: [] }, at: {}, mood: 'walk', want: 'walk', hold: 0, on: save.music !== false, ac: null, decks: null, live: 0, synthG: null, next: 0, step: 0, title: '' };
const SYNTH = { walk: { bpm: 84, root: 48, prog: [0, -3, 5, 2], wave: 'triangle', kick: 8, hat: 4, name: 'Boardwalk Walk' }, drive: { bpm: 108, root: 41, prog: [0, -4, 3, -2], wave: 'sawtooth', kick: 4, hat: 2, name: 'Coast Road' },
  indoor: { bpm: 72, root: 50, prog: [0, 5, -3, 2], wave: 'sine', kick: 16, hat: 4, name: 'Lobby Glass' }, fly: { bpm: 96, root: 55, prog: [0, 7, 4, 5], wave: 'triangle', kick: 16, hat: 8, name: 'Above Calder' },
  chase: { bpm: 152, root: 38, prog: [0, 1, 0, 6], wave: 'square', kick: 2, hat: 1, name: 'Hot Pursuit' }, dance: { bpm: 122, root: 43, prog: [0, 0, 5, 3], wave: 'square', kick: 4, hat: 2, name: 'Night set' } };
const hz9 = n => 440 * 2 ** ((n - 69) / 12);
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
function unlockMusic() {
  if (music.ac) { if (music.ac.state !== 'running' && state !== 'paused') music.ac.resume(); return; }
  try {
    const ac = music.ac = new (window.AudioContext || window.webkitAudioContext)();
    /* everything this context plays goes through one gain, for the mixer and for lowering music under dialogue */
    music.master = ac.createGain(); music.master.connect(ac.destination);
    music.synthG = ac.createGain(); music.synthG.gain.value = 0; music.synthG.connect(music.master); music.next = ac.currentTime;
    music.decks = [0, 1].map(() => {
      const el = new Audio(); el.preload = 'auto'; el.setAttribute('playsinline', ''); const d = { el, g: ac.createGain(), mood: null, url: '' };
      d.g.gain.value = 0; try { ac.createMediaElementSource(el).connect(d.g).connect(music.master); } catch (e) { d.raw = true; }
      el.src = SILENT; el.play().catch(() => {});
      el.onended = () => { if (d.mood) { nextTrack(d.mood); } };
      return d;
    });
  } catch (e) { music.ac = null; }
}
for (const n of ['pointerdown', 'keydown', 'touchend']) addEventListener(n, unlockMusic, { passive: true, capture: true });
/* if the app will not let an audio element open a local file, decode it and play it directly */
async function playDecoded(d, m, tr) {
  try {
    const buf = await music.ac.decodeAudioData(await tr.blob.arrayBuffer());
    if (d.mood !== m || d.tr !== tr) return;
    const src = music.ac.createBufferSource(); src.buffer = buf; src.connect(d.g); src.onended = () => { if (d.buf === src) nextTrack(m); }; stopDecoded(d); d.buf = src; src.start();
  } catch (e) { banner('', 'That song could not be played', '#ffb347', 2); }
}
function stopDecoded(d) { const s = d.buf; d.buf = null; if (s) try { s.stop(); } catch (e) {} }
function playMood(m) {
  if (!music.decks) return;
  const list = music.lists[m], old = music.decks[music.live];
  if (old.mood) music.at[old.mood] = { i: music.at[old.mood]?.i || 0, t: old.el.currentTime || 0 };
  old.mood = null; setTimeout(() => { if (!old.mood) { old.el.pause(); stopDecoded(old); } }, 1600);
  fadeTo(old, 0); music.title = '';
  if (!list || !list.length) return;
  music.live = 1 - music.live; const d = music.decks[music.live], at = music.at[m] || (music.at[m] = { i: 0, t: 0 }), tr = list[at.i % list.length];
  d.mood = m; d.tr = tr; stopDecoded(d); d.el.onerror = () => playDecoded(d, m, tr); if (d.url) URL.revokeObjectURL(d.url); d.url = URL.createObjectURL(tr.blob); d.el.src = d.url; music.title = tr.name;
  d.el.onloadedmetadata = () => { if (at.t && at.t < d.el.duration - 2) d.el.currentTime = at.t; };
  d.el.play().catch(() => {}); fadeTo(d, .75);
}
function fadeTo(d, v) { const t = music.ac.currentTime; d.g.gain.cancelScheduledValues(t); d.g.gain.setTargetAtTime(v, t, .4); if (d.raw) d.el.volume = v; }
function nextTrack(m = music.mood) { const list = music.lists[m]; if (!list?.length) return; music.at[m] = { i: ((music.at[m]?.i || 0) + 1) % list.length, t: 0 }; if (music.decks) { music.decks[music.live].mood = null; playMood(m); } }
let soundOn = true;
function moodNow() {
  if (wanted) return 'chase';
  if (P.car) return P.car.def.air ? 'fly' : 'drive';
  return insideUnit || venues.some(v => P.x > v.x0 && P.x < v.x1 && P.z > v.z0 && P.z < v.z1) ? 'indoor' : 'walk';
}
function updateMusic(dt) {
  if (!music.ac) return;
  const m = moodNow(), dark = darkness();
  let near = 0; if (dark > .45 && !P.car && !wanted) for (const [, x, z] of nightSpots) near = Math.max(near, clamp(1 - (Math.hypot(P.x - x, P.z - z) - 8) / 30, 0, 1));
  const club = near > .15, key = club ? 'dance' : m;
  if (m !== music.want) { music.want = m; music.hold = .7; }
  if ((music.hold -= dt) <= 0 && music.want !== music.mood) { music.mood = music.want; music.started = false; }
  const audible = music.on && soundOn;
  if (!music.started) { music.started = true; playMood(audible ? music.mood : null); }
  const d = music.decks[music.live]; if (d.mood) fadeTo(d, audible ? (club ? .75 * (1 - near) : .75) : 0);
  const own = !club && music.lists[music.mood].length, t = music.ac.currentTime, s = SYNTH[club ? 'dance' : music.mood];
  music.synthG.gain.setTargetAtTime(!audible || own ? 0 : club ? .5 * near : music.mood === 'chase' ? .3 : .16, t, .5);
  if (!audible || own) { music.next = t; return; }
  if (music.next < t - .2) music.next = t;
  const note = (f, dur, vol, type, at) => { const o = music.ac.createOscillator(), g = music.ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.001, at); g.gain.linearRampToValueAtTime(vol, at + .012); g.gain.exponentialRampToValueAtTime(.001, at + dur); o.connect(g).connect(music.synthG); o.start(at); o.stop(at + dur + .02); };
  while (music.next < t + .18) {
    const sd = 60 / s.bpm / 4, i = music.step, root = s.root + s.prog[(i >> 4) % 4], at = music.next;
    if (i % s.kick === 0) { note(90, .14, .9, 'sine', at); note(48, .2, .9, 'sine', at); }
    if (i % s.hat === s.hat >> 1) note(7200 + (i % 3) * 400, .025, .05, 'square', at);
    if (i % 16 === 0) for (const k of [0, 3, 7]) note(hz9(root + 12 + k), sd * 15, .12, 'triangle', at);
    if (i % (key === 'fly' || key === 'indoor' ? 4 : 2) === 0) note(hz9(root - 12 + (i % 8 === 6 ? 12 : 0)), sd * 1.8, .3, s.wave, at);
    if ((i >> 6) % 2 && i % 3 === 0) note(hz9(root + 24 + [0, 3, 7, 10, 12, 7][i % 6]), sd * 2.4, .1, 'sine', at);
    music.next += sd; music.step++;
  }
}
/* songs are kept on this device so they survive a reload */
let dbp = null;
const db = () => dbp || (dbp = new Promise((ok, no) => { const r = indexedDB.open('saltline-music', 1); r.onupgradeneeded = () => r.result.createObjectStore('t', { autoIncrement: true }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
const songStore = async (mode, run) => { try { const d = await db(); return await new Promise(ok => { const tx = d.transaction('t', mode), out = run(tx.objectStore('t')); tx.oncomplete = () => ok(out?.result); tx.onerror = tx.onabort = () => ok(null); }); } catch (e) { return null; } };
songStore('readonly', s => s.getAll()).then(all => { for (const r of all || []) music.lists[r.mood]?.push(r); drawMusic(); });
async function addSongs(mood, files) {
  let kept = true;
  for (const f of files) { const r = { mood, name: f.name.replace(/\.[^.]+$/, ''), blob: f }; music.lists[mood].push(r); if (await songStore('readwrite', s => s.add(r)) == null) kept = false; }
  if (mood === music.mood) music.started = false;
  $('mp3note').textContent = kept ? 'Saved on this device. Files are not uploaded anywhere.' : 'Added for this visit only. This app would not save them.'; drawMusic();
}
async function clearSongs(mood) {
  music.lists[mood].length = 0; delete music.at[mood]; if (mood === music.mood) music.started = false;
  try { const d = await db(), tx = d.transaction('t', 'readwrite'), cur = tx.objectStore('t').openCursor(); cur.onsuccess = () => { const c = cur.result; if (!c) return; if (c.value.mood === mood) c.delete(); c.continue(); }; } catch (e) {}
  drawMusic();
}
const panel = document.createElement('div'); panel.id = 'mp3'; panel.hidden = true;
panel.innerHTML = '<div class="box"><h2>Music player</h2><p>Add your own songs for each activity. The game switches by itself. Rows with no songs play the built-in station.</p><div id="mp3rows"></div><p id="mp3note"></p><div class="foot"><button id="mp3on"></button><button id="mp3next">Next song</button><button id="mp3close">Back to game</button></div></div>';
document.body.appendChild(panel);
const chip = document.createElement('button'); chip.id = 'mp3chip'; document.body.appendChild(chip);
function drawMusic() {
  const rows = $('mp3rows'); if (!rows) return; rows.textContent = '';
  for (const [k, label] of MOODS) {
    const r = document.createElement('div'); r.className = 'r' + (k === music.mood ? ' on' : '');
    const info = document.createElement('span'), list = music.lists[k]; info.innerHTML = `<b>${label}</b><small></small>`; info.lastChild.textContent = list.length ? `${list.length} song${list.length > 1 ? 's' : ''} · ${list[(music.at[k]?.i || 0) % list.length].name}` : 'Built-in: ' + SYNTH[k].name;
    const add = document.createElement('label'); add.textContent = 'Add songs'; const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'audio/*,.mp3,.m4a,.wav,.aac'; inp.multiple = true; inp.id = 'mp3-' + k; inp.onchange = () => { unlockMusic(); addSongs(k, [...inp.files]); }; add.appendChild(inp);
    r.append(info, add); if (list.length) { const x = document.createElement('button'); x.textContent = 'Clear'; x.onclick = () => clearSongs(k); r.appendChild(x); }
    rows.appendChild(r);
  }
  $('mp3on').textContent = 'Music: ' + (music.on ? 'on' : 'off');
}
let musicBack = 'play';
function openMusic() { if (state === 'title') return; if (!panel.hidden) return; if (state === 'phone') closePhone(); musicBack = state === 'paused' ? 'paused' : 'play'; state = 'phone'; firing = false; unlockMusic(); panel.hidden = false; drawMusic(); }
function closeMusic() { panel.hidden = true; state = musicBack; }
$('mp3close').onclick = closeMusic; chip.onclick = openMusic;
$('mp3next').onclick = () => { unlockMusic(); nextTrack(); setTimeout(drawMusic, 50); };
$('mp3on').onclick = () => { music.on = !music.on; save.music = music.on; persist(); music.started = false; drawMusic(); };
/* the player runs even while its panel is open, so changes are heard at once */
setInterval(() => { if (state === 'phone' && !panel.hidden) updateMusic(.1); }, 100);
document.addEventListener('visibilitychange', () => { if (!music.ac) return; if (document.hidden) { music.ac.suspend(); music.decks.forEach(d => d.el.pause()); } else { music.ac.resume(); music.started = false; } });
Audio_.ownMusic = true;
Audio_.radio = () => { nextTrack(); return music.title || SYNTH[music.mood].name; };
const _toggle9 = Audio_.toggle; Audio_.toggle = () => (soundOn = _toggle9());
menuBtn(() => 'Music player', () => openMusic());
const _openPhone9 = openPhone;
openPhone = () => {
  _openPhone9(); if (state !== 'phone') return;
  const b = document.createElement('button'); b.textContent = 'Music player'; b.onclick = openMusic; const list = $('phonelist'); list.insertBefore(b, list.children[1] || null);
};

/* ---------- a camera that settles into whatever you are doing ---------- */
const rig = { d: 6, h: 1.8, fov: 68, sh: 0, f: new T.Vector3(), has: false, mode: 'walk' };
function camWant() {
  const c = P.car, spd = c ? Math.abs(speedOf(c)) : 0, heat_ = wanted ? 1 : 0;
  if (c && c.def.air) return { mode: 'fly', d: 16 + spd * .06, h: 2.6, fov: 76, sh: 0, pitch: .38 };
  if (c && c.def.bike) return { mode: 'bike', d: 6 + spd * .04 + heat_, h: 1.7, fov: 72 + spd * .3 + heat_ * 4, sh: 0, pitch: .18 };
  if (c) return { mode: 'drive', d: 8.6 + spd * .06 + heat_ * 1.6, h: 2.1, fov: 68 + spd * .33 + heat_ * 5, sh: 0, pitch: heat_ ? .3 : .23 };
  if (swim.on) return { mode: 'swim', d: 7.2, h: 1.5, fov: 64, sh: 0, pitch: .3 };
  if (P.weapon > 0 && (P.aim > 0 || firing)) return { mode: 'aim', d: 4, h: 1.8, fov: 56, sh: .95 };
  if (insideUnit) return { mode: 'inside', d: insideUnit.W > 40 ? 6 : 4.4, h: 2.3, fov: 76, sh: .25, pitch: .24 };
  if (darkness() > .45 && nightSpots.some(([, x, z]) => Math.hypot(P.x - x, P.z - z) < 14)) return { mode: 'dance', d: 8.4, h: 2.4, fov: 72, sh: 0, pitch: .3 };
  return { mode: 'walk', d: P.weapon > 0 ? 5.2 : 6, h: 1.8, fov: wanted ? 74 : 67, sh: P.weapon > 0 ? .7 : 0 };
}
const _updateCamera9 = updateCamera;
updateCamera = dt => {
  if (state === 'title') { rig.has = false; return _updateCamera9(dt); }
  lookIdle += dt;
  const w = camWant(), k = 1 - Math.exp(-dt * 2.3);
  rig.mode = w.mode; rig.d = lerp(rig.d, w.d, k); rig.h = lerp(rig.h, w.h, k); rig.sh = lerp(rig.sh, w.sh, k * 1.6); rig.fov = lerp(rig.fov, w.fov - (focusOn ? 8 : 0), k);
  if (P.car && lookIdle > 1.2) { const back = speedOf(P.car) < -3 ? Math.PI : 0; camYaw += angDiff(P.car.yaw + back, camYaw) * Math.min(1, dt * 3); }
  if (w.pitch !== undefined && lookIdle > 1.2) camPitch = lerp(camPitch, w.pitch, k * .8);
  const rx = -Math.cos(camYaw), rz = Math.sin(camYaw), goal = new T.Vector3(P.x + rx * rig.sh, P.y + rig.h, P.z + rz * rig.sh);
  if (!rig.has || rig.f.distanceTo(goal) > 14) { rig.f.copy(goal); rig.has = true; } else rig.f.lerp(goal, 1 - Math.exp(-dt * (P.car ? 18 : 13)));
  const dir = new T.Vector3(-Math.sin(camYaw) * Math.cos(camPitch), Math.sin(camPitch), -Math.cos(camYaw) * Math.cos(camPitch));
  const d = Math.max(1, rayWorld(rig.f, dir, rig.d) - .35);
  camPos.copy(rig.f).addScaledVector(dir, d); camPos.y = Math.max(.4, camPos.y); camera.position.copy(camPos);
  if (save.shake === false) shake = 0;
  if (shake > 0) { camera.position.x += rand(-shake, shake) * .4; camera.position.y += rand(-shake, shake) * .4; shake = Math.max(0, shake - dt * 2.5); }
  camera.lookAt(rig.f.clone().addScaledVector(dir, -20));
};

/* ---------- layered view compression & distance blur ---------- */
if (save.noir === undefined) save.noir = true;
const VIEW_TIER = {
  mode: 'foot', air: false, fast: false, alt: 0, spd: 0,
  nearR: 75, midR: 150, farR: 430, crowdR: 75, fleetR: 165,
  pauseAStar: false, skipTrafficGrid: false,
  blurStrength: .25, midSpan: 55, farSpan: 135, hazeAmt: .18,
  scaleCap: 1, camFar: 540, fogNear: 115, fogFar: 420,
  frame: 0, fogColor: new T.Color(0x9cb4cc)
};
function updateViewTier() {
  const c = P.car, alt = c?.def.air ? Math.max(0, c.y || 0) : Math.max(0, camera.position.y - 6);
  const spd = c ? Math.hypot(c.vx || 0, c.vz || 0) : Math.hypot(move?.vx || 0, move?.vz || 0);
  VIEW_TIER.alt = alt; VIEW_TIER.spd = spd; VIEW_TIER.frame++;
  let targetCamFar = 540, targetFogNear = 115, targetFogFar = 420;
  let targetMidSpan = 58, targetFarSpan = 145, targetHaze = .16, targetBlur = .35;
  if (c?.def.air || alt > 8) {
    VIEW_TIER.mode = 'air'; VIEW_TIER.air = true; VIEW_TIER.fast = false;
    VIEW_TIER.nearR = 50; VIEW_TIER.midR = 105; VIEW_TIER.farR = 230;
    VIEW_TIER.crowdR = 38; VIEW_TIER.fleetR = 90;
    VIEW_TIER.pauseAStar = true; VIEW_TIER.skipTrafficGrid = true;
    VIEW_TIER.scaleCap = TOUCH ? .72 : .85;
    targetCamFar = 300; targetFogNear = 58; targetFogFar = 225;
    targetMidSpan = 34; targetFarSpan = 88; targetHaze = .55; targetBlur = 1.0;
  } else if (spd > 17) {
    VIEW_TIER.mode = 'fast'; VIEW_TIER.air = false; VIEW_TIER.fast = true;
    VIEW_TIER.nearR = 52; VIEW_TIER.midR = 98; VIEW_TIER.farR = 255;
    VIEW_TIER.crowdR = 42; VIEW_TIER.fleetR = 100;
    VIEW_TIER.pauseAStar = true; VIEW_TIER.skipTrafficGrid = true;
    VIEW_TIER.scaleCap = TOUCH ? .78 : .9;
    targetCamFar = 330; targetFogNear = 68; targetFogFar = 250;
    targetMidSpan = 38; targetFarSpan = 96; targetHaze = .44; targetBlur = .85;
  } else if (c && spd > 4) {
    VIEW_TIER.mode = 'cruise'; VIEW_TIER.air = false; VIEW_TIER.fast = false;
    VIEW_TIER.nearR = 65; VIEW_TIER.midR = 125; VIEW_TIER.farR = 340;
    VIEW_TIER.crowdR = 58; VIEW_TIER.fleetR = 130;
    VIEW_TIER.pauseAStar = false; VIEW_TIER.skipTrafficGrid = false;
    VIEW_TIER.scaleCap = 1;
    targetCamFar = 430; targetFogNear = 90; targetFogFar = 330;
    targetMidSpan = 48; targetFarSpan = 122; targetHaze = .28; targetBlur = .58;
  } else {
    VIEW_TIER.mode = 'foot'; VIEW_TIER.air = false; VIEW_TIER.fast = false;
    VIEW_TIER.nearR = 75; VIEW_TIER.midR = 150; VIEW_TIER.farR = 430;
    VIEW_TIER.crowdR = 75; VIEW_TIER.fleetR = 165;
    VIEW_TIER.pauseAStar = false; VIEW_TIER.skipTrafficGrid = false;
    VIEW_TIER.scaleCap = 1;
  }
  VIEW_TIER.blurStrength += (targetBlur - VIEW_TIER.blurStrength) * .12;
  VIEW_TIER.midSpan += (targetMidSpan - VIEW_TIER.midSpan) * .12;
  VIEW_TIER.farSpan += (targetFarSpan - VIEW_TIER.farSpan) * .12;
  VIEW_TIER.hazeAmt += (targetHaze - VIEW_TIER.hazeAmt) * .12;
  VIEW_TIER.camFar += (targetCamFar - VIEW_TIER.camFar) * .08;
  VIEW_TIER.fogNear += (targetFogNear - VIEW_TIER.fogNear) * .08;
  VIEW_TIER.fogFar += (targetFogFar - VIEW_TIER.fogFar) * .08;
  if (Math.abs(camera.far - VIEW_TIER.camFar) > 8) {
    camera.far = Math.round(VIEW_TIER.camFar);
    camera.updateProjectionMatrix();
  }
  if (scene.fog) {
    const rainFar = 520 - (weather?.rain || 0) * 250;
    scene.fog.near = VIEW_TIER.fogNear;
    scene.fog.far = Math.min(rainFar, VIEW_TIER.fogFar);
    VIEW_TIER.fogColor.copy(scene.fog.color);
  }
}

/* ---------- finishing pass: 3-layer distance blur compression & light noir ---------- */
const fxU = {
  map: { value: null }, depth: { value: null }, amount: { value: 1 },
  texel: { value: new T.Vector2() }, near: { value: .3 }, far: { value: 540 },
  focus: { value: 45 }, blur: { value: 1 },
  midSpan: { value: 55 }, farSpan: { value: 135 },
  haze: { value: new T.Color(0x9cb4cc) }, hazeAmt: { value: .16 }
};
const fxScene = new T.Scene(), fxCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const fxQuad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: fxU,
  vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `uniform sampler2D map;uniform sampler2D depth;uniform float amount;uniform float near;uniform float far;uniform float focus;uniform float blur;uniform float midSpan;uniform float farSpan;uniform vec3 haze;uniform float hazeAmt;uniform vec2 texel;varying vec2 vU;
float dist(vec2 u){float d=texture2D(depth,u).x;return near*far/(far-d*(far-near));}
void main(){
  vec2 c=vU-.5; float r2=dot(c,c);
  vec2 off=c*r2*.009*amount;
  vec3 col=vec3(texture2D(map,vU-off).r, texture2D(map,vU).g, texture2D(map,vU+off).b);
  float z=dist(vU);
  float isSky=step(far*.92,z);
  float mid=smoothstep(focus,focus+midSpan,z)*(1.-isSky);
  float farK=smoothstep(focus+midSpan*.65,focus+farSpan,z)*(1.-isSky);
  float bMid=mid*blur;
  if(bMid>.03){
    vec2 d1=vec2(1.,.6)*bMid*texel*3.5;
    vec3 acc=col*1.4+texture2D(map,vU+d1).rgb+texture2D(map,vU-d1).rgb;
    float w=3.4;
    float bFar=farK*blur;
    if(bFar>.03){
      vec2 d2=vec2(-.7,1.15)*bFar*texel*8.5;
      acc+=(texture2D(map,vU+d2).rgb+texture2D(map,vU-d2).rgb)*1.25;
      w+=2.5;
    }
    col=acc/w;
    col=mix(col,haze,farK*hazeAmt);
  }
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  vec3 o=gl_FragColor.rgb;
  float l=dot(o,vec3(.299,.587,.114));
  vec3 n=mix(vec3(l),o,.84);
  n=mix(n,n*n*(3.-2.*n),.22);
  n+=vec3(-.012,.002,.022)*(1.-l)+vec3(.024,.008,-.016)*l;
  n*=1.-smoothstep(.16,.62,r2)*.34;
  gl_FragColor.rgb=mix(o,n,amount);
}` }));
fxQuad.frustumCulled = false; fxScene.add(fxQuad);
const gov = { scale: DEVICE === 'low' ? .8 : 1, t: 0, n: 0, last: 0, fps: 60, calls: 0 };
let fxRT = null; const fxSize = new T.Vector2();
const FX_TARGET = { type: TARGET_TYPE, samples: renderer.capabilities.isWebGL2 && !TOUCH ? 2 : 0 };
const fpsEl = document.createElement('div'); fpsEl.id = 'fps'; document.body.appendChild(fpsEl);
renderer.shadowMap.autoUpdate = false; let shadowTick = 0;
function present() {
  updateViewTier();
  const now = performance.now(), ms = now - (gov.last || now); gov.last = now;
  if (ms > 0 && ms < 250) { gov.t += ms; gov.n++; }
  if (gov.t > 1500) {
    const avg = gov.t / gov.n; gov.fps = 1000 / avg; gov.t = gov.n = 0;
    if (save.quality === 'high') gov.scale = Math.min(1, VIEW_TIER.scaleCap);
    else if (state === 'play') governScale(gov, avg);
    gov.scale = Math.min(gov.scale, VIEW_TIER.scaleCap);
    if (save.fps) fpsEl.textContent = `${Math.round(gov.fps)} fps · ${Math.round(gov.scale * 100)}% res · ${VIEW_TIER.mode}` + (gov.cap ? ` · capped at ${Math.round(1000 / gov.cap)}` : '');
  }
  fpsEl.hidden = !save.fps;
  shadowTick++;
  renderer.shadowMap.needsUpdate = VIEW_TIER.air && VIEW_TIER.alt > 14 ? (shadowTick & 7) === 0
    : (VIEW_TIER.air || VIEW_TIER.fast) ? (shadowTick & 3) === 0
    : VIEW_TIER.mode === 'cruise' ? (shadowTick & 1) === 0
    : (!TOUCH || (shadowTick & 1) === 0);
  renderer.getDrawingBufferSize(fxSize);
  const effScale = Math.round(Math.min(gov.scale, VIEW_TIER.scaleCap) * 20) / 20;
  const w = Math.max(2, Math.round(fxSize.x * effScale)), h = Math.max(2, Math.round(fxSize.y * effScale));
  if (!fxRT) { fxRT = new T.WebGLRenderTarget(w, h, FX_TARGET); fxU.map.value = fxRT.texture; fxRT.depthTexture = new T.DepthTexture(w, h); fxU.depth.value = fxRT.depthTexture; }
  else if (fxRT.width !== w || fxRT.height !== h) fxRT.setSize(w, h);
  fxU.texel.value.set(1 / w * Math.max(1, renderer.getPixelRatio()), 1 / h * Math.max(1, renderer.getPixelRatio()));
  fxU.near.value = camera.near; fxU.far.value = camera.far;
  fxU.blur.value = save.blur === false ? 0 : VIEW_TIER.blurStrength;
  fxU.midSpan.value = VIEW_TIER.midSpan; fxU.farSpan.value = VIEW_TIER.farSpan;
  fxU.haze.value.copy(VIEW_TIER.fogColor); fxU.hazeAmt.value = VIEW_TIER.hazeAmt;
  const camD = Math.hypot(camera.position.x - P.x, camera.position.y - P.y, camera.position.z - P.z);
  const want = VIEW_TIER.air ? 26 + camD * .65 + VIEW_TIER.alt * .35 : VIEW_TIER.fast ? 22 + camD * .85 : 20 + camD + (P.aim ? 60 : 0);
  fxU.focus.value += (want - fxU.focus.value) * .1;
  fxU.amount.value = save.noir ? 1 : 0;
  renderer.setRenderTarget(fxRT); renderer.render(scene, camera); gov.calls = renderer.info.render.calls;
  renderer.setRenderTarget(null); renderer.render(fxScene, fxCam);
}
menuBtn(() => 'Film look: ' + (save.noir ? 'noir' : 'off'), () => save.noir = !save.noir);
menuBtn(() => 'Distance blur: ' + (save.blur === false ? 'off' : 'on'), () => save.blur = save.blur === false);
menuBtn(() => 'Frame counter: ' + (save.fps ? 'on' : 'off'), () => save.fps = !save.fps);

/* ---------- frame budget: fold static scenery into a few big meshes ---------- */
const plainM = new Map(), batched = { before: 0, after: 0 };
const plainKey = m => m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial && !m.map && !m.normalMap && !m.emissiveMap && !m.envMap && !m.transparent && !m.vertexColors && !wetMats.includes(m) && !m.userData.masonry && m.emissive.getHex() === 0;
function sharedPlain(m) { const r = m.roughness < .3 ? .15 : m.roughness < .65 ? .45 : .88, met = m.metalness > .6 ? .9 : m.metalness > .15 ? .3 : 0, k = r + ':' + met + ':' + m.side; return plainM.get(k) || (plainM.set(k, new T.MeshStandardMaterial({ vertexColors: true, roughness: r, metalness: met, side: m.side })), plainM.get(k)); }
function fold(parent, chunk) {
  const groups = new Map(), used = [], skip = new Set([...pickups.map(k => k.m), sea, ...neon.filter(n => n === beam)]);
  for (const o of parent.children) {
    if (!o.isMesh || o.isInstancedMesh || o.children.length || !o.visible || o.userData.dyn || o.userData.baked && parent === scene || skip.has(o) || o.renderOrder) continue;
    if (!/^(Box|Plane|Cylinder|Torus|Circle)Geometry$/.test(o.geometry.type) && !(o.geometry.type === 'BufferGeometry' && o.userData.baked)) continue;
    const mats_ = Array.isArray(o.material) ? o.material : [o.material];
    if (mats_.some(m => m.transparent || !(m.isMeshStandardMaterial || m.isMeshBasicMaterial) || extrasSignals.includes(m))) continue;
    if (Math.max(Math.abs(o.scale.x), Math.abs(o.scale.z)) > 500) continue;
    o.updateMatrix(); const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); if (!g.attributes.normal || !g.attributes.uv) { g.dispose(); continue; }
    g.applyMatrix4(o.matrix);
    const ranges = Array.isArray(o.material) && g.groups.length ? g.groups : [{ start: 0, count: g.attributes.position.count, materialIndex: 0 }];
    for (const r of ranges) {
      const src = mats_[r.materialIndex] || mats_[0], plain = plainKey(src), m = plain ? sharedPlain(src) : src;
      const key = m.uuid + ':' + (chunk ? Math.floor(o.position.x / chunk) + ',' + Math.floor(o.position.z / chunk) : 0) + ':' + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0);
      let b = groups.get(key); if (!b) groups.set(key, b = { m, cast: o.castShadow, recv: o.receiveShadow, pos: [], nor: [], uv: [], col: [] });
      for (let i = r.start; i < r.start + r.count; i++) {
        b.pos.push(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i)); b.nor.push(g.attributes.normal.getX(i), g.attributes.normal.getY(i), g.attributes.normal.getZ(i)); b.uv.push(g.attributes.uv.getX(i), g.attributes.uv.getY(i));
        if (m.vertexColors) { if (plain) b.col.push(src.color.r, src.color.g, src.color.b); else { const c = g.attributes.color; b.col.push(c.getX(i), c.getY(i), c.getZ(i)); } }
      }
    }
    g.dispose(); used.push(o);
  }
  for (const o of used) parent.remove(o);
  for (const b of groups.values()) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2)); if (b.m.vertexColors) g.setAttribute('color', new T.Float32BufferAttribute(b.col, 3));
    g.computeBoundingSphere();
    const mesh = new T.Mesh(g, b.m); mesh.castShadow = b.cast; mesh.receiveShadow = b.recv; mesh.matrixAutoUpdate = false; parent.add(mesh);
  }
  batched.before += used.length; batched.after += groups.size;
}

/* ---------- glue ---------- */
let doorSaid = null;
const hallLights = [-1, 1].map(() => { const l = new T.PointLight(0xffe0b0, 0, 34, 1.2); l.position.set(0, -30, 0); scene.add(l); return l; });
function updateHalls(dt) {
  const room = insideUnit && insideUnit.kind !== 'outlet' && halls.includes(insideUnit) ? insideUnit : null;
  hallLights.forEach((l, i) => { l.intensity = room ? 30 : 0; if (room) l.position.set(room.cx + (i ? 1 : -1) * room.W * .22, 5.4, room.z); });
  /* keep the ceiling overhead while the camera is under it */
  for (const u of halls) if (u === insideUnit) u.lid.visible = Math.abs(camera.position.x - u.cx) < u.W / 2 && (camera.position.z - u.f) * u.s > -1 && (camera.position.z - u.f) * u.s < u.D && camera.position.y < 5.4;
  for (const u of halls) {
    if (!u.doors) continue;
    const inside = insideUnit === u, near = u.guest > 0 || (Math.abs(P.x - u.cx) < 8 && Math.abs(P.z - u.f) < 7 && !P.car), locked = wanted >= 3 && !inside;
    const goal = near && (!locked || u.guest > 0) ? 1 : 0; u.open = lerp(u.open, goal, Math.min(1, dt * 4));
    if (near && doorSaid !== u && !inside && u.kind === 'tower') { doorSaid = u; say('Concierge', locked ? 'Not with the police behind you. Come back when it is quiet.' : `Welcome to ${u.name}. Come in.`); }
    for (const d of u.doors) { const w = u.bx[1] - u.bx[0]; d.m.position.x = u.cx + d.e * (w / 4 + u.open * (w / 2 - .4)); d.h.position.x = d.m.position.x - d.e * (w / 4 - .4); }
    const shut = u.open < .6; u.block.x0 = shut ? u.bx[0] : 1e6; u.block.x1 = shut ? u.bx[1] : 1e6;
  }
}
const _tick9 = tick;
let tileT = 0;
tick = raw => {
  _tick9(raw); if (state !== 'play' && state !== 'down') return;
  updateHalls(raw); updateCrowd(raw); nightFacade(); updateMusic(raw);
  const dark = darkness(), t = performance.now() / 1000;
  if ((tileT -= raw) <= 0) { tileT = .49; for (const d of danceTiles) { d.k++; d.t.material.color.setHex(dark > .45 ? [0xff4f9a, 0x3fe0ff, 0xffd23f, 0x8e5bd0][d.k % 4] : 0x4a4d58).multiplyScalar(dark > .45 ? .75 : 1); } }
  for (const b of sweeps) { b.m.visible = dark > .45; b.m.rotation.set(-.75 + Math.sin(t * 1.3 + b.e) * .3, 0, b.e * (.4 + Math.sin(t * .9) * .3)); }
  /* home activity cameras and the dinner scene set their own lens */
  if (!window.__dinnerCine && !(typeof camK15 !== 'undefined' && camK15 > .001)) { camera.fov = rig.fov; camera.updateProjectionMatrix(); }
  const label = music.on && soundOn ? (music.title || SYNTH[music.mood].name) : 'Music off';
  if (chip.dataset.t !== label) { chip.dataset.t = label; chip.textContent = '♪ ' + label; }
  chip.hidden = false;
};
chip.hidden = true;
for (const u of units) if (u.lid) fold(u.lid, 0);
