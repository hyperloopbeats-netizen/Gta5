/* ================================================================================
   ENGINE 2: reflections, sparks, vehicle damage, motorcycle + helicopter
   ================================================================================ */
/* older versions wrote 'low' here by themselves after a few slow seconds; give those saves live reflections back once */
if (save.gfxV !== 2) { save.gfx = 'high'; save.gfxV = 2; }
if (save.gfx !== 'low') save.gfx = 'high';
/* the frame-rate watch can turn live reflections off for this session only; the saved choice stays the player's */
let gfxAutoLow = false;
const high = () => save.gfx === 'high' && !gfxAutoLow;

/* ---------- reflections 1: image-based sky lighting that follows the clock ---------- */
const pmrem = new T.PMREMGenerator(renderer);
const envScene = new T.Scene();
const envU = { top: { value: new T.Color() }, hor: { value: new T.Color() }, low: { value: new T.Color(0x3b3a40) }, sunDir: { value: new T.Vector3(0, 1, 0) }, sunCol: { value: new T.Color() } };
envScene.add(new T.Mesh(new T.SphereGeometry(100, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: envU,
  vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform vec3 top,hor,low,sunDir,sunCol;varying vec3 vP;void main(){vec3 d=normalize(vP);vec3 c=d.y>0.?mix(hor,top,pow(d.y,.55)):mix(hor*.6,low,pow(-d.y,.35));float s=max(dot(d,sunDir),0.);c+=sunCol*(pow(s,400.)*14.+pow(s,12.)*.35);gl_FragColor=vec4(c,1.);}' })));
const envGlow = [];
for (let i = 0; i < 26; i++) {
  const a = i / 26 * Math.PI * 2, h = 6 + (i * 37 % 17), m = new T.MeshBasicMaterial({ color: 0x30343e });
  const b = new T.Mesh(BOX, m); b.scale.set(9, h, 4); b.position.set(Math.cos(a) * 55, h / 2 - 2, Math.sin(a) * 55); b.lookAt(0, b.position.y, 0); envScene.add(b);
  const col = [0xff5d8f, 0x3fe0c5, 0xffb347, 0xffe2a8][i % 4], g = new T.Mesh(BOX, new T.MeshBasicMaterial({ color: col }));
  g.scale.set(6, .7, .3); g.position.set(Math.cos(a) * 52, 2 + i % 5 * 1.7, Math.sin(a) * 52); g.lookAt(0, g.position.y, 0); envScene.add(g); envGlow.push([g.material, col]);
}
let envRT = null, envKey = '';
function refreshEnv() {
  const h = clock / 60, el = Math.sin((h - 6) / 12 * Math.PI), dark = 1 - clamp(el * 2.5 + .25, 0, 1);
  const key = Math.round(clock / 20) + ':' + Math.round(weather.rain * 4);
  if (key === envKey) return; envKey = key;
  envU.top.value.copy(scene.background).multiplyScalar(.75); envU.hor.value.copy(scene.background).lerp(new T.Color(0xffffff), .25 * (1 - dark));
  envU.sunDir.value.copy(sun.position).sub(sun.target.position).normalize(); envU.sunCol.value.copy(sun.color).multiplyScalar((1 - weather.rain * .8) * (dark > .8 ? .25 : 1));
  for (const [m, c] of envGlow) m.color.setHex(c).multiplyScalar(.15 + dark * 2.4);
  const next = pmrem.fromScene(envScene, .02); if (envRT) envRT.dispose(); envRT = next; scene.environment = envRT.texture;
}
daemon('environment', 0, () => { refreshEnv(); hemi.intensity *= .7; scene.environmentIntensity = .6; });

/* ---------- reflections 2: a live cube probe on the car you are driving ---------- */
const cubeRT = new T.WebGLCubeRenderTarget(TOUCH ? 64 : 128, { type: TARGET_TYPE });
const cubeCam = new T.CubeCamera(.6, 420, cubeRT); scene.add(cubeCam);
const probeGlass = glassM.clone(); probeGlass.roughness = .03; probeGlass.metalness = .9;
let probeCar = null, probeFace = 0, probeReady = false, probeTick = 0;
const roadMat = wetMats[wetMats.length - 1];
function setEnv(m, tex, k) { if (m.envMap === tex) return; m.envMap = tex; m.envMapIntensity = k; m.needsUpdate = true; }
function probeAttach(c) {
  if (probeCar === c) return;
  if (probeCar && !probeCar.gone) { probeCar.body.envMap = null; probeCar.body.needsUpdate = true; probeCar.body.metalness = .35; probeCar.body.roughness = .35 + (probeCar.dm ? probeCar.dm.wear * .5 : 0); if (probeCar.cabMesh && probeCar.cabMesh.material === probeGlass) probeCar.cabMesh.material = glassM; }
  probeCar = c;
  if (!c) { setEnv(roadMat, null, 1); setEnv(probeGlass, null, 1); return; }
  setEnv(c.body, cubeRT.texture, 2.2); c.body.metalness = .62; c.body.roughness = .18 + (c.dm ? c.dm.wear * .6 : 0);
  if (c.cabMesh && c.cabMesh.material === glassM) c.cabMesh.material = probeGlass;
  setEnv(probeGlass, cubeRT.texture, 1.6); setEnv(roadMat, cubeRT.texture, 1.8);
}
function renderProbe() {
  const c = high() && P.car && state !== 'title' ? P.car : null;
  if (!c) { probeAttach(null); return; }
  cubeCam.position.set(c.x, (c.y || 0) + 1.5, c.z);
  const vis = c.mesh.visible; c.mesh.visible = false;
  const au = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
  if (!probeReady) { cubeCam.update(renderer, scene); cubeRT.texture.needsPMREMUpdate = true; probeReady = true; }
  else if (!TOUCH || (probeTick++ & 1)) {
    cubeCam.updateMatrixWorld(true);
    const prev = renderer.getRenderTarget(); renderer.setRenderTarget(cubeRT, probeFace); renderer.render(scene, cubeCam.children[probeFace]); renderer.setRenderTarget(prev);
    if (++probeFace > 5) { probeFace = 0; cubeRT.texture.needsPMREMUpdate = true; }
  }
  renderer.shadowMap.autoUpdate = au; c.mesh.visible = vis;
  probeAttach(c);
}

/* ---------- reflections 3: moving water ---------- */
const seaN = canvasTex(256, 256, (g, w) => {
  const img = g.createImageData(w, w), H = (x, y) => Math.sin((x * 3 + y) / w * 6.2832) + Math.sin((y * 5 - x * 2) / w * 6.2832) * .6 + Math.sin((x * 7 + y * 6) / w * 6.2832) * .3;
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, dx = H(x + 1, y) - H(x - 1, y), dy = H(x, y + 1) - H(x, y - 1); img.data.set([128 - dx * 500, 128 - dy * 500, 255, 255], i); }
  g.putImageData(img, 0, 0);
});
seaN.colorSpace = T.NoColorSpace; seaN.repeat.set(70, 70);
Object.assign(sea.material, { normalMap: seaN, roughness: .07, metalness: .65 }); sea.material.normalScale.set(.5, .5); sea.material.needsUpdate = true;

/* ---------- sparks: one pooled buffer, streaks + glowing heads ---------- */
const SPN = 1500, spPos = new Float32Array(SPN * 6), spCol = new Float32Array(SPN * 6), spHead = new Float32Array(SPN * 3);
const spk = Array.from({ length: SPN }, () => ({ x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, t: 0, max: 1 }));
for (let i = 0; i < SPN; i++) spPos[i * 6 + 1] = spPos[i * 6 + 4] = spHead[i * 3 + 1] = -999;
const attr = a => new T.BufferAttribute(a, 3).setUsage(T.DynamicDrawUsage);
const spG = new T.BufferGeometry(); spG.setAttribute('position', attr(spPos)); spG.setAttribute('color', attr(spCol));
const spH = new T.BufferGeometry(); spH.setAttribute('position', attr(spHead)); spH.setAttribute('color', attr(new Float32Array(SPN * 3).fill(1)));
const spLines = new T.LineSegments(spG, new T.LineBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
const spDots = new T.Points(spH, new T.PointsMaterial({ map: Sprites.tex('flare', 1), color: 0xffb860, size: .34, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
spLines.frustumCulled = spDots.frustumCulled = false; scene.add(spLines, spDots);
let spNext = 0, spLive = 0;
function sparks(x, y, z, n, dx = 0, dz = 0, power = 7) {
  if (Math.hypot(x - P.x, z - P.z) > 120) return;
  if (!high()) n = Math.ceil(n / 2);
  for (let i = 0; i < n; i++) {
    const s = spk[spNext]; spNext = (spNext + 1) % SPN;
    s.x = x; s.y = y; s.z = z; s.vx = dx * rand(.3, 1) + rand(-power, power) * .55; s.vz = dz * rand(.3, 1) + rand(-power, power) * .55; s.vy = rand(.5, power); s.t = s.max = rand(.3, 1);
  }
  spLive = 1.2;
}
function updateSparks(dt) {
  if (spLive <= 0) return; spLive -= dt;
  for (let i = 0; i < SPN; i++) {
    const s = spk[i], j = i * 6;
    if (s.t <= 0) continue;
    s.t -= dt; s.vy -= 20 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
    if (s.y < .04) { s.y = .04; s.vy = -s.vy * .45; s.vx *= .7; s.vz *= .7; }
    if (s.t <= 0) s.y = -999;
    const k = Math.max(0, s.t / s.max), tail = .035;
    spPos[j] = s.x; spPos[j + 1] = s.y; spPos[j + 2] = s.z; spPos[j + 3] = s.x - s.vx * tail; spPos[j + 4] = s.y - s.vy * tail; spPos[j + 5] = s.z - s.vz * tail;
    spCol[j] = 1; spCol[j + 1] = .25 + k * .75; spCol[j + 2] = k * k * .8; spCol[j + 3] = k; spCol[j + 4] = k * .25; spCol[j + 5] = 0;
    spHead[i * 3] = s.x; spHead[i * 3 + 1] = s.y; spHead[i * 3 + 2] = s.z;
  }
  spG.attributes.position.needsUpdate = spG.attributes.color.needsUpdate = spH.attributes.position.needsUpdate = true;
}
/* one light that is always present, so flashes never force a shader rebuild */
const flash = new T.PointLight(0xffa050, 0, 26, 1.8); scene.add(flash);
function flashAt(x, y, z, power) { if (Math.hypot(x - P.x, z - P.z) > 90 || power < flash.intensity) return; flash.position.set(x, y + .6, z); flash.intensity = power; }

/* soft billboard smoke and fire in place of cubes */
const sprMat = (seed, o) => new T.SpriteMaterial(Object.assign({ map: Sprites.tex('smoke', seed), transparent: true, depthWrite: false }, o));
const smokeMats = [1, 2, 3].map(s => sprMat(s, { color: 0x5b606a, opacity: .6 }));
const fireMats = [4, 5, 6].map(s => sprMat(s, { color: 0xff8a20, opacity: .95, blending: T.AdditiveBlending, toneMapped: false }));
const _puff = puff;
puff = (kind, x, y, z, n, spread, size, life, up = 1) => {
  if (kind === 'spark') { sparks(x, y, z, n * 3, 0, 0, spread + 2); return; }
  if (kind !== 'smoke' && kind !== 'fire') return _puff(kind, x, y, z, n, spread, size, life, up);
  for (let i = 0; i < n && parts.length < 260; i++) {
    const m = new T.Sprite(pick(kind === 'smoke' ? smokeMats : fireMats)); m.position.set(x, y, z); m.scale.setScalar(size * rand(1.8, 3.2)); scene.add(m);
    parts.push({ m, vx: rand(-spread, spread), vy: rand(0, spread) * up + up, vz: rand(-spread, spread), t: life * rand(.6, 1.2), g: kind === 'smoke' ? -1 : 2, grow: kind === 'smoke' ? 1.2 : .3 });
  }
};

/* ---------- debris and decals ---------- */
const debris = [];
function throwPiece(m, x, y, z, vx, vy, vz) {
  m.position.set(x, y, z); m.castShadow = true; scene.add(m);
  debris.push({ m, vx, vy, vz, rx: rand(-7, 7), rz: rand(-7, 7), t: 9 });
  if (debris.length > 60) scene.remove(debris.shift().m);
}
function updateDebris(dt) {
  for (let i = debris.length - 1; i >= 0; i--) {
    const d = debris[i], p = d.m.position; d.t -= dt; d.vy -= 18 * dt; p.x += d.vx * dt; p.y += d.vy * dt; p.z += d.vz * dt;
    d.m.rotation.x += d.rx * dt; d.m.rotation.z += d.rz * dt;
    if (p.y < .12) { p.y = .12; if (d.vy < -3) sparks(p.x, .15, p.z, 3, d.vx, d.vz, 3); d.vy = -d.vy * .35; d.vx *= .75; d.vz *= .75; d.rx *= .6; d.rz *= .6; if (Math.abs(d.vy) < .8) { d.vy = 0; d.rx = d.rz = 0; } }
    if (d.t <= 0) { scene.remove(d.m); debris.splice(i, 1); }
  }
}
const decalMat = (kind, seed) => new T.MeshBasicMaterial({ map: Sprites.tex(kind, seed), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
const holeM = decalMat('bullethole', 2), scorchM = decalMat('scorch', 1), decalG = new T.PlaneGeometry(1, 1), scorchG = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const scorches = [];
function scorch(x, z) { const m = new T.Mesh(scorchG, scorchM); m.position.set(x, .045 + scorches.length % 5 * .002, z); m.scale.setScalar(rand(7, 10)); m.rotation.y = rand(7); scene.add(m); scorches.push(m); if (scorches.length > 16) scene.remove(scorches.shift()); }

/* ---------- damage mechanics ---------- */
const crackTex = Sprites.tex('crack', 3).clone(); crackTex.wrapS = crackTex.wrapT = T.RepeatWrapping; crackTex.repeat.set(.55, .55); crackTex.needsUpdate = true;
const crackM = new T.MeshStandardMaterial({ map: crackTex, roughness: .2, metalness: .4 });
const deadLight = mat(0x25272c, { roughness: .4 }), bumperM = mat(0x2a2d34, { roughness: .5, metalness: .6 });
const isCarBody = c => !(c.def.boat || c.def.bike || c.def.air);
function prepare(c) {
  if (c.ready) return c; c.ready = true;
  c.bodyMesh = c.mesh.children.find(o => o.material === c.body && o.geometry.type === 'ExtrudeGeometry') || null;
  c.cabMesh = c.mesh.children.find(o => o.material === glassM && o.geometry.type === 'ExtrudeGeometry') || null;
  if (isCarBody(c)) c.bumpers = [1, -1].map(s => box(c.def.w + .06, .2, .22, bumperM, 0, .56, s * (c.def.l / 2 + .05), c.mesh));
  return c;
}
const dmgOf = c => c.dm || (c.dm = { f: 0, b: 0, l: 0, r: 0, wear: 0, tyres: [false, false, false, false], holes: [], lost: {} });
/* split long edges so a flat panel has vertices to crumple; midpoints are shared, so no cracks */
function tessellate(src, max) {
  const p = src.attributes.position, u = src.attributes.uv, pos = [], uv = [];
  const V = i => [p.getX(i), p.getY(i), p.getZ(i), u.getX(i), u.getY(i)];
  const mid = (a, b) => a.map((v, k) => (v + b[k]) / 2);
  const len = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  const tri = (a, b, c) => {
    const l = [len(a, b), len(b, c), len(c, a)], m = Math.max(...l);
    if (m <= max * max) { for (const v of [a, b, c]) { pos.push(v[0], v[1], v[2]); uv.push(v[3], v[4]); } return; }
    if (m === l[0]) { const d = mid(a, b); tri(a, d, c); tri(d, b, c); }
    else if (m === l[1]) { const d = mid(b, c); tri(a, b, d); tri(a, d, c); }
    else { const d = mid(c, a); tri(a, b, d); tri(d, b, c); }
  };
  for (let i = 0; i < p.count; i += 3) tri(V(i), V(i + 1), V(i + 2));
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function crumple(c, mesh, lx, lz, depth) {
  if (!mesh) return;
  if (!mesh.userData.orig) { mesh.userData.orig = mesh.geometry; mesh.geometry = tessellate(mesh.geometry, .42); }
  const p = mesh.geometry.attributes.position, hw = c.def.w / 2, hl = c.def.l / 2, len = Math.hypot(lx / hw, lz / hl) || 1;
  const nx = -lx / hw / len, nz = -lz / hl / len, R = 1.5;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const w = 1 - Math.hypot(x - lx, z - lz) / R; if (w <= 0) continue;
    const n = hash(x, y, z), k = w * w * depth * (.5 + n);
    x = clamp(x + nx * k, -hw - .1, hw + .1); z = clamp(z + nz * k, -hl - .1, hl + .1); y += (n - .55) * k * .7;
    p.setXYZ(i, x, Math.max(.3, y), z);
  }
  p.needsUpdate = true; mesh.geometry.computeVertexNormals(); mesh.geometry.computeBoundingSphere();
}
const toLocal = (c, x, z) => { const dx = x - c.x, dz = z - c.z, cs = Math.cos(c.yaw), sn = Math.sin(c.yaw); return [dx * cs - dz * sn, dx * sn + dz * cs]; };
const toWorld = (c, lx, lz) => { const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw); return [c.x + lx * cs + lz * sn, c.z - lx * sn + lz * cs]; };
function shedPart(c, name, mesh, m) {
  const dm = c.dm; if (dm.lost[name]) return; dm.lost[name] = true; if (mesh) mesh.visible = false;
  const d = c.def, z = name === 'rear' ? -d.l / 2 : d.l / 2, [x, wz] = toWorld(c, 0, z);
  const piece = new T.Mesh(BOX, m); piece.scale.set(...(name === 'hood' ? [d.w * .85, .08, d.l * .24] : [d.w, .2, .22]));
  throwPiece(piece, x, (c.y || 0) + (name === 'hood' ? 1.4 : .7), wz, c.vx * .7 + rand(-3, 3), rand(4, 8), c.vz * .7 + rand(-3, 3));
  sparks(x, .8, wz, 25, c.vx * .5, c.vz * .5, 8);
}
function blowTyre(c, i) {
  const dm = dmgOf(c); if (dm.tyres[i] || !isCarBody(c)) return; dm.tyres[i] = true;
  const sx = i % 2 ? 1 : -1, sz = i < 2 ? 1 : -1;
  for (const o of c.mesh.children) if ((o.geometry === wheelG || o.geometry === rimG) && Math.sign(o.position.x) === sx && Math.sign(o.position.z) === sz) { o.scale.set(1, .72, .72); o.position.y = .32; }
  if (c === P.car) { banner('', 'Tyre blown', '#ff5a5a', 1.4); Audio_.noise(.4, .5, 800); }
}
/* amount 0..1, at world point (wx,wz) */
function damageAt(c, amount, wx, wz) {
  if (c.gone || c.invincible || amount <= 0) return;
  prepare(c); const dm = dmgOf(c), d = c.def;
  let [lx, lz] = toLocal(c, wx, wz); lx = clamp(lx, -d.w / 2, d.w / 2); lz = clamp(lz, -d.l / 2, d.l / 2);
  const zone = Math.abs(lz) / (d.l / 2) > Math.abs(lx) / (d.w / 2) ? (lz > 0 ? 'f' : 'b') : (lx > 0 ? 'l' : 'r');
  dm[zone] = Math.min(1, dm[zone] + amount); dm.wear = Math.min(1, (dm.f + dm.b + dm.l + dm.r) / 2.2);
  if (!isCarBody(c)) return;
  crumple(c, c.bodyMesh, lx, lz, amount * .9); crumple(c, c.cabMesh, lx, lz, amount * .35);
  c.body.roughness = (probeCar === c ? .18 : .35) + dm.wear * .55;
  if (dm.f > .3 || dm.b > .3) for (const o of c.mesh.children) if ((o.material === headM && dm.f > .3 && o.position.z > d.l / 2 - .3) || (o.material === tailM && dm.b > .3 && o.position.z < 0)) { o.userData.lit = o.material; o.material = deadLight; }
  if (c.cabMesh && Math.max(dm.f, dm.l, dm.r, dm.b) > .45) c.cabMesh.material = crackM;
  if (dm.f > .5) shedPart(c, 'front', c.bumpers[0], bumperM);
  if (dm.b > .5) shedPart(c, 'rear', c.bumpers[1], bumperM);
  if (dm.f > .75) shedPart(c, 'hood', null, c.body.clone());
  const wheel = (lz > 0 ? 0 : 2) + (lx > 0 ? 1 : 0);
  if (amount > .3 && Math.random() < .25) blowTyre(c, wheel);
}
/* collisions call this with closing speed and contact point */
let pendingEject = 0;
function impact(c, v, wx, wz) {
  if (v < 4) return;
  const y = (c.y || 0) + .7;
  sparks(wx, y, wz, Math.min(90, v * 4) | 0, c.vx * .5, c.vz * .5, 4 + v * .3);
  if (v > 14) flashAt(wx, y, wz, v * 2);
  damageAt(c, clamp((v - 5) / 28, 0, .6), wx, wz);
  if (c === P.car && c.def.bike && v > 13) pendingEject = v;
}
function repair(c) {
  if (!c.ready) return;
  for (const m of [c.bodyMesh, c.cabMesh]) if (m && m.userData.orig) { m.geometry.dispose(); m.geometry = m.userData.orig; delete m.userData.orig; }
  if (c.cabMesh) c.cabMesh.material = probeCar === c ? probeGlass : glassM;
  for (const o of c.mesh.children) { if (o.userData.lit) { o.material = o.userData.lit; delete o.userData.lit; } if (o.geometry === wheelG || o.geometry === rimG) { o.scale.set(1, 1, 1); o.position.y = .42; } }
  for (const b of c.bumpers || []) b.visible = true;
  if (c.dm) for (const h of c.dm.holes) c.mesh.remove(h);
  c.dm = null; c.body.roughness = probeCar === c ? .18 : .35;
}
function bulletHole(c, wx, y, wz) {
  if (!isCarBody(c)) return;
  const d = c.def, dm = dmgOf(c); let [lx, lz] = toLocal(c, wx, wz);
  const m = new T.Mesh(decalG, holeM); m.scale.setScalar(rand(.18, .28));
  const h = clamp(y, .6, .4 + d.h);
  if (Math.abs(lx) / d.w > Math.abs(lz) / d.l) { const s = Math.sign(lx) || 1; m.position.set(s * (d.w / 2 + .09), h, clamp(lz, -d.l * .4, d.l * .4)); m.rotation.y = s * Math.PI / 2; }
  else { const s = Math.sign(lz) || 1; m.position.set(clamp(lx, -d.w * .4, d.w * .4), h, s * (d.l / 2 + .2)); m.rotation.y = s > 0 ? 0 : Math.PI; }
  c.mesh.add(m); dm.holes.push(m); if (dm.holes.length > 14) c.mesh.remove(dm.holes.shift());
}
function shot(c, end) {
  prepare(c); damageAt(c, .06, end.x, end.z); bulletHole(c, end.x, end.y, end.z);
  sparks(end.x, end.y, end.z, 16, -c.vx * .2, -c.vz * .2, 5); flashAt(end.x, end.y, end.z, 8);
  const [lx, lz] = toLocal(c, end.x, end.z);
  if (end.y < 1 && Math.abs(lz) > c.def.l * .18 && Math.random() < .3) blowTyre(c, (lz > 0 ? 0 : 2) + (lx > 0 ? 1 : 0));
}
const _explode = explode;
explode = c => {
  prepare(c); const y = c.y || 0;
  if (isCarBody(c)) for (const [lx, lz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const [x, z] = toWorld(c, lx * c.def.w / 2, lz * c.def.l / 2); damageAt(c, .7, x, z); }
  for (const o of cars) if (o !== c && !o.gone && dist(c, o) < 9) damageAt(o, .3, (c.x + o.x) / 2, (c.z + o.z) / 2);
  for (let i = 0; i < 10; i++) { const m = new T.Mesh(BOX, i % 3 ? c.body.clone() : tyreM); m.scale.set(rand(.2, .9), rand(.08, .25), rand(.2, .9)); throwPiece(m, c.x, y + 1, c.z, rand(-9, 9), rand(5, 14), rand(-9, 9)); }
  sparks(c.x, y + 1, c.z, 220, 0, 0, 16); flashAt(c.x, y + 1, c.z, 260); if (y < 1) scorch(c.x, c.z);
  _explode(c);
};
const _removeCar = removeCar;
removeCar = c => {
  if (probeCar === c) probeAttach(null);
  for (const m of [c.bodyMesh, c.cabMesh]) if (m && m.userData.orig) m.geometry.dispose();
  _removeCar(c);
};
{ const respray = SHOPS.paint[0]; const fn = respray[2]; respray[2] = () => { fn(); if (P.car) repair(P.car); }; }

/* ---------- two new transport models ---------- */
TYPES.bike = { name: 'Kestrel 600', w: .9, l: 2.3, h: .6, cab: [.5, .1, .5, 0], max: 52, acc: 27, grip: 9.5, hp: 70, bike: true };
TYPES.heli = { name: 'Dragonfly heli', w: 2.2, l: 4.6, h: 1.4, cab: [1.8, .8, 1.6, .6], max: 36, acc: 15, grip: 1.4, hp: 160, air: true };
const chrome = mat(0xd5dae2, { metalness: .95, roughness: .18 }), dark = mat(0x14151a, { roughness: .6 });
const tube = (r1, r2, len, m, x, y, z, parent, rx = 0, rz = 0) => { const o = new T.Mesh(new T.CylinderGeometry(r1, r2, len, 10), m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = true; parent.add(o); return o; };
const tyreT = new T.TorusGeometry(.33, .12, 8, 20).rotateY(Math.PI / 2);
function buildBike(c) {
  const g = c.mesh, front = new T.Group(); front.position.set(0, 0, .82); g.add(front); c.front = front; c.wheels = [];
  for (const [p, z] of [[front, 0], [g, -.82]]) {
    const w = new T.Group(); w.position.set(0, .45, z); p.add(w); c.wheels.push(w);
    const t = new T.Mesh(tyreT, tyreM); t.castShadow = true; w.add(t);
    box(.05, .5, .05, chrome, 0, 0, 0, w); box(.05, .05, .5, chrome, 0, 0, 0, w);
  }
  for (const s of [-.13, .13]) tube(.035, .035, .85, chrome, s, .82, -.12, front, -.42);
  box(.72, .05, .05, dark, 0, 1.22, -.3, front); box(.24, .18, .14, headM, 0, 1.05, -.1, front); box(.2, .05, .5, c.body, 0, .86, 0, front);
  box(.36, .32, .66, c.body, 0, .9, .18, g); box(.3, .1, .62, dark, 0, .97, -.4, g); box(.26, .18, .5, c.body, 0, .9, -.82, g);
  box(.34, .34, .52, bumperM, 0, .52, .02, g); box(.14, .08, .06, tailM, 0, .93, -1.09, g);
  tube(.08, .1, .95, chrome, .22, .5, -.6, g, Math.PI / 2 - .12); box(.5, .05, .06, chrome, 0, .42, -.05, g);
  g.rotation.order = 'YXZ';
}
function buildHeli(c) {
  const g = c.mesh, ball = (r, sx, sy, sz, m, y, z) => { const o = new T.Mesh(new T.SphereGeometry(r, 18, 12), m); o.scale.set(sx, sy, sz); o.position.set(0, y, z); o.castShadow = true; g.add(o); return o; };
  ball(1, 1.05, .95, 1.55, c.body, 1.45, 0); c.cabMesh = ball(1, .93, .82, 1.02, glassM, 1.55, .72);
  tube(.34, .13, 3, c.body, 0, 1.65, -2.6, g, Math.PI / 2); box(.08, 1, .55, c.body, 0, 2.1, -4, g); box(1.5, .07, .4, c.body, 0, 1.65, -3.6, g);
  c.tail = new T.Group(); c.tail.position.set(.14, 1.9, -4); g.add(c.tail); box(.04, 1.3, .12, dark, 0, 0, 0, c.tail); box(.04, .12, 1.3, dark, 0, 0, 0, c.tail);
  tube(.1, .1, .55, chrome, 0, 2.55, 0, g); c.rotor = new T.Group(); c.rotor.position.y = 2.85; g.add(c.rotor);
  box(8.6, .05, .3, dark, 0, 0, 0, c.rotor); box(.3, .05, 8.6, dark, 0, 0, 0, c.rotor); box(.4, .14, .4, chrome, 0, 0, 0, c.rotor);
  for (const s of [-1, 1]) { tube(.07, .07, 3.2, chrome, s * .95, .12, .1, g, Math.PI / 2); for (const z of [-.55, .75]) tube(.05, .05, .75, chrome, s * .75, .45, z, g, 0, s * .6); box(.1, .1, .1, s > 0 ? redM : blueM, s * 1.02, 1.3, 0, g); }
  box(2.14, .12, 1.3, cm(0xf2f2f2), 0, 1.25, -.35, g);
  g.rotation.order = 'YXZ';
}
const _makeCar2 = makeCar;
makeCar = (type, ...a) => {
  const c = _makeCar2(type, ...a);
  if (c.def.bike || c.def.air) { c.mesh.clear(); c.ready = true; c.cabMesh = c.bodyMesh = null; c.lights = null; (c.def.bike ? buildBike : buildHeli)(c); }
  else prepare(c);
  return c;
};

/* aircraft / helicopter flight model */
function floorAt(c) {
  let f = 0;
  for (const k of colliders) {
    if (k.h <= f || k.h > (c.y || 0) + 1.0) continue;
    /* ignore thin props/fences/trees so only real roofs & ground act as landing decks */
    if (k.x1 - k.x0 < 3 || k.z1 - k.z0 < 3 || k.h < 2.5) continue;
    if (c.x > k.x0 - .6 && c.x < k.x1 + .6 && c.z > k.z0 - .6 && c.z < k.z1 + .6) f = k.h;
  }
  return f;
}
function fly(c, dt, throttle, steer) {
  const d = c.def, pilot = c === P.car && !c.dead && state === 'play';
  c.y = c.y || 0; c.vy = c.vy || 0;
  const floor = floorAt(c);
  const up = pilot ? (keys.Space ? 1 : 0) - (keys.KeyC ? 1 : 0) : -.6;
  c.spool = lerp(c.spool || 0, pilot ? 1 : 0, Math.min(1, dt * 2.8));
  const liftReady = Math.max(.45, c.spool);
  if (c.dead) {
    c.vy -= 14 * dt;
  } else if (pilot) {
    const targetVy = up !== 0
      ? up * (up > 0 ? 13 : 10) * liftReady
      : (c.y > floor + .35 ? -0.18 : 0);
    c.vy = lerp(c.vy, targetVy, Math.min(1, dt * 4.2));
    /* gently lift off if player pushes forward throttle on the ground */
    if (throttle > .3 && c.y <= floor + .12 && up >= 0) c.vy = Math.max(c.vy, 3.2);
  } else {
    c.vy = lerp(c.vy, c.y - floor < 7 ? -4.2 : -9.5, Math.min(1, dt * 2.6));
  }
  c.y += c.vy * dt;
  if (c.y <= floor) {
    if (c.vy < -9.5) { hurtCar(c, (-c.vy - 9) * 8); sparks(c.x, floor + .2, c.z, 50, 0, 0, 7); }
    c.y = floor; c.vy = Math.max(0, c.vy);
  }
  c.y = Math.min(c.y, 95);
  const air = c.y > floor + .06;
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
  let f = c.vx * fx + c.vz * fz, s = c.vx * fz - c.vz * fx;
  if (pilot && (air || Math.abs(throttle) > .05 || Math.abs(steer) > .05)) {
    const thrMul = air ? 1.15 : .55;
    f += throttle * d.acc * thrMul * dt;
    c.yaw += steer * (air ? 1.95 : 1.2) * dt;
  }
  f = clamp(f - f * (air ? .36 : 3.2) * dt, -18, d.max * 1.1);
  s *= Math.exp(-(air ? Math.max(1.4, d.grip) : 6) * dt);
  c.vx = fx * f + fz * s; c.vz = fz * f - fx * s; c.x += c.vx * dt; c.z += c.vz * dt;
  for (const k of colliders) {
    if (k.h <= c.y + .35) continue;
    const cx = clamp(c.x, k.x0, k.x1), cz = clamp(c.z, k.z0, k.z1), dx = c.x - cx, dz = c.z - cz, q = Math.hypot(dx, dz);
    if (q >= 2.2 || q < 1e-4) continue;
    const nx = dx / q, nz = dz / q, into = c.vx * nx + c.vz * nz; c.x += nx * (2.2 - q); c.z += nz * (2.2 - q);
    if (into < 0) { c.vx -= nx * into * 1.3; c.vz -= nz * into * 1.3; if (-into > 7) { hurtCar(c, (-into - 6.5) * 2.5); impact(c, -into + 3, cx, cz); } }
  }
  c.x = clamp(c.x, -XW - 245, XW + 245); c.z = clamp(c.z, inAirport(c.x, c.z, 3) ? -680 : -EDGE - 40, inSouth(c.x, c.z, 3) ? EDGE + 460 : EDGE + 130);
  c.steer = lerp(c.steer, steer, Math.min(1, dt * 6));
  c.mesh.position.set(c.x, c.y, c.z);
  c.mesh.rotation.set(air ? clamp(f / d.max, -.35, 1) * .22 : 0, c.yaw, air ? -c.steer * .24 : 0);
}

/* damage changes how a car drives; bikes lean */
const _driveCar2 = driveCar;
driveCar = (c, dt, throttle, steer, hb) => {
  if (c.def.air) return fly(c, dt, throttle, steer);
  const d = c.def, keep = [d.max, d.acc, d.grip], dm = c.dm;
  if (dm) {
    const flats = dm.tyres.filter(Boolean).length;
    d.max *= (1 - dm.f * .4) * (1 - flats * .14); d.acc *= 1 - dm.f * .45; d.grip *= 1 - flats * .18;
    if (Math.abs(speedOf(c)) > 4 && !c.ai) steer = clamp(steer + (dm.l - dm.r) * .14 + ((dm.tyres[1] || dm.tyres[3]) - (dm.tyres[0] || dm.tyres[2])) * .2, -1, 1);
  }
  _driveCar2(c, dt, throttle, steer, hb); [d.max, d.acc, d.grip] = keep;
  if (dm && Math.abs(speedOf(c)) > 5) dm.tyres.forEach((flat, i) => { if (flat && Math.random() < dt * 30) { const [x, z] = toWorld(c, (i % 2 ? 1 : -1) * d.w / 2, (i < 2 ? 1 : -1) * d.l * .32); sparks(x, .1, z, 2, -c.vx * .25, -c.vz * .25, 2.5); } });
  if (d.bike) {
    const f = speedOf(c); c.mesh.rotation.z = -c.steer * clamp(f / 16, -1, 1) * .55; c.front.rotation.y = c.steer * .35 * (1 - clamp(Math.abs(f) / 40, 0, .7));
    for (const w of c.wheels) w.rotation.x += f * dt / .45;
  }
};

/* riders, rotors, smoke from wrecked engines, empty helicopters settling */
let chopT = 0, fling = null;
function syncRider(c) {
  const want = !c.driver || c.dead ? '' : c === P.car ? 'me' + save.who : 'ai';
  if (c.riderKey === want || (!want && !c.rider)) return; c.riderKey = want;
  if (c.rider) { c.mesh.remove(c.rider); c.rider = null; }
  if (!want) return;
  const r = person(c === P.car ? CREW[save.who].shirt : pick(shirts), 0x222a3a, 0x14151a);
  r.position.set(0, .06, -.3); r.legs[0].rotation.x = r.legs[1].rotation.x = -1.25; r.arms[0].rotation.x = r.arms[1].rotation.x = -1.05; c.mesh.add(r); c.rider = r;
}
function updateVehicles(dt) {
  for (const c of cars) {
    if (c.def.bike) syncRider(c);
    if (c.def.air) {
      if (c !== P.car && Math.abs(c.vx) + Math.abs(c.vz) <= .05) driveCar(c, dt, 0, 0, true);
      c.rotor.rotation.y += dt * 34 * (c.spool || 0); c.tail.rotation.x += dt * 45 * (c.spool || 0);
      if (c === P.car && (chopT -= dt) <= 0) { chopT = .13; Audio_.noise(.09, .22 * c.spool, 240); }
    }
    const dm = c.dm;
    if (dm && !c.dead && dm.f > .6 && Math.random() < dt * 7 * dm.f) { const [x, z] = toWorld(c, rand(-.4, .4), c.def.l * .36); puff('smoke', x, (c.y || 0) + 1.3, z, 1, .4, .3, 1.2); }
    if (dm && !c.dead && dm.b > .85 && c.driver) { hurtCar(c, dt * 3); if (Math.random() < dt * 6) { const [x, z] = toWorld(c, 0, -c.def.l / 2); sparks(x, .4, z, 4, 0, 0, 2); } }
  }
  if (pendingEject && P.car && P.car.def.bike) {
    const c = P.car, v = pendingEject; fling = { x: c.vx * .8 + Math.sin(c.yaw) * 3, z: c.vz * .8 + Math.cos(c.yaw) * 3 };
    _exitCar(true); P.y = .8; P.vy = 5.5; hurt(v * 1.1); banner('', 'Thrown from the bike', '#ff5a5a', 1.6);
  }
  pendingEject = 0;
  if (fling) { P.x += fling.x * dt; P.z += fling.z * dt; collide(P, .45); const k = Math.exp(-dt * (P.y > 0 ? .6 : 6)); fling.x *= k; fling.z *= k; if (Math.hypot(fling.x, fling.z) < .5) fling = null; }
}
const _exitCar2 = exitCar;
exitCar = force => {
  const c = P.car; if (!c) return;
  const fl = c.def.air ? floorAt(c) : 0;
  if (c.def.air && !force && ((c.y || 0) - fl > .75)) return banner('', 'Land first: hold C to descend', '#ffb347', 1.6);
  const alt = c.y || 0; _exitCar2(force); if (c.def.air) { P.y = force ? alt : fl; P.vy = 0; }
};

/* parking spots: a helipad in the garage lot, a bike by the door */
const PAD = { x: blockC(3) + 16, z: blockC(4) - 9 }, STAND = { x: PLACES.garage.x + 8, z: PLACES.garage.z + 10 };
{ const t = canvasTex(256, 256, g => { g.fillStyle = '#3a3d45'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.strokeStyle = '#ffd23f'; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 108, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.font = '900 140px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', 128, 136); });
  const m = new T.Mesh(new T.CircleGeometry(5, 32).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: t })); m.position.set(PAD.x, .05, PAD.z); m.receiveShadow = true; scene.add(m); }
function stock() {
  for (const [type, at, color, yaw] of [['heli', PAD, 0xd6453d, 0], ['bike', STAND, 0x2e7dd1, Math.PI / 2]]) {
    if (cars.some(c => c.type === type && c.home && !c.dead)) continue;
    if (cars.some(c => Math.hypot(c.x - at.x, c.z - at.z) < 4)) continue;
    const c = makeCar(type, at.x, at.z, yaw, color); c.keep = c.home = true;
  }
}
daemon('vehicle stock', 6, () => { if (dist(P, PAD) > 50) stock(); });
/* a second bike out in the city */
makeCar('bike', blockC(4), blockC(2) + 14, 0, 0xf2c14e).keep = true;

/* road signs from the sprite generator */
{ const post = [], faces = [[], [], [], []];
  for (let i = 1; i < N; i += 2) for (let j = 1; j < N; j++) { const x = roadAt(i) - ROAD / 2 - .7, z = roadAt(j) + ROAD / 2 + 2.5; post.push([x, 1.3, z]); faces[(i + j) % 4].push([x, 2.9, z + .08, 0, 1.3, 1.3, 1]); }
  instanced(new T.CylinderGeometry(.07, .07, 2.6, 6), cm(0x8d929b), post);
  faces.forEach((l, i) => l.length && instanced(new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial({ map: Sprites.tex('roadsign', i + 1), alphaTest: .4, side: T.DoubleSide, roughness: .4, metalness: .2 }), l, false)); }

/* ---------- HUD: damage diagram, menu options, touch flight ---------- */
const dmgCv = document.createElement('canvas'); dmgCv.id = 'dmg'; dmgCv.width = 120; dmgCv.height = 176; document.querySelector('.hud').appendChild(dmgCv);
const dmgG = dmgCv.getContext('2d'); let dmgSig = '';
function drawDamage() {
  const c = P.car, dm = c && c.dm, show = c && isCarBody(c);
  dmgCv.style.display = show ? '' : 'none'; if (!show) return;
  const v = dm ? [dm.f, dm.b, dm.l, dm.r] : [0, 0, 0, 0], sig = v.map(x => x.toFixed(2)) + (dm ? dm.tyres.join() : '');
  if (sig === dmgSig) return; dmgSig = sig;
  const g = dmgG, col = x => `hsl(${140 - x * 140} 75% ${x ? 52 : 45}%)`;
  g.clearRect(0, 0, 120, 176);
  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, 7); g.fill(); };
  rect(30, 8, 60, 34, col(v[0])); rect(30, 134, 60, 34, col(v[1])); rect(30, 46, 17, 84, col(v[2])); rect(73, 46, 17, 84, col(v[3])); rect(50, 52, 20, 72, '#f1ece255');
  /* screen left is the car's left (+x) */
  [[10, 18, 1], [94, 18, 0], [10, 126, 3], [94, 126, 2]].forEach(([x, y, i]) => rect(x, y, 16, 32, dm && dm.tyres[i] ? '#ff4040' : '#c9d0da'));
}
const _updateHud2 = updateHud;
updateHud = dt => {
  _updateHud2(dt); drawDamage();
  if (P.car && P.car.def.air) {
    $('speed').innerHTML = `${Math.abs(speedOf(P.car)) * 3.6 | 0}<small>KM/H · ALT ${P.car.y | 0} M · ${Math.max(0, P.car.hp / P.car.def.hp * 100) | 0}%</small>`;
    if (!fare) $('prompt').textContent = (P.car.y || 0) < .6 ? (TOUCH ? 'UP to take off' : 'Space: climb · C: descend · E: get out') : '';
  }
  if (TOUCH && downBtn) downBtn.style.display = P.car && P.car.def.air ? '' : 'none';
};
let downBtn = null;
if (TOUCH) {
  downBtn = document.createElement('button'); downBtn.textContent = 'DOWN';
  downBtn.style.cssText = 'right:calc(168px + env(safe-area-inset-right));bottom:calc(108px + env(safe-area-inset-bottom));display:none';
  downBtn.addEventListener('pointerdown', e => { e.preventDefault(); keys.KeyC = true; });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) downBtn.addEventListener(n, () => keys.KeyC = false);
  $('touch').appendChild(downBtn);
}
const menuBtn = (label, fn) => { const b = document.createElement('button'); b.textContent = label(); b.onclick = () => { fn(); b.textContent = label(); persist(); }; $('pause').querySelector('.row').appendChild(b); return b; };
const gfxBtn = menuBtn(() => 'Reflections: ' + (save.gfx !== 'high' ? 'sky only' : gfxAutoLow ? 'live (paused for speed)' : 'live'), () => { if (gfxAutoLow) gfxAutoLow = false; else save.gfx = save.gfx === 'high' ? 'low' : 'high'; });
menuBtn(() => 'Weather: ' + (weather.goal ? 'rain' : 'clear'), () => { weather.goal = weather.goal ? 0 : 1; weather.rain = weather.goal; weather.next = 90; for (const m of wetMats) { m.roughness = .9 - weather.rain * .8; m.metalness = weather.rain * .55; } });

/* ---------- frame: drop to sky-only reflections if the device cannot keep up ---------- */
/* it is the last of three steps: resolution drops first, then shadows and crowds, and only then reflections.
   Loading hitches, the first seconds after a pause and hidden tabs are ignored, and a Quality setting of High turns every automatic drop off */
let slow = 0, frames = 0, span = 0, settle = 0;
function watchFps(raw) {
  if (state !== 'play' || document.hidden) { settle = 8; frames = span = slow = 0; return; }
  if ((settle -= raw) > 0 || !high() || raw > .5 || save.quality === 'high') return;
  frames++; span += raw; if (span < 3) return;
  const lastStep = gov.scale <= .66 && crowdCap < CROWD;
  slow = frames / span < 24 && lastStep ? slow + 1 : 0; frames = span = 0;
  if (slow >= 3) { gfxAutoLow = true; gfxBtn.textContent = 'Reflections: live (paused for speed)'; banner('', 'Live reflections paused to keep the frame rate up', '#3fe0c5', 2.5); slow = 0; }
}
const _tick2 = tick;
tick = raw => {
  _tick2(raw);
  if (state !== 'play' && state !== 'down') return;
  updateVehicles(raw); updateSparks(raw); updateDebris(raw);
  flash.intensity *= Math.exp(-raw * 9); if (flash.intensity < .2) flash.intensity = 0;
  seaN.offset.x = (seaN.offset.x + raw * .012) % 1; seaN.offset.y = (seaN.offset.y + raw * .007) % 1;
};
for (const c of cars) prepare(c);
stock();

