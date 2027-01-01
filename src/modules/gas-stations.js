/* Five full-service gas stations placed in verified open areas around Saltline City,
   complete with flush connecting asphalt roads, illuminated canopies, convenience marts,
   price pylons, interactive refuel/repair, and AI traffic visiting in and out. */
(() => {
  const ST_W = 30;
  const ST_D = 22;
  const MARGIN = 2.5;
  const ROAD_W = 8;

  const BRANDS = [
    { name: 'SALTLINE FUEL', color: 0xff5a2c, hex: '#ff5a2c', price: '3.49' },
    { name: 'PALM PETRO',    color: 0x16a388, hex: '#16a388', price: '3.39' },
    { name: 'GULF STAR',     color: 0x2563eb, hex: '#2563eb', price: '3.55' },
    { name: 'BAYSIDE GAS',   color: 0xeab308, hex: '#eab308', price: '3.45' },
    { name: 'SUNCOAST 24/7', color: 0xe11d48, hex: '#e11d48', price: '3.62' },
  ];

  /* Check if a rectangle overlaps any existing city structure or protected area */
  function rectOverlaps(a, b, m = 0) {
    return a.x0 - m < b.x1 && a.x1 + m > b.x0 && a.z0 - m < b.z1 && a.z1 + m > b.z0;
  }

  function isAreaClear(cx, cz, hw, hd) {
    const r = { x0: cx - hw, x1: cx + hw, z0: cz - hd, z1: cz + hd };
    /* Keep clear of buildings */
    if (typeof BLD !== 'undefined') {
      for (const b of BLD) {
        const br = b.x0 !== undefined ? b : { x0: b.x - (b.w || 10) / 2, x1: b.x + (b.w || 10) / 2, z0: b.z - (b.d || 10) / 2, z1: b.z + (b.d || 10) / 2 };
        if (rectOverlaps(r, br, MARGIN)) return false;
      }
    }
    /* Keep clear of solid colliders (walls, stadium fences, bays, etc.) */
    if (typeof colliders !== 'undefined') {
      for (const c of colliders) {
        if (rectOverlaps(r, c, MARGIN)) return false;
      }
    }
    /* Keep clear of home lot */
    if (typeof HM !== 'undefined' && HM && HM.lot && rectOverlaps(r, HM.lot, 4)) return false;
    /* Keep clear of stadium */
    if (typeof ST14 !== 'undefined' && ST14 && rectOverlaps(r, ST14, 5)) return false;
    /* Keep clear of waterpark */
    if (typeof WP !== 'undefined' && WP && rectOverlaps(r, WP, 5)) return false;
    /* Keep clear of parks */
    if (typeof PARKS !== 'undefined') {
      for (const k of PARKS) {
        const [pi, pj] = k.split(',').map(Number);
        const px = blockC(pi), pz = blockC(pj);
        if (rectOverlaps(r, { x0: px - 30, x1: px + 30, z0: pz - 30, z1: pz + 30 }, 2)) return false;
      }
    }
    /* Keep clear of existing walk-in shop units (bakery, grocery, casino, etc.) */
    if (typeof units !== 'undefined') {
      for (const u of units) {
        const uw = (u.W || 16) / 2, ud = (u.D || 14) / 2;
        const ux = u.cx !== undefined ? u.cx : 0, uz = u.cz !== undefined ? u.cz : (u.f || 0);
        if (rectOverlaps(r, { x0: ux - uw, x1: ux + uw, z0: uz - ud, z1: uz + ud }, 3)) return false;
      }
    }
    /* Keep clear of stunt ramps (RAMPS) so no triangular ramp ever intersects a gas station */
    if (typeof RAMPS !== 'undefined') {
      for (const rm of RAMPS) {
        const rx = rm[0], rz = rm[1];
        if (Math.hypot(cx - rx, cz - rz) < Math.max(hw, hd) + 20) return false;
      }
    }
    /* Keep clear of existing lots (car lots, bays) */
    if (typeof lots !== 'undefined') {
      for (const l of lots) {
        if (rectOverlaps(r, l, 4)) return false;
      }
    }
    /* Keep clear of previously chosen gas stations */
    for (const s of stations) {
      if (rectOverlaps(r, s.rect, 12)) return false;
    }
    /* Never overlap South Beach water/sand past EDGE */
    if (r.z1 > EDGE - 4) return false;
    /* Keep clear of East Coast mall plaza (x: 330..520, z: -194..24) */
    if (rectOverlaps(r, { x0: EDGE + 24, x1: EDGE + 220, z0: -198, z1: 28 }, 4)) return false;
    return true;
  }

  /* Candidate regions spread across verified open, ramp-free areas connected to real roads.
     orient: 'x' means road runs N-S (on east/west side of station), 'z' means road runs E-W (on north/south side). */
  const REGIONS = [
    /* 1. North-East Coast open lot -> connects north to CONNECT_E[0] (z=-256) */
    [
      { x: 382, z: -226, roadDir: 'z', roadPos: -256, side: -1, w: 30, d: 22 },
      { x: 446, z: -226, roadDir: 'z', roadPos: -256, side: -1, w: 30, d: 22 },
      { x: 344, z: -226, roadDir: 'z', roadPos: -256, side: -1, w: 28, d: 20 },
      { x: 492, z: -226, roadDir: 'z', roadPos: -256, side: -1, w: 28, d: 20 },
    ],
    /* 2. South-East Coast open lot -> connects south to CONNECT_E[3] (z=252) */
    [
      { x: 382, z: 222, roadDir: 'z', roadPos: 252, side: 1, w: 30, d: 22 },
      { x: 446, z: 222, roadDir: 'z', roadPos: 252, side: 1, w: 30, d: 22 },
      { x: 344, z: 222, roadDir: 'z', roadPos: 252, side: 1, w: 28, d: 20 },
      { x: 492, z: 222, roadDir: 'z', roadPos: 252, side: 1, w: 28, d: 20 },
    ],
    /* 3. Mid-East Coast open strip -> connects north to CONNECT_E[2] (z=32) or east to EW0 */
    [
      { x: 396, z: 68, roadDir: 'z', roadPos: 32, side: -1, w: 30, d: 22 },
      { x: 454, z: 68, roadDir: 'z', roadPos: 32, side: -1, w: 30, d: 22 },
      { x: 356, z: 68, roadDir: 'z', roadPos: 32, side: -1, w: 28, d: 20 },
      { x: 492, z: 148, roadDir: 'x', roadPos: EW0 - 6, side: 1, w: 28, d: 22 },
      { x: 492, z: 108, roadDir: 'x', roadPos: EW0 - 6, side: 1, w: 26, d: 20 },
      { x: 356, z: 148, roadDir: 'z', roadPos: 252, side: 1, w: 28, d: 20 },
    ],
    /* 4. West Midtown North (far north of Stadium ST14) -> connects to CONNECT_W[0] (z=-256) */
    [
      { x: -396, z: -226, roadDir: 'z', roadPos: -256, side: -1, w: 30, d: 22 },
      { x: -460, z: -226, roadDir: 'z', roadPos: -256, side: -1, w: 30, d: 22 },
      { x: -346, z: -226, roadDir: 'z', roadPos: -256, side: -1, w: 28, d: 20 },
      { x: -420, z: -146, roadDir: 'z', roadPos: -104, side: 1, w: 28, d: 20 },
      { x: -354, z: -146, roadDir: 'z', roadPos: -104, side: 1, w: 26, d: 20 },
    ],
    /* 5. West Midtown South (far south of Stadium ST14) -> connects to CONNECT_W[4] (z=264) */
    [
      { x: -396, z: 230, roadDir: 'z', roadPos: 264, side: 1, w: 30, d: 22 },
      { x: -460, z: 230, roadDir: 'z', roadPos: 264, side: 1, w: 30, d: 22 },
      { x: -346, z: 230, roadDir: 'z', roadPos: 264, side: 1, w: 28, d: 20 },
      { x: -420, z: 146, roadDir: 'z', roadPos: 104, side: -1, w: 28, d: 20 },
      { x: -354, z: 146, roadDir: 'z', roadPos: 104, side: -1, w: 26, d: 20 },
    ],
  ];

  const stations = [];
  const stationRoads = [];
  const nightLights = [];

  /* Shared materials */
  const asphaltM = mat(0x2a2e36, { roughness: 0.94, metalness: 0.04 });
  const concM = mat(0x9ca3af, { roughness: 0.9 });
  const yellowM = mat(0xfacc15, { roughness: 0.45 });
  const whiteM = mat(0xf1f5f9, { roughness: 0.65 });
  const steelM = mat(0x475569, { metalness: 0.65, roughness: 0.35 });
  const storeWallM = mat(0xd8d2c7, { roughness: 0.85 });
  const bowRedM = mat(0xdc2626, { roughness: 0.4 });

  function pickSite(regionCandidates) {
    for (const cand of regionCandidates) {
      const iv = cand.roadDir === 'x';
      if (isAreaClear(cand.x, cand.z, (iv ? cand.d : cand.w) / 2, (iv ? cand.w : cand.d) / 2)) return cand;
    }
    /* Fallback: scan open bands near East Coast / West Midtown to guarantee 5 non-overlapping ramp-free stations */
    const scanBands = [
      { xs: [345, 395, 445, 495], zs: [-226, 222, 68, 128, 178], roadDir: 'z', roadPos: 252, side: 1 },
      { xs: [-350, -405, -460, -505], zs: [-226, -150, 150, 230], roadDir: 'z', roadPos: -256, side: -1 },
    ];
    for (const band of scanBands) {
      for (const x of band.xs) for (const z of band.zs) {
        if (isAreaClear(x, z, 14, 11)) {
          let rPos = z > 0 ? 252 : -256, rDir = 'z', s = z > 0 ? 1 : -1;
          if (x > 290 && z > 35 && z < 110) { rDir = 'z'; rPos = 32; s = -1; }
          else if (x > 290 && z > 105 && z < 190) { rDir = 'x'; rPos = EW0 - 6; s = 1; }
          else if (x < -290 && z > 0 && z < 180) { rDir = 'z'; rPos = 104; s = -1; }
          else if (x < -290 && z > 180) { rDir = 'z'; rPos = 264; s = 1; }
          else if (x < -290 && z < 0 && z > -180) { rDir = 'z'; rPos = -104; s = 1; }
          else if (x < -290 && z <= -180) { rDir = 'z'; rPos = -256; s = -1; }
          return { x, z, roadDir: rDir, roadPos: rPos, side: s, w: 28, d: 20 };
        }
      }
    }
    /* Last-resort safe outer-west flat strip guaranteed off all RAMPS/PARKS/LOTS */
    return { x: -396, z: -226, roadDir: 'z', roadPos: -256, side: -1, w: 26, d: 20 };
  }

  function addRoadStrip(x0, z0, x1, z1) {
    const rx0 = Math.min(x0, x1), rx1 = Math.max(x0, x1);
    const rz0 = Math.min(z0, z1), rz1 = Math.max(z0, z1);
    const w = Math.max(0.5, rx1 - rx0), d = Math.max(0.5, rz1 - rz0);
    flat(w, d, asphaltM, (rx0 + rx1) / 2, 0.031, (rz0 + rz1) / 2);
    /* Subtle center dash stripe */
    if (w > d) {
      for (let sx = rx0 + 2; sx < rx1 - 2; sx += 5) {
        flat(2.4, 0.22, yellowM, sx, 0.038, (rz0 + rz1) / 2);
      }
    } else {
      for (let sz = rz0 + 2; sz < rz1 - 2; sz += 5) {
        flat(0.22, 2.4, yellowM, (rx0 + rx1) / 2, 0.038, sz);
      }
    }
    stationRoads.push({ x0: rx0, z0: rz0, x1: rx1, z1: rz1 });
  }

  function buildStation(spec, brand, idx) {
    const cx = spec.x, cz = spec.z, w = spec.w || ST_W, d = spec.d || ST_D;
    const hw = w / 2, hd = d / 2;
    const grp = new T.Group();
    grp.userData.pipeStatic = true;
    grp.position.set(cx, 0, cz);
    /* Orient station so front/canopy faces the connecting road */
    let rotY = 0;
    if (spec.roadDir === 'z') rotY = spec.side > 0 ? 0 : Math.PI;
    else rotY = spec.side > 0 ? Math.PI / 2 : -Math.PI / 2;
    grp.rotation.y = rotY;
    scene.add(grp);

    const toWorld = (lx, lz) => {
      const c = Math.cos(rotY), s = Math.sin(rotY);
      return { x: cx + lx * c + lz * s, z: cz - lx * s + lz * c };
    };

    const isVert = spec.roadDir === 'x';
    const padW = isVert ? d : w, padD = isVert ? w : d;
    /* Forecourt asphalt pad */
    flat(padW, padD, asphaltM, cx, 0.032, cz);

    /* Concrete aprons & painted lane lines */
    const edgeL = new T.Mesh(new T.BoxGeometry(w - 2, 0.02, 0.25), whiteM);
    edgeL.position.set(0, 0.04, hd - 0.8); grp.add(edgeL);
    for (const px of [-4.5, 4.5]) {
      const dash = new T.Mesh(new T.BoxGeometry(0.18, 0.02, 8.5), yellowM);
      dash.position.set(px, 0.042, 0.8); grp.add(dash);
    }

    /* Canopy over the two pump lanes */
    const canopyW = 16.5, canopyD = 8.4, canopyY = 4.9;
    const brandM = mat(brand.color, { roughness: 0.35, emissive: brand.color, emissiveIntensity: 0.35 });
    const soffitM = new T.MeshBasicMaterial({ color: 0xfff8e1 });
    nightLights.push(soffitM);

    box(canopyW, 0.65, canopyD, whiteM, 0, canopyY, 1.2, grp);
    box(canopyW + 0.16, 0.34, canopyD + 0.16, brandM, 0, canopyY + 0.24, 1.2, grp);
    /* Night ceiling light panels */
    for (const lx of [-5, 0, 5]) {
      box(2.4, 0.06, 1.6, soffitM, lx, canopyY - 0.34, 1.2, grp);
    }
    /* Four structural columns */
    for (const sx of [-6.2, 6.2]) for (const sz of [-1.8, 4.2]) {
      box(0.48, canopyY - 0.2, 0.48, whiteM, sx, (canopyY - 0.2) / 2, sz, grp);
      box(0.56, 0.42, 0.56, brandM, sx, 0.21, sz, grp);
      /* Festive red bow on outer front columns */
      if (sz > 0) {
        box(0.68, 0.24, 0.22, bowRedM, sx, 2.7, sz + 0.28, grp);
        box(0.24, 0.42, 0.18, bowRedM, sx, 2.45, sz + 0.28, grp);
      }
    }
    /* Canopy brand signage */
    const sPosF = toWorld(0, 1.2 + canopyD / 2 + 0.12);
    sign(brand.name, brand.hex, sPosF.x, canopyY + 0.3, sPosF.z, rotY, 9.5);
    const sPosB = toWorld(0, 1.2 - canopyD / 2 - 0.12);
    sign(brand.name, brand.hex, sPosB.x, canopyY + 0.3, sPosB.z, rotY + Math.PI, 9.5);

    /* Two pump islands with 4 detailed fuel dispensers & yellow safety bollards */
    const ledM = new T.MeshBasicMaterial({ color: 0x4ade80 });
    const ledMeshes = [];
    for (const ix of [-3.4, 3.4]) {
      /* Raised island curb */
      box(1.5, 0.22, 6.4, concM, ix, 0.11, 1.2, grp);
      /* Yellow protective bollards at island ends */
      for (const bz of [-1.6, 4.0]) {
        const bol = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 0.95, 10), yellowM);
        bol.position.set(ix, 0.55, bz); grp.add(bol);
      }
      /* 2 fuel pumps per island */
      for (const pz of [-0.25, 2.65]) {
        box(0.86, 1.78, 0.56, whiteM, ix, 1.0, pz, grp);
        box(0.9, 0.26, 0.6, brandM, ix, 1.82, pz, grp);
        box(0.56, 0.32, 0.6, new T.MeshBasicMaterial({ color: 0x0f172a }), ix, 1.38, pz, grp);
        const led = box(0.2, 0.09, 0.62, ledM.clone(), ix, 1.62, pz, grp);
        ledMeshes.push(led);
        /* Side hose bar */
        box(0.08, 0.9, 0.08, steelM, ix + 0.48, 1.15, pz, grp);
      }
      /* Trash bin */
      box(0.45, 0.68, 0.45, steelM, ix, 0.45, 1.2, grp);
    }

    /* Solid colliders for the 2 pump islands (in world space, safe AABB approximation) */
    for (const ix of [-3.4, 3.4]) {
      const p1 = toWorld(ix, -1.5), p2 = toWorld(ix, 4.0);
      addCollider(Math.min(p1.x, p2.x) - 0.85, Math.max(p1.x, p2.x) + 0.85, Math.min(p1.z, p2.z) - 0.85, Math.max(p1.z, p2.z) + 0.85, 2.2);
    }

    /* 24/7 walk-in mini-mart behind the canopy: open floor, glass front you can see (and shoot) through,
       an attendant at the counter, a till with cash and shelves of snacks you can take */
    const mW = 14, mD = 7, mH = 3.8, mZ = -hd + 3.6;
    const wr = (lx0, lx1, lz0, lz1) => { const a = toWorld(lx0, lz0), b = toWorld(lx1, lz1); return [Math.min(a.x, b.x), Math.max(a.x, b.x), Math.min(a.z, b.z), Math.max(a.z, b.z)]; };
    const wsolid = (lx0, lx1, lz0, lz1, h, m) => { const [x0, x1, z0, z1] = wr(lx0, lx1, lz0, lz1); return solid(x0, x1, z0, z1, h, m); };
    const front = mZ + mD / 2, back = mZ - mD / 2, door = 2.6;
    { const [x0, x1, z0, z1] = wr(-mW / 2, mW / 2, back, front); flat(x1 - x0, z1 - z0, mat(0xe9e4da, { roughness: 0.35, metalness: 0.08 }), (x0 + x1) / 2, 0.05, (z0 + z1) / 2); }
    wsolid(-mW / 2, mW / 2, back, back + 0.3, mH, storeWallM);
    wsolid(-mW / 2, -mW / 2 + 0.3, back, front, mH, storeWallM);
    wsolid(mW / 2 - 0.3, mW / 2, back, front, mH, storeWallM);
    /* glass front either side of the door, with a low kick plate, as breakable panes */
    for (const sd of [-1, 1]) {
      const a = sd < 0 ? -mW / 2 + 0.3 : door / 2, b = sd < 0 ? -door / 2 : mW / 2 - 0.3;
      const [x0, x1, z0, z1] = wr(a, b, front - 0.1, front + 0.1);
      if (x1 - x0 > z1 - z0) paneRun(x0, x1, (z0 + z1) / 2, true, mH - 0.4); else paneRun(z0, z1, (x0 + x1) / 2, false, mH - 0.4);
    }
    { const [x0, x1, z0, z1] = wr(-mW / 2, mW / 2, front - 0.15, front + 0.15); box(x1 - x0, 0.4, z1 - z0, brandM, (x0 + x1) / 2, mH - 0.2, (z0 + z1) / 2, scene); }
    /* roof, fascia and a lit ceiling */
    box(mW + 0.4, 0.5, mD + 0.5, brandM, 0, mH + 0.22, mZ, grp);
    box(mW - 0.6, 0.06, mD - 0.6, new T.MeshBasicMaterial({ color: 0xfff6e0, toneMapped: false }), 0, mH - 0.04, mZ, grp);
    box(mW - 1.2, 0.18, 1.4, brandM, 0, 2.75 + 0.9, front + 0.68, grp);
    const ms = toWorld(0, front + 0.4);
    sign('24/7 MART · OPEN', '#fef08a', ms.x, mH + 0.72, ms.z, rotY, 7.2);
    /* shelves of snacks, drinks and car care */
    const shelfM = mat(0x5b6270, { roughness: 0.5, metalness: 0.4 }), goods = [0xe11d48, 0xf59e0b, 0x22c55e, 0x3b82f6, 0xa855f7, 0xf97316, 0x14b8a6, 0xfde047];
    const shelfSpots = [];
    for (const lx of [-4.6, -1.4]) {
      wsolid(lx - 0.5, lx + 0.5, back + 1.2, back + 4.4, 1.55, shelfM);
      for (let k = 0; k < 8; k++) for (const y of [0.55, 1.05, 1.55]) {
        const w = toWorld(lx + (k % 2 ? 0.28 : -0.28), back + 1.5 + (k >> 1) * 0.75);
        box(0.3, 0.32, 0.3, cm(goods[(k + Math.round(y * 3) + Math.abs(Math.round(lx))) % goods.length]), w.x, y + 0.18, w.z, scene);
      }
      shelfSpots.push(toWorld(lx + 0.95, back + 2.8));
    }
    /* drinks fridge along the back wall, glowing */
    { const [x0, x1, z0, z1] = wr(-6.4, -0.2, back + 0.3, back + 0.95); const f = box(x1 - x0, 2.2, z1 - z0, new T.MeshBasicMaterial({ color: 0xcfefff, toneMapped: false }), (x0 + x1) / 2, 1.1, (z0 + z1) / 2, scene); f.castShadow = false; addCollider(x0, x1, z0, z1, 2.2); }
    /* counter with the till and the attendant behind it */
    const cx0 = 2.2, cx1 = 5.8, kz = back + 3.2;
    wsolid(cx0, cx1, kz - 0.45, kz + 0.45, 1.05, mat(0x3f3a36, { roughness: 0.6 }));
    { const [x0, x1, z0, z1] = wr(cx0 - 0.05, cx1 + 0.05, kz - 0.5, kz + 0.5); box(x1 - x0, 0.06, z1 - z0, mat(0xe5e7eb, { roughness: 0.25, metalness: 0.2 }), (x0 + x1) / 2, 1.08, (z0 + z1) / 2, scene); }
    const tillAt = toWorld(3.2, kz), staffAt = toWorld(4, kz - 1.3), facing = Math.atan2(toWorld(4, kz + 2).x - staffAt.x, toWorld(4, kz + 2).z - staffAt.z);
    const unitLike = { name: brand.name + ' Mart', kind: 'gasmart', cx, f: kz };
    if (typeof till === 'function') till(unitLike, tillAt.x, tillAt.z, 1.11, 180 + idx * 20, false);
    if (typeof crew === 'function') {
      const [vx0, vx1, vz0, vz1] = wr(-mW / 2, mW / 2, back, front);
      crew({ venue: { x: (vx0 + vx1) / 2, z: (vz0 + vz1) / 2, x0: vx0, x1: vx1, z0: vz0, z1: vz1 }, jobs: [{ role: 'clerk2', at: [staffAt.x, staffAt.z], face: facing, act: 'work' }], near: 48, far: 70 });
    }
    martShelves.push(...shelfSpots.map(q => ({ x: q.x, z: q.z, name: brand.name, staff: staffAt })));

    /* Tall roadside price pylon */
    const pyLocalX = hw - 2.2, pyLocalZ = hd - 2.0;
    box(0.45, 7.4, 0.45, steelM, pyLocalX, 3.7, pyLocalZ, grp);
    box(2.7, 3.3, 0.45, brandM, pyLocalX, 6.2, pyLocalZ, grp);
    const pyW = toWorld(pyLocalX, pyLocalZ + 0.26);
    sign('$' + brand.price, '#ffffff', pyW.x, 6.5, pyW.z, rotY, 2.5);
    const pyWB = toWorld(pyLocalX, pyLocalZ - 0.26);
    sign('$' + brand.price, '#ffffff', pyWB.x, 6.5, pyWB.z, rotY + Math.PI, 2.5);
    addCollider(pyW.x - 0.45, pyW.x + 0.45, pyW.z - 0.45, pyW.z + 0.45, 7.5);

    /* Flush wide unobstructed connecting apron & entry/exit driveways straight to the main street */
    let entryStart, pumpStop, exitEnd;
    const laneLeft = -6.8, laneRight = 6.8;
    const laneCenterA = 0;
    if (spec.roadDir === 'z') {
      const roadZ = spec.roadPos;
      const inL = toWorld(laneLeft, hd), outL = toWorld(laneRight, hd);
      const zPadEdge = spec.side > 0 ? cz + hd : cz - hd;
      const zRoadEdge = roadZ;
      /* Continuous wide asphalt apron connecting both pump lanes cleanly to the street */
      const apronMinX = Math.min(inL.x, outL.x) - ROAD_W / 2;
      const apronMaxX = Math.max(inL.x, outL.x) + ROAD_W / 2;
      addRoadStrip(apronMinX, zPadEdge, apronMaxX, zRoadEdge);
      entryStart = { x: inL.x, z: roadZ };
      pumpStop = toWorld(laneCenterA, 1.2);
      exitEnd = { x: outL.x, z: roadZ };
    } else {
      const roadX = spec.roadPos;
      const inL = toWorld(laneLeft, hd), outL = toWorld(laneRight, hd);
      const xPadEdge = spec.side > 0 ? cx + hd : cx - hd;
      const apronMinZ = Math.min(inL.z, outL.z) - ROAD_W / 2;
      const apronMaxZ = Math.max(inL.z, outL.z) + ROAD_W / 2;
      addRoadStrip(xPadEdge, apronMinZ, roadX, apronMaxZ);
      entryStart = { x: roadX, z: inL.z };
      pumpStop = toWorld(laneCenterA, 1.2);
      exitEnd = { x: roadX, z: outL.z };
    }

    /* Route waypoints: Main Road approach -> Entry Driveway -> Pump Lane -> Stop & Refuel -> Exit Driveway -> Main Road departure */
    const pumpLaneA = toWorld(0, 1.2);
    const pumpLaneB = toWorld(6.6, 1.2);
    const entryA = toWorld(0, hd + 1);
    const exitA = toWorld(6.8, hd + 1);
    const exitTurnA = toWorld(6.8, -1.6);

    const stObj = {
      idx,
      name: brand.name,
      hex: brand.hex,
      x: cx,
      z: cz,
      w,
      d,
      padW,
      padD,
      rotY,
      rect: { x0: cx - padW / 2, x1: cx + padW / 2, z0: cz - padD / 2, z1: cz + padD / 2 },
      roadDir: spec.roadDir,
      roadPos: spec.roadPos,
      side: spec.side,
      pumpA: pumpLaneA,
      pumpB: pumpLaneB,
      entryStart,
      entryTurn: entryA,
      pumpStop,
      exitTurn: exitTurnA,
      exitEnd,
      exitA,
      ledMeshes,
      toWorld,
      grp, cx, cz, canopyY, canopyW, canopyD, brand,
    };

    /* Interactive refuel & repair spot right in the middle pump lane */
    if (typeof activity === 'function') {
      activity(pumpLaneA.x, pumpLaneA.z, brand.name + ' · Refuel & Wash', 25, () => {
        if (P.car && !P.car.dead) {
          if (typeof repair === 'function') repair(P.car);
          P.car.hp = P.car.def.hp;
          banner(brand.name, 'Tank full & vehicle repaired!', brand.hex, 2.2);
        } else {
          P.hp = Math.min(MAX_HP, (P.hp || MAX_HP) + 140);
          banner(brand.name, 'Grabbed coffee & snacks · +140 HP', brand.hex, 2.0);
        }
        Audio_.tone(587, 0.14, 0.12, 'triangle');
        Audio_.tone(880, 0.18, 0.1, 'sine');
      }, 4.8);
    }

    stations.push(stObj);
    return stObj;
  }

  /* Build all 5 verified gas stations */
  const martShelves = window.__martShelves = [];
  for (let i = 0; i < 5; i++) {
    const site = pickSite(REGIONS[i], i);
    buildStation(site, BRANDS[i], i);
  }

  /* ---------- AI Traffic visiting gas stations in and out ---------- */
  const gasCars = [];

  function buildStationRoute(st, laneIdx) {
    /* Smooth closed loop: main street approach -> enter station -> pull up to pump -> exit back onto main street -> loop around */
    const offRoad = 44;
    const laneX = laneIdx === 0 ? 0 : 6.6;
    const pIn = st.toWorld(laneX, st.d / 2 + 1.5);
    const pPump = st.toWorld(laneX, 1.0);
    const pOutFront = st.toWorld(laneX, -2.5);
    const pTurn = st.toWorld(laneX === 0 ? 7.2 : 10.2, 4.0);
    const pExit = st.toWorld(7.2, st.d / 2 + 1.5);

    if (st.roadDir === 'z') {
      const rz = st.roadPos;
      const west = { x: st.entryStart.x - offRoad, z: rz + 3.5 };
      const approach = { x: st.entryStart.x, z: rz + 3.5 };
      const depart = { x: st.exitEnd.x, z: rz - 3.5 };
      const east = { x: st.exitEnd.x + offRoad, z: rz - 3.5 };
      return [
        { x: west.x, z: west.z, spd: 11 },
        { x: approach.x, z: approach.z, spd: 8 },
        { x: pIn.x, z: pIn.z, spd: 6.5 },
        { x: pPump.x, z: pPump.z, spd: 4.5, stop: true },
        { x: pOutFront.x, z: pOutFront.z, spd: 5.5 },
        { x: pTurn.x, z: pTurn.z, spd: 5.5 },
        { x: pExit.x, z: pExit.z, spd: 6.5 },
        { x: depart.x, z: depart.z, spd: 8 },
        { x: east.x, z: east.z, spd: 11 },
        { x: east.x, z: rz + 3.5, spd: 7 },
      ];
    } else {
      const rx = st.roadPos;
      const north = { x: rx - 3.5, z: st.entryStart.z - offRoad };
      const approach = { x: rx - 3.5, z: st.entryStart.z };
      const depart = { x: rx + 3.5, z: st.exitEnd.z };
      const south = { x: rx + 3.5, z: st.exitEnd.z + offRoad };
      return [
        { x: north.x, z: north.z, spd: 11 },
        { x: approach.x, z: approach.z, spd: 8 },
        { x: pIn.x, z: pIn.z, spd: 6.5 },
        { x: pPump.x, z: pPump.z, spd: 4.5, stop: true },
        { x: pOutFront.x, z: pOutFront.z, spd: 5.5 },
        { x: pTurn.x, z: pTurn.z, spd: 5.5 },
        { x: pExit.x, z: pExit.z, spd: 6.5 },
        { x: depart.x, z: depart.z, spd: 8 },
        { x: south.x, z: south.z, spd: 11 },
        { x: rx - 3.5, z: south.z, spd: 7 },
      ];
    }
  }

  function spawnStationTraffic() {
    const types = ['sedan', 'hatch', 'truck', 'sport', 'sedan'];
    for (let i = 0; i < stations.length; i++) {
      const st = stations[i];
      for (let lane = 0; lane < 2; lane++) {
        const route = buildStationRoute(st, lane);
        const wpIdx = lane === 0 ? 3 : 0;
        const nextIdx = (wpIdx + 1) % route.length;
        const sp = route[wpIdx], np = route[nextIdx];
        const yaw = Math.atan2(np.x - sp.x, np.z - sp.z);
        const c = makeCar(types[(i + lane) % types.length], sp.x, sp.z, yaw);
        c.keep = true;
        c.driver = 'gas';
        c.ai = {
          gasStation: st,
          lane,
          route,
          wp: nextIdx,
          wait: lane === 0 ? rand(2.5, 5.0) : 0,
          stuck: 0,
        };
        gasCars.push(c);
      }
    }
  }

  function driveGasCar(c, dt) {
    const ai = c.ai;
    if (!ai || !ai.route || !ai.route.length) return;
    if (ai.wait > 0) {
      ai.wait -= dt;
      driveCar(c, dt, 0, 0, true);
      if (ai.wait <= 0 && Math.hypot(c.x - P.x, c.z - P.z) < 28) {
        Audio_.tone(740, 0.08, 0.04, 'sine');
      }
      return;
    }

    const tgt = ai.route[ai.wp];
    const dx = tgt.x - c.x, dz = tgt.z - c.z;
    const d = Math.hypot(dx, dz);
    if (d < (tgt.stop ? 2.6 : 4.2)) {
      if (tgt.stop) {
        ai.wait = rand(4.5, 7.2);
      }
      ai.wp = (ai.wp + 1) % ai.route.length;
    }

    const err = angDiff(Math.atan2(dx, dz), c.yaw);
    let want = tgt.spd || 7;
    if (Math.abs(err) > 0.55) want = Math.min(want, 4.2);

    /* Gently brake if another vehicle or the player is right ahead */
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    const inFront = (o, range) => {
      const lz = (o.x - c.x) * fx + (o.z - c.z) * fz;
      const lx = Math.abs((o.x - c.x) * fz - (o.z - c.z) * fx);
      return lz > 0 && lz < range && lx < 2.3;
    };
    if (cars.some(o => o !== c && inFront(o, 7.5)) || (!P.car && inFront(P, 6.5))) {
      want = 0;
    }

    const f = speedOf(c);
    ai.stuck = (want > 1 && Math.abs(f) < 0.6) ? ai.stuck + dt : 0;
    if (ai.stuck > 7) {
      ai.wp = (ai.wp + 1) % ai.route.length;
      ai.stuck = 0;
    }

    const thr = want <= 0.1 ? (f > 0.4 ? -0.9 : 0) : clamp((want - f) * 0.4, -0.7, 0.75);
    const brk = want <= 0.1 && Math.abs(f) < 1.2;
    driveCar(c, dt, thr, clamp(err * 2.3, -1, 1), brk);
  }

  /* Hook trafficDrive so updateCars invokes gas station driving exactly once per frame */
  const _trafficDriveGS = trafficDrive;
  trafficDrive = (c, dt) => {
    if (c.ai && c.ai.gasStation) return driveGasCar(c, dt);
    return _trafficDriveGS(c, dt);
  };

  spawnStationTraffic();

  /* Night lighting update for canopy soffits & pump status LEDs */
  let gsGlowT = 0;
  function updateStations(dt) {
    gsGlowT += dt;
    if (gsGlowT > 0.25) {
      gsGlowT = 0;
      const dark = typeof darkness === 'function' ? darkness() : 0;
      const col = dark > 0.35 ? 0xfff8dc : 0xdbeafe;
      for (const m of nightLights) m.color.setHex(col);
    }
    const pulse = (Math.sin(performance.now() * 0.005) > 0);
    for (let i = 0; i < stations.length; i++) {
      const st = stations[i];
      const busy = gasCars.some(c => c.ai && c.ai.gasStation === st && c.ai.wait > 0);
      for (let j = 0; j < st.ledMeshes.length; j++) {
        const lm = st.ledMeshes[j].material;
        lm.color.setHex(busy && (pulse || j % 2 === 0) ? 0xfbbf24 : 0x4ade80);
      }
    }
  }

  const _tickGS = tick;
  tick = dt => {
    _tickGS(dt);
    if (state === 'play' || state === 'down') updateStations(dt);
  };

  /* Draw gas station pads & connecting roads on minimap and full map */
  const _drawCityGS = drawCity;
  drawCity = (g, s) => {
    _drawCityGS(g, s);
    g.fillStyle = '#2d313a';
    for (const r of stationRoads) {
      g.fillRect(r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0);
    }
    for (const st of stations) {
      g.fillStyle = '#3a404c';
      g.fillRect(st.rect.x0, st.rect.z0, st.padW, st.padD);
      g.fillStyle = st.hex;
      if (st.roadDir === 'x') g.fillRect(st.x - 2.5, st.z - 5, 5, 10);
      else g.fillRect(st.x - 5, st.z - 2.5, 10, 5);
    }
  };

  /* Show fuel markers on minimap and big map */
  const _markersGS = markers;
  markers = () => {
    const list = _markersGS();
    for (const st of stations) {
      list.push({ x: st.x, z: st.z, c: st.hex, t: 'F' });
    }
    return list;
  };

  window.__gasStationList = stations;
  window.__gasStations = {
    count: stations.length,
    stations: stations.map(s => ({
      name: s.name,
      x: s.x,
      z: s.z,
      w: s.w,
      d: s.d,
      roadDir: s.roadDir,
      roadPos: s.roadPos,
      rect: s.rect,
    })),
    gasCars: gasCars.length,
    roads: stationRoads,
  };
})();
