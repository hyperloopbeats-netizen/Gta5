/* =================================================================
   ENGINE 10: your home, the hills, the west side, the long beach
   and waterpark, the Skyline train, flowing traffic, more of everyone
   ================================================================= */
const X1 = XW - 20;                                             /* far edge of the new districts */
const asphalt = roadify(mat(0x343842)), pave = walkify(mat(0x8b909c)), lawnM = cm(0x4f8a4a), deckM = cm(0xb08a5e), white10 = cm(0xeef0f2), dark10 = cm(0x23262e);
const winM = new T.MeshStandardMaterial({ color: 0x86b4d6, metalness: .7, roughness: .1, emissive: 0xffd48a, emissiveIntensity: 0 });
const solid10 = (x0, x1, z0, z1, h) => addCollider(Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1), h);
const block10 = (w, h, d, m, x, y, z, hit) => { const b = box(w, h, d, m, x, y, z, scene); if (hit) solid10(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y + h / 2); return b; };
const roadRects10 = [], crosswalks10 = [];
const onAnyRoad10 = (x, z, pad = 0) => roadRects10.some(r => x > r[0] - pad && x < r[1] + pad && z > r[2] - pad && z < r[3] + pad);
const road10 = (x0, z0, x1, z1) => {
  const rx0 = Math.min(x0, x1), rx1 = Math.max(x0, x1), rz0 = Math.min(z0, z1), rz1 = Math.max(z0, z1);
  roadRects10.push([rx0, rx1, rz0, rz1]);
  const w = rx1 - rx0, d = rz1 - rz0, alongX = w > d;
  flat(w, d, asphalt, (rx0 + rx1) / 2, alongX ? .022 : .026, (rz0 + rz1) / 2);
  /* skip yellow dashes inside intersections where a perpendicular road crosses */
  const skipHit = (px, pz) => roadRects10.some(r => {
    const rw = r[1] - r[0], rd = r[3] - r[2];
    if ((rw > rd) === alongX) return false;
    return px > r[0] - 2 && px < r[1] + 2 && pz > r[2] - 2 && pz < r[3] + 2;
  });
  for (let a = 6; a < (alongX ? w : d) - 4; a += 9) {
    const px = alongX ? rx0 + a : (rx0 + rx1) / 2, pz = alongX ? (rz0 + rz1) / 2 : rz0 + a;
    if (!skipHit(px, pz)) flat(alongX ? 3.4 : .3, alongX ? .3 : 3.4, cm(0xe8c24a), px, .036, pz);
  }
};
const addCrosswalk10 = (x, z, alongX, span = 11) => {
  for (let k = -4; k <= 4; k += 2) {
    flat(alongX ? 2.2 : .85, alongX ? .85 : 2.2, white10, alongX ? x : x + k, .038, alongX ? z + k : z);
  }
};
/* instanced scatter, split into patches so off-screen ones are skipped */
function scatter(geo, material, list, cast) {
  const bins = new Map();
  for (const t of list) { const k = Math.floor(t.x / 160) + ',' + Math.floor(t.z / 160); (bins.get(k) || bins.set(k, []).get(k)).push(t); }
  const o = new T.Object3D();
  for (const items of bins.values()) {
    const im = new T.InstancedMesh(geo, material, items.length); im.castShadow = !!cast;
    items.forEach((t, i) => { o.position.set(t.x, t.y || 0, t.z); o.rotation.set(0, t.r || 0, 0); o.scale.setScalar(t.s || 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (t.c !== undefined) im.setColorAt(i, new T.Color(t.c)); if (t.__ims) t.__ims.push([im, i]); else t.__ims = [[im, i]]; });
    im.computeBoundingSphere(); scene.add(im);
  }
}
const trees10 = [], palms10 = [], benches = [], planters = [], bins10 = [], hydrants = [], flags = [], brollies = [], mailboxes10 = [], houses10 = [];

/* ---------- Calder Hills: detached and semi-detached homes on real streets ---------- */
const STREETS = [-230, -140, -50, 50, 140, 230], EW0 = EDGE + 262;
const CONNECT_E = [-256, -56, 32, 252], CONNECT_W = [-256, -104, 0, 104, 264];
for (const x of [EW0 - 6, X1 - 40, EW0 + 86]) road10(x, x === EW0 + 86 ? -56 : -262, x + 12, x === EW0 + 86 ? 56 : 262);
for (const z of STREETS) {
  road10(EW0, z - 6, X1 - 28, z + 6);
  flat(X1 - 28 - EW0, 3, pave, (EW0 + X1 - 28) / 2, .045, z - 7.5);
  flat(X1 - 28 - EW0, 3, pave, (EW0 + X1 - 28) / 2, .045, z + 7.5);
}
const gable = (x, y, z, w, d, m) => { const r = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), m); r.scale.set(w + .8, 1.9, d / 1.7); r.position.set(x, y + .95, z); r.castShadow = true; scene.add(r); };
const HOUSE_C = [0xe8dcc4, 0xc9d8e4, 0xe49f88, 0xb8d4b4, 0xf2e4c4, 0xd8a888, 0x9fb8d4, 0xd8b4c8, 0xc6e2dc, 0xe6c86e, 0xbc8874, 0xeef0e8, 0xb4c69e, 0xd69a94], ROOF_C = [0x6b2a26, 0x33424f, 0x4a3a2c, 0x2f4a3a, 0x7c4129, 0x283848];
function house(x, z, face, n) {                                  /* face: which way the front door looks, ±1 on z */
  const two = n % 3 !== 0, semi = n % 5 === 2, w = semi ? 17 : 11 + n % 3, d = 10, h = two ? 6.4 : 3.6, wf = [stuccoW, brickW, stoneW][n % 3], wall = wf(HOUSE_C[n % HOUSE_C.length]), roof = cm(ROOF_C[n % ROOF_C.length]), f = z + face * d / 2;
  block10(w, h, d, wall, x, h / 2, z, true); gable(x, h, z, w, d, roof); block10(1, 2, 1, cm(0x8a5a48), x - w / 3, h + 1.6, z);
  for (const dx of semi ? [-2.2, 2.2] : [0]) { block10(1.3, 2.3, .16, cm(ROOF_C[(n + 1) % 4]), x + dx, 1.15, f + face * .02); block10(2, .14, 1.2, white10, x + dx, 2.6, f + face * .6); flat(1.4, 6, pave, x + dx, .05, f + face * 3); }
  for (const dx of [-w / 2 + 2, w / 2 - 2]) for (const y of two ? [1.7, 4.6] : [1.9]) { block10(2.3, 1.5, .1, white10, x + dx, y, f + face * .02); block10(2, 1.25, .14, winM, x + dx, y, f + face * .04); }
  BLD.push([x, z, w, d, face, semi ? x - 2.2 : x]);
  flat(w + 8, 7, lawnM, x, .03, f + face * 3.6);
  for (const e of [-1, 1]) block10(3.2, .7, .5, cm(0x3f8a42), x + e * (w / 2 - .6), .35, f + face * 6.6);
  const mbx = x + 3.2, mbz = f + face * 7.2;
  const mbg = new T.Group(); mbg.position.set(mbx, 0, mbz);
  const mbPost = new T.Mesh(new T.BoxGeometry(.18, .9, .18), dark10); mbPost.position.y = .45; mbPost.castShadow = true; mbg.add(mbPost);
  const mbBox = new T.Mesh(new T.BoxGeometry(.48, .32, .68), cm(0xc22a2a)); mbBox.position.y = 1.02; mbBox.castShadow = true; mbg.add(mbBox);
  const mbFlag = new T.Mesh(new T.BoxGeometry(.05, .22, .12), cm(0xffd166)); mbFlag.position.set(.26, 1.06, .1); mbg.add(mbFlag);
  scene.add(mbg);
  mailboxes10.push({ g: mbg, x: mbx, z: mbz, face, hit: false });
  houses10.push({ x, z, w, d, face, f, semi, n });
  if (n % 2) trees10.push({ x: x + w / 2 + 2.4, z: f + face * 3, s: .8 + (n % 4) * .1 });
}
/* instanced fenced backyards filling all empty space between and behind Calder Hills homes */
const byGrass10 = [], byFence10 = [], byPool10 = [], byDeck10 = [], byWood10 = [], byShed10 = [], byRoof10 = [], byRed10 = [], byTeal10 = [], byWhite10 = [], byDark10 = [], byHedge10 = [], byFlower10 = [];
function buildBackyard10(x, hz, side, n) {
  const lotW = 26.8;
  let lx0 = x - lotW / 2, lx1 = x + lotW / 2;
  const bz0 = hz + side * 5, depth = Math.abs(hz) === 28 ? 22.8 : Math.abs(hz) === 252 ? 17.5 : 17.8;
  const bz1 = bz0 + side * depth;
  let zMin = Math.min(bz0, bz1), zMax = Math.max(bz0, bz1);
  /* clamp cleanly around outer roads and your own lot so no backyard or fence is left unfinished */
  const roadL = EW0 + 6.4, roadR = X1 - 40.4;
  if (lx0 < roadL) lx0 = roadL;
  if (lx1 > roadR) lx1 = roadR;
  if (zMax > -44 && zMin < 44 && lx1 > EW0 - 1 && lx0 < EW0 + 99) {
    if (lx0 < EW0 + 99 && lx1 > EW0 + 99) lx0 = EW0 + 99;
    else if (hz < 0 && zMin < -44) zMax = -44;
    else if (hz > 0 && zMax > 44) zMin = 44;
    else return;
  }
  const effW = lx1 - lx0, effLen = zMax - zMin;
  if (effW < 6 || effLen < 5) return;
  const midX = (lx0 + lx1) / 2, zMid = (zMin + zMax) / 2;
  const backZ = side > 0 ? zMax - .12 : zMin + .12;
  byGrass10.push({ x: midX, y: .02, z: zMid, sx: effW, sy: .04, sz: effLen, c: n % 2 ? 0x4b8744 : 0x528f48 });
  /* destructible privacy fences split into smashable panels along back and both sides */
  const fh = 1.6, panelSpan = 6.7;
  const backN = Math.max(2, Math.round(effW / panelSpan));
  for (let i = 0; i < backN; i++) {
    const px = lx0 + (i + .5) * (effW / backN), pw = effW / backN - .12;
    solid10(px - pw / 2, px + pw / 2, backZ - .12, backZ + .12, fh);
    byFence10.push({ x: px, y: fh / 2, z: backZ, sx: pw, sy: fh, sz: .16, col: colliders[colliders.length - 1] });
  }
  const sideN = Math.max(2, Math.round(effLen / panelSpan));
  for (const sx of [lx0 + .12, lx1 - .12]) {
    for (let i = 0; i < sideN; i++) {
      const pz = zMin + (i + .5) * (effLen / sideN), pd = effLen / sideN - .12;
      solid10(sx - .12, sx + .12, pz - pd / 2, pz + pd / 2, fh);
      byFence10.push({ x: sx, y: fh / 2, z: pz, sx: .16, sy: fh, sz: pd, col: colliders[colliders.length - 1] });
    }
  }
  /* sturdy corner posts and intermediate rail caps so every panel meets cleanly */
  for (const px of [lx0 + .12, lx1 - .12]) for (const pz of [zMin + .12, zMax - .12]) byWood10.push({ x: px, y: fh / 2 + .06, z: pz, sx: .24, sy: fh + .16, sz: .24 });
  /* side yard strips beside each house (flush ground height!) */
  for (const e of [-1, 1]) {
    const sx = x + e * 10.6;
    if (sx - 2.8 >= roadL && sx + 2.8 <= roadR) byGrass10.push({ x: sx, y: .02, z: hz, sx: 5.6, sy: .04, sz: 10, c: 0x4a8243 });
  }
  if (effW < 20 || effLen < 12) return;
  /* stepping stones leading from the house into the backyard */
  for (let s = 0; s < 3; s++) byWhite10.push({ x, y: .046, z: bz0 + side * (1.1 + s * 1.15), sx: 1.1, sy: .03, sz: .55 });
  /* varied deterministic backyard themes */
  const style = (n * 7 + Math.abs(Math.round(hz))) % 5;
  const innerZ = bz0 + side * 4.2, farZ = bz0 + side * (depth - 4.4);
  if (style === 0) {
    /* swimming pool with wood deck and umbrella loungers */
    byDeck10.push({ x, y: .08, z: innerZ + side * 2.4, sx: 11.5, sy: .12, sz: 8.6 });
    byWhite10.push({ x, y: .15, z: farZ - side * .5, sx: 9.2, sy: .14, sz: 5.6 });
    byPool10.push({ x, y: .22, z: farZ - side * .5, sx: 8.2, sy: .04, sz: 4.6 });
    byWhite10.push({ x: x - 3.6, y: .42, z: innerZ, sx: .9, sy: .22, sz: 2.1 });
    byWhite10.push({ x: x - 2.1, y: .42, z: innerZ, sx: .9, sy: .22, sz: 2.1 });
    byDark10.push({ x: x + 2.8, y: 1.3, z: innerZ, sx: .12, sy: 2.6, sz: .12 });
    byTeal10.push({ x: x + 2.8, y: 2.55, z: innerZ, sx: 3.1, sy: .35, sz: 3.1 });
    byHedge10.push({ x: x - 9.2, y: .55, z: farZ, sx: 4.2, sy: 1.1, sz: 1.1 });
    byHedge10.push({ x: x + 9.2, y: .55, z: farZ, sx: 4.2, sy: 1.1, sz: 1.1 });
  } else if (style === 1) {
    /* patio, picnic table, BBQ grill and garden shed */
    byDeck10.push({ x: x - 2.2, y: .08, z: innerZ, sx: 9.2, sy: .12, sz: 6.2 });
    byWood10.push({ x: x - 2.2, y: .82, z: innerZ, sx: 2.6, sy: .12, sz: 1.2 });
    byWood10.push({ x: x - 2.2, y: .48, z: innerZ + .95, sx: 2.6, sy: .1, sz: .38 });
    byWood10.push({ x: x - 2.2, y: .48, z: innerZ - .95, sx: 2.6, sy: .1, sz: .38 });
    byDark10.push({ x: x + 1.1, y: .75, z: innerZ, sx: 1.2, sy: 1.1, sz: .75 });
    byShed10.push({ x: x + 7.6, y: 1.2, z: farZ, sx: 3.8, sy: 2.4, sz: 3.2 });
    byRoof10.push({ x: x + 7.6, y: 2.65, z: farZ, sx: 4.3, sy: .5, sz: 3.7 });
    trees10.push({ x: x - 7.4, z: farZ, s: .95 });
    byFlower10.push({ x: x - 8.2, y: .22, z: innerZ, sx: 1.6, sy: .38, sz: 4.8, c: 0xe85d75 });
  } else if (style === 2) {
    /* family yard: trampoline, swing frame, flower beds */
    byDark10.push({ x: x - 4.4, y: .68, z: farZ, sx: 4.2, sy: .18, sz: 4.2 });
    byTeal10.push({ x: x - 4.4, y: .78, z: farZ, sx: 3.4, sy: .06, sz: 3.4 });
    byWood10.push({ x: x + 5.2, y: 1.35, z: farZ, sx: 3.8, sy: .16, sz: .18 });
    byWood10.push({ x: x + 3.4, y: .9, z: farZ, sx: .16, sy: 1.8, sz: .16 });
    byWood10.push({ x: x + 7.0, y: .9, z: farZ, sx: .16, sy: 1.8, sz: .16 });
    byRed10.push({ x: x + 4.4, y: .5, z: farZ, sx: .6, sy: .08, sz: .45 });
    byRed10.push({ x: x + 6.0, y: .5, z: farZ, sx: .6, sy: .08, sz: .45 });
    byDeck10.push({ x, y: .08, z: bz0 + side * 2.4, sx: 7.4, sy: .1, sz: 4.2 });
    byFlower10.push({ x: x - 8.8, y: .24, z: innerZ, sx: 1.4, sy: .4, sz: 6, c: 0xf2b134 });
    byFlower10.push({ x: x + 8.8, y: .24, z: innerZ, sx: 1.4, sy: .4, sz: 6, c: 0x9b6bd1 });
  } else if (style === 3) {
    /* vegetable garden beds, shed and shade tree */
    for (let b = -1; b <= 1; b++) {
      byWood10.push({ x: x + b * 4.2, y: .22, z: innerZ + side * 1.4, sx: 2.8, sy: .38, sz: 4.8 });
      byHedge10.push({ x: x + b * 4.2, y: .52, z: innerZ + side * 1.4, sx: 2.2, sy: .38, sz: 4.1 });
    }
    byShed10.push({ x: x - 7.8, y: 1.25, z: farZ, sx: 3.6, sy: 2.5, sz: 3.2 });
    byRoof10.push({ x: x - 7.8, y: 2.75, z: farZ, sx: 4.1, sy: .5, sz: 3.7 });
    trees10.push({ x: x + 7.2, z: farZ, s: 1.05 });
    byWood10.push({ x: x + 2.4, y: .45, z: farZ, sx: 2.1, sy: .55, sz: .65 });
  } else {
    /* lush lawn with deck, red umbrella, hedges and twin trees */
    byDeck10.push({ x: x + 2.8, y: .08, z: innerZ, sx: 8.6, sy: .12, sz: 5.6 });
    byDark10.push({ x: x + 2.8, y: 1.3, z: innerZ, sx: .12, sy: 2.6, sz: .12 });
    byRed10.push({ x: x + 2.8, y: 2.55, z: innerZ, sx: 3.3, sy: .36, sz: 3.3 });
    byHedge10.push({ x: x - 6.8, y: .6, z: bz0 + side * 2.2, sx: 6.2, sy: 1.2, sz: 1.2 });
    byFlower10.push({ x, y: .22, z: farZ, sx: 8.4, sy: .36, sz: 1.6, c: 0xff7f50 });
    trees10.push({ x: x - 7.6, z: farZ, s: .9 }, { x: x + 8.2, z: farZ, s: .85 });
  }
}
{ let n = 0; for (const z of STREETS) for (const side of [-1, 1]) for (let x = EW0 + 24; x < X1 - 56; x += 27) {
  const hz = z + side * 22; if (hz > -40 && hz < 40 && x < EW0 + 110) continue;       /* your own lot */
  if (Math.abs(hz) > EDGE - 26) continue;
  house(x, hz, -side, n);
  buildBackyard10(x, hz, side, n);
  n++;
  if (n % 3 === 0) bins10.push({ x: x + 6, z: z + side * 9.8 }); if (n % 7 === 0) hydrants.push({ x: x - 8, z: z + side * 9.6 });
  if (!onAnyRoad10(x + 13, z + side * 9.5, 1.5)) trees10.push({ x: x + 13, z: z + side * 9.5, s: .85 });
} }
const boxScatter10 = (list, m, cast = false) => {
  if (!list.length) return;
  const g = new T.BoxGeometry(1, 1, 1), o = new T.Object3D(), bins = new Map();
  for (const t of list) { const k = Math.floor(t.x / 180) + ',' + Math.floor(t.z / 180); (bins.get(k) || bins.set(k, []).get(k)).push(t); }
  for (const items of bins.values()) {
    const im = new T.InstancedMesh(g, m, items.length); im.castShadow = cast; im.receiveShadow = true;
    items.forEach((t, i) => { o.position.set(t.x, t.y || 0, t.z); o.rotation.set(0, t.r || 0, 0); o.scale.set(t.sx || 1, t.sy || 1, t.sz || 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (t.c !== undefined) im.setColorAt(i, new T.Color(t.c)); t.__im = im; t.__i = i; });
    im.computeBoundingSphere(); scene.add(im);
  }
};
boxScatter10(byGrass10, mat(0xffffff, { roughness: .92 }), false);
boxScatter10(byFence10, cm(0x8e6b4a), true);
boxScatter10(byDeck10, deckM, false);
boxScatter10(byPool10, mat(0x28b6dc, { roughness: .06, metalness: .45 }), false);
boxScatter10(byWood10, cm(0x9b6e42), true);
boxScatter10(byShed10, cm(0xc8c0b0), true);
boxScatter10(byRoof10, cm(0x4a3a2e), true);
boxScatter10(byRed10, cm(0xd4464e), true);
boxScatter10(byTeal10, cm(0x2fa8b8), true);
boxScatter10(byWhite10, white10, false);
boxScatter10(byDark10, dark10, true);
boxScatter10(byHedge10, cm(0x3a7a3e), true);
boxScatter10(byFlower10, mat(0xffffff, { roughness: .8 }), false);
for (const sh of byShed10) { solid10(sh.x - sh.sx / 2, sh.x + sh.sx / 2, sh.z - sh.sz / 2, sh.z + sh.sz / 2, sh.y + sh.sy / 2); sh.col = colliders[colliders.length - 1]; }
/* finished Calder Hills perimeter promenade, seawall curb & double-rail guardrail fence (east, north & south) */
{
  const pCurb = [], pRail = [], pPost = [], pCap = [];
  const ex = X1 - 24.5;
  flat(9.5, 536, pave, X1 - 23.2, .042, 0);
  const addFenceSeg = (ax, az, bx, bz) => {
    const len = Math.hypot(bx - ax, bz - az);
    const alongX = Math.abs(bx - ax) >= Math.abs(bz - az);
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    pCurb.push({ x: mx, y: .22, z: mz, sx: alongX ? len : .46, sy: .44, sz: alongX ? .46 : len });
    for (const ry of [.92, 1.48]) {
      pRail.push({ x: mx, y: ry, z: mz, sx: alongX ? len : .1, sy: .1, sz: alongX ? .1 : len });
    }
    solid10(Math.min(ax, bx) - .24, Math.max(ax, bx) + .24, Math.min(az, bz) - .24, Math.max(az, bz) + .24, 1.6);
    const step = 6;
    const count = Math.max(1, Math.round(len / step));
    for (let i = 0; i <= count; i++) {
      const t = i / count, px = lerp(ax, bx, t), pz = lerp(az, bz, t);
      pPost.push({ x: px, y: .98, z: pz, sx: .2, sy: 1.56, sz: .2 });
      if (i % 4 === 0) pCap.push({ x: px, y: 1.82, z: pz, sx: .24, sy: .12, sz: .24 });
    }
  };
  /* east edge along the SkyTrain corridor (with clean entrance opening for Hills Park station) */
  addFenceSeg(ex, -263, ex, -20);
  addFenceSeg(ex, 20, ex, 263);
  /* north and south return guardrails wrapping cleanly behind the outer rows of Calder Hills */
  addFenceSeg(EW0 - 6, -263, ex, -263);
  addFenceSeg(EW0 - 6, 263, ex, 263);
  /* finished low curb & fence along the outer east/west street edges beside the player house road block */
  addFenceSeg(EW0 + 6.4, -56, EW0 + 6.4, -29.5);
  addFenceSeg(EW0 + 6.4, -16.5, EW0 + 6.4, 56);
  addFenceSeg(EW0 + 86 - .4, -56, EW0 + 86 - .4, -29.5);
  addFenceSeg(EW0 + 86 - .4, -16.5, EW0 + 86 - .4, -17.4);
  boxScatter10(pCurb, cm(0xc8cbd2), false);
  boxScatter10(pRail, dark10, true);
  boxScatter10(pPost, dark10, true);
  boxScatter10(pCap, lit(0xffd27a), false);
}
window.__houses10 = houses10;
window.__destructData = { trees10, byFence10, mailboxes10,
  /* backyard furniture, for modules/yard-breakables.js */
  yard: { wood: byWood10, white: byWhite10, dark: byDark10, red: byRed10, teal: byTeal10, shed: byShed10, roof: byRoof10, hedge: byHedge10, flower: byFlower10 } };

/* ---------- your house: a square modern home, black stucco, timber, glass and gold ---------- */
const HM = { cx: EW0 + 44, cz: 6, w: 18, d: 18, H1: 4, H2: 8 };
HM.x0 = HM.cx - HM.w / 2; HM.x1 = HM.cx + HM.w / 2; HM.z0 = HM.cz - HM.d / 2; HM.z1 = HM.cz + HM.d / 2; HM.g1 = HM.x1 + 12;
HM.lot = { x0: HM.x0 - 15, x1: HM.g1 + 16, z0: -17.4, z1: 41 };
road10(EW0, -28, EW0 + 98, -18);
const stucco = worldShader(mat(0x1a1a1e, { roughness: .95 }), 'stucco', `{ vec2 u = vec2(vSW.x + vSW.z, vSW.y); diffuseColor.rgb *= .7 + .6 * sn_(u * 23.) + .25 * sn_(u * 4.); }`);
const timber = worldShader(mat(0x9a6434, { roughness: .45 }), 'timber', `{ vec2 u = vec2(vSW.x + vSW.z, vSW.y); float k = floor(u.x * 4.2), f = fract(u.x * 4.2); diffuseColor.rgb *= (.72 + .5 * sh_(vec2(k, 3.))) * (.85 + .3 * sn_(vec2(u.x * 46., u.y * 2.3))) * smoothstep(.0, .09, f); }`);
const gold = mat(0xd9b25a, { metalness: 1, roughness: .24 });
const homeGlass = paneM.clone(); homeGlass.opacity = .2; homeGlass.color.setHex(0x9fd6ee); homeGlass.depthWrite = false;
const homeTop = new T.Group(), upper = new T.Group(); scene.add(homeTop, upper);
const hbox = (x0, x1, z0, z1, y0, y1, m = stucco, parent = scene) => box(x1 - x0, y1 - y0, z1 - z0, m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, parent);
const hsolid = (x0, x1, z0, z1, y1 = 8, m = stucco) => { hbox(x0, x1, z0, z1, 0, y1, m); solid10(x0, x1, z0, z1, y1); };
/* a full-height window wall with slim gold frames; along x when flatZ, else along z */
function glassWall(a, b, at, flatZ, y1 = 8) {
  const piece = (u0, u1, y0, yy, m, t) => flatZ ? hbox(u0, u1, at - t, at + t, y0, yy, m) : hbox(at - t, at + t, u0, u1, y0, yy, m);
  const g = piece(a, b, .12, y1 - .12, homeGlass, .03); g.castShadow = false;
  const n = Math.max(1, Math.round((b - a) / 2.2));
  for (let i = 0; i <= n; i++) { const u = lerp(a, b, i / n); piece(u - .05, u + .05, 0, y1, gold, .09); }
  for (const y of [0, 3.86, y1 - .14]) piece(a, b, y, y + .14, gold, .11);
  if (flatZ) solid10(a, b, at - .15, at + .15, y1); else solid10(at - .15, at + .15, a, b, y1);
}
const wz = (x0, x1, z, m, y1 = 8) => hsolid(x0, x1, z - .15, z + .15, y1, m), wx = (x, z0, z1, m, y1 = 8) => hsolid(x - .15, x + .15, z0, z1, y1, m);
/* front */
wz(HM.x0, HM.x0 + 2.2, HM.z0, stucco); glassWall(HM.x0 + 2.2, HM.cx - 2.8, HM.z0, true); wz(HM.cx - 2.8, HM.cx - 1.4, HM.z0, timber);
wz(HM.cx + 1.4, HM.cx + 2.8, HM.z0, timber); glassWall(HM.cx + 2.8, HM.x1 - 2.2, HM.z0, true); wz(HM.x1 - 2.2, HM.x1, HM.z0, stucco);
hbox(HM.cx - 1.4, HM.cx + 1.4, HM.z0 - .15, HM.z0 + .15, 3, HM.H2, timber);
/* back, left and the wall shared with the garage */
wz(HM.x0, HM.x0 + 2, HM.z1, stucco); glassWall(HM.x0 + 2, HM.x1 - 2, HM.z1, true); wz(HM.x1 - 2, HM.x1, HM.z1, stucco);
wx(HM.x0, HM.z0, HM.z0 + 4, stucco); glassWall(HM.z0 + 4, HM.z1 - 4, HM.x0, false); wx(HM.x0, HM.z1 - 4, HM.z1, timber);
wx(HM.x1, HM.z0, HM.z1, stucco);
for (const e of [-1.52, 1.52]) hbox(HM.cx + e - .07, HM.cx + e + .07, HM.z0 - .24, HM.z0 + .24, 0, 3.1, gold);
hbox(HM.cx - 3, HM.cx + 3, HM.z0 - 2.2, HM.z0, 3.1, 3.34, stucco); hbox(HM.cx - 3, HM.cx + 3, HM.z0 - 2.26, HM.z0 - 2.2, 3.1, 3.34, gold);
for (const e of [-2.9, 2.9]) hbox(HM.cx + e - .06, HM.cx + e + .06, HM.z0 - 2.14, HM.z0 - 2.02, 0, 3.1, gold);
/* stairs along the left wall, with a rail wall that works on both floors */
const SX0 = HM.x0 + .2, SX1 = HM.x0 + 2.7, SZ0 = HM.cz - 4, SZ1 = HM.cz + 3.6;
for (let k = 0; k < 16; k++) hbox(SX0, SX1, SZ0 + k * (SZ1 - SZ0) / 16, SZ0 + (k + 1) * (SZ1 - SZ0) / 16, k * .25, (k + 1) * .25, timber);
solid10(SX1, SX1 + .1, SZ0, SZ1, 8); for (let k = 0; k <= 8; k++) { const z = SZ0 + k * (SZ1 - SZ0) / 8, y = k * .5; hbox(SX1 - .04, SX1 + .04, z - .04, z + .04, y, y + 1, gold); }
const landing = { x0: SX0, x1: SX1, z0: SZ0 - .1, z1: SZ0, h: 8 }; solid10(landing.x0, landing.x1, landing.z0, landing.z1, 8);
const landBlock = colliders[colliders.length - 1];
const floorM = mat(0xd8c3a0, { roughness: .3 });
hbox(SX1, HM.x1, HM.z0, HM.z1, 3.82, 4, floorM, upper); hbox(HM.x0, SX1, HM.z0, SZ0, 3.82, 4, floorM, upper); hbox(HM.x0, SX1, SZ1, HM.z1, 3.82, 4, floorM, upper);
/* flat roof with a gold edge */
const roofSlab = (x0, x1, z0, z1, y) => { hbox(x0, x1, z0, z1, y, y + .34, stucco, homeTop); for (const [a, b, c, d] of [[x0 - .06, x1 + .06, z0 - .06, z0], [x0 - .06, x1 + .06, z1, z1 + .06], [x0 - .06, x0, z0, z1], [x1, x1 + .06, z0, z1]]) hbox(a, b, c, d, y + .12, y + .24, gold, homeTop); };
roofSlab(HM.x0 - .7, HM.x1 + .3, HM.z0 - .7, HM.z1 + .7, HM.H2); roofSlab(HM.x1 + .3, HM.g1 + .5, HM.z0 - .5, HM.z1 + .5, 4.2);
const homeLights = [2.6, 6.6].map(y => { const l = new T.PointLight(0xffdcab, 0, 26, 1.2); l.position.set(HM.cx, y, HM.cz); scene.add(l); return l; });
/* garage with a door that lifts for you */
wx(HM.g1, HM.z0, HM.z1, stucco, 4.2); wz(HM.x1, HM.g1, HM.z1, stucco, 4.2); wz(HM.x1, HM.x1 + 1.4, HM.z0, timber, 4.2); wz(HM.g1 - 1.4, HM.g1, HM.z0, timber, 4.2);
hbox(HM.x1, HM.g1, HM.z0 - .2, HM.z0 + .2, 3.3, 4.2, stucco); hbox(HM.x1 + 1.3, HM.g1 - 1.3, HM.z0 - .24, HM.z0 - .2, 3.28, 3.36, gold);
const gdoor = dyn(box(9.2, 3.2, .16, timber, HM.x1 + 6, 1.65, HM.z0, scene));
for (let k = 0; k < 4; k++) { const sl = dyn(box(.97, .02, .25, gold, 0, -.33 + k * .22, -.55, gdoor)); sl.castShadow = false; }
sign('THE RESIDENCE', '#d9b25a', HM.cx, 3.75, HM.z0 - 2.3, Math.PI, 4);

/* furniture: bought once, placed wherever you like */
const FB = (g, w, h, d, c, x = 0, y = 0, z = 0) => box(w, h, d, typeof c === 'number' ? cm(c) : c, x, y + h / 2, z, g);
const FURN = {
  sofa: ['Sofa', 320, g => { FB(g, 2.8, .5, 1.1, 0x2f4a6f); FB(g, 2.8, .7, .3, 0x2f4a6f, 0, .5, .4); for (const e of [-1.25, 1.25]) FB(g, .3, .35, 1.1, 0x243a58, e, .5); }],
  bed: ['Double bed', 450, g => { FB(g, 2.2, .45, 2.6, 0x6b4a30); FB(g, 2.1, .25, 2.4, 0xf4f1e8, 0, .45); FB(g, 2.1, .08, 1.6, 0x8a1c3c, 0, .7, -.4); FB(g, 2.3, 1.2, .18, 0x4a2c18, 0, 0, 1.3); for (const e of [-.55, .55]) FB(g, .8, .16, .5, 0xffffff, e, .7, .85); }],
  tv: ['Big screen TV', 600, g => { FB(g, 2.4, .5, .6, 0x23262e); FB(g, 2.6, 1.45, .1, 0x0c0d12, 0, .75); FB(g, 2.4, 1.28, .04, lit(0x3f8fd0), 0, .83, -.07); }],
  table: ['Dining table', 260, g => { FB(g, 2.2, .1, 1.2, 0x8a5f3c, 0, .75); for (const x of [-.95, .95]) for (const z of [-.45, .45]) FB(g, .1, .75, .1, 0x4a2c18, x, 0, z); FB(g, .3, .25, .3, 0xe85d75, 0, .85); }],
  chair: ['Chair', 90, g => { FB(g, .6, .08, .6, 0xc2622a, 0, .5); FB(g, .6, .7, .08, 0xc2622a, 0, .55, .26); for (const x of [-.25, .25]) for (const z of [-.25, .25]) FB(g, .07, .5, .07, 0x23262e, x, 0, z); }],
  lamp: ['Floor lamp', 120, g => { FB(g, .5, .06, .5, 0x23262e); FB(g, .07, 1.6, .07, 0xd8b25a); FB(g, .55, .4, .55, lit(0xffe2a8), 0, 1.55); }],
  rug: ['Rug', 110, g => { FB(g, 3, .03, 2.2, 0x8a1c3c); FB(g, 2.4, .035, 1.6, 0xd8b25a); FB(g, 1.8, .04, 1.1, 0x14213a); }],
  plant: ['House plant', 60, g => { FB(g, .5, .45, .5, 0xc2622a); FB(g, .9, .7, .9, 0x2f8a3f, 0, .45); FB(g, .5, .5, .5, 0x3fa050, 0, 1.1); }],
  shelf: ['Bookshelf', 180, g => { FB(g, 1.8, 2.2, .4, 0x4a2c18); for (let r = 0; r < 3; r++) for (let k = 0; k < 7; k++) FB(g, .16, .45, .06, [0xd6453d, 0x2e7dd1, 0xf2b134, 0x6bbf59][(r + k) % 4], -.66 + k * .22, .25 + r * .65, -.22); }],
  arcade: ['Arcade cabinet', 750, g => { FB(g, .9, 1.9, .8, 0x2a1a4a); FB(g, .72, .55, .05, lit(0x3fe0ff), 0, 1.15, -.41); FB(g, .7, .2, .05, lit(0xff4f9a), 0, 1.75, -.41); FB(g, .8, .08, .4, 0x17181d, 0, .9, -.5); }],
  aquarium: ['Aquarium', 520, g => { FB(g, 2, .8, .7, 0x23262e); FB(g, 1.9, .8, .6, lit(0x2a9ac0), 0, .82); for (let k = 0; k < 5; k++) FB(g, .18, .1, .04, lit(0xffb347), -.7 + k * .35, 1 + (k % 3) * .2, -.33); }],
  piano: ['Piano', 1400, g => { FB(g, 1.8, 1.2, .7, 0x0c0d12); FB(g, 1.7, .08, .35, 0xf4f1e8, 0, .8, -.48); FB(g, 1.8, .1, .4, 0x0c0d12, 0, .7, -.48); FB(g, .8, .5, .4, 0x23262e, 0, 0, -1.1); }],
  art: ['Framed art', 200, g => { FB(g, .1, 1.4, .1, 0x23262e); FB(g, 1.5, 2, .08, 0xd8b25a, 0, .9); const m = new T.Mesh(posterGeo[5], posterM); m.position.set(0, 1.9, -.06); m.rotation.y = Math.PI; m.scale.set(1.35, 1.85, 1); g.add(m); }],
  desk: ['Work desk', 240, g => { FB(g, 1.7, .08, .8, 0xf4f1e8, 0, .75); for (const x of [-.75, .75]) FB(g, .1, .75, .7, 0x23262e, x); FB(g, .8, .5, .06, 0x0c0d12, 0, .95, .2); FB(g, .7, .4, .02, lit(0x8fe0c0), 0, 1, .16); }],
  gym: ['Treadmill', 380, g => { FB(g, .9, .25, 2, 0x23262e); FB(g, .08, 1.1, .08, 0x9aa3b2, -.4, .2, .85); FB(g, .08, 1.1, .08, 0x9aa3b2, .4, .2, .85); FB(g, .9, .3, .12, 0x17181d, 0, 1.25, .85); }],
  designer: ['Designer display', 0, g => { FB(g, .8, .9, .8, 0xe9e4da); FB(g, .55, .4, .28, 0xc2622a, 0, .9); FB(g, .35, .18, .06, 0xd8b25a, 0, 1.3); FB(g, .5, .1, .5, lit(0xfff1d8), 0, .02, .02); }],
};
if (!save.home) save.home = {};
save.home.inv ||= {}; save.home.placed ||= [];
const placedG = [];
function spawnPiece(p) { const def = FURN[p.id]; if (!def) return; const g = new T.Group(); def[2](g); g.position.set(p.x, p.y, p.z); g.rotation.y = p.r; scene.add(g); placedG.push({ p, g }); }
save.home.placed.forEach(spawnPiece);
const inHouse = () => P.x > HM.x0 && P.x < HM.x1 && P.z > HM.z0 && P.z < HM.z1;
const inGarage = o => o.x > HM.x1 && o.x < HM.g1 && o.z > HM.z0 && o.z < HM.z1;
let floorNo = 0;
const hp9 = document.createElement('div'); hp9.id = 'home'; hp9.hidden = true;
hp9.innerHTML = '<div class="box"><h2>Your home</h2><p>Buy furniture, then stand where you want it and place it. It goes just in front of you.</p><div class="foot"><button id="hturn">Turn nearest</button><button id="hpick">Pick up nearest</button><button id="hclose">Done</button></div><div id="hrows"></div></div>';
document.body.appendChild(hp9);
const decoBtn = document.createElement('button'); decoBtn.id = 'deco'; decoBtn.textContent = 'Decorate'; decoBtn.hidden = true; document.body.appendChild(decoBtn);
function nearestPiece() { let best = null, bd = 3.6; for (const q of placedG) { const d = Math.hypot(q.p.x - P.x, q.p.z - P.z); if (d < bd && Math.abs(q.p.y - floorNo * 4) < 1) { bd = d; best = q; } } return best; }
function drawHome() {
  const rows = $('hrows'); rows.textContent = '';
  const ids = Object.keys(FURN).sort((a, b) => (save.home.inv[b] || 0) - (save.home.inv[a] || 0));
  for (const id of ids) {
    const [name, price] = FURN[id], have = save.home.inv[id] || 0; if (!have && !price) continue;
    const r = document.createElement('div'); r.className = 'r' + (have ? ' on' : ''); const s = document.createElement('span'); s.innerHTML = '<b></b><small></small>'; s.firstChild.textContent = name; s.lastChild.textContent = have ? `You have ${have}` : `$${price}`; r.appendChild(s);
    if (have) { const b = document.createElement('button'); b.textContent = 'Place'; b.onclick = () => placePiece(id); r.appendChild(b); }
    if (price) { const b = document.createElement('button'); b.textContent = 'Buy $' + price; b.disabled = save.money < price; b.onclick = () => { if (save.money < price) return; cash(-price); save.home.inv[id] = have + 1; persist(); drawHome(); }; r.appendChild(b); }
    rows.appendChild(r);
  }
}
function openHome() { if (state !== 'play') return; state = 'phone'; firing = false; hp9.hidden = false; drawHome(); }
function closeHome() { hp9.hidden = true; state = 'play'; }
function placePiece(id) {
  if (!inHouse()) return banner('', 'Stand inside your house to place things', '#ffb347', 2);
  if (!(save.home.inv[id] > 0)) return;
  const half = Math.round(P.yaw / (Math.PI / 2)) * (Math.PI / 2), x = clamp(P.x + Math.sin(P.yaw) * 2, HM.x0 + .65, HM.x1 - .65), z = clamp(P.z + Math.cos(P.yaw) * 2, HM.z0 + .65, HM.z1 - .65);
  const p = { id, x: Math.round(x * 2) / 2, z: Math.round(z * 2) / 2, y: floorNo * 4, r: half }; save.home.inv[id]--; save.home.placed.push(p); spawnPiece(p); persist(); closeHome(); banner(FURN[id][0], 'Placed', '#3fe0c5', 1.2);
}
decoBtn.onclick = openHome; $('hclose').onclick = closeHome;
$('hturn').onclick = () => { const q = nearestPiece(); if (!q) return banner('', 'Stand next to the item first', '#ffb347', 1.4); q.p.r += Math.PI / 2; q.g.rotation.y = q.p.r; persist(); closeHome(); };
$('hpick').onclick = () => { const q = nearestPiece(); if (!q) return banner('', 'Stand next to the item first', '#ffb347', 1.4); scene.remove(q.g); placedG.splice(placedG.indexOf(q), 1); save.home.placed.splice(save.home.placed.indexOf(q.p), 1); save.home.inv[q.p.id] = (save.home.inv[q.p.id] || 0) + 1; persist(); drawHome(); };
if (save.home.car && TYPES[save.home.car.type]) { const c = makeCar(save.home.car.type, HM.x1 + 6, HM.cz + 1, 0, save.home.car.color); c.keep = true; c.driver = null; c.homeCar = true; }
let keepT = 0, fitsSeen = save.fits || 0;
function updateHome(dt) {
  const near = Math.hypot(P.x - HM.cx, P.z - HM.cz) < 70;
  const who = P.car || P, atDoor = Math.abs(who.x - (HM.x1 + 6)) < 7 && who.z > HM.z0 - 12 && who.z < HM.z0 + 5;
  gdoor.position.y = lerp(gdoor.position.y, atDoor ? 5.2 : 1.65, Math.min(1, dt * 4)); gdoor.visible = gdoor.position.y < 4.3;
  const inside = !P.car && (inHouse() || inGarage(P));
  homeTop.visible = !inside; upper.visible = !inside || floorNo > .6 || camera.position.y < 3.6;
  for (const q of placedG) q.g.visible = near && (q.p.y < 1 || upper.visible);
  homeLights.forEach((l, i) => l.intensity = near && (inside || darkness() > .4) ? (i ? 14 : 18) : 0);
  decoBtn.hidden = !(inside && state === 'play');
  if ((keepT -= dt) <= 0) {
    keepT = 1;
    const c = cars.find(o => o !== P.car && !o.dead && inGarage(o)), now = c ? { type: c.type, color: c.body?.color.getHex() } : null;
    if (c) c.keep = true;
    if (near && JSON.stringify(now) !== JSON.stringify(save.home.car || null)) { save.home.car = now; persist(); if (now) banner('Parked', 'Your car will be here next time', '#3fe0c5', 2); }
  }
  if ((save.fits || 0) > fitsSeen) { fitsSeen = save.fits; save.home.inv.designer = (save.home.inv.designer || 0) + 1; persist(); }
}
const [hux, hf] = [HM.cx, HM.z0];
units.push({ kind: 'home', name: 'Your home', cx: hux, f: hf, s: 1, W: HM.w, D: HM.d, col: '#3fe0c5', x: hux, z: HM.cz, lid: new T.Group(), stock: new T.Group() });
activity(HM.cx + 5, HM.cz - 2, 'Rest at home until morning', 0, () => { clock = 8 * 60; P.hp = MAX_HP; P.armor = 100; setWanted(0); clearCops(); persist(); fade(); banner('Home', 'Rested and saved', '#3fe0c5', 2.5); }, 1.8);
activity(HM.cx - 3, HM.cz + 4.5, 'Order furniture', 0, openHome, 1.8);

/* ---------- West Side: a very large hospital and a forest of towers ---------- */
const WX = -(EDGE + 420);
{ for (const z of [-236, -88, 88, 236]) road10(-X1, z - 7, -(EDGE + 246), z + 7);
  for (const x of [-X1 + 4, WX - 118, WX + 118, -(EDGE + 253)]) road10(x - 7, -243, x + 7, 243);
  road10(-(EDGE + 260), -262, -(EDGE + 246), -243); road10(-(EDGE + 260), 243, -(EDGE + 246), 270);
  for (const z of CONNECT_E) { road10(HALF + 8, z - 5.5, EW0 - 6, z + 5.5); for (const e of [-7, 7]) flat(EW0 - HALF - 14, 2.4, pave, (HALF + 8 + EW0 - 6) / 2, .046, z + e); }
  for (const z of CONNECT_W) { road10(-(EDGE + 246), z - 5.5, -HALF - 8, z + 5.5); for (const e of [-7, 7]) flat(EDGE + 246 - HALF - 8, 2.4, pave, -(EDGE + 246 + HALF + 8) / 2, .046, z + e); }
  /* crisp crosswalks at major Calder Hills & West Side junctions */
  for (const z of STREETS) { addCrosswalk10(EW0 + 10, z, false); addCrosswalk10(X1 - 44, z, false); }
  for (const z of [-236, -88, 88, 236]) { addCrosswalk10(WX - 118, z, false); addCrosswalk10(WX + 118, z, false); }
  /* rain-puddle aprons under the East mall, hospital & West Side skyscraper district */
  flat(190, 128, pave, EDGE + 121, .018, -130);
  flat(190, 96, asphalt, EDGE + 121, .016, -24);
  flat(X1 - (EDGE + 250), 500, pave, -(EDGE + 250 + X1) / 2, .014, 0);
  const u = hall({ name: 'Calder General Medical Centre', kind: 'hospital', cx: WX, f: -52, s: 1, W: 112, D: 92, H: 10, door: 18, tower: 46, style: 1, col: '#ff5a5a', wall: 0xeef2f5, floor: 0xdfe8ee, carpet: 0x2f6f9a, trim: chromeM }), B = u.B;
  for (const e of [-1, 1]) {
    block10(26, 30, 70, white10, WX + e * 76, 15, -4, true); for (let y = 4; y < 29; y += 4) block10(26.3, 1.7, 70.3, winM, WX + e * 76, y, -4); block10(27, .8, 71, cm(0x2f6f9a), WX + e * 76, 30.2, -4);
    block10(2, 9, .4, lit(0xff3030), WX + e * 76, 23, -39.4); block10(7, 2.4, .4, lit(0xff3030), WX + e * 76, 23, -39.45);
  }
  const pad = new T.Mesh(new T.CylinderGeometry(9, 9, .3, 24), dark10); pad.position.set(WX + 76, 30.75, -4); scene.add(pad); for (const [w, d, x] of [[1.2, 8, -2.6], [1.2, 8, 2.6], [5, 1.2, 0]]) block10(w, .05, d, white10, WX + 76 + x, 30.95, -4);
  for (let x = -48; x <= 48; x += 12) for (const v of [30, 46, 62]) { if (Math.abs(x) < 8) continue; B(x, v, 2.4, 4.4, .7, 0xc4ccd4, 0, true); B(x, v, 2.2, 4, .25, 0xf4f8fa, .7); B(x, v + 1.6, 1.8, .8, .2, 0x8fd0e0, .95); B(x + 2, v, .2, .2, 2.2, 0x9aa3b2); B(x + 2, v, .7, .4, .5, lit(0x6fffd0), 1.7); B(x - 3.4, v, .15, 4.6, 2.4, 0x8fbfd0); }
  B(0, 20, 16, 2, 1.2, 0x2f6f9a, 0, true); B(0, 20, 16.4, 2.4, .12, white10, 1.2); for (const x of [-30, -22, 22, 30]) for (const v of [10, 16]) B(x, v, 4, 1.2, .55, 0x2f6f9a, 0, true);
  B(0, u.D - .6, 20, .2, 6, white10, 1); B(0, u.D - .8, 1.6, .1, 5, lit(0xff3030), 1.5); B(0, u.D - .8, 5, .1, 1.6, lit(0xff3030), 3.2);
  staffHall(u, [['reception', -4, 22], ['reception', 4, 22], ['clerk', -36, 30], ['clerk', 36, 46], ['clerk', -24, 62], ['clerk', 24, 30], ['doorman', 12, -1.6], ['waiter', 6, 48]], 14);
  const [tx, tz] = u.at(0, 17); activity(tx, tz, 'Full treatment and a fresh vest', 120, () => { P.hp = MAX_HP; P.armor = 100; banner('Calder General', 'Good as new', '#8ff0a4', 2.5); }, 2.6);
  for (const x of [-30, -20, 20, 30]) { const a = makeCar('ambulance', WX + x, -68, Math.PI, 0xf4f6f8); a.keep = true; a.driver = null; }
  for (const [ax, az, ay] of [[-56, -68, Math.PI], [-46, -68, Math.PI], [46, -68, Math.PI], [56, -68, Math.PI], [-66, -68, Math.PI], [66, -68, Math.PI]]) {
    const t = pick(['sedan', 'hatch', 'van', 'muscle']);
    const v = makeCar(t, WX + ax, az, ay, pick([0xd6453d, 0x2e7dd1, 0xf4f6f8, 0x3fa06a, 0x17181d, 0xc4ccd4, 0x8e5bd0]));
    if (v) { v.keep = true; v.driver = null; }
  }
  sign('EMERGENCY', '#ff5a5a', WX - 36, 6, -52.6, Math.PI, 16);
  /* hospital parking lots: south main visitor lot, west outpatient lot, east staff/ER lot */
  {
    const hAsph = roadify(mat(0x323640, { roughness: .92 })), hLine = new T.MeshBasicMaterial({ color: 0xf4f4ec, polygonOffset: true, polygonOffsetFactor: -1 }), hYel = new T.MeshBasicMaterial({ color: 0xf6c945, polygonOffset: true, polygonOffsetFactor: -1 }), hBlue = new T.MeshBasicMaterial({ color: 0x3b82f6, polygonOffset: true, polygonOffsetFactor: -1 });
    const hColors = [0xd6453d, 0x2e7dd1, 0xf2c14e, 0xf4f6f8, 0x17181d, 0x3fa06a, 0x8e5bd0, 0xc4ccd4, 0xc2622a];
    const hTypes = ['sedan', 'hatch', 'van', 'muscle', 'truck', 'taxi'];
    const addHospLot = (x0, z0, x1, z1, alongX, fillP, handi) => {
      const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      flat(w, d, hAsph, cx, .034, cz);
      const sw = 3.2, sd = 5.6, yL = .05;
      if (alongX) {
        const rows = d >= 20 ? 2 : 1;
        for (let r = 0; r < rows; r++) {
          const rz = rows === 2 ? (r === 0 ? z0 + sd / 2 + 1 : z1 - sd / 2 - 1) : cz;
          const n = Math.floor((w - 4) / sw), sx0 = cx - n * sw / 2;
          for (let i = 0; i <= n; i++) flat(.14, sd, hLine, sx0 + i * sw, yL, rz);
          flat(n * sw + .14, .14, hLine, cx, yL, rz + (r === 0 ? -sd / 2 : sd / 2));
          for (let i = 0; i < n; i++) {
            const sx = sx0 + i * sw + sw / 2;
            if (handi && r === 0 && i >= Math.floor(n / 2) - 2 && i <= Math.floor(n / 2) + 1) flat(sw - .35, sd - .35, hBlue, sx, .042, rz);
            if (Math.random() < fillP) {
              const vc = makeCar(pick(hTypes), sx, rz, r === 0 ? 0 : Math.PI, pick(hColors));
              if (vc) { vc.keep = true; vc.driver = null; }
            }
          }
        }
        if (rows === 2) flat(w - 4, .18, hYel, cx, yL, cz);
      } else {
        const n = Math.floor((d - 4) / sw), sz0 = cz - n * sw / 2;
        for (let i = 0; i <= n; i++) flat(sd, .14, hLine, cx, yL, sz0 + i * sw);
        flat(.14, n * sw + .14, hLine, cx + (cx < WX ? -sd / 2 : sd / 2), yL, cz);
        for (let i = 0; i < n; i++) {
          const sz = sz0 + i * sw + sw / 2;
          if (Math.random() < fillP) {
            const vc = makeCar(pick(hTypes), cx, sz, cx < WX ? Math.PI / 2 : -Math.PI / 2, pick(hColors));
            if (vc) { vc.keep = true; vc.driver = null; }
          }
        }
      }
      for (const [bx, bz] of [[x0 + .6, z0 + .6], [x1 - .6, z0 + .6], [x0 + .6, z1 - .6], [x1 - .6, z1 - .6]]) block10(.24, .9, .24, hYel, bx, .45, bz);
    };
    addHospLot(WX - 80, 47, WX + 80, 76, true, .52, true);
    addHospLot(WX - 107, -34, WX - 92, 34, false, .48, false);
    addHospLot(WX + 92, -34, WX + 107, 34, false, .42, false);
    block10(.18, 3.4, .18, chromeM, WX - 72, 1.7, 47.4); sign('P  HOSPITAL PARKING', '#3fa7d6', WX - 72, 3.6, 47.6, 0, 5.8);
    block10(.18, 3.4, .18, chromeM, WX + 72, 1.7, -56); sign('P  VISITOR & ER', '#3fa7d6', WX + 72, 3.6, -56.2, Math.PI, 5.4);
  }
}
function sky(x, z, w, h, style) {
  const s = curtain[style % curtain.length];
  const tier = (tw, th, y) => { const g = new T.BoxGeometry(tw, th, tw), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(tw / 20)), uv.getY(i) * th / 26); const m = new T.Mesh(g, [s, s, roofMat, roofMat, s, s]); m.position.set(x, y + th / 2, z); m.castShadow = true; scene.add(m); };
  block10(w + 2, 5, w + 2, stoneW(0x8a8478), x, 2.5, z, true); BLD.push([x, z, w + 2, w + 2]); block10(w + 2.4, 2.4, w + 2.4, winM, x, 2, z);
  tier(w, h * .66, 5); tier(w * .74, h * .24, 5 + h * .66); tier(w * .46, h * .1, 5 + h * .9);
  block10(w * .76, .5, w * .76, gold9, x, 5 + h * .9, z); block10(.5, h * .12, .5, chromeM, x, 5 + h * 1.06, z); block10(.9, .9, .9, lit(0xff3030), x, 5 + h * 1.12, z);
}
{ let n = 0;
  for (const x of [-X1 + 34, -X1 + 82, WX - 82, WX + 82 + 56, -(EDGE + 282)]) for (const z of [-196, -130, -40, 40, 130, 196]) {
    if (Math.abs(x - WX) < 100 && Math.abs(z) < 90) continue;
    sky(x, z, 20 + n % 3 * 4, 44 + (n * 37 % 96), n++);
    for (const e of [-1, 1]) { trees10.push({ x: x + e * 18, z: z + 16 }); benches.push({ x: x + e * 8, z: z + 17 }); }
  }
  for (const x of [WX - 44, WX, WX + 44]) for (const z of [-170, 170]) sky(x, z, 24, 70 + (n * 53 % 110), n++);
  /* more height on the Hills side of the tracks */
  for (const z of [-196, -112, 112, 196]) sky(EDGE + 238, z, 20, 60 + (n * 29 % 90), n++);
}

