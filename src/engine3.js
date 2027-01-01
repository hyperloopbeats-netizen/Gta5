/* ================================================================================
   ENGINE 3: sky, facades, car detail, weather audio, movement, guns, stores, partner
   ================================================================================ */
/* shared helper: merge simple geometries so detail costs one draw call */
function merge(list) {
  const pos = [], nor = [];
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return g;
}
const gbox = (w, h, d, x = 0, y = 0, z = 0) => new T.BoxGeometry(w, h, d).translate(x, y, z);
const darkness = () => 1 - clamp(Math.sin((clock / 60 - 6) / 12 * Math.PI) * 2.5 + .25, 0, 1);

/* ================= skies ================= */
const skyU = { horizon: { value: scene.background }, sunDir: { value: new T.Vector3(0, 1, 0) }, sunCol: { value: new T.Color() }, dark: { value: 0 }, rain: { value: 0 }, time: { value: 0 }, flash: { value: 0 }, dusk: { value: 0 } };
const skyM = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);gl_Position=p.xyww;gl_Position.z=p.w*.99999;}',
  fragmentShader: `uniform vec3 horizon,sunDir,sunCol;uniform float dark,rain,time,flash,dusk;varying vec3 vD;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+1.7;a*=.5;}return v;}
void main(){vec3 d=normalize(vD);float y=max(d.y,0.);
 vec3 zen=mix(horizon*vec3(.42,.58,.95),horizon*vec3(.3,.35,.55),dark);zen=mix(zen,horizon*.7,rain);
 vec3 c=mix(horizon,zen,pow(y,.5));
 float s=max(dot(d,sunDir),0.);
 c+=vec3(1.,.38,.16)*pow(s,5.)*dusk*(1.-y)*.75*(1.-rain);
 c+=sunCol*(smoothstep(.9992,.9996,s)*3.+pow(s,180.)*.45+pow(s,14.)*.12)*(1.-rain)*(1.-dark);
 float m=max(dot(d,-sunDir),0.);
 c+=vec3(.85,.9,1.)*dark*(1.-rain)*(smoothstep(.99945,.9996,m)*(.75+.25*n(d.xz*260.))+pow(m,200.)*.18);
 vec3 q=floor(d*260.);float st=h(q.xy+q.z*7.3);
 c+=vec3(step(.9965,st))*dark*(1.-rain)*smoothstep(.04,.3,d.y)*(.55+.45*sin(time*3.+st*90.));
 if(d.y>.01){vec2 uv=d.xz/(d.y+.14);
  float cv=fbm(uv*1.15+vec2(time*.012,time*.004));
  float cl=smoothstep(mix(.54,.26,rain),mix(.8,.62,rain),cv);
  float lit=fbm(uv*1.15+vec2(time*.012,time*.004)+sunDir.xz*.18);
  vec3 cc=mix(vec3(1.,.97,.93),horizon*.85,clamp((lit-.35)*1.8,0.,1.));
  cc=mix(cc,vec3(1.,.55,.4),dusk*.55);cc=mix(cc,horizon*1.5+.012,dark);cc=mix(cc,horizon*(.55+.5*(1.-lit)),rain);
  c=mix(c,cc,cl*smoothstep(.01,.2,d.y)*.93);}
 c+=vec3(.55,.62,.8)*flash*(.35+y);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}` });
const skyMesh = new T.Mesh(new T.SphereGeometry(100, 40, 24), skyM); skyMesh.frustumCulled = false; skyMesh.renderOrder = -10; scene.add(skyMesh);
envScene.children[0].material = skyM;
function updateSkyDome(dt) {
  const h = clock / 60, a = (h - 6) / 12 * Math.PI, el = Math.sin(a);
  skyU.sunDir.value.set(Math.cos(a), el * .85, .35).normalize();
  skyU.dark.value = darkness(); skyU.rain.value = weather.rain; skyU.time.value += dt;
  skyU.dusk.value = clamp(1 - Math.abs(el) * 2.6, 0, 1);
  skyU.sunCol.value.setHex(0xfff2d0).lerp(skyDusk, skyU.dusk.value);
}

/* ================= buildings ================= */
{ const LOOK = [ /* wall, trim, glass, lit, layout */
    ['#c9b8a2', '#8d7a66', '#3c5468', '#ffd58a', 'punched'], ['#9aa7b2', '#4c5a66', '#2a4560', '#bfe6ff', 'ribbon'], ['#a85f4c', '#e4d5c0', '#2e3944', '#ffc46b', 'brick'],
    ['#e2d8c8', '#b3a48d', '#45707c', '#ffe9b0', 'arched'], ['#3d4652', '#9fb0c2', '#5b86a8', '#d8f0ff', 'curtain'], ['#d99a8b', '#f3e3d6', '#355a66', '#ffb0c8', 'deco']];
  const S = 512, CEL = 128;
  LOOK.forEach(([wall, trim, glass, lit, kind], n) => {
    let s = 17 + n * 31; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    const cv = () => { const c = document.createElement('canvas'); c.width = c.height = S; return [c, c.getContext('2d')]; };
    const [day, d] = cv(), [night, e] = cv(), [rough, q] = cv(), [metal, k] = cv();
    d.fillStyle = wall; d.fillRect(0, 0, S, S); e.fillStyle = '#000'; e.fillRect(0, 0, S, S); q.fillStyle = 'rgb(225,225,225)'; q.fillRect(0, 0, S, S); k.fillStyle = '#000'; k.fillRect(0, 0, S, S);
    for (let i = 0; i < 2600; i++) { d.fillStyle = r() < .5 ? '#00000012' : '#ffffff10'; d.fillRect(r() * S, r() * S, 2 + r() * 4, 2 + r() * 3); }
    if (kind === 'brick') { d.fillStyle = '#00000030'; for (let y = 0; y < S; y += 10) { d.fillRect(0, y, S, 1); for (let x = (y / 10 % 2) * 12; x < S; x += 24) d.fillRect(x, y, 1, 10); } }
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const [mx, my, w, h] = kind === 'ribbon' ? [0, 30, CEL, 66] : kind === 'curtain' ? [3, 5, CEL - 6, CEL - 10] : kind === 'deco' ? [36, 14, 56, 100] : kind === 'brick' ? [30, 26, 68, 76] : [24, 24, 80, 80];
      const X = x * CEL + mx, Y = y * CEL + my, arch = kind === 'arched' ? [w / 2, w / 2, 3, 3] : 3;
      const shape = (g, c, pad = 0) => { g.fillStyle = c; g.beginPath(); g.roundRect(X - pad, Y - pad, w + pad * 2, h + pad * 2, arch); g.fill(); };
      if (kind !== 'curtain' && kind !== 'ribbon') { shape(d, trim, 6); d.fillStyle = '#0000004d'; d.fillRect(X - 9, Y + h + 6, w + 18, 6); }
      const gr = d.createLinearGradient(X, Y, X + w, Y + h); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.02, glass); gr.addColorStop(.55, glass); gr.addColorStop(1, '#0d1722'); shape(d, gr);
      d.save(); d.beginPath(); d.roundRect(X, Y, w, h, arch); d.clip();
      d.fillStyle = '#ffffff22'; d.beginPath(); d.moveTo(X + w * .15, Y + h); d.lineTo(X + w * .55, Y); d.lineTo(X + w * .72, Y); d.lineTo(X + w * .32, Y + h); d.fill();
      if (r() < .3) { d.fillStyle = '#e8dcc8aa'; d.fillRect(X, Y, w, h * (.2 + r() * .4)); }
      d.restore();
      d.fillStyle = trim; d.fillRect(X + w / 2 - 2, Y, 4, h); if (kind !== 'ribbon') d.fillRect(X, Y + h * .42, w, 4);
      shape(q, 'rgb(28,28,28)'); shape(k, 'rgb(170,170,170)');
      if (r() < .42) { const g2 = e.createLinearGradient(X, Y, X, Y + h); g2.addColorStop(0, lit); g2.addColorStop(1, '#7a5a30'); shape(e, g2); e.fillStyle = '#000'; e.fillRect(X + w / 2 - 2, Y, 4, h); if (r() < .4) { e.fillStyle = '#000000b0'; e.fillRect(X + 8 + r() * (w - 36), Y + h * .5, 20, h * .5); } }
      else shape(e, '#05080d');
    }
    for (let y = 0; y < 4; y++) { d.fillStyle = trim; d.fillRect(0, y * CEL, S, kind === 'curtain' ? 3 : 7); d.fillStyle = '#00000045'; d.fillRect(0, y * CEL + (kind === 'curtain' ? 3 : 7), S, 4); }
    if (kind === 'deco') for (let x = 0; x < 4; x++) { d.fillStyle = trim; d.fillRect(x * CEL + 8, 0, 10, S); d.fillRect(x * CEL + CEL - 18, 0, 10, S); }
    const tex = (c, srgb) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; };
    Object.assign(STYLES[n], { map: tex(day, true), emissiveMap: tex(night, true), roughnessMap: tex(rough), metalnessMap: tex(metal), roughness: 1, metalness: 1 });
    STYLES[n].needsUpdate = true;
  });

  /* rooflines, pilasters, balconies, setback towers, beacons */
  const towers = scene.children.filter(o => o.isMesh && Array.isArray(o.material) && o.material.includes(roofMat));
  const cap = [], pil = [], slab = [], rail = [], mast = [], beacon = [];
  towers.forEach((m, n) => {
    const { width: w, height: h, depth: d } = m.geometry.parameters, x = m.position.x, z = m.position.z, si = STYLES.indexOf(m.material[0]);
    cap.push([x, h + .12, z + d / 2, 0, w + .7, .45, .7], [x, h + .12, z - d / 2, 0, w + .7, .45, .7], [x + w / 2, h + .12, z, 0, .7, .45, d], [x - w / 2, h + .12, z, 0, .7, .45, d]);
    if (si !== 4) for (const sx of [-1, 1]) for (const sz of [-1, 1]) pil.push([x + sx * w / 2, 4.5 + (h - 4.5) / 2, z + sz * d / 2, 0, .7, h - 4.5, .7]);
    if ((si === 2 || si === 3 || si === 5) && h < 40) for (let y = 7.5; y < h - 2; y += 3) for (const s of [-1, 1]) if ((n + (s > 0 ? 1 : 0)) % 2) { slab.push([x, y - .9, z + s * (d / 2 + .5), 0, w * .7, .14, 1]); rail.push([x, y - .4, z + s * (d / 2 + .98), 0, w * .7, .08, .08]); for (let p = -3; p <= 3; p++) rail.push([x + p * w * .115, y - .63, z + s * (d / 2 + .98), 0, .06, .5, .06]); }
    let top = h;
    if (h > 34) {
      const tw = w * .62, td = d * .62, th = 8 + (n * 7 % 12), g = new T.BoxGeometry(tw, th, td), uv = g.attributes.uv, nr = g.attributes.normal;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round((Math.abs(nr.getX(i)) > .5 ? td : tw) / 12)), uv.getY(i) * th / 12);
      const t = new T.Mesh(g, m.material); t.position.set(x, h + th / 2, z); t.castShadow = true; scene.add(t); addCollider(x - tw / 2, x + tw / 2, z - td / 2, z + td / 2, h + th); top = h + th;
      cap.push([x, top + .2, z, 0, tw + .6, .4, td + .6]);
    }
    if (top > 30) { mast.push([x, top + 4, z, 0, .18, 8, .18]); beacon.push([x, top + 8.2, z, 0, .5, .5, .5]); }
  });
  instanced(BOX, cm(0xb9b4aa), cap, false); instanced(BOX, cm(0xd5cdbd), pil, false); instanced(BOX, cm(0x8d8a84), slab); instanced(BOX, cm(0x2a2d33), rail, false);
  instanced(BOX, cm(0x6a7078), mast, false); neon.beacon = new T.MeshBasicMaterial({ color: 0xff3030, toneMapped: false }); instanced(BOX, neon.beacon, beacon, false);
}

