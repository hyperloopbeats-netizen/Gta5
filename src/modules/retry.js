/* ================================================================================
   RETRY: when a job fails, offer to try it again straight away instead of walking
   back to the garage. Retry puts you back at the furthest place the job had taken
   you (the pier before the shootout, for example), or straight into the job's car
   (the start line of the race)
   ================================================================================ */
{
  let pending = null;
  const isPlace = s => s && s.at && !s.at.def && !s.car && s.r;
  const _failRetry = failMission;
  failMission = (why, quiet) => {
    if (M && why) pending = { def: M.def, reached: M.step, side: !!M.def.side };   // a quit (no reason given) offers nothing
    _failRetry(why, quiet);
  };
  function begin(def) {
    if (def.side) { M = { def, step: -1, props: [], enemies: [], timer: null, stageT: 0 }; M.steps = def.build(); nextStep(); banner(def.title, 'Side job · $' + def.pay, '#ffd86b', 3); }
    else startMission();
  }
  function retry({ def, reached }) {
    if (P.car) exitCar(true);
    setWanted(0); P.hp = Math.max(P.hp, MAX_HP);
    P.x = PLACES.garage.x + 3; P.z = PLACES.garage.z; P.y = 0;
    begin(def); if (!M) return;
    /* the furthest place already reached becomes the checkpoint; the steps up to it finish by themselves */
    for (let i = Math.min(reached, M.steps.length) - 1; i >= 0; i--) {
      const s = M.steps[i];
      if (isPlace(s) && M.steps.slice(0, i + 1).every(t => isPlace(t))) { P.x = s.at.x; P.z = s.at.z; return; }
    }
    const first = M.steps[0];
    if (first && first.at && first.at.def && !first.at.dead) enterCar(first.at);
  }
  const _tickRetry = tick;
  tick = dt => {
    _tickRetry(dt);
    if (!pending || state !== 'play' || M || dialog.open) return;
    const job = pending; pending = null;
    if (!job.side && MISSIONS[save.mission] !== job.def) return;   // the story moved on meanwhile
    state = 'paused'; firing = false;
    dialog.ask('Job failed', `Try <b>${job.def.title}</b> again now?`, [['Not now', false], ['Retry', true, 'main']]).then(go => {
      if (state === 'paused') { state = 'play'; lock(); }
      if (go === true && !M && state === 'play') retry(job);
    });
  };
}
