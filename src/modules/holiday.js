/* =================================================================
   HOLIDAY MODULE: indoor decorated Christmas tree (NO electric lights
   inside — lights exist strictly outside!), outdoor house/street/
   business Christmas trees with presents, grand Downtown Square tree
   with festive market/arches, and 5 connected outdoor light types
   ================================================================= */
(() => {
  /* ---------- saved state & defaults ---------- */
  const H_PALETTES = [
    {
      id: 'classic',
      name: 'Classic Gold & Ruby',
      swatches: [0xfff0c4, 0xff2f42, 0xffc857, 0x2ec970, 0xffe69c],
      fairy:   [0xfff0c4, 0xffd27a, 0xffeaad],
      c9:      [0xff2a3c, 0xffc94d, 0x1fd16c, 0xfff0cc],
      icicle:  [0xfff6dc, 0xffdf99, 0xe8f4ff],
      meteor:  [0xfff6d6, 0xffdf8a],
      lantern: [0xffd888, 0xffe9b5, 0xff5a5a],
      porchGlow: 0xffd48f, yardGlow: 0xffc46b, squareGlow: 0xffca74,
    },
    {
      id: 'frost',
      name: 'Winter Frost',
      swatches: [0xe6f8ff, 0x45c8ff, 0x8ae9ff, 0x3b7bff, 0xcff4ff],
      fairy:   [0xeaf9ff, 0xa8e8ff, 0xffffff],
      c9:      [0x36b8ff, 0xeefbff, 0x4b74ff, 0x8ff4ff],
      icicle:  [0xdff8ff, 0x7ee3ff, 0xffffff],
      meteor:  [0x9ef0ff, 0xffffff],
      lantern: [0xbff3ff, 0x6dd6ff, 0xe8fbff],
      porchGlow: 0x99e8ff, yardGlow: 0x5cc5ff, squareGlow: 0x7edcff,
    },
    {
      id: 'candy',
      name: 'Candy Cane',
      swatches: [0xff2e44, 0xffffff, 0xff5e78, 0xffb3c1, 0xffe5e8],
      fairy:   [0xff3347, 0xfff8f8, 0xff6b7d],
      c9:      [0xff1e36, 0xffffff, 0xff2f4a, 0xffe9ec],
      icicle:  [0xffffff, 0xff8fa3, 0xffd6dd],
      meteor:  [0xff6978, 0xffffff],
      lantern: [0xff4b5c, 0xfff0f2, 0xff9aa5],
      porchGlow: 0xff8fa0, yardGlow: 0xff5c6f, squareGlow: 0xff7585,
    },
    {
      id: 'jewel',
      name: 'Jewel Multicolor',
      swatches: [0xff2f52, 0xffb830, 0x20d677, 0x329eff, 0xb85cff],
      fairy:   [0xff3a58, 0xffca40, 0x28de7e, 0x40a8ff, 0xc068ff],
      c9:      [0xff2846, 0x20d677, 0xffbc2c, 0x2c94ff, 0xc159ff],
      icicle:  [0x5cd8ff, 0xffe885, 0xff7ea8, 0x80ffbc],
      meteor:  [0x5ef0ff, 0xffc857, 0xd17eff],
      lantern: [0xffd062, 0xff5470, 0x44d6ff, 0x59e892],
      porchGlow: 0x99d8ff, yardGlow: 0xff99cc, squareGlow: 0xffb866,
    },
    {
      id: 'aurora',
      name: 'Aurora Borealis',
      swatches: [0x22f5a8, 0x38d8ff, 0xc44dff, 0xff4fa3, 0x9dffcf],
      fairy:   [0x28f5b2, 0x44dcff, 0xd168ff, 0xff6eb8],
      c9:      [0x1ef2a0, 0x38c9ff, 0xc64dff, 0xff4d9e],
      icicle:  [0x6cffcc, 0x62e5ff, 0xdc99ff],
      meteor:  [0x3dffc0, 0xb875ff],
      lantern: [0x42f5c5, 0x73c9ff, 0xff72bc],
      porchGlow: 0x809bff, yardGlow: 0x52f2c8, squareGlow: 0x3ef2be,
    },
  ];
  const H_MODES = ['cascade', 'chase', 'twinkle', 'steady'];
  const H_TYPE_META = [
    ['fairy',   'Fairy Micro-LED'],
    ['c9',      'C9 Retro Bulbs'],
    ['icicle',  'Icicle Curtain'],
    ['meteor',  'Snowfall Meteors'],
    ['lantern', 'Lantern & Star'],
  ];

  save.home ||= {};
  save.home.xmas ||= {
    on: true,
    palette: 0,
    mode: 'cascade',
    types: { fairy: true, c9: true, icicle: true, meteor: true, lantern: true },
  };
  const hCfg = save.home.xmas;
  hCfg.types ||= { fairy: true, c9: true, icicle: true, meteor: true, lantern: true };
  if (typeof hCfg.palette !== 'number' || !H_PALETTES[hCfg.palette]) hCfg.palette = 0;
  if (!H_MODES.includes(hCfg.mode)) hCfg.mode = 'cascade';

  const SQ = { x: blockC(2), z: blockC(3) };

  /* ---------- shared procedural glow halo texture (outdoor lights only) ---------- */
  const haloTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(32, 32, 1, 32, 32, 31);
    rg.addColorStop(0, 'rgba(255,255,255,1)');
    rg.addColorStop(0.28, 'rgba(255,248,225,0.68)');
    rg.addColorStop(0.62, 'rgba(255,232,180,0.2)');
    rg.addColorStop(1, 'rgba(255,220,160,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  })();

  /* ---------- root scene groups (distance-gated) ---------- */
  const holOut = new T.Group(); scene.add(holOut);
  const holSq = new T.Group(); scene.add(holSq);
  const holCity = new T.Group(); scene.add(holCity);
  const holInLow = new T.Group(); scene.add(holInLow);
  const holInUp = new T.Group(); scene.add(holInUp);

  /* shared materials */
  const wireMat = new T.MeshStandardMaterial({ color: 0x16241b, roughness: .72, metalness: .15 });
  const darkWireMat = new T.MeshStandardMaterial({ color: 0x14171c, roughness: .58, metalness: .3 });
  const conduitMat = new T.MeshStandardMaterial({ color: 0x5f6672, roughness: .35, metalness: .82 });
  const pineDark = new T.MeshStandardMaterial({ color: 0x134a26, roughness: .88, flatShading: true });
  const pineMid = new T.MeshStandardMaterial({ color: 0x1c6635, roughness: .86, flatShading: true });
  const pineFrost = new T.MeshStandardMaterial({ color: 0x2c7d48, roughness: .82, flatShading: true });
  const snowTipM = new T.MeshStandardMaterial({ color: 0xeef5fa, roughness: .7, metalness: .04 });
  const velvetRed = new T.MeshStandardMaterial({ color: 0xa81628, roughness: .62, metalness: .12 });
  const velvetGreen = new T.MeshStandardMaterial({ color: 0x155d30, roughness: .65, metalness: .1 });
  const woodStall = new T.MeshStandardMaterial({ color: 0x6b4426, roughness: .85 });
  const satinGold = new T.MeshStandardMaterial({ color: 0xe4b84f, roughness: .22, metalness: .9, envMap: cubeRT.texture, envMapIntensity: 1.5 });
  const satinSilver = new T.MeshStandardMaterial({ color: 0xdbe2ec, roughness: .18, metalness: .92, envMap: cubeRT.texture, envMapIntensity: 1.5 });
  const baubleRuby = new T.MeshStandardMaterial({ color: 0xc91e34, roughness: .14, metalness: .88, envMap: cubeRT.texture, envMapIntensity: 1.6 });
  const baubleBlue = new T.MeshStandardMaterial({ color: 0x1f62cc, roughness: .15, metalness: .86, envMap: cubeRT.texture, envMapIntensity: 1.6 });
  const socketMat = new T.MeshStandardMaterial({ color: 0x1c2026, roughness: .5, metalness: .5 });
  const junctionMat = new T.MeshStandardMaterial({ color: 0x222730, roughness: .42, metalness: .6 });

  const makeBulbMat = () => new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });

  /* ---------- outdoor-only light registries (5 distinct light types) ---------- */
  const bulbs = { fairy: [], c9: [], icicle: [], meteor: [], lantern: [] };
  const cityBulbs = { fairy: [], lantern: [] };
  const hubLeds = [];
  const heroHalos = [];
  const sqStars = [];

  /* ---------- helper builders ---------- */
  const addWire = (parent, pts, radius = 0.016, m = wireMat, segs = 24) => {
    const curve = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2])));
    const mesh = new T.Mesh(new T.TubeGeometry(curve, segs, radius, 5, false), m);
    mesh.castShadow = false;
    parent.add(mesh);
    return curve;
  };

  const catenaryPts = (a, b, sag = 0.45, steps = 10) => {
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const drop = 4 * sag * t * (1 - t);
      pts.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t) - drop, lerp(a[2], b[2], t)]);
    }
    return pts;
  };

  const makeBow = (parent, x, y, z, scale = 1, ry = 0, m = velvetRed) => {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(scale);
    const knot = new T.Mesh(new T.SphereGeometry(.075, 8, 6), m); g.add(knot);
    for (const s of [-1, 1]) {
      const loop = new T.Mesh(new T.TorusGeometry(.11, .036, 6, 12), m);
      loop.position.set(s * .12, .02, 0); loop.rotation.y = s * .25; loop.scale.set(1.15, .75, .7); g.add(loop);
      const tail = new T.Mesh(new T.BoxGeometry(.055, .28, .02), m);
      tail.position.set(s * .06, -.16, -.01); tail.rotation.z = s * .26; g.add(tail);
    }
    parent.add(g); return g;
  };

  const makeWreath = (parent, x, y, z, rad = .52, ry = 0, lightList = null) => {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry;
    const base = new T.Mesh(new T.TorusGeometry(rad, rad * .24, 8, 22), pineMid); g.add(base);
    const innerR = new T.Mesh(new T.TorusGeometry(rad * .94, rad * .16, 6, 18), pineFrost);
    innerR.position.z = .04; innerR.rotation.z = .3; g.add(innerR);
    const ornM = [baubleRuby, satinGold, satinSilver, baubleRuby];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + .2;
      const o = new T.Mesh(new T.SphereGeometry(rad * .1, 8, 6), ornM[i % ornM.length]);
      o.position.set(Math.cos(a) * rad * .96, Math.sin(a) * rad * .96, rad * .2);
      g.add(o);
    }
    makeBow(g, 0, rad * .95, rad * .22, rad * 1.65, 0, velvetRed);
    parent.add(g);
    /* only register electric LEDs when explicitly passed (strictly outdoor!) */
    if (lightList) {
      const wPts = [];
      for (let i = 0; i <= 32; i++) {
        const a = (i / 32) * Math.PI * 2;
        const rr = rad + Math.cos(a * 8) * (rad * .23);
        wPts.push([Math.cos(a) * rr, Math.sin(a) * rr, Math.sin(a * 8) * (rad * .19) + .05]);
      }
      addWire(g, wPts, .009, wireMat, 36);
      parent.updateMatrixWorld(true);
      const v = new T.Vector3();
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        v.set(Math.cos(a) * (rad + Math.cos(a * 8) * rad * .22), Math.sin(a) * (rad + Math.cos(a * 8) * rad * .22), rad * .25);
        v.applyMatrix4(g.matrixWorld);
        lightList.push({ x: v.x, y: v.y, z: v.z, s: 1.0, phase: i * .55 });
      }
    }
    return g;
  };

  const makeGiftBox = (parent, x, y, z, w, h, d, bodyHex, ribMat, ry = 0) => {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry;
    const bm = new T.MeshStandardMaterial({ color: bodyHex, roughness: .42, metalness: .16 });
    const bx = new T.Mesh(new T.BoxGeometry(w, h, d), bm); bx.position.y = h / 2; bx.castShadow = true; g.add(bx);
    const lid = new T.Mesh(new T.BoxGeometry(w + .04, h * .2, d + .04), bm); lid.position.y = h * .93; g.add(lid);
    const r1 = new T.Mesh(new T.BoxGeometry(w + .055, h + .05, .055), ribMat); r1.position.y = h / 2 + .01; g.add(r1);
    const r2 = new T.Mesh(new T.BoxGeometry(.055, h + .05, d + .055), ribMat); r2.position.y = h / 2 + .01; g.add(r2);
    makeBow(g, 0, h + .06, 0, Math.min(w, d) * 1.15, Math.PI / 4, ribMat);
    parent.add(g); return g;
  };

  const makeJunctionBox = (parent, x, y, z, ry = 0, labelScale = 1) => {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(labelScale);
    const body = new T.Mesh(new T.BoxGeometry(.36, .46, .16), junctionMat); g.add(body);
    const door = new T.Mesh(new T.BoxGeometry(.31, .41, .03), new T.MeshStandardMaterial({ color: 0x303744, roughness: .35, metalness: .72 }));
    door.position.z = -.085; g.add(door);
    const latch = new T.Mesh(new T.BoxGeometry(.03, .1, .02), satinSilver); latch.position.set(-.11, 0, -.105); g.add(latch);
    H_TYPE_META.forEach(([key], i) => {
      const m = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
      const led = new T.Mesh(new T.SphereGeometry(.02, 7, 5), m);
      led.position.set(-.1 + i * .05, .12, -.105);
      g.add(led);
      hubLeds.push({ mesh: led, mat: m, type: key, idx: i });
    });
    parent.add(g); return g;
  };

  const c9Sockets = [];
  const addC9Run = (parent, a, b, sag = 0.08, spacing = 0.72) => {
    const curve = addWire(parent, catenaryPts(a, b, sag, 10), .017, darkWireMat, 14);
    const len = curve.getLength();
    const n = Math.max(2, Math.floor(len / spacing));
    for (let i = 0; i <= n; i++) {
      const p = curve.getPoint(i / n);
      c9Sockets.push([p.x, p.y - .03, p.z]);
      bulbs.c9.push({ x: p.x, y: p.y - .13, z: p.z, s: 1, phase: i * .45 + p.x * .25 + p.z * .2 });
    }
    return curve;
  };

  const icicleWires = [];
  const addIcicleRun = (parent, a, b, spacing = 0.56) => {
    const curve = addWire(parent, [a, b], .013, darkWireMat, 2);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const n = Math.max(3, Math.floor(len / spacing));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t), z = lerp(a[2], b[2], t);
      const dropN = [3, 5, 4, 6, 3, 5][i % 6];
      const dropLen = dropN * .17;
      icicleWires.push([x, y - dropLen / 2, z, dropLen]);
      for (let k = 0; k < dropN; k++) {
        bulbs.icicle.push({
          x, y: y - .1 - k * .17, z,
          s: k === dropN - 1 ? 1.25 : .92,
          phase: t * 14, row: k, maxRow: dropN,
        });
      }
    }
    return curve;
  };

  const meteorCaps = [];
  const addMeteorTube = (parent, x, yTop, z, len = 0.96, anchorY = null, phase = 0) => {
    if (anchorY !== null && anchorY > yTop + .05) {
      addWire(parent, [[x, anchorY, z], [x, yTop, z]], .008, darkWireMat, 2);
    }
    meteorCaps.push([x, yTop, z, len]);
    const segs = 5;
    for (let k = 0; k < segs; k++) {
      bulbs.meteor.push({
        x, y: yTop - .08 - (k + .5) * ((len - .12) / segs), z,
        s: 1, seg: k, segs, phase,
      });
    }
  };

  const lanternDrops = [];
  const addFestoonCable = (parent, a, b, sag = 0.55, count = 5) => {
    const curve = addWire(parent, catenaryPts(a, b, sag, 14), .019, darkWireMat, 18);
    for (let i = 1; i <= count; i++) {
      const t = i / (count + 1);
      const p = curve.getPoint(t);
      const drop = .22;
      lanternDrops.push([p.x, p.y - drop / 2, p.z, drop]);
      const idx = bulbs.lantern.length;
      bulbs.lantern.push({ x: p.x, y: p.y - drop - .12, z: p.z, s: 1.0, phase: i * .9 + p.x * .15 });
      const sp = new T.Sprite(new T.SpriteMaterial({ map: haloTex, color: 0xffe6a8, transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending }));
      sp.position.set(p.x, p.y - drop - .12, p.z);
      sp.scale.setScalar(.9);
      parent.add(sp);
      heroHalos.push({ sp, type: 'lantern', idx, phase: i * .9, baseScale: .92 });
    }
    return curve;
  };

  const addGarlandSwag = (parent, a, b, sag = 0.35, thickness = 0.14, lightList = null) => {
    const pts = catenaryPts(a, b, sag, 12);
    const curve = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2])));
    const tube = new T.Mesh(new T.TubeGeometry(curve, 16, thickness, 6, false), pineMid);
    parent.add(tube);
    if (lightList) {
      const wirePts = [];
      const nW = 24;
      for (let i = 0; i <= nW; i++) {
        const t = i / nW, p = curve.getPoint(t);
        wirePts.push([p.x + Math.cos(t * 22) * thickness * 1.06, p.y + Math.sin(t * 22) * thickness * 1.06, p.z + Math.cos(t * 17) * thickness * .4]);
      }
      addWire(parent, wirePts, .009, wireMat, 22);
      const nL = Math.max(6, Math.round(curve.getLength() * 3.0));
      for (let i = 0; i <= nL; i++) {
        const t = i / nL, p = curve.getPoint(t);
        const off = thickness * 1.08;
        lightList.push({
          x: p.x + Math.cos(t * 20) * off * .4,
          y: p.y + Math.sin(t * 20) * off * .85,
          z: p.z + Math.sin(t * 14) * off * .85,
          s: 1.0, phase: t * 9 + p.x * .3,
        });
      }
    }
    return curve;
  };

  const buildStar = (size = .32, emissive = true) => {
    const g = new T.Group();
    const m = emissive
      ? new T.MeshBasicMaterial({ color: 0xffe89c, toneMapped: false })
      : satinGold;
    const core = new T.Mesh(new T.OctahedronGeometry(size * .48, 0), m); g.add(core);
    const vSpike = new T.Mesh(new T.OctahedronGeometry(size * .34, 0), m); vSpike.scale.set(.38, 2.2, .32); g.add(vSpike);
    const hSpike = new T.Mesh(new T.OctahedronGeometry(size * .34, 0), m); hSpike.scale.set(2.0, .38, .32); g.add(hSpike);
    for (const r of [Math.PI / 4, -Math.PI / 4]) {
      const d = new T.Mesh(new T.OctahedronGeometry(size * .26, 0), m);
      d.scale.set(1.45, .3, .28); d.rotation.z = r; g.add(d);
    }
    if (emissive) {
      const halo = new T.Sprite(new T.SpriteMaterial({ map: haloTex, color: 0xffeba8, transparent: true, opacity: .88, depthWrite: false, blending: T.AdditiveBlending }));
      halo.scale.setScalar(size * 5.2);
      halo.userData.noHl = true;
      g.add(halo);
      g.userData.starMat = m;
      g.userData.starHalo = halo;
    }
    return g;
  };

  /* ---------- 1. INDOOR MOVABLE CHRISTMAS TREE (with warm glowing lights & smooth ambient halos — ZERO extra PointLights!) ---------- */
  const _sharedSnowTipGeo = new T.OctahedronGeometry(.065, 0);
  const _sharedBaubleGeo = new T.SphereGeometry(.082, 7, 6);
  const _sharedMiniBaubleGeo = new T.SphereGeometry(.034, 6, 5);
  const _sharedIndoorBulbGeo = new T.SphereGeometry(.042, 6, 5);
  const indoorTwinkles = [];
  const indoorBulbPalette = [0xffcf78, 0xffe8b0, 0xff8088, 0x78e8b8, 0x8cc8ff, 0xffb347];
  const makeSmoothGlow = (color, scale, opacity) => {
    const sp = new T.Sprite(new T.SpriteMaterial({
      map: haloTex, color, transparent: true, opacity,
      depthWrite: false, blending: T.AdditiveBlending, fog: false,
    }));
    sp.scale.setScalar(scale);
    sp.userData.noHl = true;
    return sp;
  };
  const buildIndoorChristmasTree = (g, variant = true) => {
    const isBed = variant === 'bedroom';
    const tall = variant === true || isBed;
    const H = isBed ? 2.65 : tall ? 3.55 : 1.05;
    const baseR = isBed ? 0.94 : tall ? 1.24 : 0.42;
    const tiers = isBed ? 6 : tall ? 7 : 4;

    if (tall) {
      const skirt = new T.Mesh(new T.CylinderGeometry(baseR * .74, baseR * 1.12, .06, 18), velvetRed);
      skirt.position.y = .03; g.add(skirt);
      const trim = new T.Mesh(new T.TorusGeometry(baseR * 1.1, .03, 6, 20).rotateX(Math.PI / 2), satinGold);
      trim.position.y = .05; g.add(trim);
    } else {
      const pot = new T.Mesh(new T.CylinderGeometry(.24, .18, .26, 10), new T.MeshStandardMaterial({ color: 0xf4f1e8, roughness: .25, metalness: .1 }));
      pot.position.y = .13; g.add(pot);
      const rim = new T.Mesh(new T.TorusGeometry(.24, .022, 6, 12).rotateX(Math.PI / 2), satinGold);
      rim.position.y = .255; g.add(rim);
    }

    const trunkY0 = tall ? .06 : .24;
    const trunk = new T.Mesh(new T.CylinderGeometry(baseR * .07, baseR * .13, H * .3, 7), new T.MeshStandardMaterial({ color: 0x4f321e, roughness: .92 }));
    trunk.position.y = trunkY0 + H * .14; g.add(trunk);

    const treeTop = trunkY0 + H;
    const tierBase = trunkY0 + (isBed ? .30 : tall ? .42 : .16);
    for (let i = 0; i < tiers; i++) {
      const f = i / (tiers - 1);
      const r = lerp(baseR, baseR * .24, Math.pow(f, .92));
      const ch = (H / tiers) * (tall ? 1.85 : 1.9);
      const cy = lerp(tierBase + ch * .32, treeTop - ch * .42, f);
      const pm = i % 3 === 0 ? pineDark : i % 3 === 1 ? pineMid : pineFrost;
      const cone = new T.Mesh(new T.ConeGeometry(r, ch, tall ? 10 : 8, 1), pm);
      cone.position.y = cy; cone.rotation.y = i * .58; cone.castShadow = false; g.add(cone);
      const sub = new T.Mesh(new T.ConeGeometry(r * .9, ch * .82, tall ? 8 : 6, 1), i % 2 ? pineFrost : pineMid);
      sub.position.y = cy + .04; sub.rotation.y = i * .58 + .32; g.add(sub);
      if (tall) {
        const tipCount = Math.max(4, Math.round(lerp(isBed ? 7 : 9, 4, f)));
        for (let k = 0; k < tipCount; k++) {
          const a = (k / tipCount) * Math.PI * 2 + i * .58;
          const sc = (1 - f * .35) * (isBed ? .85 : 1);
          const tip = new T.Mesh(_sharedSnowTipGeo, snowTipM);
          tip.position.set(Math.cos(a) * r * .92, cy - ch * .46, Math.sin(a) * r * .92);
          tip.scale.set(1.2 * sc, .5 * sc, 1.2 * sc);
          g.add(tip);
        }
      }
    }

    // spiraling satin gold tinsel ribbon
    const ribPts = [];
    const nRib = isBed ? 52 : tall ? 64 : 30;
    const turns = isBed ? 4.2 : tall ? 4.8 : 2.8;
    for (let i = 0; i <= nRib; i++) {
      const t = i / nRib;
      const y = lerp(tierBase + .14, treeTop - .32, t);
      const r = lerp(baseR * .96, baseR * .14, Math.pow(t, .94)) + (tall ? .032 : .02);
      const a = t * turns * Math.PI * 2;
      ribPts.push(new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(ribPts), tall ? 64 : 32, isBed ? .026 : tall ? .034 : .014, 5, false), satinGold));

    // glossy metallic baubles & velvet bows
    const ornMats = [baubleRuby, satinGold, satinSilver, baubleBlue];
    const ornCount = isBed ? 32 : tall ? 44 : 14;
    for (let i = 0; i < ornCount; i++) {
      const f = (i + .5) / ornCount;
      const y = lerp(tierBase + .14, treeTop - (tall ? .42 : .25), Math.pow(f, .86));
      const r = lerp(baseR * .97, baseR * .2, Math.pow(f, .92)) * (.88 + (i % 3) * .06);
      const a = i * 2.3999632;
      const o = new T.Mesh(tall ? _sharedBaubleGeo : _sharedMiniBaubleGeo, ornMats[i % ornMats.length]);
      if (tall) o.scale.setScalar(((.068 + (i % 3) * .014) * (isBed ? .85 : 1)) / .082);
      o.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      g.add(o);
      if (tall && i % 4 === 0) {
        makeBow(g, Math.cos(a + .35) * (r * .95), y + .06, Math.sin(a + .35) * (r * .95), isBed ? .54 : .68, -(a + .35) + Math.PI / 2, i % 8 === 0 ? velvetRed : satinGold);
      }
    }

    // Warm glowing fairy lights + smooth additive ambient glow halos (stay on at night & during bedtime!)
    const bulbCount = isBed ? 36 : tall ? 42 : 14;
    for (let i = 0; i < bulbCount; i++) {
      const t = (i + .35) / bulbCount;
      const y = lerp(tierBase + .16, treeTop - (tall ? .26 : .14), t);
      const r = lerp(baseR * .99, baseR * .18, Math.pow(t, .92)) + (tall ? .04 : .025);
      const a = t * (isBed ? 4.4 : tall ? 4.8 : 2.6) * Math.PI * 2 + .6;
      const col = isBed
        ? (i % 3 === 0 ? 0xffd27d : i % 3 === 1 ? 0xffe8b8 : indoorBulbPalette[i % indoorBulbPalette.length])
        : indoorBulbPalette[i % indoorBulbPalette.length];
      const bm = new T.MeshBasicMaterial({ color: col, toneMapped: false });
      const bx = Math.cos(a) * r, bz = Math.sin(a) * r;
      const bulb = new T.Mesh(_sharedIndoorBulbGeo, bm);
      bulb.scale.setScalar(tall ? (isBed ? .92 : 1.0) : .58);
      bulb.position.set(bx, y, bz);
      g.add(bulb);
      if (i % (tall ? 2 : 3) === 0) {
        const sp = makeSmoothGlow(col, tall ? (isBed ? .52 : .58) : .26, isBed ? .42 : .34);
        sp.position.set(bx, y, bz);
        g.add(sp);
        indoorTwinkles.push({ sp, bm, baseO: isBed ? .42 : .34, phase: i * .93, speed: 1.4 + (i % 5) * .35, isBed });
      }
    }

    // Soft ambient room-wash glow sprites radiating smoothly from the tree center
    const coreGlow = makeSmoothGlow(0xffd088, isBed ? 4.2 : tall ? 5.2 : 1.6, isBed ? .26 : tall ? .20 : .12);
    coreGlow.position.set(0, treeTop * .54, 0);
    g.add(coreGlow);
    indoorTwinkles.push({ sp: coreGlow, bm: null, baseO: isBed ? .26 : tall ? .20 : .12, phase: isBed ? 1.1 : .2, speed: .7, isBed, soft: true });

    if (tall && !isBed) {
      // generous wrapped present boxes nested all around the living-room Christmas tree
      makeGiftBox(g, -.68, .06,  .74, .54, .34, .46, 0xa81628, satinGold, .35);
      makeGiftBox(g,  .62, .06,  .68, .48, .44, .48, 0x155d30, velvetRed, -.28);
      makeGiftBox(g,  .82, .06, -.36, .42, .28, .52, 0x193d80, satinSilver, .72);
      makeGiftBox(g, -.78, .06, -.34, .5,  .38, .42, 0xe8e2d5, velvetRed, -.65);
      makeGiftBox(g,  .06, .06,  .96, .38, .26, .34, 0xd9a93d, velvetRed, .18);
      makeGiftBox(g, -.18, .06, -.92, .44, .32, .4,  0x6b285e, satinGold, .45);
      makeGiftBox(g, -1.04, .06, .24, .36, .24, .38, 0x155d30, satinGold, .82);
      makeGiftBox(g,  1.02, .06, .22, .38, .26, .36, 0xa81628, satinSilver, -.52);
      makeGiftBox(g, -.68, .4,   .74, .28, .22, .26, 0xf2e4c4, velvetRed, -.22);
      makeGiftBox(g,  .62, .5,   .68, .24, .18, .24, 0xe4b84f, velvetRed, .44);
      makeGiftBox(g,  .42, .06, -.98, .44, .30, .38, 0x1f62cc, satinGold, -.18);
      makeGiftBox(g, -.58, .06, -.94, .40, .28, .36, 0xa81628, satinSilver, .62);
      makeGiftBox(g,  1.16, .06, -.12, .34, .40, .32, 0x155d30, satinGold, .14);
      makeGiftBox(g, -.16, .38, -.92, .26, .20, .26, 0xe8e2d5, velvetRed, -.35);
      makeGiftBox(g,  .08, .06, 1.32, .34, .22, .30, 0x155d30, satinSilver, .48);
      makeGiftBox(g, -.42, .06, 1.18, .38, .26, .34, 0xa81628, satinGold, -.4);
    } else if (isBed) {
      // cozy bedroom presents nestled around the bedroom tree
      makeGiftBox(g, -.50, .06,  .56, .42, .26, .38, 0xa81628, satinGold, .32);
      makeGiftBox(g,  .48, .06,  .52, .38, .34, .36, 0x155d30, velvetRed, -.25);
      makeGiftBox(g,  .62, .06, -.28, .34, .22, .40, 0x193d80, satinSilver, .68);
      makeGiftBox(g, -.58, .06, -.24, .38, .30, .34, 0xf0e6d2, velvetRed, -.55);
      makeGiftBox(g,  .04, .06,  .74, .32, .20, .28, 0xd9a93d, velvetRed, .15);
      makeGiftBox(g, -.10, .06, -.68, .36, .26, .32, 0x6b285e, satinGold, .42);
      makeGiftBox(g, -.50, .32,  .56, .24, .18, .22, 0xf2e4c4, velvetRed, -.22);
      makeGiftBox(g,  .48, .40,  .52, .20, .16, .20, 0xe4b84f, satinGold, .48);
    }

    // glowing golden star finial with smooth halo
    const spire = new T.Mesh(new T.CylinderGeometry(.016, .04, tall ? .22 : .1, 6), satinGold);
    spire.position.y = treeTop - (tall ? .06 : .03); g.add(spire);
    const star = buildStar(isBed ? .24 : tall ? .28 : .11, true);
    star.position.y = treeTop + (isBed ? .12 : tall ? .15 : .08);
    g.add(star);
    if (star.userData.starHalo) {
      indoorTwinkles.push({ sp: star.userData.starHalo, bm: star.userData.starMat, baseO: isBed ? .85 : .78, phase: .5, speed: 1.1, isBed, soft: true });
    }
  };

  Object.assign(FURN, {
    xmastree:  ['Christmas tree', 0, g => buildIndoorChristmasTree(g, true)],
    bedtree:   ['Bedroom Christmas tree', 0, g => buildIndoorChristmasTree(g, 'bedroom')],
    minitree:  ['Mini holiday tree', 0, g => buildIndoorChristmasTree(g, false)],
    giftstack: ['Wrapped gifts', 0, g => {
      makeGiftBox(g, -.28, 0, .14, .48, .38, .44, 0xa81628, satinGold, .25);
      makeGiftBox(g,  .32, 0, -.06, .42, .48, .42, 0x155d30, satinSilver, -.35);
      makeGiftBox(g,  .06, 0, .38, .36, .26, .34, 0x1d4ea0, satinGold, .6);
      makeGiftBox(g, -.16, .38, .08, .28, .22, .28, 0xe4b84f, velvetRed, .15);
    }],
    candleset: ['Holiday centerpiece', 0, g => {
      const tray = new T.Mesh(new T.CylinderGeometry(.38, .34, .05, 14), satinGold); tray.position.y = .025; g.add(tray);
      const ring = new T.Mesh(new T.TorusGeometry(.28, .07, 6, 14).rotateX(Math.PI / 2), pineMid); ring.position.y = .08; g.add(ring);
      [[-.12, .22, -.05], [.12, .17, .06], [0, .28, .02]].forEach(([cx, ch, cz], idx) => {
        const wax = new T.Mesh(new T.CylinderGeometry(.045, .048, ch, 8), new T.MeshStandardMaterial({ color: 0xfff5e4, roughness: .45 }));
        wax.position.set(cx, .05 + ch / 2, cz); g.add(wax);
        const flame = makeSmoothGlow(0xffc966, .28, .7);
        flame.position.set(cx, .08 + ch, cz); g.add(flame);
        indoorTwinkles.push({ sp: flame, bm: null, baseO: .7, phase: idx * 2.1, speed: 3.4, isBed: false });
      });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const b = new T.Mesh(new T.SphereGeometry(.032, 6, 5), baubleRuby);
        b.position.set(Math.cos(a) * .28, .12, Math.sin(a) * .28); g.add(b);
      }
    }],
  });

  /* Extra bedroom & upstairs ambient night-lights (warm fairy strings, headboard stars, bedside lantern glow)
     Added directly to `upper` so they hide cleanly when looking through the roof, and stay glowing at night & in bed! */
  const bedroomLightsG = new T.Group();
  bedroomLightsG.userData.dyn = true;
  if (typeof upper !== 'undefined') upper.add(bedroomLightsG); else scene.add(bedroomLightsG);
  const addFairyRun = (pts, count, colorA, colorB, scale = .42, opacity = .48) => {
    const curve = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2])));
    const wire = new T.Mesh(new T.TubeGeometry(curve, count * 2, .008, 4, false), new T.MeshStandardMaterial({ color: 0x1a261e, roughness: .8 }));
    bedroomLightsG.add(wire);
    for (let i = 0; i <= count; i++) {
      const t = i / count, p = curve.getPoint(t);
      const col = i % 2 === 0 ? colorA : colorB;
      const bm = new T.MeshBasicMaterial({ color: col, toneMapped: false });
      const b = new T.Mesh(_sharedIndoorBulbGeo, bm);
      b.scale.setScalar(.85);
      b.position.copy(p);
      bedroomLightsG.add(b);
      const sp = makeSmoothGlow(col, scale, opacity);
      sp.position.copy(p);
      bedroomLightsG.add(sp);
      indoorTwinkles.push({ sp, bm, baseO: opacity, phase: i * .68 + p.x * .2, speed: 1.5 + (i % 4) * .3, isBed: true });
    }
  };
  // Headboard / back bedroom wall glowing fairy garland draped smoothly over the bed
  addFairyRun([
    [HM.cx + 1.4, 7.15, HM.cz + 8.35],
    [HM.cx + 3.4, 6.65, HM.cz + 8.32],
    [HM.cx + 5.6, 6.95, HM.cz + 8.30],
    [HM.cx + 7.6, 6.62, HM.cz + 8.32],
    [HM.cx + 8.6, 7.20, HM.cz + 8.35],
  ], 18, 0xffd27a, 0xffeba8, .55, .52);
  // Side bedroom ceiling cove string along the east wall
  addFairyRun([
    [HM.cx + 8.55, 7.22, HM.cz + 8.2],
    [HM.cx + 8.52, 6.82, HM.cz + 5.2],
    [HM.cx + 8.55, 7.18, HM.cz + 2.2],
    [HM.cx + 8.52, 6.80, HM.cz - 1.0],
    [HM.cx + 8.55, 7.18, HM.cz - 4.0],
  ], 16, 0xffc66e, 0xff928b, .50, .46);
  // Diagonal overhead canopy twinkle lights above the bed
  addFairyRun([
    [HM.cx + 2.6, 7.35, HM.cz + 2.6],
    [HM.cx + 5.2, 7.05, HM.cz + 4.8],
    [HM.cx + 8.1, 7.32, HM.cz + 7.0],
  ], 12, 0xffe4a0, 0x9ed8ff, .52, .45);
  addFairyRun([
    [HM.cx + 8.2, 7.35, HM.cz + 2.6],
    [HM.cx + 5.5, 7.05, HM.cz + 4.9],
    [HM.cx + 2.4, 7.32, HM.cz + 7.4],
  ], 12, 0xffd088, 0x8ef0c0, .52, .45);
  // Warm bedside lantern soft ambient glow halos on both nightstands & cozy bedroom corner
  for (const [lx, ly, lz, col, sc] of [
    [HM.cx + 3.6, 5.15, HM.cz + 8.0, 0xffcb78, 2.2],
    [HM.cx + 7.6, 5.15, HM.cz + 8.0, 0xffcb78, 2.2],
    [HM.cx + 5.6, 6.1,  HM.cz + 5.4, 0xffb86c, 4.6],
    [HM.cx + 2.2, 5.4,  HM.cz + 5.5, 0xffd28a, 3.8],
  ]) {
    const halo = makeSmoothGlow(col, sc, .26);
    halo.position.set(lx, ly, lz);
    bedroomLightsG.add(halo);
    indoorTwinkles.push({ sp: halo, bm: null, baseO: .26, phase: lx * .3 + lz * .2, speed: .8, isBed: true, soft: true });
  }

  /* Animate smooth twinkling glow for indoor trees & bedroom night lights (brightens during night AND bedtime!) */
  let indoorTwinkleT = 0;
  const stepIndoorHolidayGlow = dt => {
    indoorTwinkleT += dt;
    const near = Math.hypot(P.x - HM.cx, P.z - HM.cz) < 60;
    if (!near) { bedroomLightsG.visible = false; return; }
    bedroomLightsG.visible = true;
    const dk = typeof darkness === 'function' ? darkness() : .5;
    const bedK = clamp(window.__holBedLightK || 0, 0, 1);
    const boost = Math.max(.45, Math.max(dk * 1.15, bedK * 1.45));
    for (let i = 0; i < indoorTwinkles.length; i++) {
      const tw = indoorTwinkles[i];
      const wave = .72 + .28 * Math.sin(indoorTwinkleT * tw.speed + tw.phase);
      const bedBoost = tw.isBed ? (1 + bedK * .55) : (1 + bedK * .35);
      tw.sp.material.opacity = clamp(tw.baseO * wave * boost * bedBoost, .08, .96);
    }
  };
  const _tickHolIndoor = tick;
  tick = raw => {
    _tickHolIndoor(raw);
    if (state === 'play' || state === 'down') stepIndoorHolidayGlow(Math.min(.05, raw || .016));
  };

  /* Seed & relocate hero indoor Christmas tree (centered in open 1st-floor living room away from stairs!)
     plus gorgeous full bedroom Christmas tree upstairs. */
  const HOL_IDS = ['xmastree', 'bedtree', 'minitree', 'giftstack', 'candleset'];
  const ensureHomeHoliday = (forceMissingTree = false) => {
    save.home ||= {};
    save.home.placed ||= [];
    let changed = false;
    const defaults = [
      { id: 'xmastree',  x: HM.cx - 2.2, z: HM.cz - 2.6, y: 0, r: 0.25 },
      { id: 'giftstack', x: HM.cx - 0.6, z: HM.cz - 4.2, y: 0, r: 0.42 },
      { id: 'giftstack', x: HM.cx + 7.2, z: HM.cz - 5.8, y: 0, r: -0.4 },
      { id: 'candleset', x: HM.cx + 3.8, z: HM.cz - 1.0, y: 0.85, r: 0 },
      { id: 'minitree',  x: HM.cx + 5.6, z: HM.cz - 4.2, y: 4, r: 0.1 },
      { id: 'bedtree',   x: HM.cx + 2.2, z: HM.cz + 5.6, y: 4, r: 0.35 },
    ];
    if (!save.home.xmasV1) {
      for (const p of defaults) {
        if (p.id === 'xmastree' && save.home.placed.some(q => q.id === 'xmastree')) continue;
        if (p.id === 'bedtree' && save.home.placed.some(q => q.id === 'bedtree')) continue;
        save.home.placed.push(p);
        changed = true;
      }
      save.home.xmasV1 = true;
      save.home.xmasCenterV2 = true;
      changed = true;
    } else if (forceMissingTree && !save.home.placed.some(q => q.id === 'xmastree')) {
      save.home.placed.push(defaults[0]);
      if (!save.home.placed.some(q => q.id === 'giftstack')) save.home.placed.push(defaults[1]);
      changed = true;
    }
    // One-time migration: move the old 1st-floor tree out from beside the stairs to the open middle of the room
    // and ensure the bedroom has its own gorgeous glowing Christmas tree!
    if (!save.home.xmasCenterV2) {
      const oldTree = save.home.placed.find(q => q.id === 'xmastree' && (q.y || 0) < 1);
      if (oldTree) {
        oldTree.x = HM.cx - 2.2;
        oldTree.z = HM.cz - 2.6;
        const gObj = placedG.find(q => q.p === oldTree);
        if (gObj) { gObj.g.position.set(oldTree.x, oldTree.y + .08, oldTree.z); if (typeof solidify14 === 'function') solidify14(gObj); }
      }
      const oldGift = save.home.placed.find(q => q.id === 'giftstack' && (q.y || 0) < 1 && q.x < HM.cx);
      if (oldGift) {
        oldGift.x = HM.cx - 0.6;
        oldGift.z = HM.cz - 4.2;
        const gObj = placedG.find(q => q.p === oldGift);
        if (gObj) { gObj.g.position.set(oldGift.x, oldGift.y + .08, oldGift.z); if (typeof solidify14 === 'function') solidify14(gObj); }
      }
      if (!save.home.placed.some(q => q.id === 'bedtree')) {
        save.home.placed.push(defaults[5]);
      }
      save.home.xmasCenterV2 = true;
      changed = true;
    } else if (forceMissingTree && !save.home.placed.some(q => q.id === 'bedtree')) {
      save.home.placed.push(defaults[5]);
      changed = true;
    }
    // Spawn any holiday piece in save.home.placed that syncHome skipped before FURN registration
    for (const p of save.home.placed) {
      if (!HOL_IDS.includes(p.id)) continue;
      if (!placedG.some(q => q.p === p)) spawnPiece(p);
    }
    if (changed) persist();
  };
  ensureHomeHoliday(true);
  if (typeof syncHome === 'function') {
    const _syncHomeH = syncHome;
    syncHome = () => {
      _syncHomeH();
      ensureHomeHoliday(false);
    };
  }

  /* ---------- 2. INDOOR HOLIDAY DECOR (Greenery, Bows & Stockings — ZERO ELECTRIC LIGHTS!) ---------- */
  makeWreath(holInLow, HM.cx, 3.35, HM.z0 + .28, .44, 0, null);
  addGarlandSwag(holInLow, [HM.cx - 1.6, 3.05, HM.z0 + .26], [HM.cx + 1.6, 3.05, HM.z0 + .26], .18, .12, null);
  addGarlandSwag(holInLow, [HM.x0 + 2.3, 3.6, HM.z0 + .28], [HM.cx - 2.9, 3.6, HM.z0 + .28], .26, .13, null);
  addGarlandSwag(holInLow, [HM.cx + 2.9, 3.6, HM.z0 + .28], [HM.x1 - 2.3, 3.6, HM.z0 + .28], .26, .13, null);
  addGarlandSwag(holInLow, [HM.x0 + 2.4, 3.6, HM.z1 - .28], [HM.cx, 3.6, HM.z1 - .28], .32, .13, null);
  addGarlandSwag(holInLow, [HM.cx, 3.6, HM.z1 - .28], [HM.x1 - 2.4, 3.6, HM.z1 - .28], .32, .13, null);
  {
    const rod = new T.Mesh(new T.CylinderGeometry(.02, .02, 2.2, 6).rotateZ(Math.PI / 2), satinGold);
    rod.position.set(HM.cx + 2.1, 2.35, HM.z0 + .25); holInLow.add(rod);
    [1.55, 2.1, 2.65].forEach((ox, i) => {
      const sock = new T.Group(); sock.position.set(HM.cx + ox, 2.25, HM.z0 + .25);
      const leg = new T.Mesh(new T.BoxGeometry(.16, .34, .09), i === 1 ? velvetGreen : velvetRed); leg.position.y = -.17; sock.add(leg);
      const foot = new T.Mesh(new T.BoxGeometry(.22, .13, .09), i === 1 ? velvetGreen : velvetRed); foot.position.set(.05, -.31, 0); sock.add(foot);
      const cuff = new T.Mesh(new T.BoxGeometry(.19, .09, .11), snowTipM); cuff.position.y = -.02; sock.add(cuff);
      holInLow.add(sock);
    });
  }
  // Staircase handrail pine garland + velvet bows (no lights inside!)
  {
    const rx = HM.x0 + 2.75, rz0 = HM.cz - 4, rz1 = HM.cz + 3.6;
    const pts = [];
    for (let k = 0; k <= 12; k++) {
      const t = k / 12;
      pts.push([rx + .08, 1.02 + t * 4.0, lerp(rz0, rz1, t)]);
    }
    const curve = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2])));
    holInLow.add(new T.Mesh(new T.TubeGeometry(curve, 22, .11, 6, false), pineMid));
    for (const t of [.15, .5, .85]) {
      const p = curve.getPoint(t);
      makeBow(holInLow, p.x + .12, p.y + .02, p.z, .75, Math.PI / 2, velvetRed);
    }
  }
  // Upstairs greenery (no lights inside!)
  addGarlandSwag(holInUp, [HM.x0 + 2.4, 7.62, HM.z0 + .28], [HM.cx - 2.9, 7.62, HM.z0 + .28], .24, .12, null);
  addGarlandSwag(holInUp, [HM.cx + 2.9, 7.62, HM.z0 + .28], [HM.x1 - 2.3, 7.62, HM.z0 + .28], .24, .12, null);
  addGarlandSwag(holInUp, [HM.x0 + 2.4, 7.62, HM.z1 - .28], [HM.x1 - 2.4, 7.62, HM.z1 - .28], .36, .13, null);
  makeWreath(holInUp, HM.x1 - .28, 6.2, HM.cz - 1.2, .42, -Math.PI / 2, null);

  /* ---------- 3. OUTDOOR HOME HOLIDAY DECOR & ALL 5 LIGHT TYPES ---------- */
  makeWreath(holOut, HM.cx, 3.68, HM.z0 - .22, .62, 0, bulbs.fairy);

  for (const side of [-1, 1]) {
    const px = HM.cx + side * 2.9, pz = HM.z0 - 2.08;
    const pts = [];
    for (let i = 0; i <= 30; i++) {
      const t = i / 30, a = t * Math.PI * 6 * side;
      pts.push([px + Math.cos(a) * .17, .22 + t * 2.8, pz + Math.sin(a) * .17]);
    }
    const curve = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2])));
    holOut.add(new T.Mesh(new T.TubeGeometry(curve, 36, .085, 6, false), pineMid));
    for (let i = 0; i <= 24; i++) {
      const p = curve.getPoint(i / 24);
      bulbs.fairy.push({ x: p.x + Math.sign(p.x - px || 1) * .07, y: p.y, z: p.z - .07, s: 1.1, phase: i * .35 + side });
    }
    makeBow(holOut, px, 2.75, pz - .18, .95, 0, velvetRed);
  }
  addGarlandSwag(holOut, [HM.cx - 2.95, 3.12, HM.z0 - 2.28], [HM.cx, 3.12, HM.z0 - 2.28], .25, .14, bulbs.fairy);
  addGarlandSwag(holOut, [HM.cx, 3.12, HM.z0 - 2.28], [HM.cx + 2.95, 3.12, HM.z0 - 2.28], .25, .14, bulbs.fairy);
  addC9Run(holOut, [HM.cx - 3.0, 3.36, HM.z0 - 2.3], [HM.cx + 3.0, 3.36, HM.z0 - 2.3], .04, .65);
  addIcicleRun(holOut, [HM.cx - 2.95, 3.08, HM.z0 - 2.26], [HM.cx + 2.95, 3.08, HM.z0 - 2.26], .52);

  const rx0 = HM.x0 - .72, rx1 = HM.x1 + .32, rz0 = HM.z0 - .72, rz1 = HM.z1 + .72, ry = HM.H2 + .26;
  addC9Run(holOut, [rx0, ry, rz0], [rx1, ry, rz0], .06, .74);
  addC9Run(holOut, [rx0, ry, rz1], [rx1, ry, rz1], .06, .74);
  addC9Run(holOut, [rx0, ry, rz0], [rx0, ry, rz1], .06, .78);
  addC9Run(holOut, [rx1, ry, rz0], [rx1, ry, rz1], .06, .78);

  const gx0 = HM.x1 + .32, gx1 = HM.g1 + .52, gz0 = HM.z0 - .52, gz1 = HM.z1 + .52, gy = 4.46;
  addC9Run(holOut, [gx0, gy, gz0], [gx1, gy, gz0], .05, .74);
  addC9Run(holOut, [gx0, gy, gz1], [gx1, gy, gz1], .05, .74);
  addC9Run(holOut, [gx1, gy, gz0], [gx1, gy, gz1], .05, .78);

  addIcicleRun(holOut, [rx0, HM.H2, rz0], [rx1, HM.H2, rz0], .58);
  addIcicleRun(holOut, [rx0, HM.H2, rz1], [rx1, HM.H2, rz1], .64);
  addIcicleRun(holOut, [gx0, 4.18, gz0], [gx1, 4.18, gz0], .56);
  addIcicleRun(holOut, [gx1, 4.18, gz0], [gx1, 4.18, gz1], .66);

  [[rx0, ry + .55, rz0], [rx1, ry + .55, rz0], [gx1, gy + .5, gz0]].forEach(([sx, sy, sz], i) => {
    const st = buildStar(.24, true);
    st.position.set(sx, sy, sz); holOut.add(st);
    const pole = new T.Mesh(new T.CylinderGeometry(.016, .016, .5, 6), satinGold);
    pole.position.set(sx, sy - .25, sz); holOut.add(pole);
    heroHalos.push({ sp: st.userData.starHalo, type: 'lantern', idx: i, phase: i * 1.4, baseScale: 1.4 });
  });

  for (let i = 0; i < 6; i++) {
    addMeteorTube(holOut, lerp(HM.x0 + 1.2, HM.x1 - 1.2, i / 5), HM.H2 - .18, HM.z0 - .68, 1.0, HM.H2, i * 1.15);
  }
  for (const side of [-1, 1]) {
    addMeteorTube(holOut, HM.cx + side * 2.55, 2.95, HM.z0 - 2.15, .86, 3.12, side * 1.8 + .5);
  }

  const fz = HM.lot.z0;
  for (const [fx0, fx1] of [[HM.lot.x0, HM.cx - 1.9], [HM.cx + 1.9, HM.x1 + 2], [HM.g1 - 1, HM.lot.x1]]) {
    const span = fx1 - fx0, bays = Math.max(1, Math.round(span / 3.4));
    for (let i = 0; i < bays; i++) {
      const ax = lerp(fx0, fx1, i / bays), bx = lerp(fx0, fx1, (i + 1) / bays);
      addGarlandSwag(holOut, [ax, 1.85, fz - .08], [bx, 1.85, fz - .08], .36, .11, bulbs.fairy);
      addC9Run(holOut, [ax, 2.02, fz - .1], [bx, 2.02, fz - .1], .18, .72);
      if (i > 0) makeBow(holOut, ax, 1.92, fz - .16, .8, 0, velvetRed);
    }
  }
  for (const side of [-1, 1]) {
    const cx = HM.cx + side * 1.98, groundPts = [];
    for (let k = 0; k < 4; k++) {
      const cz = lerp(fz + 1.8, HM.z0 - 3.0, k / 3);
      groundPts.push([cx, .08, cz]);
      const cane = new T.Group(); cane.position.set(cx, .04, cz);
      const ptsC = [[0, 0, 0], [0, .82, 0], [side * .05, 1.0, 0], [side * .18, 1.08, 0], [side * .3, .98, 0]];
      const cCurve = new T.CatmullRomCurve3(ptsC.map(p => new T.Vector3(p[0], p[1], p[2])));
      cane.add(new T.Mesh(new T.TubeGeometry(cCurve, 16, .042, 7, false), snowTipM));
      for (let s = 0; s < 5; s++) {
        const stripe = new T.Mesh(new T.TorusGeometry(.044, .016, 5, 10).rotateX(Math.PI / 2 + s * .1), velvetRed);
        stripe.position.copy(cCurve.getPoint(.12 + s * .17)); cane.add(stripe);
      }
      holOut.add(cane);
      const bx = cx + side * .26;
      const post = new T.Mesh(new T.CylinderGeometry(.024, .03, .55, 6), socketMat); post.position.set(bx, .31, cz); holOut.add(post);
      bulbs.lantern.push({ x: bx, y: .66, z: cz, s: .78, phase: k * .7 + side });
      const sp = new T.Sprite(new T.SpriteMaterial({ map: haloTex, color: 0xffe4a0, transparent: true, opacity: .48, depthWrite: false, blending: T.AdditiveBlending }));
      sp.position.set(bx, .66, cz); sp.scale.setScalar(.62); holOut.add(sp);
      heroHalos.push({ sp, type: 'lantern', idx: k, phase: k * .7, baseScale: .64 });
    }
    addWire(holOut, groundPts, .012, darkWireMat, 12);
  }

  addFestoonCable(holOut, [HM.cx - 2.9, 3.22, HM.z0 - 2.08], [HM.cx - 1.9, 2.24, fz], .55, 5);
  addFestoonCable(holOut, [HM.cx + 2.9, 3.22, HM.z0 - 2.08], [HM.cx + 1.9, 2.24, fz], .55, 5);
  const pMinX = HM.cx - 7.8, pMaxX = HM.cx + 7.8, pMinZ = HM.z1 + 7.8, pMaxZ = HM.z1 + 20.2;
  [[pMinX, pMinZ], [pMaxX, pMinZ], [pMinX, pMaxZ], [pMaxX, pMaxZ]].forEach(([px, pz]) => {
    const pole = new T.Mesh(new T.CylinderGeometry(.045, .065, 3.85, 8), socketMat);
    pole.position.set(px, 1.925, pz); holOut.add(pole);
    const cap = new T.Mesh(new T.SphereGeometry(.07, 8, 6), satinGold);
    cap.position.set(px, 3.88, pz); holOut.add(cap);
  });
  addFestoonCable(holOut, [pMinX, 3.75, pMinZ], [pMaxX, 3.75, pMinZ], .48, 6);
  addFestoonCable(holOut, [pMinX, 3.75, pMaxZ], [pMaxX, 3.75, pMaxZ], .48, 6);
  addFestoonCable(holOut, [pMinX, 3.75, pMinZ], [pMaxX, 3.75, pMaxZ], .68, 7);
  addFestoonCable(holOut, [pMaxX, 3.75, pMinZ], [pMinX, 3.75, pMaxZ], .68, 7);

  [[HM.cx - 11, fz + 3, 1.0], [HM.cx - 6, fz + 2.4, .8], [HM.cx + 6, fz + 2.4, .8]].forEach(([tx, tz, sc], ti) => {
    const tPts = [];
    for (let i = 0; i <= 22; i++) {
      const t = i / 22, a = t * Math.PI * 6, rr = lerp(.32, 1.05, t) * sc;
      tPts.push([tx + Math.cos(a) * rr, .4 + t * 2.5 * sc, tz + Math.sin(a) * rr]);
    }
    const tc = addWire(holOut, tPts, .01, wireMat, 24);
    for (let i = 0; i < 16; i++) {
      const p = tc.getPoint(i / 15);
      bulbs.fairy.push({ x: p.x, y: p.y, z: p.z, s: 1.05, phase: ti * 1.4 + i * .35 });
    }
    for (let m = 0; m < 3; m++) {
      const a = (m / 3) * Math.PI * 2 + ti * .9;
      addMeteorTube(holOut, tx + Math.cos(a) * 1.05 * sc, 2.85 * sc, tz + Math.sin(a) * 1.05 * sc, .85, 3.2 * sc, ti * 1.7 + m * 1.2);
    }
  });

  const makeReindeer = (parent, x, z, ry, sc = 1, lightList = bulbs.fairy) => {
    const g = new T.Group(); g.position.set(x, .04, z); g.rotation.y = ry; g.scale.setScalar(sc);
    const body = new T.Mesh(new T.CylinderGeometry(.24, .21, 1.02, 10).rotateX(Math.PI / 2), satinGold);
    body.position.set(0, .92, 0); g.add(body);
    const chest = new T.Mesh(new T.SphereGeometry(.25, 9, 7), satinGold); chest.position.set(0, .94, .48); g.add(chest);
    const neck = new T.Mesh(new T.CylinderGeometry(.1, .16, .62, 8), satinGold); neck.position.set(0, 1.28, .58); neck.rotation.x = .32; g.add(neck);
    const head = new T.Mesh(new T.SphereGeometry(.15, 8, 6), satinGold); head.position.set(0, 1.56, .72); head.scale.set(.85, .8, 1.45); g.add(head);
    const tail = new T.Mesh(new T.ConeGeometry(.07, .22, 6), snowTipM); tail.position.set(0, .98, -.58); tail.rotation.x = -.6; g.add(tail);
    [[-.13, .36], [.13, .36], [-.13, -.36], [.13, -.36]].forEach(([lx, lz]) => {
      const leg = new T.Mesh(new T.CylinderGeometry(.032, .04, .92, 6), satinGold); leg.position.set(lx, .46, lz); g.add(leg);
    });
    for (const s of [-1, 1]) {
      const a1 = new T.Mesh(new T.CylinderGeometry(.016, .026, .58, 5), satinGold); a1.position.set(s * .14, 1.88, .66); a1.rotation.set(-.25, 0, s * -.42); g.add(a1);
      const a2 = new T.Mesh(new T.CylinderGeometry(.012, .016, .28, 5), satinGold); a2.position.set(s * .26, 1.98, .72); a2.rotation.set(.4, 0, s * -.2); g.add(a2);
    }
    makeBow(g, 0, 1.15, .64, .75, 0, velvetRed);
    const nose = new T.Mesh(new T.SphereGeometry(.045, 7, 5), new T.MeshBasicMaterial({ color: 0xff2f42, toneMapped: false }));
    nose.position.set(0, 1.56, .95); g.add(nose);
    parent.add(g);
    g.updateMatrixWorld(true);
    const v = new T.Vector3();
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      v.set(Math.cos(a) * .28, .92 + Math.sin(a) * .24, ((i % 5) - 2) * .22);
      v.applyMatrix4(g.matrixWorld);
      lightList.push({ x: v.x, y: v.y, z: v.z, s: 1.0, phase: i * .4 });
    }
  };
  const makeSnowman = (parent, sx, sz, ry = .35, lightList = bulbs.fairy) => {
    const g = new T.Group(); g.position.set(sx, .04, sz); g.rotation.y = ry;
    const s1 = new T.Mesh(new T.SphereGeometry(.62, 12, 10), snowTipM); s1.position.y = .52; g.add(s1);
    const s2 = new T.Mesh(new T.SphereGeometry(.46, 12, 10), snowTipM); s2.position.y = 1.32; g.add(s2);
    const s3 = new T.Mesh(new T.SphereGeometry(.32, 12, 10), snowTipM); s3.position.y = 1.94; g.add(s3);
    const brim = new T.Mesh(new T.CylinderGeometry(.42, .42, .05, 14), socketMat); brim.position.y = 2.2; g.add(brim);
    const crown = new T.Mesh(new T.CylinderGeometry(.25, .28, .44, 14), socketMat); crown.position.y = 2.42; g.add(crown);
    const band = new T.Mesh(new T.CylinderGeometry(.284, .284, .08, 14), velvetRed); band.position.y = 2.27; g.add(band);
    const scarf = new T.Mesh(new T.TorusGeometry(.32, .075, 7, 16).rotateX(Math.PI / 2), velvetRed); scarf.position.y = 1.66; g.add(scarf);
    const tail = new T.Mesh(new T.BoxGeometry(.13, .48, .05), velvetRed); tail.position.set(.18, 1.42, .32); tail.rotation.z = -.18; g.add(tail);
    const nose = new T.Mesh(new T.ConeGeometry(.055, .28, 7).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0xff7b1f, roughness: .5 })); nose.position.set(0, 1.94, -.42); g.add(nose);
    for (const ex of [-.11, .11]) { const eye = new T.Mesh(new T.SphereGeometry(.038, 6, 5), socketMat); eye.position.set(ex, 2.02, -.29); g.add(eye); }
    for (let b = 0; b < 3; b++) { const btn = new T.Mesh(new T.SphereGeometry(.045, 6, 5), socketMat); btn.position.set(0, 1.46 - b * .2, -.45 + b * .02); g.add(btn); }
    for (const side of [-1, 1]) { const arm = new T.Mesh(new T.CylinderGeometry(.022, .034, .75, 5), new T.MeshStandardMaterial({ color: 0x5c3a21, roughness: .9 })); arm.position.set(side * .64, 1.42, 0); arm.rotation.z = side * -.95; g.add(arm); }
    parent.add(g);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      lightList.push({ x: sx + Math.cos(a) * .68, y: .55 + Math.sin(a * 2) * .2, z: sz + Math.sin(a) * .68, s: 1.0, phase: i * .6 });
    }
  };
  makeReindeer(holOut, HM.cx + 5.2, fz + 7.2, -.55, 1.08);
  makeReindeer(holOut, HM.cx + 6.9, fz + 6.2, -.82, .74);
  makeSnowman(holOut, HM.cx - 5.5, fz + 7.4, .35);

  makeGiftBox(holOut, HM.cx - 4.15, .04, HM.z0 - 2.65, .72, .62, .72, 0xa81628, satinGold, .28);
  makeGiftBox(holOut, HM.cx - 4.9,  .04, HM.z0 - 2.25, .48, .42, .48, 0x155d30, satinSilver, -.4);
  makeGiftBox(holOut, HM.cx + 4.15, .04, HM.z0 - 2.65, .72, .62, .72, 0x1d4ea0, satinGold, -.25);
  makeGiftBox(holOut, HM.cx + 4.95, .04, HM.z0 - 2.2,  .48, .44, .48, 0xa81628, satinSilver, .38);

  const jx = HM.x1 - 0.85, jy = 1.42, jz = HM.z0 - .22;
  makeJunctionBox(holOut, jx, jy, jz, 0, 1.05);
  addWire(holOut, [[jx, jy + .24, jz], [jx, HM.H2 + .18, jz]], .028, conduitMat, 6);
  addWire(holOut, [[jx, 4.38, jz], [gx1 - .4, 4.38, gz0]], .022, conduitMat, 6);
  addWire(holOut, [[jx, jy - .24, jz], [jx, .08, jz], [jx, .08, fz + 1.8], [HM.cx + 1.98, .08, fz + 1.8]], .022, darkWireMat, 14);
  makeJunctionBox(holOut, HM.cx + 2.55, .28, fz + 1.8, 0, .66);

  /* ---------- 4. GRAND DOWNTOWN SQUARE CHRISTMAS TREE & FESTIVITIES ---------- */
  {
    const cx = SQ.x, cz = SQ.z;
    // Festive circular plaza ring & stone base
    const plaza = new T.Mesh(new T.CylinderGeometry(7.2, 7.6, .16, 32), new T.MeshStandardMaterial({ color: 0xc8c2b4, roughness: .72 }));
    plaza.position.set(cx, .08, cz); plaza.receiveShadow = true; holSq.add(plaza);
    const rim = new T.Mesh(new T.TorusGeometry(7.35, .18, 8, 36).rotateX(Math.PI / 2), satinGold);
    rim.position.set(cx, .18, cz); holSq.add(rim);
    const skirt = new T.Mesh(new T.CylinderGeometry(3.1, 4.3, .22, 28), velvetRed);
    skirt.position.set(cx, .25, cz); holSq.add(skirt);
    const skirtTrim = new T.Mesh(new T.TorusGeometry(4.2, .12, 8, 32).rotateX(Math.PI / 2), satinGold);
    skirtTrim.position.set(cx, .34, cz); holSq.add(skirtTrim);

    // Grand 11.4m centerpiece Christmas tree!
    const H = 11.4, baseR = 4.05, tiers = 9, tierBase = 1.15, treeTop = 12.1;
    const trunk = new T.Mesh(new T.CylinderGeometry(.32, .58, 3.2, 10), new T.MeshStandardMaterial({ color: 0x4f321e, roughness: .92 }));
    trunk.position.set(cx, 1.6, cz); holSq.add(trunk);
    for (let i = 0; i < tiers; i++) {
      const f = i / (tiers - 1);
      const r = lerp(baseR, .78, Math.pow(f, .92));
      const ch = (H / tiers) * 1.9;
      const cy = lerp(tierBase + ch * .3, treeTop - ch * .42, f);
      const pm = i % 3 === 0 ? pineDark : i % 3 === 1 ? pineMid : pineFrost;
      const cone = new T.Mesh(new T.ConeGeometry(r, ch, 14, 1), pm);
      cone.position.set(cx, cy, cz); cone.rotation.y = i * .5; cone.castShadow = true; holSq.add(cone);
      const sub = new T.Mesh(new T.ConeGeometry(r * .9, ch * .82, 11, 1), i % 2 ? pineFrost : pineMid);
      sub.position.set(cx, cy + .08, cz); sub.rotation.y = i * .5 + .28; holSq.add(sub);
      // snow-dusted tips
      const tipN = Math.max(6, Math.round(lerp(12, 5, f)));
      for (let k = 0; k < tipN; k++) {
        const a = (k / tipN) * Math.PI * 2 + i * .5;
        const tip = new T.Mesh(new T.OctahedronGeometry(.18 * (1 - f * .35), 0), snowTipM);
        tip.position.set(cx + Math.cos(a) * r * .92, cy - ch * .46, cz + Math.sin(a) * r * .92);
        tip.scale.set(1.25, .5, 1.25); holSq.add(tip);
      }
    }
    // Giant gold ribbon spiral
    const ribPts = [];
    for (let i = 0; i <= 96; i++) {
      const t = i / 96, y = lerp(tierBase + .4, treeTop - .9, t);
      const r = lerp(baseR * .97, .52, Math.pow(t, .94)) + .1;
      const a = t * 5.8 * Math.PI * 2;
      ribPts.push(new T.Vector3(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r));
    }
    holSq.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(ribPts), 110, .09, 6, false), satinGold));

    // Spiral fairy light strand wrapping the grand tree
    const fPts = [];
    for (let i = 0; i <= 140; i++) {
      const t = i / 140, y = lerp(tierBase + .25, treeTop - .65, t);
      const r = lerp(baseR * 1.0, .58, Math.pow(t, .94)) + .14;
      const a = t * 9.5 * Math.PI * 2 + .4;
      fPts.push([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]);
    }
    const fCurve = addWire(holSq, fPts, .024, wireMat, 140);
    for (let i = 0; i < 160; i++) {
      const p = fCurve.getPoint(i / 159);
      bulbs.fairy.push({ x: p.x, y: p.y, z: p.z, s: 1.9, phase: i * .29 });
    }
    // Hanging snowfall meteor tubes around the lower tiers
    for (let m = 0; m < 10; m++) {
      const a = (m / 10) * Math.PI * 2;
      addMeteorTube(holSq, cx + Math.cos(a) * 3.85, 2.55, cz + Math.sin(a) * 3.85, 1.35, 3.1, m * .85);
    }
    // Oversized baubles & red/gold bows
    const ornMats = [baubleRuby, satinGold, satinSilver, baubleBlue];
    for (let i = 0; i < 68; i++) {
      const f = (i + .5) / 68;
      const y = lerp(tierBase + .35, treeTop - 1.0, Math.pow(f, .86));
      const r = lerp(baseR * .97, .62, Math.pow(f, .92)) * (.89 + (i % 3) * .05);
      const a = i * 2.3999632;
      const o = new T.Mesh(new T.SphereGeometry(.22 + (i % 3) * .04, 10, 8), ornMats[i % ornMats.length]);
      o.position.set(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r); holSq.add(o);
      if (i % 6 === 0) makeBow(holSq, cx + Math.cos(a + .3) * (r * .98), y + .22, cz + Math.sin(a + .3) * (r * .98), 1.85, -(a + .3) + Math.PI / 2, i % 12 === 0 ? velvetRed : satinGold);
    }
    // Radiant rotating giant Bethlehem Star topper!
    const topStar = buildStar(.98, true);
    topStar.position.set(cx, treeTop + .78, cz);
    holSq.add(topStar);
    sqStars.push(topStar);
    addCollider(cx - 2.4, cx + 2.4, cz - 2.4, cz + 2.4, 8);

    // Overflowing clusters & stacked pyramids of wrapped PRESENT BOXES all around the Downtown Grand Tree!
    const giftCols = [0xa81628, 0x155d30, 0x193d80, 0xe8e2d5, 0xd9a93d, 0x6b285e, 0xd6453d, 0x208060];
    const ribMats = [satinGold, velvetRed, satinSilver];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 + (i % 2) * .06;
      const rad = i % 2 === 0 ? 4.3 : 5.25;
      const w = .78 + (i % 3) * .28, h = .62 + (i % 4) * .22, d = .74 + ((i + 1) % 3) * .26;
      const gx = cx + Math.cos(a) * rad, gz = cz + Math.sin(a) * rad;
      makeGiftBox(holSq, gx, .16, gz, w, h, d, giftCols[i % giftCols.length], ribMats[i % ribMats.length], a + .4);
      if (i % 2 === 0) {
        const h2 = h * .58;
        makeGiftBox(holSq, gx, .16 + h, gz, w * .62, h2, d * .62, giftCols[(i + 2) % giftCols.length], ribMats[(i + 1) % ribMats.length], a - .3);
        if (i % 4 === 0) {
          makeGiftBox(holSq, gx, .16 + h + h2, gz, w * .38, h2 * .72, d * .38, giftCols[(i + 4) % giftCols.length], ribMats[i % ribMats.length], a + .7);
        }
      }
    }
    // Ornate golden stanchion posts with velvet ropes ringing the grand tree plaza
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, na = ((i + 1) / 12) * Math.PI * 2;
      const rr = 6.75, sx = cx + Math.cos(a) * rr, sz = cz + Math.sin(a) * rr;
      const st = new T.Mesh(new T.CylinderGeometry(.045, .07, .92, 6), satinGold);
      st.position.set(sx, .58, sz); holSq.add(st);
      const ball = new T.Mesh(new T.SphereGeometry(.09, 7, 5), satinGold);
      ball.position.set(sx, 1.06, sz); holSq.add(ball);
      addWire(holSq, catenaryPts([sx, .94, sz], [cx + Math.cos(na) * rr, .94, cz + Math.sin(na) * rr], .18, 6), .03, velvetRed, 8);
    }

    // 8 festive light poles radiating out into a warm overhead festoon canopy!
    const ringR = 13.5, poleH = 6.2;
    const poles = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const px = cx + Math.cos(a) * ringR, pz = cz + Math.sin(a) * ringR;
      poles.push([px, poleH, pz]);
      const pMesh = new T.Mesh(new T.CylinderGeometry(.1, .14, poleH, 8), socketMat);
      pMesh.position.set(px, poleH / 2, pz); holSq.add(pMesh);
      const cap = new T.Mesh(new T.SphereGeometry(.18, 8, 6), satinGold);
      cap.position.set(px, poleH + .1, pz); holSq.add(cap);
      makeWreath(holSq, px - Math.cos(a) * .25, 3.8, pz - Math.sin(a) * .25, .48, -a + Math.PI / 2, bulbs.fairy);
      // canopy strand to center tree + perimeter C9 strand
      addFestoonCable(holSq, [px, poleH - .1, pz], [cx + Math.cos(a) * 1.4, 8.2, cz + Math.sin(a) * 1.4], .95, 5);
      const nextA = (((i + 1) % 8) / 8) * Math.PI * 2 + Math.PI / 8;
      addC9Run(holSq, [px, poleH - .2, pz], [cx + Math.cos(nextA) * ringR, poleH - .2, cz + Math.sin(nextA) * ringR], .55, 1.05);
    }

    // 2 cozy Holiday Market / Hot Cocoa & Cider Booths (with glowing mugs & cheers activity!)
    const makeStall = (sx, sz, ry, title, subText) => {
      const g = new T.Group(); g.position.set(sx, 0, sz); g.rotation.y = ry;
      const base = new T.Mesh(new T.BoxGeometry(4.4, 1.15, 2.2), woodStall); base.position.y = .575; base.castShadow = true; g.add(base);
      const counter = new T.Mesh(new T.BoxGeometry(4.65, .14, 2.5), snowTipM); counter.position.y = 1.2; g.add(counter);
      for (const px of [-2.05, 2.05]) for (const pz of [-.95, .95]) {
        const post = new T.Mesh(new T.BoxGeometry(.14, 2.9, .14), woodStall); post.position.set(px, 1.45, pz); g.add(post);
      }
      for (let k = 0; k < 6; k++) {
        const aw = new T.Mesh(new T.BoxGeometry(.78, .18, 2.9), k % 2 ? snowTipM : velvetRed);
        aw.position.set(-1.95 + k * .78, 3.05, .05); aw.rotation.x = .18; g.add(aw);
      }
      // Hot cocoa urn + glowing cups + vendor inside
      const urn = new T.Mesh(new T.CylinderGeometry(.22, .25, .62, 10), satinGold); urn.position.set(-.9, 1.56, 0); g.add(urn);
      for (let m = 0; m < 4; m++) {
        const mug = new T.Mesh(new T.CylinderGeometry(.09, .08, .2, 8), m % 2 ? velvetRed : satinGold);
        mug.position.set(.1 + m * .34, 1.37, .45); g.add(mug);
      }
      const vendor = person(0xa81628, 0x222730, 0x3b2416);
      vendor.position.set(0, 0, -.55); g.add(vendor);
      holSq.add(g);
      g.updateMatrixWorld(true);
      const v1 = new T.Vector3(-2.3, 2.75, -1.4).applyMatrix4(g.matrixWorld);
      const v2 = new T.Vector3( 2.3, 2.75, -1.4).applyMatrix4(g.matrixWorld);
      addIcicleRun(holSq, [v1.x, v1.y, v1.z], [v2.x, v2.y, v2.z], .72);
      makeGiftBox(holSq, sx + Math.cos(ry) * 2.8, 0, sz - Math.sin(ry) * 2.8, .65, .52, .65, 0xa81628, satinGold, ry + .2);
      addCollider(sx - 2.3, sx + 2.3, sz - 1.3, sz + 1.3, 3.2);
      sign(title, '#ffd86b', sx, 3.95, sz, ry + Math.PI / 2, 4.4);
      const actX = sx + Math.sin(ry) * 2.5, actZ = sz + Math.cos(ry) * 2.5;
      if (typeof activity === 'function') {
        activity(actX, actZ, subText, 5, () => {
          if (typeof heal === 'function') heal(15);
          if (typeof move !== 'undefined') { move.stamina = 1; move.tired = false; }
          if (typeof Audio_ !== 'undefined') { Audio_.tone(980, .09, .18, 'triangle'); Audio_.tone(1320, .14, .16, 'sine'); }
          banner('Cheers!', 'Warm cocoa & holiday cheer!', '#ffd86b', 2.0);
        }, 2.4);
      }
    };
    makeStall(cx - 12.2, cz - 7.5, Math.PI * .22, 'HOT COCOA', 'Grab Hot Cocoa & Cheers!');
    makeStall(cx - 12.2, cz + 7.5, -Math.PI * .22, 'HOLIDAY BAR', 'Grab Cider & Cheers!');

    // 4 Festive standing cocktail/party tables around the square with red cloths, candles & drinks
    const partyTables = [
      [cx - 7.6, cz - 8.2],
      [cx - 7.8, cz + 8.0],
      [cx + 6.4, cz - 9.4],
      [cx + 6.8, cz + 9.2],
    ];
    for (const [tx, tz] of partyTables) {
      const tg = new T.Group(); tg.position.set(tx, 0, tz);
      const base = new T.Mesh(new T.CylinderGeometry(.32, .38, .08, 12), satinGold); base.position.y = .04; tg.add(base);
      const stem = new T.Mesh(new T.CylinderGeometry(.07, .09, 1.05, 8), satinGold); stem.position.y = .56; tg.add(stem);
      const cloth = new T.Mesh(new T.CylinderGeometry(.72, .88, 1.08, 14), velvetRed); cloth.position.y = .54; tg.add(cloth);
      const top = new T.Mesh(new T.CylinderGeometry(.76, .76, .08, 14), snowTipM); top.position.y = 1.1; tg.add(top);
      const rim = new T.Mesh(new T.TorusGeometry(.76, .035, 6, 16).rotateX(Math.PI / 2), satinGold); rim.position.y = 1.08; tg.add(rim);
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2 + .3;
        const cup = new T.Mesh(new T.CylinderGeometry(.075, .055, .19, 8), k % 2 ? satinGold : new T.MeshStandardMaterial({ color: 0xffe8c2, roughness: .2 }));
        cup.position.set(Math.cos(a) * .36, 1.24, Math.sin(a) * .36); tg.add(cup);
      }
      const candle = new T.Mesh(new T.SphereGeometry(.07, 7, 5), new T.MeshBasicMaterial({ color: 0xffd27a, toneMapped: false }));
      candle.position.set(0, 1.22, 0); tg.add(candle);
      holSq.add(tg);
      addCollider(tx - .65, tx + .65, tz - .65, tz + .65, 1.2);
    }

    // Grand Festive Holiday Concert Stage on the East side of the square (facing West toward the tree & crowd!)
    const stX = cx + 14.2, stZ = cz;
    const stageG = new T.Group(); stageG.position.set(stX, 0, stZ); stageG.rotation.y = -Math.PI / 2;
    const deck = new T.Mesh(new T.BoxGeometry(11.6, 1.15, 6.2), new T.MeshStandardMaterial({ color: 0x262934, roughness: .52, metalness: .35 }));
    deck.position.y = .575; deck.castShadow = true; deck.receiveShadow = true; stageG.add(deck);
    const skirtS = new T.Mesh(new T.BoxGeometry(11.8, .92, 6.4), velvetRed); skirtS.position.y = .46; stageG.add(skirtS);
    const trimTop = new T.Mesh(new T.BoxGeometry(11.9, .14, 6.5), satinGold); trimTop.position.y = 1.12; stageG.add(trimTop);
    // Stage steps facing crowd
    for (let s = 0; s < 3; s++) {
      const step = new T.Mesh(new T.BoxGeometry(3.2, .32, .55), new T.MeshStandardMaterial({ color: 0x353946, roughness: .65 }));
      step.position.set(0, .16 + s * .32, 3.85 - s * .42); stageG.add(step);
    }
    // Truss towers & overhead rig
    for (const px of [-5.2, 5.2]) for (const pz of [-2.5, 2.5]) {
      const col = new T.Mesh(new T.BoxGeometry(.32, 5.8, .32), satinSilver);
      col.position.set(px, 4.05, pz); stageG.add(col);
    }
    for (const pz of [-2.5, 2.5]) {
      const beam = new T.Mesh(new T.BoxGeometry(10.8, .34, .34), satinSilver);
      beam.position.set(0, 6.85, pz); stageG.add(beam);
    }
    for (const px of [-5.2, 5.2]) {
      const sideBeam = new T.Mesh(new T.BoxGeometry(.32, .32, 5.2), satinSilver);
      sideBeam.position.set(px, 6.85, 0); stageG.add(sideBeam);
    }
    // Twin holiday backdrop wreaths + glowing equalizer wall + speaker stacks
    const backdrop = new T.Mesh(new T.BoxGeometry(9.8, 3.8, .22), new T.MeshStandardMaterial({ color: 0x161b28, roughness: .55, metalness: .3 }));
    backdrop.position.set(0, 3.4, -2.55); stageG.add(backdrop);
    for (const wx of [-3.4, 3.4]) makeWreath(stageG, wx, 4.1, -2.35, .68, 0, null);
    // Glowing EQ bars on stage backdrop (animated!)
    const eqBars = [];
    const eqCols = [0xff2f52, 0xffc857, 0x20d677, 0x3fe0c5, 0xff5d8f];
    for (let i = 0; i < 12; i++) {
      const bm = new T.MeshBasicMaterial({ color: eqCols[i % eqCols.length], toneMapped: false });
      const bar = new T.Mesh(new T.BoxGeometry(.38, 1.0, .08), bm);
      bar.position.set(-2.2 + i * .4, 2.4, -2.4); stageG.add(bar);
      eqBars.push({ bar, phase: i * .55 });
    }
    // Speaker stacks
    for (const sx of [-4.6, 4.6]) {
      const spk = new T.Mesh(new T.BoxGeometry(1.5, 2.7, 1.25), new T.MeshStandardMaterial({ color: 0x171920, roughness: .7, metalness: .25 }));
      spk.position.set(sx, 2.5, 1.4); stageG.add(spk);
      for (const wy of [1.85, 3.05]) {
        const woofer = new T.Mesh(new T.CylinderGeometry(.48, .48, .08, 12).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: 0x323746, roughness: .4 }));
        woofer.position.set(sx, wy, 2.04); stageG.add(woofer);
      }
    }
    // DJ booth front center + glowing decks
    const djDesk = new T.Mesh(new T.BoxGeometry(3.8, 1.25, 1.2), new T.MeshStandardMaterial({ color: 0x141720, roughness: .35, metalness: .5 }));
    djDesk.position.set(0, 1.77, .6); stageG.add(djDesk);
    const djLed = new T.Mesh(new T.BoxGeometry(3.55, .18, .06), new T.MeshBasicMaterial({ color: 0x3fe0c5, toneMapped: false }));
    djLed.position.set(0, 2.28, 1.22); stageG.add(djLed);
    // Stage overhead sweeping spotlight beams!
    const sqBeams = [];
    const beamCols = [0xff2f52, 0xffc857, 0x3fe0c5, 0xff5d8f];
    for (let i = 0; i < 4; i++) {
      const bm = new T.MeshBasicMaterial({ color: beamCols[i], transparent: true, opacity: .16, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
      const cone = new T.Mesh(new T.ConeGeometry(2.5, 8.8, 10, 1, true).translate(0, -4.4, 0), bm);
      cone.position.set(-3.6 + i * 2.4, 6.7, 2.2);
      stageG.add(cone);
      sqBeams.push({ cone, mat: bm, phase: i * 1.4 });
    }
    // Overhead fairy string lights on stage truss
    for (let i = 0; i < 12; i++) {
      const p = new T.Vector3(-4.8 + i * .87, 6.62, 2.55).applyMatrix4(new T.Matrix4().compose(stageG.position, new T.Quaternion().setFromEuler(stageG.rotation), new T.Vector3(1, 1, 1)));
      bulbs.fairy.push({ x: p.x, y: p.y, z: p.z, s: 1.5, phase: i * .4 });
    }
    // Stage live performers: DJ + 2 festive dancers!
    const makeSantaHat = (headParent) => {
      const hat = new T.Group();
      const cone = new T.Mesh(new T.ConeGeometry(.24, .46, 8), velvetRed); cone.position.set(0, .28, -.02); cone.rotation.x = -.15; hat.add(cone);
      const brim = new T.Mesh(new T.TorusGeometry(.22, .055, 6, 12).rotateX(Math.PI / 2), snowTipM); brim.position.set(0, .06, 0); hat.add(brim);
      const pom = new T.Mesh(new T.SphereGeometry(.065, 6, 5), snowTipM); pom.position.set(0, .5, -.08); hat.add(pom);
      hat.position.set(0, 1.88, 0);
      headParent.add(hat);
    };
    const stageActors = [];
    [
      { x: 0, z: -.45, shirt: 0xa81628, pants: 0x161922, role: 'dj' },
      { x: -2.9, z: .5, shirt: 0x155d30, pants: 0x222630, role: 'dancer' },
      { x:  2.9, z: .5, shirt: 0xd9a93d, pants: 0x222630, role: 'dancer' },
    ].forEach((a, i) => {
      const m = person(a.shirt, a.pants, 0x2c1b12);
      m.position.set(a.x, 1.15, a.z);
      makeSantaHat(m);
      stageG.add(m);
      stageActors.push({ m, baseY: 1.15, role: a.role, phase: i * 1.9 });
    });
    holSq.add(stageG);
    sign('SALTLINE WINTER FEST', '#ff5d8f', stX - 2.75, 7.65, stZ, -Math.PI / 2, 10.2);
    addCollider(stX - 3.1, stX + 3.1, stZ - 5.9, stZ + 5.9, 2.2);

    // Striped candy-cane welcome arches on North & South approaches
    for (const side of [-1, 1]) {
      const az = cz + side * 14.5;
      for (const sx of [-2.6, 2.6]) {
        const post = new T.Mesh(new T.CylinderGeometry(.14, .18, 3.8, 8), snowTipM);
        post.position.set(cx + sx, 1.9, az); holSq.add(post);
        for (let r = 0; r < 5; r++) {
          const band = new T.Mesh(new T.TorusGeometry(.16, .045, 5, 10).rotateX(Math.PI / 2 + .2), velvetRed);
          band.position.set(cx + sx, .55 + r * .72, az); holSq.add(band);
        }
      }
      const arch = new T.Mesh(new T.TorusGeometry(2.6, .16, 8, 24, Math.PI), velvetRed);
      arch.position.set(cx, 3.8, az); holSq.add(arch);
      addC9Run(holSq, [cx - 2.6, 3.9, az], [cx + 2.6, 3.9, az], -.9, .65);
    }

    // Reindeer & Snowman welcoming committee on the square (clear of stage!)
    makeReindeer(holSq, cx + 8.6, cz - 9.2, -.9, 1.25, bulbs.fairy);
    makeReindeer(holSq, cx + 10.4, cz - 7.8, -1.1, .92, bulbs.fairy);
    makeSnowman(holSq, cx + 9.2, cz + 8.2, -.75, bulbs.fairy);

    // Festive partying crowd (28 animated people holding drinks — dance, drink, and cheers!)
    const partyShirts = [0xa81628, 0x155d30, 0x1f62cc, 0xd9a93d, 0xf2ece2, 0x6b285e, 0xd6453d, 0x2fa37b];
    const partyPants = [0x1c202a, 0x2f3b52, 0x45352b, 0x1a1d24];
    const cupColors = [0xd6453d, 0xe4b84f, 0x2ec970, 0xf4f1e8];
    const partyPeople = [];
    for (let i = 0; i < 28; i++) {
      // Arrange naturally in front of the stage and encircling the Christmas tree & cocktail tables
      let px, pz, face;
      if (i < 12) {
        // Dense dance crowd facing the concert stage (East)
        const row = i < 6 ? 0 : 1, col = i % 6;
        px = cx + 6.9 + row * 2.2 + ((i * 17) % 10) * .08;
        pz = cz - 5.2 + col * 2.1 + (row ? .8 : 0);
        face = Math.PI / 2;
      } else if (i < 20) {
        // Friends clustered around the 4 cocktail tables drinking & toasting
        const tIdx = (i - 12) % 4, side = (i - 12) < 4 ? 0 : 1;
        const [tx, tz] = partyTables[tIdx];
        const a = side * Math.PI + (tIdx * .55) + .4;
        px = tx + Math.cos(a) * 1.4; pz = tz + Math.sin(a) * 1.4;
        face = Math.atan2(tx - px, tz - pz);
      } else {
        // Guests admiring the grand tree & presents on the West/North/South plaza
        const a = ((i - 20) / 8) * Math.PI * 2 + .35;
        const rr = 8.4 + (i % 2) * 1.4;
        px = cx + Math.cos(a) * rr; pz = cz + Math.sin(a) * rr;
        face = Math.atan2(cx - px, cz - pz);
      }
      const m = person(partyShirts[i % partyShirts.length], partyPants[i % partyPants.length], [0x20140c, 0x4a2c18, 0xc9a24a, 0x17181d][i % 4]);
      m.position.set(px, 0, pz);
      m.rotation.y = face;
      // Add festive Santa hat to half the crowd!
      if (i % 2 === 0) makeSantaHat(m);
      // Put a bright drink cup / cocoa mug in the right hand!
      const cup = new T.Mesh(
        new T.CylinderGeometry(.075, .055, .18, 8),
        new T.MeshStandardMaterial({ color: cupColors[i % cupColors.length], roughness: .25, metalness: i % 4 === 1 ? .65 : .15 })
      );
      cup.position.set(0, -.48, .12);
      if (m.arms && m.arms[1]) m.arms[1].add(cup);
      holSq.add(m);
      partyPeople.push({
        m, x: px, z: pz, baseY: 0, baseYaw: face,
        phase: i * 1.37,
        mode: i % 3 === 0 ? 'cheers' : i % 3 === 1 ? 'drink' : 'dance',
        cycleT: (i * 0.7) % 6.5,
      });
    }
    window.__sqParty = { partyPeople, stageActors, eqBars, sqBeams, stX, stZ };
  }

  /* ---------- 5. INSTANCED OUTDOOR CHRISTMAS TREES FOR HOUSES, STREETS & BUSINESSES ---------- */
  const cityTrees = [];
  const nearTree = (x, z, d = 6.5) => cityTrees.some(t => Math.hypot(t.x - x, t.z - z) < d);

  // (A) Other Calder Hills houses
  if (Array.isArray(window.__houses10)) {
    for (const h of window.__houses10) {
      const tx = h.x - 3.6, tz = h.f + h.face * 4.4;
      if (Math.hypot(tx - HM.cx, tz - HM.cz) < 18) continue;
      if (nearTree(tx, tz, 6.0)) continue;
      cityTrees.push({ x: tx, z: tz, s: .92 + (h.n % 3) * .12, r: h.n * 1.1 });
    }
  }

  // (B) Businesses across the city
  if (typeof units !== 'undefined' && Array.isArray(units)) {
    units.forEach((u, i) => {
      if (['station', 'park', 'home'].includes(u.kind)) return;
      const side = (u.s || 1);
      const tx = u.cx + (i % 2 ? 1 : -1) * Math.min(7.5, Math.max(3.5, (u.W || 16) * .36));
      const tz = u.f - side * 2.2;
      if (Math.hypot(tx - SQ.x, tz - SQ.z) < 20) return;
      if (Math.hypot(tx - HM.cx, tz - HM.cz) < 22) return;
      if (nearTree(tx, tz, 7.5)) return;
      cityTrees.push({ x: tx, z: tz, s: 1.0 + (i % 3) * .12, r: i * .9 });
    });
  }

  // (C) Major streets & sidewalk corners (excluding downtown square center & roads!)
  for (let i = 0; i < N; i += 2) for (let j = 0; j < N; j += 2) {
    const key = i + ',' + j;
    if (key === '2,3') continue;
    const tx = blockC(i) + 25.5, tz = blockC(j) + 25.5;
    if (nearTree(tx, tz, 9.0)) continue;
    cityTrees.push({ x: tx, z: tz, s: 1.08, r: (i + j) * .8 });
  }

  // Build ultra-fast instanced geometry for ALL outdoor neighborhood/street/business trees + present boxes!
  if (cityTrees.length) {
    const o = new T.Object3D(), colTmp = new T.Color();
    const putCity = (geo, m, fn, cast = false) => {
      const im = new T.InstancedMesh(geo, m, cityTrees.length); im.castShadow = cast;
      cityTrees.forEach((t, i) => { fn(t, o, i); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
      im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); holCity.add(im); return im;
    };
    putCity(new T.CylinderGeometry(.14, .24, 1.0, 6).translate(0, .5, 0), woodStall, (t, o) => { o.position.set(t.x, 0, t.z); o.rotation.set(0, t.r, 0); o.scale.setScalar(t.s); });
    putCity(new T.ConeGeometry(1.42, 1.85, 8).translate(0, 1.45, 0), pineDark, (t, o) => { o.position.set(t.x, 0, t.z); o.rotation.set(0, t.r, 0); o.scale.setScalar(t.s); }, true);
    putCity(new T.ConeGeometry(1.08, 1.65, 8).translate(0, 2.45, 0), pineMid, (t, o) => { o.position.set(t.x, 0, t.z); o.rotation.set(0, t.r + .4, 0); o.scale.setScalar(t.s); }, false);
    putCity(new T.ConeGeometry(.72, 1.4, 8).translate(0, 3.35, 0), pineFrost, (t, o) => { o.position.set(t.x, 0, t.z); o.rotation.set(0, t.r + .8, 0); o.scale.setScalar(t.s); }, false);

    // Instanced colorful wrapped present boxes clustered around EVERY outdoor Christmas tree!
    const giftOffsets = [
      [-.82, .68, .54, .42, .48, 0xa81628],
      [ .78, .62, .48, .48, .48, 0x155d30],
      [ .68, -.68, .44, .34, .44, 0x193d80],
      [-.62, -.74, .50, .38, .42, 0xd9a93d],
    ];
    const gIm = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: 0xffffff, roughness: .42, metalness: .16 }), cityTrees.length * giftOffsets.length);
    const rIm = new T.InstancedMesh(new T.BoxGeometry(1.08, 1.06, .16), satinGold, cityTrees.length * giftOffsets.length);
    let gi = 0;
    for (const t of cityTrees) {
      for (const [ox, oz, w, h, d, hex] of giftOffsets) {
        const rx = ox * Math.cos(t.r) - oz * Math.sin(t.r), rz = ox * Math.sin(t.r) + oz * Math.cos(t.r);
        o.position.set(t.x + rx * t.s, h * t.s * .5, t.z + rz * t.s);
        o.rotation.set(0, t.r + ox, 0);
        o.scale.set(w * t.s, h * t.s, d * t.s); o.updateMatrix();
        gIm.setMatrixAt(gi, o.matrix); gIm.setColorAt(gi, colTmp.setHex(hex));
        rIm.setMatrixAt(gi, o.matrix);
        gi++;
      }
      // register glowing spiral bulbs & star topper per outdoor city tree!
      for (let k = 0; k < 10; k++) {
        const f = k / 9, a = k * 2.4 + t.r, rr = lerp(1.32, .35, f) * t.s, yy = lerp(.95, 3.45, f) * t.s;
        cityBulbs.fairy.push({ x: t.x + Math.cos(a) * rr, y: yy, z: t.z + Math.sin(a) * rr, s: 1.5 * t.s, phase: k * .5 + t.r });
      }
      cityBulbs.lantern.push({ x: t.x, y: 4.18 * t.s, z: t.z, s: 1.15 * t.s, phase: t.r });
    }
    gIm.instanceMatrix.needsUpdate = true; if (gIm.instanceColor) gIm.instanceColor.needsUpdate = true;
    rIm.instanceMatrix.needsUpdate = true;
    holCity.add(gIm); holCity.add(rIm);
  }

  /* ---------- 6. BUILD INSTANCED LIGHT POOLS (OUTDOOR ONLY!) ---------- */
  const _matObj = new T.Object3D();
  const makeStaticPool = (parent, geo, list, rotX = 0) => {
    if (!list.length) return null;
    const m = new T.InstancedMesh(geo, makeBulbMat(), list.length);
    list.forEach((p, i) => {
      _matObj.position.set(p.x, p.y, p.z);
      _matObj.rotation.set(rotX, 0, 0);
      _matObj.scale.setScalar(p.s || 1);
      _matObj.updateMatrix();
      m.setMatrixAt(i, _matObj.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    parent.add(m);
    return m;
  };
  const addHardware = (parent, geo, m, list, scaleY = false) => {
    if (!list.length) return;
    const im = new T.InstancedMesh(geo, m, list.length);
    list.forEach((arr, i) => {
      _matObj.position.set(arr[0], arr[1], arr[2]);
      _matObj.rotation.set(0, 0, 0);
      _matObj.scale.set(1, scaleY ? arr[3] : 1, 1);
      _matObj.updateMatrix();
      im.setMatrixAt(i, _matObj.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
    parent.add(im);
  };
  addHardware(holOut, new T.CylinderGeometry(.045, .052, .08, 6), socketMat, c9Sockets);
  addHardware(holOut, new T.CylinderGeometry(.007, .007, 1, 4), new T.MeshBasicMaterial({ color: 0xbfd8e6, transparent: true, opacity: .35 }), icicleWires, true);
  addHardware(holOut, new T.CylinderGeometry(.042, .042, 1, 7), new T.MeshStandardMaterial({ color: 0xd9f2ff, transparent: true, opacity: .24, roughness: .12, depthWrite: false }), meteorCaps, true);
  addHardware(holOut, new T.CylinderGeometry(.009, .009, 1, 4), darkWireMat, lanternDrops, true);

  const pools = {
    fairy:   makeStaticPool(holOut, new T.OctahedronGeometry(.048, 0), bulbs.fairy),
    c9:      makeStaticPool(holOut, new T.ConeGeometry(.082, .21, 6), bulbs.c9, Math.PI),
    icicle:  makeStaticPool(holOut, new T.CylinderGeometry(.024, .012, .13, 5), bulbs.icicle),
    meteor:  makeStaticPool(holOut, new T.CylinderGeometry(.034, .034, .17, 6), bulbs.meteor),
    lantern: makeStaticPool(holOut, new T.SphereGeometry(.15, 10, 8), bulbs.lantern),
  };
  const cityPools = {
    fairy:   makeStaticPool(holCity, new T.OctahedronGeometry(.072, 0), cityBulbs.fairy),
    lantern: makeStaticPool(holCity, new T.OctahedronGeometry(.18, 0), cityBulbs.lantern),
  };

  holOut.userData.noStream = holInLow.userData.noStream = holInUp.userData.noStream = holSq.userData.noStream = holCity.userData.noStream = true;

  /* 3 distance-gated PointLights (outdoor only, zero shadows!) */
  const plPorch  = new T.PointLight(0xffd48f, 0, 20, 1.35); plPorch.position.set(HM.cx, 3.0, HM.z0 - 3.6); scene.add(plPorch);
  const plYard   = new T.PointLight(0xffc46b, 0, 22, 1.35); plYard.position.set(HM.cx, 2.8, fz + 5.2); scene.add(plYard);
  const plSquare = new T.PointLight(0xffca74, 0, 32, 1.25); plSquare.position.set(SQ.x, 7.2, SQ.z); scene.add(plSquare);

  /* ---------- 7. OUTDOOR-ONLY HOLIDAY LIGHTS CONTROL UI ---------- */
  const xmasBtn = document.createElement('button');
  xmasBtn.id = 'xmasBtn'; xmasBtn.type = 'button'; xmasBtn.textContent = 'Holiday Lights'; xmasBtn.hidden = true;
  document.body.appendChild(xmasBtn);

  const xmasPanel = document.createElement('div');
  xmasPanel.id = 'xmasPanel'; xmasPanel.hidden = true;
  xmasPanel.innerHTML = `
    <div class="xhead"><b>Outdoor Holiday Lights</b><button type="button" data-close="1" aria-label="Close">×</button></div>
    <div class="xrow">
      <button type="button" class="xpower" data-power="1"></button>
      <div class="xmodes">${H_MODES.map(m => `<button type="button" data-mode="${m}">${m[0].toUpperCase() + m.slice(1)}</button>`).join('')}</div>
    </div>
    <div class="xlabel">Color System</div>
    <div class="xpals">
      ${H_PALETTES.map((p, i) => `<button type="button" data-pal="${i}"><span class="xsw">${p.swatches.map(c => `<i style="background:#${c.toString(16).padStart(6, '0')}"></i>`).join('')}</span><span>${p.name}</span></button>`).join('')}
    </div>
    <div class="xlabel">5 Connected Light Types</div>
    <div class="xtypes">
      ${H_TYPE_META.map(([k, lbl], i) => `<button type="button" data-type="${k}"><span>${i + 1}. ${lbl}</span><em data-state="${k}"></em></button>`).join('')}
    </div>
  `;
  document.body.appendChild(xmasPanel);

  const syncPanelUI = () => {
    const pw = xmasPanel.querySelector('[data-power]');
    pw.textContent = hCfg.on ? 'LIGHTS ON' : 'LIGHTS OFF';
    pw.classList.toggle('on', hCfg.on);
    xmasPanel.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === hCfg.mode));
    xmasPanel.querySelectorAll('[data-pal]').forEach(b => b.classList.toggle('on', Number(b.dataset.pal) === hCfg.palette));
    xmasPanel.querySelectorAll('[data-type]').forEach(b => {
      const k = b.dataset.type, on = !!hCfg.types[k];
      b.classList.toggle('on', on);
      b.querySelector('em').textContent = on ? 'ON' : 'OFF';
    });
  };
  xmasBtn.onclick = e => { e.preventDefault(); xmasPanel.hidden = !xmasPanel.hidden; syncPanelUI(); };
  xmasPanel.onclick = e => {
    const btn = e.target.closest('button'); if (!btn) return;
    e.preventDefault();
    if (btn.dataset.close) { xmasPanel.hidden = true; return; }
    if (btn.dataset.power) { hCfg.on = !hCfg.on; persist(); syncPanelUI(); SFX.click?.(); return; }
    if (btn.dataset.mode) { hCfg.mode = btn.dataset.mode; persist(); syncPanelUI(); SFX.click?.(); return; }
    if (btn.dataset.pal !== undefined) { hCfg.palette = Number(btn.dataset.pal); persist(); syncPanelUI(); Audio_.tone(660, .06, .12); return; }
    if (btn.dataset.type) {
      const k = btn.dataset.type; hCfg.types[k] = !hCfg.types[k];
      persist(); syncPanelUI(); SFX.click?.();
    }
  };
  syncPanelUI();

  /* ---------- 8. LIVE ANIMATION LOOP (STRICTLY OUTDOOR LIGHTS!) ---------- */
  const _col = new T.Color();
  const _dim = new T.Color(0x16191f);
  let _ht = 0;

  const evalBrightness = (type, item, i, t, mode, darkBoost) => {
    if (mode === 'steady') return type === 'meteor' ? ((Math.sin(t * 2.5 + item.phase) + 1) * .25 + .55) * darkBoost : 1.0 * darkBoost;
    if (type === 'meteor') {
      const period = 1.65;
      const head = (((t * 1.15 + item.phase) % period) / period) * (item.segs + 3.2);
      const dist = head - item.seg;
      const trail = dist >= 0 && dist < 3.4 ? Math.max(0, 1 - dist / 3.4) : 0;
      return (.08 + trail * trail * 1.35) * darkBoost;
    }
    if (mode === 'chase') return (((Math.floor(t * 3.8) + i) % 4) === 0 ? 1.2 : .42) * darkBoost;
    if (mode === 'twinkle') {
      const s = Math.sin(t * (type === 'fairy' ? 5.2 : 2.8) + item.phase * 2.1);
      return (.38 + .72 * (s * .5 + .5) ** 2) * darkBoost;
    }
    if (type === 'fairy')   return (.6 + .52 * Math.sin(t * 3.8 + item.phase * 1.7)) * darkBoost;
    if (type === 'c9')      return (.72 + .38 * Math.sin(t * 2.4 + item.phase)) * darkBoost;
    if (type === 'icicle')  {
      const wave = Math.sin(t * 3.4 - item.phase * .55 - item.row * .65);
      return (.35 + .85 * Math.pow(wave * .5 + .5, 1.8)) * darkBoost;
    }
    return (.68 + .42 * Math.sin(t * 1.85 + item.phase)) * darkBoost;
  };

  let _bulbUploadT = 0;
  let _cityUploadT = 0;
  function updateHoliday(dt) {
    _ht += dt;
    const lowQ = (save.vfxQ || 'auto') === 'low' || (typeof window !== 'undefined' && window.__pipeEmergency);
    const inside = inHouse();
    const distH = Math.hypot(P.x - HM.cx, P.z - HM.cz);
    const distS = Math.hypot(P.x - SQ.x, P.z - SQ.z);
    const nearAnyLightZone = distH < 130 || distS < 150;

    holInLow.visible = distH < 80;
    holInUp.visible = distH < 80 && upper.visible;
    holSq.visible = distS < 170;
    holCity.visible = !inside;
    /* hide ALL outdoor glowing light strings when viewing inside the house */
    holOut.visible = !inside && nearAnyLightZone;

    /* Holiday Lights button & panel appear ONLY when outside! */
    const showBtn = state === 'play' && !inside && !P.car && !P.ride && !INNER.on && (distH < 36 || distS < 32) && !(typeof window !== 'undefined' && window.__ghostActive);
    xmasBtn.hidden = !showBtn;
    if (!showBtn && !xmasPanel.hidden) xmasPanel.hidden = true;

    const pal = H_PALETTES[hCfg.palette] || H_PALETTES[0];
    const dk = darkness();
    const darkBoost = lerp(.8, 1.28, dk);
    const masterOn = !!hCfg.on && !inside;

    _bulbUploadT += dt;
    _cityUploadT += dt;
    const doBulbs = _bulbUploadT >= (lowQ ? 0.25 : 0.085);
    const doCity = _cityUploadT >= (lowQ ? 0.45 : 0.16);

    if (nearAnyLightZone && !inside) {
      if (doBulbs) _bulbUploadT = 0;
      for (const [key] of H_TYPE_META) {
        const im = pools[key]; if (!im) continue;
        const typeOn = masterOn && !!hCfg.types[key];
        im.visible = typeOn;
        if (!typeOn || !doBulbs) continue;
        const list = bulbs[key], sw = pal[key];
        for (let i = 0; i < list.length; i++) {
          _col.setHex(sw[i % sw.length]).multiplyScalar(evalBrightness(key, list[i], i, _ht, hCfg.mode, darkBoost));
          im.setColorAt(i, _col);
        }
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
      }
      if (doBulbs) {
        for (const led of hubLeds) {
          const on = masterOn && !!hCfg.types[led.type];
          if (on) led.mat.color.setHex(pal[led.type][0]).multiplyScalar(1.1);
          else led.mat.color.copy(_dim);
        }
        for (const h of heroHalos) {
          const on = masterOn && !!hCfg.types[h.type];
          h.sp.visible = on;
          if (!on) continue;
          const pulse = .86 + .22 * Math.sin(_ht * 2.1 + h.phase);
          h.sp.material.color.setHex(pal[h.type][h.idx % pal[h.type].length]);
          h.sp.material.opacity = lerp(.32, .72, dk) * pulse;
          h.sp.scale.setScalar(h.baseScale * pulse);
        }
      }
    }

    // update outdoor city/business/house tree lights on throttled cadence
    if (!inside && doCity) {
      _cityUploadT = 0;
      for (const key of ['fairy', 'lantern']) {
        const im = cityPools[key]; if (!im) continue;
        const on = masterOn && !!hCfg.types[key];
        im.visible = on;
        if (!on) continue;
        const list = cityBulbs[key], sw = pal[key];
        for (let i = 0; i < list.length; i++) {
          _col.setHex(sw[i % sw.length]).multiplyScalar(evalBrightness(key, list[i], i, _ht, hCfg.mode, darkBoost));
          im.setColorAt(i, _col);
        }
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
      }
    }

    // animate Downtown Square grand star topper
    for (const st of sqStars) {
      st.visible = true;
      st.rotation.y = _ht * .6;
      const spulse = .9 + .16 * Math.sin(_ht * 2.4);
      if (st.userData.starMat) st.userData.starMat.color.setHex(pal.lantern[0]).multiplyScalar(masterOn && hCfg.types.lantern ? 1.2 * spulse : .6);
      if (st.userData.starHalo) {
        st.userData.starHalo.visible = masterOn && !!hCfg.types.lantern;
        st.userData.starHalo.material.color.setHex(pal.lantern[0]);
        st.userData.starHalo.scale.setScalar(5.0 * spulse);
      }
    }

    // 3 outdoor-only distance-gated bounce lights
    const lightScale = masterOn ? lerp(.55, 1.0, dk) : 0;
    if (lightScale > 0 && distH < 85 && (hCfg.types.c9 || hCfg.types.icicle || hCfg.types.lantern)) {
      plPorch.color.setHex(pal.porchGlow); plPorch.intensity = 14 * lightScale;
      plYard.color.setHex(pal.yardGlow); plYard.intensity = 13 * lightScale;
    } else plPorch.intensity = plYard.intensity = 0;

    if (lightScale > 0 && distS < 110) {
      plSquare.color.setHex(pal.squareGlow); plSquare.intensity = 28 * lightScale;
    } else plSquare.intensity = 0;

    // animate Downtown Square Winter Fest stage, spotlights, and partying/drinking/cheering crowd!
    if (distS < 120 && window.__sqParty) {
      const sp = window.__sqParty;
      const beat = _ht * 7.2;
      for (const b of sp.eqBars) {
        const s = .3 + Math.abs(Math.sin(beat * .7 + b.phase)) * 2.1;
        b.bar.scale.y = s;
        b.bar.position.y = 1.9 + s * .42;
      }
      for (const sb of sp.sqBeams) {
        sb.cone.visible = masterOn;
        sb.cone.rotation.z = Math.sin(_ht * 1.4 + sb.phase) * .55;
        sb.cone.rotation.x = .32 + Math.cos(_ht * 1.1 + sb.phase) * .25;
        sb.mat.opacity = lerp(.08, .22, dk) * (.82 + .22 * Math.sin(_ht * 4 + sb.phase));
      }
      for (const sa of sp.stageActors) {
        const bounce = Math.abs(Math.sin(beat * (sa.role === 'dj' ? .5 : .85) + sa.phase)) * .16;
        sa.m.position.y = sa.baseY + bounce;
        if (sa.m.arms && sa.m.arms.length >= 2) {
          if (sa.role === 'dj') {
            sa.m.arms[0].rotation.x = -1.1 + Math.sin(beat + sa.phase) * .3;
            sa.m.arms[1].rotation.x = -2.4 + Math.cos(beat + sa.phase) * .45;
          } else {
            sa.m.arms[0].rotation.x = -2.2 + Math.sin(beat + sa.phase) * .6;
            sa.m.arms[1].rotation.x = -2.2 - Math.sin(beat + sa.phase) * .6;
            sa.m.legs[0].rotation.x = Math.sin(beat + sa.phase) * .28;
            sa.m.legs[1].rotation.x = -sa.m.legs[0].rotation.x;
          }
        }
      }
      for (const pp of sp.partyPeople) {
        pp.cycleT += dt;
        if (pp.cycleT > 6.5) {
          pp.cycleT = 0;
          pp.mode = pp.mode === 'dance' ? 'drink' : pp.mode === 'drink' ? 'cheers' : 'dance';
          if (pp.mode === 'cheers' && distS < 26 && typeof puff === 'function') {
            puff('spark', pp.x, 1.85, pp.z, 2, .35, .15, .35, .35);
          }
        }
        const m = pp.m, ph = pp.phase;
        const bob = Math.abs(Math.sin(beat * .85 + ph)) * (pp.mode === 'dance' ? .14 : .06);
        m.position.y = pp.baseY + bob;
        m.rotation.y = pp.baseYaw + Math.sin(_ht * 1.6 + ph) * (pp.mode === 'dance' ? .35 : .14);
        if (m.arms && m.arms.length >= 2) {
          if (pp.mode === 'drink') {
            // Raise cup smoothly to mouth, sip, lower
            const sip = Math.sin(clamp(pp.cycleT / 2.2, 0, 1) * Math.PI);
            m.arms[1].rotation.x = lerp(-.55, -2.05, sip);
            m.arms[1].rotation.z = lerp(0, .28, sip);
            m.arms[0].rotation.x = Math.sin(beat * .5 + ph) * .18;
            if (m.head) m.head.rotation.x = -sip * .28;
          } else if (pp.mode === 'cheers') {
            // Raise both arms & toast cup high toward friends!
            const toast = .5 + .5 * Math.sin(_ht * 5.2 + ph);
            m.arms[1].rotation.x = -2.45 - toast * .25;
            m.arms[1].rotation.z = -.18;
            m.arms[0].rotation.x = -2.35 + Math.cos(_ht * 5.2 + ph) * .22;
            if (m.head) m.head.rotation.x = -.12;
          } else {
            // Energetic dance holding drink up!
            m.arms[1].rotation.x = -1.25 + Math.sin(beat + ph) * .32;
            m.arms[1].rotation.z = .08;
            m.arms[0].rotation.x = -2.1 + Math.cos(beat + ph) * .65;
            if (m.head) m.head.rotation.x = Math.sin(beat * .5 + ph) * .08;
          }
          const step = pp.mode === 'dance' ? Math.sin(beat * .85 + ph) * .26 : Math.sin(beat * .4 + ph) * .1;
          m.legs[0].rotation.x = step;
          m.legs[1].rotation.x = -step;
        }
      }
      // Subtle festive groove when right inside the square plaza!
      if (state === 'play' && distS < 28 && !P.car && typeof Audio_ !== 'undefined' && Math.random() < dt * 1.35) {
        Audio_.tone([523, 587, 659, 784, 880, 1046][(Math.random() * 6) | 0], .14, .035 * (1 - distS / 30), 'triangle');
      }
    }
  }

  const _tickH = tick;
  tick = dt => {
    _tickH(dt);
    updateHoliday(dt);
  };

  window.__holiday = {
    palettes: H_PALETTES,
    modes: H_MODES,
    cfg: hCfg,
    square: SQ,
    cityTreeCount: cityTrees.length,
    counts: Object.fromEntries(Object.entries(bulbs).map(([k, v]) => [k, v.length])),
    setPalette: i => { hCfg.palette = i % H_PALETTES.length; persist(); syncPanelUI(); },
    setMode: m => { if (H_MODES.includes(m)) { hCfg.mode = m; persist(); syncPanelUI(); } },
  };
})();
