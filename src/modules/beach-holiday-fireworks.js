/* Beach Christmas decorations (glowing trees, presents, pier festoon arches, candy-cane ramp posts,
   sandman, reindeer) plus huge 15-second aerial fireworks every night at 10pm (clock >= 1320). */
(() => {
  const grp = new T.Group();
  grp.userData.pipeStatic = true;
  scene.add(grp);

  const treeGreenM = mat(0x165b33, { roughness: 0.85 });
  const trunkM = mat(0x5c3a21, { roughness: 0.92 });
  const snowWhiteM = mat(0xf4f8fc, { roughness: 0.72 });
  const redM_b = mat(0xdc2626, { roughness: 0.45 });
  const goldM_b = mat(0xfacc15, { metalness: 0.65, roughness: 0.28, emissive: 0xd97706, emissiveIntensity: 0.45 });
  const darkM_b = mat(0x18181b, { roughness: 0.5 });
  const poleWhiteM = mat(0xf8fafc, { roughness: 0.4 });
  const lightCols = [0xff4d6d, 0xffd166, 0x06d6a0, 0x4cc9f0, 0xffffff, 0xff9f1c];
  const bulbMats = lightCols.map(c => new T.MeshBasicMaterial({ color: c }));
  const blinkBulbs = [];

  function addWrappedGift(x, y, z, sx, sy, sz, boxCol, ribCol, ry = 0) {
    const g = new T.Group();
    g.position.set(x, y + sy / 2, z);
    g.rotation.y = ry;
    box(sx, sy, sz, mat(boxCol, { roughness: 0.42 }), 0, 0, 0, g);
    box(sx + 0.04, sy + 0.03, sz * 0.16, mat(ribCol, { metalness: 0.4, roughness: 0.3 }), 0, 0, 0, g);
    box(sx * 0.16, sy + 0.03, sz + 0.04, mat(ribCol, { metalness: 0.4, roughness: 0.3 }), 0, 0, 0, g);
    box(sx * 0.28, 0.12, sz * 0.28, mat(ribCol, { metalness: 0.45, roughness: 0.3 }), 0, sy / 2 + 0.05, 0, g);
    grp.add(g);
  }

  function addBeachTree(x, z, scale = 1) {
    const t = new T.Group();
    t.position.set(x, 0, z);
    t.scale.setScalar(scale);
    grp.add(t);

    /* Sand-friendly wooden base platform */
    const base = new T.Mesh(new T.CylinderGeometry(2.4, 2.7, 0.32, 16), trunkM);
    base.position.y = 0.16; t.add(base);
    const trunk = new T.Mesh(new T.CylinderGeometry(0.45, 0.58, 2.2, 10), trunkM);
    trunk.position.y = 1.2; t.add(trunk);

    /* Layered pine tiers */
    const tiers = [
      { r: 3.1, h: 3.2, y: 3.0 },
      { r: 2.45, h: 2.8, y: 5.1 },
      { r: 1.85, h: 2.4, y: 6.9 },
      { r: 1.2, h: 2.1, y: 8.5 },
    ];
    for (let i = 0; i < tiers.length; i++) {
      const tr = tiers[i];
      const cone = new T.Mesh(new T.ConeGeometry(tr.r, tr.h, 12), treeGreenM);
      cone.position.y = tr.y; cone.castShadow = true; t.add(cone);

      const nBulbs = 12 - i * 2;
      for (let k = 0; k < nBulbs; k++) {
        const ang = (k / nBulbs) * Math.PI * 2 + i * 0.55;
        const rad = tr.r * 0.88;
        const by = tr.y - tr.h * 0.32 + Math.sin(k * 1.9) * 0.2;
        const m = bulbMats[(i * 3 + k) % bulbMats.length];
        const b = new T.Mesh(new T.SphereGeometry(0.14, 7, 7), m);
        b.position.set(Math.cos(ang) * rad, by, Math.sin(ang) * rad);
        t.add(b);
        if (k % 2 === 0) blinkBulbs.push(b);
      }
    }

    /* Glowing star topper (sprite halo instead of PointLight to keep GPU shader budget lean) */
    const star = new T.Mesh(new T.OctahedronGeometry(0.68, 0), goldM_b);
    star.position.y = 10.0; t.add(star);
    const starHalo = new T.Sprite(new T.SpriteMaterial({ color: 0xffd875, transparent: true, opacity: 0.72, blending: T.AdditiveBlending, depthWrite: false }));
    starHalo.scale.setScalar(3.6);
    starHalo.position.set(0, 10.0, 0);
    t.add(starHalo);

    /* Pile of colorful wrapped presents around the tree base */
    const giftPal = [[0xdc2626, 0xfacc15], [0x2563eb, 0xffffff], [0x10b981, 0xfacc15], [0xec4899, 0xfef08a], [0xf59e0b, 0xffffff], [0x7c3aed, 0xfde047]];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.2;
      const distR = 2.6 + (i % 2) * 0.85;
      const sx = 0.72 + (i % 3) * 0.22;
      const sy = 0.55 + (i % 2) * 0.32;
      const sz = 0.7 + ((i + 1) % 3) * 0.2;
      const [bc, rc] = giftPal[i % giftPal.length];
      addWrappedGift(x + Math.cos(a) * distR * scale, 0, z + Math.sin(a) * distR * scale, sx * scale, sy * scale, sz * scale, bc, rc, a);
    }

    addCollider(x - 1.8 * scale, x + 1.8 * scale, z - 1.8 * scale, z + 1.8 * scale, 6);
  }

  /* 1. Two beach Christmas trees (clear of pier x=60, bonfire x=-32, volleyball x=34, ice cream x=-20) */
  addBeachTree(12, EDGE + 18, 1.0);
  addBeachTree(-95, EDGE + 20, 1.08);

  /* 2. South Beach Pier holiday festoon light arches & bows (pier centered at x=60, z=EDGE+20..EDGE+132) */
  const pierX = 60, pierW = 10.6;
  for (let zOff = 24; zOff <= 122; zOff += 16) {
    const az = EDGE + zOff;
    for (const sx of [-pierW / 2, pierW / 2]) {
      box(0.28, 4.4, 0.28, poleWhiteM, pierX + sx, 2.2, az, grp);
      box(0.44, 0.3, 0.44, redM_b, pierX + sx, 2.6, az, grp);
      box(0.32, 0.48, 0.32, goldM_b, pierX + sx, 4.5, az, grp);
    }
    /* Overhead arched festoon beam */
    box(pierW + 0.5, 0.18, 0.18, treeGreenM, pierX, 4.45, az, grp);
    box(0.65, 0.34, 0.3, redM_b, pierX, 4.55, az, grp);
    for (let k = -4; k <= 4; k++) {
      const lx = pierX + k * 1.15;
      const sag = Math.cos((k / 4) * (Math.PI / 2)) * 0.42;
      const bulb = new T.Mesh(new T.SphereGeometry(0.14, 6, 6), bulbMats[(k + 8 + zOff) % bulbMats.length]);
      bulb.position.set(lx, 4.18 - sag, az);
      grp.add(bulb);
      blinkBulbs.push(bulb);
    }
  }

  /* 3. Candy-cane posts flanking the 4 beach access ramps (-220, -60, 140, 260) */
  function addCandyCane(x, z, ry = 0) {
    const c = new T.Group();
    c.position.set(x, 0, z);
    c.rotation.y = ry;
    for (let i = 0; i < 6; i++) {
      const seg = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 0.46, 10), i % 2 === 0 ? redM_b : poleWhiteM);
      seg.position.y = 0.23 + i * 0.46; c.add(seg);
    }
    const crook = new T.Mesh(new T.TorusGeometry(0.36, 0.14, 8, 12, Math.PI), redM_b);
    crook.position.set(0.36, 2.98, 0); c.add(crook);
    const tip = new T.Mesh(new T.SphereGeometry(0.14, 8, 8), goldM_b);
    tip.position.set(0.72, 2.95, 0); c.add(tip);
    grp.add(c);
  }
  for (const rx of [-220, -60, 140, 260]) {
    addCandyCane(rx - 4.2, EDGE + 14, 0);
    addCandyCane(rx + 4.2, EDGE + 14, Math.PI);
  }

  /* 4. Boardwalk glowing holiday string poles along South Beach */
  for (let bx = -190; bx <= 200; bx += 26) {
    if (Math.abs(bx - 60) < 10) continue;
    box(0.2, 3.6, 0.2, poleWhiteM, bx, 1.8, EDGE + 12, grp);
    const topB = new T.Mesh(new T.SphereGeometry(0.22, 8, 8), bulbMats[Math.abs(bx) % bulbMats.length]);
    topB.position.set(bx, 3.72, EDGE + 12); grp.add(topB);
    blinkBulbs.push(topB);
    /* Garland ring halfway up pole */
    const ring = new T.Mesh(new T.TorusGeometry(0.26, 0.08, 6, 12), treeGreenM);
    ring.rotation.x = Math.PI / 2; ring.position.set(bx, 2.5, EDGE + 12); grp.add(ring);
    box(0.32, 0.2, 0.16, redM_b, bx, 2.5, EDGE + 12.26, grp);
  }

  /* 5. Beach Sandman (snowman with sunglasses, scarf, top hat) near the pier */
  {
    const sm = new T.Group();
    sm.position.set(48, 0, EDGE + 21);
    sm.rotation.y = -0.35;
    const b1 = new T.Mesh(new T.SphereGeometry(1.05, 14, 12), snowWhiteM); b1.position.y = 0.9; sm.add(b1);
    const b2 = new T.Mesh(new T.SphereGeometry(0.76, 14, 12), snowWhiteM); b2.position.y = 2.15; sm.add(b2);
    const b3 = new T.Mesh(new T.SphereGeometry(0.54, 14, 12), snowWhiteM); b3.position.y = 3.15; sm.add(b3);
    /* Red scarf */
    const sc = new T.Mesh(new T.TorusGeometry(0.56, 0.12, 8, 16), redM_b); sc.rotation.x = Math.PI / 2; sc.position.y = 2.7; sm.add(sc);
    box(0.18, 0.72, 0.08, redM_b, 0.44, 2.38, 0.36, sm);
    /* Sunglasses */
    box(0.24, 0.14, 0.08, darkM_b, -0.18, 3.22, 0.5, sm);
    box(0.24, 0.14, 0.08, darkM_b, 0.18, 3.22, 0.5, sm);
    box(0.16, 0.05, 0.06, darkM_b, 0, 3.22, 0.51, sm);
    /* Carrot nose */
    const nose = new T.Mesh(new T.ConeGeometry(0.08, 0.36, 8), mat(0xf97316));
    nose.rotation.x = Math.PI / 2; nose.position.set(0, 3.06, 0.62); sm.add(nose);
    /* Top hat */
    const brim = new T.Mesh(new T.CylinderGeometry(0.66, 0.66, 0.08, 14), darkM_b); brim.position.y = 3.62; sm.add(brim);
    const top = new T.Mesh(new T.CylinderGeometry(0.42, 0.46, 0.7, 14), darkM_b); top.position.y = 4.0; sm.add(top);
    const band = new T.Mesh(new T.CylinderGeometry(0.45, 0.45, 0.14, 14), redM_b); band.position.y = 3.74; sm.add(band);
    grp.add(sm);
  }

  /* 6. Glowing reindeer pair near the bonfire (-32, EDGE + 28) */
  function addReindeer(x, z, ry) {
    const r = new T.Group();
    r.position.set(x, 0, z); r.rotation.y = ry;
    const bodyM = mat(0xfef3c7, { emissive: 0xfbbf24, emissiveIntensity: 0.75, roughness: 0.3 });
    box(0.55, 0.52, 1.15, bodyM, 0, 1.05, 0, r);
    for (const sx of [-0.18, 0.18]) for (const sz of [-0.4, 0.4]) box(0.12, 0.85, 0.12, bodyM, sx, 0.42, sz, r);
    box(0.32, 0.65, 0.32, bodyM, 0, 1.52, 0.45, r).rotation.x = 0.25;
    box(0.34, 0.3, 0.46, bodyM, 0, 1.85, 0.68, r);
    const redNose = new T.Mesh(new T.SphereGeometry(0.08, 8, 8), new T.MeshBasicMaterial({ color: 0xff2a2a }));
    redNose.position.set(0, 1.82, 0.94); r.add(redNose);
    for (const sx of [-0.16, 0.16]) {
      box(0.06, 0.45, 0.06, goldM_b, sx, 2.2, 0.56, r).rotation.z = sx > 0 ? -0.35 : 0.35;
    }
    grp.add(r);
  }
  addReindeer(-24.5, EDGE + 28.5, -0.7);
  addReindeer(-22.2, EDGE + 26.2, -1.1);

  /* 7. Extra giant beach gift piles near the boardwalk */
  addWrappedGift(4, 0, EDGE + 16, 1.2, 0.9, 1.1, 0xdc2626, 0xfacc15, 0.3);
  addWrappedGift(5.4, 0, EDGE + 16.6, 0.9, 0.75, 0.9, 0x2dd4bf, 0xffffff, -0.4);
  addWrappedGift(-88, 0, EDGE + 16, 1.3, 0.95, 1.1, 0x3b82f6, 0xfacc15, 0.2);
  addWrappedGift(-86.5, 0, EDGE + 17.2, 0.95, 0.7, 0.95, 0xf472b6, 0xffffff, -0.2);

  /* ---------- HUGE 15-second Fireworks Show at 10pm (clock >= 1320) ---------- */
  const MAX_P = 3200;
  const fwPos = new Float32Array(MAX_P * 3);
  const fwCol = new Float32Array(MAX_P * 3);
  const fwGeo = new T.BufferGeometry();
  fwGeo.setAttribute('position', new T.BufferAttribute(fwPos, 3));
  fwGeo.setAttribute('color', new T.BufferAttribute(fwCol, 3));

  const glowTex = canvasTex(64, 64, c => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.28, 'rgba(255,248,210,0.92)');
    g.addColorStop(0.65, 'rgba(255,180,90,0.35)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });

  const fwMat = new T.PointsMaterial({
    size: 4.8 * 2.6,
    map: glowTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.96,
    blending: T.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const fwPoints = new T.Points(fwGeo, fwMat);
  fwPoints.frustumCulled = false;
  fwPoints.visible = false;
  fwPoints.userData.noStream = true;
  scene.add(fwPoints);

  const fwFlashMat = new T.SpriteMaterial({ map: glowTex, color: 0xfff0c0, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false });
  const fwFlash = new T.Sprite(fwFlashMat);
  fwFlash.scale.setScalar(180 * 2);
  fwFlash.visible = false;
  scene.add(fwFlash);
  let fwFlashAmt = 0;

  /* Particle pool arrays */
  const px = new Float32Array(MAX_P), py = new Float32Array(MAX_P), pz = new Float32Array(MAX_P);
  const vx = new Float32Array(MAX_P), vy = new Float32Array(MAX_P), vz = new Float32Array(MAX_P);
  const cr = new Float32Array(MAX_P), cg = new Float32Array(MAX_P), cb = new Float32Array(MAX_P);
  const life = new Float32Array(MAX_P), maxLife = new Float32Array(MAX_P);
  const grav = new Float32Array(MAX_P);
  const drag = new Float32Array(MAX_P);
  const strobe = new Uint8Array(MAX_P);
  let pCursor = 0;

  /* fireworks are drawn four times bigger: while a shell bursts, every spark flies four times as fast under
     four times the pull, so the whole burst keeps its shape at four times the size */
  const FW_SCALE = 4;
  let burstK = 1;
  function emitParticle(x, y, z, uvx, uvy, uvz, hex, lt, g = 9.5, dr = 0.975, st = 0) {
    uvx *= burstK; uvy *= burstK; uvz *= burstK; g *= burstK;
    const i = pCursor;
    pCursor = (pCursor + 1) % MAX_P;
    px[i] = x; py[i] = y; pz[i] = z;
    vx[i] = uvx; vy[i] = uvy; vz[i] = uvz;
    cr[i] = ((hex >> 16) & 255) / 255;
    cg[i] = ((hex >> 8) & 255) / 255;
    cb[i] = (hex & 255) / 255;
    life[i] = lt; maxLife[i] = lt;
    grav[i] = g; drag[i] = dr; strobe[i] = st;
  }

  const FW_PALETTES = [
    [0xff3366, 0xffd166, 0xffffff],
    [0x00f5d4, 0x00bbf9, 0xfee440],
    [0xff9f1c, 0xffbf69, 0xffffff],
    [0xb5179e, 0xf72585, 0x4cc9f0],
    [0x70e000, 0x38b000, 0xffff3f],
    [0xff0054, 0xffbd00, 0x390099],
  ];

  const LAUNCH_SITES = [
    { x: -120, z: EDGE + 148 },
    { x: -25,  z: EDGE + 162 },
    { x: 60,   z: EDGE + 152 },
    { x: 155,  z: EDGE + 158 },
    { x: blockC(2), z: blockC(3) }, /* Downtown Square sky bursts too! */
  ];

  const rockets = [];
  let fwActive = false;
  let fwTimer = 0;
  let fwLaunchT = 0;
  let fwNightDone = false;
  let fwBursts = 0;

  function playBoom(x, z, big = true) {
    const d = Math.hypot(x - P.x, z - P.z);
    const vol = clamp(1 - d / 560, 0.08, big ? 0.34 : 0.2);
    Audio_.noise(big ? 0.55 : 0.32, vol, big ? 380 : 620);
    Audio_.tone(big ? 68 : 96, 0.28, vol * 0.7, 'triangle');
  }

  function burstShell(x, y, z, pal, pattern) {
    burstK = FW_SCALE;
    try { burstShellInner(x, y, z, pal, pattern); } finally { burstK = 1; }
  }
  function burstShellInner(x, y, z, pal, pattern) {
    fwBursts++;
    fwFlash.position.set(x, y, z);
    fwFlashMat.color.setHex(pal[0]);
    fwFlashAmt = 0.75;
    fwFlash.visible = true;
    playBoom(x, z, true);

    if (pattern === 0) {
      /* Chrysanthemum sphere */
      const n = 150;
      for (let i = 0; i < n; i++) {
        const u = Math.random() * 2 - 1;
        const th = Math.random() * Math.PI * 2;
        const rad = Math.sqrt(1 - u * u);
        const sp = 28 + Math.random() * 22;
        emitParticle(x, y, z, rad * Math.cos(th) * sp, u * sp, rad * Math.sin(th) * sp, pal[i % pal.length], 1.7 + Math.random() * 0.9, 9.2, 0.968, 0);
      }
    } else if (pattern === 1) {
      /* Willow drooping golden trails */
      const n = 140;
      for (let i = 0; i < n; i++) {
        const u = Math.random() * 2 - 1;
        const th = Math.random() * Math.PI * 2;
        const rad = Math.sqrt(1 - u * u);
        const sp = 24 + Math.random() * 18;
        emitParticle(x, y, z, rad * Math.cos(th) * sp, u * sp + 5, rad * Math.sin(th) * sp, i % 5 === 0 ? 0xffffff : 0xffd166, 2.3 + Math.random() * 0.8, 15.5, 0.972, 1);
      }
    } else if (pattern === 2) {
      /* Saturn ring + bright core */
      const tilt = (Math.random() - 0.5) * 0.8;
      for (let i = 0; i < 90; i++) {
        const a = (i / 90) * Math.PI * 2;
        const sp = 42 + Math.random() * 5;
        const ry = Math.sin(a) * sp * Math.sin(tilt);
        const rz = Math.sin(a) * sp * Math.cos(tilt);
        emitParticle(x, y, z, Math.cos(a) * sp, ry, rz, pal[0], 1.65 + Math.random() * 0.5, 7.5, 0.97, 0);
      }
      for (let i = 0; i < 65; i++) {
        const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, rad = Math.sqrt(1 - u * u), sp = 16 + Math.random() * 12;
        emitParticle(x, y, z, rad * Math.cos(th) * sp, u * sp, rad * Math.sin(th) * sp, pal[1], 1.5 + Math.random() * 0.5, 8.5, 0.968, 1);
      }
    } else if (pattern === 3) {
      /* Palm burst (big bright golden fronds) */
      const arms = 14;
      for (let a = 0; a < arms; a++) {
        const th = (a / arms) * Math.PI * 2 + Math.random() * 0.15;
        const el = 0.2 + Math.random() * 0.85;
        const dirX = Math.cos(th) * Math.cos(el);
        const dirY = Math.sin(el);
        const dirZ = Math.sin(th) * Math.cos(el);
        for (let k = 0; k < 10; k++) {
          const sp = 18 + k * 4.4;
          emitParticle(x, y, z, dirX * sp + rand(-2, 2), dirY * sp + rand(-2, 2), dirZ * sp + rand(-2, 2), k > 6 ? 0xffffff : pal[0], 1.9 + k * 0.08, 12.0, 0.974, k % 2);
        }
      }
    } else {
      /* Glitter strobe double-shell */
      const n = 160;
      for (let i = 0; i < n; i++) {
        const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, rad = Math.sqrt(1 - u * u);
        const sp = i < 80 ? 44 + Math.random() * 10 : 20 + Math.random() * 8;
        emitParticle(x, y, z, rad * Math.cos(th) * sp, u * sp, rad * Math.sin(th) * sp, i < 80 ? pal[0] : pal[1], 1.9 + Math.random() * 0.7, 9.0, 0.965, 1);
      }
    }
  }

  function launchRocket(site) {
    const pal = FW_PALETTES[(Math.random() * FW_PALETTES.length) | 0];
    rockets.push({
      x: site.x + rand(-14, 14),
      y: 2,
      z: site.z + rand(-10, 10),
      vx: rand(-5, 5),
      vy: rand(68, 92) * 2,   /* higher, so the bigger bursts open well above the city */
      vz: rand(-5, 5),
      fuse: rand(0.95, 1.38),
      pal,
      pattern: (Math.random() * 5) | 0,
    });
    const d = Math.hypot(site.x - P.x, site.z - P.z);
    if (d < 420) Audio_.noise(0.18, clamp(0.14 - d / 3500, 0.02, 0.14), 1900);
  }

  function startFireworks(force = false) {
    if (fwActive && !force) return;
    fwActive = true;
    fwTimer = 15.0; /* Exact 15 real seconds */
    fwLaunchT = 0;
    fwPoints.visible = true;
    banner('Fireworks over Saltline Beach!', '15-second holiday sky show', '#ffd166', 3.4);
    for (let i = 0; i < 4; i++) launchRocket(LAUNCH_SITES[i]);
  }

  let blinkT = 0;
  function updateBeachHoliday(dt) {
    /* Subtle twinkling lights on beach trees & pier arches */
    blinkT += dt;
    if (blinkT > 0.35) {
      blinkT = 0;
      const step = Math.floor(performance.now() / 350);
      for (let i = 0; i < blinkBulbs.length; i++) {
        const b = blinkBulbs[i];
        const s = (i + step) % 5 === 0 ? 1.28 : 0.92;
        b.scale.setScalar(s);
      }
    }

    /* Reset nightly fireworks trigger before 8pm (clock < 1200) */
    if (clock < 1200) fwNightDone = false;

    /* Automatically launch huge 15-second fireworks right at 10:00pm (clock >= 1320) */
    if (!fwNightDone && !fwActive && clock >= 1320 && clock < 1365) {
      fwNightDone = true;
      startFireworks(false);
    }

    /* Active 15-second show launcher */
    if (fwActive) {
      fwTimer -= dt;
      fwLaunchT -= dt;
      if (fwTimer > 0 && fwLaunchT <= 0) {
        const finale = fwTimer < 3.5;
        fwLaunchT = finale ? 0.24 : 0.52;
        const n = finale ? 3 : (Math.random() < 0.45 ? 2 : 1);
        for (let i = 0; i < n; i++) {
          launchRocket(LAUNCH_SITES[(Math.random() * LAUNCH_SITES.length) | 0]);
        }
      }
      if (fwTimer <= 0) {
        fwActive = false;
      }
    }

    /* Update ascending rockets */
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.fuse -= dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.z += r.vz * dt;
      r.vy -= 12 * dt;
      emitParticle(r.x, r.y, r.z, rand(-2, 2), rand(-4, -1), rand(-2, 2), 0xffe4a1, 0.35, 3, 0.95, 0);
      if (r.fuse <= 0 || r.vy < 10) {
        burstShell(r.x, r.y, r.z, r.pal, r.pattern);
        rockets.splice(i, 1);
      }
    }

    /* Decay sky flash sprite */
    if (fwFlashAmt > 0.01) {
      fwFlashAmt = Math.max(0, fwFlashAmt - dt * 1.9);
      fwFlashMat.opacity = fwFlashAmt;
      fwFlash.scale.setScalar((120 + (1 - fwFlashAmt) * 140) * 2.6);
      if (fwFlashAmt <= 0.01) fwFlash.visible = false;
    }

    /* Update particles */
    let alive = 0;
    const now = performance.now();
    for (let i = 0; i < MAX_P; i++) {
      if (life[i] > 0) {
        life[i] -= dt;
        if (life[i] <= 0) {
          fwPos[i * 3 + 1] = -9999;
          continue;
        }
        alive++;
        const dr = Math.pow(drag[i], dt * 60);
        vx[i] *= dr; vy[i] *= dr; vz[i] *= dr;
        vy[i] -= grav[i] * dt;
        px[i] += vx[i] * dt; py[i] += vy[i] * dt; pz[i] += vz[i] * dt;

        const t = life[i] / maxLife[i];
        const flick = strobe[i] && Math.sin(now * 0.04 + i) < 0 ? 0.25 : 1.0;
        const fade = t * t * flick;
        fwPos[i * 3] = px[i];
        fwPos[i * 3 + 1] = py[i];
        fwPos[i * 3 + 2] = pz[i];
        fwCol[i * 3] = cr[i] * fade;
        fwCol[i * 3 + 1] = cg[i] * fade;
        fwCol[i * 3 + 2] = cb[i] * fade;
      } else {
        fwPos[i * 3 + 1] = -9999;
      }
    }

    if (alive > 0 || fwActive || rockets.length > 0) {
      fwPoints.visible = true;
      fwGeo.attributes.position.needsUpdate = true;
      fwGeo.attributes.color.needsUpdate = true;
    } else {
      fwPoints.visible = false;
    }
  }

  const _tickBHF = tick;
  tick = dt => {
    _tickBHF(dt);
    if (state === 'play' || state === 'down') updateBeachHoliday(dt);
  };

  window.__startFireworks = () => startFireworks(true);
  window.__fireworksState = () => ({
    active: fwActive,
    timer: fwTimer,
    rockets: rockets.length,
    bursts: fwBursts,
    nightDone: fwNightDone,
    clock,
  });
})();
