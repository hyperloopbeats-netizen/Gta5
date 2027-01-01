/* ================= the front of your house stays clear =================
   No parked car or truck stands right at your house entrance (the front path and the kerb in front of
   it). One that stops there is moved along the street to a clear spot a little further down. */
(() => {
  let t = 0;
  const zone = () => ({ x0: HM.cx - 8, x1: HM.cx + 8, z0: HM.lot.z0 - 10, z1: HM.lot.z0 + 1.5 });
  const inZ = (c, z) => c.x > z.x0 && c.x < z.x1 && c.z > z.z0 && c.z < z.z1;
  const clearAt = (x, z, me) => !cars.some(o => o !== me && !o.dead && Math.hypot(o.x - x, o.z - z) < 7);
  const step = FXM.guard('home front', () => {
    if (state !== 'play' || typeof HM === 'undefined' || !HM.lot) return;
    const Z = zone();
    for (const c of cars) {
      if (c.dead || c === P.car || c.def.air || c.def.boat || !inZ(c, Z)) continue;
      if (Math.hypot(c.vx || 0, c.vz || 0) > 1.2) continue;           /* traffic driving past is fine */
      if (Math.hypot(P.x - c.x, P.z - c.z) < 4 && P.car) continue;
      for (const dx of [22, -22, 30, -30, 38, -38]) {
        const x = HM.cx + dx, z = c.z;
        if (clearAt(x, z, c)) { c.x = x; c.z = z; c.vx = c.vz = 0; if (c.mesh) c.mesh.position.set(c.x, c.mesh.position.y, c.z); break; }
      }
    }
  });
  const _tickHF = tick;
  tick = dt => { _tickHF(dt); if ((t -= dt) <= 0) { t = .5; step(); } };
})();
