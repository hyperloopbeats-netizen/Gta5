/* ================================================================================
   GPU RECOVERY: phones can take the 3D graphics away under memory pressure. The game
   pauses, says what happened, rebuilds what three.js cannot restore by itself, and
   offers a reload if the browser never gives the graphics back
   ================================================================================ */
{
  const canvas = renderer.domElement;
  const box = document.createElement('div'); box.id = 'gpulost'; box.hidden = true;
  box.innerHTML = '<div class="card"><h3>Graphics paused</h3><p>The browser took the 3D graphics away, usually to free memory. Waiting for them to come back. Your progress is saved.</p><div class="row"><button class="main" id="gpureload">Reload the game</button></div></div>';
  $('app').appendChild(box);
  $('gpureload').onclick = () => { persist(); location.reload(); };
  let lostAt = 0;
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();                         // tells the browser we can rebuild, so it may restore the context
    lostAt = performance.now();
    if (state === 'play') setPause(true);
    persist(); box.hidden = false; box.querySelector('p').textContent = 'The browser took the 3D graphics away, usually to free memory. Waiting for them to come back. Your progress is saved.';
    setTimeout(() => { if (lostAt && !box.hidden) box.querySelector('p').textContent = 'The graphics have not come back. Reloading the game usually fixes it, and your progress is saved.'; }, 6000);
  }, false);
  canvas.addEventListener('webglcontextrestored', () => {
    lostAt = 0; box.hidden = true;
    /* three.js re-uploads geometry and textures by itself; render targets drawn at runtime must be drawn again */
    if (fxRT) { fxRT.dispose(); fxRT = null; }
    sun.shadow.map?.dispose(); sun.shadow.map = null; renderer.shadowMap.needsUpdate = true;
    envKey = ''; refreshEnv();
    banner('', 'Graphics restored. Press Resume to carry on', '#3fe0c5', 3);
  }, false);
}
