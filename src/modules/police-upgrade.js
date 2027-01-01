/* =====================================================================
   POLICE UPGRADE
   Builds on law-arsenal.js (its waves, tracking and property siege):
   - Waves follow FXM.wavePlan: more cars, foot squads that flank from
     several sides, barricades, and a gear upgrade on every 5th wave:
     wave 5 machine guns, 10 grenades, 15 rocket launchers, 20 police
     gunship helicopters. Officers show the gun they carry.
   - Tracking anywhere: when no car can reach you (beach, hills, yards,
     indoors, off the road grid), foot officers are sent straight to
     your last known position, and a gunship keeps you in its light.
   - Barricades: striped barriers, cones and a spike strip across the
     road ahead of you, with officers behind them. Ram them and they
     break; drive over the strip and your tyres go.
   - House siege: barricades go up around your home's lot while you are
     wanted inside it, and officers fire at the house itself (walls and
     glass take damage, see home-damage.js), with grenades and rockets
     from the upgraded waves.
   - Officers on foot see cars coming and jump out of the way.
   ===================================================================== */
try {
  const LA = window.__lawArsenal; if (!LA) { console.warn('police upgrade: law arsenal missing'); }
  const track = LA ? LA.track : { tdWave: 0, lkp: { x: 0, z: 0 } };
  const near = (o, r) => Math.abs(o.x - P.x) < r && Math.abs(o.z - P.z) < r;
  const vol = (x, z, range = 110) => clamp(1 - Math.hypot(x - P.x, z - P.z) / range, 0, 1);
  let plan = FXM.wavePlan(1), lastWave = 0, officerN = 0;

  /* ---------- police explosions: hurt you, your car and your house, not their own ---------- */
  function copBlast(x, y, z, r, power) {
    puff('fire', x, y + .5, z, 26, r * 1.1, .8, .6); puff('smoke', x, y + 1, z, 12, r * .5, 1.3, 1.8); sparks(x, y + .4, z, 90, 0, 0, 12); flashAt(x, y + 1, z, 220);
    if (y < 1.5) scorch(x, z);
    shockwave(x, y, z, r);
    SFX.boom(clamp(1.1 - Math.hypot(x - P.x, z - P.z) / 120, 0, 1.1), panOf(x, z));
    shake = Math.max(shake, clamp(1.2 - Math.hypot(x - P.x, z - P.z) / 30, 0, 1));
    const d0 = Math.hypot(x - P.x, z - P.z);
    if (P.car) { if (Math.hypot(P.car.x - x, P.car.z - z) < r + 1.5) { hurtCar(P.car, power * .8); damageAt(P.car, .5, x, z); } }
    else if (d0 < r && Math.abs(P.y - y) < 4) hurt(power * .55 * (1 - d0 / r));
    for (const c of cars) if (c !== P.car && !c.dead && c.type !== 'police' && Math.hypot(c.x - x, c.z - z) < r) hurtCar(c, power * .6);
    panic(x, z, 40);
    if (window.__wallDamage) window.__wallDamage.blastWalls(x, y, z, r, power / 60);
    if (window.__homeDamage) window.__homeDamage.blast(x, y, z, r, power);
  }

  /* ---------- projectiles: grenades lob, rockets fly straight ---------- */
  const shots = [];
  const grenadeG = new T.SphereGeometry(.13, 8, 6), rocketG = gbox(.14, .14, .7);
  const olive = mat(0x3f4a34, { roughness: .6 }), flameM = new T.MeshBasicMaterial({ color: 0xffb040, toneMapped: false });
  function lob(from, tx, ty, tz) {
    if (window.__policeHold) return;             /* a negotiation break: no one throws (modules/swat-command.js) */
    const m = new T.Mesh(grenadeG, olive); m.position.copy(from); scene.add(m);
    const dx = tx - from.x, dz = tz - from.z, d = Math.hypot(dx, dz), tFly = clamp(d / 14, .6, 1.5);
    shots.push({ kind: 'grenade', m, vx: dx / tFly, vy: (ty - from.y) / tFly + 9 * tFly * .5 * 1.1, vz: dz / tFly, fuse: tFly + .7 });
    SFX.osc(.12 * vol(from.x, from.z), .12, 'triangle', 900, 500);
  }
  function rocket(from, tx, ty, tz) {
    if (window.__policeHold) return;
    const m = new T.Mesh(rocketG, olive); m.position.copy(from); scene.add(m);
    const f = new T.Mesh(new T.SphereGeometry(.14, 6, 4), flameM); f.position.z = -.4; m.add(f);
    const d = new T.Vector3(tx - from.x, ty - from.y, tz - from.z).normalize();
    m.lookAt(from.clone().add(d));
    shots.push({ kind: 'rocket', m, vx: d.x * 46, vy: d.y * 46, vz: d.z * 46, fuse: 4 });
    SFX.gun(9, .7 * vol(from.x, from.z));
  }
  function stepShots(dt) {
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i], p = s.m.position;
      s.fuse -= dt;
      if (s.kind === 'grenade') {
        s.vy -= 16 * dt; p.x += s.vx * dt; p.y += s.vy * dt; p.z += s.vz * dt;
        if (p.y < .15) { p.y = .15; s.vy = -s.vy * .3; s.vx *= .5; s.vz *= .5; }
        if (collide(p, .15)) { s.vx *= -.4; s.vz *= -.4; }
        if (s.fuse <= 0) { copBlast(p.x, p.y, p.z, 6.5, 70); scene.remove(s.m); shots.splice(i, 1); }
      } else {
        const step = Math.hypot(s.vx, s.vy, s.vz) * dt, dir = { x: s.vx * dt / step, y: s.vy * dt / step, z: s.vz * dt / step };
        const hit = rayWorld(p, dir, step);
        p.x += s.vx * dt; p.y += s.vy * dt; p.z += s.vz * dt;
        if (Math.random() < .8) puff('smoke', p.x, p.y, p.z, 1, .15, .25, .7, .2);
        const meHit = Math.hypot(p.x - P.x, p.z - P.z) < (P.car ? 2.4 : 1.2) && Math.abs(p.y - (P.y + 1)) < 2;
        if (hit < step || p.y < .2 || meHit || s.fuse <= 0) { copBlast(p.x, Math.max(.3, p.y), p.z, 7.5, 95); scene.remove(s.m); shots.splice(i, 1); }
      }
    }
  }

  /* ---------- geared officers ---------- */
  const GEAR_GUN = { mg: 8, grenade: 1, rocket: 9 };
  function equip(p) {
    p.gearSet = true;
    const g = FXM.officerGear(plan, officerN++);
    p.gear = g;
    if (g !== 'pistol') { p.weapon = GEAR_GUN[g]; if (p.mesh && typeof arm === 'function') arm(p.mesh, GEAR_GUN[g]); }
    if (g === 'mg') p.hp += 40;
    p.gearCool = rand(1.5, 3);
  }
  function officerFire(p, dt) {
    if (!p.gear || p.gear === 'pistol' || !wanted || state !== 'play') return;
    const d = dist(p, P);
    if (d > 70) return;
    if (p.gear === 'mg') p.cool = Math.max(p.cool, .5);          /* the gunner does not fire the pistol as well */
    if (p.burst > 0) {
      if ((p.burstT -= dt) > 0) return;
      p.burstT = .085; p.burst--;
      const o = new T.Vector3(p.x + Math.sin(p.yaw) * .9, 1.4, p.z + Math.cos(p.yaw) * .9), spread = .03 + d * .0012;
      const to = new T.Vector3(P.x + rand(-spread, spread) * d, (P.y || 0) + 1.1 + rand(-.3, .3), P.z + rand(-spread, spread) * d);
      bullet(o, to.sub(o).normalize(), 90, 11, p);
      SFX.gun(8, .85 * vol(p.x, p.z));
      if (window.__gunVisuals) window.__gunVisuals.npcMuzzle(o.x, o.y, o.z, 0xff5ab8, 1);
      return;
    }
    if ((p.gearCool -= dt) > 0) return;
    const see = d < 2 || rayWorld({ x: p.x, y: 1.5, z: p.z }, { x: (P.x - p.x) / d, y: 0, z: (P.z - p.z) / d }, d) >= d - .8;
    const at = new T.Vector3(p.x, 1.6, p.z);
    if (p.gear === 'mg' && see) { p.burst = 6 + (Math.random() * 4 | 0); p.burstT = 0; p.gearCool = rand(1.4, 2.4); }
    else if (p.gear === 'grenade' && d > 7 && d < 32) { lob(at, P.x + rand(-1.5, 1.5), 0, P.z + rand(-1.5, 1.5)); p.gearCool = rand(6, 9); say('Officer', pick(['Frag out!', 'Grenade!'])); }
    else if (p.gear === 'rocket' && see && d > 10) { rocket(at, P.x, (P.y || 0) + 1, P.z); p.gearCool = rand(8, 12); }
    else p.gearCool = rand(.8, 1.6);
  }

  /* ---------- officers jump out of the way of cars ---------- */
  function dodgeCars(p, dt) {
    if (p.dodgeT > 0) {
      p.dodgeT -= dt;
      p.x += p.dodgeX * 7.5 * dt; p.z += p.dodgeZ * 7.5 * dt; collide(p, .4);
      if (p.mesh) { p.mesh.position.x = p.x; p.mesh.position.z = p.z; p.mesh.rotation.z = Math.sin((1 - p.dodgeT / .45) * Math.PI) * .9 * (p.dodgeSide || 1); }
      if (p.dodgeT <= 0 && p.mesh) p.mesh.rotation.z = 0;
      return;
    }
    for (const c of cars) {
      if (c.dead || (c.y || 0) > 1.5 || Math.abs(c.x - p.x) > 30 || Math.abs(c.z - p.z) > 30) continue;
      const dg = FXM.dodge(p.x, p.z, c.x, c.z, c.vx, c.vz, c.def.w / 2 + .4);
      if (dg && dg.t < .9) {
        p.dodgeT = .45; p.dodgeX = dg.x; p.dodgeZ = dg.z; p.dodgeSide = Math.sign(dg.x * Math.cos(p.yaw || 0) - dg.z * Math.sin(p.yaw || 0)) || 1;
        if (Math.random() < .3) say('Officer', pick(['Whoa!', 'Look out!', 'He is trying to run us down!']));
        break;
      }
    }
  }

  /* ---------- barricades ---------- */
  const stripeTex = canvasTex(128, 32, g => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f4f4f4' : '#d7263d'; g.beginPath(); g.moveTo(i * 20 - 10, 32); g.lineTo(i * 20 + 10, 0); g.lineTo(i * 20 + 30, 0); g.lineTo(i * 20 + 10, 32); g.fill(); } });
  stripeTex.wrapS = T.RepeatWrapping;
  const boardM = new T.MeshStandardMaterial({ map: stripeTex, roughness: .6 }), legM = mat(0xe8e8e8, { roughness: .7 }), coneM = mat(0xff6a1a, { roughness: .55 }), spikeM = mat(0x2a2c30, { roughness: .4, metalness: .7 });
  const lampM = new T.MeshBasicMaterial({ color: 0xffb020, toneMapped: false });
  const coneG = new T.ConeGeometry(.22, .7, 10).translate(0, .35, 0);
  const barricades = [];
  function buildBarrier(x, z, yaw, width) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; scene.add(g);
    const b = box(width, .32, .08, boardM, 0, .9, 0, g); b.material = boardM;
    box(width, .2, .06, boardM, 0, .45, 0, g);
    for (const s of [-1, 1]) { const l = box(.07, 1.1, .5, legM, s * (width / 2 - .2), .55, 0, g); l.rotation.x = .12; }
    const lamps = [-1, 1].map(s => box(.14, .14, .14, lampM, s * (width / 2 - .25), 1.15, 0, g));
    return { g, lamps };
  }
  /* a barricade across a road at (x, z), facing yaw (the way traffic arrives) */
  function placeBarricade(x, z, yaw, opts = {}) {
    const across = yaw + Math.PI / 2, w = opts.width || 9, parts = [];
    const segs = Math.max(2, Math.round(w / 3));
    for (let k = 0; k < segs; k++) {
      const u = (k - (segs - 1) / 2) * (w / segs), bx = x + Math.sin(across) * u, bz = z + Math.cos(across) * u;
      const v = buildBarrier(bx, bz, yaw + Math.PI / 2, w / segs - .3);
      addCollider(bx - .8, bx + .8, bz - .8, bz + .8, 1.2);
      parts.push({ ...v, x: bx, z: bz, col: colliders[colliders.length - 1], hp: 1 });
    }
    const cones = [];
    for (let k = 0; k < 4; k++) { const u = (k - 1.5) * (w / 4), m = new T.Mesh(coneG, coneM); m.position.set(x + Math.sin(across) * u - Math.sin(yaw) * 2.2, 0, z + Math.cos(across) * u - Math.cos(yaw) * 2.2); scene.add(m); cones.push(m); }
    let strip = null;
    if (opts.spikes !== false) {
      strip = new T.Group(); strip.position.set(x - Math.sin(yaw) * 7, .03, z - Math.cos(yaw) * 7); strip.rotation.y = yaw + Math.PI / 2; scene.add(strip);
      box(w * .7, .04, .35, spikeM, 0, 0, 0, strip);
      for (let k = 0; k < 14; k++) box(.05, .12, .05, spikeM, (k / 13 - .5) * w * .68, .07, 0, strip);
    }
    const bar = { x, z, yaw, w, parts, cones, strip, t: 0, home: !!opts.home };
    barricades.push(bar);
    if (!opts.home) for (let k = 0; k < 2; k++) { const s = spawnCop(x - Math.sin(yaw) * 1.6 + Math.sin(across) * (k ? 2 : -2), z - Math.cos(yaw) * 1.6 + Math.cos(across) * (k ? 2 : -2)); if (s) s.barricade = bar; }
    return bar;
  }
  function removeBarricade(bar) {
    for (const p of bar.parts) { scene.remove(p.g); if (p.col) removeCollider(p.col); }
    for (const m of bar.cones) scene.remove(m);
    if (bar.strip) scene.remove(bar.strip);
    barricades.splice(barricades.indexOf(bar), 1);
  }
  function smashPart(p, vx, vz) {
    p.hp = 0; scene.remove(p.g); if (p.col) { removeCollider(p.col); p.col = null; }
    const W = window.__wallDamage;
    if (W) for (let k = 0; k < 10; k++) W.chunk(p.x, rand(.4, 1.1), p.z, vx * rand(.3, .8) + rand(-3, 3), rand(2, 6), vz * rand(.3, .8) + rand(-3, 3), rand(.1, .3), k % 2 ? 0xf4f4f4 : 0xd7263d, 0);
    SFX.thud(.6 * vol(p.x, p.z)); Audio_.noise(.25, .4 * vol(p.x, p.z), 1200);
  }
  function stepBarricades(dt) {
    const blink = Math.sin(performance.now() * .012) > 0;
    for (let i = barricades.length - 1; i >= 0; i--) {
      const bar = barricades[i];
      bar.t += dt;
      for (const p of bar.parts) for (const l of p.lamps) l.visible = blink;
      /* any car that rams a barrier breaks it */
      for (const c of cars) {
        const sp = Math.hypot(c.vx, c.vz); if (sp < 6 || c.dead) continue;
        for (const p of bar.parts) if (p.hp > 0 && Math.abs(c.x - p.x) < 2.4 && Math.abs(c.z - p.z) < 2.4) { smashPart(p, c.vx, c.vz); c.vx *= .82; c.vz *= .82; hurtCar(c, 4); }
      }
      /* the spike strip takes your tyres */
      if (bar.strip && P.car && !P.car.def.air) {
        const lx = (P.car.x - bar.strip.position.x) * Math.cos(bar.yaw) - (P.car.z - bar.strip.position.z) * Math.sin(bar.yaw), lz = (P.car.x - bar.strip.position.x) * Math.sin(bar.yaw) + (P.car.z - bar.strip.position.z) * Math.cos(bar.yaw);
        if (Math.abs(lx) < bar.w * .36 && Math.abs(lz) < 1.2 && !bar.spiked) { bar.spiked = true; for (let k = 0; k < 4; k++) blowTyre(P.car, k); banner('SPIKE STRIP', 'Your tyres are shredded', '#ff6b7a', 2); }
      }
      const far = Math.hypot(bar.x - P.x, bar.z - P.z) > 170;
      if (!wanted || (far && !bar.home) || (bar.home && !siege) || bar.t > 150) removeBarricade(bar);
    }
  }
  function roadblockAhead() {
    if (!LA || !P.car || P.car.def.air || Math.abs(speedOf(P.car)) < 9) return false;
    if (barricades.filter(b => !b.home).length >= plan.barricades) return false;
    const sp = LA.findCopSpawn(60, 115);
    if (!sp) return false;
    const fx = Math.sin(P.car.yaw), fz = Math.cos(P.car.yaw), ahead = ((sp.x - P.x) * fx + (sp.z - P.z) * fz) / Math.max(1, Math.hypot(sp.x - P.x, sp.z - P.z));
    if (ahead < .5) return false;
    placeBarricade(sp.x, sp.z, sp.yaw, { width: 10 });
    say('Dispatch', pick(['Roadblock is up ahead of the suspect.', 'Spike strip deployed. Box them in.']));
    return true;
  }

  /* ---------- house siege: barricades around the lot and fire at the house ---------- */
  let siege = false;
  const homeSpots = () => {
    if (typeof HM === 'undefined' || !HM.lot) return [];
    const L = HM.lot;
    return [
      [HM.cx - 6, L.z0 - 6.5, 0], [HM.cx + 6, L.z0 - 6.5, 0], [HM.cx + 18, L.z0 - 6.5, 0],
      [L.x0 - 4, HM.cz - 6, Math.PI / 2], [L.x0 - 4, HM.cz + 8, Math.PI / 2],
      [L.x1 + 4, HM.cz - 6, -Math.PI / 2], [L.x1 + 4, HM.cz + 8, -Math.PI / 2],
    ];
  };
  function startSiege() {
    siege = true;
    for (const [x, z, yaw] of homeSpots()) if (!collide({ x, z }, 1.2)) placeBarricade(x, z, yaw, { width: 6, spikes: false, home: true });
    banner('HOUSE SURROUNDED', 'Police barricades around your home', '#ff6b7a', 2.6);
    say('Dispatch', 'All units: suspect is inside the residence. Barricades up, open fire on the house.');
  }
  function siegeFire(dt) {
    if (!siege || typeof HM === 'undefined' || window.__policeHold) return;
    const spots = homeSpots();
    let k = 0;
    for (const p of peds) {
      if (!p.cop || p.dead) continue;
      k++;
      /* the extra officers take the side barricades, so the house is surrounded */
      if (k > 4 && !p.sideCover && spots.length > 3) { const s = spots[3 + (k % 4)]; p.siegeCover = { x: s[0] + (s[2] > 0 ? -1.8 : 1.8), z: s[1], role: 'fence' }; p.sideCover = true; }
      if ((p.houseCool = (p.houseCool ?? rand(.5, 1.5)) - dt) > 0) continue;
      p.houseCool = p.gear === 'mg' ? rand(.15, .3) : rand(.9, 1.6);
      if (Math.hypot(p.x - HM.cx, p.z - HM.cz) > 70) continue;
      /* aim at the wall or window nearest the player, at the player's floor */
      const tx = clamp(P.x + rand(-3, 3), HM.x0, HM.x1), tz = clamp(P.z + rand(-3, 3), HM.z0, HM.z1), ty = (P.y > 3 ? 5.5 : 1.6) + rand(-.6, .8);
      const o = new T.Vector3(p.x + Math.sin(p.yaw) * .6, 1.35, p.z + Math.cos(p.yaw) * .6), d = new T.Vector3(tx, ty, tz).sub(o).normalize();
      bullet(o, d, 80, p.gear === 'mg' ? 14 : 24, p);
      SFX.gun(p.gear === 'mg' ? 8 : 1, .8 * vol(p.x, p.z));
      if (window.__gunVisuals) window.__gunVisuals.npcMuzzle(o.x, o.y, o.z, 0x6ab8ff, .9);
      if (p.gear === 'grenade' && Math.random() < .12) lob(new T.Vector3(p.x, 1.6, p.z), tx, 0, tz);
      if (p.gear === 'rocket' && Math.random() < .08) rocket(new T.Vector3(p.x, 1.6, p.z), tx, ty, tz);
    }
  }

  /* ---------- gunships ---------- */
  const choppers = [];
  const shipM = mat(0x141a2a, { roughness: .35, metalness: .5 }), whiteM = mat(0xf2f2f2, { roughness: .5 }), glassM2 = mat(0x2a3a4a, { roughness: .1, metalness: .6 });
  const redL = new T.MeshBasicMaterial({ color: 0xff2020, toneMapped: false }), blueL = new T.MeshBasicMaterial({ color: 0x2050ff, toneMapped: false });
  const beamM = new T.MeshBasicMaterial({ color: 0xdfeaff, transparent: true, opacity: .09, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending });
  function gunship() {
    const g = new T.Group();
    box(1.8, 1.5, 3.8, shipM, 0, 0, 0, g); box(1.82, .3, 3.2, whiteM, 0, -.2, 0, g); box(1.5, .9, 1.2, glassM2, 0, .1, 1.9, g);
    box(.4, .4, 3.4, shipM, 0, .25, -3.3, g); box(.1, 1, .8, shipM, 0, .7, -4.9, g);
    for (const s of [-1, 1]) { box(.12, .12, 3.2, shipM, s * .95, -1.05, 0, g); box(.9, .12, .4, shipM, s * 1.3, -.2, .2, g); box(.2, .2, .9, shipM, s * 1.7, -.3, .4, g); }
    const rotor = box(9.5, .06, .32, mat(0x0c0d10), 0, 1.05, 0, g), rotor2 = box(9.5, .06, .32, mat(0x0c0d10), 0, 1.05, 0, g); rotor2.rotation.y = Math.PI / 2;
    const tail = box(.06, 1.6, .2, mat(0x0c0d10), .2, .7, -4.9, g);
    const lr = box(.2, .12, .2, redL, -.5, .8, 0, g), lb = box(.2, .12, .2, blueL, .5, .8, 0, g);
    const cone = new T.Mesh(new T.ConeGeometry(4.5, 30, 16, 1, true), beamM); cone.position.y = -15.5; g.add(cone);
    const light = choppers.length === 0 && high() ? new T.SpotLight(0xe8f0ff, 60, 60, .22, .5, 1.2) : null;
    if (light) { g.add(light); light.position.set(0, -1, .5); light.target.position.set(0, -30, 0); g.add(light.target); }
    scene.add(g);
    return { g, rotor, rotor2, tail, lr, lb, cone };
  }
  function launchChopper() {
    const a = rand(6.3), s = gunship();
    s.g.position.set(P.x + Math.cos(a) * 160, 45, P.z + Math.sin(a) * 160);
    const c = { ...s, cop: true, gear: 'minigun', hp: 420, ang: a, r: rand(22, 30), h: rand(26, 34), cool: rand(2, 3), burst: 0, burstT: 0, rk: rand(6, 9), dying: 0, vy: 0, spin: 0 };
    choppers.push(c);
    banner('POLICE GUNSHIP', 'Air unit with a machine gun is on you', '#ff6b7a', 2.4);
    say('Air unit', 'Gunship on station. Engaging suspect.');
  }
  function killChopper(c) {
    c.dying = 4; c.vy = 0; c.spin = rand(2, 4) * (Math.random() < .5 ? -1 : 1);
    SFX.boom(.8 * vol(c.g.position.x, c.g.position.z), panOf(c.g.position.x, c.g.position.z));
    puff('fire', c.g.position.x, c.g.position.y, c.g.position.z, 20, 2, .8, .6);
    track.tdWaveKills = (track.tdWaveKills || 0) + 2;
    addHeat(1.2);
    banner('GUNSHIP DOWN', '', '#3fe0c5', 2);
  }
  function stepChoppers(dt) {
    for (let i = choppers.length - 1; i >= 0; i--) {
      const c = choppers[i], g = c.g, p = g.position;
      c.rotor.rotation.y += dt * 30; c.rotor2.rotation.y += dt * 30; c.tail.rotation.x += dt * 40;
      const blink = Math.sin(performance.now() * .014) > 0; c.lr.visible = blink; c.lb.visible = !blink;
      if (c.dying > 0) {
        c.dying -= dt; c.vy -= 14 * dt; p.y += c.vy * dt; g.rotation.y += c.spin * dt; g.rotation.z += dt * .6;
        if (Math.random() < .9) puff('smoke', p.x, p.y, p.z, 1, .8, 1, 1.6);
        if (p.y < 1 || c.dying <= 0) { copBlast(p.x, 0, p.z, 9, 90); scene.remove(g); choppers.splice(i, 1); }
        continue;
      }
      if (!wanted) { p.y += dt * 8; p.x += dt * 20; if (p.y > 80) { scene.remove(g); choppers.splice(i, 1); } continue; }
      c.ang += dt * .22;
      const tx = P.x + Math.cos(c.ang) * c.r, tz = P.z + Math.sin(c.ang) * c.r, k = Math.min(1, dt * .8);
      p.x += (tx - p.x) * k; p.z += (tz - p.z) * k; p.y += (c.h + Math.sin(performance.now() / 900) - p.y) * k;
      g.rotation.y = Math.atan2(P.x - p.x, P.z - p.z); g.rotation.x = .12;
      c.cone.lookAt(P.x, 0, P.z); c.cone.rotateX(-Math.PI / 2);
      if (Math.hypot(p.x - P.x, p.z - P.z) < 45) { unseen = 0; track.lkp.x = P.x; track.lkp.z = P.z; }
      if (state !== 'play') continue;
      if (window.__policeHold) continue;
      if (c.burst > 0) {
        if ((c.burstT -= dt) <= 0) {
          c.burstT = .07; c.burst--;
          const o = new T.Vector3(p.x, p.y - 1.2, p.z), to = new T.Vector3(P.x + rand(-1.6, 1.6), (P.y || 0) + 1, P.z + rand(-1.6, 1.6));
          bullet(o, to.sub(o).normalize(), 140, 10, c);
          SFX.gun(16, .9 * vol(p.x, p.z, 140));
        }
      } else if ((c.cool -= dt * (window.__lawPush ? 2.6 : 1)) <= 0) { c.burst = 10; c.cool = rand(2.6, 3.8); }
      if ((c.rk -= dt) <= 0 && plan.wave >= 25) { c.rk = rand(7, 10); rocket(new T.Vector3(p.x, p.y - 1.5, p.z), P.x, (P.y || 0) + .5, P.z); }
    }
  }
  /* your bullets can bring a gunship down */
  const _bulletPU = bullet;
  bullet = (o, d, range, dmg, from, visualFrom) => {
    const h = _bulletPU(o, d, range, dmg, from, visualFrom);
    if (from === 'me' && choppers.length) chopperHit(o, d, range, dmg, h);
    return h;
  };
  const chopperHit = FXM.guard('gunship hit', (o, d, range, dmg, h) => {
    {
      const reach = h ? h.t : range;
      for (const c of choppers) {
        if (c.dying > 0) continue;
        const p = c.g.position, vx = p.x - o.x, vy = p.y - o.y, vz = p.z - o.z, along = vx * d.x + vy * d.y + vz * d.z;
        if (along < 0 || along > reach + 3) continue;
        if (vx * vx + vy * vy + vz * vz - along * along < 2.6 * 2.6) {
          c.hp -= dmg; sparks(p.x, p.y, p.z, 10, -d.x * 4, -d.z * 4, 4); SFX.osc(.2, .05, 'square', 1800, 900);
          if (c.hp <= 0) killChopper(c);
          break;
        }
      }
    }
  });

  /* ---------- tracking anywhere: foot officers go where cars cannot ---------- */
  let footT = 0, noCarT = 0;
  function footSquad(n) {
    let made = 0;
    for (let k = 0; k < 24 && made < n; k++) {
      const a = (k / n) * Math.PI * 2 + rand(-.4, .4), r = rand(28, 44), x = track.lkp.x + Math.cos(a) * r, z = track.lkp.z + Math.sin(a) * r;
      if (z > EDGE + 36 || Math.abs(x) > XW - 4 || collide({ x, z }, .6)) continue;
      const p = spawnCop(x, z); if (p) { p.life = 60; p.hunter = true; made++; }
    }
    return made;
  }
  function stepTracking(dt) {
    const police = cars.filter(c => c.type === 'police' && c.ai && !c.dead && Math.hypot(c.x - P.x, c.z - P.z) < 120);
    noCarT = police.length ? 0 : noCarT + dt;
    const offRoad = typeof onRoad === 'function' && !onRoad(P.x, P.z) && (typeof onAnyRoad10 !== 'function' || !onAnyRoad10(P.x, P.z, 8));
    const hunters = peds.filter(p => p.cop && !p.dead && p.hunter).length;
    /* extra foot squads only when a wave plan asks for them (waves are cars and SWAT units now) */
    if (plan.footCops > 0 && (footT -= dt) <= 0 && (noCarT > 5 || (offRoad && !P.car)) && hunters < plan.footCops + 2) {
      footT = 9;
      if (footSquad(Math.max(2, Math.min(4, plan.footCops))) && unseen < 20) say('Dispatch', 'Units on foot, converging on the last known position.');
    }
    /* foot hunters keep moving on the last known position even when they lose sight */
    for (const p of peds) if (p.hunter && !p.dead && unseen > 2) {
      const dx = track.lkp.x - p.x, dz = track.lkp.z - p.z, d = Math.hypot(dx, dz);
      if (d > 3) { p.x += dx / d * 3.8 * dt; p.z += dz / d * 3.8 * dt; collide(p, .4); }
    }
  }

  /* ---------- wave changes ---------- */
  function onWave(w) {
    const prevTier = plan.tier;
    plan = FXM.wavePlan(w); officerN = 0;
    if (plan.tier > prevTier && plan.tier > 0) {
      const what = ['', 'Officers now carry machine guns', 'Bazookas are out', 'Grenades are in play', 'Police gunships are in the air'][plan.tier];
      banner(`WAVE ${w} · GEAR UPGRADE`, what, '#ff6b7a', 3);
      say('Dispatch', `Wave ${w}: authorising heavier weapons.`);
    }
    if (plan.footCops && w > 1) footSquad(Math.min(4, plan.footCops));
    for (let k = choppers.filter(c => !c.dying).length; k < plan.choppers; k++) launchChopper();
  }

  /* ---------- wiring ---------- */
  const _updatePedsPU = updatePeds;
  const copsStep = FXM.guard('police officers', dt => {
    for (const p of peds) {
      if (!p.cop || p.dead) continue;
      if (!p.gearSet) equip(p);
      officerFire(p, dt);
      dodgeCars(p, dt);
    }
  });
  updatePeds = dt => {
    _updatePedsPU(dt);
    if (state === 'play') copsStep(dt);
  };
  let blockT = 0;
  const _tickPU = tick;
  const policeStep = FXM.guard('police upgrade', raw => {
    const dt = Math.min(.05, Math.max(.001, raw || .016));
    if (state !== 'play' && state !== 'down') return;
    const w = wanted ? Math.max(1, track.tdWave || 1) : 0;
    if (w && w !== lastWave) onWave(w);
    lastWave = w;
    if (!wanted) { plan = FXM.wavePlan(1); if (siege) siege = false; }
    stepShots(dt); stepBarricades(dt); stepChoppers(dt);
    if (!wanted) return;
    const home = typeof inHouse === 'function' && inHouse();
    if (home && !siege) startSiege(); else if (!home && siege && !(LA && near({ x: HM.cx, z: HM.cz }, 30))) siege = false;
    siegeFire(dt);
    stepTracking(dt);
    if ((blockT -= dt) <= 0) { blockT = roadblockAhead() ? 14 : 3; }
  });
  tick = raw => { _tickPU(raw); policeStep(raw); };

  window.__policeUpgrade = { get plan() { return plan; }, barricades, choppers, placeBarricade, launchChopper, copBlast, get siege() { return siege; } };
} catch (e) { console.error('police-upgrade: this feature failed to start and is off', e); }
