"use strict";

const bossStatus = document.getElementById("boss-status");
const bossHint = document.getElementById("boss-hint");
const runHint = document.getElementById("run-hint");
const runTip = document.getElementById("run-tip");
const bossControls = document.getElementById("boss-controls");
const runControls = document.getElementById("run-controls");
const bossInstructions = document.getElementById("boss-instructions");
const bossInstructionsTitle = document.getElementById("boss-instructions-title");
const runInstructions = document.getElementById("run-instructions");
const runThreeInstructions = document.getElementById("run-three-instructions");
const bossIntro = document.getElementById("boss-intro");
const bossIntroTitle = document.getElementById("boss-intro-title");
const bossStartButton = document.getElementById("boss-start-button");
const bossTypes = [
  { name: "Dungeon-Wächter", title: "DER DUNGEON-WÄCHTER", projectile: "FEUERBALL" },
  { name: "Wüstenskorpion", title: "DER WÜSTENSKORPION", projectile: "SANDKUGEL" },
  { name: "Dschungeltiger", title: "DER DSCHUNGELTIGER", projectile: "DORNENKUGEL" },
  { name: "Sternenwächter", title: "DER STERNENWÄCHTER", projectile: "PLASMAKUGEL" },
  { name: "Tintenkrake", title: "DIE TINTENKRAKE", projectile: "TINTENKUGEL" },
  { name: "Basar-Dschinn", title: "DER BASAR-DSCHINN", projectile: "ZAUBERKUGEL" },
  { name: "Schatteneinhorn", title: "DAS SCHATTENEINHORN", projectile: "STERNENZAUBER" },
  { name: "Berggeist", title: "DER BERGGEIST", projectile: "STEINKUGEL" },
  { name: "Wolkenkratzer-Gargoyle", title: "DER WOLKENKRATZER-GARGOYLE", projectile: "BLITZKUGEL" },
  { name: "Uhrwerk-Wächter", title: "DER UHRWERK-WÄCHTER", projectile: "ZAHNRAD" },
  { name: "Bücherwächter", title: "DER BÜCHERWÄCHTER", projectile: "TINTENKUGEL" },
  { name: "Schattenmagier", title: "DER SCHATTENMAGIER", projectile: "ZAUBERKUGEL" }
];
const bossShieldX = 710;
const bossShieldWidth = 160;
const bossShieldHeight = 48;
const boss = {
  active: false,
  health: 5,
  question: null,
  playerX: 120,
  playerY: 390,
  playerVy: 0,
  fireballs: [],
  nextFire: 2,
  arrow: null,
  aim: null,
  invulnerable: 0,
  hitFlash: 0,
  victoryTime: 0
};

function showBossControls(show) {
  bossHint.hidden = bossControls.hidden = bossStatus.hidden = !show;
  runHint.hidden = runTip.hidden = runControls.hidden = show;
  bossInstructions.hidden = !show;
  const threeAnswers = !show && activeSegment() && activeSegment().answers.length === 3;
  runInstructions.hidden = show || threeAnswers;
  runThreeInstructions.hidden = show || !threeAnswers;
  canvas.classList.toggle("boss-aim", show);
  canvas.setAttribute("aria-label", show
    ? "Bosskampf: Bewege dich mit der Tastatur. Ziele mit der Maus und schieße mit der linken Maustaste auf das richtige Antwortschild."
    : "Die Figur läuft automatisch. Springe für die obere Antwort oder bleibe für die untere Antwort unten.");
}

function resetBoss() {
  bossIntro.hidden = true;
  boss.active = false;
  boss.question = null;
  boss.fireballs = [];
  boss.arrow = null;
  boss.aim = null;
  showBossControls(false);
}

function updateBossStatus() {
  bossStatus.textContent = `${bossTypes[worldLevel].name}: ${boss.health} von 5 Leben`;
}

function bossShieldY(index) {
  return 201 + index * (boss.question.answers.length === 2 ? 118 : 59);
}

function nextBossQuestion() {
  const next = makeSegment(index);
  const key = next.answerLanguage === "Deutsche" ? "german" : "english";
  const answers = [next.correctAnswer];
  const seen = new Set([next.correctAnswer.trim().toLocaleLowerCase()]);
  const candidates = appData.words.filter(word => word.id !== next.word.id);
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  for (const word of candidates) {
    const answer = word[key];
    const normalized = answer.trim().toLocaleLowerCase();
    if (!seen.has(normalized)) {
      answers.push(answer);
      seen.add(normalized);
    }
    if (answers.length === 3) break;
  }
  for (let i = answers.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [answers[i], answers[j]] = [answers[j], answers[i]];
  }
  next.answers = answers;
  boss.question = next;
  updateBossStatus();
  updateHud();
  showQuestion();
}

function startBoss() {
  resetControls();
  state = "bossIntro";
  questionBubble.hidden = true;
  toast.hidden = true;
  toastTime = 0;
  levelToast.hidden = true;
  levelToastTime = 0;
  bossIntroTitle.textContent = `Gleich kämpfst du gegen ${bossTypes[worldLevel].name}!`;
  bossIntro.hidden = false;
  bossStartButton.focus({ preventScroll: true });
}

function beginBossFight() {
  if (state !== "bossIntro" || orientationPaused) return;
  if (window.WortweltenFullscreen) window.WortweltenFullscreen.enterIfMobile(true);
  bossIntro.hidden = true;
  boss.active = true;
  boss.health = 5;
  boss.playerX = 120;
  boss.playerY = 390;
  boss.playerVy = 0;
  boss.fireballs = [];
  boss.nextFire = 2.5;
  boss.arrow = null;
  boss.aim = null;
  boss.invulnerable = 0;
  boss.victoryTime = 0;
  resetControls();
  state = "boss";
  showBossControls(true);
  canvas.focus({ preventScroll: true });
  toast.hidden = true;
  toastTime = 0;
  bossInstructionsTitle.textContent = `Besiege ${bossTypes[worldLevel].name}!`;
  levelToast.textContent = `✦ ${bossTypes[worldLevel].title} ✦`;
  levelToast.hidden = false;
  levelToastTime = 4;
  playSound("boss");
  nextBossQuestion();
}

bossStartButton.addEventListener("click", beginBossFight);
bossIntro.addEventListener("keydown", event => {
  if (event.key === "Tab") {
    event.preventDefault();
    bossStartButton.focus();
  }
});

