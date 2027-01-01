
/* =================================================================
   ENGINE 14: the residence grounds, movable belongings, the dog,
   stadium gates, routed citizens, car parks, body shops, puddle
   rings, real bicycles and finer cars
   ================================================================= */
const L14 = HM.lot, inRect = (x, z, r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
const onLot = o => inRect(o.x, o.z, L14);
const ST14 = { x0: match.cx - 64.6, x1: match.cx + 64.6, z0: -90.6, z1: 90.6 };
const still14 = new T.Group(); scene.add(still14);
const sb = (w, h, d, m, x, y, z, ry = 0) => { const b = box(w, h, d, m, x, y, z, still14); b.rotation.y = ry; return b; };
const plane14 = (w, d, m, x, y, z) => { const p = flat(w, d, m, x, y, z); scene.remove(p); still14.add(p); return p; };
const solidBox = (w, h, d, m, x, z, y = 0) => { sb(w, h, d, m, x, y + h / 2, z); addCollider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y + h); };
const goldE = gold; goldE.envMap = cubeRT.texture; goldE.envMapIntensity = 1.5; homeGlass.envMap = cubeRT.texture; homeGlass.envMapIntensity = 1.8;
const metal14 = mat(0x141518, { metalness: .85, roughness: .32 }), steel14 = mat(0xb8bec8, { metalness: .9, roughness: .3 });
roofRects.push([HM.x1, HM.g1, HM.z0, HM.z1, 10]);

/* ---------- grounds: lawn, driveway and ten painted bays ---------- */
const paver = worldShader(mat(0x8d8a84, { roughness: .6 }), 'paver', `{ vec2 p = vSW.xz / vec2(1.1, .55); p.x += mod(floor(p.y), 2.) * .5; vec2 f = fract(p); diffuseColor.rgb *= (.82 + .3 * sh_(floor(p))) * (.55 + .45 * smoothstep(.0, .05, min(f.x, f.y))); float th_ = .82 - .2 * uPud; wet_ = smoothstep(th_, th_ + .075, pn_(vSW.xz * .11) * .72 + pn_(vSW.xz * .43) * .28) * smoothstep(0., .12, uPud); diffuseColor.rgb *= mix(1., .48, wet_ + smoothstep(.05, .6, uPud) * .16); }`, WET_AFTER);
const white14 = cm(0xf2efe6);
plane14(L14.x1 - L14.x0, L14.z1 - L14.z0, lawnM, (L14.x0 + L14.x1) / 2, .03, (L14.z0 + L14.z1) / 2);
plane14(L14.x1 - HM.x1 - .6, HM.z0 - L14.z0, paver, (HM.x1 + L14.x1) / 2 - .3, .055, (L14.z0 + HM.z0) / 2);
plane14(L14.x1 - HM.g1 - .8, HM.cz + 6 - HM.z0, paver, (HM.g1 + L14.x1) / 2, .056, (HM.z0 + HM.cz + 6) / 2);
plane14(3.4, HM.z0 - L14.z0, paver, HM.cx, .058, (L14.z0 + HM.z0) / 2);
plane14(HM.w, HM.d, mat(0xcdb893, { roughness: .22, metalness: .15 }), HM.cx, .07, HM.cz);
plane14(HM.g1 - HM.x1, HM.d, mat(0x55585f, { roughness: .3, metalness: .2 }), (HM.x1 + HM.g1) / 2, .07, HM.cz);
for (let k = 0; k <= 10; k++) plane14(6, .12, white14, L14.x1 - 3.6, .066, L14.z0 + 1.4 + k * 2.75);

/* ---------- metal fence with gold caps, and a sliding gate ---------- */
const fenceRuns = [[L14.x0, L14.z0, HM.cx - 1.9, L14.z0], [HM.cx + 1.9, L14.z0, HM.x1 + 2, L14.z0], [HM.g1 - 1, L14.z0, L14.x1, L14.z0], [L14.x1, L14.z0, L14.x1, L14.z1], [L14.x1, L14.z1, L14.x0, L14.z1], [L14.x0, L14.z1, L14.x0, L14.z0]];
{ const pickets = [], posts = [];
  for (const [ax, az, bx, bz] of fenceRuns) {
    const len = Math.hypot(bx - ax, bz - az), ry = Math.atan2(-(bz - az), bx - ax);
    for (let u = .1; u < len; u += .24) pickets.push([lerp(ax, bx, u / len), .95, lerp(az, bz, u / len), 0, 1, 1, 1]);
    const n = Math.max(1, Math.round(len / 3.2));
    for (let i = 0; i <= n; i++) posts.push([lerp(ax, bx, i / n), lerp(az, bz, i / n)]);
    for (const y of [.35, 1.7]) sb(len, .06, .07, metal14, (ax + bx) / 2, y, (az + bz) / 2, ry);
    addCollider(Math.min(ax, bx) - .1, Math.max(ax, bx) + .1, Math.min(az, bz) - .1, Math.max(az, bz) + .1, 2);
  }
  instanced(new T.BoxGeometry(.045, 1.8, .045), metal14, pickets, false);
  instanced(new T.ConeGeometry(.055, .2, 4).translate(0, 1.0, 0), goldE, pickets, false);
  for (const [x, z] of posts) { sb(.2, 2.1, .2, metal14, x, 1.05, z); sb(.26, .12, .26, goldE, x, 2.16, z); }
}
const gateW = HM.g1 - 1 - (HM.x1 + 2), gate14 = new T.Group(); gate14.position.set((HM.x1 + 2 + HM.g1 - 1) / 2, 0, L14.z0); scene.add(gate14);
for (let u = -gateW / 2 + .1; u < gateW / 2; u += .28) box(.05, 1.75, .05, metal14, u, .98, 0, gate14);
for (const y of [.2, 1.2, 1.86]) box(gateW, .09, .09, y === 1.86 ? goldE : metal14, 0, y, 0, gate14);
let gateBlock = null; const gateLock = on => { if (on && !gateBlock) { addCollider(HM.x1 + 2, HM.g1 - 1, L14.z0 - .12, L14.z0 + .12, 2); gateBlock = colliders[colliders.length - 1]; } else if (!on && gateBlock) { removeCollider(gateBlock); gateBlock = null; } };
gateLock(true);
/* ornate front pedestrian arch framing the walk entrance so the fence feels fully finished */
for (const e of [-1.92, 1.92]) {
  sb(.34, 2.7, .34, metal14, HM.cx + e, 1.35, L14.z0);
  sb(.44, .16, .44, goldE, HM.cx + e, 2.78, L14.z0);
  sb(.18, .18, .18, lit(0xffe19c), HM.cx + e, 2.95, L14.z0);
}
sb(4.18, .18, .28, metal14, HM.cx, 2.74, L14.z0);
sb(4.32, .08, .32, goldE, HM.cx, 2.86, L14.z0);
sign('PRIVATE', '#d9b25a', HM.cx - 4, 1.2, L14.z0 - .15, Math.PI, 2.2);

/* ---------- pool and deck ---------- */
const POOL = { x0: HM.cx - 7, x1: HM.cx + 7, z0: HM.z1 + 9, z1: HM.z1 + 19 };
plane14(19, 16, paver, HM.cx, .054, (POOL.z0 + POOL.z1) / 2);
plane14(14, 10, lit(0x0e5f86), HM.cx, .064, (POOL.z0 + POOL.z1) / 2);
const waterM = new T.MeshStandardMaterial({ color: 0x35c3e6, roughness: .04, metalness: .55, transparent: true, opacity: .68, envMap: cubeRT.texture, envMapIntensity: 1.4, emissive: 0x0b5a70, emissiveIntensity: .5 });
const water14 = new T.Mesh(new T.PlaneGeometry(14, 10), waterM); water14.rotation.x = -Math.PI / 2; water14.position.set(HM.cx, .14, (POOL.z0 + POOL.z1) / 2); scene.add(water14);
for (const [w, d, x, z] of [[14.8, .4, HM.cx, POOL.z0 - .2], [14.8, .4, HM.cx, POOL.z1 + .2], [.4, 10, POOL.x0 - .2, (POOL.z0 + POOL.z1) / 2], [.4, 10, POOL.x1 + .2, (POOL.z0 + POOL.z1) / 2]]) sb(w, .2, d, white14, x, .1, z);
for (const e of [-.3, .3]) { sb(.05, .9, .05, steel14, POOL.x1 - .2, .55, POOL.z0 + 1 + e); sb(.5, .05, .05, steel14, POOL.x1 - .4, 1, POOL.z0 + 1 + e); }

/* ---------- trees and flower beds ---------- */
{ const trunks = [], crowns = [], flowers = [], beds = [];
  const tree = (x, z, s = 1) => { trunks.push([x, 1.2 * s, z, 0, s, s, s]); crowns.push([x, 3 * s, z, rand(6), 1.35 * s, 1.15 * s, 1.35 * s], [x + .5 * s, 3.7 * s, z - .3 * s, rand(6), .9 * s, .9 * s, .9 * s]); addCollider(x - .25, x + .25, z - .25, z + .25, 3); };
  for (let z = L14.z0 + 4; z < L14.z1 - 2; z += 7.5) tree(L14.x0 + 1.6, z, rand(.8, 1.1));
  for (let x = L14.x0 + 7; x < L14.x1 - 2; x += 8) tree(x, L14.z1 - 1.8, rand(.85, 1.15));
  tree(HM.cx - 11, L14.z0 + 3); tree(HM.cx - 6, L14.z0 + 2.4, .8); tree(HM.cx + 6, L14.z0 + 2.4, .8);
  const bed = (x, z, w, d) => { beds.push([x, .09, z, 0, w, 1, d]); for (let i = 0; i < w * d * 5; i++) flowers.push([x + rand(-w / 2, w / 2), .26, z + rand(-d / 2, d / 2), rand(6), 1, 1, 1]); };
  for (const e of [-2.6, 2.6]) bed(HM.cx + e, (L14.z0 + HM.z0) / 2, 1, HM.z0 - L14.z0 - 3);
  bed(HM.x0 + 4, HM.z0 - .9, 6, 1); bed(HM.x1 - 4, HM.z0 - .9, 4, 1); bed(HM.cx, L14.z1 - 3.4, 20, .8); bed(L14.x0 + 3.2, HM.cz + 16, .9, 14);
  instanced(new T.CylinderGeometry(.14, .24, 2.4, 7), mat(0x6b4a30), trunks);
  instanced(new T.IcosahedronGeometry(1.1, 1), mat(0x3f8f45, { roughness: .9, flatShading: true }), crowns);
  instanced(new T.BoxGeometry(1, .08, 1), cm(0x3a2a1c), beds, false);
  const petals = instanced(new T.IcosahedronGeometry(.12, 0), mat(0xffffff, { roughness: .6 }), flowers, false), fc = new T.Color();
  for (let i = 0; i < petals.count; i++) petals.setColorAt(i, fc.setHex([0xe85d75, 0xf2b134, 0x9b6bd1, 0xf4f1e8, 0xff5a3c][(i * 7 >> 2) % 5]));
}

/* ---------- a boat on its trailer, and the doghouse ---------- */
{ const bx = HM.x0 - 7.5, bz = HM.cz + 1, hull = mat(0xf2f4f6, { roughness: .15, metalness: .3 });
  const sh = new T.Shape(); [[-1.3, -3.4], [1.3, -3.4], [1.35, .8], [.8, 2.6], [0, 3.6], [-.8, 2.6], [-1.35, .8]].forEach(([x, z], i) => i ? sh.lineTo(x, z) : sh.moveTo(x, z));
  const h = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: .9, bevelEnabled: true, bevelSize: .12, bevelThickness: .15, bevelSegments: 2 }).rotateX(Math.PI / 2), hull); h.position.set(bx, 1.75, bz); h.castShadow = true; scene.add(h);
  sb(2.75, .14, 4.4, cm(0x14213a), bx, 1.35, bz - 1.2); sb(1.6, .5, 1, hull, bx, 2.15, bz - .3); sb(1.5, .4, .06, homeGlass, bx, 2.6, bz + .2); sb(2.3, .06, 2, timber, bx, 1.93, bz - 2.2);
  sb(.6, .7, .5, metal14, bx, 1.6, bz - 3.8); sb(.08, .08, 8.4, steel14, bx - .8, .55, bz); sb(.08, .08, 8.4, steel14, bx + .8, .55, bz); sb(.1, .1, 2, steel14, bx, .55, bz + 4.6);
  for (const e of [-1.05, 1.05]) { const w = new T.Mesh(wheelG, tyreM); w.position.set(bx + e, .42, bz - 1.5); still14.add(w); }
  addCollider(bx - 1.5, bx + 1.5, bz - 4.1, bz + 4.6, 2.4);
}
const KENNEL = { x: HM.x0 - 9, z: HM.z1 + 12 };
solidBox(1.9, 1.2, .12, timber, KENNEL.x, KENNEL.z + .9);
for (const e of [-.92, .92]) solidBox(.12, 1.2, 1.9, timber, KENNEL.x + e, KENNEL.z);
for (const e of [-.66, .66]) sb(.55, 1.2, .1, timber, KENNEL.x + e, .6, KENNEL.z - .92);
for (const e of [-1, 1]) { const r = sb(1.35, .1, 2.2, cm(0x8c1c2c), KENNEL.x + e * .55, 1.55, KENNEL.z); r.rotation.z = -e * .6; }
sb(1.6, .1, 1.6, cm(0xd9b25a), KENNEL.x, .1, KENNEL.z); sb(.5, .14, .5, steel14, KENNEL.x + 1.6, .1, KENNEL.z - 1.2); sign('BISCUIT', '#ffb347', KENNEL.x, 1.05, KENNEL.z - 1.02, Math.PI, 1);
fold(still14, 160);

