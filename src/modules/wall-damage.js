/* =====================================================================
   WALL DAMAGE, LOBBY-SHOOTOUT STYLE
   Bullets and blasts chew walls apart. Every hit heats up a spot on the
   wall; a hot spot throws more pieces, bigger pieces and thicker dust,
   leaves a growing crater, and keeps shedding debris for a while after
   the shooting stops. Explosions blow out chunks by the dozen, scaled by
   radius and power. Everything is pooled, so a long firefight costs the
   same as a short one, and phones get smaller pools.
   Growth curves: FXM.hitEnergy / spotEmission / blastDebris (fx-math.js).
   ===================================================================== */
try {
  const LOW = () => !high() || (save.vfxQ || 'auto') === 'low';
  const CHUNKS = TOUCH ? 220 : 420, DUSTS = TOUCH ? 180 : 320;

  /* ---------- pooled wall chunks (instanced boxes with their own colour) ---------- */
  const chunkG = new T.BoxGeometry(1, 1, 1);
  const chunkIM = new T.InstancedMesh(chunkG, new T.MeshStandardMaterial({ color: 0xffffff, roughness: .92 }), CHUNKS);
  chunkIM.frustumCulled = false; chunkIM.castShadow = false; chunkIM.userData.dyn = true;
  const hideM = new T.Matrix4().makeScale(0, 0, 0), cc = new T.Color();
  for (let i = 0; i < CHUNKS; i++) { chunkIM.setMatrixAt(i, hideM); chunkIM.setColorAt(i, cc.setHex(0x9a9288)); }
  scene.add(chunkIM);
  const chunks = Array.from({ length: CHUNKS }, () => ({ t: 0 }));
  let chunkNext = 0, chunksMoving = false;
  const CO = new T.Object3D();
  function chunk(x, y, z, vx, vy, vz, s, color, floor = 0) {
    const i = chunkNext; chunkNext = (chunkNext + 1) % CHUNKS;
    Object.assign(chunks[i], { t: rand(1.6, 2.8), x, y, z, vx, vy, vz, rx: rand(6), ry: rand(6), rz: rand(6), wx: rand(-14, 14), wy: rand(-10, 10), wz: rand(-14, 14), s: s * rand(.6, 1.3), sy: rand(.45, 1), floor, rest: false });
    chunkIM.setColorAt(i, cc.setHex(color).offsetHSL(0, 0, rand(-.06, .05))); chunkIM.instanceColor.needsUpdate = true;
  }

  /* ---------- pooled dust: one Points cloud with its own size, alpha and colour per puff ---------- */
  const dPos = new Float32Array(DUSTS * 3), dSize = new Float32Array(DUSTS), dAlpha = new Float32Array(DUSTS), dCol = new Float32Array(DUSTS * 3);
  const dustG = new T.BufferGeometry();
  dustG.setAttribute('position', new T.BufferAttribute(dPos, 3).setUsage(T.DynamicDrawUsage));
  dustG.setAttribute('size', new T.BufferAttribute(dSize, 1).setUsage(T.DynamicDrawUsage));
  dustG.setAttribute('alpha', new T.BufferAttribute(dAlpha, 1).setUsage(T.DynamicDrawUsage));
  dustG.setAttribute('col', new T.BufferAttribute(dCol, 3).setUsage(T.DynamicDrawUsage));
  const dustM = new T.ShaderMaterial({
    uniforms: { uScale: { value: innerHeight * .5 * renderer.getPixelRatio() } },
    vertexShader: 'attribute float size; attribute float alpha; attribute vec3 col; uniform float uScale; varying float vA; varying vec3 vC;'
      + 'void main(){ vA = alpha; vC = col; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * uScale / max(.5, -mv.z); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying float vA; varying vec3 vC; void main(){ vec2 q = gl_PointCoord - .5; float r = dot(q, q) * 4.0; if (r > 1.0) discard; gl_FragColor = vec4(vC, vA * (1.0 - r) * (1.0 - r)); }',
    transparent: true, depthWrite: false,
  });
  const dust = new T.Points(dustG, dustM); dust.frustumCulled = false; scene.add(dust);
  addEventListener('resize', () => { dustM.uniforms.uScale.value = innerHeight * .5 * renderer.getPixelRatio(); });
  const dusts = Array.from({ length: DUSTS }, () => ({ t: 0 }));
  let dustNext = 0, dustLive = false;
  function puffDust(x, y, z, vx, vy, vz, size, color, life = 1.6) {
    const i = dustNext; dustNext = (dustNext + 1) % DUSTS;
    Object.assign(dusts[i], { t: life * rand(.8, 1.2), life, x, y, z, vx, vy, vz, s0: size, grow: size * rand(1.4, 2.4) });
    cc.setHex(color); dCol[i * 3] = cc.r; dCol[i * 3 + 1] = cc.g; dCol[i * 3 + 2] = cc.b; dustG.attributes.col.needsUpdate = true;
  }

  /* ---------- craters that grow with the damage ---------- */
  const craterTex = canvasTex(128, 128, g => {
    const r = g.createRadialGradient(64, 64, 6, 64, 64, 62); r.addColorStop(0, 'rgba(18,16,14,.95)'); r.addColorStop(.35, 'rgba(50,46,42,.8)'); r.addColorStop(.7, 'rgba(90,86,80,.35)'); r.addColorStop(1, 'rgba(90,86,80,0)');
    g.fillStyle = r; g.beginPath(); for (let k = 0; k < 22; k++) { const a = k / 22 * 6.283, rr = 40 + Math.sin(k * 3.7) * 12 + (k % 3) * 6; k ? g.lineTo(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr) : g.moveTo(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr); } g.fill();
    g.strokeStyle = 'rgba(20,18,16,.7)'; g.lineWidth = 1.6;
    for (let k = 0; k < 9; k++) { let a = k / 9 * 6.283, x = 64 + Math.cos(a) * 26, y = 64 + Math.sin(a) * 26; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 4; s++) { a += (Math.random() - .5) * .7; x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); } g.stroke(); }
  });
  craterTex.wrapS = craterTex.wrapT = T.ClampToEdgeWrapping;
  const craters = pool(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: craterTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6 }), 90);

  /* ---------- hot spots on walls ---------- */
  const spots = new Map();
  const PALETTE = [0x9a9288, 0xb8afa2, 0xa0563a, 0x8d857a, 0xd0c6b6, 0x6f6a64];
  const colourOf = col => col ? PALETTE[Math.abs(Math.round(col.x0 * 3 + col.z0 * 7)) % PALETTE.length] : PALETTE[0];
  const keyOf = (pt, n) => `${Math.round(pt.x / .7)},${Math.round(pt.y / .7)},${Math.round(pt.z / .7)},${n.x},${n.z}`;
  const floorAt = y => y > 3.6 && P.y > 3 ? P.y : 0;

  function burst(pt, n, em, color, scale = 1) {
    const low = LOW(), k = low ? .5 : 1;
    const nc = Math.max(1, Math.round(em.chunks * k * scale));
    for (let c = 0; c < nc; c++) {
      const out = rand(2, 7) * (1 + em.size * 4), side = rand(-2.6, 2.6);
      chunk(pt.x + n.x * .12 + rand(-.1, .1), pt.y + rand(-.1, .1), pt.z + n.z * .12 + rand(-.1, .1),
        n.x * out + (n.x ? 0 : side), rand(.5, 5), n.z * out + (n.z ? 0 : side), em.size * rand(.7, 1.4), color, floorAt(pt.y));
    }
    const nd = Math.max(1, Math.round(em.dust * k * scale));
    for (let c = 0; c < nd; c++) puffDust(pt.x + n.x * .25, pt.y + rand(-.15, .15), pt.z + n.z * .25, n.x * rand(.6, 2.4) + rand(-.4, .4), rand(.1, .8), n.z * rand(.6, 2.4) + rand(-.4, .4), .5 + em.size * 5, 0xcfc6b8, rand(1.2, 2.2));
  }

  const wallHit = FXM.guard('wall hit', (pt, n, dmg, col) => {
    if (Math.abs(pt.x - P.x) > 120 || Math.abs(pt.z - P.z) > 120 || n.y) return;
    const key = keyOf(pt, n);
    let s = spots.get(key);
    if (!s) {
      if (spots.size > 48) { const oldest = spots.keys().next().value; spots.delete(oldest); }
      s = { heat: 0, x: pt.x, y: pt.y, z: pt.z, nx: n.x, nz: n.z, color: colourOf(col), drip: 0, crater: -1, craterS: 0 };
      spots.set(key, s);
    }
    s.heat = FXM.spotHeat(s.heat, FXM.hitEnergy(dmg));
    const em = FXM.spotEmission(s.heat);
    burst(pt, n, em, s.color);
    /* the crater grows with the spot, reusing its own decal */
    if (em.crater > s.craterS + .08) {
      s.craterS = em.crater;
      Q.setFromUnitVectors(FWD, n); V.set(s.x + n.x * .1, s.y, s.z + n.z * .1);
      const m = M4.compose(V, Q, S.setScalar(em.crater));
      if (s.crater < 0) s.crater = craters.put(m); else craters.set(s.crater, m);
    }
  });

  const blastWalls = FXM.guard('blast walls', (x, y, z, radius, power) => {
    const deb = FXM.blastDebris(radius, power), reach = radius + deb.reach;
    let faces = 0;
    for (const c of colliders) {
      if (c.pane || faces >= 4) continue;
      const cx = clamp(x, c.x0, c.x1), cz = clamp(z, c.z0, c.z1), d = Math.hypot(x - cx, z - cz); if (d > reach || d < .01) continue;
      const n = new T.Vector3(x - cx, 0, z - cz); if (Math.abs(n.x) > Math.abs(n.z)) n.set(Math.sign(n.x), 0, 0); else n.set(0, 0, Math.sign(n.z));
      const k = 1 - d / reach, color = colourOf(c), em = { chunks: deb.chunks * k / 3, size: deb.size * (.5 + k * .5), dust: deb.dust * k / 3 };
      for (let h = 0; h < 3; h++) {
        const pt = new T.Vector3(cx + Math.abs(n.z) * rand(-2, 2), clamp(y + rand(.4, 2.4), .4, Math.max(.6, (c.h || 3) - .3)), cz + Math.abs(n.x) * rand(-2, 2));
        burst(pt, n, em, color, 1);
        wallHit(pt, n, 60 * power * k, c);
      }
      faces++;
    }
    /* the blast itself throws a dust cloud and ground rubble even in the open */
    const low = LOW(), nd = Math.round(deb.dust * (low ? .4 : .8));
    for (let i = 0; i < nd; i++) { const a = rand(6.3), r = rand(.2, radius * .6); puffDust(x + Math.cos(a) * r, y + rand(.2, 1.6), z + Math.sin(a) * r, Math.cos(a) * rand(1, 5), rand(.6, 3), Math.sin(a) * rand(1, 5), 1.2 + deb.size * 4, 0x8a8278, rand(1.8, 3)); }
    const nc = Math.round(deb.chunks * (low ? .25 : .5));
    for (let i = 0; i < nc; i++) { const a = rand(6.3), sp = rand(3, 11); chunk(x, y + .4, z, Math.cos(a) * sp, rand(4, 11), Math.sin(a) * sp, deb.size * rand(.4, 1), 0x6f6a64, 0); }
  });

  /* ---------- hooks ---------- */
  const _bulletWD = bullet;
  bullet = (o, d, range, dmg, from, visualFrom) => {
    const h = _bulletWD(o, d, range, dmg, from, visualFrom);
    if (h && h.point) {
      if (h.kind === 'wall' && h.axis !== undefined) wallHit(h.point, normalOf(h, d), dmg, h.col);
      else if (h.kind === 'ground' && !LOW() && Math.abs(h.point.x - P.x) < 60 && Math.abs(h.point.z - P.z) < 60) {
        for (let k = 0; k < 4; k++) chunk(h.point.x, .05, h.point.z, rand(-1.5, 1.5), rand(1.5, 4), rand(-1.5, 1.5), .04, 0x5a5048, 0);
        puffDust(h.point.x, .2, h.point.z, 0, .5, 0, .7, 0xb8ae9e, 1.2);
      }
    }
    return h;
  };
  const _blastWD = blast;
  blast = (x, y, z, radius, power) => { _blastWD(x, y, z, radius, power); if (Math.abs(x - P.x) < 140 && Math.abs(z - P.z) < 140) blastWalls(x, y, z, radius, power || 1); };

  /* ---------- per frame ---------- */
  function step(dt) {
    /* hot spots cool down and keep shedding bits while hot */
    for (const [k, s] of spots) {
      s.heat = FXM.coolSpot(s.heat, dt);
      const em = FXM.spotEmission(s.heat);
      if (em.drip > 0) {
        s.drip += em.drip * dt * (LOW() ? .4 : 1);
        while (s.drip >= 1) {
          s.drip -= 1;
          chunk(s.x + s.nx * .15 + rand(-.2, .2), s.y + rand(-.2, .1), s.z + s.nz * .15 + rand(-.2, .2), s.nx * rand(.3, 1.6), rand(-.5, 1), s.nz * rand(.3, 1.6), em.size * rand(.4, .9), s.color, floorAt(s.y));
          if (Math.random() < .45) puffDust(s.x + s.nx * .2, s.y, s.z + s.nz * .2, s.nx * .5, -.2, s.nz * .5, .5 + em.size * 3, 0xcfc6b8, 1.4);
        }
      }
      if (s.heat <= 0) spots.delete(k);
    }
    /* chunks: gravity, bounce, tumble, then settle and shrink away */
    let any = false;
    for (let i = 0; i < CHUNKS; i++) {
      const c = chunks[i]; if (c.t <= 0) continue;
      any = true; c.t -= dt;
      if (c.t <= 0) { chunkIM.setMatrixAt(i, hideM); continue; }
      if (!c.rest) {
        c.vy -= 18 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
        c.rx += c.wx * dt; c.ry += c.wy * dt; c.rz += c.wz * dt;
        if (c.y < c.floor + c.s * .3) {
          c.y = c.floor + c.s * .3;
          if (c.vy < -2) { c.vy *= -.32; c.vx *= .55; c.vz *= .55; c.wx *= .6; c.wz *= .6; } else { c.rest = true; c.vx = c.vz = c.vy = 0; }
        }
      }
      const shrink = Math.min(1, c.t / .5);
      CO.position.set(c.x, c.y, c.z); CO.rotation.set(c.rx, c.ry, c.rz); CO.scale.set(c.s * shrink, c.s * c.sy * shrink, c.s * shrink); CO.updateMatrix();
      chunkIM.setMatrixAt(i, CO.matrix);
    }
    if (any || chunksMoving) chunkIM.instanceMatrix.needsUpdate = true;
    chunksMoving = any;
    /* dust: drift, slow, rise, grow, fade */
    let live = false;
    for (let i = 0; i < DUSTS; i++) {
      const p = dusts[i];
      if (p.t <= 0) { if (dAlpha[i]) { dAlpha[i] = 0; live = true; } continue; }
      live = true; p.t -= dt;
      const u = 1 - Math.max(0, p.t) / p.life, damp = Math.exp(-dt * 2.2);
      p.vx *= damp; p.vz *= damp; p.vy = p.vy * damp + dt * .35;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      dPos[i * 3] = p.x; dPos[i * 3 + 1] = p.y; dPos[i * 3 + 2] = p.z;
      dSize[i] = p.s0 + p.grow * u; dAlpha[i] = Math.max(0, (1 - u) * .55 * Math.min(1, u * 8));
    }
    if (live || dustLive) { dustG.attributes.position.needsUpdate = dustG.attributes.size.needsUpdate = dustG.attributes.alpha.needsUpdate = true; }
    dustLive = live;
  }
  const _tickWD = tick, stepWD = FXM.guard('wall damage', step);
  tick = raw => { _tickWD(raw); stepWD(Math.min(.05, Math.max(.001, raw || .016))); };

  window.__wallDamage = { get spots() { return spots.size; }, wallHit, blastWalls, chunk, puffDust };
} catch (e) { console.error('wall-damage: this feature failed to start and is off', e); }