function bossControl(control, pressed) {
  if (pressed && !controls[control]) {
    if (control === "jump" && boss.playerY >= 390) {
      boss.playerVy = -650;
      playSound("jump");
    } else if (control === "shoot") shootBossArrow();
  }
  controls[control] = pressed;
}

function aimBossAt(event) {
  const rect = canvas.getBoundingClientRect();
  boss.aim = {
    x: (event.clientX - rect.left) * LOGICAL_W / rect.width,
    y: (event.clientY - rect.top) * LOGICAL_H / rect.height
  };
}

function shootBossArrow() {
  if (state !== "boss" || boss.arrow) return;
  const x = boss.playerX + 30;
  const y = boss.playerY - 38;
  const dx = boss.aim ? boss.aim.x - x : 1;
  const dy = boss.aim ? boss.aim.y - y : 0;
  const length = Math.hypot(dx, dy);
  if (length === 0) return;
  boss.arrow = { x, y, vx: dx / length * 1000, vy: dy / length * 1000 };
  playSound("arrow");
}

canvas.addEventListener("pointermove", event => {
  if (state === "boss") aimBossAt(event);
});
canvas.addEventListener("pointerdown", event => {
  if (state !== "boss" || (event.pointerType !== "touch" && !event.isPrimary) || event.button !== 0) return;
  event.preventDefault();
  canvas.focus({ preventScroll: true });
  aimBossAt(event);
  startMusicOnInteraction();
  shootBossArrow();
});

function arrowShieldIntersection(x, y, dx, dy, shieldY) {
  let start = 0;
  let end = 1;
  for (const [position, delta, min, max] of [
    [x, dx, bossShieldX, bossShieldX + bossShieldWidth],
    [y, dy, shieldY, shieldY + bossShieldHeight]
  ]) {
    if (delta === 0) {
      if (position < min || position > max) return null;
    } else {
      const a = (min - position) / delta;
      const b = (max - position) / delta;
      start = Math.max(start, Math.min(a, b));
      end = Math.min(end, Math.max(a, b));
      if (start > end) return null;
    }
  }
  return start;
}

function resolveBossArrow(target) {
  const current = boss.question;
  const correct = current.answers[target] === current.correctAnswer;
  const points = correct ? pointsForAnswer(current.word, current.answers.length) : 0;
  const previousLifeQuarters = lifeQuarters;
  index++;
  if (correct) {
    score += points;
    correctCount++;
    lifeQuarters = Math.min(maxLifeQuarters, lifeQuarters + 1);
    boss.health--;
    boss.hitFlash = 0.28;
    if (typeof spawnDungeonParticles === "function") {
      spawnDungeonParticles(790, bossShieldY(target) + 24, 16, ["#ffe478", "#5df2b5", "#fff4cc", "#ff9e5e"], 190, 6, false);
      spawnComicPopup(790, bossShieldY(target) - 6, `TREFFER +${points}!`, "#7effb2", false);
    }
    if (current.answerLanguage === "Englische") speakEnglish(current.word.english);
    playSound("correct");
  } else {
    loseLife();
    boss.invulnerable = 1.5;
    if (typeof spawnDungeonParticles === "function") {
      spawnDungeonParticles(790, bossShieldY(target) + 24, 14, ["#ff6a4d", "#ffd266", "#ffffff"], 180, 5.5, false);
      spawnComicPopup(boss.playerX + 18, boss.playerY - 66, "FALSCH!", "#ff7e6b", false);
    }
    playSound("death");
  }
  recordAnswer(current.word.id, correct, { name: playerName, index, score, correctCount, lifeQuarters, lastWordId });
  toast.textContent = correct
    ? `✦ TREFFER · +${points} PUNKTE · ${lifeQuarters > previousLifeQuarters ? "+0,1 LEBEN" : "LEBEN VOLL"}`
    : "✹ FALSCHES SCHILD · −1 LEBEN";
  toast.hidden = false;
  toastTime = 3.5;
  if (lifeQuarters === 0) {
    questionBubble.hidden = true;
    updateHud();
    endGame(true);
    return;
  }
  if (boss.health === 0) {
    state = "bossVictory";
    boss.victoryTime = 0;
    boss.fireballs = [];
    questionBubble.hidden = true;
    bossStatus.textContent = `${bossTypes[worldLevel].name} ist besiegt!`;
    updateHud();
    playSound("bossDefeat");
    return;
  }
  nextBossQuestion();
}

function finishBoss() {
  if (worldLevel === levels.length - 1) {
    endlessStartSpeed = speedForScore(score);
    endlessElapsed = 0;
  }
  defeatedBosses[worldLevel] = true;
  resetBoss();
  resetControls();
  state = "running";
  segments = [];
  nextSegmentNumber = index;
  player.x = index * segmentWidth + 110;
  player.y = floorAt(player.x + player.width / 2) - player.height;
  player.vy = 0;
  player.grounded = true;
  if (worldLevel < levels.length - 1) {
    enterLevel(worldLevel + 1);
  } else {
    levelToast.textContent = `✦ ${bossTypes[worldLevel].title} BESIEGT ✦`;
    levelToast.hidden = false;
    levelToastTime = 4;
    playSound("level");
  }
  ensureSegments();
  updateHud();
  showQuestion();
}

