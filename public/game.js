"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const questionBubble = document.getElementById("question-bubble");
const question = document.getElementById("question");
const questionLabel = document.getElementById("question-label");
const questionNumber = document.getElementById("question-number");
const runCorrect = document.getElementById("run-correct");
const runWrong = document.getElementById("run-wrong");
const scoreText = document.getElementById("score");
const worldNumber = document.getElementById("world-number");
const worldName = document.getElementById("world-name");
const livesText = document.getElementById("lives");
const toast = document.getElementById("result-toast");
const levelToast = document.getElementById("level-toast");
const message = document.getElementById("message");
const messageIcon = document.getElementById("message-icon");
const messageTitle = document.getElementById("message-title");
const messageText = document.getElementById("message-text");
const restartButton = document.getElementById("restart-button");
const dungeonBackButton = document.getElementById("dungeon-back-button");
const bossBackButton = document.getElementById("boss-back-button");
const lastChance = document.getElementById("last-chance");
const lastChanceForm = document.getElementById("last-chance-form");
const lastChanceCount = document.getElementById("last-chance-count");
const lastChanceWord = document.getElementById("last-chance-word");
const lastChanceAnswer = document.getElementById("last-chance-answer");
const lastChanceStatus = document.getElementById("last-chance-status");
const orientationPrompt = document.getElementById("orientation-prompt");
const orientationDescription = document.getElementById("orientation-description");
const coarseTouch = window.matchMedia("(pointer: coarse)");
const portraitTouch = window.matchMedia("(orientation: portrait) and (pointer: coarse)");
let orientationPaused = false;

const LOGICAL_W = 1000;
const LOGICAL_H = 490;
let renderScale = 2;
function syncCanvasResolution() {
  const dpr = window.devicePixelRatio || 1;
  const targetScale = Math.min(3, Math.max(2, dpr * 1.25));
  const w = Math.round(LOGICAL_W * targetScale);
  const h = Math.round(LOGICAL_H * targetScale);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  renderScale = targetScale;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
}
syncCanvasResolution();
window.addEventListener("resize", syncCanvasResolution);
document.addEventListener("fullscreenchange", syncCanvasResolution);
document.addEventListener("webkitfullscreenchange", syncCanvasResolution);

const DUNGEON_SPRITES = {};
const DUNGEON_TEXTURES = { stonePattern: null };
let DUNGEON_HERO_RIG = null;
window.DUNGEON_SPRITES = DUNGEON_SPRITES;
window.DUNGEON_TEXTURES = DUNGEON_TEXTURES;

function buildHeroRig(fullCanvas) {
  const w = fullCanvas.width;
  const h = fullCanvas.height;
  if (!w || !h) return null;

  // 1. Extract outer flowing crimson scarf tail for live multi-slice cloth animation
  const scarf = document.createElement("canvas");
  scarf.width = w;
  scarf.height = h;
  const sg = scarf.getContext("2d");
  sg.save();
  sg.beginPath();
  sg.moveTo(0.10 * w, 0.11 * h);
  sg.lineTo(0.455 * w, 0.21 * h);
  sg.lineTo(0.415 * w, 0.278 * h);
  sg.lineTo(0.365 * w, 0.368 * h);
  sg.lineTo(0.10 * w, 0.385 * h);
  sg.closePath();
  sg.clip();
  sg.drawImage(fullCanvas, 0, 0);
  sg.restore();

  // 2. Extract Upper Body (head, hair, scarf collar, tunic, arms, pouch, sword) cleanly above the tunic hem
  const torso = document.createElement("canvas");
  torso.width = w;
  torso.height = h;
  const tg = torso.getContext("2d");
  tg.save();
  tg.beginPath();
  tg.moveTo(0, 0);
  tg.lineTo(w, 0);
  tg.lineTo(w, 0.548 * h);
  tg.lineTo(0.665 * w, 0.548 * h);
  tg.lineTo(0.618 * w, 0.556 * h);
  tg.lineTo(0.505 * w, 0.605 * h);
  tg.lineTo(0.482 * w, 0.565 * h);
  tg.lineTo(0.465 * w, 0.602 * h);
  tg.lineTo(0.415 * w, 0.605 * h);
  tg.lineTo(0.31 * w, 0.625 * h);
  tg.lineTo(0, 0.63 * h);
  tg.closePath();
  tg.clip();
  tg.drawImage(fullCanvas, 0, 0);
  tg.restore();
  // Remove outer scarf tail from torso (leaving slight overlap at collar seam)
  tg.save();
  tg.globalCompositeOperation = "destination-out";
  tg.beginPath();
  tg.moveTo(0.10 * w, 0.11 * h);
  tg.lineTo(0.435 * w, 0.215 * h);
  tg.lineTo(0.395 * w, 0.278 * h);
  tg.lineTo(0.352 * w, 0.365 * h);
  tg.lineTo(0.10 * w, 0.385 * h);
  tg.closePath();
  tg.fill();
  tg.restore();

  // 3. Extract Front Leg (brown thigh + buckled boot) with extended hip cap tucked behind tunic hem
  const hipX = 0.555 * w;
  const hipY = 0.578 * h;
  const frontLeg = document.createElement("canvas");
  frontLeg.width = w;
  frontLeg.height = h;
  const fg = frontLeg.getContext("2d");
  fg.save();
  // Rounded trouser hip socket tucked underneath the tunic hem to prevent gaps during ±45° rotation
  fg.fillStyle = "#62412b";
  fg.strokeStyle = "#1a1316";
  fg.lineWidth = Math.max(2, w * 0.008);
  fg.beginPath();
  fg.ellipse(hipX + 0.015 * w, hipY + 0.005 * h, 0.068 * w, 0.058 * h, 0.25, 0, Math.PI * 2);
  fg.fill();
  fg.stroke();
  fg.beginPath();
  fg.moveTo(0.498 * w, 0.545 * h);
  fg.lineTo(w, 0.545 * h);
  fg.lineTo(w, h);
  fg.lineTo(0.498 * w, h);
  fg.closePath();
  fg.clip();
  fg.drawImage(fullCanvas, 0, 0);
  fg.restore();

  // 4. Create depth-shaded Back Leg for clear 2.5D separation
  const backLeg = document.createElement("canvas");
  backLeg.width = w;
  backLeg.height = h;
  const bg = backLeg.getContext("2d");
  bg.drawImage(frontLeg, 0, 0);
  bg.globalCompositeOperation = "source-atop";
  bg.fillStyle = "rgba(18, 12, 24, 0.36)";
  bg.fillRect(0, 0, w, h);

  return { w, h, hipX, hipY, torso, scarf, frontLeg, backLeg };
}

function loadDungeonCutoutSprite(key, url, maxDim = 420, opts = {}) {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    try {
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const g = c.getContext("2d", { willReadFrequently: true });
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = "high";
      g.drawImage(img, 0, 0, w, h);
      const imgData = g.getImageData(0, 0, w, h);
      const d = imgData.data;

      // Sample 4 corners to auto-detect dark (#000) vs light (#fff) background
      const corners = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + (w - 1)) * 4];
      let bgR = 0, bgG = 0, bgB = 0;
      for (const ci of corners) {
        bgR += d[ci];
        bgG += d[ci + 1];
        bgB += d[ci + 2];
      }
      bgR /= 4; bgG /= 4; bgB /= 4;
      const bgLum = bgR * 0.299 + bgG * 0.587 + bgB * 0.114;
      const isLightBg = bgLum > 128;

      const visited = new Uint8Array(w * h);
      const removed = new Uint8Array(w * h);
      const queue = new Int32Array(w * h);
      let head = 0, tail = 0;

      const isBg = (idx) => {
        const p = idx * 4;
        const r = d[p], gr = d[p + 1], b = d[p + 2];
        const dist = Math.abs(r - bgR) + Math.abs(gr - bgG) + Math.abs(b - bgB);
        if (isLightBg) {
          const lum = r * 0.299 + gr * 0.587 + b * 0.114;
          const chroma = Math.max(r, gr, b) - Math.min(r, gr, b);
          return dist < 115 || (lum > 218 && chroma < 30);
        }
        const lum = r * 0.299 + gr * 0.587 + b * 0.114;
        const chroma = Math.max(r, gr, b) - Math.min(r, gr, b);
        return dist < 74 || (lum < 22 && chroma < 18);
      };

      const enqueue = (x, y) => {
        if (x < 0 || x >= w || y < 0 || y >= h) return;
        const idx = y * w + x;
        if (visited[idx]) return;
        visited[idx] = 1;
        if (isBg(idx)) {
          removed[idx] = 1;
          queue[tail++] = idx;
        }
      };

      if (opts.lumaAlpha) {
        for (let i = 0; i < w * h; i++) {
          const p = i * 4;
          const r = d[p], gr = d[p + 1], b = d[p + 2];
          const maxC = Math.max(r, gr, b);
          const a = Math.max(0, Math.min(255, Math.round((maxC - 12) * 2.15)));
          d[p + 3] = a;
          if (a > 0 && a < 255) {
            const boost = Math.min(2.0, 255 / Math.max(90, a));
            d[p] = Math.min(255, Math.round(r * boost));
            d[p + 1] = Math.min(255, Math.round(gr * boost));
            d[p + 2] = Math.min(255, Math.round(b * boost));
          }
        }
        g.putImageData(imgData, 0, 0);
      } else {
        for (let x = 0; x < w; x++) { enqueue(x, 0); enqueue(x, h - 1); }
        for (let y = 0; y < h; y++) { enqueue(0, y); enqueue(w - 1, y); }
        if (opts.punchTopHoles && !isLightBg) {
          const topLimit = Math.round(h * 0.24);
          for (let y = 2; y < topLimit; y++) {
            for (let x = 2; x < w - 2; x++) {
              const p = (y * w + x) * 4;
              if (d[p] < 12 && d[p + 1] < 12 && d[p + 2] < 12) enqueue(x, y);
            }
          }
        }
        if (opts.punchLightHoles && isLightBg) {
          for (let y = 2; y < h - 2; y++) {
            for (let x = 2; x < w - 2; x++) {
              const p = (y * w + x) * 4;
              const r = d[p], gr = d[p + 1], b = d[p + 2];
              const lum = r * 0.299 + gr * 0.587 + b * 0.114;
              const chroma = Math.max(r, gr, b) - Math.min(r, gr, b);
              if (lum > 234 && chroma < 18) enqueue(x, y);
            }
          }
        }

        while (head < tail) {
          const cur = queue[head++];
          const cx = cur % w;
          const cy = (cur - cx) / w;
          if (cx > 0) enqueue(cx - 1, cy);
          if (cx + 1 < w) enqueue(cx + 1, cy);
          if (cy > 0) enqueue(cx, cy - 1);
          if (cy + 1 < h) enqueue(cx, cy + 1);
        }

        for (let i = 0; i < w * h; i++) {
          if (removed[i]) d[i * 4 + 3] = 0;
        }

        // Soften 1px silhouette fringe and remove dark/light halo artifacts
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const idx = y * w + x;
            if (removed[idx]) continue;
            const adjRemoved = removed[idx - 1] + removed[idx + 1] + removed[idx - w] + removed[idx + w];
            if (adjRemoved > 0) {
              const p = idx * 4;
              const r = d[p], gr = d[p + 1], b = d[p + 2];
              const lum = r * 0.299 + gr * 0.587 + b * 0.114;
              const chroma = Math.max(r, gr, b) - Math.min(r, gr, b);
              if (isLightBg && lum > 175 && chroma < 48) {
                d[p + 3] = Math.round(d[p + 3] * (adjRemoved >= 2 ? 0.22 : 0.55));
              } else if (!isLightBg && lum < 52 && chroma < 32) {
                d[p + 3] = Math.round(d[p + 3] * (adjRemoved >= 2 ? 0.25 : 0.6));
              } else if (adjRemoved >= 3) {
                d[p + 3] = Math.round(d[p + 3] * 0.72);
              }
            }
          }
        }
        g.putImageData(imgData, 0, 0);
      }

      if (opts.onFullCanvas) opts.onFullCanvas(c);

      // Tight-crop to non-transparent bounding box for accurate floor grounding
      let minX = w, minY = h, maxX = -1, maxY = -1;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (d[(y * w + x) * 4 + 3] > 28) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX > minX && maxY > minY) {
        const pad = 2;
        const sx = Math.max(0, minX - pad);
        const sy = Math.max(0, minY - pad);
        const sw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
        const sh = Math.min(h - sy, maxY - minY + 1 + pad * 2);
        const cropped = document.createElement("canvas");
        cropped.width = sw;
        cropped.height = sh;
        cropped.getContext("2d").drawImage(c, sx, sy, sw, sh, 0, 0, sw, sh);
        DUNGEON_SPRITES[key] = cropped;
      } else {
        DUNGEON_SPRITES[key] = c;
      }
    } catch {
      DUNGEON_SPRITES[key] = img;
    }
  };
  img.src = url;
}

function loadDungeonTexture(key, url, maxDim = 1280, makePattern = false) {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    try {
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const g = c.getContext("2d");
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = "high";
      g.drawImage(img, 0, 0, w, h);
      DUNGEON_TEXTURES[key] = c;
      if (makePattern) {
        DUNGEON_TEXTURES.stonePattern = ctx.createPattern(c, "repeat");
      }
    } catch {
      DUNGEON_TEXTURES[key] = img;
    }
  };
  img.src = url;
}

loadDungeonCutoutSprite("heroRun", "./src/assets/images/dungeon_hero_run_1796496153891.jpg", 384, {
  onFullCanvas: (fullCanvas) => { DUNGEON_HERO_RIG = buildHeroRig(fullCanvas); }
});
loadDungeonCutoutSprite("heroJump", "./src/assets/images/dungeon_hero_jump_1796496154755.jpg", 384);
loadDungeonCutoutSprite("hound", "./src/assets/images/dungeon_sprite_hound_1796496155558.jpg", 340);
loadDungeonCutoutSprite("gargoyle", "./src/assets/images/dungeon_sprite_gargoyle_1796496156209.jpg", 520);
loadDungeonCutoutSprite("signUpper", "./src/assets/images/dungeon_sign_upper_1796497225402.jpg", 420, { punchTopHoles: true });
loadDungeonCutoutSprite("signLower", "./src/assets/images/dungeon_sign_lower_1796497225037.jpg", 420);
loadDungeonCutoutSprite("pillar", "./src/assets/images/dungeon_prop_pillar_1796497633010.jpg", 420);
loadDungeonCutoutSprite("boulder", "./src/assets/images/dungeon_trap_boulder_1796497633120.jpg", 280);
loadDungeonCutoutSprite("pendulum", "./src/assets/images/dungeon_trap_pendulum_1796497634307.jpg", 300, { punchTopHoles: true });
loadDungeonCutoutSprite("crusher", "./src/assets/images/dungeon_trap_crusher_1796497635262.jpg", 360);
loadDungeonCutoutSprite("portcullis", "./src/assets/images/dungeon_trap_portcullis_1796497636642.jpg", 360, { punchLightHoles: true });
loadDungeonCutoutSprite("fireball", "./src/assets/images/dungeon_fx_fireball_1796497637117.jpg", 256, { lumaAlpha: true });
loadDungeonTexture("cryptBg", "./src/assets/images/dungeon_bg_crypt_1796496152478.jpg", 1280, false);
loadDungeonTexture("stoneTile", "./src/assets/images/dungeon_stone_tile_1796496156305.jpg", 256, true);

const WORLD_FOG_THEMES = [
  { mist: [138, 174, 194], ground: [176, 198, 212], beam: "rgba(255, 206, 134, 0.11)", ember: "rgba(255, 196, 112, 0.55)", vig: "rgba(9, 10, 18, 0.56)", density: 1.0 },
  { mist: [242, 206, 152], ground: [247, 214, 158], beam: "rgba(255, 236, 178, 0.10)", ember: "rgba(255, 224, 160, 0.42)", vig: "rgba(62, 34, 14, 0.28)", density: 0.68 },
  { mist: [152, 204, 170], ground: [182, 224, 190], beam: "rgba(222, 255, 196, 0.11)", ember: "rgba(208, 252, 166, 0.48)", vig: "rgba(12, 28, 20, 0.44)", density: 0.88 },
  { mist: [112, 142, 214], ground: [148, 172, 236], beam: "rgba(154, 216, 255, 0.08)", ember: "rgba(196, 236, 255, 0.52)", vig: "rgba(8, 10, 26, 0.52)", density: 0.65 },
  { mist: [108, 196, 212], ground: [142, 218, 228], beam: "rgba(182, 248, 240, 0.11)", ember: "rgba(186, 246, 255, 0.46)", vig: "rgba(6, 24, 38, 0.48)", density: 0.85 },
  { mist: [236, 188, 136], ground: [244, 202, 148], beam: "rgba(255, 220, 150, 0.10)", ember: "rgba(255, 214, 138, 0.45)", vig: "rgba(48, 22, 16, 0.34)", density: 0.7 },
  { mist: [244, 206, 236], ground: [252, 226, 244], beam: "rgba(255, 244, 222, 0.11)", ember: "rgba(255, 234, 188, 0.5)", vig: "rgba(54, 30, 62, 0.22)", density: 0.62 },
  { mist: [206, 226, 232], ground: [228, 240, 238], beam: "rgba(255, 250, 226, 0.09)", ember: "rgba(246, 252, 255, 0.46)", vig: "rgba(18, 32, 34, 0.24)", density: 0.72 },
  { mist: [216, 172, 166], ground: [232, 192, 174], beam: "rgba(255, 212, 168, 0.09)", ember: "rgba(255, 218, 166, 0.38)", vig: "rgba(24, 18, 34, 0.34)", density: 0.6 },
  { mist: [198, 208, 206], ground: [216, 224, 218], beam: "rgba(246, 242, 222, 0.08)", ember: "rgba(232, 238, 234, 0.44)", vig: "rgba(26, 30, 34, 0.36)", density: 0.92 },
  { mist: [210, 178, 136], ground: [224, 192, 148], beam: "rgba(255, 224, 160, 0.11)", ember: "rgba(255, 224, 152, 0.48)", vig: "rgba(22, 14, 18, 0.48)", density: 0.78 },
  { mist: [176, 142, 222], ground: [196, 168, 236], beam: "rgba(186, 244, 222, 0.10)", ember: "rgba(196, 250, 226, 0.54)", vig: "rgba(16, 12, 34, 0.52)", density: 0.92 }
];

