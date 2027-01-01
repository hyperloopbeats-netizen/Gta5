/* =====================================================================
   HD AUDIO
   Every sound in the game is made in code, so "HD" here means better
   synthesis, not recordings (no sound files, nothing to license):
   - A studio chain on both audio contexts: a low cut, a glue
     compressor, a limiter and a generated stereo reverb, so sounds sit
     in a space instead of beeping in a void.
   - Audio_.tone and Audio_.noise, used by about 160 places, now have
     clean attacks (no clicks), softened square and saw waves, a
     second detuned voice, stereo pink noise and a touch of reverb.
   - Gunshots per gun class, explosions, glass and body thuds are
     rendered once at start-up in an OfflineAudioContext with layered
     transients, bodies, sub drops, mechanics and street echoes, then
     played back with small random pitch changes.
   - Screams and crowds use a formant voice (vocal tract filters on a
     glottal buzz with breath, vibrato and jitter) instead of a filtered
     saw wave.
   - The built-in music is re-voiced: sampled-style drums, a filtered
     bass, detuned pads and an echoing lead, through the same studio.
   - The home TV gets a speaker and room sound and a talking voice.
   ===================================================================== */
try {
  const HD = { ready: false, bufs: {}, live: 0 };
  const MAX_LIVE = TOUCH ? 36 : 56;

  /* ---------- shared pieces ---------- */
  function pinkNoise(ac, secs = 2) {
    const n = Math.floor(ac.sampleRate * secs), buf = ac.createBuffer(2, n, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch); let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < n; i++) {
        const w = Math.random() * 2 - 1;
        b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852; b3 = .8665 * b3 + w * .3104856; b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362) * .11; b6 = w * .115926;
      }
    }
    return buf;
  }
  function whiteNoise(ac, secs = 1) {
    const n = Math.floor(ac.sampleRate * secs), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }
  /* a stereo room: early reflections then a darkening exponential tail */
  function impulse(ac, secs = 2.2, decay = 3.2, early = [[.011, .5], [.019, .35], [.027, .3], [.041, .22], [.063, .16]]) {
    const n = Math.floor(ac.sampleRate * secs), buf = ac.createBuffer(2, n, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch); let lp = 0;
      for (let i = 0; i < n; i++) {
        const t = i / n, k = .25 + t * .7;           /* the tail gets darker as it fades */
        lp = lp + (Math.random() * 2 - 1 - lp) * (1 - k);
        d[i] = lp * Math.pow(1 - t, decay) * .6;
      }
      for (const [at, g] of early) { const i = Math.floor((at + ch * .0037) * ac.sampleRate); if (i < n) d[i] += g * (ch ? .9 : 1); }
    }
    return buf;
  }
  function studio(ac, dest, wetLevel = .2) {
    const bus = ac.createGain(), hp = ac.createBiquadFilter(), comp = ac.createDynamicsCompressor(), lim = ac.createDynamicsCompressor(), send = ac.createGain(), verb = ac.createConvolver(), wet = ac.createGain();
    hp.type = 'highpass'; hp.frequency.value = 26; hp.Q.value = .6;
    comp.threshold.value = -18; comp.knee.value = 14; comp.ratio.value = 3; comp.attack.value = .008; comp.release.value = .24;
    lim.threshold.value = -2.5; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .09;
    verb.buffer = impulse(ac); wet.gain.value = wetLevel;
    bus.connect(hp).connect(comp).connect(lim).connect(dest);
    send.connect(verb).connect(wet).connect(comp);
    return { bus, send, wet, comp };
  }

  /* ---------- the game context (effects and the car radio) ---------- */
  let G = null, pink = null;
  function setup() {
    const ac = Audio_.ctx; if (!ac || G) return;
    G = HD.G = studio(ac, ac.destination, .18);
    pink = pinkNoise(ac);
    /* effects and music now go through the studio instead of straight out */
    try { Audio_.out.disconnect(); Audio_.out.connect(G.bus); const s = ac.createGain(); s.gain.value = .35; Audio_.out.connect(s); s.connect(G.send); } catch (e) { G = null; return; }
    if (Audio_.musicOut) { try { const eq = ac.createBiquadFilter(); eq.type = 'lowshelf'; eq.frequency.value = 160; eq.gain.value = 2.5; Audio_.musicOut.disconnect(); Audio_.musicOut.connect(eq).connect(G.bus); } catch (e) {} }
    renderAll(ac.sampleRate);
  }
  const _initHD = Audio_.init;
  Audio_.init = () => { _initHD(); setup(); };

  /* ---------- HD tone and noise for the whole game ---------- */
  const _toneLQ = Audio_.tone, _noiseLQ = Audio_.noise;
  const soft = { square: 7, sawtooth: 9 };
  Audio_.tone = (f, dur, vol, type, t, dest) => {
    const ac = Audio_.ctx; if (!ac || !G || dest) return _toneLQ(f, dur, vol, type, t, dest);
    if (!(vol > .003) || HD.live > MAX_LIVE) return;
    t = t || ac.currentTime; type = type || 'square'; dur = Math.max(.02, dur);
    const g = ac.createGain(), o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = rand(-4, 4);
    let head = o;
    if (soft[type]) { const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(14000, f * soft[type]); lp.Q.value = .5; o.connect(lp); head = lp; }
    const a = Math.min(.006, dur * .15);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    head.connect(g).connect(Audio_.out);
    o.start(t); o.stop(t + dur + .03); HD.live++; o.onended = () => HD.live--;
    if (type !== 'sine' && dur > .05) {
      const o2 = ac.createOscillator(), g2 = ac.createGain(); o2.type = type === 'square' ? 'triangle' : type; o2.frequency.setValueAtTime(f, t); o2.detune.value = 7;
      g2.gain.setValueAtTime(.0001, t); g2.gain.linearRampToValueAtTime(vol * .3, t + a); g2.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o2.connect(g2).connect(head === o ? g : head); o2.start(t); o2.stop(t + dur + .03);
    }
  };
  Audio_.noise = (dur, vol, freq, t, dest) => {
    const ac = Audio_.ctx; if (!ac || !G || dest) return _noiseLQ(dur, vol, freq, t, dest);
    if (!(vol > .005)) return;
    /* the old code plays gunfire and explosions as plain noise; those get the rendered sounds instead */
    if (!t && dur >= .1 && dur <= .13 && (freq === 2400 || freq === 2500) && HD.bufs.pistol) return playBuf(HD.bufs[pick(['pistol', 'pistol', 'smg', 'rifle'])], vol * 1.15, rand(-.5, .5), rand(.93, 1.05), .5);
    if (!t && dur >= .45 && freq <= 620 && HD.bufs.boom0) return playBuf(HD.bufs['boom' + (Math.random() * 3 | 0)], Math.min(1.2, vol * 1.25), 0, rand(.9, 1.06), .7);
    if (HD.live > MAX_LIVE) return;
    t = t || ac.currentTime;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = pink; f.type = 'lowpass'; f.frequency.value = Math.min(16000, freq * 1.25); f.Q.value = .7;
    const a = Math.min(.004, dur * .2);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol * 1.6, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    let out = g;
    if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = rand(-.2, .2); g.connect(p); out = p; }
    s.connect(f).connect(g); out.connect(Audio_.out);
    s.start(t, rand(0, 1.5)); s.stop(t + dur + .03); HD.live++; s.onended = () => HD.live--;
  };

  function playBuf(buf, vol, pan = 0, rate = 1, wet = .3, at = 0) {
    const ac = Audio_.ctx; if (!ac || !G || !buf || !(vol > .004) || HD.live > MAX_LIVE) return;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vol;
    let out = g;
    if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); out = p; }
    s.connect(g); out.connect(G.bus);
    if (wet > 0) { const w = ac.createGain(); w.gain.value = wet; out.connect(w).connect(G.send); }
    const t = ac.currentTime + at; s.start(t); HD.live++; s.onended = () => HD.live--;
  }

  /* ---------- rendered sounds (gunshots, explosions, glass, thuds) ---------- */
  const GUNS = {
    pistol: { body: 2600, sub: 150, len: .14, mech: 'slide', act: .09, tail: .9, crack: .7 },
    magnum: { body: 1800, sub: 95, len: .22, mech: 'revolver', act: .2, tail: 1.2, crack: .9 },
    smg: { body: 3300, sub: 180, len: .1, mech: 'bolt', act: .05, tail: .7, crack: .55 },
    shotgun: { body: 1200, sub: 70, len: .3, mech: 'pump', act: .32, tail: 1.5, crack: .8 },
    rifle: { body: 2400, sub: 120, len: .15, mech: 'bolt', act: .07, tail: 1.2, crack: 1 },
    dmr: { body: 2000, sub: 100, len: .19, mech: 'bolt', act: .1, tail: 1.4, crack: 1.1 },
    sniper: { body: 1500, sub: 60, len: .3, mech: 'cycle', act: .42, tail: 2, crack: 1.3 },
    anti: { body: 900, sub: 38, len: .45, mech: 'heavy', act: .5, tail: 2.4, crack: 1.5 },
    mg: { body: 2100, sub: 100, len: .13, mech: 'belt', act: .06, tail: 1.1, crack: .9 },
    minigun: { body: 2600, sub: 130, len: .08, mech: 'none', act: 0, tail: .6, crack: .6 },
    launcher: { body: 700, sub: 55, len: .5, mech: 'none', act: 0, tail: 1.6, crack: .5 },
  };
  function offline(sr, secs, draw) {
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OAC) return Promise.resolve(null);
    const ac = new OAC(2, Math.floor(sr * secs), sr), out = ac.createGain(); out.connect(ac.destination);
    draw(ac, out);
    return ac.startRendering ? ac.startRendering() : Promise.resolve(null);
  }
  /* small building blocks inside an offline render */
  function nz(ac, dest, buf, t, dur, vol, type, f0, f1, q = .8, attack = .002) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; s.loop = true;
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f).connect(g).connect(dest); s.start(t, Math.random()); s.stop(t + dur + .02);
  }
  function os(ac, dest, t, dur, vol, type, f0, f1, attack = .002) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(dest); o.start(t); o.stop(t + dur + .02);
  }
  /* an outdoor street: slap-back echoes off buildings and a long soft tail */
  function street(ac, secs) {
    return impulse(ac, secs, 2.4, [[.0, 1], [.058, .42], [.097, .3], [.151, .22], [.236, .16], [.33, .1]]);
  }
  function renderGun(sr, cls) {
    const g = GUNS[cls];
    return offline(sr, g.tail + .6, (ac, out) => {
      const wn = whiteNoise(ac, 1), dry = ac.createGain(), rv = ac.createConvolver(), wet = ac.createGain();
      dry.gain.value = .9; rv.buffer = street(ac, g.tail); wet.gain.value = .45;
      dry.connect(out); dry.connect(rv).connect(wet).connect(out);
      nz(ac, dry, wn, 0, .018, .9 * g.crack, 'highpass', 5200, 2600, .9, .0008);          /* supersonic crack */
      nz(ac, dry, wn, .001, g.len, 1, 'lowpass', g.body * 2, g.body * .16, .7, .0015);     /* muzzle blast body */
      nz(ac, dry, wn, .003, g.len * .7, .45, 'bandpass', g.body * .7, g.body * .3, 1.2);   /* mid crunch */
      os(ac, dry, 0, g.len * 1.2, .9, 'sine', g.sub * 2.4, g.sub * .45);                   /* chest punch */
      os(ac, dry, 0, g.len * .6, .35, 'triangle', g.sub * 4, g.sub);
      const a = g.act;
      if (g.mech === 'pump') { nz(ac, dry, wn, a, .07, .28, 'bandpass', 2400, 1200, 2.5); nz(ac, dry, wn, a + .15, .07, .26, 'bandpass', 1700, 3000, 2.5); os(ac, dry, a + .16, .04, .1, 'square', 900, 500); }
      else if (g.mech === 'cycle' || g.mech === 'heavy') { os(ac, dry, a, .05, .16, 'square', 820, 440); nz(ac, dry, wn, a + .06, .09, .22, 'bandpass', 2700, 1200, 2.5); os(ac, dry, a + .19, .05, .18, 'triangle', 540, 280); }
      else if (g.mech === 'revolver') { os(ac, dry, a, .03, .14, 'square', 1400, 900); os(ac, dry, a + .02, .05, .1, 'triangle', 700, 400); }
      else if (g.mech === 'slide' || g.mech === 'bolt') { nz(ac, dry, wn, a, .035, .16, 'highpass', 4200, 2600, 1.4); os(ac, dry, a, .02, .06, 'square', 2200, 1400); }
      else if (g.mech === 'belt') { os(ac, dry, a, .03, .12, 'triangle', 1500, 900); nz(ac, dry, wn, a, .03, .08, 'highpass', 5000, 3000, 1); }
    });
  }
  function renderBoom(sr, v) {
    return offline(sr, 3.4, (ac, out) => {
      const wn = whiteNoise(ac, 2), pn = pinkNoise(ac, 2), dry = ac.createGain(), rv = ac.createConvolver(), wet = ac.createGain();
      rv.buffer = street(ac, 2.6); wet.gain.value = .5; dry.connect(out); dry.connect(rv).connect(wet).connect(out);
      nz(ac, dry, wn, 0, .05, .9, 'highpass', 3000, 1200, .8, .001);                     /* the crack */
      nz(ac, dry, pn, 0, 1.6 + v * .3, 1.2, 'lowpass', 1800 - v * 300, 90, .8, .004);     /* the blast */
      os(ac, dry, 0, 1.1, 1.1, 'sine', 70 - v * 8, 24, .004);                             /* sub thump */
      os(ac, dry, .02, .6, .5, 'triangle', 120, 40);
      nz(ac, dry, pn, .2, 2.4, .5, 'lowpass', 500, 60, .6, .3);                          /* rolling rumble */
      for (let k = 0; k < 26 + v * 8; k++) { const t = .08 + Math.random() * 1.5; nz(ac, dry, wn, t, rand(.01, .04), rand(.05, .22) * (1 - t / 1.7), 'bandpass', rand(1500, 6000), rand(800, 3000), 2); } /* debris */
    });
  }
  function renderGlass(sr) {
    return offline(sr, 1.4, (ac, out) => {
      const wn = whiteNoise(ac, 1), rv = ac.createConvolver(), wet = ac.createGain(), dry = ac.createGain();
      rv.buffer = impulse(ac, 1.1, 3); wet.gain.value = .4; dry.connect(out); dry.connect(rv).connect(wet).connect(out);
      nz(ac, dry, wn, 0, .03, .8, 'highpass', 6000, 3500, .9, .0008);
      nz(ac, dry, wn, 0, .45, .35, 'highpass', 4200, 2400, .7);
      for (let k = 0; k < 34; k++) { const t = Math.random() * .6; os(ac, dry, t, rand(.04, .35), rand(.04, .16) * (1 - t), 'sine', rand(2600, 9500), rand(2200, 8000)); }
    });
  }
  function renderThud(sr) {
    return offline(sr, .5, (ac, out) => {
      const pn = pinkNoise(ac, .5);
      os(ac, out, 0, .22, .9, 'sine', 110, 38, .003); nz(ac, out, pn, 0, .14, .6, 'lowpass', 500, 120, .8);
      nz(ac, out, pn, .0, .04, .3, 'bandpass', 1400, 700, 1.5);
    });
  }
  function renderDrums(sr) {
    const kick = offline(sr, .5, (ac, out) => { os(ac, out, 0, .42, 1, 'sine', 160, 42, .001); os(ac, out, 0, .012, .5, 'square', 1800, 900, .0005); });
    const snare = offline(sr, .4, (ac, out) => { const wn = whiteNoise(ac, .5); nz(ac, out, wn, 0, .22, .7, 'bandpass', 3800, 1800, .7, .001); os(ac, out, 0, .12, .5, 'triangle', 240, 160); nz(ac, out, wn, 0, .3, .25, 'highpass', 7000, 5000, .6); });
    const hat = offline(sr, .12, (ac, out) => { const wn = whiteNoise(ac, .2); nz(ac, out, wn, 0, .07, .6, 'highpass', 9000, 7000, .8, .0005); });
    const clap = offline(sr, .4, (ac, out) => { const wn = whiteNoise(ac, .5); for (const t of [0, .011, .023, .036]) nz(ac, out, wn, t, t === .036 ? .25 : .02, .6, 'bandpass', 1500, 1100, 1.6, .0008); });
    return Promise.all([kick, snare, hat, clap]).then(([k, s, h, c]) => ({ kick: k, snare: s, hat: h, clap: c }));
  }
  function renderAll(sr) {
    if (HD.rendering) return; HD.rendering = true;
    const jobs = Object.keys(GUNS).map(cls => renderGun(sr, cls).then(b => { if (b) HD.bufs[cls] = b; }));
    for (let v = 0; v < 3; v++) jobs.push(renderBoom(sr, v).then(b => { if (b) HD.bufs['boom' + v] = b; }));
    jobs.push(renderGlass(sr).then(b => { if (b) HD.bufs.glass = b; }), renderThud(sr).then(b => { if (b) HD.bufs.thud = b; }));
    jobs.push(renderDrums(sr).then(d => { HD.drums = d; }));
    Promise.all(jobs).then(() => { HD.ready = true; }).catch(() => {});
  }

  /* ---------- the formant voice for screams ---------- */
  const VOWELS = { ah: [[850, 1], [1220, .55], [2810, .3]], ee: [[310, 1], [2300, .6], [3000, .32]], oh: [[500, 1], [900, .5], [2600, .2]] };
  let voices = 0;
  const gritCurve = (() => { const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(x * 2.2) * .8; } return c; })();
  function voice(vol, pan, at, female, dur, vowel = 'ah', toVowel = 'ee', o = {}) {
    const ac = Audio_.ctx; if (!ac || !G || voices > 6 || HD.live > MAX_LIVE) return false;
    const t = ac.currentTime + at, base = female ? rand(420, 640) : rand(230, 360);
    const src = ac.createOscillator(), vib = ac.createOscillator(), vibG = ac.createGain(), jit = ac.createOscillator(), jitG = ac.createGain(), mix = ac.createGain(), env = ac.createGain();
    src.type = 'sawtooth';
    src.frequency.setValueAtTime(base * .85, t); src.frequency.linearRampToValueAtTime(base * rand(1.35, 1.75), t + dur * .25); src.frequency.linearRampToValueAtTime(base * rand(1.1, 1.3), t + dur * .7); src.frequency.linearRampToValueAtTime(base * .7, t + dur);
    vib.frequency.value = rand(5.2, 7.2); vibG.gain.value = base * .03; vib.connect(vibG).connect(src.frequency);
    jit.type = 'square'; jit.frequency.value = rand(11, 17); jitG.gain.value = base * .012; jit.connect(jitG).connect(src.frequency);
    const shift = female ? 1.12 : 1;
    for (let k = 0; k < 3; k++) {
      const b = ac.createBiquadFilter(), bg = ac.createGain(), [f0, g0] = VOWELS[vowel][k], [f1] = VOWELS[toVowel][k];
      b.type = 'bandpass'; b.Q.value = 7 + k * 3; b.frequency.setValueAtTime(f0 * shift, t); b.frequency.linearRampToValueAtTime(f1 * shift, t + dur * .4); b.frequency.linearRampToValueAtTime(f0 * shift, t + dur);
      bg.gain.value = g0 * 3.2; src.connect(b).connect(bg).connect(mix);
    }
    /* breath: noise through the top formant */
    const br = ac.createBufferSource(), bf = ac.createBiquadFilter(), bgain = ac.createGain(); br.buffer = pink; br.loop = true; bf.type = 'bandpass'; bf.frequency.value = 2600; bf.Q.value = 1.2; bgain.gain.value = .5;
    br.connect(bf).connect(bgain).connect(mix);
    /* a voice that strains: a little grit, and for some a crack up in pitch halfway */
    if (o.crack) { src.frequency.setValueAtTime(base * rand(1.5, 1.9), t + dur * .42); src.frequency.linearRampToValueAtTime(base * rand(1.9, 2.3), t + dur * .5); }
    env.gain.setValueAtTime(.0001, t); env.gain.linearRampToValueAtTime(vol, t + .05); env.gain.setValueAtTime(vol * .9, t + dur * .7); env.gain.exponentialRampToValueAtTime(.0001, t + dur);
    const grit = ac.createWaveShaper(); grit.curve = gritCurve; grit.oversample = '2x';
    /* distance: far screams lose their top end (air and walls) */
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.lp || 12000; lp.Q.value = .5;
    let out = lp;
    if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = clamp(pan || 0, -1, 1); lp.connect(p); out = p; }
    mix.connect(grit).connect(env).connect(lp); out.connect(G.bus); const w = ac.createGain(); w.gain.value = o.wet !== undefined ? o.wet : .35; out.connect(w).connect(G.send);
    for (const o of [src, vib, jit]) { o.start(t); o.stop(t + dur + .05); }
    br.start(t, Math.random()); br.stop(t + dur + .05);
    voices++; HD.live++; src.onended = () => { voices--; HD.live--; };
    return true;
  }

  /* ---------- SFX in HD ---------- */
  const LQ = { ...SFX };
  SFX.gun = (i, vol) => { const b = HD.bufs[FXM.weaponClass(i)]; if (!b) return LQ.gun(i, vol); playBuf(b, 1.05 * vol, rand(-.06, .06), rand(.97, 1.03), .45); };
  SFX.scream = (vol, pan, at = 0, o = {}) => { if (!(vol > .01)) return; if (!voice(vol * 1.4, pan, at, o.female !== undefined ? o.female : Math.random() < .55, rand(.6, 1.15), pick(['ah', 'ah', 'oh']), pick(['ee', 'ah']), { crack: Math.random() < .35, ...o })) LQ.scream(vol, pan, at); };
  /* a scream from a place in the world: quieter, later (sound takes time to travel),
     duller and more echoey the farther away it is, and panned to where it is */
  SFX.screamAt = (x, z, k = 1, at = 0) => {
    const d = Math.hypot(x - P.x, z - P.z); if (d > 140) return;
    const vol = k * .42 / (1 + Math.pow(d / 11, 1.45)), lp = 11000 - 10000 * clamp(d / 90, 0, 1);
    SFX.scream(vol, typeof panOf === 'function' ? panOf(x, z) : 0, at + d / 343, { lp, wet: .2 + clamp(d / 70, 0, 1) * .55 });
  };
  SFX.crowd = (vol, n = 4) => {
    if (!SFX.gate('crowdHD', 1400) || !(vol > .01)) return;
    /* the crowd screams from where its people really are, so near ones are loud and far ones faint */
    const near = typeof peds !== 'undefined' ? peds.filter(p => !p.dead && !p.cop && Math.abs(p.x - P.x) < 70 && Math.abs(p.z - P.z) < 70).sort(() => Math.random() - .5).slice(0, n) : [];
    if (near.length) near.forEach((p, i) => SFX.screamAt(p.x, p.z, rand(.7, 1.1) * clamp(vol * 3, .5, 1.3), i * rand(.08, .3)));
    else for (let i = 0; i < n; i++) SFX.scream(vol * rand(.5, 1), rand(-.9, .9), i * rand(.08, .3));
    Audio_.noise(1.4, vol * .25, 900);
  };
  SFX.glass = vol => { if (!SFX.gate('glassHD', 90)) return; if (!HD.bufs.glass) return LQ.glass(vol); playBuf(HD.bufs.glass, vol * 1.1, rand(-.3, .3), rand(.85, 1.2), .35); };
  SFX.thud = vol => { if (!SFX.gate('thudHD', 90)) return; if (!HD.bufs.thud) return LQ.thud(vol); playBuf(HD.bufs.thud, vol, 0, rand(.85, 1.15), .2); };
  SFX.splat = vol => { if (!SFX.gate('splatHD', 80)) return; SFX.hiss(vol * .9, .16, 'bandpass', 1700, 280, 1.3); SFX.hiss(vol * .4, .09, 'lowpass', 600, 150, .7); };
  SFX.horn = (vol, pan) => { if (!SFX.gate('horn', 2200)) return; const f = rand(340, 410); for (const k of [1, 1.26]) SFX.osc(vol * .22, .55, 'sawtooth', f * k, f * k * .995, pan, 0, .025); SFX.hiss(vol * .06, .5, 'bandpass', 420, 400, 4, pan, 0, .03); };
  SFX.alarm = () => { for (let i = 0; i < 8; i++) { const f = i % 2 ? 1180 : 880; SFX.osc(.1, .16, 'triangle', f, f, 0, i * .17); SFX.osc(.05, .16, 'sine', f * 2.01, f * 2, 0, i * .17); } };
  SFX.boom = (vol, pan = 0) => { const b = HD.bufs['boom' + (Math.random() * 3 | 0)]; if (b) playBuf(b, vol, pan, rand(.9, 1.06), .7); else Audio_.noise(1.2, vol, 420); };

  /* ---------- HD built-in music (engine9's moods) ---------- */
  let M = null, musicStudio = null;
  /* the music context's studio; the home's indoor filter feeds it (modules/home-experience.js) */
  HD.musicIn = ac => {
    if (!musicStudio || musicStudio.ac !== ac) { const st = studio(ac, ac.destination, .24); musicStudio = { ac, st }; }
    return musicStudio.st.bus;
  };
  function musicSetup() {
    const ac = music.ac; if (!ac || M || !music.synthG) return;
    HD.musicIn(ac);
    const st = musicStudio.st;
    const delay = ac.createDelay(1), fb = ac.createGain(), dl = ac.createGain(); delay.delayTime.value = .36; fb.gain.value = .32; dl.gain.value = .22;
    delay.connect(fb).connect(delay); delay.connect(dl).connect(music.synthG);
    const inst = ac.createGain(); inst.connect(music.synthG);
    const s = ac.createGain(); s.gain.value = .5; music.synthG.connect(s).connect(st.send);
    M = { ac, delay, inst };
  }
  const _unlockHD = unlockMusic;
  unlockMusic = () => { _unlockHD(); musicSetup(); };
  function drum(buf, vol, at, rate = 1) { if (!buf) return; const s = M.ac.createBufferSource(), g = M.ac.createGain(); s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(M.inst); s.start(at); }
  function synth(f, dur, vol, at, wave, cut, res = 1, voicesN = 2, send = 0) {
    const ac = M.ac, g = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = res;
    lp.frequency.setValueAtTime(cut * 2.2, at); lp.frequency.exponentialRampToValueAtTime(Math.max(120, cut * .5), at + dur);
    g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(vol, at + Math.min(.02, dur * .2)); g.gain.exponentialRampToValueAtTime(.0001, at + dur);
    lp.connect(g).connect(M.inst); if (send) { const w = ac.createGain(); w.gain.value = send; g.connect(w).connect(M.delay); }
    for (let v = 0; v < voicesN; v++) { const o = ac.createOscillator(); o.type = wave; o.frequency.value = f; o.detune.value = (v - (voicesN - 1) / 2) * 9; o.connect(lp); o.start(at); o.stop(at + dur + .05); }
  }
  function pad(freqs, dur, vol, at) {
    const ac = M.ac, g = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; lp.Q.value = .4;
    g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(vol, at + dur * .3); g.gain.linearRampToValueAtTime(vol * .8, at + dur * .8); g.gain.linearRampToValueAtTime(.0001, at + dur);
    lp.connect(g).connect(M.inst);
    for (const f of freqs) for (const dt of [-11, 0, 11]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dt; o.connect(lp); o.start(at); o.stop(at + dur + .05); }
  }
  const _updateMusicHD = updateMusic;
  updateMusic = dt => {
    if (!music.ac) return;
    if (!M) musicSetup();
    if (!M || !HD.drums) return _updateMusicHD(dt);
    /* same mood rules as engine9, with the built-in station re-voiced */
    const m = moodNow(), dark = darkness();
    let near = 0; if (dark > .45 && !P.car && !wanted) for (const [, x, z] of nightSpots) near = Math.max(near, clamp(1 - (Math.hypot(P.x - x, P.z - z) - 8) / 30, 0, 1));
    const club = near > .15, key = club ? 'dance' : m;
    if (m !== music.want) { music.want = m; music.hold = .7; }
    if ((music.hold -= dt) <= 0 && music.want !== music.mood) { music.mood = music.want; music.started = false; }
    const audible = music.on && soundOn;
    if (!music.started) { music.started = true; playMood(audible ? music.mood : null); }
    const d = music.decks[music.live]; if (d.mood) fadeTo(d, audible ? (club ? .75 * (1 - near) : .75) : 0);
    const own = !club && music.lists[music.mood].length, t = music.ac.currentTime, s = SYNTH[key];
    music.synthG.gain.setTargetAtTime(!audible || own ? 0 : club ? .5 * near : music.mood === 'chase' ? .3 : .18, t, .5);
    if (!audible || own) { music.next = t; return; }
    if (music.next < t - .2) music.next = t;
    const D = HD.drums;
    while (music.next < t + .2) {
      const sd = 60 / s.bpm / 4, i = music.step, root = s.root + s.prog[(i >> 4) % 4], at = music.next, swing = i % 2 ? sd * .08 : 0;
      if (i % s.kick === 0) drum(D.kick, .9, at);
      if (i % 8 === 4 && s.kick <= 8) drum(key === 'dance' || key === 'drive' ? D.clap : D.snare, .5, at);
      if (i % s.hat === s.hat >> 1) drum(D.hat, .22 + (i % 4 === 2 ? .1 : 0), at + swing, rand(.95, 1.05));
      if (i % 16 === 0) pad([0, 3, 7, 10].map(k => hz9(root + 12 + k)), sd * 16, .05, at);
      if (i % (key === 'fly' || key === 'indoor' ? 4 : 2) === 0) synth(hz9(root - 12 + (i % 8 === 6 ? 12 : 0)), sd * 1.7, .22, at, s.wave === 'sine' ? 'triangle' : 'sawtooth', 700 + (i % 16) * 40, 4, 2);
      if ((i >> 6) % 2 && i % 3 === 0) synth(hz9(root + 24 + [0, 3, 7, 10, 12, 7][i % 6]), sd * 2.4, .07, at + swing, 'triangle', 3200, .7, 2, .6);
      music.next += sd; music.step++;
    }
  };

  /* ---------- the home TV: a speaker in a room, and a voice on the news ---------- */
  let tvOut = null;
  HD.tvDest = ac => {
    if (tvOut && tvOut.ac === ac) return tvOut.node;
    const hp = ac.createBiquadFilter(), lp = ac.createBiquadFilter(), room = ac.createConvolver(), wet = ac.createGain(), dry = ac.createGain();
    hp.type = 'highpass'; hp.frequency.value = 140; lp.type = 'lowpass'; lp.frequency.value = 7800; room.buffer = impulse(ac, .8, 3.5); wet.gain.value = .3; dry.gain.value = 1;
    /* into the music master when it shares this context, so the TV follows the music volume and the mute */
    const end = typeof music !== 'undefined' && music && music.ac === ac && music.master ? music.master : ac.destination;
    hp.connect(lp); lp.connect(dry).connect(end); lp.connect(room).connect(wet).connect(end);
    tvOut = { ac, node: hp }; return hp;
  };
  HD.tvTalk = (ac, dest, dur) => {
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), base = rand(110, 190);
    o.type = 'sawtooth'; o.frequency.setValueAtTime(base, t);
    const syl = Math.max(2, Math.round(dur * 7));
    g.gain.setValueAtTime(.0001, t);
    for (let k = 0; k < syl; k++) { const a = t + k * dur / syl; o.frequency.linearRampToValueAtTime(base * rand(.85, 1.3), a + .03); g.gain.linearRampToValueAtTime(rand(.02, .05), a + .02); g.gain.linearRampToValueAtTime(.004, a + dur / syl * .9); }
    g.gain.linearRampToValueAtTime(.0001, t + dur);
    const fs = [[rand(500, 800), 1], [rand(1000, 1800), .5], [2600, .2]], mix = ac.createGain();
    for (const [f, k] of fs) { const b = ac.createBiquadFilter(), bg = ac.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 6; bg.gain.value = k * 2.5; o.connect(b).connect(bg).connect(mix); }
    mix.connect(g).connect(dest); o.start(t); o.stop(t + dur + .05);
  };

  window.__hdAudio = HD;
  setup();
  HD.playBuf = playBuf;
} catch (e) { console.error('hd-audio: this feature failed to start and is off', e); }
