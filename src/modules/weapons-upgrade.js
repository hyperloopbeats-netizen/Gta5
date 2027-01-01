/* ================================================================================
   SCOPES, OPTICS, AIMING & FIRING UPGRADE:
   - Upgraded precision optics for scoped rifles (adjustable zoom via Q / mouse
     wheel, breath-steadying hold with Shift, live rangefinder reading peds,
     cyclists, cars AND birds, crisp mil-dot glass vignette).
   - Custom ADS optic reticles for ALL non-scoped weapons (precision dot for
     pistols/magnum, diamond for SMG/machine pistol, contracting pellet circle
     for shotguns, crisp reflex ring for carbine/battle rifle).
   - Crisp dynamic hitmarker X (white hit / crimson-gold kill), reload progress
     bar under crosshair, high-power sniper vapor trails, exact camera-center
     ray alignment, tighter ADS recoil, and faster bloom recovery.
   ================================================================================ */
{
  const ZOOM_LEVELS = {
    sniper: [
      { label: '4×', fov: 28 },
      { label: '8×', fov: 15 },
      { label: '12×', fov: 9.5 },
    ],
    dmr: [
      { label: '2×', fov: 38 },
      { label: '4×', fov: 24 },
      { label: '6×', fov: 16 },
    ],
    anti: [
      { label: '6×', fov: 20 },
      { label: '12×', fov: 10 },
      { label: '16×', fov: 6.5 },
    ],
  };

  let scopeZoomIdx = 1;
  let breathHolding = false;
  let hitmarkerT = 0;
  let hitmarkerKill = false;
  let scopeSwayT = 0;

  /* Weapon class helper */
  function opticClass(idx) {
    const w = typeof WEAPONS !== 'undefined' ? WEAPONS[idx] : null;
    if (!w || !idx) return 'none';
    if (w.scope) {
      if (w.name && w.name.includes('.50')) return 'anti';
      if (w.name && w.name.includes('DMR')) return 'dmr';
      return 'sniper';
    }
    if (w.pellets > 1) return 'shotgun';
    if (w.name && (w.name.includes('Carbine') || w.name.includes('Battle'))) return 'reflex';
    if (w.auto) return 'smg';
    return 'pistol';
  }

  /* Custom hitmarker X + reload bar + ADS reticle overlays */
  const hudRoot = document.querySelector('.hud') || document.body;

  const hitX = document.createElement('div');
  hitX.id = 'hitX';
  hitX.setAttribute('aria-hidden', 'true');
  hitX.innerHTML = '<i></i><i></i><i></i><i></i>';
  hudRoot.appendChild(hitX);

  const adsBar = document.createElement('div');
  adsBar.id = 'reloadBar';
  adsBar.hidden = true;
  adsBar.innerHTML = '<i></i>';
  hudRoot.appendChild(adsBar);

  const opticBadge = document.createElement('div');
  opticBadge.id = 'opticBadge';
  opticBadge.hidden = true;
  hudRoot.appendChild(opticBadge);

  function flashHitmarker(isKill = false) {
    hitmarkerT = isKill ? 0.28 : 0.16;
    hitmarkerKill = !!isKill;
    hitX.classList.toggle('kill', hitmarkerKill);
    hitX.classList.add('on');
    if (typeof Audio_ !== 'undefined' && Audio_.tone) {
      Audio_.tone(isKill ? 1580 : 1240, isKill ? 0.08 : 0.045, isKill ? 0.13 : 0.08, 'triangle');
    }
  }
  window.__flashHitmarker = flashHitmarker;

  /* Adjust scope zoom with Q or mouse wheel while aiming a scoped rifle */
  function stepScopeZoom(dir) {
    const cls = opticClass(P.weapon);
    if (!ZOOM_LEVELS[cls]) return;
    scopeZoomIdx = clamp(scopeZoomIdx + dir, 0, ZOOM_LEVELS[cls].length - 1);
    if (typeof Audio_ !== 'undefined' && Audio_.tone) Audio_.tone(880 + scopeZoomIdx * 160, 0.04, 0.07, 'sine');
  }

  addEventListener('wheel', e => {
    if (state !== 'play' || !aimAmt || aimAmt < 0.45) return;
    if (!ZOOM_LEVELS[opticClass(P.weapon)]) return;
    stepScopeZoom(e.deltaY < 0 ? 1 : -1);
  }, { passive: true });

  addEventListener('keydown', e => {
    if (state !== 'play' || aimAmt < 0.5) return;
    if (e.code === 'KeyQ' && ZOOM_LEVELS[opticClass(P.weapon)]) {
      const levels = ZOOM_LEVELS[opticClass(P.weapon)];
      scopeZoomIdx = (scopeZoomIdx + 1) % levels.length;
      if (typeof Audio_ !== 'undefined' && Audio_.tone) Audio_.tone(880 + scopeZoomIdx * 160, 0.04, 0.07, 'sine');
    }
  });

  /* Hook bullet() so EVERY player hit flashes the crisp hitmarker & kills pop crimson-gold */
  const _bulletWU = bullet;
  bullet = (o, d, range, dmg, from, visualFrom) => {
    const h = _bulletWU(o, d, range, dmg, from, visualFrom);
    if (from === 'me' && h) {
      if (h.kind === 'ped') {
        const isKill = !!(h.p && h.p.dead) || h.head;
        flashHitmarker(isKill);
      } else if (h.kind === 'car' || h.kind === 'pane') {
        flashHitmarker(false);
      }
    }
    return h;
  };

  /* Vapor trail for high-powered scoped rounds (.50, Sniper, DMR) */
  const vaporTrails = [];
  function spawnVaporTrail(a, b, heavy = false) {
    const geo = new T.BufferGeometry().setFromPoints([a.clone(), b.clone()]);
    const mat_ = new T.LineBasicMaterial({
      color: heavy ? 0xfff3d0 : 0xdff5ff,
      transparent: true,
      opacity: heavy ? 0.72 : 0.45,
      depthWrite: false,
    });
    const line = new T.Line(geo, mat_);
    scene.add(line);
    vaporTrails.push({ line, t: 0, life: heavy ? 0.52 : 0.28 });
  }

  /* Better firing accuracy & camera-center alignment across ALL guns */
  const _fireGunWU = typeof fireGun === 'function' ? fireGun : null;
  if (_fireGunWU) {
    fireGun = () => {
      const i = P.weapon;
      const w = WEAPONS[i];
      if (!w || !i || reloading > 0 || save.ammo[i] <= 0 || clip[i] <= 0) return _fireGunWU();
      const origSpread = w.spread;
      const cls = opticClass(i);
      const aiming = aimAmt > 0.45;
      /* Zeroed precision when scoped/ADS; tight hipfire on rifles/pistols */
      if (ZOOM_LEVELS[cls] && aiming) {
        w.spread = origSpread * (breathHolding ? 0.08 : 0.22);
      } else if (aiming) {
        w.spread = origSpread * (cls === 'shotgun' ? 0.72 : 0.34);
      } else {
        w.spread = origSpread * (cls === 'shotgun' ? 0.92 : 0.78);
      }
      const beforeAmmo = save.ammo[i];
      _fireGunWU();
      w.spread = origSpread;

      if (save.ammo[i] < beforeAmmo) {
        /* crisp recoil reduction while ADS/scoped */
        if (aiming && typeof recoil !== 'undefined') recoil *= ZOOM_LEVELS[cls] ? 0.48 : 0.62;
        if (ZOOM_LEVELS[cls]) {
          const eye = new T.Vector3(), dir = new T.Vector3();
          camera.getWorldPosition(eye);
          camera.getWorldDirection(dir);
          const start = eye.clone().addScaledVector(dir, 1.4);
          const end = eye.clone().addScaledVector(dir, Math.min(w.range, 220));
          spawnVaporTrail(start, end, cls === 'anti');
        }
      }
    };
  }

  /* Enhanced assist(): also subtly magnetizes scoped/ADS aim onto cyclists and nearby soaring birds */
  const _assistWU = typeof assist === 'function' ? assist : null;
  if (_assistWU) {
    assist = (o, d) => {
      _assistWU(o, d);
      const maxAng = TOUCH ? 0.12 : (aimAmt > 0.5 ? 0.032 : 0.018);
      let best = null, ba = maxAng;
      if (typeof cyclists !== 'undefined') {
        for (const q of cyclists) {
          if (q.ragOff || typeof q.x !== 'number') continue;
          const v = new T.Vector3(q.x - o.x, 1.15 - o.y, q.z - o.z);
          if (v.length() > 95) continue;
          const a = v.normalize().angleTo(d);
          if (a < ba) { ba = a; best = v; }
        }
      }
      if (typeof birds15 !== 'undefined') {
        for (const q of birds15) {
          if (!q || q.x > 1e6) continue;
          const v = new T.Vector3(q.x - o.x, (q.y || 0) + 0.28 - o.y, q.z - o.z);
          if (v.length() > 80) continue;
          const a = v.normalize().angleTo(d);
          if (a < ba) { ba = a; best = v; }
        }
      }
      if (best) d.lerp(best, aimAmt > 0.5 ? 0.72 : 0.45).normalize();
    };
  }

  /* Smarter live rangefinder inside #scope (scans peds, cyclists, cars AND birds!) */
  function findRangeMeters(maxRange) {
    const o = camera.position;
    const d = new T.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    let best = maxRange;
    const check = (x, y, z, tol) => {
      const rx = x - o.x, ry = y - o.y, rz = z - o.z;
      const proj = rx * d.x + ry * d.y + rz * d.z;
      if (proj < 1.5 || proj >= best) return;
      const dx = o.x + d.x * proj - x, dy = o.y + d.y * proj - y, dz = o.z + d.z * proj - z;
      if (dx * dx + dy * dy + dz * dz < tol * tol) best = proj;
    };
    if (typeof peds !== 'undefined') for (const p of peds) if (!p.dead) check(p.x, 1.2, p.z, 1.8);
    if (typeof cyclists !== 'undefined') for (const q of cyclists) if (!q.ragOff && typeof q.x === 'number') check(q.x, 1.1, q.z, 1.6);
    if (typeof cars !== 'undefined') for (const c of cars) if (c !== P.car && !c.dead) check(c.x, (c.y || 0) + 1.0, c.z, Math.max(c.def.w, c.def.l) * 0.6);
    if (typeof birds15 !== 'undefined') for (const b of birds15) if (b.x < 1e6) check(b.x, (b.y || 0) + 0.3, b.z, 1.2);
    return Math.round(best);
  }

  /* Per-frame optic zoom, breath hold, crosshair styling, hitmarker fade, reload bar & vapor trails */
  const _updateHudWU = updateHud;
  let rfT = 0;
  updateHud = dt => {
    _updateHudWU(dt);

    const cls = opticClass(P.weapon);
    const scEl = $('scope');
    const cr = $('cross');

    /* faster snappy bloom decay while aiming */
    if (aimAmt > 0.5 && typeof bloom !== 'undefined') bloom *= Math.exp(-dt * 2.5);

    /* hitmarker timer */
    if (hitmarkerT > 0) {
      hitmarkerT = Math.max(0, hitmarkerT - dt);
      hitX.style.opacity = String(clamp(hitmarkerT / (hitmarkerKill ? 0.28 : 0.16), 0, 1));
    } else {
      hitX.classList.remove('on', 'kill');
      hitX.style.opacity = '0';
    }

    /* reload progress bar right beneath crosshair */
    if (typeof reloading !== 'undefined' && reloading > 0 && P.weapon > 0 && state === 'play') {
      const w = WEAPONS[P.weapon];
      const dur = w.rl || (P.weapon === 3 ? 1.6 : 1.1);
      const pct = clamp(1 - reloading / dur, 0, 1) * 100;
      adsBar.hidden = false;
      adsBar.firstChild.style.width = `${pct.toFixed(1)}%`;
    } else {
      adsBar.hidden = true;
    }

    /* upgraded scoped optic metadata */
    const scopedOn = !!(ZOOM_LEVELS[cls] && aimAmt > 0.65 && state === 'play' && !P.car);
    breathHolding = scopedOn && !!(keys.ShiftLeft || keys.ShiftRight);
    if (scEl) {
      scEl.classList.toggle('sc-dmr', cls === 'dmr');
      scEl.classList.toggle('sc-anti', cls === 'anti');
      scEl.classList.toggle('sc-steady', breathHolding);
      if (scopedOn) {
        const z = ZOOM_LEVELS[cls][scopeZoomIdx] || ZOOM_LEVELS[cls][1];
        const mag = $('sc-mag');
        if (mag) mag.textContent = `${z.label} ${cls === 'anti' ? '.50 BDC' : cls === 'dmr' ? 'ACOG' : 'MIL-DOT'}${breathHolding ? ' · STEADY' : ''}`;
        if ((rfT -= dt) <= 0) {
          rfT = 0.08;
          const rng = $('sc-rng');
          if (rng) rng.textContent = `${findRangeMeters(WEAPONS[P.weapon].range)}M`;
        }
        opticBadge.hidden = false;
        opticBadge.textContent = 'Q / Scroll: Zoom · Shift: Hold Breath';
      } else {
        opticBadge.hidden = true;
      }
    }

    /* custom crisp reticle classes for ALL non-scoped guns */
    if (cr) {
      cr.style.display = scopedOn ? 'none' : '';
      cr.className = cls !== 'none' && !scopedOn ? `cr-${cls}${aimAmt > 0.45 ? ' ads' : ''}` : '';
      if (cls === 'shotgun' && !scopedOn) {
        const sz = (aimAmt > 0.45 ? 24 : 38) + bloom * 16;
        cr.style.width = cr.style.height = `${sz}px`;
        cr.style.margin = `${-sz / 2}px`;
      } else if (cls === 'reflex' && aimAmt > 0.45 && !scopedOn) {
        cr.style.width = cr.style.height = '22px';
        cr.style.margin = '-11px';
      } else if (cls === 'smg' && aimAmt > 0.45 && !scopedOn) {
        cr.style.width = cr.style.height = '18px';
        cr.style.margin = '-9px';
      } else if (cls === 'pistol' && aimAmt > 0.45 && !scopedOn) {
        cr.style.width = cr.style.height = '10px';
        cr.style.margin = '-5px';
      }
    }

    /* update sniper vapor trails */
    for (let i = vaporTrails.length - 1; i >= 0; i--) {
      const vt = vaporTrails[i];
      vt.t += dt;
      if (vt.t >= vt.life) {
        scene.remove(vt.line);
        vt.line.geometry.dispose();
        vt.line.material.dispose();
        vaporTrails.splice(i, 1);
      } else {
        vt.line.material.opacity = (1 - vt.t / vt.life) * 0.58;
      }
    }
  };

  /* Smooth adjustable FOV zoom + steady breathing sway on scoped optics */
  const _updateCamWU = updateCamera;
  updateCamera = dt => {
    _updateCamWU(dt);
    if (state !== 'play' || P.car || window.__ghostActive) return;
    const cls = opticClass(P.weapon);
    if (ZOOM_LEVELS[cls] && aimAmt > 0.25) {
      const z = ZOOM_LEVELS[cls][scopeZoomIdx] || ZOOM_LEVELS[cls][1];
      const targetFov = lerp(68, z.fov, clamp(aimAmt, 0, 1));
      if (Math.abs(camera.fov - targetFov) > 0.1) {
        camera.fov = lerp(camera.fov, targetFov, Math.min(1, dt * 11));
        camera.updateProjectionMatrix();
      }
      /* subtle realistic breathing sway — almost zero when holding breath with Shift */
      if (aimAmt > 0.7) {
        scopeSwayT += dt;
        const amp = breathHolding ? 0.00018 : 0.0011;
        camPitch = clamp(camPitch + Math.sin(scopeSwayT * 1.9) * amp, -0.55, 1.15);
        camYaw += Math.cos(scopeSwayT * 1.3) * amp * 0.65;
      }
    } else if (cls !== 'none' && aimAmt > 0.25) {
      const adsFov = cls === 'reflex' ? 44 : cls === 'shotgun' ? 56 : 50;
      const targetFov = lerp(68, adsFov, clamp(aimAmt, 0, 1));
      if (Math.abs(camera.fov - targetFov) > 0.1) {
        camera.fov = lerp(camera.fov, targetFov, Math.min(1, dt * 10));
        camera.updateProjectionMatrix();
      }
    }
  };

  window.__optics = () => ({
    weapon: P.weapon,
    optic: opticClass(P.weapon),
    zoomIdx: scopeZoomIdx,
    breathHolding,
    hitmarker: hitmarkerT > 0,
    vapors: vaporTrails.length,
  });
}