/* ---------- everything you own can be picked up and turned ---------- */
const mesh14 = (g, geo, c, x, y, z) => { const m = new T.Mesh(geo, typeof c === 'number' ? cm(c) : c); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
Object.assign(FURN, {
  kitchen: ['Kitchen counter', 0, g => { FB(g, 5.6, 1, 1.1, 0x23262e); FB(g, 5.8, .1, 1.25, 0xf4f1e8, 0, 1); for (let k = 0; k < 5; k++) { FB(g, 1, .8, .03, timber, -2.2 + k * 1.1, .1, -.57); FB(g, .3, .04, .04, goldE, -2.2 + k * 1.1, .75, -.6); } FB(g, .9, .06, .7, 0x0c0d12, -1.4, 1.1); FB(g, .7, .03, .5, steel14, 1.2, 1.1); FB(g, .06, .4, .06, goldE, 1.2, 1.1, .3); for (let k = 0; k < 3; k++) mesh14(g, new T.SphereGeometry(.13, 10, 8), [0xd6453d, 0xf2c14e, 0x57a44e][k], 2.1 + k * .26, 1.23, 0); }],
  fridge: ['Fridge', 0, g => { FB(g, 1.3, 2.5, 1, steel14); FB(g, 1.28, .03, .02, 0x23262e, 0, 1.6, -.51); for (const y of [.8, 1.8]) FB(g, .06, .6, .08, goldE, -.45, y, -.54); }],
  wardrobe: ['Wardrobe', 0, g => { FB(g, 2.6, 2.6, .8, 0x6b4a30); for (const e of [-.65, .65]) { FB(g, 1.2, 2.3, .03, timber, e, .15, -.42); FB(g, .05, .4, .05, goldE, e * .2, 1.2, -.46); } }],
  dresser: ['Dresser and mirror', 0, g => { FB(g, 2, .9, .7, timber); FB(g, 1.4, 1.3, .06, lit(0xbfe6ff), 0, .95, .3); for (const y of [.25, .6]) FB(g, .5, .05, .05, goldE, 0, y, -.38); }],
  nightstand: ['Nightstand', 0, g => { FB(g, .6, .6, .6, timber); FB(g, .08, .3, .08, goldE, 0, .6); FB(g, .34, .3, .34, lit(0xffe2a8), 0, .88); }],
  bathtub: ['Bathtub', 0, g => { FB(g, 2.8, .7, 1.4, 0xf4f6f8); FB(g, 2.4, .04, 1, lit(0x6fc8e8), 0, .69); FB(g, .06, .4, .06, goldE, 1.15, .7, .55); }],
  basin: ['Basin and mirror', 0, g => { FB(g, .9, .9, .7, 0xf4f6f8); FB(g, .9, .9, .06, lit(0xbfe6ff), 0, 1.2, .32); FB(g, .05, .25, .05, goldE, 0, .9, .2); }],
  stool: ['Bar stool', 0, g => { FB(g, .5, .08, .5, 0x23262e, 0, .75); FB(g, .08, .75, .08, goldE); FB(g, .4, .04, .4, goldE); }],
  armchair: ['Armchair', 0, g => { FB(g, 1.3, .55, 1.2, 0xc2622a); FB(g, 1.3, .8, .3, 0xa8521f, 0, .5, .45); for (const e of [-.55, .55]) FB(g, .22, .3, 1.2, 0xa8521f, e, .55); }],
  coatrack: ['Coat rack', 0, g => { FB(g, .5, .06, .5, 0x23262e); FB(g, .09, 2, .09, goldE); FB(g, .6, .9, .28, 0x2f4a6f, 0, .9); }],
  picture: ['Small picture', 0, g => { FB(g, 1.5, 1.1, .06, goldE, 0, 1.6); FB(g, 1.3, .9, .03, 0x2f8a5a, 0, 1.7, -.04); FB(g, .5, .4, .02, 0xd9901f, .2, 1.85, -.06); }],
  curtain: ['Curtain', 0, g => { for (let k = 0; k < 4; k++) FB(g, .2, 2.9, .12, 0x8a2f55, -.3 + k * .2, .5, k % 2 * .06); FB(g, 1, .08, .08, goldE, 0, 3.4); }],
  workbench: ['Workbench', 0, g => { FB(g, 3.2, .12, .9, timber, 0, .9); for (const x of [-1.5, 1.5]) FB(g, .12, .9, .8, metal14, x); FB(g, .5, .25, .3, 0xd6453d, -1, 1.02); FB(g, .7, .1, .1, steel14, .2, 1.02); FB(g, .3, .2, .3, 0x2f6f9a, 1.1, 1.02); FB(g, .08, .5, .08, steel14, 1.4, 1.02, .2); }],
  toolchest: ['Tool chest', 0, g => { FB(g, 1.4, 1.2, .7, 0xc22a2a, 0, .12); for (let k = 0; k < 4; k++) FB(g, 1.25, .05, .05, steel14, 0, .34 + k * .24, -.37); for (const x of [-.55, .55]) FB(g, .16, .12, .16, 0x0c0d12, x); }],
  toolboard: ['Tool wall', 0, g => { FB(g, 3, 1.6, .08, 0x3a3f4a, 0, 1.3); for (let k = 0; k < 7; k++) { FB(g, .07, .5 + (k % 3) * .16, .05, steel14, -1.25 + k * .42, 1.7, -.08); FB(g, .2, .12, .05, k % 2 ? 0xd6453d : 0xf2c14e, -1.25 + k * .42, 2.2 + (k % 3) * .14, -.08); } for (let k = 0; k < 4; k++) FB(g, .5, .07, .05, steel14, -1 + k * .66, 1.45, -.08); }],
  tyrerack: ['Tyre rack', 0, g => { for (const x of [-.9, .9]) FB(g, .08, 2, .6, metal14, x); for (const y of [.5, 1.45]) for (let k = 0; k < 4; k++) { const w = mesh14(g, wheelG, tyreM, -.62 + k * .41, y, 0); w.scale.setScalar(.95); } }],
  compressor: ['Air compressor', 0, g => { mesh14(g, new T.CylinderGeometry(.35, .35, 1.2, 14).rotateZ(Math.PI / 2), 0x2f6f9a, 0, .5, 0); FB(g, .5, .35, .4, metal14, -.2, .8); for (const x of [-.45, .45]) FB(g, .1, .2, .5, metal14, x); }],
  lounger: ['Sun lounger', 0, g => { FB(g, .9, .1, 2.1, 0xf4f1e8, 0, .4); const b = FB(g, .9, .1, .8, 0xf4f1e8, 0, .65, .9); b.rotation.x = -.7; for (const x of [-.4, .4]) for (const z of [-.9, .9]) FB(g, .07, .4, .07, timber, x, 0, z); FB(g, .7, .06, .5, 0x2e7dd1, 0, .5, -.4); }],
  umbrella: ['Parasol', 0, g => { FB(g, .6, .1, .6, metal14); FB(g, .08, 2.5, .08, steel14); mesh14(g, new T.ConeGeometry(1.7, .6, 8), 0x14213a, 0, 2.55, 0); FB(g, .12, .12, .12, goldE, 0, 2.85); }],
  bbq: ['Barbecue', 0, g => { FB(g, 1.4, .5, .7, metal14, 0, .7); FB(g, 1.4, .3, .7, 0x23262e, 0, 1.2); FB(g, 1.1, .05, .05, steel14, 0, 1.42, -.36); for (const x of [-.6, .6]) FB(g, .08, .7, .6, steel14, x); }],
  planter: ['Stone planter', 0, g => { FB(g, .8, .7, .8, 0x23262e); FB(g, .84, .06, .84, goldE, 0, .66); mesh14(g, new T.IcosahedronGeometry(.45, 1), 0x3f8f45, 0, 1.1, 0); }],
});
const FLATS14 = ['rug', 'art', 'picture', 'curtain', 'toolboard'];
function solidify14(q) {
  if (q.col) { removeCollider(q.col); q.col = null; }
  q.box = null;
  if (FLATS14.includes(q.p.id)) return;
  q.g.updateMatrixWorld(true);
  if (q.p.id === 'xmastree') {
    const r = .58;
    addCollider(q.p.x - r, q.p.x + r, q.p.z - r, q.p.z + r, q.p.y + 3.6);
    q.col = colliders[colliders.length - 1]; q.col.y0 = q.p.y;
    return;
  }
  const b = new T.Box3().setFromObject(q.g);
  addCollider(b.min.x + .06, b.max.x - .06, b.min.z + .06, b.max.z - .06, q.p.y + 2.4); q.col = colliders[colliders.length - 1]; q.col.y0 = q.p.y;
}
spawnPiece = p => {
  const def = FURN[p.id]; if (!def) return;
  const g = new T.Group(); def[2](g); g.position.set(p.x, p.y + .08, p.z); g.rotation.y = p.r; fold(g, 0); scene.add(g); g.traverse(o => o.userData.dyn = true);
  const q = { p, g, col: null }; placedG.push(q); solidify14(q); return q;
};
function starterHome() {
  const out = [], add = (id, x, z, r = 0, lv = 0) => out.push({ id, x: HM.cx + x, z: HM.cz + z, y: lv * 4, r });
  const H = Math.PI / 2, P_ = Math.PI;
  add('rug', 3.6, -1); add('sofa', 6.6, -1, H); add('table', 3.8, -1, H); add('tv', .2, -1, -H); add('armchair', 3.6, -4.6, P_); add('lamp', 8.1, -4); add('aquarium', 8.3, 2.4, H);
  add('table', 1.2, 3.8); add('chair', -.5, 3.8, -H); add('chair', 2.9, 3.8, H); add('kitchen', 4.4, 8.1); add('fridge', 8, 7.4); for (const x of [2.8, 4.2, 5.6]) add('stool', x, 6.5);
  add('piano', -4.4, 1.6, H); add('shelf', -3.8, 8.4); add('plant', -4.4, -8.2); add('plant', 8.2, -8.2); add('coatrack', -2.4, -8.3); add('art', 8.75, -6.4, H); add('picture', 8.75, .6, H);
  for (const x of [-7.8, 7.8]) { add('curtain', x, 8.5); add('curtain', x, -8.55); }
  add('rug', 5, 4.6, 0, 1); add('bed', 5.6, 6.4, 0, 1); add('nightstand', 3.6, 8, 0, 1); add('nightstand', 7.6, 8, 0, 1); add('wardrobe', 8.3, 2.8, H, 1); add('dresser', 1.2, 8.3, 0, 1); add('shelf', 8.4, -1.4, H, 1);
  add('desk', -2.4, 8, 0, 1); add('chair', -2.4, 6.8, P_, 1); add('rug', 2.5, -4.8, 0, 1); add('sofa', 2.5, -3, 0, 1); add('tv', 2.5, -7.8, P_, 1); add('arcade', -3.4, -8, P_, 1); add('gym', 7.6, -6.6, 0, 1); add('plant', -5.6, 8.2, 0, 1); add('bathtub', -4.6, 4.8, 0, 1); add('basin', -7.6, 7.6, 0, 1);
  for (const x of [-7.8, 7.8]) { add('curtain', x, 8.5, 0, 1); add('curtain', x, -8.55, 0, 1); }
  const G = HM.x1 - HM.cx;
  add('workbench', G + 11.3, 4.6, H); add('toolboard', G + 11.75, 4.6, H); add('toolchest', G + 11.3, 1.4, H); add('toolboard', G + 6, 8.75); add('tyrerack', G + 2, 8.3); add('compressor', G + 4.4, 8.2); add('toolchest', G + 7.6, 8.3); add('workbench', G + 10, 8.3); add('toolchest', G + .8, 3, -H);
  add('lounger', -4, 17); add('lounger', -1.8, 17); add('lounger', 0.4, 17); add('umbrella', 2.8, 17); add('bbq', 10, 16); add('planter', -3, -10.2); add('planter', 3, -10.2); add('planter', -8.5, 17); add('planter', 8.5, 17);
  return out;
}
let placedSig = null, carry = null, carryD = 1.8;
function syncHome() {
  if (!save.home) save.home = {}; save.home.inv ||= {}; save.home.placed ||= [];
  if (save.home.v !== 2) { save.home.placed = starterHome().concat(save.home.placed); save.home.v = 2; persist(); }
  if (placedSig === save.home.placed) return;
  placedSig = save.home.placed; carry = null;
  for (const q of placedG) { scene.remove(q.g); if (q.col) removeCollider(q.col); }
  placedG.length = 0; placedSig.forEach(p => spawnPiece(p));
}
const isMovable14 = q => !!q && inHouseAt(q.p);
const atHome = () => !P.car && !P.ride && !INNER.on && inHouse();
const halo14 = new T.Mesh(new T.RingGeometry(.92, 1.05, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x3fe0c5, transparent: true, opacity: .88, depthWrite: false, side: T.DoubleSide })); halo14.visible = false; scene.add(halo14);
const hlBoxGeo14 = new T.EdgesGeometry(new T.BoxGeometry(1, 1, 1));
const hlBoxMat14 = new T.LineBasicMaterial({ color: 0x62f5ff, transparent: true, opacity: .95, depthWrite: false });
const hlBox14 = new T.LineSegments(hlBoxGeo14, hlBoxMat14); hlBox14.visible = false; scene.add(hlBox14);
const hlShellMat14 = new T.MeshBasicMaterial({ color: 0x45e8ff, transparent: true, opacity: .2, depthWrite: false, blending: T.AdditiveBlending });
const hlShell14 = new T.Group(); hlShell14.visible = false; scene.add(hlShell14);
const hlLight14 = new T.PointLight(0x52ebff, 0, 7.5, 1.6); scene.add(hlLight14);
let hlTarget14 = null, hlBoxCache14 = new T.Box3(), hlSize14 = new T.Vector3(), hlCenter14 = new T.Vector3();
const hlRay14 = new T.Raycaster(), hlCenterNDC14 = new T.Vector2(0, 0), hlFwd14 = new T.Vector3(), hlInvMat14 = new T.Matrix4(), hlRelMat14 = new T.Matrix4();

