/* ---------- Holo glasses ----------
   A glasses button sits with the buttons at the top right. Put the glasses
   on and the view goes to first person with a holographic overlay. A row of
   tiny glass buttons picks what the glasses show; tap one to turn it on or
   off:
     FOOD     food stalls, park cafes and snacks
     MONEY    cash on the ground and businesses
     POLICE   officers and police cars, with a red warning when they are close
     ITEMS    health, armour and ammo pickups
     SHOPS    the gun shop, clinic, respray and other places on the map
     CARS     empty cars you can take
     PEOPLE   people walking around
   Each thing found gets a small holographic marker with its name and how
   far away it is. Tap the glasses button again to take them off. */
try {
  const CATS = [
    ['food', 'FOOD', '#ffd166'], ['money', 'MONEY', '#8ff0a4'], ['police', 'POLICE', '#ff5d78'], ['items', 'ITEMS', '#7fb8ff'],
    ['shops', 'SHOPS', '#c99bff'], ['cars', 'CARS', '#3fe0c5'], ['people', 'PEOPLE', '#f4f1e8'],
  ];
  const on = new Set(['food', 'money', 'police', 'items']);
  let wearing = false;
  const ui = document.createElement('div'); ui.id = 'holo'; ui.hidden = true;
  ui.innerHTML = '<div class="scan"></div><div class="frame"></div><div class="chips"></div><div class="marks"></div><div class="readout"></div>';
  document.body.appendChild(ui);
  const chips = ui.querySelector('.chips'), marks = ui.querySelector('.marks'), readout = ui.querySelector('.readout');
  const ICONS = {
    food: '<path d="M7 3v8M5 3v4a2 2 0 0 0 4 0V3M7 11v10M16 3c-2 2-2 6 0 8v10"/>',
    money: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="3"/>',
    police: '<path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6z"/><path d="M12 8l1.2 2.5 2.8.3-2 1.9.5 2.8-2.5-1.4-2.5 1.4.5-2.8-2-1.9 2.8-.3z"/>',
    items: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
    shops: '<path d="M4 9l1.5-5h13L20 9M4 9h16v11H4zM9 20v-6h6v6"/>',
    cars: '<path d="M3 15l2-5h14l2 5v4h-2v-1H5v1H3z"/><circle cx="7.5" cy="15.5" r="1.5"/><circle cx="16.5" cy="15.5" r="1.5"/>',
    people: '<circle cx="12" cy="7" r="3.2"/><path d="M5.5 20c0-3.8 2.9-6.5 6.5-6.5s6.5 2.7 6.5 6.5"/>',
  };
  for (const [k, label, col] of CATS) {
    const b = document.createElement('button'); b.className = 'holoChip' + (on.has(k) ? ' on' : ''); b.innerHTML = `<svg viewBox="0 0 24 24">${ICONS[k]}</svg><span>${label}</span>`; b.style.setProperty('--c', col); b.dataset.k = k;
    b.onclick = e => { e.stopPropagation(); if (on.has(k)) on.delete(k); else on.add(k); b.classList.toggle('on', on.has(k)); try { Audio_.tone(on.has(k) ? 1320 : 880, .03, .05, 'sine'); } catch (e2) {} };
    chips.appendChild(b);
  }
  chips.addEventListener('pointerdown', e => e.stopPropagation());

  /* the glasses button */
  const btn = document.createElement('button'); btn.id = 'holoBtn'; btn.setAttribute('aria-label', 'Holo glasses');
  btn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M2 11h20M4 11l1 5a3 3 0 0 0 3 2h1a3 3 0 0 0 3-3v-1a1 1 0 0 1 2 0v1a3 3 0 0 0 3 3h1a3 3 0 0 0 3-2l1-5"/></svg>';
  const placeBtn = () => { const c = $('ctlTop'); if (c && btn.parentNode !== c) c.prepend(btn); else if (!c && !btn.parentNode) document.body.appendChild(btn); };
  placeBtn();
  btn.onclick = e => { e.stopPropagation(); setGlasses(!wearing); };
  function setGlasses(v) {
    if (v && state !== 'play') return;
    wearing = v; ui.hidden = !v; btn.classList.toggle('on', v); document.body.classList.toggle('holo-on', v);
    if (!v) { marks.textContent = ''; pool.length = 0; }
    try { Audio_.tone(v ? 1480 : 660, .06, .08, 'sine'); } catch (e) {}
    banner('', v ? 'Holo glasses on · tap the glass buttons to pick what you see' : 'Holo glasses off', '#3fe0c5', 1.6);
  }

  /* what each button finds */
  const foodSpots = () => {
    const out = [];
    if (typeof stalls !== 'undefined') for (const s of stalls) out.push({ x: s.x, y: 1.6, z: s.z, name: s.name });
    for (const a of (typeof spots !== 'undefined' ? spots : [])) if (/coffee|food|eat|snack|diner|burger|pizza/i.test(a.label)) out.push({ x: a.x, y: 1.6, z: a.z, name: a.label.replace(/^Buy an? /, '') });
    return out;
  };
  function gather() {
    const out = [], R = 140, near = o => Math.abs(o.x - P.x) < R && Math.abs(o.z - P.z) < R;
    if (on.has('food')) for (const f of foodSpots()) if (near(f)) out.push({ ...f, k: 'food' });
    if (on.has('money')) {
      for (const p of pickups) if (p.kind === 'cash' && near(p)) out.push({ x: p.x, y: 1.4, z: p.z, name: '$' + (p.val || ''), k: 'money' });
      for (const p of Object.values(PLACES)) if (p.icon === '$' && near(p)) out.push({ x: p.x, y: 3, z: p.z, name: p.name, k: 'money' });
    }
    if (on.has('police')) {
      for (const p of peds) if (p.cop && !p.dead && near(p)) out.push({ x: p.x, y: 2.1, z: p.z, name: 'Officer', k: 'police', warn: Math.hypot(p.x - P.x, p.z - P.z) < 25 });
      for (const c of cars) if (c.type === 'police' && !c.dead && near(c)) out.push({ x: c.x, y: 2.2, z: c.z, name: c.variant === 'transporter' ? 'SWAT van' : c.variant === 'enforcer' ? 'Enforcer' : 'Police car', k: 'police', warn: Math.hypot(c.x - P.x, c.z - P.z) < 40 });
    }
    if (on.has('items')) for (const p of pickups) if (p.kind !== 'cash' && near(p)) out.push({ x: p.x, y: 1.4, z: p.z, name: { health: 'Health', armor: 'Armour', ammo: 'Ammo' }[p.kind] || p.kind, k: 'items' });
    if (on.has('shops')) for (const p of Object.values(PLACES)) if (p.icon !== '$' && near(p)) out.push({ x: p.x, y: 3, z: p.z, name: p.name, k: 'shops' });
    if (on.has('cars')) for (const c of cars) if (!c.dead && !c.driver && c !== P.car && c.type !== 'police' && !c.def.air && near(c) && Math.hypot(c.x - P.x, c.z - P.z) < 60) out.push({ x: c.x, y: 1.9, z: c.z, name: c.def.name || 'Car', k: 'cars' });
    if (on.has('people')) for (const p of peds) if (!p.cop && !p.dead && near(p) && Math.hypot(p.x - P.x, p.z - P.z) < 45) out.push({ x: p.x, y: 2, z: p.z, name: 'Person', k: 'people' });
    for (const o of out) o.d = Math.hypot(o.x - P.x, o.z - P.z);
    out.sort((a, b) => a.d - b.d);
    return out.slice(0, 26);
  }
  const colOf = Object.fromEntries(CATS.map(c => [c[0], c[2]]));
  const pool = [], V = new T.Vector3();
  function drawMarks() {
    const list = gather();
    while (pool.length < list.length) { const d = document.createElement('div'); d.className = 'holoMark'; d.innerHTML = '<i></i><b></b><small></small>'; marks.appendChild(d); pool.push(d); }
    let warn = 0;
    pool.forEach((d, i) => {
      const o = list[i]; if (!o) { d.style.display = 'none'; return; }
      V.set(o.x, o.y, o.z).project(camera);
      if (V.z > 1 || V.x < -1.1 || V.x > 1.1 || V.y < -1.1 || V.y > 1.1) { d.style.display = 'none'; return; }
      d.style.display = ''; d.style.left = ((V.x + 1) / 2 * innerWidth) + 'px'; d.style.top = ((1 - V.y) / 2 * innerHeight) + 'px';
      d.style.setProperty('--c', colOf[o.k]); d.classList.toggle('warn', !!o.warn); if (o.warn) warn++;
      d.children[1].textContent = o.name; d.children[2].textContent = Math.round(o.d) + ' m';
      const sc = clamp(1.25 - o.d / 160, .6, 1.2); d.style.transform = `translate(-50%,-100%) scale(${sc.toFixed(2)})`;
    });
    readout.textContent = `SCAN ${list.length} · ${[...on].map(k => CATS.find(c => c[0] === k)[1]).join(' ') || 'NOTHING PICKED'}${warn ? ' · POLICE CLOSE' : ''}`;
    readout.classList.toggle('warn', warn > 0);
  }

  /* first person view while the glasses are on */
  const look = new T.Vector3();
  const _updateCameraHG = updateCamera;
  updateCamera = dt => {
    _updateCameraHG(dt);
    if (!wearing || state !== 'play' || window.__introCineActive || window.__bedTVOn) return;
    const c = P.car, yaw = camYaw, pitch = camPitch - .22;
    const ex = (c ? c.x : P.x) + Math.sin(yaw) * (c ? .2 : .32), ez = (c ? c.z : P.z) + Math.cos(yaw) * (c ? .2 : .32), ey = (c ? (c.y || 0) + 1.25 : (P.y || 0) + 1.62);
    camera.position.set(ex, ey, ez);
    look.set(ex + Math.sin(yaw) * Math.cos(pitch) * 10, ey - Math.sin(pitch) * 10, ez + Math.cos(yaw) * Math.cos(pitch) * 10);
    camera.lookAt(look);
  };
  /* the glass buttons sit just below everything in the top HUD, with the scan line under them */
  const placeChips = () => {
    let y = 0;
    for (const id of ['hudTop', 'ctlTop', 'obj', 'la-dispatch', 'hudBandTop']) { const e = $(id); if (!e || e.hidden || e.offsetParent === null) continue; const r = e.getBoundingClientRect(); if (r.height > 0 && r.top < innerHeight * .45) y = Math.max(y, r.bottom); }
    chips.style.top = Math.round(y + 6) + 'px'; readout.style.top = Math.round(y + 6 + 30) + 'px';
  };
  let t = 0, pt = 0;
  const step = FXM.guard('holo glasses', dt => {
    placeBtn();
    btn.hidden = state !== 'play' && state !== 'paused';
    if (!wearing) return;
    if (state === 'title' || state === 'down') { setGlasses(false); return; }
    if ((pt -= dt) <= 0) { pt = .5; placeChips(); }
    if ((t -= dt) <= 0) { t = 1 / 20; drawMarks(); }
  });
  const _tickHG = tick;
  tick = dt => { _tickHG(dt); step(dt); };
  window.__holoGlasses = { get on() { return wearing; }, set: setGlasses, cats: () => [...on], toggle: k => { const b = chips.querySelector(`[data-k="${k}"]`); if (b) b.click(); }, get shown() { return pool.filter(d => d.style.display !== 'none').length; } };
} catch (e) { console.error('holo-glasses: this feature failed to start and is off', e); }
