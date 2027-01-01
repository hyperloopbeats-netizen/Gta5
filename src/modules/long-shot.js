/* ================= long shots: less to draw, steadier picture =================
   A wide shot over the city used to ask the phone to draw every house, fence, flower pot and light at
   full detail at once, which is what broke the game on long shots. Now:
     1. Detail fades out with distance from the camera (not from you), so a camera far away or high up
        draws far less: small things (pots, lamps, chairs, toys, bulbs) drop out past about 90 m,
        middle-sized things (fences, cars, sheds) past about 170 m, big things (small houses, trees)
        past about 300 m, and only buildings and the ground go all the way to the fog.
        It works on a small slice of the scene each frame, so it costs almost nothing.
     2. In a long shot (camera more than about 35 m from you, or high in the air) the picture is drawn
        at a lower resolution, the fog and the distance blur come in closer so far houses melt into
        a soft haze instead of flickering, and the camera's depth range is tightened so distant roofs
        stop fighting each other.
   Nothing that you can walk up to or touch is removed: it is only left out of the picture while the
   camera is far from it, and comes back as the camera gets closer. */
(() => {
  const CULL_LAYER = 3, SHOW = 1, HIDE = 1 << CULL_LAYER;
  let list = [], info = new WeakMap(), at = 0, refreshT = 0, long = false, longK = 0;
  const skip = o => { for (let q = o; q; q = q.parent) { if (q === camera || (q.userData && q.userData.noCull)) return true; if (q === scene) return false; } return true; };
  function refresh() {
    const next = [];
    scene.updateMatrixWorld();
    scene.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.geometry) return;
      if (skip(o)) return;
      let r = info.get(o);
      if (r === undefined) {
        const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
        const bs = g.boundingSphere;
        /* a part built at its place in the world (walls, floors and merged pieces have their shape away from
           their own origin) is measured where its shape is, not where its origin is */
        r = bs && isFinite(bs.radius) ? { r: bs.radius * o.matrixWorld.getMaxScaleOnAxis(), c: bs.center.clone() } : { r: 1e9, c: new T.Vector3() };
        info.set(o, r);
      }
      if (r.r > 14) return;                         /* buildings and the ground always draw */
      /* walls, floors, roofs and doors of houses are never left out, however small their pieces */
      if (o.userData && (o.userData.wall || o.userData.floor)) return;
      next.push(o);
    });
    list = next; at = 0;
  }
  const reach = r => r < 1.5 ? 90 : r < 4 ? 170 : 300, wc = new T.Vector3();
  function sweep(n) {
    if (!list.length) return;
    const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, k = long ? .75 : 1;
    for (let i = 0; i < n && list.length; i++) {
      if (at >= list.length) at = 0;
      const o = list[at++], inf = info.get(o); if (!inf) continue;
      const w = wc.copy(inf.c).applyMatrix4(o.matrixWorld), r = inf.r;
      const d = Math.hypot(w.x - cx, w.y - cy, w.z - cz) - r, lim = reach(r) * k;
      const want = d > lim ? HIDE : SHOW;
      if (o.layers.mask !== want && (o.layers.mask === SHOW || o.layers.mask === HIDE)) o.layers.mask = want;
    }
  }
  const basePR = renderer.getPixelRatio();
  /* if the phone takes the graphics away, the opening ends, and the game keeps a lower resolution after */
  let gpuLost = false;
  renderer.domElement.addEventListener('webglcontextlost', () => {
    gpuLost = true;
    if (window.__introCineActive) setTimeout(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })), 0);
  }, false);
  /* long shots: lower resolution, closer fog and blur, tighter depth range */
  const _uvtLS = updateViewTier;
  updateViewTier = () => {
    _uvtLS();
    const camD = Math.hypot(camera.position.x - P.x, camera.position.z - P.z), high = camera.position.y - (P.y || 0);
    long = state === 'title' || camD > 35 || high > 28;
    longK += ((long ? 1 : 0) - longK) * .1;
    if (longK > .02) {
      VIEW_TIER.scaleCap = Math.min(VIEW_TIER.scaleCap, lerp(1, TOUCH ? .62 : .78, longK));
      const far = lerp(camera.far, Math.min(camera.far, 380), longK);
      if (Math.abs(camera.far - far) > 4) camera.far = far;
      if (scene.fog) { scene.fog.near = lerp(scene.fog.near, Math.min(scene.fog.near, 70), longK); scene.fog.far = lerp(scene.fog.far, Math.min(scene.fog.far, 300), longK); }
      VIEW_TIER.blurStrength = Math.max(VIEW_TIER.blurStrength, .9 * longK);
    }
    /* the title and the opening start at the lowest resolution and the shortest view, and build up
       gradually through the opening, so a phone never has to draw the whole city at full size at once */
    const intro = !!window.__introCineActive, title = state === 'title';
    if (title || intro) {
      const k = title ? 0 : clamp(window.__introProg || 0, 0, 1), e = k * k;
      const lowest = (TOUCH ? .3 : .45) * (gpuLost ? .8 : 1);
      VIEW_TIER.scaleCap = Math.min(VIEW_TIER.scaleCap, lerp(lowest, (TOUCH ? .72 : .9) * (window.__safeMode ? .75 : 1), e));
      const far = Math.min(camera.far, lerp(110, 380, e));
      if (Math.abs(camera.far - far) > 2) camera.far = far;
      if (scene.fog) { scene.fog.near = Math.min(scene.fog.near, lerp(24, 70, e)); scene.fog.far = Math.min(scene.fog.far, lerp(105, 300, e)); }
      VIEW_TIER.blurStrength = Math.max(VIEW_TIER.blurStrength, lerp(1, .6, e));
    } else if (gpuLost) VIEW_TIER.scaleCap = Math.min(VIEW_TIER.scaleCap, TOUCH ? .62 : .8);
    /* the screen itself drops to one pixel per point until the opening ends */
    /* the pixel ratio stays fixed: changing it mid-game makes the phone rebuild every screen buffer at once */
    void basePR;
    /* after the game restarted by itself, it keeps a lighter view for the whole session */
    if (window.__safeMode) { VIEW_TIER.scaleCap = Math.min(VIEW_TIER.scaleCap, TOUCH ? .55 : .7); if (camera.far > 320) camera.far = 320; }
    const near = lerp(.3, 1.1, longK);
    if (Math.abs(camera.near - near) > .02) { camera.near = near; camera.updateProjectionMatrix(); }
    else if (longK > .02) camera.updateProjectionMatrix();
  };
  const step = FXM.guard('long shot', dt => {
    if ((refreshT -= dt) <= 0) { refreshT = 3; refresh(); }
    sweep(long ? 2600 : 1400);
  });
  const _tickLS = tick;
  tick = dt => { _tickLS(dt); step(dt); };
  /* the title screen runs without tick, so it sweeps from the camera update too */
  const _ucLS = updateCamera;
  updateCamera = dt => { _ucLS(dt); if (state === 'title') step(dt || 1 / 30); };
  window.__longShot = { get scale() { return VIEW_TIER.scaleCap; }, get pr() { return renderer.getPixelRatio(); }, get long() { return long; }, get tracked() { return list.length; }, hidden: () => list.filter(o => o.layers.mask === HIDE).length };
})();