function updateBoss(dt, movementSpeedFactor = 1) {
  if (state === "bossVictory") {
    boss.victoryTime += dt;
    if (boss.victoryTime >= 2) finishBoss();
    return;
  }
  boss.invulnerable = Math.max(0, boss.invulnerable - dt);
  boss.hitFlash = Math.max(0, (boss.hitFlash || 0) - dt);
  boss.playerX = Math.max(35, Math.min(465, boss.playerX + ((controls.right ? 1 : 0) - (controls.left ? 1 : 0)) * 240 * movementSpeedFactor * dt));
  boss.playerVy += 1500 * dt;
  boss.playerY = Math.min(390, boss.playerY + boss.playerVy * dt);
  if (boss.playerY === 390) boss.playerVy = 0;

  if (boss.arrow) {
    const arrow = boss.arrow;
    const dx = arrow.vx * dt;
    const dy = arrow.vy * dt;
    let target = -1;
    let firstIntersection = Infinity;
    boss.question.answers.forEach((answer, i) => {
      const intersection = arrowShieldIntersection(arrow.x, arrow.y, dx, dy, bossShieldY(i));
      if (intersection !== null && intersection < firstIntersection) {
        target = i;
        firstIntersection = intersection;
      }
    });
    arrow.x += dx;
    arrow.y += dy;
    if (target >= 0) {
      boss.arrow = null;
      resolveBossArrow(target);
      if (state !== "boss") return;
    } else if (arrow.x < 0 || arrow.x > LOGICAL_W || arrow.y < 0 || arrow.y > LOGICAL_H) {
      boss.arrow = null;
      toast.textContent = "✹ VERFEHLT · VERSUCHE ES NOCH EINMAL";
      toast.hidden = false;
      toastTime = 2;
    }
  }

  boss.nextFire -= dt;
  if (boss.nextFire <= 0) {
    const dx = boss.playerX + 18 - 675;
    const dy = boss.playerY - 30 - 310;
    const length = Math.hypot(dx, dy);
    boss.fireballs.push({ x: 675, y: 310, vx: dx / length * 270, vy: dy / length * 270 });
    boss.nextFire += 2.8;
    playSound("fireball");
  }
  for (const fireball of boss.fireballs) {
    fireball.x += fireball.vx * dt;
    fireball.y += fireball.vy * dt;
    if (boss.invulnerable === 0 && fireball.x + 12 >= boss.playerX && fireball.x - 12 <= boss.playerX + 35 &&
        fireball.y + 12 >= boss.playerY - 58 && fireball.y - 12 <= boss.playerY) {
      fireball.hit = true;
      boss.invulnerable = 1.5;
      loseLife();
      toast.textContent = `✹ ${bossTypes[worldLevel].projectile} · −1 LEBEN`;
      toast.hidden = false;
      toastTime = 2;
      playSound("death");
      updateHud();
      if (lifeQuarters === 0) {
        saveAppData({ ...appData, highscores: highscoreEntries(playerName, score) });
        questionBubble.hidden = true;
        endGame();
        return;
      }
    }
  }
  boss.fireballs = boss.fireballs.filter(ball => !ball.hit && ball.x > -30 && ball.y > -30 && ball.y < 520);
}

