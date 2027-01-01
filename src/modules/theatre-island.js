/* ================= the Saltline Grand: a theatre island in the southern sea =================
   Out past the beach, a road bridge runs to an island of its own with the Saltline Grand theatre on it.
   - Two huge parking lots with painted spaces, full of parked cars, a ring road and a plaza.
   - The theatre: a glass lobby you walk into, with ticket desks, a popcorn and drinks counter and
     posters, then the auditorium behind it: rows of seats rising up in tiers, visitors in the seats,
     and a giant screen, 36 m tall (more than four times the height of your house) and 64 m wide.
   - The screen plays whatever is loaded in your MP4 player (the video you picked for the TV). With
     nothing playing it shows the AIM Vancouver "Now showing" reel. A song shows its name.
   - "Take your seat" in the lobby sits you in the middle of the auditorium facing the screen; move
     the stick or a key to get up again. */
try {
  const root = new T.Group(); root.name = 'theatre-island'; scene.add(root);
  const IS = { x0: -230, x1: 230, z0: EDGE + 150, z1: EDGE + 420 };
  const BR = { x0: -9, x1: 9, z0: EDGE + 20, z1: IS.z0 + 2 };
  SOUTH_BOX.push(IS, BR);
  const M = {
    land: mat(0x667a58, { roughness: 1 }), paving: mat(0xc9c2b4, { roughness: .9 }), asphalt: mat(0x34373e, { roughness: .95 }), line: mat(0xf4f4f0),
    curb: mat(0xa8a39a, { roughness: .9 }), wall: mat(0x23232b, { roughness: .8 }), wall2: mat(0xe9e4da, { roughness: .6 }), gold: mat(0xd9b25a, { metalness: .6, roughness: .3 }),
    red: mat(0x8e1b2a, { roughness: .8 }), seat: mat(0xa3172c, { roughness: .7 }), tier: mat(0x2b2230, { roughness: .9 }), dark: mat(0x141418, { roughness: .8 }),
    glass: new T.MeshStandardMaterial({ color: 0x7fb0d0, metalness: .6, roughness: .08, transparent: true, opacity: .4, side: T.DoubleSide, depthWrite: false }),
    rail: mat(0xc9ced6, { metalness: .8, roughness: .3 }), lamp: new T.MeshBasicMaterial({ color: 0xfff1c8 }), bulb: new T.MeshBasicMaterial({ color: 0xffd58a }),
    carpet: mat(0x5a1522, { roughness: 1 }), counter: mat(0x3a2418, { roughness: .6 }), popcorn: mat(0xf7e08a, { roughness: .9 }),
  };
  const BOX = {};
  const B = (x0, x1, z0, z1, y0, y1, m, solid) => {
    (BOX[m] || (BOX[m] = [])).push([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)]);
    if (solid) addCollider(Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1), y1);
  };
  /* ---------- the island, its sea wall, the bridge ---------- */
  const land = box(IS.x1 - IS.x0, 4, IS.z1 - IS.z0, M.land, 0, -2, (IS.z0 + IS.z1) / 2, root); land.receiveShadow = true;
  B(IS.x0, IS.x1, IS.z1 - .6, IS.z1, 0, 1.1, 'curb', true); B(IS.x0, IS.x0 + .6, IS.z0, IS.z1, 0, 1.1, 'curb', true); B(IS.x1 - .6, IS.x1, IS.z0, IS.z1, 0, 1.1, 'curb', true);
  B(IS.x0, BR.x0, IS.z0, IS.z0 + .6, 0, 1.1, 'curb', true); B(BR.x1, IS.x1, IS.z0, IS.z0 + .6, 0, 1.1, 'curb', true);
  B(BR.x0, BR.x1, BR.z0, BR.z1, -.6, 0, 'asphalt'); for (const x of [BR.x0, BR.x1 - .4]) B(x, x + .4, BR.z0 + 14, BR.z1, 0, 1.1, 'rail', true);
  for (let z = BR.z0 + 20; z < BR.z1; z += 18) { B(-7, 7, z - 1, z + 1, -6, -.6, 'curb'); }
  for (let z = BR.z0; z < BR.z1; z += 6) B(-.15, .15, z, z + 3, .01, .03, 'line');
  /* ---------- roads: the approach, a ring round the theatre, and the lot aisles ---------- */
  const TH = { x0: -80, x1: 80, z0: EDGE + 270, z1: EDGE + 405, h: 48 };
  B(-9, 9, IS.z0, TH.z0 - 30, .005, .03, 'asphalt');
  B(IS.x0 + 6, IS.x1 - 6, TH.z0 - 32, TH.z0 - 18, .005, .03, 'asphalt');
  for (const x of [IS.x0 + 6, IS.x1 - 20]) B(x, x + 14, TH.z0 - 18, IS.z1 - 6, .005, .03, 'asphalt');
  B(IS.x0 + 6, IS.x1 - 6, IS.z1 - 20, IS.z1 - 6, .005, .03, 'asphalt');
  for (let x = IS.x0 + 10; x < IS.x1 - 10; x += 6) B(x, x + 3, TH.z0 - 25.2, TH.z0 - 24.8, .03, .05, 'line');
  /* the plaza in front of the doors */
  B(-60, 60, TH.z0 - 18, TH.z0, .01, .06, 'paving');
  /* ---------- two huge parking lots with painted spaces ---------- */
  const lots = [{ x0: IS.x0 + 24, x1: -100, z0: IS.z0 + 12, z1: TH.z0 - 36 }, { x0: 100, x1: IS.x1 - 24, z0: IS.z0 + 12, z1: TH.z0 - 36 },
    { x0: IS.x0 + 24, x1: -100, z0: TH.z0 - 14, z1: IS.z1 - 24 }, { x0: 100, x1: IS.x1 - 24, z0: TH.z0 - 14, z1: IS.z1 - 24 }];
  const spaces = [];
  for (const L of lots) {
    B(L.x0, L.x1, L.z0, L.z1, .005, .035, 'asphalt');
    for (let z = L.z0 + 3; z + 5.5 < L.z1; z += 14) {
      for (const side of [0, 8.4]) {
        const zz = z + side;
        for (let x = L.x0 + 1; x + 2.7 < L.x1; x += 2.8) { B(x, x + .12, zz, zz + 5.4, .035, .05, 'line'); spaces.push({ x: x + 1.4, z: zz + 2.7, yaw: side ? Math.PI : 0 }); }
      }
    }
  }
  /* parked cars: real cars near the theatre doors, simple parked ones across the rest */
  const sp = spaces.slice().sort((a, b) => Math.hypot(a.x, a.z - TH.z0) - Math.hypot(b.x, b.z - TH.z0));
  const KINDS = ['sedan', 'hatch', 'coupe', 'suv', 'wagon', 'sport', 'taxi'].filter(t => typeof TYPES !== 'undefined' && TYPES[t]);
  let real = 0;
  for (const s of sp) {
    if (!KINDS.length || real >= 22 || Math.random() < .25) continue;
    try { const c = makeCar(KINDS[real % KINDS.length], s.x, s.z, s.yaw); c.keep = true; c.driver = null; c.ai = null; c.vx = c.vz = 0; real++; s.used = true; } catch (e) { KINDS.splice(real % KINDS.length, 1); if (!KINDS.length) break; }
  }
  { const rest = sp.filter(s => !s.used && Math.random() < .72), n = rest.length;
    const body = new T.InstancedMesh(new T.BoxGeometry(1.9, .8, 4.3), mat(0xffffff, { roughness: .35, metalness: .3 }), n), cab = new T.InstancedMesh(new T.BoxGeometry(1.7, .6, 2.2), mat(0x1c2430, { roughness: .15, metalness: .6 }), n);
    const m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), one = new T.Vector3(1, 1, 1), col = new T.Color(), up = new T.Vector3(0, 1, 0);
    const PAL = [0xc8262e, 0x234a8f, 0xf4f6f8, 0x1b1d22, 0x9aa3ad, 0x2f8f6a, 0xf2a02a, 0x6b3fa0];
    rest.forEach((s, i) => { q.setFromAxisAngle(up, s.yaw); body.setMatrixAt(i, m4.compose(v.set(s.x, .75, s.z), q, one)); cab.setMatrixAt(i, m4.compose(v.set(s.x, 1.45, s.z - .2), q, one)); body.setColorAt(i, col.setHex(PAL[i % PAL.length])); });
    for (const im of [body, cab]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.castShadow = true; root.add(im); } }
  /* lot lamps */
  for (const L of lots) for (let x = L.x0 + 10; x < L.x1; x += 30) { const z = (L.z0 + L.z1) / 2; B(x - .15, x + .15, z - .15, z + .15, 0, 8, 'rail'); B(x - .6, x + .6, z - .3, z + .3, 8, 8.3, 'lamp'); }

  /* ---------- the theatre ---------- */
  const DOOR = 10, AUD = TH.z0 + 32;                               /* lobby from the front to AUD, then the auditorium */
  /* outer walls, the front is glass with the doors open in the middle */
  B(TH.x0, TH.x0 + 1, TH.z0, TH.z1, 0, TH.h, 'wall', true); B(TH.x1 - 1, TH.x1, TH.z0, TH.z1, 0, TH.h, 'wall', true); B(TH.x0, TH.x1, TH.z1 - 1, TH.z1, 0, TH.h, 'wall', true);
  B(TH.x0, -DOOR, TH.z0, TH.z0 + .5, 0, 14, 'glass'); B(DOOR, TH.x1, TH.z0, TH.z0 + .5, 0, 14, 'glass');
  addCollider(TH.x0, -DOOR, TH.z0, TH.z0 + .6, TH.h); addCollider(DOOR, TH.x1, TH.z0, TH.z0 + .6, TH.h);
  B(TH.x0, TH.x1, TH.z0, TH.z0 + 1, 14, TH.h, 'wall');
  for (let x = TH.x0; x <= TH.x1; x += 8) B(x - .25, x + .25, TH.z0 - .1, TH.z0 + .6, 0, 14, 'gold');
  B(TH.x0 - 2, TH.x1 + 2, TH.z0 - 2, TH.z1 + 2, TH.h, TH.h + 1.2, 'dark');
  /* a marquee over the doors */
  B(-30, 30, TH.z0 - 8, TH.z0, 11, 12.2, 'dark'); for (let x = -29; x <= 29; x += 1.5) B(x - .12, x + .12, TH.z0 - 8.1, TH.z0 - 7.9, 10.8, 11.1, 'bulb');
  sign('SALTLINE GRAND', '#ffd58a', 0, 18, TH.z0 - .2, Math.PI, 40); sign('NOW SHOWING ON THE GIANT SCREEN', '#ffffff', 0, 11.6, TH.z0 - 8.2, Math.PI, 26);
  /* the lobby: carpet, ticket desks, a popcorn counter, posters */
  B(TH.x0 + 1, TH.x1 - 1, TH.z0 + .6, AUD, .01, .05, 'carpet');
  B(-50, -20, TH.z0 + 14, TH.z0 + 16, 0, 1.15, 'counter', true); B(20, 50, TH.z0 + 14, TH.z0 + 16, 0, 1.15, 'counter', true);
  for (const x of [25, 30, 35, 40, 45]) { B(x - 1, x + 1, TH.z0 + 15.5, TH.z0 + 16, 1.15, 2.2, 'popcorn'); }
  sign('TICKETS', '#ffffff', -35, 5, TH.z0 + 17, Math.PI, 10); sign('POPCORN · DRINKS', '#ffd58a', 35, 5, TH.z0 + 17, Math.PI, 14);
  /* the wall between the lobby and the auditorium, with the doors in the middle */
  B(TH.x0 + 1, -6, AUD - .5, AUD + .5, 0, TH.h, 'wall', true); B(6, TH.x1 - 1, AUD - .5, AUD + .5, 0, TH.h, 'wall', true); B(-6, 6, AUD - .5, AUD + .5, 6, TH.h, 'wall');
  sign('AUDITORIUM 1', '#ffffff', 0, 7, AUD - .6, Math.PI, 10);
  /* the auditorium: tiers of seats rising from the screen up to the back */
  const SCR = { w: 64, h: 36, y0: 7, z: TH.z1 - 2 };
  const ROWS = 28, SEATS = 56, rowZ = r => TH.z1 - 34 - r * 2.1, rowY = r => .35 + r * .58;
  for (let r = 0; r < ROWS; r++) B(-34, 34, rowZ(r) - 1.05, rowZ(r) + 1.05, 0, rowY(r), 'tier');
  addCollider(-34, 34, rowZ(ROWS - 1) - 1.05, rowZ(0) + 1.05, 30);          /* you sit down with the button, not by climbing the seats */
  B(TH.x0 + 1, TH.x1 - 1, rowZ(0) + 1.05, TH.z1 - 1, 0, .05, 'carpet');
  { const n = ROWS * SEATS, seat = new T.InstancedMesh(new T.BoxGeometry(.78, .5, .7), M.seat, n), back = new T.InstancedMesh(new T.BoxGeometry(.78, .8, .14), M.seat, n);
    const vis = [], m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), one = new T.Vector3(1, 1, 1);
    let i = 0;
    for (let r = 0; r < ROWS; r++) for (let k = 0; k < SEATS; k++) {
      const x = -30.5 + k * 1.1 + (k >= SEATS / 2 ? 1.6 : 0), y = rowY(r), z = rowZ(r);
      seat.setMatrixAt(i, m4.compose(v.set(x, y + .25, z), q, one)); back.setMatrixAt(i, m4.compose(v.set(x, y + .75, z - .38), q, one)); i++;
      if (Math.random() < .42) vis.push([x, y, z]);
    }
    for (const im of [seat, back]) { im.instanceMatrix.needsUpdate = true; im.castShadow = false; root.add(im); }
    /* visitors in the seats */
    const nv = vis.length, torso = new T.InstancedMesh(new T.BoxGeometry(.5, .62, .3), mat(0xffffff, { roughness: .7 }), nv), head = new T.InstancedMesh(new T.BoxGeometry(.3, .32, .3), mat(0xffffff, { roughness: .8 }), nv);
    const col = new T.Color(), SH = [0xc8262e, 0x234a8f, 0x2f8f6a, 0xf2a02a, 0xe9e4da, 0x1b1d22, 0x6b3fa0, 0x3fe0c5], SK = [0xf1c9a5, 0xc98d68, 0x8d5a3b, 0x5a3825];
    vis.forEach(([x, y, z], j) => { torso.setMatrixAt(j, m4.compose(v.set(x, y + .85, z - .12), q, one)); head.setMatrixAt(j, m4.compose(v.set(x, y + 1.38, z - .1), q, one)); torso.setColorAt(j, col.setHex(SH[j % SH.length])); head.setColorAt(j, col.setHex(SK[(j * 7) % SK.length])); });
    for (const im of [torso, head]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; root.add(im); }
  }
  /* the stage and the giant screen, with a gold frame and curtains */
  B(-40, 40, TH.z1 - 8, TH.z1 - 1, 0, 2.4, 'dark', true);
  B(-SCR.w / 2 - 2, SCR.w / 2 + 2, SCR.z - .5, SCR.z, SCR.y0 - 1.5, SCR.y0 + SCR.h + 1.5, 'gold');
  for (const s of [-1, 1]) B(s * (SCR.w / 2 + 2), s * (SCR.w / 2 + 8), SCR.z - 2, SCR.z - 1, 2.4, SCR.y0 + SCR.h + 2, 'red');
  const scrCv = document.createElement('canvas'); scrCv.width = 1024; scrCv.height = 576;
  const scrTex = new T.CanvasTexture(scrCv), scrM = new T.MeshBasicMaterial({ map: scrTex, toneMapped: false });
  const screen = new T.Mesh(new T.PlaneGeometry(SCR.w, SCR.h), scrM); screen.position.set(0, SCR.y0 + SCR.h / 2, SCR.z - .55); screen.rotation.y = Math.PI; root.add(screen);
  const glow = new T.PointLight(0x9ecbff, 2.2, 160, 1.4); glow.position.set(0, SCR.y0 + SCR.h / 2, SCR.z - 30); root.add(glow);
  /* dim house lights along the walls */
  for (let z = AUD + 8; z < TH.z1 - 10; z += 16) for (const x of [TH.x0 + 1.3, TH.x1 - 1.6]) B(x, x + .3, z - .5, z + .5, 9, 10, 'bulb');
  /* batch every box into one instanced mesh per material */
  { const geo = new T.BoxGeometry(1, 1, 1), m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), sc = new T.Vector3();
    for (const [k, list] of Object.entries(BOX)) {
      const im = new T.InstancedMesh(geo, M[k], list.length);
      list.forEach(([x, y, z, w, h, d], n) => im.setMatrixAt(n, m4.compose(v.set(x, y, z), q, sc.set(w, h, d))));
      im.castShadow = !['glass', 'line', 'carpet', 'asphalt'].includes(k); im.receiveShadow = true; root.add(im);
    } }
  /* people in the lobby and on the plaza */
  const folk = [];
  try { for (let k = 0; k < 14; k++) { const m = person([0xc8262e, 0x234a8f, 0x2f8f6a, 0xf2a02a, 0x6b3fa0][k % 5], 0x2a2d33, 0x1b1d22); const a = k * 2.4; m.position.set(Math.cos(a) * (14 + k), 0, (k < 7 ? TH.z0 + 6 : TH.z0 - 10) + Math.sin(a) * 3); m.rotation.y = a; root.add(m); folk.push({ m, a, r: 14 + k, z: k < 7 ? TH.z0 + 6 : TH.z0 - 10 }); } } catch (e) {}

  /* ---------- the screen: your video, your song, or the AIM Vancouver reel ---------- */
  let vtex = null, vfor = null, t = 0, mode = '';
  const vidEl = () => document.querySelector('#mediaHold video');
  function reel(time) {
    const g = scrCv.getContext('2d'), W = scrCv.width, H = scrCv.height;
    const grd = g.createLinearGradient(0, 0, W, H); grd.addColorStop(0, `hsl(${(time * 20) % 360},60%,18%)`); grd.addColorStop(1, `hsl(${(time * 20 + 120) % 360},60%,10%)`);
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${.04 + (i % 5) * .01})`; const x = (i * 97 + time * 60 * (1 + i % 3)) % W; g.fillRect(x, 0, 3, H); }
    const logo = window.__aimLogoTex && window.__aimLogoTex.image;
    if (logo) { const s = 1 + Math.sin(time * 1.5) * .04, w = W * .55 * s, h = w * (logo.height / logo.width); g.drawImage(logo, (W - w) / 2, H * .42 - h / 2, w, h); }
    g.fillStyle = '#ffd58a'; g.font = '800 46px sans-serif'; g.textAlign = 'center'; g.fillText(mode === 'song' ? 'NOW PLAYING' : 'NOW SHOWING', W / 2, H * .82);
    if (mode === 'song' && window.__mediaTV) { g.fillStyle = '#fff'; g.font = '700 34px sans-serif'; const bar = document.querySelector('#mediaTV .mtvName'); g.fillText(bar ? bar.textContent : '', W / 2, H * .9); }
    scrTex.needsUpdate = true;
  }
  const step = FXM.guard('theatre', dt => {
    if (state !== 'play') return;
    const near = Math.hypot(P.x, P.z - (TH.z0 + TH.z1) / 2) < 260;
    if (!near) return;
    t += dt;
    const v = vidEl(), playing = !!(window.__mediaTVOn && v && v.videoWidth && !v.paused);
    const song = !!(window.__mediaTVOn && v && !v.videoWidth && !v.paused);
    if (playing) {
      if (!vtex || vfor !== v) { vtex = new T.VideoTexture(v); vfor = v; }
      if (scrM.map !== vtex) { scrM.map = vtex; scrM.needsUpdate = true; }
      mode = 'video';
    } else {
      if (scrM.map !== scrTex) { scrM.map = scrTex; scrM.needsUpdate = true; }
      mode = song ? 'song' : 'reel';
      if ((t % .1) < dt) reel(t);
    }
    glow.intensity = 2 + Math.sin(t * 3) * .3;
    for (const f of folk) { f.a += dt * .12; f.m.position.x = Math.cos(f.a) * f.r; f.m.position.z = f.z + Math.sin(f.a) * 3; f.m.rotation.y = f.a + Math.PI / 2; }
  });
  /* ---------- taking a seat ---------- */
  const seated = { on: false, x: 0, y: 0, z: 0 };
  const SEAT_ROW = 12;
  function sitDown() {
    seated.on = true; seated.x = .8; seated.y = rowY(SEAT_ROW); seated.z = rowZ(SEAT_ROW);
    P.x = seated.x; P.z = seated.z; P.y = seated.y; P.vy = 0;
    banner('Saltline Grand', 'Enjoy the show · move to get up', '#ffd58a', 2.4);
  }
  activity(0, AUD - 3, 'Take your seat · Saltline Grand', 14, sitDown, 3);
  activity(35, TH.z0 + 12, 'Popcorn and a drink · Saltline Grand', 9, () => { if (typeof save !== 'undefined') save.food = Math.min(100, (save.food || 0) + 35); banner('Popcorn', 'Meal bar +35', '#ffd58a', 1.8); }, 3);
  const _upTH = updatePlayer;
  updatePlayer = dt => {
    if (seated.on) {
      const moving = (typeof keys !== 'undefined' && (keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.Space)) || (typeof stick !== 'undefined' && Math.hypot(stick.x, stick.y) > .3);
      if (moving || P.car || state !== 'play') { seated.on = false; P.x = 0; P.z = AUD - 4; P.y = 0; return _upTH(dt); }
      P.x = seated.x; P.z = seated.z; P.y = seated.y; P.vy = 0;
      if (P.mesh) { P.mesh.position.set(P.x, P.y + .05, P.z); P.mesh.rotation.set(0, 0, 0); P.mesh.legs[0].rotation.x = P.mesh.legs[1].rotation.x = -1.5; P.mesh.arms[0].rotation.x = P.mesh.arms[1].rotation.x = -.4; }
      return;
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
  /* on the map and in the travel list */
  try { TRAVEL.push({ id: 'theatre', name: 'Saltline Grand', sub: 'Theatre island · the giant screen', art: 'b_diner', x: 0, z: TH.z0 - 24, yaw: 0 }); } catch (e) {}
  try { if (typeof PLACES !== 'undefined') PLACES.theatre = { x: 0, z: TH.z0 - 10, name: 'Saltline Grand', c: '#ffd58a', icon: 'T' }; } catch (e) {}
  window.__theatre = { get mode() { return mode; }, get seated() { return seated.on; }, get cars() { return real; }, spaces: spaces.length, screen: [SCR.w, SCR.h], box: IS, TH, sit: sitDown };
} catch (e) { console.error('theatre-island: this feature failed to start and is off', e); }
