/* ================= two factory islands beside the airport =================
   West of Saltline International, two more islands of the same size as the airport's:
     Saltline Motors, a car factory: a huge assembly hall with a sawtooth roof and smoking stacks, an open
       assembly line where car bodies ride a conveyor past swinging robot arms and through a paint booth,
       a lot full of brand-new cars, a test track with a car lapping it, loading docks with trucks,
       containers, a water tower, staff parking, a canteen and a factory outlet where you can buy a new car.
     Saltline Silicon, a computer factory: a white clean-room chip plant with solar panels and cooling units
       on the roof, a glass office tower, server halls with blinking lights, cooling towers, satellite
       dishes, a logistics yard with containers, staff parking and a canteen.
   Bridges join the two islands to each other and to the airport, and a causeway runs from the car
   factory's south gate to the city. Each island has a gatehouse with a barrier that lifts as you come up
   to it, and a low sea wall round the edge so you can't walk or drive off into the water.
   The still parts are instanced (a few draw calls per island) and the moving parts only move when you
   are near. */
try {
  const root = new T.Group(); root.name = 'factory-islands'; scene.add(root);
  const CI = { x0: -130, x1: 350, z0: -660, z1: -400 }, PI_ = { x0: -640, x1: -160, z0: -660, z1: -400 };
  AIRPORT_BOX.push(
    { x0: CI.x0, x1: CI.x1, z0: CI.z0, z1: CI.z1 }, { x0: PI_.x0, x1: PI_.x1, z0: PI_.z0, z1: PI_.z1 },
    { x0: 340, x1: 432, z0: -428, z1: -412 }, { x0: 416, x1: 434, z0: -428, z1: -364 },     /* bridge to the airport */
    { x0: -172, x1: -118, z0: -538, z1: -522 },                                             /* bridge between the islands */
    { x0: 136, x1: 152, z0: -402, z1: -298 });                                              /* causeway to the city */
  const M = {
    wall: mat(0xd9dde3, { roughness: .8 }), wall2: mat(0xf4f6f8, { roughness: .6 }), roof: mat(0x6b7280, { metalness: .4, roughness: .5 }),
    dark: mat(0x2a2d33, { metalness: .4, roughness: .5 }), steel: mat(0x9aa3ad, { metalness: .7, roughness: .3 }), glass: new T.MeshStandardMaterial({ color: 0x4f86b0, metalness: .6, roughness: .12, transparent: true, opacity: .8 }),
    red: mat(0xc8262e), blue: mat(0x234a8f), yellow: mat(0xf2c232), orange: mat(0xf2792e), green: mat(0x2f8f6a), teal: mat(0x1aa894),
    concrete: mat(0xb9b4aa, { roughness: .95 }), line: mat(0xf4f4f0), curb: mat(0xa8a39a, { roughness: .9 }), lawn: mat(0x5d7a4a, { roughness: 1 }),
    solar: mat(0x1c2f5a, { metalness: .5, roughness: .2 }), led: new T.MeshStandardMaterial({ color: 0x40ffa0, emissive: 0x40ffa0, emissiveIntensity: 1.6 }),
    crate: mat(0x9b6b3f), belt: mat(0x1b1d22, { roughness: .6 }),
  };
  const BOX = {};
  /* an axis-aligned box from x0..x1, y0..y1, z0..z1; solid ones are walls you can't pass */
  const B = (x0, x1, z0, z1, y0, y1, m, solid) => {
    (BOX[m] || (BOX[m] = [])).push([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)]);
    if (solid) addCollider(Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1), y1);
  };
  const rd = (x0, z0, x1, z1) => { if (typeof road10 === 'function') road10(x0, z0, x1, z1); else flat(Math.abs(x1 - x0), Math.abs(z1 - z0), mat(0x3a3d44), (x0 + x1) / 2, .02, (z0 + z1) / 2); };

  /* ---------- the land, the sea wall and the links ---------- */
  function island(I, openings) {
    const land = box(I.x1 - I.x0, 1.4, I.z1 - I.z0, mat(0x667a58, { roughness: 1 }), (I.x0 + I.x1) / 2, -.72, (I.z0 + I.z1) / 2, root); land.receiveShadow = true;
    /* a sea wall all round, with gaps where the roads come in */
    const edge = (axis, fixed, a, b) => {
      let cut = [a, b];
      const gaps = openings.filter(o => o.axis === axis && o.fixed === fixed).sort((p, q) => p.a - q.a);
      const segs = []; let from = cut[0];
      for (const g of gaps) { if (g.a > from) segs.push([from, g.a]); from = Math.max(from, g.b); }
      if (from < cut[1]) segs.push([from, cut[1]]);
      for (const [s0, s1] of segs) {
        if (axis === 'x') B(s0, s1, fixed - .3, fixed + .3, 0, 1.1, 'curb', true);
        else B(fixed - .3, fixed + .3, s0, s1, 0, 1.1, 'curb', true);
      }
    };
    edge('x', I.z0 + .3, I.x0, I.x1); edge('x', I.z1 - .3, I.x0, I.x1); edge('z', I.x0 + .3, I.z0, I.z1); edge('z', I.x1 - .3, I.z0, I.z1);
  }
  island(CI, [{ axis: 'z', fixed: CI.x1 - .3, a: -428, b: -412 }, { axis: 'z', fixed: CI.x0 + .3, a: -538, b: -522 }, { axis: 'x', fixed: CI.z1 - .3, a: 136, b: 152 }]);
  island(PI_, [{ axis: 'z', fixed: PI_.x1 - .3, a: -538, b: -522 }]);
  /* bridges: a deck on pillars with rails along both sides */
  function bridge(x0, x1, z0, z1) {
    const alongX = x1 - x0 > z1 - z0;
    box(x1 - x0, .8, z1 - z0, M.concrete, (x0 + x1) / 2, -.4, (z0 + z1) / 2, root);
    if (alongX) { for (const z of [z0 + .2, z1 - .2]) B(x0, x1, z - .12, z + .12, 0, 1.1, 'steel', true); for (let x = x0 + 6; x < x1; x += 12) B(x - .8, x + .8, (z0 + z1) / 2 - 2, (z0 + z1) / 2 + 2, -8, -.8, 'concrete'); }
    else { for (const x of [x0 + .2, x1 - .2]) B(x - .12, x + .12, z0, z1, 0, 1.1, 'steel', true); for (let z = z0 + 6; z < z1; z += 12) B((x0 + x1) / 2 - 2, (x0 + x1) / 2 + 2, z - .8, z + .8, -8, -.8, 'concrete'); }
  }
  bridge(350, 380, -428, -412); bridge(-160, -130, -538, -522); bridge(136, 152, -400, -300);
  rd(336, -427, 432, -413); rd(418, -427, 432, -366);                /* to the airport's front road */
  rd(-170, -537, -120, -523);                                        /* between the islands */
  rd(137, -402, 151, -300);                                          /* the causeway to the city */

  /* a gatehouse with a barrier that lifts as you come up to it */
  const barriers = [];
  function gate(x, z, alongX, name, col) {
    /* the road runs along x (alongX) or along z; the gatehouse stands beside it */
    const gx = alongX ? x : x + 11, gz = alongX ? z - 11 : z;
    B(gx - 2.2, gx + 2.2, gz - 2.2, gz + 2.2, 0, 3, 'wall2', true); B(gx - 2.6, gx + 2.6, gz - 2.6, gz + 2.6, 3, 3.3, 'roof');
    B(gx - 2.25, gx + 2.25, gz - 1.2, gz + 1.2, 1.1, 2.4, 'glass');
    const arm = new T.Group(); arm.position.set(alongX ? x : x + 8, 1.05, alongX ? z - 8 : z); arm.rotation.y = alongX ? 0 : -Math.PI / 2; root.add(arm);
    const bar = box(.16, .16, 15, M.red, 0, 0, 7.5, arm); bar.castShadow = false;
    for (let k = 1; k < 7; k += 2) box(.17, .17, 1, M.wall2, 0, 0, k * 2 + .5, arm);
    B((alongX ? x : x + 8) - .3, (alongX ? x : x + 8) + .3, (alongX ? z - 8 : z) - .3, (alongX ? z - 8 : z) + .3, 0, 1.2, 'yellow', true);
    const guard = person(0x234a8f, 0x1b1d22, 0x1b1d22); guard.position.set(gx, 0, gz + (alongX ? 2.8 : 0)); if (!alongX) guard.position.x = gx - 2.8;
    sign(name, col, alongX ? x : x + 11, 4.2, alongX ? z - 13.5 : z, alongX ? Math.PI : -Math.PI / 2, 10);
    barriers.push({ arm, x, z, k: 0 });
  }
  gate(144, -410, false, 'SALTLINE MOTORS', '#ff6a5a');
  gate(-190, -530, true, 'SALTLINE SILICON', '#6ab8ff');

  /* ---------- Saltline Motors ---------- */
  rd(-130, -427, 340, -413); rd(137, -625, 151, -402); rd(-130, -537, 137, -523);
  /* the assembly hall: walls, a sawtooth roof, roller doors, stacks */
  { const x0 = -110, x1 = 100, z0 = -645, z1 = -548, H = 18;
    B(x0, x1, z0, z1, 0, H, 'wall', true);
    for (let x = x0 + 5; x < x1; x += 10) { B(x - 5, x + 1.5, z0, z1, H, H + 1.2, 'roof'); B(x + 1.5, x + 5, z0, z1, H, H + 3.2, 'glass'); }
    for (let x = x0 + 14; x < x1 - 8; x += 28) B(x - 4, x + 4, z1, z1 + .2, .2, 7, 'dark');
    for (let x = x0 + 4; x < x1; x += 14) B(x - 3, x + 3, z1, z1 + .15, 10, 13, 'glass');
    B(x1, x1 + .2, z0 + 10, z0 + 18, .2, 6, 'dark'); B(x1, x1 + .2, z0 + 30, z0 + 38, .2, 6, 'dark');
    sign('SALTLINE MOTORS', '#ff6a5a', (x0 + x1) / 2, 15, z1 + .4, 0, 44);
    for (const x of [-80, -60]) { const s = new T.Mesh(new T.CylinderGeometry(1.2, 1.6, 16, 12), M.steel); s.position.set(x, H + 8, z0 + 20); root.add(s); }
  }
  const stacks = [[-80, 34, -625], [-60, 34, -625], [-300, 22, -600]];
  /* the open assembly line: a canopy, a conveyor, robots, a paint booth */
  const LX0 = -100, LX1 = 90, LZ = -478;
  B(LX0 - 6, LX1 + 6, LZ - 34, LZ + 34, 9, 9.6, 'roof');
  for (let x = LX0 - 6; x <= LX1 + 6; x += 16) for (const z of [LZ - 34, LZ + 34]) B(x - .4, x + .4, z - .4, z + .4, 0, 9, 'steel', true);
  flat(LX1 - LX0 + 12, 68, M.concrete, (LX0 + LX1) / 2, .03, LZ);
  B(LX0, LX1, LZ - 1.6, LZ + 1.6, 0, .7, 'belt', true);
  for (let x = LX0; x <= LX1; x += 3) B(x - .06, x + .06, LZ - 1.65, LZ + 1.65, .7, .74, 'yellow');
  B(-10, 12, LZ - 4.5, LZ + 4.5, 0, 6, 'wall2', true); sign('PAINT', '#ffd58a', 1, 5, LZ + 4.7, 0, 5);
  const bodyGrey = mat(0x8d949e, { metalness: .5, roughness: .4 }), paints = [0xd6453d, 0x2e7dd1, 0xf2c14e, 0x23262e, 0xeeeae0, 0x2fa37b].map(c => mat(c, { metalness: .35, roughness: .35 }));
  const shells = [];
  for (let k = 0; k < 11; k++) {
    const g = new T.Group(); root.add(g);
    const b = new T.Mesh(new T.BoxGeometry(4.2, .8, 2), bodyGrey); b.position.y = 1.15; g.add(b);
    const c = new T.Mesh(new T.BoxGeometry(2.2, .6, 1.8), M.glass); c.position.set(-.2, 1.85, 0); g.add(c);
    shells.push({ g, b, u: k / 11, paint: paints[k % paints.length] });
  }
  const robots = [];
  for (const x of [-80, -60, -40, 30, 55, 75]) for (const s of [-1, 1]) {
    const z = LZ + s * 4.2; B(x - .8, x + .8, z - .8, z + .8, 0, .9, 'orange', true);
    const base = new T.Group(); base.position.set(x, .9, z); root.add(base);
    const a1 = new T.Group(); base.add(a1); box(.5, 2.4, .5, M.orange, 0, 1.2, 0, a1);
    const a2 = new T.Group(); a2.position.y = 2.4; a1.add(a2); box(.4, .4, 2.2, M.orange, 0, 0, -s * 1.1, a2); box(.3, .3, .5, M.dark, 0, -.2, -s * 2.2, a2);
    robots.push({ base, a1, a2, ph: x * .37 + s });
  }
  /* new cars waiting to go, the test track, loading docks and the outlet */
  const lot = []; for (let r = 0; r < 5; r++) for (let k = 0; k < 14; k++) lot.push([172 + k * 12, -640 + r * 18]);
  flat(176, 100, M.concrete, 254, .03, -594);
  for (const [x, z] of lot) { flat(.15, 5.5, M.line, x - 3, .04, z); }
  const carBodyG = new T.BoxGeometry(2.1, .8, 4.4), carCabG = new T.BoxGeometry(1.9, .6, 2.2);
  const bodies = new T.InstancedMesh(carBodyG, new T.MeshStandardMaterial({ roughness: .35, metalness: .35 }), lot.length), cabs = new T.InstancedMesh(carCabG, M.glass, lot.length);
  { const m4 = new T.Matrix4(), c = new T.Color(); lot.forEach(([x, z], n) => { bodies.setMatrixAt(n, m4.makeTranslation(x, .85, z)); cabs.setMatrixAt(n, m4.makeTranslation(x, 1.55, z - .2)); bodies.setColorAt(n, c.setHex([0xd6453d, 0x2e7dd1, 0xf2c14e, 0x23262e, 0xeeeae0, 0x2fa37b, 0x8e5bd0][n % 7])); }); }
  bodies.castShadow = true; root.add(bodies, cabs);
  for (let r = 0; r < 5; r++) addCollider(166, 340, -643 + r * 18, -637 + r * 18, 1.4);
  const track = new T.Mesh(new T.RingGeometry(30, 38, 48).rotateX(-Math.PI / 2), mat(0x3a3d44, { roughness: .9 })); track.scale.set(1.9, 1, 1); track.position.set(262, .035, -484); root.add(track);
  const runner = new T.Group(); root.add(runner);
  { const b = new T.Mesh(new T.BoxGeometry(2.1, .7, 4.4), mat(0xd6453d, { metalness: .4, roughness: .3 })); b.position.y = .75; runner.add(b); const c = new T.Mesh(new T.BoxGeometry(1.8, .5, 1.9), M.glass); c.position.set(0, 1.35, -.3); runner.add(c); }
  B(106, 110, -640, -600, 0, 2.2, 'concrete', true);
  for (let k = 0; k < 3; k++) for (let h = 0; h < 2; h++) B(112, 124, -652 + k * 3.2, -649.6 + k * 3.2, h * 2.6, h * 2.6 + 2.5, ['red', 'blue', 'teal'][(k + h) % 3], true);
  { const t = new T.Mesh(new T.CylinderGeometry(4, 4, 6, 16), M.wall2); t.position.set(-118, 22, -455); root.add(t); B(-121, -115, -458, -452, 0, 19, 'steel', true); sign('SALTLINE MOTORS', '#ff6a5a', -118, 22, -450.9, 0, 7); }
  for (let k = 0; k < 10; k++) flat(.15, 5, M.line, -100 + k * 6, .04, -435);
  flat(70, 12, M.concrete, -70, .03, -435);
  /* the outlet and the canteen */
  B(170, 212, -545, -530, 0, 5, 'glass'); B(169, 213, -546, -529, 5, 5.5, 'roof'); addCollider(170, 212, -545, -532, 5);
  sign('FACTORY OUTLET', '#ff6a5a', 191, 6.3, -529.6, 0, 12);
  B(222, 236, -545, -533, 0, 3.5, 'wall2', true); B(221, 237, -546, -531, 3.5, 3.8, 'red'); sign('CANTEEN', '#ffd58a', 229, 4.4, -530.9, 0, 7);
  activity(191, -527, 'Buy a new car off the line · $600', 600, () => {
    const c = makeCar(pick(['sport', 'sedan', 'muscle', 'suv']), 191, -519, Math.PI / 2, pick([0xd6453d, 0x2e7dd1, 0xf2c14e, 0x23262e, 0xeeeae0]));
    c.keep = true; banner('Saltline Motors', 'Your new car is waiting out front', '#ff6a5a', 2.4);
  }, 2);
  activity(229, -528.4, 'Canteen lunch · $8', 8, () => { if (typeof feed13 === 'function') feed13(40, 'Canteen lunch'); }, 1.8);
  try { for (const [x, z, yaw] of [[118, -590, -Math.PI / 2], [118, -575, -Math.PI / 2]]) { const c = makeCar('boxtruck', x, z, yaw); c.keep = true; c.driver = null; c.ai = null; } } catch (e) {}

  /* ---------- Saltline Silicon ---------- */
  rd(-160, -537, -625, -523); rd(-407, -645, -393, -537);
  { const x0 = -625, x1 = -425, z0 = -650, z1 = -552, H = 16;
    B(x0, x1, z0, z1, 0, H, 'wall2', true); B(x0 - .2, x1 + .2, z1 - .2, z1 + .2, 6, 9, 'glass'); B(x0 - .5, x1 + .5, z0 - .5, z1 + .5, H, H + .6, 'roof');
    for (let x = x0 + 10; x < x1 - 10; x += 8) for (let z = z0 + 8; z < z1 - 20; z += 6) B(x - 3, x + 3, z - 2, z + 2, H + .6, H + 1.2, 'solar');
    for (let x = x0 + 20; x < x1; x += 40) B(x - 4, x + 4, z1 - 16, z1 - 8, H + .6, H + 3.6, 'steel');
    sign('SALTLINE SILICON', '#6ab8ff', (x0 + x1) / 2, 12.5, z1 + .4, 0, 40);
    B(-540, -510, z1, z1 + .2, .2, 5, 'dark');
  }
  { const x0 = -380, x1 = -320, z0 = -650, z1 = -600, H = 34;
    B(x0, x1, z0, z1, 0, H, 'glass', true);
    for (let y = 4; y < H; y += 4) B(x0 - .2, x1 + .2, z0 - .2, z1 + .2, y - .2, y + .2, 'steel');
    for (let x = x0; x <= x1; x += 6) B(x - .25, x + .25, z1, z1 + .3, 0, H, 'steel');
    B(x0 - 1, x1 + 1, z0 - 1, z1 + 1, H, H + 1, 'roof'); sign('SALTLINE SILICON', '#6ab8ff', (x0 + x1) / 2, H - 3, z1 + .5, 0, 24);
  }
  const leds = [];
  for (let k = 0; k < 3; k++) {
    const z0 = -590 + k * 16, x0 = -300, x1 = -180;
    B(x0, x1, z0, z0 + 10, 0, 6, 'wall', true); B(x0 - .4, x1 + .4, z0 - .4, z0 + 10.4, 6, 6.5, 'roof');
    for (let x = x0 + 4; x < x1 - 2; x += 5) leds.push([x, 2 + (x % 3), z0 + 10.08]);
    sign('DATA HALL ' + (k + 1), '#40ffa0', x0 + 10, 4.6, z0 + 10.2, 0, 6);
  }
  const ledIM = new T.InstancedMesh(new T.BoxGeometry(2.6, .14, .06), M.led, leds.length);
  { const m4 = new T.Matrix4(); leds.forEach(([x, y, z], n) => ledIM.setMatrixAt(n, m4.makeTranslation(x, y, z))); } root.add(ledIM);
  for (const x of [-232, -200]) { const t = new T.Mesh(new T.CylinderGeometry(9, 12, 26, 20, 1, true), M.wall2); t.position.set(x, 13, -628); root.add(t); addCollider(x - 10, x + 10, -638, -618, 26); }
  const dishes = [];
  for (const x of [-620, -600, -580]) {
    B(x - .3, x + .3, -505.3, -504.7, 0, 3, 'steel', true);
    const d = new T.Mesh(new T.SphereGeometry(3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3.2), M.wall2); d.material = d.material.clone(); d.material.side = T.DoubleSide;
    const g = new T.Group(); g.position.set(x, 3.4, -505); d.rotation.x = -Math.PI / 2 - .5; g.add(d); root.add(g); dishes.push(g);
  }
  for (let k = 0; k < 4; k++) for (let h = 0; h < 3 - (k % 2); h++) B(-380 + k * 13, -368 + k * 13, -515, -509, h * 2.6, h * 2.6 + 2.5, ['blue', 'red', 'green', 'orange'][(k + h) % 4], true);
  flat(180, 56, M.concrete, -530, .03, -480);
  for (let k = 0; k < 24; k++) flat(.15, 5, M.line, -612 + k * 7, .04, -497), flat(.15, 5, M.line, -612 + k * 7, .04, -463);
  B(-250, -236, -515, -503, 0, 3.5, 'wall2', true); B(-251, -235, -516, -502, 3.5, 3.8, 'blue'); sign('CANTEEN', '#6ab8ff', -243, 4.4, -502, 0, 7);
  activity(-243, -499.5, 'Canteen lunch · $8', 8, () => { if (typeof feed13 === 'function') feed13(40, 'Canteen lunch'); }, 1.8);
  try { for (const [x, z] of [[-590, -497], [-562, -497], [-534, -463], [-506, -463]]) { const c = makeCar(pick(['sedan', 'hatch', 'suv']), x, z, 0); c.keep = true; c.driver = null; c.ai = null; }
    for (const [x, z] of [[-330, -492], [-312, -492]]) { const c = makeCar('boxtruck', x, z, 0); c.keep = true; c.driver = null; c.ai = null; } } catch (e) {}

  /* ---------- build the instanced boxes ---------- */
  { const m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), sc = new T.Vector3(), geo = new T.BoxGeometry(1, 1, 1);
    for (const [k, list] of Object.entries(BOX)) {
      const im = new T.InstancedMesh(geo, M[k], list.length);
      list.forEach(([x, y, z, w, h, d], n) => im.setMatrixAt(n, m4.compose(v.set(x, y, z), q.identity(), sc.set(w, h, d))));
      im.castShadow = k !== 'glass' && k !== 'line'; im.receiveShadow = true; root.add(im);
    } }

  /* ---------- on the map and in the travel list ---------- */
  if (typeof PLACES !== 'undefined') { PLACES.motors_isle = { x: 191, z: -525, name: 'Saltline Motors', c: '#ff6a5a', icon: '★' }; PLACES.silicon_isle = { x: -243, z: -498, name: 'Saltline Silicon', c: '#6ab8ff', icon: '★' }; }
  if (typeof PAINTS !== 'undefined') PAINTS.push([CI.x0, CI.z0, CI.x1, CI.z1, rgb(0x667a58)], [PI_.x0, PI_.z0, PI_.x1, PI_.z1, rgb(0x667a58)],
    [-110, -645, 100, -548, rgb(0xd9dde3)], [-625, -650, -425, -552, rgb(0xf4f6f8)], [350, -428, 432, -412, rgb(0x2c303b)], [-170, -538, -120, -522, rgb(0x2c303b)], [136, -402, 152, -300, rgb(0x2c303b)]);
  if (typeof TRAVEL !== 'undefined') TRAVEL.push({ id: 'motors_isle', name: 'Saltline Motors', sub: 'Car factory island', art: 'b_shop', x: 144, z: -395, yaw: Math.PI }, { id: 'silicon_isle', name: 'Saltline Silicon', sub: 'Computer factory island', art: 'b_shop', x: -200, z: -520, yaw: -Math.PI / 2 });

  /* ---------- moving parts ---------- */
  let t = 0, sT = 0;
  const step = FXM.guard('factory islands', dt => {
    const near = P.z < -200 && P.x > -800 && P.x < 520;
    root.visible = near || !!(window.__airport && window.__airport.flight);
    if (!near) return;
    t += dt;
    for (const b of barriers) {
      const open = Math.hypot(P.x - b.x, P.z - b.z) < 22 || cars.some(c => !c.dead && Math.abs(c.vx) + Math.abs(c.vz) > .5 && Math.hypot(c.x - b.x, c.z - b.z) < 16);
      b.k = lerp(b.k, open ? 1 : 0, Math.min(1, dt * 2.5)); b.arm.rotation.x = -b.k * 1.35;
    }
    if (Math.abs(P.x - 0) < 330 && P.z < -330) {
      /* the line moves on, the robots weld, bodies come out of the paint booth in colour */
      for (const s of shells) {
        s.u = (s.u + dt * .018) % 1; const x = lerp(LX0 + 3, LX1 - 3, s.u);
        s.g.position.set(x, .2, LZ); s.b.material = x > 1 ? s.paint : bodyGrey;
      }
      for (const r of robots) { const k = t * 1.6 + r.ph; r.base.rotation.y = Math.sin(k * .5) * .6; r.a1.rotation.x = Math.sin(k) * .35; r.a2.rotation.x = -.4 + Math.sin(k * 1.7) * .4; }
      const a = t * .35; runner.position.set(262 + Math.cos(a) * 34 * 1.9, 0, -484 + Math.sin(a) * 34); runner.rotation.y = Math.atan2(-Math.sin(a) * 34 * 1.9, Math.cos(a) * 34);
      if ((sT -= dt) <= 0) { sT = .3; for (const [x, y, z] of stacks) if (typeof puff === 'function') puff('smoke', x, y, z, 1, 1.5, 1.6, 4, 2.2); }
    }
    if (P.x < -100) {
      M.led.emissiveIntensity = 1 + Math.abs(Math.sin(t * 3.1)) * 1.4;
      for (const d of dishes) d.rotation.y = Math.sin(t * .1 + d.position.x) * .8;
    }
  });
  const _tickFI = tick;
  tick = dt => { _tickFI(dt); step(dt); };
  window.__factories = { motors: CI, silicon: PI_, barriers: barriers.length, shells: shells.length, robots: robots.length, newCars: lot.length, leds: leds.length };
} catch (e) { console.error('factory-islands: this feature failed to start and is off', e); }
