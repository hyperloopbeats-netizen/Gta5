/* =====================================================================
   SALTLINE STATE PRISON (80 parts: 50 below, and 30 more in the second list)
   A new district past the far west edge, reached by a causeway from the
   West Side. The main cell complex is about three times the hospital's
   floor area. The 50 parts, numbered in the code below:
    1 main perimeter wall        2 razor wire on the wall    3 outer fence
    4 razor wire on the fence    5 gravel strip between       6 guard towers
    7 tower searchlights         8 main sliding gate          9 inner sally-port gate
   10 gatehouse booth            11 causeway road             12 visitor parking
   13 visitor centre             14 metal detector arch       15 flagpole
   16 cell block A               17 cell block B              18 central hall
   19 control tower              20 barred cell windows       21 rooftop units
   22 north exercise yard        23 basketball court          24 weight pen
   25 running track             26 picnic tables             27 garden plots
   28 inner yard fences          29 mess hall                 30 kitchen loading dock
   31 laundry                    32 chapel                    33 library
   34 infirmary                  35 workshop                  36 solitary block
   37 intake and processing      38 administration            39 dog kennels
   40 water tower                41 power substation          42 helipad
   43 prison buses               44 patrol cars               45 floodlight masts
   46 cameras on the walls       47 PA loudspeakers           48 warning signs
   49 inner patrol road          50 people: tower guards with rifles, foot
      guards with and without guns, dog handlers with dogs, inmates in orange
   If you get inside without being a prisoner, the PA warns you, towers
   and armed guards open fire, dogs are let loose and you get a wanted
   level. Prisoners come here from arrest.js at four stars or more.
   ===================================================================== */
