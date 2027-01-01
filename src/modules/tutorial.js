/* ================================================================================
   TUTORIAL: the first few minutes of a new game show one thing at a time (walking,
   sprinting, looking, driving, aiming, the phone) and then point to the first job.
   It can be skipped, and it never comes back once done or skipped
   ================================================================================ */
{
  const K = c => `<kbd>${keyName(c)}</kbd>`;
  const STEPS = [
    { text: () => TOUCH ? 'Drag on the left side of the screen to walk.' : `Walk with ${['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(K).join('')}.`,
      start: () => ({ x: P.x, z: P.z }), done: s => Math.hypot(P.x - s.x, P.z - s.z) > 8 },
    { text: () => TOUCH ? 'Push the stick all the way to run.' : `Hold ${K('ShiftLeft')} while you walk to run.`, done: s => (s.t = move.sprinting ? (s.t || 0) + tutDt : 0) > 1 },
    { text: () => TOUCH ? 'Drag on the right side of the screen to look around.' : 'Move the mouse to look around. Click the game first if the mouse is free.',
      start: () => ({ yaw: camYaw }), done: s => Math.abs(angDiff(camYaw, s.yaw)) > 1.2 },
    { text: () => `A car is parked by the garage. Walk up to one and ${TOUCH ? 'tap CAR' : 'press ' + K('KeyE')} to get in.`, done: () => !!P.car },
    { text: () => TOUCH ? 'Steer with the stick. JUMP is the handbrake. Tap CAR again to get out.' : `Drive with ${['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(K).join('')}. ${K('Space')} is the handbrake. ${K('KeyE')} gets you out.`,
      start: () => ({ x: P.x, z: P.z, far: 0 }), done: s => { if (P.car) s.far = Math.max(s.far, Math.hypot(P.x - s.x, P.z - s.z)); return !P.car && s.far > 40; } },
    { text: () => TOUCH ? 'Tap AIM to aim and hold FIRE to shoot.' : 'Hold the right mouse button to aim and click to shoot.', done: () => firing },
    { text: () => TOUCH ? 'Your phone has your map, music and jobs. Tap the phone icon, then close it.' : `${K('KeyT')} opens your phone: map, music and jobs. Open it, then close it.`,
      done: () => phoneSeen && state === 'play' },
    { text: () => 'That\u2019s the basics. Walk into the teal light at the garage for your first job.', done: () => !!M || briefReady === false },
  ];
  const done = () => save.tutorial === 'done';
  let phoneSeen = false;
  const _openPhoneTut = openPhone; openPhone = (...a) => { _openPhoneTut(...a); phoneSeen = true; };
  let i = 0, st = {}, tutDt = 0, box = null;
  function show() {
    if (!box) {
      box = document.createElement('div'); box.id = 'tut';
      box.innerHTML = '<span></span><button>Skip tutorial</button>';
      box.querySelector('button').addEventListener('pointerdown', e => { e.stopPropagation(); finish(); });
      $('app').appendChild(box);
    }
    box.querySelector('span').innerHTML = `<b>${i + 1} of ${STEPS.length}</b>${STEPS[i].text()}`;
    box.hidden = false;
  }
  function finish() { save.tutorial = 'done'; persist(); if (box) box.hidden = true; }
  /* only for a game that has just started */
  if (!done() && save.mission > 0) save.tutorial = 'done';
  const _tickTut = tick;
  tick = dt => {
    _tickTut(dt);
    if (done() || !box && state !== 'play') return;
    tutDt = dt;
    if (!box) { st = STEPS[0].start ? STEPS[0].start() : {}; show(); }
    box.hidden = state !== 'play' && state !== 'phone';
    if (i === 6 && !st.armed) { st.armed = true; phoneSeen = false; }
    if (STEPS[i].done(st)) {
      Audio_.tone(880, .08, .1, 'sine');
      if (++i >= STEPS.length) return finish();
      st = STEPS[i].start ? STEPS[i].start() : {}; show();
    }
  };
}
