/* ================= Shader One: the Digital Sun Core backdrop =================
   The shader module as written for the game: the vertex and fragment shaders, the material factory and
   the resize, shockwave and step helpers. The build shares one scope instead of ES modules, so the
   exports are the names of ShaderOne below and three.js is the game's own T.
   Nothing in here starts a loop or listens to the page or to audio: the game drives it (modules/sun-core.js).
   validateShaderOneLevelConfig checks a level's backdrop settings when the level loads. */
const ShaderOne = (() => {
  const THREE_ = () => (typeof T !== 'undefined' ? T : globalThis.THREE);

  const SHADER_ONE_VERTEX = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

  const SHADER_ONE_FRAGMENT = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform vec2 u_resolution;
  uniform float u_dpr;
  uniform float u_time;
  uniform float u_bass;
  uniform float u_speed;
  uniform float u_arms;
  uniform float u_depth;
  uniform vec2 u_mouse;
  uniform vec2 u_shockwave;
  uniform float u_shockwaveTime;

  uniform vec2 u_foldBias;
  uniform vec2 u_juliaOffset;
  uniform vec3 u_colLow;
  uniform vec3 u_colHigh;
  uniform vec3 u_colCore;
  uniform vec3 u_shockColor;

  #define PI 3.14159265359

  vec2 complexMul(vec2 a, vec2 b) {
    return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x);
  }

  float getFractalDensity(vec2 p, float rot, float arms, float maxDepth) {
    float accum = 0.0;
    float scale = 1.0;
    vec2 z = p;

    float c = cos(rot);
    float s = sin(rot);
    mat2 rotMat = mat2(c, -s, s, c);
    z = rotMat * z;

    for (int i = 0; i < 10; i++) {
      if (float(i) >= maxDepth) break;

      float angle = atan(z.y, z.x);
      float radius = length(z);
      angle = mod(angle + PI / arms, 2.0 * PI / arms) - PI / arms;
      z = vec2(cos(angle), sin(angle)) * radius;

      z = abs(z) - u_foldBias * (1.0 + u_bass * 0.25);
      z = complexMul(z, z) - u_juliaOffset;

      accum += sin(z.x * 4.0 + u_time * 0.4) * cos(z.y * 4.0 - u_time * 0.25) / scale;
      scale *= 1.4;
    }

    return abs(accum);
  }

  void main() {
    vec2 fragCoord = vUv * u_resolution;
    vec2 st = (fragCoord - 0.5 * u_resolution) / max(min(u_resolution.x, u_resolution.y), 1.0);

    vec2 mouseOffset = (u_mouse / max(u_resolution, vec2(1.0)) - 0.5) * 0.25;
    st += mouseOffset;

    float time = u_time * 0.12 * u_speed;
    float r = length(st);

    float coreGlow = 0.07 / (r + 0.04 + u_bass * 0.15);

    float shockDist = length(fragCoord - u_shockwave) / max(u_dpr, 1.0);
    float shockWave =
      smoothstep(0.0, 35.0, abs(shockDist - u_shockwaveTime * 320.0)) *
      max(0.0, 1.0 - u_shockwaveTime * 1.4);

    float depthParam = clamp(u_depth, 2.0, 10.0);
    float fractalPattern = getFractalDensity(st, time * 0.4, u_arms, depthParam);

    float dust = smoothstep(
      0.65,
      1.0,
      fract(sin(dot(st * r, vec2(12.9898, 78.233))) * 43758.5453)
    );

    vec3 color = mix(u_colLow, u_colHigh, clamp(fractalPattern * 1.4 + r * 0.45, 0.0, 1.0));
    color += u_colCore * coreGlow * (1.0 + u_bass * 1.5);
    color += vec3(0.6, 0.85, 1.0) * dust * (0.25 + u_bass * 0.6);
    color += u_shockColor * shockWave * 2.2;

    float vignette = 1.0 - r * 0.7;
    color *= clamp(vignette, 0.0, 1.0);

    gl_FragColor = vec4(color, 1.0);
  }
`;

  function createShaderOneMaterial(initial = {}) {
    const THREE = THREE_();
    const width = initial.width ?? 1;
    const height = initial.height ?? 1;
    const dpr = initial.dpr ?? 1;

    return new THREE.ShaderMaterial({
      vertexShader: SHADER_ONE_VERTEX,
      fragmentShader: SHADER_ONE_FRAGMENT,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        u_resolution: { value: new THREE.Vector2(width * dpr, height * dpr) },
        u_dpr: { value: dpr },
        u_time: { value: 0 },
        u_bass: { value: initial.bass ?? 0 },
        u_speed: { value: initial.speed ?? 1 },
        u_arms: { value: initial.arms ?? 3 },
        u_depth: { value: initial.depth ?? 6 },
        u_mouse: { value: new THREE.Vector2(width * dpr * 0.5, height * dpr * 0.5) },
        u_shockwave: { value: new THREE.Vector2(-2000, -2000) },
        u_shockwaveTime: { value: 999 },
        u_foldBias: { value: new THREE.Vector2(0.32, 0.14) },
        u_juliaOffset: { value: new THREE.Vector2(0.38, 0.12) },
        u_colLow: { value: new THREE.Color(0.01, 0.1, 0.22) },
        u_colHigh: { value: new THREE.Color(0.92, 0.52, 0.12) },
        u_colCore: { value: new THREE.Color(1.0, 0.88, 0.55) },
        u_shockColor: { value: new THREE.Color(0.25, 0.65, 1.0) },
      },
    });
  }

  function resizeShaderOne(material, width, height, dpr = 1) {
    const u = material.uniforms;
    u.u_resolution.value.set(Math.max(1, width * dpr), Math.max(1, height * dpr));
    u.u_dpr.value = dpr;
  }

  function triggerShaderOneShockwave(material, xPx, yPx) {
    const u = material.uniforms;
    u.u_shockwave.value.set(xPx, yPx);
    u.u_shockwaveTime.value = 0;
  }

  function stepShaderOne(material, dtSeconds, opts = {}) {
    const u = material.uniforms;
    u.u_time.value += dtSeconds;
    u.u_shockwaveTime.value += dtSeconds;

    if (typeof opts.bass === 'number') u.u_bass.value = opts.bass;
    if (opts.mouse) u.u_mouse.value.set(opts.mouse.x, opts.mouse.y);
  }

  /* ---------- level config check ----------
     A level config sets the backdrop for a level: { depth, arms, speed, bass, foldBias, juliaOffset,
     colLow, colHigh, colCore, shockColor, clampDepthMax, phases: [partial configs, one per boss phase] }.
     Colours are [r, g, b] from 0 to 1, or a hex number or '#rrggbb'. Returns { ok, errors, warnings,
     config }, where config is a clean copy with every value in range (depth clamped to clampDepthMax).
     With strict: true any error or warning throws, for dev builds and CI. */
  const RANGES = { depth: [2, 10], arms: [1, 16], speed: [0, 5], bass: [0, 1], clampDepthMax: [2, 10] };
  const VEC2 = ['foldBias', 'juliaOffset'], COLS = ['colLow', 'colHigh', 'colCore', 'shockColor'];
  const KNOWN = new Set([...Object.keys(RANGES), ...VEC2, ...COLS, 'phases', 'name']);
  const DEFAULTS = { depth: 6, arms: 3, speed: 1, bass: 0, foldBias: [0.32, 0.14], juliaOffset: [0.38, 0.12],
    colLow: [0.01, 0.1, 0.22], colHigh: [0.92, 0.52, 0.12], colCore: [1.0, 0.88, 0.55], shockColor: [0.25, 0.65, 1.0] };
  const finite = v => typeof v === 'number' && Number.isFinite(v);
  function toColor(v) {
    if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 0xffffff) return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255];
    if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) return toColor(parseInt(v.slice(1), 16));
    if (Array.isArray(v) && v.length === 3 && v.every(finite)) return v.slice();
    return null;
  }
  function validateShaderOneLevelConfig(config, opts = {}) {
    const errors = [], warnings = [], strict = !!opts.strict;
    const cap = finite(opts.clampDepthMax) ? opts.clampDepthMax : finite(config && config.clampDepthMax) ? config.clampDepthMax : 6;
    function check(c, where, base) {
      const out = { ...base };
      if (!c || typeof c !== 'object' || Array.isArray(c)) { errors.push(`${where}: the config must be an object`); return out; }
      for (const k of Object.keys(c)) if (!KNOWN.has(k)) warnings.push(`${where}.${k}: not a Shader One setting, ignored`);
      for (const [k, [lo, hi]] of Object.entries(RANGES)) {
        if (!(k in c)) continue;
        const v = c[k];
        if (!finite(v)) { errors.push(`${where}.${k}: must be a number`); continue; }
        let x = v;
        if (x < lo || x > hi) { warnings.push(`${where}.${k}: ${v} is outside ${lo} to ${hi}, clamped`); x = Math.min(hi, Math.max(lo, x)); }
        if (k === 'arms' && !Number.isInteger(x)) { warnings.push(`${where}.arms: ${v} is not a whole number, rounded`); x = Math.round(x); }
        out[k] = x;
      }
      if (out.depth > cap) { warnings.push(`${where}.depth: ${out.depth} is above the mobile cap of ${cap}, clamped`); out.depth = cap; }
      for (const k of VEC2) {
        if (!(k in c)) continue;
        const v = c[k], a = Array.isArray(v) ? v : v && finite(v.x) && finite(v.y) ? [v.x, v.y] : null;
        if (!a || a.length !== 2 || !a.every(finite)) { errors.push(`${where}.${k}: must be [x, y] numbers`); continue; }
        if (a.some(n => Math.abs(n) > 2)) warnings.push(`${where}.${k}: values past ±2 blow the fractal out`);
        out[k] = a.map(n => Math.max(-2, Math.min(2, n)));
      }
      for (const k of COLS) {
        if (!(k in c)) continue;
        const col = toColor(c[k]);
        if (!col) { errors.push(`${where}.${k}: must be [r, g, b], a hex number or '#rrggbb'`); continue; }
        if (col.some(n => n < 0 || n > 1)) warnings.push(`${where}.${k}: channels outside 0 to 1, clamped`);
        out[k] = col.map(n => Math.max(0, Math.min(1, n)));
      }
      return out;
    }
    const root = check(config, 'level', DEFAULTS);
    if (config && 'clampDepthMax' in config) delete root.clampDepthMax;
    root.clampDepthMax = cap;
    if (config && config.name !== undefined) root.name = String(config.name);
    root.phases = [];
    if (config && config.phases !== undefined) {
      if (!Array.isArray(config.phases)) errors.push('level.phases: must be a list');
      else config.phases.forEach((p, i) => { const q = check(p, `level.phases[${i}]`, { ...root, phases: undefined }); delete q.phases; delete q.name; root.phases.push(q); });
    }
    const ok = errors.length === 0;
    if (strict && (errors.length || warnings.length)) throw new Error('Shader One level config: ' + [...errors, ...warnings].join('; '));
    return { ok, errors, warnings, config: root };
  }

  return { SHADER_ONE_VERTEX, SHADER_ONE_FRAGMENT, createShaderOneMaterial, resizeShaderOne, triggerShaderOneShockwave, stepShaderOne, validateShaderOneLevelConfig };
})();
