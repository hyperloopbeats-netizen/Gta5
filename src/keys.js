/* =================================================================
   KEYS: what to call a key on the player's own keyboard.
   The game reads keys by position (e.code, so WASD stays WASD on any
   layout) but its hints name QWERTY letters. These functions rename the
   hints for the real layout and for keys the player has rebound.
   Plain functions, tested in tests/keys.test.js.
   ================================================================= */
const KEY_WORDS = { Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Ctrl', ControlRight: 'Ctrl', AltLeft: 'Alt', AltRight: 'Alt', Tab: 'Tab', Enter: 'Enter', Escape: 'Esc', Backspace: 'Backspace', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\' };
/* layout: a Map of code -> printed character (navigator.keyboard.getLayoutMap()), or null for QWERTY names */
function keyLabel(code, layout) {
  const printed = layout && layout.get && layout.get(code);
  if (printed && printed.trim()) return printed.length === 1 ? printed.toUpperCase() : printed;
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit\d$/.test(code)) return code.slice(5);
  if (/^Numpad\d$/.test(code)) return 'Num ' + code.slice(6);
  return KEY_WORDS[code] || code;
}
/* rewrites the QWERTY letters in a hint. `name(code)` gives the label for a key code, already
   following the layout and the player's bindings. Handles "(E)" and "E: take the car" */
function localKeys(text, name) {
  return text
    .replace(/\(([A-Z])\)/g, (_, ch) => '(' + name('Key' + ch) + ')')
    .replace(/(^|· |\n)([A-Z]): /g, (_, pre, ch) => pre + name('Key' + ch) + ': ');
}
/* the same for a list of controls such as "WASD move · E enter or leave car · Q next weapon" */
function localKeyList(text, name) {
  const L = ch => name('Key' + ch);
  return text
    .replace(/(^|· )WASD\b/g, (_, pre) => pre + ['W', 'A', 'S', 'D'].map(L).join(''))
    .replace(/(^|· )([A-Z]) (?=[a-z])/g, (_, pre, ch) => pre + L(ch) + ' ');
}
/* binds: game key -> the physical key the player chose. Returns physical key -> the game key it stands for,
   with '' for a key whose own job moved elsewhere (it then does nothing) */
function physicalMap(binds) {
  const m = {};
  for (const [game, phys] of Object.entries(binds)) { m[phys] = game; if (!(game in m)) m[game] = ''; }
  return m;
}
/* gives `action` the physical key `code`; an action that already had that key gets action's old key */
function rebindKey(binds, action, code, actions) {
  const out = { ...binds }, cur = c => out[c] || c;
  const other = actions.find(c => c !== action && cur(c) === code);
  if (other) out[other] = cur(action);
  out[action] = code;
  for (const c of Object.keys(out)) if (out[c] === c) delete out[c];
  return out;
}
