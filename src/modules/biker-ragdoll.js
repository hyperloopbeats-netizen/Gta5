/* ================================================================================
   BIKER & BIKE RAGDOLL PHYSICS:
   When a cyclist or motorcycle/bicycle rider is struck by a car, bullet, blast,
   or melee punch, both the rider's body AND the bicycle/bike launch into
   independent 3D ragdoll physics — tumbling, spinning, bouncing off the road,
   wheels free-spinning, arms/legs flailing, then settling cleanly on the ground.
   Zero extra PointLights; capped pools keep frame times silky smooth.
   ================================================================================ */
{
  const MAX_BODY_RAGS = 16;
  const MAX_BIKE_RAGS = 16;
  const bodyRags = [];
  const bikeRags = [];
  const respawnQueue = [];

  /* Shared geometries for ragdoll rider parts & detached bicycle parts */
  const bTorsoGeo = new T.BoxGeometry(0.42, 0.56, 0.24);
  const bHeadGeo = new T.SphereGeometry(0.135, 10, 8);
  const bHairGeo = new T.SphereGeometry(0.145, 10, 6, 0, Math.PI * 2, 0, 1.55);
  const bLimbGeo = new T.BoxGeometry(0.13, 0.52, 0.13);
  const bShoeGeo = new T.BoxGeometry(0.12, 0.08, 0.22);

  const bkBarGeo = new T.CylinderGeometry(0.022, 0.022, 0.56, 6).rotateZ(Math.PI / 2);
  const bkTubeGeo = new T.CylinderGeometry(0.026, 0.026, 0.92, 6).rotateX(Math.PI / 2);
  const bkForkGeo = new T.CylinderGeometry(0.024, 0.024, 0.62, 6);
  const bkSeatGeo = new T.BoxGeometry(0.14, 0.055, 0.26);
  const bkWheelGeo = new T.TorusGeometry(0.34, 0.036, 7, 18).rotateY(Math.PI / 2);
  const bkSpokeGeo = new T.CylinderGeometry(0.012, 0.012, 0.64, 4);

  const brShoeM = new T.MeshStandardMaterial({ color: 0x16181e, roughness: 0.85 });
  const brTyreM = new T.MeshStandardMaterial({ color: 0x181a1e, roughness: 0.92 });
  const brMetalM = new T.MeshStandardMaterial({ color: 0x2c3038, metalness: 0.6, roughness: 0.38 });

  function makeRagdollBodyMesh(q) {
    const g = new T.Group();
    const shirtM = new T.MeshStandardMaterial({ color: q.tone || 0x324f63, roughness: 0.82 });
    const pantsM = new T.MeshStandardMaterial({ color: q.pants || 0x222a3a, roughness: 0.88 });
    const skinM = new T.MeshStandardMaterial({ color: q.skin || 0xc98d68, roughness: 0.78 });
    const hairM = new T.MeshStandardMaterial({ color: q.hair || 0x2e1e14, roughness: 0.86 });
    const mats = [shirtM, pantsM, skinM, hairM];

    const torso = new T.Mesh(bTorsoGeo, shirtM);
    torso.position.y = 0;
    torso.castShadow = save.vfxQ !== 'low';
    g.add(torso);

    const head = new T.Mesh(bHeadGeo, skinM);
    head.position.set(0, 0.42, 0.02);
    g.add(head);

    const hair = new T.Mesh(bHairGeo, hairM);
    hair.position.set(0, 0.45, 0.0);
    g.add(hair);

    const arms = [-1, 1].map(s => {
      const pv = new T.Group();
      pv.position.set(s * 0.27, 0.24, 0);
      const m = new T.Mesh(bLimbGeo, shirtM);
      m.position.y = -0.22;
      pv.add(m);
      g.add(pv);
      return pv;
    });

    const legs = [-1, 1].map(s => {
      const pv = new T.Group();
      pv.position.set(s * 0.12, -0.28, 0);
      const m = new T.Mesh(bLimbGeo, pantsM);
      m.position.y = -0.25;
      pv.add(m);
      const sh = new T.Mesh(bShoeGeo, brShoeM);
      sh.position.set(0, -0.5, 0.04);
      pv.add(sh);
      g.add(pv);
      return pv;
    });

    g.arms = arms;
    g.legs = legs;
    g.userData.dyn = true;
    g.userData.noStream = true;
    g.userData.ragMats = mats;
    return g;
  }

  function makeRagdollBikeMesh(paintHex, isMotor = false) {
    const g = new T.Group();
    const frameM = new T.MeshStandardMaterial({ color: paintHex || 0x2b3c4f, metalness: isMotor ? 0.6 : 0.42, roughness: 0.34 });
    const scale = isMotor ? 1.28 : 1.0;

    const top = new T.Mesh(bkTubeGeo, frameM);
    top.position.set(0, 0.36 * scale, 0);
    g.add(top);

    const down = new T.Mesh(bkTubeGeo, frameM);
    down.position.set(0, 0.16 * scale, 0.06);
    down.rotation.x = 0.48;
    down.scale.set(1, 1, 0.85);
    g.add(down);

    const fork = new T.Mesh(bkForkGeo, isMotor ? brMetalM : frameM);
    fork.position.set(0, 0.24 * scale, 0.44 * scale);
    fork.rotation.x = -0.26;
    g.add(fork);

    const bar = new T.Mesh(bkBarGeo, brMetalM);
    bar.position.set(0, 0.56 * scale, 0.36 * scale);
    g.add(bar);

    const seat = new T.Mesh(bkSeatGeo, brTyreM);
    seat.position.set(0, 0.44 * scale, -0.24 * scale);
    if (isMotor) seat.scale.set(1.4, 1.8, 1.9);
    g.add(seat);

    const wheels = [-0.54 * scale, 0.54 * scale].map(z => {
      const wg = new T.Group();
      wg.position.set(0, -0.02, z);
      const t = new T.Mesh(bkWheelGeo, brTyreM);
      if (isMotor) t.scale.set(2.2, 1.02, 1.02);
      wg.add(t);
      const sp1 = new T.Mesh(bkSpokeGeo, brMetalM);
      const sp2 = new T.Mesh(bkSpokeGeo, brMetalM);
      sp2.rotation.x = Math.PI / 2;
      wg.add(sp1, sp2);
      g.add(wg);
      return wg;
    });

    g.wheels = wheels;
    g.userData.dyn = true;
    g.userData.noStream = true;
    g.userData.ragMats = [frameM];
    return g;
  }

  function disposeRagGroup(g) {
    scene.remove(g);
    if (g.userData && g.userData.ragMats) {
      for (const m of g.userData.ragMats) if (m && m.dispose) m.dispose();
    }
  }

  function spawnBikerRagdoll(x, y, z, yaw, impX, impY, impZ, look, isMotor = false) {
    while (bodyRags.length >= MAX_BODY_RAGS) disposeRagGroup(bodyRags.shift().g);
    while (bikeRags.length >= MAX_BIKE_RAGS) disposeRagGroup(bikeRags.shift().g);

    const sp = Math.hypot(impX, impZ);
    const nx = sp > 0.1 ? impX / sp : Math.sin(yaw);
    const nz = sp > 0.1 ? impZ / sp : Math.cos(yaw);

    // 1. Rider body ragdoll — flies slightly higher & tumbles independently
    const bg = makeRagdollBodyMesh(look);
    bg.position.set(x, Math.max(1.05, y + 1.1), z);
    bg.rotation.set(0, yaw, 0);
    scene.add(bg);
    bodyRags.push({
      g: bg,
      x, y: bg.position.y, z,
      vx: impX * 0.92 + rand(-1.8, 1.8),
      vy: Math.max(3.6, impY + rand(1.4, 3.8)),
      vz: impZ * 0.92 + rand(-1.8, 1.8),
      rx: rand(-0.4, 0.4), ry: yaw, rz: rand(-0.4, 0.4),
      vrx: rand(-7.5, 7.5), vry: rand(-4.5, 4.5), vrz: rand(-7.5, 7.5),
      t: 0, life: 11.5, grounded: false, bounced: false,
      flail: rand(0, 6.28),
    });

    // 2. Detached bike ragdoll — kicks out slightly sideways, end-over-end tumble + wheel spin
    const kg = makeRagdollBikeMesh(look.paint, isMotor);
    kg.position.set(x + nz * 0.25, Math.max(0.45, y + 0.45), z - nx * 0.25);
    kg.rotation.set(0, yaw, 0);
    scene.add(kg);
    bikeRags.push({
      g: kg,
      x: kg.position.x, y: kg.position.y, z: kg.position.z,
      vx: impX * 0.72 + nz * rand(-2.8, 2.8) + rand(-1.2, 1.2),
      vy: Math.max(2.6, impY * 0.78 + rand(0.9, 2.8)),
      vz: impZ * 0.72 - nx * rand(-2.8, 2.8) + rand(-1.2, 1.2),
      rx: 0, ry: yaw, rz: rand(-0.3, 0.3),
      vrx: rand(-6.5, 6.5), vry: rand(-5.2, 5.2), vrz: rand(-8.2, 8.2),
      wheelSpin: Math.max(12, sp * 2.5),
      t: 0, life: 12.5, bounced: false,
    });

    if (typeof puff === 'function') puff('smoke', x, Math.max(0.2, y + 0.2), z, 6, 1.4, 0.24, 0.5);
    if (typeof sparks === 'function') sparks(x, Math.max(0.4, y + 0.4), z, 10, impX * 0.4, impZ * 0.4, 4);
    if (typeof Audio_ !== 'undefined' && Audio_.noise) Audio_.noise(0.18, 0.36, 220);
  }

  function strikeCyclist(q, impX, impY, impZ, fatal = true) {
    if (!q || q.ragOff) return false;
    q.ragOff = true;
    const x = q.x || 0, z = q.z || 0, yaw = q.yaw || 0;
    spawnBikerRagdoll(x, 0, z, yaw, impX, impY, impZ, {
      tone: q.tone, pants: q.pants, skin: q.skin, hair: q.hair, paint: q.paint,
    }, false);
    if (typeof addHeat === 'function' && fatal) addHeat(0.28);
    if (typeof SFX !== 'undefined' && SFX.scream && typeof loud === 'function') {
      if (SFX.screamAt) SFX.screamAt(x, z, 1.2); else SFX.scream(0.32 * loud(x, z), typeof panOf === 'function' ? panOf(x, z) : 0);
    }
    respawnQueue.push({ q, t: 16 });
    return true;
  }

  function strikeMotorbikeRider(c, impX, impY, impZ) {
    if (!c || c.dead || !c.def || !c.def.bike || c === P.car) return false;
    if (!c.driver || c.riderRagDone) return false;
    c.riderRagDone = true;
    c.driver = null;
    c.ai = null;
    const paint = c.body && c.body.color ? c.body.color.getHex() : 0x2b3c4f;
    spawnBikerRagdoll(c.x, c.y || 0, c.z, c.yaw || 0, impX, impY, impZ, {
      tone: pick([0x2c3645, 0x3d4f3d, 0x5a3638, 0x4c4c52, 0x324f63, 0x6e543e]),
      pants: pick([0x222a3a, 0x2e3138, 0x3c342e, 0x1e2024]),
      skin: pick([0xf2c8a8, 0xe2ad84, 0xc98d68, 0xa86f4c, 0x7d4f33]),
      hair: pick([0x1c1410, 0x2e1e14, 0x4f3522, 0x755233, 0x3b3d42]),
      paint,
    }, c.type !== 'bicycle');
    c.vx *= 0.25;
    c.vz *= 0.25;
    c.dead = true;
    return true;
  }

  /* Update biker body & bike ragdoll physics */
  function stepRagdolls(dt) {
    for (let i = bodyRags.length - 1; i >= 0; i--) {
      const r = bodyRags[i];
      r.t += dt;
      if (r.t >= r.life) { disposeRagGroup(r.g); bodyRags.splice(i, 1); continue; }

      r.vy -= 18 * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.z += r.vz * dt;
      r.rx += r.vrx * dt;
      r.ry += r.vry * dt;
      r.rz += r.vrz * dt;

      const floor = 0.22;
      if (r.y <= floor) {
        r.y = floor;
        if (r.vy < -2.6) {
          r.vy *= -0.34;
          if (!r.bounced) {
            r.bounced = true;
            if (typeof puff === 'function') puff('smoke', r.x, 0.14, r.z, 4, 1.0, 0.22, 0.45);
          }
        } else {
          r.vy = 0;
          r.grounded = true;
          /* settle flat on pavement */
          r.rx = lerp(r.rx, Math.round(r.rx / Math.PI) * Math.PI, Math.min(1, dt * 6));
          r.rz = lerp(r.rz, Math.round(r.rz / Math.PI) * Math.PI + Math.PI / 2, Math.min(1, dt * 5));
        }
        const damp = Math.exp(-dt * 4.4);
        r.vx *= damp;
        r.vz *= damp;
        r.vrx *= Math.exp(-dt * 5.2);
        r.vry *= Math.exp(-dt * 5.2);
        r.vrz *= Math.exp(-dt * 5.2);
      } else {
        r.vx *= Math.exp(-dt * 0.35);
        r.vz *= Math.exp(-dt * 0.35);
      }

      /* flail limbs in the air, relax when settled */
      const sp = Math.hypot(r.vx, r.vz) + Math.abs(r.vy);
      const flAmp = clamp(sp * 0.14, 0, 1.05);
      for (let k = 0; k < 2; k++) {
        const s = Math.sin(r.t * 14 + r.flail + k * 2.5);
        r.g.arms[k].rotation.set(-0.9 * (k ? 1 : 0.4) + s * flAmp, 0, (k ? 0.3 : -0.3) + s * flAmp * 0.45);
        r.g.legs[k].rotation.set(s * flAmp * (k ? -0.65 : 0.65), 0, k ? 0.1 : -0.1);
      }
      r.g.position.set(r.x, r.y, r.z);
      r.g.rotation.set(r.rx, r.ry, r.rz);
    }

    for (let i = bikeRags.length - 1; i >= 0; i--) {
      const r = bikeRags[i];
      r.t += dt;
      if (r.t >= r.life) { disposeRagGroup(r.g); bikeRags.splice(i, 1); continue; }

      r.vy -= 19 * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.z += r.vz * dt;
      r.rx += r.vrx * dt;
      r.ry += r.vry * dt;
      r.rz += r.vrz * dt;

      const floor = 0.24;
      if (r.y <= floor) {
        r.y = floor;
        if (r.vy < -2.4) {
          r.vy *= -0.4;
          if (!r.bounced) {
            r.bounced = true;
            if (typeof sparks === 'function') sparks(r.x, 0.2, r.z, 6, r.vx * 0.3, r.vz * 0.3, 3);
            if (typeof Audio_ !== 'undefined' && Audio_.noise) Audio_.noise(0.11, 0.24, 920);
          }
        } else {
          r.vy = 0;
          /* settle sideways flat on asphalt */
          const targetZ = r.rz >= 0 ? Math.PI / 2 : -Math.PI / 2;
          r.rz = lerp(r.rz, targetZ, Math.min(1, dt * 6.5));
          r.rx = lerp(r.rx, Math.round(r.rx / (Math.PI * 2)) * (Math.PI * 2), Math.min(1, dt * 4));
        }
        const damp = Math.exp(-dt * 3.1);
        r.vx *= damp;
        r.vz *= damp;
        r.vrx *= Math.exp(-dt * 4.2);
        r.vry *= Math.exp(-dt * 4.2);
        r.vrz *= Math.exp(-dt * 4.2);
      }

      /* free-spinning wheels slowly coast to a stop */
      r.wheelSpin *= Math.exp(-dt * 0.9);
      if (r.g.wheels) {
        for (const w of r.g.wheels) w.rotation.x += r.wheelSpin * dt;
      }
      r.g.position.set(r.x, r.y, r.z);
      r.g.rotation.set(r.rx, r.ry, r.rz);
    }

    for (let i = respawnQueue.length - 1; i >= 0; i--) {
      const rq = respawnQueue[i];
      rq.t -= dt;
      if (rq.t <= 0) {
        const q = rq.q;
        const l = q.l;
        q.s = l.a + Math.random() * (l.b - l.a);
        q.ragOff = false;
        respawnQueue.splice(i, 1);
      }
    }
  }

  /* Intercept car vs cyclist impacts (replaces teleporting cyclists with true body+bike ragdolls!) */
  const _updateCycBR = updateCyclists;
  updateCyclists = dt => {
    const cr = Math.min(110, typeof VIEW_TIER !== 'undefined' ? VIEW_TIER.nearR + 20 : 100);
    if (!(typeof VIEW_TIER !== 'undefined' && VIEW_TIER.air && VIEW_TIER.alt > 16)) {
      const vehicles = cars.filter(c => !(c.y > 2) && c.type !== 'bicycle' && Math.abs(c.x - P.x) < cr && Math.abs(c.z - P.z) < cr);
      for (const q of cyclists) {
        if (q.ragOff) continue;
        const l = q.l;
        const off = l.fixed + (l.axis === 'x' ? l.dir : -l.dir) * 2.1;
        const x = typeof q.x === 'number' ? q.x : l.axis === 'x' ? q.s : off;
        const z = typeof q.z === 'number' ? q.z : l.axis === 'x' ? off : q.s;
        if (Math.abs(x - P.x) > cr || Math.abs(z - P.z) > cr) continue;
        for (const c of vehicles) {
          if (Math.abs(c.x - x) > 9 || Math.abs(c.z - z) > 9) continue;
          const sp = Math.hypot(c.vx || 0, c.vz || 0);
          if (sp < 3.5) continue;
          const lz = (x - c.x) * Math.sin(c.yaw) + (z - c.z) * Math.cos(c.yaw);
          const lx = (x - c.x) * Math.cos(c.yaw) - (z - c.z) * Math.sin(c.yaw);
          if (Math.abs(lx) < c.def.w / 2 + 0.45 && Math.abs(lz) < c.def.l / 2 + 0.5) {
            strikeCyclist(q, c.vx * 0.9, clamp(sp * 0.42, 3.2, 8.8), c.vz * 0.9, true);
            if (c === P.car && typeof shake !== 'undefined') shake = Math.max(shake, 0.35);
            c.vx *= 0.86;
            c.vz *= 0.86;
            break;
          }
        }
      }
    }
    _updateCycBR(dt);
  };

  /* Allow bullets to hit cyclists AND launch motorbike/bicycle riders into ragdolls */
  const _bulletBR = bullet;
  bullet = (o, d, range, dmg, from, visualFrom) => {
    const h = _bulletBR(o, d, range, dmg, from, visualFrom);
    if (from === 'me') {
      const maxT = Math.min(range, h ? h.t : range);
      for (const q of cyclists) {
        if (q.ragOff || typeof q.x !== 'number') continue;
        const rx = q.x - o.x, ry = 1.15 - o.y, rz = q.z - o.z;
        const proj = rx * d.x + ry * d.y + rz * d.z;
        if (proj < 0.5 || proj > maxT) continue;
        const px = o.x + d.x * proj - q.x;
        const py = o.y + d.y * proj - 1.15;
        const pz = o.z + d.z * proj - q.z;
        if (px * px + py * py + pz * pz < 0.72 * 0.72) {
          strikeCyclist(q, d.x * (6.5 + dmg * 0.04), clamp(2.8 + dmg * 0.025, 2.8, 6.2), d.z * (6.5 + dmg * 0.04), true);
          if (typeof window.__flashHitmarker === 'function') window.__flashHitmarker(true);
          if (typeof damageNumber === 'function') damageNumber(q.x, 1.85, q.z, Math.round(dmg), true);
          break;
        }
      }
      if (h && h.kind === 'car' && h.c && h.c.def && h.c.def.bike && h.c.driver && h.c !== P.car) {
        strikeMotorbikeRider(h.c, d.x * 7.5 + (h.c.vx || 0) * 0.6, 3.8, d.z * 7.5 + (h.c.vz || 0) * 0.6);
      }
    }
    return h;
  };

  /* Allow explosions to blast cyclists & bike riders into ragdolls */
  const _blastBR = blast;
  blast = (x, y, z, radius, power) => {
    _blastBR(x, y, z, radius, power);
    const rMax = radius * 1.15;
    for (const q of cyclists) {
      if (q.ragOff || typeof q.x !== 'number') continue;
      const dx = q.x - x, dz = q.z - z, d = Math.hypot(dx, dz);
      if (d < rMax) {
        const f = (1 - d / rMax) * 14 + 4;
        const l = d || 1;
        strikeCyclist(q, (dx / l) * f, 5.5 + f * 0.45, (dz / l) * f, true);
      }
    }
    for (const c of cars) {
      if (!c.def || !c.def.bike || !c.driver || c === P.car) continue;
      const dx = c.x - x, dz = c.z - z, d = Math.hypot(dx, dz);
      if (d < rMax) {
        const f = (1 - d / rMax) * 13 + 4;
        const l = d || 1;
        strikeMotorbikeRider(c, (dx / l) * f, 5.2 + f * 0.4, (dz / l) * f);
      }
    }
  };

  /* Allow melee punches on foot to knock cyclists off their bikes into ragdolls */
  const _attackBR = attack;
  attack = () => {
    if (P.weapon === 0 && !P.car && state === 'play') {
      const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
      for (const q of cyclists) {
        if (q.ragOff || typeof q.x !== 'number') continue;
        const dx = q.x - P.x, dz = q.z - P.z, d = Math.hypot(dx, dz);
        if (d < 2.6 && (dx * fx + dz * fz) > -0.2) {
          strikeCyclist(q, fx * 7.2, 3.6, fz * 7.2, true);
          break;
        }
      }
    }
    _attackBR();
  };

  const _tickBR = tick;
  tick = dt => {
    _tickBR(dt);
    if (bodyRags.length || bikeRags.length || respawnQueue.length) {
      stepRagdolls(dt);
    }
  };

  window.__bikerRagdolls = () => ({
    bodies: bodyRags.length,
    bikes: bikeRags.length,
    respawning: respawnQueue.length,
  });
}
