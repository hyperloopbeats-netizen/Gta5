/* =====================================================================
   EXTRAS: smaller improvements and upgrades that go with the big ones
   Improvements
   - Bullet impacts sound like what they hit: concrete, metal, glass,
     dirt or a body.
   - Spent casings tinkle when they land (gun-fx-ammo.js).
   - Rooms sound like rooms: more echo indoors, open air outdoors.
   - Dispatch, air unit and officer lines come over a police radio with
     a squelch and a voice.
   - The police tracker shows how many waves until the next gear upgrade.
   Upgrades
   - Big explosions leave a fire that burns and smokes for a few seconds.
   - Footsteps change with the ground: pavement, grass, wood and puddles.
   - Tyres hiss on wet roads.
   - A layered engine with gears: it revs up, shifts and drops back.
   - Police sirens wail and yelp through a horn speaker, with a Doppler
     shift as a cruiser passes you.
   ===================================================================== */
try {
  const HD = window.__hdAudio || {};
  const ctx = () => (Audio_.ctx && HD.G ? Audio_.ctx : null);
  const gateT = {};
  const gate = (k, ms) => { const n = performance.now(); if (n - (gateT[k] || 0) < ms) return false; gateT[k] = n; return true; };
  const vol = (x, z, r = 70) => clamp(1 - Math.hypot(x - P.x, z - P.z) / r, 0, 1);

  /* ---------- 1. impact sounds by surface ---------- */
  const _bulletEX = bullet;
  bullet = (o, d, range, dmg, from, visualFrom) => {
    const h = _bulletEX(o, d, range, dmg, from, visualFrom);
    if (!h || !h.point || !ctx()) return h;
    const v = vol(h.point.x, h.point.z, 60) * clamp(dmg / 40, .4, 1.3), pan = panOf(h.point.x, h.point.z);
    if (v < .03 || !gate('impact' + h.kind, 35)) return h;
    if (h.kind === 'wall') { SFX.hiss(v * .35, .09, 'bandpass', 1100, 500, 1.6, pan); SFX.osc(v * .18, .05, 'triangle', 420, 180, pan); }
    else if (h.kind === 'car') { for (const f of [2300, 3650]) SFX.osc(v * .12, .22, 'triangle', f * rand(.95, 1.05), f * .97, pan); SFX.hiss(v * .2, .05, 'highpass', 4200, 3000, 1, pan); }
    else if (h.kind === 'ground') SFX.hiss(v * .28, .12, 'lowpass', 700, 180, .8, pan);
    else if (h.kind === 'ped') { SFX.osc(v * .22, .08, 'sine', 160, 70, pan); SFX.hiss(v * .16, .06, 'bandpass', 900, 400, 1.4, pan); }
    return h;
  };

  /* ---------- 3. indoor echo ---------- */
  let roomT = 0, roomWet = .18;
  function stepRoom(dt) {
    if ((roomT -= dt) > 0 || !ctx()) return; roomT = .5;
    const indoors = (typeof inHouse === 'function' && inHouse()) || !!insideUnit || !!inner;
    const want = indoors ? .46 : .18;
    if (Math.abs(want - roomWet) > .01) { roomWet = want; HD.G.wet.gain.setTargetAtTime(want, Audio_.ctx.currentTime, .4); }
  }

  /* ---------- 4. police radio ---------- */
  let radio = null;
  const radioOut = ac => {
    if (radio && radio.ac === ac) return radio.node;
    const bp = ac.createBiquadFilter(), sh = ac.createWaveShaper(), g = ac.createGain(), curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * 3); }
    bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = 1.1; sh.curve = curve; g.gain.value = .7;
    bp.connect(sh).connect(g).connect(HD.G.bus);
    radio = { ac, node: bp }; return bp;
  };
  const _sayEX = say;
  say = (who, text) => {
    _sayEX(who, text);
    const ac = ctx(); if (!ac || !HD.tvTalk || !['Dispatch', 'Air unit', 'Officer'].includes(who) || !gate('radio', 1200)) return;
    SFX.hiss(.16, .12, 'highpass', 3000, 2400, .9);
    HD.tvTalk(ac, radioOut(ac), clamp(String(text).length * .045, .6, 2.4));
    setTimeout(() => SFX.hiss(.12, .09, 'highpass', 3200, 2600, .9), clamp(String(text).length * 45, 600, 2400) + 120);
  };

  /* ---------- 5. gear upgrade countdown on the police tracker ---------- */
  const trk = $('la-dispatch'), gearEl = document.createElement('b');
  gearEl.style.cssText = 'display:block;font:800 8.5px/1.2 var(--fl,sans-serif);letter-spacing:.08em;color:#ffb0bc;margin-top:2px';
  if (trk) trk.appendChild(gearEl);
  const GEAR_NAME = ['machine guns', 'grenades', 'rockets', 'gunships'];
  let hudT = 0;
  function stepGearHud(dt) {
    if ((hudT -= dt) > 0 || !trk) return; hudT = .5;
    const w = window.__lawArsenal ? window.__lawArsenal.track.tdWave || 0 : 0, tier = FXM.gearTier(w);
    if (!wanted || tier >= 4) { gearEl.textContent = wanted && tier >= 4 ? 'ALL GEAR IN PLAY' : ''; return; }
    const left = (tier + 1) * 5 - w;
    gearEl.textContent = `${GEAR_NAME[tier].toUpperCase()} IN ${left} WAVE${left === 1 ? '' : 'S'}`;
  }

  /* ---------- 6. lingering fires after big explosions ---------- */
  const fires = [];
  const _blastEX = blast;
  blast = (x, y, z, r, power) => { _blastEX(x, y, z, r, power); if (r >= 4.5 && fires.length < 8) { fires.push({ x, y: Math.max(0, y), z, t: rand(5, 8), r: Math.min(3, r * .35), k: 0 }); } };
  const _explodeEX = explode;
  explode = c => { _explodeEX(c); if (fires.length < 8) fires.push({ x: c.x, y: (c.y || 0) + .6, z: c.z, t: rand(6, 9), r: 1.4, k: 0 }); };
  function stepFires(dt) {
    for (let i = fires.length - 1; i >= 0; i--) {
      const f = fires[i]; f.t -= dt;
      if (f.t <= 0) { fires.splice(i, 1); continue; }
      if ((f.k -= dt) > 0 || Math.abs(f.x - P.x) > 110 || Math.abs(f.z - P.z) > 110) continue;
      f.k = .09;
      const a = rand(6.3), rr = rand(0, f.r);
      puff('fire', f.x + Math.cos(a) * rr, f.y + .3, f.z + Math.sin(a) * rr, 1, .4, .35, .5);
      if (Math.random() < .5) puff('smoke', f.x + Math.cos(a) * rr, f.y + 1.2, f.z + Math.sin(a) * rr, 1, .6, 1, 2.2);
      if (Math.random() < .08 && ctx()) SFX.hiss(.12 * vol(f.x, f.z, 40), .25, 'bandpass', 1400, 700, 1.2);
      if (!P.car && Math.hypot(P.x - f.x, P.z - f.z) < f.r + .6 && Math.abs((P.y || 0) - f.y) < 2) hurt(18 * dt);
    }
  }

  /* ---------- 7. footsteps by surface ---------- */
  const _noiseEX = Audio_.noise;
  Audio_.noise = (dur, v, freq, t, dest) => {
    if (dur === .05 && !t && !dest && (freq === 650 || freq === 2600) && ctx() && !P.car) {
      const wet = freq === 2600, indoors = (typeof inHouse === 'function' && inHouse()) || !!insideUnit || !!inner;
      const paved = (typeof onRoad === 'function' && onRoad(P.x, P.z)) || (typeof onAnyRoad10 === 'function' && onAnyRoad10(P.x, P.z, 4));
      if (wet) { SFX.hiss(v * 1.1, .14, 'bandpass', 2200, 1200, 1); SFX.hiss(v * .5, .2, 'highpass', 5000, 3500, .8, 0, .03); }
      else if (indoors) { SFX.osc(v * .9, .07, 'triangle', 210, 120); SFX.hiss(v * .5, .03, 'highpass', 3800, 2600, 1); }
      else if (paved) { SFX.hiss(v * .9, .035, 'highpass', 3400, 2200, 1.1); SFX.osc(v * .5, .05, 'sine', 120, 70); }
      else { SFX.hiss(v * 1.1, .11, 'bandpass', 2800, 1500, .8); }
      return;
    }
    return _noiseEX(dur, v, freq, t, dest);
  };

  /* ---------- 8-10. engine, wet tyres and sirens ---------- */
  let E = null;
  function engineSetup() {
    const ac = ctx(); if (!ac || E) return;
    const out = ac.createGain(); out.gain.value = 0; out.connect(HD.G.bus);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; lp.Q.value = 2; lp.connect(out);
    const osc = (type, k, g) => { const o = ac.createOscillator(), gn = ac.createGain(); o.type = type; o.frequency.value = 40 * k; gn.gain.value = g; o.connect(gn).connect(lp); o.start(); return o; };
    const o1 = osc('sawtooth', 1, .5), o2 = osc('square', .5, .35), o3 = osc('triangle', 2, .2);
    const intake = ac.createBufferSource(), inF = ac.createBiquadFilter(), inG = ac.createGain();
    intake.buffer = (() => { const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })(); intake.loop = true;
    inF.type = 'bandpass'; inF.frequency.value = 900; inF.Q.value = .8; inG.gain.value = .0;
    intake.connect(inF).connect(inG).connect(out); intake.start();
    /* tyres on a wet road */
    const tyre = ac.createBufferSource(), tf = ac.createBiquadFilter(), tg = ac.createGain();
    tyre.buffer = intake.buffer; tyre.loop = true; tf.type = 'highpass'; tf.frequency.value = 2400; tg.gain.value = 0; tyre.connect(tf).connect(tg).connect(HD.G.bus); tyre.start();
    /* siren: two oscillators through a horn speaker */
    const sOut = ac.createGain(); sOut.gain.value = 0;
    const horn = ac.createBiquadFilter(); horn.type = 'bandpass'; horn.frequency.value = 1100; horn.Q.value = .9;
    const sh = ac.createWaveShaper(), curve = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * 2.2); } sh.curve = curve;
    const s1 = ac.createOscillator(), s2 = ac.createOscillator(); s1.type = 'sawtooth'; s2.type = 'square'; s1.frequency.value = 700; s2.frequency.value = 702;
    const s2g = ac.createGain(); s2g.gain.value = .3;
    s1.connect(sh); s2.connect(s2g).connect(sh); sh.connect(horn).connect(sOut).connect(HD.G.bus);
    const sw = ac.createGain(); sw.gain.value = .5; sOut.connect(sw).connect(HD.G.send);
    s1.start(); s2.start();
    E = { ac, out, lp, o1, o2, o3, inF, inG, tg, sOut, s1, s2, gear: 1, rpm: .3, shiftT: 0, sirenPhase: 0, lastD: null };
  }
  const GEARS = [0, 8, 15, 23, 32, 43, 60];
  const _updateEX = Audio_.update;
  Audio_.update = (inCar, speed, siren) => {
    if (!ctx()) return _updateEX(inCar, speed, siren);
    if (!E) engineSetup();
    /* the core engine drone and siren are replaced below; the core still runs the rest */
    _updateEX(false, speed, 0);
    const ac = E.ac, t = ac.currentTime, c = P.car, sp = Math.abs(speed || 0);
    const kind = c ? (c.def.air ? 'air' : c.def.l < 2.6 ? 'bike' : c.type === 'truck' || c.type === 'van' || c.type === 'garbage' || c.type === 'firetruck' ? 'big' : 'car') : 'none';
    let g = 0, f = 40;
    if (inCar && kind !== 'none') {
      let gear = 1; while (gear < GEARS.length - 1 && sp > GEARS[gear]) gear++;
      if (gear !== E.gear) { E.shiftT = .12; E.gear = gear; }
      const lo = GEARS[gear - 1], hi = GEARS[gear], rpm = clamp((sp - lo) / Math.max(1, hi - lo), 0, 1) * .75 + .25;
      E.rpm += (rpm - E.rpm) * .2;
      if (E.shiftT > 0) E.shiftT -= 1 / 60;
      const base = kind === 'bike' ? 70 : kind === 'big' ? 26 : kind === 'air' ? 18 : 36, span = kind === 'bike' ? 190 : kind === 'big' ? 60 : kind === 'air' ? 10 : 110;
      f = base + E.rpm * span * (E.shiftT > 0 ? .8 : 1);
      g = kind === 'air' ? .05 : .085 + E.rpm * .04;
      E.lp.frequency.setTargetAtTime(300 + E.rpm * (kind === 'bike' ? 2600 : 1500), t, .05);
      E.inG.gain.setTargetAtTime(kind === 'air' ? .18 : .04 + E.rpm * .06, t, .1);
      E.inF.frequency.setTargetAtTime(kind === 'air' ? 300 + 40 * Math.abs(Math.sin(t * 24)) : 600 + E.rpm * 1400, t, .02);
    } else E.inG.gain.setTargetAtTime(0, t, .1);
    E.o1.frequency.setTargetAtTime(f, t, .04); E.o2.frequency.setTargetAtTime(f * .5, t, .04); E.o3.frequency.setTargetAtTime(f * 2, t, .04);
    E.out.gain.setTargetAtTime(g, t, .12);
    const rain = (typeof weather !== 'undefined' && weather.rain) || 0;
    E.tg.gain.setTargetAtTime(inCar && kind !== 'air' ? clamp(rain, 0, 1) * clamp(sp / 30, 0, 1) * .09 : 0, t, .2);
    /* siren with Doppler from the nearest chasing cruiser */
    let cop = null, cd = 1e9;
    if (siren > 0) for (const q of cars) if (q.type === 'police' && q.ai && !q.dead) { const d = dist(q, P); if (d < cd) { cd = d; cop = q; } }
    if (cop) {
      const radial = E.lastD === null ? 0 : (E.lastD - cd) * 60;       /* metres per second toward you */
      E.lastD = cd;
      const dop = 343 / (343 - clamp(radial, -40, 40));
      E.sirenPhase += 1 / 60;
      const yelp = wanted >= 3, cyc = yelp ? .32 : 2.4, u = (E.sirenPhase % cyc) / cyc, tri = u < .5 ? u * 2 : 2 - u * 2;
      const fs = (650 + tri * 750) * dop;
      E.s1.frequency.setTargetAtTime(fs, t, .02); E.s2.frequency.setTargetAtTime(fs * 1.003, t, .02);
      E.sOut.gain.setTargetAtTime(Math.min(.12, siren * 1.6), t, .15);
    } else { E.lastD = null; E.sOut.gain.setTargetAtTime(0, t, .2); }
  };

  const _tickEX = tick, exStep = FXM.guard('extras', dt => { stepRoom(dt); stepGearHud(dt); stepFires(dt); });
  tick = raw => { _tickEX(raw); exStep(Math.min(.05, Math.max(.001, raw || .016))); };
} catch (e) { console.error('extras: this feature failed to start and is off', e); }