/* ---------- the long beach: boardwalk, shops and a waterpark ---------- */
var WP = { x0: EDGE + 150, x1: EDGE + 330, z0: EDGE + 34, z1: EDGE + 126, pools: [[EDGE + 168, EDGE + 232, EDGE + 66, EDGE + 110], [EDGE + 250, EDGE + 312, EDGE + 62, EDGE + 104]] };
flat(X1 * 2, 8, deckM, 0, .05, EDGE + 8);
for (const [x0, x1, z0, z1] of [[WP.x0, WP.x1, WP.z0, EDGE + 62], [WP.x0, WP.x1, EDGE + 110, WP.z1], [WP.x0, EDGE + 168, EDGE + 62, EDGE + 110], [EDGE + 232, EDGE + 250, EDGE + 62, EDGE + 110], [EDGE + 312, WP.x1, EDGE + 62, EDGE + 110], [EDGE + 250, EDGE + 312, EDGE + 104, EDGE + 110]]) box(x1 - x0, 3.6, z1 - z0, cm(0xa9c2cf), (x0 + x1) / 2, -1.75, (z0 + z1) / 2, scene);
for (const [x0, x1, z0, z1] of WP.pools) { for (const [a, b, c, d] of [[x0, x1, z0, z0 + .6], [x0, x1, z1 - .6, z1], [x0, x0 + .6, z0, z1], [x1 - .6, x1, z0, z1]]) box(b - a, .12, d - c, cm(0x2ab0d0), (a + b) / 2, .1, (c + d) / 2, scene); }
const STALLS = [['Sunny Scoops', 'Ice cream', 8], ['Wave Rider', 'Board wax', 20], ['Coco Cove', 'Fresh coconut', 10], ['Flip Flop Co', 'Sandals', 25], ['Taco Tide', 'Tacos', 14], ['Shell and Such', 'Souvenir', 18], ['Blue Fin', 'Fish and chips', 16], ['Shade Shack', 'Sunglasses', 45],
  ['Smoothie Bar', 'Smoothie', 9], ['Kite Loft', 'Kite', 30], ['Splash Swim', 'Swimwear', 55], ['Salt Air Coffee', 'Iced coffee', 7], ['Dune Books', 'Beach read', 15], ['Pearl Lane', 'Shell necklace', 70], ['Hot Dog Hut', 'Hot dog', 8], ['Sun Safe', 'Sunscreen', 12]];
