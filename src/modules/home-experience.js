/* =================================================================
   HOME EXPERIENCE UPGRADE
   - Live animated TV screen CanvasTexture (5 channels!) attached to
     every home TV, stopping background music & playing real WebAudio
     TV program sound while watching TV.
   - Upstairs audio: lowers music smoothly by 25% when upstairs.
   - Bedtime ambience: dims regular room lights to off, dampens music
     to low & muffled (low-pass filter), and keeps ONLY Christmas &
     bedroom fairy lights glowing smoothly.
   - Improved bathtub scene: rising translucent foam bubbles, animated
     water ripple ring, warm steam puffs, gentle water ambience.
   - On-demand camera angle cycler button ("Angle") & TV channel button
     ("CH") inside #home15 while relaxing at home.
   ================================================================= */
(() => {
  /* ---------- 1. Music routing: master -> envGain -> lowpassFilter -> destination ---------- */
  let musicEnv = null, musicLPF = null, musicWired = false;
  const wireMusicBus = () => {
    if (musicWired || !music || !music.ac || !music.master) return;
    try {
      const ac = music.ac;
      musicEnv = ac.createGain();
      musicEnv.gain.value = 1;
      musicLPF = ac.createBiquadFilter();
      musicLPF.type = 'lowpass';
      musicLPF.frequency.value = 20000;
      musicLPF.Q.value = 0.7;
      music.master.disconnect();
      music.master.connect(musicEnv);
      musicEnv.connect(musicLPF);
      /* into the HD studio chain when it is there (modules/hd-audio.js) */
      const hd = window.__hdAudio;
      musicLPF.connect(hd && hd.musicIn ? hd.musicIn(ac) : ac.destination);
      musicWired = true;
    } catch {}
  };

  /* ---------- 2. Live Animated TV Screen CanvasTexture (5 channels!) ---------- */
  const tvCanvas = document.createElement('canvas');
  tvCanvas.width = 256;
  tvCanvas.height = 144;
  const tvCtx = tvCanvas.getContext('2d');
  const tvTex = new T.CanvasTexture(tvCanvas);
  tvTex.colorSpace = T.SRGBColorSpace;
  const tvMat = new T.MeshBasicMaterial({ map: tvTex, toneMapped: false });

  const TV_CHANNELS = [
    { name: 'Saltline News', kind: 'news' },
    { name: 'Starlight Stadium', kind: 'sports' },
    { name: 'Neon Drift Movie', kind: 'synth' },
    { name: 'Harbour Live Cam', kind: 'harbour' },
    { name: 'Cozy Holiday Fireplace', kind: 'fire' },
  ];
  let tvChan = 0;
  let tvAutoT = 0;
  let tvFrameT = 0;
  let tvSoundT = 0;
  const tvScreensAttached = new WeakSet();

  const attachTVScreens = () => {
    if (typeof placedG === 'undefined') return;
    for (const q of placedG) {
      if (q.p.id !== 'tv' || tvScreensAttached.has(q.g)) continue;
      const scr = new T.Mesh(new T.PlaneGeometry(2.38, 1.26), tvMat);
      scr.position.set(0, 1.47, -0.11);
      scr.rotation.y = Math.PI;
      scr.userData.noHl = true;
      q.g.add(scr);
      tvScreensAttached.add(q.g);
    }
  };

  const drawTVFrame = t => {
    const g = tvCtx;
    const ch = TV_CHANNELS[tvChan];
    const W = 256, H = 144;
    if (ch.kind === 'news') {
      const grad = g.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#0f2848');
      grad.addColorStop(0.7, '#1d4f7c');
      grad.addColorStop(1, '#091829');
      g.fillStyle = grad; g.fillRect(0, 0, W, H);
      // studio globe
      g.strokeStyle = 'rgba(110,220,255,0.35)';
      g.lineWidth = 1.5;
      g.beginPath(); g.arc(190, 56, 34, 0, Math.PI * 2); g.stroke();
      for (let i = -2; i <= 2; i++) {
        g.beginPath(); g.ellipse(190, 56, 34 * Math.abs(Math.cos(t * 0.4 + i * 0.5)), 34, 0, 0, Math.PI * 2); g.stroke();
      }
      // anchor silhouette
      g.fillStyle = '#e8c4a0'; g.beginPath(); g.arc(76, 56, 15, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#1b2435'; g.fillRect(54, 72, 44, 46);
      g.fillStyle = '#ff4f6d'; g.fillRect(72, 74, 8, 22);
      // live badge + ticker
      g.fillStyle = '#e62e45'; g.fillRect(10, 10, 44, 16);
      g.fillStyle = '#fff'; g.font = 'bold 10px sans-serif'; g.fillText('LIVE', 20, 22);
      g.fillStyle = '#0d1828'; g.fillRect(0, H - 26, W, 26);
      g.fillStyle = '#ffb347'; g.fillRect(0, H - 26, W, 3);
      const sx = W - ((t * 58) % (W + 310));
      g.fillStyle = '#f8f6f0'; g.font = 'bold 11px sans-serif';
      g.fillText('SALTLINE TONIGHT: HOLIDAY FIREWORKS AT 10 PM ON THE BEACH · CLEAR SKIES 68°F ·', sx, H - 9);
    } else if (ch.kind === 'sports') {
      g.fillStyle = '#1e7a3c'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)';
        g.fillRect(i * 32, 0, 32, H);
      }
      g.strokeStyle = '#fff'; g.lineWidth = 2;
      g.strokeRect(12, 16, W - 24, H - 32);
      g.beginPath(); g.moveTo(W / 2, 16); g.lineTo(W / 2, H - 16); g.stroke();
      g.beginPath(); g.arc(W / 2, H / 2, 22, 0, Math.PI * 2); g.stroke();
      // moving players & ball
      for (let i = 0; i < 6; i++) {
        const px = 40 + ((i * 36 + Math.sin(t * (1.2 + i * 0.25) + i) * 34) % (W - 80));
        const py = 32 + Math.cos(t * (1.4 + i * 0.2) + i * 1.4) * 38 + 38;
        g.fillStyle = i < 3 ? '#ff5d8f' : '#3fe0c5';
        g.beginPath(); g.arc(px, py, 6, 0, Math.PI * 2); g.fill();
      }
      const bx = W / 2 + Math.sin(t * 2.7) * 78;
      const by = H / 2 + Math.sin(t * 4.3) * 38;
      g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by, 4, 0, Math.PI * 2); g.fill();
      // scoreboard
      g.fillStyle = 'rgba(8,10,16,0.86)'; g.fillRect(10, 6, 114, 18);
      g.fillStyle = '#ffb347'; g.font = 'bold 10px monospace';
      g.fillText('SLT 2 - 1 BAYS  78\'', 16, 19);
    } else if (ch.kind === 'synth') {
      const grad = g.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#14082c'); grad.addColorStop(0.55, '#59165b'); grad.addColorStop(1, '#120822');
      g.fillStyle = grad; g.fillRect(0, 0, W, H);
      // retro sun
      const sg = g.createLinearGradient(0, 20, 0, 82);
      sg.addColorStop(0, '#ffe169'); sg.addColorStop(1, '#ff4f8b');
      g.fillStyle = sg; g.beginPath(); g.arc(128, 66, 34, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#3d104b';
      for (let y = 60; y < 100; y += 7) g.fillRect(92, y + (t * 8 % 7), 72, 2.5);
      // perspective grid
      g.fillStyle = '#0e0722'; g.fillRect(0, 84, W, 60);
      g.strokeStyle = '#ff4fd8'; g.lineWidth = 1.2;
      for (let i = -6; i <= 6; i++) {
        g.beginPath(); g.moveTo(128 + i * 6, 84); g.lineTo(128 + i * 38, H); g.stroke();
      }
      for (let r = 0; r < 6; r++) {
        const y = 84 + Math.pow(((r + (t * 1.6) % 1) / 6), 1.8) * 60;
        g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
      }
      // silhouette sports car
      g.fillStyle = '#18e0ff';
      g.fillRect(102 + Math.sin(t * 1.9) * 14, 114, 52, 11);
      g.fillStyle = '#ff2a6d';
      g.fillRect(106 + Math.sin(t * 1.9) * 14, 118, 10, 4);
      g.fillRect(140 + Math.sin(t * 1.9) * 14, 118, 10, 4);
    } else if (ch.kind === 'harbour') {
      const grad = g.createLinearGradient(0, 0, 0, 88);
      grad.addColorStop(0, '#0a1430'); grad.addColorStop(0.6, '#1a3860'); grad.addColorStop(1, '#f0826a');
      g.fillStyle = grad; g.fillRect(0, 0, W, 88);
      // skyline
      g.fillStyle = '#090e1c';
      for (let i = 0; i < 14; i++) {
        const bh = 22 + ((i * 23) % 38);
        g.fillRect(i * 19, 88 - bh, 17, bh);
        g.fillStyle = '#ffd27a';
        for (let wy = 88 - bh + 5; wy < 84; wy += 8) {
          if (Math.sin(t * 0.7 + i * 2 + wy) > -0.2) g.fillRect(i * 19 + 4, wy, 3, 4);
          if (Math.cos(t * 0.5 + i + wy) > -0.1) g.fillRect(i * 19 + 10, wy, 3, 4);
        }
        g.fillStyle = '#090e1c';
      }
      // ocean ripples
      g.fillStyle = '#0f3056'; g.fillRect(0, 88, W, 56);
      for (let i = 0; i < 14; i++) {
        g.fillStyle = i % 2 ? 'rgba(255,190,120,0.28)' : 'rgba(130,220,255,0.22)';
        const rx = (i * 29 + t * (12 + (i % 4) * 5)) % W;
        g.fillRect(rx, 94 + (i % 6) * 8, 22, 2);
      }
      // drifting boat
      const bx = (t * 22) % (W + 40) - 20;
      g.fillStyle = '#f4f1e8'; g.fillRect(bx, 102, 22, 6);
      g.fillStyle = '#ff6b6b'; g.fillRect(bx + 7, 96, 8, 6);
    } else {
      // Cozy Holiday Fireplace
      g.fillStyle = '#1b0d0a'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#5a2e1e'; g.fillRect(0, 0, 26, H); g.fillRect(W - 26, 0, 26, H); g.fillRect(0, 0, W, 18);
      // warm glow
      const fg = g.createRadialGradient(128, 108, 8, 128, 96, 98);
      fg.addColorStop(0, 'rgba(255,220,100,0.95)');
      fg.addColorStop(0.45, 'rgba(255,120,30,0.55)');
      fg.addColorStop(1, 'rgba(60,15,5,0)');
      g.fillStyle = fg; g.fillRect(26, 18, W - 52, H - 18);
      // logs
      g.fillStyle = '#3c1e12'; g.fillRect(72, 118, 112, 14);
      g.fillStyle = '#29120a'; g.fillRect(88, 110, 80, 12);
      // dancing flames
      for (let i = 0; i < 7; i++) {
        const fx = 86 + i * 14 + Math.sin(t * 7 + i * 1.4) * 5;
        const fh = 32 + Math.sin(t * 9.5 + i * 2.1) * 14;
        g.fillStyle = i % 2 ? '#ffae2b' : '#ff5a1f';
        g.beginPath(); g.moveTo(fx - 12, 118); g.quadraticCurveTo(fx, 118 - fh, fx + 12, 118); g.fill();
      }
      // stockings on mantle
      for (let i = 0; i < 3; i++) {
        g.fillStyle = i === 1 ? '#207a42' : '#c9243b';
        g.fillRect(58 + i * 62, 18, 16, 26);
        g.fillStyle = '#f8f6f0'; g.fillRect(58 + i * 62, 18, 16, 6);
      }
      // channel label
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(30, H - 20, 110, 16);
      g.fillStyle = '#ffe1a0'; g.font = 'bold 9px sans-serif'; g.fillText('CH ' + (tvChan + 1) + ' · ' + ch.name, 34, H - 9);
      return;
    }
    // subtle scanlines + channel bug
    g.fillStyle = 'rgba(0,0,0,0.08)';
    for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 1);
    g.fillStyle = 'rgba(0,0,0,0.52)'; g.fillRect(W - 62, 6, 56, 16);
    g.fillStyle = '#3fe0c5'; g.font = 'bold 9px monospace';
    g.fillText('CH ' + (tvChan + 1) + ' LIVE', W - 57, 17);
  };

  /* Live WebAudio TV program audio (distinct soundscape per channel!) */
  const stepTVAudio = dt => { if (window.__mediaTVOn) return;   /* your own video or song has the sound */
    tvSoundT -= dt;
    if (tvSoundT > 0) return;
    if (!soundOn || !music || !music.ac) { tvSoundT = 0.25; return; }
    const ac = music.ac;
    const ch = TV_CHANNELS[tvChan];
    const now = ac.currentTime;
    /* through the TV speaker and the room when HD audio is on (modules/hd-audio.js) */
    const hd = window.__hdAudio, out = hd && hd.tvDest ? hd.tvDest(ac) : ac.destination;
    const playTone = (freq, dur, vol, type = 'triangle') => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      o.connect(g).connect(out);
      o.start(now); o.stop(now + dur + 0.02);
    };
    const playNoise = (dur, vol, fc, type = 'bandpass') => {
      const len = Math.floor(ac.sampleRate * dur);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const s = ac.createBufferSource(); s.buffer = buf;
      const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = fc; f.Q.value = 1.2;
      const g = ac.createGain();
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      s.connect(f).connect(g).connect(out);
      s.start(now);
    };
    if (ch.kind === 'news') {
      const notes = [290, 330, 260, 390, 220];
      if (hd && hd.tvTalk) hd.tvTalk(ac, out, 0.5); else playTone(notes[Math.floor(Math.random() * notes.length)], 0.14, 0.045, 'sine');
      playNoise(0.08, 0.02, 1100);
      tvSoundT = 0.24 + Math.random() * 0.28;
    } else if (ch.kind === 'sports') {
      playNoise(0.45, 0.055, 680, 'lowpass');
      if (Math.random() < 0.22) playTone(580 + Math.random() * 220, 0.2, 0.04, 'square');
      tvSoundT = 0.36 + Math.random() * 0.22;
    } else if (ch.kind === 'synth') {
      const arp = [220, 261.6, 329.6, 392, 329.6, 261.6, 196, 246.9];
      playTone(arp[Math.floor(tvFrameT * 4) % arp.length], 0.2, 0.055, 'sawtooth');
      tvSoundT = 0.22;
    } else if (ch.kind === 'harbour') {
      playNoise(0.7, 0.05, 420, 'lowpass');
      tvSoundT = 0.58;
    } else {
      // crackling fireplace
      playNoise(0.18, 0.045, 320, 'lowpass');
      if (Math.random() < 0.55) playNoise(0.03, 0.07, 2600, 'highpass');
      tvSoundT = 0.18 + Math.random() * 0.24;
    }
  };

  /* ---------- 3. Improved Bathtub Scene (bubbles + water ripple ring + gentle water sound) ---------- */
  const bathGroup = new T.Group();
  bathGroup.visible = false;
  scene.add(bathGroup);
  const bubbleMat = new T.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.08, metalness: 0.15,
    transparent: true, opacity: 0.72, emissive: 0x7fd8f8, emissiveIntensity: 0.18,
  });
  const bubbleGeo = new T.SphereGeometry(1, 8, 6);
  const bubbles = Array.from({ length: 24 }, (_, i) => {
    const m = new T.Mesh(bubbleGeo, bubbleMat);
    const sc = 0.05 + (i % 5) * 0.025;
    m.scale.setScalar(sc);
    m.userData.noHl = true;
    bathGroup.add(m);
    return {
      m, sc,
      ox: ((i * 37) % 100 / 100 - 0.5) * 2.0,
      oz: ((i * 61) % 100 / 100 - 0.5) * 0.78,
      k: i / 24,
      spd: 0.25 + (i % 4) * 0.08,
    };
  });
  const rippleMat = new T.MeshBasicMaterial({
    color: 0xdff8ff, transparent: true, opacity: 0.48, depthWrite: false, side: T.DoubleSide,
  });
  const ripples = Array.from({ length: 3 }, (_, i) => {
    const r = new T.Mesh(new T.RingGeometry(0.18, 0.24, 24).rotateX(-Math.PI / 2), rippleMat.clone());
    r.userData.noHl = true;
    bathGroup.add(r);
    return { r, k: i / 3 };
  });
  let bathAudioT = 0;

  /* ---------- 4. Home Camera Angle + Free Look / Zoom + TV Channel buttons inside #home15 ---------- */
  const bar = document.getElementById('home15');
  let camAngleBtn = null, freeLookBtn = null, zoomOutBtn = null, zoomInBtn = null, tvChanBtn = null;
  if (bar) {
    camAngleBtn = document.createElement('button');
    camAngleBtn.textContent = 'Angle';
    camAngleBtn.hidden = true;
    camAngleBtn.onclick = () => {
      if (typeof window.__cycleHomeCam15 === 'function') {
        const idx = window.__cycleHomeCam15();
        if (freeLookBtn) freeLookBtn.classList.remove('on');
        banner('', 'Camera angle ' + (idx + 1), '#3fe0c5', 1.0);
      }
    };
    bar.appendChild(camAngleBtn);

    freeLookBtn = document.createElement('button');
    freeLookBtn.textContent = 'Free Look';
    freeLookBtn.hidden = true;
    freeLookBtn.onclick = () => {
      if (window.__homeFreeLook15 && typeof window.__homeFreeLook15.toggle === 'function') {
        const on = window.__homeFreeLook15.toggle();
        freeLookBtn.classList.toggle('on', on);
        banner('', on ? 'Free Look — drag to orbit, pinch or +/- to zoom' : 'Preset camera', '#3fe0c5', 1.5);
        try { Audio_.tone(on ? 720 : 480, 0.06, 0.08, 'sine'); } catch {}
      }
    };
    bar.appendChild(freeLookBtn);

    zoomOutBtn = document.createElement('button');
    zoomOutBtn.className = 'zoomBtn';
    zoomOutBtn.textContent = '−';
    zoomOutBtn.setAttribute('aria-label', 'Zoom out');
    zoomOutBtn.hidden = true;
    zoomOutBtn.onclick = () => {
      if (window.__homeFreeLook15) window.__homeFreeLook15.zoomBy(0.95);
    };
    bar.appendChild(zoomOutBtn);

    zoomInBtn = document.createElement('button');
    zoomInBtn.className = 'zoomBtn';
    zoomInBtn.textContent = '+';
    zoomInBtn.setAttribute('aria-label', 'Zoom in');
    zoomInBtn.hidden = true;
    zoomInBtn.onclick = () => {
      if (window.__homeFreeLook15) window.__homeFreeLook15.zoomBy(-0.95);
    };
    bar.appendChild(zoomInBtn);

    tvChanBtn = document.createElement('button');
    tvChanBtn.textContent = 'CH';
    tvChanBtn.hidden = true;
    tvChanBtn.onclick = () => {
      tvChan = (tvChan + 1) % TV_CHANNELS.length;
      tvAutoT = 0;
      banner('TV', TV_CHANNELS[tvChan].name, '#3fe0c5', 1.3);
      try { Audio_.tone(620, 0.06, 0.08, 'sine'); } catch {}
    };
    bar.appendChild(tvChanBtn);
  }
  /* the TV picture, channel and sound are shared with the bedroom TV and the media player (modules/media-tv.js) */
  window.__homeTV = {
    mat: tvMat, tex: tvTex,
    next: step => { tvChan = (tvChan + (step || 1) + TV_CHANNELS.length) % TV_CHANNELS.length; tvAutoT = 0; return TV_CHANNELS[tvChan].name; },
    get name() { return TV_CHANNELS[tvChan].name; },
  };

  /* ---------- 5. Per-frame Home Experience update ---------- */
  let bedBlend = 0;
  let audioGainNow = 1;
  let audioFreqNow = 20000;
  let savedHomeLightIntensities = null;

  const _tickHomeExp = tick;
  tick = raw => {
    const dt = Math.min(0.05, Math.max(0.001, raw || 0.016));
    _tickHomeExp(raw);
    if (state !== 'play' && state !== 'down') return;

    wireMusicBus();
    attachTVScreens();

    const m = (typeof me15 !== 'undefined') ? me15 : null;
    const active = !!(m && m.phase !== 'exit');
    const mode = active && m.spec ? m.spec.mode : '';
    const watchingTV = mode === 'watch_tv' || !!window.__bedTVOn;
    const inBed = mode === 'cuddle';
    const soaking = mode === 'soak';
    const inside = (typeof inHouse === 'function') ? inHouse() : false;
    const upstairs = inside && (P.y || 0) >= 2.8;

    // 1. Live TV animation + audio
    tvFrameT += dt;
    if (watchingTV) {
      tvAutoT += dt;
      if (tvAutoT > 11) { tvAutoT = 0; tvChan = (tvChan + 1) % TV_CHANNELS.length; }
      drawTVFrame(tvFrameT);
      tvTex.needsUpdate = true;
      stepTVAudio(dt);
    } else if (inside) {
      // keep subtle live preview glow on screens when walking around the house
      if (Math.floor(tvFrameT * 6) !== Math.floor((tvFrameT - dt) * 6)) {
        drawTVFrame(tvFrameT);
        tvTex.needsUpdate = true;
      }
    }

    // 2. Bedtime lighting fade: turn regular house lights OFF & keep ONLY Christmas/bedroom lights ON
    bedBlend = lerp(bedBlend, inBed ? 1 : 0, Math.min(1, dt * 2.2));
    window.__holBedLightK = bedBlend;
    if (typeof homeLights !== 'undefined' && Array.isArray(homeLights)) {
      if (!savedHomeLightIntensities) savedHomeLightIntensities = homeLights.map(() => 1);
      if (bedBlend > 0.01) {
        const keep = 1 - bedBlend;
        for (let i = 0; i < homeLights.length; i++) {
          homeLights[i].intensity *= keep;
        }
      }
    }

    // 3. Music volume & low-pass dampening:
    //    - Watching TV: stop music completely (0) so TV sound plays cleanly!
    //    - In bed: dampen music to low & muted (0.16 + 520 Hz lowpass)
    //    - Upstairs: lower music by 25% (0.75)
    //    - Otherwise: full 1.0 + 20 kHz
    const targetGain = watchingTV ? 0.0 : inBed ? 0.16 : upstairs ? 0.75 : 1.0;
    const targetFreq = inBed ? 520 : upstairs ? 15000 : 20000;
    audioGainNow = lerp(audioGainNow, targetGain, Math.min(1, dt * (watchingTV ? 5.5 : 2.6)));
    audioFreqNow = lerp(audioFreqNow, targetFreq, Math.min(1, dt * 2.6));
    if (musicWired && musicEnv && musicLPF && music.ac) {
      const t = music.ac.currentTime;
      musicEnv.gain.setTargetAtTime(audioGainNow, t, watchingTV ? 0.08 : 0.25);
      musicLPF.frequency.setTargetAtTime(audioFreqNow, t, 0.25);
    }

    // 4. Improved bathtub bubbles, ripple rings & relaxing warm water trickle audio
    bathGroup.visible = soaking;
    window.__soaking = soaking;   /* in the bath he keeps his gun in hand, as in the earlier build (modules/player-ragdoll.js) */
    if (soaking && m.p) {
      const bp = m.p;
      bathGroup.position.set(bp.x, bp.y + 0.78, bp.z);
      bathGroup.rotation.y = bp.r || 0;
      for (const b of bubbles) {
        b.k = (b.k + dt * b.spd) % 1;
        const pop = b.k < 0.85 ? 1 : (1 - b.k) / 0.15;
        b.m.position.set(
          b.ox + Math.sin(tvFrameT * 1.4 + b.k * 6) * 0.06,
          b.k * 0.36,
          b.oz + Math.cos(tvFrameT * 1.2 + b.k * 5) * 0.04,
        );
        b.m.scale.setScalar(b.sc * pop * (0.85 + Math.sin(b.k * Math.PI) * 0.45));
      }
      for (const rp of ripples) {
        rp.k = (rp.k + dt * 0.48) % 1;
        rp.r.position.set(-0.28, 0.03, 0);
        rp.r.scale.setScalar(0.6 + rp.k * 3.1);
        rp.r.material.opacity = (1 - rp.k) * 0.5;
      }
      bathAudioT -= dt;
      if (bathAudioT <= 0 && soundOn && music && music.ac) {
        bathAudioT = 1.4 + Math.random() * 0.9;
        try { Audio_.noise(0.45, 0.04, 1450); } catch {}
      }
    }

    // 5. Contextual buttons on #home15
    const freeOn = !!(active && window.__homeFreeLook15 && window.__homeFreeLook15.active);
    if (camAngleBtn) camAngleBtn.hidden = !active;
    if (freeLookBtn) {
      freeLookBtn.hidden = !active;
      freeLookBtn.classList.toggle('on', freeOn);
    }
    if (zoomOutBtn) zoomOutBtn.hidden = !freeOn;
    if (zoomInBtn) zoomInBtn.hidden = !freeOn;
    if (tvChanBtn) tvChanBtn.hidden = !watchingTV;
  };

  window.__homeExp = {
    channels: TV_CHANNELS,
    get channel() { return tvChan; },
    nextChannel: () => { tvChan = (tvChan + 1) % TV_CHANNELS.length; return TV_CHANNELS[tvChan].name; },
    get audioGain() { return audioGainNow; },
    get audioFreq() { return audioFreqNow; },
    get bedBlend() { return bedBlend; },
  };
})();
