/* ================================================================================
   SALTLINE ONLINE — FIREBASE AUTH, PERSISTENT ACCOUNTS (AI STUDIO + NETLIFY),
   LIVE MULTIPLAYER MAP & 3D AVATARS, PHONE COMMUNICATION & LARGE SPEECH BUBBLES
   ================================================================================ */
(() => {
  const FB_VER = '11.4.0';
  const AVATAR_COLORS = ['#3fe0c5', '#ff5d8f', '#ffb347', '#8ff0a4', '#b36bff', '#58b8ff'];
  const STALE_MS = 120000;         // hide presence older than 2 min
  const PRESENCE_INTERVAL_MS = 5000;  // at most one position write every 5 s (was 2 s), to stay inside the Firestore free daily writes
  const HEARTBEAT_MS = 25000;
  const SAVE_DEBOUNCE_MS = 15000;

  const Op = {
    CREATE: 'create',
    UPDATE: 'update',
    DELETE: 'delete',
    LIST: 'list',
    GET: 'get',
    WRITE: 'write',
  };

  let fb = null;       // { app, auth, db, googleProvider, fns }
  let user = null;
  let profile = null;  // { uid, displayName, avatarColor, email, money, mission, fares, ... }
  let authReady = false;
  let bootError = '';
  let signedInAnnounced = false;
  let unreadChat = 0;
  let activeTab = 'chat';
  let dmTarget = { uid: 'all', name: 'All Players' };
  let mpOpen = false;
  let lastSavedSig = '';
  let saveTimer = null;
  let lastPresenceAt = 0;
  let lastSentPos = { x: 9999, y: 9999, z: 9999, yaw: 9999, car: false, bed: false, house: false };
  let bubbleNonce = 0;
  let unsubs = [];
  let presenceMap = new Map();     // uid -> { data, mesh, tag, bubble, lastBubbleNonce, rx, ry, rz, ryaw, speed }
  let rosterMap = new Map();       // uid -> publicProfile
  let msgMap = new Map();          // id -> msg
  let seenBubbles = new Set();
  let initMsgLoaded = false;

  const cleanName = raw => {
    const s = String(raw || '').replace(/[^a-zA-Z0-9 _\-.]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);
    return s.length >= 2 ? s : 'Runner';
  };
  const cleanText = raw => String(raw || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 160);
  const validHex = c => /^#[0-9a-fA-F]{6}$/.test(c || '') ? c : AVATAR_COLORS[0];
  const safeId = id => String(id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const hexToInt = h => parseInt(validHex(h).slice(1), 16);
  const tsMs = v => {
    if (!v) return 0;
    if (typeof v.toMillis === 'function') return v.toMillis();
    if (typeof v.seconds === 'number') return v.seconds * 1000;
    if (typeof v === 'number') return v;
    return 0;
  };
  const pickColorForUid = uid => {
    let h = 0;
    for (let i = 0; i < uid.length; i++) h = ((h * 31) + uid.charCodeAt(i)) | 0;
    return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
  };
  const fmtAgo = ms => {
    if (!ms) return '';
    const d = Math.max(0, Math.floor((Date.now() - ms) / 1000));
    if (d < 60) return 'now';
    if (d < 3600) return Math.floor(d / 60) + 'm';
    return Math.floor(d / 3600) + 'h';
  };

  function handleFirestoreError(error, operationType, path) {
    const u = fb && fb.auth ? fb.auth.currentUser : null;
    const errInfo = {
      error: error && error.message ? error.message : String(error),
      authInfo: {
        userId: u ? u.uid : null,
        email: u ? u.email : null,
        emailVerified: u ? u.emailVerified : null,
        isAnonymous: u ? u.isAnonymous : null,
        tenantId: u ? u.tenantId : null,
        providerInfo: u && u.providerData ? u.providerData.map(p => ({
          providerId: p.providerId,
          email: p.email,
        })) : [],
      },
      operationType,
      path: path || null,
    };
    console.error('Firestore Error:', JSON.stringify(errInfo));
    return errInfo;
  }

  /* ---------- UI Scaffolding (safe DOM only, zero untrusted innerHTML) ---------- */
  const bubbleHost = document.createElement('div');
  bubbleHost.id = 'mp-bubbles';
  document.body.appendChild(bubbleHost);

  const hudPill = document.createElement('button');
  hudPill.id = 'mp-hud-pill';
  hudPill.type = 'button';
  const pillDot = document.createElement('span');
  pillDot.className = 'mp-pill-dot';
  const pillLabel = document.createElement('span');
  pillLabel.textContent = 'Online';
  const pillUnread = document.createElement('span');
  pillUnread.className = 'mp-unread';
  pillUnread.hidden = true;
  hudPill.append(pillDot, pillLabel, pillUnread);
  hudPill.onclick = () => openMPPhone('chat');
  (document.getElementById('app') || document.body).appendChild(hudPill);

  /* Centered Floating Login & Account Popup (mounted on body so #title CSS never hides/clips it) */
  let loginOpen = false;   /* the sign-in opens only from its button on the start screen */
  let launchBusy = false;
  const loginWrap = document.createElement('div');
  loginWrap.id = 'mp-login-wrap';
  const loginBox = document.createElement('div');
  loginBox.id = 'mp-login';
  loginWrap.appendChild(loginBox);
  loginWrap.addEventListener('pointerdown', e => {
    if (e.target === loginWrap && !launchBusy) {
      loginOpen = false;
      syncTitleOverlay();
    }
  });
  document.body.appendChild(loginWrap);

  const titleAccBtn = document.createElement('button');
  titleAccBtn.id = 'mp-title-acc';
  titleAccBtn.type = 'button';
  titleAccBtn.textContent = 'Saltline Online';
  titleAccBtn.onclick = () => { loginOpen = true; syncTitleOverlay(); };
  { const row = document.querySelector('#title .row'); if (row) row.appendChild(titleAccBtn); else document.body.appendChild(titleAccBtn); }

  /* Starting Cinematic Overlay (letterbox bars, corner-cut flash, title card, skip) */
  const cineEl = document.createElement('div');
  cineEl.id = 'mp-cine';
  const cineFlash = document.createElement('div');
  cineFlash.id = 'mp-cine-flash';
  const cineCard = document.createElement('div');
  cineCard.id = 'mp-cine-card';
  const cineCardTitle = document.createElement('b');
  cineCardTitle.textContent = 'SALTLINE OPEN CITY';
  const cineCardSub = document.createElement('span');
  cineCard.append(cineCardTitle, cineCardSub);
  const cineSkip = document.createElement('button');
  cineSkip.id = 'mp-cine-skip';
  cineSkip.type = 'button';
  cineSkip.textContent = 'Skip Intro';
  cineSkip.onclick = () => endIntroCine();
  const cineLogo = document.createElement('img');
  cineLogo.id = 'mp-cine-logo'; cineLogo.alt = 'GTAIM6'; cineLogo.src = 'assets/intro/gtaim6-logo.png';
  const cineCap = document.createElement('div');
  cineCap.id = 'mp-cine-cap'; cineCap.innerHTML = '<b>CALDER HILLS</b><span>Port Calder · Saltline Open City</span>';
  const cineBubble = document.createElement('div');
  cineBubble.id = 'mp-cine-bubble'; cineBubble.textContent = 'Ok, now what?';
  cineEl.append(cineFlash, cineLogo, cineCap, cineCard, cineSkip, cineBubble);
  document.body.appendChild(cineEl);
  const bubbleV = new T.Vector3();
  function showBubble(x, y, z) {
    bubbleV.set(x, y, z).project(camera);
    const sx = (bubbleV.x * .5 + .5) * innerWidth, sy = (-bubbleV.y * .5 + .5) * innerHeight;
    cineBubble.style.left = Math.round(Math.min(innerWidth - 120, Math.max(120, sx + innerWidth * .12))) + 'px';
    cineBubble.style.top = Math.round(Math.max(innerHeight * .14, sy - innerHeight * .2)) + 'px';
    if (!cineBubble.classList.contains('on')) { cineBubble.classList.add('on'); try { Audio_.tone(880, .06, .12, 'square'); Audio_.tone(1320, .08, .1, 'square', Audio_.ctx && Audio_.ctx.currentTime + .07); } catch (e) {} }
  }
  function hideBubble() { cineBubble.classList.remove('on'); }

  /* ---------- the intro music: a short funky groove made in code ----------
     108 bpm in E: a drum machine (kick, snare with a clap, hats, an open hat), a slap bass riff, the
     "E7#9" stab on the off-beats, and a whistle hook that answers itself; a riser and a big hit land on
     the moment the camera jumps back and the game begins. About eleven seconds. */
  const introMusic = (() => {
    let bus = null, nodes = [];
    const hzN = n => 440 * Math.pow(2, (n - 69) / 12);
    function ctx() { try { if (typeof Audio_ !== 'undefined') { Audio_.init(); return Audio_.ctx; } } catch (e) {} return null; }
    function env(ac, g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
    function osc(ac, type, f, t, dur, vol, dest, f2) {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      env(ac, g, t, .005, vol, dur); o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + .05); nodes.push(o);
    }
    function noise(ac, t, dur, vol, dest, hp) {
      const len = Math.max(1, Math.floor(ac.sampleRate * dur)), b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'highpass'; f.frequency.value = hp;
      env(ac, g, t, .002, vol, dur); s.connect(f); f.connect(g); g.connect(dest); s.start(t); s.stop(t + dur + .05); nodes.push(s);
    }
    function play() {
      const ac = ctx(); if (!ac) return; stop();
      try { if (ac.state === 'suspended') ac.resume(); } catch (e) {}
      bus = ac.createGain(); bus.gain.value = .9; bus.connect(ac.destination);   /* straight to the speakers: everything else is silent during the opening */
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(bus);
      const t0 = ac.currentTime + .08, st = 60 / 108 / 4;           /* one sixteenth */
      const E2 = 40, bassLine = [[0, E2, .18], [3, E2 + 12, .08], [6, E2 + 3, .14], [8, E2 + 5, .16], [10, E2 + 7, .1], [11, E2 + 10, .1], [14, E2 + 12, .08]];
      const lpf = ac.createBiquadFilter(); lpf.type = 'lowpass'; lpf.frequency.value = 900; lpf.Q.value = 6; lpf.connect(comp);
      const hook = [[0, 76], [3, 79], [4, 81], [7, 76], [10, 79], [12, 83], [14, 81]];
      for (let bar = 0; bar < 8; bar++) {
        const b0 = t0 + bar * 16 * st, chordRoot = bar === 3 || bar === 5 ? 45 : 40;
        for (let s = 0; s < 16; s++) {
          const t = b0 + s * st;
          if ([0, 6, 8, 11].includes(s)) osc(ac, 'sine', 140, t, .22, .9, comp, 42);
          if (s === 4 || s === 12) { noise(ac, t, .16, .45, comp, 1500); osc(ac, 'triangle', 200, t, .09, .25, comp, 140); }
          if (s % 2 === 0) noise(ac, t, .035, .12, comp, 7000);
          if (s === 14) noise(ac, t, .16, .14, comp, 6000);
        }
        for (const [s, n, d] of bassLine) { const nn = n + (bar === 3 || bar === 5 ? 5 : 0); osc(ac, 'sawtooth', hzN(nn), b0 + s * st, d, .32, lpf); osc(ac, 'square', hzN(nn + 12), b0 + s * st, .03, .08, comp); }
        /* the stab: E7#9 (A7 on the fourth bar) on the off-beats */
        for (const s of [2, 10]) for (const iv of [0, 4, 10, 15]) osc(ac, 'sawtooth', hzN(chordRoot + 12 + iv), b0 + s * st, .12, .07, comp);
        if (bar >= 2 && bar <= 6) for (const [s, n] of hook) osc(ac, 'triangle', hzN(n + (bar === 3 ? 2 : 0)), b0 + s * st, .16, .16, comp);
      }
      /* the riser into the jump back, and the hit */
      const tj = t0 + 14.9 - .08;
      const r = ac.createOscillator(), rg = ac.createGain(); r.type = 'sawtooth'; r.frequency.setValueAtTime(200, tj - 1.2); r.frequency.exponentialRampToValueAtTime(1600, tj);
      rg.gain.setValueAtTime(0.0001, tj - 1.2); rg.gain.exponentialRampToValueAtTime(.08, tj - .05); rg.gain.exponentialRampToValueAtTime(0.0001, tj + .05); r.connect(rg); rg.connect(comp); r.start(tj - 1.2); r.stop(tj + .1); nodes.push(r);
      osc(ac, 'sine', 120, tj, .6, 1, comp, 38); noise(ac, tj, .5, .5, comp, 300);
      for (const iv of [0, 7, 12, 16, 19]) osc(ac, 'sawtooth', hzN(52 + iv), tj, .7, .07, comp);
    }
    function whoosh(k) { const ac = Audio_ && Audio_.ctx; if (!ac || !bus) return; const t = ac.currentTime; noise(ac, t, .25 * k, .12 * k, bus, 900); }
    function stop(fade) {
      const ac = Audio_ && Audio_.ctx;
      if (bus && ac) { const g = bus.gain, t = ac.currentTime; try { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + (fade || .05)); } catch (e) {} const old = bus, olds = nodes; setTimeout(() => { for (const n of olds) try { n.stop(); } catch (e) {} try { old.disconnect(); } catch (e) {} }, ((fade || .05) + .1) * 1000); }
      bus = null; nodes = [];
    }
    return { play, stop, whoosh };
  })();

  const INTRO_DUR = 17, ROOF = 3.5;   /* the opening starts with 3.5 seconds on your roof under the GTAIM6 logo */
  const playCam = new T.Vector3(), playLook = new T.Vector3(), playFwd = new T.Vector3();
  let introCine = null; // { t, dur, shotIdx }
  function triggerCutFlash() {
    cineFlash.classList.add('hit');
    setTimeout(() => cineFlash.classList.remove('hit'), 80);
  }
  function startIntroCine() {
    introCine = { t: 0, dur: INTRO_DUR, shotIdx: -1 };
    introMusic.play();
    const nm = (profile && profile.displayName) || (save.mission > 0 ? 'Rook Vance' : 'Welcome to Port Calder');
    cineCardSub.textContent = user ? `${nm} · Saltline Online` : nm;
    cineEl.classList.add('on');
    cineCard.classList.remove('on');
    window.__introCineActive = true;
    triggerCutFlash();
  }
  function endIntroCine() {
    if (!introCine) return;
    introCine = null;
    introMusic.stop(.6);
    cineEl.classList.remove('on');
    cineCard.classList.remove('on'); cineLogo.classList.remove('on', 'roof'); window.__introProg = 1; cineCap.classList.remove('on'); hideBubble();
    window.__introCineActive = false;
  }

  function syncTitleOverlay() {
    const tEl = $('title');
    const onTitle = !!(tEl && tEl.classList.contains('on') && state === 'title');
    if (!onTitle || launchBusy) {
      if (!launchBusy) loginWrap.classList.remove('on', 'pop-out');
      titleAccBtn.classList.remove('on');
      return;
    }
    if (loginOpen) {
      loginWrap.classList.remove('pop-out');
      loginWrap.classList.add('on');
      titleAccBtn.classList.remove('on');
    } else {
      loginWrap.classList.remove('on', 'pop-out');
      titleAccBtn.classList.add('on');
      titleAccBtn.textContent = user && profile ? profile.displayName : 'Saltline Online';
    }
  }

  /* Live Phone Comms Modal */
  const phoneModal = document.createElement('div');
  phoneModal.id = 'mp-phone';
  const phoneCard = document.createElement('div');
  phoneCard.className = 'mp-phone-card';
  const phoneHead = document.createElement('div');
  phoneHead.className = 'mp-phone-head';
  const phoneTitle = document.createElement('h3');
  phoneTitle.textContent = 'Saltline Phone';
  const phoneCloseBtn = document.createElement('button');
  phoneCloseBtn.textContent = 'Close';
  phoneCloseBtn.onclick = () => closeMPPhone();
  phoneHead.append(phoneTitle, phoneCloseBtn);

  const tabBar = document.createElement('div');
  tabBar.className = 'mp-phone-tabs';
  const tabChat = document.createElement('button');
  tabChat.textContent = 'Live Chat';
  const tabPlayers = document.createElement('button');
  tabPlayers.textContent = 'Players';
  tabChat.onclick = () => { activeTab = 'chat'; renderMPPhone(); };
  tabPlayers.onclick = () => { activeTab = 'players'; renderMPPhone(); };
  tabBar.append(tabChat, tabPlayers);

  const phoneBody = document.createElement('div');
  phoneBody.style.display = 'flex';
  phoneBody.style.flexDirection = 'column';
  phoneBody.style.gap = '9px';
  phoneBody.style.flex = '1';
  phoneBody.style.minHeight = '0';

  phoneCard.append(phoneHead, tabBar, phoneBody);
  phoneModal.appendChild(phoneCard);
  phoneModal.addEventListener('pointerdown', e => {
    if (e.target === phoneModal) closeMPPhone();
  });
  document.body.appendChild(phoneModal);

  let chatInputEl = null;

  /* ---------- Render Title Screen Login Window ---------- */
  function renderLoginBox() {
    loginBox.textContent = '';

    const headRow = document.createElement('div');
    headRow.className = 'mp-head-row';
    const badge = document.createElement('div');
    badge.className = 'mp-badge';
    const dot = document.createElement('span');
    dot.className = 'mp-dot' + (user ? '' : ' off');
    const bText = document.createElement('span');
    bText.textContent = user
      ? `Online · ${countOnlinePlayers()} in city`
      : (authReady ? 'Saltline Online' : 'Connecting...');
    badge.append(dot, bText);
    const closeX = document.createElement('button');
    closeX.type = 'button';
    closeX.className = 'mp-x';
    closeX.textContent = '×';
    closeX.setAttribute('aria-label', 'Close menu');
    closeX.onclick = () => { loginOpen = false; syncTitleOverlay(); };
    headRow.append(badge, closeX);
    loginBox.appendChild(headRow);

    const hTitle = document.createElement('h3');
    hTitle.className = 'mp-title-line';
    hTitle.textContent = 'GTAIM 6: Saltline';
    loginBox.appendChild(hTitle);

    if (bootError) {
      const er = document.createElement('p');
      er.className = 'mp-err';
      er.textContent = bootError;
      loginBox.appendChild(er);
    }

    const playLabel = (save.mission > 0 || save.money !== 40) ? 'Continue' : 'Play';

    if (!user) {
      const desc = document.createElement('p');
      desc.className = 'mp-desc';
      desc.textContent = 'Sign in to keep your account and progress permanently (works on Netlify & any device), appear on the live map, and talk to other players on the phone.';
      loginBox.appendChild(desc);

      const form = document.createElement('div');
      form.className = 'mp-form-row';
      const nameIn = document.createElement('input');
      nameIn.className = 'mp-input';
      nameIn.type = 'text';
      nameIn.maxLength = 24;
      nameIn.placeholder = 'Your street name (e.g. Ace)';
      try {
        const prev = localStorage.getItem('gtaim6-mp-name') || '';
        if (prev) nameIn.value = prev;
      } catch {}
      nameIn.addEventListener('input', () => {
        try { localStorage.setItem('gtaim6-mp-name', nameIn.value); } catch {}
      });
      form.appendChild(nameIn);
      loginBox.appendChild(form);

      const signBtn = document.createElement('button');
      signBtn.type = 'button';
      signBtn.className = 'mp-google-btn';
      signBtn.textContent = 'Sign in with Google';
      signBtn.disabled = !fb || !authReady;
      signBtn.onclick = () => signInGoogle(nameIn.value);
      loginBox.appendChild(signBtn);

      const enterBtn = document.createElement('button');
      enterBtn.type = 'button';
      enterBtn.className = 'mp-enter-btn';
      enterBtn.textContent = playLabel + ' (Solo Offline)';
      enterBtn.onclick = () => launchWithCinematic();
      loginBox.appendChild(enterBtn);

      const note = document.createElement('p');
      note.className = 'mp-note';
      note.textContent = 'Tap × to peek at the full poster art.';
      loginBox.appendChild(note);
      syncTitleOverlay();
      return;
    }

    const pName = profile ? profile.displayName : cleanName(user.displayName || 'Runner');
    const pCol = profile ? validHex(profile.avatarColor) : pickColorForUid(user.uid);

    const row = document.createElement('div');
    row.className = 'mp-user-row';
    const av = document.createElement('div');
    av.className = 'mp-avatar';
    av.style.background = pCol;
    av.textContent = pName.slice(0, 1).toUpperCase();
    const meta = document.createElement('div');
    meta.className = 'mp-user-meta';
    const nm = document.createElement('div');
    nm.className = 'mp-user-name';
    nm.textContent = pName;
    const st = document.createElement('div');
    st.className = 'mp-user-stats';
    st.textContent = `$${(save.money || 0).toLocaleString()} · ${save.mission || 0}/${MISSIONS.length} jobs · Cloud saved`;
    meta.append(nm, st);
    const outBtn = document.createElement('button');
    outBtn.type = 'button';
    outBtn.textContent = 'Sign out';
    outBtn.onclick = () => signOutMP();
    row.append(av, meta, outBtn);
    loginBox.appendChild(row);

    const editRow = document.createElement('div');
    editRow.className = 'mp-form-row';
    const nameIn = document.createElement('input');
    nameIn.className = 'mp-input';
    nameIn.type = 'text';
    nameIn.maxLength = 24;
    nameIn.value = pName;
    nameIn.placeholder = 'Street name';
    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.textContent = 'Save';
    saveBtn.onclick = () => updateAccountIdentity(nameIn.value, pCol);
    editRow.append(nameIn, saveBtn);
    loginBox.appendChild(editRow);

    const swRow = document.createElement('div');
    swRow.className = 'mp-swatches';
    const lbl = document.createElement('span');
    lbl.className = 'mp-note';
    lbl.textContent = 'Color:';
    swRow.appendChild(lbl);
    for (const c of AVATAR_COLORS) {
      const sw = document.createElement('button');
      sw.type = 'button';
      sw.className = 'mp-swatch' + (c.toLowerCase() === pCol.toLowerCase() ? ' sel' : '');
      sw.style.background = c;
      sw.style.color = c;
      sw.setAttribute('aria-label', 'Color ' + c);
      sw.onclick = () => updateAccountIdentity(nameIn.value, c);
      swRow.appendChild(sw);
    }
    loginBox.appendChild(swRow);

    const enterBtn = document.createElement('button');
    enterBtn.type = 'button';
    enterBtn.className = 'mp-enter-btn';
    enterBtn.textContent = playLabel + ' · Enter Saltline';
    enterBtn.onclick = () => launchWithCinematic();
    loginBox.appendChild(enterBtn);

    syncTitleOverlay();
  }

  function updateHudPill() {
    if (!user) {
      hudPill.classList.remove('ready');
      return;
    }
    hudPill.classList.add('ready');
    const n = countOnlinePlayers();
    pillLabel.textContent = n > 1 ? `${n} online · Chat` : 'Online · Chat';
    pillUnread.hidden = unreadChat <= 0;
    pillUnread.textContent = unreadChat > 9 ? '9+' : String(unreadChat);
  }

  function countOnlinePlayers() {
    const now = Date.now();
    let count = user ? 1 : 0;
    for (const [uid, entry] of presenceMap) {
      if (user && uid === user.uid) continue;
      if (entry.data && entry.data.online && (now - tsMs(entry.data.updatedAt) < STALE_MS || entry.seenLocalAt && now - entry.seenLocalAt < STALE_MS)) {
        count++;
      }
    }
    return count;
  }

  /* ---------- Large On-Screen Speech Bubble Boxes ---------- */
  function showBigBubble({ senderUid, senderName, senderColor, text, kind, recipientName }) {
    const col = validHex(senderColor);
    const card = document.createElement('div');
    card.className = 'mp-bubble';
    card.style.setProperty('--bc', col);
    card.style.setProperty('--bcg', col + '66');

    const av = document.createElement('div');
    av.className = 'mp-bubble-av';
    av.textContent = cleanName(senderName).slice(0, 1).toUpperCase();

    const body = document.createElement('div');
    body.className = 'mp-bubble-body';
    const head = document.createElement('div');
    head.className = 'mp-bubble-head';
    const nm = document.createElement('span');
    nm.className = 'mp-bubble-name';
    nm.textContent = cleanName(senderName);
    const tag = document.createElement('span');
    tag.className = 'mp-bubble-tag';
    tag.textContent = kind === 'call'
      ? 'Calling you'
      : kind === 'dm'
        ? (senderUid === (user && user.uid) ? `DM to ${recipientName || 'player'}` : 'Direct message')
        : kind === 'join'
          ? 'Joined Saltline'
          : 'Phone chat';
    head.append(nm, tag);

    const txt = document.createElement('div');
    txt.className = 'mp-bubble-text';
    txt.textContent = cleanText(text);
    body.append(head, txt);
    card.append(av, body);

    card.onclick = () => {
      if (senderUid && user && senderUid !== user.uid && kind !== 'join') {
        dmTarget = { uid: senderUid, name: cleanName(senderName) };
      }
      openMPPhone('chat');
    };

    bubbleHost.appendChild(card);
    while (bubbleHost.children.length > 3) bubbleHost.removeChild(bubbleHost.firstChild);

    setTimeout(() => card.classList.add('fade'), kind === 'call' ? 11000 : 8500);
    setTimeout(() => { if (card.parentNode) card.remove(); }, kind === 'call' ? 11500 : 9000);
  }

  /* ---------- 3D World Name Tags & Large Speech Bubble Sprites ---------- */
  function makeTagSprite(name, color, sub) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 68;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(8,12,20,0.82)';
    roundRect(g, 8, 8, 240, 52, 16);
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = validHex(color);
    g.stroke();
    g.fillStyle = '#fff';
    g.font = 'bold 28px "Barlow Condensed", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(cleanName(name).toUpperCase(), 128, sub ? 27 : 35);
    if (sub) {
      g.fillStyle = validHex(color);
      g.font = 'bold 16px "Barlow Condensed", sans-serif';
      g.fillText(sub, 128, 48);
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.scale.set(2.4, 0.64, 1);
    sp.renderOrder = 20;
    return sp;
  }

  function makeBubbleSprite(name, text, color) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 230;
    const g = c.getContext('2d');
    const col = validHex(color);

    g.fillStyle = 'rgba(9,13,22,0.92)';
    roundRect(g, 14, 12, 484, 174, 28);
    g.fill();
    g.beginPath();
    g.moveTo(234, 184); g.lineTo(256, 222); g.lineTo(278, 184);
    g.closePath();
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = col;
    roundRect(g, 14, 12, 484, 174, 28);
    g.stroke();

    g.fillStyle = col;
    g.font = 'bold 26px "Barlow Condensed", sans-serif';
    g.textAlign = 'left';
    g.fillText(cleanName(name).toUpperCase(), 38, 48);

    g.fillStyle = '#ffffff';
    g.font = 'bold 34px "Barlow Condensed", sans-serif';
    const lines = wrapText(g, cleanText(text), 436, 3);
    lines.forEach((ln, i) => g.fillText(ln, 38, 92 + i * 38));

    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.scale.set(5.4, 2.42, 1);
    sp.renderOrder = 30;
    return sp;
  }

  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.lineTo(x + w - r, y);
    g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r);
    g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r);
    g.quadraticCurveTo(x, y, x + r, y);
    g.closePath();
  }

  function wrapText(g, text, maxW, maxLines) {
    const words = text.split(' ');
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (g.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = w;
        if (lines.length === maxLines - 1) break;
      } else cur = test;
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    if (!lines.length && text) lines.push(text.slice(0, 32));
    return lines;
  }

  function disposeSprite(sp) {
    if (!sp) return;
    if (sp.parent) sp.parent.remove(sp);
    if (sp.material) {
      if (sp.material.map) sp.material.map.dispose();
      sp.material.dispose();
    }
  }

  function removeRemotePlayer(uid) {
    const e = presenceMap.get(uid);
    if (!e) return;
    if (e.mesh && e.mesh.parent) e.mesh.parent.remove(e.mesh);
    disposeSprite(e.tag);
    disposeSprite(e.bubble);
    presenceMap.delete(uid);
  }

  /* ---------- Build Compact Cloud Save Snapshot ---------- */
  function buildSaveSnapshot() {
    const sd = {
      v: 1,
      money: Math.max(0, Math.min(999999999, Math.floor(save.money || 0))),
      mission: Math.max(0, Math.min(50, Math.floor(save.mission || 0))),
      fares: Math.max(0, Math.min(100000, Math.floor(save.fares || 0))),
      who: Math.max(0, Math.min(10, Math.floor(save.who || 0))),
      weapon: Math.max(0, Math.min(20, Math.floor(P.weapon || 0))),
      owned: Array.isArray(save.owned) ? save.owned.slice(0, 20).map(Boolean) : [],
      ammo: Array.isArray(save.ammo) ? save.ammo.slice(0, 20).map(v => Math.max(0, Math.floor(Number(v) || 0))) : [],
      biz: Array.isArray(save.biz) ? save.biz.slice(0, 12) : [],
      jumps: Array.isArray(save.jumps) ? save.jumps.slice(0, 12) : [],
      partner: save.partner ? String(save.partner).slice(0, 24) : null,
      postsCount: Array.isArray(save.posts) ? save.posts.length : 0,
    };
    return sd;
  }

  function applyCloudSaveIfNewer(cloudDoc) {
    if (!cloudDoc || !cloudDoc.saveData) return;
    const sd = cloudDoc.saveData;
    const cloudProgress = (sd.mission || 0) * 10000 + (sd.money || 0) + (sd.fares || 0) * 200;
    const localProgress = (save.mission || 0) * 10000 + (save.money || 0) + (save.fares || 0) * 200;
    if (cloudProgress > localProgress) {
      if (typeof sd.money === 'number') save.money = sd.money;
      if (typeof sd.mission === 'number') save.mission = sd.mission;
      if (typeof sd.fares === 'number') save.fares = sd.fares;
      if (typeof sd.who === 'number') save.who = sd.who;
      if (Array.isArray(sd.owned)) save.owned = sd.owned.slice();
      if (Array.isArray(sd.ammo)) save.ammo = sd.ammo.slice();
      if (typeof window.__syncWeaponAmmo === 'function') window.__syncWeaponAmmo(false);
      if (Array.isArray(sd.biz)) save.biz = sd.biz.slice();
      if (Array.isArray(sd.jumps)) save.jumps = sd.jumps.slice();
      if (sd.partner !== undefined) save.partner = sd.partner;
      if (typeof persist === 'function') persist();
      banner('Cloud Save', `Loaded ${cleanName(cloudDoc.displayName)}'s progress ($${(save.money || 0).toLocaleString()})`, '#3fe0c5', 2.8);
    }
  }

  /* ---------- Firebase Boot (Zero-Build CDN ESM, works on AI Studio + Netlify) ---------- */
  async function bootFirebase() {
    try {
      const cfgRes = await fetch('./firebase-applet-config.json', { cache: 'no-store' });
      if (!cfgRes.ok) throw new Error('Missing firebase-applet-config.json');
      const cfg = await cfgRes.json();

      const [appMod, authMod, fsMod] = await Promise.all([
        import(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-app.js`),
        import(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-auth.js`),
        import(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-firestore.js`),
      ]);

      const app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(cfg);
      const auth = authMod.getAuth(app);
      const db = fsMod.getFirestore(app, cfg.firestoreDatabaseId);
      const googleProvider = new authMod.GoogleAuthProvider();
      fb = { app, auth, db, googleProvider, authMod, fsMod };

      // Startup connectivity check
      try {
        await fsMod.getDocFromServer(fsMod.doc(db, 'test', 'connection'));
      } catch (err) {
        if (err && String(err.message).includes('the client is offline')) {
          bootError = 'Offline mode: cannot reach Saltline cloud right now.';
        }
      }

      /* finish a sign-in that went through Google's own page */
      if (authMod.getRedirectResult) {
        let pending = false;
        try { pending = sessionStorage.getItem('gtaim6-mp-redirect') === '1'; sessionStorage.removeItem('gtaim6-mp-redirect'); } catch {}
        authMod.getRedirectResult(auth).catch(err => {
          if (!pending || !err || err.code === 'auth/no-auth-event') return;
          bootError = err.code === 'auth/unauthorized-domain' ? 'Add this domain to Firebase Auth Authorized Domains (needed for Netlify).' : 'Sign-in failed: ' + (err.message || 'Try again.');
          renderLoginBox();
        });
      }

      authMod.onAuthStateChanged(auth, async u => {
        authReady = true;
        if (u) {
          user = u;
          bootError = '';
          await onUserSignedIn(u);
        } else {
          detachListeners();
          for (const uid of [...presenceMap.keys()]) removeRemotePlayer(uid);
          rosterMap.clear();
          msgMap.clear();
          user = null;
          profile = null;
          signedInAnnounced = false;
        }
        renderLoginBox();
        updateHudPill();
      });
    } catch (err) {
      authReady = true;
      bootError = '';
      console.warn('GTAIM6 multiplayer unavailable (playing solo offline):', err && err.message);
      renderLoginBox();
    }
  }

  async function signInGoogle(preferredName) {
    if (!fb) return;
    bootError = '';
    const cleaned = preferredName && preferredName.trim() ? cleanName(preferredName) : '';
    if (cleaned) {
      try { localStorage.setItem('gtaim6-mp-name', cleaned); } catch {}
    }
    /* phones and home-screen apps often block the sign-in popup, so those go
       straight to Google's own sign-in page and come back here when done */
    const standalone = (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    const redirectFirst = standalone || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '');
    const viaRedirect = async () => {
      try { sessionStorage.setItem('gtaim6-mp-redirect', '1'); } catch {}
      await fb.authMod.signInWithRedirect(fb.auth, fb.googleProvider);
    };
    try {
      if (redirectFirst && fb.authMod.signInWithRedirect) await viaRedirect();
      else await fb.authMod.signInWithPopup(fb.auth, fb.googleProvider);
    } catch (err) {
      const popupTrouble = err && ['auth/popup-blocked', 'auth/cancelled-popup-request', 'auth/operation-not-supported-in-this-environment', 'auth/web-storage-unsupported', 'auth/internal-error'].includes(err.code);
      if (popupTrouble && !redirectFirst && fb.authMod.signInWithRedirect) {
        try { await viaRedirect(); return; } catch (e2) { err = e2; }
      }
      if (err && (err.code === 'auth/popup-blocked' || err.code === 'auth/cancelled-popup-request')) {
        bootError = 'Popup blocked — allow popups for this site and tap Sign in again.';
      } else if (err && err.code === 'auth/operation-not-supported-in-this-environment') {
        bootError = 'Google sign-in cannot open inside this page. Open the game in Safari or Chrome to sign in.';
      } else if (err && err.code === 'auth/unauthorized-domain') {
        bootError = 'Add this domain to Firebase Auth Authorized Domains (needed for Netlify).';
      } else if (err && err.code !== 'auth/popup-closed-by-user') {
        bootError = 'Sign-in failed: ' + (err.message || 'Try again.');
      }
      renderLoginBox();
    }
  }

  async function signOutMP() {
    if (!fb || !user) return;
    try {
      await saveCloudAccount(true);
      await markOffline();
    } catch {}
    detachListeners();
    try { await fb.authMod.signOut(fb.auth); } catch {}
  }

  async function onUserSignedIn(u) {
    const { doc, getDoc, setDoc, serverTimestamp } = fb.fsMod;
    let savedName = '';
    try { savedName = localStorage.getItem('gtaim6-mp-name') || ''; } catch {}
    const defaultName = cleanName(savedName || u.displayName || (u.email ? u.email.split('@')[0] : 'Runner'));
    const defaultCol = pickColorForUid(u.uid);

    const pPath = `players/${u.uid}`;
    let existingAcc = null;
    try {
      const snap = await getDoc(doc(fb.db, 'players', u.uid));
      if (snap.exists()) existingAcc = snap.data();
    } catch (err) {
      handleFirestoreError(err, Op.GET, pPath);
    }

    const isNew = !existingAcc;
    if (existingAcc) {
      profile = {
        uid: u.uid,
        displayName: cleanName(existingAcc.displayName || defaultName),
        avatarColor: validHex(existingAcc.avatarColor || defaultCol),
        email: u.email || existingAcc.email || '',
        createdAt: existingAcc.createdAt,
      };
      applyCloudSaveIfNewer(existingAcc);
    } else {
      profile = {
        uid: u.uid,
        displayName: defaultName,
        avatarColor: defaultCol,
        email: u.email || '',
      };
      const sd = buildSaveSnapshot();
      try {
        await setDoc(doc(fb.db, 'players', u.uid), {
          uid: u.uid,
          displayName: profile.displayName,
          email: (profile.email || '').slice(0, 120),
          avatarColor: profile.avatarColor,
          money: sd.money,
          mission: sd.mission,
          fares: sd.fares,
          who: sd.who,
          partner: sd.partner,
          saveData: sd,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, Op.CREATE, pPath);
      }
    }

    await syncPublicProfile(isNew);
    attachListeners(u.uid);
    await pushPresence(true);

    if (!signedInAnnounced) {
      signedInAnnounced = true;
      const welcome = isNew ? `Welcome to Saltline, ${profile.displayName}!` : `Welcome back, ${profile.displayName}!`;
      banner(isNew ? 'Account Created' : 'Account Loaded', welcome, profile.avatarColor, 3.0);
      if (state === 'play') {
        sendChatMessage(isNew ? `${profile.displayName} just moved into Saltline!` : `${profile.displayName} is back in Port Calder.`, 'all', 'All Players', 'join');
      }
    }
  }

  async function syncPublicProfile(isNewDoc = false) {
    if (!fb || !user || !profile) return;
    const { doc, getDoc, setDoc, updateDoc, serverTimestamp } = fb.fsMod;
    const ref = doc(fb.db, 'publicProfiles', user.uid);
    const path = `publicProfiles/${user.uid}`;
    const money = Math.max(0, Math.min(999999999, Math.floor(save.money || 0)));
    const mission = Math.max(0, Math.min(50, Math.floor(save.mission || 0)));
    const fares = Math.max(0, Math.min(100000, Math.floor(save.fares || 0)));
    try {
      const snap = isNewDoc ? { exists: () => false } : await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          uid: user.uid,
          displayName: profile.displayName,
          avatarColor: profile.avatarColor,
          money, mission, fares,
          joinedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          displayName: profile.displayName,
          avatarColor: profile.avatarColor,
          money, mission, fares,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, Op.WRITE, path);
    }
  }

  async function saveCloudAccount(force = false) {
    if (!fb || !user || !profile) return;
    const sd = buildSaveSnapshot();
    const sig = `${profile.displayName}|${profile.avatarColor}|${sd.money}|${sd.mission}|${sd.fares}|${sd.who}|${sd.partner}|${sd.biz.length}|${sd.jumps.length}`;
    if (!force && sig === lastSavedSig) return;
    lastSavedSig = sig;
    const { doc, updateDoc, serverTimestamp } = fb.fsMod;
    try {
      await updateDoc(doc(fb.db, 'players', user.uid), {
        displayName: profile.displayName,
        email: (user.email || profile.email || '').slice(0, 120),
        avatarColor: profile.avatarColor,
        money: sd.money,
        mission: sd.mission,
        fares: sd.fares,
        who: sd.who,
        partner: sd.partner,
        saveData: sd,
        updatedAt: serverTimestamp(),
      });
      await syncPublicProfile(false);
    } catch (err) {
      handleFirestoreError(err, Op.UPDATE, `players/${user.uid}`);
    }
  }

  function scheduleCloudSave() {
    if (!user || !profile) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { saveCloudAccount(false); }, SAVE_DEBOUNCE_MS);
  }

  async function updateAccountIdentity(rawName, rawColor) {
    if (!user || !profile) return;
    const nextName = cleanName(rawName);
    const nextCol = validHex(rawColor);
    profile.displayName = nextName;
    profile.avatarColor = nextCol;
    try { localStorage.setItem('gtaim6-mp-name', nextName); } catch {}
    await saveCloudAccount(true);
    await pushPresence(true);
    renderLoginBox();
    banner('Profile Saved', `${nextName} updated`, nextCol, 1.8);
  }

  /* ---------- Live Presence Push & Pull ---------- */
  async function pushPresence(force = false, bubbleText = null) {
    if (!fb || !user || !profile) return;
    const now = Date.now();
    const x = Math.round(clamp(P.x || 0, -1199, 1199) * 10) / 10;
    const y = Math.round(clamp(P.y || 0, -19, 349) * 10) / 10;
    const z = Math.round(clamp(P.z || 0, -1199, 1199) * 10) / 10;
    const yaw = Math.round(clamp(P.yaw || 0, -19, 19) * 100) / 100;
    const inCar = !!P.car;
    const inBed = !!(typeof me15 !== 'undefined' && me15 && me15.spec && me15.spec.mode === 'cuddle');
    const inH = typeof inHouse === 'function' ? !!inHouse() : false;
    const spd = inCar && typeof speedOf === 'function' ? Math.round(clamp(Math.abs(speedOf(P.car)), 0, 140)) : Math.round(clamp(Math.hypot(move.vx || 0, move.vz || 0), 0, 12));
    const carType = inCar && P.car.def && P.car.def.name ? String(P.car.def.name).slice(0, 24) : '';
    const hp = Math.round(clamp(P.hp || 100, 0, 200));

    const moved = Math.hypot(x - lastSentPos.x, z - lastSentPos.z) > 1.2 || Math.abs(y - lastSentPos.y) > 0.6;
    const turned = Math.abs(yaw - lastSentPos.yaw) > 0.45;
    const stateChanged = inCar !== lastSentPos.car || inBed !== lastSentPos.bed || inH !== lastSentPos.house;
    const idleDue = (now - lastPresenceAt) > HEARTBEAT_MS;

    if (!force && bubbleText === null && (now - lastPresenceAt) < PRESENCE_INTERVAL_MS) return;
    if (!force && bubbleText === null && !moved && !turned && !stateChanged && !idleDue) return;

    lastPresenceAt = now;
    lastSentPos = { x, y, z, yaw, car: inCar, bed: inBed, house: inH };

    const { doc, setDoc, serverTimestamp } = fb.fsMod;
    const payload = {
      uid: user.uid,
      displayName: profile.displayName,
      avatarColor: profile.avatarColor,
      x, y, z, yaw, speed: spd, hp,
      inCar, inBed, inHouse: inH,
      carType,
      online: true,
      activeBubble: bubbleText !== null ? cleanText(bubbleText) : '',
      bubbleNonce: bubbleText !== null ? (++bubbleNonce) : bubbleNonce,
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(fb.db, 'presence', user.uid), payload);
    } catch (err) {
      handleFirestoreError(err, Op.WRITE, `presence/${user.uid}`);
    }
  }

  async function markOffline() {
    if (!fb || !user || !profile) return;
    const { doc, updateDoc, serverTimestamp } = fb.fsMod;
    try {
      await updateDoc(doc(fb.db, 'presence', user.uid), {
        online: false,
        updatedAt: serverTimestamp(),
      });
    } catch {}
  }

  function detachListeners() {
    for (const u of unsubs) { try { u(); } catch {} }
    unsubs = [];
    initMsgLoaded = false;
  }

  function attachListeners(uid) {
    detachListeners();
    const { collection, query, where, limit, onSnapshot } = fb.fsMod;

    // 1. Live online presence
    const qPres = query(collection(fb.db, 'presence'), where('online', '==', true), limit(25));
    unsubs.push(onSnapshot(qPres, snap => {
      const seen = new Set();
      const now = Date.now();
      snap.forEach(d => {
        const data = d.data();
        const pid = d.id;
        if (!data || pid === uid) return;
        const age = tsMs(data.updatedAt);
        if (age && (now - age) > STALE_MS) return;
        seen.add(pid);
        upsertRemotePlayer(pid, data);
      });
      for (const pid of [...presenceMap.keys()]) {
        if (!seen.has(pid)) removeRemotePlayer(pid);
      }
      updateHudPill();
      renderLoginBox();
      if (mpOpen && activeTab === 'players') renderMPPhone();
    }, err => handleFirestoreError(err, Op.LIST, 'presence')));

    // 2. Public player directory
    const qRoster = query(collection(fb.db, 'publicProfiles'), where('money', '>=', 0), limit(50));
    unsubs.push(onSnapshot(qRoster, snap => {
      rosterMap.clear();
      snap.forEach(d => rosterMap.set(d.id, d.data()));
      if (mpOpen && activeTab === 'players') renderMPPhone();
    }, err => handleFirestoreError(err, Op.LIST, 'publicProfiles')));

    // 3. Live phone messages (citywide + direct received + direct sent)
    const ingestMessages = snap => {
      let hadNew = false;
      snap.docChanges().forEach(ch => {
        if (ch.type !== 'added' && ch.type !== 'modified') return;
        const d = ch.doc.data();
        const id = ch.doc.id;
        if (!d) return;
        const isFresh = initMsgLoaded && !msgMap.has(id);
        msgMap.set(id, { id, ...d });
        if (isFresh && !seenBubbles.has(id)) {
          seenBubbles.add(id);
          hadNew = true;
          const fromMe = d.senderUid === uid;
          if (!fromMe && !mpOpen) unreadChat++;
          if (d.kind === 'call' && !fromMe) {
            try { Audio_.tone(660, 0.25, 0.16, 'sine'); setTimeout(() => Audio_.tone(880, 0.35, 0.16, 'sine'), 260); } catch {}
          }
          showBigBubble({
            senderUid: d.senderUid,
            senderName: d.senderName,
            senderColor: d.senderColor,
            text: d.text,
            kind: d.kind,
            recipientName: d.recipientName,
          });
        } else if (!initMsgLoaded) {
          seenBubbles.add(id);
        }
      });
      if (!initMsgLoaded) {
        initMsgLoaded = true;
      } else if (hadNew) {
        updateHudPill();
      }
      if (mpOpen && activeTab === 'chat') renderMPPhone();
    };

    const qAll = query(collection(fb.db, 'messages'), where('recipientUid', '==', 'all'), limit(50));
    const qIn = query(collection(fb.db, 'messages'), where('recipientUid', '==', uid), limit(30));
    const qOut = query(collection(fb.db, 'messages'), where('senderUid', '==', uid), limit(30));
    unsubs.push(onSnapshot(qAll, ingestMessages, err => handleFirestoreError(err, Op.LIST, 'messages')));
    unsubs.push(onSnapshot(qIn, ingestMessages, err => handleFirestoreError(err, Op.LIST, 'messages')));
    unsubs.push(onSnapshot(qOut, ingestMessages, err => handleFirestoreError(err, Op.LIST, 'messages')));
  }

  function upsertRemotePlayer(uid, data) {
    let e = presenceMap.get(uid);
    const colInt = hexToInt(data.avatarColor);
    const colHex = validHex(data.avatarColor);
    const name = cleanName(data.displayName);
    if (!e) {
      const mesh = person(colInt, 0x1b2230, 0x12141a);
      mesh.userData.mpUid = uid;
      mesh.position.set(data.x || 0, data.y || 0, data.z || 0);
      scene.add(mesh);
      const tag = makeTagSprite(name, colHex, data.inCar ? 'DRIVING' : data.inBed ? 'RESTING' : '');
      tag.position.set(data.x || 0, (data.y || 0) + 2.35, data.z || 0);
      scene.add(tag);
      e = {
        uid, data, mesh, tag, bubble: null, bubbleT: 0,
        lastBubbleNonce: data.bubbleNonce || 0,
        rx: data.x || 0, ry: data.y || 0, rz: data.z || 0, ryaw: data.yaw || 0,
        phase: 0, seenLocalAt: Date.now(), lastName: name, lastCol: colHex, lastState: '',
      };
      presenceMap.set(uid, e);
    } else {
      const prevState = e.lastState;
      const nextState = data.inCar ? 'DRIVING' : data.inBed ? 'RESTING' : '';
      e.data = data;
      e.gotAt = performance.now();
      e.seenLocalAt = Date.now();
      if (name !== e.lastName || colHex !== e.lastCol || nextState !== prevState) {
        disposeSprite(e.tag);
        e.tag = makeTagSprite(name, colHex, nextState);
        scene.add(e.tag);
        e.lastName = name;
        e.lastCol = colHex;
        e.lastState = nextState;
      }
      if (data.activeBubble && data.bubbleNonce && data.bubbleNonce !== e.lastBubbleNonce) {
        e.lastBubbleNonce = data.bubbleNonce;
        setWorldBubble(e, name, data.activeBubble, colHex);
      }
    }
  }

  function setWorldBubble(e, name, text, color) {
    disposeSprite(e.bubble);
    e.bubble = makeBubbleSprite(name, text, color);
    e.bubbleT = 9.5;
    scene.add(e.bubble);
  }

  /* ---------- Sending Messages & Calls ---------- */
  async function sendChatMessage(rawText, recUid = 'all', recName = 'All Players', kind = 'chat') {
    if (!fb || !user || !profile) {
      banner('Sign in', 'Sign in on the title screen to chat with live players.', '#ffb347', 2.4);
      return false;
    }
    const text = cleanText(rawText);
    if (!text) return false;
    const { doc, setDoc, serverTimestamp } = fb.fsMod;
    const id = `m_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const toUid = recUid === 'all' ? 'all' : safeId(recUid);
    const actualKind = kind || (toUid === 'all' ? 'chat' : 'dm');
    const payload = {
      senderUid: user.uid,
      senderName: profile.displayName,
      senderColor: profile.avatarColor,
      recipientUid: toUid,
      recipientName: String(recName || 'All Players').slice(0, 24),
      kind: actualKind,
      text,
      x: Math.round(clamp(P.x || 0, -1199, 1199) * 10) / 10,
      z: Math.round(clamp(P.z || 0, -1199, 1199) * 10) / 10,
      createdAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(fb.db, 'messages', id), payload);
      if (actualKind !== 'join') {
        await pushPresence(true, text);
      }
      // Show your own big bubble immediately if listener hasn't fired yet
      if (!seenBubbles.has(id)) {
        seenBubbles.add(id);
        showBigBubble({
          senderUid: user.uid,
          senderName: profile.displayName,
          senderColor: profile.avatarColor,
          text,
          kind: actualKind,
          recipientName: payload.recipientName,
        });
      }
      return true;
    } catch (err) {
      handleFirestoreError(err, Op.CREATE, `messages/${id}`);
      return false;
    }
  }

  /* ---------- Live Phone Modal UI ---------- */
  function openMPPhone(tab = 'chat') {
    if (state === 'phone' && typeof closePhone === 'function') closePhone();
    activeTab = tab;
    mpOpen = true;
    unreadChat = 0;
    updateHudPill();
    if (document.pointerLockElement) document.exitPointerLock();
    phoneModal.classList.add('on');
    renderMPPhone();
    if (tab === 'chat' && chatInputEl) setTimeout(() => chatInputEl.focus(), 40);
  }

  function closeMPPhone() {
    mpOpen = false;
    phoneModal.classList.remove('on');
    if (state === 'play') lock();
  }

  function renderMPPhone() {
    if (!mpOpen) return;
    tabChat.classList.toggle('active', activeTab === 'chat');
    tabPlayers.classList.toggle('active', activeTab === 'players');
    tabPlayers.textContent = `Players (${countOnlinePlayers()})`;
    phoneBody.textContent = '';

    if (!user || !profile) {
      const msg = document.createElement('p');
      msg.style.color = '#d7dee8';
      msg.style.fontSize = '17px';
      msg.textContent = 'Sign in with Google on the title screen to unlock live multiplayer chat, calls, and player map tracking.';
      const btn = document.createElement('button');
      btn.className = 'main';
      btn.textContent = 'Sign in with Google';
      btn.onclick = () => signInGoogle('');
      phoneBody.append(msg, btn);
      return;
    }

    if (activeTab === 'chat') {
      const log = document.createElement('div');
      log.className = 'mp-chat-log';
      const sorted = [...msgMap.values()].sort((a, b) => tsMs(a.createdAt) - tsMs(b.createdAt)).slice(-45);
      if (!sorted.length) {
        const empty = document.createElement('div');
        empty.style.color = '#9aa7ba';
        empty.style.textAlign = 'center';
        empty.style.padding = '28px 8px';
        empty.textContent = 'No messages yet. Say hello to everyone in Saltline!';
        log.appendChild(empty);
      } else {
        for (const m of sorted) {
          const card = document.createElement('div');
          const mine = m.senderUid === user.uid;
          card.className = 'mp-msg ' + (m.kind === 'call' ? 'call' : m.kind === 'join' ? 'join' : mine ? 'mine' : 'other');
          card.style.borderLeftColor = validHex(m.senderColor);

          const meta = document.createElement('div');
          meta.className = 'mp-msg-meta';
          const who = document.createElement('b');
          who.textContent = cleanName(m.senderName);
          who.style.color = validHex(m.senderColor);
          const tag = document.createElement('span');
          const scope = m.kind === 'dm' ? `DM → ${m.recipientName || 'player'}` : m.kind === 'call' ? `CALL → ${m.recipientName || 'player'}` : m.kind === 'join' ? 'JOINED' : 'ALL';
          tag.textContent = `${scope} · ${fmtAgo(tsMs(m.createdAt))}`;
          meta.append(who, tag);

          const txt = document.createElement('div');
          txt.className = 'mp-msg-text';
          txt.textContent = cleanText(m.text);
          card.append(meta, txt);
          log.appendChild(card);
        }
      }
      phoneBody.appendChild(log);
      log.scrollTop = log.scrollHeight;

      const comp = document.createElement('div');
      comp.className = 'mp-compose';

      const sel = document.createElement('select');
      const optAll = document.createElement('option');
      optAll.value = 'all';
      optAll.textContent = 'Send to: All Players (Citywide)';
      sel.appendChild(optAll);
      for (const [pid, e] of presenceMap) {
        if (pid === user.uid) continue;
        const o = document.createElement('option');
        o.value = pid;
        o.textContent = `Direct to: ${cleanName(e.data.displayName)} (Online)`;
        sel.appendChild(o);
      }
      sel.value = (dmTarget.uid === 'all' || presenceMap.has(dmTarget.uid)) ? dmTarget.uid : 'all';
      sel.onchange = () => {
        if (sel.value === 'all') dmTarget = { uid: 'all', name: 'All Players' };
        else {
          const e = presenceMap.get(sel.value);
          dmTarget = { uid: sel.value, name: e ? cleanName(e.data.displayName) : 'Player' };
        }
      };

      const sendRow = document.createElement('div');
      sendRow.className = 'mp-send-row';
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.maxLength = 160;
      inp.placeholder = 'Type a message for the big bubble box...';
      chatInputEl = inp;
      const sendBtn = document.createElement('button');
      sendBtn.className = 'main';
      sendBtn.textContent = 'Send';
      const doSend = async () => {
        const val = inp.value;
        if (!val.trim()) return;
        inp.value = '';
        await sendChatMessage(val, dmTarget.uid, dmTarget.name, dmTarget.uid === 'all' ? 'chat' : 'dm');
        inp.focus();
      };
      sendBtn.onclick = doSend;
      inp.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.key === 'Enter') { e.preventDefault(); doSend(); }
        else if (e.key === 'Escape') closeMPPhone();
      });
      sendRow.append(inp, sendBtn);

      const quickRow = document.createElement('div');
      quickRow.className = 'mp-quick-row';
      for (const q of ['Meet at the beach!', 'Pick me up!', 'Come to my house!', 'Who is online?']) {
        const qb = document.createElement('button');
        qb.type = 'button';
        qb.textContent = q;
        qb.onclick = () => sendChatMessage(q, dmTarget.uid, dmTarget.name, dmTarget.uid === 'all' ? 'chat' : 'dm');
        quickRow.appendChild(qb);
      }

      comp.append(sel, sendRow, quickRow);
      phoneBody.appendChild(comp);
      return;
    }

    // Players Tab
    const roster = document.createElement('div');
    roster.className = 'mp-roster';

    const entries = [];
    const seen = new Set();
    for (const [pid, e] of presenceMap) {
      if (pid === user.uid) continue;
      seen.add(pid);
      const rp = rosterMap.get(pid) || {};
      entries.push({
        uid: pid,
        name: cleanName(e.data.displayName || rp.displayName),
        color: validHex(e.data.avatarColor || rp.avatarColor),
        online: true,
        x: e.data.x, z: e.data.z,
        inCar: e.data.inCar, inBed: e.data.inBed,
        money: rp.money || 0, mission: rp.mission || 0,
      });
    }
    for (const [pid, rp] of rosterMap) {
      if (seen.has(pid) || pid === user.uid) continue;
      entries.push({
        uid: pid,
        name: cleanName(rp.displayName),
        color: validHex(rp.avatarColor),
        online: false,
        money: rp.money || 0, mission: rp.mission || 0,
      });
    }

    // Self card at top
    const selfCard = document.createElement('div');
    selfCard.className = 'mp-player-card';
    selfCard.style.borderColor = profile.avatarColor + '88';
    const sav = document.createElement('div');
    sav.className = 'mp-avatar';
    sav.style.cssText = `width:38px;height:38px;border-radius:10px;display:grid;place-items:center;font:900 18px var(--fd);color:#0d0f16;background:${profile.avatarColor}`;
    sav.textContent = profile.displayName.slice(0, 1).toUpperCase();
    const sinfo = document.createElement('div');
    sinfo.className = 'mp-player-info';
    const snm = document.createElement('div');
    snm.className = 'mp-player-name';
    snm.textContent = `${profile.displayName} (You)`;
    const ssub = document.createElement('div');
    ssub.className = 'mp-player-sub';
    ssub.textContent = `ONLINE · $${(save.money || 0).toLocaleString()} · ${save.mission || 0} jobs`;
    sinfo.append(snm, ssub);
    selfCard.append(sav, sinfo);
    roster.appendChild(selfCard);

    if (!entries.length) {
      const em = document.createElement('p');
      em.style.color = '#9aa7ba';
      em.style.textAlign = 'center';
      em.textContent = 'No other players have signed in yet. Share your link to play together!';
      roster.appendChild(em);
    }

    for (const p of entries) {
      const card = document.createElement('div');
      card.className = 'mp-player-card';
      const av = document.createElement('div');
      av.style.cssText = `width:38px;height:38px;border-radius:10px;display:grid;place-items:center;font:900 18px var(--fd);color:#0d0f16;flex:none;background:${p.color};opacity:${p.online ? 1 : 0.45}`;
      av.textContent = p.name.slice(0, 1).toUpperCase();
      const info = document.createElement('div');
      info.className = 'mp-player-info';
      const nm = document.createElement('div');
      nm.className = 'mp-player-name';
      nm.textContent = p.name;
      const dist = p.online ? ` · ${Math.round(Math.hypot((p.x || 0) - P.x, (p.z || 0) - P.z))}m` : '';
      const status = p.online ? (p.inCar ? 'ONLINE (DRIVING)' : p.inBed ? 'ONLINE (RESTING)' : 'ONLINE') : 'OFFLINE';
      const sub = document.createElement('div');
      sub.className = 'mp-player-sub';
      sub.textContent = `${status}${dist} · $${(p.money || 0).toLocaleString()} · ${p.mission || 0} jobs`;
      info.append(nm, sub);
      card.append(av, info);

      if (p.online) {
        const acts = document.createElement('div');
        acts.className = 'mp-player-actions';
        const locB = document.createElement('button');
        locB.textContent = 'Locate';
        locB.onclick = () => {
          waypoint.on = true;
          waypoint.x = p.x || 0;
          waypoint.z = p.z || 0;
          closeMPPhone();
          banner('Waypoint Set', `Tracking ${p.name} on the map`, p.color, 2.2);
        };
        const dmB = document.createElement('button');
        dmB.textContent = 'DM';
        dmB.onclick = () => {
          dmTarget = { uid: p.uid, name: p.name };
          activeTab = 'chat';
          renderMPPhone();
        };
        const callB = document.createElement('button');
        callB.className = 'main';
        callB.textContent = 'Call';
        callB.onclick = async () => {
          await sendChatMessage(`${profile.displayName} is calling ${p.name}! Answer on the phone.`, p.uid, p.name, 'call');
          banner('Calling', `Ringing ${p.name}...`, '#ffb347', 2.0);
        };
        acts.append(locB, dmB, callB);
        card.appendChild(acts);
      }
      roster.appendChild(card);
    }
    phoneBody.appendChild(roster);
  }

  /* ---------- Hook existing Phone, Map, and Game Loop ---------- */
  const _openPhoneMP = openPhone;
  openPhone = () => {
    _openPhoneMP();
    if (state !== 'phone') return;
    const list = $('phonelist');
    if (list) {
      const b = document.createElement('button');
      b.className = 'main';
      b.textContent = user
        ? `Live Chat & Players (${countOnlinePlayers()} online)`
        : 'Online Chat & Sign in';
      b.onclick = () => openMPPhone('chat');
      list.insertBefore(b, list.children[1] || list.firstChild);
    }
  };

  /* Draw live multiplayer users + name labels on BOTH minimap and big map */
  const _drawMapMP = drawMap;
  drawMap = (g, size, view, cx, cz, rot, clampR) => {
    _drawMapMP(g, size, view, cx, cz, rot, clampR);
    if (!presenceMap.size) return;
    const s = size / view;
    const cos = Math.cos(rot), sin = Math.sin(rot);
    const to = (x, z) => {
      const dx = (x - cx) * s, dz = (z - cz) * s;
      return [dx * cos - dz * sin, dx * sin + dz * cos];
    };
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 220);
    for (const [, e] of presenceMap) {
      if (!e.data || !e.data.online) continue;
      let [x, y] = to(e.rx, e.rz);
      const d = Math.hypot(x, y);
      let clamped = false;
      if (clampR && d > clampR) {
        x *= clampR / d; y *= clampR / d;
        clamped = true;
      }
      const px = size / 2 + x;
      const py = size / 2 + y;
      const col = validHex(e.data.avatarColor);
      const r = size >= 600 ? 13 : 9;

      g.beginPath();
      g.arc(px, py, r + 4 + pulse * 4, 0, Math.PI * 2);
      g.strokeStyle = col;
      g.lineWidth = size >= 600 ? 3 : 2;
      g.stroke();

      g.beginPath();
      g.arc(px, py, r, 0, Math.PI * 2);
      g.fillStyle = col;
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = '#000';
      g.stroke();

      if (!clamped || size >= 600) {
        const lbl = cleanName(e.data.displayName).toUpperCase();
        g.font = `900 ${size >= 600 ? 22 : 16}px "Barlow Condensed", sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'bottom';
        g.lineWidth = 4;
        g.strokeStyle = '#000';
        g.strokeText(lbl, px, py - r - 4);
        g.fillStyle = '#fff';
        g.fillText(lbl, px, py - r - 4);
      }
    }
    g.restore();
  };

  /* Intercept Start/Continue to pop out the menu, fade the title screen away, and launch the corner-angle + panoramic intro cinematic */
  const goBtn = $('go');
  const origGoHandler = goBtn ? goBtn.onclick : null;
  function launchWithCinematic() {
    if (launchBusy) return;
    launchBusy = true;
    const tEl = $('title');
    loginWrap.classList.add('pop-out');
    titleAccBtn.classList.remove('on');
    if (tEl) tEl.classList.add('mp-fadeout');
    setTimeout(() => {
      loginWrap.classList.remove('on', 'pop-out');
      if (tEl) tEl.classList.remove('mp-fadeout');
      launchBusy = false;
      if (origGoHandler) origGoHandler();
      else { Audio_.init(); state = 'play'; show(null); lock(); }
      /* every start begins on the path in front of your home, facing the street */
      try {
        if (typeof HM !== 'undefined' && HM.lot && !M && !P.car && !INNER.on) {
          P.x = HM.cx; P.z = HM.lot.z0 - 3; P.y = 0; P.yaw = Math.PI; P.vy = 0;
          if (P.mesh) { P.mesh.position.set(P.x, 0, P.z); P.mesh.rotation.set(0, P.yaw, 0); }
          camYaw = P.yaw;
        }
      } catch (e) { console.error('start at home', e); }
      startIntroCine();
      if (user && profile) {
        setTimeout(() => {
          sendChatMessage(`${profile.displayName} entered Port Calder!`, 'all', 'All Players', 'join');
          pushPresence(true);
        }, 700);
      }
    }, 520);
  }
  if (goBtn) {
    goBtn.onclick = e => {
      if (e) e.preventDefault();
      try { Audio_.init(); if (Audio_.ctx && Audio_.ctx.state === 'suspended') Audio_.ctx.resume(); } catch (e2) {}
      launchWithCinematic();
    };
  }

  /* Starting cinematic camera: one slow pan from over the city down to you at home */
  const _cineDirVec = new T.Vector3();
  const _cineFromVec = new T.Vector3();
  function clampCineShot(cx, cy, cz, lx, ly, lz) {
    if (typeof rayWorld !== 'function') return [cx, cy, cz];
    const vx = cx - lx, vy = cy - ly, vz = cz - lz;
    const len = Math.hypot(vx, vy, vz);
    if (len < 0.5) return [cx, cy, cz];
    _cineFromVec.set(lx, ly, lz);
    _cineDirVec.set(vx / len, vy / len, vz / len);
    const hit = rayWorld(_cineFromVec, _cineDirVec, len + 1.2);
    if (hit < len - 0.6) {
      /* Gently pull forward and lift slightly over fences/buildings so view stays completely unobstructed */
      const safeD = Math.max(4.4, hit - 1.5);
      const scale = safeD / len;
      const nx = lx + vx * scale;
      const nz = lz + vz * scale;
      const ny = Math.max(ly + 1.8, cy + (len - safeD) * 0.25);
      return [nx, ny, nz];
    }
    return [cx, cy, cz];
  }

  const _updateCameraMP = updateCamera;
  updateCamera = dt => {
    _updateCameraMP(dt);
    if (!introCine || state !== 'play') return;
    /* where the gameplay camera sits this frame: the opening ends by jumping back to it */
    playCam.copy(camera.position); camera.getWorldDirection(playFwd); playLook.copy(camera.position).addScaledVector(playFwd, 20);
    introCine.t += dt;
    const t = introCine.t - ROOF;
    const px = P.x || 0, py = P.y || 0, pz = P.z || 0;
    const fy = P.yaw || 0;

    /* the opening, about eleven seconds, in shots:
         1. across the street at eye level, the GTAIM6 logo comes up over your house
         2. low along the flower beds by the front path
         3. round the boat on its trailer
         4. the snowman and the reindeer in the front yard
         5. in front of you, pushing in to your face: "Ok, now what?"
         6. the camera jumps back to where it sits in play, and the game begins */
    if (!introCine.angles) { introCine.angles = [fy]; introCine.dur = INTRO_DUR; }
    if (introCine.t >= introCine.dur) { endIntroCine(); return; }
    window.__introProg = introCine.t / introCine.dur;
    /* 0. the dark roof of your house fills the screen and holds for 3 seconds under the GTAIM6 logo */
    if (introCine.t < ROOF) {
      const rx = typeof HM !== 'undefined' ? (HM.x0 + HM.x1) / 2 : px, rz = typeof HM !== 'undefined' ? (HM.z0 + HM.z1) / 2 : pz, top = typeof HM !== 'undefined' ? HM.H2 : 8;
      const a = performance.now() / 9000, k = introCine.t / ROOF;
      if (introCine.shotIdx !== -2) { introCine.shotIdx = -2; }
      cineLogo.classList.add('on', 'roof'); cineCap.classList.remove('on'); cineCard.classList.remove('on'); hideBubble();
      camera.position.set(rx + Math.cos(a) * .6, top + 6.5 - k * .8, rz + Math.sin(a) * .6); camera.lookAt(rx, top, rz);
      return;
    }
    cineLogo.classList.remove('roof');
    const hx = typeof HM !== 'undefined' ? HM.cx : px, hz = typeof HM !== 'undefined' ? HM.cz : pz;
    const fz0 = typeof HM !== 'undefined' && HM.lot ? HM.lot.z0 : pz + 3, hz0 = typeof HM !== 'undefined' ? HM.z0 : hz - 9, hx0 = typeof HM !== 'undefined' ? HM.x0 : hx - 9;
    const sm_ = k => k * k * (3 - 2 * k), seg = (a, b) => clamp((t - a) / (b - a), 0, 1);
    /* the shots, in seconds after the roof:
         0. a crane shot dropping out of the sky over Calder Hills down to your street
         1. low and fast along the street, past the parked cars
         2. along the flower beds to the front door   3. round the boat   4. the snowman and the reindeer
         5. pushing in to your face: "Ok, now what?"   6. back to where the camera sits in play */
    const SH = [0, 2.8, 4.8, 6.4, 8.0, 9.6, 11.4, INTRO_DUR - ROOF];
    let shot = SH.findIndex((s, i) => t >= s && t < SH[i + 1]); if (shot < 0) shot = 6;
    let cx, cy, cz, lx, ly, lz;
    const faceX = px + Math.sin(fy) * 1, faceZ = pz + Math.cos(fy) * 1;
    if (shot === 0) {                           /* out of the sky, down to the street */
      const k = sm_(seg(0, 2.8)), a = lerp(-.9, -.35, k);
      cx = hx + Math.sin(a) * lerp(46, 18, k); cy = lerp(34, 4.5, k); cz = fz0 - Math.cos(a) * lerp(46, 18, k);
      lx = hx; ly = lerp(0, 3.6, k); lz = hz;
    } else if (shot === 1) {                    /* low and fast along the street */
      const k = sm_(seg(2.8, 4.8));
      cx = hx + lerp(-30, 4, k); cy = .9 + Math.sin(k * Math.PI) * .3; cz = fz0 - 9.5;
      lx = cx + 8; ly = 1.3; lz = fz0 - 3;
    } else if (shot === 2) {                    /* low along the flower beds toward the front door */
      const k = sm_(seg(4.8, 6.4)), bz = (fz0 + hz0) / 2;
      cx = hx + 3.6; cy = .75; cz = lerp(fz0 + 1.5, hz0 - 3.5, k);
      lx = hx + 2.6; ly = .3; lz = lerp(bz, hz0 - .5, k);
    } else if (shot === 3) {                    /* round the boat on its trailer */
      const k = sm_(seg(6.4, 8.0)), bx = hx0 - 7.5, bz = hz + 1, a = lerp(-2.2, -.9, k);
      cx = bx + Math.sin(a) * 7; cy = 2.6; cz = bz + Math.cos(a) * 7;
      lx = bx; ly = 1.7; lz = bz;
    } else if (shot === 4) {                    /* the snowman and the reindeer */
      const k = sm_(seg(8.0, 9.6));
      cx = hx + lerp(-9, -2, k); cy = 1.5; cz = fz0 + 2.2;
      lx = hx + lerp(-4, 3, k); ly = 1.1; lz = fz0 + 7.4;
    } else if (shot === 5) {                    /* in front of you, pushing in to your face */
      const k = sm_(seg(9.6, 11.2)), d = lerp(7, 1.35, k);
      cx = px + Math.sin(fy) * d; cy = py + lerp(1.9, 1.78, k); cz = pz + Math.cos(fy) * d;
      lx = px; ly = py + 1.78; lz = pz;
      if (t > 10.5) showBubble(px, py + 2.1, pz); else hideBubble();
    } else {                                    /* the camera jumps back to where it sits in play */
      hideBubble();
      const k = seg(11.4, INTRO_DUR - ROOF), e = 1 - Math.pow(1 - k, 3) + Math.sin(k * Math.PI) * .08;
      const fx = px + Math.sin(fy) * 1.35, fzz = pz + Math.cos(fy) * 1.35;
      cx = lerp(fx, playCam.x, e); cy = lerp(py + 1.78, playCam.y, e); cz = lerp(fzz, playCam.z, e);
      lx = lerp(px, playLook.x, e); ly = lerp(py + 1.78, playLook.y, e); lz = lerp(pz, playLook.z, e);
    }
    void faceX; void faceZ;
    if (introCine.shotIdx !== shot) { const was = introCine.shotIdx; introCine.shotIdx = shot; if (shot > 0 || was === -2) { triggerCutFlash(); introMusic.whoosh(shot === 6 ? 1.4 : .7); } }
    cineLogo.classList.remove('on');   /* the logo shows once, over the roof */
    cineCap.classList.toggle('on', t > 1.2 && t < 4.4);
    cineCard.classList.toggle('on', t > 8.1 && t < 9.5);

    const [sx, sy, sz] = clampCineShot(cx, cy, cz, lx, ly, lz);
    camera.position.set(sx, sy, sz);
    camera.lookAt(lx, ly, lz);
  };

  /* Quick Enter key to open live phone chat while playing on desktop */
  window.addEventListener('keydown', e => {
    if (introCine && (e.key === ' ' || e.key === 'Escape' || e.key === 'Enter')) {
      e.preventDefault();
      endIntroCine();
      return;
    }
    if (mpOpen && e.key === 'Escape') { e.preventDefault(); closeMPPhone(); return; }
    if (e.key === 'Enter' && state === 'play' && !mpOpen && !(document.activeElement && document.activeElement.matches && document.activeElement.matches('input, textarea, select')) && user) {
      e.preventDefault();
      openMPPhone('chat');
    }
  });

  window.addEventListener('pagehide', () => { markOffline(); saveCloudAccount(false); });
  window.addEventListener('beforeunload', () => { markOffline(); });

  /* Per-frame interpolation of live 3D avatars + throttled cloud sync */
  let tickSaveCheck = 0;
  const _tickMP = tick;
  tick = raw => {
    const dt = Math.min(0.05, Math.max(0.001, raw || 0.016));
    _tickMP(raw);
    syncTitleOverlay();

    // Smoothly interpolate all live remote player avatars & bubbles
    for (const [, e] of presenceMap) {
      if (!e.data) continue;
      const prevX = e.rx, prevZ = e.rz;
      const k = Math.min(1, dt * 6);
      /* positions arrive at most every 5 s, so keep a moving player moving along their heading until the next one */
      const ahead = Math.min(PRESENCE_INTERVAL_MS / 1000, (performance.now() - (e.gotAt || 0)) / 1000) * Math.min(40, e.data.speed || 0);
      e.rx = lerp(e.rx, (e.data.x || 0) + Math.sin(e.data.yaw || 0) * ahead, k);
      e.ry = lerp(e.ry, e.data.y || 0, k);
      e.rz = lerp(e.rz, (e.data.z || 0) + Math.cos(e.data.yaw || 0) * ahead, k);
      e.ryaw = e.ryaw + angDiff(e.data.yaw || 0, e.ryaw) * k;

      const moved = Math.hypot(e.rx - prevX, e.rz - prevZ) / dt;
      e.mesh.position.set(e.rx, e.ry, e.rz);
      if (e.data.inBed) {
        e.mesh.rotation.order = 'XYZ';
        e.mesh.rotation.set(-Math.PI / 2, e.ryaw, 0);
      } else {
        e.mesh.rotation.order = 'XYZ';
        e.mesh.rotation.set(0, e.ryaw, 0);
        e.phase += dt * moved * 1.4;
        animate({ mesh: e.mesh, phase: e.phase }, dt, e.data.inCar ? 0 : moved, false);
      }
      if (e.tag) e.tag.position.set(e.rx, e.ry + (e.data.inBed ? 1.5 : 2.35), e.rz);
      if (e.bubble) {
        e.bubbleT -= dt;
        e.bubble.position.set(e.rx, e.ry + (e.data.inBed ? 3.2 : 4.15), e.rz);
        if (e.bubbleT <= 0.6) e.bubble.material.opacity = Math.max(0, e.bubbleT / 0.6);
        if (e.bubbleT <= 0) { disposeSprite(e.bubble); e.bubble = null; }
      }
    }

    if (user && profile && (state === 'play' || state === 'down')) {
      pushPresence(false);
      tickSaveCheck += dt;
      if (tickSaveCheck >= 5) {
        tickSaveCheck = 0;
        scheduleCloudSave();
      }
    }
  };

  renderLoginBox();
  syncTitleOverlay();
  bootFirebase();

  window.__mp = {
    open: openMPPhone,
    close: closeMPPhone,
    get user() { return user ? { uid: user.uid, name: profile && profile.displayName } : null; },
    get onlineCount() { return countOnlinePlayers(); },
    sendBubble: (text, toUid = 'all') => sendChatMessage(text, toUid, toUid === 'all' ? 'All Players' : 'Player'),
  };
})();
