/* ================= Biscuit keeps out of the furniture =================
   The dog used to run straight through tables, chairs and the rest of the furniture, outside above all,
   where he takes the short way to you. Now:
     - he is pushed back out of any piece of furniture he walks into, indoors and out,
     - while you are at a table (dinner, or the dinner scene), or lying in bed, he goes to a spot on
       the open side near you, clear of the table and the chairs, and lies down there until you get up. */
(() => {
  if (typeof dog14 === 'undefined' || typeof placedG === 'undefined') return;
  const d = dog14, PAD = .34;
  const boxes = new Map();
  const boxOf = q => {
    const key = q.p.x + ',' + q.p.y + ',' + q.p.z + ',' + q.p.r;
    let c = boxes.get(q);
    if (!c || c.key !== key) { q.g.updateMatrixWorld(true); c = { key, b: new T.Box3().setFromObject(q.g) }; boxes.set(q, c); }
    return c.b;
  };
  const FLAT = new Set(['rug', 'mat', 'carpet']);
  const solid = q => q && q.g && q.p && !FLAT.has(q.p.id) && !(typeof FLATS14 !== 'undefined' && FLATS14.includes(q.p.id));
  const inBox = (x, z, b, pad) => x > b.min.x - pad && x < b.max.x + pad && z > b.min.z - pad && z < b.max.z + pad;
  const sameLevel = (b, y) => b.min.y < y + .6 && b.max.y > y + .05;
  /* the open spot beside you at a table or a bed */
  let rest = null, restFor = null;
  function findRest(spec) {
    const p = spec.pairTable || spec.p, qq = placedG.find(q => q.p === p), tb = qq && qq.g ? boxOf(qq) : null;
    const cx = p.x, cz = p.z, y = p.y || 0, R0 = tb ? Math.max(tb.max.x - tb.min.x, tb.max.z - tb.min.z) / 2 + 1.1 : 1.8;
    const her = typeof mate !== 'undefined' && mate ? mate : null;
    let best = null, bs = 1e9;
    for (let r = R0; r <= R0 + 1.6; r += .4)
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * Math.PI * 2, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r;
        if (typeof inHouseAt === 'function' && inHouseAt(p) !== inHouseAt({ x, z })) continue;
        if (typeof HM !== 'undefined' && inHouseAt(p) && (x < HM.x0 + .6 || x > HM.x1 - .6 || z < HM.z0 + .6 || z > HM.z1 - .6)) continue;
        let ok = true;
        for (const q of placedG) if (solid(q) && Math.abs(q.p.x - x) < 4 && Math.abs(q.p.z - z) < 4) { const b = boxOf(q); if (sameLevel(b, y) && inBox(x, z, b, PAD + .2)) { ok = false; break; } }
        if (ok && typeof colliders !== 'undefined' && typeof buckets !== 'undefined') {
          const l = buckets.get(bkey(Math.floor(x / 24), Math.floor(z / 24))) || [];
          for (const c of l) if (x > c.x0 - .35 && x < c.x1 + .35 && z > c.z0 - .35 && z < c.z1 + .35 && (c.y0 || 0) < y + .5 && c.h > y + .1) { ok = false; break; }
        }
        if (!ok) continue;
        if (her && Math.hypot(her.x - x, her.z - z) < 1.2) continue;
        if (Math.hypot(P.x - x, P.z - z) < .9) continue;
        const s = Math.hypot(P.x - x, P.z - z) + (her ? -.3 * Math.hypot(her.x - x, her.z - z) : 0) + r * .2;
        if (s < bs) { bs = s; best = { x, z, y, face: Math.atan2(cx - x, cz - z) }; }
      }
    return best;
  }
  function pushOut() {
    const y = d.y || 0;
    for (const q of placedG) {
      if (!solid(q) || Math.abs(q.p.x - d.x) > 4 || Math.abs(q.p.z - d.z) > 4) continue;
      const b = boxOf(q);
      if (!sameLevel(b, y) || !inBox(d.x, d.z, b, PAD)) continue;
      const l = d.x - (b.min.x - PAD), r = (b.max.x + PAD) - d.x, n = d.z - (b.min.z - PAD), f = (b.max.z + PAD) - d.z, m = Math.min(l, r, n, f);
      if (m === l) d.x -= l; else if (m === r) d.x += r; else if (m === n) d.z -= n; else d.z += f;
    }
  }
  let sitT = 0;
  const step = FXM.guard('dog manners', dt => {
    if (!d.g || !d.g.visible) return;
    const m = typeof me15 !== 'undefined' ? me15 : null, spec = m && m.spec;
    const parked = spec && (spec.mode === 'dine' || spec.mode === 'cuddle') && Math.hypot(d.x - spec.p.x, d.z - spec.p.z) < 14;
    if (parked) {
      if (restFor !== spec) { restFor = spec; rest = findRest(spec); }
      if (rest) {
        const dx = rest.x - d.x, dz = rest.z - d.z, g = Math.hypot(dx, dz);
        if (g > .12) {
          const s = Math.min(g, 3.2 * dt); d.x += dx / g * s; d.z += dz / g * s; d.yaw = Math.atan2(dx, dz); d.phase += s * 5; sitT = 0;
          d.legs.forEach((l, i) => l.rotation.x = Math.sin(d.phase + (i === 0 || i === 3 ? 0 : Math.PI)) * .7);
        } else {
          sitT += dt; d.yaw += angDiff(rest.face, d.yaw) * Math.min(1, dt * 4);
          const lie = sitT > 1.2;
          d.legs.forEach((l, i) => l.rotation.x = lie ? -1.45 : i > 1 ? -1.3 : 0);
          d.body.rotation.x = lie ? 0 : -.22; d.head.rotation.x = lie ? .3 : 0;
        }
      }
    } else { restFor = null; rest = null; sitT = 0; }
    pushOut();
    d.g.position.x = d.x; d.g.position.z = d.z;
    if (parked && rest) { d.g.rotation.y = d.yaw; if (sitT > 1.2) d.g.position.y = (d.y || 0) - .22; }
  });
  const _tickDM = tick;
  tick = dt => { _tickDM(dt); if (state === 'play') step(Math.min(.05, Math.max(.001, dt || .016))); };
  window.__dogManners = { get rest() { return rest; }, inFurniture: () => placedG.some(q => solid(q) && sameLevel(boxOf(q), d.y || 0) && inBox(d.x, d.z, boxOf(q), .05)) };
})();