/* ================= cars ================= */
const trimM = mat(0x17181d, { roughness: .55 }), plateM = mat(0xf4f4ee, { roughness: .5 }), chromeM = mat(0xdfe4ea, { metalness: 1, roughness: .12 }), tailBright = mat(0xff3030, { emissive: 0xff2010, emissiveIntensity: 3 });
const spokeG = merge([0, 1, 2].flatMap(i => [-.18, .18].map(x => gbox(.03, .07, .46).rotateX(i * Math.PI / 3).translate(x, 0, 0))));
const beamM = new T.MeshBasicMaterial({ map: Sprites.tex('flare', 2), color: 0xfff0b8, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false });
const beamG = new T.PlaneGeometry(5, 11).rotateX(-Math.PI / 2);
const kits = new Map();
function kit(type) {
  if (kits.has(type)) return kits.get(type);
  const d = TYPES[type], W = d.w, L = d.l / 2, y1 = .42 + d.h, [cw, ch, , cz] = d.cab, cl = d.cab[2];
  const front = { trim: [], chrome: [], plate: [] }, rear = { trim: [], chrome: [], plate: [] }, side = { trim: [], chrome: [], paint: [] };
  front.trim.push(gbox(W * .42, .24, .06, 0, .42 + d.h * .55, L + .09), gbox(W * .86, .1, .2, 0, .42, L + .02));
  for (let i = -1; i <= 1; i++) front.chrome.push(gbox(W * .4, .025, .03, 0, .42 + d.h * .55 + i * .07, L + .12));
  front.plate.push(gbox(.56, .17, .03, 0, .56, L + .18));
  rear.plate.push(gbox(.56, .17, .03, 0, .72, -L - .12)); rear.trim.push(gbox(W * .7, .18, .12, 0, .46, -L - .04));
  for (const s of [-1, 1]) rear.chrome.push(new T.CylinderGeometry(.08, .08, .28, 10).rotateX(Math.PI / 2).translate(s * W * .28, .42, -L - .08));
  for (const s of [-1, 1]) {
    side.paint.push(gbox(.3, .17, .16, s * (W / 2 + .2), y1 + .14, cz + cl / 2 - .25));
    side.trim.push(gbox(.2, .05, .08, s * (W / 2 + .06), y1 + .08, cz + cl / 2 - .25), gbox(.06, .14, d.l * .42, s * (W / 2 + .03), .5, 0), gbox(.04, ch, .1, s * (cw / 2 + .01), y1 + ch / 2, cz - .1), gbox(.02, d.h * .8, .03, s * (W / 2 + .08), .42 + d.h * .5, cz - .35));
    for (const z of [-1, 1]) side.trim.push(new T.TorusGeometry(.5, .075, 6, 14, Math.PI).rotateY(Math.PI / 2).translate(s * (W / 2 + .05), .42, z * d.l * .32));
    for (const z of [cz + .3, cz - .6]) side.chrome.push(gbox(.05, .05, .22, s * (W / 2 + .09), y1 - .14, z));
  }
  const out = {}; for (const [k, set] of Object.entries({ front, rear, side })) out[k] = Object.entries(set).filter(e => e[1].length).map(([m, l]) => [m, merge(l)]);
  kits.set(type, out); return out;
}
function upgradeCar(c) {
  if (c.upgraded || !isCarBody(c)) { c.upgraded = true; return c; } c.upgraded = true; prepare(c);
  const paint = new T.MeshPhysicalMaterial({ color: c.body.color.clone(), metalness: .45, roughness: .32, clearcoat: 1, clearcoatRoughness: .08 });
  for (const o of c.mesh.children) if (o.material === c.body) o.material = paint;
  c.body.dispose(); c.body = paint; c.trim = {};
  const M_ = { trim: trimM, chrome: chromeM, plate: plateM, paint };
  for (const [zone, list] of Object.entries(kit(c.type))) c.trim[zone] = list.map(([m, g]) => { const o = new T.Mesh(g, M_[m]); o.castShadow = zone === 'side'; c.mesh.add(o); return o; });
  c.wheels = c.mesh.children.filter(o => o.geometry === wheelG); c.rims = c.mesh.children.filter(o => o.geometry === rimG);
  for (const o of [...c.wheels, ...c.rims]) o.rotation.order = 'YXZ';
  for (const r of c.rims) r.add(new T.Mesh(spokeG, chromeM));
  c.beam = new T.Mesh(beamG, beamM); c.beam.position.set(0, .06, c.def.l / 2 + 4.6); c.mesh.add(c.beam);
  return c;
}
const _makeCar3 = makeCar;
makeCar = (...a) => upgradeCar(_makeCar3(...a));
const _driveCar3 = driveCar;
driveCar = (c, dt, throttle, steer, hb) => {
  _driveCar3(c, dt, throttle, steer, hb);
  if (!c.rims) return;
  const f = speedOf(c), spin = f * dt / .42;
  for (const o of [...c.wheels, ...c.rims]) { o.rotation.x += spin; o.rotation.y = o.position.z > 0 ? c.steer * .42 : 0; }
  c.braking = !c.dead && (hb || (throttle < 0 && f > 1));
};
function updateCarLooks() {
  const night_ = darkness(); beamM.opacity = night_ * .42;
  for (const c of cars) {
    if (!c.beam) continue;
    c.beam.visible = night_ > .05 && !!c.driver && !c.dead && !(c.dm && c.dm.f > .3) && !(c.y > .2);
    const lit = c.braking && c.driver;
    for (const o of c.mesh.children) { if (lit && o.material === tailM) o.material = tailBright; else if (!lit && o.material === tailBright) o.material = tailM; }
    const dm = c.dm; c.trim.front.forEach(o => o.visible = !(dm && dm.f > .3)); c.trim.rear.forEach(o => o.visible = !(dm && dm.b > .3));
  }
}
for (const c of cars) upgradeCar(c);

