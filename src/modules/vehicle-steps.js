/* ================================================================================
   VEHICLE STEPS: a fast vehicle moves in pieces under a metre, so it hits thin props,
   people and other cars instead of passing through them between two frames
   ================================================================================ */
const _driveWhole = driveCar;
driveCar = (c, dt, throttle, steer, hb) => {
  const n = c.def.air ? 1 : substeps(Math.hypot(c.vx, c.vz) * dt);
  for (let i = 0; i < n; i++) _driveWhole(c, dt / n, throttle, steer, hb);
};