const FOG_PUFF_CACHE = new Map();
function getFogPuff(rgb) {
  const key = rgb.join(",");
  if (FOG_PUFF_CACHE.has(key)) return FOG_PUFF_CACHE.get(key);
  const c = document.createElement("canvas");
  c.width = 260;
  c.height = 140;
  const g = c.getContext("2d");
  const [r, gr, b] = rgb;
  const lobes = [
    [130, 74, 118, 56, 0.38],
    [82, 78, 76, 42, 0.3],
    [182, 76, 74, 42, 0.28],
    [126, 56, 68, 36, 0.24]
  ];
  for (const [cx, cy, rx, ry, alpha] of lobes) {
    g.save();
    g.translate(cx, cy);
    g.scale(1, ry / rx);
    const grad = g.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    grad.addColorStop(0, `rgba(${r},${gr},${b},${alpha})`);
    grad.addColorStop(0.5, `rgba(${r},${gr},${b},${(alpha * 0.46).toFixed(3)})`);
    grad.addColorStop(1, `rgba(${r},${gr},${b},0)`);
    g.fillStyle = grad;
    g.beginPath();
    g.arc(0, 0, rx, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  FOG_PUFF_CACHE.set(key, c);
  return c;
}

function drawVolumetricFog(camera, layer) {
  const theme = WORLD_FOG_THEMES[worldLevel] || WORLD_FOG_THEMES[0];
  const density = theme.density;
  ctx.save();
  if (layer === "far") {
    // Diagonal volumetric god-rays / light shafts
    const drift = ((camera * viewScale * 0.14 + animationTime * 11) % 320 + 320) % 320;
    ctx.globalCompositeOperation = "screen";
    for (let x = -drift - 220; x < LOGICAL_W + 260; x += 320) {
      const pulse = 0.72 + 0.28 * Math.sin(animationTime * 0.85 + x * 0.01);
      ctx.globalAlpha = pulse * (worldLevel === 0 ? 1.0 : 0.8);
      const beamGrad = ctx.createLinearGradient(x + 90, 0, x - 35, 380);
      beamGrad.addColorStop(0, theme.beam);
      beamGrad.addColorStop(0.65, theme.beam);
      beamGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(x + 60, -10);
      ctx.lineTo(x + 150, -10);
      ctx.lineTo(x + 48, 395);
      ctx.lineTo(x - 75, 395);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
    // Deep distance atmospheric mist bank
    const farPuff = getFogPuff(theme.mist);
    const farShift = ((camera * viewScale * 0.22 + animationTime * 16) % 340 + 340) % 340;
    ctx.globalAlpha = 0.42 * density;
    for (let i = 0; i < 5; i++) {
      const px = i * 340 - farShift - 180;
      const py = 195 + Math.sin(animationTime * 0.6 + i * 1.9) * 14;
      ctx.drawImage(farPuff, px, py, 440, 190);
    }
  } else if (layer === "mid") {
    // Rolling mid-depth dungeon mist between background arches and gameplay track
    const midPuff = getFogPuff(theme.mist);
    const midShift = ((camera * viewScale * 0.42 + animationTime * 26) % 300 + 300) % 300;
    ctx.globalAlpha = 0.52 * density;
    for (let i = 0; i < 6; i++) {
      const px = i * 300 - midShift - 200;
      const py = 268 + Math.cos(animationTime * 0.8 + i * 2.1) * 12;
      ctx.drawImage(midPuff, px, py, 420, 175);
    }
    const lowHaze = ctx.createLinearGradient(0, 275, 0, 445);
    const [r, g, b] = theme.ground;
    lowHaze.addColorStop(0, `rgba(${r},${g},${b},0)`);
    lowHaze.addColorStop(0.7, `rgba(${r},${g},${b},${(0.16 * density).toFixed(3)})`);
    lowHaze.addColorStop(1, `rgba(${r},${g},${b},${(0.24 * density).toFixed(3)})`);
    ctx.globalAlpha = 1;
    ctx.fillStyle = lowHaze;
    ctx.fillRect(0, 275, LOGICAL_W, 170);
  } else if (layer === "near") {
    // Low foreground ground mist tendrils drifting across the runner's boots
    const nearPuff = getFogPuff(theme.ground);
    const nearShift = ((camera * viewScale * 1.08 + animationTime * 44) % 360 + 360) % 360;
    ctx.globalAlpha = 0.46 * density;
    for (let i = 0; i < 5; i++) {
      const px = i * 360 - nearShift - 200;
      const py = 360 + Math.sin(animationTime * 1.1 + i * 1.7) * 10;
      ctx.drawImage(nearPuff, px, py, 460, 155);
    }
    // World 0 2.5D foreground passing vault-rib silhouettes & hanging chains for depth parallax
    if (worldLevel === 0) {
      const fgShift = ((camera * viewScale * 1.24) % 680 + 680) % 680;
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = "#0b0a12";
      for (let x = -fgShift; x < LOGICAL_W + 220; x += 680) {
        // Upper foreground arch bracket / stalactite overhang
        ctx.beginPath();
        ctx.moveTo(x - 35, 0);
        ctx.lineTo(x + 95, 0);
        ctx.quadraticCurveTo(x + 36, 48, x + 6, 98);
        ctx.lineTo(x - 35, 76);
        ctx.closePath();
        ctx.fill();
        // Foreground swaying iron chain silhouette
        const sway = Math.sin(animationTime * 1.6 + x * 0.02) * 5;
        ctx.strokeStyle = "rgba(10, 9, 16, 0.58)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x + 340, 0);
        ctx.quadraticCurveTo(x + 340 + sway, 46, x + 340 + sway * 1.5, 92);
        ctx.stroke();
      }
    }
    // Cinematic soft 2.5D depth vignette keeping the action lane bright and clear
    ctx.globalAlpha = 1;
    const vig = ctx.createRadialGradient(LOGICAL_W * 0.5, LOGICAL_H * 0.48, LOGICAL_W * 0.28, LOGICAL_W * 0.5, LOGICAL_H * 0.5, LOGICAL_W * 0.66);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(0.72, "rgba(0,0,0,0)");
    vig.addColorStop(1, theme.vig);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
  }
  ctx.restore();
}
window.drawDungeonVolumetricFog = drawVolumetricFog;

const ground = 392;
const upperGap = 132;
const segmentWidth = 1500;
const decisionOffset = 850;
const trapOffset = 1060;
const threeChoiceRampStart = 160;
const threeChoiceBridgeStart = 390;
const threeChoiceDecisionOffset = 980;
const pitWidth = 180;
const baseSpeed = 205;
const pointsPerLevel = 1000;
const lifeUnitsPerHeart = 10;
const maxLifeQuarters = 5 * lifeUnitsPerHeart;
const slowdownDuration = 4;
const slowdownFactor = 0.65;
const endlessAcceleration = 1;
const maxLastChances = 3;
const rescueQuestionsRequired = 3;
let speed = baseSpeed;
let slowdownRemaining = 0;
const gravity = 1700;
const viewScale = 0.78;
const viewOffsetY = 86;
const floorOffsets = [0, -65, 0, -80, -15, -90, -10, -70];
const player = { x: 110, y: ground - 58, width: 35, height: 58, vy: 0, grounded: true, scaleX: 1, scaleY: 1, stepTimer: 0 };
const controls = { jump: false, down: false, left: false, right: false, shoot: false };
let fxParticles = [];
let comicPopups = [];
let segments = [];
let nextSegmentNumber = 0;
let lastWordId = null;
let recentWordIds = [];
let playerName = "";
let index = 0;
let lifeQuarters = 3 * lifeUnitsPerHeart;
let score = 0;
let correctCount = 0;
let state = "menu";
let fallingSegment = null;
let impactStarted = 0;
let impactY = 0;
let impactHazard = "";
let respawnStarted = 0;
let animationTime = 0;
let toastTime = 0;
let levelToastTime = 0;
let lastTime = 0;
let worldLevel = 0;
let levelStartScore = 0;
let speedStartScore = 0;
let speedEndScore = pointsPerLevel;
let defeatedBosses = [];
let endlessElapsed = 0;
let endlessStartSpeed = baseSpeed;
let lastChancesRemaining = maxLastChances;
let rescueCorrectCount = 0;
let rescueWord = null;
let rescueBossQuestionAnswered = false;

const levels = [
  { name: "Der versunkene Dungeon" },
  { name: "Wüste & Oasen" },
  { name: "Dschungel & Tiger" },
  { name: "Weltraum & Sterne" },
  { name: "Unterwasserwelt" },
  { name: "Orientalischer Basar" },
  { name: "Einhornland" },
  { name: "Bayerische Berge" },
  { name: "New York" },
  { name: "London" },
  { name: "Die magische Bibliothek" },
  { name: "Das Reich der Zauberei" }
];
function speedForScore(points) {
  if (defeatedBosses[levels.length - 1]) return endlessStartSpeed + endlessAcceleration * endlessElapsed;
  const progress = Math.max(0, Math.min(1, (points - speedStartScore) / (speedEndScore - speedStartScore)));
  return baseSpeed * (1 + progress);
}

function resetSpeed() {
  speedStartScore = score;
  const levelEndScore = levelStartScore + pointsPerLevel;
  speedEndScore = score < levelEndScore ? levelEndScore : score + pointsPerLevel;
  slowdownRemaining = 0;
  speed = baseSpeed;
}

function movementFactor() {
  return 1 - (1 - slowdownFactor) * slowdownRemaining / slowdownDuration;
}

function loseLife() {
  lifeQuarters = Math.max(0, lifeQuarters - lifeUnitsPerHeart);
  slowdownRemaining = slowdownDuration;
  speed = speedForScore(score) * movementFactor();
}

function resetControls() {
  for (const control of Object.keys(controls)) controls[control] = false;
}

function updateOrientation() {
  const paused = state !== "menu" && state !== "gameover" && coarseTouch.matches &&
    (state === "lastChance" ? !portraitTouch.matches : portraitTouch.matches);
  if (paused) {
    orientationDescription.textContent = state === "lastChance"
      ? "Drehe dein Gerät für die letzte Chance ins Hochformat. Falls nötig, schalte die Drehsperre aus."
      : "Drehe dein Gerät ins Querformat. Das Spiel pausiert, bis du weiterspielen kannst. Falls nötig, schalte die Drehsperre aus.";
  }
  if (paused === orientationPaused) return;
  orientationPaused = paused;
  orientationPrompt.hidden = !paused;
  if (paused) {
    resetControls();
    orientationPrompt.focus({ preventScroll: true });
  } else if (state === "lastChance") {
    if (coarseTouch.matches) lastChance.focus({ preventScroll: true });
    else lastChanceAnswer.focus({ preventScroll: true });
  } else if (state === "bossIntro") {
    bossStartButton.focus({ preventScroll: true });
  } else if (state !== "menu" && state !== "gameover") {
    canvas.focus({ preventScroll: true });
  }
}

if (portraitTouch.addEventListener) portraitTouch.addEventListener("change", updateOrientation);
else portraitTouch.addListener(updateOrientation);
if (coarseTouch.addEventListener) coarseTouch.addEventListener("change", updateOrientation);
else coarseTouch.addListener(updateOrientation);
orientationPrompt.addEventListener("keydown", event => {
  if (event.key === "Tab") event.preventDefault();
});

function enterLevel(level) {
  worldLevel = level;
  levelStartScore = score;
  resetSpeed();
  levelToast.textContent = `✦ LEVEL ${level + 1} · ${levels[level].name} ✦`;
  levelToast.hidden = false;
  levelToastTime = 4;
  playSound("level");
}

function floorAt(x) {
  const section = Math.max(0, Math.floor(x / segmentWidth));
  const previous = floorOffsets[Math.max(0, section - 1) % floorOffsets.length];
  const current = floorOffsets[section % floorOffsets.length];
  const progress = Math.max(0, Math.min(1, (x - section * segmentWidth - 30) / 370));
  return ground + previous + (current - previous) * progress;
}

function bridgeHeight(segment) {
  return floorAt(segment.base + 700) - upperGap;
}

function threeChoiceProbability(level) {
  return Math.min(0.95, 0.12 + level * 0.08);
}

function threeChoiceRampSegmentAt(x) {
  return segments.find(segment =>
    segment.answers.length === 3 &&
    x >= segment.base + threeChoiceRampStart &&
    x <= segment.base + threeChoiceBridgeStart
  ) || null;
}

function threeChoiceRampY(segment, x) {
  const startX = segment.base + threeChoiceRampStart;
  const endX = segment.base + threeChoiceBridgeStart;
  const t = Math.max(0, Math.min(1, (x - startX) / (endX - startX)));
  const startY = floorAt(startX);
  const endY = bridgeHeight(segment);
  return startY + (endY - startY) * t;
}

function nextWord() {
  const lowLife = lifeQuarters <= 2 * lifeUnitsPerHeart;
  const categories = [
    { weight: lowLife ? 65 : 70, words: [] },
    { weight: lowLife ? 25 : 30, words: [] },
    { weight: lowLife ? 10 : 0, words: [] }
  ];
  const categoryIndex = { nochNicht: 0, soLala: 1, sicher: 2 };
  const words = wordsForPlayer(playerName);
  const cooldown = Math.min(5, words.length - 1);
  const recent = new Set(cooldown > 0 ? recentWordIds.slice(-cooldown) : []);
  for (const word of words) {
    const category = categories[categoryIndex[wordCategory(word)]];
    if (!recent.has(word.id)) category.words.push(word);
  }
  let available = categories.filter(category => category.words.length && category.weight > 0);
  if (!available.length) {
    categories[2].weight = 1;
    available = [categories[2]];
  }
  let choice = Math.random() * available.reduce((sum, category) =>
    sum + category.weight * Math.min(1, category.words.length / 3), 0);
  let selected = available[available.length - 1];
  for (const category of available) {
    choice -= category.weight * Math.min(1, category.words.length / 3);
    if (choice < 0) { selected = category; break; }
  }
  const word = selected.words[Math.floor(Math.random() * selected.words.length)];
  lastWordId = word.id;
  recentWordIds.push(word.id);
  if (recentWordIds.length > 5) recentWordIds.shift();
  return word;
}

function makeSegment(number) {
  const word = nextWord();
  const distinctAlternatives = key => {
    const seen = new Set([word[key].trim().toLocaleLowerCase()]);
    return appData.words.filter(item => {
      const answer = item[key].trim().toLocaleLowerCase();
      if (seen.has(answer)) return false;
      seen.add(answer);
      return true;
    });
  };
  const germanAlternatives = distinctAlternatives("german");
  const englishAlternatives = distinctAlternatives("english");
  const wantsThree = number > 0 && englishAlternatives.length >= 2 && Math.random() < threeChoiceProbability(worldLevel);
  const englishQuestion = germanAlternatives.length > 0 && (!wantsThree || germanAlternatives.length >= 2) && Math.random() < 0.5;
  const alternatives = (englishQuestion ? germanAlternatives : englishAlternatives).slice();
  const answerKey = englishQuestion ? "german" : "english";
  const correctAnswer = word[answerKey];
  for (let i = alternatives.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [alternatives[i], alternatives[j]] = [alternatives[j], alternatives[i]];
  }
  const answers = [correctAnswer, ...alternatives.slice(0, wantsThree ? 2 : 1).map(item => item[answerKey])];
  for (let i = answers.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [answers[i], answers[j]] = [answers[j], answers[i]];
  }
  return {
    number,
    base: number * segmentWidth,
    word,
    prompt: englishQuestion ? word.english : word.german,
    answerLanguage: englishQuestion ? "Deutsche" : "Englische",
    correctAnswer,
    answers,
    upperHazard: ["bridge", "dog", "pendulum", "ceiling", "sand", "lightning"][number % 6],
    lowerHazard: ["trapdoor", "boulder", "flame", "net", "wave", "vortex"][number % 6],
    choice: null,
    correct: false,
    resolved: false,
    choiceTime: null,
    activatedAt: null
  };
}

function pointsForAnswer(word, answerCount) {
  const points = { nochNicht: 100, soLala: 50, sicher: 10 }[wordCategory(word)];
  return points * (answerCount === 3 ? 2 : 1);
}

function segmentHazard(segment) {
  return segment.choice === 2 ? "lightning" : segment.choice === 0 ? segment.upperHazard : segment.lowerHazard;
}

function ensureSegments() {
  const camera = Math.max(0, player.x - 330);
  segments = segments.filter(segment => segment.base + segmentWidth >= camera);
  while (nextSegmentNumber <= index) {
    segments.push(makeSegment(nextSegmentNumber));
    nextSegmentNumber++;
  }
}

function activeSegment() {
  return segments.find(segment => segment.number === index);
}

function updateHud() {
  const level = worldLevel;
  worldNumber.textContent = `LEVEL ${String(level + 1).padStart(2, "0")}`;
  worldName.textContent = levels[level].name;
  runCorrect.textContent = correctCount;
  runWrong.textContent = index - correctCount;
  scoreText.textContent = score;
  const fullLives = Math.floor(lifeQuarters / lifeUnitsPerHeart);
  const tenths = lifeQuarters % lifeUnitsPerHeart;
  livesText.textContent = tenths === 0 ? `♥ ${fullLives}` : `♥ ${fullLives},${tenths}`;
  livesText.setAttribute("aria-label", `${(lifeQuarters / lifeUnitsPerHeart).toLocaleString("de-DE")} Leben`);
  const currentQuestion = boss.active ? boss.question : activeSegment();
  if (!boss.active) {
    runInstructions.hidden = currentQuestion.answers.length === 3;
    runThreeInstructions.hidden = currentQuestion.answers.length !== 3;
  }
  question.textContent = currentQuestion.prompt;
  questionLabel.textContent = `ÜBERSETZE INS ${currentQuestion.answerLanguage.toLocaleUpperCase()}`;
  questionNumber.textContent = `#${index + 1}`;
}

function showQuestion() {
  const segment = boss.active ? boss.question : activeSegment();
  questionBubble.hidden = false;
  if (segment.answerLanguage === "Deutsche") speakEnglish(segment.word.english);
}

function startGame(run) {
  playerName = run.name;
  segments = [];
  nextSegmentNumber = run.index;
  lastWordId = run.lastWordId;
  recentWordIds = lastWordId === null ? [] : [lastWordId];
  index = run.index;
  lifeQuarters = run.lifeQuarters;
  score = run.score;
  worldLevel = 0;
  levelStartScore = 0;
  defeatedBosses = levels.map(() => false);
  endlessElapsed = 0;
  endlessStartSpeed = baseSpeed;
  lastChancesRemaining = maxLastChances;
  rescueCorrectCount = 0;
  rescueWord = null;
  lastChance.hidden = true;
  setMusicMode("normal");
  resetSpeed();
  resetBoss();
  correctCount = run.correctCount;
  state = "running";
  document.body.classList.add("playing");
  fallingSegment = null;
  impactStarted = 0;
  impactHazard = "";
  respawnStarted = 0;
  player.x = index * segmentWidth + 110;
  player.y = floorAt(player.x + player.width / 2) - player.height;
  player.vy = 0;
  player.grounded = true;
  player.scaleX = 1;
  player.scaleY = 1;
  player.stepTimer = 0;
  fxParticles = [];
  comicPopups = [];
  syncCanvasResolution();
  resetControls();
  toast.hidden = true;
  toastTime = 0;
  levelToast.hidden = true;
  levelToastTime = 0;
  message.hidden = true;
  ensureSegments();
  updateHud();
  showQuestion();
  draw();
  updateOrientation();
}

function spawnDungeonParticles(x, y, count, palette, speedRange = 140, sizeRange = 5, worldSpace = true) {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = (0.35 + Math.random() * 0.85) * speedRange;
    fxParticles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 45,
      r: sizeRange * (0.6 + Math.random() * 0.7),
      life: 0.4 + Math.random() * 0.35,
      maxLife: 0.75,
      color: palette[i % palette.length],
      worldSpace
    });
  }
}

function spawnComicPopup(x, y, text, color = "#ffe478", worldSpace = true) {
  comicPopups.push({
    x,
    y,
    text,
    color,
    life: 1.05,
    maxLife: 1.05,
    tilt: (Math.random() - 0.5) * 0.16,
    worldSpace
  });
}

function resolveChoice(segment, correct) {
  segment.resolved = true;
  index++;
  const previousLifeQuarters = lifeQuarters;
  const points = correct ? pointsForAnswer(segment.word, segment.answers.length) : 0;
  if (correct) {
    score += points;
    correctCount++;
    lifeQuarters = Math.min(maxLifeQuarters, lifeQuarters + 1);
    spawnDungeonParticles(player.x + player.width / 2, player.y + 18, 16, ["#ffe478", "#5df2b5", "#fff7d6", "#ff9e5e"], 170, 5.5, true);
    spawnComicPopup(player.x + player.width / 2, player.y - 18, `+${points}!`, "#7effb2", true);
  } else {
    loseLife();
    spawnDungeonParticles(player.x + player.width / 2, player.y + 28, 18, ["#ff6a4d", "#ffd266", "#ffffff", "#d94b3d"], 200, 6, true);
    spawnComicPopup(player.x + player.width / 2, player.y - 16, "ZACK!", "#ff7e6b", true);
  }
  recordAnswer(segment.word.id, correct, { name: playerName, index, score, correctCount, lifeQuarters, lastWordId });
  const hazard = segmentHazard(segment);
  playSound(correct ? "correct" : hazard);
  if (!correct) playSound("death");
  const hazardNames = { bridge: "DIE BRÜCKE BRICHT!", trapdoor: "DIE FALLTÜR ÖFFNET SICH!", dog: "DER WÄCHTERHUND!", boulder: "EIN ROLLSTEIN!", pendulum: "DAS PENDEL SCHWINGT!", flame: "DIE FEUERFALLE!", ceiling: "DIE DECKE SENKT SICH!", net: "EIN FANGNETZ!", sand: "EIN SANDSTURM!", lightning: "EIN BLITZ!", wave: "EINE WASSERWELLE!", vortex: "EIN MAGISCHER WIRBEL!" };
  toast.textContent = correct
    ? `✦ RICHTIG · +${points} ${points === 1 ? "PUNKT" : "PUNKTE"} · ${lifeQuarters > previousLifeQuarters ? "+0,1 LEBEN" : "LEBEN VOLL"}  ·  ${segment.word.german} = ${segment.word.english}`
    : `✹ ${hazardNames[hazard]} · −1 LEBEN  ·  ${segment.word.german} = ${segment.word.english}`;
  toast.hidden = false;
  toastTime = 3.5;
  if (!correct) questionBubble.hidden = true;
  if (correct && !defeatedBosses[worldLevel] && score - levelStartScore >= pointsPerLevel) {
    startBoss();
    return;
  }
  ensureSegments();
  updateHud();
  if (correct) showQuestion();
}

function endGame(bossQuestionAnswered = false) {
  if (lastChancesRemaining > 0) {
    rescueBossQuestionAnswered = bossQuestionAnswered;
    rescueCorrectCount = 0;
    state = "lastChance";
    resetControls();
    questionBubble.hidden = true;
    lastChanceStatus.textContent = "";
    nextRescueQuestion();
    lastChance.hidden = false;
    setMusicMode("lastChance");
    if (window.WortweltenFullscreen) window.WortweltenFullscreen.unlockOrientation();
    updateOrientation();
    if (!orientationPaused) {
      if (coarseTouch.matches) lastChance.focus({ preventScroll: true });
      else lastChanceAnswer.focus({ preventScroll: true });
    }
    return;
  }
  finishGame();
}