const shopX = [];
for (let x = -X1 + 24, n = 0; x < X1 - 20; x += 24) {
  if (Math.abs(x) < 20 || (x > WP.x0 - 10 && x < WP.x0 + 20) || Math.abs(x - 0) < 1) continue;
  const [name, item, price] = STALLS[n % STALLS.length], c = [0xe8556a, 0x2fa3c0, 0xf2a134, 0x52a866, 0x8e5bd0][n % 5];
  const zz = EDGE - 1;
  block10(11, 3.4, .3, cm(c), x, 1.7, zz - 2.2, true); for (const e of [-1, 1]) block10(.3, 3.4, 4, cm(c), x + e * 5.4, 1.7, zz - .3, true);
  block10(9, 1.05, .8, white10, x, .52, zz + 1.2, true); block10(9.2, .1, 1, deckM, x, 1.1, zz + 1.2);
  for (let k = 0; k < 8; k++) { const a = block10(1.4, .14, 3, k % 2 ? white10 : cm(c), x - 4.9 + k * 1.4, 3.55, zz + 1); a.rotation.x = .22; }
  for (let k = 0; k < 6; k++) block10(.8, .5, .4, cm([0xf4f1e8, 0xffd23f, 0x3fe0c5, 0xff7f50][k % 4]), x - 3.4 + k * 1.3, 1.9, zz - 1.8);
  if (n < 24) sign(name.toUpperCase(), '#ffd86b', x, 4.4, zz + 1.6, 0, 8); else sign(item.toUpperCase(), '#3fe0c5', x, 4.4, zz + 1.6, 0, 6);
  activity(x, zz + 2.8, `${item} at ${name}`, price, () => { P.hp = Math.min(MAX_HP, P.hp + 48); banner(name, 'Enjoy', '#ffd86b', 1.6); }, 1.8);
  shopX.push(x); planters.push({ x: x + 12, z: EDGE + 6 }); flags.push({ x: x + 12, z: EDGE + 11, c }); if (n % 2) benches.push({ x: x + 9, z: EDGE + 10 }); else bins10.push({ x: x - 9, z: EDGE + 10 });
  n++;
}
for (let x = -X1 + 10; x < X1 - 10; x += 11) {
  const inPark = x > WP.x0 - 6 && x < WP.x1 + 6;
  palms10.push({ x: x + rand(-3, 3), z: inPark ? EDGE + 14 : EDGE + rand(14, 17), s: rand(.8, 1.3) });
  if (!inPark) for (const z of [EDGE + 22, EDGE + 31]) if (Math.random() < .72) { const bx = x + rand(-4, 4), bz = z + rand(-2, 2), c = pick([0xe8556a, 0x2fa3c0, 0xf2a134, 0x52a866, 0xf4f1e8, 0x8e5bd0]); brollies.push({ x: bx, z: bz, c }); block10(1.1, .08, 2.2, cm(pick([0xff7f50, 0x3fa7d6, 0xffd23f])), bx + 1.4, .12, bz); }
}
for (const x of [-700, -430, -180, 200, 700]) { block10(3, .3, 3, white10, x, 4.2, EDGE + 36); for (const e of [-1.3, 1.3]) for (const f of [-1.3, 1.3]) block10(.25, 4.2, .25, white10, x + e, 2.1, EDGE + 36 + f); block10(3.6, .2, 3.6, cm(0xc22a2a), x, 6.4, EDGE + 36); for (const e of [-1.3, 1.3]) block10(.15, 2.2, .15, white10, x + e, 5.3, EDGE + 37); }
/* slides */
const slides = [];
function slide(tx, tz, path, color) {
  for (const e of [-1.6, 1.6]) for (const f of [-1.6, 1.6]) block10(.4, 11, .4, white10, tx + e, 5.5, tz + f, true);
  block10(4.4, .3, 4.4, cm(color), tx, 11, tz); block10(5, .25, 5, cm(color), tx, 14.4, tz); for (const e of [-2, 2]) block10(.15, 3.4, .15, white10, tx + e, 12.7, tz - 2);
  for (let k = 0; k < 14; k++) block10(1.4, .16, .55, white10, tx, .4 + k * .76, tz - 6.4 + k * .3);
  const curve = new T.CatmullRomCurve3([new T.Vector3(tx, 11.4, tz), ...path.map(p => new T.Vector3(...p))]);
  const tube = new T.Mesh(new T.TubeGeometry(curve, 90, 1.15, 10), new T.MeshStandardMaterial({ color, roughness: .1, metalness: .3, side: T.DoubleSide, transparent: true, opacity: .82 })); tube.castShadow = true; scene.add(tube);
  for (let k = 1; k < 8; k++) { const q = curve.getPoint(k / 9); if (q.y > 2) block10(.3, q.y, .3, white10, q.x + 1.4, q.y / 2 - .6, q.z); }
  slides.push(curve);
  activity(tx, tz - 8, 'Ride the water slide', 15, () => { P.slide = { curve, t: 0 }; banner('Waterpark', 'Hold on', '#3fe0ff', 1.5); }, 2.4);
}
slide(EDGE + 190, EDGE + 46, [[EDGE + 204, 9.6, EDGE + 52], [EDGE + 210, 8, EDGE + 66], [EDGE + 194, 6, EDGE + 72], [EDGE + 182, 4.6, EDGE + 62], [EDGE + 192, 3, EDGE + 56], [EDGE + 208, 1.6, EDGE + 70], [EDGE + 204, .2, EDGE + 82]], 0xff5d8f);
slide(EDGE + 292, EDGE + 46, [[EDGE + 278, 9.4, EDGE + 50], [EDGE + 270, 7.6, EDGE + 62], [EDGE + 290, 5.6, EDGE + 70], [EDGE + 300, 3.8, EDGE + 62], [EDGE + 288, 2.4, EDGE + 72], [EDGE + 276, .2, EDGE + 84]], 0x3fd0e0);
slide(EDGE + 241, EDGE + 116, [[EDGE + 236, 8, EDGE + 110], [EDGE + 224, 4, EDGE + 102], [EDGE + 214, .2, EDGE + 92]], 0xffd23f);
sign('SPLASH BAY WATERPARK', '#3fe0ff', (WP.x0 + WP.x1) / 2, 7.5, EDGE + 37, Math.PI, 30); for (const e of [-1, 1]) block10(.6, 7.5, .6, cm(0xff5d8f), (WP.x0 + WP.x1) / 2 + e * 15.4, 3.75, EDGE + 37, true);
for (let k = 0; k < 40; k++) brollies.push({ x: rand(WP.x0 + 6, WP.x1 - 6), z: k % 2 ? rand(EDGE + 114, EDGE + 122) : rand(EDGE + 36, EDGE + 42), c: pick([0xff5d8f, 0x3fd0e0, 0xffd23f]) });
units.push({ kind: 'park', name: 'Splash Bay Waterpark', cx: (WP.x0 + WP.x1) / 2, f: EDGE + 38, s: 1, W: 40, D: 20, col: '#3fe0ff', x: (WP.x0 + WP.x1) / 2, z: EDGE + 50, lid: new T.Group(), stock: new T.Group() });

