/* ---------- The job card: prison, or a job ----------
   The game no longer opens on a job offer. The first time the player
   commits a crime, and every time after that when the police would arrest
   them, they get a choice:
     - Go to prison: the arrest goes ahead and ends at Saltline State Prison.
     - Take the job: the police drop it (wanted cleared, officers called off)
       and the next story job starts. A failed job can be tried again as
       many times as they like; giving it up, or being arrested during it,
       sends them to prison.
   Once the card has been seen, the job light at the garage works as before. */
try {
  let open = false, retryAfterDown = false, firstT = -1, retryT = -1, retryWhy = '';
  const jobsLeft = () => save.mission < MISSIONS.length;
  let _downJC = null;
  const toPrison = () => { window.__forcePrison = true; if (state !== 'play') state = 'play'; _downJC('busted'); };

  /* a retry starts from the furthest place the job had already taken you, like the usual job retry */
  const isPlace = st => st && st.at && !st.at.def && !st.car && st.r;
  let reached = 0;
  function startCardJob(again) {
    setWanted(0); clearCops(); state = 'play'; lock();
    if (again) { if (P.car) exitCar(true); P.hp = Math.max(P.hp, MAX_HP); P.x = PLACES.garage.x + 3; P.z = PLACES.garage.z; P.y = 0; }
    startMission(); if (!M) return; M.card = true;
    if (!again) return;
    for (let i = Math.min(reached, M.steps.length) - 1; i >= 0; i--) {
      const st = M.steps[i];
      if (isPlace(st) && M.steps.slice(0, i + 1).every(t => isPlace(t))) { P.x = st.at.x; P.z = st.at.z; return; }
    }
    const first = M.steps[0];
    if (first && first.at && first.at.def && !first.at.dead) enterCar(first.at);
  }
  /* the choice has to be made: if the card is dismissed or another dialog takes its place, it comes back */
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function askUntil(title, text, buttons) {
    for (;;) {
      const v = await dialog.ask(title, text, buttons);
      if (v) return v;
      await wait(250); while (dialog.open) await wait(250);
      state = 'paused'; firing = false;
    }
  }
  async function offer(first) {
    if (open || !jobsLeft()) return false;
    open = true; save.cardSeen = true; persist();
    const def = MISSIONS[save.mission], was = state; state = 'paused'; firing = false;
    const text = (first ? 'The police are coming for you. ' : 'You are about to be arrested. ') +
      `Do a job for ${def.who} (${def.title}, pays $${def.pay.toLocaleString()}) and the police drop it. You can try the job as many times as you need. If you give it up, you go to prison.`;
    const v = await askUntil('Prison, or a job?', text, [['Go to prison', 'prison'], ['Take the job', 'job', 'main']]);
    open = false;
    if (v === 'job') startCardJob();
    else { if (was === 'play') state = 'play'; toPrison(); }
    return true;
  }
  async function retry(why) {
    if (open) return;
    open = true; state = 'paused'; firing = false;
    const v = await askUntil('Job failed', `${why}. You can try again as many times as you like, or give the job up and go to prison.`, [['Give up: go to prison', 'prison'], ['Try again', 'retry', 'main']]);
    open = false; state = 'play';
    if (v === 'retry') startCardJob(true); else toPrison();
  }

  /* a failed card job asks to try again; a quiet fail is a knockout or an arrest */
  const _failJC = failMission;
  let downing = '';
  failMission = (why, quiet) => {
    const card = M && M.card;
    if (!card) return _failJC(why, quiet);
    reached = M.step;
    /* the card's own question replaces the usual "try again?" one */
    _failJC('', quiet);
    if (!quiet) { banner('Job failed', why, '#ff5a5a'); retryT = .9; retryWhy = why; }
    else if (downing === 'wasted') retryAfterDown = true;
  };
  /* quitting a job from the card (pause menu) means prison */
  const ab = $('abort');
  if (ab) {
    const _ab = ab.onclick;
    ab.onclick = e => {
      if (!(M && M.card)) return _ab && _ab(e);
      _failJC('', true); setPause(false);
      banner('Job abandoned', 'Back to the deal: prison', '#ff5a5a', 2.4);
      toPrison();
    };
  }

  /* every arrest first offers the job, unless a job from the card is already running */
  _downJC = down;
  down = kind => {
    downing = kind;
    if (kind === 'busted' && state === 'play' && !window.__forcePrison && !window.__arrestBusy && !open) {
      if (M && M.card) { failMission('You were arrested', true); window.__forcePrison = true; return _downJC(kind); }
      if (!M && jobsLeft()) { offer(false); return; }
    }
    _downJC(kind);
  };

  /* the first crime brings the card up a moment later */
  const _setWantedJC = setWanted;
  setWanted = n => {
    const prev = wanted; _setWantedJC(n);
    if (prev === 0 && n > 0 && !save.cardSeen && !M && jobsLeft() && !window.__arrestBusy) firstT = 1.2;
  };
  const _addHeatJC = addHeat;
  addHeat = a => {
    const prev = wanted; _addHeatJC(a);
    if (prev === 0 && wanted > 0 && !save.cardSeen && !M && jobsLeft() && !window.__arrestBusy) firstT = 1.2;
  };
  const _tickJC = tick;
  tick = dt => {
    _tickJC(dt);
    if (firstT > 0 && state === 'play' && (firstT -= dt) <= 0) { firstT = -1; if (wanted > 0 && !save.cardSeen && !M) offer(true); }
    if (retryAfterDown && state === 'play') { retryAfterDown = false; retry('You went down'); }
    if (retryT > 0 && state === 'play' && (retryT -= dt) <= 0) { retryT = -1; retry(retryWhy); }
  };
  window.__jobCard = { offer, get open() { return open; }, get busy() { return open || retryT > 0 || retryAfterDown || firstT > 0; } };
} catch (e) { console.error('job-card: this feature failed to start and is off', e); }
