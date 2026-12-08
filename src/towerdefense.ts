/* ============================================================================
   WORTBURG DEFENSE — Fantasy Vocabulary Tower Defense Game
   ============================================================================ */

interface TdVocabWord {
  id: string;
  german: string;
  english: string;
  right?: number;
  wrong?: number;
  category?: string;
}

declare global {
  interface Window {
    TowerGame?: {
      open: (playerName: string) => void;
      close: () => void;
    };
    saveTowerHighscore?: (name: string, score: number) => void;
    topTowerHighscore?: () => number;
  }
}

const TD_W = 960;
const TD_H = 540;

const FALLBACK_WORDS: TdVocabWord[] = [
  { id: 'td-fb-1', german: 'der Turm', english: 'tower' },
  { id: 'td-fb-2', german: 'die Burg', english: 'castle' },
  { id: 'td-fb-3', german: 'der Pfeil', english: 'arrow' },
  { id: 'td-fb-4', german: 'der Bogen', english: 'bow' },
  { id: 'td-fb-5', german: 'der Schild', english: 'shield' },
  { id: 'td-fb-6', german: 'das Schwert', english: 'sword' },
  { id: 'td-fb-7', german: 'der Ritter', english: 'knight' },
  { id: 'td-fb-8', german: 'der König', english: 'king' },
  { id: 'td-fb-9', german: 'die Brücke', english: 'bridge' },
  { id: 'td-fb-10', german: 'der Fluss', english: 'river' },
  { id: 'td-fb-11', german: 'der Stein', english: 'stone' },
  { id: 'td-fb-12', german: 'das Gold', english: 'gold' },
  { id: 'td-fb-13', german: 'das Eis', english: 'ice' },
  { id: 'td-fb-14', german: 'das Feuer', english: 'fire' },
  { id: 'td-fb-15', german: 'der Blitz', english: 'lightning' },
  { id: 'td-fb-16', german: 'der Sieg', english: 'victory' },
];

type TowerType = 'archer' | 'frost' | 'cannon' | 'rune';

interface TowerConfig {
  type: TowerType;
  name: string;
  icon: string;
  cost: number;
  range: number;
  damage: number;
  fireRate: number; // shots per second
  color: string;
  accent: string;
  desc: string;
}

const TOWER_DEFS: Record<TowerType, TowerConfig> = {
  archer: {
    type: 'archer',
    name: 'Bogenturm',
    icon: '🏹',
    cost: 50,
    range: 162,
    damage: 18,
    fireRate: 1.55,
    color: '#d97706',
    accent: '#fef08a',
    desc: 'Schnelle Pfeile · Große Reichweite',
  },
  frost: {
    type: 'frost',
    name: 'Eisturm',
    icon: '❄',
    cost: 75,
    range: 142,
    damage: 14,
    fireRate: 1.15,
    color: '#0284c7',
    accent: '#bae6fd',
    desc: 'Verlangsamt Gegner um 48%',
  },
  cannon: {
    type: 'cannon',
    name: 'Kanone',
    icon: '💣',
    cost: 100,
    range: 148,
    damage: 42,
    fireRate: 0.62,
    color: '#dc2626',
    accent: '#fdba74',
    desc: 'Starker Flächenschaden (Splash)',
  },
  rune: {
    type: 'rune',
    name: 'Runenturm',
    icon: '⚡',
    cost: 130,
    range: 168,
    damage: 28,
    fireRate: 1.05,
    color: '#7c3aed',
    accent: '#ddd6fe',
    desc: 'Kettenblitz trifft bis zu 3 Gegner',
  },
};

// Winding Cobblestone Path from Left Spawn to Right Castle Gate
const PATH_POINTS: Array<{ x: number; y: number }> = [
  { x: -24, y: 120 },
  { x: 175, y: 120 },
  { x: 175, y: 408 },
  { x: 405, y: 408 },
  { x: 405, y: 132 },
  { x: 640, y: 132 },
  { x: 640, y: 382 },
  { x: 874, y: 382 },
];

// 10 Strategic Build Pads placed neatly along road bends
const BUILD_PADS: Array<{ id: number; x: number; y: number }> = [
  { id: 0, x: 96, y: 205 },
  { id: 1, x: 266, y: 182 },
  { id: 2, x: 290, y: 326 },
  { id: 3, x: 105, y: 472 },
  { id: 4, x: 492, y: 215 },
  { id: 5, x: 525, y: 348 },
  { id: 6, x: 318, y: 84 },
  { id: 7, x: 528, y: 66 },
  { id: 8, x: 734, y: 208 },
  { id: 9, x: 745, y: 308 },
];

interface PlacedTower {
  padId: number;
  type: TowerType;
  x: number;
  y: number;
  level: number; // 1..3
  cooldown: number;
  angle: number;
  fireFlash: number;
  totalSpent: number;
}

type EnemyKind = 'goblin' | 'wolf' | 'knight' | 'ogre' | 'boss';

interface TdEnemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  pathIndex: number;
  progress: number;
  hp: number;
  maxHp: number;
  speed: number;
  radius: number;
  rewardGold: number;
  rewardScore: number;
  castleDamage: number;
  slowTimer: number;
  freezeTimer: number;
  hitFlash: number;
  bob: number;
}

interface TdProjectile {
  x: number;
  y: number;
  tx: number;
  ty: number;
  targetId: number;
  speed: number;
  damage: number;
  type: TowerType;
  splash: number;
  color: string;
}

interface LightningBolt {
  points: Array<{ x: number; y: number }>;
  life: number;
  maxLife: number;
  color: string;
}

interface TdParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
}

