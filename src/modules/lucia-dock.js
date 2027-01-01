/* ---------- Lucia's three buttons sit just above the movement thumbstick, as small icons that light up in colour when on ---------- */
try {
  const bar = $('lucia-bar'), app = $('app');
  if (bar && app) {
    bar.classList.add('docked');
    let key = '';
    const place = FXM.guard('lucia dock', () => {
      /* sit just above the movement thumbstick, centred on it; fall back to the left of JUMP */
      const stick = $('stick'), jump = document.querySelector('#pad .gb-jump');
      const rs = stick && stick.getBoundingClientRect(), rj = jump && jump.getBoundingClientRect();
      const onStick = rs && rs.width > 0, r = onStick ? rs : rj;
      const ok = app.classList.contains('istouch') && r && r.width > 0 && bar.classList.contains('show');
      document.body.classList.toggle('lucia-docked', !!ok);
      if (!ok) { if (key) { bar.style.left = bar.style.right = bar.style.bottom = bar.style.height = bar.style.transform = ''; key = ''; } return; }
      let k, st;
      if (onStick) {
        const s = Math.max(6, Math.min(8, Math.floor((r.width - 2 * 2) / 3))), w = s * 3 + 2 * 2;
        const left = Math.round(Math.max(4, Math.min(innerWidth - w - 4, r.left + r.width / 2 - w / 2)));
        /* sit above the stick, then rise above anything else in that spot so nothing overlaps */
        let top = r.top - 12 - s;
        const others = ['bars', 'hudInfo', 'drive', 'promptCard', 'deckStats', 'stats'].map(id => $(id)).filter(e => e && !e.hidden && e.offsetParent !== null);
        for (let pass = 0; pass < 3; pass++) for (const e of others) {
          const q = e.getBoundingClientRect(); if (!(q.width > 0 && q.height > 0)) continue;
          if (q.right > left - 3 && q.left < left + w + 3 && q.bottom > top - 3 && q.top < top + s + 3) top = q.top - 6 - s;
        }
        const bottom = Math.round(innerHeight - top - s);
        k = `s${left},${bottom},${s}`; st = { s, css: { left: left + 'px', right: 'auto', transform: 'none', bottom: bottom + 'px', height: s + 'px' } };
      } else {
        const avail = r.left - 6 - 8, s = Math.max(7, Math.min(9, Math.floor((avail - 2 * 2) / 3), Math.round(r.height * .17)));
        const right = Math.round(innerWidth - r.left + 6), bottom = Math.round(innerHeight - r.bottom + (r.height - s) / 2);
        k = `j${right},${bottom},${s}`; st = { s, css: { left: 'auto', transform: 'none', right: right + 'px', bottom: bottom + 'px', height: s + 'px' } };
      }
      if (k === key) return;
      key = k;
      Object.assign(bar.style, st.css);
      bar.style.setProperty('--lb-s', st.s + 'px');
      bar.classList.add('narrow');
    });
    addEventListener('resize', () => { key = ''; place(); });
    addEventListener('orientationchange', () => { key = ''; setTimeout(place, 250); });
    let t = 0;
    const _tickLD = tick;
    tick = dt => { _tickLD(dt); if ((t -= dt) <= 0) { t = .4; place(); } };
  }
} catch (e) { console.error('lucia-dock: this feature failed to start and is off', e); }
