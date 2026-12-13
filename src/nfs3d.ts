/* ============================================================================
   MIDNIGHT TURBO 3D — Need-for-Speed-Style 3D Street Racing Vocabulary Trainer
   Built with Three.js (WebGL2/WebGL), composite 3D vehicles, wet neon highway,
   3-lane overhead vocabulary gantries, Nitro boost & dynamic turbo audio.
   ============================================================================ */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface NfsVocabWord {
  id: string;
  german: string;
  english: string;
  right?: number;
  wrong?: number;
  category?: string;
}

declare global {
  interface Window {
    NfsGame?: {
      open: (playerName: string) => void;
      close: () => void;
    };
    saveNfsHighscore?: (name: string, score: number) => void;
    topNfsHighscore?: () => number;
  }
}

const LANE_X = [-4.2, 0, 4.2] as const;
const ROAD_HALF_WIDTH = 7.1;
const PLAYER_CLAMP_X = 5.25;
const MAX_LIVES = 5;
const WORDS_PER_STAGE = 5;
const GANTRY_SPAWN_Z = -196;
const TRAFFIC_POOL_SIZE = 7;
const SPARK_POOL_SIZE = 90;
const RAIN_COUNT = 160;
const LAMP_PAIRS = 10;
const LAMP_SPACING = 26;
const SCENERY_PAIRS = 14;
const SCENERY_SPACING = 22;

const FALLBACK_WORDS: NfsVocabWord[] = [
  { id: 'nfs-fb-1', german: 'die Geschwindigkeit', english: 'speed' },
  { id: 'nfs-fb-2', german: 'die Straße', english: 'street' },
  { id: 'nfs-fb-3', german: 'die Nacht', english: 'night' },
  { id: 'nfs-fb-4', german: 'das Licht', english: 'light' },
  { id: 'nfs-fb-5', german: 'schnell', english: 'fast' },
  { id: 'nfs-fb-6', german: 'das Auto', english: 'car' },
  { id: 'nfs-fb-7', german: 'die Brücke', english: 'bridge' },
  { id: 'nfs-fb-8', german: 'die Stadt', english: 'city' },
  { id: 'nfs-fb-9', german: 'der Regen', english: 'rain' },
  { id: 'nfs-fb-10', german: 'die Kurve', english: 'curve' },
  { id: 'nfs-fb-11', german: 'gewinnen', english: 'win' },
  { id: 'nfs-fb-12', german: 'der Motor', english: 'engine' },
  { id: 'nfs-fb-13', german: 'das Ziel', english: 'goal' },
  { id: 'nfs-fb-14', german: 'der Wind', english: 'wind' },
  { id: 'nfs-fb-15', german: 'der Stern', english: 'star' },
  { id: 'nfs-fb-16', german: 'stark', english: 'strong' },
];

interface StageTheme {
  name: string;
  skyTop: string;
  skyHorizon: string;
  fogHex: number;
  fogDensity: number;
  lampColor: number;
  accentLeft: number;
  accentRight: number;
  baseSpeed: number; // world units/sec (~4.5x = km/h display)
  maxSpeed: number;
}

const STAGE_THEMES: StageTheme[] = [
  {
    name: 'BAYVIEW MIDNIGHT',
    skyTop: '#030816',
    skyHorizon: '#0c2147',
    fogHex: 0x071329,
    fogDensity: 0.0056,
    lampColor: 0xffd28a,
    accentLeft: 0x0ea5e9,
    accentRight: 0xf43f5e,
    baseSpeed: 42,
    maxSpeed: 56,
  },
  {
    name: 'NEON DOWNTOWN',
    skyTop: '#0b0518',
    skyHorizon: '#2a0f45',
    fogHex: 0x130824,
    fogDensity: 0.0058,
    lampColor: 0x7dd3fc,
    accentLeft: 0x22d3ee,
    accentRight: 0xe879f9,
    baseSpeed: 47,
    maxSpeed: 62,
  },
  {
    name: 'SUNSET COAST',
    skyTop: '#0f081a',
    skyHorizon: '#421a2d',
    fogHex: 0x1b0d1e,
    fogDensity: 0.0055,
    lampColor: 0xfdba74,
    accentLeft: 0xf59e0b,
    accentRight: 0xfb7185,
    baseSpeed: 52,
    maxSpeed: 67,
  },
  {
    name: 'REDLINE EXPRESS',
    skyTop: '#09040a',
    skyHorizon: '#380b19',
    fogHex: 0x16070d,
    fogDensity: 0.0059,
    lampColor: 0xfef08a,
    accentLeft: 0x38bdf8,
    accentRight: 0xef4444,
    baseSpeed: 56,
    maxSpeed: 72,
  },
];

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return false;
  }
}

/* ---------- Procedural Turbo Engine & Street Racing Web Audio ---------- */
class NfsAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private engineGain: GainNode | null = null;
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private turboOsc: OscillatorNode | null = null;
  private turboGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private running = false;

  private ensure(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (m) {
      this.stopEngine();
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  startEngine(): void {
    if (this.muted || this.running) return;
    const ctx = this.ensure();
    if (!ctx) return;

    try {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      filter.Q.value = 2.4;

      const gain = ctx.createGain();
      gain.gain.value = 0.0001;

      const osc1 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.value = 62;

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = 124;

      const turboGain = ctx.createGain();
      turboGain.gain.value = 0.0001;
      const turboOsc = ctx.createOscillator();
      turboOsc.type = 'sine';
      turboOsc.frequency.value = 540;

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      turboOsc.connect(turboGain);
      turboGain.connect(ctx.destination);

      osc1.start();
      osc2.start();
      turboOsc.start();

      this.engineFilter = filter;
      this.engineGain = gain;
      this.engineOsc1 = osc1;
      this.engineOsc2 = osc2;
      this.turboOsc = turboOsc;
      this.turboGain = turboGain;
      this.running = true;
    } catch {
      /* ignore audio start failure */
    }
  }

  updateEngine(rpmNorm: number, speedNorm: number, nitro: boolean, active: boolean): void {
    if (!this.running || !this.ctx || !this.engineOsc1 || !this.engineOsc2 || !this.engineGain || !this.engineFilter || !this.turboOsc || !this.turboGain) {
      return;
    }
    const now = this.ctx.currentTime;
    if (!active || this.muted) {
      this.engineGain.gain.setTargetAtTime(0.0001, now, 0.08);
      this.turboGain.gain.setTargetAtTime(0.0001, now, 0.08);
      return;
    }
    const clampedRpm = Math.max(0.1, Math.min(1.05, rpmNorm));
    const baseFreq = 52 + clampedRpm * 92 + (nitro ? 24 : 0);
    this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.05);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * 1.99, now, 0.05);
    this.engineFilter.frequency.setTargetAtTime(240 + clampedRpm * 520 + (nitro ? 420 : 0), now, 0.06);
    this.engineGain.gain.setTargetAtTime(0.042 + speedNorm * 0.025 + (nitro ? 0.018 : 0), now, 0.08);

    // Subtle turbocharger whine
    this.turboOsc.frequency.setTargetAtTime(520 + clampedRpm * 860 + (nitro ? 550 : 0), now, 0.06);
    this.turboGain.gain.setTargetAtTime(nitro ? 0.026 : Math.max(0.0001, (clampedRpm - 0.52) * 0.014), now, 0.08);
  }

  stopEngine(): void {
    if (!this.running) return;
    this.running = false;
    try {
      this.engineOsc1?.stop();
      this.engineOsc2?.stop();
      this.turboOsc?.stop();
      this.engineOsc1?.disconnect();
      this.engineOsc2?.disconnect();
      this.turboOsc?.disconnect();
      this.engineFilter?.disconnect();
      this.engineGain?.disconnect();
      this.turboGain?.disconnect();
    } catch {
      /* ignore */
    }
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.turboOsc = null;
    this.engineFilter = null;
    this.engineGain = null;
    this.turboGain = null;
  }

  private beep(freq: number, endFreq: number, dur: number, type: OscillatorType, vol: number, delay = 0): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), t + dur);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  gateCorrect(combo: number): void {
    const pitch = Math.min(1.4, 1 + (combo - 1) * 0.07);
    this.beep(523 * pitch, 659 * pitch, 0.11, 'triangle', 0.11, 0);
    this.beep(659 * pitch, 880 * pitch, 0.13, 'triangle', 0.11, 0.07);
    this.beep(880 * pitch, 1046 * pitch, 0.18, 'sine', 0.09, 0.14);
  }

  gateWrong(): void {
    this.beep(220, 120, 0.24, 'sawtooth', 0.11, 0);
    this.beep(155, 82, 0.26, 'square', 0.08, 0.09);
  }

  nitroIgnite(): void {
    this.beep(180, 740, 0.24, 'sawtooth', 0.09, 0);
    this.beep(420, 1280, 0.28, 'sine', 0.06, 0.04);
  }

  nearMiss(): void {
    this.beep(680, 320, 0.14, 'sine', 0.07, 0);
    this.beep(920, 1180, 0.09, 'triangle', 0.055, 0.05);
  }

  crash(): void {
    this.beep(130, 36, 0.3, 'sawtooth', 0.14, 0);
    this.beep(85, 28, 0.26, 'square', 0.1, 0.03);
  }

  ramSmash(): void {
    this.beep(260, 580, 0.14, 'sawtooth', 0.1, 0);
    this.beep(110, 48, 0.2, 'square', 0.1, 0.02);
  }

  stageUp(): void {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => this.beep(n, n * 1.02, 0.16, 'triangle', 0.1, idx * 0.085));
  }

  gearShift(): void {
    this.beep(310, 220, 0.07, 'sine', 0.035, 0);
  }
}

