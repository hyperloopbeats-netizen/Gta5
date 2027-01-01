/* ================================================================================
   SAVE SLOTS: three games side by side, and a game you can export as a file or a code
   and bring back on any device (Saves on the title screen and on the Settings tab)
   ================================================================================ */
{
  const JOBS = MISSIONS.length;
  const slotSave = n => { try { return JSON.parse(STORE.getItem(slotKey(n))); } catch (e) { return null; } };
  const stamp = () => new Date().toISOString().slice(0, 10);
  function download(text, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  async function exportGame() {
    persist();
    const code = encodeSave(progressOf(save));
    download(code, `gtaim6-save-slot${SLOT}-${stamp()}.txt`);
    let copied = false; try { await navigator.clipboard.writeText(code); copied = true; } catch (e) {}
    await dialog.ask('Game exported', `A save file for slot ${SLOT} (${describeSave(save, JOBS)}) was downloaded.${copied ? ' Its code is also copied, so you can paste it on another device.' : ''} Import it from Saves to carry on there.`, [['OK', true, 'main']]);
  }
  const pickFile = () => new Promise(r => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.txt,.json,text/plain,application/json'; i.onchange = () => { const f = i.files[0]; if (!f) return r(null); const fr = new FileReader(); fr.onload = () => r(String(fr.result)); fr.onerror = () => r(null); fr.readAsText(f); }; i.click(); });
  async function importGame() {
    const how = await dialog.ask('Import a game', 'Pick a save file you exported, or paste a save code.', [['Cancel', null], ['Paste a code', 'paste'], ['Pick a file', 'file', 'main']]);
    if (!how) return;
    const text = how === 'file' ? await pickFile() : prompt('Paste the save code');
    if (!text) return;
    const got = decodeSave(text);
    if (!got) return dialog.ask('That isn\u2019t a GTAIM6 save', 'The file or code could not be read as a saved game. Nothing was changed.', [['OK', true, 'main']]);
    const now = save.mission > 0 || save.money !== 40;
    if (!await confirmBox('Replace this slot?', `Slot ${SLOT} gets the imported game (${describeSave(got.progress, JOBS)}).${now ? ` The game there now (${describeSave(save, JOBS)}) can be brought back with <b>Restore last game</b>.` : ''}`, 'Import', 'Cancel')) return;
    try { STORE.setItem(BACKUP_KEY, JSON.stringify(progressOf(save))); } catch (e) {}
    save = Object.assign(fresh(), got.progress, settingsOf(save)); persist(); location.reload();
  }
  async function openSaves() {
    const buttons = [];
    for (let n = 1; n <= SLOTS; n++) buttons.push([`Slot ${n}${n === SLOT ? ' (playing)' : ''}: ${describeSave(n === SLOT ? save : slotSave(n), JOBS)}`, 'slot' + n, n === SLOT ? 'main' : '']);
    buttons.push(['Export this game', 'export'], ['Import a game', 'import'], ['Close', null]);
    const pick = await dialog.ask('Saves', 'Each slot is its own game. Settings are shared. Export a game to keep a copy outside this browser or to move it to another device.', buttons);
    if (pick === 'export') return exportGame();
    if (pick === 'import') return importGame();
    const n = pick && +pick.slice(4);
    if (!n || n === SLOT) return;
    if (!await confirmBox(`Play slot ${n}?`, `The game reloads with slot ${n} (${describeSave(slotSave(n), JOBS)}). Slot ${SLOT} is saved first.`, 'Switch and reload')) return;
    persist(); try { STORE.setItem(SLOT_KEY, String(n)); } catch (e) {} location.reload();
  }
  const b = document.createElement('button'); b.id = 'saves'; b.textContent = 'Saves'; b.onclick = openSaves; $('new').after(b);
  settingBtn(() => `Saves: slot ${SLOT}, export, import`, openSaves);
}