/* ================= weather sounds ================= */
const Amb = (() => {
  let n = null, gustT = 0, birdT = 3, dripT = 0;
  function build() {
    const [ac, out, buf] = Audio_.nodes(); if (!ac) return null;
    const bed = (type, freq, q) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(out); s.start(0, Math.random()); return { f, g }; };
    return { ac, out, buf, hiss: bed('highpass', 2600, .4), body: bed('lowpass', 900, .3), wind: bed('bandpass', 320, 1.1), surf: bed('lowpass', 420, .5) };
  }
  const to = (p, v, t = .25) => p.setTargetAtTime(v, n.ac.currentTime, t);
  function thunder(near) {
    if (!n) return; const { ac, out, buf } = n, t = ac.currentTime + (1 - near) * 2.2;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; s.loop = true; f.type = 'lowpass';
    f.frequency.setValueAtTime(near > .7 ? 2400 : 500, t); f.frequency.exponentialRampToValueAtTime(70, t + 3.5);
    g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(.5 + near * .5, t + .06); g.gain.exponentialRampToValueAtTime(.12, t + .5); g.gain.exponentialRampToValueAtTime(.3 * near + .05, t + .9); g.gain.exponentialRampToValueAtTime(.001, t + 4.5);
    s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + 4.6);
    Audio_.tone(38, 2.4, .25 + near * .25, 'sine', t + .05);
  }
  function update(dt) {
    if (!n && !(n = build())) return;
    const live = state === 'play' || state === 'down', roofed = live && underRoof(), rain = live && !roofed ? weather.rain : 0, inside = !!(P.car && !P.car.def.bike), alt = P.car && P.car.def.air ? (P.car.y || 0) : 0;
    gustT += dt; const gust = .55 + .3 * Math.sin(gustT * .41) + .15 * Math.sin(gustT * 1.37);
    to(n.hiss.g.gain, rain * (inside ? .05 : .16)); to(n.hiss.f.frequency, inside ? 1200 : 2600);
    to(n.body.g.gain, rain * (inside ? .3 : .2)); to(n.body.f.frequency, inside ? 480 : 900);
    to(n.wind.g.gain, live && !roofed ? (rain * .5 + Math.min(.5, alt / 90) + .05) * gust * (inside && !alt ? .35 : 1) : 0, .4); to(n.wind.f.frequency, 240 + gust * 260, .5);
    const shore = roofed ? 0 : clamp((Math.abs(P.z) - HALF + 110) / 110, 0, 1); to(n.surf.g.gain, live ? shore * (.1 + .1 * Math.sin(gustT * .9)) : 0, .5);
    if (!live) return;
    if (rain > .15 && (dripT -= dt) <= 0) { dripT = inside ? rand(.03, .09) : rand(.08, .3); Audio_.tone(inside ? rand(300, 520) : rand(1800, 3600), .025, rain * (inside ? .045 : .022), 'sine'); }
    if (!roofed && rain < .1 && (birdT -= dt) <= 0) {
      birdT = rand(1.5, 6); const t = n.ac.currentTime;
      if (darkness() < .4) { const f = rand(2200, 3800); for (let i = 0; i < 3; i++) Audio_.tone(f + i * rand(-250, 300), .07, .025, 'sine', t + i * .09); }
      else if (darkness() > .7) { birdT = rand(.5, 1.5); for (let i = 0; i < 5; i++) Audio_.tone(4300, .025, .012, 'triangle', t + i * .05); }
    }
  }
  return { update, thunder };
})();
let boltT = 6, lightning = 0;
function updateStorm(dt) {
  lightning *= Math.exp(-dt * 7);
  if (weather.rain > .6 && (boltT -= dt) <= 0) { boltT = rand(7, 19); const near = Math.random(); lightning = .5 + near * .8; if (!underRoof()) Amb.thunder(near); }
  skyU.flash.value = lightning * (Math.random() < .25 ? .3 : 1);
  if (lightning > .05) hemi.intensity += lightning * 2.5;
  if (neon.beacon) neon.beacon.color.setHex(performance.now() % 1600 < 500 ? 0xff3030 : 0x501010);
  /* tyre spray on wet roads */
  const c = P.car;
  if (c && c.wheels && weather.rain > .4 && Math.abs(speedOf(c)) > 12 && Math.random() < dt * 30 && parts.length < 240) {
    for (const s of [-1, 1]) { const [x, z] = toWorld(c, s * c.def.w * .45, -c.def.l * .42), m = new T.Sprite(sprayM); m.position.set(x, .35, z); m.scale.setScalar(rand(.6, 1.1)); scene.add(m); parts.push({ m, vx: -c.vx * .15 + rand(-1, 1), vy: rand(1, 2.5), vz: -c.vz * .15 + rand(-1, 1), t: rand(.2, .4), g: 9, grow: 2.5 }); }
  }
}
const sprayM = sprMat(7, { color: 0xc9dcf0, opacity: .35 });

