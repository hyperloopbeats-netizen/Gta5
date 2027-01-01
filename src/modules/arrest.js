/* =====================================================================
   ARRESTS: CUFFS, THE RIDE, PROCESSING, RELEASE
   Police can now arrest you:
   - an officer next to you while you are unarmed (as before),
   - an officer next to you when you are badly hurt, armed or not,
   - stopping your car with a police car on you (as before),
   - or giving up to the negotiator.
   What happens next:
   1. Cuffs: you kneel with your hands behind your back and an officer
      stands over you, with the camera close in.
   2. The ride: you are driven to the Police Precinct in the back of a
      police car. At four stars or more it is the prison bus to Saltline
      State Prison, through its gates.
   3. Processing: mugshot with a booking number, fingerprints, your
      belongings, the charges and the bail (or the sentence at prison).
      Tap to skip each step.
   4. Release: you walk out of the precinct (or the prison gate, where a
      car is left for you) with full health and no wanted level.
   ===================================================================== */
try {
  const S = { stage: '', t: 0, stars: 0, prison: false, car: null, cop: null, from: null, to: null, fee: 0, days: 0, charges: [], kills: 0 };
  let copKills = 0, civKills = 0;
  const _killPedAR = killPed;
  killPed = (p, by) => { const was = p && !p.dead; _killPedAR(p, by); if (was && by && p.dead) { if (p.cop) copKills++; else civKills++; } };
  const _setWantedAR = setWanted;
  setWanted = n => { if (!n && !S.stage) { copKills = 0; civKills = 0; } _setWantedAR(n); };

  /* ---------- the processing screen ---------- */
  const ui = document.createElement('div'); ui.id = 'booking'; ui.hidden = true;
  ui.innerHTML = '<div class="bk"><div class="bk-top"><b id="bkTitle"></b><span id="bkNo"></span></div><div class="bk-body" id="bkBody"></div><div class="bk-foot"><span id="bkStep"></span><button type="button" id="bkNext">Continue</button></div></div><div class="bk-flash" id="bkFlash"></div>';
  document.body.appendChild(ui);
  const css = document.createElement('style');
  css.textContent = `#booking{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(4,6,12,.82);color:#eef1f6;font:600 13px/1.4 var(--fl,sans-serif)}
#booking[hidden]{display:none}
#booking .bk{width:min(420px,90vw);border-radius:16px;background:#121826;border:2px solid #6aa8ff;box-shadow:0 14px 40px rgba(0,0,0,.6);overflow:hidden}
#booking .bk-top{display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:#1c2a44;font:800 13px/1 var(--fl,sans-serif);letter-spacing:.08em;text-transform:uppercase}
#booking .bk-top span{color:#ffb347}
#booking .bk-body{padding:14px;min-height:150px}
#booking .bk-foot{display:flex;justify-content:space-between;align-items:center;padding:10px 14px;border-top:1px solid rgba(255,255,255,.1)}
#booking .bk-foot span{opacity:.7;font-size:11px}
#booking button{appearance:none;border:0;border-radius:10px;padding:9px 16px;background:#2c6bff;color:#fff;font:800 12px/1 var(--fl,sans-serif);letter-spacing:.06em;text-transform:uppercase}
#booking .mug{display:flex;gap:12px;align-items:center}
#booking .board{flex:none;width:118px;height:150px;border-radius:8px;background:repeating-linear-gradient(0deg,#2a3246 0 14px,#323b52 14px 15px);position:relative;overflow:hidden}
#booking .board i{position:absolute;left:32px;bottom:0;width:54px;height:96px;border-radius:26px 26px 4px 4px;background:#e8286e}
#booking .board u{position:absolute;left:41px;bottom:86px;width:36px;height:40px;border-radius:12px;background:#c98d6a;text-decoration:none}
#booking .plate{margin-top:6px;padding:6px 8px;border-radius:6px;background:#0b0f18;font:800 12px/1.2 ui-monospace,monospace;color:#fff}
#booking .prints{display:flex;gap:8px;margin-top:8px}
#booking .prints em{width:42px;height:54px;border-radius:50% 50% 45% 45%;background:repeating-radial-gradient(circle at 50% 60%,#1b2230 0 2px,#8a93a6 2px 3px);opacity:.15;transition:opacity .25s}
#booking .prints em.on{opacity:1}
#booking ul{margin:6px 0 0;padding-left:18px}
#booking .big{font:800 26px/1.1 var(--fl,sans-serif);color:#ffb347}
#booking .bk-flash{position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;transition:opacity .35s}`;
  document.head.appendChild(css);
  const $b = id => document.getElementById(id);
  let steps = [], stepI = 0, stepT = 0;
  const bookNo = () => 'SL-' + (100000 + Math.floor(Math.random() * 899999));
  function showStep() {
    const s = steps[stepI]; if (!s) return finishProcessing();
    $b('bkTitle').textContent = s.title; $b('bkBody').innerHTML = s.html; $b('bkStep').textContent = `Step ${stepI + 1} of ${steps.length}`;
    $b('bkNext').textContent = stepI === steps.length - 1 ? (S.prison ? 'Walk out of the gate' : 'Walk out') : 'Continue';
    stepT = s.auto || 3.2; if (s.run) s.run();
  }
  $b('bkNext').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); stepI++; showStep(); });
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  function buildSteps() {
    const name = typeof CREW !== 'undefined' && CREW[save.who] ? CREW[save.who].name || 'Rook' : 'Rook';
    const no = bookNo(); $b('bkNo').textContent = no;
    const w = save.owned ? save.owned.filter(Boolean).length : 0;
    steps = [
      { title: 'Mugshot', html: `<div class="mug"><div class="board"><u></u><i></i></div><div><b>${esc(name)}</b><div class="plate">SALTLINE PD<br>${no}<br>${new Date().toLocaleDateString()}</div><p>Look at the camera.</p></div></div>`, run: () => { const f = $b('bkFlash'); f.style.transition = 'none'; f.style.opacity = '.9'; setTimeout(() => { f.style.transition = 'opacity .35s'; f.style.opacity = '0'; }, 60); Audio_.noise(.08, .25, 3800); Audio_.tone(2200, .04, .06, 'square'); } },
      { title: 'Fingerprints', html: '<p>Press each finger on the scanner.</p><div class="prints"><em></em><em></em><em></em><em></em><em></em></div>', run: () => { const ems = ui.querySelectorAll('.prints em'); ems.forEach((e, i) => setTimeout(() => { e.classList.add('on'); Audio_.tone(880 + i * 90, .05, .06, 'sine'); }, 350 + i * 380)); } },
      { title: 'Belongings', html: `<p>Your phone, cash and ${w} weapon${w === 1 ? '' : 's'} are logged and bagged. You get them back on release.</p>` },
      { title: 'Charges', html: `<p>You are charged with:</p><ul>${S.charges.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` },
      S.prison
        ? { title: 'Sentence', html: `<p>The judge gives you</p><div class="big">${S.days} days</div><p>at Saltline State Prison. Time passes...</p>`, auto: 3.6, run: () => Audio_.tone(196, .5, .12, 'triangle') }
        : { title: 'Bail', html: `<p>Bail is set and paid from your cash.</p><div class="big">$${S.fee.toLocaleString()}</div>`, run: () => Audio_.tone(523, .12, .1, 'sine') },
    ];
  }
  function finishProcessing() {
    ui.hidden = true; S.stage = 'release'; S.t = 0;
    if (S.prison) { clock = (clock + S.days * 24 * 60 / 12) % 1440; window.__prisonGateOpen = true; }
    const r = S.prison && window.__prison ? window.__prison.release : { x: PLACES.police.x, z: PLACES.police.z + .6, yaw: Math.PI };
    P.x = r.x; P.z = r.z; P.y = 0; P.vy = 0; P.yaw = r.yaw; camYaw = r.yaw; camPitch = .16; lookIdle = 0;
    P.hp = MAX_HP; P.armor = 0; P.mesh.visible = true; P.mesh.rotation.set(0, 0, 0); P.mesh.position.set(P.x, 0, P.z);
    if (P.mesh.arms) for (const a of P.mesh.arms) a.rotation.set(0, 0, 0);
    if (P.car) { P.car.driver = null; P.car = null; }
    _setWantedAR(0); copKills = 0; civKills = 0; clearCops();
    if (S.car && cars.includes(S.car)) removeCar(S.car); S.car = null;
    if (!S.prison) cash(-S.fee);
    state = 'play'; if (typeof blink === 'function') blink();
    banner(S.prison ? 'Released' : 'Out on bail', S.prison ? 'Saltline State Prison · a car is waiting in the visitor lot' : 'Police Precinct', '#8ff0a4', 3);
    setTimeout(() => { window.__prisonGateOpen = false; }, 9000);
    if (typeof persist === 'function') persist();
    S.stage = ''; window.__arrestBusy = false;
  }

  /* ---------- the sequence ---------- */
  function charges(stars) {
    const out = [];
    if (P.car || S.wasCar) out.push('Evading police in a vehicle'); else out.push('Resisting arrest');
    if (copKills) out.push(`Assault on ${copKills} officer${copKills > 1 ? 's' : ''}`);
    if (civKills) out.push(`Harm to ${civKills} civilian${civKills > 1 ? 's' : ''}`);
    if (stars >= 3) out.push('Reckless endangerment');
    if (stars >= 4) out.push('Use of heavy weapons in public');
    if (save.owned && save.owned.some((o, i) => o && i > 0)) out.push('Carrying a firearm');
    return out;
  }
  function start() {
    S.stars = Math.max(1, wanted || 1); S.prison = S.stars >= 4 || !!window.__forcePrison; window.__forcePrison = false; S.wasCar = !!P.car;
    S.fee = Math.min(save.money, 250 + 200 * S.stars); S.days = S.stars * 2 + (copKills ? 2 : 0);
    S.charges = charges(S.stars);
    if (P.car) { const c = P.car; P.car = null; c.driver = null; P.x = c.x + Math.cos(c.yaw) * 1.8; P.z = c.z - Math.sin(c.yaw) * 1.8; P.mesh.visible = true; }
    S.stage = 'cuff'; S.t = 0; S.from = { x: P.x, z: P.z };
    S.cop = peds.filter(p => p.cop && !p.dead).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0] || null;
    window.__arrestBusy = true;
    if (window.__comicPolice) { window.__comicPolice.pop('BUSTED', P.x, 3, P.z, 1.5); window.__comicPolice.speak("You're under arrest. You have the right to remain silent."); }
    say('Officer', "You're under arrest. You have the right to remain silent.");
  }
  const _downAR = down;
  down = kind => {
    const was = state; _downAR(kind);
    if (kind === 'busted' && was === 'play' && state === 'down') { downT = 1e9; FXM.guard('arrest start', start)(); }
  };
  /* officers can cuff you when you are badly hurt, even holding a gun */
  let closeT = 0;
  function checkArrest(dt) {
    if (state !== 'play' || !wanted || P.car || window.__ghostActive) { closeT = 0; return; }
    const hurtBad = P.hp < MAX_HP * .3;
    const cop = hurtBad && peds.some(p => p.cop && !p.dead && Math.hypot(p.x - P.x, p.z - P.z) < 2.2);
    closeT = cop ? closeT + dt : 0;
    if (closeT > 1.3) { closeT = 0; down('busted'); }
  }
  function surrender() {
    if (state !== 'play') return;
    if (P.car) { P.car.vx = P.car.vz = 0; }
    banner('', 'You raise your hands', '#6aa8ff', 1.6);
    down('busted');
  }

  const V2 = new T.Vector3();
  function poseCuffed(k) {
    const m = P.mesh; if (!m) return;
    m.visible = true; m.rotation.set(0, P.yaw, 0); m.position.set(P.x, -.35 * k, P.z);
    if (m.arms) { m.arms[0].rotation.set(.7 * k, 0, .35 * k); m.arms[1].rotation.set(.7 * k, 0, -.35 * k); }
    if (m.legs) { m.legs[0].rotation.x = -1.3 * k; m.legs[1].rotation.x = .2 * k; }
  }
  function placeRide() {
    /* arrested inside a shop or flat: leave the inside rooms first */
    if (typeof INNER !== 'undefined' && INNER.on && typeof dropInner === 'function') { dropInner(); INNER.on = false; if (typeof floor12 !== 'undefined') floor12 = 0; }
    const prison = S.prison && window.__prison;
    let from, to;
    if (prison) { from = { x: -866, z: -3 }; to = { x: -948, z: -3 }; window.__prisonGateOpen = true; }
    else { const p = PLACES.police; from = { x: p.x - 80, z: roadAt(2) + 3.2 }; to = { x: p.x - 4, z: roadAt(2) + 3.2 }; }
    clearCops();
    let c = null;
    try { c = makeCar(prison ? 'citybus' : 'police', from.x, from.z, Math.atan2(to.x - from.x, to.z - from.z), prison ? 0xf2f4f6 : 0x17181d); } catch (e) { c = null; }
    if (c) { c.keep = true; c.driver = null; c.transport = true; }
    S.car = c; S.from = from; S.to = to;
    P.mesh.visible = false;
    if (typeof blink === 'function') blink();
  }
  function stepSeq(dt) {
    if (!S.stage) return;
    S.t += dt;
    if (S.stage === 'cuff') {
      const k = clamp(S.t / .5, 0, 1); poseCuffed(k);
      if (S.cop && !S.cop.dead) { const tx = P.x - Math.sin(P.yaw) * 1.1, tz = P.z - Math.cos(P.yaw) * 1.1; S.cop.x = lerp(S.cop.x, tx, Math.min(1, dt * 3)); S.cop.z = lerp(S.cop.z, tz, Math.min(1, dt * 3)); if (S.cop.mesh) { S.cop.mesh.position.set(S.cop.x, 0, S.cop.z); S.cop.mesh.rotation.y = P.yaw; } }
      const a = P.yaw + Math.PI * .75 + S.t * .25;
      camera.position.set(P.x + Math.sin(a) * 4.2, 2.1, P.z + Math.cos(a) * 4.2); camera.lookAt(P.x, .9, P.z);
      if (S.t > 2.6) { S.stage = 'ride'; S.t = 0; FXM.guard('arrest ride', placeRide)(); }
    } else if (S.stage === 'ride') {
      const dur = S.prison ? 7 : 5.5, k = clamp(S.t / dur, 0, 1), e = k * k * (3 - 2 * k);
      const x = lerp(S.from.x, S.to.x, e), z = lerp(S.from.z, S.to.z, e), yaw = Math.atan2(S.to.x - S.from.x, S.to.z - S.from.z);
      P.x = x; P.z = z;
      if (S.car) { S.car.x = x; S.car.z = z; S.car.yaw = yaw; S.car.vx = S.car.vz = 0; if (S.car.mesh) { S.car.mesh.position.set(x, S.car.mesh.position.y, z); S.car.mesh.rotation.y = yaw; } }
      const back = 9 + (S.prison ? 4 : 0);
      V2.set(x - Math.sin(yaw) * back + Math.cos(yaw) * 3, 3.6, z - Math.cos(yaw) * back - Math.sin(yaw) * 3);
      camera.position.lerp(V2, S.t < .1 ? 1 : Math.min(1, dt * 3)); camera.lookAt(x + Math.sin(yaw) * 6, 1.2, z + Math.cos(yaw) * 6);
      if (k >= 1) { S.stage = 'process'; S.t = 0; buildSteps(); stepI = 0; ui.hidden = false; showStep(); Audio_.tone(330, .2, .1, 'triangle'); }
    } else if (S.stage === 'process') {
      if ((stepT -= dt) <= 0) { stepI++; showStep(); }
    }
  }
  const stepG = FXM.guard('arrest', dt => { stepSeq(dt); checkArrest(dt); });
  const _tickAR = tick;
  tick = dt => { _tickAR(dt); stepG(Math.min(dt, .05)); };
  window.__arrest = { surrender, get busy() { return !!S.stage; }, get stage() { return S.stage; }, state: S, skip: () => { if (S.stage === 'process') { stepI = steps.length; showStep(); } } };
} catch (e) { console.error('arrest: this feature failed to start and is off', e); }