/* ---------- Procedural Canvas Textures ---------- */
function createWetRoadTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext('2d')!;

  // Dark wet midnight asphalt base
  ctx.fillStyle = '#0e131d';
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle asphalt grain + wet rain-sheen streaks
  for (let i = 0; i < 4200; i++) {
    const x = (i * 97) % 512;
    const y = (i * 211) % 1024;
    const v = 16 + ((i * 31) % 20);
    ctx.fillStyle = `rgb(${v},${v + 5},${v + 12})`;
    ctx.fillRect(x, y, 2, 4);
  }

  // Longitudinal tire-track sheen bands across the 3 lanes
  const laneCenters = [104, 256, 408];
  for (const cx of laneCenters) {
    const grad = ctx.createLinearGradient(cx - 58, 0, cx + 58, 0);
    grad.addColorStop(0, 'rgba(30, 58, 95, 0.0)');
    grad.addColorStop(0.28, 'rgba(56, 189, 248, 0.07)');
    grad.addColorStop(0.5, 'rgba(14, 165, 233, 0.02)');
    grad.addColorStop(0.72, 'rgba(56, 189, 248, 0.07)');
    grad.addColorStop(1, 'rgba(30, 58, 95, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - 58, 0, 116, 1024);
  }

  // Wet specular puddles
  for (let i = 0; i < 24; i++) {
    const px = 40 + ((i * 137) % 432);
    const py = (i * 193) % 1024;
    const g = ctx.createRadialGradient(px, py, 4, px, py, 46);
    g.addColorStop(0, 'rgba(125, 211, 252, 0.11)');
    g.addColorStop(1, 'rgba(125, 211, 252, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(px - 46, py - 46, 92, 92);
  }

  // Crisp outer edge lines (left electric cyan, right warm amber-rose)
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(16, 0, 7, 1024);
  ctx.fillStyle = '#fb7185';
  ctx.fillRect(489, 0, 7, 1024);

  // Subtle rumble strip ticks outside lines
  for (let y = 0; y < 1024; y += 32) {
    ctx.fillStyle = y % 64 === 0 ? '#1e293b' : '#0f172a';
    ctx.fillRect(0, y, 14, 18);
    ctx.fillRect(498, y, 14, 18);
  }

  // Dashed lane dividers between Lane 0/1 and Lane 1/2
  const divPositions = [180, 332];
  for (const dx of divPositions) {
    for (let y = 16; y < 1024; y += 96) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
      ctx.fillRect(dx - 4, y, 8, 50);
      // Reflective cat's eye stud
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(dx - 3, y + 66, 6, 8);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.anisotropy = maxAniso;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 12, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.82)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.45)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGlowPoolTexture(innerColor: string, midColor: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.45, midColor);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBuildingFacadeTexture(seed: number, accentColor: string, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, 256, 512);

  // Subtle architectural glass ribs
  ctx.fillStyle = '#0d1424';
  for (let x = 0; x < 256; x += 32) {
    ctx.fillRect(x, 0, 4, 512);
  }

  let s = seed * 9301 + 49297;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };

  for (let row = 0; row < 28; row++) {
    const rowLitChance = 0.25 + rand() * 0.45;
    for (let col = 0; col < 8; col++) {
      if (rand() < rowLitChance) {
        const pick = rand();
        if (pick < 0.52) ctx.fillStyle = '#fde68a';
        else if (pick < 0.82) ctx.fillStyle = '#bae6fd';
        else ctx.fillStyle = accentColor;
        const alpha = 0.45 + rand() * 0.5;
        ctx.globalAlpha = alpha;
        ctx.fillRect(col * 32 + 7, row * 18 + 6, 18, 9);
      }
    }
  }
  ctx.globalAlpha = 1;

  // Neon top crown strip
  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 0, 256, 10);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createSkyBackdropTexture(topHex: string, horizonHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.55, topHex);
  grad.addColorStop(0.86, horizonHex);
  grad.addColorStop(1, '#050914');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle midnight stars
  for (let i = 0; i < 95; i++) {
    const sx = (i * 83) % 512;
    const sy = (i * 47) % 130;
    const r = i % 5 === 0 ? 1.6 : 0.9;
    ctx.fillStyle = i % 7 === 0 ? 'rgba(125,211,252,0.75)' : 'rgba(226,232,240,0.6)';
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant coastal moon glow
  const moonGrad = ctx.createRadialGradient(380, 74, 6, 380, 74, 58);
  moonGrad.addColorStop(0, 'rgba(241, 245, 249, 0.95)');
  moonGrad.addColorStop(0.24, 'rgba(186, 230, 253, 0.42)');
  moonGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = moonGrad;
  ctx.fillRect(320, 14, 120, 120);

  // Distant city skyline silhouette along horizon
  ctx.fillStyle = '#040710';
  for (let i = 0; i < 42; i++) {
    const bw = 8 + ((i * 13) % 18);
    const bh = 16 + ((i * 29) % 44);
    const bx = i * 12.5;
    ctx.fillRect(bx, 224 - bh, bw, bh + 32);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawGantrySignCanvas(
  canvas: HTMLCanvasElement,
  laneIndex: number,
  text: string,
  state: 'normal' | 'correct' | 'wrong',
): void {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  // Maximum-contrast LED motorway matrix backing
  const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
  if (state === 'correct') {
    bgGrad.addColorStop(0, '#064e3b');
    bgGrad.addColorStop(1, '#022c22');
  } else if (state === 'wrong') {
    bgGrad.addColorStop(0, '#5f0d1e');
    bgGrad.addColorStop(1, '#2d060e');
  } else {
    bgGrad.addColorStop(0, '#071530');
    bgGrad.addColorStop(1, '#030a18');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  const borderColor =
    state === 'correct' ? '#4ade80' : state === 'wrong' ? '#fb7185' : '#38bdf8';
  const headerBg =
    state === 'correct' ? '#16a34a' : state === 'wrong' ? '#e11d48' : '#0284c7';

  // Crisp glowing outer border (thick so it reads clearly from 190m)
  ctx.lineWidth = 20;
  ctx.strokeStyle = borderColor;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // Top lane header band
  const headerH = 92;
  ctx.fillStyle = headerBg;
  ctx.fillRect(20, 20, w - 40, headerH);

  // High-contrast lane label + key hint
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 50px "JetBrains Mono", system-ui, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`SPUR ${laneIndex + 1}`, 48, 20 + headerH * 0.52);

  // Bold downward directional chevrons on right of header
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 50px "JetBrains Mono", system-ui, monospace';
  ctx.textAlign = 'right';
  ctx.fillText('▼ ▼', w - 46, 20 + headerH * 0.52);

  // Auto-sized, ultra-bold vocabulary text filling the main billboard area
  const clean = text.trim();
  const maxWidth = w - 92;
  const bodyTop = 20 + headerH + 14;
  const bodyBottom = h - 54;
  const bodyHeight = bodyBottom - bodyTop;
  let fontSize = 154;

  const fontSpec = (size: number) => `900 ${size}px "Plus Jakarta Sans", system-ui, sans-serif`;

  const wrapLines = (size: number): string[] => {
    ctx.font = fontSpec(size);
    if (ctx.measureText(clean).width <= maxWidth) return [clean];
    const words = clean.split(/\s+/);
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
    return lines;
  };

  let lines = wrapLines(fontSize);
  while (
    fontSize > 62 &&
    (lines.length > 2 ||
      lines.some(l => ctx.measureText(l).width > maxWidth) ||
      lines.length * fontSize * 1.12 > bodyHeight)
  ) {
    fontSize -= 6;
    lines = wrapLines(fontSize);
  }
  if (lines.length > 2) {
    lines = [lines[0], lines.slice(1).join(' ')];
    while (fontSize > 52 && ctx.measureText(lines[1]).width > maxWidth) {
      fontSize -= 4;
      ctx.font = fontSpec(fontSize);
    }
  }

  ctx.font = fontSpec(fontSize);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.lineWidth = Math.max(10, Math.round(fontSize * 0.12));
  ctx.strokeStyle = '#020617';
  ctx.fillStyle = state === 'correct' ? '#dcfce7' : state === 'wrong' ? '#ffe4e6' : '#ffffff';

  const centerY = (bodyTop + bodyBottom) * 0.5;
  if (lines.length === 1) {
    ctx.strokeText(lines[0], w / 2, centerY);
    ctx.fillText(lines[0], w / 2, centerY);
  } else {
    const lineGap = fontSize * 1.1;
    const y0 = centerY - lineGap * 0.5;
    const y1 = centerY + lineGap * 0.5;
    ctx.strokeText(lines[0], w / 2, y0);
    ctx.fillText(lines[0], w / 2, y0);
    ctx.strokeText(lines[1], w / 2, y1);
    ctx.fillText(lines[1], w / 2, y1);
  }

  // Bottom neon directional pointer bar right above the lane
  ctx.fillStyle = borderColor;
  ctx.font = '900 34px "JetBrains Mono", system-ui, monospace';
  ctx.fillText('▼   ▼   ▼', w / 2, h - 34);
}

/* ---------- Composite Multi-Part 3D Models ---------- */
interface PlayerCarRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  wheels: THREE.Object3D[];
  frontWheelPivots: THREE.Object3D[];
  tailLightMat: THREE.MeshStandardMaterial;
  nitroFlames: THREE.Group;
  underglowLight: THREE.PointLight;
  underglowMesh: THREE.Mesh;
}

function buildPlayerGtrCar(shadowTex: THREE.CanvasTexture, underglowTex: THREE.CanvasTexture): PlayerCarRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Cobalt metallic clearcoat paint (iconic NFS Underground Skyline GT-R blue)
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b63e6,
    metalness: 0.74,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    metalness: 0.35,
    roughness: 0.55,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x071224,
    metalness: 0.9,
    roughness: 0.08,
    clearcoat: 1.0,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    metalness: 0.95,
    roughness: 0.15,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x0f1218,
    metalness: 0.08,
    roughness: 0.88,
  });
  const caliperMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.5,
    roughness: 0.35,
    emissive: 0x78350f,
    emissiveIntensity: 0.4,
  });
  const headLightMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0xbae6fd,
    emissiveIntensity: 3.2,
    roughness: 0.1,
  });
  const tailLightMat = new THREE.MeshStandardMaterial({
    color: 0xff2244,
    emissive: 0xff1133,
    emissiveIntensity: 3.0,
    roughness: 0.15,
  });

  // Lower main chassis
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.54, 4.55), paintMat);
  lowerBody.position.set(0, 0.56, 0);
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  bodyGroup.add(lowerBody);

  // Sculpted front hood slope
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.16, 1.65), paintMat);
  hood.position.set(0, 0.84, -1.22);
  hood.rotation.x = 0.08;
  bodyGroup.add(hood);

  // Twin carbon hood vents
  const ventGeo = new THREE.BoxGeometry(0.42, 0.05, 0.52);
  const ventL = new THREE.Mesh(ventGeo, carbonMat);
  ventL.position.set(-0.42, 0.92, -1.16);
  ventL.rotation.x = 0.08;
  const ventR = ventL.clone();
  ventR.position.x = 0.42;
  bodyGroup.add(ventL, ventR);

  // Widebody fender flares
  const flareGeo = new THREE.BoxGeometry(2.16, 0.34, 1.05);
  const frontFlare = new THREE.Mesh(flareGeo, paintMat);
  frontFlare.position.set(0, 0.5, -1.35);
  const rearFlare = new THREE.Mesh(flareGeo, paintMat);
  rearFlare.position.set(0, 0.52, 1.32);
  bodyGroup.add(frontFlare, rearFlare);

  // Carbon aerodynamic front splitter, side skirts & rear diffuser
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.1, 0.45), carbonMat);
  splitter.position.set(0, 0.26, -2.22);
  const skirtL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 2.55), carbonMat);
  skirtL.position.set(-1.02, 0.27, 0);
  const skirtR = skirtL.clone();
  skirtR.position.x = 1.02;
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.22, 0.32), carbonMat);
  diffuser.position.set(0, 0.32, 2.24);
  bodyGroup.add(splitter, skirtL, skirtR, diffuser);

  // Aerodynamic greenhouse cabin + glass
  const cabinCore = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.54, 2.08), glassMat);
  cabinCore.position.set(0, 1.08, 0.18);
  bodyGroup.add(cabinCore);

  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.08, 1.56), paintMat);
  roofCap.position.set(0, 1.36, 0.22);
  bodyGroup.add(roofCap);

  // Rear decklid
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 1.05), paintMat);
  trunk.position.set(0, 0.86, 1.66);
  bodyGroup.add(trunk);

  // Racing silver twin decals along hood & roof
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.7,
    metalness: 0.6,
    roughness: 0.2,
  });
  const stripeGeo = new THREE.BoxGeometry(0.11, 0.02, 4.2);
  const stripeL = new THREE.Mesh(stripeGeo, stripeMat);
  stripeL.position.set(-0.24, 0.93, -0.05);
  const stripeR = stripeL.clone();
  stripeR.position.x = 0.24;
  bodyGroup.add(stripeL, stripeR);

  // High-mount GT Carbon Rear Wing
  const wingUprightGeo = new THREE.BoxGeometry(0.08, 0.44, 0.26);
  const wingUpL = new THREE.Mesh(wingUprightGeo, carbonMat);
  wingUpL.position.set(-0.62, 1.12, 2.02);
  const wingUpR = wingUpL.clone();
  wingUpR.position.x = 0.62;
  const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.07, 0.38), carbonMat);
  wingBlade.position.set(0, 1.34, 2.08);
  wingBlade.rotation.x = 0.12;
  const endPlateGeo = new THREE.BoxGeometry(0.05, 0.24, 0.46);
  const endL = new THREE.Mesh(endPlateGeo, paintMat);
  endL.position.set(-1.05, 1.34, 2.08);
  const endR = endL.clone();
  endR.position.x = 1.05;
  bodyGroup.add(wingUpL, wingUpR, wingBlade, endL, endR);

  // Iconic GT-R Quad Crimson Ring Taillights
  const ringGeo = new THREE.TorusGeometry(0.135, 0.036, 10, 20);
  const tailOffsets = [-0.74, -0.44, 0.44, 0.74];
  for (const tx of tailOffsets) {
    const ring = new THREE.Mesh(ringGeo, tailLightMat);
    ring.position.set(tx, 0.66, 2.29);
    bodyGroup.add(ring);
  }

  // Rear glowing license plate bar
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.6,
  });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.04), plateMat);
  plate.position.set(0, 0.52, 2.29);
  bodyGroup.add(plate);

  // Twin Front Xenon Headlights + Ground Light Cones
  const hlGeo = new THREE.BoxGeometry(0.42, 0.14, 0.1);
  const hlL = new THREE.Mesh(hlGeo, headLightMat);
  hlL.position.set(-0.68, 0.64, -2.26);
  const hlR = hlL.clone();
  hlR.position.x = 0.68;
  bodyGroup.add(hlL, hlR);

  // Translucent ground headlight projection cones so headlights illuminate the wet asphalt
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xbbeeff,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const beamGeo = new THREE.PlaneGeometry(2.6, 14);
  const beamL = new THREE.Mesh(beamGeo, beamMat);
  beamL.rotation.x = -Math.PI / 2;
  beamL.position.set(-0.78, 0.045, -9.2);
  const beamR = beamL.clone();
  beamR.position.x = 0.78;
  root.add(beamL, beamR);

  // Twin Titanium Exhaust Pipes
  const exhaustGeo = new THREE.CylinderGeometry(0.085, 0.095, 0.36, 12);
  exhaustGeo.rotateX(Math.PI / 2);
  const exL = new THREE.Mesh(exhaustGeo, chromeMat);
  exL.position.set(-0.56, 0.3, 2.34);
  const exR = exL.clone();
  exR.position.x = 0.56;
  bodyGroup.add(exL, exR);

  // Animated Twin Nitro Exhaust Flames
  const nitroFlames = new THREE.Group();
  const outerFlameGeo = new THREE.ConeGeometry(0.19, 1.9, 10, 1, true);
  outerFlameGeo.rotateX(Math.PI / 2);
  outerFlameGeo.translate(0, 0, 0.95);
  const innerFlameGeo = new THREE.ConeGeometry(0.1, 1.15, 10, 1, true);
  innerFlameGeo.rotateX(Math.PI / 2);
  innerFlameGeo.translate(0, 0, 0.58);

  const outerFlameMat = new THREE.MeshBasicMaterial({
    color: 0x0ea5e9,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const innerFlameMat = new THREE.MeshBasicMaterial({
    color: 0xf0f9ff,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  for (const fx of [-0.56, 0.56]) {
    const fOuter = new THREE.Mesh(outerFlameGeo, outerFlameMat);
    fOuter.position.set(fx, 0.3, 2.42);
    const fInner = new THREE.Mesh(innerFlameGeo, innerFlameMat);
    fInner.position.set(fx, 0.3, 2.42);
    nitroFlames.add(fOuter, fInner);
  }
  nitroFlames.visible = false;
  bodyGroup.add(nitroFlames);

  // 4 Multi-Part Wheels (Tire + Chrome Rim + Brake Caliper)
  const wheels: THREE.Object3D[] = [];
  const frontWheelPivots: THREE.Object3D[] = [];
  const tireGeo = new THREE.CylinderGeometry(0.37, 0.37, 0.3, 18);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.315, 10);
  rimGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.325, 0.42, 0.055);
  const calGeo = new THREE.BoxGeometry(0.12, 0.18, 0.16);

  const wheelPositions: Array<[number, number, number, boolean]> = [
    [-1.02, 0.37, -1.36, true],
    [1.02, 0.37, -1.36, true],
    [-1.02, 0.37, 1.32, false],
    [1.02, 0.37, 1.32, false],
  ];

  for (const [wx, wy, wz, isFront] of wheelPositions) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, wy, wz);
    const spinGroup = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat);
    const rim = new THREE.Mesh(rimGeo, chromeMat);
    const spoke1 = new THREE.Mesh(spokeGeo, chromeMat);
    const spoke2 = new THREE.Mesh(spokeGeo, chromeMat);
    spoke2.rotation.x = Math.PI / 2;
    spinGroup.add(tire, rim, spoke1, spoke2);
    pivot.add(spinGroup);

    const cal = new THREE.Mesh(calGeo, caliperMat);
    cal.position.set(wx < 0 ? 0.08 : -0.08, 0.04, 0.12);
    pivot.add(cal);

    root.add(pivot);
    wheels.push(spinGroup);
    if (isFront) frontWheelPivots.push(pivot);
  }

  // Soft Contact Shadow + Electric Cobalt Neon Underglow
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 5.7),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.015;
  root.add(shadowPlane);

  const underglowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 5.8),
    new THREE.MeshBasicMaterial({
      map: underglowTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  underglowMesh.rotation.x = -Math.PI / 2;
  underglowMesh.position.y = 0.025;
  root.add(underglowMesh);

  const underglowLight = new THREE.PointLight(0x0ea5e9, 4.5, 9, 1.8);
  underglowLight.position.set(0, 0.35, 0);
  root.add(underglowLight);

  return {
    root,
    bodyGroup,
    wheels,
    frontWheelPivots,
    tailLightMat,
    nitroFlames,
    underglowLight,
    underglowMesh,
  };
}

interface TrafficCarRig {
  root: THREE.Group;
  wheels: THREE.Object3D[];
  active: boolean;
  lane: number;
  speed: number;
  isPolice: boolean;
  sirenL?: THREE.Mesh;
  sirenR?: THREE.Mesh;
  nearMissed: boolean;
  rammed: boolean;
  ramVx: number;
  ramSpin: number;
}

function buildTrafficVehicle(
  variant: number,
  shadowTex: THREE.CanvasTexture,
): TrafficCarRig {
  const root = new THREE.Group();
  const isPolice = variant === 0;
  const isSuv = variant === 1 || variant === 4;

  const palette = [0x111827, 0xdc2626, 0xf59e0b, 0x94a3b8, 0x7c3aed, 0x10b981, 0xe11d48];
  const colorHex = palette[variant % palette.length];

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    metalness: isPolice ? 0.5 : 0.65,
    roughness: 0.24,
    clearcoat: 0.85,
  });
  const whiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    metalness: 0.3,
    roughness: 0.25,
    clearcoat: 0.8,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0b1526,
    metalness: 0.85,
    roughness: 0.12,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.22 });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff2a44,
    emissive: 0xff1633,
    emissiveIntensity: 2.6,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 2.4,
  });

  const bodyH = isSuv ? 0.68 : 0.52;
  const bodyL = isSuv ? 4.55 : 4.25;
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.95, bodyH, bodyL), bodyMat);
  chassis.position.set(0, 0.34 + bodyH / 2, 0);
  chassis.castShadow = true;
  root.add(chassis);

  if (isPolice) {
    // White side door panels
    const doorBand = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.44, 1.85), whiteMat);
    doorBand.position.set(0, 0.58, 0.05);
    root.add(doorBand);
  }

  const cabinH = isSuv ? 0.62 : 0.5;
  const cabinL = isSuv ? 2.55 : 1.95;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.66, cabinH, cabinL), glassMat);
  cabin.position.set(0, 0.34 + bodyH + cabinH / 2 - 0.04, isSuv ? 0.22 : 0.15);
  root.add(cabin);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(1.58, 0.08, cabinL * 0.82),
    isPolice ? whiteMat : bodyMat,
  );
  roof.position.set(0, 0.34 + bodyH + cabinH - 0.02, isSuv ? 0.22 : 0.15);
  root.add(roof);

  // Taillights (visible from behind — super clear warning!)
  const tlGeo = new THREE.BoxGeometry(0.46, 0.16, 0.08);
  const tlL = new THREE.Mesh(tlGeo, tailMat);
  tlL.position.set(-0.66, 0.62, bodyL / 2 + 0.02);
  const tlR = tlL.clone();
  tlR.position.x = 0.66;
  root.add(tlL, tlR);

  // Front headlights
  const hlL = new THREE.Mesh(tlGeo, headMat);
  hlL.position.set(-0.66, 0.58, -bodyL / 2 - 0.02);
  const hlR = hlL.clone();
  hlR.position.x = 0.66;
  root.add(hlL, hlR);

  let sirenL: THREE.Mesh | undefined;
  let sirenR: THREE.Mesh | undefined;
  if (isPolice) {
    const barBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.16, 0.08, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 }),
    );
    barBase.position.set(0, 0.34 + bodyH + cabinH + 0.04, 0.12);
    root.add(barBase);

    sirenL = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.11, 0.2),
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xef4444,
        emissiveIntensity: 3.5,
      }),
    );
    sirenL.position.set(-0.32, 0.34 + bodyH + cabinH + 0.1, 0.12);

    sirenR = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.11, 0.2),
      new THREE.MeshStandardMaterial({
        color: 0x3b82f6,
        emissive: 0x3b82f6,
        emissiveIntensity: 3.5,
      }),
    );
    sirenR.position.set(0.32, 0.34 + bodyH + cabinH + 0.1, 0.12);
    root.add(sirenL, sirenR);
  }

  // 4 Wheels
  const wheels: THREE.Object3D[] = [];
  const wTireGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.26, 14);
  wTireGeo.rotateZ(Math.PI / 2);
  const wRimGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.275, 8);
  wRimGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [
    [-0.98, -1.28],
    [0.98, -1.28],
    [-0.98, 1.28],
    [0.98, 1.28],
  ]) {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.35, wz);
    wg.add(new THREE.Mesh(wTireGeo, tireMat), new THREE.Mesh(wRimGeo, rimMat));
    root.add(wg);
    wheels.push(wg);
  }

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 5.2),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.014;
  root.add(shadow);

  root.visible = false;
  return {
    root,
    wheels,
    active: false,
    lane: 1,
    speed: 22,
    isPolice,
    sirenL,
    sirenR,
    nearMissed: false,
    rammed: false,
    ramVx: 0,
    ramSpin: 0,
  };
}

