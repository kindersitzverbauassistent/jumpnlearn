/* ============================================================================
   WORTBURG DEFENSE — Warcraft II-Style Fantasy Vocabulary Tower Defense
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
  fireRate: number;
  color: string;
  accent: string;
  desc: string;
}

const MAX_TOWER_LEVEL = 5;
const UPGRADE_COST_MULT = [1.05, 1.65, 2.55, 3.85];

const TOWER_DEFS: Record<TowerType, TowerConfig> = {
  archer: {
    type: 'archer',
    name: 'Wachturm',
    icon: '🏹',
    cost: 65,
    range: 168,
    damage: 18,
    fireRate: 1.55,
    color: '#2563eb',
    accent: '#fef08a',
    desc: 'Schnelle Kriegspfeile · Hohe Reichweite',
  },
  frost: {
    type: 'frost',
    name: 'Eisturm',
    icon: '❄',
    cost: 95,
    range: 146,
    damage: 14,
    fireRate: 1.15,
    color: '#0284c7',
    accent: '#bae6fd',
    desc: 'Verlangsamt & stoppt Oger-Heilung',
  },
  cannon: {
    type: 'cannon',
    name: 'Kanonenturm',
    icon: '💣',
    cost: 135,
    range: 156,
    damage: 44,
    fireRate: 0.62,
    color: '#b45309',
    accent: '#fdba74',
    desc: 'Belagerungsmörser · Durchbricht Rüstung',
  },
  rune: {
    type: 'rune',
    name: 'Magierturm',
    icon: '⚡',
    cost: 175,
    range: 172,
    damage: 29,
    fireRate: 1.02,
    color: '#6d28d9',
    accent: '#ddd6fe',
    desc: 'Kettenblitz · Ignoriert Rüstung (3 Ziele)',
  },
};

const SPELL_COST_FIRE = 45;
const SPELL_COST_ICE = 50;
const SPELL_COST_HEAL = 65;

// Winding Warcraft II Dirt Road from Horde Dark Portal (Left) to Alliance Keep (Right)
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

// 10 Strategic Build Pads along road bends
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
  level: number; // 1..5
  cooldown: number;
  angle: number;
  fireFlash: number;
  recoil: number;
  stunTimer: number;
  totalSpent: number;
}

type EnemyKind = 'goblin' | 'wolf' | 'knight' | 'ogre' | 'boss';

interface TdEnemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number; // 1 = right, -1 = left
  pathIndex: number;
  progress: number;
  hp: number;
  maxHp: number;
  armor: number; // 0..0.6 physical resistance vs archer arrows
  regenRate: number; // fraction of maxHp per sec when not slowed/frozen
  abilityCooldown: number;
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
  sx: number;
  sy: number;
  x: number;
  y: number;
  z: number;
  tx: number;
  ty: number;
  targetId: number;
  t: number;
  duration: number;
  arcHeight: number;
  wobbleAmp: number;
  wobbleFreq: number;
  wobblePhase: number;
  spin: number;
  spinSpeed: number;
  angle: number;
  damage: number;
  type: TowerType;
  splash: number;
  color: string;
  trail: Array<{ x: number; y: number; z: number }>;
  smokeAccum: number;
}

interface MeteorStrike {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  t: number;
  duration: number;
  damage: number;
  radius: number;
  smokeAccum: number;
}

interface ExplosionPlume {
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  delay: number;
  maxR: number;
  life: number;
  maxLife: number;
  kind: 'fire' | 'smoke' | 'ice' | 'arcane';
}

interface TdExplosion {
  x: number;
  y: number;
  age: number;
  duration: number;
  maxRadius: number;
  scale: number;
  kind: 'cannon' | 'meteor' | 'boss' | 'frost' | 'arcane' | 'castle';
  plumes: ExplosionPlume[];
}

interface GroundScorch {
  x: number;
  y: number;
  r: number;
  life: number;
  maxLife: number;
  kind: 'crater' | 'frost' | 'blood';
  seed: number;
}

interface LightningBolt {
  segments: Array<{ x1: number; y1: number; x2: number; y2: number; width: number }>;
  life: number;
  maxLife: number;
  color: string;
}

interface TdParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  r: number;
  color: string;
  kind: 'spark' | 'smoke' | 'debris' | 'ember' | 'shard' | 'blood';
  rot: number;
  vrot: number;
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

/* ---------- Warcraft II-Style Audio Synth (with Booming Noise Explosions!) ---------- */
class TdAudio {
  private ctx: AudioContext | null = null;
  private noiseBuf: AudioBuffer | null = null;
  public muted = false;

  private ensure(): AudioContext | null {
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
    if (this.ctx && !this.noiseBuf) {
      const len = Math.floor(this.ctx.sampleRate * 1.2);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = Math.random() * 2 - 1;
      }
      this.noiseBuf = buf;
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
    if (f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.025);
  }