/* ================= running ================= */
const move = { vx: 0, vz: 0, stamina: 1, tired: false, roll: 0, cool: 0, dir: 0, cycle: 0, maxHold: 0, prevDir: null, walkRamp: 0, stickSprint: false };
function footMove(ix, iy, sprintKey, dt) {
  const len = Math.min(1, Math.hypot(ix, iy)), ads = aimAmt > .5;
  const a = len > .12 ? camYaw + Math.atan2(-ix, iy) : P.yaw;
  if (len > .12) {
    if (move.prevDir === null) {
      move.prevDir = a;
      move.maxHold = 0;
      move.stickSprint = false;
      move.walkRamp = Math.min(move.walkRamp, .22);
    } else if (Math.abs(angDiff(a, move.prevDir)) > .65) {
      /* Switching direction resets straight back to walking */
      move.prevDir = a;
      move.maxHold = 0;
      move.stickSprint = false;
      move.walkRamp = Math.min(move.walkRamp, .55);
    } else {
      move.prevDir += angDiff(a, move.prevDir) * Math.min(1, dt * 6);
    }
    move.walkRamp = Math.min(1, move.walkRamp + dt * 2.1);
    if (len >= .88 && !ads && P.aim <= .45) {
      move.maxHold += dt;
      if (move.maxHold >= .55) move.stickSprint = true;
    } else if (len < .84) {
      move.maxHold = 0;
      move.stickSprint = false;
    }
  } else {
    move.prevDir = null;
    move.maxHold = 0;
    move.stickSprint = false;
    move.walkRamp = Math.max(0, move.walkRamp - dt * 5);
  }
  const sprint = (sprintKey || move.stickSprint) && len > .3 && !move.tired && !ads && P.aim <= .45;
  move.stamina = clamp(move.stamina + (sprint ? -dt / 9 : dt / (len > .1 ? 7 : 4)), 0, 1);
  if (move.stamina <= 0) move.tired = true; else if (move.stamina > .3) move.tired = false;
  move.cool -= dt; move.roll -= dt;
  const walkBase = 4.9 * move.walkRamp;
  const want = len > .12 ? (ads ? 2.6 : sprint ? 9.6 : walkBase) * len : 0;
  if (move.roll > 0) {
    const rk = clamp(1 - move.roll / .54, 0, 1);
    const rv = rk < .22 ? lerp(11.5, 14.5, rk / .22) : rk < .72 ? lerp(14.5, 11.2, (rk - .22) / .5) : lerp(11.2, 4.6, (rk - .72) / .28);
    move.vx = Math.sin(move.dir) * rv;
    move.vz = Math.cos(move.dir) * rv;
  }
  else {
    const accel = airH() > .04 ? 2.5 : !want ? 11 : sprint ? 7.2 : 4.8;
    const k = Math.min(1, dt * accel);
    move.vx += (Math.sin(a) * want - move.vx) * k;
    move.vz += (Math.cos(a) * want - move.vz) * k;
  }
  P.x += move.vx * dt; P.z += move.vz * dt;
  if (len > .12 && P.aim <= 0 && !ads) P.yaw += angDiff(a, P.yaw) * Math.min(1, dt * 12);
  if (P.aim > 0 || ads) P.yaw += angDiff(camYaw, P.yaw) * Math.min(1, dt * 20);
  move.sprinting = sprint;
  return Math.hypot(move.vx, move.vz);
}
function dodge() {
  if (state !== 'play' || P.car || move.cool > 0 || move.stamina < .2 || airH() > .04) return;
  const ix = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + stick.x, iy = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) - stick.y;
  move.dir = Math.hypot(ix, iy) > .1 ? camYaw + Math.atan2(-ix, iy) : P.yaw; P.yaw = move.dir;
  move.roll = .54; move.cool = .86; move.stamina -= .2; Audio_.noise(.22, .26, 460);
  if (typeof puff === 'function') puff('dust', P.x, (P.y || 0) + .18, P.z, 4, 2.2, .16, .35);
}
const _hurt3 = hurt;
hurt = n => { if (move.roll > 0 && !P.car) return; _hurt3(n); };
function poseRunner(dt) {
  if (typeof me15 !== 'undefined' && me15) return;
  if (P.car || state !== 'play') { P.mesh.rotation.x = state === 'down' ? P.mesh.rotation.x : 0; return; }
  const m = P.mesh, v = Math.hypot(move.vx, move.vz);
  m.rotation.order = 'YXZ';
  if (move.roll > 0) { const k = 1 - move.roll / .54; m.rotation.x = k * Math.PI * 2; m.position.y = P.y + Math.sin(k * Math.PI) * .7; m.legs[0].rotation.x = m.legs[1].rotation.x = -1.4; return; }
  m.rotation.x = clamp((v - 5) * .05, 0, .26);
  const before = move.cycle; move.cycle = P.phase || 0;
  if (v > 1.5 && airH() < .04) {
    m.position.y = P.y + Math.abs(Math.sin(move.cycle)) * (move.sprinting ? .13 : .06);
    if (Math.floor(before / Math.PI) !== Math.floor(move.cycle / Math.PI)) Audio_.noise(.05, move.sprinting ? .14 : .08, weather.rain > .3 ? 2600 : 650);
  }
  if (move.sprinting) { m.legs[0].rotation.x *= 1.35; m.legs[1].rotation.x *= 1.35; m.arms[0].rotation.x *= 1.6; if (P.aim <= 0) m.arms[1].rotation.x *= 1.6; }
}

/* ================= guns ================= */
WEAPONS[1].drive = WEAPONS[2].drive = true;
WEAPONS.push(
  { name: 'Magnum', dmg: 75, rate: .55, range: 100, spread: .006, pellets: 1, drive: true, kick: .05, rl: 1.5 },
  { name: 'Sniper rifle', dmg: 190, rate: 1.25, range: 320, spread: .002, pellets: 1, kick: .09, rl: 2, scope: true },
  { name: 'Auto shotgun', dmg: 14, rate: .28, range: 34, spread: .085, pellets: 7, auto: true, kick: .035, rl: 2 },
  { name: 'LMG', dmg: 24, rate: .075, range: 110, spread: .034, pellets: 1, auto: true, kick: .012, rl: 3 },
  { name: 'Rocket launcher', dmg: 0, rate: 1.2, range: 200, spread: 0, pellets: 0, kick: .1, rl: 2.2, proj: 'rocket' },
  { name: 'Grenades', dmg: 0, rate: .9, range: 40, spread: 0, pellets: 0, proj: 'grenade', rl: .6 });
MAG.push(6, 5, 12, 100, 1, 1);
while (clip.length < WEAPONS.length) clip.push(MAG[clip.length]);
[0, .012, .006, .045, .008].forEach((k, i) => WEAPONS[i].kick = WEAPONS[i].kick ?? k);
function normalise() {
  for (const [k, v] of Object.entries({ who: 0, biz: [], posts: [], jumps: [], fares: 0, gfx: 'high', partner: null, partners: {} })) if (save[k] === undefined) save[k] = v;
  while (save.ammo.length < WEAPONS.length) save.ammo.push(0);
  while (save.owned.length < WEAPONS.length) save.owned.push(false);
}
normalise();
for (const [label, cost, i, n] of [['Magnum (36 rounds)', 900, 5, 36], ['Sniper rifle (25 rounds)', 2400, 6, 25], ['Auto shotgun (60 shells)', 2100, 7, 60], ['LMG (300 rounds)', 3200, 8, 300], ['Rocket launcher (6 rockets)', 4500, 9, 6], ['Grenades x6', 400, 10, 6]])
  SHOPS.guns.splice(SHOPS.guns.length - 1, 0, [label, cost, () => { save.owned[i] = true; save.ammo[i] += n; }, i]);
SHOPS.guns.forEach(s => { if (s[3] === undefined) s[3] = /SMG/.test(s[0]) ? 2 : /Shotgun/.test(s[0]) ? 3 : /Carbine/.test(s[0]) ? 4 : /Pistol/.test(s[0]) ? 1 : undefined; });

/* gun models in hand: recognizable real-firearm silhouettes */
const GUNS = [null,
  /* 1: M9/Glock 9mm pistol */
  [[.085, .10, .36, 0, .05, .04], [.072, .055, .24, 0, -.01, -.02], [.068, .17, .09, 0, -.12, -.09], [.02, .04, .11, 0, -.04, .03]],
  /* 2: MP5 SMG */
  [[.095, .13, .48, 0, .02, .02], [.05, .05, .24, 0, .03, .36], [.06, .27, .085, 0, -.18, .09], [.065, .14, .08, 0, -.12, -.12], [.04, .08, .22, 0, .04, -.32]],
  /* 3: Remington 870 pump shotgun */
  [[.095, .11, .42, 0, .02, -.02], [.055, .055, .64, 0, .05, .44], [.048, .048, .52, 0, -.02, .38], [.085, .18, .28, 0, -.06, -.36], [.07, .14, .08, 0, -.12, -.16]],
  /* 4: M4A1 carbine */
  [[.095, .13, .44, 0, .02, -.02], [.088, .10, .34, 0, .025, .36], [.042, .042, .26, 0, .03, .62], [.065, .26, .095, 0, -.18, .08], [.065, .15, .08, 0, -.12, -.14], [.085, .17, .26, 0, -.01, -.36]],
  /* 5: .44 Magnum revolver */
  [[.085, .11, .26, 0, .02, .04], [.125, .125, .13, 0, .03, .06], [.05, .075, .40, 0, .055, .34], [.072, .18, .095, 0, -.12, -.11]],
  /* 6: M24 / AWM bolt-action sniper rifle */
  [[.095, .11, .56, 0, .01, -.04], [.048, .048, .72, 0, .02, .56], [.075, .075, .09, 0, .02, .94], [.085, .085, .46, 0, .13, .02], [.07, .15, .08, 0, -.12, -.18], [.09, .18, .38, 0, -.03, -.48]],
  /* 7: AA-12 auto shotgun */
  [[.125, .18, .68, 0, .02, .06], [.06, .06, .28, 0, .04, .52], [.22, .22, .16, 0, -.18, .06], [.07, .16, .085, 0, -.12, -.16], [.10, .18, .22, 0, -.02, -.38]],
  /* 8: M249 SAW LMG */
  [[.14, .16, .66, 0, .02, .04], [.11, .11, .34, 0, .02, .52], [.055, .055, .36, 0, .02, .84], [.22, .22, .20, 0, -.19, .02], [.075, .16, .09, 0, -.12, -.18], [.095, .19, .28, 0, -.02, -.44]],
  /* 9: RPG-7 launcher */
  [[.14, .14, 1.24, 0, .02, -.02], [.22, .22, .14, 0, .02, -.64], [.18, .18, .16, 0, .02, .68], [.11, .11, .20, 0, .02, .84], [.07, .18, .09, 0, -.14, .08], [.07, .18, .09, 0, -.14, -.16]],
  /* 10: M67 frag grenade */
  [[.15, .17, .15, 0, 0, 0], [.05, .07, .05, 0, .11, 0]]];
