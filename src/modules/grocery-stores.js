/* ================= grocery stores around the map =================
   Up to seven grocery stores, spread out over the city and the roads outside it. Each one is placed on
   free ground right beside a road and only where the whole lot is clear: no road, building, collider,
   park, court, cafe, home lot or airport inside it. A lot holds, from the road inward:
     - a driveway from the road across the sidewalk into the car park,
     - a car park with six marked spaces (and a couple of parked cars),
     - a footpath from the car park to the doors, with carts and fruit stands outside,
     - the store: walls, a glass front with sliding doors, a flat roof with an awning and a lit sign.
   Step onto the mat at the doors to buy groceries: it fills the meal bar and heals you a little.
   Everything is drawn with one instanced mesh per material, so seven stores cost only a few draw calls. */
/* the stores are placed on the first frame, once every other part of the city has been built, so the
   check for a clear lot sees every tree, light and decoration too */
(() => {
const buildGroceries = () => {
try {
  const root = new T.Group(); root.name = 'grocery-stores'; scene.add(root);
  const M = {
    wall: mat(0xe9e2d3, { roughness: .85 }), trim: mat(0x2f8f4a, { roughness: .6 }), roof: mat(0x4a4f57, { roughness: .8 }),
    glass: mat(0x2b4a5e, { metalness: .5, roughness: .15 }), door: mat(0x9ec9dc, { metalness: .4, roughness: .15 }),
    awning: mat(0x2f8f4a, { roughness: .7 }), awning2: mat(0xf4f1e8, { roughness: .7 }),
    lot: mat(0x33363d, { roughness: .95 }), line: mat(0xf4f4f0, { roughness: .8 }), path: mat(0xcfc6b2, { roughness: .9 }),
    curb: mat(0xa8a39a, { roughness: .9 }), steel: mat(0x8d949e, { metalness: .6, roughness: .35 }), crate: mat(0x9b6b3f, { roughness: .8 }),
    red: mat(0xd6453d, { roughness: .6 }), orange: mat(0xf2912e, { roughness: .6 }), green: mat(0x5caa3b, { roughness: .6 }), yellow: mat(0xf2c94e, { roughness: .6 }),
  };
  const BOX = {};
  const B = (x, y, z, w, h, d, m, ry = 0) => (BOX[m] || (BOX[m] = [])).push([x, y, z, w, h, d, ry]);

  /* ---------- where nothing may go ---------- */
  const used = [];
  for (const m of window.__cityFill || []) used.push({ x0: m.x - m.w / 2 - 2, x1: m.x + m.w / 2 + 2, z0: m.z - m.d / 2 - 2, z1: m.z + m.d / 2 + 2 });
  if (typeof PARKS !== 'undefined') for (const k of PARKS) { const [i, j] = k.split(',').map(Number), s = CELL - ROAD - WALK * 2; used.push({ x0: blockC(i) - s / 2 - 2, x1: blockC(i) + s / 2 + 2, z0: blockC(j) - s / 2 - 2, z1: blockC(j) + s / 2 + 2 }); }
  for (const r of (window.__parkLife && window.__parkLife.placed) || []) used.push({ x0: r.x0 - 2, x1: r.x1 + 2, z0: r.z0 - 2, z1: r.z1 + 2 });
  if (typeof HM !== 'undefined' && HM.lot) used.push({ x0: HM.lot.x0 - 8, x1: HM.lot.x1 + 8, z0: HM.lot.z0 - 8, z1: HM.lot.z1 + 8 });
  if (typeof AIRPORT_BOX !== 'undefined') for (const a of AIRPORT_BOX) used.push(Array.isArray(a) ? { x0: a[0], x1: a[1], z0: a[2], z1: a[3] } : a);
  if (typeof PLACES !== 'undefined') for (const p of Object.values(PLACES)) used.push({ x0: p.x - 12, x1: p.x + 12, z0: p.z - 12, z1: p.z + 12 });
  for (const s of (typeof spots !== 'undefined' ? spots : [])) used.push({ x0: s.x - 4, x1: s.x + 4, z0: s.z - 4, z1: s.z + 4 });
  const overlaps = r => used.some(u => r.x0 < u.x1 && r.x1 > u.x0 && r.z0 < u.z1 && r.z1 > u.z0);
  const clearAt = (x, z) => z > -EDGE + 6 && z < EDGE + 30 && Math.abs(x) < XW + 230 && !onRoad(x, z) && freeSpot(x, z, .8) && !(typeof inAirport === 'function' && inAirport(x, z, 6));
  /* trees, lights and decorations often have no collider, so a lot must also be clear of anything drawn
     above the ground: rays straight down over the whole lot must only meet flat ground */
  let meshes = null;
  const rc = new T.Raycaster(), down = new T.Vector3(0, -1, 0), from = new T.Vector3(); rc.layers.enableAll();
  function nothingDrawn(r) {
    if (!meshes) { scene.updateMatrixWorld(true); meshes = []; scene.traverse(o => { if ((o.isMesh || o.isInstancedMesh) && !o.isSprite && o !== root) meshes.push(o); }); }
    rc.far = 80;
    for (let x = r.x0 - 1; x <= r.x1 + 1.01; x += 3) for (let z = r.z0 - 1; z <= r.z1 + 1.01; z += 3) {
      from.set(x, 60, z); rc.set(from, down);
      const h = rc.intersectObjects(meshes, false).find(q => q.point.y > .09);
      if (h) return false;
    }
    return true;
  }
  function fits(r) {
    if (overlaps(r)) return false;
    for (const [x, z] of [[r.x0, r.z0], [r.x1, r.z0], [r.x0, r.z1], [r.x1, r.z1], [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2]]) if (!clearAt(x, z)) return false;
    for (let x = r.x0; x <= r.x1 + .01; x += 2) for (let z = r.z0; z <= r.z1 + .01; z += 2) if (!clearAt(x, z)) return false;
    return nothingDrawn(r);
  }

  /* ---------- candidate lots: along both sides of every road ---------- */
  const W = 24, D = 30;   /* along the road, away from the road */
  const sides = [];       /* { ax, az: point on the road's edge; nx, nz: away from the road; tx, tz: along the road } */
  for (let i = 0; i <= N; i++) {
    const f = roadAt(i);
    for (let t = -HALF + 20; t <= HALF - 20; t += 12) {
      sides.push({ ax: f + ROAD / 2 + WALK, az: t, nx: 1, nz: 0 }, { ax: f - ROAD / 2 - WALK, az: t, nx: -1, nz: 0 });
      sides.push({ ax: t, az: f + ROAD / 2 + WALK, nx: 0, nz: 1 }, { ax: t, az: f - ROAD / 2 - WALK, nx: 0, nz: -1 });
    }
  }
  for (const r of (typeof roadRects10 !== 'undefined' ? roadRects10 : [])) {
    const [x0, x1, z0, z1] = r, alongX = x1 - x0 > z1 - z0;
    if (alongX) for (let t = x0 + 16; t <= x1 - 16; t += 12) sides.push({ ax: t, az: z1 + 2, nx: 0, nz: 1 }, { ax: t, az: z0 - 2, nx: 0, nz: -1 });
    else for (let t = z0 + 16; t <= z1 - 16; t += 12) sides.push({ ax: x1 + 2, az: t, nx: 1, nz: 0 }, { ax: x0 - 2, az: t, nx: -1, nz: 0 });
  }
  /* spread the search over the whole map: a fixed shuffle, so every load places the stores the same way */
  let seed = 1234567; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = sides.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [sides[i], sides[j]] = [sides[j], sides[i]]; }

  const stores = [];
  const NAMES = ['FRESH MARKET', 'GREEN BASKET', 'CORNER GROCER', 'DAILY HARVEST', 'SALTLINE FOODS', 'HARBOUR GROCERY', 'SUNNY PANTRY'];
  for (const s of sides) {
    if (stores.length >= 7) break;
    const cx = s.ax + s.nx * (D / 2 + .5), cz = s.az + s.nz * (D / 2 + .5);
    if (stores.some(q => Math.hypot(q.x - cx, q.z - cz) < 150)) continue;
    const wx = s.nx ? D : W, wz = s.nx ? W : D;
    const r = { x0: cx - wx / 2, x1: cx + wx / 2, z0: cz - wz / 2, z1: cz + wz / 2 };
    if (!fits(r)) continue;
    used.push({ x0: r.x0 - 2, x1: r.x1 + 2, z0: r.z0 - 2, z1: r.z1 + 2 });
    stores.push({ x: cx, z: cz, s, r, name: NAMES[stores.length % NAMES.length] });
  }

  /* ---------- building one store ---------- */
  /* local frame: u along the road, v away from it (0 = the lot's road edge, D = its back) */
  const parkedCars = [];
  function buildStore(st) {
    const { s } = st, tx = -s.nz, tz = s.nx, yaw = Math.atan2(s.nx, s.nz);
    const P_ = (u, v) => [s.ax + tx * u + s.nx * (v + .5), s.az + tz * u + s.nz * (v + .5)];
    const BX = (u, v, y, w, h, d, m) => { const [x, z] = P_(u, v); B(x, y, z, w, h, d, m, yaw); };
    const solid = (u0, u1, v0, v1, h) => { const a = P_(u0, v0), b = P_(u1, v1); addCollider(Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1]), h); };
    /* driveway across the sidewalk, and the car park */
    const [dx, dz] = P_(-6, -WALK / 2 - .5); B(dx, .031, dz, 6, .02, WALK + 1.2, 'lot', yaw);
    BX(0, 6, .03, W, .02, 12, 'lot');
    for (let k = 0; k < 7; k++) BX(-9 + k * 3, 7.6, .045, .12, .01, 4.6, 'line');   /* six spaces between seven lines */
    BX(0, 5.1, .045, 18.2, .01, .12, 'line');
    BX(-6, 1.2, .045, .12, .01, 2.2, 'line');
    for (const u of [-11.6, 11.6]) BX(u, 6, .08, .25, .16, 12, 'curb');
    /* the footpath to the doors, carts and fruit stands */
    BX(4, 12.75, .035, 6, .02, 1.5, 'path'); BX(4, 14, .035, 14, .02, 2.2, 'path');
    for (let k = 0; k < 4; k++) { BX(-5.2 + k * .34, 13.2, .55, .3, .5, .9, 'steel'); }
    solid(-5.5, -3.9, 12.6, 13.8, .8);
    for (const [u, m1, m2] of [[8.6, 'red', 'green'], [10.2, 'orange', 'yellow']]) {
      BX(u, 14.3, .35, 1.3, .7, .8, 'crate'); BX(u - .3, 14.3, .76, .6, .14, .7, m1); BX(u + .3, 14.3, .76, .6, .14, .7, m2);
      solid(u - .7, u + .7, 13.9, 14.7, .8);
    }
    /* the store itself: back and side walls, glass front with doors, roof, awning, sign */
    const v0 = 15.2, v1 = D - .8, h = 5.2, mid = (v0 + v1) / 2, dep = v1 - v0;
    BX(0, v1 - .2, h / 2, W - 1, h, .4, 'wall');
    for (const u of [-(W - 1) / 2 + .2, (W - 1) / 2 - .2]) BX(u, mid, h / 2, .4, h, dep, 'wall');
    BX(0, mid, h + .15, W - .6, .3, dep + .4, 'roof');
    BX(0, v0 + .15, h - .45, W - 1, .9, .3, 'trim');
    for (let u = -9.5; u <= 9.5; u += 2.38) if (Math.abs(u - 4) > 1.8) BX(u, v0 + .2, 1.9, 2.2, 3.5, .12, 'glass');
    BX(3.35, v0 + .2, 1.5, 1.2, 3, .1, 'door'); BX(4.65, v0 + .2, 1.5, 1.2, 3, .1, 'door');
    for (const u of [-10.8, -4, 2.6, 5.4, 10.8]) BX(u, v0 + .2, 1.9, .2, 3.7, .2, 'trim');
    for (let k = 0; k < 8; k++) BX(-10.5 + k * 3, v0 - .7, 3.9, 3, .1, 1.6, k % 2 ? 'awning2' : 'awning');
    solid(-W / 2 + .5, W / 2 - .5, v0, v1, h);
    const [sx, sz] = P_(0, v0 - .05); sign(st.name, '#7dff9a', sx, h - .45, sz, yaw + Math.PI, 9);
    /* the shop counter: step on the mat at the doors */
    const [ax, az] = P_(4, 13.4);
    activity(ax, az, `Buy groceries at ${st.name.toLowerCase().replace(/\b\w/g, c => c.toUpperCase())}`, 15, () => {
      if (typeof feed13 === 'function') feed13(55, 'Groceries'); if (typeof heal === 'function') heal(15);
      if (typeof banner === 'function') banner('Groceries', 'Fed and stocked up', '#7dff9a', 1.8);
    }, 2.2);
    st.door = { x: ax, z: az };
    /* a couple of parked cars in the marked spaces */
    for (const k of [1, 4]) {
      if (rnd() < .3) continue;
      const [cx, cz] = P_(-7.5 + k * 3, 7.8);
      if (!freeSpot(cx, cz, 1.2)) continue;
      const c = makeCar(pick(['sedan', 'hatch', 'truck']), cx, cz, yaw + Math.PI);
      c.driver = null; c.ai = null; c.keep = true; c.vx = c.vz = 0; parkedCars.push(c);
    }
    /* on the map: the lot, and a $ marker on the minimap */
    if (typeof PAINTS !== 'undefined') { const r = st.r; PAINTS.push([r.x0, r.z0, r.x1, r.z1, rgb(0x3b4a3e)]); }
  }
  for (const st of stores) buildStore(st);
  stores.forEach((st, n) => { if (typeof PLACES !== 'undefined') PLACES['grocery' + n] = { x: st.door.x, z: st.door.z, name: st.name.toLowerCase().replace(/\b\w/g, c => c.toUpperCase()), c: '#7dff9a', icon: '$' }; });

  /* ---------- instanced meshes ---------- */
  const m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), sc = new T.Vector3(), up = new T.Vector3(0, 1, 0), boxG = new T.BoxGeometry(1, 1, 1);
  for (const [k, list] of Object.entries(BOX)) {
    const im = new T.InstancedMesh(boxG, M[k], list.length);
    list.forEach((e, n) => { const [x, y, z, w, h, d, ry] = e; m4.compose(v.set(x, y, z), q.setFromAxisAngle(up, ry || 0), sc.set(w, h, d)); im.setMatrixAt(n, m4); });
    im.castShadow = k !== 'line' && k !== 'lot' && k !== 'path'; im.receiveShadow = true; root.add(im);
  }
  window.__grocery = { count: stores.length, stores: stores.map(s => ({ name: s.name, x: Math.round(s.x), z: Math.round(s.z), door: s.door })), parked: parkedCars.length };
} catch (e) { console.warn('Grocery stores: this feature failed to start and is off', e); }
};
let built = false, waitGS = 1.2;
const _tickGS = tick;
tick = dt => { if (!built && (waitGS -= dt) <= 0) { built = true; buildGroceries(); } _tickGS(dt); };
})();
