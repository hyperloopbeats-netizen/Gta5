/* =====================================================================
   GUN VISUALS AND HANDLING
   - Every gun class leaves its own tracer colour, thickness, speed and
     a glowing head (pistol gold, SMG orange, shotgun red, rifle green,
     DMR cyan, sniper ice blue, .50 white, MG magenta, minigun violet).
     Police fire is blue, other shooters use their gun's colour.
   - Distinct muzzle blasts: side vents on rifles and MGs, a shock ring
     on shotguns, snipers and launchers, sparks and heat haze.
   - People who shoot back get a muzzle flash too.
   - Guns look better: polished metal, a coloured class stripe,
     glowing sights and a muzzle device.
   - Handling: a repeatable recoil pattern per class, a steady first
     shot after a short pause, and a calmer pattern while aiming.
   Numbers live in fx-math.js (FXM) and are tested there.
   ===================================================================== */
try {
  const lowFx = () => !high() || (save.vfxQ || 'auto') === 'low';

  /* ---------- 1. coloured, glowing tracers ---------- */
  const COP_TRACER = { color: 0x6ab8ff, width: .9, speed: 230, head: 7 };
  const NPC_DEFAULT = { color: 0xffc06a, width: .8, speed: 210, head: 6 };
  let shotStyle = null;
  tracerPool.im.material.color.setHex(0xffffff);
  const tc = new T.Color(0xffd58a);
  for (let i = 0; i < tracerPool.n; i++) tracerPool.im.setColorAt(i, tc);
  tracerPool.im.instanceColor.needsUpdate = true;
  tracerPool.im.material.needsUpdate = true;
  const glowPool = pool(new T.BoxGeometry(.16, .16, 1), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }), tracerPool.n);
  for (let i = 0; i < glowPool.n; i++) glowPool.im.setColorAt(i, tc);
  glowPool.im.instanceColor.needsUpdate = true;

  streak = FXM.guard('tracer', (a, b) => {
    const d = b.clone().sub(a), len = d.length(); if (len < .5) return;
    const st = shotStyle || NPC_DEFAULT, i = tracerPool.put(HIDE);
    streaks[i] = { a: a.clone(), d: d.divideScalar(len), len, at: 0, w: st.width * Math.max(.8, roundW), sp: st.speed, hl: st.head };
    tc.setHex(st.color);
    tracerPool.im.setColorAt(i, tc); tracerPool.im.instanceColor.needsUpdate = true;
    glowPool.im.setColorAt(i, tc); glowPool.im.instanceColor.needsUpdate = true;
  });
  const GV = new T.Vector3(), GS = new T.Vector3();
  updateStreaks = FXM.guard('tracers', dt => {
    streaks.forEach((s, i) => {
      if (!s) return;
      s.at += (s.sp || 200) * dt;
      const hl = s.hl || 7, head = Math.min(s.at, s.len), tail = Math.max(0, s.at - hl - 4 * s.w);
      if (tail >= s.len) { streaks[i] = null; tracerPool.set(i, HIDE); glowPool.set(i, HIDE); return; }
      Q.setFromUnitVectors(FWD, s.d);
      V.copy(s.a).addScaledVector(s.d, (head + tail) / 2);
      tracerPool.set(i, M4.compose(V, Q, S.set(s.w, s.w, Math.max(.1, head - tail))));
      /* the bright head of the round, a little wider and short */
      const gl = Math.min(head - tail, hl * .35);
      GV.copy(s.a).addScaledVector(s.d, head - gl / 2);
      glowPool.set(i, M4.compose(GV, Q, GS.set(s.w * 1.6, s.w * 1.6, Math.max(.1, gl))));
    });
  });

  /* ---------- 2. muzzle flashes for everyone else who shoots ---------- */
  const flareM = new T.SpriteMaterial({ map: Sprites.tex('flare', 7), color: 0xffd9a0, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
  const npcFlash = Array.from({ length: 14 }, () => { const s = new T.Sprite(flareM.clone()); s.visible = false; scene.add(s); return { s, t: 0 }; });
  let npcNext = 0;
  function npcMuzzle(x, y, z, color, size = 1) {
    if (Math.abs(x - P.x) > 90 || Math.abs(z - P.z) > 90) return;
    const f = npcFlash[npcNext]; npcNext = (npcNext + 1) % npcFlash.length;
    f.s.position.set(x, y, z); f.s.scale.setScalar(size * rand(.8, 1.2)); f.s.material.color.setHex(color); f.s.material.rotation = rand(6.3); f.s.visible = true; f.t = .06;
  }

  const _tracerGV = tracer;
  tracer = (a, b) => {
    const mine = !!shotStyle;
    if (!mine) shotStyle = COP_TRACER;
    _tracerGV(a, b);
    if (!mine) { npcMuzzle(a.x, a.y, a.z, COP_TRACER.color, .9); shotStyle = null; }
  };
  /* police rounds are blue, a gunner's MG magenta, a gunship's minigun violet */
  const _bulletGV = bullet;
  bullet = (o, d, range, dmg, from, visualFrom) => {
    if (shotStyle || !from || from === 'me' || !from.cop) return _bulletGV(o, d, range, dmg, from, visualFrom);
    shotStyle = from.gear === 'mg' ? FXM.tracerStyle(8) : from.gear === 'minigun' ? FXM.tracerStyle(16) : COP_TRACER;
    const h = _bulletGV(o, d, range, dmg, from, visualFrom);
    shotStyle = null;
    return h;
  };
  const _shootFromGV = shootFrom;
  shootFrom = (p, tx, ty, tz) => {
    const st = FXM.tracerStyle(p.weapon) || NPC_DEFAULT;
    shotStyle = p.cop ? COP_TRACER : st;
    _shootFromGV(p, tx, ty, tz);
    shotStyle = null;
    const m = FXM.muzzleStyle(p.weapon);
    npcMuzzle(p.x + Math.sin(p.yaw) * .95, 1.45, p.z + Math.cos(p.yaw) * .95, m ? m.outer : 0xffb040, m ? m.size * .8 : .8);
  };

  /* ---------- 3. the player's muzzle blast gets vents, a shock ring, sparks and haze ---------- */
  const ventG = new T.PlaneGeometry(.5, .16).translate(.25, 0, 0);
  const ventM = new T.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false });
  const vents = new T.Group(); vents.visible = false; scene.add(vents);
  const ventMeshes = Array.from({ length: 6 }, () => { const m = new T.Mesh(ventG, ventM); vents.add(m); return m; });
  const ringM = new T.MeshBasicMaterial({ color: 0xffe0b0, transparent: true, opacity: .7, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false });
  const ring = new T.Mesh(new T.RingGeometry(.2, .32, 24), ringM); ring.visible = false; scene.add(ring);
  const hazeM = new T.SpriteMaterial({ map: Sprites.tex('flare', 2), color: 0x8090a0, transparent: true, opacity: .0, depthWrite: false });
  const haze = new T.Sprite(hazeM); haze.visible = false; scene.add(haze);
  let ventT = 0, ventLife = .05, ringT = 0, hazeT = 0;
  const RD = new T.Vector3();
  window.__gunFX && window.__gunFX.onShot(FXM.guard('muzzle blast', (tip, dir, wIdx, scale) => {
    const st = FXM.muzzleStyle(wIdx); if (!st) return;
    if (st.vents && !lowFx()) {
      vents.position.copy(tip).addScaledVector(dir, -.08); vents.lookAt(RD.copy(tip).add(dir));
      ventM.color.setHex(st.outer);
      ventMeshes.forEach((m, k) => { m.visible = k < st.vents; m.rotation.set(0, Math.PI / 2, (k / st.vents) * Math.PI * 2 + rand(-.2, .2)); m.scale.setScalar(scale * rand(.8, 1.15)); });
      vents.visible = true; ventT = ventLife = st.life * 1.1;
    }
    if (st.ring) {
      ring.position.copy(tip).addScaledVector(dir, .12); ring.lookAt(RD.copy(ring.position).add(dir));
      ringM.color.setHex(st.core); ring.scale.setScalar(scale * .6); ring.visible = true; ringT = .16;
    }
    if (typeof sparks === 'function' && st.sparks && !P.car) sparks(tip.x, tip.y, tip.z, lowFx() ? st.sparks >> 1 : st.sparks, dir.x * 6, dir.z * 6, 5);
    if (!lowFx()) { haze.position.copy(tip).addScaledVector(dir, .3); haze.scale.setScalar(scale * .9); haze.visible = true; hazeT = .35; }
  }));

  /* ---------- 4. better looking guns ---------- */
  const polish = m => { if (typeof cubeRT !== 'undefined') { m.envMap = cubeRT.texture; m.envMapIntensity = 1.1; } m.needsUpdate = true; };
  Object.assign(gunM, { roughness: .28, metalness: .82 }); polish(gunM);
  Object.assign(gunOlive, { roughness: .5, metalness: .25 }); polish(gunOlive);
  Object.assign(steelM, { roughness: .18 }); polish(steelM);
  const stripeMats = new Map(), sightM = new T.MeshBasicMaterial({ color: 0xff2a3a, toneMapped: false });
  const stripeOf = c => stripeMats.get(c) || (stripeMats.set(c, new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .6, roughness: .4, metalness: .3 })), stripeMats.get(c));
  const stripeG = new T.BoxGeometry(.012, .018, .3), sightG = new T.BoxGeometry(.02, .02, .02), brakeG = new T.CylinderGeometry(.03, .03, .09, 8).rotateX(Math.PI / 2);
  const brakeM = mat(0x2a2c33, { roughness: .3, metalness: .9 }); polish(brakeM);
  const LEN = { pistol: .34, magnum: .4, smg: .5, shotgun: .78, rifle: .8, dmr: .9, sniper: 1.05, anti: 1.2, mg: .85, minigun: .9, launcher: .6 };
  const _armGV = arm;
  const trimGun = FXM.guard('gun trim', (mesh, w) => {
    if (!mesh.model) return;
    if (!mesh.trim) {
      const g = new T.Group();
      g.stripeL = new T.Mesh(stripeG, stripeOf(0xffffff)); g.stripeR = new T.Mesh(stripeG, stripeOf(0xffffff));
      g.sight = new T.Mesh(sightG, sightM); g.brake = new T.Mesh(brakeG, brakeM);
      g.add(g.stripeL, g.stripeR, g.sight, g.brake); mesh.model.add(g); mesh.trim = g;
    }
    const cls = FXM.weaponClass(w), t = FXM.tracerStyle(w), L = LEN[cls] || .4, g = mesh.trim;
    g.visible = w > 0 && w !== 10;
    if (!g.visible) return;
    const col = t ? t.color : 0xffffff;
    g.stripeL.material = g.stripeR.material = stripeOf(col);
    g.stripeL.position.set(-.05, .06, L * .2); g.stripeR.position.set(.05, .06, L * .2);
    g.stripeL.scale.z = g.stripeR.scale.z = L * 1.4;
    g.sight.position.set(0, .12, -L * .1);
    g.brake.position.set(0, .07, L * .72); g.brake.visible = cls !== 'launcher';
  });
  arm = (mesh, w) => { _armGV(mesh, w); trimGun(mesh, w); };

  /* ---------- 5. handling: recoil pattern and a steady first shot ---------- */
  let string = 0, sinceShot = 9;
  const _fireGunGV = fireGun;
  fireGun = () => {
    const i = P.weapon, w = WEAPONS[i];
    if (!w || !i) return _fireGunGV();
    const before = save.ammo[i], spread = w.spread, steady = sinceShot > .55;
    if (steady) w.spread = spread * .45;
    shotStyle = FXM.tracerStyle(i) || NPC_DEFAULT;
    _fireGunGV();
    shotStyle = null;
    w.spread = spread;
    if (save.ammo[i] >= before) return;
    string = sinceShot > .35 ? 0 : string + 1; sinceShot = 0;
    const k = FXM.recoilKick(FXM.weaponClass(i), string, aimAmt > .45);
    camPitch = clamp(camPitch - k.pitch, -.38, 1.15);
    camYaw += k.yaw;
  };

  /* ---------- 6. per-frame fades ---------- */
  function stepGunVisuals(dt) {
    sinceShot += dt;
    for (const f of npcFlash) if (f.t > 0 && (f.t -= dt) <= 0) f.s.visible = false;
    if (ventT > 0) { ventT -= dt; ventM.opacity = Math.max(0, ventT / ventLife) * .9; if (ventT <= 0) vents.visible = false; }
    if (ringT > 0) { ringT -= dt; const u = 1 - ringT / .16; ring.scale.setScalar(.4 + u * 2.6); ringM.opacity = (1 - u) * .7; if (ringT <= 0) ring.visible = false; }
    if (hazeT > 0) { hazeT -= dt; haze.position.y += dt * .6; hazeM.opacity = Math.max(0, hazeT / .35) * .22; if (hazeT <= 0) haze.visible = false; }
  }
  const _tickGV = tick, stepGV = FXM.guard('gun visuals', stepGunVisuals);
  tick = raw => { _tickGV(raw); stepGV(Math.min(.05, Math.max(.001, raw || .016))); };

  window.__gunVisuals = { get string() { return string; }, npcMuzzle };
} catch (e) { console.error('gun-visuals: this feature failed to start and is off', e); }