const gunM = mat(0x20222a, { roughness: .35, metalness: .72 }), gunOlive = mat(0x4a5a3a, { roughness: .58 });
const gunGeo = GUNS.map(p => p && merge(p.map(([w, h, d, x = 0, y = 0, z = 0]) => gbox(w, h, d, x, y, z))));
function arm(mesh, w) {
  if (mesh.gun) mesh.gun.visible = false;
  if (!mesh.model) { mesh.model = new T.Mesh(gunGeo[1], gunM); mesh.model.rotation.x = Math.PI / 2; mesh.model.position.set(0, -.76, .04); mesh.arms[1].add(mesh.model); }
  mesh.model.visible = w > 0; if (w > 0) { mesh.model.geometry = gunGeo[w]; mesh.model.material = w >= 9 ? gunOlive : gunM; }
}

let bloom = 0, aimAmt = 0, aimHeld = false, recoil = 0;
const flashM = new T.SpriteMaterial({ map: Sprites.tex('flare', 3), color: 0xffd27a, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
const muzzle = new T.Sprite(flashM); muzzle.visible = false; scene.add(muzzle); let muzzleT = 0;
const shells = [], shellM = mat(0xd8a93a, { metalness: .9, roughness: .25 });
const projectiles = [];
function blast(x, y, z, radius, power) {
  puff('fire', x, y + .5, z, 30, radius * 1.1, .8, .6); puff('smoke', x, y + 1, z, 14, radius * .5, 1.3, 1.8); sparks(x, y + .4, z, 160, 0, 0, 14); flashAt(x, y + 1, z, 240); if (y < 1.5) scorch(x, z);
  const d0 = Math.hypot(x - P.x, z - P.z); Audio_.noise(1.2, clamp(1 - d0 / 120, 0, 1), 420); Audio_.tone(45, .7, clamp(.6 - d0 / 200, 0, .6), 'sine'); shake = clamp(1.3 - d0 / 30, 0, 1);
  for (const p of peds) if (!p.dead) { const d = Math.hypot(p.x - x, p.z - z); if (d < radius) hitPed(p, power * (1 - d / radius * .6), true); }
  for (const c of [...cars]) { const d = Math.hypot(c.x - x, c.z - z, (c.y || 0) - y); if (d < radius + 1.5 && !c.dead) { hurtCar(c, power * (1 - d / (radius + 2)), true); damageAt(c, .6, x + (c.x - x) * .6, z + (c.z - z) * .6); if (!c.def.air) { c.vx += (c.x - x) * 2 / (1 + d * .3); c.vz += (c.z - z) * 2 / (1 + d * .3); } addHeat(.3); } }
  if (d0 < radius && Math.abs(P.y - y) < 4) hurt(70 * (1 - d0 / radius));
  panic(x, z, 45);
}
function launch(w) {
  const eye = new T.Vector3(), dir = new T.Vector3(); camera.getWorldPosition(eye); camera.getWorldDirection(dir);
  const from = new T.Vector3(P.x + Math.sin(camYaw + Math.PI) * 0, P.y + 1.5, P.z);
  const t = Math.min(rayWorld(eye, dir, 160), dir.y < 0 ? eye.y / -dir.y : 160), aim = eye.clone().addScaledVector(dir, t);
  const v = aim.sub(from).normalize();
  from.addScaledVector(v, 1);
  const rocket = w.proj === 'rocket';
  const m = new T.Mesh(rocket ? gbox(.16, .16, .7) : new T.SphereGeometry(.16, 8, 6), gunOlive); m.position.copy(from); scene.add(m);
  if (rocket) m.lookAt(from.clone().add(v));
  const vel = v.multiplyScalar(rocket ? 62 : 22); if (!rocket) vel.y += 6;
  projectiles.push({ m, v: vel, rocket, t: rocket ? 3.5 : 2.2 });
}
function updateProjectiles(dt) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const q = projectiles[i], p = q.m.position; q.t -= dt;
    if (!q.rocket) q.v.y -= 18 * dt;
    const step = q.v.length() * dt, dir = q.v.clone().normalize();
    let wall = rayWorld(p, dir, step + .2) < step + .2;
    let boom = q.t <= 0;
    if (q.rocket) {
      if (wall || p.y + q.v.y * dt <= .1) boom = true;
      for (const c of cars) if (c !== P.car && !c.dead && Math.hypot(c.x - p.x, (c.y || 0) + 1 - p.y, c.z - p.z) < 2.2) boom = true;
      for (const d of peds) if (!d.dead && Math.hypot(d.x - p.x, 1.1 - p.y, d.z - p.z) < 1) boom = true;
      if (Math.random() < .8) puff('smoke', p.x, p.y, p.z, 1, .3, .25, .6, 0);
    } else {
      if (wall) { q.v.x *= -.45; q.v.z *= -.45; }
      if (p.y + q.v.y * dt <= .18) { p.y = .18; q.v.y = Math.abs(q.v.y) * .4; q.v.x *= .65; q.v.z *= .65; }
      q.m.rotation.x += dt * 9;
    }
    if (boom) { scene.remove(q.m); q.m.geometry.dispose(); projectiles.splice(i, 1); blast(p.x, Math.max(0, p.y - .4), p.z, q.rocket ? 8 : 7, q.rocket ? 260 : 200); }
    else p.addScaledVector(q.v, dt);
  }
}
const _attack3 = attack;
attack = () => {
  const i = P.weapon, w = WEAPONS[i];
  if (P.cool > 0 || move.roll > 0 || (P.car && i && !w.drive)) return;
  if (w.proj) {
    if (reloading > 0) return;
    if (save.ammo[i] <= 0) { P.cool = .4; return banner('', 'Out of ammo: visit Gill & Son', '#ffb347', 1.2); }
    if (clip[i] <= 0) return reload();
    P.cool = w.rate; P.aim = .7; save.ammo[i]--; clip[i]--; P.yaw = camYaw; launch(w); Audio_.noise(.4, .4, 900); if (w.proj === 'rocket') { recoil += w.kick; addHeat(.2); }
    return;
  }
  const before = save.ammo[i], spread = w.spread, moving = Math.hypot(move.vx, move.vz);
  if (i) w.spread = spread * (w.scope && aimAmt < .5 ? 14 : 1 - aimAmt * .6) * (1 + bloom + (P.car ? 0 : moving * .09) + (airH() > .04 ? 1 : 0));
  _attack3(); w.spread = spread;
  if (!i || save.ammo[i] >= before) return;
  bloom = Math.min(1.6, bloom + (w.auto ? .16 : .45)); recoil += w.kick * (1 - aimAmt * .35); muzzleT = .05;
  if (shells.length < 30) { const m = new T.Mesh(BOX, shellM); m.scale.set(.05, .05, .14); m.position.set(P.x, P.y + 1.35, P.z); scene.add(m); const s = P.yaw - Math.PI / 2; shells.push({ m, vx: Math.sin(s) * rand(1.5, 3), vy: rand(2, 3.5), vz: Math.cos(s) * rand(1.5, 3), t: 1.6 }); }
};
function updateGuns(dt) {
  bloom *= Math.exp(-dt * 4.5);
  const r = recoil * Math.min(1, dt * 18); camPitch = clamp(camPitch - r * .7, -.35, 1.1); camYaw += (Math.random() - .5) * r * .5; recoil -= r;
  const canAim = state === 'play' && !P.car && P.weapon > 0 && move.roll <= 0;
  aimAmt = clamp(aimAmt + (canAim && (aimHeld || keys.KeyZ) ? dt * 8 : -dt * 8), 0, 1);
  arm(P.mesh, P.car ? 0 : P.weapon);
  if (!P.car && reloading > 0) P.mesh.arms[1].rotation.x = -.8 + Math.sin(performance.now() / 60) * .25;
  muzzleT -= dt; muzzle.visible = muzzleT > 0;
  if (muzzle.visible) { const len = P.weapon >= 6 ? 1.6 : 1.15; muzzle.position.set(P.x + Math.sin(P.yaw) * len - Math.cos(P.yaw) * .38, P.y + 1.45, P.z + Math.cos(P.yaw) * len + Math.sin(P.yaw) * .38); muzzle.scale.setScalar(rand(.7, 1.3) * (P.weapon >= 6 ? 1.5 : 1)); flashAt(muzzle.position.x, muzzle.position.y - .6, muzzle.position.z, 14); }
  for (let i = shells.length - 1; i >= 0; i--) { const s = shells[i], p = s.m.position; s.t -= dt; s.vy -= 14 * dt; p.x += s.vx * dt; p.y += s.vy * dt; p.z += s.vz * dt; s.m.rotation.x += dt * 12; if (p.y < .05) { p.y = .05; s.vy = -s.vy * .4; s.vx *= .6; s.vz *= .6; } if (s.t <= 0) { scene.remove(s.m); shells.splice(i, 1); } }
  updateProjectiles(dt);
}
function cycleWeapon(dir = 1) { do P.weapon = (P.weapon + dir + WEAPONS.length) % WEAPONS.length; while (!save.owned[P.weapon]); }

