/* =====================================================================
   BREAKABLE BACKYARDS
   destructibles.js lets a car smash a backyard fence. Now every
   backyard fence panel and every piece of yard furniture (loungers,
   picnic tables, grills, umbrellas, trampolines, swings, planters,
   hedges, flower beds and garden sheds) can be broken by bullets,
   blasts, fists and cars. Damage builds up: each hit knocks splinters
   off, and at zero the piece breaks apart and its collider goes.
   ===================================================================== */
try {
  const data = window.__destructData;
  if (data) {
    const W = () => window.__wallDamage;
    const items = [];
    const add = (list, kind, color, hp) => { for (const t of list || []) { if (t.__im === undefined) continue; t.kind = kind; t.color = t.c !== undefined ? t.c : color; t.hp = t.max = hp * Math.max(.6, Math.min(2.5, (t.sx || 1) * (t.sy || 1) * (t.sz || 1))); items.push(t); } };
    add(data.byFence10, 'fence', 0x8e6b4a, 60);
    const Y = data.yard || {};
    add(Y.wood, 'wood', 0x9b6e42, 35); add(Y.white, 'white', 0xeef0f2, 30); add(Y.dark, 'dark', 0x23262e, 40); add(Y.red, 'cloth', 0xd4464e, 20);
    add(Y.teal, 'cloth', 0x2fa8b8, 20); add(Y.shed, 'shed', 0xc8c0b0, 70); add(Y.roof, 'roof', 0x4a3a2e, 50); add(Y.hedge, 'hedge', 0x3a7a3e, 45); add(Y.flower, 'flower', 0xe85d75, 12);
    /* the ground-level lawn, deck and stepping stones are not in the lists above, so they never break */
    const grid = new Map(), G = 16, gk = (x, z) => `${Math.floor(x / G)},${Math.floor(z / G)}`;
    for (const t of items) { const k = gk(t.x, t.z); (grid.get(k) || grid.set(k, []).get(k)).push(t); }
    const around = (x, z, r) => { const out = []; for (let i = Math.floor((x - r) / G); i <= Math.floor((x + r) / G); i++) for (let j = Math.floor((z - r) / G); j <= Math.floor((z + r) / G); j++) for (const t of grid.get(`${i},${j}`) || []) if (!t.broken) out.push(t); return out; };
    const zero = new T.Matrix4().makeScale(0, 0, 0);
    const byCol = new Map(); for (const t of items) if (t.col) byCol.set(t.col, t);

    function splinter(t, n, vx = 0, vz = 0, big = false) {
      const w = W(); if (!w) return;
      for (let k = 0; k < n; k++) w.chunk(t.x + rand(-(t.sx || 1) / 2, (t.sx || 1) / 2), (t.y || .5) + rand(-.2, .4), t.z + rand(-(t.sz || 1) / 2, (t.sz || 1) / 2), vx + rand(-3, 3), rand(1.5, 5.5), vz + rand(-3, 3), big ? rand(.12, .3) : rand(.05, .12), t.color, 0);
      if (t.kind === 'hedge' || t.kind === 'flower') for (let k = 0; k < n >> 1; k++) w.puffDust(t.x, (t.y || .5) + .3, t.z, rand(-1, 1), .6, rand(-1, 1), .5, 0x4a8a3a, 1.2);
    }
    function breakItem(t, vx = 0, vz = 0) {
      if (t.broken) return;
      t.broken = true; t.hp = 0;
      t.__im.setMatrixAt(t.__i, zero); t.__im.instanceMatrix.needsUpdate = true;
      if (t.col) { removeCollider(t.col); t.col = null; }
      if (t.hit !== undefined) t.hit = true;          /* destructibles.js skips fences that are already down */
      splinter(t, t.kind === 'shed' ? 26 : t.kind === 'fence' ? 14 : 9, vx * .5, vz * .5, true);
      const v = clamp(1 - Math.hypot(t.x - P.x, t.z - P.z) / 60, 0, 1);
      if (t.kind === 'white' || t.kind === 'dark') { SFX.osc(.18 * v, .08, 'square', 700, 300); Audio_.noise(.12, .3 * v, 2600); }
      else Audio_.noise(.24, .4 * v, t.kind === 'hedge' || t.kind === 'flower' ? 3000 : 950);
      /* a shed takes its roof down with it */
      if (t.kind === 'shed') for (const r of around(t.x, t.z, 3)) if (r.kind === 'roof' && Math.hypot(r.x - t.x, r.z - t.z) < 1) breakItem(r, vx, vz);
    }
    const damage = FXM.guard('yard damage', (t, n, vx, vz) => {
      if (t.broken) return;
      t.hp -= n;
      if (t.hp <= 0) breakItem(t, vx, vz); else splinter(t, 3, vx * .2, vz * .2);
    });

    /* bullets: fences stop them (they have colliders); furniture is tested along the shot */
    const slabHit = (o, d, t, max) => {
      const hx = (t.sx || 1) / 2 + .05, hy = (t.sy || 1) / 2 + .05, hz = (t.sz || 1) / 2 + .05, y = t.y || .5;
      let t0 = 0, t1 = max;
      for (const [oo, dd, lo, hi] of [[o.x, d.x, t.x - hx, t.x + hx], [o.y, d.y, y - hy, y + hy], [o.z, d.z, t.z - hz, t.z + hz]]) {
        if (Math.abs(dd) < 1e-9) { if (oo < lo || oo > hi) return -1; continue; }
        let u = (lo - oo) / dd, v = (hi - oo) / dd; if (u > v) [u, v] = [v, u];
        t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return -1;
      }
      return t0;
    };
    const _bulletYB = bullet;
    bullet = (o, d, range, dmg, from, visualFrom) => {
      const h = _bulletYB(o, d, range, dmg, from, visualFrom);
      if (!h || !h.point) return h;
      if (h.kind === 'wall' && h.col && byCol.has(h.col)) damage(byCol.get(h.col), dmg, d.x * 4, d.z * 4);
      else if (Math.abs(o.x - P.x) < 80 && Math.abs(o.z - P.z) < 80) {
        const mid = { x: (o.x + h.point.x) / 2, z: (o.z + h.point.z) / 2 }, r = Math.min(60, (h.t || range) / 2 + 2);
        let best = null, bt = h.t || range;
        for (const t of around(mid.x, mid.z, r)) { if (t.col) continue; const u = slabHit(o, d, t, bt); if (u >= 0 && u < bt) { bt = u; best = t; } }
        if (best) damage(best, dmg * .8, d.x * 4, d.z * 4);
      }
      return h;
    };
    /* blasts break everything close and damage what is further */
    const _blastYB = blast;
    blast = (x, y, z, radius, power) => {
      _blastYB(x, y, z, radius, power);
      for (const t of around(x, z, radius + 2)) { const dd = Math.hypot(t.x - x, t.z - z); if (dd < radius + 1) damage(t, (power || 60) * 1.6 * (1 - dd / (radius + 2)), (t.x - x) * 3, (t.z - z) * 3); }
    };
    /* fists and kicks: a punch near a fence or a piece of furniture hurts it */
    const _attackYB = attack;
    attack = () => {
      const cool = P.cool;
      _attackYB();
      if (P.weapon || P.car || cool > 0 || P.cool <= 0) return;
      const fx = P.x + Math.sin(P.yaw) * 1, fz = P.z + Math.cos(P.yaw) * 1;
      for (const t of around(fx, fz, 2)) if (Math.abs(t.x - fx) < (t.sx || 1) / 2 + .6 && Math.abs(t.z - fz) < (t.sz || 1) / 2 + .6) { damage(t, 14, Math.sin(P.yaw) * 3, Math.cos(P.yaw) * 3); break; }
    };
    /* cars plough through furniture (fences are handled by destructibles.js) */
    let carT = 0;
    const _tickYB = tick;
    const yardCars = FXM.guard('yard breakables', raw => {
      if ((carT -= Math.min(.05, raw || .016)) > 0 || state !== 'play') return;
      carT = .05;
      const c = P.car; if (!c || c.def.air || c.dead) return;
      const sp = Math.hypot(c.vx, c.vz); if (sp < 3) return;
      const r = Math.max(1.3, c.def.w * .7);
      for (const t of around(c.x, c.z, r + 3)) {
        if (t.kind === 'fence' && sp > 2.8) continue;
        if (Math.abs(t.x - c.x) < (t.sx || 1) / 2 + r && Math.abs(t.z - c.z) < (t.sz || 1) / 2 + r) { damage(t, sp * (t.kind === 'shed' ? 6 : 12), c.vx, c.vz); if (t.broken) { c.vx *= .93; c.vz *= .93; } }
      }
    });
    tick = raw => { _tickYB(raw); yardCars(raw); };
    window.__yardBreakables = { count: items.length, get broken() { return items.filter(t => t.broken).length; }, breakItem };
  }
} catch (e) { console.error('yard-breakables: this feature failed to start and is off', e); }
