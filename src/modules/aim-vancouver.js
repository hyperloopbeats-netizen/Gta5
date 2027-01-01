/* ================= AIM Vancouver music branding =================
   The AIM Vancouver music logo (drawn in code: mountains over a sound wave, AIM in big letters,
   VANCOUVER and MUSIC under it) goes on:
     - the cargo sides of box trucks, tankers and tippers, and the cab doors of pickups, bin lorries
       and tow trucks, on both sides,
     - the music events: tall banners and two LED screens beside the concert stage on the square,
       and a banner and a screen on the front of the club.
   The screens play a moving version of the logo with equaliser bars, redrawn only when you are near. */
(() => {
  const drawLogo = (g, w, h, t = 0, screen = false) => {
    g.clearRect(0, 0, w, h);
    const r = h * .12;
    g.fillStyle = screen ? '#05070d' : '#0b0f1a';
    g.beginPath(); g.moveTo(r, 0); g.arcTo(w, 0, w, h, r); g.arcTo(w, h, 0, h, r); g.arcTo(0, h, 0, 0, r); g.arcTo(0, 0, w, 0, r); g.fill();
    const grad = g.createLinearGradient(0, 0, w, 0); grad.addColorStop(0, '#22d3ee'); grad.addColorStop(.5, '#a78bfa'); grad.addColorStop(1, '#f472b6');
    /* mountains */
    const ex = w * .06, ey = h * .5, ew = h * .78;
    g.fillStyle = grad; g.beginPath(); g.moveTo(ex, ey + ew * .18); g.lineTo(ex + ew * .32, ey - ew * .32); g.lineTo(ex + ew * .48, ey - ew * .1); g.lineTo(ex + ew * .64, ey - ew * .4); g.lineTo(ex + ew, ey + ew * .18); g.closePath(); g.fill();
    g.fillStyle = '#f8fafc'; g.beginPath(); g.moveTo(ex + ew * .32, ey - ew * .32); g.lineTo(ex + ew * .38, ey - ew * .22); g.lineTo(ex + ew * .26, ey - ew * .22); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(ex + ew * .64, ey - ew * .4); g.lineTo(ex + ew * .71, ey - ew * .28); g.lineTo(ex + ew * .57, ey - ew * .28); g.closePath(); g.fill();
    /* the sound wave under the mountains */
    g.strokeStyle = grad; g.lineWidth = Math.max(2, h * .04); g.beginPath();
    for (let i = 0; i <= 40; i++) { const x = ex + ew * i / 40, a = Math.sin(i * .9 + t * 6) * Math.sin(i / 40 * Math.PI) * h * .07; g[i ? 'lineTo' : 'moveTo'](x, ey + ew * .3 + a); }
    g.stroke();
    /* the words */
    const tx = ex + ew + w * .04;
    g.fillStyle = '#f8fafc'; g.textBaseline = 'alphabetic';
    g.font = `900 ${Math.round(h * .46)}px Barlow Condensed, Arial Black, sans-serif`; g.fillText('AIM', tx, h * .56);
    g.fillStyle = grad; g.font = `800 ${Math.round(h * .2)}px Barlow Condensed, Arial, sans-serif`; g.fillText('VANCOUVER', tx, h * .78);
    g.fillStyle = '#94a3b8'; g.font = `700 ${Math.round(h * .11)}px Barlow Condensed, Arial, sans-serif`; g.fillText('M U S I C', tx, h * .92);
    if (screen) {
      /* equaliser bars along the right edge */
      for (let i = 0; i < 8; i++) { const v = .25 + .75 * Math.abs(Math.sin(t * (3 + i * .7) + i)); g.fillStyle = i % 2 ? '#22d3ee' : '#f472b6'; g.fillRect(w * .86 + i * w * .016, h * .9 - v * h * .7, w * .011, v * h * .7); }
    }
  };
  const logoCanvas = document.createElement('canvas'); logoCanvas.width = 512; logoCanvas.height = 192;
  drawLogo(logoCanvas.getContext('2d'), 512, 192);
  const logoTex = new T.CanvasTexture(logoCanvas); logoTex.anisotropy = 4;
  const decalM = new T.MeshStandardMaterial({ map: logoTex, transparent: true, roughness: .5, metalness: .1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const planeG = new T.PlaneGeometry(1, 1);
  function decal(g, x, y, z, w, h, right) {
    const m = new T.Mesh(planeG, decalM); m.scale.set(w, h, 1); m.position.set(x, y, z); m.rotation.y = right ? Math.PI / 2 : -Math.PI / 2; g.add(m); return m;
  }

  /* ---------- trucks ---------- */
  const CARGO = { boxtruck: [1.29, 1.05, -1.05, 3.6, 1.35], tanker: [1.17, 1.1, -1, 3, 1.1], tipper: [1.31, .7, -1, 3.2, 1.0] };
  const DOOR = { truck: 1, towtruck: 1, garbage: 1 };
  const _makeCarAV = makeCar;
  makeCar = (type, x, z, yaw, color) => {
    const c = _makeCarAV(type, x, z, yaw, color);
    try {
      const d = c.def, top = .42 + d.h;
      if (CARGO[type]) { const [sx, y, zz, w, h] = CARGO[type]; for (const s of [-1, 1]) decal(c.mesh, s * sx, top + y, zz, w, h, s > 0); }
      else if (DOOR[type]) { const zz = d.cab ? d.cab[3] : 0; for (const s of [-1, 1]) decal(c.mesh, s * (d.w / 2 + .02), .45 + d.h * .55, zz, 1.5, .56, s > 0); }
    } catch (e) {}
    return c;
  };
  /* trucks already on the road when this loads get the logo too */
  for (const c of cars) {
    if (c.dead || c.avDone) continue; c.avDone = true;
    const d = c.def, top = .42 + d.h;
    if (CARGO[c.type]) { const [sx, y, zz, w, h] = CARGO[c.type]; for (const s of [-1, 1]) decal(c.mesh, s * sx, top + y, zz, w, h, s > 0); }
    else if (DOOR[c.type]) { for (const s of [-1, 1]) decal(c.mesh, s * (d.w / 2 + .02), .45 + d.h * .55, d.cab ? d.cab[3] : 0, 1.5, .56, s > 0); }
  }

  /* ---------- airliners: the logo along both sides of the body and on both sides of the tail ---------- */
  const planeDecal = g => {
    if (g.userData.aim) return; g.userData.aim = true;
    for (const s of [-1, 1]) {
      const m = new T.Mesh(planeG, decalM); m.scale.set(7.2, 2.7, 1); m.position.set(s * 2.04, 3.05, -3.5); m.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2; g.add(m);
      const fin = new T.Group(); fin.position.set(0, 7.6, -17.6); fin.rotation.x = -.35; g.add(fin);
      const t = new T.Mesh(planeG, decalM); t.scale.set(3.6, 1.35, 1); t.position.set(s * .23, .6, .2); t.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2; fin.add(t);
    }
  };
  window.__planeDecal = planeDecal;
  for (const g of (window.__airport && window.__airport.planes) || []) planeDecal(g);

  /* ---------- music events: banners and LED screens ---------- */
  const screens = [];
  function screen(x, y, z, yaw, w, h, poles) {
    const cv = document.createElement('canvas'); cv.width = 384; cv.height = 192;
    const tex = new T.CanvasTexture(cv), g = cv.getContext('2d'); drawLogo(g, 384, 192, 0, true); tex.needsUpdate = true;
    const grp = new T.Group(); grp.position.set(x, 0, z); grp.rotation.y = yaw; scene.add(grp);
    const frame = box(w + .3, h + .3, .3, mat(0x15171c, { metalness: .5, roughness: .4 }), 0, y, -.18, grp);
    frame.castShadow = true;
    const face = new T.Mesh(planeG, new T.MeshBasicMaterial({ map: tex, toneMapped: false })); face.scale.set(w, h, 1); face.position.set(0, y, 0); grp.add(face);
    if (poles) for (const sx of [-w / 2 + .2, w / 2 - .2]) { box(.22, y - h / 2, .22, mat(0x2a2d33, { metalness: .6 }), sx, (y - h / 2) / 2, -.18, grp); const p = new T.Vector3(sx, 0, -.18).applyAxisAngle(new T.Vector3(0, 1, 0), yaw); addCollider(x + p.x - .2, x + p.x + .2, z + p.z - .2, z + p.z + .2, 3); }
    screens.push({ x, z, g, tex, t: Math.random() * 5, next: 0 });
  }
  function banner_(x, z, yaw, h = 6) {
    const grp = new T.Group(); grp.position.set(x, 0, z); grp.rotation.y = yaw; scene.add(grp);
    box(.14, h, .14, mat(0x2a2d33, { metalness: .6 }), 0, h / 2, 0, grp);
    box(1.8, .08, .08, mat(0x2a2d33, { metalness: .6 }), .85, h - .1, 0, grp);
    const m = new T.Mesh(planeG, new T.MeshStandardMaterial({ map: logoTex, side: T.DoubleSide, roughness: .7 }));
    m.scale.set(1.7, .64, 1); m.rotation.z = Math.PI / 2; m.scale.set(1.7 * 1.9, .64 * 1.9, 1); m.position.set(.85, h - 1.75, 0); grp.add(m);
    addCollider(x - .15, x + .15, z - .15, z + .15, h);
  }
  const clear = (x, z, r = 1) => freeSpot(x, z, r) && !onRoad(x, z);
  /* the concert stage on the square: it faces west (-x), the crowd stands west of it */
  try {
    const SQ = window.__holiday && window.__holiday.square;
    if (SQ) {
      const stX = SQ.x + 14.2, stZ = SQ.z;
      for (const s of [-1, 1]) {
        if (clear(stX - 1, stZ + s * 8.6, 1.4)) screen(stX - 1, 4.6, stZ + s * 8.6, -Math.PI / 2, 4.8, 2.4, true);
        if (clear(stX - 4, stZ + s * 11.5, .5)) banner_(stX - 4, stZ + s * 11.5, -Math.PI / 2);
      }
    }
  } catch (e) {}
  /* the club's front: a banner above the doors and a screen beside them */
  try {
    const club = typeof units !== 'undefined' && units.find(u => u.kind === 'club');
    if (club) {
      const out = -club.s, fz = club.f + out * .25, yaw = out > 0 ? 0 : Math.PI;
      const m = new T.Mesh(planeG, new T.MeshStandardMaterial({ map: logoTex, roughness: .6 })); m.scale.set(6.4, 2.4, 1); m.position.set(club.cx, 6.2, fz); m.rotation.y = yaw; scene.add(m);
      const sx = club.cx + club.W / 2 - 4, sz = club.f + out * 2.6;
      if (clear(sx, sz, 1.4)) screen(sx, 3.4, sz, yaw, 3.6, 1.8, true);
    }
  } catch (e) {}

  const step = FXM.guard('aim screens', dt => {
    for (const s of screens) {
      s.t += dt;
      if (Math.abs(s.x - P.x) > 90 || Math.abs(s.z - P.z) > 90) continue;
      if ((s.next -= dt) > 0) continue;
      s.next = .1; drawLogo(s.g, 384, 192, s.t, true); s.tex.needsUpdate = true;
    }
  });
  const _tickAV = tick;
  tick = dt => { _tickAV(dt); step(dt); };
  window.__aimLogoTex = logoTex;
  window.__aimVancouver = { get screens() { return screens.length; }, trucks: () => cars.filter(c => c.mesh && c.mesh.children.some(o => o.material === decalM)).length };
})();
