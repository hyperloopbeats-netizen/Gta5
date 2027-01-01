/* ---------- Lucia's three buttons live inside the bottom HUD, right above the thumbstick ----------
   On touch screens the STAY, FOLLOW and ATTACK buttons are moved out of the
   floating bar and into the bottom HUD itself: a small row in the same column
   as the thumbstick, directly above it. They are part of the HUD's own layout
   rather than floating over it, so the browser gives them their own space:
   they can't cover the thumbstick, the stats or the button pad, and nothing
   else covers them. The row takes no extra room, because the thumbstick
   column is shorter than the button pad beside it.
   Off is an outline with no colour; on is filled with the button's colour
   (STAY yellow, FOLLOW teal, ATTACK red). */
try {
  const bar = $('lucia-bar'), app = $('app');
  if (bar && app) {
    const col = document.createElement('div'); col.id = 'luciaStick';
    const row = document.createElement('div'); row.id = 'luciaRow';
    col.appendChild(row);
    const place = FXM.guard('lucia dock', () => {
      const touch = app.classList.contains('istouch'), deck = $('deck'), stick = $('stick');
      const ok = !!(touch && deck && stick);
      document.body.classList.toggle('lucia-in-deck', ok);
      const isBtn = e => e && e.classList && e.classList.contains('lb-btn');
      const btns = [...bar.children, ...row.children].filter(isBtn);
      if (!ok) {
        /* a keyboard and mouse: the buttons go back into their own bar */
        for (const b of btns) if (b.parentNode !== bar) bar.appendChild(b);
        if (col.parentNode) { if (stick && stick.parentNode === col) col.parentNode.insertBefore(stick, col); col.parentNode.removeChild(col); }
        return;
      }
      /* the thumbstick column: the row of buttons, then the stick */
      if (stick.parentNode !== col) { if (stick.parentNode) stick.parentNode.insertBefore(col, stick); col.appendChild(stick); }
      if (col.parentNode !== deck) deck.prepend(col);
      for (const b of btns) if (b.parentNode !== row) row.appendChild(b);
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
