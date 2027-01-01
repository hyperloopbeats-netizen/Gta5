/* ================================================================================
   PIPELINE: Streaming, light-pooling, reflection-gating, spatial chunk culling,
   and frame-budget controller so Saltline runs smoothly while flying AND at home
   on every device (including the lowest quality setting).

   Loaded LAST in build.py MODULES so it governs every prior engine/feature module.
   ================================================================================ */
(() => {
  const MAX_HW_POINTS_HIGH = 3;
  const MAX_HW_POINTS_LOW = 2;
  const CHUNK_SIZE = 96;
  const STREAM_TOGGLES_PER_FRAME = 14;
  const RESIZE_COOLDOWN_MS = 3000;
  const LOW_RES_TIERS = [0.65, 0.8, 1.0];

  let emergency = false;
  let slowEmergency = false;   /* true when only slow frames turned emergency on, so it can end */
  let emergencyTimer = 0;
  let frameCount = 0;
  let avgFrameMs = 16.6;
  let lastFrameNow = performance.now();
  let lastResizeAt = 0;
  let lastLockedScale = 1;
  let cubeTick = 0;
  let directPass = false;

  const tmpPos = new T.Vector3();
  const tmpCamPos = new T.Vector3();
  const tmpBox = new T.Box3();
  const tmpCenter = new T.Vector3();

  /* ---------- 1. VIRTUAL LIGHT DIRECTOR (collapses 20+ lights -> max 2-3 hw lights) ---------- */
  const virtualPoints = [];
  const virtualSpots = [];
  const hwPointPool = [];
  let hwSpot = null;
  let hwSpotTarget = null;
  let lightsPooled = false;

  function collectAndPoolLights() {
    if (lightsPooled) return;
    lightsPooled = true;

    const toDetach = [];
    scene.traverse(obj => {
      if (obj.userData && obj.userData.pipePool) return;
      if (obj.isPointLight) {
        toDetach.push({ light: obj, parent: obj.parent, kind: 'point' });
      } else if (obj.isSpotLight) {
        toDetach.push({ light: obj, parent: obj.parent, kind: 'spot' });
      }
    });

    for (const item of toDetach) {
      if (item.parent) item.parent.remove(item.light);
      if (item.kind === 'point') {
        virtualPoints.push({ light: item.light, parent: item.parent });
      } else {
        virtualSpots.push({ light: item.light, parent: item.parent, target: item.light.target });
        if (item.light.target && item.light.target.parent) {
          item.light.target.parent.remove(item.light.target);
        }
      }
    }

    for (let i = 0; i < MAX_HW_POINTS_HIGH; i++) {
      const pl = new T.PointLight(0xffffff, 0, 24, 1.4);
      pl.castShadow = false;
      pl.userData.pipePool = true;
      scene.add(pl);
      hwPointPool.push(pl);
    }

    hwSpotTarget = new T.Object3D();
    hwSpotTarget.userData.pipePool = true;
    hwSpot = new T.SpotLight(0xfff1d6, 0, 46, 0.62, 0.55, 1.4);
    hwSpot.castShadow = false;
    hwSpot.target = hwSpotTarget;
    hwSpot.userData.pipePool = true;
    scene.add(hwSpot, hwSpotTarget);
  }

  function updateLightDirector(isLow, isAir) {
    if (!lightsPooled) collectAndPoolLights();
    camera.getWorldPosition(tmpCamPos);

    const budget = emergency ? 1 : (isLow || isAir ? MAX_HW_POINTS_LOW : MAX_HW_POINTS_HIGH);
    const ranked = [];

    for (let i = 0; i < virtualPoints.length; i++) {
      const entry = virtualPoints[i];
      const l = entry.light;
      if (l.intensity <= 0.02 || !l.visible) continue;
      if (entry.parent && entry.parent !== scene && entry.parent.matrixWorld) {
        tmpPos.copy(l.position).applyMatrix4(entry.parent.matrixWorld);
      } else {
        tmpPos.copy(l.position);
      }
      const dx = tmpPos.x - tmpCamPos.x;
      const dy = tmpPos.y - tmpCamPos.y;
      const dz = tmpPos.z - tmpCamPos.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      const maxD = (l.distance || 30) + 45;
      if (d2 > maxD * maxD) continue;
      const score = l.intensity / (1 + d2 * 0.004);
      ranked.push({ l, x: tmpPos.x, y: tmpPos.y, z: tmpPos.z, score });
    }

    if (ranked.length > 1) ranked.sort((a, b) => b.score - a.score);

    for (let i = 0; i < hwPointPool.length; i++) {
      const hw = hwPointPool[i];
      if (i < budget && i < ranked.length) {
        const src = ranked[i];
        hw.intensity = src.l.intensity;
        hw.color.copy(src.l.color);
        hw.distance = src.l.distance || 24;
        hw.decay = src.l.decay !== undefined ? src.l.decay : 1.4;
        hw.position.set(src.x, src.y, src.z);
      } else {
        hw.intensity = 0;
      }
    }

    /* SpotLight budget: off on Low / Emergency / Air */
    if (!hwSpot) return;
    if (isLow || emergency || isAir || !virtualSpots.length) {
      hwSpot.intensity = 0;
      return;
    }
    let bestSpot = null, bestSpotScore = 0;
    for (let i = 0; i < virtualSpots.length; i++) {
      const vs = virtualSpots[i], l = vs.light;
      if (l.intensity <= 0.05) continue;
      if (l.intensity > bestSpotScore) { bestSpotScore = l.intensity; bestSpot = vs; }
    }
    if (bestSpot) {
      hwSpot.intensity = bestSpot.light.intensity;
      hwSpot.color.copy(bestSpot.light.color);
      hwSpot.distance = bestSpot.light.distance;
      hwSpot.angle = bestSpot.light.angle;
      hwSpot.penumbra = bestSpot.light.penumbra;
      hwSpot.decay = bestSpot.light.decay;
      hwSpot.position.copy(bestSpot.light.position);
      if (bestSpot.target) {
        hwSpotTarget.position.copy(bestSpot.target.position);
        hwSpotTarget.updateMatrixWorld();
      }
    } else {
      hwSpot.intensity = 0;
    }
  }

  /* ---------- 2. SPATIAL CHUNK STREAMER & STATIC MATRIX FREEZE ---------- */
  const chunks = new Map();
  let streamList = [];
  let chunksReady = false;
  let activeChunkCount = 0;
  let lastPlayerCellKey = '';

  const NEVER_STREAM = new Set([
    typeof sky !== 'undefined' ? sky : null,
    typeof sea !== 'undefined' ? sea : null,
    typeof hemi !== 'undefined' ? hemi : null,
    typeof sun !== 'undefined' ? sun : null,
    typeof skyline !== 'undefined' ? skyline : null,
    typeof cubeCam !== 'undefined' ? cubeCam : null,
    typeof spLines !== 'undefined' ? spLines : null,
    typeof spDots !== 'undefined' ? spDots : null,
    typeof water14 !== 'undefined' ? water14 : null,
    typeof frontDoor !== 'undefined' ? frontDoor : null,
    typeof gdoor !== 'undefined' ? gdoor : null,
    typeof gate14 !== 'undefined' ? gate14 : null,
    typeof homeTop !== 'undefined' ? homeTop : null,
    typeof upper !== 'undefined' ? upper : null,
    typeof P !== 'undefined' && P ? P.mesh : null,
  ].filter(Boolean));

  function buildChunkGrid() {
    if (chunksReady) return;
    chunksReady = true;

    const carMeshes = new Set();
    if (typeof cars !== 'undefined') for (const c of cars) if (c.mesh) carMeshes.add(c.mesh);
    const pedMeshes = new Set();
    if (typeof peds !== 'undefined') for (const p of peds) if (p.mesh) pedMeshes.add(p.mesh);
    const pickupMeshes = new Set();
    if (typeof pickups !== 'undefined') for (const k of pickups) if (k.m) pickupMeshes.add(k.m);
    const placedMeshes = new Set();
    if (typeof placedG !== 'undefined') for (const q of placedG) if (q.g) placedMeshes.add(q.g);

    const children = scene.children.slice();
    for (let i = 0; i < children.length; i++) {
      const o = children[i];
      if (!o || o.isLight || o.isCamera || o.isPoints || o.isLineSegments || o.isSprite) continue;
      if (o.userData && (o.userData.dyn || o.userData.pipePool || o.userData.noStream)) continue;
      if (NEVER_STREAM.has(o) || carMeshes.has(o) || pedMeshes.has(o) || pickupMeshes.has(o) || placedMeshes.has(o)) continue;
      if (o.isInstancedMesh && o.frustumCulled === false) continue;
      if (typeof mate !== 'undefined' && mate && o === mate.mesh) continue;
      if (typeof dog14 !== 'undefined' && dog14 && o === dog14.g) continue;
      if (typeof pet !== 'undefined' && pet && o === pet.m) continue;

      /* Only stream verified static scenery (leaf meshes, still14, or pipeStatic groups) so moving actors never stall */
      const isStaticCandidate = (o.isMesh && !o.children.length) || (o.userData && o.userData.pipeStatic === true) || (typeof still14 !== 'undefined' && o === still14);
      if (!isStaticCandidate) continue;

      /* Compute world center & span; skip huge global ground/ocean planes (> 420m) */
      o.updateMatrixWorld(true);
      tmpBox.setFromObject(o);
      if (tmpBox.isEmpty()) continue;
      const sx = tmpBox.max.x - tmpBox.min.x;
      const sz = tmpBox.max.z - tmpBox.min.z;
      if (sx > 420 || sz > 420) continue;

      tmpBox.getCenter(tmpCenter);
      /* Skip the immediate home lot shell so roof/walls never pop out on arrival */
      if (typeof HM !== 'undefined' && HM && tmpCenter.x > HM.x0 - 20 && tmpCenter.x < HM.g1 + 20 && tmpCenter.z > HM.z0 - 22 && tmpCenter.z < HM.z1 + 28) {
        continue;
      }

      /* Freeze static transform recalculation on static meshes & pipeStatic children */
      if (o.isMesh && !o.children.length) {
        o.matrixAutoUpdate = false;
        o.updateMatrix();
      } else if (o.userData && o.userData.pipeStatic) {
        o.traverse(ch => {
          if (ch.isMesh) { ch.matrixAutoUpdate = false; ch.updateMatrix(); }
        });
      }

      const cx = Math.floor(tmpCenter.x / CHUNK_SIZE);
      const cz = Math.floor(tmpCenter.z / CHUNK_SIZE);
      const key = cx + ',' + cz;
      let cell = chunks.get(key);
      if (!cell) {
        cell = {
          key,
          cx,
          cz,
          wx: (cx + 0.5) * CHUNK_SIZE,
          wz: (cz + 0.5) * CHUNK_SIZE,
          objs: [],
          vis: true,
          distSq: 0,
          x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity,
        };
        chunks.set(key, cell);
        streamList.push(cell);
      }
      cell.objs.push(o);
      /* the cell remembers how far its things really reach, so a long fence or wall is measured from its nearest end */
      cell.x0 = Math.min(cell.x0, tmpBox.min.x); cell.x1 = Math.max(cell.x1, tmpBox.max.x);
      cell.z0 = Math.min(cell.z0, tmpBox.min.z); cell.z1 = Math.max(cell.z1, tmpBox.max.z);
    }
    activeChunkCount = streamList.length;
  }

  function updateChunkStreaming(isLow, isAir) {
    if (!chunksReady) buildChunkGrid();
    if (!streamList.length) return;

    const px = P.x, pz = P.z;
    const cellKey = Math.floor(px / 16) + ',' + Math.floor(pz / 16) + ':' + (isLow ? 1 : 0) + ':' + (isAir ? 1 : 0);
    const farDist = emergency ? 185 : isLow ? (isAir ? 225 : 250) : (isAir ? 290 : 380);
    const farSq = farDist * farDist;

    let toggles = 0;
    let visCount = 0;

    if (cellKey !== lastPlayerCellKey || (frameCount & 7) === 0) {
      lastPlayerCellKey = cellKey;
      for (let i = 0; i < streamList.length; i++) {
        const c = streamList[i];
        /* distance to the nearest edge of what the cell holds, from you and from the camera, whichever is closer */
        const ex = Math.max(c.x0 - px, 0, px - c.x1), ez = Math.max(c.z0 - pz, 0, pz - c.z1);
        const cxp = camera.position.x, czp = camera.position.z;
        const fx = Math.max(c.x0 - cxp, 0, cxp - c.x1), fz = Math.max(c.z0 - czp, 0, czp - c.z1);
        c.distSq = Math.min(ex * ex + ez * ez, fx * fx + fz * fz);
      }
    }

    for (let i = 0; i < streamList.length; i++) {
      const c = streamList[i];
      const wantVis = c.distSq <= farSq;
      /* anything close (where you could walk into it) appears at once, never held back by the per-frame limit */
      if (wantVis !== c.vis && (toggles < STREAM_TOGGLES_PER_FRAME || (wantVis && c.distSq < 160 * 160))) {
        c.vis = wantVis;
        for (let j = 0; j < c.objs.length; j++) c.objs[j].visible = wantVis;
        toggles++;
      }
      if (c.vis) visCount++;
    }
    activeChunkCount = visCount;
  }

  /* ---------- 3. SAFE REFLECTION GATE (stops CubeCamera/PMREM stalls on Low & Flight) ---------- */
  const _origRenderProbe = typeof renderProbe === 'function' ? renderProbe : null;
  if (_origRenderProbe) {
    renderProbe = () => {
      const q = save.vfxQ || 'auto';
      const isLow = q === 'low' || DEVICE === 'low' || emergency;
      const isMed = q === 'med';
      if (isLow || isMed || (typeof VIEW_TIER !== 'undefined' && (VIEW_TIER.air || VIEW_TIER.fast))) {
        return;
      }
      /* Run at most 1 cube face every 45 frames while calmly on foot/cruising */
      if (probeReady && ++cubeTick % 45 !== 0) return;
      if (typeof renderer !== 'undefined' && renderer.shadowMap && renderer.shadowMap.needsUpdate) return;
      _origRenderProbe();
    };
  }

  /* ---------- 4. UNIFIED LOW-CRASH PRESENT PIPELINE (bypasses fxRT on Low, locks res tiers) ---------- */
  const _origPresent = typeof present === 'function' ? present : null;
  let shadowSkip = 0;

  function quantizeScale(s) {
    if (s <= 0.72) return LOW_RES_TIERS[0];
    if (s <= 0.88) return LOW_RES_TIERS[1];
    return LOW_RES_TIERS[2];
  }

  if (_origPresent) {
    present = () => {
      frameCount++;
      const now = performance.now();
      const rawMs = now - lastFrameNow;
      lastFrameNow = now;
      if (rawMs > 0 && rawMs < 250) {
        avgFrameMs = avgFrameMs * 0.92 + rawMs * 0.08;
      }

      /* Watchdog: if average frame time > 48ms for ~2s, enter emergency smooth mode */
      if (state === 'play' && avgFrameMs > 48) {
        emergencyTimer += Math.min(rawMs, 100) * 0.001;
        if (emergencyTimer > 2.2 && !emergency) {
          emergency = true;
          slowEmergency = true;
          window.__pipeEmergency = true;
        }
      } else if (avgFrameMs < 26) {
        /* smooth frames wear the timer down; after about 9 s of them a slow-frame emergency ends.
           Emergencies from a render error or a lost WebGL context stay on. */
        emergencyTimer = Math.max(0, emergencyTimer - Math.min(rawMs, 100) * 0.001 * (emergency ? 0.25 : 1));
        if (emergency && slowEmergency && emergencyTimer === 0) {
          emergency = false;
          slowEmergency = false;
          window.__pipeEmergency = false;
        }
      }

      const q = save.vfxQ || 'auto';
      const isLow = q === 'low' || DEVICE === 'low' || emergency;
      const isAir = typeof VIEW_TIER !== 'undefined' && !!VIEW_TIER.air;
      const isFast = typeof VIEW_TIER !== 'undefined' && !!VIEW_TIER.fast;

      /* Feed view tier, spatial chunks, and dynamic light pool before rendering */
      if (typeof updateViewTier === 'function') updateViewTier();
      if (state === 'play' || state === 'down' || state === 'title') {
        updateChunkStreaming(isLow, isAir);
      }
      updateLightDirector(isLow, isAir);

      /* Smart shadow throttling (keeps last cached map while airborne) */
      shadowSkip++;
      if (emergency || (isLow && isAir)) {
        renderer.shadowMap.needsUpdate = false;
      } else if (isLow) {
        renderer.shadowMap.needsUpdate = (shadowSkip % (isFast ? 10 : 6)) === 0;
      } else if (isAir) {
        renderer.shadowMap.needsUpdate = (shadowSkip % 10) === 0;
      } else if (isFast) {
        renderer.shadowMap.needsUpdate = (shadowSkip % 4) === 0;
      } else {
        renderer.shadowMap.needsUpdate = (shadowSkip % (TOUCH ? 3 : 2)) === 0;
      }

      /* Tighten camera far plane & fog cleanly while airborne on Low/Emergency */
      if (isLow && isAir && scene.fog) {
        scene.fog.near = Math.min(scene.fog.near, 52);
        scene.fog.far = Math.min(scene.fog.far, 205);
        if (camera.far > 235) {
          camera.far = 235;
          camera.updateProjectionMatrix();
        }
      }

      /* Direct single-pass render on Low/Emergency -> zero MSAA offscreen target, zero DepthTexture! */
      if (isLow) {
        directPass = true;
        if (typeof fxRT !== 'undefined' && fxRT && (emergency || q === 'low')) {
          try { fxRT.dispose(); } catch (e) { /* ignore */ }
          fxRT = null;
        }
        try {
          renderer.setRenderTarget(null);
          renderer.render(scene, camera);
        } catch (e) {
          emergency = true;
          slowEmergency = false;
          window.__pipeEmergency = true;
        }
        if (typeof gov !== 'undefined') gov.calls = renderer.info.render.calls;
        if (typeof fpsEl !== 'undefined') {
          fpsEl.hidden = !save.fps;
          if (save.fps && (frameCount % 30) === 0) {
            fpsEl.textContent = `${Math.round(1000 / Math.max(1, avgFrameMs))} fps · direct · ${VIEW_TIER.mode} · ${renderer.info.render.calls} dc`;
          }
        }
        return;
      }

      /* Med/High/Ultra: keep fxRT film pass, but disable MSAA on Med/Touch and lock resize cooldown */
      directPass = false;
      if (typeof FX_TARGET !== 'undefined' && q === 'med') FX_TARGET.samples = 0;

      const curScale = quantizeScale(Math.min(gov.scale || 1, VIEW_TIER.scaleCap || 1));
      if (curScale !== lastLockedScale && now - lastResizeAt > RESIZE_COOLDOWN_MS) {
        lastLockedScale = curScale;
        lastResizeAt = now;
      }
      gov.scale = lastLockedScale;

      try {
        _origPresent();
      } catch (e) {
        emergency = true;
        slowEmergency = false;
        window.__pipeEmergency = true;
        renderer.setRenderTarget(null);
        renderer.render(scene, camera);
      }
    };
  }

  /* ---------- 5. WEBGL CONTEXT LOSS HARDENING ---------- */
  if (renderer && renderer.domElement) {
    renderer.domElement.addEventListener('webglcontextlost', () => {
      emergency = true;
      slowEmergency = false;
      window.__pipeEmergency = true;
      directPass = true;
      if (typeof fxRT !== 'undefined' && fxRT) {
        try { fxRT.dispose(); } catch (e) { /* ignore */ }
        fxRT = null;
      }
    }, false);
  }

  /* Strip heavy CubeCamera envMap bindings on Low/Emergency quality to save VRAM & fragment bandwidth */
  let envStripped = false;
  function applyEnvMode(isLow) {
    if (isLow === envStripped) return;
    envStripped = isLow;
    if (typeof cubeRT === 'undefined' || !cubeRT) return;
    const targetTex = isLow ? null : cubeRT.texture;
    const mats = [];
    if (typeof roadMat !== 'undefined' && roadMat) mats.push(roadMat);
    if (typeof walkMat !== 'undefined' && walkMat) mats.push(walkMat);
    if (typeof asphalt !== 'undefined' && asphalt) mats.push(asphalt);
    if (typeof pave !== 'undefined' && pave) mats.push(pave);
    if (typeof probeGlass !== 'undefined' && probeGlass) mats.push(probeGlass);
    if (typeof glassM !== 'undefined' && glassM) mats.push(glassM);
    for (const m of mats) {
      if (m.envMap !== targetTex && (m.envMap === cubeRT.texture || m.envMap === null)) {
        m.envMap = targetTex;
        m.needsUpdate = true;
      }
    }
  }

  /* Increase overall simulation pace (1.8x base * user speed menu multiplier from -1 [0.5x] to +4 [4x]) */
  const GAME_SPEED = 1.8;
  const _origSplitFrame = typeof splitFrame === 'function' ? splitFrame : null;
  if (_origSplitFrame) {
    splitFrame = raw => {
      const [steps, dt] = _origSplitFrame(raw);
      const mult = (typeof window.__gameSpeedMult === 'number' && window.__gameSpeedMult > 0) ? window.__gameSpeedMult : 1.0;
      const effSpeed = GAME_SPEED * mult;
      const stepCap = mult > 2 ? 1 / 12 : 1 / 18;
      if (emergency || avgFrameMs > 42) {
        return [Math.min(steps, 1), Math.min(dt * effSpeed, Math.min(0.11, 1 / 14 * Math.max(1, mult * 0.55)))];
      }
      const total = Math.min(steps * dt * effSpeed, Math.max(0.14, 0.14 * mult));
      const maxSteps = ((save.vfxQ || 'auto') === 'low' || (typeof VIEW_TIER !== 'undefined' && VIEW_TIER.air)) ? 3 : 4;
      const n = Math.min(maxSteps, Math.max(steps, Math.ceil(total / stepCap)));
      return [n, Math.min(total / n, 0.11)];
    };
  }

  /* Pool lights & build chunk grid once initial world setup is done */
  collectAndPoolLights();
  buildChunkGrid();
  const _initLow = (save.vfxQ || 'auto') === 'low' || DEVICE === 'low';
  if (_initLow) applyEnvMode(true);

  /* Disable castShadow on tiny non-critical home furniture meshes when at low/auto-low */
  if (_initLow && typeof placedG !== 'undefined') {
    for (const q of placedG) {
      if (q.g) q.g.traverse(o => { if (o.isMesh) o.castShadow = false; });
    }
  }

  /* Public diagnostics for verification & tuning */
  window.__pipeline = () => ({
    mode: typeof VIEW_TIER !== 'undefined' ? VIEW_TIER.mode : 'unknown',
    quality: save.vfxQ || 'auto',
    gameSpeed: GAME_SPEED,
    emergency,
    directPass,
    avgFrameMs: Math.round(avgFrameMs * 10) / 10,
    drawCalls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
    hwPointLights: hwPointPool.length,
    virtualPointLights: virtualPoints.length,
    virtualSpotLights: virtualSpots.length,
    activeChunks: activeChunkCount,
    totalChunks: streamList.length,
  });
})();
