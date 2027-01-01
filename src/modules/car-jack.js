/* ================= police pull you out of a stolen car =================
   When you are in a car you stole (taken from a driver, taken off the street, or a police car) and the
   police are after you, an officer on foot heads for the driver's door whenever the car is slow.
   1. The officer has to be right at the driver's door for 5 seconds.
   2. Then they grab the door and struggle with it for 5 seconds. They hang on even if you drive away.
   3. If you are going fast when those 5 seconds are up, they lose their grip and fall off into the road.
      If not, they get the door open and pull you out (2 seconds), and you go to prison. */
try {
  const J = { door: 0, cop: null, stage: '', t: 0, car: null };
  const DOOR_WAIT = 5, STRUGGLE = 5, PULL = 2, FAST = 9;
  const _enterCarJ = enterCar;
  enterCar = c => {
    const stolen = !!c && (c.driver === 'ai' || c.type === 'police' || (!c.keep && !c.mission));
    _enterCarJ(c);
    if (c && P.car === c && stolen) c.stolen = true;
  };
  const doorOf = c => { const side = c.def.w / 2 + .55, cs = Math.cos(c.yaw), sn = Math.sin(c.yaw); return { x: c.x + cs * side, z: c.z - sn * side, yaw: c.yaw - Math.PI / 2 }; };
  const spd = c => Math.hypot(c.vx || 0, c.vz || 0);
  const cops = () => peds.filter(p => p.cop && !p.dead && p.mesh && !p.ride && !p.car);
  function reset() { if (J.cop && J.cop.mesh) { J.cop.mesh.rotation.set(0, J.cop.mesh.rotation.y, 0); J.cop.jacking = false; } J.door = 0; J.cop = null; J.stage = ''; J.t = 0; J.car = null; }
  function pose(m, reach, shake) {
    if (!m || !m.arms) return;
    m.arms[0].rotation.set(-1.5 * reach + shake, 0, -.2); m.arms[1].rotation.set(-1.5 * reach - shake, 0, .2);
    if (m.legs) { m.legs[0].rotation.x = shake * 1.4; m.legs[1].rotation.x = -shake * 1.4; }
  }
  const step = FXM.guard('car jack', dt => {
    const c = P.car;
    if (state !== 'play' || !c || !c.stolen || !wanted || c.def.air || c.def.bike || (window.__arrest && window.__arrest.busy)) { if (J.stage || J.cop) reset(); return; }
    const D = doorOf(c), v = spd(c);
    if (!J.stage) {
      /* the nearest officer on foot walks to the driver's door while the car is slow */
      let best = null, bd = 30;
      for (const p of cops()) { const d = Math.hypot(p.x - D.x, p.z - D.z); if (d < bd) { bd = d; best = p; } }
      if (!best) { J.door = 0; return; }
      /* far off: they walk over while the car is slow. Close: they stay at the door, hand on the handle */
      if (v < 3 && bd > 2.5) {
        /* the officer keeps walking to the door (their usual stand-off would hold them back) */
        if (!J.walk || J.walk.p !== best) J.walk = { p: best, x: best.x, z: best.z };
        const w = J.walk, dd = Math.hypot(D.x - w.x, D.z - w.z), k = Math.min(1, 4.5 * dt / Math.max(dd, .01));
        w.x += (D.x - w.x) * k; w.z += (D.z - w.z) * k; best.x = w.x; best.z = w.z;
        best.mesh.position.set(best.x, 0, best.z); best.mesh.rotation.y = Math.atan2(D.x - best.x, D.z - best.z);
      } else if (v >= 3) J.walk = null;
      else if (bd <= 2.5 && v < 4) {
        best.x = D.x; best.z = D.z; best.cool = Math.max(best.cool || 0, 1); best.mesh.position.set(D.x, 0, D.z);
        if (J.cop !== best) { J.cop = best; J.door = 0; }
        J.door += dt; best.mesh.rotation.y = D.yaw + Math.PI; pose(best.mesh, .9, Math.sin(performance.now() / 120) * .1);
      } else if (J.cop === best) J.door = Math.max(0, J.door - dt * 2);
      if (J.door >= DOOR_WAIT) {
        J.stage = 'struggle'; J.t = 0; J.car = c; best.jacking = true;
        banner('Police at your door', 'Drive away fast to shake them off', '#ff5a5a', 2.2);
        if (window.__comicPolice) window.__comicPolice.speak('Out of the car! Now!');
        say('Officer', 'Out of the car! Now!');
      }
      return;
    }
    const p = J.cop; if (!p || p.dead) return reset();
    J.t += dt;
    /* the officer hangs on to the door and moves with the car */
    p.x = D.x; p.z = D.z; p.mesh.position.set(D.x, Math.min(.3, v * .02), D.z);
    const jolt = Math.sin(J.t * 18) * (.18 + v * .02);
    if (J.stage === 'struggle') {
      p.mesh.rotation.set(Math.min(.5, v * .03), D.yaw + Math.PI, jolt * .6);
      pose(p.mesh, 1, jolt);
      if (c.mesh) c.mesh.rotation.z = Math.sin(J.t * 21) * .02;
      if (J.t >= STRUGGLE) {
        if (v > FAST) {
          /* lost their grip: thrown into the road */
          p.jacking = false; p.x = D.x + Math.cos(c.yaw) * 1.5; p.z = D.z - Math.sin(c.yaw) * 1.5;
          p.mesh.position.set(p.x, 0, p.z); p.mesh.rotation.set(-Math.PI / 2, D.yaw, 0);
          p.fallT = 2.5; J.fallen = p;
          try { Audio_.noise(.25, .4, 500); } catch (e) {}
          banner('Shaken off', 'The officer fell off the car', '#3fe0c5', 1.8);
          J.stage = ''; J.cop = null; J.door = 0; J.t = 0; J.car = null;
        } else { J.stage = 'pull'; J.t = 0; say('Officer', "Got you. You're coming with me."); }
      }
      return;
    }
    if (J.stage === 'pull') {
      /* the door is open: the officer hauls you out by the collar */
      c.vx *= .8; c.vz *= .8;
      const k = Math.min(1, J.t / PULL);
      p.mesh.rotation.set(-.3 * k, D.yaw + Math.PI, 0); pose(p.mesh, 1.2 - k * .5, Math.sin(J.t * 10) * .25);
      if (J.t >= PULL) {
        reset(); window.__forcePrison = true;
        try { down('busted'); } catch (e) { console.error(e); }
      }
    }
  });
  /* an officer who fell off gets back up */
  const stepFall = FXM.guard('car jack fall', dt => {
    const p = J.fallen; if (!p) return;
    p.fallT -= dt;
    if (p.mesh) p.mesh.rotation.x = p.fallT > 1 ? -Math.PI / 2 : -Math.PI / 2 * Math.max(0, p.fallT);
    if (p.fallT <= 0 || p.dead) { if (p.mesh) p.mesh.rotation.set(0, p.mesh.rotation.y, 0); J.fallen = null; }
  });
  const _tickJ = tick;
  tick = dt => { _tickJ(dt); const d = Math.min(.05, Math.max(.001, dt || .016)); step(d); stepFall(d); };
  window.__carJack = { get stage() { return J.stage; }, get door() { return J.door; }, get t() { return J.t; }, state: J, cop: (x, z) => spawnCop(x, z) };
} catch (e) { console.error('car-jack: this feature failed to start and is off', e); }
