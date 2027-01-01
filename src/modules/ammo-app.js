/* ================= Ammo: an app on your phone (and at the computer on your desk at home) =================
   The phone's home screen gets an "Ammo" app. Inside, every gun has its own card: a picture of the gun,
   how many rounds you carry and how many the magazine holds, the price of a box of rounds and a Buy button.
   A gun you don't own yet shows where to get it. Each card also has a Load button that takes the gun out and
   loads a fresh magazine. At home, standing at your desk gives a "Buy ammo online" button that opens the
   same shop. Rounds arrive straight away. */
try {
  const css = document.createElement('style');
  css.textContent = `.ammoApp{display:flex;flex-direction:column;gap:10px;padding:4px 2px 12px}
.ammoApp h3{margin:2px 4px 4px;font:800 18px/1.1 var(--fl,sans-serif);letter-spacing:.04em;color:#fff}
.ammoApp h3 small{display:block;margin-top:3px;font:600 11px/1.2 var(--fl,sans-serif);color:#9fb0c8;letter-spacing:0}
.ammoCard{display:grid;grid-template-columns:78px 1fr;gap:10px;align-items:center;padding:10px;border-radius:14px;background:linear-gradient(135deg,#1d2438,#141a2a);border:1px solid rgba(255,255,255,.08);box-shadow:0 6px 16px rgba(0,0,0,.35)}
.ammoCard.off{opacity:.55}
.ammoCard .pic{width:78px;height:54px;border-radius:10px;background:radial-gradient(circle at 30% 30%,#2c3656,#0d111c);display:flex;align-items:center;justify-content:center;overflow:hidden}
.ammoCard .pic canvas{width:74px;height:50px;object-fit:contain}
.ammoCard b{display:block;font:800 14px/1.15 var(--fl,sans-serif);color:#fff}
.ammoCard .info{font:600 11px/1.3 var(--fl,sans-serif);color:#9fb0c8;margin:2px 0 7px}
.ammoCard .info em{font-style:normal;color:#ffd58a}
.ammoCard .row{display:flex;gap:6px}
.ammoCard button{flex:1;min-height:32px;border:0;border-radius:9px;font:800 12px/1 var(--fl,sans-serif);letter-spacing:.03em;color:#0b0f18;background:#3fe0c5;cursor:pointer}
.ammoCard button.load{flex:0 0 64px;background:#2a3350;color:#e8eef8}
.ammoCard button:disabled{background:#39415a;color:#8c96ab}
.ammoApp .wallet{margin:0 4px;font:700 12px/1 var(--fl,sans-serif);color:#3fe0c5}`;
  document.head.appendChild(css);
  const pack = i => Math.max(12, (MAG[i] || 10) * 3);
  const price = i => { const w = WEAPONS[i] || {}; return Math.max(20, Math.round(pack(i) * (1.2 + (w.dmg || 20) / 14) / 5) * 5); };
  const pic = i => {
    const cv = document.createElement('canvas'); cv.width = 148; cv.height = 100;
    try { const s = Sprites.get('weapon', 1, i); if (s) { const g = cv.getContext('2d'); const k = Math.min(cv.width / s.width, cv.height / s.height) * .9; g.drawImage(s, (cv.width - s.width * k) / 2, (cv.height - s.height * k) / 2, s.width * k, s.height * k); } } catch (e) {}
    return cv;
  };
  function render(into) {
    into.innerHTML = '';
    const wrap = document.createElement('div'); wrap.className = 'ammoApp';
    wrap.innerHTML = `<h3>Saltline Ammo<small>Delivered the moment you pay</small></h3><div class="wallet">Balance $${save.money.toLocaleString()}</div>`;
    const idx = WEAPONS.map((w, i) => i).filter(i => i > 0 && MAG[i] > 0);
    idx.sort((a, b) => (save.owned[b] ? 1 : 0) - (save.owned[a] ? 1 : 0));
    for (const i of idx) {
      const w = WEAPONS[i], own = !!save.owned[i], n = pack(i), cost = price(i);
      const card = document.createElement('div'); card.className = 'ammoCard' + (own ? '' : ' off');
      const p = document.createElement('div'); p.className = 'pic'; p.appendChild(pic(i));
      const body = document.createElement('div');
      body.innerHTML = `<b>${w.name}</b><div class="info">${own ? `You carry <em>${save.ammo[i] || 0}</em> rounds · magazine ${MAG[i]}` : 'Get this gun at the gun shop or from Weapons first'}</div>`;
      const row = document.createElement('div'); row.className = 'row';
      const buy = document.createElement('button'); buy.textContent = `Buy ${n} · $${cost}`; buy.disabled = !own || save.money < cost;
      buy.onclick = e => { e.stopPropagation(); if (!own || save.money < cost) return; cash(-cost); save.ammo[i] = (save.ammo[i] || 0) + n; persist(); try { Audio_.tone(880, .08, .18); } catch (er) {} banner('Ammo delivered', `${n} rounds for the ${w.name}`, '#3fe0c5', 1.6); render(into); };
      const load = document.createElement('button'); load.className = 'load'; load.textContent = 'Load'; load.disabled = !own || !(save.ammo[i] > 0);
      load.onclick = e => { e.stopPropagation(); if (!own) return; P.weapon = i; try { if (typeof reloading !== 'undefined') reloading = 0; reload(); } catch (er) {} banner('', `${w.name} loaded`, '#3fe0c5', 1.2); render(into); };
      row.append(buy, load); body.appendChild(row); card.append(p, body); wrap.appendChild(card);
    }
    into.appendChild(wrap);
  }
  /* the app on the phone's home screen */
  const _buildPhoneA = buildPhone;
  buildPhone = () => {
    _buildPhoneA();
    const b = document.createElement('button'); b.innerHTML = `<i style="background:#c2412d">${I7.gun}</i>Ammo`;
    b.onclick = () => sheet(() => render(SHEET)); APPS.appendChild(b);
  };
  /* the same shop from the desk at home */
  const overlay = document.createElement('div'); overlay.id = 'ammoDesk'; overlay.hidden = true;
  overlay.style.cssText = 'position:fixed;inset:0;z-index:58;display:none;align-items:center;justify-content:center;background:rgba(4,6,12,.72)';
  overlay.innerHTML = '<div style="width:min(380px,92vw);max-height:80vh;overflow:auto;border-radius:18px;background:#0f1422;padding:12px;border:1px solid rgba(255,255,255,.1)"><div class="list"></div><button type="button" class="close" style="width:100%;min-height:38px;margin-top:6px;border:0;border-radius:10px;background:#2a3350;color:#fff;font:800 13px/1 var(--fl,sans-serif)">Close</button></div>';
  document.body.appendChild(overlay);
  const openDesk = () => { overlay.hidden = false; overlay.style.display = 'flex'; render(overlay.querySelector('.list')); if (state === 'play') state = 'paused'; };
  overlay.querySelector('.close').onclick = () => { overlay.hidden = true; overlay.style.display = 'none'; if (state === 'paused') state = 'play'; };
  overlay.addEventListener('pointerdown', e => e.stopPropagation());
  const _ucA = updateContext;
  updateContext = () => {
    _ucA();
    if (ctxNow || state !== 'play' || P.car || P.ride) return;
    if (typeof placedG !== 'undefined' && placedG.some(q => q.p.id === 'desk' && Math.abs((q.p.y || 0) - (P.y || 0)) < 1.5 && Math.hypot(P.x - q.p.x, P.z - q.p.z) < 2.2)) {
      const c = { label: 'Buy ammo online', run: openDesk };
      ctxNow = c; ctxBtn.hidden = false; if (ctxBtn.textContent !== c.label) ctxBtn.textContent = c.label;
    }
  };
  window.__ammoApp = { render, price, pack, openDesk };
} catch (e) { console.error('ammo-app: this feature failed to start and is off', e); }
