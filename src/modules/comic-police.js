/* =====================================================================
   COMIC POLICE CHASES, LOUDSPEAKER AND THE NEGOTIATOR
   - Chases look and sound like a cartoon: POW / BAM / WHAM / SCREECH /
     KA-BOOM words pop up at hits, crashes, skids and blasts, with boing,
     bonk, slide-whistle and skid sounds.
   - Officers run with a bouncy squash-and-stretch gait and flailing arms,
     and police cars squash and lean on their springs.
   - Speed lines rush past the screen when you flee fast.
   - Police call commands over the loudspeaker: pull over, drop the gun,
     hands up, come out of the house, in a speech balloon and, where the
     browser can speak, out loud.
   - At three stars or more, when you hold still or hide (like at home), a
     negotiator arrives and tries to talk you into giving up. Tap Give up
     to be arrested (see arrest.js), or keep fighting.
   ===================================================================== */
try {
  const TOUCH_ = typeof TOUCH !== 'undefined' && TOUCH;
  const PU = () => window.__policeUpgrade || {};

  /* ---------- comic words ---------- */
  const COL = { POW: ['#ffe14d', '#e8283c'], BAM: ['#ffffff', '#2c6bff'], WHAM: ['#ffe14d', '#ff7a1a'], CRASH: ['#ff5d78', '#1a1f33'], SCREECH: ['#ffffff', '#1a1f33'], 'KA-BOOM': ['#ffb347', '#d0121f'], BONK: ['#8ff0a4', '#1a1f33'], ZAP: ['#8be2ff', '#1a1f33'], 'NOT COOL': ['#ffffff', '#d0121f'], BUSTED: ['#ffffff', '#2c6bff'] };
  const texCache = new Map();
  const wordTex = w => {
    if (texCache.has(w)) return texCache.get(w);
    const [fill, back] = COL[w] || ['#ffe14d', '#e8283c'];
    const t = canvasTex(256, 160, g => {
      g.clearRect(0, 0, 256, 160);
      /* burst star behind */
      g.fillStyle = back; g.beginPath();
      for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, r = i % 2 ? 58 : 78 + (i % 4 ? 0 : 8); g.lineTo(128 + Math.cos(a) * r * 1.55, 80 + Math.sin(a) * r * .95); }
      g.closePath(); g.fill(); g.lineWidth = 6; g.strokeStyle = '#000'; g.stroke();
      g.font = `900 ${w.length > 5 ? 40 : 56}px Impact, 'Arial Black', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.save(); g.translate(128, 82); g.rotate(-.12);
      g.lineWidth = 10; g.strokeStyle = '#000'; g.strokeText(w + '!', 0, 0); g.fillStyle = fill; g.fillText(w + '!', 0, 0);
      g.restore();
    });
    t.wrapS = t.wrapT = T.ClampToEdgeWrapping; texCache.set(w, t); return t;
  };
  const words = [];
  function pop(w, x, y, z, s = 1) {
    if (Math.hypot(x - P.x, z - P.z) > 80) return;
    if (words.length > (TOUCH_ ? 5 : 9)) { const o = words.shift(); scene.remove(o.sp); o.sp.material.dispose(); }
    const sp = new T.Sprite(new T.SpriteMaterial({ map: wordTex(w), transparent: true, depthTest: false, depthWrite: false }));
    sp.position.set(x + rand(-.5, .5), y, z + rand(-.5, .5)); sp.renderOrder = 20; scene.add(sp);
    words.push({ sp, t: 0, life: .95, s: s * 3.4, vy: 1.6 });
  }
  function stepWords(dt) {
    for (let i = words.length - 1; i >= 0; i--) {
      const o = words[i]; o.t += dt; const k = o.t / o.life;
      const pop_ = k < .18 ? (k / .18) * 1.25 : k < .3 ? 1.25 - (k - .18) / .12 * .25 : 1;
      o.sp.scale.set(o.s * pop_, o.s * pop_ * .62, 1); o.sp.position.y += o.vy * dt; o.vy *= .94;
      o.sp.material.opacity = k > .7 ? Math.max(0, (1 - k) / .3) : 1; o.sp.material.rotation = Math.sin(o.t * 18) * .04;
      if (k >= 1) { scene.remove(o.sp); o.sp.material.dispose(); words.splice(i, 1); }
    }
  }

  /* ---------- cartoon sounds ---------- */
  const ac = () => Audio_.ctx;
  const out = () => Audio_.out || (ac() && ac().destination);
  function sweep(type, f0, f1, dur, vol, at = 0) {
    const a = ac(); if (!a || !(vol > .005)) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(out()); o.start(t); o.stop(t + dur + .02);
  }
  const near = (x, z, r = 60) => clamp(1 - Math.hypot(x - P.x, z - P.z) / r, 0, 1);
  const TOON = {
    boing: v => { sweep('sine', 180, 520, .12, v * .5); sweep('sine', 520, 160, .28, v * .45, .1); },
    bonk: v => { sweep('square', 900, 180, .09, v * .25); sweep('sine', 320, 90, .16, v * .4, .02); },
    whistle: v => sweep('sine', 500, 2200, .55, v * .3),
    skid: v => { const a = ac(); if (!a || !(v > .01)) return; Audio_.noise(.5, v * .35, 2600); sweep('sawtooth', 1400, 900, .45, v * .06); },
    honk: v => { sweep('square', 420, 410, .12, v * .18); sweep('square', 330, 320, .16, v * .18, .14); },
    kaboom: v => { sweep('sine', 160, 38, .9, v * .8); sweep('triangle', 90, 30, 1.1, v * .5, .05); },
  };

  /* ---------- triggers ---------- */
  const _hitPedCP = hitPed;
  hitPed = (p, dmg, by) => {
    const cop = p && p.cop && !p.dead; _hitPedCP(p, dmg, by);
    FXM.guard('comic hit', () => {
      if (!cop || !(dmg > 0) || !by) return;
      const v = near(p.x, p.z, 70);
      pop(pick(dmg > 35 ? ['WHAM', 'POW'] : ['POW', 'BAM', 'BONK']), p.x, (p.y || 0) + 2.4, p.z, dmg > 35 ? 1.15 : .9);
      TOON.bonk(v); if (p.dead) TOON.whistle(v);
    })();
  };
  const _blastCP = blast;
  blast = (x, y, z, r, power) => {
    _blastCP(x, y, z, r, power);
    FXM.guard('comic blast', () => {
      if (!wanted || !(r > 3)) return;
      if (peds.some(p => p.cop && !p.dead && Math.hypot(p.x - x, p.z - z) < r * 1.6) || cars.some(c => c.type === 'police' && !c.dead && Math.hypot(c.x - x, c.z - z) < r * 1.6)) { pop('KA-BOOM', x, y + 3, z, 1.5); TOON.kaboom(near(x, z, 90)); }
    })();
  };
  /* police cars: crashes, skids and bouncy springs */
  function stepCars(dt) {
    for (const c of cars) {
      if (c.type !== 'police' || c.dead || !c.mesh || (c.bxPhys && c.bxPhys.active)) continue;
      const d = Math.hypot(c.x - P.x, c.z - P.z); if (d > 90) { c.toon = null; continue; }
      const sp = Math.hypot(c.vx || 0, c.vz || 0), T0 = c.toon || (c.toon = { sp, yaw: c.yaw, sq: 0, sqv: 0, lean: 0, cool: 0 });
      const dv = (sp - T0.sp) / Math.max(dt, .001), turn = angDiff(c.yaw, T0.yaw) / Math.max(dt, .001);
      T0.cool -= dt;
      if (T0.sp - sp > 7 && T0.cool <= 0) { T0.cool = 1; pop(pick(['CRASH', 'WHAM']), c.x, (c.y || 0) + 2.6, c.z, 1.2); TOON.boing(near(c.x, c.z)); T0.sqv -= 7; }
      else if (sp > 12 && Math.abs(turn) > 1.6 && T0.cool <= 0) { T0.cool = 1.6; pop('SCREECH', c.x, (c.y || 0) + 2.2, c.z, .8); TOON.skid(near(c.x, c.z, 70)); }
      /* springs: squash on braking and bumps, lean into turns */
      T0.sqv += (-T0.sq * 60 - T0.sqv * 7 + clamp(-dv * .06, -4, 4)) * dt; T0.sq += T0.sqv * dt; T0.sq = clamp(T0.sq, -.14, .14);
      T0.lean = lerp(T0.lean, clamp(-turn * sp * .004, -.12, .12), Math.min(1, dt * 6));
      void T0.lean;
      T0.sp = sp; T0.yaw = c.yaw;
    }
  }
  /* officers: bouncy cartoon run */
  function stepCops(dt) {
    for (const p of peds) {
      if (!p.cop || p.dead || !p.mesh || Math.abs(p.x - P.x) > 60 || Math.abs(p.z - P.z) > 60) continue;
      const v = p.toon || (p.toon = { x: p.x, z: p.z, ph: rand(6), s: 0 });
      const sp = Math.hypot(p.x - v.x, p.z - v.z) / Math.max(dt, .001); v.x = p.x; v.z = p.z;
      v.s = lerp(v.s, clamp(sp / 6, 0, 1), Math.min(1, dt * 6));
      v.ph += dt * (6 + sp * 1.6);
      const b = Math.abs(Math.sin(v.ph)), k = v.s;
      p.mesh.scale.set(1 + (1 - b) * .08 * k, 1 + (b - .5) * .16 * k, 1 + (1 - b) * .08 * k);
      p.mesh.position.y = (p.y || 0) + b * .22 * k;
      if (p.mesh.arms && k > .3 && !p.gear) { p.mesh.arms[0].rotation.x = Math.sin(v.ph) * 1.5 * k; p.mesh.arms[1].rotation.x = -Math.sin(v.ph) * 1.5 * k; p.mesh.arms[0].rotation.z = .5 * k; p.mesh.arms[1].rotation.z = -.5 * k; }
    }
  }
  /* speed lines */
  const lines = document.createElement('div'); lines.id = 'toonLines';
  lines.style.cssText = 'position:fixed;inset:-20%;pointer-events:none;z-index:22;opacity:0;background:repeating-conic-gradient(from 0deg at 50% 50%,rgba(255,255,255,.55) 0deg .5deg,transparent .6deg 7deg);-webkit-mask:radial-gradient(circle at 50% 50%,transparent 34%,#000 62%);mask:radial-gradient(circle at 50% 50%,transparent 34%,#000 62%);transition:opacity .3s';
  document.body.appendChild(lines);
  let lineSpin = 0;
  function stepLines(dt) {
    const sp = P.car ? Math.abs(speedOf(P.car)) : 0, k = wanted && state === 'play' ? clamp((sp - 20) / 20, 0, .7) : 0;
    lines.style.opacity = k.toFixed(2);
    if (k > 0) { lineSpin = (lineSpin + dt * 40) % 360; lines.style.transform = `rotate(${lineSpin.toFixed(1)}deg)`; }
  }

  /* ---------- loudspeaker ---------- */
  const balloon = (text) => canvasTex(512, 160, g => {
    g.clearRect(0, 0, 512, 160); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 6;
    g.beginPath(); g.roundRect ? g.roundRect(8, 8, 496, 112, 30) : g.rect(8, 8, 496, 112); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(230, 118); g.lineTo(256, 154); g.lineTo(276, 118); g.closePath(); g.fill(); g.stroke(); g.fillRect(228, 110, 52, 12);
    g.fillStyle = '#111'; g.font = `900 ${text.length > 30 ? 30 : 38}px Impact, 'Arial Black', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 64, 470);
  });
  let bubble = null;
  function showBalloon(text, x, y, z) {
    if (bubble) { scene.remove(bubble.sp); bubble.sp.material.map.dispose(); bubble.sp.material.dispose(); }
    const sp = new T.Sprite(new T.SpriteMaterial({ map: balloon(text), transparent: true, depthTest: false })); sp.renderOrder = 21;
    sp.scale.set(7, 2.2, 1); sp.position.set(x, y, z); scene.add(sp); bubble = { sp, t: 3.2, follow: null };
    return bubble;
  }
  const canSpeak = typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';
  function speak(text, vol, pitch = .85, rate = 1.05) {
    if (!soundOnNow() || !canSpeak || !(vol > .05)) return;
    try { const u = new SpeechSynthesisUtterance(text); u.volume = clamp(vol, 0, 1); u.pitch = pitch; u.rate = rate; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { /* speech not allowed here: the balloon still shows */ }
  }
  function soundOnNow() { return typeof soundOn === 'undefined' || soundOn !== false; }
  function squelch(v) { sweep('square', 1800, 1700, .06, v * .06); Audio_.noise(.18, v * .12, 2400); }
  const LINES = {
    car: ['PULL OVER NOW!', 'STOP THE VEHICLE!', 'PULL OVER TO THE RIGHT!', 'THIS IS THE POLICE. STOP THE CAR!'],
    foot: ['STOP! POLICE!', 'FREEZE!', 'GET ON THE GROUND!', 'STAY WHERE YOU ARE!'],
    armed: ['DROP THE WEAPON!', 'PUT THE GUN DOWN!', 'WEAPON DOWN, HANDS UP!'],
    house: ['COME OUT WITH YOUR HANDS UP!', 'WE HAVE YOU SURROUNDED!', 'EXIT THE HOUSE SLOWLY!'],
    heavy: ['WE HAVE HEAVY SUPPORT ON SITE!', 'THIS IS YOUR LAST WARNING!', 'AIR UNIT IS OVERHEAD!'],
  };
  let lsT = 6, lsLast = '';
  function stepLoudspeaker(dt) {
    if (!wanted || state !== 'play') { lsT = Math.min(lsT, 4); return; }
    if ((lsT -= dt) > 0) return;
    lsT = rand(8, 13);
    const car = cars.filter(c => c.type === 'police' && !c.dead && c !== P.car).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0];
    const cop = peds.find(p => p.cop && !p.dead && Math.hypot(p.x - P.x, p.z - P.z) < 40);
    const src = car && Math.hypot(car.x - P.x, car.z - P.z) < 50 ? car : cop;
    if (!src) return;
    const set = PU().siege || (typeof inHouse === 'function' && inHouse()) ? LINES.house : P.car ? LINES.car : P.weapon > 0 ? LINES.armed : wanted >= 4 ? LINES.heavy : LINES.foot;
    let line = pick(set); if (line === lsLast) line = pick(set); lsLast = line;
    const d = Math.hypot(src.x - P.x, src.z - P.z), v = clamp(1.2 - d / 55, .15, 1);
    squelch(v); setTimeout(() => speak(line, v * .9), 160);
    const b = showBalloon(line, src.x, (src.y || 0) + 4.4, src.z); b.follow = src;
    say('Police loudspeaker', line.charAt(0) + line.slice(1).toLowerCase());
  }
  function stepBalloon(dt) {
    if (!bubble) return;
    bubble.t -= dt;
    if (bubble.follow) bubble.sp.position.set(bubble.follow.x, (bubble.follow.y || 0) + 4.4, bubble.follow.z);
    const k = bubble.t; bubble.sp.material.opacity = k < .4 ? Math.max(0, k / .4) : 1;
    if (k <= 0) { scene.remove(bubble.sp); bubble.sp.material.map.dispose(); bubble.sp.material.dispose(); bubble = null; }
  }

  /* ---------- the negotiator ---------- */
  const card = document.createElement('div'); card.id = 'negotiator'; card.hidden = true;
  card.innerHTML = '<b>Detective Hale, negotiator</b><p></p><div><button type="button" data-a="give">Give up</button><button type="button" data-a="fight">Keep fighting</button></div>';
  card.style.cssText = 'position:fixed;left:50%;bottom:calc(max(12px,env(safe-area-inset-bottom)) + 150px);transform:translateX(-50%);z-index:33;max-width:min(360px,86vw);padding:10px 12px;border-radius:14px;background:rgba(12,16,28,.92);border:2px solid #6aa8ff;box-shadow:0 8px 26px rgba(0,0,0,.5);color:#f4f6fb;font:600 12px/1.35 var(--fl,sans-serif);text-align:center;pointer-events:auto';
  document.body.appendChild(card);
  for (const b of card.querySelectorAll('button')) b.style.cssText = 'appearance:none;margin:6px 4px 0;padding:7px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.3);background:' + (b.dataset.a === 'give' ? '#2c6bff' : 'rgba(255,255,255,.08)') + ';color:#fff;font:800 11px/1 var(--fl,sans-serif);letter-spacing:.05em;text-transform:uppercase';
  const pline = card.querySelector('p');
  const PLEAS = [
    "Rook, this is Detective Hale. Nobody else has to get hurt tonight.",
    "Look around. There's no way out of this one. Walk out and you walk away.",
    "You give up now, it's a night in a cell and a fine. Keep going and it only gets worse.",
    "I've got a dozen officers out here who want to go home. So do you. Let's end this.",
    "Put the gun down, step out slowly, and I'll make sure they treat you fair.",
  ];
  const neg = { on: false, ped: null, still: 0, plea: 0, t: 0, done: false, shown: false };
  function spawnNegotiator() {
    const ang = rand(6.3), x = P.x + Math.sin(ang) * 22, z = P.z + Math.cos(ang) * 22;
    const p = { x, z, y: 0, cop: false, negotiator: true, hp: 60, flee: 0, dead: 0, yaw: 0, cool: 99, life: 999, mesh: person(0x5b6270, 0x23262e, 0x23262e) };
    collide(p, .4); peds.push(p); neg.ped = p; neg.on = true; neg.plea = 0; neg.t = 0;
    banner('Negotiator', 'Detective Hale wants to talk', '#6aa8ff', 2.4);
  }
  function endNegotiator(killed) {
    if (neg.ped && !neg.ped.dead && peds.includes(neg.ped) && typeof removePed === 'function') removePed(neg.ped);
    neg.on = false; neg.ped = null; card.hidden = true; neg.done = true;
    if (killed) { pop('NOT COOL', P.x, (P.y || 0) + 3, P.z, 1.3); setWanted(Math.min(5, wanted + 1)); }
  }
  card.addEventListener('pointerdown', e => {
    const a = e.target && e.target.dataset && e.target.dataset.a; if (!a) return;
    e.preventDefault(); e.stopPropagation();
    if (a === 'give') { endNegotiator(false); if (window.__arrest) window.__arrest.surrender(); }
    else { card.hidden = true; neg.t = -12; say('Detective Hale', 'Your call, Rook. I tried.'); }
  });
  let lastPos = { x: P.x, z: P.z };
  function stepNegotiator(dt) {
    if (!wanted || state !== 'play') { if (neg.on) endNegotiator(false); neg.done = false; neg.still = 0; return; }
    const moved = Math.hypot(P.x - lastPos.x, P.z - lastPos.z); lastPos = { x: P.x, z: P.z };
    neg.still = moved < dt * 1.5 ? neg.still + dt : Math.max(0, neg.still - dt * 2);
    const hiding = PU().siege || (typeof inHouse === 'function' && inHouse());
    if (!neg.on && !neg.done && wanted >= 3 && (neg.still > 7 || hiding)) spawnNegotiator();
    if (!neg.on) return;
    const p = neg.ped;
    if (!p || p.dead) return endNegotiator(true);
    if (!peds.includes(p)) return endNegotiator(false);
    /* stays out in the open at a talking distance, facing you */
    const dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz) || 1;
    if (d > 20) { p.x += dx / d * 3 * dt; p.z += dz / d * 3 * dt; collide(p, .4); }
    p.yaw = Math.atan2(dx, dz); if (p.mesh) { p.mesh.position.set(p.x, p.y || 0, p.z); p.mesh.rotation.y = p.yaw; if (p.mesh.arms) p.mesh.arms[1].rotation.x = -1.6; }
    p.flee = 0;
    neg.t += dt;
    if (neg.t > 0 && neg.t - dt <= 0 || neg.t > 11) {
      neg.t = 0.01;
      const line = PLEAS[neg.plea++ % PLEAS.length];
      pline.textContent = line; card.hidden = false;
      squelch(clamp(1.2 - d / 55, .2, 1)); setTimeout(() => speak(line, clamp(1.2 - d / 55, .2, 1), 1, .98), 160);
      const b = showBalloon(line.length > 38 ? line.slice(0, 36) + '...' : line, p.x, (p.y || 0) + 3.2, p.z); b.follow = p; b.t = 5;
    }
  }

  /* officers and cars move normally now (no cartoon bounce); the words and sounds stay */
  void stepCops;
  const stepAll = FXM.guard('comic police', dt => { stepWords(dt); stepCars(dt); stepLines(dt); stepLoudspeaker(dt); stepBalloon(dt); stepNegotiator(dt); });
  const _tickCP = tick;
  tick = dt => { _tickCP(dt); if (state === 'play' || state === 'down') stepAll(Math.min(dt, .05)); };
  window.__comicPolice = { pop, TOON, get negotiator() { return neg.on; }, speak: (t) => speak(t, 1), endNegotiator };
} catch (e) { console.error('comic-police: this feature failed to start and is off', e); }