/* ---------- the Skyline: an elevated train around the whole city ---------- */
const TX = X1 - 8, TZ = EDGE - 6, RAD = 34, RY = 10.6;
const legs = [], line_ = (x0, z0, x1, z1) => legs.push({ len: Math.hypot(x1 - x0, z1 - z0), at: t => ({ x: lerp(x0, x1, t), z: lerp(z0, z1, t), yaw: Math.atan2(x1 - x0, z1 - z0) }) });
const arc_ = (cx, cz, a0) => legs.push({ len: RAD * Math.PI / 2, at: t => { const a = a0 + t * Math.PI / 2; return { x: cx + Math.cos(a) * RAD, z: cz + Math.sin(a) * RAD, yaw: Math.atan2(-Math.sin(a), Math.cos(a)) }; } });
line_(-TX + RAD, -TZ, TX - RAD, -TZ); arc_(TX - RAD, -TZ + RAD, -Math.PI / 2); line_(TX, -TZ + RAD, TX, TZ - RAD); arc_(TX - RAD, TZ - RAD, 0);
line_(TX - RAD, TZ, -TX + RAD, TZ); arc_(-TX + RAD, TZ - RAD, Math.PI / 2); line_(-TX, TZ - RAD, -TX, -TZ + RAD); arc_(-TX + RAD, -TZ + RAD, Math.PI);
const LOOP = legs.reduce((a, l) => a + l.len, 0);
const trackAt = s => { s = ((s % LOOP) + LOOP) % LOOP; for (const l of legs) { if (s <= l.len) return l.at(s / l.len); s -= l.len; } return legs[0].at(0); };
const nearRoad = (x, z) => (Math.abs(x) <= EDGE && Math.abs(((x + HALF) % CELL + CELL) % CELL) < 11) || (Math.abs(x) <= EDGE && Math.abs(((x + HALF) % CELL + CELL) % CELL) > CELL - 11) || (Math.abs(x) > X1 - 20 && [-236, -230, -140, -88, -50, 50, 88, 140, 230, 236].some(r => Math.abs(z - r) < 10));
for (let s = 0; s < LOOP; s += 9) {
  const q = trackAt(s + 4.5), m = block10(3.4, .5, 9.3, white10, q.x, RY - .6, q.z); m.rotation.y = q.yaw;
  const g = block10(.3, .12, 9.3, lit(0x3fe0ff), q.x, RY - .9, q.z); g.rotation.y = q.yaw;
}
for (let s = 0; s < LOOP; s += 30) { const q = trackAt(s); if (!nearRoad(q.x, q.z)) block10(1.1, RY - .8, 1.1, cm(0xc4ccd4), q.x, (RY - .8) / 2, q.z, true); }
const STOPS = [['Harbour Central', -36, -TZ], ['Hills Park', TX, 0], ['Splash Bay', WP.x0 - 16, TZ], ['Boardwalk', 36, TZ], ['West Medical', -TX, 0], ['Saltline Stadium', -(EDGE + 100), -TZ]];
const stations = STOPS.map(([name, x, z]) => {
  let best = 0, bd = 1e9; for (let s = 0; s < LOOP; s += 2) { const q = trackAt(s), d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; best = s; } }
  const q = trackAt(best), inX = Math.abs(z) > 1 ? 0 : -Math.sign(x), inZ = Math.abs(z) > 1 ? -Math.sign(z) : 0, ax = inX === 0 ? 1 : 0, az = 1 - ax;
  const px = q.x + inX * 4.4, pz = q.z + inZ * 4.4, gx = q.x + inX * 8.5, gz = q.z + inZ * 8.5;
  block10(ax ? 28 : 4.6, .4, az ? 28 : 4.6, pave, px, RY - .1, pz); block10(ax ? 28 : 5.4, .25, az ? 28 : 5.4, cm(0x2a4a5a), px, RY + 4.2, pz);
  for (const e of [-12, 0, 12]) block10(.25, 4.2, .25, chromeM, px + ax * e + inX * 1.9, RY + 2.1, pz + az * e + inZ * 1.9);
  block10(2.6, RY + 3, 2.6, paneM, px + ax * 15.4, (RY + 3) / 2, pz + az * 15.4, true); block10(2.9, .3, 2.9, lit(0x3fe0ff), px + ax * 15.4, RY + 3.1, pz + az * 15.4);
  sign(name.toUpperCase(), '#3fe0ff', px + inX * 1.6, RY + 3, pz + inZ * 1.6, Math.atan2(inX, inZ), 10);
  const st = { name, s: best, gx, gz, px, pz, ax, az, inX, inZ, wait: [] };
  flat(5, 5, lit(0x1f7a8a), gx, .08, gz);
  activity(gx, gz, `Board the Skyline at ${name}`, 0, () => { const t = trains.find(t => t.stop === st); if (t) board(t); else { P.waiting = st; banner(name, 'Train in about ' + etaTo(st) + ' seconds. Stay on the blue square.', '#3fe0ff', 3.5); } }, 3);
  units.push({ kind: 'station', name: name + ' station', cx: gx, f: gz, s: 1, W: 1, D: 1, col: '#3fe0ff', x: gx, z: gz, lid: new T.Group(), stock: new T.Group() });
  return st;
});
const SPEED = 30, glassT = new T.MeshStandardMaterial({ color: 0x9fe4ff, transparent: true, opacity: .26, roughness: .03, metalness: .7, depthWrite: false }), coachM = mat(0xe9eef5, { roughness: .2, metalness: .75 });
function coach(nose) {
  const g = new T.Group(), add = (m) => (g.add(m), m);
  FB(g, 2.9, .5, 9.4, coachM, 0, -.3); FB(g, 2.9, .3, 9.4, coachM, 0, 2.7); const roof = add(new T.Mesh(new T.CylinderGeometry(1.45, 1.45, 9.4, 14, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), coachM)); roof.position.y = 2.9; roof.scale.y = .42;
  for (const e of [-1, 1]) { FB(g, .08, .9, 9.4, coachM, e * 1.44, .15); const w = FB(g, .04, 1.7, 9.2, glassT, e * 1.44, 1.02); w.renderOrder = 2; FB(g, .1, .1, 9.4, lit(0x3fe0ff), e * 1.47, .95); for (let k = -4.6; k <= 4.6; k += 2.3) FB(g, .12, 1.75, .14, coachM, e * 1.43, 1, k); FB(g, .5, .4, 8, 0x2a4a6a, e * 1.05, .2); }
  if (nose) { const n = add(new T.Mesh(new T.SphereGeometry(1.45, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2 * nose), coachM)); n.scale.set(1, 1.05, 2.1); n.position.set(0, .9, nose * 4.7); const l = FB(g, 1.4, .18, .1, lit(nose > 0 ? 0xfff6d0 : 0xff3040), 0, .7, nose * 7.55); l.renderOrder = 1; }
  scene.add(g); return g;
}
const pax = [new T.BoxGeometry(.6, .7, .34), new T.BoxGeometry(.4, .4, .4)].map(g => { const im = new T.InstancedMesh(g, mat(0xffffff, { roughness: .8 }), 260); im.frustumCulled = false; for (let i = 0; i < 260; i++) im.setColorAt(i, new T.Color(0xffffff)); scene.add(im); return im; });
const rider = () => ({ shirt: new T.Color(pick([0xe85d75, 0x3fa7d6, 0xf2b134, 0x6bbf59, 0xf4f1e8, 0x9b6bd1, 0x2d3142, 0xff7f50])), skin: new T.Color(pick(skinTones)), along: rand(-3.8, 3.8), side: pick([-.75, .75]), stand: Math.random() < .35 });
const trains = Array.from({ length: 5 }, (_, i) => ({ s: i * LOOP / 5, cars: [coach(-1), coach(0), coach(0), coach(1)], dwell: 0, stop: null, last: null, pax: Array.from({ length: 4 }, () => Array.from({ length: 6 }, rider)) }));
for (const st of stations) st.wait = Array.from({ length: 6 }, (_, k) => Object.assign(rider(), { along: -10 + k * 4 + rand(-1, 1), here: true }));
const etaTo = st => Math.round(Math.min(...trains.map(t => (((st.s - t.s) % LOOP) + LOOP) % LOOP / SPEED + (t.stop ? t.dwell : 0))));
const rideBtn = document.createElement('button'); rideBtn.id = 'getoff'; rideBtn.hidden = true; document.body.appendChild(rideBtn);
const askOff = () => { if (!P.ride) return; if (P.ride.stop) alight(P.ride); else { P.ride.off = true; banner('', 'Getting off at the next stop', '#3fe0ff', 1.8); } };
rideBtn.onclick = askOff;
function board(t) { P.ride = t; t.off = false; P.waiting = null; P.vy = 0; lookIdle = 0; banner('Skyline', `On board at ${t.stop.name}`, '#3fe0ff', 2); }
function alight(t) { const st = t.stop; P.ride = null; t.off = false; P.x = st.gx; P.z = st.gz; P.y = 0; P.mesh.position.set(P.x, 0, P.z); scrollMap(); banner(st.name, 'Thanks for riding', '#3fe0ff', 2); }
const pO = new T.Object3D();
function updateTrains(dt) {
  let n = 0;
  const put = (q, x, y, z, yaw) => { if (n >= 260) return; pO.rotation.set(0, yaw, 0); pO.position.set(x, y, z); pO.updateMatrix(); pax[0].setMatrixAt(n, pO.matrix); pax[0].setColorAt(n, q.shirt); pO.position.y = y + .56; pO.updateMatrix(); pax[1].setMatrixAt(n, pO.matrix); pax[1].setColorAt(n, q.skin); n++; };
  for (const t of trains) {
    if (t.stop) {
      if ((t.dwell -= dt) <= 0) { t.last = t.stop; t.stop = null; }
    } else {
      let move = SPEED * dt;
      for (const st of stations) { if (st === t.last) continue; const gap = (((st.s - t.s) % LOOP) + LOOP) % LOOP; if (gap < 60) move = Math.min(move, Math.max(5, gap * .8) * dt); if (gap <= move + .3) { move = gap; t.stop = st; t.dwell = 7; break; } }
      t.s = (t.s + move) % LOOP;
      if (t.stop) { /* doors open: a few get off, the platform boards */
        for (const c of t.pax) { if (c.length > 3 && Math.random() < .7) c.shift(); if (c.length < 8) c.push(rider()); } for (const w of t.stop.wait) w.here = false;
        const st = t.stop; setTimeout(() => st.wait.forEach(w => w.here = Math.random() < .85), 11000);
        if (P.waiting === st && Math.hypot(P.x - st.gx, P.z - st.gz) < 6 && !P.car) board(t); else if (P.ride === t) { if (t.off) alight(t); else banner(st.name, 'Tap Get off to leave here', '#3fe0ff', 2); }
      }
    }
    const lead = trackAt(t.s), near = P.ride === t || Math.hypot(lead.x - P.x, lead.z - P.z) < VIEW_TIER.farR;
    t.cars.forEach((g, i) => {
      const q = trackAt(t.s + (1.5 - i) * -9.9 * -1); g.visible = near; g.position.set(q.x, RY, q.z); g.rotation.y = q.yaw;
      if (!near) return;
      const fx = Math.sin(q.yaw), fz = Math.cos(q.yaw);
      for (const p of t.pax[i]) put(p, q.x + fx * p.along + fz * p.side, RY + (p.stand ? .95 : .7), q.z + fz * p.along - fx * p.side, q.yaw + (p.stand ? 0 : -Math.sign(p.side) * Math.PI / 2));
    });
  }
  for (const st of stations) if (Math.hypot(st.px - P.x, st.pz - P.z) < VIEW_TIER.midR) for (const w of st.wait) if (w.here) put(w, st.px + st.ax * w.along + st.inX * w.side, RY + .95, st.pz + st.az * w.along + st.inZ * w.side, Math.atan2(-st.inX, -st.inZ));
  for (const im of pax) { im.count = n; im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
  if (P.waiting && Math.hypot(P.x - P.waiting.gx, P.z - P.waiting.gz) > 9) P.waiting = null;
  rideBtn.hidden = !(P.ride && state === 'play'); if (P.ride) rideBtn.textContent = P.ride.off ? 'Stopping next' : 'Get off';
}

/* ---------- three times the traffic: light cars that become real ones when you get close ---------- */
const BIG = { citybus: 1, coach: 1, shuttle: 1, boxtruck: 2, tanker: 2, tipper: 2 };
const lanes = [];
const lane_ = (axis, fixed, dir, a, b, city, lights) => lanes.push({ axis, fixed, dir, a, b, city, lights, list: [] });
for (let i = 0; i <= N; i++) { const r = roadAt(i); lane_('z', r - 4, 1, -HALF, HALF, true, true); lane_('z', r + 4, -1, -HALF, HALF, true, true); lane_('x', r + 4, 1, -HALF, HALF, true, true); lane_('x', r - 4, -1, -HALF, HALF, true, true); }
for (const z of STREETS) { lane_('x', z + 2.8, 1, EW0, X1 - 34); lane_('x', z - 2.8, -1, EW0, X1 - 34); }
lane_('x', -20.5, 1, EW0, EW0 + 92); lane_('x', -25.5, -1, EW0, EW0 + 92);
lane_('z', EW0 + 89.2, 1, -50, 50); lane_('z', EW0 + 94.8, -1, -50, 50);
for (const z of [-236, -88, 88, 236]) { lane_('x', z + 3, 1, -X1, -(EDGE + 246)); lane_('x', z - 3, -1, -X1, -(EDGE + 246)); }
for (const x of [-X1 + 4, WX - 118, WX + 118, -(EDGE + 253), EW0, X1 - 34]) { lane_('z', x - 3, 1, -256, 256); lane_('z', x + 3, -1, -256, 256); }
for (const z of CONNECT_E) { lane_('x', z + 2.8, 1, HALF + 8, EW0); lane_('x', z - 2.8, -1, HALF + 8, EW0); }
for (const z of CONNECT_W) for (const [a, b] of z === 0 ? [[-(EDGE + 246), -(EDGE + 200)], [-(EDGE + 58), -HALF - 8]] : [[-(EDGE + 246), -HALF - 8]]) { lane_('x', z + 2.8, 1, a, b); lane_('x', z - 2.8, -1, a, b); }
const FLOW = TOUCH ? 161 : 224, flowCars = [];
{ const total = lanes.reduce((a, l) => a + (l.b - l.a), 0);
  for (const l of lanes) { const n = Math.max(1, Math.round(FLOW * (l.b - l.a) / total)); for (let k = 0; k < n; k++) { const q = { lane: l, s: l.a + (k + rand(.1, .7)) * (l.b - l.a) / n, v: 9, max: rand(8, 13), color: pick([0xd6453d, 0x2e7dd1, 0xf2c14e, 0xf4f6f8, 0x17181d, 0x3fa06a, 0x8e5bd0, 0xc4ccd4, 0xc2622a]), type: pick(['sedan', 'sedan', 'hatch', 'sport', 'muscle', 'coupe', 'suv', 'wagon', 'citybus', 'coach', 'shuttle', 'boxtruck', 'tanker', 'tipper']), real: null }; q.kind = BIG[q.type] || 0; l.list.push(q); flowCars.push(q); } } }
const at_ = q => q.lane.axis === 'x' ? { x: q.s, z: q.lane.fixed, yaw: q.lane.dir * Math.PI / 2 } : { x: q.lane.fixed, z: q.s, yaw: q.lane.dir > 0 ? 0 : Math.PI };
const prof = (pts, w, bevel) => { const sh = new T.Shape(); pts.forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); return new T.ExtrudeGeometry(sh, { depth: w - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }).translate(0, 0, -(w - bevel * 2) / 2).rotateY(-Math.PI / 2); };
const mergeG = list => { const pos = [], nor = []; for (const g of list) { const n = g.index ? g.toNonIndexed() : g; pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); } const out = new T.BufferGeometry(); out.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return out; };
const flowGeo = [
  [prof([[-2, .42], [1.85, .42], [2.05, .65], [1.9, .95], [.9, 1.1], [-1.7, 1.12], [-2.05, .9]], 1.9, .14), mat(0xffffff, { roughness: .22, metalness: .55 }), true],
  [prof([[-1.35, 1.08], [.85, 1.06], [.25, 1.62], [-.85, 1.64]], 1.66, .1), mat(0x13202e, { roughness: .05, metalness: .9, transparent: true, opacity: .46, depthWrite: false })],
  [mergeG([[-.93, 1.3], [.93, 1.3], [-.93, -1.3], [.93, -1.3]].map(([x, z]) => new T.CylinderGeometry(.38, .38, .28, 12).rotateZ(Math.PI / 2).translate(x, .4, z)).concat([[.4, 1.34, -.35], [-.4, 1.34, -.35]].map(([x, y, z]) => new T.BoxGeometry(.42, .42, .14).translate(x, y, z)), [new T.TorusGeometry(.17, .028, 5, 12).translate(.4, 1.3, .36), new T.BoxGeometry(1.4, .08, .2).translate(0, 1.16, .5)])), mat(0x111216, { roughness: .9 })],
  [mergeG([-.62, .62].map(x => new T.BoxGeometry(.4, .16, .08).translate(x, .78, 2.17)).concat([-.62, .62].map(x => new T.BoxGeometry(.46, .035, .09).translate(x, .9, 2.17)), [-.99, .99].flatMap(x => [-.35, .55].map(z => new T.BoxGeometry(.04, .05, .24).translate(x, .98, z))))), lit(0xfff1c8)],
  [mergeG([-.66, .66].map(x => new T.BoxGeometry(.4, .14, .08).translate(x, .86, -2.17)).concat([new T.BoxGeometry(1.7, .045, .07).translate(0, .98, -2.16)])), lit(0xff2a30)]];
