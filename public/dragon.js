window.DragonGame = (() => {
  const CW = 960;
  const CH = 540;
  const PLAYER_X = 128;
  const DANGER_X = 196;
  const BASE_MAX_HP = 5;
  const BASE_MAX_MANA = 100;
  const LEVEL_WORDS = 5;
  const BOSS_MAX_HP = 4;

  const BASE_SPELL_COST = {
    frost: 40,
    bolt: 50,
    heal: 65,
  };

  const UPGRADES = [
    {
      id: "fire",
      title: "🔥 Feueratem",
      max: 5,
      baseCost: 70,
      stepCost: 55,
      minLevelForTier: [1, 1, 2, 3, 5],
      desc: tier => `Stärkere Feuerbälle (+${(tier + 1) * 18}% Punkte) & glühende Flammen-Aura.`,
    },
    {
      id: "wings",
      title: "🪽 Sturmschwingen",
      max: 5,
      baseCost: 65,
      stepCost: 50,
      minLevelForTier: [1, 1, 2, 3, 4],
      desc: tier => `Schnellerer Flug & Gegenwind bremst Gegner dauerhaft um ${(tier + 1) * 8}%.`,
    },
    {
      id: "scales",
      title: "🛡 Drachenschuppen",
      max: 4,
      baseCost: 85,
      stepCost: 65,
      minLevelForTier: [1, 2, 3, 5],
      desc: () => "+1 maximales Drachenherz, sofortige +1 Heilung & goldene Schutz-Aura.",
    },
    {
      id: "mana",
      title: "⚡ Glutkern",
      max: 5,
      baseCost: 60,
      stepCost: 50,
      minLevelForTier: [1, 1, 2, 3, 4],
      desc: tier => `+20 max. Drachenglut (${BASE_MAX_MANA + (tier + 1) * 20}) & schnellere Aufladung.`,
    },
    {
      id: "spells",
      title: "❄ Elementarkraft",
      max: 4,
      baseCost: 80,
      stepCost: 60,
      minLevelForTier: [1, 2, 3, 4],
      desc: tier => tier >= 2
        ? "Günstigere Kräfte, längerer Eisodem & Blitzatem trifft 2 falsche Ziele!"
        : "Eisodem dauert länger (+1,5 s) & alle Drachenkräfte kosten weniger Glut.",
    },
    {
      id: "gold",
      title: "🪙 Schatzjäger",
      max: 4,
      baseCost: 75,
      stepCost: 60,
      minLevelForTier: [1, 2, 3, 4],
      desc: tier => `+${(tier + 1) * 25}% mehr Drachengold & +${(tier + 1) * 10}% Bonuspunkte.`,
    },
  ];

  const el = {
    shell: document.getElementById("dragon-shell"),
    canvas: document.getElementById("dr-canvas"),
    playerLabel: document.getElementById("dr-player-label"),
    backBtn: document.getElementById("dr-back-btn"),
    muteBtn: document.getElementById("dr-mute-btn"),
    voiceBtn: document.getElementById("dr-voice-btn"),
    pauseBtn: document.getElementById("dr-pause-btn"),
    startScreen: document.getElementById("dr-start"),
    startBtn: document.getElementById("dr-start-btn"),
    startBackBtn: document.getElementById("dr-start-back"),
    bestLine: document.getElementById("dr-best-line"),
    upgradeScreen: document.getElementById("dr-upgrade"),
    upEyebrow: document.getElementById("dr-up-eyebrow"),
    upTitle: document.getElementById("dr-up-title"),
    upGold: document.getElementById("dr-up-gold"),
    upRank: document.getElementById("dr-up-rank"),
    upgradeGrid: document.getElementById("dr-upgrade-grid"),
    nextLevelBtn: document.getElementById("dr-next-level-btn"),
    lastChanceScreen: document.getElementById("dr-lastchance"),
    lcProgress: document.getElementById("dr-lc-progress"),
    lcWord: document.getElementById("dr-lc-word"),
    lcForm: document.getElementById("dr-lc-form"),
    lcInput: document.getElementById("dr-lc-input"),
    lcHint: document.getElementById("dr-lc-hint"),
    overScreen: document.getElementById("dr-over"),
    overStats: document.getElementById("dr-over-stats"),
    retryBtn: document.getElementById("dr-retry-btn"),
    overBackBtn: document.getElementById("dr-over-back"),
    spellFrostBtn: document.getElementById("dr-spell-frost"),
    spellBoltBtn: document.getElementById("dr-spell-bolt"),
    spellHealBtn: document.getElementById("dr-spell-heal"),
    manaFill: document.getElementById("dr-mana-fill"),
    manaValue: document.getElementById("dr-mana-value"),
  };

  const ctx = el.canvas ? el.canvas.getContext("2d") : null;

  // ---------- Asset Loader with Clean Corner-BFS Cutout ----------
  const assets = {
    bg: null,
    playerDragon: null,
    knight: null,
    goblin: null,
    boss: null,
    loaded: false,
  };

  function loadRawImage(src, onLoad) {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => onLoad(img);
    img.src = src;
  }

  function loadCutoutSprite(src, mode, onReady) {
    loadRawImage(src, img => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const off = document.createElement("canvas");
        off.width = w;
        off.height = h;
        const octx = off.getContext("2d", { willReadFrequently: true });
        octx.drawImage(img, 0, 0);
        const imgData = octx.getImageData(0, 0, w, h);
        const data = imgData.data;
        const total = w * h;
        const visited = new Uint8Array(total);
        const bgMask = new Uint8Array(total);

        const isBgPixel = idx => {
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          if (mode === "black") {
            return r < 24 && g < 24 && b < 24;
          }
          const minC = Math.min(r, g, b);
          const maxC = Math.max(r, g, b);
          return minC > 224 && maxC - minC < 26;
        };

        const queue = new Int32Array(total);
        let qHead = 0;
        let qTail = 0;
        const push = p => {
          if (visited[p]) return;
          visited[p] = 1;
          if (isBgPixel(p * 4)) {
            bgMask[p] = 1;
            queue[qTail++] = p;
          }
        };

        for (let x = 0; x < w; x++) {
          push(x);
          push((h - 1) * w + x);
        }
        for (let y = 1; y < h - 1; y++) {
          push(y * w);
          push(y * w + (w - 1));
        }

        while (qHead < qTail) {
          const p = queue[qHead++];
          const px = p % w;
          const py = (p - px) / w;
          if (px > 0) push(p - 1);
          if (px < w - 1) push(p + 1);
          if (py > 0) push(p - w);
          if (py < h - 1) push(p + w);
        }

        for (let p = 0; p < total; p++) {
          if (bgMask[p]) {
            data[p * 4 + 3] = 0;
          } else {
            const px = p % w;
            const py = (p - px) / w;
            let touchesBg = false;
            if (px > 0 && bgMask[p - 1]) touchesBg = true;
            else if (px < w - 1 && bgMask[p + 1]) touchesBg = true;
            else if (py > 0 && bgMask[p - w]) touchesBg = true;
            else if (py < h - 1 && bgMask[p + w]) touchesBg = true;
            if (touchesBg) {
              const r = data[p * 4];
              const g = data[p * 4 + 1];
              const b = data[p * 4 + 2];
              if (mode === "white" && r > 185 && g > 185 && b > 185) {
                data[p * 4 + 3] = Math.round(data[p * 4 + 3] * 0.32);
              } else if (mode === "black" && r < 48 && g < 48 && b < 48) {
                data[p * 4 + 3] = Math.round(data[p * 4 + 3] * 0.35);
              }
            }
          }
        }
        octx.putImageData(imgData, 0, 0);

        let minX = w, minY = h, maxX = 0, maxY = 0;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            if (data[(y * w + x) * 4 + 3] > 20) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        if (maxX <= minX || maxY <= minY) {
          onReady(off);
          return;
        }
        const cw = maxX - minX + 1;
        const ch = maxY - minY + 1;
        const cropped = document.createElement("canvas");
        cropped.width = cw;
        cropped.height = ch;
        cropped.getContext("2d").drawImage(off, minX, minY, cw, ch, 0, 0, cw, ch);
        onReady(cropped);
      } catch {
        onReady(img);
      }
    });
  }

  function initAssets() {
    if (assets.loaded) return;
    assets.loaded = true;
    loadRawImage("./src/assets/images/dragon_bg_valley_1796737542096.jpg", img => { assets.bg = img; });
    loadCutoutSprite("./src/assets/images/dragon_sprite_wyvern_1796737542165.jpg", "white", img => { assets.playerDragon = img; });
    loadCutoutSprite("./src/assets/images/dragon_sprite_knight_1796737797945.jpg", "white", img => { assets.knight = img; });
    loadCutoutSprite("./src/assets/images/dragon_sprite_goblin_1796737544794.jpg", "white", img => { assets.goblin = img; });
    loadCutoutSprite("./src/assets/images/dragon_sprite_boss_1796737547219.jpg", "black", img => { assets.boss = img; });
  }

  // ---------- Web Audio SFX & Soaring Dragon Adventure BGM ----------
  const sfx = (() => {
    let ac = null;
    let muted = false;
    let voiceOn = true;
    let bgmTimer = null;
    let bgmStep = 0;

    function ensure() {
      if (!ac) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) ac = new Ctx();
      }
      if (ac && ac.state === "suspended") {
        ac.resume().catch(() => {});
      }
      return ac;
    }

    function tone(freq, dur, type = "triangle", vol = 0.08, endFreq = null, delay = 0) {
      if (muted) return;
      const a = ensure();
      if (!a) return;
      const now = a.currentTime + delay;
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain).connect(a.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    function fireBreath() {
      tone(220, 0.16, "sawtooth", 0.085, 520);
      tone(440, 0.12, "triangle", 0.06, 780, 0.02);
    }

    function hitCorrect(combo) {
      const base = 440 * Math.pow(1.06, Math.min(combo, 10));
      tone(base, 0.15, "triangle", 0.1, base * 1.25);
      tone(base * 1.5, 0.22, "sine", 0.08, base * 1.5, 0.06);
    }

    function hitWrong() {
      tone(185, 0.18, "sawtooth", 0.08, 118);
      tone(140, 0.2, "square", 0.05, 100, 0.07);
    }

    function dragonHurt() {
      tone(140, 0.3, "sawtooth", 0.12, 58);
      tone(95, 0.34, "triangle", 0.11, 52, 0.04);
    }

    function spellFrost() {
      [784, 987, 1174, 1568].forEach((f, idx) => tone(f, 0.22, "sine", 0.06, f * 1.06, idx * 0.045));
    }

    function spellBolt() {
      tone(920, 0.16, "sawtooth", 0.09, 180);
      tone(540, 0.22, "square", 0.07, 110, 0.05);
    }

    function spellHeal() {
      [392, 493.88, 587.33, 783.99].forEach((f, idx) => tone(f, 0.24, "triangle", 0.07, f, idx * 0.06));
    }

    function bossRoar() {
      tone(145, 0.44, "sawtooth", 0.12, 66);
      tone(215, 0.38, "sawtooth", 0.08, 88, 0.06);
    }

    function bossVictory() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => tone(f, 0.26, "triangle", 0.09, f, idx * 0.085));
    }

    // Heroic soaring fantasy sky theme
    const MELODY = [
      329.63, 392.0, 493.88, 440.0, 392.0, 329.63, 293.66, 0,
      392.0, 440.0, 587.33, 523.25, 493.88, 440.0, 392.0, 0,
      329.63, 392.0, 493.88, 587.33, 659.25, 587.33, 493.88, 440.0,
      392.0, 329.63, 293.66, 329.63, 392.0, 0, 0, 0,
    ];
    const BASS = [
      164.81, 0, 246.94, 0, 196.0, 0, 146.83, 0,
      196.0, 0, 220.0, 0, 196.0, 0, 164.81, 0,
      164.81, 0, 196.0, 0, 246.94, 0, 220.0, 0,
      196.0, 0, 146.83, 0, 164.81, 0, 164.81, 0,
    ];

    function startBgm() {
      stopBgm();
      bgmStep = 0;
      bgmTimer = setInterval(() => {
        if (muted || !state.open || state.mode !== "play" || state.paused) return;
        const m = MELODY[bgmStep % MELODY.length];
        const b = BASS[bgmStep % BASS.length];
        if (m > 0) tone(m, 0.25, "triangle", 0.026);
        if (b > 0) tone(b, 0.34, "sine", 0.03);
        bgmStep++;
      }, 270);
    }

    function stopBgm() {
      if (bgmTimer) {
        clearInterval(bgmTimer);
        bgmTimer = null;
      }
    }

    function speak(text, lang) {
      if (!voiceOn || muted || !("speechSynthesis" in window) || !text) return;
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang === "en" ? "en-US" : "de-DE";
        u.rate = 0.96;
        u.volume = 0.9;
        window.speechSynthesis.speak(u);
      } catch {
        /* ignore */
      }
    }

    function toggleMute() {
      muted = !muted;
      if (el.muteBtn) {
        el.muteBtn.textContent = muted ? "🔇 Ton aus" : "🔊 Ton";
      }
      if (muted && "speechSynthesis" in window) {
        try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
      }
    }

    function toggleVoice() {
      voiceOn = !voiceOn;
      if (el.voiceBtn) {
        el.voiceBtn.textContent = voiceOn ? "🗣 Sprache" : "🗣 Aus";
      }
      if (!voiceOn && "speechSynthesis" in window) {
        try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
      }
    }

    return {
      ensure,
      fireBreath,
      hitCorrect,
      hitWrong,
      dragonHurt,
      spellFrost,
      spellBolt,
      spellHeal,
      bossRoar,
      bossVictory,
      startBgm,
      stopBgm,
      speak,
      toggleMute,
      toggleVoice,
    };
  })();

  // ---------- Game State ----------
  const state = {
    open: false,
    mode: "start", // start | play | lastchance | over
    paused: false,
    playerName: "",
    rafId: 0,
    lastTs: 0,
    time: 0,
    bgScroll: 0,

    // Playable Hero Dragon state
    dragon: {
      x: PLAYER_X,
      y: 280,
      targetY: 280,
      vy: 0,
      tilt: 0,
      breathTimer: 0,
      hurtTimer: 0,
      healTimer: 0,
    },
    keysHeld: { up: false, down: false },

    hp: BASE_MAX_HP,
    maxHp: BASE_MAX_HP,
    mana: 45,
    maxMana: BASE_MAX_MANA,
    gold: 0,
    score: 0,
    level: 1,
    levelSolved: 0,
    solvedTotal: 0,
    combo: 0,
    bestCombo: 0,
    wrongCount: 0,
    lastChanceUsed: false,
    upgrades: {
      fire: 0,
      wings: 0,
      scales: 0,
      mana: 0,
      spells: 0,
      gold: 0,
    },

    frostTimer: 0,
    shakeTimer: 0,
    shakeMag: 0,
    waveBannerText: "",
    waveBannerSub: "",
    waveBannerTimer: 0,
    feedbackBanner: "",
    feedbackColor: "#fde68a",
    feedbackTimer: 0,

    pool: [],
    lastWordId: null,
    currentWord: null,
    promptDir: "de2en",
    enemies: [],
    fireballs: [],
    particles: [],
    floaters: [],
    lightningBolts: [],
    clouds: [],
    windLines: [],

    boss: null,
    hoverEnemyId: null,
    nextEnemyId: 1,
    nextWaveDelay: 0,

    lcQueue: [],
    lcIdx: 0,
  };

  function seedSky() {
    state.clouds = [
      { x: 180, y: 76, w: 155, speed: 18, alpha: 0.28 },
      { x: 520, y: 118, w: 205, speed: 13, alpha: 0.22 },
      { x: 840, y: 68, w: 145, speed: 22, alpha: 0.25 },
      { x: 360, y: 168, w: 130, speed: 16, alpha: 0.16 },
    ];
    state.windLines = Array.from({ length: 10 }, (_, idx) => ({
      x: Math.random() * CW,
      y: 95 + idx * 42 + Math.random() * 18,
      len: 36 + Math.random() * 54,
      speed: 140 + Math.random() * 120,
      alpha: 0.1 + Math.random() * 0.14,
    }));
  }

  function refreshPool() {
    if (typeof window.wordsForPlayer === "function") {
      state.pool = window.wordsForPlayer(state.playerName) || [];
    } else {
      state.pool = [];
    }
    if (state.pool.length < 4) {
      state.pool = [
        { id: "fb-1", german: "Drache", english: "dragon", category: "nochNicht" },
        { id: "fb-2", german: "Feuer", english: "fire", category: "nochNicht" },
        { id: "fb-3", german: "Flügel", english: "wing", category: "nochNicht" },
        { id: "fb-4", german: "Ritter", english: "knight", category: "nochNicht" },
        { id: "fb-5", german: "Berg", english: "mountain", category: "nochNicht" },
        { id: "fb-6", german: "Wolke", english: "cloud", category: "nochNicht" },
      ];
    }
  }

  function pickWeightedWord(excludeId) {
    refreshPool();
    const candidates = state.pool.filter(w => w.id !== excludeId);
    const list = candidates.length ? candidates : state.pool;
    const weights = list.map(w => {
      const cat = typeof window.wordCategory === "function" ? window.wordCategory(w) : (w.category || "nochNicht");
      return cat === "nochNicht" ? 5 : cat === "soLala" ? 3 : 1;
    });
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < list.length; i++) {
      r -= weights[i];
      if (r <= 0) return list[i];
    }
    return list[0];
  }

  function pickDistractors(targetWord, count, dir) {
    const targetText = (dir === "de2en" ? targetWord.english : targetWord.german).trim().toLocaleLowerCase();
    const others = state.pool.filter(w => {
      if (w.id === targetWord.id) return false;
      const txt = (dir === "de2en" ? w.english : w.german).trim().toLocaleLowerCase();
      return txt && txt !== targetText;
    });
    for (let i = others.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [others[i], others[j]] = [others[j], others[i]];
    }
    const chosen = [];
    const seen = new Set([targetText]);
    for (const w of others) {
      const txt = (dir === "de2en" ? w.english : w.german).trim().toLocaleLowerCase();
      if (seen.has(txt)) continue;
      seen.add(txt);
      chosen.push(w);
      if (chosen.length >= count) break;
    }
    return chosen;
  }

  function showWaveBanner(title, sub = "", duration = 1.9) {
    state.waveBannerText = title;
    state.waveBannerSub = sub;
    state.waveBannerTimer = duration;
  }

  function showFeedback(text, color = "#fde68a", duration = 1.45) {
    state.feedbackBanner = text;
    state.feedbackColor = color;
    state.feedbackTimer = duration;
  }

  function addFloater(x, y, text, color = "#fef08a", size = 18) {
    state.floaters.push({ x, y, vy: -44, text, color, size, life: 1.05, maxLife: 1.05 });
  }

  function burstParticles(x, y, colors, count = 18, speedMin = 45, speedMax = 185) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 16,
        size: 3 + Math.random() * 5.2,
        color: colors[i % colors.length],
        life: 0.42 + Math.random() * 0.44,
        maxLife: 0.88,
        gravity: 110,
      });
    }
  }

  function triggerShake(mag = 7, dur = 0.26) {
    state.shakeMag = Math.max(state.shakeMag, mag);
    state.shakeTimer = Math.max(state.shakeTimer, dur);
  }

  function dragonMouthPos() {
    return {
      x: state.dragon.x + 80,
      y: state.dragon.y - 6,
    };
  }

  function currentSpellCost(key) {
    const discount = state.upgrades.spells * 5;
    return Math.max(20, BASE_SPELL_COST[key] - discount);
  }

  function dragonRankName() {
    const total = Object.values(state.upgrades).reduce((sum, n) => sum + n, 0);
    if (total >= 14) return "Legendärer Ältestendrache";
    if (total >= 10) return "Sturmherrscher";
    if (total >= 6) return "Flammendrache";
    if (total >= 3) return "Himmelsdrache";
    return "Jungdrache";
  }

  function upgradeCost(def, tier) {
    return def.baseCost + tier * def.stepCost;
  }

  function openUpgradeScreen() {
    state.mode = "upgrade";
    state.enemies = [];
    state.fireballs = [];
    state.boss = null;
    const levelBonus = 60 + state.level * 20;
    const bonusGold = Math.round(levelBonus * (1 + state.upgrades.gold * 0.25));
    state.gold += bonusGold;
    state.mana = Math.min(state.maxMana, state.mana + 30);
    sfx.bossVictory();

    if (el.upEyebrow) el.upEyebrow.textContent = `LEVEL ${state.level} GESCHAFFT! (+${bonusGold} 🪙 Bonus)`;
    if (el.upTitle) el.upTitle.textContent = "Drachen verbessern";
    if (el.nextLevelBtn) el.nextLevelBtn.textContent = `WEITER ZU LEVEL ${state.level + 1} →`;
    renderUpgradeCards();
    if (el.upgradeScreen) el.upgradeScreen.hidden = false;
    syncSpellButtons();
  }

  function renderUpgradeCards() {
    if (el.upGold) el.upGold.textContent = `🪙 ${state.gold} Gold`;
    if (el.upRank) {
      el.upRank.textContent = `Rang: ${dragonRankName()} · Herzen: ${state.hp}/${state.maxHp} · Wähle deine Verbesserungen für Level ${state.level + 1}!`;
    }
    if (!el.upgradeGrid) return;
    el.upgradeGrid.replaceChildren();

    UPGRADES.forEach(def => {
      const tier = state.upgrades[def.id] || 0;
      const maxed = tier >= def.max;
      const cost = upgradeCost(def, tier);
      const minLvl = def.minLevelForTier[tier] || 1;
      const lockedByLevel = !maxed && state.level < minLvl;
      const canAfford = !maxed && !lockedByLevel && state.gold >= cost;

      const card = document.createElement("div");
      card.className = `dr-up-item${maxed ? " is-maxed" : ""}`;

      const top = document.createElement("div");
      top.className = "dr-up-top";
      const title = document.createElement("strong");
      title.textContent = def.title;
      const badge = document.createElement("span");
      badge.className = "dr-up-tier";
      badge.textContent = `Stufe ${tier}/${def.max}`;
      top.append(title, badge);

      const desc = document.createElement("p");
      desc.className = "dr-up-desc";
      desc.textContent = maxed ? "Maximale Stufe erreicht!" : def.desc(tier);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dr-up-buy";
      if (maxed) {
        btn.textContent = "MAXIMIERT ✓";
        btn.disabled = true;
      } else if (lockedByLevel) {
        btn.textContent = `Ab Level ${minLvl}`;
        btn.disabled = true;
      } else {
        btn.textContent = `Verbessern · ${cost} 🪙`;
        btn.disabled = !canAfford;
      }

      btn.addEventListener("click", () => buyUpgrade(def));
      card.append(top, desc, btn);
      el.upgradeGrid.append(card);
    });
  }

  function buyUpgrade(def) {
    if (state.mode !== "upgrade") return;
    const tier = state.upgrades[def.id] || 0;
    if (tier >= def.max) return;
    const minLvl = def.minLevelForTier[tier] || 1;
    if (state.level < minLvl) return;
    const cost = upgradeCost(def, tier);
    if (state.gold < cost) return;

    state.gold -= cost;
    state.upgrades[def.id] = tier + 1;

    if (def.id === "scales") {
      state.maxHp = BASE_MAX_HP + state.upgrades.scales;
      state.hp = Math.min(state.maxHp, state.hp + 1);
      state.dragon.healTimer = 0.85;
    } else if (def.id === "mana") {
      state.maxMana = BASE_MAX_MANA + state.upgrades.mana * 20;
      state.mana = Math.min(state.maxMana, state.mana + 25);
    }

    sfx.spellHeal();
    burstParticles(state.dragon.x, state.dragon.y, ["#fde047", "#4ade80", "#fb923c", "#ffffff"], 26, 45, 175);
    renderUpgradeCards();
    syncSpellButtons();
  }

  function startNextLevel() {
    if (state.mode !== "upgrade") return;
    state.level++;
    state.levelSolved = 0;
    state.mode = "play";
    if (el.upgradeScreen) el.upgradeScreen.hidden = true;
    const isBossLevel = state.level % 2 === 0;
    showWaveBanner(
      `LEVEL ${state.level} · ${dragonRankName().toUpperCase()}`,
      isBossLevel ? "5 Vokabeln & danach wartet der Blutdrachen-Rivale!" : "5 Vokabeln bis zum nächsten Drachen-Upgrade!",
      2.2
    );
    state.nextWaveDelay = 0.5;
    syncSpellButtons();
  }

  function spawnQuestionWave() {
    const word = pickWeightedWord(state.lastWordId);
    state.currentWord = word;
    state.lastWordId = word.id;
    state.promptDir = Math.random() < 0.62 ? "de2en" : "en2de";

    const isBoss = Boolean(state.boss && state.boss.active);
    const choiceCount = isBoss ? 3 : (state.level >= 3 ? 4 : 3);
    const distractors = pickDistractors(word, choiceCount - 1, state.promptDir);
    const options = [
      { word, isCorrect: true },
      ...distractors.map(w => ({ word: w, isCorrect: false })),
    ];
    for (let i = options.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [options[i], options[j]] = [options[j], options[i]];
    }

    const lanes = choiceCount === 4
      ? [148, 236, 324, 412]
      : [172, 284, 396];

    const rawSpeed = isBoss
      ? 42 + Math.min(28, state.level * 2.8)
      : 36 + Math.min(36, (state.level - 1) * 4.2);
    const wingSlowFactor = Math.max(0.55, 1 - state.upgrades.wings * 0.08);
    const baseSpeed = rawSpeed * wingSlowFactor;

    state.enemies = options.map((opt, idx) => {
      const label = state.promptDir === "de2en" ? opt.word.english : opt.word.german;
      const kind = isBoss ? "orb" : (idx % 2 === 0 ? "knight" : "goblin");
      const startX = isBoss
        ? (state.boss.x - 42 + idx * 24)
        : (CW + 72 + idx * 46 + Math.random() * 24);
      return {
        id: state.nextEnemyId++,
        keyIndex: idx + 1,
        kind,
        label,
        isCorrect: opt.isCorrect,
        x: startX,
        y: lanes[idx],
        baseY: lanes[idx],
        speed: baseSpeed * (0.94 + Math.random() * 0.14),
        phase: Math.random() * Math.PI * 2,
        triedWrong: false,
        hurtTimer: 0,
        eliminated: false,
      };
    });

    if (state.promptDir === "en2de") {
      sfx.speak(word.english, "en");
    }
  }

  function startBossEncounter() {
    state.boss = {
      active: true,
      hp: BOSS_MAX_HP,
      maxHp: BOSS_MAX_HP,
      x: CW + 145,
      targetX: CW - 138,
      y: 274,
      hurtTimer: 0,
    };
    sfx.bossRoar();
    showWaveBanner("LEVEL-BOSS: BLUTDRACHE!", "Triff die richtigen Runen mit deinem Feueratem!", 2.3);
    state.nextWaveDelay = 0.7;
  }

  function syncSpellButtons() {
    const canAct = state.open && state.mode === "play" && !state.paused && state.enemies.length > 0;
    const frostCost = currentSpellCost("frost");
    const boltCost = currentSpellCost("bolt");
    const healCost = currentSpellCost("heal");

    if (el.manaFill) {
      el.manaFill.style.width = `${Math.round((state.mana / state.maxMana) * 100)}%`;
    }
    if (el.manaValue) {
      el.manaValue.textContent = `${Math.floor(state.mana)} / ${state.maxMana}`;
    }
    if (el.spellFrostBtn) {
      el.spellFrostBtn.disabled = !canAct || state.mana < frostCost || state.frostTimer > 0.5;
      const s = el.spellFrostBtn.querySelector("span");
      if (s) s.textContent = `[Q] · ${frostCost} Glut · Verlangsamt`;
    }
    if (el.spellBoltBtn) {
      const hasWrong = state.enemies.some(e => !e.isCorrect && !e.eliminated);
      el.spellBoltBtn.disabled = !canAct || state.mana < boltCost || !hasWrong;
      const s = el.spellBoltBtn.querySelector("span");
      if (s) s.textContent = `[W] · ${boltCost} Glut · ${state.upgrades.spells >= 3 ? "2 Falsche weg" : "1 Falscher weg"}`;
    }
    if (el.spellHealBtn) {
      el.spellHealBtn.disabled = !state.open || state.mode !== "play" || state.paused || state.mana < healCost || state.hp >= state.maxHp;
      const s = el.spellHealBtn.querySelector("span");
      if (s) s.textContent = `[E] · ${healCost} Glut · +1 Herz`;
    }
  }

  function castFrost() {
    const cost = currentSpellCost("frost");
    if (state.mode !== "play" || state.paused || state.mana < cost || state.frostTimer > 0.5) return;
    state.mana -= cost;
    state.frostTimer = 6.2 + state.upgrades.spells * 1.5;
    state.dragon.breathTimer = 0.45;
    sfx.spellFrost();
    const mouth = dragonMouthPos();
    burstParticles(mouth.x, mouth.y, ["#e0f2fe", "#7dd3fc", "#38bdf8"], 24, 90, 260);
    showFeedback("❄ Eisodem! Alle Luftschiffe & Ritter vereist!", "#7dd3fc", 1.8);
    state.enemies.forEach(e => {
      e.x = Math.min(CW - 60, e.x + 56 + state.upgrades.spells * 12);
      burstParticles(e.x, e.y, ["#e0f2fe", "#7dd3fc", "#38bdf8"], 10, 30, 120);
    });
    syncSpellButtons();
  }

  function castBolt() {
    const cost = currentSpellCost("bolt");
    if (state.mode !== "play" || state.paused || state.mana < cost) return;
    const wrongTargets = state.enemies.filter(e => !e.isCorrect && !e.eliminated);
    if (!wrongTargets.length) return;
    wrongTargets.sort((a, b) => a.x - b.x);
    const maxHits = state.upgrades.spells >= 3 ? 2 : 1;
    const victims = wrongTargets.slice(0, maxHits);
    state.mana -= cost;
    state.dragon.breathTimer = 0.35;
    sfx.spellBolt();
    victims.forEach(victim => {
      victim.eliminated = true;
      state.lightningBolts.push({
        x: victim.x,
        y: victim.y,
        life: 0.38,
        maxLife: 0.38,
      });
      burstParticles(victim.x, victim.y, ["#fef08a", "#38bdf8", "#ffffff"], 22, 60, 210);
      addFloater(victim.x, victim.y - 22, "⚡ Falscher Gegner weg!", "#bae6fd", 16);
    });
    triggerShake(5, 0.16);
    state.enemies = state.enemies.filter(e => !e.eliminated);
    syncSpellButtons();
  }

  function castHeal() {
    const cost = currentSpellCost("heal");
    if (state.mode !== "play" || state.paused || state.mana < cost || state.hp >= state.maxHp) return;
    state.mana -= cost;
    state.hp = Math.min(state.maxHp, state.hp + 1);
    state.dragon.healTimer = 0.9;
    sfx.spellHeal();
    burstParticles(state.dragon.x, state.dragon.y, ["#86efac", "#fde047", "#ffffff"], 24, 45, 160);
    addFloater(state.dragon.x + 18, state.dragon.y - 46, "+1 Drachenherz!", "#86efac", 18);
    syncSpellButtons();
  }

  function breatheFireAt(enemy) {
    if (!enemy || state.mode !== "play" || state.paused || enemy.eliminated) return;
    sfx.ensure();
    sfx.fireBreath();

    state.dragon.targetY = Math.max(122, Math.min(430, enemy.y));
    state.dragon.breathTimer = 0.36;

    const mouth = dragonMouthPos();
    const dx = enemy.x - mouth.x;
    const dy = enemy.y - mouth.y;
    const dist = Math.hypot(dx, dy);
    const speedBoost = 1 + state.upgrades.fire * 0.12;
    const travelTime = Math.max(0.14, Math.min(0.32, dist / (1450 * speedBoost)));

    burstParticles(mouth.x, mouth.y, ["#fef08a", "#fb923c", "#f97316"], 10 + state.upgrades.fire * 2, 40, 155);

    state.fireballs.push({
      startX: mouth.x,
      startY: mouth.y,
      x: mouth.x,
      y: mouth.y,
      targetId: enemy.id,
      targetX: enemy.x,
      targetY: enemy.y,
      isCorrect: enemy.isCorrect,
      isSuperFlame: Boolean((state.boss && state.boss.active && enemy.isCorrect) || state.upgrades.fire >= 3),
      t: 0,
      dur: travelTime,
      arc: Math.min(48, dist * 0.07),
      trail: [],
    });

    if (enemy.isCorrect) {
      state.enemies.forEach(e => { e.locked = true; });
    }
  }

  function resolveFireballHit(fb) {
    const enemy = state.enemies.find(e => e.id === fb.targetId);
    const word = state.currentWord;

    if (fb.isCorrect) {
      const tx = enemy ? enemy.x : fb.targetX;
      const ty = enemy ? enemy.y : fb.targetY;
      if (word && typeof window.recordAnswer === "function") {
        window.recordAnswer(word.id, true, { name: state.playerName, score: state.score, lifeQuarters: state.hp * 6 });
      }
      if (word && state.promptDir === "de2en") {
        sfx.speak(word.english, "en");
      }

      state.combo++;
      state.bestCombo = Math.max(state.bestCombo, state.combo);
      state.solvedTotal++;
      const mult = Math.min(5, 1 + Math.floor((state.combo - 1) / 3));
      const basePts = (state.boss && state.boss.active) ? 160 : 100;
      const speedBonus = Math.round(Math.max(0, (tx - DANGER_X) / (CW - DANGER_X)) * 55);
      const fireBonus = 1 + state.upgrades.fire * 0.18 + state.upgrades.gold * 0.1;
      const gained = Math.round((basePts + speedBonus) * mult * fireBonus);
      const goldEarned = Math.round((16 + mult * 4) * (1 + state.upgrades.gold * 0.25));
      state.score += gained;
      state.gold += goldEarned;
      state.mana = Math.min(state.maxMana, state.mana + 18 + state.upgrades.mana * 4);

      sfx.hitCorrect(state.combo);
      burstParticles(tx, ty, ["#fef08a", "#fb923c", "#ef4444", "#ffffff"], 28 + state.upgrades.fire * 3, 65, 240);
      addFloater(tx, ty - 26, `+${gained}${mult > 1 ? ` · ×${mult}` : ""} · +${goldEarned}🪙`, "#fef08a", 19);

      state.enemies.forEach(e => {
        if (e.id !== fb.targetId) {
          burstParticles(e.x, e.y, ["#e2e8f0", "#fdba74"], 8, 25, 95);
        }
      });
      state.enemies = [];

      if (state.boss && state.boss.active) {
        const bossDmg = state.upgrades.fire >= 4 && state.combo >= 3 ? 2 : 1;
        state.boss.hp = Math.max(0, state.boss.hp - bossDmg);
        state.boss.hurtTimer = 0.45;
        burstParticles(state.boss.x, state.boss.y, ["#fde047", "#f97316", "#ef4444", "#ffffff"], 34, 80, 270);
        triggerShake(9, 0.24);

        if (state.boss.hp <= 0) {
          const bossBonus = 450 + state.level * 140;
          const bossGold = Math.round((55 + state.level * 15) * (1 + state.upgrades.gold * 0.25));
          state.score += bossBonus;
          state.gold += bossGold;
          if (state.hp < state.maxHp) {
            state.hp++;
            state.dragon.healTimer = 0.85;
          }
          addFloater(state.boss.x, state.boss.y - 45, `RIVALE BESIEGT! +${bossBonus}`, "#fde047", 24);
          burstParticles(state.boss.x, state.boss.y, ["#fde047", "#fbbf24", "#ef4444", "#4ade80"], 55, 90, 310);
          state.boss = null;
          state.nextWaveDelay = 99;
          setTimeout(() => {
            if (state.open && state.mode === "play") openUpgradeScreen();
          }, 720);
        } else {
          addFloater(state.boss.x, state.boss.y - 40, `FEUERTREFFER! (${state.boss.hp} übrig)`, "#fdba74", 19);
          state.nextWaveDelay = 0.65;
        }
      } else {
        state.levelSolved++;
        if (state.levelSolved >= LEVEL_WORDS) {
          if (state.level % 2 === 0) {
            startBossEncounter();
          } else {
            state.nextWaveDelay = 99;
            setTimeout(() => {
              if (state.open && state.mode === "play") openUpgradeScreen();
            }, 520);
          }
        } else {
          state.nextWaveDelay = 0.52;
        }
      }
    } else {
      if (word && typeof window.recordAnswer === "function") {
        window.recordAnswer(word.id, false, { name: state.playerName, score: state.score, lifeQuarters: state.hp * 6 });
      }
      state.combo = 0;
      state.wrongCount++;
      sfx.hitWrong();
      triggerShake(5, 0.16);
      if (enemy) {
        enemy.triedWrong = true;
        enemy.hurtTimer = 0.4;
        burstParticles(enemy.x, enemy.y, ["#fca5a5", "#94a3b8"], 12, 30, 110);
        addFloater(enemy.x, enemy.y - 24, "Daneben!", "#fca5a5", 17);
      }
      state.enemies.forEach(e => {
        if (!e.locked) e.x = Math.max(DANGER_X + 28, e.x - 26);
      });
      showFeedback("Falsches Ziel — schnapp dir die richtige Übersetzung!", "#fca5a5", 1.3);
    }

    syncSpellButtons();
  }

  function handleEnemyBreach() {
    const word = state.currentWord;
    if (word && typeof window.recordAnswer === "function") {
      window.recordAnswer(word.id, false, { name: state.playerName, score: state.score, lifeQuarters: Math.max(0, (state.hp - 1) * 6) });
    }
    state.hp = Math.max(0, state.hp - 1);
    state.combo = 0;
    state.wrongCount++;
    state.dragon.hurtTimer = 0.65;
    sfx.dragonHurt();
    triggerShake(11, 0.34);
    burstParticles(state.dragon.x + 28, state.dragon.y, ["#f97316", "#ef4444", "#fde047"], 26, 60, 210);

    if (word) {
      const solution = state.promptDir === "de2en" ? word.english : word.german;
      showFeedback(`Getroffen! Richtige Übersetzung: „${solution}“`, "#fda4af", 2.2);
    }

    state.enemies = [];
    state.fireballs = [];
    syncSpellButtons();

    if (state.hp <= 0) {
      if (!state.lastChanceUsed) {
        openLastChance();
      } else {
        endRun();
      }
    } else {
      state.nextWaveDelay = 0.95;
    }
  }

  // ---------- Last Chance Typing Rescue ----------
  function openLastChance() {
    state.mode = "lastchance";
    state.lastChanceUsed = true;
    refreshPool();
    const queue = [];
    const usedIds = new Set();
    for (let i = 0; i < 3; i++) {
      const w = pickWeightedWord([...usedIds][usedIds.size - 1] || null);
      if (w && !usedIds.has(w.id)) {
        usedIds.add(w.id);
        queue.push(w);
      }
    }
    while (queue.length < 3 && state.pool.length) {
      queue.push(state.pool[queue.length % state.pool.length]);
    }
    state.lcQueue = queue;
    state.lcIdx = 0;
    renderLastChanceQuestion();
    if (el.lastChanceScreen) el.lastChanceScreen.hidden = false;
    setTimeout(() => { if (el.lcInput) el.lcInput.focus(); }, 60);
  }

  function renderLastChanceQuestion() {
    const w = state.lcQueue[state.lcIdx];
    if (!w) return;
    if (el.lcProgress) el.lcProgress.textContent = `Rettungswort ${state.lcIdx + 1} / 3`;
    if (el.lcWord) el.lcWord.textContent = `${w.german} → Englisch?`;
    if (el.lcInput) el.lcInput.value = "";
    if (el.lcHint) el.lcHint.textContent = "Tippe die englische Übersetzung exakt ein, um dein Drachenfeuer neu zu entfachen!";
  }

  function handleLastChanceSubmit(event) {
    event.preventDefault();
    if (state.mode !== "lastchance") return;
    const w = state.lcQueue[state.lcIdx];
    if (!w || !el.lcInput) return;
    const typed = el.lcInput.value.trim().toLocaleLowerCase();
    const expected = w.english.trim().toLocaleLowerCase();
    if (typed === expected) {
      if (typeof window.recordAnswer === "function") {
        window.recordAnswer(w.id, true, { name: state.playerName, score: state.score, lifeQuarters: 18 });
      }
      sfx.hitCorrect(state.lcIdx + 2);
      state.lcIdx++;
      if (state.lcIdx >= state.lcQueue.length) {
        if (el.lastChanceScreen) el.lastChanceScreen.hidden = true;
        state.hp = 3;
        state.mana = Math.max(state.mana, 50);
        state.dragon.healTimer = 1.0;
        state.mode = "play";
        sfx.spellHeal();
        showWaveBanner("DRACHENFEUER ENTFACHT!", "3 Drachenherzen zurück — ab in die Lüfte!", 2.0);
        state.nextWaveDelay = 0.7;
        syncSpellButtons();
      } else {
        renderLastChanceQuestion();
      }
    } else {
      if (typeof window.recordAnswer === "function") {
        window.recordAnswer(w.id, false, { name: state.playerName, score: state.score, lifeQuarters: 0 });
      }
      sfx.hitWrong();
      if (el.lcHint) el.lcHint.textContent = `Leider falsch — richtig wäre „${w.english}“.`;
      setTimeout(() => {
        if (el.lastChanceScreen) el.lastChanceScreen.hidden = true;
        endRun();
      }, 1150);
    }
  }

  function endRun() {
    state.mode = "over";
    sfx.stopBgm();
    if (typeof window.saveDragonHighscore === "function" && state.score > 0) {
      window.saveDragonHighscore(state.playerName, state.score);
    }
    const best = typeof window.topDragonHighscore === "function" ? window.topDragonHighscore() : state.score;
    if (el.overStats) {
      el.overStats.textContent = `Punkte: ${state.score.toLocaleString("de-DE")} · Level ${state.level} (${dragonRankName()}) · ${state.solvedTotal} Vokabeln gelöst · Beste Serie: ×${state.bestCombo} · Rekord: ${Math.max(best, state.score).toLocaleString("de-DE")}`;
    }
    if (el.upgradeScreen) el.upgradeScreen.hidden = true;
    if (el.overScreen) el.overScreen.hidden = false;
    syncSpellButtons();
  }

  function startRun() {
    sfx.ensure();
    refreshPool();
    state.mode = "play";
    state.paused = false;
    state.hp = BASE_MAX_HP;
    state.maxHp = BASE_MAX_HP;
    state.mana = 45;
    state.maxMana = BASE_MAX_MANA;
    state.gold = 0;
    state.score = 0;
    state.level = 1;
    state.levelSolved = 0;
    state.solvedTotal = 0;
    state.combo = 0;
    state.bestCombo = 0;
    state.wrongCount = 0;
    state.lastChanceUsed = false;
    state.upgrades = { fire: 0, wings: 0, scales: 0, mana: 0, spells: 0, gold: 0 };
    state.frostTimer = 0;
    state.shakeTimer = 0;
    state.shakeMag = 0;
    state.dragon.y = 280;
    state.dragon.targetY = 280;
    state.dragon.vy = 0;
    state.dragon.tilt = 0;
    state.dragon.breathTimer = 0;
    state.dragon.hurtTimer = 0;
    state.dragon.healTimer = 0;
    state.boss = null;
    state.enemies = [];
    state.fireballs = [];
    state.particles = [];
    state.floaters = [];
    state.lightningBolts = [];
    state.hoverEnemyId = null;
    state.lastWordId = null;
    state.nextWaveDelay = 0.25;

    if (el.startScreen) el.startScreen.hidden = true;
    if (el.upgradeScreen) el.upgradeScreen.hidden = true;
    if (el.lastChanceScreen) el.lastChanceScreen.hidden = true;
    if (el.overScreen) el.overScreen.hidden = true;
    if (el.pauseBtn) el.pauseBtn.textContent = "⏸ Pause";

    showWaveBanner("LEVEL 1 · ABHEBEN!", "Löse 5 Vokabeln, um deinen Drachen zu verbessern!", 2.2);
    sfx.startBgm();
    syncSpellButtons();
  }

  // ---------- Update Loop ----------
  function update(dt) {
    state.time += dt;
    state.bgScroll = (state.bgScroll + 26 * dt) % CW;

    for (const c of state.clouds) {
      c.x -= c.speed * dt;
      if (c.x + c.w < -40) c.x = CW + 80;
    }
    for (const w of state.windLines) {
      w.x -= w.speed * dt;
      if (w.x + w.len < 0) {
        w.x = CW + 20 + Math.random() * 140;
        w.y = 95 + Math.random() * 380;
      }
    }

    if (state.mode !== "play" || state.paused) return;

    // Steer player dragon smoothly with Up/Down or targetY ease (faster with Sturmschwingen!)
    const d = state.dragon;
    const keySpeed = 310 + state.upgrades.wings * 35;
    if (state.keysHeld.up) d.targetY -= keySpeed * dt;
    if (state.keysHeld.down) d.targetY += keySpeed * dt;
    d.targetY = Math.max(118, Math.min(436, d.targetY));

    const prevY = d.y;
    d.y += (d.targetY - d.y) * Math.min(1, dt * (8.5 + state.upgrades.wings * 1.4));
    d.vy = (d.y - prevY) / Math.max(0.001, dt);
    d.tilt = Math.max(-0.22, Math.min(0.22, d.vy * 0.00055));

    if (d.breathTimer > 0) d.breathTimer = Math.max(0, d.breathTimer - dt);
    if (d.hurtTimer > 0) d.hurtTimer = Math.max(0, d.hurtTimer - dt);
    if (d.healTimer > 0) d.healTimer = Math.max(0, d.healTimer - dt);

    // Golden/emerald wingtip sparkles while soaring (richer with fire & wing upgrades!)
    if (Math.random() < 0.35 + state.upgrades.wings * 0.08) {
      state.particles.push({
        x: d.x - 52 + (Math.random() - 0.5) * 18,
        y: d.y + (Math.random() - 0.5) * 28,
        vx: -85 - Math.random() * 55,
        vy: (Math.random() - 0.5) * 18,
        size: 2 + Math.random() * (2.5 + state.upgrades.fire * 0.4),
        color: state.frostTimer > 0 ? "#7dd3fc" : (state.upgrades.fire >= 2 && Math.random() < 0.5 ? "#fb923c" : "#fde047"),
        life: 0.34,
        maxLife: 0.34,
        gravity: 0,
      });
    }

    if (state.frostTimer > 0) state.frostTimer = Math.max(0, state.frostTimer - dt);
    if (state.shakeTimer > 0) {
      state.shakeTimer = Math.max(0, state.shakeTimer - dt);
      if (state.shakeTimer === 0) state.shakeMag = 0;
    }
    if (state.waveBannerTimer > 0) state.waveBannerTimer = Math.max(0, state.waveBannerTimer - dt);
    if (state.feedbackTimer > 0) state.feedbackTimer = Math.max(0, state.feedbackTimer - dt);

    state.mana = Math.min(state.maxMana, state.mana + (1.6 + state.upgrades.mana * 0.7) * dt);

    if (state.boss && state.boss.active) {
      if (state.boss.x > state.boss.targetX) {
        state.boss.x = Math.max(state.boss.targetX, state.boss.x - 240 * dt);
      }
      state.boss.y = 268 + Math.sin(state.time * 2.4) * 18;
      if (state.boss.hurtTimer > 0) state.boss.hurtTimer = Math.max(0, state.boss.hurtTimer - dt);
    }

    if (state.enemies.length === 0 && state.fireballs.length === 0) {
      state.nextWaveDelay -= dt;
      if (state.nextWaveDelay <= 0) {
        spawnQuestionWave();
        syncSpellButtons();
      }
    }

    const speedFactor = state.frostTimer > 0 ? 0.36 : 1.0;
    let breached = false;
    for (const e of state.enemies) {
      if (!e.locked) {
        e.x -= e.speed * speedFactor * dt;
      }
      e.y = e.baseY + Math.sin(state.time * (e.kind === "knight" ? 4.2 : 2.9) + e.phase) * (e.kind === "orb" ? 6 : 9);
      if (e.hurtTimer > 0) e.hurtTimer = Math.max(0, e.hurtTimer - dt);
      if (!e.locked && e.x <= DANGER_X) {
        breached = true;
      }
    }
    if (breached) {
      handleEnemyBreach();
      return;
    }

    for (let i = state.fireballs.length - 1; i >= 0; i--) {
      const fb = state.fireballs[i];
      fb.t += dt / fb.dur;
      const target = state.enemies.find(e => e.id === fb.targetId);
      if (target) {
        fb.targetX = target.x;
        fb.targetY = target.y;
      }
      const p = Math.min(1, fb.t);
      const prevX = fb.x;
      const prevY = fb.y;
      fb.x = fb.startX + (fb.targetX - fb.startX) * p;
      fb.y = fb.startY + (fb.targetY - fb.startY) * p - Math.sin(p * Math.PI) * fb.arc;
      fb.angle = Math.atan2(fb.y - prevY, fb.x - prevX);
      fb.trail.push({ x: fb.x, y: fb.y });
      if (fb.trail.length > 12) fb.trail.shift();

      if (fb.t >= 1) {
        state.fireballs.splice(i, 1);
        resolveFireballHit(fb);
      }
    }

    for (let i = state.lightningBolts.length - 1; i >= 0; i--) {
      state.lightningBolts[i].life -= dt;
      if (state.lightningBolts[i].life <= 0) state.lightningBolts.splice(i, 1);
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += pt.gravity * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.floaters.length - 1; i >= 0; i--) {
      const f = state.floaters[i];
      f.y += f.vy * dt;
      f.life -= dt;
      if (f.life <= 0) state.floaters.splice(i, 1);
    }

    syncSpellButtons();
  }

  // ---------- Rendering ----------
  function drawRoundedRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawBackdrop() {
    if (assets.bg) {
      // Seamless horizontal scrolling alpine valley sky panorama
      const offset = -state.bgScroll;
      ctx.drawImage(assets.bg, offset, -4, CW + 2, CH + 8);
      ctx.save();
      ctx.translate(offset + CW * 2, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(assets.bg, 0, -4, CW + 2, CH + 8);
      ctx.restore();
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, CH);
      g.addColorStop(0, "#3b82c4");
      g.addColorStop(0.55, "#93c5fd");
      g.addColorStop(0.78, "#fde68a");
      g.addColorStop(1, "#3f6212");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, CW, CH);
    }

    if (state.boss && state.boss.active) {
      const bossTint = ctx.createLinearGradient(0, 0, CW, 0);
      bossTint.addColorStop(0, "rgba(120, 20, 20, 0.14)");
      bossTint.addColorStop(0.65, "rgba(153, 27, 27, 0.28)");
      bossTint.addColorStop(1, "rgba(69, 10, 10, 0.44)");
      ctx.fillStyle = bossTint;
      ctx.fillRect(0, 0, CW, CH);
    }

    // Soft sunlit clouds drifting left to accentuate forward dragon flight
    ctx.save();
    for (const c of state.clouds) {
      ctx.fillStyle = `rgba(255, 252, 240, ${c.alpha})`;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.w * 0.45, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x - c.w * 0.22, c.y + 8, c.w * 0.3, 15, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + c.w * 0.25, c.y + 7, c.w * 0.28, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gentle sky air-stream lines
    ctx.lineCap = "round";
    for (const w of state.windLines) {
      ctx.strokeStyle = `rgba(255, 255, 255, ${w.alpha})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(w.x, w.y);
      ctx.lineTo(w.x + w.len, w.y);
      ctx.stroke();
    }
    ctx.restore();

    if (state.frostTimer > 0) {
      const a = Math.min(0.28, state.frostTimer * 0.12);
      const fg = ctx.createLinearGradient(0, 0, 0, CH);
      fg.addColorStop(0, `rgba(125, 211, 252, ${a})`);
      fg.addColorStop(1, `rgba(56, 189, 248, ${a * 0.45})`);
      ctx.fillStyle = fg;
      ctx.fillRect(0, 0, CW, CH);
    }

    // Soft bottom vignette for contrast
    const bottomGrad = ctx.createLinearGradient(0, CH - 46, 0, CH);
    bottomGrad.addColorStop(0, "rgba(15, 23, 42, 0)");
    bottomGrad.addColorStop(1, "rgba(15, 23, 42, 0.42)");
    ctx.fillStyle = bottomGrad;
    ctx.fillRect(0, CH - 46, CW, 46);
  }

  function drawPlayerDragon() {
    const d = state.dragon;
    const hoverBob = Math.sin(state.time * 5.2) * 8;
    const wingStretch = 1 + Math.sin(state.time * 8.4) * 0.075;
    const drawY = d.y + hoverBob;

    ctx.save();

    // Subtle danger boundary indicator if enemies get close
    const closestX = state.enemies.reduce((min, e) => Math.min(min, e.x), CW);
    if (closestX < 365) {
      const dangerAlpha = Math.min(0.65, (365 - closestX) / 170) * (0.65 + 0.35 * Math.sin(state.time * 10));
      ctx.strokeStyle = `rgba(248, 113, 113, ${dangerAlpha})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(DANGER_X, 108);
      ctx.lineTo(DANGER_X, 475);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Soft emerald-gold flying aura behind our player dragon (grows grander with upgrades!)
    const auraR = 94 + state.upgrades.fire * 7 + state.upgrades.scales * 5;
    const aura = ctx.createRadialGradient(d.x, drawY, 16, d.x, drawY, auraR);
    aura.addColorStop(0, state.upgrades.fire >= 2 ? "rgba(251, 146, 60, 0.36)" : "rgba(253, 224, 71, 0.24)");
    aura.addColorStop(0.6, "rgba(74, 222, 128, 0.14)");
    aura.addColorStop(1, "rgba(74, 222, 128, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(d.x, drawY, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Golden scale shield shimmer when scales upgraded
    if (state.upgrades.scales > 0) {
      ctx.strokeStyle = `rgba(253, 224, 71, ${0.18 + state.upgrades.scales * 0.06})`;
      ctx.lineWidth = 2 + state.upgrades.scales * 0.5;
      ctx.beginPath();
      ctx.arc(d.x + 6, drawY, 78 + state.upgrades.scales * 4, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
    }

    // Healing aura ring
    if (d.healTimer > 0) {
      ctx.strokeStyle = `rgba(134, 239, 172, ${d.healTimer * 0.95})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(d.x, drawY, 82 + (1 - d.healTimer) * 24, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Draw our heroic emerald-and-gold player dragon (slightly grander as you upgrade!)
    const evolutionScale = 1 + Math.min(0.18, (state.upgrades.fire + state.upgrades.scales) * 0.022);
    ctx.translate(d.x, drawY);
    ctx.rotate(d.tilt);
    ctx.scale(-evolutionScale, wingStretch * evolutionScale);

    if (d.hurtTimer > 0 && Math.floor(d.hurtTimer * 24) % 2 === 0) {
      ctx.filter = "brightness(1.9) saturate(1.4)";
    }

    if (assets.playerDragon) {
      const targetW = 192;
      const targetH = targetW * (assets.playerDragon.height / assets.playerDragon.width);
      ctx.drawImage(assets.playerDragon, -targetW * 0.5, -targetH * 0.52, targetW, targetH);
    } else {
      ctx.fillStyle = "#16a34a";
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.filter = "none";
    ctx.restore();

    // Fiery jaw glow whenever our dragon breathes fire!
    if (d.breathTimer > 0) {
      const a = d.breathTimer / 0.36;
      const mouthX = d.x + 80;
      const mouthY = drawY - 6;
      ctx.save();
      const fg = ctx.createRadialGradient(mouthX, mouthY, 4, mouthX, mouthY, 44);
      fg.addColorStop(0, `rgba(255, 251, 200, ${Math.min(1, a)})`);
      fg.addColorStop(0.45, `rgba(251, 146, 60, ${Math.min(0.9, a * 0.85)})`);
      fg.addColorStop(1, "rgba(239, 68, 68, 0)");
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(mouthX, mouthY, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBoss() {
    if (!state.boss || !state.boss.active) return;
    const b = state.boss;
    ctx.save();
    ctx.translate(b.x, b.y);
    const wingBob = 1 + Math.sin(state.time * 4.5) * 0.04;
    ctx.scale(1, wingBob);

    const aura = ctx.createRadialGradient(0, 0, 20, 0, 0, 140);
    aura.addColorStop(0, "rgba(239, 68, 68, 0.36)");
    aura.addColorStop(1, "rgba(239, 68, 68, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 140, 0, Math.PI * 2);
    ctx.fill();

    if (assets.boss) {
      const targetW = 244;
      const targetH = targetW * (assets.boss.height / assets.boss.width);
      if (b.hurtTimer > 0 && Math.floor(b.hurtTimer * 24) % 2 === 0) {
        ctx.filter = "brightness(1.85)";
      }
      ctx.drawImage(assets.boss, -targetW * 0.5, -targetH * 0.5, targetW, targetH);
      ctx.filter = "none";
    }
    ctx.restore();

    const barW = 148;
    const barH = 14;
    const bx = Math.min(CW - barW - 14, b.x - barW * 0.5);
    const by = b.y - 116;
    ctx.save();
    drawRoundedRect(bx - 3, by - 3, barW + 6, barH + 6, 7);
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.fill();
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 2;
    ctx.stroke();
    const segW = (barW - 6) / b.maxHp;
    for (let i = 0; i < b.maxHp; i++) {
      ctx.fillStyle = i < b.hp ? "#ef4444" : "rgba(255,255,255,0.14)";
      drawRoundedRect(bx + 3 + i * segW, by + 2, segW - 4, barH - 4, 3);
      ctx.fill();
    }
    ctx.font = "700 11px 'Space Grotesk', sans-serif";
    ctx.fillStyle = "#fde68a";
    ctx.textAlign = "center";
    ctx.fillText("BLUTDRACHEN-RIVALE", bx + barW * 0.5, by - 7);
    ctx.restore();
  }

  function enemyHitbox(e) {
    ctx.font = "700 16px 'Space Grotesk', sans-serif";
    const textW = ctx.measureText(e.label).width;
    const bannerW = Math.max(122, Math.min(238, textW + 46));
    const bannerH = 34;
    return {
      bannerW,
      bannerH,
      x1: e.x - Math.max(60, bannerW * 0.52),
      x2: e.x + Math.max(60, bannerW * 0.52),
      y1: e.y - 48,
      y2: e.y + 54,
    };
  }

  function drawEnemy(e) {
    const isHovered = e.id === state.hoverEnemyId;
    const box = enemyHitbox(e);
    ctx.save();

    ctx.save();
    ctx.translate(e.x, e.y - 10);
    if (e.hurtTimer > 0) {
      ctx.translate(Math.sin(e.hurtTimer * 50) * 6, 0);
    }

    if (e.kind === "orb") {
      const pulse = 1 + Math.sin(state.time * 7 + e.phase) * 0.08;
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 32 * pulse);
      g.addColorStop(0, "#fef9c3");
      g.addColorStop(0.45, "#f97316");
      g.addColorStop(1, "rgba(220, 38, 38, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 32 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#450a0a";
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = "#fef08a";
      ctx.font = "700 16px 'Space Grotesk', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("✦", 0, 1);
    } else if (e.kind === "knight" && assets.knight) {
      const bob = 1 + Math.sin(state.time * 7 + e.phase) * 0.05;
      ctx.scale(1, bob);
      const w = 116;
      const h = w * (assets.knight.height / assets.knight.width);
      ctx.drawImage(assets.knight, -w * 0.5, -h * 0.52, w, h);
    } else if (e.kind === "goblin" && assets.goblin) {
      const tilt = Math.sin(state.time * 3.5 + e.phase) * 0.05;
      ctx.rotate(tilt);
      ctx.scale(-1, 1);
      const w = 114;
      const h = w * (assets.goblin.height / assets.goblin.width);
      ctx.drawImage(assets.goblin, -w * 0.5, -h * 0.54, w, h);
    } else {
      ctx.fillStyle = "#475569";
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (state.frostTimer > 0) {
      ctx.strokeStyle = "rgba(125, 211, 252, 0.75)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(e.x, e.y - 10, 38, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Crisp Vocabulary Banner
    const bw = box.bannerW;
    const bh = box.bannerH;
    const bx = e.x - bw * 0.5;
    const by = e.y + 18;

    if (isHovered && !e.triedWrong) {
      ctx.shadowColor = "rgba(250, 204, 21, 0.85)";
      ctx.shadowBlur = 16;
    }

    drawRoundedRect(bx, by, bw, bh, 9);
    if (e.triedWrong) {
      ctx.fillStyle = "rgba(69, 10, 10, 0.9)";
    } else if (isHovered) {
      ctx.fillStyle = "rgba(30, 27, 46, 0.96)";
    } else {
      ctx.fillStyle = "rgba(20, 19, 30, 0.9)";
    }
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.lineWidth = isHovered ? 2.8 : 2;
    ctx.strokeStyle = e.triedWrong
      ? "#ef4444"
      : (isHovered ? "#fde047" : "#d99b43");
    ctx.stroke();

    const badgeSize = 22;
    drawRoundedRect(bx + 6, by + (bh - badgeSize) * 0.5, badgeSize, badgeSize, 6);
    ctx.fillStyle = e.triedWrong ? "#991b1b" : (isHovered ? "#fde047" : "#d99b43");
    ctx.fill();
    ctx.fillStyle = e.triedWrong ? "#fecaca" : "#17141f";
    ctx.font = "700 12px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(e.keyIndex), bx + 6 + badgeSize * 0.5, by + bh * 0.5 + 0.5);

    const maxTextW = bw - 42;
    let fontSize = 16;
    ctx.font = `700 ${fontSize}px 'Space Grotesk', sans-serif`;
    while (fontSize > 11 && ctx.measureText(e.label).width > maxTextW) {
      fontSize--;
      ctx.font = `700 ${fontSize}px 'Space Grotesk', sans-serif`;
    }
    ctx.fillStyle = e.triedWrong ? "#fca5a5" : "#fffbeb";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(e.label, bx + 28 + (bw - 32) * 0.5, by + bh * 0.5 + 0.5);

    ctx.restore();
  }

  function drawFireballs() {
    for (const fb of state.fireballs) {
      ctx.save();
      // Blazing flame comet tail
      for (let i = 0; i < fb.trail.length; i++) {
        const pt = fb.trail[i];
        const ratio = (i + 1) / fb.trail.length;
        const r = (fb.isSuperFlame ? 18 : 13) * ratio;
        ctx.fillStyle = fb.isCorrect
          ? `rgba(251, 146, 60, ${ratio * 0.72})`
          : `rgba(148, 163, 184, ${ratio * 0.45})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Glowing fireball core
      const coreR = fb.isSuperFlame ? 24 : 18;
      const g = ctx.createRadialGradient(fb.x, fb.y, 2, fb.x, fb.y, coreR);
      if (fb.isCorrect) {
        g.addColorStop(0, "#ffffff");
        g.addColorStop(0.35, "#fef08a");
        g.addColorStop(0.7, "#f97316");
        g.addColorStop(1, "rgba(220, 38, 38, 0)");
      } else {
        g.addColorStop(0, "#e2e8f0");
        g.addColorStop(0.5, "#94a3b8");
        g.addColorStop(1, "rgba(71, 85, 105, 0)");
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(fb.x, fb.y, coreR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawLightning() {
    for (const b of state.lightningBolts) {
      const a = b.life / b.maxLife;
      ctx.save();
      ctx.strokeStyle = `rgba(186, 230, 253, ${a})`;
      ctx.lineWidth = 7;
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(b.x + 12, 0);
      const steps = 6;
      for (let s = 1; s < steps; s++) {
        const sy = (b.y / steps) * s;
        const sx = b.x + (s % 2 === 0 ? -18 : 18);
        ctx.lineTo(sx, sy);
      }
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 255, 255, ${a})`;
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawHeart(cx, cy, size, filled) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    ctx.moveTo(0, size * 0.45);
    ctx.bezierCurveTo(-size, -size * 0.2, -size * 0.55, -size * 0.95, 0, -size * 0.35);
    ctx.bezierCurveTo(size * 0.55, -size * 0.95, size, -size * 0.2, 0, size * 0.45);
    ctx.closePath();
    ctx.fillStyle = filled ? "#4ade80" : "rgba(255,255,255,0.16)";
    ctx.fill();
    ctx.strokeStyle = filled ? "#14532d" : "rgba(255,255,255,0.24)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  function drawHud() {
    ctx.save();

    // Left HUD: Level, Progress & Dragon Hearts
    const leftBoxW = Math.max(244, 34 + state.maxHp * 27);
    drawRoundedRect(14, 12, leftBoxW, 56, 12);
    ctx.fillStyle = "rgba(18, 20, 30, 0.84)";
    ctx.fill();
    ctx.strokeStyle = "rgba(74, 222, 128, 0.5)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.font = "700 11px 'JetBrains Mono', monospace";
    ctx.fillStyle = "#bbf7d0";
    ctx.textAlign = "left";
    const lvlProg = state.boss && state.boss.active ? "BOSS!" : `${state.levelSolved}/${LEVEL_WORDS}`;
    ctx.fillText(`LEVEL ${state.level} (${lvlProg}) · 🪙 ${state.gold}`, 26, 30);

    const heartStep = state.maxHp > 6 ? 24 : 30;
    for (let i = 0; i < state.maxHp; i++) {
      drawHeart(32 + i * heartStep, 50, state.maxHp > 6 ? 8.5 : 10, i < state.hp);
    }

    // Center Vocabulary Prompt Plaque
    if (state.currentWord && state.mode === "play") {
      const promptText = state.promptDir === "de2en" ? state.currentWord.german : state.currentWord.english;
      const dirLabel = state.promptDir === "de2en" ? "DEUTSCH → ENGLISCH" : "ENGLISCH → DEUTSCH";
      const plaqueW = Math.min(410, Math.max(296, promptText.length * 14 + 90));
      const plaqueX = (CW - plaqueW) * 0.5;
      drawRoundedRect(plaqueX, 10, plaqueW, 64, 14);
      const pg = ctx.createLinearGradient(plaqueX, 10, plaqueX, 74);
      pg.addColorStop(0, "rgba(38, 29, 20, 0.94)");
      pg.addColorStop(1, "rgba(22, 18, 26, 0.94)");
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.strokeStyle = state.boss && state.boss.active ? "#f87171" : "#eab308";
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.font = "700 10px 'JetBrains Mono', monospace";
      ctx.fillStyle = state.boss && state.boss.active ? "#fca5a5" : "#fcd34d";
      ctx.textAlign = "center";
      ctx.fillText(dirLabel, CW * 0.5, 27);

      let pSize = 24;
      ctx.font = `700 ${pSize}px 'Space Grotesk', sans-serif`;
      while (pSize > 15 && ctx.measureText(promptText).width > plaqueW - 28) {
        pSize--;
        ctx.font = `700 ${pSize}px 'Space Grotesk', sans-serif`;
      }
      ctx.fillStyle = "#fffbeb";
      ctx.fillText(promptText, CW * 0.5, 57);
    }

    // Right HUD: Score & Combo
    drawRoundedRect(CW - 224, 12, 210, 54, 12);
    ctx.fillStyle = "rgba(18, 20, 30, 0.84)";
    ctx.fill();
    ctx.strokeStyle = "rgba(217, 155, 67, 0.55)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.font = "700 11px 'JetBrains Mono', monospace";
    ctx.fillStyle = "#d6c7a1";
    ctx.textAlign = "right";
    ctx.fillText(state.combo > 1 ? `FEUERSERIE ×${state.combo}` : "PUNKTE", CW - 26, 30);

    ctx.font = "700 22px 'Space Grotesk', sans-serif";
    ctx.fillStyle = "#fde047";
    ctx.fillText(`${state.score.toLocaleString("de-DE")} ✦`, CW - 26, 56);

    // Feedback strip
    if (state.feedbackTimer > 0 && state.feedbackBanner) {
      const a = Math.min(1, state.feedbackTimer * 2.2);
      ctx.globalAlpha = a;
      ctx.font = "700 15px 'Space Grotesk', sans-serif";
      const tw = ctx.measureText(state.feedbackBanner).width + 38;
      drawRoundedRect((CW - tw) * 0.5, CH - 48, tw, 34, 10);
      ctx.fillStyle = "rgba(15, 18, 28, 0.88)";
      ctx.fill();
      ctx.strokeStyle = state.feedbackColor;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = state.feedbackColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(state.feedbackBanner, CW * 0.5, CH - 31);
      ctx.globalAlpha = 1;
    }

    // Wave / Boss announcement
    if (state.waveBannerTimer > 0 && state.waveBannerText) {
      const a = Math.min(1, state.waveBannerTimer * 1.6);
      ctx.globalAlpha = a;
      drawRoundedRect(CW * 0.5 - 245, 96, 490, state.waveBannerSub ? 68 : 48, 14);
      ctx.fillStyle = "rgba(18, 16, 28, 0.88)";
      ctx.fill();
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.font = "700 22px 'Space Grotesk', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(state.waveBannerText, CW * 0.5, state.waveBannerSub ? 124 : 126);
      if (state.waveBannerSub) {
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "500 13px 'Space Grotesk', sans-serif";
        ctx.fillText(state.waveBannerSub, CW * 0.5, 149);
      }
      ctx.globalAlpha = 1;
    }

    if (state.paused && state.mode === "play") {
      ctx.fillStyle = "rgba(12, 14, 24, 0.62)";
      ctx.fillRect(0, 0, CW, CH);
      ctx.fillStyle = "#fef08a";
      ctx.font = "700 38px 'Space Grotesk', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("PAUSE", CW * 0.5, CH * 0.5 - 8);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "500 16px 'Space Grotesk', sans-serif";
      ctx.fillText("Drücke P oder Pause, um weiterzufliegen.", CW * 0.5, CH * 0.5 + 26);
    }

    ctx.restore();
  }

  function render() {
    if (!ctx) return;
    ctx.save();
    if (state.shakeTimer > 0) {
      const sx = (Math.random() - 0.5) * state.shakeMag * 2;
      const sy = (Math.random() - 0.5) * state.shakeMag * 2;
      ctx.translate(sx, sy);
    }

    drawBackdrop();
    drawPlayerDragon();
    drawBoss();
    for (const e of state.enemies) {
      drawEnemy(e);
    }
    drawFireballs();
    drawLightning();

    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const f of state.floaters) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.font = `700 ${f.size}px 'Space Grotesk', sans-serif`;
      ctx.textAlign = "center";
      ctx.strokeStyle = "rgba(15, 23, 42, 0.85)";
      ctx.lineWidth = 4;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    ctx.restore();
    drawHud();
  }

  function loop(ts) {
    if (!state.open) return;
    const dt = Math.min(0.05, Math.max(0.001, (ts - (state.lastTs || ts)) / 1000));
    state.lastTs = ts;
    update(dt);
    render();
    state.rafId = requestAnimationFrame(loop);
  }

  // ---------- Input Handlers (Mouse, Touch, Keyboard) ----------
  function canvasPointFromEvent(event) {
    if (!el.canvas) return null;
    const rect = el.canvas.getBoundingClientRect();
    const clientX = event.touches ? event.touches[0].clientX : event.clientX;
    const clientY = event.touches ? event.touches[0].clientY : event.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * CW,
      y: ((clientY - rect.top) / rect.height) * CH,
    };
  }

  function findEnemyAtPoint(pt) {
    if (!pt) return null;
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      const box = enemyHitbox(e);
      if (pt.x >= box.x1 && pt.x <= box.x2 && pt.y >= box.y1 && pt.y <= box.y2) {
        return e;
      }
    }
    return null;
  }

  function onCanvasPointerMove(event) {
    if (!state.open || state.mode !== "play" || state.paused) return;
    const pt = canvasPointFromEvent(event);
    if (!pt) return;
    // Gently steer our dragon vertically toward pointer position
    state.dragon.targetY = Math.max(118, Math.min(436, pt.y));
    const hit = findEnemyAtPoint(pt);
    state.hoverEnemyId = hit ? hit.id : null;
    if (el.canvas) {
      el.canvas.style.cursor = hit ? "pointer" : "crosshair";
    }
  }

  function onCanvasPointerDown(event) {
    if (!state.open || state.mode !== "play" || state.paused) return;
    const pt = canvasPointFromEvent(event);
    if (!pt) return;
    state.dragon.targetY = Math.max(118, Math.min(436, pt.y));
    const hit = findEnemyAtPoint(pt);
    if (hit && !hit.locked) {
      event.preventDefault();
      breatheFireAt(hit);
    }
  }

  function onKeyDown(event) {
    if (!state.open) return;
    if (state.mode === "lastchance") return;

    if (event.key === "ArrowUp") state.keysHeld.up = true;
    if (event.key === "ArrowDown") state.keysHeld.down = true;

    if (event.key === "Escape" || event.key === "p" || event.key === "P") {
      if (state.mode === "play") {
        event.preventDefault();
        togglePause();
      }
      return;
    }

    if (state.mode !== "play" || state.paused) return;

    if (event.key >= "1" && event.key <= "4") {
      const idx = Number.parseInt(event.key, 10);
      const target = state.enemies.find(e => e.keyIndex === idx && !e.locked);
      if (target) {
        event.preventDefault();
        breatheFireAt(target);
      }
    } else if (event.key === "q" || event.key === "Q") {
      event.preventDefault();
      castFrost();
    } else if (event.key === "w" || event.key === "W") {
      event.preventDefault();
      castBolt();
    } else if (event.key === "e" || event.key === "E") {
      event.preventDefault();
      castHeal();
    } else if (event.key === "r" || event.key === "R") {
      if (state.currentWord) {
        sfx.speak(state.currentWord.english, "en");
      }
    }
  }

  function onKeyUp(event) {
    if (event.key === "ArrowUp") state.keysHeld.up = false;
    if (event.key === "ArrowDown") state.keysHeld.down = false;
  }

  function togglePause() {
    if (state.mode !== "play") return;
    state.paused = !state.paused;
    if (el.pauseBtn) {
      el.pauseBtn.textContent = state.paused ? "▶ Weiter" : "⏸ Pause";
    }
    syncSpellButtons();
  }

  // ---------- Wiring & Lifecycle ----------
  if (el.canvas) {
    el.canvas.addEventListener("pointermove", onCanvasPointerMove);
    el.canvas.addEventListener("pointerdown", onCanvasPointerDown);
    el.canvas.addEventListener("pointerleave", () => { state.hoverEnemyId = null; });
  }
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  if (el.startBtn) el.startBtn.addEventListener("click", startRun);
  if (el.nextLevelBtn) el.nextLevelBtn.addEventListener("click", startNextLevel);
  if (el.retryBtn) el.retryBtn.addEventListener("click", startRun);
  if (el.backBtn) el.backBtn.addEventListener("click", close);
  if (el.startBackBtn) el.startBackBtn.addEventListener("click", close);
  if (el.overBackBtn) el.overBackBtn.addEventListener("click", close);
  if (el.muteBtn) el.muteBtn.addEventListener("click", () => sfx.toggleMute());
  if (el.voiceBtn) el.voiceBtn.addEventListener("click", () => sfx.toggleVoice());
  if (el.pauseBtn) el.pauseBtn.addEventListener("click", togglePause);
  if (el.spellFrostBtn) el.spellFrostBtn.addEventListener("click", castFrost);
  if (el.spellBoltBtn) el.spellBoltBtn.addEventListener("click", castBolt);
  if (el.spellHealBtn) el.spellHealBtn.addEventListener("click", castHeal);
  if (el.lcForm) el.lcForm.addEventListener("submit", handleLastChanceSubmit);

  function open(playerName) {
    initAssets();
    seedSky();
    state.playerName = playerName || "Spieler";
    state.open = true;
    state.mode = "start";
    state.paused = false;
    state.lastTs = 0;
    state.enemies = [];
    state.fireballs = [];
    state.particles = [];
    state.floaters = [];
    state.boss = null;
    state.keysHeld.up = false;
    state.keysHeld.down = false;

    document.body.classList.add("dr-playing");
    if (el.playerLabel) el.playerLabel.textContent = `Drache: ${state.playerName}`;
    const best = typeof window.topDragonHighscore === "function" ? window.topDragonHighscore() : 0;
    if (el.bestLine) {
      el.bestLine.textContent = best > 0
        ? `Dein aktueller Rekord in Drachenfeuer: ${best.toLocaleString("de-DE")} ✦`
        : "Schwing dich in die Lüfte und stelle deinen ersten Rekord auf!";
    }
    if (el.startScreen) el.startScreen.hidden = false;
    if (el.upgradeScreen) el.upgradeScreen.hidden = true;
    if (el.lastChanceScreen) el.lastChanceScreen.hidden = true;
    if (el.overScreen) el.overScreen.hidden = true;
    syncSpellButtons();

    cancelAnimationFrame(state.rafId);
    state.rafId = requestAnimationFrame(loop);
  }

  function close() {
    state.open = false;
    state.mode = "start";
    state.paused = false;
    sfx.stopBgm();
    cancelAnimationFrame(state.rafId);
    if ("speechSynthesis" in window) {
      try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
    }
    document.body.classList.remove("dr-playing");
    if (typeof window.showMenu === "function") {
      window.showMenu();
    }
  }

  return { open, close };
})();
