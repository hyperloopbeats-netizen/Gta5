/* ---------- water: deep and shallow colour, a second wave layer, foam on the sea wall, wakes, and ships in the bay ---------- */
{
  /* the sea shader: turquoise near the shore, deep blue further out, slow swells and a larger second ripple */
  const seaU = { uT: { value: 0 }, uBox: { value: new T.Vector2(XW, EDGE) } };
  const sm = sea.material;
  sm.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, seaU);
    sh.vertexShader = 'varying vec3 vSeaW;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vSeaW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'uniform float uT;\nuniform vec2 uBox;\nvarying vec3 vSeaW;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
  { vec2 sq = max(abs(vSeaW.xz) - uBox, 0.0); float shore = 1.0 - smoothstep(0.0, 170.0, length(sq));
    float swell = sin(vSeaW.x * .021 + uT * .6) * sin(vSeaW.z * .017 - uT * .45);
    diffuseColor.rgb = mix(vec3(.010, .075, .150), vec3(.035, .255, .300), shore) * (1.0 + swell * .07); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { vec3 n2 = texture2D(normalMap, vSeaW.xz * .011 + vec2(uT * .0035, -uT * .005)).xyz * 2.0 - 1.0;
    normal = normalize(normal + (viewMatrix * vec4(n2.x * .45, 0.0, n2.y * .45, 0.0)).xyz); }`);
  };
  sm.customProgramCacheKey = () => 'sea2'; sm.needsUpdate = true;

  /* foam where the waves hit the sea wall and the north pier */
  const foamM = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .45, depthWrite: false });
  const px = roadAt(4), foam = [flat(EDGE * 2 + 120, 1.6, foamM, 0, WATER + .05, SEA_Z - .9)];
  for (const s of [-1, 1]) { const f = flat(1.4, 61, foamM, px + s * 8.2, WATER + .05, -EDGE - 30.5); foam.push(f); }
  foam.push(flat(17.8, 1.4, foamM, px, WATER + .05, -EDGE - 61.2));

  /* wakes: white rings that spread and fade behind anything moving on the water */
  const ringTex = canvasTex(64, 64, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, w * .18, w / 2, w / 2, w / 2); r.addColorStop(0, '#0000'); r.addColorStop(.55, '#fff'); r.addColorStop(.75, '#ffffff66'); r.addColorStop(1, '#0000'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const WN = 140, wakeM = new T.MeshBasicMaterial({ map: ringTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  const wakeIM = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), wakeM, WN); wakeIM.frustumCulled = false; wakeIM.count = 0; scene.add(wakeIM);
  wakeIM.setColorAt(0, new T.Color(0));
  const wakes = [], wm = new T.Matrix4(), wq = new T.Quaternion(), wv = new T.Vector3(), ws = new T.Vector3(), wc = new T.Color(), up = new T.Vector3(0, 1, 0);
  const wake = (x, z, yaw, size, life) => { if (wakes.length >= WN) wakes.shift(); wakes.push({ x, z, yaw, size, life, age: 0 }); };
  function drawWakes(dt) {
    let n = 0;
    for (let i = wakes.length - 1; i >= 0; i--) { const w = wakes[i]; if ((w.age += dt) > w.life) wakes.splice(i, 1); }
    for (const w of wakes) {
      const k = w.age / w.life, s = w.size * (1 + k * 2.4);
      wq.setFromAxisAngle(up, w.yaw); wm.compose(wv.set(w.x, WATER + .07, w.z), wq, ws.set(s, 1, s * 1.6)); wakeIM.setMatrixAt(n, wm);
      wakeIM.setColorAt(n, wc.setScalar((1 - k) * .55)); n++;
    }
    wakeIM.count = n; wakeIM.instanceMatrix.needsUpdate = true; if (wakeIM.instanceColor) wakeIM.instanceColor.needsUpdate = true;
  }

  /* ships: low-poly hulls built from a few merged parts, one body mesh and one light mesh each */
  const shipM = new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .15, side: T.DoubleSide });
  const litM = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const B = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y, z);
  const hull = (w, l, h, bow) => { const s = new T.Shape(); s.moveTo(-w / 2, l / 2); s.lineTo(w / 2, l / 2); s.lineTo(w / 2, -l / 2 + bow); s.quadraticCurveTo(w * .3, -l / 2 + bow * .2, 0, -l / 2); s.quadraticCurveTo(-w * .3, -l / 2 + bow * .2, -w / 2, -l / 2 + bow); s.closePath(); return new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 4 }).rotateX(-Math.PI / 2).translate(0, -1.6, 0); };
  const mast = (r, h, x, y, z) => new T.CylinderGeometry(r * .7, r, h, 6).translate(x, y + h / 2, z);
  const sail = (h, len, x, y, z) => { const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(len, 0); s.lineTo(0, h); s.closePath(); return new T.ShapeGeometry(s).rotateY(Math.PI / 2).translate(x, y, z); };
  const BOX = [0xc0392b, 0x2e86c1, 0xf39c12, 0x27ae60, 0x8e44ad, 0xe7e2d6, 0x16a085, 0xd35400];
  const DESIGNS = {
    ferry: () => { const w = 12, l = 48, parts = [[hull(w, l, 4.4, 12), 0x1d3557], [B(w + .1, .5, l * .7, 0, 2.6, 2), 0xe63946]], lights = [];
      for (const [dw, dh, dl, y, z] of [[w * .88, 3, l * .62, 4.3, 2], [w * .72, 2.6, l * .44, 7.1, 1], [w * .5, 2.2, 7, 9.5, -6]]) { parts.push([B(dw, dh, dl, 0, y, z), 0xf1f2f4]); lights.push([B(dw + .08, .7, dl - 1.2, 0, y + .2, z), 0xffe9b0]); }
      parts.push([B(2.2, 3.4, 2.8, 0, 11, 8), 0xe63946], [B(2.3, .6, 2.9, 0, 12.8, 8), 0x1b1b1f]);
      lights.push([B(.4, .4, .4, -w / 2, 4, -l * .3), 0xff2020], [B(.4, .4, .4, w / 2, 4, -l * .3), 0x20ff60], [B(.3, .3, .3, 0, 13.6, -6), 0xffffff]);
      return { w, l, parts, lights }; },
    cargo: () => { const w = 18, l = 112, parts = [[hull(w, l, 6, 22), 0x2a2f38], [B(w + .2, 1.2, l * .78, 0, .1, 6), 0x8c2a22]], lights = [];
      for (let z = -l / 2 + 26; z < l / 2 - 26; z += 6.4) for (let x = -w / 2 + 2.6; x < w / 2 - 2; x += 2.6) { const n = 1 + ((x * 7 + z * 3) & 3) % 3; for (let k = 0; k < n; k++) parts.push([B(2.4, 2.5, 6, x, 5.7 + k * 2.6, z), BOX[(Math.abs(Math.round(x * 3 + z + k * 5))) % BOX.length]]); }
      parts.push([B(w * .8, 9, 9, 0, 9, l / 2 - 12), 0xeceff2], [B(w + 2, .6, 4, 0, 13.8, l / 2 - 14), 0xeceff2], [B(2, 5, 2, 0, 15, l / 2 - 6), 0x30343c], [mast(.25, 9, 0, 4.4, -l / 2 + 10), 0xd0d4da]);
      lights.push([B(w * .8 + .1, .8, 7, 0, 12, l / 2 - 12), 0xffe9b0], [B(.5, .5, .5, 0, 13.6, -l / 2 + 10), 0xffffff], [B(.5, .5, .5, -w / 2, 4.5, -l / 2 + 20), 0xff2020], [B(.5, .5, .5, w / 2, 4.5, -l / 2 + 20), 0x20ff60]);
      return { w, l, parts, lights }; },
    tug: () => { const w = 5, l = 15, parts = [[hull(w, l, 3, 4), 0xc0392b], [B(w * .7, 2.2, 5, 0, 2.5, 1), 0xf1f2f4], [B(w * .5, 1.4, 3, 0, 4.3, 1.2), 0xf1f2f4], [B(1, 2.4, 1, 0, 5, 3.8), 0x1b1b1f], [B(w + .3, .5, l * .9, 0, 1.4, 0), 0x2b2b2b]];
      return { w, l, parts, lights: [[B(w * .5 + .08, .5, 2.6, 0, 4.4, 1.2), 0xffe9b0], [B(.25, .25, .25, 0, 5.4, -.4), 0xffffff]] }; },
    sail: () => { const w = 3, l = 9, parts = [[hull(w, l, 2.2, 3), 0xf4f4f0], [B(w * .5, .7, 2.5, 0, 1, 1.2), 0xd8d2c4], [mast(.09, 11, 0, .6, -.6), 0xc8ccd2], [sail(10, 4.4, 0, 1.6, -.6), 0xfbfaf4], [sail(7, -3, 0, 1.6, -.8), 0xf1ede2]];
      return { w, l, parts, lights: [[B(.18, .18, .18, 0, 11.8, -.6), 0xffffff]] }; },
    fish: () => { const w = 4, l = 12, parts = [[hull(w, l, 2.6, 3.5), 0x1f7a7a], [B(w * .6, 2, 3, 0, 2, 2.6), 0xf1f2f4], [mast(.08, 6, 0, 1, -2), 0xc8ccd2], [B(3.2, .08, .08, 0, 5, -2), 0xc8ccd2], [B(w + .2, .4, l * .9, 0, 1.1, 0), 0xf39c12]];
      return { w, l, parts, lights: [[B(w * .6 + .08, .5, 2, 0, 2.4, 2.6), 0xffe9b0], [B(.2, .2, .2, 0, 7.1, -2), 0xffffff]] }; },
  };
  const built = {};
  const shipOf = kind => {
    const d = built[kind] || (built[kind] = (() => { const s = DESIGNS[kind](); return { ...s, body: mergeC(s.parts), lit: mergeC(s.lights) }; })());
    const g = new T.Group(); g.add(new T.Mesh(d.body, shipM), new T.Mesh(d.lit, litM)); scene.add(g); return { g, w: d.w, l: d.l };
  };
  /* each ship sails a calm loop: centre, radii, true ground speed in m/s and start angle */
  const ROUTES = [
    ['ferry', 0, SEA_Z - 230, 620, 110, 2.6, 0], ['cargo', -100, SEA_Z - 400, 900, 80, 1.35, 2], ['tug', px + 95, SEA_Z - 105, 60, 34, 1.25, 1],
    ['sail', -380, SEA_Z - 150, 120, 55, 1.1, 4], ['sail', 330, SEA_Z - 185, 140, 50, 1.2, 1.5], ['fish', -640, SEA_Z - 90, 70, 32, .9, 3],
    ['fish', 560, SEA_Z - 120, 80, 40, .85, 5], ['sail', -160, EDGE + 270, 220, 45, 1.15, 2], ['sail', 260, EDGE + 330, 180, 40, 1.0, 0],
  ];
  const ships = ROUTES.map(([kind, cx, cz, rx, rz, v, t]) => ({ kind, cx, cz, rx, rz, v, t, x: cx, z: cz, yaw: 0, wakeT: 0, ...shipOf(kind) }));
  /* a few more jet boats to take out: by the west and east sea wall */
  for (const x of [roadAt(1) + 11, roadAt(7) - 11]) { const b = makeCar('boat', x, -EDGE - 40, Math.PI); b.keep = true; }

  let hornT = 30;
  const pushOut = (c, s) => {
    const dx = c.x - s.x, dz = c.z - s.z, fs = Math.sin(s.yaw), fc = Math.cos(s.yaw), along = dx * fs + dz * fc, side = dx * fc - dz * fs;
    const hl = s.l / 2 + 2, hw = s.w / 2 + 1.6;
    if (Math.abs(along) > hl || Math.abs(side) > hw) return;
    const out = (side < 0 ? -hw : hw) - side; c.x += fc * out; c.z -= fs * out;
    const nx = fc * Math.sign(side || 1), nz = -fs * Math.sign(side || 1), vn = c.vx * nx + c.vz * nz; if (vn < 0) { c.vx -= nx * vn * 1.4; c.vz -= nz * vn * 1.4; }
  };
  function updateWater(dt) {
    seaU.uT.value += dt;
    foamM.opacity = .32 + Math.sin(seaU.uT.value * 1.7) * .14;
    const dark = darkness(), cam = camera.position;
    litM.color.setScalar(.25 + dark * 1.05);
    for (const s of ships) {
      const spdDiv = Math.max(10, Math.hypot(Math.sin(s.t) * s.rx, Math.cos(s.t) * s.rz));
      s.t += (s.v * dt) / spdDiv;
      s.x = s.cx + Math.cos(s.t) * s.rx; s.z = s.cz + Math.sin(s.t) * s.rz;
      s.yaw = Math.atan2(-Math.sin(s.t) * s.rx, Math.cos(s.t) * s.rz);
      const far = Math.abs(s.x - cam.x) > 700 || Math.abs(s.z - cam.z) > 700; s.g.visible = !far;
      if (far) continue;
      const bob = seaU.uT.value * 1.1 + s.cx;
      s.g.position.set(s.x, WATER + .2 + Math.sin(bob) * .12 * (12 / s.l + .3), s.z); s.g.rotation.set(Math.sin(bob * .8) * .015, s.yaw, Math.sin(bob) * (s.kind === 'sail' ? .06 : .02));
      if ((s.wakeT -= dt) <= 0 && Math.abs(s.x - cam.x) < 300 && Math.abs(s.z - cam.z) < 300) { s.wakeT = .35; wake(s.x - Math.sin(s.yaw) * s.l * .45, s.z - Math.cos(s.yaw) * s.l * .45, s.yaw, s.w * 1.1, 6); }
      for (const c of cars) if (c.def.boat && !c.dead) pushOut(c, s);
    }
    for (const c of cars) if (c.def.boat && (c.wakeT = (c.wakeT || 0) - dt) <= 0) { const v = Math.hypot(c.vx, c.vz); if (v > 2) { c.wakeT = .12; wake(c.x - Math.sin(c.yaw) * 2.6, c.z - Math.cos(c.yaw) * 2.6, c.yaw, 1.6 + v * .05, 3.2); } }
    drawWakes(dt);
    /* the ferry sounds its horn now and then when you are near the water */
    if ((hornT -= dt) <= 0) { hornT = rand(45, 80); const f = ships[0]; if (Math.hypot(f.x - P.x, f.z - P.z) < 260) { Audio_.tone(98, 1.5, .09, 'sawtooth'); Audio_.tone(73, 1.5, .09, 'sawtooth'); } }
  }
  const _tickW = tick;
  tick = dt => { _tickW(dt); if (state === 'play' || state === 'down') updateWater(dt); };
  /* ships show on the minimap */
  const _markersW = markers;
  markers = () => { const list = _markersW(); for (const s of ships) list.push({ x: s.x, z: s.z, c: '#bfe3ff', t: '◆' }); return list; };
}
