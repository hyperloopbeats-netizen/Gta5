/* ================= crash guard: when the phone restarts the game by itself =================
   A phone that runs out of memory closes the page and opens it again, which looks like the game
   resetting. While the game runs it notes a heartbeat every few seconds, and marks a clean exit when
   the page is closed or hidden. If the game opens again right after a heartbeat with no clean exit,
   the phone restarted it: this session then plays in a lighter mode (lower resolution and a shorter
   view) so it doesn't happen again, and the game says so once. Progress is saved as usual. */
try {
  const KEY = 'gta5-run';
  const store = (() => { try { return localStorage; } catch (e) { return null; } })();
  let prev = null;
  try { prev = store && JSON.parse(store.getItem(KEY) || 'null'); } catch (e) { prev = null; }
  const now = Date.now();
  const restarted = !!(prev && !prev.clean && now - prev.t < 45000);
  const count = restarted ? (prev.n || 0) + 1 : 0;
  window.__safeMode = restarted || !!(prev && prev.safeUntil && prev.safeUntil > now);
  const safeUntil = restarted ? now + 30 * 60000 : (prev && prev.safeUntil) || 0;
  const beat = clean => { try { store && store.setItem(KEY, JSON.stringify({ t: Date.now(), clean, n: count, safeUntil })); } catch (e) {} };
  beat(false);
  setInterval(() => { if (!document.hidden) beat(false); }, 4000);
  addEventListener('pagehide', () => { try { persist(); } catch (e) {} beat(true); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { try { persist(); } catch (e) {} beat(true); } else beat(false); });
  if (restarted) setTimeout(() => { try { banner('Lighter mode', 'Your phone restarted the game, so the view is lighter for a while. Progress is saved.', '#3fe0c5', 5); } catch (e) {} }, 16000);
  window.__crashGuard = { restarted, count, get safe() { return window.__safeMode; } };
} catch (e) { console.error('crash-guard: this feature failed to start and is off', e); }
