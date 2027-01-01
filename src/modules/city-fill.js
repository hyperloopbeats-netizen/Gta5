/* =====================================================================
   CITY FILL: parks and buildings for the empty lots
   At start-up this scans the land on a 20 m grid for ground that has
   no building, wall, road, station, venue, yard or lot on it, merges
   clear cells into 40 m plots, and fills the best of them: plots deep
   inside a block get a building, the rest become small parks with
   paths, trees, benches, lamps and flower beds. It is deterministic,
   so the same plots are filled on every device, and it places at most
   a dozen so the city stays fast on phones.
   ===================================================================== */
try {
  const CELL_ = 20, HALF_ = CELL_ / 2;
  const blocked = (x0, x1, z0, z1) => {
    for (let i = Math.floor(x0 / 24); i <= Math.floor(x1 / 24); i++) for (let j = Math.floor(z0 / 24); j <= Math.floor(z1 / 24); j++)
      for (const c of buckets.get(bkey(i, j)) || []) if (c.x0 < x1 && c.x1 > x0 && c.z0 < z1 && c.z1 > z0) return true;
    return false;
  };
  const inRect = (x, z, r, pad = 0) => r && x > r.x0 - pad && x < r.x1 + pad && z > r.z0 - pad && z < r.z1 + pad;
  const roadNear = (x, z) => {
    for (const [dx, dz] of [[0, 0], [-HALF_, -HALF_], [HALF_, -HALF_], [-HALF_, HALF_], [HALF_, HALF_], [0, -HALF_], [0, HALF_], [-HALF_, 0], [HALF_, 0]]) {
      const px = x + dx, pz = z + dz;
      if (typeof onRoad === 'function' && onRoad(px, pz)) return true;
      if (typeof onAnyRoad10 === 'function' && onAnyRoad10(px, pz, 3)) return true;
    }
    return false;
  };
  const special = [];
  if (typeof HM !== 'undefined') special.push(HM.lot);
  if (typeof WP !== 'undefined') special.push(WP);
  if (typeof ST14 !== 'undefined') special.push(ST14);
  for (const s of (window.__gasStations && window.__gasStations.stations) || []) special.push(s.rect);
  for (const u of units) special.push({ x0: u.cx - u.W / 2, x1: u.cx + u.W / 2, z0: Math.min(u.f, u.f + u.s * u.D), z1: Math.max(u.f, u.f + u.s * u.D) });
  for (const v of venues) special.push(v);
  for (const k of [...PARKS, ...LOTS]) { const [i, j] = k.split(',').map(Number); special.push({ x0: blockC(i) - CELL / 2, x1: blockC(i) + CELL / 2, z0: blockC(j) - CELL / 2, z1: blockC(j) + CELL / 2 }); }
  for (const p of PAINTS) special.push({ x0: Math.min(p[0], p[2]), x1: Math.max(p[0], p[2]), z0: Math.min(p[1], p[3]), z1: Math.max(p[1], p[3]) });
  const yards = (window.__destructData && window.__destructData.byFence10) || [];
  const nearYard = (x, z) => yards.some(f => Math.abs(f.x - x) < 24 && Math.abs(f.z - z) < 24);

  /* 1. clear cells */
  const X0 = -(typeof X1 !== 'undefined' ? X1 : XW) + 30, XX = (typeof X1 !== 'undefined' ? X1 : XW) - 30, Z0 = -EDGE + 16, ZZ = EDGE - 16;
  const clear = new Set();
  for (let x = X0; x <= XX; x += CELL_) for (let z = Z0; z <= ZZ; z += CELL_) {
    if (blocked(x - HALF_ - 2, x + HALF_ + 2, z - HALF_ - 2, z + HALF_ + 2)) continue;
    if (roadNear(x, z) || special.some(r => inRect(x, z, r, HALF_ + 2)) || nearYard(x, z)) continue;
    clear.add(`${x},${z}`);
  }
  /* 2. 40 m plots from 2 x 2 clear cells, taken greedily and kept apart */
  const plots = [];
  for (let x = X0; x <= XX; x += CELL_) for (let z = Z0; z <= ZZ; z += CELL_) {
    const ks = [`${x},${z}`, `${x + CELL_},${z}`, `${x},${z + CELL_}`, `${x + CELL_},${z + CELL_}`];
    if (!ks.every(k => clear.has(k))) continue;
    const cx = x + HALF_, cz = z + HALF_;
    if (plots.some(p => Math.hypot(p.x - cx, p.z - cz) < 90)) continue;
    ks.forEach(k => clear.delete(k));
    plots.push({ x: cx, z: cz, deep: !roadNear(cx - 20, cz) && !roadNear(cx + 20, cz) && !roadNear(cx, cz - 20) && !roadNear(cx, cz + 20) });
    if (plots.length >= 12) break;
  }

  /* 3. build them */
  const trees = [], crowns = [], benches = [], lamps = [], beds = [];
  const grassM = mat(0x4e8f47, { roughness: .95 }), pathM = mat(0xcfc6b2, { roughness: .9 });
  const FACADES = [['#c9b8a2', '#3c5468', '#ffd58a'], ['#9aa7b2', '#24394d', '#bfe6ff'], ['#b96f5c', '#34404c', '#ffc46b'], ['#e2d8c8', '#4a7480', '#ffe9b0'], ['#57606e', '#7fa8c4', '#d8f0ff']];
  const facade = (n, glow) => canvasTex(128, 256, g => {
    const [wall, glass, lit_] = FACADES[n % FACADES.length];
    g.fillStyle = glow ? '#000' : wall; g.fillRect(0, 0, 128, 256);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) { const on = (r * 7 + c * 3 + n) % 5 === 0; if (glow && !on) continue; g.fillStyle = on ? lit_ : glass; g.fillRect(8 + c * 30, 10 + r * 31, 22, 20); }
  });
  let buildings = 0;
  const litMats = [];
  const made = [];
  plots.forEach((p, n) => {
    if (p.deep && buildings < 4 && n % 2 === 0) {
      buildings++;
      const w = 26, d = 26, h = 12 + (n * 5) % 14, t = facade(n, false), e = facade(n, true);
      for (const q of [t, e]) q.repeat.set(2, Math.max(1, Math.round(h / 12)));
      const m = new T.MeshStandardMaterial({ map: t, roughness: .7, emissive: 0xffffff, emissiveMap: e, emissiveIntensity: 0 });
      litMats.push(m);
      box(w, h, d, m, p.x, h / 2, p.z, scene);
      box(w + .6, .5, d + .6, cm(0x3a3d46), p.x, h + .25, p.z, scene);
      box(3, 1.4, 2.4, cm(0x9aa0a6), p.x + 5, h + 1.2, p.z - 4, scene);
      box(w + .2, 3, d + .2, cm(0x2c2f36), p.x, 1.5, p.z, scene);
      addCollider(p.x - w / 2, p.x + w / 2, p.z - d / 2, p.z + d / 2, h);
      BLD.push([p.x, p.z, w, d]);
      made.push({ kind: 'building', x: p.x, z: p.z, w, d });
    } else {
      flat(38, 38, grassM, p.x, .035, p.z);
      flat(38, 2.4, pathM, p.x, .04, p.z); flat(2.4, 38, pathM, p.x, .041, p.z);
      for (const [dx, dz] of [[-12, -12], [12, -12], [-12, 12], [12, 12], [-15, 4], [15, -4]]) { trees.push([p.x + dx, 1.3, p.z + dz]); crowns.push([p.x + dx, 3.4, p.z + dz, n, 1.2, 1.1, 1.2]); addCollider(p.x + dx - .25, p.x + dx + .25, p.z + dz - .25, p.z + dz + .25, 3); }
      for (const [dx, dz, ry] of [[-4.5, 2.2, 0], [4.5, -2.2, Math.PI], [2.2, 4.5, Math.PI / 2], [-2.2, -4.5, -Math.PI / 2]]) benches.push([p.x + dx, .45, p.z + dz, ry]);
      for (const [dx, dz] of [[-8, 1.6], [8, -1.6], [1.6, 8], [-1.6, -8]]) lamps.push([p.x + dx, 2, p.z + dz]);
      for (const [dx, dz] of [[-6, -6], [6, 6]]) beds.push([p.x + dx, .18, p.z + dz, 0, 3, .3, 3]);
      made.push({ kind: 'park', x: p.x, z: p.z, w: 38, d: 38 });
    }
  });
  if (trees.length) {
    instanced(new T.CylinderGeometry(.18, .28, 2.6, 7), mat(0x6b4a30), trees);
    instanced(new T.IcosahedronGeometry(1.7, 1), mat(0x3f8a42, { roughness: .9 }), crowns);
    instanced(new T.BoxGeometry(1.9, .18, .6), mat(0x8a5a34, { roughness: .7 }), benches);
    instanced(new T.CylinderGeometry(.06, .08, 4, 6), mat(0x2a2c33, { metalness: .6, roughness: .4 }), lamps);
    instanced(new T.SphereGeometry(.28, 10, 8), lit(0xfff1c8), lamps.map(([x, , z]) => [x, 4.1, z]), false);
    instanced(new T.BoxGeometry(1, 1, 1), mat(0xe85d75, { roughness: .8 }), beds, false);
  }
  /* 4. on the map */
  if (made.length) {
    const _drawCityCF = drawCity;
    drawCity = (g, s) => {
      _drawCityCF(g, s);
      for (const m of made) { g.fillStyle = m.kind === 'park' ? '#4f8a4a' : '#5a606e'; g.fillRect(m.x - m.w / 2, m.z - m.d / 2, m.w, m.d); }
    };
  }
  /* the new buildings light their windows at night */
  if (litMats.length) daemon('cityfill-lights', 2, () => { const k = clamp((darkness() - .25) * 2, 0, 1) * .9; for (const m of litMats) m.emissiveIntensity = k; });
  window.__cityFill = made;
} catch (e) { console.error('city-fill: this feature failed to start and is off', e); }
