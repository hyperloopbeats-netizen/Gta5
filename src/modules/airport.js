/* ---------- Saltline International Airport ----------
   A new island off the north shore, reached by a causeway road from the
   east district (and listed under Travel on the phone). It has:
     - a 400 m runway with markings, edge and approach lights that come on
       at night, a taxiway and a concrete apron,
     - a glass terminal with three jet bridges and the airport sign,
     - a control tower, two hangars, a fuel truck, baggage carts, a windsock
       and a car park,
     - three airliners parked at the gates, and one that takes off and
       lands on a loop,
     - a ticket desk at the terminal doors: pick a flight and pay for it,
       then ride the plane as it takes off and flies you over the city to
       where you are going.
   Flights and prices:
     Scenic flight over Port Calder (back here)  $150
     Home                                        $80
     Saltline Stadium                            $90
     Calder Galleria (mall)                      $70
     The Calder Grand (hotel)                    $75
     Beach                                       $60 */
try {
  const X0 = 380, X1 = 860, Z0 = -610, Z1 = -350;
  AIRPORT_BOX.push({ x0: X0, x1: X1, z0: Z0, z1: Z1 }, { x0: 590, x1: 608, z0: -354, z1: -296 });
  const root = new T.Group(); root.name = 'airport'; scene.add(root);
  const M = {
    concrete: mat(0xb9b4aa, { roughness: .95 }), tarmac: mat(0x3a3d44, { roughness: .95 }), line: mat(0xf4f4f0), yellow: mat(0xf2c232),
    glass: new T.MeshStandardMaterial({ color: 0x5f8fb0, metalness: .6, roughness: .12, transparent: true, opacity: .75 }), frame: mat(0xd8dde3, { metalness: .5, roughness: .4 }),
    white: mat(0xf4f6f8, { roughness: .45 }), dark: mat(0x2a2d33, { metalness: .4, roughness: .5 }), roof: mat(0x8d939b, { metalness: .4, roughness: .5 }),
    red: mat(0xc8262e), blue: mat(0x234a8f), orange: mat(0xff7a1a), grass: mat(0x5d7a4a, { roughness: 1 }),
    lampG: new T.MeshStandardMaterial({ color: 0x40ff80, emissive: 0x40ff80, emissiveIntensity: 0 }), lampW: new T.MeshStandardMaterial({ color: 0xfff1c8, emissive: 0xffe9b0, emissiveIntensity: 0 }),
    lampR: new T.MeshStandardMaterial({ color: 0xff3030, emissive: 0xff3030, emissiveIntensity: 0 }),
  };
  const BOX = {};
  const B = (x0, x1, z0, z1, y0, y1, m, solid) => {
    (BOX[m] || (BOX[m] = [])).push([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)]);
    if (solid) addCollider(Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1), y1);
  };

  /* ---------- ground, causeway and roads ---------- */
  const land = box(X1 - X0, 1.4, Z1 - Z0, mat(0x667a58, { roughness: 1 }), (X0 + X1) / 2, -.72, (Z0 + Z1) / 2, root); land.receiveShadow = true;
  if (typeof road10 === 'function') { road10(592, -352, 606, -300); road10(430, -378, 780, -366); road10(592, -366, 606, -352); }
  else flat(14, 52, M.tarmac, 599, .02, -326);
  flat(300, 66, M.concrete, 620, .02, -457);                                 /* apron */
  flat(400, 30, M.tarmac, 620, .025, -545);                                  /* runway */
  flat(380, 10, M.tarmac, 620, .024, -500);                                  /* taxiway */
  for (const x of [440, 800]) flat(10, 36, M.tarmac, x, .023, -518);
  flat(60, 40, M.tarmac, 460, .022, -390);                                   /* car park */
  for (let k = 0; k < 12; k++) flat(.15, 5, M.line, 433 + k * 5, .03, -382), flat(.15, 5, M.line, 433 + k * 5, .03, -398);
  /* runway markings */
  for (let x = 430; x < 810; x += 18) flat(9, .5, M.line, x + 4.5, .032, -545);
  for (const e of [-1, 1]) { flat(400, .4, M.line, 620, .031, -545 + e * 14.3); for (let k = 0; k < 8; k++) flat(12, 1, M.line, 620 + e * 188, .033, -545 + (k - 3.5) * 3.2); }
  flat(380, .3, M.yellow, 620, .031, -500);
  for (const x of [540, 610, 680]) flat(.3, 38, M.yellow, x, .032, -458);

  /* ---------- terminal and jet bridges ---------- */
  const TX0 = 500, TX1 = 720, TZ0 = -420, TZ1 = -385, TH = 14;
  B(TX0, TX1, TZ0, TZ1, 0, 4, 'white', true); B(TX0 + 1, TX1 - 1, TZ0 + 1, TZ1 - 1, 4, TH - 1, 'glass'); addCollider(TX0, TX1, TZ0, TZ1, TH);
  for (let x = TX0; x <= TX1; x += 10) B(x - .3, x + .3, TZ0, TZ1, 4, TH - 1, 'frame');
  for (const y of [7.5, 10.5]) B(TX0, TX1, TZ0 - .2, TZ1 + .2, y - .15, y + .15, 'frame');
  B(TX0 - 3, TX1 + 3, TZ0 - 3, TZ1 + 3, TH - 1, TH, 'roof'); B(TX0 + 10, TX1 - 10, TZ1, TZ1 + 9, 4.6, 5, 'roof');
  for (let x = TX0 + 12; x < TX1 - 10; x += 20) B(x - .2, x + .2, TZ1 + 8.4, TZ1 + 8.8, 0, 4.6, 'frame');
  sign('SALTLINE INTERNATIONAL', '#ffffff', 610, 11.2, TZ1 + 1.4, 0, 48);
  sign('DEPARTURES', '#ffd58a', 610, 5.6, TZ1 + 9.2, 0, 14);
  for (const x of [540, 610, 680]) {
    B(x - 1.6, x + 1.6, TZ0 - 22, TZ0, 4, 7, 'frame'); B(x - 1.8, x + 1.8, TZ0 - 22, TZ0, 7, 7.3, 'roof');
    for (const z of [TZ0 - 20, TZ0 - 10]) B(x - .3, x + .3, z - .3, z + .3, 0, 4, 'dark', true);
  }
  /* ---------- tower, hangars and the rest ---------- */
  { const s = new T.Mesh(new T.CylinderGeometry(2.6, 3.2, 30, 16), M.white); s.position.set(760, 15, -400); root.add(s); addCollider(756.8, 763.2, -403.2, -396.8, 30);
    const cab = new T.Mesh(new T.CylinderGeometry(5.5, 4.4, 5, 10), M.glass); cab.position.set(760, 32.5, -400); root.add(cab);
    const top = new T.Mesh(new T.CylinderGeometry(6, 6, .8, 10), M.roof); top.position.set(760, 35.4, -400); root.add(top);
    B(759.8, 760.2, -400.2, -399.8, 35.8, 40, 'dark'); B(759.6, 760.4, -400.4, -399.6, 40, 40.6, 'lampR'); }
  for (const x of [790, 828]) { B(x - 16, x + 16, -485, -445, 0, 12, 'roof', true); B(x - 14, x + 14, -485.2, -484.9, .5, 10, 'dark'); sign('HANGAR ' + (x > 800 ? 2 : 1), '#ffffff', x, 10.8, -485.5, Math.PI, 8); }
  B(720, 732, -440, -436, 0, 2.6, 'white', true); B(732, 735, -440, -436, 0, 2.2, 'orange');           /* fuel truck */
  for (let k = 0; k < 4; k++) { B(560 + k * 4, 563 + k * 4, -432, -430.4, .4, 1.5, 'blue'); B(560 + k * 4, 563 + k * 4, -432, -430.4, 0, .4, 'dark'); }
  B(835, 835.2, -520, -519.8, 0, 6, 'dark'); const sock = new T.Mesh(new T.ConeGeometry(.55, 3, 10, 1, true).rotateZ(Math.PI / 2), M.orange); sock.position.set(836.5, 5.6, -520); root.add(sock);
  /* the airside fence */
  for (let x = X0 + 6; x < X1 - 6; x += 4) B(x - .04, x + .04, -570.04, -569.96, 0, 2.4, 'dark');
  B(X0 + 6, X1 - 6, -570.05, -569.95, 2.35, 2.45, 'dark');
  /* runway, taxiway and approach lights */
  const lights = [];
  for (let x = 425; x <= 815; x += 20) for (const e of [-1, 1]) { B(x - .25, x + .25, -545 + e * 15.2 - .25, -545 + e * 15.2 + .25, 0, .35, 'lampW'); lights.push([x, .4, -545 + e * 15.2, 0xfff1c8]); }
  for (let x = 435; x <= 805; x += 24) for (const e of [-1, 1]) { B(x - .2, x + .2, -500 + e * 5.6 - .2, -500 + e * 5.6 + .2, 0, .3, 'lampG'); lights.push([x, .35, -500 + e * 5.6, 0x40ff80]); }
  for (let k = 1; k <= 6; k++) for (const e of [-1, 0, 1]) { B(420 - k * 8 - .25, 420 - k * 8 + .25, -545 + e * 4 - .25, -545 + e * 4 + .25, 0, .4, 'lampR'); lights.push([420 - k * 8, .45, -545 + e * 4, 0xff3030]); }
  const m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), sc = new T.Vector3(), geoB = new T.BoxGeometry(1, 1, 1);
  for (const [k, list] of Object.entries(BOX)) {
    const im = new T.InstancedMesh(geoB, M[k], list.length);
    list.forEach(([x, y, z, w, h, d], n) => im.setMatrixAt(n, m4.compose(v.set(x, y, z), q.identity(), sc.set(w, h, d))));
    im.castShadow = k !== 'glass'; im.receiveShadow = true; root.add(im);
  }
  const glowG = new T.BufferGeometry(), pos = [], col = [], cc = new T.Color();
  for (const [x, y, z, c] of lights) { pos.push(x, y + .2, z); cc.setHex(c); col.push(cc.r, cc.g, cc.b); }
  glowG.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); glowG.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  const glowM = new T.PointsMaterial({ size: 2.2, map: Sprites.tex('flare', 3), vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending });
  const glow = new T.Points(glowG, glowM); glow.frustumCulled = false; root.add(glow);

  /* ---------- airliners ---------- */
  const livery = [[0xf4f6f8, 0x234a8f], [0xf4f6f8, 0xc8262e], [0xf4f6f8, 0x2f8f6a], [0xf4f6f8, 0xf2a02a]];
  function makePlane(n) {
    const g = new T.Group(), [body, stripe] = livery[n % livery.length], bm = mat(body, { roughness: .35, metalness: .2 }), sm = mat(stripe, { roughness: .4 });
    const fus = new T.Mesh(new T.CylinderGeometry(2, 2, 30, 18).rotateX(Math.PI / 2), bm); fus.position.y = 3.6; g.add(fus);
    const nose = new T.Mesh(new T.SphereGeometry(2, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), bm); nose.position.set(0, 3.6, 15); g.add(nose);
    const tail = new T.Mesh(new T.ConeGeometry(2, 6, 18).rotateX(-Math.PI / 2), bm); tail.position.set(0, 3.9, -18); g.add(tail);
    const add = (w, h, d, x, y, z, m, ry = 0, rz = 0) => { const k = new T.Mesh(geoB, m); k.scale.set(w, h, d); k.position.set(x, y, z); k.rotation.set(0, ry, rz); g.add(k); return k; };
    add(.1, .5, 26, 2.02, 4.1, 0, sm); add(.1, .5, 26, -2.02, 4.1, 0, sm);                                 /* cheat line */
    for (let k = 0; k < 18; k++) for (const s of [-1, 1]) add(.06, .34, .4, s * 2.01, 4.6, -11 + k * 1.3, M.dark);
    add(.08, .5, 1.4, 1.3, 4.6, 14.4, M.dark, .5); add(.08, .5, 1.4, -1.3, 4.6, 14.4, M.dark, -.5);
    for (const s of [-1, 1]) { add(15, .4, 4.6, s * 9.2, 2.9, 1, bm, s * .32); add(5.5, .3, 2.2, s * 3.4, 4.2, -17.2, bm, s * .25); add(.3, .5, 1.6, s * 16.4, 3.5, -.2, sm, s * .32); }
    add(.4, 6.2, 4, 0, 7.6, -17.6, sm, 0, 0).rotation.x = -.35;
    for (const s of [-1, 1]) { const e = new T.Mesh(new T.CylinderGeometry(.95, .85, 3.6, 14).rotateX(Math.PI / 2), M.roof); e.position.set(s * 6.6, 1.9, 3.2); g.add(e); const ring = new T.Mesh(new T.CylinderGeometry(.75, .75, .1, 14).rotateX(Math.PI / 2), M.dark); ring.position.set(s * 6.6, 1.9, 5.05); g.add(ring); }
    for (const [x, z] of [[0, 11], [-3, -1], [3, -1]]) { add(.18, 2, .18, x, 1, z, M.dark); add(.35, .7, .7, x, .35, z, M.dark); }
    const beacon = add(.3, .3, .3, 0, 5.7, 0, M.lampR);
    g.userData.beacon = beacon;
    root.add(g); return g;
  }
  const gates = [[540, -462], [610, -462], [680, -462]];
  gates.forEach(([x, z], n) => { const p = makePlane(n); p.position.set(x, 0, z); p.rotation.y = 0; addCollider(x - 2.2, x + 2.2, z - 20, z + 16, 6); addCollider(x - 16, x + 16, z - 1.5, z + 3.5, 3.6); });
  /* one plane takes off and lands on a loop */
  const flyer = makePlane(3); flyer.visible = false;
  const loop = { t: 0 };
  const RY = -545, RX0 = 425;
  function stepLoop(dt) {
    loop.t = (loop.t + dt) % 110;
    const t = loop.t, p = flyer;
    if (t < 28) {                                  /* take off towards the east */
      const u = t / 28, s = u * u, x = RX0 + 20 + s * 900, climb = Math.max(0, x - 700) * .22;
      p.visible = true; p.position.set(x, climb, RY); p.rotation.set(-Math.min(.22, climb * .004), Math.PI / 2, 0);
    } else if (t < 55) p.visible = false;
    else if (t < 85) {                             /* land from the west */
      const u = (t - 55) / 30, e = 1 - (1 - u) * (1 - u), x = RX0 - 600 + e * 1000, y = Math.max(0, (560 - Math.min(560, e * 1000)) * .14);
      p.visible = true; p.position.set(x, y, RY); p.rotation.set(y > 0 ? .06 : 0, Math.PI / 2, 0);
    } else p.visible = false;
    if (p.visible) { const d = Math.hypot(p.position.x - P.x, p.position.z - P.z); if (d < 260 && Math.random() < dt * 6) Audio_.noise(.25, clamp(.4 - d / 700, .02, .35), 380); }
  }

  /* ---------- tickets and flights ---------- */
  const home = () => ({ x: HM.cx, z: HM.lot.z0 - 3, yaw: Math.PI });
  const trav = id => { const t = (typeof TRAVEL !== 'undefined' ? TRAVEL : []).find(q => q.id === id); return t ? { x: t.x, z: t.z, yaw: t.yaw } : null; };
  const FLIGHTS = [
    ['scenic', 'Scenic flight over Port Calder', 150, () => ({ x: 610, z: -374, yaw: 0 })],
    ['home', 'Home', 80, home],
    ['stadium', 'Saltline Stadium', 90, () => trav('stadium')],
    ['mall', 'Calder Galleria (mall)', 70, () => trav('mall')],
    ['hotel', 'The Calder Grand (hotel)', 75, () => trav('hotel')],
    ['beach', 'Beach', 60, () => ({ x: 0, z: EDGE + 24, yaw: 0 })],
  ];
  let flight = null;
  async function ticketDesk() {
    if (wanted) return banner('', 'Lose the police before you fly', '#ffb347', 2);
    if (M && M.steps) return banner('', 'Finish your job first', '#ffb347', 2);
    state = 'paused'; firing = false;
    const v = await dialog.ask('Saltline International · Flights', `Pick a flight. You have $${save.money.toLocaleString()}.`,
      [['Not now', null], ...FLIGHTS.map(([id, name, price]) => [`${name} · $${price}`, id, id === 'scenic' ? 'main' : ''])]);
    if (state === 'paused') state = 'play';
    const f = FLIGHTS.find(q => q[0] === v); if (!f) return;
    if (save.money < f[2]) return banner('', `You need $${f[2]} for that flight`, '#ffb347', 2);
    const to = f[3](); if (!to) return;
    cash(-f[2]); persist();
    banner(f[1], `Boarding now · $${f[2]}`, '#3fe0c5', 2.4); Audio_.tone(660, .12, .2); Audio_.tone(880, .2, .2);
    const plane = makePlane((f[2] / 10) | 0); plane.position.set(RX0 + 10, 0, RY); plane.rotation.y = Math.PI / 2;
    flight = { t: 0, plane, to, name: f[1], scenic: f[0] === 'scenic', dur: f[0] === 'scenic' ? 30 : 18, was: { x: P.x, z: P.z } };
    P.mesh.visible = false; if (mate) mate.order = 'follow';
  }
  /* the flight path: run down the runway, climb, cross the city towards the destination */
  const fp = new T.Vector3(), fl = new T.Vector3();
  function flightPos(t, f) {
    const run = 7;
    if (t < run) { const u = t / run; return fp.set(RX0 + 10 + u * u * 330, 0, RY); }
    const k = (t - run) / (f.dur - run), sx = RX0 + 340, tx = f.scenic ? 0 : f.to.x, tz = f.scenic ? 0 : f.to.z;
    if (f.scenic) { const a = k * Math.PI * 2; return fp.set(lerp(sx, 0, Math.min(1, k * 3)) + Math.sin(a) * 260 * Math.min(1, k * 3), 70 + Math.min(1, k * 4) * 60, lerp(RY, 0, Math.min(1, k * 3)) + Math.cos(a) * 200 * Math.min(1, k * 3) - 100 * (1 - Math.min(1, k * 3))); }
    return fp.set(lerp(sx, tx, k), Math.min(110, (t - run) * 14) * (1 - Math.max(0, k - .8) * 3), lerp(RY, tz, k));
  }
  function stepFlight(dt) {
    const f = flight; if (!f) return;
    f.t += dt;
    const p = flightPos(f.t, f).clone(), n = flightPos(f.t + .3, f);
    f.plane.position.copy(p); f.plane.rotation.set(0, Math.atan2(n.x - p.x, n.z - p.z), 0); f.plane.rotateX(-Math.atan2(n.y - p.y, Math.hypot(n.x - p.x, n.z - p.z)) * .8);
    P.x = p.x; P.z = p.z; P.y = 0; P.vy = 0;
    if (Math.random() < dt * 8) Audio_.noise(.2, .16, 420);
    if (f.t >= f.dur) {
      root.remove(f.plane);
      P.x = f.to.x; P.z = f.to.z; P.y = 0; P.yaw = camYaw = f.to.yaw; P.mesh.visible = true; collide(P, 1);
      if (mate && !mate.ride) { mate.x = P.x + 1.5; mate.z = P.z + 1; }
      banner('Landed', f.name, '#8ff0a4', 2.6); Audio_.tone(523, .2, .2);
      flight = null;
    }
  }
  activity(610, TZ1 + 7, 'Buy a flight ticket', 0, () => { ticketDesk(); }, 2.6);
  { const desk = box(6, 1.1, 1, M.white, 610, .55, TZ1 + 5, root); desk.castShadow = true; addCollider(607, 613, TZ1 + 4.5, TZ1 + 5.5, 1.1);
    const clerk = person(0x234a8f, 0x2a2d33, 0x20140c); clerk.position.set(610, 0, TZ1 + 4.2); root.add(clerk); }

  /* the plane you are on: the camera rides behind it, and you can't move until it lands */
  const _updatePlayerAP = updatePlayer;
  updatePlayer = dt => { if (flight) return; _updatePlayerAP(dt); };
  const _updateCameraAP = updateCamera;
  updateCamera = dt => {
    _updateCameraAP(dt);
    if (!flight || state !== 'play') return;
    const p = flight.plane.position, yaw = flight.plane.rotation.y;
    fl.set(p.x - Math.sin(yaw) * 46, p.y + 14, p.z - Math.cos(yaw) * 46);
    camera.position.lerp(fl, Math.min(1, dt * 3)); camera.lookAt(p.x + Math.sin(yaw) * 20, p.y + 3, p.z + Math.cos(yaw) * 20);
  };

  /* ---------- travel, map and night lights ---------- */
  if (typeof TRAVEL !== 'undefined') TRAVEL.push({ id: 'airport', name: 'Saltline International', sub: 'Airport · flights from $60', art: 'b_shop', x: 610, z: -372, yaw: Math.PI });
  if (typeof PLACES !== 'undefined') PLACES.airport = { x: 610, z: -372, name: 'Saltline International', c: '#6ab8ff', icon: '★' };
  if (typeof PAINTS !== 'undefined') PAINTS.push([X0, Z0, X1, Z1, rgb(0x667a58)], [420, -560, 820, -530, rgb(0x3a3d44)], [470, -490, 770, -424, rgb(0xb9b4aa)], [TX0, TZ0, TX1, TZ1, rgb(0xd8dde3)], [592, -354, 606, -296, rgb(0x2c303b)]);
  let litK = -1, t = 0;
  const stepAll = FXM.guard('airport', dt => {
    if ((t -= dt) <= 0) {
      t = .5; const k = clamp((darkness() - .25) * 2.5, 0, 1);
      if (Math.abs(k - litK) > .02) { litK = k; M.lampG.emissiveIntensity = M.lampW.emissiveIntensity = k * 2.2; M.lampR.emissiveIntensity = .4 + k * 2; glowM.opacity = k; glow.visible = k > .01; }
    }
    const near = Math.abs(P.x - 620) < 700 && P.z < -100;
    root.visible = near || !!flight;
    if (near) stepLoop(dt);
    stepFlight(dt);
    const b = Math.sin(performance.now() * .006) > .6;
    for (const c of root.children) if (c.userData && c.userData.beacon) c.userData.beacon.visible = b;
  });
  const _tickAP = tick;
  tick = dt => { _tickAP(dt); stepAll(dt); };
  window.__airport = { get flight() { return flight ? { t: flight.t, dur: flight.dur, to: flight.name } : null; }, flights: FLIGHTS.map(f => [f[0], f[1], f[2]]), ticketDesk, bounds: { x0: X0, x1: X1, z0: Z0, z1: Z1 }, desk: { x: 610, z: TZ1 + 7 } };
} catch (e) { console.error('airport: this feature failed to start and is off', e); }
