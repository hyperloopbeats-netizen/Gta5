/* ================= gas stations: the AIM Vancouver logo, and a super explosion =================
   Every gas station carries the AIM Vancouver music logo on both sides of its canopy and on a tall sign
   by the road. An explosion that reaches a station sets off the whole place: the pumps go up one after
   another in a chain of blasts, a fireball rolls up through the canopy, the canopy drops, and the
   station burns for a while. It is rebuilt about two minutes later. */
(() => {
  const list = window.__gasStationList || [], tex = window.__aimLogoTex;
  const logoM = tex ? new T.MeshStandardMaterial({ map: tex, transparent: true, roughness: .5, side: T.DoubleSide, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .25 }) : null;
  const burntM = mat(0x1a1612, { roughness: 1 });
  for (const st of list) {
    if (!st.grp || !logoM) continue;
    const y = st.canopyY + .05, d = st.canopyD / 2 + 1.2 + .14;
    for (const z of [1.2 + d, 1.2 - d]) { const m = new T.Mesh(new T.PlaneGeometry(4.2, 1.6), logoM); m.position.set(st.canopyW / 2 - 3, y, z); if (z < 1.2) m.rotation.y = Math.PI; st.grp.add(m); }
    /* a tall sign by the road */
    const pole = box(.3, 7, .3, mat(0x2a2d33), -st.canopyW / 2 - 2.5, 3.5, st.canopyD / 2 + 4, st.grp);
    const board = new T.Mesh(new T.PlaneGeometry(4, 2), logoM); board.position.set(-st.canopyW / 2 - 2.5, 7.6, st.canopyD / 2 + 4.2); st.grp.add(board);
    void pole;
  }
  const centre = st => { const w = st.toWorld ? st.toWorld(0, 1.2) : { x: st.cx, z: st.cz }; return w; };
  let chain = [];
  const _blastGB = blast;
  blast = (x, y, z, radius, power) => {
    _blastGB(x, y, z, radius, power);
    if (power < 20) return;
    for (const st of list) {
      if (st.blown) continue;
      const c = centre(st);
      if (Math.hypot(c.x - x, c.z - z) > (radius || 6) + 9) continue;
      st.blown = performance.now();
      /* the chain: every pump and the store go up, then the fireball */
      const spots = [[-5, 1.2], [0, 1.2], [5, 1.2], [-5, 3.4], [5, 3.4], [0, -6]];
      spots.forEach(([lx, lz], i) => { const w = st.toWorld ? st.toWorld(lx, lz) : { x: c.x + lx, z: c.z + lz }; chain.push({ t: .18 + i * .2, x: w.x, z: w.z, st, big: false }); });
      chain.push({ t: 1.5, x: c.x, z: c.z, st, big: true });
      if (typeof say === 'function') say('Dispatch', 'Explosion at ' + (st.brand ? st.brand.name : 'a gas station') + '! All units, fire crews on the way.');
    }
  };
  const fireballs = [];
  const step = FXM.guard('gas boom', dt => {
    for (let i = chain.length - 1; i >= 0; i--) {
      const b = chain[i]; if ((b.t -= dt) > 0) continue;
      chain.splice(i, 1);
      _blastGB(b.x, .6, b.z, b.big ? 18 : 9, b.big ? 260 : 140);
      if (typeof shake !== 'undefined') shake = Math.max(shake, b.big ? 1.6 : 1);
      if (b.big) {
        /* a fireball rolling up through the canopy */
        const s = new T.Mesh(new T.SphereGeometry(1, 16, 12), new T.MeshBasicMaterial({ color: 0xffa23a, transparent: true, opacity: .95, toneMapped: false }));
        s.position.set(b.x, 3, b.z); scene.add(s); fireballs.push({ s, t: 0 });
        const l = new T.PointLight(0xff8a2a, 30, 90, 1.5); l.position.set(b.x, 6, b.z); scene.add(l); fireballs.push({ l, t: 0 });
        /* the canopy drops and everything is burnt black */
        const st = b.st; st.saved = [];
        st.grp.traverse(o => { if (o.isMesh && o.material !== logoM) { st.saved.push([o, o.material]); o.material = burntM; } });
        st.grp.children.forEach(o => { if (o.position.y > st.canopyY - 1) { o.userData.y0 = o.position.y; o.userData.rz0 = o.rotation.z; o.position.y -= 2.6; o.rotation.z += (Math.random() - .5) * .25; } });
        st.burnT = 40;
        try { Audio_.noise(2.4, 1, 180); Audio_.tone(32, 1.6, .8, 'sine'); } catch (e) {}
      }
    }
    for (let i = fireballs.length - 1; i >= 0; i--) {
      const f = fireballs[i]; f.t += dt;
      if (f.s) { const k = f.t / 2.4; f.s.scale.setScalar(2 + k * 14); f.s.position.y = 3 + k * 16; f.s.material.opacity = Math.max(0, .95 - k); f.s.material.color.setHSL(.08 - k * .06, 1, .55 - k * .3); if (k >= 1) { scene.remove(f.s); fireballs.splice(i, 1); } }
      else if (f.l) { f.l.intensity = Math.max(0, 30 - f.t * 12); if (f.t > 2.6) { scene.remove(f.l); fireballs.splice(i, 1); } }
    }
    /* burning for a while, then rebuilt */
    for (const st of list) {
      if (st.burnT > 0) {
        st.burnT -= dt;
        if (Math.random() < dt * 6 && typeof puff === 'function') { const c = centre(st); puff('fire', c.x + (Math.random() - .5) * 12, 1, c.z + (Math.random() - .5) * 8, 2, 1.5, .7, .6); puff('smoke', c.x, 4, c.z, 1, 3, 1.4, 2.2); }
      }
      if (st.blown && performance.now() - st.blown > 120000 && !chain.some(b => b.st === st)) {
        for (const [o, m] of st.saved || []) o.material = m;
        st.grp.children.forEach(o => { if (o.userData.y0 !== undefined) { o.position.y = o.userData.y0; o.rotation.z = o.userData.rz0; delete o.userData.y0; } });
        st.blown = 0; st.saved = null; st.burnT = 0;
      }
    }
  });
  const _tickGB = tick;
  tick = dt => { _tickGB(dt); step(Math.min(.05, Math.max(.001, dt || .016))); };
  window.__gasBoom = { get stations() { return list.length; }, get blown() { return list.filter(s => s.blown).length; }, get logos() { return list.length && logoM ? list.length * 3 : 0; }, boom: i => { const c = centre(list[i || 0]); blast(c.x, .5, c.z, 6, 100); } };
})();
