/* ---------- car lights: dim lenses by day, headlights and tail lights at night, bright brake and reverse lights ---------- */
{
  /* the lamp lenses are split into a front and a rear mesh, so each end can be lit on its own */
  const LENS = { off: .42, run: .72, on: 1.25 };
  const lens = k => new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: new T.Color(k, k, k) });
  const FM = { off: lens(LENS.off), on: lens(LENS.on), dead: lens(.18) }, RM = { off: lens(LENS.off), run: lens(LENS.run), on: lens(LENS.on), dead: lens(.18) };
  const halves = new Map();
  const split = geo => {
    if (halves.has(geo)) return halves.get(geo);
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position.array, col = g.attributes.color && g.attributes.color.array;
    const out = [[[], []], [[], []]];
    for (let t = 0; t < p.length; t += 9) {
      const side = p[t + 2] + p[t + 5] + p[t + 8] > 0 ? 0 : 1;
      for (let v = 0; v < 9; v++) { out[side][0].push(p[t + v]); out[side][1].push(col ? col[t + v] : 1); }
    }
    const make = ([pos, c]) => { const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); b.setAttribute('color', new T.Float32BufferAttribute(c, 3)); b.computeVertexNormals(); b.computeBoundingSphere(); return b; };
    const r = [make(out[0]), make(out[1])]; halves.set(geo, r); return r;
  };
  /* extra glow: brake lights are bigger and brighter than the night tail lights, reverse lights are white */
  const pts = (color, size, op) => new T.PointsMaterial({ map: blobTex, color, size, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending });
  const brakeM = pts(0xff1a1a, 1.9, 1), backM = pts(0xf4f6ff, 1.2, .9);
  glowWM.size = 2.1; glowWM.opacity = .95; glowRM.size = 1.15; glowRM.opacity = .7;
  function fit(c) {
    const d = c.d14; if (!d || d.lit) return;
    const lamp = d.g.children.find(o => o.material === lampsM); if (!lamp) return;
    const [front, rear] = split(lamp.geometry);
    lamp.geometry = front; lamp.material = FM.off;
    const back = new T.Mesh(rear, RM.off); d.g.add(back);
    const brake = new T.Points(d.gr.geometry, brakeM), rev = new T.Points(d.gr.geometry, backM);
    brake.visible = rev.visible = false; rev.scale.set(.55, 1, 1); c.mesh.add(brake, rev);
    d.lit = { front: lamp, back, brake, rev };
  }
  const _makeCarL = makeCar;
  makeCar = (...a) => { const c = _makeCarL(...a); fit(c); return c; };
  for (const c of cars) fit(c);

  /* the car you drive throws real light ahead at night */
  const beam = new T.SpotLight(0xfff1d6, 0, 46, .62, .55, 1.4), aim = new T.Object3D();
  beam.target = aim; scene.add(beam, aim);
  const ahead = new T.Vector3();
  function updateLights() {
    const dark = darkness(), night = dark > .3 || (weather.rain > .6 && dark > .1);
    lit15.color.setScalar(night ? 1.15 : .5);
    for (const c of cars) {
      const d = c.d14, L = d && d.lit; if (!L) continue;
      const on = !!c.driver && !c.dead, dm = c.dm, fOk = !(dm && dm.f > .3), bOk = !(dm && dm.b > .3), v = speedOf(c);
      const braking = on && bOk && !!c.braking, reverse = on && bOk && v < -.4 && !braking;
      L.front.material = !fOk ? FM.dead : on && night ? FM.on : FM.off;
      L.back.material = !bOk ? RM.dead : braking ? RM.on : on && night ? RM.run : RM.off;
      const near = d.g.visible;
      L.brake.visible = near && braking; L.rev.visible = near && reverse;
      d.gw.visible = d.gw.visible && fOk; d.gr.visible = d.gr.visible && bOk && !braking;
    }
    const c = P.car, want = c && !c.dead && night && !c.def.air && c.def.l > 2 && !(c.dm && c.dm.f > .3) && (save.vfxQ || 'auto') !== 'low';
    beam.intensity = want ? 70 * Math.min(1, dark * 1.4) : 0;
    if (want) {
      const s = Math.sin(c.yaw), co = Math.cos(c.yaw), y = (c.y || 0) + 1;
      beam.position.set(c.x + s * c.def.l * .5, y, c.z + co * c.def.l * .5);
      ahead.set(c.x + s * 18, (c.y || 0), c.z + co * 18); aim.position.copy(ahead); aim.updateMatrixWorld();
    }
  }
  const _tickL = tick;
  tick = dt => { _tickL(dt); if (state === 'play' || state === 'down') updateLights(); };
}
