/* ============================================================================
   RETRO-PONG — Classic 1970s/80s CRT Arcade Vocabulary Pong Trainer
   ============================================================================ */

interface PongVocabWord {
  id: string;
  german: string;
  english: string;
  right?: number;
  wrong?: number;
  category?: string;
}

declare global {
  interface Window {
    PongGame?: {
      open: (playerName: string) => void;
      close: () => void;
    };
    savePongHighscore?: (name: string, score: number) => void;
    topPongHighscore?: () => number;
  }
}

const W = 960;
const H = 540;

const COURT_TOP = 64;
const COURT_BOTTOM = H - 18;
const COURT_H = COURT_BOTTOM - COURT_TOP;

const PLAYER_X = 48;
const PADDLE_W = 14;
const BASE_PADDLE_H = 104;

const GATE_X = 766;
const GATE_W = 178;
const GATE_GAP = 12;
const GATE_COUNT = 3;

const CPU_X = 724;
const CPU_PADDLE_W = 13;

const BALL_R = 8;

const FALLBACK_WORDS: PongVocabWord[] = [
  { id: 'pg-fb-1', german: 'der Mond', english: 'moon' },
  { id: 'pg-fb-2', german: 'der Stern', english: 'star' },
  { id: 'pg-fb-3', german: 'die Wolke', english: 'cloud' },
  { id: 'pg-fb-4', german: 'das Spiel', english: 'game' },
  { id: 'pg-fb-5', german: 'schnell', english: 'fast' },
  { id: 'pg-fb-6', german: 'langsam', english: 'slow' },
  { id: 'pg-fb-7', german: 'der Ball', english: 'ball' },
  { id: 'pg-fb-8', german: 'das Licht', english: 'light' },
  { id: 'pg-fb-9', german: 'die Zeit', english: 'time' },
  { id: 'pg-fb-10', german: 'der Punkt', english: 'point' },
  { id: 'pg-fb-11', german: 'gewinnen', english: 'win' },
  { id: 'pg-fb-12', german: 'stark', english: 'strong' },
  { id: 'pg-fb-13', german: 'hoch', english: 'high' },
  { id: 'pg-fb-14', german: 'tief', english: 'deep' },
  { id: 'pg-fb-15', german: 'das Ziel', english: 'goal' },
  { id: 'pg-fb-16', german: 'die Wand', english: 'wall' },
];

interface CrtTheme {
  name: string;
  bg: string;
  grid: string;
  primary: string;
  primaryDim: string;
  accent: string;
  cpu: string;
  ball: string;
}

const CRT_THEMES: CrtTheme[] = [
  {
    name: '1972 PHOSPHOR GRÜN',
    bg: '#050c07',
    grid: 'rgba(74, 222, 128, 0.06)',
    primary: '#4ade80',
    primaryDim: 'rgba(74, 222, 128, 0.28)',
    accent: '#fbbf24',
    cpu: '#fbbf24',
    ball: '#f0fdf4',
  },
  {
    name: '1978 BERNSTEIN CRT',
    bg: '#0e0903',
    grid: 'rgba(251, 191, 36, 0.06)',
    primary: '#fbbf24',
    primaryDim: 'rgba(251, 191, 36, 0.28)',
    accent: '#fb923c',
    cpu: '#f97316',
    ball: '#fffbeb',
  },
  {
    name: '1982 ARCADE CYAN',
    bg: '#040b11',
    grid: 'rgba(34, 211, 238, 0.06)',
    primary: '#22d3ee',
    primaryDim: 'rgba(34, 211, 238, 0.28)',
    accent: '#f472b6',
    cpu: '#f472b6',
    ball: '#ecfeff',
  },
  {
    name: '1985 PLASMA LIME',
    bg: '#080c04',
    grid: 'rgba(163, 230, 53, 0.06)',
    primary: '#a3e635',
    primaryDim: 'rgba(163, 230, 53, 0.28)',
    accent: '#facc15',
    cpu: '#f59e0b',
    ball: '#f7fee7',
  },
];

interface VocabGate {
  index: number;
  y: number;
  h: number;
  label: string;
  isCorrect: boolean;
  flashTimer: number;
  flashKind: 'none' | 'hit' | 'wrong' | 'reveal';
  pulsePhase: number;
}

interface PixelSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface ShockRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatScore {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

type PowerUpKind = 'wide' | 'slow' | 'shield' | 'double';

interface CourtPowerUp {
  x: number;
  y: number;
  vy: number;
  r: number;
  kind: PowerUpKind;
  label: string;
  color: string;
  life: number;
}

/* ---------- Authentic Retro 1970s/80s Web Audio Synth ---------- */
class PongAudio {
  ctx: AudioContext | null = null;
  muted = false;

  ensure(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  blip(freq: number, dur: number, type: OscillatorType = 'square', vol = 0.08, endFreq?: number) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  paddleHit(smash = false) {
    if (smash) {
      this.blip(520, 0.14, 'sawtooth', 0.12, 1180);
      this.blip(220, 0.12, 'square', 0.09, 90);
    } else {
      this.blip(480, 0.06, 'square', 0.08, 440);
    }
  }

  cpuHit() {
    this.blip(310, 0.06, 'square', 0.075, 290);
  }

  wallHit() {
    this.blip(220, 0.045, 'square', 0.055);
  }

  correctGate(combo: number) {
    const base = 523.25 + Math.min(combo, 6) * 32;
    this.blip(base, 0.08, 'square', 0.085);
    setTimeout(() => this.blip(base * 1.25, 0.09, 'square', 0.085), 65);
    setTimeout(() => this.blip(base * 1.5, 0.16, 'triangle', 0.1), 130);
  }

  wrongGate() {
    this.blip(185, 0.14, 'sawtooth', 0.1, 110);
    setTimeout(() => this.blip(135, 0.2, 'sawtooth', 0.09, 78), 115);
  }

  miss() {
    this.blip(210, 0.12, 'sawtooth', 0.1, 140);
    setTimeout(() => this.blip(130, 0.24, 'sawtooth', 0.1, 62), 110);
  }

  powerup() {
    this.blip(587, 0.06, 'square', 0.07);
    setTimeout(() => this.blip(784, 0.07, 'square', 0.075), 55);
    setTimeout(() => this.blip(1046, 0.12, 'square', 0.08), 110);
  }

  levelUp() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      setTimeout(() => this.blip(n, 0.11, 'square', 0.085), idx * 80);
    });
  }

  shieldBounce() {
    this.blip(660, 0.09, 'triangle', 0.09, 980);
  }
}

/* ---------- 7-Segment Retro Digit Renderer ---------- */
const SEG_MAP: Record<string, number[]> = {
  '0': [1, 1, 1, 1, 1, 1, 0],
  '1': [0, 1, 1, 0, 0, 0, 0],
  '2': [1, 1, 0, 1, 1, 0, 1],
  '3': [1, 1, 1, 1, 0, 0, 1],
  '4': [0, 1, 1, 0, 0, 1, 1],
  '5': [1, 0, 1, 1, 0, 1, 1],
  '6': [1, 0, 1, 1, 1, 1, 1],
  '7': [1, 1, 1, 0, 0, 0, 0],
  '8': [1, 1, 1, 1, 1, 1, 1],
  '9': [1, 1, 1, 1, 0, 1, 1],
};

