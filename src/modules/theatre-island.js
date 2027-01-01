/* ================= the Saltline Grand: a theatre island in the southern sea =================
   South of the beach, one huge parking lot with painted spaces and parked cars joins the beach to the
   theatre island. On the island are more lots, a plaza with billboards and spotlights, and the Saltline Grand.
   - Inside it is dry and quiet: rain stops at the roof, the street sounds drop in the lobby, and in the
     auditorium you hear only the show.
   - The lobby: chandeliers, 5 m movie posters, four ticket booths with queues, nine food and drink stands,
     a merch kiosk, an arcade and a restaurant. An attendant checks your ticket at the auditorium doors.
   - The auditorium: side corridors lead down to the front by the stage; stairs run up the aisles between
     36 rows of seats. Walk along any row and take an empty seat, or kick someone out of theirs.
   - The audience eats popcorn and drinks soda through the film. Shows run in a loop: trailers, the feature
     (whatever is in your MP4 player, or the AIM Vancouver reel), then an intermission with the house lights
     up while the attendants sweep the rows.
   Built to stay light on phones: the inside is only built when you come near, everything is hidden when you
   are far away, the screen is drawn small and updated a few times a second, and there are no extra lights. */
try {
  const root = new T.Group(); root.name = 'theatre-island'; scene.add(root);
  const LOT = { x0: -150, x1: 150, z0: EDGE + 18, z1: EDGE + 172 };
  const IS = { x0: -230, x1: 230, z0: EDGE + 168, z1: EDGE + 455 };
  SOUTH_BOX.push(LOT, IS);
  const M = {
    land: mat(0x667a58, { roughness: 1 }), paving: mat(0xc9c2b4, { roughness: .9 }), asphalt: mat(0x34373e, { roughness: .95 }), line: mat(0xf4f4f0),
    curb: mat(0xa8a39a, { roughness: .9 }), wall: mat(0x23232b, { roughness: .8 }), roof: mat(0x141418, { roughness: .8 }), gold: mat(0xd9b25a, { metalness: .5, roughness: .35 }),
    red: mat(0x8e1b2a, { roughness: .8 }), red2: mat(0x5e0f1c, { roughness: .85 }), seat: mat(0xb01c30, { roughness: .7 }), back: mat(0x7a1222, { roughness: .75 }),
    arm: mat(0x1c1c22, { roughness: .6 }), tier: mat(0x2b2230, { roughness: .9 }), step: mat(0x3a2f44, { roughness: .9 }), dark: mat(0x141418, { roughness: .8 }),
    glass: new T.MeshStandardMaterial({ color: 0x7fb0d0, metalness: .5, roughness: .1, transparent: true, opacity: .38, depthWrite: false }),
    rail: mat(0xc9ced6, { metalness: .6, roughness: .35 }), lamp: new T.MeshBasicMaterial({ color: 0xfff1c8 }), bulb: new T.MeshBasicMaterial({ color: 0xffd58a }),
    house: new T.MeshBasicMaterial({ color: 0xffe2a8 }), led: new T.MeshBasicMaterial({ color: 0x3fe0c5 }), exit: new T.MeshBasicMaterial({ color: 0x27e06a }),
    carpet: mat(0x5a1522, { roughness: 1 }), carpet2: mat(0x2a1430, { roughness: 1 }), counter: mat(0x3a2418, { roughness: .6 }), popcorn: mat(0xf7e08a, { roughness: .9 }),
    booth: mat(0xb3202e, { roughness: .6 }), cab: mat(0x1d2240, { roughness: .5 }), neon: new T.MeshBasicMaterial({ color: 0x3fe0c5 }), neon2: new T.MeshBasicMaterial({ color: 0xff4fa3 }),
    table: mat(0xe9e4da, { roughness: .6 }), chair: mat(0x6b4a30, { roughness: .8 }), kitchen: mat(0x9aa3ad, { metalness: .5, roughness: .4 }),
    panelA: mat(0x2d1d44, { roughness: 1 }), panelB: mat(0x1b2340, { roughness: 1 }), speaker: mat(0x0d0d10, { roughness: .6 }), stage: mat(0x24181a, { roughness: .7 }),
    edge: new T.MeshBasicMaterial({ color: 0xffb347 }), pole: mat(0x3a3f4a, { metalness: .6, roughness: .4 }),
  };
  const CAST = new Set(['wall', 'roof', 'booth', 'counter', 'cab']);
  function flush(BOX, parent) {
    const geo = new T.BoxGeometry(1, 1, 1), m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), sc = new T.Vector3();
    const out = {};
    for (const [k, list] of Object.entries(BOX)) {
      const im = new T.InstancedMesh(geo, M[k], list.length);
      list.forEach(([x, y, z, w, h, d], n) => im.setMatrixAt(n, m4.compose(v.set(x, y, z), q, sc.set(w, h, d))));
      im.computeBoundingSphere(); im.castShadow = CAST.has(k); im.receiveShadow = true; parent.add(im); out[k] = im;
    }
    return out;
  }
  const mk = BOX => (x0, x1, z0, z1, y0, y1, m, solid) => {
    (BOX[m] || (BOX[m] = [])).push([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)]);
    if (solid) addCollider(Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1), y1);
  };
  const OUT = {}, B = mk(OUT);
  const TH = { x0: -100, x1: 100, z0: EDGE + 280, z1: EDGE + 445, h: 60 };
  const AUD = TH.z0 + 42;
  try { roofRects.push([TH.x0, TH.x1, TH.z0, TH.z1, TH.h]); } catch (e) {}          /* no rain under the roof */

  /* ---------- movie posters (made up films), used on the walls, billboards and the screen ---------- */
  const FILMS = [['NEON TIDE', 'The city never sleeps', 190], ['THE LAST FERRY', 'One way off the island', 20], ['SALT & STEEL', 'Family is the hardest job', 0],
    ['MIDNIGHT IN CALDER', 'Some debts are paid in full', 265], ['HARBOR KINGS', 'Own the docks', 45], ['GHOST OF PIER 9', 'Don\'t look at the water', 160],
    ['VELOCITY', 'Faster than the law', 330], ['LUCIA', 'She always has your back', 300]];
  function posterCanvas(i, w = 256, h = 384) {
    const [name, tag, hue] = FILMS[i % FILMS.length], cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, `hsl(${hue},70%,22%)`); gr.addColorStop(.6, `hsl(${(hue + 30) % 360},65%,12%)`); gr.addColorStop(1, '#050507'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = `hsla(${(hue + 180) % 360},90%,60%,.9)`; g.beginPath(); g.arc(w * .5, h * .38, w * .28, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#07070a'; for (let k = 0; k < 7; k++) { const bw = w / 9, bh = h * (.18 + ((i * 7 + k * 13) % 10) / 30); g.fillRect(k * w / 7, h * .62 - bh, bw, bh + h * .1); }
    g.fillStyle = '#0b0b0f'; g.fillRect(w * .42, h * .36, w * .16, h * .3); g.beginPath(); g.arc(w * .5, h * .33, w * .07, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `900 ${Math.round(w / 8)}px sans-serif`;
    const words = name.split(' '); if (words.length > 2) { g.fillText(words.slice(0, 2).join(' '), w / 2, h * .8); g.fillText(words.slice(2).join(' '), w / 2, h * .8 + w / 7.5); } else g.fillText(name, w / 2, h * .82);
    g.fillStyle = `hsl(${(hue + 40) % 360},90%,75%)`; g.font = `700 ${Math.round(w / 20)}px sans-serif`; g.fillText(tag.toUpperCase(), w / 2, h * .95);
    return cv;
  }
  const posterTex = FILMS.map((f, i) => { const t = new T.CanvasTexture(posterCanvas(i)); t.colorSpace = T.SRGBColorSpace; return t; });
  const posterMat = posterTex.map(t => new T.MeshBasicMaterial({ map: t, toneMapped: false }));
  function poster(i, x, y, z, ry, w, h, parent) {
    const f = new T.Mesh(new T.BoxGeometry(w + .4, h + .4, .2), M.gold); f.position.set(x, y, z); f.rotation.y = ry; parent.add(f);
    const p = new T.Mesh(new T.PlaneGeometry(w, h), posterMat[i % posterMat.length]); p.position.set(x + Math.sin(ry) * .12, y, z + Math.cos(ry) * .12); p.rotation.y = ry; parent.add(p);
  }

  /* ---------- the land, roads, lots ---------- */
  for (const L of [LOT, IS]) { const g = box(L.x1 - L.x0, 4, L.z1 - L.z0, M.land, (L.x0 + L.x1) / 2, -2.01, (L.z0 + L.z1) / 2, root); g.receiveShadow = true; }
  B(LOT.x0, LOT.x0 + .6, LOT.z0 + 16, IS.z0, 0, 1, 'curb', true); B(LOT.x1 - .6, LOT.x1, LOT.z0 + 16, IS.z0, 0, 1, 'curb', true);
  B(IS.x0, LOT.x0, IS.z0, IS.z0 + .6, 0, 1, 'curb', true); B(LOT.x1, IS.x1, IS.z0, IS.z0 + .6, 0, 1, 'curb', true);
  /* the side edges open where the bridges to the Bus & Mail Depot and the Rail Depot come in, and the south edge
     where the pier runs out to the Harbour Rail */
  { const BZ = EDGE + 298;
    for (const x0 of [IS.x0, IS.x1 - .6]) { B(x0, x0 + .6, IS.z0, BZ - 8, 0, 1, 'curb', true); B(x0, x0 + .6, BZ + 8, IS.z1, 0, 1, 'curb', true); }
    B(IS.x0, -4, IS.z1 - .6, IS.z1, 0, 1, 'curb', true); B(4, IS.x1, IS.z1 - .6, IS.z1, 0, 1, 'curb', true);
    window.__theatreRoads = { w: IS.x0 + 13, e: IS.x1 - 13, n: EDGE + 280 - 25 }; }
  B(-9, 9, LOT.z0, TH.z0 - 30, .01, .04, 'asphalt');
  for (let z = LOT.z0; z < TH.z0 - 30; z += 6) B(-.15, .15, z, z + 3, .04, .06, 'line');
  B(IS.x0 + 6, IS.x1 - 6, TH.z0 - 32, TH.z0 - 18, .01, .04, 'asphalt');
  for (const x of [IS.x0 + 6, IS.x1 - 20]) B(x, x + 14, TH.z0 - 18, IS.z1 - 6, .01, .04, 'asphalt');
  B(IS.x0 + 6, IS.x1 - 6, IS.z1 - 20, IS.z1 - 6, .01, .04, 'asphalt');
  B(-70, 70, TH.z0 - 18, TH.z0, .01, .07, 'paving');
  const lots = [{ x0: LOT.x0 + 4, x1: -12, z0: LOT.z0 + 18, z1: LOT.z1 - 4 }, { x0: 12, x1: LOT.x1 - 4, z0: LOT.z0 + 18, z1: LOT.z1 - 4 },
    { x0: IS.x0 + 24, x1: TH.x0 - 8, z0: IS.z0 + 8, z1: TH.z0 - 36 }, { x0: TH.x1 + 8, x1: IS.x1 - 24, z0: IS.z0 + 8, z1: TH.z0 - 36 },
    { x0: IS.x0 + 24, x1: TH.x0 - 8, z0: TH.z0 - 14, z1: IS.z1 - 24 }, { x0: TH.x1 + 8, x1: IS.x1 - 24, z0: TH.z0 - 14, z1: IS.z1 - 24 }];
  const spaces = [];
  for (const L of lots) {
    B(L.x0, L.x1, L.z0, L.z1, .01, .04, 'asphalt');
    for (let z = L.z0 + 3; z + 5.5 < L.z1; z += 14) for (const side of [0, 8.4]) {
      const zz = z + side;
      for (let x = L.x0 + 1; x + 2.7 < L.x1; x += 2.8) { B(x, x + .12, zz, zz + 5.4, .04, .06, 'line'); spaces.push({ x: x + 1.4, z: zz + 2.7, yaw: side ? Math.PI : 0 }); }
    }
    for (let x = L.x0 + 10; x < L.x1; x += 34) { const z = (L.z0 + L.z1) / 2; B(x - .15, x + .15, z - .15, z + .15, 0, 8, 'rail'); B(x - .6, x + .6, z - .3, z + .3, 8, 8.3, 'lamp'); }
  }
  const sp = spaces.slice().sort((a, b) => Math.hypot(a.x, a.z - TH.z0) - Math.hypot(b.x, b.z - TH.z0));
  const KINDS = ['sedan', 'hatch', 'coupe', 'suv', 'wagon', 'sport'].filter(t => typeof TYPES !== 'undefined' && TYPES[t]);
  let real = 0;
  for (const s of sp) {
    if (!KINDS.length || real >= 8) break;
    if (Math.random() < .3) continue;
    try { const c = makeCar(KINDS[real % KINDS.length], s.x, s.z, s.yaw); c.keep = true; c.driver = null; c.ai = null; c.vx = c.vz = 0; real++; s.used = true; } catch (e) { KINDS.splice(real % KINDS.length, 1); }
  }
  { const rest = sp.filter(s => !s.used && Math.random() < .7), n = rest.length;
    const body = new T.InstancedMesh(new T.BoxGeometry(1.9, .8, 4.3), mat(0xffffff, { roughness: .35, metalness: .3 }), n), cab = new T.InstancedMesh(new T.BoxGeometry(1.7, .6, 2.2), mat(0x1c2430, { roughness: .2, metalness: .5 }), n);
    const m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), one = new T.Vector3(1, 1, 1), col = new T.Color(), up = new T.Vector3(0, 1, 0);
    const PAL = [0xc8262e, 0x234a8f, 0xf4f6f8, 0x1b1d22, 0x9aa3ad, 0x2f8f6a, 0xf2a02a, 0x6b3fa0];
    rest.forEach((s, i) => { q.setFromAxisAngle(up, s.yaw); body.setMatrixAt(i, m4.compose(v.set(s.x, .75, s.z), q, one)); cab.setMatrixAt(i, m4.compose(v.set(s.x, 1.45, s.z - .2), q, one)); body.setColorAt(i, col.setHex(PAL[i % PAL.length])); });
    for (const im of [body, cab]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); root.add(im); }
    for (const s of rest) addCollider(s.x - 1, s.x + 1, s.z - 2.2, s.z + 2.2, 1.5);
  }

  /* ---------- outside: billboards, poster cases, spotlights, the marquee ---------- */
  const BILL = [[-60, LOT.z0 + 70, 0], [60, LOT.z0 + 70, 0], [-120, TH.z0 - 40, .4], [120, TH.z0 - 40, -.4]];
  BILL.forEach(([x, z, r], i) => { B(x - .3, x + .3, z - .3, z + .3, 0, 9, 'pole', true); const g = new T.Group(); g.position.set(x, 13.5, z); g.rotation.y = r; root.add(g);
    const f = new T.Mesh(new T.BoxGeometry(15, 9, .4), M.dark); g.add(f); const bb = new T.Mesh(new T.PlaneGeometry(14, 8.2), new T.MeshBasicMaterial({ map: posterTex[(i * 3 + 1) % posterTex.length], toneMapped: false })); bb.position.z = -.21; bb.rotation.y = Math.PI; g.add(bb);
    const bb2 = bb.clone(); bb2.position.z = .21; bb2.rotation.y = 0; bb2.material = new T.MeshBasicMaterial({ map: posterTex[(i * 3 + 2) % posterTex.length], toneMapped: false }); g.add(bb2);
    const lb = new T.Mesh(new T.BoxGeometry(14, .25, .25), M.lamp); lb.position.set(0, 4.8, 0); g.add(lb); });
  for (let k = 0; k < 6; k++) { const x = -60 + k * 24; if (Math.abs(x) < 14) continue; poster(k + 2, x, 3.2, TH.z0 - 14, Math.PI, 3.4, 5, root); B(x - 2, x + 2, TH.z0 - 14.2, TH.z0 - 13.8, 0, .6, 'pole', true); }
  const beamM = new T.MeshBasicMaterial({ color: 0xbfe4ff, transparent: true, opacity: .09, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending });
  const beams = [-44, 44].map(x => { const c = new T.Mesh(new T.ConeGeometry(5, 90, 16, 1, true), beamM); c.geometry.translate(0, 45, 0); c.position.set(x, 0, TH.z0 - 16); root.add(c); return c; });
  const DOOR = 12;
  B(TH.x0, TH.x0 + 1, TH.z0, TH.z1, 0, TH.h, 'wall', true); B(TH.x1 - 1, TH.x1, TH.z0, TH.z1, 0, TH.h, 'wall', true); B(TH.x0, TH.x1, TH.z1 - 1, TH.z1, 0, TH.h, 'wall', true);
  B(TH.x0, -DOOR, TH.z0, TH.z0 + .5, 0, 16, 'glass', true); B(DOOR, TH.x1, TH.z0, TH.z0 + .5, 0, 16, 'glass', true);
  B(TH.x0, TH.x1, TH.z0, TH.z0 + 1, 16, TH.h, 'wall');
  for (let x = TH.x0; x <= TH.x1; x += 10) B(x - .3, x + .3, TH.z0 - .1, TH.z0 + .6, 0, 16, 'gold');
  B(TH.x0 - 2, TH.x1 + 2, TH.z0 - 2, TH.z1 + 2, TH.h, TH.h + 1.2, 'roof');
  B(-34, 34, TH.z0 - 9, TH.z0, 13, 14.2, 'dark'); for (let x = -33; x <= 33; x += 1.5) B(x - .12, x + .12, TH.z0 - 9.1, TH.z0 - 8.9, 12.8, 13.1, 'bulb');
  sign('SALTLINE GRAND', '#ffd58a', 0, 24, TH.z0 - .2, Math.PI, 56); sign('NOW SHOWING ON THE GIANT SCREEN', '#ffffff', 0, 13.6, TH.z0 - 9.2, Math.PI, 30);
  flush(OUT, root);

  /* ---------- the inside, built the first time you come near ---------- */
  const inside = new T.Group(); root.add(inside);
  const SCR = { w: 84, h: 46, y0: 8, z: TH.z1 - 2 };
  const ROWS = 32, SEATS = 64, RS = 2.4, RH = RS / 2, rowZ = r => TH.z1 - 38 - r * RS, rowY = r => .35 + r * .56;
  const ZT0 = rowZ(ROWS - 1) - RH, ZT1 = rowZ(0) + RH;          /* the tiers, front (ZT1) to back (ZT0) */
  const seatX = k => -37 + k * 1.12 + (k >= SEATS / 2 ? 2 : 0);
  const inAisle = x => x < -37.6 || (x > -1.85 && x < .4) || x > 36.2;
  const rowAt = z => clamp(Math.round((rowZ(0) - z) / RS), 0, ROWS - 1);
  /* how high the floor is in the auditorium: the stepped rows, a smooth climb up the aisle stairs, the ground elsewhere */
  function floorTH(x, z) {
    if (x < -42 || x > 42 || z < ZT0 || z > ZT1) return 0;
    if (inAisle(x)) return clamp(.35 + .56 * (rowZ(0) + RH - z) / RS - .28, 0, rowY(ROWS - 1));
    return rowY(rowAt(z));
  }
  const inBuilding = (x, z) => x > TH.x0 && x < TH.x1 && z > TH.z0 && z < TH.z1;
  const inAud = (x, z) => x > TH.x0 && x < TH.x1 && z > AUD + .5 && z < TH.z1;
  const scrCv = document.createElement('canvas'); scrCv.width = 512; scrCv.height = 288;
  const scrTex = new T.CanvasTexture(scrCv); scrTex.generateMipmaps = false; scrTex.minFilter = T.LinearFilter; scrTex.colorSpace = T.SRGBColorSpace;
  const scrM = new T.MeshBasicMaterial({ map: scrTex, toneMapped: false });
  let built = false;
  const seats = [], visitors = [], folk = [], ushers = [], kicked = [];
  const lobbyZ = TH.z0 + 20;
  const STANDS = [[-66, 'Soda fountain', 'SODA', 4, 10, 'An ice cold soda'], [-50, 'Candy bar', 'CANDY', 5, 12, 'Sour worms and chocolate'], [-34, 'Popcorn', 'POPCORN', 9, 35, 'A big buttered bucket'],
    [-18, 'Hot dogs', 'HOT DOGS', 7, 30, 'A foot long with mustard'], [18, 'Nachos', 'NACHOS', 8, 30, 'Cheese on everything'], [34, 'Popcorn', 'POPCORN', 9, 35, 'A big buttered bucket'],
    [50, 'Ice cream', 'ICE CREAM', 6, 15, 'Two scoops of vanilla'], [66, 'Coffee', 'COFFEE', 4, 8, 'A hot flat white']];
  let armIM = null, foodIM = null, cupIM = null, litterIM = null, visTorso = null, visHead = null;
  const Z = new T.Matrix4().makeScale(0, 0, 0);
  let gateCol = null;
  function setGate(on) { if (on && !gateCol) { addCollider(-7, 7, AUD - .5, AUD + .5, 7); gateCol = colliders[colliders.length - 1]; } else if (!on && gateCol) { removeCollider(gateCol); gateCol = null; } }
  function buildInside() {
    if (built) return; built = true;
    const IN = {}, b = mk(IN);
    b(TH.x0 + 1, TH.x1 - 1, TH.z0 + .6, AUD, .01, .06, 'carpet');
    /* chandeliers */
    for (const x of [-60, -30, 0, 30, 60]) { b(x - 3, x + 3, lobbyZ - 3, lobbyZ + 3, 13.6, 13.8, 'gold'); for (let a = 0; a < 8; a++) { const bx = x + Math.cos(a * .785) * 2.6, bz = lobbyZ + Math.sin(a * .785) * 2.6; b(bx - .2, bx + .2, bz - .2, bz + .2, 13.1, 13.6, 'bulb'); } b(x - .08, x + .08, lobbyZ - .08, lobbyZ + .08, 13.8, 16, 'gold'); }
    /* four ticket booths */
    for (const x of [-27, -9, 9, 27]) { b(x - 3.5, x + 3.5, lobbyZ - 1, lobbyZ + 1, 0, 1.2, 'counter', true); b(x - 3.5, x + 3.5, lobbyZ + 1, lobbyZ + 4, 0, 3.2, 'booth', true); b(x - 3.5, x + 3.5, lobbyZ - 1.2, lobbyZ + 4, 3.2, 3.6, 'gold'); }
    sign('TICKETS', '#ffffff', 0, 6.5, lobbyZ + 4.2, Math.PI, 14);
    /* the food and drink stands, along the auditorium wall (the doors in the middle stay clear) */
    for (const [x, , label] of STANDS) { const z = AUD - 8; b(x - 5, x + 5, z - 1, z + 1, 0, 1.15, 'counter', true); for (const k of [-3.4, -1.2, 1.2, 3.4]) b(x + k - .6, x + k + .6, z + .2, z + .8, 1.15, 2.3, label === 'POPCORN' ? 'popcorn' : 'kitchen'); b(x - 5, x + 5, z - 1.2, z + 1.2, 3.4, 3.8, 'red'); sign(label, '#ffd58a', x, 4.6, z - 1.3, Math.PI, 9); }
    /* merch kiosk */
    b(-64, -56, TH.z0 + 4, TH.z0 + 8, 0, 1.1, 'counter', true); sign('SALTLINE GRAND MERCH', '#3fe0c5', -60, 3.4, TH.z0 + 3.8, Math.PI, 10);
    /* the arcade, on the left */
    for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) { const x = TH.x0 + 6 + k * 3.2, z = TH.z0 + 10 + r * 7; b(x - .8, x + .8, z - .5, z + .5, 0, 2, 'cab', true); b(x - .7, x + .7, z - .55, z - .5, 1.2, 1.8, k % 2 ? 'neon' : 'neon2'); }
    sign('ARCADE', '#3fe0c5', TH.x0 + 14, 6, TH.z0 + 32, Math.PI, 12);
    /* the restaurant, on the right */
    b(TH.x1 - 30, TH.x1 - 2, AUD - 3.5, AUD - 1.5, 0, 1.2, 'kitchen', true);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) { const x = TH.x1 - 26 + k * 6.2, z = TH.z0 + 8 + r * 8; b(x - 1.1, x + 1.1, z - 1.1, z + 1.1, .72, .8, 'table', true); b(x - .12, x + .12, z - .12, z + .12, 0, .72, 'chair'); for (const s of [-1, 1]) b(x + s * 1.7 - .35, x + s * 1.7 + .35, z - .35, z + .35, 0, .48, 'chair'); }
    sign('THE GRAND KITCHEN', '#ffd58a', TH.x1 - 16, 6, TH.z0 + 32, Math.PI, 16);
    /* 5 m posters around the lobby */
    for (let k = 0; k < 4; k++) { poster(k, -86 + k * 16, 7.5, AUD - .7, Math.PI, 3.4, 5, inside); poster(k + 4, 38 + k * 16, 7.5, AUD - .7, Math.PI, 3.4, 5, inside); }
    for (let k = 0; k < 3; k++) { poster(k + 1, TH.x0 + 1.3, 7.5, TH.z0 + 8 + k * 10, Math.PI / 2, 3.4, 5, inside); poster(k + 5, TH.x1 - 1.3, 7.5, TH.z0 + 8 + k * 10, -Math.PI / 2, 3.4, 5, inside); }
    /* the wall between the lobby and the auditorium, doors in the middle, exit signs */
    b(TH.x0 + 1, -7, AUD - .5, AUD + .5, 0, TH.h, 'wall', true); b(7, TH.x1 - 1, AUD - .5, AUD + .5, 0, TH.h, 'wall', true); b(-7, 7, AUD - .5, AUD + .5, 7, TH.h, 'wall');
    sign('AUDITORIUM 1', '#ffffff', 0, 8.2, AUD - .6, Math.PI, 12);
    for (const s of [-1, 1]) { b(s * 5 - .8, s * 5 + .8, AUD + .55, AUD + .7, 7.2, 7.7, 'exit'); b(s * 90 - .8, s * 90 + .8, TH.z1 - 1.2, TH.z1 - 1.05, 4, 4.5, 'exit'); }
    /* the tiers, the stairs up the aisles, lights along the steps */
    for (let r = 0; r < ROWS; r++) b(-42, 42, rowZ(r) - RH, rowZ(r) + RH, 0, rowY(r), 'tier');
    for (let r = 1; r < ROWS; r++) for (const [a0, a1] of [[-42, -37.6], [-1.85, .4], [36.2, 42]]) { b(a0, a1, rowZ(r) + RH, rowZ(r) + RS, 0, rowY(r) - .28, 'step'); b(a0 + .1, a0 + .25, rowZ(r) + RH - .05, rowZ(r) + RS, rowY(r) - .27, rowY(r) - .25, 'led'); }
    b(TH.x0 + 1, TH.x1 - 1, AUD + .5, TH.z1 - 1, 0, .05, 'carpet2');
    /* acoustic panels on the side walls, house lights, ceiling stars */
    for (let z = AUD + 6; z < TH.z1 - 10; z += 6) for (const [x0, x1] of [[TH.x0 + 1, TH.x0 + 1.4], [TH.x1 - 1.4, TH.x1 - 1]]) { b(x0, x1, z - 2.6, z + 2.6, 5, 24, ((z / 6) | 0) % 2 ? 'panelA' : 'panelB'); b(x0, x1, z - 2.8, z - 2.6, 5, 24, 'gold'); }
    for (let z = AUD + 9; z < TH.z1 - 10; z += 12) for (const x of [TH.x0 + 1.5, TH.x1 - 1.8]) b(x, x + .3, z - .5, z + .5, 25, 26.2, 'house');
    for (let k = 0; k < 160; k++) { const x = -95 + ((k * 37) % 190), z = AUD + 4 + ((k * 53) % 112); b(x - .12, x + .12, z - .12, z + .12, TH.h - 1.2, TH.h - 1, 'house'); }
    /* the stage: a lit front edge, steps, speaker stacks, folded curtains and a valance */
    b(-50, 50, TH.z1 - 10, TH.z1 - 1, 0, 2.4, 'stage', true); b(-50, 50, TH.z1 - 10.1, TH.z1 - 10, 2.2, 2.35, 'edge');
    for (const s of [-1, 1]) { b(s * 44 - 3, s * 44 + 3, TH.z1 - 12, TH.z1 - 10, 0, 1.2, 'stage'); b(s * 52 - 3.5, s * 52 + 3.5, TH.z1 - 8, TH.z1 - 3, 2.4, 20, 'speaker', true); }
    b(-SCR.w / 2 - 2, SCR.w / 2 + 2, SCR.z - .5, SCR.z, SCR.y0 - 1.5, SCR.y0 + SCR.h + 1.5, 'gold');
    for (const s of [-1, 1]) for (let k = 0; k < 8; k++) { const x0 = s * (SCR.w / 2 + 2 + k * 1.1); b(Math.min(x0, x0 + s * 1.1), Math.max(x0, x0 + s * 1.1), SCR.z - 2.2 + (k % 2) * .3, SCR.z - 1.2 + (k % 2) * .3, 2.4, SCR.y0 + SCR.h + 3, k % 2 ? 'red2' : 'red'); }
    b(-SCR.w / 2 - 12, SCR.w / 2 + 12, SCR.z - 2.6, SCR.z - 1.6, SCR.y0 + SCR.h + 1.5, SCR.y0 + SCR.h + 6, 'red');
    flush(IN, inside);
    /* the seats: cushion, back and armrests; the rows you can't walk through */
    const n = ROWS * SEATS, seat = new T.InstancedMesh(new T.BoxGeometry(.78, .22, .62), M.seat, n), back = new T.InstancedMesh(new T.BoxGeometry(.78, .85, .16), M.back, n), arm = new T.InstancedMesh(new T.BoxGeometry(.1, .32, .6), M.arm, n);
    const m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), one = new T.Vector3(1, 1, 1);
    let i = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let k = 0; k < SEATS; k++) {
        const x = seatX(k), y = rowY(r), z = rowZ(r);
        seat.setMatrixAt(i, m4.compose(v.set(x, y + .45, z), q, one)); back.setMatrixAt(i, m4.compose(v.set(x, y + .8, z - .36), q, one)); arm.setMatrixAt(i, m4.compose(v.set(x - .5, y + .62, z - .05), q, one));
        seats.push({ x, y, z, r, k, occ: -1 }); i++;
      }
      for (const [x0, x1] of [[-37.45, -1.88], [.42, 35.98]]) { addCollider(x0, x1, rowZ(r) - .55, rowZ(r) + .05, rowY(r) + 1.15); colliders[colliders.length - 1].y0 = rowY(r); }
    }
    for (const im of [seat, back, arm]) { im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); inside.add(im); }
    /* the audience, with popcorn and sodas */
    seats.forEach((s, si) => { if (Math.random() < .42) { const j = visitors.length; s.occ = j; visitors.push({ si, food: Math.random() < .55, cup: Math.random() < .45, ph: Math.random() * 7, gone: false }); } });
    const nv = visitors.length;
    visTorso = new T.InstancedMesh(new T.BoxGeometry(.5, .62, .3), mat(0xffffff, { roughness: .7 }), nv); visHead = new T.InstancedMesh(new T.BoxGeometry(.3, .32, .3), mat(0xffffff, { roughness: .8 }), nv);
    armIM = new T.InstancedMesh(new T.BoxGeometry(.13, .5, .13), mat(0xffffff, { roughness: .8 }), nv); foodIM = new T.InstancedMesh(new T.BoxGeometry(.24, .3, .24), mat(0xe8e2d4, { roughness: .8 }), nv); cupIM = new T.InstancedMesh(new T.CylinderGeometry(.06, .05, .22, 8), mat(0xd62a36, { roughness: .6 }), nv);
    const col = new T.Color(), SH = [0xc8262e, 0x234a8f, 0x2f8f6a, 0xf2a02a, 0xe9e4da, 0x1b1d22, 0x6b3fa0, 0x3fe0c5], SK = [0xf1c9a5, 0xc98d68, 0x8d5a3b, 0x5a3825];
    visitors.forEach((p, j) => { const s = seats[p.si]; visTorso.setMatrixAt(j, m4.compose(v.set(s.x, s.y + .88, s.z - .12), q, one)); visHead.setMatrixAt(j, m4.compose(v.set(s.x, s.y + 1.4, s.z - .1), q, one));
      visTorso.setColorAt(j, col.setHex(SH[j % SH.length])); visHead.setColorAt(j, col.setHex(SK[(j * 7) % SK.length])); armIM.setColorAt(j, col.setHex(SK[(j * 7) % SK.length]));
      foodIM.setMatrixAt(j, p.food ? m4.compose(v.set(s.x - .05, s.y + .72, s.z + .14), q, one) : Z); cupIM.setMatrixAt(j, p.cup ? m4.compose(v.set(s.x + .42, s.y + .78, s.z + .05), q, one) : Z); });
    for (const im of [visTorso, visHead, armIM, foodIM, cupIM]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); inside.add(im); }
    /* popcorn spilled on the floor during the film (the attendants sweep it up) */
    litterIM = new T.InstancedMesh(new T.BoxGeometry(.3, .04, .24), M.popcorn, 140); litterIM.count = 0;
    for (let k = 0; k < 140; k++) { const s = seats[(k * 97) % seats.length]; litterIM.setMatrixAt(k, m4.compose(v.set(s.x + .2, s.y + .04, s.z + .75), q, one)); }
    litterIM.instanceMatrix.needsUpdate = true; litterIM.computeBoundingSphere(); inside.add(litterIM);
    /* the giant screen */
    const screen = new T.Mesh(new T.PlaneGeometry(SCR.w, SCR.h), scrM); screen.position.set(0, SCR.y0 + SCR.h / 2, SCR.z - .55); screen.rotation.y = Math.PI; inside.add(screen);
    /* people in the lobby: walking, queuing at the booths, waiting at the stands */
    try {
      const pal = [0xc8262e, 0x234a8f, 0x2f8f6a, 0xf2a02a, 0x6b3fa0, 0xe9e4da];
      for (let k = 0; k < 8; k++) { const m = person(pal[k % 6], 0x2a2d33, 0x1b1d22); const a = k * 2.4; m.position.set(Math.cos(a) * (12 + k * 2), 0, TH.z0 + 10 + Math.sin(a) * 3); inside.add(m); folk.push({ m, a, r: 12 + k * 2 }); }
      for (const x of [-27, -9, 9, 27]) for (let q2 = 0; q2 < 3; q2++) { const m = person(pal[(q2 + x) & 3], 0x22252c, 0x1b1d22); m.position.set(x + (q2 % 2) * .3, 0, lobbyZ - 2.4 - q2 * 1.2); inside.add(m); }
      for (const [x] of STANDS) { const m = person(pal[Math.abs(x) % 6], 0x22252c, 0x1b1d22); m.position.set(x + 1.5, 0, AUD - 10.6); inside.add(m); }
      /* attendants in red waistcoats: one checks tickets at the doors, three look after the auditorium */
      for (let k = 0; k < 4; k++) { const m = person(0x8e1b2a, 0x14151a, 0x14151a); const fl = box(.08, .08, .3, M.lamp, 0, -.7, .15, m.arms[1]); void fl; const broom = box(.05, 1.4, .05, M.chair, 0, -.9, .2, m.arms[0]); broom.visible = false; m.broom = broom; inside.add(m); ushers.push({ m, k, row: k * 9, x: 0, t: 0 }); }
    } catch (e) { console.error(e); }
    setGate(!ticket);
    drawScreen(0);
  }

  /* ---------- the show: trailers, the feature, the intermission, in a loop ---------- */
  const PHASES = [['trailers', 24], ['feature', 160], ['intermission', 40]];
  const SHOW = { i: 0, t: 0 };
  const phase = () => PHASES[SHOW.i][0];
  let mode = 'reel', drawT = 0, t = 0;
  const vidEl = () => document.querySelector('#mediaHold video');
  function drawScreen(time) {
    const g = scrCv.getContext('2d'), W = scrCv.width, H = scrCv.height, ph = phase();
    if (ph === 'trailers') {
      const i = Math.floor(SHOW.t / 6) % FILMS.length, cv = posterCanvas(i, 192, 288);
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.drawImage(cv, W * .08, 0, 192, 288);
      g.fillStyle = '#ffd58a'; g.font = '800 30px sans-serif'; g.textAlign = 'left'; g.fillText('COMING SOON', W * .5, H * .35);
      g.fillStyle = '#fff'; g.font = '900 34px sans-serif'; g.fillText(FILMS[i][0], W * .5, H * .52); g.font = '600 18px sans-serif'; g.fillStyle = '#c9d2e0'; g.fillText(FILMS[i][1], W * .5, H * .64);
    } else if (ph === 'intermission') {
      g.fillStyle = '#120a16'; g.fillRect(0, 0, W, H); g.textAlign = 'center';
      g.fillStyle = '#ffd58a'; g.font = '900 44px sans-serif'; g.fillText('INTERMISSION', W / 2, H * .45);
      g.fillStyle = '#fff'; g.font = '700 22px sans-serif'; g.fillText(`The next show starts in ${Math.ceil(PHASES[2][1] - SHOW.t)} s`, W / 2, H * .62);
      g.font = '600 16px sans-serif'; g.fillStyle = '#9fb0c8'; g.fillText('Popcorn, sodas and hot dogs in the lobby', W / 2, H * .75);
    } else {
      g.fillStyle = `hsl(${(time * 20) % 360},55%,14%)`; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(255,255,255,.06)'; const x = (i * 97 + time * 50 * (1 + i % 3)) % W; g.fillRect(x, 0, 2, H); }
      const logo = window.__aimLogoTex && window.__aimLogoTex.image;
      if (logo && logo.width) { const w = W * .55, h = w * (logo.height / logo.width); g.drawImage(logo, (W - w) / 2, H * .42 - h / 2, w, h); }
      g.fillStyle = '#ffd58a'; g.font = '800 26px sans-serif'; g.textAlign = 'center'; g.fillText(mode === 'song' ? 'NOW PLAYING' : 'FEATURE PRESENTATION', W / 2, H * .82);
      if (mode === 'song') { const bar = document.querySelector('#mediaTV .mtvName'); g.fillStyle = '#fff'; g.font = '700 18px sans-serif'; g.fillText(bar ? bar.textContent.slice(0, 40) : '', W / 2, H * .92); }
    }
    scrTex.needsUpdate = true;
  }
  function frameOf(v) { try { scrCv.getContext('2d').drawImage(v, 0, 0, scrCv.width, scrCv.height); scrTex.needsUpdate = true; } catch (e) {} }

  /* ---------- sound: the street goes quiet inside, and in the auditorium only the show plays ---------- */
  const held = new Map(); let duckK = 1, score = null;
  function gainsNow() { const out = []; try { if (Audio_.out) out.push(Audio_.out.gain); if (Audio_.musicOut) out.push(Audio_.musicOut.gain); } catch (e) {} try { if (music && music.master) out.push(music.master.gain); } catch (e) {} return out; }
  function duck(want, dt) {
    if (window.__introCineActive) return;
    duckK += (want - duckK) * Math.min(1, dt * 3);
    const gs = gainsNow();
    if (duckK > .995 && want >= 1) { for (const [g, v] of held) { try { g.cancelScheduledValues(0); } catch (e) {} g.value = v; } held.clear(); duckK = 1; return; }
    for (const g of gs) { if (!held.has(g)) held.set(g, g.value); try { g.cancelScheduledValues(0); } catch (e) {} g.value = held.get(g) * duckK; }
  }
  function playScore(on) {
    const ac = Audio_ && Audio_.ctx;
    if (on && !score && ac) {
      const gn = ac.createGain(); gn.gain.value = 0; gn.connect(ac.destination);
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.connect(gn);
      const oscs = [110, 164.8, 220, 277.2].map((f, i) => { const o = ac.createOscillator(); o.type = i % 2 ? 'triangle' : 'sawtooth'; o.frequency.value = f; o.detune.value = i * 4; o.connect(lp); o.start(); return o; });
      gn.gain.linearRampToValueAtTime(.035, ac.currentTime + 2); score = { gn, oscs };
    } else if (!on && score && ac) { const s = score; score = null; try { s.gn.gain.cancelScheduledValues(0); s.gn.gain.setValueAtTime(s.gn.gain.value, ac.currentTime); s.gn.gain.linearRampToValueAtTime(0, ac.currentTime + .8); } catch (e) {} setTimeout(() => { for (const o of s.oscs) try { o.stop(); } catch (e) {} }, 900); }
  }

  /* ---------- seats: walk along a row, take an empty one or kick someone out of theirs ---------- */
  let ticket = false, wasIn = false;
  const seated = { on: false, si: -1 };
  function seatNear() {
    if (!inAud(P.x, P.z) || seated.on) return null;
    const r = clamp(Math.round((rowZ(0) + .75 - P.z) / RS), 0, ROWS - 1), zr = rowZ(r);
    if (P.z < zr + .2 || P.z > zr + 1.2 || Math.abs((P.y || 0) - rowY(r)) > .35) return null;
    let best = -1, bd = .75;
    for (let k = 0; k < SEATS; k++) { const d = Math.abs(seatX(k) - P.x); if (d < bd) { bd = d; best = r * SEATS + k; } }
    return best >= 0 ? best : null;
  }
  function hideVisitor(j) { for (const im of [visTorso, visHead, armIM, foodIM, cupIM]) { im.setMatrixAt(j, Z); im.instanceMatrix.needsUpdate = true; } visitors[j].gone = true; }
  function takeSeat(si) {
    const s = seats[si];
    if (s.occ >= 0) {
      const j = s.occ; hideVisitor(j); s.occ = -1;
      try { const m = person(0x234a8f, 0x2a2d33, 0x1b1d22); m.position.set(s.x, s.y, s.z + .7); inside.add(m); kicked.push({ m, x: s.x, z: s.z + .75, r: s.r, t: 0, dir: s.x > -1 ? 1 : -1 }); } catch (e) {}
      const lines = ['Hey! That was my seat!', 'Unbelievable. I paid for that!', 'Fine, have it. Enjoy the show.', 'I was only gone a second!'];
      try { say('Moviegoer', lines[Math.floor(Math.random() * lines.length)]); if (window.__comicPolice) window.__comicPolice.pop('HEY!', s.x, s.y + 2.2, s.z, 1.2); } catch (e) {}
    }
    seated.on = true; seated.si = si;
    banner('Saltline Grand', 'Enjoy the show · move to get up', '#ffd58a', 2.2);
  }
  const _ucxTH = updateContext;
  updateContext = () => {
    _ucxTH();
    if (ctxNow || state !== 'play' || P.car || P.ride || !built) return;
    const si = seatNear(); if (si === null) return;
    const c = { label: seats[si].occ >= 0 ? 'Kick them out and sit' : 'Take this seat', run: () => takeSeat(si) };
    ctxNow = c; ctxBtn.hidden = false; if (ctxBtn.textContent !== c.label) ctxBtn.textContent = c.label;
  };

  /* ---------- walking in the auditorium: the rows, the aisle stairs, and the rows you can't step over ---------- */
  const _upTH = updatePlayer;
  updatePlayer = dt => {
    if (seated.on) {
      try {
        const s = seats[seated.si];
        const moving = (typeof keys !== 'undefined' && (keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.Space)) || Math.hypot(stick.x, stick.y) > .3;
        if (moving || P.car || state !== 'play') { seated.on = false; P.x = s.x; P.z = s.z + .8; P.y = s.y; P.vy = 0; return _upTH(dt); }
        P.x = s.x; P.z = s.z; P.y = s.y + .25; P.vy = 0; P.yaw = 0;
        if (P.mesh) { P.mesh.position.set(P.x, P.y, P.z); P.mesh.rotation.set(0, 0, 0); if (P.mesh.legs) P.mesh.legs[0].rotation.x = P.mesh.legs[1].rotation.x = -1.5; }
        return;
      } catch (e) { seated.on = false; }
    }
    if (!built || P.car || !inAud(P.x, P.z)) return _upTH(dt);
    const x0 = P.x, z0 = P.z, f0 = floorTH(x0, z0), y0 = P.y || 0;
    _upTH(dt);
    let f = floorTH(P.x, P.z);
    /* a step up of more than knee height (a row's edge, the back or the side of the tiers) stops you */
    if (f - Math.max(f0, y0) > .62) { P.x = x0; P.z = z0; f = f0; }
    if ((P.vy || 0) <= 0 && P.y < f) { P.y = f; P.vy = 0; }
    else if ((P.vy || 0) <= 0 && P.y > f && P.y - f < .3) { P.y = f; P.vy = 0; }
    if (P.mesh) P.mesh.position.y = P.y;
  };
  const _ucTH = updateCamera;
  updateCamera = dt => {
    _ucTH(dt);
    const inB = built && inBuilding(camera.position.x, camera.position.z);
    if (inB) {
      /* house lights: bright in the lobby, dim for the trailers, dark for the film, up for the intermission */
      const inA = inAud(P.x, P.z), ph = phase();
      const want = !inA ? 1.35 : ph === 'feature' ? .18 : ph === 'trailers' ? .45 : 1.05;
      houseK += (want - houseK) * Math.min(1, dt * 1.5);
      try { hemi.intensity = houseK; } catch (e) {}
      M.house.color.setScalar(Math.max(.15, Math.min(1, houseK)));
    }
    if (!seated.on) return;
    const s = seats[seated.si];
    camera.position.set(s.x, s.y + 2.15, s.z - 1.4);
    camera.lookAt(0, SCR.y0 + SCR.h * .45, SCR.z);
  };
  let houseK = 1;

  /* ---------- every frame near the theatre ---------- */
  const centre = { x: 0, z: (TH.z0 + TH.z1) / 2 };
  const m4u = new T.Matrix4(), qu = new T.Quaternion(), vu = new T.Vector3(), oneU = new T.Vector3(1, 1, 1), ax = new T.Vector3(1, 0, 0);
  let armT = 0;
  const step = FXM.guard('theatre', dt => {
    const dP = Math.hypot(P.x - centre.x, P.z - centre.z), dC = Math.hypot(camera.position.x - centre.x, camera.position.z - centre.z), d = Math.min(dP, dC);
    const show = d < 620 || inSouth(P.x, P.z);
    if (root.visible !== show) root.visible = show;
    for (const bm of beams) bm.rotation.z = Math.sin(performance.now() / 2600 + bm.position.x) * .35;
    if (!show || state !== 'play') { duck(1, dt); playScore(false); return; }
    if (d < 240 && !built) buildInside();
    const near = built && d < 200;
    if (inside.visible !== near) inside.visible = near;
    const inB = inBuilding(P.x, P.z), inA = inAud(P.x, P.z);
    /* you need a ticket for the auditorium; it is used up when you leave the building */
    if (wasIn && !inB && ticket) { ticket = false; setGate(true); }
    wasIn = inB;
    duck(inA ? 0 : inB ? .35 : 1, dt);
    if (!near) { playScore(false); return; }
    t += dt; SHOW.t += dt;
    if (SHOW.t >= PHASES[SHOW.i][1]) { SHOW.t = 0; SHOW.i = (SHOW.i + 1) % PHASES.length; if (inA) banner('Saltline Grand', phase() === 'feature' ? 'The feature presentation is starting' : phase() === 'intermission' ? 'Intermission: the lights are up' : 'Trailers are on', '#ffd58a', 2); }
    const v = vidEl(), on = !!(window.__mediaTVOn && v && !v.paused);
    mode = on && v.videoWidth ? 'video' : on ? 'song' : 'reel';
    playScore(inA && !on && phase() !== 'intermission');
    drawT -= dt;
    if (drawT <= 0) { if (phase() === 'feature' && mode === 'video') { drawT = 1 / 12; frameOf(v); } else { drawT = .25; drawScreen(t); } }
    for (const f of folk) { f.a += dt * .12; f.m.position.x = Math.cos(f.a) * f.r; f.m.rotation.y = f.a + Math.PI / 2; }
    /* the audience eats and drinks: a hand goes up to the mouth now and then */
    armT -= dt;
    if (armT <= 0 && armIM) {
      armT = .1; const now = performance.now() / 1000;
      for (let j = 0; j < visitors.length; j++) {
        const p = visitors[j]; if (p.gone) continue; const s = seats[p.si];
        const cyc = ((now * .35 + p.ph) % 1), up = (p.food || p.cup) && cyc < .18 ? Math.sin(cyc / .18 * Math.PI) : 0;
        const sx = s.x + (p.cup ? .3 : -.3), sy = s.y + 1.15, sz = s.z - .1;
        qu.setFromAxisAngle(ax, -.5 - up * 1.9);
        vu.set(0, -.25, 0).applyQuaternion(qu).add(new T.Vector3(sx, sy, sz));
        armIM.setMatrixAt(j, m4u.compose(vu, qu, oneU));
        if (p.cup && up > .3) cupIM.setMatrixAt(j, m4u.compose(vu.clone().add(new T.Vector3(0, -.2, .1)), new T.Quaternion(), oneU));
        else if (p.cup) cupIM.setMatrixAt(j, m4u.compose(new T.Vector3(s.x + .42, s.y + .78, s.z + .05), new T.Quaternion(), oneU));
      }
      armIM.instanceMatrix.needsUpdate = true; cupIM.instanceMatrix.needsUpdate = true;
    }
    /* spilled popcorn builds up during the film and is swept up in the intermission */
    if (litterIM) {
      const ph = phase();
      if (ph === 'feature') litterIM.count = Math.min(140, Math.floor(SHOW.t / PHASES[1][1] * 140));
      else if (ph === 'intermission') litterIM.count = Math.max(0, Math.floor(140 * (1 - SHOW.t / (PHASES[2][1] * .85))));
      else litterIM.count = 0;
    }
    /* the attendants: tickets at the doors, flashlights during the film, brooms in the intermission */
    for (const u of ushers) {
      const m = u.m;
      if (u.k === 0) {
        m.position.set(9, 0, AUD - 2); m.rotation.y = Math.PI;
        if (!ticket && Math.hypot(P.x - 0, P.z - AUD) < 5 && (u.t -= dt) <= 0) { u.t = 6; try { say('Attendant', 'Tickets, please. The booths are just behind you.'); } catch (e) {} }
        if (ticket && Math.hypot(P.x, P.z - AUD) < 5 && !u.ok) { u.ok = true; try { say('Attendant', 'Enjoy the show. Seats are up the stairs.'); } catch (e) {} }
        if (!ticket) u.ok = false;
        continue;
      }
      if (phase() === 'intermission') {
        m.broom.visible = true; u.t += dt;
        const r = (u.row + Math.floor(u.t / 8)) % ROWS, along = ((u.t % 8) / 8), x = lerp(-36, 35, u.k % 2 ? along : 1 - along);
        m.position.set(x, rowY(r), rowZ(r) + .8); m.rotation.y = u.k % 2 ? Math.PI / 2 : -Math.PI / 2;
        if (m.arms) m.arms[0].rotation.x = Math.sin(u.t * 6) * .5 - .6;
      } else {
        m.broom.visible = false;
        const spots = [[-46, ZT1 + 3], [46, ZT1 + 3], [0, ZT1 + 2]], [x, z] = spots[(u.k - 1) % 3];
        m.position.set(x + Math.sin(t * .3 + u.k) * 2, 0, z); m.rotation.y = Math.PI + Math.sin(t * .5 + u.k) * .8;
        if (m.arms) m.arms[1].rotation.x = -1.2 + Math.sin(t * 1.3 + u.k) * .3;
      }
    }
    /* people you kicked out walk to the aisle and down the stairs */
    for (let i = kicked.length - 1; i >= 0; i--) {
      const kq = kicked[i]; kq.t += dt;
      const ax2 = kq.dir > 0 ? 38.5 : -39.5;
      if (Math.abs(kq.x - ax2) > .2) kq.x += Math.sign(ax2 - kq.x) * Math.min(Math.abs(ax2 - kq.x), 2.2 * dt);
      else kq.z += 2 * dt;
      const y = floorTH(kq.x, kq.z); kq.m.position.set(kq.x, y, kq.z); kq.m.rotation.y = Math.abs(kq.x - ax2) > .2 ? (kq.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : 0;
      if (kq.m.legs) { kq.m.legs[0].rotation.x = Math.sin(kq.t * 9) * .5; kq.m.legs[1].rotation.x = -Math.sin(kq.t * 9) * .5; }
      if (kq.t > 14 || kq.z > ZT1 + 2) { inside.remove(kq.m); kicked.splice(i, 1); }
    }
  });

  /* ---------- tickets and the stands ---------- */
  for (const x of [-27, -9, 9, 27]) activity(x, lobbyZ - 2.6, 'Buy a movie ticket · Saltline Grand', 14, () => { ticket = true; setGate(false); banner('Ticket bought', 'Show it at the auditorium doors', '#ffd58a', 2); }, 2.4);
  for (const [x, name, , price, food, note] of STANDS) activity(x, AUD - 10.5, `${name} · Saltline Grand`, price, () => { if (typeof save !== 'undefined') save.food = Math.min(100, (save.food || 0) + food); banner(name, `${note} · Hunger bar +${food}`, '#ffd58a', 1.8); }, 2.6);
  activity(-60, TH.z0 + 2.8, 'Saltline Grand cap · merch', 25, () => banner('Merch', 'A Saltline Grand cap, in the bag', '#3fe0c5', 1.8), 3);
  activity(TH.x0 + 14, TH.z0 + 6, 'Play the arcade · Saltline Grand', 5, () => { const s = 1000 + Math.floor(Math.random() * 9000); if (typeof save !== 'undefined') save.focus = Math.min(100, (save.focus || 0) + 20); banner('Arcade', `High score ${s} · Focus +20`, '#3fe0c5', 2.2); }, 4);
  activity(TH.x1 - 16, TH.z0 + 5, 'Dinner at the Grand Kitchen · Saltline Grand', 24, () => { if (typeof save !== 'undefined') save.food = Math.min(100, (save.food || 0) + 70); banner('The Grand Kitchen', 'Steak frites · Hunger bar +70', '#ffd58a', 2.2); }, 4);
  const _tickTH = tick;
  tick = dt => { _tickTH(dt); step(Math.min(.05, Math.max(.001, dt || .016))); };
  try { TRAVEL.push({ id: 'theatre', name: 'Saltline Grand', sub: 'Theatre island · the giant screen', art: 'b_diner', x: 0, z: TH.z0 - 24, yaw: 0 }); } catch (e) {}
  try { if (typeof PLACES !== 'undefined') PLACES.theatre = { x: 0, z: TH.z0 - 10, name: 'Saltline Grand', c: '#ffd58a', icon: '★' }; } catch (e) {}
  window.__theatre = { get mode() { return mode; }, get phase() { return phase(); }, get seated() { return seated.on; }, get built() { return built; }, get ticket() { return ticket; }, get gate() { return !!gateCol; },
    get litter() { return litterIM ? litterIM.count : 0; }, floorTH, seatNear, seats, visitors, show: SHOW, cars: real, spaces: spaces.length, screen: [SCR.w, SCR.h], seatCount: ROWS * SEATS, TH, AUD, rowZ, rowY, ZT1, takeSeat };
} catch (e) { console.error('theatre-island: this feature failed to start and is off', e); }
