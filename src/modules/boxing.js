/* ================= boxing: fist fights as a proper bout =================
   A fist fight now opens with the two of them shoving each other, then one of them throws the first punch.
   There are three punches, each with its own wind-up, strike and recovery:
     jab      fast and light, thrown with the lead (left) hand; it interrupts a slower punch that is winding up
     hook     a swinging punch from the side with the right hand, with a twist of the body
     uppercut a crouch and a rising punch; slow to start, but it breaks a guard and knocks the other one back
   Punches thrown in the right order are combinations and hit harder (jab, jab, hook; jab, hook, uppercut ...).
   Landing punches builds momentum, which makes your punches faster and heavier; taking them drains it.
   The other fighter picks its own shots from what it sees: it counters your wind-ups with a jab, guards
   against your combinations, goes for the uppercut when you are stunned or it has the momentum.
   Every landed punch pops a comic-book word (POP!, WHAM!, KRAK!) sized to the punch.
   Touch: while a bout is on, the top row of the action buttons turns into JAB, HOOK and UPPER (FIRE still
   jabs and ROLL still dodges), so nothing new sits on top of anything. Keyboard: 1, 2, 3, or click to jab. */
(() => {
  const LV = {
    jab:   { name: 'JAB', dmg: 9,  hurtP: 9,  wind: .07, strike: .12, rec: .16, reach: 1.95, gain: .11, push: .18, size: .72, words: ['POP!', 'TAP!', 'BIP!', 'JAB!'] },
    hook:  { name: 'HOOK', dmg: 16, hurtP: 17, wind: .17, strike: .15, rec: .27, reach: 1.75, gain: .17, push: .45, size: 1, words: ['WHAM!', 'SMACK!', 'THWACK!', 'BAM!'] },
    upper: { name: 'UPPERCUT', dmg: 27, hurtP: 27, wind: .33, strike: .17, rec: .42, reach: 1.6, gain: .26, push: 1.25, size: 1.38, words: ['KRAK!', 'KAPOW!', 'BOOM!', 'ZOK!'] },
  };
  const COMBOS = [
    { seq: ['jab', 'hook', 'upper'], name: '1-2-3!', k: 1.6 },
    { seq: ['jab', 'jab', 'hook'], name: 'ONE-ONE-TWO!', k: 1.4 },
    { seq: ['hook', 'hook'], name: 'DOUBLE HOOK!', k: 1.25 },
    { seq: ['jab', 'upper'], name: 'SNEAKY UPPER!', k: 1.3 },
    { seq: ['jab', 'jab'], name: 'ONE-TWO!', k: 1.15 },
  ];
  const bout = { on: false, foe: null, phase: '', t: 0, first: null, away: 0, barsT: 0 };
  const me = { act: null, mom: 0, hist: [], stun: 0, react: 0, buf: null, guard: 0 };
  const it = { act: null, mom: 0, hist: [], stun: 0, react: 0, guard: 0, think: 0, style: 'boxer' };
  const sm = k => k * k * (3 - 2 * k);
  const comic = () => window.__comicPolice;
  const word = (w, x, y, z, s) => { const c = comic(); if (c && c.pop) c.pop(w, x, y, z, s); };
  const toon = (n, v) => { const c = comic(); if (c && c.TOON && c.TOON[n]) try { c.TOON[n](v); } catch (e) {} };
  const near = (x, z) => clamp(1 - Math.hypot(x - P.x, z - P.z) / 40, 0, 1);

  /* ---------- who can box ---------- */
  const unarmed = p => p && !p.dead && !p.cop && !p.weapon && !p.gear && !p.car && peds.includes(p);
  const canBox = () => state === 'play' && !P.car && !P.ride && P.weapon === 0 && !KO && !window.__ghostActive && !(P.y > 1.2);
  function frontPed(r) {
    let best = null, bd = r;
    for (const p of peds) {
      if (!unarmed(p)) continue;
      const d = dist(p, P); if (!(d <= bd)) continue;
      if (Math.abs(angDiff(Math.atan2(p.x - P.x, p.z - P.z), camYaw)) > 1.3 && d > 1.3) continue;
      best = p; bd = d;
    }
    return best;
  }

  /* ---------- start and end ---------- */
  function startBout(p, byMe) {
    bout.on = true; bout.foe = p; bout.phase = 'shove'; bout.t = 0; bout.first = byMe ? 'them' : 'me'; bout.away = 0;
    Object.assign(me, { act: null, mom: 0, hist: [], stun: 0, react: 0, buf: null });
    Object.assign(it, { act: null, mom: 0, hist: [], stun: 0, react: 0, guard: 0, think: .5 });
    const tp = p.temper ?? (p.temper = Math.random());
    it.style = tp > .75 ? 'brawler' : tp > .45 ? 'boxer' : 'counter';
    p.smart = true; p.flee = 0; p.foe = 'me'; p.mad = 40; p.walker = false; p.hp = Math.max(p.hp, 120); p.boxMax = p.hp;
    fight.heat = 25;
    document.body.classList.add('boxing'); showKeys(true);
    if (typeof say === 'function') say('Stranger', pick(byMe ? ['Hey! Back off!', 'You want some?', 'Watch it!'] : ['You looking at me?', 'Come on then!', 'Let\'s go!']));
  }
  function endBout(why) {
    const p = bout.foe; bout.lastEnd = why + ' d=' + (p ? dist(p, P).toFixed(2) : '-') + ' hp=' + (p ? Math.round(p.hp) : '-');
    bout.on = false; bout.foe = null; bout.phase = ''; me.act = it.act = null; me.buf = null;
    document.body.classList.remove('boxing'); showKeys(false);
    resetPose(P.mesh); if (p && p.mesh && !p.dead) resetPose(p.mesh);
    if (p && !p.dead && why === 'won') { p.foe = null; p.mad = 0; p.flee = rand(6, 9); }
    hideBars();
  }
  function resetPose(m) {
    if (!m || !m.arms) return;
    for (const a of m.arms) { a.rotation.set(0, 0, 0); a.scale.set(1, 1, 1); }
    m.rotation.x = 0; m.rotation.z = 0;
  }

  /* ---------- throwing ---------- */
  function throwPunch(f, lv) {
    if (f.act || f.stun > 0) return false;
    const L = LV[lv], quick = 1 - f.mom * .25;
    f.act = { lv, L, t: 0, wind: L.wind * quick, strike: L.strike * quick, rec: L.rec * quick, done: false };
    f.guard = 0;
    return true;
  }
  function comboOf(f, lv) {
    const h = f.hist.filter(e => performance.now() - e.at < 1400).map(e => e.lv).concat(lv);
    for (const c of COMBOS) { const n = c.seq.length; if (h.length >= n && c.seq.every((s, i) => h[h.length - n + i] === s)) return c; }
    return null;
  }
  function land(att, def, isMe) {
    const a = att.act, L = a.L, p = bout.foe;
    const ax = isMe ? P.x : p.x, az = isMe ? P.z : p.z, dx = isMe ? p.x : P.x, dz = isMe ? p.z : P.z;
    const d = Math.hypot(dx - ax, dz - az);
    const dodging = !isMe && typeof move !== 'undefined' && move.roll > 0;
    if (d > L.reach + .25 || dodging) {
      word(dodging ? 'DODGED!' : 'WHIFF!', dx, 2.3, dz, .6);
      if (typeof Audio_ !== 'undefined') Audio_.noise(.06, .12 * near(ax, az), 1800);
      att.hist.push({ lv: a.lv, at: performance.now(), miss: true });
      att.mom = Math.max(0, att.mom - .05);
      return;
    }
    const combo = comboOf(att, a.lv);
    let k = (1 + att.mom * .6) * (combo ? combo.k : 1);
    let counter = false;
    /* a jab that lands while the other one is still winding up stops the punch */
    if (def.act && !def.act.done && def.act.t < def.act.wind && a.lv === 'jab' && def.act.lv !== 'jab') { def.act = null; def.stun = .28; counter = true; k *= 1.2; }
    /* a guard takes most of a jab or a hook; an uppercut goes through it */
    let guarded = false;
    if (def.guard > 0 && !counter) { if (a.lv === 'upper') { def.guard = 0; word('GUARD BREAK!', dx, 2.7, dz, .8); k *= .9; } else { guarded = true; k *= .3; } }
    att.hist.push({ lv: a.lv, at: performance.now() }); if (att.hist.length > 6) att.hist.shift();
    att.mom = Math.min(1, att.mom + L.gain * (guarded ? .3 : 1) + (combo ? .12 : 0));
    def.mom = Math.max(0, def.mom - L.gain * (guarded ? .2 : .7));
    def.react = guarded ? .12 : .22 + L.size * .12; def.reactLv = a.lv;
    if (!guarded && a.lv !== 'jab') def.stun = Math.max(def.stun, a.lv === 'upper' ? .5 : .22);
    /* the hit itself */
    const ux = (dx - ax) / (d || 1), uz = (dz - az) / (d || 1), push = L.push * (guarded ? .3 : 1) * (1 + att.mom * .4);
    if (isMe) {
      p.x += ux * push; p.z += uz * push; collide(p, .4);
      const dmg = L.dmg * k;
      hitPed(p, dmg, true); p.flee = 0; p.foe = 'me'; p.mad = 40;
      if (p.dead) { word('K.O.!', p.x, 2.6, p.z, 1.9); toon('bonk', .9); shake = Math.max(shake, .5); return endBout('ko'); }
    } else {
      P.x += ux * push; P.z += uz * push; collide(P, .45);
      hurt(L.hurtP * k); if (typeof hitFrom === 'function') hitFrom(p.x, p.z);
      shake = Math.max(shake, .12 + L.size * .22);
      if (typeof buzz === 'function') buzz(a.lv === 'upper' ? 40 : 18);
    }
    /* the comic part: the word, its size, a star burst and the sound */
    const hy = a.lv === 'upper' ? 2.5 : 2.15;
    word(guarded ? 'BLOCK!' : counter ? 'COUNTER!' : pick(L.words), dx, hy, dz, L.size * (guarded ? .6 : 1) * (isMe ? 1 : .85));
    if (combo && !guarded) setTimeout(() => word(combo.name, (ax + dx) / 2, 3.1, (az + dz) / 2, 1.05), 120);
    starBurst(dx, 1.75, dz, L.size * (guarded ? .5 : 1));
    if (typeof Audio_ !== 'undefined') { const v = near(dx, dz); Audio_.noise(.05 + L.size * .04, (.28 + L.size * .22) * v, guarded ? 2600 : 380 + L.size * 160); }
    if (a.lv === 'upper' && !guarded) toon('bonk', .6 * near(dx, dz)); else if (a.lv === 'hook' && !guarded) toon('boing', .25 * near(dx, dz));
  }

  /* little white star bursts at the point of the hit */
  let starTex = null; const stars = [];
  function starBurst(x, y, z, s) {
    if (Math.hypot(x - P.x, z - P.z) > 60) return;
    if (!starTex) {
      const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
      g.translate(32, 32); g.fillStyle = '#fff7c2'; g.strokeStyle = '#111'; g.lineWidth = 3; g.beginPath();
      for (let i = 0; i < 16; i++) { const r = i % 2 ? 11 : 29, a = i / 16 * Math.PI * 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      g.closePath(); g.fill(); g.stroke(); starTex = new T.CanvasTexture(c);
    }
    if (stars.length > 6) { const o = stars.shift(); scene.remove(o.sp); o.sp.material.dispose(); }
    const sp = new T.Sprite(new T.SpriteMaterial({ map: starTex, transparent: true, depthTest: false, depthWrite: false }));
    sp.position.set(x, y, z); sp.renderOrder = 19; scene.add(sp); stars.push({ sp, t: 0, s: .9 * s });
  }
  function stepStars(dt) {
    for (let i = stars.length - 1; i >= 0; i--) {
      const o = stars[i]; o.t += dt; const k = o.t / .28;
      if (k >= 1) { scene.remove(o.sp); o.sp.material.dispose(); stars.splice(i, 1); continue; }
      o.sp.scale.setScalar(o.s * (.4 + k * 1.1)); o.sp.material.opacity = 1 - k * k; o.sp.material.rotation = k * .8;
    }
  }

  /* ---------- the other fighter's choices ---------- */
  function aiThink(dt) {
    const p = bout.foe, d = dist(p, P);
    if (it.act || it.stun > 0) return;
    if ((it.think -= dt) > 0) return;
    const reach = 1.95;
    /* your punch is coming: guard it, or counter it if it is a slow one */
    if (me.act && !me.act.done && me.act.t < me.act.wind + me.act.strike) {
      if (me.act.lv !== 'jab' && d < reach && Math.random() < (it.style === 'counter' ? .75 : .45)) { throwPunch(it, 'jab'); it.think = .3; return; }
      if (Math.random() < (it.style === 'counter' ? .5 : .3)) { it.guard = .45; it.think = .35; return; }
    }
    if (d > reach + .1) { it.think = .12; return; }
    const last = it.hist.length ? it.hist[it.hist.length - 1] : null, recent = last && performance.now() - last.at < 1000 && !last.miss;
    const w = { jab: 1.1, hook: .65, upper: .28 };
    if (it.style === 'brawler') { w.hook += .45; w.upper += .3; w.jab -= .3; }
    if (it.style === 'counter') { w.jab += .3; w.upper += .1; }
    if (me.stun > 0) { w.upper += .9; w.hook += .4; }
    w.upper += it.mom * .8; w.hook += it.mom * .3;
    if (d > 1.7) { w.upper *= .3; w.hook *= .6; }
    /* follow its own combinations */
    if (recent && last.lv === 'jab') { w.hook += .7; w.jab += .2; }
    if (recent && last.lv === 'hook') { w.upper += .5; }
    if (me.mom > .6 && Math.random() < .3) { it.guard = .6; it.think = .5; return; }
    const tot = w.jab + w.hook + w.upper; let r = Math.random() * tot, lv = 'jab';
    for (const k of ['jab', 'hook', 'upper']) { r -= w[k]; if (r <= 0) { lv = k; break; } }
    throwPunch(it, lv);
    it.think = (recent ? rand(.08, .22) : rand(.35, .8)) * (1 - it.mom * .35);
  }

  /* ---------- poses ---------- */
  function poseFighter(m, f, face, base, lunge) {
    if (!m || !m.arms) return;
    const [L_, R_] = m.arms;
    let lx = -2.2, lz = .38, rx = -2.15, rz = -.42, lean = .08, twist = 0, y = 0, scL = 1, scR = 1;
    if (f.guard > 0) { lx = -2.55; lz = .55; rx = -2.55; rz = -.6; lean = .02; }
    const a = f.act;
    if (a) {
      const t = a.t;
      if (a.lv === 'jab') {
        if (t < a.wind) { const k = sm(t / a.wind); lx = lerp(-2.2, -2.0, k); }
        else if (t < a.wind + a.strike) { const k = sm((t - a.wind) / a.strike); lx = lerp(-2.0, -1.57, k); lz = lerp(.38, .06, k); scL = 1 + .22 * k; lean = .08 + .14 * k; twist = -.18 * k; }
        else { const k = sm((t - a.wind - a.strike) / a.rec); lx = lerp(-1.57, -2.2, k); lz = lerp(.06, .38, k); scL = 1.22 - .22 * k; lean = .22 - .14 * k; twist = -.18 * (1 - k); }
      } else if (a.lv === 'hook') {
        if (t < a.wind) { const k = sm(t / a.wind); rx = lerp(-2.15, -1.6, k); rz = lerp(-.42, 1.25, k); twist = .42 * k; }
        else if (t < a.wind + a.strike) { const k = sm((t - a.wind) / a.strike); rx = -1.6; rz = lerp(1.25, -.55, k); twist = lerp(.42, -.38, k); lean = .14; scR = 1.08; }
        else { const k = sm((t - a.wind - a.strike) / a.rec); rx = lerp(-1.6, -2.15, k); rz = lerp(-.55, -.42, k); twist = -.38 * (1 - k); }
      } else {
        if (t < a.wind) { const k = sm(t / a.wind); rx = lerp(-2.15, .35, k); rz = lerp(-.42, -.1, k); y = -.2 * k; lean = .08 + .18 * k; twist = .2 * k; }
        else if (t < a.wind + a.strike) { const k = sm((t - a.wind) / a.strike); rx = lerp(.35, -2.75, k); rz = -.1; y = lerp(-.2, .06, k); lean = lerp(.26, -.08, k); twist = lerp(.2, -.15, k); scR = 1.1; }
        else { const k = sm((t - a.wind - a.strike) / a.rec); rx = lerp(-2.75, -2.15, k); rz = lerp(-.1, -.42, k); y = .06 * (1 - k); lean = -.08 + .16 * k; twist = -.15 * (1 - k); }
      }
    }
    if (lunge) { lx = rx = -1.57; lz = .1; rz = -.1; lean = .28 * lunge; }
    if (f.react > 0) { const k = clamp(f.react / .3, 0, 1); lean -= (f.reactLv === 'upper' ? .55 : f.reactLv === 'hook' ? .3 : .18) * k; twist += (f.reactLv === 'hook' ? .5 : 0) * k; m.rotation.z = (f.reactLv === 'hook' ? .12 : 0) * k; y += f.reactLv === 'upper' ? .12 * k : 0; }
    else m.rotation.z = 0;
    if (f.stun > 0 && !f.act) { lx = -1.2; rx = -1.1; lz = .6; rz = -.6; }
    L_.rotation.set(lx, 0, lz); R_.rotation.set(rx, 0, rz); L_.scale.y = scL; R_.scale.y = scR;
    if (m.legs) { m.legs[0].rotation.x = -.22; m.legs[1].rotation.x = .25; }
    m.rotation.x = lean; m.rotation.y = face + twist;
    m.position.y = base + y;
  }

  /* ---------- health and momentum bars above the two heads ---------- */
  const bars = [];
  function barSprite() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 28;
    const tex = new T.CanvasTexture(c), sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
    sp.scale.set(1.3, .28, 1); sp.renderOrder = 18; scene.add(sp);
    return { c, g: c.getContext('2d'), tex, sp, sig: '' };
  }
  function drawBar(b, hp, mom, hot) {
    const sig = `${hp.toFixed(2)}|${mom.toFixed(2)}|${hot}`; if (sig === b.sig) return; b.sig = sig;
    const g = b.g; g.clearRect(0, 0, 128, 28);
    g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(2, 2, 124, 11); g.fillRect(2, 16, 124, 9);
    g.fillStyle = hp > .35 ? '#4ade80' : '#f87171'; g.fillRect(4, 4, 120 * clamp(hp, 0, 1), 7);
    g.fillStyle = hot ? '#ff5d2a' : '#fbbf24'; g.fillRect(4, 18, 120 * clamp(mom, 0, 1), 5);
    b.tex.needsUpdate = true;
  }
  function showBars() {
    while (bars.length < 2) bars.push(barSprite());
    const p = bout.foe;
    bars[0].sp.visible = bars[1].sp.visible = true;
    bars[0].sp.position.set(P.x, (P.y || 0) + 2.55, P.z); bars[1].sp.position.set(p.x, 2.55, p.z);
    if ((bout.barsT -= 1) <= 0) { bout.barsT = 2; drawBar(bars[0], P.hp / MAX_HP, me.mom, me.mom > .85); drawBar(bars[1], p.hp / (p.boxMax || 80), it.mom, it.mom > .85); }
  }
  function hideBars() { for (const b of bars) b.sp.visible = false; }

  /* ---------- the bout, every frame ---------- */
  function stepFighter(f, dt, att, def, isMe) {
    f.stun = Math.max(0, f.stun - dt); f.react = Math.max(0, f.react - dt); f.guard = Math.max(0, f.guard - dt);
    f.mom = Math.max(0, f.mom - dt * .035);
    const a = f.act; if (!a) return;
    a.t += dt;
    if (!a.done && a.t >= a.wind + a.strike * .55) { a.done = true; land(att, def, isMe); if (!bout.on) return; }
    if (a.t >= a.wind + a.strike + a.rec) { f.act = null; if (isMe && me.buf) { const b = me.buf; me.buf = null; throwPunch(me, b); } }
  }
  const step = FXM.guard('boxing', dt => {
    stepStars(dt);
    if (!bout.on) {
      /* someone unarmed squaring up to you starts a bout too */
      if (canBox() && state === 'play') for (const p of peds) if (p.foe === 'me' && unarmed(p) && !p.job && dist(p, P) < 1.7) { startBout(p, false); break; }
      return;
    }
    const p = bout.foe;
    if (!p || p.dead || !peds.includes(p) || !unarmed(p)) return endBout('gone');
    if (P.car || P.weapon !== 0 || KO || state !== 'play' || window.__ghostActive) return endBout('stop');
    const d = dist(p, P);
    bout.away = d > 4.5 ? bout.away + dt : 0;
    if (bout.away > 1.6 || d > 12) return endBout('apart');
    const faceMe = Math.atan2(p.x - P.x, p.z - P.z), faceIt = Math.atan2(P.x - p.x, P.z - p.z);
    bout.t += dt;
    if (bout.phase === 'shove') {
      /* they push each other: first the one who was shoved, then the other, then someone swings */
      const t = bout.t, ux = Math.sin(faceMe), uz = Math.cos(faceMe);
      let lungeMe = 0, lungeIt = 0;
      /* shove number n (0 or 1) runs from n*.5 to n*.5+.5; whoever started it pushes first */
      const order = bout.first === 'them' ? ['me', 'it'] : ['it', 'me'];
      for (let n = 0; n < 2; n++) {
        const q = t - n * .5; if (q < 0 || q >= .5) continue;
        const k = sm(clamp(q / .25, 0, 1)) * (1 - sm(clamp((q - .3) / .2, 0, 1)));
        if (order[n] === 'me') { lungeMe = k; if (q < .3) { p.x += ux * dt * 1.6; p.z += uz * dt * 1.6; collide(p, .4); } }
        else { lungeIt = k; if (q < .3) { P.x -= ux * dt * 1.6; P.z -= uz * dt * 1.6; collide(P, .45); } }
        const key = 'w' + n;
        if (!bout[key] && q > .18) {
          bout[key] = 1; const x = order[n] === 'me' ? p.x : P.x, z = order[n] === 'me' ? p.z : P.z;
          word(n ? 'PUSH!' : 'SHOVE!', x, 2.3, z, .75); if (typeof Audio_ !== 'undefined') Audio_.noise(.07, .25 * near(x, z), 700);
        }
      }
      poseFighter(P.mesh, me, faceMe, P.y || 0, lungeMe);
      poseFighter(p.mesh, it, faceIt, 0, lungeIt);
      p.yaw = faceIt;
      if (t > 1.25) {
        bout.phase = 'fight'; bout.w0 = bout.w1 = 0;
        if ((p.temper ?? .5) < .12) { word('NOPE!', p.x, 2.4, p.z, .8); return endBout('won'); }
        if (!me.act) throwPunch(it, pick(['jab', 'jab', 'hook'])), (it.think = .6);
      }
      showBars();
      return;
    }
    aiThink(dt);
    stepFighter(me, dt, me, it, true); if (!bout.on) return;
    stepFighter(it, dt, it, me, false); if (!bout.on) return;
    poseFighter(P.mesh, me, faceMe, P.y || 0, 0);
    poseFighter(p.mesh, it, faceIt, 0, 0);
    p.yaw = faceIt;
    showBars();
    /* beaten down: the fight goes out of them */
    if (p.hp < (p.boxMax || 80) * .18 && it.mom < .1 && Math.random() < dt * .5) { word('I GIVE UP!', p.x, 2.5, p.z, .8); endBout('won'); }
  });
  /* a bout is one on one: your crew mate and passers-by leave your opponent to you */
  const _hitPedBX = hitPed;
  hitPed = (p, dmg, by) => { if (bout.on && p === bout.foe && !by && !p.dead) return; _hitPedBX(p, dmg, by); };
  const _tickBX = tick;
  tick = dt => { _tickBX(dt); step(dt); };

  /* the other fighter moves itself while a bout is on: in and out of range, circling a little */
  const _thinkBX = think;
  think = (p, dt) => {
    if (!bout.on || p !== bout.foe) return _thinkBX(p, dt);
    p.aiming = false; p.foe = 'me'; p.mad = Math.max(p.mad || 0, 20);
    const d = dist(p, P); if (bout.phase === 'shove') return [P.x, P.z, 0];
    const ax = (P.x - p.x) / (d || 1), az = (P.z - p.z) / (d || 1);
    if ((p.circ = (p.circ || 0) - dt) <= 0) { p.circ = rand(.8, 1.8); p.side = pick([-1, 0, 0, 1]); }
    const want = it.act ? 1.25 : it.guard > 0 ? 1.6 : it.mom > .5 ? 1.25 : 1.45;
    if (d > want + .25) return [P.x, P.z, d > 3 ? 4.2 : 2.2];
    if (d < want - .3) return [p.x - ax * 2, p.z - az * 2, 1.6];
    return [p.x - az * (p.side || 0) * 2, p.z + ax * (p.side || 0) * 2, p.side ? .9 : 0];
  };

  /* your punches */
  function myPunch(lv) {
    if (!bout.on) {
      if (!canBox()) return false;
      const p = frontPed(2.6); if (!p) return false;
      startBout(p, true);
      return true;
    }
    if (bout.phase === 'shove') {
      /* throwing during the shove is throwing the first punch */
      if (bout.t < .45) return true;
      bout.phase = 'fight'; bout.w0 = bout.w1 = 0; throwPunch(me, lv); return true;
    }
    if (me.act) { if (me.act.t > me.act.wind) me.buf = lv; return true; }
    throwPunch(me, lv);
    return true;
  }
  const _attackBX = attack;
  attack = () => {
    if (P.weapon === 0 && canBox() && (bout.on || frontPed(2.6))) { if (P.cool > 0 && !bout.on) return; if (myPunch('jab')) { P.cool = .12; return; } }
    _attackBX();
  };
  addEventListener('keydown', e => {
    if (!bout.on || e.repeat) return;
    const lv = { Digit1: 'jab', Digit2: 'hook', Digit3: 'upper', Numpad1: 'jab', Numpad2: 'hook', Numpad3: 'upper' }[e.code];
    if (!lv) return;
    e.stopImmediatePropagation(); e.preventDefault(); myPunch(lv);
  }, true);

  /* ---------- buttons ---------- */
  const ICON = {
    jab: '<path d="M3 12h9"/><path d="M12 8h6a3 3 0 0 1 0 6h-6z"/><path d="M15 8v6"/>',
    hook: '<path d="M4 18c0-7 4-11 10-11"/><path d="M14 4h5a3 3 0 0 1 0 6h-5z"/>',
    upper: '<path d="M12 21v-9"/><path d="M9 3h6v6a3 3 0 0 1-6 0z"/><path d="M9 6h6"/>',
  };
  const padBtns = [];
  function makePadButtons() {
    const pad = document.getElementById('pad'); if (!pad || padBtns.length) return;
    for (const [lv, cls, label] of [['jab', 'cyan', 'JAB'], ['hook', 'amber', 'HOOK'], ['upper', 'pink', 'UPPER']]) {
      const b = document.createElement('button'); b.type = 'button'; b.className = `gb ${cls} gb-p${lv}`;
      b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[lv]}</svg><span>${label}</span>`; b.setAttribute('aria-label', label);
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('down'); if (navigator.vibrate) navigator.vibrate(8); myPunch(lv); });
      for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => b.classList.remove('down'));
      pad.appendChild(b); padBtns.push(b);
    }
  }
  makePadButtons();
  /* the keys, on a keyboard, are shown in a small strip under the top HUD while a bout is on */
  const keysEl = document.createElement('div'); keysEl.id = 'boxKeys';
  keysEl.innerHTML = '<b>1</b> Jab <b>2</b> Hook <b>3</b> Uppercut <i>Click jabs, roll dodges</i>';
  document.body.appendChild(keysEl);
  function showKeys(on) {
    makePadButtons();
    const touch = document.getElementById('app') && document.getElementById('app').classList.contains('istouch');
    keysEl.classList.toggle('show', !!on && !touch);
    if (on && !touch) {
      let top = 8;
      for (const id of ['hudTop', 'ctlTop', 'obj', 'la-dispatch', 'hudBandTop']) { const el = document.getElementById(id); if (el && el.offsetParent !== null) { const r = el.getBoundingClientRect(); if (r.height) top = Math.max(top, r.bottom + 6); } }
      keysEl.style.top = top + 'px';
    }
  }

  window.__boxing = { get lastEnd() { return bout.lastEnd; }, get on() { return bout.on; }, get phase() { return bout.phase; }, get foe() { return bout.foe; }, me, it, punch: myPunch, end: endBout, LV };
})();
