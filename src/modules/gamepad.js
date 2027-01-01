/* ================================================================================
   GAMEPAD: plays with any controller the browser maps to the standard layout
   (Xbox, PlayStation, Switch Pro and most others) on PC, Mac, Android and iPhone.
   Left stick moves and steers, right stick looks, the triggers shoot and aim on foot
   and drive in a vehicle
   ================================================================================ */
const PAD_BUTTONS = [
  // [button index, what it does, how: a key held while pressed, or an action on press]
  [0, 'jump, climb or handbrake', { hold: 'Space' }],
  [1, 'roll; descend in a helicopter', { hold: 'KeyC', tap: 'KeyC' }],
  [2, 'reload; next station in a car', { tap: 'KeyR' }],
  [3, 'get in or out', { tap: 'KeyE' }],
  [4, 'partners', { tap: 'KeyB' }],
  [5, 'next weapon', { tap: 'KeyQ' }],
  [8, 'map', { tap: 'KeyM' }],
  [9, 'pause', { pause: true }],
  [10, 'sprint', { hold: 'ShiftLeft' }],
  [11, 'horn; focus on foot', { hold: 'KeyH', footTap: 'KeyX' }],
  [12, 'phone', { tap: 'KeyT' }],
  [13, 'cab fares', { tap: 'KeyG' }],
  [14, 'switch character', { tap: 'Tab' }],
  [15, 'partner orders', { tap: 'KeyV' }],
];
const PAD_NAMES = ['A / Cross', 'B / Circle', 'X / Square', 'Y / Triangle', 'LB / L1', 'RB / R1', 'LT / L2', 'RT / R2', 'View / Share', 'Menu / Options', 'Left stick press', 'Right stick press', 'D-pad up', 'D-pad down', 'D-pad left', 'D-pad right'];
{
  const DEAD = .18;
  const dz = v => Math.abs(v) < DEAD ? 0 : (v - Math.sign(v) * DEAD) / (1 - DEAD);
  let was = [], drove = false, fireHeld = false, aimByPad = false, last = performance.now();
  addEventListener('gamepadconnected', e => { if (e.gamepad.mapping !== 'standard') return; padSeen = true; banner('', 'Controller connected', '#3fe0c5', 2); keyHints.refresh(); });
  addEventListener('gamepaddisconnected', () => { stick.x = stick.y = 0; if (fireHeld) firing = false; fireHeld = false; banner('', 'Controller disconnected', '#ffb347', 2); });
  function pressed(b) { return !!b && (b.pressed || b.value > .5); }
  function poll(now) {
    requestAnimationFrame(poll);
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    const pad = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(p => p && p.connected && p.mapping === 'standard');
    if (!pad) return;
    padSeen = true;
    const btn = pad.buttons.map(pressed), down = i => btn[i] && !was[i], up = i => !btn[i] && was[i];
    /* a dialog takes A to confirm and B to cancel */
    if (dialog.open) {
      if (down(0)) document.querySelector('#ask .main,#ask .danger')?.click();
      if (down(1)) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape' }));
      was = btn; return;
    }
    if (down(9)) { if (state === 'play') setPause(true); else if (state === 'paused') setPause(false); }
    if (state !== 'play') { was = btn; return; }
    const lx = dz(pad.axes[0] || 0), ly = dz(pad.axes[1] || 0), rx = dz(pad.axes[2] || 0), ry = dz(pad.axes[3] || 0);
    const lt = pad.buttons[6] ? pad.buttons[6].value : 0, rt = pad.buttons[7] ? pad.buttons[7].value : 0;
    /* in a vehicle the triggers are the pedals; on foot they shoot and aim */
    if (P.car) {
      stick.x = lx; stick.y = Math.abs(ly) > .3 ? ly : lt - rt; drove = true;
      if (fireHeld) { firing = false; fireHeld = false; }
    } else {
      if (drove || lx || ly) { stick.x = lx; stick.y = ly; drove = !!(lx || ly); }
      if (rt > .5 && !fireHeld) { fireHeld = true; firing = true; fired = false; } else if (rt < .3 && fireHeld) { fireHeld = false; firing = false; }
      if (lt > .5 && !aimHeld) { aimHeld = true; aimByPad = true; } else if (lt < .3 && aimByPad) { aimHeld = false; aimByPad = false; }
    }
    if (rx || ry) look(rx * 900 * dt, ry * 650 * dt);
    for (const [i, , how] of PAD_BUTTONS) {
      if (how.hold) { if (down(i)) keys[how.hold] = true; if (up(i)) keys[how.hold] = false; }
      if (down(i)) { const code = how.footTap && !P.car ? how.footTap : how.tap; if (code) action(code); }
    }
    was = btn;
  }
  requestAnimationFrame(poll);
  CONTROL_GROUPS.push(['Controller', [['Left stick', 'move or steer'], ['Right stick', 'look'], ['RT / R2', 'shoot; accelerate in a car'], ['LT / L2', 'aim; brake in a car'],
    ...PAD_BUTTONS.map(([i, what]) => [PAD_NAMES[i], what])]]);
}