function clearHighlight14() {
  hlTarget14 = null;
  hlShell14.visible = false;
  while (hlShell14.children.length) hlShell14.remove(hlShell14.children[0]);
  hlBox14.visible = false;
  halo14.visible = false;
  hlLight14.intensity = 0;
}

function applyHighlight14(q, isCarry, now) {
  if (!q) { clearHighlight14(); return; }
  const col = isCarry ? 0xffd166 : 0x4ff2ff;
  hlBoxMat14.color.setHex(col);
  hlShellMat14.color.setHex(col);
  halo14.material.color.setHex(col);
  hlLight14.color.setHex(col);

  q.g.updateMatrixWorld(true);
  if (hlTarget14 !== q) {
    hlTarget14 = q;
    while (hlShell14.children.length) hlShell14.remove(hlShell14.children[0]);
    hlInvMat14.copy(q.g.matrixWorld).invert();
    q.g.traverse(o => {
      if (!o.isMesh || !o.geometry || o.isInstancedMesh || o.userData.noHl) return;
      const m = new T.Mesh(o.geometry, hlShellMat14);
      hlRelMat14.multiplyMatrices(hlInvMat14, o.matrixWorld);
      hlRelMat14.decompose(m.position, m.quaternion, m.scale);
      m.scale.multiplyScalar(1.03);
      m.renderOrder = 2;
      m.userData.noHl = true;
      hlShell14.add(m);
    });
  }
  hlBoxCache14.setFromObject(q.g);
  if (hlBoxCache14.isEmpty()) {
    hlBoxCache14.min.set(q.p.x - .5, q.p.y, q.p.z - .5);
    hlBoxCache14.max.set(q.p.x + .5, q.p.y + 1, q.p.z + .5);
  }
  hlBoxCache14.getSize(hlSize14);
  hlBoxCache14.getCenter(hlCenter14);

  const pulse = .5 + .5 * Math.sin(now * .007);
  hlShell14.visible = true;
  hlShell14.position.copy(q.g.position);
  hlShell14.quaternion.copy(q.g.quaternion);
  hlShell14.scale.copy(q.g.scale);
  hlShellMat14.opacity = (isCarry ? .22 : .17) + pulse * (isCarry ? .14 : .12);

  hlBox14.visible = true;
  hlBox14.position.copy(hlCenter14);
  hlBox14.scale.set(Math.max(.3, hlSize14.x + .12), Math.max(.2, hlSize14.y + .1), Math.max(.3, hlSize14.z + .12));
  hlBoxMat14.opacity = .62 + pulse * .34;

  const rad = clamp(Math.max(hlSize14.x, hlSize14.z) * .58, .55, 2.2);
  halo14.visible = true;
  halo14.position.set(hlCenter14.x, q.p.y + .13, hlCenter14.z);
  halo14.scale.setScalar(rad);
  halo14.material.opacity = .52 + pulse * .36;

  hlLight14.position.set(hlCenter14.x, hlBoxCache14.max.y + .55, hlCenter14.z);
  hlLight14.intensity = (isCarry ? 5.5 : 4.2) + pulse * 2.2;
}

/* strictly find an indoor item the player walked up to and is directly pointing at */
function pointedItem14() {
  if (!inHouse() || P.car || P.ride || INNER.on) return null;
  const pFloor = P.y > 2 ? 4 : 0;
  const cands = [];
  for (const q of placedG) {
    if (!isMovable14(q)) continue;
    if (Math.abs(q.p.y - pFloor) > 1.2) continue;
    if (Math.hypot(q.p.x - P.x, q.p.z - P.z) > 6.0) continue;
    cands.push(q);
  }
  if (!cands.length) return null;

  /* Pass 1: exact raycast from player's camera sightline onto the item's geometry */
  hlRay14.setFromCamera(hlCenterNDC14, camera);
  let bestRay = null, bestRayScore = Infinity;
  for (const q of cands) {
    const distP = Math.hypot(q.p.x - P.x, q.p.z - P.z);
    if (distP > 5.8) continue;
    const hits = hlRay14.intersectObject(q.g, true);
    if (!hits.length) continue;
    let score = hits[0].distance;
    if (q.p.id === 'rug' || q.p.id === 'curtain') score += .85;
    if (score < bestRayScore) { bestRayScore = score; bestRay = q; }
  }
  if (bestRay) return bestRay;

  /* Pass 2: tight forward aim cone directly from the player's facing direction */
  hlFwd14.set(Math.sin(P.yaw), 0, Math.cos(P.yaw));
  let bestCone = null, bestConeScore = Infinity;
  for (const q of cands) {
    const dx = q.p.x - P.x, dz = q.p.z - P.z, d = Math.hypot(dx, dz);
    if (d > 4.2 || d < .05) continue;
    const dot = (dx * hlFwd14.x + dz * hlFwd14.z) / d;
    const isFlat = q.p.id === 'rug' || q.p.id === 'curtain';
    if (dot < (isFlat ? .86 : .76)) continue;
    let score = d * (1.6 - dot) + (isFlat ? .9 : 0);
    if (score < bestConeScore) { bestConeScore = score; bestCone = q; }
  }
  return bestCone;
}

const edit14 = document.createElement('div'); edit14.id = 'edit14'; edit14.hidden = true;
edit14.innerHTML = '<b></b><div><button data-a="grab">Pick up</button><button data-a="left">⟲ 15°</button><button data-a="right">15° ⟳</button><button data-a="near">Closer</button><button data-a="far">Further</button><button data-a="store">Store</button><button data-a="shop">Shop</button><button data-a="done">Done</button></div>';
document.body.appendChild(edit14);
const dropCarry = () => {
  if (!carry) return;
  const q = carry;
  carry = null;
  q.g.position.set(q.p.x, q.p.y + .08, q.p.z);
  q.box = null;
  solidify14(q);
  persist();
};
function syncDecoBtn14() {
  const on = !edit14.hidden;
  const label = on ? 'Move items: ON' : 'Move items: OFF';
  if (decoBtn.textContent !== label) decoBtn.textContent = label;
  decoBtn.classList.toggle('on', on);
}
function editAct(a) {
  if (a === 'done') { dropCarry(); edit14.hidden = true; clearHighlight14(); syncDecoBtn14(); return; }
  if (a === 'shop') { dropCarry(); edit14.hidden = true; clearHighlight14(); syncDecoBtn14(); return openHome(); }
  if (!inHouse() || (typeof me15 !== 'undefined' && me15)) { dropCarry(); edit14.hidden = true; clearHighlight14(); syncDecoBtn14(); return; }
  if (a === 'grab') {
    if (carry) { dropCarry(); return SFX.click?.(); }
    const q = pointedItem14(); if (!q || !isMovable14(q)) return banner('', 'Walk up and point directly at an item inside', '#ffb347', 1.6);
    carry = q; if (q.col) { removeCollider(q.col); q.col = null; } q.box = null; carryD = clamp(Math.hypot(q.p.x - P.x, q.p.z - P.z), 1.2, 3.2); Audio_.tone(520, .08, .2); return;
  }
  const q = carry || pointedItem14(); if (!q || !isMovable14(q)) return banner('', 'Walk up and point directly at an item inside', '#ffb347', 1.6);
  if (a === 'left' || a === 'right') { q.p.r += (a === 'left' ? 1 : -1) * Math.PI / 12; q.g.rotation.y = q.p.r; q.box = null; if (!carry) solidify14(q); persist(); }
  if (a === 'near' || a === 'far') { if (!carry) return banner('', 'Pick the item up first', '#ffb347', 1.4); carryD = clamp(carryD + (a === 'near' ? -.25 : .25), 1, 4.5); }
  if (a === 'store') { carry = null; if (q.col) { removeCollider(q.col); q.col = null; } q.box = null; scene.remove(q.g); placedG.splice(placedG.indexOf(q), 1); save.home.placed.splice(save.home.placed.indexOf(q.p), 1); save.home.inv[q.p.id] = (save.home.inv[q.p.id] || 0) + 1; clearHighlight14(); persist(); banner(FURN[q.p.id][0], 'Put in storage', '#3fe0c5', 1.2); }
}
for (const b of edit14.querySelectorAll('button')) b.onclick = e => { e.preventDefault(); editAct(b.dataset.a); };
decoBtn.textContent = 'Move items: OFF';
decoBtn.onclick = () => {
  if (state !== 'play' || (typeof me15 !== 'undefined' && me15)) return;
  if (!inHouse()) return banner('', 'Only items inside the house can be moved', '#ffb347', 1.8);
  edit14.hidden = !edit14.hidden;
  if (edit14.hidden) { dropCarry(); clearHighlight14(); }
  syncDecoBtn14();
  SFX.click?.();
};
$('hturn').onclick = () => { closeHome(); if (inHouse() && !(typeof me15 !== 'undefined' && me15)) { edit14.hidden = false; syncDecoBtn14(); editAct('right'); } };
$('hpick').onclick = () => { closeHome(); if (inHouse() && !(typeof me15 !== 'undefined' && me15)) { edit14.hidden = false; syncDecoBtn14(); editAct('grab'); } };
const _placePiece14 = placePiece;
placePiece = id => { _placePiece14(id); const q = placedG[placedG.length - 1]; if (q && q.p.id === id && inHouse() && isMovable14(q)) { carry = q; if (q.col) { removeCollider(q.col); q.col = null; } q.box = null; carryD = 2; edit14.hidden = false; syncDecoBtn14(); } };
function updateEdit() {
  const busyStation = typeof me15 !== 'undefined' && !!me15;
  const inside = atHome() && state === 'play' && !busyStation;
  decoBtn.hidden = !inside;
  if (!inside) {
    if (!edit14.hidden) { dropCarry(); edit14.hidden = true; }
    syncDecoBtn14();
    clearHighlight14();
    return;
  }
  syncDecoBtn14();
  const moveOn = !edit14.hidden;
  if (!moveOn) {
    if (carry) dropCarry();
    clearHighlight14();
    for (const o of placedG) o.g.visible = o.p.y < 1 || upper.visible;
    return;
  }
  if (carry) {
    const x = clamp(P.x + Math.sin(P.yaw) * carryD, HM.x0 + .65, HM.x1 - .65);
    const z = clamp(P.z + Math.cos(P.yaw) * carryD, HM.z0 + .65, HM.z1 - .65);
    carry.p.x = Math.round(x * 20) / 20; carry.p.z = Math.round(z * 20) / 20; carry.p.y = P.y > 2 ? 4 : 0; carry.g.position.set(carry.p.x, carry.p.y + .2, carry.p.z);
    carry.box = null;
    if (window.__onMovePiece14) window.__onMovePiece14(carry);
  }
  const q = carry || pointedItem14();
  applyHighlight14(q, !!carry, performance.now());
  const t = q ? FURN[q.p.id][0] : 'Point at an item inside';
  const h = edit14.firstChild; if (h.textContent !== t) h.textContent = t;
  const g = edit14.querySelector('[data-a="grab"]'), gt = carry ? 'Put down' : 'Pick up';
  if (g.textContent !== gt) g.textContent = gt;
  for (const o of placedG) o.g.visible = o.p.y < 1 || upper.visible;
}

