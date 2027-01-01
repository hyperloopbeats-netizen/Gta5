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

    dc.dist = lerp(dc.dist, wantDist, 1 - Math.exp(-stepDt * 1.45));
    dc.alt = lerp(dc.alt, wantAlt, 1 - Math.exp(-stepDt * 1.35));

    /* Broader lateral orbit drift + swing-wide banking on sharp corners */
    const sway = Math.sin(dc.t * 0.31) * (manualLook ? 0.3 : 1.95);
    const cornerDrift = manualLook ? 0 : clamp(-dc.yawRate * 1.85, -3.2, 3.2);
    const latOff = sway + cornerDrift;

    const backX = -Math.sin(dc.yaw);
    const backZ = -Math.cos(dc.yaw);
    const rightX = Math.cos(dc.yaw);
    const rightZ = -Math.sin(dc.yaw);
    const cy = c.y || 0;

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
    targetPos.y = Math.max(1.25, targetPos.y);

    /* Spring-damped cinematic drone flight */
    const posK = 1 - Math.exp(-stepDt * (absSpd > 18 ? 4.8 : 3.4));
    dc.pos.lerp(targetPos, posK);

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