try {
  const X0 = -1135, X1p = -935, Z0 = -150, Z1 = 150, CX = (X0 + X1p) / 2;
  const root = new T.Group(); root.name = 'prison'; scene.add(root);
  const TOUCH_ = typeof TOUCH !== 'undefined' && TOUCH;

  /* ---------- instanced box builder: one draw call per material ---------- */
  const MATS = {
    concrete: mat(0xb9b4aa, { roughness: .95 }), dark: mat(0x6f6b66, { roughness: .95 }), top: mat(0x8e8a82), steel: mat(0x55606b, { metalness: .6, roughness: .4 }),
    fence: new T.MeshStandardMaterial({ color: 0x9aa3ad, metalness: .5, roughness: .5, transparent: true, opacity: .32, depthWrite: false }),
    orange: mat(0xff7a1a), win: mat(0x1c2633, { metalness: .4, roughness: .2 }), roof: mat(0x4a4d52), grass: mat(0x4e7d43, { roughness: 1 }), gravel: mat(0x8d877c, { roughness: 1 }),
    court: mat(0x2f6f9a), track: mat(0xa8452f), wood: mat(0x8a5f3c), white: mat(0xeef0f2), yellow: mat(0xf2c232), red: mat(0xc8262e), blue: mat(0x2a4fa0), green: mat(0x2f8a3f),
    lamp: lit(0xfff1c8), redLamp: lit(0xff3030), glass: new T.MeshStandardMaterial({ color: 0x86b4d6, metalness: .6, roughness: .1, transparent: true, opacity: .55 }),
  };
  const BOXES = {};
  const B = (x0, x1, z0, z1, y0, y1, m, solid) => {
    (BOXES[m] || (BOXES[m] = [])).push([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)]);
    if (solid) addCollider(Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1), y1);
  };
  const building = (x0, x1, z0, z1, h, m = 'concrete', name) => {
    B(x0, x1, z0, z1, 0, h, m, true); B(x0 - .3, x1 + .3, z0 - .3, z1 + .3, h, h + .5, 'top');
    if (name) sign(name, '#ffffff', (x0 + x1) / 2, Math.min(h - 1, 5), z1 + .4, 0, Math.min(14, (x1 - x0) * .8));
  };
  const windows = (x0, x1, z, rows, face = 1) => { for (let r = 0; r < rows; r++) for (let x = x0 + 2; x < x1 - 1.5; x += 4) { const y = 2.5 + r * 3.4; B(x - .5, x + .5, z, z + face * .15, y, y + 1.6, 'win'); for (const e of [-.3, 0, .3]) B(x + e - .04, x + e + .04, z + face * .16, z + face * .22, y, y + 1.6, 'steel'); } };
  const windowsZ = (z0, z1, x, rows, face = 1) => { for (let r = 0; r < rows; r++) for (let z = z0 + 2; z < z1 - 1.5; z += 4) { const y = 2.5 + r * 3.4; B(x, x + face * .15, z - .5, z + .5, y, y + 1.6, 'win'); for (const e of [-.3, 0, .3]) B(x + face * .16, x + face * .22, z + e - .04, z + e + .04, y, y + 1.6, 'steel'); } };

  /* ground and the causeway (11) */
  const land = box(247, 1.4, 600, mat(0x5d6a52, { roughness: 1 }), -1021.5, -.72, 0, root); land.receiveShadow = true;
  flat(X1p - X0, Z1 - Z0, MATS.gravel, CX, .01, 0);
  if (typeof road10 === 'function') road10(-930, -7, -875, 7); else flat(55, 14, MATS.dark, -902, .02, 0);

  /* 1-5: wall, razor wire, outer fence, gravel strip */
  const GATE = 8, WH = 7;
  B(X0, X1p, Z0 - 1, Z0, 0, WH, 'concrete', true); B(X0, X1p, Z1, Z1 + 1, 0, WH, 'concrete', true); B(X0 - 1, X0, Z0, Z1, 0, WH, 'concrete', true);
  B(X1p, X1p + 1, Z0, -GATE, 0, WH, 'concrete', true); B(X1p, X1p + 1, GATE, Z1, 0, WH, 'concrete', true);
  B(X1p - .2, X1p + 1.2, -GATE - 1.5, -GATE, 0, WH + 2, 'dark', true); B(X1p - .2, X1p + 1.2, GATE, GATE + 1.5, 0, WH + 2, 'dark', true); B(X1p - .2, X1p + 1.2, -GATE - 1.5, GATE + 1.5, WH + 2, WH + 3, 'dark');
  const OF = 6;
  B(X0 - OF - .1, X1p + OF + .1, Z0 - OF - .1, Z0 - OF, 0, 5, 'fence', true); B(X0 - OF - .1, X1p + OF + .1, Z1 + OF, Z1 + OF + .1, 0, 5, 'fence', true); B(X0 - OF - .1, X0 - OF, Z0 - OF, Z1 + OF, 0, 5, 'fence', true);
  B(X1p + OF, X1p + OF + .1, Z0 - OF, -GATE - 2, 0, 5, 'fence', true); B(X1p + OF, X1p + OF + .1, GATE + 2, Z1 + OF, 0, 5, 'fence', true);
  for (let x = X0 - OF; x <= X1p + OF; x += 4) for (const z of [Z0 - OF, Z1 + OF]) B(x - .06, x + .06, z - .06, z + .06, 0, 5.2, 'steel');
  flat(X1p - X0 + OF * 2, OF, MATS.gravel, CX, .012, Z0 - OF / 2); flat(X1p - X0 + OF * 2, OF, MATS.gravel, CX, .012, Z1 + OF / 2);
  const coil = new T.TorusGeometry(.42, .04, 4, 10);
  const coils = [];
  const coilLine = (ax, az, bx, bz, y) => { const n = Math.floor(Math.hypot(bx - ax, bz - az) / .7); for (let i = 0; i < n; i++) coils.push([ax + (bx - ax) * i / n, y, az + (bz - az) * i / n, Math.atan2(bx - ax, bz - az)]); };
  coilLine(X0, Z0 - .5, X1p, Z0 - .5, WH + .4); coilLine(X0, Z1 + .5, X1p, Z1 + .5, WH + .4); coilLine(X0 - .5, Z0, X0 - .5, Z1, WH + .4); coilLine(X1p + .5, Z0, X1p + .5, -GATE - 1.5, WH + .4); coilLine(X1p + .5, GATE + 1.5, X1p + .5, Z1, WH + .4);
  coilLine(X0 - OF, Z0 - OF, X1p + OF, Z0 - OF, 5.4); coilLine(X0 - OF, Z1 + OF, X1p + OF, Z1 + OF, 5.4); coilLine(X0 - OF, Z0 - OF, X0 - OF, Z1 + OF, 5.4);
  { const m = new T.InstancedMesh(coil, MATS.steel, coils.length), o = new T.Object3D(); coils.forEach(([x, y, z, r], i) => { o.position.set(x, y, z); o.rotation.set(0, r, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); root.add(m); }

  /* 49: inner patrol road */
  for (const [a, b, c, d] of [[X0, X1p, Z0, Z0 + 8], [X0, X1p, Z1 - 8, Z1], [X0, X0 + 8, Z0, Z1], [X1p - 8, X1p, Z0, Z1]]) flat(b - a, d - c, MATS.dark, (a + b) / 2, .02, (c + d) / 2);
  flat(X1p - 8 - (-972), 16, MATS.dark, (X1p - 8 - 972) / 2, .021, 0);

  /* 6-7: guard towers with searchlights */
  const TOWERS = [[X0 + 2, Z0 + 2], [X1p - 2, Z0 + 2], [X0 + 2, Z1 - 2], [X1p - 2, Z1 - 2], [X0 + 2, 0], [CX, Z1 - 2]];
  const beamM = new T.MeshBasicMaterial({ color: 0xfff4d0, transparent: true, opacity: .08, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
  const beams = [];
  for (const [x, z] of TOWERS) {
    for (const [dx, dz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) B(x + dx - .25, x + dx + .25, z + dz - .25, z + dz + .25, 0, 11, 'steel');
    B(x - 1.8, x + 1.8, z - 1.8, z + 1.8, 0, 1, 'concrete', true);
    B(x - 2.6, x + 2.6, z - 2.6, z + 2.6, 11, 11.4, 'dark'); B(x - 2.4, x + 2.4, z - 2.4, z + 2.4, 11.4, 12.3, 'concrete'); B(x - 2.4, x + 2.4, z - 2.4, z + 2.4, 12.3, 13.8, 'glass'); B(x - 2.9, x + 2.9, z - 2.9, z + 2.9, 13.8, 14.3, 'roof');
    B(x - .3, x + .3, z - .3, z + .3, 14.3, 14.9, 'lamp');
    const beam = new T.Mesh(new T.ConeGeometry(6, 26, 14, 1, true), beamM); beam.geometry.translate(0, -13, 0); beam.position.set(x, 14.5, z); root.add(beam); beams.push({ m: beam, a: rand(6.3), x, z });
  }

  /* 8-10: gates and gatehouse */
  const gateMesh = box(1, WH + 1, GATE * 2, MATS.steel, X1p + .5, (WH + 1) / 2, 0, root);
  addCollider(X1p - .2, X1p + 1.2, -GATE, GATE, WH + 1); const gateCol = colliders[colliders.length - 1];
  const innerGate = box(1, 5, 16, MATS.steel, X1p - 24, 2.5, 0, root);
  addCollider(X1p - 24.5, X1p - 23.5, -8, 8, 5); const innerCol = colliders[colliders.length - 1];
  for (const e of [-1, 1]) B(X1p - 30, X1p - 1, e * 8, e * 8 + e * .2, 0, 4, 'fence', true);
  building(X1p - 20, X1p - 14, 10, 16, 3.2, 'concrete'); B(X1p - 20.1, X1p - 13.9, 10.5, 15.5, 1.2, 2.6, 'glass'); B(X1p - 21, X1p - 13, 9.5, 16.5, 3.2, 3.5, 'red');
  const gates = { outer: 0, inner: 0 };

  /* 12-15: visitor parking, visitor centre, metal detector, flagpole (outside the wall) */
  flat(24, 56, MATS.dark, -917, .022, 44); flat(24, 56, MATS.dark, -917, .022, -44);
  for (let z = 20; z <= 68; z += 3.2) for (const s of [-1, 1]) B(-927, -926.8, s * z - 1.3, s * z + 1.3, .03, .04, 'white');
  building(-928, -908, -80, -64, 5, 'white', 'VISITOR CENTRE'); B(-927, -909, -63.9, -63.6, 1, 3.6, 'glass');
  B(-920, -919.7, -71, -70.7, 0, 2.6, 'steel'); B(-916.3, -916, -71, -70.7, 0, 2.6, 'steel'); B(-920, -916, -71, -70.7, 2.5, 2.9, 'steel');
  B(-912.2, -911.8, -58.2, -57.8, 0, 12, 'white'); { const flag = box(2.6, 1.6, .05, MATS.blue, -910.8, 11, -58, root); flag.userData.flag = true; }
  sign('SALTLINE STATE PRISON', '#ffb347', -924, 9.6, 10, Math.PI / 2, 16);
  /* 48: warning signs */
  for (let z = Z0 + 20; z < Z1; z += 40) { B(X1p + OF + .2, X1p + OF + .3, z - 1, z + 1, 1.6, 2.6, 'yellow'); B(X1p + OF + .31, X1p + OF + .32, z - .8, z + .8, 1.8, 2.4, 'red'); }
  sign('RESTRICTED AREA', '#ff5a5a', X1p + OF + .4, 3.4, -30, Math.PI / 2, 10);

  /* 16-21: the main complex: two cell blocks, the central hall and the control tower */
  building(-1120, -1082, -125, 125, 13, 'concrete', 'CELL BLOCK A');
  building(-1010, -972, -125, 125, 13, 'concrete', 'CELL BLOCK B');
  building(-1082, -1010, -22, 22, 10, 'dark', 'CENTRAL HALL');
  B(-1058, -1034, -10, 10, 10, 22, 'concrete'); B(-1059, -1033, -11, 11, 22, 26, 'glass'); B(-1060, -1032, -12, 12, 26, 27, 'roof');
  B(-1047, -1045, -1, 1, 27, 31, 'steel'); B(-1046.5, -1045.5, -.5, .5, 31, 31.8, 'redLamp');
  for (const [a, b] of [[-1120, -1082], [-1010, -972]]) { windowsZ(-125, 125, a, 3, -1); windowsZ(-125, 125, b, 3, 1); windows(a, b, 125, 3, 1); windows(a, b, -125, 3, -1); }
  windows(-1082, -1010, 22, 2, 1); windows(-1082, -1010, -22, 2, -1);
  for (const [x, z] of [[-1101, -80], [-1101, 0], [-1101, 80], [-991, -80], [-991, 0], [-991, 80]]) { B(x - 4, x + 4, z - 3, z + 3, 13.5, 15.5, 'steel'); B(x - 1, x + 1, z - 1, z + 1, 15.5, 16.5, 'dark'); }

  /* 22-28: north exercise yard */
  const YX0 = -1078, YX1 = -1014, YZ0 = 28, YZ1 = 140;
  flat(YX1 - YX0, YZ1 - YZ0, MATS.grass, (YX0 + YX1) / 2, .03, (YZ0 + YZ1) / 2);
  for (const [a, b, c, d] of [[YX0, YX1, YZ0, YZ0 + .1], [YX0, YX0 + .1, YZ0, YZ1], [YX1 - .1, YX1, YZ0, YZ1]]) B(a, b, c, d, 0, 4.5, 'fence', true);
  flat(28, 15, MATS.court, -1064, .04, 50); for (const z of [43.5, 56.5]) { B(-1064.1, -1063.9, z - .1, z + .1, 0, 3, 'steel'); B(-1064.8, -1063.2, z - .05, z + .05, 2.6, 3.6, 'white'); }
  flat(14, 12, MATS.gravel, -1024, .04, 48); for (let k = 0; k < 4; k++) { B(-1029 + k * 3, -1028 + k * 3, 45, 45.4, 0, .5, 'steel'); B(-1029.4 + k * 3, -1027.6 + k * 3, 44.9, 45.5, .5, .62, 'dark'); }
  B(-1031, -1017, 41.9, 42, 0, 3, 'fence');
  { const R = 20, cz = 100, cx = -1046; for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2, x = cx + Math.cos(a) * R * 1.3, z = cz + Math.sin(a) * R; B(x - 1.2, x + 1.2, z - 1.2, z + 1.2, .035, .045, 'track'); } }
  for (const [x, z] of [[-1070, 75], [-1070, 82], [-1024, 75], [-1024, 82]]) { B(x - 1, x + 1, z - .5, z + .5, .7, .8, 'wood', true); for (const e of [-.8, .8]) B(x - 1, x + 1, z + e - .15, z + e + .15, .4, .45, 'wood'); }
  for (let k = 0; k < 4; k++) flat(4, 6, mat(0x5a3d26, { roughness: 1 }), -1072 + k * 5, .04, 132), B(-1074 + k * 5, -1070 + k * 5, 131.9, 132.1, 0, .3, 'wood');

  /* 29-36: south service buildings */
  building(-1075, -1035, -138, -104, 6, 'concrete', 'MESS HALL'); B(-1035, -1028, -128, -116, 0, 1.2, 'dark', true); B(-1034.5, -1028.5, -127.5, -116.5, 1.2, 4, 'steel');
  building(-1026, -1014, -138, -108, 5, 'white', 'LAUNDRY'); B(-1022, -1019, -120, -117, 5, 8, 'steel');
  building(-1075, -1062, -96, -76, 7, 'white', 'CHAPEL'); B(-1069.2, -1067.8, -86.7, -85.3, 7, 10.5, 'white'); B(-1069.6, -1067.4, -86.2, -85.8, 9.2, 9.6, 'white');
  building(-1058, -1038, -96, -76, 5, 'concrete', 'LIBRARY');
  building(-1034, -1014, -96, -72, 5, 'white', 'INFIRMARY'); B(-1024.6, -1023.4, -71.9, -71.8, 3, 5, 'red'); B(-1025.5, -1022.5, -71.9, -71.8, 3.6, 4.4, 'red');
  building(-1075, -1050, -66, -36, 6, 'dark', 'WORKSHOP'); for (let k = 0; k < 3; k++) B(-1072 + k * 8, -1068 + k * 8, -36, -35.9, .5, 4, 'steel');
  building(-1046, -1030, -64, -40, 4, 'dark', 'SOLITARY'); windows(-1046, -1030, -40, 1, 1);

  /* 37-38: intake and administration, east strip */
  building(-966, -946, -62, -26, 7, 'white', 'INTAKE'); B(-965, -947, -25.9, -25.6, 1, 4, 'glass');
  building(-966, -946, 26, 62, 9, 'white', 'ADMINISTRATION'); windows(-966, -946, 62, 2, 1);
  /* 39: dog kennels */
  B(-966, -946, 72, 86, 0, .2, 'concrete'); for (let k = 0; k <= 5; k++) B(-966 + k * 4, -965.9 + k * 4, 72, 86, 0, 2.4, 'fence', k === 0 || k === 5); B(-966, -946, 85.9, 86, 0, 2.4, 'fence', true); B(-966.5, -945.5, 72, 86, 2.4, 2.6, 'roof');
  /* 40: water tower */
  for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) B(-955 + dx - .2, -955 + dx + .2, -112 + dz - .2, -112 + dz + .2, 0, 14, 'steel');
  { const t = new T.Mesh(new T.CylinderGeometry(4.5, 4.5, 6, 20), MATS.white); t.position.set(-955, 17, -112); root.add(t); const c = new T.Mesh(new T.ConeGeometry(4.8, 2, 20), MATS.roof); c.position.set(-955, 21, -112); root.add(c); addCollider(-957.5, -952.5, -114.5, -109.5, 20); }
  /* 41: power substation */
  B(-966, -946, -145, -128, 0, .2, 'concrete'); B(-966, -946, -128.1, -128, 0, 3, 'fence', true); for (let k = 0; k < 3; k++) { B(-963 + k * 6, -959 + k * 6, -142, -137, 0, 3.2, 'dark', true); B(-962 + k * 6, -961.6 + k * 6, -140, -139.6, 3.2, 5, 'steel'); }
  /* 42: helipad */
  { const pad = new T.Mesh(new T.CylinderGeometry(8, 8, .3, 24), MATS.dark); pad.position.set(-956, .16, 110); root.add(pad); B(-959, -958, 106, 114, .32, .34, 'yellow'); B(-954, -953, 106, 114, .32, .34, 'yellow'); B(-958, -954, 109.5, 110.5, .32, .34, 'yellow'); }
  /* 43-44: buses and patrol cars */
  const parked = [];
  if (typeof makeCar === 'function') {
    for (const [t, x, z, yaw, col] of [['citybus', -960, -8, Math.PI / 2, 0xf2f4f6], ['citybus', -960, 8, Math.PI / 2, 0xf2f4f6], ['police', -950, -18, 0, 0x17181d], ['police', -944, -18, 0, 0x17181d], ['sedan', -915, -30, 0, 0x2e7dd1]]) {
      try { const c = makeCar(t, x, z, yaw, col); if (c) { c.keep = true; c.driver = null; c.prison = true; parked.push(c); } } catch (e) { /* that car type is missing in this build */ }
    }
  }
  /* 45-47: floodlights, cameras, PA speakers */
  for (const [x, z] of [[-1046, 60], [-1046, 130], [-1046, -55], [-960, 0], [-1125, 0], [-955, -95]]) { B(x - .2, x + .2, z - .2, z + .2, 0, 16, 'steel'); B(x - 1.6, x + 1.6, z - .3, z + .3, 16, 16.2, 'steel'); for (const e of [-1.1, 0, 1.1]) B(x + e - .4, x + e + .4, z - .35, z + .35, 16.2, 16.9, 'lamp'); }
  for (let x = X0 + 10; x < X1p; x += 30) for (const z of [Z0 + .1, Z1 - .1]) { B(x - .25, x + .25, z - .2, z + .2, WH - .2, WH + .3, 'dark'); B(x - .08, x + .08, z - .35, z + .35, WH + .1, WH + .2, 'redLamp'); }
  for (const [x, z] of [[-1046, 30], [-1046, -28], [-1012, 100], [-975, -30]]) { B(x - .06, x + .06, z - .06, z + .06, 0, 6, 'steel'); B(x - .5, x + .5, z - .3, z + .3, 6, 6.7, 'dark'); }

  /* ---------- 30 more parts (51-80) ----------
     51 causeway boom barrier     52 tyre spikes at the gate      53 speed bumps
     54 sally-port cones          55 bus stop for visitors         56 parking booth
     57 vending machines          58 yard phone booths             59 bleachers by the court
     60 pull-up bars              61 handball wall                 62 yard benches
     63 bins                      64 laundry carts and lines       65 delivery truck at the dock
     66 dumpsters                 67 greenhouse                    68 vegetable rows
     69 staff break trailer       70 armory                        71 K9 training course
     72 rooftop sniper nests      73 satellite dish                74 emergency siren pole
     75 fire hydrants             76 dome cameras in the yard      77 chapel bell
     78 second court             79 gym building                   80 perimeter motion lights */
  B(-898, -897.6, 8.5, 9, 0, 1.2, 'steel'); const boom = box(.2, .2, 9, MATS.red, -897.8, 1.15, 13, root);
  for (let z = -7; z < 7; z += .6) B(X1p + 3, X1p + 3.3, z, z + .12, 0, .12, 'steel');
  for (const x of [X1p - 40, X1p - 70, -1100, -1050]) { B(x - .4, x + .4, Z0 + 1, Z0 + 7, 0, .12, 'yellow'); B(x - .4, x + .4, Z1 - 7, Z1 - 1, 0, .12, 'yellow'); }
  for (let k = 0; k < 6; k++) { const z = -7 + k * 2.8; B(X1p - 28.3, X1p - 27.7, z - .3, z + .3, 0, .8, 'orange'); }
  B(-905, -902, 24, 24.2, 0, 2.6, 'glass'); B(-905.2, -901.8, 23.6, 25, 2.6, 2.8, 'roof'); B(-904.5, -902.5, 24.4, 25, .45, .55, 'wood');
  building(-906, -903, -12, -9, 2.6, 'white'); B(-906.1, -902.9, -11.5, -9.5, 1.1, 2.1, 'glass');
  for (let k = 0; k < 3; k++) { B(-914 + k * 1.2, -913 + k * 1.2, -64.6, -63.9, 0, 1.9, ['red', 'blue', 'green'][k], true); B(-913.9 + k * 1.2, -913.1 + k * 1.2, -64.65, -64.6, .9, 1.7, 'lamp'); }
  for (let k = 0; k < 3; k++) { const x = -1076 + k * 1.6; B(x - .5, x + .5, 30, 30.9, 0, 2.2, 'blue'); B(x - .35, x + .35, 30.9, 31, .9, 1.7, 'glass'); }
  for (let r = 0; r < 4; r++) B(-1078, -1050, 57.5 + r * .9, 58.3 + r * .9, 0, .45 + r * .45, 'steel');
  for (let k = 0; k < 3; k++) { const x = -1042 + k * 2.4; B(x - .06, x + .06, 56, 56.12, 0, 2.6, 'steel'); B(x + 2.3, x + 2.42, 56, 56.12, 0, 2.6, 'steel'); B(x, x + 2.4, 56, 56.12, 2.5, 2.6, 'steel'); }
  B(-1034, -1024, 66, 66.5, 0, 5, 'concrete', true);
  for (const [x, z] of [[-1074, 100], [-1018, 100], [-1074, 120], [-1018, 120], [-1050, 70]]) { B(x - 1, x + 1, z - .25, z + .25, .42, .5, 'wood'); for (const e of [-.8, .8]) B(x + e - .06, x + e + .06, z - .2, z + .2, 0, .42, 'steel'); }
  for (const [x, z] of [[-1070, 36], [-1020, 36], [-1046, 138], [-968, 0], [-1040, -100]]) B(x - .35, x + .35, z - .35, z + .35, 0, 1, 'green', true);
  for (let k = 0; k < 3; k++) { const x = -1024 + k * 1.6; B(x - .6, x + .6, -104, -102.8, 0, .9, 'white', true); } for (const z of [-100, -98]) B(-1026, -1016, z, z + .02, 2.2, 2.24, 'white');
  B(-1035, -1028, -136, -129, 0, 2.8, 'white', true); B(-1035, -1031, -136, -129, 2.8, 3.6, 'red');
  for (const [x, z] of [[-1038, -140], [-1012, -140], [-970, -100]]) B(x - 1.4, x + 1.4, z - .8, z + .8, 0, 1.4, 'green', true);
  B(-1010, -998, -142, -134, 0, .1, 'gravel'); B(-1010, -998, -142, -134, 0, 3, 'glass'); B(-1010.3, -997.7, -142.3, -133.7, 3, 3.5, 'steel');
  for (let r = 0; r < 5; r++) B(-996, -984, -142 + r * 1.6, -141.4 + r * 1.6, 0, .35, 'green');
  B(-945, -933, 92, 97, 0, 3, 'white', true); B(-945.2, -932.8, 91.8, 97.2, 3, 3.3, 'roof'); B(-944, -941, 96.9, 97, 1, 2, 'glass');
  building(-966, -952, 100, 96 + 30, 4, 'dark', 'ARMORY'); B(-960, -958, 96 + 30, 96 + 30.1, 0, 3, 'steel');
  for (let k = 0; k < 4; k++) { const x = -1000 + k * 7; B(x - 1, x + 1, 112, 112.2, 0, .8, 'yellow'); } { const tun = new T.Mesh(new T.CylinderGeometry(.6, .6, 4, 10, 1, true), MATS.blue); tun.rotation.z = Math.PI / 2; tun.position.set(-972, .6, 118); root.add(tun); }
  for (const [x, z] of [[-1101, 122], [-991, -122], [-1101, -122], [-991, 122]]) { B(x - 1.5, x + 1.5, z - 1.5, z + 1.5, 13.5, 14.6, 'concrete'); B(x - 1.2, x + 1.2, z - 1.2, z + 1.2, 14.6, 15.3, 'glass'); B(x - 1.6, x + 1.6, z - 1.6, z + 1.6, 15.3, 15.6, 'roof'); }
  { const d = new T.Mesh(new T.SphereGeometry(1.4, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.3), MATS.white); d.position.set(-956, 9.6, 44); d.rotation.x = Math.PI / 2.6; root.add(d); B(-956.15, -955.85, 43.85, 44.15, 9, 9.6, 'steel'); }
  B(-985.2, -984.8, 140.8, 141.2, 0, 10, 'steel'); const sirenHead = box(.8, .8, .8, MATS.redLamp, -985, 10.4, 141, root);
  for (const [x, z] of [[-940, -40], [-940, 40], [-1130, -60], [-1130, 60], [-1046, -24]]) { B(x - .2, x + .2, z - .2, z + .2, 0, .7, 'red'); B(x - .3, x + .3, z - .08, z + .08, .45, .55, 'red'); }
  const domes = []; for (const [x, z] of [[-1076, 60], [-1016, 60], [-1076, 130], [-1016, 130]]) { B(x - .06, x + .06, z - .06, z + .06, 0, 5, 'steel'); const dm = new T.Mesh(new T.SphereGeometry(.3, 10, 6), MATS.dark); dm.position.set(x, 5, z); root.add(dm); domes.push(dm); }
  B(-1069.5, -1067.5, -86.9, -86.6, 10.6, 11.6, 'steel'); const bell = new T.Mesh(new T.ConeGeometry(.35, .5, 10), mat(0xc9a13a, { metalness: .8, roughness: .3 })); bell.position.set(-1068.5, 10.9, -86.2); root.add(bell);
  flat(28, 15, MATS.court, -1064, .041, 118); for (const z of [111.5, 124.5]) { B(-1064.1, -1063.9, z - .1, z + .1, 0, 3, 'steel'); B(-1064.8, -1063.2, z - .05, z + .05, 2.6, 3.6, 'white'); }
  building(-1028, -1014, -64, -40, 7, 'concrete', 'GYM'); windows(-1028, -1014, -40, 1, 1);
  const motion = []; for (let x = X0 + 20; x < X1p; x += 45) for (const z of [Z0 - OF - .3, Z1 + OF + .3]) { const l = box(.5, .3, .3, MATS.lamp, x, 5.6, z, root); motion.push(l); }
  /* build the instanced boxes */
  const O = new T.Object3D();
  for (const [k, list] of Object.entries(BOXES)) {
    const m = new T.InstancedMesh(BOX, MATS[k], list.length);
    list.forEach(([x, y, z, w, h, d], i) => { O.position.set(x, y, z); O.scale.set(w || .01, h || .01, d || .01); O.updateMatrix(); m.setMatrixAt(i, O.matrix); });
    m.castShadow = !['fence', 'glass', 'lamp', 'redLamp', 'win'].includes(k); m.receiveShadow = true; root.add(m);
  }

  /* minimap and big map */
  if (typeof PAINTS !== 'undefined') {
    PAINTS.push([-1145, -300, -898, 300, rgb(0x3f4a3a)], [X0 - OF, Z0 - OF, X1p + OF, Z1 + OF, rgb(0x8d877c)], [X0, Z0, X1p, Z1, rgb(0x6b6760)], [-1120, -125, -1082, 125, rgb(0x2b2a2c)], [-1010, -125, -972, 125, rgb(0x2b2a2c)], [-1082, -22, -1010, 22, rgb(0x2b2a2c)], [YX0, YZ0, YX1, YZ1, rgb(0x4f8a4a)], [-930, -7, -875, 7, rgb(0x2c303b)]);
    if (typeof mapVersion !== 'undefined') mapVersion++;
  }
  if (typeof PLACES !== 'undefined') PLACES.prison = { x: -920, z: 0, name: 'Saltline State Prison', c: '#ff7a1a', icon: '★' };

  /* ---------- people (50) ---------- */
  const armGun = m => { if (!m || !m.arms) return; const g = box(.12, .16, .62, MATS.dark, 0, -.62, .22); m.arms[1].add(g); };
  const dogMesh = () => {
    const g = new T.Group(), fur = mat(0x5a3d26);
    box(.36, .36, .9, fur, 0, .55, 0, g); box(.3, .3, .34, fur, 0, .78, .56, g); box(.16, .12, .2, mat(0x1a1a1a), 0, .72, .78, g);
    const legs = []; for (const [x, z] of [[-.13, .3], [.13, .3], [-.13, -.3], [.13, -.3]]) { const l = box(.1, .4, .1, fur, x, .2, z, g); legs.push(l); }
    box(.08, .08, .34, fur, 0, .7, -.56, g).rotation.x = -.7; g.legs = legs; root.add(g); return g;
  };
  const people = [];
  const add = (kind, x, z, o = {}) => {
    const shirt = kind === 'inmate' ? 0xff7a1a : kind === 'handler' ? 0x3a4a3a : 0x2f3a4a;
    const m = person(shirt, kind === 'inmate' ? 0xff7a1a : 0x1c2430, kind === 'inmate' ? 0xff7a1a : 0x1c2430);
    if (m.parent) m.parent.remove(m); root.add(m);
    if (kind === 'tower' || kind === 'rifle') armGun(m);
    const p = { kind, x, z, y: o.y || 0, m, hp: kind === 'inmate' ? 40 : 90, dead: 0, cool: rand(1, 2), path: o.path || null, pi: 0, t: rand(6), home: { x, z }, yaw: rand(6.3), dog: null, guard: kind !== 'inmate' };
    m.position.set(x, p.y, z); people.push(p); return p;
  };
  TOWERS.forEach(([x, z]) => add('tower', x, z, { y: 11.4 }));
  const ring = [[X0 + 4, Z0 + 4], [X1p - 4, Z0 + 4], [X1p - 4, Z1 - 4], [X0 + 4, Z1 - 4]];
  for (let k = 0; k < (TOUCH_ ? 3 : 4); k++) { const p = add('rifle', ring[k][0], ring[k][1], { path: ring }); p.pi = (k + 1) % 4; }
  for (let k = 0; k < 3; k++) add('baton', rand(YX0 + 6, YX1 - 6), rand(YZ0 + 8, YZ1 - 8));
  for (let k = 0; k < 3; k++) { const h = add('handler', -956 + k * 5, 90 + k * 8, { path: [[-950, 90], [-950, 140], [-1000, 140], [-1000, 90]] }); h.dog = { m: dogMesh(), x: h.x + 1, z: h.z, yaw: 0, loose: false, ph: 0, bite: 0 }; }
  for (let k = 0; k < (TOUCH_ ? 11 : 16); k++) { const p = add('inmate', rand(YX0 + 4, YX1 - 4), rand(YZ0 + 4, YZ1 - 4)); p.role = ['ball', 'ball', 'ball', 'ball', 'lift', 'lift', 'sit', 'sit', 'sit', 'pullup'][k] || 'walk'; }
  /* the basketball, the benches and the bars the inmates use */
  const ball = new T.Mesh(new T.SphereGeometry(.13, 10, 8), MATS.orange); root.add(ball);
  const SPOTS = { ball: [[-1070, 47], [-1066, 53], [-1060, 47], [-1058, 53]], lift: [[-1027.5, 45.2], [-1021.5, 45.2]], sit: [[-1070, 74.3], [-1070, 75.7], [-1024, 74.3]], pullup: [[-1040.8, 56.6]] };
  const roleIdx = {};
  for (const p of people) if (p.role && SPOTS[p.role]) { const i = roleIdx[p.role] = (roleIdx[p.role] || 0); const sp = SPOTS[p.role][i]; if (sp) { p.spot = sp; p.x = sp[0]; p.z = sp[1]; roleIdx[p.role]++; } else p.role = 'walk'; }
  const ballers = () => people.filter(p => p.role === 'ball' && !p.dead);
  const bl = { from: 0, to: 1, t: 0, dur: .9 };

  /* ---------- behaviour ---------- */
  const inside = (x, z) => x > X0 && x < X1p && z > Z0 && z < Z1;
  const near = (x, z, r) => Math.abs(P.x - x) < r && Math.abs(P.z - z) < r;
  const alarm = { on: 0, warned: 0, pa: 0 };
  const guestMode = () => window.__prisonGuest || (window.__arrest && window.__arrest.busy);
  const losTo = (p, h) => { if (typeof rayWorld !== 'function') return true; const dx = P.x - p.x, dz = P.z - p.z, dy = (P.y || 0) + 1.2 - h, d = Math.hypot(dx, dy, dz) || 1; return rayWorld({ x: p.x, y: h, z: p.z }, { x: dx / d, y: dy / d, z: dz / d }, d) >= d - .8; };
  function shootAt(p, h, spread, dmg) {
    const dx = P.x - p.x, dz = P.z - p.z, dy = (P.y || 0) + 1.1 - h, d = Math.hypot(dx, dy, dz) || 1;
    const dir = new T.Vector3(dx / d + rand(-spread, spread), dy / d + rand(-spread, spread) * .5, dz / d + rand(-spread, spread)).normalize();
    const o = new T.Vector3(p.x + dir.x * .8, h, p.z + dir.z * .8);
    try { bullet(o, dir, 140, dmg, 'cop'); } catch (e) { /* no bullets this frame */ }
    if (SFX.gun) SFX.gun(7, clamp(1 - d / 160, .1, 1));
  }
  function walkTo(p, tx, tz, sp, dt) {
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); if (d < .3) return true;
    const s = Math.min(d, sp * dt); p.x += dx / d * s; p.z += dz / d * s; p.yaw = Math.atan2(dx, dz); collide(p, .4);
    p.t += dt * sp * 2.4; if (p.m.legs) { p.m.legs[0].rotation.x = Math.sin(p.t) * .7; p.m.legs[1].rotation.x = -Math.sin(p.t) * .7; }
    return false;
  }
  function stepPeople(dt) {
    const show = Math.abs(P.x - CX) < 360 && Math.abs(P.z) < 420;
    root.visible = show || Math.abs(P.x - CX) < 520;
    if (!show) return;
    const trespass = inside(P.x, P.z) && !guestMode() && state === 'play';
    if (trespass) {
      alarm.on = Math.max(alarm.on, 1);
      if (!alarm.warned) { alarm.warned = 1; alarm.pa = 0; banner('Restricted area', 'Prison guards have you in their sights', '#ff5a5a', 2.6); if (window.__comicPolice) window.__comicPolice.speak('You are in a restricted area. Get on the ground!'); say('Prison PA', 'You are in a restricted area. Get on the ground!'); }
      alarm.pa += dt; if (alarm.pa > 4 && wanted < 2) setWanted(2);
    } else if (alarm.on) { alarm.on = Math.max(0, alarm.on - dt * .2); if (alarm.on === 0) alarm.warned = 0; }
    const hot = trespass && alarm.pa > 3;
    for (const p of people) {
      if (p.dead) { if ((p.dead -= dt) <= 0) { p.dead = 0; p.hp = p.kind === 'inmate' ? 40 : 90; p.x = p.home.x; p.z = p.home.z; p.m.rotation.set(0, 0, 0); p.m.visible = true; } continue; }
      if (p.kind === 'tower') {
        p.yaw = hot ? Math.atan2(P.x - p.x, P.z - p.z) : p.yaw + dt * .2;
        if (hot && (p.cool -= dt) <= 0 && losTo(p, 13)) { p.cool = rand(1, 1.6); shootAt(p, 13, .03, 14); }
      } else if (p.kind === 'rifle') {
        if (hot && near(p.x, p.z, 90)) {
          const d = Math.hypot(P.x - p.x, P.z - p.z);
          if (d > 14) walkTo(p, P.x, P.z, 4.6, dt); else p.yaw = Math.atan2(P.x - p.x, P.z - p.z);
          if ((p.cool -= dt) <= 0 && d < 60 && losTo(p, 1.5)) { p.cool = rand(.6, 1.1); shootAt(p, 1.5, .05, 11); }
          if (p.m.arms) p.m.arms[1].rotation.x = -1.5;
        } else { const [tx, tz] = p.path[p.pi]; if (walkTo(p, tx, tz, 1.6, dt)) p.pi = (p.pi + 1) % p.path.length; if (p.m.arms) p.m.arms[1].rotation.x = -.4; }
      } else if (p.kind === 'baton') {
        if (hot && near(p.x, p.z, 50)) { const d = Math.hypot(P.x - p.x, P.z - p.z); if (d > 1.3) walkTo(p, P.x, P.z, 5.2, dt); else if ((p.cool -= dt) <= 0) { p.cool = .9; hurt(9); if (SFX.thud) SFX.thud(.5); if (window.__comicPolice) window.__comicPolice.pop('BONK', P.x, (P.y || 0) + 2.4, P.z, .8); } }
        else { if (!p.tgt || walkTo(p, p.tgt[0], p.tgt[1], 1.3, dt)) p.tgt = [rand(YX0 + 4, YX1 - 4), rand(YZ0 + 4, YZ1 - 4)]; }
      } else if (p.kind === 'handler') {
        const [tx, tz] = p.path[p.pi]; if (!hot && walkTo(p, tx, tz, 1.4, dt)) p.pi = (p.pi + 1) % p.path.length;
        if (hot) p.yaw = Math.atan2(P.x - p.x, P.z - p.z);
        const g = p.dog; if (g) {
          g.loose = hot && near(p.x, p.z, 120);
          const gx = g.loose ? P.x : p.x + Math.sin(p.yaw + 1.2) * 1.4, gz = g.loose ? P.z : p.z + Math.cos(p.yaw + 1.2) * 1.4;
          const dx = gx - g.x, dz = gz - g.z, d = Math.hypot(dx, dz);
          if (d > (g.loose ? 1 : .2)) { const s = Math.min(d, (g.loose ? 9 : 2.2) * dt); g.x += dx / d * s; g.z += dz / d * s; g.yaw = Math.atan2(dx, dz); g.ph += dt * (g.loose ? 18 : 8); }
          g.m.position.set(g.x, 0, g.z); g.m.rotation.y = g.yaw;
          g.m.legs.forEach((l, i) => { l.rotation.x = Math.sin(g.ph + (i % 2 ? Math.PI : 0)) * .8; });
          if (g.loose && d < 1.3 && (g.bite -= dt) <= 0) { g.bite = .8; hurt(7); Audio_.noise(.08, .3, 900); Audio_.tone(rand(500, 700), .08, .12, 'sawtooth'); }
          if (g.loose && SFX.gate && SFX.gate('bark' + people.indexOf(p), 900) && near(g.x, g.z, 60)) { Audio_.tone(rand(380, 520), .09, .16 * clamp(1 - Math.hypot(g.x - P.x, g.z - P.z) / 60, 0, 1), 'sawtooth'); }
        }
      } else if (p.kind === 'inmate' && !hot && p.spot && p.role !== 'walk') {
        const lg = p.m.legs, ar = p.m.arms, tt = performance.now() / 1000 + p.t;
        p.x = p.spot[0]; p.z = p.spot[1]; p.y = 0;
        if (p.role === 'ball') { const bs = ballers(), me = bs.indexOf(p), other = bs[(me + 1) % bs.length]; if (other) p.yaw = Math.atan2(other.x - p.x, other.z - p.z); if (ar) { ar[0].rotation.x = ar[1].rotation.x = -1 - Math.sin(tt * 6) * .3; } if (lg) { lg[0].rotation.x = Math.sin(tt * 6) * .25; lg[1].rotation.x = -lg[0].rotation.x; } p.y = Math.max(0, Math.sin(tt * 3 + me) * .12); }
        else if (p.role === 'lift') { p.m.rotation.x = -Math.PI / 2; p.y = .75; p.yaw = 0; if (ar) { const u = (Math.sin(tt * 2.2) + 1) / 2; ar[0].rotation.x = ar[1].rotation.x = -Math.PI + u * .9; } }
        else if (p.role === 'sit') { p.y = -.35; p.yaw = p.spot[1] < 75 ? 0 : Math.PI; if (lg) lg[0].rotation.x = lg[1].rotation.x = -1.45; if (ar) ar[0].rotation.x = -.6 + Math.sin(tt * 1.7) * .2; }
        else if (p.role === 'pullup') { const u = (Math.sin(tt * 1.6) + 1) / 2; p.y = .4 + u * .6; if (ar) ar[0].rotation.x = ar[1].rotation.x = -Math.PI; if (lg) lg[0].rotation.x = lg[1].rotation.x = -.3; }
        p.m.position.set(p.x, p.y, p.z); p.m.rotation.y = p.yaw; if (p.role !== 'lift') p.m.rotation.x = 0;
        continue;
      } else if (p.kind === 'inmate') {
        if (p.m.rotation.x) p.m.rotation.x = 0;
        if (hot && near(p.x, p.z, 40)) { const dx = p.x - P.x, dz = p.z - P.z, d = Math.hypot(dx, dz) || 1; walkTo(p, clamp(p.x + dx / d * 6, YX0 + 2, YX1 - 2), clamp(p.z + dz / d * 6, YZ0 + 2, YZ1 - 2), 4.4, dt); }
        else if (!p.tgt || walkTo(p, p.tgt[0], p.tgt[1], 1.1, dt)) { p.idle = rand(2, 7); p.tgt = [rand(YX0 + 4, YX1 - 4), rand(YZ0 + 4, YZ1 - 4)]; }
      }
      p.m.position.set(p.x, p.y, p.z); p.m.rotation.y = p.yaw;
    }
  }
  /* guards and inmates can be shot */
  const _bulletPR = bullet;
  bullet = (o, d, range, dmg, from, visual) => {
    const h = _bulletPR(o, d, range, dmg, from, visual);
    FXM.guard('prison hits', () => {
      if (from !== 'me' || !root.visible || Math.abs(o.x - CX) > 250) return;
      const maxT = h && h.kind !== 'none' && h.t ? h.t : range;
      let best = null, bt = maxT;
      for (const p of people) {
        if (p.dead) continue;
        const px = p.x - o.x, pz = p.z - o.z, t = px * d.x + pz * d.z; if (t < 0 || t > bt) continue;
        const cx = o.x + d.x * t - p.x, cz = o.z + d.z * t - p.z, y = o.y + d.y * t - p.y;
        if (cx * cx + cz * cz < .2 && y > 0 && y < 2) { best = p; bt = t; }
      }
      if (!best) return;
      best.hp -= dmg;
      if (window.__glassBlood) window.__glassBlood.splat(best.x + d.x, best.y + .07, best.z + d.z, .6, d.x, d.z);
      if (best.hp <= 0) { best.dead = 40; best.m.rotation.x = -Math.PI / 2; if (best.dog) best.dog.loose = false; if (best.guard) setWanted(Math.min(5, Math.max(wanted, 3))); }
      if (best.guard) { alarm.pa = 99; alarm.warned = 1; }
    })();
    return h;
  };

  /* gates slide open for the player, for buses and at a prisoner's release */
  function stepGates(dt) {
    const want = near(X1p, 0, 16) && Math.abs(P.z) < 14 || window.__prisonGateOpen;
    gates.outer = clamp(gates.outer + (want ? dt : -dt) * .6, 0, 1);
    gateMesh.position.z = gates.outer * (GATE * 2 - 1);
    gateCol.z0 = gates.outer > .8 ? 1e6 : -GATE; gateCol.z1 = gates.outer > .8 ? 1e6 : GATE;
    const wantIn = near(X1p - 24, 0, 14) || window.__prisonGateOpen;
    gates.inner = clamp(gates.inner + (wantIn ? dt : -dt) * .6, 0, 1);
    innerGate.position.z = gates.inner * 15;
    innerCol.z0 = gates.inner > .8 ? 1e6 : -8; innerCol.z1 = gates.inner > .8 ? 1e6 : 8;
  }
  function stepLights(dt) {
    const night = typeof darkness === 'function' ? darkness() : .5;
    beamM.opacity = .02 + night * .1;
    for (const b of beams) { b.a += dt * (alarm.on ? 1.6 : .35); const tx = alarm.on ? P.x : CX + Math.cos(b.a) * 80, tz = alarm.on ? P.z : Math.sin(b.a * 1.3) * 120; b.m.lookAt(tx, 0, tz); b.m.rotateX(Math.PI / 2); }
  }
  function stepProps(dt) {
    if (!root.visible) return;
    const bs = ballers();
    if (bs.length >= 2) {
      bl.t += dt; if (bl.t >= bl.dur) { bl.t = 0; bl.from = bl.to % bs.length; bl.to = (bl.from + 1 + (Math.random() * (bs.length - 1) | 0)) % bs.length; }
      const a = bs[bl.from % bs.length], b = bs[bl.to % bs.length], k = bl.t / bl.dur;
      const bx = lerp(a.x, b.x, k), bz = lerp(a.z, b.z, k), by = 1.2 + Math.sin(k * Math.PI) * 1.4 - (k > .45 && k < .55 ? 1 : 0) * .9;
      ball.position.set(bx, Math.max(.13, by), bz); ball.visible = true;
    } else ball.visible = false;
    const tt = performance.now() / 1000;
    sirenHead.material = alarm.on ? (Math.floor(tt * 4) % 2 ? MATS.redLamp : MATS.dark) : MATS.dark;
    for (const d of domes) d.rotation.y = tt * .6;
    boom.rotation.x = near(-898, 0, 22) || window.__prisonGateOpen ? lerp(boom.rotation.x, -Math.PI / 2.2, Math.min(1, dt * 2)) : lerp(boom.rotation.x, 0, Math.min(1, dt * 2));
    for (const l of motion) l.visible = alarm.on > 0 || (typeof darkness === 'function' && darkness() > .4 && Math.hypot(P.x - l.position.x, P.z - l.position.z) < 30);
    bell.rotation.z = alarm.on ? Math.sin(tt * 6) * .4 : 0;
    /* guards and dogs on the spot look around */
    for (const p of people) if (p.guard && !p.dead && p.kind !== 'tower' && p.m.children[0]) { const head = p.m.children.find(c => c.position && c.position.y > 1.7); if (head) head.rotation.y = Math.sin(tt * .9 + p.t) * .6; }
  }
  const stepAll = FXM.guard('prison', dt => { stepGates(dt); stepLights(dt); stepPeople(dt); stepProps(dt); });
  const _tickPR = tick;
  tick = dt => { _tickPR(dt); if (state === 'play' || state === 'down') stepAll(Math.min(dt, .05)); };

  window.__prison = {
    bounds: { x0: X0, x1: X1p, z0: Z0, z1: Z1 }, inside,
    gate: { x: X1p + 10, z: 0 }, release: { x: -921, z: -14, yaw: Math.PI / 2 }, intake: { x: -956, z: -24 },
    yardView: { x: -1046, z: 84 }, parked, people, get alarm() { return alarm.on; },
    parts: 80,
  };
} catch (e) { console.error('prison: this feature failed to start and is off', e); }
