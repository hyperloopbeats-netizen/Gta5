/* ---------- Your own MP3s and videos on the TV, and TV from bed ----------
   1. The music player gets a "TV: MP3s and videos" button. Pick MP3s or
      videos from the phone (several at once is fine) and they play in order:
        - at home the picture shows on the TVs,
        - anywhere else a small player floats above the HUD,
        - the game's music goes quiet while they play.
      The small player has play or pause, next, and close. The files stay
      on the device and play for this visit only.
   2. In bed, a "Watch TV" button switches to first person, propped up on
      the pillows, facing a TV on a stand at the foot of the bed, with the
      remote in your hand. The remote's buttons change the channel, play or
      pause your own videos and switch the TV off. */
try {
  /* ---------- 1. the media player ---------- */
  const vid = document.createElement('video');
  vid.playsInline = true; vid.setAttribute('playsinline', ''); vid.preload = 'auto'; vid.crossOrigin = 'anonymous';
  const list = []; let at = -1, duckWas = null;
  const vtex = new T.VideoTexture(vid); vtex.colorSpace = T.SRGBColorSpace;
  const isVideo = () => list[at] && list[at].video;
  const box_ = document.createElement('div'); box_.id = 'mediaTV'; box_.hidden = true;
  box_.innerHTML = '<div class="mtvScreen"></div><div class="mtvRow"><b class="mtvName"></b><button data-a="play">Pause</button><button data-a="next">Next</button><button data-a="close">Close</button></div>';
  document.body.appendChild(box_);
  box_.querySelector('.mtvScreen').appendChild(vid);
  const nameEl = box_.querySelector('.mtvName'), playBtn = box_.querySelector('[data-a="play"]');
  box_.addEventListener('pointerdown', e => e.stopPropagation());
  box_.onclick = e => { const a = e.target && e.target.dataset && e.target.dataset.a; if (a === 'play') togglePlay(); else if (a === 'next') next(); else if (a === 'close') stopAll(); };

  const duck = on => {
    try {
      const g = music && music.master && music.master.gain; if (!g) return;
      if (on && duckWas === null) { duckWas = g.value; g.value = 0; } else if (!on && duckWas !== null) { g.value = duckWas; duckWas = null; }
    } catch (e) {}
  };
  function playAt(i) {
    if (!list.length) return;
    at = (i + list.length) % list.length;
    vid.src = list[at].url; vid.currentTime = 0;
    const p = vid.play(); if (p && p.catch) p.catch(() => { playBtn.textContent = 'Play'; });
    nameEl.textContent = list[at].name; playBtn.textContent = 'Pause';
    box_.hidden = false; box_.classList.toggle('audio', !isVideo());
    window.__mediaTVOn = true; duck(true);
    banner('', (isVideo() ? 'Video: ' : 'Song: ') + list[at].name, '#3fe0c5', 1.6);
  }
  const next = () => playAt(at + 1);
  function togglePlay() { if (!list.length) return; if (vid.paused) { vid.play().catch(() => {}); playBtn.textContent = 'Pause'; } else { vid.pause(); playBtn.textContent = 'Play'; } }
  function stopAll() { vid.pause(); vid.removeAttribute('src'); vid.load(); box_.hidden = true; window.__mediaTVOn = false; duck(false); at = -1; }
  vid.addEventListener('ended', () => { if (list.length > 1) next(); else { playBtn.textContent = 'Play'; } });
  function addFiles(files) {
    const start = list.length;
    for (const f of files) {
      const video = /^video\//.test(f.type) || /\.(mp4|webm|mov|m4v|ogv)$/i.test(f.name);
      if (!video && !/^audio\//.test(f.type) && !/\.(mp3|m4a|wav|aac|ogg)$/i.test(f.name)) continue;
      list.push({ name: f.name.replace(/\.[^.]+$/, ''), url: URL.createObjectURL(f), video });
    }
    if (list.length > start) playAt(start); else banner('', 'Those files are not songs or videos', '#ffb347', 1.8);
  }
  /* the button in the music player */
  const addBtn = () => {
    const foot = document.querySelector('#mp3 .foot'); if (!foot || foot.querySelector('.mtvAdd')) return;
    const lab = document.createElement('label'); lab.className = 'mtvAdd'; lab.textContent = 'TV: MP3s and videos';
    const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; inp.accept = 'audio/*,video/*,.mp3,.m4a,.wav,.aac,.mp4,.webm,.mov,.m4v';
    inp.onchange = () => { if (typeof unlockMusic === 'function') unlockMusic(); addFiles([...inp.files]); inp.value = ''; const n = $('mp3note'); if (n) n.textContent = 'Playing on the TV. Your files stay on this device and play for this visit only.'; };
    lab.appendChild(inp); foot.prepend(lab);
  };
  addBtn();
  if (typeof drawMusic === 'function') { const _dm = drawMusic; drawMusic = (...a) => { const r = _dm(...a); addBtn(); return r; }; }

  /* the picture goes onto the home TVs while a video plays */
  let onTV = false;
  function stepScreens() {
    const H = window.__homeTV; if (!H) return;
    const want = !!(window.__mediaTVOn && isVideo() && !vid.paused);
    if (want !== onTV) { onTV = want; H.mat.map = want ? vtex : H.tex; H.mat.needsUpdate = true; }
    const inside = typeof inHouse === 'function' && inHouse();
    box_.classList.toggle('onTV', onTV && inside);          /* at home the TV shows it, so the float player shrinks to its buttons */
  }

  /* ---------- 2. TV from bed, in first person, with the remote ---------- */
  const tvStand = new T.Group(); tvStand.visible = false; scene.add(tvStand);
  { const dark = mat(0x1b1d22, { roughness: .5 }), wood = mat(0x6b4a30, { roughness: .7 });
    box(1.6, .6, .45, wood, 0, .3, 0, tvStand); box(1.5, .04, .4, dark, 0, .61, 0, tvStand);
    box(1.9, 1.1, .08, dark, 0, 1.25, 0, tvStand); box(.3, .12, .2, dark, 0, .68, 0, tvStand); }
  const bedScreen = new T.Mesh(new T.PlaneGeometry(1.78, 1), window.__homeTV ? window.__homeTV.mat : new T.MeshBasicMaterial({ color: 0x111111 }));
  bedScreen.position.set(0, 1.25, .045); tvStand.add(bedScreen);
  const remote = document.createElement('div'); remote.id = 'bedRemote'; remote.hidden = true;
  remote.innerHTML = '<svg class="hand" viewBox="0 0 120 160"><path d="M18 160 C10 120 14 96 30 86 L50 74 C60 70 70 76 70 86 L70 120 C70 140 62 152 58 160 Z" fill="#d9a77f"/><path d="M30 92 C24 86 26 78 34 76" stroke="#b9825b" stroke-width="3" fill="none"/></svg>' +
    '<div class="body"><span class="led"></span><button data-r="power">⏻</button><div class="pad"><button data-r="chUp">CH +</button><button data-r="chDn">CH −</button></div><button data-r="play">⏯</button><button data-r="next">⏭</button><b class="chName"></b></div>';
  document.body.appendChild(remote);
  remote.addEventListener('pointerdown', e => e.stopPropagation());
  const chName = remote.querySelector('.chName');
  let bed = null;   /* { head, look } while watching from bed */
  remote.onclick = e => {
    const r = e.target && e.target.dataset && e.target.dataset.r; if (!r) return;
    const H = window.__homeTV; try { Audio_.tone(900, .03, .06, 'square'); } catch (e2) {}
    remote.querySelector('.led').classList.add('on'); setTimeout(() => remote.querySelector('.led').classList.remove('on'), 150);
    if (r === 'power') { endBedTV(); return; }
    if (r === 'chUp' && H) chName.textContent = H.next(1);
    if (r === 'chDn' && H) chName.textContent = H.next(-1);
    if (r === 'play') { if (list.length) togglePlay(); else banner('', 'Add MP3s or videos in the music player first', '#ffb347', 1.8); }
    if (r === 'next' && list.length) next();
  };
  const inBedNow = () => { const m = typeof me15 !== 'undefined' ? me15 : null; return m && m.phase !== 'exit' && m.spec && m.spec.mode === 'cuddle' ? m.spec.p : null; };
  function startBedTV() {
    const p = inBedNow(); if (!p) return;
    const fy = p.y || 0, tx = typeof HM !== 'undefined' ? HM.cx : p.x, tz = typeof HM !== 'undefined' ? HM.cz : p.z;
    /* the TV stands at the foot of the bed, on the side that opens into the room */
    const a = Math.atan2(tx - p.x, tz - p.z), d = 2.9;
    let sx = p.x + Math.sin(a) * d, sz = p.z + Math.cos(a) * d;
    if (typeof HM !== 'undefined') { sx = clamp(sx, HM.x0 + .5, HM.x1 - .5); sz = clamp(sz, HM.z0 + .5, HM.z1 - .5); }
    tvStand.position.set(sx, fy, sz); tvStand.rotation.y = Math.atan2(p.x - sx, p.z - sz); tvStand.visible = true;
    bed = { head: new T.Vector3(p.x - Math.sin(a) * .75, fy + 1.05, p.z - Math.cos(a) * .75), look: new T.Vector3(sx, fy + 1.2, sz) };
    window.__bedTVOn = true; remote.hidden = false; if (window.__homeTV) chName.textContent = window.__homeTV.name;
    if (P.mesh) P.mesh.visible = false;
    banner('', 'TV on · the remote is in your hand', '#3fe0c5', 1.6);
  }
  function endBedTV() {
    if (!bed) return;
    bed = null; window.__bedTVOn = false; remote.hidden = true; tvStand.visible = false;
    if (P.mesh) P.mesh.visible = true;
  }
  /* a Watch TV button beside the other bed buttons */
  const bar = $('home15'), watchBtn = document.createElement('button'); watchBtn.textContent = 'Watch TV'; watchBtn.hidden = true;
  watchBtn.onclick = () => { if (bed) endBedTV(); else startBedTV(); };
  if (bar) bar.appendChild(watchBtn);

  const _updateCameraMT = updateCamera;
  updateCamera = dt => {
    _updateCameraMT(dt);
    if (!bed || state !== 'play') return;
    camera.position.lerp(bed.head, Math.min(1, dt * 6));
    camera.lookAt(bed.look);
    if (Math.abs(camera.fov - 58) > .1) { camera.fov = lerp(camera.fov, 58, Math.min(1, dt * 4)); camera.updateProjectionMatrix(); }
  };
  const step = FXM.guard('media tv', () => {
    stepScreens();
    const inBed = !!inBedNow();
    watchBtn.hidden = !inBed; watchBtn.textContent = bed ? 'Stop TV' : 'Watch TV';
    if (bed && !inBed) endBedTV();
    if (bed && P.mesh) P.mesh.visible = false;
  });
  const _tickMT = tick;
  tick = dt => { _tickMT(dt); step(); };
  window.__mediaTV = { addFiles, get playing() { return !!window.__mediaTVOn; }, get list() { return list.map(q => q.name); }, startBedTV, endBedTV, get bed() { return !!bed; } };
} catch (e) { console.error('media-tv: this feature failed to start and is off', e); }
