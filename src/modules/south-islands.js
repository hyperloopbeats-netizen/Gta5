/* ================= three more islands in the southern sea =================
   Beside the theatre island, each joined to the beach by a causeway road and to its neighbour by a bridge:
   - West: the Saltline Bus & Mail Depot. A bus garage with open bays, a bus yard of parked city buses
     (you can take one), six covered bus bays with benches and waiting passengers, a ticket kiosk and a big
     departures board. Beside it SALTLINE POST: a sorting centre with loading docks, mail trucks backed up to
     the doors, a parcel belt that keeps moving, parcel stacks and a post office counter.
   - East: the Saltline Rail Depot. A glass-roofed station hall with four platforms and trains waiting at
     them, an engine shed, signals, a ticket hall and a departures board for the Harbour Rail and the Sky Link.
   - Far east: the Saltline Superpark. A lake with a stone edge and a footbridge, a path all the way round and
     paths out to the entrances, street lamps, benches, groves of tall trees, a big flower garden, a fountain
     and a bandstand. Park workers walk the paths sweeping up litter and planting flowers in the beds.
   Traffic: buses, mail vans and cars run along the island road from the west causeway to the park, over the
   bridges and past the theatre, in both directions. They stop for you and for each other, and you can take
   any of them. Departure boards show the next buses and trains with their times, platforms and status.
   Everything is boxes drawn in a few batches, and far away it is all hidden, to stay light on phones. */
