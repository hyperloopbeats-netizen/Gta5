/* Improved swimming animations for Player, Lucia, Biscuit (dog14), and adopted pet
   in the home pool (POOL), waterpark pools (WP.pools), and the South Beach sea. */
(() => {
  const inBox = (x, z, b) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1;

  function waterSurfaceAt(x, z) {
    if (typeof POOL !== 'undefined' && inBox(x, z, POOL)) {
      return { y: 0.14, kind: 'pool', name: 'home' };
    }
    if (typeof WP !== 'undefined' && WP && WP.pools) {
      for (let i = 0; i < WP.pools.length; i++) {
        const p = WP.pools[i];
        if (x > p[0] && x < p[1] && z > p[2] && z < p[3]) {
          return { y: WATER, kind: 'pool', name: 'wp' + i };
        }
      }
    }
    if (z > EDGE + 34 && typeof sandY === 'function' && WATER - sandY(x, z) > 0.72) {
      return { y: WATER, kind: 'sea', name: 'sea' };
    }
    /* Calder Bay to the north, all round the airport and the factory islands: everything off the land is water */
    if (typeof SEA_Z !== 'undefined' && z < SEA_Z - .6 && !(typeof inAirport === 'function' && inAirport(x, z, .4)) && !(Math.abs(x - roadAt(4)) < 8.5 && z > -EDGE - 61)) {
      return { y: WATER, kind: 'sea', name: 'bay' };
    }
    return null;
  }

  /* Smooth water shimmer on the home pool */
  const _basePoolY = typeof water14 !== 'undefined' ? water14.position.y : 0.14;
  const _poolWaveTex = typeof water14 !== 'undefined' && water14.material && !water14.material.map
    ? canvasTex(128, 128, c => {
        c.fillStyle = '#24b7d6';
        c.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 40; i++) {
          c.strokeStyle = i % 2 ? 'rgba(210,250,255,0.28)' : 'rgba(120,235,255,0.2)';
          c.lineWidth = 2;
          c.beginPath();
          const x = Math.random() * 128, y = Math.random() * 128, r = 6 + Math.random() * 16;
          c.arc(x, y, r, 0, Math.PI * 1.4);
          c.stroke();
        }
      })
    : null;
  if (_poolWaveTex && typeof water14 !== 'undefined' && water14.material) {
    _poolWaveTex.wrapS = _poolWaveTex.wrapT = T.RepeatWrapping;
    _poolWaveTex.repeat.set(3, 2);
    water14.material.map = _poolWaveTex;
    water14.material.roughness = 0.08;
    water14.material.metalness = 0.25;
    water14.material.emissive = new T.Color(0x0c4a5e);
    water14.material.emissiveIntensity = 0.28;
    water14.material.needsUpdate = true;
  }

  function applyHumanSwim(mesh, st, x, z, yaw, speed, surf, dt, now, isPlayer) {
    const moving = speed > 0.45;
    const targetBlend = moving ? 1 : 0;
    st.blend = lerp(st.blend, targetBlend, Math.min(1, dt * 6));
    st.stroke += dt * (moving ? 6.8 : 2.35);
    const s = st.stroke;
    const bob = Math.sin(now * 0.0028 + st.seed) * (moving ? 0.055 : 0.08);
    const lean = lerp(0.15, 1.28, st.blend);
    const roll = moving ? Math.sin(s) * 0.22 * st.blend : Math.sin(now * 0.0018 + st.seed) * 0.05;
    const backShift = st.blend * 0.72;
    const yOff = lerp(-1.32, -0.34, st.blend);

    mesh.rotation.order = 'YXZ';
    mesh.position.set(
      x - Math.sin(yaw) * backShift,
      surf.y + bob + yOff,
      z - Math.cos(yaw) * backShift
    );
    mesh.rotation.set(lean, yaw, roll);

    if (mesh.arms && mesh.arms.length >= 2) {
      const a = mesh.arms;
      const moveA0 = -(s % (Math.PI * 2));
      const moveA1 = -((s + Math.PI) % (Math.PI * 2));
      const treadA0 = -1.25 + Math.sin(s * 1.15) * 0.55;
      const treadA1 = -1.25 - Math.sin(s * 1.15) * 0.55;
      a[0].rotation.x = lerp(treadA0, moveA0, st.blend);
      a[1].rotation.x = lerp(treadA1, moveA1, st.blend);
      a[0].rotation.z = lerp(-0.35 - Math.sin(s) * 0.16, -0.18, st.blend);
      a[1].rotation.z = lerp(0.35 + Math.sin(s) * 0.16, 0.18, st.blend);
    }
    if (mesh.legs && mesh.legs.length >= 2) {
      const l = mesh.legs;
      const kAmp = lerp(0.26, 0.52, st.blend);
      const kFreq = moving ? 2.4 : 1.35;
      l[0].rotation.x = Math.sin(s * kFreq) * kAmp;
      l[1].rotation.x = -l[0].rotation.x;
    }

    st.ripT -= dt;
    if (st.ripT <= 0) {
      st.ripT = moving ? 0.24 : 0.68;
      if (typeof ripple === 'function') {
        ripple(x, surf.y + 0.035, z, moving ? 1.55 : 1.05);
      }
      if (moving && Math.random() < (isPlayer ? 0.85 : 0.55)) {
        puff('smoke', x + rand(-0.45, 0.45), surf.y + 0.08, z + rand(-0.45, 0.45), 1, 0.45, 0.28, 0.45, 0.4);
        if (isPlayer) Audio_.noise(0.14, 0.06, 1100);
      }
    }
  }

  function resetHumanPose(mesh) {
    if (mesh.rotation) {
      mesh.rotation.x = 0;
      mesh.rotation.z = 0;
    }
    if (mesh.arms && mesh.arms.length >= 2) {
      mesh.arms[0].rotation.z = 0;
      mesh.arms[1].rotation.z = 0;
    }
  }

  const pState = { on: false, kind: null, blend: 0, stroke: 0, ripT: 0, seed: 0, told: false, lastX: P.x, lastZ: P.z };
  const mState = { on: false, kind: null, blend: 0, stroke: 0, ripT: 0, seed: 1.7, lastX: 0, lastZ: 0 };
  const dState = { on: false, kind: null, phase: 0, ripT: 0, wantPool: false };
  const petState = { on: false, kind: null, phase: 0, ripT: 0, lastX: 0, lastZ: 0 };

  /* Block shooting/attacking while swimming in pools as well as the ocean */
  const _attackSU = attack;
  attack = () => { if (pState.on || swim.on) return; _attackSU(); };

  function updateSwimming(dt) {
    const now = performance.now();

    /* 1. Gentle live shimmer on home pool */
    if (typeof water14 !== 'undefined') {
      water14.position.y = _basePoolY + Math.sin(now * 0.0021) * 0.014;
      if (_poolWaveTex) {
        _poolWaveTex.offset.x = (now * 0.00004) % 1;
        _poolWaveTex.offset.y = (now * 0.000025) % 1;
      }
    }

    /* 2. Player swimming (home pool, waterpark pools, sea) */
    const pSpeed = Math.hypot(P.x - pState.lastX, P.z - pState.lastZ) / Math.max(dt, 0.001);
    pState.lastX = P.x; pState.lastZ = P.z;
    const pSurf = (!P.car && !P.ride && !INNER.on && P.y < 1.2) ? waterSurfaceAt(P.x, P.z) : null;

    if (pSurf) {
      if (!pState.on) {
        pState.on = true;
        pState.kind = pSurf.name === 'bay' ? 'pool' : pSurf.kind;
        if (pSurf.kind === 'pool') {
          if (typeof ripple === 'function') {
            ripple(P.x, pSurf.y + 0.04, P.z, 2.2);
            ripple(P.x, pSurf.y + 0.04, P.z, 1.35, 0.14);
          }
          puff('smoke', P.x, pSurf.y + 0.15, P.z, 2, 0.7, 0.4, 0.6, 0.55);
          Audio_.noise(0.18, 0.12, 1300);
          if (!pState.told) { pState.told = true; banner('Swimming', 'Dive in with Lucia and Biscuit', '#3fe0c5', 2.2); }
        }
      }
      if (pSurf.kind === 'pool' || pSurf.name === 'bay') {
        if (pSurf.name === 'bay' && !pState.toldBay) { pState.toldBay = true; banner('Swimming', 'Calder Bay · swim back to the seawall any time', '#3fe0c5', 2.2); }
        swim.on = true;
        swim.base = 1;
      }
      applyHumanSwim(P.mesh, pState, P.x, P.z, P.yaw, Math.min(pSpeed, 14), pSurf, dt, now, true);
    } else if (pState.on) {
      pState.on = false;
      pState.blend = 0;
      if (pState.kind === 'pool') {
        swim.on = false;
        swim.base = 0;
        P.mesh.position.y = Math.max(0, P.y || 0);
      }
      pState.kind = null;
      resetHumanPose(P.mesh);
    }

    /* 3. Lucia (mate) swimming & joining player in home pool */
    if (typeof mate !== 'undefined' && mate && !mate.ride && mate.down <= 0 && !P.car) {
      const busy = (typeof her15 !== 'undefined' && her15 && her15.mode === 'use');
      const pInHomePool = pSurf && pSurf.name === 'home';
      if (pInHomePool && !busy && mate.order === 'follow') {
        const mInPool = inBox(mate.x, mate.z, POOL);
        if (!mInPool && Math.hypot(mate.x - HM.cx, mate.z - (POOL.z0 + POOL.z1) / 2) < 30) {
          const tx = HM.cx + 2.2, tz = (POOL.z0 + POOL.z1) / 2 - 0.6;
          const dx = tx - mate.x, dz = tz - mate.z, gd = Math.hypot(dx, dz);
          if (gd > 0.5) {
            const sp = Math.min(gd, 3.8 * dt);
            mate.x += dx / gd * sp;
            mate.z += dz / gd * sp;
            mate.yaw = Math.atan2(dx, dz);
          }
        } else if (mInPool) {
          const gap = Math.hypot(P.x + 2.1 - mate.x, P.z - 0.4 - mate.z);
          if (gap > 2.6) {
            const dx = P.x + 2.1 - mate.x, dz = P.z - 0.4 - mate.z;
            const sp = Math.min(gap - 2.0, 2.4 * dt);
            mate.x = clamp(mate.x + dx / gap * sp, POOL.x0 + 1.0, POOL.x1 - 1.0);
            mate.z = clamp(mate.z + dz / gap * sp, POOL.z0 + 1.0, POOL.z1 - 1.0);
            mate.yaw = Math.atan2(dx, dz);
          }
        }
      }

      const mSpeed = Math.hypot(mate.x - mState.lastX, mate.z - mState.lastZ) / Math.max(dt, 0.001);
      mState.lastX = mate.x; mState.lastZ = mate.z;
      const mSurf = waterSurfaceAt(mate.x, mate.z);
      if (mSurf) {
        if (!mState.on) {
          mState.on = true;
          mState.kind = mSurf.kind;
          if (typeof ripple === 'function') ripple(mate.x, mSurf.y + 0.04, mate.z, 1.9);
          puff('smoke', mate.x, mSurf.y + 0.12, mate.z, 1, 0.5, 0.3, 0.45, 0.45);
        }
        mate.aiming = false;
        applyHumanSwim(mate.mesh, mState, mate.x, mate.z, mate.yaw, Math.min(mSpeed, 10), mSurf, dt, now, false);
      } else if (mState.on) {
        mState.on = false;
        mState.kind = null;
        mState.blend = 0;
        resetHumanPose(mate.mesh);
      }
    } else if (mState.on) {
      mState.on = false;
      mState.blend = 0;
      if (typeof mate !== 'undefined' && mate && mate.mesh) resetHumanPose(mate.mesh);
    }

    /* 4. Biscuit (dog14) swimming & joining player in home pool */
    if (typeof dog14 !== 'undefined' && dog14) {
      const pInHomePool = pSurf && pSurf.name === 'home';
      if (pInHomePool && !INNER.on && !P.car) {
        const dInPool = inBox(dog14.x, dog14.z, POOL);
        if (!dInPool && Math.hypot(dog14.x - HM.cx, dog14.z - (POOL.z0 + POOL.z1) / 2) < 35) {
          const tx = HM.cx - 2.3, tz = (POOL.z0 + POOL.z1) / 2 + 0.8;
          const dx = tx - dog14.x, dz = tz - dog14.z, gd = Math.hypot(dx, dz);
          if (gd > 0.3) {
            const sp = Math.min(gd, 5.0 * dt);
            dog14.x += dx / gd * sp;
            dog14.z += dz / gd * sp;
            dog14.yaw += angDiff(Math.atan2(dx, dz), dog14.yaw) * Math.min(1, dt * 8);
            dog14.mode = 'follow';
          }
        }
      }
      const dSurf = waterSurfaceAt(dog14.x, dog14.z);
      if (dSurf) {
        if (!dState.on) {
          dState.on = true;
          dState.kind = dSurf.kind;
          if (typeof ripple === 'function') ripple(dog14.x, dSurf.y + 0.04, dog14.z, 1.45);
          puff('smoke', dog14.x, dSurf.y + 0.1, dog14.z, 1, 0.4, 0.2, 0.35, 0.4);
        }
        dState.phase += dt * 11.5;
        const bob = Math.sin(now * 0.0045 + 0.6) * 0.045;
        dog14.g.visible = Math.hypot(P.x - dog14.x, P.z - dog14.z) < 95;
        dog14.g.position.set(dog14.x, dSurf.y - 0.38 + bob, dog14.z);
        dog14.g.rotation.set(-0.22, dog14.yaw, Math.sin(dState.phase * 0.5) * 0.06);
        dog14.body.rotation.x = -0.14;
        dog14.body.position.y = 0.02;
        dog14.head.rotation.x = 0.18 + Math.sin(dState.phase * 0.4) * 0.05;
        dog14.tail.rotation.z = Math.sin(now * 0.012) * 0.75;
        dog14.tail.rotation.x = -0.95;
        dog14.legs.forEach((l, i) => {
          l.rotation.x = Math.sin(dState.phase + (i % 2 === 0 ? 0 : Math.PI) + (i > 1 ? 1.1 : 0)) * 0.85 - 0.25;
        });
        dState.ripT -= dt;
        if (dState.ripT <= 0) {
          dState.ripT = 0.34;
          if (typeof ripple === 'function') ripple(dog14.x, dSurf.y + 0.035, dog14.z, 0.95);
        }
      } else if (dState.on) {
        dState.on = false;
        dState.kind = null;
        dog14.g.rotation.x = 0;
        dog14.g.rotation.z = 0;
        dog14.tail.rotation.x = -0.7;
      }
    }

    /* 5. Adopted pet dog swimming beside player in pool or sea */
    if (typeof pet !== 'undefined' && pet && pet.m) {
      if (!P.car) {
        const pdSurf = waterSurfaceAt(pet.x, pet.z);
        const pInWater = !!pSurf;
        if (pInWater && !pdSurf && Math.hypot(P.x - pet.x, P.z - pet.z) < 28) {
          const dx = P.x - 1.5 - pet.x, dz = P.z + 1.2 - pet.z, gd = Math.hypot(dx, dz);
          if (gd > 0.2) {
            const sp = Math.min(gd, 5.2 * dt);
            pet.x += dx / gd * sp;
            pet.z += dz / gd * sp;
            pet.m.rotation.y = Math.atan2(dx, dz);
          }
        }
        const surfNow = waterSurfaceAt(pet.x, pet.z);
        if (surfNow) {
          petState.on = true;
          petState.kind = surfNow.kind;
          petState.phase += dt * 10.5;
          const bob = Math.sin(now * 0.0046 + 1.2) * 0.05;
          pet.m.visible = true;
          pet.m.position.set(pet.x, surfNow.y - 0.42 + bob, pet.z);
          pet.m.rotation.set(-0.24, pet.m.rotation.y, Math.sin(petState.phase * 0.55) * 0.08);
          petState.ripT -= dt;
          if (petState.ripT <= 0) {
            petState.ripT = 0.36;
            if (typeof ripple === 'function') ripple(pet.x, surfNow.y + 0.035, pet.z, 0.9);
          }
        } else if (petState.on) {
          petState.on = false;
          petState.kind = null;
          pet.m.rotation.x = 0;
          pet.m.rotation.z = 0;
        }
      } else if (petState.on) {
        petState.on = false;
        pet.m.rotation.x = 0;
        pet.m.rotation.z = 0;
      }
    }
  }

  const _tickSU = tick;
  tick = dt => {
    _tickSU(dt);
    if (state === 'play' || state === 'down') updateSwimming(dt);
  };

  window.__swimUpgrade = {
    waterSurfaceAt,
    pState,
    mState,
    dState,
    petState,
  };
})();
