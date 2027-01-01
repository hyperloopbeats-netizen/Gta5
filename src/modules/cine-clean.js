/* ================= nothing on screen during cinematic moments =================
   Whenever a cinematic moment plays, every menu, button and part of the HUD is hidden, so only the
   picture is on screen. That covers the opening flyby, getting into a vehicle, the flight, the arrest
   (cuffs and the ride) and going down or waking up. Everything comes back the moment it ends.
   The opening can still be skipped with Space, Enter or Esc, or by tapping the screen. */
(() => {
  const cine = () => !!(
    window.__introCineActive || window.__entryCineActive || window.__dinnerCine ||
    (window.__airport && window.__airport.flight) ||
    (window.__arrest && (window.__arrest.stage === 'cuff' || window.__arrest.stage === 'ride')) ||
    window.__ghostMode === 'transition' || window.__ghostMode === 'wakeup'
  );
  let on = false;
  const step = FXM.guard('cine clean', () => {
    const want = cine() && state !== 'title';
    if (want === on) return;
    on = want; document.body.classList.toggle('cine-on', on);
    if (on) { try { firing = false; } catch (e) {} }
  });
  const _tickCC = tick;
  tick = dt => { _tickCC(dt); step(); };
  /* a tap on the picture skips the opening */
  const view = document.getElementById('view');
  let downAt = 0;
  if (view) {
    view.addEventListener('pointerdown', () => { downAt = performance.now(); });
    view.addEventListener('pointerup', () => {
      if (!window.__introCineActive || performance.now() - downAt > 300) return;
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });
  }
  window.__cineClean = { get on() { return on; } };
})();
