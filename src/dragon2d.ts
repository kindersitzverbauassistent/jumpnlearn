import bgValleyUrl from './assets/images/dragon_bg_valley_1796737542096.jpg';
import wyvernUrl from './assets/images/dragon_sprite_wyvern_1796737542165.jpg';
import goblinUrl from './assets/images/dragon_sprite_goblin_1796737544794.jpg';
import knightUrl from './assets/images/dragon_sprite_knight_1796737797945.jpg';
import bossUrl from './assets/images/dragon_sprite_boss_1796737547219.jpg';

/* ============================================================================
   DRACHENFEUER 2D — Fast 2D Canvas Vocabulary Dragon Shooter + Shooting Boss
   ============================================================================ */

interface VocabWord {
  id: string;
  german: string;
  english: string;
  right?: number;
  wrong?: number;
  category?: string;
}

declare global {
  interface Window {
    DragonGame?: {
      open: (playerName: string) => void;
      close: () => void;
    };
    wordsForPlayer?: (name: string) => VocabWord[];
    wordCategory?: (word: VocabWord) => string;
    recordAnswer?: (
      id: string,
      correct: boolean,
      meta: { name: string; lifeQuarters: number; score: number }
    ) => void;
    saveDragonHighscore?: (name: string, score: number, level: number) => void;
    topDragonHighscore?: () => { name: string; score: number; level?: number } | null;
    showMenu?: () => void;
  }
}

const LOGICAL_W = 960;
const LOGICAL_H = 540;

const FALLBACK_WORDS: VocabWord[] = [
  { id: 'fb-1', german: 'der Drache', english: 'dragon' },
  { id: 'fb-2', german: 'das Feuer', english: 'fire' },
  { id: 'fb-3', german: 'der Himmel', english: 'sky' },
  { id: 'fb-4', german: 'die Wolke', english: 'cloud' },
  { id: 'fb-5', german: 'der Berg', english: 'mountain' },
  { id: 'fb-6', german: 'die Brücke', english: 'bridge' },
  { id: 'fb-7', german: 'das Schloss', english: 'castle' },
  { id: 'fb-8', german: 'der Ritter', english: 'knight' },
  { id: 'fb-9', german: 'der Flügel', english: 'wing' },
  { id: 'fb-10', german: 'das Gold', english: 'gold' },
  { id: 'fb-11', german: 'der Fluss', english: 'river' },
  { id: 'fb-12', german: 'der Wald', english: 'forest' },
  { id: 'fb-13', german: 'der Sturm', english: 'storm' },
  { id: 'fb-14', german: 'der Blitz', english: 'lightning' },
  { id: 'fb-15', german: 'das Eis', english: 'ice' },
  { id: 'fb-16', german: 'der Schild', english: 'shield' },
  { id: 'fb-17', german: 'das Schwert', english: 'sword' },
  { id: 'fb-18', german: 'der Schatz', english: 'treasure' },
];

type UpgradeKey = 'flame' | 'wings' | 'armor' | 'mana' | 'magic' | 'greed';

interface UpgradeDef {
  key: UpgradeKey;
  title: string;
  desc: string;
  max: number;
  baseCost: number;
  stepCost: number;
}

const UPGRADES: UpgradeDef[] = [
  {
    key: 'flame',
    title: '🔥 Drachenodem',
    desc: 'Schnellere Feuerbälle & +25% Bonuspunkte pro Treffer.',
    max: 5,
    baseCost: 55,
    stepCost: 45,
  },
  {
    key: 'wings',
    title: '💨 Sturmschwingen',
    desc: 'Fliege & weiche Boss-Geschossen +18% wendiger aus.',
    max: 5,
    baseCost: 50,
    stepCost: 40,
  },
  {
    key: 'armor',
    title: '🛡 Goldschuppen',
    desc: '+1 maximales Herz und sofort +1 Herz geheilt.',
    max: 4,
    baseCost: 75,
    stepCost: 65,
  },
  {
    key: 'mana',
    title: '🌋 Glutherz',
    desc: '+25% mehr Drachenglut pro Treffer & schnellere Regeneration.',
    max: 5,
    baseCost: 55,
    stepCost: 45,
  },
  {
    key: 'magic',
    title: '✨ Urkräfte',
    desc: 'Längerer Eisodem und günstigere Drachenkräfte.',
    max: 5,
    baseCost: 65,
    stepCost: 50,
  },
  {
    key: 'greed',
    title: '🪙 Schatzsucher',
    desc: '+30% mehr Gold durch Treffer & besiegte Endgegner.',
    max: 5,
    baseCost: 50,
    stepCost: 45,
  },
];

const BOSS_NAMES = [
  'BLUTDRACHE IGNIS',
  'GLUTKÖNIG VULKAN',
  'STURMWYRM ARKON',
  'EISENFLAMME DRAKOS',
  'SCHATTENDRACHE MORGATH',
];

const LEVEL_TINTS = [
  { sky: 'rgba(56, 189, 248, 0.04)', name: 'Sonnental' },
  { sky: 'rgba(245, 158, 11, 0.14)', name: 'Goldene Abendglut' },
  { sky: 'rgba(99, 102, 241, 0.22)', name: 'Dämmerungsgipfel' },
  { sky: 'rgba(16, 185, 129, 0.16)', name: 'Smaragdsturm' },
  { sky: 'rgba(220, 38, 38, 0.18)', name: 'Feuerhorizont' },
];

/* ---------- Sprite Loader with Border Flood-Fill Chroma-Key ---------- */
interface SpriteSet {
  bg: HTMLImageElement | null;
  player: HTMLCanvasElement | null;
  goblin: HTMLCanvasElement | null;
  knight: HTMLCanvasElement | null;
  boss: HTMLCanvasElement | null;
  loaded: boolean;
}

