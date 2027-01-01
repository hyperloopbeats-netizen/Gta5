/* =====================================================================
   SUPER UNIQUE RAGDOLL EXPLOSION & VEHICLE BLAST PHYSICS SYSTEM
   - Every explosion computes a blast profile scaled by size, power, and
     chain-reaction complexity (nearby recent blasts amplify the wave!).
   - Cars are physically shoved, lifted airborne, pitched, rolled, spun,
     bounced off asphalt with sparks/crunch SFX, deflected off buildings,
     and transfer real momentum on impact (secondary crashes & launches!).
   - People (civilians, cops, gang targets, and woken crowd members) are
     launched as articulated tumbling ragdolls with independent 3-axis
     limb flailing, shockwave arrival lag, multi-bounce gravity physics,
     wall rebounds, dust plumes, and glowing ember/smoke trails scaled to
     the exact complexity and size of the blast.
   - Flying colored debris chunks burst outward and bounce physically.
   - Players on foot caught in a blast also launch dramatically via
     window.__launchPlayerRagdoll while staying upright/safe after landing.
   ===================================================================== */
{
  const MAX_RAGDOLLS = 28;
  const MAX_DEBRIS = 36;
  const GRAV = 23.5;
  const Y_AXIS = new T.Vector3(0, 1, 0);
  const _qA = new T.Quaternion();
  const _qB = new T.Quaternion();
  const _qC = new T.Quaternion();
  const _vA = new T.Vector3();

  const blastQueue = [];   // shockwave-delayed car & ragdoll impulses
  const recentBlasts = []; // tracks chain reactions within 1.8s & 24m
  const ragdolls = [];     // active flying articulated ragdolls
  const debris = [];       // active tumbling blast debris chunks

  const debrisGeo = new T.BoxGeometry(1, 1, 1);
  const debrisMats = [
    new T.MeshStandardMaterial({ color: 0x1b1e26, roughness: 0.72, metalness: 0.35 }),
    new T.MeshStandardMaterial({ color: 0xffa62b, roughness: 0.45, emissive: 0x552200, emissiveIntensity: 0.4 }),
    new T.MeshStandardMaterial({ color: 0x465166, roughness: 0.55, metalness: 0.65 }),
    new T.MeshStandardMaterial({ color: 0xd93838, roughness: 0.5 }),
    new T.MeshStandardMaterial({ color: 0x2a2f3a, roughness: 0.9 }),
  ];

  /* Ground scorch / skid streak ring helper for heavy ragdoll & car landings */
  const skidGeo = new T.PlaneGeometry(1.1, 2.2).rotateX(-Math.PI / 2);
  const skidMat = new T.MeshBasicMaterial({ color: 0x111216, transparent: true, opacity: 0.45, depthWrite: false });
  const skids = [];
  function dropSkid(x, z, yaw, scale = 1.0) {
    if (skids.length > 42) {
      const old = skids.shift();
      scene.remove(old.m);
    }
    const m = new T.Mesh(skidGeo, skidMat);
    m.position.set(x, 0.045, z);
    m.rotation.y = yaw;
    m.scale.set(scale, 1, scale);
    scene.add(m);
    skids.push({ m, t: 9.0 });
  }

  function safeFloorY(x, z) {
    try {
      const f = floorAt({ x, z });
      return Number.isFinite(f) ? Math.max(0, f) : 0;
    } catch {
      return 0;
    }
  }

  function carMassFactor(c) {
    if (!c) return 1.0;
    const t = c.type;
    if (t === 'bicycle' || t === 'bike' || t === 'moto') return 0.42;
    if (t === 'truck' || t === 'bus' || t === 'van') return 1.75;
    if (t === 'police' && c.laTier === 1) return 1.28;
    if (t === 'sport') return 0.92;
    return 1.0;
  }

  /* Compute blast complexity & size signature (chains ramp intensity up dramatically!) */
  function computeBlastSpec(x, y, z, radius, power) {
    const now = performance.now() / 1000;
    let chain = 0;
    for (let i = recentBlasts.length - 1; i >= 0; i--) {
      const rb = recentBlasts[i];
      if (now - rb.t > 1.85) { recentBlasts.splice(i, 1); continue; }
      if (Math.hypot(rb.x - x, rb.z - z) < 26) chain++;
    }
    recentBlasts.push({ x, z, t: now });
    if (recentBlasts.length > 16) recentBlasts.shift();

    const r = Math.max(4, radius || 8);
    const p = Math.max(80, power || 220);
    const chainMult = Math.min(1.85, 1 + chain * 0.28);
    const rawSize = (r / 8.5) * 0.58 + (p / 260) * 0.52;
    const size = clamp(rawSize * chainMult, 0.65, 2.55);
    const outerCarR = clamp(r * (1.85 + Math.min(chain, 3) * 0.14), 12, 34);
    const outerPedR = clamp(r * (2.0 + Math.min(chain, 3) * 0.15), 14, 38);
    const fiery = size >= 1.15 || p >= 260 || chain >= 1;
    const tier = size >= 1.85 ? 'mega' : size >= 1.35 ? 'heavy' : size >= 0.95 ? 'medium' : 'light';
    return { x, y: Math.max(0, y || 0), z, radius: r, power: p, size, chain, chainMult, outerCarR, outerPedR, fiery, tier };
  }

  /* Apply physical 3D blast impulse to a vehicle */
  function applyCarBlastImpulse(c, spec, distScale = 1.0) {
    if (!c || c.def.air) {
      if (c && c.def && c.def.air) {
        c.yaw += rand(-0.22, 0.22) * spec.size;
      }
      return;
    }
    const dx = c.x - spec.x;
    const dz = c.z - spec.z;
    const d = Math.hypot(dx, dz);
    const nx = d > 0.1 ? dx / d : Math.cos(c.yaw + Math.PI * 0.5);
    const nz = d > 0.1 ? dz / d : Math.sin(c.yaw + Math.PI * 0.5);
    const falloff = Math.pow(clamp(1 - d / spec.outerCarR, 0, 1), 1.18) * distScale;
    if (falloff <= 0.04) return;

    const mass = carMassFactor(c);
    const force = (13 + spec.size * 18) * falloff / mass;
    c.vx = (c.vx || 0) + nx * force;
    c.vz = (c.vz || 0) + nz * force;

    /* Off-center blast torque whips the front or rear end around realistically */
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    const along = (spec.x - c.x) * fx + (spec.z - c.z) * fz;
    const cross = fx * nz - fz * nx;
    const whip = (along >= 0 ? -1 : 1) * (0.6 + Math.abs(cross) * 1.4);

    if (!c.bxPhys) {
      c.bxPhys = {
        y: c.y || 0,
        vy: 0,
        pitch: 0,
        roll: 0,
        wp: 0,
        wr: 0,
        wy: 0,
        bounces: 0,
        embers: 0,
        active: true,
        isPlayer: false,
      };
    }
    const bp = c.bxPhys;
    bp.active = true;
    bp.isPlayer = (c === P.car);
    /* Bigger blasts & closer vehicles actually launch cars airborne and tumble them! */
    const lift = (4.2 + spec.size * 7.8) * falloff / Math.sqrt(mass);
    const playerLiftCap = c === P.car ? 7.2 : 16.5;
    bp.vy = Math.max(bp.vy, clamp(lift, 1.2, playerLiftCap));

    const torqueScale = (c === P.car ? 0.55 : 1.0) * spec.size * falloff / mass;
    bp.wy += whip * (2.6 + rand(0.4, 1.8)) * torqueScale;
    bp.wr += ((fx * nz - fz * nx) >= 0 ? 1 : -1) * (3.2 + rand(0.8, 2.6)) * torqueScale;
    bp.wp += (along >= 0 ? -1 : 1) * (2.4 + rand(0.6, 2.4)) * torqueScale;
    bp.embers = Math.max(bp.embers, spec.fiery ? 1.8 + falloff * 1.8 : 0.4);
    bp.bounces = 0;

    if (falloff > 0.35 && c !== P.car) {
      puff('smoke', c.x, (bp.y || 0) + 0.4, c.z, 3, 1.6, 0.35, 0.65, 0.4);
    }
  }

  /* Spawn an articulated multi-limb tumbling ragdoll from a pedestrian/cop mesh */
  function spawnBlastRagdollFromPed(p, spec, overrideImpulse = null) {
    if (!p || !p.mesh) return;
    if (ragdolls.length >= MAX_RAGDOLLS) {
      const oldest = ragdolls.shift();
      scene.remove(oldest.mesh);
    }

    const dx = overrideImpulse ? overrideImpulse.dx : (p.x - spec.x);
    const dz = overrideImpulse ? overrideImpulse.dz : (p.z - spec.z);
    const d = Math.hypot(dx, dz);
    const nx = d > 0.08 ? dx / d : Math.cos(Math.random() * Math.PI * 2);
    const nz = d > 0.08 ? dz / d : Math.sin(Math.random() * Math.PI * 2);
    const falloff = overrideImpulse
      ? overrideImpulse.falloff
      : Math.pow(clamp(1 - d / spec.outerPedR, 0, 1), 1.05);
    if (falloff <= 0.04) return;

    const powerScale = overrideImpulse ? overrideImpulse.size : spec.size;
    const hSpeed = clamp((10.5 + powerScale * 17.5) * falloff + rand(-1.5, 3.2), 4.5, 34);
    const vSpeed = clamp((5.4 + powerScale * 7.8) * falloff + rand(0.3, 2.6), 2.8, 17.5);
    const spinBase = clamp(5.5 + powerScale * 5.8 * falloff, 3.2, 16);

    /* Ensure ped is visibly dead/ragdolled inside peds[] and hand its actual mesh to our ragdoll engine */
    if (!p.dead) {
      p.dead = 16;
      p.hp = 0;
      p.flee = 0;
      p.aiming = false;
    }
    /* Detach from peds array immediately so core updatePeds won't overwrite/delete the flying mesh */
    const idx = peds.indexOf(p);
    if (idx >= 0) {
      /* Preserve bounty cash pickup & kill heat via killPed BEFORE removing if not yet credited */
      peds.splice(idx, 1);
    }

    const m = p.mesh;
    if (m.parent !== scene) scene.add(m);
    m.visible = true;
    m.rotation.order = 'XYZ';
    m.position.set(p.x, Math.max(safeFloorY(p.x, p.z) + 0.25, 0.9), p.z);

    /* Randomize spin axis perpendicular-ish to launch vector for wild somersaults & helicopter spins */
    const sideX = -nz, sideZ = nx;
    const qInit = new T.Quaternion().setFromEuler(new T.Euler(0, p.yaw || 0, 0));

    ragdolls.push({
      mesh: m,
      x: p.x,
      y: Math.max(safeFloorY(p.x, p.z) + 0.95, 1.0),
      z: p.z,
      vx: nx * hSpeed + sideX * rand(-2.8, 2.8) * falloff,
      vy: vSpeed,
      vz: nz * hSpeed + sideZ * rand(-2.8, 2.8) * falloff,
      wx: sideX * spinBase * rand(0.7, 1.45),
      wy: rand(-1, 1) * spinBase * 0.95,
      wz: sideZ * spinBase * rand(0.7, 1.45),
      q: qInit,
      armVel: [rand(-12, 12), rand(-12, 12)],
      armAng: [rand(-2.2, 2.2), rand(-2.2, 2.2)],
      armOut: [rand(-1.2, -0.2), rand(0.2, 1.2)],
      legVel: [rand(-11, 11), rand(-11, 11)],
      legAng: [rand(-1.6, 1.6), rand(-1.6, 1.6)],
      legOut: [rand(-0.6, -0.08), rand(0.08, 0.6)],
      bounces: 0,
      embers: spec && spec.fiery && falloff > 0.35 ? 1.1 + falloff * 1.1 : 0,
      trailT: 0,
      age: 0,
      life: 10.5,
      settled: false,
      heavy: falloff > 0.45 && powerScale >= 1.15,
    });
  }

  /* Wake nearby ambient crowd members so downtown blasts visibly send crowds flying! */
  function wakeCrowdForBlast(spec) {
    if (typeof crowd === 'undefined' || typeof wake !== 'function') return;
    let woken = 0;
    const maxWake = Math.min(8, Math.round(3 + spec.size * 2.5));
    for (let i = 0; i < crowd.length && woken < maxWake; i++) {
      const q = crowd[i];
      if (!q || q.ped) continue;
      if (Math.hypot(q.x - spec.x, q.z - spec.z) < spec.outerPedR * 0.85) {
        const before = peds.length;
        try { wake(q); } catch { continue; }
        if (peds.length > before) woken++;
      }
    }
  }

  /* Burst physical tumbling debris chunks outward from explosion center */
  function spawnBlastDebris(spec) {
    const count = Math.min(MAX_DEBRIS - debris.length, Math.round(8 + spec.size * 9));
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = rand(6, 18) * spec.size;
      const m = new T.Mesh(debrisGeo, pick(debrisMats));
      const sx = rand(0.18, 0.56) * Math.min(1.4, spec.size);
      const sy = rand(0.12, 0.36) * Math.min(1.4, spec.size);
      const sz = rand(0.22, 0.68) * Math.min(1.4, spec.size);
      m.scale.set(sx, sy, sz);
      m.position.set(spec.x, spec.y + rand(0.4, 1.4), spec.z);
      scene.add(m);
      debris.push({
        m,
        x: m.position.x, y: m.position.y, z: m.position.z,
        vx: Math.cos(ang) * sp,
        vy: rand(5.5, 16.5) * spec.size,
        vz: Math.sin(ang) * sp,
        rx: rand(-14, 14), ry: rand(-14, 14), rz: rand(-14, 14),
        life: rand(3.5, 6.2),
        bounces: 0,
      });
    }
  }

  /* Schedule shockwave-rippled car & ragdoll impulses around a blast */
  function triggerBlastPhysics(x, y, z, radius, power, srcCar = null) {
    const spec = computeBlastSpec(x, y, z, radius, power);
    spawnBlastDebris(spec);
    wakeCrowdForBlast(spec);

    /* 1. Cars inside outerCarR — ripple delay matches the expanding shockwave ring! */
    for (const c of [...cars]) {
      if (c === srcCar) continue;
      const d = Math.hypot(c.x - spec.x, c.z - spec.z);
      if (d > spec.outerCarR) continue;
      const delay = clamp(d / 64, 0, 0.16);
      if (delay <= 0.025) {
        applyCarBlastImpulse(c, spec, 1.0);
      } else {
        blastQueue.push({ kind: 'car', c, spec, t: delay });
      }
    }

    /* 2. Pedestrians / cops / targets inside outerPedR -> launch as flying ragdolls! */
    const snapshot = [...peds];
    for (const p of snapshot) {
      if (!p || !p.mesh) continue;
      const d = Math.hypot(p.x - spec.x, p.z - spec.z);
      if (d > spec.outerPedR) continue;
      /* Credit kill & cash pickup BEFORE detaching into ragdoll pool */
      const killThreshold = spec.radius * 1.15;
      if (!p.dead && d < killThreshold) {
        try { killPed(p, true); } catch {}
      } else if (!p.dead) {
        /* Outer blast edge still throws people violently */
        p.hp -= spec.power * (1 - d / spec.outerPedR) * 0.45;
        try { killPed(p, true); } catch {}
      }
      const delay = clamp(d / 72, 0, 0.14);
      if (delay <= 0.022) {
        spawnBlastRagdollFromPed(p, spec);
      } else {
        blastQueue.push({ kind: 'ped', p, spec, t: delay });
      }
    }

    /* 3. Player on foot caught inside the blast wave launches dramatically too! */
    if (!P.car && !P.ride && !swim.on && state === 'play' && typeof window.__launchPlayerRagdoll === 'function') {
      const pd = Math.hypot(P.x - spec.x, P.z - spec.z);
      if (pd < spec.outerPedR * 0.72 && Math.abs((P.y || 0) - spec.y) < 6) {
        const fo = Math.pow(clamp(1 - pd / (spec.outerPedR * 0.78), 0, 1), 1.08);
        if (fo > 0.15) {
          const dx = P.x - spec.x, dz = P.z - spec.z;
          const uLen = Math.hypot(dx, dz) || 1;
          window.__launchPlayerRagdoll({
            dx: dx / uLen,
            dz: dz / uLen,
            speed: clamp((8.5 + spec.size * 11.5) * fo, 5.5, 22),
            up: clamp((4.2 + spec.size * 5.2) * fo, 3.0, 11.0),
            spin: clamp(5.5 + spec.size * 4.5 * fo, 4.5, 13.0),
            rolls: true,
            restDur: clamp(0.45 + spec.size * 0.18, 0.42, 0.8),
          });
        }
      }
    }

    return spec;
  }

  /* Hook blast() & explode() AFTER law-arsenal.js so every rocket, grenade, & car explosion uses this system */
  const _blastBR = blast;
  blast = (x, y, z, radius, power) => {
    _blastBR(x, y, z, radius, power);
    triggerBlastPhysics(x, y, z, radius, power, null);
  };

  const _explodeBR = explode;
  explode = c => {
    const bx = c ? c.x : P.x;
    const by = c ? (c.y || 0) + 0.6 : P.y;
    const bz = c ? c.z : P.z;
    const mass = carMassFactor(c);
    _explodeBR(c);
    /* Launch the exploding vehicle itself dramatically into the air! */
    if (c && !c.def.air) {
      if (!c.bxPhys) {
        c.bxPhys = { y: c.y || 0, vy: 0, pitch: 0, roll: 0, wp: 0, wr: 0, wy: 0, bounces: 0, embers: 0, active: true, isPlayer: false };
      }
      c.bxPhys.active = true;
      c.bxPhys.isPlayer = false;
      c.bxPhys.vy = Math.max(c.bxPhys.vy, clamp((9.2 + rand(2.5, 5.8)) / Math.sqrt(mass), 5.5, 15));
      c.bxPhys.wp += rand(-5.5, 5.5);
      c.bxPhys.wr += (Math.random() < 0.5 ? -1 : 1) * rand(4.5, 8.2);
      c.bxPhys.wy += rand(-3.8, 3.8);
      c.bxPhys.embers = 3.5;
      c.vx = (c.vx || 0) + rand(-5, 5);
      c.vz = (c.vz || 0) + rand(-5, 5);
    }
    triggerBlastPhysics(bx, by, bz, 10.5 * Math.sqrt(mass), 360 * Math.sqrt(mass), c);
  };

  /* Step blasted vehicles AFTER updateCars (so driveCar cannot flatten y/pitch/roll back to 0!) */
  function stepBlastedCars(dt) {
    for (const c of cars) {
      const bp = c.bxPhys;
      if (!bp) continue;
      if (bp.active) {
        bp.vy -= GRAV * dt;
        bp.y += bp.vy * dt;

        /* Integrate horizontal airborne drag lightly, stronger on ground */
        const air = bp.y > 0.08;
        if (air) {
          c.x += (c.vx || 0) * dt * 0.42;
          c.z += (c.vz || 0) * dt * 0.42;
          const airDamp = Math.exp(-dt * 0.45);
          c.vx *= airDamp;
          c.vz *= airDamp;
        } else {
          const gDamp = Math.exp(-dt * (c.dead ? 2.8 : 4.2));
          c.vx *= gDamp;
          c.vz *= gDamp;
        }

        /* Building wall rebound so blasted cars never clip inside walls */
        const probe = { x: c.x, z: c.z };
        if (collide(probe, Math.max(1.1, c.def.w * 0.58))) {
          c.x = probe.x;
          c.z = probe.z;
          c.vx *= -0.45;
          c.vz *= -0.45;
          bp.wr *= 0.6;
          sparks(c.x, Math.max(0.4, bp.y + 0.6), c.z, 18, -c.vx * 0.25, -c.vz * 0.25, 6);
        }

        /* Angular tumbling */
        bp.pitch += bp.wp * dt;
        bp.roll += bp.wr * dt;
        c.yaw += bp.wy * dt;

        /* Ground bounce */
        const groundY = safeFloorY(c.x, c.z);
        if (bp.y <= groundY) {
          bp.y = groundY;
          if (bp.vy < -3.2) {
            const impactSpd = -bp.vy;
            bp.vy = impactSpd * 0.36;
            bp.bounces++;
            bp.wp *= 0.58;
            bp.wr *= 0.58;
            bp.wy *= 0.62;
            sparks(c.x, groundY + 0.35, c.z, Math.min(28, Math.round(impactSpd * 2.2)), c.vx * 0.2, c.vz * 0.2, 6.5);
            puff('smoke', c.x, groundY + 0.25, c.z, 4, 1.8, 0.45, 0.7, 0.3);
            if (dist(c, P) < 55) {
              Audio_.noise(0.24, clamp(impactSpd / 20, 0.14, 0.55), 320);
              shake = Math.max(shake, clamp((impactSpd / 28) * (1 - dist(c, P) / 55), 0, 0.55));
            }
            dropSkid(c.x, c.z, c.yaw, 1.15);
            if (impactSpd > 8.5 && !c.dead) {
              hurtCar(c, impactSpd * 3.2, true);
            }
          } else {
            bp.vy = 0;
            /* Settle smoothly: living cars self-right nicely; wrecked cars can settle dramatically tilted! */
            const restRoll = (c.dead && Math.abs(bp.roll) > 0.75) ? Math.sign(bp.roll) * 0.38 : 0;
            const restPitch = (c.dead && Math.abs(bp.pitch) > 0.6) ? Math.sign(bp.pitch) * 0.22 : 0;
            bp.roll = lerp(bp.roll, restRoll, Math.min(1, dt * 6.5));
            bp.pitch = lerp(bp.pitch, restPitch, Math.min(1, dt * 6.5));
            bp.wp *= Math.exp(-dt * 8);
            bp.wr *= Math.exp(-dt * 8);
            bp.wy *= Math.exp(-dt * 8);
            if (Math.abs(bp.wp) < 0.08 && Math.abs(bp.wr) < 0.08 && Math.abs(bp.wy) < 0.08 && Math.abs(c.vx) + Math.abs(c.vz) < 0.5) {
              bp.active = false;
            }
          }
        }

        /* Secondary momentum transfer: blasted cars slam & throw nearby peds and bump other cars! */
        const spd = Math.hypot(c.vx || 0, c.vz || 0);
        if (spd > 6.5) {
          for (const p of [...peds]) {
            if (!p || p.dead) continue;
            if (Math.hypot(p.x - c.x, p.z - c.z) < 2.6 && Math.abs((bp.y || 0) - 0.8) < 2.2) {
              try { killPed(p, true); } catch {}
              const u = spd > 0.01 ? spd : 1;
              spawnBlastRagdollFromPed(p, { outerPedR: 20, fiery: false }, {
                dx: c.vx / u + rand(-0.3, 0.3),
                dz: c.vz / u + rand(-0.3, 0.3),
                falloff: clamp(spd / 16, 0.45, 1.0),
                size: clamp(spd / 12, 0.7, 1.45),
              });
            }
          }
          for (const o of cars) {
            if (o === c || o.def.air) continue;
            const d2 = Math.hypot(o.x - c.x, o.z - c.z);
            if (d2 < 4.2 && Math.abs((o.bxPhys ? o.bxPhys.y : (o.y || 0)) - bp.y) < 2.2) {
              const nx = (o.x - c.x) / (d2 || 1), nz = (o.z - c.z) / (d2 || 1);
              o.vx = (o.vx || 0) + nx * spd * 0.48;
              o.vz = (o.vz || 0) + nz * spd * 0.48;
              c.vx *= 0.65; c.vz *= 0.65;
              sparks((o.x + c.x) * 0.5, bp.y + 0.7, (o.z + c.z) * 0.5, 14, 0, 0, 5);
              if (spd > 11 && !o.dead) hurtCar(o, spd * 2.1, true);
            }
          }
        }

        /* Trail embers & smoke off flying blasted cars */
        if (bp.embers > 0) {
          bp.embers -= dt;
          if (Math.random() < dt * 18) puff('smoke', c.x, bp.y + 0.9, c.z, 1, 0.6, 0.45, 0.85, 0.3);
          if (air && Math.random() < dt * 14) puff('fire', c.x, bp.y + 0.7, c.z, 1, 0.4, 0.32, 0.25, 0);
        }

        c.y = bp.y;
        c.mesh.position.set(c.x, bp.y, c.z);
        c.mesh.rotation.order = 'YXZ';
        c.mesh.rotation.set(bp.pitch, c.yaw, bp.roll);
      } else if (c.dead && (Math.abs(bp.roll) > 0.02 || Math.abs(bp.pitch) > 0.02 || bp.y > 0.01)) {
        /* Keep wrecked cars resting at their dramatic landed tilt angle */
        c.y = bp.y;
        c.mesh.position.set(c.x, bp.y, c.z);
        c.mesh.rotation.order = 'YXZ';
        c.mesh.rotation.set(bp.pitch, c.yaw, bp.roll);
      } else {
        delete c.bxPhys;
      }
    }
  }

  /* Step flying articulated ragdolls with independent limb flail, bounces, wall hits & trails */
  function stepBlastRagdolls(dt) {
    for (let i = ragdolls.length - 1; i >= 0; i--) {
      const r = ragdolls[i];
      r.age += dt;
      r.life -= dt;
      if (r.life <= 0) {
        scene.remove(r.mesh);
        ragdolls.splice(i, 1);
        continue;
      }

      if (!r.settled) {
        r.vy -= GRAV * dt;
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.z += r.vz * dt;

        /* Wall rebound */
        const probe = { x: r.x, z: r.z };
        if (collide(probe, 0.48)) {
          r.x = probe.x;
          r.z = probe.z;
          r.vx *= -0.42;
          r.vz *= -0.42;
          r.wx *= 0.65;
          r.wy *= -0.7;
          r.wz *= 0.65;
          puff('smoke', r.x, Math.max(0.4, r.y), r.z, 3, 0.8, 0.25, 0.45, 0.2);
          if (Math.hypot(r.x - P.x, r.z - P.z) < 40) Audio_.noise(0.1, 0.2, 260);
        }

        /* Ground bounce */
        const fl = safeFloorY(r.x, r.z) + 0.26;
        if (r.y <= fl) {
          r.y = fl;
          if (r.vy < -2.6) {
            const impact = -r.vy;
            r.vy = impact * (r.bounces < 2 ? 0.42 : 0.24);
            r.bounces++;
            r.vx *= 0.72;
            r.vz *= 0.72;
            r.wx *= 0.62;
            r.wy *= 0.58;
            r.wz *= 0.62;
            r.armVel[0] += rand(-9, 9);
            r.armVel[1] += rand(-9, 9);
            r.legVel[0] += rand(-8, 8);
            r.legVel[1] += rand(-8, 8);
            puff('smoke', r.x, fl, r.z, r.heavy ? 4 : 2, 1.1, 0.24, 0.45, 0.15);
            if (r.heavy && r.bounces <= 2) {
              dropSkid(r.x, r.z, Math.atan2(r.vx, r.vz), 0.58);
            }
            if (Math.hypot(r.x - P.x, r.z - P.z) < 34) {
              Audio_.noise(0.08, clamp(impact / 22, 0.08, 0.26), 190);
            }
          } else {
            r.vy = 0;
            const drag = Math.exp(-dt * 4.8);
            r.vx *= drag;
            r.vz *= drag;
            r.wx *= Math.exp(-dt * 5.2);
            r.wy *= Math.exp(-dt * 5.2);
            r.wz *= Math.exp(-dt * 5.2);
            if (Math.hypot(r.vx, r.vz) < 0.35 && Math.hypot(r.wx, r.wy, r.wz) < 0.35 && r.age > 0.55) {
              r.settled = true;
            }
          }
        }

        /* Quaternion 3D body tumble */
        const angSpd = Math.hypot(r.wx, r.wy, r.wz);
        if (angSpd > 0.01) {
          _vA.set(r.wx / angSpd, r.wy / angSpd, r.wz / angSpd);
          _qA.setFromAxisAngle(_vA, angSpd * dt);
          r.q.premultiply(_qA).normalize();
        }
        if (r.settled) {
          /* Gently flatten onto back/side when completely stopped */
          _qB.setFromAxisAngle(Y_AXIS, Math.atan2(r.vx || 0.2, r.vz || 0.2));
          _qC.setFromEuler(new T.Euler(-Math.PI / 2, 0, rand(-0.4, 0.4)));
          _qB.multiply(_qC);
          r.q.slerp(_qB, 0.35);
        }

        /* Independent wildly flailing spring-damped limbs */
        const flail = Math.min(1, (Math.hypot(r.vx, r.vz) + Math.abs(r.vy)) / 10);
        for (let k = 0; k < 2; k++) {
          r.armAng[k] += r.armVel[k] * dt;
          r.armVel[k] *= Math.exp(-dt * (r.y > fl + 0.1 ? 0.5 : 4.0));
          r.armVel[k] += (Math.sin(r.age * 16 + k * 2.5) * 20 * flail - r.armAng[k] * 12) * dt;
          r.legAng[k] += r.legVel[k] * dt;
          r.legVel[k] *= Math.exp(-dt * (r.y > fl + 0.1 ? 0.5 : 4.0));
          r.legVel[k] += (Math.cos(r.age * 15 + k * 2.2) * 16 * flail - r.legAng[k] * 12) * dt;
          if (r.mesh.arms && r.mesh.arms[k]) {
            r.mesh.arms[k].rotation.set(r.armAng[k], 0, r.armOut[k] * (0.65 + 0.5 * flail));
          }
          if (r.mesh.legs && r.mesh.legs[k]) {
            r.mesh.legs[k].rotation.set(r.legAng[k], 0, r.legOut[k] * (0.65 + 0.5 * flail));
          }
        }

        /* Scorched smoke / ember trail for big/fiery blasts */
        if (r.embers > 0) {
          r.embers -= dt;
          r.trailT -= dt;
          if (r.trailT <= 0) {
            r.trailT = 0.065;
            puff('smoke', r.x, r.y + 0.1, r.z, 1, 0.2, 0.22, 0.5, 0.2);
            if (r.y > fl + 0.6 && Math.random() < 0.65) {
              puff('fire', r.x, r.y, r.z, 1, 0.14, 0.18, 0.16, 0);
            }
          }
        }

        r.mesh.position.set(r.x, r.y, r.z);
        r.mesh.quaternion.copy(r.q);
      } else if (r.life < 1.2) {
        /* Smooth sink away at end of lifetime */
        r.mesh.position.y -= dt * 0.4;
      }
    }
  }

  function stepDebris(dt) {
    for (let i = debris.length - 1; i >= 0; i--) {
      const d = debris[i];
      d.life -= dt;
      if (d.life <= 0) {
        scene.remove(d.m);
        debris.splice(i, 1);
        continue;
      }
      d.vy -= GRAV * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      const fl = safeFloorY(d.x, d.z) + 0.14;
      if (d.y <= fl) {
        d.y = fl;
        if (d.vy < -2.2) {
          d.vy = -d.vy * 0.44;
          d.vx *= 0.72; d.vz *= 0.72;
          d.rx *= 0.65; d.ry *= 0.65; d.rz *= 0.65;
          d.bounces++;
        } else {
          d.vy = 0;
          d.vx *= Math.exp(-dt * 5);
          d.vz *= Math.exp(-dt * 5);
          d.rx *= Math.exp(-dt * 6);
          d.ry *= Math.exp(-dt * 6);
          d.rz *= Math.exp(-dt * 6);
        }
      }
      d.m.position.set(d.x, d.y, d.z);
      d.m.rotation.x += d.rx * dt;
      d.m.rotation.y += d.ry * dt;
      d.m.rotation.z += d.rz * dt;
    }

    for (let i = skids.length - 1; i >= 0; i--) {
      skids[i].t -= dt;
      if (skids[i].t <= 0) {
        scene.remove(skids[i].m);
        skids.splice(i, 1);
      }
    }
  }

  function stepBlastQueue(dt) {
    for (let i = blastQueue.length - 1; i >= 0; i--) {
      const q = blastQueue[i];
      q.t -= dt;
      if (q.t > 0) continue;
      blastQueue.splice(i, 1);
      if (q.kind === 'car') {
        if (q.c && cars.includes(q.c)) applyCarBlastImpulse(q.c, q.spec, 1.0);
      } else if (q.kind === 'ped') {
        if (q.p && q.p.mesh && peds.includes(q.p)) spawnBlastRagdollFromPed(q.p, q.spec);
      }
    }
  }

  /* Hook updateCars so blasted cars' 3D airborne/bounce/tilt overrides driveCar's flat reset */
  const _updateCarsBR = updateCars;
  updateCars = dt => {
    _updateCarsBR(dt);
    stepBlastedCars(dt);
  };

  /* Hook tick to step shockwave queue, articulated ragdolls & debris */
  const _tickBR = tick;
  tick = raw => {
    const dt = Math.min(0.05, Math.max(0.001, raw || 0.016));
    _tickBR(raw);
    stepBlastQueue(dt);
    stepBlastRagdolls(dt);
    stepDebris(dt);
  };

  window.__blastRagdoll = {
    get ragdollCount() { return ragdolls.length; },
    get debrisCount() { return debris.length; },
    get airborneCars() { return cars.filter(c => c.bxPhys && c.bxPhys.active).length; },
    trigger: (x, y, z, r = 10, p = 320) => triggerBlastPhysics(x, y, z, r, p, null),
  };
}