interface TdFloat {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

/* ---------- Audio Synth ---------- */
class TdAudio {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensure(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(f1: number, f2: number, dur: number, type: OscillatorType, vol: number, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f1, now);
    if (f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(25, f2), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  public build() {
    this.tone(330, 520, 0.12, 'triangle', 0.1);
    this.tone(520, 660, 0.12, 'sine', 0.09, 0.06);
  }
  public shoot(t: TowerType) {
    if (t === 'archer') this.tone(680, 340, 0.06, 'triangle', 0.045);
    else if (t === 'frost') this.tone(920, 560, 0.09, 'sine', 0.05);
    else if (t === 'cannon') this.tone(180, 62, 0.16, 'sawtooth', 0.085);
    else this.tone(1100, 420, 0.09, 'square', 0.045);
  }
  public answerGood() {
    this.tone(523.25, 659.25, 0.1, 'triangle', 0.11);
    this.tone(659.25, 987.77, 0.16, 'sine', 0.11, 0.07);
  }
  public answerBad() {
    this.tone(210, 95, 0.24, 'sawtooth', 0.11);
  }
  public castleHit() {
    this.tone(145, 55, 0.26, 'sawtooth', 0.14);
  }
  public spell() {
    this.tone(760, 260, 0.28, 'triangle', 0.12);
    this.tone(420, 880, 0.24, 'sine', 0.09, 0.06);
  }
  public waveClear() {
    [440, 554.37, 659.25].forEach((f, i) => this.tone(f, f * 1.02, 0.2, 'triangle', 0.1, i * 0.08));
  }
}

/* ---------- Normalization ---------- */
function normAns(raw: string): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/^(to|a|an|the|der|die|das|ein|eine)\s+/i, '')
    .replace(/[.,!?;:()'"`´’-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesAns(input: string, target: string): boolean {
  const n = normAns(input);
  if (!n) return false;
  const parts = String(target || '')
    .split(/[\/,;]+/)
    .map((p) => normAns(p))
    .filter(Boolean);
  if (parts.includes(n)) return true;
  const raw = String(target || '')
    .split(/[\/,;]+/)
    .map((p) => p.trim().toLowerCase().replace(/\s+/g, ' '));
  return raw.includes(input.trim().toLowerCase().replace(/\s+/g, ' '));
}

function shuffleList<T>(arr: T[]): T[] {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/* ============================================================================
   MAIN TOWER DEFENSE CONTROLLER
   ============================================================================ */
function initTowerDefense() {
  const shell = document.getElementById('td-shell');
  const canvas = document.getElementById('td-canvas') as HTMLCanvasElement | null;
  if (!shell || !canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // DOM References
  const elPlayerLabel = document.getElementById('td-player-label');
  const elBackBtn = document.getElementById('td-back-btn');
  const elVoiceBtn = document.getElementById('td-voice-btn');
  const elMuteBtn = document.getElementById('td-mute-btn');
  const elSpeedBtn = document.getElementById('td-speed-btn');
  const elPauseBtn = document.getElementById('td-pause-btn');

  const elHud = document.getElementById('td-hud');
  const elHudWave = document.getElementById('td-hud-wave');
  const elHudLives = document.getElementById('td-hud-lives');
  const elHudGold = document.getElementById('td-hud-gold');
  const elHudMana = document.getElementById('td-hud-mana');
  const elHudScore = document.getElementById('td-hud-score');
  const elBanner = document.getElementById('td-banner');
  const elFeedback = document.getElementById('td-feedback');
  const elPauseVeil = document.getElementById('td-pause-veil');
  const elNextWaveBtn = document.getElementById('td-next-wave-btn') as HTMLButtonElement | null;

  // Build & Upgrade Toolbar
  const towerTypeBtns = Array.from(shell.querySelectorAll<HTMLButtonElement>('[data-td-tower]'));
  const elSelectedInfo = document.getElementById('td-selected-info');
  const elUpgradeBtn = document.getElementById('td-upgrade-btn') as HTMLButtonElement | null;
  const elSellBtn = document.getElementById('td-sell-btn') as HTMLButtonElement | null;

  // Spells
  const elSpellFire = document.getElementById('td-spell-fire') as HTMLButtonElement | null;
  const elSpellIce = document.getElementById('td-spell-ice') as HTMLButtonElement | null;
  const elSpellHeal = document.getElementById('td-spell-heal') as HTMLButtonElement | null;

  // Inline Vocabulary Forge (Always Playable!)
  const elQuizDir = document.getElementById('td-quiz-dir');
  const elQuizWordBtn = document.getElementById('td-quiz-word');
  const elQuizCombo = document.getElementById('td-quiz-combo');
  const elQuizBtns = [
    document.getElementById('td-ans-0') as HTMLButtonElement | null,
    document.getElementById('td-ans-1') as HTMLButtonElement | null,
    document.getElementById('td-ans-2') as HTMLButtonElement | null,
    document.getElementById('td-ans-3') as HTMLButtonElement | null,
  ];

  // Screens
  const elStartScreen = document.getElementById('td-start');
  const elBestLine = document.getElementById('td-best-line');
  const elStartBtn = document.getElementById('td-start-btn');
  const elStartBack = document.getElementById('td-start-back');

  const elLcScreen = document.getElementById('td-lastchance');
  const elLcProgress = document.getElementById('td-lc-progress');
  const elLcWord = document.getElementById('td-lc-word');
  const elLcForm = document.getElementById('td-lc-form') as HTMLFormElement | null;
  const elLcInput = document.getElementById('td-lc-input') as HTMLInputElement | null;
  const elLcHint = document.getElementById('td-lc-hint');

  const elOverScreen = document.getElementById('td-over');
  const elOverStats = document.getElementById('td-over-stats');
  const elRetryBtn = document.getElementById('td-retry-btn');
  const elOverBack = document.getElementById('td-over-back');

  const audio = new TdAudio();

  // State
  let isOpen = false;
  let phase: 'start' | 'playing' | 'lastchance' | 'gameover' = 'start';
  let paused = false;
  let voiceEnabled = true;
  let speedMult = 1;
  let playerName = 'Spieler';

  let score = 0;
  let gold = 140;
  let mana = 35;
  const maxMana = 100;
  let lives = 10;
  const maxLives = 10;
  let wave = 1;
  let totalCorrect = 0;
  let totalWrong = 0;
  let quizCombo = 0;
  let bestCombo = 0;
  let enemiesKilled = 0;
  let overdriveTimer = 0;
  let enemySurgeTimer = 0;
  let quizLockTimer = 0;
  let lastChanceUsed = false;

  let selectedBuildType: TowerType = 'archer';
  let selectedPadId: number | null = null;
  let hoveredPadId: number | null = null;

  let towers: PlacedTower[] = [];
  let enemies: TdEnemy[] = [];
  let projectiles: TdProjectile[] = [];
  let bolts: LightningBolt[] = [];
  let particles: TdParticle[] = [];
  let floats: TdFloat[] = [];

  // Wave Spawner Queue
  let spawnQueue: EnemyKind[] = [];
  let spawnTimer = 0;
  let waveIntermission = 0;
  let nextEnemyId = 1;

  // Vocabulary State
  let vocabPool: TdVocabWord[] = [];
  let recentIds: string[] = [];
  let currentWord: TdVocabWord | null = null;
  let askGermanToEnglish = true;
  let currentChoices: Array<{ label: string; isCorrect: boolean }> = [];

  // Last Chance
  let lcWords: TdVocabWord[] = [];
  let lcIndex = 0;

  // Visual FX
  let screenShake = 0;
  let damageFlash = 0;
  let bannerTimer: number | null = null;
  let feedbackTimer: number | null = null;
  let rafId = 0;
  let lastTs = 0;

  // Precomputed scenic trees & bushes (outside path & pads)
  const sceneryTrees: Array<{ x: number; y: number; r: number }> = [
    { x: 52, y: 48, r: 22 },
    { x: 112, y: 42, r: 17 },
    { x: 245, y: 44, r: 20 },
    { x: 438, y: 48, r: 19 },
    { x: 648, y: 44, r: 23 },
    { x: 758, y: 54, r: 21 },
    { x: 850, y: 66, r: 24 },
    { x: 912, y: 120, r: 22 },
    { x: 892, y: 224, r: 18 },
    { x: 58, y: 318, r: 24 },
    { x: 44, y: 416, r: 20 },
    { x: 280, y: 498, r: 21 },
    { x: 482, y: 494, r: 22 },
    { x: 595, y: 492, r: 19 },
    { x: 790, y: 490, r: 22 },
    { x: 890, y: 488, r: 20 },
  ];

  /* ---------- Speech & Banners ---------- */
  function speakEnglish(text: string) {
    if (!voiceEnabled || !text || typeof window.speechSynthesis === 'undefined') return;
    try {
      window.speechSynthesis.cancel();
      const first = text.split(/[\/,;]+/)[0].trim();
      const u = new SpeechSynthesisUtterance(first);
      u.lang = 'en-US';
      u.rate = 0.96;
      window.speechSynthesis.speak(u);
    } catch {
      // ignore
    }
  }

  function showBanner(text: string, ms = 1700) {
    if (!elBanner) return;
    elBanner.textContent = text;
    elBanner.hidden = false;
    if (bannerTimer) window.clearTimeout(bannerTimer);
    bannerTimer = window.setTimeout(() => {
      if (elBanner) elBanner.hidden = true;
    }, ms);
  }

  function showFeedback(text: string, tone: 'good' | 'bad' | 'info' = 'info', ms = 1700) {
    if (!elFeedback) return;
    elFeedback.textContent = text;
    elFeedback.className = `dr-feedback is-${tone}`;
    elFeedback.hidden = false;
    if (feedbackTimer) window.clearTimeout(feedbackTimer);
    feedbackTimer = window.setTimeout(() => {
      if (elFeedback) elFeedback.hidden = true;
    }, ms);
  }

  function spawnBurst(x: number, y: number, count: number, colors: string[], maxSpd = 170) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * maxSpd;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2.5 + Math.random() * 4.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 0.4 + Math.random() * 0.25,
        maxLife: 0.65,
      });
    }
  }