/* ---------- Biscuit, who lives in the doghouse ---------- */
const dog14 = (() => {
  const g = new T.Group(), fur = mat(0xc28a48, { roughness: .9 }), dk = mat(0x6b4424, { roughness: .9 }), body = new T.Group(); g.add(body);
  FB(body, .42, .4, .95, fur, 0, .38); FB(body, .46, .44, .36, fur, 0, .38, .3); FB(body, .2, .06, .06, cm(0xc22a2a), 0, .76, .47);
  const head = new T.Group(); head.position.set(0, .86, .55); body.add(head);
  FB(head, .34, .32, .34, fur, 0, -.12); FB(head, .18, .16, .22, fur, 0, -.1, .25); FB(head, .08, .07, .05, 0x14151a, 0, -.02, .38);
  for (const e of [-.19, .19]) { FB(head, .07, .28, .16, dk, e, -.1, -.02); FB(head, .05, .05, .03, 0x14151a, e * .55, .05, .18); }
  const tail = new T.Group(); tail.position.set(0, .72, -.46); body.add(tail); FB(tail, .09, .42, .09, fur, 0, 0, 0); tail.rotation.x = -.7;
  const legs = [[-.15, .32], [.15, .32], [-.15, -.34], [.15, -.34]].map(([x, z]) => { const p = new T.Group(); p.position.set(x, .42, z); g.add(p); box(.13, .42, .13, fur, 0, -.21, 0, p); box(.15, .08, .2, dk, 0, -.4, .03, p); return p; });
  scene.add(g);
  return { g, body, head, tail, legs, x: KENNEL.x, z: KENNEL.z - .2, y: 0, yaw: Math.PI, mode: 'sleep', t: 12, k: 0, phase: 0, barkT: 0, owner: false };
})();
const LOOP14 = [[HM.cx - 3, HM.z0 - 5], [HM.x0 - 3, HM.z0 - 4], [HM.x0 - 3.2, HM.cz + 9], [HM.x0 - 4, HM.z1 + 6], [HM.cx, HM.z1 + 6], [HM.g1 + 3, HM.z1 + 6], [HM.g1 + 3, HM.z0 - 5]];
const bark14 = () => { if (Math.hypot(dog14.x - P.x, dog14.z - P.z) > 40) return; for (const d of [0, .22]) { Audio_.tone(430, .09, .2, 'sawtooth', Audio_.ctx ? Audio_.ctx.currentTime + d : 0); Audio_.noise(.06, .12, 900); } };
const inHouseAt = o => o.x > HM.x0 && o.x < HM.x1 && o.z > HM.z0 && o.z < HM.z1;
/* go round the house, never through it */
const HOUSE14 = { x0: HM.x0 - .6, x1: HM.g1 + .6, z0: HM.z0 - .6, z1: HM.z1 + .6 };
const crosses14 = (ax, az, bx, bz) => { for (let k = 1; k < 24; k++) if (inRect(lerp(ax, bx, k / 24), lerp(az, bz, k / 24), HOUSE14)) return true; return false; };
function around14(d, tx, tz) {
  if (!crosses14(d.x, d.z, tx, tz)) return [tx, tz];
  let best = null, bd = 1e9; for (const [x, z] of LOOP14) { const a = Math.hypot(x - d.x, z - d.z); if (a < .8 || crosses14(d.x, d.z, x, z)) continue; const s = a + Math.hypot(tx - x, tz - z) + (crosses14(x, z, tx, tz) ? 14 : 0); if (s < bd) { bd = s; best = [x, z]; } }
  return best || [tx, tz];
}
function updateDog(dt) {
  const d = dog14, far = Math.hypot(P.x - HM.cx, P.z - HM.cz) > 45, owner = !INNER.on && (P.car ? onLot(P.car) : onLot(P));
  d.g.visible = Math.hypot(P.x - d.x, P.z - d.z) < 90;
  /* Always keep the door open while Biscuit is anywhere near the doorway threshold so it never slams shut on him */
  const inDoorZone = Math.abs(d.x - HM.cx) < 2.4 && Math.abs(d.z - HM.z0) < 3.8;
  doorPet = inDoorZone;
  if (owner !== d.owner) { d.owner = owner; if (owner) bark14(); else { d.mode = 'run'; d.t = 14; } }
  let tx = d.x, tz = d.z, speed = 0, direct = inDoorZone;
  const doorOut = [HM.cx, HM.z0 - 2.6], doorIn = [HM.cx, HM.z0 + 2.6];
  if (owner) {
    const pIn = !P.car && inHouseAt(P), dIn = inHouseAt(d), who = P.car || P;
    if (d.passDoor) {
      /* Finish crossing all the way through the doorway before reacting to flips in pIn/dIn */
      const target = d.passDoor === 'in' ? doorIn : doorOut;
      tx = target[0]; tz = target[1]; speed = 5.4; direct = true; doorPet = true;
      if (Math.hypot(target[0] - d.x, target[1] - d.z) < .55) d.passDoor = null;
    } else if (pIn !== dIn) {
      const stage = pIn ? doorOut : doorIn;
      const aligned = Math.abs(d.x - HM.cx) < 1.3 && Math.abs(d.z - HM.z0) < 3.4;
      if (aligned) {
        d.passDoor = pIn ? 'in' : 'out';
        const target = pIn ? doorIn : doorOut;
        tx = target[0]; tz = target[1]; speed = 5.4; direct = true; doorPet = true;
      } else {
        [tx, tz] = dIn ? stage : around14(d, stage[0], stage[1]); speed = 5.2; direct = dIn || inDoorZone;
        if (Math.hypot(stage[0] - d.x, stage[1] - d.z) < 1.6) doorPet = true;
      }
    } else {
      const gap = Math.hypot(who.x - d.x, who.z - d.z);
      if (gap > (P.car ? 5 : 2.2)) { [tx, tz] = dIn ? [who.x, who.z] : around14(d, who.x, who.z); speed = Math.min(6.5, 1 + gap); direct = !dIn || inDoorZone; }
    }
    d.mode = 'follow';
  } else {
    if (d.mode === 'follow') { d.mode = 'run'; d.t = 14; }
    d.t -= dt;
    if (d.passDoor === 'out') {
      tx = doorOut[0]; tz = doorOut[1]; speed = 4.6; direct = true; doorPet = true;
      if (d.z < HM.z0 - 2.1) d.passDoor = null;
    } else if (inHouseAt(d)) {
      const aligned = Math.abs(d.x - HM.cx) < 1.3 && Math.abs(d.z - HM.z0) < 3.4;
      if (aligned) { d.passDoor = 'out'; tx = doorOut[0]; tz = doorOut[1]; } else { tx = doorIn[0]; tz = doorIn[1]; }
      speed = 4.6; direct = true; doorPet = true;
    } else if (d.mode === 'run') {
      d.passDoor = null;
      const w = LOOP14[d.k % LOOP14.length]; [tx, tz] = around14(d, w[0], w[1]); speed = 5.5; if (Math.hypot(w[0] - d.x, w[1] - d.z) < 1) d.k++;
      if (d.t <= 0) d.mode = 'back';
    } else if (d.mode === 'back') {
      const front = d.z > KENNEL.z - 2.2 && Math.abs(d.x - KENNEL.x) > .3;
      [tx, tz] = front ? around14(d, KENNEL.x, KENNEL.z - 2.4) : [KENNEL.x, KENNEL.z - .1]; speed = 4; if (Math.hypot(KENNEL.x - d.x, KENNEL.z - d.z) < .5) { d.mode = 'sleep'; d.t = rand(14, 30); }
    } else if (d.t <= 0) { d.mode = 'run'; d.t = rand(12, 24); d.k = 3; if (Math.random() < .5) bark14(); }
  }
  /* birds that land in the yard get chased: Biscuit runs at them and they fly off */
  const pInNow = !P.car && inHouseAt(P);
  if (typeof birds15 !== 'undefined' && !inHouseAt(d) && !d.passDoor && !(owner && pInNow) && !far) {
    let prey = d.prey && d.prey.mode === 'ground' && onLot(d.prey) ? d.prey : null;
    if (!prey && (d.preyLook = (d.preyLook || 0) - dt) <= 0) {
      d.preyLook = .4; let bd = 20;
      for (const q of birds15) if (q.mode === 'ground' && q.x < 1e6 && onLot(q) && !inHouseAt(q)) { const g = Math.hypot(q.x - d.x, q.z - d.z); if (g < bd) { bd = g; prey = q; } }
    }
    d.prey = prey;
    if (prey) {
      [tx, tz] = around14(d, prey.x, prey.z); speed = 7.2; direct = false;
      if (d.mode === 'sleep') { d.mode = 'run'; d.t = 8; }
      d.chaseT = (d.chaseT || 0) + dt;
      /* close enough, or held up by something in the way: the bird sees him coming and takes off */
      const pg = Math.hypot(prey.x - d.x, prey.z - d.z);
      if (pg < 1.6 || ((d.stuckT || 0) > .4 && pg < 8) || d.chaseT > 6) {
        d.chaseT = 0;
        const a = Math.atan2(prey.x - d.x, prey.z - d.z) + rand(-.5, .5);
        prey.mode = 'fly'; prey.t = 4; prey.yaw = a; prey.vx = Math.sin(a) * rand(5, 8); prey.vz = Math.cos(a) * rand(5, 8);
        d.prey = null; d.chased = (d.chased || 0) + 1; if (Math.random() < .7) bark14();
      }
    }
  } else d.prey = null;
  const dx = tx - d.x, dz = tz - d.z, gap = Math.hypot(dx, dz);
  if (speed && gap > .15) {
    const ox = d.x, oz = d.z;
    const s = Math.min(gap, speed * dt); d.yaw += angDiff(Math.atan2(dx, dz), d.yaw) * Math.min(1, dt * 10); d.x += dx / gap * s; d.z += dz / gap * s; d.phase += s * 5;
    if (!direct && !inDoorZone) collide(d, .28);
    /* Unstuck watchdog: if Biscuit barely moves near the door, slide cleanly through */
    if (Math.hypot(d.x - ox, d.z - oz) < s * .25) {
      d.stuckT = (d.stuckT || 0) + dt;
      if (d.stuckT > .9) {
        d.stuckT = 0;
        if (inDoorZone || d.passDoor) {
          d.x = HM.cx;
          d.z = d.passDoor === 'in' ? HM.z0 + 2.6 : HM.z0 - 2.6;
          d.passDoor = null;
        } else if (d.mode === 'run') d.k++;
      }
    } else d.stuckT = 0;
  } else { speed = 0; d.stuckT = 0; }
  d.y = lerp(d.y, owner && inHouseAt(d) && inHouseAt(P) && P.y > 2 ? 4 : 0, Math.min(1, dt * 3));
  if (!far && (d.barkT -= dt) <= 0) { d.barkT = rand(14, 40); if (d.mode !== 'sleep') bark14(); }
  const lying = d.mode === 'sleep' && !speed, sitting = !speed && !lying;
  d.g.position.set(d.x, d.y + (lying ? -.22 : 0), d.z); d.g.rotation.y = lying ? Math.PI : d.yaw;
  d.legs.forEach((l, i) => l.rotation.x = speed ? Math.sin(d.phase + (i === 0 || i === 3 ? 0 : Math.PI)) * .7 : lying ? -1.45 : sitting && i > 1 ? -1.3 : 0);
  d.body.rotation.x = sitting ? -.22 : 0; d.body.position.y = sitting ? -.04 : 0;
  d.tail.rotation.z = lying ? 0 : Math.sin(performance.now() / (speed ? 120 : 90)) * (owner ? .6 : .25);
  d.head.rotation.x = lying ? .45 : 0;
}

/* ---------- the stadium is fenced; fans walk through the gates, cars do not ---------- */
{ const rail = mat(0x2a3140, { metalness: .7, roughness: .35 }), red14 = cm(0xd6453d), GW = 7, posts = [];
  const run = (ax, az, bx, bz) => {
    const len = Math.hypot(bx - ax, bz - az), ry = Math.atan2(-(bz - az), bx - ax);
    for (const y of [.5, 1.3, 2]) sb(len, .08, .08, rail, (ax + bx) / 2, y, (az + bz) / 2, ry);
    for (let u = 0; u <= len; u += 1.1) posts.push([lerp(ax, bx, u / len), 1.05, lerp(az, bz, u / len)]);
    addCollider(Math.min(ax, bx) - .15, Math.max(ax, bx) + .15, Math.min(az, bz) - .15, Math.max(az, bz) + .15, 2.2);
  };
  run(ST14.x0, ST14.z0, ST14.x1, ST14.z0); run(ST14.x0, ST14.z1, ST14.x1, ST14.z1);
  for (const [x, out] of [[ST14.x0, -1], [ST14.x1, 1]]) {
    run(x, ST14.z0, x, -GW); run(x, GW, x, ST14.z1);
    for (let z = -GW + 1.4; z < GW - .7; z += 1.55) { solidBox(.34, 1.1, .34, steel14, x, z); sb(.38, .16, .38, red14, x, .95, z); }
    for (const e of [-GW, GW]) solidBox(1.1, 5.2, 1.1, cm(0x23262e), x, e);
    sb(.8, .9, GW * 2 + 1.1, cm(0x23262e), x, 5.4, 0);
    for (const e of [-1, 1]) for (let k = 0; k < 8; k++) sb(.14, .14, .72, k % 2 ? white14 : red14, x + out * .75, 1.15, e * (GW - .9 - k * .72));
    sign('GATE · NO VEHICLES', '#ff5d8f', x + out * .45, 5.45, 0, out * Math.PI / 2, 9);
  }
  instanced(new T.BoxGeometry(.09, 2.1, .09), rail, posts.map(p => [...p, 0, 1, 1, 1]), false);
  fold(still14, 160);
}
function keepOut14(c) {
  if (c.def.air || !inRect(c.x, c.z, ST14)) return;
  const e = [c.x - ST14.x0, ST14.x1 - c.x, c.z - ST14.z0, ST14.z1 - c.z], i = e.indexOf(Math.min(...e)), m = c.def.l / 2 + .4;
  if (i === 0) c.x = ST14.x0 - m; else if (i === 1) c.x = ST14.x1 + m; else if (i === 2) c.z = ST14.z0 - m; else c.z = ST14.z1 + m;
  c.vx *= -.2; c.vz *= -.2; c.mesh.position.set(c.x, c.mesh.position.y, c.z);
  if (c === P.car) banner('', 'No vehicles in the stadium', '#ff5d8f', 1.8);
}