  private noiseBurst(dur: number, freqStart: number, freqEnd: number, vol: number, delay = 0) {
    const ctx = this.ensure();
    if (!ctx || !this.noiseBuf) return;
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freqStart, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, freqEnd), now + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.03);
  }

  public build() {
    this.tone(240, 390, 0.09, 'triangle', 0.11);
    this.noiseBurst(0.07, 900, 260, 0.07, 0.02);
    this.tone(420, 560, 0.14, 'triangle', 0.09, 0.07);
  }

  public shoot(t: TowerType) {
    if (t === 'archer') {
      this.tone(720, 260, 0.07, 'triangle', 0.055);
      this.noiseBurst(0.04, 2400, 900, 0.03);
    } else if (t === 'frost') {
      this.tone(980, 540, 0.1, 'sine', 0.055);
      this.noiseBurst(0.08, 3200, 1400, 0.03);
    } else if (t === 'cannon') {
      this.tone(155, 42, 0.22, 'sawtooth', 0.12);
      this.noiseBurst(0.18, 900, 140, 0.12);
    } else {
      this.tone(1280, 340, 0.11, 'sawtooth', 0.055);
      this.noiseBurst(0.09, 3600, 700, 0.05);
    }
  }

  public explode(intensity: 'small' | 'big' | 'mega') {
    if (intensity === 'small') {
      this.tone(125, 36, 0.22, 'triangle', 0.11);
      this.noiseBurst(0.24, 1200, 160, 0.11);
    } else if (intensity === 'big') {
      this.tone(110, 28, 0.38, 'sawtooth', 0.16);
      this.tone(72, 24, 0.44, 'sine', 0.18, 0.02);
      this.noiseBurst(0.45, 1650, 110, 0.2);
      this.noiseBurst(0.28, 650, 85, 0.14, 0.08);
    } else {
      this.tone(95, 22, 0.58, 'sawtooth', 0.2);
      this.tone(64, 20, 0.65, 'sine', 0.22, 0.03);
      this.noiseBurst(0.68, 2200, 90, 0.25);
      this.noiseBurst(0.45, 800, 75, 0.18, 0.12);
    }
  }

  public answerGood() {
    this.tone(440, 554.37, 0.09, 'triangle', 0.11);
    this.tone(554.37, 880, 0.16, 'sine', 0.11, 0.07);
  }

  public answerBad() {
    this.tone(195, 92, 0.24, 'sawtooth', 0.11);
  }

  public castleHit() {
    this.explode('big');
  }

  public spell() {
    this.tone(680, 220, 0.3, 'triangle', 0.12);
    this.tone(360, 780, 0.26, 'sine', 0.09, 0.06);
  }

  public waveClear() {
    [392, 493.88, 587.33, 783.99].forEach((f, i) =>
      this.tone(f, f * 1.01, 0.22, 'triangle', 0.1, i * 0.075)
    );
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

function seededRand(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/* ============================================================================
   PRE-RENDERED WARCRAFT II SUMMER TILESET TERRAIN CANVAS
   ============================================================================ */
function buildWarcraftTerrainCanvas(): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = TD_W;
  off.height = TD_H;
  const g = off.getContext('2d');
  if (!g) return off;

  // 1. Warcraft II Summer Meadow Base (32x32 earthy olive-green tile grid with pixel dither)
  const tile = 32;
  const grassShades = ['#3c6829', '#43732f', '#365f24', '#497a33', '#3a6627'];
  for (let ty = 0; ty < Math.ceil(TD_H / tile); ty++) {
    for (let tx = 0; tx < Math.ceil(TD_W / tile); tx++) {
      const idx = Math.floor(seededRand(tx * 37 + ty * 91 + 13) * grassShades.length);
      g.fillStyle = grassShades[idx];
      g.fillRect(tx * tile, ty * tile, tile, tile);

      // Subtle tile dithering tufts & dark moss flecks
      for (let k = 0; k < 7; k++) {
        const s = tx * 131 + ty * 57 + k * 19;
        const px = tx * tile + Math.floor(seededRand(s) * (tile - 4));
        const py = ty * tile + Math.floor(seededRand(s + 3) * (tile - 4));
        g.fillStyle = k % 2 === 0 ? '#2b4d1c' : '#588c3d';
        g.fillRect(px, py, 3, 2);
        if (k === 0 && seededRand(s + 7) > 0.65) {
          // Tiny Warcraft wildflower or clover
          g.fillStyle = seededRand(s + 9) > 0.5 ? '#d9c566' : '#8ab867';
          g.fillRect(px + 1, py - 1, 2, 2);
        }
      }
    }
  }

  // Soft sunlit elevation contours for RTS depth
  const sunGrad = g.createRadialGradient(320, 180, 40, 480, 270, 560);
  sunGrad.addColorStop(0, 'rgba(218, 228, 128, 0.13)');
  sunGrad.addColorStop(0.65, 'rgba(20, 40, 18, 0.04)');
  sunGrad.addColorStop(1, 'rgba(10, 22, 12, 0.28)');
  g.fillStyle = sunGrad;
  g.fillRect(0, 0, TD_W, TD_H);

  // 2. Warcraft II Sparkling Coastal Creek (bottom-right) with sandy shore & rocky edge
  g.save();
  g.lineCap = 'round';
  g.strokeStyle = '#9c8353'; // sandy bank
  g.lineWidth = 44;
  g.beginPath();
  g.moveTo(742, 565);
  g.quadraticCurveTo(806, 466, 985, 452);
  g.stroke();

  g.strokeStyle = '#1b4f78'; // deep Warcraft II ocean blue
  g.lineWidth = 30;
  g.stroke();

  g.strokeStyle = '#2b77ab'; // mid-water
  g.lineWidth = 18;
  g.stroke();

  g.strokeStyle = '#75b8d9'; // shore foam highlights
  g.lineWidth = 3;
  g.setLineDash([10, 12]);
  g.stroke();
  g.setLineDash([]);
  g.restore();

  // 3. War-Torn Warcraft II Dirt & Flagstone Road (thick dark-mud curb, packed ochre earth, stones & wheel ruts)
  g.save();
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const tracePath = () => {
    g.beginPath();
    PATH_POINTS.forEach((pt, idx) => {
      if (idx === 0) g.moveTo(pt.x, pt.y);
      else g.lineTo(pt.x, pt.y);
    });
  };

  // Outer grass shadow trench
  tracePath();
  g.strokeStyle = '#253b1a';
  g.lineWidth = 62;
  g.stroke();

  // Dark mud border
  tracePath();
  g.strokeStyle = '#4c3621';
  g.lineWidth = 54;
  g.stroke();

  // Packed dirt surface
  tracePath();
  g.strokeStyle = '#8b6a43';
  g.lineWidth = 44;
  g.stroke();

  // Lighter worn center trail
  tracePath();
  g.strokeStyle = '#a58457';
  g.lineWidth = 28;
  g.stroke();

  // Twin cart wheel ruts
  g.strokeStyle = 'rgba(72, 48, 26, 0.42)';
  g.lineWidth = 3;
  g.setLineDash([16, 10]);
  tracePath();
  g.stroke();
  g.setLineDash([]);

  // Scatter hand-drawn flagstones & dirt speckles along every road segment
  for (let s = 0; s < PATH_POINTS.length - 1; s++) {
    const a = PATH_POINTS[s];
    const b = PATH_POINTS[s + 1];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.floor(len / 14);
    for (let i = 0; i < steps; i++) {
      const t = i / Math.max(1, steps);
      const bx = a.x + (b.x - a.x) * t;
      const by = a.y + (b.y - a.y) * t;
      const seed = s * 500 + i * 23;
      const ox = (seededRand(seed) - 0.5) * 34;
      const oy = (seededRand(seed + 1) - 0.5) * 34;
      const sw = 4 + Math.floor(seededRand(seed + 2) * 6);
      const sh = 3 + Math.floor(seededRand(seed + 3) * 4);
      g.fillStyle = seededRand(seed + 4) > 0.5 ? '#6e5233' : '#b7986a';
      g.fillRect(Math.round(bx + ox), Math.round(by + oy), sw, sh);
      g.fillStyle = 'rgba(30, 20, 12, 0.35)';
      g.fillRect(Math.round(bx + ox), Math.round(by + oy + sh), sw, 1);
    }
  }
  g.restore();

  // 4. Scattered Warcraft II Mossy Rocks & Boulders (non-overlapping scenery)
  const rocks = [
    { x: 224, y: 274, r: 10 },
    { x: 348, y: 248, r: 12 },
    { x: 454, y: 462, r: 11 },
    { x: 586, y: 266, r: 10 },
    { x: 694, y: 120, r: 13 },
    { x: 132, y: 348, r: 11 },
    { x: 816, y: 158, r: 12 },
  ];
  for (const rk of rocks) {
    g.fillStyle = 'rgba(0,0,0,0.34)';
    g.beginPath();
    g.ellipse(rk.x + 3, rk.y + 5, rk.r * 1.15, rk.r * 0.65, 0, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = '#5c6670';
    g.strokeStyle = '#1f262e';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(rk.x - rk.r, rk.y + 3);
    g.lineTo(rk.x - rk.r * 0.6, rk.y - rk.r * 0.8);
    g.lineTo(rk.x + rk.r * 0.45, rk.y - rk.r * 0.9);
    g.lineTo(rk.x + rk.r, rk.y + 1);
    g.lineTo(rk.x + rk.r * 0.5, rk.y + rk.r * 0.65);
    g.lineTo(rk.x - rk.r * 0.7, rk.y + rk.r * 0.6);
    g.closePath();
    g.fill();
    g.stroke();

    // Sunlit stone facet
    g.fillStyle = '#8b96a1';
    g.beginPath();
    g.moveTo(rk.x - rk.r * 0.5, rk.y - rk.r * 0.65);
    g.lineTo(rk.x + rk.r * 0.35, rk.y - rk.r * 0.72);
    g.lineTo(rk.x + rk.r * 0.1, rk.y - 1);
    g.lineTo(rk.x - rk.r * 0.55, rk.y);
    g.closePath();
    g.fill();
  }

  return off;
}

/* ============================================================================
   WARCRAFT II SPRITE & STRUCTURE RENDERERS
   ============================================================================ */

function drawWarcraftPineTree(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save();
  ctx.translate(x, y);

  // Ground shadow
  ctx.fillStyle = 'rgba(10, 20, 10, 0.38)';
  ctx.beginPath();
  ctx.ellipse(5, 7, r * 1.05, r * 0.68, 0, 0, Math.PI * 2);
  ctx.fill();

  // Thick bark trunk
  ctx.fillStyle = '#4a2e19';
  ctx.strokeStyle = '#1c1108';
  ctx.lineWidth = 1.5;
  ctx.fillRect(-3.5, 2, 7, 10);
  ctx.strokeRect(-3.5, 2, 7, 10);

  // 3-tier jagged Warcraft II spruce canopy
  const drawTier = (cy: number, rad: number, fill: string, hi: string) => {
    ctx.beginPath();
    const spikes = 9;
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
      const dist = i % 2 === 0 ? rad : rad * 0.72;
      const px = Math.cos(a) * dist;
      const py = cy + Math.sin(a) * dist * 0.85;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = '#132613';
    ctx.lineWidth = 1.7;
    ctx.stroke();

    // Top-left sunlit frond highlight
    ctx.fillStyle = hi;
    ctx.beginPath();
    ctx.ellipse(-rad * 0.24, cy - rad * 0.22, rad * 0.44, rad * 0.3, -0.35, 0, Math.PI * 2);
    ctx.fill();
  };

  drawTier(0, r * 1.04, '#1b471e', '#2a642c');
  drawTier(-r * 0.34, r * 0.78, '#235a26', '#3a7f38');
  drawTier(-r * 0.64, r * 0.48, '#2f7231', '#5ca64b');
  ctx.restore();
}

function drawHordeWarPortal(ctx: CanvasRenderingContext2D, time: number) {
  ctx.save();
  const px = 14;
  const py = 120;

  // Scorched ground around portal
  ctx.fillStyle = 'rgba(28, 12, 10, 0.55)';
  ctx.beginPath();
  ctx.ellipse(px + 8, py, 34, 46, 0, 0, Math.PI * 2);
  ctx.fill();

  // Swirl fel-crimson portal glow
  const pulse = 0.75 + Math.sin(time * 5.2) * 0.25;
  const pGrad = ctx.createRadialGradient(px + 2, py, 4, px + 6, py, 32);
  pGrad.addColorStop(0, `rgba(254, 215, 102, ${0.95 * pulse})`);
  pGrad.addColorStop(0.45, `rgba(220, 38, 38, ${0.85 * pulse})`);
  pGrad.addColorStop(1, 'rgba(69, 10, 10, 0)');
  ctx.fillStyle = pGrad;
  ctx.beginPath();
  ctx.ellipse(px + 4, py, 24, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Jagged obsidian stone arch & tusks
  ctx.fillStyle = '#33292a';
  ctx.strokeStyle = '#120d0e';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(px - 14, py - 42, 22, 16, 3);
  ctx.roundRect(px - 14, py + 26, 22, 16, 3);
  ctx.fill();
  ctx.stroke();

  // Bone spikes / Orc tusks
  ctx.fillStyle = '#e7dec8';
  for (const sy of [-38, 34]) {
    ctx.beginPath();
    ctx.moveTo(px + 6, py + sy - 4);
    ctx.lineTo(px + 24, py + sy + (sy < 0 ? -9 : 9));
    ctx.lineTo(px + 6, py + sy + 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Flickering fire braziers
  for (const by of [-34, 34]) {
    const fl = 5 + Math.sin(time * 13 + by) * 2.2;
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(px + 2, py + by, fl, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(px + 2, py + by, fl * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawAllianceKeep(ctx: CanvasRenderingContext2D, time: number, lives: number, maxLives: number) {
  ctx.save();
  const gx = 900;
  const gy = 382;

  // Heavy cast shadow
  ctx.fillStyle = 'rgba(10, 16, 22, 0.45)';
  ctx.beginPath();
  ctx.roundRect(gx - 38, gy - 62, 82, 130, 8);
  ctx.fill();

  // Main fortified stone keep wall
  ctx.fillStyle = '#7d8896';
  ctx.strokeStyle = '#161d26';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(gx - 40, gy - 66, 78, 132, 6);
  ctx.fill();
  ctx.stroke();

  // Stone masonry block texture
  ctx.strokeStyle = 'rgba(22, 29, 38, 0.45)';
  ctx.lineWidth = 1.2;
  for (let row = -54; row <= 54; row += 14) {
    ctx.beginPath();
    ctx.moveTo(gx - 39, gy + row);
    ctx.lineTo(gx + 37, gy + row);
    ctx.stroke();
  }
  ctx.fillStyle = '#9aa6b5';
  ctx.fillRect(gx - 38, gy - 64, 14, 128);

  // Crenellations facing the road
  for (let b = -62; b <= 50; b += 18) {
    ctx.fillStyle = '#b4c0ce';
    ctx.strokeStyle = '#161d26';
    ctx.lineWidth = 1.8;
    ctx.fillRect(gx - 46, gy + b, 11, 12);
    ctx.strokeRect(gx - 46, gy + b, 11, 12);
  }

  // Heavy Oak Portcullis Gate with Iron Bars
  ctx.fillStyle = '#5c3417';
  ctx.strokeStyle = '#1e120a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(gx - 36, gy - 25, 28, 50, 5);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#2c3642';
  ctx.lineWidth = 2;
  for (let bx = -30; bx <= -14; bx += 6) {
    ctx.beginPath();
    ctx.moveTo(gx + bx, gy - 24);
    ctx.lineTo(gx + bx, gy + 24);
    ctx.stroke();
  }
  for (let by = -14; by <= 14; by += 14) {
    ctx.beginPath();
    ctx.moveTo(gx - 35, gy + by);
    ctx.lineTo(gx - 9, gy + by);
    ctx.stroke();
  }

  // Central Royal Blue Alliance Keep Roof + Gold Lion Crest
  ctx.fillStyle = '#1d4ed8';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(gx - 4, gy - 32);
  ctx.lineTo(gx + 34, gy - 38);
  ctx.lineTo(gx + 34, gy + 38);
  ctx.lineTo(gx - 4, gy + 32);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Roof ridge highlight
  ctx.strokeStyle = '#60a5fa';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(gx - 2, gy);
  ctx.lineTo(gx + 32, gy);
  ctx.stroke();

  // Golden shield emblem on keep roof
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#713f12';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(gx + 15, gy, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1e3a8a';
  ctx.beginPath();
  ctx.arc(gx + 15, gy, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Corner Watch Turrets with Blue Conical Roofs & Waving Alliance Pennants
  const wave = Math.sin(time * 6.5) * 3.5;
  for (const ty of [gy - 58, gy + 58]) {
    ctx.fillStyle = '#64748b';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(gx + 6, ty, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.arc(gx + 6, ty - 2, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(gx + 6, ty - 2, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Waving banner pennant
    ctx.fillStyle = '#3b82f6';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(gx + 6, ty - 6);
    ctx.quadraticCurveTo(gx + 18, ty - 9 + wave * 0.6, gx + 31, ty - 4 + wave);
    ctx.lineTo(gx + 26, ty + wave * 0.7);
    ctx.lineTo(gx + 31, ty + 4 + wave);
    ctx.quadraticCurveTo(gx + 18, ty + 2 + wave * 0.4, gx + 6, ty + 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Damage smoke when castle is low on HP
  if (lives <= Math.ceil(maxLives * 0.5)) {
    const sm = 0.4 + Math.sin(time * 8) * 0.18;
    ctx.fillStyle = `rgba(30, 30, 34, ${sm})`;
    ctx.beginPath();
    ctx.arc(gx - 22, gy - 12 - ((time * 18) % 24), 9, 0, Math.PI * 2);
    ctx.arc(gx - 14, gy + 16 - ((time * 14 + 12) % 24), 11, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawWarcraftTower(
  ctx: CanvasRenderingContext2D,
  t: PlacedTower,
  isSelected: boolean,
  overdrive: boolean,
  time: number
) {
  ctx.save();
  ctx.translate(t.x, t.y);

  // Ground shadow
  ctx.fillStyle = 'rgba(8, 14, 10, 0.45)';
  ctx.beginPath();
  ctx.ellipse(3, 8, 26, 17, 0, 0, Math.PI * 2);
  ctx.fill();

  // Overdrive golden rune ring
  if (overdrive) {
    ctx.save();
    ctx.rotate(time * 2.4);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 2, 29, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Warcraft II green selection square/ring
  if (isSelected) {
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 4, 28, 20, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Stone foundation platform (octagonal chiseled Warcraft II base)
  const baseR = 23 + (t.level - 1) * 1.3;
  ctx.fillStyle = '#5e6875';
  ctx.strokeStyle = '#151b24';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = Math.cos(a) * baseR;
    const py = 3 + Math.sin(a) * baseR * 0.78;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Masonry inner rim
  ctx.fillStyle = '#8591a1';
  ctx.beginPath();
  ctx.ellipse(0, 1, baseR * 0.78, baseR * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();

  const kick = t.recoil * 5;

  if (t.type === 'archer') {
    // === WARCRAFT II HUMAN GUARD TOWER ===
    // Timber & stone keep body
    ctx.fillStyle = '#8d99a8';
    ctx.strokeStyle = '#151b24';
    ctx.lineWidth = 2;
    ctx.fillRect(-15, -16, 30, 21);
    ctx.strokeRect(-15, -16, 30, 21);

    // Timber cross-beams
    ctx.fillStyle = '#784421';
    ctx.fillRect(-17, -19, 34, 6);
    ctx.strokeRect(-17, -19, 34, 6);

    // Battlement merlons
    ctx.fillStyle = '#adb8c7';
    for (const mx of [-16, -5, 6]) {
      ctx.fillRect(mx, -24, 9, 6);
      ctx.strokeRect(mx, -24, 9, 6);
    }

    // Royal Alliance Blue Banner hanging down front
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(-5, -11, 10, 13);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-5, -11, 10, 13);

    // Level 2+ twin side shields
    if (t.level >= 2) {
      ctx.fillStyle = '#2563eb';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.3;
      for (const sx of [-15, 15]) {
        ctx.beginPath();
        ctx.arc(sx, -5, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Level 3 gilded archer pavilion trim
    if (t.level >= 3) {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-17, -20, 34, 2.5);
    }

    // Elven Archer + Rotating Warbow on top parapet
    ctx.save();
    ctx.translate(0, -16);
    // Hooded cloak
    ctx.fillStyle = '#1d4ed8';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f5d0a9';
    ctx.beginPath();
    ctx.arc(Math.cos(t.angle) * 2.5, Math.sin(t.angle) * 2.5, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Rotating Bow + Nocked Arrow
    ctx.rotate(t.angle);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(4 - kick * 0.5, 0, 11, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(6 - kick * 0.5, -10);
    ctx.lineTo(2 - kick, 0);
    ctx.lineTo(6 - kick * 0.5, 10);
    ctx.stroke();
    // Ready arrow
    ctx.strokeStyle = t.level >= 3 ? '#fde047' : '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(2 - kick, 0);
    ctx.lineTo(17 - kick * 0.4, 0);
    ctx.stroke();
    ctx.restore();
  } else if (t.type === 'cannon') {
    // === WARCRAFT II DWARVEN CANNON TOWER ===
    // Heavy iron-riveted stone turret drum
    ctx.fillStyle = '#6c7582';
    ctx.strokeStyle = '#11161d';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -5, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Iron armor bands & rivets
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -5, 14, 0, Math.PI * 2);
    ctx.stroke();

    // Stacked cannonballs beside turret
    ctx.fillStyle = '#1e293b';
    for (const [bx, by] of [
      [-15, 7],
      [-10, 9],
      [-13, 4],
    ]) {
      ctx.beginPath();
      ctx.arc(bx, by, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Swiveling Heavy Siege Cannon Barrel with Kickback!
    ctx.save();
    ctx.translate(0, -6);
    ctx.rotate(t.angle);

    // Oak carriage mount
    ctx.fillStyle = '#7c3f16';
    ctx.strokeStyle = '#1f1005';
    ctx.lineWidth = 1.6;
    ctx.fillRect(-10 - kick, -8, 16, 16);
    ctx.strokeRect(-10 - kick, -8, 16, 16);

    const barrelCount = t.level >= 2 ? 2 : 1;
    const offsets = barrelCount === 2 ? [-4.2, 4.2] : [0];
    for (const oy of offsets) {
      ctx.fillStyle = '#27303d';
      ctx.strokeStyle = '#090d14';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-6 - kick, oy - 4.2, 24 + (t.level === 3 ? 3 : 0), 8.4, 2.5);
      ctx.fill();
      ctx.stroke();

      // Brass muzzle ring
      ctx.fillStyle = t.level >= 3 ? '#facc15' : '#d97706';
      ctx.fillRect(14 - kick, oy - 4.8, 3.5, 9.6);
    }

    // Muzzle Blast Flash on Fire!
    if (t.fireFlash > 0) {
      const f = t.fireFlash / 0.22;
      ctx.fillStyle = `rgba(254, 240, 138, ${f})`;
      ctx.beginPath();
      ctx.arc(23, 0, 12 * f, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(249, 115, 22, ${f * 0.85})`;
      ctx.beginPath();
      ctx.arc(25, 0, 17 * f, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Dwarven Gunner Helmet peeking behind breech
    ctx.fillStyle = '#b45309';
    ctx.strokeStyle = '#11161d';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-Math.cos(t.angle) * 7, -6 - Math.sin(t.angle) * 7, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (t.type === 'frost') {
    // === WARCRAFT II DALARAN FROST SPIRE ===
    // Pale runed marble tower pillar
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, 4);
    ctx.lineTo(-10, -18);
    ctx.lineTo(10, -18);
    ctx.lineTo(14, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ice-blue rune trim
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(-10, -14, 20, 4);
    ctx.fillRect(-12, -3, 24, 3);

    // Floating Rotating Frost Crystal
    const hover = Math.sin(time * 4.5 + t.padId) * 2.5;
    ctx.save();
    ctx.translate(0, -24 + hover);
    ctx.fillStyle = t.fireFlash > 0 ? '#ffffff' : '#38bdf8';
    ctx.strokeStyle = '#0c4a6e';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -11 - t.level * 1.5);
    ctx.lineTo(8 + t.level, 0);
    ctx.lineTo(0, 9);
    ctx.lineTo(-8 - t.level, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(3.5, 0);
    ctx.lineTo(0, 4);
    ctx.lineTo(-3.5, 0);
    ctx.closePath();
    ctx.fill();

    // Orbiting ice shards for level 2+
    if (t.level >= 2) {
      for (let k = 0; k < t.level; k++) {
        const a = time * 3.2 + (k * Math.PI * 2) / t.level;
        ctx.fillStyle = '#bae6fd';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 14, Math.sin(a) * 6, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  } else {
    // === WARCRAFT II MAGE / STORM TOWER ===
    // Dark arcane stone tower with purple & gold Dalaran trim
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-15, 4);
    ctx.lineTo(-11, -18);
    ctx.lineTo(11, -18);
    ctx.lineTo(15, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Violet arcane sash + gold rune band
    ctx.fillStyle = '#6d28d9';
    ctx.fillRect(-11, -16, 22, 6);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-12, -10, 24, 2.5);

    // Crackling Storm Orb hovering between iron prongs
    const pulse = 1 + Math.sin(time * 9 + t.padId) * 0.16;
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-10, -18);
    ctx.lineTo(-13, -27);
    ctx.moveTo(10, -18);
    ctx.lineTo(13, -27);
    ctx.stroke();

    const orbR = (7.5 + t.level * 1.4) * pulse;
    const oGrad = ctx.createRadialGradient(0, -25, 1, 0, -25, orbR * 1.7);
    oGrad.addColorStop(0, '#ffffff');
    oGrad.addColorStop(0.45, '#c4b5fd');
    oGrad.addColorStop(1, 'rgba(124, 58, 237, 0)');
    ctx.fillStyle = oGrad;
    ctx.beginPath();
    ctx.arc(0, -25, orbR * 1.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = t.fireFlash > 0 ? '#ffffff' : '#a78bfa';
    ctx.strokeStyle = '#3b0764';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -25, orbR * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Stunned by Red Dragon Fireball overlay!
  if (t.stunTimer > 0) {
    const pulse = 0.55 + Math.sin(time * 14) * 0.35;
    ctx.strokeStyle = `rgba(248, 113, 113, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -6, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fecaca';
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 2.4;
    ctx.font = '800 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText('BETÄUBT', 0, -34);
    ctx.fillText('BETÄUBT', 0, -34);
  }

  // Warcraft II Gold Rank Chevrons / Stars at base
  ctx.fillStyle = t.level >= 4 ? '#fde047' : '#facc15';
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 2.5;
  ctx.font = '800 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const stars = t.level <= 3 ? '★'.repeat(t.level) : `★${t.level}`;
  ctx.strokeText(stars, 0, 15);
  ctx.fillText(stars, 0, 15);

  ctx.restore();
}

function drawWarcraftEnemy(ctx: CanvasRenderingContext2D, e: TdEnemy, time: number) {
  ctx.save();
  const stride = Math.sin(e.bob * 1.4);
  const hop = Math.abs(stride) * (e.kind === 'wolf' ? 3.5 : 2.2);
  ctx.translate(e.x, e.y - hop);

  // Ground shadow (stays on road)
  ctx.fillStyle = 'rgba(8, 12, 8, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, e.radius * 0.72 + hop, e.radius * 0.95, e.radius * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();

  const flash = e.hitFlash > 0;
  const frozen = e.freezeTimer > 0;
  const slowed = e.slowTimer > 0;

  ctx.save();
  if (e.facing < 0) ctx.scale(-1, 1);

  if (e.kind === 'goblin') {
    // === WARCRAFT II ORC GRUNT / GOBLIN RAIDER ===
    // Boots
    ctx.fillStyle = '#3f2818';
    ctx.fillRect(-6 + stride * 3, 6, 5, 6);
    ctx.fillRect(1 - stride * 3, 6, 5, 6);

    // Muscular green torso + leather harness
    ctx.fillStyle = flash ? '#ffffff' : frozen ? '#7dd3fc' : '#4d8b31';
    ctx.strokeStyle = '#141e12';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 1, 10, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Red Horde pauldron
    ctx.fillStyle = flash ? '#ffffff' : '#b91c1c';
    ctx.beginPath();
    ctx.arc(-7, -2, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Horned iron helm & orc jaw
    ctx.fillStyle = flash ? '#ffffff' : '#64748b';
    ctx.beginPath();
    ctx.arc(1, -7, 6.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Little horns
    ctx.fillStyle = '#e7e5e4';
    ctx.beginPath();
    ctx.moveTo(-4, -10);
    ctx.lineTo(-8, -15);
    ctx.lineTo(-1, -12);
    ctx.moveTo(6, -10);
    ctx.lineTo(10, -15);
    ctx.lineTo(3, -12);
    ctx.fill();

    // Glowing red eyes
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(2, -7, 2.2, 2);

    // Swinging Iron Battle-Axe
    ctx.save();
    ctx.translate(8, 0);
    ctx.rotate(stride * 0.45 - 0.3);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(0, -10);
    ctx.stroke();
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(8, -13);
    ctx.lineTo(9, -3);
    ctx.lineTo(0, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (e.kind === 'wolf') {
    // === WARCRAFT II DIRE WARG ===
    ctx.fillStyle = flash ? '#ffffff' : frozen ? '#7dd3fc' : '#475569';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.9;

    // Bounding legs
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(-7, 3);
    ctx.lineTo(-10 - stride * 5, 11);
    ctx.moveTo(6, 3);
    ctx.lineTo(10 + stride * 5, 11);
    ctx.stroke();

    // Sleek wolf body
    ctx.fillStyle = flash ? '#ffffff' : frozen ? '#7dd3fc' : '#52525b';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-1, 1, 13, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crimson Horde war-saddle
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-5, -6, 8, 6);

    // Snarling wolf head & pointed ears
    ctx.fillStyle = flash ? '#ffffff' : '#3f3f46';
    ctx.beginPath();
    ctx.moveTo(8, -6);
    ctx.lineTo(17, -2);
    ctx.lineTo(15, 4);
    ctx.lineTo(7, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Ears
    ctx.beginPath();
    ctx.moveTo(7, -6);
    ctx.lineTo(6, -12);
    ctx.lineTo(11, -6);
    ctx.fill();
    ctx.stroke();
    // Amber eye & fangs
    ctx.fillStyle = '#facc15';
    ctx.fillRect(11, -4, 2.2, 2.2);
  } else if (e.kind === 'knight') {
    // === WARCRAFT II DEATH KNIGHT / BLACKROCK ARMORED WARRIOR ===
    // Billowing crimson war-cape
    ctx.fillStyle = '#991b1b';
    ctx.strokeStyle = '#1f0909';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6, -6);
    ctx.lineTo(-16 - stride * 2, 8);
    ctx.lineTo(-5, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Heavy black-iron plate armor
    ctx.fillStyle = flash ? '#ffffff' : frozen ? '#7dd3fc' : '#334155';
    ctx.strokeStyle = '#090d14';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-10, -9, 20, 20, 5);
    ctx.fill();
    ctx.stroke();

    // Spiked iron shoulder pads
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(-9, -6, 5.5, 0, Math.PI * 2);
    ctx.arc(9, -6, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Great Helm with glowing red eyes
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, -12, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f87171';
    ctx.fillRect(1, -13, 5, 2.2);

    // Spiked Tower Shield + Broadsword
    ctx.fillStyle = '#7f1d1d';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(7, -6, 8, 15, 2);
    ctx.fill();
    ctx.stroke();
  } else if (e.kind === 'ogre') {
    // === WARCRAFT II TWO-HEADED OGRE ===
    // Huge stomping feet
    ctx.fillStyle = '#5c4028';
    ctx.fillRect(-11 + stride * 4, 12, 8, 7);
    ctx.fillRect(3 - stride * 4, 12, 8, 7);

    // Hulking ochre torso
    ctx.fillStyle = flash ? '#ffffff' : frozen ? '#7dd3fc' : '#c28b59';
    ctx.strokeStyle = '#24170c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 2, 17, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Iron-studded war belt
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(-15, 5, 30, 6);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(-3, 5, 6, 6);

    // TWO Iconic Warcraft II Ogre Heads!
    for (const hx of [-6, 6]) {
      ctx.fillStyle = flash ? '#ffffff' : frozen ? '#93c5fd' : '#d29c6a';
      ctx.strokeStyle = '#24170c';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.arc(hx, -13, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Horn on each head
      ctx.fillStyle = '#f5f5f4';
      ctx.beginPath();
      ctx.moveTo(hx - 2, -19);
      ctx.lineTo(hx + (hx < 0 ? -6 : 6), -25);
      ctx.lineTo(hx + 3, -19);
      ctx.fill();
      // Angry eyes
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(hx + 1, -14, 2.5, 2);
    }

    // Giant Spiked Club
    ctx.save();
    ctx.translate(14, -2);
    ctx.rotate(stride * 0.35 - 0.5);
    ctx.fillStyle = '#5c3a21';
    ctx.strokeStyle = '#1c1008';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-3, -18, 8, 22, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(4, -15, 4, 3);
    ctx.fillRect(-6, -12, 4, 3);
    ctx.restore();
  } else {
    // === WARCRAFT II RED DRAGON WAR-BOSS ===
    const wingFlap = Math.sin(time * 9.5 + e.id) * 10;

    // Sweeping Leathery Crimson Wings
    ctx.fillStyle = flash ? '#ffffff' : frozen ? '#7dd3fc' : '#991b1b';
    ctx.strokeStyle = '#2b0909';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-4, -4);
    ctx.lineTo(-26, -24 + wingFlap);
    ctx.lineTo(-14, -6 + wingFlap * 0.4);
    ctx.lineTo(-24, 4 + wingFlap * 0.5);
    ctx.lineTo(-4, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(4, -4);
    ctx.lineTo(20, -26 - wingFlap);
    ctx.lineTo(14, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Armored Crimson Dragon Body + Gold Belly Scales
    ctx.fillStyle = flash ? '#ffffff' : frozen ? '#7dd3fc' : '#dc2626';
    ctx.strokeStyle = '#2b0909';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 1, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.ellipse(3, 5, 13, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fierce Horned Dragon Head & Glowing Maw
    ctx.fillStyle = flash ? '#ffffff' : '#b91c1c';
    ctx.beginPath();
    ctx.moveTo(10, -11);
    ctx.lineTo(28, -5);
    ctx.lineTo(26, 4);
    ctx.lineTo(10, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Golden Crown Horns
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(12, -11);
    ctx.lineTo(4, -24);
    ctx.lineTo(17, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Burning Eye
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(19, -5, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore(); // undo facing flip

  // Frost crystal cage overlay when frozen / chill aura when slowed
  if (frozen) {
    ctx.fillStyle = 'rgba(125, 211, 252, 0.45)';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-e.radius, e.radius * 0.6);
    ctx.lineTo(-e.radius * 0.6, -e.radius);
    ctx.lineTo(e.radius * 0.5, -e.radius * 1.1);
    ctx.lineTo(e.radius, e.radius * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (slowed) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, e.radius * 0.65, e.radius * 0.9, e.radius * 0.35, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Warcraft II Crisp Framed Health Bar
  const bw = e.kind === 'boss' ? 52 : e.kind === 'ogre' ? 38 : 30;
  const pct = Math.max(0, Math.min(1, e.hp / e.maxHp));
  const barY = -e.radius - (e.kind === 'boss' ? 16 : 12);
  ctx.fillStyle = '#090d12';
  ctx.fillRect(-bw * 0.5 - 1, barY - 1, bw + 2, 7);
  ctx.fillStyle = '#3f1d1d';
  ctx.fillRect(-bw * 0.5, barY, bw, 5);
  ctx.fillStyle = pct > 0.55 ? '#22c55e' : pct > 0.25 ? '#eab308' : '#ef4444';
  ctx.fillRect(-bw * 0.5, barY, bw * pct, 5);

  // Subtle trait pips beside healthbar (Armor shield on Knights, Regen cross on Ogres)
  if (e.armor > 0) {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(bw * 0.5 + 3, barY - 1, 5, 7);
  } else if (e.regenRate > 0 && e.slowTimer <= 0 && e.freezeTimer <= 0) {
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(bw * 0.5 + 4, barY, 3, 5);
    ctx.fillRect(bw * 0.5 + 3, barY + 1, 5, 3);
  }

  ctx.restore();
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

  const terrainCanvas = buildWarcraftTerrainCanvas();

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

  // Inline Vocabulary Forge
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
  let gold = 110;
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
  let meteors: MeteorStrike[] = [];
  let explosions: TdExplosion[] = [];
  let scorches: GroundScorch[] = [];
  let bolts: LightningBolt[] = [];
  let particles: TdParticle[] = [];
  let floats: TdFloat[] = [];

  let spawnQueue: EnemyKind[] = [];
  let spawnTimer = 0;
  let waveIntermission = 0;
  let nextEnemyId = 1;

  let vocabPool: TdVocabWord[] = [];
  let recentIds: string[] = [];
  let currentWord: TdVocabWord | null = null;
  let askGermanToEnglish = true;
  let currentChoices: Array<{ label: string; isCorrect: boolean }> = [];

  let lcWords: TdVocabWord[] = [];
  let lcIndex = 0;

  let simTime = 0;
  let screenShake = 0;
  let damageFlash = 0;
  let blastFlash = 0;
  let bannerTimer: number | null = null;
  let feedbackTimer: number | null = null;
  let rafId = 0;
  let lastTs = 0;

  // Scenic Warcraft II Pine Clusters (outside path & build pads)
  const sceneryTrees: Array<{ x: number; y: number; r: number }> = [
    { x: 46, y: 44, r: 22 },
    { x: 106, y: 38, r: 19 },
    { x: 245, y: 40, r: 21 },
    { x: 438, y: 44, r: 20 },
    { x: 646, y: 40, r: 23 },
    { x: 756, y: 48, r: 22 },
    { x: 848, y: 60, r: 24 },
    { x: 916, y: 118, r: 22 },
    { x: 896, y: 220, r: 19 },
    { x: 52, y: 316, r: 24 },
    { x: 38, y: 416, r: 21 },
    { x: 278, y: 496, r: 22 },
    { x: 480, y: 492, r: 23 },
    { x: 594, y: 490, r: 20 },
    { x: 782, y: 486, r: 19 },
    { x: 912, y: 496, r: 20 },
  ];

  /* ---------- Speech, Banners & Bombastic Explosion Engine ---------- */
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

  function addFloat(x: number, y: number, text: string, color: string) {
    floats.push({ x, y, vy: -38, text, color, life: 1.05, maxLife: 1.05 });
  }

  function spawnParticles(
    x: number,
    y: number,
    count: number,
    colors: string[],
    opts?: {
      maxSpd?: number;
      kind?: TdParticle['kind'];
      gravity?: number;
      minR?: number;
      maxR?: number;
      life?: number;
      z?: number;
      vzMax?: number;
    }
  ) {
    const maxSpd = opts?.maxSpd ?? 170;
    const kind = opts?.kind ?? 'spark';
    const gravity = opts?.gravity ?? 0;
    const minR = opts?.minR ?? 2.2;
    const maxR = opts?.maxR ?? 5.2;
    const baseLife = opts?.life ?? 0.55;
    const z0 = opts?.z ?? 0;
    const vzMax = opts?.vzMax ?? 120;

    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 24 + Math.random() * maxSpd;
      const life = baseLife * (0.65 + Math.random() * 0.65);
      particles.push({
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 8,
        z: z0,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.78,
        vz: 40 + Math.random() * vzMax,
        gravity,
        r: minR + Math.random() * (maxR - minR),
        color: colors[Math.floor(Math.random() * colors.length)],
        kind,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
        life,
        maxLife: life,
      });
    }
  }

  function triggerBombasticExplosion(
    x: number,
    y: number,
    kind: TdExplosion['kind'],
    scale = 1
  ) {
    const plumes: ExplosionPlume[] = [];
    const plumeCount =
      kind === 'boss' ? 18 : kind === 'meteor' ? 14 : kind === 'cannon' ? 11 : kind === 'castle' ? 14 : 7;
    const maxRadius =
      (kind === 'boss' ? 92 : kind === 'meteor' ? 76 : kind === 'cannon' ? 62 : kind === 'castle' ? 74 : 42) *
      scale;

    const smokeKind: ExplosionPlume['kind'] =
      kind === 'frost' ? 'ice' : kind === 'arcane' ? 'arcane' : 'smoke';
    const coreKind: ExplosionPlume['kind'] =
      kind === 'frost' ? 'ice' : kind === 'arcane' ? 'arcane' : 'fire';

    // Dark billowing smoke plumes rising after fireball
    for (let i = 0; i < Math.ceil(plumeCount * 0.7); i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.random() * maxRadius * 0.42;
      plumes.push({
        ox: Math.cos(a) * d,
        oy: Math.sin(a) * d * 0.7,
        vx: Math.cos(a) * (12 + Math.random() * 26),
        vy: -22 - Math.random() * 34,
        delay: 0.04 + Math.random() * 0.14,
        maxR: (14 + Math.random() * 18) * scale,
        life: 0.78 + Math.random() * 0.45,
        maxLife: 1.15,
        kind: smokeKind,
      });
    }

    // Staggered roaring fireball clusters (Warcraft II multi-puff detonation!)
    for (let i = 0; i < plumeCount; i++) {
      const a = (i / plumeCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const d = (0.12 + Math.random() * 0.52) * maxRadius * 0.65;
      plumes.push({
        ox: Math.cos(a) * d,
        oy: Math.sin(a) * d * 0.68,
        vx: Math.cos(a) * (18 + Math.random() * 48),
        vy: Math.sin(a) * (12 + Math.random() * 34) - 18,
        delay: Math.random() * 0.11,
        maxR: (12 + Math.random() * 18) * scale,
        life: 0.34 + Math.random() * 0.24,
        maxLife: 0.54,
        kind: coreKind,
      });
    }

    explosions.push({
      x,
      y,
      age: 0,
      duration: kind === 'boss' ? 1.25 : 0.95,
      maxRadius,
      scale,
      kind,
      plumes,
    });

    // Stamp charred crater / frost ring onto terrain
    if (kind === 'cannon' || kind === 'meteor' || kind === 'boss' || kind === 'castle') {
      scorches.push({
        x,
        y,
        r: maxRadius * (kind === 'boss' ? 0.58 : 0.48),
        life: 18,
        maxLife: 18,
        kind: 'crater',
        seed: Math.random() * 100,
      });
      if (scorches.length > 36) scorches.shift();

      // Flying burning shrapnel, dirt clods & bright embers
      spawnParticles(x, y, Math.round(18 * scale), ['#fef08a', '#fb923c', '#ef4444', '#ffffff'], {
        maxSpd: 260 * scale,
        kind: 'ember',
        gravity: 340,
        minR: 2,
        maxR: 4.5,
        life: 0.62,
        vzMax: 190,
      });
      spawnParticles(x, y, Math.round(12 * scale), ['#3f3126', '#574332', '#262626', '#7c2d12'], {
        maxSpd: 210 * scale,
        kind: 'debris',
        gravity: 520,
        minR: 3,
        maxR: 6.5,
        life: 0.78,
        vzMax: 240,
      });

      const shakePower = kind === 'boss' ? 16 : kind === 'meteor' ? 11 : kind === 'castle' ? 13 : 6.5 * scale;
      screenShake = Math.max(screenShake, shakePower);
      blastFlash = Math.max(blastFlash, kind === 'boss' ? 0.36 : kind === 'meteor' ? 0.2 : 0.1);
      audio.explode(kind === 'boss' ? 'mega' : kind === 'meteor' || kind === 'castle' ? 'big' : 'small');
    } else if (kind === 'frost') {
      scorches.push({
        x,
        y,
        r: maxRadius * 0.72,
        life: 6,
        maxLife: 6,
        kind: 'frost',
        seed: Math.random() * 100,
      });
      spawnParticles(x, y, 16, ['#e0f2fe', '#7dd3fc', '#38bdf8', '#ffffff'], {
        maxSpd: 185,
        kind: 'shard',
        gravity: 260,
        minR: 2.5,
        maxR: 5.5,
        life: 0.52,
        vzMax: 150,
      });
    } else {
      spawnParticles(x, y, 14, ['#e9d5ff', '#c4b5fd', '#38bdf8', '#ffffff'], {
        maxSpd: 195,
        kind: 'spark',
        gravity: 80,
        minR: 2,
        maxR: 4.5,
        life: 0.42,
      });
    }
  }

  // Recursive jagged Warcraft II Storm-Bolt generator with forks
  function buildJaggedBolt(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    width: number,
    depth: number,
    out: LightningBolt['segments']
  ) {
    if (depth <= 0) {
      out.push({ x1, y1, x2, y2, width });
      return;
    }
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    const nx = -dy / Math.max(1, len);
    const ny = dx / Math.max(1, len);
    const jitter = (Math.random() - 0.5) * Math.min(34, len * 0.34);
    const mx = (x1 + x2) * 0.5 + nx * jitter;
    const my = (y1 + y2) * 0.5 + ny * jitter;

    buildJaggedBolt(x1, y1, mx, my, width, depth - 1, out);
    buildJaggedBolt(mx, my, x2, y2, width, depth - 1, out);

    // Random crackling side fork
    if (depth === 2 && Math.random() < 0.65) {
      const fx = mx + dx * 0.25 + nx * (Math.random() - 0.5) * 42;
      const fy = my + dy * 0.25 + ny * (Math.random() - 0.5) * 42;
      buildJaggedBolt(mx, my, fx, fy, width * 0.48, 1, out);
    }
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
          ? `SERIE ×${quizCombo} (+${Math.min(14, (quizCombo - 1) * 2)} EXTRA GOLD)`
          : 'Richtig = +18 Gold · +16 Mana · Überladung';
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
      const bonusGold = Math.min(14, (quizCombo - 1) * 2);
      const earnedGold = 18 + bonusGold;
      const earnedScore = 45 + quizCombo * 12;
      gold += earnedGold;
      score += earnedScore;
      mana = Math.min(maxMana, mana + 16);
      overdriveTimer = 3.2;

      let cleansedCount = 0;
      for (const t of towers) {
        if (t.stunTimer > 0) {
          t.stunTimer = 0;
          cleansedCount++;
        }
        spawnParticles(t.x, t.y - 10, 8, ['#fde047', '#38bdf8', '#ffffff'], {
          maxSpd: 110,
          kind: 'spark',
          life: 0.45,
        });
      }

      if (clickedBtn) clickedBtn.classList.add('is-correct');
      if (askGermanToEnglish) speakEnglish(word.english);
      audio.answerGood();
      showFeedback(
        cleansedCount > 0
          ? `✓ Richtig! +${earnedGold} Gold · Türme befreit & überladen!`
          : `✓ Richtig! +${earnedGold} Gold · +16 Mana · Türme überladen!`,
        'good',
        1300
      );

      quizLockTimer = 0.34;
      window.setTimeout(() => {
        if (phase === 'playing') {
          quizLockTimer = 0;
          nextVocabQuestion();
          updateHud();
        }
      }, 350);
    } else {
      totalWrong++;
      quizCombo = 0;
      enemySurgeTimer = 3.0;
      if (clickedBtn) clickedBtn.classList.add('is-wrong');
      const rightIdx = currentChoices.findIndex((c) => c.isCorrect);
      if (rightIdx >= 0 && elQuizBtns[rightIdx]) {
        elQuizBtns[rightIdx]!.classList.add('is-correct');
      }
      audio.answerBad();
      const rightLabel = askGermanToEnglish ? word.english : word.german;
      showFeedback(`✕ Falsch! Richtig: „${rightLabel}“ · Horde stürmt schneller!`, 'bad', 1650);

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
    const baseCount = Math.min(46, 7 + waveNum * 3);
    for (let i = 0; i < baseCount; i++) {
      if (waveNum >= 7 && i % 6 === 5) list.push('ogre');
      else if (waveNum >= 4 && i % 5 === 4) list.push('ogre');
      else if (waveNum >= 3 && i % 3 === 2) list.push('knight');
      else if (waveNum >= 2 && i % 3 === 1) list.push('wolf');
      else list.push('goblin');
    }
    if (waveNum >= 7 && waveNum % 3 !== 0) {
      list.push('ogre', 'knight');
    }
    if (waveNum % 3 === 0) {
      const dragonCount = 1 + Math.floor((waveNum - 3) / 6);
      for (let d = 0; d < dragonCount; d++) {
        list.push('boss');
        if (waveNum >= 6) list.push('knight');
      }
    }
    spawnQueue = list;
    spawnTimer = 0.38;
    waveIntermission = 0;
    const dragonCount = waveNum % 3 === 0 ? 1 + Math.floor((waveNum - 3) / 6) : 0;
    showBanner(
      dragonCount > 1
        ? `⚔️ WELLE ${waveNum} · ${dragonCount} ROTE DRACHEN IM ANFLUG!`
        : dragonCount === 1
        ? `⚔️ WELLE ${waveNum} · ROTER DRACHE IM ANFLUG!`
        : waveNum >= 6
        ? `⚔️ WELLE ${waveNum} · ELITE-HORDE GREIFT AN!`
        : `⚔️ WELLE ${waveNum} · DIE HORDE RÜCKT AN!`,
      1800
    );
    updateHud();
  }

  function spawnEnemy(kind: EnemyKind) {
    // Exponential late-wave scaling so defenses stay challenged well past Wave 10+
    const scale = Math.pow(1.23, wave - 1) * (1 + Math.max(0, wave - 5) * 0.08);
    let hp = 52 * scale;
    let spd = Math.min(135, 64 + wave * 3.8);
    let rad = 14;
    let rewardGold = 7;
    let rewardScore = 30;
    let castleDmg = 1;
    let armor = 0;
    let regenRate = 0;

    if (kind === 'wolf') {
      hp = 38 * scale;
      spd = Math.min(195, 112 + wave * 4.6);
      rad = 13;
      rewardGold = 8;
      rewardScore = 38;
    } else if (kind === 'knight') {
      hp = 118 * scale;
      spd = Math.min(115, 55 + wave * 2.8);
      rad = 16;
      rewardGold = 13;
      rewardScore = 58;
      armor = Math.min(0.55, 0.4 + Math.max(0, wave - 4) * 0.015);
    } else if (kind === 'ogre') {
      hp = 230 * scale;
      spd = Math.min(96, 44 + wave * 2.3);
      rad = 20;
      rewardGold = 22;
      rewardScore = 95;
      castleDmg = 2;
      regenRate = 0.024;
    } else if (kind === 'boss') {
      hp = 560 * scale;
      spd = Math.min(86, 41 + wave * 2.0);
      rad = 26;
      rewardGold = 60;
      rewardScore = 300;
      castleDmg = 3;
      armor = 0.22;
    }

    enemies.push({
      id: nextEnemyId++,
      kind,
      x: PATH_POINTS[0].x,
      y: PATH_POINTS[0].y,
      vx: spd,
      vy: 0,
      facing: 1,
      pathIndex: 0,
      progress: 0,
      hp: Math.round(hp),
      maxHp: Math.round(hp),
      armor,
      regenRate,
      abilityCooldown: kind === 'boss' ? 3.2 : 0,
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
    const lvlMult = 1 + (t.level - 1) * 0.48;
    const overdriveDmg = overdriveTimer > 0 ? 1.18 : 1;
    const mult = UPGRADE_COST_MULT[Math.min(UPGRADE_COST_MULT.length - 1, Math.max(0, t.level - 1))];
    return {
      range: def.range + (t.level - 1) * 16,
      damage: Math.round(def.damage * lvlMult * overdriveDmg),
      fireRate: def.fireRate * (1 + (t.level - 1) * 0.16) * (overdriveTimer > 0 ? 1.42 : 1),
      upgradeCost: Math.round(def.cost * mult),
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
      recoil: 0,
      stunTimer: 0,
      totalSpent: def.cost,
    });
    selectedPadId = padId;
    audio.build();
    spawnParticles(pad.x, pad.y, 18, ['#d6c19e', '#94a3b8', def.accent, '#facc15'], {
      maxSpd: 145,
      kind: 'debris',
      gravity: 360,
      life: 0.55,
      vzMax: 160,
    });
    addFloat(pad.x, pad.y - 26, `${def.icon} ${def.name}`, '#fef08a');
    updateHud();
  }

  function upgradeSelectedTower() {
    if (selectedPadId === null || phase !== 'playing' || paused) return;
    const t = towers.find((tw) => tw.padId === selectedPadId);
    if (!t || t.level >= MAX_TOWER_LEVEL) return;
    const stats = towerStats(t);
    if (gold < stats.upgradeCost) {
      showFeedback(`Du brauchst ${stats.upgradeCost} Gold zum Verbessern!`, 'bad', 1400);
      return;
    }
    gold -= stats.upgradeCost;
    t.totalSpent += stats.upgradeCost;
    t.level++;
    audio.build();
    spawnParticles(t.x, t.y - 8, 22, ['#facc15', '#fef08a', '#38bdf8', '#ffffff'], {
      maxSpd: 170,
      kind: 'spark',
      gravity: 220,
      life: 0.65,
      vzMax: 180,
    });
    addFloat(t.x, t.y - 28, `STUFE ${t.level}!`, '#fde047');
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
    spawnParticles(t.x, t.y, 14, ['#94a3b8', '#78350f', '#cbd5e1'], {
      maxSpd: 130,
      kind: 'debris',
      gravity: 400,
      life: 0.55,
    });
    addFloat(t.x, t.y - 16, `+${refund}🪙`, '#fde047');
    updateHud();
  }

  /* ---------- Spells (Q / W / E) ---------- */
  function castFireRain() {
    if (phase !== 'playing' || paused || mana < SPELL_COST_FIRE || enemies.length === 0) return;
    mana -= SPELL_COST_FIRE;
    audio.spell();
    const dmg = Math.round((68 + wave * 16) * Math.pow(1.13, Math.max(0, wave - 4)));
    // Launch staggered streaking Warcraft II flaming meteors targeting enemies + surrounding clusters!
    const targets = enemies.slice(0, 7);
    targets.forEach((e, idx) => {
      const tx = e.x + (Math.random() - 0.5) * 28;
      const ty = e.y + (Math.random() - 0.5) * 22;
      meteors.push({
        sx: tx - 210 - Math.random() * 60,
        sy: ty - 340 - idx * 45,
        tx,
        ty,
        t: -idx * 0.09,
        duration: 0.42 + Math.random() * 0.12,
        damage: dmg,
        radius: 78,
        smokeAccum: 0,
      });
    });
    showFeedback('🔥 METEOREN-FEUERREGEN! Einschlag auf der gesamten Straße!', 'good', 1600);
    updateHud();
  }

  function castIceStorm() {
    if (phase !== 'playing' || paused || mana < SPELL_COST_ICE || enemies.length === 0) return;
    mana -= SPELL_COST_ICE;
    audio.spell();
    screenShake = Math.max(screenShake, 7);
    for (const e of enemies) {
      e.freezeTimer = 4.6;
      e.slowTimer = 6.8;
      triggerBombasticExplosion(e.x, e.y, 'frost', 0.85);
    }
    showFeedback('❄ BLIZZARD-EISSTURM friert die gesamte Horde ein!', 'info', 1500);
    updateHud();
  }

  function castRepairCastle() {
    if (phase !== 'playing' || paused || mana < SPELL_COST_HEAL || lives >= maxLives) return;
    mana -= SPELL_COST_HEAL;
    lives = Math.min(maxLives, lives + 2);
    audio.spell();
    spawnParticles(892, 375, 28, ['#4ade80', '#bbf7d0', '#fef08a', '#ffffff'], {
      maxSpd: 185,
      kind: 'spark',
      gravity: 160,
      life: 0.72,
      vzMax: 210,
    });
    addFloat(875, 330, '+2 ❤️ BURG', '#86efac');
    showFeedback('🛡 Burgmauer repariert (+2 Leben)!', 'good', 1500);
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
        lives = 5;
        gold += 80;
        for (const e of enemies) {
          if (e.pathIndex >= PATH_POINTS.length - 2) {
            triggerBombasticExplosion(e.x, e.y, 'cannon', 1.15);
          }
        }
        enemies = enemies.filter((e) => e.pathIndex < PATH_POINTS.length - 2);
        phase = 'playing';
        if (elLcScreen) elLcScreen.hidden = true;
        if (elHud) elHud.hidden = false;
        showBanner('🏰 BURGTOR GERETTET! +5 LEBEN & +80 GOLD!', 1900);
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
      elOverStats.textContent = `Punkte: ${score} · Welle: ${wave} · Besiegte Horde: ${enemiesKilled} · Vokabeln richtig: ${totalCorrect} (${acc}%)`;
    }
  }

  function resetRun() {
    loadVocab();
    recentIds = [];
    score = 0;
    gold = 110;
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
    meteors = [];
    explosions = [];
    scorches = [];
    bolts = [];
    particles = [];
    floats = [];
    spawnQueue = [];
    waveIntermission = 0;
    screenShake = 0;
    damageFlash = 0;
    blastFlash = 0;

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
      best > 0 ? `Bester Score in Wortburg: ${best} Punkte` : 'Verteidige deine Wortburg gegen endlose Horden!';
  }

  function updateHud() {
    if (elHudWave) elHudWave.textContent = `WELLE ${wave}`;
    if (elHudLives) elHudLives.textContent = `🏰 ${lives}/${maxLives}`;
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
        elSelectedInfo.textContent = `${def.icon} ${def.name} (Stufe ${selTower.level}/${MAX_TOWER_LEVEL} · Schaden ${st.damage})`;
        elUpgradeBtn.hidden = false;
        elSellBtn.hidden = false;
        if (selTower.level >= MAX_TOWER_LEVEL) {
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

    if (elSpellFire) elSpellFire.disabled = phase !== 'playing' || paused || mana < SPELL_COST_FIRE || enemies.length === 0;
    if (elSpellIce) elSpellIce.disabled = phase !== 'playing' || paused || mana < SPELL_COST_ICE || enemies.length === 0;
    if (elSpellHeal) elSpellHeal.disabled = phase !== 'playing' || paused || mana < SPELL_COST_HEAL || lives >= maxLives;

    if (elQuizCombo) {
      elQuizCombo.textContent =
        overdriveTimer > 0
          ? `⚡ ÜBERLADUNG! SERIE ×${quizCombo}`
          : quizCombo >= 2
          ? `SERIE ×${quizCombo} (+${Math.min(14, (quizCombo - 1) * 2)} EXTRA GOLD)`
          : 'Richtig = +18 Gold · +16 Mana · Überladung';
    }
  }

  /* ---------- Simulation ---------- */
  function update(rawDt: number) {
    simTime += rawDt;
    if (phase !== 'playing' || paused) return;

    const dt = rawDt * speedMult;
    if (overdriveTimer > 0) overdriveTimer = Math.max(0, overdriveTimer - rawDt);
    if (enemySurgeTimer > 0) enemySurgeTimer = Math.max(0, enemySurgeTimer - rawDt);
    if (screenShake > 0) screenShake = Math.max(0, screenShake - rawDt * 26);
    if (damageFlash > 0) damageFlash = Math.max(0, damageFlash - rawDt);
    if (blastFlash > 0) blastFlash = Math.max(0, blastFlash - rawDt * 2.2);
    mana = Math.min(maxMana, mana + 1.5 * dt);

    // Spawn Enemies from Queue
    if (spawnQueue.length > 0) {
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        const nextKind = spawnQueue.shift()!;
        spawnEnemy(nextKind);
        spawnTimer = Math.max(0.26, 0.96 - wave * 0.055);
      }
    } else if (enemies.length === 0) {
      if (waveIntermission <= 0) {
        waveIntermission = 4.2;
        const waveBonus = 25 + wave * 8;
        gold += waveBonus;
        score += 120 + wave * 40;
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

    // Move Enemies along Dirt Road
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      e.bob += dt * 7.5;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);
      if (e.freezeTimer > 0) e.freezeTimer = Math.max(0, e.freezeTimer - dt);

      if (e.hp <= 0) {
        enemiesKilled++;
        gold += e.rewardGold;
        score += e.rewardScore;
        if (e.kind === 'boss') {
          triggerBombasticExplosion(e.x, e.y, 'boss', 1.25);
          addFloat(e.x, e.y - 26, `🔥 DRACHE BESIEGT! +${e.rewardGold}🪙`, '#fde047');
        } else if (e.kind === 'ogre') {
          triggerBombasticExplosion(e.x, e.y, 'cannon', 0.9);
          addFloat(e.x, e.y - 18, `+${e.rewardGold}🪙`, '#fef08a');
        } else {
          scorches.push({
            x: e.x,
            y: e.y + 4,
            r: e.radius * 0.75,
            life: 9,
            maxLife: 9,
            kind: 'blood',
            seed: Math.random() * 100,
          });
          spawnParticles(e.x, e.y, 12, ['#fde047', '#fb923c', '#991b1b', '#52525b'], {
            maxSpd: 165,
            kind: 'debris',
            gravity: 340,
            life: 0.55,
          });
          addFloat(e.x, e.y - 12, `+${e.rewardGold}🪙`, '#fef08a');
        }
        enemies.splice(i, 1);
        continue;
      }

      if (e.freezeTimer <= 0) {
        // Ogre regeneration unless chilled by Frost!
        if (e.regenRate > 0 && e.slowTimer <= 0 && e.hp < e.maxHp) {
          e.hp = Math.min(e.maxHp, e.hp + e.maxHp * e.regenRate * dt);
        }

        // Red Dragon Boss breathes fire to stun nearest active tower!
        if (e.kind === 'boss') {
          e.abilityCooldown -= dt;
          if (e.abilityCooldown <= 0) {
            let nearestTower: PlacedTower | null = null;
            let nearestDist = 230;
            for (const tw of towers) {
              if (tw.stunTimer > 0) continue;
              const d = Math.hypot(tw.x - e.x, tw.y - e.y);
              if (d < nearestDist) {
                nearestDist = d;
                nearestTower = tw;
              }
            }
            if (nearestTower) {
              e.abilityCooldown = Math.max(3.1, 4.6 - wave * 0.08);
              nearestTower.stunTimer = 2.8;
              triggerBombasticExplosion(nearestTower.x, nearestTower.y - 6, 'cannon', 0.8);
              addFloat(nearestTower.x, nearestTower.y - 34, '🔥 TURM BETÄUBT!', '#fca5a5');
            } else {
              e.abilityCooldown = 1.0;
            }
          }
        }

        const slowFactor = e.slowTimer > 0 ? (e.kind === 'wolf' ? 0.64 : 0.52) : 1;
        const surgeFactor = enemySurgeTimer > 0 ? 1.42 : 1;
        const step = e.speed * slowFactor * surgeFactor * dt;

        const targetPt = PATH_POINTS[e.pathIndex + 1];
        if (!targetPt) {
          lives = Math.max(0, lives - e.castleDamage);
          damageFlash = 0.42;
          triggerBombasticExplosion(866, 382, 'castle', 1.1);
          addFloat(855, 340, `-${e.castleDamage} 🏰`, '#fca5a5');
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
        if (Math.abs(dx) > 1) e.facing = dx >= 0 ? 1 : -1;
        e.vx = (dx / Math.max(1, dist)) * e.speed * slowFactor * surgeFactor;
        e.vy = (dy / Math.max(1, dist)) * e.speed * slowFactor * surgeFactor;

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
      } else {
        e.vx = 0;
        e.vy = 0;
      }
    }

    // Towers Acquire Furthest Target & Launch Gritty Ballistic Projectiles
    for (const t of towers) {
      if (t.fireFlash > 0) t.fireFlash = Math.max(0, t.fireFlash - dt);
      if (t.recoil > 0) t.recoil = Math.max(0, t.recoil - dt * 5.2);
      if (t.stunTimer > 0) {
        t.stunTimer = Math.max(0, t.stunTimer - dt);
        continue;
      }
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
      t.fireFlash = 0.22;
      t.recoil = 1;
      audio.shoot(t.type);

      if (t.type === 'rune') {
        // Forked Warcraft II Storm-Mage Chain Lightning!
        const hitList: TdEnemy[] = [best];
        let curr = best;
        for (let hop = 0; hop < 2; hop++) {
          let nextBest: TdEnemy | null = null;
          let nextDist = 122;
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
        const segments: LightningBolt['segments'] = [];
        let prevX = t.x;
        let prevY = t.y - 25;
        hitList.forEach((en, idx) => {
          const dmg = Math.round(st.damage * (idx === 0 ? 1 : idx === 1 ? 0.75 : 0.56));
          en.hp -= dmg;
          en.hitFlash = 0.22;
          buildJaggedBolt(prevX, prevY, en.x, en.y - 4, idx === 0 ? 4.4 : 3.2, 3, segments);
          triggerBombasticExplosion(en.x, en.y, 'arcane', idx === 0 ? 0.72 : 0.52);
          prevX = en.x;
          prevY = en.y - 4;
        });
        bolts.push({ segments, life: 0.22, maxLife: 0.22, color: '#a78bfa' });
      } else {
        const def = TOWER_DEFS[t.type];
        const sx = t.x + Math.cos(t.angle) * (t.type === 'cannon' ? 20 : 12);
        const sy = t.y - (t.type === 'frost' ? 24 : 12) + Math.sin(t.angle) * (t.type === 'cannon' ? 14 : 8);

        // Cannon muzzle smoke & gunpowder flash!
        if (t.type === 'cannon') {
          spawnParticles(sx, sy, 9, ['#94a3b8', '#64748b', '#fde047', '#fb923c'], {
            maxSpd: 95,
            kind: 'smoke',
            minR: 3.5,
            maxR: 8,
            life: 0.48,
          });
        }

        const rawDist = Math.hypot(best.x - sx, best.y - sy);
        const baseSpeed = t.type === 'cannon' ? 255 : t.type === 'frost' ? 375 : 465;
        const duration = Math.max(0.16, rawDist / baseSpeed);

        // Gritty ballistic target lead + slight organic artillery scatter!
        const leadFactor = t.type === 'cannon' ? 0.68 : 0.42;
        const scatter = t.type === 'cannon' ? 14 : t.type === 'archer' ? 6 : 5;
        const tx = best.x + best.vx * duration * leadFactor + (Math.random() - 0.5) * scatter;
        const ty = best.y + best.vy * duration * leadFactor + (Math.random() - 0.5) * scatter;

        const arcHeight =
          t.type === 'cannon'
            ? Math.min(110, 48 + rawDist * 0.28)
            : t.type === 'archer'
            ? Math.min(48, 16 + rawDist * 0.14)
            : 14 + rawDist * 0.06;

        projectiles.push({
          sx,
          sy,
          x: sx,
          y: sy,
          z: 0,
          tx,
          ty,
          targetId: best.id,
          t: 0,
          duration,
          arcHeight,
          wobbleAmp: t.type === 'frost' ? 7 : t.type === 'archer' ? 3.2 : 2.5,
          wobbleFreq: t.type === 'frost' ? 16 : 9,
          wobblePhase: Math.random() * Math.PI * 2,
          spin: Math.random() * Math.PI * 2,
          spinSpeed: t.type === 'cannon' ? 11 : t.type === 'frost' ? 16 : 0,
          angle: t.angle,
          damage: st.damage,
          type: t.type,
          splash: t.type === 'cannon' ? 66 + (t.level - 1) * 12 : 0,
          color: def.accent,
          trail: [],
          smokeAccum: 0,
        });
      }
    }

    // Update Ballistic Projectiles with Gritty Parabolic Arcs, Wobble & Smoke Trails
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      const target = enemies.find((e) => e.id === p.targetId);
      // Light homing for arrows/frost; cannonballs commit to gritty ballistic artillery point!
      if (target && p.type !== 'cannon') {
        const track = p.type === 'frost' ? 0.18 : 0.14;
        p.tx += (target.x - p.tx) * track;
        p.ty += (target.y - p.ty) * track;
      }

      const prevX = p.x;
      const prevY = p.y - p.z;
      p.t += dt / p.duration;
      p.spin += p.spinSpeed * dt;

      const u = Math.min(1, p.t);
      const baseX = p.sx + (p.tx - p.sx) * u;
      const baseY = p.sy + (p.ty - p.sy) * u;
      // Perpendicular roughness / wobble (decays cleanly to 0 at launch & impact)
      const dx = p.tx - p.sx;
      const dy = p.ty - p.sy;
      const len = Math.max(1, Math.hypot(dx, dy));
      const perpX = -dy / len;
      const perpY = dx / len;
      const wobble = Math.sin(u * p.wobbleFreq + p.wobblePhase) * p.wobbleAmp * Math.sin(u * Math.PI);

      p.x = baseX + perpX * wobble;
      p.y = baseY + perpY * wobble;
      p.z = 4 * p.arcHeight * u * (1 - u);

      const curScreenY = p.y - p.z;
      p.angle = Math.atan2(curScreenY - prevY, p.x - prevX);

      p.trail.push({ x: p.x, y: p.y, z: p.z });
      if (p.trail.length > (p.type === 'cannon' ? 14 : 9)) p.trail.shift();

      // Continuous gritty black-powder smoke & ember trail for cannonballs, frost mist for ice shards
      p.smokeAccum += dt;
      if (p.type === 'cannon' && p.smokeAccum >= 0.022) {
        p.smokeAccum = 0;
        particles.push({
          x: p.x + (Math.random() - 0.5) * 4,
          y: p.y - p.z + (Math.random() - 0.5) * 4,
          z: 0,
          vx: (Math.random() - 0.5) * 24,
          vy: -16 - Math.random() * 18,
          vz: 0,
          gravity: 0,
          r: 4 + Math.random() * 4.5,
          color: Math.random() < 0.35 ? '#fb923c' : '#475569',
          kind: 'smoke',
          rot: 0,
          vrot: 0,
          life: 0.42,
          maxLife: 0.42,
        });
      } else if (p.type === 'frost' && p.smokeAccum >= 0.03) {
        p.smokeAccum = 0;
        particles.push({
          x: p.x,
          y: p.y - p.z,
          z: 0,
          vx: (Math.random() - 0.5) * 30,
          vy: (Math.random() - 0.5) * 30,
          vz: 0,
          gravity: 0,
          r: 2.5 + Math.random() * 2.5,
          color: '#bae6fd',
          kind: 'spark',
          rot: 0,
          vrot: 0,
          life: 0.28,
          maxLife: 0.28,
        });
      }

      if (p.t >= 1) {
        if (p.splash > 0) {
          triggerBombasticExplosion(p.tx, p.ty, 'cannon', 0.95 + (p.splash - 66) / 140);
          for (const e of enemies) {
            const dist = Math.hypot(e.x - p.tx, e.y - p.ty);
            if (dist <= p.splash + e.radius) {
              const falloff = dist < p.splash * 0.45 ? 1 : 0.72;
              e.hp -= Math.round(p.damage * falloff);
              e.hitFlash = 0.24;
            }
          }
        } else {
          // Direct hit or nearest enemy if original died mid-flight
          const hitEnemy =
            target && Math.hypot(target.x - p.tx, target.y - p.ty) <= target.radius + 26
              ? target
              : enemies.find((e) => Math.hypot(e.x - p.tx, e.y - p.ty) <= e.radius + 20);
          if (hitEnemy) {
            // Heavy plate armor reduces Archer arrow damage; Frost/Cannon/Mage pierce armor!
            const finalDmg =
              p.type === 'archer' && hitEnemy.armor > 0
                ? Math.max(3, Math.round(p.damage * (1 - hitEnemy.armor)))
                : p.damage;
            hitEnemy.hp -= finalDmg;
            hitEnemy.hitFlash = 0.2;
            if (p.type === 'frost') {
              hitEnemy.slowTimer = Math.max(hitEnemy.slowTimer, 3.0);
              triggerBombasticExplosion(hitEnemy.x, hitEnemy.y, 'frost', 0.65);
            } else {
              spawnParticles(hitEnemy.x, hitEnemy.y, 7, ['#fef08a', '#fb923c', '#ffffff'], {
                maxSpd: 120,
                kind: 'spark',
                gravity: 200,
                life: 0.34,
              });
            }
          }
        }
        projectiles.splice(i, 1);
      }
    }

    // Update Fire-Rain Meteors
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.t += dt / m.duration;
      if (m.t < 0) continue;

      const u = Math.min(1, m.t);
      const mx = m.sx + (m.tx - m.sx) * u;
      const my = m.sy + (m.ty - m.sy) * u;

      m.smokeAccum += dt;
      if (m.smokeAccum >= 0.016) {
        m.smokeAccum = 0;
        particles.push({
          x: mx + (Math.random() - 0.5) * 10,
          y: my + (Math.random() - 0.5) * 10,
          z: 0,
          vx: (Math.random() - 0.5) * 35,
          vy: -25 - Math.random() * 25,
          vz: 0,
          gravity: 0,
          r: 6 + Math.random() * 7,
          color: Math.random() < 0.5 ? '#f97316' : '#334155',
          kind: 'smoke',
          rot: 0,
          vrot: 0,
          life: 0.48,
          maxLife: 0.48,
        });
      }

      if (m.t >= 1) {
        triggerBombasticExplosion(m.tx, m.ty, 'meteor', 1.12);
        for (const e of enemies) {
          if (Math.hypot(e.x - m.tx, e.y - m.ty) <= m.radius + e.radius) {
            e.hp -= m.damage;
            e.hitFlash = 0.34;
          }
        }
        meteors.splice(i, 1);
      }
    }

    // Update Volumetric Explosions
    for (let i = explosions.length - 1; i >= 0; i--) {
      const ex = explosions[i];
      ex.age += rawDt;
      for (const pl of ex.plumes) {
        if (ex.age >= pl.delay) {
          pl.ox += pl.vx * rawDt;
          pl.oy += pl.vy * rawDt;
          pl.vx *= 0.94;
          pl.vy *= 0.96;
        }
      }
      if (ex.age >= ex.duration) explosions.splice(i, 1);
    }

    // Update Scorch Craters
    for (let i = scorches.length - 1; i >= 0; i--) {
      scorches[i].life -= dt;
      if (scorches[i].life <= 0) scorches.splice(i, 1);
    }

    // Update Lightning Bolts, Particles, Floats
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
      p.rot += p.vrot * rawDt;
      if (p.gravity > 0) {
        p.vz -= p.gravity * rawDt;
        p.z += p.vz * rawDt;
        if (p.z < 0) {
          p.z = 0;
          p.vz = -p.vz * 0.35;
          p.vx *= 0.6;
          p.vy *= 0.6;
        }
      }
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
    if (screenShake > 0.25) {
      ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
    }

    // 1. Pre-rendered Warcraft II Summer Tileset Terrain & Dirt Road
    ctx.drawImage(terrainCanvas, 0, 0);

    // Animated Creek Sparkles
    ctx.save();
    ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
    for (let k = 0; k < 6; k++) {
      const sx = 775 + ((k * 36 + simTime * 22) % 185);
      const sy = 532 - (sx - 775) * 0.42 + Math.sin(simTime * 3 + k) * 4;
      ctx.fillRect(sx, sy, 8, 2);
    }
    ctx.restore();

    // 2. Persistent Blast Craters, Frost Rings & Battle Scars
    for (const sc of scorches) {
      const alpha = Math.min(1, sc.life / 3.5);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(sc.x, sc.y);
      if (sc.kind === 'crater') {
        // Charred black blast rim
        const cg = ctx.createRadialGradient(0, 0, sc.r * 0.15, 0, 0, sc.r);
        cg.addColorStop(0, 'rgba(15, 10, 8, 0.82)');
        cg.addColorStop(0.55, 'rgba(42, 26, 16, 0.58)');
        cg.addColorStop(0.85, 'rgba(72, 48, 28, 0.28)');
        cg.addColorStop(1, 'rgba(20, 14, 10, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(0, 0, sc.r, sc.r * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();

        // Glowing ember core when crater is very fresh
        if (sc.life > sc.maxLife - 2.4) {
          const glow = (sc.life - (sc.maxLife - 2.4)) / 2.4;
          ctx.fillStyle = `rgba(251, 146, 60, ${glow * 0.55})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, sc.r * 0.38, sc.r * 0.26, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (sc.kind === 'frost') {
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
        ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, sc.r, sc.r * 0.68, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(69, 20, 18, 0.45)';
        ctx.beginPath();
        ctx.ellipse(0, 0, sc.r, sc.r * 0.6, sc.seed, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. Horde War Portal (Left) & Alliance Keep (Right)
    drawHordeWarPortal(ctx, simTime);
    drawAllianceKeep(ctx, simTime, lives, maxLives);

    // 4. Warcraft II Build Pads & Tactical Range Circles
    for (const pad of BUILD_PADS) {
      const existing = towers.find((t) => t.padId === pad.id);
      const isSel = selectedPadId === pad.id;
      const isHov = hoveredPadId === pad.id;

      if (isSel && existing) {
        const st = towerStats(existing);
        ctx.save();
        ctx.fillStyle = 'rgba(74, 222, 128, 0.1)';
        ctx.strokeStyle = 'rgba(74, 222, 128, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pad.x, pad.y, st.range, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else if (isHov && !existing && phase === 'playing') {
        const def = TOWER_DEFS[selectedBuildType];
        ctx.save();
        ctx.fillStyle = gold >= def.cost ? 'rgba(56, 189, 248, 0.14)' : 'rgba(239, 68, 68, 0.14)';
        ctx.strokeStyle = gold >= def.cost ? 'rgba(56, 189, 248, 0.72)' : 'rgba(239, 68, 68, 0.72)';
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(pad.x, pad.y, def.range, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      if (!existing) {
        ctx.save();
        // Chiseled foundation stone pad
        ctx.fillStyle = isHov ? 'rgba(234, 179, 8, 0.35)' : 'rgba(30, 36, 26, 0.56)';
        ctx.strokeStyle = isHov ? '#fde047' : '#a89f81';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(pad.x, pad.y + 2, 23, 17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Inner timber/stone stakes
        ctx.fillStyle = isHov ? '#fef08a' : '#d6ccb2';
        ctx.font = '800 18px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('+', pad.x, pad.y + 2);
        ctx.restore();
      }
    }

    // 5. Depth-Sorted Trees, Towers & Marching Horde (True 3/4 RTS Overlap!)
    type DrawItem = { y: number; draw: () => void };
    const drawables: DrawItem[] = [];

    for (const tr of sceneryTrees) {
      drawables.push({
        y: tr.y,
        draw: () => drawWarcraftPineTree(ctx, tr.x, tr.y, tr.r),
      });
    }
    for (const t of towers) {
      drawables.push({
        y: t.y + 4,
        draw: () => drawWarcraftTower(ctx, t, selectedPadId === t.padId, overdriveTimer > 0, simTime),
      });
    }
    for (const e of enemies) {
      drawables.push({
        y: e.y + 6,
        draw: () => drawWarcraftEnemy(ctx, e, simTime),
      });
    }
    drawables.sort((a, b) => a.y - b.y);
    for (const item of drawables) item.draw();

    // 6. Gritty Ballistic Projectiles (Ground Shadows + Trails + Spinning Sprites!)
    for (const p of projectiles) {
      // Ground shadow
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      const shScale = Math.max(0.45, 1 - p.z / 160);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 4, (p.type === 'cannon' ? 8 : 5) * shScale, 3.2 * shScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Gritty motion trail
      if (p.trail.length >= 2) {
        ctx.save();
        ctx.lineCap = 'round';
        for (let k = 1; k < p.trail.length; k++) {
          const a = p.trail[k - 1];
          const b = p.trail[k];
          const frac = k / p.trail.length;
          ctx.globalAlpha = frac * (p.type === 'cannon' ? 0.65 : 0.45);
          ctx.strokeStyle =
            p.type === 'cannon'
              ? frac > 0.65
                ? '#f97316'
                : '#64748b'
              : p.type === 'frost'
              ? '#7dd3fc'
              : '#fde68a';
          ctx.lineWidth = (p.type === 'cannon' ? 5.5 : p.type === 'frost' ? 3.5 : 2) * frac;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y - a.z);
          ctx.lineTo(b.x, b.y - b.z);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Projectile sprite at elevated height (y - z)
      ctx.save();
      ctx.translate(p.x, p.y - p.z);
      if (p.type === 'archer') {
        ctx.rotate(p.angle);
        // Wooden shaft
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(7, 0);
        ctx.stroke();
        // Steel arrowhead
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(5, -3.2);
        ctx.lineTo(5, 3.2);
        ctx.closePath();
        ctx.fill();
        // Blue-white fletching feathers
        ctx.strokeStyle = '#93c5fd';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-9, 0);
        ctx.lineTo(-13, -3.2);
        ctx.moveTo(-9, 0);
        ctx.lineTo(-13, 3.2);
        ctx.stroke();
      } else if (p.type === 'cannon') {
        // Spinning Flaming Iron Siege Shell!
        ctx.rotate(p.spin);
        // Fiery halo
        ctx.fillStyle = 'rgba(249, 115, 22, 0.55)';
        ctx.beginPath();
        ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
        ctx.fill();
        // Heavy blackened iron sphere
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#090d14';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Hot specular glint & glowing fuse spark
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.arc(-2.2, -2.2, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(5.5, -3.5, 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Jagged Spinning Dalaran Ice Lance
        ctx.rotate(p.angle);
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(-1, -4.5);
        ctx.lineTo(-9, 0);
        ctx.lineTo(-1, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 7. Streaking Fire-Rain Meteors
    for (const m of meteors) {
      if (m.t < 0) continue;
      const u = Math.min(1, m.t);
      const mx = m.sx + (m.tx - m.sx) * u;
      const my = m.sy + (m.ty - m.sy) * u;

      // Target ground impact warning ring
      ctx.save();
      ctx.strokeStyle = `rgba(249, 115, 22, ${0.35 + u * 0.55})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(m.tx, m.ty, m.radius * (1.05 - u * 0.45), m.radius * 0.65 * (1.05 - u * 0.45), 0, 0, Math.PI * 2);
      ctx.stroke();

      // Blazing comet tail
      const tailGrad = ctx.createLinearGradient(mx, my, mx - 58, my - 92);
      tailGrad.addColorStop(0, '#fef08a');
      tailGrad.addColorStop(0.4, '#f97316');
      tailGrad.addColorStop(1, 'rgba(185, 28, 28, 0)');
      ctx.strokeStyle = tailGrad;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(mx - 58, my - 92);
      ctx.stroke();

      // Molten rock core
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.arc(mx, my, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 8. Forked Storm-Mage Chain Lightning
    for (const b of bolts) {
      const alpha = Math.max(0, b.life / b.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.lineCap = 'round';
      for (const seg of b.segments) {
        ctx.strokeStyle = b.color;
        ctx.lineWidth = seg.width * 2.1;
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.2, seg.width * 0.65);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 9. Bombastic Multi-Stage Warcraft II Explosions (Shockwaves + Fireball Plumes + Rising Soot!)
    for (const ex of explosions) {
      const p = Math.min(1, ex.age / ex.duration);
      ctx.save();
      ctx.translate(ex.x, ex.y);

      // Instant blinding flash & expanding shockwave rings
      if (p < 0.42) {
        const rp = p / 0.42;
        const ringR = ex.maxRadius * (0.22 + rp * 1.05);
        ctx.strokeStyle =
          ex.kind === 'frost'
            ? `rgba(186, 230, 253, ${(1 - rp) * 0.9})`
            : ex.kind === 'arcane'
            ? `rgba(216, 180, 254, ${(1 - rp) * 0.9})`
            : `rgba(254, 240, 138, ${(1 - rp) * 0.92})`;
        ctx.lineWidth = (1 - rp) * 7 * ex.scale + 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, ringR, ringR * 0.72, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Second heavy shockwave ring for cannon/meteor/boss
        if (ex.kind !== 'arcane' && ex.kind !== 'frost') {
          ctx.strokeStyle = `rgba(249, 115, 22, ${(1 - rp) * 0.68})`;
          ctx.lineWidth = (1 - rp) * 4.5 + 1;
          ctx.beginPath();
          ctx.ellipse(0, 0, ringR * 0.7, ringR * 0.5, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Draw billowing smoke first, then fiery core plumes on top
      for (const pass of ['smoke', 'core'] as const) {
        for (const pl of ex.plumes) {
          const isSmoke = pl.kind === 'smoke';
          if ((pass === 'smoke') !== isSmoke) continue;
          const age = ex.age - pl.delay;
          if (age <= 0 || age >= pl.life) continue;
          const u = age / pl.life;
          const rad = pl.maxR * (u < 0.25 ? 0.35 + (u / 0.25) * 0.65 : 1 + (u - 0.25) * 0.35);
          const fade = u < 0.2 ? 1 : Math.max(0, 1 - (u - 0.2) / 0.8);

          if (pl.kind === 'smoke') {
            ctx.fillStyle = `rgba(24, 24, 28, ${fade * 0.68})`;
            ctx.beginPath();
            ctx.arc(pl.ox, pl.oy, rad, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = `rgba(71, 64, 58, ${fade * 0.42})`;
            ctx.beginPath();
            ctx.arc(pl.ox - rad * 0.22, pl.oy - rad * 0.22, rad * 0.65, 0, Math.PI * 2);
            ctx.fill();
          } else if (pl.kind === 'fire') {
            const fg = ctx.createRadialGradient(pl.ox, pl.oy, rad * 0.1, pl.ox, pl.oy, rad);
            if (u < 0.32) {
              fg.addColorStop(0, `rgba(255, 255, 240, ${fade})`);
              fg.addColorStop(0.42, `rgba(254, 240, 138, ${fade})`);
              fg.addColorStop(0.75, `rgba(249, 115, 22, ${fade * 0.92})`);
              fg.addColorStop(1, `rgba(185, 28, 28, 0)`);
            } else {
              fg.addColorStop(0, `rgba(251, 146, 60, ${fade})`);
              fg.addColorStop(0.55, `rgba(220, 38, 38, ${fade * 0.85})`);
              fg.addColorStop(1, `rgba(69, 10, 10, 0)`);
            }
            ctx.fillStyle = fg;
            ctx.beginPath();
            ctx.arc(pl.ox, pl.oy, rad, 0, Math.PI * 2);
            ctx.fill();
          } else if (pl.kind === 'ice') {
            const ig = ctx.createRadialGradient(pl.ox, pl.oy, 1, pl.ox, pl.oy, rad);
            ig.addColorStop(0, `rgba(240, 249, 255, ${fade})`);
            ig.addColorStop(0.55, `rgba(56, 189, 248, ${fade * 0.85})`);
            ig.addColorStop(1, 'rgba(14, 116, 144, 0)');
            ctx.fillStyle = ig;
            ctx.beginPath();
            ctx.arc(pl.ox, pl.oy, rad, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const ag = ctx.createRadialGradient(pl.ox, pl.oy, 1, pl.ox, pl.oy, rad);
            ag.addColorStop(0, `rgba(255, 255, 255, ${fade})`);
            ag.addColorStop(0.5, `rgba(167, 139, 250, ${fade * 0.88})`);
            ag.addColorStop(1, 'rgba(91, 33, 182, 0)');
            ctx.fillStyle = ag;
            ctx.beginPath();
            ctx.arc(pl.ox, pl.oy, rad, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Peak white-hot blast core
      if (p < 0.14 && ex.kind !== 'frost' && ex.kind !== 'arcane') {
        const cf = 1 - p / 0.14;
        ctx.fillStyle = `rgba(255, 253, 232, ${cf * 0.95})`;
        ctx.beginPath();
        ctx.arc(0, 0, ex.maxRadius * 0.55 * cf, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 10. Particles (Embers, Tumbling Debris, Ice Shards, Smoke)
    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = p.kind === 'smoke' ? alpha * 0.6 : alpha;
      ctx.translate(p.x, p.y - p.z);
      ctx.fillStyle = p.color;
      if (p.kind === 'debris' || p.kind === 'shard') {
        ctx.rotate(p.rot);
        ctx.fillRect(-p.r, -p.r * 0.65, p.r * 2, p.r * 1.3);
        ctx.strokeStyle = 'rgba(0,0,0,0.5)';
        ctx.lineWidth = 1;
        ctx.strokeRect(-p.r, -p.r * 0.65, p.r * 2, p.r * 1.3);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.kind === 'smoke' ? p.r * (1.6 - alpha * 0.6) : p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 11. Floating Combat & Gold Callouts
    for (const f of floats) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.font = '800 15px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.8;
      ctx.strokeStyle = 'rgba(10, 8, 6, 0.9)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    // Screen-wide warm explosion bloom & red damage flash
    if (blastFlash > 0.01) {
      ctx.fillStyle = `rgba(255, 214, 130, ${blastFlash * 0.35})`;
      ctx.fillRect(0, 0, TD_W, TD_H);
    }
    if (damageFlash > 0.01) {
      ctx.fillStyle = `rgba(220, 38, 38, ${damageFlash * 0.55})`;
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
