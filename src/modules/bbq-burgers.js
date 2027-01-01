/* ================= the backyard barbecue: flipping burgers =================
   Use the barbecue behind the house ("Fire up the grill") and the grill comes alive: hot coals glow
   under the grate, four burgers sizzle and smoke, and you flip them one after another with a spatula
   (each one lifts, turns over in the air and lands). Each side browns as it cooks, and cooked burgers
   go onto buns on the side plate, with cheese and lettuce, and new patties go on. Getting up puts the
   grill out. */
(() => {
  const std = (c, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .7 }, o));
  const RAW = new T.Color(0xc4675a), DONE = new T.Color(0x4a2a16);
  const M = { grate: std(0xb9bec6, { metalness: .8, roughness: .35 }), coal: new T.MeshBasicMaterial({ color: 0xff5a1f }), bun: std(0xd99a4e), seed: std(0xf6eccf),
    cheese: std(0xf3c23a), lettuce: std(0x5cb043), plate: std(0xf4f1e8, { roughness: .3 }), steel: std(0xd8dde4, { metalness: .9, roughness: .25 }), wood: std(0x6b4424) };
  const B = { on: false, p: null, g: null, patties: [], stacks: [], t: 0, next: 1.1, flip: null, sizzle: 0, spat: null, done: 0 };
  const cyl = (r, h, m, s = 16) => new T.Mesh(new T.CylinderGeometry(r, r, h, s), m);
  const TOP = 1.51;

  function newPatty(i) {
    const m = std(0xc4675a), o = cyl(.085, .035, m); o.position.set(-.45 + i * .3, TOP + .02, .02);
    B.g.add(o); return { o, m, side: 0, cook: [0, 0], slot: i };
  }
  function build(p) {
    const g = new T.Group(); g.position.set(p.x, p.y || 0, p.z); g.rotation.y = p.r || 0; scene.add(g);
    B.g = g; B.p = p; B.patties = []; B.stacks = []; B.t = 0; B.next = 1.1; B.flip = null; B.done = 0;
    /* glowing coals and the grate */
    const coal = new T.Mesh(new T.BoxGeometry(1.2, .02, .56), M.coal); coal.position.set(0, TOP - .02, 0); g.add(coal);
    for (let i = 0; i < 11; i++) { const bar = new T.Mesh(new T.BoxGeometry(1.26, .012, .012), M.grate); bar.position.set(0, TOP, -.25 + i * .05); g.add(bar); }
    const light = new T.PointLight(0xff7a2a, 1.6, 3.2, 2); light.position.set(0, TOP + .25, 0); g.add(light); B.light = light;
    for (let i = 0; i < 4; i++) B.patties.push(newPatty(i));
    /* the side plate with buns */
    const plate = cyl(.2, .02, M.plate, 24); plate.position.set(.95, TOP - .28, -.05); g.add(plate); B.plate = plate;
    /* a spatula in your right hand */
    const s = new T.Group(), h = new T.Mesh(new T.BoxGeometry(.025, .26, .025), M.wood), bl = new T.Mesh(new T.BoxGeometry(.12, .012, .15), M.steel);
    h.position.set(0, -.13, 0); bl.position.set(0, -.27, .06); s.add(h, bl); B.spat = s;
    const arm = P.mesh && P.mesh.arms && P.mesh.arms[1]; if (arm) { s.position.set(0, -.68, .04); arm.add(s); }
  }
  function clear() {
    if (B.g) scene.remove(B.g);
    if (B.spat && B.spat.parent) B.spat.parent.remove(B.spat);
    Object.assign(B, { on: false, p: null, g: null, patties: [], stacks: [], flip: null, spat: null });
  }
  function serve(pt) {
    /* a burger on a bun, on the side plate */
    const n = B.stacks.length % 4, s = new T.Group();
    s.position.set(.95 + (n % 2) * .11 - .055, TOP - .26, -.05 + Math.floor(n / 2) * .11 - .055);
    const low = cyl(.05, .025, M.bun); low.position.y = .012;
    const meat = cyl(.052, .02, pt.m); meat.position.y = .035;
    const ch = new T.Mesh(new T.BoxGeometry(.09, .006, .09), M.cheese); ch.position.y = .048; ch.rotation.y = .4;
    const lt = cyl(.056, .006, M.lettuce, 10); lt.position.y = .054;
    const top = new T.Mesh(new T.SphereGeometry(.05, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.bun); top.position.y = .058; top.scale.y = .7;
    s.add(low, meat, ch, lt, top); for (let i = 0; i < 4; i++) { const sd = new T.Mesh(new T.SphereGeometry(.006, 4, 3), M.seed); sd.position.set(Math.cos(i * 1.6) * .025, .088, Math.sin(i * 1.6) * .025); s.add(sd); }
    B.g.add(s); B.stacks.push(s);
    if (B.stacks.length > 4) B.g.remove(B.stacks.shift());
  }
  const step = FXM.guard('barbecue', dt => {
    const m = typeof me15 !== 'undefined' ? me15 : null;
    const cooking = m && m.spec && m.spec.p && m.spec.p.id === 'bbq' && m.phase === 'active' && state === 'play';
    if (!cooking) { if (B.on) clear(); return; }
    if (!B.on || B.p !== m.spec.p) { clear(); B.on = true; build(m.spec.p); }
    B.t += dt;
    /* the burgers cook, one side at a time, browning as they go */
    for (const pt of B.patties) {
      if (B.flip && B.flip.pt === pt) continue;
      pt.cook[pt.side] = Math.min(1, pt.cook[pt.side] + dt / 7);
      pt.m.color.copy(RAW).lerp(DONE, pt.cook[pt.side] * .9);
    }
    /* pick the burger whose side is most done and flip it, or serve it when both sides are cooked */
    if (!B.flip && (B.next -= dt) <= 0) {
      const pt = B.patties.slice().sort((a, b) => b.cook[b.side] - a.cook[a.side])[0];
      if (pt) B.flip = { pt, t: 0, serve: pt.cook[0] > .85 && pt.cook[1] > .85, x: pt.o.position.x };
      B.next = 1.6 + Math.random() * .6;
    }
    let reach = 0, lift = 0;
    if (B.flip) {
      const f = B.flip, k = f.t / .9; f.t += dt;
      reach = Math.sin(Math.min(1, k) * Math.PI);
      if (!f.serve) {
        /* up, over and down */
        const a = clamp((k - .25) / .55, 0, 1);
        lift = Math.sin(a * Math.PI);
        f.pt.o.position.y = TOP + .02 + lift * .32;
        f.pt.o.rotation.x = a * Math.PI;
        if (f.t - dt < .5 && f.t >= .5) try { Audio_.noise(.08, .1, 1800); } catch (e) {}
        if (k >= 1) { f.pt.o.rotation.x = 0; f.pt.o.position.y = TOP + .02; f.pt.side = 1 - f.pt.side; f.pt.m.color.copy(RAW).lerp(DONE, f.pt.cook[f.pt.side] * .9); B.flip = null; try { Audio_.noise(.3, .12, 2600); } catch (e) {} }
      } else {
        /* onto a bun on the side plate, and a new one goes on the grill */
        const a = clamp((k - .2) / .6, 0, 1);
        f.pt.o.position.set(lerp(f.x, .95, a), TOP + .02 + Math.sin(a * Math.PI) * .3, lerp(.02, -.05, a));
        if (k >= 1) { serve(f.pt); B.g.remove(f.pt.o); const i = B.patties.indexOf(f.pt); B.patties[i] = newPatty(f.pt.slot); B.done++; B.flip = null; try { Audio_.tone(660, .08, .06, 'triangle'); } catch (e) {} }
      }
    }
    /* your arm and the spatula follow the flip */
    const arm = P.mesh && P.mesh.arms && P.mesh.arms[1], arm0 = P.mesh && P.mesh.arms && P.mesh.arms[0];
    if (arm) { arm.rotation.x = -1.05 - reach * .45 - lift * .35; arm.rotation.z = -.15 + (B.flip ? (B.flip.x || 0) * .4 : 0); }
    if (arm0) { arm0.rotation.x = -.5; arm0.rotation.z = .1; }
    if (B.spat) B.spat.rotation.x = -.3 - lift * 1.2;
    /* smoke and sizzle */
    if ((B.sizzle -= dt) <= 0) {
      B.sizzle = .35 + Math.random() * .3;
      try { Audio_.noise(.25, .035, 3200); } catch (e) {}
      if (typeof puff === 'function') { const w = new T.Vector3(-.45 + Math.random() * .9, TOP + .1, 0); B.g.localToWorld(w); puff('smoke', w.x, w.y, w.z, 1, .2, .25, .5, .5); }
    }
    if (B.light) B.light.intensity = 1.4 + Math.sin(B.t * 13) * .25 + Math.sin(B.t * 5.3) * .15;
  });
  const _tickBBQ = tick;
  tick = dt => { _tickBBQ(dt); step(Math.min(.05, Math.max(.001, dt || .016))); };
  window.__bbq = { get on() { return B.on; }, get served() { return B.done; }, get patties() { return B.patties.map(p => p.cook.map(v => +v.toFixed(2)).join('/')); }, get flipping() { return !!B.flip; } };
})();