/* ---------- body shops: drive in, the shutter drops, out comes a new car ---------- */
const bays = []; let job14 = null;
const spot14 = (x, z, r) => !onRoad(x, z) && freeSpot(x, z, r);
/* never inside anything with a roof, or a venue */
const indoor14 = (x0, x1, z0, z1) => roofRects.some(r => x0 < r[1] && x1 > r[0] && z0 < r[3] && z1 > r[2]) || venues.some(v => x0 < v.x1 + 1 && x1 > v.x0 - 1 && z0 < v.z1 + 1 && z1 > v.z0 - 1);
function freeRect(x0, x1, z0, z1, step = 1.4) { if (indoor14(x0, x1, z0, z1)) return false; for (let x = x0; x <= x1 + .01; x += step) for (let z = z0; z <= z1 + .01; z += step) if (!spot14(Math.min(x, x1), Math.min(z, z1), .9) || inRect(x, z, ST14) || inRect(x, z, L14)) return false; return !doors.some(d => d.x > x0 - 1.5 && d.x < x1 + 1.5 && d.z > z0 - 1.5 && d.z < z1 + 1.5); }
const shutterM = mat(0xaeb4be, { metalness: .8, roughness: .35 });
function shutter14(x, z, w, along) { const g = new T.Group(); g.position.set(x, 5.2, z); g.rotation.y = along; box(w, 3.4, .14, shutterM, 0, 0, 0, g); for (let k = 0; k < 6; k++) box(w - .1, .06, .2, metal14, 0, -1.4 + k * .55, 0, g); g.visible = false; scene.add(g); return g; }
function buildBay(px, pz, name) {
  for (let r = 0; r <= 34; r += 2.5) for (let a = 0; a < 16; a++) {
    const x = px + Math.cos(a / 16 * 6.283) * r, z = pz + Math.sin(a / 16 * 6.283) * r;
    for (const [fx, fz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const hw = fx ? 4.6 : 3.2, hd = fx ? 3.2 : 4.6;
      if (!freeRect(x - hw, x + hw, z - hd, z + hd) || !freeRect(Math.min(x + fx * 5, x + fx * 11) - (fz ? 2 : 0), Math.max(x + fx * 5, x + fx * 11) + (fz ? 2 : 0), Math.min(z + fz * 5, z + fz * 11) - (fx ? 2 : 0), Math.max(z + fz * 5, z + fz * 11) + (fx ? 2 : 0), 2)) continue;
      const wall = brickW(0x8a4a3a), yaw = Math.atan2(-fx, -fz), tx = fz, tz = -fx;
      const piece = (side, out, w, d, h, m, y = 0) => solidBox(fx ? d : w, h, fx ? w : d, m, x + tx * side + fx * out, z + tz * side + fz * out, y);
      piece(0, -4.3, 6.4, .3, 4, wall); for (const e of [-3.05, 3.05]) piece(e, 0, .3, 8.6, 4, wall);
      sb(fx ? 9 : 6.8, .3, fx ? 6.8 : 9, cm(0x2b3038), x, 4.15, z); plane14(fx ? 8.6 : 5.8, fx ? 5.8 : 8.6, cm(0x4a4e58), x, .066, z);
      sb(fx ? .3 : 6.8, .9, fx ? 6.8 : .3, cm(0x23262e), x + fx * 4.4, 3.75, z + fz * 4.4);
      sign(name, '#ffb347', x + fx * 4.62, 4.75, z + fz * 4.62, Math.atan2(fx, fz), 6);
      bays.push({ name, cx: x - fx * .6, cz: z - fz * .6, yaw, fx, fz, dx: x + fx * 4.4, dz: z + fz * 4.4, zone: { x0: x - (fx ? 3.2 : 2.6), x1: x + (fx ? 3.2 : 2.6), z0: z - (fx ? 2.6 : 3.2), z1: z + (fx ? 2.6 : 3.2) }, door: shutter14(x + fx * 4.3, z + fz * 4.3, 5.8, Math.atan2(fx, fz)), closed: 1.7, open: 5.6 });
      return true;
    }
  }
  return false;
}
unit('bakery', blockC(3) - 17.5, blockC(4) + 23, -1, 22); unit('grocery', blockC(3) + 16.5, blockC(4) + 23, -1, 22);
buildBay(blockC(3), blockC(4) + 15, "JUNO'S BODY SHOP");
buildBay(PLACES.paint.x, PLACES.paint.z - 17, 'COASTLINE RESPRAY BAY');
for (const u of units.filter(u => u.kind === 'garage')) bays.push({ name: u.name, cx: u.cx, cz: u.f + u.s * 5, yaw: u.s > 0 ? 0 : Math.PI, fx: 0, fz: -u.s, dx: u.cx, dz: u.f, zone: { x0: u.cx - 8, x1: u.cx + 8, z0: Math.min(u.f + u.s * 1.5, u.f + u.s * 10), z1: Math.max(u.f + u.s * 1.5, u.f + u.s * 10) }, door: shutter14(u.cx, u.f, 18, 0), closed: 1.7, open: 5.6 });
bays.push({ name: 'Home garage', cx: HM.x1 + 6, cz: HM.z0 + 5, yaw: 0, fx: 0, fz: -1, dx: HM.x1 + 6, dz: HM.z0, zone: { x0: HM.x1 + 1, x1: HM.g1 - 1, z0: HM.z0 + 1.8, z1: HM.z0 + 11 }, door: null, closed: 1.65, open: 5.2 });
fold(still14, 160);
const RESPRAY = [0xd6453d, 0x2e7dd1, 0xf2c14e, 0x2fa37b, 0xeeeae0, 0x17181d, 0x8e5bd0, 0xf2792e, 0x0f8f8a, 0x8a1c3c, 0xc4ccd4, 0xff5d8f, 0x3b5bdb, 0x7a8a2a];
let bayUsed = null;
const smooth14 = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
function freshCar(c) {
  const old = c.body.color.getHex();
  repair(c); c.hp = c.def.hp; c.dead = 0; c.smoke = 0;
  c.body.color.setHex(pick(RESPRAY.filter(h => Math.abs((h >> 16) - (old >> 16)) + Math.abs((h & 255) - (old & 255)) > 70)));
  setWanted(0); clearCops();
}
function updateBays(dt) {
  if (!job14) {
    const c = P.car;
    if (!c || c.def.air || c.def.boat || state !== 'play') { if (!c) bayUsed = null; return; }
    const b = bays.find(b => inRect(c.x, c.z, b.zone));
    if (!b) { if (bayUsed && Math.hypot(c.x - bayUsed.cx, c.z - bayUsed.cz) > 7) bayUsed = null; return; }
    if (b === bayUsed) return;
    job14 = { b, c, t: 0, x: c.x, z: c.z, yaw: c.yaw, done: false, sfx: 0 }; bayUsed = b; c.vx = c.vz = 0; banner(b.name, 'Repair and respray', '#ffb347', 3.6); return;
  }
  const j = job14, { b, c } = j; j.t += dt;
  if (P.car !== c) { if (b.door) b.door.visible = false; job14 = null; return; }
  const k = smooth14(j.t / 1.2);
  if (!j.done) { c.x = lerp(j.x, b.cx, k); c.z = lerp(j.z, b.cz, k); c.yaw = j.yaw + angDiff(b.yaw, j.yaw) * k; }
  c.vx = c.vz = 0; P.x = c.x; P.z = c.z; P.yaw = c.yaw; c.mesh.position.set(c.x, 0, c.z); c.mesh.rotation.set(0, c.yaw, 0);
  const shut = smooth14((j.t - 1.2) / .7) * (1 - smooth14((j.t - 2.7) / .8)), y = lerp(b.open, b.closed, shut);
  if (b.door) { b.door.visible = shut > .02; b.door.position.y = y; } else { gdoor.position.y = y; gdoor.visible = true; }
  if (j.t > 1.3 && j.t < 2.6 && (j.sfx -= dt) <= 0) { j.sfx = .22; Audio_.noise(.2, .22, 3800); Audio_.tone(rand(120, 220), .08, .12, 'square'); }
  if (!j.done && j.t >= 2) { j.done = true; freshCar(c); c.yaw = b.yaw + (b.name === 'Home garage' || b.fx || b.fz ? Math.PI : 0); c.mesh.rotation.y = c.yaw; }
  if (j.t >= 4) { if (b.door) b.door.visible = false; job14 = null; Audio_.tone(880, .12, .2); banner('Good as new', 'Fixed, resprayed, and the police have lost you', '#3fe0c5', 2.5); }
}
const _driveCar14 = driveCar;
driveCar = (c, ...a) => { if (job14 && job14.c === c) return; _driveCar14(c, ...a); keepOut14(c); };
const _exitCar14 = exitCar;
exitCar = f => { if (job14 && !f) return; _exitCar14(f); };
const _updateCamera14 = updateCamera;
updateCamera = dt => {
  _updateCamera14(dt);
  if (!job14) return;
  const b = job14.b, k = smooth14(job14.t / .6), side = 4.5, far = b.name === 'Home garage' ? 11 : 12;
  camera.position.lerp(new T.Vector3(b.dx + b.fx * far + b.fz * side, 4.2, b.dz + b.fz * far - b.fx * side), k); camera.lookAt(b.dx - b.fx * 2, 1.3, b.dz - b.fz * 2);
};

/* ---------- painted car parks, with drivers coming and going ---------- */
const lots = [], lotSlots = [];
{ const asph = roadify(mat(0x3b3f49, { roughness: .9 })), W = 24, D = 16;
  const anchors = [...venues.map(v => ({ x: v.x, z: v.z, hx: (v.x1 - v.x0) / 2, hz: (v.z1 - v.z0) / 2 })), ...units.filter(u => ['hospital', 'cinema', 'casino', 'tower', 'gym', 'club', 'motors'].includes(u.kind)).map(u => ({ x: u.cx, z: u.z ?? u.f, hx: (u.W || 30) / 2, hz: (u.D || 20) / 2 })), ...halls.filter((h, i) => i % 5 === 0).map(h => ({ x: h.cx, z: h.z ?? h.f, hx: h.W / 2, hz: h.D / 2 }))];
  { const r = { x0: blockC(3) - 12, x1: blockC(3) + 12, z0: blockC(4) - 23, z1: blockC(4) - 7 }; lots.push(Object.assign(r, { x: blockC(3), z: blockC(4) - 15, w: 24, slots: [], t: 4, move: null })); }
  for (const a of anchors) {
    if (lots.length >= 14) break;
    let done = false;
    for (let ring = 6; ring <= 46 && !done; ring += 4) for (let k = 0; k < 16 && !done; k++) {
      const ang = k / 16 * 6.283, x = a.x + Math.cos(ang) * (a.hx + ring + W / 2 * .4), z = a.z + Math.sin(ang) * (a.hz + ring), w = k % 2 ? W : 18;
      const r = { x0: x - w / 2, x1: x + w / 2, z0: z - D / 2, z1: z + D / 2 };
      if (Math.abs(z) > EDGE - 10 || lots.some(o => r.x0 < o.x1 + 3 && r.x1 > o.x0 - 3 && r.z0 < o.z1 + 3 && r.z1 > o.z0 - 3) || !freeRect(r.x0, r.x1, r.z0, r.z1)) continue;
      lots.push(Object.assign(r, { x, z, w, slots: [], t: rand(2, 8), move: null })); done = true;
    }
  }
  const colours = [0xd6453d, 0x2e7dd1, 0xf2c14e, 0xf4f6f8, 0x17181d, 0x3fa06a, 0x8e5bd0, 0xc4ccd4, 0xc2622a];
  for (const l of lots) {
    plane14(l.w, D, asph, l.x, .062, l.z);
    const n = Math.floor((l.w - 1.6) / 2.8), x0 = l.x - n * 2.8 / 2;
    for (const side of [-1, 1]) for (let i = 0; i <= n; i++) {
      plane14(.12, 5, white14, x0 + i * 2.8, .072, l.z + side * 5.3);
      if (i < n) { const s = { lot: l, x: x0 + i * 2.8 + 1.4, z: l.z + side * 5.2, yaw: side > 0 ? 0 : Math.PI, side, color: pick(colours), full: Math.random() < .62, col: null, i: lotSlots.length }; l.slots.push(s); lotSlots.push(s); }
    }
    for (const e of [-1, 1]) plane14(l.w, .12, cm(0xe8c24a), l.x, .072, l.z + e * 7.9);
    sb(.12, 2.6, .12, metal14, l.x0 + .3, 1.3, l.z0 + .3); sign('P  PARKING', '#3fa7d6', l.x0 + .3, 3, l.z0 + .3, 0, 2.6);
  }
}
fold(still14, 160);
/* parked cars are drawn by the fleet in engine15, from the same models you can drive */
function lotPut(i, x, z, yaw, show = true) { const s = lotSlots[i]; s.shown = show; if (show) { s.px = x; s.pz = z; s.pyaw = yaw; } }
const LOT_TYPES = ['sedan', 'hatch', 'sport', 'coupe', 'suv'];
function fillSlot(s, on) {
  s.full = on; lotPut(s.i, s.x, s.z, s.yaw, on);
  if (s.col) { removeCollider(s.col); s.col = null; }
  if (on) { addCollider(s.x - .98, s.x + .98, s.z - 2.2, s.z + 2.2, 1.4); s.col = colliders[colliders.length - 1]; }
}
for (const s of lotSlots) fillSlot(s, s.full);
/* a path from the lot entrance, along the aisle and into the bay */
const slotPath = s => { const l = s.lot; return [[l.x0 - 7, l.z], [s.x - 2.6, l.z], [s.x, l.z + s.side * 2.2], [s.x, s.z]]; };
function updateLots(dt) {
  if (INNER.on || (VIEW_TIER.air && VIEW_TIER.alt > 18)) return;
  const who = P.car || P, lr = VIEW_TIER.midR;
  for (const l of lots) {
    const near = Math.abs(l.x - who.x) < lr && Math.abs(l.z - who.z) < lr;
    for (const s of l.slots) if (s.full && !s.busy && Math.abs(s.x - who.x) < 6.5 && Math.abs(s.z - who.z) < 6.5) {
      fillSlot(s, false); const c = makeCar(LOT_TYPES[s.i % 5], s.x, s.z, s.yaw, s.color); c.keep = true; c.driver = null; s.real = c;
    }
    if (!near) continue;
    const m = l.move;
    if (!m) {
      if ((l.t -= dt) > 0) continue;
      l.t = rand(5, 14);
      const taken = s => cars.some(c => Math.abs(c.x - s.x) < 2 && Math.abs(c.z - s.z) < 3.5);
      const full = l.slots.filter(s => s.full), empty = l.slots.filter(s => !s.full && !taken(s));
      const arrive = empty.length && (full.length < l.slots.length * .45 || Math.random() < .5), s = arrive ? pick(empty) : full.length ? pick(full) : null;
      if (!s) continue;
      const path = arrive ? slotPath(s) : slotPath(s).reverse(); s.busy = true;
      if (!arrive) fillSlot(s, false);
      s.color = pick([0xd6453d, 0x2e7dd1, 0xf2c14e, 0xf4f6f8, 0x17181d, 0x3fa06a, 0x8e5bd0]);
      l.move = { s, path, leg: 1, x: path[0][0], z: path[0][1], yaw: Math.atan2(path[1][0] - path[0][0], path[1][1] - path[0][1]), arrive, back: !arrive };
      continue;
    }
    const g = m.path[m.leg], dx = g[0] - m.x, dz = g[1] - m.z, d = Math.hypot(dx, dz);
    if (!P.car && Math.hypot(P.x - m.x, P.z - m.z) < 2.8) continue;
    const reversing = m.back && m.leg === 1, v = (m.leg === 1 && m.arrive ? 5 : 2.6) * dt;
    if (d > .001) { const want = Math.atan2(dx, dz) + (reversing ? Math.PI : 0); m.yaw += angDiff(want, m.yaw) * Math.min(1, dt * 6); }
    if (d <= v) {
      m.x = g[0]; m.z = g[1];
      if (++m.leg >= m.path.length) { if (m.arrive) fillSlot(m.s, true); else lotPut(m.s.i, 0, 0, 0, false); m.s.busy = false; l.move = null; continue; }
    } else { m.x += dx / d * v; m.z += dz / d * v; }
    lotPut(m.s.i, m.x, m.z, m.yaw);
  }
}

/* ---------- citizens walk real routes: out of a door, into shops, into another door ---------- */
const NAV = (() => {
  const x0 = -Math.ceil(XW) - 10, z0 = -EDGE - 70, W = -x0 * 2, H = EDGE * 2 + 230, N_ = W * H;
  const cell14 = new Uint8Array(N_), g = new Float32Array(N_), from = new Int32Array(N_), seen = new Int32Array(N_), shut = new Int32Array(N_);
  let gen = 0;
  const kind = i => {
    let v = cell14[i]; if (v) return v;
    const x = x0 + i % W + .5, z = z0 + (i / W | 0) + .5;
    v = inRect(x, z, L14) || inRect(x, z, ST14) || inRect(x, z, POOL) || !freeSpot(x, z, .4) ? 3 : onRoad(x, z) ? 2 : 1;
    return cell14[i] = v;
  };
  const at = (x, z) => clamp(Math.floor(z - z0), 0, H - 1) * W + clamp(Math.floor(x - x0), 0, W - 1);
  const clear = (ax, az, bx, bz, road) => { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .45); for (let k = 0; k <= n; k++) { const v = kind(at(lerp(ax, bx, n ? k / n : 0), lerp(az, bz, n ? k / n : 0))); if (v === 3 || (v === 2 && !road)) return false; } return true; };
  const STEP = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [-1, 1, 1.414], [1, -1, 1.414], [-1, -1, 1.414]];
  function path(ax, az, bx, bz, max = 9000) {
    if (clear(ax, az, bx, bz, false)) return [[ax, az], [bx, bz]];
    const s = at(ax, az), t = at(bx, bz), tx = t % W, tz = t / W | 0; gen++;
    const heap = [], key = [];
    const push = (i, f) => { let k = heap.length; heap.push(i); key.push(f); while (k) { const p = (k - 1) >> 1; if (key[p] <= f) break; heap[k] = heap[p]; key[k] = key[p]; k = p; } heap[k] = i; key[k] = f; };
    const pop = () => { const top = heap[0], i = heap.pop(), f = key.pop(), n = heap.length; if (n) { let k = 0; for (;;) { let c = k * 2 + 1; if (c >= n) break; if (c + 1 < n && key[c + 1] < key[c]) c++; if (key[c] >= f) break; heap[k] = heap[c]; key[k] = key[c]; k = c; } heap[k] = i; key[k] = f; } return top; };
    seen[s] = gen; g[s] = 0; from[s] = -1; push(s, 0);
    let found = false, count = 0;
    while (heap.length && count++ < max) {
      const i = pop(); if (i === t) { found = true; break; } if (shut[i] === gen) continue; shut[i] = gen;
      const ix = i % W, iz = i / W | 0;
      for (const [dx, dz, c] of STEP) {
        const nx = ix + dx, nz = iz + dz; if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
        const j = nz * W + nx, v = j === t ? 1 : kind(j); if (v === 3) continue;
        if (dx && dz && (kind(iz * W + nx) === 3 || kind(nz * W + ix) === 3)) continue;
        const cost = g[i] + c * (v === 2 ? 2.6 : 1);
        if (seen[j] === gen && g[j] <= cost) continue;
        seen[j] = gen; g[j] = cost; from[j] = i; const ex = Math.abs(nx - tx), ez = Math.abs(nz - tz);
        push(j, cost + (Math.max(ex, ez) + .414 * Math.min(ex, ez)) * 1.06);
      }
    }
    if (!found) return null;
    const raw = []; for (let i = t; i >= 0; i = from[i]) raw.push([x0 + i % W + .5, z0 + (i / W | 0) + .5, kind(i) === 2]);
    raw.reverse(); raw[0] = [ax, az, raw[0][2]]; raw[raw.length - 1] = [bx, bz, raw[raw.length - 1][2]];
    const out = [[ax, az]]; let a = 0;
    while (a < raw.length - 1) {
      let b = a + 1, road = raw[b][2];
      for (let k = a + 2; k < raw.length && k < a + 28; k++) { road ||= raw[k][2]; if (clear(raw[a][0], raw[a][1], raw[k][0], raw[k][1], road)) b = k; }
      out.push([raw[b][0], raw[b][1]]); a = b;
    }
    return out;
  }
  return { path, clear, kind, at };
})();
const nodes14 = [];
for (let di = 0; di < doors.length; di++) {
  const d = doors[di];
  if (d.house && di % 5 !== 0) continue; /* keep most private residential yards quiet */
  if (freeSpot(d.x, d.z, .4) && !onLot(d)) nodes14.push({ x: d.x, z: d.z, in: [d.ex + d.fx * .45, d.ez + d.fz * .45], biz: !d.house, shop: false, near: [], pool: [] });
}
for (const u of units) {
  if (!KIND[u.kind] || u.kind === 'station' || u.kind === 'home') continue;
  for (const [ux, v] of [[-3, 3], [3, 4], [0, 2.5]]) { const x = u.cx + ux, z = u.f + u.s * v; if (freeSpot(x, z, .45)) { nodes14.push({ x, z, biz: true, shop: true, near: [], pool: [] }); break; } }
}
const edges14 = new Map(), todo14 = [];
{ const seen = new Set();
  nodes14.forEach((a, i) => {
    const near = []; nodes14.forEach((b, j) => { if (i !== j) { const d = Math.hypot(a.x - b.x, a.z - b.z); if (d > 6 && d < 100) near.push([d, j]); } }); near.sort((p, q) => p[0] - q[0]);
    const take = near.slice(0, 4); const s = near.find(([, j]) => nodes14[j].shop); if (s && !take.includes(s)) take.push(s);
    for (const [, j] of take) { const k = Math.min(i, j) + ':' + Math.max(i, j); if (!seen.has(k)) { seen.add(k); todo14.push([Math.min(i, j), Math.max(i, j)]); } }
  });
}
const sortTodo = () => todo14.sort((p, q) => Math.hypot(nodes14[q[0]].x - P.x, nodes14[q[0]].z - P.z) - Math.hypot(nodes14[p[0]].x - P.x, nodes14[p[0]].z - P.z));
function buildEdges(ms) {
  const end = performance.now() + ms;
  while (todo14.length && performance.now() < end) {
    const [i, j] = todo14.pop(), a = nodes14[i], b = nodes14[j], p = NAV.path(a.x, a.z, b.x, b.z, 7000);
    if (!p) continue;
    edges14.set(i + '>' + j, p); edges14.set(j + '>' + i, p.slice().reverse()); a.near.push(j); b.near.push(i);
  }
}
/* the generator: random start, a stop or two, and a door to finish at */
function itinerary(start) {
  const seq = [start], waits = [0], stops = 1 + (Math.random() * 3 | 0);
  let cur = start;
  for (let k = 0; k <= stops; k++) {
    let cand = nodes14[cur].near.filter(j => !seq.includes(j)); if (!cand.length) cand = nodes14[cur].near.filter(j => j !== cur);
    if (!cand.length) break;
    const biz = cand.filter(j => nodes14[j].biz); cur = biz.length && Math.random() < .75 && k < stops ? pick(biz) : pick(cand);
    seq.push(cur); waits.push(rand(6, 22));
  }
  for (let k = 0; k < 3 && nodes14[cur].shop; k++) { const d = nodes14[cur].near.filter(j => !nodes14[j].shop); if (!d.length) break; cur = pick(d); seq.push(cur); waits.push(rand(6, 22)); }
  return seq.length > 1 && !nodes14[cur].shop ? { seq, waits } : null;
}
let fillAt = 0, ready14 = [], readyT = 0;
function preload14(n) { for (let k = 0; k < n && nodes14.length; k++) { const i = fillAt++ % nodes14.length, node = nodes14[i]; if (node.shop || !node.near.length || node.pool.length >= 3) continue; const it = itinerary(i); if (it) node.pool.push(it); } }
sortTodo(); buildEdges(900); preload14(nodes14.length * 2);
daemon('routes', .05, () => { if (VIEW_TIER.pauseAStar) return; buildEdges(3.5); preload14(6); });
const CITY14 = TOUCH ? 58 : 88;
for (let n = citizens.length; n < CITY14; n++) citizens.push({ q: member({ x: 1e7, z: 1e7 }), n });
for (let n = citizens.length - 1; n >= CITY14; n--) { const i = crowd.indexOf(citizens[n].q); if (i >= 0) crowd.splice(i, 1); citizens.pop(); }
for (const c of citizens) { c.it = null; c.q.x = c.q.z = 1e7; c.wait = rand(0, 6); c.lat = rand(-1.45, 1.45); c.q.v = rand(.85, 1.85); }
const hide14 = c => { c.q.x = c.q.z = 1e7; };
const legPath = c => edges14.get(c.it.seq[c.leg] + '>' + c.it.seq[c.leg + 1]);
function startRoute(c, scatter) {
  if (!ready14.length) return false;
  const i = pick(ready14), node = nodes14[i], it = node.pool.length > 1 ? node.pool.pop() : node.pool[0];
  if (!it) return false;
  c.it = it; c.leg = scatter ? Math.random() * (it.seq.length - 1) | 0 : 0; c.path = legPath(c); c.pt = 1; c.wait = 0; c.stuck = 0; c.inside = false; c.best = 1e9;
  if (!c.path) { c.it = null; return false; }
  const a = nodes14[it.seq[c.leg]];
  if (scatter) {
    c.pt = 1 + (Math.random() * (c.path.length - 1) | 0); const p = c.path[c.pt - 1], g = c.path[c.pt], k = Math.random();
    const dx = g[0] - p[0], dz = g[1] - p[1], ln = Math.hypot(dx, dz) || 1;
    const lx = lerp(p[0], g[0], k) - dz / ln * c.lat, lz = lerp(p[1], g[1], k) + dx / ln * c.lat;
    if (freeSpot(lx, lz, .35) && !onLot({ x: lx, z: lz })) { c.q.x = lx; c.q.z = lz; }
    else { c.q.x = lerp(p[0], g[0], k); c.q.z = lerp(p[1], g[1], k); }
    if (!NAV.clear(c.q.x, c.q.z, g[0], g[1], true)) { c.q.x = p[0]; c.q.z = p[1]; }
  } else { const s = a.in || [a.x, a.z]; c.q.x = s[0]; c.q.z = s[1]; if (a.in) { c.path = [[a.in[0], a.in[1]], ...c.path]; c.pt = 1; } }
  c.q.still = false; return true;
}
let seeded14 = false;
updateCitizens = dt => {
  if (VIEW_TIER.air && VIEW_TIER.alt > 45) return;
  const who = P.car || P;
  if ((readyT -= dt) <= 0) {
    readyT = 1; ready14 = [];
    for (let max = 110; ready14.length < 14 && max <= 260; max += 40) { ready14 = []; nodes14.forEach((n, i) => { if (!n.shop && n.pool.length && Math.abs(n.x - who.x) < max && Math.abs(n.z - who.z) < max) ready14.push(i); }); }
    if (!seeded14 && ready14.length > 3) { seeded14 = true; for (const c of citizens) if (Math.random() < .85) startRoute(c, true); else c.wait = rand(1, 5); }
  }
  let repaths = VIEW_TIER.pauseAStar ? 0 : 2;
  for (const c of citizens) {
    const q = c.q;
    if (q.ko || scared.has(q) || !crowd.includes(q) || woken.some(p => p.from === q)) continue;
    if (!c.it) { if ((c.wait -= dt) <= 0) { if (!startRoute(c, false)) { c.wait = rand(1, 3); hide14(c); } } continue; }
    const end = nodes14[c.it.seq[c.leg + 1]];
    if (c.wait > 0) {
      q.still = true;
      if ((c.wait -= dt) > 0) continue;
      if (++c.leg >= c.it.seq.length - 1) { c.it = null; c.wait = rand(1, 6); hide14(c); continue; }
      c.path = legPath(c); c.pt = 1; c.stuck = 0; c.best = 1e9;
      if (!c.path) { c.it = null; hide14(c); continue; }
      const a = nodes14[c.it.seq[c.leg]];
      if (c.inside) { const s = a.in || [a.x, a.z]; q.x = s[0]; q.z = s[1]; if (a.in) c.path = [[a.in[0], a.in[1]], ...c.path]; c.inside = false; }
      q.still = false; continue;
    }
    if (q.x > 1e6) { c.it = null; continue; }
    const dWho = Math.max(Math.abs(q.x - who.x), Math.abs(q.z - who.z));
    if (dWho > 170) { c.it = null; c.wait = rand(0, 2); hide14(c); continue; }
    const g = c.path[c.pt], dx = g[0] - q.x, dz = g[1] - q.z, d = Math.hypot(dx, dz);
    if (d < .45) {
      if (++c.pt >= c.path.length) {
        const last = c.leg + 1 >= c.it.seq.length - 1;
        if (end.in && !c.entering) { c.path = [[q.x, q.z], end.in.slice()]; c.pt = 1; c.entering = true; continue; }
        c.entering = false; c.wait = last ? .01 : c.it.waits[c.leg + 1];
        if (end.in) { c.inside = true; hide14(c); } else q.yaw = rand(6.3);
      }
      c.stuck = 0; c.best = 1e9; continue;
    }
    q.still = false;
    const tx = g[0] - dz / d * (c.entering ? 0 : c.lat * .45), tz = g[1] + dx / d * (c.entering ? 0 : c.lat * .45);
    const sdx = tx - q.x, sdz = tz - q.z, sd = Math.hypot(sdx, sdz) || 1;
    const s = Math.min(d, q.v * dt); q.yaw = Math.atan2(sdx, sdz); q.x += sdx / sd * s; q.z += sdz / sd * s;
    if (dWho < (VIEW_TIER.pauseAStar ? 0 : 60)) {
      if (!c.entering && !(end.in && c.pt < 2)) collide(q, .3);
      if (d < c.best - .25) { c.best = d; c.stuck = 0; }
      else if ((c.stuck += dt) > 2.2 && repaths > 0) {
        repaths--; c.stuck = 0; c.best = 1e9;
        const goal = c.path[c.path.length - 1], p = NAV.path(q.x, q.z, goal[0], goal[1], 5000);
        if (p && p.length > 1) { c.path = p; c.pt = 1; } else { c.it = null; hide14(c); }
      }
    }
  }
};
/* retire the old downtown-grid fixed loops; keep new areas, hospital, mall, and beach walkers alive */
for (let i = crowd.length - 1; i >= 0; i--) { const q = crowd[i]; if (q.path && !shoppers.includes(q) && !q.keep14 && Math.abs(q.x) < HALF + 4 && Math.abs(q.z) < HALF + 4) crowd.splice(i, 1); }
{ const done = new Map();
  for (const q of crowd) {
    if (!q.path) continue;
    let p = done.get(q.path);
    if (!p) { p = []; const a = q.path; for (let i = 0; i < a.length; i++) { const u = a[i], v = a[(i + 1) % a.length], seg = NAV.path(u[0], u[1], v[0], v[1], 4000) || [u, v]; p.push(...seg.slice(0, -1)); } done.set(q.path, p); }
    let best = 0, bd = 1e9; p.forEach(([x, z], i) => { const d = Math.hypot(x - q.x, z - q.z); if (d < bd) { bd = d; best = i; } }); q.path = p; q.leg = best; q.x = p[best][0]; q.z = p[best][1];
  }
}
for (const q of crowd) if (q.dance || q.still) collide(q, .35);
for (let i = crowd.length - 1; i >= 0; i--) if (onLot(crowd[i])) crowd.splice(i, 1);
/* nobody is ever left standing inside a wall, and nobody else gets into your home */
function tidyPeople() {
  for (const q of crowd) if (q.path && Math.abs(q.x - P.x) < 50 && Math.abs(q.z - P.z) < 50) collide(q, .25);
  if (Math.hypot(P.x - HM.cx, P.z - HM.cz) < 90) {
    for (let i = peds.length - 1; i >= 0; i--) if (onLot(peds[i])) removePed(peds[i]);
    for (const c of citizens) if (c.q.x < 1e6 && onLot(c.q)) { c.it = null; hide14(c); }
  }
}