function nextRescueQuestion() {
  rescueWord = nextWord();
  const questionStep = Math.min(rescueQuestionsRequired, rescueCorrectCount + 1);
  lastChanceCount.textContent = `Frage ${questionStep} von ${rescueQuestionsRequired} · Noch ${lastChancesRemaining} ${lastChancesRemaining === 1 ? "Versuch" : "Versuche"} in diesem Abenteuer.`;
  lastChanceWord.textContent = rescueWord.german;
  lastChanceAnswer.value = "";
}

function englishAnswerMatches(answer, expected) {
  const normalize = value => value.normalize("NFC").trim().replace(/\s+/g, " ")
    .replace(/\u2019/g, "'").replace(/[.!?…]+$/, "").trim().toLocaleLowerCase();
  const accepted = [expected];
  for (const variant of expected.split(/\s+\/\s+|,\s+(?=[A-Z])/)) {
    accepted.push(variant);
    const explanation = variant.match(/^(.*?)\s*\(=\s*(.*?)\)$/);
    const optional = variant.match(/^(.*?)\s*\(([^=][^()]*)\)$/);
    if (explanation) accepted.push(explanation[1], explanation[2]);
    else if (optional) accepted.push(optional[1], `${optional[1]} ${optional[2]}`);
  }
  const normalized = normalize(answer);
  return normalized !== "" && accepted.some(value => normalize(value) === normalized);
}

lastChanceForm.addEventListener("submit", event => {
  event.preventDefault();
  if (state !== "lastChance" || orientationPaused) return;
  if (!lastChanceAnswer.value.trim()) {
    lastChanceStatus.textContent = "Bitte gib eine englische Übersetzung ein.";
    return;
  }
  const correct = englishAnswerMatches(lastChanceAnswer.value, rescueWord.english);
  if (correct) {
    rescueCorrectCount++;
    const rescued = rescueCorrectCount >= rescueQuestionsRequired;
    if (rescued) {
      lastChancesRemaining--;
      lifeQuarters = lifeUnitsPerHeart;
    }
    recordAnswer(rescueWord.id, true, { name: playerName, index, score, correctCount, lifeQuarters, lastWordId });
    playSound("correct");
    if (!rescued) {
      const remainingWords = rescueQuestionsRequired - rescueCorrectCount;
      lastChanceStatus.textContent = `✓ Richtig (${rescueCorrectCount}/${rescueQuestionsRequired})! Noch ${remainingWords} ${remainingWords === 1 ? "Wort" : "Wörter"}.`;
      nextRescueQuestion();
      lastChanceAnswer.focus({ preventScroll: true });
      return;
    }
    lastChance.hidden = true;
    setMusicMode("normal");
    if (boss.active) {
      state = "boss";
      boss.fireballs = [];
      boss.arrow = null;
      boss.invulnerable = 1.5;
      boss.nextFire = Math.max(boss.nextFire, 2);
      resetControls();
      if (rescueBossQuestionAnswered) nextBossQuestion();
      else { updateHud(); showQuestion(); }
    } else {
      if (fallingSegment) player.x = Math.max(player.x, fallingSegment.base + trapOffset + pitWidth + player.width);
      beginRespawn();
      updateHud();
    }
    updateOrientation();
    if (!orientationPaused) canvas.focus({ preventScroll: true });
  } else {
    lastChancesRemaining--;
    recordAnswer(rescueWord.id, false, { name: playerName, index, score, correctCount, lifeQuarters, lastWordId });
    if (lastChancesRemaining > 0) {
      lastChanceStatus.textContent = `Leider falsch. Richtig war: ${rescueWord.english}.`;
      nextRescueQuestion();
      lastChanceAnswer.focus({ preventScroll: true });
    } else {
      lastChance.hidden = true;
      finishGame(rescueWord.english);
    }
  }
});

lastChance.addEventListener("keydown", event => {
  if (event.key !== "Tab") return;
  const submit = lastChanceForm.querySelector("button");
  if (event.shiftKey && document.activeElement === lastChanceAnswer) {
    event.preventDefault();
    submit.focus();
  } else if (!event.shiftKey && document.activeElement === submit) {
    event.preventDefault();
    lastChanceAnswer.focus();
  }
});

function finishGame(solution = "") {
  state = "gameover";
  updateOrientation();
  setMusicMode("normal");
  const saved = saveAppData({ ...appData, highscores: highscoreEntries(playerName, score) });
  playSound("gameover");
  messageIcon.textContent = "♥";
  messageTitle.textContent = "Das Abenteuer endet hier";
  messageText.textContent = `${playerName}: ${score} Punkte, ${correctCount} richtig, ${index - correctCount} falsch. ${solution ? `Die letzte Lösung war: ${solution}. ` : ""}${saved ? "Dein bester Lauf steht auf der Startseite." : "Der Highscore konnte nicht gespeichert werden."}`;
  message.hidden = false;
  restartButton.focus();
}

function beginRespawn() {
  state = "respawning";
  respawnStarted = animationTime;
  player.y = floorAt(player.x + player.width / 2) - player.height;
  player.vy = 0;
  player.grounded = true;
  fallingSegment = null;
  impactHazard = "";
  playSound("respawn");
}

function exitDungeonToMenu() {
  if (state === "menu") return;
  if (state !== "gameover" && score > 0 && playerName) {
    saveAppData({ ...appData, highscores: highscoreEntries(playerName, score) });
  }
  state = "menu";
  resetControls();
  resetBoss();
  lastChance.hidden = true;
  message.hidden = true;
  questionBubble.hidden = true;
  toast.hidden = true;
  toastTime = 0;
  levelToast.hidden = true;
  levelToastTime = 0;
  fallingSegment = null;
  impactStarted = 0;
  impactHazard = "";
  if (typeof stopDungeonMusic === "function") stopDungeonMusic();
  showMenu();
}
window.exitDungeonToMenu = exitDungeonToMenu;

restartButton.addEventListener("click", exitDungeonToMenu);
if (dungeonBackButton) dungeonBackButton.addEventListener("click", exitDungeonToMenu);
if (bossBackButton) bossBackButton.addEventListener("click", exitDungeonToMenu);

function setControl(control, pressed) {
  if (orientationPaused || state === "bossIntro" || state === "lastChance" || state === "gameover") return;
  if (state === "boss") {
    bossControl(control, pressed);
    return;
  }
  if (pressed && !controls[control] && state === "running") {
    const active = activeSegment();
    const locked = active && active.choice !== null && !active.resolved;
    if (!locked && control === "jump" && player.grounded) {
      player.vy = -830;
      player.grounded = false;
      player.scaleX = 0.82;
      player.scaleY = 1.22;
      spawnDungeonParticles(player.x + player.width / 2, player.y + player.height, 7, ["#f5e3c8", "#d7ba95"], 85, 4.5, true);
      playSound("jump");
    } else if (!locked && control === "down" && player.grounded) {
      const center = player.x + player.width / 2;
      const onBridge = segments.some(segment =>
        player.x + player.width > segment.base + (segment.answers.length === 3 ? threeChoiceBridgeStart : 620) &&
        player.x < segment.base + 1330 &&
        [bridgeHeight(segment), ...(segment.answers.length === 3 ? [bridgeHeight(segment) - upperGap] : [])]
          .some(y => Math.abs(player.y + player.height - y) < 0.5));
      const rampSeg = threeChoiceRampSegmentAt(center);
      const rampY = rampSeg ? threeChoiceRampY(rampSeg, center) : null;
      const onRamp = rampY !== null && Math.abs(player.y + player.height - rampY) < 1 && rampY < floorAt(center) - 8;
      if (onBridge || onRamp) {
        player.y += onRamp ? 6 : 1;
        player.grounded = false;
        playSound("drop");
      }
    }
  }
  controls[control] = pressed;
}

const keyMap = { ArrowUp: "jump", w: "jump", W: "jump", " ": "jump", ArrowDown: "down", s: "down", S: "down", ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right" };
window.addEventListener("keydown", event => {
  const control = keyMap[event.key];
  if (!control || (state !== "running" && state !== "falling" && state !== "hit" && state !== "respawning" && state !== "boss")) return;
  if (event.target instanceof HTMLButtonElement) {
    if (event.key === " ") return;
    canvas.focus({ preventScroll: true });
  }
  event.preventDefault();
  startMusicOnInteraction();
  setControl(control, true);
});
window.addEventListener("keyup", event => {
  const control = keyMap[event.key];
  if (control) setControl(control, false);
});
window.addEventListener("blur", resetControls);
document.querySelectorAll(".audio-controls button").forEach(button => {
  button.addEventListener("click", event => {
    if (event.detail > 0 && (state === "running" || state === "boss")) canvas.focus({ preventScroll: true });
  });
});
document.querySelectorAll("[data-control]").forEach(button => {
  const control = button.dataset.control;
  button.addEventListener("pointerdown", event => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    startMusicOnInteraction();
    setControl(control, true);
  });
  for (const eventName of ["pointerup", "pointercancel", "lostpointercapture"]) {
    button.addEventListener(eventName, () => setControl(control, false));
  }
});

function update(dt) {
  if (orientationPaused || state === "bossIntro" || state === "lastChance") return;
  animationTime += dt;
  if (levelToastTime > 0) {
    levelToastTime -= dt;
    if (levelToastTime <= 0) levelToast.hidden = true;
  }
  if (toastTime > 0) {
    toastTime -= dt;
    if (toastTime <= 0) toast.hidden = true;
  }
  const factor = movementFactor();
  if ((state === "running" || state === "boss") && slowdownRemaining > 0) {
    slowdownRemaining = Math.max(0, slowdownRemaining - dt);
  }
  if (state === "running" && defeatedBosses[levels.length - 1]) endlessElapsed += dt;
  player.scaleX += (1 - player.scaleX) * Math.min(1, dt * 12);
  player.scaleY += (1 - player.scaleY) * Math.min(1, dt * 12);
  for (let i = fxParticles.length - 1; i >= 0; i--) {
    const p = fxParticles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 280 * dt;
    p.life -= dt;
    if (p.life <= 0) fxParticles.splice(i, 1);
  }
  for (let i = comicPopups.length - 1; i >= 0; i--) {
    const pop = comicPopups[i];
    pop.y -= 36 * dt;
    pop.life -= dt;
    if (pop.life <= 0) comicPopups.splice(i, 1);
  }
  if (state === "running" && player.grounded) {
    player.stepTimer -= dt;
    if (player.stepTimer <= 0) {
      player.stepTimer = 0.16;
      spawnDungeonParticles(player.x + 12, player.y + player.height - 2, 2, ["#efe0cb88"], 35, 3, true);
    }
  }
  if (state === "boss" || state === "bossVictory") {
    updateBoss(dt, factor);
    return;
  }
  if (state !== "running" && state !== "falling" && state !== "hit" && state !== "respawning") return;
  speed = speedForScore(score) * factor;
  const previousX = player.x;
  const previousBottom = player.y + player.height;
  const prevCenter = previousX + player.width / 2;
  const prevRampSeg = threeChoiceRampSegmentAt(prevCenter);
  const prevRampY = prevRampSeg ? threeChoiceRampY(prevRampSeg, prevCenter) : null;
  const wasOnRamp = player.grounded && prevRampY !== null && Math.abs(previousBottom - prevRampY) < 1;
  const wasOnGround = player.grounded && !wasOnRamp && Math.abs(previousBottom - floorAt(prevCenter)) < 1;
  const wasAirborne = !player.grounded;
  player.x += speed * dt;

  if (state === "respawning") {
    const respawnCenter = player.x + player.width / 2;
    const respawnRampSeg = threeChoiceRampSegmentAt(respawnCenter);
    const respawnSurface = respawnRampSeg ? threeChoiceRampY(respawnRampSeg, respawnCenter) : floorAt(respawnCenter);
    player.y = respawnSurface - player.height;
    if (animationTime - respawnStarted >= 1.2) {
      state = "running";
      showQuestion();
    }
    return;
  }

  if (state === "hit") {
    const elapsed = Math.min(animationTime - impactStarted, 1.1);
    const impulse = { dog: -220, boulder: -250, pendulum: -310, flame: -350, ceiling: -80, net: -130, sand: -260, lightning: -200, wave: -280, vortex: -300 }[impactHazard];
    player.y = Math.min(impactY + impulse * elapsed + gravity * elapsed * elapsed / 2,
      floorAt(player.x + player.width / 2) - player.height);
    if (elapsed >= 1.1) {
      if (lifeQuarters === 0) {
        endGame();
      } else {
        beginRespawn();
      }
    }
    return;
  }

  if (state === "falling") {
    player.vy += gravity * dt;
    player.y += player.vy * dt;
    const belowScreen = (LOGICAL_H - viewOffsetY) / viewScale + 30;
    if (player.y > belowScreen && lifeQuarters === 0) {
      endGame();
    } else if (player.y > belowScreen && player.x >= fallingSegment.base + trapOffset + pitWidth + player.width) {
      beginRespawn();
    }
    return;
  }

  const currCenter = player.x + player.width / 2;
  const floor = floorAt(currCenter);
  const currRampSeg = threeChoiceRampSegmentAt(currCenter);
  const currRampY = currRampSeg ? threeChoiceRampY(currRampSeg, currCenter) : null;
  if (wasOnRamp) {
    if (currRampY !== null) {
      player.y = currRampY - player.height;
      player.vy = 0;
      player.grounded = true;
    } else if (currCenter > prevRampSeg.base + threeChoiceBridgeStart) {
      player.y = bridgeHeight(prevRampSeg) - player.height;
      player.vy = 0;
      player.grounded = true;
    } else {
      player.y = floor - player.height;
      player.vy = 0;
      player.grounded = true;
    }
  } else if (wasOnGround) {
    if (currRampY !== null) {
      player.y = currRampY - player.height;
      player.vy = 0;
      player.grounded = true;
    } else {
      player.y = floor - player.height;
      player.vy = 0;
    }
  } else {
    player.vy += gravity * dt;
    player.y += player.vy * dt;
    player.grounded = false;
  }
  if (!wasOnGround && !wasOnRamp && player.vy >= 0) {
    const upper = segments.find(segment => player.x + player.width > segment.base + (segment.answers.length === 3 ? threeChoiceBridgeStart : 620) &&
      player.x < segment.base + 1330);
    const upperY = upper ? bridgeHeight(upper) : 0;
    const topY = upperY - upperGap;
    const middleBroken = upper && upper.activatedAt !== null && upper.choice === 0 &&
      upper.upperHazard === "bridge" && player.x >= upper.base + trapOffset;
    const landOn = surfaceY => {
      player.y = surfaceY - player.height;
      player.vy = 0;
      player.grounded = true;
      if (wasAirborne) {
        player.scaleX = 1.18;
        player.scaleY = 0.84;
        spawnDungeonParticles(currCenter, surfaceY, 6, ["#f5e3c8", "#d7ba95"], 75, 4, true);
      }
    };
    if (upper && upper.answers.length === 3 && previousBottom <= topY && player.y + player.height >= topY) {
      landOn(topY);
    } else if (upper && !middleBroken && previousBottom <= upperY && player.y + player.height >= upperY) {
      landOn(upperY);
    } else if (currRampY !== null && previousBottom <= currRampY + 4 && player.y + player.height >= currRampY) {
      landOn(currRampY);
    } else if (player.y + player.height >= floor) {
      landOn(floor);
    }
  }

  const segment = activeSegment();
  if (segment && segment.choice === null && player.grounded &&
    player.x + player.width / 2 >= segment.base + (segment.answers.length === 3 ? threeChoiceDecisionOffset : decisionOffset)) {
    const bottom = player.y + player.height;
    segment.choice = segment.answers.length === 3 && Math.abs(bottom - (bridgeHeight(segment) - upperGap)) < 0.01
      ? 2 : Math.abs(bottom - bridgeHeight(segment)) < 0.01 ? 0 : 1;
    segment.correct = segment.answers[segment.choice] === segment.correctAnswer;
    segment.choiceTime = animationTime;
    if (segment.correct && segment.answerLanguage === "Englische") speakEnglish(segment.word.english);
  }
  if (segment && segment.choice !== null && !segment.resolved) {
    if (!segment.correct && player.x + player.width / 2 >= segment.base + trapOffset) {
      const hazard = segmentHazard(segment);
      segment.activatedAt = animationTime;
      player.vy = 0;
      player.grounded = false;
      if (hazard === "bridge" || hazard === "trapdoor") {
        state = "falling";
        impactHazard = "";
        fallingSegment = segment;
      } else {
        state = "hit";
        impactStarted = animationTime;
        impactY = player.y;
        impactHazard = hazard;
      }
      resolveChoice(segment, false);
    } else if (segment.correct && player.x >= segment.base + trapOffset + pitWidth) {
      resolveChoice(segment, true);
    }
  }
}

