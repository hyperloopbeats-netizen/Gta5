/* ---------- Lucia's three buttons sit in the bottom HUD, left of the pad's top row (JUMP), at the same height ---------- */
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
      const right = Math.round(innerWidth - r.left + 6), bottom = Math.round(innerHeight - r.bottom), h = Math.round(r.height), k = `${right},${bottom},${h}`;
      if (k === key) return;
      key = k;
      Object.assign(bar.style, { left: 'auto', transform: 'none', right: right + 'px', bottom: bottom + 'px', height: h + 'px' });
      bar.classList.toggle('narrow', r.left < 360);
    });
    addEventListener('resize', () => { key = ''; place(); });
    addEventListener('orientationchange', () => { key = ''; setTimeout(place, 250); });
    let t = 0;
    const _tickLD = tick;
    tick = dt => { _tickLD(dt); if ((t -= dt) <= 0) { t = .4; place(); } };
  }
} catch (e) { console.error('lucia-dock: this feature failed to start and is off', e); }