/* ---------- rings in the puddles ---------- */
const ripG = new T.RingGeometry(.86, 1, 30).rotateX(-Math.PI / 2);
const ripples = Array.from({ length: 30 }, () => { const m = new T.Mesh(ripG, new T.MeshBasicMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); m.visible = false; m.userData.dyn = true; scene.add(m); return { m, t: 9, r: 1 }; });
let ripAt = 0, stepT_14 = 0, lastP = { x: P.x, z: P.z };
function ripple(x, y, z, r = 1.3, delay = 0) { const q = ripples[ripAt++ % ripples.length]; q.t = -delay; q.r = r; q.m.position.set(x, y, z); }
const paved14 = (x, z) => {
  if (onRoad(x, z)) return true;
  if (lots.some(l => inRect(x, z, l))) return true;
  if (x > EDGE + 26 && x < EDGE + 216 && z > -194 && z < 24) return true; /* East mall & plaza */
  if (x < -(EDGE + 250) && x > -X1 && Math.abs(z) < 250) return true; /* West Side skyscrapers & hospital */
  if (Math.abs(x) < HALF && Math.abs(z) < HALF) { const lx = Math.abs((((x + HALF) % CELL) + CELL) % CELL - CELL / 2), lz = Math.abs((((z + HALF) % CELL) + CELL) % CELL - CELL / 2), m = Math.max(lx, lz); return m > 23 && m <= 29; }
  return x > EW0 && !inRect(x, z, L14) && STREETS.some(s => Math.abs(z - s) < 9);
};
const inPool = o => inRect(o.x, o.z, POOL);
function updateRipples(dt) {
  const moved = Math.hypot(P.x - lastP.x, P.z - lastP.z); lastP.x = P.x; lastP.z = P.z;
  if (VIEW_TIER.air || VIEW_TIER.fast) { for (const q of ripples) q.m.visible = false; return; }
  const sp = moved / Math.max(dt, .001);
  if (!P.car && !P.ride && !INNER.on && !swim.on && P.y < .5) {
    const pool = inPool(P), wet = pool || (paved14(P.x, P.z) && wetNow(P.x, P.z));
    if (wet && sp > 1.4 && sp < 30 && (stepT_14 -= dt) <= 0) {
      stepT_14 = sp > 5 ? .2 : .34; const y = pool ? .17 : .17;
      ripple(P.x, y, P.z, sp > 5 ? 1.6 : 1.1); ripple(P.x, y, P.z, sp > 5 ? 1 : .7, .16);
      puff('spark', P.x, .2, P.z, 0, 1, .05, .2); Audio_.noise(.09, sp > 5 ? .16 : .08, 2100);
    } else if (pool && (stepT_14 -= dt) <= 0) { stepT_14 = .7; ripple(P.x, .17, P.z, 1.2); }
  }
  for (const q of ripples) {
    q.t += dt * 1.25; const on = q.t >= 0 && q.t < 1; q.m.visible = on;
    if (on) { q.m.scale.setScalar(.14 + q.t * q.r); q.m.material.opacity = (1 - q.t) * .6; }
  }
}

