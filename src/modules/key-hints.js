/* ================================================================================
   KEY HINTS: hints name the keys printed on the player's own keyboard (AZERTY, QWERTZ
   and others, where the browser can tell), and the keys the player has rebound
   ================================================================================ */
let keyLayout = null;
/* default code -> the code the player chose (filled by the controls page) */
const keyBinds = {};
const boundCode = code => keyBinds[code] || code;
const keyName = code => keyLabel(boundCode(code), keyLayout);
const keyHints = (() => {
  const written = new WeakMap();
  const lists = [...document.querySelectorAll('.keys')].map(el => [el, el.textContent]);
  let on = false;
  function fixNode(n) {
    if (written.get(n) === n.data) return;
    const out = localKeys(n.data, keyName); written.set(n, out); if (out !== n.data) n.data = out;
  }
  function fix(root) {
    if (root.nodeType === 3) return fixNode(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) fixNode(n);
  }
  const watch = new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') fixNode(m.target); else for (const n of m.addedNodes) fix(n); } });
  function refresh() {
    const differs = Object.keys(keyBinds).length > 0 || (keyLayout && [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].some(ch => keyLabel('Key' + ch, keyLayout) !== ch));
    for (const [el, text] of lists) el.textContent = differs ? localKeyList(text, keyName) : text;
    if (differs && !on) { on = true; watch.observe($('app'), { subtree: true, childList: true, characterData: true }); fix($('app')); }
  }
  return { refresh };
})();
navigator.keyboard?.getLayoutMap?.().then(m => { keyLayout = m; keyHints.refresh(); }).catch(() => {});
