/* =====================================================================
   LUCIA THE COMMANDO (the ATTACK order)
   On ATTACK Lucia no longer runs straight at the nearest enemy. She:
   1. reads the fight: where the enemies are and where you are,
   2. scores cover spots next to walls, cars, barriers and trees around
      the enemies: solid cover between her and them, a clear firing line
      when she leans out, a good range (8 to 20 m), a wide angle from
      yours so the two of you catch them in a crossfire, and a short,
      safe run to get there,
   3. plans the run: straight when the way is open, or around the corner
      of whatever is in the way, sprinting and firing on the move,
   4. fights from cover: crouches, leans out and fires in bursts, ducks
      back, and relocates when an enemy gets an angle on her, when she has
      no target, or after a few bursts, calling out what she is doing.
   ===================================================================== */
try {
  const cm = { mode: 'idle', cover: null, path: [], t: 0, cycles: 0, evalT: 0, peek: 0, callT: 0, ox: 0, oz: 0 };
  const ray = (ax, ay, az, bx, by, bz) => { const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz) || 1; return rayWorld({ x: ax, y: ay, z: az }, { x: dx / L, y: dy / L, z: dz / L }, L) >= L - .5; };
  const foesNow = () => peds.filter(p => !p.dead && typeof hostile === 'function' && hostile(p) && Math.hypot(p.x - P.x, p.z - P.z) < 60);
  const callout = t => { if (cm.callT > 0) return; cm.callT = 4; say('Lucia', t); };

  function candidates(cx, cz, R) {
    const out = [];
    for (const c of colliders) {
      if (c.x1 < cx - R || c.x0 > cx + R || c.z1 < cz - R || c.z0 > cz + R) continue;
      if ((c.h || 0) < 1.05 || c.y0 > 1) continue;                      /* too low to hide behind, or hanging above */
      const w = c.x1 - c.x0, d = c.z1 - c.z0; if (w > 60 || d > 60) continue;
      const pts = w < 6 && d < 6 ? [[(c.x0 + c.x1) / 2, c.z0 - .8], [(c.x0 + c.x1) / 2, c.z1 + .8], [c.x0 - .8, (c.z0 + c.z1) / 2], [c.x1 + .8, (c.z0 + c.z1) / 2]]
        : [[c.x0 - .8, c.z0 - .8], [c.x1 + .8, c.z0 - .8], [c.x0 - .8, c.z1 + .8], [c.x1 + .8, c.z1 + .8]];
      for (const [x, z] of pts) out.push({ x, z, c });
      if (out.length > 90) break;
    }
    for (const o of cars) if (!o.dead && o !== P.car && Math.hypot(o.x - cx, o.z - cz) < R) for (const s of [-1, 1]) out.push({ x: o.x + Math.cos(o.yaw) * s * (o.def.w / 2 + .8), z: o.z - Math.sin(o.yaw) * s * (o.def.w / 2 + .8), car: o });
    return out;
  }
  function score(s, foes, fx, fz) {
    const dF = Math.hypot(s.x - fx, s.z - fz); if (dF < 6 || dF > 26) return -1e9;
    if (foes.some(f => Math.hypot(f.x - s.x, f.z - s.z) < 5)) return -1e9;
    /* cover: the line from the spot to the enemy centre is blocked close by */
    const ux = (fx - s.x) / dF, uz = (fz - s.z) / dF, tBlock = rayWorld({ x: s.x, y: 1, z: s.z }, { x: ux, y: 0, z: uz }, 3);
    const covered = tBlock < 2.6;
    if (!covered && !s.car) return -1e9;
    /* a firing line when leaning out to either side */
    let peek = null;
    for (const side of [-1, 1]) {
      const px = s.x - uz * side * 1.1, pz = s.z + ux * side * 1.1;
      const seen = foes.filter(f => ray(px, 1.45, pz, f.x, 1.3, f.z)).length;
      if (seen && (!peek || seen > peek.n)) peek = { x: px, z: pz, n: seen };
    }
    if (!peek) return -1e9;
    const aMe = Math.atan2(s.x - fx, s.z - fz), aP = Math.atan2(P.x - fx, P.z - fz), flank = Math.abs(angDiff(aMe, aP));
    const travel = Math.hypot(s.x - mate.x, s.z - mate.z);
    s.peek = peek;
    return 40 - Math.abs(dF - 13) * 1.6 + flank * 14 + peek.n * 6 - travel * .55 + (s.car ? -4 : 0) + (Math.hypot(s.x - P.x, s.z - P.z) < 4 ? -12 : 0);
  }
  function plan(to) {
    const path = [];
    if (ray(mate.x, 1, mate.z, to.x, 1, to.z)) { path.push(to); return path; }
    /* go round the first thing in the way, by its nearest clear corner */
    const dx = to.x - mate.x, dz = to.z - mate.z, L = Math.hypot(dx, dz) || 1, t = rayWorld({ x: mate.x, y: 1, z: mate.z }, { x: dx / L, y: 0, z: dz / L }, L);
    const hx = mate.x + dx / L * t, hz = mate.z + dz / L * t;
    const blk = colliders.find(c => hx > c.x0 - .4 && hx < c.x1 + .4 && hz > c.z0 - .4 && hz < c.z1 + .4);
    if (blk) {
      const corners = [[blk.x0 - 1.2, blk.z0 - 1.2], [blk.x1 + 1.2, blk.z0 - 1.2], [blk.x0 - 1.2, blk.z1 + 1.2], [blk.x1 + 1.2, blk.z1 + 1.2]]
        .filter(([x, z]) => ray(mate.x, 1, mate.z, x, 1, z)).sort((a, b) => (Math.hypot(a[0] - mate.x, a[1] - mate.z) + Math.hypot(a[0] - to.x, a[1] - to.z)) - (Math.hypot(b[0] - mate.x, b[1] - mate.z) + Math.hypot(b[0] - to.x, b[1] - to.z)));
      if (corners.length) path.push({ x: corners[0][0], z: corners[0][1] });
    }
    path.push(to); return path;
  }
  function pickCover(foes) {
    const fx = foes.reduce((s, f) => s + f.x, 0) / foes.length, fz = foes.reduce((s, f) => s + f.z, 0) / foes.length;
    let best = null, bs = -1e8;
    for (const s of candidates((fx + mate.x) / 2, (fz + mate.z) / 2, 26)) { const v = score(s, foes, fx, fz); if (v > bs) { bs = v; best = s; } }
    return best;
  }
  function pose(crouch, aim) {
    const m = mate.mesh; if (!m) return;
    m.position.set(mate.x, crouch ? -.42 : 0, mate.z); m.rotation.set(0, mate.yaw, 0);
    if (m.legs) { m.legs[0].rotation.x = crouch ? -1.25 : m.legs[0].rotation.x; m.legs[1].rotation.x = crouch ? .35 : m.legs[1].rotation.x; }
    if (m.arms && aim) { m.arms[0].rotation.x = -1.45; m.arms[1].rotation.x = -1.55; }
  }
  function step(dt, foes) {
    cm.callT -= dt; cm.t += dt; cm.evalT -= dt;
    const threat = foes.some(f => ray(f.x, 1.4, f.z, mate.x, 1, mate.z));
    if (!cm.cover || cm.evalT <= 0 && cm.mode !== 'move' && (threat && cm.mode === 'duck' || cm.cycles >= 3) || !foes.length) {
      cm.evalT = 1.2;
      const c = foes.length ? pickCover(foes) : null;
      if (c && (!cm.cover || Math.hypot(c.x - cm.cover.x, c.z - cm.cover.z) > 2)) {
        cm.cover = c; cm.path = plan(c); cm.mode = 'move'; cm.cycles = 0;
        const fx = foes.reduce((s, f) => s + f.x, 0) / foes.length, fz = foes.reduce((s, f) => s + f.z, 0) / foes.length;
        const side = Math.sign(angDiff(Math.atan2(c.x - fx, c.z - fz), Math.atan2(P.x - fx, P.z - fz)));
        callout(threat ? pick(['Moving, moving!', 'They have my angle, relocating!']) : side > 0 ? 'Flanking right!' : 'Flanking left!');
      } else if (!c) { cm.cover = null; return false; }
    }
    if (cm.mode === 'move') {
      const wp = cm.path[0]; if (!wp) { cm.mode = 'duck'; cm.t = 0; return true; }
      const dx = wp.x - mate.x, dz = wp.z - mate.z, d = Math.hypot(dx, dz);
      if (d < .4) { cm.path.shift(); if (!cm.path.length) { cm.mode = 'duck'; cm.t = 0; callout(pick(['In cover!', 'Set!', 'Covering you!'])); } }
      else {
        const s = Math.min(d, 7.2 * dt); mate.x += dx / d * s; mate.z += dz / d * s; collide(mate, .4); mate.yaw = Math.atan2(dx, dz);
        /* blocked on the way: take the next point, or pick other cover */
        cm.prog = (cm.prog || 0) + dt; if (cm.prog > .8) { if (Math.hypot(mate.x - (cm.px ?? mate.x + 9), mate.z - (cm.pz ?? mate.z)) < .5) { cm.path.shift(); if (!cm.path.length) { cm.mode = 'duck'; cm.t = 0; } cm.stuck = (cm.stuck || 0) + 1; if (cm.stuck > 2) { cm.stuck = 0; cm.cover = null; cm.evalT = 0; } } cm.prog = 0; cm.px = mate.x; cm.pz = mate.z; }
      }
      mate.cool = Math.max(mate.cool, .25);                              /* snap shots only, at half rate, while running */
      if (Math.random() < dt * 1.2) mate.cool = 0;
      const m = mate.mesh; if (m) { m.position.set(mate.x, 0, mate.z); m.rotation.set(0, mate.yaw, 0); }
    } else if (cm.mode === 'duck') {
      const c = cm.cover; mate.x = lerp(mate.x, c.x, Math.min(1, dt * 8)); mate.z = lerp(mate.z, c.z, Math.min(1, dt * 8));
      const f = foes[0]; if (f) mate.yaw = Math.atan2(f.x - mate.x, f.z - mate.z);
      mate.cool = Math.max(mate.cool, .3); pose(true, false);
      if (cm.t > rand(.9, 1.6)) { cm.mode = 'peek'; cm.t = 0; }
    } else if (cm.mode === 'peek') {
      const pk = cm.cover.peek || cm.cover; mate.x = lerp(mate.x, pk.x, Math.min(1, dt * 9)); mate.z = lerp(mate.z, pk.z, Math.min(1, dt * 9));
      const seen = foes.filter(f => ray(mate.x, 1.45, mate.z, f.x, 1.3, f.z)).sort((a, b) => Math.hypot(a.x - mate.x, a.z - mate.z) - Math.hypot(b.x - mate.x, b.z - mate.z))[0];
      if (seen) mate.yaw = Math.atan2(seen.x - mate.x, seen.z - mate.z);
      pose(false, true);
      if (cm.t > rand(1.4, 2.3) || !seen && cm.t > .6) { cm.mode = 'duck'; cm.t = 0; cm.cycles++; if (!seen) cm.cycles += 2; }
    }
    return true;
  }
  const _updatePartnerLC = updatePartner;
  updatePartner = dt => {
    _updatePartnerLC(dt);
    FXM.guard('lucia commando', () => {
      const on = mate && mate.order === 'rush' && !mate.ride && !(mate.down > 0) && state === 'play' && !window.__entryCineActive;
      if (!on) { if (cm.mode !== 'idle') { cm.mode = 'idle'; cm.cover = null; } return; }
      if (cm.mode === 'idle') { cm.ox = mate.x; cm.oz = mate.z; }
      const foes = foesNow();
      if (!foes.length) { cm.mode = 'idle'; cm.cover = null; return; }
      /* the game's own partner step has just moved her: keep the commando position instead */
      if (cm.mode !== 'idle') { mate.x = cm.ox; mate.z = cm.oz; }
      if (!step(Math.min(dt, .05), foes)) return;
      cm.ox = mate.x; cm.oz = mate.z;
    })();
  };
  window.__luciaCommando = cm;
} catch (e) { console.error('lucia-commando: this feature failed to start and is off', e); }