const flowMesh = flowGeo.map(([g, m, tint]) => { const im = new T.InstancedMesh(g, m, FLOW + 40); im.frustumCulled = false; if (tint) for (let i = 0; i < FLOW + 40; i++) im.setColorAt(i, new T.Color(0xffffff)); scene.add(im); return im; });
let lightT = 0, shown = 0;
function promote(q, p) {
  const c = makeCar(q.type, p.x, p.z, p.yaw, q.color), l = q.lane; q.real = c;
  if (l.city) { const dir = DIRS.findIndex(([dx, dz]) => l.axis === 'x' ? dx === l.dir && !dz : dz === l.dir && !dx), cross = clamp(Math.round((q.s + HALF) / CELL + l.dir * .5), 0, N), road = clamp(Math.round((l.fixed + HALF) / CELL), 0, N); c.driver = 'ai'; c.ai = { i: l.axis === 'x' ? cross : road, j: l.axis === 'x' ? road : cross, dir, stuck: 0 }; const f = Math.min(q.v, 9); c.vx = Math.sin(p.yaw) * f; c.vz = Math.cos(p.yaw) * f; }
  else c.driver = null;
}
function findNextLane10(l, endS) {
  const ex = l.axis === 'x' ? endS : l.fixed, ez = l.axis === 'x' ? l.fixed : endS;
  const opts = [];
  for (const o of lanes) {
    if (o === l) continue;
    const os = o.axis === 'x' ? ex : ez, ofx = o.axis === 'x' ? ez : ex;
    if (Math.abs(o.fixed - ofx) > 12 || os < o.a - 10 || os > o.b + 10) continue;
    if ((o.dir > 0 && os > o.b - 12) || (o.dir < 0 && os < o.a + 12)) continue;
    opts.push({ o, s: clamp(os, o.a + 2, o.b - 2) });
  }
  return opts.length ? opts[(Math.random() * opts.length) | 0] : null;
}
let flowSkipT10 = 0;
function updateFlow(dt) {
  if (VIEW_TIER.air) { flowSkipT10 += dt; if (flowSkipT10 < .12) return; dt = flowSkipT10; flowSkipT10 = 0; }
  else if (VIEW_TIER.fast) { flowSkipT10 += dt; if (flowSkipT10 < .05) return; dt = flowSkipT10; flowSkipT10 = 0; }
  else flowSkipT10 = 0;
  lightT += dt; const greenX = (lightT / 9 | 0) % 2 === 0; let n = 0;
  const who = P.car || P, fr = VIEW_TIER.fleetR;
  for (const l of lanes) {
    const span = l.b - l.a;
    for (let qi = l.list.length - 1; qi >= 0; qi--) {
      const q = l.list[qi];
      if (q.real) { const c = q.real; if (c !== P.car && !c.keep && (Math.hypot(c.x - P.x, c.z - P.z) > Math.min(150, fr + 20) || c.dead) || !cars.includes(c)) { const i = cars.indexOf(c); if (i >= 0) { cars.splice(i, 1); scene.remove(c.mesh); } q.real = null; q.s = l.a + Math.random() * span; } continue; }
      const p = at_(q), near = Math.abs(p.x - P.x) < fr && Math.abs(p.z - P.z) < fr;
      let gap = 1e9;
      if (near && !VIEW_TIER.air) {
        for (const o of l.list) if (o !== q && !o.real) { const d = ((o.s - q.s) * l.dir + span) % span; if (d > 0 && d < gap) gap = d; }
        if (l.lights && ((l.axis === 'x') !== greenX)) { const cross = roadAt(Math.round((q.s + HALF) / CELL + l.dir * .5)), d = (cross - l.dir * 10 - q.s) * l.dir; if (d > -.5 && d < 14) gap = Math.min(gap, d + 6.5); }
        const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), ahead = o => { const f = (o.x - p.x) * fx + (o.z - p.z) * fz; if (f > 0 && f < 14 && Math.abs((o.x - p.x) * fz - (o.z - p.z) * fx) < 2.4) gap = Math.min(gap, f + 1.5); };
        for (const c of cars) ahead(c); if (!P.car) ahead(P); for (const o of roadFolk) ahead(o);
        if (Math.hypot(p.x - who.x, p.z - who.z) < (P.car ? 7 : 5) && !P.ride && P.y < 2) { promote(q, p); continue; }
      }
      const want = clamp((gap - (q.kind ? 10 : 7)) * .9, 0, q.max); q.v += clamp(want - q.v, -22 * dt, 4 * dt); q.s += l.dir * q.v * dt;
      if (q.s > l.b || q.s < l.a) {
        const endS = q.s > l.b ? l.b : l.a, nx = findNextLane10(l, endS);
        if (nx) { l.list.splice(qi, 1); q.lane = nx.o; q.s = nx.s; nx.o.list.push(q); continue; }
        if (q.s > l.b) q.s -= span; else q.s += span;
      }
      if (near) n++;
    }
  }
  bigFlush(); shown = n; for (const im of flowMesh) { im.count = 0; im.instanceMatrix.needsUpdate = true; } flowMesh[0].instanceColor.needsUpdate = true;
}