try {
  const root = new T.Group(); root.name = 'south-islands'; scene.add(root);
  const Z0 = EDGE + 170, Z1 = EDGE + 455;
  const LI = { x0: -520, x1: -260, z0: Z0, z1: Z1 }, RI = { x0: 260, x1: 520, z0: Z0, z1: Z1 }, PK = { x0: 560, x1: 880, z0: Z0, z1: Z1 + 5 };
  const BRZ = EDGE + 298;                                   /* the bridges and the island road run along this line */
  const CW = [[-318, -302], [302, 318], [730, 746]];        /* causeways from the beach */
  const BEACH = EDGE + 30;
  const links = [
    ...CW.map(([a, b]) => ({ x0: a, x1: b, z0: BEACH, z1: Z0 + 2 })),
    { x0: LI.x1 - 2, x1: -228, z0: BRZ - 8, z1: BRZ + 8 }, { x0: 228, x1: RI.x0 + 2, z0: BRZ - 8, z1: BRZ + 8 }, { x0: RI.x1 - 2, x1: PK.x0 + 2, z0: BRZ - 8, z1: BRZ + 8 },
  ];
  SOUTH_BOX.push(LI, RI, PK, ...links);
  const std = (c, o = {}) => mat(c, Object.assign({ roughness: .8 }, o));
  const M = {
    land: std(0x667a58, { roughness: 1 }), grass: std(0x4f8a44, { roughness: 1 }), grass2: std(0x5c9a4c, { roughness: 1 }), paving: std(0xcfc8ba), path: std(0xd9c9a4),
    asphalt: std(0x34373e, { roughness: .95 }), line: std(0xf4f4f0), yellow: std(0xf2c14e), curb: std(0xa8a39a), deck: std(0x8e8a83), rail: std(0xc9ced6, { metalness: .6, roughness: .35 }),
    concrete: std(0xb9b4aa), steel: std(0x59606b, { metalness: .6, roughness: .4 }), roofD: std(0x2a2f38), glass: new T.MeshStandardMaterial({ color: 0x8fc2dd, metalness: .4, roughness: .1, transparent: true, opacity: .35, depthWrite: false }),
    busWall: std(0x1f6f8b), busTrim: std(0xf2c14e), post: std(0xc8262e), postDark: std(0x7e141b), white: std(0xf4f1ea), dock: std(0x2b2e35), rubber: std(0x16171a),
    parcel: std(0xc79a63), parcel2: std(0xa87d4a), belt: std(0x202226), station: std(0xe6e0d4), stationTrim: std(0x2d4f7a), brick: std(0x9b4d3a),
    sleeper: std(0x5a4636), ballast: std(0x77726b), trunk: std(0x5a3d26), leaf: std(0x2f6f32), leaf2: std(0x3f8a3a), leaf3: std(0x266036), water: new T.MeshStandardMaterial({ color: 0x2f7fa3, metalness: .2, roughness: .08, transparent: true, opacity: .85 }),
    sand: std(0xe0cc98), stone: std(0x9c978e), bench: std(0x7b5230), pole: std(0x2d333c, { metalness: .6, roughness: .4 }), lampG: new T.MeshBasicMaterial({ color: 0xfff1c8 }),
    f1: std(0xe8556a), f2: std(0xf2c14e), f3: std(0x9b6bd1), f4: std(0xf4f1ea), f5: std(0xff8a3d), shelter: std(0x3a4a5a, { metalness: .4, roughness: .4 }),
    signal: std(0x1a1c20), green: new T.MeshBasicMaterial({ color: 0x3fe06a }), red: new T.MeshBasicMaterial({ color: 0xff3a3a }), led: new T.MeshBasicMaterial({ color: 0x3fe0c5 }),
  };
  const CAST = new Set(['busWall', 'post', 'station', 'brick', 'concrete', 'trunk', 'leaf', 'leaf2', 'leaf3']);
  function flush(BOX, parent) {
    const geo = new T.BoxGeometry(1, 1, 1), m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), sc = new T.Vector3(), up = new T.Vector3(0, 1, 0);
    const out = {};
    for (const [k, list] of Object.entries(BOX)) {
      const im = new T.InstancedMesh(geo, M[k], list.length);
      list.forEach(([x, y, z, w, h, d, ry], n) => im.setMatrixAt(n, m4.compose(v.set(x, y, z), q.setFromAxisAngle(up, ry || 0), sc.set(w, h, d))));
      im.computeBoundingSphere(); im.castShadow = CAST.has(k); im.receiveShadow = true; parent.add(im); out[k] = im;
    }
    return out;
  }
  const BOX = {};
  const B = (x0, x1, z0, z1, y0, y1, m, solid) => {
    (BOX[m] || (BOX[m] = [])).push([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), 0]);
    if (solid) addCollider(Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1), y1);
  };
  /* a box turned by ry about its centre (no collider) */
  const BR = (x, y, z, w, h, d, ry, m) => (BOX[m] || (BOX[m] = [])).push([x, y, z, w, h, d, ry]);
  const solidPost = (x, z, r, h) => addCollider(x - r, x + r, z - r, z + r, h);

  /* ---------- land, edges, causeways and bridges ---------- */
  for (const L of [LI, RI, PK]) { const g = box(L.x1 - L.x0, 4, L.z1 - L.z0, M.land, (L.x0 + L.x1) / 2, -2.01, (L.z0 + L.z1) / 2, root); g.receiveShadow = true; }
  /* sea walls round each island, open where a causeway or bridge comes in */
  function edge(L, gaps) {
    const run = (a, b, fixed, along) => {
      const cuts = gaps.filter(g => g.along === along && Math.abs(g.fixed - fixed) < 1).sort((p, q) => p.a - q.a);
      let s = a;
      for (const g of cuts) { if (g.a > s) seg(s, g.a); s = Math.max(s, g.b); }
      if (s < b) seg(s, b);
      function seg(u, v) { if (along === 'x') B(u, v, fixed - .3, fixed + .3, 0, .9, 'curb', true); else B(fixed - .3, fixed + .3, u, v, 0, .9, 'curb', true); }
    };
    run(L.x0, L.x1, L.z0, 'x'); run(L.x0, L.x1, L.z1, 'x'); run(L.z0, L.z1, L.x0, 'z'); run(L.z0, L.z1, L.x1, 'z');
  }
  const gapsFor = L => {
    const g = [];
    for (const [a, b] of CW) if (a > L.x0 && b < L.x1) g.push({ along: 'x', fixed: L.z0, a: a - .5, b: b + .5 });
    for (const x of [L.x0, L.x1]) g.push({ along: 'z', fixed: x, a: BRZ - 8, b: BRZ + 8 });
    const mid = (L.x0 + L.x1) / 2; g.push({ along: 'x', fixed: L.z1, a: mid - 4, b: mid + 4 });     /* the pier out to the Harbour Rail */
    return g;
  };
  for (const L of [LI, RI, PK]) edge(L, gapsFor(L));
  for (const [a, b] of CW) {
    B(a - 1, b + 1, BEACH, Z0, -4, -.02, 'deck');
    B(a, b, BEACH, Z0, -.02, .03, 'asphalt');
    for (let z = BEACH + 2; z < Z0; z += 6) B((a + b) / 2 - .12, (a + b) / 2 + .12, z, z + 3, .03, .05, 'line');
    for (const x of [a - .6, b + .6]) { B(x - .12, x + .12, BEACH + 4, Z0, 0, 1.1, 'rail', true); for (let z = BEACH + 4; z < Z0; z += 4) B(x - .1, x + .1, z - .1, z + .1, 0, 1.1, 'rail'); }
  }
  for (const L of links.slice(3)) {
    B(L.x0, L.x1, L.z0 - 1, L.z1 + 1, -4, -.02, 'deck'); B(L.x0, L.x1, L.z0 + 1, L.z1 - 1, -.02, .03, 'asphalt');
    for (let x = L.x0 + 1; x < L.x1 - 2; x += 6) B(x, x + 3, BRZ - .12, BRZ + .12, .03, .05, 'line');
    for (const z of [L.z0 + .4, L.z1 - .4]) B(L.x0 + 2, L.x1 - 2, z - .12, z + .12, 0, 1.1, 'rail', true);
  }
  /* the island road: from the west causeway, over the bridges, to the park's causeway */
  const ROAD = [];
  function road(x0, x1, z0, z1) { B(x0, x1, z0, z1, .005, .035, 'asphalt'); ROAD.push({ x0, x1, z0, z1 }); }
  for (const L of [LI, RI, PK]) road(L.x0 + 1, L.x1 - 1, BRZ - 7, BRZ + 7);
  for (const [a, b] of CW) { const L = [LI, RI, PK].find(L => a > L.x0 && b < L.x1); road(a, b, L.z0, BRZ - 7); }
  for (const L of [LI, RI, PK]) for (let x = L.x0 + 4; x < L.x1 - 4; x += 6) B(x, x + 3, BRZ - .12, BRZ + .12, .035, .05, 'line');

  /* ---------- departure boards ---------- */
  const boards = [];
  function board(x, y, z, ry, w, title, rows) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace || tex.colorSpace;
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; root.add(g);
    const frame = new T.Mesh(new T.BoxGeometry(w + .3, w / 2 + .3, .25), M.roofD); g.add(frame);
    const face = new T.Mesh(new T.PlaneGeometry(w, w / 2), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); face.position.z = .13; g.add(face);
    const back = face.clone(); back.rotation.y = Math.PI; back.position.z = -.13; g.add(back);
    boards.push({ cv, tex, title, rows, g, last: -1 });
  }
  const hhmm = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  function drawBoard(b) {
    const g = b.cv.getContext('2d'), now = typeof clock === 'number' ? clock : 720;
    g.fillStyle = '#0b0f1a'; g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#ffd23f'; g.font = '700 26px monospace'; g.fillText(b.title, 16, 34); g.fillStyle = '#9fb3c8'; g.font = '700 22px monospace'; g.fillText(hhmm(now), 420, 34);
    g.fillStyle = '#243049'; g.fillRect(12, 44, 488, 2);
    g.font = '600 17px monospace'; g.fillStyle = '#7f93aa'; g.fillText('TIME   DESTINATION          PLAT  STATUS', 16, 66);
    b.rows(now).slice(0, 6).forEach((r, i) => {
      const y = 94 + i * 28;
      g.fillStyle = i % 2 ? '#0f1524' : '#121a2c'; g.fillRect(12, y - 20, 488, 26);
      g.fillStyle = '#ffffff'; g.font = '600 18px monospace'; g.fillText(hhmm(r[0]), 16, y); g.fillText(r[1].slice(0, 20).padEnd(20, ' '), 90, y); g.fillText(String(r[2]), 340, y);
      g.fillStyle = r[3] === 'Boarding' ? '#3fe06a' : r[3] === 'Delayed' ? '#ff7a45' : '#3fe0c5'; g.fillText(r[3], 392, y);
    });
    b.tex.needsUpdate = true;
  }
  /* timetables that roll forward with the clock */
  const timetable = (dests, every, plat, seed) => now => {
    const out = [], first = Math.floor(now / every) * every;
    for (let k = 0; out.length < 6; k++) {
      const t = first + k * every + (seed % every);
      if (t < now - 1) continue;
      const i = Math.floor(t / every + seed), late = (i * 7 + seed) % 11 === 0;
      out.push([t + (late ? 6 : 0), dests[i % dests.length], plat(i), t - now < 3 ? 'Boarding' : late ? 'Delayed' : 'On time']);
    }
    return out;
  };

  /* ---------- people standing about (shared, cheap) ---------- */
  const standers = [];
  function folk(x, z, yaw, shirt) {
    try { const p = person(shirt || pick([0xe85d75, 0x3fa7d6, 0xf2b134, 0x6bbf59, 0xf4f1e8, 0x9b6bd1, 0x2d3142]), pick([0x22232a, 0x3a3f4a, 0x4a3828, 0x1d2b48]), pick([0x111111, 0x6b3fa0, 0xc8262e]));
      p.position.set(x, 0, z); p.rotation.y = yaw; root.add(p); standers.push({ m: p, t: Math.random() * 6 }); } catch (e) {}
  }

  /* ===================== WEST: Bus & Mail Depot ===================== */
  const real = [];
  const tryCar = (type, x, z, yaw, color) => { try { if (typeof TYPES === 'undefined' || !TYPES[type]) return null; const c = makeCar(type, x, z, yaw, color); c.keep = true; c.driver = null; c.ai = null; c.vx = c.vz = 0; real.push(c); return c; } catch (e) { return null; } };
  {
    /* bus garage */
    const gx0 = LI.x0 + 20, gx1 = LI.x0 + 110, gz0 = BRZ + 40, gz1 = BRZ + 100;
    B(gx0, gx0 + 1, gz0, gz1, 0, 14, 'busWall', true); B(gx1 - 1, gx1, gz0, gz1, 0, 14, 'busWall', true); B(gx0, gx1, gz1 - 1, gz1, 0, 14, 'busWall', true);
    B(gx0, gx1, gz0, gz0 + 1, 9, 14, 'busWall');
    for (let x = gx0; x <= gx1; x += 15) B(x - .5, x + .5, gz0, gz0 + 1, 0, 9, 'busTrim', true);
    B(gx0 - 1, gx1 + 1, gz0 - 1, gz1 + 1, 14, 14.6, 'roofD');
    B(gx0 + 1, gx1 - 1, gz0 + 1, gz1 - 1, .01, .04, 'concrete');
    sign('SALTLINE BUS DEPOT', '#3fe0c5', (gx0 + gx1) / 2, 11.5, gz0 - .2, Math.PI, 30);
    for (let k = 0; k < 6; k++) tryCar('citybus', gx0 + 7.5 + k * 15, gz0 + 22, Math.PI, pick([0x1f9fb0, 0x1f9fb0, 0xf2a134]));
    /* bus yard in front */
    B(gx0, gx1, BRZ + 8, gz0 - 1, .01, .04, 'asphalt');
    for (let x = gx0 + 2; x < gx1 - 4; x += 5) B(x, x + .14, BRZ + 12, BRZ + 24, .04, .06, 'line');
    for (let k = 0; k < 8; k += 2) tryCar('citybus', gx0 + 4.5 + k * 5, BRZ + 18, 0);
    /* bus bays with shelters, along the road */
    for (let k = 0; k < 6; k++) {
      const x = LI.x0 + 130 + k * 20, z = BRZ - 14;
      B(x - 7, x + 7, z - 3, z + 3, .04, .2, 'paving');
      B(x - 5, x - 4.8, z + 1.6, z + 1.8, 0, 2.8, 'shelter', true); B(x + 4.8, x + 5, z + 1.6, z + 1.8, 0, 2.8, 'shelter', true);
      B(x - 5.2, x + 5.2, z - .2, z + 2.4, 2.8, 3, 'shelter'); B(x - 5, x + 5, z + 1.9, z + 2, .6, 2.8, 'glass');
      B(x - 3, x + 3, z + 1, z + 1.5, .2, .62, 'bench', true);
      sign('BAY ' + (k + 1), '#ffd23f', x, 3.4, z - .3, Math.PI, 3);
      if (k % 2 === 0) folk(x - 2 + Math.random() * 4, z, Math.PI);
    }
    board(LI.x0 + 180, 5.2, BRZ - 22, Math.PI, 8, 'BUS DEPARTURES', timetable(['Saltline Grand', 'Boardwalk', 'Rail Depot', 'Superpark', 'Calder Hills', 'Harbour Central', 'Airport', 'West Medical'], 6, i => 'B' + (1 + i % 6), 3));
    B(LI.x0 + 179.8, LI.x0 + 180.2, BRZ - 22.2, BRZ - 21.8, 0, 3, 'pole', true);
    /* ticket kiosk */
    B(LI.x0 + 120, LI.x0 + 126, BRZ - 26, BRZ - 20, 0, 3.2, 'busWall', true); B(LI.x0 + 119.5, LI.x0 + 126.5, BRZ - 26.5, BRZ - 19.5, 3.2, 3.5, 'busTrim');
    activity(LI.x0 + 123, BRZ - 18, 'Buy a bus day pass', 6, () => banner('Bus pass', 'Good for every bus today', '#3fe0c5', 2), 2);

    /* SALTLINE POST: the sorting centre */
    const px0 = LI.x0 + 130, px1 = LI.x1 - 14, pz0 = BRZ + 44, pz1 = BRZ + 104;
    B(px0, px0 + 1, pz0, pz1, 0, 12, 'white', true); B(px1 - 1, px1, pz0, pz1, 0, 12, 'white', true); B(px0, px1, pz1 - 1, pz1, 0, 12, 'white', true);
    B(px0, px1, pz0, pz0 + 1, 7, 12, 'white'); B(px0, px1, pz0 - .1, pz0 + 1.1, 10, 11, 'post');
    B(px0 - 1, px1 + 1, pz0 - 1, pz1 + 1, 12, 12.6, 'roofD');
    sign('SALTLINE POST', '#ff5a5a', (px0 + px1) / 2, 14, pz0 - .3, Math.PI, 24);
    const doors = [];
    for (let x = px0 + 8; x < px1 - 6; x += 12) {
      B(x - 4, x + 4, pz0 - .1, pz0 + .9, 0, 7, 'dock');
      B(x - 4.5, x + 4.5, pz0 - 2.2, pz0, 0, 1.2, 'concrete', true); B(x - 4.6, x - 4.2, pz0 - 2.4, pz0 - 2.2, .2, 1.2, 'rubber'); B(x + 4.2, x + 4.6, pz0 - 2.4, pz0 - 2.2, .2, 1.2, 'rubber');
      doors.push(x);
    }
    for (let i = 0; i < doors.length; i++) if (i % 2 === 0) tryCar('boxtruck', doors[i], pz0 - 6.5, Math.PI, 0xc8262e);
    for (let i = 0; i < doors.length; i++) if (i % 2 === 1) for (let k = 0; k < 6; k++) B(doors[i] - 2 + (k % 3) * 1.4, doors[i] - 2 + (k % 3) * 1.4 + 1.1, pz0 - 2 + Math.floor(k / 3) * 1.1, pz0 - 2 + Math.floor(k / 3) * 1.1 + 1, 1.2, 2.1, k % 2 ? 'parcel' : 'parcel2');
    /* the parcel belt inside, with parcels that keep moving */
    B(px0 + 6, px1 - 6, pz0 + 20, pz0 + 22, 0, .9, 'belt', true);
    for (let x = px0 + 6; x < px1 - 6; x += 6) B(x - .1, x + .1, pz0 + 19.8, pz0 + 22.2, 0, .9, 'steel');
    B(px0 + 2, px0 + 30, pz0 + 30, pz0 + 50, .01, .04, 'concrete');
    for (let k = 0; k < 24; k++) B(px0 + 4 + (k % 6) * 4, px0 + 7 + (k % 6) * 4, pz0 + 32 + Math.floor(k / 6) * 4, pz0 + 35 + Math.floor(k / 6) * 4, 0, 1 + (k % 3) * .6, k % 2 ? 'parcel' : 'parcel2', true);
    const beltN = 26, beltIm = new T.InstancedMesh(new T.BoxGeometry(.9, .6, .7), M.parcel, beltN); root.add(beltIm); beltIm.frustumCulled = false;
    window.__postBelt = { im: beltIm, x0: px0 + 7, x1: px1 - 7, z: pz0 + 21, n: beltN };
    /* the post office counter and mailboxes on the street side */
    const ox = px1 - 30, oz = BRZ + 12;
    B(ox - 10, ox + 10, oz + 2, oz + 14, 0, 5, 'post', true); B(ox - 10.5, ox + 10.5, oz + 1.5, oz + 14.5, 5, 5.4, 'postDark'); B(ox - 3, ox + 3, oz + 1.9, oz + 2.1, 0, 3, 'glass');
    sign('POST OFFICE', '#ffffff', ox, 4.2, oz + 1.6, Math.PI, 10);
    activity(ox, oz - .5, 'Send a parcel', 12, () => banner('Saltline Post', 'Parcel on its way, delivered tomorrow', '#ff5a5a', 2.2), 2);
    for (let k = 0; k < 4; k++) { const x = ox - 14 + k * 1.2; B(x - .4, x + .4, oz - 2, oz - 1.2, 0, 1.3, 'post', true); }
    board(ox + 14, 4.5, oz - 1, Math.PI, 6, 'MAIL VAN ROUNDS', timetable(['Calder Hills', 'Harbour Central', 'Boardwalk', 'Eastbay', 'Westpoint', 'Airport cargo'], 15, i => 'D' + (1 + i % 5), 7));
    B(ox + 13.8, ox + 14.2, oz - 1.2, oz - .8, 0, 2, 'pole', true);
  }

  /* ===================== EAST: Rail Depot ===================== */
  const TRACKX = [];
  {
    const hx0 = RI.x0 + 40, hx1 = RI.x0 + 150, hz0 = BRZ + 24, hz1 = RI.z1 - 8;
    /* the station hall: brick ends, steel ribs and a glass roof over four platforms */
    B(hx0, hx1, hz0, hz0 + 2, 0, 18, 'brick'); B(hx0, hx1, hz0 - .1, hz0 + 2.1, 16, 18, 'stationTrim');
    for (const x of [hx0, hx1]) B(x - 1, x + 1, hz0, hz1, 0, 4, 'brick', true);
    for (let z = hz0 + 8; z < hz1; z += 12) { B(hx0, hx0 + 1, z, z + .8, 4, 16, 'steel'); B(hx1 - 1, hx1, z, z + .8, 4, 16, 'steel'); B(hx0, hx1, z, z + .8, 16, 17, 'steel'); }
    B(hx0, hx1, hz0 + 2, hz1, 17, 17.2, 'glass');
    sign('SALTLINE RAIL DEPOT', '#ffd23f', (hx0 + hx1) / 2, 13, hz0 - .3, Math.PI, 40);
    /* entrance doors through the brick front */
    for (let k = 0; k < 4; k++) { const x = hx0 + 20 + k * 24; B(x - 3, x + 3, hz0 - .2, hz0 + 2.2, 0, 5, 'glass'); }
    { let a = hx0; for (let k = 0; k < 4; k++) { const d = hx0 + 20 + k * 24; addCollider(a, d - 3, hz0, hz0 + 2, 18); a = d + 3; } addCollider(a, hx1, hz0, hz0 + 2, 18); }
    /* concourse, then the platforms and the tracks */
    B(hx0 + 1, hx1 - 1, hz0 + 2, hz0 + 16, .01, .05, 'paving');
    const plats = 4, lane = (hx1 - hx0 - 2) / plats;
    for (let k = 0; k < plats; k++) {
      const c = hx0 + 1 + lane * (k + .5), pw = 6;
      B(c - pw / 2, c + pw / 2, hz0 + 16, hz1, 0, .22, 'concrete');
      B(c - pw / 2, c - pw / 2 + .3, hz0 + 16, hz1, .22, .24, 'yellow'); B(c + pw / 2 - .3, c + pw / 2, hz0 + 16, hz1, .22, .24, 'yellow');
      for (const tx of [c - pw / 2 - 3.2, c + pw / 2 + 3.2]) { if (tx < hx0 + 2 || tx > hx1 - 2) continue; TRACKX.push(tx); }
      sign('PLATFORM ' + (k + 1), '#ffffff', c, 5.5, hz0 + 17, Math.PI, 5);
      for (let z = hz0 + 26; z < hz1 - 4; z += 20) { B(c - .6, c + .6, z - 1.2, z + 1.2, .22, .67, 'bench'); folk(c + (Math.random() - .5) * 3, z + 3, Math.random() * 6); }
    }
    board((hx0 + hx1) / 2, 7, hz0 + 10, Math.PI, 10, 'TRAIN DEPARTURES', timetable(['Harbour Rail: Airport', 'Harbour Rail: Westpoint', 'Sky Link: Boardwalk', 'Harbour Rail: Eastbay', 'Sky Link: Saltline Grand', 'Harbour Rail: Factory Isles', 'Sky Link: Bus & Mail'], 5, i => 1 + i % 4, 2));
    activity((hx0 + hx1) / 2, hz0 + 6, 'Buy a rail ticket', 8, () => banner('Rail ticket', 'Good on the Harbour Rail and the Sky Link today', '#ffd23f', 2.4), 2.5);
    /* the engine shed */
    const sx0 = hx1 + 14, sx1 = RI.x1 - 12;
    B(sx0, sx1, hz0 + 40, hz0 + 42, 0, 12, 'brick', true); B(sx0, sx0 + 1.5, hz0 + 40, hz1, 0, 12, 'brick', true); B(sx1 - 1.5, sx1, hz0 + 40, hz1, 0, 12, 'brick', true);
    B(sx0 - 1, sx1 + 1, hz0 + 39, hz1 + 1, 12, 12.8, 'roofD');
    sign('ENGINE SHED', '#ffd23f', (sx0 + sx1) / 2, 9, hz0 + 39.7, Math.PI, 16);
    for (let x = sx0 + 8; x < sx1 - 6; x += 12) TRACKX.push(x);
    /* tracks: sleepers, ballast and rails, out of the back of the hall to the Harbour Rail */
    for (const tx of TRACKX) {
      const z0 = tx > hx1 ? hz0 + 42 : hz0 + 16;
      B(tx - 1.6, tx + 1.6, z0, RI.z1 + 40, -.2, .05, 'ballast'); B(tx - 1.8, tx + 1.8, RI.z1, RI.z1 + 40, -4, -.2, 'deck');
      for (let z = z0; z < RI.z1 + 40; z += 1.2) B(tx - 1.3, tx + 1.3, z, z + .3, .05, .18, 'sleeper');
      for (const e of [-.72, .72]) B(tx + e - .05, tx + e + .05, z0, RI.z1 + 40, .18, .32, 'rail');
    }
    /* signals at the platform ends */
    const sigs = [];
    for (const tx of TRACKX.slice(0, 8)) { B(tx + 1.8, tx + 2, hz1 - 2, hz1 - 1.8, 0, 4, 'signal', true); const m = box(.35, .35, .12, M.red, tx + 1.9, 4.2, hz1 - 2.1, root); sigs.push(m); }
    window.__railSignals = sigs;
    /* a train waiting at each platform, and locomotives in the shed (made the Skyline's way) */
    const parked = [];
    if (typeof coach === 'function') {
      for (const tx of TRACKX) {
        const inShed = tx > hx1, n = inShed ? 2 : 5;
        for (let i = 0; i < n; i++) { const g = coach(i === 0 ? 1 : i === n - 1 ? -1 : 0); g.position.set(tx, .45, (inShed ? hz0 + 52 : hz0 + 26) + i * 9.9); g.rotation.y = 0; root.attach(g); parked.push(g); }
      }
    }
    window.__railParked = parked.length;
  }

  /* ===================== FAR EAST: the Superpark ===================== */
  const park = { cx: (PK.x0 + PK.x1) / 2, cz: (PK.z0 + PK.z1) / 2 + 30, rx: 70, rz: 42 };
  const lake = (x, z) => ((x - park.cx) / park.rx) ** 2 + ((z - park.cz) / park.rz) ** 2;
  const workerPts = [];
  const litter = [];
  const beds = [];
  {
    B(PK.x0 + 1, PK.x1 - 1, PK.z0 + 1, BRZ - 8, .005, .03, 'grass'); B(PK.x0 + 1, PK.x1 - 1, BRZ + 8, PK.z1 - 1, .005, .03, 'grass');
    /* the lake with a sandy shore and a stone edge you can't walk through */
    const shore = new T.Mesh(new T.CircleGeometry(1, 48), M.sand); shore.rotation.x = -Math.PI / 2; shore.scale.set(park.rx + 4, park.rz + 4, 1); shore.position.set(park.cx, .04, park.cz); root.add(shore);
    const water = new T.Mesh(new T.CircleGeometry(1, 48), M.water); water.rotation.x = -Math.PI / 2; water.scale.set(park.rx, park.rz, 1); water.position.set(park.cx, .07, park.cz); root.add(water);
    window.__parkWater = water;
    for (let i = 0; i < 64; i++) {
      const a = i / 64 * Math.PI * 2, a2 = (i + 1) / 64 * Math.PI * 2;
      const x = park.cx + Math.cos(a) * (park.rx + .5), z = park.cz + Math.sin(a) * (park.rz + .5), x2 = park.cx + Math.cos(a2) * (park.rx + .5), z2 = park.cz + Math.sin(a2) * (park.rz + .5);
      const mx = (x + x2) / 2, mz = (z + z2) / 2, len = Math.hypot(x2 - x, z2 - z) + .3;
      const onBridge = Math.abs(mx - park.cx) < 4;
      if (!onBridge) { BR(mx, .35, mz, len, .7, .6, -Math.atan2(z2 - z, x2 - x), 'stone'); addCollider(mx - Math.max(.5, Math.abs(x2 - x) / 2), mx + Math.max(.5, Math.abs(x2 - x) / 2), mz - Math.max(.5, Math.abs(z2 - z) / 2), mz + Math.max(.5, Math.abs(z2 - z) / 2), 1.2); }
    }
    /* the water itself is fenced off by a low invisible rim, so you can't wade in */
    for (let x = park.cx - park.rx; x < park.cx + park.rx; x += 6) for (let z = park.cz - park.rz; z < park.cz + park.rz; z += 6) if (lake(x + 3, z + 3) < .8 && Math.abs(x + 3 - park.cx) > 4) addCollider(x, x + 6, z, z + 6, .9);
    /* a footbridge across the middle of the lake, north to south */
    B(park.cx - 3, park.cx + 3, park.cz - park.rz - 3, park.cz + park.rz + 3, .2, .45, 'bench');
    for (const x of [park.cx - 3, park.cx + 3]) B(x - .1, x + .1, park.cz - park.rz - 3, park.cz + park.rz + 3, .45, 1.5, 'rail', true);
    /* paths: right round the lake, and out to the gates */
    const ring = (r) => { for (let i = 0; i < 96; i++) { const a = i / 96 * Math.PI * 2, a2 = (i + 1) / 96 * Math.PI * 2; const x = park.cx + Math.cos(a) * (park.rx + r), z = park.cz + Math.sin(a) * (park.rz + r), x2 = park.cx + Math.cos(a2) * (park.rx + r), z2 = park.cz + Math.sin(a2) * (park.rz + r); BR((x + x2) / 2, .04, (z + z2) / 2, Math.hypot(x2 - x, z2 - z) + .2, .04, 5, -Math.atan2(z2 - z, x2 - x), 'path'); if (i % 6 === 0) workerPts.push({ x: park.cx + Math.cos(a) * (park.rx + r + 3.6), z: park.cz + Math.sin(a) * (park.rz + r + 3.6) }); } };
    ring(9);
    B(park.cx - 2.5, park.cx + 2.5, BRZ + 7, park.cz - park.rz - 9, .01, .05, 'path');
    B(park.cx - 2.5, park.cx + 2.5, park.cz + park.rz + 9, PK.z1 - 2, .01, .05, 'path');
    B(PK.x0 + 2, park.cx - park.rx - 9, park.cz - 2.5, park.cz + 2.5, .01, .05, 'path');
    B(park.cx + park.rx + 9, PK.x1 - 2, park.cz - 2.5, park.cz + 2.5, .01, .05, 'path');
    /* gates */
    for (const [x, z, ry] of [[park.cx, BRZ + 9, Math.PI], [PK.x0 + 4, park.cz, -Math.PI / 2], [PK.x1 - 4, park.cz, Math.PI / 2]]) {
      const ax = Math.abs(ry) === Math.PI / 2 ? 0 : 1;
      for (const e of [-4, 4]) { const px = x + e * ax, pz = z + e * (1 - ax); B(px - .5, px + .5, pz - .5, pz + .5, 0, 6, 'stone', true); }
      sign('SALTLINE SUPERPARK', '#8ff0a4', x, 6.6, z, ry, 12);
    }
    /* lamps and benches along the paths */
    const lampsAt = [], benchesAt = [];
    for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; lampsAt.push([park.cx + Math.cos(a) * (park.rx + 12.2), park.cz + Math.sin(a) * (park.rz + 12.2)]); if (i % 3 === 1) benchesAt.push([park.cx + Math.cos(a) * (park.rx + 12.4), park.cz + Math.sin(a) * (park.rz + 12.4), Math.atan2(Math.sin(a) * park.rx, Math.cos(a) * park.rz)]); }
    for (let z = BRZ + 14; z < park.cz - park.rz - 12; z += 14) { lampsAt.push([park.cx + 3.6, z]); benchesAt.push([park.cx - 3.8, z + 6, Math.PI / 2]); }
    for (const [x, z] of lampsAt) { B(x - .12, x + .12, z - .12, z + .12, 0, 5, 'pole'); B(x - .35, x + .35, z - .35, z + .35, 5, 5.35, 'lampG'); solidPost(x, z, .2, 5); }
    for (const [x, z, ry] of benchesAt) { BR(x, .45, z, 2.2, .12, .6, ry, 'bench'); BR(x + Math.cos(ry) * .28, .8, z - Math.sin(ry) * .28, 2.2, .5, .1, ry, 'bench'); solidPost(x, z, .7, .9); }
    window.__parkLamps = lampsAt.length; window.__parkBenches = benchesAt.length;
    /* the fountain and the bandstand */
    const fx = park.cx - park.rx - 40, fz = park.cz - 34;
    B(fx - 5, fx + 5, fz - 5, fz + 5, 0, .7, 'stone', true); const spout = new T.Mesh(new T.CylinderGeometry(.2, .5, 3, 10), M.water); spout.position.set(fx, 2, fz); root.add(spout); window.__parkFountain = spout;
    const bx = park.cx + park.rx + 38, bz = park.cz + 30;
    B(bx - 6, bx + 6, bz - 6, bz + 6, 0, .6, 'white'); for (const [e, f] of [[-5.5, -5.5], [5.5, -5.5], [-5.5, 5.5], [5.5, 5.5]]) { B(bx + e - .2, bx + e + .2, bz + f - .2, bz + f + .2, .6, 4.6, 'white'); solidPost(bx + e, bz + f, .25, 4.6); }
    B(bx - 6.5, bx + 6.5, bz - 6.5, bz + 6.5, 4.6, 5, 'postDark');
    /* the flower garden: beds in rows west of the lake */
    const gx0 = PK.x0 + 10, gz0 = park.cz + 14;
    for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) {
      const x = gx0 + c * 9, z = gz0 + r * 7;
      B(x, x + 7, z, z + 4, 0, .35, 'brick'); B(x + .2, x + 6.8, z + .2, z + 3.8, .35, .4, 'land');
      beds.push({ x: x + 3.5, z: z + 2, fill: 0, spots: [] });
      for (let k = 0; k < 14; k++) beds[beds.length - 1].spots.push({ x: x + .6 + (k % 7) * .95, z: z + .9 + Math.floor(k / 7) * 2, on: Math.random() < .55, c: k % 5 });
      addCollider(x, x + 7, z, z + 4, .4);
    }
    for (const b of beds) workerPts.push({ x: b.x, z: b.z - 3.2, bed: b });
  }
  /* flowers: one batch per colour, shown per spot */
  const FLOWERS = [M.f1, M.f2, M.f3, M.f4, M.f5].map(m => { const im = new T.InstancedMesh(new T.SphereGeometry(.22, 6, 4), m, 80); im.count = 0; im.frustumCulled = false; root.add(im); return im; });
  const stem = new T.InstancedMesh(new T.BoxGeometry(.05, .4, .05), M.leaf2, 300); stem.count = 0; stem.frustumCulled = false; root.add(stem);
  function drawFlowers() {
    const m4 = new T.Matrix4(), n = [0, 0, 0, 0, 0]; let s = 0;
    for (const b of beds) for (const p of b.spots) if (p.on) {
      const im = FLOWERS[p.c]; if (n[p.c] >= 80) continue;
      im.setMatrixAt(n[p.c]++, m4.makeTranslation(p.x, .85, p.z)); if (s < 300) stem.setMatrixAt(s++, m4.makeTranslation(p.x, .6, p.z));
    }
    FLOWERS.forEach((im, i) => { im.count = n[i]; im.instanceMatrix.needsUpdate = true; }); stem.count = s; stem.instanceMatrix.needsUpdate = true;
  }
  drawFlowers();

  /* ---------- tall trees: groves in the park and along the island road, with trunks you can't walk through ---------- */
  const TREES = [];
  const free = (x, z, r) => {
    if (lake(x, z) < 1.55) return false;
    for (const R of ROAD) if (x > R.x0 - r && x < R.x1 + r && z > R.z0 - r && z < R.z1 + r) return false;
    if (typeof buckets !== 'undefined') { const l = buckets.get(bkey(Math.floor(x / 24), Math.floor(z / 24))) || []; for (const c of l) if (x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) return false; }
    for (const t of TREES) if (Math.abs(t[0] - x) < 4 && Math.abs(t[1] - z) < 4) return false;
    return true;
  };
  const addTree = (x, z) => { if (!free(x, z, 2.2)) return false; const h = 9 + Math.random() * 9; TREES.push([x, z, h, Math.random()]); solidPost(x, z, .35, 3); return true; };
  /* groves round the park */
  for (let k = 0; k < 900 && TREES.length < 170; k++) {
    const x = PK.x0 + 6 + Math.random() * (PK.x1 - PK.x0 - 12), z = BRZ + 10 + Math.random() * (PK.z1 - BRZ - 16);
    const dense = Math.abs(x - park.cx) > park.rx + 22 || Math.abs(z - park.cz) > park.rz + 20;
    if (dense || Math.random() < .15) addTree(x, z);
  }
  for (const L of [LI, RI, PK]) for (let x = L.x0 + 8; x < L.x1 - 8; x += 14) { addTree(x, BRZ - 10.5); addTree(x, BRZ + 10.5); }
  {
    const trunk = new T.InstancedMesh(new T.CylinderGeometry(.25, .4, 1, 7), M.trunk, TREES.length), crowns = [M.leaf, M.leaf2, M.leaf3].map(m => new T.InstancedMesh(new T.ConeGeometry(1, 1, 8), m, TREES.length * 2));
    const m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), s = new T.Vector3(); const cn = [0, 0, 0];
    TREES.forEach(([x, z, h, r], i) => {
      trunk.setMatrixAt(i, m4.compose(v.set(x, h * .2, z), q, s.set(1, h * .4, 1)));
      const k = Math.floor(r * 3) % 3, im = crowns[k];
      im.setMatrixAt(cn[k]++, m4.compose(v.set(x, h * .55, z), q, s.set(h * .28, h * .55, h * .28)));
      im.setMatrixAt(cn[k]++, m4.compose(v.set(x, h * .82, z), q, s.set(h * .2, h * .4, h * .2)));
    });
    crowns.forEach((im, k) => { im.count = cn[k]; im.castShadow = true; im.computeBoundingSphere(); root.add(im); });
    trunk.castShadow = true; trunk.computeBoundingSphere(); root.add(trunk);
  }
  window.__southTrees = TREES.length;
  flush(BOX, root);

  /* ---------- park workers: they walk the paths, sweep up litter and plant flowers ---------- */
  const workers = [];
  for (let i = 0; i < 6; i++) {
    try {
      const m = person(0x2f8f4a, 0x3a3f4a, 0xf2c14e); root.add(m);
      const broom = new T.Mesh(new T.BoxGeometry(.05, 1.3, .05), M.bench); broom.position.set(0, -.75, .2); broom.rotation.x = .5; m.arms[1].add(broom);
      const p = workerPts[(i * 7) % workerPts.length];
      workers.push({ m, x: p.x, z: p.z, goal: null, job: null, t: 0, broom, yaw: 0 });
    } catch (e) {}
  }
  const spawnLitter = () => {
    if (litter.length > 24) return;
    const a = Math.random() * Math.PI * 2, r = 9 + (Math.random() - .5) * 4;
    const x = park.cx + Math.cos(a) * (park.rx + r), z = park.cz + Math.sin(a) * (park.rz + r);
    const m = new T.Mesh(new T.BoxGeometry(.25, .06, .2), Math.random() < .5 ? M.white : M.f2); m.position.set(x, .07, z); m.rotation.y = Math.random() * 6; root.add(m);
    litter.push({ x, z, m });
  };
  for (let i = 0; i < 12; i++) spawnLitter();
  function pickJob(w) {
    if (litter.length && Math.random() < .55) { const l = litter.reduce((b, q) => Math.hypot(q.x - w.x, q.z - w.z) < Math.hypot(b.x - w.x, b.z - w.z) ? q : b); if (!l.taken) { l.taken = w; return { kind: 'sweep', x: l.x, z: l.z, l }; } }
    const b = beds.find(b => b.spots.some(s => !s.on) && !b.taken) || null;
    if (b && Math.random() < .6) { b.taken = w; return { kind: 'plant', x: b.x, z: b.z - 2.8, b }; }
    const p = pick(workerPts); return { kind: 'walk', x: p.x, z: p.z };
  }
  let beltT = 0, litterT = 0, boardT = 0, near = false;
  const bm4 = new T.Matrix4();
  const step = FXM.guard('south islands', dt => {
    near = P.z > EDGE + 60 && P.x > -700 && P.x < 1000;
    root.visible = near || Math.hypot(P.x - 300, P.z - (EDGE + 310)) < 760;
    if (!root.visible) return;
    /* departure boards */
    if ((boardT -= dt) <= 0) { boardT = 2.5; for (const b of boards) { const n = typeof clock === 'number' ? Math.floor(clock) : 0; if (b.last !== n && Math.hypot(b.g.position.x - P.x, b.g.position.z - P.z) < 160) { b.last = n; drawBoard(b); } } }
    if (!near) return;
    /* the parcel belt */
    const pb = window.__postBelt; if (pb) { beltT += dt * 1.6; for (let i = 0; i < pb.n; i++) { const u = ((i / pb.n + beltT / (pb.x1 - pb.x0)) % 1); pb.im.setMatrixAt(i, bm4.makeTranslation(pb.x0 + u * (pb.x1 - pb.x0), 1.2, pb.z)); } pb.im.instanceMatrix.needsUpdate = true; }
    if (window.__parkFountain) window.__parkFountain.scale.y = 1 + Math.sin(performance.now() / 180) * .15;
    if ((litterT -= dt) <= 0) { litterT = 7 + Math.random() * 6; spawnLitter(); }
    /* people waiting shift their weight */
    for (const s of standers) { s.t += dt; if (s.m.arms) s.m.arms[0].rotation.x = Math.sin(s.t * .8) * .08; }
    /* the workers */
    for (const w of workers) {
      if (!w.job) w.job = pickJob(w);
      const j = w.job, dx = j.x - w.x, dz = j.z - w.z, d = Math.hypot(dx, dz);
      const legs = w.m.legs, arms = w.m.arms;
      if (d > .4) {
        const sp = Math.min(d, 1.5 * dt); w.x += dx / d * sp; w.z += dz / d * sp; w.yaw = Math.atan2(dx, dz); w.t += dt;
        const s = Math.sin(w.t * 7) * .6; legs[0].rotation.x = s; legs[1].rotation.x = -s; arms[0].rotation.x = -s * .6; arms[1].rotation.x = -.4;
        w.m.position.set(w.x, 0, w.z); w.m.rotation.set(0, w.yaw, 0); w.broom.visible = true;
      } else {
        j.t = (j.t || 0) + dt;
        if (j.kind === 'sweep') {
          arms[1].rotation.x = -.6 + Math.sin(j.t * 6) * .45; arms[0].rotation.x = -.8 + Math.sin(j.t * 6) * .3; legs[0].rotation.x = legs[1].rotation.x = 0;
          if (j.t > 2.4) { const i = litter.indexOf(j.l); if (i >= 0) { root.remove(j.l.m); litter.splice(i, 1); } w.job = null; }
        } else if (j.kind === 'plant') {
          /* kneel at the bed and plant */
          w.broom.visible = false; w.m.rotation.set(0, Math.atan2(j.b.x - w.x, j.b.z - w.z), 0);
          w.m.position.y = -.45; legs[0].rotation.x = -1.5; legs[1].rotation.x = -.3; arms[0].rotation.x = arms[1].rotation.x = -1.1 + Math.sin(j.t * 4) * .25;
          if (j.t > 3) { const s = j.b.spots.find(s => !s.on); if (s) { s.on = true; s.c = Math.floor(Math.random() * 5); drawFlowers(); } j.b.taken = null; w.m.position.y = 0; w.job = null; }
        } else w.job = null;
      }
    }
    /* now and then a flower fades, so there is always planting to do */
    if (Math.random() < dt * .05) { const b = pick(beds), s = pick(b.spots); if (s.on) { s.on = false; drawFlowers(); } }
  });
  const _tickSI = tick;
  tick = dt => { _tickSI(dt); if (state === 'play') step(Math.min(.05, Math.max(.001, dt || .016))); };

  /* ---------- island traffic: buses, mail vans and cars, both ways along the island road ---------- */
  const cwc = i => (CW[i][0] + CW[i][1]) / 2, ISR = window.__theatreRoads || { w: -217, e: 217, n: EDGE + 255 };
  const RTE = [[cwc(0), BEACH + 4], [cwc(0), BRZ], [ISR.w, BRZ], [ISR.w, ISR.n], [ISR.e, ISR.n], [ISR.e, BRZ], [cwc(2), BRZ], [cwc(2), BEACH + 4]];
  const segs = []; let LEN = 0;
  for (let i = 0; i < RTE.length - 1; i++) { const [ax, az] = RTE[i], [bx, bz] = RTE[i + 1], l = Math.hypot(bx - ax, bz - az); segs.push({ ax, az, bx, bz, l, s0: LEN }); LEN += l; }
  const at = s => { s = clamp(s, 0, LEN); const g = segs.find(g => s <= g.s0 + g.l) || segs[segs.length - 1], u = (s - g.s0) / g.l; return { x: lerp(g.ax, g.bx, u), z: lerp(g.az, g.bz, u), yaw: Math.atan2(g.bx - g.ax, g.bz - g.az) }; };
  const fleet = [];
  const FLEET = [['citybus', 0x1f9fb0], ['van', 0xc8262e], ['taxi', 0xf2c14e], ['citybus', 0xf2a134], ['boxtruck', 0xc8262e], ['taxi', 0xf2c14e], ['van', 0xc8262e], ['citybus', 0x1f9fb0]];
  FLEET.forEach(([t, col], i) => {
    const dir = i % 2 ? -1 : 1, s = (i + .5) / FLEET.length * LEN, p = at(s);
    const c = tryCar(t, p.x, p.z, p.yaw, col); if (!c) return;
    real.splice(real.indexOf(c), 1);
    fleet.push({ c, s, dir, v: 0, max: t === 'citybus' || t === 'boxtruck' ? 10 : 13, wait: 0 });
  });
  const updFleet = FXM.guard('island traffic', dt => {
    for (const f of fleet) {
      const c = f.c;
      if (c.dead || P.car === c || c.driver === 'me' || c.taken) { f.off = true; continue; }
      if (f.off) continue;
      if (f.wait > 0) { f.wait -= dt; continue; }
      const here = at(f.s), side = f.dir > 0 ? 3 : -3;
      /* hold back for you and for whoever is ahead */
      let want = f.max;
      const ahead = at(f.s + f.dir * 8), ax = ahead.x + Math.cos(here.yaw) * side, az = ahead.z - Math.sin(here.yaw) * side;
      const who = P.car || P; if (Math.hypot(who.x - ax, who.z - az) < 7) want = 0;
      for (const o of fleet) if (o !== f && !o.off && o.dir === f.dir && (o.s - f.s) * f.dir > 0 && (o.s - f.s) * f.dir < 16) want = Math.min(want, o.v * .8);
      f.v += clamp(want - f.v, -12 * dt, 4 * dt);
      f.s += f.dir * f.v * dt;
      if (f.s >= LEN || f.s <= 0) { f.s = clamp(f.s, 0, LEN); f.dir *= -1; f.v = 0; f.wait = 4; }
      const p = at(f.s), yaw = f.dir > 0 ? p.yaw : p.yaw + Math.PI, off = f.dir > 0 ? 3 : -3;
      c.x = p.x + Math.cos(p.yaw) * off; c.z = p.z - Math.sin(p.yaw) * off; c.yaw = yaw; c.vx = Math.sin(yaw) * f.v; c.vz = Math.cos(yaw) * f.v;
      if (c.mesh) { c.mesh.position.x = c.x; c.mesh.position.z = c.z; c.mesh.rotation.y = yaw; }
    }
  });
  const _ucSI = updateCars;
  updateCars = dt => { _ucSI(dt); if (state === 'play' && near) updFleet(Math.min(.05, dt || .016)); else for (const f of fleet) if (!f.off && f.c.mesh) { f.c.vx = f.c.vz = 0; } };

  try {
    TRAVEL.push({ id: 'busmail', name: 'Bus & Mail Depot', sub: 'Buses, bus bays and Saltline Post', art: 'b_shop', x: LI.x0 + 150, z: BRZ - 20, yaw: 0 });
    TRAVEL.push({ id: 'raildepot', name: 'Saltline Rail Depot', sub: 'Harbour Rail and Sky Link trains', art: 'b_shop', x: RI.x0 + 95, z: BRZ + 14, yaw: 0 });
    TRAVEL.push({ id: 'superpark', name: 'Saltline Superpark', sub: 'The lake, the flower garden and the groves', art: 'b_diner', x: park.cx, z: BRZ + 14, yaw: 0 });
  } catch (e) {}
  window.__southIslands = { LI, RI, PK, BRZ, park, get fleet() { return fleet.map(f => ({ t: f.c.type, s: +f.s.toFixed(1), v: +f.v.toFixed(1), off: !!f.off, x: +f.c.x.toFixed(1), z: +f.c.z.toFixed(1) })); },
    get workers() { return workers.map(w => [w.job && w.job.kind, +w.x.toFixed(1), +w.z.toFixed(1)]); }, get litter() { return litter.length; }, get flowers() { let n = 0; for (const b of beds) for (const s of b.spots) if (s.on) n++; return n; },
    boards: boards.length, trees: TREES.length, tracks: TRACKX.length, links, CW, BEACH };
} catch (e) { console.warn('south islands', e); }