function keyOutSprite(
  img: HTMLImageElement,
  mode: 'white' | 'black',
  flipX: boolean
): HTMLCanvasElement {
  const maxDim = 512;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(1, Math.round((img.naturalWidth || 256) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || 256) * scale));

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return c;

  ctx.save();
  if (flipX) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(img, 0, 0, w, h);
  ctx.restore();

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const visited = new Uint8Array(w * h);
  const isBg = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const matchesBg = (idx: number): boolean => {
    const o = idx * 4;
    const r = d[o];
    const g = d[o + 1];
    const b = d[o + 2];
    if (mode === 'white') {
      const minC = Math.min(r, g, b);
      const maxC = Math.max(r, g, b);
      return minC > 224 && maxC - minC < 28;
    } else {
      const maxC = Math.max(r, g, b);
      return maxC < 26;
    }
  };

  const enqueue = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const idx = y * w + x;
    if (visited[idx]) return;
    if (matchesBg(idx)) {
      visited[idx] = 1;
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    enqueue(x, 0);
    enqueue(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueue(0, y);
    enqueue(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx / w) | 0;
    enqueue(x + 1, y);
    enqueue(x - 1, y);
    enqueue(x, y + 1);
    enqueue(x, y - 1);
  }

  // Clear flood-filled background
  for (let i = 0; i < w * h; i++) {
    if (isBg[i]) {
      d[i * 4 + 3] = 0;
    }
  }

  // Soft 1-pixel edge de-fringe around removed background
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (isBg[idx]) continue;
      if (isBg[idx - 1] || isBg[idx + 1] || isBg[idx - w] || isBg[idx + w]) {
        const o = idx * 4;
        const r = d[o];
        const g = d[o + 1];
        const b = d[o + 2];
        if (mode === 'white') {
          const lum = (r + g + b) / 3;
          if (lum > 185) {
            const factor = Math.max(0, Math.min(1, (242 - lum) / 57));
            d[o + 3] = Math.round(d[o + 3] * factor);
          }
        } else {
          const lum = (r + g + b) / 3;
          if (lum < 48) {
            const factor = Math.max(0, Math.min(1, (lum - 10) / 38));
            d[o + 3] = Math.round(d[o + 3] * factor);
          }
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // Tightly crop transparent margins so hitbox & drawing scale cleanly
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX <= minX || maxY <= minY) return c;

  const pad = 4;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(w - 1, maxX + pad);
  maxY = Math.min(h - 1, maxY + pad);
  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;

  const cropped = document.createElement('canvas');
  cropped.width = cw;
  cropped.height = ch;
  const cctx = cropped.getContext('2d');
  if (cctx) {
    cctx.drawImage(c, minX, minY, cw, ch, 0, 0, cw, ch);
  }
  return cropped;
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${url}`));
    img.src = url;
  });
}

/* ---------- Web Audio Sound Engine ---------- */
class DragonAudio {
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

  private tone(
    freq: number,
    endFreq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    delay = 0
  ) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  public fire() {
    this.tone(440, 140, 0.16, 'sawtooth', 0.11);
    this.tone(680, 240, 0.12, 'triangle', 0.08, 0.02);
  }

  public hitGood() {
    this.tone(523.25, 659.25, 0.12, 'triangle', 0.13);
    this.tone(659.25, 1046.5, 0.18, 'sine', 0.13, 0.07);
  }

  public hitBad() {
    this.tone(200, 75, 0.28, 'sawtooth', 0.14);
    this.tone(140, 62, 0.25, 'square', 0.09, 0.05);
  }

  public bossCharge() {
    this.tone(180, 520, 0.34, 'sawtooth', 0.075);
  }

  public bossShoot() {
    this.tone(360, 110, 0.22, 'sawtooth', 0.11);
    this.tone(240, 85, 0.2, 'square', 0.06, 0.03);
  }

  public bossHit() {
    this.tone(180, 58, 0.32, 'sawtooth', 0.15);
    this.tone(520, 880, 0.22, 'triangle', 0.11, 0.06);
  }

  public bossDefeat() {
    [440, 554.37, 659.25, 880].forEach((f, i) => {
      this.tone(f, f * 1.02, 0.26, 'triangle', 0.12, i * 0.08);
    });
  }

  public spellFrost() {
    this.tone(1100, 420, 0.36, 'sine', 0.12);
    this.tone(1480, 760, 0.3, 'triangle', 0.09, 0.05);
  }

  public spellBolt() {
    this.tone(920, 140, 0.24, 'sawtooth', 0.13);
    this.tone(1280, 320, 0.18, 'square', 0.08, 0.04);
  }

  public spellHeal() {
    this.tone(392, 523.25, 0.18, 'sine', 0.11);
    this.tone(523.25, 783.99, 0.24, 'sine', 0.11, 0.1);
  }

  public upgrade() {
    this.tone(587.33, 880, 0.15, 'triangle', 0.11);
    this.tone(880, 1174.66, 0.2, 'sine', 0.11, 0.09);
  }
}

/* ---------- Game Entity Types ---------- */
interface EnemyTarget {
  id: number;
  lane: number;
  kind: 'goblin' | 'knight';
  x: number;
  y: number;
  baseY: number;
  w: number;
  h: number;
  speed: number;
  label: string;
  isCorrect: boolean;
  bobPhase: number;
  alive: boolean;
  hitFlash: number;
  shootCooldown: number;
  charging: number;
}

interface PlayerFireball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetId: number | null;
  radius: number;
  life: number;
  isBossBeam: boolean;
  color: string;
}

interface EnemyProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  kind: 'boss-orb' | 'boss-meteor' | 'enemy-bolt';
  life: number;
  spin: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity?: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}

interface CloudPuff {
  x: number;
  y: number;
  scale: number;
  speed: number;
  alpha: number;
}

interface BossEntity {
  active: boolean;
  name: string;
  x: number;
  targetX: number;
  y: number;
  vy: number;
  hp: number;
  maxHp: number;
  shootTimer: number;
  chargeTimer: number;
  patternIndex: number;
  hitFlash: number;
  bobPhase: number;
  enraged: boolean;
}

/* ---------- Normalization Helpers ---------- */
function normalizeAnswer(raw: string): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/^(to|a|an|the|der|die|das|ein|eine)\s+/i, '')
    .replace(/[.,!?;:()'"`´’-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function answerMatches(input: string, target: string): boolean {
  const normIn = normalizeAnswer(input);
  if (!normIn) return false;
  const variants = String(target || '')
    .split(/[\/,;]+/)
    .map((v) => normalizeAnswer(v))
    .filter(Boolean);
  if (variants.includes(normIn)) return true;
  const rawVariants = String(target || '')
    .split(/[\/,;]+/)
    .map((v) => v.trim().toLowerCase().replace(/\s+/g, ' '));
  return rawVariants.includes(input.trim().toLowerCase().replace(/\s+/g, ' '));
}

function shuffle<T>(arr: T[]): T[] {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/* ============================================================================
   MAIN GAME CONTROLLER
   ============================================================================ */
function initDragon2D() {
  const shell = document.getElementById('dragon-shell');
  const stage = document.getElementById('dr-stage');
  const canvasEl = document.getElementById('dr-canvas') as HTMLCanvasElement | null;
  if (!shell || !stage || !canvasEl) return;

  const ctx = canvasEl.getContext('2d');
  if (!ctx) return;

  // DOM References
  const elPlayerLabel = document.getElementById('dr-player-label');
  const elBackBtn = document.getElementById('dr-back-btn');
  const elVoiceBtn = document.getElementById('dr-voice-btn');
  const elMuteBtn = document.getElementById('dr-mute-btn');
  const elPauseBtn = document.getElementById('dr-pause-btn');

  const elHud = document.getElementById('dr-hud');
  const elHudLevel = document.getElementById('dr-hud-level');
  const elHudHearts = document.getElementById('dr-hud-hearts');
  const elHudGold = document.getElementById('dr-hud-gold');
  const elHudQuest = document.getElementById('dr-hud-quest');
  const elHudDir = document.getElementById('dr-hud-dir');
  const elHudPrompt = document.getElementById('dr-hud-prompt');
  const elHudScore = document.getElementById('dr-hud-score');
  const elHudCombo = document.getElementById('dr-hud-combo');
  const elBossBar = document.getElementById('dr-boss-bar');
  const elBossLabel = document.getElementById('dr-boss-label');
  const elBossFill = document.getElementById('dr-boss-fill');
  const elWaveBanner = document.getElementById('dr-wave-banner');
  const elFeedback = document.getElementById('dr-feedback');
  const elPauseVeil = document.getElementById('dr-pause-veil');

  const elStartScreen = document.getElementById('dr-start');
  const elBestLine = document.getElementById('dr-best-line');
  const elStartBtn = document.getElementById('dr-start-btn');
  const elStartBack = document.getElementById('dr-start-back');

  const elUpgradeScreen = document.getElementById('dr-upgrade');
  const elUpEyebrow = document.getElementById('dr-up-eyebrow');
  const elUpTitle = document.getElementById('dr-up-title');
  const elUpGold = document.getElementById('dr-up-gold');
  const elUpRank = document.getElementById('dr-up-rank');
  const elUpGrid = document.getElementById('dr-upgrade-grid');
  const elNextLevelBtn = document.getElementById('dr-next-level-btn');

  const elLcScreen = document.getElementById('dr-lastchance');
  const elLcProgress = document.getElementById('dr-lc-progress');
  const elLcWord = document.getElementById('dr-lc-word');
  const elLcForm = document.getElementById('dr-lc-form') as HTMLFormElement | null;
  const elLcInput = document.getElementById('dr-lc-input') as HTMLInputElement | null;
  const elLcHint = document.getElementById('dr-lc-hint');

  const elOverScreen = document.getElementById('dr-over');
  const elOverStats = document.getElementById('dr-over-stats');
  const elRetryBtn = document.getElementById('dr-retry-btn');
  const elOverBack = document.getElementById('dr-over-back');

  const elManaValue = document.getElementById('dr-mana-value');
  const elManaFill = document.getElementById('dr-mana-fill');
  const elSpellFrost = document.getElementById('dr-spell-frost') as HTMLButtonElement | null;
  const elSpellBolt = document.getElementById('dr-spell-bolt') as HTMLButtonElement | null;
  const elSpellHeal = document.getElementById('dr-spell-heal') as HTMLButtonElement | null;

  const audio = new DragonAudio();

  // Sprites
  const sprites: SpriteSet = {
    bg: null,
    player: null,
    goblin: null,
    knight: null,
    boss: null,
    loaded: false,
  };

  let spriteLoadPromise: Promise<void> | null = null;
  function ensureSpritesLoaded(): Promise<void> {
    if (sprites.loaded) return Promise.resolve();
    if (spriteLoadPromise) return spriteLoadPromise;
    spriteLoadPromise = Promise.allSettled([
      loadImage(bgValleyUrl),
      loadImage(wyvernUrl),
      loadImage(goblinUrl),
      loadImage(knightUrl),
      loadImage(bossUrl),
    ]).then((results) => {
      if (results[0].status === 'fulfilled') sprites.bg = results[0].value;
      if (results[1].status === 'fulfilled') {
        sprites.player = keyOutSprite(results[1].value, 'white', true);
      }
      if (results[2].status === 'fulfilled') {
        sprites.goblin = keyOutSprite(results[2].value, 'white', true);
      }
      if (results[3].status === 'fulfilled') {
        sprites.knight = keyOutSprite(results[3].value, 'white', false);
      }
      if (results[4].status === 'fulfilled') {
        sprites.boss = keyOutSprite(results[4].value, 'black', false);
      }
      sprites.loaded = true;
    });
    return spriteLoadPromise;
  }

  // Runtime State
  let isOpen = false;
  let phase: 'start' | 'playing' | 'upgrade' | 'lastchance' | 'gameover' = 'start';
  let paused = false;
  let voiceEnabled = true;
  let playerName = 'Spieler';

  let score = 0;
  let gold = 0;
  let level = 1;
  let wavesCompleted = 0;
  let wavesPerLevel = 5;
  let hearts = 4;
  let maxHearts = 4;
  let combo = 0;
  let bestCombo = 0;
  let totalCorrect = 0;
  let totalWrong = 0;
  let bossesDefeated = 0;
  let mana = 45;
  const maxMana = 100;
  let lastChanceUsed = false;

  const upgrades: Record<UpgradeKey, number> = {
    flame: 0,
    wings: 0,
    armor: 0,
    mana: 0,
    magic: 0,
    greed: 0,
  };

  // Player Dragon Physics
  const player = {
    x: 145,
    y: LOGICAL_H * 0.5,
    vx: 0,
    vy: 0,
    targetX: 145,
    targetY: LOGICAL_H * 0.5,
    pointerActive: false,
    tilt: 0,
    flapPhase: 0,
    invuln: 0,
    fireFlash: 0,
    hitFlash: 0,
    mouthX: 215,
    mouthY: LOGICAL_H * 0.5,
  };

  // Boss Entity
  const boss: BossEntity = {
    active: false,
    name: BOSS_NAMES[0],
    x: LOGICAL_W + 170,
    targetX: LOGICAL_W - 148,
    y: LOGICAL_H * 0.48,
    vy: 85,
    hp: 5,
    maxHp: 5,
    shootTimer: 1.5,
    chargeTimer: 0,
    patternIndex: 0,
    hitFlash: 0,
    bobPhase: 0,
    enraged: false,
  };

  // Active Wave & Vocabulary
  let vocabPool: VocabWord[] = [];
  let recentIds: string[] = [];
  let currentWord: VocabWord | null = null;
  let askGermanToEnglish = true;
  let nextEnemyId = 1;
  let enemies: EnemyTarget[] = [];
  let fireballs: PlayerFireball[] = [];
  let enemyShots: EnemyProjectile[] = [];
  let particles: Particle[] = [];
  let floatTexts: FloatingText[] = [];
  let clouds: CloudPuff[] = [];

  let frostTimer = 0;
  let waveCooldown = 0;
  let screenShake = 0;
  let damageFlash = 0;
  let scrollX = 0;
  let feedbackTimeout: number | null = null;
  let bannerTimeout: number | null = null;

  // Last Chance State
  let lcWords: VocabWord[] = [];
  let lcIndex = 0;

  // Input State
  const keys = new Set<string>();
  let hoveredEnemyId: number | null = null;

  // Animation Loop
  let rafId = 0;
  let lastTs = 0;

  // Initialize clouds
  for (let i = 0; i < 8; i++) {
    clouds.push({
      x: Math.random() * LOGICAL_W,
      y: 45 + Math.random() * 175,
      scale: 0.65 + Math.random() * 0.9,
      speed: 14 + Math.random() * 22,
      alpha: 0.25 + Math.random() * 0.28,
    });
  }

  /* ---------- Speech Synthesis ---------- */
  function speakEnglish(text: string) {
    if (!voiceEnabled || !text || typeof window.speechSynthesis === 'undefined') return;
    try {
      window.speechSynthesis.cancel();
      const firstVariant = text.split(/[\/,;]+/)[0].trim();
      const u = new SpeechSynthesisUtterance(firstVariant);
      u.lang = 'en-US';
      u.rate = 0.96;
      window.speechSynthesis.speak(u);
    } catch {
      // ignore speech synthesis restrictions
    }
  }

  function updateVoiceButton() {
    if (!elVoiceBtn) return;
    elVoiceBtn.textContent = voiceEnabled ? '🗣 Stimme: An' : '🗣 Stimme: Aus';
    elVoiceBtn.setAttribute('aria-pressed', voiceEnabled ? 'true' : 'false');
  }

  function updateMuteButton() {
    if (!elMuteBtn) return;
    elMuteBtn.textContent = audio.muted ? '🔇 Stumm' : '🔊 Ton';
    elMuteBtn.setAttribute('aria-pressed', audio.muted ? 'true' : 'false');
  }

  /* ---------- Vocabulary Selection ---------- */
  function loadVocabPool() {
    let words: VocabWord[] = [];
    if (typeof window.wordsForPlayer === 'function') {
      try {
        words = window.wordsForPlayer(playerName) || [];
      } catch {
        words = [];
      }
    }
    const valid = words.filter((w) => w && w.german && w.english);
    vocabPool = valid.length >= 6 ? valid : [...valid, ...FALLBACK_WORDS];
  }

  function pickNextWord(): VocabWord {
    if (vocabPool.length === 0) loadVocabPool();
    const candidates = vocabPool.filter((w) => !recentIds.includes(w.id));
    const pool = candidates.length >= 4 ? candidates : vocabPool;

    let totalWeight = 0;
    const weights = pool.map((w) => {
      const cat = typeof window.wordCategory === 'function' ? window.wordCategory(w) : 'soLala';
      const weight = cat === 'nochNicht' ? 6 : cat === 'soLala' ? 3 : 1;
      totalWeight += weight;
      return weight;
    });

    let r = Math.random() * totalWeight;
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

  function pickDistractors(correct: VocabWord, count: number, targetField: 'english' | 'german'): string[] {
    const correctNorm = normalizeAnswer(correct[targetField]);
    const pool = shuffle(vocabPool);
    const out: string[] = [];
    const seen = new Set<string>([correctNorm]);

    for (const w of pool) {
      if (w.id === correct.id) continue;
      const val = w[targetField].trim();
      const norm = normalizeAnswer(val);
      if (!norm || seen.has(norm)) continue;
      seen.add(norm);
      out.push(val);
      if (out.length >= count) break;
    }

    for (const fb of FALLBACK_WORDS) {
      if (out.length >= count) break;
      const val = fb[targetField];
      const norm = normalizeAnswer(val);
      if (!seen.has(norm)) {
        seen.add(norm);
        out.push(val);
      }
    }
    return out;
  }

  /* ---------- HUD & Banners ---------- */
  function showBanner(text: string, durationMs = 1500) {
    if (!elWaveBanner) return;
    elWaveBanner.textContent = text;
    elWaveBanner.hidden = false;
    if (bannerTimeout) window.clearTimeout(bannerTimeout);
    bannerTimeout = window.setTimeout(() => {
      if (elWaveBanner) elWaveBanner.hidden = true;
    }, durationMs);
  }

  function showFeedback(text: string, tone: 'good' | 'bad' | 'info' = 'info', durationMs = 1700) {
    if (!elFeedback) return;
    elFeedback.textContent = text;
    elFeedback.className = `dr-feedback is-${tone}`;
    elFeedback.hidden = false;
    if (feedbackTimeout) window.clearTimeout(feedbackTimeout);
    feedbackTimeout = window.setTimeout(() => {
      if (elFeedback) elFeedback.hidden = true;
    }, durationMs);
  }

  function spellCost(base: number): number {
    return Math.max(20, base - upgrades.magic * 4);
  }

  function updateHud() {
    if (elHudLevel) {
      elHudLevel.textContent = boss.active
        ? `LVL ${level} · BOSS`
        : `LVL ${level} · ${wavesCompleted}/${wavesPerLevel}`;
    }
    if (elHudHearts) {
      let s = '';
      for (let i = 0; i < maxHearts; i++) {
        s += i < hearts ? '❤️' : '🖤';
      }
      elHudHearts.textContent = s;
    }
    if (elHudGold) elHudGold.textContent = `🪙 ${gold}`;
    if (elHudScore) elHudScore.textContent = String(score);
    if (elHudCombo) {
      elHudCombo.textContent =
        combo >= 2 ? `SERIE ×${combo} 🔥` : boss.active ? 'WEICHE AUS & TRIFF!' : 'DRACHENFLUG 2D';
    }

    if (elHudDir && elHudPrompt && currentWord) {
      elHudDir.textContent = askGermanToEnglish
        ? 'ÜBERSETZE INS ENGLISCHE (R = VORLESEN)'
        : 'ÜBERSETZE INS DEUTSCHE (R = VORLESEN)';
      elHudPrompt.textContent = askGermanToEnglish ? currentWord.german : currentWord.english;
    }

    if (elBossBar && elBossLabel && elBossFill) {
      elBossBar.hidden = !boss.active;
      if (boss.active) {
        const pct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));
        elBossLabel.textContent = `${boss.name}${boss.enraged ? ' · WÜTEND!' : ''} (${boss.hp}/${boss.maxHp})`;
        elBossFill.style.width = `${pct}%`;
      }
    }

    const frostCost = spellCost(40);
    const boltCost = spellCost(50);
    const healCost = spellCost(65);
    if (elManaValue) elManaValue.textContent = `${Math.floor(mana)} / ${maxMana}`;
    if (elManaFill) elManaFill.style.width = `${Math.min(100, (mana / maxMana) * 100)}%`;

    if (elSpellFrost) {
      elSpellFrost.disabled = phase !== 'playing' || paused || mana < frostCost;
      const span = elSpellFrost.querySelector('span');
      if (span) span.textContent = `[Q] · ${frostCost} Glut · Eis & Schüsse weg`;
    }
    if (elSpellBolt) {
      const hasWrong = enemies.some((e) => e.alive && !e.isCorrect);
      elSpellBolt.disabled = phase !== 'playing' || paused || mana < boltCost || !hasWrong;
      const span = elSpellBolt.querySelector('span');
      if (span) span.textContent = `[F] · ${boltCost} Glut · 1 Falscher weg`;
    }
    if (elSpellHeal) {
      elSpellHeal.disabled = phase !== 'playing' || paused || mana < healCost || hearts >= maxHearts;
      const span = elSpellHeal.querySelector('span');
      if (span) span.textContent = `[E] · ${healCost} Glut · +1 Herz`;
    }
  }

  function updateBestLine() {
    if (!elBestLine) return;
    const top = typeof window.topDragonHighscore === 'function' ? window.topDragonHighscore() : null;
    if (top && top.score > 0) {
      elBestLine.textContent = `Rekord: ${top.score} Punkte (${top.name}${top.level ? `, Level ${top.level}` : ''})`;
    } else {
      elBestLine.textContent = 'Starte deinen ersten schnellen Drachenflug!';
    }
  }

  /* ---------- Particles & Floating Texts ---------- */
  function spawnBurst(
    x: number,
    y: number,
    count: number,
    colors: string[],
    speedMin = 50,
    speedMax = 240,
    radiusMin = 3,
    radiusMax = 8,
    life = 0.55
  ) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        radius: radiusMin + Math.random() * (radiusMax - radiusMin),
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1,
        life: life * (0.65 + Math.random() * 0.5),
        maxLife: life,
      });
    }
  }

  function addFloatText(x: number, y: number, text: string, color: string, size = 18) {
    floatTexts.push({
      x,
      y,
      vy: -54,
      text,
      color,
      life: 1.05,
      maxLife: 1.05,
      size,
    });
  }

  /* ---------- Wave & Boss Spawning ---------- */
  function spawnVocabWave(isBossEscort = false) {
    const word = pickNextWord();
    currentWord = word;
    askGermanToEnglish = Math.random() < 0.65;

    const targetField = askGermanToEnglish ? 'english' : 'german';
    const laneCount = isBossEscort ? (level >= 3 ? 4 : 3) : level >= 2 ? 4 : 3;
    const distractors = pickDistractors(word, laneCount - 1, targetField);

    const choices = shuffle([
      { label: word[targetField].trim(), isCorrect: true },
      ...distractors.map((label) => ({ label, isCorrect: false })),
    ]);

    const topY = isBossEscort ? 148 : 132;
    const botY = isBossEscort ? 448 : 458;
    const laneStep = laneCount > 1 ? (botY - topY) / (laneCount - 1) : 0;

    // Brisk, exciting speed that scales smoothly per level
    const baseSpeed = isBossEscort
      ? Math.min(230, 122 + (level - 1) * 16)
      : Math.min(248, 134 + (level - 1) * 18);

    enemies = choices.map((ch, idx) => {
      const kind: 'goblin' | 'knight' = (idx + level) % 2 === 0 ? 'goblin' : 'knight';
      const laneY = topY + idx * laneStep;
      const startX = isBossEscort ? boss.targetX - 72 + idx * 24 : LOGICAL_W + 78 + idx * 26;
      return {
        id: nextEnemyId++,
        lane: idx,
        kind,
        x: startX,
        y: laneY,
        baseY: laneY,
        w: kind === 'goblin' ? 114 : 104,
        h: kind === 'goblin' ? 78 : 82,
        speed: baseSpeed * (0.94 + Math.random() * 0.14),
        label: ch.label,
        isCorrect: ch.isCorrect,
        bobPhase: Math.random() * Math.PI * 2,
        alive: true,
        hitFlash: 0,
        // On Level 2+, non-boss enemies occasionally fire a dodgeable bolt!
        shootCooldown:
          !isBossEscort && level >= 2 ? 1.8 + Math.random() * 2.4 : 999,
        charging: 0,
      };
    });

    if (!askGermanToEnglish) {
      speakEnglish(word.english);
    }
    updateHud();
  }

  function startBossBattle() {
    boss.active = true;
    boss.name = BOSS_NAMES[(level - 1) % BOSS_NAMES.length];
    boss.maxHp = 4 + level;
    boss.hp = boss.maxHp;
    boss.x = LOGICAL_W + 170;
    boss.targetX = LOGICAL_W - 142;
    boss.y = LOGICAL_H * 0.5;
    boss.vy = 92 + level * 14;
    boss.shootTimer = 1.35;
    boss.chargeTimer = 0;
    boss.patternIndex = 0;
    boss.hitFlash = 0;
    boss.enraged = false;

    enemyShots = [];
    enemies = [];
    audio.bossCharge();
    showBanner(`🔥 ENDGEGNER: ${boss.name}! WEICHE SEINEN SCHÜSSEN AUS!`, 2300);
    showFeedback('Weiche den Boss-Feuerbällen aus und schieße auf die richtige Vokabel!', 'info', 2600);
    spawnVocabWave(true);
    updateHud();
  }

  function startLevel(lvl: number) {
    level = lvl;
    wavesCompleted = 0;
    wavesPerLevel = 5 + Math.min(3, Math.floor((level - 1) / 2));
    boss.active = false;
    enemies = [];
    fireballs = [];
    enemyShots = [];
    frostTimer = 0;
    waveCooldown = 0.45;
    phase = 'playing';
    paused = false;

    if (elStartScreen) elStartScreen.hidden = true;
    if (elUpgradeScreen) elUpgradeScreen.hidden = true;
    if (elLcScreen) elLcScreen.hidden = true;
    if (elOverScreen) elOverScreen.hidden = true;
    if (elPauseVeil) elPauseVeil.hidden = true;
    if (elHud) elHud.hidden = false;

    const tint = LEVEL_TINTS[(level - 1) % LEVEL_TINTS.length];
    showBanner(`LEVEL ${level} · ${tint.name.toUpperCase()}`, 1600);
    spawnVocabWave(false);
    updateHud();
  }

  function resetRun() {
    loadVocabPool();
    recentIds = [];
    score = 0;
    gold = 0;
    level = 1;
    wavesCompleted = 0;
    combo = 0;
    bestCombo = 0;
    totalCorrect = 0;
    totalWrong = 0;
    bossesDefeated = 0;
    maxHearts = 4;
    hearts = 4;
    mana = 45;
    lastChanceUsed = false;

    (Object.keys(upgrades) as UpgradeKey[]).forEach((k) => {
      upgrades[k] = 0;
    });

    player.x = 148;
    player.y = LOGICAL_H * 0.5;
    player.targetX = 148;
    player.targetY = LOGICAL_H * 0.5;
    player.vx = 0;
    player.vy = 0;
    player.invuln = 0;
    player.fireFlash = 0;
    player.hitFlash = 0;

    particles = [];
    floatTexts = [];
    fireballs = [];
    enemyShots = [];
    startLevel(1);
  }

  /* ---------- Combat & Answering ---------- */
  function takePlayerDamage(reason: string) {
    if (phase !== 'playing' || player.invuln > 0) return;
    hearts = Math.max(0, hearts - 1);
    combo = 0;
    player.invuln = 1.25;
    player.hitFlash = 0.4;
    damageFlash = 0.38;
    screenShake = 12;
    audio.hitBad();
    spawnBurst(player.x + 20, player.y, 18, ['#ef4444', '#f97316', '#fde047'], 80, 260);
    addFloatText(player.x + 20, player.y - 34, '-1 ❤️', '#fca5a5', 22);
    showFeedback(reason, 'bad', 1900);
    updateHud();

    if (hearts <= 0) {
      if (!lastChanceUsed) {
        openLastChance();
      } else {
        endRun();
      }
    }
  }

  function fireAtEnemy(enemy: EnemyTarget) {
    if (phase !== 'playing' || paused || !enemy.alive) return;
    audio.fire();
    player.fireFlash = 0.28;

    const spd = 760 + upgrades.flame * 85;
    const dx = enemy.x - player.mouthX;
    const dy = enemy.y - player.mouthY;
    const dist = Math.hypot(dx, dy) || 1;
    fireballs.push({
      x: player.mouthX,
      y: player.mouthY,
      vx: (dx / dist) * spd,
      vy: (dy / dist) * spd,
      targetId: enemy.id,
      radius: 13 + upgrades.flame * 1.5,
      life: 1.5,
      isBossBeam: false,
      color: upgrades.flame >= 3 ? '#38bdf8' : '#fb923c',
    });

    spawnBurst(player.mouthX, player.mouthY, 8, ['#fef08a', '#fb923c', '#ef4444'], 60, 180, 2, 5, 0.25);
  }

  function resolveEnemyHit(enemy: EnemyTarget) {
    if (!enemy.alive || phase !== 'playing') return;
    enemy.alive = false;
    const word = currentWord;

    if (enemy.isCorrect) {
      totalCorrect++;
      combo++;
      if (combo > bestCombo) bestCombo = combo;

      const flameMult = 1 + upgrades.flame * 0.25;
      const greedMult = 1 + upgrades.greed * 0.3;
      const pts = Math.round((110 + combo * 18 + level * 15) * flameMult);
      const earnedGold = Math.round((16 + Math.min(18, combo * 2) + level * 3) * greedMult);
      const manaGain = Math.round((16 + upgrades.mana * 4));

      score += pts;
      gold += earnedGold;
      mana = Math.min(maxMana, mana + manaGain);

      if (word && typeof window.recordAnswer === 'function') {
        window.recordAnswer(word.id, true, { name: playerName, lifeQuarters: 1, score: 0 });
      }
      if (word && askGermanToEnglish) {
        speakEnglish(word.english);
      }

      audio.hitGood();
      spawnBurst(enemy.x, enemy.y, 26, ['#fde047', '#fb923c', '#ef4444', '#ffffff'], 90, 320, 3, 9, 0.6);
      addFloatText(enemy.x, enemy.y - 18, `+${pts} · +${earnedGold}🪙`, '#fef08a', 19);

      // Clear remaining enemies in the wave with smoky puffs
      for (const other of enemies) {
        if (other.alive) {
          other.alive = false;
          spawnBurst(other.x, other.y, 8, ['#94a3b8', '#cbd5e1'], 30, 120, 3, 6, 0.35);
        }
      }

      if (boss.active) {
        // Launch massive blazing Dragonfire Beam straight into the Boss!
        fireballs.push({
          x: enemy.x,
          y: enemy.y,
          vx: (boss.x - enemy.x) * 4.5,
          vy: (boss.y - enemy.y) * 4.5,
          targetId: -999,
          radius: 22,
          life: 0.7,
          isBossBeam: true,
          color: '#facc15',
        });
        damageBoss();
      } else {
        wavesCompleted++;
        showFeedback(
          word ? `✓ Richtig! ${word.german} = ${word.english}` : '✓ Volltreffer!',
          'good',
          1450
        );
        if (wavesCompleted >= wavesPerLevel) {
          waveCooldown = 0.85;
          // Boss starts when cooldown expires
        } else {
          waveCooldown = Math.max(0.32, 0.56 - level * 0.03);
        }
      }
    } else {
      // Wrong translation shot
      totalWrong++;
      if (word && typeof window.recordAnswer === 'function') {
        window.recordAnswer(word.id, false, { name: playerName, lifeQuarters: 1, score: 0 });
      }
      spawnBurst(enemy.x, enemy.y, 16, ['#f87171', '#991b1b', '#fca5a5'], 60, 200);
      addFloatText(enemy.x, enemy.y - 15, 'FALSCH!', '#fca5a5', 19);

      // Boss fires an immediate retaliation shot on wrong answer!
      if (boss.active) {
        fireBossShot('aimed');
      }

      const rightText = word
        ? `✕ Falsch! Richtig: ${askGermanToEnglish ? word.english : word.german}`
        : '✕ Falsche Übersetzung!';
      takePlayerDamage(rightText);
    }

    updateHud();
  }

  function damageBoss() {
    boss.hp = Math.max(0, boss.hp - 1);
    boss.hitFlash = 0.45;
    screenShake = 14;
    audio.bossHit();
    spawnBurst(boss.x, boss.y, 34, ['#facc15', '#fb923c', '#ef4444', '#ffffff'], 100, 380, 4, 11, 0.7);
    addFloatText(boss.x - 30, boss.y - 60, 'BOSS TREFFER! -1', '#fde047', 22);

    // Shockwave destroys boss projectiles very close to the boss or player to feel awesome
    if (enemyShots.length > 0) {
      enemyShots = enemyShots.filter((s) => {
        if (s.x > boss.x - 160) {
          spawnBurst(s.x, s.y, 6, ['#fef08a', '#fb923c'], 40, 140, 2, 4, 0.3);
          return false;
        }
        return true;
      });
    }

    if (boss.hp <= Math.ceil(boss.maxHp / 2) && boss.hp > 0 && !boss.enraged) {
      boss.enraged = true;
      showBanner(`🔥 ${boss.name} IST WÜTEND! SCHNELLERE SALVEN!`, 1800);
    }

    if (boss.hp <= 0) {
      bossesDefeated++;
      const greedMult = 1 + upgrades.greed * 0.3;
      const bossPts = 450 + level * 150;
      const bossGold = Math.round((85 + level * 32) * greedMult);
      score += bossPts;
      gold += bossGold;
      boss.active = false;
      enemies = [];
      enemyShots = [];
      audio.bossDefeat();
      spawnBurst(boss.x, boss.y, 65, ['#fde047', '#fb923c', '#ef4444', '#38bdf8', '#ffffff'], 110, 440, 4, 12, 1.0);
      addFloatText(boss.x - 50, boss.y - 30, `+${bossPts} · +${bossGold}🪙`, '#fde047', 26);
      showBanner(`🏆 ${boss.name} BESIEGT!`, 1600);
      updateHud();

      window.setTimeout(() => {
        if (isOpen && phase === 'playing') {
          openUpgradeShop();
        }
      }, 1050);
    } else {
      waveCooldown = Math.max(0.35, 0.55 - level * 0.02);
    }
  }

  /* ---------- Boss & Enemy Shooting ---------- */
  function fireBossShot(mode: 'aimed' | 'spread2' | 'spread3' | 'meteor') {
    if (!boss.active || phase !== 'playing') return;
    const mouthX = boss.x - 76;
    const mouthY = boss.y - 18;
    const dx = player.x + 15 - mouthX;
    const dy = player.y - mouthY;
    const baseAngle = Math.atan2(dy, dx);
    const baseSpeed = Math.min(480, 325 + level * 26 + (boss.enraged ? 42 : 0));

    audio.bossShoot();
    spawnBurst(mouthX, mouthY, 12, ['#ef4444', '#f97316', '#fde047'], 50, 170, 3, 6, 0.3);

    const addOrb = (angle: number, speed: number, kind: 'boss-orb' | 'boss-meteor') => {
      enemyShots.push({
        x: mouthX,
        y: mouthY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: kind === 'boss-meteor' ? 15 : 12,
        kind,
        life: 4.5,
        spin: Math.random() * Math.PI * 2,
      });
    };

    if (mode === 'aimed') {
      addOrb(baseAngle, baseSpeed * 1.08, 'boss-orb');
    } else if (mode === 'spread2') {
      addOrb(baseAngle - 0.16, baseSpeed, 'boss-orb');
      addOrb(baseAngle + 0.16, baseSpeed, 'boss-orb');
    } else if (mode === 'spread3') {
      addOrb(baseAngle, baseSpeed * 1.04, 'boss-meteor');
      addOrb(baseAngle - 0.25, baseSpeed * 0.94, 'boss-orb');
      addOrb(baseAngle + 0.25, baseSpeed * 0.94, 'boss-orb');
    } else {
      // meteor burst aimed with slight lead
      const leadY = player.y + player.vy * 0.32;
      const leadAngle = Math.atan2(leadY - mouthY, player.x - mouthX);
      addOrb(leadAngle, baseSpeed * 1.18, 'boss-meteor');
    }
  }

  function fireEnemyBolt(enemy: EnemyTarget) {
    if (!enemy.alive || phase !== 'playing') return;
    const spd = Math.min(390, 265 + level * 20);
    const dx = player.x - (enemy.x - 42);
    const dy = player.y - enemy.y;
    const ang = Math.atan2(dy, dx);
    // Clamp vertical angle so bolts stay clearly readable and dodgeable
    const clampedAng = Math.max(Math.PI - 0.42, Math.min(Math.PI + 0.42, ang < 0 ? ang + Math.PI * 2 : ang));
    enemyShots.push({
      x: enemy.x - 42,
      y: enemy.y,
      vx: Math.cos(clampedAng) * spd,
      vy: Math.sin(clampedAng) * spd,
      radius: 9,
      kind: 'enemy-bolt',
      life: 4,
      spin: 0,
    });
    audio.bossShoot();
    spawnBurst(enemy.x - 42, enemy.y, 6, ['#fb923c', '#fef08a'], 40, 120, 2, 4, 0.22);
  }

  /* ---------- Dragon Powers (Q / W / E) ---------- */
  function castFrost() {
    const cost = spellCost(40);
    if (phase !== 'playing' || paused || mana < cost) return;
    mana -= cost;
    frostTimer = 5.2 + upgrades.magic * 1.1;
    audio.spellFrost();

    // Shatter ALL incoming boss/enemy projectiles into sparkling ice shards!
    const shattered = enemyShots.length;
    for (const s of enemyShots) {
      spawnBurst(s.x, s.y, 12, ['#7dd3fc', '#e0f2fe', '#38bdf8'], 60, 210, 2, 6, 0.45);
    }
    enemyShots = [];

    spawnBurst(player.mouthX + 40, player.y, 30, ['#7dd3fc', '#bae6fd', '#ffffff'], 90, 340, 3, 8, 0.65);
    showFeedback(
      shattered > 0
        ? `❄ Eisodem! Gegner vereist & ${shattered} Geschosse zerschmettert!`
        : '❄ Eisodem! Alle Gegner stark verlangsamt!',
      'info',
      1700
    );
    updateHud();
  }

  function castBolt() {
    const cost = spellCost(50);
    if (phase !== 'playing' || paused || mana < cost) return;
    const wrongTargets = enemies.filter((e) => e.alive && !e.isCorrect);
    if (wrongTargets.length === 0) return;

    mana -= cost;
    const victim = wrongTargets[Math.floor(Math.random() * wrongTargets.length)];
    victim.alive = false;
    score += 50;
    audio.spellBolt();
    screenShake = 8;
    spawnBurst(victim.x, victim.y, 28, ['#fef08a', '#38bdf8', '#ffffff'], 100, 340, 3, 9, 0.55);
    addFloatText(victim.x, victim.y - 16, '⚡ FALSCHER WEG +50', '#fde047', 18);
    showFeedback('⚡ Blitzatem hat eine falsche Antwort vernichtet!', 'info', 1400);
    updateHud();
  }

  function castHeal() {
    const cost = spellCost(65);
    if (phase !== 'playing' || paused || mana < cost || hearts >= maxHearts) return;
    mana -= cost;
    hearts = Math.min(maxHearts, hearts + 1);
    audio.spellHeal();
    spawnBurst(player.x + 15, player.y, 24, ['#4ade80', '#bbf7d0', '#fef08a'], 70, 220, 3, 7, 0.6);
    addFloatText(player.x + 15, player.y - 34, '+1 ❤️ GEHEILT', '#86efac', 20);
    showFeedback('💚 Drachenherz stellt +1 Herz wieder her!', 'good', 1400);
    updateHud();
  }

  /* ---------- Upgrade Shop ---------- */
  function upgradeCost(def: UpgradeDef): number {
    return def.baseCost + upgrades[def.key] * def.stepCost;
  }

  function renderUpgradeShop() {
    if (!elUpGrid || !elUpGold || !elUpEyebrow || !elUpTitle || !elUpRank || !elNextLevelBtn) return;
    elUpEyebrow.textContent = `LEVEL ${level} & ENDGEGNER GESCHAFFT!`;
    elUpTitle.textContent = 'Drachen verbessern';
    elUpGold.textContent = `🪙 ${gold} Gold`;
    const totalTiers = Object.values(upgrades).reduce((a, b) => a + b, 0);
    const rank =
      totalTiers >= 16
        ? 'Urdrache'
        : totalTiers >= 10
        ? 'Sturmherrscher'
        : totalTiers >= 5
        ? 'Feuerschwinge'
        : 'Jungdrache';
    elUpRank.textContent = `Drachenrang: ${rank} · Rüste dich für Level ${level + 1} (noch schneller + stärkerer Boss)!`;
    elNextLevelBtn.textContent = `WEITER ZU LEVEL ${level + 1} →`;

    elUpGrid.innerHTML = '';
    for (const def of UPGRADES) {
      const tier = upgrades[def.key];
      const maxed = tier >= def.max;
      const cost = upgradeCost(def);
      const card = document.createElement('div');
      card.className = `dr-up-item${maxed ? ' is-maxed' : ''}`;
      card.innerHTML = `
        <div class="dr-up-top">
          <strong>${def.title}</strong>
          <span class="dr-up-tier">Stufe ${tier}/${def.max}</span>
        </div>
        <p class="dr-up-desc">${def.desc}</p>
        <button type="button" class="dr-up-buy"${maxed || gold < cost ? ' disabled' : ''}>
          ${maxed ? 'MAXIMAL' : `Kaufen · 🪙 ${cost}`}
        </button>
      `;
      const btn = card.querySelector('.dr-up-buy') as HTMLButtonElement | null;
      if (btn && !maxed) {
        btn.addEventListener('click', () => {
          if (gold < cost || upgrades[def.key] >= def.max) return;
          gold -= cost;
          upgrades[def.key]++;
          if (def.key === 'armor') {
            maxHearts++;
            hearts = Math.min(maxHearts, hearts + 1);
          }
          audio.upgrade();
          renderUpgradeShop();
          updateHud();
        });
      }
      elUpGrid.appendChild(card);
    }
  }

  function openUpgradeShop() {
    phase = 'upgrade';
    paused = false;
    if (elHud) elHud.hidden = true;
    if (elUpgradeScreen) elUpgradeScreen.hidden = false;
    renderUpgradeShop();
  }

  /* ---------- Last Chance Rescue ---------- */
  function openLastChance() {
    lastChanceUsed = true;
    phase = 'lastchance';
    paused = false;
    enemies = [];
    enemyShots = [];
    fireballs = [];
    if (elHud) elHud.hidden = true;
    if (elLcScreen) elLcScreen.hidden = false;

    lcWords = [];
    const seen = new Set<string>();
    for (let i = 0; i < 12 && lcWords.length < 3; i++) {
      const w = pickNextWord();
      if (!seen.has(w.id)) {
        seen.add(w.id);
        lcWords.push(w);
      }
    }
    lcIndex = 0;
    renderLastChanceWord();
  }

  function renderLastChanceWord() {
    const w = lcWords[lcIndex];
    if (!w) return;
    if (elLcProgress) elLcProgress.textContent = `Rettungswort ${lcIndex + 1} von 3`;
    if (elLcWord) elLcWord.textContent = w.german;
    if (elLcHint) elLcHint.textContent = 'Tippe die englische Übersetzung und drücke Enter.';
    if (elLcInput) {
      elLcInput.value = '';
      window.setTimeout(() => elLcInput.focus(), 40);
    }
  }

  function handleLastChanceSubmit(ev: Event) {
    ev.preventDefault();
    if (phase !== 'lastchance') return;
    const w = lcWords[lcIndex];
    if (!w || !elLcInput) return;
    const val = elLcInput.value.trim();
    if (!val) return;

    const ok = answerMatches(val, w.english);
    if (typeof window.recordAnswer === 'function') {
      window.recordAnswer(w.id, ok, { name: playerName, lifeQuarters: 1, score: 0 });
    }

    if (ok) {
      audio.hitGood();
      lcIndex++;
      if (lcIndex >= lcWords.length) {
        // Revived!
        hearts = Math.min(maxHearts, 2);
        player.invuln = 2.0;
        phase = 'playing';
        if (elLcScreen) elLcScreen.hidden = true;
        if (elHud) elHud.hidden = false;
        showBanner('🔥 GERETTET! +2 HERZEN!', 1700);
        spawnVocabWave(boss.active);
        updateHud();
      } else {
        renderLastChanceWord();
      }
    } else {
      audio.hitBad();
      if (elLcHint) elLcHint.textContent = `Leider falsch! Richtig wäre: "${w.english}"`;
      window.setTimeout(() => {
        if (phase === 'lastchance') endRun();
      }, 1250);
    }
  }

  /* ---------- Game Over ---------- */
  function endRun() {
    phase = 'gameover';
    paused = false;
    enemies = [];
    enemyShots = [];
    fireballs = [];
    if (elHud) elHud.hidden = true;
    if (elLcScreen) elLcScreen.hidden = true;
    if (elUpgradeScreen) elUpgradeScreen.hidden = true;
    if (elOverScreen) elOverScreen.hidden = false;

    if (typeof window.saveDragonHighscore === 'function' && score > 0) {
      window.saveDragonHighscore(playerName, score, level);
    }
    updateBestLine();

    const accuracy =
      totalCorrect + totalWrong > 0
        ? Math.round((totalCorrect / (totalCorrect + totalWrong)) * 100)
        : 0;
    if (elOverStats) {
      elOverStats.textContent = `Punkte: ${score} · Level: ${level} · Endgegner besiegt: ${bossesDefeated} · Richtig: ${totalCorrect} (${accuracy}%) · Beste Serie: ${bestCombo}`;
    }
  }

  /* ---------- Simulation Step ---------- */
  function update(dt: number) {
    // Always animate background subtly even on start screen
    const bgSpeed = phase === 'playing' ? 68 + level * 12 + (boss.active ? 28 : 0) : 28;
    scrollX = (scrollX + bgSpeed * dt) % LOGICAL_W;

    for (const c of clouds) {
      c.x -= c.speed * (phase === 'playing' ? 1.5 : 0.7) * dt;
      if (c.x < -140) {
        c.x = LOGICAL_W + 140;
        c.y = 40 + Math.random() * 170;
      }
    }

    player.flapPhase += dt * (phase === 'playing' ? 9.5 : 5.5);

    if (phase !== 'playing' || paused) {
      updateParticles(dt);
      return;
    }

    // Passive Drachenglut regeneration
    mana = Math.min(maxMana, mana + (2.6 + upgrades.mana * 0.85) * dt);

    if (frostTimer > 0) frostTimer = Math.max(0, frostTimer - dt);
    if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
    if (player.fireFlash > 0) player.fireFlash = Math.max(0, player.fireFlash - dt);
    if (player.hitFlash > 0) player.hitFlash = Math.max(0, player.hitFlash - dt);
    if (damageFlash > 0) damageFlash = Math.max(0, damageFlash - dt);
    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 36);

    // Player Movement (WASD / Arrows OR smooth pointer tracking)
    const moveSpeed = 355 + upgrades.wings * 58;
    let kx = 0;
    let ky = 0;
    if (keys.has('ArrowUp') || keys.has('KeyW')) ky -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) ky += 1;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) kx -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) kx += 1;

    if (kx !== 0 || ky !== 0) {
      player.pointerActive = false;
      const len = Math.hypot(kx, ky);
      player.vx = (kx / len) * moveSpeed;
      player.vy = (ky / len) * moveSpeed;
      player.x += player.vx * dt;
      player.y += player.vy * dt;
    } else if (player.pointerActive) {
      const followRate = Math.min(1, dt * (9.5 + upgrades.wings * 1.4));
      const nx = player.x + (player.targetX - player.x) * followRate;
      const ny = player.y + (player.targetY - player.y) * followRate;
      player.vx = (nx - player.x) / Math.max(0.001, dt);
      player.vy = (ny - player.y) / Math.max(0.001, dt);
      player.x = nx;
      player.y = ny;
    } else {
      player.vx *= Math.pow(0.05, dt);
      player.vy *= Math.pow(0.05, dt);
    }

    // Clamp player inside generous dodge zone on the left
    player.x = Math.max(88, Math.min(315, player.x));
    player.y = Math.max(108, Math.min(LOGICAL_H - 64, player.y));
    player.tilt = Math.max(-0.22, Math.min(0.22, player.vy * 0.00045));
    player.mouthX = player.x + 86;
    player.mouthY = player.y - 10 + Math.sin(player.flapPhase) * 4;

    // Spawn next wave or Boss after waveCooldown
    if (waveCooldown > 0) {
      waveCooldown -= dt;
      if (waveCooldown <= 0) {
        if (!boss.active && wavesCompleted >= wavesPerLevel) {
          startBossBattle();
        } else if (enemies.every((e) => !e.alive)) {
          spawnVocabWave(boss.active);
        }
      }
    }

    // Boss Movement & SHOOTING!
    const slowMult = frostTimer > 0 ? 0.34 : 1;
    if (boss.active) {
      boss.bobPhase += dt * 4.2;
      if (boss.hitFlash > 0) boss.hitFlash = Math.max(0, boss.hitFlash - dt);

      // Fly smoothly onto right side
      boss.x += (boss.targetX - boss.x) * Math.min(1, dt * 4.5);

      // Vertical patrol
      const patrolSpeed = (95 + level * 15 + (boss.enraged ? 35 : 0)) * slowMult;
      boss.y += Math.sign(boss.vy || 1) * patrolSpeed * dt;
      if (boss.y < 142) {
        boss.y = 142;
        boss.vy = Math.abs(patrolSpeed);
      } else if (boss.y > LOGICAL_H - 110) {
        boss.y = LOGICAL_H - 110;
        boss.vy = -Math.abs(patrolSpeed);
      }

      // Boss Shooting Telegraph + Volley!
      if (boss.chargeTimer > 0) {
        boss.chargeTimer -= dt * slowMult;
        if (boss.chargeTimer <= 0) {
          const patterns: Array<'aimed' | 'spread2' | 'spread3' | 'meteor'> =
            level === 1 && !boss.enraged
              ? ['aimed', 'spread2', 'aimed']
              : boss.enraged || level >= 3
              ? ['spread3', 'meteor', 'aimed', 'spread2']
              : ['aimed', 'spread2', 'meteor'];
          const pat = patterns[boss.patternIndex % patterns.length];
          boss.patternIndex++;
          fireBossShot(pat);
          const baseCadence = Math.max(1.02, 1.72 - (level - 1) * 0.11);
          boss.shootTimer = boss.enraged ? baseCadence * 0.78 : baseCadence;
        }
      } else {
        boss.shootTimer -= dt * slowMult;
        if (boss.shootTimer <= 0) {
          boss.chargeTimer = 0.46; // clear visual & audio telegraph!
          audio.bossCharge();
        }
      }
    }

    // Update Incoming Vocabulary Enemies
    let escapedCorrect = false;
    for (const e of enemies) {
      if (!e.alive) continue;
      e.bobPhase += dt * 4.4;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);

      e.x -= e.speed * slowMult * dt;
      const swoopAmp = e.kind === 'knight' ? 16 : 8;
      e.y = e.baseY + Math.sin(e.bobPhase) * swoopAmp;

      // Occasional enemy bolt on Level 2+ (non-boss)
      if (!boss.active && level >= 2 && e.x < LOGICAL_W - 70 && e.x > 390) {
        if (e.charging > 0) {
          e.charging -= dt * slowMult;
          if (e.charging <= 0) {
            fireEnemyBolt(e);
            e.shootCooldown = Math.max(2.1, 3.6 - level * 0.22);
          }
        } else {
          e.shootCooldown -= dt * slowMult;
          if (e.shootCooldown <= 0) {
            e.charging = 0.42;
          }
        }
      }

      // Escaped past left defense line
      if (e.x < 72) {
        e.alive = false;
        if (e.isCorrect) escapedCorrect = true;
      }
    }

    if (escapedCorrect) {
      totalWrong++;
      const word = currentWord;
      if (word && typeof window.recordAnswer === 'function') {
        window.recordAnswer(word.id, false, { name: playerName, lifeQuarters: 1, score: 0 });
      }
      for (const e of enemies) e.alive = false;
      const msg = word
        ? `Zu langsam! Richtig war: ${askGermanToEnglish ? word.english : word.german}`
        : 'Ein Ziel ist entkommen!';
      takePlayerDamage(msg);
      if (phase === 'playing') {
        waveCooldown = 0.55;
      }
    } else if (
      waveCooldown <= 0 &&
      enemies.length > 0 &&
      enemies.every((e) => !e.alive)
    ) {
      waveCooldown = 0.4;
    }

    // Update Player Fireballs
    for (let i = fireballs.length - 1; i >= 0; i--) {
      const fb = fireballs[i];
      fb.life -= dt;
      if (fb.life <= 0) {
        fireballs.splice(i, 1);
        continue;
      }

      // Homing onto selected target so shots feel super responsive
      if (fb.targetId !== null && fb.targetId !== -999) {
        const target = enemies.find((e) => e.id === fb.targetId && e.alive);
        if (target) {
          const dx = target.x - fb.x;
          const dy = target.y - fb.y;
          const dist = Math.hypot(dx, dy) || 1;
          const spd = Math.hypot(fb.vx, fb.vy);
          fb.vx = (dx / dist) * spd;
          fb.vy = (dy / dist) * spd;
        }
      }

      fb.x += fb.vx * dt;
      fb.y += fb.vy * dt;

      // Flame trail particles
      if (Math.random() < 0.75) {
        particles.push({
          x: fb.x - fb.vx * 0.015,
          y: fb.y - fb.vy * 0.015,
          vx: -fb.vx * 0.08 + (Math.random() - 0.5) * 40,
          vy: (Math.random() - 0.5) * 40,
          radius: fb.isBossBeam ? 8 : 4 + Math.random() * 4,
          color: Math.random() < 0.5 ? '#fef08a' : fb.color,
          alpha: 0.9,
          life: 0.22,
          maxLife: 0.22,
        });
      }

      // Check collision with enemies
      if (!fb.isBossBeam) {
        let hit = false;
        for (const e of enemies) {
          if (!e.alive) continue;
          if (fb.targetId !== null && e.id !== fb.targetId) continue;
          const dist = Math.hypot(fb.x - e.x, fb.y - e.y);
          if (dist < Math.max(e.w, e.h) * 0.48 + fb.radius) {
            resolveEnemyHit(e);
            hit = true;
            break;
          }
        }
        if (hit) {
          fireballs.splice(i, 1);
          continue;
        }
      } else if (boss.active && Math.hypot(fb.x - boss.x, fb.y - boss.y) < 72) {
        fireballs.splice(i, 1);
        continue;
      }

      if (fb.x > LOGICAL_W + 60 || fb.y < -60 || fb.y > LOGICAL_H + 60) {
        fireballs.splice(i, 1);
      }
    }

    // Update Boss & Enemy Projectiles (Player must dodge!)
    for (let i = enemyShots.length - 1; i >= 0; i--) {
      const s = enemyShots[i];
      s.life -= dt;
      s.spin += dt * 8;
      const projSlow = frostTimer > 0 ? 0.45 : 1;
      s.x += s.vx * projSlow * dt;
      s.y += s.vy * projSlow * dt;

      if (Math.random() < 0.6) {
        particles.push({
          x: s.x + 6,
          y: s.y,
          vx: 30 + Math.random() * 40,
          vy: (Math.random() - 0.5) * 35,
          radius: s.kind === 'boss-meteor' ? 6 : 4,
          color: s.kind === 'enemy-bolt' ? '#fb923c' : '#ef4444',
          alpha: 0.85,
          life: 0.24,
          maxLife: 0.24,
        });
      }

      // Forgiving inner core hitbox on the player dragon so dodging feels fair & rewarding!
      const dx = s.x - (player.x + 6);
      const dy = s.y - (player.y + 4);
      const hitDist = Math.hypot(dx, dy);
      if (hitDist < 34 + s.radius) {
        enemyShots.splice(i, 1);
        takePlayerDamage(
          s.kind === 'enemy-bolt'
            ? '💥 Von einem gegnerischen Geschoss getroffen! Weiche aus!'
            : '🔥 Vom Endgegner-Feuerball getroffen! Flieg aus dem Weg!'
        );
        continue;
      }

      if (s.life <= 0 || s.x < -40 || s.x > LOGICAL_W + 40 || s.y < -40 || s.y > LOGICAL_H + 40) {
        enemyShots.splice(i, 1);
      }
    }

    updateParticles(dt);
    updateHud();
  }

  function updateParticles(dt: number) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.gravity) p.vy += p.gravity * dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
    }

    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        floatTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
    }
  }

  /* ---------- 2D Canvas Rendering ---------- */
  function drawRoundedRect(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  function drawBackground(c: CanvasRenderingContext2D) {
    if (sprites.bg) {
      // Seamless mirrored horizontal parallax loop of the painted alpine valley
      const ox = -scrollX;
      c.drawImage(sprites.bg, ox, 0, LOGICAL_W + 2, LOGICAL_H);
      c.save();
      c.translate(ox + LOGICAL_W * 2, 0);
      c.scale(-1, 1);
      c.drawImage(sprites.bg, 0, 0, LOGICAL_W + 2, LOGICAL_H);
      c.restore();
    } else {
      const grad = c.createLinearGradient(0, 0, 0, LOGICAL_H);
      grad.addColorStop(0, '#38bdf8');
      grad.addColorStop(0.65, '#bae6fd');
      grad.addColorStop(1, '#4ade80');
      c.fillStyle = grad;
      c.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    }

    // Level atmospheric tint
    const tint = LEVEL_TINTS[(level - 1) % LEVEL_TINTS.length];
    c.fillStyle = boss.active ? 'rgba(127, 29, 29, 0.24)' : tint.sky;
    c.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Drifting soft clouds
    for (const cl of clouds) {
      c.save();
      c.globalAlpha = cl.alpha;
      c.fillStyle = boss.active ? '#fed7aa' : '#ffffff';
      c.beginPath();
      c.arc(cl.x, cl.y, 26 * cl.scale, 0, Math.PI * 2);
      c.arc(cl.x + 24 * cl.scale, cl.y - 8 * cl.scale, 30 * cl.scale, 0, Math.PI * 2);
      c.arc(cl.x + 52 * cl.scale, cl.y, 22 * cl.scale, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    // Frost overlay when Eisodem is active
    if (frostTimer > 0) {
      const frostAlpha = Math.min(0.24, frostTimer * 0.08);
      c.fillStyle = `rgba(125, 211, 252, ${frostAlpha})`;
      c.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    }
  }

  function drawPlayerDragon(c: CanvasRenderingContext2D) {
    c.save();
    const bob = Math.sin(player.flapPhase) * 7;
    c.translate(player.x, player.y + bob);
    c.rotate(player.tilt);

    // Invulnerability blink
    if (player.invuln > 0 && Math.floor(player.invuln * 14) % 2 === 0) {
      c.globalAlpha = 0.45;
    }

    // Subtle heroic golden/emerald aura scaling with upgrades
    const totalUpgrades = Object.values(upgrades).reduce((a, b) => a + b, 0);
    const auraRadius = 78 + totalUpgrades * 2.5;
    const aura = c.createRadialGradient(0, 0, 12, 0, 0, auraRadius);
    aura.addColorStop(0, player.hitFlash > 0 ? 'rgba(239, 68, 68, 0.45)' : 'rgba(250, 204, 21, 0.24)');
    aura.addColorStop(1, 'rgba(250, 204, 21, 0)');
    c.fillStyle = aura;
    c.beginPath();
    c.arc(0, 0, auraRadius, 0, Math.PI * 2);
    c.fill();

    // Draw player dragon BIG (the largest friendly creature in the sky!)
    const baseW = 196 + Math.min(28, totalUpgrades * 1.8);
    if (sprites.player) {
      const aspect = sprites.player.height / sprites.player.width;
      const drawW = baseW;
      const drawH = drawW * aspect;
      // Subtle wing-flap squash/stretch for living 2D motion
      const flapScaleY = 1 + Math.sin(player.flapPhase) * 0.055;
      c.scale(1, flapScaleY);
      c.drawImage(sprites.player, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
    } else {
      c.fillStyle = '#10b981';
      c.beginPath();
      c.ellipse(0, 0, 62, 34, 0, 0, Math.PI * 2);
      c.fill();
    }

    // Mouth fire-breath flash
    if (player.fireFlash > 0) {
      const flashAlpha = player.fireFlash / 0.28;
      const fg = c.createRadialGradient(84, -10, 4, 96, -10, 46);
      fg.addColorStop(0, `rgba(255, 255, 255, ${flashAlpha})`);
      fg.addColorStop(0.45, `rgba(250, 204, 21, ${flashAlpha * 0.9})`);
      fg.addColorStop(1, 'rgba(249, 115, 22, 0)');
      c.fillStyle = fg;
      c.beginPath();
      c.arc(92, -10, 46, 0, Math.PI * 2);
      c.fill();
    }

    c.restore();
  }

  function drawBoss(c: CanvasRenderingContext2D) {
    if (!boss.active) return;
    c.save();
    const bob = Math.sin(boss.bobPhase) * 9;
    c.translate(boss.x, boss.y + bob);

    // Fiery menacing aura behind the Endgegner
    const auraR = boss.enraged ? 132 : 112;
    const aura = c.createRadialGradient(0, 0, 18, 0, 0, auraR);
    aura.addColorStop(
      0,
      boss.hitFlash > 0
        ? 'rgba(255, 255, 255, 0.72)'
        : boss.enraged
        ? 'rgba(239, 68, 68, 0.55)'
        : 'rgba(249, 115, 22, 0.36)'
    );
    aura.addColorStop(1, 'rgba(239, 68, 68, 0)');
    c.fillStyle = aura;
    c.beginPath();
    c.arc(0, 0, auraR, 0, Math.PI * 2);
    c.fill();

    if (sprites.boss) {
      const drawW = 228;
      const aspect = sprites.boss.height / sprites.boss.width;
      const drawH = drawW * aspect;
      const flapY = 1 + Math.sin(boss.bobPhase * 1.4) * 0.045;
      c.save();
      c.scale(1, flapY);
      c.drawImage(sprites.boss, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      c.restore();
    } else {
      c.fillStyle = '#dc2626';
      c.beginPath();
      c.arc(0, 0, 68, 0, Math.PI * 2);
      c.fill();
    }

    // Charging mouth telegraph before boss shoots!
    if (boss.chargeTimer > 0) {
      const pct = 1 - boss.chargeTimer / 0.46;
      const r = 14 + pct * 26;
      c.save();
      c.translate(-76, -18);
      const cg = c.createRadialGradient(0, 0, 2, 0, 0, r);
      cg.addColorStop(0, '#ffffff');
      cg.addColorStop(0.5, '#facc15');
      cg.addColorStop(1, 'rgba(239, 68, 68, 0)');
      c.fillStyle = cg;
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.fill();

      // Contracting target ring
      c.strokeStyle = 'rgba(254, 240, 138, 0.85)';
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(0, 0, Math.max(8, 38 * (1 - pct)), 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }

    c.restore();
  }

  function drawEnemies(c: CanvasRenderingContext2D) {
    for (const e of enemies) {
      if (!e.alive) continue;
      const isHover = hoveredEnemyId === e.id;

      c.save();
      c.translate(e.x, e.y);

      // Hover aim reticle
      if (isHover) {
        c.strokeStyle = '#fef08a';
        c.lineWidth = 2.5;
        c.setLineDash([6, 4]);
        c.beginPath();
        c.arc(0, 0, 50, 0, Math.PI * 2);
        c.stroke();
        c.setLineDash([]);
      }

      // Enemy charging indicator (Level 2+)
      if (e.charging > 0) {
        c.fillStyle = 'rgba(251, 146, 60, 0.75)';
        c.beginPath();
        c.arc(-44, 0, 10 + (0.42 - e.charging) * 18, 0, Math.PI * 2);
        c.fill();
      }

      // Sprite
      const sp = e.kind === 'goblin' ? sprites.goblin : sprites.knight;
      if (sp) {
        const aspect = sp.height / sp.width;
        const drawW = e.w;
        const drawH = drawW * aspect;
        c.drawImage(sp, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      } else {
        c.fillStyle = e.kind === 'goblin' ? '#f59e0b' : '#64748b';
        c.beginPath();
        c.ellipse(0, 0, 44, 28, 0, 0, Math.PI * 2);
        c.fill();
      }

      // Frost crystal tint if Eisodem active
      if (frostTimer > 0) {
        c.fillStyle = 'rgba(125, 211, 252, 0.34)';
        c.beginPath();
        c.arc(0, 0, 42, 0, Math.PI * 2);
        c.fill();
      }

      // High-contrast readable Vocabulary Banner right beneath the enemy
      const text = e.label;
      const fontSize = text.length > 18 ? 13 : text.length > 13 ? 14.5 : 16;
      c.font = `800 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
      const textW = c.measureText(text).width;
      const badgeW = 24;
      const boxW = Math.max(108, textW + badgeW + 24);
      const boxH = 30;
      const bx = -boxW * 0.5;
      const by = 34;

      // Shadow + Banner Plate
      c.fillStyle = isHover ? 'rgba(30, 58, 138, 0.96)' : 'rgba(9, 18, 32, 0.92)';
      drawRoundedRect(c, bx, by, boxW, boxH, 9);
      c.fill();
      c.lineWidth = isHover ? 2.4 : 1.7;
      c.strokeStyle = isHover ? '#fde047' : 'rgba(250, 204, 21, 0.72)';
      c.stroke();

      // Number key badge [1]..[4]
      c.fillStyle = isHover ? '#facc15' : '#2563eb';
      drawRoundedRect(c, bx + 4, by + 4, 21, 22, 6);
      c.fill();
      c.fillStyle = isHover ? '#0f172a' : '#ffffff';
      c.font = '800 12px "JetBrains Mono", monospace';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(String(e.lane + 1), bx + 14.5, by + 15.5);

      // Vocabulary word text
      c.fillStyle = '#fffbeb';
      c.font = `800 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.fillText(text, bx + 31, by + 15.5);

      c.restore();
    }
  }

  function drawProjectiles(c: CanvasRenderingContext2D) {
    // Player Fireballs & Boss Beams
    for (const fb of fireballs) {
      c.save();
      const grad = c.createRadialGradient(fb.x, fb.y, 2, fb.x, fb.y, fb.radius * 1.65);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.4, '#fef08a');
      grad.addColorStop(0.75, fb.color);
      grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      c.fillStyle = grad;
      c.beginPath();
      c.arc(fb.x, fb.y, fb.radius * 1.65, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    // Boss & Enemy Incoming Projectiles (high contrast so player can dodge!)
    for (const s of enemyShots) {
      c.save();
      c.translate(s.x, s.y);
      c.rotate(s.spin);

      const outerR = s.radius * 1.9;
      const g = c.createRadialGradient(0, 0, 2, 0, 0, outerR);
      if (s.kind === 'boss-meteor') {
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.35, '#fde047');
        g.addColorStop(0.7, '#dc2626');
        g.addColorStop(1, 'rgba(153, 27, 27, 0)');
      } else if (s.kind === 'boss-orb') {
        g.addColorStop(0, '#fef08a');
        g.addColorStop(0.45, '#f97316');
        g.addColorStop(0.8, '#dc2626');
        g.addColorStop(1, 'rgba(220, 38, 38, 0)');
      } else {
        g.addColorStop(0, '#fffbeb');
        g.addColorStop(0.5, '#fb923c');
        g.addColorStop(1, 'rgba(234, 88, 12, 0)');
      }
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, outerR, 0, Math.PI * 2);
      c.fill();

      // Bright core + dark outline for crystal-clear visibility over bright sky
      c.fillStyle = s.kind === 'boss-meteor' ? '#fef08a' : '#ffedd5';
      c.strokeStyle = '#7f1d1d';
      c.lineWidth = 2.4;
      c.beginPath();
      c.arc(0, 0, s.radius * 0.72, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      c.restore();
    }
  }

  function drawParticlesAndTexts(c: CanvasRenderingContext2D) {
    for (const p of particles) {
      c.save();
      c.globalAlpha = p.alpha;
      c.fillStyle = p.color;
      c.beginPath();
      c.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    for (const ft of floatTexts) {
      c.save();
      c.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      c.font = `800 ${ft.size}px "Plus Jakarta Sans", sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineWidth = 4;
      c.strokeStyle = 'rgba(8, 15, 28, 0.9)';
      c.strokeText(ft.text, ft.x, ft.y);
      c.fillStyle = ft.color;
      c.fillText(ft.text, ft.x, ft.y);
      c.restore();
    }
  }

  function render() {
    if (!ctx) return;
    ctx.save();

    if (screenShake > 0.3) {
      const sx = (Math.random() - 0.5) * screenShake;
      const sy = (Math.random() - 0.5) * screenShake;
      ctx.translate(sx, sy);
    }

    drawBackground(ctx);

    // Subtle danger defense line on the left
    if (phase === 'playing') {
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.22)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(76, 95);
      ctx.lineTo(76, LOGICAL_H - 22);
      ctx.stroke();
      ctx.restore();
    }

    drawBoss(ctx);
    drawEnemies(ctx);
    drawPlayerDragon(ctx);
    drawProjectiles(ctx);
    drawParticlesAndTexts(ctx);

    // Damage vignette flash
    if (damageFlash > 0) {
      ctx.fillStyle = `rgba(220, 38, 38, ${damageFlash * 0.7})`;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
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

  /* ---------- Pointer & Keyboard Input ---------- */
  function canvasPointFromEvent(ev: PointerEvent): { x: number; y: number } {
    const rect = canvasEl!.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * LOGICAL_W;
    const y = ((ev.clientY - rect.top) / Math.max(1, rect.height)) * LOGICAL_H;
    return { x, y };
  }

  function findEnemyAt(x: number, y: number): EnemyTarget | null {
    for (const e of enemies) {
      if (!e.alive) continue;
      // Generous hit box covering both the flying sprite and its vocabulary banner beneath
      const inSprite = Math.abs(x - e.x) <= 68 && Math.abs(y - e.y) <= 46;
      const inBanner = Math.abs(x - e.x) <= 105 && y >= e.y + 24 && y <= e.y + 72;
      if (inSprite || inBanner) return e;
    }
    return null;
  }

  function fireNearestLaneToDragon() {
    const alive = enemies.filter((e) => e.alive);
    if (alive.length === 0) return;
    let best = alive[0];
    let bestDy = Math.abs(alive[0].y - player.y);
    for (const e of alive) {
      const d = Math.abs(e.y - player.y);
      if (d < bestDy) {
        bestDy = d;
        best = e;
      }
    }
    fireAtEnemy(best);
  }

  canvasEl.addEventListener('pointermove', (ev) => {
    if (phase !== 'playing' || paused) return;
    const pt = canvasPointFromEvent(ev);
    player.pointerActive = true;
    player.targetY = Math.max(108, Math.min(LOGICAL_H - 64, pt.y));
    if (pt.x < 340) {
      player.targetX = Math.max(88, Math.min(310, pt.x));
    }
    const hit = findEnemyAt(pt.x, pt.y);
    hoveredEnemyId = hit ? hit.id : null;
    canvasEl.style.cursor = hit ? 'crosshair' : 'default';
  });

  canvasEl.addEventListener('pointerdown', (ev) => {
    if (phase !== 'playing' || paused) return;
    const pt = canvasPointFromEvent(ev);
    const hit = findEnemyAt(pt.x, pt.y);
    if (hit) {
      player.pointerActive = true;
      player.targetY = Math.max(108, Math.min(LOGICAL_H - 64, hit.y));
      fireAtEnemy(hit);
    } else {
      // Touch / click on open sky steers dragon immediately (and fires if on right half)
      player.pointerActive = true;
      player.targetY = Math.max(108, Math.min(LOGICAL_H - 64, pt.y));
      if (pt.x < 360) {
        player.targetX = Math.max(88, Math.min(310, pt.x));
      } else {
        fireNearestLaneToDragon();
      }
    }
  });

  function onKeyDown(ev: KeyboardEvent) {
    if (!isOpen) return;
    if (phase === 'lastchance') return; // let text input handle typing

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

    if (ev.code === 'Digit1' || ev.code === 'Numpad1') {
      const target = enemies.find((e) => e.alive && e.lane === 0);
      if (target) fireAtEnemy(target);
    } else if (ev.code === 'Digit2' || ev.code === 'Numpad2') {
      const target = enemies.find((e) => e.alive && e.lane === 1);
      if (target) fireAtEnemy(target);
    } else if (ev.code === 'Digit3' || ev.code === 'Numpad3') {
      const target = enemies.find((e) => e.alive && e.lane === 2);
      if (target) fireAtEnemy(target);
    } else if (ev.code === 'Digit4' || ev.code === 'Numpad4') {
      const target = enemies.find((e) => e.alive && e.lane === 3);
      if (target) fireAtEnemy(target);
    } else if (ev.code === 'Space' || ev.code === 'Enter') {
      ev.preventDefault();
      fireNearestLaneToDragon();
    } else if (ev.code === 'KeyQ') {
      castFrost();
    } else if (ev.code === 'KeyW' && !keys.has('ShiftLeft')) {
      // Wait: W is also flight up — use Digit/Q/E or explicit spell buttons; keep E/F/C OR keep W only for flight if user presses W?
      // Wait! HUD says [W] Blitzatem AND WASD! Let's check: if user presses W, let's keep W for moving UP, OR trigger Blitzatem on [X] / [B] / [W]?
      // Better: Let's use Arrow keys + W/S/A/D for flight, and [Q] Eisodem, [F] Blitzatem (plus clicking button!), [E] Drachenherz so W NEVER accidentally wastes 50 Glut when dodging upward!
    } else if (ev.code === 'KeyF') {
      castBolt();
    } else if (ev.code === 'KeyE') {
      castHeal();
    } else if (ev.code === 'KeyR') {
      if (currentWord) speakEnglish(currentWord.english);
    }
  }

  function onKeyUp(ev: KeyboardEvent) {
    keys.delete(ev.code);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  /* ---------- UI Button Wiring ---------- */
  function togglePause() {
    if (phase !== 'playing') return;
    paused = !paused;
    if (elPauseVeil) elPauseVeil.hidden = !paused;
    if (elPauseBtn) elPauseBtn.textContent = paused ? '▶ Weiter' : '⏸ Pause';
    updateHud();
  }

  function returnToMenu() {
    close();
    if (typeof window.showMenu === 'function') {
      window.showMenu();
    }
  }

  elBackBtn?.addEventListener('click', returnToMenu);
  elStartBack?.addEventListener('click', returnToMenu);
  elOverBack?.addEventListener('click', returnToMenu);

  elVoiceBtn?.addEventListener('click', () => {
    voiceEnabled = !voiceEnabled;
    updateVoiceButton();
    if (voiceEnabled && currentWord) speakEnglish(currentWord.english);
  });

  elMuteBtn?.addEventListener('click', () => {
    audio.muted = !audio.muted;
    updateMuteButton();
  });

  elPauseBtn?.addEventListener('click', togglePause);

  elHudQuest?.addEventListener('click', () => {
    if (currentWord) speakEnglish(currentWord.english);
  });

  elStartBtn?.addEventListener('click', () => {
    resetRun();
  });

  elRetryBtn?.addEventListener('click', () => {
    resetRun();
  });

  elNextLevelBtn?.addEventListener('click', () => {
    startLevel(level + 1);
  });

  elLcForm?.addEventListener('submit', handleLastChanceSubmit);

  elSpellFrost?.addEventListener('click', castFrost);
  elSpellBolt?.addEventListener('click', castBolt);
  elSpellHeal?.addEventListener('click', castHeal);

  /* ---------- Open / Close Global Contract ---------- */
  function open(name: string) {
    playerName = (name || 'Spieler').trim() || 'Spieler';
    isOpen = true;
    phase = 'start';
    paused = false;
    keys.clear();

    shell!.hidden = false;
    document.body.classList.add('dr-playing');
    if (elPlayerLabel) elPlayerLabel.textContent = `🐉 ${playerName}`;
    if (elHud) elHud.hidden = true;
    if (elUpgradeScreen) elUpgradeScreen.hidden = true;
    if (elLcScreen) elLcScreen.hidden = true;
    if (elOverScreen) elOverScreen.hidden = true;
    if (elStartScreen) elStartScreen.hidden = false;

    updateVoiceButton();
    updateMuteButton();
    updateBestLine();
    ensureSpritesLoaded();

    lastTs = 0;
    window.cancelAnimationFrame(rafId);
    rafId = window.requestAnimationFrame(frame);
  }

  function close() {
    isOpen = false;
    paused = false;
    keys.clear();
    window.cancelAnimationFrame(rafId);
    shell!.hidden = true;
    document.body.classList.remove('dr-playing');
    if (typeof window.speechSynthesis !== 'undefined') {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  window.DragonGame = { open, close };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initDragon2D);
} else {
  initDragon2D();
}
