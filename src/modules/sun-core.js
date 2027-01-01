/* ================= the Digital Sun Core sky =================
   Shader One, the Digital Sun Core, drawn as a backdrop behind everything in the world. It runs in the
   game's own frame loop (no loop of its own, no page or audio listeners in the shader module):
   - it is a full-screen quad (PlaneGeometry(2, 2), frustumCulled = false) drawn at the far plane, after
     the world, so it only fills the pixels where you see sky, and costs nothing where buildings stand;
   - it fades in with the night (Settings: "Sun Core sky: night / always / off"), and hides when off or by day;
   - u_depth is clamped to 5 on phones and 6 on computers, and drops further if the frame rate falls;
   - u_bass follows the music's low end, plus every shot, explosion and police siren near you;
   - u_mouse follows where you look (the camera), so the core drifts as you turn;
   - the size follows the game's render size every frame, including its resolution scaling;
   - shockwaves: every explosion sends a ring out from where it happened on screen;
   - portal proximity: the game's "portals" are its train stations (Skyline, Harbour Rail, Sky Link).
     Near a boarding square the core spins faster and glows brighter;
   - boss phases: the police wanted level. Each star is a phase, with more arms, more speed and police colours.
   The level config is checked with validateShaderOneLevelConfig when the game loads and when you start
   playing; it is strict (throws) in dev builds (?dev, localhost). */
