"use strict";

/* ============================================================================
 * XENON-SEKTOR · Vertikaler Weltraumshooter im Stil von Xenon 2: Megablast
 * Vollständig integriert in Wortwelten (gemeinsamer Wortschatz, Highscores,
 * Endgegner pro Level, Raumschiff-Shop & Letzte Chance).
 * ========================================================================== */

window.XenonGame = (() => {
  const shell = document.getElementById("xenon-shell");
  if (!shell) return null;

  const canvas = document.getElementById("xn-canvas");
  const ctx = canvas.getContext("2d");
  const playerNameEl = document.getElementById("xn-player-name");
  const musicBtn = document.getElementById("xn-music-toggle");
  const speechBtn = document.getElementById("xn-speech-toggle");
  const backBtn = document.getElementById("xn-back-button");

  const startOverlay = document.getElementById("xn-overlay-start");
  const shopOverlay = document.getElementById("xn-overlay-shop");
  const lastChanceOverlay = document.getElementById("xn-overlay-lastchance");
  const gameOverOverlay = document.getElementById("xn-overlay-gameover");

  const startBtn = document.getElementById("xn-start-btn");
  const overlayHomeBtn = document.getElementById("xn-overlay-home-btn");
  const restartBtn = document.getElementById("xn-restart-btn");
  const gameOverHomeBtn = document.getElementById("xn-gameover-home-btn");

  const shopTitleEl = document.getElementById("xn-shop-title");
  const shopQuoteEl = document.getElementById("xn-shop-quote");
  const shopCreditsEl = document.getElementById("xn-shop-credits");
  const shopLivesEl = document.getElementById("xn-shop-lives");
  const shopGridEl = document.getElementById("xn-shop-grid");
  const shopContinueBtn = document.getElementById("xn-shop-continue-btn");

  const lcCountEl = document.getElementById("xn-lc-count");
  const lcQuestionEl = document.getElementById("xn-lc-question");
  const lcForm = document.getElementById("xn-lc-form");
  const lcInput = document.getElementById("xn-lc-input");
  const lcStatusEl = document.getElementById("xn-lc-status");

  const goFinalEl = document.getElementById("xn-go-final");
  const goRevealEl = document.getElementById("xn-go-reveal");

  const joystickEl = document.getElementById("xn-joystick");
  const joyKnobEl = document.getElementById("xn-joy-knob");
  const fireTouchBtn = document.getElementById("xn-fire-btn");
  const bombTouchBtn = document.getElementById("xn-bomb-btn");

  const stageEl = document.getElementById("xn-stage");
  let isPortrait = false;
  let W = 960;
  let H = 600;
  let WALL_BASE = 84;
  let HUD_H = 56;
  const MAX_LIVES = 5;
  const MAX_LAST_CHANCES = 3;
  const RESCUE_QUESTIONS_REQUIRED = 3;
  const OVERDRIVE_DURATION = 4.5;

  const SECTORS = [
    {
      name: "Stahl-Canyon",
      bossName: "Krabben-Leviathan",
      bossType: 0,
      bgTop: "#070b14",
      bgBot: "#111829",
      wallDark: "#1c2434",
      wallMid: "#364459",
      wallHi: "#6d829f",
      bioAccent: "#d98c36",
      nebula: "rgba(62, 108, 172, 0.14)",
    },
    {
      name: "Bio-Nest",
      bossName: "Bio-Hydra",
      bossType: 1,
      bgTop: "#090d11",
      bgBot: "#16241d",
      wallDark: "#1e2e24",
      wallMid: "#34523f",
      wallHi: "#6d9c76",
      bioAccent: "#e3b341",
      nebula: "rgba(66, 152, 102, 0.15)",
    },
    {
      name: "Plasmagraben",
      bossName: "Stahl-Skorpion",
      bossType: 2,
      bgTop: "#110912",
      bgBot: "#261522",
      wallDark: "#2d1d29",
      wallMid: "#52354a",
      wallHi: "#946585",
      bioAccent: "#f2853f",
      nebula: "rgba(182, 84, 128, 0.14)",
    },
    {
      name: "Kristall-Wrack",
      bossName: "Kristall-Matriarchin",
      bossType: 3,
      bgTop: "#07101c",
      bgBot: "#10283d",
      wallDark: "#183047",
      wallMid: "#2c5475",
      wallHi: "#66a9cf",
      bioAccent: "#56e3d4",
      nebula: "rgba(56, 178, 210, 0.15)",
    },
    {
      name: "Omega-Kern",
      bossName: "Omega-Gehirn",
      bossType: 4,
      bgTop: "#140909",
      bgBot: "#2a1214",
      wallDark: "#33191b",
      wallMid: "#5c2b2e",
      wallHi: "#ad5752",
      bioAccent: "#ffbf47",
      nebula: "rgba(205, 72, 62, 0.16)",
    },
  ];

  const SHOP_QUOTES = [
    "„Hervorragend geflogen, Pilot! Mit frischen Kanonen überstehst du auch den nächsten Sektor.“",
    "„Die Alien-Kreaturen werden immer bissiger – gönn deinem Schiff mehr Feuerkraft!“",
    "„Seiten-Kanonen, Ziel-Raketen oder ein frischer Schild? Alles frisch aus der Werft!“",
    "„Denk dran: Richtige Vokabelkapseln laden Bonuswaffen & Leben auf – falsche jagen dich hoch!“",
  ];

  /* ---------- Runtime State ---------- */
  let isOpen = false;
  let state = "start"; // start | playing | bossWarn | boss | shop | lastChance | gameover
  let playerName = "";
  let rafId = 0;
  let lastFrameTime = 0;
  let elapsedTime = 0;
  let scrollDist = 0;
  let shakeTime = 0;
  let shakeAmp = 0;
  let flashAlpha = 0;
  let flashColor = "#ff4d3b";

  let level = 1;
  let score = 0;
  let credits = 0;
  let lives = 3;
  let bombs = 1;
  let correctWords = 0;
  let wrongWords = 0;
  let levelProgress = 0;
  let levelLength = 4200;
  let bossWarnTimer = 0;
  let bannerText = "";
  let bannerColor = "#ffd479";
  let bannerTimer = 0;

  let speechEnabled = true;
  let bgmMuted = false;

  let lastChancesRemaining = MAX_LAST_CHANCES;
  let rescueCorrectCount = 0;
  let rescuePrompt = null;
  let stateBeforeLastChance = "playing";

  /* ---------- Ship & Shop Upgrades ---------- */
  const defaultUpgrades = () => ({
    cannon: 1,     // 1..4 (Single, Twin, Triple Spread, Quad Heavy Plasma)
    sideGuns: 0,   // 0..3 (Angled Wing Blasters)
    rearGun: 0,    // 0..2 (Rear Tail Laser)
    missiles: 0,   // 0..3 (Homing Micro-Missiles)
    fireRate: 0,   // 0..3 (Rapid Fire Turbo)
    shieldMax: 0,  // 0..3 (Regenerating Energy Shield)
    thrusters: 0,  // 0..3 (Engine Speed Boost)
  });

  let upgrades = defaultUpgrades();
  let ship = {
    x: W / 2,
    y: H - 86,
    vx: 0,
    vy: 0,
    bank: 0,
    fireCd: 0,
    missileCd: 0,
    invuln: 0,
    shieldHp: 0,
    shieldRegenTimer: 0,
    overdriveTimer: 0,
    overdriveType: "",
  };

  /* ---------- Entities ---------- */
  let stars = [];
  let pBullets = [];
  let eBullets = [];
  let enemies = [];
  let capsules = [];
  let pickups = [];
  let particles = [];
  let shockwaves = [];
  let popups = [];
  let boss = null;

  let enemySpawnTimer = 1.0;
  let capsuleWaveTimer = 2.4;
  let activeWaveId = 0;
  let currentPrompt = null;
  let recentWordIds = [];

  /* ---------- Controls ---------- */
  const keys = Object.create(null);
  let pointerSteerDown = false;
  let mouseRightFiring = false;
  let pointerTarget = null;
  let touchFiring = false;
  const joyState = { active: false, pointerId: null, dx: 0, dy: 0 };

  function initStars() {
    stars = [];
    for (let i = 0; i < 110; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        layer: i % 3,
        size: (i % 3) === 2 ? 2.4 : (i % 3) === 1 ? 1.6 : 1.1,
        twinkle: Math.random() * Math.PI * 2,
      });
    }
  }
  initStars();

  /* ---------- Dynamic Portrait / Landscape Resolution ---------- */
  function detectPortraitMode() {
    const portrait = window.innerHeight > window.innerWidth;
    const compactOrTouch =
      document.body.classList.contains("is-touch-device") ||
      window.matchMedia("(pointer: coarse)").matches ||
      window.innerWidth <= 760;
    return portrait && compactOrTouch;
  }

  function syncPlayfieldMode() {
    const nextPortrait = detectPortraitMode();
    if (nextPortrait !== isPortrait) {
      const prevW = W;
      const prevH = H;
      isPortrait = nextPortrait;
      W = isPortrait ? 540 : 960;
      H = isPortrait ? 840 : 600;
      WALL_BASE = isPortrait ? 44 : 84;
      HUD_H = isPortrait ? 86 : 56;
      if (stageEl) stageEl.classList.toggle("is-portrait", isPortrait);

      // Rescale active entity X/Y proportionally when rotating mid-game
      const rx = W / prevW;
      const ry = H / prevH;
      ship.x = Math.max(WALL_BASE + 28, Math.min(W - WALL_BASE - 28, ship.x * rx));
      ship.y = Math.max(HUD_H + 34, Math.min(H - 36, ship.y * ry));
      if (boss) {
        boss.w = isPortrait ? 168 : 196;
        boss.targetY = HUD_H + 86;
        boss.x = Math.max(WALL_BASE + boss.w * 0.52, Math.min(W - WALL_BASE - boss.w * 0.52, boss.x * rx));
      }
      initStars();
    } else if (stageEl) {
      stageEl.classList.toggle("is-portrait", isPortrait);
    }
  }

  /* ---------- High-Res Xenon 2 Sprite Loader & Transparent Cutout ---------- */
  const SPRITE_DEFS = {
    player:  { src: "./src/assets/images/xenon_sprite_player_1796473732066.jpg",  maxDim: 384 },
    mite:    { src: "./src/assets/images/xenon_sprite_mite_1796473733439.jpg",    maxDim: 288 },
    beetle:  { src: "./src/assets/images/xenon_sprite_beetle_1796473734767.jpg",  maxDim: 320 },
    jelly:   { src: "./src/assets/images/xenon_sprite_jelly_1796473735066.jpg",   maxDim: 320 },
    turret:  { src: "./src/assets/images/xenon_sprite_turret_1796473737439.jpg",  maxDim: 256 },
    boss:    { src: "./src/assets/images/xenon_sprite_boss_1796473736869.jpg",    maxDim: 512 },
    capsule: { src: "./src/assets/images/xenon_sprite_capsule_1796474261505.jpg", maxDim: 480 },
    wallPod: { src: "./src/assets/images/xenon_wall_edge_pod_1796474493615.jpg",  maxDim: 224 },
    flora:   { src: "./src/assets/images/xenon_space_flora_1796474542908.jpg",    maxDim: 260 },
  };
  const SPRITES = Object.create(null);
  let WALL_TEX = null;
  let NEBULA_TEX = null;

  function loadFullTexture(src, maxW, onReady) {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      try {
        const sc = Math.min(1, maxW / (img.naturalWidth || maxW));
        const cw = Math.max(32, Math.round((img.naturalWidth || maxW) * sc));
        const ch = Math.max(32, Math.round((img.naturalHeight || maxW) * sc));
        const c = document.createElement("canvas");
        c.width = cw;
        c.height = ch;
        const cctx = c.getContext("2d");
        cctx.imageSmoothingEnabled = true;
        cctx.imageSmoothingQuality = "high";
        cctx.drawImage(img, 0, 0, cw, ch);
        onReady(c);
      } catch {
        /* fallback */
      }
    };
    img.src = src;
  }
  loadFullTexture("./src/assets/images/xenon_wall_tile_1796474493265.jpg", 320, (c) => { WALL_TEX = c; });
  loadFullTexture("./src/assets/images/xenon_bg_nebula_1796474543544.jpg", 540, (c) => { NEBULA_TEX = c; });

  function buildTransparentSprite(img, maxDim) {
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || maxDim, img.naturalHeight || maxDim));
    const sw = Math.max(16, Math.round((img.naturalWidth || maxDim) * scale));
    const sh = Math.max(16, Math.round((img.naturalHeight || maxDim) * scale));
    const work = document.createElement("canvas");
    work.width = sw;
    work.height = sh;
    const wctx = work.getContext("2d", { willReadFrequently: true });
    wctx.imageSmoothingEnabled = true;
    wctx.imageSmoothingQuality = "high";
    wctx.drawImage(img, 0, 0, sw, sh);

    const imgData = wctx.getImageData(0, 0, sw, sh);
    const data = imgData.data;

    // Detect whether the sprite sits on a pure white or pure black backdrop
    const cornerIndices = [0, sw - 1, (sh - 1) * sw, sh * sw - 1];
    let cornerLumSum = 0;
    for (const ci of cornerIndices) {
      const p = ci * 4;
      cornerLumSum += 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
    }
    const isLightBg = cornerLumSum / cornerIndices.length > 128;

    const total = sw * sh;
    const bgMask = new Uint8Array(total);
    const queue = new Int32Array(total);
    let qHead = 0;
    let qTail = 0;

    const isBgPixel = (idx) => {
      const p = idx * 4;
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
      if (isLightBg) {
        const minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
        return minC > 210 && maxC - minC < 30;
      }
      return maxC < 26;
    };

    const enqueueIfBg = (x, y) => {
      const idx = y * sw + x;
      if (bgMask[idx]) return;
      if (isBgPixel(idx)) {
        bgMask[idx] = 1;
        queue[qTail++] = idx;
      }
    };

    for (let x = 0; x < sw; x++) {
      enqueueIfBg(x, 0);
      enqueueIfBg(x, sh - 1);
    }
    for (let y = 1; y < sh - 1; y++) {
      enqueueIfBg(0, y);
      enqueueIfBg(sw - 1, y);
    }

    while (qHead < qTail) {
      const idx = queue[qHead++];
      const x = idx % sw;
      const y = (idx - x) / sw;
      if (x > 0) enqueueIfBg(x - 1, y);
      if (x < sw - 1) enqueueIfBg(x + 1, y);
      if (y > 0) enqueueIfBg(x, y - 1);
      if (y < sh - 1) enqueueIfBg(x, y + 1);
    }

    // Clear flood-filled exterior background
    for (let i = 0; i < total; i++) {
      if (bgMask[i]) data[i * 4 + 3] = 0;
    }

    // Smooth 1-2px anti-halo edge feathering
    const hasBgNeighbor = (x, y) =>
      (x > 0 && bgMask[y * sw + (x - 1)]) ||
      (x < sw - 1 && bgMask[y * sw + (x + 1)]) ||
      (y > 0 && bgMask[(y - 1) * sw + x]) ||
      (y < sh - 1 && bgMask[(y + 1) * sw + x]);

    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const idx = y * sw + x;
        if (bgMask[idx] || !hasBgNeighbor(x, y)) continue;
        const p = idx * 4;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        if (isLightBg) {
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (lum > 115 && maxC - minC < 40) {
            const keep = Math.max(0, Math.min(1, (220 - lum) / 105));
            data[p + 3] = Math.round(data[p + 3] * keep);
            data[p] = Math.round(r * 0.58);
            data[p + 1] = Math.round(g * 0.58);
            data[p + 2] = Math.round(b * 0.58);
          }
        } else if (maxC < 66) {
          const keep = Math.max(0, Math.min(1, (maxC - 16) / 50));
          data[p + 3] = Math.round(data[p + 3] * keep);
        }
      }
    }

    wctx.putImageData(imgData, 0, 0);

    // Tight bounding-box auto-crop
    let minX = sw;
    let minY = sh;
    let maxX = 0;
    let maxY = 0;
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        if (data[(y * sw + x) * 4 + 3] > 18) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX <= minX || maxY <= minY) {
      minX = 0;
      minY = 0;
      maxX = sw - 1;
      maxY = sh - 1;
    } else {
      minX = Math.max(0, minX - 2);
      minY = Math.max(0, minY - 2);
      maxX = Math.min(sw - 1, maxX + 2);
      maxY = Math.min(sh - 1, maxY + 2);
    }

    const cw = maxX - minX + 1;
    const ch = maxY - minY + 1;
    const spriteCanvas = document.createElement("canvas");
    spriteCanvas.width = cw;
    spriteCanvas.height = ch;
    const sctx = spriteCanvas.getContext("2d");
    sctx.drawImage(work, minX, minY, cw, ch, 0, 0, cw, ch);

    // Pre-bake white hit-flash silhouette
    const flashCanvas = document.createElement("canvas");
    flashCanvas.width = cw;
    flashCanvas.height = ch;
    const fctx = flashCanvas.getContext("2d");
    fctx.drawImage(spriteCanvas, 0, 0);
    fctx.globalCompositeOperation = "source-in";
    fctx.fillStyle = "#ffffff";
    fctx.fillRect(0, 0, cw, ch);

    return { canvas: spriteCanvas, flash: flashCanvas, w: cw, h: ch, aspect: cw / ch };
  }

  function preloadSprites() {
    for (const [key, def] of Object.entries(SPRITE_DEFS)) {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        try {
          SPRITES[key] = buildTransparentSprite(img, def.maxDim);
        } catch {
          /* fallback to procedural draw if canvas read fails */
        }
      };
      img.src = def.src;
    }
  }
  preloadSprites();

  function syncCanvasResolution() {
    syncPlayfieldMode();
    const dpr = window.devicePixelRatio || 1;
    const scale = Math.min(2.5, Math.max(1.5, dpr));
    const rw = Math.round(W * scale);
    const rh = Math.round(H * scale);
    if (canvas.width !== rw || canvas.height !== rh) {
      canvas.width = rw;
      canvas.height = rh;
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
  }

  /* ---------- Corridor Geometry (Xenon 2 scrolling canyon) ---------- */
  function wallWidthAt(worldY, side) {
    const phase = side === 0 ? 0 : 1.9;
    const wave =
      Math.sin(worldY * 0.0045 + phase) * 20 +
      Math.sin(worldY * 0.013 + phase * 1.7) * 10;
    const bossOpen = state === "boss" || state === "bossWarn" ? 0.65 : 1;
    return Math.max(48, (WALL_BASE + wave) * bossOpen);
  }

  function currentSector() {
    return SECTORS[(level - 1) % SECTORS.length];
  }

  /* ---------- Vocabulary Integration (Shared Wortwelten) ---------- */
  function getPlayableVocab() {
    let raw = [];
    if (typeof wordsForPlayer === "function" && playerName) {
      raw = wordsForPlayer(playerName) || [];
    } else if (typeof appData !== "undefined" && Array.isArray(appData.words)) {
      raw = appData.words;
    }
    const clean = raw
      .filter((w) => w && typeof w.german === "string" && typeof w.english === "string" && w.german.trim() && w.english.trim())
      .map((w) => ({
        id: w.id,
        german: w.german.trim(),
        english: w.english.trim(),
        raw: w,
      }));
    if (clean.length >= 3) return clean;
    return [
      { id: "fb-1", german: "der Stern", english: "star" },
      { id: "fb-2", german: "der Mond", english: "moon" },
      { id: "fb-3", german: "die Sonne", english: "sun" },
      { id: "fb-4", german: "das Raumschiff", english: "spaceship" },
      { id: "fb-5", german: "die Erde", english: "earth" },
      { id: "fb-6", german: "das Licht", english: "light" },
    ];
  }

  function pickWeightedWord(pool) {
    const cooldown = Math.min(5, pool.length - 1);
    const recent = new Set(cooldown > 0 ? recentWordIds.slice(-cooldown) : []);
    const candidates = pool.filter((w) => !recent.has(w.id));
    const list = candidates.length ? candidates : pool;
    const buckets = [
      { weight: lives <= 1 ? 60 : 70, items: [] },
      { weight: lives <= 1 ? 28 : 30, items: [] },
      { weight: lives <= 1 ? 12 : 5, items: [] },
    ];
    for (const item of list) {
      let cat = "nochNicht";
      if (item.raw && typeof wordCategory === "function") {
        cat = wordCategory(item.raw);
      }
      if (cat === "sicher") buckets[2].items.push(item);
      else if (cat === "soLala") buckets[1].items.push(item);
      else buckets[0].items.push(item);
    }
    let available = buckets.filter((b) => b.items.length > 0);
    if (!available.length) available = [{ weight: 1, items: list }];
    const totalW = available.reduce((sum, b) => sum + b.weight, 0);
    let r = Math.random() * totalW;
    let chosenBucket = available[available.length - 1];
    for (const b of available) {
      r -= b.weight;
      if (r <= 0) {
        chosenBucket = b;
        break;
      }
    }
    const picked = chosenBucket.items[Math.floor(Math.random() * chosenBucket.items.length)];
    recentWordIds.push(picked.id);
    if (recentWordIds.length > 6) recentWordIds.shift();
    return picked;
  }

  function buildPrompt(word, forceToEnglish = false) {
    const toEnglish = forceToEnglish ? true : Math.random() < 0.55;
    return {
      id: word.id,
      german: word.german,
      english: word.english,
      promptText: toEnglish ? word.german : word.english,
      answerText: toEnglish ? word.english : word.german,
      promptLang: toEnglish ? "de" : "en",
      answerLang: toEnglish ? "en" : "de",
      label: toEnglish ? "ÜBERSETZE INS ENGLISCHE" : "ÜBERSETZE INS DEUTSCHE",
    };
  }

  function recordSharedVocab(wordId, correct) {
    if (!wordId || String(wordId).startsWith("fb-")) return;
    if (typeof recordAnswer === "function" && playerName) {
      recordAnswer(wordId, correct, { name: playerName, lifeQuarters: 1, score: 0 });
    }
  }

  function speakPromptWord(text, lang) {
    if (!speechEnabled || !text) return;
    if (typeof speakWord === "function") {
      speakWord(text, lang);
    } else if (lang === "en" && typeof speakEnglish === "function") {
      speakEnglish(text);
    }
  }

  function nextVocabPrompt(announce = true) {
    const pool = getPlayableVocab();
    const word = pickWeightedWord(pool);
    currentPrompt = buildPrompt(word, false);
    if (announce && currentPrompt) {
      speakPromptWord(currentPrompt.promptText, currentPrompt.promptLang);
    }
  }

  /* ---------- Speech / Toggle UI ---------- */
  function syncToggleButtons() {
    if (musicBtn) {
      musicBtn.textContent = `♫ Musik: ${bgmMuted ? "Aus" : "An"}`;
      musicBtn.setAttribute("aria-pressed", String(!bgmMuted));
    }
    if (speechBtn) {
      speechBtn.textContent = `◖ Sprache: ${speechEnabled ? "An" : "Aus"}`;
      speechBtn.setAttribute("aria-pressed", String(speechEnabled));
    }
  }

  /* ---------- Web Audio Synth (Xenon 2 Electro-Funk Megablast Vibe) ---------- */
  let AC = null;
  let bgmGain = null;
  let bgmTimer = null;
  let bgmStep = 0;

  function ensureAC() {
    if (!AC) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      try {
        AC = new Ctor();
      } catch {
        return null;
      }
    }
    if (AC.state === "suspended") AC.resume().catch(() => {});
    return AC;
  }

  function playTone(freq, dur, type, vol, delay = 0, slideTo = null) {
    if (!ensureAC()) return;
    const t0 = AC.currentTime + delay;
    const osc = AC.createOscillator();
    const gain = AC.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    osc.connect(gain);
    gain.connect(AC.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function playNoise(dur, vol, delay = 0, filterFreq = 800) {
    if (!ensureAC()) return;
    const t0 = AC.currentTime + delay;
    const len = Math.max(1, Math.floor(AC.sampleRate * dur));
    const buf = AC.createBuffer(1, len, AC.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = AC.createBufferSource();
    src.buffer = buf;
    const filt = AC.createBiquadFilter();
    filt.type = "lowpass";
    filt.frequency.setValueAtTime(filterFreq, t0);
    const gain = AC.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filt);
    filt.connect(gain);
    gain.connect(AC.destination);
    src.start(t0);
  }

  function sfx(name) {
    if (!ensureAC()) return;
    if (name === "shoot") {
      playTone(820, 0.065, "square", 0.06, 0, 260);
    } else if (name === "missile") {
      playTone(340, 0.14, "sawtooth", 0.07, 0, 740);
    } else if (name === "hit") {
      playTone(460, 0.05, "triangle", 0.07, 0, 190);
    } else if (name === "kill") {
      playNoise(0.2, 0.16, 0, 900);
      playTone(210, 0.18, "sawtooth", 0.11, 0, 58);
    } else if (name === "rightCapsule") {
      playTone(523, 0.09, "triangle", 0.14, 0);
      playTone(659, 0.09, "triangle", 0.14, 0.07);
      playTone(784, 0.11, "triangle", 0.15, 0.14);
      playTone(1046, 0.22, "square", 0.11, 0.22);
    } else if (name === "wrongBoom") {
      playNoise(0.62, 0.28, 0, 550);
      playTone(145, 0.45, "sawtooth", 0.22, 0, 32);
      playTone(95, 0.55, "square", 0.16, 0.06, 26);
    } else if (name === "hurt") {
      playNoise(0.28, 0.2, 0, 700);
      playTone(220, 0.22, "sawtooth", 0.16, 0, 64);
    } else if (name === "bomb") {
      playNoise(0.75, 0.3, 0, 1200);
      playTone(190, 0.6, "sawtooth", 0.22, 0, 28);
    } else if (name === "coin") {
      playTone(1120, 0.06, "square", 0.07, 0, 1480);
    } else if (name === "buy") {
      playTone(660, 0.07, "square", 0.1, 0);
      playTone(990, 0.14, "triangle", 0.12, 0.07);
    } else if (name === "bossWarn") {
      playTone(440, 0.18, "sawtooth", 0.12, 0, 620);
      playTone(440, 0.18, "sawtooth", 0.12, 0.28, 620);
    } else if (name === "bossDie") {
      for (let i = 0; i < 4; i++) {
        playNoise(0.35, 0.22, i * 0.14, 950 - i * 150);
        playTone(180 - i * 24, 0.3, "sawtooth", 0.15, i * 0.14, 34);
      }
    }
  }

  /* ---------- Retro MIDI Space Synth (16-Bit Amiga / SC-55 Space Soundtrack) ---------- */
  let bgmDelay = null;
  let bgmDelaySend = null;
  let noiseBufCache = null;
  let nextNoteTime = 0;

  function midiToFreq(note) {
    return 440 * Math.pow(2, (note - 69) / 12);
  }

  function getNoiseBuffer() {
    if (!AC) return null;
    if (noiseBufCache && noiseBufCache.sampleRate === AC.sampleRate) return noiseBufCache;
    const len = Math.floor(AC.sampleRate * 0.4);
    const buf = AC.createBuffer(1, len, AC.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    noiseBufCache = buf;
    return buf;
  }

  function ensureBgmBus() {
    if (!ensureAC()) return false;
    if (!bgmGain) {
      bgmGain = AC.createGain();
      bgmGain.gain.value = 0.28;
      bgmGain.connect(AC.destination);

      // Spacious retro space-echo bus (subtle 3/16th delay)
      bgmDelay = AC.createDelay(0.6);
      bgmDelay.delayTime.value = 0.24;
      const fb = AC.createGain();
      fb.gain.value = 0.24;
      const dFilt = AC.createBiquadFilter();
      dFilt.type = "lowpass";
      dFilt.frequency.value = 2400;
      const wet = AC.createGain();
      wet.gain.value = 0.22;

      bgmDelaySend = AC.createGain();
      bgmDelaySend.gain.value = 1.0;
      bgmDelaySend.connect(bgmDelay);
      bgmDelay.connect(dFilt);
      dFilt.connect(fb);
      fb.connect(bgmDelay);
      dFilt.connect(wet);
      wet.connect(bgmGain);
    }
    return true;
  }

  function schedKick(t, vol = 0.28) {
    const o = AC.createOscillator();
    const g = AC.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(145, t);
    o.frequency.exponentialRampToValueAtTime(36, t + 0.11);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    o.connect(g);
    g.connect(bgmGain);
    o.start(t);
    o.stop(t + 0.14);
  }

  function schedSnare(t, vol = 0.14) {
    const buf = getNoiseBuffer();
    if (buf) {
      const src = AC.createBufferSource();
      src.buffer = buf;
      const bp = AC.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(1900, t);
      bp.Q.value = 0.9;
      const g = AC.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      src.connect(bp);
      bp.connect(g);
      g.connect(bgmGain);
      src.start(t);
      src.stop(t + 0.13);
    }
    // Snare body snap
    const o = AC.createOscillator();
    const g = AC.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(210, t);
    o.frequency.exponentialRampToValueAtTime(110, t + 0.06);
    g.gain.setValueAtTime(vol * 0.65, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    o.connect(g);
    g.connect(bgmGain);
    o.start(t);
    o.stop(t + 0.08);
  }

  function schedHat(t, open = false, vol = 0.055) {
    const buf = getNoiseBuffer();
    if (!buf) return;
    const src = AC.createBufferSource();
    src.buffer = buf;
    const hp = AC.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(6800, t);
    const g = AC.createGain();
    const dur = open ? 0.13 : 0.038;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(hp);
    hp.connect(g);
    g.connect(bgmGain);
    src.start(t);
    src.stop(t + dur + 0.01);
  }

  function schedMidiBass(t, midiNote, dur, vol = 0.2) {
    const freq = midiToFreq(midiNote);
    const o1 = AC.createOscillator();
    const o2 = AC.createOscillator();
    const filt = AC.createBiquadFilter();
    const g = AC.createGain();
    o1.type = "sawtooth";
    o2.type = "square";
    o1.frequency.setValueAtTime(freq, t);
    o2.frequency.setValueAtTime(freq * 0.5, t); // sub-octave punch
    filt.type = "lowpass";
    filt.Q.value = 3.2;
    filt.frequency.setValueAtTime(1050, t);
    filt.frequency.exponentialRampToValueAtTime(210, t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o1.connect(filt);
    o2.connect(filt);
    filt.connect(g);
    g.connect(bgmGain);
    o1.start(t);
    o2.start(t);
    o1.stop(t + dur + 0.02);
    o2.stop(t + dur + 0.02);
  }

  function schedMidiArp(t, midiNote, dur, vol = 0.068) {
    const freq = midiToFreq(midiNote);
    const o = AC.createOscillator();
    const filt = AC.createBiquadFilter();
    const g = AC.createGain();
    o.type = "square";
    o.frequency.setValueAtTime(freq, t);
    filt.type = "lowpass";
    filt.frequency.setValueAtTime(2800, t);
    filt.frequency.exponentialRampToValueAtTime(900, t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(filt);
    filt.connect(g);
    g.connect(bgmGain);
    if (bgmDelaySend) g.connect(bgmDelaySend);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function schedMidiLead(t, midiNote, dur, vol = 0.11) {
    const freq = midiToFreq(midiNote);
    const o1 = AC.createOscillator();
    const o2 = AC.createOscillator();
    const filt = AC.createBiquadFilter();
    const g = AC.createGain();
    o1.type = "sawtooth";
    o2.type = "sawtooth";
    o1.frequency.setValueAtTime(freq, t);
    o2.frequency.setValueAtTime(freq * 1.005, t); // lush 90s MIDI synth brass detune
    filt.type = "lowpass";
    filt.Q.value = 2.0;
    filt.frequency.setValueAtTime(420, t);
    filt.frequency.linearRampToValueAtTime(2400, t + Math.min(0.055, dur * 0.35));
    filt.frequency.exponentialRampToValueAtTime(750, t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.015);
    g.gain.setValueAtTime(vol * 0.78, t + dur * 0.65);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o1.connect(filt);
    o2.connect(filt);
    filt.connect(g);
    g.connect(bgmGain);
    if (bgmDelaySend) g.connect(bgmDelaySend);
    o1.start(t);
    o2.start(t);
    o1.stop(t + dur + 0.02);
    o2.stop(t + dur + 0.02);
  }

  function schedSpacePad(t, midiNotes, dur, vol = 0.042) {
    const filt = AC.createBiquadFilter();
    filt.type = "lowpass";
    filt.frequency.setValueAtTime(1150, t);
    const g = AC.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.18);
    g.gain.setValueAtTime(vol * 0.8, t + dur * 0.72);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    filt.connect(g);
    g.connect(bgmGain);
    for (const n of midiNotes) {
      const o = AC.createOscillator();
      o.type = "triangle";
      o.frequency.setValueAtTime(midiToFreq(n), t);
      o.connect(filt);
      o.start(t);
      o.stop(t + dur + 0.04);
    }
  }

  // 4-Bar Heroic Retro Space Progression: Dm7 -> Bbmaj7 -> C -> A7 (repeats A + B = 128 steps)
  const SECTOR_CHORDS = [
    [62, 65, 69, 72], // Dm7
    [58, 62, 65, 69], // Bbmaj7
    [60, 64, 67, 72], // C
    [57, 61, 64, 67], // A7
  ];
  const SECTOR_BASS_ROOTS = [38, 34, 36, 33]; // D2, Bb1, C2, A1
  const SECTOR_BASS_PAT = [0, -1, 12, 0, -1, 0, 7, 10, 0, -1, 12, 0, 7, 10, 12, 7];

  // Section A & B Melodic MIDI Space Lead (16 steps per bar, 4 bars each)
  const SECTOR_LEAD_A = [
    [74, 0, 0, 77, 0, 76, 74, 0, 81, 0, 0, 79, 77, 0, 76, 0],
    [74, 0, 70, 0, 74, 0, 77, 0, 81, 0, 79, 77, 74, 0, 0, 0],
    [72, 0, 0, 76, 0, 79, 0, 84, 0, 83, 79, 0, 76, 0, 79, 0],
    [81, 0, 79, 0, 76, 0, 73, 0, 76, 0, 79, 0, 81, 0, 0, 0],
  ];
  const SECTOR_LEAD_B = [
    [86, 0, 84, 81, 0, 77, 81, 0, 84, 0, 81, 0, 77, 0, 74, 0],
    [82, 0, 81, 77, 0, 74, 77, 0, 81, 0, 79, 77, 74, 0, 70, 0],
    [84, 0, 83, 79, 0, 76, 79, 0, 84, 0, 86, 0, 88, 0, 84, 0],
    [85, 0, 81, 0, 79, 0, 76, 0, 79, 81, 85, 0, 88, 0, 0, 0],
  ];

  // Boss Battle Progression (intense Phrygian space metal: Em -> F -> G -> B7)
  const BOSS_CHORDS = [
    [64, 67, 71, 76], // Em
    [65, 69, 72, 77], // F
    [67, 71, 74, 79], // G
    [63, 66, 71, 75], // B7
  ];
  const BOSS_ROOTS = [40, 41, 43, 35]; // E2, F2, G2, B1
  const BOSS_BASS_PAT = [0, 0, 12, 0, 0, 12, 0, 7, 0, 0, 12, 0, 7, 10, 12, 10];
  const BOSS_LEAD = [
    [76, 0, 77, 76, 0, 79, 0, 76, 83, 0, 81, 79, 77, 0, 76, 0],
    [77, 0, 79, 77, 0, 81, 0, 77, 84, 0, 83, 81, 79, 0, 77, 0],
    [79, 0, 81, 79, 0, 83, 0, 86, 0, 84, 83, 0, 81, 0, 79, 0],
    [83, 0, 82, 0, 79, 0, 75, 0, 79, 82, 83, 0, 87, 0, 0, 0],
  ];

  // Crispin's Shop Groove (funky laid-back retro MIDI space cantina in Am7 -> Dm7 -> G7 -> Cmaj7)
  const SHOP_CHORDS = [
    [57, 60, 64, 67], // Am7
    [62, 65, 69, 72], // Dm7
    [55, 59, 62, 65], // G7
    [60, 64, 67, 71], // Cmaj7
  ];
  const SHOP_ROOTS = [45, 38, 43, 36]; // A2, D2, G2, C2
  const SHOP_BASS_PAT = [0, -1, -1, 0, -1, 7, -1, 10, 0, -1, 12, -1, 7, -1, 5, -1];
  const SHOP_MELODY = [
    [72, 0, 0, 76, 0, 79, 0, 0, 76, 0, 74, 0, 72, 0, 0, 0],
    [74, 0, 0, 77, 0, 81, 0, 0, 79, 0, 77, 0, 74, 0, 0, 0],
    [71, 0, 0, 74, 0, 77, 0, 0, 79, 0, 77, 0, 74, 0, 71, 0],
    [72, 0, 0, 76, 0, 79, 0, 84, 0, 83, 79, 0, 76, 0, 0, 0],
  ];

  function scheduleBgmStep(stepIndex, t) {
    const mode = state === "boss" || state === "bossWarn" ? "boss" : state === "shop" ? "shop" : "playing";
    const step = stepIndex % 16;
    const bar = Math.floor(stepIndex / 16) % 4;
    const phrase = Math.floor(stepIndex / 64) % 2;

    if (mode === "shop") {
      // Groovy Xenon 2 Shop Cantina
      if (step === 0 || step === 10) schedKick(t, 0.2);
      if (step === 4 || step === 12) schedSnare(t, 0.09);
      if (step % 2 === 0) schedHat(t, step === 6 || step === 14, 0.036);
      if (step === 0 || step === 8) schedSpacePad(t, SHOP_CHORDS[bar], 0.85, 0.045);

      const bp = SHOP_BASS_PAT[step];
      if (bp >= 0) schedMidiBass(t, SHOP_ROOTS[bar] + bp, 0.2, 0.16);

      const ml = SHOP_MELODY[bar][step];
      if (ml > 0) schedMidiArp(t, ml, 0.22, 0.075);
      return;
    }

    if (mode === "boss") {
      // Intense 142 BPM Retro Boss Theme
      if (step === 0 || step === 3 || step === 6 || step === 8 || step === 10 || step === 14) schedKick(t, 0.28);
      if (step === 4 || step === 12) schedSnare(t, 0.16);
      schedHat(t, step === 7 || step === 15, step % 2 === 1 ? 0.055 : 0.032);

      if (step === 0) schedSpacePad(t, BOSS_CHORDS[bar], 1.5, 0.04);

      const bp = BOSS_BASS_PAT[step];
      if (bp >= 0) schedMidiBass(t, BOSS_ROOTS[bar] + bp, 0.11, 0.22);

      // Driving 16th-note chiptune space arpeggio
      const chord = BOSS_CHORDS[bar];
      schedMidiArp(t, chord[step % chord.length] + (step >= 8 ? 12 : 0), 0.095, 0.058);

      const ml = BOSS_LEAD[bar][step];
      if (ml > 0) schedMidiLead(t, ml, 0.2, 0.115);
      return;
    }

    // Heroic 126 BPM Retro MIDI Space Sector Theme
    if (step === 0 || step === 6 || step === 8 || step === 10) schedKick(t, 0.25);
    if (step === 4 || step === 12) schedSnare(t, 0.14);
    if (step === 15 && bar === 3) schedSnare(t, 0.1); // bar-4 fill!
    if (step % 2 === 1) schedHat(t, step === 7 || step === 15, 0.048);

    // Warm deep-space pad chord on every bar downbeat
    if (step === 0) schedSpacePad(t, SECTOR_CHORDS[bar], 1.85, 0.044);

    // Funky octave-jumping Amiga/MIDI bassline
    const bp = SECTOR_BASS_PAT[step];
    if (bp >= 0) schedMidiBass(t, SECTOR_BASS_ROOTS[bar] + bp, 0.13, 0.2);

    // Sparkling 16th-note space arpeggio
    const arpChord = SECTOR_CHORDS[bar];
    const arpIdx = [0, 1, 2, 3, 2, 1, 3, 2][step % 8];
    schedMidiArp(t, arpChord[arpIdx] + (phrase === 1 && step % 4 === 0 ? 12 : 0), 0.1, 0.055);

    // Dual-phrase 8-bar retro synth-brass space lead
    const leadTable = phrase === 0 ? SECTOR_LEAD_A : SECTOR_LEAD_B;
    const ln = leadTable[bar][step];
    if (ln > 0) schedMidiLead(t, ln, 0.24, 0.105);
  }

  function startBgm() {
    if (bgmTimer || bgmMuted) return;
    if (!ensureBgmBus()) return;
    bgmGain.gain.setValueAtTime(0.28, AC.currentTime);
    nextNoteTime = AC.currentTime + 0.05;

    bgmTimer = setInterval(() => {
      if (bgmMuted || !isOpen) return;
      if (state !== "playing" && state !== "boss" && state !== "bossWarn" && state !== "shop") {
        if (AC) nextNoteTime = AC.currentTime + 0.05;
        return;
      }
      if (!ensureAC() || AC.state !== "running") return;

      // Prevent burst catch-up after tab switch
      if (nextNoteTime < AC.currentTime - 0.15) {
        nextNoteTime = AC.currentTime + 0.04;
      }

      const bpm = state === "boss" || state === "bossWarn" ? 142 : state === "shop" ? 104 : 126;
      const stepDur = 60 / bpm / 4; // 16th note duration in seconds

      while (nextNoteTime < AC.currentTime + 0.11) {
        scheduleBgmStep(bgmStep, nextNoteTime);
        nextNoteTime += stepDur;
        bgmStep = (bgmStep + 1) % 128;
      }
    }, 30);
  }

  function stopBgm() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  /* ---------- Overlays & Banners ---------- */
  function hideAllOverlays() {
    startOverlay.classList.remove("active");
    shopOverlay.classList.remove("active");
    lastChanceOverlay.classList.remove("active");
    gameOverOverlay.classList.remove("active");
  }

  function showBanner(text, color = "#ffd479", duration = 2.6) {
    bannerText = text;
    bannerColor = color;
    bannerTimer = duration;
  }

  function addPopup(x, y, text, color = "#ffd479", scale = 1) {
    popups.push({ x, y, text, color, scale, life: 1.25, maxLife: 1.25 });
  }

  function spawnExplosion(x, y, palette, count = 18, speedMax = 210, bigRing = false) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 35 + Math.random() * speedMax;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 2.2 + Math.random() * (bigRing ? 5.5 : 3.2),
        color: palette[i % palette.length],
        life: 0.35 + Math.random() * (bigRing ? 0.55 : 0.3),
        maxLife: bigRing ? 0.9 : 0.65,
      });
    }
    if (bigRing) {
      shockwaves.push({ x, y, r: 10, maxR: 155, color: palette[0], life: 0.55, maxLife: 0.55 });
      shockwaves.push({ x, y, r: 6, maxR: 98, color: "#fff2c2", life: 0.38, maxLife: 0.38 });
    }
  }

  function triggerShake(amp, dur) {
    shakeAmp = Math.max(shakeAmp, amp);
    shakeTime = Math.max(shakeTime, dur);
  }

  /* ---------- Game Lifecycle ---------- */
  function resetRun() {
    level = 1;
    score = 0;
    credits = 0;
    lives = 3;
    bombs = 1;
    correctWords = 0;
    wrongWords = 0;
    lastChancesRemaining = MAX_LAST_CHANCES;
    rescueCorrectCount = 0;
    upgrades = defaultUpgrades();
    recentWordIds = [];
    setupSector(1, true);
  }

  function setupSector(secLevel, announce = true) {
    level = secLevel;
    levelProgress = 0;
    levelLength = 4200 + (level - 1) * 750;
    boss = null;
    bossWarnTimer = 0;
    pBullets = [];
    eBullets = [];
    enemies = [];
    capsules = [];
    pickups = [];
    particles = [];
    shockwaves = [];
    popups = [];
    enemySpawnTimer = 0.8;
    capsuleWaveTimer = 2.0;

    ship.x = W / 2;
    ship.y = H - 86;
    ship.vx = 0;
    ship.vy = 0;
    ship.bank = 0;
    ship.fireCd = 0;
    ship.missileCd = 0;
    ship.invuln = 1.6;
    ship.shieldHp = upgrades.shieldMax;
    ship.shieldRegenTimer = 0;
    ship.overdriveTimer = 0;
    ship.overdriveType = "";

    state = "playing";
    hideAllOverlays();
    nextVocabPrompt(announce);
    showBanner(`SEKTOR ${String(level).padStart(2, "0")} · ${currentSector().name.toUpperCase()}`, "#ffd479", 3.0);
    startBgm();
  }

  /* ---------- Player Weapons & Smart Bomb ---------- */
  function firePlayerWeapons() {
    const rateScale = 1 - upgrades.fireRate * 0.14;
    const od = ship.overdriveTimer > 0;
    const baseCd = Math.max(0.075, 0.2 * rateScale * (od ? 0.62 : 1));
    ship.fireCd = baseCd;
    sfx("shoot");

    const bx = ship.x;
    const by = ship.y - 24;
    const spd = 690 + upgrades.fireRate * 55;
    const cannonLv = Math.min(4, upgrades.cannon + (od ? 1 : 0));

    if (od && ship.overdriveType === "plasma") {
      // Superwaffe: Heavy Plasma Overdrive (pierces Boss armor!)
      const pDmg = 3.8 + upgrades.cannon * 0.6;
      pBullets.push({ x: bx - 10, y: by - 4, vx: -18, vy: -spd * 1.12, dmg: pDmg, kind: "plasma", color: "#5dffb8", superWeapon: true });
      pBullets.push({ x: bx + 10, y: by - 4, vx: 18, vy: -spd * 1.12, dmg: pDmg, kind: "plasma", color: "#5dffb8", superWeapon: true });
      pBullets.push({ x: bx - 22, y: by + 6, vx: -115, vy: -spd * 0.98, dmg: pDmg * 0.6, kind: "plasma", color: "#72f5ff", superWeapon: true });
      pBullets.push({ x: bx + 22, y: by + 6, vx: 115, vy: -spd * 0.98, dmg: pDmg * 0.6, kind: "plasma", color: "#72f5ff", superWeapon: true });
    } else if (cannonLv === 1) {
      pBullets.push({ x: bx, y: by, vx: 0, vy: -spd, dmg: 1, kind: "laser", color: "#ffbe4f", superWeapon: od });
    } else if (cannonLv === 2) {
      pBullets.push({ x: bx - 12, y: by + 4, vx: 0, vy: -spd, dmg: od ? 2.4 : 1, kind: od ? "plasma" : "laser", color: od ? "#72f5ff" : "#ffbe4f", superWeapon: od });
      pBullets.push({ x: bx + 12, y: by + 4, vx: 0, vy: -spd, dmg: od ? 2.4 : 1, kind: od ? "plasma" : "laser", color: od ? "#72f5ff" : "#ffbe4f", superWeapon: od });
    } else if (cannonLv === 3) {
      pBullets.push({ x: bx, y: by - 4, vx: 0, vy: -spd * 1.05, dmg: od ? 3.2 : 1.25, kind: "plasma", color: "#72f5ff", superWeapon: od });
      pBullets.push({ x: bx - 15, y: by + 6, vx: -95, vy: -spd * 0.96, dmg: od ? 2.2 : 1, kind: "laser", color: "#ffbe4f", superWeapon: od });
      pBullets.push({ x: bx + 15, y: by + 6, vx: 95, vy: -spd * 0.96, dmg: od ? 2.2 : 1, kind: "laser", color: "#ffbe4f", superWeapon: od });
    } else {
      pBullets.push({ x: bx - 9, y: by - 4, vx: -22, vy: -spd * 1.08, dmg: od ? 3.4 : 1.4, kind: "plasma", color: "#72f5ff", superWeapon: od });
      pBullets.push({ x: bx + 9, y: by - 4, vx: 22, vy: -spd * 1.08, dmg: od ? 3.4 : 1.4, kind: "plasma", color: "#72f5ff", superWeapon: od });
      pBullets.push({ x: bx - 22, y: by + 8, vx: -130, vy: -spd * 0.95, dmg: od ? 2.2 : 1.1, kind: "laser", color: "#ff9b42", superWeapon: od });
      pBullets.push({ x: bx + 22, y: by + 8, vx: 130, vy: -spd * 0.95, dmg: od ? 2.2 : 1.1, kind: "laser", color: "#ff9b42", superWeapon: od });
    }

    // Xenon 2 Side Wing Blasters
    const sideOd = od && ship.overdriveType === "side";
    const sideLv = upgrades.sideGuns + (sideOd ? 2 : 0);
    if (sideLv >= 1) {
      const sideDmg = sideOd ? 3.2 : 0.85 + sideLv * 0.25;
      pBullets.push({ x: bx - 26, y: ship.y - 2, vx: sideOd ? -90 : -270, vy: -520, dmg: sideDmg, kind: sideOd ? "plasma" : "side", color: "#75ffb8", superWeapon: od });
      pBullets.push({ x: bx + 26, y: ship.y - 2, vx: sideOd ? 90 : 270, vy: -520, dmg: sideDmg, kind: sideOd ? "plasma" : "side", color: "#75ffb8", superWeapon: od });
    }
    if (sideLv >= 3) {
      pBullets.push({ x: bx - 28, y: ship.y + 4, vx: -360, vy: -260, dmg: sideOd ? 2.4 : 1, kind: "side", color: "#75ffb8", superWeapon: od });
      pBullets.push({ x: bx + 28, y: ship.y + 4, vx: 360, vy: -260, dmg: sideOd ? 2.4 : 1, kind: "side", color: "#75ffb8", superWeapon: od });
    }

    // Xenon 2 Rear Tail Gun
    if (upgrades.rearGun >= 1) {
      pBullets.push({ x: bx, y: ship.y + 24, vx: 0, vy: 520, dmg: 1 + upgrades.rearGun * 0.5, kind: "rear", color: "#ffa86b", superWeapon: od });
    }
    if (upgrades.rearGun >= 2) {
      pBullets.push({ x: bx - 10, y: ship.y + 22, vx: -130, vy: 490, dmg: 1, kind: "rear", color: "#ffa86b", superWeapon: od });
      pBullets.push({ x: bx + 10, y: ship.y + 22, vx: 130, vy: 490, dmg: 1, kind: "rear", color: "#ffa86b", superWeapon: od });
    }
  }

  function fireHomingMissiles() {
    const homingOd = ship.overdriveTimer > 0 && ship.overdriveType === "homing";
    const mLv = upgrades.missiles + (homingOd ? 2 : 0);
    if (mLv <= 0) return;
    ship.missileCd = homingOd ? 0.34 : Math.max(0.55, 1.35 - mLv * 0.22);
    sfx("missile");
    const count = homingOd || mLv >= 3 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const side = count === 2 ? (i === 0 ? -1 : 1) : (Math.random() < 0.5 ? -1 : 1);
      pBullets.push({
        x: ship.x + side * 20,
        y: ship.y - 8,
        vx: side * 120,
        vy: -260,
        dmg: homingOd ? 11.5 : 2.2 + mLv * 0.5,
        kind: "missile",
        color: "#ff725c",
        life: 3.2,
        superWeapon: ship.overdriveTimer > 0,
      });
    }
  }

  function triggerMegablastBomb() {
    if ((state !== "playing" && state !== "boss") || bombs <= 0) return;
    bombs--;
    sfx("bomb");
    triggerShake(14, 0.55);
    flashColor = "#ffe89e";
    flashAlpha = 0.65;
    shockwaves.push({ x: ship.x, y: ship.y, r: 16, maxR: 620, color: "#ffd86b", life: 0.65, maxLife: 0.65 });
    eBullets = [];

    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      e.hp -= 12 + level * 2;
      if (e.hp <= 0) {
        killEnemy(i, true);
      } else {
        e.hitFlash = 0.2;
      }
    }
    if (boss && boss.hp > 0) {
      const bombDmg = Math.round(boss.maxHp * 0.14);
      boss.hp = Math.max(1, boss.hp - bombDmg);
      boss.hitFlash = 0.25;
      addPopup(boss.x, boss.y + 20, `MEGABLAST! −${bombDmg}`, "#ffe478", 1.3);
    }
    showBanner("✦ MEGABLAST-BOMBE DETONIERT ✦", "#ffe478", 1.8);
  }

  /* ---------- Space Creatures (Xenon 2 Archetypes) ---------- */
  function spawnEnemyWave() {
    const diff = 1 + (level - 1) * 0.24;
    const roll = Math.random();
    const minX = WALL_BASE + 70;
    const maxX = W - WALL_BASE - 70;

    if (roll < 0.34) {
      // Spore-Mite V-formation
      const count = 3 + Math.min(3, Math.floor(level / 2));
      const startX = minX + Math.random() * (maxX - minX);
      for (let i = 0; i < count; i++) {
        enemies.push({
          type: "mite",
          x: Math.max(minX, Math.min(maxX, startX + (i - (count - 1) / 2) * 58)),
          y: -36 - Math.abs(i - (count - 1) / 2) * 34,
          vx: 0,
          vy: (92 + Math.random() * 24) * Math.min(1.5, diff),
          hp: Math.round(2 * diff),
          maxHp: Math.round(2 * diff),
          r: 18,
          phase: i * 0.7 + Math.random() * 2,
          fireCd: 1.0 + Math.random() * 1.4,
          points: 50,
          credits: 4,
          creditChance: 0.45,
          hitFlash: 0,
        });
      }
    } else if (roll < 0.62) {
      // Armored Chitin-Käfer (swoops & shoots aimed twin burst)
      const count = Math.random() < 0.5 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const ex = count === 2 ? (i === 0 ? W * 0.32 : W * 0.68) : minX + Math.random() * (maxX - minX);
        enemies.push({
          type: "beetle",
          x: ex,
          y: -46 - i * 28,
          vx: (Math.random() < 0.5 ? -1 : 1) * 65,
          vy: 74 * Math.min(1.4, diff),
          hp: Math.round(5 * diff),
          maxHp: Math.round(5 * diff),
          r: 25,
          phase: Math.random() * 6,
          fireCd: 0.9 + i * 0.4,
          points: 110,
          credits: 9,
          creditChance: 0.65,
          hitFlash: 0,
        });
      }
    } else if (roll < 0.84) {
      // Pulsar-Meduse (Alien Bio-Jellyfish firing 4-way radial plasma)
      const ex = minX + 40 + Math.random() * (maxX - minX - 80);
      enemies.push({
        type: "jelly",
        x: ex,
        y: -52,
        vx: 0,
        vy: 56 * Math.min(1.35, diff),
        hp: Math.round(7 * diff),
        maxHp: Math.round(7 * diff),
        r: 27,
        phase: Math.random() * 6,
        fireCd: 1.25,
        points: 150,
        credits: 13,
        creditChance: 0.75,
        hitFlash: 0,
      });
    } else {
      // Wall-Mounted Bio-Turret (classic Xenon 2 corridor turret)
      const side = Math.random() < 0.5 ? 0 : 1;
      enemies.push({
        type: "turret",
        side,
        x: side === 0 ? WALL_BASE + 16 : W - WALL_BASE - 16,
        y: -30,
        vx: 0,
        vy: 72,
        hp: Math.round(6 * diff),
        maxHp: Math.round(6 * diff),
        r: 22,
        phase: 0,
        fireCd: 1.15,
        points: 130,
        credits: 11,
        creditChance: 0.7,
        hitFlash: 0,
      });
    }
  }

  function killEnemy(idx, fromBomb = false) {
    const e = enemies[idx];
    if (!e) return;
    enemies.splice(idx, 1);
    score += e.points;
    if (!fromBomb) sfx("kill");
    spawnExplosion(e.x, e.y, ["#ffaa47", "#ff5c3d", "#fff1b8", "#7aa6c2"], 16, 190, false);
    addPopup(e.x, e.y - 10, `+${e.points}`, "#ffd97d", 0.9);
    // Drop Xenon 2 credit chip (balanced drop rate so upgrades require multiple sectors)
    const dropChance = typeof e.creditChance === "number" ? e.creditChance : 0.55;
    if (e.credits > 0 && Math.random() < dropChance) {
      pickups.push({
        x: e.x,
        y: e.y,
        vy: 72,
        kind: "credit",
        value: e.credits,
        r: 13,
        t: 0,
      });
    }
  }

  /* ---------- Vocabulary Space Capsules ---------- */
  function spawnCapsuleWave() {
    if (!currentPrompt) nextVocabPrompt(true);
    const pool = getPlayableVocab();
    const key = currentPrompt.answerLang === "en" ? "english" : "german";
    const correctNorm = currentPrompt.answerText.trim().toLocaleLowerCase();

    const wrongPool = pool.filter((w) => w[key].trim().toLocaleLowerCase() !== correctNorm);
    for (let i = wrongPool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [wrongPool[i], wrongPool[j]] = [wrongPool[j], wrongPool[i]];
    }

    const numCapsules = level >= 2 && wrongPool.length >= 2 ? 3 : 2;
    const labels = [
      { text: currentPrompt.answerText, isCorrect: true },
    ];
    const used = new Set([correctNorm]);
    for (const w of wrongPool) {
      const txt = w[key];
      const norm = txt.trim().toLocaleLowerCase();
      if (used.has(norm)) continue;
      used.add(norm);
      labels.push({ text: txt, isCorrect: false });
      if (labels.length === numCapsules) break;
    }

    // Shuffle lanes
    for (let i = labels.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [labels[i], labels[j]] = [labels[j], labels[i]];
    }

    activeWaveId++;
    const capW = isPortrait ? (labels.length === 3 ? 124 : 154) : 152;
    const lanePad = WALL_BASE + capW * 0.5 + (isPortrait ? 4 : 32);
    const laneLeft = lanePad;
    const laneRight = W - lanePad;
    const span = Math.max(40, laneRight - laneLeft);

    labels.forEach((item, idx) => {
      const frac = labels.length === 2 ? (idx === 0 ? 0.22 : 0.78) : idx / (labels.length - 1);
      const cx = laneLeft + span * frac;
      capsules.push({
        waveId: activeWaveId,
        wordId: currentPrompt.id,
        expectedText: currentPrompt.answerText,
        promptText: currentPrompt.promptText,
        text: item.text,
        isCorrect: item.isCorrect,
        x: cx,
        y: -48 - (idx % 2) * (isPortrait ? 56 : 32),
        vy: state === "boss" ? 56 : Math.min(82, 54 + (level - 1) * 4),
        w: capW,
        h: 48,
        bob: idx * 1.7,
      });
    });
  }

  function resolveCapsule(cap) {
    // Clear other capsules from same wave
    capsules = capsules.filter((c) => c.waveId !== cap.waveId);

    if (cap.isCorrect) {
      // RIGHT CAPSULE -> BONUS WEAPONS & BONUS LIVES!
      correctWords++;
      recordSharedVocab(cap.wordId, true);
      sfx("rightCapsule");

      const pts = 150 + level * 25;
      const bonusCreds = 25 + level * 5;
      score += pts;
      credits += bonusCreds;

      // Grant short-duration Superweapon Overdrive + Bonus Life / Shield!
      const weaponTypes = [
        { type: "plasma", label: "SUPERWAFFE: PLASMA-ÜBERLADUNG!" },
        { type: "side", label: "SUPERWAFFE: SEITEN-KANONEN!" },
        { type: "homing", label: "SUPERWAFFE: ZIEL-RAKETEN!" },
      ];
      const chosenWep = weaponTypes[correctWords % weaponTypes.length];
      ship.overdriveTimer = OVERDRIVE_DURATION;
      ship.overdriveType = chosenWep.type;

      let lifeText = "+1 BONUS-LEBEN!";
      if (lives < MAX_LIVES) {
        lives = Math.min(MAX_LIVES, lives + 1);
      } else {
        // Already at max lives -> reinforce shield & grant Megablast bomb!
        ship.shieldHp = Math.max(ship.shieldHp + 1, upgrades.shieldMax + 1);
        bombs = Math.min(5, bombs + 1);
        lifeText = "+SCHILD & BOMBE!";
      }

      // If fighting a boss, a right capsule hits the boss with a heavy armor-piercing energy strike!
      if (state === "boss" && boss && boss.hp > 0) {
        const strikeDmg = Math.round(boss.maxHp * 0.1);
        boss.hp = Math.max(1, boss.hp - strikeDmg);
        boss.hitFlash = 0.3;
        spawnExplosion(boss.x, boss.y + 15, ["#5dffb8", "#ffe478", "#ffffff"], 24, 240, false);
        addPopup(boss.x, boss.y + 30, `VOKABEL-TREFFER! −${strikeDmg}`, "#6bffb8", 1.2);
      }

      spawnExplosion(cap.x, cap.y, ["#5dffb8", "#ffe478", "#7cf4ff", "#ffffff"], 26, 230, true);
      addPopup(cap.x, cap.y - 18, `✓ RICHTIG · +${pts}`, "#6bffb8", 1.15);
      addPopup(cap.x, cap.y + 12, lifeText, "#ffe478", 1.0);
      showBanner(`✦ ${chosenWep.label} · ${lifeText} · +${bonusCreds}¤`, "#6bffb8", 2.8);

      nextVocabPrompt(true);
      capsuleWaveTimer = state === "boss" ? 4.1 : 3.2;
    } else {
      // WRONG CAPSULE -> SPECTACULAR EXPLOSION, DAMAGE & STRIP SUPERWEAPON!
      wrongWords++;
      recordSharedVocab(cap.wordId, false);
      ship.overdriveTimer = 0;
      ship.overdriveType = "";
      sfx("wrongBoom");
      triggerShake(18, 0.65);
      flashColor = "#ff3b2f";
      flashAlpha = 0.58;

      spawnExplosion(cap.x, cap.y, ["#ff3b2f", "#ff8e3c", "#ffe66d", "#ffffff"], 52, 340, true);
      shockwaves.push({ x: cap.x, y: cap.y, r: 12, maxR: 250, color: "#ff5c38", life: 0.65, maxLife: 0.65 });
      addPopup(cap.x, cap.y - 18, "✹ FALSCHE KAPSEL! −1 LEBEN", "#ff6d5e", 1.25);
      showBanner(`✹ EXPLOSION · Richtig war: ${cap.promptText} = ${cap.expectedText}`, "#ff7c6e", 3.4);

      damagePlayer(true);
      nextVocabPrompt(true);
      capsuleWaveTimer = state === "boss" ? 4.3 : 3.4;
    }
  }

  /* ---------- Damage & Last Chance ---------- */
  function damagePlayer(bypassShield = false) {
    if (!bypassShield && ship.invuln > 0) return;

    if (!bypassShield && ship.shieldHp > 0) {
      ship.shieldHp--;
      ship.shieldRegenTimer = 6.5;
      ship.invuln = 1.2;
      sfx("hurt");
      triggerShake(7, 0.25);
      spawnExplosion(ship.x, ship.y, ["#6de8ff", "#ffffff", "#3fb7e8"], 16, 170, false);
      addPopup(ship.x, ship.y - 26, "SCHILD ABGEWEHRT!", "#7cf4ff", 0.95);
      return;
    }

    lives = Math.max(0, lives - 1);
    ship.invuln = 2.0;
    if (!bypassShield) {
      sfx("hurt");
      triggerShake(11, 0.38);
      flashColor = "#ff473a";
      flashAlpha = 0.4;
      spawnExplosion(ship.x, ship.y, ["#ff6147", "#ffc252", "#ffffff"], 22, 220, false);
      addPopup(ship.x, ship.y - 28, "−1 LEBEN!", "#ff6d5e", 1.1);
    }

    if (lives <= 0) {
      openLastChance();
    }
  }

  function openLastChance() {
    if (lastChancesRemaining <= 0) {
      finishGame("");
      return;
    }
    stateBeforeLastChance = state === "boss" || state === "bossWarn" ? "boss" : "playing";
    state = "lastChance";
    rescueCorrectCount = 0;
    eBullets = [];
    clearInputs();
    hideAllOverlays();
    lcStatusEl.textContent = "";
    nextRescueQuestion();
    lastChanceOverlay.classList.add("active");
    if (window.WortweltenFullscreen) window.WortweltenFullscreen.unlockOrientation();
    setTimeout(() => {
      if (lcInput) lcInput.focus({ preventScroll: true });
    }, 60);
  }

  function nextRescueQuestion() {
    const pool = getPlayableVocab();
    const w = pickWeightedWord(pool);
    rescuePrompt = buildPrompt(w, true); // German -> English typing just like Dungeon
    const step = Math.min(RESCUE_QUESTIONS_REQUIRED, rescueCorrectCount + 1);
    lcCountEl.textContent = `Frage ${step} von ${RESCUE_QUESTIONS_REQUIRED} · Noch ${lastChancesRemaining} ${lastChancesRemaining === 1 ? "Versuch" : "Versuche"} in diesem Abenteuer.`;
    lcQuestionEl.textContent = rescuePrompt.promptText;
    lcInput.value = "";
  }

  function answerMatches(inputVal, expected) {
    if (typeof englishAnswerMatches === "function") {
      return englishAnswerMatches(inputVal, expected);
    }
    const norm = (s) =>
      String(s || "")
        .normalize("NFC")
        .trim()
        .replace(/\s+/g, " ")
        .replace(/\u2019/g, "'")
        .replace(/[.!?…]+$/, "")
        .toLocaleLowerCase();
    return norm(inputVal) !== "" && norm(inputVal) === norm(expected);
  }

  if (lcForm) {
    lcForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (state !== "lastChance" || !rescuePrompt) return;
      const val = lcInput.value.trim();
      if (!val) {
        lcStatusEl.textContent = "Bitte gib eine englische Übersetzung ein.";
        return;
      }
      const ok = answerMatches(val, rescuePrompt.answerText);
      if (ok) {
        rescueCorrectCount++;
        correctWords++;
        recordSharedVocab(rescuePrompt.id, true);
        sfx("rightCapsule");
        if (rescueCorrectCount < RESCUE_QUESTIONS_REQUIRED) {
          const left = RESCUE_QUESTIONS_REQUIRED - rescueCorrectCount;
          lcStatusEl.textContent = `✓ Richtig (${rescueCorrectCount}/${RESCUE_QUESTIONS_REQUIRED})! Noch ${left} ${left === 1 ? "Wort" : "Wörter"}.`;
          nextRescueQuestion();
          lcInput.focus({ preventScroll: true });
          return;
        }
        // Rescued!
        lastChancesRemaining--;
        lives = 1;
        ship.invuln = 3.0;
        ship.shieldHp = upgrades.shieldMax;
        eBullets = [];
        hideAllOverlays();
        state = stateBeforeLastChance;
        showBanner("✦ GERETTET! +1 LEBEN & SCHILD AKTIV ✦", "#6bffb8", 2.8);
        canvas.focus({ preventScroll: true });
      } else {
        lastChancesRemaining--;
        wrongWords++;
        recordSharedVocab(rescuePrompt.id, false);
        sfx("hurt");
        if (lastChancesRemaining > 0) {
          lcStatusEl.textContent = `Leider falsch. Richtig war: ${rescuePrompt.answerText}.`;
          nextRescueQuestion();
          lcInput.focus({ preventScroll: true });
        } else {
          hideAllOverlays();
          finishGame(rescuePrompt.answerText);
        }
      }
    });
  }

  /* ---------- End-of-Level Boss ---------- */
  function startBossWarning() {
    state = "bossWarn";
    bossWarnTimer = 2.6;
    sfx("bossWarn");
    showBanner(`⚠ WARNUNG · ${currentSector().bossName.toUpperCase()} NÄHERT SICH ⚠`, "#ff6d5e", 2.6);
  }

  function spawnBoss() {
    const sec = currentSector();
    const maxHp = 650 + (level - 1) * 320;
    boss = {
      name: sec.bossName,
      type: sec.bossType,
      x: W / 2,
      y: -110,
      targetY: HUD_H + 86,
      vx: (isPortrait ? 78 : 95) + level * 14,
      hp: maxHp,
      maxHp,
      w: isPortrait ? 168 : 196,
      h: 96,
      phase: 0,
      fireCd: 1.4,
      specialCd: 3.4,
      hitFlash: 0,
      armorHintCd: 0,
      dyingTimer: 0,
    };
    state = "boss";
    capsuleWaveTimer = 2.4;
  }

  function updateBoss(dt) {
    if (!boss) return;
    boss.phase += dt;
    if (boss.hitFlash > 0) boss.hitFlash = Math.max(0, boss.hitFlash - dt);

    if (boss.dyingTimer > 0) {
      boss.dyingTimer -= dt;
      if (Math.random() < 0.45) {
        spawnExplosion(
          boss.x + (Math.random() - 0.5) * boss.w,
          boss.y + (Math.random() - 0.5) * boss.h,
          ["#ffaa47", "#ff4d3b", "#fff1b8", "#75f0ff"],
          10,
          240,
          false
        );
      }
      if (boss.dyingTimer <= 0) {
        const bountyPts = 500 + level * 150;
        const bountyCreds = 75 + level * 25;
        score += bountyPts;
        credits += bountyCreds;
        boss = null;
        openShop();
      }
      return;
    }

    if (boss.y < boss.targetY) {
      boss.y += 105 * dt;
      return;
    }

    // Horizontal patrol + subtle bob
    boss.x += boss.vx * dt;
    const margin = WALL_BASE + boss.w * 0.52;
    if (boss.x < margin) {
      boss.x = margin;
      boss.vx = Math.abs(boss.vx);
    } else if (boss.x > W - margin) {
      boss.x = W - margin;
      boss.vx = -Math.abs(boss.vx);
    }
    boss.y = boss.targetY + Math.sin(boss.phase * 2.1) * 16;

    // Primary boss attack
    boss.fireCd -= dt;
    if (boss.fireCd <= 0) {
      boss.fireCd = Math.max(0.55, 1.28 - level * 0.08);
      const dx = ship.x - boss.x;
      const dy = ship.y - boss.y;
      const ang = Math.atan2(dy, dx);
      const spd = 240 + level * 18;
      // Twin side pincers / cannons
      for (const ox of [-62, 62]) {
        eBullets.push({ x: boss.x + ox, y: boss.y + 34, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, r: 6.5, color: "#ff7e47" });
      }
    }

    // Special boss radial / fan attack
    boss.specialCd -= dt;
    if (boss.specialCd <= 0) {
      boss.specialCd = Math.max(1.9, 3.5 - level * 0.16);
      const count = 5 + Math.min(4, level);
      const spd = 215 + level * 14;
      for (let i = 0; i < count; i++) {
        const a = Math.PI * 0.18 + (Math.PI * 0.64 * i) / (count - 1);
        eBullets.push({
          x: boss.x,
          y: boss.y + 38,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          r: 7.5,
          color: "#ff4f7b",
        });
      }
    }
  }

  /* ---------- Xenon 2 After-Level Upgrade Shop ---------- */
  function getShopItems() {
    const cannonCosts = [0, 210, 420, 680, 0];
    const cannonReqs = [1, 2, 4, 6, 99];
    const sideCosts = [300, 500, 740, 0];
    const sideReqs = [3, 5, 7, 99];
    const missileCosts = [340, 560, 820, 0];
    const missileReqs = [3, 5, 7, 99];
    const rearCosts = [180, 390, 0];
    const rearReqs = [2, 4, 99];
    const fireCosts = [160, 350, 580, 0];
    const fireReqs = [2, 4, 6, 99];
    const shieldCosts = [220, 420, 660, 0];
    const shieldReqs = [2, 4, 6, 99];
    const thrusterCosts = [140, 270, 440, 0];
    const thrusterReqs = [2, 3, 5, 99];

    return [
      {
        id: "cannon",
        name: "Haupt-Laser",
        desc: ["", "Doppel-Plasma-Kanone", "3-Fach Streu-Laser", "4-Fach Schwer-Plasma", "MAXIMAL"][upgrades.cannon],
        level: upgrades.cannon,
        max: 4,
        cost: cannonCosts[upgrades.cannon] || 0,
        reqSector: cannonReqs[upgrades.cannon] || 99,
        apply: () => { upgrades.cannon++; },
      },
      {
        id: "sideGuns",
        name: "Seiten-Kanonen",
        desc: upgrades.sideGuns === 0 ? "Flügel-Blaster nach links & rechts" : upgrades.sideGuns < 3 ? "Stärkere Doppel-Flügelkanonen" : "MAXIMAL",
        level: upgrades.sideGuns,
        max: 3,
        cost: sideCosts[upgrades.sideGuns] || 0,
        reqSector: sideReqs[upgrades.sideGuns] || 99,
        apply: () => { upgrades.sideGuns++; },
      },
      {
        id: "missiles",
        name: "Ziel-Raketen",
        desc: upgrades.missiles === 0 ? "Automatische Suchraketen" : upgrades.missiles < 3 ? "Schnellere Doppel-Suchraketen" : "MAXIMAL",
        level: upgrades.missiles,
        max: 3,
        cost: missileCosts[upgrades.missiles] || 0,
        reqSector: missileReqs[upgrades.missiles] || 99,
        apply: () => { upgrades.missiles++; },
      },
      {
        id: "rearGun",
        name: "Heck-Geschütz",
        desc: upgrades.rearGun === 0 ? "Laser-Deckung nach hinten" : upgrades.rearGun < 2 ? "Dreifach-Heck-Salve" : "MAXIMAL",
        level: upgrades.rearGun,
        max: 2,
        cost: rearCosts[upgrades.rearGun] || 0,
        reqSector: rearReqs[upgrades.rearGun] || 99,
        apply: () => { upgrades.rearGun++; },
      },
      {
        id: "fireRate",
        name: "Feuerrate-Turbo",
        desc: upgrades.fireRate < 3 ? "Höhere Schussfrequenz & Tempo" : "MAXIMAL",
        level: upgrades.fireRate,
        max: 3,
        cost: fireCosts[upgrades.fireRate] || 0,
        reqSector: fireReqs[upgrades.fireRate] || 99,
        apply: () => { upgrades.fireRate++; },
      },
      {
        id: "shieldMax",
        name: "Energie-Schild",
        desc: upgrades.shieldMax < 3 ? "Regenerierender Schutzschild (+1 Treffer)" : "MAXIMAL",
        level: upgrades.shieldMax,
        max: 3,
        cost: shieldCosts[upgrades.shieldMax] || 0,
        reqSector: shieldReqs[upgrades.shieldMax] || 99,
        apply: () => {
          upgrades.shieldMax++;
          ship.shieldHp = upgrades.shieldMax;
        },
      },
      {
        id: "thrusters",
        name: "Schubdüsen",
        desc: upgrades.thrusters < 3 ? "Schnelleres & wendigeres Ausweichen" : "MAXIMAL",
        level: upgrades.thrusters,
        max: 3,
        cost: thrusterCosts[upgrades.thrusters] || 0,
        reqSector: thrusterReqs[upgrades.thrusters] || 99,
        apply: () => { upgrades.thrusters++; },
      },
      {
        id: "life",
        name: "Extra-Leben",
        desc: lives < MAX_LIVES ? "+1 Leben sofort reparieren" : "Maximale Leben erreicht",
        level: lives,
        max: MAX_LIVES,
        cost: 200 + (level - 1) * 30,
        reqSector: 1,
        consumable: true,
        apply: () => { lives = Math.min(MAX_LIVES, lives + 1); },
      },
      {
        id: "bomb",
        name: "Megablast-Bombe",
        desc: bombs < 5 ? "+1 Smart-Bomb (Taste B / Shift)" : "Bombenlager voll (5/5)",
        level: bombs,
        max: 5,
        cost: 120 + (level - 1) * 15,
        reqSector: 1,
        consumable: true,
        apply: () => { bombs = Math.min(5, bombs + 1); },
      },
    ];
  }

  function renderShop() {
    if (!shopGridEl) return;
    const nextSector = level + 1;
    shopTitleEl.textContent = `Crispins Raumschiff-Shop · Sektor ${level} geschafft!`;
    shopQuoteEl.textContent = SHOP_QUOTES[(level - 1) % SHOP_QUOTES.length];
    shopCreditsEl.textContent = `${credits} ¤`;
    shopLivesEl.textContent = `♥ ${lives}/${MAX_LIVES} · ✹ ${bombs} · Freigabe Sektor ${nextSector}`;
    shopContinueBtn.textContent = `Weiter zu Sektor ${nextSector} →`;

    const SHOP_ICONS = {
      cannon: "⚡",
      sideGuns: "⇹",
      missiles: "⌖",
      rearGun: "▼",
      fireRate: "»",
      shieldMax: "◈",
      thrusters: "▲",
      life: "♥",
      bomb: "✹",
    };

    shopGridEl.replaceChildren();
    for (const item of getShopItems()) {
      const maxed = item.level >= item.max;
      const locked = !maxed && nextSector < item.reqSector;
      const canAfford = !maxed && !locked && credits >= item.cost;

      const card = document.createElement("div");
      card.className = "xn-shop-card" + (maxed ? " is-maxed" : locked ? " is-locked" : canAfford ? " is-affordable" : "");

      const head = document.createElement("div");
      head.className = "xn-shop-card-head";
      const titleWrap = document.createElement("div");
      titleWrap.className = "xn-shop-title-wrap";
      const glyph = document.createElement("span");
      glyph.className = "xn-shop-glyph";
      glyph.setAttribute("aria-hidden", "true");
      glyph.textContent = SHOP_ICONS[item.id] || "◆";
      const title = document.createElement("strong");
      title.textContent = item.name;
      titleWrap.append(glyph, title);

      const lvl = document.createElement("span");
      lvl.className = "xn-shop-lvl";
      lvl.textContent = item.consumable ? `${item.level}/${item.max}` : `ST.${item.level}/${item.max}`;
      head.append(titleWrap, lvl);

      // Xenon 2 segmented LED upgrade level meter
      const leds = document.createElement("div");
      leds.className = "xn-shop-leds";
      leds.setAttribute("aria-hidden", "true");
      for (let seg = 0; seg < item.max; seg++) {
        const pip = document.createElement("span");
        pip.className = "xn-shop-led" + (seg < item.level ? " is-on" : "");
        leds.append(pip);
      }

      const desc = document.createElement("p");
      desc.className = "xn-shop-desc";
      desc.textContent = locked
        ? `${item.desc} (Freigabe ab Sektor ${item.reqSector})`
        : item.desc;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "xn-shop-buy-btn";
      btn.disabled = !canAfford;
      btn.textContent = maxed
        ? "✓ MAXIMAL"
        : locked
          ? `🔒 AB SEKTOR ${item.reqSector} · ${item.cost} ¤`
          : `EINBAUEN · ${item.cost} ¤`;
      btn.addEventListener("click", () => {
        if (state !== "shop" || locked || credits < item.cost || item.level >= item.max) return;
        credits -= item.cost;
        item.apply();
        sfx("buy");
        renderShop();
      });

      card.append(head, leds, desc, btn);
      shopGridEl.append(card);
    }
  }

  function openShop() {
    state = "shop";
    clearInputs();
    eBullets = [];
    pBullets = [];
    enemies = [];
    capsules = [];
    hideAllOverlays();
    renderShop();
    shopOverlay.classList.add("active");
    if (shopContinueBtn) shopContinueBtn.focus({ preventScroll: true });
  }

  function finishGame(lastSolution = "") {
    state = "gameover";
    clearInputs();
    stopBgm();
    hideAllOverlays();
    if (typeof saveXenonHighscore === "function" && playerName && score > 0) {
      saveXenonHighscore(playerName, score);
    }
    goFinalEl.textContent = `${playerName}: ${score} Punkte · Sektor ${level} · ✓ ${correctWords} / ✕ ${wrongWords}`;
    goRevealEl.textContent = lastSolution ? `Die letzte Lösung war: ${lastSolution}` : "";
    gameOverOverlay.classList.add("active");
    if (restartBtn) restartBtn.focus({ preventScroll: true });
  }

  /* ---------- Update Loop ---------- */
  function update(dt) {
    elapsedTime += dt;

    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
      if (shakeTime <= 0) shakeAmp = 0;
    }
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.6);
    if (bannerTimer > 0) bannerTimer = Math.max(0, bannerTimer - dt);

    // Always animate starfield subtly
    const starScroll = state === "playing" || state === "bossWarn" ? 130 : state === "boss" ? 65 : 28;
    for (const st of stars) {
      st.y += starScroll * (0.35 + st.layer * 0.42) * dt;
      if (st.y > H + 4) {
        st.y = -4;
        st.x = Math.random() * W;
      }
    }

    if (state !== "playing" && state !== "bossWarn" && state !== "boss") return;

    const worldScrollSpeed = state === "boss" ? 72 : 122 + (level - 1) * 10;
    scrollDist += worldScrollSpeed * dt;

    if (state === "playing") {
      levelProgress += worldScrollSpeed * dt;
      if (levelProgress >= levelLength) {
        levelProgress = levelLength;
        startBossWarning();
      }
    } else if (state === "bossWarn") {
      bossWarnTimer -= dt;
      if (bossWarnTimer <= 0) {
        spawnBoss();
      }
    }

    // Player movement (Keyboard + Analog Joystick + Left Mouse / Touch drag)
    const moveSpeed = (335 + upgrades.thrusters * 42) * (pointerSteerDown ? 1.35 : 1);
    let ix = 0;
    let iy = 0;
    if (keys.ArrowLeft || keys.KeyA) ix -= 1;
    if (keys.ArrowRight || keys.KeyD) ix += 1;
    if (keys.ArrowUp || keys.KeyW) iy -= 1;
    if (keys.ArrowDown || keys.KeyS) iy += 1;

    if (joyState.active && (Math.abs(joyState.dx) > 0.05 || Math.abs(joyState.dy) > 0.05)) {
      ix = joyState.dx;
      iy = joyState.dy;
    } else if (pointerSteerDown && pointerTarget) {
      const dx = pointerTarget.x - ship.x;
      const dy = pointerTarget.y - ship.y;
      const d = Math.hypot(dx, dy);
      if (d > 5) {
        ix = dx / Math.max(d, 26);
        iy = dy / Math.max(d, 26);
      }
    }

    const mag = Math.hypot(ix, iy);
    if (mag > 1) {
      ix /= mag;
      iy /= mag;
    }

    ship.vx = ix * moveSpeed;
    ship.vy = iy * moveSpeed;
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    ship.bank += (ix * 0.28 - ship.bank) * Math.min(1, dt * 12);

    // Clamp inside biomechanical canyon walls
    const worldYAtShip = scrollDist + (H - ship.y);
    const leftBound = wallWidthAt(worldYAtShip, 0) + 28;
    const rightBound = W - wallWidthAt(worldYAtShip, 1) - 28;
    ship.x = Math.max(leftBound, Math.min(rightBound, ship.x));
    ship.y = Math.max(HUD_H + 34, Math.min(H - 36, ship.y));

    if (ship.invuln > 0) ship.invuln = Math.max(0, ship.invuln - dt);
    if (ship.overdriveTimer > 0) ship.overdriveTimer = Math.max(0, ship.overdriveTimer - dt);

    // Shield regeneration
    if (upgrades.shieldMax > 0 && ship.shieldHp < upgrades.shieldMax) {
      ship.shieldRegenTimer -= dt;
      if (ship.shieldRegenTimer <= 0) {
        ship.shieldHp++;
        ship.shieldRegenTimer = 9.0;
        addPopup(ship.x, ship.y - 24, "SCHILD GELADEN", "#72f5ff", 0.85);
      }
    }

    // Firing
    ship.fireCd = Math.max(0, ship.fireCd - dt);
    ship.missileCd = Math.max(0, ship.missileCd - dt);
    const wantsFire = keys.Space || keys.KeyJ || touchFiring || mouseRightFiring;
    if (wantsFire && ship.fireCd <= 0) {
      firePlayerWeapons();
    }
    if (wantsFire && ship.missileCd <= 0 && (upgrades.missiles > 0 || (ship.overdriveTimer > 0 && ship.overdriveType === "homing"))) {
      fireHomingMissiles();
    }

    // Spawn enemies during level
    if (state === "playing") {
      enemySpawnTimer -= dt;
      if (enemySpawnTimer <= 0) {
        spawnEnemyWave();
        enemySpawnTimer = Math.max(1.15, 2.55 - level * 0.18) + Math.random() * 0.6;
      }
    }

    // Spawn vocabulary capsules
    if ((state === "playing" || state === "boss") && capsules.length === 0) {
      capsuleWaveTimer -= dt;
      if (capsuleWaveTimer <= 0) {
        spawnCapsuleWave();
      }
    }

    // Update Boss
    if (state === "boss") {
      updateBoss(dt);
    }

    // Update Player Bullets (including Homing Missiles!)
    for (let i = pBullets.length - 1; i >= 0; i--) {
      const b = pBullets[i];
      if (b.kind === "missile") {
        b.life -= dt;
        // Home onto nearest alien creature or boss (NEVER lock onto vocabulary capsules!)
        let target = null;
        let bestDist = Infinity;
        for (const e of enemies) {
          const d = Math.hypot(e.x - b.x, e.y - b.y);
          if (d < bestDist) {
            bestDist = d;
            target = e;
          }
        }
        if (boss && boss.hp > 0 && boss.dyingTimer <= 0) {
          const d = Math.hypot(boss.x - b.x, boss.y - b.y);
          if (d < bestDist) target = boss;
        }
        if (target) {
          const dx = target.x - b.x;
          const dy = target.y - b.y;
          const len = Math.hypot(dx, dy) || 1;
          b.vx += (dx / len * 480 - b.vx) * Math.min(1, dt * 5.5);
          b.vy += (dy / len * 480 - b.vy) * Math.min(1, dt * 5.5);
        } else {
          b.vy = Math.min(b.vy, -360);
        }
        if (b.life <= 0) {
          pBullets.splice(i, 1);
          continue;
        }
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < -30 || b.x > W + 30 || b.y < -30 || b.y > H + 30) {
        pBullets.splice(i, 1);
        continue;
      }

      // Check hit against Enemies
      let hit = false;
      for (let j = enemies.length - 1; j >= 0; j--) {
        const e = enemies[j];
        if (Math.hypot(e.x - b.x, e.y - b.y) <= e.r + 7) {
          e.hp -= b.dmg;
          e.hitFlash = 0.1;
          hit = true;
          if (e.hp <= 0) killEnemy(j);
          else sfx("hit");
          break;
        }
      }
      if (hit) {
        pBullets.splice(i, 1);
        continue;
      }

      // Check hit against Boss (base weapons deal minimal armor-deflected damage; Superweapons pierce!)
      if (state === "boss" && boss && boss.hp > 0 && boss.dyingTimer <= 0) {
        if (Math.abs(b.x - boss.x) <= boss.w * 0.5 && Math.abs(b.y - boss.y) <= boss.h * 0.5) {
          const isSuper = Boolean(b.superWeapon);
          const dealt = isSuper ? b.dmg : Math.max(0.15, b.dmg * 0.15);
          boss.hp -= dealt;
          boss.hitFlash = isSuper ? 0.1 : 0.03;
          hit = true;
          spawnExplosion(
            b.x,
            b.y,
            isSuper ? ["#6bffb8", "#ffe478", "#ffffff"] : ["#8ea6c4", "#556880"],
            isSuper ? 5 : 2,
            isSuper ? 140 : 75,
            false
          );
          if (!isSuper && elapsedTime > (boss.armorHintCd || 0)) {
            boss.armorHintCd = elapsedTime + 4.0;
            addPopup(boss.x, boss.y + 42, "PANZERUNG · KAPSEL FÜR SUPERWAFFE!", "#9ec2e6", 0.92);
          }
          if (boss.hp <= 0) {
            boss.hp = 0;
            boss.dyingTimer = 1.6;
            eBullets = [];
            sfx("bossDie");
            triggerShake(16, 1.1);
            showBanner(`✦ ${boss.name.toUpperCase()} BESIEGT! ✦`, "#6bffb8", 2.2);
          } else {
            sfx("hit");
          }
        }
      }
      if (hit) {
        pBullets.splice(i, 1);
        continue;
      }

      // Vocabulary Space Capsules are indestructible and must be collected by flying into them.
    }

    // Update Enemies
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      e.phase += dt;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);

      if (e.type === "mite") {
        e.x += Math.sin(e.phase * 3.8) * 115 * dt;
        e.y += e.vy * dt;
      } else if (e.type === "beetle") {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        const leftW = wallWidthAt(scrollDist + (H - e.y), 0) + 34;
        const rightW = W - wallWidthAt(scrollDist + (H - e.y), 1) - 34;
        if (e.x < leftW || e.x > rightW) e.vx *= -1;
      } else if (e.type === "jelly") {
        e.x += Math.sin(e.phase * 1.9) * 55 * dt;
        e.y += e.vy * dt;
      } else if (e.type === "turret") {
        e.y += worldScrollSpeed * dt;
        const wy = scrollDist + (H - e.y);
        e.x = e.side === 0 ? wallWidthAt(wy, 0) + 8 : W - wallWidthAt(wy, 1) - 8;
      }

      // Enemy shooting!
      e.fireCd -= dt;
      if (e.fireCd <= 0 && e.y > HUD_H + 10 && e.y < H - 120) {
        const dx = ship.x - e.x;
        const dy = ship.y - e.y;
        const ang = Math.atan2(dy, dx);
        const bSpd = 210 + level * 15;
        if (e.type === "jelly") {
          for (let k = 0; k < 4; k++) {
            const a = e.phase + (k * Math.PI) / 2;
            eBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * (bSpd * 0.8), vy: Math.sin(a) * (bSpd * 0.8), r: 5.5, color: "#ff7ee2" });
          }
          e.fireCd = Math.max(1.45, 2.3 - level * 0.1);
        } else if (e.type === "beetle") {
          for (const spread of [-0.15, 0.15]) {
            eBullets.push({ x: e.x, y: e.y + 16, vx: Math.cos(ang + spread) * bSpd, vy: Math.sin(ang + spread) * bSpd, r: 5.5, color: "#ff9a42" });
          }
          e.fireCd = Math.max(1.25, 2.0 - level * 0.09);
        } else {
          eBullets.push({ x: e.x, y: e.y + 10, vx: Math.cos(ang) * bSpd, vy: Math.sin(ang) * bSpd, r: 5, color: "#ff9a42" });
          e.fireCd = Math.max(1.4, 2.35 - level * 0.1);
        }
      }

      // Collision with player ship
      if (Math.hypot(e.x - ship.x, e.y - ship.y) < e.r + 18) {
        killEnemy(i, true);
        damagePlayer(false);
        if (state !== "playing" && state !== "boss") return;
        continue;
      }

      if (e.y > H + 70) enemies.splice(i, 1);
    }

    // Update Enemy Bullets
    for (let i = eBullets.length - 1; i >= 0; i--) {
      const b = eBullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) {
        eBullets.splice(i, 1);
        continue;
      }
      if (Math.hypot(b.x - ship.x, b.y - ship.y) < b.r + 14) {
        eBullets.splice(i, 1);
        damagePlayer(false);
        if (state !== "playing" && state !== "boss") return;
      }
    }

    // Update Vocabulary Space Capsules (indestructible — collect with ship!)
    for (let i = capsules.length - 1; i >= 0; i--) {
      const cap = capsules[i];
      cap.bob += dt * 3.2;
      cap.y += cap.vy * dt;

      if (Math.abs(ship.x - cap.x) < cap.w * 0.44 + 10 && Math.abs(ship.y - cap.y) < cap.h * 0.44 + 10) {
        resolveCapsule(cap);
        if (state !== "playing" && state !== "boss") return;
        break;
      }

      if (cap.y > H + 60) {
        capsules.splice(i, 1);
        if (capsules.length === 0) {
          capsuleWaveTimer = 1.6;
        }
      }
    }

    // Update Pickups (Credits)
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i];
      p.t += dt;
      p.y += p.vy * dt;
      const dx = ship.x - p.x;
      const dy = ship.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < 130) {
        p.x += (dx / (d || 1)) * 270 * dt;
        p.y += (dy / (d || 1)) * 270 * dt;
      }
      if (d < 28) {
        credits += p.value;
        score += 15;
        sfx("coin");
        addPopup(p.x, p.y - 8, `+${p.value}¤`, "#ffe478", 0.85);
        pickups.splice(i, 1);
        continue;
      }
      if (p.y > H + 30) pickups.splice(i, 1);
    }

    // Particles, Shockwaves & Popups
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.life -= dt;
      sw.r = sw.maxR * (1 - sw.life / sw.maxLife);
      if (sw.life <= 0) shockwaves.splice(i, 1);
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.y -= 36 * dt;
      pop.life -= dt;
      if (pop.life <= 0) popups.splice(i, 1);
    }
  }

  /* ---------- Rendering (Xenon 2 Biomechanical Aesthetic) ---------- */
  function drawBackgroundAndWalls() {
    const sec = currentSector();
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, sec.bgTop);
    bgGrad.addColorStop(1, sec.bgBot);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Layer 1: High-res Seamless Parallax Cosmic Nebula Backdrop
    if (NEBULA_TEX) {
      const nebW = W;
      const nebH = Math.round(nebW * (NEBULA_TEX.height / NEBULA_TEX.width));
      const nebScroll = scrollDist * 0.16;
      const baseTile = Math.floor(nebScroll / nebH);
      const offY = nebScroll % nebH;
      ctx.save();
      ctx.globalAlpha = 0.62;
      let tIdx = 0;
      for (let ty = -nebH + offY; ty < H + nebH; ty += nebH, tIdx++) {
        const flipY = ((baseTile - tIdx) & 1) !== 0;
        ctx.save();
        if (flipY) {
          ctx.translate(0, ty + nebH);
          ctx.scale(1, -1);
          ctx.drawImage(NEBULA_TEX, 0, 0, nebW, nebH);
        } else {
          ctx.drawImage(NEBULA_TEX, 0, ty, nebW, nebH);
        }
        ctx.restore();
      }
      ctx.restore();
    }

    // Layer 2: Volumetric Drifting Sector Fog & Gas Clouds (Parallax Depth)
    const fogScroll = scrollDist * 0.28;
    for (let f = 0; f < 4; f++) {
      const spanH = H + 380;
      const fy = ((f * (spanH / 4) + fogScroll) % spanH) - 190;
      const fx = W * (0.24 + ((f * 0.29) % 0.56)) + Math.sin(elapsedTime * 0.35 + f * 2.1) * 42;
      const fr = isPortrait ? 190 + (f % 2) * 55 : 240 + (f % 2) * 75;
      const fog = ctx.createRadialGradient(fx, fy, 12, fx, fy, fr);
      fog.addColorStop(0, f % 2 === 0 ? sec.nebula : "rgba(74, 152, 198, 0.11)");
      fog.addColorStop(0.55, "rgba(22, 46, 78, 0.06)");
      fog.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = fog;
      ctx.fillRect(0, 0, W, H);
    }

    // Layer 3: Parallax Starfield
    for (const st of stars) {
      const alpha = 0.35 + 0.55 * Math.abs(Math.sin(elapsedTime * (1.2 + st.layer) + st.twinkle));
      ctx.fillStyle = st.layer === 2 ? `rgba(255, 224, 175, ${alpha})` : `rgba(186, 218, 255, ${alpha})`;
      ctx.fillRect(st.x, st.y, st.size, st.size);
    }

    // Layer 4: Left & Right High-Res Scrolling Xenon 2 Biomechanical Canyon Walls
    const stepY = 24;
    const tileW = isPortrait ? 112 : 168;
    const tileH = WALL_TEX ? Math.round(tileW * (WALL_TEX.height / WALL_TEX.width)) : 260;

    for (let side = 0; side < 2; side++) {
      const traceWallPath = () => {
        ctx.beginPath();
        if (side === 0) ctx.moveTo(0, 0);
        else ctx.moveTo(W, 0);
        for (let sy = 0; sy <= H + stepY; sy += stepY) {
          const wy = scrollDist + (H - sy);
          const w = wallWidthAt(wy, side);
          ctx.lineTo(side === 0 ? w : W - w, sy);
        }
        if (side === 0) ctx.lineTo(0, H + stepY);
        else ctx.lineTo(W, H + stepY);
        ctx.closePath();
      };

      // Deep canyon shadow cast onto space beside wall
      ctx.save();
      ctx.strokeStyle = "rgba(2, 5, 10, 0.65)";
      ctx.lineWidth = 18;
      ctx.beginPath();
      for (let sy = 0; sy <= H + stepY; sy += stepY) {
        const wy = scrollDist + (H - sy);
        const w = wallWidthAt(wy, side);
        const ex = side === 0 ? w + 5 : W - w - 5;
        if (sy === 0) ctx.moveTo(ex, sy);
        else ctx.lineTo(ex, sy);
      }
      ctx.stroke();
      ctx.restore();

      // Clip interior of wall polygon and fill with seamless HD Xenon 2 steel bulkhead texture
      ctx.save();
      traceWallPath();
      ctx.fillStyle = sec.wallDark;
      ctx.fill();
      ctx.clip();

      if (WALL_TEX) {
        const baseTile = Math.floor(scrollDist / tileH);
        const offY = scrollDist % tileH;
        let tIdx = 0;
        for (let ty = -tileH + offY; ty <= H + tileH; ty += tileH, tIdx++) {
          const flipY = ((baseTile - tIdx) & 1) !== 0;
          ctx.save();
          if (side === 0) {
            ctx.translate(0, flipY ? ty + tileH : ty);
            if (flipY) ctx.scale(1, -1);
            ctx.drawImage(WALL_TEX, 0, 0, tileW, tileH);
          } else {
            ctx.translate(W, flipY ? ty + tileH : ty);
            ctx.scale(-1, flipY ? -1 : 1);
            ctx.drawImage(WALL_TEX, 0, 0, tileW, tileH);
          }
          ctx.restore();
        }

        // Subtle sector atmosphere color grading over steel texture
        ctx.fillStyle = sec.wallMid;
        ctx.globalAlpha = 0.24;
        ctx.fillRect(side === 0 ? 0 : W - tileW, 0, tileW, H);
        ctx.globalAlpha = 1;

        // Inner edge ambient depth gradient
        const edgeGrad = side === 0
          ? ctx.createLinearGradient(0, 0, WALL_BASE + 28, 0)
          : ctx.createLinearGradient(W, 0, W - WALL_BASE - 28, 0);
        edgeGrad.addColorStop(0, "rgba(4, 7, 14, 0.55)");
        edgeGrad.addColorStop(0.7, "rgba(4, 7, 14, 0.08)");
        edgeGrad.addColorStop(1, "rgba(180, 212, 245, 0.12)");
        ctx.fillStyle = edgeGrad;
        ctx.fillRect(side === 0 ? 0 : W - tileW, 0, tileW, H);
      }
      ctx.restore();

      // Brushed-chrome inner canyon rim bevel
      ctx.save();
      ctx.strokeStyle = "#080c14";
      ctx.lineWidth = 6;
      ctx.beginPath();
      for (let sy = 0; sy <= H + stepY; sy += stepY) {
        const wy = scrollDist + (H - sy);
        const w = wallWidthAt(wy, side);
        const ex = side === 0 ? w : W - w;
        if (sy === 0) ctx.moveTo(ex, sy);
        else ctx.lineTo(ex, sy);
      }
      ctx.stroke();

      ctx.strokeStyle = sec.wallHi;
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.restore();

      // Layer 5: Scrolling High-Res Wall Bulkhead Modules & Alien Space Flora (Weltraumgewächse)
      const decoSpacing = isPortrait ? 132 : 148;
      const decoOffset = scrollDist % decoSpacing;
      const podSp = SPRITES.wallPod;
      const floraSp = SPRITES.flora;

      for (let sy = -decoSpacing + decoOffset; sy <= H + decoSpacing; sy += decoSpacing) {
        const wy = scrollDist + (H - sy);
        const slotIdx = Math.round(wy / decoSpacing);
        const w = wallWidthAt(wy, side);
        const rimX = side === 0 ? w : W - w;
        const isFloraSlot = ((slotIdx + side) & 1) === 1;

        if (isFloraSlot && floraSp) {
          // Decorative bioluminescent Xenon 2 Alien Space Flora swaying gently from the wall
          const fh = isPortrait ? 58 : 76;
          const fw = fh * floraSp.aspect;
          const sway = Math.sin(elapsedTime * 1.9 + slotIdx * 1.3 + side * 2) * 0.07;

          ctx.save();
          ctx.translate(rimX + (side === 0 ? -10 : 10), sy);
          if (side === 1) ctx.scale(-1, 1);
          ctx.rotate(sway);

          // Soft bioluminescent aura behind space plant
          const fGlow = ctx.createRadialGradient(fw * 0.25, 0, 4, fw * 0.25, 0, fh * 0.62);
          fGlow.addColorStop(0, "rgba(74, 240, 198, 0.22)");
          fGlow.addColorStop(0.6, "rgba(255, 196, 86, 0.09)");
          fGlow.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = fGlow;
          ctx.beginPath();
          ctx.arc(fw * 0.25, 0, fh * 0.62, 0, Math.PI * 2);
          ctx.fill();

          ctx.drawImage(floraSp.canvas, -fw * 0.26, -fh / 2, fw, fh);
          ctx.restore();
        } else if (podSp) {
          // High-res armored steel wall-rim bulkhead pod with glowing amber power crystal
          const ph = isPortrait ? 44 : 58;
          const pw = ph * podSp.aspect;

          ctx.save();
          ctx.translate(rimX + (side === 0 ? -18 : 18), sy);
          if (side === 1) ctx.scale(-1, 1);
          ctx.drawImage(podSp.canvas, -pw * 0.44, -ph / 2, pw, ph);

          // Subtle pulsing core highlight
          const pulse = 0.45 + 0.45 * Math.sin(elapsedTime * 4 + slotIdx);
          const pGlow = ctx.createRadialGradient(0, 0, 1, 0, 0, ph * 0.34);
          pGlow.addColorStop(0, `rgba(255, 206, 94, ${0.32 * pulse})`);
          pGlow.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = pGlow;
          ctx.beginPath();
          ctx.arc(0, 0, ph * 0.34, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          // Procedural fallback while wall props load
          const nodeX = side === 0 ? w - 13 : W - w + 13;
          ctx.fillStyle = sec.bioAccent;
          ctx.beginPath();
          ctx.arc(nodeX, sy, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function drawShip() {
    if (ship.invuln > 0 && Math.floor(elapsedTime * 16) % 2 === 0) return;
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.bank);

    // Animated twin Xenon 2 afterburner plasma plumes
    const flicker = 16 + Math.sin(elapsedTime * 46) * 6;
    for (const tx of [-9, 9]) {
      const grad = ctx.createLinearGradient(tx, 20, tx, 26 + flicker);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.32, "#7cf4ff");
      grad.addColorStop(0.68, "#ff9f38");
      grad.addColorStop(1, "rgba(255, 68, 32, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(tx - 5.5, 20);
      ctx.lineTo(tx + 5.5, 20);
      ctx.lineTo(tx, 26 + flicker);
      ctx.closePath();
      ctx.fill();
    }

    // Visible Upgraded Side-Gun Wing Pods (armored chrome wing blasters)
    if (upgrades.sideGuns > 0 || (ship.overdriveTimer > 0 && ship.overdriveType === "side")) {
      for (const sgn of [-1, 1]) {
        const px = sgn < 0 ? -36 : 26;
        const podGrad = ctx.createLinearGradient(px, -10, px + 10, 12);
        podGrad.addColorStop(0, "#b9cce0");
        podGrad.addColorStop(0.5, "#596e87");
        podGrad.addColorStop(1, "#222c3a");
        ctx.fillStyle = podGrad;
        ctx.strokeStyle = "#0b0f17";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(px, -8, 10, 20, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#6bffb8";
        ctx.fillRect(px + 2.5, -13, 5, 6);
      }
    }

    // Visible Rear Tail Laser Pod
    if (upgrades.rearGun > 0) {
      ctx.fillStyle = "#9e6b46";
      ctx.strokeStyle = "#0b0f17";
      ctx.lineWidth = 1.8;
      ctx.fillRect(-5, 22, 10, 10);
      ctx.strokeRect(-5, 22, 10, 10);
      ctx.fillStyle = "#ffb84d";
      ctx.fillRect(-2.5, 30, 5, 4);
    }

    const playerSp = SPRITES.player;
    if (playerSp) {
      const sh = 74;
      const sw = sh * playerSp.aspect;
      ctx.drawImage(playerSp.canvas, -sw / 2, -sh / 2 - 2, sw, sh);
    } else {
      // Fallback metallic vector fighter while sprite loads
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#0e121b";
      ctx.lineWidth = 2.5;
      ctx.fillStyle = "#5a6b82";
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(26, 12);
      ctx.lineTo(22, 18);
      ctx.lineTo(10, 14);
      ctx.lineTo(-10, 14);
      ctx.lineTo(-22, 18);
      ctx.lineTo(-26, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#aebfd4";
      ctx.beginPath();
      ctx.moveTo(0, -32);
      ctx.lineTo(11, 2);
      ctx.lineTo(9, 18);
      ctx.lineTo(-9, 18);
      ctx.lineTo(-11, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#3dd8ff";
      ctx.beginPath();
      ctx.ellipse(0, -6, 4.8, 10.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Active Energy Shield Bubble
    if (ship.shieldHp > 0) {
      const sr = 38 + Math.sin(elapsedTime * 8) * 1.8;
      const shGrad = ctx.createRadialGradient(0, -2, sr * 0.65, 0, -2, sr);
      shGrad.addColorStop(0, "rgba(114, 245, 255, 0)");
      shGrad.addColorStop(1, "rgba(114, 245, 255, 0.28)");
      ctx.fillStyle = shGrad;
      ctx.beginPath();
      ctx.arc(0, -2, sr, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(114, 245, 255, 0.78)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, -2, sr, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Superweapon Overdrive Live Countdown Ring
    if (ship.overdriveTimer > 0) {
      const frac = Math.max(0, Math.min(1, ship.overdriveTimer / OVERDRIVE_DURATION));
      const lowWarn = ship.overdriveTimer < 1.3;
      const startAng = -Math.PI / 2;
      ctx.strokeStyle = "rgba(107, 255, 184, 0.16)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -2, 43, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = lowWarn ? "#ffb84d" : "#6bffb8";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, -2, 43, startAng, startAng + Math.PI * 2 * frac);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawEnemy(e) {
    ctx.save();
    ctx.translate(e.x, e.y);
    const flash = e.hitFlash > 0;
    const sp = SPRITES[e.type];

    if (sp) {
      let sh = 58;
      let ox = 0;
      let oy = 0;
      if (e.type === "mite") {
        sh = 56;
        ctx.rotate(Math.cos(e.phase * 3.8) * 0.14);
        ctx.scale(1 + Math.sin(e.phase * 18) * 0.055, 1);
      } else if (e.type === "beetle") {
        sh = 68;
        ctx.rotate(Math.sin(e.phase * 4) * 0.055);
      } else if (e.type === "jelly") {
        sh = 72;
        const p = Math.sin(e.phase * 6) * 0.06;
        ctx.scale(1 + p, 1 - p * 0.8);
      } else if (e.type === "turret") {
        sh = 48;
        ox = 4;
        const ang = Math.atan2(ship.y - e.y, ship.x - e.x);
        ctx.rotate(ang);
      }

      const sw = sh * sp.aspect;
      ctx.drawImage(sp.canvas, -sw / 2 + ox, -sh / 2 + oy, sw, sh);
      if (flash) {
        ctx.globalAlpha = 0.8;
        ctx.drawImage(sp.flash, -sw / 2 + ox, -sh / 2 + oy, sw, sh);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      return;
    }

    // Procedural fallback while sprite images load
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#10131c";
    ctx.lineWidth = 2.2;

    if (e.type === "mite") {
      const wing = Math.sin(e.phase * 14) * 4;
      ctx.fillStyle = flash ? "#ffffff" : "#9c5e3a";
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = flash ? "#ffffff" : "#d98f45";
      ctx.beginPath();
      ctx.moveTo(-14, -4);
      ctx.lineTo(-24, -10 + wing);
      ctx.lineTo(-16, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(14, -4);
      ctx.lineTo(24, -10 + wing);
      ctx.lineTo(16, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (e.type === "beetle") {
      ctx.fillStyle = flash ? "#ffffff" : "#4a5d73";
      ctx.beginPath();
      ctx.ellipse(0, 0, 24, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (e.type === "jelly") {
      ctx.fillStyle = flash ? "#ffffff" : "#6e4285";
      ctx.beginPath();
      ctx.arc(0, -4, 22, Math.PI, 0);
      ctx.lineTo(22, 8);
      ctx.lineTo(-22, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (e.type === "turret") {
      ctx.fillStyle = flash ? "#ffffff" : "#5a6372";
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const ang = Math.atan2(ship.y - e.y, ship.x - e.x);
      ctx.rotate(ang);
      ctx.fillStyle = "#d9923f";
      ctx.fillRect(0, -5, 22, 10);
      ctx.strokeRect(0, -5, 22, 10);
    }

    ctx.restore();
  }

  function drawBoss() {
    if (!boss) return;
    ctx.save();
    ctx.translate(boss.x, boss.y);
    const flash = boss.hitFlash > 0;
    const bossSp = SPRITES.boss;
    const coreColors = ["#ff6838", "#5bff9a", "#ff5ee2", "#52ebff", "#ff3b3b"];
    const sectorAura = coreColors[boss.type % coreColors.length];

    if (bossSp) {
      const breathe = 1 + Math.sin(boss.phase * 4.2) * 0.025;
      const bw = (isPortrait ? 184 : 220) * breathe;
      const bh = bw / bossSp.aspect;

      // Menacing sector-colored reactor glow beneath the biomechanical dreadnought
      const aura = ctx.createRadialGradient(0, -4, 14, 0, -4, bw * 0.56);
      aura.addColorStop(0, `${sectorAura}55`);
      aura.addColorStop(0.55, `${sectorAura}1a`);
      aura.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -4, bw * 0.56, 0, Math.PI * 2);
      ctx.fill();

      ctx.drawImage(bossSp.canvas, -bw / 2, -bh / 2, bw, bh);

      // Subtle sector-colored central eye pulse
      ctx.globalCompositeOperation = "lighter";
      const eyeGlow = ctx.createRadialGradient(0, -bh * 0.06, 2, 0, -bh * 0.06, 22 + Math.sin(boss.phase * 8) * 4);
      eyeGlow.addColorStop(0, "#ffffff");
      eyeGlow.addColorStop(0.4, sectorAura);
      eyeGlow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = eyeGlow;
      ctx.beginPath();
      ctx.arc(0, -bh * 0.06, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";

      if (flash) {
        ctx.globalAlpha = 0.78;
        ctx.drawImage(bossSp.flash, -bw / 2, -bh / 2, bw, bh);
        ctx.globalAlpha = 1;
      }
    } else {
      // Procedural fallback while boss sprite loads
      const pulse = Math.sin(boss.phase * 5) * 4;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#0c1018";
      ctx.lineWidth = 3;
      ctx.fillStyle = flash ? "#ffffff" : "#445368";
      ctx.beginPath();
      ctx.roundRect(-62, -40, 124, 78, 18);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = sectorAura;
      ctx.beginPath();
      ctx.arc(0, 6, 20 + pulse * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Boss HP Bar just below top HUD
    const barW = Math.min(360, W - 44);
    const barX = (W - barW) / 2;
    const barY = HUD_H + 10;
    ctx.fillStyle = "rgba(10, 15, 25, 0.85)";
    ctx.fillRect(barX - 4, barY - 4, barW + 8, 24);
    ctx.strokeStyle = "#ff6d5e";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(barX - 4, barY - 4, barW + 8, 24);

    const ratio = Math.max(0, boss.hp / boss.maxHp);
    ctx.fillStyle = "#e84a3c";
    ctx.fillRect(barX, barY, barW * ratio, 16);
    ctx.fillStyle = "#fff5e6";
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`ENDGEGNER · ${boss.name.toUpperCase()} · ${Math.ceil(boss.hp)}/${boss.maxHp}`, W / 2, barY + 8.5);
  }

  function drawCapsule(cap) {
    ctx.save();
    ctx.translate(cap.x, cap.y + Math.sin(cap.bob) * 3);
    const pulse = 0.55 + 0.45 * Math.sin(cap.bob * 2.1);
    const capSp = SPRITES.capsule;

    if (capSp) {
      const drawW = isPortrait ? cap.w + 22 : cap.w + 44;
      const drawH = isPortrait ? 64 : 78;

      // Subtle warm-cyan collectible docking glow behind the rescue pod
      const podGlow = ctx.createRadialGradient(0, 0, drawH * 0.2, 0, 0, drawW * 0.56);
      podGlow.addColorStop(0, `rgba(116, 206, 255, ${0.14 + pulse * 0.08})`);
      podGlow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = podGlow;
      ctx.beginPath();
      ctx.ellipse(0, 0, drawW * 0.56, drawH * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();

      // High-res Xenon 2 Rescue Capsule Sprite
      ctx.drawImage(capSp.canvas, -drawW / 2, -drawH / 2, drawW, drawH);

      // Pulsing docking beacon glints on left & right chrome tips
      ctx.fillStyle = `rgba(255, 208, 96, ${0.35 + pulse * 0.55})`;
      ctx.beginPath();
      ctx.arc(-drawW * 0.455, 0, 3.2, 0, Math.PI * 2);
      ctx.arc(drawW * 0.455, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Crisp illuminated telemetry vocabulary readout centered inside the dark glass viewport
      ctx.font = isPortrait
        ? '700 14px "Plus Jakarta Sans", Arial, sans-serif'
        : '700 16px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowColor = "rgba(116, 224, 255, 0.55)";
      ctx.shadowBlur = 7;
      ctx.fillStyle = "#f4f9ff";
      ctx.fillText(cap.text, 0, 1, drawW * 0.5);
      ctx.shadowBlur = 0;

      ctx.restore();
      return;
    }

    // Procedural fallback while capsule sprite loads
    const hw = cap.w / 2;
    const hh = cap.h / 2;
    ctx.lineJoin = "round";
    ctx.fillStyle = "#162336";
    ctx.strokeStyle = "#7cb8e8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-hw, -hh, cap.w, cap.h, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#5d748f";
    ctx.fillRect(-hw + 4, -hh + 6, 12, cap.h - 12);
    ctx.fillRect(hw - 16, -hh + 6, 12, cap.h - 12);

    ctx.font = '700 16px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f4f8ff";
    ctx.fillText(cap.text, 0, 1, cap.w - 36);

    ctx.restore();
  }

  function drawBulletsAndFx() {
    // Pickups (Gold Credit Chips)
    for (const p of pickups) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.t * 4);
      ctx.fillStyle = "#ffd65c";
      ctx.strokeStyle = "#593b0a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.rect(-7, -7, 14, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff8d6";
      ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();
    }

    // Player bullets
    for (const b of pBullets) {
      ctx.save();
      ctx.fillStyle = b.color;
      if (b.kind === "missile") {
        const ang = Math.atan2(b.vy, b.vx) + Math.PI / 2;
        ctx.translate(b.x, b.y);
        ctx.rotate(ang);
        ctx.fillStyle = "#e2ebf5";
        ctx.fillRect(-3, -8, 6, 14);
        ctx.fillStyle = "#ff5c42";
        ctx.fillRect(-3, -10, 6, 4);
        ctx.fillStyle = "#ffcf5c";
        ctx.fillRect(-2, 6, 4, 6);
      } else if (b.kind === "plasma") {
        ctx.beginPath();
        ctx.ellipse(b.x, b.y, 4.5, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.ellipse(b.x, b.y, 2, 7, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(b.x - 2.5, b.y - 9, 5, 16);
      }
      ctx.restore();
    }

    // Enemy bullets
    for (const b of eBullets) {
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff8e0";
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shockwaves
    for (const sw of shockwaves) {
      const a = Math.max(0, sw.life / sw.maxLife);
      ctx.save();
      ctx.globalAlpha = a * 0.85;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 5 * a + 1.5;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const p of particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.4 + 0.6 * a), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating Popups
    for (const pop of popups) {
      const a = Math.max(0, Math.min(1, pop.life / 0.4));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `800 ${Math.round(16 * pop.scale)}px "Plus Jakarta Sans", Arial, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#0a0f18";
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  function drawHud() {
    // Top metallic HUD strip
    ctx.fillStyle = "rgba(9, 14, 24, 0.94)";
    ctx.fillRect(0, 0, W, HUD_H);
    ctx.fillStyle = "#324763";
    ctx.fillRect(0, HUD_H - 2, W, 2);

    ctx.textBaseline = "middle";
    const prog = state === "boss" || state === "bossWarn" ? 1 : Math.min(1, levelProgress / levelLength);

    if (isPortrait) {
      // Compact 2-row Portrait HUD: Row 1 stats, Row 2 full-width Vocab Prompt
      ctx.textAlign = "left";
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.fillStyle = "#ff7c6e";
      ctx.fillText(`♥ ${lives}/${MAX_LIVES}`, 12, 16);
      ctx.fillStyle = "#72f5ff";
      ctx.fillText(`◈ ${ship.shieldHp}`, 86, 16);
      ctx.fillStyle = "#ffd65c";
      ctx.fillText(`✹ ${bombs}`, 138, 16);

      // Center compact sector bar on row 1
      ctx.textAlign = "center";
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillStyle = "#9ab0c9";
      ctx.fillText(`S${String(level).padStart(2, "0")}`, W * 0.48, 16);
      ctx.fillStyle = "#1c283b";
      ctx.fillRect(W * 0.52, 11, 74, 9);
      ctx.fillStyle = prog >= 1 ? "#ff6d5e" : "#f0a43c";
      ctx.fillRect(W * 0.52, 11, 74 * prog, 9);

      // Right: Score & Credits
      ctx.textAlign = "right";
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.fillStyle = "#fff4d9";
      ctx.fillText(`${score}✦  ${credits}¤`, W - 12, 16);

      // Row 2: Wide crystal-clear Vocab Prompt
      if (currentPrompt) {
        ctx.fillStyle = "#142033";
        ctx.strokeStyle = "#e6a84c";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(12, 31, W - 24, 48, 8);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = "center";
        ctx.font = '700 10px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillStyle = "#e6b86a";
        ctx.fillText(currentPrompt.label, W / 2, 43);

        ctx.font = '800 20px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillStyle = "#fff7e3";
        ctx.fillText(currentPrompt.promptText, W / 2, 63, W - 46);
      }
    } else {
      // Wide Landscape HUD
      ctx.textAlign = "left";
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.fillStyle = "#ff7c6e";
      ctx.fillText(`♥ ${lives}/${MAX_LIVES}`, 16, 19);

      ctx.fillStyle = "#72f5ff";
      ctx.fillText(`◈ ${ship.shieldHp}`, 96, 19);

      ctx.fillStyle = "#ffd65c";
      ctx.fillText(`✹ ${bombs}`, 152, 19);

      ctx.fillStyle = "#9ab0c9";
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillText(`SEKTOR ${String(level).padStart(2, "0")}`, 16, 40);

      const pBarX = 94;
      const pBarW = 112;
      ctx.fillStyle = "#1c283b";
      ctx.fillRect(pBarX, 35, pBarW, 9);
      ctx.fillStyle = prog >= 1 ? "#ff6d5e" : "#f0a43c";
      ctx.fillRect(pBarX, 35, pBarW * prog, 9);

      if (currentPrompt) {
        ctx.fillStyle = "#142033";
        ctx.strokeStyle = "#e6a84c";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(W / 2 - 220, 6, 440, 44, 8);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = "center";
        ctx.font = '700 10px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillStyle = "#e6b86a";
        ctx.fillText(currentPrompt.label, W / 2, 17);

        ctx.font = '800 19px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillStyle = "#fff7e3";
        ctx.fillText(currentPrompt.promptText, W / 2, 36, 416);
      }

      ctx.textAlign = "right";
      ctx.font = '700 15px "JetBrains Mono", monospace';
      ctx.fillStyle = "#fff4d9";
      ctx.fillText(`${score} ✦`, W - 16, 19);

      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.fillStyle = "#ffd65c";
      ctx.fillText(`${credits} ¤`, W - 16, 40);
    }

    // Overdrive indicator
    if (ship.overdriveTimer > 0) {
      ctx.textAlign = "left";
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillStyle = "#6bffb8";
      ctx.fillText(`⚡ BONUS-WAFFE AKTIV: ${Math.ceil(ship.overdriveTimer)}s`, WALL_BASE + 12, H - 16);
    }

    // Center feedback banner
    if (bannerTimer > 0 && bannerText) {
      const a = Math.min(1, bannerTimer / 0.45);
      ctx.save();
      ctx.globalAlpha = a;
      const by = state === "boss" ? HUD_H + 54 : HUD_H + 26;
      ctx.font = `700 ${isPortrait ? 13 : 14}px "Plus Jakarta Sans", Arial, sans-serif`;
      const tw = Math.min(W - 36, ctx.measureText(bannerText).width + 28);
      ctx.fillStyle = "rgba(10, 15, 24, 0.88)";
      ctx.strokeStyle = bannerColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect((W - tw) / 2, by - 16, tw, 32, 8);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = bannerColor;
      ctx.fillText(bannerText, W / 2, by, tw - 16);
      ctx.restore();
    }
  }

  function render() {
    syncCanvasResolution();
    ctx.save();
    if (shakeTime > 0 && shakeAmp > 0) {
      ctx.translate((Math.random() - 0.5) * shakeAmp, (Math.random() - 0.5) * shakeAmp);
    }

    drawBackgroundAndWalls();
    for (const cap of capsules) drawCapsule(cap);
    for (const e of enemies) drawEnemy(e);
    drawBoss();
    if (state !== "start") drawShip();
    drawBulletsAndFx();
    drawHud();

    if (flashAlpha > 0) {
      ctx.fillStyle = flashColor;
      ctx.globalAlpha = flashAlpha * 0.45;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  function loop(now) {
    if (!isOpen) return;
    if (!lastFrameTime) lastFrameTime = now;
    const dt = Math.min(0.04, (now - lastFrameTime) / 1000);
    lastFrameTime = now;
    update(dt);
    render();
    rafId = requestAnimationFrame(loop);
  }

  /* ---------- Input Handlers ---------- */
  function clearInputs() {
    for (const k of Object.keys(keys)) keys[k] = false;
    pointerSteerDown = false;
    mouseRightFiring = false;
    pointerTarget = null;
    touchFiring = false;
    joyState.active = false;
    joyState.pointerId = null;
    joyState.dx = 0;
    joyState.dy = 0;
    if (joyKnobEl) joyKnobEl.style.transform = "translate(0px, 0px)";
    if (joystickEl) joystickEl.classList.remove("is-active");
  }

  window.addEventListener("keydown", (event) => {
    if (!isOpen) return;
    if (state === "lastChance") return;
    if (event.code === "KeyM" && state !== "shop") {
      bgmMuted = !bgmMuted;
      if (bgmMuted) stopBgm();
      else startBgm();
      syncToggleButtons();
      return;
    }
    if (event.code === "KeyB" || event.code === "ShiftLeft" || event.code === "ShiftRight") {
      if (state === "playing" || state === "boss") {
        event.preventDefault();
        triggerMegablastBomb();
      }
      return;
    }
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space", "KeyW", "KeyA", "KeyS", "KeyD", "KeyJ"].includes(event.code)) {
      if (state === "playing" || state === "boss" || state === "bossWarn") {
        event.preventDefault();
        ensureAC();
        keys[event.code] = true;
      }
    }
  });

  window.addEventListener("keyup", (event) => {
    keys[event.code] = false;
  });
  window.addEventListener("blur", clearInputs);

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const rawX = ((event.clientX - rect.left) * W) / rect.width;
    const rawY = ((event.clientY - rect.top) * H) / rect.height;
    // Offset upward on touch so the player's thumb never covers their starship!
    const touchLift = event.pointerType === "touch" ? 68 : 0;
    return {
      x: rawX,
      y: Math.max(HUD_H + 34, rawY - touchLift),
    };
  }

  function isPlayableCanvasState() {
    return isOpen && (state === "playing" || state === "boss" || state === "bossWarn");
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (!isPlayableCanvasState()) return;
    event.preventDefault();
    ensureAC();

    if (event.pointerType === "touch") {
      pointerSteerDown = true;
      pointerTarget = canvasPoint(event);
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        /* ignore */
      }
      return;
    }

    // PC Mouse: Left button steers, Right button shoots, Middle button triggers Megablast bomb
    if (event.button === 1) {
      triggerMegablastBomb();
    }
    pointerSteerDown = (event.buttons & 1) !== 0 || event.button === 0;
    mouseRightFiring = (event.buttons & 2) !== 0 || event.button === 2;
    if (pointerSteerDown) {
      pointerTarget = canvasPoint(event);
    }
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      /* ignore */
    }
  });

  canvas.addEventListener("mousedown", (event) => {
    if (!isPlayableCanvasState()) return;
    ensureAC();
    if (event.button === 1) {
      event.preventDefault();
      triggerMegablastBomb();
    }
    pointerSteerDown = (event.buttons & 1) !== 0 || event.button === 0;
    mouseRightFiring = (event.buttons & 2) !== 0 || event.button === 2;
    if (pointerSteerDown) {
      pointerTarget = canvasPoint(event);
    }
  });

  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") {
      if (!pointerSteerDown) return;
      pointerTarget = canvasPoint(event);
      return;
    }
    if (!isPlayableCanvasState()) return;
    pointerSteerDown = (event.buttons & 1) !== 0;
    mouseRightFiring = (event.buttons & 2) !== 0;
    if (pointerSteerDown) {
      pointerTarget = canvasPoint(event);
    } else {
      pointerTarget = null;
    }
  });

  window.addEventListener("mouseup", (event) => {
    if (!isOpen) return;
    pointerSteerDown = (event.buttons & 1) !== 0 && event.button !== 0;
    mouseRightFiring = (event.buttons & 2) !== 0 && event.button !== 2;
    if (!pointerSteerDown) {
      pointerTarget = null;
    }
  });

  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) {
    canvas.addEventListener(ev, (event) => {
      if (event.pointerType === "touch") {
        pointerSteerDown = false;
        pointerTarget = null;
        return;
      }
      pointerSteerDown = (event.buttons & 1) !== 0;
      mouseRightFiring = (event.buttons & 2) !== 0;
      if (!pointerSteerDown) {
        pointerTarget = null;
      }
    });
  }

  canvas.addEventListener("contextmenu", (e) => {
    if (isOpen) e.preventDefault();
  });
  if (stageEl) {
    stageEl.addEventListener("contextmenu", (e) => {
      if (isOpen) e.preventDefault();
    });
  }

  // Virtual Analog Joystick
  if (joystickEl && joyKnobEl) {
    const updateJoy = (clientX, clientY) => {
      const rect = joystickEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = rect.width * 0.34;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      joyState.dx = dx / maxR;
      joyState.dy = dy / maxR;
      joyKnobEl.style.transform = `translate(${dx}px, ${dy}px)`;
    };

    joystickEl.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      ensureAC();
      joyState.active = true;
      joyState.pointerId = event.pointerId;
      joystickEl.classList.add("is-active");
      joystickEl.setPointerCapture(event.pointerId);
      updateJoy(event.clientX, event.clientY);
    });
    joystickEl.addEventListener("pointermove", (event) => {
      if (!joyState.active || event.pointerId !== joyState.pointerId) return;
      updateJoy(event.clientX, event.clientY);
    });
    for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) {
      joystickEl.addEventListener(ev, () => {
        joyState.active = false;
        joyState.pointerId = null;
        joyState.dx = 0;
        joyState.dy = 0;
        joystickEl.classList.remove("is-active");
        joyKnobEl.style.transform = "translate(0px, 0px)";
      });
    }
  }

  if (fireTouchBtn) {
    fireTouchBtn.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      ensureAC();
      touchFiring = true;
      fireTouchBtn.classList.add("is-pressed");
      fireTouchBtn.setPointerCapture(event.pointerId);
    });
    for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) {
      fireTouchBtn.addEventListener(ev, () => {
        touchFiring = false;
        fireTouchBtn.classList.remove("is-pressed");
      });
    }
  }
  if (bombTouchBtn) {
    bombTouchBtn.addEventListener("click", () => {
      ensureAC();
      triggerMegablastBomb();
    });
  }

  /* ---------- Button Wiring ---------- */
  if (startBtn) {
    startBtn.addEventListener("click", () => {
      ensureAC();
      resetRun();
      canvas.focus({ preventScroll: true });
    });
  }
  if (restartBtn) {
    restartBtn.addEventListener("click", () => {
      ensureAC();
      resetRun();
      canvas.focus({ preventScroll: true });
    });
  }
  if (shopContinueBtn) {
    shopContinueBtn.addEventListener("click", () => {
      if (state !== "shop") return;
      ensureAC();
      setupSector(level + 1, true);
      canvas.focus({ preventScroll: true });
    });
  }
  if (musicBtn) {
    musicBtn.addEventListener("click", () => {
      bgmMuted = !bgmMuted;
      if (bgmMuted) stopBgm();
      else {
        ensureAC();
        startBgm();
      }
      syncToggleButtons();
    });
  }
  if (speechBtn) {
    speechBtn.addEventListener("click", () => {
      speechEnabled = !speechEnabled;
      syncToggleButtons();
    });
  }

  function close() {
    if (!isOpen) return;
    if (score > 0 && playerName && state !== "gameover" && typeof saveXenonHighscore === "function") {
      saveXenonHighscore(playerName, score);
    }
    isOpen = false;
    stopBgm();
    clearInputs();
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    document.body.classList.remove("xn-playing");
    if (typeof showMenu === "function") showMenu();
  }

  if (backBtn) backBtn.addEventListener("click", close);
  if (overlayHomeBtn) overlayHomeBtn.addEventListener("click", close);
  if (gameOverHomeBtn) gameOverHomeBtn.addEventListener("click", close);

  function handleViewportChange() {
    if (isOpen) syncCanvasResolution();
  }
  window.addEventListener("resize", handleViewportChange);
  window.addEventListener("orientationchange", handleViewportChange);
  document.addEventListener("fullscreenchange", handleViewportChange);
  document.addEventListener("webkitfullscreenchange", handleViewportChange);

  function open(name) {
    playerName = name || "Pilot";
    if (playerNameEl) playerNameEl.textContent = playerName;
    isOpen = true;
    state = "start";
    score = 0;
    credits = 0;
    level = 1;
    lives = 3;
    bombs = 1;
    currentPrompt = null;
    hideAllOverlays();
    startOverlay.classList.add("active");
    document.body.classList.add("xn-playing");
    syncToggleButtons();
    syncCanvasResolution();
    lastFrameTime = 0;
    if (!rafId) rafId = requestAnimationFrame(loop);
    if (startBtn) startBtn.focus({ preventScroll: true });
  }

  return { open, close };
})();
