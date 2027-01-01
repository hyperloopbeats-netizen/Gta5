/* =====================================================================
   PRO AIM
   Holding AIM now zooms in on what you point at, like a real shooter:
   - the camera zooms closer the farther the target is, per gun type
     (pistols a little, rifles more, shotguns least), and eases back out
     when you let go
   - the nearest threat in front of you is picked up and the aim eases
     onto it (stronger on touch screens, lighter with a mouse); police and
     anyone shooting at you come first
   - a lock box follows the target with its name, distance and health,
     and turns red with a soft tone when the lock is on
   Scoped rifles keep their own scope zoom from weapons-upgrade.js.
   ===================================================================== */
try {
  const TOUCH_ = typeof TOUCH !== 'undefined' && TOUCH;
  const box_ = document.createElement('div'); box_.id = 'proAim';
  box_.innerHTML = '<i class="c tl"></i><i class="c tr"></i><i class="c bl"></i><i class="c br"></i><b></b><span><em></em></span>';
  document.body.appendChild(box_);
  const label = box_.querySelector('b'), bar = box_.querySelector('em');
  const css = document.createElement('style');
  css.textContent = `#proAim{position:fixed;left:0;top:0;width:60px;height:80px;pointer-events:none;z-index:23;display:none;transform:translate(-50%,-50%);transition:width .12s,height .12s}
#proAim .c{position:absolute;width:12px;height:12px;border:2px solid rgba(255,255,255,.85);filter:drop-shadow(0 0 3px rgba(0,0,0,.6))}
#proAim .tl{left:0;top:0;border-right:0;border-bottom:0}#proAim .tr{right:0;top:0;border-left:0;border-bottom:0}#proAim .bl{left:0;bottom:0;border-right:0;border-top:0}#proAim .br{right:0;bottom:0;border-left:0;border-top:0}
#proAim.lock .c{border-color:#ff4b5c}
#proAim b{position:absolute;left:50%;top:-18px;transform:translateX(-50%);white-space:nowrap;font:800 10px/1 var(--fl,sans-serif);letter-spacing:.06em;color:#fff;text-shadow:0 1px 2px #000}
#proAim span{position:absolute;left:10%;right:10%;bottom:-9px;height:3px;background:rgba(0,0,0,.5);border-radius:2px;overflow:hidden}
#proAim em{display:block;height:100%;width:100%;background:#8ff0a4}#proAim.lock em{background:#ff4b5c}`;
  document.head.appendChild(css);

  let target = null, lockT = 0, locked = false, reT = 0, zoomFov = 0;
  const V1 = new T.Vector3();
  const classOf = i => (FXM.weaponClass ? FXM.weaponClass(i) : 'pistol');
  const threat = p => p.cop && wanted ? 3 : p.attack || p.target || p.rage > 0 ? 2.5 : p.armed ? 1.5 : 1;
  function pick_() {
    const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
    let best = null, bs = -1e9;
    for (const p of peds) {
      if (p.dead || p === (typeof mate !== 'undefined' ? mate : null)) continue;
      const dx = p.x - P.x, dz = p.z - P.z, d = Math.hypot(dx, dz);
      if (d < 1.5 || d > 70) continue;
      const cos = (dx * fx + dz * fz) / d; if (cos < .9) continue;
      if (Math.abs((p.y || 0) - (P.y || 0)) > 3.2) continue;
      if (typeof rayWorld === 'function' && rayWorld({ x: P.x, y: (P.y || 0) + 1.5, z: P.z }, { x: dx / d, y: 0, z: dz / d }, d) < d - .6) continue;
      const s = cos * 40 - d * .4 + threat(p) * 8 + (p === target ? 6 : 0);
      if (s > bs) { bs = s; best = p; }
    }
    return best;
  }
  function step(dt) {
    const aiming = state === 'play' && !P.car && P.weapon > 0 && (typeof aimAmt !== 'undefined' ? aimAmt > .35 : P.aim > 0);
    const scoped = aiming && WEAPONS[P.weapon] && WEAPONS[P.weapon].scope;
    if (!aiming || scoped) {
      target = null; locked = false; lockT = 0; box_.style.display = 'none';
      zoomFov = lerp(zoomFov, 0, Math.min(1, dt * 8));
      return;
    }
    if ((reT -= dt) <= 0 || !target || target.dead) { reT = .3; const t = pick_(); if (t !== target) { target = t; lockT = 0; locked = false; } }
    const cls = classOf(P.weapon), per = { shotgun: 10, smg: 16, pistol: 18, rifle: 24, mg: 20, minigun: 14, heavy: 12 }[cls] || 18;
    let want = per * .5;
    if (target) {
      const dx = target.x - P.x, dz = target.z - P.z, d = Math.hypot(dx, dz);
      want = per * clamp(.5 + d / 40, .5, 1.25);
      /* ease the aim onto the chest; a new target takes a moment to settle */
      lockT += dt;
      const k = (TOUCH_ ? 7 : 3.2) * clamp(lockT / .2, .2, 1);
      const yawTo = Math.atan2(dx, dz), pitchTo = -Math.atan2(((target.y || 0) + 1.3) - ((P.y || 0) + 1.8), d) + .02;
      camYaw += angDiff(yawTo, camYaw) * Math.min(1, dt * k);
      if (TOUCH_) camPitch = lerp(camPitch, clamp(pitchTo, -.35, 1.1), Math.min(1, dt * k * .6));
      if (!locked && lockT > .25 && Math.abs(angDiff(yawTo, camYaw)) < .04) { locked = true; Audio_.tone(1320, .05, .05, 'sine'); Audio_.tone(1760, .06, .04, 'sine'); }
      V1.set(target.x, (target.y || 0) + 1.1, target.z).project(camera);
      if (V1.z < 1) {
        const sx = (V1.x * .5 + .5) * innerWidth, sy = (-V1.y * .5 + .5) * innerHeight, h = clamp(900 / Math.max(d, 2), 34, 150);
        Object.assign(box_.style, { display: 'block', left: sx + 'px', top: sy + 'px', width: h * .62 + 'px', height: h + 'px' });
        box_.classList.toggle('lock', locked);
        label.textContent = `${target.cop ? 'OFFICER' : target.guard ? 'GUARD' : 'CIVILIAN'} · ${Math.round(d)} M`;
        bar.style.width = clamp((target.hp || 0) / (target.cop ? 80 : 40), 0, 1) * 100 + '%';
      } else box_.style.display = 'none';
    } else box_.style.display = 'none';
    zoomFov = lerp(zoomFov, want, Math.min(1, dt * 6));
  }
  const stepG = FXM.guard('pro aim', step);
  const _tickPA = tick;
  tick = dt => { _tickPA(dt); stepG(Math.min(dt, .05)); };
  /* the zoom sits on top of the game's own aim zoom: the game keeps easing its own
     field of view, and this takes the extra zoom off that each frame */
  let baseFov = null;
  const _camPA = updateCamera;
  updateCamera = dt => {
    if (baseFov !== null) camera.fov = baseFov;
    _camPA(dt);
    baseFov = camera.fov;
    if (zoomFov > .2 && state === 'play' && !P.car) { camera.fov = Math.max(12, baseFov - zoomFov); camera.updateProjectionMatrix(); }
    else if (baseFov !== camera.fov) camera.updateProjectionMatrix();
  };
  window.__proAim = { get target() { return target; }, get locked() { return locked; }, get zoom() { return zoomFov; } };
} catch (e) { console.error('pro-aim: this feature failed to start and is off', e); }
