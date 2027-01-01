/* ============================================================================
   ENTRY CINEMATICS, COLLISION-AVOIDANCE TRAFFIC, 30s TOWING & PED REACTIONS
   1. Lucia always sits inside the cabin passenger seat next to the driver,
      with a smooth dual-door entry cinematic showing both doors opening,
      both climbing in on either side, and doors closing shut.
   2. AI traffic actively steers & brakes to avoid collisions, and drivers
      whose cars are smashed panic and speed away from the player.
   3. Smoother intersection flow + automatic 30-second tow-truck dispatch for
      driverless abandoned cars blocking streets (never towing player cars).
   4. Lively pedestrian flow & reactions (dodging, hurrying across streets,
      looking/startling/waving on nearby honks, near-misses, and crashes).
   ============================================================================ */
(() => {
  const TOW_DELAY_SEC = 30;
  const CINE_DUR = 2.35;

  /* Track the player's own vehicles so they are NEVER towed */
  let lastPlayerCar = null;

  function isUserCar(c) {
    if (!c) return true;
    if (c === P.car || c === lastPlayerCar) return true;
    if (c.keep || c.owned || c.mission || c.home || c.playerCar || c.parkedOwned) return true;
    if (c.driver === 'player' || c.driver === 'gas') return true;
    if (c.def && (c.def.boat || c.def.heli || c.def.bike)) return true;
    if (c.type === 'bicycle') return true;
    if (typeof HM !== 'undefined' && HM && c.x > HM.x0 - 8 && c.x < HM.g1 + 8 && c.z > HM.z0 - 12 && c.z < HM.z1 + 12) return true;
    if (typeof L14 !== 'undefined' && L14 && c.x > L14.x0 - 6 && c.x < L14.x1 + 6 && c.z > L14.z0 - 6 && c.z < L14.z1 + 6) return true;
    if (typeof bays !== 'undefined' && Array.isArray(bays)) {
      for (const b of bays) {
        if (b && Math.hypot(c.x - (b.x || 0), c.z - (b.z || 0)) < 10) return true;
      }
    }
    return false;
  }

  function isBlockingRoad(c) {
    if (!c || c.dead) return false;
    if (typeof onRoad === 'function') return !!onRoad(c.x, c.z);
    if (typeof HALF !== 'undefined' && typeof CELL !== 'undefined') {
      return Math.abs(c.x) < EDGE && Math.abs(c.z) < EDGE &&
        (Math.abs((((c.x + HALF) % CELL) + CELL * 1.5) % CELL - CELL / 2) < 8 ||
         Math.abs((((c.z + HALF) % CELL) + CELL * 1.5) % CELL - CELL / 2) < 8);
    }
    return false;
  }

  function safeHorn(vol = 0.25) {
    if (typeof Audio_ !== 'undefined' && Audio_.tone) {
      Audio_.tone(340, 0.14, vol, 'sawtooth');
      Audio_.tone(430, 0.12, vol * 0.7, 'triangle');
    }
  }

  function safeDoorSfx(closing = false) {
    if (typeof SFX !== 'undefined' && SFX.door) SFX.door();
    else if (typeof Audio_ !== 'undefined' && Audio_.noise) Audio_.noise(closing ? 0.08 : 0.06, closing ? 0.3 : 0.18, closing ? 420 : 900);
  }

  /* ---------- 1. DUAL-DOOR ENTRY TRANSITION CINEMATIC ---------- */
  let entryCine = null;
  let lastCineCount = 0;

  function makeDoorPivot(car, side) {
    /* side: +1 = left/driver side (+x), -1 = right/passenger side (-x) */
    const d = car.def;
    const [, ch, cl, cz] = d.cab || [1.6, 0.8, 1.8, 0];
    const deckY = 0.42 + d.h;
    const doorLen = Math.max(0.85, cl * 0.56);
    const doorH = Math.max(0.55, d.h * 0.65);
    const winH = Math.max(0.28, ch * 0.58);
    const hingeX = side * (d.w * 0.5 + 0.02);
    const hingeZ = cz + cl * 0.34;
    const pivot = new T.Group();
    pivot.position.set(hingeX, deckY * 0.68, hingeZ);

    const bodyHex = (car.paint !== undefined ? car.paint : null) ??
      (car.bodyMesh && car.bodyMesh.material && car.bodyMesh.material.color ? car.bodyMesh.material.color.getHex() : null) ??
      (d.color || 0xb91c1c);
    const panelM = mat(bodyHex, { roughness: 0.38, metalness: 0.32 });
    const frameM = cm(0x1f2937);
    const glassDoorM = mat(0x93c5fd, { roughness: 0.08, metalness: 0.45, transparent: true, opacity: 0.52 });

    const panel = new T.Mesh(new T.BoxGeometry(0.08, doorH, doorLen), panelM);
    panel.position.set(0, 0, -doorLen * 0.5);
    panel.castShadow = true;
    pivot.add(panel);

    const frameTop = new T.Mesh(new T.BoxGeometry(0.06, 0.06, doorLen * 0.88), frameM);
    frameTop.position.set(-side * 0.03, doorH * 0.5 + winH - 0.03, -doorLen * 0.5);
    pivot.add(frameTop);

    const frameBack = new T.Mesh(new T.BoxGeometry(0.06, winH, 0.06), frameM);
    frameBack.position.set(-side * 0.03, doorH * 0.5 + winH * 0.5, -doorLen * 0.92);
    pivot.add(frameBack);

    const pane = new T.Mesh(new T.BoxGeometry(0.03, winH - 0.05, doorLen * 0.82), glassDoorM);
    pane.position.set(-side * 0.02, doorH * 0.5 + winH * 0.5, -doorLen * 0.48);
    pivot.add(pane);

    const handle = new T.Mesh(new T.BoxGeometry(0.05, 0.05, 0.16), cm(0xd1d5db));
    handle.position.set(side * 0.05, doorH * 0.22, -doorLen * 0.78);
    pivot.add(handle);

    car.mesh.add(pivot);
    return pivot;
  }

  function makeActorCloneForPlayer() {
    const shirtHex = (typeof CREW !== 'undefined' && typeof save !== 'undefined' && CREW[save.who]) ? CREW[save.who].shirt : 0xff5d8f;
    const g = person(shirtHex, 0x222a3a, 0x14151a);
    g.castShadow = true;
    return g;
  }

  function poseActorEntering(mesh, side, climbT, sitY, seatX, seatZ, deckY, d) {
    /* climbT: 0 (standing beside open door) -> 1 (seated inside cabin) */
    const outX = side * (d.w * 0.5 + 0.95);
    const k = climbT * climbT * (3 - 2 * climbT);
    const standY = 0;
    const curX = lerp(outX, seatX, k);
    const curZ = lerp(seatZ + 0.12, seatZ, k);
    const curY = lerp(standY, sitY, k);
    const curSc = lerp(1.0, Math.min(0.62, Math.max(0.42, (d.cab ? d.cab[1] : 0.8) * 0.56)), k);
    mesh.scale.set(curSc, curSc, curSc);
    mesh.position.set(curX, curY, curZ);
    /* Turn inward toward cabin while stepping in, then rotate forward to face the windshield */
    const inwardYaw = side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
    mesh.rotation.set(0, lerp(inwardYaw, 0, Math.min(1, k * 1.15)), 0);
    if (mesh.legs && mesh.legs.length >= 2) {
      const legBend = k < 0.35 ? Math.sin(k * Math.PI * 2.5) * 0.35 : lerp(0, -1.42, (k - 0.35) / 0.65);
      mesh.legs[0].rotation.set(legBend, 0, 0);
      mesh.legs[1].rotation.set(k < 0.35 ? -legBend : lerp(0, -1.42, (k - 0.35) / 0.65), 0, 0);
    }
    if (mesh.arms && mesh.arms.length >= 2) {
      const reach = k < 0.3 ? lerp(0, -1.05, k / 0.3) : lerp(-1.05, -0.92, (k - 0.3) / 0.7);
      mesh.arms[0].rotation.set(reach, 0, 0.12);
      mesh.arms[1].rotation.set(reach, 0, -0.12);
    }
  }

  function finishEntryCine() {
    if (!entryCine) return;
    const cine = entryCine;
    entryCine = null;
    window.__entryCineActive = false;
    if (cine.car && cine.car.mesh) {
      if (cine.leftDoor) cine.car.mesh.remove(cine.leftDoor);
      if (cine.rightDoor) cine.car.mesh.remove(cine.rightDoor);
      if (cine.driverActor) cine.car.mesh.remove(cine.driverActor);
      if (cine.luciaActor) cine.car.mesh.remove(cine.luciaActor);
    }
    if (cine.hasLucia && typeof mate !== 'undefined' && mate && mate.mesh) {
      mate.mesh.userData.cineHide = false;
      mate.mesh.visible = true;
    }
    if (typeof updatePartner === 'function') updatePartner(0.016);
  }

  function startEntryCine(c) {
    if (!c || !c.mesh || !c.def || !c.def.cab || c.def.bike || c.def.boat || c.def.heli || c.type === 'bicycle') return;
    if (entryCine) finishEntryCine();
    if (typeof state !== 'undefined' && state !== 'play') return;
    /* Keep car gently stationary for the 1.38s entry cinematic */
    c.vx *= 0.2;
    c.vz *= 0.2;

    const d = c.def;
    const [cw, ch, cl, cz] = d.cab;
    const deckY = 0.42 + d.h;
    const sc = Math.min(0.62, Math.max(0.42, ch * 0.56));
    const headWantY = deckY + Math.min(ch * 0.66, ch - 0.18);
    const sitY = headWantY - 1.78 * sc;

    const leftDoor = makeDoorPivot(c, 1);
    const rightDoor = makeDoorPivot(c, -1);

    const driverActor = makeActorCloneForPlayer();
    c.mesh.add(driverActor);

    /* Include Lucia on the passenger side whenever she is active and not ordered to hold */
    const hasLucia = !!(typeof mate !== 'undefined' && mate && mate.mesh && mate.order !== 'hold' && !mate.down && Math.hypot(mate.x - c.x, mate.z - c.z) < 28);
    let luciaActor = null;
    if (hasLucia) {
      mate.mesh.userData.cineHide = true;
      mate.mesh.visible = false;
      mate.ride = c.mesh;
      if (mate.mesh.parent !== c.mesh) c.mesh.add(mate.mesh);
      mate.x = c.x;
      mate.z = c.z;
      luciaActor = mate.mesh;
      /* Reuse Lucia's real mesh directly so her outfit/hair match seamlessly! */
      luciaActor.userData.cineHide = false;
      luciaActor.visible = true;
      /* Temporarily mark as owned by cinematic so lucia-ragdoll/engine3 wait until completion */
      luciaActor.userData.inEntryCine = true;
    }

    safeDoorSfx(false);
    /* Pick the clearest unobstructed panoramic sweep side around the car */
    const originY = (c.y || 0) + 4.4;
    const scoreSide = side => {
      let minClear = 999;
      for (const rel of [0.55, 1.35, 2.25]) {
        const ang = c.yaw + side * rel;
        const d = rayWorld(V.set(c.x, originY, c.z), new T.Vector3(Math.sin(ang), 0.14, Math.cos(ang)).normalize(), 16);
        if (d < minClear) minClear = d;
      }
      return minClear;
    };
    const panoSide = scoreSide(1) >= scoreSide(-1) ? 1 : -1;
    lastCineCount++;
    entryCine = {
      car: c,
      t: 0,
      dur: CINE_DUR,
      leftDoor,
      rightDoor,
      driverActor,
      luciaActor: hasLucia ? luciaActor : null,
      hasLucia,
      cw, ch, cl, cz, deckY, sitY,
      panoSide,
      closedPlayed: false,
    };
    window.__entryCineActive = true;
    poseActorEntering(driverActor, 1, 0, sitY, cw * 0.23, cz + cl * 0.04, deckY, d);
    if (hasLucia && luciaActor) {
      poseActorEntering(luciaActor, -1, 0, sitY, -cw * 0.23, cz + cl * 0.04, deckY, d);
    }
  }

  function stepEntryCine(dt) {
    if (!entryCine) return;
    const cine = entryCine;
    const c = cine.car;
    if (!c || c.dead || P.car !== c || state !== 'play') {
      if (cine.luciaActor) {
        cine.luciaActor.userData.inEntryCine = false;
        cine.luciaActor.scale.set(1, 1, 1);
      }
      finishEntryCine();
      return;
    }

    cine.t += dt;
    const p = Math.min(1, cine.t / cine.dur);

    /* Phase 1: 0.00 - 0.30 doors swing open
       Phase 2: 0.25 - 0.78 driver (left) & Lucia (right) climb in and sit side by side
       Phase 3: 0.74 - 1.00 both doors swing shut */
    let doorOpen = 0;
    if (p < 0.30) {
      const k = p / 0.30;
      doorOpen = k * (2 - k);
    } else if (p < 0.74) {
      doorOpen = 1;
    } else {
      const k = Math.min(1, (p - 0.74) / 0.26);
      doorOpen = 1 - k * k;
      if (!cine.closedPlayed && k > 0.7) {
        cine.closedPlayed = true;
        safeDoorSfx(true);
      }
    }

    /* Swing doors outward around their front hinge */
    const maxAngle = 1.06;
    cine.leftDoor.rotation.y = doorOpen * maxAngle;
    cine.rightDoor.rotation.y = -doorOpen * maxAngle;

    const climbT = clamp((p - 0.22) / 0.56, 0, 1);
    poseActorEntering(cine.driverActor, 1, climbT, cine.sitY, cine.cw * 0.23, cine.cz + cine.cl * 0.04, cine.deckY, c.def);
    if (cine.hasLucia && cine.luciaActor) {
      cine.luciaActor.visible = true;
      poseActorEntering(cine.luciaActor, -1, climbT, cine.sitY, -cine.cw * 0.23, cine.cz + cine.cl * 0.04, cine.deckY, c.def);
    }

    /* Farther, elevated, unobstructed panoramic arc sweeping smoothly into the rear drone chase angle */
    const ease = p * p * (3 - 2 * p);
    const s = cine.panoSide || 1;
    const arcAng = c.yaw + s * lerp(0.68, Math.PI, ease);
    const rawDist = lerp(14.8, 12.2, ease) + Math.sin(p * Math.PI) * 1.4;
    const rawY = (c.y || 0) + lerp(5.4, 4.4, ease) + Math.sin(p * Math.PI) * 1.4;
    const dirVec = new T.Vector3(Math.sin(arcAng), 0.14, Math.cos(arcAng)).normalize();
    const clearD = rayWorld(V.set(c.x, (c.y || 0) + 2.6, c.z), dirVec, rawDist);
    const safeD = Math.max(6.2, Math.min(rawDist, clearD - 1.1));
    const liftBonus = clearD < rawDist ? Math.min(4.0, (rawDist - clearD) * 0.45) : 0;
    /* the cinematic keeps its own smoothed camera, then blends it with the game's
       normal camera (already placed this frame): it eases in over the first quarter
       and hands back over the last quarter, so there is no jump at either end */
    cine.safeD = cine.safeD === undefined ? safeD : lerp(cine.safeD, safeD, Math.min(1, dt * 4));
    cine.lift = cine.lift === undefined ? liftBonus : lerp(cine.lift, liftBonus, Math.min(1, dt * 3));
    const camGoal = new T.Vector3(c.x + Math.sin(arcAng) * cine.safeD, rawY + cine.lift, c.z + Math.cos(arcAng) * cine.safeD);
    if (!cine.camPos) cine.camPos = camera.position.clone();
    cine.camPos.lerp(camGoal, 1 - Math.exp(-dt * 7));
    const lookX = c.x + Math.sin(c.yaw) * lerp(0.6, 2.6, ease);
    const lookZ = c.z + Math.cos(c.yaw) * lerp(0.6, 2.6, ease);
    const gamePos = camera.position.clone(), gameQuat = camera.quaternion.clone();
    camera.position.copy(cine.camPos);
    camera.lookAt(lookX, (c.y || 0) + 1.25, lookZ);
    const cineQuat = camera.quaternion.clone();
    const sm = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
    const w = Math.min(sm(p / 0.25), sm((1 - p) / 0.25));
    camera.position.lerpVectors(gamePos, cine.camPos, w);
    camera.quaternion.copy(gameQuat).slerp(cineQuat, w);

    if (p >= 1) {
      if (cine.luciaActor) {
        cine.luciaActor.userData.inEntryCine = false;
        /* Keep Lucia parented inside the car! Detach null so finishEntryCine doesn't remove her */
        cine.luciaActor = null;
      }
      finishEntryCine();
    }
  }

  /* Hook enterCar & exitCar to remember user's car and play dual-door entry cinematic */
  const _enterCarETP = enterCar;
  enterCar = c => {
    const wasCar = P.car;
    _enterCarETP(c);
    if (P.car && P.car !== wasCar) {
      lastPlayerCar = P.car;
      P.car.playerCar = true;
      P.car.keep = true;
      P.car.abandonedT = 0;
      startEntryCine(P.car);
    }
  };

  const _exitCarETP = exitCar;
  exitCar = force => {
    const leaving = P.car;
    if (entryCine) {
      if (entryCine.luciaActor) entryCine.luciaActor.userData.inEntryCine = false;
      finishEntryCine();
    }
    _exitCarETP(force);
    if (leaving && !P.car) {
      lastPlayerCar = leaving;
      leaving.playerCar = true;
      leaving.keep = true;
      leaving.abandonedT = 0;
    }
  };

  /* ---------- 2. COLLISION AVOIDANCE, HIT-AND-RUN DRIVER FLEE & BETTER FLOW ---------- */
  let hornCooldown = 0;
  let fleeSayCooldown = 0;
  let towedCount = 0;
  let fleeEvents = 0;

  function triggerDriverFlee(car, fromX, fromZ, relSpd) {
    if (!car || car.dead || car === P.car || car.type === 'police') return;
    if (!car.driver || car.driver !== 'ai') return;
    if (!car.ai) return;
    const already = (car.ai.fleeT || 0) > 2;
    car.ai.fleeT = Math.max(car.ai.fleeT || 0, 10 + Math.random() * 5);
    car.ai.fleeFrom = { x: fromX, z: fromZ };
    car.ai.fleeSpeed = clamp(17 + relSpd * 0.45, 17, 24);
    car.ai.stuck = 0;
    if (!already) {
      fleeEvents++;
      if (hornCooldown <= 0) {
        hornCooldown = 1.1;
        safeHorn(0.32);
      }
      if (typeof Audio_ !== 'undefined' && Audio_.noise) Audio_.noise(0.18, 0.28, 1600);
      if (typeof puff === 'function') puff('smoke', car.x - Math.sin(car.yaw) * 1.8, 0.25, car.z - Math.cos(car.yaw) * 1.8, 4, 1.5, 0.3, 0.7);
      if (fleeSayCooldown <= 0 && typeof say === 'function' && Math.hypot(car.x - P.x, car.z - P.z) < 35) {
        fleeSayCooldown = 6;
        say('Driver', pick(['Whoa! I am out of here!', 'Hey! Are you crazy?!', 'Get away from my car!']));
      }
      /* Nearby pedestrians react to the smash */
      reactPedsToEvent(car.x, car.z, 22, 'startle');
    }
  }

  function smartTrafficAvoid(c, dt) {
    const ai = c.ai;
    if (!ai) return false;
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    const rx = fz, rz = -fx;

    /* Fleeing driver mode after player smashes into their car */
    if (ai.fleeT > 0) {
      ai.fleeT -= dt;
      const srcX = ai.fleeFrom ? ai.fleeFrom.x : P.x;
      const srcZ = ai.fleeFrom ? ai.fleeFrom.z : P.z;
      let awayX = c.x - srcX, awayZ = c.z - srcZ;
      const ad = Math.hypot(awayX, awayZ) || 1;
      if (ad > 95 || ai.fleeT <= 0) {
        ai.fleeT = 0;
        return false;
      }
      awayX /= ad; awayZ /= ad;

      /* Steer clear of walls and cars while flooring it away */
      let dodgeSteer = 0;
      let maxWant = ai.fleeSpeed || 20;
      for (const o of cars) {
        if (o === c || o.dead || Math.abs(o.x - c.x) > 15 || Math.abs(o.z - c.z) > 15) continue;
        const dx = o.x - c.x, dz = o.z - c.z;
        const lz = dx * fx + dz * fz;
        const lx = dx * rx + dz * rz;
        if (lz > 0 && lz < 13 && Math.abs(lx) < (c.def.w + o.def.w) * 0.65 + 0.9) {
          dodgeSteer += (lx >= 0 ? -1 : 1) * clamp((13 - lz) / 13, 0.35, 1.0);
          if (lz < 6.5) maxWant = Math.min(maxWant, Math.max(4, (lz - 2.5) * 2.5));
        }
      }
      /* Keep inside road bounds */
      if (typeof rayWorld === 'function') {
        const hitF = rayWorld({ x: c.x, y: 1.0, z: c.z }, { x: fx, y: 0, z: fz }, 10);
        if (hitF < 9) {
          const hitL = rayWorld({ x: c.x, y: 1.0, z: c.z }, { x: -rx, y: 0, z: -rz }, 8);
          const hitR = rayWorld({ x: c.x, y: 1.0, z: c.z }, { x: rx, y: 0, z: rz }, 8);
          dodgeSteer += hitR > hitL ? 1.15 : -1.15;
          maxWant = Math.min(maxWant, 7);
        }
      }
      const err = angDiff(Math.atan2(awayX, awayZ), c.yaw);
      const steer = clamp(err * 2.1 + dodgeSteer * 0.95, -1, 1);
      const f = speedOf(c);
      ai.stuck = Math.abs(f) < 1.2 ? (ai.stuck || 0) + dt : 0;
      if (ai.stuck > 1.2) {
        ai.fleeBack = 0.75;
        ai.stuck = 0;
      }
      if (ai.fleeBack > 0) {
        ai.fleeBack -= dt;
        driveCar(c, dt, -0.85, -Math.sign(steer || 1) * 0.85, false);
        return true;
      }
      driveCar(c, dt, clamp((maxWant - f) * 0.48, -0.7, 1.0), steer, false);
      /* Leave faint tire-screech dust when accelerating hard */
      if (f < 6 && f > .5 && (maxWant - f) > 4 && Math.random() < dt * 8 && typeof puff === 'function') {
        puff('smoke', c.x - fx * 1.9, 0.2, c.z - fz * 1.9, 1, 0.5, 0.2, 0.4);
      }
      return true;
    }

    /* Proactive collision avoidance + lane passing around stopped/abandoned cars */
    let blockDist = 999;
    let blockLat = 0;
    let blockIsDriverless = false;
    let pedHazard = false;

    for (const o of cars) {
      if (o === c || o.dead || (o.y || 0) > 1.8) continue;
      if (Math.abs(o.x - c.x) > 18 || Math.abs(o.z - c.z) > 18) continue;
      const dx = o.x - c.x, dz = o.z - c.z;
      const lz = dx * fx + dz * fz;
      const lx = dx * rx + dz * rz;
      const minLat = (c.def.w + o.def.w) * 0.5 + 0.85;
      if (lz > 0.2 && lz < 15.5 && Math.abs(lx) < minLat) {
        if (lz < blockDist) {
          blockDist = lz;
          blockLat = lx;
          blockIsDriverless = !o.driver || Math.abs(speedOf(o)) < 0.8;
        }
      }
    }

    /* Check player on foot */
    if (!P.car && P.y < 2 && Math.abs(P.x - c.x) < 16 && Math.abs(P.z - c.z) < 16) {
      const dx = P.x - c.x, dz = P.z - c.z;
      const lz = dx * fx + dz * fz, lx = dx * rx + dz * rz;
      if (lz > 0.2 && lz < 12.5 && Math.abs(lx) < c.def.w * 0.5 + 1.1) {
        if (lz < blockDist) {
          blockDist = lz;
          blockLat = lx;
          pedHazard = true;
        }
      }
    }

    /* Check active pedestrians near the bumper */
    for (const p of peds) {
      if (p.dead || Math.abs(p.x - c.x) > 12 || Math.abs(p.z - c.z) > 12) continue;
      const dx = p.x - c.x, dz = p.z - c.z;
      const lz = dx * fx + dz * fz, lx = dx * rx + dz * rz;
      if (lz > 0.2 && lz < 10.5 && Math.abs(lx) < c.def.w * 0.5 + 0.9) {
        if (lz < blockDist) {
          blockDist = lz;
          blockLat = lx;
          pedHazard = true;
        }
      }
    }

    if (blockDist < 15.5) {
      const f = speedOf(c);
      /* Dodge gently around a stopped/driverless car so intersections keep flowing! */
      const steerDir = blockLat >= 0 ? -1 : 1;
      const steerAmt = blockIsDriverless && blockDist > 4.2 ? steerDir * 0.58 : steerDir * 0.32;
      let want = blockDist < 5.8 ? 0 : (blockDist - 5.2) * 1.45;
      if (blockIsDriverless && blockDist > 5.0 && (ai.passT || 0) > 0.8) {
        want = Math.max(want, 6.2);
      }
      if (blockIsDriverless) ai.passT = (ai.passT || 0) + dt;
      else ai.passT = 0;

      if (pedHazard && blockDist < 9.5 && hornCooldown <= 0 && Math.abs(f) > 2.0) {
        hornCooldown = 2.6;
        safeHorn(0.2);
      }

      /* Prevent prolonged deadlock: back up and pivot around if completely stuck */
      ai.stuck = Math.abs(f) < 0.8 ? (ai.stuck || 0) + dt : Math.max(0, (ai.stuck || 0) - dt);
      if (ai.stuck > 2.4 && !pedHazard) {
        ai.backT = 0.7;
        ai.backDir = steerDir;
        ai.stuck = 0;
      }
      if (ai.backT > 0) {
        ai.backT -= dt;
        driveCar(c, dt, -0.75, -ai.backDir * 0.8, false);
        return true;
      }

      const thr = clamp((want - f) * 0.45, want <= 0.1 ? -0.95 : -0.5, 0.75);
      driveCar(c, dt, thr, clamp(steerAmt, -1, 1), want <= 0.1 && Math.abs(f) < 1.0);
      return true;
    }

    ai.passT = 0;
    return false;
  }

  /* Hook trafficDrive to apply collision avoidance + hit-and-run flee */
  const _trafficDriveETP = trafficDrive;
  trafficDrive = (c, dt) => {
    if (c.ai && c.ai.gasStation) return _trafficDriveETP(c, dt);
    if (c.ai && c.ai.towJob) return;
    if (smartTrafficAvoid(c, dt)) return;
    _trafficDriveETP(c, dt);
  };

  /* ---------- 3. 30-SECOND ABANDONED STREET-BLOCKING TOW SYSTEM ---------- */
  const towJobs = [];

  /* The tow truck is a real vehicle built like every other car (same rounded body), so it drives on the
     road with the traffic, collides like a car and never passes through cars or buildings. On top of the
     body it carries the towing gear: a light bar, a boom with hydraulics, a winch, tool boxes and a
     wheel-lift at the back that lowers, grips the car's front wheels, straps them down and lifts the nose. */
  if (typeof TYPES !== 'undefined' && !TYPES.towtruck) TYPES.towtruck = Object.assign({}, TYPES.truck, { name: 'Tow truck', w: 2.4, l: 6.4, h: .95, cab: [2.2, .85, 1.8, 1.5], max: 24, acc: 10, grip: 6.5, hp: 260 });
  const TL = 6.4, TRUCK_REAR = -TL / 2;
  function dressTowTruck(c) {
    const g = c.mesh, yellowM = mat(0xeab308, { roughness: 0.42, metalness: 0.25 }), darkM = cm(0x1f2937), blackM = cm(0x111317);
    const steelM = mat(0x64748b, { metalness: 0.65, roughness: 0.3 }), chromeM_ = mat(0xd9dee5, { metalness: 0.9, roughness: 0.15 });
    const amberM = new T.MeshBasicMaterial({ color: 0xffa500 }), amberM2 = new T.MeshBasicMaterial({ color: 0xffa500 }), strapM = cm(0xf97316);
    const top = 0.42 + TYPES.towtruck.h;
    /* light bar with two beacons on the cab roof */
    box(1.5, 0.12, 0.3, blackM, 0, top + 0.95, 1.5, g);
    const beacon = new T.Mesh(new T.BoxGeometry(0.42, 0.2, 0.28), amberM); beacon.position.set(-0.5, top + 1.08, 1.5); g.add(beacon);
    const beacon2 = new T.Mesh(new T.BoxGeometry(0.42, 0.2, 0.28), amberM2); beacon2.position.set(0.5, top + 1.08, 1.5); g.add(beacon2);
    /* bed gear: tool boxes, winch drum, boom and hydraulics */
    for (const x of [-0.92, 0.92]) { box(0.34, 0.5, 1.5, yellowM, x, top + 0.25, -0.8, g); box(0.36, 0.05, 1.52, chromeM_, x, top + 0.52, -0.8, g); }
    const drum = new T.Mesh(new T.CylinderGeometry(0.26, 0.26, 1.0, 14).rotateZ(Math.PI / 2), darkM); drum.position.set(0, top + 0.28, -0.35); g.add(drum);
    const boomPivot = new T.Group(); boomPivot.position.set(0, top + 0.3, -0.9); g.add(boomPivot);
    box(0.28, 0.28, 2.8, steelM, 0, 0, -1.35, boomPivot); boomPivot.rotation.x = -0.45;
    for (const x of [-0.4, 0.4]) { const h = box(0.11, 0.11, 1.4, chromeM_, x, top + 0.25, -1.75, g); h.rotation.x = 0.32; }
    box(0.03, 1.2, 0.03, blackM, 0, top + 0.2, TRUCK_REAR + 0.35, g);
    /* the wheel-lift at the back */
    const lift = new T.Group(); lift.position.set(0, 0.62, TRUCK_REAR); g.add(lift);
    box(0.32, 0.18, 1.7, steelM, 0, 0, -0.85, lift);
    box(2.0, 0.15, 0.3, steelM, 0, 0, -1.65, lift);
    const straps = [];
    for (const x of [-0.82, 0.82]) {
      box(0.5, 0.12, 0.7, yellowM, x, 0.02, -1.65, lift);
      const st = box(0.08, 0.7, 0.05, strapM, x, 0.36, -1.65, lift); st.visible = false; straps.push(st);
      const st2 = box(0.08, 0.05, 0.75, strapM, x, 0.7, -1.65, lift); st2.visible = false; straps.push(st2);
    }
    return { beacon, beacon2, amberM, amberM2, lift, straps, boomPivot };
  }

  function startTowJob(target) {
    if (!target || target.beingTowed) return;
    if (isUserCar(target) || target.dead || target.driver) return;
    target.beingTowed = true;
    const dPlayer = Math.hypot(target.x - P.x, target.z - P.z);
    /* snap to the road's direction: the grid roads run along x or z */
    const yaw = Math.round(target.yaw / (Math.PI / 2)) * (Math.PI / 2), fx = Math.sin(yaw), fz = Math.cos(yaw), sx_ = Math.cos(yaw), sz_ = -Math.sin(yaw);
    const half = (target.def.l || 4.4) / 2;
    const at = (along, side) => ({ x: target.x + fx * along + sx_ * side, z: target.z + fz * along + sz_ * side });
    /* pass on the side toward the middle of the road, then pull in ahead of the car */
    const mid = typeof roadAt === 'function' ? (Math.abs(fx) > .5 ? roadAt(Math.round((target.z + HALF) / CELL)) - target.z : roadAt(Math.round((target.x + HALF) / CELL)) - target.x) : 3;
    const sideSign = Math.abs(fx) > .5 ? Math.sign(mid * sz_) || 1 : Math.sign(mid * sx_) || 1;
    const start = at(-40, 0), pass = at(half + 4, 3.4 * sideSign), ahead = at(half + 13, 0), dock = at(half - 0.3 - TRUCK_REAR + 1.65, 0);
    const onRoadOK = typeof onRoad !== 'function' || (onRoad(start.x, start.z) && onRoad(pass.x, pass.z) && onRoad(ahead.x, ahead.z));
    if (dPlayer > 95 || !onRoadOK) {
      /* far away, or no clear road to drive in on: the car is taken away out of sight */
      if (dPlayer > 60) { removeCar(target); towedCount++; } else target.beingTowed = false;
      return;
    }
    const truck = makeCar('towtruck', start.x, start.z, yaw, 0xeab308);
    truck.keep = true; truck.driver = 'tow'; truck.mission = false;
    const gear = dressTowTruck(truck);
    void pass; void ahead;
    const j = { target, truck, gear, phase: 'arrive', t: 0, side: 3.4 * sideSign, stopAt: half + 13, tx: target.x, tz: target.z, dock, yaw, fx, fz, half, total: 0 };
    truck.ai = { tow: j };
    towJobs.push(j);
    if (dPlayer < 55 && typeof banner === 'function') banner('TOW SERVICE', 'Clearing abandoned car blocking the street', '#facc15', 2.2);
  }

  /* the truck's driver: steer to the next point, keep a gap to any car ahead, back up straight */
  function gapAhead(c, skip) {
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); let gap = 99;
    for (const o of cars) { if (o === c || o === skip || o.dead) continue; const ox = o.x - c.x, oz = o.z - c.z; if (Math.abs(ox) > 18 || Math.abs(oz) > 18) continue; const lz = ox * fx + oz * fz; if (lz > 0 && lz < 18 && Math.abs(ox * fz - oz * fx) < 2.4) gap = Math.min(gap, lz - (c.def.l + o.def.l) / 2); }
    if (!P.car) { const ox = P.x - c.x, oz = P.z - c.z, lz = ox * fx + oz * fz; if (lz > 0 && lz < 12 && Math.abs(ox * fz - oz * fx) < 2) gap = Math.min(gap, lz - c.def.l / 2); }
    return gap;
  }
  const towDrive = (c, dt) => {
    const j = c.ai.tow, f = speedOf(c);
    j.t += dt; j.total += dt;
    if (j.phase === 'arrive') {
      /* follow the lane: drift over to pass the car on the road-centre side, then pull back in ahead of it */
      const rx = Math.cos(j.yaw), rz = -Math.sin(j.yaw), ox = c.x - j.tx, oz = c.z - j.tz;
      const along = ox * j.fx + oz * j.fz;
      const latAt = a => { const lo = -j.half - 9, hi = j.half + 5; if (a < lo - 6 || a > hi + 6) return 0; if (a < lo) return j.side * (a - (lo - 6)) / 6; if (a > hi) return j.side * (1 - (a - hi) / 6); return j.side; };
      const la = along + 7, ax = j.tx + j.fx * la + rx * latAt(la), az = j.tz + j.fz * la + rz * latAt(la);
      const err = angDiff(Math.atan2(ax - c.x, az - c.z), c.yaw), left = j.stopAt - along;
      let want = Math.min(9, Math.max(0, left) * .7);
      want = Math.min(want, Math.max(0, gapAhead(c, j.target) - 2) * .9);
      driveCar(c, dt, clamp((want - f) * .35, -1, .8), clamp(err * 2.2, -1, 1), left < 0);
      if (left < .8 && Math.abs(f) < 1) { j.phase = 'reverse'; j.t = 0; }
    } else if (j.phase === 'reverse') {
      /* back up along the road until the lift reaches the car's nose */
      const ax = j.dock.x - c.x, az = j.dock.z - c.z, along = ax * j.fx + az * j.fz, dd = Math.hypot(ax, az);
      /* point the truck's nose away from the dock spot, so backing up runs its tail straight onto it */
      const away = dd > 1.5 ? Math.atan2(-ax, -az) : j.yaw, yerr = angDiff(dd > 1.5 ? away : j.yaw, c.yaw);
      const want = -Math.min(3, Math.max(0, -along) * .9);
      driveCar(c, dt, clamp((want - f) * .5, -1, 1), clamp(-yerr * 2, -1, 1), false);
      if (Math.floor(j.t * 2) !== Math.floor((j.t - dt) * 2) && Math.hypot(c.x - P.x, c.z - P.z) < 45 && typeof Audio_ !== 'undefined') Audio_.tone(1040, 0.12, 0.08, 'square');
      if (along > -0.25) { c.vx = c.vz = 0; j.phase = 'lower'; j.t = 0; }
    } else if (j.phase === 'depart') {
      const want = Math.min(10, 3 + j.t * 2.5, Math.max(0, gapAhead(c, j.target) - 2.5) * .9);
      driveCar(c, dt, clamp((want - f) * .35, -1, .8), clamp(angDiff(j.yaw, c.yaw) * 2, -1, 1), false);
    } else driveCar(c, dt, 0, 0, true);
  };
  const _trafficDriveET = trafficDrive;
  trafficDrive = (c, dt) => (c.ai && c.ai.tow ? towDrive(c, dt) : _trafficDriveET(c, dt));

  const smooth_ = k => k * k * (3 - 2 * k);
  function endTow(i, j, removeTarget) {
    const c = j.target;
    if (j.truck && cars.includes(j.truck)) removeCar(j.truck);
    if (c) { c.beingTowed = false; if (c.mesh) { c.mesh.rotation.order = 'XYZ'; c.mesh.rotation.set(0, c.yaw, 0); } if (removeTarget && cars.includes(c)) { removeCar(c); towedCount++; } }
    towJobs.splice(i, 1);
  }
  function updateTowJobs(dt) {
    const pulse = Math.sin(performance.now() * 0.015) > 0;
    for (let i = towJobs.length - 1; i >= 0; i--) {
      const j = towJobs[i], c = j.target, tr = j.truck, gr = j.gear;
      /* Cancel if the car was removed, destroyed, or claimed by a driver/player, or the truck was wrecked */
      if (!c || !cars.includes(c) || c.dead || c.driver || (isUserCar(c) && (j.phase === 'arrive' || j.phase === 'reverse')) || !cars.includes(tr) || tr.dead || P.car === tr) { endTow(i, j, false); continue; }
      gr.amberM.color.setHex(pulse ? 0xffb703 : 0x7c2d12); gr.amberM2.color.setHex(pulse ? 0x7c2d12 : 0xffb703);
      /* stuck for a long time (a jam): give up quietly once you are not watching */
      if (j.total > 45 && Math.hypot(tr.x - P.x, tr.z - P.z) > 50) { endTow(i, j, true); continue; }
      const loud = Math.hypot(tr.x - P.x, tr.z - P.z) < 45;
      if (j.phase === 'lower') {
        j.t += dt; const k = Math.min(1, j.t / 1.1);
        gr.lift.position.y = lerp(0.62, 0.18, smooth_(k)); gr.boomPivot.rotation.x = lerp(-0.45, -0.18, smooth_(k));
        if (k >= 1) { j.phase = 'strap'; j.t = 0; if (loud && typeof Audio_ !== 'undefined') Audio_.tone(180, 0.2, 0.14, 'triangle'); }
      } else if (j.phase === 'strap') {
        j.t += dt; const n = Math.min(gr.straps.length, Math.floor(j.t / 0.35) + 1);
        gr.straps.forEach((st, q) => { st.visible = q < n; });
        if (loud && n !== j.strapsShown && typeof Audio_ !== 'undefined') { j.strapsShown = n; Audio_.noise(0.08, 0.12, 3000); }
        if (j.t >= gr.straps.length * 0.35 + 0.3) { j.phase = 'lift'; j.t = 0; }
      } else if (j.phase === 'lift') {
        j.t += dt; const k = Math.min(1, j.t / 1.3), s = smooth_(k);
        gr.lift.position.y = lerp(0.18, 0.78, s); gr.boomPivot.rotation.x = lerp(-0.18, -0.5, s);
        placeTowed(j, c, s);
        if (k >= 1) { j.phase = 'depart'; j.t = 0; }
      } else if (j.phase === 'depart') {
        placeTowed(j, c, 1);
        /* once it has driven off out of sight (or after a long wait in traffic), the job is over */
        if (Math.hypot(tr.x - P.x, tr.z - P.z) > 90 || j.t > 25) endTow(i, j, true);
      }
    }
  }
  /* the car hangs from the lift by its front wheels: nose up, rear wheels on the road */
  function placeTowed(j, c, s) {
    const tr = j.truck, gr = j.gear, y = tr.yaw, fx = Math.sin(y), fz = Math.cos(y);
    const hx = tr.x + fx * (TRUCK_REAR - 1.65), hz = tr.z + fz * (TRUCK_REAR - 1.65);
    const pitch = Math.atan2((gr.lift.position.y - 0.18) * s + 0.02, j.half * 2 - 0.6);
    c.x = hx - fx * (j.half - 0.3); c.z = hz - fz * (j.half - 0.3); c.yaw = y; c.vx = c.vz = 0;
    c.mesh.rotation.order = 'YXZ'; c.mesh.rotation.set(-pitch, y, 0);
    c.mesh.position.set(c.x, Math.sin(pitch) * (j.half - 0.3), c.z);
  }

  /* Monitor cars for player smashes (-> driver flees) and 30s unmanned road blocks (-> towed) */
  const _lastVel = new WeakMap();
  function updateCarImpactsAndTow(dt) {
    if (P.car && !P.car.dead) {
      lastPlayerCar = P.car;
    }

    const pCar = P.car;
    const pSpd = pCar ? Math.hypot(pCar.vx || 0, pCar.vz || 0) : 0;

    for (let i = cars.length - 1; i >= 0; i--) {
      const c = cars[i];
      if (!c || c.dead) continue;

      /* Detect smash with player's car -> AI driver panics & speeds away */
      const prev = _lastVel.get(c);
      const curVx = c.vx || 0, curVz = c.vz || 0;
      if (pCar && c !== pCar && c.driver === 'ai' && c.type !== 'police' && c.ai) {
        const d = Math.hypot(c.x - pCar.x, c.z - pCar.z);
        const minHit = (c.def.l + pCar.def.l) * 0.42 + 0.9;
        if (d < minHit) {
          const dv = prev ? Math.hypot(curVx - prev.vx, curVz - prev.vz) : 0;
          if (dv > 2.8 || pSpd > 4.2) {
            triggerDriverFlee(c, pCar.x, pCar.z, Math.max(dv, pSpd));
          }
        }
      }
      _lastVel.set(c, { vx: curVx, vz: curVz });

      /* 30-second abandoned car towing (strictly excluding user's own cars) */
      if (isUserCar(c) || c.driver || c.beingTowed) {
        c.abandonedT = 0;
        continue;
      }
      const sp = Math.hypot(curVx, curVz);
      if (sp < 1.2 && isBlockingRoad(c)) {
        c.abandonedT = (c.abandonedT || 0) + dt;
        if (c.abandonedT >= TOW_DELAY_SEC) {
          startTowJob(c);
        }
      } else {
        c.abandonedT = Math.max(0, (c.abandonedT || 0) - dt * 0.5);
      }
    }

    updateTowJobs(dt);
  }

  /* ---------- 4. IMPROVED PEDESTRIAN FLOW & REACTIONS ---------- */
  let pedReactCount = 0;

  function reactPedsToEvent(ex, ez, radius, kind) {
    if (typeof crowd !== 'undefined') {
      for (const q of crowd) {
        const dx = q.x - ex, dz = q.z - ez;
        if (Math.abs(dx) > radius || Math.abs(dz) > radius) continue;
        const d = Math.hypot(dx, dz);
        if (d > radius) continue;
        q.reactT = 1.6 + Math.random() * 1.4;
        q.reactKind = kind;
        if (kind === 'startle' || kind === 'honk') {
          q.yaw = Math.atan2(ex - q.x, ez - q.z);
          q.still = false;
        }
        pedReactCount++;
      }
    }
    if (typeof peds !== 'undefined') {
      for (const p of peds) {
        if (p.dead || p.cop) continue;
        const d = Math.hypot(p.x - ex, p.z - ez);
        if (d > radius) continue;
        if (kind === 'startle' && !p.foe && !p.group) p.flee = Math.max(p.flee || 0, 5);
        pedReactCount++;
      }
    }
  }

  let pedScanParity = 0;
  function updatePedFlowAndReactions(dt) {
    if (typeof VIEW_TIER !== 'undefined' && VIEW_TIER.air && VIEW_TIER.alt > 28) return;
    pedScanParity ^= 1;
    if (!pedScanParity) return;
    const pdt = Math.min(dt * 2, 0.08);
    /* Active moving vehicles cause nearby crowd & peds to dodge, hurry across streets, or look/wave */
    const fastCars = cars.filter(c => !c.dead && (c.y || 0) < 1.8 && Math.abs(c.x - P.x) < 70 && Math.abs(c.z - P.z) < 70 && Math.hypot(c.vx || 0, c.vz || 0) > 2.2);
    if (fastCars.length && typeof crowd !== 'undefined') {
      for (const c of fastCars) {
        const sp = Math.hypot(c.vx, c.vz);
        const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
        const rx = fz, rz = -fx;
        for (const q of crowd) {
          if (q.ko || q.dance) continue;
          const dx = q.x - c.x, dz = q.z - c.z;
          if (Math.abs(dx) > 16 || Math.abs(dz) > 16) continue;
          const lz = dx * fx + dz * fz;
          const lx = dx * rx + dz * rz;
          const lateralClear = c.def.w * 0.5 + 1.4;
          if (lz > -1.0 && lz < 15.0 && Math.abs(lx) < lateralClear + 2.2) {
            /* Step off the lane smoothly! */
            const pushSign = lx >= 0 ? 1 : -1;
            const dodgeSpd = lz < 6.5 ? 5.2 : 3.2;
            q.x += rx * pushSign * dodgeSpd * pdt;
            q.z += rz * pushSign * dodgeSpd * pdt;
            q.still = false;
            q.v = Math.max(q.v || 1.3, sp > 8 ? 3.2 : 2.3);
            if (lz < 6.0 && Math.abs(lx) < lateralClear + 0.5) {
              q.yaw = Math.atan2(c.x - q.x, c.z - q.z);
              q.reactT = 0.9;
              q.reactKind = 'dodge';
              pedReactCount++;
            }
          }
        }
      }
    }

    /* Smooth decay of temporary crowd reaction states + brisk street crossing */
    if (typeof crowd !== 'undefined') {
      for (const q of crowd) {
        if (q.reactT > 0) {
          q.reactT -= pdt;
          if (q.reactT <= 0) {
            q.reactT = 0;
            q.reactKind = null;
          }
        }
        /* People crossing the road hurry briskly so traffic flows smoothly */
        if (q.path && Math.abs(q.x - P.x) < 60 && Math.abs(q.z - P.z) < 60 && typeof onRoad === 'function' && onRoad(q.x, q.z)) {
          const baseV = q.baseV || (q.baseV = Math.max(q.v || 1.3, 1.1));
          q.v = Math.min(3.4, baseV * 1.65);
        } else if (q.baseV && q.v > q.baseV * 1.1 && !q.reactT) {
          q.v = lerp(q.v, q.baseV, Math.min(1, pdt * 1.8));
        }
      }
    }

    /* Active peds step aside from oncoming cars cleanly */
    if (fastCars.length && typeof peds !== 'undefined') {
      for (const p of peds) {
        if (p.dead || p.cop || p.sat || Math.abs(p.x - P.x) > 65 || Math.abs(p.z - P.z) > 65) continue;
        for (const c of fastCars) {
          const dx = p.x - c.x, dz = p.z - c.z;
          if (Math.abs(dx) > 10 || Math.abs(dz) > 10) continue;
          const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
          const lz = dx * fx + dz * fz;
          const lx = dx * fz - dz * fx;
          if (lz > 0 && lz < 9 && Math.abs(lx) < c.def.w * 0.5 + 1.5) {
            const side = lx >= 0 ? 1 : -1;
            p.x += fz * side * 3.6 * pdt;
            p.z -= fx * side * 3.6 * pdt;
            p.yaw = Math.atan2(c.x - p.x, c.z - p.z);
            if (!p.foe && lz < 5.5) p.flee = Math.max(p.flee || 0, 2.5);
            break;
          }
        }
      }
    }
  }

  /* Hook Horn button/key so pedestrians startle/look/wave when player honks */
  const _actionETP = action;
  action = code => {
    if (code === 'KeyH' && P.car) reactPedsToEvent(P.x, P.z, 15, 'honk');
    _actionETP(code);
  };

  /* ---------- MAIN TICK HOOK ---------- */
  const _tickETP = tick;
  tick = raw => {
    const dt = Math.min(0.05, Math.max(0.001, raw || 0.016));
    if (hornCooldown > 0) hornCooldown -= dt;
    if (fleeSayCooldown > 0) fleeSayCooldown -= dt;
    _tickETP(raw);
    if (state !== 'play' && state !== 'down') return;
    stepEntryCine(dt);
    updateCarImpactsAndTow(dt);
    updatePedFlowAndReactions(dt);
  };

  /* the vehicle you are getting into stays put until the getting-in animation has finished */
  const _driveCarET = driveCar;
  driveCar = (c, dt, throttle, steer, handbrake) => {
    if (entryCine && c === P.car) { c.vx = c.vz = 0; return _driveCarET(c, dt, 0, 0, true); }
    return _driveCarET(c, dt, throttle, steer, handbrake);
  };
  if (typeof fly === 'function') {
    const _flyET = fly;
    fly = (c, dt, throttle, steer) => (entryCine && c === P.car) ? _flyET(c, dt, 0, 0) : _flyET(c, dt, throttle, steer);
  }
  window.__entryTrafficPeds = {
    get cineActive() { return !!entryCine; },
    get cineCount() { return lastCineCount; },
    get fleeEvents() { return fleeEvents; },
    get towedCount() { return towedCount; },
    get activeTowJobs() { return towJobs.length; },
    get pedReactCount() { return pedReactCount; },
    get lastPlayerCar() { return lastPlayerCar; },
    isUserCar,
    triggerTowNow: c => { if (c) { c.abandonedT = TOW_DELAY_SEC; startTowJob(c); } },
  };
})();
