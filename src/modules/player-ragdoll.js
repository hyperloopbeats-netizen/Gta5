/* ================================================================================
   PLAYER RAGDOLL & BODY VISIBILITY GUARD:
   Whenever the player is knocked down on foot by bullets, cars, explosions,
   bike ejections, punches, or other moving objects, they physically ragdoll-fall
   (bounce, slide, roll, flail), rest briefly, and smoothly push themselves back
   up on their feet before resuming control.

   Includes finite-math guards, poseRunner isolation, frustum-cull protection,
   and a per-frame body visibility watchdog so the player's body is always
   visible, attached, upright after recovery, and active.
   ================================================================================ */
{
  let PRAG = null;
  let ragGrace = 0;
  let ragLastHit = { x: 0, z: 0, has: false, t: -9 };
  let ragLastShot = { x: 0, z: 1, t: -9 };
  let ragLastBlast = { x: 0, z: 0, t: -9 };
  let ragThrow = null;
  let carHitDepth = 0;
  let lastCarHitT = -9;
  const lastSafeP = { x: 0, y: 0, z: 0, yaw: 0, ok: false };

  const prNow = () => performance.now() / 1000;
  const prSmooth = x => {
    const t = clamp(x, 0, 1);
    return t * t * (3 - 2 * t);
  };
  const prFinite = n => typeof n === 'number' && Number.isFinite(n);
  const prFiniteVec = v => v && prFinite(v.x) && prFinite(v.y) && prFinite(v.z);
  const prFiniteQuat = q => q && prFinite(q.x) && prFinite(q.y) && prFinite(q.z) && prFinite(q.w);

  const prY = new T.Vector3(0, 1, 0);
  const prQA = new T.Quaternion();
  const prQB = new T.Quaternion();
  const prStandQ = new T.Quaternion();
  const prVA = new T.Vector3();

  function safeUnitXZ(dx, dz, fallbackYaw = 0) {
    if (prFinite(dx) && prFinite(dz)) {
      const l = Math.hypot(dx, dz);
      if (l > 1e-4 && Number.isFinite(l)) return { x: dx / l, z: dz / l };
    }
    const y = prFinite(fallbackYaw) ? fallbackYaw : 0;
    return { x: -Math.sin(y), z: -Math.cos(y) };
  }

  function safeFloorAt(p) {
    try {
      const f = floorAt(p);
      return prFinite(f) ? f : 0;
    } catch {
      return 0;
    }
  }

  function clearScopeHide() {
    if (typeof aimHeld !== 'undefined') aimHeld = false;
    if (typeof aimAmt !== 'undefined' && aimAmt > 0.45) aimAmt = 0;
  }

  function snapshotSafePlayer() {
    if (!P || !prFinite(P.x) || !prFinite(P.z)) return;
    const y = prFinite(P.y) ? Math.max(safeFloorAt(P) - 0.1, P.y) : 0;
    lastSafeP.x = P.x;
    lastSafeP.y = prFinite(y) ? y : 0;
    lastSafeP.z = P.z;
    lastSafeP.yaw = prFinite(P.yaw) ? P.yaw : 0;
    lastSafeP.ok = true;
  }

  function restoreSafeCoords() {
    if (!prFinite(P.x) || !prFinite(P.z)) {
      if (lastSafeP.ok) {
        P.x = lastSafeP.x;
        P.z = lastSafeP.z;
      } else {
        P.x = (typeof PLACES !== 'undefined' && PLACES.garage ? PLACES.garage.x + 3 : 0);
        P.z = (typeof PLACES !== 'undefined' && PLACES.garage ? PLACES.garage.z : 0);
      }
    }
    const fl = safeFloorAt(P);
    if (!prFinite(P.y) || P.y < fl - 1.5 || P.y > 260) {
      P.y = lastSafeP.ok ? Math.max(fl, Math.min(lastSafeP.y, 120)) : fl;
    }
    if (!prFinite(P.yaw)) P.yaw = lastSafeP.ok ? lastSafeP.yaw : 0;
    if (!prFinite(P.vy)) P.vy = 0;
  }

  function enforcePlayerMeshes(root, allowScopeHide = false) {
    if (!root) return;
    if (root.parent !== scene && typeof scene !== 'undefined' && scene) {
      scene.add(root);
    }
    root.matrixAutoUpdate = true;
    if (!prFiniteVec(root.scale) || Math.abs(root.scale.x) < 0.2 || Math.abs(root.scale.y) < 0.2 || Math.abs(root.scale.z) < 0.2) {
      root.scale.set(1, 1, 1);
    }
    const isGhost = !!(window.__ghostActive || window.__ghostMode === 'ghost' || window.__ghostMode === 'transition');
    const scopedHide = allowScopeHide && !isGhost && !PRAG && typeof WEAPONS !== 'undefined' && WEAPONS[P.weapon] && WEAPONS[P.weapon].scope && typeof aimAmt !== 'undefined' && aimAmt > 0.6;
    root.visible = !scopedHide;
    root.frustumCulled = false;

    const gun = root.gun, model = root.model;
    /* the held gun is the weapon model: shown only with a gun out (never with fists), and the old
       placeholder box stays hidden so there is never a second gun in the hand */
    const gunOut = !isGhost && !P.car && (P.weapon > 0 || (window.__soaking && save.owned && save.owned.some((o, i) => o && i > 0))) && window.__ghostMode !== 'wakeup';
    if (model) model.visible = gunOut;
    root.traverse(o => {
      if (!o.isMesh) return;
      o.frustumCulled = false;
      if (o === gun) { o.visible = false; return; }
      if (model && (o === model || o.parent === model || (o.parent && o.parent.parent === model))) { if (o === model) o.visible = gunOut; return; }
      if (!isGhost) {
        o.visible = true;
        if (o.material && !Array.isArray(o.material)) {
          if (o.material.opacity === 0) o.material.opacity = 1;
          if (o.renderOrder === 10) o.renderOrder = 0;
        }
      }
    });
  }

  function resetPlayerPose() {
    const m = P.mesh;
    restoreSafeCoords();
    if (!m) return;
    m.rotation.order = 'XYZ';
    m.rotation.set(0, P.yaw || 0, 0);
    m.quaternion.setFromEuler(m.rotation);
    if (m.arms) {
      for (const a of m.arms) {
        if (a) a.rotation.set(0, 0, 0);
      }
    }
    if (m.legs) {
      for (const l of m.legs) {
        if (l) l.rotation.set(0, 0, 0);
      }
    }
    m.position.set(P.x, P.y, P.z);
    m.scale.set(1, 1, 1);
    m.matrixAutoUpdate = true;
    enforcePlayerMeshes(m, false);
    if (typeof m.updateMatrixWorld === 'function') m.updateMatrixWorld(true);
    snapshotSafePlayer();
  }

  function ensurePlayerMeshVisible(enforceStanding = false) {
    const m = P.mesh;
    if (!m || P.car) return;
    const corrupted = !prFinite(P.x) || !prFinite(P.y) || !prFinite(P.z) || !prFinite(P.yaw)
      || !prFiniteVec(m.position) || !prFiniteQuat(m.quaternion) || !prFiniteVec(m.scale)
      || Math.abs(m.scale.x) < 0.2 || Math.abs(m.scale.y) < 0.2 || Math.abs(m.scale.z) < 0.2
      || m.parent !== scene;

    if (corrupted || enforceStanding) {
      if (corrupted) PRAG = null;
      resetPlayerPose();
      return;
    }

    const inSpecialMode = !!(PRAG || window.__ghostActive || window.__ghostMode === 'wakeup' || (typeof me15 !== 'undefined' && !!me15) || (typeof swim !== 'undefined' && swim.on) || (typeof move !== 'undefined' && move.roll > 0) || P.slide || P.ride);
    if (!inSpecialMode && (Math.abs(m.rotation.x) > 0.65 || Math.abs(m.rotation.z) > 0.65 || m.position.y < safeFloorAt(P) - 0.35)) {
      resetPlayerPose();
      return;
    }

    enforcePlayerMeshes(m, !PRAG && window.__ghostMode !== 'wakeup' && !(typeof me15 !== 'undefined' && !!me15));
  }

  /* Track directional hits from hitFrom, bullets, blasts, and bike throws */
  const _hitFromPR = hitFrom;
  hitFrom = (x, z) => {
    if (prFinite(x) && prFinite(z)) ragLastHit = { x, z, has: true, t: prNow() };
    _hitFromPR(x, z);
  };

  const _bulletPR = bullet;
  bullet = (o, d, ...rest) => {
    if (d && prFinite(d.x) && prFinite(d.z)) {
      const u = safeUnitXZ(d.x, d.z, P.yaw);
      ragLastShot = { x: u.x, z: u.z, t: prNow() };
    }
    return _bulletPR(o, d, ...rest);
  };

  const _blastPR = blast;
  blast = (x, y, z, ...rest) => {
    if (prFinite(x) && prFinite(z)) ragLastBlast = { x, z, t: prNow() };
    return _blastPR(x, y, z, ...rest);
  };

  const _exitCarPR = exitCar;
  exitCar = force => {
    const c = P.car;
    const sp = c ? Math.hypot(c.vx || 0, c.vz || 0) : 0;
    const vx = c ? (c.vx || 0) : 0;
    const vz = c ? (c.vz || 0) : 0;
    _exitCarPR(force);
    if (!P.car) {
      ensurePlayerMeshVisible(true);
    }
    if (force && !P.car && sp > 6 && state === 'play' && !swim.on && P.hp > 0 && !window.__ghostActive) {
      const u = safeUnitXZ(vx, vz, P.yaw);
      ragThrow = {
        dx: u.x,
        dz: u.z,
        speed: clamp(sp * 0.72, 6, 14),
        up: clamp(2.6 + sp * 0.16, 3.0, 5.6),
        spin: clamp(5.2 + sp * 0.16, 4.5, 8.2),
        rolls: true,
        restDur: 0.46,
        t: prNow(),
      };
      startPlayerRagdoll(ragThrow);
    }
  };

  function findImpactVector(damageHint = 0) {
    const now = prNow();
    const base = prFinite(P.y) ? P.y : 0;

    // 1. Recent bike ejection
    if (ragThrow && now - ragThrow.t < 0.35) {
      const th = ragThrow;
      ragThrow = null;
      return th;
    }

    // 2. Moving car / vehicle impact (any vehicle, not just AI!)
    let bestCar = null, bestSp = 3.4;
    for (const c of cars) {
      if (c === P.car || c.dead) continue;
      const sp = Math.hypot(c.vx || 0, c.vz || 0);
      if (!prFinite(sp) || sp < bestSp) continue;
      const dx = P.x - c.x, dz = P.z - c.z;
      if (Math.hypot(dx, dz) > Math.max(c.def.l, c.def.w) * 0.65 + 1.4 || Math.abs((c.y || 0) - base) > 2.0) continue;
      bestCar = c;
      bestSp = sp;
    }
    if (bestCar) {
      const u = safeUnitXZ(bestCar.vx, bestCar.vz, P.yaw);
      return {
        dx: u.x,
        dz: u.z,
        speed: clamp(bestSp * 0.72, 5.8, 14),
        up: clamp(2.4 + bestSp * 0.2, 2.8, 5.8),
        spin: clamp(4.5 + bestSp * 0.2, 4.2, 8.2),
        rolls: true,
        restDur: 0.5,
      };
    }

    // 3. Explosion / blast wave
    if (now - ragLastBlast.t < 0.4 && Math.hypot(P.x - ragLastBlast.x, P.z - ragLastBlast.z) < 16) {
      const u = safeUnitXZ(P.x - ragLastBlast.x, P.z - ragLastBlast.z, P.yaw);
      return {
        dx: u.x,
        dz: u.z,
        speed: 9.0,
        up: 5.4,
        spin: 6.8,
        rolls: true,
        restDur: 0.5,
      };
    }

    // 4. Explicit recent directional hit (melee / bullet)
    if (ragLastHit.has && now - ragLastHit.t < 0.25) {
      const u = safeUnitXZ(P.x - ragLastHit.x, P.z - ragLastHit.z, P.yaw);
      const strong = damageHint >= 16;
      return {
        dx: u.x,
        dz: u.z,
        speed: strong ? 5.0 : 3.3,
        up: strong ? 2.3 : 1.5,
        spin: strong ? 5.0 : 4.1,
        rolls: strong,
        restDur: strong ? 0.44 : 0.34,
      };
    }

    // 5. Recent bullet vector or nearest aiming shooter
    if (now - ragLastShot.t < 0.25) {
      const u = safeUnitXZ(ragLastShot.x, ragLastShot.z, P.yaw);
      return {
        dx: u.x,
        dz: u.z,
        speed: 3.5,
        up: 1.6,
        spin: 4.5,
        rolls: false,
        restDur: 0.35,
      };
    }
    let shooter = null, sd = 65;
    for (const q of peds) {
      if (q.dead || !(q.aiming || q.foe === 'me' || q.cop)) continue;
      const d = Math.hypot(q.x - P.x, q.z - P.z);
      if (d < sd) { sd = d; shooter = q; }
    }
    if (shooter) {
      const u = safeUnitXZ(P.x - shooter.x, P.z - shooter.z, P.yaw);
      return {
        dx: u.x,
        dz: u.z,
        speed: 3.5,
        up: 1.5,
        spin: 4.4,
        rolls: false,
        restDur: 0.35,
      };
    }

    // 6. Generic knockback backward from player's facing direction
    const u = safeUnitXZ(-Math.sin(P.yaw || 0), -Math.cos(P.yaw || 0), P.yaw);
    return {
      dx: u.x,
      dz: u.z,
      speed: clamp(2.6 + damageHint * 0.12, 3.0, 6.4),
      up: clamp(1.3 + damageHint * 0.08, 1.4, 3.2),
      spin: 4.2,
      rolls: damageHint >= 20,
      restDur: 0.36,
    };
  }

  function startPlayerRagdoll(imp) {
    if (PRAG || state !== 'play' || P.car || P.ride || swim.on || P.hp <= 0) return;
    if (window.__ghostActive || (window.__ghostMode && window.__ghostMode !== 'none')) return;
    if (window.__hospGrace && window.__hospGrace > 0) return;

    restoreSafeCoords();
    snapshotSafePlayer();
    const base = safeFloorAt(P);
    const airOff = clamp((P.y || 0) - base, 0, 8);
    const v = imp || findImpactVector(0);
    const u = safeUnitXZ(v.dx, v.dz, P.yaw);
    const speed = prFinite(v.speed) ? clamp(v.speed, 1.5, 14) : 4.2;
    const up = prFinite(v.up) ? clamp(v.up, 0.8, 6.0) : 2.0;
    const spin = prFinite(v.spin) ? clamp(v.spin, 2.5, 8.5) : 4.4;
    const restDur = prFinite(v.restDur) ? clamp(v.restDur, 0.25, 0.65) : 0.38;

    firing = false;
    P.aim = 0;
    P.vy = 0;
    clearScopeHide();

    const m = P.mesh;
    if (m) {
      m.rotation.order = 'XYZ';
      m.scale.set(1, 1, 1);
      m.matrixAutoUpdate = true;
      enforcePlayerMeshes(m, false);
    }

    PRAG = {
      phase: 'fall',
      t: 0,
      restT: 0,
      restDur,
      getupT: 0,
      getupDur: 0.72,
      base,
      h: 1.0 + airOff,
      dx: u.x,
      dz: u.z,
      vx: u.x * speed,
      vz: u.z * speed,
      vy: up,
      tilt: 0.1,
      tiltV: spin,
      roll: 0,
      rolls: !!v.rolls,
      yaw: prFinite(P.yaw) ? P.yaw : 0,
      bounced: false,
      restQ: new T.Quaternion(),
      restH: 0.24,
      armRest: [0, 0],
      legRest: [0, 0],
      dustDone: false,
      lastQ: new T.Quaternion(),
      lastPos: new T.Vector3(P.x, base + airOff, P.z),
      hasPose: false,
    };
    shake = Math.max(shake, v.rolls ? 0.56 : 0.26);
    if (Audio_ && Audio_.noise) Audio_.noise(0.18, v.rolls ? 0.42 : 0.2, 240);
  }

  function applyCachedRagdollPose(r, m) {
    if (!r || !m || !r.hasPose) return;
    if (!prFiniteVec(r.lastPos) || !prFiniteQuat(r.lastQ)) {
      PRAG = null;
      resetPlayerPose();
      return;
    }
    m.rotation.order = 'XYZ';
    m.quaternion.copy(r.lastQ);
    m.position.copy(r.lastPos);
    m.scale.set(1, 1, 1);
    m.matrixAutoUpdate = true;
    enforcePlayerMeshes(m, false);
  }

  function stepPlayerRagdoll(rawDt) {
    const r = PRAG;
    const m = P.mesh;
    if (!r || !m) { PRAG = null; if (m) resetPlayerPose(); return; }
    const dt = prFinite(rawDt) ? clamp(rawDt, 0, 0.065) : 0.016;
    firing = false;
    P.aim = 0;
    clearScopeHide();
    enforcePlayerMeshes(m, false);
    r.t += dt;

    // Hard safety cap so ragdoll can never get stuck
    if (r.t > 3.6) {
      P.y = safeFloorAt(P);
      P.vy = 0;
      PRAG = null;
      ragGrace = 1.05;
      resetPlayerPose();
      return;
    }

    if (r.phase === 'fall') {
      r.vy = clamp(r.vy - 18 * dt, -24, 14);
      r.h = clamp(r.h + r.vy * dt, 0.2, 12);
      const nextX = P.x + r.vx * dt;
      const nextZ = P.z + r.vz * dt;
      if (prFinite(nextX) && prFinite(nextZ)) {
        P.x = nextX;
        P.z = nextZ;
      }
      if (collide(P, 0.42)) {
        r.vx *= -0.25;
        r.vz *= -0.25;
      }
      const curFloor = safeFloorAt(P);
      r.base = lerp(r.base, curFloor, Math.min(1, dt * 10));
      const floor = 0.22 + 0.78 * Math.max(0, Math.cos(Math.min(Math.abs(r.tilt), Math.PI / 2)));
      const speed = Math.hypot(r.vx, r.vz);
      const air = r.h > floor + 0.05;

      if (r.rolls && air) {
        r.tilt += r.tiltV * dt;
      } else {
        const rest = Math.PI / 2;
        const wrapped = ((r.tilt % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        r.tilt = wrapped > Math.PI * 1.5 ? wrapped - Math.PI * 2 : wrapped;
        if (r.tilt < rest) {
          r.tiltV += 13 * dt * Math.sin(Math.min(Math.abs(r.tilt), 1.4) + 0.25);
          r.tilt = Math.min(rest, r.tilt + r.tiltV * dt);
        } else {
          r.tilt = Math.max(rest, r.tilt - 10 * dt);
        }
        if (Math.abs(r.tilt - rest) < 0.025) { r.tilt = rest; r.tiltV = 0; }
      }
      r.tilt = clamp(r.tilt, -Math.PI, Math.PI * 2);

      if (r.h <= floor) {
        r.h = floor;
        if (r.vy < -3.2) {
          r.vy *= -0.3;
          if (!r.bounced) {
            r.bounced = true;
            if (Audio_ && Audio_.noise) Audio_.noise(0.14, 0.3, 210);
            if (typeof puff === 'function') puff('smoke', P.x, r.base + 0.15, P.z, 5, 1.4, 0.3, 0.5);
          }
        } else {
          r.vy = 0;
        }
        const damp = Math.exp(-dt * (r.rolls ? 2.1 : 5.4));
        r.vx *= damp;
        r.vz *= damp;
      }
      if (r.rolls && !air && r.tilt > 1.25) {
        r.roll = clamp(r.roll + (speed / 0.34) * dt, -Math.PI * 2, Math.PI * 2);
      }

      // Build safe orientation quaternion
      const ax = r.rolls ? r.dx : r.dz;
      const az = r.rolls ? r.dz : -r.dx;
      prVA.set(ax, 0, az);
      if (prVA.lengthSq() < 1e-6) prVA.set(1, 0, 0);
      else prVA.normalize();
      prQA.setFromAxisAngle(prVA, r.tilt);
      prQB.setFromAxisAngle(prY, r.yaw);
      prQA.multiply(prQB);
      if (r.roll) {
        prVA.set(r.dz, 0, -r.dx);
        if (prVA.lengthSq() >= 1e-6) {
          prVA.normalize();
          prQB.setFromAxisAngle(prVA, r.roll);
          prQA.premultiply(prQB);
        }
      }
      if (!prFiniteQuat(prQA)) {
        PRAG = null;
        resetPlayerPose();
        return;
      }
      prVA.set(0, 1, 0).applyQuaternion(prQA);
      const px = P.x - prVA.x;
      const py = Math.max(r.base + 0.22, r.base + r.h - prVA.y);
      const pz = P.z - prVA.z;
      if (!prFinite(px) || !prFinite(py) || !prFinite(pz)) {
        PRAG = null;
        resetPlayerPose();
        return;
      }
      r.lastQ.copy(prQA);
      r.lastPos.set(px, py, pz);
      r.hasPose = true;
      applyCachedRagdollPose(r, m);

      for (let k = 0; k < 2; k++) {
        const fl = (air || speed > 1.1) ? Math.sin(r.t * 14 + k * 2.4) * 0.85 : (k ? 0.25 : -0.35);
        if (m.arms && m.arms[k]) m.arms[k].rotation.set(-1.15 * (k ? 1 : 0.45) + fl, 0, k ? 0.18 : -0.18);
        if (m.legs && m.legs[k]) m.legs[k].rotation.set(fl * (k ? -0.55 : 0.55), 0, 0);
      }

      if ((!air && speed < 0.6 && r.t > 0.4) || r.t > 1.9) {
        r.phase = 'rest';
        r.restT = 0;
        r.restQ.copy(r.lastQ);
        r.restH = clamp(r.h, 0.22, 1.0);
        r.armRest = [
          m.arms && m.arms[0] ? m.arms[0].rotation.x : 0,
          m.arms && m.arms[1] ? m.arms[1].rotation.x : 0,
        ];
        r.legRest = [
          m.legs && m.legs[0] ? m.legs[0].rotation.x : 0,
          m.legs && m.legs[1] ? m.legs[1].rotation.x : 0,
        ];
        P.y = r.base;
      }
      return;
    }

    if (r.phase === 'rest') {
      r.restT += dt;
      applyCachedRagdollPose(r, m);
      const breath = Math.sin(r.restT * 5) * 0.05;
      for (let k = 0; k < 2; k++) {
        if (m.arms && m.arms[k]) m.arms[k].rotation.x = r.armRest[k] + breath * (k ? 1 : -1);
      }
      if (r.restT >= r.restDur) {
        r.phase = 'getup';
        r.getupT = 0;
        if (typeof puff === 'function' && !r.dustDone) {
          r.dustDone = true;
          puff('smoke', P.x, r.base + 0.12, P.z, 4, 0.9, 0.25, 0.45);
        }
      }
      return;
    }

    // Phase: 'getup' — smooth physical recovery back onto feet
    r.getupT += dt;
    const rawK = clamp(r.getupT / r.getupDur, 0, 1);
    const k = prSmooth(rawK);
    r.base = lerp(r.base, safeFloorAt(P), Math.min(1, dt * 12));
    prQB.setFromAxisAngle(prY, r.yaw);
    prStandQ.copy(prQB);
    prQA.slerpQuaternions(r.restQ, prStandQ, k);
    prVA.set(0, 1, 0).applyQuaternion(prQA);
    const curH = lerp(r.restH, 1.0, k);
    const gx = P.x - prVA.x;
    const gy = Math.max(r.base, r.base + curH - prVA.y);
    const gz = P.z - prVA.z;
    if (!prFinite(gx) || !prFinite(gy) || !prFinite(gz) || !prFiniteQuat(prQA)) {
      PRAG = null;
      resetPlayerPose();
      return;
    }
    r.lastQ.copy(prQA);
    r.lastPos.set(gx, gy, gz);
    r.hasPose = true;
    applyCachedRagdollPose(r, m);

    const push = Math.sin(rawK * Math.PI);
    for (let i = 0; i < 2; i++) {
      if (m.arms && m.arms[i]) m.arms[i].rotation.x = lerp(r.armRest[i], 0, k) - push * 0.7;
      if (m.legs && m.legs[i]) m.legs[i].rotation.x = lerp(r.legRest[i], 0, k) - push * 0.35;
    }
    if (rawK >= 1) {
      P.y = safeFloorAt(P);
      P.vy = 0;
      PRAG = null;
      ragGrace = 1.05;
      resetPlayerPose();
      if (typeof puff === 'function') puff('smoke', P.x, P.y + 0.14, P.z, 3, 0.7, 0.2, 0.35);
    }
  }

  /* Detect moving vehicles hitting the player on foot:
     KEEP the player body completely upright & visible as-is, push clear of the bumper,
     and take away HP strictly scaled by the strength (speed) of the hit. */
  function scanVehicleImpact() {
    if (ragGrace > 0 || state !== 'play' || P.car || P.ride || swim.on) return;
    if (window.__ghostActive || (window.__ghostMode && window.__ghostMode !== 'none')) return;
    if (window.__hospGrace && window.__hospGrace > 0) return;
    const base = safeFloorAt(P);
    if ((P.y || 0) > base + 1.4) return;
    for (const c of cars) {
      if (c === P.car || c.dead) continue;
      const sp = Math.hypot(c.vx || 0, c.vz || 0);
      if (!prFinite(sp) || sp < 3.2) continue;
      const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
      const dx = P.x - c.x, dz = P.z - c.z;
      const lz = dx * fx + dz * fz;
      const lx = dx * fz - dz * fx;
      if (Math.abs(lx) > c.def.w / 2 + 0.45 || Math.abs(lz) > c.def.l / 2 + 0.52) continue;
      if (Math.abs((c.y || 0) - (P.y || 0)) > 1.6) continue;
      // Scale damage strictly by vehicle impact strength: light tap ~4-10, medium ~15-35, fast ram ~40-75 HP
      const dmg = clamp(Math.round((sp - 2.0) * 2.9), 4, 75);
      // Gently clear player out of the bumper lane while keeping body upright and as-is
      const sideSign = lx >= 0 ? 1 : -1;
      const pushDist = clamp(1.1 + sp * 0.08, 1.1, 2.4);
      const nx = fz * sideSign + fx * 0.35;
      const nz = -fx * sideSign + fz * 0.35;
      const nl = Math.hypot(nx, nz) || 1;
      P.x += (nx / nl) * pushDist;
      P.z += (nz / nl) * pushDist;
      collide(P, 0.45);
      P.y = safeFloorAt(P);
      P.vy = 0;
      c.vx *= 0.72;
      c.vz *= 0.72;
      PRAG = null;
      ragGrace = 0.85;
      lastCarHitT = prNow();
      resetPlayerPose();
      shake = Math.max(shake, clamp(0.16 + sp * 0.025, 0.16, 0.65));
      if (typeof hurtFx !== 'undefined') hurtFx = Math.max(hurtFx, clamp(0.25 + sp * 0.03, 0.25, 0.85));
      if (Audio_ && Audio_.noise) Audio_.noise(0.14, clamp(0.18 + sp * 0.015, 0.18, 0.48), 220);
      carHitDepth++;
      try { hurt(dmg); } finally { carHitDepth--; }
      if (state === 'play' && P.hp > 0) resetPlayerPose();
      break;
    }
  }

  /* Stop engine3 poseRunner() from clobbering ragdoll/hospital poses */
  const _poseRunnerPR = typeof poseRunner === 'function' ? poseRunner : null;
  if (_poseRunnerPR) {
    poseRunner = dt => {
      if (PRAG || window.__ghostActive || window.__ghostMode === 'wakeup' || window.__ghostMode === 'collapse') return;
      _poseRunnerPR(dt);
    };
  }

  function isNearMovingCar() {
    for (const c of cars) {
      if (c === P.car || c.dead) continue;
      const sp = Math.hypot(c.vx || 0, c.vz || 0);
      if (!prFinite(sp) || sp < 3.0) continue;
      const maxR = Math.max(c.def.l, c.def.w) * 0.7 + 1.8;
      if (Math.hypot(P.x - c.x, P.z - c.z) <= maxR && Math.abs((c.y || 0) - (P.y || 0)) <= 2.0) return true;
    }
    return false;
  }

  /* Intercept hurt(): keep body upright & visible on car hits (damage only); ragdoll only non-car knockdowns */
  const _hurtPR = hurt;
  hurt = n => {
    if (window.__hospGrace && window.__hospGrace > 0) return;
    const fromCar = carHitDepth > 0 || (prNow() - lastCarHitT < 0.9) || isNearMovingCar();
    const wasState = state;
    const onFoot = !P.car && !P.ride && !swim.on && !window.__ghostActive;
    const imp = (!fromCar && onFoot && !PRAG && ragGrace <= 0 && n >= 4 && state === 'play') ? findImpactVector(n) : null;
    _hurtPR(n);
    if (fromCar && state === 'play' && P.hp > 0 && !P.car) {
      PRAG = null;
      resetPlayerPose();
      return;
    }
    if (imp && !PRAG && wasState === 'play' && state === 'play' && P.hp > 0 && !P.car && !P.ride && !swim.on && !window.__ghostActive) {
      startPlayerRagdoll(imp);
    }
  };

  /* Route engine11 knockDown(): car hits keep the player upright & visible instead of collapsing/disappearing */
  const _knockDownPR = knockDown;
  knockDown = title => {
    if (window.__hospGrace && window.__hospGrace > 0) return;
    if (state !== 'play' || P.car || P.ride || swim.on || P.hp <= 0 || window.__ghostActive) return _knockDownPR(title);
    const carHit = (title && /car|run|hit by|vehicle|crash/i.test(String(title))) || carHitDepth > 0 || (prNow() - lastCarHitT < 1.2) || isNearMovingCar();
    if (carHit) {
      PRAG = null;
      ragGrace = Math.max(ragGrace, 0.85);
      resetPlayerPose();
      return;
    }
    if (PRAG) return;
    startPlayerRagdoll(findImpactVector(24));
  };

  /* Prevent actions/firing until the player has fully finished ragdolling and standing back up */
  const _actionPR = action;
  action = code => {
    if (PRAG && state === 'play' && code !== 'Escape') return;
    _actionPR(code);
  };

  const _attackPR = attack;
  attack = () => {
    if (PRAG) return;
    _attackPR();
  };

  const _updatePlayerPR = updatePlayer;
  updatePlayer = dt => {
    if (ragGrace > 0) ragGrace = Math.max(0, ragGrace - dt);
    if (PRAG) {
      if (state !== 'play' || P.car || P.ride || swim.on || window.__ghostActive) {
        PRAG = null;
        if (!P.car && state === 'play') resetPlayerPose();
        return _updatePlayerPR(dt);
      }
      stepPlayerRagdoll(dt);
      return;
    }
    scanVehicleImpact();
    if (PRAG) { stepPlayerRagdoll(dt); return; }
    _updatePlayerPR(dt);
    if (!P.car && state === 'play') {
      ensurePlayerMeshVisible(false);
      snapshotSafePlayer();
    }
  };

  /* Tail watchdog runs AFTER engine3.js tick (poseRunner + line 612 sniper-scope hide) */
  const _tickPR = tick;
  tick = raw => {
    _tickPR(raw);
    if (!P || !P.mesh || P.car) return;
    if (PRAG && state === 'play') {
      applyCachedRagdollPose(PRAG, P.mesh);
      return;
    }
    if (state === 'play' && !window.__ghostActive && window.__ghostMode !== 'wakeup' && window.__ghostMode !== 'collapse') {
      ensurePlayerMeshVisible(false);
      snapshotSafePlayer();
    }
  };

  const _downPR = down;
  down = kind => {
    PRAG = null;
    ragGrace = 0;
    clearScopeHide();
    if (P.mesh && !P.car) enforcePlayerMeshes(P.mesh, false);
    _downPR(kind);
  };

  const _respawnPR = respawn;
  respawn = () => {
    PRAG = null;
    ragGrace = 1.2;
    clearScopeHide();
    _respawnPR();
    resetPlayerPose();
  };

  /* Shared cross-module API for ghost.js, blast-ragdoll.js & debugging */
  window.__resetPlayerPose = resetPlayerPose;
  window.__ensurePlayerVisible = ensurePlayerMeshVisible;
  window.__clearPlayerRagdoll = () => { PRAG = null; ragGrace = 0; };
  window.__launchPlayerRagdoll = imp => {
    if (!imp || state !== 'play' || P.car || P.ride || swim.on || P.hp <= 0) return false;
    if (window.__ghostActive || (window.__ghostMode && window.__ghostMode !== 'none')) return false;
    if (window.__hospGrace && window.__hospGrace > 0) return false;
    if (PRAG) {
      // Escalate active ragdoll if caught in a secondary/chain explosion!
      const u = safeUnitXZ(imp.dx, imp.dz, P.yaw);
      PRAG.phase = 'fall';
      PRAG.t = 0;
      PRAG.vx = clamp(PRAG.vx + u.x * (imp.speed || 8), -26, 26);
      PRAG.vz = clamp(PRAG.vz + u.z * (imp.speed || 8), -26, 26);
      PRAG.vy = Math.max(PRAG.vy, clamp(imp.up || 5, 2, 12));
      PRAG.tiltV = Math.max(Math.abs(PRAG.tiltV), clamp(imp.spin || 7, 3, 14));
      PRAG.rolls = true;
      PRAG.bounced = false;
      PRAG.restDur = clamp(imp.restDur || 0.55, 0.35, 0.85);
      return true;
    }
    startPlayerRagdoll(imp);
    if (PRAG) {
      const u = safeUnitXZ(imp.dx, imp.dz, P.yaw);
      const sp = clamp(imp.speed || 9, 2, 24);
      PRAG.vx = u.x * sp;
      PRAG.vz = u.z * sp;
      PRAG.vy = clamp(imp.up || 5.5, 1.5, 12.5);
      PRAG.tiltV = clamp(imp.spin || 7.2, 3, 14);
      PRAG.rolls = true;
      PRAG.restDur = clamp(imp.restDur || 0.55, 0.32, 0.85);
      return true;
    }
    return false;
  };
  window.__ragdollState = () => ({
    active: !!PRAG,
    phase: PRAG ? PRAG.phase : 'none',
    grace: +ragGrace.toFixed(2),
    meshVisible: !!(P.mesh && P.mesh.visible),
    inScene: !!(P.mesh && P.mesh.parent === scene),
    pos: P.mesh ? [P.mesh.position.x, P.mesh.position.y, P.mesh.position.z] : null,
    playerPos: [P.x, P.y, P.z],
  });
}
