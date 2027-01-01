/* ---------- HUD cards: map full size, compact top cluster, stats between stick & pad, UP/DOWN always visible, double-tap slideable side rail ---------- */
{
  /* block accidental double-tap / long-press text selection everywhere except real text inputs */
  const isEditable = el => !!(el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable));
  const clearSel = () => {
    try {
      const sel = window.getSelection && window.getSelection();
      if (sel && sel.rangeCount > 0 && !isEditable(document.activeElement)) sel.removeAllRanges();
    } catch (err) {}
  };
  document.addEventListener('selectstart', e => { if (!isEditable(e.target)) { e.preventDefault(); clearSel(); } }, { capture: true });
  document.addEventListener('selectionchange', () => { if (!isEditable(document.activeElement)) clearSel(); });
  document.addEventListener('contextmenu', e => { if (!isEditable(e.target)) e.preventDefault(); }, { capture: true });
  document.addEventListener('dblclick', e => { if (!isEditable(e.target)) { e.preventDefault(); clearSel(); } }, { capture: true });
  document.addEventListener('touchstart', e => { if (!isEditable(e.target)) clearSel(); }, { passive: true, capture: true });
  document.addEventListener('pointerdown', e => { if (!isEditable(e.target)) clearSel(); }, { passive: true, capture: true });

  const hudEl = document.querySelector('.hud');
  const div = (id, cls, ...kids) => { const d = document.createElement('div'); if (id) d.id = id; if (cls) d.className = cls; d.append(...kids); return d; };
  const svg = (path, cls) => `<svg class="${cls || 'ico'}" viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
  const ICO = {
    hp: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    arm: '<path d="M12 3l7 3v5c0 5-3.2 8.2-7 10-3.8-1.8-7-5-7-10V6z"/>',
    focus: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    stam: '<path d="M13 2L4 14h7l-1 8 10-13h-7z"/>',
    food: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M16 3c-2 1-3 4-3 7h3v11"/>',
    pin: '<path d="M12 21s-6-6.2-6-11a6 6 0 0 1 12 0c0 4.8-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
    fist: '<path d="M7 11V7.5a1.5 1.5 0 0 1 3 0V10M10 9.5V6.5a1.5 1.5 0 0 1 3 0V10M13 9.5V7a1.5 1.5 0 0 1 3 0v3M16 10V8.5a1.5 1.5 0 0 1 3 0V14c0 4-2.5 7-6.5 7S6 18.5 6 15v-2.5a1.5 1.5 0 0 1 3 0"/>',
    sndOn: '<path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
    sndOff: '<path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6"/>',
    car: '<path d="M3 14l2-5h14l2 5v4h-2v-1H5v1H3z"/><circle cx="7.5" cy="16.5" r="1.5"/><circle cx="16.5" cy="16.5" r="1.5"/>',
    ship: '<path d="M3 17l2 3h14l2-3-9-4-9 4zM7 13V8h10v5M12 4v4"/>',
    train: '<rect x="6" y="4" width="12" height="13" rx="3"/><path d="M6 11h12M9 20l-2 2M15 20l2 2"/>',
    ticket: '<path d="M4 9V6h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z"/><path d="M13 6v12"/>',
    play: '<path d="M7 5l12 7-12 7z" fill="currentColor" stroke="none"/>',
    save: '<path d="M6 4h9l3 3v13H6z"/><path d="M9 4v5h6V4M9 20v-6h6v6"/>',
    gfx: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="currentColor"/><circle cx="15" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="18" r="2" fill="currentColor"/>',
  };

  /* polish title menu buttons with consistent icons */
  const goBtn = $('go'), savesBtn = $('saves');
  if (goBtn && !goBtn.querySelector('svg')) goBtn.innerHTML = svg(ICO.play) + 'Start';
  if (savesBtn && !savesBtn.querySelector('svg')) savesBtn.innerHTML = svg(ICO.save) + 'Saves';

  /* stats: compact rows matching HP, STM, HUN, FOC */
  const bars = $('bars'), all = [...bars.querySelectorAll('.bar')];
  const stamBar = all.find(b => !b.querySelector('i[id]')), barOf = id => $(id) && $(id).parentNode;
  const ROWS = [
    ['hp', 'HP', '#ff5a6a', barOf('hp')],
    ['stam', 'STM', '#5fdc7a', stamBar],
    ['food', 'HUN', '#f6e05e', barOf('food')],
    ['focus', 'FOC', '#60a5fa', barOf('focus')],
    ['arm', 'ARM', '#4fb4ff', barOf('arm')],
  ];
  bars.textContent = ''; bars.classList.add('glass', 'cards');
  const rowOf = {};
  for (const [k, name, col, bar] of ROWS) {
    if (!bar) continue;
    const row = div('', 'stat'), label = document.createElement('span'); row.style.setProperty('--c', col);
    label.innerHTML = svg(ICO[k]) + name; row.append(label, bar); bars.append(row); rowOf[k] = row;
    const fill = bar.querySelector('i'); if (fill && k !== 'food') fill.style.background = col;
    if (k === 'arm') row.style.display = 'none';
  }

  /* minimap ring with north marker, target distance pill and street pill below */
  const map = $('map'), nMark = div('mapN', '', 'N'), dist = div('mapDist', 'glass'), box = div('mapBox', ''), where = div('where', 'glass');
  const col = div('mapCol', '');
  map.replaceWith(col); box.append(map, nMark, dist); col.append(box, where);
  where.innerHTML = svg(ICO.pin) + '<b></b>';
  const EW = ['Coast Road', 'Harbor Street', 'Calder Avenue', 'Union Street', 'Market Street', 'Kingsway', 'Elm Street', 'Mill Road', 'Southgate Road'];
  const NS = ['Westside Drive', 'Pier Street', 'Bayview Avenue', 'Grant Street', 'Main Street', 'Lincoln Avenue', 'Hill Street', 'Ridge Road', 'Eastside Drive'];
  const placeName = (x, z) => {
    for (const v of venues) if (x >= v.x0 && x <= v.x1 && z >= v.z0 && z <= v.z1) return v.name;
    if (z < SEA_Z - 6) return 'Calder Bay';
    if (x > EDGE) return 'Calder Hills';
    if (x < -EDGE) return 'West Side';
    if (z > EDGE + 34) return 'South Beach';
    if (z > EDGE) return 'Boardwalk';
    if (z < -HALF) return 'Coast Road';
    const i = clamp(Math.round((z + HALF) / CELL), 0, N), j = clamp(Math.round((x + HALF) / CELL), 0, N);
    return Math.abs(z + HALF - i * CELL) <= Math.abs(x + HALF - j * CELL) ? EW[i] : NS[j];
  };
  const fmtDist = d => d < 1000 ? Math.max(10, Math.round(d / 10) * 10) + 'm' : (d / 1000).toFixed(1) + 'km';
  const goal = () => target() || (!M && save.mission < MISSIONS.length && !wanted && PLACES.garage) || null;

  /* money, time and weapon pill */
  const tr = $('tr'), gun = $('gunicon'), wrow = div('wpnRow', ''), tile = div('gunTile', '');
  tile.innerHTML = svg(ICO.fist, 'fist'); tile.append(gun); wrow.append($('wpn'), tile); tr.append(wrow);

  /* mate card dot */
  const mate = $('mate');
  if (mate && !$('mateDot')) mate.append(div('mateDot'));

  /* drive panel */
  const speed = $('speed'), carHp = div('carHp', '', document.createElement('small'), dmgCv), gear = div('gear', '');
  const drive = div('drive', 'glass', speed, carHp, gear); hudEl.append(drive);
  speed.classList.remove('glass'); dmgCv.classList.remove('glass');

  /* sound button helper: always crisp speaker SVG icon */
  const syncMuteIcon = btn => {
    if (!btn) return;
    const on = typeof soundOn === 'undefined' ? true : !!soundOn;
    btn.innerHTML = svg(on ? ICO.sndOn : ICO.sndOff);
    btn.setAttribute('aria-label', on ? 'Mute sound' : 'Unmute sound');
  };

  /* contextual action prompt pill (sits neatly above #deck when near a car/booth/station) */
  const promptCard = div('promptCard', '', div('', 'pcIco'), div('', 'pcTxt'));
  promptCard.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation();
    if (typeof action === 'function') action('KeyE');
  });

  /* tap-to-open side rail that slides out smoothly by itself after 3 seconds */
  const rail = $('rail'), more = $('more'), railWrap = div('railWrap', ''), railTab = div('railTab', '');
  railTab.setAttribute('aria-label', 'Show menu');
  const appEl = $('app');
  if (rail) {
    const pauseBtn = rail.querySelector('[aria-label="PAUSE"]');
    if (pauseBtn) pauseBtn.classList.add('pauseBtn');
    railWrap.append(rail);
    if (more) railWrap.append(more);
    appEl.append(railWrap, railTab);

    let hideTimer = 0;
    const closeMore = () => {
      if (more) more.classList.remove('open');
      const mb = rail.querySelector('[aria-label="MORE"]');
      if (mb) mb.classList.remove('on');
    };
    const hideRail = () => {
      clearTimeout(hideTimer);
      hideTimer = 0;
      closeMore();
      appEl.classList.add('rail-hidden');
    };
    const scheduleHide = () => {
      clearTimeout(hideTimer);
      hideTimer = setTimeout(hideRail, 3000);
    };
    const openRail = () => {
      appEl.classList.remove('rail-hidden');
      scheduleHide();
    };
    railTab.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); openRail(); });
    railTab.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); openRail(); });
    rail.addEventListener('pointerdown', () => scheduleHide(), true);
    if (more) more.addEventListener('pointerdown', () => scheduleHide(), true);
    /* hide smoothly by default once gameplay starts */
    let seenPlayRail = false;
    const checkRailPlay = () => {
      if (!seenPlayRail && appEl.classList.contains('play')) { seenPlayRail = true; openRail(); }
      else if (!seenPlayRail) requestAnimationFrame(checkRailPlay);
    };
    checkRailPlay();

    if (TOUCH) {
      const hudTop = $('hudTop');
      const mute = $('mutebtn');
      const gfxBtn = document.createElement('button');
      gfxBtn.id = 'gfxbtn'; gfxBtn.type = 'button'; gfxBtn.setAttribute('aria-label', 'Graphics quality');
      const syncGfxBtn = () => {
        const lbl = window.__vfxUI ? window.__vfxUI.shortLabel() : 'AUTO';
        gfxBtn.innerHTML = svg(ICO.gfx) + `<span>${lbl}</span>`;
        gfxBtn.setAttribute('title', 'Graphics quality: ' + lbl);
      };
      window.__syncGfxBtn = syncGfxBtn;
      gfxBtn.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation();
        if (window.__vfxUI) window.__vfxUI.open();
      });
      syncGfxBtn();

      const SPEED_LEVELS = [
        { lvl: -1, label: '-1', desc: '0.5×', mult: 0.5 },
        { lvl: 0,  label: '0',  desc: '1×',   mult: 1.0 },
        { lvl: 1,  label: '+1', desc: '1.75×', mult: 1.75 },
        { lvl: 2,  label: '+2', desc: '2.5×', mult: 2.5 },
        { lvl: 3,  label: '+3', desc: '3.25×', mult: 3.25 },
        { lvl: 4,  label: '+4', desc: '4×',   mult: 4.0 },
      ];
      if (!SPEED_LEVELS.some(s => s.lvl === save.speedLvl)) save.speedLvl = 0;
      const getSpeedSpec = lvl => SPEED_LEVELS.find(s => s.lvl === lvl) || SPEED_LEVELS[1];
      window.__gameSpeedMult = getSpeedSpec(save.speedLvl).mult;

      const speedBtn = document.createElement('button');
      speedBtn.id = 'speedbtn'; speedBtn.type = 'button'; speedBtn.setAttribute('aria-label', 'Game speed');
      const speedMenu = div('speedMenu', 'glass');
      speedMenu.hidden = true;
      const syncSpeedUI = () => {
        const cur = getSpeedSpec(save.speedLvl);
        window.__gameSpeedMult = cur.mult;
        speedBtn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 14l4-4"/><path d="M4.6 16a8 8 0 1 1 14.8 0"/><circle cx="12" cy="14" r="1.4" fill="currentColor" stroke="none"/></svg><span>${cur.label}</span>`;
        speedBtn.setAttribute('title', `Game speed: ${cur.label} (${cur.desc})`);
        for (const b of speedMenu.querySelectorAll('button')) {
          b.classList.toggle('on', +b.dataset.lvl === cur.lvl);
        }
      };
      for (const s of SPEED_LEVELS) {
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.lvl = String(s.lvl);
        b.innerHTML = `<b>${s.label}</b><small>${s.desc}</small>`;
        const pickLvl = e => {
          e.preventDefault(); e.stopPropagation();
          save.speedLvl = s.lvl;
          persist();
          syncSpeedUI();
          speedMenu.hidden = true;
        };
        b.addEventListener('pointerdown', pickLvl);
        b.addEventListener('click', pickLvl);
        speedMenu.appendChild(b);
      }
      const toggleSpeedMenu = e => {
        e.preventDefault(); e.stopPropagation();
        speedMenu.hidden = !speedMenu.hidden;
      };
      speedBtn.addEventListener('pointerdown', toggleSpeedMenu);
      document.addEventListener('pointerdown', e => {
        if (!speedMenu.hidden && !speedMenu.contains(e.target) && e.target !== speedBtn && !speedBtn.contains(e.target)) {
          speedMenu.hidden = true;
        }
      });
      addEventListener('keydown', e => { if (!speedMenu.hidden && e.code === 'Escape') speedMenu.hidden = true; });
      syncSpeedUI();
      appEl.append(speedMenu);

      const ctlTop = div('ctlTop', '');
      ctlTop.append(speedBtn, gfxBtn);
      if (mute) { ctlTop.append(mute); syncMuteIcon(mute); }
      if (pauseBtn) ctlTop.append(pauseBtn);

      const hudLeftStack = div('hudLeftStack', '', tr);
      if (mate) hudLeftStack.append(mate);
      const hudTopMain = div('hudTopMain', '', hudLeftStack, ctlTop);
      const hudMeta = div('hudMeta', '', hudTopMain);
      const hudCluster = div('hudCluster', '', hudMeta, $('obj'));
      if (hudTop) { hudTop.textContent = ''; hudTop.append(col, hudCluster); }

      /* move stats (#bars) cleanly down into #deck BETWEEN thumbstick (#stick) and buttons (#pad) */
      const deck = $('deck'), stickEl2 = $('stick'), padEl2 = $('pad');
      if (deck && stickEl2 && padEl2) {
        deck.textContent = '';
        deck.append(stickEl2, bars, padEl2);
      }
      appEl.append(promptCard);
      const gauges = $('gauges'); if (gauges && !gauges.children.length) gauges.remove();
    }
  }

  let whereT = 0, whereSig = '', speedSig = '', clockSig = '', objRaw = '', promptSig = '', lastSound = null;
  const _updateHudC = updateHud;
  updateHud = dt => {
    _updateHudC(dt);
    /* mark flying mode on #app so UP & DOWN glow clearly in cyan */
    const c = P.car;
    appEl.classList.toggle('flying', !!(c && c.def && c.def.air));

    /* north marker and target distance */
    const rot = camYaw - Math.PI;
    nMark.style.left = 50 + 50 * Math.sin(rot) + '%'; nMark.style.top = 50 - 50 * Math.cos(rot) + '%';
    const g = goal(), d = g ? Math.hypot(g.x - P.x, g.z - P.z) : 0, ds = g ? fmtDist(d) : '';
    if (dist.textContent !== ds) dist.textContent = ds; dist.style.display = ds ? '' : 'none';
    if ((whereT -= dt) <= 0) { whereT = .3; const n = (INNER.on && inner && inner.name) || placeName(P.x, P.z); if (n !== whereSig) { whereSig = n; where.lastChild.textContent = n; } }

    /* story objective + live track chip */
    const ob = $('obj'), raw = ob.innerHTML;
    if (raw !== objRaw) {
      objRaw = raw;
      if (raw.trim()) {
        const clean = raw.replace(/\((CAR button|CAR|E|F)\)/g, (m, k) => `<em>(${k === 'CAR button' ? 'CAR' : k})</em>`);
        const tmp = document.createElement('div'); tmp.innerHTML = clean;
        const sm = tmp.querySelector('small');
        const label = sm ? sm.outerHTML : '<small>Story</small>';
        if (sm) sm.remove();
        const track = (typeof music !== 'undefined' && music.on && (typeof soundOn === 'undefined' || soundOn))
          ? (music.title || (typeof SYNTH !== 'undefined' && SYNTH[music.mood] && SYNTH[music.mood].name) || '') : '';
        ob.innerHTML = `${label}<span class="objText">${tmp.innerHTML.trim()}</span>${track ? `<span class="objTrack">♫ ${track}</span>` : ''}`;
        const trChip = ob.querySelector('.objTrack');
        if (trChip && typeof openMusic === 'function') trChip.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); openMusic(); });
        objRaw = ob.innerHTML;
      }
    }

    /* contextual prompt pill above #deck */
    const prText = ($('prompt') && $('prompt').textContent || '').trim();
    if (prText !== promptSig) {
      promptSig = prText;
      promptCard.classList.toggle('on', !!prText);
      if (prText) {
        const low = prText.toLowerCase();
        const ic = /boat|ferry|ship|harbor|pier|ticket/.test(low) ? ICO.ship
          : /train|skyline|subway|station/.test(low) ? ICO.train
          : /cab|taxi|car|drive|bike|heli|van|sedan/.test(low) ? ICO.car : ICO.ticket;
        promptCard.firstChild.innerHTML = svg(ic);
        promptCard.lastChild.textContent = prText.replace(/^\[?E\]?\s*[:·-]?\s*/i, '').replace(/\s*\(E\)\s*/i, ' ');
      }
    }

    /* stats: show armor only when player has armor */
    if (rowOf.food) rowOf.food.style.display = save.hunger === 'off' ? 'none' : '';
    if (rowOf.arm) rowOf.arm.style.display = P.armor > 0 ? '' : 'none';

    /* keep mute icon synced (never allow plain text "SOUND"/"MUTED" to stay) */
    const mBtn = $('mutebtn');
    if (mBtn && ((typeof soundOn !== 'undefined' && soundOn !== lastSound) || !mBtn.querySelector('svg'))) {
      lastSound = typeof soundOn === 'undefined' ? true : soundOn;
      syncMuteIcon(mBtn);
    }

    /* 12-hour clock */
    const ck = $('clock'), t = ck.textContent;
    if (t !== clockSig && /^\d\d:\d\d$/.test(t)) { const h = +t.slice(0, 2), m = t.slice(3); clockSig = `${(h % 12) || 12}:${m} ${h < 12 ? 'AM' : 'PM'}`; ck.textContent = clockSig; }
    tile.classList.toggle('bare', !P.weapon);

    /* drive panel */
    drive.style.display = c ? '' : 'none';
    if (c) {
      const v = speedOf(c), kmh = Math.abs(v) * 3.6 | 0, pct = Math.max(0, c.hp / c.def.hp * 100) | 0;
      const gr = c.def.air ? 'ALT ' + Math.max(0, c.y | 0) : v < -.4 ? 'R' : Math.abs(v) < .4 && !keys.KeyW && !keys.ArrowUp && Math.hypot(stick.x, stick.y) < .2 ? 'N' : 'D';
      const sig = kmh + '|' + pct + '|' + gr;
      if (sig !== speedSig) {
        speedSig = sig; speed.innerHTML = `${kmh}<small>KM/H</small>`; carHp.firstChild.textContent = pct + '%';
        carHp.style.setProperty('--c', `hsl(${pct * 1.3} 75% 55%)`); gear.textContent = gr; gear.classList.toggle('alt', !!c.def.air);
      }
    } else speedSig = '';
  };
}
