/* ================================================================================
   MIXER: volume for everything, for music and the radio, and for effects (Settings),
   a mute button on the touch HUD, and music that goes quieter while someone speaks
   ================================================================================ */
{
  const STEPS = [1, .8, .6, .4, .2, 0];
  if (!save.vol || typeof save.vol !== 'object') save.vol = {};
  const vol = k => Number.isFinite(save.vol[k]) ? clamp(save.vol[k], 0, 1) : 1;
  let duck = 1, muteBtn = null;
  function apply() {
    const on = Audio_.on, a = Audio_.ctx, master = vol('master');
    const music_ = master * vol('music') * duck, fx = master * vol('sfx');
    if (a && Audio_.out) Audio_.out.gain.setTargetAtTime(on ? .6 * fx : 0, a.currentTime, .05);
    if (a && Audio_.musicOut) Audio_.musicOut.gain.setTargetAtTime(on ? .6 * music_ : 0, a.currentTime, .12);
    if (music.ac && music.master) music.master.gain.setTargetAtTime(on ? music_ : 0, music.ac.currentTime, .12);
    if (muteBtn) muteBtn.textContent = on ? 'SOUND' : 'MUTED';
  }
  /* the sound engine sets its own levels when it starts and when sound is switched; the mixer's levels go on top */
  const _initMix = Audio_.init; Audio_.init = () => { _initMix(); apply(); };
  const _toggleMix = Audio_.toggle; Audio_.toggle = () => { const on = _toggleMix(); apply(); return on; };
  const _unlockMix = unlockMusic; unlockMusic = () => { _unlockMix(); apply(); };
  const level = (key, name) => settingBtn(() => `${name}: ${Math.round(vol(key) * 100)}%`, () => {
    save.vol[key] = STEPS[(STEPS.findIndex(v => Math.abs(v - vol(key)) < .01) + 1) % STEPS.length]; apply();
  });
  level('master', 'Volume'); level('music', 'Music and radio'); level('sfx', 'Effects');
  /* touch players get a mute button on the HUD; it is the same switch as Sound on the pause screen */
  if (TOUCH) {
    muteBtn = document.createElement('button'); muteBtn.id = 'mutebtn';
    muteBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); $('sound').click(); });
    $('touch').appendChild(muteBtn);
  }
  const _tickMix = tick;
  tick = dt => {
    _tickMix(dt);
    const want = sayT > 0 ? .35 : 1;                  // a subtitle is showing: someone is speaking
    const next = want < duck ? Math.max(want, duck - dt * 4) : Math.min(want, duck + dt * 1.2);
    if (next !== duck) { duck = next; apply(); }
  };
  apply();
}