/* ---------- lighter crowd: 50% fewer walkers for smooth mobile stability ---------- */
for (let i = 0; i < 310; i++) { const path = beats[i % beats.length], k = (Math.random() * 4) | 0, a = path[k], b = path[(k + 1) % 4], t = Math.random(); member({ x: lerp(a[0], b[0], t), z: lerp(a[1], b[1], t), path, leg: (k + 1) % 4 }); }
const walkers = (x0, z0, x1, z1, n, keep = false) => { for (let i = 0; i < n; i++) { const p = loopOf(x0, z0 + rand(-.8, .8), x1, z1); member({ x: rand(x0, x1), z: i % 2 ? z0 : z1, path: p, leg: i % 2 ? 1 : 3, keep14: keep }); } };
for (let x = -X1 + 30; x < X1 - 130; x += 110) { walkers(x, EDGE + 6, x + 105, EDGE + 11, 6); walkers(x, EDGE + 18, x + 105, EDGE + 33, 4); }
walkers(WP.x0 + 6, EDGE + 38, WP.x1 - 6, EDGE + 58, 15); walkers(WP.x0 + 6, EDGE + 113, WP.x1 - 6, EDGE + 123, 11);
for (const z of STREETS) walkers(EW0 + 18, z - 8, X1 - 50, z + 8, 2, true);
for (const z of [-196, -130, -40, 40, 130, 196]) { walkers(-X1 + 20, z + 18, WX - 122, z + 24, 2, true); walkers(WX + 124, z + 18, -(EDGE + 262), z + 24, 2, true); }
/* hospital people: doctors, nurses, patients & visitors around all entrances and parking lots */
walkers(WX - 66, -74, WX + 66, -56, 7, true);
walkers(WX - 72, 43, WX + 72, 50, 6, true);
walkers(WX - 90, -34, WX - 88, 34, 3, true);
walkers(WX + 88, -34, WX + 90, 34, 3, true);
for (let k = 0; k < 5; k++) {
  const nurse = k % 2 === 0;
  member({ x: WX + rand(-48, 48), z: k < 3 ? -56 + rand(-4, 2) : 44 + rand(-2, 4), yaw: k < 3 ? Math.PI : 0, keep14: true, shirt: new T.Color(nurse ? 0x3fc1c9 : 0xf4f6f8), pants: new T.Color(nurse ? 0x227093 : 0x3a4a6a), still: k % 3 === 0 });
}
for (const x of shopX) member({ x, z: EDGE - 1.2, yaw: 0, still: true });

