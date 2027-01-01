/* =================================================================
   GHOST AFTERLIFE & CALDER GENERAL HOSPITAL RECOVERY
   After dying: player separates into a light-blue see-through ghost
   that glides freely through walls, buildings, cars and people (with
   Q/C gentle vertical float, compass distance to Calder General, a
   sky beacon over the fallen body, and auto-admit when entering the
   hospital). Returning wakes Rook inside a real bed at Calder General
   Medical Centre with an animated ECG monitor overlay, bedside Lucia
   wave, full stabilization, discharge vest, and 3.5s grace shield.
   ================================================================= */
{
  const GHOST_COLOR = 0x8be2ff;
  const GHOST_EMISSIVE = 0x38bdf8;
  const GHOST_SPEED = 6.8;
  const GHOST_SPRINT = 11.2;

  /* Calder General Medical Centre bed (src/engine10.js:327) */
  const HOSP_BED_X = WX + 12;
  const HOSP_BED_Z = -52 + 30;        /* -22 */
  const HOSP_BED_MAT_Y = 0.96;        /* bed frame .7 + mattress .25 */
  const HOSP_AISLE_X = WX + 12;
  const HOSP_AISLE_Z = -25.4;         /* wide open central ward aisle north of bed */
  const HOSP_MAT_YAW = Math.PI;       /* head on pillow (+z), facing north (-z) */
  const HOSP_AUTO_ENTER_DIST = 15.5;

  /* DOM overlays: spectral vignette, white-blue wake fade, ghost HUD, and ER ECG wake-up monitor */
  const ghostFxEl = document.createElement('div');
  ghostFxEl.id = 'ghostFx';
  ghostFxEl.setAttribute('aria-hidden', 'true');
  document.body.appendChild(ghostFxEl);

  const ghostFadeEl = document.createElement('div');
  ghostFadeEl.id = 'ghostFade';
  ghostFadeEl.setAttribute('aria-hidden', 'true');
  document.body.appendChild(ghostFadeEl);

  const ghostUI = document.createElement('div');
  ghostUI.id = 'ghostUI';
  ghostUI.hidden = true;
  ghostUI.innerHTML = '<button id="ghostBackBtn" type="button">Return to Hospital</button>';
  document.body.appendChild(ghostUI);

  /* Dedicated floating ghost thumbstick (bottom-left) so players can roam anywhere on touch or desktop */
  const ghostStickEl = document.createElement('div');
  ghostStickEl.id = 'ghostStick';
  ghostStickEl.hidden = true;
  ghostStickEl.setAttribute('aria-label', 'Move ghost');
  const ghostKnobEl = document.createElement('i');
  ghostStickEl.appendChild(ghostKnobEl);
  document.body.appendChild(ghostStickEl);

  const erWakeUI = document.createElement('div');
  erWakeUI.id = 'erWakeUI';
  erWakeUI.hidden = true;
  erWakeUI.innerHTML =
    '<div class="erCard">' +
      '<div class="erTop">' +
        '<span class="erDot"></span>' +
        '<b>CALDER GENERAL · ER BAY 2</b>' +
        '<span class="erBpm" id="erBpm">0 BPM</span>' +
      '</div>' +
      '<svg class="erEcg" viewBox="0 0 280 54" aria-hidden="true">' +
        '<path id="erTrace" d="M0,30 L48,30 L58,30 L64,22 L70,38 L78,6 L87,48 L95,24 L103,30 L146,30 L156,30 L162,22 L168,38 L176,6 L185,48 L193,24 L201,30 L280,30" />' +
      '</svg>' +
      '<div class="erBot">' +
        '<span id="erStatus">Stabilizing vitals…</span>' +
        '<span id="erSkip" class="erSkip"></span>' +
      '</div>' +
    '</div>';
  document.body.appendChild(erWakeUI);

  const ghostBtn = $('ghostBackBtn');
  const ghostArrowEl = $('ghostArrow');
  const ghostDistEl = $('ghostDist');
  const ghostTimerEl = $('ghostTimer');
  const erBpmEl = $('erBpm');
  const erStatusEl = $('erStatus');
  const erSkipEl = $('erSkip');

  /* spectral light (managed by pipeline.js Virtual Light Director) + floating cyan ectoplasm motes */
  const ghostLight = new T.PointLight(0x7fd8ff, 0, 10, 1.4);
  scene.add(ghostLight);

  const ghostMoteTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    rg.addColorStop(0, 'rgba(200,244,255,0.95)');
    rg.addColorStop(0.45, 'rgba(92,205,255,0.55)');
    rg.addColorStop(1, 'rgba(56,189,248,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 64, 64);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  })();

  const erHaloTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    rg.addColorStop(0, 'rgba(180,255,220,0.85)');
    rg.addColorStop(0.45, 'rgba(90,235,175,0.38)');
    rg.addColorStop(1, 'rgba(40,200,140,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 64, 64);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  })();

  const erHalo = new T.Sprite(new T.SpriteMaterial({
    map: erHaloTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: T.AdditiveBlending,
  }));
  erHalo.scale.setScalar(5.8);
  erHalo.visible = false;
  erHalo.position.set(HOSP_BED_X, 2.2, HOSP_BED_Z);
  scene.add(erHalo);

  const ghostMotes = Array.from({ length: 8 }, (_, i) => {
    const s = new T.Sprite(new T.SpriteMaterial({
      map: ghostMoteTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }));
    s.visible = false;
    s.scale.setScalar(0.28 + (i % 3) * 0.11);
    scene.add(s);
    return { s, phase: (i / 8) * Math.PI * 2, rad: 0.42 + (i % 3) * 0.18, spd: 0.45 + (i % 4) * 0.14 };
  });

  /* glowing ring beneath the gliding ghost itself */
  const ghostFootRing = new T.Mesh(
    new T.RingGeometry(0.48, 0.72, 28).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0x8be2ff,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
    })
  );
  ghostFootRing.visible = false;
  ghostFootRing.renderOrder = 9;
  ghostFootRing.frustumCulled = false;
  ghostFootRing.userData.noStream = true;
  ghostFootRing.userData.dyn = true;
  scene.add(ghostFootRing);

  /* shared translucent light-blue ghost material */
  const ghostMat = new T.MeshStandardMaterial({
    color: GHOST_COLOR,
    emissive: GHOST_EMISSIVE,
    emissiveIntensity: 0.72,
    roughness: 0.2,
    metalness: 0.05,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    side: T.DoubleSide,
  });

  const savedMats = new WeakMap();
  let ghostPhase = 'none'; /* 'none' | 'collapse' | 'ghost' | 'transition' | 'wakeup' */
  let ghostT = 0;
  let ghostVelX = 0, ghostVelZ = 0, ghostAltOff = 0.34;
  let ghostFallen = null;
  let ghostRing = null;
  let ghostBeacon = null;
  let ghostLastYaw = 0;
  let ghostHudT = 0;
  let wakeBeepStage = 0;
  let hospGrace = 0;
  let wakeCamStart = new T.Vector3();
  let wakeCamStartLook = new T.Vector3();
  let wakeCamCur = new T.Vector3();
  let wakeCamTarget = new T.Vector3();
  let wakeFromPos = { x: HOSP_BED_X, z: HOSP_BED_Z };

  const callResetPlayerPose = () => {
    if (typeof window.__resetPlayerPose === 'function') {
      window.__resetPlayerPose();
      return;
    }
    const m = P.mesh;
    if (!m) return;
    if (m.parent !== scene) scene.add(m);
    m.matrixAutoUpdate = true;
    m.scale.set(1, 1, 1);
    m.rotation.order = 'XYZ';
    m.rotation.set(0, P.yaw || 0, 0);
    m.quaternion.setFromEuler(m.rotation);
    if (m.arms) for (const a of m.arms) if (a) a.rotation.set(0, 0, 0);
    if (m.legs) for (const l of m.legs) if (l) l.rotation.set(0, 0, 0);
    m.position.set(P.x || 0, P.y || 0, P.z || 0);
    m.visible = true;
  };

  const syncGlobalFlag = () => {
    window.__ghostActive = ghostPhase === 'ghost' || ghostPhase === 'transition';
    window.__ghostMode = ghostPhase;
    window.__hospGrace = hospGrace;
    document.body.classList.toggle('ghost-mode', ghostPhase === 'ghost' || ghostPhase === 'transition');
    document.body.classList.toggle('ghost-wake', ghostPhase === 'wakeup');
  };

  /* swap every mesh material on P.mesh to the light-blue translucent ghost shader safely */
  function applyGhostLook(on) {
    const root = P.mesh;
    if (!root) return;
    if (root.parent !== scene) scene.add(root);
    root.matrixAutoUpdate = true;
    root.scale.set(1, 1, 1);
    root.frustumCulled = false;

    const allowShadow = typeof save === 'undefined' || save.vfxQ !== 'low';
    root.traverse(o => {
      if (!o.isMesh) return;
      o.frustumCulled = false;
      if (o === root.gun) {
        o.visible = false;   /* the weapon model is the held gun; this old box stays hidden */
        return;
      }
      if (on) {
        if (!savedMats.has(o) && o.material !== ghostMat) savedMats.set(o, o.material);
        o.material = ghostMat;
        o.visible = true;
        o.castShadow = false;
        o.receiveShadow = false;
        o.renderOrder = 10;
      } else {
        if (savedMats.has(o)) {
          o.material = savedMats.get(o);
          savedMats.delete(o);
        }
        o.visible = true;
        o.castShadow = allowShadow;
        o.renderOrder = 0;
        if (o.material && !Array.isArray(o.material) && o.material !== ghostMat && o.material.opacity === 0) {
          o.material.opacity = 1;
        }
      }
    });
    root.visible = true;
    if (root.gun) root.gun.visible = false;
    if (root.model) root.model.visible = !on && P.weapon > 0 && !P.car && ghostPhase !== 'wakeup';
  }

  /* build a still fallen copy of Rook's body + soft sky beacon at the death site */
  function spawnFallenBody(x, y, z, yaw) {
    clearFallenBody();
    const g = new T.Group();
    const wasVis = P.mesh.visible;
    const gunWas = P.mesh.gun ? P.mesh.gun.visible : false;
    P.mesh.visible = true;
    if (P.mesh.gun) P.mesh.gun.visible = false;
    P.mesh.traverse(o => { if (o.isMesh && o !== P.mesh.gun) o.visible = true; });
    const clone = P.mesh.clone(true);
    P.mesh.visible = wasVis;
    if (P.mesh.gun) P.mesh.gun.visible = gunWas;

    clone.traverse(o => {
      if (o.isMesh && o.visible) {
        if (Array.isArray(o.material)) {
          o.material = o.material.map(mm => {
            const c = mm.clone();
            c.transparent = true;
            c.opacity = 0.85;
            return c;
          });
        } else if (o.material) {
          const cm_ = o.material.clone();
          cm_.transparent = true;
          cm_.opacity = 0.85;
          o.material = cm_;
        }
        o.castShadow = false;
        o.frustumCulled = false;
      }
    });
    clone.position.set(0, 0.24, 0);
    clone.rotation.order = 'XYZ';
    clone.rotation.set(-Math.PI / 2, yaw, 0);
    g.add(clone);
    g.position.set(x, Math.max(0, y), z);
    scene.add(g);
    ghostFallen = g;

    const ring = new T.Mesh(
      new T.RingGeometry(0.65, 1.08, 32).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: 0.48, depthWrite: false, side: T.DoubleSide })
    );
    ring.position.set(x, Math.max(0.06, y + 0.06), z);
    scene.add(ring);
    ghostRing = ring;

    const beacon = new T.Mesh(
      new T.CylinderGeometry(0.18, 0.55, 22, 16, 1, true),
      new T.MeshBasicMaterial({
        color: 0x62d2ff,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
      })
    );
    beacon.position.set(x, Math.max(0, y) + 11, z);
    scene.add(beacon);
    ghostBeacon = beacon;
  }

  function disposeMat(mat) {
    if (!mat || mat === ghostMat) return;
    if (Array.isArray(mat)) { for (const m of mat) if (m && m !== ghostMat && m.dispose) m.dispose(); return; }
    if (mat.dispose) mat.dispose();
  }

  function clearFallenBody() {
    if (ghostFallen) {
      ghostFallen.traverse(o => { if (o.isMesh) disposeMat(o.material); });
      scene.remove(ghostFallen);
      ghostFallen = null;
    }
    if (ghostRing) {
      ghostRing.geometry.dispose();
      disposeMat(ghostRing.material);
      scene.remove(ghostRing);
      ghostRing = null;
    }
    if (ghostBeacon) {
      ghostBeacon.geometry.dispose();
      disposeMat(ghostBeacon.material);
      scene.remove(ghostBeacon);
      ghostBeacon = null;
    }
  }

  /* ethereal audio helpers */
  function playGhostEnterSfx() {
    Audio_.tone(220, 0.9, 0.14, 'sine');
    setTimeout(() => Audio_.tone(330, 1.1, 0.12, 'sine'), 120);
    setTimeout(() => Audio_.tone(495, 1.4, 0.1, 'triangle'), 280);
    Audio_.noise(0.8, 0.1, 650);
  }

  function playEcgBeep(pitch = 1020) {
    Audio_.tone(pitch, 0.11, 0.12, 'sine');
  }

  function distanceToHospital() {
    return Math.hypot((P.x || 0) - HOSP_BED_X, (P.z || 0) - HOSP_BED_Z);
  }

  function updateGhostHud() {
    const d = Math.round(distanceToHospital());
    if (ghostDistEl) ghostDistEl.textContent = d < 28 ? 'Calder General · Entrance' : `Calder General · ${d} m`;
    const mins = Math.floor(ghostT / 60);
    const secs = String(Math.floor(ghostT % 60)).padStart(2, '0');
    if (ghostTimerEl) ghostTimerEl.textContent = `${mins}:${secs}`;
    if (ghostArrowEl) {
      const toHosp = Math.atan2(HOSP_BED_X - (P.x || 0), HOSP_BED_Z - (P.z || 0));
      const relDeg = ((-toHosp + (camYaw || 0)) * 180) / Math.PI;
      ghostArrowEl.style.transform = `rotate(${relDeg.toFixed(1)}deg)`;
    }
  }

  /* transition from brief collapse into full see-through Ghost mode */
  function enterGhostState() {
    ghostPhase = 'ghost';
    ghostT = 0;
    ghostHudT = 0;
    ghostVelX = ghostVelZ = 0;
    ghostAltOff = 0.34;
    firing = false;
    aimHeld = false;
    if (typeof aimAmt !== 'undefined') aimAmt = 0;
    if (typeof window.__clearPlayerRagdoll === 'function') window.__clearPlayerRagdoll();
    if (P.mesh && P.mesh.gun) P.mesh.gun.visible = false;
    if (typeof release15 === 'function') release15(true);
    if (typeof endLuciaAct === 'function') endLuciaAct();
    if (P.car) { P.car.driver = null; P.car = null; }
    if (P.ride) P.ride = null;
    if (typeof swim !== 'undefined') swim.on = false;
    if (typeof ctxBtn !== 'undefined') ctxBtn.hidden = true;
    if (typeof ctxNow !== 'undefined') ctxNow = null;
    if (typeof bar15 !== 'undefined') bar15.hidden = true;
    if (typeof edit14 !== 'undefined') edit14.hidden = true;
    if (typeof decoBtn !== 'undefined') decoBtn.hidden = true;

    const deathY = Number.isFinite(P.y) ? Math.max(0, Math.min(P.y, 18)) : 0;
    spawnFallenBody(P.x, deathY, P.z, P.yaw || 0);
    applyGhostLook(true);
    ghostLastYaw = P.yaw || 0;
    ghostAltOff = deathY + 0.34;
    P.y = ghostAltOff;
    P.vy = 0;
    P.mesh.visible = true;
    P.mesh.rotation.order = 'XYZ';
    P.mesh.rotation.set(0, P.yaw || 0, 0);
    P.mesh.position.set(P.x, P.y, P.z);
    for (const l of P.mesh.legs) l.rotation.set(0, 0, 0);
    for (const a of P.mesh.arms) a.rotation.set(0, 0, 0);

    setWanted(0);
    clearCops();
    shopArmed = false;
    ghostUI.hidden = false;
    ghostStickEl.hidden = false;
    erWakeUI.hidden = true;
    ghostLight.intensity = 1.6;
    ghostFootRing.visible = true;
    ghostMotes.forEach(m => { m.s.visible = true; });
    updateGhostHud();
    syncGlobalFlag();
    playGhostEnterSfx();
  }

  /* called when player clicks "Return to Hospital", presses Enter/E/Space, or glides to the ER */
  function triggerHospitalReturn() {
    if (ghostPhase !== 'ghost') return;
    ghostPhase = 'transition';
    ghostT = 0;
    ghostUI.hidden = true;
    ghostStickEl.hidden = true;
    stick.x = stick.y = 0;
    ghostKnobEl.style.transform = '';
    firing = false;
    syncGlobalFlag();
    ghostFadeEl.classList.add('on');
    Audio_.tone(392, 0.35, 0.1, 'sine');
    setTimeout(() => Audio_.tone(523, 0.45, 0.1, 'sine'), 120);
  }

  /* finish transition, restore living body on Calder General bed, begin wake-up cutscene */
  function startHospitalWakeUp() {
    clearFallenBody();
    applyGhostLook(false);
    ghostLight.intensity = 0;
    ghostFootRing.visible = false;
    ghostMotes.forEach(m => { m.s.visible = false; m.s.material.opacity = 0; });
    if (typeof window.__clearPlayerRagdoll === 'function') window.__clearPlayerRagdoll();

    /* clear fee & reset vitals safely so player never re-dies in bed */
    const fee = Math.min(save.money, 150);
    if (fee > 0) cash(-fee);
    P.hp = MAX_HP;
    P.armor = Math.max(P.armor || 0, 25);
    if (typeof save.food === 'number' && save.food < 65) save.food = 65;
    if (typeof hungerSaid !== 'undefined') hungerSaid = 0;
    setWanted(0);
    clearCops();
    shopArmed = false;
    firing = false;
    aimHeld = false;
    if (typeof aimAmt !== 'undefined') aimAmt = 0;
    if (typeof swim !== 'undefined') swim.on = false;
    if (typeof move !== 'undefined') { move.stamina = 1; move.tired = false; move.roll = 0; }
    hospGrace = 3.5;

    /* make sure Lucia waits warmly near the hospital bed if hired */
    if (mate && !mate.ride) {
      mate.order = 'follow';
      mate.x = HOSP_BED_X - 2.3;
      mate.z = HOSP_BED_Z - 1.5;
      mate.y = 0;
      mate.yaw = Math.atan2(HOSP_BED_X - mate.x, HOSP_BED_Z - mate.z);
      mate.down = 0;
      mate.hp = 100;
      if (mate.mesh) {
        mate.mesh.visible = true;
        mate.mesh.position.set(mate.x, 0, mate.z);
        mate.mesh.rotation.set(0, mate.yaw, 0);
      }
    }

    /* place Rook flat on the Calder General hospital bed */
    P.car = null;
    P.ride = null;
    P.x = HOSP_BED_X;
    P.z = HOSP_BED_Z + 0.1;
    P.y = HOSP_BED_MAT_Y;
    P.vy = 0;
    P.yaw = HOSP_MAT_YAW;
    P.mesh.visible = true;
    P.mesh.scale.set(1, 1, 1);
    P.mesh.matrixAutoUpdate = true;
    P.mesh.position.set(P.x, P.y, P.z);
    P.mesh.rotation.order = 'XYZ';
    P.mesh.rotation.set(-Math.PI / 2, HOSP_MAT_YAW, 0);
    if (P.mesh.gun) P.mesh.gun.visible = false;
    for (const l of P.mesh.legs) l.rotation.set(0, 0, 0);
    for (const a of P.mesh.arms) a.rotation.set(0, 0, 0);

    erHalo.visible = true;
    erHalo.material.opacity = 0.42;
    erWakeUI.hidden = false;
    if (erBpmEl) erBpmEl.textContent = '54 BPM';
    if (erStatusEl) erStatusEl.textContent = 'Stabilizing vitals…';
    if (erSkipEl) erSkipEl.textContent = '';

    camYaw = HOSP_MAT_YAW;
    camPitch = 0.24;
    lookIdle = 0;
    wakeFromPos = { x: P.x, z: P.z };
    wakeCamStart.set(HOSP_BED_X + 2.8, 2.35, HOSP_BED_Z - 2.6);
    wakeCamStartLook.set(HOSP_BED_X, 1.15, HOSP_BED_Z + 0.4);
    camera.position.copy(wakeCamStart);
    camera.lookAt(wakeCamStartLook);

    ghostPhase = 'wakeup';
    ghostT = 0;
    wakeBeepStage = 0;
    state = 'down';
    downT = 1e6;
    syncGlobalFlag();

    requestAnimationFrame(() => ghostFadeEl.classList.remove('on'));
    playEcgBeep(980);
    banner(
      'Calder General',
      fee > 0 ? `Discharged from ER · Medical bill $${fee} · Vest issued` : 'Discharged from ER · Treated free · Vest issued',
      '#8ff0a4',
      3.0
    );
  }

  /* finish wake-up cleanly and hand full control back to the player */
  function finishHospitalWakeUp() {
    ghostPhase = 'none';
    ghostT = 0;
    erHalo.visible = false;
    erHalo.material.opacity = 0;
    erWakeUI.hidden = true;
    if (typeof window.__clearPlayerRagdoll === 'function') window.__clearPlayerRagdoll();

    P.car = null;
    P.ride = null;
    P.x = HOSP_AISLE_X;
    P.z = HOSP_AISLE_Z;
    P.y = 0;
    P.vy = 0;
    P.yaw = HOSP_MAT_YAW;
    P.hp = MAX_HP;
    hospGrace = Math.max(hospGrace, 3.0);
    applyGhostLook(false);
    state = 'play';
    downT = 0;
    camYaw = HOSP_MAT_YAW;
    camPitch = 0.2;
    lookIdle = 0;
    callResetPlayerPose();
    if (typeof puff === 'function') puff('smoke', P.x, 0.3, P.z, 5, 1.2, 0.22, 0.45);
    syncGlobalFlag();
    scrollMap();
    if (mate && !mate.ride && mate.mesh) {
      if (mate.mesh.arms) {
        mate.mesh.arms[0].rotation.set(0, 0, 0);
        mate.mesh.arms[1].rotation.set(0, 0, 0);
      }
      say('Lucia', 'Thank goodness you are awake. You are safe now.');
    }
  }

  ghostBtn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); triggerHospitalReturn(); });
  ghostBtn.addEventListener('pointerdown', e => { e.stopPropagation(); });

  /* Dedicated ghost thumbstick drag handler (works reliably on touch, tablet & desktop!) */
  let gsPtr = null;
  const gsUpdate = (e) => {
    if (!gsPtr || e.pointerId !== gsPtr.id) return;
    const dx = (e.clientX - gsPtr.cx) / gsPtr.r;
    const dy = (e.clientY - gsPtr.cy) / gsPtr.r;
    const l = Math.max(1, Math.hypot(dx, dy));
    stick.x = dx / l;
    stick.y = dy / l;
    ghostKnobEl.style.transform = `translate(${(stick.x * gsPtr.max).toFixed(1)}px, ${(stick.y * gsPtr.max).toFixed(1)}px)`;
  };
  const gsEnd = (e) => {
    if (!gsPtr || e.pointerId !== gsPtr.id) return;
    gsPtr = null;
    stick.x = stick.y = 0;
    ghostKnobEl.style.transform = '';
  };
  ghostStickEl.addEventListener('pointerdown', e => {
    if (ghostPhase !== 'ghost') return;
    e.preventDefault();
    e.stopPropagation();
    const rect = ghostStickEl.getBoundingClientRect();
    gsPtr = { id: e.pointerId, cx: rect.left + rect.width / 2, cy: rect.top + rect.height / 2, r: Math.max(28, rect.width * 0.4), max: rect.width * 0.28 };
    try { ghostStickEl.setPointerCapture(e.pointerId); } catch (_) {}
    gsUpdate(e);
  });
  ghostStickEl.addEventListener('pointermove', gsUpdate);
  ghostStickEl.addEventListener('pointerup', gsEnd);
  ghostStickEl.addEventListener('pointercancel', gsEnd);

  /* Mouse + touch drag camera look while floating as a ghost */
  let gDrag = null;
  canvas.addEventListener('pointerdown', e => {
    if (ghostPhase !== 'ghost') return;
    if (gDrag) return;
    gDrag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  addEventListener('pointermove', e => {
    if (ghostPhase !== 'ghost' || !gDrag || e.pointerId !== gDrag.id) return;
    look((e.clientX - gDrag.x) * 1.6, (e.clientY - gDrag.y) * 1.6);
    gDrag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  const endGDrag = e => { if (gDrag && e.pointerId === gDrag.id) gDrag = null; };
  addEventListener('pointerup', endGDrag);
  addEventListener('pointercancel', endGDrag);

  /* allow keyboard Enter / E / Space to return to hospital while ghosting */
  const _actionG = action;
  action = code => {
    if (ghostPhase === 'ghost') {
      if (code === 'Enter' || code === 'KeyE' || code === 'Space') {
        triggerHospitalReturn();
        return;
      }
      if (code === 'KeyP' || code === 'Escape') {
        setPause(false);
        return;
      }
      return;
    }
    if (ghostPhase === 'collapse' || ghostPhase === 'transition' || ghostPhase === 'wakeup') {
      if (ghostPhase === 'wakeup' && ghostT > 1.2 && (code === 'Enter' || code === 'Space' || code === 'KeyE')) {
        finishHospitalWakeUp();
      }
      return;
    }
    _actionG(code);
  };

  /* hard-block every interaction API while in ghost or wake-up mode, plus protect post-ER grace */
  const _hurtG = hurt;
  hurt = n => {
    if (ghostPhase !== 'none' || hospGrace > 0) return;
    _hurtG(n);
  };

  const _attackG = attack;
  attack = () => {
    if (ghostPhase !== 'none') return;
    _attackG();
  };

  const _enterCarG = enterCar;
  enterCar = c => {
    if (ghostPhase !== 'none') return;
    _enterCarG(c);
  };

  const _openShopG = openShop;
  openShop = (...a) => {
    if (ghostPhase !== 'none') return;
    _openShopG(...a);
  };

  const _openPhoneG = openPhone;
  openPhone = () => {
    if (ghostPhase !== 'none') return;
    _openPhoneG();
  };

  const _updateContextG = updateContext;
  updateContext = () => {
    if (ghostPhase !== 'none') {
      ctxNow = null;
      if (typeof ctxBtn !== 'undefined') ctxBtn.hidden = true;
      return;
    }
    _updateContextG();
  };

  /* override down() so dying ('wasted') triggers the ghost afterlife from ANY state safely */
  const _downG = down;
  down = kind => {
    if (kind !== 'wasted') return _downG(kind);
    if (ghostPhase !== 'none' || state !== 'play') return;
    if (typeof window.__clearPlayerRagdoll === 'function') window.__clearPlayerRagdoll();
    if (P.car) { P.car.driver = null; P.car = null; }
    if (P.ride) P.ride = null;
    if (typeof swim !== 'undefined') swim.on = false;
    if (typeof release15 === 'function') release15(true);
    if (typeof endLuciaAct === 'function') endLuciaAct();
    state = 'down';
    downT = 1e6;
    P.hp = 0;
    P.vy = 0;
    P.downKind = 'wasted';
    firing = false;
    aimHeld = false;
    if (typeof aimAmt !== 'undefined') aimAmt = 0;
    if (P.mesh) {
      P.mesh.visible = true;
      P.mesh.scale.set(1, 1, 1);
      P.mesh.rotation.order = 'XYZ';
    }
    failMission('You went down', true);
    ghostPhase = 'collapse';
    ghostT = 0;
    syncGlobalFlag();
    Audio_.tone(440, 1.35, 0.12, 'sine');
    banner('Flatlined', 'Your spirit is leaving your body…', '#8be2ff', 2.2);
  };

  /* also intercept respawn() cleanly if anything calls it directly */
  const _respawnG = respawn;
  respawn = () => {
    if (P.downKind === 'wasted' && ghostPhase !== 'none') {
      if (ghostPhase === 'ghost') triggerHospitalReturn();
      return;
    }
    ghostPhase = 'none';
    ghostUI.hidden = true;
    ghostStickEl.hidden = true;
    stick.x = stick.y = 0;
    ghostKnobEl.style.transform = '';
    erWakeUI.hidden = true;
    erHalo.visible = false;
    ghostFootRing.visible = false;
    clearFallenBody();
    applyGhostLook(false);
    ghostLight.intensity = 0;
    ghostMotes.forEach(m => { m.s.visible = false; });
    hospGrace = 2.5;
    syncGlobalFlag();
    _respawnG();
    callResetPlayerPose();
  };

  /* noclip smooth floating movement for the ghost (walks right through walls, cars, fences, water & people!) */
  function stepGhostMovement(dt) {
    const ix = clamp((keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x, -1, 1);
    const iy = clamp((keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y, -1, 1);
    const len = Math.min(1, Math.hypot(ix, iy));

    const sprinting = !!(keys.ShiftLeft || keys.ShiftRight || len > 0.92);
    const maxSpd = sprinting ? GHOST_SPRINT : GHOST_SPEED;

    let wishX = 0, wishZ = 0;
    if (len > 0.1) {
      const a = camYaw + Math.atan2(-ix, iy);
      wishX = Math.sin(a) * len * maxSpd;
      wishZ = Math.cos(a) * len * maxSpd;
    }

    const blend = Math.min(1, dt * 4.5);
    ghostVelX = lerp(ghostVelX, wishX, blend);
    ghostVelZ = lerp(ghostVelZ, wishZ, blend);

    P.x += ghostVelX * dt;
    P.z += ghostVelZ * dt;

    /* gentle vertical float up/down with Q / C */
    const vert = (keys.KeyQ ? 1 : 0) - (keys.KeyC ? 1 : 0);
    if (vert) ghostAltOff = clamp(ghostAltOff + vert * 5.2 * dt, 0.34, 18);

    const limX = (typeof X1 !== 'undefined' ? X1 : 1200) - 20;
    const limZ = (typeof EDGE !== 'undefined' ? EDGE : 600) + 180;
    P.x = clamp(P.x, -limX, limX);
    P.z = clamp(P.z, -limZ, limZ);

    const spd = Math.hypot(ghostVelX, ghostVelZ);
    if (spd > 0.25) {
      const targetYaw = Math.atan2(ghostVelX, ghostVelZ);
      ghostLastYaw += angDiff(targetYaw, ghostLastYaw) * Math.min(1, dt * 6.5);
    }
    P.yaw = ghostLastYaw;

    const bob = Math.sin(ghostT * 2.4) * 0.12;
    const hoverY = ghostAltOff + bob;
    P.y = hoverY;
    P.mesh.visible = true;
    P.mesh.scale.set(1, 1, 1);
    P.mesh.position.set(P.x, hoverY, P.z);
    P.mesh.rotation.order = 'YXZ';
    const lean = clamp(spd / GHOST_SPRINT, 0, 1) * 0.22;
    const sway = Math.sin(ghostT * 1.8) * 0.04;
    P.mesh.rotation.set(lean, P.yaw, sway);

    const drift = Math.sin(ghostT * 2.2) * 0.14;
    const trail = clamp(spd / GHOST_SPEED, 0, 1);
    P.mesh.legs[0].rotation.x = 0.22 * trail + drift * 0.45;
    P.mesh.legs[1].rotation.x = 0.18 * trail - drift * 0.45;
    P.mesh.arms[0].rotation.x = 0.16 * trail - drift * 0.55;
    P.mesh.arms[1].rotation.x = 0.16 * trail + drift * 0.55;
    P.mesh.arms[0].rotation.z = -0.18 - Math.abs(drift) * 0.18;
    P.mesh.arms[1].rotation.z = 0.18 + Math.abs(drift) * 0.18;

    ghostMat.opacity = 0.4 + Math.sin(ghostT * 2.6) * 0.07;
    ghostMat.emissiveIntensity = 0.68 + Math.sin(ghostT * 3.1) * 0.14;

    ghostLight.position.set(P.x, hoverY + 1.35, P.z);
    ghostFootRing.position.set(P.x, Math.max(0.08, hoverY - 0.18), P.z);
    const frPulse = 1 + Math.sin(ghostT * 3.2) * 0.1;
    ghostFootRing.scale.set(frPulse, frPulse, 1);
    ghostFootRing.material.opacity = 0.34 + Math.sin(ghostT * 2.6) * 0.12;

    for (const q of ghostMotes) {
      q.phase += dt * q.spd;
      const my = (q.phase * 0.4) % 1.9;
      q.s.position.set(
        P.x + Math.cos(q.phase * 1.7) * q.rad,
        hoverY + 0.15 + my,
        P.z + Math.sin(q.phase * 1.7) * q.rad
      );
      q.s.material.opacity = Math.sin((my / 1.9) * Math.PI) * 0.65;
    }

    if (ghostRing) {
      const pulse = 1 + Math.sin(ghostT * 2.4) * 0.08;
      ghostRing.scale.set(pulse, pulse, 1);
      ghostRing.material.opacity = 0.28 + Math.sin(ghostT * 2.0) * 0.14;
    }
    if (ghostBeacon) {
      ghostBeacon.material.opacity = 0.11 + Math.sin(ghostT * 1.9) * 0.05;
    }

    ghostHudT += dt;
    if (ghostHudT >= 0.15) {
      ghostHudT = 0;
      updateGhostHud();
    }

    /* gliding straight into Calder General ER admits you automatically */
    if (ghostT > 1.2 && distanceToHospital() < HOSP_AUTO_ENTER_DIST) {
      triggerHospitalReturn();
    }
  }

  /* smooth 3.4s hospital bed wake-up animation with ECG monitor & Lucia bedside wave */
  function stepHospitalWakeUp(dt) {
    ghostT += dt;
    P.car = null;
    if (wakeBeepStage === 0 && ghostT > 0.85) { wakeBeepStage = 1; playEcgBeep(1010); }
    if (wakeBeepStage === 1 && ghostT > 1.75) { wakeBeepStage = 2; playEcgBeep(1040); }
    if (wakeBeepStage === 2 && ghostT > 2.6) { wakeBeepStage = 3; playEcgBeep(1080); }

    /* live ER heart-rate monitor readout */
    if (erBpmEl) {
      const bpm = ghostT < 1.0 ? 54 : ghostT < 2.0 ? 68 : ghostT < 2.8 ? 78 : 84;
      erBpmEl.textContent = `${bpm} BPM`;
    }
    if (erStatusEl) {
      erStatusEl.textContent = ghostT < 1.15 ? 'Stabilizing vitals…' : ghostT < 2.3 ? 'Consciousness returning…' : 'STABILIZED · Discharging';
    }
    if (erSkipEl && ghostT > 1.2) {
      erSkipEl.textContent = TOUCH ? 'Move stick to get up' : 'Press Enter to get up';
    }
    erHalo.material.opacity = 0.28 + Math.sin(ghostT * 4.2) * 0.12;

    /* Lucia warmly waves beside the bed */
    if (mate && !mate.ride && mate.mesh && mate.mesh.arms) {
      mate.mesh.arms[1].rotation.set(-1.35 + Math.sin(ghostT * 5.2) * 0.25, 0, 0.45);
    }

    const [al, ar] = P.mesh.arms, [ll, lr] = P.mesh.legs;
    P.mesh.visible = true;
    P.mesh.rotation.order = 'XYZ';

    if (ghostT < 1.15) {
      const breath = Math.sin(ghostT * 2.6) * 0.025;
      P.x = wakeFromPos.x;
      P.z = wakeFromPos.z;
      P.y = HOSP_BED_MAT_Y + breath;
      P.yaw = HOSP_MAT_YAW;
      P.mesh.position.set(P.x, P.y, P.z);
      P.mesh.rotation.set(-Math.PI / 2, HOSP_MAT_YAW, 0);
      al.rotation.set(-0.15, 0, -0.08);
      ar.rotation.set(-0.15, 0, 0.08);
      ll.rotation.set(0, 0, 0);
      lr.rotation.set(0, 0, 0);
    } else if (ghostT < 2.25) {
      const k = smooth14(clamp((ghostT - 1.15) / 1.1, 0, 1));
      P.x = wakeFromPos.x;
      P.z = lerp(wakeFromPos.z, HOSP_BED_Z - 0.55, k);
      P.y = lerp(HOSP_BED_MAT_Y, 0.72, k);
      P.yaw = HOSP_MAT_YAW;
      P.mesh.position.set(P.x, P.y, P.z);
      P.mesh.rotation.set(lerp(-Math.PI / 2, 0, k), HOSP_MAT_YAW, 0);
      ll.rotation.set(lerp(0, -1.35, k), 0, 0);
      lr.rotation.set(lerp(0, -1.35, k), 0, 0);
      al.rotation.set(lerp(-0.15, -0.45, k), 0, -0.1);
      ar.rotation.set(lerp(-0.15, -0.45, k), 0, 0.1);
    } else if (ghostT < 3.4) {
      const k = smooth14(clamp((ghostT - 2.25) / 1.15, 0, 1));
      P.x = lerp(wakeFromPos.x, HOSP_AISLE_X, k);
      P.z = lerp(HOSP_BED_Z - 0.55, HOSP_AISLE_Z, k);
      P.y = lerp(0.72, 0, k);
      P.yaw = HOSP_MAT_YAW;
      P.mesh.position.set(P.x, P.y, P.z);
      P.mesh.rotation.set(Math.sin(k * Math.PI) * 0.16, HOSP_MAT_YAW, 0);
      ll.rotation.set(lerp(-1.35, 0, k), 0, 0);
      lr.rotation.set(lerp(-1.35, 0, k), 0, 0);
      al.rotation.set(lerp(-0.45, 0, k), 0, 0);
      ar.rotation.set(lerp(-0.45, 0, k), 0, 0);
    } else {
      finishHospitalWakeUp();
      return;
    }

    if (ghostT > 1.25 && Math.hypot(stick.x, stick.y) > 0.55) {
      finishHospitalWakeUp();
    }
  }

  /* hook camera for ghost ethereal drift + hospital bed wake-up rotating cutscene */
  const _updateCameraG = updateCamera;
  updateCamera = dt => {
    _updateCameraG(dt);
    if (ghostPhase === 'ghost') {
      const targetFov = 72;
      if (Math.abs(camera.fov - targetFov) > 0.1) {
        camera.fov = lerp(camera.fov, targetFov, Math.min(1, dt * 3));
        camera.updateProjectionMatrix();
      }
      return;
    }
    if (ghostPhase === 'wakeup') {
      const u = clamp(ghostT / 3.4, 0, 1);
      const ease = smooth14(u);
      const ang = HOSP_MAT_YAW + lerp(1.15, 0, ease);
      const rad = lerp(3.4, 4.4, ease);
      const h = lerp(2.25, 2.5, ease);
      wakeCamCur.set(
        HOSP_BED_X + Math.sin(ang) * rad,
        h,
        lerp(HOSP_BED_Z, HOSP_AISLE_Z, ease) + Math.cos(ang) * rad
      );
      wakeCamTarget.set(
        P.x,
        lerp(1.1, 1.35, ease),
        lerp(HOSP_BED_Z + 0.35, HOSP_AISLE_Z - 0.5, ease)
      );
      camera.position.lerp(wakeCamCur, Math.min(1, dt * 5));
      camera.lookAt(wakeCamTarget);
      const wf = lerp(54, 68, ease);
      if (Math.abs(camera.fov - wf) > 0.1) {
        camera.fov = lerp(camera.fov, wf, Math.min(1, dt * 3));
        camera.updateProjectionMatrix();
      }
    }
  };

  /* hook tick() to drive collapse -> ghost -> transition -> hospital wake-up + grace timer */
  const _tickG = tick;
  tick = dt => {
    if (hospGrace > 0) {
      hospGrace = Math.max(0, hospGrace - dt);
      window.__hospGrace = hospGrace;
    }
    _tickG(dt);
    if (ghostPhase === 'none') return;

    if (ghostPhase === 'collapse') {
      ghostT += dt;
      downT = 1e6;
      if (P.mesh) {
        P.mesh.visible = true;
        P.mesh.rotation.order = 'XYZ';
        P.mesh.rotation.x = -Math.PI / 2;
        P.mesh.position.set(P.x, Math.max(0.24, (P.y || 0) + 0.24), P.z);
      }
      if (ghostT >= 1.35) enterGhostState();
      return;
    }

    if (ghostPhase === 'ghost') {
      ghostT += dt;
      downT = 1e6;
      stepGhostMovement(dt);
      if (typeof bar15 !== 'undefined') bar15.hidden = true;
      if (typeof ctxBtn !== 'undefined') ctxBtn.hidden = true;
      if (typeof decoBtn !== 'undefined') decoBtn.hidden = true;
      return;
    }

    if (ghostPhase === 'transition') {
      ghostT += dt;
      downT = 1e6;
      if (ghostT >= 0.52) startHospitalWakeUp();
      return;
    }

    if (ghostPhase === 'wakeup') {
      downT = 1e6;
      stepHospitalWakeUp(dt);
    }
  };

  window.__ghostUI = {
    get phase() { return ghostPhase; },
    get distanceToHospital() { return distanceToHospital(); },
    enterGhost: () => { if (state === 'play') down('wasted'); },
    returnToHospital: triggerHospitalReturn,
    skipWakeUp: () => { if (ghostPhase === 'wakeup') finishHospitalWakeUp(); },
  };
}
