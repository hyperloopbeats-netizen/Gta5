/* ---------- VFX: pick the frame rate (auto, 30, 60, 120) and the picture quality (auto, low, medium, high, ultra) ---------- */
{
  const FPS = [['auto', 'Auto'], ['30', '30'], ['60', '60'], ['120', '120']];
  const QUAL = [['auto', 'Auto'], ['low', 'Low'], ['med', 'Med'], ['high', 'High'], ['ultra', 'Ultra']];
  /* first run: carry over the old Quality setting */
  if (!FPS.some(f => f[0] === save.vfxFps)) save.vfxFps = 'auto';
  if (!QUAL.some(q => q[0] === save.vfxQ)) save.vfxQ = { high: 'high', smooth: 'low' }[save.quality] || 'auto';
  const dpr = devicePixelRatio || 1, baseRatio = renderer.getPixelRatio();
  const RATIO = { auto: baseRatio, low: Math.min(dpr, 1), med: Math.min(dpr, TOUCH ? 1.25 : 1.35), high: Math.min(dpr, TOUCH ? 1.6 : 1.75), ultra: Math.min(dpr, 2) };
  const shadowTo = size => { if (sun.shadow.mapSize.x === size) return; sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null; renderer.shadowMap.needsUpdate = true; };
  function applyVfx() {
    const q = save.vfxQ;
    save.quality = q === 'low' ? 'smooth' : q === 'high' || q === 'ultra' ? 'high' : 'auto';
    if (q === 'low' || q === 'med') save.gfx = 'low'; else if (q !== 'auto') { save.gfx = 'high'; gfxAutoLow = false; }
    setQuality(q === 'low' || (q === 'auto' && DEVICE === 'low') ? 0 : 1);
    if (q === 'ultra') shadowTo(TOUCH ? 2048 : 4096);
    if (renderer.getPixelRatio() !== RATIO[q]) { renderer.setPixelRatio(RATIO[q]); resize(); }
  }
  /* frame rate cap: skip display refreshes until the next frame is due */
  const capOf = () => save.vfxFps === 'auto' ? 0 : +save.vfxFps;
  let due = 0;
  const _frameV = frame;
  frame = now => {
    const cap = capOf();
    if (cap) {
      const gap = 1000 / cap;
      if (due && now < due - 1.5) { requestAnimationFrame(frame); return; }
      due = due && now - due < gap ? due + gap : now + gap;
    } else due = 0;
    _frameV(now);
  };

  /* the panel */
  const box = document.createElement('div'); box.id = 'vfx'; box.hidden = true;
  box.innerHTML = '<div class="card" role="dialog" aria-modal="true" aria-labelledby="vfxT"><h3 id="vfxT">VFX</h3>' +
    '<div class="vrow"><b>Frame rate</b><div class="seg" data-k="vfxFps"></div></div>' +
    '<div class="vrow"><b>Quality</b><div class="seg" data-k="vfxQ"></div></div><p></p><div class="row"><button class="main">Done</button></div></div>';
  $('app').appendChild(box);
  const note = box.querySelector('p');
  const QNOTE = { auto: 'Adjusts resolution, shadows and crowds to keep the game smooth.', low: 'Lowest resolution, small shadows, fewer people and no live reflections. Best for battery and older phones.', med: 'Medium resolution with full crowds; reflections show the sky only.', high: 'Sharp resolution, big shadows and live reflections, with no automatic downgrades.', ultra: 'The sharpest picture and the largest shadows. Needs a fast device.' };
  const paint = () => {
    for (const seg of box.querySelectorAll('.seg')) for (const b of seg.children) b.classList.toggle('on', b.dataset.v === save[seg.dataset.k]);
    note.textContent = QNOTE[save.vfxQ] + (save.vfxFps === '120' ? ' 120 fps needs a 120 Hz screen.' : '') + ` Now running at ${Math.round(gov.fps)} fps.`;
  };
  for (const [k, list] of [['vfxFps', FPS], ['vfxQ', QUAL]]) {
    const seg = box.querySelector(`[data-k="${k}"]`);
    for (const [v, label] of list) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.dataset.v = v;
      b.onclick = () => { save[k] = v; if (k === 'vfxQ') applyVfx(); persist(); paint(); vfxBtn.textContent = vfxLabel(); window.__syncGfxBtn?.(); };
      seg.appendChild(b);
    }
  }
  const close = () => { if (box.hidden) return; box.hidden = true; if (state === 'play') lock(); };
  const openVfx = () => { if (document.pointerLockElement) document.exitPointerLock(); paint(); box.hidden = false; box.querySelector('.seg .on')?.focus(); };
  window.__vfxUI = { open: openVfx, shortLabel: () => ({ auto: 'AUTO', low: 'LOW', med: 'MED', high: 'HIGH', ultra: 'ULT' }[save.vfxQ] || 'AUTO') };
  box.querySelector('.main').onclick = close;
  box.addEventListener('pointerdown', e => { if (e.target === box) close(); });
  addEventListener('keydown', e => { if (!box.hidden && e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);
  const vfxLabel = () => `VFX: ${save.vfxFps === 'auto' ? 'Auto' : save.vfxFps} fps · ${QUAL.find(q => q[0] === save.vfxQ)[1]} quality`;
  const vfxBtn = settingBtn(vfxLabel, openVfx);
  /* the old Quality switch is now part of VFX */
  for (const b of parked.querySelectorAll('button')) if (/^Quality: /.test(b.textContent)) b.remove();
  /* touch players also get a VFX button in the More fly-out */
  if (TOUCH && $('more')) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'gb cyan'; b.setAttribute('aria-label', 'VFX');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.2 5.3L20 9l-4.4 3.8L17 19l-5-3-5 3 1.4-6.2L4 9l5.8-.7z"/></svg><span>VFX</span>';
    b.addEventListener('pointerdown', e => { e.preventDefault(); $('more').classList.remove('open'); openVfx(); });
    $('more').appendChild(b);
  }
  applyVfx();
}
