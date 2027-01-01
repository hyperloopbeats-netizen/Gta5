/* =====================================================================
   BREAKING GLASS AND BLOOD SPLATTERS
   Glass: every break now throws shards of three shapes along the hit,
   big sheets that fall, hit the ground and break again, fine glitter
   that catches the light, and a carpet of small shards that stays on
   the ground for a while and crunches when you walk over it.
   Blood: hits spray a mist, leave splatter marks stretched in the
   direction of the shot on the ground and on walls behind, cars that
   run people over leave smears, and the screen gets a splash when you
   are hurt badly.
   ===================================================================== */
try {
  const TOUCH_ = typeof TOUCH !== 'undefined' && TOUCH;
  const M = new T.Matrix4(), Qa = new T.Quaternion(), Ea = new T.Euler(), Va = new T.Vector3(), Sa = new T.Vector3(), Z1 = new T.Vector3(0, 0, 1);
  const HIDE_ = new T.Matrix4().makeScale(0, 0, 0);
  const inst = (geo, material, n) => { const m = new T.InstancedMesh(geo, material, n); m.frustumCulled = false; m.userData.dyn = true; for (let i = 0; i < n; i++) m.setMatrixAt(i, HIDE_); scene.add(m); return m; };

  /* ---------- glass ---------- */
  const glassM = new T.MeshPhysicalMaterial({ color: 0xcfeaff, metalness: .15, roughness: .03, clearcoat: 1, transparent: true, opacity: .62, side: T.DoubleSide, emissive: 0x2a5068, emissiveIntensity: .6 });
  const tri = (pts) => { const g = new T.BufferGeometry().setFromPoints(pts.map(([x, y]) => new T.Vector3(x, y, 0))); g.computeVertexNormals(); return g; };
  const SHAPES = [
    tri([[-.1, -.07], [.12, -.02], [-.01, .13]]),
    tri([[-.05, -.16], [.05, -.14], [.02, .17], [-.05, -.16], [.02, .17], [-.04, .12]]),
    tri([[-.16, -.05], [.15, -.08], [.06, .07], [-.16, -.05], [.06, .07], [-.1, .09]]),
  ];
  const N_SH = TOUCH_ ? 150 : 260;
  const shardMeshes = SHAPES.map(g => inst(g, glassM, N_SH));
  const shards = SHAPES.map(() => Array.from({ length: N_SH }, () => ({ t: 0 })));
  const next = [0, 0, 0];
  const sheetGeo = new T.PlaneGeometry(1, 1);
  const N_SHEET = TOUCH_ ? 10 : 18, sheetMesh = inst(sheetGeo, glassM, N_SHEET), sheets = Array.from({ length: N_SHEET }, () => ({ t: 0 }));
  let sheetAt = 0;
  /* fine glitter */
  const N_G = TOUCH_ ? 160 : 320, gPos = new Float32Array(N_G * 3).fill(-999), gLife = new Float32Array(N_G), gVel = new Float32Array(N_G * 3);
  const gGeo = new T.BufferGeometry(); gGeo.setAttribute('position', new T.BufferAttribute(gPos, 3));
  const glitter = new T.Points(gGeo, new T.PointsMaterial({ color: 0xe8f6ff, size: .06, transparent: true, opacity: .9, depthWrite: false, blending: T.AdditiveBlending }));
  glitter.frustumCulled = false; scene.add(glitter);
  let gAt = 0;
  const carpet = []; /* settled shards you can crunch */

  function addShard(x, y, z, vx, vy, vz, big) {
    const k = Math.random() * 3 | 0, i = next[k]++ % N_SH;
    Object.assign(shards[k][i], { t: rand(7, 12), x, y, z, vx, vy, vz, rx: rand(6.3), ry: rand(6.3), wx: rand(-14, 14), wy: rand(-10, 10), s: big ? rand(1.1, 1.9) : rand(.5, 1.2), rest: false });
  }
  function burst(x, y, z, n, dx, dz) {
    if (Math.hypot(x - P.x, z - P.z) > 110) return;
    const d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, pow = clamp(d / 6, .4, 2.2);
    const cnt = Math.min(TOUCH_ ? 26 : 44, Math.round(n * 1.4) + 6);
    for (let k = 0; k < cnt; k++) {
      const sp = rand(1.5, 6.5) * pow, spread = rand(-.9, .9);
      addShard(x + rand(-.6, .6), y + rand(-.6, .6), z + rand(-.6, .6), ux * sp - uz * spread * 3, rand(-.5, 3.5), uz * sp + ux * spread * 3, k < 3);
    }
    /* a couple of big sheets slide down and break again on the ground */
    for (let k = 0; k < (n > 6 ? 2 : 1); k++) {
      const s = sheets[sheetAt++ % N_SHEET];
      Object.assign(s, { t: 4, x: x + rand(-.5, .5), y: y + rand(0, .6), z: z + rand(-.5, .5), vx: ux * rand(.4, 1.6), vy: rand(0, 1), vz: uz * rand(.4, 1.6), r: rand(6.3), w: rand(-3, 3), tilt: rand(-.5, .5), sx: rand(.5, 1.1), sy: rand(.6, 1.3) });
    }
    for (let k = 0; k < (TOUCH_ ? 18 : 34); k++) {
      const i = gAt++ % N_G; gPos[i * 3] = x; gPos[i * 3 + 1] = y; gPos[i * 3 + 2] = z;
      gVel[i * 3] = ux * rand(1, 5) + rand(-2, 2); gVel[i * 3 + 1] = rand(0, 4); gVel[i * 3 + 2] = uz * rand(1, 5) + rand(-2, 2); gLife[i] = rand(.6, 1.6);
    }
    /* a bright tinkle tail after the crash */
    const ac = Audio_.ctx, vol = clamp(.12 - Math.hypot(x - P.x, z - P.z) / 700, 0, .12);
    if (ac && vol > .01) for (let k = 0; k < 7; k++) Audio_.tone(rand(3200, 7800), rand(.03, .09), vol * rand(.4, 1), 'sine');
    setTimeout(() => { for (let k = 0; k < 4; k++) Audio_.tone(rand(4000, 8500), .05, vol * .5, 'triangle'); }, 260 + Math.random() * 200);
  }
  const _shatterGB = shatter;
  shatter = (x, y, z, n, dx = 0, dz = 0) => { _shatterGB(x, y, z, n, dx, dz); FXM.guard('glass burst', burst)(x, y, z, n || 8, dx || 0, dz || 0); };

  function stepGlass(dt) {
    for (let k = 0; k < 3; k++) {
      const arr = shards[k], mesh = shardMeshes[k]; let dirty = false;
      for (let i = 0; i < N_SH; i++) {
        const s = arr[i]; if (s.t <= 0) continue; dirty = true; s.t -= dt;
        if (s.t <= 0) { mesh.setMatrixAt(i, HIDE_); continue; }
        if (!s.rest) {
          s.vy -= 17 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.rx += s.wx * dt; s.ry += s.wy * dt;
          if (s.y < .04) {
            s.y = .04;
            if (Math.abs(s.vy) > 2.2) { s.vy = -s.vy * .25; s.vx *= .5; s.vz *= .5; s.wx *= .5; }
            else { s.rest = true; s.rx = -Math.PI / 2; s.ry = rand(6.3); if (carpet.length < 160) carpet.push({ x: s.x, z: s.z, t: s.t }); }
          }
        }
        const fadeK = s.t < 1.2 ? s.t / 1.2 : 1;
        Ea.set(s.rx, s.ry, 0); Qa.setFromEuler(Ea); Sa.setScalar(s.s * fadeK);
        M.compose(Va.set(s.x, s.y, s.z), Qa, Sa); mesh.setMatrixAt(i, M);
      }
      if (dirty) mesh.instanceMatrix.needsUpdate = true;
    }
    let sDirty = false;
    for (let i = 0; i < N_SHEET; i++) {
      const s = sheets[i]; if (s.t <= 0) continue; sDirty = true; s.t -= dt;
      s.vy -= 14 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.r += s.w * dt;
      if (s.y < .3 || s.t <= 0) {
        /* breaks again where it lands */
        for (let k = 0; k < 9; k++) addShard(s.x, .3, s.z, rand(-3, 3), rand(1, 3.5), rand(-3, 3));
        const vol = clamp(.1 - Math.hypot(s.x - P.x, s.z - P.z) / 600, 0, .1); if (vol > .01) { if (SFX.glass) SFX.glass(vol * 3); }
        s.t = 0; sheetMesh.setMatrixAt(i, HIDE_); continue;
      }
      Ea.set(s.tilt, s.r, 0); Qa.setFromEuler(Ea); Sa.set(s.sx, s.sy, 1);
      M.compose(Va.set(s.x, s.y, s.z), Qa, Sa); sheetMesh.setMatrixAt(i, M);
    }
    if (sDirty) sheetMesh.instanceMatrix.needsUpdate = true;
    let gd = false;
    for (let i = 0; i < N_G; i++) {
      if (gLife[i] <= 0) continue; gd = true; gLife[i] -= dt;
      if (gLife[i] <= 0) { gPos[i * 3 + 1] = -999; continue; }
      gVel[i * 3 + 1] -= 9 * dt; for (let a = 0; a < 3; a++) gPos[i * 3 + a] += gVel[i * 3 + a] * dt;
      if (gPos[i * 3 + 1] < .03) { gPos[i * 3 + 1] = .03; gVel[i * 3] *= .3; gVel[i * 3 + 2] *= .3; gVel[i * 3 + 1] = 0; }
    }
    if (gd) { gGeo.attributes.position.needsUpdate = true; glitter.material.opacity = .6 + Math.random() * .4; }
    /* crunch underfoot */
    for (let i = carpet.length - 1; i >= 0; i--) {
      const c = carpet[i]; c.t -= dt; if (c.t <= 0) { carpet.splice(i, 1); continue; }
      if (!P.car && Math.abs(c.x - P.x) < .6 && Math.abs(c.z - P.z) < .6 && (P.y || 0) < .5 && Math.hypot(move.vx || 0, move.vz || 0) > 1 && SFX.gate && SFX.gate('crunch', 240)) {
        Audio_.noise(.05, .07, 4200); Audio_.tone(rand(3000, 6000), .03, .03, 'triangle');
      }
    }
  }

  /* ---------- blood ---------- */
  const splatTex = k => canvasTex(128, 128, g => {
    g.clearRect(0, 0, 128, 128);
    const rnd = (a => () => (a = (a * 16807) % 2147483647) / 2147483647)(7 + k * 97);
    g.fillStyle = '#7d0a10';
    g.beginPath(); g.ellipse(44, 64, 26 + rnd() * 8, 16 + rnd() * 6, 0, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 26; i++) {
      const a = (rnd() - .5) * 1.1, r = 26 + rnd() * 80, x = 44 + Math.cos(a) * r, y = 64 + Math.sin(a) * r * .55, s = 1.5 + rnd() * 5 * (1 - r / 130);
      g.beginPath(); g.ellipse(x, y, s * 1.6, s, a, 0, Math.PI * 2); g.fill();
      if (rnd() < .5) { g.lineWidth = s * .8; g.strokeStyle = '#6a080d'; g.beginPath(); g.moveTo(44 + Math.cos(a) * 24, 64 + Math.sin(a) * 14); g.lineTo(x, y); g.stroke(); }
    }
    g.globalAlpha = .35; g.fillStyle = '#b8141c'; g.beginPath(); g.ellipse(40, 60, 14, 8, 0, 0, Math.PI * 2); g.fill();
  });
  const SPL = [0, 1, 2].map(splatTex);
  const splatMs = SPL.map(t => new T.MeshStandardMaterial({ map: t, transparent: true, roughness: .25, metalness: .2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
  const N_SP = TOUCH_ ? 60 : 110;
  const splatMeshes = splatMs.map(m => inst(new T.PlaneGeometry(1, 1), m, N_SP));
  const spAt = [0, 0, 0];
  const splats = splatMeshes.map(() => Array.from({ length: N_SP }, () => ({ t: 0 })));
  /* lay a splat flat on a surface, long axis along the direction of travel */
  function splat(x, y, z, size, ux, uz, nx = 0, ny = 1, nz = 0, life = 45) {
    const k = Math.random() * 3 | 0, i = spAt[k]++ % N_SP;
    const n = Va.set(nx, ny, nz).normalize();
    Qa.setFromUnitVectors(Z1, n);
    const spin = ny > .5 ? Math.atan2(uz, ux) : rand(-.4, .4) - Math.PI / 2;
    const rq = new T.Quaternion().setFromAxisAngle(Z1, ny > .5 ? -spin : spin); Qa.multiply(rq);
    M.compose(new T.Vector3(x + nx * .02, y + ny * .02, z + nz * .02), Qa, Sa.set(size * 1.9, size, 1));
    splatMeshes[k].setMatrixAt(i, M); splatMeshes[k].instanceMatrix.needsUpdate = true;
    splats[k][i] = { t: life, m: M.clone() };
  }
  /* blood mist at the wound */
  const mistM = new T.SpriteMaterial({ map: canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(170,16,24,.85)'); gr.addColorStop(1, 'rgba(120,8,14,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false });
  const mists = [];
  const mist = (x, y, z, s) => { if (mists.length > 12) { const o = mists.shift(); scene.remove(o.sp); } const sp = new T.Sprite(mistM.clone()); sp.position.set(x, y, z); sp.scale.setScalar(s); scene.add(sp); mists.push({ sp, t: .45, s }); };
  const _hitPedGB = hitPed;
  hitPed = (p, dmg, by) => {
    const alive = p && !p.dead; _hitPedGB(p, dmg, by);
    FXM.guard('blood splat', () => {
      if (!alive || !(dmg > 0) || Math.hypot(p.x - P.x, p.z - P.z) > 90) return;
      let ux = p.x - P.x, uz = p.z - P.z; const d = Math.hypot(ux, uz) || 1; ux /= d; uz /= d;
      const base = p.y || 0, big = clamp(dmg / 40, .4, 1.6);
      mist(p.x, base + 1.3, p.z, .8 + big * .9);
      splat(p.x + ux * rand(.6, 1.6), base + .07, p.z + uz * rand(.6, 1.6), .5 + big * .5, ux, uz);
      /* the wall behind gets a spray when one is close */
      if (typeof rayWorld === 'function') {
        const t = rayWorld({ x: p.x, y: base + 1.2, z: p.z }, { x: ux, y: 0, z: uz }, 3.5);
        if (t < 3.4) splat(p.x + ux * (t - .03), base + rand(.8, 1.7), p.z + uz * (t - .03), .45 + big * .45, ux, uz, -ux, 0, -uz);
      }
    })();
  };
  /* cars that hit people leave smears behind them */
  const _killPedGB = killPed;
  killPed = (p, by) => {
    const was = p && !p.dead; _killPedGB(p, by);
    FXM.guard('blood pool', () => {
      if (!was || Math.hypot(p.x - P.x, p.z - P.z) > 90) return;
      const c = cars.find(c => !c.dead && Math.abs(c.x - p.x) < 3.2 && Math.abs(c.z - p.z) < 3.2 && Math.hypot(c.vx || 0, c.vz || 0) > 5);
      if (c) { const sp = Math.hypot(c.vx, c.vz), ux = c.vx / sp, uz = c.vz / sp; for (let k = 0; k < 3; k++) splat(p.x + ux * k * 1.3, (p.y || 0) + .07, p.z + uz * k * 1.3, .9 - k * .18, ux, uz); }
    })();
  };
  /* your own blood: a splash on the screen when a hit takes a lot */
  const screen = document.createElement('div'); screen.id = 'bloodScreen';
  screen.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:24;opacity:0;transition:opacity .25s ease-out';
  document.body.appendChild(screen);
  const screenImg = canvasTex(256, 256, g => {
    g.clearRect(0, 0, 256, 256); g.fillStyle = 'rgba(140,10,16,.85)';
    for (const [cx, cy] of [[10, 10], [246, 30], [20, 240], [240, 236]]) for (let i = 0; i < 18; i++) { const a = Math.random() * 6.3, r = Math.random() * 70; g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3 + Math.random() * 14 * (1 - r / 80), 0, 7); g.fill(); }
  });
  try { screen.style.background = `url(${screenImg.image.toDataURL()}) center/100% 100% no-repeat`; } catch (e) { /* no canvas export in this browser: no splash */ }
  let lastHp = P.hp, splashT = 0;
  function stepScreen(dt) {
    if (P.hp < lastHp - 18 && state === 'play') { splashT = 1.6; screen.style.transition = 'opacity .08s'; screen.style.opacity = String(clamp((lastHp - P.hp) / 60, .35, .85)); }
    lastHp = P.hp;
    if (splashT > 0 && (splashT -= dt) <= 0) { screen.style.transition = 'opacity 1.4s ease-out'; screen.style.opacity = '0'; }
  }
  function stepBlood(dt) {
    for (let i = mists.length - 1; i >= 0; i--) { const o = mists[i]; o.t -= dt; o.sp.scale.setScalar(o.s * (1 + (.45 - o.t) * 2)); o.sp.material.opacity = Math.max(0, o.t / .45); if (o.t <= 0) { scene.remove(o.sp); o.sp.material.dispose(); mists.splice(i, 1); } }
    for (let k = 0; k < 3; k++) { let d = false; for (let i = 0; i < N_SP; i++) { const s = splats[k][i]; if (!(s.t > 0)) continue; s.t -= dt; if (s.t <= 0) { splatMeshes[k].setMatrixAt(i, HIDE_); d = true; } } if (d) splatMeshes[k].instanceMatrix.needsUpdate = true; }
  }

  const stepGB = FXM.guard('glass and blood', dt => { stepGlass(dt); stepBlood(dt); stepScreen(dt); });
  const _tickGB = tick;
  tick = dt => { _tickGB(dt); if (state === 'play' || state === 'down') stepGB(Math.min(dt, .05)); };
  window.__glassBlood = { burst, splat, get shards() { return shards.reduce((n, a) => n + a.filter(s => s.t > 0).length, 0); }, get carpet() { return carpet.length; } };
} catch (e) { console.error('glass-blood: this feature failed to start and is off', e); }
