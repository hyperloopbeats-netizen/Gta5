
/* =================================================================
   ENGINE 8: richer light, walk-in places, daily life, the beach,
   super machines
   ================================================================= */

/* ---- light and depth ---- */
{ Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55 }); sun.shadow.camera.updateProjectionMatrix(); const s = TOUCH ? 1536 : 2048; sun.shadow.mapSize.set(s, s); sun.shadow.radius = 3; sun.shadow.map?.dispose(); sun.shadow.map = null; }
const skyFill = new T.Color(0xbfdcff), goldFill = new T.Color(0xffd2a0), moonFill = new T.Color(0x6a78c8);
daemon('light', 0, () => {
  const h = clock / 60, el = Math.sin((h - 6) / 12 * Math.PI), dark = darkness(), gold = clamp(1 - Math.abs(el) * 1.7, 0, 1), a = (h - 6) / 12 * Math.PI;
  sun.position.set(P.x + Math.cos(a) * 95, 30 + Math.abs(el) * 75, P.z + 42);
  if (el > -.1) sun.color.setHex(0xfff4e2).lerp(goldFill, gold);
  sun.intensity *= 1.2 - weather.rain * .25;
  hemi.color.copy(skyFill).lerp(goldFill, gold * .6).lerp(moonFill, dark); hemi.groundColor.setHex(0x6a5a48).lerp(sun.color, .15);
  hemi.intensity *= .9 + dark * .55;
});
const softTex = (inner) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.filter = `blur(${inner}px)`; g.fillStyle = '#000'; g.fillRect(24, 24, 80, 80); return new T.CanvasTexture(c); };
const flatUnit = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
function decalField(tex, list, opacity, y, blend) {
  const m = new T.MeshBasicMaterial({ map: tex, color: blend ? 0xffc070 : 0x000000, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, blending: blend ? T.AdditiveBlending : T.NormalBlending });
  const im = new T.InstancedMesh(flatUnit, m, list.length), o = new T.Object3D();
  list.forEach(([x, z, w, d], i) => { o.position.set(x, y, z); o.scale.set(w, 1, d); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.frustumCulled = false; scene.add(im); return im;
}
const blobTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 4, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
/* soft shade where walls meet the ground */
decalField(softTex(11), colliders.filter(c => c.h > 2.5 && c.x1 - c.x0 > 2 && c.z1 - c.z0 > 2).map(c => [(c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2, (c.x1 - c.x0) * 1.45 + 2, (c.z1 - c.z0) * 1.45 + 2]), .42, .045);
/* contact shadows that follow people and vehicles */
const contact = new T.InstancedMesh(flatUnit, new T.MeshBasicMaterial({ map: blobTex, color: 0x000000, transparent: true, opacity: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), 220);
contact.frustumCulled = false; scene.add(contact);
const cShadow = new T.Object3D();
function updateContact() {
  let n = 0;
  const put = (x, z, w, d, yaw, y = .06) => { if (n >= 220 || Math.abs(x - P.x) > 70 || Math.abs(z - P.z) > 70) return; cShadow.position.set(x, y, z); cShadow.rotation.y = yaw; cShadow.scale.set(w, 1, d); cShadow.updateMatrix(); contact.setMatrixAt(n++, cShadow.matrix); };
  for (const c of cars) if (c.mesh.visible && !c.def.boat && !(c.y > 2)) put(c.x, c.z, c.def.w * 1.6, c.def.l * 1.35, c.yaw);
  if (!P.car && !swim.on) put(P.x, P.z, 1.2, 1.2, 0);
  for (const p of peds) if (!p.dead && p.mesh.visible) put(p.x, p.z, 1.1, 1.1, 0);
  contact.count = n; contact.instanceMatrix.needsUpdate = true;
}
/* street lamps throw real pools of light after dark */
const lampPools = decalField(blobTex, lamps.map(([x, z]) => [x, z, 13, 13]), 0, .07, true);
const lampLights = Array.from({ length: TOUCH ? 3 : 6 }, () => { const l = new T.PointLight(0xffc27a, 0, 22, 1.6); l.position.set(0, -20, 0); scene.add(l); return l; });
daemon('lamps', .3, () => {
  const dark = darkness(); lampPools.material.opacity = dark * .3; lampPools.visible = dark > .05;
  const near = dark > .2 ? lamps.map(l => [Math.hypot(l[0] - P.x, l[1] - P.z), l]).sort((a, b) => a[0] - b[0]) : [];
  lampLights.forEach((l, i) => { const q = near[i]; l.intensity = q ? dark * 38 : 0; if (q) l.position.set(q[1][0], 5, q[1][1]); });
});
/* round-crowned trees and planters in the parks and along the avenues */
{ const trunk = [], crown = [], crown2 = [];
  const plant = (x, z, s) => { trunk.push([x, 1.3 * s, z, 0, .35 * s, 2.6 * s, .35 * s]); crown.push([x, 3.4 * s, z, x, 1.7 * s, 1.5 * s, 1.7 * s]); crown2.push([x + .7 * s, 3 * s, z - .4 * s, z, 1.2 * s, 1.1 * s, 1.2 * s]); addCollider(x - .25, x + .25, z - .25, z + .25, 2.6); };
  for (const k of PARKS) { const [i, j] = k.split(',').map(Number); for (let n = 0; n < 9; n++) plant(blockC(i) - 17 + (n % 3) * 17 + rand(-4, 4), blockC(j) - 17 + (n / 3 | 0) * 17 + rand(-4, 4), rand(.9, 1.4)); }
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (!PARKS.includes(i + ',' + j)) for (const s of [-1, 1]) plant(blockC(i) + s * 26.4, blockC(j) + ((i + j) % 2 ? 9 : -9), rand(.62, .8));
  instanced(new T.CylinderGeometry(.5, .7, 1, 7), cm(0x6b4a30), trunk);
  instanced(new T.IcosahedronGeometry(1, 2), mat(0x3f8a42, { roughness: .9 }), crown); instanced(new T.IcosahedronGeometry(1, 2), mat(0x57a44e, { roughness: .9 }), crown2);
}

/* ---- places you can walk into ---- */
const units = [];
Object.assign(UNIFORM, { stylist: [0xff7fb0, 0x23202a], barber: [0xf4f1e8, 0x23262e], chef: [0xffffff, 0x3a3d45], barista: [0x6b4a2f, 0x1f2024], bartender: [0x17181d, 0x17181d], nurse: [0x7fd4e8, 0x7fd4e8], doctor: [0xf7f9fb, 0x2b3348], mechanic: [0x2f5f9f, 0x2f5f9f], trainer: [0x2fe08a, 0x17181d], teller: [0x2b3a5a, 0x1a1b22], sales: [0x3fe0c5, 0x1a1b22], dj: [0x9b4de0, 0x17181d], fireman: [0xd6453d, 0x2b2b2e], clerk2: [0xf2b134, 0x2b3348] });
Object.assign(GREET, { stylist: ['Sit down, we will sort that hair.'], barber: ['Fresh cut?'], chef: ['Made to order.', 'Smells good, right?'], barista: ['Coffee is on.'], bartender: ['What will it be?'], nurse: ['Need patching up?'], doctor: ['The doctor will see you.'], mechanic: ['Bring it round, I will fix it.'], trainer: ['One more set!'], teller: ['How can we help today?'], sales: ['Take a look around.'], dj: ['Make some noise!'], fireman: ['Stay safe.'], clerk2: ['Hi there.'] });
const heal = n => { P.hp = Math.min(MAX_HP, P.hp + n); };
const eat = (n, msg) => () => { heal(n); feed13(n + 25); banner(msg, 'Fed and healthier', '#8ff0a4', 1.8); };
const later = h => { clock = (clock + h * 60) % 1440; };
function outfit(msg) { const c = pick([0xe8286e, 0x2e7dd1, 0x2fa37b, 0xf2c14e, 0x8e5bd0, 0xf4f1e8, 0x23262e]); scene.remove(P.mesh); P.mesh = person(c, pick([0x17181d, 0x2b3348, 0xe4cd9a]), pick([0x14151a, c])); P.mesh.position.set(P.x, P.y, P.z); banner(msg, 'New look', '#c99bff', 1.8); }
const curbOf = u => ({ x: u.cx + 4, z: u.f - u.s * 9.5, yaw: Math.PI / 2 });
function sell(type, u, color) { const q = curbOf(u), c = makeCar(type, q.x, q.z, q.yaw, color); c.keep = true; banner(c.def.name, 'Waiting outside', '#3fe0c5', 2.5); }
let parcel = null;
/* name, sign colour, wall, floor, staff role, service label, price, effect, furnishing */
const KIND = {
  hospital: ['Calder General Hospital', '#ff5a5a', 0xeef3f6, 0xcfdde2, 'nurse', 'Full treatment', 120, () => { P.hp = MAX_HP; P.armor = 100; banner('All patched up', 'Health and armour full', '#8ff0a4', 2); }, 'ward'],
  garage: ['Torque Garage', '#ffb347', 0x4a4f5a, 0x6a6d74, 'mechanic', 'Repair nearby vehicle', 150, () => { const c = cars.filter(q => !q.dead && Math.hypot(q.x - P.x, q.z - P.z) < 34).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0]; if (!c) { cash(150); return banner('', 'Park a vehicle outside first', '#ffb347', 2); } repair(c); c.body.color.setHex(pick(PAINT)); banner(c.def.name, 'Repaired and resprayed', '#8ff0a4', 2); }, 'bays'],
  motors: ['Apex Motors', '#3fe0c5', 0x23262e, 0x3a3f4a, 'sales', 'Buy a Vesper Hyperion supercar', 900, null, 'showroom'],
  cinema: ['Starlite Cinema', '#c99bff', 0x2a1430, 0x4a1f38, 'clerk2', 'Watch a film', 18, () => { later(2); heal(20); banner('Good film', 'Two hours went by', '#c99bff', 2); }, 'seats'],
  club: ['Night Tide Club', '#ff4f9a', 0x1b1230, 0x2a1a4a, 'dj', 'Hit the dance floor', 25, () => { move.stamina = 1; move.tired = false; heal(10); for (let i = 0; i < 8; i++) Audio_.tone(i % 2 ? 220 : 62, .18, .3, 'sine', undefined); banner('On the floor', 'Stamina full', '#ff4f9a', 2); }, 'dance'],
  gym: ['Iron Yard Gym', '#8ff0a4', 0x2f333d, 0x3b4250, 'trainer', 'Train', 30, () => { move.stamina = 1; move.tired = false; P.armor = Math.min(100, P.armor + 25); later(1); banner('Good session', 'Stamina full, armour up', '#8ff0a4', 2); }, 'gym'],
  salon: ['Glow Hair Salon', '#ff7fb0', 0xf6dbe6, 0xd9b8c8, 'stylist', 'Style and outfit', 60, () => outfit('Styled'), 'chairs'],
  salad: ['Green Bowl Salad Bar', '#8ff0a4', 0xe4f2d8, 0xc9d8b4, 'chef', 'Fresh salad', 12, eat(35, 'Crunchy'), 'salad'],
  cafe: ['Harbour Cafe', '#ffd86b', 0x8a6248, 0xb8966f, 'barista', 'Coffee and cake', 8, () => { move.stamina = 1; move.tired = false; heal(12); feed13(25); banner('Awake', 'Stamina full', '#ffd86b', 1.8); }, 'tables'],
  bakery: ['Sunrise Bakery', '#ffb347', 0xf0dcb8, 0xc9a878, 'chef', 'Warm bread', 6, eat(20, 'Still warm'), 'shelves'],
  pub: ['The Anchor Pub', '#e8c24a', 0x5a3a28, 0x6b4a30, 'bartender', 'A pint and a pie', 14, eat(30, 'Cheers'), 'bar'],
  bar: ['Neon Bar', '#3fe0ff', 0x1c2238, 0x2a3050, 'bartender', 'Order a drink', 10, () => { heal(8); feed13(12); move.stamina = 1; banner('Cheers', 'Stamina full', '#3fe0ff', 1.8); }, 'bar'],
  pizza: ['Slice Harbour Pizza', '#ff5a5a', 0xf4e4d0, 0x9a4a38, 'chef', 'Pizza', 11, eat(35, 'Extra cheese'), 'tables'],
  burger: ['Dockside Burgers', '#ffd23f', 0xd6453d, 0xe4d8c0, 'chef', 'Burger meal', 9, eat(30, 'Order up'), 'tables'],
  grocery: ['Calder Fresh Market', '#8ff0a4', 0xdfe8d8, 0xb8c0b0, 'clerk2', 'Groceries', 15, eat(30, 'Stocked up'), 'shelves'],
  pharmacy: ['Tide Pharmacy', '#7fe8ff', 0xeef6f8, 0xd0e0e4, 'nurse', 'First aid kit', 45, eat(70, 'First aid'), 'shelves'],
  barber: ['Fade Kings Barber', '#ff9a3c', 0xd8d0c4, 0x4a4238, 'barber', 'Haircut', 25, () => outfit('Fresh cut'), 'chairs'],
  florist: ['Petal and Stem', '#ff8ad0', 0xf4e8ee, 0xa8b89a, 'clerk2', 'Buy flowers', 10, () => banner('Lovely', 'A bouquet for Juno', '#ff8ad0', 1.8), 'flowers'],
  clothes: ['Saltline Threads', '#c99bff', 0x3a3448, 0x8a8494, 'sales', 'New clothes', 90, () => outfit('Sharp'), 'racks'],
  tech: ['Byte Harbour Tech', '#3fe0ff', 0x202838, 0xb8c4d4, 'sales', 'Scan the police radio', 200, () => { setWanted(Math.max(0, wanted - 2)); banner('Signal jammed', 'Heat reduced', '#3fe0ff', 2); }, 'screens'],
  books: ['Low Tide Books', '#e8c24a', 0x4a3a2a, 0x8a6a48, 'clerk2', 'Read a while', 5, () => { later(1); heal(10); banner('Quiet hour', 'Time passed', '#e8c24a', 1.8); }, 'shelves'],
  pets: ['Paws Pet Shop', '#ffb347', 0xf4ecd8, 0xc8b890, 'clerk2', 'Adopt a dog', 150, () => { adopt(); banner('New friend', 'Your dog will follow you', '#ffb347', 2.5); }, 'pens'],
  bank: ['Port Calder Bank', '#7ee8a0', 0xd8d4c8, 0x8a8678, 'teller', 'Invest for a quick return', 100, () => { const win = Math.random() < .55; if (win) cash(190); banner(win ? 'Paid off' : 'Market dipped', win ? '+$190' : 'You lost the $100', win ? '#7ee8a0' : '#ff5a5a', 2); }, 'counters'],
  tattoo: ['Kelly Ink Tattoo', '#ff5d8f', 0x2a2028, 0x5a4a50, 'sales', 'Get inked', 70, () => banner('New ink', 'Looks tough', '#ff5d8f', 1.8), 'chairs'],
  ice: ['Scoop Shack', '#8fd4ff', 0xfdeef4, 0xbfe6ff, 'chef', 'Ice cream', 5, eat(15, 'Brain freeze'), 'tables'],
  surf: ['Breakwater Surf', '#3fe0c5', 0x2f6f8f, 0xe4cd9a, 'sales', 'Rent a board and hit the beach', 30, () => { visit({ x: 0, z: EDGE + 30, yaw: 0 }); banner('Surf is up', 'Walk into the water to swim', '#3fe0c5', 2.5); }, 'racks'],
  sushi: ['Sakana Sushi', '#ff7a5a', 0x2a2a30, 0x8a5a3a, 'chef', 'Sushi set', 22, eat(50, 'Fresh catch'), 'bar'],
  laundry: ['Spin City Laundry', '#7fb8ff', 0xdbe8f4, 0xb8c8d8, 'clerk2', 'Wash your clothes', 6, () => { setWanted(Math.max(0, wanted - 1)); banner('Clean getaway', 'Heat reduced', '#7fb8ff', 1.8); }, 'washers'],
  toys: ['Brick Box Toys', '#ffd23f', 0x3a7ad1, 0xf4e08a, 'sales', 'Buy a toy', 12, () => banner('Nice find', 'A toy car for the dash', '#ffd23f', 1.8), 'shelves'],
  library: ['Calder Library', '#d8c8a0', 0x6a5a48, 0x9a7a58, 'teller', 'Study', 0, () => { later(1); banner('Study hour', 'Time passed', '#d8c8a0', 1.8); }, 'shelves'],
  arcade: ['Pixel Pier Arcade', '#ff4fff', 0x1a1030, 0x2a1a50, 'clerk2', 'Play a game', 5, () => { const n = Math.random() < .3 ? 10 + (Math.random() * 30 | 0) : 0; if (n) cash(n); banner(n ? 'High score' : 'Game over', n ? '+$' + n : 'Try again', '#ff4fff', 1.6); }, 'machines'],
  fire: ['Fire Station 6', '#ff6a3a', 0x9a3a2e, 0x6a6d74, 'fireman', 'Take the fire engine out', 80, null, 'bays'],
  post: ['Harbour Post', '#6aa8ff', 0xd8dee8, 0x8a94a8, 'teller', 'Take a parcel run', 0, () => { if (parcel) return banner('', 'Finish your current delivery first', '#ffb347', 2); const x = roadAt(Math.random() * (N + 1) | 0), z = blockC(Math.random() * N | 0); parcel = { x, z, pay: 40 + Math.round(Math.hypot(x - P.x, z - P.z) / 3), t: 150 }; Object.assign(waypoint, { on: true, x, z }); banner('Parcel run', `Deliver to the map marker for $${parcel.pay}`, '#6aa8ff', 3); }, 'counters'],
  spa: ['Lagoon Nails and Spa', '#8ff0e0', 0xe0f4ee, 0xbfe0d8, 'stylist', 'Relax', 40, () => { heal(40); move.stamina = 1; later(1); banner('Relaxed', 'Feeling good', '#8ff0e0', 2); }, 'chairs'],
};
function furnish(kind, style, B, W, D) {
  const rows = (n, step) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * step);
  if (style === 'ward') for (const u of [-18, -11, 11, 18]) { B(u, 9, 2.4, 4.4, .7, 0xf4f6f8, 0, true); B(u, 10.6, 2.2, 1, .25, 0x7fb8ff, .7); B(u - 1.6, 11.4, .2, .2, 2, 0x9aa0a8); B(u - 1.6, 11.4, .5, .2, .5, 0x7fe0c0, 2); }
  if (style === 'ward') { B(0, D - .5, .7, .1, 2.4, 0xd6453d, 2); B(0, D - .5, 2.4, .1, .7, 0xd6453d, 2.85); for (const u of rows(5, 1.2)) B(u - 6, 3, .9, .9, .5, 0x3a8fe0); }
  if (style === 'bays') for (const u of [-14, 14]) { B(u, 8, 4, 7, .18, 0xffd23f); for (const s of [-2.4, 2.4]) B(u + s, 8, .4, .4, 3.6, 0x2f6fd1, 0, true); B(u - 4.5, D - 1.5, 3.4, 1.2, 1.2, 0xc23a32, 0, true); for (let k = 0; k < 4; k++) B(u + 4.6, D - 2, 1.1, 1.1, .3, 0x17181d, k * .32); for (let k = 0; k < 5; k++) B(u - 2 + k, D - .4, .2, .1, .9, 0xc9ced6, 2.2); }
  if (style === 'showroom') for (const u of [-13, 13]) { B(u, 8.5, 6.4, 8, .24, 0xdfe4ea); B(u, D - .5, 8, .1, .5, 0x3fe0c5, 3.4); }
  if (style === 'seats') { B(0, D - .4, W * .6, .1, 3.4, 0xf4f8ff, 1.2); for (let r = 0; r < 4; r++) for (const u of rows(12, 2.3)) { B(u, 5 + r * 2.4, 1.5, 1, .55, 0x9c1f2e); B(u, 4.4 + r * 2.4, 1.5, .25, 1.3, 0x7a1824); } }
  if (style === 'dance') { for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) B(-10 + a * 4, 4 + b * 3, 3.6, 2.7, .1, [0xff4f9a, 0x3fe0ff, 0xffd23f, 0x8e5bd0][(a + b) % 4]); B(0, D - 2.6, 7, 1.4, 1.3, 0x17181d, 0, true); for (const u of [-17, 17]) B(u, D - 2, 2.4, 2, 2.8, 0x23262e, 0, true); for (const u of [-1.6, 1.6]) B(u, D - 2.6, 1.6, 1, .12, 0x3fe0ff, 1.3); }
  if (style === 'gym') { for (const u of [-18, -12, -6]) { B(u, 9, 1.4, 3.4, .45, 0x23262e, 0, true); B(u, 10.4, 3, .18, .18, 0xc9ced6, 1.4); for (const s of [-1.5, 1.5]) B(u + s, 10.4, .3, .8, .8, 0x17181d, 1.1); } for (const u of [6, 11, 16]) { B(u, 9, 1.4, 3, .35, 0x2f333d, 0, true); B(u, 10.6, 1.4, .2, 1.5, 0x8c929a); B(u, 10.5, .9, .3, .5, 0x2fe08a, 1.5); } }
  if (style === 'chairs') for (const u of [-7, -3.4, 3.4, 7]) { B(u, 10, 1.4, 1.4, .6, 0x23262e, 0, true); B(u, 10.7, 1.4, .3, 1.5, 0x8a2f55); B(u, D - .4, 2, .1, 2, 0xbfe6ff, 1.4); B(u, D - .7, 2.4, .5, .12, 0xf4f1e8, 1.25); }
  if (style === 'salad') { B(0, 11.5, 12, 2, 1.05, 0xf4f1e8, 0, true); rows(8, 1.4).forEach((u, i) => B(u, 11.3, 1.1, 1, .28, [0x4a9a3a, 0xd6453d, 0xf2c14e, 0x8fd07a, 0xf2792e, 0x7a4a9a, 0xfff0c0, 0x3f8a42][i], 1.05)); for (const u of [-7, 7]) { B(u, 5, 2, 2, .9, 0xc9a878, 0, true); for (const s of [-1.6, 1.6]) B(u + s, 5, .9, .9, .55, 0x57a44e); } }
  if (style === 'tables') for (const u of [-6.5, 6.5]) for (const v of [4, 9]) { B(u, v, 1.9, 1.9, .12, 0xf4f1e8, .95); B(u, v, .2, .2, .95, 0x8c929a); for (const s of [-1.6, 1.6]) { B(u + s, v, .9, .9, .55, 0xd6453d); B(u + s * 1.25, v, .15, .9, 1.2, 0xd6453d); } }
  if (style === 'shelves' || style === 'flowers') for (const u of [-7.5, -3.8, 3.8, 7.5]) { B(u, 8, 1.4, 6, .12, 0x6a5038, .5); B(u, 8, 1.4, 6, .12, 0x6a5038, 1.5); B(u, 8, .2, 6, 2.2, 0x4a3828, 0, true); for (let k = 0; k < 8; k++) for (const y of [.62, 1.62]) B(u + (k % 2 ? .4 : -.4), 5.4 + k * .72, .5, .55, style === 'flowers' ? .35 : .55, [0xd6453d, 0xf2c14e, 0x3a8fe0, 0x57a44e, 0xff8ad0, 0xf4f1e8][(k + (y > 1 ? 2 : 0)) % 6], y); }
  if (style === 'bar') { B(0, D - 3.4, 13, 1.3, 1.2, 0x4a2c18, 0, true); B(0, D - 3.4, 13.4, 1.5, .12, 0xc9a24a, 1.2); B(0, D - .5, 12, .4, .12, 0x8a6a48, 1.7); B(0, D - .5, 12, .4, .12, 0x8a6a48, 2.6); for (let k = 0; k < 20; k++) B(-5.7 + k * .6, D - .5, .28, .28, .6 + (k % 3) * .1, [0x2f8a4d, 0xc27a1a, 0x8c2a2a, 0x3a8fe0, 0xf4f1e8][k % 5], k % 2 ? 1.82 : 2.72); for (const u of rows(6, 2)) { B(u, D - 5, .8, .8, .18, 0x8a2f55, .85); B(u, D - 5, .14, .14, .85, 0x8c929a); } for (const u of [-7.5, 7.5]) { B(u, 4.5, 1.8, 1.8, .12, 0x6b4a30, .95); B(u, 4.5, .24, .24, .95, 0x23262e); for (const s of [-1.5, 1.5]) B(u + s, 4.5, .8, .8, .6, 0x5a3a28); } }
  if (style === 'racks') for (const u of [-7, -3.2, 3.2, 7]) { B(u, 8, .12, 5, .12, 0x8c929a, 1.8); for (const v of [5.6, 10.4]) B(u, v, .12, .12, 1.8, 0x8c929a); for (let k = 0; k < 9; k++) B(u, 5.9 + k * .52, .9, .14, 1.1, [0xe8286e, 0x2e7dd1, 0x2fa37b, 0xf2c14e, 0x8e5bd0][(k + Math.abs(u | 0)) % 5], .7); }
  if (style === 'screens') { for (const u of rows(4, 4.6)) { B(u, 9, 3, 1.4, .95, 0xf4f4f6, 0, true); B(u, 9.3, 1.6, .12, 1, 0x17181d, 1.05); B(u, 9.22, 1.4, .05, .82, 0x3fe0ff, 1.14); } for (const u of rows(3, 6)) B(u, D - .4, 4.4, .1, 2.4, 0x6a8aff, 1.6); }
  if (style === 'pens') for (const u of [-7, -3.4, 3.4, 7]) { B(u, 9, 2.8, .12, .9, 0xc9a878, 0, true); B(u, 11.6, 2.8, .12, .9, 0xc9a878); for (const s of [-1.4, 1.4]) B(u + s, 10.3, .12, 2.6, .9, 0xc9a878); B(u, 10.3, .9, .5, .45, [0x8a5a3a, 0xf4f1e8, 0x23262e, 0xd9a05a][Math.abs(u | 0) % 4], .1); B(u + .55, 10.3, .4, .4, .4, 0x8a5a3a, .4); }
  if (style === 'washers') for (const u of rows(6, 2.6)) { B(u, D - 1.6, 2.2, 2, 1.7, 0xf4f6f8, 0, true); B(u, D - 2.63, 1.3, .08, 1.3, 0x3a5a7a, .25); B(u, D - 2.66, .8, .08, .8, 0x9fd8ff, .5); }
  if (style === 'machines') for (const u of [-8.5, -5.8, 5.8, 8.5]) for (const v of [6, 11]) { const c = [0xff4f9a, 0x3fe0ff, 0xffd23f, 0x8e5bd0][(Math.abs(u | 0) + v) % 4]; B(u, v, 1.6, 1.4, 2.2, 0x23262e, 0, true); B(u, v - .72, 1.2, .06, .8, c, 1.2); B(u, v - .9, 1.4, .5, .12, c, .95); }
  if (style === 'counters') { B(0, D - 3.4, 14, 1.2, 1.15, 0x6a5a48, 0, true); for (const u of rows(5, 3)) { B(u, D - 3.4, .12, .12, 1.3, 0xc9a24a, 1.15); } for (const u of [-6, 6]) B(u, 4, 4, 1, .55, 0x3a5a7a); }
}
const UPPER = [0, 1, 2, 3, 4, 5];
function unit(kind, cx, f, s, W) {
  const [name, col, wallC, floorC, role, label, price, effect, style] = KIND[kind], D = 20, H = 5.2, back = f + s * D, door = W > 30 ? 18 : 12;
  const u = { kind, name, cx, f, s, W, D, col, x: cx, z: f + s * D / 2 };
  flat(W, D, mat(floorC, { roughness: .28, metalness: .12 }), cx, .06, f + s * D / 2);
  const wallM = (kind.length % 2 ? brickW : stoneW)(wallC);
  const wall = (x0, x1, z0, z1, h, m) => { box(x1 - x0, h, z1 - z0, m, (x0 + x1) / 2, h / 2, (z0 + z1) / 2, scene); addCollider(x0, x1, z0, z1, h); };
  wall(cx - W / 2, cx + W / 2, back - .3, back + .3, H, wallM);
  for (const e of [-1, 1]) wall(cx + e * W / 2 - .3, cx + e * W / 2 + .3, Math.min(f, back), Math.max(f, back), H, wallM);
  const seg = (W - door) / 2;
  for (const e of [-1, 1]) { const mid = cx + e * (door / 2 + seg / 2); wall(mid - seg / 2, mid + seg / 2, f - .2, f + .2, .9, cm(0x23262e)); const g = new T.Mesh(BOX, paneM); g.scale.set(seg, 3.2, .12); g.position.set(mid, 2.5, f); scene.add(g); box(.3, H, .4, chromeM, cx + e * door / 2, H / 2, f, scene); box(seg, .25, .3, chromeM, mid, 4.15, f, scene); }
  /* everything on top lifts away while you are inside */
  const lid = new T.Group(); scene.add(lid);
  box(W + .6, .5, D + .6, cm(0x3a3d46), cx, H + .25, f + s * D / 2, lid);
  const n = units.length, up = 6 + (n * 7 % 11), st = STYLES[UPPER[n % 6]];
  { const g = new T.BoxGeometry(W - .4, up, D - .4), uv = g.attributes.uv, nr = g.attributes.normal; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round((Math.abs(nr.getX(i)) > .5 ? D : W) / 12)), uv.getY(i) * up / 12); const m = new T.Mesh(g, [st, st, roofMat, roofMat, st, st]); m.position.set(cx, H + .5 + up / 2, f + s * D / 2); m.castShadow = m.receiveShadow = true; lid.add(m); }
  box(W + .8, .4, D + .8, cm(0xd5cdbd), cx, H + .7 + up, f + s * D / 2, lid); box(3, 1.2, 2.4, cm(0x9aa0a6), cx + W * .2, H + 1.4 + up, f + s * D * .6, lid);
  const stripe = parseInt(col.slice(1), 16);
  for (let i = 0; i < Math.round(door / 1.5); i++) { const a = box(1.5, .14, 2, cm(i % 2 ? 0xf4f1e8 : stripe), cx - door / 2 + .75 + i * 1.5, 4.05, f - s * .95, scene); a.rotation.x = -s * .22; }
  sign(name.toUpperCase(), col, cx, 4.9, f - s * .42, s > 0 ? Math.PI : 0, Math.min(12, W - 7));
  const lamp = new T.MeshBasicMaterial({ color: 0xfff1d0, toneMapped: false });
  for (const dx of [-W * .25, W * .25]) box(3, .1, .5, lamp, cx + dx, H - .1, f + s * D * .5, lid);
  /* furniture is collected, then baked into one mesh */
  const stock = new T.Group();
  const B = (ux, v, w, d, h, color, y = 0, solid_ = false) => { box(w, h, d, cm(color), cx + ux, y + h / 2 + .06, f + s * v, stock); if (solid_ || (h > .55 && y < .5 && w > .35 && d > .35)) addCollider(cx + ux - w / 2, cx + ux + w / 2, f + s * v - d / 2, f + s * v + d / 2, y + h); };
  furnish(kind, style, B, W, D);
  if (!['bar', 'counters', 'salad', 'dance', 'bays'].includes(style)) { B(0, D - 3.4, 6, 1.1, 1.1, 0x4a3a2c, 0, true); B(0, D - 3.4, 6.2, 1.3, .1, 0xdfe4ea, 1.1); }
  bake(stock); scene.add(stock);
  u.lid = lid; u.stock = stock;
  /* people who work and visit here */
  const face = s > 0 ? Math.PI : 0, at = (ux, v) => [cx + ux, f + s * v];
  const boss = { role, at: at(0, D - 1.7), face, act: 'work' };
  const visit_ = [[...at(0, -3), 'look', 0, face + Math.PI], [...at(0, D - 5), 'look', 0, face + Math.PI], [...at(-2, 4), 'look', 0], [...at(2.2, 7.5), 'look', 0], [...at(0, 2), 'look', 0]];
  if (style === 'dance') visit_.push([...at(-5, 8), 'cheer', 0], [...at(5, 9), 'cheer', 0], [...at(1, 11), 'cheer', 0]);
  const extra = W > 30 ? [{ role: kind === 'hospital' ? 'doctor' : role, at: at(-9, D - 2.4), face, act: 'work' }] : [];
  const jobs = [boss, ...extra, ...visitors(style === 'dance' ? 6 : W > 30 ? 4 : 2, visit_)];
  crew({ venue: { x: cx, z: u.z, x0: cx - W / 2, x1: cx + W / 2, z0: Math.min(f, back), z1: Math.max(f, back) }, jobs, near: 48, far: 70 });
  const run = kind === 'motors' ? () => sell('hyper', u, pick([0xd6453d, 0xf2c14e, 0x3fe0c5])) : kind === 'fire' ? () => sell('firetruck', u, 0xc23a32) : effect;
  const [ax, az] = at(0, D - 5.2);
  activity(ax, az, `${label} · ${name}`, price, () => { const p = boss.who; if (p && (p.dead || p.foe || p.flee > 0)) { cash(price); return banner('', 'Nobody is serving right now', '#ffb347', 1.8); } run(); Audio_.tone(660, .1, .2); }, 2.4);
  units.push(u); return u;
}
/* super machines */
TYPES.hyper = { name: 'Vesper Hyperion', w: 2.35, l: 4.7, h: .46, cab: [1.7, .42, 2.1, -.25], max: 66, acc: 34, grip: 11, hp: 130 };
TYPES.superbike = { name: 'Kestrel RR superbike', w: .95, l: 2.3, h: .6, cab: [.5, .1, .5, 0], max: 72, acc: 40, grip: 11, hp: 80, bike: true };
TYPES.chopper = { name: 'Harbour King chopper', w: 1, l: 2.9, h: .55, cab: [.5, .1, .5, 0], max: 46, acc: 22, grip: 8, hp: 110, bike: true };
TYPES.superheli = { name: 'Nightowl gunship', w: 2.4, l: 6, h: 1.5, cab: [1.8, .8, 1.6, .6], max: 58, acc: 24, grip: 2, hp: 320, air: true };
TYPES.firetruck = { name: 'Fire engine', w: 2.5, l: 6.4, h: 1.3, cab: [2.35, .9, 1.7, 2], max: 30, acc: 11, grip: 6, hp: 260 };
TYPES.ambulance = { name: 'Calder ambulance', w: 2.35, l: 5.2, h: 1.25, cab: [2.2, .85, 1.6, 1.4], max: 36, acc: 14, grip: 7, hp: 180 };
const glow = c => new T.MeshBasicMaterial({ color: c, toneMapped: false });
const oval = (parent, m, x, y, z, sx, sy, sz) => { const o = new T.Mesh(new T.SphereGeometry(1, 18, 12), m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
const _buildBike8 = buildBike;
buildBike = c => {
  _buildBike8(c); const g = c.mesh, front = c.front;
  if (c.type === 'scooter') return;
  oval(g, c.body, 0, 1.06, .24, .25, .2, .46); oval(g, c.body, 0, 1.02, -.82, .17, .13, .42); oval(g, cm(0x17181d), 0, 1.08, -.38, .17, .09, .36);
  oval(front, c.body, 0, .9, .06, .17, .07, .46); oval(front, headM, 0, 1.06, -.04, .13, .12, .1);
  if (c.type === 'superbike') {
    oval(front, c.body, 0, 1.02, -.12, .27, .34, .4); const sc = oval(front, glassM, 0, 1.3, -.22, .18, .2, .2); sc.rotation.x = -.5;
    for (const s of [-1, 1]) { oval(g, c.body, s * .2, .7, .2, .12, .3, .66); box(.04, .06, .9, glow(0x3fe0ff), s * .32, .62, .15, g); box(.34, .03, .16, c.body, s * .3, 1.02, .5, g); }
    oval(g, c.body, 0, 1.12, -1, .14, .12, .34); box(.5, .05, .22, cm(0x17181d), 0, 1.16, -1.18, g);
  }
  if (c.type === 'chopper') {
    front.position.z = 1.15; front.rotation.x = -.12; c.wheels[0].scale.setScalar(1.05); c.wheels[1].scale.set(2.1, 1.05, 1.05);
    for (const s of [-1, 1]) { box(.05, .62, .05, chromeM, s * .34, 1.5, -.42, front); box(.2, .05, .05, chromeM, s * .42, 1.8, -.42, front); const pipe = new T.Mesh(new T.CylinderGeometry(.07, .09, 1.6, 14).rotateX(Math.PI / 2), chromeM); pipe.position.set(s * .27, .5, -.6); g.add(pipe); }
    oval(g, chromeM, 0, .62, .08, .2, .24, .3); box(.3, .5, .08, chromeM, 0, 1.25, -1.05, g); oval(g, cm(0x3a2418), 0, .96, -.42, .2, .1, .34);
  }
};
const _buildHeli8 = buildHeli;
buildHeli = c => {
  _buildHeli8(c); if (c.type !== 'superheli') return;
  const g = c.mesh, dark8 = cm(0x1a1d26);
  c.body.color.setHex(0x20242e); oval(g, c.body, 0, 1.3, 1.5, .62, .46, 1.3); oval(g, glassM, 0, 1.68, 1.55, .5, .34, .8);
  for (const s of [-1, 1]) { box(1.8, .12, .7, c.body, s * 1.5, 1.3, -.2, g); for (const x of [1.3, 2.1]) { const pod = new T.Mesh(new T.CylinderGeometry(.18, .18, 1.1, 14).rotateX(Math.PI / 2), dark8); pod.position.set(s * x, 1.02, -.15); g.add(pod); box(.08, .08, .04, glow(0xff3030), s * x, 1.02, .41, g); } box(.08, .9, .5, c.body, s * .75, 1.95, -3.6, g); box(.05, .06, 1.8, glow(0x3fe0ff), s * 1.02, 1.2, .2, g); }
  const extra = new T.Group(); extra.rotation.y = Math.PI / 4; box(8.6, .05, .26, dark8, 0, 0, 0, extra); box(.26, .05, 8.6, dark8, 0, 0, 0, extra); c.rotor.add(extra);
};
const _makeCar8 = makeCar;
makeCar = (type, x, z, yaw, color) => {
  const c = _makeCar8(type, x, z, yaw, color), g = c.mesh, d = c.def, L = d.l / 2;
  if (type === 'hyper') {
    box(d.w * 1.02, .09, .5, c.body, 0, 1.3, -L + .25, g); for (const s of [-1, 1]) { box(.09, .42, .14, cm(0x14151a), s * d.w * .3, 1.08, -L + .28, g); box(.07, .24, .9, cm(0x0d0f16), s * (d.w / 2 - .02), .68, -.55, g); box(.05, .05, 2.2, glow(0x3fe0ff), s * (d.w / 2 - .05), .36, 0, g); box(.6, .07, .06, glow(0xf4fbff), s * .62, .7, L - .03, g); }
    box(d.w * .86, .07, .06, glow(0xff2a2a), 0, .9, -L - .04, g);
  }
  if (type === 'firetruck') { box(2.45, 1.1, 3.9, c.body, 0, 2.25, -1.1, g); for (const s of [-.6, .6]) box(.12, .12, 5.4, chromeM, s, 3.05, -.6, g); for (let i = 0; i < 9; i++) box(1.2, .08, .08, chromeM, 0, 3.05, -3 + i * .6, g); box(1.6, .2, .4, glow(0xff3030), 0, 2.78, 2, g); box(2.52, .25, 6, cm(0xf4f1e8), 0, 1.25, 0, g); }
  if (type === 'ambulance') { box(2.4, 1.3, 2.9, cm(0xf4f6f8), 0, 2.15, -1, g); for (const s of [-1, 1]) { box(.04, .8, .24, redM, s * 1.22, 2.2, -1, g); box(.04, .24, .8, redM, s * 1.22, 2.2, -1, g); } box(.5, .18, .3, glow(0xff3030), -.45, 2.95, .2, g); box(.5, .18, .3, glow(0x3060ff), .45, 2.95, .2, g); c.body.color.setHex(0xf4f6f8); }
  return c;
};
EXTRA_TYPES.push('hyper', 'superbike', 'chopper', 'ambulance', 'firetruck');
const BLOCKS = [['hospital', 3, 3, 'n'], ['garage', 3, 3, 's'], ['motors', 4, 4, 'n'], ['cinema', 4, 4, 's'], ['club', 5, 4, 'n'], ['gym', 5, 4, 's']];
for (const [k, i, j, side] of BLOCKS) unit(k, blockC(i), blockC(j) + (side === 'n' ? -23 : 23), side === 'n' ? 1 : -1, 46);
for (const [i, j, list] of [[4, 3, 'salon salad cafe bakery'], [2, 4, 'pub bar pizza burger'], [3, 5, 'grocery pharmacy barber florist'], [4, 5, 'clothes tech books pets'], [3, 2, 'bank tattoo ice surf'], [2, 5, 'sushi laundry toys library'], [5, 3, 'arcade fire post spa']])
  list.split(' ').forEach((k, n) => { const north = n < 2; unit(k, blockC(i) + (n % 2 ? 12 : -12), blockC(j) + (north ? -23 : 23), north ? 1 : -1, 22); });
/* show machines at the dealer and in the streets */
{ const m = units.find(u => u.kind === 'motors');
  for (const [type, dx, c] of [['hyper', -13, 0xd6453d], ['superbike', 0, 0x2e7dd1], ['hyper', 13, 0xf2c14e]]) makeCar(type, m.cx + dx, m.f + m.s * 8.5, .5, c).keep = true;
  makeCar('chopper', m.cx - 4, m.f - m.s * 3, Math.PI / 2, 0x8c1c2c).keep = true; makeCar('superbike', m.cx + 4, m.f - m.s * 3, Math.PI / 2, 0x3fe0c5).keep = true;
  makeCar('superheli', blockC(3) + 8, blockC(4) - 12, 0, 0x20242e).keep = true;
  const h = units.find(u => u.kind === 'hospital'); makeCar('ambulance', h.cx - 16, h.f - h.s * 3.2, Math.PI / 2).keep = true;
  const fs_ = units.find(u => u.kind === 'fire'); makeCar('firetruck', fs_.cx, fs_.f - fs_.s * 3.4, Math.PI / 2, 0xc23a32).keep = true;
}
let insideUnit = null;
function updateUnits() {
  let now = null;
  for (const u of units) {
    const d = Math.hypot(u.x - P.x, u.z - P.z), inU = Math.abs(P.x - u.cx) < u.W / 2 && (P.z - u.f) * u.s > -.5 && (P.z - u.f) * u.s < u.D;
    u.lid.visible = !inU; u.stock.visible = d < 80; if (inU) now = u;
  }
  if (now !== insideUnit) { insideUnit = now; if (now && state === 'play') banner(now.name, '', now.col, 1.6); }
}
function visit(q) { P.x = q.x; P.z = q.z; P.y = P.vy = 0; P.yaw = camYaw = q.yaw; camPitch = .2; lookIdle = 0; collide(P, 1); scrollMap(); }
const goUnit = u => { if (wanted || P.car || (M && M.timer !== null)) return banner('', wanted ? 'Lose the police before travelling' : 'You cannot travel right now', '#ffb347', 2); visit({ x: u.cx, z: u.f - u.s * 6, yaw: u.s > 0 ? 0 : Math.PI }); banner(u.name, '', u.col, 2); };
const _openPhone8 = openPhone;
openPhone = () => {
  _openPhone8(); if (state !== 'phone') return;
  const b = document.createElement('button'); b.innerHTML = `<i style="background:#2f9a6a">${I7.home}</i>Places`;
  b.onclick = () => sheet(() => { for (const u of [...units].sort((a, c) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(c.x - P.x, c.z - P.z))) { const q = el7('button', '', `<i style="width:10px;height:36px;border-radius:5px;background:${u.col};flex:none"></i><span>${u.name}<small>${Math.round(Math.hypot(u.x - P.x, u.z - P.z))} m away</small></span>`, SHEET); q.onclick = () => { closePhone(); goUnit(u); }; } });
  APPS.insertBefore(b, APPS.children[5]);
};

/* ---- daily life on the streets ---- */
function scene_(x, z, jobs) { crew({ venue: { x, z, x0: x - 8, x1: x + 8, z0: z - 8, z1: z + 8 }, jobs, near: 75, far: 100 }); }
function cart(x, z, col, what) {
  const g = new T.Group(); box(2.2, .9, 1, cm(col), 0, .85, 0, g); box(2.3, .1, 1.1, chromeM, 0, 1.35, 0, g); box(.08, 1.6, .08, chromeM, 0, 2.1, 0, g); for (const s of [-.8, .8]) box(.5, .5, .15, cm(0x17181d), s, .3, .55, g);
  const u = new T.Mesh(new T.ConeGeometry(1.7, .7, 12), cm(col)); u.position.y = 3; g.add(u); g.position.set(x, 0, z); scene.add(g); addCollider(x - 1.1, x + 1.1, z - .5, z + .5, 1.4);
  const boss = { role: 'vendor', at: [x, z - 1.1], face: 0, act: 'work' };
  scene_(x, z, [boss, ...visitors(2, [[x - .8, z + 1.6, 'look', 0, Math.PI], [x + .8, z + 1.6, 'look', 0, Math.PI], [x + 9, z + 1.6], [x - 9, z + 1.6]])]);
  activity(x, z + 1.7, what, 4, () => { heal(15); banner('Tasty', 'Health up', '#8ff0a4', 1.4); }, 1.6);
}
cart(blockC(3) - 14, roadAt(4) + 10.5, 0xd6453d, 'Hot dog'); cart(blockC(4) + 16, roadAt(3) + 10.5, 0x2e7dd1, 'Pretzel'); cart(blockC(2) + 6, roadAt(5) + 10.5, 0xf2b134, 'Tacos'); cart(blockC(5) - 8, roadAt(4) + 10.5, 0x2fa37b, 'Fresh juice');
{ const x = blockC(2), z = blockC(3);
  scene_(x, z, [...Array.from({ length: 5 }, (_, i) => ({ role: 'visitor', at: [x - 8 + i * 4, z], face: 0, act: 'wave' })), { role: 'trainer', at: [x, z + 5], face: Math.PI, act: 'wave' }]);
  const bx = blockC(6), bz = blockC(6);
  scene_(bx, bz, Array.from({ length: 4 }, (_, i) => ({ role: 'grounds', at: [bx - 6 + i * 4, bz + (i % 2) * 3], face: i * 1.6, act: 'work' })));
  for (let i = 0; i < 4; i++) { box(1.6, .9, .25, cm(0xf2792e), bx - 8 + i * 5, .6, bz - 6, scene); } box(3, 1.6, 2, cm(0xf2c14e), bx + 9, 1, bz + 7, scene); box(.4, 3, .4, cm(0xf2c14e), bx + 9, 2.6, bz + 5.6, scene);
}
const buskers = [[blockC(4) - 10, roadAt(4) - 10], [blockC(2), blockC(3) - 12], [20, EDGE + 14]];
for (const [x, z] of buskers) { box(.9, .08, .6, cm(0x23262e), x + 1.2, .08, z + .5, scene); scene_(x, z, [{ role: 'vendor', at: [x, z], face: 0, act: 'work' }, ...visitors(2, [[x - 2.5, z + 3, 'cheer', 0, Math.PI], [x + 2.5, z + 3, 'look', 0, Math.PI]])]); }
/* dogs: walkers around town, and one you can adopt */
function dog(color) {
  const g = new T.Group(), m = cm(color); oval(g, m, 0, .5, 0, .2, .2, .42); oval(g, m, 0, .78, .42, .17, .17, .18); box(.12, .1, .18, m, 0, .72, .6, g);
  for (const s of [-.1, .1]) { box(.07, .16, .05, m, s, .96, .38, g); for (const z of [-.25, .25]) box(.08, .36, .08, m, s, .18, z, g); }
  box(.06, .06, .34, m, 0, .66, -.52, g).rotation.x = .7; scene.add(g); return g;
}
const walkDogs = Array.from({ length: 4 }, (_, i) => ({ m: dog([0x8a5a3a, 0xf4f1e8, 0x23262e, 0xd9a05a][i]), who: null }));
let pet = null;
function adopt() { if (!pet) pet = { m: dog(0xd9a05a), x: P.x + 1, z: P.z + 1 }; save.pet = true; persist(); }
if (save.pet) adopt();
let buskT = 0;
function updateLife(dt) {
  for (const d of walkDogs) {
    if (!d.who || d.who.dead || !peds.includes(d.who)) d.who = peds.find(p => !p.smart && !p.cop && !p.target && !p.dead && !walkDogs.some(o => o.who === p) && Math.hypot(p.x - P.x, p.z - P.z) < 90) || null;
    d.m.visible = !!d.who; if (d.who) { const p = d.who; d.m.position.set(p.x + Math.cos(p.yaw) * 1 + Math.sin(p.yaw) * .6, Math.abs(Math.sin(performance.now() / 110)) * .05, p.z - Math.sin(p.yaw) * 1 + Math.cos(p.yaw) * .6); d.m.rotation.y = p.yaw; }
  }
  if (pet) {
    const d = Math.hypot(P.x - pet.x, P.z - pet.z);
    if (d > 40 || P.car) { pet.x = P.x - 1; pet.z = P.z - 1; } else if (d > 1.8) { const v = Math.min(d - 1.5, (d > 5 ? 9 : 4) * dt); pet.x += (P.x - pet.x) / d * v; pet.z += (P.z - pet.z) / d * v; pet.m.rotation.y = Math.atan2(P.x - pet.x, P.z - pet.z); }
    pet.m.visible = !P.car && !swim.on; pet.m.position.set(pet.x, 0, pet.z);
  }
  if ((buskT -= dt) <= 0) { buskT = .34; for (const [x, z] of buskers) { const d = Math.hypot(x - P.x, z - P.z); if (d < 26 && !P.car) Audio_.tone(pick([294, 330, 392, 440, 494, 587]), .3, .09 * (1 - d / 26), 'triangle'); } }
  if (parcel) { parcel.t -= dt; if (Math.hypot(P.x - parcel.x, P.z - parcel.z) < 7) { cash(parcel.pay); banner('Delivered', '+$' + parcel.pay, '#8ff0a4', 2.5); parcel = null; waypoint.on = false; } else if (parcel.t <= 0) { parcel = null; waypoint.on = false; banner('Too late', 'The parcel run expired', '#ff5a5a', 2); } }
}

/* ---- the beach: sand that slopes into a sea you can swim in ---- */
const WATER = -1.2;
function dryPark(x, z) { return !!WP && x > WP.x0 && x < WP.x1 && z > WP.z0 && z < WP.z1 && !WP.pools.some(p => x > p[0] && x < p[1] && z > p[2] && z < p[3]); }
const sandY = (x, z) => z <= EDGE || dryPark(x, z) || inSouth(x, z) ? 0 : Math.abs(x) > XW ? -3.2 : z < EDGE + 34 ? 0 : Math.max(-3.4, -(z - EDGE - 34) * .085);
beach.visible = false;
{ const g = new T.PlaneGeometry(XW * 2, 110, 1, 55).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i) + EDGE + 55; p.setZ(i, z); p.setY(i, sandY(0, z) - .02); }
  g.computeVertexNormals();
  const grain = canvasTex(256, 256, c => { c.fillStyle = '#e9d3a0'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { c.fillStyle = Math.random() < .5 ? '#d9bd86' : '#f6e6bd'; c.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); } });
  grain.wrapS = grain.wrapT = T.RepeatWrapping; grain.repeat.set(120, 8);
  const m = new T.Mesh(g, mat(0xffffff, { map: grain, roughness: .96 })); m.receiveShadow = true; scene.add(m);
  flat(XW * 2, 34, new T.MeshStandardMaterial({ color: 0x3ad0d0, transparent: true, opacity: .34, roughness: .08, metalness: .4, depthWrite: false }), 0, WATER + .02, EDGE + 65);
}
const foam = [0, 1].map(() => flat(XW * 2, 1.1, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5, depthWrite: false }), 0, WATER + .05, EDGE + 49));
const swim = { on: false, air: 0, base: 0, told: false, stroke: 0 };
const _updatePlayer8 = updatePlayer;
updatePlayer = dt => {
  const ox = P.x, oz = P.z;
  if (swim.base) P.y = swim.air;
  _updatePlayer8(dt);
  swim.air = P.y; swim.base = 0; P.gy = 0;
  if (P.car || P.z <= EDGE) { if (swim.on) { swim.on = false; P.mesh.rotation.x = 0; } return; }
  const ground = sandY(P.x, P.z), depth = WATER - ground;
  swim.on = depth > .95;
  if (depth > 0) { const k = swim.on ? .55 : 1 - depth * .35; P.x = ox + (P.x - ox) * k; P.z = oz + (P.z - oz) * k; }
  const moving = Math.hypot(P.x - ox, P.z - oz) / Math.max(dt, .001);
  P.mesh.rotation.order = 'YXZ';
  if (swim.on) {
    if (!swim.told) { swim.told = true; banner('Swimming', 'Head back to the sand any time', '#3fe0c5', 2.5); }
    swim.stroke += dt * (moving > .5 ? 6.5 : 2.4); P.y = WATER; swim.base = 1;
    const bob = Math.sin(performance.now() / 420) * .06, lean = moving > .5 ? 1.32 : .12;
    P.mesh.position.set(P.x - Math.sin(P.yaw) * (moving > .5 ? .9 : 0), WATER + bob - (moving > .5 ? .3 : 1.45), P.z - Math.cos(P.yaw) * (moving > .5 ? .9 : 0));
    P.mesh.rotation.x = lean;
    const a = P.mesh.arms, l = P.mesh.legs;
    if (moving > .5) { a[0].rotation.x = -swim.stroke % (Math.PI * 2); a[1].rotation.x = -(swim.stroke + Math.PI) % (Math.PI * 2); l[0].rotation.x = Math.sin(swim.stroke * 2) * .45; l[1].rotation.x = -l[0].rotation.x; if (Math.sin(swim.stroke) > .96) { puff('smoke', P.x + rand(-.5, .5), WATER + .1, P.z + rand(-.5, .5), 2, .5, .35, .5, .5); Audio_.noise(.18, .07, 900); } }
    else { a[0].rotation.x = -1.3 + Math.sin(swim.stroke) * .5; a[1].rotation.x = -1.3 - Math.sin(swim.stroke) * .5; l[0].rotation.x = Math.sin(swim.stroke * 1.4) * .3; l[1].rotation.x = -l[0].rotation.x; }
  } else {
    P.mesh.rotation.x = 0; P.y += ground; P.gy = ground; swim.base = ground ? 1 : 0; P.mesh.position.y = P.y;
  }
};
const _attack8 = attack;
attack = () => { if (swim.on) return; _attack8(); };
/* beach furniture and games */
{ const set = new T.Group(), cols = [0xd6453d, 0x2e7dd1, 0xf2c14e, 0x2fa37b, 0xff5d8f];
  for (let i = 0; i < 22; i++) { const x = -110 + i * 10.5 + (i % 3) * 2, z = EDGE + 20 + (i % 4) * 4; box(1.4, .06, 2.6, cm(cols[i % 5]), x, .03, z, set); if (i % 2 === 0) { box(.1, 2.3, .1, cm(0xdfe4ea), x + 1.4, 1.15, z, set); const u = new T.Mesh(new T.ConeGeometry(1.8, .65, 12), cm(cols[(i + 2) % 5])); u.position.set(x + 1.4, 2.5, z); u.castShadow = true; scene.add(u); } }
  for (const x of [-60, 60]) { const z = EDGE + 36; for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.2, 2.6, .2, cm(0xf4f1e8), x + sx, 1.3, z + sz, set); box(2.8, .2, 2.8, cm(0xf4f1e8), x, 2.6, z, set); box(2.4, 1.3, 1.6, cm(0xd6453d), x, 3.35, z - .5, set); box(3, .15, 2.4, cm(0xf4f1e8), x, 4.1, z - .3, set); }
  for (const s of [-1, 1]) box(.16, 2.6, .16, cm(0xf4f1e8), 34 + s * 5, 1.3, EDGE + 22, set); box(10, .7, .06, cm(0xf4f1e8), 34, 2.1, EDGE + 22, set);
  for (let i = 0; i < 6; i++) box(.55, 2.2, .14, cm(cols[i % 5]), -34 + i * .9, 1.1, EDGE + 33, set).rotation.z = .12;
  bake(set); scene.add(set);
}
cart(-20, EDGE + 18, 0xff5d8f, 'Ice cream');
const beachfolk = [], ball = oval(scene, cm(0xf4f1e8), 34, 3, EDGE + 22, .3, .3, .3);
for (let i = 0; i < (TOUCH ? 16 : 26); i++) {
  const role = i < 4 ? 'volley' : i < (TOUCH ? 10 : 15) ? 'swimmer' : 'bather';
  const m = person(pick([0xd6453d, 0x2e7dd1, 0xf2c14e, 0x2fa37b, 0xff5d8f, 0x3fe0c5]), pick([0x23262e, 0x2e7dd1, 0xd6453d]), pick([0x20140c, 0xc9a24a, 0x4a2c18])); m.rotation.order = 'YXZ';
  const q = { m, role, i, x: role === 'volley' ? 34 + (i < 2 ? -2.5 : 2.5) + (i % 2) * 1.5 : rand(-100, 100), z: role === 'volley' ? EDGE + (i < 2 ? 19 : 25) : role === 'swimmer' ? rand(EDGE + 30, EDGE + 80) : EDGE + 20 + rand(0, 14), tx: 0, tz: 0, state: 'go', t: rand(0, 8), phase: rand(7), flee: 0 };
  q.tx = q.x; q.tz = q.z; beachfolk.push(q);
}
function updateBeach(dt) {
  const near = P.z > EDGE - 110 && Math.abs(P.x) < EDGE + 60, t = performance.now() / 1000;
  for (const f of foam) f.visible = near;
  foam.forEach((f, i) => { const k = (t * .16 + i * .5) % 1; f.position.z = EDGE + 52 - k * 4; f.material.opacity = Math.sin(k * Math.PI) * .6; });
  ball.visible = near;
  for (const q of beachfolk) q.m.visible = near && Math.hypot(q.x - P.x, q.z - P.z) < 120;
  if (!near) return;
  const k = (t * .8) % 2, dir = k < 1 ? k : 2 - k; ball.position.set(34 + Math.sin(t * 1.3) * 2, 2.4 + Math.sin((k % 1) * Math.PI) * 2.6, EDGE + 19 + dir * 6);
  for (const q of beachfolk) {
    const m = q.m, a = m.arms, l = m.legs, ph = t * 6 + q.phase;
    if (q.flee > 0) { q.flee -= dt; q.z = Math.max(EDGE + 2, q.z - 5 * dt); m.position.set(q.x, sandY(q.x, q.z), q.z); m.rotation.set(0, Math.PI, 0); animate(q.anim || (q.anim = { mesh: m }), dt, 5, false); continue; }
    if (q.role === 'volley') { const up = Math.abs(ball.position.z - q.z) < 2; m.position.set(q.x + Math.sin(t + q.i) * .8, up ? Math.abs(Math.sin(ph)) * .4 : 0, q.z); m.rotation.set(0, q.i < 2 ? 0 : Math.PI, 0); a[0].rotation.x = a[1].rotation.x = up ? -2.8 : -1; continue; }
    q.t -= dt;
    const d = Math.hypot(q.tx - q.x, q.tz - q.z);
    if (d < .5 && q.t <= 0) {
      if (q.role === 'swimmer') { q.tz = q.z > EDGE + 55 && Math.random() < .3 ? EDGE + rand(24, 34) : EDGE + rand(58, 86); q.tx = clamp(q.x + rand(-18, 18), -110, 110); q.t = rand(1, 6); }
      else { q.state = q.state === 'lie' ? 'go' : 'lie'; q.t = q.state === 'lie' ? rand(14, 40) : rand(2, 5); if (q.state === 'go') { q.tx = clamp(q.x + rand(-14, 14), -110, 110); q.tz = EDGE + rand(18, 44); } }
    }
    const lying = q.role === 'bather' && q.state === 'lie' && d < .5, ground = sandY(q.x, q.z), deep = WATER - ground > .95, v = d > .5 && !lying ? (deep ? 1.5 : 1.9) : 0;
    if (v) { const yaw = Math.atan2(q.tx - q.x, q.tz - q.z); q.x += Math.sin(yaw) * v * dt; q.z += Math.cos(yaw) * v * dt; q.yaw = yaw; }
    m.rotation.set(0, q.yaw || 0, 0);
    if (lying) { m.position.set(q.x, .22, q.z); m.rotation.x = -Math.PI / 2; a[0].rotation.x = a[1].rotation.x = l[0].rotation.x = l[1].rotation.x = 0; }
    else if (deep) { m.position.set(q.x, WATER - .3 + Math.sin(ph * .4) * .06, q.z); m.rotation.x = v ? 1.32 : .1; if (!v) m.position.y = WATER - 1.4 + Math.sin(ph * .4) * .06; a[0].rotation.x = -(t * 4 + q.phase) % 6.283; a[1].rotation.x = -(t * 4 + q.phase + 3.14) % 6.283; l[0].rotation.x = Math.sin(ph) * .4; l[1].rotation.x = -l[0].rotation.x; }
    else { m.position.set(q.x, ground, q.z); const s = v ? Math.sin(ph) * .6 : 0; l[0].rotation.x = s; l[1].rotation.x = -s; a[0].rotation.x = -s; a[1].rotation.x = s; }
  }
  /* the surf board and jet ski riding offshore */
  jet.g.position.set(Math.sin(t * .22) * 80, WATER + .15 + Math.sin(t * 5) * .08, EDGE + 104 + Math.cos(t * .44) * 14); jet.g.rotation.y = Math.atan2(Math.cos(t * .22) * 17.6, -Math.sin(t * .44) * 6.2);
}
const jet = { g: new T.Group() }; jet.g.position.set(40, -1.05, EDGE + 104); jet.g.rotation.y = Math.PI / 2;
oval(jet.g, cm(0xf2c14e), 0, .2, 0, .55, .35, 1.5); box(.5, .4, .6, cm(0x17181d), 0, .55, -.3, jet.g); { const r = person(0x2e7dd1, 0x17181d, 0x20140c); scene.remove(r); r.position.set(0, -.05, -.2); r.scale.setScalar(.85); r.legs[0].rotation.x = r.legs[1].rotation.x = -1.4; r.arms[0].rotation.x = r.arms[1].rotation.x = -1.2; jet.g.add(r); } scene.add(jet.g);
const _panic8 = panic;
panic = (x, z, r) => { _panic8(x, z, r); if (z > EDGE - 20) for (const q of beachfolk) if (Math.hypot(q.x - x, q.z - z) < r + 10) q.flee = rand(4, 7); };

/* anyone standing right in front of the lens is skipped so they never block the view */
function clearLens() {
  for (const p of peds) { const close = !p.dead && Math.hypot(p.x - camera.position.x, p.z - camera.position.z) < 1.9 && camera.position.y < 4; if (close && p.mesh.visible) { p.mesh.visible = false; p.lensHid = true; } else if (!close && p.lensHid) { p.mesh.visible = true; p.lensHid = false; } }
}
const nightFill = new T.PointLight(0xc8d4ff, 0, 11, 1.4); scene.add(nightFill);
const _tick8 = tick;
tick = dt => { _tick8(dt); if (state !== 'play' && state !== 'down' && state !== 'title') return; nightFill.intensity = darkness() * 7; nightFill.position.set((P.x + camera.position.x) / 2, P.y + 3.4, (P.z + camera.position.z) / 2); clearLens(); updateContact(); updateUnits(); updateLife(dt); updateBeach(dt); };