try {
  const S1 = ShaderOne;
  const DEV = typeof location !== 'undefined' && (/[?&]dev\b/.test(location.search) || /^(localhost|127\.0\.0\.1)$/.test(location.hostname));
  const CAP = typeof TOUCH !== 'undefined' && TOUCH ? 5 : 6;
  const LEVEL = {
    name: 'Saltline', depth: CAP, arms: 3, speed: 1, clampDepthMax: CAP,
    phases: [
      { arms: 3, speed: 1 },
      { arms: 4, speed: 1.2, colHigh: [0.95, 0.45, 0.14] },
      { arms: 5, speed: 1.45, colHigh: [0.95, 0.3, 0.18], shockColor: [0.3, 0.55, 1] },
      { arms: 6, speed: 1.75, colHigh: [0.95, 0.18, 0.2], colLow: [0.02, 0.04, 0.2], juliaOffset: [0.4, 0.16] },
      { arms: 7, speed: 2.1, colHigh: [1, 0.12, 0.18], colLow: [0.02, 0.02, 0.26], foldBias: [0.36, 0.16], juliaOffset: [0.42, 0.18] },
      { arms: 8, speed: 2.5, colHigh: [1, 0.08, 0.14], colLow: [0.04, 0.02, 0.32], foldBias: [0.4, 0.18], juliaOffset: [0.44, 0.2] },
    ],
  };
  let cfg = null;
  function loadLevel(why) {
    const r = S1.validateShaderOneLevelConfig(LEVEL, { strict: DEV, clampDepthMax: CAP });
    if (r.warnings.length) console.warn('Shader One (' + why + '):', r.warnings.join('; '));
    if (!r.ok) console.warn('Shader One (' + why + '):', r.errors.join('; '));
    cfg = r.config; return r;
  }
  loadLevel('load');

  /* the quad, drawn after the world at the far plane so only open sky is shaded */
  const matS1 = S1.createShaderOneMaterial({ width: innerWidth, height: innerHeight, dpr: 1, depth: cfg.depth, arms: cfg.arms, speed: cfg.speed });
  matS1.vertexShader = matS1.vertexShader.replace('gl_Position = vec4(position.xy, 0.0, 1.0);', 'gl_Position = vec4(position.xy, 1.0, 1.0);');
  matS1.fragmentShader = matS1.fragmentShader.replace('uniform vec2 u_resolution;', 'uniform vec2 u_resolution;\n  uniform float u_fade;')
    .replace('gl_FragColor = vec4(color, 1.0);', 'gl_FragColor = vec4(pow(max(color, vec3(0.0)), vec3(2.2)), u_fade);');   /* its colours are made for the screen; the game renders in linear light */
  matS1.uniforms.u_fade = { value: 0 };
  matS1.depthTest = true; matS1.depthFunc = T.LessEqualDepth; matS1.depthWrite = false;
  matS1.blending = T.CustomBlending; matS1.blendSrc = T.SrcAlphaFactor; matS1.blendDst = T.OneMinusSrcAlphaFactor; matS1.transparent = false;
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), matS1);
  quad.frustumCulled = false; quad.renderOrder = 900; quad.visible = false; quad.name = 'shader-one-backdrop';
  scene.add(quad);
  const U = matS1.uniforms;
  const setCols = c => { U.u_colLow.value.setRGB(...c.colLow); U.u_colHigh.value.setRGB(...c.colHigh); U.u_colCore.value.setRGB(...c.colCore); U.u_shockColor.value.setRGB(...c.shockColor); U.u_foldBias.value.set(...c.foldBias); U.u_juliaOffset.value.set(...c.juliaOffset); };
  setCols(cfg);

  /* the setting */
  if (save.sunCore === undefined) save.sunCore = 'night';
  const MODES = { night: 'night', always: 'always', off: 'off' }, NEXT = { night: 'always', always: 'off', off: 'night' };
  try { settingBtn(() => 'Sun Core sky: ' + MODES[save.sunCore in MODES ? save.sunCore : 'night'], () => { save.sunCore = NEXT[save.sunCore] || 'night'; }); } catch (e) {}

  /* bass: a quiet tap on the music (no listener, just a level meter), plus hits from the game */
  let an = null, bins = null, tapTried = false, pulse = 0, bass = 0;
  function tap() {
    tapTried = true;
    try { if (typeof music !== 'undefined' && music.ac && music.master) { an = music.ac.createAnalyser(); an.fftSize = 256; an.smoothingTimeConstant = .6; bins = new Uint8Array(an.frequencyBinCount); music.master.connect(an); } } catch (e) { an = null; }
  }
  const kick = v => { pulse = Math.max(pulse, v); };
  /* shockwaves from explosions, at the spot on screen */
  const pv = new T.Vector3();
  const _blastS1 = blast;
  blast = (x, y, z, radius, power, ...rest) => {
    _blastS1(x, y, z, radius, power, ...rest);
    try {
      const d = Math.hypot(x - P.x, z - P.z); if (d > 160) return;
      kick(clamp(1.2 - d / 140, .3, 1));
      pv.set(x, y + 2, z).project(camera);
      const R = U.u_resolution.value;
      if (pv.z < 1 && Math.abs(pv.x) < 1.2 && Math.abs(pv.y) < 1.2) S1.triggerShaderOneShockwave(matS1, (pv.x * .5 + .5) * R.x, (pv.y * .5 + .5) * R.y);
      else S1.triggerShaderOneShockwave(matS1, R.x * .5, R.y * .5);
    } catch (e) {}
  };

  /* the render size: the same sums the game uses for its picture each frame */
  const sz = new T.Vector2();
  let lastW = 0, lastH = 0;
  function fitSize() {
    renderer.getDrawingBufferSize(sz);
    const eff = Math.round(Math.min(gov.scale, VIEW_TIER.scaleCap) * 20) / 20;
    const w = Math.max(2, Math.round(sz.x * eff)), h = Math.max(2, Math.round(sz.y * eff));
    if (w !== lastW || h !== lastH) { lastW = w; lastH = h; const d = Math.max(.25, renderer.getPixelRatio() * eff); S1.resizeShaderOne(matS1, w / d, h / d, d); }
  }

  /* stations are the portals */
  let portals = null;
  const portalList = () => {
    if (portals) return portals;
    portals = [];
    try { for (const s of stations) portals.push([s.gx, s.gz]); } catch (e) {}
    try { for (const L of window.__railLines.lines()) for (const s of L.stations) portals.push([s[1], s[2]]); } catch (e) {}
    return portals;
  };

  let started = false, fade = 0, phase = -1, prox = 0, lowFps = 0;
  const mouse = { x: 0, y: 0 };
  const step = FXM.guard('sun core', dt => {
    if (state === 'play' && !started) { started = true; loadLevel('start'); }
    const mode = save.sunCore in MODES ? save.sunCore : 'night';
    const night = typeof darkness === 'function' ? darkness() : 0, rain = (typeof weather !== 'undefined' && weather.rain) || 0;
    const want = mode === 'off' || state === 'title' ? 0 : mode === 'always' ? 1 : clamp((night - .35) / .4, 0, 1) * (1 - rain * .7);
    fade += (want - fade) * Math.min(1, dt * 1.5);
    quad.visible = fade > .01;
    if (!quad.visible) return;
    if (!tapTried) tap();
    fitSize();
    /* boss phase: the wanted level */
    const w = clamp(typeof wanted === 'number' ? Math.round(wanted) : 0, 0, cfg.phases.length - 1);
    if (w !== phase) { phase = w; const c = cfg.phases[w] || cfg; setCols(c); U.u_arms.value = c.arms; }
    const c = cfg.phases[phase] || cfg;
    /* portal proximity */
    let best = 1e9; for (const [x, z] of portalList()) { const d = Math.hypot(x - P.x, z - P.z); if (d < best) best = d; }
    prox += ((best < 45 ? 1 - best / 45 : 0) - prox) * Math.min(1, dt * 2);
    U.u_speed.value = c.speed * (1 + prox * 1.2);
    /* depth: capped for the phone, lower still if the frame rate drops */
    if (gov && gov.fps) lowFps = gov.fps < 26 ? Math.min(1, lowFps + dt) : Math.max(0, lowFps - dt * .5);
    U.u_depth.value = Math.min(cfg.clampDepthMax, c.depth ?? cfg.depth) - lowFps * 2;
    /* bass */
    let m = 0;
    if (an && bins) { an.getByteFrequencyData(bins); let s = 0; for (let i = 1; i < 7; i++) s += bins[i]; m = s / (6 * 255); }
    if (typeof firing !== 'undefined' && firing) kick(.35);
    if (w >= 2) kick(.12 + .08 * Math.max(0, Math.sin(performance.now() / 160)));
    pulse = Math.max(0, pulse - dt * 1.6);
    bass += (clamp(Math.max(m * 1.2, pulse) + prox * .25, 0, 1) - bass) * Math.min(1, dt * 10);
    /* where you look */
    const R = U.u_resolution.value;
    mouse.x = R.x * (.5 + .32 * Math.sin(typeof camYaw === 'number' ? camYaw : 0));
    mouse.y = R.y * (.5 + .32 * Math.sin((typeof camPitch === 'number' ? camPitch : 0) * 2));
    S1.stepShaderOne(matS1, dt, { bass, mouse });
    U.u_fade.value = fade;
  });
  const _ucS1 = updateCamera;
  updateCamera = dt => { _ucS1(dt); step(Math.min(.1, Math.max(.001, dt || .016))); };
  window.__sunCore = { get on() { return quad.visible; }, get fade() { return +fade.toFixed(2); }, get phase() { return phase; }, get depth() { return U.u_depth.value; }, get bass() { return +bass.toFixed(2); },
    get res() { return [U.u_resolution.value.x, U.u_resolution.value.y]; }, get prox() { return +prox.toFixed(2); }, get shock() { return +U.u_shockwaveTime.value.toFixed(2); }, boom: () => blast(P.x + 20, 0, P.z + 20, 4, 1), level: () => cfg, validate: S1.validateShaderOneLevelConfig };
} catch (e) { console.warn('sun core', e); }