/* ---------- trees, street furniture and better shopfronts ---------- */
for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
  const x = blockC(i), z = blockC(j), key = i + ',' + j; if (PARKS.includes(key)) continue;
  benches.push({ x: x - 12, z: z - 26.2 }); bins10.push({ x: x - 15, z: z - 26.2 }); if ((i + j) % 2) hydrants.push({ x: x + 22, z: z - 27 });
  planters.push({ x: x + 14, z: z - 26.4 }, { x: x - 26.4, z: z + 12, r: Math.PI / 2 });
  trees10.push({ x: x + 26.4, z: z - 13, s: .75 }, { x: x + 26.4, z: z + 13, s: .75 }, { x: x - 6, z: z - 26.6, s: .7 });
  flags.push({ x: x - 26.6, z: z - 8, c: [0xe8556a, 0x2fa3c0, 0xf2a134][(i + j) % 3] });
}
for (let x = EDGE + 30; x < X1; x += 22) for (const z of [-TZ + 14, TZ - 16]) trees10.push({ x, z }, { x: -x, z });
for (let z = -200; z <= 200; z += 18) if (![...CONNECT_E, ...CONNECT_W].some(r => Math.abs(z - r) < 9)) trees10.push({ x: EW0 - 16, z }, { x: -(EDGE + 236), z });
/* keep every tree clear of roads and intersections */
for (let i = trees10.length - 1; i >= 0; i--) {
  const t = trees10[i];
  if (onAnyRoad10(t.x, t.z, 1.8) || (Math.abs(t.x) < HALF && Math.abs(t.z) < HALF && (Math.abs((((t.x + HALF) % CELL) + CELL * 1.5) % CELL - CELL / 2) < 9.5 || Math.abs((((t.z + HALF) % CELL) + CELL * 1.5) % CELL - CELL / 2) < 9.5))) trees10.splice(i, 1);
}
const merged = (...g) => mergeG(g);
scatter(merged(new T.CylinderGeometry(.18, .3, 2.6, 7).translate(0, 1.3, 0)), cm(0x6b4a30), trees10, false);
scatter(merged(new T.IcosahedronGeometry(1.7, 1).translate(0, 3.5, 0), new T.IcosahedronGeometry(1.15, 1).translate(.7, 4.6, .3)), mat(0x3f8a42, { roughness: .9 }), trees10, true);
scatter(merged(new T.CylinderGeometry(.14, .28, 6, 7).translate(0, 3, 0)), cm(0x8a6a48), palms10, false);
scatter(merged(...Array.from({ length: 7 }, (_, k) => new T.ConeGeometry(.5, 3.6, 4).scale(1, 1, .18).rotateZ(-Math.PI / 2 - .35).translate(1.6, 5.8, 0).rotateY(k * .9))), mat(0x2f8a4a, { roughness: .8 }), palms10, true);
scatter(merged(new T.CylinderGeometry(.06, .06, 2.4, 6).translate(0, 1.2, 0)), chromeM, brollies, false);
scatter(merged(new T.ConeGeometry(1.7, .7, 10).translate(0, 2.5, 0)), mat(0xffffff, { roughness: .7 }), brollies, true);
scatter(merged(new T.BoxGeometry(2.4, .12, .6).translate(0, .55, 0), new T.BoxGeometry(2.4, .5, .1).translate(0, .95, -.26), new T.BoxGeometry(.12, .55, .55).translate(-1, .27, 0), new T.BoxGeometry(.12, .55, .55).translate(1, .27, 0)), cm(0x8a5f3c), benches, false);
scatter(merged(new T.BoxGeometry(2, .6, .7).translate(0, .3, 0)), cm(0x4a4e58), planters, false);
scatter(merged(...[-.6, 0, .6].map(x => new T.IcosahedronGeometry(.36, 0).translate(x, .78, 0))), mat(0xffffff, { roughness: .8 }), planters.map((p, i) => ({ ...p, c: [0x3f9a46, 0xe85d75, 0xf2b134, 0x9b6bd1][i % 4] })), false);
scatter(merged(new T.CylinderGeometry(.34, .28, 1, 9).translate(0, .5, 0), new T.CylinderGeometry(.38, .38, .12, 9).translate(0, 1.04, 0)), cm(0x2f4a3a), bins10, false);
scatter(merged(new T.CylinderGeometry(.2, .24, .8, 8).translate(0, .4, 0), new T.SphereGeometry(.22, 8, 6).translate(0, .82, 0), new T.BoxGeometry(.62, .16, .16).translate(0, .52, 0)), cm(0xd6453d), hydrants, false);
scatter(merged(new T.CylinderGeometry(.06, .08, 5, 6).translate(0, 2.5, 0)), chromeM, flags, false);
scatter(merged(new T.BoxGeometry(.06, 1.7, .9).translate(0, 4, .5)), mat(0xffffff, { roughness: .6 }), flags, false);
/* shopfronts on the downtown buildings: striped awnings, lit windows, sills */
{ const seen = new Set(), tones = [0xc2443a, 0x1f6f8a, 0x2f7a4a, 0xc28a2a, 0x6a3a8a]; let n = 0;
  for (const c of colliders.slice()) {
    const w = c.x1 - c.x0, d = c.z1 - c.z0, x = (c.x0 + c.x1) / 2, z = (c.z0 + c.z1) / 2; if (c.h < 8 || w < 9 || d < 9 || w > 52 || d > 52 || Math.abs(x) > HALF || Math.abs(z) > HALF) continue;
    const i = Math.floor((x + HALF) / CELL), j = Math.floor((z + HALF) / CELL), key = i + ',' + j; if (OPEN.has(key) || PARKS.includes(key) || LOTS.includes(key) || seen.has(x + '|' + z)) continue; seen.add(x + '|' + z);
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const fx = nx ? (nx > 0 ? c.x1 : c.x0) : x, fz = nz ? (nz > 0 ? c.z1 : c.z0) : z; if (Math.abs(nx ? fx - blockC(i) : fz - blockC(j)) < 17) continue;
      const len = (nx ? d : w) - 2, k = Math.max(1, Math.floor(len / 6)), tone = tones[n++ % 5];
      for (let q = 0; q < k; q++) {
        const off = -len / 2 + (q + .5) * len / k, sx = fx + (nx ? nx * .1 : off), sz = fz + (nz ? nz * .1 : off), ww = len / k - 1.1;
        block10(nx ? .1 : ww + .3, 2.5, nz ? .1 : ww + .3, dark10, sx, 1.45, sz); block10(nx ? .14 : ww, 2.2, nz ? .14 : ww, winM, sx + nx * .04, 1.45, sz + nz * .04);
        const a = block10(nx ? 1.3 : ww + .6, .14, nz ? 1.3 : ww + .6, q % 2 ? white10 : cm(tone), sx + nx * .65, 3.05, sz + nz * .65); a.rotation.set(nz * .3, 0, -nx * .3);
      }
    }
  }
}

