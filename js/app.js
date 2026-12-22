(() => {
  'use strict';

  /* ==========================================================================
     Utilities & configuration
     ========================================================================== */

  const $ = (id) => document.getElementById(id);
  const R = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const small = innerWidth < 700;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const DEFAULT_WISH = 'May your home be full of laughter and light.';
  const SHARE_WISH =
    'May your new year be filled with extraordinary opportunities, unforgettable memories, happiness, success, and dreams that finally come true.';

  const WISHES = [
    DEFAULT_WISH,
    'Your best story is still being written.',
    'Good things are on their way to you.',
    'This year, may courage meet opportunity.',
    'May every sunrise bring peace, purpose, and joy.',
    'Here is to bold dreams and unforgettable moments.',
    'May kindness guide you and quiet strength carry you.',
    'May 2027 reward your patience with brighter horizons.'
  ];

  // Audio paths — keep existing Web Audio firework/cracker thud intact without
  // requesting missing optional SFX files (avoids 404 console errors).
  // Flip the flags below if you later drop custom MP3s into assets/audio/.
  const AUDIO_CONFIG = {
    musicUrl: 'assets/audio/music.mp3',
    useCustomFireworkFile: false,
    fireworkUrl: 'assets/audio/firework.mp3',
    useCustomCheerFile: false,
    cheerUrl: 'assets/audio/cheer.mp3',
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
  let mx = 0;
  let my = 0;
  let timers = [];
  let surpriseTimers = [];
  let surpriseActive = false;
  let currentWish = DEFAULT_WISH;
  let wishSwapTimer = null;
  let lastTrailAt = 0;
  let lastShake = 0;
  let motionBound = false;
  let greetingReady = false;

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

  /* Auto-capitalize names cleanly: "aditya" -> "Aditya", "mary-jane" -> "Mary-Jane" */
  function formatName(input) {
    const cleaned = input.trim().replace(/\s+/g, ' ');
    if (!cleaned) return '';
    const isUniformCase = cleaned === cleaned.toLowerCase() || cleaned === cleaned.toUpperCase();
    const base = isUniformCase ? cleaned.toLowerCase() : cleaned;
    return base.replace(/(^|[\s'-])(\S)/g, (_, sep, ch) => sep + ch.toUpperCase());
  }

  /* ==========================================================================
     TASK 1 — Dual-channel audio engine
     Channel A: Background festive music (HTMLAudioElement with smooth fading,
                safe on both http:// and file://, single instance guard).
     Channel B: Existing Web Audio firework/cracker thud + optional SFX files.
     Music stays off until explicit user interaction.
     ========================================================================== */

  const audio = {
    ctx: null,
    sfxGain: null,
    musicEl: null,
    musicBad: false,
    hasInteracted: false,
    musicStarted: false,
    musicStarting: false,
    musicTarget: 0,
    musicGainScale: 1,
    fadeRaf: 0,
    userMuted: true,
    sfx: {
      boom: { el: null, bad: true },
      cheer: { el: null, bad: true }
    }
  };

  function setupMusicElement() {
    if (audio.musicEl || audio.musicBad) return audio.musicEl;
    const el = new Audio();
    el.src = AUDIO_CONFIG.musicUrl;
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
      if (!audio.userMuted) {
        $('note').textContent = 'Background music file could not be loaded. Sound effects remain active.';
      }
    });
    audio.musicEl = el;
    return el;
  }

  function setupOptionalSfx() {
    if (AUDIO_CONFIG.useCustomFireworkFile && !audio.sfx.boom.el) {
      const boom = new Audio(AUDIO_CONFIG.fireworkUrl);
      boom.preload = 'auto';
      audio.sfx.boom = { el: boom, bad: false };
      boom.addEventListener('error', () => {
        audio.sfx.boom.bad = true;
      });
    }
    if (AUDIO_CONFIG.useCustomCheerFile && !audio.sfx.cheer.el) {
      const cheer = new Audio(AUDIO_CONFIG.cheerUrl);
      cheer.preload = 'auto';
      audio.sfx.cheer = { el: cheer, bad: false };
      cheer.addEventListener('error', () => {
        audio.sfx.cheer.bad = true;
      });
    }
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
    if (audio.ctx.state === 'suspended') {
      audio.ctx.resume().catch(() => {});
    }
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
    const slider = clamp(+$('mv').value, 0, 1);
    return clamp(slider * audio.musicGainScale, 0, AUDIO_CONFIG.maxAutoVolume);
  }

  function fadeMusicTo(target, durationMs = 1200, onDone) {
    const el = audio.musicEl;
    if (!el || audio.musicBad) return;
    cancelFade();
    const clampedTarget = clamp(target, 0, 1);
    audio.musicTarget = clampedTarget;

    if (durationMs <= 0) {
      el.volume = clampedTarget;
      if (onDone) onDone();
      return;
    }

    const startVol = el.volume;
    const startAt = performance.now();

    const step = (now) => {
      const p = clamp((now - startAt) / durationMs, 0, 1);
      // Smooth ease-out curve for pleasant fade-in/out
      const eased = 1 - (1 - p) * (1 - p);
      el.volume = clamp(startVol + (clampedTarget - startVol) * eased, 0, 1);
      if (p < 1) {
        audio.fadeRaf = requestAnimationFrame(step);
      } else {
        audio.fadeRaf = 0;
        if (onDone) onDone();
      }
    };
    audio.fadeRaf = requestAnimationFrame(step);
  }

  function setMusicMoodScale(scale, fadeMs = 1400) {
    audio.musicGainScale = scale;
    if (!audio.musicStarted || audio.userMuted || !audio.musicEl || audio.musicEl.paused) return;
    fadeMusicTo(getDesiredMusicVolume(), fadeMs);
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

  function enableAudio({ fadeMs = 1800 } = {}) {
    audio.hasInteracted = true;
    audio.userMuted = false;
    ensureAudioContext();
    setupOptionalSfx();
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
            if (audio.userMuted) {
              el.muted = true;
              el.volume = 0;
            } else {
              fadeMusicTo(getDesiredMusicVolume(), fadeMs);
            }
          }).catch(() => {
            audio.musicStarting = false;
            audio.musicStarted = false;
            updateMuteButton();
          });
        } else {
          audio.musicStarting = false;
          audio.musicStarted = true;
          updateMuteButton();
          fadeMusicTo(getDesiredMusicVolume(), fadeMs);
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
    if (audio.sfxGain && audio.ctx) {
      audio.sfxGain.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.04);
    }
    if (audio.musicEl && !audio.musicBad) {
      fadeMusicTo(0, 260, () => {
        if (audio.userMuted && audio.musicEl) audio.musicEl.muted = true;
      });
    }
    updateMuteButton();
  }

  function toggleAudio() {
    if (audio.userMuted) {
      enableAudio({ fadeMs: audio.musicStarted ? 450 : 1800 });
    } else {
      muteAudio();
    }
  }

  function playSfx(kind, gainMul = 1) {
    if (audio.userMuted || !audio.ctx || audio.ctx.state !== 'running') return;
    const v = clamp(+$('ev').value * gainMul, 0, 1);
    if (v <= 0.001) return;

    const entry = audio.sfx[kind];
    if (entry && !entry.bad && entry.el) {
      const s = entry.el.cloneNode();
      s.volume = v;
      s.play().catch(() => {
        if (kind === 'boom') thud(v);
      });
      return;
    }
    if (kind === 'boom') thud(v);
  }

  /* Preserved existing firework / cracker Web Audio synthesis */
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
    s.buffer = b;
    f.frequency.value = 900;
    g.gain.value = v * 0.6;
    s.connect(f).connect(g).connect(audio.sfxGain || ac.destination);
    s.start();
  }

  /* ==========================================================================
     Painted night sky: nebula, stars, city skyline (unchanged design)
     ========================================================================== */

  function paintSky() {
    const cv = $('sky');
    const g = cv.getContext('2d');
    const w = (cv.width = innerWidth);
    const h = (cv.height = innerHeight);
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#01020a');
    bg.addColorStop(0.75, '#0a1435');
    bg.addColorStop(1, '#3a2440');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    for (let i = 0; i < 40; i++) {
      const x = R(0, w);
      const y = h * 0.45 - (x / w) * h * 0.3 + R(-90, 90);
      const r = R(60, 180);
      const n = g.createRadialGradient(x, y, 0, x, y, r);
      n.addColorStop(0, pick(['#4b3a9c18', '#1f6a9c14', '#8c3a7a12']));
      n.addColorStop(1, '#0000');
      g.fillStyle = n;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }

    for (let i = 0; i < (w * h) / 1500; i++) {
      g.globalAlpha = R(0.15, 1);
      g.fillStyle = pick(['#fff', '#cfe0ff', '#ffe9c2']);
      const s = Math.random() < 0.03 ? 2 : 1;
      g.fillRect(R(0, w), R(0, h * 0.8), s, s);
    }

    g.globalAlpha = 1;
    for (let x = 0; x < w; ) {
      const bw = R(18, 55);
      const bh = R(h * 0.04, h * 0.17);
      g.fillStyle = '#03040b';
      g.fillRect(x, h - bh, bw, bh);
      g.fillStyle = '#ffca6a';
      for (let yy = h - bh + 6; yy < h - 4; yy += 9) {
        for (let xx = x + 4; xx < x + bw - 4; xx += 8) {
          if (Math.random() < 0.16) {
            g.globalAlpha = R(0.3, 0.9);
            g.fillRect(xx, yy, 2, 3);
          }
        }
      }
      g.globalAlpha = 1;
      x += bw + 1;
    }
  }

  /* ==========================================================================
     WebGL scene: balloons, 2027 foil numbers, confetti, stars, fireworks
     (unchanged visual identity)
     ========================================================================== */

  const MAX = small ? 3500 : 9000;
  const P = new Array(MAX);
  let ren, scene, cam, geo, pos, col, conf, stars;
  const balloons = [];
  const flakes = [];
  let rockets = [];
  let head = 0;
  let tempObj = null;

  function build() {
    const T = THREE;
    tempObj = new T.Object3D();
    ren = new T.WebGLRenderer({ canvas: $('gl'), alpha: true, antialias: !small });
    ren.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
    scene = new T.Scene();
    cam = new T.PerspectiveCamera(45, 1, 0.1, 100);
    cam.position.z = 14;

    const dot = document.createElement('canvas');
    dot.width = dot.height = 64;
    const d = dot.getContext('2d');
    const gr = d.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, '#fff');
    gr.addColorStop(0.2, '#fffc');
    gr.addColorStop(1, '#fff0');
    d.fillStyle = gr;
    d.fillRect(0, 0, 64, 64);

    const map = new T.CanvasTexture(dot);
    const glow = (size) =>
      new T.PointsMaterial({
        map,
        size,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending
      });

    geo = new T.BufferGeometry();
    pos = new Float32Array(MAX * 3);
    col = new Float32Array(MAX * 3);
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    const pts = new T.Points(geo, glow(0.2));
    pts.frustumCulled = false;
    scene.add(pts);

    const sg = new T.BufferGeometry();
    const sp = [];
    for (let i = 0; i < 120; i++) sp.push(R(-25, 25), R(-4, 12), -12);
    sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
    stars = new T.Points(sg, new T.PointsMaterial({ map, size: 0.22, transparent: true, depthWrite: false }));
    scene.add(stars);

    // Studio reflections for foil balloons
    const env = document.createElement('canvas');
    env.width = 512;
    env.height = 256;
    const e = env.getContext('2d');
    const eg = e.createLinearGradient(0, 0, 0, 256);
    eg.addColorStop(0, '#26345f');
    eg.addColorStop(0.5, '#8a6a55');
    eg.addColorStop(1, '#120c18');
    e.fillStyle = eg;
    e.fillRect(0, 0, 512, 256);
    e.fillStyle = '#fff';
    [
      [60, 50, 30, 70],
      [250, 30, 90, 20],
      [400, 80, 20, 90]
    ].forEach((a) => e.fillRect(...a));
    const et = new T.CanvasTexture(env);
    et.mapping = T.EquirectangularReflectionMapping;
    const pm = new T.PMREMGenerator(ren);
    scene.environment = pm.fromEquirectangular(et).texture;
    pm.dispose();
    et.dispose();

    const sun = new T.DirectionalLight(0xffdca0, 0.8);
    sun.position.set(2, 3, 6);
    scene.add(sun, new T.AmbientLight(0x404060));

    const foil = (c, o = 1) =>
      new T.MeshStandardMaterial({ color: c, metalness: 1, roughness: 0.18, transparent: o < 1, opacity: o });
    const mats = [foil(0xffc65c), foil(0xdfe6f2), foil(0xf1d9b0), foil(0xbfd8ff, 0.35)];

    const ball = new T.SphereGeometry(0.55, 32, 32);
    ball.scale(1, 1.25, 1);
    const knot = new T.ConeGeometry(0.09, 0.14, 12);
    const line = new T.BufferGeometry().setFromPoints(
      new T.CatmullRomCurve3(
        [
          [0, -0.7, 0],
          [0.12, -1.3, 0],
          [-0.1, -1.9, 0],
          [0.05, -2.6, 0]
        ].map((a) => new T.Vector3(...a))
      ).getPoints(20)
    );
    const lm = new T.LineBasicMaterial({ color: 0xcbb98a, transparent: true, opacity: 0.5 });

    const addBalloon = (o, x, y) => {
      o.position.set(x, y, R(-2, 0.5));
      o.add(new T.Line(line, lm));
      o.userData = { x, v: R(0.004, 0.012), p: R(0, 6), push: 0 };
      scene.add(o);
      balloons.push(o);
    };

    for (let i = 0, n = small ? 12 : 28; i < n; i++) {
      const g = new T.Group();
      const m = mats[i % 4];
      g.add(new T.Mesh(ball, m));
      const k = new T.Mesh(knot, m);
      k.position.y = -0.73;
      g.add(k);
      g.scale.setScalar(R(0.55, 1.05));
      addBalloon(g, (i % 2 ? 1 : -1) * R(0.55, 1), R(-9, 9));
    }

    // Foil number balloons
    const shapes = {
      2: [
        [-0.4, 0.5],
        [-0.2, 0.75],
        [0.25, 0.75],
        [0.42, 0.45],
        [0.25, 0.1],
        [-0.42, -0.65],
        [0.45, -0.65]
      ],
      0: [
        [0, 0.75],
        [0.4, 0.45],
        [0.4, -0.35],
        [0, -0.65],
        [-0.4, -0.35],
        [-0.4, 0.45],
        [0, 0.75]
      ],
      7: [
        [-0.42, 0.75],
        [0.42, 0.75],
        [-0.15, -0.65]
      ]
    };
    [...'2027'].forEach((n, i) => {
      const g = new T.Group();
      const v = shapes[n].map((a) => new T.Vector3(a[0], a[1], 0));
      v.forEach((a, j) => {
        const s = new T.Mesh(new T.SphereGeometry(0.17, 16, 16), mats[0]);
        s.position.copy(a);
        g.add(s);
        if (j) g.add(new T.Mesh(new T.TubeGeometry(new T.LineCurve3(v[j - 1], a), 1, 0.17, 16), mats[0]));
      });
      g.scale.setScalar(0.6);
      g.userData.num = true;
      addBalloon(g, (i < 2 ? -1 : 1) * (i % 2 ? 0.62 : 0.88), -4 + i * 2);
    });

    const N = small ? 120 : 320;
    conf = new T.InstancedMesh(new T.PlaneGeometry(0.09, 0.16), new T.MeshBasicMaterial({ side: T.DoubleSide }), N);
    conf.frustumCulled = false;
    for (let i = 0; i < N; i++) {
      flakes.push({ x: R(-14, 14), y: R(6, 20), v: R(0.015, 0.04), r: R(0, 6), s: R(0.6, 1.4) });
      conf.setColorAt(i, new T.Color(pick([0xffd36b, 0xdfe6f2, 0xff5c7a, 0x6fc3ff, 0x8ef0b0])));
    }
    conf.visible = false;
    scene.add(conf);
  }

  function fit() {
    W = innerWidth;
    H = innerHeight;
    HW = (HH * W) / H;
    paintSky();
    if (ren) {
      ren.setSize(W, H, false);
      cam.aspect = W / H;
      cam.updateProjectionMatrix();
    }
  }

  /* Coordinate helper: viewport px -> WebGL z=0 plane */
  function clientToWorld(clientX, clientY) {
    const camZ = cam ? cam.position.z : 14;
    const hhAtZero = Math.tan(((45 * Math.PI) / 180) / 2) * camZ;
    const hwAtZero = (hhAtZero * W) / H;
    const nx = (clientX / W) * 2 - 1;
    const ny = 1 - (clientY / H) * 2;
    return { x: nx * hwAtZero, y: ny * hhAtZero };
  }

  /* ==========================================================================
     Fireworks & golden particle emitters
     ========================================================================== */

  function spark(x, y, z, vx, vy, vz, c, life, o = {}) {
    P[head] = { x, y, z, vx, vy, vz, c, life, max: life, g: 0.0012, drag: 0.97, ...o };
    head = (head + 1) % MAX;
  }

  function explode(x, y, type = pick(['chrys', 'peony', 'willow', 'ring', 'glitter', 'multi']), gainMul = 1) {
    playSfx('boom', gainMul);
    if (!ren) return;
    const hue = type === 'willow' || type === 'glitter' ? 0.11 : Math.random();
    const n = small ? 110 : 260;
    const tilt = R(0.3, 1.2);
    for (let i = 0; i < n; i++) {
      const a = R(0, 6.283);
      const u = R(-1, 1);
      const q = Math.sqrt(1 - u * u);
      const s = type === 'peony' ? R(0.05, 0.11) : R(0.09, 0.12);
      let vx = Math.cos(a) * q * s;
      let vy = u * s;
      let vz = Math.sin(a) * q * s;
      if (type === 'ring') {
        vx = Math.cos(a) * 0.11;
        vy = Math.sin(a) * 0.11 * Math.cos(tilt);
        vz = Math.sin(a) * 0.11 * Math.sin(tilt);
      }
      const c = new THREE.Color().setHSL(type === 'multi' ? Math.random() : hue + R(-0.03, 0.03), 0.95, R(0.55, 0.72));
      spark(x, y, 0, vx, vy, vz, c, type === 'willow' ? R(130, 190) : R(60, 100), {
        trail: (type === 'chrys' || type === 'willow') && i % 2 === 0,
        flick: type === 'glitter',
        drag: type === 'willow' ? 0.955 : 0.97,
        g: type === 'willow' ? 0.0018 : 0.001
      });
    }
  }

  function goldenBurstAt(wx, wy, count = 48, spread = 0.085) {
    if (!ren || calm) return;
    for (let i = 0; i < count; i++) {
      const a = R(0, 6.283);
      const sp = R(spread * 0.25, spread);
      const c = new THREE.Color().setHSL(0.11 + R(-0.025, 0.025), 0.95, R(0.62, 0.85));
      spark(wx + R(-0.18, 0.18), wy + R(-0.12, 0.12), 0.4, Math.cos(a) * sp, Math.sin(a) * sp, R(-0.02, 0.03), c, R(38, 76), {
        trail: i % 3 === 0,
        flick: true,
        drag: 0.95,
        g: 0.0009
      });
    }
  }

  function goldenHaloAroundRect(rect, count = 20) {
    if (!ren || calm || !rect || rect.width === 0) return;
    for (let i = 0; i < count; i++) {
      const cx = rect.left + R(-8, rect.width + 8);
      const cy = rect.top + R(-6, rect.height + 6);
      const w = clientToWorld(cx, cy);
      const c = new THREE.Color().setHSL(0.115 + R(-0.02, 0.02), 0.92, R(0.68, 0.88));
      spark(w.x, w.y, 0.5, R(-0.008, 0.008), R(0.005, 0.02), 0, c, R(65, 115), {
        flick: true,
        drag: 0.992,
        g: -0.00018
      });
    }
  }

  function launch(x = R(-HW * 0.8, HW * 0.8), y = R(0, HH * 0.8), type, gainMul = 1, onExplode) {
    if (!ren) {
      playSfx('boom', gainMul);
      if (onExplode) onExplode();
      return;
    }
    const sy = -HH - 0.5;
    const f = 55;
    rockets.push({ x, y: sy, vy: (y - sy) / f, f, type, gainMul, onExplode });
  }

  function show(n, gap = 350, gainMul = 0.85) {
    for (let i = 0; i < n; i++) {
      later(() => launch(undefined, undefined, undefined, gainMul), i * gap + R(0, 200));
    }
  }

  function textFire(text, y, scaleMul = 1) {
    if (!ren) {
      playSfx('boom', 0.9);
      return;
    }
    const cv = document.createElement('canvas');
    cv.width = 600;
    cv.height = 100;
    const g = cv.getContext('2d');
    g.font = '700 70px Georgia';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 300, 50, 590);
    const d = g.getImageData(0, 0, 600, 100).data;
    const k = (Math.min(HW * 1.8, 13) * scaleMul) / 600;
    const step = small ? 5 : 4;
    const gold = new THREE.Color(0xffd77a);
    for (let py = 0; py < 100; py += step) {
      for (let px = 0; px < 600; px += step) {
        if (d[(py * 600 + px) * 4 + 3] > 128) {
          spark(0, y, 0, 0, 0, 0, gold, 175, { tx: (px - 300) * k, ty: y + (50 - py) * k });
        }
      }
    }
    playSfx('boom', 0.85);
  }

  function tick(ms) {
    requestAnimationFrame(tick);
    if (!ren) return;
    const t = ms / 1000;

    if (rockets.length) {
      const nextRockets = [];
      for (let i = 0; i < rockets.length; i++) {
        const r = rockets[i];
        r.y += r.vy;
        for (let k = 0; k < 2; k++) {
          spark(r.x + R(-0.03, 0.03), r.y - R(0, 0.2), 0, 0, -0.01, 0, new THREE.Color(0xffc874), 22);
        }
        if (--r.f > 0) {
          nextRockets.push(r);
        } else {
          explode(r.x, r.y, r.type, r.gainMul);
          if (r.onExplode) r.onExplode();
        }
      }
      rockets = nextRockets;
    }

    const extra = [];
    for (let i = 0; i < MAX; i++) {
      const p = P[i];
      if (!p || p.life <= 0) {
        col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 0;
        continue;
      }
      p.life--;
      if (p.tx !== undefined) {
        const k = p.life > 50 ? 0.08 : 0;
        p.x += (p.tx - p.x) * k;
        p.y += (p.ty - p.y) * k;
        if (!k) p.y -= 0.008;
      } else {
        p.x += p.vx;
        p.y += p.vy;
        p.z += p.vz;
        p.vx *= p.drag;
        p.vy = p.vy * p.drag - p.g;
        p.vz *= p.drag;
        if (p.trail && p.life % 4 === 0) extra.push(p);
      }
      const b = Math.min(1, p.life / (p.max * 0.5)) * (p.flick && Math.random() < 0.4 ? 0.15 : 1);
      pos[i * 3] = p.x;
      pos[i * 3 + 1] = p.y;
      pos[i * 3 + 2] = p.z;
      col[i * 3] = p.c.r * b;
      col[i * 3 + 1] = p.c.g * b;
      col[i * 3 + 2] = p.c.b * b;
    }
    for (let i = 0; i < extra.length; i++) {
      const p = extra[i];
      spark(p.x, p.y, p.z, 0, 0, 0, p.c, 16);
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;

    if (!calm) {
      stars.material.opacity = 0.6 + Math.sin(t * 3) * 0.3;
      for (let i = 0; i < balloons.length; i++) {
        const o = balloons[i];
        const u = o.userData;
        o.position.y += u.v * (party ? 2.5 : 1);
        if (o.position.y > 9) {
          o.position.y = -9;
          o.visible = true;
        }
        const sx = u.x * Math.max(HW - 0.7, 2.2);
        if (Math.hypot(sx - mx * HW * 2, o.position.y + my * HH * 2) < 1.6) {
          u.push += Math.sign(sx - mx * HW * 2) * 0.02;
        }
        u.push *= 0.97;
        o.position.x = sx + Math.sin(t * 0.7 + u.p) * 0.25 + u.push;
        o.rotation.z = Math.sin(t + u.p) * 0.08;
        o.rotation.y = u.num ? Math.sin(t * 0.5 + u.p) * 0.4 : t * 0.2 + u.p;
      }
      if (party) {
        const wind = Math.sin(t * 0.6) * 0.015;
        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i];
          f.y -= f.v;
          f.x += wind + Math.sin(t * 3 + f.r) * 0.008;
          if (f.y < -7) {
            f.y = R(7, 11);
            f.x = R(-HW, HW);
          }
          tempObj.position.set(f.x, f.y, 1);
          tempObj.rotation.set(t * 3 + f.r, t * 2, f.r);
          tempObj.scale.setScalar(f.s);
          tempObj.updateMatrix();
          conf.setMatrixAt(i, tempObj.matrix);
        }
        conf.instanceMatrix.needsUpdate = true;
      }
    }

    cam.position.x += (mx * 1.2 - cam.position.x) * 0.03;
    cam.position.y += (-my * 0.8 - cam.position.y) * 0.03;
    cam.position.z += ((party ? 13 : 14) - cam.position.z) * 0.02;
    cam.lookAt(0, 0, 0);
    ren.render(scene, cam);
  }

  /* ==========================================================================
     TASK 2 — Alive typography builders & interactions
     ========================================================================== */

  function buildHeadingSpans() {
    const h = $('hnyTitle');
    const text = 'HAPPY NEW YEAR';
    h.textContent = '';
    h.setAttribute('aria-label', text);
    const frag = document.createDocumentFragment();
    let idx = 0;
    for (const ch of text) {
      const span = document.createElement('span');
      if (ch === ' ') {
        span.className = 'hny-char hny-space';
        span.textContent = '\u00a0';
      } else {
        span.className = 'hny-char';
        span.textContent = ch;
        span.style.setProperty('--i', String(idx));
        idx++;
      }
      span.setAttribute('aria-hidden', 'true');
      frag.appendChild(span);
    }
    h.appendChild(frag);
  }

  function buildYearDigits() {
    const el = $('year2027');
    el.textContent = '';
    const digits = '2027';
    const frag = document.createDocumentFragment();
    for (let i = 0; i < digits.length; i++) {
      const span = document.createElement('span');
      span.className = 'year-digit';
      span.textContent = digits[i];
      span.dataset.digit = String(i);
      span.style.setProperty('--d', String(i));
      span.setAttribute('aria-hidden', 'true');
      frag.appendChild(span);
    }
    el.appendChild(frag);
  }

  function buildPersonalizedName(formatted) {
    const dear = $('dear');
    dear.textContent = '';
    dear.setAttribute('aria-label', `Dear ${formatted},`);

    const frag = document.createDocumentFragment();

    const prefix = document.createElement('span');
    prefix.className = 'name-prefix';
    prefix.textContent = 'Dear\u00a0';
    prefix.setAttribute('aria-hidden', 'true');
    frag.appendChild(prefix);

    const chars = [...formatted];
    // Cap total letter-by-letter stagger so long names feel crisp, never slow
    const stepMs = chars.length > 0 ? Math.min(48, Math.max(22, Math.floor(620 / chars.length))) : 40;
    dear.style.setProperty('--nstep', `${stepMs}ms`);

    chars.forEach((ch, idx) => {
      const span = document.createElement('span');
      span.className = 'name-char';
      span.textContent = ch === ' ' ? '\u00a0' : ch;
      span.style.setProperty('--ni', String(idx));
      span.setAttribute('aria-hidden', 'true');
      frag.appendChild(span);
    });

    const comma = document.createElement('span');
    comma.className = 'name-comma';
    comma.textContent = ',';
    comma.style.setProperty('--ni', String(chars.length));
    comma.setAttribute('aria-hidden', 'true');
    frag.appendChild(comma);

    dear.appendChild(frag);
  }

  function triggerHeadingShimmer() {
    if (calm) return;
    const h = $('hnyTitle');
    if (h.classList.contains('shimmer-burst')) return;
    h.classList.add('shimmer-burst');
    later(() => h.classList.remove('shimmer-burst'), 1450);
  }

  function triggerYearCelebration(clientX, clientY) {
    const yearEl = $('year2027');
    const rect = yearEl.getBoundingClientRect();
    const cx = typeof clientX === 'number' ? clientX : rect.left + rect.width / 2;
    const cy = typeof clientY === 'number' ? clientY : rect.top + rect.height / 2;
    const w = clientToWorld(cx, cy);

    yearEl.classList.remove('glow-burst');
    // Force reflow cleanly only on user click so replay triggers smoothly
    void yearEl.offsetWidth;
    yearEl.classList.add('glow-burst');
    later(() => yearEl.classList.remove('glow-burst'), 1350);

    goldenBurstAt(w.x, w.y, small ? 45 : 90, 0.11);
    playSfx('boom', 0.65);

    // Launch a few elegant fireworks right behind 2027
    const offsets = [-2.2, 0.1, 2.3];
    offsets.forEach((dx, i) => {
      later(() => {
        const rx = clamp(w.x + dx + R(-0.35, 0.35), -HW * 0.85, HW * 0.85);
        const ry = clamp(w.y + R(0.6, 2.2), -0.5, HH * 0.78);
        launch(rx, ry, i === 1 ? 'glitter' : 'willow', 0.55);
      }, i * 160);
    });
  }

  function cycleWish() {
    if (!greetingReady) return;
    const msgEl = $('msg');
    if (wishSwapTimer) clearTimeout(wishSwapTimer);

    const choices = WISHES.filter((w) => w !== currentWish);
    const next = pick(choices);
    currentWish = next;

    msgEl.classList.remove('is-settled');
    msgEl.classList.add('is-swapping');

    wishSwapTimer = setTimeout(() => {
      msgEl.textContent = next;
      msgEl.classList.remove('is-swapping');
      msgEl.classList.add('is-settled');
      wishSwapTimer = null;
    }, calm ? 40 : 280);
  }

  /* ==========================================================================
     TASK 3 — Special "One More Surprise" sky text firework
     Dims sky slightly, launches a golden firework, particle burst, reveals:
       "MAKE 2027 UNFORGETTABLE" + personalized name underneath
     Then smoothly returns to the existing celebration.
     ========================================================================== */

  function endSurprise() {
    clearTimers(surpriseTimers);
    surpriseActive = false;
    $('surprise').classList.remove('is-showing');
    $('surprise').classList.add('off');
    document.body.classList.remove('surprise-mode');
    if (party) setMusicMoodScale(AUDIO_CONFIG.greetingBoost, 1100);
  }

  function startSurprise() {
    if (!displayName) return;
    clearTimers(surpriseTimers);
    surpriseActive = true;
    let revealed = false;

    const overlay = $('surprise');
    $('surpriseName').textContent = displayName;
    overlay.classList.remove('off');
    document.body.classList.add('surprise-mode');

    // Swell music & play cheer subtly for emotional lift
    if (!audio.userMuted) {
      setMusicMoodScale(AUDIO_CONFIG.surpriseBoost, 900);
      playSfx('cheer', 0.75);
    }

    const revealMessage = () => {
      if (!surpriseActive || revealed) return;
      revealed = true;
      goldenBurstAt(0, 1.2, small ? 65 : 130, 0.13);
      overlay.classList.add('is-showing');

      // Flanking celebratory golden rockets
      for (let i = 0; i < 6; i++) {
        later(
          () => {
            if (!surpriseActive) return;
            const side = i % 2 === 0 ? -1 : 1;
            launch(side * R(HW * 0.28, HW * 0.78), R(0.6, HH * 0.72), pick(['willow', 'glitter']), 0.45);
          },
          280 + i * 360,
          surpriseTimers
        );
      }

      // Smoothly return to the existing celebration after savoring the message
      later(endSurprise, calm ? 4200 : 4800, surpriseTimers);
    };

    // Launch a hero golden firework at center sky, then burst into message
    launch(0, 1.35, 'willow', 0.85, revealMessage);

    // Time-based reveal safeguard so slow devices never linger on a dimmed empty sky
    later(revealMessage, !ren || calm ? 150 : 950, surpriseTimers);
  }

  /* ==========================================================================
     Device motion & event wiring (single registration, zero duplicates)
     ========================================================================== */

  function onShake(e) {
    const a = e.accelerationIncludingGravity;
    if (a && Math.hypot(a.x, a.y, a.z) > 22 && Date.now() - lastShake > 1200) {
      lastShake = Date.now();
      launch(undefined, undefined, undefined, 0.7);
    }
  }

  function askShake() {
    if (motionBound) return;
    const D = window.DeviceMotionEvent;
    if (!D) return;
    const attach = () => {
      if (motionBound) return;
      motionBound = true;
      addEventListener('devicemotion', onShake);
    };
    if (typeof D.requestPermission === 'function') {
      D.requestPermission()
        .then((s) => {
          if (s === 'granted') attach();
        })
        .catch(() => {});
    } else {
      attach();
    }
  }

  function resetCelebration() {
    endSurprise();
    clearTimers(timers);
    if (wishSwapTimer) {
      clearTimeout(wishSwapTimer);
      wishSwapTimer = null;
    }
    rockets = [];
    P.fill(undefined);
    head = 0;
    party = false;
    greetingReady = false;
    if (conf) conf.visible = false;

    setMusicMoodScale(1, 900);

    const greet = $('greet');
    greet.classList.remove('is-revealed');
    greet.classList.add('off');
    $('hnyTitle').classList.remove('shimmer-burst');
    $('year2027').classList.remove('glow-burst');
    $('year2027').style.setProperty('--rx', '0deg');
    $('year2027').style.setProperty('--ry', '0deg');
    $('msg').classList.remove('is-swapping', 'is-settled');
    $('intro').classList.remove('off');
    $('who').value = '';
    $('note').textContent = '';
  }

  function bindEvents() {
    // Intro form submit
    $('intro').addEventListener('submit', (e) => {
      e.preventDefault();
      rawName = $('who').value.trim();
      if (!rawName) return;
      displayName = formatName(rawName);
      currentWish = DEFAULT_WISH;

      $('intro').classList.add('off');
      $('who').blur();
      askShake();
      party = true;
      if (conf) conf.visible = true;

      // Keep music off if the user explicitly toggled Mute while on intro
      // Otherwise start gently on this explicit submit interaction
      audio.musicGainScale = 1;
      if (!audio.musicStarted && audio.userMuted && $('mute').textContent === 'Play Sound') {
        enableAudio({ fadeMs: 1800 });
      }
      playSfx('cheer', 0.85);
      show(5, 250, 0.72);

      later(
        () => {
          textFire('HAPPY NEW YEAR', 2.6);
          textFire('2027', 0);
        },
        ren ? 1500 : 0
      );

      later(
        () => {
          buildPersonalizedName(displayName);
          const msgEl = $('msg');
          msgEl.classList.remove('is-swapping', 'is-settled');
          msgEl.textContent = DEFAULT_WISH;

          const greet = $('greet');
          greet.classList.remove('off');
          greetingReady = true;
          // Trigger animated entrance on next frame so transitions always fire cleanly
          requestAnimationFrame(() => {
            greet.classList.add('is-revealed');

            // Gentle emotional boost + small synchronized firework & name sparkles
            setMusicMoodScale(AUDIO_CONFIG.greetingBoost, 1400);
            later(() => {
              const nameRect = $('dear').getBoundingClientRect();
              goldenHaloAroundRect(nameRect, small ? 14 : 26);
              const w = clientToWorld(nameRect.left + nameRect.width / 2, nameRect.top + nameRect.height / 2);
              launch(clamp(w.x, -HW * 0.65, HW * 0.65), clamp(w.y + 1.1, 0, HH * 0.75), 'glitter', 0.55);
            }, 650);
          });

          show(8, 500, 0.62);
        },
        ren ? 4600 : 600
      );
    });

    // Heading hover / touch golden shimmer
    const hnyTitle = $('hnyTitle');
    hnyTitle.addEventListener('pointerenter', triggerHeadingShimmer);
    hnyTitle.addEventListener('click', triggerHeadingShimmer);

    // 2027 interactive hover trail, 3D tilt, and click firework burst
    const yearEl = $('year2027');
    yearEl.addEventListener('pointermove', (e) => {
      const rect = yearEl.getBoundingClientRect();
      if (!calm && e.pointerType === 'mouse') {
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        yearEl.style.setProperty('--ry', `${(px * 9).toFixed(2)}deg`);
        yearEl.style.setProperty('--rx', `${(-py * 7).toFixed(2)}deg`);
      }

      // Throttled delicate golden particle trail around hovered digits
      const now = performance.now();
      if (!calm && ren && now - lastTrailAt > 48) {
        lastTrailAt = now;
        const w = clientToWorld(e.clientX, e.clientY);
        for (let i = 0; i < 2; i++) {
          const c = new THREE.Color().setHSL(0.115 + R(-0.02, 0.02), 0.95, R(0.68, 0.9));
          spark(w.x + R(-0.08, 0.08), w.y + R(-0.08, 0.08), 0.5, R(-0.015, 0.015), R(-0.005, 0.018), 0, c, R(28, 52), {
            flick: true,
            drag: 0.96,
            g: 0.0005
          });
        }
      }
    });

    yearEl.addEventListener('pointerleave', () => {
      yearEl.style.setProperty('--rx', '0deg');
      yearEl.style.setProperty('--ry', '0deg');
    });

    yearEl.addEventListener('click', (e) => {
      triggerYearCelebration(e.clientX, e.clientY);
    });

    yearEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerYearCelebration();
      }
    });

    // Clickable greeting message wish cycle
    const msgEl = $('msg');
    msgEl.addEventListener('click', cycleWish);
    msgEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        cycleWish();
      }
    });

    // Special surprise sky text firework button
    $('more').addEventListener('click', startSurprise);

    // Allow dismissing the surprise overlay gracefully with a click or Escape
    $('surprise').addEventListener('click', () => {
      if (surpriseActive) endSurprise();
    });
    addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && surpriseActive) endSurprise();
    });

    // Replay & Share
    $('again').addEventListener('click', resetCelebration);
    $('share').addEventListener('click', async () => {
      const text = `Happy New Year 2027 from ${displayName || rawName}! ${SHARE_WISH}`;
      try {
        if (navigator.share) {
          await navigator.share({ text });
        } else {
          await navigator.clipboard.writeText(text);
          $('note').textContent = 'Greeting copied to clipboard.';
        }
      } catch (e) {
        if (e.name !== 'AbortError') $('note').textContent = text;
      }
    });

    // Sky tap launches a firework or pops a balloon
    $('gl').addEventListener('click', (e) => {
      const x = (e.clientX / W) * 2 - 1;
      const y = 1 - (e.clientY / H) * 2;
      if (ren) {
        const ray = new THREE.Raycaster();
        ray.setFromCamera({ x, y }, cam);
        const hit = ray.intersectObjects(balloons.filter((b) => b.visible), true).find((h) => h.object.isMesh);
        if (hit) {
          const b = hit.object.parent;
          b.visible = false;
          explode(b.position.x, b.position.y, 'glitter', 0.65);
          return;
        }
      }
      launch(x * HW, y * HH, undefined, 0.72);
    });

    // Audio controls — strictly explicit user interaction
    $('mute').addEventListener('click', toggleAudio);
    $('mv').addEventListener('input', () => {
      if (!audio.userMuted && audio.musicEl && !audio.musicBad) {
        cancelFade();
        audio.musicEl.volume = getDesiredMusicVolume();
      }
    });
    $('ev').addEventListener('input', () => {
      if (!audio.userMuted && audio.sfxGain && audio.ctx) {
        audio.sfxGain.gain.setTargetAtTime(clamp(+$('ev').value, 0, 1), audio.ctx.currentTime, 0.03);
      }
    });

    // Parallax sky + subtle camera drift
    addEventListener('pointermove', (e) => {
      mx = e.clientX / W - 0.5;
      my = e.clientY / H - 0.5;
      $('sky').style.transform = calm ? '' : `translate(${-mx * 12}px,${-my * 8}px)`;
    });

    // Clean resize
    addEventListener('resize', fit);
  }

  /* ==========================================================================
     Bootstrap
     ========================================================================== */

  buildHeadingSpans();
  buildYearDigits();
  updateMuteButton();

  try {
    build();
  } catch (e) {
    ren = null;
    $('note').textContent = '3D effects are unavailable on this device.';
  }

  fit();
  bindEvents();
  requestAnimationFrame(tick);

  // Subtle ambient visual fireworks (audio stays off until user clicks sound button)
  later(() => launch(undefined, undefined, undefined, 0.5), 900);
  setInterval(() => {
    if (!document.hidden && !calm) {
      launch(undefined, undefined, undefined, party ? 0.45 : 0.35);
      if (party) later(() => launch(undefined, undefined, undefined, 0.4), 900);
    }
  }, 2200);
})();