/* ---------- 3-Lane Overhead Vocabulary Highway Gantry ---------- */
interface VocabGantry {
  root: THREE.Group;
  signsGroup: THREE.Group;
  signCanvases: HTMLCanvasElement[];
  signTextures: THREE.CanvasTexture[];
  laneMats: THREE.MeshBasicMaterial[];
  resolved: boolean;
  correctLane: number;
  word: NfsVocabWord | null;
  askEnglish: boolean;
  choices: string[];
}

function buildVocabGantry(maxAniso: number): VocabGantry {
  const root = new THREE.Group();

  const trussMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.72,
    roughness: 0.35,
  });
  const neonTrimMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    fog: false,
    toneMapped: false,
  });

  // Wide heavy highway truss pillars outside road barriers
  const pillarGeo = new THREE.BoxGeometry(0.75, 9.6, 0.75);
  const pilL = new THREE.Mesh(pillarGeo, trussMat);
  pilL.position.set(-9.1, 4.8, 0);
  const pilR = pilL.clone();
  pilR.position.x = 9.1;
  root.add(pilL, pilR);

  // Top horizontal steel truss beam
  const beam = new THREE.Mesh(new THREE.BoxGeometry(19.2, 0.72, 0.72), trussMat);
  beam.position.set(0, 9.25, 0);
  root.add(beam);

  // Glowing top cyan neon bar across the whole gantry
  const topNeon = new THREE.Mesh(new THREE.BoxGeometry(18.2, 0.16, 0.16), neonTrimMat);
  topNeon.position.set(0, 8.82, 0.36);
  root.add(topNeon);

  // Glowing lane divider drop-bars along the road portal opening
  for (const dx of [-2.1, 2.1]) {
    const div = new THREE.Mesh(new THREE.BoxGeometry(0.11, 3.6, 0.11), neonTrimMat);
    div.position.set(dx, 1.85, 0.05);
    root.add(div);
  }

  // Dedicated billboard rack anchored at bottom-center (y = 3.75) so distance readability
  // scaling grows upward & outward smoothly without ever obstructing lane clearance
  const signsGroup = new THREE.Group();
  signsGroup.position.set(0, 3.75, 0);
  root.add(signsGroup);

  const SIGN_X = [-5.55, 0, 5.55] as const;
  const SIGN_W = 5.25;
  const SIGN_H = 3.25;

  const signCanvases: HTMLCanvasElement[] = [];
  const signTextures: THREE.CanvasTexture[] = [];
  const laneMats: THREE.MeshBasicMaterial[] = [];

  for (let i = 0; i < 3; i++) {
    const lx = LANE_X[i];
    const sx = SIGN_X[i];

    // Heavy sign backing frame
    const backing = new THREE.Mesh(new THREE.BoxGeometry(SIGN_W + 0.22, SIGN_H + 0.22, 0.26), trussMat);
    backing.position.set(sx, SIGN_H * 0.5 + 0.15, 0.14);
    signsGroup.add(backing);

    // High-res 1024x512 LED CanvasTexture sign face — fog-free & non-tonemapped for razor-sharp distance legibility
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    drawGantrySignCanvas(canvas, i, '...', 'normal');
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = maxAniso;

    const signMat = new THREE.MeshBasicMaterial({
      map: tex,
      fog: false,
      toneMapped: false,
    });
    const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(SIGN_W, SIGN_H), signMat);
    signMesh.position.set(sx, SIGN_H * 0.5 + 0.15, 0.29);
    signsGroup.add(signMesh);

    // Glowing holographic road lane mat right under the portal
    const laneMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const roadStrip = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 7.2), laneMat);
    roadStrip.rotation.x = -Math.PI / 2;
    roadStrip.position.set(lx, 0.032, 0.6);
    root.add(roadStrip);

    signCanvases.push(canvas);
    signTextures.push(tex);
    laneMats.push(laneMat);
  }

  return {
    root,
    signsGroup,
    signCanvases,
    signTextures,
    laneMats,
    resolved: false,
    correctLane: 0,
    word: null,
    askEnglish: true,
    choices: ['', '', ''],
  };
}

/* ---------- Roadside Streetlamps, Palm Trees & Neon Skyscrapers ---------- */
function buildStreetLamp(isLeft: boolean, glowTex: THREE.CanvasTexture): {
  group: THREE.Group;
  bulbMat: THREE.MeshStandardMaterial;
  poolMat: THREE.MeshBasicMaterial;
} {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.78,
    roughness: 0.32,
  });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff7ed,
    emissive: 0xffd28a,
    emissiveIntensity: 3.5,
  });

  const dir = isLeft ? 1 : -1;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 7.6, 8), poleMat);
  pole.position.set(0, 3.8, 0);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.14), poleMat);
  arm.position.set(dir * 1.25, 7.45, 0);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 0.36), bulbMat);
  head.position.set(dir * 2.35, 7.34, 0);
  group.add(pole, arm, head);

  // Wet-asphalt glowing reflection pool directly beneath the highway light
  const poolMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    color: 0xffd28a,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 13.5), poolMat);
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(dir * 3.1, 0.022, 0);
  group.add(pool);

  return { group, bulbMat, poolMat };
}

function buildPalmTree(): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x261c17, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x0f2d24,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 8.8, 7), trunkMat);
  trunk.position.y = 4.4;
  trunk.rotation.z = 0.08;
  g.add(trunk);

  const frondGeo = new THREE.ConeGeometry(0.95, 4.2, 4);
  frondGeo.scale(1, 1, 0.22);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const frond = new THREE.Mesh(frondGeo, leafMat);
    frond.position.set(Math.cos(angle) * 1.4 - 0.3, 8.7, Math.sin(angle) * 1.4);
    frond.rotation.y = -angle;
    frond.rotation.z = -1.15;
    g.add(frond);
  }
  return g;
}

/* ---------- Main Midnight Turbo 3D Game Controller ---------- */
class MidnightTurbo3D {
  private readonly isSoftwareGl = detectSoftwareGl();
  private readonly audio = new NfsAudio();

