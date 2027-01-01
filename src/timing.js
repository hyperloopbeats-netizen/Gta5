/* =================================================================
   TIMING: how a frame's time is cut into simulation steps.
   Plain functions, tested in tests/timing.test.js.
   ================================================================= */
/* a frame of `seconds` runs as n equal steps of at most `step`; past max steps the game slows down instead of
   freezing, so a long stall (a hidden tab, a hitch) never runs dozens of steps at once */
function splitFrame(seconds, step = 1 / 30, max = 4) {
  const t = Math.min(Math.max(seconds, 0), step * max);
  const n = Math.max(1, Math.ceil(t / step - 1e-9));
  return [n, t / n];
}
/* how many pieces a move of `distance` metres is cut into so that no piece is longer than `piece`, up to `max` */
function substeps(distance, piece = .8, max = 4) {
  return Math.min(max, Math.max(1, Math.ceil(distance / piece - 1e-9)));
}
/* the resolution governor, called every 1.5 s with the average frame time in ms.
   A frame slower than 19.5 ms lowers the resolution a step, but only keeps the lower step if frames got
   at least 8% faster. If they didn't, the browser is capping the frame rate (30 fps in Low Power Mode or
   battery saver) or the CPU is the limit, so the old resolution comes back and that frame time becomes
   the new target. g holds { scale, cap, probe } and is changed in place; the new scale is returned */
function governScale(g, avg, min = .65) {
  g.cap = g.cap || 0;
  if (g.probe) {
    const p = g.probe; g.probe = null;
    if (avg > p.avg * .92) { g.scale = p.from; g.cap = Math.max(g.cap, p.avg); return g.scale; }
  }
  if (g.cap && avg < g.cap * .85) g.cap = 0;          // frames got much faster: the cap has lifted
  const slowMs = g.cap ? g.cap * 1.12 : 19.5, fastMs = g.cap ? g.cap * 1.04 : 17.5;
  if (avg > slowMs && g.scale > min) { g.probe = { from: g.scale, avg }; g.scale = Math.max(min, g.scale - .08); }
  else if (avg < fastMs) g.scale = Math.min(1, g.scale + .04);
  return g.scale;
}
/* a first guess at what the device can do, before any frame has been measured; the governors adjust from there.
   cores: navigator.hardwareConcurrency, memory: navigator.deviceMemory in GB (Chrome and Edge only) */
function deviceTier({ cores, memory, touch }) {
  if ((cores && cores <= 4) || (memory && memory <= 3)) return 'low';
  if (!touch && cores >= 8 && (!memory || memory >= 8)) return 'high';
  return 'mid';
}
