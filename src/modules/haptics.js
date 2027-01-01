/* ================================================================================
   HAPTICS: on touch devices a short vibration on hits, crashes and pickups. Android
   browsers vibrate; iPhone browsers ignore it, so it does no harm there
   ================================================================================ */
const canBuzz = TOUCH && typeof navigator.vibrate === 'function';
let buzzLast = 0;
function buzz(ms) {
  if (!canBuzz || save.vibrate === false || state !== 'play') return;
  const now = performance.now(); if (now - buzzLast < 90) return;   // no more than about ten a second
  buzzLast = now; try { navigator.vibrate(Math.round(clamp(ms, 8, 160))); } catch (e) {}
}
{
  const _hurtBuzz = hurt; hurt = n => { const before = P.hp + P.armor; _hurtBuzz(n); if (P.hp + P.armor < before) buzz(18 + n * 3); };
  const _crashBuzz = crash; crash = (c, v) => { _crashBuzz(c, v); if (c === P.car && v > 6) buzz(20 + v * 4); };
  if (canBuzz) settingBtn(() => 'Vibration: ' + (save.vibrate === false ? 'off' : 'on'), () => { save.vibrate = save.vibrate === false; if (save.vibrate) buzz(30); });
}
