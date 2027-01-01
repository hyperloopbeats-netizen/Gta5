/* =================================================================
   LUCIA SOLID TOUCH / BUMP & 3D RAGDOLL PHYSICS
   - Solid player-to-Lucia collision so you can walk into, touch, and
     bump her with pushback, lean reaction, and friendly voice cues.
   - Full 3D ragdoll tumble, spin, bounce, slide & recovery when hit
     by cars, bullets, explosions, punches, or heavy sprint bumps.
   - Lucia always recovers cleanly onto her feet and stays visible.
   ================================================================= */
(() => {
  const MIN_SEP = 0.72;
  const BUMP_LINES = [
    'Hey, watch it!',
    'Easy there, handsome!',
    'Whoa — bumped me!',
    'Trying to knock me over?',
    'Careful, I got fragile heels!',
  ];
  const HIT_LINES = [
    'Ow! That hurt!',
    'Whoa! Okay, I’m up!',
    'Did you see that?!',
    'Ouch — watch where you’re going!',
  ];

  let bumpCooldown = 0;
  let bumpReactT = 0;
  let bumpDirX = 0, bumpDirZ = 0;
  let rag = null;
  let lastMateX = 0, lastMateZ = 0;
  let hitGrace = 0;

  const dustTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    rg.addColorStop(0, 'rgba(230,220,200,0.68)');
    rg.addColorStop(1, 'rgba(230,220,200,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    return t;
  })();

  const puffs = Array.from({ length: 6 }, () => {
    const s = new T.Sprite(new T.SpriteMaterial({
      map: dustTex, transparent: true, opacity: 0, depthWrite: false,
    }));
    s.visible = false;
    s.userData.noHl = true;
    scene.add(s);
    return { s, vx: 0, vy: 0, vz: 0, life: 0, max: 0.5 };
  });

  const puffAt = (x, y, z) => {
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      const a = (i / puffs.length) * Math.PI * 2 + Math.random() * 0.5;
      p.s.position.set(x, y + 0.2, z);
      p.vx = Math.cos(a) * (1.2 + Math.random() * 1.4);
      p.vy = 0.7 + Math.random() * 0.9;
      p.vz = Math.sin(a) * (1.2 + Math.random() * 1.4);
      p.life = 0;
      p.max = 0.4 + Math.random() * 0.25;
      p.s.visible = true;
    }
  };

  const stepPuffs = dt => {
    for (const p of puffs) {
      if (!p.s.visible) continue;
      p.life += dt;
      if (p.life >= p.max) { p.s.visible = false; continue; }
      const k = p.life / p.max;
      p.s.position.x += p.vx * dt;
      p.s.position.y += p.vy * dt;
      p.s.position.z += p.vz * dt;
      p.s.scale.setScalar(0.35 + k * 0.75);
      p.s.material.opacity = (1 - k) * 0.5;
    }
  };

  const launchLuciaRagdoll = (vx, vy, vz, spinMag = 8.5, sayLine = true) => {
    if (!mate || !mate.mesh || mate.ride) return;
    if (hitGrace > 0 && rag) return;
    if (typeof luciaAct !== 'undefined' && luciaAct && typeof endLuciaAct === 'function') endLuciaAct();
    if (typeof her15 !== 'undefined' && her15 && her15.mode !== 'free' && typeof beginLuciaExit15 === 'function') {
      beginLuciaExit15(0);
    }
    const baseY = (typeof inHouseAt === 'function' && inHouseAt(mate) && (mate.y || 0) > 2.5) ? 4 : 0;
    rag = {
      phase: 'fly',
      x: mate.x,
      y: Math.max(baseY, mate.y || 0) + 0.22,
      z: mate.z,
      baseY,
      vx: clamp(vx, -18, 18),
      vy: clamp(vy, 2.2, 10.5),
      vz: clamp(vz, -18, 18),
      rx: 0,
      ry: mate.yaw || 0,
      rz: 0,
      wrx: (Math.random() < 0.5 ? 1 : -1) * (spinMag * 0.85),
      wry: (Math.random() - 0.5) * spinMag * 0.7,
      wrz: (Math.random() < 0.5 ? 1 : -1) * (spinMag * 0.65),
      t: 0,
      bounces: 0,
      flail: Math.random() * 6,
      getupT: 0,
    };
    hitGrace = 0.55;
    mate.mesh.visible = true;
    mate.mesh.frustumCulled = false;
    puffAt(mate.x, rag.y, mate.z);
    try {
      Audio_.noise(0.12, 0.22, 420);
      Audio_.tone(160, 0.14, 0.12, 'triangle');
    } catch {}
    if (sayLine && typeof say === 'function') {
      say('Lucia', pick(HIT_LINES));
    }
  };

  /* Hook bullet() so shooting Lucia sends her tumbling in a realistic 3D ragdoll */
  if (typeof bullet === 'function') {
    const _origBulletLR = bullet;
    /* bullet(o, d, range, dmg, from, visualFrom) takes vectors; an earlier version read it as nine numbers, so Lucia never reacted */
    bullet = (o, d, range, dmg, fromP, visualFrom) => {
      if (mate && mate.mesh && !mate.ride && !rag && o && d && Math.hypot(mate.x - o.x, mate.z - o.z) < range) {
        const px = mate.x - o.x, pz = mate.z - o.z;
        const proj = px * d.x + pz * d.z;
        if (proj > 0 && proj < range) {
          const cx = o.x + d.x * proj, cz = o.z + d.z * proj;
          const cy = o.y + d.y * proj;
          if (Math.hypot(mate.x - cx, mate.z - cz) < 0.58 && cy >= (mate.y || 0) && cy <= (mate.y || 0) + 1.85) {
            const h = _origBulletLR(o, d, Math.max(0.5, proj - 0.6), dmg, fromP, visualFrom);
            if (h && h.kind !== 'none' && h.t < proj - 0.7) return h;        /* something in front of her took the round */
            launchLuciaRagdoll(d.x * 8.5, 4.2, d.z * 8.5, 9.0, true);
            return h;
          }
        }
      }
      return _origBulletLR(o, d, range, dmg, fromP, visualFrom);
    };
  }

  /* Blasts and explosions launch Lucia in a 3D ragdoll */
  if (typeof blast === 'function') {
    /* an earlier version hooked damageAt(car, amount, wx, wz), which dents cars, as if it were a blast at (x, z),
       so it never fired; blast(x, y, z, radius, power) is the real explosion */
    const _blastLR = blast;
    blast = (x, y, z, r, power) => {
      _blastLR(x, y, z, r, power);
      if (mate && mate.mesh && !mate.ride && !rag) {
        const dx = mate.x - x, dz = mate.z - z;
        const dd = Math.hypot(dx, dz);
        if (dd < r + 1.5) {
          const k = clamp(1 - dd / (r + 1.5), 0.25, 1);
          const nx = dd > 0.05 ? dx / dd : Math.sin(mate.yaw || 0);
          const nz = dd > 0.05 ? dz / dd : Math.cos(mate.yaw || 0);
          launchLuciaRagdoll(nx * (9 + k * 9), 5.2 + k * 4.5, nz * (9 + k * 9), 11, true);
          mate.hp = Math.max(35, mate.hp || 100);
        }
      }
    };
  }

  /* Hook attack() so melee punches near Lucia bump/ragdoll her cleanly */
  if (typeof attack === 'function') {
    const _origAttackLR = attack;
    attack = () => {
      const res = _origAttackLR();
      try {
        const unarmed = (P.weapon || 0) === 0;           /* the weapon in hand; save.gun was never set */
        if (unarmed && mate && mate.mesh && !mate.ride && !P.car) {
          const dx = mate.x - P.x, dz = mate.z - P.z;
          const d = Math.hypot(dx, dz);
          if (d < 2.2) {
            const nx = d > 0.05 ? dx / d : Math.sin(P.yaw);
            const nz = d > 0.05 ? dz / d : Math.cos(P.yaw);
            launchLuciaRagdoll(nx * 6.8, 3.6, nz * 6.8, 8.2, true);
          }
        }
      } catch {}
      return res;
    };
  }

  /* Check moving vehicles hitting Lucia */
  const checkCarHits = () => {
    if (!mate || !mate.mesh || mate.ride || rag || hitGrace > 0 || !Array.isArray(cars)) return;
    for (const c of cars) {
      if (!c || c.dead) continue;
      const spd = Math.abs(typeof speedOf === 'function' ? speedOf(c) : (c.v || 0));
      if (spd < 3.2) continue;
      const dx = mate.x - c.x, dz = mate.z - c.z;
      const d = Math.hypot(dx, dz);
      if (d < 2.35 && Math.abs((mate.y || 0) - (c.y || 0)) < 1.8) {
        const nx = d > 0.05 ? dx / d : Math.sin(c.yaw || 0);
        const nz = d > 0.05 ? dz / d : Math.cos(c.yaw || 0);
        const launch = clamp(spd * 0.72, 6.0, 15.5);
        launchLuciaRagdoll(nx * launch + Math.sin(c.yaw || 0) * launch * 0.35, 3.8 + Math.min(5, spd * 0.25), nz * launch + Math.cos(c.yaw || 0) * launch * 0.35, 10.5, true);
        return;
      }
    }
  };

  /* Step Lucia 3D ragdoll physics */
  const stepRagdoll = dt => {
    if (!rag || !mate || !mate.mesh) { rag = null; return; }
    const m = mate.mesh;
    m.visible = true;
    m.frustumCulled = false;
    const [al, ar] = m.arms || [];
    const [ll, lr] = m.legs || [];

    if (rag.phase === 'fly') {
      rag.t += dt;
      rag.vy -= 18.5 * dt;
      rag.x += rag.vx * dt;
      rag.y += rag.vy * dt;
      rag.z += rag.vz * dt;
      rag.rx += rag.wrx * dt;
      rag.ry += rag.wry * dt;
      rag.rz += rag.wrz * dt;
      rag.flail += dt * 15;

      // Wall bounce using collide
      const probe = { x: rag.x, z: rag.z };
      collide(probe, 0.45);
      if (Math.hypot(probe.x - rag.x, probe.z - rag.z) > 0.04) {
        rag.x = probe.x; rag.z = probe.z;
        rag.vx *= -0.45; rag.vz *= -0.45;
      }

      if (al && ar && ll && lr) {
        al.rotation.set(-1.3 + Math.sin(rag.flail) * 1.1, 0, -0.7 + Math.cos(rag.flail * 0.8) * 0.5);
        ar.rotation.set(-1.3 - Math.sin(rag.flail) * 1.1, 0, 0.7 - Math.cos(rag.flail * 0.8) * 0.5);
        ll.rotation.set(Math.sin(rag.flail * 1.1) * 0.85, 0, -0.2);
        lr.rotation.set(-Math.sin(rag.flail * 1.1) * 0.85, 0, 0.2);
      }

      const floorY = rag.baseY + 0.24;
      if (rag.y <= floorY) {
        rag.y = floorY;
        if (Math.abs(rag.vy) > 2.6 && rag.bounces < 2) {
          rag.vy = -rag.vy * 0.36;
          rag.vx *= 0.62;
          rag.vz *= 0.62;
          rag.wrx *= 0.55;
          rag.wrz *= 0.55;
          rag.bounces++;
          puffAt(rag.x, rag.baseY, rag.z);
          try { Audio_.noise(0.09, 0.16, 260); } catch {}
        } else {
          rag.vy = 0;
          rag.vx *= 0.8;
          rag.vz *= 0.8;
          if (Math.hypot(rag.vx, rag.vz) < 0.9 || rag.t > 2.4) {
            rag.phase = 'rest';
            rag.t = 0;
            rag.rx = -Math.PI / 2;
            rag.rz = (Math.random() - 0.5) * 0.35;
          }
        }
      }
      mate.x = rag.x; mate.y = rag.y; mate.z = rag.z;
      m.position.set(rag.x, rag.y, rag.z);
      m.rotation.order = 'XYZ';
      m.rotation.set(rag.rx, rag.ry, rag.rz);
    } else if (rag.phase === 'rest') {
      rag.t += dt;
      rag.vx *= 0.85; rag.vz *= 0.85;
      rag.x += rag.vx * dt; rag.z += rag.vz * dt;
      mate.x = rag.x; mate.y = rag.baseY; mate.z = rag.z;
      m.position.set(rag.x, rag.baseY + 0.22, rag.z);
      m.rotation.order = 'XYZ';
      m.rotation.set(-Math.PI / 2, rag.ry, rag.rz);
      if (al && ar && ll && lr) {
        al.rotation.set(-0.2, 0, -0.55);
        ar.rotation.set(-0.15, 0, 0.62);
        ll.rotation.set(0.1, 0, -0.14);
        lr.rotation.set(-0.08, 0, 0.18);
      }
      if (rag.t > 1.05) {
        rag.phase = 'getup';
        rag.getupT = 0;
      }
    } else if (rag.phase === 'getup') {
      rag.getupT += dt;
      const k = clamp(rag.getupT / 0.65, 0, 1);
      const ease = k * k * (3 - 2 * k);
      mate.x = rag.x; mate.y = rag.baseY; mate.z = rag.z;
      m.position.set(rag.x, rag.baseY + (1 - ease) * 0.22, rag.z);
      m.rotation.order = 'XYZ';
      m.rotation.set(lerp(-Math.PI / 2, 0, ease), rag.ry, lerp(rag.rz, 0, ease));
      if (al && ar && ll && lr) {
        const push = Math.sin(k * Math.PI);
        al.rotation.set(-0.85 * push, 0, -0.25 * push);
        ar.rotation.set(-0.85 * push, 0, 0.25 * push);
        ll.rotation.set(-0.4 * push, 0, 0);
        lr.rotation.set(-0.4 * push, 0, 0);
      }
      if (k >= 1) {
        m.rotation.set(0, rag.ry, 0);
        m.position.set(rag.x, rag.baseY, rag.z);
        if (al && ar && ll && lr) {
          al.rotation.set(0, 0, 0); ar.rotation.set(0, 0, 0);
          ll.rotation.set(0, 0, 0); lr.rotation.set(0, 0, 0);
        }
        mate.yaw = rag.ry;
        mate.hp = Math.max(60, mate.hp || 100);
        mate.down = 0;
        rag = null;
      }
    }
  };

  /* Solid player-to-Lucia touch & bump physics */
  const enforceTouchBump = dt => {
    if (!mate || !mate.mesh || mate.ride || P.car || P.ride || rag) return;
    if (typeof luciaAct !== 'undefined' && luciaAct) return;
    if (typeof me15 !== 'undefined' && me15) return;
    if (Math.abs((P.y || 0) - (mate.y || 0)) > 1.5) return;

    const dx = mate.x - P.x, dz = mate.z - P.z;
    const d = Math.hypot(dx, dz);
    if (d < MIN_SEP && d > 0.001) {
      const nx = dx / d, nz = dz / d;
      const overlap = MIN_SEP - d;
      // Compute player approach speed
      const pMoving = typeof stick !== 'undefined' ? Math.hypot(stick.x, stick.y) : 0;
      const hardBump = pMoving > 0.85 && (typeof keys !== 'undefined' && (keys.ShiftLeft || keys.ShiftRight));
      // Push both apart solidly so you genuinely touch/bump her instead of clipping through!
      mate.x += nx * overlap * 0.72;
      mate.z += nz * overlap * 0.72;
      P.x -= nx * overlap * 0.28;
      P.z -= nz * overlap * 0.28;
      collide(mate, 0.35);
      collide(P, 0.35);
      mate.mesh.position.set(mate.x, mate.y || 0, mate.z);

      bumpDirX = nx; bumpDirZ = nz;
      bumpReactT = Math.max(bumpReactT, 0.38);

      if (bumpCooldown <= 0) {
        bumpCooldown = hardBump ? 1.4 : 1.8;
        if (hardBump) {
          launchLuciaRagdoll(nx * 5.2, 3.0, nz * 5.2, 7.0, true);
        } else {
          try { Audio_.noise(0.05, 0.12, 320); } catch {}
          if (typeof say === 'function' && Math.random() < 0.7) {
            say('Lucia', pick(BUMP_LINES));
          }
        }
      }
    }

    if (bumpReactT > 0) {
      bumpReactT = Math.max(0, bumpReactT - dt);
      const k = Math.sin((bumpReactT / 0.38) * Math.PI);
      const m = mate.mesh;
      m.rotation.order = 'XYZ';
      m.rotation.x += (bumpDirZ * 0.24) * k;
      m.rotation.z -= (bumpDirX * 0.24) * k;
      if (m.arms) {
        m.arms[0].rotation.z -= 0.4 * k;
        m.arms[1].rotation.z += 0.4 * k;
      }
    }
  };

  /* Keep Lucia's mesh visible & prevent default mate.down flat collapse while ragdoll owns her */
  const _origTickLR = tick;
  tick = raw => {
    const dt = Math.min(0.05, Math.max(0.001, raw || 0.016));
    if (bumpCooldown > 0) bumpCooldown -= dt;
    if (hitGrace > 0) hitGrace -= dt;
    _origTickLR(raw);
    stepPuffs(dt);
    if (state !== 'play' && state !== 'down') return;
    if (!mate || !mate.mesh) return;

    if (!mate.mesh.userData.cineHide && !mate.ride) {
      mate.mesh.visible = true;
    }
    mate.mesh.frustumCulled = false;

    if (rag) {
      stepRagdoll(dt);
    } else if (!mate.ride && !window.__entryCineActive) {
      checkCarHits();
      enforceTouchBump(dt);
    }
    lastMateX = mate.x;
    lastMateZ = mate.z;
  };

  window.__luciaRagdoll = {
    ragdoll: (vx = 5, vy = 4.5, vz = 5) => launchLuciaRagdoll(vx, vy, vz, 9.5, true),
    get active() { return !!rag; },
    get lastPos() { return { x: lastMateX, z: lastMateZ }; },
  };
})();
