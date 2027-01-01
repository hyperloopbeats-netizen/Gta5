/* =====================================================================
   POLICE GO IN AFTER YOU, AND THEIR TACTICS CHANGE WITH THEIR NUMBERS
   - Buildings: hide inside a shop, office or flat while wanted and the
     police follow you in a few seconds later (more of them at higher
     stars, in SWAT gear from four stars). They climb the stairs after
     you. Leave and they come back out with you.
   - Your home: during a siege the police breach the front door after a
     short while and hunt you room to room, up and down the stairs.
   - Officers on foot run (normally) to cover behind cars, tuck in behind
     the car on the side away from you and lean out at the end that has a
     clear line of fire, at most two to a car.
   - Tactics change with how many police are out, and the current plan
     shows in the police panel:
       up to 3 units   PURSUE    cover close to the chase, call for backup
       4 to 8 units    CONTAIN   cover on two flanks
       9 to 15 units   ENCIRCLE  cover spread all round you
       16 or more      ASSAULT   SWAT and the command post lead the pushes
   ===================================================================== */
try {
  const PU = () => window.__policeUpgrade || {};
  const SW = () => window.__swatCommand || null;
  const navyM = mat(0x15171c);
  const officerIn = (x, z, y, swat) => {
    const p = { x, z, y, cop: true, hp: swat ? 180 : 110, flee: 0, dead: 0, yaw: 0, cool: rand(.5, 1.2), life: 999, inside: true, breach: true, gear: swat ? 'mg' : undefined };
    p.mesh = person(swat ? 0x15171c : 0x2a4fa0, swat ? 0x1c2030 : 0x151b30, swat ? 0x15171c : 0x151b30);
    if (swat) { box(.46, .2, .44, navyM, 0, 2.08, 0, p.mesh); if (p.mesh.arms) p.mesh.arms[1].add(box(.1, .14, .8, navyM, 0, -.62, .28)); }
    p.mesh.position.set(x, y, z); collide(p, .4); peds.push(p); return p;
  };
  const brief = t => { say('Dispatch', t); if (window.__comicPolice) window.__comicPolice.speak(t); };

  /* ---------- 1. shops, offices and flats (the inside rooms of engine12) ---------- */
  const bld = { t: 0, team: [], in: false };
  const floorAtIn = (x, z, was) => {
    const lx = x - IX, lz = z - IZ;
    if (lx < STAIR.x1 && lz > STAIR.z0 - .1 && lz < STAIR.z1 + .1) return clamp((STAIR.z1 - lz) / 8, 0, 1) * 4;
    return was > 2 ? 4 : 0;
  };
  function stepBuilding(dt) {
    const inside = typeof INNER !== 'undefined' && INNER.on && Math.abs(P.z - IZ) < 40;
    if (!inside || !wanted) {
      if (bld.team.length) { for (const p of bld.team) if (peds.includes(p)) removePed(p); bld.team = []; if (wanted && !inside) { const la = window.__lawArsenal; if (la && la.track && la.track.lkp) { la.track.lkp.x = P.x; la.track.lkp.z = P.z; } } }
      bld.t = 0; bld.in = false; return;
    }
    bld.t += dt;
    if (!bld.in && bld.t > (wanted >= 3 ? 4 : 7)) {
      bld.in = true;
      const n = Math.min(6, 1 + wanted), swat = wanted >= 4;
      for (let k = 0; k < n; k++) bld.team.push(officerIn(IX + (k - n / 2) * .9, IZ + 7.6 + (k % 2) * .6, 0, swat));
      if (SFX.door) SFX.door(); if (window.__comicPolice) window.__comicPolice.pop('BAM', IX, 2.6, IZ + 7, 1);
      brief(swat ? 'SWAT, clear the building!' : 'Officers entering the building. Go, go!');
      banner('', 'Police are coming in after you', '#ff6b7a', 2);
    }
    const pf = (P.y || 0) > 2 ? 4 : 0;
    for (const p of bld.team) {
      if (p.dead || !peds.includes(p)) continue;
      const cf = (p.y || 0) > 2 ? 4 : 0;
      /* another floor: go by the stairs (bottom at the +z end, top at the -z end) */
      let tx = P.x, tz = P.z;
      const sx = IX + (STAIR.x0 + STAIR.x1) / 2;
      if (cf !== pf) { const bottom = { x: sx, z: IZ + STAIR.z1 + .6 }, top = { x: sx, z: IZ + STAIR.z0 - .6 }; const onS = p.x - IX < STAIR.x1 && p.z - IZ > STAIR.z0 - .1 && p.z - IZ < STAIR.z1 + .1; const goal = onS ? (pf > cf ? top : bottom) : (cf === 0 ? bottom : top); tx = goal.x; tz = goal.z; }
      const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
      if (d > (cf === pf ? 3 : .2)) { const s = Math.min(d, 3.8 * dt); p.x += dx / d * s; p.z += dz / d * s; collide(p, .35); }
      p.y = floorAtIn(p.x, p.z, p.y || 0);
      p.flee = 0; p.yaw = Math.atan2(P.x - p.x, P.z - p.z);
      if (p.mesh) { p.mesh.position.set(p.x, p.y, p.z); p.mesh.rotation.y = p.yaw; }
    }
  }

  /* ---------- 2. your home ---------- */
  const home = { t: 0, team: [], on: false };
  function stepHome(dt) {
    const siege = !!PU().siege, inside = typeof inHouseAt === 'function' ? inHouseAt(P) : (typeof inHouse === 'function' && inHouse());
    if (!wanted || !siege) { if (home.team.length) { home.team = home.team.filter(p => peds.includes(p)); for (const p of home.team) p.breach = false; home.team = []; } home.t = 0; home.on = false; return; }
    home.t += dt;
    if (!home.on && inside && home.t > (wanted >= 3 ? 12 : 20)) {
      home.on = true;
      const n = Math.min(5, 1 + wanted), swat = wanted >= 3;
      for (let k = 0; k < n; k++) { const p = officerIn(HM.cx + (k - n / 2) * .8, HM.z0 - 3.2 - (k % 2) * .8, 0, swat); p.inside = false; p.route = null; p.ri = 0; p.rT = 0; home.team.push(p); }
      if (SFX.door) SFX.door(); if (window.__comicPolice) window.__comicPolice.pop('WHAM', HM.cx, 3, HM.z0, 1.2);
      brief('Breach, breach, breach! Clear the house!');
      banner('', 'Police are breaching your front door', '#ff6b7a', 2.2);
    }
    for (const p of home.team) {
      if (p.dead || !peds.includes(p)) continue;
      /* a fresh route through the door and the stairs every second (the same planner Lucia uses) */
      if ((p.rT -= dt) <= 0 && typeof planHomeRoute15 === 'function') { p.rT = 1; p.route = planHomeRoute15({ x: p.x, y: p.y || 0, z: p.z }, { x: P.x, y: P.y || 0, z: P.z }); p.ri = 0; }
      const pts = p.route || [{ x: P.x, y: P.y || 0, z: P.z }];
      let wp = pts[Math.min(p.ri, pts.length - 1)];
      const sameFloor = Math.abs((p.y || 0) - (P.y || 0)) < 1.2;
      if (sameFloor && inHouseAt(p) === inHouseAt(P) && Math.hypot(P.x - p.x, P.z - p.z) < 6) wp = { x: P.x, y: P.y || 0, z: P.z };
      const dx = wp.x - p.x, dz = wp.z - p.z, d = Math.hypot(dx, dz);
      const stop = wp.x === P.x && wp.z === P.z ? 2.4 : .3;
      if (d > stop) { const s = Math.min(d, 3.6 * dt); p.x += dx / d * s; p.z += dz / d * s; }
      else if (p.ri < pts.length - 1) p.ri++;
      /* floor height: the stairs by the left wall, or the floor it is on */
      if (typeof onStairs15 === 'function' && inHouseAt(p) && onStairs15(p.x, p.z)) p.y = lerp(p.y || 0, stairYAt15(p.z), Math.min(1, dt * 8));
      else if (!inHouseAt(p)) p.y = 0;
      else if (wp.y !== undefined && Math.abs((p.y || 0) - wp.y) > 2 && !onStairs15(p.x, p.z)) p.y = p.y || 0;
      p.flee = 0; p.yaw = Math.atan2(P.x - p.x, P.z - p.z);
      if (p.mesh) { p.mesh.position.set(p.x, p.y || 0, p.z); p.mesh.rotation.y = p.yaw; }
    }
  }

  /* ---------- 3. tactics by numbers ---------- */
  const tac = { mode: 'PURSUE', slots: new Map(), t: 0 };
  const MODES = [[3, 'PURSUE'], [8, 'CONTAIN'], [15, 'ENCIRCLE'], [1e9, 'ASSAULT']];
  function stepTactics(dt) {
    if (!wanted || state !== 'play') { tac.mode = 'PURSUE'; tac.slots.clear(); return; }
    if ((tac.t -= dt) <= 0) {
      tac.t = 1;
      const cops = peds.filter(p => p.cop && !p.dead).length, pc = cars.filter(c => c.type === 'police' && !c.dead).length, air = (PU().choppers || []).length;
      const units = cops + pc + air * 2 + (SW() ? SW().teams.length * 2 : 0);
      const mode = MODES.find(([n]) => units <= n)[1];
      if (mode !== tac.mode) { tac.mode = mode; say('Dispatch', { PURSUE: 'All units, pursue and call it in.', CONTAIN: 'Units, take the flanks. Contain the suspect.', ENCIRCLE: 'Set a perimeter. Surround the suspect and tighten it.', ASSAULT: 'Tactical teams lead. All units, assault on my mark.' }[mode]); }
    }
    /* officers on foot (not SWAT, breach teams or roadblock cover) run to cover behind cars and
       pick a spot with a clear line of fire; with more units they spread to more sides */
    const free = peds.filter(p => p.cop && !p.dead && !p.swat && !p.breach && !p.siegeCover && Math.abs(p.x - P.x) < 70 && Math.abs(p.z - P.z) < 70);
    const taken = new Map();
    for (const p of free) {
      const cv = p.cover;
      if (cv && (cv.car.dead || !cars.includes(cv.car) || Math.hypot(cv.car.x - cv.cx, cv.car.z - cv.cz) > 1.5 || (p.coverT -= dt) <= 0)) p.cover = null;
      if (!p.cover && (p.coverPick = (p.coverPick || 0) - dt) <= 0) { p.coverPick = .8; p.cover = pickCarCover(p, taken); if (p.cover) p.coverT = rand(8, 14); }
      if (!p.cover) continue;
      const c = p.cover; taken.set(c.car, (taken.get(c.car) || 0) + 1);
      /* lean out to the corner that can see you, or stay tucked in behind the car */
      const canSee = lineOk(c.x, c.z), tx = canSee ? c.x : c.px, tz = canSee ? c.z : c.pz;
      const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
      let sp = 0;
      if (d > .35) { sp = d > 3 ? 4.3 : 2.2; const st = Math.min(d, sp * dt); p.x += dx / d * st; p.z += dz / d * st; collide(p, .4); }
      p.flee = 0; p.yaw = Math.atan2(P.x - p.x, P.z - p.z);
      if (p.mesh) {
        p.mesh.position.set(p.x, d < .6 && !canSee ? -.3 : 0, p.z); p.mesh.rotation.y = d > 3 ? Math.atan2(dx, dz) : p.yaw;
        if (window.__runAnim) window.__runAnim(p, sp, dt, d < 3);
        if (d < 3 && p.mesh.arms) p.mesh.arms[1].rotation.x = -1.5;
      }
    }
  }
  const lineOk = (x, z) => { const dx = P.x - x, dz = P.z - z, d = Math.hypot(dx, dz) || 1; return rayWorld({ x, y: 1.3, z }, { x: dx / d, y: 0, z: dz / d }, d) >= d - .6 && !cars.some(o => o !== P.car && !o.dead && Math.abs(o.x - x) < 30 && (() => { const qx = o.x - x, qz = o.z - z, t = (qx * dx + qz * dz) / d; return t > 1.5 && t < d - 1 && Math.abs(qx * dz - qz * dx) / d < o.def.w / 2; })()); };
  function pickCarCover(p, taken) {
    let best = null, bs = -1e9;
    const spread = tac.mode === 'PURSUE' ? 0 : tac.mode === 'CONTAIN' ? 1 : 2;
    const sides = peds.filter(q => q.cop && !q.dead && q.cover && q !== p).map(q => Math.atan2(q.cover.x - P.x, q.cover.z - P.z));
    for (const c of cars) {
      if (c === P.car || c.dead || (taken.get(c) || 0) >= 2) continue;
      const dP = Math.hypot(c.x - P.x, c.z - P.z); if (dP < 7 || dP > 34) continue;
      const dMe = Math.hypot(c.x - p.x, c.z - p.z); if (dMe > 30) continue;
      /* behind the car: the side away from you; the peek spot is its end that can see you */
      const ux = (c.x - P.x) / dP, uz = (c.z - P.z) / dP, off = c.def.w / 2 + .8, fx = Math.sin(c.yaw) * (c.def.l / 2 + .5), fz = Math.cos(c.yaw) * (c.def.l / 2 + .5);
      const hx = c.x + ux * off, hz = c.z + uz * off;
      const ends = [[c.x + fx + ux * .6, c.z + fz + uz * .6], [c.x - fx + ux * .6, c.z - fz + uz * .6]];
      const peek = ends.find(([x, z]) => lineOk(x, z)); if (!peek) continue;
      const a = Math.atan2(hx - P.x, hz - P.z), near_ = sides.length ? Math.min(...sides.map(s => Math.abs(angDiff(s, a)))) : Math.PI;
      const v = 30 - Math.abs(dP - 16) - dMe * .6 + near_ * 6 * spread + (c.type === 'police' ? 3 : 0);
      if (v > bs) { bs = v; best = { car: c, cx: c.x, cz: c.z, x: peek[0], z: peek[1], px: hx, pz: hz }; }
    }
    return best;
  }
  /* the plan shows under the police panel */
  const line = document.createElement('b'); line.style.cssText = 'display:none;font:800 9px/1.2 var(--fl,sans-serif);letter-spacing:.08em;color:#8be2ff';
  let lT = 0;
  function stepHud(dt) {
    if ((lT -= dt) > 0) return; lT = .4;
    const panel = document.getElementById('la-dispatch'); if (panel && line.parentNode !== panel) panel.appendChild(line);
    const extra = bld.in ? ' · OFFICERS INSIDE' : home.on ? ' · BREACHING HOME' : '';
    line.textContent = wanted ? `TACTIC: ${tac.mode}${extra}` : ''; line.style.display = wanted ? 'block' : 'none';
  }

  const stepAll = FXM.guard('police breach', dt => { stepBuilding(dt); stepHome(dt); stepTactics(dt); stepHud(dt); });
  const _tickPB = tick;
  tick = dt => { _tickPB(dt); if (state === 'play') stepAll(Math.min(dt, .05)); };
  window.__policeBreach = { bld, home, tac };
} catch (e) { console.error('police-breach: this feature failed to start and is off', e); }
