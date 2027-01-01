/* ================================================================================
   PHOTO MODE: freezes the world and hands you a free camera with the film look and
   distance blur, to take and download shots. Open it from the Game tab of the pause
   screen, or with O
   ================================================================================ */
{
  const box = document.createElement('div'); box.id = 'photo'; box.hidden = true;
  box.innerHTML = '<p></p><div class="row"></div>';
  $('app').appendChild(box);
  const held = {}, pressed = {};
  let on = false, yaw = 0, pitch = 0, fov = 60, keep = null, drag = null, last = 0;
  const help = () => TOUCH ? 'Drag to look. Hold the arrows to fly.' : `${['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(c => keyName(c)).join('')} fly · Q / E down and up · mouse look · wheel zoom · Shift faster`;
  const B = (label, fn, hold) => { const b = document.createElement('button'); b.textContent = label; if (hold) { b.addEventListener('pointerdown', e => { e.preventDefault(); held[hold] = true; }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => held[hold] = false); } else b.onclick = fn; box.querySelector('.row').appendChild(b); return b; };
  let filmB, blurB;
  function labels() { filmB.textContent = 'Film: ' + (save.noir ? 'noir' : 'off'); blurB.textContent = 'Blur: ' + (save.blur === false ? 'off' : 'on'); }
  function open() {
    if (on || (state !== 'play' && state !== 'paused')) return;
    on = true; keep = { state, noir: save.noir, blur: save.blur, fov: camera.fov };
    if (state === 'paused') show(null);
    state = 'paused'; firing = false;
    const e = new T.Euler().setFromQuaternion(camera.quaternion, 'YXZ'); yaw = e.y; pitch = e.x; fov = camera.fov;
    document.body.classList.add('photo'); box.hidden = false; box.querySelector('p').textContent = help(); labels();
    if (!TOUCH) lock();
    last = performance.now(); requestAnimationFrame(fly);
  }
  function close() {
    if (!on) return; on = false;
    save.noir = keep.noir; save.blur = keep.blur; camera.fov = keep.fov; camera.updateProjectionMatrix();
    document.body.classList.remove('photo'); box.hidden = true;
    for (const o of [held, pressed]) for (const k of Object.keys(o)) o[k] = false;
    state = 'play'; lock();
  }
  function shoot() {
    present();                                   // draw now, so the picture is read before the browser clears it
    const a = document.createElement('a'); a.href = renderer.domElement.toDataURL('image/png');
    a.download = `gtaim6-photo-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.png`;
    document.body.appendChild(a); a.click(); a.remove();
    Audio_.noise(.08, .25, 4000); box.classList.add('flash'); setTimeout(() => box.classList.remove('flash'), 180);
  }
  B('Exit', close); filmB = B('', () => { save.noir = !save.noir; labels(); }); blurB = B('', () => { save.blur = save.blur === false; labels(); });
  B('Take photo', shoot).className = 'main';
  if (TOUCH) { B('▲', null, 'fwd'); B('▼', null, 'back'); B('Up', null, 'up'); B('Down', null, 'down'); }
  function fly(now) {
    if (!on) return;
    requestAnimationFrame(fly);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const k = c => !!pressed[c], fast = k('ShiftLeft') || k('ShiftRight') ? 3 : 1, v = 9 * fast * dt;
    const f = (k('KeyW') || held.fwd ? 1 : 0) - (k('KeyS') || held.back ? 1 : 0), s = (k('KeyD') ? 1 : 0) - (k('KeyA') ? 1 : 0), u = (k('KeyE') || held.up ? 1 : 0) - (k('KeyQ') || held.down ? 1 : 0);
    const fx = -Math.sin(yaw) * Math.cos(pitch), fy = Math.sin(pitch), fz = -Math.cos(yaw) * Math.cos(pitch);
    camera.position.x += (fx * f + Math.cos(yaw) * s) * v; camera.position.y = Math.max(.4, camera.position.y + (fy * f + u) * v); camera.position.z += (fz * f - Math.sin(yaw) * s) * v;
    camera.rotation.set(pitch, yaw, 0, 'YXZ'); camera.fov = fov; camera.updateProjectionMatrix();
  }
  const turn = (dx, dy) => { yaw -= dx * .0025 * fov / 60; pitch = clamp(pitch - dy * .0025 * fov / 60, -1.45, 1.45); };
  addEventListener('mousemove', e => { if (on && document.pointerLockElement) turn(e.movementX, e.movementY); });
  addEventListener('wheel', e => { if (on) fov = clamp(fov + Math.sign(e.deltaY) * 3, 15, 90); }, { passive: true });
  renderer.domElement.addEventListener('pointerdown', e => { if (on && TOUCH) drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  addEventListener('pointermove', e => { if (drag && e.pointerId === drag.id) { turn((e.clientX - drag.x) * 2, (e.clientY - drag.y) * 2); drag.x = e.clientX; drag.y = e.clientY; } });
  addEventListener('pointerup', e => { if (drag && e.pointerId === drag.id) drag = null; });
  /* while it is open the game gets no keys, so nothing else opens or moves */
  addEventListener('keydown', e => {
    if (!on) { if (e.code === 'KeyO' && !e.repeat && state === 'play' && !dialog.open) open(); return; }
    e.stopImmediatePropagation(); e.preventDefault();
    if (e.code === 'Escape' || e.code === 'KeyO') close();
    else if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) shoot();
    else pressed[e.code] = true;
  }, true);
  addEventListener('keyup', e => { if (on) { e.stopImmediatePropagation(); pressed[e.code] = false; } }, true);
  canvas.addEventListener('click', () => { if (on && !TOUCH && !document.pointerLockElement) lock(); });
  const _gamePhoto = TABS.game; TABS.game = () => { _gamePhoto(); item('image', 'Photo mode', open); };
  CONTROL_GROUPS[3][1].push([['KeyO'], 'photo mode']);
}
