/* =====================================================================
   HOME DAMAGE AND REPAIR
   Your house (engine10's Residence) now takes damage piece by piece:
   - Every glass wall is split into its framed panes, floor by floor.
     A pane cracks, then cracks badly, then shatters; bullets fly
     through a broken pane into the house.
   - The solid walls are split into 2 m panels that chip, crack and
     finally break open, with debris and dust (wall-damage.js).
   - Bullets, police fire and explosions all count, and the damage is
     saved with your game.
   - Near or inside your home, a repair card shows what is broken and
     what it costs: fix the damaged part nearest to you, or everything.
   Costs and damage stages: FXM.repairCost / panelStage (fx-math.js).
   ===================================================================== */
try {
  if (typeof HM !== 'undefined') {
    const GLASS_HP = 100, WALL_HP = 220;
    const inside = (m, pad = 1) => m.position.x > HM.x0 - pad && m.position.x < HM.g1 + pad && m.position.z > HM.z0 - pad && m.position.z < HM.z1 + pad;
    const panels = [];
    /* ---------- glass walls: one pane per frame bay and floor ---------- */
    const crackTex2 = Sprites.tex('crack', 11).clone(); crackTex2.wrapS = crackTex2.wrapT = T.RepeatWrapping; crackTex2.needsUpdate = true;
    const glassStates = [homeGlass, (() => { const m = homeGlass.clone(); m.map = crackTex2; m.opacity = .42; m.color.setHex(0xcfe8f4); return m; })(), (() => { const m = homeGlass.clone(); m.map = crackTex2; m.opacity = .62; m.color.setHex(0xe4eef2); return m; })()];
    const glassMeshes = [];
    scene.traverse(o => { if (o.isMesh && o.material === homeGlass && inside(o) && o.scale.y > 6) glassMeshes.push(o); });
    for (const g of glassMeshes) {
      const alongX = g.scale.x > g.scale.z, len = alongX ? g.scale.x : g.scale.z, n = Math.max(1, Math.round(len / 2.2));
      const x0 = g.position.x - g.scale.x / 2, z0 = g.position.z - g.scale.z / 2, y0 = g.position.y - g.scale.y / 2, y1 = g.position.y + g.scale.y / 2;
      for (let i = 0; i < n; i++) for (const [fy0, fy1] of [[y0, 3.86], [4, y1]]) {
        const m = new T.Mesh(BOX, homeGlass); m.castShadow = false;
        const a = i / n, b = (i + 1) / n;
        if (alongX) { m.scale.set(len / n - .1, fy1 - fy0, g.scale.z); m.position.set(x0 + len * (a + b) / 2, (fy0 + fy1) / 2, g.position.z); }
        else { m.scale.set(g.scale.x, fy1 - fy0, len / n - .1); m.position.set(g.position.x, (fy0 + fy1) / 2, z0 + len * (a + b) / 2); }
        g.parent.add(m);
        panels.push({ kind: 'glass', mesh: m, hp: GLASS_HP, max: GLASS_HP, alongX, x: m.position.x, y: m.position.y, z: m.position.z, hw: m.scale.x / 2, hh: m.scale.y / 2, hd: m.scale.z / 2, stage: 0 });
      }
      g.visible = false;
    }
    /* ---------- solid walls: 2 m panels on both floors ---------- */
    const wallMeshes = [];
    scene.traverse(o => { if (o.isMesh && (o.material === stucco || o.material === timber) && o.parent === scene && inside(o, .2) && o.scale.y > 2.5 && Math.min(o.scale.x, o.scale.z) < .5) wallMeshes.push(o); });
    const decalTex = canvasTex(128, 128, g => {
      g.fillStyle = 'rgba(0,0,0,0)'; g.fillRect(0, 0, 128, 128);
      const r = g.createRadialGradient(64, 64, 4, 64, 64, 60); r.addColorStop(0, 'rgba(12,10,9,.95)'); r.addColorStop(.4, 'rgba(40,36,32,.75)'); r.addColorStop(1, 'rgba(60,56,52,0)');
      g.fillStyle = r; g.beginPath(); for (let k = 0; k < 20; k++) { const a = k / 20 * 6.283, rr = 30 + Math.sin(k * 4.1) * 14 + (k % 3) * 7; k ? g.lineTo(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr) : g.moveTo(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr); } g.fill();
      g.strokeStyle = 'rgba(15,13,12,.8)'; g.lineWidth = 2;
      for (let k = 0; k < 10; k++) { let a = k / 10 * 6.283, x = 64 + Math.cos(a) * 20, y = 64 + Math.sin(a) * 20; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 5; s++) { a += (Math.random() - .5) * .8; x += Math.cos(a) * 8; y += Math.sin(a) * 8; g.lineTo(x, y); } g.stroke(); }
    });
    decalTex.wrapS = decalTex.wrapT = T.ClampToEdgeWrapping;
    const decals = pool(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: decalTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6 }), 140);
    for (const w of wallMeshes) {
      const alongX = w.scale.x > w.scale.z, len = alongX ? w.scale.x : w.scale.z, n = Math.max(1, Math.round(len / 2)), y0 = w.position.y - w.scale.y / 2, y1 = w.position.y + w.scale.y / 2;
      const floors = y1 - y0 > 5 ? [[y0, (y0 + y1) / 2], [(y0 + y1) / 2, y1]] : [[y0, y1]];
      for (let i = 0; i < n; i++) for (const [fy0, fy1] of floors) {
        const u = (alongX ? w.position.x - len / 2 : w.position.z - len / 2) + len * (i + .5) / n;
        panels.push({ kind: 'wall', hp: WALL_HP, max: WALL_HP, alongX, x: alongX ? u : w.position.x, y: (fy0 + fy1) / 2, z: alongX ? w.position.z : u, hw: alongX ? len / n / 2 : w.scale.x / 2, hh: (fy1 - fy0) / 2, hd: alongX ? w.scale.z / 2 : len / n / 2, stage: 0, decal: -1 });
      }
    }
    panels.forEach((p, i) => { p.id = i; });

    /* ---------- showing damage ---------- */
    const faceN = (p, from) => p.alongX ? new T.Vector3(0, 0, Math.sign(from.z - p.z) || -1) : new T.Vector3(Math.sign(from.x - p.x) || -1, 0, 0);
    function show(p, from, fresh) {
      const st = FXM.panelStage(p.hp, p.max), was = p.stage; p.stage = st;
      if (p.kind === 'glass') {
        p.mesh.visible = st < 3;
        if (st < 3) p.mesh.material = glassStates[Math.min(2, st)];
        if (fresh && st === 3 && was < 3) {
          const d = from ? new T.Vector3(p.x - from.x, 0, p.z - from.z).normalize() : new T.Vector3();
          shatter(p.x, p.y, p.z, 40, d.x * 4, d.z * 4); SFX.glass(.7 * loud(p.x, p.z, 70));
        }
      } else {
        if (st === 0) { if (p.decal >= 0) decals.set(p.decal, HIDE); return; }
        const n = from ? faceN(p, from) : (p.n || new T.Vector3(0, 0, -1)); p.n = n;
        const size = [0, .8, 1.6, 2.4][st];
        const jitter = st === 3 ? 0 : rand(-.3, .3);
        Q.setFromUnitVectors(FWD, n);
        if (p.alongX) V.set(p.x + jitter, p.y + jitter, p.z + n.z * (p.hd + .03)); else V.set(p.x + n.x * (p.hw + .03), p.y + jitter, p.z + jitter);
        const m = M4.compose(V, Q, S.set(size, Math.min(size, p.hh * 2), 1));
        if (p.decal < 0) p.decal = decals.put(m); else decals.set(p.decal, m);
        if (fresh && st > was && window.__wallDamage) { const W = window.__wallDamage; for (let k = 0; k < 6 + st * 6; k++) W.chunk(V.x, V.y, V.z, n.x * rand(2, 6) + rand(-1, 1), rand(1, 4), n.z * rand(2, 6) + rand(-1, 1), rand(.08, .22), 0x2a2a2e, 0); }
      }
    }
    let dirty = false;
    function hit(p, amount, from) {
      if (p.hp <= 0) return;
      p.hp = Math.max(0, p.hp - amount); show(p, from, true); dirty = true;
    }
    const hitG = FXM.guard('home damage', hit), homeBlastG = FXM.guard('home blast', (...a) => homeBlast(...a));
    const contains = (p, pt, pad = .35) => Math.abs(pt.x - p.x) < p.hw + pad && Math.abs(pt.y - p.y) < p.hh + .05 && Math.abs(pt.z - p.z) < p.hd + pad;
    const panelAt = pt => panels.find(p => contains(p, pt));

    /* ---------- bullets and blasts ---------- */
    let depth = 0;
    const nearHome = pt => pt.x > HM.x0 - 1 && pt.x < HM.g1 + 1 && pt.z > HM.z0 - 1 && pt.z < HM.z1 + 1;
    const _bulletHD = bullet;
    bullet = (o, d, range, dmg, from, visualFrom) => {
      const h = _bulletHD(o, d, range, dmg, from, visualFrom);
      if (!h || !h.point || h.kind !== 'wall' || !nearHome(h.point)) return h;
      const p = panelAt(h.point);
      if (!p) return h;
      if (p.kind === 'glass' && p.hp <= 0 && depth < 2 && range - h.t > 1) {
        /* a broken pane lets the round through */
        depth++;
        const r = bullet(h.point.clone().addScaledVector(d, .45), d, range - h.t - .45, dmg * .9, from);
        depth--;
        return r || h;
      }
      hitG(p, p.kind === 'glass' ? dmg : dmg * .6, o);
      return h;
    };
    function homeBlast(x, y, z, r, power) {
      if (Math.hypot(x - HM.cx, z - HM.cz) > r + 20) return;
      const at = { x, y, z };
      for (const p of panels) { const dd = Math.hypot(p.x - x, p.y - y, p.z - z); if (dd < r + 2) hit(p, (power || 60) * 2.2 * (1 - dd / (r + 2)), at); }
    }
    const _blastHD = blast;
    blast = (x, y, z, r, power) => { _blastHD(x, y, z, r, power); homeBlastG(x, y, z, r, power); };

    /* ---------- saved with the game ---------- */
    function saveState() { const o = {}; for (const p of panels) if (p.hp < p.max) o[p.id] = Math.round(p.hp); save.homeDmg = o; persist(); }
    if (save.homeDmg && typeof save.homeDmg === 'object') for (const [k, v] of Object.entries(save.homeDmg)) { const p = panels[+k]; if (p && Number.isFinite(v)) { p.hp = clamp(v, 0, p.max); show(p, null, false); } }

    /* ---------- the repair card ---------- */
    const card = document.createElement('div'); card.id = 'homeRepair';
    card.innerHTML = '<div class="hr-title">Home damage</div><div class="hr-sub"></div><div class="hr-row"><button class="hr-one"></button><button class="hr-all"></button></div>';
    card.style.cssText = 'position:fixed;left:50%;top:max(64px,calc(env(safe-area-inset-top) + 56px));transform:translateX(-50%);z-index:32;display:none;flex-direction:column;gap:5px;padding:8px 11px;border-radius:12px;background:rgba(12,18,30,.86);border:1px solid rgba(255,196,110,.55);box-shadow:0 8px 24px rgba(0,0,0,.45);color:#f1f4f8;font:700 11px/1.25 var(--fl,sans-serif);pointer-events:auto;text-align:center;min-width:210px';
    document.body.appendChild(card);
    for (const b of card.querySelectorAll('button')) b.style.cssText = 'appearance:none;border:1px solid rgba(255,255,255,.25);border-radius:9px;padding:6px 9px;background:rgba(255,196,110,.18);color:#fff;font:800 10.5px/1 var(--fl,sans-serif);letter-spacing:.04em;cursor:pointer;flex:1';
    card.querySelector('.hr-row').style.cssText = 'display:flex;gap:6px';
    const sub = card.querySelector('.hr-sub'), oneB = card.querySelector('.hr-one'), allB = card.querySelector('.hr-all');
    const damaged = () => panels.filter(p => p.hp < p.max);
    const nearest = () => { let best = null, bd = 1e9; for (const p of damaged()) { const d = Math.hypot(p.x - P.x, p.y - (P.y || 0) - 1, p.z - P.z); if (d < bd) { bd = d; best = p; } } return best; };
    function fix(list) {
      const cost = FXM.repairCost(list);
      if (!cost) return;
      if (save.money < cost) return banner('', `You need $${cost} for the repair`, '#ffb347', 1.8);
      cash(-cost);
      for (const p of list) { p.hp = p.max; show(p, null, false); }
      saveState(); SFX.till();
      banner('Repaired', list.length === 1 ? `${list[0].kind === 'glass' ? 'Window' : 'Wall'} fixed · $${cost}` : `${list.length} parts fixed · $${cost}`, '#8ff0a4', 2);
    }
    const press = (b, f) => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); f(); });
    press(oneB, () => { const p = nearest(); if (p) fix([p]); });
    press(allB, () => fix(damaged()));
    let uiT = 0, saveT = 0;
    function updateCard(dt) {
      if ((saveT -= dt) <= 0 && dirty) { saveT = 3; dirty = false; saveState(); }
      if ((uiT -= dt) > 0) return; uiT = .35;
      const L = HM.lot, here = state === 'play' && !P.car && P.x > L.x0 && P.x < L.x1 && P.z > L.z0 && P.z < L.z1;
      const list = here ? damaged() : [];
      if (!list.length || wanted > 0) { card.style.display = 'none'; return; }
      const glass = list.filter(p => p.kind === 'glass').length, walls = list.length - glass, one = nearest();
      sub.textContent = `${glass ? glass + ' window' + (glass > 1 ? 's' : '') : ''}${glass && walls ? ' · ' : ''}${walls ? walls + ' wall panel' + (walls > 1 ? 's' : '') : ''} damaged`;
      oneB.textContent = `Fix nearest ${one.kind === 'glass' ? 'window' : 'wall'} · $${FXM.repairCost([one])}`;
      allB.textContent = `Fix all · $${FXM.repairCost(list)}`;
      allB.style.display = list.length > 1 ? '' : 'none';
      card.style.display = 'flex';
    }
    const _tickHD = tick, cardStep = FXM.guard('home repair card', updateCard);
    tick = dt => { _tickHD(dt); cardStep(Math.min(.05, Math.max(.001, dt || .016))); };

    window.__homeDamage = { panels, blast: homeBlastG, hit, fix, get cost() { return FXM.repairCost(damaged()); } };
  }
} catch (e) { console.error('home-damage: this feature failed to start and is off', e); }