  // DOM Elements
  private shellEl!: HTMLElement;
  private mountEl!: HTMLElement;
  private playerLabelEl!: HTMLElement;
  private hudEl!: HTMLElement;
  private hudStageEl!: HTMLElement;
  private hudLivesEl!: HTMLElement;
  private hudComboEl!: HTMLElement;
  private hudSpeedEl!: HTMLElement;
  private hudScoreEl!: HTMLElement;
  private promptBtnEl!: HTMLButtonElement;
  private promptDirEl!: HTMLElement;
  private promptWordEl!: HTMLElement;
  private bannerEl!: HTMLElement;
  private feedbackEl!: HTMLElement;
  private pauseVeilEl!: HTMLElement;
  private startScreenEl!: HTMLElement;
  private bestLineEl!: HTMLElement;
  private lastChanceEl!: HTMLElement;
  private lcProgressEl!: HTMLElement;
  private lcWordEl!: HTMLElement;
  private lcFormEl!: HTMLFormElement;
  private lcInputEl!: HTMLInputElement;
  private lcHintEl!: HTMLElement;
  private overEl!: HTMLElement;
  private overStatsEl!: HTMLElement;
  private nitroValEl!: HTMLElement;
  private nitroFillEl!: HTMLElement;
  private rpmFillEl!: HTMLElement;
  private gearValEl!: HTMLElement;
  private statusLineEl!: HTMLElement;
  private voiceBtnEl!: HTMLButtonElement;
  private muteBtnEl!: HTMLButtonElement;
  private pauseBtnEl!: HTMLButtonElement;
  private camBtnEl!: HTMLButtonElement;

  // Three.js Engine
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private envTex: THREE.Texture | null = null;
  private roadTex: THREE.CanvasTexture | null = null;
  private skyMat: THREE.MeshBasicMaterial | null = null;
  private skyTextures: THREE.CanvasTexture[] = [];
  private disposableTextures: THREE.Texture[] = [];

  // World Rigs
  private playerCar: PlayerCarRig | null = null;
  private gantry: VocabGantry | null = null;
  private trafficPool: TrafficCarRig[] = [];
  private lampItems: Array<{ group: THREE.Group; bulbMat: THREE.MeshStandardMaterial; poolMat: THREE.MeshBasicMaterial }> = [];
  private sceneryItems: THREE.Object3D[] = [];
  private leftRailGlowMat: THREE.MeshStandardMaterial | null = null;
  private rightRailGlowMat: THREE.MeshStandardMaterial | null = null;
  private rainLines: THREE.LineSegments | null = null;
  private rainPositions: Float32Array | null = null;
  private sparkMesh: THREE.InstancedMesh | null = null;
  private sparks: Array<{ active: boolean; x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; maxLife: number; color: THREE.Color }> = [];

  // Reusable math helpers (zero per-frame GC)
  private readonly tmpMatrix = new THREE.Matrix4();
  private readonly tmpPos = new THREE.Vector3();
  private readonly tmpQuat = new THREE.Quaternion();
  private readonly tmpScale = new THREE.Vector3();
  private readonly tmpColor = new THREE.Color();
  private readonly camTargetPos = new THREE.Vector3();
  private readonly camLookAt = new THREE.Vector3();

  // Game State
  private isOpen = false;
  private phase: 'start' | 'playing' | 'paused' | 'lastchance' | 'over' = 'start';
  private playerName = '';
  private voiceEnabled = true;
  private hoodCam = false;
  private words: NfsVocabWord[] = [];
  private wordQueue: NfsVocabWord[] = [];

  private score = 0;
  private lives = MAX_LIVES;
  private combo = 0;
  private bestCombo = 0;
  private correctCount = 0;
  private wrongCount = 0;
  private nearMissCount = 0;
  private stageIndex = 0;
  private stageCorrect = 0;
  private distanceMeters = 0;

  private playerX = 0;
  private playerVx = 0;
  private targetLaneSnap: number | null = null;
  private speed = 42;
  private nitro = 65; // 0..100
  private nitroActive = false;
  private invulnTimer = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private brakeLightBoost = 0;
  private currentGear = 3;
  private trafficSpawnTimer = 1.2;
  private bannerTimer = 0;
  private feedbackTimer = 0;

  // Last Chance State
  private lcUsed = false;
  private lcWords: NfsVocabWord[] = [];
  private lcIdx = 0;

  // Input
  private keys = new Set<string>();
  private touchLeft = false;
  private touchRight = false;
  private touchBrake = false;
  private touchNitro = false;
  private activeDragPointerId: number | null = null;
  private dragStartClientX = 0;
  private touchDragTargetX: number | null = null;

  // Loop management
  private loopId = 0;
  private loopToken = 0;
  private lastFrameTs = 0;
  private contextLost = false;
  private boundKeyDown!: (e: KeyboardEvent) => void;
  private boundKeyUp!: (e: KeyboardEvent) => void;
  private boundViewportResize!: () => void;

  constructor() {
    this.initDom();
    this.bindUiEvents();
  }

  private initDom(): void {
    this.shellEl = document.getElementById('nfs-shell')!;
    this.mountEl = document.getElementById('nfs-canvas-mount')!;
    this.playerLabelEl = document.getElementById('nfs-player-label')!;
    this.hudEl = document.getElementById('nfs-hud')!;
    this.hudStageEl = document.getElementById('nfs-hud-stage')!;
    this.hudLivesEl = document.getElementById('nfs-hud-lives')!;
    this.hudComboEl = document.getElementById('nfs-hud-combo')!;
    this.hudSpeedEl = document.getElementById('nfs-hud-speed')!;
    this.hudScoreEl = document.getElementById('nfs-hud-score')!;
    this.promptBtnEl = document.getElementById('nfs-prompt-btn') as HTMLButtonElement;
    this.promptDirEl = document.getElementById('nfs-prompt-dir')!;
    this.promptWordEl = document.getElementById('nfs-prompt-word')!;
    this.bannerEl = document.getElementById('nfs-banner')!;
    this.feedbackEl = document.getElementById('nfs-feedback')!;
    this.pauseVeilEl = document.getElementById('nfs-pause-veil')!;
    this.startScreenEl = document.getElementById('nfs-start')!;
    this.bestLineEl = document.getElementById('nfs-best-line')!;
    this.lastChanceEl = document.getElementById('nfs-lastchance')!;
    this.lcProgressEl = document.getElementById('nfs-lc-progress')!;
    this.lcWordEl = document.getElementById('nfs-lc-word')!;
    this.lcFormEl = document.getElementById('nfs-lc-form') as HTMLFormElement;
    this.lcInputEl = document.getElementById('nfs-lc-input') as HTMLInputElement;
    this.lcHintEl = document.getElementById('nfs-lc-hint')!;
    this.overEl = document.getElementById('nfs-over')!;
    this.overStatsEl = document.getElementById('nfs-over-stats')!;
    this.nitroValEl = document.getElementById('nfs-nitro-val')!;
    this.nitroFillEl = document.getElementById('nfs-nitro-fill')!;
    this.rpmFillEl = document.getElementById('nfs-rpm-fill')!;
    this.gearValEl = document.getElementById('nfs-gear-val')!;
    this.statusLineEl = document.getElementById('nfs-status-line')!;
    this.voiceBtnEl = document.getElementById('nfs-voice-btn') as HTMLButtonElement;
    this.muteBtnEl = document.getElementById('nfs-mute-btn') as HTMLButtonElement;
    this.pauseBtnEl = document.getElementById('nfs-pause-btn') as HTMLButtonElement;
    this.camBtnEl = document.getElementById('nfs-cam-btn') as HTMLButtonElement;
  }

