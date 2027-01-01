/* ================= taller trees, and groves in the empty spaces =================
   Around every park and playground, round the condo and apartment towers and through the Eastbay and
   Westpoint districts, the empty grass gets tall trees (12 to 22 m, round ones and pines), in groves.
   A tree only goes where the ground under it is open grass: never on a road, a path, a parking lot,
   a court or a yard, never in front of a door or a shop counter, and never on top of anything else.
   Their trunks are solid, so you walk round them. The groves grow in over the first seconds of play, a few
   trees at a time, so the game starts as fast as before. */
try {
  const root = new T.Group(); root.name = 'tree-areas'; scene.add(root);
  const CAP = typeof TOUCH !== 'undefined' && TOUCH ? 620 : 900;
  const trunkM = mat(0x5a3d26, { roughness: .9 }), leafs = [mat(0x2f6f32, { roughness: .9 }), mat(0x3f8a3a, { roughness: .9 }), mat(0x245a2e, { roughness: .9 }), mat(0x4f9a44, { roughness: .9 })];
  const trunk = new T.InstancedMesh(new T.CylinderGeometry(.28, .45, 1, 7).translate(0, .5, 0), trunkM, CAP);
  const cone = leafs.map(m => new T.InstancedMesh(new T.ConeGeometry(1, 1, 8).translate(0, .5, 0), m, CAP * 2));
  const ball = leafs.map(m => new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), m, CAP * 2));
  for (const im of [trunk, ...cone, ...ball]) { im.count = 0; im.castShadow = true; im.frustumCulled = false; root.add(im); }
  const cn = cone.map(() => 0), bn = ball.map(() => 0);
  const m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), s = new T.Vector3();
  const trees = [];
  function plant(x, z) {
    const h = 12 + Math.random() * 10, k = Math.floor(Math.random() * 4), pine = Math.random() < .4;
    const i = trees.length; trees.push([x, z, h]);
    trunk.setMatrixAt(i, m4.compose(v.set(x, 0, z), q, s.set(1 + h / 30, pine ? h * .5 : h * .55, 1 + h / 30))); trunk.count = trees.length; trunk.instanceMatrix.needsUpdate = true;
    if (pine) {
      const im = cone[k];
      im.setMatrixAt(cn[k]++, m4.compose(v.set(x, h * .22, z), q, s.set(h * .2, h * .5, h * .2)));
      im.setMatrixAt(cn[k]++, m4.compose(v.set(x, h * .52, z), q, s.set(h * .15, h * .48, h * .15)));
      im.count = cn[k]; im.instanceMatrix.needsUpdate = true;
    } else {
      const im = ball[k];
      im.setMatrixAt(bn[k]++, m4.compose(v.set(x, h * .62, z), q, s.set(h * .22, h * .2, h * .22)));
      im.setMatrixAt(bn[k]++, m4.compose(v.set(x + h * .06, h * .82, z - h * .05), q, s.set(h * .15, h * .14, h * .15)));
      im.count = bn[k]; im.instanceMatrix.needsUpdate = true;
    }
    addCollider(x - .35, x + .35, z - .35, z + .35, 3);
  }

  /* ---------- where to look ---------- */
  const regions = [];
  const PL = window.__parkLife;
  const parks = [];
  if (typeof PARKS !== 'undefined') for (const k of PARKS) { const [i, j] = k.split(',').map(Number), w = CELL - ROAD - WALK * 2; parks.push({ x: blockC(i), z: blockC(j), w, d: w }); }
  for (const m of window.__cityFill || []) if (m.kind === 'park') parks.push(m);
  for (const p of parks) regions.push({ x0: p.x - p.w / 2 - 16, x1: p.x + p.w / 2 + 16, z0: p.z - p.d / 2 - 16, z1: p.z + p.d / 2 + 16, kind: 'park' });
  for (const r of (PL && Array.isArray(PL.placed) ? PL.placed : [])) regions.push({ x0: r.x0 - 12, x1: r.x1 + 12, z0: r.z0 - 12, z1: r.z1 + 12, kind: 'lawn' });
  if (typeof units !== 'undefined') for (const u of units) if (u.kind === 'tower') regions.push({ x0: u.cx - u.W / 2 - 40, x1: u.cx + u.W / 2 + 40, z0: u.f - u.D / 2 - 40, z1: u.f + u.D / 2 + 40, kind: 'tower' });
  regions.push({ x0: 910, x1: 1144, z0: -268, z1: 268, kind: 'eastbay' }, { x0: -1126, x1: -910, z0: -268, z1: 268, kind: 'westpoint' });
  /* keep clear: home and its yard, the airport and the islands, and every place you can use */
  const keep = [];
  if (typeof HM !== 'undefined' && HM.lot) keep.push({ x0: HM.lot.x0 - 14, x1: HM.lot.x1 + 14, z0: HM.lot.z0 - 14, z1: HM.lot.z1 + 14 });
  const inKeep = (x, z) => keep.some(k => x > k.x0 && x < k.x1 && z > k.z0 && z < k.z1) || (typeof inAirport === 'function' && inAirport(x, z, 8)) || (typeof inSouth === 'function' && inSouth(x, z, 8));
  const nearSpot = (x, z) => typeof spots !== 'undefined' && spots.some(p => Math.abs(p.x - x) < 5 && Math.abs(p.z - z) < 5);
  const nearTree = (x, z) => trees.some(t => Math.abs(t[0] - x) < 4.6 && Math.abs(t[1] - z) < 4.6);
  /* the candidates, region by region, in a random order */
  const cands = [];
  regions.forEach((r, ri) => {
    const list = [];
    for (let x = r.x0; x < r.x1; x += 5) for (let z = r.z0; z < r.z1; z += 5) list.push([x + Math.random() * 4 - 2, z + Math.random() * 4 - 2, ri]);
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    cands.push(...list);
  });
  /* is the ground here open grass? look straight down at what is drawn */
  const rc = new T.Raycaster(), down = new T.Vector3(0, -1, 0), from = new T.Vector3(); rc.layers.enableAll(); rc.far = 90;
  /* only what is drawn over this region is looked at, and never the big batches of little things */
  let meshes = null, meshFor = -1;
  const sph = new T.Sphere(), bx = new T.Box3();
  function meshesFor(ri) {
    if (meshFor === ri) return; meshFor = ri; meshes = [];
    const r = regions[ri]; bx.min.set(r.x0 - 3, -5, r.z0 - 3); bx.max.set(r.x1 + 3, 80, r.z1 + 3);
    scene.traverse(o => {
      if (!(o.isMesh || o.isInstancedMesh) || o.isSprite || o === trunk || cone.includes(o) || ball.includes(o)) return;
      if (o.isInstancedMesh && o.count > 300) return;
      if (!o.geometry) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      sph.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
      if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); sph.copy(o.boundingSphere).applyMatrix4(o.matrixWorld); }
      if (sph.radius < 400 && bx.intersectsSphere(sph)) meshes.push(o);
    });
  }
  const col = new T.Color();
  function grassAt(x, z) {
    from.set(x, 70, z); rc.set(from, down);
    const hits = rc.intersectObjects(meshes, false);
    const h = hits.find(o => o.object.visible !== false);
    if (!h || h.point.y > .14) return false;
    const m = Array.isArray(h.object.material) ? h.object.material[0] : h.object.material;
    if (!m || !m.color) return false;
    col.copy(m.color);
    if (h.object.isInstancedMesh && h.object.instanceColor && h.instanceId !== undefined) { const c2 = new T.Color(); h.object.getColorAt(h.instanceId, c2); col.multiply(c2); }
    return col.g > col.r * 1.12 && col.g > col.b * 1.15 && col.g > .2;
  }
  let idx = 0, tried = 0;
  const grow = FXM.guard('tree areas', () => {
    if (idx >= cands.length || trees.length >= CAP) return;
    if (meshFor < 0) scene.updateMatrixWorld(true);
    const t0 = performance.now();
    while (idx < cands.length && trees.length < CAP && performance.now() - t0 < 4) {
      const [x, z, ri] = cands[idx++]; tried++;
      if (inKeep(x, z) || (typeof onRoad === 'function' && onRoad(x, z)) || nearSpot(x, z) || nearTree(x, z)) continue;
      if (typeof freeSpot === 'function' && !freeSpot(x, z, 2.2)) continue;
      if (meshFor !== ri) { meshesFor(ri); break; }
      if (!grassAt(x, z) || !grassAt(x + 1.3, z + 1.3) || !grassAt(x - 1.3, z - 1.3)) continue;
      plant(x, z);
    }
  });
  let waitT = 1.5;
  const _tickTA = tick;
  tick = dt => { _tickTA(dt); if (state === 'play' && (waitT -= dt) <= 0) grow(); };
  window.__treeAreas = { get trees() { return trees.length; }, get tried() { return tried; }, get left() { return cands.length - idx; }, regions: regions.length };
} catch (e) { console.warn('tree areas', e); }