function drawRetroNumber(
  ctx: CanvasRenderingContext2D,
  value: number,
  centerX: number,
  topY: number,
  digitW: number,
  digitH: number,
  color: string,
) {
  const str = String(Math.max(0, Math.min(99, value))).padStart(2, '0');
  const gap = Math.round(digitW * 0.35);
  const totalW = str.length * digitW + (str.length - 1) * gap;
  let startX = centerX - totalW / 2;
  const t = Math.max(4, Math.round(digitW * 0.22));
  const halfH = digitH / 2;

  ctx.fillStyle = color;
  for (const ch of str) {
    const segs = SEG_MAP[ch] || SEG_MAP['0'];
    // 0: top, 1: top-right, 2: bottom-right, 3: bottom, 4: bottom-left, 5: top-left, 6: mid
    if (segs[0]) ctx.fillRect(startX, topY, digitW, t);
    if (segs[1]) ctx.fillRect(startX + digitW - t, topY, t, halfH);
    if (segs[2]) ctx.fillRect(startX + digitW - t, topY + halfH, t, halfH);
    if (segs[3]) ctx.fillRect(startX, topY + digitH - t, digitW, t);
    if (segs[4]) ctx.fillRect(startX, topY + halfH, t, halfH);
    if (segs[5]) ctx.fillRect(startX, topY, t, halfH);
    if (segs[6]) ctx.fillRect(startX, topY + halfH - t / 2, digitW, t);
    startX += digitW + gap;
  }
}

function shuffleArr<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function normalizeAns(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:()]/g, '')
    .replace(/\s+/g, ' ');
}