/* ---------- real bicycles and the people riding them ---------- */
const tubeG = (a, b, r = .028) => { const v = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = v.length(), g = new T.CylinderGeometry(r, r, len, 7); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return g; };
const BK = { rear: [0, .36, -.56], front: [0, .36, .58], bb: [0, .34, -.06], seat: [0, .86, -.24], head: [0, .9, .36], bar: [0, 1.04, .34] };
const frameG = mergeG([tubeG(BK.rear, BK.bb), tubeG(BK.rear, BK.seat), tubeG(BK.bb, BK.seat, .034), tubeG(BK.bb, BK.head, .036), tubeG(BK.seat, BK.head), tubeG(BK.head, BK.front)]);
const fitG = mergeG([tubeG(BK.head, BK.bar, .022), tubeG([-.28, 1.04, .34], [.28, 1.04, .34], .02), tubeG([-.28, 1.04, .34], [-.3, 1.0, .44], .02), tubeG([.28, 1.04, .34], [.3, 1.0, .44], .02), new T.BoxGeometry(.13, .05, .28).translate(0, .9, -.27), tubeG([-.14, .34, -.06], [.14, .34, -.06], .025), new T.TorusGeometry(.1, .012, 5, 16).rotateY(Math.PI / 2).translate(.06, .34, -.06)]);
const bwheelG = (() => { const parts = [new T.TorusGeometry(.34, .032, 7, 30).rotateY(Math.PI / 2)]; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI; parts.push(tubeG([0, -Math.cos(a) * .32, -Math.sin(a) * .32], [0, Math.cos(a) * .32, Math.sin(a) * .32], .006)); } parts.push(tubeG([-.05, 0, 0], [.05, 0, 0], .035)); return mergeG(parts); })();
const rimM_14 = mat(0x1a1c22, { metalness: .6, roughness: .4 });
const cap = (r, len) => new T.CapsuleGeometry(r, len, 3, 8);
const torsoG = mergeG([cap(.15, .34).rotateX(.72).translate(0, 1.2, -.07), ...[-1, 1].flatMap(s => [tubeG([s * .19, 1.36, .07], [s * .26, 1.16, .2], .055), tubeG([s * .26, 1.16, .2], [s * .26, 1.06, .34], .045)])]);
const headG = mergeG([new T.SphereGeometry(.13, 12, 10).translate(0, 1.6, .17), ...[-1, 1].map(s => new T.SphereGeometry(.05, 8, 6).translate(s * .26, 1.05, .36))]);
const helmG = mergeG([new T.SphereGeometry(.15, 12, 6, 0, 6.283, 0, 1.6).scale(1, .85, 1.25).translate(0, 1.66, .16)]);
const hipG = mergeG([new T.BoxGeometry(.28, .2, .22).translate(0, .98, -.24)]);
const thighG = cap(.07, .34).translate(0, -.23, 0), shinG = cap(.052, .36).translate(0, -.23, 0), shoeG = new T.BoxGeometry(.11, .08, .24).translate(0, 0, .04);
const LEG = .46;
function legPose(phase, side) {
  const a = phase + (side > 0 ? 0 : Math.PI), hy = .99, hz = -.24, fy = .34 + Math.cos(a) * .17 + .06, fz = -.06 + Math.sin(a) * .17;
  let dy = fy - hy, dz = fz - hz; const D = Math.min(Math.hypot(dy, dz), LEG * 2 - .01), base = Math.atan2(-dz, -dy), bend = Math.acos(D / (2 * LEG));
  const t1 = base - bend, ky = hy - Math.cos(t1) * LEG, kz = hz - Math.sin(t1) * LEG;
  return { hy, hz, t1, ky, kz, t2: Math.atan2(-(fz - kz), -(fy - ky)), fy, fz };
}
const skin14 = mat(0xc98d68, { roughness: .8 }), shoe14 = cm(0x14151a);
const civSkin14 = [0xf2c8a8, 0xe2ad84, 0xc98d68, 0xa86f4c, 0x7d4f33, 0x5c3824];
const civHair14 = [0x1c1410, 0x2e1e14, 0x4f3522, 0x755233, 0xb08b55, 0x3b3d42, 0x6e6a64, 0x253242, 0x4c2824];
const civWear14 = [0x2c3645, 0x3d4f3d, 0x5a3638, 0x4c4c52, 0x8f8578, 0x324f63, 0x6e543e, 0xd8d5ce, 0x263f3d, 0x7a4332, 0x4a4359, 0x5e695a];
const civBike14 = [0x23262b, 0x8c929c, 0x2b3c4f, 0x2d4a3a, 0x5e2b2f, 0xd4cfc5, 0x3d4a54, 0x1b1d21];
const civPants14 = [0x222a3a, 0x2e3138, 0x4a443b, 0x303b4a, 0x3c342e, 0x1e2024];
function makeRider(shirt) {
  const g = new T.Group(), add = (geo, m) => { const o = new T.Mesh(geo, m); o.castShadow = true; g.add(o); return o; };
  const pantsM = cm(pick(civPants14));
  add(torsoG, cm(shirt)); add(headG, cm(pick(civSkin14))); add(helmG, cm(pick(civHair14))); add(hipG, pantsM);
  g.legs14 = [-1, 1].map(s => ({ s, a: add(thighG, pantsM), b: add(shinG, pantsM), f: add(shoeG, shoe14) }));
  g.arms = [new T.Group(), new T.Group()]; g.legs = [new T.Group(), new T.Group()];
  return g;
}
function poseRider(r, phase) { for (const l of r.legs14) { const p = legPose(phase, l.s), x = l.s * .11; l.a.position.set(x, p.hy, p.hz); l.a.rotation.x = p.t1; l.b.position.set(x, p.ky, p.kz); l.b.rotation.x = p.t2; l.f.position.set(l.s * .13, p.fy, p.fz); } }
const _buildBike14 = buildBike;
buildBike = c => {
  if (c.type !== 'bicycle') return _buildBike14(c);
  const g = c.mesh, add = (geo, m, p = g) => { const o = new T.Mesh(geo, m); o.castShadow = true; p.add(o); return o; };
  add(frameG, c.body); add(fitG, rimM_14);
  c.front = new T.Group(); g.add(c.front); c.wheels = [];
  c.spin14 = [BK.rear, BK.front].map(p => { const w = new T.Group(); w.position.set(...p); add(bwheelG, tyreM, w); g.add(w); return w; });
  c.crank = new T.Group(); c.crank.position.set(...BK.bb); g.add(c.crank);
  for (const s of [-1, 1]) { add(tubeG([s * .1, 0, 0], [s * .1, s * .17, 0], .016), rimM_14, c.crank); add(new T.BoxGeometry(.12, .03, .09).translate(s * .14, s * .17, 0), rimM_14, c.crank); }
  c.pedal = 0; g.rotation.order = 'YXZ';
};
const _syncRider14 = syncRider;
syncRider = c => {
  if (c.type !== 'bicycle') return _syncRider14(c);
  const want = !c.driver || c.dead ? '' : c === P.car ? 'me' + save.who : 'ai';
  if (c.riderKey === want || (!want && !c.rider)) return; c.riderKey = want;
  if (c.rider) { c.mesh.remove(c.rider); c.rider = null; }
  if (!want) return;
  c.rider = makeRider(c === P.car ? CREW[save.who].shirt : pick(shirts)); c.mesh.add(c.rider); poseRider(c.rider, c.pedal || 0);
};
function updatePedals(dt) {
  for (const c of cars) {
    if (c.type !== 'bicycle' || !c.spin14) continue;
    const f = speedOf(c); for (const w of c.spin14) w.rotation.x += f * dt / .36;
    c.pedal += Math.max(0, f) * dt * 1.6; c.crank.rotation.x = c.pedal; if (c.rider) poseRider(c.rider, c.pedal);
  }
}
/* the riders in the bike lanes */
for (const im of Object.values(cycParts)) { im.count = 0; im.visible = false; }
const cyc14 = [[frameG, mat(0xffffff, { metalness: .45, roughness: .35 }), 1], [fitG, rimM_14, 1], [bwheelG, tyreM, 2], [torsoG, mat(0xffffff, { roughness: .82 }), 1], [headG, mat(0xffffff, { roughness: .78 }), 1], [helmG, mat(0xffffff, { roughness: .86 }), 1], [hipG, mat(0xffffff, { roughness: .88 }), 1], [thighG, mat(0xffffff, { roughness: .88 }), 2], [shinG, mat(0xffffff, { roughness: .88 }), 2], [shoeG, shoe14, 2]]
  .map(([geo, m, per]) => inst11(geo, m, cyclists.length * per));
