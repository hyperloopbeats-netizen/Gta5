/* ================= body language: head first, then the body; watch and phone when idle =================
   - Your character's head turns first toward where they are about to walk, and the body follows a
     moment later. From standing still with a big turn, the first step waits for the head. The same
     head-first turn happens whenever you change direction while walking or running.
   - Standing idle for a few seconds, they check their watch, or take out their phone and type a message
     or scroll, then put it away. Any move puts it away at once. */
(() => {
  const NECK = 1.62;
  const R = { mesh: null, head: null, body: 0, headY: 0, headX: 0, moving: false, startT: 0, bigTurn: false, idle: 0, act: null, gap: 5, phone: null };
  /* put the head (and hair, hat, face) on a pivot at the neck, so it can turn on its own */
  function rig(m) {
    R.mesh = m; R.head = null;
    if (!m || !m.arms) return;
    const skip = new Set([...(m.arms || []), ...(m.legs || []), m.gun].filter(Boolean));
    const pivot = new T.Group(); pivot.position.set(0, NECK, 0); pivot.name = 'headPivot';
    const bb = new T.Box3();
    for (const o of [...m.children]) {
      if (skip.has(o) || o.name === 'headPivot') continue;
      let cy = o.position.y;
      if (o.isMesh && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bb.copy(o.geometry.boundingBox); cy = o.position.y + (bb.min.y + bb.max.y) / 2 * o.scale.y; if (bb.min.y * o.scale.y + o.position.y < NECK - .12) continue; }
      if (cy < NECK + .04) continue;
      m.remove(o); o.position.y -= NECK; pivot.add(o);
    }
    /* a figure drawn as one merged mesh: cut it at the neck into a body part and a head part */
    if (!pivot.children.length) {
      const whole = m.children.find(o => o.isMesh && !skip.has(o) && o.geometry && o.geometry.attributes.position);
      if (whole) {
        const g = whole.geometry.index ? whole.geometry.toNonIndexed() : whole.geometry, pos = g.attributes.position, n = pos.count / 3;
        const headTri = [], bodyTri = [];
        for (let t = 0; t < n; t++) {
          let lo = 1e9; for (let k = 0; k < 3; k++) lo = Math.min(lo, pos.getY(t * 3 + k) * whole.scale.y + whole.position.y);
          (lo >= NECK - .03 ? headTri : bodyTri).push(t);
        }
        if (headTri.length && bodyTri.length) {
          const part = tris => {
            const out = new T.BufferGeometry();
            for (const [name, at] of Object.entries(g.attributes)) {
              const sz = at.itemSize, arr = new at.array.constructor(tris.length * 3 * sz);
              tris.forEach((t, i) => { for (let k = 0; k < 3 * sz; k++) arr[i * 3 * sz + k] = at.array[t * 3 * sz + k]; });
              out.setAttribute(name, new T.BufferAttribute(arr, sz, at.normalized));
            }
            out.computeBoundingSphere(); return out;
          };
          const bodyG = part(bodyTri), headG = part(headTri).translate(0, -NECK / whole.scale.y, 0);
          whole.geometry = bodyG;
          const hm = new T.Mesh(headG, whole.material); hm.castShadow = whole.castShadow; hm.receiveShadow = whole.receiveShadow;
          hm.position.set(whole.position.x, whole.position.y, whole.position.z); hm.scale.copy(whole.scale);
          pivot.add(hm);
        }
      }
    }
    if (pivot.children.length) { m.add(pivot); R.head = pivot; }
    R.body = P.yaw;
    /* a phone for idle moments, in the right hand */
    const ph = new T.Group(), b = new T.Mesh(new T.BoxGeometry(.075, .14, .012), new T.MeshStandardMaterial({ color: 0x15171c, roughness: .3, metalness: .4 }));
    const sc = new T.Mesh(new T.PlaneGeometry(.064, .122), new T.MeshBasicMaterial({ color: 0x7fd8ff }));
    sc.position.z = .007; ph.add(b, sc); ph.position.set(0, -.7, .07); ph.rotation.x = -1.2; ph.visible = false;
    m.arms[1].add(ph); R.phone = ph; R.screen = sc;
  }
  const free = () => state === 'play' && !P.car && !P.ride && !P.slide && !(typeof me15 !== 'undefined' && me15) && !window.__introCineActive && !window.__dinnerCine
    && !(typeof KO !== 'undefined' && KO) && !window.__ghostActive && !(window.__boxing && window.__boxing.on) && !(typeof swim !== 'undefined' && swim.on);
  const upright = () => P.mesh && Math.abs(P.mesh.rotation.x) < .01 && Math.abs(P.mesh.rotation.z) < .01;
  const aiming = () => P.aim > 0 || (typeof aimAmt !== 'undefined' && aimAmt > .5) || (typeof firing !== 'undefined' && firing);
  const wantDir = () => (typeof move !== 'undefined' && move.prevDir !== null && move.prevDir !== undefined) ? move.prevDir : P.yaw;

  /* the first step waits for the head on a big turn from standing */
  const _upBL = updatePlayer;
  updatePlayer = dt => {
    const x0 = P.x, z0 = P.z;
    _upBL(dt);
    if (!free()) { R.moving = false; return; }
    const sp = Math.hypot(P.x - x0, P.z - z0) / Math.max(dt, 1e-4), moving = sp > .4;
    if (moving && !R.moving) { R.startT = 0; R.bigTurn = Math.abs(angDiff(wantDir(), R.body)) > .9; }
    R.moving = moving;
    if (moving && R.bigTurn && (R.startT += dt) < .2) { P.x = lerp(x0, P.x, .2); P.z = lerp(z0, P.z, .2); }
  };

  function endAct() {
    if (!R.act) return;
    R.act = null; if (R.phone) R.phone.visible = false; R.gap = 5 + Math.random() * 5;
  }
  const pose = FXM.guard('body language', dt => {
    const m = P.mesh; if (!m || !m.arms) return;
    if (m !== R.mesh) rig(m);
    const ok = free() && upright() && (P.y || 0) < .05;
    if (!ok || aiming()) {
      /* something else is posing you: the head goes straight and the body is the game's own */
      endAct(); R.idle = 0; R.body = P.yaw; R.headY *= .5; R.headX *= .5;
      if (R.head) R.head.rotation.set(0, 0, 0);
      return;
    }
    /* head first, then the body */
    const want = wantDir(), gap = angDiff(want, R.body);
    const lead = R.moving ? 1.05 : .7;
    R.headY += (clamp(gap, -lead, lead) - R.headY) * Math.min(1, dt * 16);
    const follow = Math.abs(gap) > .25 ? (Math.abs(R.headY) > .45 || Math.abs(gap) < .6 ? 7.5 : 2.5) : 9;
    R.body += gap * Math.min(1, dt * follow);
    m.rotation.y = R.body;
    let hx = 0, hy = R.headY;
    /* idle: the watch, or the phone */
    const still = !R.moving && !(typeof keys !== 'undefined' && (keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD)) && !(typeof stick !== 'undefined' && (Math.abs(stick.x) > .1 || Math.abs(stick.y) > .1));
    if (!still) { endAct(); R.idle = 0; }
    else {
      R.idle += dt;
      if (!R.act && R.idle > 4 && (R.gap -= dt) <= 0) {
        const r = Math.random();
        R.act = { kind: r < .4 ? 'watch' : r < .7 ? 'type' : 'scroll', t: 0 };
        R.act.dur = R.act.kind === 'watch' ? 2.6 : 5.5 + Math.random() * 2;
      }
    }
    if (R.act) {
      const a = R.act; a.t += dt;
      const inK = clamp(a.t / .45, 0, 1), outK = clamp((a.dur - a.t) / .45, 0, 1), k = Math.min(inK, outK);
      const e = k * k * (3 - 2 * k);
      const [al, ar] = m.arms;
      if (a.kind === 'watch') {
        al.rotation.x = lerp(al.rotation.x, -1.45, e); al.rotation.z = lerp(al.rotation.z, .95, e); al.rotation.y = lerp(0, -.3, e);
        hx = .5 * e; hy = lerp(hy, .32, e);
      } else {
        if (R.phone) R.phone.visible = e > .3;
        const tap = a.kind === 'type' ? Math.sin(a.t * 24) * .04 : Math.sin(a.t * 3) * .06;
        ar.rotation.x = lerp(ar.rotation.x, -1.3 + tap, e); ar.rotation.z = lerp(ar.rotation.z, -.5, e);
        al.rotation.x = lerp(al.rotation.x, -1.15 - tap * .5, e); al.rotation.z = lerp(al.rotation.z, .5, e);
        hx = .55 * e; hy = lerp(hy, 0, e);
        if (R.screen) R.screen.material.color.setHSL(.55, .7, a.kind === 'type' ? .62 + Math.sin(a.t * 9) * .04 : .6 + Math.sin(a.t * 2) * .08);
      }
      if (a.t >= a.dur) endAct();
    }
    R.headX += (hx - R.headX) * Math.min(1, dt * 8);
    if (R.head) R.head.rotation.set(R.headX, hy, 0, 'YXZ');
  });
  const _tickBL = tick;
  tick = dt => { _tickBL(dt); pose(Math.min(.05, Math.max(.001, dt || .016))); };
  window.__bodyLang = { get act() { return R.act && R.act.kind; }, get head() { return R.head ? +R.head.rotation.y.toFixed(2) : null; }, get body() { return +R.body.toFixed(2); }, get rigged() { return !!R.head; }, get idle() { return +R.idle.toFixed(1); } };
})();
