/* ============================================================================
   NEON-CITY TURBO — GTA 2-Style Top-Down 2.5D Open-City Vocabulary Car Game
   ============================================================================ */

interface GtaVocabWord {
  id: string;
  german: string;
  english: string;
  right?: number;
  wrong?: number;
  category?: string;
}

declare global {
  interface Window {
    GtaGame?: {
      open: (playerName: string) => void;
      close: () => void;
    };
    saveGtaHighscore?: (name: string, score: number) => void;
    topGtaHighscore?: () => number;
  }
}

const VIEW_W = 960;
const VIEW_H = 540;

// City Grid Geometry (4x3 Blocks with wide asphalt avenues)
const BLOCK_COLS = 4;
const BLOCK_ROWS = 3;
const ROAD_W = 148;
const BLOCK_W = 330;
const BLOCK_H = 290;
const WORLD_W = ROAD_W + BLOCK_COLS * (BLOCK_W + ROAD_W);
const WORLD_H = ROAD_W + BLOCK_ROWS * (BLOCK_H + ROAD_W);

const FALLBACK_WORDS: GtaVocabWord[] = [
  { id: 'gta-fb-1', german: 'das Auto', english: 'car' },
  { id: 'gta-fb-2', german: 'die Straße', english: 'street' },
  { id: 'gta-fb-3', german: 'die Stadt', english: 'city' },
  { id: 'gta-fb-4', german: 'die Brücke', english: 'bridge' },
  { id: 'gta-fb-5', german: 'schnell', english: 'fast' },
  { id: 'gta-fb-6', german: 'die Polizei', english: 'police' },
  { id: 'gta-fb-7', german: 'die Nacht', english: 'night' },
  { id: 'gta-fb-8', german: 'das Licht', english: 'light' },
  { id: 'gta-fb-9', german: 'die Ecke', english: 'corner' },
  { id: 'gta-fb-10', german: 'der Schlüssel', english: 'key' },
  { id: 'gta-fb-11', german: 'das Geld', english: 'money' },
  { id: 'gta-fb-12', german: 'das Haus', english: 'house' },
  { id: 'gta-fb-13', german: 'der Park', english: 'park' },
  { id: 'gta-fb-14', german: 'links', english: 'left' },
  { id: 'gta-fb-15', german: 'rechts', english: 'right' },
  { id: 'gta-fb-16', german: 'das Ziel', english: 'goal' },
];

const DISTRICTS = [
  { name: 'DOWNTOWN', tint: 'rgba(15, 23, 42, 0.16)', carColor: '#e11d48', stripe: '#facc15' },
  { name: 'NEON-HAFEN', tint: 'rgba(8, 51, 68, 0.18)', carColor: '#0284c7', stripe: '#38bdf8' },
  { name: 'INDUSTRIE-ZONE', tint: 'rgba(69, 26, 3, 0.18)', carColor: '#d97706', stripe: '#fef08a' },
  { name: 'MIDNIGHT PLAZA', tint: 'rgba(46, 16, 101, 0.2)', carColor: '#7c3aed', stripe: '#f472b6' },
];

interface CityBlock {
  x: number;
  y: number;
  w: number;
  h: number;
  isPark: boolean;
  height: number;
  roofColor: string;
  wallColor: string;
  accentColor: string;
  hasHelipad: boolean;
  hasSign: boolean;
  trees: Array<{ x: number; y: number; r: number }>;
}

interface DropZone {
  id: number;
  x: number;
  y: number;
  radius: number;
  label: string;
  isCorrect: boolean;
  color: string;
  pulse: number;
}

interface TrafficCar {
  x: number;
  y: number;
  angle: number;
  speed: number;
  targetSpeed: number;
  w: number;
  h: number;
  color: string;
  axis: 'h' | 'v';
  dir: 1 | -1;
  laneCoord: number;
  hitCooldown: number;
}

interface PoliceCar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  speed: number;
  sirenPhase: number;
  ramCooldown: number;
}

interface PickupItem {
  x: number;
  y: number;
  kind: 'nitro' | 'repair' | 'cash';
  bob: number;
}

interface SkidMark {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  alpha: number;
}

interface GtaParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
}

interface GtaFloatText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

/* ---------- Sound Effects (Retro GTA2 Arcade Synth) ---------- */
class GtaAudio {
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

