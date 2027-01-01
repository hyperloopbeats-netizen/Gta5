/* =================================================================
   LOADING: a progress bar while the city is built. build.py puts an
   `await loadStep(...)` between modules so the bar can be drawn, and
   shows a message instead of a frozen screen if loading fails.
   This part runs outside the game's own scope.
   ================================================================= */
const loadBox = document.getElementById('loading');
const loadBar = loadBox && loadBox.querySelector('i'), loadText = loadBox && loadBox.querySelector('span');
/* keys, clicks and taps wait until the game is ready */
const loadBlock = e => { if (loadBox && !loadBox.hidden) { e.stopImmediatePropagation(); if (e.cancelable && e.type !== 'pointermove') e.preventDefault(); } };
for (const t of ['keydown', 'keyup', 'pointerdown', 'pointerup', 'click', 'touchstart']) addEventListener(t, loadBlock, true);
async function loadStep(done, total, label) {
  if (!loadBox) return;
  loadBar.style.width = Math.round(done / total * 100) + '%';
  if (label) loadText.textContent = label;
  await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));   // let the browser draw the bar
}
function loadDone() {
  if (!loadBox) return;
  loadBox.hidden = true;
  for (const t of ['keydown', 'keyup', 'pointerdown', 'pointerup', 'click', 'touchstart']) removeEventListener(t, loadBlock, true);
}
function loadFailed(e) {
  console.error(e);
  if (!loadBox) return;
  loadBox.classList.add('failed');
  loadText.textContent = 'The game could not start: ' + (e && e.message || e) + '. Reloading the page usually helps.';
}
