/* ================================================================================
   CONTROLS: touch or mouse and keys. Auto picks from the main pointer when the page
   loads; the Settings tab can fix it, and a tap on a mouse-mode screen (or a mouse on
   a touch-mode screen) offers to switch once
   ================================================================================ */
{
  const NAMES = { auto: 'Auto', touch: 'Touch', mouse: 'Mouse and keys' };
  const choose = v => { try { STORE.setItem(CONTROLS_KEY, v); } catch (e) {} };
  const switchTo = v => { choose(v); persist(); location.reload(); };
  settingBtn(() => 'Controls: ' + NAMES[CONTROLS] + (CONTROLS === 'auto' ? ` (${TOUCH ? 'touch' : 'mouse'})` : ''), async () => {
    const next = { auto: 'touch', touch: 'mouse', mouse: 'auto' }[CONTROLS] || 'auto';
    if (await confirmBox('Change controls?', `The game reloads with <b>${NAMES[next]}</b> controls. Your progress is saved.`, 'Change and reload')) switchTo(next);
  });
  let offered = CONTROLS !== 'auto';
  addEventListener('pointerdown', async e => {
    if (offered || dialog.open) return;
    const want = e.pointerType === 'touch' && !TOUCH ? 'touch' : e.pointerType === 'mouse' && TOUCH ? 'mouse' : null;
    if (!want) return;
    offered = true;
    const yes = await confirmBox(want === 'touch' ? 'Use touch controls?' : 'Use mouse and keys?',
      want === 'touch' ? 'You tapped the screen, but the game is set up for a mouse and keyboard. Switching reloads the game with on-screen buttons. Your progress is saved.'
        : 'You used a mouse, but the game is set up for touch. Switching reloads the game with mouse aiming and keyboard controls. Your progress is saved.',
      'Switch and reload', 'Keep these');
    if (yes) switchTo(want); else choose(TOUCH ? 'touch' : 'mouse');
  }, true);
}