function drawBackground(camera) {
  const level = worldLevel;
  if (level !== 0) {
    if (level === 1) drawDesertBackground(camera);
    else if (level === 2) drawJungleBackground(camera);
    else if (level === 3) drawSpaceBackground(camera);
    else if (level === 4) drawUnderwaterBackground(camera);
    else if (level === 5) drawBazaarBackground(camera);
    else if (level === 6) drawUnicornBackground(camera);
    else if (level === 7) drawAlpsBackground(camera);
    else if (level === 8) drawNewYorkBackground(camera);
    else if (level === 9) drawLondonBackground(camera);
    else if (level === 10) drawLibraryBackground(camera);
    else drawMagicBackground(camera);
    drawVolumetricFog(camera, "far");
    drawVolumetricFog(camera, "mid");
    return;
  }

  // World 0: Der versunkene Dungeon — Hand-painted 2.5D vaulted crypt with multi-layer depth parallax & fog
  const wall = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
  wall.addColorStop(0, "#0b0d17");
  wall.addColorStop(0.48, "#1e1a28");
  wall.addColorStop(1, "#2c222a");
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

  // Layer 1 (0.10x parallax): Seamless mirrored hand-painted 2.5D vaulted dungeon backdrop
  const cryptBg = DUNGEON_TEXTURES.cryptBg;
  if (cryptBg && (cryptBg.width || cryptBg.naturalWidth)) {
    const srcW = cryptBg.width || cryptBg.naturalWidth;
    const srcH = cryptBg.height || cryptBg.naturalHeight;
    const drawH = LOGICAL_H + 14;
    const tileW = Math.round(drawH * (srcW / srcH));
    const scrollX = camera * viewScale * 0.10;
    const firstIdx = Math.floor(scrollX / tileW) - 1;
    const offsetX = -(scrollX - firstIdx * tileW);
    ctx.save();
    ctx.globalAlpha = 0.88;
    for (let i = 0; i < 4; i++) {
      const tileIdx = firstIdx + i;
      const dx = offsetX + i * tileW;
      if (dx > LOGICAL_W + 40 || dx + tileW < -40) continue;
      if (Math.abs(tileIdx) % 2 === 1) {
        ctx.save();
        ctx.translate(dx + tileW, -8);
        ctx.scale(-1, 1);
        ctx.drawImage(cryptBg, 0, 0, tileW + 2, drawH);
        ctx.restore();
      } else {
        ctx.drawImage(cryptBg, dx, -8, tileW + 2, drawH);
      }
    }
    ctx.restore();
    // Subtle atmospheric depth glaze so foreground gameplay platforms & hero pop cleanly
    const glaze = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
    glaze.addColorStop(0, "rgba(10, 12, 22, 0.56)");
    glaze.addColorStop(0.45, "rgba(18, 22, 34, 0.24)");
    glaze.addColorStop(1, "rgba(22, 18, 28, 0.48)");
    ctx.fillStyle = glaze;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
  }

  // Layer 2: Far volumetric god-rays & crypt distance mist
  drawVolumetricFog(camera, "far");

  // Layer 3 (0.28x parallax): 2.5D extruded gothic stone colonnade arches with recessed side-walls, banners & sconces
  ctx.save();
  const midShift = ((camera * viewScale * 0.28) % 380 + 380) % 380;
  ctx.translate(-midShift, 0);
  for (let x = -380; x < LOGICAL_W + 420; x += 380) {
    // 2.5D receding arch pier thickness (left & right shadow jambs)
    const pierGrad = ctx.createLinearGradient(x, 0, x + 78, 0);
    pierGrad.addColorStop(0, "#1c1926");
    pierGrad.addColorStop(0.55, "#332c3a");
    pierGrad.addColorStop(0.85, "#463945");
    pierGrad.addColorStop(1, "#221d2b");
    ctx.fillStyle = pierGrad;
    ctx.fillRect(x, 22, 74, 430);
    if (DUNGEON_TEXTURES.stonePattern) {
      ctx.save();
      ctx.globalAlpha = 0.24;
      ctx.fillStyle = DUNGEON_TEXTURES.stonePattern;
      ctx.fillRect(x, 22, 74, 430);
      ctx.restore();
    }
    // Extruded dark inner depth wall on right of pier (gives true 2.5D thickness)
    ctx.fillStyle = "rgba(12, 11, 20, 0.68)";
    ctx.beginPath();
    ctx.moveTo(x + 74, 44);
    ctx.lineTo(x + 98, 64);
    ctx.lineTo(x + 98, 430);
    ctx.lineTo(x + 74, 452);
    ctx.closePath();
    ctx.fill();

    // Recessed gothic arch lintel spanning between piers
    ctx.fillStyle = "#221e2c";
    ctx.beginPath();
    ctx.moveTo(x + 68, 24);
    ctx.lineTo(x + 386, 24);
    ctx.lineTo(x + 386, 152);
    ctx.quadraticCurveTo(x + 227, 42, x + 68, 152);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#5c4a4e";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 68, 152);
    ctx.quadraticCurveTo(x + 227, 42, x + 386, 152);
    ctx.stroke();

    // Warm torch rim-light catch along pier right edge
    ctx.strokeStyle = "rgba(240, 178, 112, 0.28)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 73, 45);
    ctx.lineTo(x + 73, 415);
    ctx.stroke();

    // Tattered burgundy dungeon banner swaying gently inside every second arch
    const bannerSway = Math.sin(animationTime * 1.9 + x * 0.01) * 4;
    ctx.fillStyle = "#4d1e29";
    ctx.beginPath();
    ctx.moveTo(x + 178, 92);
    ctx.lineTo(x + 216, 92);
    ctx.lineTo(x + 214 + bannerSway, 214);
    ctx.lineTo(x + 197 + bannerSway * 1.2, 196);
    ctx.lineTo(x + 180 + bannerSway, 218);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#b88a55";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = "rgba(235, 192, 114, 0.55)";
    ctx.beginPath();
    ctx.moveTo(x + 197 + bannerSway * 0.3, 128);
    ctx.lineTo(x + 205 + bannerSway * 0.4, 146);
    ctx.lineTo(x + 197 + bannerSway * 0.5, 164);
    ctx.lineTo(x + 189 + bannerSway * 0.4, 146);
    ctx.closePath();
    ctx.fill();

    // Distant flickering wall sconce mounted on the pier
    const f = Math.sin(animationTime * 8.5 + x * 0.03) * 2.5;
    const glow = ctx.createRadialGradient(x + 38, 186, 4, x + 38, 186, 74 + f * 3);
    glow.addColorStop(0, "rgba(255, 196, 102, 0.45)");
    glow.addColorStop(0.45, "rgba(240, 124, 48, 0.16)");
    glow.addColorStop(1, "rgba(240, 100, 30, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x + 38, 186, 78, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2b212a";
    ctx.fillRect(x + 34, 190, 8, 18);
    ctx.fillStyle = "#ef8a3a";
    ctx.beginPath();
    ctx.moveTo(x + 32, 191);
    ctx.quadraticCurveTo(x + 31, 179, x + 38 + f * 0.6, 171);
    ctx.quadraticCurveTo(x + 45, 180, x + 44, 191);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffe99e";
    ctx.beginPath();
    ctx.arc(x + 38 + f * 0.25, 186, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Layer 4: Rolling mid-depth dungeon fog between arches and playable track
  drawVolumetricFog(camera, "mid");

  // Layer 5: 2.5D carved stone ceiling overhang & hanging stalactites
  const ceilShift = ((camera * viewScale * 0.46) % 240 + 240) % 240;
  ctx.save();
  ctx.translate(-ceilShift, 0);
  const ceilGrad = ctx.createLinearGradient(0, 0, 0, 74);
  ceilGrad.addColorStop(0, "#0b0a12");
  ceilGrad.addColorStop(0.7, "#1a1826");
  ceilGrad.addColorStop(1, "#2a2434");
  ctx.fillStyle = ceilGrad;
  ctx.beginPath();
  ctx.moveTo(-240, 0);
  ctx.lineTo(LOGICAL_W + 320, 0);
  ctx.lineTo(LOGICAL_W + 320, 34);
  for (let x = LOGICAL_W + 320; x >= -240; x -= 60) {
    const spike = (Math.abs(Math.round(x / 60)) % 4 === 0) ? 34 : ((Math.abs(Math.round(x / 60)) % 2 === 0) ? 14 : 5);
    ctx.lineTo(x, 26 + spike);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(148, 176, 196, 0.18)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawPalm(x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = "#815536"; ctx.lineWidth = 12; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(8, -50, -3, -96); ctx.stroke();
  ctx.strokeStyle = "#3e7454"; ctx.lineWidth = 7;
  for (const direction of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(-3, -96); ctx.quadraticCurveTo(direction * 35, -120, direction * 62, -78); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-3, -96); ctx.quadraticCurveTo(direction * 25, -108, direction * 42, -55); ctx.stroke();
  }
  ctx.restore();
}

function drawDesertBackground(camera) {
  const sky = ctx.createLinearGradient(0, 0, 0, 490);
  sky.addColorStop(0, "#75b6c1"); sky.addColorStop(.55, "#f5d399"); sky.addColorStop(1, "#d59860");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1000, 490);
  ctx.fillStyle = "#fff0bc"; ctx.beginPath(); ctx.arc(805, 80, 42, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(-(camera * viewScale * .18 % 480), 0);
  ctx.fillStyle = "#d5a26d"; ctx.beginPath(); ctx.moveTo(-480, 320);
  for (let x = -480; x < 1500; x += 240) ctx.quadraticCurveTo(x + 120, 155, x + 240, 320);
  ctx.lineTo(1500, 490); ctx.lineTo(-480, 490); ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(-(camera * viewScale * .35 % 600), 0);
  ctx.fillStyle = "#e9bc7a"; ctx.beginPath(); ctx.moveTo(-600, 350);
  for (let x = -600; x < 1600; x += 300) ctx.quadraticCurveTo(x + 150, 265, x + 300, 350);
  ctx.lineTo(1600, 490); ctx.lineTo(-600, 490); ctx.fill();
  for (let x = -600; x < 1600; x += 600) {
    ctx.fillStyle = "#78bdba"; ctx.beginPath(); ctx.ellipse(x + 300, 354, 115, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#d5f1dc"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x + 300, 354, 76, 8, 0, 0, Math.PI * 2); ctx.stroke();
    drawPalm(x + 195, 357, .85);
    drawPalm(x + 395, 355, .65);
  }
  ctx.restore();
}

function drawTiger(x, y) {
  ctx.save(); ctx.translate(x, y);
  ctx.strokeStyle = "#382c26"; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(25, -16); ctx.quadraticCurveTo(53, -8, 48, -35); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-20, -14); ctx.lineTo(-22, 0); ctx.moveTo(16, -14); ctx.lineTo(18, 0); ctx.stroke();
  ctx.fillStyle = "#dd964f"; ctx.beginPath(); ctx.ellipse(0, -22, 32, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-28, -29, 15, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-37, -41, 5, 0, Math.PI * 2); ctx.arc(-20, -42, 5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#382c26"; ctx.lineWidth = 4;
  for (const stripe of [-15, 0, 15]) {
    ctx.beginPath(); ctx.moveTo(stripe, -38); ctx.lineTo(stripe + 6, -23); ctx.stroke();
  }
  ctx.fillStyle = "#f4dbb8"; ctx.beginPath(); ctx.ellipse(-35, -23, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#302a27"; ctx.fillRect(-36, -34, 3, 3); ctx.fillRect(-43, -25, 4, 3);
  ctx.restore();
}

function drawJungleBackground(camera) {
  const sky = ctx.createLinearGradient(0, 0, 0, 490);
  sky.addColorStop(0, "#87b8a0"); sky.addColorStop(.55, "#527d61"); sky.addColorStop(1, "#304d3c");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1000, 490);
  ctx.save();
  ctx.translate(-(camera * viewScale * .2 % 280), 0);
  for (let x = -280; x < 1400; x += 140) {
    ctx.fillStyle = "#315c49"; ctx.fillRect(x + 45, 80, 28, 330);
    ctx.fillStyle = "#386e50";
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(x + i * 42, 85 + (i % 2) * 28, 65, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
  ctx.save();
  ctx.translate(-(camera * viewScale * .38 % 560), 0);
  for (let x = -560; x < 1600; x += 280) {
    ctx.fillStyle = "#264b36"; ctx.beginPath(); ctx.ellipse(x + 80, 358, 125, 45, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#7ba26c"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 22, 0); ctx.bezierCurveTo(x - 15, 100, x + 80, 145, x + 40, 205); ctx.stroke();
  }
  for (let x = -560; x < 1600; x += 560) drawTiger(x + 360, 358);
  ctx.restore();
}

function drawSpaceBackground(camera) {
  const sky = ctx.createLinearGradient(0, 0, 0, 490);
  sky.addColorStop(0, "#11132f"); sky.addColorStop(.6, "#252b56"); sky.addColorStop(1, "#49436b");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1000, 490);
  ctx.save();
  ctx.translate(-(camera * viewScale * .12 % 500), 0);
  for (let x = -500; x < 1500; x += 500) {
    for (let i = 0; i < 32; i++) {
      const sx = x + (i * 137 % 500);
      const sy = 25 + (i * 83 % 300);
      ctx.fillStyle = i % 4 === 0 ? "#a5dded" : "#f2e9dc";
      const radius = i % 5 === 0 ? 2 : 1;
      ctx.beginPath(); ctx.arc(sx, sy, radius, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#b88da8";
    ctx.beginPath(); ctx.arc(x + 350, 115, 44, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#dec5c1"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(x + 350, 115, 66, 14, -.25, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.translate(-(camera * viewScale * .3 % 700), 0);
  ctx.fillStyle = "#343958";
  ctx.beginPath(); ctx.moveTo(-700, 375);
  for (let x = -700; x < 1700; x += 175) {
    ctx.lineTo(x + 70, 315 + (Math.abs(x / 175) % 3) * 12); ctx.lineTo(x + 175, 375);
  }
  ctx.lineTo(1700, 490); ctx.lineTo(-700, 490); ctx.fill();
  for (let x = -700; x < 1700; x += 700) {
    ctx.strokeStyle = "#7687a5"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x + 100, 370); ctx.lineTo(x + 100, 285); ctx.lineTo(x + 135, 255); ctx.stroke();
    ctx.fillStyle = "#7de0e4"; ctx.beginPath(); ctx.arc(x + 135, 255, 7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawUnderwaterBackground(camera) {
  const sea = ctx.createLinearGradient(0, 0, 0, 490);
  sea.addColorStop(0, "#367f98"); sea.addColorStop(.55, "#15546d"); sea.addColorStop(1, "#10394f");
  ctx.fillStyle = sea; ctx.fillRect(0, 0, 1000, 490);
  ctx.save();
  ctx.translate(-(camera * viewScale * .18 % 480), 0);
  for (let x = -480; x < 1500; x += 480) {
    ctx.fillStyle = "#b1e7d51a";
    ctx.beginPath(); ctx.moveTo(x + 110, 0); ctx.lineTo(x + 200, 0); ctx.lineTo(x + 390, 385); ctx.lineTo(x + 260, 385); ctx.fill();
    for (let i = 0; i < 13; i++) {
      ctx.strokeStyle = "#b4e7e6a0"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x + 20 + i * 36, 45 + (i * 73 % 300), 3 + i % 4, 0, Math.PI * 2); ctx.stroke();
    }
    for (let i = 0; i < 4; i++) {
      const fx = x + 80 + i * 100;
      const fy = 130 + (i * 67 % 170);
      ctx.fillStyle = i % 2 ? "#f1b176" : "#8ed1ca";
      ctx.beginPath(); ctx.ellipse(fx, fy, 15, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(fx - 12, fy); ctx.lineTo(fx - 23, fy - 8); ctx.lineTo(fx - 23, fy + 8); ctx.fill();
      ctx.fillStyle = "#173b4d"; ctx.beginPath(); ctx.arc(fx + 8, fy - 2, 1.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
  ctx.save();
  ctx.translate(-(camera * viewScale * .38 % 420), 0);
  for (let x = -420; x < 1500; x += 140) {
    ctx.strokeStyle = x % 280 === 0 ? "#70aa80" : "#cf8d88"; ctx.lineWidth = 7; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x + 45, 380); ctx.bezierCurveTo(x + 20, 345, x + 70, 315, x + 45, 275); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 46, 338); ctx.lineTo(x + 15, 310); ctx.moveTo(x + 48, 320); ctx.lineTo(x + 76, 294); ctx.stroke();
  }
  ctx.restore();
}

function drawBazaarBackground(camera) {
  const sky = ctx.createLinearGradient(0, 0, 0, 490);
  sky.addColorStop(0, "#d69277"); sky.addColorStop(.55, "#f5c990"); sky.addColorStop(1, "#bb8165");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1000, 490);
  ctx.save();
  ctx.translate(-(camera * viewScale * .18 % 360), 0);
  for (let x = -360; x < 1500; x += 360) {
    ctx.fillStyle = "#b16e60"; ctx.fillRect(x + 30, 190, 270, 230);
    ctx.beginPath(); ctx.ellipse(x + 165, 190, 90, 62, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#8c5a55"; ctx.fillRect(x + 305, 125, 30, 295);
    ctx.beginPath(); ctx.moveTo(x + 300, 125); ctx.lineTo(x + 320, 86); ctx.lineTo(x + 340, 125); ctx.fill();
    ctx.strokeStyle = "#e7bb8d"; ctx.lineWidth = 3;
    for (let j = 0; j < 3; j++) {
      const wx = x + 65 + j * 85;
      ctx.beginPath(); ctx.moveTo(wx, 300); ctx.lineTo(wx, 240); ctx.quadraticCurveTo(wx + 18, 210, wx + 36, 240); ctx.lineTo(wx + 36, 300); ctx.stroke();
    }
  }
  ctx.restore();
  ctx.save();
  ctx.translate(-(camera * viewScale * .38 % 400), 0);
  for (let x = -400; x < 1500; x += 400) {
    ctx.fillStyle = "#8e5948"; ctx.fillRect(x + 20, 265, 150, 115);
    ctx.fillStyle = "#e5ba85"; ctx.fillRect(x + 30, 305, 130, 45);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? "#e5bb8b" : "#a85d55";
      ctx.fillRect(x + 10 + i * 34, 250, 34, 22);
    }
    ctx.strokeStyle = "#754e46"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x + 10, 250); ctx.lineTo(x + 180, 250); ctx.stroke();
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = ["#9a695c", "#e0ab76", "#6e8d7c"][i];
      ctx.beginPath(); ctx.ellipse(x + 55 + i * 38, 315, 14, 11, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#f4d18c";
    ctx.fillRect(x + 255, 188, 3, 70);
    ctx.beginPath(); ctx.ellipse(x + 256, 268, 12, 17, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawUnicornBackground(camera) {
  const sky = ctx.createLinearGradient(0, 0, 0, 490);
  sky.addColorStop(0, "#a7c7ef"); sky.addColorStop(.55, "#f5c7e0"); sky.addColorStop(1, "#f7e6bf");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1000, 490);
  ctx.save();
  ctx.translate(-(camera * viewScale * .12 % 800), 0);
  for (let x = -800; x < 1800; x += 800) {
    for (let i = 0; i < 5; i++) {
      ctx.strokeStyle = ["#ed91aa", "#f7c37a", "#f6e5a0", "#a9d8bd", "#a6bdea"][i];
      ctx.lineWidth = 12;
      ctx.beginPath(); ctx.arc(x + 350, 325, 210 - i * 12, Math.PI, 0); ctx.stroke();
    }
    ctx.fillStyle = "#fff8fa";
    for (const [cx, cy, r] of [[95, 88, 30], [130, 77, 42], [170, 94, 29], [600, 125, 31], [640, 110, 40], [685, 128, 28]]) {
      ctx.beginPath(); ctx.arc(x + cx, cy, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
  ctx.save();
  ctx.translate(-(camera * viewScale * .32 % 500), 0);
  for (let x = -500; x < 1500; x += 500) {
    ctx.fillStyle = "#a9d2b1";
    ctx.beginPath(); ctx.moveTo(x, 390); ctx.quadraticCurveTo(x + 125, 245, x + 250, 360);
    ctx.quadraticCurveTo(x + 375, 270, x + 500, 390); ctx.lineTo(x + 500, 490); ctx.lineTo(x, 490); ctx.fill();
    ctx.fillStyle = "#f8f2f3";
    ctx.beginPath(); ctx.ellipse(x + 250, 330, 42, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x + 221, 335, 9, 31); ctx.fillRect(x + 267, 335, 9, 31);
    ctx.beginPath(); ctx.ellipse(x + 216, 310, 18, 24, -.35, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e7bb67";
    ctx.beginPath(); ctx.moveTo(x + 208, 291); ctx.lineTo(x + 204, 266); ctx.lineTo(x + 219, 291); ctx.fill();
    ctx.strokeStyle = "#d693bf"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(x + 227, 292); ctx.quadraticCurveTo(x + 244, 310, x + 231, 329); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 290, 319); ctx.quadraticCurveTo(x + 320, 320, x + 308, 345); ctx.stroke();
  }
  ctx.restore();
}

function drawAlpsBackground(camera) {
  const sky = ctx.createLinearGradient(0, 0, 0, 490);
  sky.addColorStop(0, "#7cb6d2"); sky.addColorStop(1, "#dce9d3");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1000, 490);
  ctx.save();
  ctx.translate(-(camera * viewScale * .16 % 440), 0);
  for (let x = -440; x < 1500; x += 440) {
    ctx.fillStyle = "#718f9c";
    ctx.beginPath(); ctx.moveTo(x, 370); ctx.lineTo(x + 155, 95); ctx.lineTo(x + 310, 370); ctx.fill();
    ctx.fillStyle = "#f1f3eb";
    ctx.beginPath(); ctx.moveTo(x + 105, 185); ctx.lineTo(x + 155, 95); ctx.lineTo(x + 208, 190);
    ctx.lineTo(x + 177, 175); ctx.lineTo(x + 155, 195); ctx.lineTo(x + 133, 174); ctx.fill();
    ctx.fillStyle = "#8ea99c";
    ctx.beginPath(); ctx.moveTo(x + 195, 370); ctx.lineTo(x + 340, 170); ctx.lineTo(x + 470, 370); ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.translate(-(camera * viewScale * .36 % 480), 0);
  for (let x = -480; x < 1500; x += 480) {
    ctx.fillStyle = "#719875"; ctx.beginPath(); ctx.ellipse(x + 240, 392, 290, 70, 0, 0, Math.PI * 2); ctx.fill();
    for (const tx of [40, 100, 390, 450]) {
      ctx.fillStyle = "#49684c"; ctx.fillRect(x + tx - 4, 310, 8, 70);
      ctx.beginPath(); ctx.moveTo(x + tx, 265); ctx.lineTo(x + tx - 28, 335); ctx.lineTo(x + tx + 28, 335); ctx.fill();
    }
    ctx.fillStyle = "#d5b894"; ctx.fillRect(x + 180, 310, 130, 65);
    ctx.fillStyle = "#694c41"; ctx.beginPath(); ctx.moveTo(x + 165, 312); ctx.lineTo(x + 245, 270); ctx.lineTo(x + 325, 312); ctx.fill();
    ctx.fillStyle = "#6b4a3e"; ctx.fillRect(x + 195, 325, 27, 24); ctx.fillRect(x + 270, 325, 27, 24); ctx.fillRect(x + 235, 337, 21, 38);
  }
  ctx.restore();
}

function drawNewYorkBackground(camera) {
  const sky = ctx.createLinearGradient(0, 0, 0, 490);
  sky.addColorStop(0, "#667a9e"); sky.addColorStop(.6, "#e1a09a"); sky.addColorStop(1, "#f3c8a4");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1000, 490);
  ctx.save();
  ctx.translate(-(camera * viewScale * .23 % 600), 0);
  for (let x = -600; x < 1600; x += 600) {
    for (let i = 0; i < 7; i++) {
      const bx = x + i * 86;
      const height = [135, 205, 155, 255, 170, 215, 130][i];
      ctx.fillStyle = i % 2 ? "#52546b" : "#6b6576";
      ctx.fillRect(bx, 375 - height, 78, height);
      if (i === 3) {
        ctx.fillRect(bx + 20, 92, 38, 28); ctx.fillRect(bx + 36, 55, 6, 40);
      }
      ctx.fillStyle = "#f6d5aa";
      for (let wy = 390 - height; wy < 355; wy += 28) {
        for (let wx = bx + 12; wx < bx + 70; wx += 20) ctx.fillRect(wx, wy, 7, 11);
      }
    }
  }
  ctx.restore();
  ctx.fillStyle = "#718798"; ctx.fillRect(0, 365, 1000, 25);
  ctx.strokeStyle = "#d7d1c6"; ctx.lineWidth = 2;
  for (let x = 0; x < 1000; x += 80) { ctx.beginPath(); ctx.moveTo(x, 376); ctx.lineTo(x + 40, 376); ctx.stroke(); }
}

function drawLondonBackground(camera) {
  const sky = ctx.createLinearGradient(0, 0, 0, 490);
  sky.addColorStop(0, "#8faab4"); sky.addColorStop(1, "#dfd4bd");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1000, 490);
  ctx.save();
  ctx.translate(-(camera * viewScale * .2 % 700), 0);
  for (let x = -700; x < 1700; x += 700) {
    ctx.fillStyle = "#958982"; ctx.fillRect(x + 50, 230, 300, 150);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = "#7a706e"; ctx.beginPath(); ctx.moveTo(x + 50 + i * 50, 230);
      ctx.lineTo(x + 75 + i * 50, 200); ctx.lineTo(x + 100 + i * 50, 230); ctx.fill();
    }
    ctx.fillStyle = "#b9a489"; ctx.fillRect(x + 370, 125, 70, 255);
    ctx.fillStyle = "#655e60"; ctx.beginPath(); ctx.moveTo(x + 364, 125); ctx.lineTo(x + 405, 62); ctx.lineTo(x + 446, 125); ctx.fill();
    ctx.fillStyle = "#f2e6c6"; ctx.beginPath(); ctx.arc(x + 405, 163, 23, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#655e60"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 405, 148); ctx.lineTo(x + 405, 163); ctx.lineTo(x + 416, 169); ctx.stroke();
    ctx.fillStyle = "#a69a8b"; ctx.fillRect(x + 510, 210, 45, 170); ctx.fillRect(x + 615, 210, 45, 170);
    ctx.fillStyle = "#706f73"; ctx.beginPath(); ctx.moveTo(x + 505, 210); ctx.lineTo(x + 532, 174); ctx.lineTo(x + 560, 210);
    ctx.moveTo(x + 610, 210); ctx.lineTo(x + 637, 174); ctx.lineTo(x + 665, 210); ctx.fill();
    ctx.fillRect(x + 545, 265, 85, 15);
  }
  ctx.restore();
  ctx.fillStyle = "#7f9ca4"; ctx.fillRect(0, 367, 1000, 23);
  ctx.save();
  ctx.translate(-(camera * viewScale * .4 % 650), 0);
  for (let x = -650; x < 1500; x += 650) {
    ctx.fillStyle = "#aa4b48"; ctx.fillRect(x + 210, 318, 105, 54);
    ctx.fillStyle = "#d8d0c0";
    for (let i = 0; i < 4; i++) { ctx.fillRect(x + 218 + i * 23, 324, 16, 13); ctx.fillRect(x + 218 + i * 23, 343, 16, 12); }
    ctx.fillStyle = "#45454b"; ctx.beginPath(); ctx.arc(x + 230, 373, 9, 0, Math.PI * 2); ctx.arc(x + 296, 373, 9, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawLibraryBackground(camera) {
  const wall = ctx.createLinearGradient(0, 0, 0, 490);
  wall.addColorStop(0, "#302635"); wall.addColorStop(.6, "#665044"); wall.addColorStop(1, "#8d6a4e");
  ctx.fillStyle = wall; ctx.fillRect(0, 0, 1000, 490);
  ctx.save();
  ctx.translate(-(camera * viewScale * .18 % 420), 0);
  for (let x = -420; x < 1500; x += 420) {
    ctx.fillStyle = "#49363a";
    ctx.beginPath(); ctx.moveTo(x + 40, 390); ctx.lineTo(x + 40, 150);
    ctx.quadraticCurveTo(x + 210, 0, x + 380, 150); ctx.lineTo(x + 380, 390); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#a88262"; ctx.lineWidth = 9; ctx.stroke();
    ctx.fillStyle = "#352d36"; ctx.fillRect(x + 58, 145, 304, 235);
    for (let shelf = 0; shelf < 3; shelf++) {
      const bottom = 219 + shelf * 75;
      ctx.fillStyle = "#a87b53"; ctx.fillRect(x + 55, bottom, 310, 9);
      for (let i = 0; i < 13; i++) {
        const height = 37 + (i * 13 + shelf * 7) % 25;
        const bx = x + 65 + i * 22;
        ctx.fillStyle = ["#9b6158", "#668079", "#a48758", "#715c79", "#b0755b"][(i + shelf) % 5];
        ctx.fillRect(bx, bottom - height, 17, height);
        ctx.fillStyle = "#e0bd85"; ctx.fillRect(bx + 2, bottom - height + 7, 13, 2);
      }
    }
  }
  ctx.restore();
  ctx.save();
  ctx.translate(-(camera * viewScale * .4 % 650), 0);
  for (let x = -650; x < 1700; x += 650) {
    ctx.fillStyle = "#704c3e"; ctx.fillRect(x + 60, 328, 120, 53);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = ["#8b4e50", "#54716a", "#b58b5e"][i];
      ctx.fillRect(x + 70 + i * 6, 315 - i * 15, 98, 13);
      ctx.fillStyle = "#ead7b3"; ctx.fillRect(x + 77 + i * 6, 317 - i * 15, 83, 8);
    }
    ctx.fillStyle = "#f4dfb6";
    ctx.beginPath(); ctx.moveTo(x + 353, 120); ctx.quadraticCurveTo(x + 378, 109, x + 402, 125);
    ctx.lineTo(x + 402, 155); ctx.quadraticCurveTo(x + 378, 140, x + 353, 151); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 402, 125); ctx.quadraticCurveTo(x + 427, 109, x + 452, 120);
    ctx.lineTo(x + 452, 151); ctx.quadraticCurveTo(x + 427, 140, x + 402, 155); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#af8a65"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 402, 125); ctx.lineTo(x + 402, 155); ctx.stroke();
    ctx.fillStyle = "#f5d686";
    for (const [sx, sy] of [[320, 95], [478, 180], [390, 195]]) {
      ctx.fillRect(x + sx - 1, sy - 6, 2, 12); ctx.fillRect(x + sx - 6, sy - 1, 12, 2);
    }
  }
  ctx.restore();
}

function drawMagicBackground(camera) {
  const sky = ctx.createLinearGradient(0, 0, 0, 490);
  sky.addColorStop(0, "#181b3f"); sky.addColorStop(.6, "#514477"); sky.addColorStop(1, "#9a7193");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1000, 490);
  ctx.save();
  ctx.translate(-(camera * viewScale * .12 % 600), 0);
  for (let x = -600; x < 1600; x += 600) {
    ctx.fillStyle = "#f4e3bf"; ctx.beginPath(); ctx.arc(x + 410, 85, 38, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#29254c"; ctx.beginPath(); ctx.arc(x + 425, 72, 33, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 28; i++) {
      const sx = x + (i * 137 % 600);
      const sy = 20 + (i * 71 % 260);
      ctx.fillStyle = i % 3 === 0 ? "#b6e8df" : "#f4dfa8";
      ctx.fillRect(sx - 1, sy - 3, 2, 6);
      ctx.fillRect(sx - 3, sy - 1, 6, 2);
    }
    ctx.fillStyle = "#343053";
    ctx.beginPath(); ctx.moveTo(x, 370); ctx.lineTo(x + 100, 235); ctx.lineTo(x + 240, 370);
    ctx.lineTo(x + 390, 220); ctx.lineTo(x + 600, 370); ctx.lineTo(x + 600, 490); ctx.lineTo(x, 490); ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.translate(-(camera * viewScale * .35 % 550), 0);
  for (let x = -550; x < 1600; x += 550) {
    ctx.fillStyle = "#49405e"; ctx.fillRect(x + 150, 195, 115, 190); ctx.fillRect(x + 285, 250, 85, 135);
    ctx.fillStyle = "#30283f";
    ctx.beginPath(); ctx.moveTo(x + 140, 195); ctx.lineTo(x + 207, 100); ctx.lineTo(x + 275, 195); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 275, 250); ctx.lineTo(x + 327, 180); ctx.lineTo(x + 380, 250); ctx.fill();
    ctx.fillStyle = "#f6d990";
    for (const [wx, wy] of [[175, 220], [225, 220], [175, 290], [225, 290], [310, 280]]) {
      ctx.beginPath(); ctx.arc(x + wx, wy, 11, Math.PI, 0); ctx.lineTo(x + wx + 11, wy + 20); ctx.lineTo(x + wx - 11, wy + 20); ctx.fill();
    }
    ctx.fillStyle = "#30283f"; ctx.fillRect(x + 198, 332, 22, 53);
    ctx.fillStyle = "#674c6c"; ctx.fillRect(x + 70, 330, 53, 50);
    ctx.fillStyle = "#80d9bc"; ctx.beginPath(); ctx.ellipse(x + 96, 330, 32, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#b9f4d2"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 85, 315); ctx.bezierCurveTo(x + 65, 295, x + 110, 283, x + 92, 262); ctx.stroke();
  }
  ctx.restore();
}

function drawGround(camera) {
  const start = Math.max(0, Math.floor(camera / 25) * 25);
  const end = camera + LOGICAL_W / viewScale + 35;
  const level = worldLevel;
  const baseFill = ["#2b2530", "#b98150", "#354f3a", "#323850", "#686e60", "#966852", "#9f7e88", "#5b7254", "#484754", "#5d5754", "#543e35", "#3d2f4d"][level];
  const deckFill = ["#5e5058", "#e5b678", "#658657", "#627392", "#aba786", "#d6a477", "#d9b7be", "#99b383", "#817e8f", "#9e9389", "#9e7c61", "#7b6392"][level];
  const brickStroke = ["#4b3d46", "#cf9c64", "#4f6d52", "#4e5c78", "#8d8a72", "#b58565", "#bc9ca2", "#748b69", "#696473", "#81766c", "#745749", "#5f4b70"][level];
  const topEdge = ["#d9b595", "#fae0a4", "#b8d288", "#a8d2e6", "#e4dca9", "#f6d49d", "#f5dae0", "#d8e9b9", "#c8c2cf", "#ddd0be", "#e9ca96", "#d6b8e0"][level];
  const deckDepth = 15;

  // 1. Extruded 2.5D top walkway plane receding slightly behind the front edge
  ctx.save();
  ctx.beginPath();
  for (let x = start; x <= end; x += 25) {
    if (x === start) ctx.moveTo(x, floorAt(x) - deckDepth);
    else ctx.lineTo(x, floorAt(x) - deckDepth);
  }
  for (let x = end; x >= start; x -= 25) {
    ctx.lineTo(x, floorAt(x) + 2);
  }
  ctx.closePath();
  ctx.fillStyle = deckFill;
  ctx.fill();
  ctx.clip();
  // Perspective receding flagstone seams on the 2.5D top walkway
  ctx.strokeStyle = "rgba(18, 14, 24, 0.34)";
  ctx.lineWidth = 2;
  const firstTile = Math.floor(start / 64) * 64;
  for (let x = firstTile; x <= end + 64; x += 64) {
    const fy = floorAt(x);
    ctx.beginPath();
    ctx.moveTo(x, fy + 2);
    ctx.lineTo(x - 14, fy - deckDepth);
    ctx.stroke();
  }
  // Subtle torchlight/sky sheen gradient across the top deck
  const deckSheen = ctx.createLinearGradient(0, 300, 0, 420);
  deckSheen.addColorStop(0, "rgba(255, 242, 214, 0.18)");
  deckSheen.addColorStop(1, "rgba(10, 10, 18, 0.22)");
  ctx.fillStyle = deckSheen;
  ctx.fillRect(start, 260, end - start, 220);
  ctx.restore();

  // Back horizon edge of the 2.5D deck
  ctx.strokeStyle = "rgba(18, 14, 26, 0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = start; x <= end; x += 25) {
    if (x === start) ctx.moveTo(x, floorAt(x) - deckDepth);
    else ctx.lineTo(x, floorAt(x) - deckDepth);
  }
  ctx.stroke();

  // 2. Vertical carved masonry front face
  ctx.fillStyle = baseFill;
  ctx.beginPath();
  ctx.moveTo(start, 620);
  for (let x = start; x <= end; x += 25) ctx.lineTo(x, floorAt(x));
  ctx.lineTo(end, 620);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.clip();
  if (DUNGEON_TEXTURES.stonePattern) {
    ctx.save();
    ctx.globalAlpha = level === 0 ? 0.68 : 0.24;
    ctx.fillStyle = DUNGEON_TEXTURES.stonePattern;
    ctx.fillRect(start, 240, end - start, 400);
    ctx.restore();
  } else {
    ctx.strokeStyle = brickStroke;
    ctx.lineWidth = 2;
    for (let y = 330; y < 600; y += 30) {
      ctx.beginPath(); ctx.moveTo(start, y); ctx.lineTo(end, y); ctx.stroke();
      const offset = (Math.floor((y - 330) / 30) % 2) * 50;
      for (let x = Math.floor((start - offset) / 100) * 100 + offset; x <= end; x += 100) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 30); ctx.stroke();
      }
    }
  }
  // Vertical depth shadow below the walkway lip (ambient occlusion + ground depth)
  const depthShadow = ctx.createLinearGradient(0, 320, 0, 560);
  depthShadow.addColorStop(0, "rgba(10, 9, 16, 0.16)");
  depthShadow.addColorStop(0.55, "rgba(8, 8, 15, 0.42)");
  depthShadow.addColorStop(1, "rgba(6, 5, 12, 0.78)");
  ctx.fillStyle = depthShadow;
  ctx.fillRect(start, 240, end - start, 380);
  ctx.restore();

  // Crisp beveled overhanging front stone lip
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(10, 8, 16, 0.85)";
  ctx.lineWidth = 10;
  ctx.beginPath();
  for (let x = start; x <= end; x += 25) {
    if (x === start) ctx.moveTo(x, floorAt(x) + 3);
    else ctx.lineTo(x, floorAt(x) + 3);
  }
  ctx.stroke();
  ctx.strokeStyle = topEdge;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  for (let x = start; x <= end; x += 25) {
    if (x === start) ctx.moveTo(x, floorAt(x));
    else ctx.lineTo(x, floorAt(x));
  }
  ctx.stroke();
}

function drawPit(x) {
  const floor = floorAt(x);
  ctx.save();
  // Deep recessed 2.5D chasm opening
  const pitGrad = ctx.createLinearGradient(0, floor - 14, 0, floor + 150);
  pitGrad.addColorStop(0, "#090a12");
  pitGrad.addColorStop(0.65, "#15111d");
  pitGrad.addColorStop(1, "#26141b");
  ctx.fillStyle = pitGrad;
  ctx.fillRect(x, floor - 14, pitWidth, 610 - floor);

  // Recessed side stone cheeks
  ctx.fillStyle = "#3a2e38";
  ctx.fillRect(x, floor - 14, 9, 180);
  ctx.fillStyle = "#261f29";
  ctx.fillRect(x + pitWidth - 9, floor - 14, 9, 180);

  // Gleaming forged spikes at the pit bottom
  for (let px = x + 10; px < x + pitWidth - 16; px += 22) {
    ctx.fillStyle = "#583a44";
    ctx.beginPath();
    ctx.moveTo(px, floor + 114);
    ctx.lineTo(px + 10, floor + 82);
    ctx.lineTo(px + 20, floor + 114);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#b89ca8";
    ctx.beginPath();
    ctx.moveTo(px + 10, floor + 82);
    ctx.lineTo(px + 14, floor + 114);
    ctx.lineTo(px + 10, floor + 114);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#16111e";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(px, floor + 114);
    ctx.lineTo(px + 10, floor + 82);
    ctx.lineTo(px + 20, floor + 114);
    ctx.stroke();
  }
  // Rising eerie mist inside the pit
  const mist = ctx.createLinearGradient(0, floor + 40, 0, floor + 120);
  mist.addColorStop(0, "rgba(120, 168, 184, 0)");
  mist.addColorStop(1, "rgba(120, 168, 184, 0.24)");
  ctx.fillStyle = mist;
  ctx.fillRect(x + 4, floor + 40, pitWidth - 8, 80);

  // Chiseled stone ledge lips
  ctx.fillStyle = "#c99c7c";
  ctx.fillRect(x - 6, floor - 2, 7, 18);
  ctx.fillRect(x + pitWidth - 1, floor - 2, 7, 18);
  ctx.restore();
}

function drawPillar(x) {
  const floor = floorAt(x);
  ctx.save();
  ctx.translate(x, floor - ground);
  ctx.lineJoin = "round";

  // 2.5D ground contact shadow behind plinth
  ctx.fillStyle = "rgba(8, 7, 14, 0.5)";
  ctx.beginPath();
  ctx.ellipse(19, 393, 38, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const pillarSprite = DUNGEON_SPRITES.pillar;
  let flameY = 266;
  if (pillarSprite && (pillarSprite.width || pillarSprite.naturalWidth)) {
    const sw = pillarSprite.width || pillarSprite.naturalWidth;
    const sh = pillarSprite.height || pillarSprite.naturalHeight;
    const drawH = 226;
    const drawW = drawH * (sw / sh);
    ctx.drawImage(pillarSprite, 19 - drawW * 0.5, 395 - drawH, drawW, drawH);
    // Align live torch flame directly in the painted iron sconce basket (~46% down from top of column)
    flameY = 395 - drawH + drawH * 0.455;
  } else {
    // Fallback cylindrical 2.5D shaded stone shaft while sprite loads
    const shaftGrad = ctx.createLinearGradient(0, 0, 38, 0);
    shaftGrad.addColorStop(0, "#463842");
    shaftGrad.addColorStop(0.28, "#9b7a6c");
    shaftGrad.addColorStop(0.55, "#b9927b");
    shaftGrad.addColorStop(0.84, "#6c5458");
    shaftGrad.addColorStop(1, "#352935");
    ctx.fillStyle = shaftGrad;
    ctx.fillRect(0, 186, 38, 206);
    if (DUNGEON_TEXTURES.stonePattern) {
      ctx.save();
      ctx.globalAlpha = 0.26;
      ctx.fillStyle = DUNGEON_TEXTURES.stonePattern;
      ctx.fillRect(0, 186, 38, 206);
      ctx.restore();
    }
    ctx.strokeStyle = "#191321";
    ctx.lineWidth = 2.4;
    ctx.strokeRect(0, 186, 38, 206);
    const capGrad = ctx.createLinearGradient(-7, 0, 45, 0);
    capGrad.addColorStop(0, "#5e4950");
    capGrad.addColorStop(0.35, "#cfa485");
    capGrad.addColorStop(0.8, "#8c6960");
    capGrad.addColorStop(1, "#3e2f3a");
    ctx.fillStyle = capGrad;
    ctx.fillRect(-7, 178, 52, 13);
    ctx.fillRect(-7, 380, 52, 12);
    ctx.strokeRect(-7, 178, 52, 13);
    ctx.strokeRect(-7, 380, 52, 12);
    ctx.fillStyle = "#332630";
    ctx.fillRect(12, 266, 14, 20);
  }

  if (worldLevel === 3 || worldLevel === 4) {
    const pulse = Math.sin(animationTime * 4 + x) * 4;
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const halo = ctx.createRadialGradient(19, flameY - 8, 3, 19, flameY - 8, 58 + pulse);
    halo.addColorStop(0, worldLevel === 3 ? "rgba(150, 244, 248, 0.56)" : "rgba(178, 242, 230, 0.52)");
    halo.addColorStop(1, "rgba(120, 210, 230, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(19, flameY - 8, 62, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = worldLevel === 3 ? "#a6f6f8" : "#c0f2e8";
    ctx.beginPath(); ctx.arc(19, flameY - 8, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#1b1423"; ctx.lineWidth = 1.8; ctx.stroke();
  } else {
    const flicker = Math.sin(animationTime * 9.5 + x) * 2.8;
    // Dynamic warm volumetric torchlight pool centered on the iron sconce
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const halo = ctx.createRadialGradient(19, flameY - 10, 4, 19, flameY - 10, 76 + flicker * 2.4);
    halo.addColorStop(0, "rgba(255, 224, 138, 0.62)");
    halo.addColorStop(0.45, "rgba(248, 142, 52, 0.24)");
    halo.addColorStop(1, "rgba(235, 92, 26, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(19, flameY - 10, 80, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Layered flickering sconce flame
    ctx.fillStyle = "#e87834";
    ctx.beginPath();
    ctx.moveTo(12, flameY + 2);
    ctx.quadraticCurveTo(8, flameY - 13, 19 + flicker, flameY - 29);
    ctx.quadraticCurveTo(30, flameY - 11, 26, flameY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#2b161b"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#ffe896";
    ctx.beginPath();
    ctx.moveTo(15.5, flameY + 1);
    ctx.quadraticCurveTo(13.5, flameY - 9, 19 + flicker * 0.45, flameY - 18);
    ctx.quadraticCurveTo(24.5, flameY - 8, 22.5, flameY + 1);
    ctx.closePath();
    ctx.fill();

    // Rising tiny glowing ember sparks
    for (let e = 0; e < 3; e++) {
      const life = ((animationTime * 1.45 + x * 0.01 + e * 0.33) % 1);
      const ex = 19 + Math.sin(animationTime * 5.2 + e * 2.6 + x) * 8.5;
      const ey = (flameY - 22) - life * 36;
      ctx.fillStyle = `rgba(255, 224, 136, ${(1 - life) * 0.88})`;
      ctx.beginPath(); ctx.arc(ex, ey, 1.7, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawBridge(segment, top = false) {
  const x = segment.base + (segment.answers.length === 3 ? threeChoiceBridgeStart : 620);
  const end = segment.base + 1330;
  const upperY = bridgeHeight(segment) - (top ? upperGap : 0);
  const lipH = 10;

  if (!top && segment.answers.length === 3) {
    const rx1 = segment.base + threeChoiceRampStart;
    const rx2 = x;
    const ry1 = floorAt(rx1);
    const ry2 = upperY;
    ctx.lineJoin = "round";
    // 2.5D cylindrical timber/stone support posts under the middle-lane approach ramp
    for (const frac of [0.38, 0.68, 0.94]) {
      const sx = rx1 + (rx2 - rx1) * frac;
      const sy = ry1 + (ry2 - ry1) * frac + 16;
      const groundY = floorAt(sx);
      if (groundY > sy + 4) {
        const postGrad = ctx.createLinearGradient(sx - 6, 0, sx + 6, 0);
        postGrad.addColorStop(0, "#38262b");
        postGrad.addColorStop(0.45, "#785850");
        postGrad.addColorStop(1, "#2f2026");
        ctx.fillStyle = postGrad;
        ctx.fillRect(sx - 6, sy, 12, groundY - sy);
        ctx.strokeStyle = "#191221";
        ctx.lineWidth = 2;
        ctx.strokeRect(sx - 6, sy, 12, groundY - sy);
      }
    }
    // 2.5D top perspective surface of the sloped ramp
    ctx.beginPath();
    ctx.moveTo(rx1 - 8, ry1 - lipH);
    ctx.lineTo(rx2 - 8, ry2 - lipH);
    ctx.lineTo(rx2, ry2);
    ctx.lineTo(rx1, ry1);
    ctx.closePath();
    ctx.fillStyle = "#b98b6f";
    ctx.fill();
    ctx.strokeStyle = "#2b1e28";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Vertical front beam of the sloped ramp
    ctx.beginPath();
    ctx.moveTo(rx1, ry1);
    ctx.lineTo(rx2, ry2);
    ctx.lineTo(rx2, ry2 + 22);
    ctx.lineTo(rx1, ry1 + 22);
    ctx.closePath();
    ctx.fillStyle = "#563f43";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(rx1, ry1);
    ctx.lineTo(rx2, ry2);
    ctx.lineTo(rx2, ry2 + 6);
    ctx.lineTo(rx1, ry1 + 6);
    ctx.closePath();
    ctx.fillStyle = "#dcb08e";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(rx1, ry1);
    ctx.lineTo(rx2, ry2);
    ctx.lineTo(rx2, ry2 + 22);
    ctx.lineTo(rx1, ry1 + 22);
    ctx.closePath();
    ctx.strokeStyle = "#191221";
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.strokeStyle = "#3a282e";
    ctx.lineWidth = 2;
    for (let i = 1; i < 6; i++) {
      const f = i / 6;
      const px = rx1 + (rx2 - rx1) * f;
      const py = ry1 + (ry2 - ry1) * f;
      ctx.beginPath();
      ctx.moveTo(px, py + 6);
      ctx.lineTo(px, py + 22);
      ctx.stroke();
    }
  }

  const broken = !top && segment.upperHazard === "bridge" && segment.choice === 0 && segment.activatedAt !== null;
  const gap = segment.base + trapOffset;
  const spans = broken ? [[x, gap], [gap + pitWidth, end]] : [[x, end]];
  for (const [start, finish] of spans) {
    const w = finish - start;
    // Soft drop shadow underneath the bridge deck
    ctx.fillStyle = "rgba(10, 8, 16, 0.34)";
    ctx.fillRect(start + 2, upperY + 21, w - 4, 8);

    // 2.5D top perspective deck lip
    ctx.fillStyle = "#ae846c";
    ctx.beginPath();
    ctx.moveTo(start - 6, upperY - lipH);
    ctx.lineTo(finish - 6, upperY - lipH);
    ctx.lineTo(finish, upperY);
    ctx.lineTo(start, upperY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#241926";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Front masonry/timber fascia with stone pattern overlay
    const beamGrad = ctx.createLinearGradient(0, upperY, 0, upperY + 22);
    beamGrad.addColorStop(0, "#765752");
    beamGrad.addColorStop(0.5, "#543e42");
    beamGrad.addColorStop(1, "#35262e");
    ctx.fillStyle = beamGrad;
    ctx.fillRect(start, upperY, w, 22);
    if (DUNGEON_TEXTURES.stonePattern) {
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = DUNGEON_TEXTURES.stonePattern;
      ctx.fillRect(start, upperY, w, 22);
      ctx.restore();
    }
    // Highlighted top cornice
    ctx.fillStyle = "#e0b692";
    ctx.fillRect(start, upperY, w, 5.5);
    ctx.strokeStyle = "#191221";
    ctx.lineWidth = 2.4;
    ctx.strokeRect(start, upperY, w, 22);

    // Plank joints & brass iron rivets
    ctx.strokeStyle = "#31222a";
    ctx.lineWidth = 1.8;
    for (let px = start + 38; px < finish - 8; px += 38) {
      ctx.beginPath(); ctx.moveTo(px, upperY + 5.5); ctx.lineTo(px, upperY + 22); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px, upperY); ctx.lineTo(px - 6, upperY - lipH); ctx.stroke();
      ctx.fillStyle = "#d9b47a";
      ctx.beginPath(); ctx.arc(px - 8, upperY + 13, 1.8, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (!top && segment.upperHazard === "bridge") {
    const elapsed = broken ? Math.min(animationTime - segment.activatedAt, 1.4) : 0;
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.translate(gap + 15 + i * 30, upperY + 6 + elapsed * elapsed * (55 + i * 12));
      ctx.rotate(elapsed * (i % 2 ? 1.4 : -1.1));
      ctx.fillStyle = "#b58262"; ctx.fillRect(-14, 0, 27, 11);
      ctx.fillStyle = "#dfba94"; ctx.fillRect(-14, 0, 27, 3.5);
      ctx.strokeStyle = "#191221"; ctx.lineWidth = 2; ctx.strokeRect(-14, 0, 27, 11);
      ctx.restore();
    }
  }
}

function drawTrapdoor(segment) {
  const x = segment.base + trapOffset;
  const y = floorAt(x);
  const opened = segment.choice === 1 && segment.activatedAt !== null;
  const angle = opened ? Math.min((animationTime - segment.activatedAt) * 5, 1.35) : 0;
  // Recessed dark pit lip seam under closed doors
  if (!opened) {
    ctx.save();
    ctx.fillStyle = "rgba(10, 7, 16, 0.55)";
    ctx.fillRect(x - 2, y - 9, pitWidth + 4, 16);
    ctx.restore();
  }
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side === -1 ? x : x + pitWidth, y);
    ctx.rotate(side === -1 ? angle : -angle);
    const rx = side === -1 ? 0 : -pitWidth / 2;
    const rw = pitWidth / 2;
    // Aged oak plank door with beveled top trim
    const woodGrad = ctx.createLinearGradient(0, -7, 0, 8);
    woodGrad.addColorStop(0, "#a87650");
    woodGrad.addColorStop(0.45, "#6b4733");
    woodGrad.addColorStop(1, "#3b2622");
    ctx.fillStyle = woodGrad;
    ctx.fillRect(rx, -7, rw, 15);
    ctx.fillStyle = "rgba(255, 226, 182, 0.34)";
    ctx.fillRect(rx + 2, -6, rw - 4, 3);
    // Plank joint lines
    ctx.strokeStyle = "rgba(22, 13, 18, 0.55)";
    ctx.lineWidth = 1.4;
    for (let px = rx + 22; px < rx + rw - 10; px += 22) {
      ctx.beginPath(); ctx.moveTo(px, -6); ctx.lineTo(px, 7); ctx.stroke();
    }
    // Wrought-iron reinforcement strap & hinge knuckle
    ctx.fillStyle = "#3a343f";
    ctx.fillRect(rx + 4, -2, rw - 8, 5);
    ctx.strokeStyle = "#16111e";
    ctx.lineWidth = 2.2;
    ctx.strokeRect(rx, -7, rw, 15);
    // Forged bronze hinge pin & iron studs
    ctx.fillStyle = "#d9a95c";
    ctx.beginPath();
    ctx.arc(side === -1 ? 6 : -6, 0.5, 3.2, 0, Math.PI * 2);
    ctx.arc(side === -1 ? rw - 12 : -rw + 12, 0.5, 2.3, 0, Math.PI * 2);
    ctx.arc(side === -1 ? rw * 0.5 : -rw * 0.5, 0.5, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawDog(segment) {
  const x = segment.base + trapOffset + 70;
  const y = bridgeHeight(segment);
  const chosen = segment.choice === 0;
  const safe = chosen && segment.correct;
  const moving = safe || (chosen && segment.activatedAt !== null);
  const motion = safe ? Math.min(125, (animationTime - segment.choiceTime) * 100)
    : segment.activatedAt !== null && chosen ? -Math.min(80, (animationTime - segment.activatedAt) * 240) : 0;
  const gallop = Math.sin(animationTime * 16);
  const bounce = moving ? Math.abs(gallop) * 6.5 : Math.sin(animationTime * 3.8) * 1.4;
  const stretchX = moving ? 1 + gallop * 0.075 : 1 + Math.sin(animationTime * 3.8) * 0.018;
  const stretchY = moving ? 1 - gallop * 0.065 : 1 - Math.sin(animationTime * 3.8) * 0.018;
  const tilt = moving ? (safe ? 0.09 + gallop * 0.06 : -0.11 - gallop * 0.06) : 0;

  ctx.save();
  ctx.translate(x + motion, y);
  // 2.5D grounded contact shadow (expands/contracts with hound gallop)
  const shScale = Math.max(0.7, 1 - bounce * 0.03);
  ctx.fillStyle = "rgba(8, 6, 14, 0.5)";
  ctx.beginPath();
  ctx.ellipse(0, -1, 36 * shScale, 7.5 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();

  const houndSprite = DUNGEON_SPRITES.hound;
  if (houndSprite && (houndSprite.width || houndSprite.naturalWidth)) {
    const sw = houndSprite.width || houndSprite.naturalWidth;
    const sh = houndSprite.height || houndSprite.naturalHeight;
    const drawH = 68;
    const drawW = drawH * (sw / sh);
    ctx.save();
    ctx.translate(0, -bounce);
    ctx.rotate(tilt);
    ctx.scale((safe ? -1 : 1) * stretchX, stretchY);
    ctx.drawImage(houndSprite, -drawW * 0.52, -drawH + 5, drawW, drawH);
    // Subtle glowing amber guard-hound eye glint when alert/charging
    if (!safe) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const eyeGlow = ctx.createRadialGradient(-drawW * 0.25, -drawH * 0.65, 0.5, -drawW * 0.25, -drawH * 0.65, 8);
      eyeGlow.addColorStop(0, "rgba(255, 222, 120, 0.85)");
      eyeGlow.addColorStop(1, "rgba(255, 110, 30, 0)");
      ctx.fillStyle = eyeGlow;
      ctx.beginPath(); ctx.arc(-drawW * 0.25, -drawH * 0.65, 8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  // Fallback vector guard hound
  const stride = moving ? Math.sin(animationTime * 15) * 5 : 0;
  ctx.strokeStyle = "#3e2d2b"; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-20, -18); ctx.lineTo(-22 + stride, -2); ctx.moveTo(12, -18); ctx.lineTo(15 - stride, -2); ctx.moveTo(22, -30); ctx.lineTo(37, -42 + Math.sin(animationTime * 7) * 4); ctx.stroke();
  ctx.fillStyle = "#90674e"; ctx.beginPath(); ctx.ellipse(0, -28, 29, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#a47d5e"; ctx.beginPath(); ctx.ellipse(-25, -36, 16, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#553d34"; ctx.beginPath(); ctx.moveTo(-35, -47); ctx.lineTo(-22, -48); ctx.lineTo(-22, -32); ctx.closePath(); ctx.fill();
  ctx.fillRect(-43, -34, 14, 8);
  ctx.fillStyle = "#e7d4a9"; ctx.fillRect(-32, -40, 4, 4);
  ctx.fillStyle = "#302a2b"; ctx.fillRect(-31, -39, 2, 2); ctx.fillRect(-44, -33, 4, 4);
  ctx.fillStyle = "#b65848"; ctx.fillRect(-15, -42, 4, 23);
  ctx.restore();
}

function drawIronChain(x1, y1, x2, y2, linkStep = 9) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) return;
  const ang = Math.atan2(dy, dx);
  ctx.save();
  ctx.translate(x1, y1);
  ctx.rotate(ang);
  for (let d = 4; d < dist; d += linkStep) {
    const alt = Math.floor(d / linkStep) % 2 === 0;
    const rx = linkStep * 0.62;
    const ry = alt ? 3.2 : 1.7;
    ctx.strokeStyle = "#16111e";
    ctx.lineWidth = 4.6;
    ctx.beginPath(); ctx.ellipse(d, 0, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = alt ? "#9a9099" : "#6c636e";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(d, 0, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

function drawBoulder(segment) {
  const x = segment.base + trapOffset + 70;
  const floor = floorAt(x);
  const triggered = segment.choice === 1 && segment.activatedAt !== null;
  const elapsed = triggered ? animationTime - segment.activatedAt : 0;
  const drop = Math.min(elapsed * 260, 70);
  const roll = triggered ? (elapsed < .3 ? -elapsed * 220 : -66 + (elapsed - .3) * speed) : 0;
  const bx = x + roll;
  const by = floor - 102 + drop;

  ctx.save();
  // Ground cast shadow under boulder
  const hRatio = Math.max(0.35, 1 - (floor - by - 30) / 150);
  ctx.fillStyle = `rgba(10, 8, 16, ${(0.5 * hRatio).toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(bx, floor - 1, 32 * hRatio, 7.5 * hRatio, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!triggered) {
    // Forged iron chain holding the boulder suspended above the passage
    drawIronChain(x, floor - 218, x, floor - 130, 9);
    ctx.fillStyle = "#362d38";
    ctx.strokeStyle = "#16111e";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x - 10, floor - 137, 20, 9, 3); ctx.fill(); ctx.stroke();
  }
  ctx.translate(bx, by);
  ctx.rotate(triggered ? (elapsed < 0.3 ? -elapsed * 6.5 : -1.95 + (elapsed - 0.3) * 5.2) : Math.sin(animationTime * 1.4 + x) * 0.04);

  const boulderSprite = DUNGEON_SPRITES.boulder;
  if (boulderSprite && (boulderSprite.width || boulderSprite.naturalWidth)) {
    const size = 68;
    ctx.drawImage(boulderSprite, -size * 0.5, -size * 0.5, size, size);
  } else {
    const bGrad = ctx.createRadialGradient(-10, -10, 4, 0, 0, 32);
    bGrad.addColorStop(0, "#b8a390");
    bGrad.addColorStop(0.55, "#6f5f5a");
    bGrad.addColorStop(1, "#2f272e");
    ctx.fillStyle = bGrad;
    ctx.beginPath(); ctx.arc(0, 0, 31, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#1b1423"; ctx.lineWidth = 3; ctx.stroke();
  }
  ctx.restore();
}

function drawPendulum(segment) {
  const x = segment.base + trapOffset + 70;
  const y = bridgeHeight(segment);
  const safe = segment.choice === 0 && segment.correct;
  const triggered = segment.choice === 0 && segment.activatedAt !== null;
  const elapsed = triggered ? animationTime - segment.activatedAt : 0;
  const length = safe ? Math.max(46, 122 - (animationTime - segment.choiceTime) * 100) : 122;
  const angle = triggered ? Math.sin(Math.min(elapsed * 5, Math.PI)) * -0.78 : Math.sin(animationTime * 2.1 + x * 0.01) * 0.14;
  ctx.save();
  ctx.translate(x, y - 150);
  // Heavy riveted wrought-iron ceiling pivot mount
  const mountGrad = ctx.createLinearGradient(-20, -10, 20, 8);
  mountGrad.addColorStop(0, "#5c505c");
  mountGrad.addColorStop(1, "#251e29");
  ctx.fillStyle = mountGrad;
  ctx.strokeStyle = "#16111e"; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.roundRect(-20, -10, 40, 15, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#d9a95c";
  ctx.beginPath(); ctx.arc(-12, -2.5, 2.4, 0, Math.PI * 2); ctx.arc(12, -2.5, 2.4, 0, Math.PI * 2); ctx.fill();

  ctx.rotate(angle);
  // Forged iron chain suspending the crescent axe blade
  drawIronChain(0, 2, 0, length - 14, 9);

  const pendulumSprite = DUNGEON_SPRITES.pendulum;
  if (pendulumSprite && (pendulumSprite.width || pendulumSprite.naturalWidth)) {
    // Subtle metallic slash arc when swinging at full speed
    if (triggered && elapsed < 0.7) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.strokeStyle = "rgba(224, 240, 255, 0.38)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, length + 4, 30, 0.15, Math.PI - 0.15);
      ctx.stroke();
      ctx.restore();
    }
    const sw = pendulumSprite.width || pendulumSprite.naturalWidth;
    const sh = pendulumSprite.height || pendulumSprite.naturalHeight;
    const drawH = 62;
    const drawW = drawH * (sw / sh);
    // Attach blade's top mounting ring cleanly at the chain end
    ctx.drawImage(pendulumSprite, -drawW * 0.5, length - 20, drawW, drawH);
  } else {
    const pGrad = ctx.createRadialGradient(-7, length - 7, 3, 0, length, 23);
    pGrad.addColorStop(0, "#d8c8b8");
    pGrad.addColorStop(0.45, "#6b616a");
    pGrad.addColorStop(1, "#29232d");
    ctx.fillStyle = pGrad;
    ctx.beginPath(); ctx.arc(0, length, 22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#191221"; ctx.lineWidth = 3; ctx.stroke();
  }
  ctx.restore();
}

function drawFlameTrap(segment) {
  const x = segment.base + trapOffset;
  const y = floorAt(x);
  const triggered = segment.choice === 1 && segment.activatedAt !== null;
  ctx.save();
  // Carved stone & forged wrought-iron floor furnace grate
  const rimGrad = ctx.createLinearGradient(0, y - 9, 0, y + 8);
  rimGrad.addColorStop(0, "#7f6a64");
  rimGrad.addColorStop(0.45, "#42353d");
  rimGrad.addColorStop(1, "#231c26");
  ctx.fillStyle = rimGrad;
  ctx.beginPath(); ctx.roundRect(x - 3, y - 8, pitWidth + 6, 16, 4); ctx.fill();
  ctx.strokeStyle = "#16111e"; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = "rgba(255, 220, 178, 0.32)";
  ctx.fillRect(x, y - 7, pitWidth, 2.5);

  // Glowing ember bed under iron grate bars
  for (let i = 0; i < 7; i++) {
    const px = x + 10 + i * 25;
    const pulse = 0.7 + 0.3 * Math.sin(animationTime * 7 + i * 1.9);
    ctx.fillStyle = "#16101b";
    ctx.fillRect(px, y - 4, 15, 7);
    ctx.fillStyle = triggered
      ? `rgba(255, 198, 86, ${(0.85 + 0.15 * pulse).toFixed(2)})`
      : `rgba(240, 108, 42, ${(0.38 + 0.25 * pulse).toFixed(2)})`;
    ctx.fillRect(px + 2, y - 2.5, 11, 4);
    // Cross iron grate bar
    ctx.fillStyle = "#3a313a";
    ctx.fillRect(px + 6.5, y - 4, 2, 7);

    if (triggered) {
      const age = animationTime - segment.activatedAt;
      const height = Math.min(1, age * 5.2) * (76 + Math.sin(animationTime * 19 + i * 2.1) * 16);
      const sway = Math.sin(animationTime * 15 + i * 1.7) * 5;
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const fHalo = ctx.createRadialGradient(px + 7, y - height * 0.42, 3, px + 7, y - height * 0.42, 42);
      fHalo.addColorStop(0, "rgba(255, 196, 86, 0.52)");
      fHalo.addColorStop(0.5, "rgba(246, 98, 28, 0.24)");
      fHalo.addColorStop(1, "rgba(255, 72, 16, 0)");
      ctx.fillStyle = fHalo;
      ctx.beginPath(); ctx.arc(px + 7, y - height * 0.42, 42, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Outer crimson-orange flame tongue
      ctx.fillStyle = "#d94e22";
      ctx.beginPath();
      ctx.moveTo(px - 3, y - 1);
      ctx.quadraticCurveTo(px - 6, y - height * 0.48, px + 7 + sway, y - height);
      ctx.quadraticCurveTo(px + 21, y - height * 0.44, px + 18, y - 1);
      ctx.closePath();
      ctx.fill();
      // Mid bright amber flame
      ctx.fillStyle = "#f59d34";
      ctx.beginPath();
      ctx.moveTo(px + 1, y - 1);
      ctx.quadraticCurveTo(px, y - height * 0.36, px + 7 + sway * 0.6, y - height * 0.76);
      ctx.quadraticCurveTo(px + 15, y - height * 0.34, px + 14, y - 1);
      ctx.closePath();
      ctx.fill();
      // Hot white-gold inner core
      ctx.fillStyle = "#fff1ad";
      ctx.beginPath();
      ctx.moveTo(px + 4, y - 1);
      ctx.quadraticCurveTo(px + 4, y - height * 0.22, px + 7 + sway * 0.25, y - height * 0.46);
      ctx.quadraticCurveTo(px + 11, y - height * 0.22, px + 10, y - 1);
      ctx.closePath();
      ctx.fill();
    } else {
      // Subtle warning heat-ember spark rising from idle coals
      const sparkLife = (animationTime * 0.9 + i * 0.29) % 1;
      const sx = px + 7 + Math.sin(animationTime * 4 + i) * 4;
      const sy = y - 5 - sparkLife * 22;
      ctx.fillStyle = `rgba(255, 174, 82, ${((1 - sparkLife) * 0.65).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(sx, sy, 1.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawCeilingTrap(segment) {
  const x = segment.base + trapOffset + 70;
  const y = bridgeHeight(segment);
  const triggered = segment.choice === 0 && segment.activatedAt !== null;
  const elapsed = triggered ? animationTime - segment.activatedAt : 0;
  const drop = Math.min(elapsed * 480, 102);
  const blockY = y - 180 + drop;

  ctx.save();
  // Warning shadow on bridge below ceiling crusher (darkens and tightens as it slams down)
  const dropFrac = drop / 102;
  ctx.fillStyle = `rgba(10, 8, 16, ${(0.34 + dropFrac * 0.28).toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(x, y - 1, 52 * (0.85 + dropFrac * 0.25), 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Twin forged iron chains suspending the crusher slab from the ceiling
  drawIronChain(x - 36, blockY - 125, x - 36, blockY - 26, 9);
  drawIronChain(x + 36, blockY - 125, x + 36, blockY - 26, 9);

  ctx.translate(x, blockY);
  const crusherSprite = DUNGEON_SPRITES.crusher;
  if (crusherSprite && (crusherSprite.width || crusherSprite.naturalWidth)) {
    const sw = crusherSprite.width || crusherSprite.naturalWidth;
    const sh = crusherSprite.height || crusherSprite.naturalHeight;
    const drawW = 114;
    const drawH = drawW * (sh / sw);
    ctx.drawImage(crusherSprite, -drawW * 0.5, -drawH * 0.54, drawW, drawH);
  } else {
    const slabGrad = ctx.createLinearGradient(0, -30, 0, 18);
    slabGrad.addColorStop(0, "#75656d");
    slabGrad.addColorStop(1, "#3d333d");
    ctx.fillStyle = slabGrad;
    ctx.fillRect(-48, -30, 96, 46);
    ctx.strokeStyle = "#191221"; ctx.lineWidth = 3; ctx.strokeRect(-48, -30, 96, 46);
    ctx.fillStyle = "#9d929c";
    for (let sx = -36; sx <= 36; sx += 24) {
      ctx.beginPath(); ctx.moveTo(sx - 6, 16); ctx.lineTo(sx, 26); ctx.lineTo(sx + 6, 16); ctx.closePath();
      ctx.fill(); ctx.strokeStyle = "#191221"; ctx.lineWidth = 1.5; ctx.stroke();
    }
  }
  ctx.restore();
}

function drawNetTrap(segment) {
  const x = segment.base + trapOffset + 55;
  const y = floorAt(x);
  const triggered = segment.choice === 1 && segment.activatedAt !== null;
  const elapsed = triggered ? animationTime - segment.activatedAt : 0;
  const drop = Math.min(elapsed * 420, 112);
  const netX = x + (triggered ? Math.max(0, elapsed - 0.2) * speed : 0);
  const netY = y - 190 + drop;
  const sway = triggered ? Math.sin(elapsed * 12) * 0.06 : Math.sin(animationTime * 2.2 + x * 0.01) * 0.04;

  ctx.save();
  // Cast ground warning shadow
  ctx.fillStyle = "rgba(10, 8, 16, 0.3)";
  ctx.beginPath();
  ctx.ellipse(netX, y - 1, 46, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Suspension rope to ceiling before release
  if (!triggered) {
    ctx.strokeStyle = "#1b1423"; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(netX, netY - 78); ctx.lineTo(netX, netY - 26); ctx.stroke();
    ctx.strokeStyle = "#c9a574"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(netX, netY - 78); ctx.lineTo(netX, netY - 26); ctx.stroke();
  }

  ctx.translate(netX, netY);
  ctx.rotate(sway);
  ctx.lineCap = "round"; ctx.lineJoin = "round";

  // Subtle translucent woven backdrop tint so net reads clearly against busy crypt backgrounds
  ctx.fillStyle = "rgba(28, 20, 16, 0.24)";
  ctx.beginPath();
  ctx.moveTo(-48, -24);
  ctx.quadraticCurveTo(0, -16, 48, -24);
  ctx.quadraticCurveTo(54, 14, 46, 46);
  ctx.quadraticCurveTo(0, 56, -46, 46);
  ctx.quadraticCurveTo(-54, 14, -48, -24);
  ctx.closePath();
  ctx.fill();

  // Woven diamond hemp ropes with dark ink contour + warm rope fiber highlight
  const drawRopeMesh = (strokeColor, width) => {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = width;
    for (let i = -3; i <= 3; i++) {
      const topX = i * 15;
      ctx.beginPath();
      ctx.moveTo(topX, -22 + Math.abs(i) * 1.1);
      ctx.quadraticCurveTo(topX * 1.06, 12, topX * 0.96, 48 - Math.abs(i) * 1.4);
      ctx.stroke();
    }
    for (let r = 0; r <= 4; r++) {
      const ry = -22 + r * 17;
      ctx.beginPath();
      ctx.moveTo(-48, ry);
      ctx.quadraticCurveTo(0, ry + 8, 48, ry);
      ctx.stroke();
    }
    // Outer thicker braided border rope
    ctx.lineWidth = width * 1.5;
    ctx.beginPath();
    ctx.moveTo(-48, -24);
    ctx.quadraticCurveTo(0, -16, 48, -24);
    ctx.quadraticCurveTo(54, 14, 46, 46);
    ctx.quadraticCurveTo(0, 56, -46, 46);
    ctx.quadraticCurveTo(-54, 14, -48, -24);
    ctx.closePath();
    ctx.stroke();
  };
  drawRopeMesh("#1b131c", 4.2);
  drawRopeMesh("#d4b07c", 2.0);

  // Forged iron corner sinker weights
  for (const [wx, wy] of [[-46, 46], [46, 46], [-48, -24], [48, -24]]) {
    ctx.fillStyle = "#5a525e";
    ctx.strokeStyle = "#16111e";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(wx, wy, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#d9b47a";
    ctx.beginPath(); ctx.arc(wx - 1.5, wy - 1.5, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawSandTrap(segment) {
  const x = segment.base + trapOffset + 70;
  const y = bridgeHeight(segment);
  const triggered = segment.choice === 0 && segment.activatedAt !== null;
  ctx.save();
  // Carved sandstone & bronze floor vent pedestal
  const ventGrad = ctx.createLinearGradient(x - 28, y - 13, x + 28, y);
  ventGrad.addColorStop(0, "#634c3e");
  ventGrad.addColorStop(0.5, "#9c7b5c");
  ventGrad.addColorStop(1, "#4a3730");
  ctx.fillStyle = ventGrad;
  ctx.strokeStyle = "#191221"; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.roundRect(x - 28, y - 12, 56, 12, [4, 4, 0, 0]); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#e0be8a";
  ctx.fillRect(x - 25, y - 11, 50, 2.5);
  // Slotted bronze sand vents
  ctx.fillStyle = "#24191e";
  for (let vx = x - 18; vx <= x + 14; vx += 10) {
    ctx.fillRect(vx, y - 7, 6, 4);
  }
  // Idle drifting desert dust grains above the vent
  if (!triggered) {
    for (let i = 0; i < 4; i++) {
      const p = (animationTime * 1.1 + i * 0.25) % 1;
      const sx = x + Math.sin(animationTime * 5 + i * 2) * (10 + p * 12);
      const sy = y - 13 - p * 26;
      ctx.fillStyle = `rgba(235, 202, 142, ${((1 - p) * 0.65).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(sx, sy, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Erupting layered volumetric sandstorm vortex funnel
  const age = animationTime - segment.activatedAt;
  const grow = Math.min(1, age * 4.5);
  ctx.translate(x + Math.max(0, age - 0.25) * speed, y);
  const coneGrad = ctx.createLinearGradient(0, 0, 0, -110 * grow);
  coneGrad.addColorStop(0, "rgba(218, 178, 114, 0.72)");
  coneGrad.addColorStop(0.55, "rgba(235, 198, 134, 0.45)");
  coneGrad.addColorStop(1, "rgba(245, 214, 158, 0.08)");
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.quadraticCurveTo(-36 * grow, -55 * grow, -48 * grow, -112 * grow);
  ctx.lineTo(48 * grow, -112 * grow);
  ctx.quadraticCurveTo(36 * grow, -55 * grow, 16, 0);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 6; i++) {
    const height = (14 + i * 18) * grow;
    const sway = Math.sin(age * 10 + i * 1.4) * (7 + i * 1.5);
    const rx = (18 + i * 6.5) * grow;
    ctx.strokeStyle = "#3b2920";
    ctx.lineWidth = 6.5;
    ctx.beginPath(); ctx.ellipse(sway, -height, rx, 7.5, 0, 0, Math.PI * 1.55); ctx.stroke();
    ctx.strokeStyle = i % 2 === 0 ? "#edd098" : "#d4a668";
    ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.ellipse(sway, -height, rx, 7.5, 0, 0, Math.PI * 1.55); ctx.stroke();
  }
  ctx.restore();
}

function drawLightningTrap(segment, top = false) {
  const x = segment.base + trapOffset + 35;
  const y = bridgeHeight(segment) - (top ? upperGap : 0);
  const triggered = segment.choice === (top ? 2 : 0) && segment.activatedAt !== null;
  const coilY = y - 165;

  ctx.save();
  // Ornate wrought-iron & copper ceiling arcane Tesla emitter
  const baseGrad = ctx.createLinearGradient(x - 24, coilY, x + 24, coilY);
  baseGrad.addColorStop(0, "#3a3044");
  baseGrad.addColorStop(0.5, "#746482");
  baseGrad.addColorStop(1, "#2a2234");
  ctx.fillStyle = baseGrad;
  ctx.strokeStyle = "#16111e"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.roundRect(x - 26, coilY - 4, 52, 16, 4); ctx.fill(); ctx.stroke();
  // Copper coil rings
  ctx.fillStyle = "#c98b5a";
  ctx.fillRect(x - 16, coilY + 12, 32, 6);
  ctx.strokeRect(x - 16, coilY + 12, 32, 6);
  // Glowing arcane rune crystal prism
  const pulse = 0.72 + 0.28 * Math.sin(animationTime * 7 + x);
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const cGlow = ctx.createRadialGradient(x, coilY + 22, 2, x, coilY + 22, triggered ? 46 : 24);
  cGlow.addColorStop(0, "rgba(214, 232, 255, 0.85)");
  cGlow.addColorStop(0.45, "rgba(148, 126, 255, 0.45)");
  cGlow.addColorStop(1, "rgba(120, 96, 240, 0)");
  ctx.fillStyle = cGlow;
  ctx.beginPath(); ctx.arc(x, coilY + 22, triggered ? 46 : 24, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  ctx.fillStyle = triggered ? "#eef6ff" : `rgba(196, 186, 255, ${pulse.toFixed(2)})`;
  ctx.strokeStyle = "#1b1428"; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 8, coilY + 18);
  ctx.lineTo(x + 8, coilY + 18);
  ctx.lineTo(x, coilY + 32);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  if (!triggered) {
    ctx.restore();
    return;
  }
  const age = animationTime - segment.activatedAt;
  if (age > 0.85 || Math.floor(age * 22) % 4 === 3) {
    ctx.restore();
    return;
  }
  const jitter = Math.sin(animationTime * 90) * 6;
  const pts = [
    [x, coilY + 30],
    [x + 15 + jitter, y - 108],
    [x - 13 - jitter * 0.7, y - 78],
    [x + 14 + jitter * 0.5, y - 46],
    [x - 6, y - 2]
  ];
  // Outer violet bloom pass
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  ctx.strokeStyle = "rgba(154, 134, 255, 0.65)";
  ctx.lineWidth = 14;
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath();
  pts.forEach(([px, py], idx) => idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py));
  ctx.stroke();
  // Ground impact flash burst
  const hitGlow = ctx.createRadialGradient(x - 4, y - 4, 2, x - 4, y - 4, 34);
  hitGlow.addColorStop(0, "rgba(255, 252, 232, 0.92)");
  hitGlow.addColorStop(0.45, "rgba(162, 146, 255, 0.5)");
  hitGlow.addColorStop(1, "rgba(120, 90, 240, 0)");
  ctx.fillStyle = hitGlow;
  ctx.beginPath(); ctx.arc(x - 4, y - 4, 34, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Sharp core lightning & side branch
  ctx.strokeStyle = "#c8c6ff"; ctx.lineWidth = 5.5;
  ctx.beginPath();
  pts.forEach(([px, py], idx) => idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py));
  ctx.stroke();
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.strokeStyle = "#d8d6ff"; ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(pts[2][0], pts[2][1]);
  ctx.lineTo(pts[2][0] - 20, pts[2][1] + 18);
  ctx.lineTo(pts[2][0] - 10, pts[2][1] + 34);
  ctx.stroke();
  ctx.restore();
}

function drawWaveTrap(segment) {
  const x = segment.base + trapOffset + 125;
  const y = floorAt(x);
  const triggered = segment.choice === 1 && segment.activatedAt !== null;
  const raised = segment.choice === 1 && segment.correct ? Math.min((animationTime - segment.choiceTime) * 150, 125) : 0;

  ctx.save();
  // Ground contact shadow under sluice gate
  ctx.fillStyle = "rgba(8, 6, 14, 0.45)";
  ctx.beginPath();
  ctx.ellipse(x, y, 42, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const portcullisSprite = DUNGEON_SPRITES.portcullis;
  if (portcullisSprite && (portcullisSprite.width || portcullisSprite.naturalWidth)) {
    const sw = portcullisSprite.width || portcullisSprite.naturalWidth;
    const sh = portcullisSprite.height || portcullisSprite.naturalHeight;
    const drawH = 122;
    const drawW = drawH * (sw / sh);
    // Lifting chains above portcullis
    drawIronChain(x - drawW * 0.28, y - drawH - raised - 70, x - drawW * 0.28, y - drawH - raised + 6, 9);
    drawIronChain(x + drawW * 0.28, y - drawH - raised - 70, x + drawW * 0.28, y - drawH - raised + 6, 9);
    ctx.drawImage(portcullisSprite, x - drawW * 0.5, y - drawH - raised + 2, drawW, drawH);
  } else {
    ctx.fillStyle = "#53656b"; ctx.fillRect(x - 30, y - 115 - raised, 60, 115);
    ctx.strokeStyle = "#92a9a8"; ctx.lineWidth = 4; ctx.strokeRect(x - 30, y - 115 - raised, 60, 115);
    for (let i = -20; i <= 20; i += 20) {
      ctx.beginPath(); ctx.moveTo(x + i, y - 110 - raised); ctx.lineTo(x + i, y - raised); ctx.stroke();
    }
  }

  if (!triggered) {
    ctx.restore();
    return;
  }

  // Painterly rushing dungeon flood wave with layered foam crest & spray droplets
  const age = animationTime - segment.activatedAt;
  const front = x - Math.min(age * 270, 110) + Math.max(0, age - 0.4) * speed;
  const waveGrad = ctx.createLinearGradient(0, y - 88, 0, y);
  waveGrad.addColorStop(0, "#7ec5d4");
  waveGrad.addColorStop(0.45, "#3d7a94");
  waveGrad.addColorStop(1, "#1c435c");
  ctx.fillStyle = waveGrad;
  ctx.beginPath();
  ctx.moveTo(front - 54, y);
  ctx.quadraticCurveTo(front - 60, y - 72, front - 18, y - 82);
  ctx.quadraticCurveTo(front + 14, y - 88, front + 28, y - 36);
  ctx.lineTo(front + 64, y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#162636"; ctx.lineWidth = 2.6; ctx.stroke();

  // Inner translucent swirling wave curl highlight
  ctx.fillStyle = "rgba(182, 236, 240, 0.34)";
  ctx.beginPath();
  ctx.moveTo(front - 42, y - 6);
  ctx.quadraticCurveTo(front - 40, y - 58, front - 10, y - 64);
  ctx.quadraticCurveTo(front + 8, y - 62, front + 12, y - 26);
  ctx.closePath();
  ctx.fill();

  // Foaming white-aqua crest & flying spray droplets
  ctx.strokeStyle = "#e4f9f7"; ctx.lineWidth = 4.5; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(front - 52, y - 4);
  ctx.quadraticCurveTo(front - 58, y - 70, front - 18, y - 80);
  ctx.quadraticCurveTo(front + 10, y - 84, front + 22, y - 42);
  ctx.stroke();
  ctx.fillStyle = "#e8fbfa";
  for (let i = 0; i < 6; i++) {
    const dx = front - 48 + i * 16 + Math.sin(animationTime * 14 + i) * 5;
    const dy = y - 72 - Math.abs(Math.cos(animationTime * 11 + i * 1.3)) * 18;
    ctx.beginPath(); ctx.arc(dx, dy, 2.5 + (i % 2), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawVortexTrap(segment) {
  const x = segment.base + trapOffset + 55;
  const y = floorAt(x);
  const triggered = segment.choice === 1 && segment.activatedAt !== null;
  const age = triggered ? animationTime - segment.activatedAt : 0;
  const vx = x + (triggered ? Math.max(0, age - 0.2) * speed : 0);
  const vy = y - (triggered ? 40 : 6);

  ctx.save();
  ctx.translate(vx, vy);
  // Luminous arcane rune glow aura
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const rGlow = ctx.createRadialGradient(0, 0, 4, 0, 0, triggered ? 58 : 34);
  rGlow.addColorStop(0, "rgba(182, 248, 232, 0.72)");
  rGlow.addColorStop(0.45, "rgba(146, 114, 236, 0.42)");
  rGlow.addColorStop(1, "rgba(96, 62, 180, 0)");
  ctx.fillStyle = rGlow;
  ctx.beginPath();
  ctx.ellipse(0, 0, triggered ? 58 : 36, triggered ? 46 : 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Concentric spinning rune vortex arcs
  const rings = triggered ? 5 : 2;
  ctx.lineCap = "round";
  for (let i = 0; i < rings; i++) {
    const rx = (triggered ? 16 : 20) + i * (triggered ? 10 : 9);
    const ry = (triggered ? 10 : 5) + i * (triggered ? 7.5 : 3);
    const rot = animationTime * (triggered ? 4.2 : 2.1) * (i % 2 === 0 ? 1 : -1) + i * 1.1;
    ctx.strokeStyle = "#1c132d";
    ctx.lineWidth = triggered ? 6 : 3.6;
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, rot, 0, Math.PI * 1.45); ctx.stroke();
    ctx.strokeStyle = i % 2 === 0 ? "#c3a8ff" : "#8ef0d8";
    ctx.lineWidth = triggered ? 3 : 1.9;
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, rot, 0, Math.PI * 1.45); ctx.stroke();
  }
  // Orbiting arcane star motes
  const motes = triggered ? 6 : 3;
  ctx.fillStyle = "#eefef8";
  for (let i = 0; i < motes; i++) {
    const a = animationTime * (triggered ? 5.5 : 2.5) + i * (Math.PI * 2 / motes);
    const mx = Math.cos(a) * (triggered ? 34 : 24);
    const my = Math.sin(a) * (triggered ? 24 : 7);
    ctx.beginPath(); ctx.arc(mx, my, triggered ? 2.6 : 1.7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawSign(x, y, label, top, phase, direction = top ? "↑ OBEN" : "↓ UNTEN") {
  ctx.save();
  ctx.translate(x + 75, y);
  ctx.rotate(Math.sin(animationTime * 2.2 + phase) * 0.038);
  ctx.lineJoin = "round";

  // Forged iron hanging chain links suspending the plaque
  const chainX = top ? [-47, 47] : [-50, 50];
  for (const cx of chainX) {
    for (let cy = -26; cy <= -4; cy += 7) {
      ctx.strokeStyle = "#14101c";
      ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.ellipse(cx, cy, 2.4, 4.2, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "#8f858d";
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(cx, cy, 2.4, 4.2, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }

  const signSprite = top ? DUNGEON_SPRITES.signUpper : DUNGEON_SPRITES.signLower;
  if (signSprite && (signSprite.width || signSprite.naturalWidth)) {
    const drawW = top ? 184 : 178;
    const drawH = top ? 62 : 52;
    const drawY = top ? -14 : -4;
    // Soft 2.5D shadow cast behind hanging plaque
    ctx.fillStyle = "rgba(8, 6, 14, 0.56)";
    ctx.beginPath();
    ctx.roundRect(-drawW * 0.48 + 4, 2, drawW * 0.96, 46, 9);
    ctx.fill();
    ctx.drawImage(signSprite, -drawW * 0.5, drawY, drawW, drawH);

    // Crisp high-contrast vocabulary typography centered cleanly inside the blank plaque face
    ctx.font = '800 19px "Plus Jakarta Sans", Georgia, sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const textY = top ? 23 : 22;
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = top ? "rgba(255, 240, 206, 0.78)" : "rgba(255, 250, 236, 0.85)";
    ctx.strokeText(label, 0, textY, 132);
    ctx.fillStyle = "#221417";
    ctx.fillText(label, 0, textY, 132);
  } else {
    // Fallback wooden board while sprite loads
    ctx.fillStyle = "rgba(18, 12, 24, 0.5)";
    ctx.beginPath(); ctx.roundRect(-77, 4, 158, 44, 8); ctx.fill();
    ctx.fillStyle = top ? "#d8a878" : "#c78d69";
    ctx.beginPath(); ctx.roundRect(-80, -1, 160, 44, 8); ctx.fill();
    ctx.fillStyle = top ? "#eec79b" : "#dfb08d";
    ctx.beginPath(); ctx.roundRect(-77, 2, 154, 11, 5); ctx.fill();
    ctx.strokeStyle = "#1b1423"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-80, -1, 160, 44, 8); ctx.stroke();
    ctx.font = '800 20px "Plus Jakarta Sans", Georgia, sans-serif';
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineWidth = 3.5; ctx.strokeStyle = "rgba(255, 246, 224, 0.72)";
    ctx.strokeText(label, 0, 22, 134);
    ctx.fillStyle = "#2b1c22";
    ctx.fillText(label, 0, 22, 134);
  }
  ctx.restore();

  // Matching forged iron & bronze directional tag beside the plaque
  ctx.save();
  ctx.font = '800 11px "Plus Jakarta Sans", Arial, sans-serif';
  const dirW = ctx.measureText(direction).width + 18;
  const tagX = x - 16 - dirW;
  const tagY = y + 10;
  ctx.fillStyle = "rgba(8, 6, 14, 0.55)";
  ctx.beginPath(); ctx.roundRect(tagX + 2, tagY + 3, dirW, 23, 5); ctx.fill();
  const tagGrad = ctx.createLinearGradient(0, tagY, 0, tagY + 23);
  tagGrad.addColorStop(0, "#352c3b");
  tagGrad.addColorStop(1, "#1c1624");
  ctx.fillStyle = tagGrad;
  ctx.beginPath(); ctx.roundRect(tagX, tagY, dirW, 23, 5); ctx.fill();
  ctx.strokeStyle = top ? "#d4a45c" : "#b88a68";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = top ? "#f4cf86" : "#d8a87e";
  ctx.beginPath();
  ctx.arc(tagX + 4, tagY + 4, 1.3, 0, Math.PI * 2);
  ctx.arc(tagX + dirW - 4, tagY + 4, 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = top ? "#ffebb0" : "#f7dcc0";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(direction, tagX + dirW / 2, tagY + 12);
  ctx.restore();
}

function drawPlayer(grounded = player.grounded) {
  const respawnAge = animationTime - respawnStarted;
  if (state === "respawning" && respawnAge < .3) return;
  const airborne = !grounded;
  const bossMoveDir = boss.active ? ((controls.right ? 1 : 0) - (controls.left ? 1 : 0)) : 0;
  const isRunning = !airborne && (boss.active ? bossMoveDir !== 0 : (state === "running" || state === "respawning"));
  const runPhase = boss.active ? boss.playerX * 0.088 : player.x * 0.068;
  const stride = isRunning ? Math.sin(runPhase) : 0;
  const bob = airborne ? 0 : (isRunning ? Math.abs(stride) * 4.4 : Math.sin(animationTime * 3.2) * 1.3);
  const blink = !airborne && (animationTime % 3.6) < 0.12;
  const shocked = state === "hit" || state === "falling";

  // 2.5D grounded contact shadow (tracks surface height in run mode and arena floor in boss mode)
  ctx.save();
  const footX = player.x + player.width / 2;
  const footY = player.y + player.height;
  if (grounded) {
    const shW = isRunning ? 22 + Math.abs(stride) * 4 : 20;
    ctx.fillStyle = "rgba(8, 6, 14, 0.48)";
    ctx.beginPath();
    ctx.ellipse(footX, footY + 1, shW, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (!boss.active && state !== "falling") {
    const surfY = floorAt(footX);
    const heightAbove = Math.max(0, surfY - footY);
    if (heightAbove < 200) {
      const shScale = Math.max(0.35, 1 - heightAbove / 210);
      ctx.fillStyle = `rgba(8, 6, 14, ${(0.36 * shScale).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(footX, surfY + 1, 20 * shScale, 5 * shScale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  ctx.save();
  ctx.translate(footX, footY - bob);
  ctx.scale(player.scaleX || 1, player.scaleY || 1);
  if (state === "respawning") ctx.globalAlpha = Math.min(1, (respawnAge - .3) / .7);
  if (state === "hit" || (state === "gameover" && impactHazard)) {
    ctx.translate(0, -player.height / 2);
    const elapsed = animationTime - impactStarted;
    ctx.rotate(Math.min(1, elapsed / .6) * (impactHazard === "vortex" ? -2.4 : -1.25));
    ctx.translate(0, player.height / 2);
  }

  // Airborne dedicated high-res jump sprite with dynamic arc pitch
  if (airborne) {
    const jumpSprite = DUNGEON_SPRITES.heroJump || DUNGEON_SPRITES.heroRun;
    if (jumpSprite && (jumpSprite.width || jumpSprite.naturalWidth)) {
      const sw = jumpSprite.width || jumpSprite.naturalWidth;
      const sh = jumpSprite.height || jumpSprite.naturalHeight;
      const drawH = 78;
      const drawW = drawH * (sw / sh);
      const vy = boss.active ? boss.playerVy : player.vy;
      const jumpTilt = Math.max(-0.22, Math.min(0.24, vy * 0.00028));
      ctx.rotate(jumpTilt);
      ctx.drawImage(jumpSprite, -drawW * 0.5, -drawH + 5, drawW, drawH);
      ctx.restore();
      return;
    }
  }

  // Articulated 60 FPS High-Res Hero Rig (animated legs + multi-slice cloth scarf + expressive torso bob/lean)
  if (DUNGEON_HERO_RIG) {
    const rig = DUNGEON_HERO_RIG;
    const s = 92 / rig.h; // ~76px visible hero height with boots planted cleanly at y = 0
    const anchorY = -0.355 * rig.h * s; // hip height above ground
    const torsoLean = isRunning
      ? (boss.active && bossMoveDir < 0 ? -0.05 : 0.045) + Math.cos(runPhase * 2) * 0.032
      : -0.035;

    ctx.save();
    ctx.translate(0, anchorY);

    // Helper to render an articulated high-res painted leg around the hip socket
    const drawRigLeg = (legCanvas, phaseOffset, idleRot) => {
      let rot = idleRot;
      let liftY = 0;
      let scaleLen = 1;
      if (isRunning) {
        const p = runPhase + phaseOffset;
        const swing = Math.sin(p);       // +1 forward reach, -1 backward push-off
        const recovery = Math.cos(p);    // >0 swinging forward (knee lifts), <0 planted push-through
        rot = 0.44 - swing * 0.54;
        if (recovery > 0) {
          liftY = -recovery * 5.2;
          scaleLen = 1 - recovery * 0.11;
        } else {
          scaleLen = 1 + Math.abs(recovery) * 0.03;
        }
      }
      ctx.save();
      ctx.translate(0, liftY);
      ctx.rotate(rot);
      ctx.scale(1, scaleLen);
      ctx.drawImage(legCanvas, -rig.hipX * s, -rig.hipY * s, rig.w * s, rig.h * s);
      ctx.restore();
    };

    // 1. Live multi-slice animated crimson scarf waving behind shoulders
    ctx.save();
    ctx.rotate(torsoLean);
    const scarfSlices = 10;
    const scarfX0 = Math.round(0.11 * rig.w);
    const scarfX1 = Math.round(0.45 * rig.w);
    const sliceSrcW = (scarfX1 - scarfX0) / scarfSlices;
    const waveSpeed = isRunning ? 15.5 : 5.2;
    const waveAmp = isRunning ? 5.2 : 2.3;
    for (let i = 0; i < scarfSlices; i++) {
      const sx = scarfX0 + i * sliceSrcW;
      // frac = 0 at collar anchor (scarfX1), 1 at outer fluttering tips (scarfX0)
      const frac = 1 - (i + 0.5) / scarfSlices;
      const dy = Math.sin(animationTime * waveSpeed - frac * 3.8) * waveAmp * frac;
      const dx = (sx - rig.hipX) * s;
      const dyBase = (0.11 * rig.h - rig.hipY) * s;
      ctx.drawImage(
        rig.scarf,
        sx, 0.11 * rig.h, sliceSrcW + 1, 0.28 * rig.h,
        dx, dyBase + dy, (sliceSrcW + 1) * s, 0.28 * rig.h * s
      );
    }
    ctx.restore();

    // 2. Back leg (180° opposite stride phase, shaded for 2.5D depth)
    drawRigLeg(rig.backLeg, Math.PI, 0.66);

    // 3. Front leg (primary stride phase)
    drawRigLeg(rig.frontLeg, 0, 0.20);

    // 4. Upper Body (head, hair, tunic, sword, pouch, arms) layered cleanly over the hip sockets
    ctx.save();
    ctx.rotate(torsoLean);
    const chestBreath = isRunning ? 0 : Math.sin(animationTime * 3.2) * 0.015;
    ctx.scale(1 - chestBreath, 1 + chestBreath);
    ctx.drawImage(rig.torso, -rig.hipX * s, -rig.hipY * s, rig.w * s, rig.h * s);
    ctx.restore();

    ctx.restore();
    ctx.restore();
    return;
  }

  // Fallback static high-res sprite if rig hasn't built yet
  const sprite = DUNGEON_SPRITES.heroRun;
  if (sprite && (sprite.width || sprite.naturalWidth)) {
    const sw = sprite.width || sprite.naturalWidth;
    const sh = sprite.height || sprite.naturalHeight;
    const drawH = 74;
    const drawW = drawH * (sw / sh);
    ctx.drawImage(sprite, -drawW * 0.5, -drawH + 4, drawW, drawH);
    ctx.restore();
    return;
  }

  // Fallback vector runner while high-res sprite loads
  ctx.translate(-player.width / 2, -player.height);
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  const wave1 = Math.sin(animationTime * 15) * 4;
  const wave2 = Math.cos(animationTime * 13) * 5;
  ctx.fillStyle = "#d94b3d";
  ctx.strokeStyle = "#1b1423"; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(11, 22);
  ctx.quadraticCurveTo(-8, 19 + wave1, -17, 29 + wave2);
  ctx.quadraticCurveTo(-8, 36 + wave1, 10, 31);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.strokeStyle = "#1b1423"; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(13, 39); ctx.lineTo(11 - stride * 8, 52); ctx.moveTo(22, 39); ctx.lineTo(24 + stride * 8, 52); ctx.stroke();
  ctx.strokeStyle = "#e8d4b5"; ctx.lineWidth = 5.5;
  ctx.beginPath(); ctx.moveTo(13, 39); ctx.lineTo(11 - stride * 8, 51); ctx.moveTo(22, 39); ctx.lineTo(24 + stride * 8, 51); ctx.stroke();
  ctx.fillStyle = "#5c363e"; ctx.strokeStyle = "#1b1423"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(5 - stride * 8, 51, 13, 6.5, 3); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(19 + stride * 8, 51, 13, 6.5, 3); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = "#1b1423"; ctx.lineWidth = 8.5;
  ctx.beginPath(); ctx.moveTo(10, 26); ctx.lineTo(airborne ? 2 : 7 - stride * 6, airborne ? 14 : 36); ctx.stroke();
  ctx.strokeStyle = "#e0b38e"; ctx.lineWidth = 4.5; ctx.stroke();
  ctx.fillStyle = "#efe0c4"; ctx.strokeStyle = "#1b1423"; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.roundRect(8, 21, 20, 20, 5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#ffffff44"; ctx.fillRect(11, 23, 6, 13);
  ctx.fillStyle = "#b84439"; ctx.fillRect(9, 34, 18, 5);
  ctx.fillStyle = "#ffd36e"; ctx.fillRect(18, 34, 5, 5);
  ctx.strokeStyle = "#1b1423"; ctx.lineWidth = 8.5;
  ctx.beginPath(); ctx.moveTo(25, 26); ctx.lineTo(airborne ? 33 : 29 + stride * 6, airborne ? 14 : 36); ctx.stroke();
  ctx.strokeStyle = "#e6ba96"; ctx.lineWidth = 4.5; ctx.stroke();
  ctx.fillStyle = "#d9a482"; ctx.strokeStyle = "#1b1423"; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.roundRect(10, 2, 20, 20, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#f2c6a5"; ctx.beginPath(); ctx.arc(21, 12, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#3a2b38"; ctx.strokeStyle = "#1b1423"; ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(9, 9); ctx.quadraticCurveTo(9, 0, 21, 1); ctx.quadraticCurveTo(32, 0, 31, 8);
  ctx.lineTo(17, 7); ctx.quadraticCurveTo(13, 13, 10, 15); ctx.closePath();
  ctx.fill(); ctx.stroke();
  if (shocked) {
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(25, 11, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#1b1423"; ctx.beginPath(); ctx.arc(25.5, 11, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#1b1423"; ctx.beginPath(); ctx.arc(25, 17, 2.2, 0, Math.PI * 2); ctx.fill();
  } else if (blink) {
    ctx.strokeStyle = "#1b1423"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(22, 11); ctx.lineTo(27, 11); ctx.stroke();
  } else {
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(25, 11, 2.7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#1b1423"; ctx.beginPath(); ctx.arc(25.8, 11, 1.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.fillRect(26, 9.8, 1, 1);
  }
  ctx.restore();
}

function drawDungeonFx(worldPass) {
  for (const p of fxParticles) {
    if (Boolean(p.worldSpace) !== worldPass) continue;
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.strokeStyle = "#1b1423";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * (0.5 + 0.5 * alpha), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  for (const pop of comicPopups) {
    if (Boolean(pop.worldSpace) !== worldPass) continue;
    const alpha = Math.max(0, Math.min(1, pop.life / 0.35));
    const scale = 1 + Math.sin(Math.min(1, (pop.maxLife - pop.life) * 6) * Math.PI * 0.5) * 0.16;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(pop.x, pop.y);
    ctx.rotate(pop.tilt);
    ctx.scale(scale, scale);
    ctx.font = '900 22px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = 5; ctx.strokeStyle = "#1b1423";
    ctx.strokeText(pop.text, 0, 0);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, 0, 0);
    ctx.restore();
  }
}

function drawWorldAmbience() {
  const theme = WORLD_FOG_THEMES[worldLevel] || WORLD_FOG_THEMES[0];
  ctx.save();
  for (let i = 0; i < 22; i++) {
    const px = ((i * 89 + animationTime * (12 + (i % 5) * 6)) % (LOGICAL_W + 40)) - 20;
    const py = ((i * 67 - animationTime * (14 + (i % 4) * 7)) % LOGICAL_H + LOGICAL_H) % LOGICAL_H;
    const flicker = 0.45 + 0.55 * Math.abs(Math.sin(animationTime * 2.6 + i * 1.4));
    ctx.globalAlpha = flicker;
    if (worldLevel === 3 || worldLevel === 11) {
      ctx.fillStyle = theme.ember;
      ctx.fillRect(px - 1, py - 4, 2, 8); ctx.fillRect(px - 4, py - 1, 8, 2);
    } else if (worldLevel === 4) {
      ctx.strokeStyle = "rgba(185, 242, 255, 0.55)"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(px, py, 2.5 + (i % 4), 0, Math.PI * 2); ctx.stroke();
    } else {
      ctx.fillStyle = theme.ember;
      ctx.beginPath(); ctx.arc(px, py, 1.4 + (i % 3) * 0.75, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawRespawn() {
  if (state !== "respawning") return;
  const age = animationTime - respawnStarted;
  ctx.save();
  ctx.translate(player.x + player.width / 2, player.y + player.height);
  ctx.globalAlpha = Math.min(1, age * 5, (1.2 - age) * 3);
  ctx.strokeStyle = "#efd59a"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 0, 38, 10, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#b5dce1"; ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const angle = animationTime * 4 + i * Math.PI / 4;
    const x = Math.cos(angle) * (20 + i % 2 * 12);
    const y = -((age * 80 + i * 13) % 90);
    ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y);
    ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 4); ctx.stroke();
  }
  ctx.restore();
}

function positionQuestionBubble(camera) {
  const scale = canvas.clientWidth / LOGICAL_W;
  const playerX = boss.active ? (boss.playerX + 18) * scale : (player.x + player.width / 2 - camera) * viewScale * scale;
  const playerY = boss.active ? (boss.playerY - 58) * scale : (viewOffsetY + player.y * viewScale) * scale;
  const width = questionBubble.offsetWidth;
  const height = questionBubble.offsetHeight;
  const left = Math.max(4, Math.min(canvas.clientWidth - width - 4, playerX - width / 2));
  const top = Math.max(4, Math.min(canvas.clientHeight - height - 12, playerY - height - 12));
  questionBubble.style.left = `${left}px`;
  questionBubble.style.top = `${top}px`;
  questionBubble.style.setProperty("--tail-x", `${Math.max(10, Math.min(width - 10, playerX - left))}px`);
}

function draw() {
  syncCanvasResolution();
  ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);
  if (boss.active) {
    drawBoss();
    drawDungeonFx(false);
    positionQuestionBubble(0);
    return;
  }
  const camera = Math.max(0, player.x - 330);
  drawBackground(camera);
  drawWorldAmbience();
  ctx.save();
  ctx.translate(0, viewOffsetY);
  ctx.scale(viewScale, viewScale);
  ctx.translate(-camera, 0);
  drawGround(camera);
  for (const segment of segments) {
    if (segment.base + segmentWidth < camera || segment.base > camera + LOGICAL_W / viewScale) continue;
    const opened = segment.activatedAt !== null &&
      ((segment.choice === 0 && segment.upperHazard === "bridge") || (segment.choice === 1 && segment.lowerHazard === "trapdoor"));
    if (opened) drawPit(segment.base + trapOffset);
    drawPillar(segment.base + 365);
    drawPillar(segment.base + 1370);
    drawBridge(segment);
    if (segment.answers.length === 3) {
      drawBridge(segment, true);
      drawLightningTrap(segment, true);
    }
    if (segment.lowerHazard === "trapdoor" && !(opened && segment.choice === 0)) drawTrapdoor(segment);
    if (segment.upperHazard === "dog") drawDog(segment);
    if (segment.upperHazard === "pendulum") drawPendulum(segment);
    if (segment.upperHazard === "ceiling") drawCeilingTrap(segment);
    if (segment.upperHazard === "sand") drawSandTrap(segment);
    if (segment.upperHazard === "lightning") drawLightningTrap(segment);
    if (segment.lowerHazard === "boulder") drawBoulder(segment);
    if (segment.lowerHazard === "flame") drawFlameTrap(segment);
    if (segment.lowerHazard === "net") drawNetTrap(segment);
    if (segment.lowerHazard === "wave") drawWaveTrap(segment);
    if (segment.lowerHazard === "vortex") drawVortexTrap(segment);
    const floor = floorAt(segment.base + 700);
    drawSign(segment.base + 680, floor - upperGap - 56, segment.answers[0], true, segment.base,
      segment.answers.length === 3 ? "→ MITTE" : "↑ OBEN");
    drawSign(segment.base + 680, floor - 70, segment.answers[1], false, segment.base + 1);
    if (segment.answers.length === 3) {
      drawSign(segment.base + 680, floor - upperGap * 2 - 56, segment.answers[2], true, segment.base + 2, "↑ OBEN");
    }
  }
  drawRespawn();
  drawPlayer();
  drawDungeonFx(true);
  ctx.restore();
  drawVolumetricFog(camera, "near");
  positionQuestionBubble(camera);
}

function frame(time) {
  if (lastTime) {
    const dt = Math.min((time - lastTime) / 1000, .03);
    const steps = state === "running" ? Math.max(1, Math.ceil(speed * dt / 20)) : 1;
    for (let i = 0; i < steps; i++) update(dt / steps);
  }
  lastTime = time;
  if (state !== "menu") draw();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
