const T = window.THREE;
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/* signs and labels drawn on canvas use the condensed font the page loads */
const SIGN_FONT = '"Barlow Condensed", "Arial Narrow", sans-serif';

/* ---------- city layout: N x N blocks on a grid of roads ---------- */
const N = 8, CELL = 72, ROAD = 16, WALK = 4, HALF = N * CELL / 2, EDGE = HALF + ROAD / 2 + WALK, XW = EDGE + 600;
const roadAt = i => -HALF + i * CELL;                       // i in 0..N
const blockC = i => -HALF + i * CELL + CELL / 2;            // i in 0..N-1
let seed = 7; const srnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

/* no canvas anti-aliasing: every frame is drawn into a multisampled target first (present() in engine9.js) */
const renderer = new T.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' });
/* touch or mouse and keys: Auto follows the main pointer; modules/controls.js lets the player fix it */
const CONTROLS_KEY = 'saltline-controls';
const CONTROLS = (() => { try { return ['touch', 'mouse'].includes(localStorage.getItem(CONTROLS_KEY)) ? localStorage.getItem(CONTROLS_KEY) : 'auto'; } catch (e) { return 'auto'; } })();
const TOUCH = CONTROLS === 'touch' || (CONTROLS === 'auto' && matchMedia('(pointer: coarse)').matches);
/* a first guess from the CPU and memory; the frame-rate governors take over once the game runs */
const DEVICE = deviceTier({ cores: navigator.hardwareConcurrency, memory: navigator.deviceMemory, touch: TOUCH });
renderer.setPixelRatio(Math.min(devicePixelRatio, DEVICE === 'low' ? 1 : TOUCH ? 1.25 : 1.6));
/* half-float render targets need a colour-buffer extension that some older phones lack; they get 8-bit colour instead */
const TARGET_TYPE = renderer.capabilities.isWebGL2 && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float')) ? T.HalfFloatType : T.UnsignedByteType;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
const scene = new T.Scene();
scene.background = new T.Color(0x8fb8e0);
scene.fog = new T.Fog(0x8fb8e0, 120, 520);
const camera = new T.PerspectiveCamera(68, 1, .3, 900);
const hemi = new T.HemisphereLight(0xcfe4ff, 0x5a5048, 1.4); scene.add(hemi);
const sun = new T.DirectionalLight(0xfff0d8, 2.4); scene.add(sun, sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(TOUCH ? 1024 : 2048, TOUCH ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 320 });
sun.shadow.bias = -.0006; sun.shadow.normalBias = .04;

const mat = (color, o) => new T.MeshStandardMaterial(Object.assign({ color, roughness: .85 }, o));
const BOX = new T.BoxGeometry(1, 1, 1);
function box(w, h, d, m, x = 0, y = 0, z = 0, parent) {
  const b = new T.Mesh(BOX, m); b.scale.set(w, h, d); b.position.set(x, y, z);
  b.castShadow = b.receiveShadow = true; if (parent) parent.add(b); return b;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
}

/* ---------- static colliders, bucketed by block ---------- */
const colliders = [];              // {x0,x1,z0,z1,h}
const buckets = new Map();
const bkey = (i, j) => i * 1000 + j;
function addCollider(x0, x1, z0, z1, h) {
  const c = { x0, x1, z0, z1, h }; colliders.push(c);
  for (let i = Math.floor(x0 / 24); i <= Math.floor(x1 / 24); i++)
    for (let j = Math.floor(z0 / 24); j <= Math.floor(z1 / 24); j++) {
      const k = bkey(i, j); if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(c);
    }
}
/* push a circle out of nearby boxes; returns the push normal or null */
/* a car, bus or truck is a solid box along its whole length: push a person out of it (returns true on contact) */
function carBlock(p, c, r) {
  if (!c || !c.def || c === p.car || (c.mesh && !c.mesh.parent)) return false;
  const dy = (p.y || 0) - (c.y || 0); if (dy < -1.2 || dy > .1 + (c.def.h || 1.4)) return false;
  const hw = c.def.w / 2 + r, hl = c.def.l / 2 + r, sn = Math.sin(c.yaw), cs = Math.cos(c.yaw);
  const rx = p.x - c.x, rz = p.z - c.z, lx = rx * cs - rz * sn, lz = rx * sn + rz * cs;
  if (Math.abs(lx) >= hw || Math.abs(lz) >= hl) return false;
  let nx = lx, nz = lz; if (hw - Math.abs(lx) < hl - Math.abs(lz)) nx = Math.sign(lx || 1) * hw; else nz = Math.sign(lz || 1) * hl;
  p.x = c.x + nx * cs + nz * sn; p.z = c.z - nx * sn + nz * cs; return true;
}
function collide(p, r) {
  let hit = null;
  const i0 = Math.floor((p.x - r) / 24), i1 = Math.floor((p.x + r) / 24), j0 = Math.floor((p.z - r) / 24), j1 = Math.floor((p.z + r) / 24);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const c of buckets.get(bkey(i, j)) || []) {
    /* walls always block; a low thing (a bench, a table, a low wall) stops blocking once you are above its top */
    if (c.y0 !== undefined ? ((p.y || 0) < c.y0 - .2 || (p.y || 0) > c.h - .2) : (c.h < 2.2 && (p.y || 0) > c.h - .2)) continue;
    const cx = clamp(p.x, c.x0, c.x1), cz = clamp(p.z, c.z0, c.z1);
    let dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue;
    let nx, nz, push;
    if (d2 > 1e-8) { const d = Math.sqrt(d2); nx = dx / d; nz = dz / d; push = r - d; }
    else {
      const o = [p.x - c.x0, c.x1 - p.x, p.z - c.z0, c.z1 - p.z], m = o.indexOf(Math.min(...o));
      nx = m === 0 ? -1 : m === 1 ? 1 : 0; nz = m === 2 ? -1 : m === 3 ? 1 : 0; push = o[m] + r;
    }
    p.x += nx * push; p.z += nz * push; hit = { x: nx, z: nz };
  }
  return hit;
}
/* distance along a ray (x,z plane with height) to the first building, or max */
function rayWorld(o, d, max) {
  let best = max;
  for (const c of colliders) {
    let t0 = 0, t1 = best, ok = true;
    for (const [oo, dd, a, b] of [[o.x, d.x, c.x0, c.x1], [o.y, d.y, c.y0 || 0, c.h], [o.z, d.z, c.z0, c.z1]]) {
      if (Math.abs(dd) < 1e-9) { if (oo < a || oo > b) { ok = false; break; } continue; }
      let u = (a - oo) / dd, v = (b - oo) / dd; if (u > v) [u, v] = [v, u];
      t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) { ok = false; break; }
    }
    if (ok && t0 < best) best = t0;
  }
  return best;
}

/* ---------- ground, sea ---------- */
const flat = (w, d, m, x, y, z) => { const p = new T.Mesh(new T.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; scene.add(p); return p; };
const sea = flat(2400, 2400, mat(0x1d5f7a, { roughness: .25, metalness: .2 }), 0, -1.2, 0);
box(EDGE * 2, 1.4, EDGE * 2, mat(0x3a3d45), 0, -.72, 0, scene);
const beach = flat(EDGE * 2, 46, mat(0xe4cd9a), 0, -.3, EDGE + 23); beach.rotation.x = -Math.PI / 2 + .02;
{ const line = mat(0xe8c24a, { roughness: .6 }), white = mat(0xd8d8d2);
  const dashes = [], bars = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j < N; j++) {
    const a = roadAt(i), s = roadAt(j);
    for (let t = 13; t < CELL - 10; t += 6) dashes.push([a, s + t, .25, 3], [s + t, a, 3, .25]);
    for (let k = -6; k <= 6; k += 2) bars.push([a + k, s + ROAD / 2 + 1.6, .9, 2.4], [s + ROAD / 2 + 1.6, a + k, 2.4, .9]);
  }
  const m4 = new T.Matrix4();
  for (const [list, m] of [[dashes, line], [bars, white]]) {
    const im = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m, list.length);
    list.forEach(([x, z, w, d], n) => im.setMatrixAt(n, m4.makeScale(w, 1, d).setPosition(x, .012, z)));
    im.receiveShadow = true; scene.add(im);
  }
}

/* ---------- buildings ---------- */
const winTex = (wall, glass, lit) => [false, true].map(night => canvasTex(128, 128, g => {
  g.fillStyle = night ? '#000' : wall; g.fillRect(0, 0, 128, 128);
  let s = 3; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const on = r() < .38; g.fillStyle = night ? (on ? lit : '#05070a') : glass; g.fillRect(x * 32 + 6, y * 32 + 7, 20, 18);
  }
}));
const STYLES = [['#c9b8a2', '#3c5468', '#ffd58a'], ['#9aa7b2', '#24394d', '#bfe6ff'], ['#b96f5c', '#34404c', '#ffc46b'], ['#e2d8c8', '#4a7480', '#ffe9b0'], ['#57606e', '#7fa8c4', '#d8f0ff'], ['#d99a8b', '#355a66', '#ffb0c8']]
  .map(([w, g, l], i) => { const [day, night] = winTex(w, g, l); return (i % 2 ? stonify : brickify)(mat(0xffffff, { map: day, emissiveMap: night, emissive: 0xffffff, emissiveIntensity: 0, roughness: .7 }), true); });
const roofMat = mat(0x4a4c52);
const OPEN = new Set(['3,3', '4,3', '4,4', '2,4', '5,4', '3,5', '4,5', '3,2', '2,5', '5,3']);
function building(x, z, w, d, h, style) {
  if (OPEN.has(Math.floor((x + HALF) / CELL) + ',' + Math.floor((z + HALF) / CELL))) return;
  const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, nr = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round((Math.abs(nr.getX(i)) > .5 ? d : w) / 12)), uv.getY(i) * Math.max(1, Math.round(h / 12)));
  const m = new T.Mesh(g, [style, style, roofMat, roofMat, style, style]);
  m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true; scene.add(m);
  box(w * .35, 1.4, d * .3, roofMat, x + w * .15, h + .7, z - d * .12, scene);
  addCollider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, h); BLD.push([x, z, w, d]);
}
const neon = [];
function sign(text, color, x, y, z, ry, w = 9) {
  const tex = canvasTex(512, 128, g => {
    g.fillStyle = '#10121a'; g.fillRect(0, 0, 512, 128); g.strokeStyle = color; g.lineWidth = 8; g.strokeRect(8, 8, 496, 112);
    g.fillStyle = color; g.font = '800 68px ' + SIGN_FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 68, 460);
  });
  const m = new T.Mesh(new T.PlaneGeometry(w, w / 4), new T.MeshBasicMaterial({ map: tex }));
  m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); neon.push(m); return m;
}

const extrasGlow = [], extrasSignals = [];
const PARKS = ['2,3', '5,5', '6,1'], LOTS = ['1,6', '4,2', '3,4', '6,6'];
/* land beyond the old edges (the airport island and its causeway, modules/airport.js): the edge rules let people and cars onto it */
const AIRPORT_BOX = [];
const inAirport = (x, z, m = 0) => AIRPORT_BOX.some(b => x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m);
/* land out in the southern sea (the theatre island and its bridge) */
const SOUTH_BOX = [];
const inSouth = (x, z, m = 0) => SOUTH_BOX.some(b => x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m);
const walkMat = walkify(mat(0x9b9a95)), grassMat = mat(0x4f8a4a), lotMat = roadify(mat(0x52555d));
const palms = [], lamps = [];
for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
  const cx = blockC(i), cz = blockC(j), side = CELL - ROAD, key = i + ',' + j;
  flat(side, side, walkMat, cx, .02, cz);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) lamps.push([cx + dx * (side / 2 - .8), cz + dz * (side / 2 - .8)]);
  const inner = side - WALK * 2;
  if (PARKS.includes(key)) {
    flat(inner, inner, grassMat, cx, .035, cz);
    for (let n = 0; n < 14; n++) palms.push([cx + (srnd() - .5) * inner * .9, cz + (srnd() - .5) * inner * .9]);
    continue;
  }
  if (LOTS.includes(key)) { flat(inner, inner, lotMat, cx, .035, cz); continue; }
  const centre = 1 - Math.hypot(i - 3.5, j - 3.5) / 5;
  const split = srnd() < .65 ? 2 : 1, s = inner / split;
  for (let a = 0; a < split; a++) for (let b = 0; b < split; b++) {
    const w = s - 2 - srnd() * 3, d = s - 2 - srnd() * 3, h = 8 + srnd() * 14 + Math.max(0, centre) ** 2 * 62 * srnd();
    const style = STYLES[srnd() * STYLES.length | 0];
    if (['2,6', '5,2', '6,4'].includes(key)) { if (split === 2 && b === 0) continue; if (split === 1) { building(cx, cz + inner / 2 - 9, w, 16, h, style); continue; } }
    building(cx - inner / 2 + s * (a + .5), cz - inner / 2 + s * (b + .5), w, d, h, style);
  }
}
for (let i = 0; i <= N; i++) palms.push([roadAt(i), EDGE + 6 + (i % 3) * 3], [roadAt(i) + 30, EDGE + 18]);

{ const m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), s = new T.Vector3(1, 1, 1);
  const inst = (geo, m, list, y) => { const im = new T.InstancedMesh(geo, m, list.length); list.forEach(([x, z], n) => im.setMatrixAt(n, m4.compose(v.set(x, y, z), q.setFromAxisAngle(T.Object3D.DEFAULT_UP, x * 3.1 + z), s))); im.castShadow = true; scene.add(im); return im; };
  inst(new T.CylinderGeometry(.22, .36, 7, 6), mat(0x8a6a48), palms, 3.5);
  const leaf = new T.ConeGeometry(3.2, 1.5, 7); inst(leaf, mat(0x2f7d46, { flatShading: true }), palms, 7.4);
  inst(new T.CylinderGeometry(.09, .12, 5.4, 5), mat(0x30343c), lamps, 2.7);
  neon.lampMat = mat(0xfff0c0, { emissive: 0xffd890, emissiveIntensity: 0 });
  inst(new T.SphereGeometry(.34, 8, 6), neon.lampMat, lamps, 5.55);
  palms.forEach(([x, z]) => addCollider(x - .35, x + .35, z - .35, z + .35, 7));
}
/* docks: containers and a pier on the north shore */
{ const cols = [0xb0443c, 0x2f6f8f, 0xd08a2e, 0x4a7a52];
  box(14, .8, 60, mat(0x6d5a44), roadAt(4), -.45, -EDGE - 30, scene);
  for (let n = 0; n < 16; n++) {
    const x = -EDGE + 30 + n * 16 + (n % 3) * 3; if (Math.abs(x - roadAt(4)) < 14) continue;
    box(12, 3, 3.4, mat(cols[n % 4]), x, 1.5, -EDGE + 2.2, scene); addCollider(x - 6, x + 6, -EDGE + .5, -EDGE + 3.9, 3);
  }
}

/* ---------- places of interest (all sit on the sidewalk in front of a block) ---------- */
const front = (i, j) => ({ x: blockC(i), z: roadAt(j) + ROAD / 2 + 2 });
for (const [k, i, j] of [['guns', 2, 6], ['paint', 5, 2], ['clinic', 6, 4]]) sign({ guns: 'GILL & SON', paint: 'COASTLINE RESPRAY', clinic: 'CALDER CLINIC' }[k], { guns: '#ffb347', paint: '#ff5d8f', clinic: '#7fe8ff' }[k], blockC(i), 5.9, roadAt(j) + ROAD / 2 + 3.6, Math.PI, 12);
const PLACES = {
  garage: { x: blockC(3), z: blockC(4), name: "Juno's Garage", c: '#3fe0c5', icon: 'J' },
  paint:  { ...front(5, 2), z: roadAt(2) + ROAD / 2 + 11.5, name: 'Coastline Respray', c: '#ff5d8f', icon: 'P' },
  guns:   { ...front(2, 6), z: roadAt(6) + ROAD / 2 + 11.5, name: 'Gill & Son Hardware', c: '#ffb347', icon: 'G' },
  clinic: { ...front(6, 4), z: roadAt(4) + ROAD / 2 + 11.5, name: 'Calder Clinic', c: '#ffffff', icon: '+' },
  police: { ...front(1, 2), name: 'Police Precinct', c: '#6aa8ff', icon: '★' },
};
for (const k of ['police']) {
  const p = PLACES[k]; sign(p.name.toUpperCase(), p.c, p.x, 4.6, p.z + 1.3, 0);
  box(.2, 4.6, .2, roofMat, p.x - 4.3, 2.3, p.z + 1.2, scene); box(.2, 4.6, .2, roofMat, p.x + 4.3, 2.3, p.z + 1.2, scene);
}

function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

