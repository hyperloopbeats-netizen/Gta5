/* ================================================================================
   ENGINE 4: black glass HUD and touch controls
   ================================================================================ */
if (TOUCH) {
  const hud = document.querySelector('.hud'), touch = $('touch');
  const el = (id, cls, ...kids) => { const d = document.createElement('div'); d.id = id; if (cls) d.className = cls; d.append(...kids); return d; };
  const ICON = {
    fire: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 1v5M12 18v5M1 12h5M18 12h5"/>',
    aim: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16"/>',
    gun: '<path d="M3 7h18v5h-9l-2 7H6l1-7H3z"/>',
    reload: '<path d="M20 12a8 8 0 1 1-2.5-5.8M20 3v5h-5"/>',
    car: '<path d="M3 16v-4l3-6h12l3 6v4zM3 12h18M6 16v3M18 16v3"/>',
    jump: '<path d="M5 13l7-7 7 7M5 20l7-7 7 7"/>',
    brake: '<circle cx="12" cy="12" r="9"/><path d="M9 8v8M15 8v8"/>',
    up: '<path d="M12 20V4M5 11l7-7 7 7"/>', down: '<path d="M12 4v16M5 13l7 7 7-7"/>',
    roll: '<path d="M4 12a8 8 0 1 0 8-8M12 4L8 1M12 4L8 8"/>',
    horn: '<path d="M3 9v6h4l8 5V4L7 9zM18 9c1.500 1.500 1.500 4.500 0 6"/>',
    focus: '<path d="M13 2L4 14h7l-1 8 10-13h-7z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/>',
    phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    partner: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-5 3-7 7-7s7 2 7 7M17 5a4 4 0 0 1 0 7M19 15c2 1 3 3 3 6"/>',
    more: '<path d="M5 12h.1M12 12h.1M19 12h.1"/>',
    order: '<path d="M5 22V3M5 4h13l-3 4 3 4H5"/>',
    swap: '<path d="M4 8h15l-4-4M20 16H5l4 4"/>',
    radio: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    cab: '<path d="M4 17v-5l2-5h12l2 5v5zM10 7V4h4v3M7 17v3M17 17v3"/>',
  };
  const face = (b, icon, label) => { const sig = icon + label; if (b.dataset.sig === sig) return; b.dataset.sig = sig; b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[icon]}</svg><span>${label}</span>`; b.setAttribute('aria-label', label); };
  const release = [];
  function button(cls, icon, label, down, up) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'gb ' + cls; face(b, icon, label);
    let id = null;
    const end = e => { if (id === null || (e && e.pointerId !== undefined && e.pointerId !== id)) return; id = null; b.classList.remove('down'); if (up) up(); };
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (id !== null && id !== e.pointerId) end();
      id = e.pointerId; try { b.setPointerCapture(id); } catch (x) {}
      b.classList.add('down'); b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse');
      if (navigator.vibrate) navigator.vibrate(8);
      down();
    });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, end);
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, end, { passive: true });
    release.push(() => { if (id !== null) end(); });
    return b;
  }
  const tap = code => () => action(code);

  /* throw away every old button, keep the stick */
  const stickEl = $('stick'), knob = stickEl.firstElementChild;
  touch.textContent = ''; stickEl.removeAttribute('style');

  /* action cluster */
  const hold = k => [() => keys[k] = true, () => keys[k] = false];
  const B = {
    reload: button('cyan', 'reload', 'LOAD', () => { if (!P.car) action('KeyR'); }),
    gun: button('amber', 'gun', 'GUN', tap('KeyQ')),
    aim: button('violet', 'aim', 'AIM', () => aimHeld = !aimHeld),
    alt: button('cyan', 'roll', 'ROLL', () => { if (!P.car) dodge(); else if (P.car.def.air) keys.KeyC = true; else action('KeyH'); }, () => keys.KeyC = false),
    car: button('amber', 'car', 'CAR', tap('KeyE')),
    focus: button('violet', 'focus', 'FOCUS', tap('KeyX')),
    jump: button('cyan', 'jump', 'JUMP', ...hold('Space')),
    fire: button('pink fire', 'fire', 'FIRE', () => { firing = true; fired = false; }, () => firing = false),
  };
  const pad = el('pad'); for (const [k, b] of Object.entries(B)) { b.classList.add('gb-' + k); b.style.gridArea = k; pad.append(b); }

  /* side rail, with a fly-out for the less used ones */
  const more = el('more', 'glass');
  const moreBtn = button('cyan', 'more', 'MORE', () => { more.classList.toggle('open'); moreBtn.classList.toggle('on', more.classList.contains('open')); });
  const M2 = { mode: button('pink', 'reload', 'MODE', () => nextMode()), order: button('cyan', 'order', 'ORDER', tap('KeyV')), swap: button('pink', 'swap', 'SWITCH', tap('Tab')), radio: button('violet', 'radio', 'RADIO', () => banner('', '♪ ' + Audio_.radio(), '#3fe0c5', 1.6)), cab: button('amber', 'cab', 'CAB JOB', tap('KeyG')) };
  more.append(...Object.values(M2));
  const rail = el('rail', 'glass',
    button('pink', 'pause', 'PAUSE', () => { release.forEach(f => f()); setPause(true); }),
    button('cyan', 'map', 'MAP', tap('KeyM')),
    button('violet', 'phone', 'PHONE', tap('KeyT')),
    button('amber', 'partner', 'CREW', tap('KeyB')),
    moreBtn);

  /* left thumbstick: fixed base, drag anywhere on it (bulletproof touch + pointer lifecycle for iOS Safari) */
  stickEl.classList.add('glass'); knob.removeAttribute('style');
  let sid = null, tid = null;
  const steerAt = (cx, cy) => {
    const r = stickEl.getBoundingClientRect();
    if (!r.width) return;
    const R = r.width * .36;
    const dx = (cx - r.left - r.width / 2) / R, dy = (cy - r.top - r.height / 2) / R;
    const l = Math.max(1, Math.hypot(dx, dy));
    stick.x = dx / l; stick.y = dy / l;
    knob.style.transform = `translate(${stick.x * R}px,${stick.y * R}px)`;
    stickEl.classList.toggle('max', Math.hypot(stick.x, stick.y) >= .88);
  };
  const drop = () => {
    sid = null; tid = null;
    stick.x = stick.y = 0;
    knob.style.transform = '';
    stickEl.classList.remove('down', 'max');
  };
  const findTouch = (list, id) => {
    if (!list) return null;
    for (let i = 0; i < list.length; i++) if (list[i].identifier === id) return list[i];
    return null;
  };
  const checkTouchAlive = e => {
    if (tid === null) return;
    if (!e.touches || !findTouch(e.touches, tid)) drop();
  };
  /* Primary path on touchscreens: native Touch Events track exact touch.identifier reliably even across iOS iframes */
  stickEl.addEventListener('touchstart', e => {
    e.preventDefault();
    const t = e.changedTouches && e.changedTouches[0];
    if (!t) return;
    sid = null;
    tid = t.identifier;
    stickEl.classList.add('down');
    steerAt(t.clientX, t.clientY);
  }, { passive: false });
  addEventListener('touchmove', e => {
    if (tid === null) return;
    const t = findTouch(e.touches, tid);
    if (!t) { drop(); return; }
    if (e.cancelable) e.preventDefault();
    steerAt(t.clientX, t.clientY);
  }, { passive: false });
  addEventListener('touchend', checkTouchAlive, { passive: true });
  addEventListener('touchcancel', checkTouchAlive, { passive: true });
  addEventListener('touchstart', checkTouchAlive, { passive: true });

  /* Fallback path for mouse / pen / non-touch pointer devices (ignore touch pointers handled above) */
  stickEl.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') return;
    e.preventDefault();
    tid = null;
    sid = e.pointerId;
    try { stickEl.setPointerCapture(sid); } catch (x) {}
    stickEl.classList.add('down');
    steerAt(e.clientX, e.clientY);
  });
  addEventListener('pointermove', e => {
    if (sid === null || e.pointerId !== sid) return;
    if (e.pointerType === 'mouse' && e.buttons === 0) { drop(); return; }
    steerAt(e.clientX, e.clientY);
  }, { passive: true });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    stickEl.addEventListener(n, e => { if (sid !== null && e.pointerId === sid) drop(); });
  }
  for (const n of ['pointerup', 'pointercancel']) {
    addEventListener(n, e => { if (sid !== null && e.pointerId === sid) drop(); }, { passive: true });
  }
  release.push(drop);
  addEventListener('blur', () => release.forEach(f => f()));
  addEventListener('pagehide', () => release.forEach(f => f()));
  document.addEventListener('visibilitychange', () => { if (document.hidden) release.forEach(f => f()); });
  document.addEventListener('contextmenu', e => e.preventDefault());

  /* HUD pieces stacked in containers, so nothing can sit on top of anything else */
  const bars = $('bars'); bars.classList.add('glass');
  ['HP', 'ARMOR', 'FOCUS', 'STAMINA'].forEach((name, i) => { const bar = bars.children[i]; if (!bar) return; const row = document.createElement('div'); row.className = 'stat'; const s = document.createElement('span'); s.textContent = name; bar.before(row); row.append(s, bar); });
  for (const id of ['tr', 'obj', 'mate', 'say', 'prompt']) $(id).classList.add('glass');
  $('speed').classList.add('glass'); dmgCv.classList.add('glass');
  const top = el('hudTop', '', el('topRow', '', $('map'), $('tr')), $('obj'), el('statRow', '', bars, $('mate')));
  const info = el('hudInfo', '', $('say'), $('prompt'), el('gauges', '', $('speed'), dmgCv));
  hud.append(top, info);
  touch.append(el('deck', '', stickEl, pad), rail, more);

  const _updateHud4 = updateHud;
  updateHud = dt => {
    _updateHud4(dt);
    const c = P.car, mode = c ? (c.def.air ? 'heli' : 'car') : 'foot', w = WEAPONS[P.weapon];
    face(B.alt, ...(mode === 'foot' ? ['roll', 'ROLL'] : mode === 'heli' ? ['down', 'DOWN'] : ['horn', 'HORN']));
    face(B.jump, ...(mode === 'foot' ? ['jump', 'JUMP'] : mode === 'heli' ? ['up', 'UP'] : ['brake', 'BRAKE']));
    const off = (b, v) => b.classList.toggle('off', v);
    off(B.reload, !!c || !P.weapon); off(B.aim, !!c || !P.weapon); off(B.fire, !!c && !(P.weapon && w.drive));
    off(B.focus, save.who === 0 ? !c : !!c); off(M2.order, !mate); off(M2.cab, !(c && c.type === 'taxi'));
    B.aim.classList.toggle('on', aimHeld); B.focus.classList.toggle('on', focusOn);
    B.car.classList.toggle('ready', !c && !!(nearCar() || nearBiz() >= 0 || spotNear()));
    if (c && aimHeld) aimHeld = false;
  };
  /* don't leave a button stuck down behind a menu */
  const _show = show;
  show = id => { if (id) { release.forEach(f => f()); firing = false; keys.Space = keys.KeyC = false; more.classList.remove('open'); moreBtn.classList.remove('on'); } _show(id); };
}

