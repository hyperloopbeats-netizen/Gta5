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
    glass: new T.MeshStandardMaterial({ color: 0x7fb0d0, metalness: .6, roughness: .08, transparent: true, opacity: .42, side: T.DoubleSide, depthWrite: false }), frame: mat(0xd8dde3, { metalness: .5, roughness: .4 }),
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
  /* a walk-in terminal: tall glass walls from the floor to the roof, a check-in hall inside */
  B(TX0, TX1, TZ0, TZ1, 0, .1, 'white');
  for (const [z0, z1] of [[TZ1 - .6, TZ1 - .3], [TZ0 + .3, TZ0 + .6]]) B(TX0 + .3, TX1 - .3, z0, z1, .1, TH - 1, 'glass');
  for (const x of [TX0 + .3, TX1 - .6]) B(x, x + .3, TZ0 + .3, TZ1 - .3, .1, TH - 1, 'glass');
  for (let x = TX0; x <= TX1; x += 10) for (const z of [TZ1 - .75, TZ0 + .3]) B(x - .25, x + .25, z, z + .45, 0, TH - 1, 'frame');
  for (const y of [4.1, 7.5, 10.5]) for (const z of [TZ1 - .75, TZ0 + .3]) B(TX0, TX1, z, z + .45, y - .12, y + .12, 'frame');
  /* walls you cannot walk through, with the two entrances open */
  addCollider(TX0, TX1, TZ0, TZ0 + .8, TH); addCollider(TX0, TX0 + .8, TZ0, TZ1, TH); addCollider(TX1 - .8, TX1, TZ0, TZ1, TH);
  for (const [a, b] of [[TX0, 580.8], [589.2, 660.8], [669.2, TX1]]) addCollider(a, b, TZ1 - .8, TZ1, TH);
  B(TX0 - 3, TX1 + 3, TZ0 - 3, TZ1 + 3, TH - 1, TH, 'roof'); B(TX0 + 10, TX1 - 10, TZ1, TZ1 + 9, 4.6, 5, 'roof');
  for (let x = TX0 + 12; x < TX1 - 10; x += 20) B(x - .2, x + .2, TZ1 + 8.4, TZ1 + 8.8, 0, 4.6, 'frame');
  sign('SALTLINE INTERNATIONAL', '#ffffff', 610, 11.2, TZ1 + 1.4, 0, 48);
  sign('DEPARTURES', '#ffd58a', 585, 5.6, TZ1 + 9.2, 0, 14);
  sign('ARRIVALS', '#8ff0a4', 665, 5.6, TZ1 + 9.2, 0, 12);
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
  const planes = [];
  const cockpitM = new T.MeshStandardMaterial({ color: 0x1b2a3a, roughness: .08, metalness: .6, emissive: 0x0a1624, side: T.DoubleSide });
  const cabinM = new T.MeshBasicMaterial({ color: 0xffd79a });
  /* a swept, tapered wing with rounded edges: root chord, tip chord, span, sweep, thickness, dihedral */
  function wingGeo(side, root, tip, span, sweep, thick, dihedral) {
    const sh = new T.Shape(), x = v => v * side;
    sh.moveTo(0, 0); sh.lineTo(x(span), -sweep); sh.quadraticCurveTo(x(span + .35), -sweep - tip / 2, x(span), -sweep - tip); sh.lineTo(0, -root); sh.lineTo(0, 0);
    const g = new T.ExtrudeGeometry(sh, { depth: thick * .4, bevelEnabled: true, bevelThickness: thick * .3, bevelSize: Math.min(.22, tip * .15), bevelSegments: 3, curveSegments: 6 });
    g.rotateX(Math.PI / 2); g.translate(0, thick * .2, 0);
    /* dihedral: the wing rises toward the tip */
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.abs(p.getX(i)) * dihedral);
    g.computeVertexNormals(); return g;
  }
  /* a swept fin (the tail, the winglets): root chord, tip chord, height, sweep, thickness */
  function finGeo(root, tip, h, sweep, thick) {
    const sh = new T.Shape();
    sh.moveTo(0, 0); sh.lineTo(-sweep, h); sh.quadraticCurveTo(-sweep - tip / 2, h + .3, -sweep - tip, h); sh.lineTo(-root, 0); sh.lineTo(0, 0);
    const g = new T.ExtrudeGeometry(sh, { depth: thick * .4, bevelEnabled: true, bevelThickness: thick * .3, bevelSize: Math.min(.2, tip * .12), bevelSegments: 3, curveSegments: 6 });
    g.rotateY(-Math.PI / 2); g.translate(thick * .2, 0, 0); g.computeVertexNormals(); return g;
  }
  function makePlane(n) {
    const g = new T.Group(), [body, stripe] = livery[n % livery.length], bm = mat(body, { roughness: .35, metalness: .2 }), sm = mat(stripe, { roughness: .4 });
    const fus = new T.Mesh(new T.CylinderGeometry(2, 2, 30, 18).rotateX(Math.PI / 2), bm); fus.position.y = 3.6; g.add(fus);
    const nose = new T.Mesh(new T.SphereGeometry(2, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), bm); nose.position.set(0, 3.6, 15); g.add(nose);
    const tail = new T.Mesh(new T.ConeGeometry(2, 6, 18).rotateX(-Math.PI / 2), bm); tail.position.set(0, 3.9, -18); g.add(tail);
    const add = (w, h, d, x, y, z, m, ry = 0, rz = 0) => { const k = new T.Mesh(geoB, m); k.scale.set(w, h, d); k.position.set(x, y, z); k.rotation.set(0, ry, rz); g.add(k); return k; };
    add(.1, .5, 26, 2.02, 4.1, 0, sm); add(.1, .5, 26, -2.02, 4.1, 0, sm);                                 /* cheat line */
    for (let k = 0; k < 18; k++) for (const s of [-1, 1]) add(.06, .34, .4, s * 2.01, 4.6, -11 + k * 1.3, M.dark);
    add(.08, .5, 1.4, 1.3, 4.6, 14.4, M.dark, .5); add(.08, .5, 1.4, -1.3, 4.6, 14.4, M.dark, -.5);
    /* smooth, swept, tapered wings and tail with rounded edges */
    for (const s of [-1, 1]) {
      const w = new T.Mesh(wingGeo(s, 6.2, 1.8, 15.4, 5.2, .32, .06), bm); w.position.set(s * 1.6, 2.75, 4.4); g.add(w);
      const hs = new T.Mesh(wingGeo(s, 3, 1.1, 5.6, 2.4, .2, .09), bm); hs.position.set(s * .6, 4.35, -14.6); g.add(hs);
    }
    const fin = new T.Mesh(finGeo(5.6, 2, 6.4, 3.6, .3), sm); fin.position.set(0, 5.1, -13.2); g.add(fin);
    for (const s of [-1, 1]) { const e = new T.Mesh(new T.CylinderGeometry(.95, .85, 3.6, 14).rotateX(Math.PI / 2), M.roof); e.position.set(s * 6.6, 1.9, 3.2); g.add(e); const ring = new T.Mesh(new T.CylinderGeometry(.75, .75, .1, 14).rotateX(Math.PI / 2), M.dark); ring.position.set(s * 6.6, 1.9, 5.05); g.add(ring); }
    for (const [x, z] of [[0, 11], [-3, -1], [3, -1]]) { add(.18, 2, .18, x, 1, z, M.dark); add(.35, .7, .7, x, .35, z, M.dark); }
    const beacon = add(.3, .3, .3, 0, 5.7, 0, M.lampR);
    g.userData.beacon = beacon;
    /* more detail: cockpit windows, doors, winglets, flaps, pylons, fan faces, exhausts, belly, lights, gear */
    /* the cockpit: a wrapped windscreen of six panes, with frames, under a rounded brow */
    for (let i = 0; i < 6; i++) { const a = (i - 2.5) * .36, pane = new T.Mesh(new T.PlaneGeometry(.62, .52), cockpitM); pane.position.set(Math.sin(a) * 1.78, 4.55, 14.55 + Math.cos(a) * .55 - .55); pane.rotation.set(-.55, a, 0); g.add(pane); }
    add(3.3, .07, .08, 0, 4.86, 14.5, M.dark, 0).rotation.x = -.5;
    /* cabin windows glow warm from inside */
    for (let k = 0; k < 18; k++) for (const s of [-1, 1]) add(.03, .24, .3, s * 2.02, 4.6, -11 + k * 1.3, cabinM);
    for (const s of [-1, 1]) {
      for (const z of [11.2, -12.4]) { add(.05, 1.9, .08, s * 2.03, 3.7, z - .5, M.dark); add(.05, 1.9, .08, s * 2.03, 3.7, z + .5, M.dark); add(.05, .08, 1.08, s * 2.03, 4.64, z, M.dark); }
      { const wl = new T.Mesh(finGeo(1.5, .6, 1.7, .9, .12), sm); wl.position.set(s * 17, 3.55, -.4); wl.rotation.z = -s * .25; g.add(wl); }   /* winglet */
      add(.35, .9, 2.6, s * 6.6, 2.6, 3.6, bm, 0);                                  /* pylon */
      const fan = new T.Mesh(new T.CircleGeometry(.78, 14), M.dark); fan.position.set(s * 6.6, 1.9, 5.02); g.add(fan);
      const ex = new T.Mesh(new T.ConeGeometry(.55, 1.2, 12).rotateX(-Math.PI / 2), M.dark); ex.position.set(s * 6.6, 1.9, 1); g.add(ex);
      const nav = new T.Mesh(new T.SphereGeometry(.2, 8, 6), new T.MeshBasicMaterial({ color: s < 0 ? 0xff2a2a : 0x2aff5a })); nav.position.set(s * 17.05, 3.2, -1.2); g.add(nav);
      const land = new T.Mesh(new T.SphereGeometry(.17, 8, 6), new T.MeshBasicMaterial({ color: 0xfff6d8 })); land.position.set(s * 3.2, 2.7, 4.6); g.add(land);
    }
    add(3.2, .8, 9, 0, 1.85, 0, bm);                                                   /* belly fairing */
    const strobe = new T.Mesh(new T.SphereGeometry(.18, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff })); strobe.position.set(0, 4.4, -21); g.add(strobe); g.userData.strobe = strobe;
    g.userData.gear = g.children.filter(o => o.position.y < 1.2 && Math.abs(o.position.x) < 3.5 && o.geometry === geoB && o.scale.y <= 2.01 && o.scale.x < .8);
    if (typeof window.__planeDecal === 'function') try { window.__planeDecal(g); } catch (e) {}
    planes.push(g);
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
    flight = buildFlight(plane, to, f[1], f[0] === 'scenic');
    P.mesh.visible = false; if (mate) mate.order = 'follow';
  }
  /* ---------- the flight ----------
     Engines spool up at the end of the runway, the plane rolls and speeds up, lifts its nose and climbs,
     tucks its wheels away, banks into its turns, flies over where you are going (a loop over the city on
     the scenic flight), then comes back, lines up with the runway from the west, lowers its wheels, flares,
     touches down with a puff of tyre smoke and brakes to a stop. Then you are at your destination.
     All the way you can look around the plane: drag, or use the thumbstick, and pinch or scroll to zoom. */
  const SPOOL = 2.6, ROLL_A = 8.5, VR = 74, T0x = RX0 + 10;
  const ROLL_S = VR * VR / (2 * ROLL_A);
  function buildFlight(plane, to, name, scenic) {
    const V = (x, y, z) => new T.Vector3(x, y, z);
    const lift = V(T0x + ROLL_S, 0, RY), pts = [lift, V(T0x + ROLL_S + 220, 28, RY), V(T0x + ROLL_S + 520, 90, RY - 40)];
    if (scenic) pts.push(V(560, 130, -200), V(250, 140, 120), V(-150, 140, 200), V(-250, 130, -120), V(0, 135, -260));
    else { const tx = to.x, tz = to.z; pts.push(V(lerp(T0x + 800, tx, .5), 130, lerp(RY - 40, tz, .5)), V(tx, 120, tz), V(tx - 160, 125, tz - 120)); }
    const TD = V(T0x + 60, 0, RY);
    pts.push(V(RX0 - 760, 150, RY - 260), V(RX0 - 520, 95, RY), V(RX0 - 240, 38, RY), V(RX0 - 60, 9, RY), TD);
    const curve = new T.CatmullRomCurve3(pts, false, 'centripetal', .5);
    return { t: 0, plane, to, name, scenic, curve, len: curve.getLength(), s: 0, v: 0, phase: 'spool', bank: 0, yawPrev: Math.PI / 2, pitch: 0, smoke: 0, was: { x: P.x, z: P.z },
      cam: { yaw: Math.PI + .5, pitch: .22, dist: 46, off: new T.Vector3(), init: false } };
  }
  const fp = new T.Vector3(), fl = new T.Vector3(), tg = new T.Vector3();
  function stepFlight(dt) {
    const f = flight; if (!f) return;
    f.t += dt;
    const g = f.plane; let x, y, z, yaw = Math.PI / 2, pitch = 0, roll = 0;
    if (f.phase === 'spool') {
      x = T0x; y = 0; z = RY;
      if (f.t >= SPOOL) { f.phase = 'roll'; f.rt = 0; }
    } else if (f.phase === 'roll') {
      f.rt += dt; const d = Math.min(ROLL_S, .5 * ROLL_A * f.rt * f.rt); f.v = ROLL_A * f.rt;
      x = T0x + d; y = 0; z = RY;
      pitch = clamp((d - ROLL_S * .78) / (ROLL_S * .22), 0, 1) * .16;             /* the nose comes up near the end of the roll */
      if (d >= ROLL_S) { f.phase = 'air'; f.s = 0; }
    } else if (f.phase === 'air') {
      const left = f.len - f.s;
      const cruise = f.s < 600 ? lerp(VR, 96, f.s / 600) : left < 900 ? lerp(62, 96, left / 900) : 96;
      f.v = lerp(f.v, cruise, Math.min(1, dt * .8));
      f.s = Math.min(f.len, f.s + f.v * dt);
      const pt = f.curve.getPointAt(f.s / f.len, fp), tan = f.curve.getTangentAt(f.s / f.len, tg);
      x = pt.x; y = Math.max(0, pt.y); z = pt.z;
      yaw = Math.atan2(tan.x, tan.z);
      pitch = Math.asin(clamp(tan.y, -1, 1)) * .9;
      if (left < 90) pitch = Math.max(pitch, .02) + .09 * (1 - left / 90);          /* the flare just before touchdown */
      const yr = angDiff(yaw, f.yawPrev) / Math.max(dt, 1e-3); f.yawPrev = yaw;
      f.bank = lerp(f.bank, clamp(-yr * f.v / 9.8 * .55, -.55, .55), Math.min(1, dt * 1.6));
      roll = f.bank * clamp(y / 20, 0, 1);
      if (f.s >= f.len - .01) { f.phase = 'rollout'; f.ro = 0; f.rv = f.v; f.rx = x; f.smoke = 1; }
    } else if (f.phase === 'rollout') {
      f.ro += dt; const dec = 7, v = Math.max(0, f.rv - dec * f.ro), d = (f.rv * f.rv - v * v) / (2 * dec);
      x = f.rx + d; y = 0; z = RY; pitch = .11 * Math.max(0, 1 - f.ro / 1.2); f.v = v;
      if (v <= 0) { f.phase = 'stop'; f.st = 0; f.stopX = x; }
    } else {
      f.st += dt; x = f.stopX; y = 0; z = RY;
      if (f.st > 1.6) return landFlight(f);
    }
    if (f.smoke > 0) { f.smoke -= dt; if (typeof puff === 'function' && Math.random() < .8) for (const s of [-3, 3]) puff('smoke', x + Math.sin(yaw) * -1 + Math.cos(yaw) * s, .4, z + Math.cos(yaw) * -1 - Math.sin(yaw) * s, 2, 1.2, .5, .9); }
    g.position.set(x, y, z); g.rotation.set(0, yaw, 0); g.rotateX(-pitch); g.rotateZ(roll);
    const gearDown = y < 45; for (const k of g.userData.gear || []) k.visible = gearDown;
    if (g.userData.strobe) g.userData.strobe.visible = Math.sin(f.t * 9) > .85;
    P.x = x; P.z = z; P.y = 0; P.vy = 0;
    const thr = f.phase === 'spool' ? f.t / SPOOL : f.phase === 'roll' || f.phase === 'air' ? 1 : .45;
    if (Math.random() < dt * 10) Audio_.noise(.22, .08 + .12 * thr, 300 + thr * 260);
  }
  function landFlight(f) {
    root.remove(f.plane); const i = planes.indexOf(f.plane); if (i >= 0) planes.splice(i, 1);
    P.x = f.to.x; P.z = f.to.z; P.y = 0; P.yaw = camYaw = f.to.yaw; P.mesh.visible = true; collide(P, 1);
    if (mate && !mate.ride) { mate.x = P.x + 1.5; mate.z = P.z + 1; }
    banner('Landed', f.scenic ? 'Back at Saltline International' : f.name, '#8ff0a4', 2.6); Audio_.tone(523, .2, .2);
    flight = null;
  }
  activity(610, TZ1 + 7, 'Buy a flight ticket', 0, () => { ticketDesk(); }, 2.6);
  { const desk = box(6, 1.1, 1, M.white, 610, .55, TZ1 + 5, root); desk.castShadow = true; addCollider(607, 613, TZ1 + 4.5, TZ1 + 5.5, 1.1);
    const clerk = person(0x234a8f, 0x2a2d33, 0x20140c); clerk.position.set(610, 0, TZ1 + 4.2); root.add(clerk); }

  /* the plane you are on: you can't move until it lands, and you can look all around it */
  const _updatePlayerAP = updatePlayer;
  updatePlayer = dt => { if (flight) return; _updatePlayerAP(dt); };
  const drag = new Map(); let pinch0 = 0;
  const viewEl = document.getElementById('view') || document;
  viewEl.addEventListener('pointerdown', e => { if (!flight) return; drag.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (drag.size === 2) { const [a, b] = [...drag.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); } });
  addEventListener('pointermove', e => {
    if (!flight || !drag.has(e.pointerId)) return;
    const q = drag.get(e.pointerId), c = flight.cam;
    if (drag.size === 2) { q.x = e.clientX; q.y = e.clientY; const [a, b] = [...drag.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch0 > 0) c.dist = clamp(c.dist * pinch0 / d, 16, 110); pinch0 = d; return; }
    c.yaw -= (e.clientX - q.x) * .006; c.pitch = clamp(c.pitch + (e.clientY - q.y) * .004, -.35, 1.2); q.x = e.clientX; q.y = e.clientY;
  });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { drag.delete(e.pointerId); if (drag.size < 2) pinch0 = 0; });
  addEventListener('wheel', e => { if (flight) flight.cam.dist = clamp(flight.cam.dist * (e.deltaY > 0 ? 1.1 : .9), 16, 110); }, { passive: true });
  const _updateCameraAP = updateCamera;
  updateCamera = dt => {
    _updateCameraAP(dt);
    if (!flight || state !== 'play') return;
    const c = flight.cam, p = flight.plane.position, yaw = flight.plane.rotation.y;
    if (typeof stick !== 'undefined' && (Math.abs(stick.x) > .08 || Math.abs(stick.y) > .08)) { c.yaw -= stick.x * dt * 1.8; c.pitch = clamp(c.pitch + stick.y * dt * 1.1, -.35, 1.2); }
    const a = yaw + c.yaw, hz = Math.cos(c.pitch) * c.dist;
    fl.set(Math.sin(a) * hz, Math.sin(c.pitch) * c.dist + 3, Math.cos(a) * hz);
    /* the offset from the plane is smoothed, not the position, so the view is steady at any speed */
    if (!c.init) { c.init = true; c.off.copy(fl); } else c.off.lerp(fl, Math.min(1, dt * 3.5));
    camera.position.set(p.x + c.off.x, Math.max(1.2, p.y + c.off.y), p.z + c.off.z);
    camera.lookAt(p.x, p.y + 3, p.z);
  };

  /* ---------- the terminal in detail: doors, boards, check-in queue, food, gate lounges, arrivals ---------- */
  const det = new T.Group(); det.name = 'airport-details'; root.add(det);
  const dk = M.dark, gl = M.glass;
  const bx = (w, h, d, m, x, y, z) => { const k = box(w, h, d, m, x, y, z, det); k.castShadow = false; return k; };
  const own = m => { if (m.parent) m.parent.remove(m); det.add(m); return m; };
  /* two entrances with sliding glass doors: departures on the left, arrivals on the right */
  const doors = [];
  for (const [dx, col] of [[585, 0xffd58a], [665, 0x8ff0a4]]) {
    bx(8.4, 3.4, .3, dk, dx, 1.7, TZ1 + .16);
    for (const s of [-1, 1]) doors.push({ m: bx(1.9, 3, .12, gl, dx + s * 1, 1.55, TZ1 + .36), x0: dx + s * 1, s, cx: dx });
    bx(8.6, .5, .5, mat(col, { emissive: col, emissiveIntensity: .35 }), dx, 3.6, TZ1 + .3);
  }
  /* departures and arrivals boards on the front of the terminal */
  const boards = [];
  function board(x, title, arr) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
    const tex = new T.CanvasTexture(cv), m = new T.Mesh(new T.PlaneGeometry(13, 6.5), new T.MeshBasicMaterial({ map: tex, toneMapped: false }));
    m.position.set(x, 8.2, TZ1 + .3); det.add(m); bx(13.6, 7.1, .2, dk, x, 8.2, TZ1 + .15);
    boards.push({ g: cv.getContext('2d'), tex, title, arr, sig: '' });
  }
  board(575, 'DEPARTURES', false); board(655, 'ARRIVALS', true);
  const DEST = ['Scenic · Port Calder', 'Calder Hills', 'Saltline Stadium', 'Calder Galleria', 'The Calder Grand', 'Breakwater Beach', 'Harbour Isle', 'North Cape', 'Vancouver', 'Seaview'];
  function drawBoards() {
    const mins = Math.floor(clock);
    for (const b of boards) {
      const sig = b.title + Math.floor(mins / 10); if (sig === b.sig) continue; b.sig = sig;
      const g = b.g; g.fillStyle = '#060a12'; g.fillRect(0, 0, 512, 256);
      g.fillStyle = b.arr ? '#8ff0a4' : '#ffd58a'; g.font = '800 30px Barlow Condensed, Arial, sans-serif'; g.fillText(b.title, 16, 36);
      g.fillStyle = '#7d8799'; g.font = '700 15px Barlow Condensed, Arial, sans-serif'; g.fillText('TIME', 16, 62); g.fillText(b.arr ? 'FROM' : 'TO', 86, 62); g.fillText('GATE', 330, 62); g.fillText('STATUS', 396, 62);
      for (let r = 0; r < 6; r++) {
        const tm = (Math.floor(mins / 30) * 30 + (r - 1) * 30 + 1440) % 1440, hh = String(Math.floor(tm / 60)).padStart(2, '0'), mm = String(tm % 60).padStart(2, '0');
        const dest = DEST[(Math.floor(tm / 30) * 3 + (b.arr ? 5 : 0)) % DEST.length], gate = 'A' + (1 + (Math.floor(tm / 30) + r) % 3);
        const diff = tm - mins, st = b.arr ? (diff < -10 ? 'LANDED' : diff < 10 ? 'ARRIVING' : 'ON TIME') : (diff < -5 ? 'DEPARTED' : diff < 25 ? 'BOARDING' : 'ON TIME');
        const y = 92 + r * 28;
        g.fillStyle = r % 2 ? '#0c1320' : '#09101b'; g.fillRect(8, y - 20, 496, 26);
        g.font = '700 19px Barlow Condensed, Arial, sans-serif'; g.fillStyle = '#f1ece2'; g.fillText(`${hh}:${mm}`, 16, y); g.fillText(dest, 86, y); g.fillText(gate, 330, y);
        g.fillStyle = st === 'BOARDING' || st === 'ARRIVING' ? '#ffb347' : st === 'ON TIME' ? '#8ff0a4' : '#7d8799'; g.fillText(st, 396, y);
      }
      b.tex.needsUpdate = true;
    }
  }
  /* the check-in line: posts and belts, and people with suitcases waiting their turn at the desk */
  const postM = mat(0xc9ced6, { metalness: .7, roughness: .3 }), beltM = mat(0x2b4a9a), bagMs = [mat(0x23262e), mat(0xc8262e), mat(0x234a8f), mat(0x6b4a30)];
  for (let x = 591; x <= 605; x += 2.8) for (const z of [TZ1 + 6.1, TZ1 + 7.9]) bx(.08, 1, .08, postM, x, .5, z);
  for (const z of [TZ1 + 6.1, TZ1 + 7.9]) bx(14, .07, .03, beltM, 598, .92, z);
  const queue = [];
  const shirts = [0x2e7dd1, 0xd6453d, 0x2fa37b, 0xf2c14e, 0x8e5bd0, 0xeeeae0, 0xf2792e];
  for (let i = 0; i < 6; i++) {
    const m = own(person(shirts[i % shirts.length], 0x2a2d33, 0x1b1d22));
    box(.42, .62, .26, bagMs[i % 4], .45, .31, .1, m);
    queue.push({ m, slot: i, x: 0, z: 0 });
  }
  const slotAt = n => ({ x: 606 - n * 2.2, z: TZ1 + 7 });
  let qT = 0;
  function stepQueue(dt) {
    qT += dt;
    if (qT > 7) {                              /* the one at the front is done and walks in through the departures doors */
      qT = 0;
      const front = queue.find(q => q.slot === 0);
      if (front) front.slot = -1;
      for (const q of queue) if (q.slot > 0) q.slot--;
    }
    for (const q of queue) {
      let tx, tz;
      if (q.slot < 0) { tx = 585; tz = TZ1 - .5; if (Math.hypot(q.x - tx, q.z - tz) < .4) { q.slot = 5; q.x = slotAt(6).x - 3; q.z = TZ1 + 9.6; } }
      else ({ x: tx, z: tz } = slotAt(q.slot));
      if (!q.x) { q.x = tx; q.z = tz; }
      const dx = tx - q.x, dz = tz - q.z, d = Math.hypot(dx, dz), sp = Math.min(d, dt * 1.3);
      if (d > .02) { q.x += dx / d * sp; q.z += dz / d * sp; }
      const moving = d > .05;
      q.m.position.set(q.x, 0, q.z); q.m.rotation.y = moving ? Math.atan2(dx, dz) : Math.PI * .5 + .2;
      q.ph = (q.ph || 0) + dt * (moving ? 7 : 1.4);
      const sw = moving ? Math.sin(q.ph) * .5 : Math.sin(q.ph) * .04;
      q.m.legs[0].rotation.x = sw; q.m.legs[1].rotation.x = -sw; q.m.arms[0].rotation.x = -sw * .6; q.m.arms[1].rotation.x = -.15;
    }
  }
  /* food on the forecourt: coffee, noodles and burgers, each with someone serving */
  const FOOD = [['COFFEE', '#ffd58a', 0x6b4a30, 530, 6, 20, 'Coffee and a pastry'], ['NOODLES', '#ff8a5a', 0xc8262e, 545, 9, 35, 'Hot noodles'], ['BURGERS', '#8ff0a4', 0x2f8f6a, 560, 11, 45, 'Burger and fries']];
  for (const [name, col, c, x, price, fill, what] of FOOD) {
    const z = TZ1 + 3.4;
    bx(5, 1.1, 1.4, mat(0xe9e6df), x, .55, z); bx(5.4, .1, 2.4, mat(c), x, 3, z - .3);
    for (const sx of [-2.4, 2.4]) bx(.12, 3, .12, dk, x + sx, 1.5, z + .6);
    addCollider(x - 2.5, x + 2.5, z - .7, z + .7, 1.1);
    sign(name, col, x, 3.45, z + .95, 0, 4.2);
    const v = own(person(0xf4f1e8, 0x2a2d33, 0xf4f1e8)); v.position.set(x, 0, z - 1.1);
    activity(x, z + 2.2, `${what} · $${price}`, price, () => { if (typeof feed13 === 'function') feed13(fill, name.charAt(0) + name.slice(1).toLowerCase()); }, 1.6);
  }
  /* upstairs gate lounges behind the glass: a floor, rows of seats, gate desks and signs, people waiting */
  bx(TX1 - TX0 - 2, .3, TZ1 - TZ0 - 2, mat(0xcfd4da), (TX0 + TX1) / 2, 4.05, (TZ0 + TZ1) / 2);
  const seatM = mat(0x234a8f, { roughness: .6 });
  gates.forEach(([gx], n) => {
    for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) { bx(.55, .45, .55, seatM, gx - 6 + k * .62, 4.43, TZ0 + 6 + r * 1.6); bx(.55, .55, .1, seatM, gx - 6 + k * .62, 4.75, TZ0 + 6.3 + r * 1.6); }
    bx(2.4, 1.1, .8, mat(0xe9e6df), gx + 4, 4.75, TZ0 + 3.2);
    sign('GATE A' + (n + 1), '#ffffff', gx + 4, 7.6, TZ0 + .8, Math.PI, 5);
    sign('A' + (n + 1), '#ffd58a', gx, 7.9, TZ0 - 21.9, Math.PI, 2.6);
    for (let k = 0; k < 4; k++) {
      const m = own(person(shirts[(n * 4 + k) % shirts.length], 0x2a2d33, 0x1b1d22));
      m.position.set(gx - 5.7 + k * 1.24, 4.2, TZ0 + 6.2 + (k % 3) * 1.6); m.rotation.y = Math.PI;
      if (k % 2 === 0) { m.legs[0].rotation.x = m.legs[1].rotation.x = -1.4; m.position.y = 3.95; }
    }
  });
  /* arrivals: people waiting with name boards, and taxis at the kerb */
  for (let k = 0; k < 4; k++) {
    const m = own(person(shirts[(k + 3) % shirts.length], 0x2a2d33, 0x1b1d22)); m.position.set(660 + k * 2, 0, TZ1 + 3); m.rotation.y = Math.PI;
    if (k % 2) { box(.7, .45, .04, mat(0xf4f1e8), 0, 1.45, .45, m); m.arms[0].rotation.x = m.arms[1].rotation.x = -1.2; }
  }
  for (const x of [672, 681, 690]) { try { const c = makeCar('taxi', x, -372, -Math.PI / 2); c.keep = true; c.driver = null; c.ai = null; } catch (e) {} }
  sign('TAXIS', '#f2c232', 681, 3.2, -375.4, 0, 4);
  let dT = 0;
  /* ---------- inside: the check-in hall with 30 check-in desks ---------- */
  {
    const deskM = mat(0xe9e6df, { roughness: .5 }), topM = mat(0x2d3a52, { roughness: .3 }), beltM2 = mat(0x2a2d33, { roughness: .8 });
    const scrM = new T.MeshBasicMaterial({ color: 0x6fd3ff, toneMapped: false }), postM2 = mat(0xc9ced6, { metalness: .8, roughness: .3 }), ropeM = mat(0xc8262e);
    const n = 30, desks = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), deskM, n * 2), tops = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), topM, n),
      belts = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), beltM2, n), scrs = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), scrM, n);
    const posts = new T.InstancedMesh(new T.CylinderGeometry(.04, .05, 1, 6), postM2, 120), ropes = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), ropeM, 120);
    const m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), sc = new T.Vector3();
    const put = (im, i, x, y, z, w, h, d) => { m4.compose(v.set(x, y, z), q, sc.set(w, h, d)); im.setMatrixAt(i, m4); };
    let di = 0, pi = 0, ri = 0;
    /* three islands of ten desks, each with its number above, a bag belt and a queue of rope lines */
    const islands = [[540, TZ0 + 11], [610, TZ0 + 11], [680, TZ0 + 11]];
    islands.forEach(([cx, z], isl) => {
      for (let k = 0; k < 10; k++) {
        const x = cx - 13.5 + k * 3, id = isl * 10 + k;
        put(desks, di++, x, .55, z, 2.4, 1.1, .9); put(desks, di++, x, .3, z - 1.3, 1.2, .6, 1.2);
        put(tops, id, x, 1.13, z, 2.5, .06, 1); put(belts, id, x + .9, .62, z + .55, .7, .08, .6); put(scrs, id, x, 2.6, z + .05, 1.2, .5, .08);
        sign(String(id + 1), '#ffffff', x, 3.1, z + .12, 0, 1.1);
      }
      addCollider(cx - 15, cx + 15, z - 2, z + 1, 1.2);
      for (let r = 0; r < 3; r++) for (let k = 0; k <= 8; k++) { const x = cx - 12 + k * 3, zz = z + 3.2 + r * 1.6; put(posts, pi++, x, .5, zz, 1, 1, 1); if (k < 8) put(ropes, ri++, x + 1.5, .9, zz, 3, .05, .03); }
      sign('CHECK-IN ' + (isl * 10 + 1) + '–' + (isl * 10 + 10), '#ffd58a', cx, 3.65, z + .15, 0, 7);
    });
    posts.count = pi; ropes.count = ri;
    for (const im of [desks, tops, belts, scrs, posts, ropes]) { im.instanceMatrix.needsUpdate = true; im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false; det.add(im); }
    /* a bright ceiling and a polished floor */
    const ceil = new T.Mesh(new T.PlaneGeometry(TX1 - TX0 - 2, TZ1 - TZ0 - 2), new T.MeshBasicMaterial({ color: 0xf4f6fa, side: T.DoubleSide }));
    ceil.rotation.x = Math.PI / 2; ceil.position.set((TX0 + TX1) / 2, 3.88, (TZ0 + TZ1) / 2); det.add(ceil);
    const flo = new T.Mesh(new T.PlaneGeometry(TX1 - TX0 - 1.4, TZ1 - TZ0 - 1.4), mat(0xdcdfe4, { roughness: .2, metalness: .1 }));
    flo.rotation.x = -Math.PI / 2; flo.position.set((TX0 + TX1) / 2, .11, (TZ0 + TZ1) / 2); flo.receiveShadow = true; det.add(flo);
    for (const x of [560, 660]) { const l = new T.PointLight(0xfff3dc, 1.2, 60, 1.6); l.position.set(x, 3.4, (TZ0 + TZ1) / 2); det.add(l); }
    /* check-in staff at some desks */
    const shirts2 = [0x234a8f, 0x2f8f6a, 0xc8262e];
    for (let k = 0; k < 9; k++) { const isl = k % 3, x = islands[isl][0] - 13.5 + ((k * 3) % 10) * 3; const m = own(person(shirts2[isl], 0x1b1d22, 0x1b1d22)); m.position.set(x, 0, islands[isl][1] - 1.1); }
  }
  function stepDetails(dt) {
    if (Math.abs(P.x - 620) > 260 || P.z > -250 || P.z < -640) { det.visible = false; return; }
    det.visible = true;
    stepQueue(dt);
    for (const d of doors) {                   /* the doors slide open when anyone is near */
      const near = Math.hypot(P.x - d.cx, P.z - TZ1) < 5 || queue.some(q => q.slot < 0 && Math.hypot(q.x - d.cx, q.z - TZ1) < 4);
      d.k = lerp(d.k || 0, near ? 1 : 0, Math.min(1, dt * 5)); d.m.position.x = d.x0 + d.s * 1.6 * d.k;
    }
    if ((dT -= dt) <= 0) { dT = 1; drawBoards(); }
  }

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
    stepDetails(dt);
    const b = Math.sin(performance.now() * .006) > .6;
    for (const c of root.children) if (c.userData && c.userData.beacon) c.userData.beacon.visible = b;
  });
  const _tickAP = tick;
  tick = dt => { _tickAP(dt); stepAll(dt); };
  window.__airport = { planes, get flight() { return flight ? { t: flight.t, phase: flight.phase, s: flight.s, len: flight.len, y: flight.plane.position.y, to: flight.name } : null; }, flights: FLIGHTS.map(f => [f[0], f[1], f[2]]), ticketDesk, bounds: { x0: X0, x1: X1, z0: Z0, z1: Z1 }, desk: { x: 610, z: TZ1 + 7 } };
} catch (e) { console.error('airport: this feature failed to start and is off', e); }
