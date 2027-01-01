/* =====================================================================
   REALISTIC HEADLIGHTS
   On top of car-lights.js (lit lenses, brake and reverse lights and a
   spotlight for your own car):
   - Soft volumetric beams from each headlight of the nearest cars at
     night, bright at the lamp and fading out down the road, and
     stronger in rain and fog.
   - Elongated pools of light on the road ahead of each lit car.
   - Glare: a lamp pointing at the camera blooms into a flare.
   - High beams on your own car with L (further, brighter, wider).
   Pooled for the ten nearest cars, and left out on low quality.
   ===================================================================== */
try {
  const MAX = TOUCH ? 6 : 10, LEN = 15;
  const beamG = new T.ConeGeometry(2.3, LEN, 18, 1, true).translate(0, -LEN / 2, 0).rotateX(-Math.PI / 2).rotateX(.07);
  const beamM = new T.ShaderMaterial({
    uniforms: { uOp: { value: 0 }, uCol: { value: new T.Color(0xfff1d6) } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uOp; uniform vec3 uCol; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float along = pow(clamp(vUv.y, 0.0, 1.0), 1.6); float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.4); gl_FragColor = vec4(uCol, uOp * along * edge); }',
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
  });
  const poolTex = canvasTex(64, 128, g => {
    const r = g.createRadialGradient(32, 96, 2, 32, 80, 64); r.addColorStop(0, 'rgba(255,240,210,.9)'); r.addColorStop(.5, 'rgba(255,230,190,.35)'); r.addColorStop(1, 'rgba(255,230,190,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 128);
  });
  poolTex.wrapS = poolTex.wrapT = T.ClampToEdgeWrapping;
  const poolM = new T.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const poolG = new T.PlaneGeometry(4.6, 13).rotateX(-Math.PI / 2).translate(0, 0, 8.5);
  const flareM = new T.SpriteMaterial({ map: Sprites.tex('flare', 7), color: 0xfff4dc, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, opacity: 0 });
  const slots = Array.from({ length: MAX }, () => {
    const g = new T.Group(), beams = [new T.Mesh(beamG, beamM), new T.Mesh(beamG, beamM)], flares = [new T.Sprite(flareM), new T.Sprite(flareM)], pool_ = new T.Mesh(poolG, poolM);
    for (const b of beams) { b.frustumCulled = false; g.add(b); }
    for (const f of flares) g.add(f);
    g.add(pool_); g.visible = false;
    return { g, beams, flares, pool: pool_, car: null };
  });
  /* your own high beams */
  let highBeam = false;
  const hb = new T.SpotLight(0xfff6e6, 0, 95, .5, .6, 1.2), hbAim = new T.Object3D(); hb.target = hbAim; scene.add(hb, hbAim);
  addEventListener('keydown', e => {
    if (e.code !== 'KeyL' || state !== 'play' || !P.car || e.repeat) return;
    highBeam = !highBeam; banner('', highBeam ? 'High beams on' : 'High beams off', '#ffe9a8', 1.1); SFX.osc(.08, .04, 'square', 1400, 1400);
  });
  /* touch players get a HIGH BEAM button in the pad's MORE fly-out */
  const moreEl = $('more');
  if (moreEl && moreEl.firstElementChild) {
    const b = moreEl.firstElementChild.cloneNode(false); b.textContent = 'BEAMS'; b.classList.remove('on');
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (P.car) { highBeam = !highBeam; banner('', highBeam ? 'High beams on' : 'High beams off', '#ffe9a8', 1.1); } });
    moreEl.appendChild(b);
  }
  const lit = c => !!c.driver && !c.dead && !c.def.air && !c.def.boat && c.def.l > 2 && !(c.dm && c.dm.f > .3);
  function fit(s, c) {
    if (s.car === c) return;
    if (s.g.parent) s.g.parent.remove(s.g);
    s.car = c;
    if (!c) { s.g.visible = false; return; }
    const d = c.def, y = .45 + d.h * .65, x = d.w * .32, z = d.l / 2 + .05, single = d.w < 1.2;
    s.beams[0].position.set(single ? 0 : -x, y, z); s.beams[1].position.set(x, y, z); s.beams[1].visible = !single;
    s.flares[0].position.set(single ? 0 : -x, y, z + .05); s.flares[1].position.set(x, y, z + .05); s.flares[1].visible = !single;
    s.pool.position.set(0, .07, z);
    c.mesh.add(s.g); s.g.visible = true;
  }
  let pickT = 0;
  const camPos = new T.Vector3();
  function update(dt) {
    const low = (save.vfxQ || 'auto') === 'low' || !high(), dark = darkness(), night = dark > .3 || (weather.rain > .6 && dark > .1);
    const k = night ? Math.min(1, (dark - .2) * 1.6) : 0;
    beamM.uniforms.uOp.value = (low ? 0 : .085 + weather.rain * .07) * k;
    poolM.opacity = .55 * k; flareM.opacity = k;
    if ((pickT -= dt) <= 0) {
      pickT = .3;
      const list = night ? cars.filter(c => lit(c) && Math.abs(c.x - P.x) < 80 && Math.abs(c.z - P.z) < 80).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z)).slice(0, MAX) : [];
      for (const s of slots) if (s.car && !list.includes(s.car)) fit(s, null);
      for (const c of list) if (!slots.some(s => s.car === c)) { const free = slots.find(s => !s.car); if (free) fit(free, c); }
    }
    camera.getWorldPosition(camPos);
    for (const s of slots) {
      const c = s.car; if (!c) continue;
      if (c.gone || !lit(c)) { fit(s, null); continue; }
      /* glare grows as the lamp turns toward the camera */
      const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), tx = camPos.x - c.x, tz = camPos.z - c.z, dl = Math.hypot(tx, tz) || 1, face = Math.max(0, (tx * fx + tz * fz) / dl);
      const size = .4 + Math.pow(face, 4) * 2.2 * Math.min(1, 30 / dl + .3);
      for (const f of s.flares) f.scale.setScalar(size);
      const mine = c === P.car && highBeam;
      for (const b of s.beams) b.scale.set(mine ? 1.25 : 1, mine ? 1.1 : 1, mine ? 1.8 : 1);
      s.pool.scale.set(mine ? 1.3 : 1, 1, mine ? 1.7 : 1);
    }
    const c = P.car, on = highBeam && c && lit(c) && night;
    hb.intensity = on ? 140 * k : 0;
    if (on) {
      const s = Math.sin(c.yaw), co = Math.cos(c.yaw), y = (c.y || 0) + 1.1;
      hb.position.set(c.x + s * c.def.l * .5, y, c.z + co * c.def.l * .5);
      hbAim.position.set(c.x + s * 40, (c.y || 0), c.z + co * 40); hbAim.updateMatrixWorld();
    }
  }
  const _tickHL = tick;
  const updateHL = FXM.guard('headlights', update);
  tick = dt => { _tickHL(dt); if (state === 'play' || state === 'down') updateHL(Math.min(.05, Math.max(.001, dt || .016))); };
  window.__headlights = { get highBeam() { return highBeam; }, slots };
} catch (e) { console.error('headlights: this feature failed to start and is off', e); }
