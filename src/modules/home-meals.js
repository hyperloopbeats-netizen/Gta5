/* ================= dinner at home =================
   Sitting down at your dining table at home is a meal: two plates with food appear in front of you and
   whoever sits across from you, you eat (the food on the plate goes down bite by bite) and the meal bar
   fills all the way up over about eight seconds. Getting up clears the table. */
(() => {
  const M = { on: false, spec: null, plates: [], t: 0, start: 0, said: false };
  const plateM = mat(0xf4f1e8, { roughness: .4 }), foodMs = [cm(0xc9762f), cm(0x4f9a3a), cm(0xe8c15a), cm(0x9b3b2a)];
  const plateG = new T.CylinderGeometry(.19, .16, .03, 18), bowlG = new T.SphereGeometry(.1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  function plateAt(tbl, tx, tz) {
    /* on the table top, 0.38 m in from its centre toward where the diner sits, kept on the top */
    const top = (tbl.y || 0) + .855, dx = tx - tbl.x, dz = tz - tbl.z, d = Math.hypot(dx, dz) || 1;
    const r = tbl.r || 0, c = Math.cos(r), s = Math.sin(r);
    let lx = (dx * c - dz * s) / d * .38, lz = (dx * s + dz * c) / d * .38;
    lx = clamp(lx * 2.2, -.85, .85); lz = clamp(lz, -.38, .38);
    const g = new T.Group();
    g.position.set(tbl.x + lx * c + lz * s, top, tbl.z - lx * s + lz * c);
    g.add(new T.Mesh(plateG, plateM));
    const food = new T.Group(); food.position.y = .02; g.add(food);
    for (let i = 0; i < 3; i++) { const m = new T.Mesh(bowlG, foodMs[(i + (tx > tbl.x ? 1 : 0)) % foodMs.length]); m.position.set((i - 1) * .07, 0, (i % 2) * .05 - .02); m.scale.set(.8, .55, .8); food.add(m); }
    scene.add(g); return { g, food };
  }
  function clear() { for (const p of M.plates) scene.remove(p.g); M.plates = []; M.on = false; M.spec = null; }
  function start(spec) {
    clear(); M.on = true; M.spec = spec; M.t = 0; M.start = save.food; M.said = false;
    const tbl = spec.pairTable; if (!tbl) return;
    const mine = spec.p || P; M.plates.push(plateAt(tbl, mine.x, mine.z));
    if (spec.oppChair) M.plates.push(plateAt(tbl, spec.oppChair.x, spec.oppChair.z));
    banner('Dinner at home', 'Eat up: your meal bar is filling', '#8ff0a4', 2.2);
  }
  const step = FXM.guard('home meals', dt => {
    const m = typeof me15 !== 'undefined' ? me15 : null;
    const dining = m && m.spec && m.spec.mode === 'dine' && m.spec.pairTable && m.phase !== 'exit' && state === 'play';
    if (!dining) { if (M.on) clear(); return; }
    if (!M.on || M.spec !== m.spec) start(m.spec);
    if (m.phase !== 'active') return;
    M.t += dt;
    const k = clamp(M.t / 8, 0, 1);
    if (save.hunger !== 'off') save.food = Math.max(save.food, M.start + (100 - M.start) * k);
    if (typeof hungerSaid !== 'undefined') hungerSaid = 0;
    /* the food goes down bite by bite */
    const left = 1 - k * .85;
    for (const p of M.plates) p.food.scale.setScalar(Math.max(.15, left));
    /* fork to mouth with the right hand about once a second */
    const bite = Math.max(0, Math.sin(M.t * 5.5)), arm = P.mesh && P.mesh.arms && P.mesh.arms[1];
    if (arm && k < 1) arm.rotation.x = -1.0 - bite * 1.25;
    if (Math.floor(M.t * 5.5 / Math.PI / 2) !== Math.floor((M.t - dt) * 5.5 / Math.PI / 2) && k < 1 && typeof SFX !== 'undefined' && SFX.munch) SFX.munch();
    if (k >= 1 && !M.said) { M.said = true; if (typeof persist === 'function') persist(); banner('Full', 'Meal bar 100%', '#8ff0a4', 2); }
  });
  const _tickHM = tick;
  tick = dt => { _tickHM(dt); step(dt); };
  window.__homeMeal = { get on() { return M.on; }, get plates() { return M.plates.length; }, get t() { return M.t; } };
})();
