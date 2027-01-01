/* ---------- one slot for every button that comes and goes: bottom left, level with JUMP ----------
   On touch screens the middle of the screen stays clear. Every button that appears for a moment goes
   into one place in the bottom HUD's own layout: a row in the left column, level with and as tall as
   the JUMP, ROLL, GUN, LOAD, FOCUS row, from the left edge of the screen to just left of JUMP, above the
   thumbstick and the HP/STM/HUN/FOC panel. That covers:
     - Lucia's ATTACK, STAY and DEFEND,
     - the seat, sofa and bed buttons (CALL LUCIA, GET UP, ANGLE, FREE LOOK, zoom, TV channel, WATCH TV),
     - the home repair buttons, the video player's buttons, DECORATE, GET OFF, the one-tap action
       button for whatever is in reach, and the furniture editing buttons.
   Their old panels move off the screen, and each button here works exactly like the one it stands for.
   When there are more buttons than fit, the last place in the row is an arrow that shows the next few.
   Off is an outline; on is filled (ATTACK red, STAY yellow, DEFEND teal, the rest teal). */
try {
  const bar = $('lucia-bar'), app = $('app');
  if (bar && app) {
    const left = document.createElement('div'); left.id = 'deckLeft';
    const row = document.createElement('div'); row.id = 'luciaRow';
    const low = document.createElement('div'); low.id = 'deckLow';
    left.append(row, low);
    const ORDER = ['rush', 'hold', 'follow'], NAME = { rush: 'ATTACK', hold: 'STAY', follow: 'DEFEND' };
    /* the panels whose buttons come here, and how each of their buttons is pressed */
    const SOURCES = [
      /* what you can do right here comes first: the tap action (shops, food, cars, activities), then the rest */
      ['#promptCard', null, 'pointerdown', el => el.classList.contains('on'), el => { const t = el.querySelector('.pcTxt'); return t && t.textContent; }],
      ['#ctx', null, 'click'], ['#home15', 'button', 'click'], ['#homeRepair', 'button', 'pointerdown'], ['#mediaTV', 'button[data-a]', 'click'],
      ['#negotiator', 'button[data-a]', 'pointerdown'], ['#negBreak', 'button[data-a]', 'pointerdown'],
      ['#deco', null, 'click'], ['#getoff', null, 'click'], ['#edit14', 'button', 'click'], ['#xmasBtn', null, 'click'],
      ['#climbBtn', null, 'click'], ['#travelBubble', null, 'click'],
    ];
    /* cards that also carry words: their buttons come to the slot, and their words show as a subtitle */
    const CAPTIONS = [['#negotiator', 'p', 'Detective Hale'], ['#negBreak', 'p', 'Negotiation break']], saidCap = new Map();
    function captions() {
      for (const [sel, sub, who] of CAPTIONS) {
        const c = document.querySelector(sel), el = c && c.querySelector(sub);
        const txt = c && !c.hidden && el ? el.textContent.trim() : '';
        if (txt && saidCap.get(sel) !== txt && typeof say === 'function') say(who, txt);
        saidCap.set(sel, txt);
      }
    }
    const SVG = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
    const ICONS = [
      [/LUCIA|CALL/, '<circle cx="12" cy="7" r="3"/><path d="M6 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/>'],
      [/GET UP|STAND/, '<path d="M12 19V5M6 11l6-6 6 6"/>'],
      [/ANGLE|CAM/, '<rect x="3" y="7" width="14" height="11" rx="2"/><path d="M17 11l4-2v8l-4-2"/>'],
      [/FREE|LOOK/, '<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/>'],
      [/^\+$/, '<path d="M12 5v14M5 12h14"/>'],
      [/^[−-]$/, '<path d="M5 12h14"/>'],
      [/PAUSE/, '<path d="M8 5v14M16 5v14"/>'], [/PLAY/, '<path d="M7 4l12 8-12 8z"/>'], [/NEXT/, '<path d="M5 5l10 7-10 7zM18 5v14"/>'],
      [/CLOSE|STOP/, '<path d="M6 6l12 12M18 6L6 18"/>'],
      [/^WATCH$/, '<rect x="7" y="6" width="10" height="12" rx="3"/><path d="M9 6V3h6v3M9 18v3h6v-3"/>'],
      [/\bCH\b|CHANNEL|TV/, '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M9 21h6M8 2l4 4 4-4"/>'],
      [/GIVE UP/, '<path d="M6 21V4M6 4h11l-2 4 2 4H6"/>'], [/FIGHT/, '<path d="M8 13V6a1.5 1.5 0 0 1 3 0v5M11 11V5a1.5 1.5 0 0 1 3 0v6M14 11V6a1.5 1.5 0 0 1 3 0v7c0 4-2.5 7-6 7s-5-2-6-5l-1.5-3a1.5 1.5 0 0 1 2.6-1.4L8 13"/>'], [/WAY OUT|EXIT/, '<path d="M14 4h5v16h-5M3 12h11M9 7l5 5-5 5"/>'],
      [/FIX|REPAIR/, '<path d="M14 4a4 4 0 0 0-5 5L3 15l3 3 6-6a4 4 0 0 0 5-5l-3 2-2-2z"/>'],
      [/DECORATE|PICK|⟲|⟳|CLOSER|FURTHER|DONE|PUT|DROP/, '<path d="M4 20l4-1 11-11-3-3L5 16z"/>'],
      [/^GO TO/, '<path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>'], [/HOLIDAY|LIGHTS/, '<path d="M12 2v3M5 7l2 2M19 7l-2 2M8 14a4 4 0 1 1 8 0c0 2-1 3-2 4h-4c-1-1-2-2-2-4zM10 21h4"/>'], [/GET OFF/, '<path d="M15 12H3M9 6l-6 6 6 6M21 4v16"/>'],
      [/SLEEP|BED|SIT|SOFA|USE|EAT|DINNER/, '<path d="M3 18v-6h18v6M3 14h18M6 12V8h5v4"/>'],
    ];
    const iconFor = t => { for (const [re, p] of ICONS) if (re.test(t)) return SVG(p); return SVG('<circle cx="12" cy="12" r="3.5"/>'); };
    /* short labels, so each name fits its button */
    const SHORT = [[/GO TO GILL & SON HARDWARE/, 'GO TO GILL & SON'], [/WATCH TV ON THE COUCH/, 'WATCH TV'], [/SIT DOWN FOR DINNER/, 'DINNER'], [/REST AT HOME UNTIL MORNING/, 'SLEEP'], [/MOVE ITEMS:?\s*(ON|OFF)/, 'MOVE ITEMS $1']];
    /* a button's name: what it does, then its price, e.g. "COFFEE AND CAKE $8" */
    const shortLabel = t0 => {
      let t = t0.replace(/^(CAR|E)\s*:\s*/, '');
      const price = (t.match(/\$\d[\d,]*/) || [''])[0], parts = t.split(/\s*·\s*/);
      t = SHORT.reduce((a, [re, r]) => a.replace(re, r), parts[0]).replace(/FIX NEAREST (WINDOW|WALL)/, 'FIX ONE').replace(/\s*\[[^\]]*\]\s*/g, ' ').replace(/\b(THE|A|AN)\s+/g, '').trim();
      if (price && !t.includes(price)) t = t.replace(/\s*\$\d[\d,]*$/, '') + ' ' + price;
      return t.slice(0, 32);
    };
    const shown = el => {
      if (!el || !el.isConnected || el.hidden) return false;
      for (let q = el; q && q !== document.body; q = q.parentElement) if (q.hidden || (q.style && q.style.display === 'none')) return false;
      if (typeof el.getClientRects === 'function') { try { const r = el.getClientRects(); if (r && r.length === 0 && document.body.getClientRects().length) return false; } catch (e) {} }
      return true;
    };
    const proxies = new Map();   /* the original button -> its button in the row */
    function proxyFor(orig, how, labelOf) {
      let p = proxies.get(orig);
      if (!p) {
        p = document.createElement('button'); p.type = 'button'; p.className = 'lb-btn ctx-btn';
        p.addEventListener('pointerdown', e => {
          e.preventDefault(); e.stopPropagation();
          if (how === 'pointerdown') orig.dispatchEvent(new Event('pointerdown', { bubbles: true, cancelable: true }));
          else orig.click();
          if (navigator.vibrate) navigator.vibrate(8);
          setTimeout(place, 60);
        });
        p.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); });
        proxies.set(orig, p);
      }
      const label = shortLabel(((labelOf && labelOf(orig)) || orig.getAttribute('aria-label') || orig.textContent || '').replace(/\s+/g, ' ').trim().toUpperCase());
      const sig = label + '|' + orig.classList.contains('on') + '|' + !!orig.disabled;
      if (p.dataset.sig !== sig) { p.dataset.sig = sig; p.innerHTML = `${iconFor(label)}<span>${label}</span>`; p.classList.toggle('on', orig.classList.contains('on')); p.disabled = !!orig.disabled; }
      return p;
    }
    let page = 0, lastSig = '', place = () => {}, lastItems = [], lastVis = [];
    const pager = document.createElement('button'); pager.type = 'button'; pager.className = 'lb-btn ctx-pager';
    pager.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); page++; lastSig = ''; place(); });
    pager.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); });
    place = FXM.guard('bottom left slot', () => {
      const touch = app.classList.contains('istouch'), deck = $('deck'), stick = $('stick'), stats = $('bars');
      const ok = !!(touch && deck && stick);
      document.body.classList.toggle('lucia-in-deck', ok);
      document.body.classList.toggle('ctx-slot', ok);
      document.body.classList.toggle('on-foot', !(typeof P !== 'undefined' && P.car));
      const isLucia = e => e && e.classList && e.classList.contains('lb-btn') && !e.classList.contains('ctx-btn') && !e.classList.contains('ctx-pager');
      const lucia = [...new Set([...bar.children, ...row.children])].filter(isLucia);
      if (!ok) {
        /* a keyboard and mouse: everything goes back where it was */
        for (const b of lucia) { b.style.display = ''; if (b.parentNode !== bar) bar.appendChild(b); const sp = b.querySelector('span'); if (sp && sp.dataset.was) sp.textContent = sp.dataset.was; }
        for (const p of proxies.values()) if (p.parentNode) p.parentNode.removeChild(p);
        if (pager.parentNode) pager.parentNode.removeChild(pager);
        if (left.parentNode) {
          const d = left.parentNode;
          if (stick && stick.parentNode === low) d.insertBefore(stick, left);
          if (stats && stats.parentNode === low) d.insertBefore(stats, left);
          d.removeChild(left);
        }
        return;
      }
      /* the left column: the slot on top, the thumbstick and the stats panel under it */
      if (left.parentNode !== deck) deck.insertBefore(left, deck.firstChild);
      if (stick.parentNode !== low) low.appendChild(stick);
      if (stats && stats.parentNode !== low) low.appendChild(stats);
      if (stick.parentNode === low && low.firstChild !== stick) low.insertBefore(stick, low.firstChild);
      captions();
      /* everything that wants to be on screen right now: the moment's buttons first, then Lucia's */
      const items = [];
      for (const [sel, sub, how, need, labelOf] of SOURCES) {
        const host = document.querySelector(sel); if (!host || !host.isConnected) continue;
        const btns = sub ? [...host.querySelectorAll(sub)] : [host];
        for (const b of btns) if ((need ? need(b) && !b.hidden : shown(b))) items.push(proxyFor(b, how, labelOf));
      }
      lucia.sort((a, b) => ORDER.indexOf(a.dataset.order) - ORDER.indexOf(b.dataset.order));
      for (const b of lucia) {
        const sp = b.querySelector('span'), nm = NAME[b.dataset.order];
        if (sp && nm && sp.textContent !== nm) { if (!sp.dataset.was) sp.dataset.was = sp.textContent; sp.textContent = nm; }
      }
      if (bar.classList.contains('show')) items.push(...lucia);
      /* how many fit, and which page of them is showing */
      const w = row.clientWidth || 180, cap = Math.max(2, Math.floor((w + 4) / 44));
      const paged = items.length > cap, per = paged ? cap - 1 : cap, pages = Math.max(1, Math.ceil(items.length / per));
      if (page >= pages) page = 0;
      const vis = items.slice(page * per, page * per + per);
      for (const p of proxies.values()) if (!items.includes(p) && p.parentNode) p.parentNode.removeChild(p);
      for (const b of lucia) if (!items.includes(b)) { b.style.display = 'none'; if (b.parentNode !== row) row.appendChild(b); }
      for (const b of items) b.style.display = vis.includes(b) ? '' : 'none';
      if (paged) pager.innerHTML = `${SVG('<path d="M9 5l7 7-7 7"/>')}<span>${page + 1}/${pages}</span>`;
      const sig = items.length + ':' + page + ':' + vis.map(b => b.dataset.sig || b.dataset.order).join(',');
      if (sig !== lastSig) {
        lastSig = sig;
        for (const b of vis) row.appendChild(b);
        for (const b of items) if (!vis.includes(b) && b.parentNode !== row) row.appendChild(b);
        if (paged) row.appendChild(pager); else if (pager.parentNode) pager.parentNode.removeChild(pager);
      }
      row.classList.toggle('show', items.length > 0);
      /* the speed readout sits under the map in the top left, not in the lower middle */
      const drv = $('drive'), mc = $('mapCol');
      if (drv && mc) { const r = mc.getBoundingClientRect(); if (r.bottom > 0) { drv.style.setProperty('top', Math.round(r.bottom + 8) + 'px', 'important'); drv.style.setProperty('left', Math.round(r.left) + 'px', 'important'); } }
      window.__ctxSlotCount = items.length; lastItems = items; lastVis = vis;
    });
    addEventListener('resize', place);
    addEventListener('orientationchange', () => setTimeout(place, 250));
    place();
    let t = 0;
    const _tickLD = tick;
    tick = dt => { _tickLD(dt); if ((t -= dt) <= 0) { t = .2; place(); } };
    window.__luciaDock = {
      place, get inDeck() { return document.body.classList.contains('lucia-in-deck'); },
      get items() { return lastVis.map(b => b.dataset.sig ? b.dataset.sig.split('|')[0] : NAME[b.dataset.order] || ''); },
      get all() { return lastItems.map(b => b.dataset.sig ? b.dataset.sig.split('|')[0] : NAME[b.dataset.order] || ''); },
      get pages() { return row.contains && pager.parentNode === row ? pager.textContent : ''; },
      nextPage() { page++; lastSig = ''; place(); },
      press(label) { const b = lastVis.find(x => (x.dataset.sig ? x.dataset.sig.split('|')[0] : NAME[x.dataset.order]) === label); if (b) b.dispatchEvent(new Event('pointerdown', { bubbles: true, cancelable: true })); return !!b; },
    };
  }
} catch (e) { console.error('lucia-dock: this feature failed to start and is off', e); }
