/* ---------- Lucia's three buttons: in the empty slot left of JUMP, in the bottom HUD ----------
   On touch screens the ATTACK, STAY and DEFEND buttons move out of the floating bar and into the
   bottom HUD's own layout. The left part of the HUD becomes a column the same height as the button
   pad: on top, a row with the three buttons, level with the JUMP, ROLL, GUN, LOAD, FOCUS row and the
   same height as JUMP; under it, the thumbstick and the HP/STM/HUN/FOC panel. The row fills the width
   from the left edge of the screen to just left of JUMP, the three buttons share it evenly, and each
   has its icon and its name. Nothing sits on top of them and they cover nothing, because they have
   their own place in the layout. Off is an outline; on is filled with the button's colour
   (ATTACK red, STAY yellow, DEFEND teal). */
try {
  const bar = $('lucia-bar'), app = $('app');
  if (bar && app) {
    const left = document.createElement('div'); left.id = 'deckLeft';
    const row = document.createElement('div'); row.id = 'luciaRow';
    const low = document.createElement('div'); low.id = 'deckLow';
    left.append(row, low);
    const ORDER = ['rush', 'hold', 'follow'], NAME = { rush: 'ATTACK', hold: 'STAY', follow: 'DEFEND' };
    const place = FXM.guard('lucia dock', () => {
      const touch = app.classList.contains('istouch'), deck = $('deck'), stick = $('stick'), stats = $('bars');
      const ok = !!(touch && deck && stick);
      document.body.classList.toggle('lucia-in-deck', ok);
      const isBtn = e => e && e.classList && e.classList.contains('lb-btn');
      const btns = [...bar.children, ...row.children].filter(isBtn);
      if (!ok) {
        /* a keyboard and mouse: everything goes back where it was */
        for (const b of btns) { if (b.parentNode !== bar) bar.appendChild(b); const sp = b.querySelector('span'); if (sp && sp.dataset.was) sp.textContent = sp.dataset.was; }
        if (left.parentNode) {
          const d = left.parentNode;
          if (stick && stick.parentNode === low) d.insertBefore(stick, left);
          if (stats && stats.parentNode === low) d.insertBefore(stats, left);
          d.removeChild(left);
        }
        return;
      }
      /* the left column: Lucia's row on top, the thumbstick and the stats panel under it */
      if (left.parentNode !== deck) deck.insertBefore(left, deck.firstChild);
      if (stick.parentNode !== low) low.appendChild(stick);
      if (stats && stats.parentNode !== low) low.appendChild(stats);
      if (stick.parentNode === low && low.firstChild !== stick) low.insertBefore(stick, low.firstChild);
      btns.sort((a, b) => ORDER.indexOf(a.dataset.order) - ORDER.indexOf(b.dataset.order));
      for (const b of btns) {
        if (b.parentNode !== row || row.lastChild !== b) row.appendChild(b);
        const sp = b.querySelector('span'); const nm = NAME[b.dataset.order];
        if (sp && nm && sp.textContent !== nm) { if (!sp.dataset.was) sp.dataset.was = sp.textContent; sp.textContent = nm; }
      }
      row.classList.toggle('show', bar.classList.contains('show'));
    });
    addEventListener('resize', place);
    addEventListener('orientationchange', () => setTimeout(place, 250));
    place();
    let t = 0;
    const _tickLD = tick;
    tick = dt => { _tickLD(dt); if ((t -= dt) <= 0) { t = .25; place(); } };
    window.__luciaDock = { place, get inDeck() { return document.body.classList.contains('lucia-in-deck'); } };
  }
} catch (e) { console.error('lucia-dock: this feature failed to start and is off', e); }
