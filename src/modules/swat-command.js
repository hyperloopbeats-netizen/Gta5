/* =====================================================================
   HEAVY POLICE: ENFORCER TRUCKS, SWAT TRANSPORTERS, THE COMMAND POST,
   NEGOTIATION BREAKS AND A WAY OUT
   - Enforcer: an armoured, boxy police truck with a push bar. From wave 3
     one of the wave's cars is an Enforcer, with its officers.
   - SWAT transporter: a big armoured van, one with every fifth wave
     (wave 5 has one, wave 10 two, up to three). When it stops
     near you, a six-officer SWAT team runs out of the back and moves as
     one unit: the leader bounds forward, the team follows in a wedge,
     they stop together and fire together.
   - Command post: once two transporters are out, a mobile command truck
     sets up near the chase with a mast, dish, tent and floodlights. It
     calls a coordinated push every 22 seconds: cars, helicopters and
     every SWAT team attack at once. Wreck the truck to stop the pushes.
   - Negotiation breaks: from three stars the police sometimes call a
     break. For 25 seconds nobody on their side shoots, and you can give
     up or take the way out: a green exit marked on your map. Reach it
     within 45 seconds without firing and you get away. Fire during the
     break and it ends with an extra star.
   ===================================================================== */
try {
  const LA = () => window.__lawArsenal || null;
  if (typeof TYPES !== 'undefined') {
    TYPES.enforcer = { name: 'Police Enforcer', w: 2.55, l: 5.1, h: 1.02, cab: [2.35, .86, 2.6, -.55], max: 37, acc: 17, grip: 8, hp: 340 };
    TYPES.transporter = { name: 'SWAT transporter', w: 2.75, l: 7.8, h: 1.3, cab: [2.55, 1.15, 2.0, 2.5], max: 30, acc: 11, grip: 6, hp: 560 };
  }
  const navy = mat(0x131a2b, { roughness: .45, metalness: .35 }), black = mat(0x0d0f14, { roughness: .6 }), steel = mat(0x5d6672, { metalness: .7, roughness: .35 });
  const white = mat(0xf2f4f6), redL = lit(0xff2a3a), blueL = lit(0x2a6bff), amber = lit(0xffb347);
  const decal = text => new T.MeshBasicMaterial({ map: canvasTex(256, 64, g => { g.clearRect(0, 0, 256, 64); g.fillStyle = '#f2f4f6'; g.font = "900 44px Impact, 'Arial Black', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 34); }), transparent: true });
  const POLICE_D = decal('POLICE'), SWAT_D = decal('SWAT');
  function lightbar(c, y, len, z = 0) {
    const g = c.mesh, bars = [];
    box(len, .14, .34, black, 0, y, z, g);
    for (const [x, m] of [[-len / 4, redL], [len / 4, blueL]]) bars.push(box(len / 2 - .06, .16, .3, m, x, y + .05, z, g));
    c.bars = bars; c.lights = bars; return bars;
  }
  function side(c, m, y, len, zOff = 0) { for (const s of [-1, 1]) { const p = new T.Mesh(new T.PlaneGeometry(len, len / 4), m); p.position.set(s * (c.def.w / 2 + .02), y, zOff); p.rotation.y = s * Math.PI / 2; c.mesh.add(p); } }
  function dressEnforcer(c) {
    const d = c.def, top = .42 + d.h, L = d.l / 2;
    box(d.w + .1, .16, .3, steel, 0, .62, L + .2, c.mesh); for (const s of [-.75, .75]) box(.12, .55, .12, steel, s, .78, L + .26, c.mesh);
    box(d.w - .2, .08, 1.2, black, 0, top + d.cab[1] + .06, -.5, c.mesh);
    for (const s of [-1, 1]) box(.06, .5, d.l * .7, black, s * (d.w / 2 + .02), top - .2, -.2, c.mesh);
    lightbar(c, top + d.cab[1] + .14, 1.6, -.1); side(c, POLICE_D, top - .1, 2.4, -.3);
  }
  function dressTransporter(c) {
    const d = c.def, top = .42 + d.h, L = d.l / 2;
    box(d.w, 2.2, d.l - 2.4, navy, 0, top + 1.1, -1.1, c.mesh);
    box(d.w + .04, .12, d.l - 2.4, white, 0, top + .6, -1.1, c.mesh);
    for (const s of [-1, 1]) for (let z = -L + 1.2; z < L - 3; z += 1.4) box(.06, .28, .5, black, s * (d.w / 2 + .03), top + 1.6, z, c.mesh);
    c.doors = [-1, 1].map(s => { const piv = new T.Group(); piv.position.set(s * d.w / 2, top + 1.1, -L + .05); c.mesh.add(piv); box(d.w / 2 - .04, 2.1, .08, navy, -s * (d.w / 4), 0, 0, piv); return { piv, s }; });
    box(d.w + .1, .18, .32, steel, 0, .6, L + .18, c.mesh);
    lightbar(c, top + 2.32, 2.0, 1.2); side(c, SWAT_D, top + 1.2, 3.6, -1.2);
    for (const s of [-.9, .9]) box(.14, .14, .14, amber, s, top + 2.25, -L + .5, c.mesh);
  }
  function makeHeavy(kind, sp) {
    let c = null;
    try { c = makeCar(kind, sp.x, sp.z, sp.yaw, kind === 'transporter' ? 0x131a2b : 0x17181d); } catch (e) { return null; }
    if (!c) return null;
    c.type = 'police'; c.variant = kind; c.driver = 'ai'; c.laUpgraded = true;
    const tr = LA() && LA().track;
    c.tdWave = tr ? tr.tdWave : 1; c.tdDeployed = 2; c.tdCounted = true;
    c.ai = { stuck: 0, slot: 0, back: 0, stuckCount: 0, pinT: 0, searchAng: rand(6.3) };
    if (kind === 'enforcer') dressEnforcer(c); else { dressTransporter(c); c.swatOut = false; }
    return c;
  }

  /* a normal running step for officers moved by these modules: legs and the free arm swing,
     a slight lean forward at speed, nothing bouncy */
  const runAnim = (p, sp, dt, aiming) => {
    const m = p.mesh; if (!m || !m.legs) return;
    const a = clamp(sp / 5, 0, 1); p.rph = (p.rph || 0) + dt * (3 + sp * 1.9);
    m.legs[0].rotation.x = Math.sin(p.rph) * .85 * a; m.legs[1].rotation.x = -m.legs[0].rotation.x;
    if (m.arms) { m.arms[0].rotation.x = -Math.sin(p.rph) * .6 * a; if (!aiming) m.arms[1].rotation.x = Math.sin(p.rph) * .6 * a; }
    m.rotation.x = a * .1;
  };
  window.__runAnim = runAnim;
  /* ---------- SWAT teams ---------- */
  const teams = [];
  function swatMesh(p) {
    if (p.mesh) scene.remove(p.mesh);
    const m = person(0x15171c, 0x1c2030, 0x15171c);
    box(.46, .2, .44, black, 0, 2.08, 0, m); box(.7, .5, .42, mat(0x2a2f3a), 0, 1.35, 0, m);
    const rifle = box(.1, .14, .8, black, 0, -.62, .28); if (m.arms) m.arms[1].add(rifle);
    return m;
  }
  function deploy(c) {
    if (c.swatOut) return;
    c.swatOut = true; c.vx = c.vz = 0;
    const L = c.def.l / 2, bx = c.x - Math.sin(c.yaw) * (L + 1.2), bz = c.z - Math.cos(c.yaw) * (L + 1.2);
    const team = { c, members: [], phase: 'move', t: 0, yaw: c.yaw + Math.PI, volley: 0 };
    for (let k = 0; k < 6; k++) {
      /* SWAT officers come on top of the normal officer limit */
      const p = { x: bx + rand(-.6, .6), z: bz + rand(-.6, .6), cop: true, hp: 180, flee: 0, dead: 0, yaw: team.yaw, cool: rand(.4, 1), life: 999, swat: team, gear: 'mg' };
      p.mesh = swatMesh(p); p.mesh.position.set(p.x, 0, p.z); collide(p, .4); peds.push(p);
      team.members.push(p);
    }
    teams.push(team);
    if (c.doors) c.doorT = 1.4;
    if (window.__comicPolice) { window.__comicPolice.pop('WHAM', c.x, 3.2, c.z, 1); }
    say('SWAT', pick(['SWAT team, go go go!', 'Stack up! Move!', 'Team one deploying!']));
    Audio_.noise(.3, .3 * clamp(1 - Math.hypot(c.x - P.x, c.z - P.z) / 80, 0, 1), 600);
  }
  const WEDGE = [[0, 0], [-1.6, -1.4], [1.6, -1.4], [-3.2, -2.8], [3.2, -2.8], [0, -3.2]];
  function stepTeams(dt) {
    for (let i = teams.length - 1; i >= 0; i--) {
      const tm = teams[i];
      tm.members = tm.members.filter(p => !p.dead && peds.includes(p));
      if (!tm.members.length || !wanted) { teams.splice(i, 1); continue; }
      const lead = tm.members[0], d = Math.hypot(P.x - lead.x, P.z - lead.z);
      tm.t += dt;
      const push = !!window.__lawPush, hold = !!window.__policeHold;
      if (tm.phase === 'move' && (tm.t > (push ? 7 : 4.5) || d < 11)) { tm.phase = 'fire'; tm.t = 0; tm.volley = hold ? 0 : 3; }
      else if (tm.phase === 'fire' && tm.t > (push ? 1.2 : 2.6)) { tm.phase = 'move'; tm.t = 0; }
      const toYaw = Math.atan2(P.x - lead.x, P.z - lead.z);
      tm.yaw += angDiff(toYaw, tm.yaw) * Math.min(1, dt * 3);
      const moving = tm.phase === 'move' && d > 10 && !hold;
      tm.members.forEach((p, k) => {
        const [ox, oz] = WEDGE[k % WEDGE.length], cs = Math.cos(tm.yaw), sn = Math.sin(tm.yaw);
        let tx = k === 0 ? lead.x + (moving ? Math.sin(tm.yaw) * 5 : 0) : lead.x + ox * cs + oz * sn;
        let tz = k === 0 ? lead.z + (moving ? Math.cos(tm.yaw) * 5 : 0) : lead.z - ox * sn + oz * cs;
        const dx = tx - p.x, dz = tz - p.z, dd = Math.hypot(dx, dz), sp = k === 0 ? (moving ? (push ? 6 : 4.6) : 0) : 5.6;
        let moved = 0;
        if (dd > .25 && sp > 0) { const s = Math.min(dd, sp * dt); p.x += dx / dd * s; p.z += dz / dd * s; collide(p, .4); moved = s / Math.max(dt, .001); }
        runAnim(p, moved, dt, tm.phase === 'fire');
        p.flee = 0; p.yaw = toYaw;
        if (p.mesh) { p.mesh.position.x = p.x; p.mesh.position.z = p.z; p.mesh.rotation.y = toYaw; if (p.mesh.arms) p.mesh.arms[1].rotation.x = tm.phase === 'fire' ? -1.55 : -.6; }
      });
      /* one volley: every member fires a short burst at the same moment */
      if (tm.volley > 0 && state === 'play' && !hold) {
        tm.vT = (tm.vT || 0) - dt;
        if (tm.vT <= 0) {
          tm.vT = .09; tm.volley -= 1 / 3;
          for (const p of tm.members) {
            const o = new T.Vector3(p.x, 1.45, p.z), to = new T.Vector3(P.x + rand(-1.7, 1.7), (P.y || 0) + 1.1, P.z + rand(-1.7, 1.7));
            if (typeof rayWorld === 'function') { const dir = to.clone().sub(o), L = dir.length(); dir.normalize(); if (rayWorld(o, dir, L) < L - .8) continue; }
            /* no shooting through a teammate or another officer */
            const lx = P.x - p.x, lz = P.z - p.z, ll = Math.hypot(lx, lz) || 1;
            if (peds.some(q => q !== p && q.cop && !q.dead && (() => { const qx = q.x - p.x, qz = q.z - p.z, t = (qx * lx + qz * lz) / ll; return t > .5 && t < ll - .5 && Math.abs(qx * lz - qz * lx) / ll < .7; })())) continue;
            try { bullet(o, to.sub(o).normalize(), 90, 6, p); } catch (e) { /* skip this shot */ }
          }
          if (SFX.gun) SFX.gun(8, clamp(1 - d / 90, .1, 1));
        }
      }
    }
  }

  /* ---------- spawning the heavy units ---------- */
  let spawnT = 4;
  const heavy = kind => cars.filter(c => c.variant === kind && !c.dead);
  function stepSpawns(dt) {
    if (!wanted || state !== 'play') { if (!wanted) { wv.w = -1; const la = LA(); if (la && la.track) la.track.heavyPending = 0; } return; }
    for (const c of cars) {
      if (!c.variant || c.dead) continue;
      if (c.doorT > 0) { c.doorT -= dt; for (const dr of c.doors || []) dr.piv.rotation.y = dr.s * Math.min(1, (1.4 - c.doorT) * 3) * 1.5; }
      if (c.variant === 'transporter' && !c.swatOut) {
        const d = Math.hypot(c.x - P.x, c.z - P.z), sp = Math.hypot(c.vx || 0, c.vz || 0);
        if (d < 30 && (sp < 3 || (c.ai && c.ai.stuck > .8)) || d < 12) { c.driver = null; c.ai = null; deploy(c); }
      }
    }
    const la = LA(); if (!la || !la.findCopSpawn || !la.track) return;
    const tr = la.track, w = tr.tdWave || 0;
    /* each wave's SWAT units (one every fifth wave) leave a few seconds after its cars */
    if (w !== wv.w) { wv.w = w; wv.units = FXM.wavePlan(Math.max(1, w)).units; wv.t = 8; wv.enf = w >= 3 ? 1 : 0; tr.heavyPending = wv.units; }
    if (wv.units > 0 && !(tr.tdWaveDelay > 0) && (wv.t -= dt) <= 0) {
      const sp = la.findCopSpawn(90, 150, cars.filter(c => c.type === 'police').map(c => ({ x: c.x, z: c.z })));
      if (sp && makeHeavy('transporter', sp)) { wv.units--; tr.heavyPending = wv.units; wv.t = 7; banner('', 'SWAT unit dispatched with this wave', '#ff6b7a', 1.8); say('Dispatch', 'SWAT unit en route.'); }
      else wv.t = 2;
    }
    /* from wave 3 one of the wave's cars is an armoured Enforcer, with its officers */
    if (wv.enf > 0) {
      const c = cars.find(c => c.type === 'police' && !c.variant && !c.dead && c.driver === 'ai' && c.tdWave === w && Math.hypot(c.x - P.x, c.z - P.z) > 45);
      if (c) {
        const sp = { x: c.x, z: c.z, yaw: c.yaw }, ai = c.ai, dep = c.tdDeployed || 0;
        removeCar(c);
        const e = makeHeavy('enforcer', sp);
        if (e) { e.ai = ai || e.ai; e.tdDeployed = dep; e.tdCounted = false; wv.enf--; }
      }
    }
  }
  const wv = { w: -1, units: 0, t: 0, enf: 0 };
  void spawnT;

  /* ---------- the command post ---------- */
  const cmd = { on: false, truck: null, parts: [], pushT: 22, pushOn: 0, dish: null };
  function setupCommand() {
    const tr = cars.find(c => c.variant === 'transporter' && !c.dead) || { x: P.x + 70, z: P.z };
    let x = tr.x, z = tr.z;
    const away = Math.hypot(x - P.x, z - P.z); if (away < 50) { const a = Math.atan2(x - P.x, z - P.z); x = P.x + Math.sin(a) * 60; z = P.z + Math.cos(a) * 60; }
    let truck = null; try { truck = makeCar('boxtruck', x, z, rand(6.3), 0x131a2b); } catch (e) { truck = null; }
    if (!truck) return;
    truck.keep = true; truck.driver = null; truck.command = true; truck.hp = (truck.hp || 230) + 260;
    const g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
    box(.18, 9, .18, steel, 2.2, 4.5, 0, g); const dish = new T.Mesh(new T.SphereGeometry(.8, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2.4), white); dish.position.set(2.2, 9.1, 0); dish.rotation.x = Math.PI / 2; g.add(dish);
    const tent = new T.Mesh(new T.ConeGeometry(3.2, 2.6, 4), mat(0x2a4fa0)); tent.position.set(-4.5, 1.3, 3); tent.rotation.y = Math.PI / 4; g.add(tent);
    box(2.2, .8, .8, black, -5, .4, -2.5, g);
    for (const [fx, fz] of [[4.5, 4], [-6.5, -1]]) { box(.12, 4, .12, steel, fx, 2, fz, g); box(1.2, .5, .4, amber, fx, 4.2, fz, g); }
    for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2; box(2.4, .9, .3, mat(k % 2 ? 0xf2f4f6 : 0xd0121f), Math.cos(a) * 8, .45, Math.sin(a) * 8, g).rotation.y = -a; }
    const sgn = sign('COMMAND POST', '#6aa8ff', x, 4.2, z + 3.4, 0, 7);
    Object.assign(cmd, { on: true, truck, parts: [g, sgn].filter(Boolean), pushT: 14, dish, x, z });
    banner('Command post', 'Police are coordinating their units', '#ff6b7a', 2.4);
    say('Dispatch', 'Command post is up. All units, stand by for coordinated push.');
  }
  function teardown(destroyed) {
    for (const p of cmd.parts) if (p && p.parent) p.parent.remove(p);
    if (cmd.truck && !cmd.truck.dead && !destroyed && cars.includes(cmd.truck)) removeCar(cmd.truck);
    Object.assign(cmd, { on: false, truck: null, parts: [], pushOn: 0 }); window.__lawPush = false;
    if (destroyed) { banner('Command post down', 'The pushes stop', '#8ff0a4', 2.4); if (window.__comicPolice) window.__comicPolice.pop('KA-BOOM', P.x, 3, P.z, 1); }
  }
  function stepCommand(dt) {
    if (!wanted) { if (cmd.on) teardown(false); return; }
    const deployed = teams.length + cars.filter(c => c.variant === 'transporter' && !c.dead).length;
    if (!cmd.on && heavy('transporter').length >= 2 && deployed >= 2 && !cmd.gone) setupCommand();
    if (!cmd.on) return;
    if (!cmd.truck || cmd.truck.dead) { cmd.gone = true; teardown(true); return; }
    if (cmd.dish) cmd.dish.rotation.z += dt * .8;
    if (cmd.pushOn > 0) { cmd.pushOn -= dt; if (cmd.pushOn <= 0) window.__lawPush = false; for (const p of peds) if (p.cop && !p.dead && p.cool > .35) p.cool = .35; }
    else if ((cmd.pushT -= dt) <= 0 && !window.__policeHold) {
      cmd.pushT = 22; cmd.pushOn = 6; window.__lawPush = true;
      say('Command', pick(['All units, move in now!', 'Coordinated push, go!', 'Air and ground, engage together!']));
      if (window.__comicPolice) window.__comicPolice.speak('All units, move in!');
      for (const tm of teams) { tm.phase = 'move'; tm.t = 0; }
      for (const c of cars) if (c.type === 'police' && c.ai && !c.dead) { c.ai.stuck = 0; c.ai.pinT = 0; }
    }
  }

  /* ---------- negotiation breaks and the way out ---------- */
  const card = document.createElement('div'); card.id = 'negBreak'; card.hidden = true;
  card.innerHTML = '<b>Negotiation break</b><p id="nbText"></p><div><button type="button" data-a="give">Give up</button><button type="button" data-a="exit">Take the way out</button></div>';
  card.style.cssText = 'position:fixed;left:50%;top:calc(max(8px,env(safe-area-inset-top)) + 150px);transform:translateX(-50%);z-index:34;max-width:min(360px,88vw);padding:10px 12px;border-radius:14px;background:rgba(12,22,18,.93);border:2px solid #3fe0c5;box-shadow:0 8px 26px rgba(0,0,0,.5);color:#f4f6fb;font:600 12px/1.35 var(--fl,sans-serif);text-align:center;pointer-events:auto';
  document.body.appendChild(card);
  for (const b of card.querySelectorAll('button')) b.style.cssText = 'appearance:none;margin:6px 4px 0;padding:7px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.3);background:' + (b.dataset.a === 'exit' ? '#1f9f86' : 'rgba(255,255,255,.08)') + ';color:#fff;font:800 11px/1 var(--fl,sans-serif);letter-spacing:.05em;text-transform:uppercase';
  const nb = { on: false, t: 0, next: 60, exit: null, exitT: 0, beam: null, shot: false };
  const beamM = new T.MeshBasicMaterial({ color: 0x3fe0c5, transparent: true, opacity: .35, depthWrite: false, blending: T.AdditiveBlending });
  function startBreak() {
    nb.on = true; nb.t = 25; window.__policeHold = true; nb.shot = false;
    document.getElementById('nbText').textContent = 'The police hold fire for 25 seconds. Give up, or take the way out they leave open.';
    card.hidden = false;
    say('Detective Hale', "Everybody hold your fire. Rook, let's talk. This is your chance.");
    if (window.__comicPolice) window.__comicPolice.speak("Everybody hold your fire. Let's talk.");
  }
  function endBreak(reason) {
    nb.on = false; window.__policeHold = false; card.hidden = true; nb.next = rand(95, 130);
    if (reason === 'shot') { banner('Ceasefire broken', 'They come in harder now', '#ff5a5a', 2.2); setWanted(Math.min(5, wanted + 1)); }
  }
  function markExit() {
    const la = LA(); let sp = null;
    const cops = cars.filter(c => c.type === 'police' && !c.dead);
    const cx = cops.reduce((s, c) => s + c.x, 0) / Math.max(1, cops.length), cz = cops.reduce((s, c) => s + c.z, 0) / Math.max(1, cops.length);
    if (la && la.findCopSpawn) { for (let k = 0; k < 6 && !sp; k++) { const s = la.findCopSpawn(110, 190, []); if (s && (!cops.length || Math.hypot(s.x - cx, s.z - cz) > Math.hypot(P.x - cx, P.z - cz))) sp = s; } }
    if (!sp) { const a = cops.length ? Math.atan2(P.x - cx, P.z - cz) : rand(6.3); sp = { x: clamp(P.x + Math.sin(a) * 140, -XW + 20, XW - 20), z: clamp(P.z + Math.cos(a) * 140, -EDGE + 20, EDGE - 20) }; }
    nb.exit = { x: sp.x, z: sp.z }; nb.exitT = 45;
    const beam = new T.Mesh(new T.CylinderGeometry(2.6, 2.6, 60, 16, 1, true), beamM); beam.position.set(sp.x, 30, sp.z); scene.add(beam); nb.beam = beam;
    if (typeof waypoint !== 'undefined') Object.assign(waypoint, { on: true, x: sp.x, z: sp.z });
    banner('Way out', 'Reach the green light in 45 seconds. Do not shoot.', '#3fe0c5', 3);
  }
  function clearExit() { if (nb.beam) { scene.remove(nb.beam); nb.beam = null; } nb.exit = null; if (typeof waypoint !== 'undefined') waypoint.on = false; }
  card.addEventListener('pointerdown', e => {
    const a = e.target && e.target.dataset && e.target.dataset.a; if (!a) return;
    e.preventDefault(); e.stopPropagation();
    if (a === 'give') { endBreak('give'); if (window.__arrest) window.__arrest.surrender(); }
    else { card.hidden = true; markExit(); }
  });
  function stepBreak(dt) {
    if (!wanted || state !== 'play') { if (nb.on) endBreak('end'); if (nb.exit && !wanted) clearExit(); nb.next = Math.max(nb.next, 45); return; }
    if (nb.on) { nb.t -= dt; if (nb.shot) endBreak('shot'); else if (nb.t <= 0) endBreak('end'); }
    else if (wanted >= 3 && !nb.exit && (nb.next -= dt) <= 0) startBreak();
    if (nb.exit) {
      nb.exitT -= dt; if (nb.beam) nb.beam.material.opacity = .25 + Math.sin(performance.now() / 200) * .1;
      if (nb.shot) { clearExit(); }
      else if (Math.hypot(P.x - nb.exit.x, P.z - nb.exit.z) < 6) { clearExit(); setWanted(0); clearCops(); banner('You got away', 'The police let you go through', '#8ff0a4', 3); }
      else if (nb.exitT <= 0) { clearExit(); banner('', 'The way out closed', '#ffb347', 2); }
    }
  }
  /* during a break police bullets do nothing; your shots end the break */
  const _bulletSW = bullet;
  bullet = (o, d, range, dmg, from, visual) => {
    if (window.__policeHold && from !== 'me' && from !== 'mate') return { kind: 'none', point: o.clone().addScaledVector(d, range), t: range };
    if (from === 'me' && (nb.on || nb.exit)) nb.shot = true;
    return _bulletSW(o, d, range, dmg, from, visual);
  };

  /* HUD line in the police panel */
  const line = document.createElement('b'); line.className = 'la-cmd'; line.style.cssText = 'display:none;font:800 9px/1.2 var(--fl,sans-serif);letter-spacing:.08em;color:#ffb347';
  let lineT = 0;
  function stepHud(dt) {
    if ((lineT -= dt) > 0) return; lineT = .3;
    const panel = document.getElementById('la-dispatch'); if (panel && line.parentNode !== panel) panel.appendChild(line);
    const txt = nb.on ? `HOLD FIRE · TALKS ${Math.ceil(nb.t)}S` : nb.exit ? `WAY OUT OPEN · ${Math.ceil(nb.exitT)}S` : cmd.on ? (cmd.pushOn > 0 ? 'COMMAND PUSH IN PROGRESS' : `COMMAND POST · PUSH IN ${Math.ceil(cmd.pushT)}S`) : teams.length ? `SWAT TEAMS ON SCENE · ${teams.length}` : '';
    line.textContent = txt; line.style.display = txt ? 'block' : 'none';
  }

  const stepAll = FXM.guard('swat command', dt => { stepSpawns(dt); stepTeams(dt); stepCommand(dt); stepBreak(dt); stepHud(dt); });
  const _tickSW = tick;
  tick = dt => { _tickSW(dt); if (state === 'play' || state === 'down') stepAll(Math.min(dt, .05)); };
  const _clearCopsSW = clearCops;
  clearCops = () => { _clearCopsSW(); teams.length = 0; if (cmd.on) teardown(false); cmd.gone = false; };
  window.__swatCommand = { teams, cmd, nb, deploy, makeHeavy, startBreak, markExit };
} catch (e) { console.error('swat-command: this feature failed to start and is off', e); }
