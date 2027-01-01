/* =====================================================================
   WEAPON AMMO INTEGRITY + GUNPLAY VFX & ANIMATION UPGRADE
   - Canonical mag/reserve ammo table for ALL weapons (0..16), fixing
     undefined/NaN/short-array/cloud-save desync & stuck-empty clips.
   - Multi-plane glowing 3D muzzle flash + dynamic barrel point light.
   - Curling layered barrel gunsmoke wisps scaled by weapon class.
   - Physical weapon kickback, muzzle climb, arm recoil & camera punch.
   - Full multi-phase reload animation (tilt down, mag drop mesh,
     off-hand mag insert + click, slide/bolt rack jerk) + reload bar.
   - Spinning ejected brass & red shotgun shell casings with bounce.
   ===================================================================== */
{
  /* Canonical ammo specs matching WEAPONS[0..16] across game.js, engine3.js, engine12.js & law-arsenal.js */
  const CANON_AMMO = [
    { mag: 0,   starter: 0   }, // 0: Fists
    { mag: 12,  starter: 48  }, // 1: Pistol
    { mag: 30,  starter: 120 }, // 2: SMG
    { mag: 6,   starter: 24  }, // 3: Shotgun
    { mag: 30,  starter: 90  }, // 4: Carbine
    { mag: 6,   starter: 36  }, // 5: Magnum
    { mag: 5,   starter: 25  }, // 6: Sniper rifle
    { mag: 12,  starter: 60  }, // 7: Auto shotgun
    { mag: 150, starter: 300 }, // 8: Heavy Machine Gun
    { mag: 3,   starter: 18  }, // 9: Bazooka
    { mag: 6,   starter: 18  }, // 10: Frag Grenade
    { mag: 32,  starter: 160 }, // 11: Machine pistol (MAC-10)
    { mag: 2,   starter: 30  }, // 12: Double barrel
    { mag: 20,  starter: 100 }, // 13: Battle rifle (SCAR-H)
    { mag: 10,  starter: 50  }, // 14: Marksman DMR
    { mag: 5,   starter: 25  }, // 15: Anti-materiel .50
    { mag: 250, starter: 500 }, // 16: Gatling Minigun
  ];

  /* Ensure every array index matches WEAPONS cleanly and repair any missing/NaN ammo */
  function syncAllWeaponAmmo(forceDefaults = false) {
    if (!Array.isArray(save.ammo)) save.ammo = [];
    if (!Array.isArray(save.owned)) save.owned = [];

    const firstMigration = !save.ammoFixedV2;
    for (let i = 0; i < WEAPONS.length; i++) {
      const def = CANON_AMMO[i] || { mag: MAG[i] || 12, starter: (MAG[i] || 12) * 3 };
      if (i > 0) MAG[i] = def.mag;
      else MAG[i] = 0;

      if (save.owned[i] === undefined) save.owned[i] = (i === 0 || i === 1);

      const raw = save.ammo[i];
      let val = (typeof raw === 'number' && Number.isFinite(raw)) ? Math.max(0, Math.floor(raw)) : 0;

      if (i > 0 && save.owned[i]) {
        if ((firstMigration || forceDefaults) && val < def.mag) {
          val = Math.max(val, def.starter);
        } else if (raw === undefined || raw === null || Number.isNaN(raw)) {
          val = def.starter;
        }
      }
      save.ammo[i] = i === 0 ? 0 : val;

      if (clip[i] === undefined || !Number.isFinite(clip[i])) {
        clip[i] = i === 0 ? 0 : Math.min(MAG[i], save.ammo[i]);
      } else {
        clip[i] = i === 0 ? 0 : clamp(Math.floor(clip[i]), 0, Math.min(MAG[i], save.ammo[i]));
      }
      /* If player has reserve ammo and clip got stuck at 0 while not reloading, seat a mag */
      if (i > 0 && save.ammo[i] > 0 && clip[i] <= 0 && reloading <= 0) {
        clip[i] = Math.min(MAG[i], save.ammo[i]);
      }
    }
    if (firstMigration) {
      save.ammoFixedV2 = 1;
      try { persist(); } catch {}
    }
  }

  /* Run immediately at startup so EVERY gun has proper mag & reserve ammo */
  syncAllWeaponAmmo(false);
  window.__syncWeaponAmmo = syncAllWeaponAmmo;

  /* ---------- 1. COMPACT RELOAD PROGRESS BAR UNDER #wpn ---------- */
  const wpnEl = $('wpn');
  const reloadBar = document.createElement('div');
  reloadBar.id = 'gfx-reload-bar';
  reloadBar.style.cssText = 'position:relative;width:100%;height:3px;background:rgba(255,255,255,.14);border-radius:3px;margin-top:3px;overflow:hidden;display:none';
  const reloadFill = document.createElement('div');
  reloadFill.style.cssText = 'width:0%;height:100%;background:linear-gradient(90deg,#ffb347,#3fe0c5);transition:width .05s linear';
  reloadBar.appendChild(reloadFill);
  if (wpnEl && wpnEl.parentNode) {
    wpnEl.parentNode.appendChild(reloadBar);
  }

  /* ---------- 2. 3D MUZZLE FLASH BURST + POINT LIGHT + GUNSMOKE + SHELLS ---------- */
  const flashGroup = new T.Group();
  flashGroup.visible = false;
  const flashCoreMat = new T.MeshBasicMaterial({
    color: 0xfff8d6,
    transparent: true,
    opacity: 0.96,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    toneMapped: false,
  });
  const flashOuterMat = new T.MeshBasicMaterial({
    color: 0xff8a24,
    transparent: true,
    opacity: 0.85,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    toneMapped: false,
  });
  const coneGeo = new T.ConeGeometry(0.18, 0.72, 6);
  coneGeo.rotateX(Math.PI / 2);
  coneGeo.translate(0, 0, 0.36);
  const flashCone = new T.Mesh(coneGeo, flashOuterMat);
  const starGeo = new T.PlaneGeometry(0.65, 0.65);
  const star1 = new T.Mesh(starGeo, flashCoreMat);
  const star2 = new T.Mesh(starGeo, flashOuterMat);
  star2.rotation.z = Math.PI / 4;
  const star3 = new T.Mesh(starGeo, flashCoreMat);
  star3.rotation.y = Math.PI / 2;
  flashGroup.add(flashCone, star1, star2, star3);
  scene.add(flashGroup);

  const muzzleLight = new T.PointLight(0xffb85c, 0, 12, 1.8);
  scene.add(muzzleLight);

  /* other modules add to the muzzle blast here (modules/gun-visuals.js) */
  const shotHooks = [];
  let flash3DT = 0, flashPeak = 4;
  let flash3DDur = 0.06;

  /* Curling smoke wisps pool */
  const smokeWisps = [];
  const smokeTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(32, 32, 3, 32, 32, 31);
    rg.addColorStop(0, 'rgba(235,232,226,0.72)');
    rg.addColorStop(0.55, 'rgba(185,182,178,0.34)');
    rg.addColorStop(1, 'rgba(140,140,140,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 64, 64);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  })();

  function spawnBarrelSmoke(tip, dir, strength = 1.0) {
    const count = Math.min(4, Math.max(1, Math.round(1 + strength * 1.4)));
    for (let i = 0; i < count && smokeWisps.length < 48; i++) {
      const m = new T.Sprite(new T.SpriteMaterial({
        map: smokeTex,
        transparent: true,
        opacity: clamp(0.42 * strength, 0.2, 0.72),
        depthWrite: false,
      }));
      m.position.copy(tip).addScaledVector(dir, rand(0.05, 0.45));
      m.position.x += rand(-0.08, 0.08);
      m.position.y += rand(-0.05, 0.08);
      const sc = (0.28 + rand(0.05, 0.26)) * Math.min(1.8, strength);
      m.scale.setScalar(sc);
      scene.add(m);
      smokeWisps.push({
        m,
        vx: dir.x * rand(1.1, 2.8) * strength + rand(-0.45, 0.45),
        vy: rand(0.8, 2.1),
        vz: dir.z * rand(1.1, 2.8) * strength + rand(-0.45, 0.45),
        age: 0,
        life: rand(0.48, 0.95),
        grow: rand(0.85, 1.65) * Math.min(1.5, strength),
        baseOp: m.material.opacity,
      });
    }
  }

  /* Falling dropped magazine meshes for reload animation */
  const droppedMags = [];
  const magGeo = new T.BoxGeometry(0.075, 0.22, 0.11);
  const magMat = new T.MeshStandardMaterial({ color: 0x1e222b, roughness: 0.55, metalness: 0.65 });
  function spawnDroppedMag() {
    if (droppedMags.length > 8 || P.car) return;
    const m = new T.Mesh(magGeo, magMat);
    const sx = P.x - Math.cos(P.yaw) * 0.34 + Math.sin(P.yaw) * 0.32;
    const sz = P.z + Math.sin(P.yaw) * 0.34 + Math.cos(P.yaw) * 0.32;
    m.position.set(sx, (P.y || 0) + 1.25, sz);
    scene.add(m);
    droppedMags.push({
      m,
      vx: -Math.cos(P.yaw) * rand(0.6, 1.3) + rand(-0.3, 0.3),
      vy: rand(-0.2, 0.8),
      vz: Math.sin(P.yaw) * rand(0.6, 1.3) + rand(-0.3, 0.3),
      rx: rand(-7, 7),
      ry: rand(-4, 4),
      rz: rand(-7, 7),
      t: 2.2,
    });
  }

  /* Extra spinning brass / shotgun hull casings */
  const fxShells = [];
  const brassMat = new T.MeshStandardMaterial({ color: 0xe6b84c, roughness: 0.24, metalness: 0.88 });
  const hullMat = new T.MeshStandardMaterial({ color: 0xc92a35, roughness: 0.42, metalness: 0.2 });
  const shellGeoSmall = new T.BoxGeometry(0.036, 0.036, 0.095);
  const shellGeoBig = new T.BoxGeometry(0.052, 0.052, 0.145);
  function ejectShellFX(wIdx) {
    if (fxShells.length > 36 || P.car) return;
    const isShot = wIdx === 3 || wIdx === 7 || wIdx === 12;
    const isHeavy = wIdx === 6 || wIdx === 8 || wIdx === 15 || wIdx === 16;
    const m = new T.Mesh(isHeavy || isShot ? shellGeoBig : shellGeoSmall, isShot ? hullMat : brassMat);
    const rx = -Math.cos(P.yaw), rz = Math.sin(P.yaw);
    m.position.set(P.x + Math.sin(P.yaw) * 0.45 + rx * 0.28, (P.y || 0) + 1.42, P.z + Math.cos(P.yaw) * 0.45 + rz * 0.28);
    scene.add(m);
    const right = P.yaw - Math.PI / 2;
    const spd = rand(2.1, 3.8);
    fxShells.push({
      m,
      vx: Math.sin(right) * spd + rand(-0.5, 0.5),
      vy: rand(2.2, 3.9),
      vz: Math.cos(right) * spd + rand(-0.5, 0.5),
      rx: rand(-18, 18), ry: rand(-14, 14), rz: rand(-18, 18),
      t: 1.85,
    });
  }

  /* ---------- 3. WEAPON RECOIL & MULTI-PHASE RELOAD ANIMATION STATE ---------- */
  let wepKick = 0;       // 0..1 linear kickback along barrel
  let wepKickPitch = 0;  // upward muzzle climb rad
  let wepKickSide = 0;   // subtle lateral shake for auto guns
  let reloadDur = 1.0;
  let reloadPhaseMagOut = false;
  let reloadPhaseMagIn = false;
  let reloadPhaseRack = false;
  let prevReloading = 0;

  function triggerShotFX(wIdx) {
    const w = WEAPONS[wIdx];
    if (!w || wIdx === 0 || wIdx === 10) return; // no gun muzzle flash on fists / frag grenade throw
    const isShot = wIdx === 3 || wIdx === 7 || wIdx === 12;
    const isSniper = wIdx === 6 || wIdx === 14 || wIdx === 15;
    const isHeavy = wIdx === 8 || wIdx === 9 || wIdx === 16;

    /* each class has its own blast colour, size and length (FXM.muzzleStyle in fx-math.js) */
    const style = FXM.muzzleStyle(wIdx);
    const scale = style ? style.size : isSniper ? 1.55 : isHeavy ? 1.45 : isShot ? 1.35 : (wIdx === 5 ? 1.25 : 0.92);
    const barrelLen = isSniper ? 1.72 : isHeavy ? 1.55 : isShot ? 1.35 : 1.08;
    const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
    const rx = -Math.cos(P.yaw), rz = Math.sin(P.yaw);
    const tip = new T.Vector3(P.x + fx * barrelLen + rx * 0.34, (P.y || 0) + 1.45, P.z + fz * barrelLen + rz * 0.34);
    const dir = new T.Vector3(fx, Math.sin(camPitch || 0) * 0.4, fz).normalize();

    /* 3D spiky muzzle flash + point light flicker */
    flashGroup.position.copy(tip);
    flashGroup.lookAt(tip.clone().add(dir));
    flashGroup.scale.setScalar(scale * rand(0.85, 1.2));
    flashGroup.rotation.z = rand(0, Math.PI * 2);
    flashGroup.visible = true;
    muzzleLight.position.copy(tip);
    muzzleLight.intensity = style ? style.light : isSniper || isHeavy || isShot ? 4.2 : 2.6;
    flash3DDur = style ? style.life : isSniper || isShot ? 0.085 : 0.055;
    flash3DT = flash3DDur;
    if (style) {
      flashCoreMat.color.setHex(style.core);
      flashOuterMat.color.setHex(style.outer);
      muzzleLight.color.setHex(style.outer);
    }
    flashPeak = muzzleLight.intensity;
    for (const f of shotHooks) f(tip, dir, wIdx, scale);

    /* Curling barrel gunsmoke */
    const smokeAmt = isHeavy ? 1.5 : isShot ? 1.45 : isSniper ? 1.3 : (wIdx === 5 ? 1.1 : 0.65);
    spawnBarrelSmoke(tip, dir, smokeAmt);

    /* Visible recoil kickback + muzzle climb + arm punch */
    const kickPower = clamp((w.kick || 0.02) * 14, 0.25, 1.15) * (aimAmt > 0.45 ? 0.72 : 1.0);
    wepKick = Math.min(1.25, wepKick + kickPower * 0.68);
    wepKickPitch = Math.min(0.62, wepKickPitch + kickPower * 0.28);
    wepKickSide = rand(-1, 1) * kickPower * 0.09;
    camPitch = clamp(camPitch - kickPower * 0.018, -0.38, 1.15);

    /* Spinning ejected shell casing */
    if (wIdx !== 9) ejectShellFX(wIdx);
  }

  /* Hook reload() to record exact duration, play cues & validate finite ammo */
  const _reloadGFX = reload;
  reload = () => {
    const w = P.weapon;
    if (!w || !WEAPONS[w] || reloading > 0) return;
    if (!Number.isFinite(save.ammo[w]) || save.ammo[w] <= 0) {
      save.ammo[w] = 0;
      banner('', 'Out of ammo — visit Gill & Son', '#ffb347', 1.3);
      return;
    }
    if (clip[w] >= MAG[w] || save.ammo[w] <= clip[w]) return;
    _reloadGFX();
    if (reloading > 0) {
      reloadDur = Math.max(0.35, reloading);
      reloadPhaseMagOut = false;
      reloadPhaseMagIn = false;
      reloadPhaseRack = false;
      Audio_.tone(280, 0.06, 0.14, 'square');
    }
  };

  /* Hook fireGun() and launch() so EVERY gun & launcher triggers flash, smoke, recoil & shells */
  const _fireGunGFX = fireGun;
  fireGun = () => {
    const i = P.weapon;
    if (i > 0 && WEAPONS[i]) {
      save.ammo[i] = Math.max(0, Math.floor(Number(save.ammo[i]) || 0));
      clip[i] = clamp(Math.floor(Number(clip[i]) || 0), 0, Math.min(MAG[i] || 1, save.ammo[i]));
    }
    const before = i > 0 ? save.ammo[i] : 0;
    _fireGunGFX();
    if (i > 0 && save.ammo[i] < before) {
      triggerShotFX(i);
    }
  };

  const _launchGFX = launch;
  launch = w => {
    _launchGFX(w);
    if (w && w.proj === 'rocket') {
      triggerShotFX(9);
      const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
      spawnBarrelSmoke(new T.Vector3(P.x - fx * 1.1, (P.y || 0) + 1.5, P.z - fz * 1.1), new T.Vector3(-fx, 0.25, -fz), 1.8);
    }
  };

  /* Hook updateHud so ammo readout is NEVER NaN/negative and displays crisp reload bar */
  const _updateHudGFX = updateHud;
  updateHud = dt => {
    _updateHudGFX(dt);
    const w = P.weapon;
    if (wpnEl && w > 0 && WEAPONS[w]) {
      const total = Math.max(0, Math.floor(Number(save.ammo[w]) || 0));
      const loaded = clamp(Math.floor(Number(clip[w]) || 0), 0, total);
      const reserve = Math.max(0, total - loaded);
      wpnEl.textContent = `${WEAPONS[w].name}  ${reloading > 0 ? 'RLD' : loaded} / ${reserve}`;
    }
    if (reloading > 0 && reloadDur > 0.05 && state === 'play') {
      reloadBar.style.display = 'block';
      reloadFill.style.width = `${Math.round(clamp(1 - reloading / reloadDur, 0, 1) * 100)}%`;
    } else {
      reloadBar.style.display = 'none';
    }
  };

  /* Per-frame gunplay VFX & recoil/reload animation updater */
  function stepGunFX(dt) {
    /* 1. Fade 3D muzzle flash + dynamic point light */
    if (flash3DT > 0) {
      flash3DT = Math.max(0, flash3DT - dt);
      const k = flash3DT / Math.max(0.01, flash3DDur);
      muzzleLight.intensity = k * flashPeak;
      flashCoreMat.opacity = k;
      flashOuterMat.opacity = k * 0.85;
      if (flash3DT <= 0) {
        flashGroup.visible = false;
        muzzleLight.intensity = 0;
      }
    }

    /* 2. Animate held weapon recoil & multi-phase reload pose */
    const m = P.mesh;
    if (m && m.model && m.arms && m.arms[1] && !P.car && state === 'play') {
      wepKick = Math.max(0, wepKick - dt * 5.8);
      wepKickPitch = Math.max(0, wepKickPitch - dt * 4.6);
      wepKickSide *= Math.exp(-dt * 14);

      if (reloading > 0 && reloadDur > 0.05) {
        const u = clamp(1 - reloading / reloadDur, 0, 1);

        /* Trigger tactical audio & magazine drop prop at exact animation beats */
        if (!reloadPhaseMagOut && u >= 0.16) {
          reloadPhaseMagOut = true;
          spawnDroppedMag();
          Audio_.noise(0.09, 0.22, 920);
        }
        if (!reloadPhaseMagIn && u >= 0.62) {
          reloadPhaseMagIn = true;
          Audio_.tone(520, 0.05, 0.18, 'triangle');
          Audio_.noise(0.06, 0.25, 2200);
        }
        if (!reloadPhaseRack && u >= 0.82) {
          reloadPhaseRack = true;
          Audio_.tone(340, 0.06, 0.2, 'sawtooth');
          Audio_.noise(0.09, 0.28, 1750);
        }

        /* Gun tilts downward/sideways -> fresh mag slap -> rack jerk -> smoothly back up */
        let tilt = 0, roll = 0, pushY = 0;
        if (u < 0.25) {
          const k = u / 0.25;
          tilt = lerp(0, 0.65, k);
          roll = lerp(0, 0.42, k);
          pushY = lerp(0, -0.09, k);
        } else if (u < 0.72) {
          const k = (u - 0.25) / 0.47;
          const slap = Math.sin(clamp((k - 0.65) / 0.35, 0, 1) * Math.PI) * 0.14;
          tilt = 0.65 - slap;
          roll = 0.42;
          pushY = -0.09 + slap * 0.4;
          /* Reach left arm across toward magwell */
          if (m.arms[0]) {
            m.arms[0].rotation.x = lerp(-0.5, -1.35, Math.sin(k * Math.PI));
            m.arms[0].rotation.z = lerp(0, 0.62, Math.sin(k * Math.PI));
          }
        } else {
          const k = (u - 0.72) / 0.28;
          const rack = Math.sin(clamp((k - 0.25) / 0.4, 0, 1) * Math.PI) * 0.16;
          tilt = lerp(0.65, 0, k) - rack;
          roll = lerp(0.42, 0, k);
          pushY = lerp(-0.09, 0, k);
        }
        m.model.position.set(0, -0.76 + pushY, 0.04);
        m.model.rotation.set(Math.PI / 2 + tilt, roll, 0);
        m.arms[1].rotation.x = -0.95 + tilt * 0.55;
      } else {
        /* Crisp recoil kickback + upward climb + smooth recovery */
        if (prevReloading > 0 && reloading <= 0 && reloadW === 0 && P.weapon > 0) {
          clip[P.weapon] = Math.min(MAG[P.weapon], Math.max(0, save.ammo[P.weapon] || 0));
        }
        m.model.position.set(wepKickSide, -0.76 - wepKick * 0.13, 0.04 + wepKick * 0.03);
        m.model.rotation.set(Math.PI / 2 - wepKickPitch * 0.9, wepKickSide * 1.4, 0);
        if (wepKick > 0.01 && !(typeof move !== 'undefined' && move.roll > 0)) {
          m.arms[1].rotation.x -= wepKickPitch * 0.42;
        }
      }
      prevReloading = reloading;
    }

    /* 3. Update curling gunsmoke wisps */
    for (let i = smokeWisps.length - 1; i >= 0; i--) {
      const s = smokeWisps[i];
      s.age += dt;
      if (s.age >= s.life) {
        scene.remove(s.m);
        s.m.material.dispose();
        smokeWisps.splice(i, 1);
        continue;
      }
      const u = s.age / s.life;
      s.m.position.x += s.vx * dt;
      s.m.position.y += s.vy * dt;
      s.m.position.z += s.vz * dt;
      s.vx *= Math.exp(-dt * 2.4);
      s.vz *= Math.exp(-dt * 2.4);
      s.m.scale.setScalar(s.m.scale.x + s.grow * dt);
      s.m.material.opacity = s.baseOp * (1 - u);
    }

    /* 4. Update dropped magazines */
    for (let i = droppedMags.length - 1; i >= 0; i--) {
      const q = droppedMags[i];
      q.t -= dt;
      if (q.t <= 0) { scene.remove(q.m); droppedMags.splice(i, 1); continue; }
      q.vy -= 18 * dt;
      q.m.position.x += q.vx * dt;
      q.m.position.y += q.vy * dt;
      q.m.position.z += q.vz * dt;
      if (q.m.position.y <= (P.y || 0) + 0.06) {
        q.m.position.y = (P.y || 0) + 0.06;
        if (q.vy < -1.5) { q.vy = -q.vy * 0.3; q.vx *= 0.6; q.vz *= 0.6; Audio_.tone(650, 0.03, 0.06, 'square'); }
        else { q.vy = 0; q.vx *= 0.85; q.vz *= 0.85; q.rx *= 0.8; q.ry *= 0.8; q.rz *= 0.8; }
      }
      q.m.rotation.x += q.rx * dt;
      q.m.rotation.y += q.ry * dt;
      q.m.rotation.z += q.rz * dt;
    }

    /* 5. Update spinning brass & shotgun shells */
    for (let i = fxShells.length - 1; i >= 0; i--) {
      const s = fxShells[i];
      s.t -= dt;
      if (s.t <= 0) { scene.remove(s.m); fxShells.splice(i, 1); continue; }
      s.vy -= 19 * dt;
      s.m.position.x += s.vx * dt;
      s.m.position.y += s.vy * dt;
      s.m.position.z += s.vz * dt;
      if (s.m.position.y <= (P.y || 0) + 0.03) {
        s.m.position.y = (P.y || 0) + 0.03;
        if (s.vy < -1.4) {
          /* the casing rings as it bounces: brass high, shotgun hulls a dull tap */
          if (s.vy < -2.2 && typeof SFX !== 'undefined') { const hull = s.m.material === hullMat, f = hull ? rand(500, 700) : rand(3400, 5200); SFX.osc(hull ? .05 : .045, hull ? .05 : .12, hull ? 'sine' : 'triangle', f, f * .98); if (!hull) SFX.osc(.025, .09, 'sine', f * 1.51, f * 1.5, 0, .01); }
          s.vy = -s.vy * 0.42; s.vx *= 0.68; s.vz *= 0.68;
        }
        else { s.vy = 0; s.vx *= 0.8; s.vz *= 0.8; s.rx *= 0.78; s.ry *= 0.78; s.rz *= 0.78; }
      }
      s.m.rotation.x += s.rx * dt;
      s.m.rotation.y += s.ry * dt;
      s.m.rotation.z += s.rz * dt;
    }
  }

  const _tickGFX = tick;
  tick = raw => {
    const dt = Math.min(0.05, Math.max(0.001, raw || 0.016));
    _tickGFX(raw);
    stepGunFX(dt);
  };

  window.__gunFX = {
    syncAmmo: syncAllWeaponAmmo,
    get smokeCount() { return smokeWisps.length; },
    get shellCount() { return fxShells.length; },
    get kick() { return wepKick; },
    onShot: f => shotHooks.push(f),
  };
}
