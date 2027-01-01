/* =====================================================================
   CINEMATIC DRONE CHASING CAMERA FOR DRIVING
   - Smooth aerial drone follow that breathes organically closer and
     further away while sweeping in broader, flowing corner arcs.
   - Gently swoops altitude, drifts wide on hard turns, looks ahead of
     the vehicle's path, and rises smoothly to avoid buildings/walls.
   - Yields to manual touch/mouse camera look and hands off seamlessly
     from the panoramic car-entry camera.
   ===================================================================== */
(() => {
  const dc = {
    active: false,
    t: 0,
    pos: new T.Vector3(),
    look: new T.Vector3(),
    yaw: 0,
    lastCarYaw: 0,
    yawRate: 0,
    dist: 11.2,
    alt: 4.1,
    fov: 70,
    carRef: null,
    zoom: 1,
    orbit: 0,
  };

  /* zoom the chase drone in and out while it follows: mouse wheel or + and - keys
     while driving, or a two-finger pinch on touch screens */
  const setZoom = z => { dc.zoom = clamp(z, .5, 2.2); };
  addEventListener('wheel', e => {
    if (!dc.active) return;
    e.stopPropagation();
    setZoom(dc.zoom * (e.deltaY > 0 ? 1.1 : 1 / 1.1));
  }, { capture: true, passive: true });
  addEventListener('keydown', e => {
    if (!dc.active) return;
    if (e.code === 'Equal' || e.code === 'NumpadAdd') setZoom(dc.zoom / 1.15);
    else if (e.code === 'Minus' || e.code === 'NumpadSubtract') setZoom(dc.zoom * 1.15);
  });
  let pinch = 0;
  const viewEl = document.getElementById('view') || document.body;
  viewEl.addEventListener('touchstart', e => { if (e.touches.length === 2) pinch = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); }, { passive: true });
  viewEl.addEventListener('touchmove', e => {
    if (!dc.active || e.touches.length !== 2 || !pinch) return;
    const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    setZoom(dc.zoom * pinch / Math.max(20, d)); pinch = d;
  }, { passive: true });
  viewEl.addEventListener('touchend', () => { pinch = 0; }, { passive: true });
  const ray1 = (ox, oy, oz, tx, ty, tz) => {
    rayOrigin.set(ox, oy, oz); rayDir.set(tx - ox, ty - oy, tz - oz); const len = rayDir.length(); if (len < .5) return true;
    rayDir.multiplyScalar(1 / len); return rayWorld(rayOrigin, rayDir, len) >= len - .65;
  };
  /* the view counts as clear only when three lines are open: from the middle of the car's
     roof and from both sides of it, so poles, trees and corners never cut across the car */
  const clearFrom = (ox, oy, oz, tx, ty, tz) => {
    if (!ray1(ox, oy, oz, tx, ty, tz)) return false;
    const dx = tx - ox, dz = tz - oz, d = Math.hypot(dx, dz) || 1, sx = -dz / d * 1.1, sz = dx / d * 1.1;
    return ray1(ox + sx, oy - .5, oz + sz, tx, ty, tz) && ray1(ox - sx, oy - .5, oz - sz, tx, ty, tz);
  };

  const rayOrigin = new T.Vector3();
  const rayDir = new T.Vector3();
  const targetPos = new T.Vector3();
  const targetLook = new T.Vector3();

  const _updateCameraDC = typeof updateCamera === 'function' ? updateCamera : null;
  if (!_updateCameraDC) return;

  updateCamera = dt => {
    _updateCameraDC(dt);

    const stepDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
    const c = (typeof P !== 'undefined' && P) ? P.car : null;
    const isDrivingGround = !!(
      state === 'play'
      && c
      && c.def
      && !c.def.air
      && !c.def.boat
      && !window.__entryCineActive
      && !window.__ghostActive
      && window.__ghostMode !== 'wakeup'
      && !(typeof me15 !== 'undefined' && me15)
    );

    if (!isDrivingGround) {
      dc.active = false;
      dc.carRef = null;
      return;
    }

    const spd = typeof speedOf === 'function' ? speedOf(c) : Math.hypot(c.vx || 0, c.vz || 0);
    const absSpd = Math.abs(spd);
    const isBike = !!c.def.bike;
    const heatPull = (typeof wanted !== 'undefined' && wanted > 0) ? 1.55 : 0;

    /* Seamless handoff from panoramic entry cinematic or previous camera position */
    if (!dc.active || dc.carRef !== c) {
      dc.active = true;
      dc.carRef = c;
      dc.pos.copy(camera.position);
      dc.look.set(c.x, (c.y || 0) + 1.35, c.z);
      dc.yaw = c.yaw;
      dc.lastCarYaw = c.yaw;
      dc.yawRate = 0;
      dc.dist = camera.position.distanceTo(dc.look);
      dc.alt = Math.max(2.6, camera.position.y - (c.y || 0));
      dc.fov = camera.fov || 70;
    }

    dc.t += stepDt;

    /* Smooth corner yaw-rate estimate for broad outside-drift drone sweeps */
    const rawRate = angDiff(c.yaw, dc.lastCarYaw) / stepDt;
    dc.lastCarYaw = c.yaw;
    dc.yawRate = lerp(dc.yawRate, clamp(rawRate, -2.6, 2.6), 1 - Math.exp(-stepDt * 3.8));

    /* Yield gracefully to player manual drag; resume broad drone follow after 1.5s idle */
    const manualLook = typeof lookIdle !== 'undefined' && lookIdle < 1.5;
    if (manualLook) {
      dc.yaw = camYaw;
    } else {
      const back = spd < -3 ? Math.PI : 0;
      const followRate = isBike ? 3.2 : 2.15;
      dc.yaw += angDiff(c.yaw + back, dc.yaw) * (1 - Math.exp(-stepDt * followRate));
      camYaw = dc.yaw;
    }

    /* Organic drone breathing: occasionally swoops closer (~7.5m) & further/wider (~16m) */
    const breatheDist = Math.sin(dc.t * 0.39) * 2.75 + Math.sin(dc.t * 0.16 + 1.15) * 1.95;
    const baseDist = isBike ? 8.6 : (c.type === 'truck' ? 12.2 : 10.6);
    const speedZoom = clamp(absSpd * 0.088, 0, 3.8);
    const wantDist = clamp(baseDist + speedZoom + heatPull + breatheDist, isBike ? 6.6 : 7.6, 17.2);

    /* Organic vertical swoop + high-altitude sweep when pulling far back */
    const altWave = Math.sin(dc.t * 0.28 + 0.6) * 1.45 + Math.cos(dc.t * 0.13) * 0.85;
    const wantAlt = clamp((isBike ? 3.1 : 3.9) + altWave + Math.max(0, breatheDist) * 0.26 + clamp(absSpd * 0.035, 0, 1.4), 2.35, 7.6);

    dc.dist = lerp(dc.dist, wantDist * dc.zoom, 1 - Math.exp(-stepDt * 2.2));
    dc.alt = lerp(dc.alt, wantAlt * (.65 + dc.zoom * .35), 1 - Math.exp(-stepDt * 1.8));

    /* Broader lateral orbit drift + swing-wide banking on sharp corners */
    const sway = Math.sin(dc.t * 0.31) * (manualLook ? 0.3 : 1.95);
    const cornerDrift = manualLook ? 0 : clamp(-dc.yawRate * 1.85, -3.2, 3.2);
    const latOff = sway + cornerDrift;

    const cy = c.y || 0;
    /* fly around buildings: when the view from behind is blocked, swing the drone to
       the nearest clear angle around the car (and higher if it must) instead of diving
       into the car's roof; it swings back behind when the way is clear again */
    if (typeof rayWorld === 'function' && !manualLook) {
      const at = off => { const yy = dc.yaw + off; return [c.x - Math.sin(yy) * dc.dist + Math.cos(yy) * latOff, cy + dc.alt, c.z - Math.cos(yy) * dc.dist - Math.sin(yy) * latOff]; };
      let want = 0;
      if (!clearFrom(c.x, cy + 1.85, c.z, ...at(dc.orbit))) {
        want = dc.orbit;
        for (const off of [.45, -.45, .9, -.9, 1.35, -1.35]) { const o = dc.orbit + off; if (Math.abs(o) < 1.6 && clearFrom(c.x, cy + 1.85, c.z, ...at(o))) { want = o; break; } }
      } else if (Math.abs(dc.orbit) > .05 && clearFrom(c.x, cy + 1.85, c.z, ...at(dc.orbit * .5))) want = dc.orbit * .5;
      else want = dc.orbit;
      dc.orbit = lerp(dc.orbit, want, 1 - Math.exp(-stepDt * 2.6));
      if (Math.abs(dc.orbit) < .01) dc.orbit = 0;
    } else dc.orbit = lerp(dc.orbit, 0, 1 - Math.exp(-stepDt * 3));
    const oy = dc.yaw + dc.orbit;
    const backX = -Math.sin(oy);
    const backZ = -Math.cos(oy);
    const rightX = Math.cos(oy);
    const rightZ = -Math.sin(oy);

    targetPos.set(
      c.x + backX * dc.dist + rightX * latOff,
      cy + dc.alt,
      c.z + backZ * dc.dist + rightZ * latOff
    );

    /* Unobstructed sightline guard: pull in / climb cleanly over walls instead of clipping */
    rayOrigin.set(c.x, cy + 1.85, c.z);
    rayDir.subVectors(targetPos, rayOrigin);
    const fullLen = rayDir.length();
    if (fullLen > 0.5 && typeof rayWorld === 'function') {
      rayDir.multiplyScalar(1 / fullLen);
      const hitD = rayWorld(rayOrigin, rayDir, fullLen);
      if (hitD < fullLen - 0.65) {
        const clampedD = Math.max(4.4, hitD - 0.85);
        targetPos.copy(rayOrigin).addScaledVector(rayDir, clampedD);
        targetPos.y = Math.max(targetPos.y, cy + Math.min(8.2, 3.2 + (fullLen - clampedD) * 0.48));
      }
    }
    /* and around other cars: rise over any that sit where the drone wants to be,
       or that cut across the line between the drone and the car (a bus, a truck) */
    for (const o of cars) {
      if (o === c || o.dead) continue;
      { const sx = targetPos.x - c.x, sz = targetPos.z - c.z, sl = Math.hypot(sx, sz) || 1, qx = o.x - c.x, qz = o.z - c.z, t = (qx * sx + qz * sz) / sl;
        if (t > 1 && t < sl && Math.abs(qx * sz - qz * sx) / sl < (o.def ? o.def.w : 2) * .8 + .6) targetPos.y = Math.max(targetPos.y, (o.y || 0) + (o.def && o.def.h ? o.def.h + 1.2 : 2.4) + 2.2 * (1 - t / sl) + 1); }
      const dx = targetPos.x - o.x, dz = targetPos.z - o.z, d = Math.hypot(dx, dz);
      if (d < 3.6) { targetPos.y = Math.max(targetPos.y, (o.y || 0) + (o.def && o.def.h ? o.def.h : 1.4) + 2.4); if (d > .1) { targetPos.x += dx / d * (3.6 - d) * .6; targetPos.z += dz / d * (3.6 - d) * .6; } }
    }
    targetPos.y = Math.max(1.25, targetPos.y);

    /* Spring-damped cinematic drone flight */
    const posK = 1 - Math.exp(-stepDt * (absSpd > 18 ? 4.8 : 3.4));
    dc.pos.lerp(targetPos, posK);
    /* the smoothed drone lags behind its goal: if that leaves something in the way, catch up at once */
    if (typeof rayWorld === 'function' && !ray1(c.x, cy + 1.85, c.z, dc.pos.x, dc.pos.y, dc.pos.z)) dc.pos.lerp(targetPos, .65);

    /* Forward velocity look-ahead target so the road ahead stays wide open */
    const lead = clamp(spd * 0.19, -2.5, 6.4);
    targetLook.set(
      c.x + Math.sin(c.yaw) * lead,
      cy + 1.3 + clamp(absSpd * 0.015, 0, 0.5),
      c.z + Math.cos(c.yaw) * lead
    );
    dc.look.lerp(targetLook, 1 - Math.exp(-stepDt * 6.2));

    camera.position.copy(dc.pos);
    if (typeof shake !== 'undefined' && shake > 0 && save.shake !== false) {
      camera.position.x += rand(-shake, shake) * 0.35;
      camera.position.y += rand(-shake, shake) * 0.35;
    }
    camera.lookAt(dc.look);

    /* Subtle dynamic FOV breathing matching drone speed & distance */
    const wantFov = clamp(68 + absSpd * 0.24 + breatheDist * 0.45 + (wanted > 0 ? 3 : 0), 64, 83);
    dc.fov = lerp(dc.fov, wantFov, 1 - Math.exp(-stepDt * 2.0));
    if (Math.abs(camera.fov - dc.fov) > 0.05) {
      camera.fov = dc.fov;
      if (typeof rig !== 'undefined' && rig) rig.fov = dc.fov;
      camera.updateProjectionMatrix();
    }
  };

  window.__droneCam = dc;
})();
