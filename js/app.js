(() => {
  'use strict';

  /* ==========================================================================
     Utilities & Configuration
     ========================================================================== */

  const $ = (id) => document.getElementById(id);
  const R = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const small = innerWidth < 700;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const setHidden = (el, hide) => {
    if (!el) return;
    el.classList.toggle('off', hide);
    el.hidden = hide;
  };

  const DEFAULT_WISH = 'May your home be full of laughter and light.';
  const SHARE_WISH =
    'Wishing you and your loved ones a joyful, bright, and blessed Happy New Year 2027! ✨';

  const WISHES = [
    DEFAULT_WISH,
    'Wishing you a sparkling Happy New Year 2027!',
    'May 2027 bring you endless joy, peace, and good health.',
    'Here is to bright mornings, warm memories, and happy days.',
    'May every new chapter of 2027 fill your heart with hope.',
    'Wishing you love, laughter, and golden moments all year long.',
    'May 2027 surprise you with reasons to smile every single day.',
    'Cheers to fresh beginnings, cherished friends, and big dreams!',
    'May good fortune and calm happiness follow you everywhere.',
    'Sending you warmth, blessings, and a truly unforgettable 2027.',
    'May this New Year shine as brightly as the stars tonight.',
    'Happy New Year! May 2027 be your happiest year yet.'
  ];

  const NEW_YEAR_WISH_CARDS = {
    health: 'May 2027 bless you with glowing health, calm mornings, and heartfelt laughter.',
    love: 'May your home stay filled with warmth, kindness, and the people you cherish most.',
    success: 'May every dream you carry into 2027 bloom into joyful moments and proud wins.'
  };

  const TRACKS = {
    phonk: 'assets/audio/phonk.mp3',
    midnight: 'assets/audio/midnight-sky.mp3',
    fairyGarden: 'assets/audio/fairy-garden.mp3',
    newyear: 'assets/audio/music.mp3',
    hiphop: 'assets/audio/hiphop.mp3',
    indian: 'assets/audio/india.mp3'
  };

  const TRACK_META = {
    newyear: { icon: '🎉', title: 'Happy New Year Song', mood: 'Vocal celebration & countdown', badge: 'Default' },
    phonk: { icon: '🔥', title: 'Phonk Motivation', mood: '808 cowbell drive' },
    midnight: { icon: '🌙', title: 'Midnight Sky', mood: 'Dreamy starry-night piano' },
    fairyGarden: { icon: '✨', title: 'Fairy Garden', mood: 'Sparkling bells & harp' },
    hiphop: { icon: '🎤', title: 'Hip-Hop Motivation', mood: 'Dark melodic trap beat' },
    indian: { icon: '🪔', title: 'Indian Celebration', mood: 'Festive modern groove' }
  };

  const TRACK_LABELS = Object.fromEntries(Object.entries(TRACK_META).map(([k, v]) => [k, v.title]));

  const AUTO_PLAYLIST = ['newyear', 'phonk', 'midnight', 'fairyGarden', 'hiphop', 'indian'];

  const SFX_FILES = {
    recordScratch: 'assets/audio/sfx/record-scratch.mp3',
    impactBoom: 'assets/audio/sfx/impact-boom.mp3',
    whoosh: 'assets/audio/sfx/whoosh.mp3'
  };

  const GOLD_PALETTE = ['#fff9d6', '#ffe46b', '#ffd026', '#f5b83d', '#ffffff'];
  const CELEBRATION_PALETTE = ['#fff6c4', '#ffd84d', '#ffc12e', '#f7e6a8', '#ffffff', '#ff9b54'];
  const SCREEN_ORDER = ['greet', 'memories'];
  const AUDIO_CONFIG = { greetingBoost: 1.12, surpriseBoost: 1.2, maxAutoVolume: 0.85 };

  let W = innerWidth;
  let H = innerHeight;
  let HW = 1;
  const HH = 5.8;

  let rawName = '';
  let displayName = '';
  let party = false;
  let activeScreen = 'intro';
  let autoTourActive = false;
  let storyRunning = false;
  let storyTimers = [];
  let wishAutoInterval = 0;
  let countIntensity = 1;
  let mx = 0;
  let my = 0;
  let timers = [];
  let surpriseTimers = [];
  let surpriseActive = false;
  let wishIdx = 0;
  let wishSwapTimer = null;
  let lastTrailAt = 0;
  let lastShake = 0;
  let lastTapAt = 0;
  let motionBound = false;
  let greetingReady = false;
  let manualTrackLock = false;
  let autoMix = true;
  let tourRunCount = 0;
  let countdownTimer = 0;
  let noteTimer = 0;

  const later = (fn, ms, bucket = timers) => {
    const id = setTimeout(() => {
      const idx = bucket.indexOf(id);
      if (idx !== -1) bucket.splice(idx, 1);
      fn();
    }, ms);
    bucket.push(id);
    return id;
  };

  const clearTimers = (bucket) => {
    bucket.forEach(clearTimeout);
    bucket.length = 0;
  };

  const buzz = (ms = 16) => {
    if (calm || !navigator.vibrate) return;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    try { navigator.vibrate(ms); } catch {}
  };

  const showNote = (text, ms = 3600) => {
    if (noteTimer) clearTimeout(noteTimer);
    $('note').textContent = text;
    if (ms > 0 && text) {
      noteTimer = setTimeout(() => {
        if ($('note').textContent === text) $('note').textContent = '';
        noteTimer = 0;
      }, ms);
    }
  };

  const setProgress = (pct) => {
    const bar = $('storyProgressBar');
    if (bar) bar.style.width = `${clamp(pct, 0, 100)}%`;
  };

  function formatName(input) {
    const cleaned = input.trim().replace(/\s+/g, ' ');
    if (!cleaned) return '';
    const isUniformCase = cleaned === cleaned.toLowerCase() || cleaned === cleaned.toUpperCase();
    const base = isUniformCase ? cleaned.toLowerCase() : cleaned;
    return base.replace(/(^|[\s'-])(\S)/g, (_, sep, ch) => sep + ch.toUpperCase());
  }

  /* ==========================================================================
     Audio Engine with Auto Mix Rotation
     ========================================================================== */

  const audio = {
    ctx: null,
    sfxGain: null,
    musicEl: null,
    currentTrack: 'newyear',
    musicBad: false,
    hasInteracted: false,
    musicStarted: false,
    musicStarting: false,
    musicGainScale: 1,
    fadeRaf: 0,
    userMuted: true,
    sfxCache: {}
  };

  function setupMusicElement() {
    if (audio.musicEl) return audio.musicEl;
    const el = new Audio();
    el.src = TRACKS[audio.currentTrack] || TRACKS.newyear;
    el.loop = !autoMix;
    el.preload = 'metadata';
    el.volume = 0;
    el.playsInline = true;
    el.addEventListener('ended', () => {
      if (autoMix && !audio.userMuted && audio.hasInteracted) {
        playNextTrack({ reason: 'ended', fadeOutMs: 0, fadeInMs: 850 });
      }
    });
    el.addEventListener('error', () => {
      audio.musicBad = true;
      audio.musicStarting = false;
      audio.musicStarted = false;
      cancelFade();
      updateMuteButton();
      if (!audio.userMuted) showNote('Music track unavailable. Sound effects remain active.');
    });
    audio.musicEl = el;
    return el;
  }

  function updateAutoMixButton() {
    const btn = $('autoMixBtn');
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(autoMix));
    btn.textContent = autoMix ? '🔁 Auto Mix: ON' : '🔂 Repeat: 1';
  }

  function toggleAutoMix() {
    autoMix = !autoMix;
    if (audio.musicEl) audio.musicEl.loop = !autoMix;
    updateAutoMixButton();
    showNote(autoMix ? 'Auto Mix ON — song changes automatically on repeat.' : 'Repeat 1 — current track loops continuously.', 2800);
  }

  function playNextTrack({ reason = 'next', fadeOutMs = 260, fadeInMs = 900 } = {}) {
    const idx = AUTO_PLAYLIST.indexOf(audio.currentTrack);
    const nextKey = AUTO_PLAYLIST[(idx + 1) % AUTO_PLAYLIST.length];
    manualTrackLock = false;
    switchTrack(nextKey, { auto: true, ignoreLock: true, fadeOutMs, fadeInMs });
    if (!audio.userMuted || reason === 'repeat') {
      showNote(`♫ Now playing: ${TRACK_LABELS[nextKey] || nextKey}`, 3200);
    }
    return nextKey;
  }

  function preloadEssentialSfx() {
    Object.keys(SFX_FILES).forEach((k) => {
      if (audio.sfxCache[k]) return;
      const a = new Audio();
      a.src = SFX_FILES[k];
      a.preload = 'auto';
      a.addEventListener('error', () => { a.bad = true; });
      audio.sfxCache[k] = a;
    });
  }

  function ensureAudioContext() {
    if (!audio.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audio.ctx = new Ctx();
      audio.sfxGain = audio.ctx.createGain();
      audio.sfxGain.gain.value = clamp(+$('ev').value, 0, 1);
      audio.sfxGain.connect(audio.ctx.destination);
    }
    if (audio.ctx.state === 'suspended') audio.ctx.resume().catch(() => {});
    return audio.ctx;
  }

  function cancelFade() {
    if (audio.fadeRaf) {
      cancelAnimationFrame(audio.fadeRaf);
      audio.fadeRaf = 0;
    }
  }

  function getDesiredMusicVolume() {
    if (audio.userMuted) return 0;
    return clamp(clamp(+$('mv').value, 0, 1) * audio.musicGainScale, 0, AUDIO_CONFIG.maxAutoVolume);
  }

  function fadeMusicTo(target, durationMs = 1000, onDone) {
    const el = audio.musicEl;
    if (!el || audio.musicBad) return;
    cancelFade();
    const clampedTarget = clamp(target, 0, 1);
    if (durationMs <= 0) {
      el.volume = clampedTarget;
      if (onDone) onDone();
      return;
    }
    const startVol = el.volume;
    const startAt = performance.now();
    const step = (now) => {
      const p = clamp((now - startAt) / durationMs, 0, 1);
      const eased = 1 - (1 - p) * (1 - p);
      el.volume = clamp(startVol + (clampedTarget - startVol) * eased, 0, 1);
      if (p < 1) audio.fadeRaf = requestAnimationFrame(step);
      else {
        audio.fadeRaf = 0;
        if (onDone) onDone();
      }
    };
    audio.fadeRaf = requestAnimationFrame(step);
  }

  function setMusicMoodScale(scale, fadeMs = 1200) {
    audio.musicGainScale = scale;
    if (!audio.musicStarted || audio.userMuted || !audio.musicEl || audio.musicEl.paused) return;
    fadeMusicTo(getDesiredMusicVolume(), fadeMs);
  }

  function buildSongPopupList() {
    const list = $('trackList');
    if (!list) return;
    list.textContent = '';
    const frag = document.createDocumentFragment();
    AUTO_PLAYLIST.forEach((key) => {
      const m = TRACK_META[key];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sp-item';
      btn.dataset.track = key;
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', 'false');

      const emoji = document.createElement('span');
      emoji.className = 'sp-emoji';
      emoji.setAttribute('aria-hidden', 'true');
      emoji.textContent = m.icon;

      const meta = document.createElement('span');
      meta.className = 'sp-meta';
      const name = document.createElement('span');
      name.className = 'sp-name';
      name.textContent = m.title;
      const mood = document.createElement('span');
      mood.className = 'sp-mood';
      mood.textContent = m.mood;
      meta.append(name, mood);

      btn.append(emoji, meta);
      if (m.badge) {
        const tag = document.createElement('span');
        tag.className = 'sp-tag';
        tag.textContent = m.badge;
        btn.appendChild(tag);
      } else {
        const eq = document.createElement('span');
        eq.className = 'eq-bars';
        eq.setAttribute('aria-hidden', 'true');
        eq.innerHTML = '<i></i><i></i><i></i>';
        eq.style.visibility = 'hidden';
        btn.appendChild(eq);
      }

      btn.addEventListener('click', () => {
        switchTrack(key, { auto: false });
        if (audio.userMuted) enableAudio({ fadeMs: 1100 });
        syncSongPopupUI();
      });
      frag.appendChild(btn);
    });
    list.appendChild(frag);
    syncSongPopupUI();
  }

  function syncSongPopupUI() {
    const key = audio.currentTrack;
    const m = TRACK_META[key] || TRACK_META.newyear;
    const playing = !audio.userMuted && audio.hasInteracted;
    if ($('nowPlayingTitle')) $('nowPlayingTitle').textContent = m.title;
    if ($('nowPlayingSub')) $('nowPlayingSub').textContent = playing ? `Now playing • ${m.mood}` : 'Tap Play Sound to start';
    const eqNow = document.querySelector('#spNow .eq-bars');
    if (eqNow) eqNow.classList.toggle('is-live', playing);
    const toggleBtn = $('audioToggle');
    if (toggleBtn) toggleBtn.classList.toggle('is-playing', playing);
    const eqMini = document.querySelector('#audioToggle .eq-mini');
    if (eqMini) eqMini.classList.toggle('is-live', playing);
    document.querySelectorAll('#trackList .sp-item').forEach((item) => {
      const active = item.dataset.track === key;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-selected', String(active));
      const eq = item.querySelector('.eq-bars');
      if (eq) {
        eq.style.visibility = active ? 'visible' : 'hidden';
        eq.classList.toggle('is-live', active && playing);
      }
      const tag = item.querySelector('.sp-tag');
      if (tag) tag.textContent = active && playing ? 'Playing' : 'Default';
    });
  }

  function setSongPopupOpen(open) {
    const popup = $('songPopup');
    if (!popup) return;
    setHidden(popup, !open);
    $('audioToggle').setAttribute('aria-expanded', String(open));
    if (open) syncSongPopupUI();
  }

  function stepTrack(delta) {
    const idx = AUTO_PLAYLIST.indexOf(audio.currentTrack);
    const nextKey = AUTO_PLAYLIST[(idx + delta + AUTO_PLAYLIST.length) % AUTO_PLAYLIST.length];
    switchTrack(nextKey, { auto: false });
    if (audio.userMuted) enableAudio({ fadeMs: 1100 });
    showNote(`♫ Now playing: ${TRACK_LABELS[nextKey] || nextKey}`, 2800);
    syncSongPopupUI();
  }

  function switchTrack(key, { auto = false, ignoreLock = false, fadeOutMs = 260, fadeInMs = 900 } = {}) {
    if (!TRACKS[key]) return;
    if (auto && !ignoreLock && manualTrackLock) return;
    if (key === audio.currentTrack && audio.musicEl && !audio.musicEl.paused) {
      syncSongPopupUI();
      return;
    }
    audio.currentTrack = key;
    audio.musicBad = false;
    syncSongPopupUI();
    if (!auto) manualTrackLock = true;

    const el = setupMusicElement();
    el.loop = !autoMix;
    const wasPlaying = !audio.userMuted && audio.hasInteracted;
    const loadNext = () => {
      el.src = TRACKS[key];
      el.load();
      if (wasPlaying) {
        el.muted = false;
        audio.musicStarting = true;
        const p = el.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            audio.musicStarting = false;
            audio.musicStarted = true;
            updateMuteButton();
            if (audio.userMuted) { el.muted = true; el.volume = 0; }
            else fadeMusicTo(getDesiredMusicVolume(), fadeInMs);
          }).catch(() => { audio.musicStarting = false; updateMuteButton(); });
        }
      }
    };

    if (wasPlaying && !el.paused && fadeOutMs > 0) fadeMusicTo(0, fadeOutMs, loadNext);
    else loadNext();
  }

  function updateMuteButton() {
    const btn = $('mute');
    if (!audio.hasInteracted && audio.userMuted) {
      btn.textContent = 'Play Sound';
      btn.setAttribute('aria-pressed', 'true');
    } else if (audio.userMuted) {
      btn.textContent = 'Unmute';
      btn.setAttribute('aria-pressed', 'true');
    } else {
      btn.textContent = 'Mute';
      btn.setAttribute('aria-pressed', 'false');
    }
    syncSongPopupUI();
  }

  function enableAudio({ fadeMs = 1400 } = {}) {
    audio.hasInteracted = true;
    audio.userMuted = false;
    ensureAudioContext();
    preloadEssentialSfx();
    if (audio.sfxGain) {
      audio.sfxGain.gain.setTargetAtTime(clamp(+$('ev').value, 0, 1), audio.ctx.currentTime, 0.03);
    }
    const el = setupMusicElement();
    if (el && !audio.musicBad) {
      el.muted = false;
      if (el.paused && !audio.musicStarting) {
        audio.musicStarting = true;
        const p = el.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            audio.musicStarting = false;
            audio.musicStarted = true;
            updateMuteButton();
            if (audio.userMuted) { el.muted = true; el.volume = 0; }
            else fadeMusicTo(getDesiredMusicVolume(), fadeMs);
          }).catch(() => { audio.musicStarting = false; audio.musicStarted = false; updateMuteButton(); });
        }
      } else if (!el.paused) {
        audio.musicStarted = true;
        fadeMusicTo(getDesiredMusicVolume(), Math.min(fadeMs, 450));
      }
    }
    updateMuteButton();
  }

  function muteAudio() {
    audio.userMuted = true;
    if (audio.sfxGain && audio.ctx) audio.sfxGain.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.04);
    if (audio.musicEl && !audio.musicBad) {
      fadeMusicTo(0, 260, () => { if (audio.userMuted && audio.musicEl) audio.musicEl.muted = true; });
    }
    updateMuteButton();
  }

  function toggleAudio() {
    if (audio.userMuted) enableAudio({ fadeMs: audio.musicStarted ? 450 : 1400 });
    else muteAudio();
  }

  function playSfx(kind, gainMul = 1) {
    if (audio.userMuted || !audio.hasInteracted) return;
    const v = clamp(+$('ev').value * gainMul, 0, 1);
    if (v <= 0.001) return;
    if (kind === 'boom') {
      ensureAudioContext();
      if (audio.ctx && audio.ctx.state === 'running') thud(v);
      return;
    }
    const url = SFX_FILES[kind];
    if (!url) return;
    let base = audio.sfxCache[kind];
    if (!base) {
      base = new Audio(url);
      base.addEventListener('error', () => { base.bad = true; });
      audio.sfxCache[kind] = base;
    }
    if (base.bad) return;
    const clip = base.cloneNode();
    clip.volume = v;
    clip.play().catch(() => {});
  }

  function thud(v) {
    const ac = audio.ctx;
    if (!ac) return;
    const n = Math.floor(ac.sampleRate * 1.4);
    const b = ac.createBuffer(1, n, ac.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < n; i++) {
      d[i] = (Math.random() * 2 - 1) * ((1 - i / n) ** 5 + (Math.random() < 0.002 ? 1 - i / n : 0));
    }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = b; f.frequency.value = 900; g.gain.value = v * 0.6;
    s.connect(f).connect(g).connect(audio.sfxGain || ac.destination);
    s.start();
  }

  /* ==========================================================================
     Painted Night Sky (midnight blue, nebula glow, stars & skyline)
     ========================================================================== */

  function paintSky() {
    const cv = $('sky'), g = cv.getContext('2d'), w = (cv.width = innerWidth), h = (cv.height = innerHeight);
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#01020a'); bg.addColorStop(0.75, '#0a1435'); bg.addColorStop(1, '#3a2440');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 36; i++) {
      const x = R(0, w), y = h * 0.45 - (x / w) * h * 0.3 + R(-90, 90), r = R(60, 180);
      const n = g.createRadialGradient(x, y, 0, x, y, r);
      n.addColorStop(0, pick(['#4b3a9c18', '#1f6a9c14', '#c9932214'])); n.addColorStop(1, '#0000');
      g.fillStyle = n; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < (w * h) / 1450; i++) {
      g.globalAlpha = R(0.18, 1); g.fillStyle = pick(['#fff', '#cfe0ff', '#ffe699', '#ffd866']);
      const s = Math.random() < 0.04 ? 2 : 1; g.fillRect(R(0, w), R(0, h * 0.8), s, s);
    }
    g.globalAlpha = 1;
    for (let x = 0; x < w; ) {
      const bw = R(18, 55), bh = R(h * 0.04, h * 0.17);
      g.fillStyle = '#03040b'; g.fillRect(x, h - bh, bw, bh); g.fillStyle = '#ffca6a';
      for (let yy = h - bh + 6; yy < h - 4; yy += 9)
        for (let xx = x + 4; xx < x + bw - 4; xx += 8)
          if (Math.random() < 0.16) { g.globalAlpha = R(0.3, 0.9); g.fillRect(xx, yy, 2, 3); }
      g.globalAlpha = 1; x += bw + 1;
    }
  }

  /* ==========================================================================
     Background WebGL Scene (balloons, confetti, stars & golden fireworks)
     ========================================================================== */

  const MAX = small ? 3200 : 8000;
  const P = new Array(MAX);
  let ren, scene, cam, geo, pos, col, conf, stars;
  const balloons = [], flakes = [];
  let rockets = [], head = 0, tempObj = null;

  function build() {
    const T = THREE; tempObj = new T.Object3D();
    ren = new T.WebGLRenderer({ canvas: $('gl'), alpha: true, antialias: !small });
    ren.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
    scene = new T.Scene(); cam = new T.PerspectiveCamera(45, 1, 0.1, 100); cam.position.z = 14;
    const dot = document.createElement('canvas'); dot.width = dot.height = 64;
    const d = dot.getContext('2d'), gr = d.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, '#fff'); gr.addColorStop(0.2, '#fffc'); gr.addColorStop(1, '#fff0');
    d.fillStyle = gr; d.fillRect(0, 0, 64, 64);
    const map = new T.CanvasTexture(dot);
    geo = new T.BufferGeometry(); pos = new Float32Array(MAX * 3); col = new Float32Array(MAX * 3);
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    const pts = new T.Points(geo, new T.PointsMaterial({ map, size: 0.21, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    pts.frustumCulled = false; scene.add(pts);
    const sg = new T.BufferGeometry(), sp = [];
    for (let i = 0; i < 130; i++) sp.push(R(-25, 25), R(-4, 12), -12);
    sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
    stars = new T.Points(sg, new T.PointsMaterial({ map, size: 0.24, color: 0xffe9a3, transparent: true, depthWrite: false }));
    scene.add(stars);
    const env = document.createElement('canvas'); env.width = 512; env.height = 256;
    const e = env.getContext('2d'), eg = e.createLinearGradient(0, 0, 0, 256);
    eg.addColorStop(0, '#26345f'); eg.addColorStop(0.5, '#8a6a55'); eg.addColorStop(1, '#120c18');
    e.fillStyle = eg; e.fillRect(0, 0, 512, 256); e.fillStyle = '#fff';
    [[60, 50, 30, 70], [250, 30, 90, 20], [400, 80, 20, 90]].forEach((a) => e.fillRect(...a));
    const et = new T.CanvasTexture(env); et.mapping = T.EquirectangularReflectionMapping;
    const pm = new T.PMREMGenerator(ren); scene.environment = pm.fromEquirectangular(et).texture;
    pm.dispose(); et.dispose();
    const sun = new T.DirectionalLight(0xffdca0, 0.85); sun.position.set(2, 3, 6);
    scene.add(sun, new T.AmbientLight(0x404060));
    const foil = (c, o = 1) => new T.MeshStandardMaterial({ color: c, metalness: 1, roughness: 0.18, transparent: o < 1, opacity: o });
    const mats = [foil(0xffc65c), foil(0xdfe6f2), foil(0xf1d9b0), foil(0xbfd8ff, 0.35)];
    const ball = new T.SphereGeometry(0.55, 24, 24); ball.scale(1, 1.25, 1);
    const knot = new T.ConeGeometry(0.09, 0.14, 10);
    const line = new T.BufferGeometry().setFromPoints(new T.CatmullRomCurve3([[0, -0.7, 0], [0.12, -1.3, 0], [-0.1, -1.9, 0], [0.05, -2.6, 0]].map((a) => new T.Vector3(...a))).getPoints(16));
    const lm = new T.LineBasicMaterial({ color: 0xcbb98a, transparent: true, opacity: 0.5 });
    const addBalloon = (o, x, y) => { o.position.set(x, y, R(-2, 0.5)); o.add(new T.Line(line, lm)); o.userData = { x, v: R(0.004, 0.012), p: R(0, 6), push: 0 }; scene.add(o); balloons.push(o); };
    for (let i = 0, n = small ? 10 : 24; i < n; i++) {
      const g = new T.Group(), m = mats[i % 4];
      g.add(new T.Mesh(ball, m)); const k = new T.Mesh(knot, m); k.position.y = -0.73; g.add(k);
      g.scale.setScalar(R(0.55, 1.05)); addBalloon(g, (i % 2 ? 1 : -1) * R(0.55, 1), R(-9, 9));
    }
    const shapes = {
      2: [[-0.4, 0.5], [-0.2, 0.75], [0.25, 0.75], [0.42, 0.45], [0.25, 0.1], [-0.42, -0.65], [0.45, -0.65]],
      0: [[0, 0.75], [0.4, 0.45], [0.4, -0.35], [0, -0.65], [-0.4, -0.35], [-0.4, 0.45], [0, 0.75]],
      7: [[-0.42, 0.75], [0.42, 0.75], [-0.15, -0.65]]
    };
    [...'2027'].forEach((n, i) => {
      const g = new T.Group(), v = shapes[n].map((a) => new T.Vector3(a[0], a[1], 0));
      v.forEach((a, j) => {
        const s = new T.Mesh(new T.SphereGeometry(0.17, 14, 14), mats[0]); s.position.copy(a); g.add(s);
        if (j) g.add(new T.Mesh(new T.TubeGeometry(new T.LineCurve3(v[j - 1], a), 1, 0.17, 12), mats[0]));
      });
      g.scale.setScalar(0.6); g.userData.num = true; addBalloon(g, (i < 2 ? -1 : 1) * (i % 2 ? 0.62 : 0.88), -4 + i * 2);
    });
    const N = small ? 110 : 280;
    conf = new T.InstancedMesh(new T.PlaneGeometry(0.09, 0.16), new T.MeshBasicMaterial({ side: T.DoubleSide }), N);
    conf.frustumCulled = false;
    for (let i = 0; i < N; i++) {
      flakes.push({ x: R(-14, 14), y: R(6, 20), v: R(0.015, 0.04), r: R(0, 6), s: R(0.6, 1.4) });
      conf.setColorAt(i, new T.Color(pick([0xffdf59, 0xffd147, 0xfff5c0, 0xf2b538, 0xdfe6f2])));
    }
    conf.visible = false; scene.add(conf);
  }

  /* ==========================================================================
     Lightweight Foreground Canvas (#fx-front):
     Pre-rendered sprites, zero shadowBlur, in-place array compaction,
     continuous layered white & golden snowfall + flares + balloons + crackers
     ========================================================================== */

  const fg = {
    cv: null, g: null, dpr: 1,
    balloons: [], sparks: [], snow: [], flares: [], meteors: [],
    lastAt: 0, nextMeteor: 0,
    flareSprite: null, snowWhiteSprite: null, snowGoldSprite: null, snowCrystalSprite: null
  };

  function makeGlowSprite(inner, mid) {
    const s = 48, cv = document.createElement('canvas'); cv.width = cv.height = s;
    const c = cv.getContext('2d'), gr = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    gr.addColorStop(0, inner); gr.addColorStop(0.32, mid); gr.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gr; c.fillRect(0, 0, s, s);
    return cv;
  }

  function makeCrystalSprite() {
    const s = 48, h = s / 2, cv = document.createElement('canvas'); cv.width = cv.height = s;
    const c = cv.getContext('2d');
    const glow = c.createRadialGradient(h, h, 0, h, h, h);
    glow.addColorStop(0, 'rgba(255,255,255,0.92)');
    glow.addColorStop(0.35, 'rgba(220,238,255,0.38)');
    glow.addColorStop(1, 'rgba(220,238,255,0)');
    c.fillStyle = glow; c.fillRect(0, 0, s, s);
    c.strokeStyle = '#ffffff'; c.lineCap = 'round'; c.lineWidth = 1.6;
    for (let i = 0; i < 6; i++) {
      c.save(); c.translate(h, h); c.rotate((i * Math.PI) / 3);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -15);
      c.moveTo(0, -8); c.lineTo(-4.5, -12);
      c.moveTo(0, -8); c.lineTo(4.5, -12);
      c.stroke(); c.restore();
    }
    return cv;
  }

  function makeFlareSprite() {
    const s = 96, h = s / 2, cv = document.createElement('canvas'); cv.width = cv.height = s;
    const c = cv.getContext('2d');
    const halo = c.createRadialGradient(h, h, 0, h, h, h * 0.72);
    halo.addColorStop(0, '#fffce8');
    halo.addColorStop(0.18, 'rgba(255,222,96,0.9)');
    halo.addColorStop(0.5, 'rgba(255,204,54,0.2)');
    halo.addColorStop(1, 'rgba(255,196,40,0)');
    c.fillStyle = halo; c.beginPath(); c.arc(h, h, h * 0.72, 0, Math.PI * 2); c.fill();

    const hg = c.createLinearGradient(0, h, s, h);
    hg.addColorStop(0, 'rgba(255,224,96,0)'); hg.addColorStop(0.46, '#ffe066'); hg.addColorStop(0.5, '#fff');
    hg.addColorStop(0.54, '#ffe066'); hg.addColorStop(1, 'rgba(255,224,96,0)');
    c.fillStyle = hg; c.fillRect(0, h - 1.2, s, 2.4);

    const vg = c.createLinearGradient(h, 8, h, s - 8);
    vg.addColorStop(0, 'rgba(255,224,96,0)'); vg.addColorStop(0.46, '#ffe066'); vg.addColorStop(0.5, '#fff');
    vg.addColorStop(0.54, '#ffe066'); vg.addColorStop(1, 'rgba(255,224,96,0)');
    c.fillStyle = vg; c.fillRect(h - 1.1, 8, 2.2, s - 16);

    const r = s * 0.2;
    c.fillStyle = '#fffbe8'; c.beginPath();
    c.moveTo(h, h - r); c.lineTo(h + r * 0.24, h - r * 0.24); c.lineTo(h + r, h); c.lineTo(h + r * 0.24, h + r * 0.24);
    c.lineTo(h, h + r); c.lineTo(h - r * 0.24, h + r * 0.24); c.lineTo(h - r, h); c.lineTo(h - r * 0.24, h - r * 0.24);
    c.closePath(); c.fill();
    return cv;
  }

  function makeFgBalloon(randomY = false) {
    const edgeMode = Math.random() < 0.86;
    const x = edgeMode ? (Math.random() < 0.5 ? R(0.03, 0.2) * W : R(0.8, 0.97) * W) : R(0.22, 0.78) * W;
    const kind = pick(['gold', 'gold', 'gold', 'glass', 'champagne']);
    const r = small ? R(13, 21) : R(18, 30);
    return {
      x, y: randomY ? R(H * 0.1, H * 1.15) : H + r * 2.2 + R(10, 120),
      r, vy: R(20, 46) * (party ? 1.22 : 0.9), phase: R(0, Math.PI * 2), sway: R(8, 22), kind,
      alpha: kind === 'glass' ? R(0.3, 0.5) : edgeMode ? R(0.6, 0.82) : R(0.2, 0.34)
    };
  }

  function makeSnowflake(randomY = true) {
    const depth = R(0.5, 1.45);
    const roll = Math.random();
    const kind = roll < 0.25 ? 'gold' : roll < 0.52 ? 'crystal' : 'white';
    return {
      x: R(0, W),
      y: randomY ? R(-20, H) : R(-32, -8),
      size: (kind === 'crystal' ? R(9, 17) : kind === 'gold' ? R(6.5, 13) : R(5.5, 12)) * depth,
      vy: R(24, 58) * depth,
      vx: R(-12, 16),
      swayAmp: R(12, 32) * depth,
      swayFreq: R(0.65, 1.5),
      phase: R(0, Math.PI * 2),
      rot: R(0, Math.PI * 2),
      vrot: kind === 'crystal' ? R(-1.1, 1.1) : 0,
      alpha: clamp((kind === 'gold' ? R(0.55, 0.94) : R(0.45, 0.92)) * depth, 0.3, 0.96),
      kind
    };
  }

  function makeStarFlare() {
    return {
      x: R(0.04, 0.96) * W,
      y: R(0.06, 0.86) * H,
      size: small ? R(22, 46) : R(30, 64),
      phase: R(0, Math.PI * 2),
      speed: R(0.75, 1.8),
      drift: R(-8, 8)
    };
  }

  function spawnGoldenMeteor() {
    const startX = R(W * 0.12, W * 0.88);
    const dir = startX > W * 0.5 ? -1 : 1;
    fg.meteors.push({
      x: startX, y: R(-10, H * 0.22), vx: dir * R(360, 540), vy: R(190, 300),
      life: R(0.55, 0.95), len: small ? R(65, 108) : R(110, 180)
    });
  }

  function triggerGoldFlareBurst(cx, cy, count = 8) {
    if (calm || !fg.g) return;
    for (let i = 0; i < count; i++) {
      const a = R(0, Math.PI * 2), dist = R(28, small ? 120 : 195);
      fg.sparks.push({
        x: cx + Math.cos(a) * dist * 0.25, y: cy + Math.sin(a) * dist * 0.25,
        vx: Math.cos(a) * R(70, 200), vy: Math.sin(a) * R(70, 200),
        life: R(0.75, 1.35), size: R(16, 30), color: pick(GOLD_PALETTE),
        rot: R(0, 6.28), vrot: R(-3, 3), shape: 'flare'
      });
    }
  }

  function initForeground() {
    fg.cv = $('fx-front'); fg.g = fg.cv.getContext('2d');
    fg.flareSprite = makeFlareSprite();
    fg.snowWhiteSprite = makeGlowSprite('rgba(255,255,255,0.98)', 'rgba(220,236,255,0.52)');
    fg.snowGoldSprite = makeGlowSprite('rgba(255,248,206,0.98)', 'rgba(255,212,78,0.5)');
    fg.snowCrystalSprite = makeCrystalSprite();
    fg.balloons = Array.from({ length: small ? 5 : 9 }, () => makeFgBalloon(true));
    fg.snow = Array.from({ length: small ? 90 : 165 }, () => makeSnowflake(true));
    fg.flares = Array.from({ length: small ? 8 : 14 }, makeStarFlare);
    fg.nextMeteor = performance.now() + 2400;
  }

  function resizeForeground() {
    if (!fg.cv) return;
    fg.dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 2);
    fg.cv.width = Math.floor(W * fg.dpr); fg.cv.height = Math.floor(H * fg.dpr);
    fg.g.setTransform(fg.dpr, 0, 0, fg.dpr, 0, 0);
    for (let i = 0; i < fg.flares.length; i++) {
      fg.flares[i].x = clamp(fg.flares[i].x, 12, W - 12);
      fg.flares[i].y = clamp(fg.flares[i].y, 12, H - 12);
    }
  }

  function fgCrackerBurst(cx, cy, count = 24, palette = CELEBRATION_PALETTE) {
    if (calm || !fg.g) return;
    const cap = small ? 140 : 250;
    if (fg.sparks.length > cap) fg.sparks.splice(0, fg.sparks.length - cap);
    for (let i = 0; i < count; i++) {
      const a = R(0, Math.PI * 2), sp = R(55, small ? 190 : 260);
      const roll = Math.random();
      const shape = roll < 0.2 ? 'flare' : roll < 0.45 ? 'star' : roll < 0.7 ? 'conf' : 'dot';
      fg.sparks.push({
        x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - R(18, 85),
        life: R(0.65, 1.4), size: shape === 'flare' ? R(18, 32) : shape === 'conf' ? R(4, 7) : R(2, 4),
        color: pick(palette), rot: R(0, 6.28), vrot: R(-6, 6), shape
      });
    }
  }

  function drawFgBalloon(g, b, t) {
    const sx = b.x + Math.sin(t * 0.9 + b.phase) * b.sway, rx = b.r, ry = b.r * 1.24;
    g.save(); g.globalAlpha = b.alpha; g.translate(sx, b.y); g.rotate(Math.sin(t * 0.7 + b.phase) * 0.08);
    g.strokeStyle = 'rgba(235, 210, 152, 0.42)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, ry + 2); g.bezierCurveTo(Math.sin(t * 1.6 + b.phase) * 8, ry + 26, -Math.sin(t * 1.2 + b.phase) * 10, ry + 52, 4, ry + 80); g.stroke();
    const grad = g.createRadialGradient(-rx * 0.32, -ry * 0.34, rx * 0.1, 0, 0, ry * 1.05);
    if (b.kind === 'gold') { grad.addColorStop(0, '#fff9d6'); grad.addColorStop(0.28, '#ffd351'); grad.addColorStop(0.7, '#ad721a'); grad.addColorStop(1, '#4a2d06'); }
    else if (b.kind === 'champagne') { grad.addColorStop(0, '#fffdf4'); grad.addColorStop(0.32, '#f4ddb0'); grad.addColorStop(0.75, '#a88959'); grad.addColorStop(1, '#463520'); }
    else { grad.addColorStop(0, 'rgba(255,255,255,0.75)'); grad.addColorStop(0.4, 'rgba(210,226,255,0.28)'); grad.addColorStop(0.85, 'rgba(130,160,215,0.16)'); grad.addColorStop(1, 'rgba(40,60,110,0.38)'); }
    g.fillStyle = grad; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(-4, ry + 5); g.lineTo(4, ry + 5); g.lineTo(0, ry - 1); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255, 255, 255, 0.58)'; g.beginPath(); g.ellipse(-rx * 0.34, -ry * 0.34, rx * 0.2, ry * 0.32, 0.45, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  function renderForeground(ms) {
    const g = fg.g; if (!g) return;
    const dt = Math.min(0.05, fg.lastAt ? (ms - fg.lastAt) / 1000 : 0.016); fg.lastAt = ms; const t = ms / 1000;
    g.clearRect(0, 0, W, H);
    if (calm) return;

    // 1. Rich layered white, rotating crystal & golden snowfall
    for (let i = 0; i < fg.snow.length; i++) {
      const s = fg.snow[i];
      s.y += s.vy * dt;
      s.x += (s.vx + Math.sin(t * s.swayFreq + s.phase) * s.swayAmp) * dt;
      if (s.y > H + 20) { s.y = -16; s.x = R(0, W); }
      if (s.x < -20) s.x = W + 16;
      else if (s.x > W + 20) s.x = -16;
      const half = s.size * 0.5;
      g.globalAlpha = s.alpha * (0.82 + 0.18 * Math.sin(t * 2.2 + s.phase));
      if (s.kind === 'crystal') {
        s.rot += s.vrot * dt;
        g.save(); g.translate(s.x, s.y); g.rotate(s.rot);
        g.drawImage(fg.snowCrystalSprite, -half, -half, s.size, s.size);
        g.restore();
      } else {
        g.drawImage(s.kind === 'gold' ? fg.snowGoldSprite : fg.snowWhiteSprite, s.x - half, s.y - half, s.size, s.size);
      }
    }

    // 2. Twinkling golden star flares (sprite-stamped — fast on mobile)
    const flareBoost = surpriseActive ? 1.15 : party ? 0.92 : 0.7;
    for (let i = 0; i < fg.flares.length; i++) {
      const f = fg.flares[i];
      const pulse = Math.pow(0.5 + 0.5 * Math.sin(t * f.speed + f.phase), 2.5);
      const a = pulse * flareBoost;
      if (a <= 0.03) continue;
      const sz = f.size * (0.65 + pulse * 0.55), half = sz * 0.5;
      g.globalAlpha = clamp(a, 0, 1);
      g.drawImage(fg.flareSprite, f.x + Math.sin(t * 0.4 + f.phase) * f.drift - half, f.y - half, sz, sz);
    }
    g.globalAlpha = 1;

    // 3. Occasional golden shooting stars (in-place compaction)
    if (ms > fg.nextMeteor) {
      spawnGoldenMeteor();
      fg.nextMeteor = ms + R(surpriseActive ? 1800 : 3800, surpriseActive ? 3400 : 6500);
    }
    let mw = 0;
    for (let i = 0; i < fg.meteors.length; i++) {
      const m = fg.meteors[i];
      m.life -= dt; if (m.life <= 0) continue;
      m.x += m.vx * dt; m.y += m.vy * dt;
      const mag = Math.hypot(m.vx, m.vy), ux = m.vx / mag, uy = m.vy / mag;
      const a = clamp(m.life / 0.35, 0, 1);
      const tailGrad = g.createLinearGradient(m.x, m.y, m.x - ux * m.len, m.y - uy * m.len);
      tailGrad.addColorStop(0, `rgba(255, 248, 200, ${a})`);
      tailGrad.addColorStop(0.35, `rgba(255, 208, 66, ${a * 0.65})`);
      tailGrad.addColorStop(1, 'rgba(255, 195, 40, 0)');
      g.strokeStyle = tailGrad; g.lineWidth = 2.2; g.lineCap = 'round';
      g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(m.x - ux * m.len, m.y - uy * m.len); g.stroke();
      g.globalAlpha = a; g.drawImage(fg.flareSprite, m.x - 14, m.y - 14, 28, 28); g.globalAlpha = 1;
      fg.meteors[mw++] = m;
    }
    fg.meteors.length = mw;

    // 4. Foreground glossy balloons
    const showMax = activeScreen === 'intro' ? Math.min(4, fg.balloons.length) : fg.balloons.length;
    for (let i = 0; i < showMax; i++) {
      const b = fg.balloons[i]; b.y -= b.vy * dt;
      if (b.y < -b.r * 3.5) fg.balloons[i] = makeFgBalloon(false);
      drawFgBalloon(g, fg.balloons[i], t);
    }

    // 5. Foreground golden crackers & confetti (in-place compaction, zero shadowBlur)
    let sw = 0;
    for (let i = 0; i < fg.sparks.length; i++) {
      const p = fg.sparks[i]; p.life -= dt; if (p.life <= 0) continue;
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.965;
      p.vy = p.vy * 0.965 + (p.shape === 'flare' ? 95 : 190) * dt;
      p.rot += p.vrot * dt;
      const a = clamp(p.life / 0.55, 0, 1);
      g.globalAlpha = a;
      if (p.shape === 'flare') {
        const half = p.size * 0.5;
        g.drawImage(fg.flareSprite, p.x - half, p.y - half, p.size, p.size);
      } else if (p.shape === 'dot') {
        g.fillStyle = p.color; g.beginPath(); g.arc(p.x, p.y, p.size, 0, Math.PI * 2); g.fill();
      } else {
        g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.color;
        if (p.shape === 'conf') g.fillRect(-p.size * 0.7, -p.size * 0.38, p.size * 1.4, p.size * 0.76);
        else {
          const s = p.size * 1.45;
          g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.28, -s * 0.28); g.lineTo(s, 0); g.lineTo(s * 0.28, s * 0.28);
          g.lineTo(0, s); g.lineTo(-s * 0.28, s * 0.28); g.lineTo(-s, 0); g.lineTo(-s * 0.28, -s * 0.28); g.closePath(); g.fill();
        }
        g.restore();
      }
      fg.sparks[sw++] = p;
    }
    fg.sparks.length = sw;
    g.globalAlpha = 1;
  }

  function fit() {
    W = innerWidth; H = innerHeight; HW = (HH * W) / H; paintSky(); resizeForeground();
    if (ren) { ren.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
  }

  function clientToWorld(cx, cy) {
    const camZ = cam ? cam.position.z : 14, hh = Math.tan(((45 * Math.PI) / 180) / 2) * camZ;
    return { x: ((cx / W) * 2 - 1) * ((hh * W) / H), y: (1 - (cy / H) * 2) * hh };
  }

  function worldToClient(wx, wy) {
    const camZ = cam ? cam.position.z : 14, hh = Math.tan(((45 * Math.PI) / 180) / 2) * camZ;
    return { x: (wx / ((hh * W) / H) + 1) * 0.5 * W, y: (1 - wy / hh) * 0.5 * H };
  }

  /* ==========================================================================
     Fireworks & Golden Particle Emitters
     ========================================================================== */

  function spark(x, y, z, vx, vy, vz, c, life, o = {}) {
    P[head] = { x, y, z, vx, vy, vz, c, life, max: life, g: 0.0012, drag: 0.97, ...o };
    head = (head + 1) % MAX;
  }

  function explode(x, y, type = pick(['chrys', 'willow', 'ring', 'glitter', 'peony', 'multi']), gainMul = 1) {
    playSfx('boom', gainMul);
    if (!calm && Math.random() < 0.6) {
      const pt = worldToClient(x, y);
      if (pt.x > 0 && pt.x < W && pt.y > 0 && pt.y < H) fgCrackerBurst(pt.x, pt.y, small ? 12 : 20, CELEBRATION_PALETTE);
    }
    if (!ren) return;
    const hue = type === 'willow' || type === 'glitter' || Math.random() < 0.58 ? 0.12 : Math.random();
    const n = small ? 96 : 220, tilt = R(0.3, 1.2);
    for (let i = 0; i < n; i++) {
      const a = R(0, 6.283), u = R(-1, 1), q = Math.sqrt(1 - u * u), s = type === 'peony' ? R(0.05, 0.11) : R(0.09, 0.12);
      let vx = Math.cos(a) * q * s, vy = u * s, vz = Math.sin(a) * q * s;
      if (type === 'ring') { vx = Math.cos(a) * 0.11; vy = Math.sin(a) * 0.11 * Math.cos(tilt); vz = Math.sin(a) * 0.11 * Math.sin(tilt); }
      const c = new THREE.Color().setHSL(type === 'multi' ? Math.random() : hue + R(-0.025, 0.025), 0.95, R(0.58, 0.76));
      spark(x, y, 0, vx, vy, vz, c, type === 'willow' ? R(130, 190) : R(60, 100), { trail: (type === 'chrys' || type === 'willow') && i % 2 === 0, flick: type === 'glitter', drag: type === 'willow' ? 0.955 : 0.97, g: type === 'willow' ? 0.0018 : 0.001 });
    }
  }

  function goldenBurstAt(wx, wy, count = 48, spread = 0.085) {
    if (!ren || calm) return;
    for (let i = 0; i < count; i++) {
      const a = R(0, 6.283), sp = R(spread * 0.25, spread), c = new THREE.Color().setHSL(0.12 + R(-0.02, 0.02), 0.98, R(0.64, 0.88));
      spark(wx + R(-0.18, 0.18), wy + R(-0.12, 0.12), 0.4, Math.cos(a) * sp, Math.sin(a) * sp, R(-0.02, 0.03), c, R(42, 82), { trail: i % 3 === 0, flick: true, drag: 0.95, g: 0.0009 });
    }
  }

  function goldenHaloAroundRect(rect, count = 20) {
    if (!ren || calm || !rect || rect.width === 0) return;
    for (let i = 0; i < count; i++) {
      const w = clientToWorld(rect.left + R(-8, rect.width + 8), rect.top + R(-6, rect.height + 6));
      const c = new THREE.Color().setHSL(0.12 + R(-0.02, 0.02), 0.96, R(0.7, 0.9));
      spark(w.x, w.y, 0.5, R(-0.008, 0.008), R(0.005, 0.02), 0, c, R(65, 115), { flick: true, drag: 0.992, g: -0.00018 });
    }
  }

  function launch(x = R(-HW * 0.8, HW * 0.8), y = R(0, HH * 0.8), type, gainMul = 1, onExplode) {
    if (!ren) { playSfx('boom', gainMul); if (onExplode) onExplode(); return; }
    const sy = -HH - 0.5, f = 55;
    rockets.push({ x, y: sy, vy: (y - sy) / f, f, type, gainMul, onExplode });
  }

  function show(n, gap = 360, gainMul = 0.78) {
    for (let i = 0; i < n; i++) later(() => launch(undefined, undefined, undefined, gainMul), i * gap + R(0, 180));
  }

  function textFire(text, y, scaleMul = 1) {
    if (!ren) { playSfx('boom', 0.85); return; }
    const cv = document.createElement('canvas'); cv.width = 600; cv.height = 100;
    const g = cv.getContext('2d'); g.font = '700 70px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 300, 50, 590);
    const d = g.getImageData(0, 0, 600, 100).data, k = (Math.min(HW * 1.8, 13) * scaleMul) / 600, step = small ? 5 : 4;
    const gold = new THREE.Color(0xffde6a);
    for (let py = 0; py < 100; py += step)
      for (let px = 0; px < 600; px += step)
        if (d[(py * 600 + px) * 4 + 3] > 128) spark(0, y, 0, 0, 0, 0, gold, 185, { tx: (px - 300) * k, ty: y + (50 - py) * k });
    playSfx('boom', 0.8);
  }

  function tick(ms) {
    requestAnimationFrame(tick);
    renderForeground(ms);
    if (!ren) return;
    const t = ms / 1000;
    let rw = 0;
    for (let i = 0; i < rockets.length; i++) {
      const r = rockets[i]; r.y += r.vy;
      for (let k = 0; k < 2; k++) spark(r.x + R(-0.03, 0.03), r.y - R(0, 0.2), 0, 0, -0.01, 0, new THREE.Color(0xffd45c), 22);
      if (--r.f > 0) rockets[rw++] = r;
      else { explode(r.x, r.y, r.type, r.gainMul); if (r.onExplode) r.onExplode(); }
    }
    rockets.length = rw;

    for (let i = 0; i < MAX; i++) {
      const p = P[i]; if (!p || p.life <= 0) { col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 0; continue; }
      p.life--;
      if (p.tx !== undefined) { const k = p.life > 50 ? 0.08 : 0; p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; if (!k) p.y -= 0.008; }
      else { p.x += p.vx; p.y += p.vy; p.z += p.vz; p.vx *= p.drag; p.vy = p.vy * p.drag - p.g; p.vz *= p.drag; if (p.trail && p.life % 4 === 0) spark(p.x, p.y, p.z, 0, 0, 0, p.c, 16); }
      const b = Math.min(1, p.life / (p.max * 0.5)) * (p.flick && Math.random() < 0.4 ? 0.15 : 1);
      pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
      col[i * 3] = p.c.r * b; col[i * 3 + 1] = p.c.g * b; col[i * 3 + 2] = p.c.b * b;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    if (!calm) {
      stars.material.opacity = clamp(0.65 + Math.sin(t * 2.6) * 0.3 + (countIntensity - 1) * 0.25, 0.35, 1);
      for (let i = 0; i < balloons.length; i++) {
        const o = balloons[i], u = o.userData; o.position.y += u.v * (party ? 2.1 : 1) * countIntensity;
        if (o.position.y > 9) { o.position.y = -9; o.visible = true; }
        const sx = u.x * Math.max(HW - 0.7, 2.2);
        if (Math.hypot(sx - mx * HW * 2, o.position.y + my * HH * 2) < 1.6) u.push += Math.sign(sx - mx * HW * 2) * 0.02;
        u.push *= 0.97; o.position.x = sx + Math.sin(t * 0.7 + u.p) * 0.25 + u.push;
        o.rotation.z = Math.sin(t + u.p) * 0.08; o.rotation.y = u.num ? Math.sin(t * 0.5 + u.p) * 0.4 : t * 0.2 + u.p;
      }
      if (party) {
        const wind = Math.sin(t * 0.6) * 0.015;
        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i]; f.y -= f.v * countIntensity; f.x += wind + Math.sin(t * 3 + f.r) * 0.008;
          if (f.y < -7) { f.y = R(7, 11); f.x = R(-HW, HW); }
          tempObj.position.set(f.x, f.y, 1); tempObj.rotation.set(t * 3 + f.r, t * 2, f.r); tempObj.scale.setScalar(f.s); tempObj.updateMatrix();
          conf.setMatrixAt(i, tempObj.matrix);
        }
        conf.instanceMatrix.needsUpdate = true;
      }
    }
    cam.position.x += (mx * 1.2 - cam.position.x) * 0.03;
    cam.position.y += (-my * 0.8 - cam.position.y) * 0.03;
    cam.position.z += ((party ? 13 : 14) - cam.position.z) * 0.02;
    cam.lookAt(0, 0, 0); ren.render(scene, cam);
  }

  /* ==========================================================================
     Typography Builders
     ========================================================================== */

  function buildHeadingSpans() {
    const h = $('hnyTitle'), text = 'HAPPY NEW YEAR'; h.textContent = ''; h.setAttribute('aria-label', text);
    const frag = document.createDocumentFragment(); let idx = 0;
    for (const ch of text) {
      const span = document.createElement('span');
      if (ch === ' ') { span.className = 'hny-char hny-space'; span.textContent = '\u00a0'; }
      else { span.className = 'hny-char'; span.textContent = ch; span.style.setProperty('--i', String(idx)); idx++; }
      span.setAttribute('aria-hidden', 'true'); frag.appendChild(span);
    }
    h.appendChild(frag);
  }

  function buildYearDigits() {
    const el = $('year2027'); el.textContent = ''; const frag = document.createDocumentFragment();
    for (let i = 0; i < 4; i++) {
      const span = document.createElement('span'); span.className = 'year-digit'; span.textContent = '2027'[i];
      span.dataset.digit = String(i); span.style.setProperty('--d', String(i)); span.setAttribute('aria-hidden', 'true');
      frag.appendChild(span);
    }
    el.appendChild(frag);
  }

  function buildPersonalizedName(formatted) {
    const dear = $('dear'); dear.textContent = ''; dear.setAttribute('aria-label', `Dear ${formatted},`);
    const frag = document.createDocumentFragment();
    const prefix = document.createElement('span'); prefix.className = 'name-prefix'; prefix.textContent = 'Dear\u00a0';
    prefix.setAttribute('aria-hidden', 'true'); frag.appendChild(prefix);
    const chars = [...formatted];
    dear.style.setProperty('--nstep', `${chars.length > 0 ? Math.min(54, Math.max(24, Math.floor(720 / chars.length))) : 45}ms`);
    chars.forEach((ch, idx) => {
      const span = document.createElement('span'); span.className = 'name-char';
      span.textContent = ch === ' ' ? '\u00a0' : ch; span.style.setProperty('--ni', String(idx));
      span.setAttribute('aria-hidden', 'true'); frag.appendChild(span);
    });
    const comma = document.createElement('span'); comma.className = 'name-comma'; comma.textContent = ',';
    comma.style.setProperty('--ni', String(chars.length)); comma.setAttribute('aria-hidden', 'true'); frag.appendChild(comma);
    dear.appendChild(frag);
    $('memTitle').textContent = `Happy New Year 2027, ${formatted}`;
  }

  /* ==========================================================================
     Client-Side Photo Upload
     ========================================================================== */

  function applyPhoto(dataUrl) {
    const has = Boolean(dataUrl);
    ['introPhotoImg', 'greetPhotoImg', 'keepsakePhotoImg'].forEach((id) => {
      const img = $(id); if (has) img.src = dataUrl; else img.removeAttribute('src');
    });
    setHidden($('introPhotoPreview'), !has);
    $('introPhotoBtn').textContent = has ? '📷 Change Photo' : '📷 Add Your Photo (optional)';
    setHidden($('greetPhotoBadge'), !has);
    setHidden($('keepsakePhotoImg'), !has);
    setHidden($('keepsakePlaceholder'), has);
    $('memPhotoBtn').textContent = has ? 'Change Photo' : 'Add Photo';
    setHidden($('memPhotoRemove'), !has);
  }

  function handlePhotoFile(file) {
    if (!file || !file.type.startsWith('image/')) { showNote('Please select an image file (JPG, PNG, or WebP).'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 560, scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(img.width * scale)); cv.height = Math.max(1, Math.round(img.height * scale));
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        applyPhoto(cv.toDataURL('image/jpeg', 0.85));
        showNote('Photo added! View it in your golden 2027 frame on Wishes.');
        triggerGoldFlareBurst(W * 0.5, H * 0.45, 7); buzz(20);
      };
      img.onerror = () => showNote('Could not load that image. Please try another photo.');
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  /* ==========================================================================
     Pure Happy New Year 2027 Auto-Tour
     ========================================================================== */

  function updateAutoChip() {
    const btn = $('autoToggleBtn');
    if (autoTourActive) { btn.textContent = '⏸ Pause Auto'; btn.setAttribute('aria-pressed', 'false'); }
    else { btn.textContent = '▶ Auto Play'; btn.setAttribute('aria-pressed', 'true'); }
  }

  function startAmbientWishLoop() {
    if (wishAutoInterval) clearInterval(wishAutoInterval);
    wishAutoInterval = setInterval(() => {
      if (autoTourActive && activeScreen === 'greet' && greetingReady && !surpriseActive && !document.hidden) {
        cycleWish({ silentFx: true });
      }
    }, 6800);
  }

  function hideAllStages() {
    ['intro', 'storyBye', 'storyCount', 'greet', 'memories'].forEach((id) => setHidden($(id), true));
    document.body.classList.remove('bye-mode');
    countIntensity = 1;
  }

  function pauseAutoTour({ keepScreen = true } = {}) {
    clearTimers(storyTimers);
    autoTourActive = false;
    storyRunning = false;
    setHidden($('skipStory'), true);
    document.body.classList.remove('bye-mode');
    countIntensity = 1;
    updateAutoChip();
    if (!keepScreen) setHidden($('storyProgress'), true);
  }

  function retriggerAnim(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function setActiveDock(name) {
    document.querySelectorAll('#dock button').forEach((btn) => btn.classList.toggle('active', btn.dataset.go === name));
  }

  function startFullAutoTour() {
    clearTimers(storyTimers);
    endSurprise();
    tourRunCount += 1;
    autoTourActive = true;
    storyRunning = true;
    party = true;
    if (conf) conf.visible = true;
    setHidden($('tourControls'), false);
    setHidden($('storyProgress'), false);
    updateAutoChip();
    if (tourRunCount > 1 && autoMix) {
      playNextTrack({ reason: 'repeat', fadeOutMs: 180, fadeInMs: 750 });
    } else if (!manualTrackLock && tourRunCount === 1) {
      switchTrack('newyear', { auto: true, fadeOutMs: 120, fadeInMs: 650 });
    }
    runStoryPhonk({ chain: true });
  }

  function runStoryPhonk({ chain = true } = {}) {
    clearTimers(storyTimers);
    storyRunning = true;
    activeScreen = 'storyBye';
    hideAllStages();
    setHidden($('dock'), true);
    document.body.classList.add('bye-mode');
    setHidden($('storyBye'), false);
    setHidden($('tourControls'), false);
    setHidden($('skipStory'), false);
    setProgress(16);

    playSfx('recordScratch', 0.65);
    if (!chain && !manualTrackLock) switchTrack('phonk', { auto: true, fadeOutMs: 100, fadeInMs: 320 });

    $('newsBadge').textContent = 'GOODBYE 2026';
    $('byeHeadline').textContent = 'THANK YOU, 2026...';
    $('byePunch').textContent = '';
    $('byeTag').textContent = '';
    retriggerAnim($('byeHeadline'), 'pop');
    triggerGoldFlareBurst(W * 0.5, H * 0.42, 7);

    later(() => {
      $('byePunch').textContent = 'Here is to new memories and brighter days.';
      retriggerAnim($('byePunch'), 'pop');
      playSfx('impactBoom', 0.65);
      triggerGoldFlareBurst(W * 0.5, H * 0.52, 8);
      fgCrackerBurst(W * 0.5, H * 0.52, small ? 16 : 24, GOLD_PALETTE);
      buzz(20);
    }, calm ? 2000 : 2800, storyTimers);

    later(() => {
      $('byeTag').textContent = 'WELCOME, HAPPY NEW YEAR 2027!';
      playSfx('whoosh', 0.72);
      show(4, 280, 0.48);
      triggerGoldFlareBurst(W * 0.5, H * 0.44, 9);
      spawnGoldenMeteor();
      buzz(24);
    }, calm ? 4000 : 5800, storyTimers);

    if (chain && autoTourActive) {
      later(() => runStoryCountdown({ autoAdvance: true }), calm ? 6000 : 8800, storyTimers);
    } else if (!chain) {
      later(() => enterMainGreeting({ withDrop: true, autoAdvance: false }), calm ? 6000 : 8800, storyTimers);
    }
  }

  function runStoryCountdown({ autoAdvance = true } = {}) {
    clearTimers(storyTimers);
    storyRunning = true;
    activeScreen = 'storyCount';
    hideAllStages();
    setHidden($('dock'), true);
    setHidden($('storyCount'), false);
    setHidden($('tourControls'), false);
    setHidden($('skipStory'), false);
    setProgress(30);

    $('countEyebrow').textContent = 'WAIT...';
    $('countLead').textContent = '2027 IS ALMOST HERE!';
    const numEl = $('countNum');
    numEl.classList.remove('is-word');

    const stepMs = calm ? 750 : 1200;
    [5, 4, 3, 2, 1].forEach((n, idx) => {
      later(() => {
        countIntensity = 1 + (idx + 1) * 0.22;
        numEl.textContent = String(n);
        retriggerAnim(numEl, 'tick');
        playSfx('impactBoom', 0.42 + idx * 0.08);
        buzz(18 + idx * 4);
        launch(R(-HW * 0.7, HW * 0.7), R(0.3, HH * 0.72), 'glitter', 0.48);
        if (idx >= 2) launch(R(-HW * 0.7, HW * 0.7), R(0.2, HH * 0.72), 'willow', 0.42);
        triggerGoldFlareBurst(W * 0.5, H * 0.5, 5 + idx * 2);
        fgCrackerBurst(W * 0.5, H * 0.5, 16 + idx * 4, GOLD_PALETTE);
        setProgress(30 + (idx + 1) * 3.2);
      }, idx * stepMs, storyTimers);
    });

    later(() => {
      $('countEyebrow').textContent = 'HERE WE GO!';
      $('countLead').textContent = '';
      numEl.classList.add('is-word');
      numEl.textContent = 'WELCOME 2027!';
      retriggerAnim(numEl, 'tick');
      playSfx('whoosh', 0.8);
      playSfx('impactBoom', 0.88);
      show(6, 240, 0.65);
      triggerGoldFlareBurst(W * 0.5, H * 0.46, 12);
      spawnGoldenMeteor();
      fgCrackerBurst(W * 0.5, H * 0.48, small ? 32 : 50, CELEBRATION_PALETTE);
      buzz(36);
    }, 5 * stepMs, storyTimers);

    later(() => enterMainGreeting({ withDrop: true, autoAdvance: autoAdvance && autoTourActive }), 5 * stepMs + (calm ? 1200 : 2200), storyTimers);
  }

  function enterMainGreeting({ withDrop = true, autoAdvance = false } = {}) {
    clearTimers(storyTimers);
    storyRunning = false;
    setHidden($('skipStory'), true);
    document.body.classList.remove('bye-mode');
    countIntensity = 1;
    party = true;
    activeScreen = 'greet';
    if (conf) conf.visible = true;
    hideAllStages();
    setProgress(58);

    if (withDrop) {
      playSfx('impactBoom', 0.65);
      show(7, 360, 0.6);
      triggerGoldFlareBurst(W * 0.5, H * 0.4, 12);
      fgCrackerBurst(W * 0.5, H * 0.4, small ? 28 : 46, CELEBRATION_PALETTE);
      later(() => { textFire('HAPPY NEW YEAR', 2.6); textFire('2027', 0); }, 350);
    }

    buildPersonalizedName(displayName || formatName(rawName) || 'Friend');
    wishIdx = 0;
    const msgEl = $('msg');
    msgEl.classList.remove('is-swapping', 'is-settled');
    msgEl.textContent = WISHES[0];

    const greet = $('greet');
    setHidden(greet, false);
    setHidden($('dock'), false);
    setHidden($('tourControls'), false);
    setActiveDock('greet');
    greetingReady = true;

    requestAnimationFrame(() => {
      greet.classList.add('is-revealed');
      setMusicMoodScale(AUDIO_CONFIG.greetingBoost, 1200);
      later(() => {
        const nameRect = $('dear').getBoundingClientRect();
        goldenHaloAroundRect(nameRect, small ? 16 : 26);
        triggerGoldFlareBurst(nameRect.left + nameRect.width / 2, nameRect.top + nameRect.height / 2, 6);
        const w = clientToWorld(nameRect.left + nameRect.width / 2, nameRect.top + nameRect.height / 2);
        launch(clamp(w.x, -HW * 0.65, HW * 0.65), clamp(w.y + 1.1, 0, HH * 0.75), 'glitter', 0.52);
      }, 750);
    });

    if (autoAdvance && autoTourActive) {
      later(() => { if (autoTourActive) cycleWish({ silentFx: true }); }, 4600, storyTimers);
      later(() => { if (autoTourActive) cycleWish({ silentFx: true }); }, 9200, storyTimers);
      later(() => { if (autoTourActive) autoShowMemories(); }, 14000, storyTimers);
    } else {
      startAmbientWishLoop();
    }
  }

  function autoShowMemories() {
    if (!autoTourActive) return;
    showScreen('memories', { keepAuto: true });
    setProgress(82);
    const cards = Array.from(document.querySelectorAll('.blessing-card'));
    cards.forEach((c) => c.classList.remove('is-open'));
    cards.forEach((card, i) => {
      later(() => { if (autoTourActive) revealBlessingCard(card); }, 1800 + i * 3600, storyTimers);
    });
    later(() => {
      if (!autoTourActive) return;
      setProgress(100);
      autoTourActive = false;
      updateAutoChip();
      startSurprise({ returnAfter: true });
      startAmbientWishLoop();
    }, 14500, storyTimers);
  }

  function showScreen(name, { keepAuto = false } = {}) {
    if (!SCREEN_ORDER.includes(name)) return;
    if (!keepAuto) pauseAutoTour({ keepScreen: false });
    endSurprise();
    activeScreen = name;
    SCREEN_ORDER.forEach((id) => setHidden($(id), id !== name));
    if (name === 'greet') { $('greet').classList.add('is-revealed'); greetingReady = true; }
    setActiveDock(name);
    triggerGoldFlareBurst(W * 0.5, H * 0.34, 6);
    fgCrackerBurst(W * 0.5, H * 0.35, 16, GOLD_PALETTE);
    buzz(14);
  }

  /* ==========================================================================
     Countdown, New Year Wishes & Grand Finale
     ========================================================================== */

  function formatCountdown(targetMs) {
    const diff = targetMs - Date.now();
    if (diff <= 0) return 'Welcome to 2027! ✨';
    const d = Math.floor(diff / 86400000), h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000), s = Math.floor((diff % 60000) / 1000);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d}d ${pad(h)}h ${pad(m)}m ${pad(s)}s`;
  }

  function updateCountdowns() {
    $('cdNy').textContent = formatCountdown(new Date('2027-01-01T00:00:00').getTime());
  }

  function triggerHeadingShimmer() {
    if (calm) return;
    const h = $('hnyTitle');
    if (!h.classList.contains('shimmer-burst')) {
      h.classList.add('shimmer-burst');
      later(() => h.classList.remove('shimmer-burst'), 1450);
    }
    const r = h.getBoundingClientRect();
    triggerGoldFlareBurst(r.left + r.width / 2, r.top + r.height / 2, 6);
  }

  function triggerYearCelebration(clientX, clientY) {
    const yearEl = $('year2027'), rect = yearEl.getBoundingClientRect();
    const cx = typeof clientX === 'number' ? clientX : rect.left + rect.width / 2;
    const cy = typeof clientY === 'number' ? clientY : rect.top + rect.height / 2;
    const w = clientToWorld(cx, cy);
    retriggerAnim(yearEl, 'glow-burst');
    later(() => yearEl.classList.remove('glow-burst'), 1350);
    goldenBurstAt(w.x, w.y, small ? 44 : 88, 0.11);
    triggerGoldFlareBurst(cx, cy, 9);
    fgCrackerBurst(cx, cy, small ? 24 : 38, GOLD_PALETTE);
    playSfx('boom', 0.65); buzz(22);
    [-2.2, 0.1, 2.3].forEach((dx, i) => {
      later(() => launch(clamp(w.x + dx + R(-0.35, 0.35), -HW * 0.85, HW * 0.85), clamp(w.y + R(0.6, 2.2), -0.5, HH * 0.78), i === 1 ? 'glitter' : 'willow', 0.52), i * 180);
    });
  }

  function cycleWish({ silentFx = false } = {}) {
    if (!greetingReady) return;
    const msgEl = $('msg');
    if (wishSwapTimer) clearTimeout(wishSwapTimer);
    wishIdx = (wishIdx + 1) % WISHES.length;
    const next = WISHES[wishIdx];
    msgEl.classList.remove('is-settled');
    msgEl.classList.add('is-swapping');
    wishSwapTimer = setTimeout(() => {
      msgEl.textContent = next;
      msgEl.classList.remove('is-swapping');
      msgEl.classList.add('is-settled');
      wishSwapTimer = null;
    }, calm ? 40 : 280);
    if (!silentFx) {
      const r = msgEl.getBoundingClientRect();
      triggerGoldFlareBurst(r.left + r.width / 2, r.top + r.height / 2, 5);
      buzz(14);
    }
  }

  function revealBlessingCard(card) {
    card.querySelector('.blessing-back').textContent = NEW_YEAR_WISH_CARDS[card.dataset.theme] || DEFAULT_WISH;
    card.classList.add('is-open');
    const r = card.getBoundingClientRect();
    triggerGoldFlareBurst(r.left + r.width / 2, r.top + r.height / 2, 6);
    fgCrackerBurst(r.left + r.width / 2, r.top + r.height / 2, 20, GOLD_PALETTE);
    playSfx('boom', 0.32); buzz(16);
  }

  function endSurprise() {
    clearTimers(surpriseTimers);
    const wasActive = surpriseActive;
    surpriseActive = false;
    const overlay = $('surprise');
    overlay.classList.remove('is-showing', 'show-hint');
    setHidden(overlay, true);
    document.body.classList.remove('surprise-mode');
    if (wasActive && activeScreen && SCREEN_ORDER.includes(activeScreen)) {
      SCREEN_ORDER.forEach((id) => setHidden($(id), id !== activeScreen));
      setHidden($('dock'), false);
      setHidden($('tourControls'), false);
    }
    if (party) setMusicMoodScale(AUDIO_CONFIG.greetingBoost, 1000);
  }

  function startSurprise({ returnAfter = false } = {}) {
    if (!displayName) return;
    clearTimers(surpriseTimers);
    surpriseActive = true;
    let revealed = false;

    hideAllStages();
    setHidden($('dock'), true);
    setHidden($('tourControls'), true);
    setHidden($('skipStory'), true);

    const overlay = $('surprise');
    $('surpriseName').textContent = displayName;
    overlay.classList.remove('show-hint');
    setHidden(overlay, false);
    document.body.classList.add('surprise-mode');

    if (!audio.userMuted) {
      setMusicMoodScale(AUDIO_CONFIG.surpriseBoost, 900);
      playSfx('impactBoom', 0.72);
    }
    buzz(28);

    const revealMessage = () => {
      if (!surpriseActive || revealed) return;
      revealed = true;
      goldenBurstAt(0, 1.2, small ? 60 : 120, 0.13);
      triggerGoldFlareBurst(W * 0.5, H * 0.42, 12);
      spawnGoldenMeteor();
      fgCrackerBurst(W * 0.5, H * 0.42, small ? 34 : 56, GOLD_PALETTE);
      overlay.classList.add('is-showing');

      for (let i = 0; i < 10; i++) {
        later(() => {
          if (!surpriseActive) return;
          const side = i % 2 === 0 ? -1 : 1;
          launch(side * R(HW * 0.25, HW * 0.8), R(0.4, HH * 0.74), pick(['willow', 'glitter', 'chrys']), 0.42);
          if (i % 2 === 1) {
            triggerGoldFlareBurst(R(W * 0.2, W * 0.8), R(H * 0.22, H * 0.62), 6);
            fgCrackerBurst(R(W * 0.18, W * 0.82), R(H * 0.22, H * 0.62), small ? 16 : 26, GOLD_PALETTE);
          }
        }, 450 + i * 1250, surpriseTimers);
      }

      later(() => { if (surpriseActive) overlay.classList.add('show-hint'); }, 3200, surpriseTimers);
      later(() => {
        if (returnAfter) activeScreen = 'greet';
        endSurprise();
        if (returnAfter) showScreen('greet', { keepAuto: true });
      }, calm ? 9000 : 14000, surpriseTimers);
    };

    launch(0, 1.35, 'willow', 0.82, revealMessage);
    later(revealMessage, !ren || calm ? 150 : 950, surpriseTimers);
  }

  /* ==========================================================================
     Device Motion, Swipe Navigation, Reset & Event Wiring
     ========================================================================== */

  function onShake(e) {
    const a = e.accelerationIncludingGravity;
    if (a && Math.hypot(a.x, a.y, a.z) > 22 && Date.now() - lastShake > 1200) {
      lastShake = Date.now();
      launch(undefined, undefined, undefined, 0.7);
      triggerGoldFlareBurst(R(W * 0.2, W * 0.8), R(H * 0.2, H * 0.5), 8);
      buzz(22);
    }
  }

  function askShake() {
    if (motionBound || !window.DeviceMotionEvent) return;
    const attach = () => { if (!motionBound) { motionBound = true; addEventListener('devicemotion', onShake); } };
    if (typeof DeviceMotionEvent.requestPermission === 'function') {
      DeviceMotionEvent.requestPermission().then((s) => { if (s === 'granted') attach(); }).catch(() => {});
    } else attach();
  }

  function resetCelebration() {
    pauseAutoTour({ keepScreen: false });
    endSurprise();
    clearTimers(timers);
    if (wishSwapTimer) { clearTimeout(wishSwapTimer); wishSwapTimer = null; }
    if (wishAutoInterval) { clearInterval(wishAutoInterval); wishAutoInterval = 0; }
    rockets = []; P.fill(undefined); head = 0;
    party = false; greetingReady = false; activeScreen = 'intro'; manualTrackLock = false;
    if (conf) conf.visible = false;
    setMusicMoodScale(1, 900);
    hideAllStages();
    setHidden($('dock'), true);
    setHidden($('tourControls'), true);
    setHidden($('storyProgress'), true);
    setProgress(0);
    $('greet').classList.remove('is-revealed');
    $('hnyTitle').classList.remove('shimmer-burst');
    $('year2027').classList.remove('glow-burst');
    $('year2027').style.setProperty('--rx', '0deg');
    $('year2027').style.setProperty('--ry', '0deg');
    $('msg').classList.remove('is-swapping', 'is-settled');
    setHidden($('intro'), false);
    $('who').value = '';
    showNote('');
    document.querySelectorAll('.blessing-card.is-open').forEach((c) => c.classList.remove('is-open'));
  }

  function bindEvents() {
    $('intro').addEventListener('submit', (e) => {
      e.preventDefault();
      rawName = $('who').value.trim();
      if (!rawName) return;
      displayName = formatName(rawName);
      $('who').blur();
      askShake();
      if (!audio.hasInteracted && audio.userMuted) enableAudio({ fadeMs: 1100 });
      startFullAutoTour();
    });

    $('autoToggleBtn').addEventListener('click', () => {
      if (autoTourActive) {
        pauseAutoTour({ keepScreen: true });
        showNote('Auto tour paused — tap any tab to explore.');
      } else {
        autoTourActive = true;
        updateAutoChip();
        if (activeScreen === 'greet') enterMainGreeting({ withDrop: false, autoAdvance: true });
        else if (activeScreen === 'memories') autoShowMemories();
        else startFullAutoTour();
      }
    });

    $('skipStory').addEventListener('click', () => {
      pauseAutoTour({ keepScreen: false });
      enterMainGreeting({ withDrop: true, autoAdvance: false });
    });

    $('replayTourBtn').addEventListener('click', () => startFullAutoTour());
    $('replayByeBtn').addEventListener('click', () => { pauseAutoTour({ keepScreen: false }); runStoryPhonk({ chain: false }); });
    $('fireBarrageBtn').addEventListener('click', () => {
      show(8, 260, 0.55);
      triggerGoldFlareBurst(W * 0.3, H * 0.38, 7);
      triggerGoldFlareBurst(W * 0.7, H * 0.38, 7);
      fgCrackerBurst(W * 0.5, H * 0.4, 28, GOLD_PALETTE);
      playSfx('impactBoom', 0.58); buzz(24);
    });

    const openPicker = () => { pauseAutoTour({ keepScreen: true }); $('photoInput').click(); };
    $('introPhotoBtn').addEventListener('click', () => $('photoInput').click());
    $('memPhotoBtn').addEventListener('click', openPicker);
    $('greetPhotoBadge').addEventListener('click', () => showScreen('memories'));
    $('keepsakeFrame').addEventListener('click', openPicker);
    $('keepsakeFrame').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPicker(); } });
    $('introPhotoClear').addEventListener('click', () => applyPhoto(''));
    $('memPhotoRemove').addEventListener('click', () => applyPhoto(''));
    $('photoInput').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) handlePhotoFile(file);
      e.target.value = '';
    });

    $('hnyTitle').addEventListener('pointerenter', triggerHeadingShimmer);
    $('hnyTitle').addEventListener('click', triggerHeadingShimmer);
    const yearEl = $('year2027');
    yearEl.addEventListener('pointermove', (e) => {
      const rect = yearEl.getBoundingClientRect();
      if (!calm && e.pointerType === 'mouse') {
        yearEl.style.setProperty('--ry', `${(((e.clientX - rect.left) / rect.width - 0.5) * 9).toFixed(2)}deg`);
        yearEl.style.setProperty('--rx', `${(-((e.clientY - rect.top) / rect.height - 0.5) * 7).toFixed(2)}deg`);
      }
      const now = performance.now();
      if (!calm && ren && now - lastTrailAt > 48) {
        lastTrailAt = now; const w = clientToWorld(e.clientX, e.clientY);
        for (let i = 0; i < 2; i++) {
          const c = new THREE.Color().setHSL(0.12 + R(-0.02, 0.02), 0.96, R(0.7, 0.9));
          spark(w.x + R(-0.08, 0.08), w.y + R(-0.08, 0.08), 0.5, R(-0.015, 0.015), R(-0.005, 0.018), 0, c, R(28, 52), { flick: true, drag: 0.96, g: 0.0005 });
        }
      }
    });
    yearEl.addEventListener('pointerleave', () => { yearEl.style.setProperty('--rx', '0deg'); yearEl.style.setProperty('--ry', '0deg'); });
    yearEl.addEventListener('click', (e) => triggerYearCelebration(e.clientX, e.clientY));
    yearEl.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); triggerYearCelebration(); } });

    $('msg').addEventListener('click', () => cycleWish());
    $('msg').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cycleWish(); } });

    $('more').addEventListener('click', () => startSurprise({ returnAfter: false }));
    $('surprise').addEventListener('click', () => { if (surpriseActive) endSurprise(); });
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (surpriseActive) endSurprise();
        else if (!$('songPopup').hidden) setSongPopupOpen(false);
      }
    });

    document.querySelectorAll('.blessing-card').forEach((card) => {
      card.addEventListener('click', () => {
        if (card.classList.contains('is-open')) card.classList.remove('is-open');
        else revealBlessingCard(card);
      });
    });

    document.querySelectorAll('#dock button').forEach((btn) => {
      btn.addEventListener('click', () => showScreen(btn.dataset.go));
    });

    $('again').addEventListener('click', resetCelebration);
    $('share').addEventListener('click', async () => {
      const text = `Happy New Year 2027 from ${displayName || rawName}! ${SHARE_WISH}`;
      try {
        if (navigator.share) await navigator.share({ text });
        else { await navigator.clipboard.writeText(text); showNote('Greeting copied to clipboard.'); }
      } catch (e) { if (e.name !== 'AbortError') showNote(text, 6000); }
    });

    $('gl').addEventListener('click', (e) => {
      const x = (e.clientX / W) * 2 - 1, y = 1 - (e.clientY / H) * 2;
      triggerGoldFlareBurst(e.clientX, e.clientY, 5);
      fgCrackerBurst(e.clientX, e.clientY, small ? 16 : 24, GOLD_PALETTE);
      buzz(14);
      if (ren) {
        const ray = new THREE.Raycaster(); ray.setFromCamera({ x, y }, cam);
        const hit = ray.intersectObjects(balloons.filter((b) => b.visible), true).find((h) => h.object.isMesh);
        if (hit) { const b = hit.object.parent; b.visible = false; explode(b.position.x, b.position.y, 'glitter', 0.6); return; }
      }
      launch(x * HW, y * HH, undefined, 0.7);
    });

    document.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, input, label, #audio, #songPopup')) return;
      const now = performance.now();
      fgCrackerBurst(e.clientX, e.clientY, small ? 10 : 16, GOLD_PALETTE);
      if (now - lastTapAt < 340) {
        const w = clientToWorld(e.clientX, e.clientY);
        launch(w.x, clamp(w.y + 0.8, 0, HH * 0.78), 'glitter', 0.5);
        triggerGoldFlareBurst(e.clientX, e.clientY, 8);
        buzz(24);
      }
      lastTapAt = now;
    });

    let touchX = 0, touchY = 0, touchActive = false;
    document.addEventListener('touchstart', (e) => {
      if (activeScreen === 'intro' || storyRunning || surpriseActive || e.target.closest('input, button, #audio, #songPopup')) { touchActive = false; return; }
      touchX = e.touches[0].clientX; touchY = e.touches[0].clientY; touchActive = true;
    }, { passive: true });
    document.addEventListener('touchend', (e) => {
      if (!touchActive) return; touchActive = false;
      const dx = e.changedTouches[0].clientX - touchX, dy = e.changedTouches[0].clientY - touchY;
      if (Math.abs(dx) > 68 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        const i = SCREEN_ORDER.indexOf(activeScreen);
        if (i !== -1) { const next = i + (dx < 0 ? 1 : -1); if (next >= 0 && next < SCREEN_ORDER.length) showScreen(SCREEN_ORDER[next]); }
      }
    }, { passive: true });

    $('mute').addEventListener('click', toggleAudio);
    $('audioToggle').addEventListener('click', () => {
      setSongPopupOpen($('songPopup').hidden);
    });
    $('songPopupClose').addEventListener('click', () => setSongPopupOpen(false));
    $('prevTrackBtn').addEventListener('click', () => stepTrack(-1));
    $('nextTrackBtn').addEventListener('click', () => stepTrack(1));
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#audio') && !e.target.closest('#songPopup') && !$('songPopup').hidden) {
        setSongPopupOpen(false);
      }
    });
    $('autoMixBtn').addEventListener('click', toggleAutoMix);
    $('mv').addEventListener('input', () => {
      if (!audio.userMuted && audio.musicEl && !audio.musicBad) { cancelFade(); audio.musicEl.volume = getDesiredMusicVolume(); }
    });
    $('ev').addEventListener('input', () => {
      if (!audio.userMuted && audio.sfxGain && audio.ctx) audio.sfxGain.gain.setTargetAtTime(clamp(+$('ev').value, 0, 1), audio.ctx.currentTime, 0.03);
    });

    addEventListener('pointermove', (e) => {
      mx = e.clientX / W - 0.5; my = e.clientY / H - 0.5;
      $('sky').style.transform = calm ? '' : `translate(${-mx * 12}px,${-my * 8}px)`;
    });
    addEventListener('resize', fit);
  }

  /* ==========================================================================
     Bootstrap
     ========================================================================== */

  function boot() {
    buildHeadingSpans();
    buildYearDigits();
    buildSongPopupList();
    updateMuteButton();
    updateAutoMixButton();
    updateCountdowns();
    countdownTimer = setInterval(updateCountdowns, 1000);
    addEventListener('pagehide', () => clearInterval(countdownTimer));

    try { if (window.THREE) build(); } catch { ren = null; showNote('3D effects are unavailable on this device.'); }

    initForeground();
    fit();
    bindEvents();
    requestAnimationFrame(tick);

    later(() => launch(undefined, undefined, undefined, 0.45), 900);
    setInterval(() => {
      if (!document.hidden && !calm) {
        launch(undefined, undefined, undefined, party ? 0.42 : 0.34);
        if (party) later(() => launch(undefined, undefined, undefined, 0.38), 1100);
      }
    }, 2600);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
