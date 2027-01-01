/* ================= parkour: stand on things, climb, vault, flip =================
   - Jump onto anything you can reach and stand on it: cars (the bonnet, the boot and the roof), benches,
     tables, walls, crates, steps and other low things. Walk off the edge and you drop down again; jump
     again from the top to get higher.
   - Fences and other thin barriers up to about two and a half metres: press JUMP at one and
     you climb up and over to the other side.
   - Running fast and pressing JUMP at something waist high (a bench, a low wall, a planter, a bonnet), you vault
     over it without stopping, hands on top.
   - Press ROLL twice quickly: you roll, then spring up into a backflip. */
(() => {
  const PK = { climb: null, vault: null, flip: null, lastRoll: -9, t: 0, top: 0, on: null, bumpT: 0 };
  const near = (x, z, r, f) => {
    const i0 = Math.floor((x - r) / 24), i1 = Math.floor((x + r) / 24), j0 = Math.floor((z - r) / 24), j1 = Math.floor((z + r) / 24);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const c of buckets.get(bkey(i, j)) || []) f(c);
  };
  /* the highest thing you can stand on under (x, z) that is no higher than y + up */
  function topAt(x, z, y, up) {
    let best = 0, what = null;
    near(x, z, .3, c => {
      if (c.pane || (c.y0 || 0) > .3 || c.h < .25 || c.h > 6.5) return;
      if (c.x1 - c.x0 < .34 || c.z1 - c.z0 < .34) return;            /* fences and posts: climb them, don't stand on them */
      if (x < c.x0 - .12 || x > c.x1 + .12 || z < c.z0 - .12 || z > c.z1 + .12) return;
      if (c.h > y + up || c.h <= best) return;
      best = c.h; what = c;
    });
    for (const c of cars) {
      if (c.dead || c === P.car || c.def.air || c.def.boat || c.def.bike || (c.mesh && !c.mesh.parent)) continue;
      const dx = x - c.x, dz = z - c.z; if (dx * dx + dz * dz > 40) continue;
      const s = Math.sin(c.yaw), co = Math.cos(c.yaw), lz = dx * s + dz * co, lx = dx * co - dz * s, d = c.def;
      if (Math.abs(lx) > d.w / 2 || Math.abs(lz) > d.l / 2) continue;
      let h = (c.y || 0) + .45 + d.h;
      const [cw, ch, cl, cz] = d.cab; if (Math.abs(lx) < cw / 2 && Math.abs(lz - cz) < cl / 2) h += ch;
      if (h > y + up || h <= best) continue;
      best = h; what = c;
    }
    return { h: best, what };
  }
  /* something thin to climb, or low to vault, just ahead along the way you are going */
  function ahead(dirx, dirz, reach) {
    let hit = null;
    near(P.x + dirx * reach / 2, P.z + dirz * reach / 2, reach, c => {
      if (c.pane || (c.y0 || 0) > .3 || c.h < .4 || c.h > 2.7 || c.h <= P.y + .25) return;
      const w = c.x1 - c.x0, d = c.z1 - c.z0;
      for (let s = .2; s <= reach; s += .2) {
        const x = P.x + dirx * s, z = P.z + dirz * s;
        if (x > c.x0 - .05 && x < c.x1 + .05 && z > c.z0 - .05 && z < c.z1 + .05) {
          /* how deep it is along the way you are going */
          const depth = Math.abs(dirx) > Math.abs(dirz) ? w : d;
          if (!hit || s < hit.s) hit = { c, s, depth, thin: Math.min(w, d) < .5 };
          break;
        }
      }
    });
    return hit;
  }
  /* a tall fence or wall right ahead (for the CLIMB button) */
  function aheadTall(dirx, dirz, reach) {
    let hit = null;
    near(P.x + dirx * reach / 2, P.z + dirz * reach / 2, reach, c => {
      if (c.pane || (c.y0 || 0) > .3 || c.h < 1 || c.h > 4.6) return;
      const w = c.x1 - c.x0, d = c.z1 - c.z0;
      for (let s = .2; s <= reach; s += .2) {
        const x = P.x + dirx * s, z = P.z + dirz * s;
        if (x > c.x0 - .05 && x < c.x1 + .05 && z > c.z0 - .05 && z < c.z1 + .05) {
          const depth = Math.abs(dirx) > Math.abs(dirz) ? w : d;
          if (depth < 3 && (!hit || s < hit.s)) hit = { c, s, depth, thin: Math.min(w, d) < .5 };
          break;
        }
      }
    });
    return hit;
  }
  let climbHit = null;
  const climbBtn = document.createElement('button'); climbBtn.id = 'climbBtn'; climbBtn.type = 'button'; climbBtn.hidden = true; climbBtn.textContent = 'CLIMB';
  climbBtn.style.cssText = 'position:fixed;left:-999px;top:-999px';
  document.body.appendChild(climbBtn);
  const climbNow = () => { const h = climbHit; if (!h || PK.climb || PK.vault) return; if (startMove('climb', h.hit, h.fx, h.fz)) { PK.climb.dur = .9 + h.hit.c.h * .22; climbBtn.hidden = true; return true; } return false; };
  climbBtn.addEventListener('click', climbNow);
  const clearAt = (x, z) => { const p = { x, z, y: 0 }; const ox = p.x, oz = p.z; collide(p, .4); return Math.hypot(p.x - ox, p.z - oz) < .05; };
  function startMove(kind, hit, dirx, dirz) {
    /* land just past it, or a little further on if something stands right behind it */
    let tx = 0, tz = 0, land = { h: 0 }, ok = false;
    for (const extra of kind === 'climb' ? [.55, 1.1, 1.7, 2.4] : [.55, 1]) {
      const over = hit.s + hit.depth + extra;
      tx = P.x + dirx * over; tz = P.z + dirz * over; land = topAt(tx, tz, hit.c.h + .3, .5);
      if (clearAt(tx, tz) || land.h) { ok = true; break; }
    }
    if (!ok) return false;
    PK[kind] = { t: 0, dur: kind === 'climb' ? .8 + hit.c.h * .12 : .42, x0: P.x, z0: P.z, y0: P.y, x1: tx, z1: tz, y1: land.h, top: hit.c.h, yaw: Math.atan2(dirx, dirz) };
    P.vy = 0;
    try { Audio_.noise(.08, .18, kind === 'climb' ? 900 : 600); } catch (e) {}
    return true;
  }
  const dirNow = () => { const v = Math.hypot(move.vx, move.vz); return v > .3 ? [move.vx / v, move.vz / v, v] : [Math.sin(P.yaw), Math.cos(P.yaw), 0]; };
  const indoor = () => (typeof INNER !== 'undefined' && INNER.on) || (typeof floorNo !== 'undefined' && floorNo > 0) || (typeof inHouse === 'function' && inHouse());
  const free = () => state === 'play' && !P.car && !P.ride && !(typeof me15 !== 'undefined' && me15) && !(typeof swim !== 'undefined' && swim.on) && !window.__ghostActive && !(typeof KO !== 'undefined' && KO) && !(window.__boxing && window.__boxing.on);

  /* ROLL twice quickly: a roll, then a backflip */
  const _dodgePK = dodge;
  dodge = () => {
    const now = performance.now() / 1000;
    if (free() && now - PK.lastRoll < .5 && !PK.flip && !PK.climb && !PK.vault) {
      PK.flip = { t: 0, dur: .78 }; P.vy = 8.2; if (typeof move !== 'undefined') { move.roll = 0; move.cool = .5; }
      PK.lastRoll = -9; try { Audio_.noise(.1, .22, 700); Audio_.tone(520, .12, .08, 'triangle'); } catch (e) {}
      return;
    }
    const before = move.roll; _dodgePK(); if (move.roll > before) PK.lastRoll = now;
  };

  const _updatePlayerPK = updatePlayer;
  updatePlayer = dt => {
    if (!free() || (indoor() && !PK.flip)) { PK.climb = PK.vault = null; if (!free()) PK.flip = null; PK.top = 0; PK.on = null; return _updatePlayerPK(dt); }
    const mv = PK.climb || PK.vault;
    if (mv) {
      /* climbing over or vaulting: the move carries you, nothing else does */
      mv.t += dt; const k = Math.min(1, mv.t / mv.dur);
      const lift = PK.climb ? (k < .55 ? k / .55 : 1) : Math.sin(k * Math.PI);
      const along = PK.climb ? (k < .45 ? k * .35 : .16 + (k - .45) / .55 * .84) : k;
      P.x = lerp(mv.x0, mv.x1, along); P.z = lerp(mv.z0, mv.z1, along);
      const topY = mv.top + (PK.climb ? .15 : .35);
      P.y = k < .6 ? lerp(mv.y0, topY, PK.climb ? lift : Math.min(1, k * 2.2)) : lerp(topY, mv.y1, (k - .6) / .4);
      if (PK.vault) P.y = Math.max(lerp(mv.y0, mv.y1, k), mv.y0 + (topY - mv.y0) * Math.sin(k * Math.PI));
      P.yaw = mv.yaw; P.vy = 0; P.gy = k >= 1 ? mv.y1 : P.y;
      if (k >= 1) { PK.climb = PK.vault = null; PK.top = mv.y1; P.y = mv.y1; P.gy = mv.y1; }
      if (P.mesh) { P.mesh.position.set(P.x, P.y, P.z); P.mesh.rotation.y = P.yaw; }
      return;
    }
    /* jumping from the top of something (the core only jumps from the ground) */
    const standing = PK.top > 0 && Math.abs(P.y - PK.top) < .02;
    if (keys.Space && (standing || (P.y === 0 && !PK.jumpHeld))) { P.vy = 7.3; P.y += .02; PK.jumpHeld = true; }
    if (!keys.Space) PK.jumpHeld = false;
    const py0 = P.y, vyBefore = P.vy;
    /* on top of something, the core would let gravity pull you through it, so carry the height in */
    const carried = PK.top > 0 && standing && vyBefore <= 0;
    _updatePlayerPK(dt);
    if (carried) { P.y = Math.max(P.y, PK.top); }
    /* riding on a moving car */
    if (PK.on && PK.on.vx !== undefined && standing) { P.x += (PK.on.vx || 0) * dt; P.z += (PK.on.vz || 0) * dt; }
    /* land on, or stay on, whatever is under you */
    const falling = P.vy <= 0 || carried;
    /* near the top of a jump you can pull yourself up onto something a little higher, like a car's bonnet */
    const grab = !falling && P.y > .45 && P.vy < 3.2;
    const t = topAt(P.x, P.z, Math.max(P.y, py0), falling ? (P.y > .45 ? .42 : .12) : grab ? .6 : 0);
    if (t.h > 0 && (falling || grab) && P.y <= t.h + .05 && py0 >= t.h - (grab ? .8 : .5)) {
      if (P.y < t.h - .02 && vyBefore < -6) { try { Audio_.noise(.06, .2, 300); } catch (e) {} }
      P.y = t.h; P.vy = 0; PK.top = t.h; PK.on = t.what; P.gy = t.h;
    } else if (t.h === 0 || P.y > t.h + .05) {
      if (PK.top && P.y <= PK.top + .05 && !t.h) { PK.top = 0; PK.on = null; P.gy = 0; P.vy = Math.min(P.vy, -.5); }
      else if (P.y > (t.h || 0) + .05) { PK.top = t.h > 0 ? PK.top : 0; }
    }
    if (P.y > 0 && P.vy < 0 && P.y < (t.h || 0)) P.y = t.h;
    if (P.mesh && PK.top) P.mesh.position.y = P.y;
    /* running at something: a low thing is vaulted, a fence is climbed (also when you jump at it) */
    const [dx, dz, v] = dirNow();
    /* only when you press JUMP at it: walls, gates, fences and the boat stay solid when you just run into them */
    if (!PK.flip && keys.Space && !PK.spaceUsed) {
      const hit = ahead(dx, dz, v > 5.5 ? 1.5 : .9);
      if (hit) {
        const rel = hit.c.h - P.y;
        if (v > 5.5 && rel < 1.35 && hit.depth < 2.6) { if (startMove('vault', hit, dx, dz)) PK.spaceUsed = true; }
        else if (hit.thin && rel < 2.6 && hit.s < .8) { if (startMove('climb', hit, dx, dz)) PK.spaceUsed = true; }
      }
    }
    if (!keys.Space) PK.spaceUsed = false;
    /* running into something clearly below the waist, with room on the far side: you hop over it by yourself.
       Walls, gates, doors and the boat are taller than this, so they stay solid */
    const pushing = (keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD) || (typeof stick !== 'undefined' && stick && Math.hypot(stick.x || 0, stick.y || 0) > .35);
    if (!PK.flip && !PK.climb && !PK.vault && !keys.Space && pushing && P.y < .05) {
      const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), hit = ahead(fx, fz, .9);
      if (hit && hit.c.h - P.y <= .95 && hit.c.h >= .3 && hit.depth < 1.4 && !hit.c.boat && !hit.c.door && !hit.c.gate) startMove('vault', hit, fx, fz);
    }
    /* facing a tall fence or wall you can get over: the CLIMB button shows in the bottom-left slot */
    climbHit = null;
    if (!PK.flip && !PK.climb && !PK.vault && P.y < .05) {
      const [fx, fz] = [Math.sin(P.yaw), Math.cos(P.yaw)];
      const hit = aheadTall(fx, fz, 1.1);
      if (hit && hit.c.h - P.y > .95 && hit.c.h <= 4.6 && !hit.c.boat) climbHit = { hit, fx, fz };
    }
    if (climbBtn.hidden !== !climbHit) climbBtn.hidden = !climbHit;
    /* the backflip */
    if (PK.flip) {
      PK.flip.t += dt; P.x -= Math.sin(P.yaw) * dt * 1.6; P.z -= Math.cos(P.yaw) * dt * 1.6;
      if (PK.flip.t >= PK.flip.dur && P.y <= (PK.top || 0) + .05) PK.flip = null;
      if (PK.flip && PK.flip.t > 1.6) PK.flip = null;
    }
  };

  /* poses: climbing, vaulting and the flip, drawn after everything else has posed you */
  const pose = FXM.guard('parkour pose', () => {
    const m = P.mesh; if (!m || !m.arms || P.car) return;
    if (PK.climb) {
      PK.tilted = true;
      const k = Math.min(1, PK.climb.t / PK.climb.dur), reach = Math.sin(PK.climb.t * 9);
      m.arms[0].rotation.set(-2.7 + reach * .35, 0, .15); m.arms[1].rotation.set(-2.7 - reach * .35, 0, -.15);
      m.legs[0].rotation.x = -.9 * Math.max(0, reach); m.legs[1].rotation.x = -.9 * Math.max(0, -reach);
      m.rotation.x = k > .45 && k < .75 ? .5 : .1;
    } else if (PK.vault) {
      PK.tilted = true;
      const k = Math.min(1, PK.vault.t / PK.vault.dur);
      m.arms[0].rotation.set(-1.2, 0, .1); m.arms[1].rotation.set(-1.2, 0, -.1);
      m.legs[0].rotation.x = -1.2 * Math.sin(k * Math.PI); m.legs[1].rotation.x = -1.5 * Math.sin(k * Math.PI);
      m.rotation.order = 'YXZ'; m.rotation.x = .35 * Math.sin(k * Math.PI); m.rotation.z = .5 * Math.sin(k * Math.PI);
    } else if (PK.flip) {
      const k = Math.min(1, PK.flip.t / PK.flip.dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      PK.tilted = true; m.rotation.order = 'YXZ'; m.rotation.x = -e * Math.PI * 2; m.rotation.z = 0;
      const tuck = Math.sin(k * Math.PI);
      m.legs[0].rotation.x = m.legs[1].rotation.x = -1.6 * tuck; m.arms[0].rotation.set(-2.4 * tuck, 0, .2); m.arms[1].rotation.set(-2.4 * tuck, 0, -.2);
      m.position.y = P.y + tuck * .35;
    } else if (PK.tilted) {
      /* straighten up once, right after a move; never touch a pose that something else set (lying in bed, the hospital) */
      PK.tilted = false; m.rotation.x = 0; m.rotation.z = 0;
    }
  });
  const _tickPK = tick;
  tick = dt => { _tickPK(dt); pose(); };
  window.__parkour = { climbNow: () => climbNow(), get top() { return PK.top; }, get climbing() { return !!PK.climb; }, get vaulting() { return !!PK.vault; }, get flipping() { return !!PK.flip; }, topAt };
})();