/* ================= open stores you can walk into ================= */
const clerks = [];
function store(key, o) {
  const p = PLACES[key], cx = p.x, front_ = p.z - 7.5, W = 18, D = 13, back = front_ + D;
  const wall = cm(o.wall), neonM = new T.MeshBasicMaterial({ color: o.neon, toneMapped: false });
  flat(W, D, mat(o.floor, { roughness: .35, metalness: .15 }), cx, .06, front_ + D / 2);
  const solid = (x, z, w, d, h, m) => { box(w, h, d, m, x, h / 2, z, scene); addCollider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, h); };
  solid(cx, back, W, .5, 4.6, wall); for (const s of [-1, 1]) solid(cx + s * W / 2, back - 4, .5, 8, 4.6, wall);
  for (const s of [-1, 1]) box(.3, 4.6, .3, chromeM, cx + s * W / 2, 2.3, front_, scene);
  box(W + 1.2, .35, D + .6, cm(0x2b2e36), cx, 4.8, front_ + D / 2, scene);
  box(W + 1.3, .14, .14, neonM, cx, 4.62, front_ - .32, scene); for (const s of [-1, 1]) box(.14, .14, D + .6, neonM, cx + s * (W / 2 + .62), 4.62, front_ + D / 2, scene);
  for (let i = -1; i <= 1; i++) box(3.4, .06, .4, headM, cx + i * 5, 4.58, front_ + 6, scene);
  solid(cx, back - 3.2, 8, 1.1, 1.15, cm(o.counter)); box(8.2, .1, 1.3, chromeM, cx, 1.2, back - 3.2, scene);
  const clerk = person(o.shirt, 0x222a3a, 0x20140c); clerk.position.set(cx, 0, back - 1.7); clerk.rotation.y = Math.PI; clerks.push({ m: clerk, p });
  o.fit(cx, front_, back, solid);
}
const decal = (tex, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, transparent: true })); m.position.set(x, y, z); m.rotation.y = Math.PI; scene.add(m); return m; };
store('guns', { wall: 0x5a4636, floor: 0x6d6258, counter: 0x7a5535, neon: 0xffb347, shirt: 0x6bbf59, fit(cx, f, b, solid) {
  [1, 2, 3, 4, 5, 6, 7, 8, 9].forEach((w, n) => { const x = cx - 6.4 + (n % 5) * 3.2, y = n < 5 ? 3.4 : 2.1; box(2.9, 1.15, .08, cm(0x2a2118), x, y, b - .28, scene); decal(Sprites.tex('weapon', 1, w), 2.6, 1.14, x, y, b - .34); });
  for (const s of [-1, 1]) { solid(cx + s * 7.6, f + 5, 1.2, 4, 1.1, cm(0x6b6f76)); for (let k = 0; k < 4; k++) box(.7, .5, .7, cm(0x4a5a3a), cx + s * 7.6, 1.35, f + 3.6 + k, scene); } } });
store('paint', { wall: 0x3a3550, floor: 0x55586a, counter: 0x8a2f55, neon: 0xff5d8f, shirt: 0xf4f1e8, fit(cx, f, b) {
  for (let k = 0; k < 9; k++) { box(.7, .9, .7, cm(PAINT[k % PAINT.length]), cx - 6.4 + k * 1.6, 3, b - .6, scene); box(.75, .08, .75, chromeM, cx - 6.4 + k * 1.6, 3.5, b - .6, scene); }
  box(14, .1, .5, cm(0x23262e), cx, 2.45, b - .5, scene);
  for (const s of [-1, 1]) { box(.5, .08, 6, cm(0xffd23f), cx + s * 1.4, .1, f + 3.6, scene); box(.3, 3.4, .3, cm(0xffd23f), cx + s * 4, 1.7, f + 3.6, scene); } } });
store('clinic', { wall: 0xd9e4e8, floor: 0xbfd0d6, counter: 0xf2f5f7, neon: 0x7fe8ff, shirt: 0xf4f1e8, fit(cx, f, b, solid) {
  for (const s of [-1, 1]) { solid(cx + s * 6.6, f + 6, 2, 3.6, .7, cm(0xf4f6f8)); box(2, .2, .8, cm(0x7fb8ff), cx + s * 6.6, .85, f + 7.2, scene); }
  box(.5, 1.8, .08, redM, cx, 3.2, b - .3, scene); box(1.8, .5, .08, redM, cx, 3.2, b - .32, scene); } });
/* shop menu as a side panel so the store stays in view */
const _openShop = openShop;
openShop = (k, msg) => {
  _openShop(k, msg);
  [...$('shoplist').children].forEach((b, i) => {
    const s = SHOPS[k][i]; if (!s) return;
    if (k === 'guns' && s[3] !== undefined) { const img = document.createElement('img'); img.alt = ''; img.src = gunArt(s[3]); b.prepend(img); }
    if (save.money < s[1]) b.classList.add('poor');
  });
};

/* ================= partner system ================= */
const portraitLucia = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#2a1430'; g.fillRect(0, 0, 128, 128); const dot = (x, y, rx, ry, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  dot(64, 66, 42, 52, '#24140e'); dot(64, 124, 44, 26, '#e0245e'); dot(64, 92, 10, 14, '#b9825c'); dot(64, 62, 27, 32, '#c9916a'); dot(64, 36, 30, 15, '#24140e'); dot(40, 58, 8, 30, '#24140e'); dot(90, 54, 7, 24, '#24140e');
  for (const x of [53, 75]) { dot(x, 60, 6, 3.4, '#fff'); dot(x, 60, 3, 3, '#3a2012'); g.fillStyle = '#24140e'; g.fillRect(x - 8, 51, 16, 2.6); }
  dot(64, 71, 3, 2, '#a8704c'); dot(64, 81, 9, 3.6, '#c2475a'); dot(36, 74, 3, 3, '#ffd86b'); dot(92, 74, 3, 3, '#ffd86b'); return c.toDataURL(); })();
