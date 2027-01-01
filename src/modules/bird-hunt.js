/* ================================================================================
   SHOOTABLE BIRDS WITH 3 KILL ANIMATIONS, FEATHERS & FLYING PARTS:
   Lets players shoot pigeons, gulls, cardinals (birds15), and high sky gulls
   with any firearm or explosion. Every kill triggers one of 3 distinct dramatic
   animations scattering fluttering feathers and tumbling dismembered parts:
     0. Feather Burst Detonation — explodes mid-air into feathers + flying chunks
     1. Corkscrew Spiral Plunge  — spins nose-down trailing feathers, shatters on impact
     2. Spin-Launch Dismember    — launches sideways splitting wings/head/tail/body apart
   ================================================================================ */
{
  const MAX_FEATHERS = 220;
  const MAX_PARTS = 96;
  const feathers = [];
  const birdParts = [];
  const spirals = [];
  let killAnimIdx = 0;
  let birdKills = 0;

  /* Shared geometries for feathers & bird anatomy pieces */
  const featherGeo = new T.PlaneGeometry(0.14, 0.055);
  const wingPieceGeo = new T.BoxGeometry(0.28, 0.032, 0.16);
  const headPieceGeo = new T.SphereGeometry(0.085, 7, 5);
  const torsoPieceGeo = new T.BoxGeometry(0.16, 0.13, 0.22);
  const tailPieceGeo = new T.BoxGeometry(0.14, 0.03, 0.18);
  const beakPieceGeo = new T.ConeGeometry(0.032, 0.1, 4);

  const PALETTES = {
    pigeon: { feather: [0x8b90a0, 0x6c7284, 0xb5bbc8, 0x596478], body: 0x7b8090, wing: 0x5e6577, beak: 0x3a3a40 },
    gull: { feather: [0xf4f6f8, 0xffffff, 0xd4dbe3, 0xb9c2cc], body: 0xf4f6f8, wing: 0xb9c2cc, beak: 0xf2a134 },
    cardinal: { feather: [0xd6252f, 0xef4444, 0xb3121c, 0xf87171], body: 0xc9222b, wing: 0x8c1420, beak: 0xf2a134 },
  };

  function getMat(cache, hex, doubleSided = false) {
    let m = cache.get(hex);
    if (!m) {
      m = doubleSided
        ? new T.MeshBasicMaterial({ color: hex, side: T.DoubleSide })
        : new T.MeshStandardMaterial({ color: hex, roughness: 0.78 });
      cache.set(hex, m);
    }
    return m;
  }
  const fMatCache = new Map();
  const pMatCache = new Map();

  function spawnFeathers(x, y, z, kind, count, speed = 5.5, dirX = 0, dirY = 0, dirZ = 0) {
    const pal = (PALETTES[kind] || PALETTES.gull).feather;
    for (let i = 0; i < count; i++) {
      while (feathers.length >= MAX_FEATHERS) {
        const old = feathers.shift();
        scene.remove(old.m);
      }
      const m = new T.Mesh(featherGeo, getMat(fMatCache, pick(pal), true));
      m.scale.setScalar(rand(0.75, 1.55));
      m.position.set(x + rand(-0.12, 0.12), Math.max(0.15, y + rand(-0.1, 0.1)), z + rand(-0.12, 0.12));
      m.rotation.set(rand(6.28), rand(6.28), rand(6.28));
      scene.add(m);
      feathers.push({
        m,
        vx: dirX * rand(0.3, 1.1) + rand(-speed, speed),
        vy: dirY * rand(0.2, 0.9) + rand(0.8, speed * 0.9),
        vz: dirZ * rand(0.3, 1.1) + rand(-speed, speed),
        sway: rand(0, 6.28),
        swaySpd: rand(2.5, 5.2),
        spin: rand(-6, 6),
        t: 0,
        life: rand(3.6, 6.2),
      });
    }
  }

  function spawnParts(x, y, z, kind, count, speed = 6.2, dirX = 0, dirY = 0, dirZ = 0, scale = 1) {
    const pal = PALETTES[kind] || PALETTES.gull;
    const shapes = [
      [wingPieceGeo, pal.wing],
      [wingPieceGeo, pal.wing],
      [headPieceGeo, pal.body],
      [torsoPieceGeo, pal.body],
      [tailPieceGeo, pal.wing],
      [beakPieceGeo, pal.beak],
      [torsoPieceGeo, 0x9c1f2e],
      [wingPieceGeo, 0x9c1f2e],
    ];
    for (let i = 0; i < count; i++) {
      while (birdParts.length >= MAX_PARTS) {
        const old = birdParts.shift();
        scene.remove(old.m);
      }
      const [geo, hex] = shapes[i % shapes.length];
      const m = new T.Mesh(geo, getMat(pMatCache, hex, false));
      m.scale.setScalar(scale * rand(0.65, 1.15));
      m.position.set(x + rand(-0.1, 0.1), Math.max(0.18, y + rand(-0.08, 0.08)), z + rand(-0.1, 0.1));
      m.rotation.set(rand(6.28), rand(6.28), rand(6.28));
      scene.add(m);
      birdParts.push({
        m,
        vx: dirX * rand(0.4, 1.25) + rand(-speed, speed),
        vy: dirY * rand(0.25, 0.9) + rand(1.6, speed * 0.95),
        vz: dirZ * rand(0.4, 1.25) + rand(-speed, speed),
        vrx: rand(-14, 14),
        vry: rand(-12, 12),
        vrz: rand(-14, 14),
        t: 0,
        life: rand(4.5, 7.5),
      });
    }
  }

  function makeSpiralProxy(kind, scale = 1) {
    const pal = PALETTES[kind] || PALETTES.gull;
    const g = new T.Group();
    const b = new T.Mesh(torsoPieceGeo, getMat(pMatCache, pal.body, false));
    g.add(b);
    const wl = new T.Mesh(wingPieceGeo, getMat(pMatCache, pal.wing, false));
    wl.position.set(-0.22, 0.04, 0);
    g.add(wl);
    const wr = new T.Mesh(wingPieceGeo, getMat(pMatCache, pal.wing, false));
    wr.position.set(0.22, 0.04, 0);
    g.add(wr);
    const hd = new T.Mesh(headPieceGeo, getMat(pMatCache, pal.body, false));
    hd.position.set(0, 0.08, 0.14);
    g.add(hd);
    g.scale.setScalar(scale);
    return g;
  }

  /* Trigger one of the 3 distinct dramatic bird kill animations */
  function killBird(x, y, z, kind, scale, d, hideCb) {
    const anim = killAnimIdx % 3;
    killAnimIdx++;
    birdKills++;

    const dx = d ? d.x : 0, dy = d ? d.y : 0.2, dz = d ? d.z : 0;
    if (hideCb) hideCb();
    if (typeof Audio_ !== 'undefined' && Audio_.noise) {
      Audio_.noise(0.14, 0.24, anim === 0 ? 1150 : 880);
      if (Audio_.tone) Audio_.tone(anim === 1 ? 1500 : 980, 0.08, 0.12, 'triangle');
    }
    if (typeof window.__flashHitmarker === 'function') window.__flashHitmarker(true);
    if (typeof damageNumber === 'function') damageNumber(x, y + 0.45, z, anim === 0 ? 'BURST!' : anim === 1 ? 'SPIRAL!' : 'SHRED!', true);
    if (typeof puff === 'function') puff('blood', x, y, z, 5, 1.4, 0.09, 0.45, 0.8);

    if (anim === 0) {
      /* Animation 1: Feather Burst Detonation — explodes instantly into feathers + tumbling parts */
      spawnFeathers(x, y, z, kind, 26, 6.4, dx * 2.5, dy * 1.5, dz * 2.5);
      spawnParts(x, y, z, kind, 12, 6.8, dx * 3.0, dy * 1.5, dz * 3.0, scale);
    } else if (anim === 1) {
      /* Animation 2: Corkscrew Spiral Plunge — spins down trailing feathers then explodes on ground */
      spawnFeathers(x, y, z, kind, 12, 4.2, dx * 2, 1.0, dz * 2);
      const sg = makeSpiralProxy(kind, scale);
      sg.position.set(x, y, z);
      scene.add(sg);
      spirals.push({
        g: sg, kind, scale,
        x, y: Math.max(0.55, y), z,
        vx: dx * 3.4 + rand(-1.5, 1.5),
        vy: Math.max(-1.2, dy * 1.5 + 1.8),
        vz: dz * 3.4 + rand(-1.5, 1.5),
        a: rand(0, 6.28),
        trailT: 0,
        t: 0,
      });
    } else {
      /* Animation 3: Spin-Launch Dismember — punches bird along shot, flying apart in wide arcs */
      spawnFeathers(x, y, z, kind, 20, 4.8, dx * 6.5, dy * 3.2 + 2.2, dz * 6.5);
      spawnParts(x, y, z, kind, 14, 5.2, dx * 9.0, dy * 4.0 + 3.0, dz * 9.0, scale);
    }

    if (birdKills === 1 || birdKills % 5 === 0) {
      banner(`${birdKills} ${birdKills === 1 ? 'Bird' : 'Birds'} Down`, anim === 0 ? 'Feather burst' : anim === 1 ? 'Spiral plunge' : 'Clean shred', '#ffb347', 1.5);
    }
  }

  function stepBirdFx(dt) {
    for (let i = feathers.length - 1; i >= 0; i--) {
      const f = feathers[i];
      f.t += dt;
      if (f.t >= f.life) { scene.remove(f.m); feathers.splice(i, 1); continue; }
      const p = f.m.position;
      if (p.y > 0.06) {
        f.vy -= 1.6 * dt;
        if (f.vy < -1.15) f.vy = -1.15; /* terminal gentle flutter speed */
        const drag = Math.exp(-dt * 2.4);
        f.vx *= drag;
        f.vz *= drag;
        p.x += (f.vx + Math.sin(f.t * f.swaySpd + f.sway) * 0.9) * dt;
        p.y = Math.max(0.06, p.y + f.vy * dt);
        p.z += (f.vz + Math.cos(f.t * f.swaySpd * 0.8 + f.sway) * 0.9) * dt;
        f.m.rotation.x += f.spin * dt;
        f.m.rotation.z += f.spin * 0.7 * dt;
      } else {
        f.m.rotation.x = lerp(f.m.rotation.x, -Math.PI / 2, Math.min(1, dt * 6));
      }
      if (f.life - f.t < 0.8) f.m.scale.multiplyScalar(Math.max(0.05, 1 - dt * 1.4));
    }

    for (let i = birdParts.length - 1; i >= 0; i--) {
      const b = birdParts[i];
      b.t += dt;
      if (b.t >= b.life) { scene.remove(b.m); birdParts.splice(i, 1); continue; }
      const p = b.m.position;
      b.vy -= 16 * dt;
      p.x += b.vx * dt;
      p.y += b.vy * dt;
      p.z += b.vz * dt;
      b.m.rotation.x += b.vrx * dt;
      b.m.rotation.y += b.vry * dt;
      b.m.rotation.z += b.vrz * dt;
      if (p.y <= 0.08) {
        p.y = 0.08;
        if (b.vy < -2.2) b.vy *= -0.38;
        else b.vy = 0;
        b.vx *= Math.exp(-dt * 4.5);
        b.vz *= Math.exp(-dt * 4.5);
        b.vrx *= Math.exp(-dt * 5.0);
        b.vry *= Math.exp(-dt * 5.0);
        b.vrz *= Math.exp(-dt * 5.0);
      }
      if (b.life - b.t < 0.8) b.m.scale.multiplyScalar(Math.max(0.05, 1 - dt * 1.4));
    }

    for (let i = spirals.length - 1; i >= 0; i--) {
      const s = spirals[i];
      s.t += dt;
      s.vy -= 11.5 * dt;
      s.a += dt * 14;
      s.x += (s.vx + Math.cos(s.a) * 1.6) * dt;
      s.y += s.vy * dt;
      s.z += (s.vz + Math.sin(s.a) * 1.6) * dt;
      s.g.position.set(s.x, Math.max(0.18, s.y), s.z);
      s.g.rotation.set(1.1 + s.t * 4, s.a, s.t * 16);

      if ((s.trailT -= dt) <= 0) {
        s.trailT = 0.045;
        spawnFeathers(s.x, s.y, s.z, s.kind, 2, 1.4, -s.vx * 0.2, 0.8, -s.vz * 0.2);
      }

      if (s.y <= 0.24 || s.t > 3.2) {
        scene.remove(s.g);
        spawnFeathers(s.x, Math.max(0.25, s.y), s.z, s.kind, 18, 5.2, 0, 2.2, 0);
        spawnParts(s.x, Math.max(0.25, s.y), s.z, s.kind, 10, 5.4, 0, 2.5, 0, s.scale);
        if (typeof Audio_ !== 'undefined' && Audio_.noise) Audio_.noise(0.11, 0.2, 520);
        spirals.splice(i, 1);
      }
    }
  }

  /* Ray-sphere check against both birds15 (ground/soaring) and sky gulls */
  function rayHitBird(o, d, maxT) {
    const isScoped = typeof WEAPONS !== 'undefined' && WEAPONS[P.weapon] && WEAPONS[P.weapon].scope && typeof aimAmt !== 'undefined' && aimAmt > 0.5;
    const isShotgun = typeof WEAPONS !== 'undefined' && WEAPONS[P.weapon] && WEAPONS[P.weapon].pellets > 1;
    const pad = isScoped ? 0.42 : isShotgun ? 0.6 : 0.48;

    let best = null;
    let bestT = maxT;

    if (typeof birds15 !== 'undefined') {
      for (const q of birds15) {
        if (!q || q.x > 1e6 || !q.g || !q.g.visible) continue;
        const bx = q.x, by = (q.y || 0) + 0.28, bz = q.z;
        const rx = bx - o.x, ry = by - o.y, rz = bz - o.z;
        const proj = rx * d.x + ry * d.y + rz * d.z;
        if (proj < 0.5 || proj >= bestT) continue;
        const rad = (q.kind === 'gull' ? 0.68 : q.kind === 'pigeon' ? 0.46 : 0.4) + pad;
        const dx = o.x + d.x * proj - bx, dy = o.y + d.y * proj - by, dz = o.z + d.z * proj - bz;
        if (dx * dx + dy * dy + dz * dz <= rad * rad) {
          bestT = proj;
          best = {
            x: bx, y: by, z: bz, kind: q.kind,
            scale: q.kind === 'gull' ? 1.45 : q.kind === 'cardinal' ? 0.85 : 1.0,
            hide: () => { q.x = 1e7; q.y = 0; q.t = 12; if (q.g) q.g.position.set(1e7, 0, 1e7); },
          };
        }
      }
    }

    if (typeof gulls !== 'undefined') {
      for (const g of gulls) {
        if (!g || !g.visible) continue;
        const bx = g.position.x, by = g.position.y, bz = g.position.z;
        const rx = bx - o.x, ry = by - o.y, rz = bz - o.z;
        const proj = rx * d.x + ry * d.y + rz * d.z;
        if (proj < 0.5 || proj >= bestT) continue;
        const rad = 1.05 + pad;
        const dx = o.x + d.x * proj - bx, dy = o.y + d.y * proj - by, dz = o.z + d.z * proj - bz;
        if (dx * dx + dy * dy + dz * dz <= rad * rad) {
          bestT = proj;
          best = {
            x: bx, y: by, z: bz, kind: 'gull', scale: 1.55,
            hide: () => {
              g.visible = false;
              setTimeout(() => { g.visible = true; }, 14000);
            },
          };
        }
      }
    }
    return best;
  }

  /* Hook bullet() so every shot checks birds15 & sky gulls */
  const _bulletBH = bullet;
  bullet = (o, d, range, dmg, from, visualFrom) => {
    const h = _bulletBH(o, d, range, dmg, from, visualFrom);
    if (from === 'me') {
      const hitB = rayHitBird(o, d, Math.min(range, h ? h.t + 0.5 : range));
      if (hitB) {
        killBird(hitB.x, hitB.y, hitB.z, hitB.kind, hitB.scale, d, hitB.hide);
      }
    }
    return h;
  };

  /* Hook blast() so explosions also scatter nearby birds into feathers & parts */
  const _blastBH = blast;
  blast = (x, y, z, radius, power) => {
    _blastBH(x, y, z, radius, power);
    const rMax = radius * 1.4;
    if (typeof birds15 !== 'undefined') {
      for (const q of birds15) {
        if (!q || q.x > 1e6) continue;
        const d = Math.hypot(q.x - x, (q.y || 0) - y, q.z - z);
        if (d < rMax) {
          const dir = { x: (q.x - x) / (d || 1), y: 0.65, z: (q.z - z) / (d || 1) };
          killBird(q.x, (q.y || 0) + 0.28, q.z, q.kind, 1.0, dir, () => { q.x = 1e7; q.t = 12; });
        }
      }
    }
  };

  const _tickBH = tick;
  tick = dt => {
    _tickBH(dt);
    if (feathers.length || birdParts.length || spirals.length) {
      stepBirdFx(dt);
    }
  };

  window.__birdHunt = () => ({
    kills: birdKills,
    nextAnim: killAnimIdx % 3,
    feathers: feathers.length,
    parts: birdParts.length,
    spirals: spirals.length,
  });
}
