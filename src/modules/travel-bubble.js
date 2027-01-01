/* ================= travel bubbles: tap to go where the game sends you =================
   Whenever the game tells you to visit someone or somewhere (out of ammo: visit Gill & Son, the story
   sending you to Juno's Garage, a clinic, a respray, the mall, the hotel, the stadium), a travel button
   comes up in the bottom-left slot, "GO TO GILL & SON". Tap it and you drop in there, the same way as
   when you travel from the map. It goes away once you are there, and a message's button goes away by
   itself after half a minute. */
(() => {
  const T_ = typeof TRAVEL !== 'undefined' ? TRAVEL : [], byId = id => T_.find(t => t.id === id);
  const shop = (k, name, re) => PLACES[k] && ({ name, re, x: PLACES[k].x, z: PLACES[k].z - 8.5, yaw: 0, at: PLACES[k] });
  const DESTS = [
    shop('guns', 'Gill & Son', /gill\s*&\s*son|gill and son/i),
    shop('paint', 'Coastline Respray', /respray/i),
    shop('clinic', 'Calder Clinic', /calder clinic|the clinic/i),
    ...[['garage', /juno/i], ['mall', /galleria|the mall/i], ['hotel', /calder grand|the hotel/i], ['stadium', /stadium/i]]
      .map(([id, re]) => { const t = byId(id); return t && { name: t.name, re, x: t.x, z: t.z, yaw: t.yaw, at: id === 'garage' ? PLACES.garage : t }; }),
  ].filter(Boolean);
  const btn = document.createElement('button'); btn.id = 'travelBubble'; btn.type = 'button'; btn.hidden = true;
  btn.style.cssText = 'position:fixed;left:-10000px;top:0;opacity:0;pointer-events:none';
  document.body.appendChild(btn);
  let cur = null, until = 0, bigSig = '', objSig_ = '', saySig = '';
  const text = id => { const e = $(id); return e ? (e.textContent || '').replace(/\s+/g, ' ').trim() : ''; };
  const find = s => DESTS.find(d => d.re.test(s));
  const far = d => Math.hypot(P.x - d.at.x, P.z - d.at.z) > 45;
  btn.onclick = e => {
    if (e && e.preventDefault) e.preventDefault();
    if (!cur || state !== 'play') return;
    const d = cur; cur = null; btn.hidden = true;
    if (window.__mapDrop) window.__mapDrop.trigger(d.x, d.z, d.yaw, d.name);
    else if (typeof travel === 'function') { const t = T_.find(q => q.name === d.name); if (t) travel(t.id); }
  };
  const VISIT = /visit|go to|head to|get to|go see|meet|walk into|back to|find/i;
  const step = FXM.guard('travel bubble', dt => {
    if (state !== 'play') { btn.hidden = true; return; }
    const now = performance.now();
    /* a message on screen that sends you somewhere */
    const big = text('big'), obj = text('obj'), said = text('say');
    if (big !== bigSig) { bigSig = big; const d = VISIT.test(big) && find(big); if (d && far(d)) { cur = d; until = now + 30000; } }
    if (said !== saySig) { saySig = said; const d = VISIT.test(said) && find(said); if (d && far(d)) { cur = d; until = now + 30000; } }
    /* the story or a job pointing at a place: the button stays while it does */
    if (obj !== objSig_) objSig_ = obj;
    const od = VISIT.test(obj) && !/lose the police/i.test(obj) && find(obj);
    /* at home the story's button waits: the home's own buttons come first there */
    const atHome = typeof HM !== 'undefined' && HM.lot && P.x > HM.lot.x0 && P.x < HM.lot.x1 && P.z > HM.lot.z0 && P.z < HM.lot.z1;
    void od; void atHome;   /* the story's own objective does not bring up a button: only a message telling you to go somewhere does */
    if (cur && until === Infinity && atHome) cur = null;
    if (cur && (!far(cur) || now > until || (until === Infinity && cur !== od))) cur = null;
    const show = !!cur && !P.ride && !(typeof me15 !== 'undefined' && me15) && !window.__introCineActive;
    btn.hidden = !show;
    if (show) { const label = 'Go to ' + cur.name; if (btn.textContent !== label) btn.textContent = label; }
  });
  let t = 0;
  const _tickTB = tick;
  tick = dt => { _tickTB(dt); if ((t -= dt) <= 0) { t = .25; step(dt); } };
  window.__travelBubble = { get to() { return cur && cur.name; }, go: () => btn.onclick(), dests: DESTS.map(d => d.name) };
})();
