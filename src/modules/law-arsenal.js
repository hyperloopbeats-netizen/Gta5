/* =====================================================================
   LAW ENFORCEMENT OVERHAUL, TRAFFIC YIELDING, TRACK-AND-FIND RADAR,
   IMPROVED POLICE CARS, HEAVY ARSENAL (MG / MINIGUN / BAZOOKA / GRENADE),
   AND ANIME × COMIC STYLE EXPLOSIONS
   ===================================================================== */
{
  /* ---------- 0. SHARED HP BADGE & ARSENAL CONSTANTS ---------- */
  const TARGET_HP = typeof MAX_HP !== 'undefined' ? MAX_HP : 400;
  P.maxHp = TARGET_HP;
  if (P.hp <= 100 && !save.hpBoostedV1) {
    P.hp = TARGET_HP;
    save.hpBoostedV1 = 1;
    persist();
  }

  /* Add crisp numeric HP readout inside the HP stat row */
  const hpFillEl = $('hp');
  let hpNumEl = null;
  if (hpFillEl && hpFillEl.parentNode && hpFillEl.parentNode.parentNode) {
    const statRow = hpFillEl.parentNode.parentNode;
    const lbl = statRow.querySelector('span');
    if (lbl && !$('la-hp-num')) {
      hpNumEl = document.createElement('em');
      hpNumEl.id = 'la-hp-num';
      hpNumEl.style.fontStyle = 'normal';
      lbl.appendChild(hpNumEl);
    }
  }

  const appHost = $('app') || document.body;

  /* ---------- 1. OVERLAYS (DISPATCH TRACKER, COMIC FLASH, SPEED LINES, QUICK ARSENAL) ---------- */
  const dispatchEl = document.createElement('div');
  dispatchEl.id = 'la-dispatch';
  const dTop = document.createElement('div');
  dTop.className = 'la-top';
  const dState = document.createElement('span');
  dState.className = 'la-state';
  const dMeta = document.createElement('span');
  dMeta.className = 'la-meta';
  dTop.append(dState, dMeta);
  const dTrack = document.createElement('div');
  dTrack.className = 'la-track';
  const dFill = document.createElement('i');
  dFill.className = 'la-fill';
  dTrack.appendChild(dFill);
  const dSub = document.createElement('div');
  dSub.className = 'la-sub';
  const dDet = document.createElement('span');
  const dBatch = document.createElement('b');
  dSub.append(dDet, dBatch);
  dispatchEl.append(dTop, dTrack, dSub);
  appHost.appendChild(dispatchEl);

  const flashEl = document.createElement('div');
  flashEl.id = 'la-flash';
  const speedLinesEl = document.createElement('div');
  speedLinesEl.id = 'la-speedlines';
  document.body.append(speedLinesEl, flashEl);

  let flashTimer = 0;
  let hitstopT = 0;
  function triggerComicImpact(intensity) {
    if (intensity <= 0.1) return;
    flashTimer = Math.max(flashTimer, 0.12 + intensity * 0.14);
    flashEl.classList.add('hit');
    if (intensity > 0.35) speedLinesEl.classList.add('hit');
    if (intensity > 0.55) hitstopT = Math.max(hitstopT, 0.038);
    setTimeout(() => { flashEl.classList.remove('hit'); }, 65);
    setTimeout(() => { speedLinesEl.classList.remove('hit'); }, 220);
  }

  /* ---------- 2. UPGRADE EXISTING POLICE STATS & VISUALS ---------- */
  Object.assign(TYPES.police, {
    name: 'Police Interceptor',
    w: 2.2,
    l: 4.75,
    h: 0.78,
    cab: [2.0, 0.68, 2.35, -0.2],
    max: 52,
    acc: 28,
    grip: 9.8,
    hp: 210,
  });

  const bullbarM = new T.MeshStandardMaterial({ color: 0x161a24, roughness: 0.38, metalness: 0.78 });
  const chromeTrimM = new T.MeshStandardMaterial({ color: 0xdbe4f0, roughness: 0.22, metalness: 0.88 });
  const sirenRedM = new T.MeshBasicMaterial({ color: 0xff2b3d, toneMapped: false });
  const sirenBlueM = new T.MeshBasicMaterial({ color: 0x2b7fff, toneMapped: false });
  const sirenAmberM = new T.MeshBasicMaterial({ color: 0xffc83b, toneMapped: false });

  function makeGlowTex(hex) {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.28, hex);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  const redGlowTex = makeGlowTex('#ff2a3c');
  const blueGlowTex = makeGlowTex('#2a7cff');
  const poolTex = makeGlowTex('#ffffff');
  const redGlowMat = new T.SpriteMaterial({ map: redGlowTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.92, toneMapped: false });
  const blueGlowMat = new T.SpriteMaterial({ map: blueGlowTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.92, toneMapped: false });
  const redPoolMat = new T.MeshBasicMaterial({ map: poolTex, color: 0xff2238, transparent: true, opacity: 0.34, blending: T.AdditiveBlending, depthWrite: false });
  const bluePoolMat = new T.MeshBasicMaterial({ map: poolTex, color: 0x227aff, transparent: true, opacity: 0.34, blending: T.AdditiveBlending, depthWrite: false });
  const poolGeo = new T.PlaneGeometry(7.5, 7.5).rotateX(-Math.PI / 2);

  function upgradePoliceCar(c, tier = 0) {
    if (!c || c.type !== 'police' || c.laUpgraded) return;
    c.laUpgraded = true;
    c.laTier = tier;
    const g = c.mesh;
    const d = c.def;
    const [cw, ch, cl, cz] = d.cab;
    const roofY = 0.45 + d.h + ch;

    /* Clone def so tiers can have distinct speed/HP without mutating shared TYPES.police */
    if (tier === 1) {
      c.def = { ...TYPES.police, name: 'Tactical Enforcer', max: 49, acc: 26, grip: 9.2, hp: 310 };
      c.hp = c.def.hp;
      if (c.body) c.body.color.setHex(0x162238);
    } else if (tier === 2) {
      c.def = { ...TYPES.police, name: 'SRT Pursuit Unit', max: 60, acc: 34, grip: 10.6, hp: 260 };
      c.hp = c.def.hp;
      if (c.body) c.body.color.setHex(0x111319);
    }

    /* Heavy front steel push-bar / bullbar */
    const barZ = d.l * 0.5 + 0.14;
    const bull = new T.Group();
    box(d.w * 0.72, 0.11, 0.12, bullbarM, 0, 0.62, barZ, bull);
    box(d.w * 0.68, 0.10, 0.12, bullbarM, 0, 1.02, barZ - 0.04, bull);
    for (const sx of [-0.46, 0.46]) {
      box(0.11, 0.54, 0.18, bullbarM, sx, 0.82, barZ - 0.02, bull);
    }
    for (const sx of [-0.74, 0.74]) {
      box(0.08, 0.36, 0.10, bullbarM, sx, 0.84, barZ - 0.06, bull);
    }
    g.add(bull);

    /* Wrap-around LED lightbar housing + glowing red/blue strobes */
    box(1.58, 0.12, 0.34, bullbarM, 0, roofY + 0.08, cz + 0.08, g);
    const lRed = box(0.56, 0.13, 0.30, sirenRedM, -0.46, roofY + 0.16, cz + 0.08, g);
    const lBlue = box(0.56, 0.13, 0.30, sirenBlueM, 0.46, roofY + 0.16, cz + 0.08, g);
    const lMid = box(0.24, 0.11, 0.28, sirenAmberM, 0, roofY + 0.16, cz + 0.08, g);

    const gRed = new T.Sprite(redGlowMat);
    gRed.scale.set(2.8, 2.2, 1);
    gRed.position.set(-0.55, roofY + 0.26, cz + 0.08);
    const gBlue = new T.Sprite(blueGlowMat);
    gBlue.scale.set(2.8, 2.2, 1);
    gBlue.position.set(0.55, roofY + 0.26, cz + 0.08);
    g.add(gRed, gBlue);

    /* Front grille strobe pair */
    const grR = box(0.28, 0.09, 0.08, sirenRedM, -0.26, 0.88, barZ + 0.02, g);
    const grB = box(0.28, 0.09, 0.08, sirenBlueM, 0.26, 0.88, barZ + 0.02, g);

    /* Flashing ground reflection pool beneath the cruiser */
    const pool = new T.Mesh(poolGeo, redPoolMat);
    pool.position.set(0, 0.08, 0.2);
    pool.visible = false;
    g.add(pool);

    /* Side spotlight pod + trunk whip antenna */
    box(0.20, 0.18, 0.22, bullbarM, -cw * 0.56, roofY - 0.18, cz + cl * 0.35, g);
    box(0.04, 1.35, 0.04, chromeTrimM, -d.w * 0.36, 0.45 + d.h + 0.65, -d.l * 0.42, g);

    /* SRT pursuit wing or Tactical roof rack */
    if (tier === 2) {
      box(d.w * 0.92, 0.09, 0.42, chromeTrimM, 0, 0.45 + d.h + 0.42, -d.l * 0.43, g);
      for (const sx of [-0.72, 0.72]) box(0.08, 0.36, 0.28, bullbarM, sx, 0.45 + d.h + 0.22, -d.l * 0.43, g);
    } else if (tier === 1) {
      box(cw * 0.88, 0.16, cl * 0.88, bullbarM, 0, roofY + 0.04, cz - 0.08, g);
    }

    c.laRig = { lRed, lBlue, lMid, gRed, gBlue, grR, grB, pool };
  }

  const _makeCarLA = makeCar;
  makeCar = (...a) => {
    const c = _makeCarLA(...a);
    if (c && c.type === 'police') upgradePoliceCar(c, wanted >= 5 ? 2 : wanted >= 3 ? 1 : 0);
    return c;
  };
  for (const c of cars) if (c.type === 'police') upgradePoliceCar(c, 0);

  /* ---------- 3. MAP-WIDE TRACK & FIND, DETECTION/PERSISTENCE & BATCH WAVE SYSTEM ---------- */
  const lawTrack = {
    mode: 'clear',      // 'clear' | 'spotted' | 'tracking' | 'searching' | 'evading'
    lkp: { x: P.x, z: P.z, t: 0 },
    confidence: 0,      // 0..100 overall lock strength
    detection: 0,       // 0..100 dynamic higher/lower crime & visibility detection
    persistence: 0,     // 0..100 how relentlessly dispatch keeps searching & escalating
    searchRadius: 24,
    pingT: 0,
    sweepAge: 99,
    sweepOrigin: { x: 0, z: 0 },
    nearest: 999,
    unitCount: 0,
    wave: 0,            // current reinforcement batch number
    batchCooldown: 0,
    lastBatchCount: 0,
    crimeScore: 0,
    lastCallout: '',
    lastCallT: 0,
    stuckTeleports: 0,
    /* Tower-Defense incremental escalation state */
    tdWave: 0,
    tdPowerLevel: 1,
    tdWaveKills: 0,
    tdKillGoal: 2,
    tdCarsGoal: 1,
    tdCarsRemaining: 0,
    tdWaveDispatched: 0,
    tdWaveDelay: 0,
    tdTotalKills: 0,
  };

  const MAX_TD_CARS = typeof TOUCH !== 'undefined' && TOUCH ? 6 : 8;   /* more backup as waves climb (was 4) */
  const TD_BREATHER_SEC = 14;   /* backup takes time to be dispatched and drive in */

  function copCapForWave(w) {
    return Math.min(2 + Math.max(1, w || 1), typeof TOUCH !== 'undefined' && TOUCH ? 8 : 10);
  }

  function applyPowerScaling(c, powerLv) {
    if (!c || c.type !== 'police') return;
    const lv = Math.max(1, powerLv || 1);
    const hpBonus = Math.min(lv - 1, 8) * 18;
    const spdBonus = Math.min(lv - 1, 6) * 1.8;
    c.def = { ...c.def, hp: c.def.hp + hpBonus, max: c.def.max + spdBonus };
    c.hp = c.def.hp;
    c.tdPowerLv = lv;
  }

  function resetTdState() {
    lawTrack.wave = 0;
    lawTrack.batchCooldown = 0;
    lawTrack.tdWave = 0;
    lawTrack.backup = 0;
    lawTrack.tdPowerLevel = 1;
    lawTrack.tdWaveKills = 0;
    lawTrack.tdKillGoal = 2;
    lawTrack.tdCarsGoal = 1;
    lawTrack.tdCarsRemaining = 0;
    lawTrack.tdWaveDispatched = 0;
    lawTrack.tdWaveDelay = 0;
  }

  /* Wrap spawnCop so officer HP grows linearly and total cops never overload the player */
  const _spawnCopLA = spawnCop;
  spawnCop = (x, z) => {
    const alive = peds.filter(p => p.cop && !p.dead).length;
    if (wanted > 0 && alive >= copCapForWave(lawTrack.tdWave)) return null;
    const before = peds.length;
    _spawnCopLA(x, z);
    const p = peds.length > before ? peds[peds.length - 1] : null;
    if (p && p.cop) {
      const lv = Math.max(1, lawTrack.tdPowerLevel || 1);
      p.hp = 80 + Math.min(lv - 1, 8) * 12;
      p.tdPowerLv = lv;
      p.tdWave = lawTrack.tdWave || 1;
    }
    return p;
  };

  function getDistrict(x, z) {
    if (typeof EW0 !== 'undefined' && x >= EW0 - 18) return 'east';
    if (typeof EDGE !== 'undefined' && x <= -(EDGE + 230)) return 'west';
    if (typeof EDGE !== 'undefined' && z >= EDGE - 24) return 'south';
    return 'city';
  }

  function isInHomeLot(x, z, pad = 1.6) {
    if (typeof HM === 'undefined' || !HM.lot) return false;
    const L = HM.lot;
    return x > L.x0 - pad && x < L.x1 + pad && z > L.z0 - pad && z < L.z1 + pad;
  }

  /* Build a unified map-wide road node list spanning Downtown, Calder Hills (incl. front street), West Side, South Beach & Connectors */
  let cachedNodes = null;
  function getRoadNodes() {
    if (cachedNodes) return cachedNodes;
    const list = [];
    const seen = new Set();
    const pushNode = (x, z, district, axis) => {
      const k = `${Math.round(x / 6)},${Math.round(z / 6)}`;
      if (seen.has(k)) return;
      seen.add(k);
      list.push({ x, z, district, axis });
    };

    /* 1. Downtown grid */
    for (let i = 0; i <= N; i++) {
      for (let j = 0; j <= N; j++) {
        pushNode(roadAt(i), roadAt(j), 'city', 'both');
      }
    }

    /* 2. Calder Hills (east, player's neighborhood & house street!) */
    if (typeof EW0 !== 'undefined' && typeof X1 !== 'undefined' && typeof STREETS !== 'undefined') {
      const eVerts = [EW0, X1 - 34];
      for (const x of eVerts) {
        for (const z of STREETS) pushNode(x, z, 'east', 'both');
        for (let z = -230; z <= 230; z += 45) pushNode(x, z, 'east', 'z');
      }
      /* Side road just east of the player's house */
      for (const z of [-50, -23, 0, 25, 50]) pushNode(EW0 + 92, z, 'east', 'z');
      /* Horizontal streets across Calder Hills */
      for (const z of STREETS) {
        for (let x = EW0; x <= X1 - 34; x += 38) pushNode(x, z, 'east', 'x');
      }
      /* Player's own front street right outside HM.lot gate (z = -23) */
      for (let x = EW0 + 14; x <= EW0 + 92; x += 19) pushNode(x, -23, 'east', 'x');
      /* Connectors linking Downtown <-> Calder Hills */
      if (typeof CONNECT_E !== 'undefined') {
        for (const z of CONNECT_E) {
          for (let x = HALF + 28; x <= EW0 - 12; x += 36) pushNode(x, z, 'east', 'x');
        }
      }
    }

    /* 3. West Side (hospital & skyscraper district) */
    if (typeof WX !== 'undefined' && typeof X1 !== 'undefined' && typeof EDGE !== 'undefined') {
      const wZs = [-236, -88, 88, 236];
      const wXs = [-X1 + 4, WX - 118, WX + 118, -(EDGE + 253)];
      for (const x of wXs) for (const z of wZs) pushNode(x, z, 'west', 'both');
      for (const z of wZs) {
        for (let x = -X1 + 36; x <= -(EDGE + 260); x += 46) pushNode(x, z, 'west', 'x');
      }
      for (const x of wXs) {
        for (let z = -200; z <= 200; z += 48) pushNode(x, z, 'west', 'z');
      }
      if (typeof CONNECT_W !== 'undefined') {
        for (const z of CONNECT_W) {
          for (let x = -(EDGE + 240); x <= -HALF - 26; x += 40) pushNode(x, z, 'west', 'x');
        }
      }
    }

    /* 4. South Beach / Boardwalk coastal approach road */
    if (typeof X1 !== 'undefined' && typeof EDGE !== 'undefined') {
      for (let x = -X1 + 40; x <= X1 - 40; x += 50) pushNode(x, EDGE - 16, 'south', 'x');
    }

    cachedNodes = list;
    return list;
  }

  function boostCrimeSignal(x, z, detBump = 20, persBump = 10, instant = false) {
    lawTrack.lkp.x = x;
    lawTrack.lkp.z = z;
    lawTrack.lkp.t = 0;
    lawTrack.detection = clamp(lawTrack.detection + detBump, 0, 100);
    lawTrack.persistence = clamp(lawTrack.persistence + persBump, 0, 100);
    lawTrack.confidence = clamp(Math.max(lawTrack.confidence, lawTrack.detection), 0, 100);
    lawTrack.crimeScore = Math.min(999, lawTrack.crimeScore + detBump);
    unseen = 0;
    if (instant && wanted > 0) lawTrack.batchCooldown = Math.min(lawTrack.batchCooldown, 2.5);   /* a fresh crime hurries dispatch a little, not instantly */
  }

  function markSpotted(x = P.x, z = P.z, bump = 35) {
    lawTrack.lkp.x = x;
    lawTrack.lkp.z = z;
    lawTrack.lkp.t = 0;
    lawTrack.detection = clamp(lawTrack.detection + bump * 0.55, 0, 100);
    lawTrack.confidence = clamp(Math.max(lawTrack.confidence + bump, lawTrack.detection * 0.9), 0, 100);
    unseen = 0;
  }

  /* Trigger a pulsing dispatch sweep ring on the minimap */
  function emitDispatchPing(x, z, silent = false) {
    lawTrack.sweepOrigin.x = x;
    lawTrack.sweepOrigin.z = z;
    lawTrack.sweepAge = 0;
    if (!silent && wanted > 0) {
      Audio_.tone(940, 0.04, 0.05, 'sine');
    }
  }

  /* Check whether a point is a clean road lane anywhere on the map (clear of buildings, home lot & cars) */
  function isClearRoadSpot(x, z, minCarGap = 7.2) {
    const maxX = (typeof X1 !== 'undefined' ? X1 : HALF) + 6;
    const minZ = -(typeof EDGE !== 'undefined' ? EDGE : HALF) - 48;
    const maxZ = (typeof EDGE !== 'undefined' ? EDGE : HALF) + 38;
    if (Math.abs(x) > maxX || z < minZ || z > maxZ) return false;
    if (isInHomeLot(x, z, 1.8)) return false;
    const probe = { x, z };
    if (collide(probe, 2.2)) return false;
    for (const o of cars) {
      if (!o.dead && Math.hypot(o.x - x, o.z - z) < minCarGap) return false;
    }
    return true;
  }

  /* Find a clean, road-aligned spawn point in the player's current district (works at home in Calder Hills, West Side, Beach & Downtown!) */
  function findCopSpawn(minD = 34, maxD = 132, usedSpots = []) {
    const pDist = getDistrict(P.x, P.z);
    const nodes = getRoadNodes();
    const candidates = [];

    for (const nd of nodes) {
      const d = Math.hypot(nd.x - P.x, nd.z - P.z);
      if (d < minD || d > maxD) continue;
      /* Keep spawns separated so a batch arrives from multiple flanking angles */
      if (usedSpots.some(u => Math.hypot(u.x - nd.x, u.z - nd.z) < 18)) continue;
      let score = Math.abs(d - 64);
      if (nd.district === pDist) score -= 28;
      if (P.car && Math.abs(speedOf(P.car)) > 5) {
        const fx = Math.sin(P.car.yaw), fz = Math.cos(P.car.yaw);
        const dot = ((nd.x - P.x) * fx + (nd.z - P.z) * fz) / (d || 1);
        if (dot > 0.25) score -= 22;
      }
      candidates.push({ nd, d, score });
    }
    candidates.sort((a, b) => a.score - b.score);

    const tryCandidate = cand => {
      const dx = P.x - cand.nd.x, dz = P.z - cand.nd.z;
      const alongX = cand.nd.axis === 'x' ? true : cand.nd.axis === 'z' ? false : Math.abs(dx) >= Math.abs(dz);
      const yaw = alongX ? (dx >= 0 ? Math.PI / 2 : -Math.PI / 2) : (dz >= 0 ? 0 : Math.PI);
      const laneShift = alongX ? (dx >= 0 ? 2.4 : -2.4) : (dz >= 0 ? -2.4 : 2.4);
      const sx = alongX ? cand.nd.x : cand.nd.x + laneShift;
      const sz = alongX ? cand.nd.z + laneShift : cand.nd.z;
      if (isClearRoadSpot(sx, sz, 7.2)) return { x: sx, z: sz, yaw };
      if (isClearRoadSpot(cand.nd.x, cand.nd.z, 6.6)) return { x: cand.nd.x, z: cand.nd.z, yaw };
      return null;
    };

    for (const cand of candidates.slice(0, 24)) {
      const hit = tryCandidate(cand);
      if (hit) return hit;
    }

    /* Fallback: relax distance slightly inside the player's current district so dispatch NEVER returns empty-handed */
    const relaxed = nodes
      .map(nd => ({ nd, d: Math.hypot(nd.x - P.x, nd.z - P.z) }))
      .filter(o => o.d >= 24 && o.d <= 190 && !usedSpots.some(u => Math.hypot(u.x - o.nd.x, u.z - o.nd.z) < 14))
      .sort((a, b) => Math.abs(a.d - 52) - Math.abs(b.d - 52));
    for (const cand of relaxed.slice(0, 16)) {
      const hit = tryCandidate(cand);
      if (hit) return hit;
    }
    return null;
  }

  /* Dispatch at most `need` parked/idle police cars near the player (never exceeding the current TD wave!) */
  function wakeIdlePoliceCars(need) {
    let woke = 0;
    for (const c of cars) {
      if (woke >= need) break;
      if (c.type !== 'police' || c.dead || c === P.car || c.ai || c.driver === 'player') continue;
      if (dist(c, P) > 170) continue;
      c.driver = 'ai';
      c.ai = { stuck: 0, slot: woke, back: 0, stuckCount: 0, pinT: 0, searchAng: rand(0, Math.PI * 2) };
      c.roadblock = false;
      c.tdWave = lawTrack.tdWave;
      c.tdDeployed = 0;
      c.tdCounted = false;
      applyPowerScaling(c, lawTrack.tdPowerLevel);
      if (collide({ x: c.x, z: c.z }, 2.1) || isInHomeLot(c.x, c.z, 1.0)) {
        const sp = findCopSpawn(42, 112);
        if (sp) { c.x = sp.x; c.z = sp.z; c.yaw = sp.yaw; c.vx = c.vz = 0; }
      }
      woke++;
    }
    return woke;
  }

  /* Start an incremental Tower-Defense police wave (1 car -> 2 cars -> 3 -> 4 max, linear power growth) */
  function startTdWave(waveNum) {
    const w = Math.max(1, waveNum);
    lawTrack.tdWave = w;
    lawTrack.wave = w;
    lawTrack.tdPowerLevel = w;
    lawTrack.tdWaveKills = 0;
    /* each cleared wave calls in more backup: one extra car for every two waves the player has beaten */
    lawTrack.tdCarsGoal = Math.min(w, 4);   /* wave 1 one car, wave 2 two, then four; SWAT units come on top every fifth wave */
    lawTrack.tdKillGoal = lawTrack.tdCarsGoal * 2;
    lawTrack.tdCarsRemaining = lawTrack.tdCarsGoal;
    lawTrack.tdWaveDispatched = 0;
    lawTrack.tdWaveDelay = 0;
    lawTrack.batchCooldown = 0.25;
    const districtName = getDistrict(P.x, P.z) === 'east' ? 'Calder Hills'
      : getDistrict(P.x, P.z) === 'west' ? 'West Side'
      : getDistrict(P.x, P.z) === 'south' ? 'South Beach' : 'Downtown';
    say('Dispatch', w === 1
      ? `Wave 1 — 1 patrol car inbound to ${districtName}.`
      : `Wave ${w} — ${lawTrack.tdCarsGoal} cars inbound · Power Lv${lawTrack.tdPowerLevel}.`);
    if (w >= 2) {
      banner(`WAVE ${w}`, `${lawTrack.tdCarsGoal} cars catching up · Power Lv${lawTrack.tdPowerLevel}`, '#ffb347', 2.4);
    }
  }

  /* Spawn waiting Tower-Defense cars incrementally up to MAX_TD_CARS */
  function spawnTdWaveCar(activeList) {
    if (lawTrack.tdCarsRemaining <= 0) return false;
    if (activeList.length >= MAX_TD_CARS) return false;

    /* Prefer waking an idle cruiser on Wave 1+ only if it matches the exact remaining count */
    if (wakeIdlePoliceCars(1) > 0) {
      lawTrack.tdCarsRemaining--;
      lawTrack.tdWaveDispatched++;
      lawTrack.lastBatchCount = lawTrack.tdWaveDispatched;
      lawTrack.batchCooldown = 0.85;
      return true;
    }

    const used = activeList.map(c => ({ x: c.x, z: c.z }));
    const sp = findCopSpawn(80, 150, used);   /* farther out, so each car takes a while to arrive */
    if (!sp) {
      lawTrack.batchCooldown = 1.1;
      return false;
    }
    const tier = lawTrack.tdPowerLevel >= 5 ? 2 : lawTrack.tdPowerLevel >= 3 ? 1 : 0;
    const c = makeCar('police', sp.x, sp.z, sp.yaw);
    upgradePoliceCar(c, tier);
    applyPowerScaling(c, lawTrack.tdPowerLevel);
    c.driver = 'ai';
    c.tdWave = lawTrack.tdWave;
    c.tdDeployed = 0;
    c.tdCounted = false;
    c.ai = {
      stuck: 0,
      slot: activeList.length,
      back: 0,
      stuckCount: 0,
      pinT: 0,
      searchAng: (activeList.length / Math.max(1, lawTrack.tdCarsGoal)) * Math.PI * 2,
    };
    emitDispatchPing(sp.x, sp.z, lawTrack.tdWaveDispatched > 0);
    lawTrack.tdCarsRemaining--;
    lawTrack.tdWaveDispatched++;
    lawTrack.lastBatchCount = lawTrack.tdWaveDispatched;
    lawTrack.batchCooldown = rand(3, 5);   /* the cars of a wave leave a few seconds apart */
    return true;
  }

  function advanceTdWaveIfCleared(activeCount, livingCops) {
    if (lawTrack.tdWave <= 0 || lawTrack.tdWaveDelay > 0) return;
    /* the next wave is only called in once the last unit of this one is down */
    const clearedField = lawTrack.tdCarsRemaining <= 0 && lawTrack.tdWaveDispatched > 0 && activeCount === 0 && livingCops === 0 && !(lawTrack.heavyPending > 0);
    if (!clearedField) return;
    lawTrack.tdWaveDelay = TD_BREATHER_SEC;
    lawTrack.tdCarsRemaining = 0;
    const nextW = lawTrack.tdWave + 1;
    lawTrack.backup = (lawTrack.backup || 0) + 1;
    say('Dispatch', `Wave ${lawTrack.tdWave} is down! Requesting backup: Wave ${nextW} (Power Lv${nextW}).`);
    banner(`WAVE ${lawTrack.tdWave} CLEARED`, `Backup dispatched · wave ${nextW} arrives in about ${Math.round(TD_BREATHER_SEC)}s`, '#3fe0c5', 2.6);
  }

  /* District-aware next waypoint so cops cross between Downtown, Calder Hills, West Side & Beach smoothly */
  function nextDistrictWaypoint(c, tx, tz) {
    const cd = getDistrict(c.x, c.z);
    const td = getDistrict(tx, tz);

    /* Downtown grid -> fast axis-aligned intersection hop */
    if (cd === 'city' && td === 'city') {
      const ci = clamp(Math.round((c.x + HALF) / CELL), 0, N);
      const cj = clamp(Math.round((c.z + HALF) / CELL), 0, N);
      const ti = clamp(Math.round((tx + HALF) / CELL), 0, N);
      const tj = clamp(Math.round((tz + HALF) / CELL), 0, N);
      const onRoadX = Math.abs(c.x - roadAt(ci)) < 11;
      const onRoadZ = Math.abs(c.z - roadAt(cj)) < 11;
      if (!onRoadX && !onRoadZ) return { x: roadAt(ci), z: roadAt(cj) };
      if (ci !== ti || cj !== tj) {
        const moveX = Math.abs(tx - c.x) >= Math.abs(tz - c.z);
        if (moveX && ci !== ti) return { x: roadAt(ci + Math.sign(ti - ci)), z: roadAt(cj) };
        if (cj !== tj) return { x: roadAt(ci), z: roadAt(cj + Math.sign(tj - cj)) };
        if (ci !== ti) return { x: roadAt(ci + Math.sign(ti - ci)), z: roadAt(cj) };
      }
      return { x: tx, z: tz };
    }

    /* Crossing between Downtown and Calder Hills */
    if (cd !== td && (cd === 'east' || td === 'east') && typeof CONNECT_E !== 'undefined' && typeof EW0 !== 'undefined') {
      let bestZ = CONNECT_E[0], bd = 1e9;
      for (const rz of CONNECT_E) { const d = Math.abs(rz - c.z) + Math.abs(rz - tz) * 0.4; if (d < bd) { bd = d; bestZ = rz; } }
      return { x: td === 'east' ? EW0 + 8 : HALF - 8, z: bestZ };
    }

    /* Crossing between Downtown and West Side */
    if (cd !== td && (cd === 'west' || td === 'west') && typeof CONNECT_W !== 'undefined' && typeof EDGE !== 'undefined') {
      let bestZ = CONNECT_W[0], bd = 1e9;
      for (const rz of CONNECT_W) { const d = Math.abs(rz - c.z) + Math.abs(rz - tz) * 0.4; if (d < bd) { bd = d; bestZ = rz; } }
      return { x: td === 'west' ? -(EDGE + 260) : -HALF + 8, z: bestZ };
    }

    /* Inside Calder Hills / West Side / South Beach: pick the road node making cleanest progress toward target */
    const nodes = getRoadNodes();
    const curD = Math.hypot(tx - c.x, tz - c.z);
    let best = null, bestScore = 1e9;
    for (const nd of nodes) {
      if (nd.district !== td && nd.district !== cd) continue;
      const stepD = Math.hypot(nd.x - c.x, nd.z - c.z);
      if (stepD < 12 || stepD > 85) continue;
      const remD = Math.hypot(tx - nd.x, tz - nd.z);
      if (remD >= curD + 6) continue;
      const s = remD + stepD * 0.25;
      if (s < bestScore) { bestScore = s; best = nd; }
    }
    return best || { x: tx, z: tz };
  }

  /* Tactical broadside roadblock slots along the player's front street (z=-28..-18, outside fence z=-17.4) */
  function getHomeRoadblockSlot(idx) {
    const cx = typeof HM !== 'undefined' ? HM.cx : 0;
    const slots = [
      { x: cx - 8.2,  z: -22.2, yaw: Math.PI / 2 - 0.14,  coverX: cx - 8.2,  coverZ: -25.1, fenceX: cx - 4.8,  fenceZ: -18.8 },
      { x: cx + 8.2,  z: -22.2, yaw: -Math.PI / 2 + 0.14, coverX: cx + 8.2,  coverZ: -25.1, fenceX: cx + 4.8,  fenceZ: -18.8 },
      { x: cx - 16.8, z: -22.8, yaw: Math.PI / 2 + 0.12,  coverX: cx - 16.8, coverZ: -25.5, fenceX: cx - 12.6, fenceZ: -18.8 },
      { x: cx + 16.8, z: -22.8, yaw: -Math.PI / 2 - 0.12, coverX: cx + 16.8, coverZ: -25.5, fenceX: cx + 12.6, fenceZ: -18.8 },
    ];
    return slots[Math.abs(idx | 0) % slots.length];
  }

  let siegeActive = false;
  let siegeAnnounced = false;
  const SIEGE_WEAPON_RANGE = 64;

  function isPlayerOnProperty() {
    if (typeof HM === 'undefined') return false;
    return isInHomeLot(P.x, P.z, 0.5) || (typeof inHouse === 'function' && inHouse());
  }

  /* Smooth map-wide pursuit driver (sets up broadside roadblocks when player enters property!) */
  function smartCopDrive(c, dt) {
    const ai = c.ai || (c.ai = { stuck: 0, back: 0, stuckCount: 0, pinT: 0, slot: 0, searchAng: Math.random() * Math.PI * 2 });
    const d = dist(c, P);
    const hasLOS = d < 110 && rayWorld({ x: c.x, y: 1.2, z: c.z }, { x: (P.x - c.x) / (d || 1), y: 0, z: (P.z - c.z) / (d || 1) }, d) >= d - 1.2;

    if (hasLOS) {
      markSpotted(P.x, P.z, dt * 115);
      ai.searchGoal = null;
    }

    /* Property siege: cruisers form broadside roadblocks right outside the front fence (z = -22.2) */
    const homeTarget = isPlayerOnProperty();
    if (homeTarget && !siegeAnnounced && wanted > 0) {
      siegeAnnounced = true;
      say('Dispatch', 'Suspect barricaded on property — forming roadblocks! Hold cover behind cars and open fire.');
      banner('PROPERTY SIEGE', 'Police setting up roadblocks outside', '#ff6b7a', 2.4);
    }
    if (!homeTarget && c.roadblock) {
      c.roadblock = false;
    }

    const rbSlot = homeTarget ? getHomeRoadblockSlot(ai.slot || 0) : null;
    if (homeTarget && c.roadblock && rbSlot) {
      /* Hold broadside roadblock angle firmly as ballistic cover for officers */
      c.vx *= Math.exp(-dt * 10);
      c.vz *= Math.exp(-dt * 10);
      c.yaw += angDiff(rbSlot.yaw, c.yaw) * Math.min(1, dt * 6);
      c.mesh.position.set(c.x, 0, c.z);
      c.mesh.rotation.set(0, c.yaw, 0);
      const copsOut = peds.filter(p => p.cop && !p.dead).length;
      const cap = copCapForWave(lawTrack.tdWave);
      const alreadyOut = c.tdDeployed || 0;
      const toDeploy = Math.min(2 - alreadyOut, cap - copsOut);
      if (toDeploy > 0) {
        let spawned = 0;
        for (let k = 0; k < toDeploy; k++) {
          const useFence = (k === 1 && alreadyOut === 0);
          const ox = useFence ? rbSlot.fenceX : (rbSlot.coverX + (k === 0 ? -1.4 : 1.4));
          const oz = useFence ? rbSlot.fenceZ : rbSlot.coverZ;
          const cop = spawnCop(ox, oz);
          if (cop) {
            cop.siegeCover = { x: ox, z: oz, role: useFence ? 'fence' : 'car', carRef: c };
            cop.cool = rand(0.35, 0.9);
            spawned++;
          }
        }
        c.tdDeployed = alreadyOut + spawned;
      }
      return;
    }

    let tx = rbSlot ? rbSlot.x : lawTrack.lkp.x;
    let tz = rbSlot ? rbSlot.z : lawTrack.lkp.z;

    if (hasLOS && !homeTarget) {
      if (P.car && Math.abs(speedOf(P.car)) > 7 && d > 18) {
        const lead = clamp(d / 32, 0.25, 1.35);
        tx = P.x + P.car.vx * lead * 0.65;
        tz = P.z + P.car.vz * lead * 0.65;
      } else {
        tx = P.x; tz = P.z;
      }
      /* Smart tactical flanking offset so multiple cruisers surround cleanly instead of dogpiling */
      if (lawTrack.unitCount > 1 && d < 38) {
        const side = ((ai.slot || 0) % 2 === 0 ? 1 : -1) * Math.min(2, Math.floor((ai.slot || 0) / 2) + 1);
        const dirA = Math.atan2(P.x - c.x, P.z - c.z);
        const flank = Math.min(7.5, d * 0.28);
        tx += Math.cos(dirA) * side * flank * 0.55;
        tz -= Math.sin(dirA) * side * flank * 0.55;
      }
      ai.i = undefined;
    } else if (!homeTarget && (lawTrack.mode === 'searching' || lawTrack.mode === 'evading')) {
      if (!ai.searchGoal || Math.hypot(ai.searchGoal.x - c.x, ai.searchGoal.z - c.z) < 14) {
        ai.searchAng = ((ai.searchAng || 0) + 1.45 + (ai.slot || 0) * 0.7) % (Math.PI * 2);
        const r = clamp(lawTrack.searchRadius * 0.72, 18, 72);
        const gx = lawTrack.lkp.x + Math.cos(ai.searchAng) * r;
        const gz = lawTrack.lkp.z + Math.sin(ai.searchAng) * r;
        const pNodes = getRoadNodes().filter(nd => nd.district === getDistrict(lawTrack.lkp.x, lawTrack.lkp.z));
        let best = null, bd = 1e9;
        for (const nd of pNodes) {
          const dd = Math.hypot(nd.x - gx, nd.z - gz);
          if (dd < bd) { bd = dd; best = nd; }
        }
        ai.searchGoal = best ? { x: best.x, z: best.z } : { x: gx, z: gz };
      }
      tx = ai.searchGoal.x;
      tz = ai.searchGoal.z;
    }

    let goalX = tx, goalZ = tz;
    if (!hasLOS && d > 24) {
      const wp = nextDistrictWaypoint(c, tx, tz);
      goalX = wp.x;
      goalZ = wp.z;
    }

    /* Emergency reverse maneuver when stuck */
    if (ai.back > 0) {
      ai.back -= dt;
      driveCar(c, dt, -1, -ai.turn, false);
      return;
    }

    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    const rx = fz, rz = -fx;

    /* 3-ray forward feeler obstacle avoidance so police weave around walls & fences */
    let avoidSteer = 0;
    const hitC = rayWorld({ x: c.x, y: 1.0, z: c.z }, { x: fx, y: 0, z: fz }, 15);
    const lxDir = fx * Math.cos(0.48) - fz * Math.sin(0.48);
    const lzDir = fx * Math.sin(0.48) + fz * Math.cos(0.48);
    const rxDir = fx * Math.cos(-0.48) - fz * Math.sin(-0.48);
    const rzDir = fx * Math.sin(-0.48) + fz * Math.cos(-0.48);
    const hitL = rayWorld({ x: c.x, y: 1.0, z: c.z }, { x: lxDir, y: 0, z: lzDir }, 15);
    const hitR = rayWorld({ x: c.x, y: 1.0, z: c.z }, { x: rxDir, y: 0, z: rzDir }, 15);
    if (hitC < 11.5) avoidSteer += hitL >= hitR ? 1.05 : -1.05;
    else if (hitL < 6.5) avoidSteer -= 0.7;
    else if (hitR < 6.5) avoidSteer += 0.7;

    /* Dodge gently around non-yielding stopped/wrecked civilian cars */
    for (const o of cars) {
      if (o === c || o === P.car || Math.abs(o.x - c.x) > 15 || Math.abs(o.z - c.z) > 15) continue;
      const dx = o.x - c.x, dz = o.z - c.z;
      const lz = dx * fx + dz * fz;
      const lx = dx * rx + dz * rz;
      if (lz > 0.5 && lz < 13 && Math.abs(lx) < (c.def.w + o.def.w) * 0.5 + 0.75) {
        avoidSteer += (lx >= 0 ? -1 : 1) * clamp((13 - lz) / 10, 0.35, 1.05);
      }
    }

    const targetYaw = Math.atan2(goalX - c.x, goalZ - c.z);
    const err = angDiff(targetYaw, c.yaw);
    const steer = clamp(err * 2.55 + avoidSteer * 0.9, -1, 1);

    /* Catch-up rubberbanding scaled gently by Tower-Defense power level */
    const sp = speedOf(c);
    const lv = Math.max(1, lawTrack.tdPowerLevel || 1);
    let want = 25 + Math.min(lv - 1, 6) * 2.5 + wanted * 1.8;
    if (d > 48) want = Math.min(c.def.max, want + 13);
    else if ((d < 12 && !P.car && hasLOS) || (homeTarget && Math.hypot(c.x - HM.cx, c.z - (-23)) < 10)) want = 0;
    else if (Math.abs(err) > 0.9) want = 14;
    if (hitC < 7.5 && Math.abs(sp) > 10) want = Math.min(want, 12);

    const thr = clamp((want - sp) * 0.36, want <= 0.1 ? -1 : -0.6, 1);
    driveCar(c, dt, thr, steer, want <= 0.1 && Math.abs(sp) < 2);

    /* Multi-stage unstuck recovery */
    if (want > 2 && Math.abs(sp) < 2.2) {
      ai.stuck = (ai.stuck || 0) + dt;
      ai.pinT = (ai.pinT || 0) + dt;
      if (ai.stuck > 0.95) {
        ai.back = 0.95;
        ai.turn = hitL >= hitR ? -1 : 1;
        ai.stuck = 0;
        ai.stuckCount = (ai.stuckCount || 0) + 1;
      }
    } else {
      ai.stuck = Math.max(0, (ai.stuck || 0) - dt * 2);
      ai.pinT = Math.max(0, (ai.pinT || 0) - dt * 0.8);
    }

    /* Emergency relocate right into the player's current district if truly wedged */
    if ((ai.stuckCount >= 3 || ai.pinT > 4.2) && d > 20) {
      const spSpot = findCopSpawn(38, 96);
      if (spSpot) {
        c.x = spSpot.x; c.z = spSpot.z; c.yaw = spSpot.yaw; c.vx = c.vz = 0;
        c.mesh.position.set(c.x, 0, c.z); c.mesh.rotation.y = c.yaw;
        ai.stuck = 0; ai.pinT = 0; ai.stuckCount = 0; ai.back = 0;
        lawTrack.stuckTeleports++;
      }
    }

    /* Park broadside into roadblock position when arriving at the property front street */
    if (rbSlot && Math.hypot(c.x - rbSlot.x, c.z - rbSlot.z) < 6.8) {
      c.roadblock = true;
      c.rbSlot = ai.slot || 0;
      c.vx *= 0.2;
      c.vz *= 0.2;
      const copsOut = peds.filter(p => p.cop && !p.dead).length;
      const cap = copCapForWave(lawTrack.tdWave);
      const alreadyOut = c.tdDeployed || 0;
      const toDeploy = Math.min(2 - alreadyOut, cap - copsOut);
      if (toDeploy > 0) {
        let spawned = 0;
        for (let k = 0; k < toDeploy; k++) {
          const useFence = (k === 1 && alreadyOut === 0);
          const ox = useFence ? rbSlot.fenceX : (rbSlot.coverX + (k === 0 ? -1.4 : 1.4));
          const oz = useFence ? rbSlot.fenceZ : rbSlot.coverZ;
          const cop = spawnCop(ox, oz);
          if (cop) {
            cop.siegeCover = { x: ox, z: oz, role: useFence ? 'fence' : 'car', carRef: c };
            cop.cool = rand(0.35, 0.9);
            spawned++;
          }
        }
        c.tdDeployed = alreadyOut + spawned;
      }
      return;
    }

    /* Dismount up to 2 officers per cruiser on open streets, obeying anti-overload cap */
    const nearGate = homeTarget && Math.hypot(c.x - HM.cx, c.z - (-23)) < 14;
    if (!homeTarget && hasLOS && d < 15 && P.y < 2.2 && Math.abs(sp) < 3.6 && (!P.car || Math.abs(speedOf(P.car)) < 2.5)) {
      const copsOut = peds.filter(p => p.cop && !p.dead).length;
      const cap = copCapForWave(lawTrack.tdWave);
      const alreadyOut = c.tdDeployed || 0;
      const toDeploy = Math.min(2 - alreadyOut, cap - copsOut);
      if (toDeploy > 0) {
        c.ai = null; c.driver = null; c.vx = c.vz = 0;
        const offsets = toDeploy === 1 ? [2.0] : [-2.0, 2.0];
        let spawned = 0;
        for (const s of offsets) {
          if (spawnCop(c.x + Math.cos(c.yaw) * s, c.z - Math.sin(c.yaw) * s)) spawned++;
        }
        c.tdDeployed = alreadyOut + spawned;
      }
    } else if (nearGate && Math.abs(sp) < 4.0) {
      c.roadblock = true;
    }
    if (P.car && P.y < 2 && d < 4.8 && Math.abs(speedOf(P.car)) < 2.0 && state === 'play') {
      bustT += dt;
      if (bustT > 2.2) down('busted');
    }
  }
  copDrive = smartCopDrive;

  /* Wrap updatePeds so cops hold cover behind roadblock cars/fence and keep firing into property/home if weapons can reach! */
  const _updatePedsLA = updatePeds;
  updatePeds = dt => {
    const onProp = wanted > 0 && isPlayerOnProperty();
    siegeActive = onProp;
    if (!onProp) siegeAnnounced = false;

    _updatePedsLA(dt);
    if (!onProp || state !== 'play') return;

    const inHomeNow = typeof inHouse === 'function' && inHouse();
    let copIdx = 0;
    for (const p of peds) {
      if (!p || !p.cop || p.dead) continue;
      if (!p.siegeCover) {
        const sl = getHomeRoadblockSlot(copIdx);
        const useFence = (copIdx % 2 === 1);
        p.siegeCover = {
          x: useFence ? sl.fenceX : (sl.coverX + (copIdx % 3 - 1) * 1.3),
          z: useFence ? sl.fenceZ : sl.coverZ,
          role: useFence ? 'fence' : 'car',
        };
      }
      copIdx++;

      /* Keep officer positioned at cover spot OUTSIDE the property fence (never clipping inside the lot or house!) */
      const cv = p.siegeCover;
      const cdx = cv.x - p.x, cdz = cv.z - p.z;
      const cd = Math.hypot(cdx, cdz);
      if (cd > 0.65) {
        const moveSpd = 5.4;
        const step = Math.min(cd, moveSpd * dt);
        p.x += (cdx / cd) * step;
        p.z += (cdz / cd) * step;
        collide(p, 0.42);
      }
      /* Hard perimeter clamp outside front fence (z <= HM.lot.z0 - 1.1) */
      if (typeof HM !== 'undefined' && HM.lot && p.x > HM.lot.x0 - 0.8 && p.x < HM.lot.x1 + 0.8 && p.z > HM.lot.z0 - 1.1) {
        p.z = HM.lot.z0 - 1.15;
      }

      /* Aim straight toward the player / home exterior and crouch slightly behind car cover */
      const aimX = P.x;
      const aimZ = P.z;
      const aimY = inHomeNow ? Math.max(1.5, (P.y || 0) + 1.3) : ((P.y || 0) + 1.25);
      p.yaw = Math.atan2(aimX - p.x, aimZ - p.z);
      p.aiming = true;
      if (p.mesh) {
        const crouchY = (cv.role === 'car' && cd <= 1.2) ? -0.22 : 0;
        p.mesh.position.set(p.x, crouchY, p.z);
        p.mesh.rotation.y = p.yaw;
        if (p.mesh.arms && p.mesh.arms[1]) p.mesh.arms[1].rotation.x = -1.52;
      }

      /* Fire from cover whenever weapon range reaches the player (even behind fence or outside the house!) */
      const dToP = Math.hypot(aimX - p.x, aimZ - p.z);
      if (dToP <= SIEGE_WEAPON_RANGE && (p.siegeCool = (p.siegeCool ?? rand(0.4, 1.0)) - dt) <= 0) {
        p.siegeCool = rand(0.55, 1.25);
        unseen = 0;
        markSpotted(P.x, P.z, 18);

        const muzzleY = (cv.role === 'car' ? 1.22 : 1.48);
        const from = new T.Vector3(p.x + Math.sin(p.yaw) * 0.4, muzzleY, p.z + Math.cos(p.yaw) * 0.4);
        const spread = inHomeNow ? 0.95 : 0.45;
        const target = new T.Vector3(aimX + rand(-spread, spread), aimY + rand(-0.25, 0.35), aimZ + rand(-spread, spread));
        const dir = target.clone().sub(from);
        const totalD = dir.length() || 1;
        dir.divideScalar(totalD);

        const hitT = rayWorld(from, dir, totalD);
        const blocked = hitT < totalD - 0.6;
        const endPt = blocked ? from.clone().addScaledVector(dir, hitT) : target;

        tracer(from, endPt);
        if (dToP < 75) Audio_.noise(0.11, clamp(0.48 - dToP / 120, 0.12, 0.42), 2400);
        puff('fire', from.x, from.y, from.z, 1, 0.12, 0.14, 0.1, 0);

        if (blocked) {
          /* Visible sparks & concrete/fence dust puffs hammering the outside of the building/fence! */
          sparks(endPt.x, endPt.y, endPt.z, 8, -dir.x * 2, -dir.z * 2, 4.5);
          puff('smoke', endPt.x, endPt.y, endPt.z, 2, 0.35, 0.22, 0.55, 0.2);
        } else if (Math.random() < clamp(0.62 - dToP / 110, 0.14, 0.55)) {
          /* Clear line through yard, open gate, window or doorway deals real damage */
          hurt(inHomeNow ? 5 : 7);
        }
      }
    }
  };

  /* Replace updateLaw with Map-Wide Track & Find + Dynamic Detection/Persistence + Batch Waves */
  updateLaw = dt => {
    lawTrack.sweepAge += dt;
    if (!wanted) {
      heat = Math.max(0, heat - dt * 0.025);
      lawTrack.mode = 'clear';
      lawTrack.confidence = Math.max(0, lawTrack.confidence - dt * 40);
      lawTrack.detection = Math.max(0, lawTrack.detection - dt * 16);
      lawTrack.persistence = Math.max(0, lawTrack.persistence - dt * 8);
      lawTrack.searchRadius = 24;
      lawTrack.unitCount = 0;
      lawTrack.nearest = 999;
      resetTdState();
      return;
    }

    unseen += dt;
    lawTrack.lkp.t += dt;
    lawTrack.batchCooldown = Math.max(0, lawTrack.batchCooldown - dt);

    /* Count active cruisers, living cops & nearest distance */
    const active = cars.filter(c => c.type === 'police' && c.ai && !c.dead);
    const livingCops = peds.filter(p => p.cop && !p.dead).length;
    let nearest = 999;
    for (const c of active) nearest = Math.min(nearest, dist(c, P));
    for (const p of peds) if (p.cop && !p.dead) nearest = Math.min(nearest, dist(p, P));
    if (heli.visible && wanted >= 4) nearest = Math.min(nearest, Math.hypot(heli.position.x - P.x, heli.position.z - P.z));

    lawTrack.unitCount = active.length;
    lawTrack.nearest = nearest;

    /* Dynamic higher/lower detection based on proximity, indoor stealth, helicopter lock & wanted level */
    const indoors = typeof inHouse === 'function' && inHouse();
    if (heli.visible && wanted >= 4 && Math.hypot(heli.position.x - P.x, heli.position.z - P.z) < 36) {
      markSpotted(P.x, P.z, dt * 65);
    }
    if (unseen < 1.2) {
      lawTrack.detection = clamp(lawTrack.detection + dt * 24, 55, 100);
      lawTrack.persistence = clamp(lawTrack.persistence + dt * (4 + wanted * 1.4), 0, 100);
    } else {
      const hideMult = indoors ? 1.65 : nearest > 80 ? 1.25 : 0.72;
      lawTrack.detection = clamp(lawTrack.detection - dt * 4.5 * hideMult, 0, 100);
      /* Persistence decays very slowly so high-heat hunts stay relentless across the whole map */
      lawTrack.persistence = clamp(lawTrack.persistence - dt * (indoors ? 2.4 : 0.85), Math.min(18 * wanted, 80), 100);
    }

    /* Update track-and-find mode */
    if (unseen < 1.2) {
      lawTrack.mode = 'spotted';
      lawTrack.confidence = clamp(lawTrack.confidence + dt * 38, 65, 100);
      lawTrack.searchRadius = 22;
    } else if (unseen < 6.0) {
      lawTrack.mode = 'tracking';
      lawTrack.confidence = clamp(lawTrack.confidence - dt * 5.2, 42, 100);
      lawTrack.searchRadius = lerp(24, 46, unseen / 6.0);
    } else if (unseen < 16 + wanted * 4 + lawTrack.persistence * 0.2) {
      lawTrack.mode = 'searching';
      lawTrack.confidence = clamp(lawTrack.confidence - dt * 4.2, 14, 88);
      lawTrack.searchRadius = Math.min(88, 36 + (unseen - 6.0) * 3.8);
    } else {
      lawTrack.mode = 'evading';
      lawTrack.confidence = clamp(lawTrack.confidence - dt * 9.5, 0, 48);
    }

    /* Radio callout on key transitions */
    if (lawTrack.mode !== lawTrack.lastCallout && (performance.now() - lawTrack.lastCallT) > 4500) {
      lawTrack.lastCallout = lawTrack.mode;
      lawTrack.lastCallT = performance.now();
      if (lawTrack.mode === 'spotted') {
        emitDispatchPing(P.x, P.z);
        say('Dispatch', pick(['Visual confirmed! Intercept suspect.', 'Suspect locked on radar. Moving in.']));
      } else if (lawTrack.mode === 'searching') {
        emitDispatchPing(lawTrack.lkp.x, lawTrack.lkp.z);
        say('Dispatch', 'Visual lost. Holding perimeter and sweeping sector.');
      }
    }

    /* Periodic tracking sweep ring while active */
    if ((lawTrack.pingT -= dt) <= 0) {
      lawTrack.pingT = clamp(4.6 - wanted * 0.5, 1.9, 4.4);
      emitDispatchPing(unseen < 3 ? P.x : lawTrack.lkp.x, unseen < 3 ? P.z : lawTrack.lkp.z, true);
    }

    /* Persistence extends how long police refuse to give up */
    const loseAt = 20 + wanted * 5.5 + lawTrack.persistence * 0.28;
    if (unseen > loseAt && lawTrack.detection < 15) {
      setWanted(0);
      lawTrack.mode = 'clear';
      lawTrack.confidence = 0;
      banner('Heat lost', 'You slipped the police dragnet', '#3fe0c5', 2.4);
      return;
    }

    /* Tower-Defense simulation: strictly 1 car on Wave 1 -> kill 2 cops -> 2 more cars -> linear power growth */
    if (lawTrack.tdWave === 0) {
      startTdWave(1);
    } else if (lawTrack.tdWaveDelay > 0) {
      lawTrack.tdWaveDelay = Math.max(0, lawTrack.tdWaveDelay - dt);
      if (lawTrack.tdWaveDelay <= 0 && unseen < loseAt - 2) {
        startTdWave(lawTrack.tdWave + 1);
      }
    } else {
      advanceTdWaveIfCleared(active.length, livingCops);
      if (lawTrack.tdWaveDelay <= 0 && lawTrack.tdCarsRemaining > 0 && lawTrack.batchCooldown <= 0 && active.length < MAX_TD_CARS && unseen < loseAt - 2) {
        spawnTdWaveCar(active);
      }
    }

    /* Relocate/refund hopelessly distant cruisers so the same wave slot drives in to catch up */
    for (const c of active) {
      if (dist(c, P) > 220 && !c.mission) {
        removeCar(c);
        lawTrack.tdCarsRemaining++;
        lawTrack.batchCooldown = Math.min(lawTrack.batchCooldown, 0.5);
      }
    }
  };

  /* Hook addHeat & setWanted so crimes feed detection, persistence & trigger Wave 1 (1 car) */
  const _addHeatLA = addHeat;
  addHeat = a => {
    const prev = wanted;
    const boost = Math.max(a, wanted === 0 && a >= 0.08 ? a * 1.45 : a);
    _addHeatLA(boost);
    boostCrimeSignal(P.x, P.z, clamp(boost * 48 + 12, 10, 65), clamp(boost * 24 + 5, 4, 32), false);
    if (wanted > 0 && prev === 0) {
      resetTdState();
      lawTrack.batchCooldown = 4;   /* dispatch takes a moment before the first car leaves */
      emitDispatchPing(P.x, P.z);
      banner('WANTED · ' + '★'.repeat(wanted), 'Wave 1: 1 patrol car dispatched', '#ff6b7a', 2.4);
    } else if (wanted > prev) {
      emitDispatchPing(P.x, P.z);
    }
  };

  const _setWantedLA = setWanted;
  setWanted = n => {
    const prev = wanted;
    _setWantedLA(n);
    if (n > 0) {
      boostCrimeSignal(P.x, P.z, Math.max(55, n * 18), Math.max(28, n * 16), true);
      if (prev === 0) {
        resetTdState();
        lawTrack.batchCooldown = 4;
        emitDispatchPing(P.x, P.z);
      }
    } else {
      lawTrack.mode = 'clear';
      lawTrack.confidence = 0;
      lawTrack.detection = 0;
      resetTdState();
      lawTrack.lastCallout = '';
    }
  };

  /* Hook ALL main crimes so shooting, stealing cars, killing peds/cops or wrecking cars near home ALWAYS triggers police! */
  const _attackLA = attack;
  attack = () => {
    const prevW = P.weapon, prevCool = P.cool, prevAmmo = prevW > 0 ? (save.ammo[prevW] || 0) : 0;
    _attackLA();
    if (prevCool <= 0 && prevW > 0 && prevAmmo > 0 && state === 'play') {
      const heavy = prevW >= 8;
      addHeat(heavy ? 0.38 : 0.18);
      boostCrimeSignal(P.x, P.z, heavy ? 28 : 14, heavy ? 12 : 5, heavy);
    }
  };

  const _enterCarLA = enterCar;
  enterCar = c => {
    const stolen = c && c.driver === 'ai';
    const isCop = c && c.type === 'police';
    _enterCarLA(c);
    if (stolen || isCop) {
      boostCrimeSignal(P.x, P.z, isCop ? 75 : 42, isCop ? 38 : 18, true);
      if (wanted === 0) setWanted(isCop ? 2 : 1);
    }
  };

  const _killPedLA = killPed;
  killPed = (p, by) => {
    const wasDead = p && p.dead;
    _killPedLA(p, by);
    if (by && !wasDead && p) {
      const isCop = !!p.cop;
      if (isCop && wanted > 0) {
        lawTrack.tdWaveKills++;
        lawTrack.tdTotalKills++;
      }
      addHeat(isCop ? 1.05 : 0.45);
      boostCrimeSignal(p.x, p.z, isCop ? 60 : 34, isCop ? 34 : 15, true);
      if (wanted === 0) setWanted(isCop ? 1 : 1);
    }
  };

  const _hurtCarLA = hurtCar;
  hurtCar = (c, dmg, by) => {
    _hurtCarLA(c, dmg, by);
    if (by && c && c !== P.car && dmg > 10) {
      const isCop = c.type === 'police';
      boostCrimeSignal(c.x, c.z, isCop ? 30 : 12, isCop ? 14 : 4, false);
      if (isCop && wanted === 0) setWanted(1);
    }
  };

  /* ---------- 4. TRAFFIC YIELDS & MOVES OUT OF POLICE WAY ---------- */
  function yieldToPolice(c, dt) {
    if (!wanted || !c || c.dead || c === P.car || c.type === 'police') return false;
    let threat = null;
    let bestD = 999;
    for (const cop of cars) {
      if (cop.type !== 'police' || !cop.ai || cop.dead) continue;
      const d = dist(c, cop);
      if (d > 38 || d < 0.1) continue;
      const cfx = Math.sin(cop.yaw), cfz = Math.cos(cop.yaw);
      const along = (c.x - cop.x) * cfx + (c.z - cop.z) * cfz;
      const lat = Math.abs((c.x - cop.x) * cfz - (c.z - cop.z) * cfx);
      /* Pull over if cop is coming from behind OR passing closely beside/ahead */
      if (along > -6 && along < 34 && lat < 9.5 && d < bestD) {
        bestD = d;
        threat = { cop, along, cfx, cfz };
      }
    }
    if (!threat) return false;

    const { cop, along, cfx, cfz } = threat;
    const crx = cfz, crz = -cfx;
    const side = ((c.x - cop.x) * crx + (c.z - cop.z) * crz) >= 0 ? 1 : -1;

    /* Pick a yield spot pushed strongly toward the side shoulder away from the cop's centerline */
    const escapeX = c.x + crx * side * 9.5 + cfx * (along > 0 && along < 12 ? 3.5 : 0);
    const escapeZ = c.z + crz * side * 9.5 + cfz * (along > 0 && along < 12 ? 3.5 : 0);
    const err = angDiff(Math.atan2(escapeX - c.x, escapeZ - c.z), c.yaw);
    const f = speedOf(c);
    const hitF = rayWorld({ x: c.x, y: 1.0, z: c.z }, { x: Math.sin(c.yaw), y: 0, z: Math.cos(c.yaw) }, 6);
    const want = hitF < 4.5 ? 0 : (bestD < 14 ? 2.5 : 7.5);
    const thr = clamp((want - f) * 0.45, -0.9, 0.72);
    driveCar(c, dt, thr, clamp(err * 2.6, -1, 1), want < 1 && Math.abs(f) < 1.2);
    return true;
  }

  const _trafficDriveLA = trafficDrive;
  trafficDrive = (c, dt) => {
    if (c.ai && c.ai.gasStation) return _trafficDriveLA(c, dt);
    if (c.ai && c.ai.towJob) return;
    if (yieldToPolice(c, dt)) return;
    _trafficDriveLA(c, dt);
  };

  /* Animate upgraded police LED lightbars & ground strobe pools */
  const _updateCarsLA = updateCars;
  updateCars = dt => {
    _updateCarsLA(dt);
    const now = performance.now();
    const strobe = (now % 260) < 130;
    const fastAlt = (now % 160) < 80;
    for (const c of cars) {
      if (c.type !== 'police' || !c.laRig) continue;
      const r = c.laRig;
      const on = !c.dead && (wanted > 0 || c.driver === 'player' || !!c.ai);
      r.lRed.visible = !on || strobe;
      r.lBlue.visible = !on || !strobe;
      r.lMid.visible = on && fastAlt;
      r.gRed.visible = on && strobe;
      r.gBlue.visible = on && !strobe;
      r.grR.visible = on && !strobe;
      r.grB.visible = on && strobe;
      r.pool.visible = on;
      if (on) {
        r.pool.material = strobe ? redPoolMat : bluePoolMat;
        r.pool.position.x = strobe ? -0.9 : 0.9;
      }
      if (on && c.lights && c.lights[0] && c.lights[1]) {
        c.lights[0].visible = false;
        c.lights[1].visible = false;
      }
    }
  };

  /* ---------- 5. ANIME × COMIC STYLE COMBINED EXPLOSIONS ---------- */
  const comicFx = [];
  const comicWordCache = {};
  const COMIC_WORDS = ['KABOOM!', 'BOOM!', 'KRAK!', 'BLAM!', 'DOOOM!', 'BAM!'];

  function makeComicWordTex(word) {
    if (comicWordCache[word]) return comicWordCache[word];
    const c = document.createElement('canvas');
    c.width = 512; c.height = 220;
    const g = c.getContext('2d');
    g.translate(256, 110);

    /* Jagged comic starburst backing panel */
    g.beginPath();
    const spikes = 16;
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2;
      const rx = i % 2 === 0 ? 228 : 155;
      const ry = i % 2 === 0 ? 96 : 58;
      const px = Math.cos(a) * rx;
      const py = Math.sin(a) * ry;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
    g.fillStyle = '#ffd83a';
    g.fill();
    g.lineWidth = 10;
    g.strokeStyle = '#0a0a10';
    g.stroke();

    /* Halftone dot accent inside panel */
    g.fillStyle = 'rgba(255, 70, 30, 0.35)';
    for (let dx = -150; dx <= 150; dx += 20) {
      for (let dy = -50; dy <= 50; dy += 18) {
        g.beginPath();
        g.arc(dx + ((dy / 18) % 2 ? 10 : 0), dy, 3.2, 0, Math.PI * 2);
        g.fill();
      }
    }

    /* Bold comic/anime lettering */
    g.font = '900 88px "Barlow Condensed", Impact, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.miterLimit = 2;
    g.lineWidth = 22;
    g.strokeStyle = '#08080e';
    g.strokeText(word, 6, 8);
    g.strokeText(word, 0, 0);

    const grad = g.createLinearGradient(0, -45, 0, 45);
    grad.addColorStop(0, '#fffef0');
    grad.addColorStop(0.45, '#ffbe2e');
    grad.addColorStop(1, '#ff2640');
    g.fillStyle = grad;
    g.fillText(word, 0, 0);

    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    comicWordCache[word] = tex;
    return tex;
  }

  /* Shared explosion geometries for fast GC-free bursts */
  const expCoreGeo = new T.SphereGeometry(1, 14, 12);
  const expRingGeo = new T.RingGeometry(0.72, 1.0, 28);
  const expSpikeGeo = new T.ConeGeometry(0.24, 3.0, 4);
  expSpikeGeo.translate(0, 1.5, 0);
  const expBurstGeo = (() => {
    const geo = new T.IcosahedronGeometry(1, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      const bump = 0.72 + Math.abs(Math.sin(vx * 7.1 + vy * 5.3 + vz * 6.7)) * 0.88;
      pos.setXYZ(i, vx * bump, vy * bump, vz * bump);
    }
    geo.computeVertexNormals();
    return geo;
  })();

  const expInkMat = new T.MeshBasicMaterial({ color: 0x09090f, side: T.BackSide });
  const expWhiteMat = new T.MeshBasicMaterial({ color: 0xfffef2, transparent: true, opacity: 1, toneMapped: false });
  const expGoldMat = new T.MeshBasicMaterial({ color: 0xffd426, transparent: true, opacity: 0.96, toneMapped: false });
  const expOrangeMat = new T.MeshBasicMaterial({ color: 0xff491c, transparent: true, opacity: 0.92, toneMapped: false });
  const expWireMat = new T.MeshBasicMaterial({ color: 0x0a0a10, wireframe: true });
  const expRingMatW = new T.MeshBasicMaterial({ color: 0xfff6d1, side: T.DoubleSide, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false });
  const expRingMatB = new T.MeshBasicMaterial({ color: 0x0b0b12, side: T.DoubleSide, transparent: true, opacity: 0.88, depthWrite: false });
  const expSmokeLight = new T.MeshBasicMaterial({ color: 0xf4eadc, transparent: true, opacity: 0.9 });
  const expSmokeDark = new T.MeshBasicMaterial({ color: 0x262130, transparent: true, opacity: 0.88 });

  function spawnAnimeComicExplosion(x, y, z, scale = 1.0) {
    /* Cap simultaneous explosions to stay buttery smooth */
    if (comicFx.length > 90) return;

    const grp = new T.Group();
    grp.position.set(x, Math.max(0.25, y), z);
    scene.add(grp);

    /* 1. White-hot cel core + gold shell + orange outer + black manga outline hull */
    const core = new T.Mesh(expCoreGeo, expWhiteMat.clone());
    core.scale.setScalar(0.6 * scale);
    const gold = new T.Mesh(expCoreGeo, expGoldMat.clone());
    gold.scale.setScalar(0.85 * scale);
    const outer = new T.Mesh(expCoreGeo, expOrangeMat.clone());
    outer.scale.setScalar(1.0 * scale);
    const outline = new T.Mesh(expCoreGeo, expInkMat);
    outline.scale.setScalar(1.16 * scale);
    grp.add(outer, outline, gold, core);

    /* 2. Spiky jagged comic starburst polygon with inked wireframe */
    const burst = new T.Mesh(expBurstGeo, expGoldMat.clone());
    burst.scale.setScalar(1.2 * scale);
    const burstWire = new T.Mesh(expBurstGeo, expWireMat);
    burstWire.scale.setScalar(1.24 * scale);
    burst.add(burstWire);
    grp.add(burst);

    /* 3. Dual anime shockwave rings (flat street ring + tilted dynamic slash ring) */
    const ring1 = new T.Mesh(expRingGeo, expRingMatW.clone());
    ring1.rotation.x = -Math.PI / 2;
    ring1.position.y = 0.14;
    const ring2 = new T.Mesh(expRingGeo, expRingMatB.clone());
    ring2.rotation.set(-Math.PI / 2.6, Math.random() * 1.4, Math.random() * 1.4);
    grp.add(ring1, ring2);

    /* 4. Sharp radial anime speed-line spikes blasting outward */
    const spikes = [];
    const spikeCount = 10;
    for (let i = 0; i < spikeCount; i++) {
      const sp = new T.Mesh(expSpikeGeo, i % 2 === 0 ? expWhiteMat.clone() : expOrangeMat.clone());
      const theta = (i / spikeCount) * Math.PI * 2 + rand(-0.2, 0.2);
      const phi = rand(0.28, 1.15);
      sp.rotation.set(phi, theta, rand(-0.2, 0.2));
      sp.scale.set(0.65 * scale, rand(0.9, 1.45) * scale, 0.65 * scale);
      grp.add(sp);
      spikes.push(sp);
    }

    /* 5. Billowing chunky cel-shaded smoke puffs with black ink rims */
    const puffs = [];
    for (let i = 0; i < 6; i++) {
      const pm = new T.Mesh(expCoreGeo, i % 2 === 0 ? expSmokeLight.clone() : expSmokeDark.clone());
      const rim = new T.Mesh(expCoreGeo, expInkMat);
      rim.scale.setScalar(1.12);
      pm.add(rim);
      const ang = (i / 6) * Math.PI * 2 + rand(-0.3, 0.3);
      const distR = rand(0.6, 2.2) * scale;
      pm.position.set(Math.cos(ang) * distR, rand(0.5, 2.2) * scale, Math.sin(ang) * distR);
      pm.scale.setScalar(rand(0.55, 1.1) * scale);
      grp.add(pm);
      puffs.push({ m: pm, vx: Math.cos(ang) * rand(2.5, 6.2) * scale, vy: rand(3.5, 8.2) * scale, vz: Math.sin(ang) * rand(2.5, 6.2) * scale });
    }

    /* 6. Comic book onomatopoeia pop-up word sprite ("KABOOM!", "BOOM!", etc.) */
    const word = pick(COMIC_WORDS);
    const wMat = new T.SpriteMaterial({ map: makeComicWordTex(word), transparent: true, depthWrite: false, toneMapped: false });
    const wSprite = new T.Sprite(wMat);
    wSprite.position.set(0, 3.6 * scale, 0);
    wSprite.scale.set(1, 0.43, 1);
    wMat.rotation = rand(-0.26, 0.26);
    grp.add(wSprite);

    comicFx.push({
      grp, core, gold, outer, outline, burst, ring1, ring2, spikes, puffs, wSprite,
      t: 0, dur: 1.05, scale,
    });

    /* Screen impact flash + manga radial speed lines + hitstop when near player */
    const d0 = Math.hypot(x - P.x, z - P.z);
    if (d0 < 55) {
      const amt = clamp((1 - d0 / 55) * scale, 0, 1);
      triggerComicImpact(amt);
      shake = Math.max(shake, amt * 1.15);
    }
    Audio_.tone(110, 0.16, clamp(0.45 - d0 / 120, 0, 0.45), 'sawtooth');
  }

  function updateComicFx(dt) {
    for (let i = comicFx.length - 1; i >= 0; i--) {
      const fx = comicFx[i];
      fx.t += dt;
      const u = fx.t / fx.dur;
      if (u >= 1) {
        fx.grp.traverse(o => {
          if (o.isMesh || o.isSprite) {
            if (o.material && o.material !== expInkMat && o.material !== expWireMat) {
              o.material.dispose();
            }
          }
        });
        scene.remove(fx.grp);
        comicFx.splice(i, 1);
        continue;
      }

      const sc = fx.scale;
      const snap = 1 - Math.pow(1 - Math.min(1, u * 3.1), 3);
      fx.core.scale.setScalar((0.8 + snap * 3.8) * sc);
      fx.gold.scale.setScalar((1.0 + snap * 5.2) * sc);
      fx.outer.scale.setScalar((1.2 + snap * 6.4) * sc);
      fx.outline.scale.setScalar((1.36 + snap * 6.9) * sc);

      const coreFade = clamp(1 - Math.max(0, u - 0.18) / 0.42, 0, 1);
      fx.core.material.opacity = coreFade;
      fx.gold.material.opacity = clamp(1 - Math.max(0, u - 0.25) / 0.5, 0, 1);
      fx.outer.material.opacity = clamp(1 - Math.max(0, u - 0.30) / 0.5, 0, 1);
      fx.outline.visible = u < 0.72;

      fx.burst.rotation.y += dt * 4.2;
      fx.burst.rotation.x += dt * 2.1;
      const burstSc = (1.1 + snap * 6.2) * sc * (u > 0.55 ? 1 - (u - 0.55) / 0.45 : 1);
      fx.burst.scale.setScalar(Math.max(0.01, burstSc));
      fx.burst.material.opacity = clamp(1 - u * 1.35, 0, 1);

      const rScale = (1.0 + Math.pow(u, 0.55) * 14.5) * sc;
      fx.ring1.scale.setScalar(rScale);
      fx.ring2.scale.setScalar(rScale * 0.88);
      fx.ring1.material.opacity = clamp(1 - u * 1.25, 0, 1);
      fx.ring2.material.opacity = clamp(1 - u * 1.35, 0, 1);

      for (const sp of fx.spikes) {
        const stretch = (1.0 + snap * 2.5) * sc;
        sp.scale.y = stretch;
        sp.material.opacity = clamp(1 - u * 1.8, 0, 1);
      }

      for (const pf of fx.puffs) {
        pf.m.position.x += pf.vx * dt;
        pf.m.position.y += pf.vy * dt;
        pf.m.position.z += pf.vz * dt;
        pf.vy *= 0.94;
        pf.m.scale.setScalar(pf.m.scale.x + dt * 2.2 * sc);
        pf.m.material.opacity = clamp(1 - Math.max(0, u - 0.25) / 0.75, 0, 1);
      }

      /* Elastic comic pop-in on the "KABOOM!" word sprite */
      const pop = u < 0.18 ? lerp(0.5, 1.22, u / 0.18) : u < 0.30 ? lerp(1.22, 1.0, (u - 0.18) / 0.12) : 1.0;
      const wW = 9.2 * sc * pop;
      fx.wSprite.scale.set(wW, wW * 0.43, 1);
      fx.wSprite.position.y = (3.4 + u * 4.5) * sc;
      fx.wSprite.material.opacity = clamp(1 - Math.max(0, u - 0.58) / 0.42, 0, 1);
    }
  }

  /* Hook both blast() and explode(c) so EVERY rocket, grenade, & car explosion is Anime × Comic! */
  const _blastLA = blast;
  blast = (x, y, z, radius, power) => {
    _blastLA(x, y, z, radius, power);
    spawnAnimeComicExplosion(x, y, z, clamp(radius / 7.5, 0.9, 1.85));
    /* Loud blasts immediately alert police dispatch */
    if (wanted > 0 || Math.hypot(x - P.x, z - P.z) < 40) {
      addHeat(wanted === 0 ? 0.55 : 0.25);
      markSpotted(x, z, 40);
    }
  };

  const _explodeLA = explode;
  explode = c => {
    const bx = c.x, by = (c.y || 0) + 0.7, bz = c.z;
    if (c && c.type === 'police' && !c.tdCounted && wanted > 0) {
      c.tdCounted = true;
      const inside = Math.max(0, 2 - (c.tdDeployed || 0));
      if (inside > 0) {
        lawTrack.tdWaveKills += inside;
        lawTrack.tdTotalKills += inside;
      }
    }
    _explodeLA(c);
    spawnAnimeComicExplosion(bx, by, bz, 1.45);
  };

  /* ---------- 6. IMPROVED HEAVY WEAPONS (MG, GATLING MINIGUN, BAZOOKA, FRAG GRENADE) ---------- */
  /* 8: Upgraded Heavy Machine Gun (M249 SAW Pro) */
  if (WEAPONS[8]) {
    Object.assign(WEAPONS[8], {
      name: 'Heavy Machine Gun',
      dmg: 38,
      rate: 0.058,
      range: 135,
      spread: 0.024,
      pellets: 1,
      auto: true,
      kick: 0.015,
      rl: 2.5,
    });
    MAG[8] = 150;
    clip[8] = Math.max(clip[8] || 0, 150);
  }
  /* 9: Upgraded Bazooka */
  if (WEAPONS[9]) {
    Object.assign(WEAPONS[9], {
      name: 'Bazooka',
      dmg: 0,
      rate: 0.95,
      range: 240,
      spread: 0,
      pellets: 0,
      kick: 0.13,
      rl: 1.85,
      proj: 'rocket',
      drive: true,
    });
    MAG[9] = 3;
    clip[9] = Math.max(clip[9] || 0, 3);
  }
  /* 10: Upgraded Frag Grenades */
  if (WEAPONS[10]) {
    Object.assign(WEAPONS[10], {
      name: 'Frag Grenade',
      dmg: 0,
      rate: 0.68,
      range: 46,
      spread: 0,
      pellets: 0,
      proj: 'grenade',
      rl: 0.35,
      drive: true,
    });
    MAG[10] = 6;
    clip[10] = Math.max(clip[10] || 0, 6);
  }

  /* Add brand new Gatling Minigun! */
  const MINIGUN_IDX = WEAPONS.length;
  WEAPONS.push({
    name: 'Gatling Minigun',
    dmg: 32,
    rate: 0.042,
    range: 120,
    spread: 0.036,
    pellets: 1,
    auto: true,
    kick: 0.011,
    rl: 3.0,
  });
  MAG.push(250);
  clip.push(250);
  const minigunParts = [
    [0.24, 0.24, 0.56, 0, -0.02, -0.06],
    [0.055, 0.055, 0.88, -0.075, 0.055, 0.62],
    [0.055, 0.055, 0.88, 0.075, 0.055, 0.62],
    [0.055, 0.055, 0.88, -0.075, -0.055, 0.62],
    [0.055, 0.055, 0.88, 0.075, -0.055, 0.62],
    [0.055, 0.055, 0.88, 0, 0.095, 0.62],
    [0.055, 0.055, 0.88, 0, -0.095, 0.62],
    [0.22, 0.22, 0.12, 0, 0, 0.92],
    [0.30, 0.26, 0.24, 0, -0.22, -0.02],
  ];
  GUNS.push(minigunParts);
  gunGeo.push(merge(minigunParts.map(([w, h, d, x = 0, y = 0, z = 0]) => gbox(w, h, d, x, y, z))));
  EXTRA.push([steelM, []]);
  extraG.push(merge([gbox(0.08, 0.08, 0.4, 0, 0.14, 0.1)]));
  GUNICON[MINIGUN_IDX] = gunPic(r => {
    r(18, 18, 36, 22, '#4a5260');
    r(54, 15, 62, 6, '#d9dde6');
    r(54, 24, 62, 6, '#b0b8c8');
    r(54, 33, 62, 6, '#d9dde6');
    r(104, 13, 8, 28, '#ff9d2e');
    r(26, 40, 22, 16, '#ffb347');
  });
  SHOPS.guns.splice(SHOPS.guns.length - 1, 0, ['Gatling Minigun (500 rounds)', 5200, () => { save.owned[MINIGUN_IDX] = true; save.ammo[MINIGUN_IDX] += 500; }, MINIGUN_IDX]);
  normalise();

  /* Gift starter heavy arsenal once so player can use MG, Minigun, Bazooka & Grenades immediately */
  if (!save.arsenalV1) {
    save.arsenalV1 = 1;
    save.owned[8] = true; save.ammo[8] = Math.max(save.ammo[8] || 0, 300); clip[8] = MAG[8];
    save.owned[9] = true; save.ammo[9] = Math.max(save.ammo[9] || 0, 18); clip[9] = MAG[9];
    save.owned[10] = true; save.ammo[10] = Math.max(save.ammo[10] || 0, 18); clip[10] = MAG[10];
    save.owned[MINIGUN_IDX] = true; save.ammo[MINIGUN_IDX] = Math.max(save.ammo[MINIGUN_IDX] || 0, 500); clip[MINIGUN_IDX] = MAG[MINIGUN_IDX];
    persist();
  }

  /* Upgraded glowing Rocket (Bazooka) & Frag Grenade projectiles (shared geometries for fast GC-free shots) */
  const warheadMat = new T.MeshBasicMaterial({ color: 0xffd23f, toneMapped: false });
  const fuseRedMat = new T.MeshBasicMaterial({ color: 0xff2b3d, toneMapped: false });
  const rBodyGeo = gbox(0.22, 0.22, 0.92);
  const rTipGeo = new T.ConeGeometry(0.16, 0.36, 8).rotateX(Math.PI / 2);
  const rFin1Geo = gbox(0.56, 0.04, 0.24);
  const rFin2Geo = gbox(0.04, 0.56, 0.24);
  const gShellGeo = new T.SphereGeometry(0.22, 10, 8);
  const gBandGeo = gbox(0.46, 0.06, 0.46);
  const gFuseGeo = new T.SphereGeometry(0.09, 8, 6);
  const jetConeGeo = new T.ConeGeometry(0.18, 0.9, 8).rotateX(-Math.PI / 2);
  jetConeGeo.translate(0, 0, -0.58);
  const jetConeMat = new T.MeshBasicMaterial({ color: 0xff7b24, transparent: true, opacity: 0.9, toneMapped: false });

  launch = w => {
    const eye = new T.Vector3(), dir = new T.Vector3();
    camera.getWorldPosition(eye);
    camera.getWorldDirection(dir);
    const from = new T.Vector3(P.x + Math.sin(camYaw) * 0.4, P.y + 1.55, P.z + Math.cos(camYaw) * 0.4);
    const t = Math.min(rayWorld(eye, dir, 190), dir.y < 0 ? eye.y / -dir.y : 190);
    const aim = eye.clone().addScaledVector(dir, t);
    const v = aim.sub(from).normalize();
    from.addScaledVector(v, 1.15);

    const rocket = w.proj === 'rocket';
    const grp = new T.Group();
    if (rocket) {
      /* Detailed Bazooka warhead with glowing tip, body, tail fins & jet flame cone */
      const body = new T.Mesh(rBodyGeo, gunOlive);
      const tip = new T.Mesh(rTipGeo, warheadMat);
      tip.position.z = 0.60;
      const fin1 = new T.Mesh(rFin1Geo, bullbarM);
      fin1.position.z = -0.34;
      const fin2 = new T.Mesh(rFin2Geo, bullbarM);
      fin2.position.z = -0.34;
      const jet = new T.Mesh(jetConeGeo, jetConeMat);
      grp.add(body, tip, fin1, fin2, jet);
      grp.position.copy(from);
      grp.lookAt(from.clone().add(v));
      Audio_.noise(0.5, 0.65, 520);
      Audio_.tone(150, 0.22, 0.28, 'sawtooth');
      /* Backblast smoke puff */
      puff('smoke', P.x - v.x * 1.4, P.y + 1.5, P.z - v.z * 1.4, 6, 1.4, 0.45, 0.9, 0.3);
    } else {
      /* Chunky Frag Grenade with blinking red fuse LED */
      const shell = new T.Mesh(gShellGeo, gunOlive);
      const band = new T.Mesh(gBandGeo, warheadMat);
      const fuse = new T.Mesh(gFuseGeo, fuseRedMat);
      fuse.position.y = 0.24;
      grp.add(shell, band, fuse);
      grp.position.copy(from);
      Audio_.tone(620, 0.05, 0.14, 'triangle');
    }
    scene.add(grp);
    const vel = v.multiplyScalar(rocket ? 76 : 25);
    if (!rocket) vel.y += 7.5;
    projectiles.push({ m: grp, v: vel, rocket, t: rocket ? 3.8 : 1.75, laUp: true });
  };

  updateProjectiles = dt => {
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const q = projectiles[i], p = q.m.position;
      q.t -= dt;
      if (!q.rocket) q.v.y -= 19 * dt;
      const step = q.v.length() * dt;
      const dir = q.v.clone().normalize();
      const wall = rayWorld(p, dir, step + 0.25) < step + 0.25;
      let boom = q.t <= 0;
      if (q.rocket) {
        if (wall || p.y + q.v.y * dt <= 0.15) boom = true;
        for (const c of cars) if (c !== P.car && !c.dead && Math.hypot(c.x - p.x, (c.y || 0) + 1 - p.y, c.z - p.z) < 2.6) boom = true;
        for (const d of peds) if (!d.dead && Math.hypot(d.x - p.x, 1.1 - p.y, d.z - p.z) < 1.25) boom = true;
        puff('smoke', p.x, p.y, p.z, 1, 0.28, 0.36, 0.72, 0.1);
        if (Math.random() < 0.75) puff('fire', p.x, p.y, p.z, 1, 0.16, 0.22, 0.18, 0);
      } else {
        if (wall) { q.v.x *= -0.45; q.v.z *= -0.45; Audio_.tone(980, 0.03, 0.1, 'square'); }
        if (p.y + q.v.y * dt <= 0.22) {
          p.y = 0.22;
          if (Math.abs(q.v.y) > 2.2) Audio_.tone(860, 0.03, 0.08, 'square');
          q.v.y = Math.abs(q.v.y) * 0.42;
          q.v.x *= 0.65; q.v.z *= 0.65;
        }
        q.m.rotation.x += dt * 11;
        q.m.rotation.z += dt * 6;
        /* Direct hit on vehicle/enemy accelerates detonation */
        for (const c of cars) if (c !== P.car && !c.dead && Math.hypot(c.x - p.x, (c.y || 0) + 1 - p.y, c.z - p.z) < 1.8) boom = true;
      }
      if (boom) {
        scene.remove(q.m);
        if (q.m.geometry) q.m.geometry.dispose();
        projectiles.splice(i, 1);
        blast(p.x, Math.max(0, p.y - 0.3), p.z, q.rocket ? 12 : 10, q.rocket ? 420 : 340);
      } else {
        p.addScaledVector(q.v, dt);
      }
    }
  };

  /* Quick-throw grenade & heavy weapon buttons */
  const quickBar = document.createElement('div');
  quickBar.id = 'la-quick';
  const quickSpecs = [
    { idx: 8, label: 'MG', cls: '' },
    { idx: MINIGUN_IDX, label: 'MINI', cls: '' },
    { idx: 9, label: 'RPG', cls: '' },
    { idx: 10, label: 'NADE', cls: 'nade', throwNow: true },
  ];
  const quickBtns = [];
  function throwQuickGrenade() {
    if (state !== 'play' || (save.ammo[10] || 0) <= 0) {
      banner('', 'Out of grenades — visit Gill & Son', '#ffb347', 1.4);
      return;
    }
    const prevW = P.weapon;
    P.weapon = 10;
    clip[10] = Math.max(clip[10] || 0, 1);
    save.ammo[10]--;
    clip[10]--;
    P.cool = 0.55;
    P.aim = 0.7;
    launch(WEAPONS[10]);
    if (prevW !== 10) P.weapon = prevW;
  }
  for (const s of quickSpecs) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = s.cls;
    b.textContent = s.label;
    b.onclick = e => {
      e.preventDefault();
      e.stopPropagation();
      if (state !== 'play') return;
      if (s.throwNow) {
        if (P.weapon === 10) throwQuickGrenade();
        else { P.weapon = 10; Audio_.tone(700, 0.04, 0.1); }
      } else {
        P.weapon = s.idx;
        Audio_.tone(700, 0.04, 0.1);
      }
    };
    quickBar.appendChild(b);
    quickBtns.push({ b, s });
  }
  appHost.appendChild(quickBar);

  window.addEventListener('keydown', e => {
    if (state !== 'play') return;
    if (e.code === 'KeyG' && !P.car && !(document.activeElement && document.activeElement.matches && document.activeElement.matches('input, textarea, select'))) {
      e.preventDefault();
      throwQuickGrenade();
    }
  });

  /* Subtle grenade trajectory preview arc when aiming Frag Grenade */
  const arcPts = Array.from({ length: 16 }, () => new T.Vector3());
  const arcGeo = new T.BufferGeometry().setFromPoints(arcPts);
  const arcLine = new T.Line(arcGeo, new T.LineBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.75 }));
  arcLine.frustumCulled = false;
  arcLine.visible = false;
  scene.add(arcLine);

  function updateGrenadeArc() {
    const show = state === 'play' && P.weapon === 10 && !P.car && (save.ammo[10] || 0) > 0;
    arcLine.visible = show;
    if (!show) return;
    const eye = new T.Vector3(), dir = new T.Vector3();
    camera.getWorldPosition(eye);
    camera.getWorldDirection(dir);
    const from = new T.Vector3(P.x + Math.sin(camYaw) * 0.4, P.y + 1.55, P.z + Math.cos(camYaw) * 0.4);
    const t = Math.min(rayWorld(eye, dir, 190), dir.y < 0 ? eye.y / -dir.y : 190);
    const aim = eye.clone().addScaledVector(dir, t);
    const v = aim.sub(from).normalize().multiplyScalar(25);
    v.y += 7.5;
    from.addScaledVector(v.clone().normalize(), 1.1);
    const arr = arcGeo.attributes.position.array;
    for (let i = 0; i < 16; i++) {
      const ti = i * 0.08;
      arr[i * 3] = from.x + v.x * ti;
      arr[i * 3 + 1] = Math.max(0.15, from.y + v.y * ti - 9.5 * ti * ti);
      arr[i * 3 + 2] = from.z + v.z * ti;
    }
    arcGeo.attributes.position.needsUpdate = true;
  }

  /* ---------- 7. MINIMAP TRACK & FIND OVERLAY ---------- */
  const _drawMapLA = drawMap;
  drawMap = (g, size, view, cx, cz, rot, clampR) => {
    _drawMapLA(g, size, view, cx, cz, rot, clampR);
    if (!wanted) return;
    const s = size / view;
    const cos = Math.cos(rot), sin = Math.sin(rot);
    const to = (x, z) => {
      const dx = (x - cx) * s, dz = (z - cz) * s;
      return [size / 2 + dx * cos - dz * sin, size / 2 + dx * sin + dz * cos];
    };

    g.save();
    /* Clip to circular minimap */
    if (clampR) {
      g.beginPath();
      g.arc(size / 2, size / 2, size / 2 - 4, 0, Math.PI * 2);
      g.clip();
    }

    /* 1. Sweeping dispatch radar pulse ring */
    if (lawTrack.sweepAge < 1.8) {
      const [sx, sy] = to(lawTrack.sweepOrigin.x, lawTrack.sweepOrigin.z);
      const u = lawTrack.sweepAge / 1.8;
      g.beginPath();
      g.arc(sx, sy, (10 + u * 110) * s, 0, Math.PI * 2);
      g.strokeStyle = `rgba(63, 224, 197, ${(1 - u) * 0.8})`;
      g.lineWidth = 3;
      g.stroke();
    }

    /* 2. Last Known Position (LKP) search circle */
    if (lawTrack.mode !== 'spotted') {
      const [lx, ly] = to(lawTrack.lkp.x, lawTrack.lkp.z);
      g.beginPath();
      g.arc(lx, ly, lawTrack.searchRadius * s, 0, Math.PI * 2);
      g.fillStyle = lawTrack.mode === 'evading' ? 'rgba(63, 224, 197, 0.08)' : 'rgba(255, 179, 71, 0.12)';
      g.fill();
      g.setLineDash([7, 5]);
      g.strokeStyle = lawTrack.mode === 'evading' ? '#3fe0c5' : '#ffb347';
      g.lineWidth = 2.5;
      g.stroke();
      g.setLineDash([]);
    }

    /* 3. Police cruiser directional chevrons + forward searchlight cones */
    const strobe = (performance.now() % 260) < 130;
    for (const c of cars) {
      if (c.type !== 'police' || c.dead || !c.ai) continue;
      const [ux, uy] = to(c.x, c.z);
      const ang = rot + Math.PI - c.yaw;
      g.save();
      g.translate(ux, uy);
      g.rotate(ang);
      /* Forward search cone */
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, 26 * s, -Math.PI / 2 - 0.36, -Math.PI / 2 + 0.36);
      g.closePath();
      g.fillStyle = strobe ? 'rgba(255, 70, 90, 0.24)' : 'rgba(70, 140, 255, 0.24)';
      g.fill();
      /* Flashing chevron arrow */
      g.beginPath();
      g.moveTo(0, -10);
      g.lineTo(7, 8);
      g.lineTo(0, 4);
      g.lineTo(-7, 8);
      g.closePath();
      g.strokeStyle = '#05070c';
      g.lineWidth = 3;
      g.stroke();
      g.fillStyle = strobe ? '#ff3a4d' : '#408dff';
      g.fill();
      g.restore();
    }
    g.restore();
  };

  /* ---------- 8. HUD & TICK LOOP INTEGRATION ---------- */
  const _updateHudLA = updateHud;
  updateHud = dt => {
    _updateHudLA(dt);
    if (hpNumEl) {
      hpNumEl.textContent = `${Math.max(0, Math.round(P.hp))}/${TARGET_HP}`;
    }
    if (wanted > 0 && state === 'play') {
      dispatchEl.className = 'on ' + lawTrack.mode;
      const wNum = Math.max(1, lawTrack.tdWave || 1);
      const label = lawTrack.tdWaveDelay > 0 ? `WAVE ${wNum + 1} · ${Math.ceil(lawTrack.tdWaveDelay)}S`
        : siegeActive ? `WAVE ${wNum} · SIEGE`
        : lawTrack.mode === 'spotted' ? `WAVE ${wNum} · ACTIVE`
        : lawTrack.mode === 'tracking' ? `WAVE ${wNum} · TRACK`
        : lawTrack.mode === 'searching' ? `WAVE ${wNum} · SWEEP`
        : 'EVADING';
      dState.textContent = label;
      const dTxt = lawTrack.nearest < 500 ? `${Math.round(lawTrack.nearest)}m` : '--';
      const goal = Math.max(1, lawTrack.tdCarsGoal || 1);
      dMeta.textContent = `${lawTrack.unitCount}/${goal} CAR${goal === 1 ? '' : 'S'}${heli.visible ? '+AIR' : ''} · ${dTxt}`;
      dFill.style.width = `${Math.round(lawTrack.confidence)}%`;
      dDet.textContent = `DET ${Math.round(lawTrack.detection)}% · PERS ${Math.round(lawTrack.persistence)}%`;
      dBatch.textContent = `KO ${lawTrack.tdWaveKills}/${lawTrack.tdKillGoal} · PWR LV${lawTrack.tdPowerLevel}`;
    } else {
      dispatchEl.className = '';
    }
    for (const { b, s } of quickBtns) {
      b.classList.toggle('on', P.weapon === s.idx);
    }
  };

  const _tickLA = tick;
  tick = raw => {
    if (hitstopT > 0) {
      hitstopT = Math.max(0, hitstopT - Math.min(0.05, raw || 0.016));
      updateComicFx((raw || 0.016) * 0.25);
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, raw || 0.016));
    _tickLA(raw);
    updateComicFx(dt);
    updateGrenadeArc();
    if (flashTimer > 0) flashTimer -= dt;
  };

  window.__lawArsenal = {
    track: lawTrack,
    spawnBlast: spawnAnimeComicExplosion,
    findCopSpawn,
    upgradePoliceCar,
    minigunIdx: MINIGUN_IDX,
    throwGrenade: throwQuickGrenade,
    get maxHp() { return TARGET_HP; },
  };
}