  private bindUiEvents(): void {
    const backBtn = document.getElementById('nfs-back-btn');
    const startBtn = document.getElementById('nfs-start-btn');
    const startBack = document.getElementById('nfs-start-back');
    const retryBtn = document.getElementById('nfs-retry-btn');
    const overBack = document.getElementById('nfs-over-back');

    backBtn?.addEventListener('click', () => this.close());
    startBack?.addEventListener('click', () => this.close());
    overBack?.addEventListener('click', () => this.close());
    startBtn?.addEventListener('click', () => this.startRun());
    retryBtn?.addEventListener('click', () => this.startRun());

    this.promptBtnEl?.addEventListener('click', () => this.speakCurrentPrompt());

    this.voiceBtnEl?.addEventListener('click', () => {
      this.voiceEnabled = !this.voiceEnabled;
      this.voiceBtnEl.setAttribute('aria-pressed', String(this.voiceEnabled));
      this.voiceBtnEl.textContent = this.voiceEnabled ? '🗣 Stimme: An' : '🗣 Stimme: Aus';
    });

    this.muteBtnEl?.addEventListener('click', () => {
      const next = !this.audio.isMuted();
      this.audio.setMuted(next);
      this.muteBtnEl.setAttribute('aria-pressed', String(next));
      this.muteBtnEl.textContent = next ? '🔇 Stumm' : '🔊 Motor';
      if (!next && this.phase === 'playing') {
        this.audio.startEngine();
      }
    });

    this.pauseBtnEl?.addEventListener('click', () => this.togglePause());
    this.camBtnEl?.addEventListener('click', () => this.toggleCamera());

    this.lcFormEl?.addEventListener('submit', e => {
      e.preventDefault();
      this.submitLastChance();
    });

    // Touch / pointer controls below the 3D viewport
    const bindHold = (selector: string, onChange: (down: boolean) => void) => {
      const btn = this.shellEl.querySelector(selector);
      if (!btn) return;
      const set = (down: boolean) => {
        btn.classList.toggle('is-pressed', down);
        onChange(down);
      };
      btn.addEventListener('pointerdown', e => {
        e.preventDefault();
        set(true);
      });
      btn.addEventListener('pointerup', () => set(false));
      btn.addEventListener('pointercancel', () => set(false));
      btn.addEventListener('pointerleave', () => set(false));
    };

    bindHold('[data-nfs-ctrl="left"]', d => {
      this.touchLeft = d;
      if (d) {
        this.targetLaneSnap = null;
        this.touchDragTargetX = null;
      }
    });
    bindHold('[data-nfs-ctrl="right"]', d => {
      this.touchRight = d;
      if (d) {
        this.targetLaneSnap = null;
        this.touchDragTargetX = null;
      }
    });
    bindHold('[data-nfs-ctrl="brake"]', d => {
      this.touchBrake = d;
    });
    bindHold('[data-nfs-ctrl="nitro"]', d => {
      if (d && !this.touchNitro) this.tryIgniteNitro();
      this.touchNitro = d;
    });
    const camTouch = this.shellEl.querySelector('[data-nfs-ctrl="cam"]');
    camTouch?.addEventListener('click', () => this.toggleCamera());

    // Direct touch / pointer steering right on the 3D highway viewport:
    // tapping left / middle / right third snaps to that lane; dragging steers smoothly.
    const mapClientXToRoadX = (clientX: number): { relX: number; roadX: number } => {
      const rect = this.mountEl.getBoundingClientRect();
      const relX = rect.width > 0 ? Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)) : 0.5;
      const roadX = Math.max(-PLAYER_CLAMP_X, Math.min(PLAYER_CLAMP_X, (relX - 0.5) * 2 * PLAYER_CLAMP_X));
      return { relX, roadX };
    };
    this.mountEl.addEventListener('pointerdown', e => {
      if (this.phase !== 'playing') return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      this.activeDragPointerId = e.pointerId;
      this.dragStartClientX = e.clientX;
      this.touchDragTargetX = null;
      try {
        this.mountEl.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      const { relX } = mapClientXToRoadX(e.clientX);
      this.targetLaneSnap = relX < 0.34 ? 0 : relX > 0.66 ? 2 : 1;
    });
    this.mountEl.addEventListener('pointermove', e => {
      if (this.phase !== 'playing' || this.activeDragPointerId !== e.pointerId) return;
      if (Math.abs(e.clientX - this.dragStartClientX) >= 12 || this.touchDragTargetX !== null) {
        const { roadX } = mapClientXToRoadX(e.clientX);
        this.targetLaneSnap = null;
        this.touchDragTargetX = roadX;
      }
    });
    const endDirectSteer = (e: PointerEvent) => {
      if (this.activeDragPointerId !== e.pointerId) return;
      this.activeDragPointerId = null;
      this.touchDragTargetX = null;
      try {
        if (this.mountEl.hasPointerCapture(e.pointerId)) {
          this.mountEl.releasePointerCapture(e.pointerId);
        }
      } catch {
        /* ignore */
      }
    };
    this.mountEl.addEventListener('pointerup', endDirectSteer);
    this.mountEl.addEventListener('pointercancel', endDirectSteer);

    this.boundViewportResize = () => {
      this.resizeRenderer();
      window.setTimeout(() => this.resizeRenderer(), 150);
    };

    this.boundKeyDown = (e: KeyboardEvent) => {
      if (!this.isOpen) return;
      if (this.phase === 'lastchance') return;
      const code = e.code;

      if (code === 'KeyP' && (this.phase === 'playing' || this.phase === 'paused')) {
        e.preventDefault();
        this.togglePause();
        return;
      }
      if (code === 'KeyC' && this.phase === 'playing') {
        e.preventDefault();
        this.toggleCamera();
        return;
      }
      if (code === 'KeyR' && this.phase === 'playing') {
        e.preventDefault();
        this.speakCurrentPrompt();
        return;
      }
      if (this.phase === 'playing') {
        if (code === 'Digit1' || code === 'Numpad1') {
          this.targetLaneSnap = 0;
          return;
        }
        if (code === 'Digit2' || code === 'Numpad2') {
          this.targetLaneSnap = 1;
          return;
        }
        if (code === 'Digit3' || code === 'Numpad3') {
          this.targetLaneSnap = 2;
          return;
        }
        if (
          code === 'ArrowLeft' ||
          code === 'ArrowRight' ||
          code === 'ArrowUp' ||
          code === 'ArrowDown' ||
          code === 'Space'
        ) {
          e.preventDefault();
        }
        if (code === 'ArrowLeft' || code === 'KeyA' || code === 'ArrowRight' || code === 'KeyD') {
          this.targetLaneSnap = null;
          this.touchDragTargetX = null;
        }
        if ((code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') && !this.keys.has(code)) {
          this.tryIgniteNitro();
        }
      }
      this.keys.add(code);
    };

    this.boundKeyUp = (e: KeyboardEvent) => {
      this.keys.delete(e.code);
    };
  }

  /* ---------- Three.js Scene Setup & Disposal ---------- */
  private initScene(): void {
    this.disposeScene();

    const w = Math.max(320, this.mountEl.clientWidth || 960);
    const h = Math.max(200, this.mountEl.clientHeight || 540);

    const renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !this.isSoftwareGl;
    if (!this.isSoftwareGl) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    this.mountEl.replaceChildren(renderer.domElement);
    this.renderer = renderer;

    renderer.domElement.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      this.contextLost = true;
    });
    renderer.domElement.addEventListener('webglcontextrestored', () => {
      this.contextLost = false;
      this.resizeRenderer();
    });

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const scene = new THREE.Scene();
    const initialTheme = STAGE_THEMES[0];
    scene.background = new THREE.Color(initialTheme.fogHex);
    scene.fog = new THREE.FogExp2(initialTheme.fogHex, initialTheme.fogDensity);
    this.scene = scene;

    // RoomEnvironment so metallic clearcoat paint and chrome rims always reflect crisply
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    this.envTex = pmrem.fromScene(roomEnv, 0.04).texture;
    scene.environment = this.envTex;
    roomEnv.dispose();
    pmrem.dispose();

    // Camera
    const camera = new THREE.PerspectiveCamera(62, w / h, 0.25, 360);
    camera.position.set(0, 3.15, 7.6);
    camera.lookAt(0, 1.35, -16);
    this.camera = camera;

    // Lighting — Atmospheric Midnight Moon + Warm Street Bounce + Overhead Fill
    const hemi = new THREE.HemisphereLight(0x7dd3fc, 0x0b1120, 0.9);
    scene.add(hemi);

    const moonLight = new THREE.DirectionalLight(0xcbe8ff, 1.35);
    moonLight.position.set(16, 28, 12);
    if (!this.isSoftwareGl) {
      moonLight.castShadow = true;
      moonLight.shadow.mapSize.set(1024, 1024);
      moonLight.shadow.camera.near = 4;
      moonLight.shadow.camera.far = 90;
      const d = 18;
      moonLight.shadow.camera.left = -d;
      moonLight.shadow.camera.right = d;
      moonLight.shadow.camera.top = d;
      moonLight.shadow.camera.bottom = -d;
      moonLight.shadow.bias = -0.0005;
    }
    scene.add(moonLight);

    // Distant Night Horizon Backdrop Plane
    this.skyTextures = STAGE_THEMES.map(t => createSkyBackdropTexture(t.skyTop, t.skyHorizon));
    this.disposableTextures.push(...this.skyTextures);
    this.skyMat = new THREE.MeshBasicMaterial({
      map: this.skyTextures[0],
      fog: false,
      depthWrite: false,
    });
    const skyPlane = new THREE.Mesh(new THREE.PlaneGeometry(420, 170), this.skyMat);
    skyPlane.position.set(0, 56, -245);
    scene.add(skyPlane);

    // Shared procedural textures
    const shadowTex = createContactShadowTexture();
    const underglowTex = createGlowPoolTexture('rgba(56, 189, 248, 0.92)', 'rgba(14, 165, 233, 0.45)');
    const lampPoolTex = createGlowPoolTexture('rgba(255, 245, 220, 0.85)', 'rgba(255, 195, 110, 0.32)');
    this.disposableTextures.push(shadowTex, underglowTex, lampPoolTex);

    // Wet Midnight 3-Lane Highway Deck
    const roadTex = createWetRoadTexture(maxAniso);
    this.roadTex = roadTex;
    this.disposableTextures.push(roadTex);
    const roadMat = new THREE.MeshPhysicalMaterial({
      map: roadTex,
      roughness: 0.24,
      metalness: 0.22,
      clearcoat: 0.85,
      clearcoatRoughness: 0.16,
    });
    const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_HALF_WIDTH * 2, 280), roadMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.set(0, 0, -110);
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    // Outer coastal highway ground / water darkness flanking the highway
    const flankMat = new THREE.MeshStandardMaterial({
      color: 0x050914,
      roughness: 0.6,
      metalness: 0.25,
    });
    const flankL = new THREE.Mesh(new THREE.PlaneGeometry(140, 280), flankMat);
    flankL.rotation.x = -Math.PI / 2;
    flankL.position.set(-77.5, -0.05, -110);
    const flankR = flankL.clone();
    flankR.position.x = 77.5;
    scene.add(flankL, flankR);

    // Concrete Jersey Barriers + Continuous Glowing Neon Side Guardrails
    const barrierMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.72,
      metalness: 0.2,
    });
    const barrierGeo = new THREE.BoxGeometry(0.65, 0.95, 280);
    const barL = new THREE.Mesh(barrierGeo, barrierMat);
    barL.position.set(-ROAD_HALF_WIDTH - 0.35, 0.48, -110);
    const barR = barL.clone();
    barR.position.x = ROAD_HALF_WIDTH + 0.35;
    scene.add(barL, barR);

    this.leftRailGlowMat = new THREE.MeshStandardMaterial({
      color: initialTheme.accentLeft,
      emissive: initialTheme.accentLeft,
      emissiveIntensity: 2.4,
    });
    this.rightRailGlowMat = new THREE.MeshStandardMaterial({
      color: initialTheme.accentRight,
      emissive: initialTheme.accentRight,
      emissiveIntensity: 2.4,
    });
    const railNeonGeo = new THREE.BoxGeometry(0.12, 0.14, 280);
    const railL = new THREE.Mesh(railNeonGeo, this.leftRailGlowMat);
    railL.position.set(-ROAD_HALF_WIDTH - 0.02, 0.78, -110);
    const railR = new THREE.Mesh(railNeonGeo, this.rightRailGlowMat);
    railR.position.set(ROAD_HALF_WIDTH + 0.02, 0.78, -110);
    scene.add(railL, railR);

    // Recycled Highway Streetlamps with Wet Road Light Pools
    this.lampItems = [];
    for (let i = 0; i < LAMP_PAIRS; i++) {
      const z = 14 - i * LAMP_SPACING;
      const leftLamp = buildStreetLamp(true, lampPoolTex);
      leftLamp.group.position.set(-ROAD_HALF_WIDTH - 0.85, 0, z);
      scene.add(leftLamp.group);
      this.lampItems.push(leftLamp);

      const rightLamp = buildStreetLamp(false, lampPoolTex);
      rightLamp.group.position.set(ROAD_HALF_WIDTH + 0.85, 0, z);
      scene.add(rightLamp.group);
      this.lampItems.push(rightLamp);
    }

    // Recycled Roadside Palm Trees & Neon Midnight Skyline Towers
    this.sceneryItems = [];
    const facadeAccents = ['#38bdf8', '#f43f5e', '#a855f7', '#fbbf24'];
    const facadeTextures = facadeAccents.map((acc, idx) =>
      createBuildingFacadeTexture(idx + 1, acc, maxAniso),
    );
    this.disposableTextures.push(...facadeTextures);

    const facadeMats = facadeTextures.map(
      tex =>
        new THREE.MeshStandardMaterial({
          map: tex,
          emissiveMap: tex,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.78,
          roughness: 0.4,
          metalness: 0.45,
        }),
    );

    for (let i = 0; i < SCENERY_PAIRS; i++) {
      const z = 18 - i * SCENERY_SPACING;
      for (const side of [-1, 1]) {
        const pairGroup = new THREE.Group();
        pairGroup.position.set(0, 0, z);

        // Palm tree right outside the barrier
        const palm = buildPalmTree();
        palm.position.set(side * (ROAD_HALF_WIDTH + 3.2 + (i % 3) * 0.9), 0, (i % 2) * 3.5);
        palm.rotation.y = (i * 1.7 + side) % (Math.PI * 2);
        pairGroup.add(palm);

        // Midnight skyline skyscraper slightly further out
        const bw = 7 + ((i * 7 + (side > 0 ? 3 : 0)) % 7);
        const bh = 22 + ((i * 13 + (side > 0 ? 9 : 2)) % 34);
        const bd = 8 + ((i * 5) % 6);
        const bldg = new THREE.Mesh(
          new THREE.BoxGeometry(bw, bh, bd),
          facadeMats[(i + (side > 0 ? 1 : 0)) % facadeMats.length],
        );
        bldg.position.set(side * (ROAD_HALF_WIDTH + 12.5 + (i % 4) * 2.4), bh / 2 - 0.1, 0);
        pairGroup.add(bldg);

        scene.add(pairGroup);
        this.sceneryItems.push(pairGroup);
      }
    }

    // Player GT-R Street Racer
    this.playerCar = buildPlayerGtrCar(shadowTex, underglowTex);
    scene.add(this.playerCar.root);

    // 3-Lane Overhead Vocabulary Highway Gantry
    this.gantry = buildVocabGantry(maxAniso);
    this.gantry.root.position.set(0, 0, GANTRY_SPAWN_Z);
    scene.add(this.gantry.root);

    // Pooled Traffic Vehicles
    this.trafficPool = [];
    for (let i = 0; i < TRAFFIC_POOL_SIZE; i++) {
      const rig = buildTrafficVehicle(i, shadowTex);
      scene.add(rig.root);
      this.trafficPool.push(rig);
    }

    // 3D Rain / Nitro Speed Streaks
    const rainPos = new Float32Array(RAIN_COUNT * 2 * 3);
    for (let i = 0; i < RAIN_COUNT; i++) {
      this.resetRainDrop(rainPos, i, -120 + Math.random() * 135);
    }
    this.rainPositions = rainPos;
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
    });
    this.rainLines = new THREE.LineSegments(rainGeo, rainMat);
    scene.add(this.rainLines);

    // Pooled 3D Spark Particles (InstancedMesh, zero per-frame allocations)
    const sparkGeo = new THREE.BoxGeometry(0.14, 0.14, 0.55);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0.95,
    });
    const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, SPARK_POOL_SIZE);
    sparkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.sparks = [];
    this.tmpScale.set(0, 0, 0);
    this.tmpMatrix.compose(this.tmpPos.set(0, -100, 0), this.tmpQuat, this.tmpScale);
    for (let i = 0; i < SPARK_POOL_SIZE; i++) {
      sparkMesh.setMatrixAt(i, this.tmpMatrix);
      sparkMesh.setColorAt(i, this.tmpColor.setHex(0x38bdf8));
      this.sparks.push({
        active: false,
        x: 0,
        y: -100,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.5,
        color: new THREE.Color(0x38bdf8),
      });
    }
    sparkMesh.instanceMatrix.needsUpdate = true;
    if (sparkMesh.instanceColor) sparkMesh.instanceColor.needsUpdate = true;
    scene.add(sparkMesh);
    this.sparkMesh = sparkMesh;

    this.resizeObserver = new ResizeObserver(() => this.resizeRenderer());
    this.resizeObserver.observe(this.mountEl);
  }

  private resetRainDrop(arr: Float32Array, idx: number, zVal: number): void {
    const x = (Math.random() - 0.5) * 26;
    const y = 0.6 + Math.random() * 11;
    const len = this.nitroActive ? 3.8 : 1.1;
    const base = idx * 6;
    arr[base] = x;
    arr[base + 1] = y;
    arr[base + 2] = zVal;
    arr[base + 3] = x - 0.08;
    arr[base + 4] = y - (this.nitroActive ? 0.15 : 0.7);
    arr[base + 5] = zVal + len;
  }

  private resizeRenderer(): void {
    if (!this.renderer || !this.camera || !this.mountEl) return;
    const w = Math.max(320, this.mountEl.clientWidth || 960);
    const h = Math.max(200, this.mountEl.clientHeight || 540);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  private disposeScene(): void {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.scene) {
      this.scene.traverse(obj => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material;
        if (Array.isArray(mat)) {
          mat.forEach(m => m.dispose());
        } else if (mat) {
          mat.dispose();
        }
      });
      this.scene = null;
    }
    if (this.gantry) {
      this.gantry.signTextures.forEach(t => t.dispose());
      this.gantry = null;
    }
    this.disposableTextures.forEach(t => t.dispose());
    this.disposableTextures = [];
    if (this.envTex) {
      this.envTex.dispose();
      this.envTex = null;
    }
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
    this.camera = null;
    this.playerCar = null;
    this.trafficPool = [];
    this.lampItems = [];
    this.sceneryItems = [];
    this.sparkMesh = null;
    this.rainLines = null;
  }

  /* ---------- Lifecycle: Open / Close ---------- */
  open(playerName: string): void {
    this.playerName = playerName || 'Spieler';
    this.isOpen = true;
    this.phase = 'start';
    this.keys.clear();
    this.touchLeft = false;
    this.touchRight = false;
    this.touchBrake = false;
    this.touchNitro = false;
    this.activeDragPointerId = null;
    this.touchDragTargetX = null;

    document.body.classList.add('nfs-playing');
    this.playerLabelEl.textContent = `${this.playerName} · Midnight Turbo 3D`;
    this.loadVocabulary();
    this.initScene();

    const best = typeof window.topNfsHighscore === 'function' ? window.topNfsHighscore() : 0;
    this.bestLineEl.textContent = best > 0 ? `Bester Highscore: ${best.toLocaleString('de-DE')} ✦` : '';

    this.hudEl.hidden = true;
    this.startScreenEl.hidden = false;
    this.lastChanceEl.hidden = true;
    this.overEl.hidden = true;
    this.pauseVeilEl.hidden = true;
    this.bannerEl.hidden = true;
    this.feedbackEl.hidden = true;

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('orientationchange', this.boundViewportResize);
    window.addEventListener('resize', this.boundViewportResize);
    requestAnimationFrame(() => this.resizeRenderer());
    window.setTimeout(() => this.resizeRenderer(), 150);

    this.startLoop();
  }

  close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.stopLoop();
    this.audio.stopEngine();
    this.cancelSpeech();
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('orientationchange', this.boundViewportResize);
    window.removeEventListener('resize', this.boundViewportResize);
    this.activeDragPointerId = null;
    this.touchDragTargetX = null;
    document.body.classList.remove('nfs-playing');
    this.disposeScene();
    const showMenuFn = (window as unknown as { showMenu?: () => void }).showMenu;
    if (typeof showMenuFn === 'function') showMenuFn();
  }

  private startLoop(): void {
    this.stopLoop();
    const token = ++this.loopToken;
    this.lastFrameTs = performance.now();

    const step = () => {
      if (!this.isOpen || token !== this.loopToken) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTs) / 1000));
      this.lastFrameTs = now;

      this.update(dt, now * 0.001);
      if (this.renderer && this.scene && this.camera && !this.contextLost) {
        this.renderer.render(this.scene, this.camera);
      }
      this.scheduleNextFrame(step, token);
    };

    this.loopId = requestAnimationFrame(step);
  }

  private scheduleNextFrame(tick: () => void, token: number): void {
    if (!this.isOpen || token !== this.loopToken) return;
    if (!this.isSoftwareGl || !this.renderer) {
      this.loopId = requestAnimationFrame(tick);
      return;
    }
    const gl = this.renderer.getContext();
    if (gl instanceof WebGL2RenderingContext) {
      const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (fence) {
        gl.flush();
        const poll = () => {
          if (!this.isOpen || token !== this.loopToken) {
            gl.deleteSync(fence);
            return;
          }
          if (gl.getSyncParameter(fence, gl.SYNC_STATUS) === gl.SIGNALED) {
            gl.deleteSync(fence);
            this.loopId = requestAnimationFrame(tick);
          } else {
            this.loopId = window.setTimeout(poll, 4);
          }
        };
        this.loopId = window.setTimeout(poll, 4);
        return;
      }
    }
    this.loopId = requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    this.loopToken++;
    cancelAnimationFrame(this.loopId);
    clearTimeout(this.loopId);
    this.loopId = 0;
  }

  /* ---------- Vocabulary Selection & Speech ---------- */
  private loadVocabulary(): void {
    const fn = (window as unknown as { wordsForPlayer?: (name: string) => NfsVocabWord[] }).wordsForPlayer;
    const loaded = typeof fn === 'function' ? fn(this.playerName) : [];
    this.words = Array.isArray(loaded) && loaded.length >= 3 ? loaded : [...FALLBACK_WORDS];
    this.refillWordQueue();
  }

  private refillWordQueue(): void {
    const weighted: NfsVocabWord[] = [];
    for (const w of this.words) {
      const cat = w.category;
      const copies = cat === 'nochNicht' ? 3 : cat === 'soLala' ? 2 : 1;
      for (let i = 0; i < copies; i++) weighted.push(w);
    }
    for (let i = weighted.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [weighted[i], weighted[j]] = [weighted[j], weighted[i]];
    }
    this.wordQueue = weighted;
  }

  private nextVocabWord(avoidId?: string): NfsVocabWord {
    if (this.wordQueue.length === 0) this.refillWordQueue();
    let pick = this.wordQueue.pop()!;
    if (avoidId && pick.id === avoidId && this.wordQueue.length > 0) {
      const alt = this.wordQueue.pop()!;
      this.wordQueue.unshift(pick);
      pick = alt;
    }
    return pick;
  }

  private recordVocabResult(word: NfsVocabWord, ok: boolean): void {
    const fn = (
      window as unknown as {
        recordAnswer?: (
          id: string,
          ok: boolean,
          run: { name: string; lifeQuarters: number; score: number },
        ) => void;
      }
    ).recordAnswer;
    if (typeof fn === 'function' && !word.id.startsWith('nfs-fb-')) {
      fn(word.id, ok, { name: this.playerName, lifeQuarters: Math.max(1, this.lives), score: this.score });
    }
  }

  private cancelSpeech(): void {
    try {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } catch {
      /* ignore */
    }
  }

  private speakText(text: string, lang: 'de-DE' | 'en-GB'): void {
    if (!this.voiceEnabled || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang;
      u.rate = 0.98;
      window.speechSynthesis.speak(u);
    } catch {
      /* ignore */
    }
  }

  private speakCurrentPrompt(): void {
    if (!this.gantry || !this.gantry.word) return;
    if (this.gantry.askEnglish) {
      this.speakText(this.gantry.word.german, 'de-DE');
    } else {
      this.speakText(this.gantry.word.english, 'en-GB');
    }
  }

  /* ---------- Start Run & Stage Progression ---------- */
  private startRun(): void {
    this.loadVocabulary();
    this.score = 0;
    this.lives = MAX_LIVES;
    this.combo = 0;
    this.bestCombo = 0;
    this.correctCount = 0;
    this.wrongCount = 0;
    this.nearMissCount = 0;
    this.stageIndex = 0;
    this.stageCorrect = 0;
    this.distanceMeters = 0;

    this.playerX = 0;
    this.playerVx = 0;
    this.targetLaneSnap = null;
    this.activeDragPointerId = null;
    this.touchDragTargetX = null;
    this.speed = STAGE_THEMES[0].baseSpeed;
    this.nitro = 70;
    this.nitroActive = false;
    this.invulnTimer = 0;
    this.shakeTimer = 0;
    this.brakeLightBoost = 0;
    this.trafficSpawnTimer = 1.4;
    this.lcUsed = false;

    for (const t of this.trafficPool) {
      t.active = false;
      t.root.visible = false;
    }

    this.applyStageTheme(0);
    this.prepareNextGantry(GANTRY_SPAWN_Z);

    this.phase = 'playing';
    this.startScreenEl.hidden = true;
    this.lastChanceEl.hidden = true;
    this.overEl.hidden = true;
    this.pauseVeilEl.hidden = true;
    this.hudEl.hidden = false;
    this.pauseBtnEl.textContent = '⏸ Pause';

    this.audio.startEngine();
    this.showBanner('STAGE 1 · BAYVIEW MIDNIGHT');
    this.syncHud();
  }

  private applyStageTheme(idx: number): void {
    const theme = STAGE_THEMES[idx % STAGE_THEMES.length];
    if (this.scene) {
      this.scene.background = new THREE.Color(theme.fogHex);
      this.scene.fog = new THREE.FogExp2(theme.fogHex, theme.fogDensity);
    }
    if (this.skyMat && this.skyTextures[idx % this.skyTextures.length]) {
      this.skyMat.map = this.skyTextures[idx % this.skyTextures.length];
      this.skyMat.needsUpdate = true;
    }
    if (this.leftRailGlowMat) {
      this.leftRailGlowMat.color.setHex(theme.accentLeft);
      this.leftRailGlowMat.emissive.setHex(theme.accentLeft);
    }
    if (this.rightRailGlowMat) {
      this.rightRailGlowMat.color.setHex(theme.accentRight);
      this.rightRailGlowMat.emissive.setHex(theme.accentRight);
    }
    for (const lamp of this.lampItems) {
      lamp.bulbMat.emissive.setHex(theme.lampColor);
      lamp.poolMat.color.setHex(theme.lampColor);
    }
  }

  private prepareNextGantry(spawnZ: number): void {
    if (!this.gantry) return;
    const prevId = this.gantry.word?.id;
    const word = this.nextVocabWord(prevId);
    const askEnglish = Math.random() < 0.72; // Mostly DE → EN, with occasional EN → DE variety

    const correctAnswer = askEnglish ? word.english : word.german;
    const distractors: string[] = [];
    const used = new Set<string>([correctAnswer.trim().toLowerCase()]);

    // Pick 2 distinct distractors from pool
    const shuffled = [...this.words].sort(() => Math.random() - 0.5);
    for (const cand of shuffled) {
      if (distractors.length >= 2) break;
      const val = askEnglish ? cand.english : cand.german;
      const key = val.trim().toLowerCase();
      if (!used.has(key)) {
        used.add(key);
        distractors.push(val);
      }
    }
    while (distractors.length < 2) {
      distractors.push(askEnglish ? 'shadow' : 'der Schatten');
    }

    const correctLane = Math.floor(Math.random() * 3);
    const choices = ['', '', ''];
    let dIdx = 0;
    for (let i = 0; i < 3; i++) {
      choices[i] = i === correctLane ? correctAnswer : distractors[dIdx++];
    }

    this.gantry.word = word;
    this.gantry.askEnglish = askEnglish;
    this.gantry.correctLane = correctLane;
    this.gantry.choices = choices;
    this.gantry.resolved = false;
    this.gantry.root.position.set(0, 0, spawnZ);
    const initDist = Math.max(0, -spawnZ);
    const initScale = 1 + Math.min(1, Math.max(0, (initDist - 28) / 140)) * 0.65;
    this.gantry.signsGroup.scale.set(initScale, initScale, 1);

    for (let i = 0; i < 3; i++) {
      drawGantrySignCanvas(this.gantry.signCanvases[i], i, choices[i], 'normal');
      this.gantry.signTextures[i].needsUpdate = true;
      this.gantry.laneMats[i].color.setHex(0x38bdf8);
      this.gantry.laneMats[i].opacity = 0.22;
    }

    this.promptDirEl.textContent = askEnglish ? 'DE → EN' : 'EN → DE';
    this.promptWordEl.textContent = askEnglish ? word.german : word.english;
    if (this.phase === 'playing') {
      this.speakCurrentPrompt();
    }
  }

  private togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.pauseVeilEl.hidden = false;
      this.pauseBtnEl.textContent = '▶ Weiter';
      this.audio.updateEngine(0.1, 0, false, false);
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.pauseVeilEl.hidden = true;
      this.pauseBtnEl.textContent = '⏸ Pause';
      this.lastFrameTs = performance.now();
    }
  }

  private toggleCamera(): void {
    this.hoodCam = !this.hoodCam;
    this.camBtnEl.textContent = this.hoodCam ? '📷 Haube' : '📷 Verfolger';
    this.showFeedback(this.hoodCam ? 'MOTORHAUBEN-KAMERA' : 'VERFOLGER-KAMERA', false);
  }

  private tryIgniteNitro(): void {
    if (this.phase !== 'playing') return;
    if (!this.nitroActive && this.nitro >= 16) {
      this.nitroActive = true;
      this.audio.nitroIgnite();
      this.triggerShake(0.28, 0.22);
    }
  }

  private triggerShake(duration: number, intensity: number): void {
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  private showBanner(text: string): void {
    this.bannerEl.textContent = text;
    this.bannerEl.hidden = false;
    this.bannerTimer = 2.4;
  }

  private showFeedback(text: string, isError: boolean): void {
    this.feedbackEl.textContent = text;
    this.feedbackEl.classList.toggle('is-error', isError);
    this.feedbackEl.hidden = false;
    this.feedbackTimer = isError ? 2.6 : 1.7;
  }

  private spawnSparks(x: number, y: number, z: number, count: number, hexColor: number): void {
    let spawned = 0;
    for (let i = 0; i < this.sparks.length && spawned < count; i++) {
      const s = this.sparks[i];
      if (!s.active) {
        s.active = true;
        s.x = x + (Math.random() - 0.5) * 0.9;
        s.y = y + Math.random() * 0.6;
        s.z = z + (Math.random() - 0.5) * 0.8;
        s.vx = (Math.random() - 0.5) * 16;
        s.vy = 2.5 + Math.random() * 8.5;
        s.vz = 6 + Math.random() * 18;
        s.life = 0;
        s.maxLife = 0.35 + Math.random() * 0.4;
        s.color.setHex(hexColor);
        spawned++;
      }
    }
  }

  /* ---------- Frame Update ---------- */
  private update(dt: number, elapsedSec: number): void {
    if (!this.scene || !this.camera || !this.playerCar) return;

    // Showcase idle camera sweep on start/over/lastchance screens
    if (this.phase !== 'playing') {
      if (this.phase === 'paused') return;
      const idleSpeed = 24;
      this.scrollHighway(dt, idleSpeed, elapsedSec);
      this.playerCar.root.position.set(Math.sin(elapsedSec * 0.6) * 0.8, 0, 0);
      this.playerCar.bodyGroup.rotation.z = Math.cos(elapsedSec * 0.6) * -0.025;
      this.playerCar.nitroFlames.visible = false;
      for (const w of this.playerCar.wheels) {
        w.rotation.x -= dt * idleSpeed * 0.7;
      }
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 60, 4, dt);
      this.camera.updateProjectionMatrix();
      this.camera.position.set(Math.sin(elapsedSec * 0.4) * 2.2, 2.75, 7.2);
      this.camera.lookAt(0, 1.15, -14);
      this.audio.updateEngine(0.15, 0, false, false);
      return;
    }

    const theme = STAGE_THEMES[this.stageIndex % STAGE_THEMES.length];

    // Steering Input
    const steerLeft = this.keys.has('ArrowLeft') || this.keys.has('KeyA') || this.touchLeft;
    const steerRight = this.keys.has('ArrowRight') || this.keys.has('KeyD') || this.touchRight;
    const gas = this.keys.has('ArrowUp') || this.keys.has('KeyW');
    const brake = this.keys.has('ArrowDown') || this.keys.has('KeyS') || this.touchBrake;
    const holdingNitro =
      this.keys.has('Space') ||
      this.keys.has('ShiftLeft') ||
      this.keys.has('ShiftRight') ||
      this.touchNitro;

    if (holdingNitro && this.nitro > 1) {
      if (!this.nitroActive && this.nitro >= 16) {
        this.nitroActive = true;
        this.audio.nitroIgnite();
      }
    } else {
      this.nitroActive = false;
    }

    if (this.nitroActive) {
      this.nitro = Math.max(0, this.nitro - dt * 32);
      if (this.nitro <= 0.5) this.nitroActive = false;
    } else {
      this.nitro = Math.min(100, this.nitro + dt * 4.5);
    }

    // Target Speed Calculation
    let targetSpeed = theme.baseSpeed;
    if (this.nitroActive) {
      targetSpeed = theme.maxSpeed + 22;
    } else if (gas) {
      targetSpeed = theme.maxSpeed;
    } else if (brake) {
      targetSpeed = Math.max(24, theme.baseSpeed * 0.62);
    }

    const accelRate = this.nitroActive ? 5.2 : brake ? 6.0 : 2.6;
    this.speed = THREE.MathUtils.damp(this.speed, targetSpeed, accelRate, dt);
    this.distanceMeters += this.speed * dt;
    this.score += Math.round(this.speed * dt * (this.nitroActive ? 0.55 : 0.25));

    // Lateral Steering
    let desiredVx = 0;
    const steerSpeed = this.nitroActive ? 15.8 : 13.8;
    if (steerLeft && !steerRight) {
      desiredVx = -steerSpeed;
    } else if (steerRight && !steerLeft) {
      desiredVx = steerSpeed;
    } else if (this.touchDragTargetX !== null) {
      const diff = this.touchDragTargetX - this.playerX;
      if (Math.abs(diff) > 0.04) {
        desiredVx = Math.sign(diff) * Math.min(steerSpeed * 1.15, Math.abs(diff) * 11);
      }
    } else if (this.targetLaneSnap !== null) {
      const targetX = LANE_X[this.targetLaneSnap];
      const diff = targetX - this.playerX;
      if (Math.abs(diff) < 0.08) {
        this.playerX = targetX;
        this.targetLaneSnap = null;
      } else {
        desiredVx = Math.sign(diff) * Math.min(steerSpeed, Math.abs(diff) * 9);
      }
    }

    this.playerVx = THREE.MathUtils.damp(this.playerVx, desiredVx, 14, dt);
    this.playerX += this.playerVx * dt;
    if (this.playerX < -PLAYER_CLAMP_X) {
      this.playerX = -PLAYER_CLAMP_X;
      this.playerVx = Math.max(0, this.playerVx);
      this.spawnSparks(-PLAYER_CLAMP_X - 1.0, 0.5, 0.5, 3, 0x38bdf8);
    } else if (this.playerX > PLAYER_CLAMP_X) {
      this.playerX = PLAYER_CLAMP_X;
      this.playerVx = Math.min(0, this.playerVx);
      this.spawnSparks(PLAYER_CLAMP_X + 1.0, 0.5, 0.5, 3, 0xfb7185);
    }

    // Update Player Car Pose & Visuals
    this.playerCar.root.position.set(this.playerX, 0, 0);
    const yawTarget = -this.playerVx * 0.016;
    const rollTarget = this.playerVx * 0.0085;
    const pitchTarget = this.nitroActive ? 0.032 : brake ? -0.028 : 0;

    this.playerCar.bodyGroup.rotation.y = THREE.MathUtils.damp(
      this.playerCar.bodyGroup.rotation.y,
      yawTarget,
      12,
      dt,
    );
    this.playerCar.bodyGroup.rotation.z = THREE.MathUtils.damp(
      this.playerCar.bodyGroup.rotation.z,
      rollTarget,
      12,
      dt,
    );
    this.playerCar.bodyGroup.rotation.x = THREE.MathUtils.damp(
      this.playerCar.bodyGroup.rotation.x,
      pitchTarget,
      10,
      dt,
    );

    // Invulnerability blink after crash
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      this.playerCar.bodyGroup.visible = Math.floor(this.invulnTimer * 18) % 2 === 0;
    } else {
      this.playerCar.bodyGroup.visible = true;
    }

    // Spin wheels & steer front wheels
    const wheelSpin = dt * this.speed * 1.45;
    for (const w of this.playerCar.wheels) {
      w.rotation.x -= wheelSpin;
    }
    const frontSteer = -this.playerVx * 0.025;
    for (const fp of this.playerCar.frontWheelPivots) {
      fp.rotation.y = THREE.MathUtils.damp(fp.rotation.y, frontSteer, 14, dt);
    }

    // Brake light flare & Nitro exhaust flames
    this.brakeLightBoost = THREE.MathUtils.damp(this.brakeLightBoost, brake ? 1 : 0, 14, dt);
    this.playerCar.tailLightMat.emissiveIntensity = 2.8 + this.brakeLightBoost * 3.8;

    this.playerCar.nitroFlames.visible = this.nitroActive;
    if (this.nitroActive) {
      const flicker = 0.85 + Math.sin(elapsedSec * 65) * 0.22 + Math.random() * 0.15;
      this.playerCar.nitroFlames.scale.set(1, 1, flicker);
      this.playerCar.underglowLight.intensity = 7.5;
    } else {
      this.playerCar.underglowLight.intensity = 4.2;
    }

    // Scroll Highway, Streetlamps, Skyline & Rain
    this.scrollHighway(dt, this.speed, elapsedSec);

    // Update Vocabulary Highway Gantry
    this.updateGantry(dt);

    // Update Traffic & Collisions / Near Misses
    this.updateTraffic(dt, elapsedSec);

    // Update 3D Sparks
    this.updateSparks(dt);

    // Dynamic Chase / Hood Camera
    const targetFov = this.nitroActive ? 80 : this.hoodCam ? 72 : 62 + Math.max(0, this.speed - 40) * 0.25;
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
    this.camera.updateProjectionMatrix();

    if (this.hoodCam) {
      this.camTargetPos.set(this.playerX, 1.42, -0.55);
      this.camLookAt.set(this.playerX * 0.88, 1.38, -42);
    } else {
      this.camTargetPos.set(
        this.playerX * 0.82,
        this.nitroActive ? 2.72 : 3.08,
        this.nitroActive ? 6.5 : 7.55,
      );
      this.camLookAt.set(this.playerX * 0.65, 1.55, -24);
    }

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.camTargetPos.x, 10, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.camTargetPos.y, 8, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.camTargetPos.z, 8, dt);

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const amp = this.shakeIntensity * (this.shakeTimer / 0.35);
      this.camera.position.x += (Math.random() - 0.5) * amp;
      this.camera.position.y += (Math.random() - 0.5) * amp * 0.7;
    }
    this.camera.lookAt(this.camLookAt);

    // Banners & Feedback Timers
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerEl.hidden = true;
    }
    if (this.feedbackTimer > 0) {
      this.feedbackTimer -= dt;
      if (this.feedbackTimer <= 0) this.feedbackEl.hidden = true;
    }

    // RPM / Gear Simulation + Engine Audio
    const kmh = Math.round(this.speed * 4.35);
    const gear = Math.min(6, Math.max(1, Math.floor(kmh / 52) + 1));
    if (gear !== this.currentGear) {
      if (gear > this.currentGear) this.audio.gearShift();
      this.currentGear = gear;
    }
    const gearSpan = 52;
    const gearBase = (gear - 1) * gearSpan;
    const rpmNorm = Math.min(1, 0.28 + ((kmh - gearBase) / gearSpan) * 0.72 + (this.nitroActive ? 0.14 : 0));
    const speedNorm = Math.min(1, (this.speed - 24) / 60);
    this.audio.updateEngine(rpmNorm, speedNorm, this.nitroActive, true);

    this.syncHud(kmh, rpmNorm);
  }

  private scrollHighway(dt: number, spd: number, elapsedSec: number): void {
    const moveZ = spd * dt;
    if (this.roadTex) {
      // Road length 280m, texture repeat.y = 14 => 20m per tile
      this.roadTex.offset.y = (this.roadTex.offset.y + moveZ / 20) % 1;
    }

    const totalLampSpan = LAMP_PAIRS * LAMP_SPACING;
    for (const lamp of this.lampItems) {
      lamp.group.position.z += moveZ;
      if (lamp.group.position.z > 22) {
        lamp.group.position.z -= totalLampSpan;
      }
    }

    const totalScenerySpan = SCENERY_PAIRS * SCENERY_SPACING;
    for (const sc of this.sceneryItems) {
      sc.position.z += moveZ;
      if (sc.position.z > 24) {
        sc.position.z -= totalScenerySpan;
      }
    }

    // Update 3D rain / nitro speed streaks
    if (this.rainLines && this.rainPositions) {
      const arr = this.rainPositions;
      const rainSpeed = moveZ * (this.nitroActive ? 1.85 : 1.15);
      for (let i = 0; i < RAIN_COUNT; i++) {
        const base = i * 6;
        arr[base + 2] += rainSpeed;
        arr[base + 5] += rainSpeed;
        arr[base + 1] -= dt * (this.nitroActive ? 1.5 : 8.5);
        arr[base + 4] -= dt * (this.nitroActive ? 1.5 : 8.5);
        if (arr[base + 2] > 14 || arr[base + 1] < 0.1) {
          this.resetRainDrop(arr, i, -110 - Math.random() * 35);
        }
      }
      this.rainLines.geometry.attributes.position.needsUpdate = true;
      const rMat = this.rainLines.material as THREE.LineBasicMaterial;
      rMat.color.setHex(this.nitroActive ? 0x38bdf8 : 0xbae6fd);
      rMat.opacity = this.nitroActive ? 0.62 : 0.28 + Math.sin(elapsedSec * 2) * 0.04;
    }
  }

  private updateGantry(dt: number): void {
    if (!this.gantry) return;
    this.gantry.root.position.z += this.speed * dt;

    // Distance-adaptive readability scale: boost sign size up to 1.65x when far down the highway,
    // easing smoothly back to 1.0x as the player nears the portal so it fits cleanly between the pillars.
    const distAhead = Math.max(0, -this.gantry.root.position.z);
    const farT = Math.min(1, Math.max(0, (distAhead - 28) / 140));
    const signScale = 1 + farT * 0.65;
    this.gantry.signsGroup.scale.set(signScale, signScale, 1);

    // Highlight active player lane on road mat as player approaches gantry
    if (!this.gantry.resolved) {
      const playerLane = this.playerX < -2.1 ? 0 : this.playerX > 2.1 ? 2 : 1;
      for (let i = 0; i < 3; i++) {
        this.gantry.laneMats[i].opacity = i === playerLane ? 0.55 : 0.16;
      }
    }

    // Check gantry crossing
    if (!this.gantry.resolved && this.gantry.root.position.z >= -1.0) {
      this.gantry.resolved = true;
      const playerLane = this.playerX < -2.1 ? 0 : this.playerX > 2.1 ? 2 : 1;
      const isRight = playerLane === this.gantry.correctLane;
      const word = this.gantry.word;

      for (let i = 0; i < 3; i++) {
        const st =
          i === this.gantry.correctLane
            ? 'correct'
            : i === playerLane && !isRight
              ? 'wrong'
              : 'normal';
        drawGantrySignCanvas(this.gantry.signCanvases[i], i, this.gantry.choices[i], st);
        this.gantry.signTextures[i].needsUpdate = true;
        this.gantry.laneMats[i].color.setHex(
          st === 'correct' ? 0x4ade80 : st === 'wrong' ? 0xf43f5e : 0x38bdf8,
        );
      }

      if (word) this.recordVocabResult(word, isRight);

      if (isRight) {
        this.correctCount++;
        this.stageCorrect++;
        this.combo++;
        this.bestCombo = Math.max(this.bestCombo, this.combo);
        const mult = Math.min(5, 1 + Math.floor(this.combo / 2));
        const pts = Math.round(150 * mult * (this.nitroActive ? 1.5 : 1));
        this.score += pts;
        this.nitro = Math.min(100, this.nitro + 36);
        this.speed = Math.min(this.speed + 8, STAGE_THEMES[this.stageIndex % STAGE_THEMES.length].maxSpeed + 18);

        this.audio.gateCorrect(this.combo);
        this.spawnSparks(this.playerX, 1.1, 0, 28, 0x38bdf8);
        this.spawnSparks(this.playerX, 1.4, -0.5, 14, 0xfacc15);
        this.showFeedback(`✓ PERFEKT! +${pts} Pkt · +36% NITRO`, false);

        if (this.stageCorrect >= WORDS_PER_STAGE) {
          this.stageCorrect = 0;
          this.stageIndex++;
          const nextTheme = STAGE_THEMES[this.stageIndex % STAGE_THEMES.length];
          this.applyStageTheme(this.stageIndex);
          this.lives = Math.min(MAX_LIVES, this.lives + 1);
          this.score += 300;
          this.audio.stageUp();
          this.showBanner(`STAGE ${this.stageIndex + 1} · ${nextTheme.name} (+1 ♥)`);
        }
      } else {
        this.wrongCount++;
        this.combo = 0;
        this.speed = Math.max(26, this.speed * 0.7);
        this.audio.gateWrong();
        this.triggerShake(0.35, 0.35);
        this.spawnSparks(this.playerX, 1.0, 0, 24, 0xf43f5e);
        const rightTxt = this.gantry.choices[this.gantry.correctLane];
        this.showFeedback(`✕ FALSCH! Richtig: ${rightTxt}`, true);
        this.damagePlayer();
      }
    }

    // Once past camera, immediately recycle ahead with next vocabulary prompt!
    if (this.gantry.root.position.z > 18) {
      const nextDist = GANTRY_SPAWN_Z - Math.min(25, this.stageIndex * 4);
      this.prepareNextGantry(nextDist);
    }
  }

  private updateTraffic(dt: number, elapsedSec: number): void {
    // Spawn cadence scales gently with Stage
    this.trafficSpawnTimer -= dt;
    if (this.trafficSpawnTimer <= 0) {
      this.spawnTrafficCar();
      const baseInterval = Math.max(0.72, 1.45 - this.stageIndex * 0.12);
      this.trafficSpawnTimer = baseInterval + Math.random() * 0.55;
    }

    for (const car of this.trafficPool) {
      if (!car.active) continue;

      if (car.rammed) {
        car.root.position.x += car.ramVx * dt;
        car.root.position.y += 4.5 * dt;
        car.root.position.z += (this.speed - car.speed * 0.4) * dt;
        car.root.rotation.y += car.ramSpin * dt;
        car.root.rotation.z += car.ramSpin * 0.6 * dt;
        if (car.root.position.z > 24 || Math.abs(car.root.position.x) > 22) {
          car.active = false;
          car.root.visible = false;
        }
        continue;
      }

      const relZ = (this.speed - car.speed) * dt;
      car.root.position.z += relZ;

      for (const w of car.wheels) {
        w.rotation.x -= dt * car.speed * 1.4;
      }

      // Flashing Police Cruiser Lightbar
      if (car.isPolice && car.sirenL && car.sirenR) {
        const flash = Math.floor(elapsedSec * 10) % 2 === 0;
        (car.sirenL.material as THREE.MeshStandardMaterial).emissiveIntensity = flash ? 5.2 : 0.3;
        (car.sirenR.material as THREE.MeshStandardMaterial).emissiveIntensity = flash ? 0.3 : 5.2;
      }

      const dx = Math.abs(car.root.position.x - this.playerX);
      const dz = Math.abs(car.root.position.z);

      // Collision Check (bounding box of GT-R vs Traffic)
      if (dx < 1.82 && dz < 3.95) {
        if (this.nitroActive) {
          // NITRO RAM! Knock rival traffic flying with fireworks!
          car.rammed = true;
          car.ramVx = (car.root.position.x >= this.playerX ? 1 : -1) * 18;
          car.ramSpin = (car.ramVx > 0 ? -1 : 1) * 7;
          this.score += 75;
          this.audio.ramSmash();
          this.triggerShake(0.24, 0.25);
          this.spawnSparks(car.root.position.x, 0.9, car.root.position.z, 26, 0x38bdf8);
          this.spawnSparks(car.root.position.x, 1.0, car.root.position.z, 12, 0xf97316);
          this.showFeedback('⚡ NITRO-RAM! +75 Pkt', false);
        } else if (this.invulnTimer <= 0) {
          // Crash!
          car.rammed = true;
          car.ramVx = (car.root.position.x >= this.playerX ? 1 : -1) * 12;
          car.ramSpin = 4.5;
          this.invulnTimer = 1.65;
          this.combo = 0;
          this.speed = Math.max(22, this.speed * 0.56);
          this.audio.crash();
          this.triggerShake(0.42, 0.45);
          this.spawnSparks(this.playerX, 0.85, -1.2, 30, 0xf97316);
          this.showFeedback('💥 KOLLISION! −1 ♥', true);
          this.damagePlayer();
        }
      } else if (!car.nearMissed && car.root.position.z > 0.6 && car.root.position.z < 4.8 && dx < 2.95) {
        // Near-Miss High-Speed Overtake Bonus!
        car.nearMissed = true;
        this.nearMissCount++;
        const bonus = 45 + this.stageIndex * 10;
        this.score += bonus;
        this.nitro = Math.min(100, this.nitro + 14);
        this.audio.nearMiss();
        this.spawnSparks((this.playerX + car.root.position.x) * 0.5, 0.7, 0.4, 8, 0xfacc15);
        this.showFeedback(`🔥 NEAR MISS! +${bonus} · +14% NITRO`, false);
      }

      if (car.root.position.z > 20) {
        car.active = false;
        car.root.visible = false;
      }
    }
  }

  private spawnTrafficCar(): void {
    const slot = this.trafficPool.find(c => !c.active);
    if (!slot) return;

    const spawnZ = -165 - Math.random() * 25;

    // Keep gantry portal entrance completely fair and unobstructed!
    if (this.gantry && Math.abs(spawnZ - this.gantry.root.position.z) < 30) {
      return;
    }

    // Check which lanes are occupied near spawnZ so we NEVER form an impassable 3-lane wall
    const blockedLanes = new Set<number>();
    for (const c of this.trafficPool) {
      if (c.active && !c.rammed && Math.abs(c.root.position.z - spawnZ) < 28) {
        blockedLanes.add(c.lane);
      }
    }
    if (blockedLanes.size >= 2) return;

    const freeLanes = [0, 1, 2].filter(l => !blockedLanes.has(l));
    const lane = freeLanes[Math.floor(Math.random() * freeLanes.length)];

    slot.active = true;
    slot.lane = lane;
    slot.speed = 18 + Math.random() * 11 + this.stageIndex * 1.6;
    slot.nearMissed = false;
    slot.rammed = false;
    slot.ramVx = 0;
    slot.ramSpin = 0;
    slot.root.position.set(LANE_X[lane], 0, spawnZ);
    slot.root.rotation.set(0, 0, 0);
    slot.root.visible = true;
  }

  private updateSparks(dt: number): void {
    if (!this.sparkMesh) return;
    let dirty = false;
    for (let i = 0; i < this.sparks.length; i++) {
      const s = this.sparks[i];
      if (!s.active) continue;
      dirty = true;
      s.life += dt;
      if (s.life >= s.maxLife) {
        s.active = false;
        this.tmpScale.set(0, 0, 0);
        this.tmpMatrix.compose(this.tmpPos.set(0, -100, 0), this.tmpQuat, this.tmpScale);
        this.sparkMesh.setMatrixAt(i, this.tmpMatrix);
        continue;
      }
      s.vy -= 22 * dt;
      s.x += s.vx * dt;
      s.y = Math.max(0.08, s.y + s.vy * dt);
      s.z += s.vz * dt;
      const t = 1 - s.life / s.maxLife;
      this.tmpScale.set(t, t, t * 1.4);
      this.tmpPos.set(s.x, s.y, s.z);
      this.tmpMatrix.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
      this.sparkMesh.setMatrixAt(i, this.tmpMatrix);
      this.sparkMesh.setColorAt(i, s.color);
    }
    if (dirty) {
      this.sparkMesh.instanceMatrix.needsUpdate = true;
      if (this.sparkMesh.instanceColor) this.sparkMesh.instanceColor.needsUpdate = true;
    }
  }

  private damagePlayer(): void {
    this.lives = Math.max(0, this.lives - 1);
    this.syncHud();
    if (this.lives <= 0) {
      this.audio.updateEngine(0.1, 0, false, false);
      if (!this.lcUsed) {
        this.openLastChance();
      } else {
        this.finishRun();
      }
    }
  }

  /* ---------- Last Chance ("Letzte Chance") Pit-Stop Revival ---------- */
  private openLastChance(): void {
    this.phase = 'lastchance';
    this.lcUsed = true;
    this.lcIdx = 0;
    this.lcWords = [];
    const pool = [...this.words].sort(() => Math.random() - 0.5);
    for (let i = 0; i < 3; i++) {
      this.lcWords.push(pool[i % pool.length]);
    }
    this.lastChanceEl.hidden = false;
    this.renderLastChanceWord();
  }

  private renderLastChanceWord(): void {
    const w = this.lcWords[this.lcIdx];
    this.lcProgressEl.textContent = `Boxenstopp-Wort ${this.lcIdx + 1} von 3`;
    this.lcWordEl.textContent = w.german;
    this.lcHintEl.textContent = 'Übersetze 3 Wörter ins Englische für einen sofortigen Boxenstopp (+3 ♥)!';
    this.lcInputEl.value = '';
    setTimeout(() => this.lcInputEl.focus(), 40);
  }

  private normalizeAnswer(raw: string): string {
    return raw
      .trim()
      .toLowerCase()
      .replace(/[.,!?;:'"()[\]]/g, '')
      .replace(/\s+/g, ' ');
  }

  private matchesExpected(input: string, expected: string): boolean {
    const cleanIn = this.normalizeAnswer(input);
    if (!cleanIn) return false;
    const variants = expected
      .split(/[/,;]|(?:\s*=\s*)/)
      .map(v => this.normalizeAnswer(v.replace(/\([^)]*\)/g, '')))
      .filter(Boolean);
    const fullClean = this.normalizeAnswer(expected.replace(/\([^)]*\)/g, ''));
    if (cleanIn === fullClean) return true;
    return variants.some(v => v === cleanIn);
  }

  private submitLastChance(): void {
    const w = this.lcWords[this.lcIdx];
    const ok = this.matchesExpected(this.lcInputEl.value, w.english);
    this.recordVocabResult(w, ok);
    if (ok) {
      this.audio.gateCorrect(this.lcIdx + 2);
      this.lcIdx++;
      if (this.lcIdx >= 3) {
        this.lives = 3;
        this.nitro = 100;
        this.invulnTimer = 2.0;
        this.lastChanceEl.hidden = true;
        this.phase = 'playing';
        this.lastFrameTs = performance.now();
        this.showBanner('🔧 BOXENSTOPP ERFOLGREICH! +3 ♥ · NITRO VOLL');
        this.syncHud();
        return;
      }
      this.renderLastChanceWord();
    } else {
      this.audio.gateWrong();
      this.lcHintEl.textContent = `Richtige Übersetzung wäre gewesen: „${w.english}“`;
      setTimeout(() => {
        this.lastChanceEl.hidden = true;
        this.finishRun();
      }, 1350);
    }
  }

  private finishRun(): void {
    this.phase = 'over';
    this.nitroActive = false;
    this.audio.updateEngine(0.1, 0, false, false);
    if (typeof window.saveNfsHighscore === 'function') {
      window.saveNfsHighscore(this.playerName, this.score);
    }
    const km = (this.distanceMeters / 1000).toFixed(1).replace('.', ',');
    this.overStatsEl.textContent =
      `Punkte: ${this.score.toLocaleString('de-DE')} ✦ · Stage ${this.stageIndex + 1} · ` +
      `✓ ${this.correctCount} / ✕ ${this.wrongCount} Vokabeln · ` +
      `Near Misses: ${this.nearMissCount} · Distanz: ${km} km · Max-Combo: ${this.bestCombo}×`;
    this.overEl.hidden = false;
  }

  /* ---------- HUD Synchronization ---------- */
  private syncHud(kmh = Math.round(this.speed * 4.35), rpmNorm = 0.5): void {
    const theme = STAGE_THEMES[this.stageIndex % STAGE_THEMES.length];
    this.hudStageEl.textContent = `STG ${this.stageIndex + 1} · ${this.stageCorrect}/${WORDS_PER_STAGE}`;
    this.hudLivesEl.textContent = `♥ ${this.lives}/${MAX_LIVES}`;
    this.hudLivesEl.classList.toggle('is-low', this.lives <= 1);
    const mult = Math.min(5, 1 + Math.floor(this.combo / 2));
    this.hudComboEl.textContent = this.combo > 0 ? `COMBO ${this.combo} (×${mult})` : theme.name;
    this.hudComboEl.classList.toggle('is-hot', this.combo >= 3);
    this.hudSpeedEl.textContent = `${kmh} KM/H`;
    this.hudSpeedEl.classList.toggle('is-nitro', this.nitroActive);
    this.hudScoreEl.textContent = this.score.toLocaleString('de-DE');

    const nitroPct = Math.round(this.nitro);
    this.nitroFillEl.style.width = `${nitroPct}%`;
    this.nitroFillEl.classList.toggle('is-active', this.nitroActive);
    this.nitroFillEl.classList.toggle('is-ready', !this.nitroActive && nitroPct >= 16);
    this.nitroValEl.textContent = this.nitroActive
      ? '⚡ NITRO AKTIV!'
      : nitroPct >= 16
        ? `${nitroPct}% [SPACE]`
        : `${nitroPct}%`;

    this.rpmFillEl.style.width = `${Math.round(Math.min(100, rpmNorm * 100))}%`;
    this.gearValEl.textContent = `G${this.currentGear}`;

    const km = (this.distanceMeters / 1000).toFixed(1).replace('.', ',');
    this.statusLineEl.textContent =
      `[A/D] oder [←/→] Lenken · [1/2/3] Spur · [SPACE] Nitro-Boost · [S] Bremse · [C] Kamera · ${km} km`;
  }
}

function bootNfsGame(): void {
  const shell = document.getElementById('nfs-shell');
  if (!shell) return;
  const game = new MidnightTurbo3D();
  window.NfsGame = {
    open: (playerName: string) => game.open(playerName),
    close: () => game.close(),
  };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootNfsGame, { once: true });
} else {
  bootNfsGame();
}
