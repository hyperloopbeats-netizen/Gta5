/* =================================================================
   FX MATH: the numbers behind the gun, wall damage, police wave,
   home repair and path smoothing upgrades. Plain functions with no
   game state or three.js, tested in tests/fx-math.test.js.
   ================================================================= */
const FXM = (() => {
  /* weapon index (WEAPONS[0..16]) -> class */
  const CLASS = ['fist', 'pistol', 'smg', 'shotgun', 'rifle', 'magnum', 'sniper', 'shotgun', 'mg', 'launcher', 'grenade', 'smg', 'shotgun', 'rifle', 'dmr', 'anti', 'minigun'];
  const weaponClass = i => CLASS[i] || 'pistol';

  /* tracer colour, thickness, speed (m/s) and how long the bright head is, per class */
  const TRACERS = {
    fist: null,
    pistol: { color: 0xffd36b, width: .8, speed: 210, head: 6 },
    magnum: { color: 0xffa23a, width: 1.15, speed: 240, head: 8 },
    smg: { color: 0xff7a2f, width: .7, speed: 200, head: 5 },
    shotgun: { color: 0xff4a3a, width: .65, speed: 180, head: 4 },
    rifle: { color: 0x7dff6a, width: 1.1, speed: 260, head: 9 },
    dmr: { color: 0x59f0ff, width: 1.3, speed: 300, head: 11 },
    sniper: { color: 0xbfe8ff, width: 1.7, speed: 360, head: 14 },
    anti: { color: 0xffffff, width: 2.6, speed: 380, head: 18 },
    mg: { color: 0xff46c8, width: 1.35, speed: 240, head: 9 },
    minigun: { color: 0xb070ff, width: 1.2, speed: 250, head: 8 },
    launcher: { color: 0xffb030, width: 2, speed: 90, head: 6 },
    grenade: null,
  };
  const tracerStyle = i => TRACERS[weaponClass(i)] || null;

  /* muzzle blast shape per class: core and outer colour, size, how long it lasts, side vents, a ring, sparks */
  const MUZZLES = {
    pistol: { core: 0xfff6d0, outer: 0xffb040, size: .9, life: .05, vents: 0, ring: false, sparks: 4, light: 2.6 },
    magnum: { core: 0xfff1c0, outer: 0xff7a20, size: 1.35, life: .07, vents: 2, ring: false, sparks: 8, light: 3.6 },
    smg: { core: 0xffe9b0, outer: 0xff8a30, size: .8, life: .04, vents: 0, ring: false, sparks: 3, light: 2.2 },
    shotgun: { core: 0xfff0c8, outer: 0xff5a2a, size: 1.5, life: .08, vents: 0, ring: true, sparks: 14, light: 4.4 },
    rifle: { core: 0xf4ffe0, outer: 0xffb84a, size: 1.15, life: .05, vents: 3, ring: false, sparks: 6, light: 3.2 },
    dmr: { core: 0xeefcff, outer: 0x8ad8ff, size: 1.25, life: .06, vents: 3, ring: false, sparks: 6, light: 3.4 },
    sniper: { core: 0xffffff, outer: 0x9fd8ff, size: 1.7, life: .09, vents: 2, ring: true, sparks: 10, light: 4.8 },
    anti: { core: 0xffffff, outer: 0xffd080, size: 2.4, life: .12, vents: 2, ring: true, sparks: 18, light: 6 },
    mg: { core: 0xffe6f6, outer: 0xff5ab8, size: 1.3, life: .05, vents: 4, ring: false, sparks: 7, light: 3.6 },
    minigun: { core: 0xf2e6ff, outer: 0xa36bff, size: 1.2, life: .04, vents: 6, ring: false, sparks: 5, light: 3.4 },
    launcher: { core: 0xfff3d0, outer: 0xff6a1a, size: 2.2, life: .14, vents: 0, ring: true, sparks: 16, light: 5.5 },
  };
  const muzzleStyle = i => MUZZLES[weaponClass(i)] || null;

  /* a repeatable recoil pattern: the n-th shot of a string climbs, then sways left and right, scaled by the gun */
  const KICK = { pistol: [.012, .004], magnum: [.03, .006], smg: [.006, .006], shotgun: [.035, .008], rifle: [.009, .005], dmr: [.016, .004], sniper: [.045, .004], anti: [.07, .01], mg: [.008, .009], minigun: [.004, .007], launcher: [.05, .01] };
  function recoilKick(cls, n, aiming) {
    const k = KICK[cls]; if (!k) return { pitch: 0, yaw: 0 };
    const climb = k[0] * (1 + Math.min(n, 8) * .08), sway = k[1] * Math.sin(n * 1.7) * Math.min(1, n / 3);
    const a = aiming ? .62 : 1;
    return { pitch: climb * a, yaw: sway * a };
  }

  /* wall damage. The energy of one hit grows with damage and pellets; a spot that keeps getting hit heats up,
     and a hot spot throws more pieces, bigger pieces and more dust, up to a cap */
  const hitEnergy = (dmg, pellets = 1) => Math.max(.2, Math.min(6, (dmg * Math.sqrt(Math.max(1, pellets))) / 30));
  const spotHeat = (heat, energy) => Math.min(12, heat + energy);
  const coolSpot = (heat, dt) => Math.max(0, heat - dt * (.8 + heat * .22));
  function spotEmission(heat) {
    const h = Math.max(0, Math.min(12, heat));
    return {
      chunks: Math.round(2 + h * 2.4),          // pieces thrown per hit
      size: .05 + h * .018,                     // piece size in metres
      dust: Math.round(1 + h * .9),             // dust puffs per hit
      drip: h > 2.5 ? (h - 2.5) * 5 : 0,        // pieces per second that keep falling out of a hot spot
      crater: .35 + Math.min(1.6, h * .14),     // crater decal size
    };
  }
  function blastDebris(radius, power) {
    const e = Math.max(0, radius) * Math.max(.2, power || 1);
    return { chunks: Math.min(90, Math.round(14 + e * 4.5)), size: Math.min(.9, .12 + e * .025), dust: Math.min(40, Math.round(6 + e * 1.6)), reach: 3 + e * .5 };
  }

  /* police waves. Every 5th wave upgrades the gear: 5 machine guns, 10 grenades, 15 rockets, 20 gunships */
  const GEAR = ['pistol', 'mg', 'rocket', 'grenade', 'chopper'];   /* wave 5 machine guns, 10 bazookas, 15 grenades, 20 gunships */
  const gearTier = wave => Math.max(0, Math.min(4, Math.floor(Math.max(0, wave) / 5)));
  function wavePlan(wave) {
    const w = Math.max(1, wave | 0), tier = gearTier(w);
    const gear = GEAR.slice(1, tier + 1);
    return {
      wave: w, tier, gear,
      /* wave 1 is one car, wave 2 two, then up to four; every fifth wave adds a SWAT unit */
      cars: Math.min(4, w),
      units: Math.min(3, Math.floor(w / 5)),
      footCops: 0,
      /* of every ten officers, how many carry each upgrade */
      mgShare: tier >= 1 ? Math.min(4, 2 + (w - 5) * .3) : 0,
      rocketShare: tier >= 2 ? Math.min(3, 1 + (w - 10) * .25) : 0,
      grenadeShare: tier >= 3 ? Math.min(4, 1.5 + (w - 15) * .3) : 0,
      choppers: tier >= 4 ? Math.min(3, 1 + Math.floor((w - 20) / 5)) : 0,
      barricades: Math.min(5, Math.floor(w / 2)),
      breather: 14,
    };
  }

  function officerGear(plan, n) {
    const slot = n % 10;
    const a = plan.rocketShare, b = a + plan.grenadeShare, c = b + plan.mgShare;
    if (slot < Math.round(a)) return 'rocket';
    if (slot < Math.round(b)) return 'grenade';
    if (slot < Math.round(c)) return 'mg';
    return 'pistol';
  }

  /* a car coming at a person on foot: how soon it reaches them (s) and which way to step, or null if it misses */
  function dodge(px, pz, cx, cz, vx, vz, half = 1.6) {
    const sp2 = vx * vx + vz * vz; if (sp2 < 9) return null;
    const rx = px - cx, rz = pz - cz, t = (rx * vx + rz * vz) / sp2;
    if (t < 0 || t > 2.2) return null;
    const mx = rx - vx * t, mz = rz - vz * t, miss = Math.hypot(mx, mz);
    if (miss > half + .9) return null;
    const sp = Math.sqrt(sp2); let sx = -vz / sp, sz = vx / sp;
    if (mx * sx + mz * sz < 0) { sx = -sx; sz = -sz; }
    return { t, x: sx, z: sz, urgency: 1 - t / 2.2 };
  }

  /* home repair: glass costs by the pane, walls by how damaged they are; nothing to pay when nothing is broken */
  function repairCost(panels) {
    let cost = 0;
    for (const p of panels) {
      const d = Math.max(0, Math.min(1, 1 - p.hp / p.max));
      if (d <= .02) continue;
      cost += p.kind === 'glass' ? (p.hp <= 0 ? 120 : 45) : Math.round(30 + d * 110);
    }
    return Math.round(cost / 5) * 5;
  }
  /* damage state a panel shows: 0 fine, 1 chipped or cracked, 2 badly damaged, 3 broken through */
  const panelStage = (hp, max) => hp <= 0 ? 3 : hp < max * .4 ? 2 : hp < max * .85 ? 1 : 0;

  /* smooth paths. A quadratic Bezier and the corner it turns through */
  function bez(p0, p1, p2, t) {
    const u = 1 - t;
    return { x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x, z: u * u * p0.z + 2 * u * t * p1.z + t * t * p2.z };
  }
  /* the corner of two lanes: lane A through a along (ax, az), lane B through b along (bx, bz); null when parallel */
  function laneCorner(a, ax, az, b, bx, bz) {
    const den = ax * bz - az * bx; if (Math.abs(den) < 1e-6) return null;
    const t = ((b.x - a.x) * bz - (b.z - a.z) * bx) / den;
    return { x: a.x + ax * t, z: a.z + az * t };
  }
  /* the nearest point on the curve to (x, z), as t, searched in steps */
  function nearestT(p0, p1, p2, x, z, from = 0) {
    let best = from, bd = Infinity;
    for (let k = 0; k <= 16; k++) { const t = from + (1 - from) * k / 16, q = bez(p0, p1, p2, t), d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < bd) { bd = d; best = t; } }
    return best;
  }
  /* a walker's target near a corner: blend the corner with the next one so they round it instead of pivoting */
  function roundCorner(px, pz, c, next, r = 2.6) {
    const d = Math.hypot(c.x - px, c.z - pz); if (d >= r) return c;
    const k = 1 - d / r;
    return { x: c.x + (next.x - c.x) * k * .55, z: c.z + (next.z - c.z) * k * .55 };
  }
  /* cruise speed for a turn of `angle` radians */
  const turnSpeed = (angle, cruise = 11) => Math.max(4.2, cruise * (1 - Math.min(1, Math.abs(angle) / Math.PI) * .62));
  /* a following speed that eases off with the gap instead of slamming to a stop */
  const followSpeed = (gap, want, stop = 4.5) => gap <= stop ? 0 : Math.min(want, (gap - stop) * 1.3);

  /* runs f, but if it throws it is reported and, after a few failures, switched off, so one broken feature
     cannot stop the game's frame loop */
  function guard(name, f, tries = 4) {
    let fails = 0;
    return (...a) => {
      if (fails >= tries) return undefined;
      try { return f(...a); } catch (e) { fails++; if (typeof console !== 'undefined') console.error(`${name} failed${fails >= tries ? ' and is now off' : ''}:`, e); return undefined; }
    };
  }

  return {
    guard,
    weaponClass, tracerStyle, muzzleStyle, recoilKick, TRACERS, MUZZLES,
    hitEnergy, spotHeat, coolSpot, spotEmission, blastDebris,
    gearTier, wavePlan, officerGear, dodge,
    repairCost, panelStage,
    bez, laneCorner, nearestT, roundCorner, turnSpeed, followSpeed,
  };
})();