/* ---------- sprite generator: every picture in the game is drawn here from a kind and a seed ---------- */
const Sprites = (() => {
  const cache = new Map();
  const rng = s => { let a = (s * 2654435761 >>> 0) || 1; return () => { a ^= a << 13; a >>>= 0; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; }; };
  const of = (r, a) => a[r() * a.length | 0];
  const HUES = ['#ff5d8f', '#3fe0c5', '#ffb347', '#8fb8ff', '#c99bff', '#8ff0a4', '#ff7a5a'];
  const rr = (g, x, y, w, h, c, rad = 0) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, rad); g.fill(); };
  const circ = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const poly = (g, pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); };
  const text = (g, t, x, y, size, c, max) => { g.fillStyle = c; g.font = `800 ${size}px ${SIGN_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y, max); };
  const SYL = ['Mar', 'Sol', 'Tide', 'Lux', 'Pal', 'Cor', 'Vel', 'Bri', 'Nova', 'Kel', 'Dri', 'Azu'], END = ['a', 'o', 'ine', 'ex', 'ora', 'wave', 'co', 'ly'];
  const word = r => of(r, SYL) + of(r, END);
  const KINDS = {
    portrait: [64, 64, (g, r) => {
      const skin = of(r, ['#f0c29a', '#d29a6c', '#a86f48', '#6e4630']), hair = of(r, ['#20140c', '#4a2c18', '#c9a24a', '#14151a', '#b0432f', '#8a8f99']), style = r() * 4 | 0;
      rr(g, 0, 0, 64, 64, of(r, ['#203048', '#40223a', '#12413e', '#4a3218']));
      rr(g, 10, 48, 44, 20, of(r, HUES), 10); rr(g, 27, 40, 10, 12, skin);
      if (style === 1) rr(g, 14, 12, 36, 38, hair, 14);
      rr(g, 18, 14, 28, 33, skin, 12);
      if (style !== 3) rr(g, 16, 10, 32, 12, hair, 7); if (style === 2) { rr(g, 16, 8, 32, 9, of(r, HUES), 4); rr(g, 34, 14, 22, 4, '#111', 2); }
      for (const x of [25, 39]) { rr(g, x - 3, 27, 7, 4, '#fff', 2); rr(g, x - 1, 27, 3, 4, '#1a1a22'); rr(g, x - 4, 23, 9, 2, hair); }
      rr(g, 31, 30, 3, 7, 'rgba(0,0,0,.18)'); rr(g, 27, 40, 11, 2, '#7a3038', 1);
      if (r() < .3) { rr(g, 20, 25, 11, 8, '#10131acc', 2); rr(g, 34, 25, 11, 8, '#10131acc', 2); rr(g, 30, 27, 4, 2, '#10131a'); }
      if (r() < .3) rr(g, 22, 40, 20, 8, hair + '88', 4);
      for (const x of [15.5, 48.5]) circ(g, x, 31, 3.2, skin); if (r() < .4) circ(g, 49, 36, 1.5, '#ffd86b');
      { const sh = g.createLinearGradient(16, 0, 48, 0); sh.addColorStop(0, '#ffffff22'); sh.addColorStop(.5, '#0000'); sh.addColorStop(1, '#00000040'); rr(g, 18, 14, 28, 33, sh, 12); }
      for (const x of [26.4, 40.4]) circ(g, x, 28.2, .6, '#fff'); poly(g, [[24, 49], [32, 57], [40, 49]], '#0004'); rr(g, 22, 15, 14, 2, '#ffffff33', 1);
    }],
    weapon: [128, 56, (g, r, i) => {
      const m = '#e9e4da', d = '#9aa0ab';
      if (i === 0) { rr(g, 40, 14, 46, 30, m, 9); for (let k = 0; k < 4; k++) rr(g, 42 + k * 11, 8, 9, 14, m, 4); rr(g, 30, 30, 20, 10, d, 5); }
      if (i === 1) { rr(g, 30, 12, 66, 13, m, 2); rr(g, 34, 24, 40, 6, d); poly(g, [[40, 28], [58, 28], [50, 50], [34, 50]], m); }
      if (i === 2) { rr(g, 22, 14, 76, 15, m, 2); rr(g, 98, 18, 18, 6, d); rr(g, 58, 28, 11, 24, d, 2); poly(g, [[34, 28], [48, 28], [42, 48], [28, 48]], m); rr(g, 6, 16, 18, 8, d); }
      if (i === 3) { rr(g, 40, 16, 84, 7, m); rr(g, 40, 25, 70, 6, d); rr(g, 66, 24, 30, 11, m, 4); poly(g, [[42, 14], [42, 32], [4, 46], [2, 30]], m); }
      if (i === 5) { rr(g, 50, 16, 60, 9, m, 2); rr(g, 34, 14, 30, 18, d, 5); circ(g, 49, 23, 6, '#4a4f59'); poly(g, [[34, 26], [50, 30], [36, 52], [20, 48]], '#a86f48'); }
      if (i === 6) { rr(g, 30, 22, 94, 7, m); rr(g, 40, 7, 40, 9, d, 4); rr(g, 46, 14, 4, 10, d); rr(g, 68, 14, 4, 10, d); rr(g, 36, 22, 40, 12, m, 3); poly(g, [[38, 22], [38, 36], [4, 48], [4, 26]], '#a86f48'); rr(g, 58, 32, 8, 12, d); }
      if (i === 7) { rr(g, 28, 12, 80, 18, m, 3); rr(g, 108, 16, 16, 7, d); circ(g, 70, 38, 13, d); circ(g, 70, 38, 5, '#4a4f59'); poly(g, [[36, 30], [50, 30], [42, 52], [28, 50]], m); rr(g, 6, 14, 24, 14, d, 3); }
      if (i === 8) { rr(g, 24, 16, 78, 16, m, 2); rr(g, 102, 20, 22, 6, d); rr(g, 52, 32, 30, 18, '#6b7a4a', 3); poly(g, [[94, 30], [88, 54], [92, 54], [99, 30]], d); poly(g, [[99, 30], [108, 54], [112, 54], [104, 30]], d); poly(g, [[24, 16], [24, 34], [2, 42], [2, 20]], m); rr(g, 40, 8, 40, 5, d, 2); }
      if (i === 9) { rr(g, 8, 18, 96, 18, '#8a9a5a', 5); poly(g, [[104, 14], [124, 27], [104, 40]], '#d6453d'); rr(g, 8, 14, 10, 26, d, 3); rr(g, 46, 34, 9, 18, m, 2); rr(g, 70, 34, 9, 14, d, 2); rr(g, 50, 8, 22, 11, d, 3); }
      if (i === 10) { for (const x of [44, 84]) { circ(g, x, 33, 17, '#6b7a4a'); rr(g, x - 6, 8, 12, 10, d, 2); rr(g, x + 4, 8, 12, 4, m, 2); g.strokeStyle = m; g.lineWidth = 2; g.beginPath(); g.arc(x - 9, 11, 5, 0, 7); g.stroke(); rr(g, x - 16, 31, 32, 3, '#4a5a32'); } }
      if (i === 4) { rr(g, 26, 16, 72, 14, m, 2); rr(g, 98, 20, 28, 5, d); rr(g, 46, 6, 34, 7, d, 3); poly(g, [[62, 30], [78, 30], [86, 52], [72, 54]], d); poly(g, [[28, 16], [28, 34], [2, 40], [2, 20]], m); }
    }],
    blip: [40, 40, (g, r, i) => {
      const [c, t] = [['#3fe0c5', 'J'], ['#ff5d8f', 'P'], ['#ffb347', 'G'], ['#f4f4f4', '+'], ['#6aa8ff', '★'], ['#8ff0a4', '$'], ['#ffd23f', '!'], ['#c99bff', 'B'], ['#ff9a3c', 'R'], ['#ff7a5a', 'M'], ['#ffffff', 'H']][i];
      circ(g, 20, 20, 18, '#0d0f16'); circ(g, 20, 20, 15, c); text(g, t, 20, 21, 22, '#0d0f16');
    }],
    billboard: [256, 128, (g, r) => {
      const a = of(r, HUES), bg = of(r, ['#14182a', '#2a1430', '#0e2a2c', '#2c2014']), kind = r() * 5 | 0;
      rr(g, 0, 0, 256, 128, bg); const gr = g.createLinearGradient(0, 0, 256, 128); gr.addColorStop(0, a + '00'); gr.addColorStop(1, a + '55'); rr(g, 0, 0, 256, 128, gr);
      if (kind === 0) { rr(g, 188, 26, 34, 84, a, 10); rr(g, 197, 10, 16, 18, '#eee', 3); text(g, 'SODA', 205, 68, 16, bg, 30); }
      if (kind === 1) { circ(g, 204, 58, 34, '#ffd86b'); for (let k = 0; k < 4; k++) rr(g, 160, 72 + k * 10, 90, 4, bg); }
      if (kind === 2) { rr(g, 164, 62, 78, 24, a, 10); rr(g, 180, 46, 40, 20, a, 8); circ(g, 180, 90, 11, '#eee'); circ(g, 226, 90, 11, '#eee'); }
      if (kind === 3) { rr(g, 184, 14, 40, 100, '#eee', 7); rr(g, 189, 24, 30, 76, a, 3); }
      if (kind === 4) for (let k = 0; k < 3; k++) poly(g, [[160 + k * 24, 106], [184 + k * 24, 30 + k * 12], [208 + k * 24, 106]], k % 2 ? '#eee' : a);
      text(g, word(r).toUpperCase(), 82, 50, 44, '#fff', 145); text(g, of(r, ['TASTE THE TIDE', 'DRIVE IT HOME', 'NOW BOARDING', 'ZERO DOWN', 'STAY SALTY', 'OPEN LATE']), 82, 88, 18, a, 140);
    }],
    storefront: [256, 80, (g, r) => {
      const a = of(r, HUES), wall = of(r, ['#3b3036', '#2d3a46', '#4a4038', '#303a34']);
      rr(g, 0, 0, 256, 80, wall); rr(g, 6, 2, 244, 20, '#10121a', 3); text(g, word(r).toUpperCase() + ' ' + of(r, ['DINER', 'PAWN', 'MARKET', 'TATTOO', 'BOOKS', 'NOODLES', 'SURF', 'LOANS']), 128, 13, 17, a, 230);
      for (let k = 0; k < 8; k++) rr(g, 6 + k * 30.5, 23, 31, 10, k % 2 ? '#eee' : a);
      for (const x of [10, 170]) { rr(g, x, 36, 76, 40, '#16303f'); poly(g, [[x + 8, 76], [x + 34, 36], [x + 46, 36], [x + 20, 76]], '#ffffff18'); for (let k = 0; k < 4; k++) rr(g, x + 8 + k * 17, 60 - r() * 10, 11, 16, of(r, HUES), 2); }
      rr(g, 100, 36, 56, 44, '#0f141c'); rr(g, 104, 40, 22, 40, '#23465a'); rr(g, 130, 40, 22, 40, '#23465a');
    }],
    graffiti: [128, 64, (g, r) => { g.lineCap = 'round'; for (let k = 0; k < 4; k++) { g.strokeStyle = of(r, HUES); g.lineWidth = 4 + r() * 6; g.beginPath(); g.moveTo(10 + r() * 30, 10 + r() * 44); g.bezierCurveTo(r() * 128, r() * 64, r() * 128, r() * 64, 90 + r() * 30, 10 + r() * 44); g.stroke(); } text(g, word(r).toUpperCase(), 64, 34, 30, '#fff', 116); }],
    frond: [128, 128, (g, r) => { for (let k = 0; k < 9; k++) { g.save(); g.translate(64, 64); g.rotate(k / 9 * 6.283 + r() * .3); const c = of(r, ['#2f7d46', '#3a9152', '#276b3c']); for (let t = 6; t < 60; t += 5) { const w = 13 * Math.sin(t / 62 * 3.14); poly(g, [[t, 0], [t + 11, -w], [t + 6, 0], [t + 11, w]], c); } rr(g, 0, -1.5, 58, 3, '#5a7a3a'); g.restore(); } }],
    soft: [64, 64, g => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, '#ffffffff'); gr.addColorStop(1, '#ffffff00'); rr(g, 0, 0, 64, 64, gr); }],
    motorcycle: [128, 96, (g, r) => { const c = of(r, HUES); for (const x of [30, 98]) { circ(g, x, 68, 21, '#111319'); circ(g, x, 68, 12, '#c9ced6'); circ(g, x, 68, 4, '#111319'); } g.strokeStyle = '#c9ced6'; g.lineWidth = 5; g.beginPath(); g.moveTo(98, 68); g.lineTo(82, 30); g.lineTo(94, 26); g.stroke(); poly(g, [[34, 52], [58, 40], [84, 36], [78, 58], [50, 68]], c); poly(g, [[14, 40], [52, 42], [48, 52]], c); rr(g, 36, 36, 28, 8, '#14151a', 4); rr(g, 48, 58, 28, 16, '#5b616d', 4); rr(g, 12, 70, 44, 7, '#e9e4da', 3); circ(g, 92, 36, 6, '#fff3c4'); g.strokeStyle = '#ffffff66'; g.lineWidth = 2; g.beginPath(); g.moveTo(58, 44); g.lineTo(80, 40); g.stroke(); }],
    helicopter: [128, 96, (g, r) => { const c = of(r, HUES); rr(g, 6, 16, 116, 4, '#c9ced6', 2); rr(g, 70, 18, 6, 16, '#8a8f99'); poly(g, [[56, 40], [8, 44], [8, 52], [56, 62]], c); poly(g, [[8, 46], [4, 26], [16, 26], [20, 46]], c); circ(g, 10, 38, 10, '#ffffff22'); g.fillStyle = c; g.beginPath(); g.ellipse(76, 52, 34, 22, 0, 0, 7); g.fill(); g.fillStyle = '#15212f'; g.beginPath(); g.ellipse(90, 47, 18, 14, 0, 0, 7); g.fill(); poly(g, [[82, 40], [94, 38], [84, 54]], '#ffffff33'); rr(g, 56, 58, 40, 5, '#eee', 2); for (const x of [62, 90]) rr(g, x, 70, 4, 12, '#8a8f99'); rr(g, 46, 80, 68, 5, '#c9ced6', 3); }],
    crack: [128, 128, (g, r) => { const gr = g.createLinearGradient(0, 0, 128, 128); gr.addColorStop(0, '#2c4258'); gr.addColorStop(1, '#101b28'); rr(g, 0, 0, 128, 128, gr); g.lineCap = 'round'; for (let h = 0; h < 3; h++) { const x = 20 + r() * 88, y = 20 + r() * 88; for (let k = 0; k < 11; k++) { let a = k / 11 * 6.283 + r() * .4, px = x, py = y; g.strokeStyle = '#dcefff'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(px, py); for (let s = 0; s < 4; s++) { a += r() * .5 - .25; px += Math.cos(a) * 13; py += Math.sin(a) * 13; g.lineTo(px, py); } g.stroke(); } for (const rad of [8, 17, 30]) { g.strokeStyle = '#dcefff88'; g.beginPath(); for (let k = 0; k <= 9; k++) { const a = k / 9 * 6.283, q = rad * (.8 + r() * .4); k ? g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.stroke(); } circ(g, x, y, 3, '#fff'); } }],
    scorch: [128, 128, (g, r) => { for (let k = 0; k < 70; k++) { const a = r() * 6.283, q = r() * r() * 46, x = 64 + Math.cos(a) * q, y = 64 + Math.sin(a) * q, s = 6 + r() * 16; const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, '#0506087a'); gr.addColorStop(1, '#05060800'); circ(g, x, y, s, gr); } }],
    smoke: [96, 96, (g, r) => { for (let k = 0; k < 26; k++) { const a = r() * 6.283, q = r() * 24, x = 48 + Math.cos(a) * q, y = 48 + Math.sin(a) * q, s = 10 + r() * 13; const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, '#ffffff66'); gr.addColorStop(1, '#ffffff00'); circ(g, x, y, s, gr); } }],
    flare: [96, 96, (g, r) => { const gr = g.createRadialGradient(48, 48, 0, 48, 48, 46); gr.addColorStop(0, '#ffffffff'); gr.addColorStop(.18, '#fff2c8ee'); gr.addColorStop(.5, '#ff9a3c44'); gr.addColorStop(1, '#ff9a3c00'); rr(g, 0, 0, 96, 96, gr); for (let k = 0; k < 4; k++) { g.save(); g.translate(48, 48); g.rotate(k * 1.571 + r() * .2); poly(g, [[0, -2], [46, 0], [0, 2]], '#ffffffaa'); g.restore(); } }],
    bullethole: [32, 32, (g, r) => { const gr = g.createRadialGradient(16, 16, 2, 16, 16, 15); gr.addColorStop(0, '#000'); gr.addColorStop(.35, '#d9dde3'); gr.addColorStop(.5, '#5b616d'); gr.addColorStop(1, '#5b616d00'); circ(g, 16, 16, 15, gr); circ(g, 16, 16, 5, '#050608'); for (let k = 0; k < 6; k++) { const a = r() * 6.283; poly(g, [[16, 16], [16 + Math.cos(a) * 14, 16 + Math.sin(a) * 14], [16 + Math.cos(a + .3) * 6, 16 + Math.sin(a + .3) * 6]], '#14151a'); } }],
    pickup: [64, 64, (g, r, i = 0) => { const c = ['#8ff0a4', '#ff5a5a', '#7fb8ff', '#ffb347'][i]; circ(g, 32, 32, 30, c + '33'); circ(g, 32, 32, 24, '#0d0f16'); g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.arc(32, 32, 24, 0, 7); g.stroke(); if (i === 0) text(g, '$', 32, 34, 36, c); if (i === 1) { rr(g, 27, 17, 10, 30, c, 2); rr(g, 17, 27, 30, 10, c, 2); } if (i === 2) poly(g, [[32, 15], [46, 21], [43, 39], [32, 49], [21, 39], [18, 21]], c); if (i === 3) for (let k = 0; k < 3; k++) { rr(g, 19 + k * 10, 27, 7, 19, c, 1); poly(g, [[19 + k * 10, 27], [22.5 + k * 10, 17], [26 + k * 10, 27]], '#e9e4da'); } }],
    roadsign: [96, 96, (g, r) => { const k = r() * 3 | 0; if (k === 0) { circ(g, 48, 48, 44, '#f4f4f0'); circ(g, 48, 48, 39, '#d6453d'); circ(g, 48, 48, 30, '#f4f4f0'); text(g, of(r, ['30', '50', '70']), 48, 51, 38, '#14151a'); } if (k === 1) { poly(g, [[48, 3], [93, 48], [48, 93], [3, 48]], '#14151a'); poly(g, [[48, 9], [87, 48], [48, 87], [9, 48]], '#ffd23f'); text(g, of(r, ['!', 'RAMP', 'DOCK']), 48, 50, 28, '#14151a', 52); } if (k === 2) { rr(g, 4, 20, 88, 56, '#f4f4f0', 8); rr(g, 8, 24, 80, 48, '#1f6f4a', 6); text(g, of(r, ['PIER', 'BEACH', 'HARBOR', 'CENTRE']), 48, 40, 24, '#fff', 72); poly(g, [[24, 58], [56, 58], [56, 50], [74, 62], [56, 72], [56, 65], [24, 65]], '#fff'); } }],
    car: [64, 64, (g, r) => { const c = of(r, HUES); rr(g, 16, 4, 32, 56, c, 11); rr(g, 20, 18, 24, 26, '#15212f', 6); rr(g, 22, 25, 20, 14, c, 4); for (const x of [11, 47]) for (const y of [11, 40]) rr(g, x, y, 6, 13, '#111', 2); rr(g, 20, 5, 7, 4, '#fff3c4'); rr(g, 37, 5, 7, 4, '#fff3c4'); const s = g.createLinearGradient(16, 0, 48, 0); s.addColorStop(0, '#0004'); s.addColorStop(.3, '#fff5'); s.addColorStop(.55, '#0000'); s.addColorStop(1, '#0006'); rr(g, 16, 4, 32, 56, s, 11); poly(g, [[22, 20], [30, 20], [22, 36]], '#ffffff44'); for (const x of [19, 39]) rr(g, x, 55, 6, 3, '#ff3b3b', 1); for (const x of [12, 48]) rr(g, x, 21, 4, 4, c, 2); }],
  };
  function get(kind, seed = 1, variant) {
    const key = kind + ':' + seed + ':' + variant; if (cache.has(key)) return cache.get(key);
    const [w, h, draw] = KINDS[kind], c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const g = c.getContext('2d'); g.scale(2, 2); draw(g, rng(seed + 11), variant); cache.set(key, c); return c;
  }
  const texes = new Map();
  function tex(kind, seed, variant) { const c = get(kind, seed, variant); if (!texes.has(c)) { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; texes.set(c, t); } return texes.get(c); }
  return { get, tex, kinds: Object.keys(KINDS), url: (k, s, v) => get(k, s, v).toDataURL(), forget: () => { for (const k of [...cache.keys()]) if (+k.split(':')[1] >= 5000) cache.delete(k); } };
})();

/* ---------- audio: all synthesised ---------- */
const Audio_ = (() => {
  let ac, out, mout, noiseBuf, eng, engG, sirG, sir, musicG, on = true, step = 0, next = 0, station = 1;
  const STATIONS = [null,
    { name: 'Tidewave 88', bpm: 96, root: 45, prog: [0, -4, 3, -2], wave: 'sawtooth', lead: [12, 0, 19, 0, 15, 0, 22, 19] },
    { name: 'Dockside Bass', bpm: 122, root: 38, prog: [0, 0, 5, 3], wave: 'square', lead: [0, 12, 0, 7, 10, 0, 12, 0] },
    { name: 'Palm Drift FM', bpm: 78, root: 50, prog: [0, 5, -3, 2], wave: 'triangle', lead: [16, 0, 0, 19, 0, 23, 0, 0] }];
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  function init() {
    if (ac) { ac.resume(); return; }
    ac = new (window.AudioContext || window.webkitAudioContext)();
    out = ac.createGain(); out.gain.value = on ? .6 : 0; out.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type, f, lp) => { const o = ac.createOscillator(), g = ac.createGain(), fl = ac.createBiquadFilter(); o.type = type; o.frequency.value = f; fl.frequency.value = lp; g.gain.value = 0; o.connect(fl).connect(g).connect(out); o.start(); return [o, g]; };
    [eng, engG] = loop('sawtooth', 50, 420); [sir, sirG] = loop('triangle', 700, 2000);
    /* the built-in stations have their own output, so music and effects can be mixed apart (modules/mixer.js) */
    mout = ac.createGain(); mout.gain.value = on ? .6 : 0; mout.connect(ac.destination);
    musicG = ac.createGain(); musicG.gain.value = .16; musicG.connect(mout); next = ac.currentTime;
  }
  function tone(f, dur, vol, type, t, dest) {
    if (!ac) return; t = t || ac.currentTime;
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'square'; o.frequency.value = f;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(dest || out); o.start(t); o.stop(t + dur);
  }
  function noise(dur, vol, freq, t, dest) {
    if (!ac || vol < .005) return; t = t || ac.currentTime;
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = noiseBuf; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f).connect(g).connect(dest || out); s.start(t, Math.random() * .5); s.stop(t + dur);
  }
  return {
    init, tone, noise, nodes: () => [ac, out, noiseBuf], get ctx() { return ac; }, get out() { return out; }, get musicOut() { return mout; }, get on() { return on; },
    toggle() { on = !on; if (out) out.gain.value = on ? .6 : 0; if (mout) mout.gain.value = on ? .6 : 0; return on; },
    radio() { station = (station + 1) % STATIONS.length; return STATIONS[station] ? STATIONS[station].name : 'Radio off'; },
    pause(p) { if (ac) p ? ac.suspend() : ac.resume(); },
    update(inCar, speed, siren) {
      if (!ac) return; const t = ac.currentTime;
      eng.frequency.setTargetAtTime(38 + (Math.abs(speed) % 16) * 6 + Math.abs(speed) * 1.4, t, .05);
      engG.gain.setTargetAtTime(inCar ? .1 : 0, t, .1);
      sir.frequency.setTargetAtTime(Math.sin(t * 5) > 0 ? 780 : 590, t, .03); sirG.gain.setTargetAtTime(siren, t, .2);
      const s = Audio_.ownMusic ? null : STATIONS[station]; if (!s || !inCar) { next = t; return; }
      if (next < t - .2) next = t;
      while (next < t + .15) {
        const dt = 60 / s.bpm / 4, root = s.root + s.prog[(step >> 4) % 4];
        if (step % 4 === 0) { tone(110, .12, .9, 'sine', next, musicG); tone(55, .18, .9, 'sine', next, musicG); }
        if (step % 8 === 4) noise(.14, .6, 3000, next, musicG);
        if (step % 2 === 1) noise(.03, .25, 9000, next, musicG);
        if (step % 2 === 0) tone(hz(root), dt * 1.7, .35, s.wave, next, musicG);
        const l = s.lead[(step >> 1) % 8]; if (l && step % 2 === 0 && (step >> 6) % 2) tone(hz(root + 12 + l), dt * 3, .14, s.wave, next, musicG);
        next += dt; step++;
      }
    }
  };
})();

/* ---------- people ---------- */
const skinTones = [0xf0c29a, 0xc68a5e, 0x8d5a3b, 0x5f3b28], shirts = [0xe85d75, 0x3fa7d6, 0xf2b134, 0x6bbf59, 0xf4f1e8, 0x9b6bd1, 0x2d3142, 0xff7f50];
const mats = new Map(); const cm = c => mats.get(c) || (mats.set(c, mat(c)), mats.get(c));
const wallMats = new Map(); const patterned = (f, k) => c => wallMats.get(k + c) || (wallMats.set(k + c, f(mat(c))), wallMats.get(k + c));
const brickW = patterned(brickify, 'b'), stoneW = patterned(stonify, 's'), stuccoW = patterned(stuccofy, 'u');
function person(shirt, pants, hat) {
  const g = new T.Group(), skin = cm(pick(skinTones));
  const limb = (x, y, h, w, m) => { const p = new T.Group(); p.position.set(x, y, 0); box(w, h, w, m, 0, -h / 2, 0, p); g.add(p); return p; };
  g.legs = [limb(-.15, .9, .9, .24, cm(pants)), limb(.15, .9, .9, .24, cm(pants))];
  box(.6, .7, .34, cm(shirt), 0, 1.25, 0, g);
  g.arms = [limb(-.4, 1.55, .7, .18, skin), limb(.4, 1.55, .7, .18, skin)];
  box(.34, .36, .32, skin, 0, 1.8, 0, g);
  box(.37, .12, .36, cm(hat), 0, 2.02, 0, g);
  scene.add(g); return g;
}
function animate(o, dt, speed, aiming) {
  o.phase = (o.phase || 0) + dt * speed * 2.1;
  const s = Math.sin(o.phase) * clamp(speed / 4, 0, 1) * .9;
  o.mesh.legs[0].rotation.x = s; o.mesh.legs[1].rotation.x = -s;
  o.mesh.arms[0].rotation.x = -s; o.mesh.arms[1].rotation.x = aiming ? -1.55 : s;
}

/* ---------- vehicles ---------- */
const TYPES = {
  sedan:  { name: 'Marlin sedan', w: 2.1, l: 4.5, h: .75, cab: [1.9, .65, 2.3, -.2], max: 33, acc: 14, grip: 7, hp: 100 },
  hatch:  { name: 'Pip hatchback', w: 1.95, l: 3.7, h: .75, cab: [1.8, .7, 2.1, -.5], max: 29, acc: 13, grip: 8, hp: 80 },
  sport:  { name: 'Vesper GT', w: 2.2, l: 4.4, h: .55, cab: [1.8, .5, 1.7, -.4], max: 47, acc: 23, grip: 8.5, hp: 90 },
  truck:  { name: 'Ox pickup', w: 2.4, l: 5.2, h: .9, cab: [2.2, .85, 1.8, .6], max: 28, acc: 11, grip: 6, hp: 170 },
  police: { name: 'Police cruiser', w: 2.15, l: 4.6, h: .75, cab: [1.95, .65, 2.3, -.2], max: 40, acc: 19, grip: 8, hp: 130 },
};
const PAINT = [0xd6453d, 0x2e7dd1, 0xf2c14e, 0x2fa37b, 0xeeeae0, 0x23262e, 0x8e5bd0, 0xf2792e];
const glassM = mat(0x1a2a3a, { roughness: .15, metalness: .5 }), tyreM = mat(0x14151a), headM = mat(0xfff3c4, { emissive: 0xffe9a0, emissiveIntensity: .5 }), tailM = mat(0x8a1010, { emissive: 0xff2020, emissiveIntensity: .7 }), redM = mat(0xff3030, { emissive: 0xff1010, emissiveIntensity: 1 }), blueM = mat(0x3060ff, { emissive: 0x1040ff, emissiveIntensity: 1 });
const wheelG = new T.CylinderGeometry(.42, .42, .32, 12).rotateZ(Math.PI / 2);
const cars = [];
function makeCar(type, x, z, yaw, color) {
  const d = TYPES[type], g = new T.Group(), body = new T.MeshStandardMaterial({ color: type === 'police' ? 0x1c2030 : color ?? pick(PAINT), roughness: .35, metalness: .35 });
  box(d.w, d.h, d.l, body, 0, .45 + d.h / 2, 0, g);
  const [cw, ch, cl, cz] = d.cab;
  box(cw, ch, cl, glassM, 0, .45 + d.h + ch / 2, cz, g);
  box(cw + .02, .09, cl * .82, type === 'police' ? cm(0xf2f2f2) : body, 0, .45 + d.h + ch, cz, g);
  for (const sx of [-1, 1]) {
    box(.4, .18, .08, headM, sx * d.w * .32, .45 + d.h * .65, d.l / 2, g);
    box(.4, .18, .08, tailM, sx * d.w * .32, .45 + d.h * .65, -d.l / 2, g);
    for (const sz of [-1, 1]) { const w = new T.Mesh(wheelG, tyreM); w.position.set(sx * d.w / 2, .42, sz * d.l * .32); w.castShadow = true; g.add(w); }
  }
  const car = { type, def: d, mesh: g, body, x, z, yaw, vx: 0, vz: 0, hp: d.hp, driver: null, ai: null, dead: 0, steer: 0, smoke: 0 };
  if (type === 'police') { car.lights = [box(.55, .16, .3, redM, -.35, .45 + d.h + ch + .14, cz, g), box(.55, .16, .3, blueM, .35, .45 + d.h + ch + .14, cz, g)]; box(d.w + .02, .3, 1.6, cm(0xf2f2f2), 0, .85, 0, g); }
  g.position.set(x, 0, z); g.rotation.y = yaw; scene.add(g); cars.push(car); return car;
}
function removeCar(c) { scene.remove(c.mesh); c.body.dispose(); const i = cars.indexOf(c); if (i >= 0) cars.splice(i, 1); c.gone = true; }

/* throttle -1..1, steer -1..1 (positive = turn left) */
function driveCar(c, dt, throttle, steer, handbrake) {
  const d = c.def, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
  let f = c.vx * fx + c.vz * fz, s = c.vx * fz - c.vz * fx;
  if (c.dead) throttle = steer = 0;
  if (throttle > 0) f += d.acc * throttle * dt * (f < 0 ? 2.2 : 1 - clamp(f / d.max, 0, 1) * .7);
  else if (throttle < 0) f += throttle * d.acc * dt * (f > 0 ? 2.2 : .7);
  f -= f * (handbrake ? 1.1 : .22) * dt; if (!throttle) f -= Math.sign(f) * Math.min(Math.abs(f), 2 * dt);
  f = clamp(f, -11, d.max);
  c.steer = lerp(c.steer, steer, 1 - Math.exp(-dt * 9));
  const turn = c.steer * clamp(f / 7, -1, 1) * (handbrake ? 2.9 : 2.1) * (1 - clamp(Math.abs(f) / 90, 0, .45));
  s *= Math.exp(-(handbrake ? 1.3 : d.grip) * dt);
  c.vx = fx * f + fz * s; c.vz = fz * f - fx * s; c.yaw += turn * dt;
  c.x += c.vx * dt; c.z += c.vz * dt;
  /* walls: two circles, front and rear */
  const nx = Math.sin(c.yaw), nz = Math.cos(c.yaw), off = d.l / 2 - d.w / 2;
  for (const k of [off, -off]) {
    const p = { x: c.x + nx * k, z: c.z + nz * k }, px = p.x, pz = p.z, hit = collide(p, d.w / 2);
    if (!hit) continue;
    c.x += p.x - px; c.z += p.z - pz;
    const into = c.vx * hit.x + c.vz * hit.z;
    if (into < 0) { c.vx -= hit.x * into * 1.35; c.vz -= hit.z * into * 1.35; if (-into > 6) { hurtCar(c, (-into - 6) * 2.2); crash(c, -into); impact(c, -into, p.x - hit.x * d.w / 2, p.z - hit.z * d.w / 2); } else if (Math.hypot(c.vx, c.vz) > 7 && Math.random() < dt * 40) sparks(p.x - hit.x * d.w / 2, .65, p.z - hit.z * d.w / 2, 5, -c.vx * .35, -c.vz * .35, 3); c.yaw += (k > 0 ? 1 : -1) * (nz * hit.x - nx * hit.z) * Math.min(-into, 12) * .006; }
  }
  const zMin = inAirport(c.x, c.z, 3) ? -680 : -EDGE + 1.5, zMax = inSouth(c.x, c.z, 3) ? EDGE + 460 : EDGE + 44;   /* north shore and the far edge of the beach sand */
  if (Math.abs(c.x) > XW + 245) { c.x = clamp(c.x, -XW - 245, XW + 245); c.vx *= -.3; }
  if (c.z < zMin || c.z > zMax) { c.z = clamp(c.z, zMin, zMax); c.vz *= -.3; }
  c.mesh.position.set(c.x, 0, c.z); c.mesh.rotation.set(0, c.yaw, clamp(s * .006, -.07, .07));
}
const speedOf = c => c.vx * Math.sin(c.yaw) + c.vz * Math.cos(c.yaw);

/* ---------- particles and tracers ---------- */
const parts = [];
const partM = { smoke: new T.MeshBasicMaterial({ color: 0x555a63, transparent: true, opacity: .55, depthWrite: false }), fire: new T.MeshBasicMaterial({ color: 0xffa02e }), spark: new T.MeshBasicMaterial({ color: 0xffe28a }), blood: new T.MeshBasicMaterial({ color: 0x9c1f2e }), cash: new T.MeshBasicMaterial({ color: 0x8ff0a4 }) };
function puff(kind, x, y, z, n, spread, size, life, up = 1) {
  for (let i = 0; i < n && parts.length < 260; i++) {
    const m = new T.Mesh(BOX, partM[kind]); m.position.set(x, y, z); m.scale.setScalar(size * rand(.6, 1.3)); scene.add(m);
    parts.push({ m, vx: rand(-spread, spread), vy: rand(0, spread) * up + up, vz: rand(-spread, spread), t: life * rand(.6, 1.2), g: kind === 'smoke' ? -1 : kind === 'fire' ? 2 : 14, grow: kind === 'smoke' ? 1.4 : 0 });
  }
}
const tracers = [];
function tracer(a, b) {
  const l = new T.Line(new T.BufferGeometry().setFromPoints([a, b]), new T.LineBasicMaterial({ color: 0xffe6a0 })); scene.add(l); tracers.push({ l, t: .05 });
}
function updateFx(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.t -= dt; p.vy -= p.g * dt; p.m.position.x += p.vx * dt; p.m.position.y = Math.max(.05, p.m.position.y + p.vy * dt); p.m.position.z += p.vz * dt; p.m.scale.multiplyScalar(1 + p.grow * dt);
    if (p.t <= 0) { scene.remove(p.m); parts.splice(i, 1); }
  }
  for (let i = tracers.length - 1; i >= 0; i--) { const t = tracers[i]; if ((t.t -= dt) <= 0) { scene.remove(t.l); t.l.geometry.dispose(); t.l.material.dispose(); tracers.splice(i, 1); } }
}

/* ---------- state ---------- */
const WEAPONS = [
  { name: 'Fists', dmg: 18, rate: .45, range: 2.2 },
  { name: 'Pistol', dmg: 34, rate: .3, range: 90, spread: .008, pellets: 1 },
  { name: 'SMG', dmg: 17, rate: .085, range: 70, spread: .03, pellets: 1, auto: true },
  { name: 'Shotgun', dmg: 17, rate: .8, range: 36, spread: .07, pellets: 7 },
];
const SAVE_KEY = 'saltline-city-v1';
/* settings the player chose: stored apart from progress (key saltline-city-v1-settings), so a new game,
   a damaged save or an imported one leaves them alone. Older saves hold them inside; they move out on the next save */
const SETTING_KEYS = ['gfx', 'gfxV', 'noir', 'blur', 'fps', 'radioFx', 'time', 'quality', 'music', 'hunger', 'vibrate', 'vol', 'keys', 'lookSens', 'invertY', 'subs', 'shake', 'vfxFps', 'vfxQ'];
const settingsOf = obj => splitSave(obj, SETTING_KEYS).settings, progressOf = obj => splitSave(obj, SETTING_KEYS).progress;
const fresh = () => ({ money: 40, mission: 0, ammo: [0, 36, 0, 0], owned: [true, true, false, false] });
const STORE = safeStorage(() => window.localStorage);
/* three save slots; slot 1 keeps the original key, so older saves are slot 1. Settings are shared by all slots */
const SLOT_KEY = 'saltline-slot', SLOTS = 3;
const slotKey = n => n === 1 ? SAVE_KEY : SAVE_KEY + '-slot' + n;
const SLOT = (() => { const n = +STORE.getItem(SLOT_KEY); return n >= 1 && n <= SLOTS ? n : 1; })();
const saves = makeSaveStore(STORE, slotKey(SLOT), undefined, SAVE_KEY + '-settings');
let save = fresh();
const loaded = saves.load(); Object.assign(save, loaded.data || {}, saves.loadSettings() || {});
/* told to the player once the game starts */
let saveNote = saves.memory ? 'This browser window blocks storage, so progress will be lost when you close it.'
  : loaded.from === 'backup' ? 'Your save was damaged, so your last backup was loaded.' : loaded.from === 'damaged' ? 'Your save was damaged and no backup was found, so a new game started.' : '';
/* every write is checked; a failure is shown once, and a backup copy is refreshed every two minutes */
let saveFailed = false, lastBackup = 0;
const persist = () => {
  const { progress, settings } = splitSave(save, SETTING_KEYS);
  const ok = saves.write(progress) && saves.writeSettings(settings);
  if (!ok) { if (!saveFailed) { saveFailed = true; banner('', 'Progress could not be saved: browser storage is full or blocked', '#ff6a4a', 4); } return false; }
  if (saveFailed) { saveFailed = false; banner('', 'Saving works again', '#8ff0a4', 2); }
  if (Date.now() - lastBackup > 120000) { lastBackup = Date.now(); saves.backup(progress); }
  return true;
};
/* a new game reloads the page, so every module starts again from its own defaults and nothing from the old world is left behind */
const BACKUP_KEY = slotKey(SLOT) + '-before-new';
function newGame() {
  try { STORE.setItem(BACKUP_KEY, JSON.stringify(progressOf(save))); } catch (e) {}
  save = Object.assign(fresh(), settingsOf(save)); persist(); location.reload();
}
/* a game with any progress asks first; the old one is kept and can be brought back from the title screen */
async function askNewGame() {
  const started = save.mission > 0 || save.money !== 40;
  if (started && !await confirmBox('Start a new game?', `Your current game (job ${Math.min(save.mission + 1, MISSIONS.length)} of ${MISSIONS.length}, $${save.money.toLocaleString()}) will be replaced. You can bring it back with <b>Restore last game</b> on this screen.`, 'Start new game', 'Keep my game', 'danger')) return;
  newGame();
}
async function restoreLastGame() {
  let old; try { old = JSON.parse(STORE.getItem(BACKUP_KEY)); } catch (e) {}
  if (!old) return;
  if (!await confirmBox('Restore your last game?', `This brings back the game you had before you started a new one (job ${Math.min((old.mission | 0) + 1, MISSIONS.length)}, $${(old.money | 0).toLocaleString()}). The game you have now is kept in its place, so you can swap back.`, 'Restore', 'Cancel')) return;
  try { STORE.setItem(BACKUP_KEY, JSON.stringify(progressOf(save))); } catch (e) {}
  save = Object.assign(progressOf(old), settingsOf(save)); persist(); location.reload();
}

const MAX_HP = 400;
const P = { x: PLACES.garage.x + 3, z: PLACES.garage.z, y: 0, vy: 0, yaw: Math.PI, hp: MAX_HP, maxHp: MAX_HP, armor: 0, car: null, weapon: 0, cool: 0, aim: 0, mesh: person(0xff5d8f, 0x222a3a, 0x14151a) };
let state = 'title', wanted = 0, heat = 0, unseen = 0, copTimer = 0, clock = 9 * 60, hurtFx = 0, shake = 0, downT = 0, bustT = 0;
const peds = [], keys = {}, pickups = [];
let camYaw = Math.PI, camPitch = .22, lookIdle = 9, firing = false, fired = false;

/* ---------- messages ---------- */
let bigT = 0, sayQ = [], sayT = 0, objSig = '';
function banner(text, sub = '', color = '#ffb347', secs = 3) { const b = $('big'); b.innerHTML = text + (sub ? `<small>${sub}</small>` : ''); b.style.color = color; b.style.opacity = 1; bigT = secs; }
function say(who, text) { sayQ.push([who, text]); }
function cash(n) { save.money = Math.max(0, save.money + n); persist(); }

/* ---------- damage and law ---------- */
function addHeat(a) {
  heat = clamp(heat + a, 0, 5.99); const w = Math.floor(heat);
  if (w > wanted) { wanted = w; Audio_.tone(520, .2, .2); Audio_.tone(780, .3, .15); }
  if (wanted) unseen = 0;
}
function setWanted(n) { wanted = n; heat = n ? n + .05 : 0; unseen = 0; }
function crash(c, v) { const d = dist(c, P); if (d < 60) Audio_.noise(.25, clamp(v / 40, 0, .5) * (1 - d / 60), 900); if (c === P.car) { shake = Math.min(1, v / 22); if (v > 16) hurt((v - 16) * .7); } }
function hurtCar(c, n, byPlayer) {
  if (c.dead || c.invincible) return; c.hp -= n;
  if (c.hp > 0) return;
  c.hp = 0; c.dead = 14; c.burn = 2.2;
  if (byPlayer) c.byPlayer = true;
}
function explode(c) {
  puff('fire', c.x, (c.y || 0) + 1, c.z, 36, 9, .7, .7); puff('smoke', c.x, (c.y || 0) + 1.5, c.z, 16, 4, 1.2, 1.8); Audio_.noise(1.1, clamp(1 - dist(c, P) / 90, 0, 1), 500);
  c.body.color.setHex(0x1a1a1c); c.vx = c.vz = 0; shake = clamp(1.4 - dist(c, P) / 30, 0, 1);
  if (P.car === c) { exitCar(true); hurt(75); } else if (dist(c, P) < 8) hurt(45);
  for (const p of peds) if (!p.dead && dist(c, p) < 7) killPed(p, c.byPlayer);
  for (const o of cars) if (o !== c && dist(c, o) < 7) hurtCar(o, 55, c.byPlayer);
  c.ai = null; if (c.driver === 'ai') c.driver = null;
  if (c.byPlayer) addHeat(.7);
}
function hurt(n) {
  if (state !== 'play') return;
  if (P.armor > 0) { const a = Math.min(P.armor, n * .7); P.armor -= a; n -= a; }
  P.hp -= n; hurtFx = Math.min(1, hurtFx + n / 30);
  if (P.hp <= 0) down('wasted');
}
function down(kind) {
  if (state !== 'play') return;
  state = 'down'; downT = 3.5; P.hp = Math.max(P.hp, 0); firing = false;
  banner(kind === 'wasted' ? 'Flatlined' : 'Busted', kind === 'wasted' ? 'The clinic keeps a tab' : 'Bail is not cheap', kind === 'wasted' ? '#ff5a5a' : '#6aa8ff', 3.5);
  P.downKind = kind; failMission(kind === 'wasted' ? 'You went down' : 'You were arrested', true);
}
function respawn() {
  const at = P.downKind === 'wasted' ? PLACES.clinic : PLACES.police;
  const fee = Math.min(save.money, P.downKind === 'wasted' ? 150 : 250); cash(-fee);
  if (P.car) { P.car.driver = null; P.car = null; }
  P.x = at.x; P.z = at.z - .5; P.hp = MAX_HP; P.armor = 0; P.mesh.visible = true; P.mesh.rotation.set(0, 0, 0); setWanted(0); clearCops(); shopArmed = false; state = 'play';
}
function killPed(p, byPlayer) {
  if (p.dead) return; p.dead = 12; p.mesh.rotation.x = -Math.PI / 2; p.mesh.position.y = .25; puff('blood', p.x, 1, p.z, 6, 2, .12, .5);
  if (byPlayer) {
    addHeat(p.cop ? 1.1 : .75);
    if (!p.target) pickups.push(makePickup('cash', p.x + .6, p.z, 8 + (Math.random() * 40 | 0), 20));
  }
}
function hitPed(p, dmg, byPlayer) { p.hp -= dmg; p.flee = 8; puff('blood', p.x, 1.2, p.z, 3, 1.5, .09, .35); if (p.hp <= 0) killPed(p, byPlayer); else if (byPlayer) addHeat(p.cop ? .5 : .2); }
function panic(x, z, r) { for (const p of peds) if (!p.cop && !p.target && Math.hypot(p.x - x, p.z - z) < r) p.flee = rand(5, 9); }

/* ---------- pickups ---------- */
function makePickup(kind, x, z, val, life) {
  const color = { cash: 0x8ff0a4, health: 0xff5a5a, armor: 0x7fb8ff, ammo: 0xffb347 }[kind];
  const m = box(.6, .6, .6, mat(color, { emissive: color, emissiveIntensity: .5 }), x, .9, z, scene);
  const icon = new T.Sprite(new T.SpriteMaterial({ map: Sprites.tex('pickup', 1, ['cash', 'health', 'armor', 'ammo'].indexOf(kind)), depthWrite: false, transparent: true })); icon.scale.setScalar(1.7); icon.position.y = 1.7; m.add(icon);
  return { kind, x, z, val, life, m };
}
[['health', 2, 3], ['health', 6, 1], ['health', 5, 5], ['armor', 1, 6], ['armor', 6, 6], ['ammo', 4, 2], ['ammo', 2, 5], ['ammo', 7, 3]].forEach(([k, i, j]) => pickups.push(makePickup(k, blockC(i) + (LOTS.includes(i + ',' + j) || PARKS.includes(i + ',' + j) ? 0 : 26), blockC(j), 0, 0)));

/* ---------- pedestrians walk the sidewalk ring of a block ---------- */
const RING = (CELL - ROAD) / 2 - 2;
const ringPoint = (bi, bj, k) => ({ x: blockC(bi) + [-1, 1, 1, -1][k] * RING, z: blockC(bj) + [-1, -1, 1, 1][k] * RING });
function spawnPed(initial) {
  for (let n = 0; n < 20; n++) {
    const bi = Math.random() * N | 0, bj = Math.random() * N | 0, k = Math.random() * 4 | 0, a = ringPoint(bi, bj, k), b = ringPoint(bi, bj, (k + 1) % 4), t = Math.random();
    const x = lerp(a.x, b.x, t), z = lerp(a.z, b.z, t), d = Math.hypot(x - P.x, z - P.z);
    if (d > 92 || (!initial && d < 32)) continue;
    const p = { x, z, bi, bj, k: (k + 1) % 4, dir: 1, hp: 50, flee: 0, dead: 0, yaw: 0, speed: rand(1.2, 2), mesh: person(pick(shirts), pick([0x2b3348, 0x5a4a3a, 0x1f2024, 0x7a8aa0]), pick([0x20140c, 0x4a2c18, 0xc9a24a, 0x14151a])) };
    peds.push(p); return p;
  }
}
function removePed(p) { scene.remove(p.mesh); peds.splice(peds.indexOf(p), 1); }
function updatePeds(dt) {
  for (let i = peds.length - 1; i >= 0; i--) {
    const p = peds[i];
    if (p.dead) { if ((p.dead -= dt) <= 0 && !p.target) removePed(p); continue; }
    if (!p.target && !p.cop && !p.group && dist(p, P) > 160) { removePed(p); continue; }
    let tx, tz, speed = p.speed;
    const d = dist(p, P);
    if (p.smart) { [tx, tz, speed] = think(p, dt); } else if (p.cop || (p.target && p.armed)) {
      const see = d < 45 && rayWorld({ x: p.x, y: 1.5, z: p.z }, { x: (P.x - p.x) / d, y: 0, z: (P.z - p.z) / d }, d) >= d - .5;
      const hostile = p.cop ? wanted > 0 : d < 38 || p.hp < 90;
      if (p.cop && see && wanted) unseen = 0;
      if (p.cop && !wanted && (p.life -= dt) <= 0) { removePed(p); continue; }
      tx = P.x; tz = P.z; speed = hostile ? (see && d < 14 ? 0 : 4.6) : 0;
      p.aiming = hostile && see;
      if (p.aiming && state === 'play' && (p.cool -= dt) <= 0 && (!p.cop || wanted > 1 || P.weapon > 0)) {
        p.cool = rand(.8, 1.5); Audio_.noise(.12, clamp(.5 - d / 100, 0, .5), 2500);
        /* a real round: walls, cars and glass between you and them stop it, so cover works */
        const aimed = Math.random() < clamp(.6 - d / 90, .08, .55) * (P.car ? .35 : 1), miss = aimed ? .25 : 1.4 + d * .03;
        const from = new T.Vector3(p.x + Math.sin(p.yaw) * .5, 1.45, p.z + Math.cos(p.yaw) * .5), to = new T.Vector3(P.x + rand(-miss, miss), P.y + 1.2 + rand(-.3, .3), P.z + rand(-miss, miss));
        if (P.car) { if (aimed) { npcCarHit(p, P.car); hurt(2); } else tracer(from, to); }
        else bullet(from, to.sub(from).normalize(), 95, 32, p);
      }
      if (p.cop && !P.car && d < 1.6 && state === 'play' && wanted && P.weapon === 0) { bustT += dt; if (bustT > 1.1) down('busted'); }
    } else if (p.flee > 0) {
      p.flee -= dt; speed = 5.2; tx = p.x * 2 - P.x; tz = p.z * 2 - P.z;
    } else {
      /* round the block's corners instead of pivoting on them */
      const g = ringPoint(p.bi, p.bj, p.k), r = FXM.roundCorner(p.x, p.z, g, ringPoint(p.bi, p.bj, (p.k + 1) % 4)); tx = r.x; tz = r.z;
      if (Math.hypot(g.x - p.x, g.z - p.z) < 1.4) p.k = (p.k + 1) % 4;
      if (p.target) speed = 1.2;
    }
    const want = Math.atan2(tx - p.x, tz - p.z);
    p.yaw += angDiff(p.aiming && p.foe && p.yawLock !== undefined ? p.yawLock : want, p.yaw) * Math.min(1, dt * 8);
    /* heading and speed ease toward what they want, so walking paths curve and start and stop smoothly */
    if (p.hd === undefined) p.hd = want;
    p.hd += angDiff(want, p.hd) * Math.min(1, dt * (speed > 4 ? 9 : 6));
    p.v = p.v === undefined ? speed : p.v + (speed - p.v) * Math.min(1, dt * 5);
    p.x += Math.sin(p.hd) * p.v * dt; p.z += Math.cos(p.hd) * p.v * dt;
    collide(p, .4); if (!p.inside) { p.x = clamp(p.x, -XW - 244, XW + 244); p.z = clamp(p.z, inAirport(p.x, p.z, 2) ? -680 : -EDGE + 1, inSouth(p.x, p.z, 2) ? EDGE + 460 : EDGE + 40); }   /* the world's real edges, not the old city line */
    if (!p.dead && !p.ride) for (const c of cars) if (Math.abs(c.x - p.x) < 8 && Math.abs(c.z - p.z) < 8 && Math.hypot(c.vx, c.vz) < 3) carBlock(p, c, .35);   /* people walk round parked and slow cars, never through them */
    /* hit by a car */
    for (const c of cars) {
      const sp = Math.hypot(c.vx, c.vz); if (sp < 3 || (c.y || 0) > 1.5 || Math.abs(c.x - p.x) > 4 || Math.abs(c.z - p.z) > 4) continue;
      const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), lz = (p.x - c.x) * fx + (p.z - c.z) * fz, lx = (p.x - c.x) * fz - (p.z - c.z) * fx;
      if (Math.abs(lz) < c.def.l / 2 + .4 && Math.abs(lx) < c.def.w / 2 + .4) {
        if (sp > 8) { killPed(p, c === P.car); Audio_.noise(.15, clamp(.5 - dist(p, P) / 60, 0, .5), 300); c.vx *= .94; c.vz *= .94; }
        else { p.x += fz * Math.sign(lx || 1) * .6; p.z -= fx * Math.sign(lx || 1) * .6; p.flee = 3; }
        break;
      }
    }
    if (p.dead) continue;
    p.mesh.position.set(p.x, 0, p.z); p.mesh.rotation.y = p.yaw; animate(p, dt, speed, p.aiming);
  }
}

/* ---------- traffic follows lanes; police chase ---------- */
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const nodeOk = (i, j) => i >= 0 && j >= 0 && i <= N && j <= N;
function lanePoint(i, j, dir) { const [dx, dz] = DIRS[dir]; return { x: roadAt(i) - dz * 4, z: roadAt(j) + dx * 4 }; }
/* the way out of the next crossing, picked ahead of time so the car can plan the turn */
function planLeg(ai) {
  const opts = [0, 1, 3].map(t => (ai.dir + t) % 4).filter(d => nodeOk(ai.i + DIRS[d][0], ai.j + DIRS[d][1]));
  return opts.length ? (opts.includes(ai.dir) && Math.random() < .55 ? ai.dir : pick(opts)) : (ai.dir + 2) % 4;
}
function nextLeg(ai) {
  const dir = ai.nd !== undefined ? ai.nd : planLeg(ai);
  ai.dir = dir; ai.i += DIRS[dir][0]; ai.j += DIRS[dir][1]; ai.nd = planLeg(ai); ai.turn = null;
}
function spawnTraffic(initial) {
  for (let n = 0; n < 20; n++) {
    const dir = Math.random() * 4 | 0, i = Math.random() * (N + 1) | 0, j = Math.random() * (N + 1) | 0, [dx, dz] = DIRS[dir];
    if (!nodeOk(i - dx, j - dz)) continue;
    const a = lanePoint(i - dx, j - dz, dir), b = lanePoint(i, j, dir), t = rand(.2, .8), x = lerp(a.x, b.x, t), z = lerp(a.z, b.z, t), d = Math.hypot(x - P.x, z - P.z);
    if (d > 125 || d < (initial ? 22 : 48) || cars.some(c => Math.hypot(c.x - x, c.z - z) < 10)) continue;
    const c = makeCar(pick(['sedan', 'sedan', 'hatch', 'hatch', 'truck', 'sport']), x, z, Math.atan2(dx, dz)); c.driver = 'ai'; c.ai = { i, j, dir, stuck: 0 }; return c;
  }
}
/* traffic follows its lane and rounds each crossing on a curve (FXM in fx-math.js), slowing for the turn
   and easing off behind the car ahead instead of stopping dead */
const TURN_R = 7;
function trafficDrive(c, dt) {
  const ai = c.ai;
  if (ai.nd === undefined) ai.nd = planLeg(ai);
  const [dx, dz] = DIRS[ai.dir], [ex, ez] = DIRS[ai.nd], A = lanePoint(ai.i, ai.j, ai.dir), f = speedOf(c);
  const along = (c.x - A.x) * dx + (c.z - A.z) * dz;           // negative before the crossing
  const uturn = ai.nd === (ai.dir + 2) % 4, straight = ai.nd === ai.dir;
  const corner = straight || uturn ? null : FXM.laneCorner(A, dx, dz, lanePoint(ai.i, ai.j, ai.nd), ex, ez);
  let aim, want = 11;
  if (corner) {
    const p0 = { x: corner.x - dx * TURN_R, z: corner.z - dz * TURN_R }, p2 = { x: corner.x + ex * TURN_R, z: corner.z + ez * TURN_R };
    const toP0 = (p0.x - c.x) * dx + (p0.z - c.z) * dz, slow = FXM.turnSpeed(Math.PI / 2);
    if (!ai.turn && toP0 < 1) ai.turn = { u: 0 };
    if (ai.turn) {
      ai.turn.u = FXM.nearestT(p0, corner, p2, c.x, c.z, ai.turn.u);
      aim = FXM.bez(p0, corner, p2, Math.min(1, ai.turn.u + .35));
      want = slow;
      if (ai.turn.u > .9) nextLeg(ai);
    } else {
      const ahead = Math.min(-toP0 + 7 + Math.max(0, f) * .4, 0);      // never aim past the start of the turn
      aim = { x: p0.x + dx * ahead, z: p0.z + dz * ahead };
      want = Math.min(11, slow + Math.max(0, toP0) * .45);
    }
  } else {
    if (along > (uturn ? -8 : -1)) { nextLeg(ai); return; }
    const la = Math.min(along + 9 + Math.max(0, f) * .3, 0);
    aim = { x: A.x + dx * la, z: A.z + dz * la };
    if (uturn) want = Math.min(11, 5 + Math.max(0, -along) * .4);
  }
  const err = angDiff(Math.atan2(aim.x - c.x, aim.z - c.z), c.yaw);
  if (Math.abs(err) > .6) want = Math.min(want, 6);
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
  let gap = 99;
  for (const o of cars) { if (o === c) continue; const ox = o.x - c.x, oz = o.z - c.z; if (Math.abs(ox) > 16 || Math.abs(oz) > 16) continue; const lz = ox * fx + oz * fz; if (lz > 0 && lz < 16 && Math.abs(ox * fz - oz * fx) < 2.2) gap = Math.min(gap, lz); }
  if (!P.car) { const ox = P.x - c.x, oz = P.z - c.z, lz = ox * fx + oz * fz; if (lz > 0 && lz < 10 && Math.abs(ox * fz - oz * fx) < 2.2) gap = Math.min(gap, lz); }
  want = FXM.followSpeed(gap, want);
  ai.stuck = Math.abs(f) < 1 ? ai.stuck + dt : 0;
  if (ai.stuck > 6) want = 5;
  driveCar(c, dt, clamp((want - f) * .35, f > .3 ? -1 : 0, .8), clamp(err * 2.2, -1, 1), false);
}
function copDrive(c, dt) {
  const ai = c.ai, d = dist(c, P);
  const see = d < 90 && rayWorld({ x: c.x, y: 1, z: c.z }, { x: (P.x - c.x) / d, y: 0, z: (P.z - c.z) / d }, d) >= d - 1;
  if (see) unseen = 0;
  let t = P;
  if (!see) {   /* head intersection by intersection toward the player */
    if (ai.i === undefined) { ai.i = clamp(Math.round((c.x + HALF) / CELL), 0, N); ai.j = clamp(Math.round((c.z + HALF) / CELL), 0, N); }
    t = { x: roadAt(ai.i), z: roadAt(ai.j) };
    if (Math.hypot(t.x - c.x, t.z - c.z) < 10) {
      const di = Math.sign(Math.round((P.x + HALF) / CELL) - ai.i), dj = Math.sign(Math.round((P.z + HALF) / CELL) - ai.j);
      if (di && (!dj || Math.random() < .5)) ai.i += di; else ai.j += dj;
    }
  } else ai.i = undefined;
  if (ai.back > 0) { ai.back -= dt; driveCar(c, dt, -1, -ai.turn, false); return; }
  const err = angDiff(Math.atan2(t.x - c.x, t.z - c.z), c.yaw);
  const want = !P.car && d < 10 ? 0 : Math.abs(err) > .8 ? 9 : 20 + wanted * 4;
  driveCar(c, dt, clamp((want - speedOf(c)) * .3, -1, 1), clamp(err * 2.5, -1, 1), false);
  ai.stuck = Math.abs(speedOf(c)) < 2 && want > 0 ? ai.stuck + dt : 0;
  if (ai.stuck > 1.4) { ai.back = 1.1; ai.turn = err > 0 ? 1 : -1; ai.stuck = 0; }
  if (d < 14 && P.y < 2 && Math.abs(speedOf(c)) < 3 && (!P.car || Math.abs(speedOf(P.car)) < 2)) {
    c.ai = null; c.driver = null; c.vx = c.vz = 0;
    for (const s of [-1.8, 1.8]) spawnCop(c.x + Math.cos(c.yaw) * s, c.z - Math.sin(c.yaw) * s);
  }
  if (P.car && P.y < 2 && d < 4.5 && Math.abs(speedOf(P.car)) < 2 && state === 'play') { bustT += dt; if (bustT > 2) down('busted'); }
}
function spawnCop(x, z) { const p = { x, z, cop: true, hp: 80, flee: 0, dead: 0, yaw: 0, cool: 1.5, life: 8, mesh: person(0x2a4fa0, 0x151b30, 0x151b30) }; collide(p, .4); peds.push(p); }
function clearCops() { for (let i = cars.length - 1; i >= 0; i--) if (cars[i].type === 'police' && cars[i] !== P.car) removeCar(cars[i]); for (let i = peds.length - 1; i >= 0; i--) if (peds[i].cop) removePed(peds[i]); }
function updateLaw(dt) {
  if (!wanted) { heat = Math.max(0, heat - dt * .03); return; }
  unseen += dt;
  if (unseen > 9 + wanted * 4) { setWanted(0); banner('Heat lost', '', '#3fe0c5', 2); return; }
  const chasing = cars.filter(c => c.type === 'police' && c.ai && !c.dead).length;
  if ((copTimer -= dt) <= 0 && chasing < Math.min(wanted, 4) && unseen < 6) {
    copTimer = 4.5 - wanted * .5;
    for (let n = 0; n < 30; n++) {
      const i = Math.random() * (N + 1) | 0, j = Math.random() * (N + 1) | 0, x = roadAt(i), z = roadAt(j), d = Math.hypot(x - P.x, z - P.z);
      if (d < 70 || d > 160) continue;
      const c = makeCar('police', x, z, Math.atan2(P.x - x, P.z - z)); c.driver = 'ai'; c.ai = { stuck: 0 }; break;
    }
  }
}
function updateCars(dt) {
  for (let i = cars.length - 1; i >= 0; i--) {
    const c = cars[i];
    if (c.dead) {
      if (c.burn > 0) { c.burn -= dt; puff('fire', c.x + rand(-.5, .5), (c.y || 0) + 1.4, c.z + rand(-.5, .5), 1, .6, .4, .4); if (c.burn <= 0) explode(c); }
      else if ((c.dead -= dt) <= 0) { if (!c.mission) removeCar(c); else c.dead = 1; continue; }
    } else if (c.hp < c.def.hp * .4 && (c.smoke -= dt) <= 0) { c.smoke = .12; puff('smoke', c.x + Math.sin(c.yaw) * 1.8, (c.y || 0) + 1.3, c.z + Math.cos(c.yaw) * 1.8, 1, .5, .4, 1.1); }
    if (c.type === 'police') { const on = wanted > 0 && !c.dead, f = performance.now() % 320 < 160; c.lights[0].visible = !on || f; c.lights[1].visible = !on || !f; if (!wanted && c.ai) { c.ai = null; c.driver = null; c.idle = 0; } }
    if (c !== P.car) {
      if (c.ai && !c.dead) { c.type === 'police' ? copDrive(c, dt) : c.flee ? driveCar(c, dt, .9, Math.sin(performance.now() / 700 + i) * .5, false) : trafficDrive(c, dt); }
      else if (Math.abs(c.vx) + Math.abs(c.vz) > .05) driveCar(c, dt, 0, 0, true);
      if (!c.mission && !c.keep && dist(c, P) > (c.roadblock && !wanted ? 60 : 190)) removeCar(c);
    }
  }
  /* car against car */
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
    const a = cars[i], b = cars[j]; if (Math.abs(a.x - b.x) > 6 || Math.abs(a.z - b.z) > 6 || Math.abs((a.y || 0) - (b.y || 0)) > 2) continue;
    const pts = c => { const o = c.def.l / 2 - c.def.w / 2; return [o, -o].map(k => [c.x + Math.sin(c.yaw) * k, c.z + Math.cos(c.yaw) * k]); };
    let done = false;
    for (const [ax, az] of pts(a)) for (const [bx, bz] of pts(b)) {
      if (done) break;
      const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz), min = (a.def.w + b.def.w) / 2;
      if (d >= min || d < .001) continue;
      done = true;
      const nx = dx / d, nz = dz / d, o = (min - d) / 2; a.x -= nx * o; a.z -= nz * o; b.x += nx * o; b.z += nz * o;
      const rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
      if (rel > 0) {
        a.vx -= nx * rel * .6; a.vz -= nz * rel * .6; b.vx += nx * rel * .6; b.vz += nz * rel * .6;
        if (rel > 7) { const mine = a === P.car || b === P.car; hurtCar(a, rel - 5, mine); hurtCar(b, rel - 5, mine); crash(a === P.car ? a : b, rel); impact(a, rel, (ax + bx) / 2, (az + bz) / 2); impact(b, rel, (ax + bx) / 2, (az + bz) / 2); if (mine) { const o2 = a === P.car ? b : a; addHeat(o2.type === 'police' ? .6 : .08); } }
      }
    }
  }
}

/* ---------- player actions ---------- */
function nearCar() { let best = null, bd = 4.2; for (const c of cars) { const d = dist(c, P); if (!c.dead && d < bd && Math.abs((c.y || 0) - P.y) < 2) { bd = d; best = c; } } return best; }
function enterCar(c) {
  if (c.driver === 'ai') {
    const p = spawnPed(true); if (p) { p.x = c.x + Math.cos(c.yaw) * 2.2; p.z = c.z - Math.sin(c.yaw) * 2.2; p.flee = 9; }
    addHeat(c.type === 'police' ? 2 : .55);
  } else if (c.type === 'police') addHeat(1.5);
  P.car = c; c.driver = 'player'; c.ai = null; c.flee = false; c.keep = true; P.mesh.visible = false; Audio_.tone(160, .1, .25, 'sine'); banner(c.def.name, '', '#f1ece2', 1.4);
}
function exitCar(force) {
  const c = P.car; if (!c || (!force && Math.abs(speedOf(c)) > 12)) return;
  for (const [s, f] of [[1, 0], [-1, 0], [0, -1.8], [0, 1.8]]) {
    const x = c.x + Math.cos(c.yaw) * s * (c.def.w / 2 + 1) + Math.sin(c.yaw) * f * 2.5, z = c.z - Math.sin(c.yaw) * s * (c.def.w / 2 + 1) + Math.cos(c.yaw) * f * 2.5;
    const p = { x, z }; const blocked = collide(p, .4); P.x = p.x; P.z = p.z; if (!blocked) break;
  }
  c.driver = null; P.car = null; P.mesh.visible = true; P.yaw = c.yaw;
}
function attack() {
  const w = WEAPONS[P.weapon]; if (P.cool > 0 || (P.car && !WEAPONS[P.weapon].drive)) return;
  P.cool = w.rate;
  if (P.weapon && save.ammo[P.weapon] <= 0) { Audio_.tone(900, .04, .1); P.cool = .4; banner('', 'Out of ammo: visit Gill & Son', '#ffb347', 1.2); return; }
  P.aim = .7;
  const eye = new T.Vector3(), dir = new T.Vector3(); camera.getWorldPosition(eye); camera.getWorldDirection(dir);
  if (!P.weapon) {
    Audio_.noise(.08, .25, 600);
    let hitP = false;
    for (const p of peds) if (!p.dead && dist(p, P) < w.range && Math.abs(angDiff(Math.atan2(p.x - P.x, p.z - P.z), camYaw)) < 1.2) { hitPed(p, w.dmg, true); panic(P.x, P.z, 12); hitP = true; break; }
    if (!hitP && typeof crowd !== 'undefined' && typeof wake === 'function') {
      const cq = crowd.find(q => Math.hypot(q.x - P.x, q.z - P.z) < w.range + .8 && Math.abs(angDiff(Math.atan2(q.x - P.x, q.z - P.z), camYaw)) < 1.25);
      if (cq) { const p = wake(cq); if (p) { hitPed(p, Math.max(w.dmg, 24), true); panic(P.x, P.z, 12); } }
    }
    P.yaw = camYaw; return;
  }
  save.ammo[P.weapon]--; Audio_.noise(P.weapon === 3 ? .35 : .14, .55, P.weapon === 3 ? 1200 : 3200);
  panic(P.x, P.z, 35); if (peds.some(p => p.cop && !p.dead && dist(p, P) < 45)) addHeat(.25); else addHeat(.015);
  if (!P.car) P.yaw = camYaw;
  const start = new T.Vector3(P.x, P.y + 1.45, P.z);
  /* aim from the camera through the crosshair, starting level with the player */
  const skip = Math.max(0, start.clone().sub(eye).dot(dir));
  eye.addScaledVector(dir, skip);
  for (let n = 0; n < w.pellets; n++) {
    const d = dir.clone(); d.x += rand(-w.spread, w.spread); d.y += rand(-w.spread, w.spread); d.z += rand(-w.spread, w.spread); d.normalize();
    let t = rayWorld(eye, d, w.range), hit = null;
    if (d.y < 0) t = Math.min(t, eye.y / -d.y);
    const test = (o, x, y, z, r) => { const v = new T.Vector3(x, y, z).sub(eye), along = v.dot(d); if (along > 0 && along < t && v.lengthSq() - along * along < r * r) { t = along; hit = o; } };
    for (const p of peds) if (!p.dead) { test(p, p.x, 1.1, p.z, .7); test(p, p.x, 1.75, p.z, .4); }
    for (const c of cars) if (c !== P.car && !c.dead) test(c, c.x, (c.y || 0) + 1, c.z, c.def.bike ? .9 : 1.5);
    const end = eye.clone().addScaledVector(d, t); tracer(start, end);
    if (!hit) puff('spark', end.x, end.y, end.z, 2, 2, .08, .2);
    else if (hit.def) { hurtCar(hit, w.dmg * .6, true); shot(hit, end); if (hit.driver === 'ai') { if (hit.type !== 'police') hit.flee = true; addHeat(hit.type === 'police' ? .4 : .1); } }
    else hitPed(hit, w.dmg * (end.y > 1.65 ? 2.2 : 1), true);
  }
}
/* how high the player is above the floor they stand on (house and shop floors, stairs, sand), so upstairs does not count as being in the air */
const airH = () => P.y - (P.gy || 0);
function updatePlayer(dt) {
  P.cool -= dt; P.aim -= dt; bustT = Math.max(0, bustT - dt * .5);
  const ix = clamp((keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x, -1, 1);
  const iy = clamp((keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y, -1, 1);
  if (firing && (!fired || autoNow())) { attack(); fired = true; }
  if (P.car) {
    const c = P.car; driveCar(c, dt, iy, -ix, !!keys.Space);
    P.x = c.x; P.z = c.z; P.yaw = c.yaw; P.y = c.def.air ? c.y || 0 : 0;
    return;
  }
  const speed = footMove(ix, iy, !!(keys.ShiftLeft || keys.ShiftRight), dt);
  if (keys.Space && P.y === 0) P.vy = 6.2;
  P.vy -= 19 * dt; P.y = Math.max(0, P.y + P.vy * dt); if (P.y === 0) P.vy = 0;
  collide(P, .45);
  for (const c of cars) if (carBlock(P, c, .4)) { const v = Math.hypot(c.vx, c.vz); if (v > 9 && c.ai) { hurt(v * 1.2); c.vx *= .3; c.vz *= .3; } }
  if (!INNER.on) P.x = clamp(P.x, -XW - 245, XW + 245); if (!INNER.on) P.z = clamp(P.z, inAirport(P.x, P.z, 3) ? -680 : -EDGE - 108, inSouth(P.x, P.z, 3) ? EDGE + 460 : EDGE + 165);
  if (!INNER.on && P.z < -EDGE) {
    const onPier = Math.abs(P.x - roadAt(4)) <= 18;
    const onHarbourSt = P.z >= -EDGE - 48 && Math.abs(P.x - (-36)) <= 28;
    const onStadiumSt = P.z >= -EDGE - 48 && Math.abs(P.x - (-(EDGE + 100))) <= 28;
    /* off the seawall you are in Calder Bay, and you swim (the swimming module takes over) */
    void onPier; void onHarbourSt; void onStadiumSt;
  }
  P.mesh.position.set(P.x, P.y, P.z); P.mesh.rotation.y = P.yaw; animate(P, dt, speed, P.aim > 0);
}

/* ---------- story missions ---------- */
let M = null;                 // running mission
const beam = new T.Mesh(new T.CylinderGeometry(3, 3, 40, 20, 1, true), new T.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: .25, side: T.DoubleSide, depthWrite: false }));
beam.visible = false; scene.add(beam);
const road = (i, j) => ({ x: roadAt(i), z: roadAt(j) });
const mid = (i, j) => ({ x: roadAt(i), z: blockC(j) });
const missionCar = (type, at, color, yaw = 0) => { const c = makeCar(type, at.x, at.z, yaw, color); c.mission = c.keep = true; M.props.push(c); return c; };
function goTo(at, text, opt = {}) { return { text, at, r: opt.r || 5, done: () => dist(P, at) < (opt.r || 5) && (!opt.car || P.car === opt.car()) && (!opt.foot || !P.car), ...opt }; }
function getIn(car, text) { return { text, at: car, done: () => P.car === car }; }

const MISSIONS = [
  { title: 'Off the Night Ferry', who: 'Juno', pay: 300, build() {
    const c = missionCar('sedan', { x: PLACES.garage.x - 6, z: PLACES.garage.z - 6 }, 0x2fa37b);
    say('Juno', "Rook? Your brother said you could drive. Crane says you owe him eight grand, so let's find out if he was lying.");
    say('Juno', 'Take the green Marlin. A parts bag is waiting by the pier.');
    return [getIn(c, 'Get in the green sedan (E)'), goTo({ x: roadAt(4), z: roadAt(0) + 3 }, 'Drive to the pier on the north shore', { car: () => c }), goTo({ x: PLACES.garage.x, z: PLACES.garage.z + 4 }, 'Bring the bag back to the garage', { car: () => c, r: 6 })];
  } },
  { title: 'Borrowed Speed', who: 'Juno', pay: 700, build() {
    const c = missionCar('sport', mid(7, 1), 0xf2c14e);
    say('Juno', 'A banker left a yellow Vesper GT on the east side. Crane wants it. Bring it here in one piece.');
    return [getIn(c, 'Steal the yellow Vesper GT'), { ...goTo(PLACES.garage, 'Deliver it to the garage without wrecking it', { car: () => c, r: 6 }), enter: () => say('Juno', 'Easy on the paint.'), fail: () => c.hp < c.def.hp * .5 && 'The Vesper is too beaten up' }];
  } },
  { title: 'Lights on the Causeway', who: 'Juno', pay: 900, build() {
    const c = missionCar('sport', { x: PLACES.garage.x, z: PLACES.garage.z - 4 }, 0xd6453d);
    say('Juno', "Night race. Beat the clock and the pot's yours. The cops don't love it, but they're slow tonight.");
    const pts = [road(4, 6), road(7, 6), road(7, 3), road(5, 3), road(5, 0), road(1, 0), road(1, 4), road(3, 4), road(3, 5)];
    return [getIn(c, 'Get in the red race car'), ...pts.map((p, n) => ({ ...goTo(p, `Checkpoint ${n + 1} of ${pts.length}`, { car: () => c, r: 9 }), enter: n ? null : () => { M.timer = 75; } }))];
  } },
  { title: 'Collections', who: 'Crane', pay: 1200, build() {
    say('Crane', 'Three men at Flamingo Park think they can keep my money. Correct them. Buy something loud first if you like.');
    lend({ ammo: { 1: 36 } });
    const cx = blockC(2), cz = blockC(3);
    return [goTo({ x: cx, z: cz + 34 }, 'Go to the park', { r: 14 }), { text: "Take out Crane's three debtors", at: { x: cx, z: cz },
      enter: () => { for (let i = 0; i < 3; i++) { const p = { x: cx - 10 + i * 10, z: cz - 6 + (i % 2) * 10, bi: 2, bj: 3, k: i, hp: 90, flee: 0, dead: 0, yaw: 0, cool: 2 + i * .4, speed: 1, target: true, armed: true, mesh: person(0x8c1c2c, 0x18181c, 0xff5d8f) }; peds.push(p); M.enemies.push(p); } },
      done: () => M.enemies.every(p => p.dead) }, { text: 'Lose the police', done: () => !wanted }];
  } },
  { title: 'Hot Cargo', who: 'Juno', pay: 1800, build() {
    const c = missionCar('truck', mid(0, 6), 0x23262e);
    say('Juno', "Crane's been moving something through the west yard. That black Ox pickup. If we take it, we have him.");
    return [getIn(c, 'Take the black pickup'), { ...goTo(PLACES.paint, 'Get the truck to Coastline Respray', { car: () => c, r: 7 }), enter: () => { setWanted(3); say('Crane', 'That is MY truck. Officer friends, go earn your envelopes.'); }, fail: () => c.dead && 'The truck was destroyed', done: () => P.car === c && dist(P, PLACES.paint) < 7 },
      { text: 'Lose the police', done: () => !wanted, enter: () => say('Juno', 'New paint, or get out of their sight. Then we read what is in that crate.') }];
  } },
  { title: 'The Last Instalment', who: 'Crane', pay: 8000, build() {
    say('Juno', "The crate was his ledgers. Every cop he pays. He knows. End it at the pier before he sails.");
    lend({ ammo: { 2: 150 }, own: [2], armor: 100 });
    const x = roadAt(4), z = -EDGE - 40; let boss;
    return [goTo({ x, z: roadAt(0) }, 'Get to the north pier', { r: 14 }), { text: 'Take down Crane and his crew', at: { x, z },
      enter: () => { say('Crane', 'Eight thousand dollars, Rook. You could have just paid it.'); for (let i = 0; i < 5; i++) { const p = { x: x - 5 + (i % 3) * 5, z: z + 12 - i * 6, bi: 4, bj: 0, k: 0, hp: i === 4 ? 320 : 90, flee: 0, dead: 0, yaw: 0, cool: 1.5 + i * .3, speed: 0, target: true, armed: true, anchor: true, mesh: person(i === 4 ? 0xf4f1e8 : 0x8c1c2c, 0x18181c, i === 4 ? 0xf4f1e8 : 0x111111) }; if (i === 4) { p.mesh.scale.setScalar(1.18); boss = p; } peds.push(p); M.enemies.push(p); } },
      done: () => boss && boss.dead }, { text: 'Get out of here: back to the garage', at: PLACES.garage, done: () => dist(P, PLACES.garage) < 6 }];
  } },
];

/* gear a job hands out is a loan: keep it if the job is done, hand back whatever is left of it if the job fails */
function lend({ ammo = {}, own = [], armor }) {
  M.loan = { ammo: save.ammo.slice(), owned: save.owned.slice(), armor: P.armor, given: [] };
  for (const [i, n] of Object.entries(ammo)) { M.loan.given[i] = Math.max(0, n - save.ammo[i]); save.ammo[i] += M.loan.given[i]; }
  for (const i of own) save.owned[i] = true;
  if (armor !== undefined) P.armor = Math.max(P.armor, armor);
  persist();
}
function returnLoan() {
  const l = M && M.loan; if (!l) return; M.loan = null;
  /* the loan is used up first; ammo bought during the job stays */
  l.given.forEach((g, i) => { if (g) save.ammo[i] = Math.max(Math.min(save.ammo[i], l.ammo[i]), save.ammo[i] - g); });
  l.owned.forEach((had, i) => { if (!had) save.owned[i] = false; });
  if (!save.owned[P.weapon]) P.weapon = 0;
  P.armor = Math.min(P.armor, l.armor); persist();
}
/* standing in the light shows the next job first; Not now lets the player shop, eat or explore, and it asks again
   once they walk away and come back */
let briefReady = true;
async function briefJob() {
  briefReady = false;
  const def = MISSIONS[save.mission]; state = 'paused'; firing = false;
  const go = await dialog.ask(def.title, `Job ${save.mission + 1} of ${MISSIONS.length} for ${def.who} · pays $${def.pay.toLocaleString()}`, [['Not now', false], ['Start job', true, 'main']]);
  if (state === 'paused') { state = 'play'; lock(); }
  if (go === true && !M && state === 'play') startMission();
}
function startMission() {
  const def = MISSIONS[save.mission]; M = { def, step: -1, props: [], enemies: [], timer: null, stageT: 0 };
  M.steps = def.build(); nextStep(); banner(def.title, 'Job ' + (save.mission + 1) + ' of ' + MISSIONS.length, '#3fe0c5');
}
function nextStep() {
  M.step++;
  if (M.step >= M.steps.length) {
    cash(M.def.pay); if (!M.def.side) save.mission++; persist();
    const last = !M.def.side && save.mission === MISSIONS.length;
    banner(last ? 'Debt paid' : 'Job done', last ? 'Port Calder is yours. The city stays open.' : '+$' + M.def.pay.toLocaleString(), '#8ff0a4', last ? 7 : 3.5);
    Audio_.tone(523, .15, .2); Audio_.tone(659, .25, .2); Audio_.tone(784, .4, .2);
    endMission(); return;
  }
  const s = M.steps[M.step]; if (s.enter) s.enter(); Audio_.tone(880, .08, .12, 'sine');
}
function endMission() {
  for (const c of M.props) { c.mission = false; if (c !== P.car) c.keep = false; }
  for (const p of M.enemies) { p.target = false; p.armed = false; if (!p.dead) p.flee = 10; }
  M = null; beam.visible = false;
}
function failMission(why, quiet) { if (!M) return; if (!quiet) banner('Job failed', why, '#ff5a5a'); returnLoan(); endMission(); }
function updateMission(dt) {
  if (!M) {
    /* the job light only works once the prison-or-job card has been seen (modules/job-card.js) */
    const near = save.cardSeen && !(window.__jobCard && window.__jobCard.busy) && save.mission < MISSIONS.length && !P.car && dist(P, PLACES.garage) < 4 && !wanted;
    if (near && briefReady) briefJob(); else if (dist(P, PLACES.garage) > 8) briefReady = true;
    else { beam.visible = !!save.cardSeen && save.mission < MISSIONS.length; beam.material.color.setHex(0x3fe0c5); beam.position.set(PLACES.garage.x, 20, PLACES.garage.z); }
    return;
  }
  let s = M.steps[M.step];
  if (M.timer !== null && (M.timer -= dt) <= 0) return failMission('Too slow');
  if (s.fail) { const why = s.fail(); if (why) return failMission(why); }
  const lost = M.props.find(c => c.dead && M.step < M.steps.length - 1); if (lost) return failMission('The vehicle was wrecked');
  if (s.done()) { nextStep(); if (!M) return; s = M.steps[M.step]; }
  beam.visible = !!s.at; if (s.at) { beam.material.color.setHex(0xffb347); beam.position.set(s.at.x, 20, s.at.z); beam.scale.x = beam.scale.z = s.at.def ? .5 : (s.r || 5) / 5; }
}

/* ---------- shops ---------- */
const SHOPS = {
  guns: [['Pistol rounds x36', 60, () => save.ammo[1] += 36], ['SMG (with 120 rounds)', 650, () => { save.owned[2] = true; save.ammo[2] += 120; }], ['Shotgun (with 24 shells)', 800, () => { save.owned[3] = true; save.ammo[3] += 24; }], ['Body armour', 250, () => P.armor = 100]],
  paint: [['Respray and repair: clears heat', 200, () => { setWanted(0); clearCops(); const c = P.car; if (c) { c.hp = c.def.hp; if (c.type !== 'police') c.body.color.setHex(pick(PAINT)); } }]],
  clinic: [['Patch me up', 80, () => P.hp = MAX_HP]],
};
let shopArmed = true;
function openShop(k, msg = '') {
  state = 'shop'; firing = false; if (document.pointerLockElement) document.exitPointerLock();
  $('shopname').textContent = PLACES[k].name; $('shopmsg').textContent = msg || `You have $${save.money.toLocaleString()}.`;
  const list = $('shoplist'); list.innerHTML = '';
  SHOPS[k].forEach(([label, cost, fn]) => { const b = document.createElement('button'); b.textContent = `${label}: $${cost}`; b.onclick = () => { if (save.money < cost) return openShop(k, 'Not enough cash for that.'); cash(-cost); fn(); persist(); Audio_.tone(990, .1, .2); openShop(k, `Done. $${save.money.toLocaleString()} left.`); }; list.appendChild(b); });
  const x = document.createElement('button'); x.className = 'main'; x.textContent = 'Leave'; x.onclick = () => { state = 'play'; show(null); lock(); }; list.appendChild(x);
  show('shop');
}
function updateShops() {
  let at = null;
  for (const k of ['guns', 'paint', 'clinic']) if (P.y < 2 && dist(P, PLACES[k]) < (P.car ? 6 : 3)) at = k;
  if (!at) { shopArmed = true; return; }
  if (shopArmed && (!P.car || (at === 'paint' && Math.abs(speedOf(P.car)) < 8))) { shopArmed = false; if (P.car) P.car.vx = P.car.vz = 0; openShop(at); }
}

/* ---------- maps ---------- */
const mapG = $('map').getContext('2d'), bigG = $('bigmap').getContext('2d');
function drawCity(g, s) {
  g.fillStyle = '#1d5f7a'; g.fillRect(-EDGE * 3, -EDGE * 3, EDGE * 6, EDGE * 6);
  g.fillStyle = '#e4cd9a'; g.fillRect(-EDGE, EDGE, EDGE * 2, 46); drawDistricts(g);
  g.fillStyle = '#6d5a44'; g.fillRect(roadAt(4) - 7, -EDGE - 60, 14, 60);
  g.fillStyle = '#3a3f4c'; g.fillRect(-EDGE, -EDGE, EDGE * 2, EDGE * 2);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { g.fillStyle = PARKS.includes(i + ',' + j) ? '#4f8a4a' : '#7b818f'; g.fillRect(blockC(i) - 28, blockC(j) - 28, 56, 56); }
}
function markers() {
  const list = Object.entries(PLACES).filter(([k]) => k !== 'garage' || save.mission < MISSIONS.length || true).map(([, p]) => ({ x: p.x, z: p.z, c: p.c, t: p.icon }));
  if (M) { const s = M.steps[M.step]; if (s.at) list.push({ x: s.at.x, z: s.at.z, c: '#ffd23f', t: '●', big: true }); for (const p of M.enemies) if (!p.dead) list.push({ x: p.x, z: p.z, c: '#ff3b3b', t: '•' }); }
  for (const c of cars) if (c.type === 'police' && c.ai) list.push({ x: c.x, z: c.z, c: performance.now() % 400 < 200 ? '#ff4040' : '#5080ff', t: '■' });
  return list;
}
function drawMap(g, size, view, cx, cz, rot, clampR) {
  const s = size / view;
  g.save(); g.clearRect(0, 0, size, size);
  g.translate(size / 2, size / 2); g.rotate(rot); g.scale(s, s); g.translate(-cx, -cz); drawCity(g, s); g.restore();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const cos = Math.cos(rot), sin = Math.sin(rot);
  const to = (x, z) => { const dx = (x - cx) * s, dz = (z - cz) * s; return [dx * cos - dz * sin, dx * sin + dz * cos]; };
  for (const m of markers()) {
    let [x, y] = to(m.x, m.z); const d = Math.hypot(x, y);
    if (clampR && d > clampR) { if (!m.big && m.t !== 'J') continue; x *= clampR / d; y *= clampR / d; }
    g.font = `900 ${m.big ? 34 : 24}px sans-serif`; g.lineWidth = 5; g.strokeStyle = '#000'; g.strokeText(m.t, size / 2 + x, size / 2 + y); g.fillStyle = m.c; g.fillText(m.t, size / 2 + x, size / 2 + y);
  }
  const [px, py] = to(P.x, P.z);
  g.translate(size / 2 + px, size / 2 + py); g.rotate(rot + Math.PI - P.yaw); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, -14); g.lineTo(10, 12); g.lineTo(0, 6); g.lineTo(-10, 12); g.closePath(); g.stroke(); g.fill(); g.setTransform(1, 0, 0, 1, 0, 0);
}

/* ---------- HUD ---------- */
function updateHud(dt) {
  $('money').textContent = '$' + save.money.toLocaleString();
  const st = $('stars'), sig = wanted + (wanted && unseen > 3 && performance.now() % 600 < 300 ? 'b' : '');
  if (st.dataset.s !== sig) { st.dataset.s = sig; st.innerHTML = wanted ? '<b>' + (sig.endsWith('b') ? '☆' : '★').repeat(wanted) + '</b>' + '☆'.repeat(5 - wanted) : ''; }
  $('clock').textContent = String(clock / 60 | 0).padStart(2, '0') + ':' + String(clock % 60 | 0).padStart(2, '0');
  $('wpn').textContent = WEAPONS[P.weapon].name + (P.weapon ? '  ' + save.ammo[P.weapon] : '');
  $('hp').style.width = clamp(P.hp / MAX_HP * 100, 0, 100) + '%'; $('arm').style.width = P.armor + '%';
  $('speed').innerHTML = P.car ? `${Math.abs(speedOf(P.car)) * 3.6 | 0}<small>KM/H · ${Math.max(0, P.car.hp / P.car.def.hp * 100) | 0}%</small>` : '';
  $('cross').style.display = P.weapon ? '' : 'none';
  let obj;
  if (M) obj = `<small>${M.def.title}</small>${M.steps[M.step].text}${M.timer !== null ? ' · ' + Math.ceil(M.timer) + 's' : ''}`;
  else if (save.mission < MISSIONS.length) obj = wanted ? '<small>Story</small>Lose the police before visiting Juno' : "<small>Story</small>Walk into the teal light at Juno's Garage";
  else obj = '<small>Free roam</small>Port Calder is yours';
  if (obj !== objSig) $('obj').innerHTML = TOUCH ? (objSig = obj).replace('(E)', '(CAR button)') : (objSig = obj);
  const c = !P.car && nearCar(); $('prompt').textContent = c ? (TOUCH ? 'CAR: ' : 'E: ') + (c.driver === 'ai' ? 'take the ' : 'drive the ') + c.def.name : '';
  if (bigT > 0 && (bigT -= dt) <= 0) $('big').style.opacity = 0;
  if (sayT > 0) { if ((sayT -= dt) <= 0) $('say').innerHTML = ''; }
  else if (sayQ.length) { const [w, t] = sayQ.shift(); $('say').innerHTML = `<b>${w}</b>${t}`; sayT = 2 + t.length * .045; }
  hurtFx = Math.max(0, hurtFx - dt * 1.4); $('hurt').style.opacity = Math.max(hurtFx, P.hp < MAX_HP * .25 ? .4 : 0);
  drawMap(mapG, 340, P.car ? 210 : 150, P.x, P.z, camYaw - Math.PI, 150);
}

/* ---------- input ---------- */
const stick = { x: 0, y: 0 };
const canvas = $('view');
function show(id) { for (const s of document.querySelectorAll('.screen')) s.classList.toggle('on', s.id === id); $('app').classList.toggle('play', !id); }
function lock() { if (!TOUCH) { try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) {} } }
function setPause(p) {
  if (p && state === 'play') { state = 'paused'; firing = false; $('abort').style.display = M ? '' : 'none'; show('pause'); Audio_.pause(true); if (document.pointerLockElement) document.exitPointerLock(); }
  else if (!p && state === 'paused') { state = 'play'; show(null); Audio_.pause(false); lock(); }
}
let mapOpen = false;
function action(code) {
  if (code === 'KeyP' || code === 'Escape') return setPause(state === 'play');
  if (state !== 'play') return;
  if (code === 'KeyE' || code === 'KeyF') { if (P.car) exitCar(); else { const c = nearCar(); if (c) enterCar(c); } }
  if (code === 'KeyR') banner('', '♪ ' + Audio_.radio(), '#3fe0c5', 1.6);
  if (code === 'KeyH' && P.car) { Audio_.tone(370, .45, .25); Audio_.tone(466, .45, .25); panic(P.x, P.z, 14); }
  if (code === 'KeyM') { mapOpen = !mapOpen; $('bigmap').style.display = mapOpen ? 'block' : 'none'; }
  const n = +code.replace('Digit', '') - 1; if (n >= 0 && n < 4 && save.owned[n]) P.weapon = n;
  if (code === 'KeyQ') do P.weapon = (P.weapon + 1) % 4; while (!save.owned[P.weapon]);
}
addEventListener('keydown', e => { if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); keys[e.code] = true; if (!e.repeat) action(e.code); });
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('blur', () => { for (const k in keys) keys[k] = false; firing = false; });
let drag = null, locked = false;
function look(dx, dy) { const z = camera.fov / 68; dx *= z; dy *= z; camYaw -= dx * .0028; camPitch = clamp(camPitch + dy * .0024, -.35, 1.1); lookIdle = 0; }
canvas.addEventListener('mousedown', e => { if (TOUCH || state !== 'play') return; if (e.button === 2) { aimHeld = true; return; } if (!document.pointerLockElement) { lock(); drag = { x: e.clientX, y: e.clientY, moved: 0 }; } else { firing = true; fired = false; } });
addEventListener('mouseup', e => { if (e.button === 2) return; if (drag && drag.moved < 6 && !document.pointerLockElement && state === 'play') { fired = false; attack(); } drag = null; firing = false; });
addEventListener('mousemove', e => { if (state !== 'play') return; if (document.pointerLockElement) look(e.movementX, e.movementY); else if (drag) { drag.moved += Math.abs(e.movementX) + Math.abs(e.movementY); look(e.movementX * 1.6, e.movementY * 1.6); } });
document.addEventListener('pointerlockchange', () => { const l = !!document.pointerLockElement; if (locked && !l && state === 'play') setPause(true); locked = l; });
addEventListener('wheel', () => action('KeyQ'), { passive: true });
if (TOUCH) {
  $('app').classList.add('istouch');
  let move = null, aim = null; const st = $('stick');
  canvas.addEventListener('pointerdown', e => { aim = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  addEventListener('pointermove', e => {
    if (move && e.pointerId === move.id) { let dx = (e.clientX - move.x) / 55, dy = (e.clientY - move.y) / 55; const l = Math.max(1, Math.hypot(dx, dy)); stick.x = dx / l; stick.y = dy / l; st.firstChild.style.transform = `translate(${stick.x * 40}px,${stick.y * 40}px)`; }
    else if (aim && e.pointerId === aim.id) { look((e.clientX - aim.x) * 1.7, (e.clientY - aim.y) * 1.7); aim.x = e.clientX; aim.y = e.clientY; }
  });
  const end = e => { if (move && e.pointerId === move.id) { move = null; stick.x = stick.y = 0; st.style.display = 'none'; st.firstChild.style.transform = ''; } if (aim && e.pointerId === aim.id) aim = null; };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  const btn = (label, right, bottom, down, up) => { const b = document.createElement('button'); b.textContent = label; b.style.cssText = `right:calc(${right}px + env(safe-area-inset-right));bottom:calc(${bottom}px + env(safe-area-inset-bottom))`; b.addEventListener('pointerdown', e => { e.preventDefault(); down(); }); if (up) for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, up); $('touch').appendChild(b); };
  btn('FIRE', 16, 90, () => { firing = true; fired = false; }, () => firing = false);
  btn('CAR', 92, 50, () => action('KeyE'));
  btn('JUMP / BRAKE', 92, 126, () => keys.Space = true, () => keys.Space = false);
  btn('GUN', 16, 166, () => action('KeyQ'));
  btn('RADIO', 168, 30, () => action('KeyR'));
  btn('MAP', 16, 242, () => action('KeyM'));
  btn('II', 92, 202, () => setPause(true));
}
$('go').onclick = () => { Audio_.init(); state = 'play'; show(null); lock();
  /* ask the browser not to clear this site's storage on its own (Safari deletes it after 7 days without a visit) */
  if (!$('go').asked) { $('go').asked = true; navigator.storage?.persist?.().catch(() => {}); }
  if (saveNote) { banner('', saveNote, '#ffb347', 5); saveNote = ''; } if (save.mission === 0 && !M) say('Juno', "You made it. Walk over to the light and we'll talk."); };
$('new').onclick = () => askNewGame();
if (STORE.getItem(BACKUP_KEY)) { const b = document.createElement('button'); b.id = 'restore'; b.textContent = 'Restore last game'; b.onclick = restoreLastGame; $('new').after(b); }
$('resume').onclick = () => setPause(false);
$('sound').onclick = () => $('sound').textContent = 'Sound: ' + (Audio_.toggle() ? 'on' : 'off');
$('abort').onclick = () => { failMission('', true); setPause(false); };
document.addEventListener('visibilitychange', () => { if (document.hidden) setPause(true); });

/* ---------- day and night ---------- */
const skyDay = new T.Color(0x8fc0ea), skyDusk = new T.Color(0xf0906a), skyNight = new T.Color(0x0c1230);
function updateSky() {
  const h = clock / 60, el = Math.sin((h - 6) / 12 * Math.PI), day = clamp(el * 2.5 + .25, 0, 1), dusk = clamp(1 - Math.abs(el) * 3, 0, 1);
  scene.background.copy(skyNight).lerp(skyDay, day).lerp(skyDusk, dusk * .75); scene.fog.color.copy(scene.background);
  sun.intensity = .7 + day * 1.8; sun.color.setHex(0xfff0d8).lerp(skyDusk, dusk); if (el < -.1) sun.color.setHex(0x8aa0e0);
  hemi.intensity = 1.15 + day * .35;
  const a = (h - 6) / 12 * Math.PI;
  sun.position.set(P.x + Math.cos(a) * 90, 40 + Math.abs(el) * 90, P.z + 50); sun.target.position.set(P.x, 0, P.z);
  const night = 1 - day; for (const s of STYLES) s.emissiveIntensity = night * 1.15; neon.lampMat.emissiveIntensity = night * 2;
}

/* ---------- camera ---------- */
const camPos = new T.Vector3();
function updateCamera(dt) {
  if (state === 'title') {   /* behind the title: close over your house's dark roof, turning slowly (cheap to draw, no wide view) */
    const t = performance.now() / 9000, hx = typeof HM !== 'undefined' ? (HM.x0 + HM.x1) / 2 : 0, hz = typeof HM !== 'undefined' ? (HM.z0 + HM.z1) / 2 : 0, top = typeof HM !== 'undefined' ? HM.H2 : 8;
    camera.position.set(hx + Math.cos(t) * .6, top + 6.5, hz + Math.sin(t) * .6); camera.lookAt(hx, top, hz); return;
  }
  lookIdle += dt;
  if (P.car && lookIdle > 1.2) { const back = speedOf(P.car) < -3 ? Math.PI : 0; camYaw += angDiff(P.car.yaw + back, camYaw) * Math.min(1, dt * 3.5); camPitch = lerp(camPitch, .24, Math.min(1, dt * 2)); }
  const aiming = !P.car && P.weapon > 0;
  const want = P.car ? (P.car.def.air ? 15 : P.car.def.bike ? 6.5 : 9) + Math.abs(speedOf(P.car)) * .06 : aiming ? lerp(4.2, WEAPONS[P.weapon].scope ? 1.1 : 2.7, aimAmt) : 6;
  const rx = -Math.cos(camYaw), rz = Math.sin(camYaw), sh = aiming ? .9 : 0;
  const focus = new T.Vector3(P.x + rx * sh, P.y + (P.car ? 2 : 1.8), P.z + rz * sh);
  const dir = new T.Vector3(-Math.sin(camYaw) * Math.cos(camPitch), Math.sin(camPitch), -Math.cos(camYaw) * Math.cos(camPitch));
  const d = Math.max(1, rayWorld(focus, dir, want) - .35);
  camPos.copy(focus).addScaledVector(dir, d); camPos.y = Math.max(.4, camPos.y);
  camera.position.copy(camPos);
  if (save.shake === false) shake = 0;
  if (shake > 0) { camera.position.x += rand(-shake, shake) * .4; camera.position.y += rand(-shake, shake) * .4; shake = Math.max(0, shake - dt * 2.5); }
  camera.lookAt(focus.addScaledVector(dir, -20));
}

/* ---------- loop ---------- */
let last = performance.now(), spawnT = 0;
function tick(dt) {
  if (state === 'play' || state === 'down') {
    clock = (clock + dt * 2) % 1440;
    if (state === 'play') { updatePlayer(dt); updateShops(); updateMission(dt); }
    else if ((downT -= dt) <= 0) respawn();
    else if (!P.car && !window.__ghostActive) { P.mesh.rotation.x = -Math.PI / 2; P.mesh.position.y = .25; }
    updateCars(dt); updatePeds(dt); updateLaw(dt); updateFx(dt);
    /* rotate pickups, collect */
    for (let i = pickups.length - 1; i >= 0; i--) {
      const k = pickups[i]; k.m.rotation.y += dt * 2;
      if (k.cool > 0) { if ((k.cool -= dt) <= 0) k.m.visible = true; continue; }
      if (k.life && (k.life -= dt) <= 0) { scene.remove(k.m); pickups.splice(i, 1); continue; }
      if (!window.__ghostActive && P.y < 2 && Math.hypot(k.x - P.x, k.z - P.z) < (P.car ? 2.4 : 1.2)) {
        if (k.kind === 'cash') cash(k.val); else if (k.kind === 'health') P.hp = MAX_HP; else if (k.kind === 'armor') P.armor = 100; else { save.ammo[1] += 24; if (save.owned[2]) save.ammo[2] += 60; if (save.owned[3]) save.ammo[3] += 8; persist(); }
        Audio_.tone(1040, .12, .18, 'sine'); buzz(12); puff('cash', k.x, 1, k.z, 4, 2, .1, .3);
        if (k.life) { scene.remove(k.m); pickups.splice(i, 1); } else { k.cool = 45; k.m.visible = false; }
      }
    }
    for (const p of peds) if (p.anchor && !p.dead) p.speed = 0;
    if ((spawnT -= dt) <= 0) {
      spawnT = .4;
    }
    updateHud(dt);
    if (mapOpen) drawMap(bigG, 900, XW * 2 + 40, 0, 0, 0, 0);
  }
  updateCamera(dt);
  let siren = 0; if (wanted && state === 'play') for (const c of cars) if (c.type === 'police' && c.ai) siren = Math.max(siren, .07 * clamp(1 - dist(c, P) / 120, 0, 1));
  Audio_.update(!!P.car && state === 'play', P.car ? speedOf(P.car) : 0, siren);
}
/* the world moves in steps of at most 1/30 s: a slow frame runs up to four steps, so the game only slows down below 7.5 fps */
function frame(now) {
  const [steps, dt] = splitFrame((now - last) / 1000 || .016); last = now;
  if (state !== 'paused' && state !== 'shop' && state !== 'phone' && !$('lab').classList.contains('on')) for (let i = 0; i < steps; i++) tick(dt);
  watchFps((now - (frame.prev || now)) / 1000); frame.prev = now; renderProbe();
  present();
  requestAnimationFrame(frame);
}

/* ================= scenery ================= */
const wetMats = [];
function instanced(geo, material, list, shadow = true) {        // list: [x,y,z,ry,sx,sy,sz]
  const im = new T.InstancedMesh(geo, material, list.length), m = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), s = new T.Vector3();
  list.forEach(([x, y, z, ry = 0, sx = 1, sy = 1, sz = 1], n) => im.setMatrixAt(n, m.compose(v.set(x, y, z), q.setFromAxisAngle(T.Object3D.DEFAULT_UP, ry), s.set(sx, sy, sz))));
  im.castShadow = shadow; im.receiveShadow = true; scene.add(im); return im;
}
{ const unit = new T.PlaneGeometry(1, 1);
  const shops = Array.from({ length: 8 }, () => []), tags = Array.from({ length: 4 }, () => []), boards = Array.from({ length: 8 }, () => []), posts = [], ledges = [], tanks = [], ac = [];
  const solid = colliders.filter(c => c.h > 7.5);
  solid.forEach((c, n) => {
    const w = c.x1 - c.x0, d = c.z1 - c.z0, cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2;
    [[cx, c.z1 + .06, 0, w], [cx, c.z0 - .06, Math.PI, w], [c.x1 + .06, cz, Math.PI / 2, d], [c.x0 - .06, cz, -Math.PI / 2, d]].forEach(([x, z, ry, len], f) => {
      const count = Math.max(1, Math.round(len / 13)), each = len / count;
      for (let k = 0; k < count; k++) {
        const o = -len / 2 + each * (k + .5), px = x + Math.cos(ry) * o, pz = z - Math.sin(ry) * o;
        if ((n + f + k) % 5 === 4) tags[(n + f) % 4].push([px, 1.7, pz, ry, Math.min(7, each - 1), 3, 1]);
        else shops[(n * 3 + f * 5 + k) % 8].push([px, 2.1, pz, ry, each - .4, 4.2, 1]);
      }
      ledges.push([x, 4.45, z, ry, len + .5, .35, .7]);
    });
    ledges.push([cx, c.h + .25, c.z0, 0, w, .5, .4], [cx, c.h + .25, c.z1, 0, w, .5, .4], [c.x0, c.h + .25, cz, 0, .4, .5, d], [c.x1, c.h + .25, cz, 0, .4, .5, d]);
    if (n % 3 === 0 && c.h < 34) tanks.push([cx - w * .25, c.h + 1.8, cz + d * .2]);
    ac.push([cx + w * .22, c.h + .5, cz + d * .22, 0, 2, 1, 1.4], [cx - w * .2, c.h + .4, cz - d * .28, 0, 1.3, .8, 1.3]);
    if (n % 9 === 2 && c.h < 36) { boards[n % 8].push([cx, c.h + 4.2, c.z1 - .5, 0, 11, 5.5, 1]); posts.push([cx - 3.6, c.h + .9, c.z1 - .8, 0, .25, 1.8, .25], [cx + 3.6, c.h + .9, c.z1 - .8, 0, .25, 1.8, .25]); }
  });
  const flatMat = (t, lit) => new T.MeshStandardMaterial({ map: t, transparent: true, alphaTest: .05, roughness: .8, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: lit });
  extrasGlow.push(...shops.map((l, i) => { const m = flatMat(Sprites.tex('storefront', i + 1), .1); instanced(unit, m, l, false); return [m, .06, .55]; }));
  tags.forEach((l, i) => instanced(unit, flatMat(Sprites.tex('graffiti', i + 3), .05), l, false));
  boards.forEach((l, i) => { const m = flatMat(Sprites.tex('billboard', i + 1), .2); instanced(unit, m, l, false); extrasGlow.push([m, .12, .8]); });
  instanced(BOX, cm(0x3c3f46), posts); instanced(BOX, cm(0x8d8a84), ledges, false); instanced(new T.CylinderGeometry(1.5, 1.5, 2.8, 10), cm(0x7a5a44), tanks); instanced(BOX, cm(0x9aa0a6), ac);

  /* street furniture */
  const hyd = [], bin = [], bench = [], pole = [], head = [], planter = [];
  const edge = (CELL - ROAD) / 2 - .9;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const cx = blockC(i), cz = blockC(j), r = (i * 7 + j * 13) % 5;
    hyd.push([cx - 14 + r * 3, .4, cz - edge]); bin.push([cx + 12 - r * 2, .5, cz + edge], [cx - edge, .5, cz + 9 - r]);
    bench.push([cx + edge - .2, .45, cz - 10 + r * 4, 0, .6, .5, 2.2]); planter.push([cx - edge, .35, cz - 16 + r * 2, 0, 1.2, .7, 1.2]);
  }
  for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) { const x = roadAt(i) + ROAD / 2 + .6, z = roadAt(j) + ROAD / 2 + .6; pole.push([x, 2.6, z]); head.push([x, 5.3, z]); }
  instanced(new T.CylinderGeometry(.22, .28, .8, 8), cm(0xd6453d), hyd); instanced(new T.CylinderGeometry(.34, .3, 1, 8), cm(0x2f4a3a), bin);
  instanced(BOX, cm(0x7a5535), bench); instanced(BOX, cm(0x6b6f76), planter); instanced(new T.SphereGeometry(.7, 7, 5), cm(0x3f8a50), planter.map(([x, , z]) => [x, 1, z]));
  instanced(new T.CylinderGeometry(.1, .14, 5.2, 6), cm(0x2a2d33), pole); instanced(new T.BoxGeometry(.5, 1.2, .5), cm(0x14161a), head);
  extrasSignals.push(instanced(new T.SphereGeometry(.34, 8, 6), new T.MeshBasicMaterial({ color: 0x40ff70 }), head.map(([x, , z]) => [x, 5.55, z]), false).material);
  /* palm fronds */
  const fr = new T.MeshStandardMaterial({ map: Sprites.tex('frond', 4), alphaTest: .4, side: T.DoubleSide });
  instanced(new T.PlaneGeometry(8, 8).rotateX(-Math.PI / 2), fr, palms.map(([x, z], n) => [x, 7.9, z, n]));
}
/* wet-able road surface laid over the base slab */
{ const road = roadify(new T.MeshStandardMaterial({ color: 0x3a3d45, roughness: .9 })); wetMats.push(road);
  for (let i = 0; i <= N; i++) { flat(ROAD, EDGE * 2, road, roadAt(i), .004, 0); flat(EDGE * 2, ROAD, road, 0, .006, roadAt(i)); } }

/* ================= car bodies: a side profile extruded across the width ================= */
TYPES.muscle = { name: 'Brawler V8', w: 2.25, l: 4.8, h: .7, cab: [1.95, .55, 1.9, -.7], max: 42, acc: 21, grip: 5.2, hp: 120 };
TYPES.van = { name: 'Porter van', w: 2.3, l: 5, h: 1.2, cab: [2.2, .9, 3.4, -.6], max: 27, acc: 10, grip: 6.5, hp: 150 };
TYPES.taxi = { name: 'Calder cab', w: 2.1, l: 4.5, h: .75, cab: [1.9, .65, 2.3, -.2], max: 34, acc: 14, grip: 7.5, hp: 110 };
TYPES.boat = { name: 'Skimmer jet boat', w: 2.4, l: 5.4, h: .8, cab: [1.6, .4, 1.2, 0], max: 16, acc: 6.5, grip: 2.0, hp: 120, boat: true };
const profiles = new Map();
function extrude(key, pts, width) {
  if (!profiles.has(key)) {
    const s = new T.Shape(), n = pts.length;
    pts.forEach((p, i) => {
      const q = pts[(i + n - 1) % n], r = pts[(i + 1) % n];
      const cut = (o) => { const dx = o[0] - p[0], dy = o[1] - p[1], len = Math.hypot(dx, dy) || 1, k = Math.min(.34, len * .45) / len; return [p[0] + dx * k, p[1] + dy * k]; };
      const u = cut(q), v = cut(r);
      i ? s.lineTo(u[0], u[1]) : s.moveTo(u[0], u[1]); s.quadraticCurveTo(p[0], p[1], v[0], v[1]);
    });
    const bev = Math.min(.24, width * .2);
    const g = new T.ExtrudeGeometry(s, { depth: width - bev * 2, bevelEnabled: true, bevelSize: bev * .8, bevelOffset: -bev * .8, bevelThickness: bev, bevelSegments: 4, curveSegments: 5 });
    g.translate(0, 0, -(width - bev * 2) / 2); g.rotateY(-Math.PI / 2); roundOff(g); profiles.set(key, g);
  }
  return profiles.get(key);
}
/* pinch nose, tail and shoulders, then smooth the shading across soft edges */
function roundOff(g) {
  g.computeBoundingBox(); const bb = g.boundingBox, mid = (bb.min.z + bb.max.z) / 2, half = (bb.max.z - bb.min.z) / 2, tall = bb.max.y - bb.min.y || 1, p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = clamp((Math.abs(p.getZ(i) - mid) / half - .55) / .45, 0, 1), u = (p.getY(i) - bb.min.y) / tall;
    p.setX(i, p.getX(i) * (1 - .2 * t * t) * (1 - .1 * u * u));
  }
  g.computeVertexNormals();
  const nr = g.attributes.normal, at = new Map(), keys = [];
  for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) * 200) + ',' + Math.round(p.getY(i) * 200) + ',' + Math.round(p.getZ(i) * 200); keys.push(k); if (!at.has(k)) at.set(k, []); at.get(k).push(i); }
  const out = new Float32Array(p.count * 3), a = new T.Vector3(), b = new T.Vector3(), sum = new T.Vector3();
  for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(nr, i); sum.set(0, 0, 0); for (const j of at.get(keys[i])) { b.fromBufferAttribute(nr, j); if (a.dot(b) > .45) sum.add(b); } sum.normalize().toArray(out, i * 3); }
  g.setAttribute('normal', new T.BufferAttribute(out, 3));
}
/* tyres and rims with soft shoulders */
wheelG.copy(new T.LatheGeometry([[0, -.17], [.3, -.17], [.39, -.15], [.43, -.09], [.44, 0], [.43, .09], [.39, .15], [.3, .17], [0, .17]].map(([x, y]) => new T.Vector2(x, y)), 26).rotateZ(Math.PI / 2));
const rimG = new T.CylinderGeometry(.24, .24, .36, 22).rotateZ(Math.PI / 2), rimM = mat(0xc9ced6, { metalness: .8, roughness: .3 });
function dressCar(car) {
  const d = car.def, g = car.mesh, y0 = .42, y1 = y0 + d.h, L = d.l / 2, [cw, ch, cl, cz] = d.cab, boat = d.boat;
  for (const o of [...g.children]) if (o.material === car.body || o.material === glassM) g.remove(o);
  const add = m => { m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  add(new T.Mesh(extrude(car.type + 'b', boat ? [[-L, .1], [L - 1.6, .1], [L, y1 - .1], [-L, y1 - .1]]
    : car.type === 'hyper' ? [[-L, y0 + .08], [-L + .35, y0 - .08], [L - .35, y0 - .08], [L + .08, y0 + .06], [L - .15, y0 + .24], [L - 1.25, y1 - .02], [.2, y1], [-L + .9, y1 + .2], [-L + .02, y1 + .14]]
    : [[-L, y0 + .14], [-L + .3, y0 - .02], [L - .3, y0 - .02], [L + .02, y0 + .2], [L - .1, y1 - .24], [L - .55, y1 - .08], [L - 1.2, y1 + .02], [-L + .55, y1 + .07], [-L + .02, y1 - .14]], d.w), car.body));
  const top = y1 + ch, a = cz - cl / 2, b = cz + cl / 2, rake = car.type === 'van' ? .25 : .75;
  add(new T.Mesh(extrude(car.type + 'c', car.type === 'van' ? [[a, y1 - .05], [b, y1 - .05], [b - rake, top], [a + .1, top]] : [[a - .1, y1 - .06], [b + .1, y1 - .06], [b - rake * .55, top - .1], [b - rake - .15, top + .02], [a + .65, top + .02], [a + .2, top - .14]], cw), glassM));
  const roof = car.type === 'police' ? cm(0xf2f2f2) : car.body;
  { const len = Math.max(.6, cl - rake - .3), lid = new T.Mesh(extrude(car.type + 'r', [[-len / 2, 0], [len / 2, 0], [len / 2 - .2, .14], [-len / 2 + .2, .14]], cw * .9), roof); lid.position.set(0, top - .06, cz - rake / 2 + .1); lid.castShadow = true; g.add(lid); }
  if (!boat) for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const r = new T.Mesh(rimG, rimM); r.position.set(sx * d.w / 2, .42, sz * d.l * .32); g.add(r); }
  if (boat) for (const o of [...g.children]) if (o.geometry === wheelG) g.remove(o);
  if (car.type === 'muscle') { box(.5, .02, d.l * .96, cm(0xf2f2f2), 0, y1 + .09, 0, g); box(d.w, .1, .35, car.body, 0, y1 + .35, -L + .2, g); }
  if (car.type === 'taxi') { car.body.color.setHex(0xf5c518); box(.9, .28, .4, headM, 0, top + .22, cz, g); }
  if (car.type === 'sport') box(d.w, .08, .4, car.body, 0, y1 + .3, -L + .2, g);
  return car;
}
const _makeCar = makeCar;
makeCar = (...a) => dressCar(_makeCar(...a));

/* ================= characters ================= */
const HAIR = [0x20140c, 0x4a2c18, 0xc9a24a, 0x14151a, 0x9a3b2a];
const _person = person;
person = (shirt, pants, hat) => {
  const g = _person(shirt, pants, hat), style = Math.random() * 3 | 0, skin = g.arms[0].children[0].material;
  box(.16, .1, .16, skin, 0, 1.62, 0, g); box(.62, .1, .36, cm(0x1b1c22), 0, .9, 0, g);
  for (const l of g.legs) box(.26, .14, .38, cm(0x22232a), 0, -.86, .06, l);
  for (const arm of g.arms) box(.22, .3, .22, cm(shirt), 0, -.14, 0, arm);
  for (const x of [-.08, .08]) box(.05, .05, .02, cm(0x14151a), x, 1.83, .165, g);
  if (style === 1) box(.4, .45, .12, cm(pick(HAIR)), 0, 1.78, -.19, g);
  if (style === 2) box(.4, .08, .2, cm(hat), 0, 1.98, .24, g);
  const s = rand(.93, 1.06); g.scale.set(s, s, s);
  g.gun = box(.1, .14, .5, cm(0x17181d), 0, -.74, .12, g.arms[1]); g.gun.visible = false;
  return g;
};

/* ================= daemon scheduler: ten independent background systems ================= */
const Daemons = [];
function daemon(name, every, run) { Daemons.push({ name, every, run, t: 0, runs: 0, on: true }); }
function runDaemons(dt) { for (const d of Daemons) if (d.on && (d.t += dt) >= d.every) { const e = d.t; d.t = 0; d.runs++; d.run(e); } }

/* extra save fields */
for (const [k, v] of Object.entries({ who: 0, biz: [], posts: [], jumps: [], fares: 0 })) if (save[k] === undefined) save[k] = v;
const waypoint = { on: false, x: 0, z: 0 };

/* ---------- 1 traffic, 2 pedestrians ---------- */
const night = () => clock < 360 || clock > 1260;
daemon('traffic', .4, () => { const cap = (TOUCH ? 12 : 20) * (night() ? .5 : 1); if (cars.filter(c => c.driver === 'ai' && c.type !== 'police').length < cap) { const c = spawnTraffic(); if (c && Math.random() < .2) reskin(c, pick(['taxi', 'muscle', 'van', 'bike'])); } });
function reskin(c, type) { const n = makeCar(type, c.x, c.z, c.yaw); n.driver = c.driver; n.ai = c.ai; removeCar(c); return n; }
daemon('pedestrians', .35, () => { const cap = (TOUCH ? 24 : 40) * (night() ? .45 : 1) * (weather.rain > .3 ? .5 : 1); if (peds.filter(p => !p.cop && !p.target && !p.dead && !p.group).length < cap) spawnPed(); });

/* ---------- 3 police dispatch: helicopter and roadblocks ---------- */
const heli = new T.Group();
{ box(1.6, 1.4, 3.4, cm(0x1c2030), 0, 0, 0, heli); box(.35, .35, 3, cm(0x1c2030), 0, .2, -3, heli); heli.rotor = box(8, .06, .3, cm(0x0c0d10), 0, 1, 0, heli);
  const cone = new T.Mesh(new T.ConeGeometry(5, 26, 16, 1, true), new T.MeshBasicMaterial({ color: 0xcfe4ff, transparent: true, opacity: .1, depthWrite: false, side: T.DoubleSide })); cone.position.y = -13.5; heli.add(cone); heli.visible = false; scene.add(heli); }
let blockT = 8;
daemon('dispatch', .5, dt => {
  if (wanted < 3 || state !== 'play') { blockT = 8; return; }
  if ((blockT -= dt) > 0 || !P.car) return; blockT = 22;
  const c = P.car, alongX = Math.abs(Math.sin(c.yaw)) > .7, s = Math.sign(alongX ? Math.sin(c.yaw) : Math.cos(c.yaw));
  const lane = roadAt(clamp(Math.round(((alongX ? c.z : c.x) + HALF) / CELL), 0, N)), at = (alongX ? c.x : c.z) + s * 85;
  if (Math.abs(at) > HALF) return;
  for (const o of [-4, 4]) { const k = makeCar('police', alongX ? at : lane + o, alongX ? lane + o : at, alongX ? 0 : Math.PI / 2); k.roadblock = true; }
  for (const o of [-2, 2]) spawnCop(alongX ? at + s * 4 : lane + o, alongX ? lane + o : at + s * 4);
  banner('', 'Roadblock ahead', '#6aa8ff', 2);
});
function updateHeli(dt) {
  const want = wanted >= 4 && state === 'play';
  if (want && !heli.visible) { heli.visible = true; heli.position.set(P.x + 120, 45, P.z); say('Dispatch', 'Air unit is up. Do not lose that suspect.'); }
  if (!heli.visible) return;
  const t = performance.now() / 2600, tx = want ? P.x + Math.cos(t) * 14 : heli.position.x + 80, tz = want ? P.z + Math.sin(t) * 14 : heli.position.z;
  const k = Math.min(1, dt * .9); heli.position.x += (tx - heli.position.x) * k; heli.position.z += (tz - heli.position.z) * k;
  heli.rotation.y = Math.atan2(P.x - heli.position.x, P.z - heli.position.z); heli.rotor.rotation.y += dt * 28;
  if (!want && dist(heli.position, P) > 140) heli.visible = false;
  if (want && dist(heli.position, P) < 24) unseen = 0;
}

/* ---------- 4 sky ---------- */
daemon('sky', 0, () => {
  updateSky();
  const h = clock / 60, dark = 1 - clamp(Math.sin((h - 6) / 12 * Math.PI) * 2.5 + .25, 0, 1);
  for (const [m, lo, hi] of extrasGlow) m.emissiveIntensity = lerp(lo, hi, dark);
  if (weather.rain > 0) { scene.background.lerp(rainSky, weather.rain * .7 * (1 - dark)); scene.fog.color.copy(scene.background); sun.intensity *= 1 - weather.rain * .55; }
  scene.fog.far = 520 - weather.rain * 250;
  for (const m of extrasSignals) m.color.setHex([0x40ff70, 0x40ff70, 0xffd23f, 0xff4040, 0xff4040][(performance.now() / 2500 | 0) % 5]);
});

/* ---------- 5 weather ---------- */
const weather = { rain: 0, goal: 0, next: 70 };
const rainSky = new T.Color(0x66707e);
const drops = new T.BufferGeometry(), dp = new Float32Array(900 * 6);
for (let i = 0; i < 900; i++) { const x = rand(-35, 35), y = rand(0, 30), z = rand(-35, 35); dp.set([x, y, z, x, y - .9, z], i * 6); }
drops.setAttribute('position', new T.BufferAttribute(dp, 3));
const rainMesh = new T.LineSegments(drops, new T.LineBasicMaterial({ color: 0xbfd4ee, transparent: true, opacity: .45 })); rainMesh.frustumCulled = false; rainMesh.visible = false; scene.add(rainMesh);
daemon('weather', .1, dt => {
  if ((weather.next -= dt) <= 0) { weather.goal = weather.goal ? 0 : 1; weather.next = weather.goal ? rand(45, 80) : rand(110, 220); if (weather.goal) post('CalderWeather', 'Squall rolling in off the bay. Roads are going to be slick.'); }
  weather.rain += clamp(weather.goal - weather.rain, -dt * .12, dt * .12);
  for (const m of wetMats) { m.roughness = .9 - weather.rain * .8; m.metalness = weather.rain * .55; }
});
function updateRain(dt) {
  rainMesh.visible = weather.rain > .02; if (!rainMesh.visible) return;
  rainMesh.material.opacity = weather.rain * .5; rainMesh.position.set(camera.position.x, 0, camera.position.z);
  for (let i = 0; i < dp.length; i += 6) { let y = dp[i + 1] - dt * 34; if (y < 0) y += 30; dp[i + 1] = y; dp[i + 4] = y - .9; }
  drops.attributes.position.needsUpdate = true;
}

/* ---------- 6 economy: businesses pay every in-game hour ---------- */
const BIZ = [{ ...front(0, 4), name: 'Bait Shack', cost: 1500, pay: 60 }, { ...front(4, 5), name: 'Neon Laundry', cost: 4000, pay: 180 }, { ...front(6, 2), name: 'Harbor Club', cost: 11000, pay: 520 }];
for (const b of BIZ) { sign(b.name.toUpperCase(), '#8ff0a4', b.x, 4.6, b.z + 1.3, 0); PLACES['biz' + BIZ.indexOf(b)] = { x: b.x, z: b.z, name: b.name, c: '#8ff0a4', icon: '$' }; }
let paidHour = -1;
daemon('economy', 1, () => {
  const hour = clock / 60 | 0; if (hour === paidHour) return; const first = paidHour < 0; paidHour = hour;
  const total = save.biz.reduce((s, i) => s + BIZ[i].pay, 0); if (!first && total) { cash(total); banner('', `Business income +$${total}`, '#8ff0a4', 2); }
});
function nearBiz() { return BIZ.findIndex(b => Math.hypot(b.x - P.x, b.z - P.z) < 3.5); }

/* ---------- 7 social feed reacts to what you do ---------- */
function post(who, text) { save.posts.unshift([who, text, String(clock / 60 | 0).padStart(2, '0') + ':' + String(clock % 60 | 0).padStart(2, '0')]); save.posts.length = Math.min(save.posts.length, 14); unread++; }
let unread = 0, lastW = 0, lastM = save.mission;
const CHATTER = ['Ferry was late again. Shocking.', 'Who keeps parking jet boats at the north pier?', 'Neon Laundry has the best dryers in the city and I will not argue.', 'Saw a gull steal a whole sandwich. Respect.', 'Traffic on the causeway is a personality test.'];
daemon('feed', 3, () => {
  if (wanted >= 3 && lastW < 3) post(pick(['BayWatcher', 'Nadia_R', 'CalderScanner']), pick(['Cops EVERYWHERE downtown. What did this guy do??', 'Filming this chase from my balcony.', 'Sirens for ten minutes straight. Love it here.']));
  if (!wanted && lastW >= 3) post('CalderScanner', 'Suspect in the downtown pursuit has vanished. Police "optimistic".');
  if (save.mission > lastM) post(pick(['DocksideDan', 'Nadia_R']), pick(['Heard some new driver is making Crane nervous.', 'Somebody is moving up fast in this town.']));
  lastW = wanted; lastM = save.mission;
  if (Math.random() < .035) post(pick(['Gully', 'Nadia_R', 'DocksideDan', 'mo.mo']), pick(CHATTER));
});

/* ---------- 8 wildlife and beach life ---------- */
const gulls = [];
{ const white = cm(0xf4f4f0);
  for (let i = 0; i < 16; i++) { const g = new T.Group(); g.wings = [-1, 1].map(s => { const w = new T.Group(); box(.9, .05, .3, white, s * .45, 0, 0, w); g.add(w); return w; }); box(.2, .18, .6, white, 0, 0, 0, g); g.c = [rand(-EDGE, EDGE), rand(EDGE - 20, EDGE + 60)]; g.r = rand(8, 30); g.h = rand(10, 34); g.a = rand(7); scene.add(g); gulls.push(g); }
  for (let i = 0; i < 22; i++) { const x = -EDGE + 20 + i * 26 + rand(-6, 6), z = EDGE + rand(8, 38), c = pick([0xff5d8f, 0x3fe0c5, 0xffb347, 0x8fb8ff]);
    box(1.4, .08, 2.6, cm(c), x, -.05, z, scene); if (i % 2) { box(.08, 2.2, .08, cm(0xeeeeee), x + 1.3, 1, z, scene); const u = new T.Mesh(new T.ConeGeometry(1.7, .7, 8), cm(c)); u.position.set(x + 1.3, 2.3, z); scene.add(u); } } }
daemon('wildlife', 0, dt => { const t = performance.now() / 1000; for (const g of gulls) { g.a += dt * 7 / g.r; g.position.set(g.c[0] + Math.cos(g.a) * g.r, g.h, g.c[1] + Math.sin(g.a) * g.r); g.rotation.y = -g.a; const f = Math.sin(t * 6 + g.r) * .5; g.wings[0].rotation.z = -f; g.wings[1].rotation.z = f; } });

/* ---------- 9 random street events ---------- */
let event = null, eventIn = 45;
daemon('events', .25, dt => {
  if (event) {
    event.t -= dt; const p = event.p;
    if (p.dead) { const pay = 150 + (Math.random() * 150 | 0); cash(pay); banner('Purse recovered', '+$' + pay + ' reward', '#8ff0a4'); post('mo.mo', 'Some stranger flattened the guy who grabbed my bag. Hero?'); if (wanted <= 1) setWanted(0); p.target = false; event = null; }
    else if (event.t <= 0 || dist(p, P) > 120) { p.target = false; p.thief = false; event = null; }
    return;
  }
  if (M || wanted || state !== 'play' || (eventIn -= dt) > 0) return; eventIn = rand(70, 130);
  const p = spawnPed(); if (!p || dist(p, P) > 90) return;
  p.target = true; p.thief = true; p.speed = 4.4; p.hp = 50; event = { p, t: 45 }; say('mo.mo', 'Hey! He took my bag! Somebody stop him!');
});

/* ---------- 10 autosave ---------- */
daemon('autosave', 8, persist);

/* ================= two playable characters ================= */
const CREW = [{ name: 'Rook', shirt: 0xff5d8f, perk: 'Slipstream', face: 3 }, { name: 'Mara', shirt: 0x3fe0c5, perk: 'Dead Calm', face: 8 }];
const crewState = [null, { x: PLACES.garage.x - 9, z: PLACES.garage.z + 9, hp: MAX_HP, armor: 0, weapon: 1 }];
scene.remove(P.mesh); P.mesh = person(CREW[save.who].shirt, 0x222a3a, 0x14151a);   /* rebuilt with the detailed model */
function switchCrew() {
  if (state !== 'play') return;
  if (P.car || wanted || M) return banner('', M ? 'Finish the job first' : wanted ? 'Lose the police first' : 'Get out of the car first', '#ffb347', 1.4);
  crewState[save.who] = { x: P.x, z: P.z, hp: P.hp, armor: P.armor, weapon: P.weapon };
  save.who = 1 - save.who;
  const s = crewState[save.who] || { x: PLACES.garage.x + 3, z: PLACES.garage.z, hp: MAX_HP, armor: 0, weapon: 0 };
  scene.remove(P.mesh); Object.assign(P, s); P.y = P.vy = 0; P.mesh = person(CREW[save.who].shirt, 0x222a3a, 0x14151a); focus = 1;
  banner(CREW[save.who].name, CREW[save.who].perk + ' (X)', '#3fe0c5', 2); persist();
}
/* special ability: slows the world while it drains */
let focus = 1, focusOn = false;
function timeScale(dt) {
  if (focusOn && (focus <= 0 || state !== 'play' || (save.who === 0 ? !P.car : !!P.car))) focusOn = false;
  focus = clamp(focus + (focusOn ? -dt / 6 : dt / 30), 0, 1);
  $('app').classList.toggle('focus', focusOn);
  return focusOn ? .4 : 1;
}

/* ================= guns: magazines, reload, carbine, hit marker ================= */
WEAPONS.push({ name: 'Carbine', dmg: 30, rate: .13, range: 130, spread: .012, pellets: 1, auto: true });
const MAG = [0, 12, 30, 6, 30];
while (save.ammo.length < 5) save.ammo.push(0); while (save.owned.length < 5) save.owned.push(false);
const clip = MAG.slice(); let reloading = 0, hitT = 0;
SHOPS.guns.splice(3, 0, ['Carbine (with 90 rounds)', 1900, () => { save.owned[4] = true; save.ammo[4] += 90; }]);
function reload() { const w = P.weapon; if (!w || reloading > 0 || clip[w] >= MAG[w] || save.ammo[w] <= clip[w]) return; reloading = WEAPONS[w].rl || (w === 3 ? 1.6 : 1.1); reloadW = w; Audio_.noise(.08, .3, 1500); }
let reloadW = 0;
const _attack = attack;
attack = () => {
  const w = P.weapon; if (reloading > 0) return;
  if (w && save.ammo[w] > 0 && clip[w] <= 0) return reload();
  const before = save.ammo[w]; _attack(); if (w && save.ammo[w] < before) clip[w] = Math.max(0, Math.min(clip[w], before) - 1);
};
const _hitPed = hitPed;
hitPed = (p, dmg, by) => { if (by) { hitT = .15; Audio_.tone(p.hp <= dmg ? 500 : 1400, .05, .12, 'sine'); } _hitPed(p, dmg, by); };

/* ================= boats, ramps, rain grip, skid marks ================= */
const SEA_Z = -EDGE - 2;
const boat = makeCar('boat', roadAt(4) + 11, -EDGE - 46, Math.PI); boat.keep = boat.mission = true;
const RAMPS = [[blockC(1), blockC(6), 0], [blockC(4), blockC(2), Math.PI / 2], [blockC(2) + 6, blockC(3) + 6, Math.PI / 2], [blockC(6), blockC(6), Math.PI]];
for (const [x, z, ry] of RAMPS) { const g = new T.BoxGeometry(5, 1.8, 7), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) < 0 && p.getY(i) > 0) p.setY(i, -.85); g.computeVertexNormals(); const m = new T.Mesh(g, cm(0xd08a2e)); m.position.set(x, .9, z); m.rotation.y = ry; m.castShadow = true; scene.add(m); }
const skidG = new T.PlaneGeometry(.3, 1.5).rotateX(-Math.PI / 2), skids = new T.InstancedMesh(skidG, new T.MeshBasicMaterial({ color: 0x08090b, transparent: true, opacity: .45, depthWrite: false }), 400);
skids.count = 0; skids.frustumCulled = false; scene.add(skids);
let skidN = 0; const skidM = new T.Matrix4();
function skid(c) { const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); for (const s of [-1, 1]) { skidM.makeRotationY(Math.atan2(c.vx, c.vz)).setPosition(c.x - fx * c.def.l * .32 + fz * s * c.def.w * .45, .03, c.z - fz * c.def.l * .32 - fx * s * c.def.w * .45); skids.setMatrixAt(skidN++ % 400, skidM); } skids.count = Math.min(skidN, 400); skids.instanceMatrix.needsUpdate = true; }
const _driveCar = driveCar;
driveCar = (c, dt, throttle, steer, hb) => {
  if (c.def.boat) {
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); let f = c.vx * fx + c.vz * fz, s = c.vx * fz - c.vz * fx;
    f = clamp(f + (c.dead ? 0 : throttle) * c.def.acc * dt - f * .4 * dt, -8, c.def.max); s *= Math.exp(-c.def.grip * dt); c.yaw += (c.dead ? 0 : steer) * clamp(f / 8, -1, 1) * 1.5 * dt;
    c.vx = fx * f + fz * s; c.vz = fz * f - fx * s; c.x += c.vx * dt; c.z += c.vz * dt;
    if (c.z > SEA_Z) { c.z = SEA_Z; c.vz = -Math.abs(c.vz) * .3; } c.z = Math.max(c.z, -EDGE - 300); c.x = clamp(c.x, -EDGE - 60, EDGE + 60);
    if (Math.abs(c.x - roadAt(4)) < 8.5 && c.z > -EDGE - 61) { c.x = roadAt(4) + (c.x < roadAt(4) ? -8.5 : 8.5); c.vx = 0; }
    if (Math.abs(f) > 9 && Math.random() < dt * 25) puff('smoke', c.x - fx * 3, -.6, c.z - fz * 3, 1, .5, .3, .5);
    c.mesh.position.set(c.x, -1.1 + Math.sin(performance.now() / 400) * .08, c.z); c.mesh.rotation.set(-clamp(f / 300, 0, .09), c.yaw, -c.steer * .1); c.steer = lerp(c.steer, steer, Math.min(1, dt * 6)); return;
  }
  const grip = c.def.grip; c.def.grip = grip * (1 - weather.rain * .4);
  c.y = c.y || 0; const air = c.y > .05;
  _driveCar(c, dt, air ? 0 : throttle, air ? 0 : steer, hb); c.def.grip = grip;
  const slide = Math.abs(c.vx * Math.cos(c.yaw) - c.vz * Math.sin(c.yaw));
  /* tyre smoke only when the wheels really spin or slide: pulling away hard, or a handbrake slide */
  const spd = Math.abs(speedOf(c)), handSlide = hb && spd > 9, launch = throttle > .8 && spd < 9 && spd > .5 && !c.def.bike;
  if (!air && (slide > 4.5 || handSlide)) skid(c);
  if (!air && (handSlide || (hb && slide > 4.5) || slide > 8 || launch) && Math.random() < dt * 14) puff('smoke', c.x - Math.sin(c.yaw) * 2, .3, c.z - Math.cos(c.yaw) * 2, 1, .4, .25, .5);
  if (!air) RAMPS.forEach(([x, z, ry], n) => {
    const dx = c.x - x, dz = c.z - z, along = dx * Math.sin(ry) + dz * Math.cos(ry), side = dx * Math.cos(ry) - dz * Math.sin(ry), v = c.vx * Math.sin(ry) + c.vz * Math.cos(ry);
    if (Math.abs(side) < 2.6 && along > 2 && along < 4.5 && v > 11) { c.vy = v * .36; c.y = .1; if (c === P.car) { c.airT = 0; c.ramp = n; } }
  });
  if (c.y > 0) {
    c.vy -= 16 * dt; c.y = Math.max(0, c.y + c.vy * dt); c.airT += dt;
    if (!c.y) { c.vy = 0; if (c === P.car) { shake = .7; const first = !save.jumps.includes(c.ramp), pay = Math.round(c.airT * 100) * (first ? 3 : 1); if (c.airT > .6) { cash(pay); banner(first ? 'Unique jump' : 'Nice air', `${c.airT.toFixed(1)}s · +$${pay}`, '#ffb347', 2); if (first) save.jumps.push(c.ramp); } } }
  }
  c.mesh.position.y = c.y; if (c.y > .05) c.mesh.rotation.x = clamp(-c.vy * .025, -.35, .35);
};
const _exitCar = exitCar;
exitCar = force => {
  const c = P.car; if (c && c.def.boat && !force) {
    if (Math.abs(c.x - roadAt(4)) > 13 && c.z < SEA_Z - 2) return banner('', 'Pull up to the pier or shore to get out', '#ffb347', 1.4);
    c.driver = null; P.car = null; P.mesh.visible = true; P.x = roadAt(4); P.z = clamp(c.z, -EDGE - 58, -EDGE + 4); return;
  }
  _exitCar(force); if (c && c.def.boat && force) { P.x = roadAt(4); P.z = -EDGE - 20; }
};

/* ================= taxi fares ================= */
let fare = null;
function newFare() { const i = Math.random() * N | 0, j = Math.random() * N | 0, p = { x: roadAt(i), z: blockC(j) }; if (dist(p, P) < 60) return newFare(); return p; }
function taxiJob() {
  if (fare) { fare = null; return banner('', 'Off duty', '#ffb347', 1.4); }
  if (!P.car || P.car.type !== 'taxi' || M) return banner('', M ? 'Finish the job first' : 'Get in a yellow cab to work fares', '#ffb347', 1.8);
  fare = { at: newFare(), loaded: false, t: 0 }; say('Cab radio', 'Got a pickup for you. Marked on your map.');
}
function updateFare(dt) {
  if (!fare) return;
  if (!P.car || P.car.type !== 'taxi' || M) { fare = null; return; }
  if (fare.loaded && (fare.t -= dt) <= 0) { fare = null; return banner('Fare bailed', 'Too slow', '#ff5a5a', 2); }
  if (dist(P, fare.at) < 9 && Math.abs(speedOf(P.car)) < 3) {
    if (!fare.loaded) { fare.at = newFare(); fare.loaded = true; fare.from = dist(P, fare.at); fare.t = 12 + fare.from / 9; say('Passenger', pick(['Step on it, I am late.', 'Smooth ride, please.', 'Don’t ask what is in the bag.'])); }
    else { const pay = Math.round(40 + fare.from * .8 + fare.t * 3); cash(pay); save.fares++; banner('Fare complete', '+$' + pay, '#8ff0a4', 2); fare = { at: newFare(), loaded: false, t: 0 }; }
  }
}
const cab = makeCar('taxi', PLACES.garage.x - 16, PLACES.garage.z + 8, 0); cab.keep = true;
makeCar('muscle', blockC(3), blockC(4) - 2, Math.PI / 2).keep = true;

/* ================= map: waypoint and road route ================= */
function target() { if (M) { const s = M.steps[M.step]; return s.at || null; } if (fare) return fare.at; return waypoint.on ? waypoint : null; }
function route() {
  const t = target(); if (!t) return null;
  const n = v => roadAt(clamp(Math.round((v + HALF) / CELL), 0, N));
  return [{ x: P.x, z: P.z }, { x: n(P.x), z: n(P.z) }, { x: n(t.x), z: n(P.z) }, { x: n(t.x), z: n(t.z) }, { x: t.x, z: t.z }];
}
$('bigmap').addEventListener('pointerdown', e => {
  const r = $('bigmap').getBoundingClientRect(), view = XW * 2 + 40, x = ((e.clientX - r.left) / r.width - .5) * view, z = ((e.clientY - r.top) / r.height - .5) * view;
  if (waypoint.on && Math.hypot(x - waypoint.x, z - waypoint.z) < 30) waypoint.on = false; else Object.assign(waypoint, { on: true, x: clamp(x, -XW + 4, XW - 4), z: clamp(z, -HALF, HALF) });
});
drawMap = (g, size, view, cx, cz, rot, clampR) => {
  const s = size / view, cos = Math.cos(rot), sin = Math.sin(rot);
  const to = (x, z) => { const dx = (x - cx) * s, dz = (z - cz) * s; return [size / 2 + dx * cos - dz * sin, size / 2 + dx * sin + dz * cos]; };
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, size, size);
  g.save(); g.translate(size / 2, size / 2); g.rotate(rot); g.scale(s, s); g.translate(-cx, -cz); drawCity(g, s); g.restore();
  const path = route();
  if (path) { g.strokeStyle = '#c99bff'; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); path.forEach((p, i) => { const [x, y] = to(p.x, p.z); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); }
  const blip = (i, x, z, sz, pin) => { let [px, py] = to(x, z); const dx = px - size / 2, dy = py - size / 2, d = Math.hypot(dx, dy); if (clampR && d > clampR) { if (!pin) return; px = size / 2 + dx * clampR / d; py = size / 2 + dy * clampR / d; } g.drawImage(Sprites.get('blip', 1, i), px - sz / 2, py - sz / 2, sz, sz); };
  const ICON = { J: 0, P: 1, G: 2, '+': 3, '★': 4, $: 5 };
  for (const [k, p] of Object.entries(PLACES)) blip(ICON[p.icon] ?? 4, p.x, p.z, k === 'garage' ? 34 : 28, k === 'garage');   /* an unknown icon falls back to a star, so one bad place never stops the map */
  if (M) { const step = M.steps[M.step]; if (step.at) blip(6, step.at.x, step.at.z, 36, true); }
  if (fare) blip(6, fare.at.x, fare.at.z, 36, true);
  if (waypoint.on) blip(8, waypoint.x, waypoint.z, 32, true);
  blip(7, boat.x, boat.z, 24);
  for (const c of cars) if (c.keep && !c.dead && c !== P.car && (c.def.bike || c.def.air)) blip(c.def.air ? 10 : 9, c.x, c.z, 24);
  const dot = (x, z, c) => { const [px, py] = to(x, z); circ2(g, px, py, 7, c); };
  if (M) for (const p of M.enemies) if (!p.dead) dot(p.x, p.z, '#ff3b3b');
  if (event) dot(event.p.x, event.p.z, '#ff9a3c');
  for (const c of cars) if (c.type === 'police' && c.ai) dot(c.x, c.z, performance.now() % 400 < 200 ? '#ff4040' : '#5080ff');
  const other = crewState[1 - save.who]; if (other) dot(other.x, other.z, save.who ? '#ff5d8f' : '#3fe0c5');
  const [px, py] = to(P.x, P.z);
  g.translate(px, py); g.rotate(rot + Math.PI - P.yaw); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, -14); g.lineTo(10, 12); g.lineTo(0, 6); g.lineTo(-10, 12); g.closePath(); g.stroke(); g.fill(); g.setTransform(1, 0, 0, 1, 0, 0);
};
function circ2(g, x, y, r, c) { g.fillStyle = c; g.strokeStyle = '#000'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.fill(); }

/* ================= phone ================= */
const screenList = (id, items) => { const l = $(id); l.innerHTML = ''; for (const [label, fn, main] of items) { const b = document.createElement('button'); b.textContent = label; if (main) b.className = 'main'; b.onclick = fn; l.appendChild(b); } };
function openPhone() {
  if (state !== 'play') return; state = 'phone'; firing = false; unread = 0; if (document.pointerLockElement) document.exitPointerLock();
  $('feed').innerHTML = save.posts.map(([w, t, at]) => `<div class="post"><img alt="" src="${Sprites.url('portrait', [...w].reduce((s, c) => s + c.charCodeAt(0), 0))}"><span><b>${w}</b> <small>${at}</small><br>${t}</span></div>`).join('') || '<p>No posts yet. Cause something.</p>';
  $('bank').textContent = `$${save.money.toLocaleString()} · ${save.biz.length}/3 businesses · ${save.jumps.length}/4 jumps · ${save.fares} fares`;
  screenList('phonelist', [
    ['Close', closePhone, true],
    ['Call Juno for a tip', () => { closePhone(); say('Juno', pick(['Buy a business. Money that shows up while you sleep is the best kind.', 'Hit the orange ramps fast. People pay to see that.', 'Yellow cab, press T, honest money.', 'Three stars brings roadblocks. Four brings the chopper.', 'Press Tab to let Mara take a turn.', 'There is a jet boat at the north pier.'])); }],
    ['Cab to waypoint: $25', () => { if (!waypoint.on || wanted || M || P.car || save.money < 25) return void ($('bank').textContent = 'Needs: a waypoint, $25, on foot, no heat, no active job.'); cash(-25); P.x = waypoint.x; P.z = waypoint.z; collide(P, 1); waypoint.on = false; closePhone(); }],
  ]);
  show('phone');
}
function closePhone() { state = 'play'; show(null); lock(); }

/* ================= sprite lab ================= */
let labSeed = 1, labFrom = 'title';
function drawLab() {
  Sprites.forget();
  const g = $('labgrid'); g.innerHTML = '';
  for (const kind of Sprites.kinds) {
    if (kind === 'soft') continue;
    const h = document.createElement('h3'); h.textContent = kind; g.appendChild(h);
    const row = document.createElement('div'); row.className = 'sprites';
    const variants = kind === 'weapon' ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : kind === 'blip' ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : kind === 'pickup' ? [0, 1, 2, 3] : null;
    for (let i = 0; i < (variants ? variants.length : 8); i++) { const src = Sprites.get(kind, variants ? 1 : labSeed + i, variants ? variants[i] : undefined), c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); c.style.width = src.width / 2 + 'px'; c.title = variants ? `${kind} ${i}` : `${kind} seed ${labSeed + i}`; row.appendChild(c); }
    g.appendChild(row);
  }
  $('labseed').textContent = `Seeds ${labSeed} to ${labSeed + 7}`;
}
function openLab(from) { labFrom = from; drawLab(); show('lab'); }
$('labroll').onclick = () => { labSeed = 5000 + (Math.random() * 90000 | 0); drawLab(); };
$('labback').onclick = () => show(labFrom);
$('lab1').onclick = () => openLab('title');
$('lab2').onclick = () => openLab('pause');

/* ================= input, prompts, HUD ================= */
const _action = action;
action = code => {
  if (state === 'phone') { if (code === 'KeyT' || code === 'Escape' || code === 'ArrowUp') closePhone(); return; }
  if (state === 'play') {
    if (code === 'Tab') return switchCrew();
    if (code === 'KeyT') return openPhone();
    if (code === 'KeyG') return taxiJob();
    if (code === 'KeyX') { if (focus > .15 && (save.who === 0 ? P.car : !P.car)) focusOn = !focusOn; else banner('', save.who ? 'Dead Calm works on foot' : 'Slipstream works while driving', '#c99bff', 1.6); return; }
    if (code === 'KeyR' && !P.car) return reload();
    if (code === 'Digit5') { if (save.owned[4]) P.weapon = 4; return; }
    if (code === 'KeyQ') { do P.weapon = (P.weapon + 1) % 5; while (!save.owned[P.weapon]); return; }
    const b = nearBiz();
    if ((code === 'KeyE' || code === 'KeyF') && !P.car && b >= 0 && !save.biz.includes(b)) {
      if (save.money < BIZ[b].cost) return banner('', `${BIZ[b].name} costs $${BIZ[b].cost}`, '#ffb347', 1.8);
      cash(-BIZ[b].cost); save.biz.push(b); persist(); banner(BIZ[b].name, `Yours. Pays $${BIZ[b].pay} every hour`, '#8ff0a4'); post('CalderBiz', `${BIZ[b].name} has a new owner.`); return;
    }
  }
  _action(code);
};
addEventListener('keydown', e => { if (e.code === 'Tab' && state === 'play') e.preventDefault(); });
let hudSig = '';
const _updateHud = updateHud;
updateHud = dt => {
  _updateHud(dt);
  const w = P.weapon, sig = [save.who, w, clip[w], save.ammo[w], reloading > 0, unread].join();
  if (sig !== hudSig) {
    hudSig = sig; const loaded = Math.min(clip[w], save.ammo[w]);
    $('face').src = Sprites.url('portrait', CREW[save.who].face); $('gunicon').src = Sprites.url('weapon', 1, w);
    $('wpn').textContent = WEAPONS[w].name + (w ? `  ${reloading > 0 ? '··' : loaded} / ${save.ammo[w] - loaded}` : '');
    $('whoname').textContent = CREW[save.who].name + (unread ? ` · ${unread} new` : '');
  }
  $('focus').style.width = focus * 100 + '%';
  hitT -= dt; $('hit').style.opacity = hitT > 0 ? 1 : 0;
  let extra = '';
  const b = nearBiz(); if (!P.car && b >= 0) extra = save.biz.includes(b) ? `${BIZ[b].name}: yours` : `${TOUCH ? 'CAR' : 'E'}: buy ${BIZ[b].name} $${BIZ[b].cost}`;
  if (P.car && P.car.type === 'taxi' && !fare) extra = `${TOUCH ? 'CAB JOB' : 'G'}: work fares`;
  if (extra) $('prompt').textContent = extra;
  if (fare) $('obj').innerHTML = objSig = `<small>Cab fare</small>${fare.loaded ? 'Drop off your passenger · ' + Math.ceil(fare.t) + 's' : 'Pick up the passenger'}`;
};

/* ================= ambience: sea wash ================= */
let ambT = 0;
function ambience(dt) {
  if (state !== 'play') return;
  if ((ambT -= dt) <= 0) { ambT = .45; const sea = clamp((Math.abs(P.z) - HALF + 90) / 90, 0, 1); if (Math.random() < .03 && sea > .3 && !P.car) Audio_.tone(1700, .18, .05, 'triangle'); }
}

/* ================= per-frame glue ================= */
const _tick = tick;
tick = rawDt => {
  const dt = rawDt * timeScale(rawDt);
  _tick(dt);
  if (state === 'play' || state === 'down') {
    if (reloading > 0 && (reloading -= dt) <= 0) { if (reloadW) clip[reloadW] = Math.min(MAG[reloadW], save.ammo[reloadW]); reloadW = 0; }
    if (P.weapon !== reloadW) { reloading = 0; reloadW = 0; }
    runDaemons(dt); updateHeli(dt); updateFare(dt); ambience(dt);
    if (save.who === 1 && wanted && unseen > 0) unseen += dt * .5;            /* Mara slips away faster */
    
    for (const p of peds) if (p.thief && !p.dead) { const a = Math.atan2(p.x - P.x, p.z - P.z), d = dist(p, P); p.speed = d < 45 ? 6.2 : 2; if (d < 45) { p.x += Math.sin(a) * 4.4 * dt; p.z += Math.cos(a) * 4.4 * dt; collide(p, .4); } }
    camera.fov = lerp(camera.fov, 68 + (P.car ? Math.abs(speedOf(P.car)) * .35 : 0) - (focusOn ? 8 : 0) - aimAmt * (WEAPONS[P.weapon].scope ? 50 : 20) + (move.sprinting ? 7 : 0), Math.min(1, rawDt * 9)); camera.updateProjectionMatrix();
  }
  updateRain(rawDt);
};

/* feature modules (MODULES in build.py) are inserted here */
if (save.mission > 0 || save.money !== 40) $('go').textContent = 'Continue';
for (let i = 0; i < 14; i++) spawnTraffic(true);
for (let i = 0; i < 34; i++) spawnPed(true);
/* a car waiting outside the garage, and a few parked ones */
makeCar('hatch', PLACES.garage.x + 14, PLACES.garage.z - 3, 0, 0xf2792e).keep = true;
[[1, 6, 'sport'], [4, 2, 'truck'], [6, 6, 'sedan']].forEach(([i, j, t]) => makeCar(t, blockC(i), blockC(j), Math.PI / 2).keep = true);
updateSky();
window.GAME = { ...hooks11, ...hooks12, ...hooks13, ...hooks14, ...hooks15, colliders, flowCars, trains, stations, HM, FURN, placePiece, openHome, board, slides, get level() { return floorNo; }, get shown() { return shown; }, scene, halls, crowd, music, batched, gov, rig, clockSet: v => clock = v, offerSide, openMusic, addSongs, moodNow, units, swim, visit, beachfolk, travel, openWeapons, density: () => density, info: () => renderer.info.render, aim: (x, z, pitch = .06) => { camYaw = Math.atan2(x - P.x, z - P.z); camPitch = pitch; lookIdle = 0; }, hold: v => { firing = v; fired = false; }, crews, win, kernel, scars, scar, mapOpen: () => mapOpen, groups, spots, match, venues, panes, carsOf: () => cars, cast, bullet, places: PLACES, fire: () => attack(), look, get mate() { return mate; }, makeCar: (...a) => makeCar(...a), damageAt, repair, explode: c => explode(c), sparks, Daemons, Sprites, weather, boat, waypoint, P, cars, peds, tick, action, keys, enterCar, get state() { return state; }, get mission() { return M; }, get wanted() { return wanted; }, setWanted, save: () => save };
requestAnimationFrame(frame);

})();
