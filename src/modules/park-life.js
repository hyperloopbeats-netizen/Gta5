/* ---------- Park life: courts, a cafe, more green, paths, benches and lights ----------
   Beside every park (the city's park blocks and the parks in the open lots)
   this adds, where there is free ground next to it:
     - a fenced tennis court with lines and a net,
     - a basketball court with two hoops,
     - a park cafe with an awning, a counter, tables, chairs and umbrellas
       (stand at the counter to buy a coffee),
     - an extra lawn with a path loop, flower beds and benches.
   Inside every park: a path loop, benches along the paths and lamp posts.
   All the new lamps turn on at dusk and off in the morning, with a soft
   pool of light on the ground under each one.
   Everything is drawn with one instanced mesh per material, so it costs
   only a few draw calls however many parks there are. */
try {
  const root = new T.Group(); root.name = 'park-life'; scene.add(root);
  const M = {
    tennis: mat(0x2f7d5b, { roughness: .9 }), tennisOut: mat(0x3a5f8f, { roughness: .9 }), hoop: mat(0xc0552c, { roughness: .85 }),
    line: mat(0xf4f4f0, { roughness: .8 }), post: mat(0x2a2d33, { metalness: .6, roughness: .4 }),
    fence: new T.MeshStandardMaterial({ color: 0x3a4048, metalness: .5, roughness: .5, transparent: true, opacity: .35, depthWrite: false }),
    net: new T.MeshStandardMaterial({ color: 0xf2f2f2, transparent: true, opacity: .6, depthWrite: false }),
    board: mat(0xf4f4f0), rim: mat(0xff6a1a, { metalness: .4, roughness: .4 }),
    wood: mat(0x8a5a34, { roughness: .7 }), steel: mat(0x2a2c33, { metalness: .6, roughness: .4 }),
    grass: mat(0x4e8f47, { roughness: .95 }), path: mat(0xcfc6b2, { roughness: .9 }),
    cafe: mat(0xf1e6d2, { roughness: .8 }), cafeDark: mat(0x3b2f2a, { roughness: .7 }), glass: mat(0x2b4a5e, { metalness: .4, roughness: .2 }),
    awnA: mat(0x2f8f6a), awnB: mat(0xf4f1e8), table: mat(0xe9e6df, { roughness: .6 }), chair: mat(0x3a6f8f, { roughness: .6 }),
    umbA: mat(0xd6453d), umbB: mat(0xf2c14e), bed: mat(0xe85d75, { roughness: .8 }), bed2: mat(0xf2c14e, { roughness: .8 }), leaf: mat(0x3f8a42, { roughness: .9 }),
    lamp: new T.MeshStandardMaterial({ color: 0xfff1c8, emissive: 0xffe2a0, emissiveIntensity: 0, roughness: .4 }),
  };
  const BOX = {}, CYL = {};
  const B = (x, y, z, w, h, d, m, ry = 0) => (BOX[m] || (BOX[m] = [])).push([x, y, z, w, h, d, ry]);
  const C = (x, y, z, r, h, m) => (CYL[m] || (CYL[m] = [])).push([x, y, z, r, h]);
  const solid = (x0, x1, z0, z1, h) => addCollider(Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1), h);

  /* ---------- where the parks are ---------- */
  const parks = [];
  if (typeof PARKS !== 'undefined') for (const k of PARKS) { const [i, j] = k.split(',').map(Number); const s = CELL - ROAD - WALK * 2; parks.push({ x: blockC(i), z: blockC(j), w: s, d: s, core: true }); }
  for (const m of window.__cityFill || []) if (m.kind === 'park') parks.push({ x: m.x, z: m.z, w: m.w, d: m.d });
  const used = parks.map(p => ({ x0: p.x - p.w / 2, x1: p.x + p.w / 2, z0: p.z - p.d / 2, z1: p.z + p.d / 2 }));
  for (const m of window.__cityFill || []) if (m.kind !== 'park') used.push({ x0: m.x - m.w / 2 - 2, x1: m.x + m.w / 2 + 2, z0: m.z - m.d / 2 - 2, z1: m.z + m.d / 2 + 2 });
  if (typeof HM !== 'undefined' && HM.lot) used.push({ x0: HM.lot.x0 - 6, x1: HM.lot.x1 + 6, z0: HM.lot.z0 - 6, z1: HM.lot.z1 + 6 });
  const placed = [];
  const overlaps = r => used.some(u => r.x0 < u.x1 && r.x1 > u.x0 && r.z0 < u.z1 && r.z1 > u.z0);
  const groundOK = (x, z) => z > -EDGE + 6 && z < EDGE + 30 && Math.abs(x) < XW + 230 && !onRoad(x, z) && freeSpot(x, z, .7);
  function fits(r) {
    if (overlaps(r)) return false;
    for (let x = r.x0; x <= r.x1 + .01; x += 2) for (let z = r.z0; z <= r.z1 + .01; z += 2) if (!groundOK(x, z)) return false;
    return true;
  }
  /* a free rectangle of size w x d next to a park, on any of its four sides */
  function besidePark(p, w, d) {
    const gap = 3;
    const opts = [
      [p.x, p.z - p.d / 2 - gap - d / 2], [p.x, p.z + p.d / 2 + gap + d / 2], [p.x - p.w / 2 - gap - w / 2, p.z], [p.x + p.w / 2 + gap + w / 2, p.z],
      [p.x - p.w / 4, p.z - p.d / 2 - gap - d / 2], [p.x + p.w / 4, p.z - p.d / 2 - gap - d / 2], [p.x - p.w / 4, p.z + p.d / 2 + gap + d / 2], [p.x + p.w / 4, p.z + p.d / 2 + gap + d / 2],
      [p.x - p.w / 2 - gap - w / 2, p.z - p.d / 4], [p.x - p.w / 2 - gap - w / 2, p.z + p.d / 4], [p.x + p.w / 2 + gap + w / 2, p.z - p.d / 4], [p.x + p.w / 2 + gap + w / 2, p.z + p.d / 4],
    ];
    for (const [cx, cz] of opts) for (const rot of [false, true]) {
      const ww = rot ? d : w, dd = rot ? w : d, r = { x0: cx - ww / 2, x1: cx + ww / 2, z0: cz - dd / 2, z1: cz + dd / 2 };
      if (fits(r)) { used.push({ x0: r.x0 - 1, x1: r.x1 + 1, z0: r.z0 - 1, z1: r.z1 + 1 }); placed.push(r); return { x: cx, z: cz, rot }; }
    }
    return null;
  }

  /* ---------- lamps that light up at night ---------- */
  const lampsAt = [];
  const lampPost = (x, z) => { C(x, 2, z, .07, 4, 'steel'); B(x, 4.05, z, .5, .12, .5, 'steel'); B(x, 3.9, z, .34, .22, .34, 'lamp'); solid(x - .15, x + .15, z - .15, z + .15, 3); lampsAt.push([x, z]); };
  const bench = (x, z, ry) => {
    const c = Math.cos(ry), s = Math.sin(ry);
    B(x, .45, z, 1.9, .1, .5, 'wood', ry); B(x - s * .22, .75, z - c * .22, 1.9, .4, .08, 'wood', ry);
    for (const e of [-.8, .8]) B(x + c * e, .22, z - s * e, .08, .44, .45, 'steel', ry);
    solid(x - .6, x + .6, z - .6, z + .6, .6);
  };

  /* ---------- inside every park: a path loop, benches and lamps ---------- */
  for (const p of parks) {
    const r = Math.min(p.w, p.d) / 2 - 4;
    for (const [w, d, dx, dz] of [[r * 2, 1.8, 0, -r], [r * 2, 1.8, 0, r], [1.8, r * 2, -r, 0], [1.8, r * 2, r, 0]]) flat(w, d, M.path, p.x + dx, .043, p.z + dz);
    for (const [dx, dz, ry] of [[-r * .5, -r + 1.6, 0], [r * .5, r - 1.6, Math.PI], [-r + 1.6, r * .5, Math.PI / 2], [r - 1.6, -r * .5, -Math.PI / 2]]) if (freeSpot(p.x + dx, p.z + dz, .6)) bench(p.x + dx, p.z + dz, ry);
    for (const [dx, dz] of [[-r, -r], [r, -r], [-r, r], [r, r], [0, -r - 1.6], [0, r + 1.6]]) if (freeSpot(p.x + dx + 1.2, p.z + dz + 1.2, .4)) lampPost(p.x + dx + 1.2, p.z + dz + 1.2);
  }

  /* ---------- tennis ---------- */
  function tennis(x, z, rot) {
    const L = 22, W = 11, lx = rot ? L : W, lz = rot ? W : L;
    flat(lx + 2, lz + 2, M.tennisOut, x, .045, z); flat(rot ? 20 : 8.5, rot ? 8.5 : 20, M.tennis, x, .05, z);
    const ln = (w, d, dx, dz) => flat(w, d, M.line, x + dx, .056, z + dz);
    if (!rot) { ln(8.5, .08, 0, -10); ln(8.5, .08, 0, 10); ln(.08, 20, -4.25, 0); ln(.08, 20, 4.25, 0); ln(.08, 20, -3.3, 0); ln(.08, 20, 3.3, 0); ln(6.6, .08, 0, -5.5); ln(6.6, .08, 0, 5.5); ln(.08, 11, 0, 0); }
    else { ln(.08, 8.5, -10, 0); ln(.08, 8.5, 10, 0); ln(20, .08, 0, -4.25); ln(20, .08, 0, 4.25); ln(20, .08, 0, -3.3); ln(20, .08, 0, 3.3); ln(.08, 6.6, -5.5, 0); ln(.08, 6.6, 5.5, 0); ln(11, .08, 0, 0); }
    /* the net and its posts */
    if (!rot) { B(x, .5, z, 9.6, .9, .04, 'net'); B(x, .96, z, 9.6, .07, .06, 'line'); for (const e of [-4.85, 4.85]) C(x + e, .55, z, .05, 1.1, 'steel'); }
    else { B(x, .5, z, .04, .9, 9.6, 'net'); B(x, .96, z, .06, .07, 9.6, 'line'); for (const e of [-4.85, 4.85]) C(x, .55, z + e, .05, 1.1, 'steel'); }
    /* a fence all round, with a gate gap on one long side */
    const hx = lx / 2 + 1, hz = lz / 2 + 1, H = 3.2;
    const fenceRun = (x0, z0, x1, z1) => {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 3));
      for (let k = 0; k <= n; k++) C(lerp(x0, x1, k / n), H / 2, lerp(z0, z1, k / n), .05, H, 'post');
      B((x0 + x1) / 2, H / 2, (z0 + z1) / 2, Math.max(.04, Math.abs(x1 - x0)), H, Math.max(.04, Math.abs(z1 - z0)), 'fence');
      B((x0 + x1) / 2, H, (z0 + z1) / 2, Math.max(.06, Math.abs(x1 - x0)), .06, Math.max(.06, Math.abs(z1 - z0)), 'post');
      solid(Math.min(x0, x1) - .08, Math.max(x0, x1) + .08, Math.min(z0, z1) - .08, Math.max(z0, z1) + .08, H);
    };
    fenceRun(x - hx, z - hz, x + hx, z - hz); fenceRun(x - hx, z + hz, x + hx, z + hz);
    if (!rot) { fenceRun(x - hx, z - hz, x - hx, z + hz); fenceRun(x + hx, z - hz, x + hx, z - 1.5); fenceRun(x + hx, z + 1.5, x + hx, z + hz); }
    else { fenceRun(x - hx, z - hz, x - hx, z + hz); fenceRun(x + hx, z - hz, x + hx, z + hz); }
    lampPost(x - hx - .8, z - hz - .8); lampPost(x + hx + .8, z + hz + .8);
    sign('TENNIS', '#ffffff', x, 3.6, rot ? z - hz - .1 : z - hz - .1, Math.PI, 3);
  }

  /* ---------- basketball ---------- */
  function basketball(x, z, rot) {
    const L = 17, W = 9.5, lx = rot ? L : W, lz = rot ? W : L;
    flat(lx + 1.5, lz + 1.5, M.tennisOut, x, .045, z); flat(lx, lz, M.hoop, x, .05, z);
    const ln = (w, d, dx, dz) => flat(w, d, M.line, x + dx, .056, z + dz);
    ln(lx, .08, 0, -lz / 2 + .05); ln(lx, .08, 0, lz / 2 - .05); ln(.08, lz, -lx / 2 + .05, 0); ln(.08, lz, lx / 2 - .05, 0);
    if (!rot) { ln(lx, .08, 0, 0); for (const s of [-1, 1]) { ln(3.6, .08, 0, s * (lz / 2 - 4.6)); ln(.08, 4.6, -1.8, s * (lz / 2 - 2.3)); ln(.08, 4.6, 1.8, s * (lz / 2 - 2.3)); } }
    else { ln(.08, lz, 0, 0); for (const s of [-1, 1]) { ln(.08, 3.6, s * (lx / 2 - 4.6), 0); ln(4.6, .08, s * (lx / 2 - 2.3), -1.8); ln(4.6, .08, s * (lx / 2 - 2.3), 1.8); } }
    for (const s of [-1, 1]) {
      const px = rot ? x + s * (lx / 2 + .4) : x, pz = rot ? z : z + s * (lz / 2 + .4), ix = rot ? -s : 0, iz = rot ? 0 : -s;
      C(px, 1.6, pz, .09, 3.2, 'steel'); solid(px - .2, px + .2, pz - .2, pz + .2, 3);
      B(px + ix * .9, 3.05, pz + iz * .9, rot ? .08 : 1.8, 1.05, rot ? 1.8 : .08, 'board');
      B(px + ix * .45, 3, pz + iz * .45, rot ? .9 : .08, .08, rot ? .08 : .9, 'steel');
      const rx = px + ix * 1.25, rz = pz + iz * 1.25;
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; B(rx + Math.cos(a) * .23, 3.05, rz + Math.sin(a) * .23, .07, .03, .07, 'rim'); }
    }
    for (const s of [-1, 1]) bench(rot ? x + s * 3 : x + lx / 2 + 1.4, rot ? z + lz / 2 + 1.4 : z + s * 3, rot ? Math.PI : -Math.PI / 2);
    lampPost(x - lx / 2 - 1.2, z - lz / 2 - 1.2); lampPost(x + lx / 2 + 1.2, z + lz / 2 + 1.2);
  }

  /* ---------- the park cafe ---------- */
  const cafes = [];
  function cafe(x, z) {
    const w = 6, d = 3.6, h = 3.2, bz = z - 2.6;
    B(x, h / 2, bz, w, h, d, 'cafe'); B(x, h + .12, bz, w + .4, .24, d + .4, 'cafeDark'); solid(x - w / 2, x + w / 2, bz - d / 2, bz + d / 2, h);
    B(x, 1.55, bz + d / 2 + .02, w - 1.2, 1.2, .05, 'glass'); B(x, .55, bz + d / 2 + .35, w - .6, 1.1, .6, 'cafeDark');
    B(x, 1.12, bz + d / 2 + .35, w - .4, .06, .72, 'wood');
    for (let k = 0; k < 8; k++) B(x - w / 2 + .375 + k * .75, 2.78, bz + d / 2 + .85, .75, .07, 1.5, k % 2 ? 'awnB' : 'awnA');
    sign('PARK CAFE', '#ffd58a', x, 3.75, bz + d / 2 + .25, 0, 3.6);
    const barista = person(0x2f8f6a, 0x2a2d33, 0xf4f1e8); barista.position.set(x, 0, bz + d / 2 - .4); root.add(barista);
    for (const [dx, dz] of [[-2.2, 1.6], [0, 2.2], [2.2, 1.6], [-1.2, 3.8], [1.4, 3.9]]) {
      const tx = x + dx, tz = z + dz;
      C(tx, .37, tz, .04, .74, 'steel'); C(tx, .76, tz, .42, .04, 'table'); C(tx, 1.2, tz, .02, 2.4, 'steel'); C(tx, 2.3, tz, 1.1, .08, dx > 0 ? 'umbA' : 'umbB');
      for (const a of [0, Math.PI]) { const cx = tx + Math.cos(a) * .7, cz = tz + Math.sin(a) * .7; B(cx, .45, cz, .42, .05, .42, 'chair'); B(cx + Math.cos(a) * .2, .72, cz, .05, .5, .42, 'chair'); }
      solid(tx - .45, tx + .45, tz - .45, tz + .45, .8);
    }
    lampPost(x - w / 2 - 1, z + 4.6); lampPost(x + w / 2 + 1, z + 4.6);
    activity(x, bz + d / 2 + 1.4, 'Buy a coffee at the park cafe', 6, () => { if (typeof feed13 === 'function') feed13(20, 'Coffee'); banner('', 'Coffee to go', '#ffd58a', 1.4); }, 1.6);
    cafes.push({ x, z, barista });
  }

  /* ---------- an extra lawn with a path loop, flowers and benches ---------- */
  function lawn(x, z, w, d) {
    flat(w, d, M.grass, x, .035, z);
    flat(w - 4, 1.6, M.path, x, .043, z - d / 2 + 2); flat(w - 4, 1.6, M.path, x, .043, z + d / 2 - 2); flat(1.6, d - 4, M.path, x - w / 2 + 2, .044, z); flat(1.6, d - 4, M.path, x + w / 2 - 2, .044, z);
    for (const [dx, dz, m] of [[-3, -3, 'bed'], [3, 3, 'bed2'], [3, -3, 'bed'], [-3, 3, 'bed2']]) { B(x + dx, .16, z + dz, 2.4, .26, 2.4, 'wood'); B(x + dx, .34, z + dz, 2.2, .14, 2.2, m); for (let k = 0; k < 3; k++) B(x + dx + (k - 1) * .6, .5, z + dz + (k % 2 ? .4 : -.4), .3, .3, .3, 'leaf'); }
    bench(x, z - d / 2 + 3.2, 0); bench(x, z + d / 2 - 3.2, Math.PI); bench(x - w / 2 + 3.2, z, Math.PI / 2); bench(x + w / 2 - 3.2, z, -Math.PI / 2);
    lampPost(x - w / 2 + 1, z - d / 2 + 1); lampPost(x + w / 2 - 1, z + d / 2 - 1);
  }

  let courts = 0, cafesN = 0, lawns = 0;
  for (const p of parks) {
    let s = besidePark(p, 14, 25); if (s) { tennis(s.x, s.z, s.rot); courts++; }
    s = besidePark(p, 12, 19); if (s) { basketball(s.x, s.z, s.rot); courts++; }
    s = besidePark(p, 10, 12); if (s) { cafe(s.x, s.z); cafesN++; }
    s = besidePark(p, 16, 16); if (s) { lawn(s.x, s.z, 16, 16); lawns++; }
  }

  /* ---------- build the instanced meshes ---------- */
  const m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), sc = new T.Vector3(), up = new T.Vector3(0, 1, 0);
  const boxG = new T.BoxGeometry(1, 1, 1), cylG = new T.CylinderGeometry(1, 1, 1, 10);
  const build = (geo, lists, cyl) => { for (const [k, list] of Object.entries(lists)) {
    const im = new T.InstancedMesh(geo, M[k], list.length);
    list.forEach((e, n) => { if (cyl) { const [x, y, z, r, h] = e; m4.compose(v.set(x, y, z), q.identity(), sc.set(r, h, r)); } else { const [x, y, z, w, h, d, ry] = e; m4.compose(v.set(x, y, z), q.setFromAxisAngle(up, ry || 0), sc.set(w, h, d)); } im.setMatrixAt(n, m4); });
    im.castShadow = !(k === 'fence' || k === 'net' || k === 'line'); im.receiveShadow = true; root.add(im);
  } };
  build(boxG, BOX, false); build(cylG, CYL, true);

  /* the glow under and around each lamp at night */
  const glowM = new T.PointsMaterial({ color: 0xffe2a0, size: 2.6, map: Sprites.tex('flare', 3), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0, sizeAttenuation: true });
  const glowG = new T.BufferGeometry(); glowG.setAttribute('position', new T.Float32BufferAttribute(lampsAt.flatMap(([x, z]) => [x, 3.85, z]), 3));
  const glow = new T.Points(glowG, glowM); glow.frustumCulled = false; root.add(glow);
  const poolM = new T.MeshBasicMaterial({ color: 0xffd58a, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending });
  const pools = new T.InstancedMesh(new T.CircleGeometry(3.2, 20).rotateX(-Math.PI / 2), poolM, Math.max(1, lampsAt.length));
  lampsAt.forEach(([x, z], n) => pools.setMatrixAt(n, m4.compose(v.set(x, .07, z), q.identity(), sc.set(1, 1, 1))));
  pools.count = lampsAt.length; root.add(pools);

  let litK = -1;
  const stepLights = FXM.guard('park lights', () => {
    const k = clamp((darkness() - .3) * 2.6, 0, 1);   /* on at dusk, off in the morning */
    if (Math.abs(k - litK) < .02) return;
    litK = k; M.lamp.emissiveIntensity = k * 2.4; glowM.opacity = k * .85; poolM.opacity = k * .22; glow.visible = pools.visible = k > .01;
  });
  let t = 0, bt = 0;
  const _tickPL = tick;
  tick = dt => {
    _tickPL(dt);
    if ((t -= dt) <= 0) { t = .5; stepLights(); }
    bt += dt; for (const c of cafes) if (Math.abs(c.x - P.x) < 60 && Math.abs(c.z - P.z) < 60 && c.barista.arms) c.barista.arms[1].rotation.x = -.6 + Math.sin(bt * 2 + c.x) * .3;
  };

  /* on the map */
  const _drawCityPL = drawCity;
  const spotsMap = placed;
  drawCity = (g, s) => { _drawCityPL(g, s); g.fillStyle = '#6fa866'; for (const u of spotsMap) g.fillRect(u.x0, u.z0, u.x1 - u.x0, u.z1 - u.z0); };

  window.__parkLife = { parks: parks.length, courts, cafes: cafesN, lawns, lamps: lampsAt.length, placed };
} catch (e) { console.error('park-life: this feature failed to start and is off', e); }
