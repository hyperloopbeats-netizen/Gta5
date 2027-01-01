/* ---------- Lucia's three buttons sit in the bottom HUD, left of the pad's top row (JUMP), as small icons that light up in colour when on ---------- */
try {
  const bar = $('lucia-bar'), app = $('app');
  if (bar && app) {
    bar.classList.add('docked');
    let key = '';
    const place = FXM.guard('lucia dock', () => {
      const first = document.querySelector('#pad .gb-jump');
      const r = first && first.getBoundingClientRect();
      const ok = app.classList.contains('istouch') && r && r.width > 0 && bar.classList.contains('show');
      document.body.classList.toggle('lucia-docked', !!ok);
      if (!ok) { if (key) { bar.style.left = bar.style.right = bar.style.bottom = bar.style.height = bar.style.transform = ''; key = ''; } return; }
      /* small square icon buttons, centred on the JUMP row, always inside the screen */
      const avail = r.left - 6 - 8, s = Math.max(26, Math.min(38, Math.floor((avail - 2 * 5) / 3), Math.round(r.height * .72)));
      const right = Math.round(innerWidth - r.left + 6), bottom = Math.round(innerHeight - r.bottom + (r.height - s) / 2), k = `${right},${bottom},${s}`;
      if (k === key) return;
      key = k;
      Object.assign(bar.style, { left: 'auto', transform: 'none', right: right + 'px', bottom: bottom + 'px', height: s + 'px' });
      bar.style.setProperty('--lb-s', s + 'px');
      bar.classList.add('narrow');
    });
    addEventListener('resize', () => { key = ''; place(); });
    addEventListener('orientationchange', () => { key = ''; setTimeout(place, 250); });
    let t = 0;
    const _tickLD = tick;
    tick = dt => { _tickLD(dt); if ((t -= dt) <= 0) { t = .4; place(); } };
  }
} catch (e) { console.error('lucia-dock: this feature failed to start and is off', e); }
