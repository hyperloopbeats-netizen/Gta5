/* ================= dinner at home: three dinner cutscenes =================
   Sitting down at your dining table at home plays a dinner scene of about 17.5 seconds, with no HUD on
   screen, while the meal bar fills all the way up:
     1. You pull out Lucia's chair, she sits, you push it in, walk round and sit down.
     2. The camera flies slowly over the table: the meals, the drinks and the desserts.
     3. It pulls back to a side view of the two of you eating, chatting, raising a toast, drinking and
        eating again, with little speech bubbles.
   The table is laid for the scene: a cloth runner, a plate with food, a fork, a knife, a cup or glass
   and a napkin for each of you, serving dishes, drinks and desserts, and a chair for Lucia if there is
   none. Three dinners take turns, each with its own food, drinks, table and camera moves:
     Italian night, sushi and noodles, and a holiday roast.
   Esc or a tap on the picture skips to the end (the meal bar still fills). Getting up clears the table. */
(() => {
  const V3 = T.Vector3;
  const std = (c, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .55, metalness: 0 }, o));
  const M_ = {
    plate: std(0xf6f3ea, { roughness: .3 }), rim: std(0xd9b25a, { metalness: .6, roughness: .3 }),
    silver: std(0xd8dde4, { metalness: .9, roughness: .22 }), glass: std(0xcfe8ff, { transparent: true, opacity: .35, roughness: .05 }),
    wine: std(0x7a1028, { transparent: true, opacity: .85, roughness: .1 }), bubbly: std(0xf3d67a, { transparent: true, opacity: .8, roughness: .1 }),
    tea: std(0x8a5a2a, { roughness: .2 }), bottleG: std(0x1d4a2a, { roughness: .15, metalness: .2 }), bottleD: std(0x1a1410, { roughness: .2 }),
    flame: new T.MeshBasicMaterial({ color: 0xffc36a }), wax: std(0xf7f0de), gold: std(0xd9b25a, { metalness: .7, roughness: .3 }),
    bowl: std(0x2d3a52, { roughness: .35 }), wood: std(0x7b5230), black: std(0x16181d), white: std(0xfbfbf7),
  };
  const F = {
    pasta: std(0xf2cf6b), sauce: std(0xb8321e), meat: std(0x6d3a22), basil: std(0x3f8f35), bread: std(0xd9a352), cheese: std(0xf5e6a8),
    rice: std(0xfaf8f2), nori: std(0x1c2a1e), salmon: std(0xf08a5d), tuna: std(0xc2344a), egg: std(0xf3c94a), noodle: std(0xf0d890), broth: std(0xc98a3d),
    green: std(0x5aa843), roast: std(0x9a5a26), potato: std(0xe0b357), carrot: std(0xe8742a), pea: std(0x7fc04a), gravy: std(0x6a3b1e),
    cake: std(0x4a2615), cream: std(0xfff3e0), berry: std(0xc2184b), mochiP: std(0xf7b6c8), mochiG: std(0xb9e3a1), mochiW: std(0xfbf5ea),
    tira: std(0xc9a17a), cocoa: std(0x5a3520), orange: std(0xf2992e), grape: std(0x6d2a6e),
  };
  const cyl = (rt, rb, h, m, seg = 16) => new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg), m);
  const sph = (r, m, sx = 1, sy = 1, sz = 1) => { const o = new T.Mesh(new T.SphereGeometry(r, 12, 8), m); o.scale.set(sx, sy, sz); return o; };
  const bx = (w, h, d, m) => new T.Mesh(new T.BoxGeometry(w, h, d), m);
  const at = (o, x, y, z, parent) => { o.position.set(x, y, z); if (parent) parent.add(o); return o; };

  /* ---------- the three dinners ---------- */
  const DINNERS = [
    { name: 'Italian night', cloth: 0xb3262e, napkin: 0xf4efe4, cup: 'wine', candles: true, cam: 'dolly',
      plate: g => { for (let i = 0; i < 6; i++) { const n = at(new T.Mesh(new T.TorusGeometry(.06 - i * .006, .012, 6, 14), F.pasta), (i % 2) * .02, .02 + i * .008, 0, g); n.rotation.x = Math.PI / 2; } at(sph(.05, F.sauce, 1, .4, 1), 0, .065, 0, g); for (const a of [0, 2.1, 4.2]) at(sph(.025, F.meat), Math.cos(a) * .07, .05, Math.sin(a) * .07, g); at(sph(.012, F.basil), .02, .09, .01, g); },
      centre: [
        g => { at(cyl(.2, .14, .09, M_.plate), 0, .045, 0, g); for (let i = 0; i < 8; i++) { const n = at(new T.Mesh(new T.TorusGeometry(.13 - i * .012, .016, 6, 16), F.pasta), 0, .08 + i * .01, 0, g); n.rotation.x = Math.PI / 2; } at(sph(.09, F.sauce, 1, .35, 1), 0, .14, 0, g); for (let i = 0; i < 5; i++) at(sph(.03, F.meat), Math.cos(i * 1.25) * .1, .13, Math.sin(i * 1.25) * .1, g); },
        g => { at(bx(.34, .03, .16, M_.wood), 0, .015, 0, g); for (let i = 0; i < 5; i++) { const b = at(bx(.06, .04, .12, F.bread), -.13 + i * .065, .05, 0, g); b.rotation.z = .2; } },
        g => { at(cyl(.13, .08, .08, M_.bowl), 0, .04, 0, g); for (let i = 0; i < 9; i++) at(sph(.03, i % 3 ? F.green : F.sauce), Math.cos(i) * .07, .08, Math.sin(i) * .07, g); },
        g => { at(cyl(.045, .045, .26, M_.bottleD), 0, .13, 0, g); at(cyl(.016, .04, .08, M_.bottleD), 0, .3, 0, g); at(cyl(.046, .046, .09, M_.gold), 0, .14, 0, g); },
        g => { at(cyl(.11, .11, .02, M_.plate), 0, .01, 0, g); for (const x of [-.045, .045]) { at(bx(.07, .025, .07, F.tira), x, .035, 0, g); at(bx(.07, .02, .07, F.cream), x, .057, 0, g); at(bx(.07, .006, .07, F.cocoa), x, .07, 0, g); } },
        g => { at(cyl(.11, .11, .02, M_.plate), 0, .01, 0, g); for (let i = 0; i < 4; i++) at(sph(.03, F.cheese, 1, .7, 1), Math.cos(i * 1.6) * .05, .035, Math.sin(i * 1.6) * .05, g); at(sph(.03, F.grape), 0, .04, 0, g); },
      ] },
    { name: 'Sushi and noodles', cloth: 0x1f2a3a, napkin: 0xd94c5c, cup: 'tea', candles: false, cam: 'orbit',
      plate: g => { for (let i = 0; i < 4; i++) { const x = -.06 + (i % 2) * .12, z = -.04 + Math.floor(i / 2) * .08; at(cyl(.03, .03, .04, F.nori, 12), x, .035, z, g); at(cyl(.024, .024, .042, F.rice, 12), x, .036, z, g); at(cyl(.014, .014, .044, i % 2 ? F.salmon : F.tuna, 8), x, .037, z, g); } at(sph(.02, F.green), .07, .03, .06, g); },
      centre: [
        g => { at(bx(.42, .03, .16, M_.wood), 0, .015, 0, g); for (let i = 0; i < 6; i++) { const x = -.17 + i * .068; at(bx(.05, .03, .09, F.rice), x, .045, 0, g); at(bx(.052, .014, .092, i % 3 === 0 ? F.salmon : i % 3 === 1 ? F.tuna : F.egg), x, .066, 0, g); } },
        g => { at(cyl(.12, .07, .09, M_.black), 0, .045, 0, g); at(cyl(.11, .11, .01, F.broth), 0, .085, 0, g); for (let i = 0; i < 6; i++) { const n = at(new T.Mesh(new T.TorusGeometry(.05 + (i % 3) * .015, .006, 4, 14), F.noodle), 0, .09, 0, g); n.rotation.x = Math.PI / 2; } at(sph(.025, F.egg, 1, .6, 1), .04, .095, .02, g); at(sph(.015, F.green), -.04, .095, -.02, g); },
        g => { at(sph(.08, M_.white, 1, .85, 1), 0, .07, 0, g); at(cyl(.012, .02, .09, M_.white), .09, .09, 0, g).rotation.z = -1; at(cyl(.02, .02, .02, M_.white), 0, .14, 0, g); },
        g => { at(cyl(.1, .1, .02, M_.plate), 0, .01, 0, g); [F.mochiP, F.mochiG, F.mochiW].forEach((m, i) => at(sph(.034, m, 1, .8, 1), Math.cos(i * 2.1) * .045, .04, Math.sin(i * 2.1) * .045, g)); },
        g => { at(cyl(.12, .1, .03, M_.plate), 0, .015, 0, g); for (let i = 0; i < 7; i++) at(sph(.03, [F.orange, F.grape, F.berry, F.green][i % 4]), Math.cos(i * .9) * .07, .045, Math.sin(i * .9) * .07, g); },
        g => { at(cyl(.08, .06, .06, M_.bowl), 0, .03, 0, g); at(sph(.06, F.green, 1, .4, 1), 0, .06, 0, g); },
      ] },
    { name: 'Holiday roast', cloth: 0x1e5a34, napkin: 0xd9b25a, cup: 'flute', candles: true, cam: 'crane',
      plate: g => { at(bx(.09, .025, .06, F.roast), -.03, .03, 0, g); for (let i = 0; i < 3; i++) at(sph(.022, F.potato), .05, .03, -.04 + i * .04, g); for (let i = 0; i < 4; i++) at(bx(.045, .014, .014, F.carrot), -.02 + i * .02, .025, .06, g); for (let i = 0; i < 6; i++) at(sph(.009, F.pea), -.06 + i * .012, .025, -.06, g); },
      centre: [
        g => { at(cyl(.22, .18, .03, M_.plate), 0, .015, 0, g); at(sph(.13, F.roast, 1.25, .75, 1), 0, .1, 0, g); for (const s of [-1, 1]) { at(sph(.045, F.roast, 1.4, .8, .8), s * .15, .08, .07, g); at(cyl(.008, .008, .05, M_.white), s * .2, .09, .09, g).rotation.z = s * 1.2; } for (let i = 0; i < 8; i++) at(sph(.028, i % 2 ? F.potato : F.carrot), Math.cos(i * .8) * .19, .04, Math.sin(i * .8) * .19, g); },
        g => { at(sph(.05, M_.white, 1.6, .6, .9), 0, .03, 0, g); at(cyl(.045, .045, .01, F.gravy), 0, .05, 0, g); },
        g => { at(cyl(.12, .09, .06, M_.bowl), 0, .03, 0, g); for (let i = 0; i < 6; i++) at(sph(.03, F.bread, 1, .8, 1), Math.cos(i) * .06, .07, Math.sin(i) * .06, g); },
        g => { at(cyl(.045, .045, .25, M_.bottleG), 0, .125, 0, g); at(cyl(.016, .04, .08, M_.bottleG), 0, .29, 0, g); at(cyl(.02, .02, .04, M_.gold), 0, .35, 0, g); },
        g => { at(cyl(.13, .13, .02, M_.plate), 0, .01, 0, g); at(new T.Mesh(new T.CylinderGeometry(.1, .1, .1, 24, 1, false, .6, Math.PI * 2 - .9), F.cake), 0, .07, 0, g); at(new T.Mesh(new T.CylinderGeometry(.102, .102, .015, 24, 1, false, .6, Math.PI * 2 - .9), F.cream), 0, .125, 0, g); for (let i = 0; i < 6; i++) at(sph(.012, F.berry), Math.cos(i + 1.4) * .07, .135, Math.sin(i + 1.4) * .07, g); },
        g => { for (let i = 0; i < 3; i++) { const x = -.08 + i * .08; at(cyl(.028, .022, .04, M_.gold), x, .02, 0, g); at(sph(.03, F.cream, 1, .8, 1), x, .055, 0, g); at(sph(.01, F.berry), x, .08, 0, g); } },
      ] },
  ];

  /* speech bubbles are drawn on top of the picture, big and kept inside the screen */
  let bubWrap = null;
  const bubHost = () => {
    if (!bubWrap) { bubWrap = document.createElement('div'); bubWrap.id = 'dinBubbles'; document.body.appendChild(bubWrap); }
    return bubWrap;
  };
  const WORDS = [['So good!', 'Mmm', 'Haha!', 'Love it', 'Tell me more', 'Really?'], ['Cheers!', 'To us!']];

  /* ---------- state ---------- */
  const DUR = 17.6;
  const D = { on: false, spec: null, t: 0, v: 0, dress: null, start: 0, said: false, cine: false,
    her: null, herPose: null, myPose: null, herChair: null, chairHome: null, tempChair: null, fov: 0, settings: [], bubbles: [] };
  const tmp = new V3(), tmp2 = new V3(), camPos = new V3(), camLook = new V3();
  const ease = k => k * k * (3 - 2 * k), seg = (t, a, b) => ease(clamp((t - a) / (b - a), 0, 1));
  const clampIn = p => (typeof HM !== 'undefined' ? { x: clamp(p.x, HM.x0 + .6, HM.x1 - .6), z: clamp(p.z, HM.z0 + .6, HM.z1 - .6) } : p);

  function endCine() {
    if (!D.cine) return;
    D.cine = false; window.__dinnerCine = false;
    if (D.fov) { camera.fov = D.fov; camera.updateProjectionMatrix(); }
  }
  function clearAll() {
    if (D.dress) scene.remove(D.dress);
    if (D.tempChair) scene.remove(D.tempChair);
    if (D.herChair && D.chairHome) D.herChair.position.copy(D.chairHome);
    for (const b of D.bubbles) b.el.remove();
    endCine();
    Object.assign(D, { on: false, spec: null, dress: null, tempChair: null, herChair: null, chairHome: null, settings: [], bubbles: [] });
  }
  function finish() {
    if (save.hunger !== 'off') save.food = 100;
    if (typeof hungerSaid !== 'undefined') hungerSaid = 0;
    D.t = Math.max(D.t, DUR); endCine();
    if (D.herChair && D.chairHome) D.herChair.position.copy(D.chairHome);
    for (const s of D.settings) { s.fork.position.copy(s.rest.fork); s.fork.rotation.x = 0; s.cup.position.copy(s.rest.cup); s.cup.rotation.x = 0; s.food.scale.setScalar(.2); }
    if (!D.said) { D.said = true; if (typeof persist === 'function') persist(); banner('Full', 'Meal bar 100%', '#8ff0a4', 2); }
  }

  /* lay the table: a runner, a place setting for each of you and the serving dishes in the middle */
  function layTable(tbl, diners) {
    const v = DINNERS[D.v], top = (tbl.y || 0) + .855, r = tbl.r || 0, c = Math.cos(r), s = Math.sin(r);
    const g = new T.Group(); g.position.set(tbl.x, top, tbl.z); g.rotation.y = r; scene.add(g); D.dress = g;
    const toLocal = p => { const dx = p.x - tbl.x, dz = p.z - tbl.z; return { x: dx * c - dz * s, z: dx * s + dz * c }; };
    at(bx(2.0, .006, .42, std(v.cloth, { roughness: .9 })), 0, .003, 0, g);
    const spots = [];
    for (const who of diners) {
      const L = toLocal(who.seat), d = Math.hypot(L.x, L.z) || 1, ux = L.x / d, uz = L.z / d;
      const px = clamp(ux * 2, -.78, .78), pz = clamp(uz * 2, -.36, .36);
      const st = new T.Group(); st.position.set(px, 0, pz); st.rotation.y = Math.atan2(ux, uz); g.add(st);
      at(cyl(.2, .17, .018, M_.plate, 24), 0, .012, 0, st); at(new T.Mesh(new T.TorusGeometry(.185, .006, 4, 28), M_.rim), 0, .02, 0, st).rotation.x = Math.PI / 2;
      const food = new T.Group(); at(food, 0, .012, 0, st); v.plate(food);
      const fork = new T.Group(); at(bx(.018, .006, .17, M_.silver), 0, .006, 0, fork); for (const x of [-.008, 0, .008]) at(bx(.003, .005, .04, M_.silver), x, .006, -.1, fork);
      at(fork, -.25, .004, 0, st);
      const knife = new T.Group(); at(bx(.016, .006, .12, M_.silver), 0, .006, .03, knife); at(bx(.022, .004, .09, M_.silver), .003, .006, -.07, knife);
      at(knife, .25, .004, 0, st);
      const napM = std(v.napkin, { roughness: .95 });
      at(bx(.13, .012, .13, napM), -.36, .008, .02, st).rotation.y = .35;
      at(new T.Mesh(new T.ConeGeometry(.05, .12, 3), napM), -.36, .07, .02, st).rotation.x = .1;
      const cup = new T.Group();
      if (v.cup === 'wine') { at(cyl(.045, .03, .002, M_.glass), 0, .001, 0, cup); at(cyl(.004, .004, .1, M_.glass), 0, .05, 0, cup); at(cyl(.045, .03, .08, M_.glass), 0, .14, 0, cup); at(cyl(.038, .028, .035, M_.wine), 0, .125, 0, cup); }
      else if (v.cup === 'flute') { at(cyl(.035, .035, .002, M_.glass), 0, .001, 0, cup); at(cyl(.004, .004, .08, M_.glass), 0, .04, 0, cup); at(cyl(.028, .016, .14, M_.glass), 0, .15, 0, cup); at(cyl(.024, .014, .1, M_.bubbly), 0, .14, 0, cup); }
      else { at(cyl(.04, .032, .07, M_.white), 0, .035, 0, cup); at(cyl(.034, .034, .005, M_.tea), 0, .068, 0, cup); }
      at(cup, .3, 0, -.16, st);
      D.settings.push({ who, st, food, fork, knife, cup, rest: { fork: fork.position.clone(), cup: cup.position.clone() } });
      spots.push({ x: px, z: pz });
    }
    /* serving dishes, drinks and desserts in the free places in the middle */
    const slots = [];
    for (const x of [-.72, -.45, -.18, .18, .45, .72]) for (const z of [-.32, 0, .32]) {
      if (Math.abs(x) < .3 && Math.abs(z) < .22) continue;
      if (spots.some(p => Math.hypot(p.x - x, p.z - z) < .48)) continue;
      slots.push({ x, z });
    }
    slots.sort((a, b) => Math.hypot(a.x, a.z * 1.6) - Math.hypot(b.x, b.z * 1.6));
    v.centre.forEach((make, i) => { const sl = slots[i]; if (!sl) return; const h = new T.Group(); h.position.set(sl.x, .006, sl.z); h.rotation.y = i * .7; g.add(h); make(h); });
    if (v.candles) for (const z of [-.16, .16]) { at(cyl(.03, .035, .03, M_.gold), 0, .02, z, g); at(cyl(.016, .016, .2, M_.wax), 0, .13, z, g); at(sph(.014, M_.flame, 1, 2, 1), 0, .25, z, g).userData.flame = 1; }
    g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
  }

  /* a chair for Lucia when there is none across from you */
  function tempChairAt(seat, tbl, base) {
    const g = new T.Group();
    try { FURN.chair[2](g); } catch (e) { at(bx(.6, .08, .6, M_.wood), 0, .54, 0, g); at(bx(.6, .7, .08, M_.wood), 0, .9, .26, g); }
    g.rotation.y = Math.atan2(-(tbl.x - seat.x), -(tbl.z - seat.z)); g.position.set(seat.x, base, seat.z); scene.add(g); return g;
  }

  function start(m) {
    clearAll();
    const spec = m.spec, tbl = spec.pairTable;
    D.on = true; D.spec = spec; D.t = 0; D.start = save.food; D.said = false;
    save.dinnerN = (save.dinnerN || 0) + 1; D.v = (save.dinnerN - 1) % 3;
    D.myPose = m.pose;
    const diners = [{ seat: m.pose.seat, me: true }];
    /* Lucia joins you: she is your partner, so she comes to dinner */
    if (typeof mate !== 'undefined' && !mate && !save.alone && typeof PARTNERS !== 'undefined' && PARTNERS.lucia && typeof spawnMate === 'function') { try { spawnMate(save.partner && PARTNERS[save.partner] ? save.partner : 'lucia'); } catch (e) {} }
    D.her = (typeof mate !== 'undefined' && mate && mate.mesh) ? mate : null;
    D.herPose = null;
    if (D.her) {
      D.herPose = stationPoses15(spec, true);
      Object.assign(her15, { mode: 'use', use: spec.p, spec, pose: D.herPose, called: true, t: 0, roll: 0, left: 1e9, route: [], phaseT: 0 });
      diners.push({ seat: D.herPose.seat, me: false });
      const q = spec.oppChair && placedG.find(o => o.p === spec.oppChair);
      if (q && q.g) { D.herChair = q.g; D.chairHome = q.g.position.clone(); }
      else { D.tempChair = tempChairAt(D.herPose.seat, tbl, D.herPose.baseY || tbl.y || 0); D.herChair = D.tempChair; D.chairHome = D.tempChair.position.clone(); }
      const ax = D.herPose.seat.x - tbl.x, az = D.herPose.seat.z - tbl.z, al = Math.hypot(ax, az) || 1;
      D.away = { x: ax / al, z: az / al };
      D.herStart = clampIn({ x: D.herPose.approach.x + D.away.x * 1.4 + D.away.z * .6, z: D.herPose.approach.z + D.away.z * 1.4 - D.away.x * .6 });
      D.behind = clampIn({ x: D.herPose.seat.x + D.away.x * .78, z: D.herPose.seat.z + D.away.z * .78 });
    }
    D.meStart = { x: m.start.x, z: m.start.z };
    layTable(tbl, diners);
    D.cine = true; window.__dinnerCine = true; D.fov = camera.fov;
  }

  /* ---------- people ---------- */
  function walkPose(mesh, x, y, z, yaw, phase, moving) {
    mesh.position.set(x, y, z); mesh.rotation.order = 'XYZ'; mesh.rotation.set(0, yaw, 0);
    const s = moving ? Math.sin(phase) * .6 : 0;
    mesh.legs[0].rotation.set(s, 0, 0); mesh.legs[1].rotation.set(-s, 0, 0);
    mesh.arms[0].rotation.set(-s * .7, 0, 0); mesh.arms[1].rotation.set(s * .7, 0, 0);
  }
  const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
  function path(pts, k) {
    const n = pts.length - 1, f = clamp(k, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), u = f - i;
    return { x: lerp(pts[i].x, pts[i + 1].x, u), z: lerp(pts[i].z, pts[i + 1].z, u) };
  }
  function choreo(t) {
    const me = P.mesh, her = D.her && D.her.mesh, tbl = D.spec.pairTable, baseMe = D.myPose.baseY || 0;
    if (!her) {
      /* dinner for one: you walk to your chair and sit */
      if (t < 1.6) { const p = path([D.meStart, D.myPose.approach], seg(t, 0, 1.4)); walkPose(me, p.x, baseMe, p.z, yawTo(D.meStart, D.myPose.approach), t * 9, t < 1.4); }
      else if (t < 2.5) applyStationPose15(me, D.myPose, false, t, seg(t, 1.6, 2.5), 0, false, null);
      return;
    }
    const hp = D.herPose, baseH = hp.baseY || 0, away = D.away;
    /* you pull her chair out (1.3 to 1.9 s) and push it back in as she sits (2.2 to 2.8 s) */
    const pull = seg(t, 1.3, 1.9) - seg(t, 2.2, 2.8);
    if (D.herChair && D.chairHome) D.herChair.position.set(D.chairHome.x + away.x * .42 * pull, D.chairHome.y, D.chairHome.z + away.z * .42 * pull);
    if (t < 2.8) {
      if (t < 1.3) { const p = path([D.meStart, D.behind], seg(t, 0, 1.3)); walkPose(me, p.x, baseMe, p.z, yawTo(D.meStart, D.behind), t * 9, true); }
      else {
        const k = .42 * pull; walkPose(me, D.behind.x + away.x * k, baseMe, D.behind.z + away.z * k, Math.atan2(-away.x, -away.z), 0, false);
        me.arms[0].rotation.x = me.arms[1].rotation.x = -1.2;
      }
    } else if (t < 3.8) {
      const p = path([D.behind, D.myPose.approach], seg(t, 2.8, 3.8)); walkPose(me, p.x, baseMe, p.z, yawTo(D.behind, D.myPose.approach), t * 9, true);
    } else if (t < 4.5) applyStationPose15(me, D.myPose, false, t, seg(t, 3.8, 4.5), 0, false, null);
    /* her: she walks in, waits by her chair, and sits as you push it in */
    if (t < 1.6) { const p = path([D.herStart, hp.approach], seg(t, 0, 1.5)); walkPose(her, p.x, baseH, p.z, t < 1.5 ? yawTo(D.herStart, hp.approach) : yawTo(hp.approach, tbl), t * 9, t < 1.5); }
    else if (t < 2.7) { const r = applyStationPose15(her, hp, true, t, seg(t, 1.6, 2.7), 0, false, null); D.her.x = r.x; D.her.z = r.z; }
  }

  /* what each of you does once seated: eat, chat, toast, drink, eat again */
  const PLAN = {
    me: [[4.5, 11.6, 'eat'], [11.6, 13.2, 'chat'], [13.2, 14.8, 'toast'], [14.8, DUR, 'eat']],
    her: [[4.5, 9.6, 'eat'], [9.6, 11.0, 'chat'], [11.0, 13.2, 'eat'], [13.2, 14.8, 'toast'], [14.8, 16.2, 'chat'], [16.2, DUR, 'eat']],
  };
  let lastClink = 0;
  const mouthOf = (mesh, out) => out.set(0, 1.72, .26).applyMatrix4(mesh.matrixWorld);
  function dirTo(s) {
    const o = D.settings.find(x => x !== s); if (!o) return new V3();
    return new V3(o.who.seat.x - s.who.seat.x, 0, o.who.seat.z - s.who.seat.z).normalize();
  }
  function say3d(mesh, word) {
    const el = document.createElement('div'); el.className = 'dinBub'; el.textContent = word; bubHost().appendChild(el);
    D.bubbles.push({ el, mesh, t: 0 });
  }
  const bp = new V3();
  function placeBubbles() {
    if (!D.bubbles.length) return;
    const W = innerWidth, H = innerHeight;
    D.bubbles.forEach((b, i) => {
      mouthOf(b.mesh, bp); bp.y += .42 + b.t * .06; bp.project(camera);
      let x = (bp.x * .5 + .5) * W, y = (-bp.y * .5 + .5) * H;
      if (bp.z > 1) { x = W - x; y = H * .25; }
      const w = b.el.offsetWidth || 120, h = b.el.offsetHeight || 44;
      x = clamp(x, w / 2 + 14, W - w / 2 - 14); y = clamp(y, h + 14 + i * 4, H - 24);
      b.el.style.transform = `translate(${Math.round(x - w / 2)}px, ${Math.round(y - h)}px)`;
      b.el.style.opacity = (clamp(2.6 - b.t, 0, 1) * clamp(b.t * 6, 0, 1)).toFixed(2);
    });
  }
  const tone = (f, d, v, when) => { try { Audio_.tone(f, d, v, 'sine', when); } catch (e) {} };
  function actions(t, dt) {
    const mid = new V3(0, .36, 0); D.dress.localToWorld(mid);
    for (const s of D.settings) {
      const mesh = s.who.me ? P.mesh : (D.her && D.her.mesh); if (!mesh) continue;
      const a = PLAN[s.who.me ? 'me' : 'her'].find(p => t >= p[0] && t < p[1]) || [0, 0, 'wait'];
      const ph = t - a[0], arm = mesh.arms[1], arm2 = mesh.arms[0];
      mesh.updateMatrixWorld(true);
      let forkK = 0, cupTo = null, cupK = 0;
      if (a[2] === 'eat' && t >= 4.6 && (s.who.me ? t >= 4.5 : t >= 2.8)) {
        const bite = Math.max(0, Math.sin(ph * 4.6 + (s.who.me ? 0 : 1.3)));
        arm.rotation.x = -.95 - bite * 1.25; arm.rotation.z = s.who.me ? .12 : -.12; forkK = bite;
        if (bite > .97 && performance.now() - lastClink > 380) { lastClink = performance.now(); tone(rand(2600, 3400), .05, .03); if (typeof SFX !== 'undefined' && SFX.munch && Math.random() < .5) SFX.munch(); }
      } else if (a[2] === 'chat') {
        arm2.rotation.x = -.75 + Math.sin(t * 4.2) * .28; arm2.rotation.z = Math.sin(t * 2.6) * .25; arm.rotation.x = -.6;
        if (s.talked !== a[0]) { s.talked = a[0]; say3d(mesh, WORDS[0][Math.floor(rand(0, WORDS[0].length)) % WORDS[0].length]); }
      } else if (a[2] === 'toast') {
        const up = seg(ph, 0, .6), drink = seg(ph, .9, 1.25) - seg(ph, 1.35, 1.6);
        arm2.rotation.x = -1.15 - up * .35 - drink * .4;
        if (ph < .9) { cupTo = tmp.copy(mid).addScaledVector(dirTo(s), s.who.me ? -.07 : .07); cupK = up; }
        else { cupTo = mouthOf(mesh, tmp); cupK = ph < 1.35 ? seg(ph, .9, 1.25) : drink; }
        if (ph >= .6 && !s.clinked) { s.clinked = 1; if (s.who.me) { tone(3136, .3, .06); tone(4186, .25, .04, Audio_.ctx ? Audio_.ctx.currentTime + .02 : undefined); say3d(mesh, WORDS[1][Math.floor(rand(0, 2)) % 2]); } }
      }
      /* fork to mouth */
      const fw = tmp2.copy(s.rest.fork); s.st.localToWorld(fw);
      fw.lerp(mouthOf(mesh, new V3()), forkK * .85); s.fork.position.copy(s.st.worldToLocal(fw)); s.fork.rotation.x = -forkK * .9;
      /* cup to the middle for the toast, then to the mouth */
      const cw = new V3().copy(s.rest.cup); s.st.localToWorld(cw);
      if (cupTo) cw.lerp(cupTo, cupK);
      s.cup.position.copy(s.st.worldToLocal(cw)); s.cup.rotation.x = cupTo && ph > .9 ? -.9 * cupK : 0;
      /* the food goes down bite by bite */
      s.food.scale.setScalar(Math.max(.2, 1 - clamp((t - 4.5) / (DUR - 4.5), 0, 1) * .8));
      if (t < 13.2) s.clinked = 0;
    }
    D.dress.traverse(o => { if (o.userData.flame) o.scale.set(1, 2 + Math.sin(t * 17 + o.position.z * 40) * .35, 1); });
    for (let i = D.bubbles.length - 1; i >= 0; i--) {
      const b = D.bubbles[i]; b.t += dt;
      if (b.t > 2.6) { b.el.remove(); D.bubbles.splice(i, 1); }
    }
  }

  /* ---------- the camera ---------- */
  function shot(t) {
    const tbl = D.spec.pairTable, top = (tbl.y || 0) + .855, v = DINNERS[D.v];
    const me = D.myPose.seat, her = D.herPose ? D.herPose.seat : { x: tbl.x * 2 - me.x, z: tbl.z * 2 - me.z };
    const dx = her.x - me.x, dz = her.z - me.z, dl = Math.hypot(dx, dz) || 1, ux = dx / dl, uz = dz / dl;
    let nx = -uz, nz = ux;
    /* the side of the table with more room in the house */
    const indoors = typeof inHouseAt === 'function' && inHouseAt(tbl);
    const room = (sx, sz) => { if (!indoors) return 4; let d = 0; for (let k = .5; k <= 4; k += .5) { const x = tbl.x + sx * k, z = tbl.z + sz * k; if (typeof HM !== 'undefined' && (x < HM.x0 + .4 || x > HM.x1 - .4 || z < HM.z0 + .4 || z > HM.z1 - .4)) break; d = k; } return d; };
    if (room(-nx, -nz) > room(nx, nz)) { nx = -nx; nz = -nz; }
    const side = Math.max(1.6, Math.min(3.4, room(nx, nz) + .2));
    if (t < 4.5) {
      /* the chair: three quarters on her chair, drifting toward the table */
      const h = D.herPose ? D.herPose.seat : me, a = t / 4.5, d = Math.min(2.5, side);
      camPos.set(h.x + nx * d - ux * (1.2 - a * .6), top + .75 - a * .1, h.z + nz * d - uz * (1.2 - a * .6));
      camLook.set(lerp(h.x, tbl.x, a * .6), top + .2, lerp(h.z, tbl.z, a * .6)); return 48;
    }
    if (t < 9.6) {
      const a = (t - 4.5) / 5.1, ak = ease(a);
      if (v.cam === 'dolly') {
        /* a slow slide past the side of the table, over the plates */
        const along = lerp(-.7, .7, ak), d = Math.min(side, 1.5);
        camPos.set(tbl.x + ux * along + nx * d, top + .95 - ak * .25, tbl.z + uz * along + nz * d);
        camLook.set(tbl.x + ux * along * .3, top + .2, tbl.z + uz * along * .3); return 46;
      }
      if (v.cam === 'orbit') {
        /* part way round the table, never behind either of you */
        const ang = Math.atan2(nz, nx) - .6 + ak * 1.2, rr = Math.min(side, 1.7);
        camPos.set(tbl.x + Math.cos(ang) * rr, top + .9, tbl.z + Math.sin(ang) * rr);
        camLook.set(tbl.x, top + .22, tbl.z); return 48;
      }
      /* crane: down from high above the table to the side */
      const drop = ease(a);
      camPos.set(tbl.x + nx * lerp(.5, Math.min(side, 1.6), drop), top + lerp(2.8, .85, drop), tbl.z + nz * lerp(.5, Math.min(side, 1.6), drop));
      camLook.set(tbl.x, top + lerp(0, .25, drop), tbl.z); return 50;
    }
    if (t >= 13.2 && t < 14.8) {
      /* the toast, up close */
      const a = (t - 13.2) / 1.6;
      camPos.set(tbl.x + nx * (1.25 + a * .15), top + .55, tbl.z + nz * (1.25 + a * .15));
      camLook.set(tbl.x, top + .45, tbl.z); return 42;
    }
    /* the side view: the two of you eating, chatting and drinking */
    const a = t < 13.2 ? (t - 9.6) / 3.6 : (t - 14.8) / (DUR - 14.8), back = t < 13.2 ? 0 : 1;
    const dist = Math.max(1.6, side - .3 * (1 - a) + (back ? .2 : 0)), slide = back ? -.35 + a * .5 : .35 - a * .5;
    camPos.set(tbl.x + nx * dist + ux * slide, top + .5 + (back ? .15 : 0), tbl.z + nz * dist + uz * slide);
    camLook.set(tbl.x, top + .3, tbl.z); return 50;
  }

  /* ---------- each frame ---------- */
  const step = FXM.guard('dinner scenes', dt => {
    const m = typeof me15 !== 'undefined' ? me15 : null;
    const dining = m && m.spec && m.spec.mode === 'dine' && m.spec.pairTable && m.phase !== 'exit' && state === 'play';
    if (!dining) { if (D.on) clearAll(); return; }
    if (!D.on || D.spec !== m.spec) start(m);
    D.t += dt;
    const t = D.t;
    if (save.hunger !== 'off') save.food = Math.max(save.food, D.start + (100 - D.start) * clamp(t / DUR, 0, 1));
    if (typeof hungerSaid !== 'undefined') hungerSaid = 0;
    if (D.cine && t < DUR) { choreo(t); actions(t, dt); }
    else if (D.cine || !D.said) finish();
  });
  const _tickHM = tick;
  tick = dt => { _tickHM(dt); step(Math.min(.05, Math.max(.001, dt || .016))); };
  const camStep = FXM.guard('dinner camera', () => shot(D.t));
  const _camHM = updateCamera;
  updateCamera = dt => {
    _camHM(dt);
    if (!D.on || !D.cine || D.t >= DUR) return;
    let fov = camStep();
    if (!fov) return;
    if (window.__homeCamFit) {
      const tbl = D.spec.pairTable, ign = [tbl, D.spec.p, D.spec.oppChair].filter(Boolean);
      const r = window.__homeCamFit(camLook.x, camLook.y, camLook.z, camPos.x, camPos.y, camPos.z, { key: 'dinner', fov, ignore: ign, bodies: [P.mesh, D.her && D.her.mesh].filter(Boolean) });
      if (r) { camPos.set(r.x, r.y, r.z); fov = r.fov; }
    }
    camera.position.copy(camPos); camera.lookAt(camLook);
    camera.updateMatrixWorld(); placeBubbles();
    if (Math.abs(camera.fov - fov) > .01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  };
  /* Esc or a tap on the picture skips to the end */
  addEventListener('keydown', e => { if (D.cine && (e.key === 'Escape' || e.code === 'Escape')) finish(); });
  const view = document.getElementById('view');
  if (view) view.addEventListener('pointerup', () => { if (D.cine && D.t > .6) finish(); });
  window.__homeMeal = {
    get on() { return D.on; }, get plates() { return D.settings.length; }, get t() { return D.t; }, get cine() { return D.cine; },
    get dinner() { return DINNERS[D.v].name; }, get her() { return !!D.her; }, get tempChair() { return !!D.tempChair; }, get bubbles() { return D.bubbles.map(b => [b.el.textContent, b.el.style.transform, b.el.style.opacity]); },
    get parts() { let n = 0; if (D.dress) D.dress.traverse(o => { if (o.isMesh) n++; }); return n; },
    get cam() { return [camera.position.x, camera.position.y, camera.position.z].map(v => +v.toFixed(2)); }, skip: finish, DUR,
  };
})();