const PARTNERS = {
  lucia: { name: 'Lucia', role: 'Partner', fee: 0, shirt: 0xe0245e, face: 21, img: portraitLucia, weapon: 2, dmg: 18, rate: .24, perk: 'Covers you, heals you and patches your ride' },
};
const ORDERS = { follow: 'Follow and defend', hold: 'Hold position', rush: 'Go on the attack' };
let mate = null;
const level = id => Math.min(3, 1 + Math.floor((save.partners[id] || 0) / 100));
function bond(n) { if (!mate) return; const id = mate.id, was = level(id); save.partners[id] = (save.partners[id] || 0) + n; if (level(id) > was) banner(PARTNERS[id].name + ' · level ' + level(id), PARTNERS[id].perk, '#3fe0c5', 2.5); }
function spawnMate(id) {
  dismiss(true); const d = PARTNERS[id], m = person(d.shirt, 0x2a4a7a, 0x24140e); arm(m, d.weapon); feminine(m);
  mate = { id, mesh: m, x: P.x + 2, z: P.z + 1, yaw: P.yaw, hp: 100, down: 0, cool: 1, order: 'follow', phase: 0, ride: null, stuck: 0, aiming: false };
  save.partner = id;
}
function dismiss(silent) { if (!mate) return; if (!silent) save.alone = true; if (mate.ride) mate.ride.remove(mate.mesh); scene.remove(mate.mesh); mate = null; if (!silent) { save.partner = null; banner('', 'Partner sent home', '#ffb347', 1.4); persist(); } }
function hire(id) {
  const d = PARTNERS[id], known = save.partners[id] !== undefined;
  if (!known && save.money < d.fee) return false;
  if (!known) { cash(-d.fee); save.partners[id] = 0; }
  save.alone = false; spawnMate(id); banner(d.name + ' is with you', `${d.role} · V gives orders`, '#3fe0c5', 2.2); persist(); return true;
}
function order() {
  if (!mate) return banner('', 'No partner yet: press B', '#ffb347', 1.6);
  const k = Object.keys(ORDERS); mate.order = k[(k.indexOf(mate.order) + 1) % k.length]; mate.hx = mate.x; mate.hz = mate.z; banner('', `${PARTNERS[mate.id].name}: ${ORDERS[mate.order]}`, '#3fe0c5', 1.6);
}
const hostile = p => !p.dead && ((p.target && p.armed) || (p.cop && wanted > 0) || p.foe === 'me');
function mateShoot(dt, x, y, z, range) {
  mate.cool -= dt; let best = null, bd = range;
  for (const p of peds) if (hostile(p)) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd && rayWorld({ x, y, z }, { x: (p.x - x) / d, y: 0, z: (p.z - z) / d }, d) >= d - .6) { bd = d; best = p; } }
  mate.aiming = !!best; if (!best) return null;
  if (mate.cool <= 0) {
    const d = PARTNERS[mate.id]; mate.cool = d.rate * rand(.9, 1.4);
    tracer(new T.Vector3(x, y, z), new T.Vector3(best.x + rand(-.3, .3), 1.2, best.z + rand(-.3, .3))); Audio_.noise(.1, clamp(.35 - bd / 150, .05, .35), 2800);
    if (Math.random() < .62 + level(mate.id) * .08) { hitPed(best, d.dmg * (1 + (level(mate.id) - 1) * .3), false); if (best.dead) { bond(12); if (best.cop) addHeat(.35); } }
  }
  return best;
}
function updatePartner(dt) {
  for (const k of clerks) { const d = Math.hypot(P.x - k.p.x, P.z - k.p.z); k.m.rotation.y = d < 14 ? Math.atan2(P.x - k.m.position.x, P.z - k.m.position.z) : Math.PI; }
  if (!mate) return;
  const d = PARTNERS[mate.id], lv = level(mate.id), m = mate.mesh, dist_ = Math.hypot(mate.x - P.x, mate.z - P.z);
  if (mate.down > 0) {
    mate.down -= dt * (dist_ < 2.5 && !P.car ? 8 : 1); m.rotation.x = -Math.PI / 2; m.position.set(mate.x, .25, mate.z);
    if (mate.down <= 0) { mate.hp = 60; m.rotation.x = 0; banner('', d.name + ' is back up', '#3fe0c5', 1.4); }
    return;
  }
  for (const p of peds) if (p.aiming && !p.dead && !mate.ride && Math.hypot(p.x - mate.x, p.z - mate.z) < 35 && Math.random() < dt * .22) mate.hp -= 9;
  if (mate.hp <= 0) { mate.down = 25; return banner(d.name + ' is down', 'Stand next to them to get them up', '#ff5a5a', 2); }
  mate.hp = Math.min(100, mate.hp + dt * 3);
  if (mate.id === 'lucia' && dist_ < 6 && P.hp > 0 && P.hp < MAX_HP && state === 'play') { P.hp = Math.min(MAX_HP, P.hp + dt * (5 + lv * 5)); bond(dt * .4); }
  const c = P.car;
  if (c && mate.order !== 'hold' && (mate.ride || dist_ < 22)) {
    /* aboard: tandem on a bike, seated INSIDE the front passenger seat next to the driver in cars */
    if (!mate.ride) { mate.ride = c.mesh; c.mesh.add(m); }
    else if (mate.ride !== c.mesh) { mate.ride.remove(m); mate.ride = c.mesh; c.mesh.add(m); }
    if (m.userData.inEntryCine) {
      mate.x = c.x; mate.z = c.z;
      return;
    }
    if (c.def.bike && c.type !== 'bicycle') {
      m.visible = true;
      m.scale.set(1, 1, 1);
      m.position.set(0, .12, -.82);
      m.rotation.set(0, 0, 0);
      m.legs[0].rotation.x = m.legs[1].rotation.x = -1.25;
      m.arms[0].rotation.x = -1; m.arms[1].rotation.x = -1;
    } else if (c.def.cab && !c.def.heli && !c.def.boat && c.type !== 'bicycle') {
      const [cw, ch, cl, cz] = c.def.cab;
      const deckY = .42 + c.def.h;
      const sc = Math.min(.62, Math.max(.42, ch * .56));
      /* driver sits at +cw * 0.23; Lucia sits beside him in passenger seat at -cw * 0.23 */
      const seatX = -cw * .23;
      const seatZ = cz + cl * .04;
      const headWantY = deckY + Math.min(ch * .66, ch - .18);
      const seatY = headWantY - 1.78 * sc;
      const hiddenForCine = !!m.userData.cineHide;
      m.visible = !hiddenForCine;
      m.scale.set(sc, sc, sc);
      m.position.set(seatX, seatY, seatZ);
      m.rotation.set(0, 0, 0);
      if (m.legs && m.legs.length >= 2) { m.legs[0].rotation.set(-1.42, 0, 0); m.legs[1].rotation.set(-1.42, 0, 0); }
      if (m.arms && m.arms.length >= 2) { m.arms[0].rotation.set(-.95, 0, .12); m.arms[1].rotation.set(-.95, 0, -.12); }
    } else {
      m.visible = false;
      m.scale.set(1, 1, 1);
      m.position.set(0, .12, -.3);
      m.rotation.set(0, 0, 0);
    }
    mate.x = c.x; mate.z = c.z;
    mateShoot(dt, c.x, (c.y || 0) + 1.6, c.z, 45);
    if (mate.id === 'lucia' && !c.dead) { c.hp = Math.min(c.def.hp, c.hp + dt * (1 + lv)); if (c.dm && Math.abs(speedOf(c)) < 1) { mate.stuck += dt; if (mate.stuck > 6 - lv) { repair(c); mate.stuck = 0; bond(8); say(d.name, 'Good as new. Try not to do that again.'); } } else mate.stuck = 0; if (Math.abs(speedOf(c)) > 5) bond(dt * .3); }
    else bond(dt * .12);
    return;
  }
  if (mate.ride) { mate.ride.remove(m); scene.add(m); mate.ride = null; m.visible = true; m.scale.set(1, 1, 1); m.userData.cineHide = false; mate.x = P.x + 1.8; mate.z = P.z + 1.2; collide(mate, .4); }
  const foe = mateShoot(dt, mate.x, 1.45, mate.z, mate.order === 'rush' ? 55 : 38);
  let tx = P.x - Math.sin(camYaw + 2.3) * 2.2, tz = P.z - Math.cos(camYaw + 2.3) * 2.2, stop = 1;
  if (mate.order === 'hold') { tx = mate.hx; tz = mate.hz; }
  if (mate.order === 'rush' && foe) { tx = foe.x; tz = foe.z; stop = 9; }
  if (dist_ > 45 && mate.order !== 'hold') { mate.x = P.x + rand(-3, 3); mate.z = P.z + rand(-3, 3); collide(mate, .4); }
  const gap = Math.hypot(tx - mate.x, tz - mate.z), v = gap > stop ? Math.min(10, 2 + gap * 1.6) : 0;
  const face = foe ? Math.atan2(foe.x - mate.x, foe.z - mate.z) : v ? Math.atan2(tx - mate.x, tz - mate.z) : P.yaw;
  mate.yaw += angDiff(face, mate.yaw) * Math.min(1, dt * 10);
  if (v) { const a = Math.atan2(tx - mate.x, tz - mate.z); mate.x += Math.sin(a) * v * dt; mate.z += Math.cos(a) * v * dt; collide(mate, .4); }
  m.position.set(mate.x, 0, mate.z); m.rotation.set(0, mate.yaw, 0); animate(mate, dt, v, mate.aiming);
}
let lastMission = save.mission, lastFares = save.fares;
daemon('partner', 1, () => { if (save.mission > lastMission) bond(60); if (save.fares > lastFares) bond(20); lastMission = save.mission; lastFares = save.fares; });

