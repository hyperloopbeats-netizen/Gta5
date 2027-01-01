/* ---------- Top HUD tidy-up on touch screens ----------
   - The four quick gun buttons (MG, MINI, RPG, NADE) are gone; those guns are
     still picked with the GUN button and the weapon wheel.
   - The police wave panel sits under the four top-right buttons (speed,
     graphics, sound, pause), right-aligned with them, and below the story
     line when that line reaches under the buttons, so it never covers it.
   ===================================================================== */
try {
  const quick = $('la-quick');
  if (quick) quick.remove();
  const app = $('app');
  let key = '', t = 0;
  const place = FXM.guard('hud tidy', () => {
    const panel = $('la-dispatch'), ctl = $('ctlTop');
    if (!panel || !ctl || !app || !app.classList.contains('istouch')) return;
    const c = ctl.getBoundingClientRect();
    if (!(c.width > 0)) return;
    let top = c.bottom + 6;
    const obj = $('obj'), o = obj && obj.offsetParent !== null ? obj.getBoundingClientRect() : null;
    /* the story line: go below it only where it runs under the buttons */
    if (o && o.height > 0 && o.right > c.left && o.top < top + 40 && o.bottom > c.top) top = Math.max(top, o.bottom + 6);
    const right = Math.max(8, Math.round(innerWidth - c.right)), k = `${Math.round(top)},${right}`;
    if (k === key) return;
    key = k;
    Object.assign(panel.style, { top: Math.round(top) + 'px', right: right + 'px', left: 'auto', transform: 'none' });
  });
  addEventListener('resize', () => { key = ''; place(); });
  addEventListener('orientationchange', () => { key = ''; setTimeout(place, 250); });
  const _tickHT = tick;
  tick = dt => { _tickHT(dt); if ((t -= dt) <= 0) { t = .4; place(); } };
} catch (e) { console.error('hud-tidy: this feature failed to start and is off', e); }