  private tone(freq: number, endFreq: number, dur: number, type: OscillatorType, vol: number, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  public deliverGood() {
    this.tone(523.25, 659.25, 0.11, 'triangle', 0.12);
    this.tone(659.25, 783.99, 0.12, 'triangle', 0.12, 0.07);
    this.tone(783.99, 1046.5, 0.2, 'sine', 0.12, 0.14);
  }

  public deliverWrong() {
    this.tone(240, 110, 0.22, 'sawtooth', 0.13);
    this.tone(540, 720, 0.18, 'square', 0.07, 0.08);
    this.tone(720, 540, 0.18, 'square', 0.07, 0.24);
  }

  public bump() {
    this.tone(130, 52, 0.14, 'sawtooth', 0.11);
  }

  public pickup() {
    this.tone(660, 990, 0.14, 'sine', 0.1);
  }

  public nitro() {
    this.tone(160, 420, 0.16, 'sawtooth', 0.06);
  }

  public districtUp() {
    [440, 554.37, 659.25, 880].forEach((f, i) => {
      this.tone(f, f * 1.01, 0.2, 'triangle', 0.11, i * 0.07);
    });
  }
}

/* ---------- Helper Functions ---------- */
function normText(s: string): string {
  return String(s || '')
    .trim()
    .toLowerCase()
    .replace(/^(to|a|an|the|der|die|das|ein|eine)\s+/i, '')
    .replace(/[.,!?;:()'"`´’-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesTranslation(input: string, expected: string): boolean {
  const n = normText(input);
  if (!n) return false;
  const parts = String(expected || '')
    .split(/[\/,;]+/)
    .map((p) => normText(p))
    .filter(Boolean);
  if (parts.includes(n)) return true;
  const rawParts = String(expected || '')
    .split(/[\/,;]+/)
    .map((p) => p.trim().toLowerCase().replace(/\s+/g, ' '));
  return rawParts.includes(input.trim().toLowerCase().replace(/\s+/g, ' '));
}

function shuffleArr<T>(arr: T[]): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/* ---------- Build City Map ---------- */
function buildCityBlocks(): { blocks: CityBlock[]; intersections: Array<{ x: number; y: number }> } {
  const blocks: CityBlock[] = [];
  const roofPalette = ['#2c374b', '#334155', '#3b3446', '#2a3a45', '#3c3936', '#2e3548'];
  const wallPalette = ['#1a2232', '#1e293b', '#262030', '#19242d', '#292524', '#1b2030'];
  const neonPalette = ['#facc15', '#38bdf8', '#fb7185', '#34d399', '#fb923c'];

  for (let r = 0; r < BLOCK_ROWS; r++) {
    for (let c = 0; c < BLOCK_COLS; c++) {
      const x = ROAD_W + c * (BLOCK_W + ROAD_W);
      const y = ROAD_W + r * (BLOCK_H + ROAD_W);
      const isPark = (r === 1 && c === 1) || (r === 0 && c === 3);
      const trees: Array<{ x: number; y: number; r: number }> = [];
      if (isPark) {
        for (let t = 0; t < 11; t++) {
          trees.push({
            x: x + 36 + ((t * 73) % (BLOCK_W - 72)),
            y: y + 36 + ((t * 59) % (BLOCK_H - 72)),
            r: 16 + (t % 3) * 5,
          });
        }
      }
      const idx = (r * BLOCK_COLS + c) % roofPalette.length;
      blocks.push({
        x,
        y,
        w: BLOCK_W,
        h: BLOCK_H,
        isPark,
        height: isPark ? 0 : 0.12 + ((r + c * 2) % 4) * 0.032,
        roofColor: roofPalette[idx],
        wallColor: wallPalette[idx],
        accentColor: neonPalette[(r * 3 + c) % neonPalette.length],
        hasHelipad: !isPark && r === 1 && c === 2,
        hasSign: !isPark && (r + c) % 2 === 0,
        trees,
      });
    }
  }

  const intersections: Array<{ x: number; y: number }> = [];
  for (let r = 0; r <= BLOCK_ROWS; r++) {
    for (let c = 0; c <= BLOCK_COLS; c++) {
      const ix = ROAD_W * 0.5 + c * (BLOCK_W + ROAD_W);
      const iy = ROAD_W * 0.5 + r * (BLOCK_H + ROAD_W);
      intersections.push({ x: ix, y: iy });
    }
  }

  return { blocks, intersections };
}

/* ============================================================================
   INIT GTA 2 GAME
   ============================================================================ */
function initGta2Game() {
  const shell = document.getElementById('gta-shell');
  const canvas = document.getElementById('gta-canvas') as HTMLCanvasElement | null;
  if (!shell || !canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // DOM Controls
  const elPlayerLabel = document.getElementById('gta-player-label');
  const elBackBtn = document.getElementById('gta-back-btn');
  const elVoiceBtn = document.getElementById('gta-voice-btn');
  const elMuteBtn = document.getElementById('gta-mute-btn');
  const elPauseBtn = document.getElementById('gta-pause-btn');

  const elHud = document.getElementById('gta-hud');
  const elDistrict = document.getElementById('gta-hud-district');
  const elArmor = document.getElementById('gta-hud-armor');
  const elWanted = document.getElementById('gta-hud-wanted');
  const elTimer = document.getElementById('gta-hud-timer');
  const elQuestBtn = document.getElementById('gta-hud-quest');
  const elQuestDir = document.getElementById('gta-hud-dir');
  const elQuestPrompt = document.getElementById('gta-hud-prompt');
  const elScore = document.getElementById('gta-hud-score');
  const elMult = document.getElementById('gta-hud-mult');
  const elBanner = document.getElementById('gta-banner');
  const elFeedback = document.getElementById('gta-feedback');
  const elPauseVeil = document.getElementById('gta-pause-veil');
  const elNitroFill = document.getElementById('gta-nitro-fill');
  const elNitroVal = document.getElementById('gta-nitro-val');

  const elStartScreen = document.getElementById('gta-start');
  const elBestLine = document.getElementById('gta-best-line');
  const elStartBtn = document.getElementById('gta-start-btn');
  const elStartBack = document.getElementById('gta-start-back');

  const elLcScreen = document.getElementById('gta-lastchance');
  const elLcProgress = document.getElementById('gta-lc-progress');
  const elLcWord = document.getElementById('gta-lc-word');
  const elLcForm = document.getElementById('gta-lc-form') as HTMLFormElement | null;
  const elLcInput = document.getElementById('gta-lc-input') as HTMLInputElement | null;
  const elLcHint = document.getElementById('gta-lc-hint');

  const elOverScreen = document.getElementById('gta-over');
  const elOverStats = document.getElementById('gta-over-stats');
  const elRetryBtn = document.getElementById('gta-retry-btn');
  const elOverBack = document.getElementById('gta-over-back');

  const touchBtns = Array.from(shell.querySelectorAll<HTMLButtonElement>('[data-gta-ctrl]'));

  const audio = new GtaAudio();
  const { blocks, intersections } = buildCityBlocks();

  // State
  let isOpen = false;
  let phase: 'start' | 'playing' | 'lastchance' | 'gameover' = 'start';
  let paused = false;
  let voiceEnabled = true;
  let playerName = 'Spieler';

  let score = 0;
  let district = 1;
  let deliveriesInDistrict = 0;
  let totalCorrect = 0;
  let totalWrong = 0;
  let combo = 0;
  let bestCombo = 0;
  let armor = 5;
  const maxArmor = 5;
  let wanted = 0;
  let cleanStreak = 0;
  let missionTimer = 34;
  let nitro = 100;
  let lastChanceUsed = false;

  // Player Car
  const car = {
    x: intersections[5].x,
    y: intersections[5].y,
    vx: 0,
    vy: 0,
    angle: 0,
    speed: 0,
    w: 44,
    h: 22,
    invuln: 0,
    drifting: false,
    boosting: false,
  };

  // Camera
  const cam = {
    x: car.x,
    y: car.y,
    zoom: 1,
    shake: 0,
  };

  // Vocab & World Entities
  let vocabPool: GtaVocabWord[] = [];
  let recentIds: string[] = [];
  let currentWord: GtaVocabWord | null = null;
  let askGermanToEnglish = true;
  let dropZones: DropZone[] = [];
  let traffic: TrafficCar[] = [];
  let police: PoliceCar[] = [];
  let pickups: PickupItem[] = [];
  let skids: SkidMark[] = [];
  let particles: GtaParticle[] = [];
  let floatTexts: GtaFloatText[] = [];

  let lcWords: GtaVocabWord[] = [];
  let lcIndex = 0;
  let feedbackTimer: number | null = null;
  let bannerTimer: number | null = null;
  let damageFlash = 0;
  let rafId = 0;
  let lastTs = 0;

  // Controls
  const keys = new Set<string>();
  const touchState = { up: false, down: false, left: false, right: false, drift: false, nitro: false };
  let pointerTarget: { x: number; y: number } | null = null;

  /* ---------- Speech ---------- */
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

  function updateTopButtons() {
    if (elVoiceBtn) {
      elVoiceBtn.textContent = voiceEnabled ? '🗣 Stimme: An' : '🗣 Stimme: Aus';
      elVoiceBtn.setAttribute('aria-pressed', String(voiceEnabled));
    }
    if (elMuteBtn) {
      elMuteBtn.textContent = audio.muted ? '🔇 Stumm' : '🔊 Ton';
      elMuteBtn.setAttribute('aria-pressed', String(audio.muted));
    }
    if (elPauseBtn) {
      elPauseBtn.textContent = paused ? '▶ Weiter' : '⏸ Pause';
    }
  }

  function showBanner(text: string, ms = 1600) {
    if (!elBanner) return;
    elBanner.textContent = text;
    elBanner.hidden = false;
    if (bannerTimer) window.clearTimeout(bannerTimer);
    bannerTimer = window.setTimeout(() => {
      if (elBanner) elBanner.hidden = true;
    }, ms);
  }

  function showFeedback(text: string, tone: 'good' | 'bad' | 'info' = 'info', ms = 1800) {
    if (!elFeedback) return;
    elFeedback.textContent = text;
    elFeedback.className = `dr-feedback is-${tone}`;
    elFeedback.hidden = false;
    if (feedbackTimer) window.clearTimeout(feedbackTimer);
    feedbackTimer = window.setTimeout(() => {
      if (elFeedback) elFeedback.hidden = true;
    }, ms);
  }

  /* ---------- Vocabulary ---------- */
  function loadVocab() {
    let list: GtaVocabWord[] = [];
    if (typeof window.wordsForPlayer === 'function') {
      try {
        list = (window.wordsForPlayer(playerName) as GtaVocabWord[]) || [];
      } catch {
        list = [];
      }
    }
    const clean = list.filter((w) => w && w.german && w.english);
    vocabPool = clean.length >= 6 ? clean : [...clean, ...FALLBACK_WORDS];
  }

  function pickWord(): GtaVocabWord {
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
    let picked = pool[0];
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        picked = pool[i];
        break;
      }
    }
    recentIds.push(picked.id);
    if (recentIds.length > Math.min(10, Math.floor(vocabPool.length * 0.5))) {
      recentIds.shift();
    }
    return picked;
  }

  function pickDistractors(word: GtaVocabWord, count: number, field: 'english' | 'german'): string[] {
    const seen = new Set<string>([normText(word[field])]);
    const out: string[] = [];
    for (const w of shuffleArr(vocabPool)) {
      if (w.id === word.id) continue;
      const val = w[field].trim();
      const n = normText(val);
      if (!n || seen.has(n)) continue;
      seen.add(n);
      out.push(val);
      if (out.length >= count) break;
    }
    for (const fb of FALLBACK_WORDS) {
      if (out.length >= count) break;
      const val = fb[field];
      const n = normText(val);
      if (!seen.has(n)) {
        seen.add(n);
        out.push(val);
      }
    }
    return out;
  }

  /* ---------- Spawn Mission Drop Zones, Traffic, Police ---------- */
  function spawnMission() {
    const word = pickWord();
    currentWord = word;
    askGermanToEnglish = Math.random() < 0.65;
    const field = askGermanToEnglish ? 'english' : 'german';
    const zoneCount = district >= 2 ? 4 : 3;
    const distractors = pickDistractors(word, zoneCount - 1, field);
    const options = shuffleArr([
      { label: word[field].trim(), isCorrect: true },
      ...distractors.map((label) => ({ label, isCorrect: false })),
    ]);

    // Choose intersections at medium driving distance (not right on top of car, not all clustered)
    const eligible = shuffleArr(
      intersections.filter((pt) => {
        const d = Math.hypot(pt.x - car.x, pt.y - car.y);
        return d > 270 && d < 1250;
      })
    );
    const chosenPts: Array<{ x: number; y: number }> = [];
    for (const pt of eligible) {
      if (chosenPts.every((other) => Math.hypot(other.x - pt.x, other.y - pt.y) > 360)) {
        chosenPts.push(pt);
        if (chosenPts.length >= zoneCount) break;
      }
    }
    while (chosenPts.length < zoneCount) {
      const fallback = intersections[Math.floor(Math.random() * intersections.length)];
      if (!chosenPts.includes(fallback)) chosenPts.push(fallback);
    }

    const zoneColors = ['#38bdf8', '#facc15', '#f472b6', '#34d399'];
    dropZones = options.map((opt, i) => ({
      id: i + 1,
      x: chosenPts[i].x,
      y: chosenPts[i].y,
      radius: 44,
      label: opt.label,
      isCorrect: opt.isCorrect,
      color: zoneColors[i % zoneColors.length],
      pulse: Math.random() * Math.PI * 2,
    }));

    if (!askGermanToEnglish) {
      speakEnglish(word.english);
    }
    updateHud();
  }

  function spawnTraffic() {
    traffic = [];
    const colors = ['#facc15', '#60a5fa', '#cbd5e1', '#fb923c', '#4ade80', '#f87171', '#a78bfa'];
    for (let i = 0; i < 12; i++) {
      const horiz = i % 2 === 0;
      const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
      if (horiz) {
        const row = Math.floor(Math.random() * (BLOCK_ROWS + 1));
        const roadCenterY = ROAD_W * 0.5 + row * (BLOCK_H + ROAD_W);
        const laneY = roadCenterY + (dir === 1 ? 26 : -26);
        traffic.push({
          x: Math.random() * WORLD_W,
          y: laneY,
          angle: dir === 1 ? 0 : Math.PI,
          speed: 105 + Math.random() * 60,
          targetSpeed: 105 + Math.random() * 60,
          w: 40,
          h: 20,
          color: colors[i % colors.length],
          axis: 'h',
          dir,
          laneCoord: laneY,
          hitCooldown: 0,
        });
      } else {
        const col = Math.floor(Math.random() * (BLOCK_COLS + 1));
        const roadCenterX = ROAD_W * 0.5 + col * (BLOCK_W + ROAD_W);
        const laneX = roadCenterX + (dir === 1 ? -26 : 26);
        traffic.push({
          x: laneX,
          y: Math.random() * WORLD_H,
          angle: dir === 1 ? Math.PI * 0.5 : -Math.PI * 0.5,
          speed: 100 + Math.random() * 55,
          targetSpeed: 100 + Math.random() * 55,
          w: 40,
          h: 20,
          color: colors[i % colors.length],
          axis: 'v',
          dir,
          laneCoord: laneX,
          hitCooldown: 0,
        });
      }
    }
  }

  function syncPoliceCount() {
    const desired = Math.min(3, wanted + (district >= 3 ? 1 : 0));
    while (police.length < desired) {
      const farInter = intersections
        .slice()
        .sort((a, b) => Math.hypot(b.x - car.x, b.y - car.y) - Math.hypot(a.x - car.x, a.y - car.y));
      const spawn = farInter[Math.floor(Math.random() * Math.min(5, farInter.length))];
      police.push({
        x: spawn.x,
        y: spawn.y,
        vx: 0,
        vy: 0,
        angle: 0,
        speed: 0,
        sirenPhase: Math.random() * Math.PI * 2,
        ramCooldown: 0,
      });
    }
    if (police.length > desired) {
      police.length = desired;
    }
  }

  function spawnPickups() {
    pickups = [];
    const pts = shuffleArr(intersections).slice(0, 6);
    const kinds: Array<'nitro' | 'repair' | 'cash'> = ['nitro', 'cash', 'nitro', 'repair', 'cash', 'nitro'];
    pts.forEach((p, idx) => {
      pickups.push({
        x: p.x + (Math.random() - 0.5) * 44,
        y: p.y + (Math.random() - 0.5) * 44,
        kind: kinds[idx % kinds.length],
        bob: Math.random() * Math.PI * 2,
      });
    });
  }

  function spawnBurst(x: number, y: number, count: number, colors: string[], speedMax = 210) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 30 + Math.random() * speedMax;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 2.5 + Math.random() * 5,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
      });
    }
  }

  function addFloat(x: number, y: number, text: string, color: string) {
    floatTexts.push({ x, y, vy: -42, text, color, life: 1.15, maxLife: 1.15 });
  }

  /* ---------- HUD ---------- */
  function updateHud() {
    const distDef = DISTRICTS[(district - 1) % DISTRICTS.length];
    if (elDistrict) elDistrict.textContent = `BEZIRK ${district} · ${distDef.name} (${deliveriesInDistrict}/5)`;
    if (elArmor) {
      let s = '';
      for (let i = 0; i < maxArmor; i++) s += i < armor ? '🛡️' : '▪️';
      elArmor.textContent = s;
    }
    if (elWanted) {
      elWanted.textContent = wanted > 0 ? '★'.repeat(wanted) + '☆'.repeat(4 - wanted) : '☆☆☆☆';
      elWanted.classList.toggle('is-alert', wanted > 0);
    }
    if (elTimer) {
      elTimer.textContent = `⏱ ${Math.ceil(Math.max(0, missionTimer))}s`;
      elTimer.classList.toggle('is-low', missionTimer <= 9);
    }
    if (elScore) elScore.textContent = String(score);
    if (elMult) {
      const mult = Math.min(5, 1 + Math.floor(combo / 2));
      elMult.textContent = combo >= 2 ? `RESPEKT ×${mult} · SERIE ${combo}` : 'NEON-CITY TURBO';
    }
    if (elQuestDir && elQuestPrompt && currentWord) {
      elQuestDir.textContent = askGermanToEnglish
        ? 'FAHRE ZU (ENGLISCH) · R = VORLESEN'
        : 'FAHRE ZU (DEUTSCH) · R = VORLESEN';
      elQuestPrompt.textContent = askGermanToEnglish ? currentWord.german : currentWord.english;
    }
    if (elNitroFill) elNitroFill.style.width = `${Math.max(0, Math.min(100, nitro))}%`;
    if (elNitroVal) elNitroVal.textContent = `${Math.round(nitro)}%`;
  }

  function updateBestLine() {
    if (!elBestLine) return;
    const best = typeof window.topGtaHighscore === 'function' ? window.topGtaHighscore() : 0;
    elBestLine.textContent =
      best > 0 ? `Bester Score in Neon-City: ${best} Punkte` : 'Starte deine erste Vokabel-Spritztour!';
  }

  /* ---------- Collision Against City Buildings ---------- */
  function resolveBuildingCollision(entity: { x: number; y: number; vx?: number; vy?: number }, radius: number): boolean {
    let hit = false;
    entity.x = Math.max(radius + 14, Math.min(WORLD_W - radius - 14, entity.x));
    entity.y = Math.max(radius + 14, Math.min(WORLD_H - radius - 14, entity.y));

    for (const b of blocks) {
      if (b.isPark) continue;
      const closestX = Math.max(b.x, Math.min(entity.x, b.x + b.w));
      const closestY = Math.max(b.y, Math.min(entity.y, b.y + b.h));
      const dx = entity.x - closestX;
      const dy = entity.y - closestY;
      const distSq = dx * dx + dy * dy;
      if (distSq < radius * radius) {
        hit = true;
        const dist = Math.sqrt(distSq) || 0.001;
        const overlap = radius - dist;
        const nx = dx / dist;
        const ny = dy / dist;
        entity.x += nx * overlap;
        entity.y += ny * overlap;
        if (entity.vx !== undefined && entity.vy !== undefined) {
          const dot = entity.vx * nx + entity.vy * ny;
          if (dot < 0) {
            entity.vx -= 1.4 * dot * nx;
            entity.vy -= 1.4 * dot * ny;
          }
        }
      }
    }
    return hit;
  }

  /* ---------- Damage, Last Chance & Game Over ---------- */
  function damageCar(reason: string) {
    if (phase !== 'playing' || car.invuln > 0) return;
    armor = Math.max(0, armor - 1);
    car.invuln = 1.3;
    damageFlash = 0.36;
    cam.shake = 12;
    audio.bump();
    spawnBurst(car.x, car.y, 18, ['#ef4444', '#f97316', '#facc15']);
    addFloat(car.x, car.y - 24, '-1 🛡️', '#fca5a5');
    showFeedback(reason, 'bad', 1800);
    updateHud();

    if (armor <= 0) {
      if (!lastChanceUsed) {
        openLastChance();
      } else {
        endRun();
      }
    }
  }

  function openLastChance() {
    lastChanceUsed = true;
    phase = 'lastchance';
    paused = false;
    if (elHud) elHud.hidden = true;
    if (elLcScreen) elLcScreen.hidden = false;

    lcWords = [];
    const seen = new Set<string>();
    for (let i = 0; i < 14 && lcWords.length < 3; i++) {
      const w = pickWord();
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
    if (elLcProgress) elLcProgress.textContent = `Werkstatt-Code ${lcIndex + 1} von 3`;
    if (elLcWord) elLcWord.textContent = w.german;
    if (elLcHint) elLcHint.textContent = 'Tippe die englische Übersetzung für Pay-n-Spray Reparatur!';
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
    const ok = matchesTranslation(val, w.english);
    if (typeof window.recordAnswer === 'function') {
      window.recordAnswer(w.id, ok, { name: playerName, lifeQuarters: 1, score: 0 });
    }
    if (ok) {
      audio.deliverGood();
      lcIndex++;
      if (lcIndex >= lcWords.length) {
        armor = 3;
        wanted = 0;
        police = [];
        missionTimer = Math.max(missionTimer, 24);
        nitro = 100;
        car.invuln = 2.0;
        phase = 'playing';
        if (elLcScreen) elLcScreen.hidden = true;
        if (elHud) elHud.hidden = false;
        showBanner('🔧 PAY-N-SPRAY! AUTO REPARIERT & FAHNDUNG WEG!', 1900);
        spawnMission();
        updateHud();
      } else {
        renderLcWord();
      }
    } else {
      audio.deliverWrong();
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

    if (typeof window.saveGtaHighscore === 'function' && score > 0) {
      window.saveGtaHighscore(playerName, score);
    }
    updateBestLine();
    const acc = totalCorrect + totalWrong > 0 ? Math.round((totalCorrect / (totalCorrect + totalWrong)) * 100) : 0;
    if (elOverStats) {
      elOverStats.textContent = `Punkte: ${score} · Bezirk: ${district} · Richtige Ziele: ${totalCorrect} (${acc}%) · Beste Serie: ${bestCombo}`;
    }
  }

  function resetRun() {
    loadVocab();
    recentIds = [];
    score = 0;
    district = 1;
    deliveriesInDistrict = 0;
    totalCorrect = 0;
    totalWrong = 0;
    combo = 0;
    bestCombo = 0;
    armor = maxArmor;
    wanted = 0;
    cleanStreak = 0;
    missionTimer = 36;
    nitro = 100;
    lastChanceUsed = false;

    car.x = intersections[6].x;
    car.y = intersections[6].y;
    car.vx = 0;
    car.vy = 0;
    car.angle = 0;
    car.speed = 0;
    car.invuln = 0;

    cam.x = car.x;
    cam.y = car.y;
    cam.zoom = 1;
    cam.shake = 0;

    skids = [];
    particles = [];
    floatTexts = [];
    police = [];
    spawnTraffic();
    spawnPickups();

    phase = 'playing';
    paused = false;
    if (elStartScreen) elStartScreen.hidden = true;
    if (elLcScreen) elLcScreen.hidden = true;
    if (elOverScreen) elOverScreen.hidden = true;
    if (elPauseVeil) elPauseVeil.hidden = true;
    if (elHud) elHud.hidden = false;

    showBanner('🏎️ BEZIRK 1: DOWNTOWN — FAHRE ZUR RICHTIGEN ÜBERSETZUNG!', 1800);
    spawnMission();
    updateHud();
  }

  /* ---------- Simulation Step ---------- */
  function update(dt: number) {
    if (phase !== 'playing' || paused) {
      // Gently orbit camera on start screen
      if (phase === 'start') {
        const t = performance.now() * 0.0002;
        cam.x = WORLD_W * 0.5 + Math.cos(t) * 260;
        cam.y = WORLD_H * 0.5 + Math.sin(t * 0.8) * 180;
      }
      return;
    }

    missionTimer -= dt;
    if (missionTimer <= 0) {
      missionTimer = 0;
      if (!lastChanceUsed) {
        openLastChance();
      } else {
        endRun();
      }
      return;
    }

    if (car.invuln > 0) car.invuln = Math.max(0, car.invuln - dt);
    if (damageFlash > 0) damageFlash = Math.max(0, damageFlash - dt);
    if (cam.shake > 0) cam.shake = Math.max(0, cam.shake - dt * 32);

    // Steering & Driving Input
    const up = keys.has('KeyW') || keys.has('ArrowUp') || touchState.up;
    const down = keys.has('KeyS') || keys.has('ArrowDown') || touchState.down;
    const left = keys.has('KeyA') || keys.has('ArrowLeft') || touchState.left;
    const right = keys.has('KeyD') || keys.has('ArrowRight') || touchState.right;
    const driftKey = keys.has('Space') || touchState.drift;
    const nitroKey = keys.has('ShiftLeft') || keys.has('ShiftRight') || touchState.nitro;

    let throttle = 0;
    let steer = 0;
    if (up) throttle += 1;
    if (down) throttle -= 1;
    if (left) steer -= 1;
    if (right) steer += 1;

    // Optional Pointer Hold-to-Drive on Canvas
    if (pointerTarget && throttle === 0 && steer === 0) {
      const worldPtrX = cam.x + (pointerTarget.x - VIEW_W * 0.5) / cam.zoom;
      const worldPtrY = cam.y + (pointerTarget.y - VIEW_H * 0.5) / cam.zoom;
      const dx = worldPtrX - car.x;
      const dy = worldPtrY - car.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 28) {
        const desired = Math.atan2(dy, dx);
        let diff = desired - car.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        steer = Math.max(-1, Math.min(1, diff * 2.2));
        throttle = 1;
      }
    }

    car.boosting = nitroKey && nitro > 2 && throttle >= 0;
    if (car.boosting) {
      nitro = Math.max(0, nitro - 34 * dt);
      if (Math.random() < 0.25) audio.nitro();
    } else {
      nitro = Math.min(100, nitro + 7.5 * dt);
    }

    const fwdX = Math.cos(car.angle);
    const fwdY = Math.sin(car.angle);
    const rightX = -fwdY;
    const rightY = fwdX;

    const fwdSpeed = car.vx * fwdX + car.vy * fwdY;
    const latSpeed = car.vx * rightX + car.vy * rightY;

    const maxSpd = (car.boosting ? 560 : 395) + district * 14;
    const accel = car.boosting ? 780 : 520;
    const brakeForce = 440;

    let newFwd = fwdSpeed;
    if (throttle > 0) {
      newFwd += accel * dt;
    } else if (throttle < 0) {
      newFwd -= brakeForce * dt;
    } else {
      newFwd *= Math.pow(0.24, dt);
    }
    newFwd = Math.max(-175, Math.min(maxSpd, newFwd));

    // Steering responsiveness (stronger when moving, sharper with handbrake drift)
    const speedFactor = Math.min(1, Math.abs(newFwd) / 95);
    const turnDir = newFwd >= -5 ? 1 : -1;
    const turnRate = (driftKey ? 4.3 : 3.25) * speedFactor;
    car.angle += steer * turnRate * turnDir * dt;

    // Lateral grip (handbrake reduces lateral grip for genuine GTA2 power-sliding!)
    const grip = driftKey ? 0.88 : 0.72;
    const newLat = latSpeed * Math.pow(grip, dt * 60);
    car.drifting = (driftKey && Math.abs(newFwd) > 130) || Math.abs(newLat) > 78;

    const nFwdX = Math.cos(car.angle);
    const nFwdY = Math.sin(car.angle);
    const nRightX = -nFwdY;
    const nRightY = nFwdX;

    const prevX = car.x;
    const prevY = car.y;
    car.vx = nFwdX * newFwd + nRightX * newLat;
    car.vy = nFwdY * newFwd + nRightY * newLat;
    car.speed = Math.hypot(car.vx, car.vy);

    car.x += car.vx * dt;
    car.y += car.vy * dt;

    const hitWall = resolveBuildingCollision(car, 17);
    if (hitWall && car.speed > 210) {
      cam.shake = Math.max(cam.shake, 5);
      audio.bump();
      spawnBurst(car.x, car.y, 7, ['#fde047', '#fb923c', '#ffffff'], 130);
    }

    // Skidmarks & Smoke when drifting
    if (car.drifting) {
      const rearX = car.x - nFwdX * 15;
      const rearY = car.y - nFwdY * 15;
      const prevRearX = prevX - nFwdX * 15;
      const prevRearY = prevY - nFwdY * 15;
      for (const side of [-8, 8]) {
        skids.push({
          x1: prevRearX + nRightX * side,
          y1: prevRearY + nRightY * side,
          x2: rearX + nRightX * side,
          y2: rearY + nRightY * side,
          alpha: 0.42,
        });
      }
      if (skids.length > 260) skids.splice(0, skids.length - 260);
      if (Math.random() < 0.7) {
        particles.push({
          x: rearX + (Math.random() - 0.5) * 14,
          y: rearY + (Math.random() - 0.5) * 14,
          vx: -car.vx * 0.15 + (Math.random() - 0.5) * 35,
          vy: -car.vy * 0.15 + (Math.random() - 0.5) * 35,
          r: 5 + Math.random() * 5,
          color: '#e2e8f0',
          life: 0.36,
          maxLife: 0.36,
        });
      }
    }

    // Nitro exhaust flames
    if (car.boosting) {
      const exhaustX = car.x - nFwdX * 22;
      const exhaustY = car.y - nFwdY * 22;
      particles.push({
        x: exhaustX + (Math.random() - 0.5) * 6,
        y: exhaustY + (Math.random() - 0.5) * 6,
        vx: -nFwdX * 160 + (Math.random() - 0.5) * 40,
        vy: -nFwdY * 160 + (Math.random() - 0.5) * 40,
        r: 4 + Math.random() * 4,
        color: Math.random() < 0.5 ? '#38bdf8' : '#fef08a',
        life: 0.2,
        maxLife: 0.2,
      });
    }

    // Smooth GTA2 Camera Follow + Lookahead + Speed Zoom
    const lookX = car.x + car.vx * 0.24;
    const lookY = car.y + car.vy * 0.24;
    cam.x += (lookX - cam.x) * Math.min(1, dt * 6.5);
    cam.y += (lookY - cam.y) * Math.min(1, dt * 6.5);
    const desiredZoom = 1.0 - Math.min(0.18, (car.speed / 560) * 0.18);
    cam.zoom += (desiredZoom - cam.zoom) * Math.min(1, dt * 3.5);

    // Check Vocabulary Drop-Zones!
    for (const z of dropZones) {
      z.pulse += dt * 4.5;
      if (Math.hypot(car.x - z.x, car.y - z.y) < z.radius + 12) {
        const word = currentWord;
        if (z.isCorrect) {
          totalCorrect++;
          combo++;
          cleanStreak++;
          if (combo > bestCombo) bestCombo = combo;

          const mult = Math.min(5, 1 + Math.floor(combo / 2));
          const pts = (140 + Math.round(missionTimer * 4) + district * 35) * mult;
          score += pts;
          missionTimer = Math.min(45, missionTimer + 12);
          nitro = Math.min(100, nitro + 40);

          if (word && typeof window.recordAnswer === 'function') {
            window.recordAnswer(word.id, true, { name: playerName, lifeQuarters: 1, score: 0 });
          }
          if (word && askGermanToEnglish) {
            speakEnglish(word.english);
          }

          audio.deliverGood();
          spawnBurst(z.x, z.y, 28, ['#fde047', '#38bdf8', '#4ade80', '#ffffff'], 240);
          addFloat(z.x, z.y - 28, `+${pts} · +12s`, '#fef08a');

          if (wanted > 0 && cleanStreak >= 2) {
            wanted = Math.max(0, wanted - 1);
            cleanStreak = 0;
            syncPoliceCount();
            showFeedback('★ Fahndungslevel gesunken! Polizei abgeschüttelt!', 'info', 1700);
          } else {
            showFeedback(
              word ? `✓ Abgeliefert! ${word.german} = ${word.english}` : '✓ Volltreffer!',
              'good',
              1500
            );
          }

          deliveriesInDistrict++;
          if (deliveriesInDistrict >= 5) {
            deliveriesInDistrict = 0;
            district++;
            armor = Math.min(maxArmor, armor + 1);
            score += 300;
            audio.districtUp();
            const dName = DISTRICTS[(district - 1) % DISTRICTS.length].name;
            showBanner(`🏆 BEZIRK ${district}: ${dName}! +300 BONUS & +1 🛡️`, 2100);
            spawnPickups();
            syncPoliceCount();
          }

          spawnMission();
        } else {
          // Wrong drop-zone!
          totalWrong++;
          combo = 0;
          cleanStreak = 0;
          wanted = Math.min(4, wanted + 1);
          syncPoliceCount();
          if (word && typeof window.recordAnswer === 'function') {
            window.recordAnswer(word.id, false, { name: playerName, lifeQuarters: 1, score: 0 });
          }
          audio.deliverWrong();
          spawnBurst(z.x, z.y, 22, ['#ef4444', '#3b82f6', '#facc15'], 220);
          addFloat(z.x, z.y - 24, 'FALSCH! ★ POLIZEI!', '#fca5a5');
          const rightAns = word
            ? `✕ Falsch! Richtig: ${askGermanToEnglish ? word.english : word.german} (Polizei verfolgt dich!)`
            : '✕ Falsches Ziel! Polizei alarmiert!';
          damageCar(rightAns);
          if (phase === 'playing') {
            spawnMission();
          }
        }
        break;
      }
    }

    // Update Pickups
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i];
      p.bob += dt * 5;
      if (Math.hypot(car.x - p.x, car.y - p.y) < 30) {
        audio.pickup();
        if (p.kind === 'nitro') {
          nitro = 100;
          addFloat(p.x, p.y - 16, '⚡ NITRO VOLL!', '#38bdf8');
        } else if (p.kind === 'repair') {
          armor = Math.min(maxArmor, armor + 1);
          addFloat(p.x, p.y - 16, '🔧 +1 SCHUTZ', '#4ade80');
        } else {
          score += 120;
          addFloat(p.x, p.y - 16, '💵 +120', '#fde047');
        }
        spawnBurst(p.x, p.y, 12, ['#fde047', '#38bdf8', '#4ade80'], 150);
        pickups.splice(i, 1);
      }
    }

    // Update Traffic Cars
    for (const tc of traffic) {
      if (tc.hitCooldown > 0) tc.hitCooldown = Math.max(0, tc.hitCooldown - dt);
      if (tc.axis === 'h') {
        tc.x += tc.dir * tc.speed * dt;
        if (tc.x > WORLD_W + 60) tc.x = -60;
        if (tc.x < -60) tc.x = WORLD_W + 60;
      } else {
        tc.y += tc.dir * tc.speed * dt;
        if (tc.y > WORLD_H + 60) tc.y = -60;
        if (tc.y < -60) tc.y = WORLD_H + 60;
      }

      const d = Math.hypot(car.x - tc.x, car.y - tc.y);
      if (d < 30 && tc.hitCooldown <= 0) {
        tc.hitCooldown = 0.7;
        const nx = (car.x - tc.x) / (d || 1);
        const ny = (car.y - tc.y) / (d || 1);
        car.vx += nx * 160;
        car.vy += ny * 160;
        cam.shake = Math.max(cam.shake, 6);
        audio.bump();
        spawnBurst((car.x + tc.x) * 0.5, (car.y + tc.y) * 0.5, 10, ['#fde047', '#fb923c', '#ffffff'], 160);
      }
    }

    // Update Pursuing Police Cruisers
    for (const cop of police) {
      cop.sirenPhase += dt * 14;
      if (cop.ramCooldown > 0) cop.ramCooldown = Math.max(0, cop.ramCooldown - dt);

      const dx = car.x - cop.x;
      const dy = car.y - cop.y;
      const desired = Math.atan2(dy, dx);
      let diff = desired - cop.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      cop.angle += Math.max(-3.6 * dt, Math.min(3.6 * dt, diff * 3.8 * dt));

      const copSpd = 235 + wanted * 26 + district * 14;
      cop.vx += (Math.cos(cop.angle) * copSpd - cop.vx) * Math.min(1, dt * 3.2);
      cop.vy += (Math.sin(cop.angle) * copSpd - cop.vy) * Math.min(1, dt * 3.2);
      cop.x += cop.vx * dt;
      cop.y += cop.vy * dt;
      resolveBuildingCollision(cop, 18);

      const dist = Math.hypot(car.x - cop.x, car.y - cop.y);
      if (dist < 32 && cop.ramCooldown <= 0) {
        cop.ramCooldown = 1.6;
        const nx = (car.x - cop.x) / (dist || 1);
        const ny = (car.y - cop.y) / (dist || 1);
        car.vx += nx * 240;
        car.vy += ny * 240;
        damageCar('🚔 Polizei hat dich gerammt! Nutze Nitro [Shift] zum Entkommen!');
      }
    }

    // Update Particles & Floats
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const f = floatTexts[i];
      f.life -= dt;
      if (f.life <= 0) {
        floatTexts.splice(i, 1);
        continue;
      }
      f.y += f.vy * dt;
    }

    updateHud();
  }

  /* ---------- Rendering (Authentic GTA 2 2.5D Top-Down Look) ---------- */
  function drawCarShape(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    angle: number,
    w: number,
    h: number,
    bodyColor: string,
    stripeColor: string | null,
    isPolice = false,
    sirenPhase = 0
  ) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);

    // Drop shadow
    c.fillStyle = 'rgba(0, 0, 0, 0.42)';
    c.fillRect(-w * 0.5 + 3, -h * 0.5 + 4, w, h);

    // Headlight cones
    const beam = c.createLinearGradient(w * 0.45, 0, w * 0.45 + 78, 0);
    beam.addColorStop(0, 'rgba(254, 249, 195, 0.42)');
    beam.addColorStop(1, 'rgba(254, 249, 195, 0)');
    c.fillStyle = beam;
    c.beginPath();
    c.moveTo(w * 0.45, -h * 0.35);
    c.lineTo(w * 0.45 + 78, -h * 1.15);
    c.lineTo(w * 0.45 + 78, h * 1.15);
    c.lineTo(w * 0.45, h * 0.35);
    c.closePath();
    c.fill();

    // Car chassis
    c.fillStyle = bodyColor;
    c.strokeStyle = '#090d16';
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(-w * 0.5, -h * 0.5, w, h, 5);
    c.fill();
    c.stroke();

    // Racing stripe
    if (stripeColor) {
      c.fillStyle = stripeColor;
      c.fillRect(-w * 0.46, -2.5, w * 0.92, 5);
    }

    // Windshield & Cabin Roof
    c.fillStyle = '#0f172a';
    c.fillRect(-w * 0.24, -h * 0.38, w * 0.46, h * 0.76);
    c.fillStyle = isPolice ? '#f8fafc' : bodyColor;
    c.fillRect(-w * 0.14, -h * 0.3, w * 0.24, h * 0.6);

    // Taillights & Headlights
    c.fillStyle = '#fef08a';
    c.fillRect(w * 0.43, -h * 0.38, 3, 4);
    c.fillRect(w * 0.43, h * 0.38 - 4, 3, 4);
    c.fillStyle = '#ef4444';
    c.fillRect(-w * 0.48, -h * 0.36, 2.5, 4);
    c.fillRect(-w * 0.48, h * 0.36 - 4, 2.5, 4);

    // Flashing Police Lightbar!
    if (isPolice) {
      const redOn = Math.sin(sirenPhase) > 0;
      c.fillStyle = redOn ? '#ef4444' : '#3b82f6';
      c.fillRect(-3, -h * 0.32, 6, h * 0.32);
      c.fillStyle = redOn ? '#3b82f6' : '#ef4444';
      c.fillRect(-3, 0, 6, h * 0.32);

      // Glow flash
      const glow = c.createRadialGradient(0, 0, 3, 0, 0, 38);
      glow.addColorStop(0, redOn ? 'rgba(239, 68, 68, 0.5)' : 'rgba(59, 130, 246, 0.5)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = glow;
      c.beginPath();
      c.arc(0, 0, 38, 0, Math.PI * 2);
      c.fill();
    }

    c.restore();
  }

  function render() {
    if (!ctx) return;
    ctx.save();
    ctx.fillStyle = '#141a24';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Apply Camera Transform
    ctx.save();
    const shakeX = cam.shake > 0.2 ? (Math.random() - 0.5) * cam.shake : 0;
    const shakeY = cam.shake > 0.2 ? (Math.random() - 0.5) * cam.shake : 0;
    ctx.translate(VIEW_W * 0.5 + shakeX, VIEW_H * 0.5 + shakeY);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);

    // 1. Asphalt Road Surface
    ctx.fillStyle = '#1e2532';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    // 2. Road Markings (Double yellow lines + Crosswalks)
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
    ctx.lineWidth = 3;
    ctx.setLineDash([22, 18]);
    for (let r = 0; r <= BLOCK_ROWS; r++) {
      const y = ROAD_W * 0.5 + r * (BLOCK_H + ROAD_W);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WORLD_W, y);
      ctx.stroke();
    }
    for (let c = 0; c <= BLOCK_COLS; c++) {
      const x = ROAD_W * 0.5 + c * (BLOCK_W + ROAD_W);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, WORLD_H);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Zebra Crosswalks at Intersections
    ctx.fillStyle = 'rgba(226, 232, 240, 0.26)';
    for (const inter of intersections) {
      for (let s = -40; s <= 40; s += 16) {
        ctx.fillRect(inter.x + s - 4, inter.y - ROAD_W * 0.44, 8, 16);
        ctx.fillRect(inter.x + s - 4, inter.y + ROAD_W * 0.44 - 16, 8, 16);
        ctx.fillRect(inter.x - ROAD_W * 0.44, inter.y + s - 4, 16, 8);
        ctx.fillRect(inter.x + ROAD_W * 0.44 - 16, inter.y + s - 4, 16, 8);
      }
    }

    // 3. Persistent Tire Skidmarks
    ctx.lineWidth = 3;
    for (const sm of skids) {
      ctx.strokeStyle = `rgba(10, 12, 18, ${sm.alpha})`;
      ctx.beginPath();
      ctx.moveTo(sm.x1, sm.y1);
      ctx.lineTo(sm.x2, sm.y2);
      ctx.stroke();
    }

    // 4. Sidewalks & Parks (Ground Level)
    for (const b of blocks) {
      ctx.fillStyle = '#475569';
      ctx.fillRect(b.x - 14, b.y - 14, b.w + 28, b.h + 28);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x - 14, b.y - 14, b.w + 28, b.h + 28);

      if (b.isPark) {
        ctx.fillStyle = '#1f4d36';
        ctx.fillRect(b.x, b.y, b.w, b.h);
        // Park diagonal paths
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(b.x, b.y + b.h * 0.5);
        ctx.lineTo(b.x + b.w, b.y + b.h * 0.5);
        ctx.moveTo(b.x + b.w * 0.5, b.y);
        ctx.lineTo(b.x + b.w * 0.5, b.y + b.h);
        ctx.stroke();

        for (const t of b.trees) {
          ctx.fillStyle = 'rgba(0,0,0,0.3)';
          ctx.beginPath();
          ctx.arc(t.x + 4, t.y + 5, t.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#15803d';
          ctx.beginPath();
          ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.arc(t.x - 3, t.y - 3, t.r * 0.62, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 5. Vocabulary Drop-Zones (Glowing Street Targets!)
    for (const z of dropZones) {
      const r = z.radius + Math.sin(z.pulse) * 5;
      ctx.save();
      const grad = ctx.createRadialGradient(z.x, z.y, 6, z.x, z.y, r * 1.45);
      grad.addColorStop(0, `${z.color}66`);
      grad.addColorStop(0.7, `${z.color}22`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(z.x, z.y, r * 1.45, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = z.color;
      ctx.lineWidth = 3.5;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(z.x, z.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 6. Pickups
    for (const p of pickups) {
      const py = p.y + Math.sin(p.bob) * 3;
      ctx.save();
      ctx.fillStyle =
        p.kind === 'nitro' ? '#0284c7' : p.kind === 'repair' ? '#16a34a' : '#ca8a04';
      ctx.beginPath();
      ctx.arc(p.x, py, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(p.kind === 'nitro' ? '⚡' : p.kind === 'repair' ? '🔧' : '$', p.x, py + 1);
      ctx.restore();
    }

    // 7. Traffic, Police & Player Cars
    for (const tc of traffic) {
      drawCarShape(ctx, tc.x, tc.y, tc.angle, tc.w, tc.h, tc.color, null);
    }
    for (const cop of police) {
      drawCarShape(ctx, cop.x, cop.y, cop.angle, 44, 22, '#0f172a', '#f8fafc', true, cop.sirenPhase);
    }

    const distDef = DISTRICTS[(district - 1) % DISTRICTS.length];
    if (!(car.invuln > 0 && Math.floor(car.invuln * 14) % 2 === 0)) {
      drawCarShape(ctx, car.x, car.y, car.angle, car.w, car.h, distDef.carColor, distDef.stripe);
    }

    // 8. Particles
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 9. GTA 2 Signature 2.5D Extruded Buildings (drawn OVER streets for dramatic depth!)
    for (const b of blocks) {
      if (b.isPark) continue;
      const cx = b.x + b.w * 0.5;
      const cy = b.y + b.h * 0.5;
      const ox = (cx - cam.x) * b.height;
      const oy = (cy - cam.y) * b.height;
      const rx = b.x + ox;
      const ry = b.y + oy;

      // Building walls connecting ground base to extruded rooftop
      ctx.fillStyle = b.wallColor;
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1.5;

      // Top/Bottom/Left/Right extruded walls
      const drawWall = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, x4: number, y4: number) => {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x3, y3);
        ctx.lineTo(x4, y4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      };

      if (oy > 0) drawWall(b.x, b.y, b.x + b.w, b.y, rx + b.w, ry, rx, ry);
      if (oy < 0) drawWall(b.x, b.y + b.h, b.x + b.w, b.y + b.h, rx + b.w, ry + b.h, rx, ry + b.h);
      if (ox > 0) drawWall(b.x, b.y, b.x, b.y + b.h, rx, ry + b.h, rx, ry);
      if (ox < 0) drawWall(b.x + b.w, b.y, b.x + b.w, b.y + b.h, rx + b.w, ry + b.h, rx + b.w, ry);

      // Rooftop Slab
      ctx.fillStyle = b.roofColor;
      ctx.fillRect(rx, ry, b.w, b.h);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(rx, ry, b.w, b.h);

      // Rooftop AC units & skylight details
      ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.fillRect(rx + 22, ry + 22, b.w - 44, b.h - 44);
      ctx.fillStyle = '#475569';
      ctx.fillRect(rx + 36, ry + 36, 48, 34);
      ctx.fillRect(rx + b.w - 86, ry + b.h - 68, 46, 32);

      // Neon Rooftop Trim
      if (b.hasSign) {
        ctx.strokeStyle = b.accentColor;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(rx + 10, ry + 10, b.w - 20, b.h - 20);
      }

      // Helipad on central tower
      if (b.hasHelipad) {
        const hx = rx + b.w * 0.5;
        const hy = ry + b.h * 0.5;
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(hx, hy, 44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.font = '800 34px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('H', hx, hy + 2);
      }
    }

    // 10. Drop-Zone Vocabulary Banners (drawn ABOVE buildings so ALWAYS 100% readable!)
    for (const z of dropZones) {
      ctx.save();
      const text = z.label;
      const fontSize = text.length > 16 ? 13 : 15;
      ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
      const tw = ctx.measureText(text).width;
      const bw = Math.max(96, tw + 24);
      const bh = 30;
      const bx = z.x - bw * 0.5;
      const by = z.y - 54;

      ctx.fillStyle = 'rgba(9, 14, 26, 0.94)';
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 8);
      ctx.fill();
      ctx.strokeStyle = z.color;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.fillStyle = '#fffbeb';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, z.x, by + bh * 0.5 + 0.5);
      ctx.restore();
    }

    // 11. Floating Score Texts
    for (const f of floatTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    ctx.restore(); // End world camera

    // 12. GTA 2 Edge Radar Arrows pointing to off-screen Vocabulary Zones!
    if (phase === 'playing') {
      for (const z of dropZones) {
        const sx = (z.x - cam.x) * cam.zoom + VIEW_W * 0.5;
        const sy = (z.y - cam.y) * cam.zoom + VIEW_H * 0.5;
        const margin = 46;
        if (sx < 24 || sx > VIEW_W - 24 || sy < 72 || sy > VIEW_H - 24) {
          const ang = Math.atan2(sy - VIEW_H * 0.5, sx - VIEW_W * 0.5);
          const ax = Math.max(margin, Math.min(VIEW_W - margin, VIEW_W * 0.5 + Math.cos(ang) * (VIEW_W * 0.44)));
          const ay = Math.max(82, Math.min(VIEW_H - margin, VIEW_H * 0.5 + Math.sin(ang) * (VIEW_H * 0.42)));

          ctx.save();
          ctx.translate(ax, ay);
          ctx.rotate(ang);
          ctx.fillStyle = z.color;
          ctx.strokeStyle = '#090d16';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(14, 0);
          ctx.lineTo(-9, -8);
          ctx.lineTo(-5, 0);
          ctx.lineTo(-9, 8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      // 13. Classic GTA 2 Minimap (bottom-right corner)
      const mmW = 148;
      const mmH = 112;
      const mmX = VIEW_W - mmW - 14;
      const mmY = VIEW_H - mmH - 14;
      ctx.save();
      ctx.fillStyle = 'rgba(9, 15, 28, 0.86)';
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(mmX, mmY, mmW, mmH, 8);
      ctx.fill();
      ctx.stroke();

      const sx = (mmW - 12) / WORLD_W;
      const sy = (mmH - 12) / WORLD_H;

      // Mini city blocks
      for (const b of blocks) {
        ctx.fillStyle = b.isPark ? '#166534' : '#334155';
        ctx.fillRect(mmX + 6 + b.x * sx, mmY + 6 + b.y * sy, b.w * sx, b.h * sy);
      }
      // Mini Drop-Zones
      for (const z of dropZones) {
        ctx.fillStyle = z.color;
        ctx.beginPath();
        ctx.arc(mmX + 6 + z.x * sx, mmY + 6 + z.y * sy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      // Mini Police
      for (const cop of police) {
        ctx.fillStyle = Math.sin(cop.sirenPhase) > 0 ? '#ef4444' : '#3b82f6';
        ctx.beginPath();
        ctx.arc(mmX + 6 + cop.x * sx, mmY + 6 + cop.y * sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      // Mini Player Car
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(mmX + 6 + car.x * sx, mmY + 6 + car.y * sy, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Damage vignette
    if (damageFlash > 0) {
      ctx.fillStyle = `rgba(220, 38, 38, ${damageFlash * 0.6})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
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

  /* ---------- Events ---------- */
  function togglePause() {
    if (phase !== 'playing') return;
    paused = !paused;
    if (elPauseVeil) elPauseVeil.hidden = !paused;
    updateTopButtons();
  }

  function returnToMenu() {
    close();
    if (typeof window.showMenu === 'function') window.showMenu();
  }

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
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(ev.code)) {
      ev.preventDefault();
    }
    keys.add(ev.code);
    if (ev.code === 'KeyR' && currentWord) {
      speakEnglish(currentWord.english);
    }
  });

  window.addEventListener('keyup', (ev) => {
    keys.delete(ev.code);
  });

  // Canvas pointer hold-to-steer
  canvas.addEventListener('pointerdown', (ev) => {
    if (phase !== 'playing' || paused) return;
    const rect = canvas.getBoundingClientRect();
    pointerTarget = {
      x: ((ev.clientX - rect.left) / Math.max(1, rect.width)) * VIEW_W,
      y: ((ev.clientY - rect.top) / Math.max(1, rect.height)) * VIEW_H,
    };
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (!pointerTarget || phase !== 'playing' || paused) return;
    const rect = canvas.getBoundingClientRect();
    pointerTarget = {
      x: ((ev.clientX - rect.left) / Math.max(1, rect.width)) * VIEW_W,
      y: ((ev.clientY - rect.top) / Math.max(1, rect.height)) * VIEW_H,
    };
  });
  const clearPtr = () => {
    pointerTarget = null;
  };
  canvas.addEventListener('pointerup', clearPtr);
  canvas.addEventListener('pointercancel', clearPtr);
  canvas.addEventListener('pointerleave', clearPtr);

  // Touch buttons
  for (const btn of touchBtns) {
    const ctrl = btn.dataset.gtaCtrl as keyof typeof touchState | undefined;
    if (!ctrl) continue;
    const setVal = (v: boolean) => {
      touchState[ctrl] = v;
      btn.classList.toggle('is-pressed', v);
    };
    btn.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      setVal(true);
    });
    btn.addEventListener('pointerup', () => setVal(false));
    btn.addEventListener('pointercancel', () => setVal(false));
    btn.addEventListener('pointerleave', () => setVal(false));
  }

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
  elPauseBtn?.addEventListener('click', togglePause);
  elQuestBtn?.addEventListener('click', () => {
    if (currentWord) speakEnglish(currentWord.english);
  });
  elStartBtn?.addEventListener('click', resetRun);
  elRetryBtn?.addEventListener('click', resetRun);
  elLcForm?.addEventListener('submit', handleLcSubmit);

  function open(name: string) {
    playerName = (name || 'Spieler').trim() || 'Spieler';
    isOpen = true;
    phase = 'start';
    paused = false;
    keys.clear();
    pointerTarget = null;

    shell!.hidden = false;
    document.body.classList.add('gta-playing');
    if (elPlayerLabel) elPlayerLabel.textContent = `🏎️ ${playerName}`;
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
    keys.clear();
    pointerTarget = null;
    window.cancelAnimationFrame(rafId);
    shell!.hidden = true;
    document.body.classList.remove('gta-playing');
    if (typeof window.speechSynthesis !== 'undefined') {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  window.GtaGame = { open, close };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initGta2Game);
} else {
  initGta2Game();
}
