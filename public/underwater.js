"use strict";

window.UnderwaterGame = (() => {
  const canvas = document.getElementById("uw-canvas");
  const ctx = canvas.getContext("2d");
  const W = 960;
  const H = 540;
  let uwScale = 2;
  function syncUwResolution() {
    const dpr = window.devicePixelRatio || 1;
    const scale = Math.min(3, Math.max(2, dpr * 1.25));
    const rw = Math.round(W * scale);
    const rh = Math.round(H * scale);
    if (canvas.width !== rw || canvas.height !== rh) {
      canvas.width = rw;
      canvas.height = rh;
    }
    uwScale = scale;
    ctx.imageSmoothingEnabled = false;
  }
  syncUwResolution();
  window.addEventListener("resize", syncUwResolution);
  document.addEventListener("fullscreenchange", syncUwResolution);
  document.addEventListener("webkitfullscreenchange", syncUwResolution);

  const screens = {
    start: document.getElementById("uw-overlay-start"),
    lastchance: document.getElementById("uw-overlay-lastchance"),
    life: document.getElementById("uw-overlay-life"),
    gameover: document.getElementById("uw-overlay-gameover"),
  };
  const startBtn = document.getElementById("uw-start-btn");
  const restartBtn = document.getElementById("uw-restart-btn");
  const backBtn = document.getElementById("uw-back-button");
  const overlayHomeBtn = document.getElementById("uw-overlay-home-btn");
  const gameoverHomeBtn = document.getElementById("uw-gameover-home-btn");
  const speechBtn = document.getElementById("uw-speech-toggle");
  const musicBtn = document.getElementById("uw-music-toggle");
  const playerNameEl = document.getElementById("uw-player-name");
  const finalLine = screens.gameover.querySelector(".uw-final");

  const revealLines = {
    lastchance: screens.lastchance.querySelector(".uw-reveal"),
    life: screens.life.querySelector(".uw-reveal"),
    gameover: screens.gameover.querySelector(".uw-reveal"),
  };

  let lcQuestion = screens.lastchance.querySelector(".uw-q");
  let lcHint = screens.lastchance.querySelector(".uw-hint");
  let lcAnswers = screens.lastchance.querySelector(".uw-answers");
  let lcInput = screens.lastchance.querySelector(".uw-typing-input");

  ["lastchance", "life"].forEach((kind) => {
    const scr = screens[kind];
    const form = scr.querySelector(".uw-typing-form");
    const input = scr.querySelector(".uw-typing-input");
    const skipBtn = scr.querySelector(".uw-skip-btn");
    if (input) {
      input.addEventListener("input", () => {
        if (mode !== kind || lcDone) return;
        lcTyped = input.value;
        lcRenderTyped();
      });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && kind === "life") {
          e.preventDefault();
          skipLifeQuestion();
        }
      });
    }
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (mode !== kind || lcDone) return;
        if (input) lcTyped = input.value;
        lcCheck();
      });
    }
    if (skipBtn) {
      skipBtn.addEventListener("click", () => {
        if (mode === "life" && !lcDone) skipLifeQuestion();
      });
    }
  });

  function showScreen(name) {
    for (const k in screens) screens[k].classList.toggle("active", k === name);
  }
  function hideAllScreens() {
    for (const k in screens) screens[k].classList.remove("active");
  }

  /* ---------- Helpers ---------- */
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function circleRect(cx, cy, r, rx, ry, rw, rh) {
    const nx = Math.max(rx, Math.min(cx, rx + rw));
    const ny = Math.max(ry, Math.min(cy, ry + rh));
    return (cx - nx) ** 2 + (cy - ny) ** 2 < r * r;
  }

  /* ---------- Shared Vocabulary Integration (from menu.js) ---------- */
  const LABEL_OK = /^[A-Za-zÄÖÜäöüß'’ -]+$/;
  const TYPABLE = /^[A-Za-zÄÖÜäöüß]+$/;
  let active = false;
  let playerName = "";
  let recentWordIds = [];

  function primaryTerm(text) {
    return String(text || "").split(";")[0].trim();
  }

  function mappedWords() {
    const list = typeof wordsForPlayer === "function" ? wordsForPlayer(playerName) : [];
    return list.map((w) => ({
      id: w.id,
      de: primaryTerm(w.german),
      en: primaryTerm(w.english),
      rawGerman: w.german,
      rawEnglish: w.english,
      right: w.right || 0,
      wrong: w.wrong || 0,
      category: w.category,
    }));
  }

  function getPlayableVocab() {
    const all = mappedWords();
    const clean = all.filter(
      (p) =>
        LABEL_OK.test(p.de) &&
        LABEL_OK.test(p.en) &&
        p.de.length <= 16 &&
        p.en.length <= 16 &&
        p.de.toLowerCase() !== p.en.toLowerCase()
    );
    if (clean.length >= 3) return clean;
    const distinct = all.filter((p) => p.de && p.en && p.de.toLowerCase() !== p.en.toLowerCase());
    return distinct.length >= 2 ? distinct : all;
  }

  function getTypableVocab() {
    const playable = getPlayableVocab();
    const singleWord = playable.filter((p) => TYPABLE.test(p.de) && TYPABLE.test(p.en));
    return singleWord.length > 0 ? singleWord : playable;
  }

  function pickWeightedWord(pool) {
    if (!pool.length) return null;
    const categoryFn = typeof wordCategory === "function" ? wordCategory : () => "nochNicht";
    const categories = [
      { weight: lives <= 2 ? 65 : 70, words: [] },
      { weight: lives <= 2 ? 25 : 30, words: [] },
      { weight: lives <= 2 ? 10 : 0, words: [] },
    ];
    const categoryIndex = { nochNicht: 0, soLala: 1, sicher: 2 };
    const cooldown = Math.min(5, pool.length - 1);
    const recent = new Set(cooldown > 0 ? recentWordIds.slice(-cooldown) : []);

    for (const word of pool) {
      const cat = categories[categoryIndex[categoryFn(word)] ?? 0];
      if (!recent.has(word.id)) cat.words.push(word);
    }

    let available = categories.filter((c) => c.words.length > 0 && c.weight > 0);
    if (!available.length) {
      for (const word of pool) {
        const cat = categories[categoryIndex[categoryFn(word)] ?? 0];
        cat.words.push(word);
      }
      categories[2].weight = 1;
      available = categories.filter((c) => c.words.length > 0);
    }

    let choice = Math.random() * available.reduce((sum, c) => sum + c.weight * Math.min(1, c.words.length / 3), 0);
    let selected = available[available.length - 1];
    for (const cat of available) {
      choice -= cat.weight * Math.min(1, cat.words.length / 3);
      if (choice < 0) {
        selected = cat;
        break;
      }
    }
    const chosen = selected.words[Math.floor(Math.random() * selected.words.length)];
    recentWordIds.push(chosen.id);
    if (recentWordIds.length > 5) recentWordIds.shift();
    return chosen;
  }

  let prompt = null; // { id, src, tgt, lang, srcLang }
  let upcomingPrompts = [];

  function buildPromptFromWord(word, forcedLang = null) {
    const lang = forcedLang || (Math.random() < 0.5 ? "en" : "de");
    return {
      id: word.id,
      src: lang === "en" ? word.de : word.en,
      tgt: lang === "en" ? word.en : word.de,
      lang,
      srcLang: lang === "en" ? "de" : "en",
    };
  }

  function refillUpcomingPrompts(minCount = 3) {
    const pool = getPlayableVocab();
    if (!pool.length) return;
    let guard = 0;
    while (upcomingPrompts.length < minCount && guard < 12) {
      guard++;
      const usedIds = new Set([
        ...(prompt ? [prompt.id] : []),
        ...upcomingPrompts.map((p) => p.id),
      ]);
      const freshPool = pool.filter((w) => !usedIds.has(w.id));
      const chosen = pickWeightedWord(freshPool.length ? freshPool : pool);
      if (!chosen) break;
      upcomingPrompts.push(buildPromptFromWord(chosen));
    }
  }

  function syncFishCorrectness() {
    for (const f of fish) {
      if (f.kind === "life") {
        f.correct = false;
      } else {
        f.correct = Boolean(
          prompt &&
            f.lang === prompt.lang &&
            f.label &&
            f.label.toLowerCase() === prompt.tgt.toLowerCase()
        );
      }
    }
  }

  function hasTargetFishFor(targetPrompt, minX = 40) {
    if (!targetPrompt) return false;
    const tgtLower = targetPrompt.tgt.toLowerCase();
    return fish.some(
      (f) =>
        f.kind !== "life" &&
        f.x >= minX &&
        f.lang === targetPrompt.lang &&
        f.label &&
        f.label.toLowerCase() === tgtLower
    );
  }

  function isReachablePromptFish(f, excludeWordId) {
    if (!f || f.kind === "life" || !f.src || !f.tgt || !f.lang) return false;
    if (excludeWordId && f.wordId === excludeWordId) return false;
    if (f.x < 140 || f.x > W - 20) return false;
    if (f.x < player.x && f.x < 190) return false;
    if (Math.hypot(f.x - player.x, f.y - player.y) < 85) return false;
    return true;
  }

  function spawnFishWave(startX = W + 50, spread = 210, maxCount = 2) {
    const pool = getPlayableVocab();
    if (!pool.length) return;
    refillUpcomingPrompts(3);

    const existingLabels = new Set(
      fish
        .filter((f) => f.kind !== "life" && f.label)
        .map((f) => f.label.toLowerCase())
    );
    const waveEntries = [];
    const pushEntry = (entry) => {
      if (!entry || !entry.tgt) return false;
      const key = entry.tgt.toLowerCase();
      if (existingLabels.has(key)) return false;
      existingLabels.add(key);
      waveEntries.push(entry);
      return true;
    };

    // 1. Ensure current prompt has a live reachable fish on screen
    if (prompt && !hasTargetFishFor(prompt, 160)) {
      pushEntry(prompt);
    }

    // 2. Pre-seed at most 1 upcoming planned prompt so future targets are already swimming ahead
    for (const up of upcomingPrompts) {
      if (waveEntries.length >= Math.min(2, maxCount)) break;
      if (!hasTargetFishFor(up, 160)) {
        pushEntry(up);
      }
    }

    // 3. Fill remaining slots up to maxCount with real vocabulary distractors
    const preferredLang = prompt ? prompt.lang : "en";
    for (const w of shuffle(pool)) {
      if (waveEntries.length >= maxCount) break;
      if (prompt && w.id === prompt.id) continue;
      pushEntry(buildPromptFromWord(w, preferredLang));
    }
    if (waveEntries.length < maxCount) {
      for (const w of shuffle(pool)) {
        if (waveEntries.length >= maxCount) break;
        pushEntry(buildPromptFromWord(w));
      }
    }

    const placedYs = [];
    shuffle(waveEntries).forEach((entry, i) => {
      const x = startX + i * spread + rnd(-20, 20);
      const b = caveBounds(x + scroll, 36);
      let y = rnd(b.top, b.bot);
      for (let tries = 0; tries < 8; tries++) {
        if (placedYs.every((py) => Math.abs(py - y) >= 52)) break;
        y = rnd(b.top, b.bot);
      }
      placedYs.push(y);
      fish.push({
        x,
        y,
        label: entry.tgt,
        wordId: entry.id,
        src: entry.src,
        tgt: entry.tgt,
        lang: entry.lang,
        srcLang: entry.srcLang,
        correct: false,
        vx: rnd(28, 44),
        ph: rnd(0, 6.28),
        bt: rnd(0.2, 0.9),
      });
    });

    syncFishCorrectness();
  }

  function newPrompt(opts = {}) {
    const preferOnScreen = opts.preferOnScreen !== false;
    const announce = opts.announce !== false;
    const prevId = prompt ? prompt.id : null;
    refillUpcomingPrompts(3);

    let chosen = null;

    if (preferOnScreen) {
      // Priority 1: A pre-planned upcoming prompt whose fish is ALREADY swimming on screen
      const readyIdx = upcomingPrompts.findIndex((up) =>
        fish.some(
          (f) =>
            isReachablePromptFish(f, prevId) &&
            f.lang === up.lang &&
            f.label.toLowerCase() === up.tgt.toLowerCase()
        )
      );
      if (readyIdx !== -1) {
        chosen = upcomingPrompts.splice(readyIdx, 1)[0];
      }

      // Priority 2: Any reachable label fish currently swimming in the cave
      if (!chosen) {
        const reachable = fish.filter((f) => isReachablePromptFish(f, prevId));
        if (reachable.length) {
          const comfortable = reachable.filter((f) => f.x >= 200);
          const candidates = comfortable.length ? comfortable : reachable;
          const pickedFish = pick(candidates);
          chosen = {
            id: pickedFish.wordId,
            src: pickedFish.src,
            tgt: pickedFish.tgt,
            lang: pickedFish.lang,
            srcLang: pickedFish.srcLang || (pickedFish.lang === "en" ? "de" : "en"),
          };
          upcomingPrompts = upcomingPrompts.filter((up) => up.id !== chosen.id);
        }
      }
    }

    // Priority 3: Take next pre-planned prompt from queue (or fallback)
    if (!chosen) {
      if (upcomingPrompts.length) {
        chosen = upcomingPrompts.shift();
      } else {
        const pool = getPlayableVocab();
        const p = pickWeightedWord(pool) || { id: "fallback", de: "Hund", en: "dog" };
        chosen = buildPromptFromWord(p);
      }
    }

    prompt = chosen;
    if (prompt && prompt.id && recentWordIds[recentWordIds.length - 1] !== prompt.id) {
      recentWordIds.push(prompt.id);
      if (recentWordIds.length > 5) recentWordIds.shift();
    }
    refillUpcomingPrompts(3);
    syncFishCorrectness();

    if (prompt && !hasTargetFishFor(prompt, 120) && fishTimer > 0.5) {
      fishTimer = 0.5;
    }
    if (announce && prompt) {
      speakWord(prompt.src, prompt.srcLang);
    }
  }

  function recordSharedAnswer(wordId, correct) {
    if (!wordId || wordId === "fallback" || typeof recordAnswer !== "function" || !playerName) return;
    recordAnswer(wordId, correct, { name: playerName, lifeQuarters: 1, score: 0 });
  }

  /* ---------- Audio (Web Audio API, no external files) ---------- */
  let AC = null;
  const SFX_TABLE = {
    shoot: [[880, 0.08, "square", 0, 0.12], [660, 0.06, "square", 0.05, 0.1]],
    boom: [[160, 0.25, "sawtooth", 0, 0.25], [90, 0.3, "sawtooth", 0.05, 0.2]],
    coin: [[980, 0.06, "square", 0, 0.12], [1470, 0.08, "square", 0.06, 0.12]],
    correct: [[660, 0.09, "square", 0, 0.15], [990, 0.09, "square", 0.09, 0.15], [1320, 0.14, "square", 0.18, 0.18]],
    wrong: [[330, 0.15, "square", 0, 0.18], [220, 0.2, "square", 0.12, 0.18]],
    hurt: [[200, 0.12, "sawtooth", 0, 0.22], [140, 0.15, "sawtooth", 0.08, 0.22]],
    start: [[520, 0.09, "square", 0, 0.15], [780, 0.09, "square", 0.09, 0.15], [1040, 0.14, "square", 0.18, 0.18]],
  };

  function ensureAudioContext() {
    if (!AC) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        AC = new AudioCtx();
      } catch (e) {
        return null;
      }
    }
    if (AC.state === "suspended") {
      AC.resume().catch(() => {});
    }
    return AC;
  }

  function sfx(name) {
    if (!ensureAudioContext()) return;
    const t0 = AC.currentTime;
    for (const [f, d, type, delay, vol] of SFX_TABLE[name]) {
      const o = AC.createOscillator();
      const g = AC.createGain();
      o.type = type;
      o.frequency.value = f;
      g.gain.setValueAtTime(vol, t0 + delay);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + delay + d);
      o.connect(g);
      g.connect(AC.destination);
      o.start(t0 + delay);
      o.stop(t0 + delay + d + 0.02);
    }
  }

  /* ---------- Background music: MIDI-style sequencer ---------- */
  const SEMI = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  function hz(name) {
    const m = /^([A-G])([#b♯♭]?)(-?\d)$/.exec(name);
    if (!m) return 0;
    let deg = SEMI[m[1].toLowerCase()];
    if (m[2] === "#" || m[2] === "♯") deg += 1;
    if (m[2] === "b" || m[2] === "♭") deg -= 1;
    const midi = (parseInt(m[3], 10) + 1) * 12 + deg;
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  const BGM_BEAT = 0.625;
  const BGM_LOOP = 8 * BGM_BEAT;
  const BGM_MELODY = [
    [0, 0.5, "A4", "lead"], [0.5, 0.5, "C5", "lead"], [1, 1, "F5", "lead"],
    [2, 0.5, "E5", "lead"], [2.5, 0.5, "C5", "lead"], [3, 1, "A4", "lead"],
    [4, 0.5, "C5", "lead"], [4.5, 0.5, "D5", "lead"], [5, 1, "F5", "lead"],
    [6, 0.5, "A5", "lead"], [6.5, 0.5, "F5", "lead"], [7, 1, "C5", "lead"],
  ];
  const BGM_CHORDS = [
    [0, ["F3", "A3", "C4"]], [1.5, ["F3", "A3", "C4"]], [2.5, ["F3", "A3", "C4"]], [3.5, ["F3", "A3", "C4"]],
    [4, ["C3", "E3", "G3"]], [5.5, ["C3", "E3", "G3"]], [6.5, ["C3", "E3", "G3"]], [7.5, ["C3", "E3", "G3"]],
  ];
  const BGM_BASS = [[0, "F2"], [1, "C3"], [2, "F2"], [3, "A2"], [4, "C3"], [5, "G3"], [6, "C3"], [7, "E3"]];
  const BGM_PERC = [
    [0, "boom"], [2, "boom"], [4, "boom"], [6, "boom"],
    [1.5, "bongo"], [2.5, "bongo"], [3.5, "bongo"], [5.5, "bongo"], [6.5, "bongo"], [7.5, "bongo"],
    [0.5, "shaker"], [1.5, "shaker"], [2.5, "shaker"], [3.5, "shaker"],
    [4.5, "shaker"], [5.5, "shaker"], [6.5, "shaker"], [7.5, "shaker"],
  ];
  const BGM_INSTR = {
    lead: { type: "triangle", vol: 0.13, decay: 0.9, pitch: 1.0 },
    chord: { type: "square", vol: 0.055, decay: 0.35, pitch: 1.0 },
    bass: { type: "triangle", vol: 0.17, decay: 0.8, pitch: 1.0 },
    bongo: { type: "sawtooth", vol: 0.09, decay: 0.22, pitch: 1.6 },
    boom: { type: "sawtooth", vol: 0.16, decay: 0.5, pitch: 0.16 },
    shaker: { type: "square", vol: 0.035, decay: 0.12, pitch: 3.4 },
  };

  let bgmGain = null;
  let bgmNext = 0;
  let bgmOn = false;
  let bgmMuted = false;

  function updateMusicButton() {
    if (!musicBtn) return;
    musicBtn.textContent = `♫ Musik: ${bgmMuted ? "Aus" : "An"}`;
    musicBtn.setAttribute("aria-pressed", String(!bgmMuted));
  }

  function toneAt(freq, t0, dur, type, vol, dest) {
    if (freq <= 0 || dur <= 0) return;
    if (t0 < AC.currentTime) t0 = AC.currentTime + 0.005;
    const o = AC.createOscillator();
    const g = AC.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    o.connect(g);
    g.connect(dest || AC.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  function bgmNote(inst, notes, beat, durBeats) {
    if (!bgmGain) return;
    const spec = BGM_INSTR[inst];
    const t0 = bgmNext + beat * BGM_BEAT;
    const dur = durBeats * BGM_BEAT * spec.decay;
    for (const n of notes) {
      const base = hz(n);
      if (!base) continue;
      const freq = base * spec.pitch;
      toneAt(freq, t0, dur, spec.type, spec.vol, bgmGain);
      if (inst === "lead") toneAt(freq * 1.004, t0, dur * 0.7, "triangle", spec.vol * 0.35, bgmGain);
    }
  }

  function bgmScheduleLoop() {
    for (const m of BGM_MELODY) bgmNote(m[3], [m[2]], m[0], m[1]);
    for (const c of BGM_CHORDS) for (const n of c[1]) bgmNote("chord", [n], c[0], 0.45);
    for (const b of BGM_BASS) bgmNote("bass", [b[1]], b[0], 0.8);
    for (const p of BGM_PERC) bgmNote(p[1], ["x"], p[0], 0.3);
    bgmNext += BGM_LOOP;
  }

  function startBgm() {
    if (!ensureAudioContext() || bgmGain) return;
    bgmGain = AC.createGain();
    bgmGain.gain.value = bgmMuted ? 0 : 0.55;
    bgmGain.connect(AC.destination);
    bgmOn = true;
    bgmNext = AC.currentTime + 0.15;
    bgmScheduleLoop();
  }

  function stopBgm() {
    bgmOn = false;
    if (bgmGain) {
      try {
        bgmGain.disconnect();
      } catch (e) {
        /* already gone */
      }
      bgmGain = null;
    }
  }

  function bgmToggleMute() {
    bgmMuted = !bgmMuted;
    if (bgmGain) bgmGain.gain.value = bgmMuted ? 0 : 0.55;
    updateMusicButton();
  }

  let activeUtterance = null;
  let speakTimerId = null;
  let uwSpeechEnabled = "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";

  if (uwSpeechEnabled && typeof window.speechSynthesis.getVoices === "function") {
    try {
      window.speechSynthesis.getVoices();
    } catch {
      /* ignore */
    }
  }

  function updateSpeechButton() {
    if (!speechBtn) return;
    if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
      speechBtn.textContent = "◖ Sprache: Nicht verfügbar";
      speechBtn.setAttribute("aria-pressed", "false");
      speechBtn.disabled = true;
      return;
    }
    speechBtn.textContent = `◖ Sprache: ${uwSpeechEnabled ? "An" : "Aus"}`;
    speechBtn.setAttribute("aria-pressed", String(uwSpeechEnabled));
  }
  updateSpeechButton();

  function pickBestVoice(prefix) {
    if (!window.speechSynthesis || typeof window.speechSynthesis.getVoices !== "function") return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;
    const matching = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith(prefix));
    if (!matching.length) return null;
    return (
      matching.find((v) => v.localService && v.default) ||
      matching.find((v) => v.localService) ||
      matching.find((v) => v.default) ||
      matching[0]
    );
  }

  function speakWord(word, lang = "de") {
    if (!uwSpeechEnabled || !word || !window.speechSynthesis || typeof SpeechSynthesisUtterance === "undefined") return;
    const cleaned = String(word).replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
    if (!cleaned) return;
    if (speakTimerId !== null) {
      clearTimeout(speakTimerId);
      speakTimerId = null;
    }

    const doSpeak = () => {
      try {
        const synth = window.speechSynthesis;
        if (synth.paused) synth.resume();
        const prefix = lang === "en" ? "en" : "de";
        const u = new SpeechSynthesisUtterance(cleaned);
        u.lang = lang === "en" ? "en-US" : "de-DE";
        const voice = pickBestVoice(prefix);
        if (voice) u.voice = voice;
        u.rate = 0.95;
        u.pitch = 1.05;
        u.volume = 1.0;
        activeUtterance = u;
        u.onend = () => {
          if (activeUtterance === u) activeUtterance = null;
        };
        u.onerror = (ev) => {
          if (activeUtterance === u) activeUtterance = null;
          if (voice && ev && ev.error !== "canceled" && ev.error !== "interrupted") {
            try {
              const retry = new SpeechSynthesisUtterance(cleaned);
              retry.lang = lang === "en" ? "en-US" : "de-DE";
              retry.rate = 0.95;
              retry.volume = 1.0;
              activeUtterance = retry;
              retry.onend = retry.onerror = () => {
                if (activeUtterance === retry) activeUtterance = null;
              };
              window.speechSynthesis.speak(retry);
            } catch {
              /* ignore */
            }
          }
        };
        synth.speak(u);
      } catch (e) {
        /* speech is best-effort */
      }
    };

    try {
      const synth = window.speechSynthesis;
      if (synth.speaking || synth.pending) {
        synth.cancel();
        speakTimerId = setTimeout(() => {
          speakTimerId = null;
          doSpeak();
        }, 60);
      } else {
        doSpeak();
      }
    } catch (e) {
      /* speech is best-effort */
    }
  }

  function spawnPopup(x, y, text, color = "#ffd23e") {
    popups.push({ x, y, text, color, life: 1.0, maxLife: 1.0, tilt: rnd(-0.12, 0.12) });
  }

  function explodeAt(x, y) {
    for (let k = 0; k < 14; k++) {
      parts.push({
        x,
        y,
        vx: rnd(-140, 140),
        vy: rnd(-140, 140),
        life: rnd(0.25, 0.6),
        c: pick(["#ff3860", "#ff8c42", "#ffd23e", "#d9f6ff"]),
      });
    }
  }

  /* ---------- State ---------- */
  const COLW = 16;
  const MAX_LIVES = 5;
  const AIR_MAX = 100;
  const AIR_DRAIN = 1.6;
  const AIR_REFILL = 22;
  const AIR_PENALTY = 25;
  const AIR_WARN = 10;
  const LIFE_FISH_EVERY = 16;
  const MAX_ACTIVE_LABEL_FISH = 4;
  const MAX_ACTIVE_ENEMIES = 3;
  const INVULN = 2;
  const QUIZ_GRACE = 5;
  const TORP_SPEED = 210;
  const TORP_TURN = 6.5;
  const TORP_MAX_SPEED = 300;

  let mode = "idle";
  let score = 0;
  let lives = 3;
  let elapsed = 0;
  let invuln = 0;
  let cool = 0;
  let air = AIR_MAX;
  let airWarn = 0;
  let high = 0;

  const player = { x: 140, y: H / 2, r: 16, speed: 200, tilt: 0, wakeTimer: 0 };
  let enemies = [];
  let fish = [];
  let torps = [];
  let parts = [];
  let popups = [];
  let lifeTimer = LIFE_FISH_EVERY * 0.65;
  let colTop = [];
  let colBot = [];
  let scroll = 0;
  let enemyTimer = 3.4;
  let fishTimer = 2.0;

  const bubbles = [];
  for (let i = 0; i < 28; i++) {
    bubbles.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(1.5, 4.5), spd: rnd(15, 40) });
  }
  const fishBubbles = [];

  function stepFishBubbles(dt) {
    for (let i = fishBubbles.length - 1; i >= 0; i--) {
      const b = fishBubbles[i];
      b.ph += dt * 4;
      b.y -= b.spd * dt;
      b.x += Math.sin(b.ph) * 9 * dt;
      b.life -= dt;
      const ci = Math.floor((b.x + scroll) / COLW);
      const stuck = ci >= 0 && ci < colTop.length && b.y < colTop[ci];
      if (b.life <= 0 || stuck || b.y < -8 || b.x < -8 || b.x > W + 8) fishBubbles.splice(i, 1);
    }
  }

  function caveBounds(xWorld, margin) {
    const i = Math.max(0, Math.floor(xWorld / COLW));
    ensureCols(i);
    let top = colTop[i] + margin;
    let bot = colBot[i] - margin;
    if (bot <= top) {
      const mid = (colTop[i] + colBot[i]) / 2;
      top = mid;
      bot = mid;
    }
    return { top, bot };
  }

  function ensureCols(upto) {
    while (colTop.length <= upto) {
      const i = colTop.length;
      if (i === 0) {
        colTop.push(H * 0.22);
        colBot.push(H * 0.78);
      } else {
        const t = Math.max(24, Math.min(H * 0.36, colTop[i - 1] + rnd(-18, 18)));
        const b = Math.max(H * 0.6, Math.min(H - 24, colBot[i - 1] + rnd(-18, 18)));
        colTop.push(t);
        colBot.push(b);
      }
    }
  }

  /* ---------- Input (Keyboard + Mouse + Analog Joystick + Tap-to-Lock) ---------- */
  const keys = new Set();
  const joyVec = { x: 0, y: 0 };
  const joyBase = document.getElementById("uw-joystick");
  const joyKnob = document.getElementById("uw-joy-knob");
  let joyPointerId = null;

  function resetTouchDirs() {
    joyVec.x = 0;
    joyVec.y = 0;
    joyPointerId = null;
    activeAimPointerId = null;
    if (joyBase) joyBase.classList.remove("is-active");
    if (joyKnob) joyKnob.style.transform = "translate3d(0, 0, 0)";
    document.querySelectorAll("[data-uw-control]").forEach((btn) => btn.classList.remove("is-pressed"));
  }

  function updateJoystickFromPointer(e) {
    if (!joyBase || !joyKnob) return;
    const rect = joyBase.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = Math.max(24, rect.width * 0.34);
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    joyKnob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    const norm = Math.min(1, dist / maxR);
    if (norm < 0.12) {
      joyVec.x = 0;
      joyVec.y = 0;
    } else {
      const scaled = (norm - 0.12) / 0.88;
      joyVec.x = (dx / (dist || 1)) * scaled;
      joyVec.y = (dy / (dist || 1)) * scaled;
    }
  }

  if (joyBase) {
    joyBase.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (!active || mode !== "play") return;
      joyPointerId = e.pointerId;
      joyBase.classList.add("is-active");
      try {
        joyBase.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      updateJoystickFromPointer(e);
    });
    joyBase.addEventListener("pointermove", (e) => {
      if (joyPointerId !== e.pointerId) return;
      e.preventDefault();
      updateJoystickFromPointer(e);
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((evName) => {
      joyBase.addEventListener(evName, (e) => {
        if (joyPointerId !== e.pointerId) return;
        joyPointerId = null;
        joyVec.x = 0;
        joyVec.y = 0;
        joyBase.classList.remove("is-active");
        if (joyKnob) joyKnob.style.transform = "translate3d(0, 0, 0)";
      });
    });
  }

  function findTappedTarget(x, y, maxRadius = 56) {
    let best = null;
    let bestScore = Infinity;
    for (const e of enemies) {
      const d = Math.hypot(x - e.x, y - e.y);
      if (d <= maxRadius && d * 0.85 < bestScore) {
        bestScore = d * 0.85;
        best = { obj: e, kind: "enemy" };
      }
    }
    for (const f of fish) {
      if (f.kind === "life") continue;
      const d = Math.hypot(x - f.x, y - f.y);
      if (d <= maxRadius && d < bestScore) {
        bestScore = d;
        best = { obj: f, kind: "fish" };
      }
    }
    return best;
  }

  function findAutoAimTarget() {
    let bestEnemy = null;
    let bestEnemyScore = Infinity;
    for (const e of enemies) {
      if (e.x < player.x - 16 || e.x > W + 24) continue;
      const s = Math.hypot(e.x - player.x, (e.y - player.y) * 1.25);
      if (s < bestEnemyScore) {
        bestEnemyScore = s;
        bestEnemy = e;
      }
    }
    if (bestEnemy) return { obj: bestEnemy, kind: "enemy" };

    let bestWrongFish = null;
    let bestFishScore = Infinity;
    for (const f of fish) {
      if (f.kind === "life" || f.correct) continue;
      if (f.x < player.x - 16 || f.x > W + 24) continue;
      const s = Math.hypot(f.x - player.x, (f.y - player.y) * 1.25);
      if (s < bestFishScore) {
        bestFishScore = s;
        bestWrongFish = f;
      }
    }
    if (bestWrongFish) return { obj: bestWrongFish, kind: "fish" };
    return null;
  }

  function fireTorpedoAt(tx, ty, opts = {}) {
    if (!active || mode !== "play" || cool > 0) return null;
    const guideMode = opts.guideMode || "cursor";
    const target = opts.target || null;
    const targetKind = opts.targetKind || null;
    const aimX = target ? target.x : tx;
    const aimY = target ? target.y : ty;
    if (guideMode === "cursor") {
      aim.x = aimX;
      aim.y = aimY;
    }
    cool = 0.28;
    const dx = aimX - player.x;
    const dy = aimY - player.y;
    const len = Math.hypot(dx, dy) || 1;
    const torp = {
      x: player.x + 14,
      y: player.y,
      vx: (dx / len) * TORP_SPEED,
      vy: (dy / len) * TORP_SPEED,
      speed: TORP_SPEED,
      life: 2.6,
      guideMode,
      target,
      targetKind,
      gx: aimX,
      gy: aimY,
      pointerId: opts.pointerId ?? null,
    };
    torps.push(torp);
    sfx("shoot");
    return torp;
  }

  function fireAutoTorpedo() {
    const lock = findAutoAimTarget();
    if (lock) {
      fireTorpedoAt(lock.obj.x, lock.obj.y, {
        guideMode: "lock",
        target: lock.obj,
        targetKind: lock.kind,
      });
    } else {
      fireTorpedoAt(Math.min(W - 20, player.x + 320), player.y, {
        guideMode: "point",
      });
    }
  }

  window.addEventListener("keydown", (e) => {
    if (!active) return;
    if (mode === "lastchance" || mode === "life") {
      if (e.target && e.target.classList && e.target.classList.contains("uw-typing-input")) {
        return;
      }
      if (e.key === "Backspace" || e.key === "Enter" || e.key === "Escape") e.preventDefault();
      typeLetter(e);
      return;
    }
    if (mode === "play") {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === "KeyM" && !e.repeat) bgmToggleMute();
      if (e.code === "Space" && !e.repeat) {
        fireAutoTorpedo();
      }
      keys.add(e.code);
    }
  });
  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });
  window.addEventListener("blur", () => {
    keys.clear();
    resetTouchDirs();
  });

  function canvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (W / rect.width),
      y: (e.clientY - rect.top) * (H / rect.height),
    };
  }

  const aim = { x: W * 0.7, y: H / 2 };
  const mouse = { x: -999, y: -999 };
  let activeAimPointerId = null;
  let lastPointerWasTouch = false;

  canvas.addEventListener("pointermove", (e) => {
    if (!active) return;
    if (e.pointerType === "touch") {
      if (activeAimPointerId !== e.pointerId) return;
      const p = canvasCoords(e);
      aim.x = p.x;
      aim.y = p.y;
      const swept = findTappedTarget(p.x, p.y, 44);
      for (const t of torps) {
        if (t.pointerId === e.pointerId) {
          if (swept) {
            t.guideMode = "lock";
            t.target = swept.obj;
            t.targetKind = swept.kind;
          } else if (t.guideMode === "point") {
            t.gx = p.x;
            t.gy = p.y;
          }
        }
      }
      return;
    }
    lastPointerWasTouch = false;
    const p = canvasCoords(e);
    aim.x = p.x;
    aim.y = p.y;
    mouse.x = p.x;
    mouse.y = p.y;
  });

  canvas.addEventListener("pointerdown", (e) => {
    if (!active || mode !== "play") return;
    if (e.pointerType !== "touch" && e.button !== 0) return;
    e.preventDefault();
    const p = canvasCoords(e);
    mouse.x = p.x;
    mouse.y = p.y;
    if (e.pointerType === "touch") {
      lastPointerWasTouch = true;
      activeAimPointerId = e.pointerId;
      aim.x = p.x;
      aim.y = p.y;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      const lock = findTappedTarget(p.x, p.y, 58);
      if (lock) {
        fireTorpedoAt(lock.obj.x, lock.obj.y, {
          guideMode: "lock",
          target: lock.obj,
          targetKind: lock.kind,
          pointerId: e.pointerId,
        });
      } else {
        fireTorpedoAt(p.x, p.y, {
          guideMode: "point",
          pointerId: e.pointerId,
        });
      }
    } else {
      lastPointerWasTouch = false;
      aim.x = p.x;
      aim.y = p.y;
      fireTorpedoAt(p.x, p.y, { guideMode: "cursor" });
    }
  });

  ["pointerup", "pointercancel", "lostpointercapture"].forEach((evName) => {
    canvas.addEventListener(evName, (e) => {
      if (activeAimPointerId === e.pointerId) activeAimPointerId = null;
    });
  });

  document.querySelectorAll("[data-uw-control]").forEach((btn) => {
    const ctrl = btn.dataset.uwControl;
    const release = () => {
      btn.classList.remove("is-pressed");
    };
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (!active || mode !== "play") return;
      btn.classList.add("is-pressed");
      try {
        btn.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      if (ctrl === "fire") {
        lastPointerWasTouch = e.pointerType === "touch";
        fireAutoTorpedo();
      }
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((evName) => {
      btn.addEventListener(evName, release);
    });
  });

  /* ---------- State transitions ---------- */
  function startGame() {
    score = 0;
    lives = 3;
    elapsed = 0;
    invuln = 1;
    cool = 0;
    air = AIR_MAX;
    airWarn = 0;
    lifeTimer = LIFE_FISH_EVERY * 0.6;
    enemies = [];
    fish = [];
    torps = [];
    parts = [];
    popups = [];
    fishBubbles.length = 0;
    recentWordIds = [];
    lcWordId = null;
    lcSrc = "";
    lcTarget = "";
    lcDone = false;
    revealTimer = 0;
    colTop = [];
    colBot = [];
    scroll = 0;
    enemyTimer = 3.4;
    fishTimer = 3.6;
    upcomingPrompts = [];
    prompt = null;
    player.x = 140;
    player.y = H / 2;
    player.tilt = 0;
    player.wakeTimer = 0;
    keys.clear();
    resetTouchDirs();
    if (window.WortweltenFullscreen) window.WortweltenFullscreen.enterIfMobile(true);
    syncUwResolution();
    ensureCols(Math.ceil((W + 420) / COLW) + 2);
    high = typeof topUnderwaterHighscore === "function" ? topUnderwaterHighscore() : 0;
    newPrompt({ preferOnScreen: false, announce: true });
    spawnFishWave(W * 0.56, 190, 3);
    hideAllScreens();
    mode = "play";
    canvas.focus({ preventScroll: true });
    startBgm();
    sfx("start");
  }

  let lcWordId = null;
  let lcTarget = "";
  let lcTyped = "";
  let lcKind = "lastchance";
  let lcSrc = "";
  let lcDone = false;
  let revealTimer = 0;

  function lcRenderTyped() {
    if (lcAnswers) lcAnswers.textContent = lcTyped.length ? lcTyped : "_";
    if (lcInput && lcInput.value !== lcTyped) lcInput.value = lcTyped;
  }

  function lcCheck() {
    if (lcDone) return;
    const typed = lcTyped.trim().toLowerCase();
    const target = lcTarget.toLowerCase();
    if (!typed) return;
    answerTyping(typed === target);
  }

  function typeLetter(e) {
    if (lcDone || e.repeat) return;
    if (e.key === "Escape") {
      if (lcKind === "life") skipLifeQuestion();
      return;
    }
    if (e.key === "Backspace") {
      lcTyped = lcTyped.slice(0, -1);
      lcRenderTyped();
      return;
    }
    if (e.key === "Enter") {
      lcCheck();
      return;
    }
    if (!/^[a-zäöüß'’ -]$/i.test(e.key)) return;
    lcTyped += e.key;
    lcRenderTyped();
  }

  function openTypingScreen(kind) {
    lcKind = kind;
    mode = kind;
    keys.clear();
    resetTouchDirs();
    const scr = screens[kind];
    lcQuestion = scr.querySelector(".uw-q");
    lcHint = scr.querySelector(".uw-hint");
    lcAnswers = scr.querySelector(".uw-answers");
    lcInput = scr.querySelector(".uw-typing-input");
    const p = pickWeightedWord(getTypableVocab()) || { id: "fallback", de: "Hund", en: "dog" };
    const lang = Math.random() < 0.5 ? "en" : "de";
    const src = lang === "en" ? p.de : p.en;
    lcWordId = p.id;
    lcSrc = src;
    lcTarget = lang === "en" ? p.en : p.de;
    lcTyped = "";
    lcDone = false;
    if (revealLines[kind]) revealLines[kind].textContent = "";
    lcQuestion.textContent = `Übersetze „${src}“`;
    if (lcHint) {
      lcHint.textContent =
        kind === "life"
          ? "Übersetzung eingeben · Enter zum Absenden · Esc oder Überspringen"
          : "Übersetzung eingeben · Enter oder Prüfen zum Absenden";
    }
    if (lcAnswers) lcAnswers.innerHTML = "";
    if (lcInput) {
      lcInput.value = "";
      lcInput.disabled = false;
    }
    lcRenderTyped();
    showScreen(kind);
    speakWord(src, lang === "en" ? "de" : "en");
    if (lcInput && !(window.WortweltenFullscreen && window.WortweltenFullscreen.isMobileDevice())) {
      lcInput.focus({ preventScroll: true });
    }
    sfx("start");
  }

  function triggerLastChance() {
    openTypingScreen("lastchance");
  }
  function triggerLifeQuestion() {
    openTypingScreen("life");
  }

  function skipLifeQuestion() {
    lcDone = false;
    hideAllScreens();
    sfx("coin");
    invuln = QUIZ_GRACE;
    mode = "play";
  }

  function showReveal(kind) {
    const line = revealLines[kind];
    if (line) line.textContent = `Richtige Antwort: "${lcSrc}" -> "${lcTarget}"`;
    showScreen(kind);
    revealTimer = 2.6;
  }

  function tickReveal(dt) {
    revealTimer -= dt;
    if (revealTimer > 0) return;
    lcDone = false;
    hideAllScreens();
    mode = "play";
    invuln = QUIZ_GRACE;
  }

  function answerTyping(correct) {
    hideAllScreens();
    recordSharedAnswer(lcWordId, correct);
    if (lcKind === "life") {
      if (correct) {
        sfx("correct");
        lives = Math.min(MAX_LIVES, lives + 1);
        air = Math.min(AIR_MAX, air + AIR_REFILL);
      } else {
        sfx("wrong");
        air = Math.max(0, air - AIR_PENALTY);
        armAir();
        lcDone = true;
        showReveal("life");
        return;
      }
      mode = "play";
      invuln = QUIZ_GRACE;
      return;
    }
    if (correct) {
      sfx("correct");
      lives = 3;
      invuln = QUIZ_GRACE;
      enemies = [];
      air = AIR_MAX;
      airWarn = 0;
      mode = "play";
    } else {
      sfx("wrong");
      gameOver();
    }
  }

  function gameOver() {
    mode = "gameover";
    stopBgm();
    if (typeof saveUnderwaterHighscore === "function") {
      saveUnderwaterHighscore(playerName, score);
    }
    if (typeof topUnderwaterHighscore === "function") {
      high = Math.max(high, topUnderwaterHighscore());
    } else if (score > high) {
      high = score;
    }
    finalLine.textContent = `${playerName}: Punktestand ${score}`;
    const rv = revealLines.gameover;
    if (rv) rv.textContent = lcTarget ? `Richtige Antwort: "${lcSrc}" -> "${lcTarget}"` : "";
    showScreen("gameover");
  }

  function open(name) {
    playerName = name;
    active = true;
    mode = "start";
    document.body.classList.add("uw-playing");
    keys.clear();
    resetTouchDirs();
    colTop = [];
    colBot = [];
    scroll = 0;
    enemies = [];
    fish = [];
    torps = [];
    parts = [];
    popups = [];
    fishBubbles.length = 0;
    high = typeof topUnderwaterHighscore === "function" ? topUnderwaterHighscore() : 0;
    playerNameEl.textContent = playerName;
    updateMusicButton();
    showScreen("start");
    ensureCols(Math.ceil(W / COLW) + 2);
    syncUwResolution();
    draw();
    startBtn.focus({ preventScroll: true });
  }

  function close() {
    active = false;
    mode = "idle";
    document.body.classList.remove("uw-playing");
    keys.clear();
    resetTouchDirs();
    stopBgm();
    if (speakTimerId !== null) {
      clearTimeout(speakTimerId);
      speakTimerId = null;
    }
    if (window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {
        /* ignore */
      }
    }
    if (typeof showMenu === "function") showMenu();
  }

  startBtn.addEventListener("click", startGame);
  restartBtn.addEventListener("click", startGame);
  backBtn.addEventListener("click", close);
  overlayHomeBtn.addEventListener("click", close);
  gameoverHomeBtn.addEventListener("click", close);
  if (speechBtn) {
    speechBtn.addEventListener("click", () => {
      uwSpeechEnabled = !uwSpeechEnabled;
      updateSpeechButton();
      if (!uwSpeechEnabled) {
        if (speakTimerId !== null) {
          clearTimeout(speakTimerId);
          speakTimerId = null;
        }
        if (window.speechSynthesis) {
          try {
            window.speechSynthesis.cancel();
          } catch {
            /* ignore */
          }
        }
      } else if (mode === "play" && prompt) {
        speakWord(prompt.src, prompt.srcLang);
      }
      if (mode === "play") canvas.focus({ preventScroll: true });
    });
  }
  musicBtn.addEventListener("click", () => {
    bgmToggleMute();
    if (mode === "play") canvas.focus({ preventScroll: true });
  });

  /* ---------- Update ---------- */
  function damage() {
    if (invuln > 0) return;
    lives--;
    invuln = INVULN;
    explodeAt(player.x, player.y);
    spawnPopup(player.x, player.y - 24, "AUTSCH!", "#ff6b81");
    sfx("hurt");
    if (lives <= 0) triggerLastChance();
  }

  function armAir() {
    if (air <= 0 && airWarn <= 0) airWarn = AIR_WARN;
  }

  function airOut() {
    air = AIR_MAX;
    airWarn = 0;
    if (invuln > 0) return;
    lives--;
    invuln = INVULN;
    sfx("hurt");
    if (lives <= 0) triggerLastChance();
  }

  function update(dt) {
    elapsed += dt;
    cool -= dt;
    invuln -= dt;

    if (air > 0) {
      air = Math.max(0, air - AIR_DRAIN * dt);
      armAir();
    } else if (airWarn > 0) {
      airWarn -= dt;
      if (airWarn <= 0) airOut();
    } else {
      armAir();
    }

    const scrollSpeed = 90 + Math.min(120, elapsed * 3);
    scroll += scrollSpeed * dt;

    let dx = 0;
    let dy = 0;
    if (keys.has("ArrowLeft") || keys.has("KeyA")) dx -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) dx += 1;
    if (keys.has("ArrowUp") || keys.has("KeyW")) dy -= 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) dy += 1;
    if (dx && dy) {
      dx *= 0.7071;
      dy *= 0.7071;
    }
    dx += joyVec.x;
    dy += joyVec.y;
    const mag = Math.hypot(dx, dy);
    if (mag > 1) {
      dx /= mag;
      dy /= mag;
    }
    player.x = Math.max(40, Math.min(W - 40, player.x + dx * player.speed * dt));
    player.y = Math.max(40, Math.min(H - 40, player.y + dy * player.speed * dt));
    player.tilt += (dy * 0.24 - player.tilt) * Math.min(1, dt * 10);
    player.wakeTimer -= dt;
    if (player.wakeTimer <= 0) {
      player.wakeTimer = 0.08;
      fishBubbles.push({
        x: player.x - 36,
        y: player.y + rnd(-4, 4),
        r: rnd(1.5, 3.6),
        spd: rnd(20, 42),
        ph: rnd(0, 6.28),
        life: rnd(0.8, 1.5),
      });
    }

    const i0 = Math.max(0, Math.floor((player.x - player.r + scroll) / COLW));
    const i1 = Math.floor((player.x + player.r + scroll) / COLW);
    ensureCols(i1 + 2);
    for (let i = i0; i <= i1; i++) {
      const x0 = i * COLW - scroll;
      if (circleRect(player.x, player.y, player.r, x0, -60, COLW, colTop[i] + 60)) {
        damage();
        player.y = colTop[i] + player.r + 2;
        break;
      }
      if (circleRect(player.x, player.y, player.r, x0, colBot[i], COLW, H - colBot[i] + 60)) {
        damage();
        player.y = colBot[i] - player.r - 2;
        break;
      }
    }

    enemyTimer -= dt;
    if (enemyTimer <= 0) {
      enemyTimer = Math.max(2.1, 4.0 - elapsed * 0.018);
      if (enemies.length < MAX_ACTIVE_ENEMIES) {
        const spawnX = W + 34;
        const eb = caveBounds(spawnX + scroll, 42);
        const y = rnd(Math.max(H * 0.28, eb.top), Math.min(H * 0.72, eb.bot));
        enemies.push({
          x: spawnX,
          y,
          baseY: y,
          vx: rnd(56, 98) + Math.min(48, elapsed * 1.4),
          amp: rnd(10, 26),
          ph: rnd(0, 6.28),
          col: pick(["#ff3860", "#b04ae0", "#ff8c42"]),
        });
      }
    }

    if (prompt && !hasTargetFishFor(prompt, 70) && fishTimer > 0.85) {
      fishTimer = 0.85;
    }
    fishTimer -= dt;
    if (fishTimer <= 0) {
      fishTimer = 4.6;
      const activeLabelCount = fish.filter((f) => f.kind !== "life").length;
      const needsTarget = prompt && !hasTargetFishFor(prompt, 120);
      if (activeLabelCount < MAX_ACTIVE_LABEL_FISH || needsTarget) {
        const slots = needsTarget
          ? Math.max(1, Math.min(2, MAX_ACTIVE_LABEL_FISH - activeLabelCount + 1))
          : Math.min(2, MAX_ACTIVE_LABEL_FISH - activeLabelCount);
        spawnFishWave(W + 50, 210, Math.max(1, slots));
      }
    }

    lifeTimer -= dt;
    if (lifeTimer <= 0) {
      lifeTimer = LIFE_FISH_EVERY;
      const hasLifeFish = fish.some((f) => f.kind === "life");
      if (!hasLifeFish) {
        const x = W + 90;
        const b = caveBounds(x + scroll, 34);
        fish.push({
          x,
          y: rnd(b.top, b.bot),
          label: "",
          kind: "life",
          correct: false,
          vx: rnd(28, 40),
          ph: rnd(0, 6.28),
          lang: "",
          spoke: true,
          hovered: false,
          bt: rnd(0.2, 0.8),
        });
      }
    }

    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      e.x -= (e.vx + scrollSpeed * 0.2) * dt;
      e.ph += dt * 3;
      e.y = e.baseY + Math.sin(e.ph) * e.amp;
      if (e.x < -40) {
        enemies.splice(i, 1);
        continue;
      }
      if (invuln <= 0 && circleRect(player.x, player.y, player.r, e.x - 11, e.y - 7, 22, 14)) {
        enemies.splice(i, 1);
        damage();
      }
    }

    for (let i = torps.length - 1; i >= 0; i--) {
      const t = torps[i];
      let tx = null;
      let ty = null;
      let turnMult = 1;
      if (t.guideMode === "lock" && t.target) {
        const alive = t.targetKind === "enemy" ? enemies.includes(t.target) : fish.includes(t.target);
        if (alive) {
          tx = t.target.x;
          ty = t.target.y;
          turnMult = 1.9;
        } else {
          t.target = null;
          t.guideMode = "straight";
        }
      } else if (t.guideMode === "point") {
        if (Math.hypot(t.gx - t.x, t.gy - t.y) < 14) {
          t.guideMode = "straight";
        } else {
          tx = t.gx;
          ty = t.gy;
          turnMult = 1.35;
        }
      } else if (t.guideMode === "cursor") {
        tx = aim.x;
        ty = aim.y;
      }

      if (tx !== null && ty !== null) {
        const toAim = Math.hypot(tx - t.x, ty - t.y);
        if (toAim > 4) {
          const want = Math.atan2(ty - t.y, tx - t.x);
          const have = Math.atan2(t.vy, t.vx);
          let diff = want - have;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const maxTurn = TORP_TURN * turnMult * dt;
          const turn = Math.max(-maxTurn, Math.min(maxTurn, diff));
          const ang = have + turn;
          t.speed = Math.min(TORP_MAX_SPEED, t.speed + 55 * dt);
          t.vx = Math.cos(ang) * t.speed;
          t.vy = Math.sin(ang) * t.speed;
        }
      }
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      t.life -= dt;
      if (Math.floor(t.life * 12) % 2 === 0) {
        parts.push({ x: t.x, y: t.y, vx: rnd(-8, 8), vy: rnd(-8, 8), life: rnd(0.12, 0.25), c: "#7defff" });
      }
      let dead = t.life <= 0 || t.x < -20 || t.x > W + 20 || t.y < -20 || t.y > H + 20;
      if (!dead) {
        const ci = Math.floor((t.x + scroll) / COLW);
        if (ci >= 0 && ci < colTop.length && (t.y < colTop[ci] || t.y > colBot[ci])) dead = true;
      }
      if (!dead) {
        for (let j = enemies.length - 1; j >= 0; j--) {
          const e = enemies[j];
          if (circleRect(t.x, t.y, 5, e.x - 11, e.y - 7, 22, 14)) {
            enemies.splice(j, 1);
            score += 50;
            spawnPopup(e.x, e.y - 16, "+50 BOOM!", "#ffd23e");
            dead = true;
            break;
          }
        }
      }
      let deflected = false;
      if (!dead) {
        for (let j = fish.length - 1; j >= 0; j--) {
          const f = fish[j];
          if (circleRect(t.x, t.y, 5, f.x - 10, f.y - 7, 20, 14)) {
            if (f.kind === "life") {
              deflected = true;
              spawnPopup(f.x, f.y - 18, "UNZERSTÖRBAR!", "#7effb2");
              sfx("coin");
            } else {
              explodeAt(f.x, f.y);
              spawnPopup(f.x, f.y - 18, "BOOM!", "#ffd23e");
              fish.splice(j, 1);
            }
            dead = true;
            break;
          }
        }
      }
      if (dead) {
        for (let k = 0; k < 12; k++) {
          parts.push({
            x: t.x,
            y: t.y,
            vx: rnd(-100, 100),
            vy: rnd(-100, 100),
            r: rnd(3, 6),
            life: rnd(0.22, 0.52),
            c: deflected ? pick(["#7effb2", "#39e8ff", "#ffffff"]) : pick(["#ffd23e", "#ff8c42", "#39e8ff", "#ffffff"]),
          });
        }
        if (!deflected && !(t.life <= 0.001 || t.x < -20 || t.x > W + 20 || t.y < -20 || t.y > H + 20)) {
          sfx("boom");
        }
        torps.splice(i, 1);
      }
    }

    for (let i = fish.length - 1; i >= 0; i--) {
      const f = fish[i];
      f.x -= (f.vx + scrollSpeed * 0.2) * dt;
      f.ph += dt * 2;
      f.y += Math.sin(f.ph) * 0.3;
      const fb = caveBounds(f.x + scroll, 20);
      f.y = Math.max(fb.top, Math.min(fb.bot, f.y));
      f.bt -= dt;
      if (f.bt <= 0) {
        f.bt = rnd(0.35, 0.8);
        fishBubbles.push({
          x: f.x - 9,
          y: f.y - 2,
          r: rnd(1.2, 2.6),
          spd: rnd(26, 48),
          ph: rnd(0, 6.28),
          life: rnd(1.4, 2.6),
        });
      }
      if (f.x < -60) {
        fish.splice(i, 1);
        continue;
      }
      if (Math.hypot(player.x - f.x, player.y - f.y) < player.r + 12) {
        fish.splice(i, 1);
        if (f.kind === "life") {
          score += 50;
          spawnPopup(f.x, f.y - 20, "EXTRA LEBEN?", "#7effb2");
          sfx("start");
          triggerLifeQuestion();
        } else if (f.correct) {
          score += 100;
          air = Math.min(AIR_MAX, air + AIR_REFILL);
          recordSharedAnswer(prompt ? prompt.id : f.wordId, true);
          spawnPopup(f.x, f.y - 20, "+100 & LUFT!", "#7effb2");
          sfx("correct");
          newPrompt({ preferOnScreen: true, announce: true });
        } else {
          score += 10;
          air = Math.max(0, air - AIR_PENALTY);
          recordSharedAnswer(prompt ? prompt.id : f.wordId, false);
          explodeAt(f.x, f.y);
          spawnPopup(f.x, f.y - 20, "FALSCH! -LUFT", "#ff6b81");
          sfx("wrong");
          armAir();
        }
      }
    }

    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) parts.splice(i, 1);
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.y -= 34 * dt;
      pop.life -= dt;
      if (pop.life <= 0) popups.splice(i, 1);
    }

    for (const b of bubbles) {
      b.y -= b.spd * dt;
      if (b.y < -10) {
        b.y = H + 10;
        b.x = rnd(0, W);
      }
    }
    stepFishBubbles(dt);
  }

  /* ---------- Draw (Classic Retro Pixel Art Style) ---------- */
  function px(x, y, w, h, c) {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawSub(x, y) {
    const bob = Math.round(Math.sin(elapsed * 2.2) * 1.5);
    const sx = Math.round(x);
    const sy = Math.round(y) + bob;
    px(sx - 28, sy - 14, 56, 28, "#1b2a3a"); // hull outline
    px(sx - 26, sy - 12, 52, 24, "#f8b400"); // hull
    px(sx - 26, sy - 12, 52, 5, "#ffd23e"); // top highlight
    px(sx - 26, sy + 7, 52, 5, "#c98a00"); // belly shading
    for (let k = 0; k < 5; k++) px(sx - 22 + k * 10, sy - 7, 2, 12, "#c98a00"); // panel ribs
    px(sx - 6, sy - 20, 12, 8, "#f8b400"); // conning tower
    px(sx - 6, sy - 20, 12, 2, "#ffd23e");
    px(sx - 2, sy - 26, 4, 6, "#c98a00"); // periscope
    px(sx - 2, sy - 26, 6, 2, "#c98a00");
    px(sx + 2, sy - 6, 10, 12, "#7defff"); // porthole glass
    px(sx + 4, sy - 4, 6, 8, "#0a2438");
    px(sx + 3, sy - 5, 2, 2, "#d9f6ff"); // glass glint
    px(sx - 16, sy - 6, 8, 10, "#7defff"); // rear porthole
    px(sx - 14, sy - 4, 4, 6, "#0a2438");
    px(sx - 30, sy - 4, 4, 8, "#c98a00"); // prop guard
    px(sx - 34, sy - 2 + Math.round(Math.sin(elapsed * 14) * 3), 4, 4, "#8a6a00"); // spinning prop
    px(sx - 30, sy + 10, 10, 3, "#1b2a3a"); // fin
  }

  function drawEnemyFish(e) {
    const c = e.col;
    const ex = Math.round(e.x);
    const ey = Math.round(e.y);
    const tail = Math.round(Math.sin(e.ph) * 2);
    px(ex - 10, ey - 6, 20, 12, c);
    px(ex - 10, ey - 6, 20, 3, "#ffffff");
    px(ex - 10, ey + 3, 20, 3, "#00000022");
    for (let k = 0; k < 3; k++) px(ex - 4 + k * 5, ey - 3, 2, 8, "#00000033"); // stripes
    px(ex + 8, ey - 5 + tail, 6, 10, c);
    px(ex + 10, ey - 3 + tail, 4, 6, "#ffffff");
    px(ex - 2, ey - 8, 6, 3, c); // dorsal fin
    px(ex - 8, ey - 4, 3, 3, "#ffffff");
    px(ex - 7, ey - 3, 2, 2, "#02121f");
    px(ex - 11, ey + 1, 3, 2, "#ffffff"); // mouth
  }

  function drawLabelFish(f) {
    const fx = Math.round(f.x);
    const fy = Math.round(f.y);
    if (f.kind === "life") {
      // life fish: green body with a heart, no word label
      px(fx - 8, fy - 5, 16, 10, "#3ee86a");
      px(fx + 8, fy - 4, 5, 8, "#3ee86a");
      px(fx - 6, fy - 3, 3, 3, "#02121f");
      drawHeart(fx - 3, fy - 14, 1);
      ctx.textAlign = "left";
      return;
    }
    px(fx - 8, fy - 5, 16, 10, "#3ec9ff");
    px(fx + 8, fy - 4, 5, 8, "#3ec9ff");
    px(fx - 6, fy - 3, 3, 3, "#02121f");
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#02121f";
    ctx.fillStyle = f.hovered ? "#ffd23e" : "#d9f6ff";
    ctx.strokeText(f.label, fx, fy - 15);
    ctx.fillText(f.label, fx, fy - 15);
    ctx.textAlign = "left";
  }

  function drawHeart(x, y, scale = 1) {
    const s = scale;
    px(x + 1 * s, y, 2 * s, 1 * s, "#ff3860");
    px(x + 4 * s, y, 2 * s, 1 * s, "#ff3860");
    px(x, y + 1 * s, 7 * s, 2 * s, "#ff3860");
    px(x + 1 * s, y + 3 * s, 5 * s, 1 * s, "#ff3860");
    px(x + 2 * s, y + 4 * s, 3 * s, 1 * s, "#ff3860");
    px(x + 3 * s, y + 5 * s, 1 * s, 1 * s, "#ff3860");
  }

  function draw() {
    syncUwResolution();
    ctx.setTransform(uwScale, 0, 0, uwScale, 0, 0);
    ctx.imageSmoothingEnabled = false;

    // Classic deep-sea background gradient
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#04263e");
    grad.addColorStop(1, "#020a14");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Classic underwater light rays
    ctx.fillStyle = "rgba(57, 232, 255, 0.05)";
    for (let k = 0; k < 3; k++) {
      const bx = ((k * 340 - scroll * 0.3) % (W + 400)) - 200;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 60, 0);
      ctx.lineTo(bx + 160, H);
      ctx.lineTo(bx + 60, H);
      ctx.fill();
    }

    // Classic ambient bubbles
    ctx.fillStyle = "rgba(125, 239, 255, 0.25)";
    for (const b of bubbles) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Classic blocky pixel cave walls: layered rock, teeth, kelp and coral
    const i0 = Math.max(0, Math.floor(scroll / COLW) - 1);
    const i1 = Math.floor((scroll + W) / COLW) + 1;
    ensureCols(i1);
    for (let i = i0; i <= i1; i++) {
      const x = Math.round(i * COLW - scroll);
      const t = colTop[i];
      const b = colBot[i];
      const s1 = (i * 7919) % 97;
      const s2 = (i * 104729) % 89;
      px(x - 1, 0, COLW + 2, t, "#0e2f45");
      px(x - 1, 0, COLW + 2, Math.round(t * 0.55), "#123a52");
      px(x - 1, t - 8, COLW + 2, 3, "#26688f");
      px(x - 1, t - 5, COLW + 2, 5, "#1d5578");
      px(x - 1, b, COLW + 2, H - b + 1, "#0e2f45");
      px(x - 1, b + Math.round((H - b) * 0.55), COLW + 2, H - b, "#123a52");
      px(x - 1, b, COLW + 2, 5, "#1d5578");
      px(x - 1, b + 5, COLW + 2, 3, "#26688f");
      px(x + (s1 % COLW), Math.max(2, t - 12 - (s1 % 10)), 3, 3, "#1d5578");
      px(x + (s2 % COLW), Math.min(H - 4, b + 9 + (s2 % 10)), 3, 3, "#1d5578");
      px(x + ((s1 + s2) % COLW), Math.max(4, t - 22 - (s2 % 12)), 2, 2, "#26688f");
      px(x + ((s1 * 3 + s2) % COLW), Math.min(H - 6, b + 18 + (s1 % 14)), 2, 2, "#26688f");
      if (s1 % 5 === 0) {
        // pixel stalactite
        px(x + 3, t, 7, 4 + (s1 % 6), "#123a52");
        px(x + 4, t + 4, 5, 3 + (s1 % 5), "#0e2f45");
      }
      if (s2 % 5 === 0) {
        // pixel floor bump
        px(x + 4, b - 5 - (s2 % 6), 7, 5 + (s2 % 6), "#123a52");
      }
      if (s1 % 9 === 0) {
        // pixel kelp swaying from ceiling
        const h = 26 + (s1 % 5) * 8;
        for (let k = 0; k < h; k += 6) {
          const sway = Math.round(Math.sin(elapsed * 1.4 + k * 0.2 + i) * 2);
          px(x + 6 + sway, t + 2 + k, 3, 6, k % 12 === 0 ? "#1f7a4a" : "#16603c");
        }
      }
      if (s2 % 8 === 0) {
        // pixel coral bush on floor
        const cc = ["#c94f6d", "#e07a5f", "#8e4a9e"][s2 % 3];
        px(x + 5, b - 10, 3, 10, cc);
        px(x + 2, b - 8, 3, 3, cc);
        px(x + 8, b - 7, 3, 7, cc);
        px(x + 10, b - 5, 3, 5, cc);
      }
    }

    for (const f of fish) drawLabelFish(f);

    // Classic outlined fish bubbles with 1px glint
    for (const b of fishBubbles) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(180, 240, 255, 0.75)";
      ctx.lineWidth = 1;
      ctx.stroke();
      px(b.x - b.r * 0.4, b.y - b.r * 0.4, 1, 1, "#e8faff");
    }

    for (const e of enemies) drawEnemyFish(e);

    // Retro pixel target-lock brackets for locked touch/auto-aim torpedoes
    const drawnLocks = new Set();
    for (const t of torps) {
      if (t.guideMode === "lock" && t.target) {
        const alive = t.targetKind === "enemy" ? enemies.includes(t.target) : fish.includes(t.target);
        if (!alive) continue;
        if (!drawnLocks.has(t.target)) {
          drawnLocks.add(t.target);
          const lx = Math.round(t.target.x);
          const ly = Math.round(t.target.y);
          const rad = 14 + Math.round(Math.sin(elapsed * 12) * 2);
          const col = "#ffd23e";
          px(lx - rad, ly - rad, 6, 2, col);
          px(lx - rad, ly - rad, 2, 6, col);
          px(lx + rad - 6, ly - rad, 6, 2, col);
          px(lx + rad - 2, ly - rad, 2, 6, col);
          px(lx - rad, ly + rad - 2, 6, 2, col);
          px(lx - rad, ly + rad - 6, 2, 6, col);
          px(lx + rad - 6, ly + rad - 2, 6, 2, col);
          px(lx + rad - 2, ly + rad - 6, 2, 6, col);
        }
      }
    }

    // Classic pixel torpedoes
    for (const t of torps) {
      ctx.save();
      ctx.translate(Math.round(t.x), Math.round(t.y));
      ctx.rotate(Math.atan2(t.vy, t.vx));
      px(-6, -2, 10, 4, "#ffd23e");
      px(4, -1, 3, 2, "#ff8c42");
      px(-7, -1, 2, 2, "#c98a00");
      ctx.restore();
    }

    // Classic thin cyan crosshair reticle
    if (mode === "play" && (!lastPointerWasTouch || activeAimPointerId !== null)) {
      const ax = Math.round(aim.x);
      const ay = Math.round(aim.y);
      ctx.strokeStyle = "rgba(57, 232, 255, 0.85)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ax - 11, ay);
      ctx.lineTo(ax - 4, ay);
      ctx.moveTo(ax + 4, ay);
      ctx.lineTo(ax + 11, ay);
      ctx.moveTo(ax, ay - 11);
      ctx.lineTo(ax, ay - 4);
      ctx.moveTo(ax, ay + 4);
      ctx.lineTo(ax, ay + 11);
      ctx.arc(ax, ay, 9, 0, Math.PI * 2);
      ctx.stroke();
      px(ax - 1, ay - 1, 2, 2, "#ffd23e");
    }

    // Player submarine (blink while invulnerable)
    if (mode === "play" || mode === "lastchance" || mode === "life") {
      const blink = invuln > 0 && Math.floor(performance.now() / 120) % 2 === 0;
      if (!blink) drawSub(player.x, player.y);
    }

    // Classic square pixel particles
    for (const p of parts) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
      px(p.x, p.y, 3, 3, p.c);
    }
    ctx.globalAlpha = 1;

    // Retro monospace floating feedback popups
    for (const pop of popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, pop.life / 0.4));
      ctx.font = 'bold 13px "Courier New", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#02121f";
      ctx.strokeText(pop.text, Math.round(pop.x), Math.round(pop.y));
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, Math.round(pop.x), Math.round(pop.y));
      ctx.restore();
    }

    // Classic retro monospace HUD
    if (mode === "play") {
      ctx.save();
      ctx.font = '16px "Courier New", monospace';
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#d9f6ff";
      ctx.textAlign = "left";
      ctx.fillText(`Punkte: ${score}`, 12, 24);
      ctx.textAlign = "right";
      ctx.fillText(`Highscore: ${high}`, W - 12, 24);
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffd23e";
      if (prompt) ctx.fillText(`Übersetzung: ${prompt.src}`, W / 2, 24);
      ctx.textAlign = "left";

      // Classic pixel air tank gauge (bottom right)
      const gw = 90;
      const gx = W - 16 - gw;
      const gy = H - 22;
      const empty = air <= 0;
      const flash = empty && airWarn > 0 && Math.floor(performance.now() / 250) % 2 === 0;
      px(gx - 2, gy - 2, gw + 4, 14, "#0a2438");
      px(gx, gy, gw, 10, flash ? "#ff3860" : "#123a52");
      const fill = Math.max(0, Math.min(1, air / AIR_MAX));
      px(gx, gy, Math.round(gw * fill), 10, "#39e8ff");
      if (empty) px(gx, gy, gw, 10, flash ? "#ff8c42" : "#ff3860");
      px(gx + gw + 4, gy + 2, 4, 6, "#c98a00");
      ctx.font = '10px "Courier New", monospace';
      ctx.fillStyle = empty && airWarn > 0 ? "#ff3860" : "#d9f6ff";
      ctx.fillText(empty ? `Atemluft! ${Math.ceil(airWarn)}s` : "Atemluft", gx, gy - 8);
      ctx.restore();

      for (let i = 0; i < lives; i++) drawHeart(12 + i * 16, H - 22, 1.5);
    }
  }

  /* ---------- Loop ---------- */
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (active) {
      if (mode === "play") {
        update(dt);
      } else {
        for (const b of bubbles) {
          b.y -= b.spd * dt;
          if (b.y < -10) {
            b.y = H + 10;
            b.x = rnd(0, W);
          }
        }
      }
      if (bgmOn && AC) {
        if (!bgmGain) startBgm();
        let guard = 0;
        while (bgmNext < AC.currentTime + 1.0 && guard++ < 8) bgmScheduleLoop();
      }
      if (mode === "life" && lcDone) tickReveal(dt);
      draw();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return { open, close };
})();
