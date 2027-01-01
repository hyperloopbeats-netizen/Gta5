/* ---------- Top HUD tidy-up on touch screens ----------
   - The four quick gun buttons (MG, MINI, RPG, NADE) are gone; those guns are
     still picked with the GUN button and the weapon wheel.
   - Solid dark bands sit behind the whole top HUD and the whole bottom
     HUD (thumbstick, Lucia's buttons and the button pad).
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
  /* solid dark bands behind the top and bottom HUD on touch screens, sized to cover every part of it
     (the top bar and story line; the thumbstick, Lucia's buttons and the button pad) */
  const view = $('view');
  const mk = id => { const d = document.createElement('div'); d.id = id; d.className = 'hudBand'; if (view && view.parentNode === app) app.insertBefore(d, view.nextSibling); else if (app) app.prepend(d); return d; };
  const bandT = mk('hudBandTop'), bandB = mk('hudBandBot');
  let bandKey = '';
  const bottomOf = els => els.reduce((m, e) => { if (!e || e.hidden || e.offsetParent === null) return m; const r = e.getBoundingClientRect(); return r.height > 0 ? Math.max(m, r.bottom) : m; }, 0);
  const topOf = els => els.reduce((m, e) => { if (!e || e.hidden || e.offsetParent === null) return m; const r = e.getBoundingClientRect(); return r.height > 0 ? Math.min(m, r.top) : m; }, innerHeight);
  const bands = FXM.guard('hud bands', () => {
    const on = app && app.classList.contains('istouch') && (state === 'play' || state === 'down');
    document.body.classList.toggle('hud-bands', !!on);
    if (!on) { bandT.style.height = bandB.style.height = '0px'; bandKey = ''; return; }
    const top = bottomOf([$('hudTop'), $('ctlTop'), $('obj')]);
    const lb = $('lucia-bar');
    const bot = topOf([$('deck'), $('pad'), $('stick'), lb && lb.classList.contains('show') ? lb : null]);
    const h1 = top > 0 ? Math.round(top + 6) : 0, h2 = bot < innerHeight ? Math.round(innerHeight - bot + 8) : 0, k = h1 + ',' + h2;
    if (k === bandKey) return;
    bandKey = k; bandT.style.height = h1 + 'px'; bandB.style.height = h2 + 'px';
  });
  addEventListener('resize', () => { key = ''; place(); });
  addEventListener('orientationchange', () => { key = ''; setTimeout(place, 250); });
  const _tickHT = tick;
  tick = dt => { _tickHT(dt); if ((t -= dt) <= 0) { t = .4; place(); bands(); } };
} catch (e) { console.error('hud-tidy: this feature failed to start and is off', e); }