/* partner and gun screen */
function openCrew() {
  if (state !== 'play' && state !== 'phone') return; state = 'phone'; firing = false; if (document.pointerLockElement) document.exitPointerLock();
  $('crewlist').innerHTML = Object.entries(PARTNERS).map(([id, d]) => { const known = save.partners[id] !== undefined, on = mate && mate.id === id; return `<button data-id="${id}" class="${on ? 'on' : ''}"><img alt="" src="${d.img || Sprites.url('portrait', d.face)}"><b>${d.name}</b><i>${d.role}${known ? ' · level ' + level(id) : ''}</i><span>${d.perk}</span><em>${on ? 'With you: send home' : known || !d.fee ? 'Call' : 'Hire $' + d.fee}</em></button>`; }).join('');
  for (const b of $('crewlist').children) b.onclick = () => { const id = b.dataset.id; if (mate && mate.id === id) { dismiss(); return openCrew(); } if (!hire(id)) return void ($('crewmsg').textContent = 'Not enough cash for that hire.'); closePhone(); };
  $('crewmsg').textContent = `$${save.money.toLocaleString()}. Partners level up from jobs, fares and fights.`;
  show('crew');
}
{ const s = document.createElement('div'); s.className = 'screen'; s.id = 'crew'; s.innerHTML = '<h2>Partners</h2><p id="crewmsg"></p><div id="crewlist"></div><div class="row"><button class="main" id="crewback">Close</button></div>'; $('app').appendChild(s); $('crewback').onclick = () => closePhone(); }
const _openPhone = openPhone;
openPhone = () => { _openPhone(); if (state !== 'phone') return; const b = document.createElement('button'); b.textContent = 'Partners'; b.onclick = openCrew; $('phonelist').appendChild(b); };
if (save.partner && PARTNERS[save.partner]) spawnMate(save.partner);

/* ================= input ================= */
const _action3 = action;
action = code => {
  if (state === 'phone' && code === 'KeyB') return closePhone();
  if (state === 'play') {
    if (code === 'KeyB') return openCrew();
    if (code === 'KeyV') return order();
    if (code === 'KeyC' && !P.car) return dodge();
    if (code === 'KeyQ') return cycleWeapon(1);
    if (code.startsWith('Digit')) { const n = +code.slice(5), i = n === 0 ? 9 : n - 1; if (n === 0 && P.weapon === 9 && save.owned[10]) P.weapon = 10; else if (save.owned[i]) P.weapon = i; else if (n === 0 && save.owned[10]) P.weapon = 10; return; }
  }
  _action3(code);
};
canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mouseup', e => { if (e.button === 2) aimHeld = false; });
addEventListener('blur', () => aimHeld = false);
if (TOUCH) {
  const btn = (label, right, bottom, down, up) => { const b = document.createElement('button'); b.textContent = label; b.style.cssText = `right:calc(${right}px + env(safe-area-inset-right));bottom:calc(${bottom}px + env(safe-area-inset-bottom))`; b.addEventListener('pointerdown', e => { e.preventDefault(); down(); }); if (up) for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, up); $('touch').appendChild(b); };
  btn('AIM', 92, 278, () => aimHeld = !aimHeld); btn('ROLL', 168, 186, dodge); btn('PARTNER', 16, 318, () => action('KeyB')); btn('ORDER', 92, 354, () => action('KeyV'));
}

/* ================= HUD and frame ================= */
const SCOPE_HTML = '<div class="sc-ring"><div class="sc-h"></div><div class="sc-v"></div><div class="sc-dot"></div><div class="sc-ticks-x"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="sc-ticks-y"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="sc-meta"><b id="sc-mag">8× MIL-DOT</b><span id="sc-rng">---M</span></div></div>';
for (const [id, html] of [['scope', SCOPE_HTML], ['mate', '<img alt=""><div><b></b><span></span><u><i></i></u></div>']]) { const e = document.createElement('div'); e.id = id; e.innerHTML = html; document.querySelector('.hud').appendChild(e); }
const stam = document.createElement('div'); stam.className = 'bar'; stam.innerHTML = '<i style="background:#8ff0a4"></i>'; $('bars').appendChild(stam);
let mateSig = '', scRngT = 0;
const _updateHud3 = updateHud;
updateHud = dt => {
  _updateHud3(dt);
  stam.firstChild.style.width = move.stamina * 100 + '%';
  const wDef = WEAPONS[P.weapon], sc = wDef.scope && aimAmt > .8;
  $('scope').style.display = sc ? 'block' : 'none';
  if (sc) {
    const mag = $('sc-mag'), rng = $('sc-rng');
    if (mag) mag.textContent = P.weapon === 15 ? '12× .50 BDC' : P.weapon === 14 ? '4× ACOG' : '8× MIL-DOT';
    if (rng && (scRngT -= dt) <= 0) {
      scRngT = .15;
      const aimD = new T.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      let dEst = wDef.range;
      for (const p of peds) if (!p.dead) { const vx = p.x - camera.position.x, vz = p.z - camera.position.z, dot = vx * aimD.x + vz * aimD.z; if (dot > 1 && dot < dEst && Math.hypot(vx - aimD.x * dot, vz - aimD.z * dot) < 2.2) dEst = Math.round(dot); }
      rng.textContent = (dEst | 0) + 'M';
    }
  }
  const cr = $('cross'), size = 6 + bloom * 14 + (P.car ? 0 : Math.hypot(move.vx, move.vz) * .9) * (1 - aimAmt); cr.style.width = cr.style.height = size + 'px'; cr.style.margin = -size / 2 + 'px'; if (sc) cr.style.display = 'none';
  const el = $('mate'); el.style.display = mate ? 'flex' : 'none';
  if (mate) {
    const d = PARTNERS[mate.id], sig = mate.id + level(mate.id) + mate.order + (mate.down > 0);
    if (sig !== mateSig) { mateSig = sig; el.querySelector('img').src = d.img || Sprites.url('portrait', d.face); el.querySelector('b').textContent = `${d.name} · ${d.role} ${level(mate.id)}`; el.querySelector('span').textContent = mate.down > 0 ? 'Down' : ORDERS[mate.order]; }
    el.querySelector('i').style.width = clamp(mate.hp, 0, 100) + '%';
  }
};
const _tick3 = tick;
tick = raw => {
  _tick3(raw);
  updateSkyDome(raw);
  if (state !== 'play' && state !== 'down') return;
  updateGuns(raw); updatePartner(raw); poseRunner(raw); updateStorm(raw); updateCarLooks();
  if (P.car) { move.vx = move.vz = 0; move.stamina = Math.min(1, move.stamina + raw / 4); }
  /* scoped view hides your own head */
  if (!P.car && state === 'play') P.mesh.visible = !(WEAPONS[P.weapon].scope && aimAmt > .6);
};
const _frameAmb = updateRain;
updateRain = dt => { _frameAmb(dt); Amb.update(dt); };
updateSkyDome(0);

