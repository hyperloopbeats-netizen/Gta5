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
  /* during the opening only its own funk tune plays: the game's music goes quiet until it ends */
  let musicHeld = false;
  const holdMusic = FXM.guard('intro music hold', () => {
    const want = !!window.__introCineActive;
    if (typeof music === 'undefined') return;
    const ac = music.ac, g = music.master;
    if (want && ac && g && g.gain.value > .001) { const t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0, t); }
    if (want === musicHeld) return;
    musicHeld = want;
    if (!want && ac && g) { const t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 1.2); }
    if (music.decks) for (const d of music.decks) if (d.raw && d.el) { if (want) { d.heldVol = d.el.volume; d.el.volume = 0; } else if (d.heldVol !== undefined) { d.el.volume = d.heldVol; d.heldVol = undefined; } }
  });
  /* the title screen is the menu on its own: the 3D picture behind it waits for the opening */
  const titleStep = () => document.body.classList.toggle('title-on', state === 'title');
  const _ucCC = updateCamera;
  updateCamera = dt => { _ucCC(dt); holdMusic(); titleStep(); };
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
