/* =================================================================
   DESTRUCTIBLES MODULE: car-smashable backyard fences, toppling
   falling trees, and flying knocked mailboxes — distance-gated so
   driving/flying far away stays butter-smooth
   ================================================================= */
(() => {
  const data = window.__destructData;
  if (!data) return;
  const trees = data.trees10 || [];
  const fences = data.byFence10 || [];
  const mailboxes = data.mailboxes10 || [];

  const zeroMat = new T.Matrix4().makeScale(0, 0, 0);
  const plankGeo = new T.BoxGeometry(.22, .07, 1.15);
  const plankMat = cm(0x8e6b4a);
  const leafGeo = new T.IcosahedronGeometry(.18, 0);
  const leafMat = cm(0x3f8a42);
  const trunkMat = cm(0x6b4a30);
  const crownMat = mat(0x3f8a42, { roughness: .9 });
  const fallTrunkGeo = new T.CylinderGeometry(.18, .3, 2.6, 7).translate(0, 1.3, 0);
  const fallCrownGeo1 = new T.IcosahedronGeometry(1.7, 1).translate(0, 3.5, 0);
  const fallCrownGeo2 = new T.IcosahedronGeometry(1.15, 1).translate(.7, 4.6, .3);

  const flyingPlanks = [];
  const flyingMailboxes = [];
  const fallingTrees = [];

  const hideInstance = (im, idx) => {
    if (!im || idx < 0) return;
    im.setMatrixAt(idx, zeroMat);
    im.instanceMatrix.needsUpdate = true;
  };

  function spawnPlanks(x, y, z, vx, vz, count = 6) {
    for (let i = 0; i < count; i++) {
      if (flyingPlanks.length >= 30) {
        const old = flyingPlanks.shift();
        scene.remove(old.m);
      }
      const isLeaf = count < 0;
      const m = new T.Mesh(isLeaf ? leafGeo : plankGeo, isLeaf ? leafMat : plankMat);
      m.position.set(x + rand(-.5, .5), y + rand(-.3, .5), z + rand(-.5, .5));
      scene.add(m);
      flyingPlanks.push({
        m,
        vx: vx * rand(.45, 1.05) + rand(-4, 4),
        vy: rand(2.5, 6.8),
        vz: vz * rand(.45, 1.05) + rand(-4, 4),
        rx: rand(-9, 9), ry: rand(-9, 9), rz: rand(-9, 9),
        life: 3.4,
      });
    }
  }

  function spawnLeaves(x, z, vx, vz) {
    for (let i = 0; i < 6; i++) {
      if (flyingPlanks.length >= 32) {
        const old = flyingPlanks.shift();
        scene.remove(old.m);
      }
      const m = new T.Mesh(leafGeo, leafMat);
      m.position.set(x + rand(-.9, .9), rand(2.4, 4.2), z + rand(-.9, .9));
      scene.add(m);
      flyingPlanks.push({
        m,
        vx: vx * rand(.2, .65) + rand(-3.5, 3.5),
        vy: rand(1.2, 4.2),
        vz: vz * rand(.2, .65) + rand(-3.5, 3.5),
        rx: rand(-6, 6), ry: rand(-6, 6), rz: rand(-6, 6),
        life: 2.6,
      });
    }
  }

  function toppleTree(t, vx, vz) {
    t.hit = true;
    if (t.col) { removeCollider(t.col); t.col = null; }
    if (t.__ims) for (const [im, i] of t.__ims) hideInstance(im, i);
    const s = t.s || 1;
    const pivot = new T.Group();
    pivot.position.set(t.x, 0, t.z);
    // orient pivot so local +Z points away from impact velocity
    const fallYaw = Math.atan2(vx, vz);
    pivot.rotation.y = fallYaw;
    const body = new T.Group();
    body.scale.setScalar(s);
    const tr = new T.Mesh(fallTrunkGeo, trunkMat); tr.castShadow = true; body.add(tr);
    const c1 = new T.Mesh(fallCrownGeo1, crownMat); c1.castShadow = true; body.add(c1);
    const c2 = new T.Mesh(fallCrownGeo2, crownMat); c2.castShadow = true; body.add(c2);
    pivot.add(body);
    scene.add(pivot);
    fallingTrees.push({ pivot, body, ang: 0, vel: 1.6, bounced: false, settleT: 0 });
    spawnLeaves(t.x, t.z, vx, vz);
    Audio_.noise(.28, .42, 420);
    Audio_.tone(120, .2, .25, 'triangle');
  }

  function smashFence(f, vx, vz) {
    f.hit = true;
    if (f.col) { removeCollider(f.col); f.col = null; }
    hideInstance(f.__im, f.__i);
    spawnPlanks(f.x, f.y, f.z, vx, vz, 6);
    Audio_.noise(.22, .38, 950);
    if (typeof puff === 'function') puff('smoke', f.x, .8, f.z, 3, .4, .3, 1.0);
  }

  function knockMailbox(mb, vx, vz) {
    mb.hit = true;
    flyingMailboxes.push({
      g: mb.g,
      vx: vx * rand(.65, 1.15) + rand(-2, 2),
      vy: rand(4.5, 7.6),
      vz: vz * rand(.65, 1.15) + rand(-2, 2),
      rx: rand(-11, 11), ry: rand(-8, 8), rz: rand(-11, 11),
      life: 6.0,
      bounced: false,
    });
    if (typeof sparks === 'function') sparks(mb.x, .8, mb.z, 12, vx * .2, vz * .2, 3.2);
    Audio_.noise(.14, .34, 2100);
    Audio_.tone(340, .1, .16, 'square');
  }

  function updateDestructibles(dt) {
    // 1. Check car collisions ONLY when driving a ground vehicle at speed
    const c = state === 'play' ? P.car : null;
    if (c && !c.def.air && !c.dead) {
      const spd = Math.hypot(c.vx || 0, c.vz || 0);
      if (spd > 2.2) {
        const cx = c.x, cz = c.z;
        const r = Math.max(1.25, (c.def.w || 2) * .68);
        // Mailboxes
        for (let i = 0; i < mailboxes.length; i++) {
          const mb = mailboxes[i];
          if (mb.hit) continue;
          if (Math.abs(mb.x - cx) > r + 1 || Math.abs(mb.z - cz) > r + 1) continue;
          if (Math.hypot(mb.x - cx, mb.z - cz) < r + .45) {
            knockMailbox(mb, c.vx, c.vz);
          }
        }
        // Backyard fences (speed > 2.8)
        if (spd > 2.8) {
          for (let i = 0; i < fences.length; i++) {
            const f = fences[i];
            if (f.hit) continue;
            if (Math.abs(f.x - cx) > f.sx * .5 + r + .5 || Math.abs(f.z - cz) > f.sz * .5 + r + .5) continue;
            smashFence(f, c.vx, c.vz);
            c.vx *= .9; c.vz *= .9;
          }
        }
        // Trees (speed > 3.8)
        if (spd > 3.8) {
          for (let i = 0; i < trees.length; i++) {
            const t = trees[i];
            if (t.hit) continue;
            if (Math.abs(t.x - cx) > 2.6 || Math.abs(t.z - cz) > 2.6) continue;
            if (Math.hypot(t.x - cx, t.z - cz) < r + .55) {
              toppleTree(t, c.vx, c.vz);
              c.vx *= .78; c.vz *= .78;
              if (typeof hurtCar === 'function') hurtCar(c, Math.min(10, spd * .35));
            }
          }
        }
      }
    }

    // 2. Animate falling trees
    for (let i = fallingTrees.length - 1; i >= 0; i--) {
      const ft = fallingTrees[i];
      if (ft.settled) continue;
      ft.vel += 6.2 * Math.sin(Math.max(.18, ft.ang)) * dt;
      ft.ang += ft.vel * dt;
      const maxAng = Math.PI * .47;
      if (ft.ang >= maxAng) {
        ft.ang = maxAng;
        if (!ft.bounced) {
          ft.bounced = true;
          ft.vel = -ft.vel * .22;
          Audio_.noise(.18, .28, 220);
        } else {
          ft.vel = 0;
          ft.settled = true;
        }
      }
      ft.body.rotation.x = ft.ang;
    }

    // 3. Animate flying fence planks & leaves
    for (let i = flyingPlanks.length - 1; i >= 0; i--) {
      const p = flyingPlanks[i];
      p.life -= dt;
      if (p.life <= 0) { scene.remove(p.m); flyingPlanks.splice(i, 1); continue; }
      p.vy -= 17 * dt;
      p.m.position.x += p.vx * dt;
      p.m.position.y += p.vy * dt;
      p.m.position.z += p.vz * dt;
      p.m.rotation.x += p.rx * dt;
      p.m.rotation.y += p.ry * dt;
      p.m.rotation.z += p.rz * dt;
      if (p.m.position.y < .08) {
        p.m.position.y = .08;
        p.vy = -p.vy * .28;
        p.vx *= .62; p.vz *= .62;
        p.rx *= .55; p.ry *= .55; p.rz *= .55;
      }
    }

    // 4. Animate knocked mailboxes
    for (let i = flyingMailboxes.length - 1; i >= 0; i--) {
      const mb = flyingMailboxes[i];
      mb.life -= dt;
      mb.vy -= 18 * dt;
      mb.g.position.x += mb.vx * dt;
      mb.g.position.y += mb.vy * dt;
      mb.g.position.z += mb.vz * dt;
      mb.g.rotation.x += mb.rx * dt;
      mb.g.rotation.y += mb.ry * dt;
      mb.g.rotation.z += mb.rz * dt;
      if (mb.g.position.y < .14) {
        mb.g.position.y = .14;
        if (!mb.bounced) { mb.bounced = true; Audio_.noise(.12, .2, 1600); }
        mb.vy = -mb.vy * .3;
        mb.vx *= .6; mb.vz *= .6;
        mb.rx *= .5; mb.ry *= .5; mb.rz *= .5;
      }
      if (mb.life <= 0) flyingMailboxes.splice(i, 1);
    }
  }

  const _tickD = tick;
  tick = dt => {
    _tickD(dt);
    updateDestructibles(dt);
  };

  window.__destructStats = () => ({
    fencesHit: fences.filter(f => f.hit).length,
    treesHit: trees.filter(t => t.hit).length,
    mailboxesHit: mailboxes.filter(m => m.hit).length,
  });
})();