  function addFloat(x: number, y: number, text: string, color: string) {
    floats.push({ x, y, vy: -36, text, color, life: 1.0, maxLife: 1.0 });
  }

  /* ---------- Vocabulary Engine ---------- */
  function loadVocab() {
    let list: TdVocabWord[] = [];
    if (typeof window.wordsForPlayer === 'function') {
      try {
        list = (window.wordsForPlayer(playerName) as TdVocabWord[]) || [];
      } catch {
        list = [];
      }
    }
    const clean = list.filter((w) => w && w.german && w.english);
    vocabPool = clean.length >= 6 ? clean : [...clean, ...FALLBACK_WORDS];
  }

  function pickNextWord(): TdVocabWord {
    if (vocabPool.length === 0) loadVocab();
    const candidates = vocabPool.filter((w) => !recentIds.includes(w.id));
    const pool = candidates.length >= 4 ? candidates : vocabPool;

    let total = 0;
    const weights = pool.map((w) => {
      const cat = typeof window.wordCategory === 'function' ? window.wordCategory(w) : 'soLala';
      const weight = cat === 'nochNicht' ? 6 : cat === 'soLala' ? 3 : 1;
      total += weight;
      return weight;
    });
    let r = Math.random() * total;
    let chosen = pool[0];
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        chosen = pool[i];
        break;
      }
    }
    recentIds.push(chosen.id);
    if (recentIds.length > Math.min(10, Math.floor(vocabPool.length * 0.5))) {
      recentIds.shift();
    }
    return chosen;
  }

  function pickDistractors(word: TdVocabWord, count: number, field: 'english' | 'german'): string[] {
    const seen = new Set<string>([normAns(word[field])]);
    const out: string[] = [];
    for (const w of shuffleList(vocabPool)) {
      if (w.id === word.id) continue;
      const val = w[field].trim();
      const n = normAns(val);
      if (!n || seen.has(n)) continue;
      seen.add(n);
      out.push(val);
      if (out.length >= count) break;
    }
    for (const fb of FALLBACK_WORDS) {
      if (out.length >= count) break;
      const val = fb[field];
      const n = normAns(val);
      if (!seen.has(n)) {
        seen.add(n);
        out.push(val);
      }
    }
    return out;
  }

  function nextVocabQuestion() {
    const word = pickNextWord();
    currentWord = word;
    askGermanToEnglish = Math.random() < 0.65;
    const field = askGermanToEnglish ? 'english' : 'german';
    const dist = pickDistractors(word, 3, field);
    currentChoices = shuffleList([
      { label: word[field].trim(), isCorrect: true },
      ...dist.map((label) => ({ label, isCorrect: false })),
    ]);

    if (!askGermanToEnglish) {
      speakEnglish(word.english);
    }
    renderQuizUi();
  }

  function renderQuizUi() {
    if (!currentWord) return;
    if (elQuizDir) {
      elQuizDir.textContent = askGermanToEnglish
        ? 'VOKABEL-SCHMIEDE · INS ENGLISCHE (R = VORLESEN)'
        : 'VOKABEL-SCHMIEDE · INS DEUTSCHE (R = VORLESEN)';
    }
    if (elQuizWordBtn) {
      elQuizWordBtn.textContent = askGermanToEnglish ? currentWord.german : currentWord.english;
    }
    if (elQuizCombo) {
      elQuizCombo.textContent =
        overdriveTimer > 0
          ? `⚡ ÜBERLADUNG! SERIE ×${quizCombo}`
          : quizCombo >= 2
          ? `SERIE ×${quizCombo} (+${Math.min(25, quizCombo * 4)} EXTRA GOLD)`
          : 'Richtig = +32 Gold & Mana';
    }
    elQuizBtns.forEach((btn, idx) => {
      if (!btn) return;
      const ch = currentChoices[idx];
      btn.disabled = phase !== 'playing' || paused || quizLockTimer > 0 || !ch;
      btn.classList.remove('is-correct', 'is-wrong');
      if (ch) {
        btn.innerHTML = `<span class="td-key-badge">${idx + 1}</span> <span>${ch.label}</span>`;
      }
    });
  }

  function handleQuizAnswer(idx: number) {
    if (phase !== 'playing' || paused || quizLockTimer > 0) return;
    const ch = currentChoices[idx];
    const word = currentWord;
    if (!ch || !word) return;

    if (typeof window.recordAnswer === 'function') {
      window.recordAnswer(word.id, ch.isCorrect, { name: playerName, lifeQuarters: 1, score: 0 });
    }

    const clickedBtn = elQuizBtns[idx];
    if (ch.isCorrect) {
      totalCorrect++;
      quizCombo++;
      if (quizCombo > bestCombo) bestCombo = quizCombo;
      const bonusGold = Math.min(28, (quizCombo - 1) * 4);
      const earnedGold = 32 + bonusGold;
      const earnedScore = 45 + quizCombo * 12;
      gold += earnedGold;
      score += earnedScore;
      mana = Math.min(maxMana, mana + 22);
      overdriveTimer = 3.2;

      if (clickedBtn) clickedBtn.classList.add('is-correct');
      if (askGermanToEnglish) speakEnglish(word.english);
      audio.answerGood();
      showFeedback(`✓ Richtig! +${earnedGold} Gold · +22 Mana · Türme überladen!`, 'good', 1300);

      // Sparkle on placed towers for Overdrive!
      for (const t of towers) {
        spawnBurst(t.x, t.y, 6, ['#fef08a', '#38bdf8'], 90);
      }

      quizLockTimer = 0.35;
      window.setTimeout(() => {
        if (phase === 'playing') {
          quizLockTimer = 0;
          nextVocabQuestion();
          updateHud();
        }
      }, 360);
    } else {
      totalWrong++;
      quizCombo = 0;
      enemySurgeTimer = 2.4;
      if (clickedBtn) clickedBtn.classList.add('is-wrong');
      const rightIdx = currentChoices.findIndex((c) => c.isCorrect);
      if (rightIdx >= 0 && elQuizBtns[rightIdx]) {
        elQuizBtns[rightIdx]!.classList.add('is-correct');
      }
      audio.answerBad();
      const rightLabel = askGermanToEnglish ? word.english : word.german;
      showFeedback(`✕ Falsch! Richtig: „${rightLabel}“ · Gegner stürmen kurz schneller!`, 'bad', 1650);

      quizLockTimer = 1.15;
      window.setTimeout(() => {
        if (phase === 'playing') {
          quizLockTimer = 0;
          nextVocabQuestion();
          updateHud();
        }
      }, 1150);
    }
    updateHud();
  }

  /* ---------- Wave Spawning ---------- */
  function queueWave(waveNum: number) {
    wave = waveNum;
    const list: EnemyKind[] = [];
    const baseCount = 6 + waveNum * 2;
    for (let i = 0; i < baseCount; i++) {
      if (waveNum >= 4 && i % 5 === 4) list.push('ogre');
      else if (waveNum >= 3 && i % 4 === 2) list.push('knight');
      else if (waveNum >= 2 && i % 3 === 1) list.push('wolf');
      else list.push('goblin');
    }
    if (waveNum % 3 === 0) {
      list.push('boss');
    }
    spawnQueue = list;
    spawnTimer = 0.4;
    waveIntermission = 0;
    showBanner(
      waveNum % 3 === 0
        ? `⚔️ WELLE ${waveNum} · BELAGERUNGS-BOSS IM ANMARSCH!`
        : `⚔️ WELLE ${waveNum} STARTET!`,
      1700
    );
    updateHud();
  }

  function spawnEnemy(kind: EnemyKind) {
    const scale = 1 + (wave - 1) * 0.24;
    let hp = 42 * scale;
    let spd = 62 + wave * 3.5;
    let rad = 14;
    let rewardGold = 12;
    let rewardScore = 30;
    let castleDmg = 1;

    if (kind === 'wolf') {
      hp = 30 * scale;
      spd = 104 + wave * 4;
      rad = 12;
      rewardGold = 14;
      rewardScore = 38;
    } else if (kind === 'knight') {
      hp = 88 * scale;
      spd = 52 + wave * 2.5;
      rad = 16;
      rewardGold = 20;
      rewardScore = 55;
    } else if (kind === 'ogre') {
      hp = 165 * scale;
      spd = 42 + wave * 2;
      rad = 20;
      rewardGold = 32;
      rewardScore = 90;
      castleDmg = 2;
    } else if (kind === 'boss') {
      hp = 380 * scale;
      spd = 38 + wave * 1.8;
      rad = 25;
      rewardGold = 95;
      rewardScore = 280;
      castleDmg = 3;
    }

    enemies.push({
      id: nextEnemyId++,
      kind,
      x: PATH_POINTS[0].x,
      y: PATH_POINTS[0].y,
      pathIndex: 0,
      progress: 0,
      hp: Math.round(hp),
      maxHp: Math.round(hp),
      speed: spd,
      radius: rad,
      rewardGold,
      rewardScore,
      castleDamage: castleDmg,
      slowTimer: 0,
      freezeTimer: 0,
      hitFlash: 0,
      bob: Math.random() * Math.PI * 2,
    });
  }

  /* ---------- Tower Placement, Upgrade & Selling ---------- */
  function towerStats(t: PlacedTower) {
    const def = TOWER_DEFS[t.type];
    const lvlMult = 1 + (t.level - 1) * 0.55;
    return {
      range: def.range + (t.level - 1) * 20,
      damage: Math.round(def.damage * lvlMult),
      fireRate: def.fireRate * (1 + (t.level - 1) * 0.22) * (overdriveTimer > 0 ? 1.35 : 1),
      upgradeCost: Math.round(def.cost * (t.level === 1 ? 0.9 : 1.45)),
    };
  }

  function handlePadClick(padId: number) {
    if (phase !== 'playing' || paused) return;
    const pad = BUILD_PADS.find((p) => p.id === padId);
    if (!pad) return;

    const existing = towers.find((t) => t.padId === padId);
    if (existing) {
      selectedPadId = selectedPadId === padId ? null : padId;
      updateHud();
      return;
    }

    const def = TOWER_DEFS[selectedBuildType];
    if (gold < def.cost) {
      showFeedback(`Nicht genug Gold (${def.cost} benötigt)! Löse Vokabeln für schnelles Gold!`, 'bad', 1600);
      return;
    }
    gold -= def.cost;
    towers.push({
      padId,
      type: selectedBuildType,
      x: pad.x,
      y: pad.y,
      level: 1,
      cooldown: 0,
      angle: 0,
      fireFlash: 0,
      totalSpent: def.cost,
    });
    selectedPadId = padId;
    audio.build();
    spawnBurst(pad.x, pad.y, 16, [def.color, def.accent, '#ffffff'], 130);
    addFloat(pad.x, pad.y - 22, `${def.icon} ${def.name}`, '#fef08a');
    updateHud();
  }

  function upgradeSelectedTower() {
    if (selectedPadId === null || phase !== 'playing' || paused) return;
    const t = towers.find((tw) => tw.padId === selectedPadId);
    if (!t || t.level >= 3) return;
    const stats = towerStats(t);
    if (gold < stats.upgradeCost) {
      showFeedback(`Du brauchst ${stats.upgradeCost} Gold zum Verbessern!`, 'bad', 1400);
      return;
    }
    gold -= stats.upgradeCost;
    t.totalSpent += stats.upgradeCost;
    t.level++;
    audio.build();
    spawnBurst(t.x, t.y, 20, ['#facc15', '#38bdf8', '#ffffff'], 160);
    addFloat(t.x, t.y - 24, `STUFE ${t.level}!`, '#fde047');
    updateHud();
  }

  function sellSelectedTower() {
    if (selectedPadId === null || phase !== 'playing' || paused) return;
    const idx = towers.findIndex((tw) => tw.padId === selectedPadId);
    if (idx < 0) return;
    const t = towers[idx];
    const refund = Math.round(t.totalSpent * 0.7);
    gold += refund;
    towers.splice(idx, 1);
    selectedPadId = null;
    addFloat(t.x, t.y - 16, `+${refund}🪙`, '#fde047');
    updateHud();
  }

  /* ---------- Spells (Q / W / E) ---------- */
  function castFireRain() {
    if (phase !== 'playing' || paused || mana < 50 || enemies.length === 0) return;
    mana -= 50;
    audio.spell();
    screenShake = 10;
    const dmg = 55 + wave * 12;
    for (const e of enemies) {
      e.hp -= dmg;
      e.hitFlash = 0.35;
      spawnBurst(e.x, e.y, 14, ['#ef4444', '#f97316', '#fde047'], 160);
    }
    showFeedback('🔥 Feuerregen trifft alle Gegner auf der Straße!', 'good', 1500);
    updateHud();
  }

  function castIceStorm() {
    if (phase !== 'playing' || paused || mana < 60 || enemies.length === 0) return;
    mana -= 60;
    audio.spell();
    for (const e of enemies) {
      e.freezeTimer = 4.6;
      e.slowTimer = 6.5;
      spawnBurst(e.x, e.y, 10, ['#7dd3fc', '#e0f2fe', '#38bdf8'], 130);
    }
    showFeedback('❄ Eissturm friert alle Angreifer 4,5 Sekunden ein!', 'info', 1500);
    updateHud();
  }

  function castRepairCastle() {
    if (phase !== 'playing' || paused || mana < 75 || lives >= maxLives) return;
    mana -= 75;
    lives = Math.min(maxLives, lives + 2);
    audio.spell();
    spawnBurst(895, 375, 24, ['#4ade80', '#bbf7d0', '#fef08a'], 180);
    addFloat(880, 330, '+2 ❤️ BURG', '#86efac');
    showFeedback('💚 Burgmauer repariert (+2 Herzen)!', 'good', 1500);
    updateHud();
  }

  /* ---------- Last Chance & Game Over ---------- */
  function openLastChance() {
    lastChanceUsed = true;
    phase = 'lastchance';
    paused = false;
    if (elHud) elHud.hidden = true;
    if (elLcScreen) elLcScreen.hidden = false;
    lcWords = [];
    const seen = new Set<string>();
    for (let i = 0; i < 14 && lcWords.length < 3; i++) {
      const w = pickNextWord();
      if (!seen.has(w.id)) {
        seen.add(w.id);
        lcWords.push(w);
      }
    }
    lcIndex = 0;
    renderLcWord();
  }

  function renderLcWord() {
    const w = lcWords[lcIndex];
    if (!w) return;
    if (elLcProgress) elLcProgress.textContent = `Schutzzauber ${lcIndex + 1} von 3`;
    if (elLcWord) elLcWord.textContent = w.german;
    if (elLcHint) elLcHint.textContent = 'Übersetze ins Englische, um das Burgtor wieder aufzubauen!';
    if (elLcInput) {
      elLcInput.value = '';
      window.setTimeout(() => elLcInput.focus(), 40);
    }
  }

  function handleLcSubmit(ev: Event) {
    ev.preventDefault();
    if (phase !== 'lastchance') return;
    const w = lcWords[lcIndex];
    if (!w || !elLcInput) return;
    const val = elLcInput.value.trim();
    if (!val) return;
    const ok = matchesAns(val, w.english);
    if (typeof window.recordAnswer === 'function') {
      window.recordAnswer(w.id, ok, { name: playerName, lifeQuarters: 1, score: 0 });
    }
    if (ok) {
      audio.answerGood();
      lcIndex++;
      if (lcIndex >= lcWords.length) {
        lives = 4;
        gold += 80;
        // Blast away enemies near the gate
        enemies = enemies.filter((e) => e.pathIndex < PATH_POINTS.length - 2);
        phase = 'playing';
        if (elLcScreen) elLcScreen.hidden = true;
        if (elHud) elHud.hidden = false;
        showBanner('🏰 BURGTOR GERETTET! +4 HERZEN & +80 GOLD!', 1900);
        updateHud();
      } else {
        renderLcWord();
      }
    } else {
      audio.answerBad();
      if (elLcHint) elLcHint.textContent = `Falsch! Richtig wäre: "${w.english}"`;
      window.setTimeout(() => {
        if (phase === 'lastchance') endRun();
      }, 1250);
    }
  }

  function endRun() {
    phase = 'gameover';
    paused = false;
    if (elHud) elHud.hidden = true;
    if (elLcScreen) elLcScreen.hidden = true;
    if (elOverScreen) elOverScreen.hidden = false;

    if (typeof window.saveTowerHighscore === 'function' && score > 0) {
      window.saveTowerHighscore(playerName, score);
    }
    updateBestLine();
    const acc = totalCorrect + totalWrong > 0 ? Math.round((totalCorrect / (totalCorrect + totalWrong)) * 100) : 0;
    if (elOverStats) {
      elOverStats.textContent = `Punkte: ${score} · Welle: ${wave} · Besiegte Angreifer: ${enemiesKilled} · Vokabeln richtig: ${totalCorrect} (${acc}%)`;
    }
  }

  function resetRun() {
    loadVocab();
    recentIds = [];
    score = 0;
    gold = 140;
    mana = 35;
    lives = maxLives;
    wave = 1;
    totalCorrect = 0;
    totalWrong = 0;
    quizCombo = 0;
    bestCombo = 0;
    enemiesKilled = 0;
    overdriveTimer = 0;
    enemySurgeTimer = 0;
    quizLockTimer = 0;
    lastChanceUsed = false;
    speedMult = 1;

    selectedBuildType = 'archer';
    selectedPadId = null;
    towers = [];
    enemies = [];
    projectiles = [];
    bolts = [];
    particles = [];
    floats = [];
    spawnQueue = [];
    waveIntermission = 0;

    phase = 'playing';
    paused = false;
    if (elStartScreen) elStartScreen.hidden = true;
    if (elLcScreen) elLcScreen.hidden = true;
    if (elOverScreen) elOverScreen.hidden = true;
    if (elPauseVeil) elPauseVeil.hidden = true;
    if (elHud) elHud.hidden = false;

    updateTopButtons();
    nextVocabQuestion();
    queueWave(1);
    updateHud();
  }

  /* ---------- HUD Update ---------- */
  function updateTopButtons() {
    if (elVoiceBtn) {
      elVoiceBtn.textContent = voiceEnabled ? '🗣 Stimme: An' : '🗣 Stimme: Aus';
      elVoiceBtn.setAttribute('aria-pressed', String(voiceEnabled));
    }
    if (elMuteBtn) {
      elMuteBtn.textContent = audio.muted ? '🔇 Stumm' : '🔊 Ton';
      elMuteBtn.setAttribute('aria-pressed', String(audio.muted));
    }
    if (elSpeedBtn) {
      elSpeedBtn.textContent = speedMult === 2 ? '⏩ Tempo: 2×' : '▶ Tempo: 1×';
    }
    if (elPauseBtn) {
      elPauseBtn.textContent = paused ? '▶ Weiter' : '⏸ Pause';
    }
  }

  function updateBestLine() {
    if (!elBestLine) return;
    const best = typeof window.topTowerHighscore === 'function' ? window.topTowerHighscore() : 0;
    elBestLine.textContent =
      best > 0 ? `Bester Score in Wortburg: ${best} Punkte` : 'Verteidige deine Wortburg gegen endlose Wellen!';
  }

  function updateHud() {
    if (elHudWave) elHudWave.textContent = `WELLE ${wave}`;
    if (elHudLives) elHudLives.textContent = `❤️ ${lives}/${maxLives}`;
    if (elHudGold) elHudGold.textContent = `🪙 ${gold}`;
    if (elHudMana) elHudMana.textContent = `✨ ${Math.floor(mana)}/${maxMana}`;
    if (elHudScore) elHudScore.textContent = String(score);

    if (elNextWaveBtn) {
      const canCallEarly = phase === 'playing' && !paused && waveIntermission > 0;
      elNextWaveBtn.hidden = !canCallEarly;
      if (canCallEarly) {
        elNextWaveBtn.textContent = `⚔️ Welle ${wave + 1} jetzt (+25🪙)`;
      }
    }

    for (const btn of towerTypeBtns) {
      const t = btn.dataset.tdTower as TowerType | undefined;
      if (!t) continue;
      const def = TOWER_DEFS[t];
      btn.classList.toggle('is-selected', selectedBuildType === t);
      btn.classList.toggle('is-affordable', gold >= def.cost);
    }

    const selTower = selectedPadId !== null ? towers.find((t) => t.padId === selectedPadId) : null;
    if (elSelectedInfo && elUpgradeBtn && elSellBtn) {
      if (selTower) {
        const def = TOWER_DEFS[selTower.type];
        const st = towerStats(selTower);
        elSelectedInfo.textContent = `${def.icon} ${def.name} (Stufe ${selTower.level}/3 · Schaden ${st.damage})`;
        elUpgradeBtn.hidden = false;
        elSellBtn.hidden = false;
        if (selTower.level >= 3) {
          elUpgradeBtn.disabled = true;
          elUpgradeBtn.textContent = 'MAXIMAL';
        } else {
          elUpgradeBtn.disabled = gold < st.upgradeCost;
          elUpgradeBtn.textContent = `⬆ Verbessern (${st.upgradeCost}🪙)`;
        }
        elSellBtn.textContent = `Verkaufen (+${Math.round(selTower.totalSpent * 0.7)}🪙)`;
      } else {
        const def = TOWER_DEFS[selectedBuildType];
        elSelectedInfo.textContent = `Bauplatz anklicken → baut ${def.icon} ${def.name} (${def.cost}🪙)`;
        elUpgradeBtn.hidden = true;
        elSellBtn.hidden = true;
      }
    }

    if (elSpellFire) elSpellFire.disabled = phase !== 'playing' || paused || mana < 50 || enemies.length === 0;
    if (elSpellIce) elSpellIce.disabled = phase !== 'playing' || paused || mana < 60 || enemies.length === 0;
    if (elSpellHeal) elSpellHeal.disabled = phase !== 'playing' || paused || mana < 75 || lives >= maxLives;

    if (elQuizCombo) {
      elQuizCombo.textContent =
        overdriveTimer > 0
          ? `⚡ ÜBERLADUNG! SERIE ×${quizCombo}`
          : quizCombo >= 2
          ? `SERIE ×${quizCombo} (+${Math.min(28, (quizCombo - 1) * 4)} EXTRA GOLD)`
          : 'Richtig = +32 Gold & Mana';
    }
  }

  /* ---------- Simulation ---------- */
  function update(rawDt: number) {
    if (phase !== 'playing' || paused) return;

    const dt = rawDt * speedMult;
    if (overdriveTimer > 0) overdriveTimer = Math.max(0, overdriveTimer - rawDt);
    if (enemySurgeTimer > 0) enemySurgeTimer = Math.max(0, enemySurgeTimer - rawDt);
    if (screenShake > 0) screenShake = Math.max(0, screenShake - rawDt * 28);
    if (damageFlash > 0) damageFlash = Math.max(0, damageFlash - rawDt);
    mana = Math.min(maxMana, mana + 1.4 * dt);

    // Spawn Enemies from Queue
    if (spawnQueue.length > 0) {
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        const nextKind = spawnQueue.shift()!;
        spawnEnemy(nextKind);
        spawnTimer = Math.max(0.45, 1.05 - wave * 0.045);
      }
    } else if (enemies.length === 0) {
      if (waveIntermission <= 0) {
        waveIntermission = 4.5;
        const waveBonus = 40 + wave * 12;
        gold += waveBonus;
        score += 120 + wave * 35;
        audio.waveClear();
        showBanner(`✓ WELLE ${wave} ABGEWEHRT! +${waveBonus} GOLD`, 1700);
        updateHud();
      } else {
        waveIntermission -= dt;
        if (waveIntermission <= 0) {
          queueWave(wave + 1);
        }
      }
    }

    // Move Enemies along Cobblestone Road
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      e.bob += dt * 7;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);
      if (e.freezeTimer > 0) e.freezeTimer = Math.max(0, e.freezeTimer - dt);

      if (e.hp <= 0) {
        enemiesKilled++;
        gold += e.rewardGold;
        score += e.rewardScore;
        spawnBurst(e.x, e.y, e.kind === 'boss' ? 32 : 12, ['#fde047', '#fb923c', '#ffffff'], 170);
        addFloat(e.x, e.y - 12, `+${e.rewardGold}🪙`, '#fef08a');
        enemies.splice(i, 1);
        continue;
      }

      if (e.freezeTimer <= 0) {
        const slowFactor = e.slowTimer > 0 ? 0.52 : 1;
        const surgeFactor = enemySurgeTimer > 0 ? 1.38 : 1;
        const step = e.speed * slowFactor * surgeFactor * dt;

        const targetPt = PATH_POINTS[e.pathIndex + 1];
        if (!targetPt) {
          // Reached Castle Gate!
          lives = Math.max(0, lives - e.castleDamage);
          screenShake = 12;
          damageFlash = 0.38;
          audio.castleHit();
          spawnBurst(875, 382, 22, ['#ef4444', '#f97316', '#fde047'], 200);
          addFloat(860, 345, `-${e.castleDamage} ❤️`, '#fca5a5');
          enemies.splice(i, 1);
          updateHud();
          if (lives <= 0) {
            if (!lastChanceUsed) openLastChance();
            else endRun();
            return;
          }
          continue;
        }

        const dx = targetPt.x - e.x;
        const dy = targetPt.y - e.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= step) {
          e.x = targetPt.x;
          e.y = targetPt.y;
          e.pathIndex++;
          e.progress += dist;
        } else {
          e.x += (dx / dist) * step;
          e.y += (dy / dist) * step;
          e.progress += step;
        }
      }
    }

    // Towers Acquire Furthest Target & Fire
    for (const t of towers) {
      if (t.fireFlash > 0) t.fireFlash = Math.max(0, t.fireFlash - dt);
      if (t.cooldown > 0) {
        t.cooldown -= dt;
        continue;
      }
      const st = towerStats(t);
      let best: TdEnemy | null = null;
      let bestProg = -1;
      for (const e of enemies) {
        const d = Math.hypot(e.x - t.x, e.y - t.y);
        if (d <= st.range && e.progress > bestProg) {
          bestProg = e.progress;
          best = e;
        }
      }
      if (!best) continue;

      t.angle = Math.atan2(best.y - t.y, best.x - t.x);
      t.cooldown = 1 / st.fireRate;
      t.fireFlash = 0.18;
      audio.shoot(t.type);

      if (t.type === 'rune') {
        // Instant Chain Lightning jumping up to 3 enemies!
        const hitList: TdEnemy[] = [best];
        let curr = best;
        for (let hop = 0; hop < 2; hop++) {
          let nextBest: TdEnemy | null = null;
          let nextDist = 115;
          for (const cand of enemies) {
            if (hitList.includes(cand)) continue;
            const d = Math.hypot(cand.x - curr.x, cand.y - curr.y);
            if (d < nextDist) {
              nextDist = d;
              nextBest = cand;
            }
          }
          if (nextBest) {
            hitList.push(nextBest);
            curr = nextBest;
          }
        }
        const pts: Array<{ x: number; y: number }> = [{ x: t.x, y: t.y - 16 }];
        hitList.forEach((en, idx) => {
          const dmg = Math.round(st.damage * (idx === 0 ? 1 : idx === 1 ? 0.72 : 0.55));
          en.hp -= dmg;
          en.hitFlash = 0.2;
          pts.push({ x: en.x, y: en.y });
          spawnBurst(en.x, en.y, 6, ['#c4b5fd', '#38bdf8', '#ffffff'], 90);
        });
        bolts.push({ points: pts, life: 0.18, maxLife: 0.18, color: '#a78bfa' });
      } else {
        const def = TOWER_DEFS[t.type];
        projectiles.push({
          x: t.x,
          y: t.y - 12,
          tx: best.x,
          ty: best.y,
          targetId: best.id,
          speed: t.type === 'cannon' ? 320 : 480,
          damage: st.damage,
          type: t.type,
          splash: t.type === 'cannon' ? 58 + (t.level - 1) * 10 : 0,
          color: def.accent,
        });
      }
    }

    // Update Projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      const target = enemies.find((e) => e.id === p.targetId);
      if (target) {
        p.tx = target.x;
        p.ty = target.y;
      }
      const dx = p.tx - p.x;
      const dy = p.ty - p.y;
      const dist = Math.hypot(dx, dy);
      const step = p.speed * dt;
      if (dist <= step + 8) {
        // Impact!
        if (p.splash > 0) {
          spawnBurst(p.tx, p.ty, 18, ['#ef4444', '#f97316', '#fde047'], 160);
          for (const e of enemies) {
            if (Math.hypot(e.x - p.tx, e.y - p.ty) <= p.splash + e.radius) {
              e.hp -= p.damage;
              e.hitFlash = 0.22;
            }
          }
        } else if (target) {
          target.hp -= p.damage;
          target.hitFlash = 0.18;
          if (p.type === 'frost') {
            target.slowTimer = Math.max(target.slowTimer, 2.8);
            spawnBurst(target.x, target.y, 7, ['#7dd3fc', '#e0f2fe'], 90);
          } else {
            spawnBurst(target.x, target.y, 5, ['#fef08a', '#fb923c'], 80);
          }
        }
        projectiles.splice(i, 1);
      } else {
        p.x += (dx / dist) * step;
        p.y += (dy / dist) * step;
      }
    }

    // Update Bolts, Particles, Floats
    for (let i = bolts.length - 1; i >= 0; i--) {
      bolts[i].life -= rawDt;
      if (bolts[i].life <= 0) bolts.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= rawDt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * rawDt;
      p.y += p.vy * rawDt;
    }
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      f.life -= rawDt;
      if (f.life <= 0) {
        floats.splice(i, 1);
        continue;
      }
      f.y += f.vy * rawDt;
    }

    updateHud();
  }

  /* ---------- Rendering ---------- */
  function render() {
    if (!ctx) return;
    ctx.save();
    if (screenShake > 0.2) {
      ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
    }

    // 1. Lush Sunlit Meadow Background
    const bgGrad = ctx.createLinearGradient(0, 0, TD_W, TD_H);
    bgGrad.addColorStop(0, '#3f7d3a');
    bgGrad.addColorStop(0.5, '#4b8f40');
    bgGrad.addColorStop(1, '#346936');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, TD_W, TD_H);

    // Subtle meadow hills & grass patches
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.beginPath();
    ctx.ellipse(260, 260, 220, 120, 0.2, 0, Math.PI * 2);
    ctx.ellipse(710, 260, 210, 140, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Winding Sparkling Creek in background right-bottom
    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.moveTo(760, 560);
    ctx.quadraticCurveTo(815, 455, 980, 445);
    ctx.stroke();
    ctx.restore();

    // 2. Cobblestone Road (Dark border + warm stone fill + dashes)
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    PATH_POINTS.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.strokeStyle = '#57422e';
    ctx.lineWidth = 54;
    ctx.stroke();

    ctx.strokeStyle = '#b99c72';
    ctx.lineWidth = 44;
    ctx.stroke();

    ctx.strokeStyle = '#d6c19e';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([12, 14]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Spawn Portal Banner on Left
    ctx.save();
    ctx.fillStyle = '#7f1d1d';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(8, 120, 24, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 3. Fortified Castle Gate on Right!
    ctx.save();
    const gx = 894;
    const gy = 382;
    // Castle shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(gx - 30, gy - 54, 72, 108);
    // Stone keep
    ctx.fillStyle = '#94a3b8';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(gx - 34, gy - 58, 68, 116, 6);
    ctx.fill();
    ctx.stroke();
    // Battlements
    ctx.fillStyle = '#cbd5e1';
    for (let b = -52; b <= 40; b += 22) {
      ctx.fillRect(gx - 38, gy + b, 10, 14);
    }
    // Arched Wooden Gate
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.roundRect(gx - 30, gy - 22, 24, 44, 6);
    ctx.fill();
    ctx.stroke();
    // Castle Corner Turrets & Red Flags
    for (const ty of [gy - 52, gy + 52]) {
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(gx + 10, ty, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(gx + 10, ty - 6);
      ctx.lineTo(gx + 26, ty - 2);
      ctx.lineTo(gx + 10, ty + 4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 4. Scenic Pine Trees
    for (const tr of sceneryTrees) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.arc(tr.x + 4, tr.y + 5, tr.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#166534';
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, tr.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(tr.x - 3, tr.y - 4, tr.r * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Build Pads & Range Indicator
    for (const pad of BUILD_PADS) {
      const existing = towers.find((t) => t.padId === pad.id);
      const isSel = selectedPadId === pad.id;
      const isHov = hoveredPadId === pad.id;

      // Show range circle for selected tower or hovered empty pad
      if (isSel && existing) {
        const st = towerStats(existing);
        ctx.save();
        ctx.fillStyle = 'rgba(250, 204, 21, 0.1)';
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pad.x, pad.y, st.range, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else if (isHov && !existing && phase === 'playing') {
        const def = TOWER_DEFS[selectedBuildType];
        ctx.save();
        ctx.fillStyle = gold >= def.cost ? 'rgba(56, 189, 248, 0.12)' : 'rgba(239, 68, 68, 0.12)';
        ctx.strokeStyle = gold >= def.cost ? 'rgba(56, 189, 248, 0.6)' : 'rgba(239, 68, 68, 0.6)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(pad.x, pad.y, def.range, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      if (!existing) {
        ctx.save();
        ctx.fillStyle = isHov ? 'rgba(254, 240, 138, 0.35)' : 'rgba(15, 23, 42, 0.38)';
        ctx.strokeStyle = isHov ? '#fde047' : 'rgba(226, 232, 240, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pad.x, pad.y, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isHov ? '#fef08a' : '#e2e8f0';
        ctx.font = '800 18px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('+', pad.x, pad.y + 1);
        ctx.restore();
      }
    }

    // 6. Placed Towers
    for (const t of towers) {
      const def = TOWER_DEFS[t.type];
      ctx.save();
      ctx.translate(t.x, t.y);

      // Overdrive glow ring
      if (overdriveTimer > 0) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 27, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Stone base
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = selectedPadId === t.padId ? '#fde047' : '#0f172a';
      ctx.lineWidth = selectedPadId === t.padId ? 3 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tower turret body
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.arc(0, -3, 15 + (t.level - 1) * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Rotating barrel / bow direction
      ctx.save();
      ctx.rotate(t.angle);
      ctx.fillStyle = def.accent;
      ctx.fillRect(4, -3.5, 16, 7);
      ctx.restore();

      // Icon emblem
      ctx.font = '15px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(def.icon, 0, -3);

      // Level stars
      ctx.fillStyle = '#fde047';
      ctx.font = '800 10px "JetBrains Mono", monospace';
      ctx.fillText('★'.repeat(t.level), 0, 17);

      ctx.restore();
    }

    // 7. Marching Enemies
    for (const e of enemies) {
      ctx.save();
      const bobY = Math.sin(e.bob) * 2.5;
      ctx.translate(e.x, e.y + bobY);

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(0, e.radius * 0.75, e.radius * 0.85, e.radius * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Enemy body by kind
      const bodyColor =
        e.hitFlash > 0
          ? '#ffffff'
          : e.freezeTimer > 0
          ? '#7dd3fc'
          : e.kind === 'goblin'
          ? '#22c55e'
          : e.kind === 'wolf'
          ? '#a855f7'
          : e.kind === 'knight'
          ? '#94a3b8'
          : e.kind === 'ogre'
          ? '#ea580c'
          : '#dc2626';

      ctx.fillStyle = bodyColor;
      ctx.strokeStyle = e.kind === 'boss' ? '#fde047' : '#0f172a';
      ctx.lineWidth = e.kind === 'boss' ? 3 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cute readable face/emblem
      ctx.font = `${e.kind === 'boss' ? 20 : 13}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const glyph =
        e.kind === 'goblin'
          ? '👺'
          : e.kind === 'wolf'
          ? '🐺'
          : e.kind === 'knight'
          ? '🛡️'
          : e.kind === 'ogre'
          ? '👹'
          : '👑';
      ctx.fillText(glyph, 0, 1);

      // HP Bar
      const bw = e.kind === 'boss' ? 46 : 28;
      const pct = Math.max(0, Math.min(1, e.hp / e.maxHp));
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(-bw * 0.5, -e.radius - 10, bw, 5);
      ctx.fillStyle = pct > 0.5 ? '#4ade80' : pct > 0.25 ? '#facc15' : '#ef4444';
      ctx.fillRect(-bw * 0.5 + 1, -e.radius - 9, (bw - 2) * pct, 3);

      ctx.restore();
    }

    // 8. Projectiles & Chain Lightning
    for (const p of projectiles) {
      ctx.save();
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.type === 'cannon' ? 7 : 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    for (const b of bolts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, b.life / b.maxLife);
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      b.points.forEach((pt, i) => {
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x + (Math.random() - 0.5) * 6, pt.y + (Math.random() - 0.5) * 6);
      });
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    // 9. Particles & Floating Texts
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (const f of floats) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.font = '800 15px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    if (damageFlash > 0) {
      ctx.fillStyle = `rgba(220, 38, 38, ${damageFlash * 0.6})`;
      ctx.fillRect(0, 0, TD_W, TD_H);
    }

    ctx.restore();
  }

  /* ---------- Main Loop ---------- */
  function frame(ts: number) {
    if (!isOpen) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    update(dt);
    render();
    rafId = window.requestAnimationFrame(frame);
  }

  /* ---------- Input Wiring ---------- */
  function pointOnCanvas(ev: PointerEvent): { x: number; y: number } {
    const rect = canvas!.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / Math.max(1, rect.width)) * TD_W,
      y: ((ev.clientY - rect.top) / Math.max(1, rect.height)) * TD_H,
    };
  }

  function padAt(x: number, y: number): number | null {
    for (const pad of BUILD_PADS) {
      if (Math.hypot(x - pad.x, y - pad.y) <= 28) return pad.id;
    }
    return null;
  }

  canvas.addEventListener('pointermove', (ev) => {
    const pt = pointOnCanvas(ev);
    hoveredPadId = padAt(pt.x, pt.y);
    canvas.style.cursor = hoveredPadId !== null ? 'pointer' : 'default';
  });

  canvas.addEventListener('pointerdown', (ev) => {
    if (phase !== 'playing' || paused) return;
    const pt = pointOnCanvas(ev);
    const id = padAt(pt.x, pt.y);
    if (id !== null) {
      handlePadClick(id);
    } else {
      selectedPadId = null;
      updateHud();
    }
  });

  window.addEventListener('keydown', (ev) => {
    if (!isOpen || phase === 'lastchance') return;
    if (ev.code === 'KeyP' || ev.code === 'Escape') {
      if (phase === 'playing') {
        ev.preventDefault();
        togglePause();
      }
      return;
    }
    if (phase !== 'playing' || paused) return;

    if (ev.code === 'Digit1' || ev.code === 'Numpad1') handleQuizAnswer(0);
    else if (ev.code === 'Digit2' || ev.code === 'Numpad2') handleQuizAnswer(1);
    else if (ev.code === 'Digit3' || ev.code === 'Numpad3') handleQuizAnswer(2);
    else if (ev.code === 'Digit4' || ev.code === 'Numpad4') handleQuizAnswer(3);
    else if (ev.code === 'KeyQ') castFireRain();
    else if (ev.code === 'KeyW') castIceStorm();
    else if (ev.code === 'KeyE') castRepairCastle();
    else if (ev.code === 'KeyR' && currentWord) speakEnglish(currentWord.english);
  });

  function togglePause() {
    if (phase !== 'playing') return;
    paused = !paused;
    if (elPauseVeil) elPauseVeil.hidden = !paused;
    updateTopButtons();
    renderQuizUi();
  }

  function returnToMenu() {
    close();
    if (typeof window.showMenu === 'function') window.showMenu();
  }

  towerTypeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const t = btn.dataset.tdTower as TowerType | undefined;
      if (!t) return;
      selectedBuildType = t;
      selectedPadId = null;
      updateHud();
    });
  });

  elUpgradeBtn?.addEventListener('click', upgradeSelectedTower);
  elSellBtn?.addEventListener('click', sellSelectedTower);
  elSpellFire?.addEventListener('click', castFireRain);
  elSpellIce?.addEventListener('click', castIceStorm);
  elSpellHeal?.addEventListener('click', castRepairCastle);

  elNextWaveBtn?.addEventListener('click', () => {
    if (phase !== 'playing' || paused || waveIntermission <= 0) return;
    gold += 25;
    queueWave(wave + 1);
  });

  elQuizWordBtn?.addEventListener('click', () => {
    if (currentWord) speakEnglish(currentWord.english);
  });
  elQuizBtns.forEach((btn, idx) => {
    btn?.addEventListener('click', () => handleQuizAnswer(idx));
  });

  elBackBtn?.addEventListener('click', returnToMenu);
  elStartBack?.addEventListener('click', returnToMenu);
  elOverBack?.addEventListener('click', returnToMenu);
  elVoiceBtn?.addEventListener('click', () => {
    voiceEnabled = !voiceEnabled;
    updateTopButtons();
    if (voiceEnabled && currentWord) speakEnglish(currentWord.english);
  });
  elMuteBtn?.addEventListener('click', () => {
    audio.muted = !audio.muted;
    updateTopButtons();
  });
  elSpeedBtn?.addEventListener('click', () => {
    speedMult = speedMult === 1 ? 2 : 1;
    updateTopButtons();
  });
  elPauseBtn?.addEventListener('click', togglePause);
  elStartBtn?.addEventListener('click', resetRun);
  elRetryBtn?.addEventListener('click', resetRun);
  elLcForm?.addEventListener('submit', handleLcSubmit);

  function open(name: string) {
    playerName = (name || 'Spieler').trim() || 'Spieler';
    isOpen = true;
    phase = 'start';
    paused = false;

    shell!.hidden = false;
    document.body.classList.add('td-playing');
    if (elPlayerLabel) elPlayerLabel.textContent = `🏰 ${playerName}`;
    if (elHud) elHud.hidden = true;
    if (elLcScreen) elLcScreen.hidden = true;
    if (elOverScreen) elOverScreen.hidden = true;
    if (elStartScreen) elStartScreen.hidden = false;

    updateTopButtons();
    updateBestLine();
    lastTs = 0;
    window.cancelAnimationFrame(rafId);
    rafId = window.requestAnimationFrame(frame);
  }

  function close() {
    isOpen = false;
    paused = false;
    window.cancelAnimationFrame(rafId);
    shell!.hidden = true;
    document.body.classList.remove('td-playing');
    if (typeof window.speechSynthesis !== 'undefined') {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  window.TowerGame = { open, close };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initTowerDefense);
} else {
  initTowerDefense();
}
