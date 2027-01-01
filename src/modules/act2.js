/* ================================================================================
   ACT TWO: after Crane, a developer called Odessa Marr starts buying up Port Calder
   and wants what you built. Four more story jobs that use the respray shop, the
   casino, your house in the hills and the towers
   ================================================================================ */
const ACT_ONE_JOBS = MISSIONS.length;
{
  /* armed people who stand their ground until the job ends */
  function crewAt(spots, opt = {}) {
    const out = [];
    spots.forEach(([x, z], i) => {
      const boss = opt.boss && i === spots.length - 1;
      const p = { x, z, bi: clamp(Math.floor((x + HALF) / CELL), 0, N - 1), bj: clamp(Math.floor((z + HALF) / CELL), 0, N - 1), k: i % 4, hp: boss ? 360 : 90, flee: 0, dead: 0, yaw: 0,
        cool: 1.4 + i * .35, speed: opt.hold ? 0 : 1, target: true, armed: true, anchor: !!opt.hold, mesh: person(boss ? 0x1d2a3a : 0x2f6f73, 0x18181c, boss ? 0xd8b25a : 0x111111) };
      if (boss) p.mesh.scale.setScalar(1.15);
      peds.push(p); M.enemies.push(p); out.push(p);
    });
    return out;
  }
  const casino = () => halls.find(h => h.kind === 'casino');
  const tower = () => halls.find(h => h.kind === 'tower');
  MISSIONS.push(
    { title: 'New Money', who: 'Juno', pay: 1500, act: 2, build() {
      say('Juno', "Heard of Odessa Marr? Developer. She's buying the waterfront, and the owners who won't sell get visitors.");
      say('Juno', 'Her crew is leaning on Coastline Respray right now. Go and change their minds.');
      const at = PLACES.paint;
      return [goTo(at, 'Get to Coastline Respray', { r: 12 }), { text: "Run off Marr's crew", at,
        enter: () => crewAt([[at.x - 6, at.z - 4], [at.x + 5, at.z - 6], [at.x, at.z - 10]]), done: () => M.enemies.every(p => p.dead) },
      { text: 'Lose the police', done: () => !wanted, enter: () => say('Juno', 'She will hear about that. Good.') }];
    } },
    { title: 'The Accountant', who: 'Juno', pay: 2200, act: 2, build() {
      const u = casino(), front = { x: u.cx, z: u.f - u.s * 6 };
      const c = missionCar('sedan', { x: u.cx + 12, z: u.f - u.s * 9 }, 0xeeeae0, Math.PI / 2);
      say('Juno', "Marr's money runs through The Gilded Tide. Her accountant drives a white Marlin and keeps the books in the boot.");
      return [goTo(front, 'Go to The Gilded Tide Casino', { r: 16 }), { ...getIn(c, "Take the accountant's white sedan"), enter: () => say('Juno', 'Parked out front. He thinks nobody would dare.') },
        { ...goTo(PLACES.garage, 'Bring it to the garage in one piece', { car: () => c, r: 6 }), enter: () => { setWanted(2); say('Odessa Marr', 'Somebody is driving my numbers around town. Find them.'); },
          fail: () => c.hp < c.def.hp * .4 && 'The books are ruined' }];
    } },
    { title: 'Home Turf', who: 'Juno', pay: 3000, act: 2, build() {
      const door = { x: HM.cx, z: HM.cz + HM.d / 2 + 6 };
      say('Juno', "Marr found out where you live. Her people are at your house in the hills. Get there before they burn it.");
      return [goTo(door, 'Get to your house in the hills', { r: 18 }), { text: 'Clear Marr\u2019s crew from your house', at: door,
        enter: () => crewAt([[door.x - 9, door.z + 2], [door.x + 8, door.z + 3], [door.x - 4, door.z + 9], [door.x + 4, door.z + 10], [door.x, door.z + 5]]), done: () => M.enemies.every(p => p.dead) },
      { text: 'Lose the police', done: () => !wanted, enter: () => say('Juno', 'They knew where you sleep, Rook. This ends at her tower.') }];
    } },
    { title: 'Closing Time', who: 'Odessa Marr', pay: 10000, act: 2, build() {
      const t = tower(), lobby = { x: t.cx, z: t.f + t.s * 12 }; let boss;
      say('Juno', `Marr signs the waterfront over tonight, in the lobby of ${t.name}. No signature, no deal.`);
      lend({ ammo: { 3: 24 }, own: [3], armor: 100 });
      return [goTo({ x: t.cx, z: t.f - t.s * 8 }, `Get to ${t.name}`, { r: 16 }), { text: 'Stop Odessa Marr', at: lobby,
        enter: () => { say('Odessa Marr', 'Everything in this city has a price, Rook. Yours was just higher.'); boss = crewAt([[lobby.x - 6, lobby.z - 2], [lobby.x + 6, lobby.z - 2], [lobby.x - 3, lobby.z + 6], [lobby.x + 3, lobby.z + 6], [lobby.x, lobby.z + 3]], { hold: true, boss: true }).pop(); },
        done: () => boss && boss.dead },
      { text: 'Get out of here: back to the garage', at: PLACES.garage, done: () => dist(P, PLACES.garage) < 6 }];
    } },
  );
  /* the end of act one is now a turn in the story, and the end of act two is the end */
  const _nextStepAct = nextStep;
  nextStep = () => {
    const before = save.mission; _nextStepAct();
    if (save.mission === before + 1 && save.mission === ACT_ONE_JOBS) {
      banner('Debt paid', 'Port Calder is yours. For now.', '#8ff0a4', 6);
      say('Juno', 'Crane is gone, and somebody already wants what he left. Come by the garage when you are ready.');
    } else if (save.mission === before + 1 && save.mission === MISSIONS.length) banner('City saved', 'Marr is finished. Port Calder stays yours.', '#8ff0a4', 7);
  };
}
