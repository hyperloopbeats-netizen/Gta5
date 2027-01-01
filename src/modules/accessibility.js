/* ================================================================================
   CONTROLS AND ACCESSIBILITY: rebind keys, look sensitivity for mouse, touch and
   controller, invert Y, bigger subtitles, and camera shake off (Settings tab)
   ================================================================================ */
{
  /* every key the game uses, by what it does; rebinding swaps if the new key already does something */
  const ACTIONS = [['KeyW', 'Move forward'], ['KeyA', 'Move left'], ['KeyS', 'Move back'], ['KeyD', 'Move right'], ['Space', 'Jump, climb, handbrake'], ['ShiftLeft', 'Sprint'],
    ['KeyE', 'Get in or out'], ['KeyC', 'Roll, descend'], ['KeyR', 'Reload, radio'], ['KeyQ', 'Next weapon'], ['KeyN', 'Fire mode'], ['KeyX', 'Focus'], ['Tab', 'Switch character'],
    ['KeyH', 'Horn'], ['KeyG', 'Cab fares'], ['KeyT', 'Phone'], ['KeyM', 'Map'], ['KeyB', 'Partners'], ['KeyV', 'Partner orders'], ['KeyP', 'Pause']];
  const FIXED = new Set(['Escape', 'Enter', 'Backspace', 'MetaLeft', 'MetaRight', 'ContextMenu', ...[...'1234567890'].map(d => 'Digit' + d)]);
  Object.assign(keyBinds, save.keys && typeof save.keys === 'object' ? save.keys : {});
  /* physical key -> the game key it stands for (or '' when its own job moved to another key) */
  let byPhysical = {};
  function remap() {
    byPhysical = physicalMap(keyBinds);
    save.keys = { ...keyBinds }; keyHints.refresh();
  }
  remap();
  /* keyboard events for rebound keys reach the game under the key they stand for */
  let relaying = false;
  for (const type of ['keydown', 'keyup']) addEventListener(type, e => {
    if (relaying || !(e.code in byPhysical)) return;
    e.stopImmediatePropagation(); e.preventDefault();
    const as = byPhysical[e.code]; if (!as) return;
    relaying = true; try { window.dispatchEvent(new KeyboardEvent(type, { code: as, key: e.key, repeat: e.repeat, shiftKey: e.shiftKey, bubbles: true, cancelable: true })); } finally { relaying = false; }
  }, true);
  async function rebind() {
    for (;;) {
      const pick = await dialog.ask('Keys', 'Pick an action, then press the key you want for it.', [
        ...ACTIONS.map(([code, what]) => [`${what}: ${keyName(code)}`, code]), ['Reset all keys', 'reset'], ['Done', null, 'main']]);
      if (!pick) return;
      if (pick === 'reset') { for (const k of Object.keys(keyBinds)) delete keyBinds[k]; remap(); persist(); continue; }
      const what = ACTIONS.find(a => a[0] === pick)[1];
      const code = await dialog.askKey(what, `Press the key for <b>${what.toLowerCase()}</b>, or Escape to cancel.`);
      if (!code) continue;
      if (FIXED.has(code)) { await dialog.ask('That key is taken', `${keyLabel(code, keyLayout)} is used for menus and weapons, so it can't be moved.`, [['OK', true, 'main']]); continue; }
      /* whoever had that key gets this action's old key */
      const next = rebindKey(keyBinds, pick, code, ACTIONS.map(a => a[0]));
      for (const k of Object.keys(keyBinds)) delete keyBinds[k];
      Object.assign(keyBinds, next); remap(); persist();
    }
  }
  /* look sensitivity and invert Y apply to the mouse, touch dragging and the controller alike */
  const SENS = [.5, .75, 1, 1.25, 1.5, 2];
  const sens = () => SENS.includes(save.lookSens) ? save.lookSens : 1;
  const _lookA11y = look;
  look = (dx, dy) => _lookA11y(dx * sens(), dy * sens() * (save.invertY ? -1 : 1));
  const SUBS = { normal: 'Normal', large: 'Large', larger: 'Larger' };
  const subs = () => { document.body.classList.toggle('subs-large', save.subs === 'large'); document.body.classList.toggle('subs-larger', save.subs === 'larger'); };
  subs();
  if (!TOUCH) settingBtn(() => 'Keys: change', rebind);
  settingBtn(() => `Look sensitivity: ${Math.round(sens() * 100)}%`, () => { save.lookSens = SENS[(SENS.indexOf(sens()) + 1) % SENS.length]; });
  settingBtn(() => 'Invert Y: ' + (save.invertY ? 'on' : 'off'), () => { save.invertY = !save.invertY; });
  settingBtn(() => 'Subtitles: ' + SUBS[save.subs in SUBS ? save.subs : 'normal'], () => { save.subs = { normal: 'large', large: 'larger', larger: 'normal' }[save.subs in SUBS ? save.subs : 'normal']; subs(); });
  settingBtn(() => 'Camera shake: ' + (save.shake === false ? 'off' : 'on'), () => { save.shake = save.shake === false; });
}
