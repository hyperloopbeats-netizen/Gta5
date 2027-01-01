/* ================================================================================
   CONTROLS CARD: the controls in groups (On foot, Driving, Flying, Phone and menus),
   with key caps that follow the player's keyboard layout and bindings, or the
   on-screen buttons on touch. Shown on the title screen and in a Controls tab
   ================================================================================ */
const CONTROL_GROUPS = [
  ['On foot', [[['KeyW', 'KeyA', 'KeyS', 'KeyD'], 'move'], [['ShiftLeft'], 'sprint'], [['Space'], 'jump or climb'], [['KeyC'], 'roll'],
    ['Mouse', 'look'], ['Click', 'shoot'], ['Right click', 'aim'], [['KeyR'], 'reload'], ['1-9, 0', 'pick a weapon'], [['KeyQ'], 'next weapon'],
    [['KeyN'], 'fire mode'], [['KeyX'], 'focus'], [['Tab'], 'switch character']]],
  ['Driving', [[['KeyE'], 'get in or out'], [['KeyW', 'KeyA', 'KeyS', 'KeyD'], 'drive'], [['Space'], 'handbrake'], [['KeyH'], 'horn'], [['KeyR'], 'next radio station'], [['KeyG'], 'cab fares']]],
  ['Flying', [[['KeyW', 'KeyA', 'KeyS', 'KeyD'], 'fly'], [['Space'], 'climb'], [['KeyC'], 'descend']]],
  ['Phone and menus', [[['KeyT'], 'phone'], [['KeyM'], 'map'], [['KeyB'], 'partners'], [['KeyV'], 'partner orders'], [['KeyP'], 'pause']]],
];
const TOUCH_GROUPS = [
  ['Moving', [['Left side', 'drag to walk or steer'], ['Right side', 'drag to look'], ['JUMP', 'jump, climb or handbrake'], ['ROLL', 'roll; horn in a car; descend in a helicopter']]],
  ['Fighting', [['FIRE', 'shoot'], ['AIM', 'aim'], ['GUN', 'next weapon'], ['LOAD', 'reload'], ['FOCUS', 'focus']]],
  ['Getting around', [['CAR', 'get in or out'], ['MAP', 'map'], ['RADIO', 'next station'], ['II', 'pause']]],
];
/* set by modules/gamepad.js once a controller has been used; the card then lists its buttons */
let padSeen = false;
function controlsCard() {
  const cap = k => `<kbd>${k}</kbd>`;
  const groups = TOUCH ? TOUCH_GROUPS : CONTROL_GROUPS.filter(g => g[0] !== 'Controller' || padSeen);
  return '<div class="ctrlcard">' + groups.map(([title, rows]) => `<section><h4>${title}</h4>` + rows.map(([keys_, what]) =>
    `<div>${Array.isArray(keys_) ? keys_.map(c => cap(keyName(c))).join('') : cap(keys_)}<span>${what}</span></div>`).join('') + '</section>').join('') + '</div>';
}
{
  const old = document.querySelector('#title .keys'), title = old && document.createElement('div');
  if (old) { title.className = 'ctrlhost'; old.replaceWith(title); }
  const draw = () => { if (title) title.innerHTML = controlsCard(); };
  draw();
  const _refreshCard = keyHints.refresh; keyHints.refresh = () => { _refreshCard(); draw(); };
  TABS.controls = () => { const box = el7('div', '', '', PAGE); box.innerHTML = controlsCard(); };
}
