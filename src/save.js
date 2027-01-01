/* =================================================================
   SAVES: the main copy, a rolling backup and safe storage access.
   Plain functions with no game state, so tests/save.test.js can run
   them in Node.
   ================================================================= */
/* storage that works when the browser blocks localStorage (some private modes); nothing then survives a reload */
function memoryStorage() {
  const m = new Map();
  return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, key: i => [...m.keys()][i] ?? null, get length() { return m.size; }, memory: true };
}
function safeStorage(get) {
  try { const s = get(); const probe = '__saltline_probe__'; s.setItem(probe, '1'); s.removeItem(probe); return s; } catch (e) { return memoryStorage(); }
}
/* numbers that JSON cannot hold (NaN, Infinity) are written as null; drop them so defaults apply on load */
function cleanSave(v) {
  if (Array.isArray(v)) return v.map(cleanSave);
  if (v && typeof v === 'object') { const o = {}; for (const [k, x] of Object.entries(v)) { if (typeof x === 'number' && !Number.isFinite(x)) continue; o[k] = cleanSave(x); } return o; }
  return v;
}
/* splits a save into progress and the settings named in keys, so each can be stored on its own */
function splitSave(obj, keys) {
  const progress = {}, settings = {};
  for (const [k, v] of Object.entries(obj || {})) (keys.includes(k) ? settings : progress)[k] = v;
  return { progress, settings };
}
function makeSaveStore(storage, key, now = () => Date.now(), settingsKey = key + '-settings') {
  const BACKUP = key + '-backup';
  const read = k => { let t; try { t = storage.getItem(k); } catch (e) { return undefined; } if (!t) return null; try { return JSON.parse(t); } catch (e) { return undefined; } };
  const put = (k, v) => { try { storage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  return {
    key, backupKey: BACKUP, memory: !!storage.memory,
    /* from: 'main', 'backup' (main copy missing or damaged), 'none' (first run) */
    load() {
      const main = read(key);
      if (main && typeof main === 'object' && !Array.isArray(main)) return { data: main, from: 'main' };
      const bak = read(BACKUP);
      if (bak && bak.data && typeof bak.data === 'object') return { data: bak.data, from: 'backup', at: bak.at };
      return { data: null, from: main === undefined ? 'damaged' : 'none' };
    },
    write: obj => put(key, cleanSave(obj)),
    /* settings live under their own key, so a new game, a damaged save or an import leaves them alone */
    writeSettings: obj => put(settingsKey, cleanSave(obj)),
    loadSettings: () => { const v = read(settingsKey); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; },
    backup: obj => put(BACKUP, { at: now(), data: cleanSave(obj) }),
    readBackup: () => read(BACKUP),
  };
}
/* a save as a code the player can keep or move to another device: "GTAIM6-SAVE:" and base64 JSON */
const SAVE_CODE = 'GTAIM6-SAVE:';
function encodeSave(progress, at = Date.now()) {
  const json = JSON.stringify({ game: 'GTAIM6', v: 1, at, progress: cleanSave(progress) });
  return SAVE_CODE + btoa(unescape(encodeURIComponent(json)));
}
/* accepts a code, the JSON a code holds, or a plain save object; returns { progress, at } or null */
function decodeSave(text) {
  let v; const t = String(text || '').trim();
  try { v = JSON.parse(t.startsWith(SAVE_CODE) ? decodeURIComponent(escape(atob(t.slice(SAVE_CODE.length).replace(/\s+/g, '')))) : t); } catch (e) { return null; }
  const progress = v && v.game === 'GTAIM6' ? v.progress : v;
  if (!progress || typeof progress !== 'object' || Array.isArray(progress)) return null;
  if (!Number.isFinite(progress.money) || !Number.isFinite(progress.mission) || !Array.isArray(progress.ammo) || !Array.isArray(progress.owned)) return null;
  return { progress: cleanSave(progress), at: v && v.at };
}
/* a one-line description of a save for the slot list */
function describeSave(p, jobs) {
  if (!p) return 'Empty';
  return `Job ${Math.min((p.mission | 0) + 1, jobs)} of ${jobs} · $${(p.money | 0).toLocaleString('en-US')}`;
}
