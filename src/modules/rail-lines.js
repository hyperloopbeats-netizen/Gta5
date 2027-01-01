/* ================= the Harbour Rail and the Sky Link =================
   Two new lines join the Skyline (the elevated train round the city):
   - The Harbour Rail: a train line on a low sea viaduct, one big ring round the whole map, outside every
     island. Eight stations, each with a pier to its island or district: Saltline Grand, Rail Depot,
     Superpark, Eastbay, Airport, Factory Isles, Westpoint and Bus & Mail. Its tracks run into the Rail Depot.
   - The Sky Link: an elevated sky train 15 m up, in a loop over the beach and the three southern islands,
     above the causeways and the island road. Four stations: Boardwalk (a short walk from the Skyline's
     Boardwalk station), Rail Depot, Saltline Grand and Bus & Mail.
   Every station has a platform with a shelter, a name sign, a departures board with live times, and a blue
   boarding square on the ground: stand on it to board, and tap Get off to leave at the next stop. Pillars
   only stand where nothing else is, and the decks run clear of buildings, roads and the other lines. */
try {
  const root = new T.Group(); root.name = 'rail-lines'; scene.add(root);
  const std = (c, o = {}) => mat(c, Object.assign({ roughness: .7 }, o));
  const M = {
    deck: std(0x8e8a83), deck2: std(0xd6d9de, { metalness: .3, roughness: .45 }), rail: std(0xc9ced6, { metalness: .7, roughness: .3 }), pier: std(0x77726b),
    pillar: std(0xb9b4aa), pillar2: std(0xe6e9ee, { metalness: .3, roughness: .4 }), platform: std(0xcfc8ba), edge: std(0xf2c14e), roof: std(0x2a3340, { metalness: .4, roughness: .4 }),
    glass: new T.MeshStandardMaterial({ color: 0x9fd0ea, metalness: .4, roughness: .1, transparent: true, opacity: .35, depthWrite: false }), stair: std(0x59606b, { metalness: .6, roughness: .4 }),
    hr: std(0xc8262e, { metalness: .35, roughness: .35 }), hrTrim: std(0xf4f1ea, { roughness: .4 }), win: std(0x1c2430, { metalness: .5, roughness: .15 }), lamp: new T.MeshBasicMaterial({ color: 0xfff1c8 }),
    skyLed: new T.MeshBasicMaterial({ color: 0xff8a3d }), hrLed: new T.MeshBasicMaterial({ color: 0xff4f5a }),
  };
  const BOX = {};
  const BR = (x, y, z, w, h, d, ry, m) => (BOX[m] || (BOX[m] = [])).push([x, y, z, w, h, d, ry || 0]);
  const B = (x0, x1, z0, z1, y0, y1, m, solid) => { BR((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), 0, m); if (solid) addCollider(Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1), y1); };
  function flush() {
    const geo = new T.BoxGeometry(1, 1, 1), m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), sc = new T.Vector3(), up = new T.Vector3(0, 1, 0);
    for (const [k, list] of Object.entries(BOX)) {
      const im = new T.InstancedMesh(geo, M[k], list.length);
      list.forEach(([x, y, z, w, h, d, ry], n) => im.setMatrixAt(n, m4.compose(v.set(x, y, z), q.setFromAxisAngle(up, ry), sc.set(w, h, d))));
      im.computeBoundingSphere(); im.receiveShadow = true; root.add(im);
    }
  }
  /* a closed path through corner points, with rounded corners, sampled every metre or so */
  function loopPath(corners, r) {
    const pts = [], n = corners.length;
    for (let i = 0; i < n; i++) {
      const a = corners[(i + n - 1) % n], b = corners[i], c = corners[(i + 1) % n];
      const d1 = Math.hypot(b[0] - a[0], b[1] - a[1]), d2 = Math.hypot(c[0] - b[0], c[1] - b[1]), rr = Math.min(r, d1 / 2, d2 / 2);
      const p1 = [b[0] + (a[0] - b[0]) / d1 * rr, b[1] + (a[1] - b[1]) / d1 * rr], p2 = [b[0] + (c[0] - b[0]) / d2 * rr, b[1] + (c[1] - b[1]) / d2 * rr];
      for (let k = 0; k <= 12; k++) { const u = k / 12, x = (1 - u) * (1 - u) * p1[0] + 2 * (1 - u) * u * b[0] + u * u * p2[0], z = (1 - u) * (1 - u) * p1[1] + 2 * (1 - u) * u * b[1] + u * u * p2[1]; pts.push([x, z]); }
    }
    const S = [0]; for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; S.push(S[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const LEN = S[S.length - 1];
    const at = s => {
      s = ((s % LEN) + LEN) % LEN; let lo = 0, hi = pts.length; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; }
      const a = pts[lo], b = pts[(lo + 1) % pts.length], u = (s - S[lo]) / Math.max(1e-6, S[lo + 1] - S[lo]);
      return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) };
    };
    const nearest = (x, z) => { let best = 0, bd = 1e9; for (let s = 0; s < LEN; s += 2) { const q = at(s), d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; best = s; } } return best; };
    return { at, LEN, nearest };
  }
  /* is the ground here free for a pillar? (no building, wall, parked car, road or causeway) */
  const MINE = new Set();
  const freeAt = (x, z, r) => {
    if (typeof buckets === 'undefined') return true;
    for (let i = Math.floor((x - r) / 24); i <= Math.floor((x + r) / 24); i++) for (let j = Math.floor((z - r) / 24); j <= Math.floor((z + r) / 24); j++) {
      const l = buckets.get(bkey(i, j)); if (!l) continue;
      for (const c of l) if (!MINE.has(c) && x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) return false;
    }
    const SI = window.__southIslands;
    if (SI) { for (const [a, b] of SI.CW) if (x > a - 1.5 && x < b + 1.5 && z > SI.BEACH - 2 && z < SI.LI.z0 + 30) return false; if (Math.abs(z - SI.BRZ) < 9 && x > -530 && x < 890) return false; }
    const TR = window.__theatreRoads;
    if (TR && (Math.abs(x - TR.w) < 8 || Math.abs(x - TR.e) < 8) && z > TR.n - 8) return false;
    if (TR && Math.abs(z - TR.n) < 8 && Math.abs(x) < 232) return false;
    if (Math.abs(x) < 10 && z > EDGE && z < EDGE + 200) return false;                                 /* the theatre's entry road */
    return true;
  };
  const addSolid = (x0, x1, z0, z1, h) => { addCollider(x0, x1, z0, z1, h); MINE.add(colliders[colliders.length - 1]); };

  const lines = [];
  function buildLine(L) {
    const { at, LEN } = L.path, y = L.y;
    /* the deck and the rails, in pieces along the path */
    for (let s = 0; s < LEN; s += 6) {
      const q = at(s + 3);
      BR(q.x, y - .35, q.z, L.deckW, .7, 6.3, q.yaw, L.deckM);
      for (const e of [-.75, .75]) BR(q.x + Math.cos(q.yaw) * e, y + .08, q.z - Math.sin(q.yaw) * e, .12, .16, 6.3, q.yaw, 'rail');
      if (L.led && Math.floor(s / 6) % 2 === 0) for (const e of [-1, 1]) BR(q.x + Math.cos(q.yaw) * e * (L.deckW / 2 + .02), y - .5, q.z - Math.sin(q.yaw) * e * (L.deckW / 2 + .02), .08, .1, 6.3, q.yaw, L.led);
    }
    /* pillars where the ground is free */
    let lastP = -1e9, pillars = 0, skipped = 0;
    for (let s = 0; s < LEN; s += 4) {
      if (s - lastP < L.span) continue;
      const q = at(s);
      if (!freeAt(q.x, q.z, 1.2)) { skipped++; if (s - lastP < L.span * 1.9) continue; }
      if (!freeAt(q.x, q.z, 1.2) && s - lastP < L.span * 2.6) continue;
      BR(q.x, (y - .7) / 2 - (L.sea ? 2 : 0), q.z, L.pw, y - .7 + (L.sea ? 4 : 0), L.pw, q.yaw, L.pillarM);
      if (!L.sea || freeAt(q.x, q.z, .1)) addSolid(q.x - L.pw / 2, q.x + L.pw / 2, q.z - L.pw / 2, q.z + L.pw / 2, y - .7);
      lastP = s; pillars++;
    }
    L.pillars = pillars; L.skipped = skipped;
    /* stations */
    for (const st of L.stations) {
      st.s = L.path.nearest(st.x, st.z);
      const q = at(st.s), nx = Math.cos(q.yaw) * st.side, nz = -Math.sin(q.yaw) * st.side;       /* across the track, to the platform side */
      const fx = Math.sin(q.yaw), fz = Math.cos(q.yaw), cx = q.x + nx * (L.deckW / 2 + 2.2), cz = q.z + nz * (L.deckW / 2 + 2.2);
      BR(cx, y - .25, cz, 4.4, .5, 44, q.yaw, 'platform'); BR(cx - nx * 2, y + .02, cz - nz * 2, .35, .04, 44, q.yaw, 'edge');
      BR(cx + nx * .3, y + 3.2, cz + nz * .3, 5, .2, 30, q.yaw, 'roof');
      for (const e of [-13, 0, 13]) BR(cx + nx * 1.8 + fx * e, y + 1.6, cz + nz * 1.8 + fz * e, .2, 3.2, .2, q.yaw, 'stair');
      BR(cx + nx * 2.1, y + 1.2, cz + nz * 2.1, .06, 2, 28, q.yaw, 'glass');
      sign(st.name.toUpperCase(), L.color, cx + nx * 1.9, y + 2.6, cz + nz * 1.9, Math.atan2(-nx, -nz), 9);
      /* the stairs tower down to the ground, where there is room for it */
      if (y > 3) for (const e of [18, -18, 24, -24]) {
        const tx = cx + nx * 3.6 + fx * e, tz = cz + nz * 3.6 + fz * e;
        if (!freeAt(tx, tz, 1.8)) continue;
        BR(tx, y / 2, tz, 3, y, 3, q.yaw, 'stair'); addSolid(tx - 1.6, tx + 1.6, tz - 1.6, tz + 1.6, y); for (let k = 0; k < y; k += 3) BR(tx, k + 1.5, tz, 3.2, .12, 3.2, q.yaw, 'lamp');
        break;
      }
      st.cx = cx; st.cz = cz; st.nx = nx; st.nz = nz;
    }
    lines.push(L);
  }
  /* the blue (or orange) square you stand on to board, and the departures board beside it */
  function finishStations(L) {
    for (const st of L.stations) {
      if (st.gx === undefined) { st.gx = st.cx + st.nx * 7; st.gz = st.cz + st.nz * 7; }
      flat(5, 5, lit(L.square), st.gx, .08, st.gz);
      activity(st.gx, st.gz, `Board the ${L.name} at ${st.name}`, 0, () => {
        const t = L.trains.find(t => t.stop === st);
        if (t) board(t); else { P.waiting2 = { st, L }; banner(st.name, `${L.name} train in about ${eta(L, st)} seconds. Stay on the square.`, L.color, 3.5); }
      }, 3);
      try { units.push({ kind: 'station', name: st.name + ' (' + L.name + ')', cx: st.gx, f: st.gz, s: 1, W: 1, D: 1, col: L.color, x: st.gx, z: st.gz, lid: new T.Group(), stock: new T.Group() }); } catch (e) {}
      const q = L.path.at(st.s), fx = Math.sin(q.yaw), fz = Math.cos(q.yaw);
      stBoards.push({ L, st, x: st.gx + fx * 4.5, z: st.gz + fz * 4.5, ry: Math.atan2(st.nx, st.nz) });
    }
  }
  const eta = (L, st) => Math.round(Math.min(...L.trains.map(t => (((st.s - t.s) % L.path.LEN) + L.path.LEN) % L.path.LEN / L.speed + (t.stop ? t.dwell : 0))));
  function board(t) { P.ride = t; t.off = false; P.waiting2 = null; P.vy = 0; banner(t.L.name, `On board at ${t.stop.name}`, t.L.color, 2); }

  /* ---------- the Harbour Rail: the big ring ---------- */
  const SI = window.__southIslands || { LI: { x0: -520, x1: -260, z1: EDGE + 455 }, RI: { x0: 260, x1: 520, z1: EDGE + 455 }, PK: { x0: 560, x1: 880, z1: EDGE + 460 } };
  const RZ = EDGE + 500, NZ = -700, RX = 1200;
  const HR = {
    name: 'Harbour Rail', color: '#ff5a5a', square: 0xc8262e, y: 1.6, sea: true, deckW: 4.2, deckM: 'deck', pillarM: 'pillar', pw: 1.6, span: 24, speed: 38, led: 'hrLed',
    path: loopPath([[-RX, NZ], [RX, NZ], [RX, RZ], [-RX, RZ]], 160),
    stations: [
      { name: 'Saltline Grand', x: 0, z: RZ, side: -1 }, { name: 'Rail Depot', x: (SI.RI.x0 + SI.RI.x1) / 2, z: RZ, side: -1 }, { name: 'Superpark', x: (SI.PK.x0 + SI.PK.x1) / 2, z: RZ, side: -1 },
      { name: 'Eastbay', x: RX, z: 0, side: -1 }, { name: 'Airport', x: 620, z: NZ, side: -1 }, { name: 'Factory Isles', x: -400, z: NZ, side: -1 },
      { name: 'Westpoint', x: -RX, z: 0, side: -1 }, { name: 'Bus & Mail', x: (SI.LI.x0 + SI.LI.x1) / 2, z: RZ, side: -1 },
    ],
    trains: [],
  };
  /* which way is "inside" the ring: side 1 is to the right of travel; the path runs clockwise seen from above (x east, z south) */
  const stBoards = [];
  /* piers from the land to the Harbour Rail platforms */
  const piers = [];
  function pier(x0, x1, z0, z1, south) {
    B(x0 - .6, x1 + .6, z0, z1, -4, -.02, 'pier'); B(x0, x1, z0, z1, -.02, .04, 'platform');
    const along = Math.abs(x1 - x0) < Math.abs(z1 - z0);
    if (along) for (const x of [x0 - .4, x1 + .4]) addSolid(x - .1, x + .1, Math.min(z0, z1), Math.max(z0, z1), 1.1), B(x - .1, x + .1, z0, z1, 0, 1.1, 'stair');
    else for (const z of [z0 - .4, z1 + .4]) addSolid(Math.min(x0, x1), Math.max(x0, x1), z - .1, z + .1, 1.1), B(x0, x1, z - .1, z + .1, 0, 1.1, 'stair');
    const box_ = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1) };
    (south ? SOUTH_BOX : AIRPORT_BOX).push(box_); piers.push(box_);
  }
  buildLine(HR);
  /* the piers run from each island's edge to just short of the platform */
  for (const st of HR.stations) {
    const q = HR.path.at(st.s), px = st.cx, pz = st.cz;
    if (st.z === RZ) { const land = st.name === 'Superpark' ? SI.PK.z1 : SI.LI.z1; pier(px - 3.5, px + 3.5, land - 1, pz - 2.5, true); st.gx = px; st.gz = pz - 8; }
    else if (st.z === NZ) { const land = st.name === 'Airport' ? -610 : -660; pier(px - 3.5, px + 3.5, pz + 2.5, land + 1, false); st.gx = px; st.gz = pz + 8; }
    else if (st.x === RX) { pier(1140, px - 2.5, pz - 3.5, pz + 3.5, false); st.gx = px - 8; st.gz = pz; }
    else { pier(px + 2.5, -1122, pz - 3.5, pz + 3.5, false); st.gx = px + 8; st.gz = pz; }
    void q;
  }
  finishStations(HR);

  /* ---------- the Sky Link: the loop over the beach and the islands ---------- */
  const NZs = EDGE + 27, SZs = EDGE + 256, XS = 324;
  const SL = {
    name: 'Sky Link', color: '#ffb347', square: 0xf2a134, y: 15, sea: false, deckW: 3.6, deckM: 'deck2', pillarM: 'pillar2', pw: 1.3, span: 30, speed: 22, led: 'skyLed',
    path: loopPath([[-XS, NZs], [XS, NZs], [XS, SZs], [-XS, SZs]], 16),
    stations: [
      { name: 'Boardwalk', x: 60, z: NZs, side: 1, gx: 60, gz: EDGE + 22 }, { name: 'Rail Depot', x: XS, z: EDGE + 220, side: 1, gx: XS - 8, gz: EDGE + 220 },
      { name: 'Saltline Grand', x: 0, z: SZs, side: -1, gx: 0, gz: EDGE + 266 }, { name: 'Bus & Mail', x: -XS, z: EDGE + 220, side: 1, gx: -XS + 8, gz: EDGE + 220 },
    ],
    trains: [],
  };
  buildLine(SL); finishStations(SL);

  /* ---------- the trains ---------- */
  function hrCoach(nose) {
    const g = new T.Group();
    const body = new T.Mesh(new T.BoxGeometry(3, 2.6, 12.2), M.hr); body.position.y = 1.9; g.add(body);
    const stripe = new T.Mesh(new T.BoxGeometry(3.04, .35, 12.2), M.hrTrim); stripe.position.y = 1.2; g.add(stripe);
    for (const e of [-1, 1]) { const w = new T.Mesh(new T.BoxGeometry(.05, .9, 11), M.win); w.position.set(e * 1.51, 2.4, 0); g.add(w); }
    const roof = new T.Mesh(new T.BoxGeometry(2.7, .3, 12), M.roof); roof.position.y = 3.35; g.add(roof);
    for (const z of [-4.5, 4.5]) { const b = new T.Mesh(new T.BoxGeometry(2.6, .6, 2.4), M.stair); b.position.set(0, .4, z); g.add(b); }
    if (nose) { const n = new T.Mesh(new T.BoxGeometry(2.9, 2.2, 1.6), M.hr); n.position.set(0, 1.7, nose * 6.8); n.rotation.x = -nose * .25; g.add(n); const l = new T.Mesh(new T.BoxGeometry(2, .25, .1), M.lamp); l.position.set(0, 1.4, nose * 7.5); g.add(l); }
    scene.add(g); return g;
  }
  const mkTrains = (L, n, cars, spacing, make) => { for (let i = 0; i < n; i++) L.trains.push({ L, s: i * L.path.LEN / n, cars: Array.from({ length: cars }, (_, k) => make(k === 0 ? 1 : k === cars - 1 ? -1 : 0)), gap: spacing, dwell: 0, stop: null, last: null, off: false, line: L.name }); };
  mkTrains(HR, 4, 5, 12.6, hrCoach);
  if (typeof coach === 'function') mkTrains(SL, 3, 3, 9.9, k => coach(k)); else mkTrains(SL, 3, 3, 12.6, hrCoach);
  flush();

  /* ---------- departure boards at every station ---------- */
  const hhmm = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  for (const b of stBoards) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const tex = new T.CanvasTexture(cv);
    const g = new T.Group(); g.position.set(b.x, 3.4, b.z); g.rotation.y = b.ry; root.add(g);
    g.add(new T.Mesh(new T.BoxGeometry(4.6, 2.5, .2), M.roof)); const f = new T.Mesh(new T.PlaneGeometry(4.3, 2.15), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); f.position.z = .11; g.add(f); const f2 = f.clone(); f2.rotation.y = Math.PI; f2.position.z = -.11; g.add(f2);
    const pole = new T.Mesh(new T.BoxGeometry(.2, 2.3, .2), M.stair); pole.position.y = -2.3; g.add(pole); addSolid(b.x - .15, b.x + .15, b.z - .15, b.z + .15, 2);
    Object.assign(b, { cv, tex, g, last: -1 });
  }
  function drawBoard(b) {
    const g = b.cv.getContext('2d'), L = b.L, now = typeof clock === 'number' ? clock : 720;
    g.fillStyle = '#0b0f1a'; g.fillRect(0, 0, 512, 256);
    g.fillStyle = L.color; g.font = '700 24px monospace'; g.fillText(L.name.toUpperCase() + ' · ' + b.st.name.toUpperCase(), 14, 32);
    g.fillStyle = '#9fb3c8'; g.fillText(hhmm(now), 424, 32); g.fillStyle = '#243049'; g.fillRect(12, 42, 488, 2);
    g.font = '600 16px monospace'; g.fillStyle = '#7f93aa'; g.fillText('DUE    NEXT STOPS                STATUS', 14, 64);
    /* the next trains: their real arrival here, turned into clock minutes (one game minute is half a second) */
    const due = L.trains.map(t => ({ t, sec: t.stop === b.st ? 0 : (((b.st.s - t.s) % L.path.LEN) + L.path.LEN) % L.path.LEN / L.speed + (t.stop ? t.dwell : 0) })).sort((a, c) => a.sec - c.sec);
    const order = L.stations.slice().sort((a, c) => ((((a.s - b.st.s) % L.path.LEN) + L.path.LEN) % L.path.LEN) - ((((c.s - b.st.s) % L.path.LEN) + L.path.LEN) % L.path.LEN)).filter(s => s !== b.st);
    due.slice(0, 5).forEach((d, i) => {
      const y = 92 + i * 30; g.fillStyle = i % 2 ? '#0f1524' : '#121a2c'; g.fillRect(12, y - 21, 488, 27);
      g.fillStyle = '#ffffff'; g.font = '600 18px monospace'; g.fillText(hhmm(now + d.sec * 2), 14, y);
      g.font = '600 15px monospace'; g.fillText(order.slice(0, 2).map(s => s.name).join(', ').slice(0, 27), 88, y);
      g.font = '600 18px monospace'; g.fillStyle = d.sec < 2 ? '#3fe06a' : d.sec < 25 ? '#ffd23f' : '#3fe0c5'; g.fillText(d.sec < 2 ? 'Boarding' : d.sec < 25 ? 'Arriving' : 'On time', 400, y);
    });
    b.tex.needsUpdate = true;
  }

  /* ---------- running the trains ---------- */
  let boardT = 0;
  const step = FXM.guard('rail lines', dt => {
    for (const L of lines) {
      const LEN = L.path.LEN;
      for (const t of L.trains) {
        if (t.stop) {
          const w = P.waiting2;
          if (w && w.st === t.stop && w.L === L && P.ride !== t && !P.car && Math.hypot(P.x - t.stop.gx, P.z - t.stop.gz) < 6) board(t);
          if ((t.dwell -= dt) <= 0) { t.last = t.stop; t.stop = null; }
        }
        else {
          let move = L.speed * dt;
          for (const st of L.stations) {
            if (st === t.last) continue;
            const gap = (((st.s - t.s) % LEN) + LEN) % LEN;
            if (gap < 90) move = Math.min(move, Math.max(4, gap * .7) * dt);
            if (gap <= move + .3) {
              move = gap; t.stop = st; t.dwell = 8;
              const w = P.waiting2;
              if (w && w.st === st && w.L === L && Math.hypot(P.x - st.gx, P.z - st.gz) < 6 && !P.car) { t.s = (t.s + move) % LEN; board(t); move = 0; }
              else if (P.ride === t) { if (t.off) { t.s = (t.s + move) % LEN; move = 0; alight(t); } else banner(st.name, 'Tap Get off to leave here', L.color, 2); }
              break;
            }
          }
          t.s = (t.s + move) % LEN;
        }
        const lead = L.path.at(t.s), near = P.ride === t || Math.hypot(lead.x - P.x, lead.z - P.z) < 700;
        t.cars.forEach((g, i) => {
          const q = L.path.at(t.s - i * t.gap); g.visible = near; if (!near) return;
          g.position.set(q.x, L.y + (L.name === 'Sky Link' ? 0 : -.2), q.z); g.rotation.y = q.yaw;
        });
      }
    }
    if (P.waiting2 && Math.hypot(P.x - P.waiting2.st.gx, P.z - P.waiting2.st.gz) > 9) P.waiting2 = null;
    if ((boardT -= dt) <= 0) { boardT = 2; for (const b of stBoards) if (Math.hypot(b.x - P.x, b.z - P.z) < 140) drawBoard(b); }
  });
  const _tickRL = tick;
  tick = dt => { _tickRL(dt); if (state === 'play' || state === 'down') step(Math.min(.05, Math.max(.001, dt || .016))); };
  /* riding: the Skyline's code carries you with the middle coach; here the height is put right for these lines */
  const _upRL = updatePlayer;
  updatePlayer = dt => {
    _upRL(dt);
    if (P.ride && P.ride.line) { const g = P.ride.cars[Math.min(1, P.ride.cars.length - 1)]; P.x = g.position.x; P.z = g.position.z; P.y = g.position.y + .6; P.mesh.position.set(P.x, P.y, P.z); P.mesh.rotation.y = g.rotation.y; }
  };

  /* ---------- on the map ---------- */
  try {
    const _dcRL = drawCity;
    drawCity = g => {
      _dcRL(g);
      const SIx = window.__southIslands;
      if (SIx) { g.fillStyle = '#6f8a5e'; for (const L of [SIx.LI, SIx.RI, SIx.PK]) g.fillRect(L.x0, L.z0, L.x1 - L.x0, L.z1 - L.z0); g.fillStyle = '#2f7fa3'; g.beginPath(); g.ellipse(SIx.park.cx, SIx.park.cz, SIx.park.rx, SIx.park.rz, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#2d313a'; for (const l of SIx.links) g.fillRect(l.x0, l.z0, l.x1 - l.x0, l.z1 - l.z0); }
      g.fillStyle = '#8e8a83'; for (const p of piers) g.fillRect(p.x0, p.z0, p.x1 - p.x0, p.z1 - p.z0);
      for (const L of lines) { g.strokeStyle = L.color; g.lineWidth = L.sea ? 6 : 5; g.beginPath(); for (let s = 0; s <= L.path.LEN; s += 20) { const q = L.path.at(s); if (s) g.lineTo(q.x, q.z); else g.moveTo(q.x, q.z); } g.closePath(); g.stroke(); g.fillStyle = '#ffffff'; for (const st of L.stations) g.fillRect(st.gx - 6, st.gz - 6, 12, 12); }
    };
  } catch (e) {}

  window.__railLines = {
    lines: () => lines.map(L => ({ name: L.name, len: Math.round(L.path.LEN), pillars: L.pillars, skipped: L.skipped, stations: L.stations.map(s => [s.name, Math.round(s.gx), Math.round(s.gz)]), trains: L.trains.map(t => [+t.s.toFixed(0), t.stop && t.stop.name]) })),
    /* what the decks would run into: anything not ours that rises up into the deck */
    clash: () => { const out = []; for (const L of lines) for (let s = 0; s < L.path.LEN; s += 3) { const q = L.path.at(s); const l = buckets.get(bkey(Math.floor(q.x / 24), Math.floor(q.z / 24))) || []; for (const c of l) if (!MINE.has(c) && q.x > c.x0 - L.deckW / 2 && q.x < c.x1 + L.deckW / 2 && q.z > c.z0 - L.deckW / 2 && q.z < c.z1 + L.deckW / 2 && c.h > L.y - .8 && (c.y0 || 0) < L.y + 4) { out.push([L.name, Math.round(q.x), Math.round(q.z), +c.h.toFixed(1)]); break; } } return out.slice(0, 40); },
    ride: (name, st) => { const L = lines.find(l => l.name === name); const S = L.stations.find(s => s.name === st); P.x = S.gx; P.z = S.gz; P.waiting2 = { st: S, L }; return [S.gx, S.gz]; },
  };
} catch (e) { console.warn('rail lines', e); }
