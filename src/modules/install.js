/* ================================================================================
   INSTALL: keeps the game fresh when online and offline-ready via sw.js.
   When a new service worker replaces an older cached build, reload cleanly once
   (guarded by sessionStorage) so the player never stays stuck on an old cached HUD.
   ================================================================================ */
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  const SW_RELOAD_KEY = 'gtaim6-sw-reloaded';
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    reg.update().catch(() => {});
  }).catch(e => console.warn('GTAIM6: offline play is off:', e && e.message));
  navigator.serviceWorker.addEventListener('message', e => {
    if (e.data && e.data.type === 'updated') {
      try {
        if (sessionStorage.getItem(SW_RELOAD_KEY) !== e.data.version) {
          sessionStorage.setItem(SW_RELOAD_KEY, e.data.version);
          location.reload();
          return;
        }
      } catch (err) {}
      banner('', 'A new version of the game is ready. Reload to play it.', '#3fe0c5', 6);
    }
  });
}
