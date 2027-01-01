/* ================= home cameras keep both of you in view =================
   The cameras for things you do at home (lying in bed, dinner, the couch and the rest) and the dinner
   cutscene now check the room before they settle:
     - the camera never sits inside a wall or a piece of furniture, or behind one, so the bed or a
       wardrobe can't fill the picture; when its spot is blocked it swings round to a clear side or
       moves in closer,
     - when Lucia is with you, the camera moves back (or widens) until both of you are in the picture.
   window.__homeCamFit(lx, ly, lz, cx, cy, cz, opts) returns { x, y, z, fov } for a look point and a
   wanted camera spot. opts: { ignore: [placed pieces], bodies: [meshes], fov, key }. */
(() => {
  const V3 = T.Vector3;
  const boxes = new Map();
  const boxOf = q => {
    const key = q.p.x + ',' + q.p.y + ',' + q.p.z + ',' + q.p.r;
    let c = boxes.get(q);
    if (!c || c.key !== key) { q.g.updateMatrixWorld(true); c = { key, b: new T.Box3().setFromObject(q.g) }; boxes.set(q, c); }
    return c.b;
  };
  let furnCols = new Set(), furnN = -1;
  const refreshCols = () => {
    if (typeof placedG === 'undefined') return;
    let n = 0; for (const q of placedG) if (q.col) n++;
    if (n === furnN) return;
    furnN = n; furnCols = new Set(); for (const q of placedG) if (q.col) furnCols.add(q.col);
  };
  /* the furniture and walls near a spot, minus the pieces in use and anything the look point is inside */
  function scene_(lx, ly, lz, r, ignore) {
    refreshCols();
    const walls = [], furn = [];
    if (typeof buckets !== 'undefined' && typeof bkey === 'function') {
      const seen = new Set();
      for (let i = Math.floor((lx - r) / 24); i <= Math.floor((lx + r) / 24); i++)
        for (let j = Math.floor((lz - r) / 24); j <= Math.floor((lz + r) / 24); j++) {
          const l = buckets.get(bkey(i, j)); if (!l) continue;
          for (const c of l) {
            if (seen.has(c) || furnCols.has(c)) continue; seen.add(c);
            if (c.x1 < lx - r || c.x0 > lx + r || c.z1 < lz - r || c.z0 > lz + r) continue;
            if (lx > c.x0 && lx < c.x1 && lz > c.z0 && lz < c.z1 && ly < c.h && ly > (c.y0 || 0)) continue;
            walls.push(c);
          }
        }
    }
    if (typeof placedG !== 'undefined') for (const q of placedG) {
      if (!q.g || ignore.includes(q.p) || Math.abs(q.p.x - lx) > r + 3 || Math.abs(q.p.z - lz) > r + 3) continue;
      const b = boxOf(q);
      if (lx > b.min.x - .1 && lx < b.max.x + .1 && lz > b.min.z - .1 && lz < b.max.z + .1 && ly < b.max.y + .1) continue;
      furn.push(b);
    }
    return { walls, furn };
  }
  const clearAt = (x, y, z, S) => {
    for (const c of S.walls) if (x > c.x0 - .2 && x < c.x1 + .2 && z > c.z0 - .2 && z < c.z1 + .2 && y < c.h + .15 && y > (c.y0 || 0) - .35) return false;
    for (const b of S.furn) if (x > b.min.x - .16 && x < b.max.x + .16 && z > b.min.z - .16 && z < b.max.z + .16 && y < b.max.y + .14 && y > b.min.y - .1) return false;
    return true;
  };
  /* how far along look -> camera is clear, in metres */
  function clearLen(lx, ly, lz, cx, cy, cz, S) {
    const d = Math.hypot(cx - lx, cy - ly, cz - lz), n = Math.max(2, Math.ceil(d / .12));
    for (let i = 2; i <= n; i++) { const u = i / n; if (!clearAt(lx + (cx - lx) * u, ly + (cy - ly) * u, lz + (cz - lz) * u, S)) return d * (i - 1) / n; }
    return d;
  }
  /* push the camera back (away from the look point) until every body point is in frame */
  const f = new V3(), rgt = new V3(), up = new V3(), v = new V3(), UP = new V3(0, 1, 0), bb = new T.Box3(), pts = [];
  function bodyPoints(meshes) {
    pts.length = 0;
    for (const m of meshes) {
      if (!m || !m.visible) continue;
      m.updateMatrixWorld(true); bb.setFromObject(m); if (bb.isEmpty()) continue;
      const c = bb.getCenter(new V3()), h = bb.getSize(new V3()).multiplyScalar(.42);
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) pts.push(new V3(c.x + sx * h.x, c.y + sy * h.y, c.z + sz * h.z));
    }
    return pts;
  }
  function backNeeded(lx, ly, lz, cx, cy, cz, P_, fov, aspect) {
    f.set(lx - cx, ly - cy, lz - cz).normalize();
    rgt.crossVectors(f, UP).normalize(); up.crossVectors(rgt, f);
    const tv = Math.tan(fov * Math.PI / 360) * .86, th = tv * aspect;
    let s = 0, needTan = 0;
    for (const p of P_) {
      v.set(p.x - cx, p.y - cy, p.z - cz);
      const z = v.dot(f), x = Math.abs(v.dot(rgt)), y = Math.abs(v.dot(up));
      s = Math.max(s, x / th - z, y / tv - z);
      if (z > .3) needTan = Math.max(needTan, x / z / aspect, y / z);
    }
    return { s, needTan };
  }
  const memo = new Map();
  window.__homeCamFit = FXM.guard('home camera fit', (lx, ly, lz, cx, cy, cz, o = {}) => {
    const fov0 = o.fov || camera.fov, aspect = camera.aspect || 1.6, key = o.key || 'home';
    const S = scene_(lx, ly, lz, 9, o.ignore || []);
    const body = o.bodies && o.bodies.length ? bodyPoints(o.bodies) : [];
    let dx = cx - lx, dz = cz - lz, dy = cy - ly;
    const hd = Math.hypot(dx, dz) || 1, yaw0 = Math.atan2(dx, dz);
    /* how far back the camera wants to be so both of you fit */
    let want = hd;
    if (body.length) {
      const b = backNeeded(lx, ly, lz, cx, cy, cz, body, fov0, aspect);
      if (b.s > 0) want = hd + b.s * (hd / Math.hypot(hd, dy));
    }
    want = Math.min(want, 9);
    const spot = (yaw, d, lift) => ({ x: lx + Math.sin(yaw) * d, y: ly + dy * (d / hd) + lift, z: lz + Math.cos(yaw) * d });
    const score = (yaw, lift) => { const s = spot(yaw, want, lift); return clearLen(lx, ly, lz, s.x, s.y, s.z, S) / Math.hypot(s.x - lx, s.y - ly, s.z - lz); };
    /* keep the last good swing for a moment so the camera doesn't hunt */
    let m = memo.get(key); if (!m || performance.now() - m.at > 1500) m = { off: 0, lift: 0, at: 0, chk: 0 };
    const now = performance.now();
    if (now - m.chk > 220) {
      m.chk = now;
      const base = score(yaw0, 0);
      if (base > .97) { m.off = 0; m.lift = 0; }
      else if (score(yaw0 + m.off, m.lift) < .97) {
        let best = { off: 0, lift: 0, k: base - .02 };
        for (const lift of [0, .5])
          for (const a of [.35, -.35, .7, -.7, 1.05, -1.05, 1.4, -1.4, 1.8, -1.8, 2.3, -2.3, Math.PI]) {
            const k = score(yaw0 + a, lift) - Math.abs(a) * .04 - lift * .08;
            if (k > best.k) best = { off: a, lift, k };
          }
        m.off = best.off; m.lift = best.lift;
      }
    }
    m.at = now; memo.set(key, m);
    const yaw = yaw0 + m.off;
    let s = spot(yaw, want, m.lift);
    const room = clearLen(lx, ly, lz, s.x, s.y, s.z, S), full = Math.hypot(s.x - lx, s.y - ly, s.z - lz);
    let fov = fov0;
    if (room < full - .05) {
      const d = Math.max(.9, (room - .18) / full * want);
      s = spot(yaw, d, m.lift * (d / want));
    }
    /* still can't fit both: widen the lens */
    if (body.length) {
      const b = backNeeded(lx, ly, lz, s.x, s.y, s.z, body, fov, aspect);
      if (b.s > .02 && b.needTan > 0) fov = clamp(Math.atan(b.needTan / .86) * 360 / Math.PI, fov0, 78);
      window.__camFitB = { s: +b.s.toFixed(2), needTan: +b.needTan.toFixed(2), aspect, fov0 };
    }
    window.__camFitLast = { hd: +hd.toFixed(2), want: +want.toFixed(2), room: +room.toFixed(2), full: +full.toFixed(2), off: m.off, walls: S.walls.length, furn: S.furn.length };
    return { x: s.x, y: s.y, z: s.z, fov };
  });
  window.__homeCamFitTest = {
    /* where you and Lucia are on screen: x, y from -1 to 1 */
    vis: () => { camera.updateMatrixWorld(); return [P.mesh, typeof mate !== 'undefined' && mate && mate.mesh].map(m => { if (!m) return 'none'; const w = new V3(); m.getWorldPosition(w); w.y += 1.1; w.project(camera); return [+w.x.toFixed(2), +w.y.toFixed(2), w.z < 1 ? 'front' : 'BEHIND']; }); },
    sizes: () => [P.mesh, typeof mate !== 'undefined' && mate && mate.mesh].map(m => { if (!m) return null; const b = new T.Box3().setFromObject(m); return [b.min, b.max].map(v => [v.x, v.y, v.z].map(n => +n.toFixed(1))); }),
    /* where your head and feet are on the bed, in the bed's own frame (head end is +z) */
    bed: () => {
      const q = placedG.find(o => o.p.id === 'bed'); if (!q) return null;
      const loc = (m, y) => { if (!m) return null; const w = new V3(0, y, 0); m.localToWorld(w); q.g.worldToLocal(w); return [w.x, w.y, w.z].map(n => +n.toFixed(2)); };
      const face = m => { if (!m) return null; const a = new V3(0, 1.83, 0), b = new V3(0, 1.83, .5); m.localToWorld(a); m.localToWorld(b); return +(b.y - a.y).toFixed(2); };
      const bb = new T.Box3().setFromObject(q.g), c = camera.position, inBed = c.x > bb.min.x && c.x < bb.max.x && c.z > bb.min.z && c.z < bb.max.z && c.y < bb.max.y;
      const her = typeof mate !== 'undefined' && mate && mate.mesh;
      return { me: { head: loc(P.mesh, 1.9), feet: loc(P.mesh, 0), faceUp: face(P.mesh) }, her: her ? { head: loc(her, 1.9), feet: loc(her, 0), faceUp: face(her) } : null, camInBed: inBed, fov: +camera.fov.toFixed(0), rot: [P.mesh.rotation.order, P.mesh.rotation.x, P.mesh.rotation.y, P.mesh.rotation.z].map(v => typeof v === 'number' ? +v.toFixed(2) : v), bedR: q.p.r, poseYaw: typeof me15 !== 'undefined' && me15 ? +me15.pose.yaw.toFixed(2) : null, pYaw: +P.yaw.toFixed(2) };
    },
    trap: () => {
      const r = P.mesh.rotation, proto = Object.getPrototypeOf(r), d = Object.getOwnPropertyDescriptor(proto, 'y'), log = window.__rotLog = [];
      const note = v => { if (typeof me15 !== 'undefined' && me15 && me15.phase === 'active' && log.length < 14) log.push(String(v).slice(0, 6) + ' ' + (new Error().stack || '').split('\n').slice(2, 8).join(' | ')); };
      Object.defineProperty(r, 'y', { get() { return d.get.call(this); }, set(v) { note(v); d.set.call(this, v); }, configurable: true });
      const s0 = r.set.bind(r); r.set = (x, y, z, o) => { note('set:' + y); return s0(x, y, z, o); };
      const dx = Object.getOwnPropertyDescriptor(proto, 'x');
      Object.defineProperty(r, 'x', { get() { return dx.get.call(this); }, set(v) { note('x:' + v); dx.set.call(this, v); }, configurable: true });
      const q = P.mesh.quaternion;
      for (const k of ['copy', 'setFromAxisAngle', 'slerp', 'identity', 'set', 'setFromEuler', 'multiply', 'premultiply', 'setFromRotationMatrix']) { const f0 = q[k].bind(q); q[k] = (...a) => { note('q.' + k); return f0(...a); }; }
      return 'ok';
    },
    upstairs: () => { try { floorNo = 1; } catch (e) {} P.y = 4; },
    last: () => [window.__camFitLast, window.__camFitB],
    cam: () => [camera.position.x, camera.position.y, camera.position.z, camera.fov].map(v => +v.toFixed(2)),
    mate: () => typeof mate !== 'undefined' && mate ? mate : null, dog: () => typeof dog14 !== 'undefined' ? dog14 : null, clearLen: (a, b, c, d, e, g, ign) => clearLen(a, b, c, d, e, g, scene_(a, b, c, 9, ign || [])) };
})();
