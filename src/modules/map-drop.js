/* =================================================================
   MAP TELEPORT, 3-FT DROP & 5 STUMBLE ANIMATIONS
   Tapping any location on the map (#bigmap) or location list moves
   the player there immediately, drops them from 3 ft (~0.92 m),
   and plays one of 5 distinct 2-second stumble recovery motions.
   ================================================================= */
(() => {
  const DROP_HEIGHT = 0.92; // 3 feet
  const STUMBLE_DUR = 2.0;  // 2 seconds
  const GRAVITY = 19.5;
  const STUMBLE_NAMES = [
    'Forward trip',
    'Ankle roll',
    'Heel slip',
    'Knee buckle',
    'Spin stagger',
  ];

  let nextStyle = 0;
  let dropState = null;

  const dustTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    rg.addColorStop(0, 'rgba(235,224,200,0.72)');
    rg.addColorStop(0.55, 'rgba(200,190,170,0.32)');
    rg.addColorStop(1, 'rgba(200,190,170,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    return t;
  })();

  const dustPool = Array.from({ length: 10 }, () => {
    const s = new T.Sprite(new T.SpriteMaterial({
      map: dustTex, transparent: true, opacity: 0, depthWrite: false,
    }));
    s.visible = false;
    s.userData.noHl = true;
    scene.add(s);
    return { s, vx: 0, vy: 0, vz: 0, life: 0, max: 0.6 };
  });

  const burstDust = (x, y, z) => {
    for (let i = 0; i < dustPool.length; i++) {
      const p = dustPool[i];
      const a = (i / dustPool.length) * Math.PI * 2 + Math.random() * 0.45;
      const spd = 1.4 + Math.random() * 2.2;
      p.s.position.set(x + Math.cos(a) * 0.18, y + 0.12, z + Math.sin(a) * 0.18);
      p.vx = Math.cos(a) * spd;
      p.vy = 0.7 + Math.random() * 1.1;
      p.vz = Math.sin(a) * spd;
      p.life = 0;
      p.max = 0.45 + Math.random() * 0.35;
      p.s.scale.setScalar(0.32 + Math.random() * 0.25);
      p.s.visible = true;
    }
  };

  const stepDust = dt => {
    for (const p of dustPool) {
      if (!p.s.visible) continue;
      p.life += dt;
      if (p.life >= p.max) { p.s.visible = false; continue; }
      const k = p.life / p.max;
      p.s.position.x += p.vx * dt;
      p.s.position.y += p.vy * dt;
      p.s.position.z += p.vz * dt;
      p.vx *= 0.92;
      p.vz *= 0.92;
      p.vy = Math.max(-0.2, p.vy - dt * 1.8);
      p.s.scale.setScalar(0.45 + k * 0.95);
      p.s.material.opacity = (1 - k) * 0.58;
    }
  };

  const closeAllMapUI = () => {
    if (typeof mapOpen !== 'undefined' && mapOpen) {
      mapOpen = false;
      const bm = $('bigmap');
      if (bm) bm.style.display = 'none';
      const app = $('app');
      if (app) app.classList.remove('mapopen');
    }
    const pm = $('pause');
    if (pm && state === 'paused' && typeof resume === 'function') resume();
    if (typeof closePhone === 'function') {
      const ph = $('ph');
      if (ph && !ph.hidden) closePhone();
    }
    if (state !== 'play') state = 'play';
  };

  const findSafeGroundY = (x, z) => {
    let base = 0;
    if (typeof inHouseAt === 'function' && inHouseAt({ x, z })) {
      base = 0;
      if (typeof floorNo !== 'undefined') floorNo = 0;
    } else if (typeof floorAt === 'function') {
      const gy = floorAt({ x, z, y: 0 });
      if (Number.isFinite(gy) && gy >= 0 && gy < 40) base = gy;
    }
    return base;
  };

  const startMapDrop = (tx, tz, yaw, label, sub) => {
    closeAllMapUI();
    if (typeof me15 !== 'undefined' && me15 && typeof release15 === 'function') release15(true);
    if (typeof luciaAct !== 'undefined' && luciaAct && typeof endLuciaAct === 'function') endLuciaAct();
    if (P.car) {
      try { P.car.driver = null; } catch {}
      P.car = null;
    }
    if (P.ride) P.ride = null;
    if (P.slide) P.slide = null;

    const gx = clamp(tx, -XW + 4, XW - 4);
    const gz = (typeof inSouth === 'function' && inSouth(tx, tz)) || (typeof inAirport === 'function' && inAirport(tx, tz)) ? tz : clamp(tz, -HALF + 4, HALF - 4);   /* the islands are beyond the old edge */
    P.x = gx;
    P.z = gz;
    collide(P, 1.0);
    const groundY = findSafeGroundY(P.x, P.z);
    P.y = groundY + DROP_HEIGHT;
    P.vy = 0;
    if (Number.isFinite(yaw)) {
      P.yaw = yaw;
      camYaw = yaw;
    }
    camPitch = 0.16;
    lookIdle = 0;
    if (typeof scrollMap === 'function') scrollMap();

    // Bring Lucia nearby if she's following so she doesn't stay stranded across the map
    if (typeof mate !== 'undefined' && mate && !mate.ride && mate.order === 'follow') {
      const ang = P.yaw + Math.PI * 0.65;
      mate.x = P.x + Math.sin(ang) * 2.2;
      mate.z = P.z + Math.cos(ang) * 2.2;
      mate.y = findSafeGroundY(mate.x, mate.z);
      mate.yaw = P.yaw;
      collide(mate, 0.5);
      if (mate.mesh) {
        mate.mesh.position.set(mate.x, mate.y, mate.z);
        mate.mesh.rotation.set(0, mate.yaw, 0);
        mate.mesh.visible = true;
      }
    }

    const style = nextStyle % 5;
    nextStyle = (nextStyle + 1) % 5;
    dropState = {
      phase: 'fall',
      y: groundY + DROP_HEIGHT,
      vy: 0,
      groundY,
      baseX: P.x,
      baseZ: P.z,
      baseYaw: P.yaw,
      style,
      t: 0,
      wobble: 0,
    };

    if (P.mesh) {
      P.mesh.visible = true;
      P.mesh.frustumCulled = false;
      P.mesh.position.set(P.x, dropState.y, P.z);
    }

    if (label) {
      banner(label, sub || STUMBLE_NAMES[style], '#3fe0c5', 2.4);
    } else {
      banner('Dropped in', STUMBLE_NAMES[style], '#3fe0c5', 2.0);
    }
    try { Audio_.tone(520, 0.14, 0.12, 'triangle'); } catch {}
  };

  /* Override travel() so any location button / phone / pause map list teleports & drops cleanly */
  const _origTravel = typeof travel === 'function' ? travel : null;
  if (_origTravel) {
    travel = id => {
      const t = TRAVEL.find(q => q.id === id);
      if (!t) return _origTravel(id);
      startMapDrop(t.x, t.z, t.yaw, t.name, t.sub);
    };
  }

  /* Capture-phase pointerdown on #bigmap: tap ANY venue pin OR any point on the map to move there immediately */
  const bm = $('bigmap');
  if (bm) {
    bm.addEventListener('pointerdown', e => {
      e.preventDefault();
      e.stopImmediatePropagation();
      const r = bm.getBoundingClientRect();
      const view = XW * 2 + 40;
      const wx = ((e.clientX - r.left) / r.width - 0.5) * view;
      const wz = ((e.clientY - r.top) / r.height - 0.5) * view;

      // Snap cleanly to a TRAVEL venue/landmark if tapping near its icon
      let bestT = null, bestD = 72;
      for (const t of TRAVEL) {
        const v = (typeof venues !== 'undefined') ? venues.find(q => q.name === t.name) : null;
        const px = v ? v.x : (t.id === 'garage' ? PLACES.garage.x : t.x);
        const pz = v ? v.z : (t.id === 'garage' ? PLACES.garage.z : t.z);
        const d = Math.hypot(wx - px, wz - pz);
        if (d < bestD) { bestD = d; bestT = t; }
      }
      if (bestT) {
        startMapDrop(bestT.x, bestT.z, bestT.yaw, bestT.name, bestT.sub);
      } else {
        startMapDrop(wx, wz, P.yaw, 'Fast travel', '3 ft drop');
      }
    }, true);
  }

  /* Update drop physics & apply the 5 distinct 2-second stumble recovery animations */
  const applyStumblePose = (m, s) => {
    const t = s.t;
    const p = clamp(t / STUMBLE_DUR, 0, 1);
    const env = Math.sin(clamp(p / 0.12, 0, 1) * Math.PI * 0.5) * (1 - Math.pow(clamp((p - 0.65) / 0.35, 0, 1), 1.4));
    const [al, ar] = m.arms || [];
    const [ll, lr] = m.legs || [];
    if (!al || !ar || !ll || !lr) return;

    m.rotation.order = 'XYZ';
    const fwdX = Math.sin(s.baseYaw), fwdZ = Math.cos(s.baseYaw);
    const rgtX = Math.cos(s.baseYaw), rgtZ = -Math.sin(s.baseYaw);
    let ox = 0, oz = 0, oy = 0, rx = 0, rz = 0, ry = s.baseYaw;

    if (s.style === 0) {
      // 0: Forward trip & frantic windmill arms catch
      const lurch = Math.sin(p * Math.PI);
      const steps = Math.sin(t * 14);
      ox = fwdX * lurch * 0.62;
      oz = fwdZ * lurch * 0.62;
      oy = Math.abs(Math.sin(t * 11)) * 0.08 * env - 0.12 * env;
      rx = (0.48 + Math.sin(t * 9) * 0.16) * env;
      rz = Math.sin(t * 7.5) * 0.12 * env;
      al.rotation.set(-1.2 * env - t * 9.5 * env * 0.35, 0, -0.55 * env);
      ar.rotation.set(-1.2 * env + t * 9.5 * env * 0.35, 0, 0.55 * env);
      ll.rotation.set(steps * 0.68 * env, 0, 0);
      lr.rotation.set(-steps * 0.68 * env, 0, 0);
    } else if (s.style === 1) {
      // 1: Sideways ankle roll & over-correct hop
      const side = Math.sin(t * 5.6);
      const hop = Math.abs(Math.sin(t * 8.2));
      ox = rgtX * Math.sin(p * Math.PI * 1.35) * 0.55;
      oz = rgtZ * Math.sin(p * Math.PI * 1.35) * 0.55;
      oy = hop * 0.16 * env - 0.06 * env;
      rz = side * 0.42 * env;
      rx = 0.16 * env;
      al.rotation.set(-0.35 * env, 0, (-1.35 + side * 0.4) * env);
      ar.rotation.set(-0.35 * env, 0, (1.35 + side * 0.4) * env);
      ll.rotation.set(0.28 * env, 0, side * 0.48 * env);
      lr.rotation.set(-0.45 * env, 0, -side * 0.35 * env);
    } else if (s.style === 2) {
      // 2: Backward heel slip & quick stutter-step recovery
      const back = Math.sin(p * Math.PI);
      const flap = Math.sin(t * 15);
      ox = -fwdX * back * 0.52;
      oz = -fwdZ * back * 0.52;
      oy = -0.10 * env + Math.abs(Math.sin(t * 10)) * 0.07 * env;
      rx = (-0.42 + Math.sin(t * 8) * 0.14) * env;
      rz = Math.sin(t * 6.5) * 0.15 * env;
      al.rotation.set((-1.85 + flap * 0.38) * env, 0, -0.3 * env);
      ar.rotation.set((-1.85 - flap * 0.38) * env, 0, 0.3 * env);
      ll.rotation.set((-0.55 + Math.sin(t * 13) * 0.55) * env, 0, 0);
      lr.rotation.set((0.45 - Math.sin(t * 13) * 0.55) * env, 0, 0);
    } else if (s.style === 3) {
      // 3: Heavy knee-buckle crouch, slap knee & push back up
      const crouch = Math.pow(Math.sin(p * Math.PI), 0.72);
      const wobble = Math.sin(t * 10.5) * env;
      ox = fwdX * crouch * 0.22;
      oz = fwdZ * crouch * 0.22;
      oy = -0.36 * crouch;
      rx = 0.56 * crouch;
      rz = wobble * 0.16;
      al.rotation.set(-1.15 * crouch, 0.2 * crouch, -0.75 * crouch);
      ar.rotation.set(-1.25 * crouch, -0.2 * crouch, 0.55 * crouch);
      ll.rotation.set(-0.92 * crouch, 0, -0.12 * crouch);
      lr.rotation.set(-0.78 * crouch, 0, 0.12 * crouch);
    } else {
      // 4: Spin-stagger dizzy balance recovery
      const spin = Math.sin(p * Math.PI * 0.9) * 1.45;
      const sway = Math.sin(t * 7.8);
      ox = (rgtX * Math.sin(t * 4.4) + fwdX * Math.cos(t * 3.1)) * 0.36 * env;
      oz = (rgtZ * Math.sin(t * 4.4) + fwdZ * Math.cos(t * 3.1)) * 0.36 * env;
      oy = Math.abs(Math.sin(t * 9.5)) * 0.09 * env - 0.05 * env;
      ry = s.baseYaw + spin * env;
      rx = Math.cos(t * 6.4) * 0.22 * env;
      rz = sway * 0.34 * env;
      al.rotation.set((-0.8 + sway * 0.5) * env, 0, -1.1 * env);
      ar.rotation.set((-0.8 - sway * 0.5) * env, 0, 1.1 * env);
      ll.rotation.set(Math.sin(t * 11) * 0.45 * env, 0, sway * 0.22 * env);
      lr.rotation.set(-Math.sin(t * 11) * 0.45 * env, 0, -sway * 0.22 * env);
    }

    P.x = s.baseX + ox;
    P.z = s.baseZ + oz;
    P.y = s.groundY;
    P.yaw = ry;
    m.visible = true;
    m.frustumCulled = false;
    m.position.set(P.x, s.groundY + oy, P.z);
    m.rotation.set(rx, ry, rz);
  };

  const _origTickMD = tick;
  tick = raw => {
    const dt = Math.min(0.05, Math.max(0.001, raw || 0.016));
    _origTickMD(raw);
    stepDust(dt);
    if (!dropState) return;
    if (state !== 'play' || P.car || P.ride) { dropState = null; return; }

    const s = dropState;
    const m = P.mesh;
    if (!m) { dropState = null; return; }
    m.visible = true;
    m.frustumCulled = false;

    if (s.phase === 'fall') {
      s.vy -= GRAVITY * dt;
      s.y += s.vy * dt;
      P.y = Math.max(s.groundY, s.y);
      P.x = s.baseX;
      P.z = s.baseZ;
      m.position.set(P.x, P.y, P.z);
      m.rotation.order = 'XYZ';
      m.rotation.set(0.18, s.baseYaw, Math.sin(performance.now() * 0.018) * 0.1);
      if (m.arms) {
        m.arms[0].rotation.set(-1.3, 0, -0.75);
        m.arms[1].rotation.set(-1.3, 0, 0.75);
      }
      if (m.legs) {
        m.legs[0].rotation.set(-0.35, 0, 0);
        m.legs[1].rotation.set(0.28, 0, 0);
      }
      if (s.y <= s.groundY) {
        s.y = s.groundY;
        P.y = s.groundY;
        P.vy = 0;
        s.phase = 'stumble';
        s.t = 0;
        s.wobble = 1.0;
        burstDust(P.x, s.groundY, P.z);
        try {
          Audio_.noise(0.14, 0.24, 240);
          Audio_.tone(110, 0.18, 0.18, 'triangle');
        } catch {}
        if (navigator.vibrate) try { navigator.vibrate(35); } catch {}
      }
    } else if (s.phase === 'stumble') {
      s.t += dt;
      s.wobble = Math.max(0, 1 - s.t / 1.2);
      if (typeof shake !== 'undefined') shake = Math.max(shake, s.wobble * 0.22);
      applyStumblePose(m, s);
      if (s.t >= STUMBLE_DUR) {
        P.x = s.baseX;
        P.z = s.baseZ;
        P.y = s.groundY;
        P.yaw = s.baseYaw;
        m.rotation.set(0, P.yaw, 0);
        m.position.set(P.x, P.y, P.z);
        if (m.arms) { m.arms[0].rotation.set(0, 0, 0); m.arms[1].rotation.set(0, 0, 0); }
        if (m.legs) { m.legs[0].rotation.set(0, 0, 0); m.legs[1].rotation.set(0, 0, 0); }
        dropState = null;
      }
    }
  };

  window.__mapDrop = {
    trigger: (x, z, yaw, label) => startMapDrop(x, z, yaw, label),
    get active() { return !!dropState; },
    get style() { return dropState ? dropState.style : -1; },
    names: STUMBLE_NAMES,
  };
})();
