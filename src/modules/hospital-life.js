/* =====================================================================
   CALDER GENERAL: A LIVING WARD AND A BEDSIDE TEAM WHEN YOU WAKE UP
   - Staff move through the ward: a nurse pushing a patient in a
     wheelchair, an orderly wheeling a gurney, a doctor on rounds with a
     clipboard and a nurse with a tray. They walk the aisles between the
     beds with real walking steps.
   - When you wake up after going down, a doctor stands at the foot of
     the bed writing on a clipboard and a nurse checks the drip and the
     heart monitor beside you, then they step back as you get up.
   ===================================================================== */
try {
  if (typeof WX === 'undefined') throw new Error('no hospital in this build');
  const BX = WX + 12, BZ = -22, root = new T.Group(); scene.add(root);
  const steel = mat(0xc4ccd4, { metalness: .6, roughness: .3 }), dark = mat(0x23262e), sheet = mat(0xf4f8fa);
  const screenM = new T.MeshBasicMaterial({ map: canvasTex(128, 64, g => { g.fillStyle = '#04130c'; g.fillRect(0, 0, 128, 64); g.strokeStyle = '#3fe08a'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x < 128; x++) { const k = x % 40; g.lineTo(x, 36 - (k === 20 ? 22 : k === 22 ? -10 : 0)); } g.stroke(); }), toneMapped: false });
  /* the drip stand and heart monitor beside the recovery bed */
  box(.06, 1.9, .06, steel, BX - 1.2, .95, BZ + .6, root); box(.5, .04, .04, steel, BX - 1.2, 1.9, BZ + .6, root); box(.18, .26, .08, mat(0xdbeeff, { transparent: true, opacity: .7 }), BX - 1.38, 1.72, BZ + .6, root);
  box(.6, 1, .5, dark, BX + 1.25, .5, BZ + .9, root); const scr = new T.Mesh(new T.PlaneGeometry(.5, .28), screenM); scr.position.set(BX + 1.25, 1.2, BZ + .64); scr.rotation.y = Math.PI; root.add(scr);
  const clip = () => box(.24, .32, .03, mat(0x8a5f3c), 0, -.55, .2);
  const staff = (shirt, pants) => { const m = person(shirt, pants, shirt); if (m.parent) m.parent.remove(m); root.add(m); return m; };
  /* bedside team */
  const doc = staff(0xf4f8fa, 0x2f6f9a), nurse = staff(0x6fc3d9, 0x6fc3d9);
  if (doc.arms) doc.arms[0].add(clip());
  const bedside = { doc, nurse, said: false };
  /* ward walkers */
  const loop = [[WX - 40, -30], [WX + 40, -30], [WX + 40, 18], [WX - 40, 18]];
  const walkers = [];
  const mk = (shirt, pants, extra, off) => { const m = staff(shirt, pants); const w = { m, x: loop[0][0], z: loop[0][1], i: 0, t: rand(6), extra: null }; if (extra) { w.extra = extra(); root.add(w.extra); } for (let k = 0; k < off; k++) w.i = (w.i + 1) % loop.length; w.x = loop[w.i][0]; w.z = loop[w.i][1]; walkers.push(w); return w; };
  const wheelchair = () => { const g = new T.Group(); box(.6, .08, .6, dark, 0, .5, 0, g); box(.6, .6, .08, dark, 0, .85, -.3, g); for (const s of [-.34, .34]) { const w = new T.Mesh(new T.TorusGeometry(.28, .04, 6, 14), steel); w.position.set(s, .3, 0); w.rotation.y = Math.PI / 2; g.add(w); } const pt = person(0xa7c6e8, 0xa7c6e8, 0x5a3d26); if (pt.parent) pt.parent.remove(pt); pt.position.set(0, .15, 0); if (pt.legs) pt.legs.forEach(l => { l.rotation.x = -1.4; }); g.add(pt); return g; };
  const gurney = () => { const g = new T.Group(); box(.75, .1, 2, steel, 0, .85, 0, g); box(.7, .16, 1.9, sheet, 0, .98, 0, g); for (const [x, z] of [[-.3, -.8], [.3, -.8], [-.3, .8], [.3, .8]]) box(.05, .8, .05, steel, x, .42, z, g); return g; };
  const tray = () => box(.45, .04, .3, steel, 0, 0, 0);
  mk(0x6fc3d9, 0x6fc3d9, wheelchair, 0); mk(0xe8eef2, 0x4a5a6a, gurney, 1); const rounds = mk(0xf4f8fa, 0x2f6f9a, null, 2); if (rounds.m.arms) rounds.m.arms[0].add(clip()); mk(0x6fc3d9, 0x6fc3d9, tray, 3);
  function stepWard(dt) {
    const nearH = Math.abs(P.x - WX) < 130 && Math.abs(P.z + 6) < 110;
    root.visible = nearH; if (!nearH) return;
    const tt = performance.now() / 1000;
    for (const w of walkers) {
      const [tx, tz] = loop[(w.i + 1) % loop.length], dx = tx - w.x, dz = tz - w.z, d = Math.hypot(dx, dz), sp = w.extra ? 1.1 : 1.4;
      if (d < .2) w.i = (w.i + 1) % loop.length; else { w.x += dx / d * Math.min(d, sp * dt); w.z += dz / d * Math.min(d, sp * dt); }
      const yaw = Math.atan2(dx, dz); w.t += dt * sp * 2.6;
      w.m.position.set(w.x, 0, w.z); w.m.rotation.y = yaw;
      if (w.m.legs) { w.m.legs[0].rotation.x = Math.sin(w.t) * .55; w.m.legs[1].rotation.x = -Math.sin(w.t) * .55; }
      if (w.extra) { w.extra.position.set(w.x + Math.sin(yaw) * 1.1, w.extra === null ? 0 : (w.extra.geometry ? 1.15 : 0), w.z + Math.cos(yaw) * 1.1); w.extra.rotation.y = yaw; if (w.m.arms) { w.m.arms[0].rotation.x = w.m.arms[1].rotation.x = -1.2; } }
      else if (w.m.arms) { w.m.arms[1].rotation.x = Math.sin(w.t) * .4; w.m.arms[0].rotation.x = -.9 + Math.sin(tt * 3) * .05; }
    }
    /* bedside team */
    const waking = window.__ghostMode === 'wakeup';
    const dT = waking ? [BX + .2, BZ - 2.1, 0] : [WX - 30, -40, Math.PI / 2], nT = waking ? [BX - 1.5, BZ + .2, Math.PI / 2] : [WX - 28, -40, -Math.PI / 2];
    for (const [m, [x, z, yaw]] of [[doc, dT], [nurse, nT]]) {
      const dx = x - m.position.x, dz = z - m.position.z, d = Math.hypot(dx, dz);
      if (d > 12) m.position.set(x, 0, z); else if (d > .1) { m.position.x += dx * Math.min(1, dt * 2); m.position.z += dz * Math.min(1, dt * 2); }
      m.rotation.y = d > .5 ? Math.atan2(dx, dz) : yaw;
    }
    if (doc.arms) { doc.arms[0].rotation.x = -1.1; doc.arms[1].rotation.x = waking ? -1.2 + Math.sin(tt * 7) * .12 : -.2; }
    if (nurse.arms) { nurse.arms[1].rotation.x = waking ? -2.4 + Math.sin(tt * 1.5) * .2 : -.2; }
    if (waking && !bedside.said) { bedside.said = true; say('Dr. Okafor', pick(["Welcome back. You gave us a scare.", "Easy now. You're stable, take it slow.", "You're lucky the paramedics were quick."])); }
    if (!waking) bedside.said = false;
  }
  const stepG = FXM.guard('hospital life', stepWard);
  const _tickHL = tick;
  tick = dt => { _tickHL(dt); stepG(Math.min(dt, .05)); };
  window.__hospitalLife = { walkers, bedside };
} catch (e) { console.error('hospital-life: this feature failed to start and is off', e); }
