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

  const DEFAULT_WISH = 'THE BEST IS YET TO COME!';
  const SHARE_WISH =
    'Happy New Year 2027! No excuses, bigger dreams, unstoppable discipline, and golden wins ahead.';

  // 12 pure motivational & celebratory 2027 wishes (zero comedy/joking)
  const WISHES = [
    DEFAULT_WISH,
    'No excuses. 2027 is YOUR year to rise.',
    'Discipline beats motivation. Stay locked in.',
    'Build in silence. Let 2027 make the noise.',
    'Every setback in 2026 built your comeback.',
    'One fearless decision can change everything.',
    'Dream louder. Work smarter. Shine brighter.',
    'Your patience is about to pay off big in 2027.',
    'Stronger mindset, loyal circle, bigger goals.',
    'Stay humble. Stay hungry. Make them proud.',
    'May focus guide your days and peace guard your nights.',
    '2027 belongs to the ones who never quit.'
  ];

  const XMAS_WISHES = [
    'May golden lights fill your home with peace, warmth, and strength.',
    'Wishing you calm nights, bright mornings, and quiet gratitude.',
    'May every hopeful wish beneath the Christmas star come true.',
    'Here is to warmth, unity, and a luminous start to 2027.'
  ];

  const SANTA_GIFTS = [
    '🎁 Gift 1: Unstoppable confidence & clarity for every bold step ahead.',
    '🔥 Gift 2: Sharp focus, relentless consistency & big wins in 2027.',
    '🌟 Gift 3: Good health, loyal company & golden peace of mind.',
    '💛 Gift 4: Hard work turning into proud milestones all year long.'
  ];

  const BLESSINGS = {
    love: 'May love surround you, calm your heart, and fill your home with warmth.',
    success: 'May every disciplined effort blossom into proud milestones in 2027.',
    joy: 'May golden skies, steady purpose, and quiet victory follow you everywhere.'
  };

  // Verified local music tracks — Phonk Motivation starts tour #1; Auto Mix rotates on repeat
  const TRACKS = {
    phonk: 'assets/audio/phonk.mp3',
    midnight: 'assets/audio/midnight-sky.mp3',
    fairyGarden: 'assets/audio/fairy-garden.mp3',
    jingleBells: 'assets/audio/jingle-bells.mp3',
    newyear: 'assets/audio/music.mp3',
    hiphop: 'assets/audio/hiphop.mp3',
    indian: 'assets/audio/india.mp3',
    santaMagic: 'assets/audio/santa-magic.mp3'
  };

  const TRACK_LABELS = {
    phonk: 'Phonk Motivation',
    midnight: 'Midnight Sky',
    fairyGarden: 'Fairy Garden',
    jingleBells: 'Jingle Bells',
    newyear: 'Happy New Year Song',
    hiphop: 'Hip-Hop Motivation',
    indian: 'Indian Celebration',
    santaMagic: 'Christmas Chimes'
  };

  const AUTO_PLAYLIST = [
    'phonk',
    'midnight',
    'fairyGarden',
    'jingleBells',
    'newyear',
    'hiphop',
    'indian',
    'santaMagic'
  ];

  // Clean cinematic SFX only (zero laughing, horn, or goofy sounds)
  const SFX_FILES = {
    xmasBell: 'assets/audio/sfx/xmas-bell.mp3',
    sleighBells: 'assets/audio/sfx/sleigh-bells.mp3',
    recordScratch: 'assets/audio/sfx/record-scratch.mp3',
    impactBoom: 'assets/audio/sfx/impact-boom.mp3',
    whoosh: 'assets/audio/sfx/whoosh.mp3'
  };

  // Yellow & gold celebration color palettes
  const GOLD_PALETTE = ['#fff9d6', '#ffe46b', '#ffd026', '#f5b83d', '#ffffff'];
  const CELEBRATION_PALETTE = ['#fff6c4', '#ffd84d', '#ffc12e', '#f7e6a8', '#ffffff', '#ff9b54'];

  const SCREEN_ORDER = ['greet', 'xmas', 'santa', 'memories'];
  const AUDIO_CONFIG = {
    greetingBoost: 1.12,
    surpriseBoost: 1.2,
    maxAutoVolume: 0.85
  };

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
  let xmasWishIdx = 0;
  let wishSwapTimer = null;
  let lastTrailAt = 0;
  let lastShake = 0;
  let lastTapAt = 0;
  let motionBound = false;
  let greetingReady = false;
  let treeGlowIdx = 0;
  let giftIdx = 0;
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

  const showNote = (text, ms = 4200) => {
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
     Audio Engine — Full Continuous Phonk Motivation (no laughing/funny audio)
     ========================================================================== */

  const audio = {
    ctx: null,
    sfxGain: null,
    musicEl: null,
    currentTrack: 'phonk',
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
    el.src = TRACKS[audio.currentTrack] || TRACKS.phonk;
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

  function switchTrack(key, { auto = false, ignoreLock = false, fadeOutMs = 260, fadeInMs = 900, seekSec = 0 } = {}) {
    if (!TRACKS[key]) return;
    if (auto && !ignoreLock && manualTrackLock) return;
    if (key === audio.currentTrack && audio.musicEl && !audio.musicEl.paused) {
      $('track').value = key;
      return;
    }
    audio.currentTrack = key;
    audio.musicBad = false;
    $('track').value = key;
    if (!auto) manualTrackLock = true;

    const el = setupMusicElement();
    el.loop = !autoMix;
    const wasPlaying = !audio.userMuted && audio.hasInteracted;
    const loadNext = () => {
      el.src = TRACKS[key];
      el.load();
      if (seekSec > 0) {
        const applySeek = () => { try { el.currentTime = seekSec; } catch {} };
        if (el.readyState >= 1) applySeek();
        else el.addEventListener('loadedmetadata', applySeek, { once: true });
      }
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
     Painted Night Sky (unchanged visual identity)
     ========================================================================== */

  function paintSky() {
    const cv = $('sky'), g = cv.getContext('2d'), w = (cv.width = innerWidth), h = (cv.height = innerHeight);
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#01020a'); bg.addColorStop(0.75, '#0a1435'); bg.addColorStop(1, '#3a2440');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      const x = R(0, w), y = h * 0.45 - (x / w) * h * 0.3 + R(-90, 90), r = R(60, 180);
      const n = g.createRadialGradient(x, y, 0, x, y, r);
      n.addColorStop(0, pick(['#4b3a9c18', '#1f6a9c14', '#c9932212'])); n.addColorStop(1, '#0000');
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

  const MAX = small ? 3500 : 9000;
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
    for (let i = 0; i < 140; i++) sp.push(R(-25, 25), R(-4, 12), -12);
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
    const ball = new T.SphereGeometry(0.55, 32, 32); ball.scale(1, 1.25, 1);
    const knot = new T.ConeGeometry(0.09, 0.14, 12);
    const line = new T.BufferGeometry().setFromPoints(new T.CatmullRomCurve3([[0, -0.7, 0], [0.12, -1.3, 0], [-0.1, -1.9, 0], [0.05, -2.6, 0]].map((a) => new T.Vector3(...a))).getPoints(20));
    const lm = new T.LineBasicMaterial({ color: 0xcbb98a, transparent: true, opacity: 0.5 });
    const addBalloon = (o, x, y) => { o.position.set(x, y, R(-2, 0.5)); o.add(new T.Line(line, lm)); o.userData = { x, v: R(0.004, 0.012), p: R(0, 6), push: 0 }; scene.add(o); balloons.push(o); };
    for (let i = 0, n = small ? 12 : 28; i < n; i++) {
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
        const s = new T.Mesh(new T.SphereGeometry(0.17, 16, 16), mats[0]); s.position.copy(a); g.add(s);
        if (j) g.add(new T.Mesh(new T.TubeGeometry(new T.LineCurve3(v[j - 1], a), 1, 0.17, 16), mats[0]));
      });
      g.scale.setScalar(0.6); g.userData.num = true; addBalloon(g, (i < 2 ? -1 : 1) * (i % 2 ? 0.62 : 0.88), -4 + i * 2);
    });
    const N = small ? 120 : 320;
    conf = new T.InstancedMesh(new T.PlaneGeometry(0.09, 0.16), new T.MeshBasicMaterial({ side: T.DoubleSide }), N);
    conf.frustumCulled = false;
    for (let i = 0; i < N; i++) {
      flakes.push({ x: R(-14, 14), y: R(6, 20), v: R(0.015, 0.04), r: R(0, 6), s: R(0.6, 1.4) });
      conf.setColorAt(i, new T.Color(pick([0xffdf59, 0xffd147, 0xfff5c0, 0xf2b538, 0xdfe6f2])));
    }
    conf.visible = false; scene.add(conf);
  }

  /* ==========================================================================
     Foreground Canvas (#fx-front):
     Yellow/Gold Star Flares + Golden Shooting Stars + Balloons + Crackers + Snow
     ========================================================================== */

  const fg = { cv: null, g: null, dpr: 1, balloons: [], sparks: [], snow: [], flares: [], meteors: [], lastAt: 0, nextMeteor: 0 };

  function makeFgBalloon(randomY = false) {
    const edgeMode = Math.random() < 0.86;
    const x = edgeMode ? (Math.random() < 0.5 ? R(0.03, 0.2) * W : R(0.8, 0.97) * W) : R(0.22, 0.78) * W;
    const kind = pick(['gold', 'gold', 'gold', 'glass', 'champagne']);
    const r = small ? R(13, 21) : R(18, 32);
    return {
      x, y: randomY ? R(H * 0.1, H * 1.15) : H + r * 2.2 + R(10, 120),
      r, vy: R(20, 48) * (party ? 1.25 : 0.9), phase: R(0, Math.PI * 2), sway: R(8, 22), kind,
      alpha: kind === 'glass' ? R(0.32, 0.52) : edgeMode ? R(0.62, 0.84) : R(0.22, 0.36)
    };
  }

  function makeStarFlare() {
    return {
      x: R(0.04, 0.96) * W,
      y: R(0.06, 0.86) * H,
      size: small ? R(11, 24) : R(15, 34),
      phase: R(0, Math.PI * 2),
      speed: R(0.75, 1.9),
      drift: R(-8, 8),
      color: pick(['#fff3a8', '#ffe04d', '#ffcb33', '#fffaeb'])
    };
  }

  function spawnGoldenMeteor() {
    const startX = R(W * 0.12, W * 0.88);
    const dir = startX > W * 0.5 ? -1 : 1;
    fg.meteors.push({
      x: startX,
      y: R(-10, H * 0.22),
      vx: dir * R(360, 560),
      vy: R(190, 310),
      life: R(0.55, 0.95),
      max: 0.95,
      len: small ? R(65, 110) : R(110, 185)
    });
  }

  function triggerGoldFlareBurst(cx, cy, count = 8) {
    if (calm || !fg.g) return;
    for (let i = 0; i < count; i++) {
      const a = R(0, Math.PI * 2), dist = R(30, small ? 130 : 210);
      fg.sparks.push({
        x: cx + Math.cos(a) * dist * 0.25,
        y: cy + Math.sin(a) * dist * 0.25,
        vx: Math.cos(a) * R(70, 210),
        vy: Math.sin(a) * R(70, 210),
        life: R(0.75, 1.4),
        size: R(5, 10),
        color: pick(GOLD_PALETTE),
        rot: R(0, 6.28),
        vrot: R(-3, 3),
        shape: 'flare'
      });
    }
  }

  function initForeground() {
    fg.cv = $('fx-front'); fg.g = fg.cv.getContext('2d');
    fg.balloons = Array.from({ length: small ? 6 : 10 }, () => makeFgBalloon(true));
    fg.snow = Array.from({ length: small ? 36 : 70 }, () => ({ x: R(0, W), y: R(0, H), r: R(1.1, 3.1), vy: R(22, 58), vx: R(-10, 14), phase: R(0, 6.28), alpha: R(0.32, 0.85) }));
    fg.flares = Array.from({ length: small ? 9 : 16 }, makeStarFlare);
    fg.nextMeteor = performance.now() + 2600;
  }

  function resizeForeground() {
    if (!fg.cv) return;
    fg.dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 2);
    fg.cv.width = Math.floor(W * fg.dpr); fg.cv.height = Math.floor(H * fg.dpr);
    fg.g.setTransform(fg.dpr, 0, 0, fg.dpr, 0, 0);
    fg.flares.forEach((f) => { f.x = clamp(f.x, 12, W - 12); f.y = clamp(f.y, 12, H - 12); });
  }

  function fgCrackerBurst(cx, cy, count = 26, palette = CELEBRATION_PALETTE) {
    if (calm || !fg.g) return;
    const cap = small ? 170 : 300;
    if (fg.sparks.length > cap) fg.sparks.splice(0, fg.sparks.length - cap);
    for (let i = 0; i < count; i++) {
      const a = R(0, Math.PI * 2), sp = R(55, small ? 200 : 270);
      const roll = Math.random();
      const shape = roll < 0.22 ? 'flare' : roll < 0.48 ? 'star' : roll < 0.7 ? 'conf' : 'dot';
      fg.sparks.push({
        x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - R(18, 85),
        life: R(0.65, 1.45), size: shape === 'flare' ? R(5, 9) : shape === 'conf' ? R(4, 7) : R(1.8, 3.8),
        color: pick(palette), rot: R(0, 6.28), vrot: R(-6, 6), shape
      });
    }
  }

  /* Crisp yellow/gold 4-point star flare with soft bloom & anamorphic rays */
  function drawStarFlare(g, x, y, size, alpha, color, rot = 0) {
    if (alpha <= 0.02) return;
    g.save();
    g.globalAlpha = alpha;
    g.translate(x, y);
    g.rotate(rot);

    // Warm golden halo
    const bloom = g.createRadialGradient(0, 0, 0, 0, 0, size * 1.15);
    bloom.addColorStop(0, '#fffce6');
    bloom.addColorStop(0.18, color);
    bloom.addColorStop(0.5, 'rgba(255, 208, 64, 0.22)');
    bloom.addColorStop(1, 'rgba(255, 200, 40, 0)');
    g.fillStyle = bloom;
    g.beginPath(); g.arc(0, 0, size * 1.15, 0, Math.PI * 2); g.fill();

    // Long horizontal + vertical gold flare rays
    const rayLen = size * 1.85;
    const hGrad = g.createLinearGradient(-rayLen, 0, rayLen, 0);
    hGrad.addColorStop(0, 'rgba(255, 224, 96, 0)');
    hGrad.addColorStop(0.45, color);
    hGrad.addColorStop(0.5, '#ffffff');
    hGrad.addColorStop(0.55, color);
    hGrad.addColorStop(1, 'rgba(255, 224, 96, 0)');
    g.fillStyle = hGrad;
    g.fillRect(-rayLen, -0.9, rayLen * 2, 1.8);

    const vGrad = g.createLinearGradient(0, -size * 1.35, 0, size * 1.35);
    vGrad.addColorStop(0, 'rgba(255, 224, 96, 0)');
    vGrad.addColorStop(0.45, color);
    vGrad.addColorStop(0.5, '#ffffff');
    vGrad.addColorStop(0.55, color);
    vGrad.addColorStop(1, 'rgba(255, 224, 96, 0)');
    g.fillStyle = vGrad;
    g.fillRect(-0.8, -size * 1.35, 1.6, size * 2.7);

    // Crisp 4-point diamond star core
    const s = size * 0.48;
    g.fillStyle = '#fffbe8';
    g.beginPath();
    g.moveTo(0, -s); g.lineTo(s * 0.24, -s * 0.24); g.lineTo(s, 0); g.lineTo(s * 0.24, s * 0.24);
    g.lineTo(0, s); g.lineTo(-s * 0.24, s * 0.24); g.lineTo(-s, 0); g.lineTo(-s * 0.24, -s * 0.24);
    g.closePath(); g.fill();
    g.restore();
  }

  function drawFgBalloon(g, b, t) {
    const sx = b.x + Math.sin(t * 0.9 + b.phase) * b.sway, rx = b.r, ry = b.r * 1.24;
    g.save(); g.globalAlpha = b.alpha; g.translate(sx, b.y); g.rotate(Math.sin(t * 0.7 + b.phase) * 0.08);
    g.strokeStyle = 'rgba(235, 210, 152, 0.45)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, ry + 2); g.bezierCurveTo(Math.sin(t * 1.6 + b.phase) * 8, ry + 26, -Math.sin(t * 1.2 + b.phase) * 10, ry + 52, 4, ry + 84); g.stroke();
    const grad = g.createRadialGradient(-rx * 0.32, -ry * 0.34, rx * 0.1, 0, 0, ry * 1.05);
    if (b.kind === 'gold') { grad.addColorStop(0, '#fff9d6'); grad.addColorStop(0.28, '#ffd351'); grad.addColorStop(0.7, '#ad721a'); grad.addColorStop(1, '#4a2d06'); }
    else if (b.kind === 'champagne') { grad.addColorStop(0, '#fffdf4'); grad.addColorStop(0.32, '#f4ddb0'); grad.addColorStop(0.75, '#a88959'); grad.addColorStop(1, '#463520'); }
    else { grad.addColorStop(0, 'rgba(255,255,255,0.75)'); grad.addColorStop(0.4, 'rgba(210,226,255,0.28)'); grad.addColorStop(0.85, 'rgba(130,160,215,0.16)'); grad.addColorStop(1, 'rgba(40,60,110,0.38)'); }
    g.fillStyle = grad; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(-4, ry + 5); g.lineTo(4, ry + 5); g.lineTo(0, ry - 1); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255, 255, 255, 0.6)'; g.beginPath(); g.ellipse(-rx * 0.34, -ry * 0.34, rx * 0.2, ry * 0.32, 0.45, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  function renderForeground(ms) {
    const g = fg.g; if (!g) return;
    const dt = Math.min(0.05, fg.lastAt ? (ms - fg.lastAt) / 1000 : 0.016); fg.lastAt = ms; const t = ms / 1000;
    g.clearRect(0, 0, W, H); if (calm) return;

    // 1. Ambient twinkling yellow/gold star flares across all celebrations
    for (let i = 0; i < fg.flares.length; i++) {
      const f = fg.flares[i];
      const pulse = Math.pow(0.5 + 0.5 * Math.sin(t * f.speed + f.phase), 2.4);
      const boost = surpriseActive ? 1.28 : party ? 1.0 : 0.72;
      drawStarFlare(g, f.x + Math.sin(t * 0.4 + f.phase) * f.drift, f.y, f.size * (0.65 + pulse * 0.65), pulse * 0.85 * boost, f.color, Math.sin(t * 0.3 + f.phase) * 0.08);
    }

    // 2. Occasional golden shooting star streaks
    if (ms > fg.nextMeteor) {
      spawnGoldenMeteor();
      fg.nextMeteor = ms + R(surpriseActive ? 1800 : 3600, surpriseActive ? 3400 : 6200);
    }
    if (fg.meteors.length) {
      const kept = [];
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
        g.strokeStyle = tailGrad; g.lineWidth = 2.4; g.lineCap = 'round';
        g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(m.x - ux * m.len, m.y - uy * m.len); g.stroke();
        drawStarFlare(g, m.x, m.y, 12, a, '#ffe26a', 0);
        kept.push(m);
      }
      fg.meteors = kept;
    }

    // 3. Foreground glossy golden balloons
    const showMax = activeScreen === 'intro' ? Math.min(4, fg.balloons.length) : fg.balloons.length;
    for (let i = 0; i < showMax; i++) {
      const b = fg.balloons[i]; b.y -= b.vy * dt;
      if (b.y < -b.r * 3.5) fg.balloons[i] = makeFgBalloon(false);
      drawFgBalloon(g, fg.balloons[i], t);
    }

    // 4. Snow on Christmas screens
    if (activeScreen === 'xmas' || activeScreen === 'santa' || activeScreen === 'storyXmas') {
      g.fillStyle = '#fff9eb';
      for (let i = 0; i < fg.snow.length; i++) {
        const s = fg.snow[i]; s.y += s.vy * dt; s.x += (s.vx + Math.sin(t * 1.4 + s.phase) * 16) * dt;
        if (s.y > H + 8) { s.y = -8; s.x = R(0, W); }
        if (s.x < -8) s.x = W + 8; if (s.x > W + 8) s.x = -8;
        g.globalAlpha = s.alpha; g.beginPath(); g.arc(s.x, s.y, s.r, 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 1;
    }

    // 5. Foreground golden crackers, star flares & confetti
    if (fg.sparks.length) {
      const alive = [];
      for (let i = 0; i < fg.sparks.length; i++) {
        const p = fg.sparks[i]; p.life -= dt; if (p.life <= 0) continue;
        p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.965;
        p.vy = p.vy * 0.965 + (p.shape === 'flare' ? 95 : 195) * dt;
        p.rot += p.vrot * dt;
        const a = clamp(p.life / 0.55, 0, 1);
        if (p.shape === 'flare') {
          drawStarFlare(g, p.x, p.y, p.size * 1.45, a, p.color, p.rot);
        } else {
          g.save(); g.globalAlpha = a; g.translate(p.x, p.y); g.fillStyle = p.color;
          if (p.shape === 'conf') { g.rotate(p.rot); g.fillRect(-p.size * 0.7, -p.size * 0.38, p.size * 1.4, p.size * 0.76); }
          else if (p.shape === 'star') {
            g.rotate(p.rot); const s = p.size * 1.45;
            g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.28, -s * 0.28); g.lineTo(s, 0); g.lineTo(s * 0.28, s * 0.28);
            g.lineTo(0, s); g.lineTo(-s * 0.28, s * 0.28); g.lineTo(-s, 0); g.lineTo(-s * 0.28, -s * 0.28); g.closePath(); g.fill();
          } else { g.shadowColor = p.color; g.shadowBlur = 10; g.beginPath(); g.arc(0, 0, p.size, 0, Math.PI * 2); g.fill(); }
          g.restore();
        }
        alive.push(p);
      }
      fg.sparks = alive;
    }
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
    if (!calm && Math.random() < 0.65) {
      const pt = worldToClient(x, y);
      if (pt.x > 0 && pt.x < W && pt.y > 0 && pt.y < H) {
        fgCrackerBurst(pt.x, pt.y, small ? 14 : 22, CELEBRATION_PALETTE);
      }
    }
    if (!ren) return;
    const hue = type === 'willow' || type === 'glitter' || Math.random() < 0.55 ? 0.12 : Math.random();
    const n = small ? 110 : 260, tilt = R(0.3, 1.2);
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
    if (rockets.length) {
      const next = [];
      for (let i = 0; i < rockets.length; i++) {
        const r = rockets[i]; r.y += r.vy;
        for (let k = 0; k < 2; k++) spark(r.x + R(-0.03, 0.03), r.y - R(0, 0.2), 0, 0, -0.01, 0, new THREE.Color(0xffd45c), 22);
        if (--r.f > 0) next.push(r);
        else { explode(r.x, r.y, r.type, r.gainMul); if (r.onExplode) r.onExplode(); }
      }
      rockets = next;
    }
    const extra = [];
    for (let i = 0; i < MAX; i++) {
      const p = P[i]; if (!p || p.life <= 0) { col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 0; continue; }
      p.life--;
      if (p.tx !== undefined) { const k = p.life > 50 ? 0.08 : 0; p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; if (!k) p.y -= 0.008; }
      else { p.x += p.vx; p.y += p.vy; p.z += p.vz; p.vx *= p.drag; p.vy = p.vy * p.drag - p.g; p.vz *= p.drag; if (p.trail && p.life % 4 === 0) extra.push(p); }
      const b = Math.min(1, p.life / (p.max * 0.5)) * (p.flick && Math.random() < 0.4 ? 0.15 : 1);
      pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
      col[i * 3] = p.c.r * b; col[i * 3 + 1] = p.c.g * b; col[i * 3 + 2] = p.c.b * b;
    }
    for (let i = 0; i < extra.length; i++) { const p = extra[i]; spark(p.x, p.y, p.z, 0, 0, 0, p.c, 16); }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    if (!calm) {
      stars.material.opacity = clamp(0.65 + Math.sin(t * 2.6) * 0.3 + (countIntensity - 1) * 0.25, 0.35, 1);
      for (let i = 0; i < balloons.length; i++) {
        const o = balloons[i], u = o.userData; o.position.y += u.v * (party ? 2.2 : 1) * countIntensity;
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
     Typography & Bulb Builders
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
    $('xmasName').textContent = `for ${formatted}`;
    $('memTitle').textContent = `Celebrating 2027, ${formatted}`;
  }

  function buildTreeBulbs() {
    const wrap = $('treeBulbs'); wrap.textContent = '';
    [
      [50, 14, '#fff4a8'], [44, 24, '#ffd94f'], [56, 26, '#ffe078'],
      [39, 36, '#ffd24c'], [52, 39, '#fff1a6'], [63, 41, '#ffcf48'],
      [34, 49, '#ffd166'], [48, 52, '#fff5cc'], [62, 54, '#ffe89a'],
      [70, 57, '#ffd14d'], [30, 62, '#ffdc6b'], [44, 65, '#ffe694'],
      [58, 67, '#fff2b2'], [73, 69, '#ffd166'], [28, 74, '#ffe078'],
      [46, 76, '#ffcf4d'], [64, 77, '#fff5d1']
    ].forEach(([x, y, color], i) => {
      const b = document.createElement('span'); b.className = 'tree-bulb';
      b.style.left = `${x}%`; b.style.top = `${y}%`; b.style.color = color; b.style.background = color;
      b.style.animationDelay = `${(i * 0.29).toFixed(2)}s`; wrap.appendChild(b);
    });
  }

  /* ==========================================================================
     Client-Side Photo Upload
     ========================================================================== */

  function applyPhoto(dataUrl) {
    const has = Boolean(dataUrl);
    ['introPhotoImg', 'greetPhotoImg', 'santaPhotoImg', 'wreathPhotoImg'].forEach((id) => {
      const img = $(id); if (has) img.src = dataUrl; else img.removeAttribute('src');
    });
    setHidden($('introPhotoPreview'), !has);
    $('introPhotoBtn').textContent = has ? '📷 Change Photo' : '📷 Add Your Photo (optional)';
    setHidden($('greetPhotoBadge'), !has);
    setHidden($('santaPhotoOrb'), !has);
    setHidden($('wreathPhotoImg'), !has);
    setHidden($('wreathPlaceholder'), has);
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
        showNote('Photo added! View it in the golden wreath on Wishes.');
        triggerGoldFlareBurst(W * 0.5, H * 0.45, 7); buzz(20);
      };
      img.onerror = () => showNote('Could not load that image. Please try another photo.');
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  /* ==========================================================================
     Slow, Cinematic, Full-Phonk Connected Auto-Tour
     ZERO funny/laughing audio. Generous reading time on every beat.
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
    ['intro', 'storyXmas', 'storyBye', 'storyCount', 'greet', 'xmas', 'santa', 'memories'].forEach((id) => setHidden($(id), true));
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
    // Run #1 defaults to Phonk Motivation; every repeat rotates songs when Auto Mix is ON
    if (tourRunCount > 1 && autoMix) {
      playNextTrack({ reason: 'repeat', fadeOutMs: 180, fadeInMs: 750 });
    } else if (!manualTrackLock && tourRunCount === 1) {
      switchTrack('phonk', { auto: true, fadeOutMs: 120, fadeInMs: 650 });
    }
    runStoryXmas({ chain: true });
  }

  function runStoryXmas({ chain = true } = {}) {
    clearTimers(storyTimers);
    storyRunning = true;
    activeScreen = 'storyXmas';
    hideAllStages();
    setHidden($('dock'), true);
    setHidden($('storyXmas'), false);
    setHidden($('tourControls'), false);
    setHidden($('skipStory'), false);
    setProgress(8);

    $('storyXmasSub').textContent = displayName
      ? `Merry Christmas, ${displayName}! The journey begins...`
      : 'Warm lights, golden stars & festive magic ✨';

    playSfx('xmasBell', 0.72);
    later(() => playSfx('sleighBells', 0.45), 900, storyTimers);
    triggerGoldFlareBurst(W * 0.5, H * 0.36, 8);
    fgCrackerBurst(W * 0.5, H * 0.36, small ? 18 : 28, GOLD_PALETTE);

    if (chain && autoTourActive) {
      later(() => runStoryPhonk({ chain: true }), calm ? 4600 : 6800, storyTimers);
    } else if (!chain) {
      later(() => enterMainGreeting({ withDrop: false, autoAdvance: false }), calm ? 4800 : 6800, storyTimers);
    }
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
    setProgress(22);

    playSfx('recordScratch', 0.65);
    if (!chain && !manualTrackLock) switchTrack('phonk', { auto: true, fadeOutMs: 100, fadeInMs: 320 });

    $('newsBadge').textContent = 'LOCK IN • 2027';
    $('byeHeadline').textContent = '2026 IS OVER...';
    $('byePunch').textContent = '';
    $('byeTag').textContent = '';
    retriggerAnim($('byeHeadline'), 'pop');
    triggerGoldFlareBurst(W * 0.5, H * 0.42, 7);

    later(() => {
      $('byePunch').textContent = 'Every setback built your comeback.';
      retriggerAnim($('byePunch'), 'pop');
      playSfx('impactBoom', 0.65);
      triggerGoldFlareBurst(W * 0.5, H * 0.52, 8);
      fgCrackerBurst(W * 0.5, H * 0.52, small ? 18 : 26, GOLD_PALETTE);
      buzz(20);
    }, calm ? 2200 : 3200, storyTimers);

    later(() => {
      $('byeTag').textContent = 'NO EXCUSES. TIME TO DOMINATE 2027.';
      playSfx('whoosh', 0.72);
      show(4, 280, 0.48);
      triggerGoldFlareBurst(W * 0.5, H * 0.44, 10);
      spawnGoldenMeteor();
      buzz(24);
    }, calm ? 4400 : 6400, storyTimers);

    if (chain && autoTourActive) {
      later(() => runStoryCountdown({ autoAdvance: true }), calm ? 6800 : 9600, storyTimers);
    } else if (!chain) {
      later(() => enterMainGreeting({ withDrop: true, autoAdvance: false }), calm ? 6800 : 9600, storyTimers);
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
    setProgress(35);

    $('countEyebrow').textContent = 'WAIT...';
    $('countLead').textContent = '2027 IS ALMOST HERE!';
    const numEl = $('countNum');
    numEl.classList.remove('is-word');

    const stepMs = calm ? 750 : 1250;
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
        fgCrackerBurst(W * 0.5, H * 0.5, 16 + idx * 5, GOLD_PALETTE);
        setProgress(35 + (idx + 1) * 2.4);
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
      fgCrackerBurst(W * 0.5, H * 0.48, small ? 36 : 56, CELEBRATION_PALETTE);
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
    setProgress(52);

    if (withDrop) {
      playSfx('impactBoom', 0.65);
      show(7, 360, 0.6);
      triggerGoldFlareBurst(W * 0.5, H * 0.4, 12);
      fgCrackerBurst(W * 0.5, H * 0.4, small ? 32 : 52, CELEBRATION_PALETTE);
      later(() => { textFire('HAPPY NEW YEAR', 2.6); textFire('2027', 0); }, 350);
    }

    buildPersonalizedName(displayName || formatName(rawName) || 'Friend');
    wishIdx = 0;
    const msgEl = $('msg');
    msgEl.classList.remove('is-swapping', 'is-settled');
    msgEl.textContent = WISHES[0];
    $('xmasWish').textContent = XMAS_WISHES[0];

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
        goldenHaloAroundRect(nameRect, small ? 16 : 28);
        triggerGoldFlareBurst(nameRect.left + nameRect.width / 2, nameRect.top + nameRect.height / 2, 6);
        const w = clientToWorld(nameRect.left + nameRect.width / 2, nameRect.top + nameRect.height / 2);
        launch(clamp(w.x, -HW * 0.65, HW * 0.65), clamp(w.y + 1.1, 0, HH * 0.75), 'glitter', 0.52);
      }, 750);
    });

    if (autoAdvance && autoTourActive) {
      later(() => { if (autoTourActive) cycleWish({ silentFx: true }); }, 4600, storyTimers);
      later(() => { if (autoTourActive) cycleWish({ silentFx: true }); }, 9200, storyTimers);
      later(() => { if (autoTourActive) autoShowXmas(); }, 14200, storyTimers);
    } else {
      startAmbientWishLoop();
    }
  }

  function autoShowXmas() {
    if (!autoTourActive) return;
    showScreen('xmas', { keepAuto: true });
    setProgress(66);
    xmasWishIdx = 0;
    $('xmasWish').textContent = XMAS_WISHES[0];
    later(() => { if (autoTourActive) { sparkleTree(); cycleXmasWish(); } }, 3800, storyTimers);
    later(() => { if (autoTourActive) { sparkleTree(); cycleXmasWish(); } }, 7600, storyTimers);
    later(() => { if (autoTourActive) autoShowSanta(); }, 11400, storyTimers);
  }

  function autoShowSanta() {
    if (!autoTourActive) return;
    showScreen('santa', { keepAuto: true });
    setProgress(79);
    giftIdx = 0;
    $('giftReveal').textContent = '';
    // Slow, comfortable gift reveals one by one (every 3.8s!)
    later(() => { if (autoTourActive) openSantaGift(); }, 1400, storyTimers);
    later(() => { if (autoTourActive) openSantaGift(); }, 5200, storyTimers);
    later(() => { if (autoTourActive) openSantaGift(); }, 9000, storyTimers);
    later(() => { if (autoTourActive) openSantaGift(); }, 12800, storyTimers);
    later(() => { if (autoTourActive) autoShowMemories(); }, 16800, storyTimers);
  }

  function autoShowMemories() {
    if (!autoTourActive) return;
    showScreen('memories', { keepAuto: true });
    setProgress(91);
    const cards = Array.from(document.querySelectorAll('.blessing-card'));
    cards.forEach((c) => c.classList.remove('is-open'));
    cards.forEach((card, i) => {
      later(() => { if (autoTourActive) revealBlessingCard(card); }, 1800 + i * 3800, storyTimers);
    });
    later(() => {
      if (!autoTourActive) return;
      setProgress(100);
      autoTourActive = false;
      updateAutoChip();
      startSurprise({ returnAfter: true });
      startAmbientWishLoop();
    }, 15000, storyTimers);
  }

  /* ==========================================================================
     Screen Navigation
     ========================================================================== */

  function showScreen(name, { keepAuto = false } = {}) {
    if (!SCREEN_ORDER.includes(name)) return;
    if (!keepAuto) pauseAutoTour({ keepScreen: false });
    endSurprise();
    activeScreen = name;

    SCREEN_ORDER.forEach((id) => setHidden($(id), id !== name));
    if (name === 'greet') {
      $('greet').classList.add('is-revealed');
      greetingReady = true;
    }
    setActiveDock(name);
    triggerGoldFlareBurst(W * 0.5, H * 0.34, 6);
    fgCrackerBurst(W * 0.5, H * 0.35, 18, GOLD_PALETTE);
    buzz(14);
  }

  /* ==========================================================================
     Countdowns, Wishes, Tree, Gifts, Blessings & SOLO Grand Finale
     ========================================================================== */

  function formatCountdown(targetMs) {
    const diff = targetMs - Date.now();
    if (diff <= 0) return 'Happening Now! ✨';
    const d = Math.floor(diff / 86400000), h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000), s = Math.floor((diff % 60000) / 1000);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d}d ${pad(h)}h ${pad(m)}m ${pad(s)}s`;
  }

  function updateCountdowns() {
    $('cdXmas').textContent = formatCountdown(new Date('2026-12-25T00:00:00').getTime());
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
    goldenBurstAt(w.x, w.y, small ? 48 : 96, 0.11);
    triggerGoldFlareBurst(cx, cy, 10);
    fgCrackerBurst(cx, cy, small ? 28 : 44, GOLD_PALETTE);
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
    const text = next.startsWith('May ') && displayName && wishIdx % 2 === 0
      ? `Dear ${displayName}, ${next[0].toLowerCase()}${next.slice(1)}`
      : next;
    msgEl.classList.remove('is-settled');
    msgEl.classList.add('is-swapping');
    wishSwapTimer = setTimeout(() => {
      msgEl.textContent = text;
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

  function cycleXmasWish() {
    const el = $('xmasWish');
    xmasWishIdx = (xmasWishIdx + 1) % XMAS_WISHES.length;
    el.classList.add('is-swapping');
    later(() => { el.textContent = XMAS_WISHES[xmasWishIdx]; el.classList.remove('is-swapping'); }, 240);
  }

  function sparkleTree() {
    const modes = ['gold', 'emerald', 'ruby'];
    treeGlowIdx = (treeGlowIdx + 1) % modes.length;
    $('xmas').dataset.glow = modes[treeGlowIdx];
    const r = $('xmasTreeBtn').getBoundingClientRect();
    triggerGoldFlareBurst(r.left + r.width * 0.5, r.top + r.height * 0.34, 8);
    fgCrackerBurst(r.left + r.width * 0.5, r.top + r.height * 0.38, small ? 24 : 38, GOLD_PALETTE);
    playSfx('xmasBell', 0.6); buzz(18);
  }

  function openSantaGift() {
    const btn = $('giftBtn'), r = btn.getBoundingClientRect();
    retriggerAnim(btn, 'is-pop');
    const msg = SANTA_GIFTS[giftIdx % SANTA_GIFTS.length];
    giftIdx++;
    $('giftReveal').textContent = displayName ? msg.replace(':', ` for ${displayName}:`) : msg;
    $('giftCta').textContent = `Gift ${(giftIdx % SANTA_GIFTS.length) || SANTA_GIFTS.length} of ${SANTA_GIFTS.length} • Tap for next`;
    triggerGoldFlareBurst(r.left + r.width / 2, r.top + r.height * 0.4, 8);
    fgCrackerBurst(r.left + r.width / 2, r.top + r.height * 0.4, small ? 28 : 44, GOLD_PALETTE);
    playSfx('sleighBells', 0.55);
    launch(R(-HW * 0.5, HW * 0.5), 1.4, 'glitter', 0.46);
    buzz(22);
  }

  function revealBlessingCard(card) {
    card.querySelector('.blessing-back').textContent = BLESSINGS[card.dataset.theme] || DEFAULT_WISH;
    card.classList.add('is-open');
    const r = card.getBoundingClientRect();
    triggerGoldFlareBurst(r.left + r.width / 2, r.top + r.height / 2, 6);
    fgCrackerBurst(r.left + r.width / 2, r.top + r.height / 2, 22, GOLD_PALETTE);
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

    // Guarantee ZERO overlap from ANY active stage (#memories, #greet, #xmas, #santa)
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
      goldenBurstAt(0, 1.2, small ? 70 : 140, 0.13);
      triggerGoldFlareBurst(W * 0.5, H * 0.42, 14);
      spawnGoldenMeteor();
      fgCrackerBurst(W * 0.5, H * 0.42, small ? 38 : 62, GOLD_PALETTE);
      overlay.classList.add('is-showing');

      for (let i = 0; i < 10; i++) {
        later(() => {
          if (!surpriseActive) return;
          const side = i % 2 === 0 ? -1 : 1;
          launch(side * R(HW * 0.25, HW * 0.8), R(0.4, HH * 0.74), pick(['willow', 'glitter', 'chrys']), 0.42);
          if (i % 2 === 1) {
            triggerGoldFlareBurst(R(W * 0.2, W * 0.8), R(H * 0.22, H * 0.62), 6);
            fgCrackerBurst(R(W * 0.18, W * 0.82), R(H * 0.22, H * 0.62), small ? 18 : 28, GOLD_PALETTE);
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
        else if (activeScreen === 'xmas') autoShowXmas();
        else if (activeScreen === 'santa') autoShowSanta();
        else if (activeScreen === 'memories') autoShowMemories();
        else startFullAutoTour();
      }
    });

    $('skipStory').addEventListener('click', () => {
      pauseAutoTour({ keepScreen: false });
      enterMainGreeting({ withDrop: true, autoAdvance: false });
    });

    $('replayTourBtn').addEventListener('click', () => startFullAutoTour());
    $('replayXmasBtn').addEventListener('click', () => { pauseAutoTour({ keepScreen: false }); runStoryXmas({ chain: false }); });
    $('replayByeBtn').addEventListener('click', () => { pauseAutoTour({ keepScreen: false }); runStoryPhonk({ chain: false }); });
    $('fireBarrageBtn').addEventListener('click', () => {
      show(8, 260, 0.55);
      triggerGoldFlareBurst(W * 0.3, H * 0.38, 7);
      triggerGoldFlareBurst(W * 0.7, H * 0.38, 7);
      fgCrackerBurst(W * 0.5, H * 0.4, 30, GOLD_PALETTE);
      playSfx('impactBoom', 0.58); buzz(24);
    });

    const openPicker = () => { pauseAutoTour({ keepScreen: true }); $('photoInput').click(); };
    $('introPhotoBtn').addEventListener('click', () => $('photoInput').click());
    $('memPhotoBtn').addEventListener('click', openPicker);
    $('greetPhotoBadge').addEventListener('click', () => showScreen('memories'));
    $('wreathFrame').addEventListener('click', openPicker);
    $('wreathFrame').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPicker(); } });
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
    $('wishBtn').addEventListener('click', () => cycleWish());

    $('more').addEventListener('click', () => startSurprise({ returnAfter: false }));
    $('surprise').addEventListener('click', () => { if (surpriseActive) endSurprise(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && surpriseActive) endSurprise(); });

    $('xmasTreeBtn').addEventListener('click', sparkleTree);
    $('treeSparkBtn').addEventListener('click', sparkleTree);
    $('xmasWish').addEventListener('click', cycleXmasWish);
    $('xmasWish').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cycleXmasWish(); } });
    $('goSantaBtn').addEventListener('click', () => showScreen('santa'));
    $('giftBtn').addEventListener('click', openSantaGift);
    $('giftBurstBtn').addEventListener('click', openSantaGift);
    $('goWishesBtn').addEventListener('click', () => showScreen('memories'));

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
      fgCrackerBurst(e.clientX, e.clientY, small ? 18 : 28, GOLD_PALETTE);
      buzz(14);
      if (ren) {
        const ray = new THREE.Raycaster(); ray.setFromCamera({ x, y }, cam);
        const hit = ray.intersectObjects(balloons.filter((b) => b.visible), true).find((h) => h.object.isMesh);
        if (hit) { const b = hit.object.parent; b.visible = false; explode(b.position.x, b.position.y, 'glitter', 0.6); return; }
      }
      launch(x * HW, y * HH, undefined, 0.7);
    });

    document.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, input, select, label, #audio')) return;
      const now = performance.now();
      fgCrackerBurst(e.clientX, e.clientY, small ? 12 : 18, GOLD_PALETTE);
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
      if (activeScreen === 'intro' || storyRunning || surpriseActive || e.target.closest('input, select, button, #audio')) { touchActive = false; return; }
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
      const open = $('audio').classList.toggle('is-open');
      $('audioToggle').setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#audio') && $('audio').classList.contains('is-open')) {
        $('audio').classList.remove('is-open'); $('audioToggle').setAttribute('aria-expanded', 'false');
      }
    });
    $('track').addEventListener('change', (e) => {
      switchTrack(e.target.value, { auto: false });
      if (audio.userMuted && !audio.hasInteracted) enableAudio({ fadeMs: 1200 });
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

  buildHeadingSpans();
  buildYearDigits();
  buildTreeBulbs();
  updateMuteButton();
  updateAutoMixButton();
  updateCountdowns();
  countdownTimer = setInterval(updateCountdowns, 1000);
  addEventListener('pagehide', () => clearInterval(countdownTimer));

  try { build(); } catch (e) { ren = null; showNote('3D effects are unavailable on this device.'); }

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
})();
