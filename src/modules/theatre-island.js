/* ================= the Saltline Grand: a theatre island in the southern sea =================
   South of the beach, one huge parking lot with painted spaces and parked cars joins the beach to the
   theatre island, so you drive or walk straight there. On the island are more lots, a plaza and the
   Saltline Grand.
   - The lobby (through the glass front): four ticket booths, three popcorn stands, an arcade on the left
     with rows of machines, and a restaurant on the right with tables.
   - The auditorium behind it: 36 rows of seats rising in tiers, visitors in them, and a giant screen
     45 m tall and 80 m wide, more than five times the height of your house.
   - The screen plays whatever is loaded in your MP4 player. With nothing playing it shows the AIM Vancouver
     "Now showing" reel, and with a song it shows the song's name.
   - Buy a ticket at a booth, then "Take your seat" at the auditorium doors. Move to get up.
   Built to stay light on phones: the inside is only built when you come near, everything on the island is
   hidden when you are far away, the screen is drawn small and updated a few times a second (it still
   fills the wall), there are no extra lights, and only a few of the parked cars are real cars. */
try {
  const root = new T.Group(); root.name = 'theatre-island'; scene.add(root);
  const LOT = { x0: -150, x1: 150, z0: EDGE + 18, z1: EDGE + 172 };
  const IS = { x0: -230, x1: 230, z0: EDGE + 168, z1: EDGE + 455 };
  SOUTH_BOX.push(LOT, IS);
  const M = {
    land: mat(0x667a58, { roughness: 1 }), paving: mat(0xc9c2b4, { roughness: .9 }), asphalt: mat(0x34373e, { roughness: .95 }), line: mat(0xf4f4f0),
    curb: mat(0xa8a39a, { roughness: .9 }), wall: mat(0x23232b, { roughness: .8 }), gold: mat(0xd9b25a, { metalness: .5, roughness: .35 }),
    red: mat(0x8e1b2a, { roughness: .8 }), seat: mat(0xa3172c, { roughness: .7 }), tier: mat(0x2b2230, { roughness: .9 }), dark: mat(0x141418, { roughness: .8 }),
    glass: new T.MeshStandardMaterial({ color: 0x7fb0d0, metalness: .5, roughness: .1, transparent: true, opacity: .38, depthWrite: false }),
    rail: mat(0xc9ced6, { metalness: .6, roughness: .35 }), lamp: new T.MeshBasicMaterial({ color: 0xfff1c8 }), bulb: new T.MeshBasicMaterial({ color: 0xffd58a }),
    carpet: mat(0x5a1522, { roughness: 1 }), counter: mat(0x3a2418, { roughness: .6 }), popcorn: mat(0xf7e08a, { roughness: .9 }), booth: mat(0xb3202e, { roughness: .6 }),
    cab: mat(0x1d2240, { roughness: .5 }), neon: new T.MeshBasicMaterial({ color: 0x3fe0c5 }), neon2: new T.MeshBasicMaterial({ color: 0xff4fa3 }),
    table: mat(0xe9e4da, { roughness: .6 }), chair: mat(0x6b4a30, { roughness: .8 }), kitchen: mat(0x9aa3ad, { metalness: .5, roughness: .4 }),
  };
  const CAST = new Set(['wall', 'booth', 'counter', 'cab']);
  function flush(BOX, parent) {
    const geo = new T.BoxGeometry(1, 1, 1), m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), sc = new T.Vector3();
    for (const [k, list] of Object.entries(BOX)) {
      const im = new T.InstancedMesh(geo, M[k], list.length);
      list.forEach(([x, y, z, w, h, d], n) => im.setMatrixAt(n, m4.compose(v.set(x, y, z), q, sc.set(w, h, d))));
      im.computeBoundingSphere(); im.castShadow = CAST.has(k); im.receiveShadow = true; parent.add(im);
    }
  }
  const mk = BOX => (x0, x1, z0, z1, y0, y1, m, solid) => {
    (BOX[m] || (BOX[m] = [])).push([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)]);
    if (solid) addCollider(Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1), y1);
  };
  const OUT = {}, B = mk(OUT);
  const TH = { x0: -100, x1: 100, z0: EDGE + 280, z1: EDGE + 445, h: 60 };
  const AUD = TH.z0 + 42;

  /* ---------- the land: the connecting lot and the island, with a low sea wall ---------- */
  for (const L of [LOT, IS]) { const g = box(L.x1 - L.x0, 4, L.z1 - L.z0, M.land, (L.x0 + L.x1) / 2, -2.01, (L.z0 + L.z1) / 2, root); g.receiveShadow = true; }
  B(LOT.x0, LOT.x0 + .6, LOT.z0 + 16, IS.z0, 0, 1, 'curb', true); B(LOT.x1 - .6, LOT.x1, LOT.z0 + 16, IS.z0, 0, 1, 'curb', true);
  B(IS.x0, LOT.x0, IS.z0, IS.z0 + .6, 0, 1, 'curb', true); B(LOT.x1, IS.x1, IS.z0, IS.z0 + .6, 0, 1, 'curb', true);
  B(IS.x0, IS.x0 + .6, IS.z0, IS.z1, 0, 1, 'curb', true); B(IS.x1 - .6, IS.x1, IS.z0, IS.z1, 0, 1, 'curb', true); B(IS.x0, IS.x1, IS.z1 - .6, IS.z1, 0, 1, 'curb', true);

  /* ---------- roads ---------- */
  B(-9, 9, LOT.z0, TH.z0 - 30, .01, .04, 'asphalt');                               /* the main drive, beach to the plaza */
  for (let z = LOT.z0; z < TH.z0 - 30; z += 6) B(-.15, .15, z, z + 3, .04, .06, 'line');
  B(IS.x0 + 6, IS.x1 - 6, TH.z0 - 32, TH.z0 - 18, .01, .04, 'asphalt');               /* the ring in front of the theatre */
  for (const x of [IS.x0 + 6, IS.x1 - 20]) B(x, x + 14, TH.z0 - 18, IS.z1 - 6, .01, .04, 'asphalt');
  B(IS.x0 + 6, IS.x1 - 6, IS.z1 - 20, IS.z1 - 6, .01, .04, 'asphalt');
  B(-70, 70, TH.z0 - 18, TH.z0, .01, .07, 'paving');                                 /* the plaza */

  /* ---------- parking: the big connecting lot and four more on the island ---------- */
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
  /* a few real cars nearest the doors (cars cost the most), simple parked cars across the rest */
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
    /* the simple cars are solid too, like the real ones */
    for (const s of rest) addCollider(s.x - 1, s.x + 1, s.z - 2.2, s.z + 2.2, 1.5);
  }

  /* ---------- the theatre shell: dark walls, a glass front with open doors, a marquee ---------- */
  const DOOR = 12;
  B(TH.x0, TH.x0 + 1, TH.z0, TH.z1, 0, TH.h, 'wall', true); B(TH.x1 - 1, TH.x1, TH.z0, TH.z1, 0, TH.h, 'wall', true); B(TH.x0, TH.x1, TH.z1 - 1, TH.z1, 0, TH.h, 'wall', true);
  B(TH.x0, -DOOR, TH.z0, TH.z0 + .5, 0, 16, 'glass', true); B(DOOR, TH.x1, TH.z0, TH.z0 + .5, 0, 16, 'glass', true);
  B(TH.x0, TH.x1, TH.z0, TH.z0 + 1, 16, TH.h, 'wall');
  for (let x = TH.x0; x <= TH.x1; x += 10) B(x - .3, x + .3, TH.z0 - .1, TH.z0 + .6, 0, 16, 'gold');
  B(TH.x0 - 2, TH.x1 + 2, TH.z0 - 2, TH.z1 + 2, TH.h, TH.h + 1.2, 'dark');
  B(-34, 34, TH.z0 - 9, TH.z0, 13, 14.2, 'dark'); for (let x = -33; x <= 33; x += 1.5) B(x - .12, x + .12, TH.z0 - 9.1, TH.z0 - 8.9, 12.8, 13.1, 'bulb');
  sign('SALTLINE GRAND', '#ffd58a', 0, 24, TH.z0 - .2, Math.PI, 56); sign('NOW SHOWING ON THE GIANT SCREEN', '#ffffff', 0, 13.6, TH.z0 - 9.2, Math.PI, 30);
  flush(OUT, root);

  /* ---------- the inside, built the first time you come near ---------- */
  const inside = new T.Group(); root.add(inside);
  const SCR = { w: 80, h: 45, y0: 8, z: TH.z1 - 2 };
  const ROWS = 36, SEATS = 64, rowZ = r => TH.z1 - 38 - r * 2.1, rowY = r => .35 + r * .56;
  const scrCv = document.createElement('canvas'); scrCv.width = 512; scrCv.height = 288;
  const scrTex = new T.CanvasTexture(scrCv); scrTex.generateMipmaps = false; scrTex.minFilter = T.LinearFilter; scrTex.colorSpace = T.SRGBColorSpace;
  const scrM = new T.MeshBasicMaterial({ map: scrTex, toneMapped: false });
  let built = false;
  const folk = [];
  const lobbyZ = TH.z0 + 20;
  function buildInside() {
    if (built) return; built = true;
    const IN = {}, b = mk(IN);
    b(TH.x0 + 1, TH.x1 - 1, TH.z0 + .6, AUD, .01, .06, 'carpet');
    /* four ticket booths */
    for (const x of [-27, -9, 9, 27]) { b(x - 3.5, x + 3.5, lobbyZ - 1, lobbyZ + 1, 0, 1.2, 'counter', true); b(x - 3.5, x + 3.5, lobbyZ + 1, lobbyZ + 4, 0, 3.2, 'booth', true); b(x - 3.5, x + 3.5, lobbyZ - 1.2, lobbyZ + 4, 3.2, 3.6, 'gold'); }
    sign('TICKETS', '#ffffff', 0, 6.5, lobbyZ + 4.2, Math.PI, 14);
    /* three popcorn stands */
    const POP = [[-44, AUD - 8], [0, AUD - 8], [44, AUD - 8]];
    for (const [x, z] of POP) { b(x - 4, x + 4, z - 1, z + 1, 0, 1.15, 'counter', true); for (const k of [-2.6, -.9, .9, 2.6]) b(x + k - .6, x + k + .6, z + .2, z + .8, 1.15, 2.3, 'popcorn'); b(x - 4, x + 4, z - 1.2, z + 1.2, 3.4, 3.8, 'red'); }
    /* the arcade, on the left of the lobby */
    for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) { const x = TH.x0 + 6 + k * 3.2, z = TH.z0 + 8 + r * 7; b(x - .8, x + .8, z - .5, z + .5, 0, 2, 'cab', true); b(x - .7, x + .7, z - .55, z - .5, 1.2, 1.8, k % 2 ? 'neon' : 'neon2'); }
    sign('ARCADE', '#3fe0c5', TH.x0 + 14, 6, TH.z0 + 30, Math.PI, 12);
    /* the restaurant, on the right of the lobby */
    b(TH.x1 - 30, TH.x1 - 2, AUD - 4, AUD - 1.5, 0, 1.2, 'kitchen', true);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) { const x = TH.x1 - 26 + k * 6.2, z = TH.z0 + 8 + r * 8; b(x - 1.1, x + 1.1, z - 1.1, z + 1.1, .72, .8, 'table', true); b(x - .12, x + .12, z - .12, z + .12, 0, .72, 'chair'); for (const s of [-1, 1]) b(x + s * 1.7 - .35, x + s * 1.7 + .35, z - .35, z + .35, 0, .48, 'chair'); }
    sign('THE GRAND KITCHEN', '#ffd58a', TH.x1 - 16, 6, TH.z0 + 30, Math.PI, 16);
    /* the wall between the lobby and the auditorium, doors in the middle */
    b(TH.x0 + 1, -7, AUD - .5, AUD + .5, 0, TH.h, 'wall', true); b(7, TH.x1 - 1, AUD - .5, AUD + .5, 0, TH.h, 'wall', true); b(-7, 7, AUD - .5, AUD + .5, 7, TH.h, 'wall');
    sign('AUDITORIUM 1', '#ffffff', 0, 8, AUD - .6, Math.PI, 12);
    /* the tiers */
    for (let r = 0; r < ROWS; r++) b(-42, 42, rowZ(r) - 1.05, rowZ(r) + 1.05, 0, rowY(r), 'tier');
    addCollider(-42, 42, rowZ(ROWS - 1) - 1.05, rowZ(0) + 1.05, 30);          /* you sit down with the button, not by climbing the seats */
    b(TH.x0 + 1, TH.x1 - 1, rowZ(0) + 1.05, TH.z1 - 1, 0, .05, 'carpet');
    b(-48, 48, TH.z1 - 9, TH.z1 - 1, 0, 2.4, 'dark', true);
    b(-SCR.w / 2 - 2, SCR.w / 2 + 2, SCR.z - .5, SCR.z, SCR.y0 - 1.5, SCR.y0 + SCR.h + 1.5, 'gold');
    for (const s of [-1, 1]) b(s * (SCR.w / 2 + 2), s * (SCR.w / 2 + 9), SCR.z - 2, SCR.z - 1, 2.4, SCR.y0 + SCR.h + 2, 'red');
    for (let z = AUD + 8; z < TH.z1 - 10; z += 18) for (const x of [TH.x0 + 1.3, TH.x1 - 1.6]) b(x, x + .3, z - .5, z + .5, 10, 11, 'bulb');
    flush(IN, inside);
    /* seats and the people in them */
    const n = ROWS * SEATS, seat = new T.InstancedMesh(new T.BoxGeometry(.78, .5, .7), M.seat, n), back = new T.InstancedMesh(new T.BoxGeometry(.78, .8, .14), M.seat, n);
    const vis = [], m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), one = new T.Vector3(1, 1, 1);
    let i = 0;
    for (let r = 0; r < ROWS; r++) for (let k = 0; k < SEATS; k++) {
      const x = -37 + k * 1.12 + (k >= SEATS / 2 ? 2 : 0), y = rowY(r), z = rowZ(r);
      seat.setMatrixAt(i, m4.compose(v.set(x, y + .25, z), q, one)); back.setMatrixAt(i, m4.compose(v.set(x, y + .75, z - .38), q, one)); i++;
      if (Math.random() < .4) vis.push([x, y, z]);
    }
    for (const im of [seat, back]) { im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); inside.add(im); }
    const nv = vis.length, torso = new T.InstancedMesh(new T.BoxGeometry(.5, .62, .3), mat(0xffffff, { roughness: .7 }), nv), head = new T.InstancedMesh(new T.BoxGeometry(.3, .32, .3), mat(0xffffff, { roughness: .8 }), nv);
    const col = new T.Color(), SH = [0xc8262e, 0x234a8f, 0x2f8f6a, 0xf2a02a, 0xe9e4da, 0x1b1d22, 0x6b3fa0, 0x3fe0c5], SK = [0xf1c9a5, 0xc98d68, 0x8d5a3b, 0x5a3825];
    vis.forEach(([x, y, z], j) => { torso.setMatrixAt(j, m4.compose(v.set(x, y + .85, z - .12), q, one)); head.setMatrixAt(j, m4.compose(v.set(x, y + 1.38, z - .1), q, one)); torso.setColorAt(j, col.setHex(SH[j % SH.length])); head.setColorAt(j, col.setHex(SK[(j * 7) % SK.length])); });
    for (const im of [torso, head]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); inside.add(im); }
    /* the giant screen */
    const screen = new T.Mesh(new T.PlaneGeometry(SCR.w, SCR.h), scrM); screen.position.set(0, SCR.y0 + SCR.h / 2, SCR.z - .55); screen.rotation.y = Math.PI; inside.add(screen);
    /* a few people walking in the lobby */
    try { for (let k = 0; k < 8; k++) { const m = person([0xc8262e, 0x234a8f, 0x2f8f6a, 0xf2a02a, 0x6b3fa0][k % 5], 0x2a2d33, 0x1b1d22); const a = k * 2.4; m.position.set(Math.cos(a) * (12 + k * 2), 0, TH.z0 + 10 + Math.sin(a) * 3); inside.add(m); folk.push({ m, a, r: 12 + k * 2 }); } } catch (e) {}
    reel(0);
  }

  /* ---------- the screen picture: your video, your song, or the AIM Vancouver reel ---------- */
  let t = 0, mode = 'reel', drawT = 0;
  const vidEl = () => document.querySelector('#mediaHold video');
  function reel(time) {
    const g = scrCv.getContext('2d'), W = scrCv.width, H = scrCv.height;
    g.fillStyle = `hsl(${(time * 20) % 360},55%,14%)`; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(255,255,255,.06)'; const x = (i * 97 + time * 50 * (1 + i % 3)) % W; g.fillRect(x, 0, 2, H); }
    const logo = window.__aimLogoTex && window.__aimLogoTex.image;
    if (logo && logo.width) { const w = W * .55, h = w * (logo.height / logo.width); g.drawImage(logo, (W - w) / 2, H * .42 - h / 2, w, h); }
    g.fillStyle = '#ffd58a'; g.font = '800 26px sans-serif'; g.textAlign = 'center'; g.fillText(mode === 'song' ? 'NOW PLAYING' : 'NOW SHOWING', W / 2, H * .82);
    if (mode === 'song') { const bar = document.querySelector('#mediaTV .mtvName'); g.fillStyle = '#fff'; g.font = '700 18px sans-serif'; g.fillText(bar ? bar.textContent.slice(0, 40) : '', W / 2, H * .92); }
    scrTex.needsUpdate = true;
  }
  /* the video is copied into the small picture about 12 times a second, instead of sending every full-size frame */
  function frameOf(v) {
    const g = scrCv.getContext('2d');
    try { g.drawImage(v, 0, 0, scrCv.width, scrCv.height); scrTex.needsUpdate = true; } catch (e) {}
  }
  const centre = { x: 0, z: (TH.z0 + TH.z1) / 2 };
  const step = FXM.guard('theatre', dt => {
    const dP = Math.hypot(P.x - centre.x, P.z - centre.z), dC = Math.hypot(camera.position.x - centre.x, camera.position.z - centre.z), d = Math.min(dP, dC);
    const show = d < 620 || inSouth(P.x, P.z);
    if (root.visible !== show) root.visible = show;
    if (!show || state !== 'play') return;
    if (d < 240 && !built) buildInside();
    const near = built && d < 200;
    if (inside.visible !== near) inside.visible = near;
    if (!near) return;
    t += dt; drawT -= dt;
    const v = vidEl(), on = !!(window.__mediaTVOn && v && !v.paused);
    mode = on && v.videoWidth ? 'video' : on ? 'song' : 'reel';
    if (drawT <= 0) {
      if (mode === 'video') { drawT = 1 / 12; frameOf(v); } else { drawT = .25; reel(t); }
    }
    for (const f of folk) { f.a += dt * .12; f.m.position.x = Math.cos(f.a) * f.r; f.m.rotation.y = f.a + Math.PI / 2; }
  });

  /* ---------- tickets, seats, popcorn, the arcade and the restaurant ---------- */
  let ticket = false;
  const seated = { on: false, x: 0, y: 0, z: 0 };
  function sitDown() {
    if (!built) buildInside();
    seated.on = true; seated.x = .8; seated.y = rowY(14); seated.z = rowZ(14);
    P.x = seated.x; P.z = seated.z; P.y = seated.y; P.vy = 0; ticket = false;
    banner('Saltline Grand', 'Enjoy the show · move to get up', '#ffd58a', 2.4);
  }
  for (const x of [-27, -9, 9, 27]) activity(x, lobbyZ - 2.6, 'Buy a movie ticket · Saltline Grand', 14, () => { ticket = true; banner('Ticket bought', 'Auditorium 1 is straight ahead', '#ffd58a', 2); }, 2.4);
  activity(0, AUD - 3, 'Take your seat · Saltline Grand', 0, () => { if (!ticket) return banner('', 'Buy a ticket at the booths first', '#ffb347', 1.8); sitDown(); }, 3);
  for (const x of [-44, 0, 44]) activity(x, AUD - 10.5, 'Popcorn and a drink · Saltline Grand', 9, () => { if (typeof save !== 'undefined') save.food = Math.min(100, (save.food || 0) + 35); banner('Popcorn', 'Hunger bar +35', '#ffd58a', 1.8); }, 2.4);
  activity(TH.x0 + 14, TH.z0 + 5, 'Play the arcade · Saltline Grand', 5, () => { const s = 1000 + Math.floor(Math.random() * 9000); if (typeof save !== 'undefined') save.focus = Math.min(100, (save.focus || 0) + 20); banner('Arcade', `High score ${s} · Focus +20`, '#3fe0c5', 2.2); }, 4);
  activity(TH.x1 - 16, TH.z0 + 5, 'Dinner at the Grand Kitchen · Saltline Grand', 24, () => { if (typeof save !== 'undefined') save.food = Math.min(100, (save.food || 0) + 70); banner('The Grand Kitchen', 'Steak frites · Hunger bar +70', '#ffd58a', 2.2); }, 4);
  const _upTH = updatePlayer;
  updatePlayer = dt => {
    if (seated.on) {
      try {
        const moving = (typeof keys !== 'undefined' && (keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.Space)) || (typeof stick !== 'undefined' && Math.hypot(stick.x, stick.y) > .3);
        if (moving || P.car || state !== 'play') { seated.on = false; P.x = 0; P.z = AUD - 4; P.y = 0; return _upTH(dt); }
        P.x = seated.x; P.z = seated.z; P.y = seated.y; P.vy = 0;
        if (P.mesh) { P.mesh.position.set(P.x, P.y + .05, P.z); P.mesh.rotation.set(0, 0, 0); if (P.mesh.legs) P.mesh.legs[0].rotation.x = P.mesh.legs[1].rotation.x = -1.5; }
        return;
      } catch (e) { seated.on = false; }
    }
    _upTH(dt);
  };
  const _ucTH = updateCamera;
  updateCamera = dt => {
    _ucTH(dt);
    if (!seated.on) return;
    camera.position.set(seated.x, seated.y + 2.6, seated.z - 2.6);
    camera.lookAt(0, SCR.y0 + SCR.h * .45, SCR.z);
  };
  const _tickTH = tick;
  tick = dt => { _tickTH(dt); step(Math.min(.05, Math.max(.001, dt || .016))); };
  try { TRAVEL.push({ id: 'theatre', name: 'Saltline Grand', sub: 'Theatre island · the giant screen', art: 'b_diner', x: 0, z: TH.z0 - 24, yaw: 0 }); } catch (e) {}
  try { if (typeof PLACES !== 'undefined') PLACES.theatre = { x: 0, z: TH.z0 - 10, name: 'Saltline Grand', c: '#ffd58a', icon: '★' }; } catch (e) {}
  window.__theatre = { get mode() { return mode; }, get seated() { return seated.on; }, get built() { return built; }, get ticket() { return ticket; }, cars: real, spaces: spaces.length, screen: [SCR.w, SCR.h], seats: ROWS * SEATS, TH, sit: sitDown };
} catch (e) { console.error('theatre-island: this feature failed to start and is off', e); }
