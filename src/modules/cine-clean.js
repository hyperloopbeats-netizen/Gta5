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
  /* while the funky opening music plays, nothing else makes a sound: the radio stations, the game's sound effects and
     beds, and any song or video element. The opening music has its own line straight to the speakers. */
  let quiet = false; const heldG = new Map(), heldEl = new Map();
  const holdAll = FXM.guard('intro quiet', () => {
    const want = !!window.__introCineActive;
    const gains = [];
    try { if (Audio_.out) gains.push(Audio_.out.gain); if (Audio_.musicOut) gains.push(Audio_.musicOut.gain); } catch (e) {}
    const ac = Audio_ && Audio_.ctx;
    if (want) {
      for (const g of gains) { if (!heldG.has(g)) heldG.set(g, g.value); if (g.value > .0005) { try { const t = ac ? ac.currentTime : 0; g.cancelScheduledValues(t); g.setValueAtTime(0, t); } catch (e) { g.value = 0; } } }
      for (const el of document.querySelectorAll('audio, video')) { if (el.dataset && el.dataset.intro) continue; if (!heldEl.has(el)) heldEl.set(el, el.muted); el.muted = true; }
      if (music.decks) for (const d of music.decks) if (d.el) { if (!heldEl.has(d.el)) heldEl.set(d.el, d.el.muted); d.el.muted = true; }
      quiet = true;
    } else if (quiet) {
      quiet = false;
      for (const [g, v] of heldG) { try { const t = ac ? ac.currentTime : 0; g.cancelScheduledValues(t); g.setValueAtTime(0, t); g.linearRampToValueAtTime(v, t + 1.2); } catch (e) { g.value = v; } }
      for (const [el, m] of heldEl) el.muted = m;
      heldG.clear(); heldEl.clear();
    }
  });
  /* the title screen is the menu on its own: the 3D picture behind it waits for the opening */
  const titleStep = () => document.body.classList.toggle('title-on', state === 'title');
  const _ucCC = updateCamera;
  updateCamera = dt => { _ucCC(dt); holdMusic(); holdAll(); titleStep(); };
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
