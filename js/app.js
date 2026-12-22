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
    'Happy New Year 2027 & Merry Christmas! No excuses, bigger dreams, and unstoppable wins ahead!';

  // 12 inspiring + relatable viral-style New Year wishes (auto-shown one by one!)
  const WISHES = [
    DEFAULT_WISH,
    'No excuses. 2027 is YOUR year to level up.',
    'May your discipline beat every distraction this year.',
    'Build in silence. Let 2027 make the noise.',
    'May your bank balance grow faster than your pending tasks!',
    'Same friends, bigger dreams, unforgettable memories!',
    'Every setback in 2026 was setup for your 2027 comeback.',
    'Stay hungry. Stay humble. Make them proud in 2027.',
    'May every "kal se pakka" finally become reality in 2027!',
    'One brave decision this year can change your entire life.',
    'Wishing you good health, loud laughs, and fearless focus!',
    'Keep showing up. Your breakthrough is closer than you think.'
  ];

  const XMAS_WISHES = [
    'May twinkling lights fill your home with peace, warmth, and laughter.',
    'Wishing you cozy nights, sweet memories, and magic under the tree.',
    'May every wish beneath the Christmas star come true for you.',
    'Sending you warm hugs, festive cheer, and endless joy this Christmas.'
  ];

  const SANTA_GIFTS = [
    '🎁 Gift 1: Unstoppable confidence & surprise good news all year long!',
    '🔥 Gift 2: Big wins, sharp focus & fearless energy throughout 2027!',
    '🌟 Gift 3: Good health, loyal friends & peaceful golden mornings!',
    '💛 Gift 4: Dreams turning real & bank balance hitting new highs!'
  ];

  const BLESSINGS = {
    love: 'May love surround you, calm your heart, and fill your home with warmth.',
    success: 'May every effort blossom into proud milestones and bold new chapters in 2027.',
    joy: 'May spontaneous laughter, starry nights, and happy surprises follow you everywhere.'
  };

  // Verified local music tracks (comedy audio completely removed!)
  const TRACKS = {
    phonk: 'assets/audio/phonk.mp3',
    hiphop: 'assets/audio/hiphop.mp3',
    newyear: 'assets/audio/music.mp3',
    indian: 'assets/audio/india.mp3',
    xmasDance: 'assets/audio/xmas-dance.mp3',
    santaMagic: 'assets/audio/santa-magic.mp3'
  };

  // Verified local Mixkit SFX clips (no sad trombone / crowd laugh)
  const SFX_FILES = {
    xmasBell: 'assets/audio/sfx/xmas-bell.mp3',
    sleighBells: 'assets/audio/sfx/sleigh-bells.mp3',
    recordScratch: 'assets/audio/sfx/record-scratch.mp3',
    impactBoom: 'assets/audio/sfx/impact-boom.mp3',
    whoosh: 'assets/audio/sfx/whoosh.mp3',
    partyHorn: 'assets/audio/sfx/party-horn.mp3',
    cheer: 'assets/audio/sfx/cheer.mp3'
  };

  // Optional drop-in natural voice notes (see assets/audio/voices/README.md)
  const VOICES_ENABLED = false;
  const VOICE_FILES = {
    bye1: 'assets/audio/voices/bye-1.mp3',
    bye2: 'assets/audio/voices/bye-2.mp3',
    bye3: 'assets/audio/voices/bye-3.mp3',
    ny1: 'assets/audio/voices/ny-1.mp3',
    ny2: 'assets/audio/voices/ny-2.mp3',
    ny3: 'assets/audio/voices/ny-3.mp3'
  };

  const SCREEN_ORDER = ['greet', 'xmas', 'santa', 'memories'];
  const SCREEN_DEFAULT_TRACK = {
    greet: 'newyear',
    xmas: 'santaMagic',
    santa: 'xmasDance',
    memories: 'hiphop'
  };

  const AUDIO_CONFIG = {
    greetingBoost: 1.18,
    surpriseBoost: 1.24,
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
     Multi-Channel Audio Engine (Phonk, Hip-Hop, New Year, Indian, Christmas)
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
    sfxCache: {},
    activeVoice: null
  };

  function setupMusicElement() {
    if (audio.musicEl) return audio.musicEl;
    const el = new Audio();
    el.src = TRACKS[audio.currentTrack] || TRACKS.phonk;
    el.loop = true;
    el.preload = 'metadata';
    el.volume = 0;
    el.playsInline = true;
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

  function preloadEssentialSfx() {
    ['xmasBell', 'sleighBells', 'recordScratch', 'impactBoom', 'whoosh', 'partyHorn', 'cheer'].forEach((k) => {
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

  function setMusicMoodScale(scale, fadeMs = 1100) {
    audio.musicGainScale = scale;
    if (!audio.musicStarted || audio.userMuted || !audio.musicEl || audio.musicEl.paused) return;
    fadeMusicTo(getDesiredMusicVolume(), fadeMs);
  }

  function switchTrack(key, { auto = false, fadeOutMs = 240, fadeInMs = 850, seekSec = 0 } = {}) {
    if (!TRACKS[key]) return;
    if (auto && manualTrackLock) return;
    if (key === audio.currentTrack && audio.musicEl && !audio.musicEl.paused) {
      $('track').value = key;
      return;
    }
    audio.currentTrack = key;
    audio.musicBad = false;
    $('track').value = key;
    if (!auto) manualTrackLock = true;

    const el = setupMusicElement();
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

  function enableAudio({ fadeMs = 1300 } = {}) {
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

  function stopVoice() {
    if (audio.activeVoice) {
      try { audio.activeVoice.pause(); audio.activeVoice.currentTime = 0; } catch {}
      audio.activeVoice = null;
    }
  }

  function playVoice(key) {
    if (!VOICES_ENABLED || audio.userMuted || !audio.hasInteracted) return;
    const url = VOICE_FILES[key];
    if (!url) return;
    stopVoice();
    const v = new Audio(url);
    v.volume = clamp(+$('ev').value * 0.95, 0, 1);
    audio.activeVoice = v;
    const prevScale = audio.musicGainScale;
    setMusicMoodScale(prevScale * 0.45, 220);
    const restore = () => {
      if (audio.activeVoice === v) { audio.activeVoice = null; setMusicMoodScale(prevScale, 400); }
    };
    v.addEventListener('ended', restore, { once: true });
    v.addEventListener('error', restore, { once: true });
    v.play().catch(restore);
  }

  function muteAudio() {
    audio.userMuted = true;
    stopVoice();
    if (audio.sfxGain && audio.ctx) audio.sfxGain.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.04);
    if (audio.musicEl && !audio.musicBad) {
      fadeMusicTo(0, 260, () => { if (audio.userMuted && audio.musicEl) audio.musicEl.muted = true; });
    }
    updateMuteButton();
  }

  function toggleAudio() {
    if (audio.userMuted) enableAudio({ fadeMs: audio.musicStarted ? 450 : 1300 });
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
    const s = ac.createBufferSource();
    const f = ac.createBiquadFilter();
    const g = ac.createGain();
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
      n.addColorStop(0, pick(['#4b3a9c18', '#1f6a9c14', '#8c3a7a12'])); n.addColorStop(1, '#0000');
      g.fillStyle = n; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < (w * h) / 1500; i++) {
      g.globalAlpha = R(0.15, 1); g.fillStyle = pick(['#fff', '#cfe0ff', '#ffe9c2']);
      const s = Math.random() < 0.03 ? 2 : 1; g.fillRect(R(0, w), R(0, h * 0.8), s, s);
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
     Background WebGL Scene (unchanged balloons, confetti, stars & fireworks)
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
    const pts = new T.Points(geo, new T.PointsMaterial({ map, size: 0.2, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    pts.frustumCulled = false; scene.add(pts);
    const sg = new T.BufferGeometry(), sp = [];
    for (let i = 0; i < 120; i++) sp.push(R(-25, 25), R(-4, 12), -12);
    sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
    stars = new T.Points(sg, new T.PointsMaterial({ map, size: 0.22, transparent: true, depthWrite: false }));
    scene.add(stars);
    const env = document.createElement('canvas'); env.width = 512; env.height = 256;
    const e = env.getContext('2d'), eg = e.createLinearGradient(0, 0, 0, 256);
    eg.addColorStop(0, '#26345f'); eg.addColorStop(0.5, '#8a6a55'); eg.addColorStop(1, '#120c18');
    e.fillStyle = eg; e.fillRect(0, 0, 512, 256); e.fillStyle = '#fff';
    [[60, 50, 30, 70], [250, 30, 90, 20], [400, 80, 20, 90]].forEach((a) => e.fillRect(...a));
    const et = new T.CanvasTexture(env); et.mapping = T.EquirectangularReflectionMapping;
    const pm = new T.PMREMGenerator(ren); scene.environment = pm.fromEquirectangular(et).texture;
    pm.dispose(); et.dispose();
    const sun = new T.DirectionalLight(0xffdca0, 0.8); sun.position.set(2, 3, 6);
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
      conf.setColorAt(i, new T.Color(pick([0xffd36b, 0xdfe6f2, 0xff5c7a, 0x6fc3ff, 0x8ef0b0])));
    }
    conf.visible = false; scene.add(conf);
  }

  /* ==========================================================================
     Foreground Canvas (#fx-front): Balloons, Crackers, Sparks & Snow
     ========================================================================== */

  const fg = { cv: null, g: null, dpr: 1, balloons: [], sparks: [], snow: [], lastAt: 0 };

  function makeFgBalloon(randomY = false) {
    const edgeMode = Math.random() < 0.84;
    const x = edgeMode ? (Math.random() < 0.5 ? R(0.03, 0.22) * W : R(0.78, 0.97) * W) : R(0.22, 0.78) * W;
    const kind = pick(['gold', 'gold', 'glass', 'champagne', 'crimson']);
    const r = small ? R(13, 21) : R(18, 32);
    return {
      x, y: randomY ? R(H * 0.1, H * 1.15) : H + r * 2.2 + R(10, 120),
      r, vy: R(22, 54) * (party ? 1.35 : 0.9), phase: R(0, Math.PI * 2), sway: R(8, 22), kind,
      alpha: kind === 'glass' ? R(0.36, 0.58) : edgeMode ? R(0.64, 0.86) : R(0.24, 0.4)
    };
  }

  function initForeground() {
    fg.cv = $('fx-front'); fg.g = fg.cv.getContext('2d');
    fg.balloons = Array.from({ length: small ? 6 : 10 }, () => makeFgBalloon(true));
    fg.snow = Array.from({ length: small ? 36 : 72 }, () => ({ x: R(0, W), y: R(0, H), r: R(1.1, 3.2), vy: R(24, 64), vx: R(-12, 16), phase: R(0, 6.28), alpha: R(0.35, 0.9) }));
  }

  function resizeForeground() {
    if (!fg.cv) return;
    fg.dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 2);
    fg.cv.width = Math.floor(W * fg.dpr); fg.cv.height = Math.floor(H * fg.dpr);
    fg.g.setTransform(fg.dpr, 0, 0, fg.dpr, 0, 0);
  }

  function fgCrackerBurst(cx, cy, count = 26, palette = ['#ffe8a3', '#ffc857', '#fff8dc', '#ff6e7f', '#72d6ff']) {
    if (calm || !fg.g) return;
    const cap = small ? 180 : 320;
    if (fg.sparks.length > cap) fg.sparks.splice(0, fg.sparks.length - cap);
    for (let i = 0; i < count; i++) {
      const a = R(0, Math.PI * 2), sp = R(55, small ? 210 : 280);
      const shape = Math.random() < 0.25 ? 'conf' : Math.random() < 0.28 ? 'star' : 'dot';
      fg.sparks.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - R(20, 90), life: R(0.55, 1.35), size: shape === 'conf' ? R(4, 7) : R(1.8, 3.8), color: pick(palette), rot: R(0, 6.28), vrot: R(-8, 8), shape });
    }
  }

  function drawFgBalloon(g, b, t) {
    const sx = b.x + Math.sin(t * 0.9 + b.phase) * b.sway, rx = b.r, ry = b.r * 1.24;
    g.save(); g.globalAlpha = b.alpha; g.translate(sx, b.y); g.rotate(Math.sin(t * 0.7 + b.phase) * 0.08);
    g.strokeStyle = 'rgba(235, 210, 152, 0.45)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, ry + 2); g.bezierCurveTo(Math.sin(t * 1.6 + b.phase) * 8, ry + 26, -Math.sin(t * 1.2 + b.phase) * 10, ry + 52, 4, ry + 84); g.stroke();
    const grad = g.createRadialGradient(-rx * 0.32, -ry * 0.34, rx * 0.1, 0, 0, ry * 1.05);
    if (b.kind === 'gold') { grad.addColorStop(0, '#fff7d4'); grad.addColorStop(0.28, '#f5c75a'); grad.addColorStop(0.7, '#a8701d'); grad.addColorStop(1, '#4a2d06'); }
    else if (b.kind === 'champagne') { grad.addColorStop(0, '#fffdf4'); grad.addColorStop(0.32, '#f0d9ad'); grad.addColorStop(0.75, '#a88959'); grad.addColorStop(1, '#463520'); }
    else if (b.kind === 'crimson') { grad.addColorStop(0, '#ffd4d8'); grad.addColorStop(0.3, '#e04a5a'); grad.addColorStop(0.75, '#861828'); grad.addColorStop(1, '#360711'); }
    else { grad.addColorStop(0, 'rgba(255,255,255,0.75)'); grad.addColorStop(0.4, 'rgba(195,220,255,0.32)'); grad.addColorStop(0.85, 'rgba(120,150,210,0.18)'); grad.addColorStop(1, 'rgba(40,60,110,0.42)'); }
    g.fillStyle = grad; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(-4, ry + 5); g.lineTo(4, ry + 5); g.lineTo(0, ry - 1); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255, 255, 255, 0.58)'; g.beginPath(); g.ellipse(-rx * 0.34, -ry * 0.34, rx * 0.2, ry * 0.32, 0.45, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  function renderForeground(ms) {
    const g = fg.g; if (!g) return;
    const dt = Math.min(0.05, fg.lastAt ? (ms - fg.lastAt) / 1000 : 0.016); fg.lastAt = ms; const t = ms / 1000;
    g.clearRect(0, 0, W, H); if (calm) return;
    const showMax = activeScreen === 'intro' ? Math.min(4, fg.balloons.length) : fg.balloons.length;
    for (let i = 0; i < showMax; i++) {
      const b = fg.balloons[i]; b.y -= b.vy * dt;
      if (b.y < -b.r * 3.5) fg.balloons[i] = makeFgBalloon(false);
      drawFgBalloon(g, fg.balloons[i], t);
    }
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
    if (fg.sparks.length) {
      const alive = [];
      for (let i = 0; i < fg.sparks.length; i++) {
        const p = fg.sparks[i]; p.life -= dt; if (p.life <= 0) continue;
        p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.965; p.vy = p.vy * 0.965 + 210 * dt; p.rot += p.vrot * dt;
        g.save(); g.globalAlpha = clamp(p.life / 0.55, 0, 1); g.translate(p.x, p.y); g.fillStyle = p.color;
        if (p.shape === 'conf') { g.rotate(p.rot); g.fillRect(-p.size * 0.7, -p.size * 0.38, p.size * 1.4, p.size * 0.76); }
        else if (p.shape === 'star') {
          g.rotate(p.rot); const s = p.size * 1.4;
          g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.28, -s * 0.28); g.lineTo(s, 0); g.lineTo(s * 0.28, s * 0.28); g.lineTo(0, s); g.lineTo(-s * 0.28, s * 0.28); g.lineTo(-s, 0); g.lineTo(-s * 0.28, -s * 0.28); g.closePath(); g.fill();
        } else { g.shadowColor = p.color; g.shadowBlur = 10; g.beginPath(); g.arc(0, 0, p.size, 0, Math.PI * 2); g.fill(); }
        g.restore(); alive.push(p);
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
     Fireworks & Particle Emitters
     ========================================================================== */

  function spark(x, y, z, vx, vy, vz, c, life, o = {}) {
    P[head] = { x, y, z, vx, vy, vz, c, life, max: life, g: 0.0012, drag: 0.97, ...o };
    head = (head + 1) % MAX;
  }

  function explode(x, y, type = pick(['chrys', 'peony', 'willow', 'ring', 'glitter', 'multi']), gainMul = 1) {
    playSfx('boom', gainMul);
    if (!calm && Math.random() < 0.58) {
      const pt = worldToClient(x, y);
      if (pt.x > 0 && pt.x < W && pt.y > 0 && pt.y < H) {
        fgCrackerBurst(pt.x, pt.y, small ? 14 : 22, ['#ffe9a8', '#ffca5f', '#fff8df', '#ff8aa0', '#8cd9ff']);
      }
    }
    if (!ren) return;
    const hue = type === 'willow' || type === 'glitter' ? 0.11 : Math.random(), n = small ? 110 : 260, tilt = R(0.3, 1.2);
    for (let i = 0; i < n; i++) {
      const a = R(0, 6.283), u = R(-1, 1), q = Math.sqrt(1 - u * u), s = type === 'peony' ? R(0.05, 0.11) : R(0.09, 0.12);
      let vx = Math.cos(a) * q * s, vy = u * s, vz = Math.sin(a) * q * s;
      if (type === 'ring') { vx = Math.cos(a) * 0.11; vy = Math.sin(a) * 0.11 * Math.cos(tilt); vz = Math.sin(a) * 0.11 * Math.sin(tilt); }
      const c = new THREE.Color().setHSL(type === 'multi' ? Math.random() : hue + R(-0.03, 0.03), 0.95, R(0.55, 0.72));
      spark(x, y, 0, vx, vy, vz, c, type === 'willow' ? R(130, 190) : R(60, 100), { trail: (type === 'chrys' || type === 'willow') && i % 2 === 0, flick: type === 'glitter', drag: type === 'willow' ? 0.955 : 0.97, g: type === 'willow' ? 0.0018 : 0.001 });
    }
  }

  function goldenBurstAt(wx, wy, count = 48, spread = 0.085) {
    if (!ren || calm) return;
    for (let i = 0; i < count; i++) {
      const a = R(0, 6.283), sp = R(spread * 0.25, spread), c = new THREE.Color().setHSL(0.11 + R(-0.025, 0.025), 0.95, R(0.62, 0.85));
      spark(wx + R(-0.18, 0.18), wy + R(-0.12, 0.12), 0.4, Math.cos(a) * sp, Math.sin(a) * sp, R(-0.02, 0.03), c, R(38, 76), { trail: i % 3 === 0, flick: true, drag: 0.95, g: 0.0009 });
    }
  }

  function goldenHaloAroundRect(rect, count = 20) {
    if (!ren || calm || !rect || rect.width === 0) return;
    for (let i = 0; i < count; i++) {
      const w = clientToWorld(rect.left + R(-8, rect.width + 8), rect.top + R(-6, rect.height + 6));
      const c = new THREE.Color().setHSL(0.115 + R(-0.02, 0.02), 0.92, R(0.68, 0.88));
      spark(w.x, w.y, 0.5, R(-0.008, 0.008), R(0.005, 0.02), 0, c, R(65, 115), { flick: true, drag: 0.992, g: -0.00018 });
    }
  }

  function launch(x = R(-HW * 0.8, HW * 0.8), y = R(0, HH * 0.8), type, gainMul = 1, onExplode) {
    if (!ren) { playSfx('boom', gainMul); if (onExplode) onExplode(); return; }
    const sy = -HH - 0.5, f = 55;
    rockets.push({ x, y: sy, vy: (y - sy) / f, f, type, gainMul, onExplode });
  }

  function show(n, gap = 320, gainMul = 0.82) {
    for (let i = 0; i < n; i++) later(() => launch(undefined, undefined, undefined, gainMul), i * gap + R(0, 180));
  }

  function textFire(text, y, scaleMul = 1) {
    if (!ren) { playSfx('boom', 0.9); return; }
    const cv = document.createElement('canvas'); cv.width = 600; cv.height = 100;
    const g = cv.getContext('2d'); g.font = '700 70px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 300, 50, 590);
    const d = g.getImageData(0, 0, 600, 100).data, k = (Math.min(HW * 1.8, 13) * scaleMul) / 600, step = small ? 5 : 4;
    const gold = new THREE.Color(0xffd77a);
    for (let py = 0; py < 100; py += step)
      for (let px = 0; px < 600; px += step)
        if (d[(py * 600 + px) * 4 + 3] > 128) spark(0, y, 0, 0, 0, 0, gold, 175, { tx: (px - 300) * k, ty: y + (50 - py) * k });
    playSfx('boom', 0.85);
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
        for (let k = 0; k < 2; k++) spark(r.x + R(-0.03, 0.03), r.y - R(0, 0.2), 0, 0, -0.01, 0, new THREE.Color(0xffc874), 22);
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
      stars.material.opacity = clamp(0.6 + Math.sin(t * 3) * 0.3 + (countIntensity - 1) * 0.25, 0.3, 1);
      for (let i = 0; i < balloons.length; i++) {
        const o = balloons[i], u = o.userData; o.position.y += u.v * (party ? 2.5 : 1) * countIntensity;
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
    dear.style.setProperty('--nstep', `${chars.length > 0 ? Math.min(48, Math.max(22, Math.floor(620 / chars.length))) : 40}ms`);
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
      [50, 14, '#fff2a6'], [44, 24, '#ff6b6b'], [56, 26, '#ffe078'],
      [39, 36, '#7dffb2'], [52, 39, '#ffd77a'], [63, 41, '#ff7b89'],
      [34, 49, '#ffd166'], [48, 52, '#88d4ff'], [62, 54, '#ffe89a'],
      [70, 57, '#ff6e7f'], [30, 62, '#ff8aa0'], [44, 65, '#ffe694'],
      [58, 67, '#7dffb2'], [73, 69, '#ffd166'], [28, 74, '#ffe078'],
      [46, 76, '#ff6b6b'], [64, 77, '#88d4ff']
    ].forEach(([x, y, color], i) => {
      const b = document.createElement('span'); b.className = 'tree-bulb';
      b.style.left = `${x}%`; b.style.top = `${y}%`; b.style.color = color; b.style.background = color;
      b.style.animationDelay = `${(i * 0.27).toFixed(2)}s`; wrap.appendChild(b);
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
        const maxSide = 640, scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(img.width * scale)); cv.height = Math.max(1, Math.round(img.height * scale));
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        applyPhoto(cv.toDataURL('image/jpeg', 0.86));
        showNote('Photo added! View it in the golden wreath on Wishes.');
        fgCrackerBurst(W * 0.5, H * 0.45, 28); buzz(20);
      };
      img.onerror = () => showNote('Could not load that image. Please try another photo.');
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  /* ==========================================================================
     SEAMLESS CONNECTED AUTO-TOUR (Zero Extra Clicks Needed!)
     Intro -> Xmas -> Phonk 2026->2027 Drop -> Countdown (5..1)
           -> Greeting (auto wishes) -> Xmas Tree (auto glow + wishes)
           -> Santa (auto opens ALL 4 gifts) -> Wishes & Photo (auto opens ALL 3 blessings)
           -> Grand Finale ("MAKE 2027 UNFORGETTABLE", 12s) -> Gentle Greeting loop
     ========================================================================== */

  function updateAutoChip() {
    const btn = $('autoToggleBtn');
    if (autoTourActive) {
      btn.textContent = '⏸ Pause Auto';
      btn.setAttribute('aria-pressed', 'false');
    } else {
      btn.textContent = '▶ Auto Play';
      btn.setAttribute('aria-pressed', 'true');
    }
  }

  function startAmbientWishLoop() {
    if (wishAutoInterval) clearInterval(wishAutoInterval);
    wishAutoInterval = setInterval(() => {
      if (autoTourActive && activeScreen === 'greet' && greetingReady && !surpriseActive && !document.hidden) {
        cycleWish({ silentFx: true });
      }
    }, 5200);
  }

  function hideAllStages() {
    ['intro', 'storyXmas', 'storyBye', 'storyCount', 'greet', 'xmas', 'santa', 'memories'].forEach((id) => setHidden($(id), true));
    document.body.classList.remove('bye-mode');
    countIntensity = 1;
  }

  function pauseAutoTour({ keepScreen = true } = {}) {
    clearTimers(storyTimers);
    stopVoice();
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
    autoTourActive = true;
    storyRunning = true;
    party = true;
    if (conf) conf.visible = true;
    setHidden($('tourControls'), false);
    setHidden($('storyProgress'), false);
    updateAutoChip();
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
      ? `Merry Christmas, ${displayName}! The celebration begins...`
      : 'Warm lights, snowy skies & festive magic ✨';

    if (!manualTrackLock) switchTrack('santaMagic', { auto: true, fadeOutMs: 160, fadeInMs: 700 });
    playSfx('xmasBell', 0.85);
    later(() => playSfx('sleighBells', 0.55), 550, storyTimers);
    fgCrackerBurst(W * 0.5, H * 0.35, small ? 18 : 26, ['#fff6d6', '#ffd166', '#ff6e7f', '#8ef0b0', '#ffffff']);

    if (chain && autoTourActive) {
      later(() => runStoryPhonk({ chain: true }), calm ? 3200 : 4800, storyTimers);
    } else if (!chain) {
      later(() => enterMainGreeting({ withDrop: false, autoAdvance: false }), calm ? 3400 : 4800, storyTimers);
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
    setProgress(20);

    // Beat 1: Vinyl scratch straight into HARD 808 PHONK MOTIVATION DROP!
    playSfx('recordScratch', 0.78);
    if (!manualTrackLock) switchTrack('phonk', { auto: true, fadeOutMs: 90, fadeInMs: 260, seekSec: 0 });
    playVoice('bye1');

    $('newsBadge').textContent = 'LOCK IN • 2027';
    $('byeHeadline').textContent = '2026 IS OVER...';
    $('byePunch').textContent = '';
    $('byeTag').textContent = '';
    retriggerAnim($('byeHeadline'), 'pop');

    // Beat 2: Cinematic bass impact + motivational line
    later(() => {
      $('byePunch').textContent = 'Every setback built your comeback.';
      retriggerAnim($('byePunch'), 'pop');
      playSfx('impactBoom', 0.65);
      playVoice('bye2');
      fgCrackerBurst(W * 0.5, H * 0.54, small ? 18 : 28, ['#ffd166', '#fff8dc', '#ffffff']);
      buzz(20);
    }, calm ? 1500 : 2200, storyTimers);

    // Beat 3: Pure viral reel hype line
    later(() => {
      $('byeTag').textContent = 'NO EXCUSES. TIME TO DOMINATE 2027.';
      playSfx('whoosh', 0.75);
      playVoice('bye3');
      show(4, 220, 0.52);
      fgCrackerBurst(W * 0.5, H * 0.44, small ? 24 : 38, ['#ffe8a3', '#ffbc42', '#fff8dc']);
      buzz(24);
    }, calm ? 3000 : 4500, storyTimers);

    if (chain && autoTourActive) {
      later(() => runStoryCountdown({ autoAdvance: true }), calm ? 4500 : 6900, storyTimers);
    } else if (!chain) {
      later(() => enterMainGreeting({ withDrop: true, autoAdvance: false }), calm ? 4500 : 6800, storyTimers);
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
    setProgress(32);

    $('countEyebrow').textContent = 'WAIT...';
    $('countLead').textContent = '2027 IS ALMOST HERE!';
    const numEl = $('countNum');
    numEl.classList.remove('is-word');

    const stepMs = calm ? 520 : 840;
    [5, 4, 3, 2, 1].forEach((n, idx) => {
      later(() => {
        countIntensity = 1 + (idx + 1) * 0.25;
        numEl.textContent = String(n);
        retriggerAnim(numEl, 'tick');
        playSfx('impactBoom', 0.42 + idx * 0.08);
        buzz(18 + idx * 4);
        launch(R(-HW * 0.7, HW * 0.7), R(0.3, HH * 0.72), idx >= 3 ? 'glitter' : 'chrys', 0.5);
        if (idx >= 2) launch(R(-HW * 0.7, HW * 0.7), R(0.2, HH * 0.72), 'willow', 0.45);
        fgCrackerBurst(W * 0.5, H * 0.5, 16 + idx * 6);
        setProgress(32 + (idx + 1) * 2.5);
      }, idx * stepMs, storyTimers);
    });

    later(() => {
      $('countEyebrow').textContent = 'HERE WE GO!';
      $('countLead').textContent = '';
      numEl.classList.add('is-word');
      numEl.textContent = 'WELCOME 2027!';
      retriggerAnim(numEl, 'tick');
      playSfx('whoosh', 0.85);
      playSfx('impactBoom', 0.88);
      show(6, 180, 0.72);
      fgCrackerBurst(W * 0.5, H * 0.48, small ? 38 : 60);
      buzz(36);
    }, 5 * stepMs, storyTimers);

    later(() => enterMainGreeting({ withDrop: true, autoAdvance: autoAdvance && autoTourActive }), 5 * stepMs + (calm ? 800 : 1300), storyTimers);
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
    setProgress(48);

    if (!manualTrackLock) switchTrack('newyear', { auto: true, fadeOutMs: 140, fadeInMs: 650 });
    if (withDrop) {
      playSfx('partyHorn', 0.72);
      playSfx('cheer', 0.78);
      playVoice('ny1');
      show(8, 280, 0.68);
      fgCrackerBurst(W * 0.5, H * 0.4, small ? 34 : 58);
      later(() => { textFire('HAPPY NEW YEAR', 2.6); textFire('2027', 0); }, 300);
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
        goldenHaloAroundRect(nameRect, small ? 14 : 26);
        const w = clientToWorld(nameRect.left + nameRect.width / 2, nameRect.top + nameRect.height / 2);
        launch(clamp(w.x, -HW * 0.65, HW * 0.65), clamp(w.y + 1.1, 0, HH * 0.75), 'glitter', 0.55);
      }, 650);
    });

    // Auto-show wishes one by one during the connected tour, then glide straight to Xmas Tree!
    if (autoAdvance && autoTourActive) {
      later(() => { if (autoTourActive) cycleWish({ silentFx: true }); }, 3200, storyTimers);
      later(() => { if (autoTourActive) cycleWish({ silentFx: true }); }, 6400, storyTimers);
      later(() => { if (autoTourActive) autoShowXmas(); }, 9800, storyTimers);
    } else {
      startAmbientWishLoop();
    }
  }

  function autoShowXmas() {
    if (!autoTourActive) return;
    showScreen('xmas', { keepAuto: true });
    setProgress(62);
    xmasWishIdx = 0;
    $('xmasWish').textContent = XMAS_WISHES[0];
    later(() => { if (autoTourActive) { sparkleTree(); cycleXmasWish(); } }, 2400, storyTimers);
    later(() => { if (autoTourActive) { sparkleTree(); cycleXmasWish(); } }, 4900, storyTimers);
    later(() => { if (autoTourActive) autoShowSanta(); }, 7600, storyTimers);
  }

  function autoShowSanta() {
    if (!autoTourActive) return;
    showScreen('santa', { keepAuto: true });
    setProgress(76);
    giftIdx = 0;
    $('giftReveal').textContent = '';
    // Automatically reveal ALL 4 Santa gifts one by one with crackers & bells!
    later(() => { if (autoTourActive) openSantaGift(); }, 1100, storyTimers);
    later(() => { if (autoTourActive) openSantaGift(); }, 3500, storyTimers);
    later(() => { if (autoTourActive) openSantaGift(); }, 5900, storyTimers);
    later(() => { if (autoTourActive) openSantaGift(); }, 8300, storyTimers);
    later(() => { if (autoTourActive) autoShowMemories(); }, 11200, storyTimers);
  }

  function autoShowMemories() {
    if (!autoTourActive) return;
    showScreen('memories', { keepAuto: true });
    setProgress(88);
    // Reset envelopes closed then auto-flip ALL 3 blessings one by one!
    const cards = Array.from(document.querySelectorAll('.blessing-card'));
    cards.forEach((c) => c.classList.remove('is-open'));
    cards.forEach((card, i) => {
      later(() => {
        if (!autoTourActive) return;
        revealBlessingCard(card);
      }, 1300 + i * 2400, storyTimers);
    });
    later(() => {
      if (!autoTourActive) return;
      setProgress(100);
      autoTourActive = false;
      updateAutoChip();
      startSurprise({ returnAfter: true });
      startAmbientWishLoop();
    }, 10200, storyTimers);
  }

  /* ==========================================================================
     Screen Navigation (manual taps pause auto gracefully)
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

    if (!manualTrackLock && SCREEN_DEFAULT_TRACK[name]) {
      switchTrack(SCREEN_DEFAULT_TRACK[name], { auto: true });
    }
    fgCrackerBurst(
      W * 0.5, H * 0.35, 20,
      name === 'xmas' || name === 'santa'
        ? ['#fff4cc', '#ff6e7f', '#ffd166', '#8ef0b0', '#ffffff']
        : ['#ffe8a3', '#ffc857', '#fff8dc', '#ff6e7f', '#72d6ff']
    );
    buzz(14);
  }

  /* ==========================================================================
     Countdowns, Interactive Wishes, Tree, Santa Gifts, Blessings & Finale
     ========================================================================== */

  function formatCountdown(targetMs) {
    const diff = targetMs - Date.now();
    if (diff <= 0) return 'Happening Now! 🎉';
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
    fgCrackerBurst(r.left + r.width / 2, r.top + r.height / 2, 16);
  }

  function triggerYearCelebration(clientX, clientY) {
    const yearEl = $('year2027'), rect = yearEl.getBoundingClientRect();
    const cx = typeof clientX === 'number' ? clientX : rect.left + rect.width / 2;
    const cy = typeof clientY === 'number' ? clientY : rect.top + rect.height / 2;
    const w = clientToWorld(cx, cy);
    retriggerAnim(yearEl, 'glow-burst');
    later(() => yearEl.classList.remove('glow-burst'), 1350);
    goldenBurstAt(w.x, w.y, small ? 45 : 90, 0.11);
    fgCrackerBurst(cx, cy, small ? 28 : 44);
    playSfx('boom', 0.65); buzz(22);
    [-2.2, 0.1, 2.3].forEach((dx, i) => {
      later(() => launch(clamp(w.x + dx + R(-0.35, 0.35), -HW * 0.85, HW * 0.85), clamp(w.y + R(0.6, 2.2), -0.5, HH * 0.78), i === 1 ? 'glitter' : 'willow', 0.55), i * 160);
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
    playVoice('ny2');
    wishSwapTimer = setTimeout(() => {
      msgEl.textContent = text;
      msgEl.classList.remove('is-swapping');
      msgEl.classList.add('is-settled');
      wishSwapTimer = null;
    }, calm ? 40 : 250);
    if (!silentFx) {
      const r = msgEl.getBoundingClientRect();
      fgCrackerBurst(r.left + r.width / 2, r.top + r.height / 2, 16);
      buzz(14);
    }
  }

  function cycleXmasWish() {
    const el = $('xmasWish');
    xmasWishIdx = (xmasWishIdx + 1) % XMAS_WISHES.length;
    el.classList.add('is-swapping');
    later(() => { el.textContent = XMAS_WISHES[xmasWishIdx]; el.classList.remove('is-swapping'); }, 220);
  }

  function sparkleTree() {
    const modes = ['gold', 'emerald', 'ruby'];
    treeGlowIdx = (treeGlowIdx + 1) % modes.length;
    $('xmas').dataset.glow = modes[treeGlowIdx];
    const r = $('xmasTreeBtn').getBoundingClientRect();
    fgCrackerBurst(r.left + r.width * 0.5, r.top + r.height * 0.38, small ? 28 : 44, ['#fff4b8', '#ffd166', '#ff6b6b', '#8ef0b0', '#ffffff']);
    playSfx('xmasBell', 0.65); buzz(18);
  }

  function openSantaGift() {
    const btn = $('giftBtn'), r = btn.getBoundingClientRect();
    retriggerAnim(btn, 'is-pop');
    const msg = SANTA_GIFTS[giftIdx % SANTA_GIFTS.length];
    giftIdx++;
    $('giftReveal').textContent = displayName ? msg.replace(':', ` for ${displayName}:`) : msg;
    $('giftCta').textContent = `Gift ${(giftIdx % SANTA_GIFTS.length) || SANTA_GIFTS.length} of ${SANTA_GIFTS.length} • Tap for more`;
    fgCrackerBurst(r.left + r.width / 2, r.top + r.height * 0.4, small ? 34 : 52, ['#ffe8a3', '#ff6e7f', '#ffd166', '#8ef0b0', '#ffffff']);
    playSfx('sleighBells', 0.62);
    launch(R(-HW * 0.5, HW * 0.5), 1.4, 'glitter', 0.48);
    buzz(24);
  }

  function revealBlessingCard(card) {
    card.querySelector('.blessing-back').textContent = BLESSINGS[card.dataset.theme] || DEFAULT_WISH;
    card.classList.add('is-open');
    const r = card.getBoundingClientRect();
    fgCrackerBurst(r.left + r.width / 2, r.top + r.height / 2, 24);
    playSfx('boom', 0.35); buzz(16);
  }

  function endSurprise() {
    clearTimers(surpriseTimers);
    surpriseActive = false;
    const overlay = $('surprise');
    overlay.classList.remove('is-showing', 'show-hint');
    setHidden(overlay, true);
    document.body.classList.remove('surprise-mode');
    if (party) setMusicMoodScale(AUDIO_CONFIG.greetingBoost, 1000);
  }

  function startSurprise({ returnAfter = false } = {}) {
    if (!displayName) return;
    clearTimers(surpriseTimers);
    surpriseActive = true;
    let revealed = false;

    const overlay = $('surprise');
    $('surpriseName').textContent = displayName;
    overlay.classList.remove('show-hint');
    setHidden(overlay, false);
    document.body.classList.add('surprise-mode');

    if (!audio.userMuted) {
      setMusicMoodScale(AUDIO_CONFIG.surpriseBoost, 900);
      playSfx('cheer', 0.72);
      playVoice('ny3');
    }
    buzz(28);

    const revealMessage = () => {
      if (!surpriseActive || revealed) return;
      revealed = true;
      goldenBurstAt(0, 1.2, small ? 65 : 130, 0.13);
      fgCrackerBurst(W * 0.5, H * 0.42, small ? 38 : 64, ['#fff7d4', '#ffd166', '#ffbc42', '#ffffff']);
      overlay.classList.add('is-showing');
      for (let i = 0; i < 9; i++) {
        later(() => {
          if (!surpriseActive) return;
          const side = i % 2 === 0 ? -1 : 1;
          launch(side * R(HW * 0.25, HW * 0.8), R(0.4, HH * 0.74), pick(['willow', 'glitter', 'chrys']), 0.42);
          if (i % 2 === 1) fgCrackerBurst(R(W * 0.18, W * 0.82), R(H * 0.22, H * 0.62), small ? 18 : 28);
        }, 400 + i * 1150, surpriseTimers);
      }
      later(() => { if (surpriseActive) overlay.classList.add('show-hint'); }, 2800, surpriseTimers);
      later(() => {
        endSurprise();
        if (returnAfter) showScreen('greet', { keepAuto: true });
      }, calm ? 7500 : 12000, surpriseTimers);
    };

    launch(0, 1.35, 'willow', 0.85, revealMessage);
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
      fgCrackerBurst(R(W * 0.2, W * 0.8), R(H * 0.2, H * 0.5), 26); buzz(22);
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
    // Submitting name launches the complete zero-click connected AUTO-TOUR!
    $('intro').addEventListener('submit', (e) => {
      e.preventDefault();
      rawName = $('who').value.trim();
      if (!rawName) return;
      displayName = formatName(rawName);
      $('who').blur();
      askShake();
      if (!audio.hasInteracted && audio.userMuted) enableAudio({ fadeMs: 900 });
      startFullAutoTour();
    });

    // Auto-Play / Pause toggle & Skip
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

    // Replay shortcuts on Wishes screen
    $('replayTourBtn').addEventListener('click', () => startFullAutoTour());
    $('replayXmasBtn').addEventListener('click', () => { pauseAutoTour({ keepScreen: false }); runStoryXmas({ chain: false }); });
    $('replayByeBtn').addEventListener('click', () => { pauseAutoTour({ keepScreen: false }); runStoryPhonk({ chain: false }); });
    $('fireBarrageBtn').addEventListener('click', () => {
      show(8, 220, 0.58);
      fgCrackerBurst(W * 0.3, H * 0.4, 24); fgCrackerBurst(W * 0.7, H * 0.4, 24);
      playSfx('partyHorn', 0.6); buzz(24);
    });

    // Photo upload triggers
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

    // Heading & 2027 interactions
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
          const c = new THREE.Color().setHSL(0.115 + R(-0.02, 0.02), 0.95, R(0.68, 0.9));
          spark(w.x + R(-0.08, 0.08), w.y + R(-0.08, 0.08), 0.5, R(-0.015, 0.015), R(-0.005, 0.018), 0, c, R(28, 52), { flick: true, drag: 0.96, g: 0.0005 });
        }
      }
    });
    yearEl.addEventListener('pointerleave', () => { yearEl.style.setProperty('--rx', '0deg'); yearEl.style.setProperty('--ry', '0deg'); });
    yearEl.addEventListener('click', (e) => triggerYearCelebration(e.clientX, e.clientY));
    yearEl.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); triggerYearCelebration(); } });

    // Wishes
    $('msg').addEventListener('click', () => cycleWish());
    $('msg').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cycleWish(); } });
    $('wishBtn').addEventListener('click', () => cycleWish());

    // Surprise reveal
    $('more').addEventListener('click', () => startSurprise({ returnAfter: false }));
    $('surprise').addEventListener('click', () => { if (surpriseActive) endSurprise(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && surpriseActive) endSurprise(); });

    // Xmas & Santa manual interactions
    $('xmasTreeBtn').addEventListener('click', sparkleTree);
    $('treeSparkBtn').addEventListener('click', sparkleTree);
    $('xmasWish').addEventListener('click', cycleXmasWish);
    $('xmasWish').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cycleXmasWish(); } });
    $('goSantaBtn').addEventListener('click', () => showScreen('santa'));
    $('giftBtn').addEventListener('click', openSantaGift);
    $('giftBurstBtn').addEventListener('click', openSantaGift);
    $('goWishesBtn').addEventListener('click', () => showScreen('memories'));

    // Blessing envelopes
    document.querySelectorAll('.blessing-card').forEach((card) => {
      card.addEventListener('click', () => {
        if (card.classList.contains('is-open')) card.classList.remove('is-open');
        else revealBlessingCard(card);
      });
    });

    // Bottom celebration dock
    document.querySelectorAll('#dock button').forEach((btn) => {
      btn.addEventListener('click', () => showScreen(btn.dataset.go));
    });

    // Replay & Share
    $('again').addEventListener('click', resetCelebration);
    $('share').addEventListener('click', async () => {
      const text = `Happy New Year 2027 from ${displayName || rawName}! ${SHARE_WISH}`;
      try {
        if (navigator.share) await navigator.share({ text });
        else { await navigator.clipboard.writeText(text); showNote('Greeting copied to clipboard.'); }
      } catch (e) { if (e.name !== 'AbortError') showNote(text, 6000); }
    });

    // Sky tap
    $('gl').addEventListener('click', (e) => {
      const x = (e.clientX / W) * 2 - 1, y = 1 - (e.clientY / H) * 2;
      fgCrackerBurst(e.clientX, e.clientY, small ? 20 : 30); buzz(14);
      if (ren) {
        const ray = new THREE.Raycaster(); ray.setFromCamera({ x, y }, cam);
        const hit = ray.intersectObjects(balloons.filter((b) => b.visible), true).find((h) => h.object.isMesh);
        if (hit) { const b = hit.object.parent; b.visible = false; explode(b.position.x, b.position.y, 'glitter', 0.65); return; }
      }
      launch(x * HW, y * HH, undefined, 0.72);
    });

    // Mobile tap/double-tap sparkle bursts
    document.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, input, select, label, #audio')) return;
      const now = performance.now();
      fgCrackerBurst(e.clientX, e.clientY, small ? 12 : 16, ['#fff3c4', '#ffd166', '#ffffff', '#ff99aa']);
      if (now - lastTapAt < 340) {
        const w = clientToWorld(e.clientX, e.clientY);
        launch(w.x, clamp(w.y + 0.8, 0, HH * 0.78), 'glitter', 0.5);
        fgCrackerBurst(e.clientX, e.clientY, small ? 26 : 38); buzz(24);
      }
      lastTapAt = now;
    });

    // Mobile swipe navigation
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

    // Audio controls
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
  updateCountdowns();
  countdownTimer = setInterval(updateCountdowns, 1000);
  addEventListener('pagehide', () => clearInterval(countdownTimer));

  try { build(); } catch (e) { ren = null; showNote('3D effects are unavailable on this device.'); }

  initForeground();
  fit();
  bindEvents();
  requestAnimationFrame(tick);

  later(() => launch(undefined, undefined, undefined, 0.5), 900);
  setInterval(() => {
    if (!document.hidden && !calm) {
      launch(undefined, undefined, undefined, party ? 0.45 : 0.35);
      if (party) later(() => launch(undefined, undefined, undefined, 0.4), 900);
    }
  }, 2200);
})();