function drawBossFigure() {
  ctx.save();
  const breath = Math.sin(animationTime * 3.4) * 4;
  const hitRatio = boss.hitFlash > 0 ? boss.hitFlash / 0.28 : 0;
  const hitShake = hitRatio > 0 ? Math.sin(animationTime * 55) * 6 * hitRatio : 0;

  // Grounded 2.5D boss shadow ellipse on arena floor
  ctx.fillStyle = "rgba(8, 6, 14, 0.56)";
  ctx.beginPath();
  ctx.ellipse(790 + hitShake * 0.5, 386, 128, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // World-themed dramatic back-rim energy aura behind the boss
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const auraColor = [
    "rgba(246, 134, 52, 0.36)", "rgba(244, 184, 86, 0.30)", "rgba(130, 214, 112, 0.30)",
    "rgba(104, 212, 248, 0.34)", "rgba(154, 132, 224, 0.34)", "rgba(244, 166, 110, 0.32)",
    "rgba(242, 162, 212, 0.34)", "rgba(182, 226, 210, 0.28)", "rgba(232, 162, 112, 0.30)",
    "rgba(232, 198, 128, 0.28)", "rgba(222, 174, 108, 0.32)", "rgba(148, 240, 206, 0.36)"
  ][worldLevel] || "rgba(246, 134, 52, 0.36)";
  const aura = ctx.createRadialGradient(790 + hitShake, 225 + breath, 24, 790 + hitShake, 225 + breath, 185);
  aura.addColorStop(0, hitRatio > 0 ? "rgba(255, 246, 202, 0.72)" : auraColor);
  aura.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(790 + hitShake, 225 + breath, 188, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.translate(hitShake, breath);
  ctx.lineJoin = "round";
  if (worldLevel === 0) {
    const gargoyle = window.DUNGEON_SPRITES && window.DUNGEON_SPRITES.gargoyle;
    if (gargoyle && (gargoyle.width || gargoyle.naturalWidth)) {
      const sw = gargoyle.width || gargoyle.naturalWidth;
      const sh = gargoyle.height || gargoyle.naturalHeight;
      const drawH = 356;
      const drawW = drawH * (sw / sh);
      const scaleBreath = 1 + Math.sin(animationTime * 3.4) * 0.014;
      ctx.save();
      ctx.translate(796, 392);
      ctx.scale(scaleBreath, 2 - scaleBreath);
      if (hitRatio > 0) {
        ctx.filter = `brightness(${(1 + hitRatio * 1.15).toFixed(2)})`;
      }
      ctx.drawImage(gargoyle, -drawW * 0.5, -drawH, drawW, drawH);
      ctx.restore();
      ctx.restore();
      return;
    }
    ctx.fillStyle = "#201c29";
    ctx.beginPath(); ctx.moveTo(728, 115); ctx.lineTo(688, 38); ctx.lineTo(753, 80);
    ctx.lineTo(827, 80); ctx.lineTo(892, 38); ctx.lineTo(852, 115); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#36303c";
    ctx.beginPath(); ctx.moveTo(695, 155); ctx.lineTo(656, 130); ctx.lineTo(666, 190);
    ctx.lineTo(650, 310); ctx.lineTo(688, 344); ctx.lineTo(703, 315); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(885, 155); ctx.lineTo(924, 130); ctx.lineTo(914, 190);
    ctx.lineTo(930, 310); ctx.lineTo(892, 344); ctx.lineTo(877, 315); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#51464a"; ctx.fillRect(695, 140, 190, 235);
    ctx.strokeStyle = "#b58b70"; ctx.lineWidth = 6; ctx.strokeRect(695, 140, 190, 235);
    ctx.fillStyle = "#544a50"; ctx.beginPath(); ctx.moveTo(735, 80); ctx.lineTo(790, 58);
    ctx.lineTo(845, 80); ctx.lineTo(838, 138); ctx.lineTo(790, 151); ctx.lineTo(742, 138); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f36a43";
    ctx.beginPath(); ctx.moveTo(750, 103); ctx.lineTo(780, 112); ctx.lineTo(758, 119); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(830, 103); ctx.lineTo(800, 112); ctx.lineTo(822, 119); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#e5ccb0";
    for (let x = 766; x < 820; x += 12) {
      ctx.beginPath(); ctx.moveTo(x, 130); ctx.lineTo(x + 5, 139); ctx.lineTo(x + 10, 130); ctx.fill();
    }
  } else if (worldLevel === 1) {
    ctx.strokeStyle = "#68462f"; ctx.lineWidth = 16; ctx.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(705, 255 + i * 32); ctx.lineTo(655 - i * 9, 280 + i * 30); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(875, 255 + i * 32); ctx.lineTo(925 + i * 9, 280 + i * 30); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(866, 190); ctx.bezierCurveTo(965, 175, 970, 66, 892, 55); ctx.stroke();
    ctx.fillStyle = "#4e3430"; ctx.beginPath(); ctx.moveTo(892, 55); ctx.lineTo(875, 30); ctx.lineTo(859, 72); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#9c6a37";
    ctx.beginPath(); ctx.ellipse(667, 205, 38, 29, -.4, 0, Math.PI * 2); ctx.ellipse(913, 205, 38, 29, .4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#4e3430";
    ctx.beginPath(); ctx.moveTo(631, 200); ctx.lineTo(651, 205); ctx.lineTo(629, 215); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(949, 200); ctx.lineTo(929, 205); ctx.lineTo(951, 215); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#bd8950"; ctx.beginPath(); ctx.ellipse(790, 245, 110, 142, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#62442f"; ctx.lineWidth = 6; ctx.stroke();
    ctx.fillStyle = "#80502e"; ctx.beginPath(); ctx.ellipse(790, 115, 64, 42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f6d57e";
    ctx.beginPath(); ctx.moveTo(748, 99); ctx.lineTo(777, 110); ctx.lineTo(756, 115); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(832, 99); ctx.lineTo(803, 110); ctx.lineTo(824, 115); ctx.closePath(); ctx.fill();
  } else if (worldLevel === 2) {
    ctx.strokeStyle = "#523c2d"; ctx.lineWidth = 17; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(875, 335); ctx.bezierCurveTo(970, 380, 976, 250, 925, 252); ctx.stroke();
    ctx.fillStyle = "#9b6b3b"; ctx.fillRect(670, 155, 240, 216);
    ctx.fillStyle = "#53683f"; ctx.fillRect(695, 140, 190, 235);
    ctx.strokeStyle = "#a9b477"; ctx.lineWidth = 6; ctx.strokeRect(695, 140, 190, 235);
    ctx.fillStyle = "#c98c48";
    ctx.beginPath(); ctx.moveTo(730, 95); ctx.lineTo(720, 42); ctx.lineTo(760, 70);
    ctx.lineTo(820, 70); ctx.lineTo(860, 42); ctx.lineTo(850, 95); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(790, 105, 65, 50, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#332b25"; ctx.lineWidth = 7;
    for (const x of [758, 777, 796, 815]) {
      ctx.beginPath(); ctx.moveTo(x, 65); ctx.lineTo(x + 8, 84); ctx.stroke();
    }
    ctx.fillStyle = "#f4d99e"; ctx.beginPath(); ctx.ellipse(790, 127, 32, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#302a27"; ctx.fillRect(782, 116, 16, 8);
    ctx.fillStyle = "#f1e7d2";
    ctx.beginPath(); ctx.moveTo(765, 130); ctx.lineTo(771, 148); ctx.lineTo(777, 130);
    ctx.moveTo(803, 130); ctx.lineTo(809, 148); ctx.lineTo(815, 130); ctx.fill();
    ctx.fillStyle = "#f5d960";
    ctx.beginPath(); ctx.moveTo(747, 95); ctx.lineTo(773, 103); ctx.lineTo(753, 108); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(833, 95); ctx.lineTo(807, 103); ctx.lineTo(827, 108); ctx.closePath(); ctx.fill();
  } else if (worldLevel === 3) {
    ctx.strokeStyle = "#647e99"; ctx.lineWidth = 17; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(706, 185); ctx.lineTo(663, 238); ctx.lineTo(680, 318); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(874, 185); ctx.lineTo(917, 238); ctx.lineTo(900, 318); ctx.stroke();
    ctx.fillStyle = "#384e6e";
    ctx.beginPath(); ctx.moveTo(710, 145); ctx.lineTo(870, 145); ctx.lineTo(900, 200);
    ctx.lineTo(875, 375); ctx.lineTo(705, 375); ctx.lineTo(680, 200); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#9ec3cf"; ctx.lineWidth = 6; ctx.stroke();
    ctx.fillStyle = "#5b7792"; ctx.beginPath(); ctx.ellipse(790, 106, 72, 58, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#a9dce1"; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = "#202c50"; ctx.beginPath(); ctx.ellipse(790, 102, 55, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffb875";
    ctx.beginPath(); ctx.moveTo(748, 90); ctx.lineTo(780, 103); ctx.lineTo(755, 109); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(832, 90); ctx.lineTo(800, 103); ctx.lineTo(825, 109); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#a9dce1"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(790, 48); ctx.lineTo(790, 27); ctx.stroke();
    ctx.fillStyle = "#ffe6a4"; ctx.beginPath(); ctx.arc(790, 24, 7, 0, Math.PI * 2); ctx.fill();
  } else if (worldLevel === 4) {
    ctx.strokeStyle = "#9c607e"; ctx.lineWidth = 19; ctx.lineCap = "round";
    for (let i = 0; i < 4; i++) {
      const direction = i < 2 ? -1 : 1;
      const y = 205 + i % 2 * 80;
      ctx.beginPath(); ctx.moveTo(790 + direction * 80, y);
      ctx.bezierCurveTo(790 + direction * 145, y - 45, 790 + direction * 160, y + 100, 790 + direction * 125, y + 110); ctx.stroke();
    }
    ctx.fillStyle = "#ad728f"; ctx.beginPath(); ctx.ellipse(790, 245, 110, 142, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#e3b2bb"; ctx.lineWidth = 6; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(790, 104, 65, 50, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f4d781";
    ctx.beginPath(); ctx.ellipse(765, 100, 15, 11, -.25, 0, Math.PI * 2); ctx.ellipse(815, 100, 15, 11, .25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#27374a"; ctx.fillRect(765, 96, 5, 10); ctx.fillRect(810, 96, 5, 10);
  } else if (worldLevel === 5) {
    ctx.fillStyle = "#d4a866";
    ctx.beginPath(); ctx.moveTo(696, 153); ctx.quadraticCurveTo(680, 200, 690, 345);
    ctx.quadraticCurveTo(790, 410, 890, 345); ctx.quadraticCurveTo(900, 200, 884, 153); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#6b536d"; ctx.lineWidth = 6; ctx.stroke();
    ctx.fillStyle = "#6b738d"; ctx.beginPath(); ctx.ellipse(790, 108, 65, 52, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#80556e"; ctx.beginPath(); ctx.ellipse(790, 70, 72, 26, 0, Math.PI, 0); ctx.lineTo(862, 83); ctx.lineTo(718, 83); ctx.fill();
    ctx.fillStyle = "#f5ca7a"; ctx.beginPath(); ctx.arc(790, 75, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffe2a0";
    ctx.beginPath(); ctx.moveTo(748, 99); ctx.lineTo(779, 108); ctx.lineTo(755, 115); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(832, 99); ctx.lineTo(801, 108); ctx.lineTo(825, 115); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#f1cf90"; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(695, 220); ctx.quadraticCurveTo(640, 205, 650, 290); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(885, 220); ctx.quadraticCurveTo(940, 205, 930, 290); ctx.stroke();
  } else if (worldLevel === 6) {
    ctx.fillStyle = "#66547b";
    ctx.beginPath(); ctx.moveTo(708, 170); ctx.quadraticCurveTo(645, 155, 663, 340);
    ctx.lineTo(710, 365); ctx.lineTo(870, 365); ctx.quadraticCurveTo(933, 320, 900, 165); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#b49bbd"; ctx.beginPath(); ctx.ellipse(790, 252, 100, 125, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#eee0e5"; ctx.lineWidth = 6; ctx.stroke();
    ctx.fillStyle = "#d4bfd6"; ctx.beginPath(); ctx.ellipse(790, 105, 65, 50, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(733, 80); ctx.lineTo(723, 40); ctx.lineTo(760, 67);
    ctx.moveTo(847, 80); ctx.lineTo(857, 40); ctx.lineTo(820, 67); ctx.fill();
    ctx.fillStyle = "#e9c67a"; ctx.beginPath(); ctx.moveTo(780, 63); ctx.lineTo(790, 15); ctx.lineTo(803, 63); ctx.fill();
    ctx.fillStyle = "#f4a8cc";
    ctx.beginPath(); ctx.moveTo(746, 95); ctx.lineTo(778, 105); ctx.lineTo(754, 113);
    ctx.moveTo(834, 95); ctx.lineTo(802, 105); ctx.lineTo(826, 113); ctx.fill();
  } else if (worldLevel === 7) {
    ctx.fillStyle = "#5e6f67";
    ctx.beginPath(); ctx.moveTo(695, 165); ctx.lineTo(660, 205); ctx.lineTo(670, 345); ctx.lineTo(705, 375);
    ctx.lineTo(875, 375); ctx.lineTo(910, 345); ctx.lineTo(920, 205); ctx.lineTo(885, 165); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#a9b5a2"; ctx.lineWidth = 7; ctx.stroke();
    ctx.fillStyle = "#899889";
    ctx.beginPath(); ctx.moveTo(728, 145); ctx.lineTo(720, 90); ctx.lineTo(760, 55); ctx.lineTo(820, 55);
    ctx.lineTo(860, 90); ctx.lineTo(852, 145); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#e6ede1";
    ctx.beginPath(); ctx.moveTo(720, 90); ctx.lineTo(760, 55); ctx.lineTo(820, 55); ctx.lineTo(860, 90);
    ctx.lineTo(830, 80); ctx.lineTo(807, 96); ctx.lineTo(780, 80); ctx.lineTo(753, 95); ctx.fill();
    ctx.fillStyle = "#f0d788"; ctx.fillRect(748, 105, 26, 10); ctx.fillRect(806, 105, 26, 10);
    ctx.strokeStyle = "#44564c"; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(760, 135); ctx.lineTo(820, 135); ctx.stroke();
  } else if (worldLevel === 8) {
    ctx.fillStyle = "#444b5e";
    ctx.beginPath(); ctx.moveTo(710, 160); ctx.lineTo(620, 100); ctx.lineTo(655, 245); ctx.lineTo(700, 290);
    ctx.moveTo(870, 160); ctx.lineTo(960, 100); ctx.lineTo(925, 245); ctx.lineTo(880, 290); ctx.fill();
    ctx.fillStyle = "#6b6b78"; ctx.fillRect(695, 145, 190, 230);
    ctx.strokeStyle = "#a9a0a4"; ctx.lineWidth = 6; ctx.strokeRect(695, 145, 190, 230);
    ctx.fillStyle = "#626673";
    ctx.beginPath(); ctx.moveTo(733, 90); ctx.lineTo(720, 44); ctx.lineTo(760, 68); ctx.lineTo(820, 68);
    ctx.lineTo(860, 44); ctx.lineTo(847, 90); ctx.lineTo(840, 135); ctx.lineTo(740, 135); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f4a66f"; ctx.fillRect(749, 96, 27, 9); ctx.fillRect(804, 96, 27, 9);
    ctx.fillStyle = "#e5d6c6";
    ctx.beginPath(); ctx.moveTo(762, 124); ctx.lineTo(769, 142); ctx.lineTo(776, 124);
    ctx.moveTo(804, 124); ctx.lineTo(811, 142); ctx.lineTo(818, 124); ctx.fill();
  } else if (worldLevel === 9) {
    ctx.fillStyle = "#706052"; ctx.fillRect(690, 145, 200, 230);
    ctx.strokeStyle = "#e0bc7e"; ctx.lineWidth = 7; ctx.strokeRect(690, 145, 200, 230);
    ctx.fillStyle = "#a88761"; ctx.beginPath(); ctx.moveTo(720, 145); ctx.lineTo(720, 72);
    ctx.lineTo(790, 24); ctx.lineTo(860, 72); ctx.lineTo(860, 145); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f0dfb8"; ctx.beginPath(); ctx.arc(790, 94, 40, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#59483e"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(790, 66); ctx.lineTo(790, 94); ctx.lineTo(810, 105); ctx.stroke();
    ctx.fillStyle = "#9c5145"; ctx.fillRect(746, 99, 22, 7); ctx.fillRect(812, 99, 22, 7);
    ctx.strokeStyle = "#a88761"; ctx.lineWidth = 18;
    ctx.beginPath(); ctx.moveTo(690, 195); ctx.lineTo(654, 300); ctx.moveTo(890, 195); ctx.lineTo(926, 300); ctx.stroke();
  } else if (worldLevel === 10) {
    ctx.fillStyle = "#513a47";
    ctx.beginPath(); ctx.moveTo(670, 145); ctx.quadraticCurveTo(740, 120, 790, 155);
    ctx.quadraticCurveTo(840, 120, 910, 145); ctx.lineTo(910, 370);
    ctx.quadraticCurveTo(840, 350, 790, 385); ctx.quadraticCurveTo(740, 350, 670, 370); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#c39761"; ctx.lineWidth = 7; ctx.stroke();
    ctx.fillStyle = "#dec9a3";
    ctx.beginPath(); ctx.moveTo(682, 157); ctx.quadraticCurveTo(745, 140, 790, 170);
    ctx.quadraticCurveTo(835, 140, 898, 157); ctx.lineTo(898, 357);
    ctx.quadraticCurveTo(835, 342, 790, 372); ctx.quadraticCurveTo(745, 342, 682, 357); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#a67f5c"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(790, 170); ctx.lineTo(790, 372); ctx.stroke();
    ctx.fillStyle = "#73566b";
    ctx.beginPath(); ctx.moveTo(720, 105); ctx.lineTo(732, 45); ctx.lineTo(764, 70);
    ctx.lineTo(816, 70); ctx.lineTo(848, 45); ctx.lineTo(860, 105); ctx.lineTo(842, 145); ctx.lineTo(738, 145); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#efc16e";
    ctx.beginPath(); ctx.moveTo(744, 94); ctx.lineTo(776, 105); ctx.lineTo(752, 113);
    ctx.moveTo(836, 94); ctx.lineTo(804, 105); ctx.lineTo(828, 113); ctx.fill();
  } else {
    ctx.fillStyle = "#3e304f";
    ctx.beginPath(); ctx.moveTo(720, 140); ctx.lineTo(860, 140); ctx.lineTo(915, 370);
    ctx.lineTo(665, 370); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#b08cbd"; ctx.lineWidth = 6; ctx.stroke();
    ctx.fillStyle = "#756288"; ctx.beginPath(); ctx.ellipse(790, 104, 57, 48, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#30243f";
    ctx.beginPath(); ctx.moveTo(714, 79); ctx.lineTo(789, 11); ctx.lineTo(853, 79);
    ctx.lineTo(870, 91); ctx.lineTo(710, 91); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#e3c179"; ctx.fillRect(739, 79, 102, 8);
    ctx.fillStyle = "#abe7d1";
    ctx.beginPath(); ctx.moveTo(750, 103); ctx.lineTo(779, 111); ctx.lineTo(755, 117);
    ctx.moveTo(830, 103); ctx.lineTo(801, 111); ctx.lineTo(825, 117); ctx.fill();
    ctx.strokeStyle = "#a8879c"; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(704, 205); ctx.lineTo(661, 275); ctx.moveTo(876, 205); ctx.lineTo(920, 275); ctx.stroke();
    ctx.fillStyle = "#8ee4c5"; ctx.beginPath(); ctx.arc(650, 276, 17, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawBoss() {
  drawBackground(0);
  if (typeof drawWorldAmbience === "function") drawWorldAmbience();

  // 2.5D Extruded textured boss arena floor
  const arenaBase = ["#2b2530", "#b98150", "#354f3a", "#323850", "#686e60", "#966852", "#9f7e88", "#5b7254", "#484754", "#5d5754", "#543e35", "#3d2f4d"][worldLevel];
  const arenaDeck = ["#5e5058", "#e5b678", "#658657", "#627392", "#aba786", "#d6a477", "#d9b7be", "#99b383", "#817e8f", "#9e9389", "#9e7c61", "#7b6392"][worldLevel];
  const arenaEdge = ["#d9b595", "#fae0a4", "#b8d288", "#a8d2e6", "#e4dca9", "#f6d49d", "#f5dae0", "#d8e9b9", "#c8c2cf", "#ddd0be", "#e9ca96", "#d6b8e0"][worldLevel];

  // Top 2.5D perspective walkway plane
  ctx.save();
  ctx.fillStyle = arenaDeck;
  ctx.fillRect(0, 374, LOGICAL_W, 18);
  ctx.strokeStyle = "rgba(18, 14, 24, 0.34)";
  ctx.lineWidth = 2;
  for (let x = 20; x < LOGICAL_W + 40; x += 68) {
    ctx.beginPath();
    ctx.moveTo(x, 392);
    ctx.lineTo(x - 14, 374);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(16, 12, 24, 0.65)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 374); ctx.lineTo(LOGICAL_W, 374); ctx.stroke();

  // Front carved stone masonry face
  ctx.fillStyle = arenaBase;
  ctx.fillRect(0, 390, LOGICAL_W, 100);
  if (window.DUNGEON_TEXTURES && window.DUNGEON_TEXTURES.stonePattern) {
    ctx.save();
    ctx.globalAlpha = worldLevel === 0 ? 0.68 : 0.24;
    ctx.fillStyle = window.DUNGEON_TEXTURES.stonePattern;
    ctx.fillRect(0, 390, LOGICAL_W, 100);
    ctx.restore();
  }
  const floorDepth = ctx.createLinearGradient(0, 390, 0, 490);
  floorDepth.addColorStop(0, "rgba(10, 9, 16, 0.2)");
  floorDepth.addColorStop(1, "rgba(6, 5, 12, 0.78)");
  ctx.fillStyle = floorDepth;
  ctx.fillRect(0, 390, LOGICAL_W, 100);
  ctx.fillStyle = "#16111e"; ctx.fillRect(0, 389, LOGICAL_W, 6);
  ctx.fillStyle = arenaEdge; ctx.fillRect(0, 388, LOGICAL_W, 4);
  ctx.restore();

  // Flanking 2.5D torch-lit arena stone pillars for chamber depth
  if (typeof drawPillar === "function") {
    ctx.save();
    ctx.translate(10, 0);
    drawPillar(0);
    ctx.restore();
    ctx.save();
    ctx.translate(952, 0);
    drawPillar(0);
    ctx.restore();
  }

  if (state === "bossVictory") {
    const radius = 34 + boss.victoryTime * 118;
    ctx.save();
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const boomGlow = ctx.createRadialGradient(790, 245, 10, 790, 245, radius * 1.45);
    boomGlow.addColorStop(0, "rgba(255, 248, 200, 0.92)");
    boomGlow.addColorStop(0.45, "rgba(248, 162, 58, 0.56)");
    boomGlow.addColorStop(1, "rgba(218, 72, 24, 0)");
    ctx.fillStyle = boomGlow;
    ctx.beginPath(); ctx.arc(790, 245, radius * 1.45, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "rgba(255, 224, 134, 0.72)";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(790, 245, radius * 0.94, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 10; i++) {
      const ang = animationTime * 3.2 + i * Math.PI / 5;
      const sx = 790 + Math.cos(ang) * (radius * 0.84);
      const sy = 245 + Math.sin(ang) * (radius * 0.84);
      ctx.fillStyle = "#fff8d6";
      ctx.strokeStyle = "#1b1423"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(sx, sy, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.font = '900 34px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = 7; ctx.strokeStyle = "#1b1423";
    ctx.strokeText("BESIEGT!", 790, 245);
    ctx.fillStyle = "#ffe885";
    ctx.fillText("BESIEGT!", 790, 245);
    ctx.restore();
  } else {
    drawBossFigure();
    boss.question.answers.forEach((answer, i) => {
      const y = bossShieldY(i);
      const hovered = boss.aim && boss.aim.x >= bossShieldX && boss.aim.x <= bossShieldX + bossShieldWidth &&
        boss.aim.y >= y && boss.aim.y <= y + bossShieldHeight;
      const shieldSprite = window.DUNGEON_SPRITES && (hovered
        ? (window.DUNGEON_SPRITES.signUpper || window.DUNGEON_SPRITES.signLower)
        : (window.DUNGEON_SPRITES.signLower || window.DUNGEON_SPRITES.signUpper));
      ctx.save();
      const cx = bossShieldX + bossShieldWidth * 0.5;
      const cy = y + bossShieldHeight * 0.5;
      ctx.translate(cx, cy);
      if (hovered) ctx.scale(1.045, 1.045);

      if (shieldSprite && (shieldSprite.width || shieldSprite.naturalWidth)) {
        // Warm aim highlight glow behind hovered plaque
        if (hovered) {
          ctx.save();
          ctx.globalCompositeOperation = "screen";
          const hGlow = ctx.createRadialGradient(0, 0, 14, 0, 0, 96);
          hGlow.addColorStop(0, "rgba(255, 224, 128, 0.55)");
          hGlow.addColorStop(1, "rgba(255, 178, 64, 0)");
          ctx.fillStyle = hGlow;
          ctx.beginPath(); ctx.ellipse(0, 0, 98, 42, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        const drawW = bossShieldWidth + 14;
        const drawH = hovered && window.DUNGEON_SPRITES.signUpper ? bossShieldHeight + 16 : bossShieldHeight + 6;
        const drawY = hovered && window.DUNGEON_SPRITES.signUpper ? -drawH * 0.56 : -drawH * 0.5;
        ctx.fillStyle = "rgba(8, 6, 14, 0.62)";
        ctx.beginPath(); ctx.roundRect(-bossShieldWidth * 0.5 + 3, -bossShieldHeight * 0.5 + 4, bossShieldWidth, bossShieldHeight, 8); ctx.fill();
        ctx.drawImage(shieldSprite, -drawW * 0.5, drawY, drawW, drawH);
      } else {
        ctx.fillStyle = "rgba(14, 10, 22, 0.62)";
        ctx.beginPath(); ctx.roundRect(-bossShieldWidth * 0.5 + 3, -bossShieldHeight * 0.5 + 4, bossShieldWidth, bossShieldHeight, 9); ctx.fill();
        ctx.fillStyle = hovered ? "#f2d6a6" : "#d8ac7e";
        ctx.beginPath(); ctx.roundRect(-bossShieldWidth * 0.5, -bossShieldHeight * 0.5, bossShieldWidth, bossShieldHeight, 9); ctx.fill();
        ctx.strokeStyle = hovered ? "#ffe28a" : "#1b1423";
        ctx.lineWidth = hovered ? 3.5 : 3;
        ctx.stroke();
      }
      ctx.font = '800 17px "Plus Jakarta Sans", Georgia, serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 3.4;
      ctx.strokeStyle = hovered ? "rgba(255, 244, 212, 0.82)" : "rgba(255, 250, 236, 0.86)";
      ctx.strokeText(answer, 0, 1, 138);
      ctx.fillStyle = "#221417";
      ctx.fillText(answer, 0, 1, 138);
      ctx.restore();
    });

    // Forged wrought-iron & bronze boss health nameplate matching the dungeon plaques
    ctx.save();
    ctx.fillStyle = "rgba(8, 6, 14, 0.65)";
    ctx.beginPath(); ctx.roundRect(632, 8, 320, 34, 7); ctx.fill();
    const plateGrad = ctx.createLinearGradient(0, 5, 0, 39);
    plateGrad.addColorStop(0, "#352b3b");
    plateGrad.addColorStop(0.5, "#201928");
    plateGrad.addColorStop(1, "#140f1c");
    ctx.fillStyle = plateGrad;
    ctx.beginPath(); ctx.roundRect(630, 5, 320, 34, 7); ctx.fill();
    ctx.strokeStyle = "#d9a95c"; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.strokeStyle = "rgba(255, 234, 182, 0.25)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(634, 9, 312, 26, 4); ctx.stroke();
    ctx.fillStyle = "#f2cf84";
    for (const [rx, ry] of [[638, 12], [942, 12], [638, 32], [942, 32]]) {
      ctx.beginPath(); ctx.arc(rx, ry, 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#ffe5ad"; ctx.font = '800 15px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(`${bossTypes[worldLevel].name.toLocaleUpperCase()}   ${"♥".repeat(boss.health)}${"♡".repeat(5 - boss.health)}`, 790, 22.5, 294);
    ctx.restore();
  }

  const fireballSprite = window.DUNGEON_SPRITES && window.DUNGEON_SPRITES.fireball;
  const fireballHueShift = [0, 18, 95, 178, 252, 315, 305, 85, 200, 22, 268, 145][worldLevel] || 0;
  for (const ball of boss.fireballs) {
    ctx.save();
    const outer = ["#d75b2e", "#c99044", "#467d42", "#4b8ac4", "#654d83", "#aa6e92", "#c06ca2", "#718476", "#747c9e", "#a67c4e", "#565070", "#659d91"][worldLevel];
    const inner = ["#ffd077", "#f5d88d", "#c3e780", "#b5f7ff", "#c6c1ee", "#ffdda6", "#ffe4f2", "#e5e9d8", "#f8e6ab", "#f5d79a", "#cfb3d5", "#c3ffe0"][worldLevel];
    // Radiant projectile energy halo
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const glow = ctx.createRadialGradient(ball.x, ball.y, 4, ball.x, ball.y, 34);
    glow.addColorStop(0, inner);
    glow.addColorStop(0.45, outer);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.62;
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(ball.x, ball.y, 34, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    if (fireballSprite && (fireballSprite.width || fireballSprite.naturalWidth)) {
      const ang = Math.atan2(ball.vy, ball.vx) + Math.PI;
      const flickerScale = 1 + Math.sin(animationTime * 28 + ball.x * 0.08) * 0.06;
      const sw = fireballSprite.width || fireballSprite.naturalWidth;
      const sh = fireballSprite.height || fireballSprite.naturalHeight;
      const drawH = 44 * flickerScale;
      const drawW = drawH * (sw / sh);
      ctx.translate(ball.x, ball.y);
      ctx.rotate(ang);
      if (fireballHueShift !== 0) {
        ctx.filter = `hue-rotate(${fireballHueShift}deg) saturate(1.12)`;
      }
      // Position bright leading magma head directly at (0, 0) with flame tail streaming behind
      ctx.drawImage(fireballSprite, -drawW * 0.24, -drawH * 0.5, drawW, drawH);
    } else {
      ctx.fillStyle = outer;
      ctx.strokeStyle = "#1b1423"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(ball.x, ball.y, 13.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = inner;
      ctx.beginPath(); ctx.arc(ball.x - 2, ball.y - 2, 7.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(ball.x - 4, ball.y - 4, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  if (state === "boss") {
    ctx.save();
    ctx.strokeStyle = "rgba(255, 232, 184, 0.58)"; ctx.lineWidth = 1.8; ctx.setLineDash([7, 7]);
    const aim = boss.aim || { x: bossShieldX, y: boss.playerY - 38 };
    ctx.beginPath(); ctx.moveTo(boss.playerX + 34, boss.playerY - 38); ctx.lineTo(aim.x, aim.y); ctx.stroke();
    if (boss.aim) {
      ctx.setLineDash([]);
      ctx.strokeStyle = "#1b1423"; ctx.lineWidth = 4.2;
      ctx.beginPath(); ctx.arc(aim.x, aim.y, 11, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "#ffe08a"; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(aim.x, aim.y, 11, 0, Math.PI * 2); ctx.stroke();
      // Crisp compass crosshair ticks
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI * 0.5;
        ctx.beginPath();
        ctx.moveTo(aim.x + Math.cos(a) * 14, aim.y + Math.sin(a) * 14);
        ctx.lineTo(aim.x + Math.cos(a) * 7, aim.y + Math.sin(a) * 7);
        ctx.stroke();
      }
      ctx.fillStyle = "#fff1b8"; ctx.beginPath(); ctx.arc(aim.x, aim.y, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  if (boss.arrow) {
    const { x, y, vx, vy } = boss.arrow;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(vy, vx));
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    // Luminous golden flight streak
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const trailGrad = ctx.createLinearGradient(-64, 0, 4, 0);
    trailGrad.addColorStop(0, "rgba(255, 212, 110, 0)");
    trailGrad.addColorStop(0.65, "rgba(255, 232, 154, 0.52)");
    trailGrad.addColorStop(1, "rgba(255, 250, 214, 0.92)");
    ctx.strokeStyle = trailGrad; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-64, 0); ctx.lineTo(4, 0); ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = "#1b1423"; ctx.lineWidth = 5.6;
    ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(2, 0); ctx.stroke();
    ctx.strokeStyle = "#d9a973"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(0, 0); ctx.stroke();
    // Forged steel broadhead tip
    ctx.fillStyle = "#eef6fa"; ctx.strokeStyle = "#1b1423"; ctx.lineWidth = 1.9;
    ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-6, -5.5); ctx.lineTo(-3, 0); ctx.lineTo(-6, 5.5); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Crimson feathered fletching
    ctx.fillStyle = "#d94338"; ctx.strokeStyle = "#1b1423"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(-33, -5); ctx.lineTo(-30, 0); ctx.lineTo(-33, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  if (boss.invulnerable < 1.2 && (boss.invulnerable === 0 || Math.floor(boss.invulnerable * 8) % 2 === 0)) {
    ctx.save();
    ctx.translate(boss.playerX - player.x, boss.playerY - 58 - player.y);
    drawPlayer(boss.playerY >= 390);
    ctx.restore();

    // Hand-crafted recurve fantasy bow that tracks the player's aim angle
    const bowX = boss.playerX + 30;
    const bowY = boss.playerY - 37;
    const aimPt = boss.aim || { x: bossShieldX, y: bowY };
    const aimAngle = Math.max(-0.85, Math.min(0.65, Math.atan2(aimPt.y - bowY, Math.max(40, aimPt.x - bowX))));
    const drawPull = boss.arrow ? 0 : 7;
    ctx.save();
    ctx.translate(bowX, bowY);
    ctx.rotate(aimAngle);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    // Taut bowstring pulling back to nock point
    ctx.strokeStyle = "rgba(248, 236, 206, 0.88)"; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(1, -21);
    ctx.lineTo(-drawPull, 0);
    ctx.lineTo(1, 21);
    ctx.stroke();
    // Sculpted recurve oak bow limbs with dark ink contour
    const drawBowCurve = (color, lw) => {
      ctx.strokeStyle = color; ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.bezierCurveTo(10, -17, 13, -8, 9, 0);
      ctx.bezierCurveTo(13, 8, 10, 17, 0, 22);
      ctx.stroke();
    };
    drawBowCurve("#18111e", 7.2);
    drawBowCurve("#9e693c", 3.6);
    drawBowCurve("#e0b276", 1.4);
    // Antique gold bow grip & recurve limb tips
    ctx.fillStyle = "#e6be6c"; ctx.strokeStyle = "#18111e"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(6.5, -4, 5, 8, 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0.5, -21.5, 2.5, 0, Math.PI * 2); ctx.arc(0.5, 21.5, 2.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Ready nocked arrow sitting on the string whenever no arrow is in flight
    if (!boss.arrow) {
      ctx.strokeStyle = "#1b1423"; ctx.lineWidth = 4.2;
      ctx.beginPath(); ctx.moveTo(-drawPull, 0); ctx.lineTo(16, 0); ctx.stroke();
      ctx.strokeStyle = "#e8c48d"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-drawPull, 0); ctx.lineTo(15, 0); ctx.stroke();
      ctx.fillStyle = "#eef6fa"; ctx.strokeStyle = "#1b1423"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(21, 0); ctx.lineTo(13, -4); ctx.lineTo(14.5, 0); ctx.lineTo(13, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
  if (boss.invulnerable > 0) {
    ctx.save();
    ctx.strokeStyle = "#efd59a"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(boss.playerX + 18, boss.playerY, 28, 8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  if (typeof window.drawDungeonVolumetricFog === "function") {
    window.drawDungeonVolumetricFog(0, "near");
  }
}
