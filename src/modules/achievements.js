/* ================================================================================
   ACHIEVEMENTS: badges for things the game already tracks (jobs, stunt jumps, cab
   fares, businesses, weapons, your home), each with a small cash reward. Listed on
   an Awards tab of the pause screen
   ================================================================================ */
{
  const BADGES = [
    ['first-job', 'First job', 'Finish a job for Juno', 100, () => save.mission >= 1],
    ['act-one', 'Debt paid', 'Finish act one', 1000, () => save.mission >= ACT_ONE_JOBS],
    ['city-saved', 'City saved', 'Finish the story', 2500, () => save.mission >= MISSIONS.length],
    ['jump-1', 'Airborne', 'Land a stunt jump', 150, () => save.jumps.length >= 1],
    ['jump-all', 'Every ramp', `Land all ${RAMPS.length} stunt jumps`, 1500, () => save.jumps.length >= RAMPS.length],
    ['fares-10', 'On the meter', 'Finish 10 cab fares', 250, () => save.fares >= 10],
    ['fares-50', 'Cabbie of Calder', 'Finish 50 cab fares', 1200, () => save.fares >= 50],
    ['biz-1', 'Owner', 'Buy a business', 300, () => save.biz.length >= 1],
    ['biz-all', 'Empire', `Own all ${BIZ.length} businesses`, 2000, () => save.biz.length >= BIZ.length],
    ['arsenal', 'Arsenal', 'Own six weapons', 400, () => save.owned.filter((o, i) => o && i).length >= 6],
    ['homebody', 'Homebody', 'Place five things in your home', 250, () => (save.home && save.home.placed || []).length >= 5],
    ['getaway', 'Clean getaway', 'Lose a three-star wanted level', 500, () => escaped],
  ];
  if (!Array.isArray(save.badges)) save.badges = [];
  let peak = 0, escaped = false, checkT = 0;
  const _tickBadges = tick;
  tick = dt => {
    _tickBadges(dt);
    if (state !== 'play') return;
    peak = wanted ? Math.max(peak, wanted) : peak;
    if (!wanted && peak >= 3) { escaped = true; peak = 0; }
    if ((checkT -= dt) > 0) return; checkT = 1;
    for (const [id, name, what, pay, met] of BADGES) {
      if (save.badges.includes(id) || !met()) continue;
      save.badges.push(id); cash(pay);
      banner('Award: ' + name, `${what} · +$${pay.toLocaleString()}`, '#d8b25a', 3.5);
      Audio_.tone(784, .12, .16, 'sine'); Audio_.tone(1175, .3, .14, 'sine', Audio_.ctx && Audio_.ctx.currentTime + .12);
      break;                                       // one at a time, so each one is seen
    }
  };
  /* getting caught or going down before the stars are gone doesn't count */
  const _downBadges = down; down = kind => { peak = 0; _downBadges(kind); };
  TABS.awards = () => {
    for (const [id, name, what, pay] of BADGES) {
      const got = save.badges.includes(id);
      const b = item(got ? 'flag' : 'x', name, () => {}, `${what} · $${pay.toLocaleString()}${got ? ' · earned' : ''}`);
      b.classList.toggle('dim', !got);
    }
  };
}
