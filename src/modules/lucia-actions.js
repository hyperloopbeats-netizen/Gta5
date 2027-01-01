/* =====================================================================
   LUCIA ACTION BAR (Stay / Follow / Attack) + JUMP & ROLL ANIMATIONS
   - Separate 3-button strip positioned just above the bottom bar.
   - Pressed button flows upward and stays lit until pressed again,
     which dismisses Lucia so she leaves.
   - Pressing any button while Lucia is away calls her back in that mode.
   - Athletic multi-phase jump (arms drive up / flare / brace / recover)
     and center-of-mass shoulder combat roll with dust puffs & audio.
   ===================================================================== */
(() => {
  if (typeof document === 'undefined' || !document.body) return;

  const ROLL_DUR = 0.54;
  const BAR_ID = 'lucia-bar';
  const MODES = [
    {
      id: 'hold',
      label: 'STAY',
      title: 'Hold position (press again to dismiss Lucia)',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z"/><path d="M9.5 10v4M14.5 10v4"/></svg>'
    },
    {
      id: 'follow',
      label: 'FOLLOW',
      title: 'Follow and defend (press again to dismiss Lucia)',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6z"/><path d="M6.5 19.5c0-3.2 2.4-5.5 5.5-5.5s5.5 2.3 5.5 5.5"/><path d="M18.5 7l2 2-2 2"/></svg>'
    },
    {
      id: 'rush',
      label: 'ATTACK',
      title: 'Go on the attack (press again to dismiss Lucia)',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/></svg>'
    }
  ];

  /* ---------- 1. Three-button Lucia Bar just above bottom bar ---------- */
  const appEl = document.getElementById('app') || document.body;
  const old = document.getElementById(BAR_ID);
  if (old) old.remove();

  const bar = document.createElement('div');
  bar.id = BAR_ID;
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Lucia commands');

  const btnMap = {};
  for (const m of MODES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lb-btn lb-' + m.id;
    b.dataset.order = m.id;
    b.title = m.title;
    b.setAttribute('aria-pressed', 'false');
    b.innerHTML = `${m.icon}<span>${m.label}</span>`;

    const trigger = e => {
      e.preventDefault();
      e.stopPropagation();
      toggleLuciaOrder(m.id);
    };
    b.addEventListener('pointerdown', trigger);
    b.addEventListener('mousedown', e => e.stopPropagation());
    b.addEventListener('touchstart', e => e.stopPropagation(), { passive: false });
    b.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();
    });

    btnMap[m.id] = b;
    bar.appendChild(b);
  }
  appEl.appendChild(bar);

  function toggleLuciaOrder(orderId) {
    if (typeof state !== 'undefined' && state !== 'play') return;
    if (typeof window !== 'undefined' && window.__ghostActive) return;

    /* Pressing the already active button turns it off and Lucia leaves */
    if (mate && mate.order === orderId) {
      dismiss(false);
      banner('', 'Lucia is leaving', '#ffb347', 1.6);
      if (Audio_ && Audio_.tone) Audio_.tone(280, 0.08, 0.14, 'triangle');
      syncLuciaBar();
      return;
    }

    /* If Lucia isn't with you yet, bring her right back in the requested mode */
    if (!mate) {
      if (typeof PARTNERS !== 'undefined' && PARTNERS.lucia) {
        save.alone = false;
        spawnMate('lucia');
        if (typeof persist === 'function') persist();
      } else {
        return;
      }
    }

    if (mate) {
      mate.order = orderId;
      mate.hx = mate.x;
      mate.hz = mate.z;
      const label = orderId === 'hold' ? 'Stay here' : orderId === 'rush' ? 'Attack' : 'Follow me';
      banner('', `Lucia: ${label}`, orderId === 'rush' ? '#ff6b81' : orderId === 'hold' ? '#ffd166' : '#3fe0c5', 1.45);
      if (Audio_ && Audio_.tone) {
        Audio_.tone(orderId === 'rush' ? 560 : orderId === 'hold' ? 390 : 480, 0.07, 0.15, 'triangle');
      }
      if (typeof mateSig !== 'undefined') mateSig = '';
    }
    syncLuciaBar();
  }

  let lastBarSig = '';
  function syncLuciaBar() {
    const showBar = (typeof state !== 'undefined' && state === 'play')
      && !(typeof window !== 'undefined' && (window.__ghostActive || window.__ghostMode === 'wakeup' || window.__ghostMode === 'collapse'))
      && !(typeof me15 !== 'undefined' && me15);
    const active = mate && !mate.down ? mate.order : (mate ? mate.order : '');
    const sig = `${showBar ? 1 : 0}|${active}`;
    if (sig === lastBarSig) return;
    lastBarSig = sig;
    bar.classList.toggle('show', showBar);
    document.body.classList.toggle('lucia-bar-on', showBar);
    for (const m of MODES) {
      const b = btnMap[m.id];
      const isOn = !!active && active === m.id;
      b.classList.toggle('on', isOn);
      b.setAttribute('aria-pressed', isOn ? 'true' : 'false');
    }
  }

  /* ---------- 2. Upgraded Jump & Roll Character Animations ---------- */
  const anim = {
    wasAir: false,
    airT: 0,
    lastVy: 0,
    landT: 0,
    landPow: 0,
    prevRoll: 0,
    rollDustT: 0,
    wasRolling: false,
    /* Smoothed limb targets so transitions feel fluid, never snappy */
    laX: 0, laZ: 0, raX: 0, raZ: 0,
    llX: 0, rlX: 0, llZ: 0, rlZ: 0,
    bodyX: 0, bodyZ: 0,
    seeded: false
  };

  function approach(cur, target, rate, dt) {
    const k = Math.min(1, dt * rate);
    return cur + (target - cur) * k;
  }

  function applyJumpAnim(m, dt, aiming, speed) {
    const vy = P.vy || 0;
    const isReloading = typeof reloading !== 'undefined' && reloading > 0;
    const holdingGun = typeof P !== 'undefined' && P.weapon > 0;
    const busyRight = aiming || isReloading;

    anim.airT += dt;
    anim.lastVy = vy;

    /* Determine phase: ascent (drive hands up), apex (flare out), descent (brace wide) */
    let tLaX, tLaZ, tRaX, tRaZ, tLlX, tRlX, tBodyX, tBodyZ;
    const fwdBias = clamp(speed / 9, 0, 1);

    if (vy > 1.35) {
      /* Takeoff & rising arc — pump hands upward & slightly outward */
      const riseK = clamp((vy - 1.35) / 4.85, 0, 1);
      tLaX = lerp(-1.85, -2.42, riseK);
      tLaZ = lerp(-0.48, -0.26, riseK);
      tRaX = lerp(-1.68, -2.18, riseK);
      tRaZ = lerp(0.48, 0.26, riseK);
      tLlX = lerp(-1.05, -0.78, riseK);
      tRlX = lerp(0.42, 0.65, riseK);
      tBodyX = lerp(-0.08, -0.16, riseK) + fwdBias * 0.14;
      tBodyZ = Math.sin(anim.airT * 7) * 0.04;
    } else if (vy > -1.35) {
      /* Peak hang / parkour tuck — hands flare outward for midair balance */
      const sway = Math.sin(anim.airT * 8.5) * 0.09;
      tLaX = -1.42 + sway;
      tLaZ = -0.72 - Math.abs(sway) * 0.3;
      tRaX = -1.32 - sway;
      tRaZ = 0.72 + Math.abs(sway) * 0.3;
      tLlX = -1.18;
      tRlX = -0.62;
      tBodyX = 0.09 + fwdBias * 0.1;
      tBodyZ = sway * 0.5;
    } else {
      /* Descent — hands sweep up & wide to stabilize, legs reach down to land */
      const fallK = clamp((-vy - 1.35) / 6.5, 0, 1);
      tLaX = lerp(-1.55, -2.05, fallK);
      tLaZ = lerp(-0.68, -0.92, fallK);
      tRaX = lerp(-1.45, -1.92, fallK);
      tRaZ = lerp(0.68, 0.92, fallK);
      tLlX = lerp(-0.82, -0.28, fallK);
      tRlX = lerp(-0.36, 0.26, fallK);
      tBodyX = lerp(0.12, 0.24, fallK);
      tBodyZ = Math.sin(anim.airT * 10) * 0.05;
    }

    if (!anim.seeded) {
      anim.laX = m.arms[0].rotation.x; anim.laZ = m.arms[0].rotation.z;
      anim.raX = m.arms[1].rotation.x; anim.raZ = m.arms[1].rotation.z;
      anim.llX = m.legs[0].rotation.x; anim.rlX = m.legs[1].rotation.x;
      anim.bodyX = m.rotation.x; anim.bodyZ = m.rotation.z;
      anim.seeded = true;
    }

    const rate = 13;
    anim.laX = approach(anim.laX, tLaX, rate, dt);
    anim.laZ = approach(anim.laZ, tLaZ, rate, dt);
    anim.raX = approach(anim.raX, tRaX, rate, dt);
    anim.raZ = approach(anim.raZ, tRaZ, rate, dt);
    anim.llX = approach(anim.llX, tLlX, rate, dt);
    anim.rlX = approach(anim.rlX, tRlX, rate, dt);
    anim.bodyX = approach(anim.bodyX, tBodyX, rate, dt);
    anim.bodyZ = approach(anim.bodyZ, tBodyZ, rate, dt);

    m.rotation.order = 'YXZ';
    m.rotation.x = anim.bodyX;
    m.rotation.z = anim.bodyZ;
    m.legs[0].rotation.x = anim.llX;
    m.legs[1].rotation.x = anim.rlX;
    m.legs[0].rotation.z = -0.06;
    m.legs[1].rotation.z = 0.06;

    /* Always move free/off-hand dynamically; keep right weapon arm aimed when shooting/reloading */
    if (!isReloading) {
      m.arms[0].rotation.x = anim.laX;
      m.arms[0].rotation.z = anim.laZ;
    }
    if (!busyRight) {
      m.arms[1].rotation.x = holdingGun ? lerp(anim.raX, -1.05, 0.25) : anim.raX;
      m.arms[1].rotation.z = holdingGun ? anim.raZ * 0.55 : anim.raZ;
    } else if (!isReloading) {
      /* Subtle vertical follow-through on aiming arm during jump */
      m.arms[1].rotation.x = -1.55 + clamp(-vy * 0.035, -0.18, 0.18);
      m.arms[1].rotation.z = 0;
    }
  }

  function applyLandAnim(m, dt, aiming) {
    const isReloading = typeof reloading !== 'undefined' && reloading > 0;
    anim.landT = Math.max(0, anim.landT - dt);
    const u = 1 - anim.landT / 0.24;
    const dip = Math.sin(u * Math.PI);
    const p = anim.landPow;

    m.rotation.order = 'YXZ';
    m.position.y = P.y - dip * 0.22 * p;
    m.rotation.x = lerp(m.rotation.x, 0.28 * p * dip + m.rotation.x * (1 - dip), 0.72);
    m.rotation.z = approach(m.rotation.z, 0, 14, dt);

    /* Knees absorb landing impact */
    const knee = dip * 0.68 * p;
    m.legs[0].rotation.x = lerp(m.legs[0].rotation.x, -knee, 0.75);
    m.legs[1].rotation.x = lerp(m.legs[1].rotation.x, -knee * 0.72, 0.75);
    m.legs[0].rotation.z = -0.08 * dip * p;
    m.legs[1].rotation.z = 0.08 * dip * p;

    /* Hands drop & widen smoothly to catch balance */
    if (!isReloading) {
      m.arms[0].rotation.x = lerp(m.arms[0].rotation.x, -0.78 * p, dip * 0.7);
      m.arms[0].rotation.z = lerp(m.arms[0].rotation.z, -0.44 * p, dip * 0.75);
    }
    if (!aiming && !isReloading) {
      m.arms[1].rotation.x = lerp(m.arms[1].rotation.x, -0.66 * p, dip * 0.7);
      m.arms[1].rotation.z = lerp(m.arms[1].rotation.z, 0.44 * p, dip * 0.75);
    }
  }

  function applyRollAnim(m, dt) {
    const k = clamp(1 - move.roll / ROLL_DUR, 0, 1);
    m.rotation.order = 'YXZ';

    /* Trail dust along the ground during the core roll */
    anim.rollDustT -= dt;
    if (k > 0.14 && k < 0.8 && anim.rollDustT <= 0 && typeof puff === 'function') {
      anim.rollDustT = 0.075;
      puff('dust', P.x, P.y + 0.14, P.z, 2, 1.4, 0.14, 0.32);
    }

    if (k < 0.18) {
      /* Phase 1: Athletic forward dive entry — hands shoot forward to break fall */
      const u = k / 0.18;
      const e = u * u * (3 - 2 * u);
      m.rotation.x = lerp(0, 1.18, e);
      m.rotation.z = lerp(0, 0.22, e);
      m.position.y = P.y + lerp(0, 0.56, e);
      m.legs[0].rotation.x = lerp(0, -0.75, e);
      m.legs[1].rotation.x = lerp(0, 0.25, e);
      m.legs[0].rotation.z = 0;
      m.legs[1].rotation.z = 0;
      m.arms[0].rotation.x = lerp(-0.3, -2.15, e);
      m.arms[0].rotation.z = lerp(0, 0.34, e);
      m.arms[1].rotation.x = lerp(-0.3, -2.15, e);
      m.arms[1].rotation.z = lerp(0, -0.34, e);
    } else if (k < 0.74) {
      /* Phase 2: Tight diagonal combat shoulder roll around center-of-mass */
      const u = (k - 0.18) / 0.56;
      const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      const theta = lerp(1.18, Math.PI * 2 - 0.72, e);
      m.rotation.x = theta;
      m.rotation.z = Math.sin(u * Math.PI) * 0.32;
      /* Keep torso elevated cleanly across the ground arc (never sinking into asphalt) */
      m.position.y = P.y + 0.62 + Math.sin(u * Math.PI) * 0.36 + (1 - Math.cos(theta)) * 0.16;
      m.legs[0].rotation.x = -1.72;
      m.legs[1].rotation.x = -1.52;
      m.legs[0].rotation.z = 0.08;
      m.legs[1].rotation.z = -0.08;
      /* Arms wrapped tightly over ribs/shoulders in tuck */
      m.arms[0].rotation.x = -1.88;
      m.arms[0].rotation.z = 0.54;
      m.arms[1].rotation.x = -1.88;
      m.arms[1].rotation.z = -0.54;
    } else {
      /* Phase 3: Uncoil onto feet & push off cleanly into stance */
      const u = (k - 0.74) / 0.26;
      const e = 1 - Math.pow(1 - u, 3);
      m.rotation.x = lerp(Math.PI * 2 - 0.72, Math.PI * 2, e);
      m.rotation.z = lerp(0.1, 0, e);
      m.position.y = P.y + lerp(0.42, 0, e) - Math.sin(u * Math.PI) * 0.14;
      m.legs[0].rotation.x = lerp(-1.25, -0.18, e);
      m.legs[1].rotation.x = lerp(-0.92, 0.14, e);
      m.legs[0].rotation.z = lerp(-0.1, 0, e);
      m.legs[1].rotation.z = lerp(0.1, 0, e);
      /* Hands sweep down & out to push off and restore balance */
      m.arms[0].rotation.x = lerp(-1.35, -0.22, e);
      m.arms[0].rotation.z = lerp(-0.55, 0, e);
      m.arms[1].rotation.x = lerp(-1.35, -0.22, e);
      m.arms[1].rotation.z = lerp(0.55, 0, e);
    }
    anim.seeded = false;
  }

  /* Hook poseRunner() to drive fluid jump, landing, and roll animations */
  const _poseRunnerLA = typeof poseRunner === 'function' ? poseRunner : null;
  if (_poseRunnerLA) {
    poseRunner = dt => {
      _poseRunnerLA(dt);
      if (typeof me15 !== 'undefined' && me15) return;
      if (typeof window !== 'undefined' && (window.__ghostActive || window.__ghostMode === 'wakeup' || window.__ghostMode === 'collapse')) return;
      if (typeof swim !== 'undefined' && swim.on) return;
      if (!P || !P.mesh || P.car || P.ride || state !== 'play') return;

      const m = P.mesh;
      if (!m.arms || m.arms.length < 2 || !m.legs || m.legs.length < 2) return;
      const aiming = (P.aim > 0) || (typeof aimAmt !== 'undefined' && aimAmt > 0.35);
      const speed = Math.hypot(move.vx || 0, move.vz || 0);

      /* Active combat dodge roll */
      if (move.roll > 0) {
        anim.wasRolling = true;
        anim.wasAir = false;
        anim.landT = 0;
        applyRollAnim(m, dt);
        return;
      }

      /* Roll exit puff & scuff */
      if (anim.wasRolling) {
        anim.wasRolling = false;
        m.rotation.z = 0;
        if (typeof puff === 'function') puff('dust', P.x, P.y + 0.12, P.z, 3, 1.8, 0.14, 0.3);
        if (Audio_ && Audio_.noise) Audio_.noise(0.06, 0.14, 520);
      }

      /* Track airborne state for jump takeoff & landing detection */
      const inAir = (typeof airH === 'function' ? airH() : P.y) > 0.04;
      if (inAir && !anim.wasAir && (P.vy || 0) > 1.8) {
        anim.airT = 0;
        anim.landT = 0;
        anim.seeded = false;
        if (typeof puff === 'function') puff('dust', P.x, P.y + 0.08, P.z, 4, 2.1, 0.15, 0.34);
        if (Audio_ && Audio_.noise) Audio_.noise(0.075, 0.14, 420);
      } else if (!inAir && anim.wasAir) {
        anim.landPow = clamp(Math.abs(anim.lastVy) / 9.5, 0.35, 1.0);
        anim.landT = 0.24;
        if (typeof puff === 'function') puff('dust', P.x, P.y + 0.08, P.z, 5, 2.6 * anim.landPow, 0.16, 0.38);
        if (Audio_ && Audio_.noise) Audio_.noise(0.09, 0.11 + anim.landPow * 0.15, 250);
      }
      anim.wasAir = inAir;

      if (inAir) {
        applyJumpAnim(m, dt, aiming, speed);
      } else if (anim.landT > 0) {
        applyLandAnim(m, dt, aiming);
      } else {
        /* Smoothly zero any leftover roll/jump Z-tilt while walking or idling */
        const isReloading = typeof reloading !== 'undefined' && reloading > 0;
        if (Math.abs(m.rotation.z) > 0.002) m.rotation.z = approach(m.rotation.z, 0, 14, dt);
        if (!isReloading && Math.abs(m.arms[0].rotation.z) > 0.002) m.arms[0].rotation.z = approach(m.arms[0].rotation.z, 0, 14, dt);
        if (Math.abs(m.arms[1].rotation.z) > 0.002) m.arms[1].rotation.z = approach(m.arms[1].rotation.z, 0, 14, dt);
        if (Math.abs(m.legs[0].rotation.z) > 0.002) m.legs[0].rotation.z = approach(m.legs[0].rotation.z, 0, 14, dt);
        if (Math.abs(m.legs[1].rotation.z) > 0.002) m.legs[1].rotation.z = approach(m.legs[1].rotation.z, 0, 14, dt);
        anim.seeded = false;
      }
    };
  }

  /* Keep Lucia bar synced every HUD tick */
  const _updateHudLA2 = updateHud;
  updateHud = dt => {
    _updateHudLA2(dt);
    syncLuciaBar();
  };

  /* Initial sync */
  syncLuciaBar();
})();