cyclists.forEach(q => {
  q.tone = pick(civWear14);
  q.paint = pick(civBike14);
  q.skin = pick(civSkin14);
  q.hair = pick(civHair14);
  q.pants = pick(civPants14);
});
const cyO = new T.Object3D(), cyL = new T.Object3D(), cyM = new T.Matrix4(), cyC = new T.Color();
updateCyclists = dt => {
  if (VIEW_TIER.air && VIEW_TIER.alt > 16) {
    cyc14.forEach(im => { if (im.count) { im.count = 0; im.instanceMatrix.needsUpdate = true; } });
    return;
  }
  let n = 0;
  const cr = Math.min(100, VIEW_TIER.nearR + 20);
  for (const q of cyclists) {
    if (q.ragOff) continue;
    const l = q.l, side = l.axis === 'x' ? l.dir : -l.dir, off = l.fixed + side * 2.1;
    const yaw = l.axis === 'x' ? l.dir * Math.PI / 2 : l.dir > 0 ? 0 : Math.PI, sy = Math.sin(yaw), cy = Math.cos(yaw);
    let x = l.axis === 'x' ? q.s : off, z = l.axis === 'x' ? off : q.s;
    /* someone in the way: the rider slows and steers round them, never stopping dead in the lane */
    let v = q.v, want = 0;
    if (Math.abs(x - P.x) < 7 && Math.abs(z - P.z) < 7 && !P.car) {
      const f = (P.x - x) * sy + (P.z - z) * cy, lat = (P.x - x) * cy - (P.z - z) * sy;
      if (f > -1 && f < 5.5 && Math.abs(lat - (q.dodge || 0)) < 1.7) { want = lat > (q.dodge || 0) ? -1.6 : 1.6; v = q.v * (f < 1.6 ? .35 : .6); }
    }
    q.dodge = lerp(q.dodge || 0, want, Math.min(1, dt * 3.2));
    x += cy * q.dodge; z -= sy * q.dodge;
    q.x = x; q.z = z; q.yaw = yaw;
    q.s += l.dir * v * dt; q.phase += v * dt * 1.6; if (q.s > l.b) q.s -= l.b - l.a; else if (q.s < l.a) q.s += l.b - l.a;
    if (Math.abs(x - P.x) > cr || Math.abs(z - P.z) > cr) continue;
    cyO.position.set(x, 0, z); cyO.rotation.set(0, yaw, 0); cyO.updateMatrix();
    for (const i of [0, 1, 3, 4, 5, 6]) cyc14[i].setMatrixAt(n, cyO.matrix);
    cyc14[0].setColorAt(n, cyC.setHex(q.paint));
    cyc14[3].setColorAt(n, cyC.setHex(q.tone));
    cyc14[4].setColorAt(n, cyC.setHex(q.skin));
    cyc14[5].setColorAt(n, cyC.setHex(q.hair));
    cyc14[6].setColorAt(n, cyC.setHex(q.pants));
    const local = (i, k, px, py, pz, rx) => {
      cyL.position.set(px, py, pz); cyL.rotation.set(rx, 0, 0); cyL.updateMatrix(); cyM.multiplyMatrices(cyO.matrix, cyL.matrix); cyc14[i].setMatrixAt(n * 2 + k, cyM);
      if (i === 7 || i === 8) cyc14[i].setColorAt(n * 2 + k, cyC.setHex(q.pants));
    };
    [BK.rear, BK.front].forEach((w, k) => local(2, k, w[0], w[1], w[2], q.phase * 2.8));
    [-1, 1].forEach((s, k) => { const p = legPose(q.phase, s); local(7, k, s * .11, p.hy, p.hz, p.t1); local(8, k, s * .11, p.ky, p.kz, p.t2); local(9, k, s * .13, p.fy, p.fz, 0); });
    n++;
  }
  cyc14.forEach((im, i) => { im.count = [2, 7, 8, 9].includes(i) ? n * 2 : n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; });
};
function takeBike(q) {
  const i = cyclists.indexOf(q); if (i < 0) return; cyclists.splice(i, 1);
  const c = makeCar('bicycle', q.x, q.z, q.yaw, q.paint); c.keep = true; c.driver = null;
  const p = spawnPed(true); if (p) { p.x = q.x + Math.cos(q.yaw) * 1.6; p.z = q.z - Math.sin(q.yaw) * 1.6; collide(p, .4); p.flee = 8; say('Cyclist', 'Hey! That is my bike!'); }
  enterCar(c); addHeat(.2);
}
const _updateContext14 = updateContext;
updateContext = () => {
  _updateContext14();
  if (ctxNow || state !== 'play' || P.car || P.ride || INNER.on) return;
  const q = cyclists.find(q => Math.abs(q.x - P.x) < 2.8 && Math.abs(q.z - P.z) < 2.8);
  if (q) { ctxNow = { label: 'Take the bicycle', run: () => takeBike(q) }; ctxBtn.hidden = false; if (ctxBtn.textContent !== ctxNow.label) ctxBtn.textContent = ctxNow.label; }
};

/* ---------- finer cars: a driver, wheel, radio, seats, handles and proper lamps ---------- */
glassM.opacity = probeGlass.opacity = .5;
const carKits = new Map();
/* several colours in one mesh, to keep the draw count down */
const mergeC = list => { const out = mergeG(list.map(l => l[0])), col = []; for (const [g, hex] of list) { const c = new T.Color(hex), n = (g.index || g.attributes.position).count; for (let i = 0; i < n; i++) col.push(c.r, c.g, c.b); } out.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return out; };
const lampsM = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), cabinM = new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .25 });
function carKit(type) {
  let k = carKits.get(type); if (k) return k;
  const d = TYPES[type], [cw, ch, cl, cz] = d.cab, y = .42 + d.h, L = d.l / 2, W = d.w / 2, ly = .45 + d.h * .65, dz = cz + cl * .3;
  const bx = (w, h, dd, x, yy, z) => new T.BoxGeometry(w, h, dd).translate(x, yy, z);
  k = {
    chrome: mergeG([...[-1, 1].flatMap(s => [...[cz + cl * .18, cz - cl * .22].map(z => bx(.06, .06, .28, s * (W + .05), y - .14, z)), new T.TorusGeometry(.17, .025, 5, 14).translate(s * W * .66, ly, L + .06)]), bx(d.w * .34, .03, .03, 0, ly - .08, L + .07), bx(d.w * .34, .03, .03, 0, ly + .02, L + .07), bx(.5, .14, .03, 0, ly - .24, -L - .06)]),
    cabin: mergeC([[bx(cw * .9, .14, .24, 0, y + .08, cz + cl * .42), 0x17181d], [bx(.1, .12, .5, 0, y + .04, cz + cl * .12), 0x17181d], [bx(cw * .4, .16, .16, 0, y + .1, cz - cl * .3), 0x17181d], ...[-1, 1].flatMap(s => [[bx(cw * .26, ch * .42, .07, s * cw * .23, y + ch * .3, cz - cl * .07), 0x9a5c38], [bx(cw * .14, ch * .15, .06, s * cw * .23, y + ch * .66, cz - cl * .07), 0x9a5c38]])]),
    lamps: mergeC([...[-1, 1].flatMap(s => [[bx(.3, .1, .04, s * W * .66, ly, L + .06), 0xfff6d8], [bx(.42, .035, .04, s * W * .66, ly + .17, L + .05), 0xfff6d8], [bx(.34, .14, .04, s * W * .66, ly, -L - .07), 0xff2a30], [bx(.12, .08, .05, s * (W - .1), ly, L + .045), 0xffa21f], [bx(.12, .08, .05, s * (W - .1), ly, -L - .06), 0xffa21f]]), [bx(d.w * .86, .05, .04, 0, ly + .14, -L - .05), 0xff2a30], [bx(.22, .09, .02, 0, y + .14, cz + cl * .42 - .13), 0x3fe0ff], [bx(.05, .05, .02, .17, y + .12, cz + cl * .42 - .13), 0x3fe0ff]]),
    wheel: (() => { const g = mergeG([new T.TorusGeometry(.16, .024, 6, 18), bx(.3, .03, .02, 0, 0, 0), bx(.03, .15, .02, 0, -.07, 0)]); return g; })(),
    wx: cw * .23, wy: y + .23, wz: dz - .08,
    shirt: mergeG([cap(.13, Math.max(.06, ch * .24)).translate(cw * .23, y + ch * .24, cz + cl * .04), ...[-1, 1].map(s => tubeG([cw * .23 + s * .16, y + ch * .36, cz + cl * .06], [cw * .23 + s * .12, y + .24, dz - .1], .042))]),
    skin: mergeG([new T.SphereGeometry(Math.min(.14, ch * .22), 12, 10).translate(cw * .23, y + ch * .66, cz + cl * .06), ...[-1, 1].map(s => new T.SphereGeometry(.045, 8, 6).translate(cw * .23 + s * .12, y + .25, dz - .09))]),
    glowW: new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-W * .66, ly, L + .2, W * .66, ly, L + .2], 3)),
    glowR: new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-W * .66, ly, -L - .2, W * .66, ly, -L - .2], 3)),
  };
  carKits.set(type, k); return k;
}
const glowPt = (color, size) => new T.PointsMaterial({ map: blobTex, color, size, transparent: true, opacity: .85, depthWrite: false, blending: T.AdditiveBlending });
const glowWM = glowPt(0xfff0c0, 1.5), glowRM = glowPt(0xff2020, 1.1);
function detail14(c) {
  if (c.d14 || !isCarBody(c) || !c.cabMesh) return c;
  const k = carKit(c.type), m = new T.Group(), add = (geo, mt) => { const o = new T.Mesh(geo, mt); m.add(o); return o; };
  c.mesh.add(m);
  add(k.chrome, chromeM); add(k.cabin, cabinM); add(k.lamps, lampsM);
  const wheel = add(k.wheel, shoe14); wheel.position.set(k.wx, k.wy, k.wz); wheel.rotation.x = -.35;
  const driver = new T.Group(); m.add(driver); const s = new T.Mesh(k.shirt, cm(pick(shirts))), f = new T.Mesh(k.skin, skin14); driver.add(s, f); driver.visible = false;
  const gw = new T.Points(k.glowW, glowWM), gr = new T.Points(k.glowR, glowRM); gw.visible = gr.visible = false; c.mesh.add(gw, gr);
  c.d14 = { g: m, wheel, driver, shirt: s, gw, gr }; return c;
}
const _makeCar14 = makeCar;
makeCar = (...a) => detail14(_makeCar14(...a));
for (const c of cars) detail14(c);
function updateCarDetail() {
  const dark = darkness() > .35, hex = P.car ? CREW[save.who].shirt : 0;
  for (const c of cars) {
    const d = c.d14; if (!d) continue;
    const on = !!c.driver && !c.dead;
    d.g.visible = Math.abs(c.x - camera.position.x) < VIEW_TIER.nearR && Math.abs(c.z - camera.position.z) < VIEW_TIER.nearR;
    d.driver.visible = on; d.gw.visible = d.gr.visible = on && dark; d.wheel.rotation.z = (c.steer || 0) * 1.6;
    if (c === P.car) { const m = cm(hex); if (d.shirt.material !== m) d.shirt.material = m; }
  }
}

/* ---------- glue ---------- */
{ const m = match.marks; if (m) for (const v of venues) if (v.name === 'Saltline Stadium') v.gated = true; }
const _tick14 = tick;
tick = dt => {
  syncHome();
  _tick14(dt);
  if (state !== 'play' && state !== 'down') { edit14.hidden = true; return; }
  updateBays(dt); updateEdit(); updateDog(dt); updateLots(dt); tidyPeople(); updateRipples(dt); updatePedals(dt); updateCarDetail();
  gateLock(!(Math.abs((P.car || P).x - gate14.position.x) < 9 && Math.abs((P.car || P).z - L14.z0) < 9 || mate && Math.abs(mate.x - gate14.position.x) < 8 && Math.abs(mate.z - L14.z0) < 4));
  gate14.position.x = lerp(gate14.position.x, (HM.x1 + 2 + HM.g1 - 1) / 2 + (gateBlock ? 0 : -gateW - .2), Math.min(1, dt * 4));
  if (P.car) keepOut14(P.car);
};
syncHome();
const hooks14 = ({ lots, lotSlots, bays, job14: () => job14, nodes14, edges14, todo14, buildEdges, preload14, NAV, onLot, ST14, L14, POOL, dog14, editAct, placedG: () => placedG, ripples, puddleAt, cyclists14: () => cyclists, takeBike, freshCar, enterCar: c => enterCar(c), exitCar: () => exitCar(true), setWanted, setSave: () => save, inCrowd: () => crowd });