/* ---------- maps and travel ---------- */
PAINTS.push([-X1, EDGE, X1, EDGE + 40, rgb(0xe4cd9a)], [WP.x0, WP.z0, WP.x1, WP.z1, rgb(0x6fc0d8)], [HM.x0, HM.z0, HM.g1, HM.z1, rgb(0x3fe0c5)]);
for (const l of lanes) if (!l.city) PAINTS.push(l.axis === 'x' ? [l.a, l.fixed - 3, l.b, l.fixed + 3, rgb(0x2c303b)] : [l.fixed - 3, l.a, l.fixed + 3, l.b, rgb(0x2c303b)]);
TRAVEL.push({ id: 'home', name: 'Your home', sub: 'Calder Hills · garage and furniture', art: 'b_flats', x: HM.cx, z: HM.z0 - 10, yaw: 0 }, { id: 'medical', name: 'Calder General', sub: 'Medical centre', art: 'b_shop', x: WX, z: -78, yaw: 0 }, { id: 'splash', name: 'Splash Bay Waterpark', sub: 'Slides and pools', art: 'b_diner', x: (WP.x0 + WP.x1) / 2, z: EDGE + 40, yaw: 0 });

/* ---------- glue ---------- */
const _moodNow10 = moodNow; moodNow = () => P.ride ? 'drive' : _moodNow10();
const _camWant10 = camWant;
camWant = () => P.ride ? { mode: 'train', d: 14, h: 3.4, fov: 74, sh: 0, pitch: .28 } : P.slide ? { mode: 'slide', d: 8, h: 2.4, fov: 80, sh: 0, pitch: .34 } : (!P.car && (inHouse() || inGarage(P))) ? { mode: 'home', d: 5, h: 2, fov: 76, sh: 0, pitch: .36 } : _camWant10();
const _updatePlayer10 = updatePlayer;
updatePlayer = dt => {
  if (P.ride) {
    const g = P.ride.cars[1], yaw = g.rotation.y; P.x = g.position.x; P.z = g.position.z; P.y = RY + .1; P.vy = 0; P.aim = 0;
    P.mesh.position.set(P.x, P.y, P.z); P.mesh.rotation.y = yaw; if (lookIdle > 3) camYaw += angDiff(yaw - .8, camYaw) * Math.min(1, dt * 1.8); return;
  }
  if (P.slide) {
    const s = P.slide; s.t += dt / 4.6; const q = s.curve.getPoint(Math.min(s.t, 1)), t = s.curve.getTangent(Math.min(s.t, 1));
    P.x = q.x; P.z = q.z; P.y = Math.max(0, q.y - .7); P.yaw = Math.atan2(t.x, t.z); P.mesh.position.set(q.x, q.y - .9, q.z); P.mesh.rotation.order = 'YXZ'; P.mesh.rotation.set(-1.1, P.yaw, 0); camYaw += angDiff(P.yaw, camYaw) * Math.min(1, dt * 4);
    if (s.t >= 1) { P.slide = null; P.mesh.rotation.set(0, P.yaw, 0); Audio_.noise(.5, .3, 900); banner('Splash!', '', '#3fe0ff', 1.2); } return;
  }
  const before = floorNo;
  _updatePlayer10(dt);
  if (P.car) { floorNo = 0; return; }
  /* floors of your house */
  if (inHouse()) {
    const onStair = P.x > SX0 - .4 && P.x < SX1 && P.z > SZ0 && P.z < SZ1;
    if (onStair) floorNo = clamp((P.z - SZ0) / (SZ1 - SZ0), 0, 1);
    else floorNo = before > .5 ? 1 : 0;
    P.y = floorNo * 4; P.vy = 0; P.mesh.position.y = P.y;
  } else floorNo = 0;
  /* at the foot of the stair opening, upstairs has a railing and downstairs does not */
  const rail = floorNo > .99; landBlock.x0 = rail ? landing.x0 : 1e6; landBlock.x1 = rail ? landing.x1 : 1e6;
};
const _tick10 = tick;
let waveT = 0;
tick = raw => {
  _tick10(raw); if (state !== 'play' && state !== 'down') return;
  updateTrains(raw); updateFlow(raw); updateHome(raw);
  winM.emissiveIntensity = darkness() * .9;
  if ((waveT -= raw) <= 0) { waveT = .1; }
};