function initPongGame() {
  const shell = document.getElementById('pong-shell');
  const canvas = document.getElementById('pg-canvas') as HTMLCanvasElement | null;
  if (!shell || !canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // DOM References
  const elPlayerLabel = document.getElementById('pg-player-label');
  const elBackBtn = document.getElementById('pg-back-btn');
  const elVoiceBtn = document.getElementById('pg-voice-btn');
  const elMuteBtn = document.getElementById('pg-mute-btn');
  const elPauseBtn = document.getElementById('pg-pause-btn');

  const elHud = document.getElementById('pg-hud');
  const elHudLevel = document.getElementById('pg-hud-level');
  const elHudLives = document.getElementById('pg-hud-lives');
  const elHudCombo = document.getElementById('pg-hud-combo');
  const elHudScore = document.getElementById('pg-hud-score');
  const elPromptBtn = document.getElementById('pg-prompt-btn');
  const elPromptDir = document.getElementById('pg-prompt-dir');
  const elPromptWord = document.getElementById('pg-prompt-word');
  const elBanner = document.getElementById('pg-banner');
  const elFeedback = document.getElementById('pg-feedback');
  const elPauseVeil = document.getElementById('pg-pause-veil');

  const elStartScreen = document.getElementById('pg-start');
  const elStartBest = document.getElementById('pg-best-line');
  const elStartBtn = document.getElementById('pg-start-btn');
  const elStartBack = document.getElementById('pg-start-back');

  const elLcScreen = document.getElementById('pg-lastchance');
  const elLcProgress = document.getElementById('pg-lc-progress');
  const elLcWord = document.getElementById('pg-lc-word');
  const elLcForm = document.getElementById('pg-lc-form') as HTMLFormElement | null;
  const elLcInput = document.getElementById('pg-lc-input') as HTMLInputElement | null;
  const elLcHint = document.getElementById('pg-lc-hint');

  const elOverScreen = document.getElementById('pg-over');
  const elOverStats = document.getElementById('pg-over-stats');
  const elRetryBtn = document.getElementById('pg-retry-btn');
  const elOverBack = document.getElementById('pg-over-back');

  const elSmashVal = document.getElementById('pg-smash-val');
  const elSmashFill = document.getElementById('pg-smash-fill');
  const elPowerStatus = document.getElementById('pg-power-status');

  const touchBtns = Array.from(shell.querySelectorAll<HTMLButtonElement>('[data-pg-ctrl]'));

  const audio = new PongAudio();

  // State
  type Mode = 'closed' | 'start' | 'playing' | 'paused' | 'lastchance' | 'gameover';
  let mode: Mode = 'closed';
  let playerName = 'Spieler';
  let voiceEnabled = true;

  let vocabPool: PongVocabWord[] = [];
  let recentIds: string[] = [];
  let currentWord: PongVocabWord | null = null;
  let askGermanToEnglish = true;

  let score = 0;
  let lives = 5;
  const maxLives = 5;
  let level = 1;
  let solvedCount = 0;
  let wrongCount = 0;
  let combo = 0;
  let maxCombo = 0;
  let playerGoals = 0;
  let cpuGoals = 0;
  let rallyHits = 0;
  let usedLastChance = false;

  // Paddle & Ball Physics
  let playerY = COURT_TOP + COURT_H / 2;
  let playerH = BASE_PADDLE_H;
  let playerPrevY = playerY;
  let playerVy = 0;

  let cpuY = COURT_TOP + COURT_H / 2;
  let cpuH = 92;
  let cpuStunTimer = 0;
  let cpuBiasOffset = 0;

  let ballX = W / 2;
  let ballY = COURT_TOP + COURT_H / 2;
  let ballVx = -320;
  let ballVy = 90;
  let ballSpeed = 360;
  let ballIsSmash = false;
  let serveDelay = 0;
  let ballTrail: Array<{ x: number; y: number; smash: boolean }> = [];

  // Smash charge (0..100)
  let smashCharge = 100;
  let smashArmedTimer = 0;

  // Power-ups
  let activeWide = 0;
  let activeSlow = 0;
  let activeShield = 0;
  let activeDouble = 0;
  let powerupSpawnTimer = 7;
  let powerups: CourtPowerUp[] = [];

  // Gates & FX
  let gates: VocabGate[] = [];
  let sparks: PixelSpark[] = [];
  let rings: ShockRing[] = [];
  let floats: FloatScore[] = [];
  let screenShake = 0;
  let crtFlashColor = '';
  let crtFlashTimer = 0;
  let animTime = 0;
  let gateLockTimer = 0;

  // Timers
  let bannerTimer = 0;
  let feedbackTimer = 0;

  // Last Chance
  let lcWords: PongVocabWord[] = [];
  let lcIndex = 0;

  // Input
  const keys = { up: false, down: false, smash: false };
  let pointerTargetY: number | null = null;

  let rafId = 0;
  let lastFrame = 0;

  function theme(): CrtTheme {
    return CRT_THEMES[(level - 1) % CRT_THEMES.length];
  }

  function speakWord(text: string, lang: 'en-US' | 'de-DE' = 'en-US') {
    if (!voiceEnabled || !('speechSynthesis' in window) || !text) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang;
      u.rate = 0.95;
      window.speechSynthesis.speak(u);
    } catch {
      /* ignore */
    }
  }

  function speakCurrentPrompt() {
    if (!currentWord) return;
    if (askGermanToEnglish) {
      speakWord(currentWord.german, 'de-DE');
    } else {
      speakWord(currentWord.english, 'en-US');
    }
  }

  function showBanner(text: string, seconds = 2.0) {
    if (!elBanner) return;
    elBanner.textContent = text;
    elBanner.hidden = false;
    bannerTimer = seconds;
  }

  function showFeedback(text: string, isGood: boolean, seconds = 1.6) {
    if (!elFeedback) return;
    elFeedback.textContent = text;
    elFeedback.className = `dr-feedback ${isGood ? 'is-good' : 'is-bad'}`;
    elFeedback.hidden = false;
    feedbackTimer = seconds;
  }

  function loadVocab() {
    let list: PongVocabWord[] = [];
    try {
      if (typeof window.wordsForPlayer === 'function') {
        list = (window.wordsForPlayer(playerName) as PongVocabWord[]) || [];
      }
    } catch {
      list = [];
    }
    const clean = list.filter((w) => w && w.german && w.english);
    vocabPool = clean.length >= 6 ? clean : [...clean, ...FALLBACK_WORDS];
  }

  function pickWord(): PongVocabWord {
    if (vocabPool.length === 0) loadVocab();
    const candidates = vocabPool.filter((w) => !recentIds.includes(w.id));
    const pool = candidates.length >= 4 ? candidates : vocabPool;

    // Weight words that still need practice higher
    const weighted: PongVocabWord[] = [];
    for (const w of pool) {
      const weight =
        w.category === 'nochNicht' ? 4 : w.category === 'soLala' ? 2 : 1;
      for (let i = 0; i < weight; i++) weighted.push(w);
    }
    const picked = weighted[Math.floor(Math.random() * weighted.length)] || pool[0];
    recentIds.push(picked.id);
    if (recentIds.length > Math.min(10, Math.floor(vocabPool.length * 0.5))) {
      recentIds.shift();
    }
    return picked;
  }

  function pickDistractors(word: PongVocabWord, count: number, field: 'english' | 'german'): string[] {
    const correctKey = word[field].trim().toLowerCase();
    const res: string[] = [];
    for (const w of shuffleArr(vocabPool)) {
      if (res.length >= count) break;
      const val = w[field].trim();
      const k = val.toLowerCase();
      if (k !== correctKey && !res.some((r) => r.toLowerCase() === k)) {
        res.push(val);
      }
    }
    for (const fb of FALLBACK_WORDS) {
      if (res.length >= count) break;
      const val = fb[field].trim();
      const k = val.toLowerCase();
      if (k !== correctKey && !res.some((r) => r.toLowerCase() === k)) {
        res.push(val);
      }
    }
    return res;
  }

  function setupNextWord(announceVoice = true) {
    const word = pickWord();
    currentWord = word;
    askGermanToEnglish = Math.random() < 0.72;
    const answerField: 'english' | 'german' = askGermanToEnglish ? 'english' : 'german';
    const correctText = word[answerField];
    const distractors = pickDistractors(word, GATE_COUNT - 1, answerField);
    const options = shuffleArr([
      { label: correctText, isCorrect: true },
      ...distractors.map((label) => ({ label, isCorrect: false })),
    ]);

    const totalGaps = GATE_GAP * (GATE_COUNT - 1);
    const gateH = Math.floor((COURT_H - totalGaps - 8) / GATE_COUNT);
    const startY = COURT_TOP + 4;

    gates = options.map((opt, idx) => ({
      index: idx,
      y: startY + idx * (gateH + GATE_GAP),
      h: gateH,
      label: opt.label,
      isCorrect: opt.isCorrect,
      flashTimer: 0,
      flashKind: 'none',
      pulsePhase: idx * 1.1,
    }));

    if (elPromptDir && elPromptWord) {
      elPromptDir.textContent = askGermanToEnglish ? 'DE → EN' : 'EN → DE';
      elPromptWord.textContent = askGermanToEnglish ? word.german : word.english;
    }

    if (announceVoice) {
      if (askGermanToEnglish) {
        speakWord(word.german, 'de-DE');
      } else {
        speakWord(word.english, 'en-US');
      }
    }
  }

  function baseBallSpeedForLevel(): number {
    return Math.min(540, 355 + (level - 1) * 32);
  }

  function resetBall(towardPlayer = true, delay = 0.75) {
    ballX = W * 0.48;
    ballY = COURT_TOP + COURT_H * (0.3 + Math.random() * 0.4);
    ballSpeed = baseBallSpeedForLevel();
    const angle = (Math.random() - 0.5) * 0.55;
    const dir = towardPlayer ? -1 : 1;
    ballVx = Math.cos(angle) * ballSpeed * dir;
    ballVy = Math.sin(angle) * ballSpeed;
    ballIsSmash = false;
    ballTrail = [];
    serveDelay = delay;
    rallyHits = 0;
  }

  function spawnSparks(x: number, y: number, color: string, count = 18, speed = 280) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.85);
      sparks.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: 3 + Math.floor(Math.random() * 5),
        color,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
      });
    }
  }

  function spawnRing(x: number, y: number, maxR: number, color: string, duration = 0.45) {
    rings.push({ x, y, r: 10, maxR, color, life: duration, maxLife: duration });
  }

  function spawnFloat(x: number, y: number, text: string, color: string) {
    floats.push({ x, y, text, color, life: 1.15, maxLife: 1.15 });
  }

  function spawnPowerUp() {
    if (powerups.length >= 2) return;
    const roll = Math.random();
    let kind: PowerUpKind = 'wide';
    let label = '⬌ BREIT';
    let color = '#4ade80';
    if (roll < 0.28) {
      kind = 'wide';
      label = '⬌ BREIT';
      color = '#4ade80';
    } else if (roll < 0.54) {
      kind = 'slow';
      label = '❄ ZEITLUPE';
      color = '#38bdf8';
    } else if (roll < 0.8) {
      kind = 'shield';
      label = '🛡 SCHILD';
      color = '#fbbf24';
    } else {
      kind = 'double';
      label = '2× PUNKTE';
      color = '#f472b6';
    }
    powerups.push({
      x: W * 0.44 + (Math.random() - 0.5) * 90,
      y: COURT_TOP + 34,
      vy: 42 + Math.random() * 26,
      r: 19,
      kind,
      label,
      color,
      life: 14,
    });
  }

  function triggerSmash() {
    if (mode !== 'playing') return;
    if (smashCharge < 100) return;
    smashCharge = 0;
    smashArmedTimer = 0.75;
    audio.blip(740, 0.08, 'triangle', 0.08, 1080);
    spawnRing(PLAYER_X + PADDLE_W / 2, playerY, 54, '#fbbf24', 0.32);
  }

  function syncHud() {
    if (elHudLevel) elHudLevel.textContent = `LVL ${level}`;
    if (elHudLives) elHudLives.textContent = `♥ ${lives}/${maxLives}`;
    if (elHudCombo) {
      elHudCombo.textContent =
        combo >= 3 ? `🔥 ${combo}× OVERDRIVE` : `COMBO ${combo}×`;
      elHudCombo.classList.toggle('is-hot', combo >= 3);
    }
    if (elHudScore) elHudScore.textContent = String(score);

    const pct = Math.round(smashCharge);
    if (elSmashVal) {
      elSmashVal.textContent =
        smashArmedTimer > 0
          ? 'BEREIT!'
          : pct >= 100
            ? 'BEREIT [SPACE]'
            : `${pct}%`;
    }
    if (elSmashFill) {
      elSmashFill.style.width = `${pct}%`;
      elSmashFill.classList.toggle('is-ready', pct >= 100 || smashArmedTimer > 0);
    }

    if (elPowerStatus) {
      const parts: string[] = [];
      if (activeWide > 0) parts.push(`⬌ Breit ${Math.ceil(activeWide)}s`);
      if (activeSlow > 0) parts.push(`❄ Zeitlupe ${Math.ceil(activeSlow)}s`);
      if (activeShield > 0) parts.push(`🛡 Schild ${Math.ceil(activeShield)}s`);
      if (activeDouble > 0) parts.push(`2× Punkte ${Math.ceil(activeDouble)}s`);
      elPowerStatus.textContent =
        parts.length > 0
          ? parts.join(' · ')
          : 'Ziele mit Ober-/Unterkante auf das richtige Vokabel-Tor · [SPACE] Power-Smash · [R] Vorlesen';
    }
  }

  function setUiScreens() {
    if (elHud) elHud.hidden = mode === 'start' || mode === 'closed';
    if (elStartScreen) elStartScreen.hidden = mode !== 'start';
    if (elLcScreen) elLcScreen.hidden = mode !== 'lastchance';
    if (elOverScreen) elOverScreen.hidden = mode !== 'gameover';
    if (elPauseVeil) elPauseVeil.hidden = mode !== 'paused';
  }

  function startNewRun() {
    loadVocab();
    recentIds = [];
    score = 0;
    lives = maxLives;
    level = 1;
    solvedCount = 0;
    wrongCount = 0;
    combo = 0;
    maxCombo = 0;
    playerGoals = 0;
    cpuGoals = 0;
    usedLastChance = false;

    playerY = COURT_TOP + COURT_H / 2;
    playerH = BASE_PADDLE_H;
    cpuY = COURT_TOP + COURT_H / 2;
    cpuH = 90;
    cpuStunTimer = 0;

    smashCharge = 100;
    smashArmedTimer = 0;
    activeWide = 0;
    activeSlow = 0;
    activeShield = 0;
    activeDouble = 0;
    powerups = [];
    powerupSpawnTimer = 6.5;

    sparks = [];
    rings = [];
    floats = [];
    screenShake = 0;
    crtFlashTimer = 0;
    gateLockTimer = 0;

    mode = 'playing';
    setUiScreens();
    setupNextWord(true);
    resetBall(true, 0.85);
    syncHud();
    showBanner(`MATCH 1 · ${theme().name}`, 2.1);
  }

  function startLastChance() {
    usedLastChance = true;
    lcWords = [];
    for (let i = 0; i < 14 && lcWords.length < 3; i++) {
      const w = pickWord();
      if (!lcWords.some((x) => x.id === w.id)) lcWords.push(w);
    }
    lcIndex = 0;
    mode = 'lastchance';
    setUiScreens();
    renderLcWord();
    setTimeout(() => elLcInput?.focus(), 60);
  }

  function renderLcWord() {
    const w = lcWords[lcIndex];
    if (!w) return;
    if (elLcProgress) elLcProgress.textContent = `Rettungswort ${lcIndex + 1} von ${lcWords.length}`;
    if (elLcWord) elLcWord.textContent = w.german;
    if (elLcInput) elLcInput.value = '';
    if (elLcHint) {
      elLcHint.textContent = 'Drei richtige Übersetzungen schenken dir +3 Leben für das Retro-Comeback!';
    }
  }

  function finishGame() {
    mode = 'gameover';
    setUiScreens();
    if (typeof window.savePongHighscore === 'function') {
      window.savePongHighscore(playerName, score);
    }
    const best =
      typeof window.topPongHighscore === 'function'
        ? Math.max(score, window.topPongHighscore())
        : score;
    if (elOverStats) {
      elOverStats.textContent = `Punkte: ${score} · Rekord: ${best} · Gelöste Vokabeln: ${solvedCount} · Max-Combo: ${maxCombo}× · Level: ${level}`;
    }
  }

  function damagePlayer(reason: string) {
    lives = Math.max(0, lives - 1);
    combo = 0;
    screenShake = 11;
    crtFlashColor = 'rgba(239, 68, 68, 0.22)';
    crtFlashTimer = 0.25;
    showFeedback(reason, false, 1.8);
    syncHud();

    if (lives <= 0) {
      if (!usedLastChance) {
        startLastChance();
      } else {
        finishGame();
      }
    }
  }

  function onGateHit(gate: VocabGate) {
    if (gateLockTimer > 0) return;
    gateLockTimer = 0.35;

    const word = currentWord;
    if (gate.isCorrect) {
      combo++;
      if (combo > maxCombo) maxCombo = combo;
      solvedCount++;
      playerGoals++;

      const mult = Math.min(5, 1 + Math.floor(combo / 2)) * (activeDouble > 0 ? 2 : 1);
      const smashBonus = ballIsSmash ? 60 : 0;
      const pts = 120 * mult + smashBonus;
      score += pts;

      if (word && typeof window.recordAnswer === 'function') {
        window.recordAnswer(word.id, true, { name: playerName, lifeQuarters: 1, score: 0 });
      }
      if (word) {
        speakWord(word.english, 'en-US');
      }

      audio.correctGate(combo);
      gate.flashKind = 'hit';
      gate.flashTimer = 0.55;
      screenShake = ballIsSmash ? 14 : 8;
      crtFlashColor = 'rgba(74, 222, 128, 0.2)';
      crtFlashTimer = 0.22;

      const hitY = clamp(ballY, gate.y + 12, gate.y + gate.h - 12);
      spawnSparks(GATE_X, hitY, theme().primary, ballIsSmash ? 34 : 22, ballIsSmash ? 420 : 300);
      spawnSparks(GATE_X, hitY, '#fbbf24', 12, 260);
      spawnRing(GATE_X, hitY, ballIsSmash ? 115 : 80, theme().primary, 0.45);
      spawnFloat(
        GATE_X - 42,
        hitY,
        ballIsSmash ? `SMASH +${pts}` : `+${pts}`,
        '#fef08a',
      );
      showFeedback(
        word ? `✓ ${word.german} = ${word.english} (+${pts})` : `✓ Treffer (+${pts})`,
        true,
        1.5,
      );

      // Level progression every 5 solved words
      const nextLevel = 1 + Math.floor(solvedCount / 5);
      if (nextLevel > level) {
        level = nextLevel;
        score += 200;
        if (lives < maxLives) lives++;
        audio.levelUp();
        showBanner(`LEVEL ${level} · ${theme().name} (+200)`, 2.2);
      }

      // Briefly stun CPU so next rally opens smoothly
      cpuStunTimer = 0.55;
      smashCharge = Math.min(100, smashCharge + 35);

      // Bounce ball smoothly back toward player and load fresh vocabulary
      ballX = GATE_X - BALL_R - 4;
      ballSpeed = baseBallSpeedForLevel();
      const returnAngle = (Math.random() - 0.5) * 0.5;
      ballVx = -Math.cos(returnAngle) * ballSpeed;
      ballVy = Math.sin(returnAngle) * ballSpeed;
      ballIsSmash = false;

      setupNextWord(false);
      syncHud();
    } else {
      wrongCount++;
      cpuGoals++;
      audio.wrongGate();
      gate.flashKind = 'wrong';
      gate.flashTimer = 0.7;

      const rightGate = gates.find((g) => g.isCorrect);
      if (rightGate) {
        rightGate.flashKind = 'reveal';
        rightGate.flashTimer = 1.05;
      }

      if (word && typeof window.recordAnswer === 'function') {
        window.recordAnswer(word.id, false, { name: playerName, lifeQuarters: 1, score: 0 });
      }

      const hitY = clamp(ballY, gate.y + 12, gate.y + gate.h - 12);
      spawnSparks(GATE_X, hitY, '#f87171', 20, 260);
      spawnRing(GATE_X, hitY, 72, '#f87171', 0.4);
      spawnFloat(GATE_X - 45, hitY, 'FALSCH!', '#fca5a5');

      const rightText = word ? (askGermanToEnglish ? word.english : word.german) : '';
      ballX = GATE_X - BALL_R - 4;
      ballSpeed = Math.max(320, baseBallSpeedForLevel() * 0.92);
      ballVx = -ballSpeed * 0.94;
      ballVy = (Math.random() - 0.5) * 190;
      ballIsSmash = false;

      damagePlayer(rightText ? `✗ Falsch! Richtig: ${rightText}` : '✗ Falsches Tor!');
      if (mode === 'playing') {
        setupNextWord(false);
      }
    }
  }

  function update(dt: number) {
    animTime += dt;

    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0 && elBanner) elBanner.hidden = true;
    }
    if (feedbackTimer > 0) {
      feedbackTimer -= dt;
      if (feedbackTimer <= 0 && elFeedback) elFeedback.hidden = true;
    }
    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 38);
    if (crtFlashTimer > 0) crtFlashTimer = Math.max(0, crtFlashTimer - dt);
    if (gateLockTimer > 0) gateLockTimer = Math.max(0, gateLockTimer - dt);

    // Update particles even if paused slightly? Only when playing
    if (mode !== 'playing') return;

    // Power-up timers
    if (activeWide > 0) activeWide = Math.max(0, activeWide - dt);
    if (activeSlow > 0) activeSlow = Math.max(0, activeSlow - dt);
    if (activeShield > 0) activeShield = Math.max(0, activeShield - dt);
    if (activeDouble > 0) activeDouble = Math.max(0, activeDouble - dt);
    if (cpuStunTimer > 0) cpuStunTimer = Math.max(0, cpuStunTimer - dt);

    // Smash charge & armed window
    const chargeRate = combo >= 3 ? 34 : 24;
    if (smashCharge < 100 && smashArmedTimer <= 0) {
      smashCharge = Math.min(100, smashCharge + chargeRate * dt);
    }
    if (smashArmedTimer > 0) {
      smashArmedTimer = Math.max(0, smashArmedTimer - dt);
    }

    // Dynamic player paddle height
    const targetPaddleH =
      BASE_PADDLE_H + (activeWide > 0 ? 44 : 0) + (combo >= 3 ? 16 : 0);
    playerH += (targetPaddleH - playerH) * Math.min(1, dt * 10);

    // Player paddle movement (Keyboard or Pointer)
    playerPrevY = playerY;
    const keySpeed = 520;
    if (keys.up) {
      pointerTargetY = null;
      playerY -= keySpeed * dt;
    } else if (keys.down) {
      pointerTargetY = null;
      playerY += keySpeed * dt;
    } else if (pointerTargetY !== null) {
      const diff = pointerTargetY - playerY;
      playerY += diff * Math.min(1, dt * 22);
    }
    playerY = clamp(playerY, COURT_TOP + playerH / 2 + 4, COURT_BOTTOM - playerH / 2 - 4);
    playerVy = (playerY - playerPrevY) / Math.max(0.001, dt);

    if (keys.smash && smashCharge >= 100) {
      triggerSmash();
    }

    // CPU Paddle AI (beatable yet active retro opponent!)
    cpuH = Math.max(66, 92 - (level - 1) * 3);
    if (cpuStunTimer <= 0) {
      const cpuSpeed = Math.min(355, 195 + (level - 1) * 28);
      let desiredCpuY = COURT_TOP + COURT_H / 2;
      if (ballVx > 0) {
        // Track ball with slight organic offset so well-angled shots beat CPU
        desiredCpuY = ballY + cpuBiasOffset;
      } else {
        // Patrol gently near center while ball goes left
        desiredCpuY = COURT_TOP + COURT_H / 2 + Math.sin(animTime * 1.4) * 75;
      }
      const delta = desiredCpuY - cpuY;
      const step = clamp(delta, -cpuSpeed * dt, cpuSpeed * dt);
      cpuY = clamp(cpuY + step, COURT_TOP + cpuH / 2 + 6, COURT_BOTTOM - cpuH / 2 - 6);
    }

    // Spawn & update center-court power-ups
    powerupSpawnTimer -= dt;
    if (powerupSpawnTimer <= 0) {
      spawnPowerUp();
      powerupSpawnTimer = 8.5 + Math.random() * 5.5;
    }
    for (let i = powerups.length - 1; i >= 0; i--) {
      const p = powerups[i];
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.y < COURT_TOP + p.r + 8) {
        p.y = COURT_TOP + p.r + 8;
        p.vy = Math.abs(p.vy);
      } else if (p.y > COURT_BOTTOM - p.r - 8) {
        p.y = COURT_BOTTOM - p.r - 8;
        p.vy = -Math.abs(p.vy);
      }
      // Ball collects powerup
      const dx = ballX - p.x;
      const dy = ballY - p.y;
      if (dx * dx + dy * dy <= (BALL_R + p.r) * (BALL_R + p.r)) {
        audio.powerup();
        if (p.kind === 'wide') activeWide = 12;
        else if (p.kind === 'slow') activeSlow = 8;
        else if (p.kind === 'shield') activeShield = 12;
        else if (p.kind === 'double') activeDouble = 12;
        spawnSparks(p.x, p.y, p.color, 18, 220);
        spawnRing(p.x, p.y, 64, p.color, 0.35);
        spawnFloat(p.x, p.y - 12, p.label, p.color);
        powerups.splice(i, 1);
        continue;
      }
      if (p.life <= 0) powerups.splice(i, 1);
    }

    // Ball movement
    if (serveDelay > 0) {
      serveDelay = Math.max(0, serveDelay - dt);
    } else {
      const slowMult = activeSlow > 0 ? 0.68 : 1;
      const subSteps = ballIsSmash ? 3 : 2;
      const stepDt = (dt * slowMult) / subSteps;

      for (let s = 0; s < subSteps; s++) {
        ballX += ballVx * stepDt;
        ballY += ballVy * stepDt;

        // Top / Bottom walls
        if (ballY - BALL_R < COURT_TOP) {
          ballY = COURT_TOP + BALL_R;
          ballVy = Math.abs(ballVy);
          audio.wallHit();
          spawnSparks(ballX, COURT_TOP + 2, theme().primary, 7, 150);
        } else if (ballY + BALL_R > COURT_BOTTOM) {
          ballY = COURT_BOTTOM - BALL_R;
          ballVy = -Math.abs(ballVy);
          audio.wallHit();
          spawnSparks(ballX, COURT_BOTTOM - 2, theme().primary, 7, 150);
        }

        // Left Player Paddle collision
        if (
          ballVx < 0 &&
          ballX - BALL_R <= PLAYER_X + PADDLE_W &&
          ballX + BALL_R >= PLAYER_X - 6 &&
          ballY + BALL_R >= playerY - playerH / 2 - 4 &&
          ballY - BALL_R <= playerY + playerH / 2 + 4
        ) {
          const rel = clamp((ballY - playerY) / (playerH / 2), -1, 1);
          const spin = clamp(playerVy / 900, -0.22, 0.22);
          const angle = clamp(rel * 0.88 + spin, -1.02, 1.02);

          rallyHits++;
          const isSmash = smashArmedTimer > 0;
          ballIsSmash = isSmash;
          if (isSmash) {
            smashArmedTimer = 0;
            ballSpeed = Math.min(760, baseBallSpeedForLevel() * 1.48);
            screenShake = 7;
            cpuBiasOffset = (Math.random() - 0.5) * 65;
          } else {
            ballSpeed = Math.min(600, baseBallSpeedForLevel() + rallyHits * 14);
            cpuBiasOffset = (Math.random() - 0.5) * 44;
          }

          ballX = PLAYER_X + PADDLE_W + BALL_R + 1;
          ballVx = Math.cos(angle) * ballSpeed;
          ballVy = Math.sin(angle) * ballSpeed;
          audio.paddleHit(isSmash);

          spawnSparks(
            PLAYER_X + PADDLE_W,
            ballY,
            isSmash ? '#fbbf24' : theme().primary,
            isSmash ? 22 : 10,
            isSmash ? 320 : 180,
          );
          if (isSmash) {
            spawnRing(PLAYER_X + PADDLE_W, ballY, 64, '#fbbf24', 0.3);
            spawnFloat(PLAYER_X + 54, ballY - 14, 'SMASH!', '#fde047');
          }
          break;
        }

        // CPU Paddle collision
        if (
          ballVx > 0 &&
          cpuStunTimer <= 0 &&
          ballX + BALL_R >= CPU_X &&
          ballX - BALL_R <= CPU_X + CPU_PADDLE_W &&
          ballY + BALL_R >= cpuY - cpuH / 2 &&
          ballY - BALL_R <= cpuY + cpuH / 2
        ) {
          // A Power-Smash blasts right through the CPU paddle and stuns it!
          if (ballIsSmash) {
            cpuStunTimer = 0.75;
            audio.blip(180, 0.14, 'sawtooth', 0.09, 90);
            spawnSparks(CPU_X, ballY, '#fbbf24', 18, 280);
            spawnFloat(CPU_X - 24, ballY - 18, 'DURCHBRUCH!', '#fde047');
          } else {
            const rel = clamp((ballY - cpuY) / (cpuH / 2), -1, 1);
            const angle = rel * 0.78;
            ballSpeed = Math.min(580, ballSpeed * 1.03);
            ballX = CPU_X - BALL_R - 1;
            ballVx = -Math.cos(angle) * ballSpeed;
            ballVy = Math.sin(angle) * ballSpeed;
            audio.cpuHit();
            spawnSparks(CPU_X, ballY, theme().cpu, 10, 180);
            break;
          }
        }

        // Right side Vocabulary Target Gates collision
        if (ballVx > 0 && ballX + BALL_R >= GATE_X) {
          let hitGate: VocabGate | null = null;
          for (const g of gates) {
            if (ballY >= g.y - 6 && ballY <= g.y + g.h + 6) {
              hitGate = g;
              break;
            }
          }
          if (hitGate) {
            onGateHit(hitGate);
            break;
          } else {
            // Hit thin divider post between gates -> bounce cleanly
            ballX = GATE_X - BALL_R - 1;
            ballVx = -Math.abs(ballVx);
            audio.wallHit();
            spawnSparks(GATE_X, ballY, theme().accent, 8, 160);
            break;
          }
        }

        // Left wall (Shield or Miss!)
        if (ballX - BALL_R <= 12) {
          if (activeShield > 0) {
            ballX = 12 + BALL_R + 2;
            ballVx = Math.abs(ballVx);
            audio.shieldBounce();
            spawnSparks(14, ballY, '#fbbf24', 14, 220);
            spawnRing(14, ballY, 48, '#fbbf24', 0.28);
            break;
          } else {
            cpuGoals++;
            audio.miss();
            spawnSparks(16, ballY, '#f87171', 22, 260);
            damagePlayer('✗ Ball verpasst! (-1 Leben)');
            if (mode === 'playing') {
              resetBall(true, 0.9);
            }
            break;
          }
        }
      }

      // Record phosphor ball trail
      ballTrail.push({ x: ballX, y: ballY, smash: ballIsSmash });
      const maxTrail = ballIsSmash ? 18 : 11;
      while (ballTrail.length > maxTrail) ballTrail.shift();
    }

    // Update Gate Flashes
    for (const g of gates) {
      if (g.flashTimer > 0) {
        g.flashTimer = Math.max(0, g.flashTimer - dt);
        if (g.flashTimer === 0) g.flashKind = 'none';
      }
    }

    // Update Sparks, Rings, Floating Scores
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.94;
      s.vy *= 0.94;
      s.life -= dt;
      if (s.life <= 0) sparks.splice(i, 1);
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.life -= dt;
      const p = 1 - r.life / r.maxLife;
      r.r = 10 + (r.maxR - 10) * p;
      if (r.life <= 0) rings.splice(i, 1);
    }
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      f.y -= 34 * dt;
      f.life -= dt;
      if (f.life <= 0) floats.splice(i, 1);
    }

    syncHud();
  }

  function fitGateFont(text: string, maxW: number): number {
    let size = 18;
    ctx!.font = `700 ${size}px "JetBrains Mono", monospace`;
    while (size > 11 && ctx!.measureText(text).width > maxW) {
      size -= 1;
      ctx!.font = `700 ${size}px "JetBrains Mono", monospace`;
    }
    return size;
  }

  function render() {
    if (!ctx) return;
    const th = theme();

    ctx.save();
    if (screenShake > 0.4) {
      const sx = (Math.random() - 0.5) * screenShake;
      const sy = (Math.random() - 0.5) * screenShake;
      ctx.translate(sx, sy);
    }

    // 1. Deep CRT Phosphor Backdrop
    ctx.fillStyle = th.bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle phosphor glow radial
    const bgGrad = ctx.createRadialGradient(W * 0.45, H * 0.5, 40, W * 0.45, H * 0.5, W * 0.62);
    bgGrad.addColorStop(0, 'rgba(255, 255, 255, 0.025)');
    bgGrad.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle retro pixel court grid
    ctx.strokeStyle = th.grid;
    ctx.lineWidth = 1;
    for (let x = 24; x < GATE_X; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, COURT_TOP);
      ctx.lineTo(x, COURT_BOTTOM);
      ctx.stroke();
    }
    for (let y = COURT_TOP; y <= COURT_BOTTOM; y += 32) {
      ctx.beginPath();
      ctx.moveTo(12, y);
      ctx.lineTo(GATE_X, y);
      ctx.stroke();
    }

    // 2. Classic Pong Court Borders (Top & Bottom glowing rails)
    ctx.fillStyle = th.primary;
    ctx.fillRect(12, COURT_TOP - 4, W - 24, 4);
    ctx.fillRect(12, COURT_BOTTOM, W - 24, 4);

    // Shield wall if active on left side
    if (activeShield > 0) {
      const pulse = 0.55 + Math.sin(animTime * 10) * 0.3;
      ctx.fillStyle = `rgba(251, 191, 36, ${pulse.toFixed(2)})`;
      ctx.fillRect(10, COURT_TOP, 5, COURT_H);
    } else {
      ctx.fillStyle = th.primaryDim;
      ctx.fillRect(12, COURT_TOP, 2, COURT_H);
    }

    // 3. Classic Dashed Center Net
    const netX = Math.round(W * 0.415);
    ctx.fillStyle = th.primaryDim;
    for (let y = COURT_TOP + 8; y < COURT_BOTTOM - 8; y += 22) {
      ctx.fillRect(netX - 2, y, 5, 12);
    }

    // 4. Classic 7-Segment Background Score Digits (Player vs CPU)
    drawRetroNumber(ctx, playerGoals, netX - 88, COURT_TOP + 22, 24, 46, 'rgba(255,255,255,0.11)');
    drawRetroNumber(ctx, cpuGoals, netX + 88, COURT_TOP + 22, 24, 46, 'rgba(255,255,255,0.11)');

    // 5. Aim Preview Guide (subtle dotted line when ball approaches player)
    if (mode === 'playing' && ballVx < 0 && serveDelay <= 0) {
      const rel = clamp((ballY - playerY) / (playerH / 2), -1, 1);
      const previewAngle = clamp(rel * 0.88, -1.0, 1.0);
      ctx.save();
      ctx.strokeStyle = smashArmedTimer > 0 ? 'rgba(251, 191, 36, 0.45)' : th.primaryDim;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      ctx.moveTo(PLAYER_X + PADDLE_W + 6, playerY);
      ctx.lineTo(
        PLAYER_X + PADDLE_W + 6 + Math.cos(previewAngle) * 210,
        clamp(playerY + Math.sin(previewAngle) * 210, COURT_TOP + 8, COURT_BOTTOM - 8),
      );
      ctx.stroke();
      ctx.restore();
    }

    // 6. Vocabulary Target Gates on the Right Side
    for (const g of gates) {
      const isHit = g.flashKind === 'hit';
      const isWrong = g.flashKind === 'wrong';
      const isReveal = g.flashKind === 'reveal';

      let borderColor = th.primary;
      let bgFill = 'rgba(10, 22, 14, 0.86)';
      let textColor = '#f8fafc';

      if (isHit) {
        borderColor = '#4ade80';
        bgFill = 'rgba(22, 163, 74, 0.45)';
        textColor = '#fef08a';
      } else if (isWrong) {
        borderColor = '#ef4444';
        bgFill = 'rgba(185, 28, 28, 0.45)';
        textColor = '#fecaca';
      } else if (isReveal) {
        borderColor = '#fde047';
        bgFill = 'rgba(202, 138, 4, 0.42)';
        textColor = '#fef9c3';
      } else {
        // Subtle CRT color tint per theme
        bgFill = 'rgba(12, 20, 16, 0.88)';
      }

      // Gate outer glow
      ctx.save();
      ctx.shadowColor = borderColor;
      ctx.shadowBlur = isHit || isReveal ? 18 : 8;
      ctx.fillStyle = bgFill;
      ctx.fillRect(GATE_X, g.y, GATE_W, g.h);

      // Left energy bumper bar (the impact surface!)
      ctx.fillStyle = borderColor;
      ctx.fillRect(GATE_X, g.y, 7, g.h);

      // Crisp pixel frame
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(GATE_X + 1, g.y + 1, GATE_W - 2, g.h - 2);
      ctx.restore();

      // Corner retro pixel ticks
      ctx.fillStyle = borderColor;
      ctx.fillRect(GATE_X + GATE_W - 8, g.y + 4, 4, 4);
      ctx.fillRect(GATE_X + GATE_W - 8, g.y + g.h - 8, 4, 4);

      // Lane indicator (A / B / C)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`TOR ${g.index + 1}`, GATE_X + 14, g.y + 8);

      // Vocabulary Answer Text (auto-fitted, high contrast)
      const fontSize = fitGateFont(g.label, GATE_W - 26);
      ctx.fillStyle = textColor;
      ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(g.label, GATE_X + 4 + (GATE_W - 4) / 2, g.y + g.h / 2 + 4);
    }

    // 7. Center-Court Power-Ups
    for (const p of powerups) {
      const bob = Math.sin(animTime * 6 + p.y * 0.05) * 3;
      ctx.save();
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 14;
      ctx.fillStyle = 'rgba(8, 14, 12, 0.92)';
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.fillRect(p.x - 34, p.y - 14 + bob, 68, 28);
      ctx.strokeRect(p.x - 34, p.y - 14 + bob, 68, 28);
      ctx.fillStyle = p.color;
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.label, p.x, p.y + bob + 1);
      ctx.restore();
    }

    // 8. Left Player Paddle (glowing segmented retro paddle)
    ctx.save();
    const paddleColor =
      smashArmedTimer > 0
        ? '#fbbf24'
        : combo >= 3
          ? '#a3e635'
          : th.primary;
    ctx.shadowColor = paddleColor;
    ctx.shadowBlur = smashArmedTimer > 0 ? 22 : 12;
    ctx.fillStyle = paddleColor;
    ctx.fillRect(PLAYER_X, playerY - playerH / 2, PADDLE_W, playerH);
    // Inner bright core
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(PLAYER_X + 4, playerY - playerH / 2 + 6, 4, playerH - 12);
    // Top & bottom edge aim notches
    ctx.fillStyle = th.accent;
    ctx.fillRect(PLAYER_X, playerY - playerH / 2, PADDLE_W, 5);
    ctx.fillRect(PLAYER_X, playerY + playerH / 2 - 5, PADDLE_W, 5);
    ctx.restore();

    // 9. Right CPU Paddle
    ctx.save();
    const cpuColor = cpuStunTimer > 0 ? '#64748b' : th.cpu;
    ctx.shadowColor = cpuColor;
    ctx.shadowBlur = cpuStunTimer > 0 ? 4 : 12;
    ctx.fillStyle = cpuColor;
    if (cpuStunTimer <= 0 || Math.floor(animTime * 20) % 2 === 0) {
      ctx.fillRect(CPU_X, cpuY - cpuH / 2, CPU_PADDLE_W, cpuH);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(CPU_X + 4, cpuY - cpuH / 2 + 5, 3, cpuH - 10);
    }
    ctx.restore();

    // 10. Ball Phosphor Trail & Classic Square Arcade Ball
    for (let i = 0; i < ballTrail.length; i++) {
      const tr = ballTrail[i];
      const alpha = ((i + 1) / ballTrail.length) * (tr.smash ? 0.65 : 0.38);
      const sz = BALL_R * (0.45 + 0.55 * ((i + 1) / ballTrail.length));
      ctx.fillStyle = tr.smash
        ? `rgba(251, 191, 36, ${alpha.toFixed(2)})`
        : `rgba(74, 222, 128, ${alpha.toFixed(2)})`;
      ctx.fillRect(tr.x - sz, tr.y - sz, sz * 2, sz * 2);
    }

    ctx.save();
    ctx.shadowColor = ballIsSmash ? '#fbbf24' : th.primary;
    ctx.shadowBlur = ballIsSmash ? 22 : 14;
    ctx.fillStyle = ballIsSmash ? '#fef08a' : th.ball;
    ctx.fillRect(ballX - BALL_R, ballY - BALL_R, BALL_R * 2, BALL_R * 2);
    ctx.restore();

    if (serveDelay > 0 && mode === 'playing') {
      const pulse = 1 + Math.sin(animTime * 16) * 0.2;
      ctx.strokeStyle = th.accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(
        ballX - BALL_R * 1.9 * pulse,
        ballY - BALL_R * 1.9 * pulse,
        BALL_R * 3.8 * pulse,
        BALL_R * 3.8 * pulse,
      );
    }

    // 11. Shockwave Rings & Pixel Sparks
    for (const r of rings) {
      const alpha = Math.max(0, r.life / r.maxLife);
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = alpha * 0.75;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    for (const s of sparks) {
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
    }
    ctx.globalAlpha = 1;

    // 12. Floating Arcade Score Texts
    for (const f of floats) {
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.fillStyle = f.color;
      ctx.font = '700 16px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;

    // 13. CRT Flash Overlay
    if (crtFlashTimer > 0 && crtFlashColor) {
      ctx.fillStyle = crtFlashColor;
      ctx.fillRect(0, 0, W, H);
    }

    // 14. Authentic Subtle CRT Scanlines & Edge Vignette
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    for (let y = 0; y < H; y += 3) {
      ctx.fillRect(0, y, W, 1);
    }

    ctx.restore();
  }

  function loop(now: number) {
    if (mode === 'closed') return;
    const dt = Math.min(0.04, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    update(dt);
    render();
    rafId = requestAnimationFrame(loop);
  }

  /* ---------- Event Wiring ---------- */
  function open(name: string) {
    playerName = name || 'Spieler';
    if (elPlayerLabel) elPlayerLabel.textContent = `Spieler: ${playerName}`;
    document.body.classList.add('pg-playing');
    loadVocab();

    const best =
      typeof window.topPongHighscore === 'function' ? window.topPongHighscore() : 0;
    if (elStartBest) {
      elStartBest.textContent = best > 0 ? `Bester Rekord: ${best} Punkte` : '';
    }

    mode = 'start';
    setUiScreens();
    setupNextWord(false);
    resetBall(true, 1.0);
    syncHud();

    lastFrame = performance.now();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function close() {
    mode = 'closed';
    cancelAnimationFrame(rafId);
    document.body.classList.remove('pg-playing');
    keys.up = false;
    keys.down = false;
    keys.smash = false;
    pointerTargetY = null;
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        /* ignore */
      }
    }
    if (typeof window.showMenu === 'function') window.showMenu();
  }

  elStartBtn?.addEventListener('click', () => {
    audio.ensure();
    startNewRun();
  });
  elRetryBtn?.addEventListener('click', () => {
    audio.ensure();
    startNewRun();
  });
  elBackBtn?.addEventListener('click', close);
  elStartBack?.addEventListener('click', close);
  elOverBack?.addEventListener('click', close);

  elVoiceBtn?.addEventListener('click', () => {
    voiceEnabled = !voiceEnabled;
    elVoiceBtn.setAttribute('aria-pressed', String(voiceEnabled));
    elVoiceBtn.textContent = voiceEnabled ? '🗣 Stimme: An' : '🔇 Stimme: Aus';
  });

  elMuteBtn?.addEventListener('click', () => {
    audio.muted = !audio.muted;
    elMuteBtn.setAttribute('aria-pressed', String(audio.muted));
    elMuteBtn.textContent = audio.muted ? '🔇 Stumm' : '🔊 Ton';
  });

  elPauseBtn?.addEventListener('click', () => {
    if (mode === 'playing') {
      mode = 'paused';
      setUiScreens();
    } else if (mode === 'paused') {
      mode = 'playing';
      lastFrame = performance.now();
      setUiScreens();
    }
  });

  elPromptBtn?.addEventListener('click', () => {
    speakCurrentPrompt();
  });

  // Last Chance form submit
  elLcForm?.addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (mode !== 'lastchance' || !elLcInput) return;
    const w = lcWords[lcIndex];
    if (!w) return;
    const entered = normalizeAns(elLcInput.value);
    const expected = normalizeAns(w.english);
    const ok = entered.length > 0 && entered === expected;
    if (typeof window.recordAnswer === 'function') {
      window.recordAnswer(w.id, ok, { name: playerName, lifeQuarters: 1, score: 0 });
    }
    if (ok) {
      audio.correctGate(2);
      lcIndex++;
      if (lcIndex >= lcWords.length) {
        lives = 3;
        mode = 'playing';
        setUiScreens();
        setupNextWord(true);
        resetBall(true, 1.0);
        syncHud();
        showBanner('RETRO-COMEBACK! +3 LEBEN', 2.0);
      } else {
        renderLcWord();
      }
    } else {
      audio.wrongGate();
      if (elLcHint) elLcHint.textContent = `Leider falsch – richtig war „${w.english}“.`;
      setTimeout(() => {
        if (mode === 'lastchance') finishGame();
      }, 950);
    }
  });

  // Mouse / Touch direct paddle tracking on canvas
  function updatePointer(clientY: number) {
    if (!canvas || mode !== 'playing') return;
    const rect = canvas.getBoundingClientRect();
    if (rect.height <= 0) return;
    const relY = ((clientY - rect.top) / rect.height) * H;
    pointerTargetY = clamp(relY, COURT_TOP + 20, COURT_BOTTOM - 20);
  }

  canvas.addEventListener('pointermove', (ev) => {
    if (ev.pointerType === 'mouse' || ev.buttons > 0) {
      updatePointer(ev.clientY);
    }
  });
  canvas.addEventListener('pointerdown', (ev) => {
    audio.ensure();
    updatePointer(ev.clientY);
  });

  // Touch buttons below canvas
  for (const btn of touchBtns) {
    const ctrl = btn.dataset.pgCtrl;
    const setCtrl = (down: boolean) => {
      if (ctrl === 'up') keys.up = down;
      if (ctrl === 'down') keys.down = down;
      if (ctrl === 'smash') {
        keys.smash = down;
        if (down) triggerSmash();
      }
      btn.classList.toggle('is-pressed', down);
    };
    btn.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      audio.ensure();
      setCtrl(true);
    });
    btn.addEventListener('pointerup', () => setCtrl(false));
    btn.addEventListener('pointercancel', () => setCtrl(false));
    btn.addEventListener('pointerleave', () => setCtrl(false));
  }

  // Keyboard controls
  window.addEventListener('keydown', (ev) => {
    if (mode === 'closed' || mode === 'lastchance') return;
    if (ev.code === 'ArrowUp' || ev.code === 'KeyW') {
      keys.up = true;
      if (mode === 'playing') ev.preventDefault();
    } else if (ev.code === 'ArrowDown' || ev.code === 'KeyS') {
      keys.down = true;
      if (mode === 'playing') ev.preventDefault();
    } else if (ev.code === 'Space' || ev.code === 'ShiftLeft' || ev.code === 'ShiftRight') {
      if (mode === 'playing') {
        ev.preventDefault();
        keys.smash = true;
        triggerSmash();
      }
    } else if (ev.code === 'KeyR' && mode === 'playing') {
      speakCurrentPrompt();
    } else if (ev.code === 'KeyP' && (mode === 'playing' || mode === 'paused')) {
      mode = mode === 'playing' ? 'paused' : 'playing';
      if (mode === 'playing') lastFrame = performance.now();
      setUiScreens();
    }
  });

  window.addEventListener('keyup', (ev) => {
    if (ev.code === 'ArrowUp' || ev.code === 'KeyW') keys.up = false;
    else if (ev.code === 'ArrowDown' || ev.code === 'KeyS') keys.down = false;
    else if (ev.code === 'Space' || ev.code === 'ShiftLeft' || ev.code === 'ShiftRight') {
      keys.smash = false;
    }
  });

  window.PongGame = { open, close };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPongGame);
} else {
  initPongGame();
}

export {};
