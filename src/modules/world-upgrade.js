/* ================================================================================
   WORLD UPGRADE:
   - Expanded parking lots around malls & painted empty parking lines in open areas
   - Random parked cars/bikes in neighbourhoods & around malls
   - Dog walkers (citizens walking animated blocky dogs on leashes)
   - More accessible water/beach (wide ramps, extended South Beach Pier & water stairs)
   - Time-of-day beach population + glowing night bonfire
   - North Harbor Terminal scenic pier, controller booth, queue line & lifting gate
     (no flying/buggy custom vessels!)
   - Improved landmark skyline
   - Under-track SkyTrain stations with allocated waterfront/outer pathways & parking
     (zero roads blocked, zero buildings moved!)
   - Taxi stands across the city (Cab rides & Subway express travel)
   ================================================================================ */
{
  const WU_GROUP = new T.Group();
  scene.add(WU_GROUP);

  const wuBox = (w, h, d, m, x, y, z, hit = false, parent = WU_GROUP) => {
    const mesh = box(w, h, d, m, x, y, z, parent);
    if (hit && parent === WU_GROUP) addCollider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y + h / 2);
    return mesh;
  };
  const wuFlat = (w, d, m, x, y, z) => {
    const mesh = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    WU_GROUP.add(mesh);
    return mesh;
  };
  const lineM = new T.MeshBasicMaterial({ color: 0xf4f4ec, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const yellowLineM = new T.MeshBasicMaterial({ color: 0xf6c945, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const woodM = cm(0x9b7248);
  const darkWoodM = cm(0x5e4026);
  const railMetalM = mat(0xd4dae2, { metalness: 0.75, roughness: 0.3 });
  const boothGlassM = mat(0x9fd8f0, { transparent: true, opacity: 0.38, roughness: 0.08, metalness: 0.55 });
  const boothFrameM = mat(0x1f2a38, { roughness: 0.45, metalness: 0.5 });
  const asphaltWU = roadify(mat(0x323640, { roughness: 0.92 }));
  const tileFloorM = walkify(mat(0xcad0d8, { roughness: 0.75 }));
  const deckStoneM = stonify(mat(0xb8c0ca, { roughness: 0.85 }));
  const neonTeal = lit(0x3fe0c5);
  const neonPink = lit(0xff5d8f);
  const neonGold = lit(0xffd166);
  const neonBlue = lit(0x58c4ff);
  const beaconRed = lit(0xff3b3b);

  /* Helper: paint a crisp row of empty parking bays + optional parked vehicles */
  function paintParkingLot(x0, z0, x1, z1, alongX = true, fillChance = 0.28, addBollards = true, yBase = 0.032) {
    const w = x1 - x0, d = z1 - z0;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    wuFlat(w, d, asphaltWU, cx, yBase, cz);
    const stallW = 3.0, stallD = 5.6;
    const yLine = yBase + 0.016;
    if (alongX) {
      const rows = d >= 18 ? 2 : 1;
      for (let r = 0; r < rows; r++) {
        const rz = rows === 2 ? (r === 0 ? z0 + stallD / 2 + 0.6 : z1 - stallD / 2 - 0.6) : cz;
        const n = Math.floor((w - 2) / stallW);
        const startX = cx - (n * stallW) / 2;
        for (let i = 0; i <= n; i++) wuFlat(0.14, stallD, lineM, startX + i * stallW, yLine, rz);
        wuFlat(n * stallW + 0.14, 0.14, lineM, cx, yLine, rz + (r === 0 ? -stallD / 2 : stallD / 2));
        for (let i = 0; i < n; i++) {
          const sx = startX + i * stallW + stallW / 2;
          if (Math.random() < fillChance && Math.hypot(sx - P.x, rz - P.z) > 10) {
            const vtype = Math.random() < 0.22 ? pick(['bike', 'scooter', 'bicycle']) : pick(['sedan', 'hatch', 'sport', 'truck', 'van', 'muscle']);
            const c = makeCar(vtype, sx, rz, r === 0 ? 0 : Math.PI, pick(PAINT));
            if (c) { c.keep = true; c.driver = null; }
          }
        }
      }
      if (d >= 18) wuFlat(w - 4, 0.18, yellowLineM, cx, yLine, cz);
    } else {
      const cols = w >= 18 ? 2 : 1;
      for (let cl = 0; cl < cols; cl++) {
        const rx = cols === 2 ? (cl === 0 ? x0 + stallD / 2 + 0.6 : x1 - stallD / 2 - 0.6) : cx;
        const n = Math.floor((d - 2) / stallW);
        const startZ = cz - (n * stallW) / 2;
        for (let i = 0; i <= n; i++) wuFlat(stallD, 0.14, lineM, rx, yLine, startZ + i * stallW);
        wuFlat(0.14, n * stallW + 0.14, lineM, rx + (cl === 0 ? -stallD / 2 : stallD / 2), yLine, cz);
      }
      if (w >= 18) wuFlat(0.18, d - 4, yellowLineM, cx, yLine, cz);
    }
    if (addBollards) {
      for (const [bx, bz] of [[x0 + 0.5, z0 + 0.5], [x1 - 0.5, z0 + 0.5], [x0 + 0.5, z1 - 0.5], [x1 - 0.5, z1 - 0.5]]) {
        wuBox(0.22, 0.9, 0.22, yellowLineM, bx, yBase + 0.45, bz);
      }
    }
  }

  /* ---------- 1. EXPANDED MALL & OPEN-AREA PARKING LOTS ---------- */
  paintParkingLot(EDGE + 82, -112, EDGE + 162, -88, true, 0.42);
  paintParkingLot(EDGE + 150, -76, EDGE + 178, -28, false, 0.25);
  paintParkingLot(EDGE + 38, 152, EDGE + 122, 174, true, 0.35);
  paintParkingLot(EDGE + 38, -278, EDGE + 122, -254, true, 0.28);
  paintParkingLot(EDGE + 132, -56, EDGE + 166, -12, false, 0.38);
  paintParkingLot(-185, EDGE - 34, -120, EDGE - 12, true, 0.2);
  paintParkingLot(105, EDGE - 34, 175, EDGE - 12, true, 0.2);
  paintParkingLot(-35, EDGE - 34, 35, EDGE - 12, true, 0.18);
  {
    let painted = 0;
    for (let gi = 0; gi < N && painted < 28; gi++) {
      for (let gj = 0; gj < N && painted < 28; gj++) {
        const bx = blockC(gi), bz = blockC(gj);
        for (const [ox, oz] of [[-14, -14], [14, -14], [-14, 14], [14, 14], [0, 0]]) {
          const x0 = bx + ox - 9, x1 = bx + ox + 9, z0 = bz + oz - 6, z1 = bz + oz + 6;
          if (painted < 28 && Math.abs(x0) < EDGE - 14 && Math.abs(z0) < EDGE - 14 && typeof freeRect === 'function' && freeRect(x0, x1, z0, z1, 2.2)) {
            paintParkingLot(x0, z0, x1, z1, true, 0.12, false);
            painted++;
            break;
          }
        }
      }
    }
  }

  /* ---------- 2. NEIGHBOURHOOD PARKED CARS & BIKES ---------- */
  const neighBikes = ['bike', 'scooter', 'bicycle', 'chopper'];
  const neighCars = ['sedan', 'hatch', 'muscle', 'truck', 'sport', 'van'];
  const vibrantCars = [0xe84855, 0x2ec4b6, 0xffbe0b, 0x3a86ff, 0xff6b35, 0x8338ec, 0x52b788, 0xf7ede2, 0xe76f51, 0x118ab2];
  for (let i = 0; i < STREETS.length; i++) {
    const z = STREETS[i];
    for (let x = EW0 + 28; x < X1 - 60; x += 48) {
      if (Math.hypot(x - HM.cx, z - HM.cz) < 42) continue;
      if (Math.random() < 0.72) {
        const side = Math.random() < 0.5 ? -1 : 1;
        const type = Math.random() < 0.34 ? pick(neighBikes) : pick(neighCars);
        const c = makeCar(type, x, z + side * 4.5, side > 0 ? Math.PI / 2 : -Math.PI / 2, pick(vibrantCars));
        if (c) { c.keep = true; c.driver = null; }
      }
    }
  }

  /* ---------- 3. DOG WALKERS (CITIZENS + ANIMATED BLOCKY DOGS ON LEASHES) ---------- */
  const dogWalkers = [];
  const dogColors = [0xc98a4a, 0x5c3c24, 0xf0e4cf, 0x2c2e35, 0xd8a86a, 0x8d5b3e];
  function buildDog(col) {
    const g = new T.Group();
    const fur = cm(col), dark = cm(0x1f1e1c);
    wuBox(0.32, 0.28, 0.58, fur, 0, 0.34, 0, false, g);
    wuBox(0.24, 0.24, 0.26, fur, 0, 0.46, 0.36, false, g);
    wuBox(0.12, 0.1, 0.14, dark, 0, 0.42, 0.52, false, g);
    for (const ex of [-0.1, 0.1]) wuBox(0.06, 0.12, 0.08, dark, ex, 0.56, 0.32, false, g);
    const tail = new T.Group();
    tail.position.set(0, 0.42, -0.3);
    wuBox(0.07, 0.24, 0.07, fur, 0, 0.1, -0.06, false, tail).rotation.x = -0.5;
    g.add(tail);
    const legs = [];
    for (const [lx, lz] of [[-0.11, 0.18], [0.11, 0.18], [-0.11, -0.18], [0.11, -0.18]]) {
      const p = new T.Group(); p.position.set(lx, 0.24, lz);
      wuBox(0.08, 0.24, 0.08, fur, 0, -0.12, 0, false, p);
      g.add(p); legs.push(p);
    }
    g.tail = tail; g.legs = legs;
    WU_GROUP.add(g);
    return g;
  }
  const leashM = new T.LineBasicMaterial({ color: 0xe63946 });
  const walkerPaths = [
    [-160, EDGE + 8, 160, EDGE + 8],
    [-120, roadAt(4) + 12, 120, roadAt(4) + 12],
    [EW0 + 18, STREETS[1] - 7.5, X1 - 65, STREETS[1] - 7.5],
    [EW0 + 18, STREETS[4] + 7.5, X1 - 65, STREETS[4] + 7.5],
    [roadAt(2) + 11, -180, roadAt(2) + 11, 180],
    [roadAt(6) - 11, -180, roadAt(6) - 11, 180],
    [-180, roadAt(2) + 11, 180, roadAt(2) + 11],
    [-180, roadAt(6) - 11, 180, roadAt(6) - 11],
  ];
  for (let i = 0; i < 16; i++) {
    const p = walkerPaths[i % walkerPaths.length];
    const dir = i % 2 === 0 ? 1 : -1;
    const t = Math.random();
    const m = person(pick([0xff5d8f, 0x3fe0c5, 0xffbe0b, 0x3a86ff, 0xe8e4da, 0x70e000, 0xfb5607]), pick([0x252d3d, 0x495057, 0xd8c3a5]));
    const dog = buildDog(dogColors[i % dogColors.length]);
    const lg = new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]);
    const leash = new T.Line(lg, leashM);
    WU_GROUP.add(leash);
    dogWalkers.push({ m, dog, leash, p, t, dir, speed: rand(1.1, 1.8), phase: rand(0, 6.28), anim: { mesh: m } });
  }

  /* ---------- 4. MORE ACCESSIBLE WATER & BEACH + SOUTH BEACH PIER ---------- */
  for (const rx of [-220, -60, 140, 260]) {
    wuFlat(10, 18, woodM, rx, 0.08, EDGE + 14);
    for (const e of [-4.8, 4.8]) wuBox(0.3, 1.0, 18, darkWoodM, rx + e, 0.5, EDGE + 14);
    sign('BEACH ACCESS', '#3fe0c5', rx, 3.2, EDGE + 5.5, Math.PI, 6.5);
  }
  const SP_X = 60, SP_Z0 = EDGE + 20, SP_Z1 = EDGE + 132, SP_W = 11;
  wuBox(SP_W, 0.6, SP_Z1 - SP_Z0, woodM, SP_X, 0.45, (SP_Z0 + SP_Z1) / 2);
  for (let pz = SP_Z0 + 6; pz <= SP_Z1; pz += 14) {
    for (const ex of [-SP_W / 2 + 0.6, SP_W / 2 - 0.6]) {
      wuBox(0.55, 5.2, 0.55, darkWoodM, SP_X + ex, -1.8, pz);
      wuBox(0.18, 1.15, 0.18, railMetalM, SP_X + ex, 1.3, pz);
      if (pz % 28 === (SP_Z0 + 6) % 28) {
        wuBox(0.16, 3.2, 0.16, boothFrameM, SP_X + ex, 2.3, pz);
        wuBox(0.4, 0.35, 0.4, neonGold, SP_X + ex, 4.0, pz);
      }
    }
  }
  for (const ex of [-SP_W / 2 + 0.35, SP_W / 2 - 0.35]) {
    wuBox(0.14, 0.14, SP_Z1 - SP_Z0 - 12, railMetalM, SP_X + ex, 1.8, (SP_Z0 + SP_Z1) / 2);
  }
  for (let st = 0; st < 5; st++) {
    wuBox(3.4, 0.25, 1.1, woodM, SP_X + SP_W / 2 + 1.6, 0.3 - st * 0.35, EDGE + 68 + st * 0.9);
  }
  wuBox(24, 0.7, 14, woodM, SP_X, 0.45, SP_Z1 + 5);
  sign('SOUTH BEACH PIER', '#ffb347', SP_X, 4.8, SP_Z0 + 2, Math.PI, 10);

  const fireBase = wuBox(1.8, 0.35, 1.8, cm(0x4a3d34), -32, 0.18, EDGE + 28);
  const fireGlow = new T.PointLight(0xff8a30, 0, 18);
  fireGlow.position.set(-32, 1.4, EDGE + 28);
  WU_GROUP.add(fireGlow);
  const fireFlame = wuBox(0.75, 1.1, 0.75, lit(0xff7722), -32, 0.85, EDGE + 28);
  const todBeach = [];
  for (let i = 0; i < 24; i++) {
    const mode = i < 9 ? 'sun' : i < 16 ? 'stroll' : i < 21 ? 'swim' : 'fire';
    const bx = mode === 'fire' ? -32 + Math.cos(i * 2.1) * 3.8 : rand(-240, 260);
    const bz = mode === 'fire' ? EDGE + 28 + Math.sin(i * 2.1) * 3.8
      : mode === 'swim' ? rand(EDGE + 52, EDGE + 88)
      : mode === 'sun' ? rand(EDGE + 19, EDGE + 34)
      : rand(EDGE + 12, EDGE + 40);
    const m = person(pick([0xff5d8f, 0x3fe0c5, 0xffd166, 0x3a86ff, 0xfb8500, 0xf4f1e8]), pick([0x2ec4b6, 0xe63946, 0x1d3557, 0xffbe0b]));
    if (mode === 'sun') wuFlat(1.3, 2.3, cm(pick([0xff5d8f, 0x3fe0c5, 0xffbe0b, 0x3a86ff])), bx, 0.04, bz);
    todBeach.push({ m, mode, x: bx, z: bz, baseX: bx, baseZ: bz, yaw: rand(0, 6.28), phase: rand(0, 6.28), anim: { mesh: m } });
  }

  /* ---------- 5. NORTH HARBOR TERMINAL BOOTH, QUEUE & GATE (no custom flying vessels) ---------- */
  const NP_X = roadAt(4);
  const NP_Z_END = -EDGE - 94;
  wuBox(34, 0.7, 94, woodM, NP_X, 0.25, -EDGE - 47);
  for (const px of [NP_X - 16, NP_X + 16]) {
    for (let pz = -EDGE - 12; pz >= NP_Z_END + 6; pz -= 18) wuBox(0.8, 5.5, 0.8, darkWoodM, px, -2.1, pz);
  }
  wuBox(26, 0.45, 18, cm(0x1f3c58), NP_X, 5.2, -EDGE - 26);
  for (const px of [NP_X - 11, NP_X + 11]) for (const pz of [-EDGE - 19, -EDGE - 33]) wuBox(0.45, 5.2, 0.45, railMetalM, px, 2.6, pz);
  sign('SALTLINE HARBOR TERMINAL', '#3fe0c5', NP_X, 6.6, -EDGE - 16.5, 0, 16);

  const BOOTH_X = NP_X - 7.5, BOOTH_Z = -EDGE - 14;
  wuBox(4.2, 3.1, 3.8, stuccoW(0xeef2f6), BOOTH_X, 1.85, BOOTH_Z, true);
  wuBox(4.6, 0.35, 4.4, cm(0x142b44), BOOTH_X, 3.55, BOOTH_Z);
  wuBox(3.6, 1.35, 0.14, boothGlassM, BOOTH_X, 2.2, BOOTH_Z + 1.92);
  wuBox(3.6, 1.35, 0.14, boothGlassM, BOOTH_X + 2.12, 2.2, BOOTH_Z);
  wuBox(4.4, 0.18, 0.18, neonTeal, BOOTH_X, 3.72, BOOTH_Z + 2.2);
  sign('HARBOR BOOTH', '#ffd166', BOOTH_X, 4.2, BOOTH_Z + 2.0, 0, 5.4);
  const clerk = person(0x1d3557, 0x11151d, 0xffd166);
  clerk.position.set(BOOTH_X, 0.4, BOOTH_Z + 0.5);
  WU_GROUP.add(clerk);

  for (let i = 0; i < 6; i++) {
    const qz = BOOTH_Z + 3.2 + i * 2.2;
    wuBox(0.14, 1.05, 0.14, railMetalM, NP_X - 3.6, 0.85, qz);
    wuBox(0.14, 1.05, 0.14, railMetalM, NP_X + 0.6, 0.85, qz);
    if (i < 5) {
      wuBox(0.06, 0.08, 2.2, neonPink, NP_X - 3.6, 1.12, qz + 1.1);
      wuBox(0.06, 0.08, 2.2, neonPink, NP_X + 0.6, 1.12, qz + 1.1);
    }
  }
  const gatePivot = new T.Group();
  gatePivot.position.set(NP_X - 3.5, 1.15, BOOTH_Z + 1.6);
  wuBox(0.32, 1.35, 0.32, boothFrameM, NP_X - 3.6, 0.72, BOOTH_Z + 1.6);
  wuBox(4.0, 0.14, 0.14, cm(0xe63946), 2.0, 0, 0, false, gatePivot);
  wuBox(0.7, 0.15, 0.15, white10, 1.0, 0, 0, false, gatePivot);
  wuBox(0.7, 0.15, 0.15, white10, 2.6, 0, 0, false, gatePivot);
  WU_GROUP.add(gatePivot);
  let gateOpenT = 0, gateAng = 0;

  const queueNPCs = [];
  for (let i = 0; i < 8; i++) {
    const m = person(pick([0xe63946, 0x457b9d, 0xf4a261, 0x2a9d8f, 0xe9c46a, 0x8ecae6, 0xfb8500, 0xb5838d]), pick([0x1d2d44, 0x343a40, 0xd8c3a5]));
    queueNPCs.push({ m, slot: i, phase: rand(0, 6.28), state: 'queue', walkZ: BOOTH_Z + 1.2, anim: { mesh: m } });
  }
  let nextGateDispatch = 4.5;

  /* ---------- 6. EASTBAY & WESTPOINT CONDO/SKYLINE DISTRICTS (ZERO OVERLAP, ROADS, PARKING & TEXTURED WINDOWS) ---------- */
  const newWinMats = [];
  const curbStoneM = stonify(mat(0xc4cbd4, { roughness: 0.85 }));
  const lobbyGlowM = new T.MeshStandardMaterial({ color: 0xffe4b8, emissive: 0xffc878, emissiveIntensity: 0.35, roughness: 0.4 });
  const trimDarkM = mat(0x232a36, { roughness: 0.4, metalness: 0.65 });
  const doorGlassM = mat(0x7cc8e8, { transparent: true, opacity: 0.52, roughness: 0.08, metalness: 0.6 });
  const lawnWU = cm(0x4b8948);

  const wuRoad = (x0, z0, x1, z1, hasWalks = true, walkW = 3) => {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const alongX = w >= d;
    wuFlat(w, d, asphaltWU, cx, 0.025, cz);
    const len = alongX ? w : d;
    for (let a = 6; a < len - 4; a += 9) {
      wuFlat(alongX ? 3.4 : 0.28, alongX ? 0.28 : 3.4, yellowLineM, alongX ? x0 + a : cx, 0.04, alongX ? cz : z0 + a);
    }
    if (hasWalks) {
      if (alongX) {
        wuFlat(w, walkW, tileFloorM, cx, 0.048, z0 - walkW / 2);
        wuFlat(w, walkW, tileFloorM, cx, 0.048, z1 + walkW / 2);
      } else {
        wuFlat(walkW, d, tileFloorM, x0 - walkW / 2, 0.048, cz);
        wuFlat(walkW, d, tileFloorM, x1 + walkW / 2, 0.048, cz);
      }
    }
  };
  const wuCrosswalk = (cx, cz, span, alongX) => {
    for (let k = -span / 2 + 1.0; k <= span / 2 - 1.0; k += 1.9) {
      wuFlat(alongX ? 0.85 : 2.6, alongX ? 2.6 : 0.85, lineM, alongX ? cx + k : cx, 0.044, alongX ? cz : cz + k);
    }
  };
  const makeWinMat = (wallHex, glassHex, litHex, texType) => {
    const [day, night] = winTex(wallHex, glassHex, litHex);
    const texFn = texType === 'brick' ? brickify : texType === 'stone' ? stonify : stuccofy;
    const m = texFn(mat(0xffffff, { map: day, emissiveMap: night, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.72 }), true);
    newWinMats.push(m);
    return m;
  };
  const makePodiumMat = (wallHex, texType) => {
    const col = parseInt(wallHex.replace('#', ''), 16);
    const fn = texType === 'brick' ? brickW : texType === 'stone' ? stoneW : stuccoW;
    return fn(col);
  };
  const makeUvBox = (w, h, d, sideMat, topMat) => {
    const geo = new T.BoxGeometry(w, h, d);
    const uv = geo.attributes.uv, nr = geo.attributes.normal;
    for (let i = 0; i < uv.count; i++) {
      const span = Math.abs(nr.getX(i)) > 0.5 ? d : w;
      uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(span / 12)), uv.getY(i) * Math.max(1, Math.round(h / 12)));
    }
    const mesh = new T.Mesh(geo, [sideMat, sideMat, topMat, topMat, sideMat, sideMat]);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  };

  function buildCondoTower(spec) {
    const { name, x, z, w, d, h, wall, glass, litCol, tex, accent, faceX = 1, faceZ = 0 } = spec;
    const winM = makeWinMat(wall, glass, litCol, tex);
    const podM = makePodiumMat(wall, tex);
    const pw = w + 2.4, pd = d + 2.4, podH = 6.2;

    // Plaza apron under building
    wuFlat(pw + 5.6, pd + 5.6, tileFloorM, x, 0.052, z);

    const g = new T.Group();
    g.position.set(x, 0, z);

    // Ground / First Floor Podium with textured base, glass storefront windows, mullions & glowing lobby
    wuBox(pw, 0.7, pd, curbStoneM, 0, 0.35, 0, false, g);
    wuBox(pw - 1.2, podH - 1.5, pd - 1.2, lobbyGlowM, 0, 0.7 + (podH - 1.5) / 2, 0, false, g);
    // Corner masonry piers
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      wuBox(2.2, podH, 2.2, podM, sx * (pw / 2 - 1.1), podH / 2, sz * (pd / 2 - 1.1), false, g);
    }
    // Wrap-around clear glass curtain panes + vertical mullions on all 4 facades
    const glH = podH - 2.0, glY = 0.8 + glH / 2;
    for (const sz of [-1, 1]) {
      wuBox(pw - 4.4, glH, 0.14, boothGlassM, 0, glY, sz * (pd / 2 - 0.25), false, g);
      const count = Math.max(2, Math.floor((pw - 4.4) / 3.8));
      for (let i = 0; i <= count; i++) {
        const mx = -(pw - 4.4) / 2 + i * ((pw - 4.4) / count);
        wuBox(0.22, glH + 0.2, 0.28, trimDarkM, mx, glY, sz * (pd / 2 - 0.2), false, g);
      }
      wuBox(pw, 0.26, 0.42, trimDarkM, 0, 0.85, sz * (pd / 2 - 0.1), false, g);
      wuBox(pw, 0.32, 0.46, trimDarkM, 0, podH - 1.05, sz * (pd / 2 - 0.1), false, g);
    }
    for (const sx of [-1, 1]) {
      wuBox(0.14, glH, pd - 4.4, boothGlassM, sx * (pw / 2 - 0.25), glY, 0, false, g);
      const count = Math.max(2, Math.floor((pd - 4.4) / 3.8));
      for (let i = 0; i <= count; i++) {
        const mz = -(pd - 4.4) / 2 + i * ((pd - 4.4) / count);
        wuBox(0.28, glH + 0.2, 0.22, trimDarkM, sx * (pw / 2 - 0.2), glY, mz, false, g);
      }
      wuBox(0.42, 0.26, pd, trimDarkM, sx * (pw / 2 - 0.1), 0.85, 0, false, g);
      wuBox(0.46, 0.32, pd, trimDarkM, sx * (pw / 2 - 0.1), podH - 1.05, 0, false, g);
    }
    // Podium cornice slab + subtle accent trim
    wuBox(pw + 0.8, 0.9, pd + 0.8, podM, 0, podH - 0.35, 0, false, g);
    wuBox(pw + 1.0, 0.22, pd + 1.0, accent, 0, podH + 0.16, 0, false, g);

    // Entrance canopy, double glass doors, columns & road-facing condo sign
    const yaw = Math.atan2(faceX, faceZ);
    const ent = new T.Group();
    ent.rotation.y = yaw;
    const frontOff = Math.abs(faceX) > 0.5 ? pw / 2 : pd / 2;
    wuBox(4.8, 3.3, 0.24, doorGlassM, 0, 1.75, frontOff + 0.08, false, ent);
    wuBox(0.24, 3.4, 0.32, trimDarkM, 0, 1.75, frontOff + 0.12, false, ent);
    wuBox(8.2, 0.42, 3.4, trimDarkM, 0, 3.7, frontOff + 1.65, false, ent);
    wuBox(8.4, 0.16, 3.5, accent, 0, 3.94, frontOff + 1.68, false, ent);
    for (const cx of [-3.6, 3.6]) wuBox(0.32, 3.7, 0.32, railMetalM, cx, 1.85, frontOff + 3.05, false, ent);
    for (const px of [-5.2, 5.2]) {
      wuBox(1.8, 0.65, 1.8, curbStoneM, px, 0.325, frontOff + 1.5, false, ent);
      wuBox(1.3, 0.9, 1.3, lawnWU, px, 0.72, frontOff + 1.5, false, ent);
    }
    g.add(ent);
    const signHex = accent === neonTeal ? '#3fe0c5' : accent === neonPink ? '#ff5d8f' : accent === neonGold ? '#ffd166' : '#58c4ff';
    sign(name.toUpperCase(), signHex, x + faceX * (frontOff + 1.85), 5.15, z + faceZ * (frontOff + 1.85), yaw, 10.5);

    // Main residential tower shaft with procedural day/night glowing windows & brick/stone/stucco texture
    const mainH = Math.round(h * 0.68);
    const mainMesh = makeUvBox(w, mainH, d, winM, roofMat);
    mainMesh.position.set(0, podH + mainH / 2, 0);
    g.add(mainMesh);
    wuBox(w + 0.6, 0.55, d + 0.6, podM, 0, podH + mainH, 0, false, g);
    wuBox(w + 0.8, 0.22, d + 0.8, accent, 0, podH + mainH + 0.35, 0, false, g);

    // Upper setback penthouse tier
    const tw = Math.round(w * 0.76), td = Math.round(d * 0.76), topH = Math.round(h * 0.24);
    const topMesh = makeUvBox(tw, topH, td, winM, roofMat);
    topMesh.position.set(0, podH + mainH + topH / 2, 0);
    g.add(topMesh);
    wuBox(tw + 0.6, 0.55, td + 0.6, podM, 0, podH + mainH + topH, 0, false, g);
    wuBox(tw + 0.75, 0.22, td + 0.75, accent, 0, podH + mainH + topH + 0.35, 0, false, g);

    // Crown mechanical box + optional spire/beacon on tall landmark towers
    const crownY = podH + mainH + topH;
    wuBox(tw * 0.48, 4.2, td * 0.48, podM, 0, crownY + 2.1, 0, false, g);
    wuBox(tw * 0.52, 0.35, td * 0.52, trimDarkM, 0, crownY + 4.3, 0, false, g);
    if (h >= 115) {
      wuBox(0.46, 18, 0.46, railMetalM, 0, crownY + 4.3 + 9, 0, false, g);
      wuBox(0.95, 0.95, 0.95, beaconRed, 0, crownY + 4.3 + 18, 0, false, g);
    }

    WU_GROUP.add(g);
    addCollider(x - pw / 2, x + pw / 2, z - pd / 2, z + pd / 2, podH + mainH + topH);
    BLD.push([x, z, pw, pd]);
  }

  // ---- EASTBAY WATERFRONT CONDO & SKYLINE DISTRICT (x: 910..1144, z: -268..+268 — zero overlap!) ----
  wuBox(234, 4.6, 536, deckStoneM, 1027, -2.3, 0);
  // Seawall outer railings
  wuBox(0.45, 1.0, 536, railMetalM, 1143.6, 0.5, 0);
  wuBox(234, 1.0, 0.45, railMetalM, 1027, 0.5, -267.6);
  wuBox(234, 1.0, 0.45, railMetalM, 1027, 0.5, 267.6);
  // 6 causeway bridges + E-W connector streets extending Calder Hills STREETS straight to Skyline Promenade
  for (const z of STREETS) {
    wuBox(38, 4.6, 22, deckStoneM, 893, -2.3, z);
    wuRoad(876, z - 6, 1129, z + 6, true, 3);
    wuCrosswalk(934, z, 11, false);
    wuCrosswalk(954, z, 11, false);
    wuCrosswalk(1034, z, 11, false);
    wuCrosswalk(1054, z, 11, false);
    wuCrosswalk(1115, z, 11, false);
  }
  // 3 new North-South avenues linking all Eastbay condo blocks
  wuRoad(938, -236, 950, 236, true, 3);
  wuRoad(1038, -236, 1050, 236, true, 3);
  wuRoad(1119, -236, 1129, 236, true, 3);
  for (const rx of [944, 1044]) for (const z of STREETS) {
    wuCrosswalk(rx, z - 9.5, 11, true);
    wuCrosswalk(rx, z + 9.5, 11, true);
  }
  // Eastbay Central Waterfront Park & Visitor Parking (between z = -41 and z = +41)
  wuFlat(76, 74, lawnWU, 994, 0.032, 0);
  wuFlat(82, 12, tileFloorM, 994, 0.045, 0);
  paintParkingLot(958, -33, 1030, -10, true, 0.2, true, 0.04);
  paintParkingLot(958, 10, 1030, 33, true, 0.2, true, 0.04);
  paintParkingLot(1058, -30, 1112, 30, false, 0.22, true, 0.04);

  // 8 textured, windowed Eastbay condos & towers + dedicated adjacent parking lots
  const eastbaySpecs = [
    { name: 'Saltline Bay Condos',   x: 978,  z: -185, w: 30, d: 26, h: 84,  wall: '#e5dccb', glass: '#3f5f75', litCol: '#ffd891', tex: 'stucco', accent: neonGold, faceX: 1, faceZ: 0 },
    { name: 'Harborview Tower',      x: 978,  z: -95,  w: 28, d: 28, h: 116, wall: '#8d9ba8', glass: '#264259', litCol: '#c6ecff', tex: 'stone',  accent: neonTeal, faceX: 1, faceZ: 0 },
    { name: 'Suncrest Residences',   x: 978,  z: 95,   w: 30, d: 26, h: 96,  wall: '#b56b58', glass: '#354858', litCol: '#ffc970', tex: 'brick',  accent: neonGold, faceX: 1, faceZ: 0 },
    { name: 'Boardwalk Sky Condos',  x: 978,  z: 185,  w: 28, d: 28, h: 108, wall: '#d7dfe4', glass: '#365a73', litCol: '#ffe6c0', tex: 'stucco', accent: neonPink, faceX: 1, faceZ: 0 },
    { name: 'Marina Crest Spire',    x: 1084, z: -200, w: 28, d: 24, h: 138, wall: '#6f8094', glass: '#243a4f', litCol: '#e4f3ff', tex: 'stone',  accent: neonBlue, faceX: -1, faceZ: 0 },
    { name: 'Oceanic Lofts',         x: 1084, z: -110, w: 26, d: 24, h: 78,  wall: '#a65d4f', glass: '#32424f', litCol: '#ffd082', tex: 'brick',  accent: neonGold, faceX: -1, faceZ: 0 },
    { name: 'Seaglass Pinnacle',     x: 1084, z: 80,   w: 28, d: 24, h: 128, wall: '#cfd5da', glass: '#2f5066', litCol: '#d6f4ff', tex: 'stone',  accent: neonTeal, faceX: -1, faceZ: 0 },
    { name: 'Pacific Terrace',       x: 1084, z: 170,  w: 26, d: 24, h: 90,  wall: '#d9be9f', glass: '#3b5263', litCol: '#ffe0b5', tex: 'stucco', accent: neonPink, faceX: -1, faceZ: 0 },
  ];
  for (const s of eastbaySpecs) buildCondoTower(s);
  // Dedicated painted parking lots beside every Eastbay condo/tower
  paintParkingLot(1002, -214, 1031, -156, false, 0.24, true, 0.04);
  paintParkingLot(1002, -124, 1031, -66,  false, 0.26, true, 0.04);
  paintParkingLot(1002, 66,   1031, 124,  false, 0.24, true, 0.04);
  paintParkingLot(1002, 156,  1031, 214,  false, 0.22, true, 0.04);
  paintParkingLot(1057, -180, 1112, -154, true,  0.22, true, 0.04);
  paintParkingLot(1057, -90,  1112, -64,  true,  0.24, true, 0.04);
  paintParkingLot(1057, 100,  1112, 126,  true,  0.24, true, 0.04);
  paintParkingLot(1057, 190,  1112, 216,  true,  0.22, true, 0.04);

  // ---- WESTPOINT SKYLINE DISTRICT (x: -1126..-910, z: -268..+268 — zero overlap!) ----
  wuBox(216, 4.6, 536, deckStoneM, -1018, -2.3, 0);
  wuBox(0.45, 1.0, 536, railMetalM, -1125.6, 0.5, 0);
  wuBox(216, 1.0, 0.45, railMetalM, -1018, 0.5, -267.6);
  wuBox(216, 1.0, 0.45, railMetalM, -1018, 0.5, 267.6);
  const WEST_ROADS = [-236, -88, 88, 236];
  for (const z of WEST_ROADS) {
    wuBox(38, 4.6, 24, deckStoneM, -893, -2.3, z);
    wuRoad(-1054, z - 7, -876, z + 7, true, 3);
    wuCrosswalk(-934, z, 13, false);
    wuCrosswalk(-954, z, 13, false);
    wuCrosswalk(-1038, z, 13, false);
  }
  wuRoad(-950, -243, -938, 243, true, 3);
  wuRoad(-1054, -243, -1042, 243, true, 3);
  wuRoad(-1042, -6, -950, 6, true, 3);
  for (const z of WEST_ROADS) {
    wuCrosswalk(-944, z - 10.5, 11, true);
    wuCrosswalk(-944, z + 10.5, 11, true);
  }
  const westpointSpecs = [
    { name: 'Westpoint Tower',   x: -996, z: -182, w: 32, d: 28, h: 124, wall: '#7b8999', glass: '#264159', litCol: '#d4f0ff', tex: 'stone',  accent: neonTeal, faceX: 0, faceZ: 1 },
    { name: 'Sunset Bay Condos', x: -996, z: 182,  w: 32, d: 28, h: 102, wall: '#dfd0b8', glass: '#3c586e', litCol: '#ffd894', tex: 'stucco', accent: neonPink, faceX: 0, faceZ: -1 },
  ];
  for (const s of westpointSpecs) buildCondoTower(s);
  paintParkingLot(-1032, -156, -960, -108, true, 0.24, true, 0.04);
  paintParkingLot(-1032, 108,  -960, 156,  true, 0.24, true, 0.04);
  paintParkingLot(-1032, -70,  -960, -18,  true, 0.2,  true, 0.04);
  paintParkingLot(-1032, 18,   -960, 70,   true, 0.2,  true, 0.04);
  // Subtle street lamps along Eastbay Blvd & Westpoint Blvd
  for (const z of [-200, -160, -120, -75, -20, 20, 75, 120, 160, 200]) {
    for (const lx of [936, 1036, -936, -1056]) {
      wuBox(0.22, 4.4, 0.22, trimDarkM, lx, 2.2, z);
      wuBox(0.55, 0.22, 0.55, neonGold, lx, 4.45, z);
    }
  }
  // Lively crowd walkers across Eastbay Waterfront Condos & Westpoint Skyline (all wake-able + full ragdoll!)
  const wuWalker = (x0, z0, x1, z1, n) => {
    for (let i = 0; i < n; i++) {
      const p = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
      const t = Math.random();
      member({ x: lerp(x0, x1, t), z: i % 2 ? z0 : z1, path: p, leg: i % 2 ? 1 : 3, v: rand(.95, 1.55), keep14: true });
    }
  };
  wuWalker(958, -32, 1030, 32, 16);
  wuWalker(1056, -24, 1110, 24, 10);
  for (const s of eastbaySpecs) wuWalker(s.x - s.w / 2 - 4, s.z - s.d / 2 - 4, s.x + s.w / 2 + 4, s.z + s.d / 2 + 4, 4);
  for (const s of westpointSpecs) wuWalker(s.x - s.w / 2 - 4, s.z - s.d / 2 - 4, s.x + s.w / 2 + 4, s.z + s.d / 2 + 4, 6);
  wuWalker(-1034, -150, -958, -110, 6);
  wuWalker(-1034, 110, -958, 150, 6);
  wuWalker(-1034, -64, -958, -22, 5);
  wuWalker(-1034, 22, -958, 64, 5);

  /* ---------- 7. UNDER-TRACK SKYTRAIN STATIONS WITH WATERFRONT/OUTER PATHWAYS & PARKING ---------- */
  const stationDrops = new Map();
  async function openStationMenu(curName) {
    const opts = stations.filter(s => s.name !== curName).map(s => [`${s.name} — $5`, s.name, '']);
    opts.push(['Close', null]);
    const targetName = await dialog.ask(
      `${curName} Station`,
      'Saltline SkyTrain Express — concourse under the tracks with waterfront parking. Pick a station:',
      opts
    );
    if (!targetName) return;
    const dest = stations.find(s => s.name === targetName);
    if (!dest) return;
    if (save.money < 5) return banner('Need $5', 'SkyTrain fare is $5', '#ff6a6a', 1.8);
    cash(-5);
    fade();
    const drop = stationDrops.get(dest.name) || { x: dest.gx, z: dest.gz };
    P.car = null; P.mesh.visible = true;
    P.x = drop.x; P.z = drop.z; P.y = 0; P.mesh.position.set(P.x, 0, P.z); scrollMap();
    banner(`${dest.name} Station`, 'SkyTrain arrived · -$5', '#58c4ff', 2.4);
  }

  for (const st of stations) {
    // True centerline directly UNDER the elevated SkyTrain beam
    const tx = st.px - st.inX * 4.4;
    const tz = st.pz - st.inZ * 4.4;
    // Outward / waterfront side (away from ALL city roads and buildings!)
    const outX = -st.inX;
    const outZ = -st.inZ;
    const alongX = st.ax === 1;
    const len = 30, hallDepth = 6.2;

    // 1. Compact glass-and-stone station concourse directly UNDER the elevated track (never enters roads!)
    const cw = alongX ? len : hallDepth;
    const cd = alongX ? hallDepth : len;
    wuFlat(cw + 2, cd + 2, tileFloorM, tx, 0.06, tz);
    wuBox(cw, 0.55, cd, cm(0x182a42), tx, 5.4, tz);
    wuBox(cw + 0.3, 0.22, cd + 0.3, neonBlue, tx, 5.7, tz);
    // Support pillars strictly at the four corners of the under-track concourse
    for (const sx of [-cw / 2 + 0.5, cw / 2 - 0.5]) {
      for (const sz of [-cd / 2 + 0.5, cd / 2 - 0.5]) {
        wuBox(0.7, 5.4, 0.7, stonify(mat(0xd8dde4)), tx + sx, 2.7, tz + sz, true);
      }
    }
    // Glowing route map board facing the waterfront terrace (never blocking pedestrian walk-through!)
    wuBox(alongX ? 5.6 : 0.2, 2.0, alongX ? 0.2 : 5.6, lit(0x1d4e78), tx + outX * 1.4, 2.6, tz + outZ * 1.4);
    sign(
      `${st.name.toUpperCase()} STATION`,
      '#58c4ff',
      tx + outX * (hallDepth / 2 + 0.4),
      4.9,
      tz + outZ * (hallDepth / 2 + 0.4),
      Math.atan2(outX, outZ),
      11
    );

    // 2. Newly allocated WATERFRONT / OUTER plaza apron & concrete pilings (clear of all roads & buildings!)
    const isHarbour = st.name === 'Harbour Central';
    const apronW = isHarbour ? 46 : (alongX ? 52 : 34);
    const apronD = alongX ? 34 : 52;
    const apronX = tx + outX * (hallDepth / 2 + 17) + (isHarbour ? -5 : 0);
    const apronZ = tz + outZ * (hallDepth / 2 + 17);
    wuBox(apronW, 0.85, apronD, deckStoneM, apronX, -0.37, apronZ);
    // Pilings extending underneath waterfront aprons
    if (tz < -EDGE + 20) {
      const pilingXs = isHarbour ? [-19, -6, 6, 19] : [-22, -8, 8, 22];
      for (const px of pilingXs) {
        for (const pz of [-12, 0, 12]) {
          wuBox(0.9, 4.4, 0.9, darkWoodM, apronX + px, -2.5, apronZ + pz);
        }
      }
    }
    // Low safety curb railings on the three outer edges of the waterfront terrace
    const edgeOff = apronW / 2 - 0.3;
    if (alongX) {
      wuBox(apronW, 0.85, 0.35, railMetalM, apronX, 0.45, apronZ + outZ * (apronD / 2 - 0.3));
      for (const s of [-1, 1]) wuBox(0.35, 0.85, apronD, railMetalM, apronX + s * edgeOff, 0.45, apronZ);
    } else {
      wuBox(0.35, 0.85, apronD, railMetalM, apronX + outX * (apronW / 2 - 0.3), 0.45, apronZ);
      for (const s of [-1, 1]) wuBox(apronW, 0.85, 0.35, railMetalM, apronX, 0.45, apronZ + s * (apronD / 2 - 0.3));
    }

    // 3. Additional tiled pathways linking the under-track station directly to the waterfront plaza & parking
    const pathX = tx + outX * (hallDepth / 2 + 6);
    const pathZ = tz + outZ * (hallDepth / 2 + 6);
    wuFlat(alongX ? 14 : 12, alongX ? 12 : 14, tileFloorM, pathX, 0.075, pathZ);
    for (const s of [-1, 1]) {
      const lampX = pathX + (alongX ? s * 6.5 : 0);
      const lampZ = pathZ + (alongX ? 0 : s * 6.5);
      wuBox(0.2, 4.0, 0.2, boothFrameM, lampX, 2.0, lampZ);
      wuBox(0.45, 0.3, 0.45, neonBlue, lampX, 4.1, lampZ);
    }

    // 4. Dedicated painted station parking lot on the waterfront/outer terrace
    const lotCX = apronX;
    const lotCZ = tz + outZ * (hallDepth / 2 + 21);
    const lotHalfW = isHarbour ? 19 : 21;
    if (alongX) {
      paintParkingLot(lotCX - lotHalfW, lotCZ - 9.5, lotCX + lotHalfW, lotCZ + 9.5, true, 0.22, true, 0.075);
    } else {
      paintParkingLot(lotCX - 9.5, lotCZ - 21, lotCX + 9.5, lotCZ + 21, false, 0.22, true, 0.075);
    }

    // 5. Interactive ticket/express prompt safely inside the under-track station on the outer side
    const dropX = tx + outX * 6.5;
    const dropZ = tz + outZ * 6.5;
    stationDrops.set(st.name, { x: dropX, z: dropZ });
    wuWalker(apronX - 10, apronZ - 8, apronX + 10, apronZ + 8, 3);
    activity(tx + outX * 2.4, tz + outZ * 2.4, `SkyTrain Express (${st.name} · $5)`, 0, () => openStationMenu(st.name), 3.4);
  }

  /* ---------- 8. TAXI / CAB STANDS ACROSS THE CITY ---------- */
  const CAB_STANDS = [
    { name: 'Calder Galleria Mall', x: EDGE + 78, z: -84 },
    { name: 'Harbour Central Station', x: -36, z: -TZ + 16 },
    { name: 'North Ferry Terminal', x: NP_X + 12, z: -EDGE + 10 },
    { name: 'Boardwalk & Beach', x: 36, z: EDGE - 14 },
    { name: 'South Beach Pier', x: SP_X - 10, z: EDGE - 12 },
    { name: 'Gilded Tide Casino', x: EDGE + 114, z: -56 },
  ];
  async function openCabMenu(fromName, fx, fz) {
    const opts = CAB_STANDS.filter(c => c.name !== fromName).map(c => {
      const fare = Math.max(10, Math.min(35, Math.round(Math.hypot(c.x - fx, c.z - fz) * 0.05)));
      return [`${c.name} — $${fare}`, `${c.name}|${fare}`, ''];
    });
    opts.push(['Cancel', null]);
    const pickCab = await dialog.ask('Saltline Cab Stand', `From ${fromName}. Where to?`, opts);
    if (!pickCab) return;
    const [destName, fareStr] = pickCab.split('|');
    const fare = Number(fareStr);
    const dest = CAB_STANDS.find(c => c.name === destName);
    if (!dest) return;
    if (save.money < fare) return banner('Need more cash', `Cab fare is $${fare}`, '#ff6a6a', 1.8);
    cash(-fare);
    fade();
    P.car = null; P.mesh.visible = true;
    P.x = dest.x; P.z = dest.z + 3; P.y = 0; P.mesh.position.set(P.x, 0, P.z); scrollMap();
    banner(dest.name, `Cab ride · -$${fare}`, '#ffd166', 2.2);
  }
  for (const cs of CAB_STANDS) {
    wuBox(0.28, 3.6, 0.28, cm(0x1f2430), cs.x, 1.8, cs.z);
    wuBox(2.2, 0.7, 0.22, cm(0xf5c518), cs.x, 3.7, cs.z);
    sign('TAXI STAND', '#141414', cs.x, 3.7, cs.z + 0.14, 0, 2.2);
    const cabCar = makeCar('taxi', cs.x + 3.2, cs.z, 0, 0xf5c518);
    if (cabCar) { cabCar.keep = true; cabCar.driver = null; }
    activity(cs.x, cs.z + 2.2, `Hail a Cab (${cs.name})`, 0, () => openCabMenu(cs.name, cs.x, cs.z), 3.4);
  }

  /* ---------- 9. LIVE UPDATE LOOP FOR DOG WALKERS, QUEUE, GATE & BEACH ---------- */
  const _tickWU = tick;
  tick = dt => {
    _tickWU(dt);
    if (state !== 'play' && state !== 'down' && state !== 'title') return;
    const now = performance.now() * 0.001;
    const hour = ((clock / 60) % 24 + 24) % 24;
    const isNight = hour >= 20 || hour < 6;
    const isDay = hour >= 8 && hour < 18;
    const winGlow = darkness() * 0.9;
    for (const m of newWinMats) m.emissiveIntensity = winGlow;
    lobbyGlowM.emissiveIntensity = 0.25 + winGlow * 0.7;

    const wuHitByCar = (x, z, obj, m, extraHide) => {
      if (obj.dead) return true;
      for (const c of cars) {
        if (c.dead || (c.y || 0) > 1.8) continue;
        const sp = Math.hypot(c.vx || 0, c.vz || 0);
        if (sp < 3.8 || Math.abs(c.x - x) > c.def.l / 2 + 1 || Math.abs(c.z - z) > c.def.l / 2 + 1) continue;
        const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), dx = x - c.x, dz = z - c.z;
        const lz = dx * fx + dz * fz, lx = dx * fz - dz * fx;
        if (Math.abs(lx) > c.def.w / 2 + .4 || Math.abs(lz) > c.def.l / 2 + .5) continue;
        obj.dead = 1; obj.respawn = 18; obj.x = x; obj.z = z; obj.y = 0; obj.yaw = m.rotation.y || 0;
        if (extraHide) extraHide();
        if (typeof ragdoll === 'function') ragdoll(obj, m, c === P.car);
        if (typeof SFX !== 'undefined' && SFX.thud) SFX.thud(.5 * loud(x, z, 50));
        return true;
      }
      return false;
    };
    for (const dw of dogWalkers) {
      if (dw.dead) {
        if ((dw.respawn -= dt) <= 0) { dw.dead = 0; dw.m.rotation.set(0, 0, 0); dw.m.quaternion.identity(); }
        continue;
      }
      const [x0, z0, x1, z1] = dw.p;
      const len = Math.max(1, Math.hypot(x1 - x0, z1 - z0));
      dw.t += (dw.speed * dw.dir * dt) / len;
      if (dw.t > 1) { dw.t = 1; dw.dir = -1; }
      if (dw.t < 0) { dw.t = 0; dw.dir = 1; }
      const x = x0 + (x1 - x0) * dw.t, z = z0 + (z1 - z0) * dw.t;
      const near = Math.hypot(x - P.x, z - P.z) < 160;
      dw.m.visible = dw.dog.visible = dw.leash.visible = near;
      if (!near) continue;
      if (wuHitByCar(x, z, dw, dw.m, () => { dw.leash.visible = false; })) continue;
      const yaw = Math.atan2((x1 - x0) * dw.dir, (z1 - z0) * dw.dir);
      dw.m.position.set(x, 0, z); dw.m.rotation.y = yaw;
      animate(dw.anim, dt, dw.speed, false);
      const dx = x + Math.sin(yaw) * 1.45 + Math.cos(yaw) * 0.45;
      const dz = z + Math.cos(yaw) * 1.45 - Math.sin(yaw) * 0.45;
      dw.dog.position.set(dx, 0, dz); dw.dog.rotation.y = yaw + Math.sin(now * 2 + dw.phase) * 0.1;
      const stride = Math.sin(now * 9 + dw.phase) * 0.45;
      dw.dog.legs[0].rotation.x = dw.dog.legs[3].rotation.x = stride;
      dw.dog.legs[1].rotation.x = dw.dog.legs[2].rotation.x = -stride;
      dw.dog.tail.rotation.z = Math.sin(now * 14 + dw.phase) * 0.45;
      const pos = dw.leash.geometry.attributes.position;
      pos.setXYZ(0, x + Math.cos(yaw) * 0.34, 1.02, z - Math.sin(yaw) * 0.34);
      pos.setXYZ(1, dx, 0.48, dz);
      pos.needsUpdate = true;
    }

    fireFlame.visible = isNight;
    fireGlow.intensity = isNight ? 5 + Math.sin(now * 11) * 1.4 : 0;
    fireFlame.scale.set(1, 0.85 + Math.sin(now * 12) * 0.25, 1);
    fireBase.visible = true;
    for (const q of todBeach) {
      if (q.dead) {
        if ((q.respawn -= dt) <= 0) { q.dead = 0; q.m.rotation.set(0, 0, 0); q.m.quaternion.identity(); }
        continue;
      }
      const show = q.mode === 'fire' ? isNight : q.mode === 'swim' ? isDay : (isDay || !isNight);
      q.m.visible = show && Math.hypot(q.x - P.x, q.z - P.z) < 170;
      if (!q.m.visible) continue;
      if (q.mode !== 'swim' && wuHitByCar(q.x, q.z, q, q.m)) continue;
      if (q.mode === 'stroll') {
        q.x = q.baseX + Math.sin(now * 0.18 + q.phase) * 18;
        q.yaw = Math.cos(now * 0.18 + q.phase) > 0 ? Math.PI / 2 : -Math.PI / 2;
        animate(q.anim, dt, 1.2, false);
      } else if (q.mode === 'swim') {
        q.x = q.baseX + Math.sin(now * 0.35 + q.phase) * 8;
        q.yaw = Math.cos(now * 0.35 + q.phase) > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else if (q.mode === 'fire') {
        q.yaw = Math.atan2(-32 - q.x, EDGE + 28 - q.z);
      }
      const gy = q.mode === 'swim' ? WATER - 0.65 + Math.sin(now * 2.5 + q.phase) * 0.08 : sandY(q.x, q.z);
      q.m.position.set(q.x, gy, q.z);
      q.m.rotation.set(q.mode === 'sun' ? -Math.PI / 2 : 0, q.yaw, 0);
    }

    if ((nextGateDispatch -= dt) <= 0) {
      nextGateDispatch = rand(6, 10);
      gateOpenT = Math.max(gateOpenT, 2.8);
      const front = queueNPCs.find(q => !q.dead && q.state === 'queue' && q.slot === 0);
      if (front) { front.state = 'walk'; front.walkZ = BOOTH_Z + 1.2; for (const q of queueNPCs) if (!q.dead && q.state === 'queue' && q.slot > 0) q.slot--; }
    }
    const targetGate = gateOpenT > 0 ? 1.32 : 0;
    if (gateOpenT > 0) gateOpenT -= dt;
    gateAng += (targetGate - gateAng) * Math.min(1, dt * 6);
    gatePivot.rotation.z = gateAng;
    const clerkNear = Math.hypot(BOOTH_X - P.x, BOOTH_Z - P.z) < 160;
    clerk.visible = clerkNear;
    for (const q of queueNPCs) {
      if (q.dead) {
        if ((q.respawn -= dt) <= 0) { q.dead = 0; q.m.rotation.set(0, 0, 0); q.m.quaternion.identity(); }
        continue;
      }
      q.m.visible = clerkNear;
      if (!clerkNear) continue;
      if (wuHitByCar(NP_X - 1.5, q.walkZ, q, q.m)) continue;
      if (q.state === 'queue') {
        const tz = BOOTH_Z + 4.4 + q.slot * 1.9;
        q.walkZ += (tz - q.walkZ) * Math.min(1, dt * 3);
        q.m.position.set(NP_X - 1.5, 0.55, q.walkZ);
        q.m.rotation.y = Math.PI;
      } else {
        q.walkZ -= 2.4 * dt;
        q.m.position.set(NP_X - 1.5, 0.55, q.walkZ);
        q.m.rotation.y = Math.PI;
        animate(q.anim, dt, 2.2, false);
        if (q.walkZ < NP_Z_END + 10) { q.state = 'queue'; q.slot = 7; q.walkZ = BOOTH_Z + 4.4 + 7 * 1.9; }
      }
    }
  };

  /* Draw Eastbay & Westpoint condo districts and roads cleanly on radar & map */
  const _drawCityWU = drawCity;
  drawCity = (g) => {
    _drawCityWU(g);
    // Eastbay Waterfront Condo District ground slab & park
    g.fillStyle = '#5c6370';
    g.fillRect(910, -268, 234, 536);
    g.fillStyle = '#4b8948';
    g.fillRect(956, -37, 76, 74);
    // Westpoint Skyline District ground slab
    g.fillStyle = '#5c6370';
    g.fillRect(-1126, -268, 216, 536);
    // Connecting roads
    g.fillStyle = '#2d313a';
    for (const z of STREETS) g.fillRect(876, z - 6, 253, 12);
    g.fillRect(938, -236, 12, 472);
    g.fillRect(1038, -236, 12, 472);
    g.fillRect(1119, -236, 10, 472);
    for (const z of WEST_ROADS) g.fillRect(-1054, z - 7, 178, 14);
    g.fillRect(-950, -243, 12, 486);
    g.fillRect(-1054, -243, 12, 486);
    g.fillRect(-1042, -6, 92, 12);
    // Condo & tower footprints
    g.fillStyle = '#8fa0b2';
    for (const s of eastbaySpecs) g.fillRect(s.x - s.w / 2 - 1, s.z - s.d / 2 - 1, s.w + 2, s.d + 2);
    for (const s of westpointSpecs) g.fillRect(s.x - s.w / 2 - 1, s.z - s.d / 2 - 1, s.w + 2, s.d + 2);
    // Highlighted parking lots
    g.fillStyle = '#383d47';
    for (const [x0, z0, x1, z1] of [
      [1002, -214, 1031, -156], [1002, -124, 1031, -66], [1002, 66, 1031, 124], [1002, 156, 1031, 214],
      [1057, -180, 1112, -154], [1057, -90, 1112, -64], [1057, 100, 1112, 126], [1057, 190, 1112, 216],
      [-1032, -156, -960, -108], [-1032, 108, -960, 156], [-1032, -70, -960, -18], [-1032, 18, -960, 70],
    ]) g.fillRect(x0, z0, x1 - x0, z1 - z0);
  };

  /* Show Harbor Terminal, Beach Pier, Stations & Cab Stands on the minimap */
  const _markersWU = markers;
  markers = () => {
    const list = _markersWU();
    list.push({ x: NP_X, z: BOOTH_Z, c: '#3fe0c5', t: '⚓' });
    list.push({ x: SP_X, z: SP_Z1 - 2, c: '#ffb347', t: '⚓' });
    for (const st of stations) {
      const drop = stationDrops.get(st.name);
      list.push({ x: drop ? drop.x : st.gx, z: drop ? drop.z : st.gz, c: '#58c4ff', t: 'M' });
    }
    for (const cs of CAB_STANDS) list.push({ x: cs.x, z: cs.z, c: '#f5c518', t: 'T' });
    return list;
  };
}
