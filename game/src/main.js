// The Clockwork Conservatory — a spot-the-difference game in three rooms.
// Boot, game state, input (mouse + keyboard), HUD, screens and effects.
// The pictures themselves are painted by paint.js; rooms and difference
// spots live in scenes.js; sound is synthesised in audio.js.

import { SCENES, PANEL_W, PANEL_H, rankFor } from "./scenes.js";
import { paintPanel } from "./paint.js";
import {
  ensureAudio, toggleMute, isMuted, playFind, playMiss, playHint,
  playTick, playSceneClear, playFanfare, playTimeUp,
} from "./audio.js";

const W = 1280, H = 720;
const PANEL_Y = 116;
const LEFT_X = 24, RIGHT_X = 656;

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
canvas.width = W; canvas.height = H;

const params = new URLSearchParams(location.search);
const shot = params.get("shot");

const game = {
  screen: "title",        // title | play | paused | clear | win | timeup
  scene: 0,
  found: new Set(),
  score: 0,
  sceneScore: 0,
  combo: 0,
  bestCombo: 0,
  misses: 0,
  hintsLeft: 3,
  hintsUsed: 0,
  timeLeft: 90,
  elapsed: 0,
  totalTime: 0,
  stars: [0, 0, 0],
  message: "",
  messageUntil: 0,
  hintId: null,
  hintUntil: 0,
  shakeUntil: 0,
  particles: [],
  floaters: [],
  missMarks: [],
  crosshair: { panel: 0, x: 300, y: 250, visible: false },
  hover: null,
  lastTickSecond: -1,
  best: loadBest(),
  t: 0,
};

function loadBest() {
  try { return Number(localStorage.getItem("clockwork-conservatory-best")) || 0; }
  catch { return 0; }
}
function saveBest() {
  try { localStorage.setItem("clockwork-conservatory-best", String(game.best)); } catch { /* private mode */ }
}

function scene() { return SCENES[game.scene]; }
function remaining() { return scene().differences.length - game.found.size; }

function say(text, seconds) {
  game.message = text;
  game.messageUntil = game.t + (seconds || 3.2);
  statusEl.textContent = text;
}

function startScene(index, keepScore) {
  game.scene = index;
  game.found = new Set();
  game.combo = 0;
  game.misses = 0;
  game.hintsLeft = scene().hints;
  game.timeLeft = scene().seconds;
  game.elapsed = 0;
  game.sceneScore = 0;
  game.hintId = null;
  game.particles = []; game.floaters = []; game.missMarks = [];
  game.lastTickSecond = -1;
  if (!keepScore) { game.score = 0; game.hintsUsed = 0; game.totalTime = 0; game.bestCombo = 0; game.stars = [0, 0, 0]; }
  game.screen = "play";
  say(`${scene().name} — find ${scene().differences.length} differences. Click either picture.`, 4);
}

function burst(x, y, colours) {
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 150;
    game.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 50,
      life: 0, ttl: 0.55 + Math.random() * 0.5, r: 2 + Math.random() * 3.4,
      col: colours[i % colours.length],
    });
  }
}

function addScore(points, x, y, label) {
  game.score = Math.max(0, game.score + points);
  game.sceneScore += points;
  if (x !== undefined) {
    game.floaters.push({ x, y, text: label || (points >= 0 ? `+${points}` : `${points}`), life: 0, good: points >= 0 });
  }
}

function markAt(panel, lx, ly) {
  if (game.screen !== "play") return;
  ensureAudio();
  const hit = scene().differences.find((d) =>
    !game.found.has(d.id) && Math.hypot(d.x - lx, d.y - ly) <= d.r);
  const px = (panel === 0 ? LEFT_X : RIGHT_X) + lx;
  const py = PANEL_Y + ly;
  if (hit) {
    game.found.add(hit.id);
    game.combo += 1;
    game.bestCombo = Math.max(game.bestCombo, game.combo);
    const points = 200 + (game.combo - 1) * 50;
    addScore(points, px, py - 14);
    burst(LEFT_X + hit.x, PANEL_Y + hit.y, ["#ffd76e", "#7fe3c0", "#ffffff", "#ef7fa8"]);
    burst(RIGHT_X + hit.x, PANEL_Y + hit.y, ["#ffd76e", "#7fe3c0", "#ffffff", "#ef7fa8"]);
    playFind(game.combo);
    if (game.hintId === hit.id) game.hintId = null;
    if (remaining() === 0) { clearScene(); return; }
    say(`${hit.label}! ${remaining()} still hiding.`, 3);
  } else {
    const already = scene().differences.some((d) =>
      game.found.has(d.id) && Math.hypot(d.x - lx, d.y - ly) <= d.r);
    if (already) { say("Already found that one — keep looking.", 2); return; }
    game.misses += 1;
    game.combo = 0;
    game.timeLeft = Math.max(0, game.timeLeft - 5);
    game.shakeUntil = game.t + 0.35;
    game.missMarks.push({ panel, x: lx, y: ly, life: 0 });
    addScore(-50, px, py - 14, "−50 · −5s");
    playMiss();
    say("Nothing different there. Five seconds tick away…", 2.4);
    if (game.timeLeft <= 0) timeUp();
  }
}

function useHint() {
  if (game.screen !== "play") return;
  ensureAudio();
  const left = scene().differences.filter((d) => !game.found.has(d.id));
  if (!left.length) return;
  if (game.hintsLeft <= 0) { say("No hints left in this room — trust your eyes.", 2.6); return; }
  game.hintsLeft -= 1;
  game.hintsUsed += 1;
  const pick = left[Math.floor(Math.random() * left.length)];
  game.hintId = pick.id;
  game.hintUntil = game.t + 3;
  addScore(-150);
  playHint();
  say("A brass ring glimmers where something changed… (−150)", 3);
}

function clearScene() {
  const bonus = Math.ceil(game.timeLeft) * 10;
  addScore(bonus);
  const clean = game.misses === 0 && game.hintsLeft === scene().hints;
  game.stars[game.scene] = clean && game.timeLeft > scene().seconds * 0.35 ? 3
    : game.misses <= 2 ? 2 : 1;
  game.totalTime += game.elapsed;
  if (game.scene === SCENES.length - 1) {
    game.screen = "win";
    if (game.score > game.best) { game.best = game.score; saveBest(); }
    playFanfare();
    say("Every difference found. The conservatory is in perfect order.", 5);
  } else {
    game.screen = "clear";
    playSceneClear();
    say(`${scene().name} complete! Time bonus +${bonus}.`, 5);
  }
}

function timeUp() {
  game.screen = "timeup";
  playTimeUp();
  say(`Time! ${remaining()} difference${remaining() === 1 ? "" : "s"} stayed hidden.`, 5);
}

/* ---------------- input ---------------- */

const buttons = []; // {x,y,w,h,label,action,primary} rebuilt each frame

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener("pointerdown", (event) => {
  ensureAudio();
  const p = canvasPos(event);
  for (const b of buttons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.action(); return; }
  }
  if (game.screen !== "play") return;
  game.crosshair.visible = false;
  if (p.y >= PANEL_Y && p.y <= PANEL_Y + PANEL_H) {
    if (p.x >= LEFT_X && p.x <= LEFT_X + PANEL_W) markAt(0, p.x - LEFT_X, p.y - PANEL_Y);
    else if (p.x >= RIGHT_X && p.x <= RIGHT_X + PANEL_W) markAt(1, p.x - RIGHT_X, p.y - PANEL_Y);
  }
});

canvas.addEventListener("pointermove", (event) => { game.hover = canvasPos(event); });

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "tab"].includes(key)) event.preventDefault();
  ensureAudio();
  if (key === "m") { say(toggleMute() ? "Sound off." : "Sound on.", 1.6); return; }
  if (game.screen === "title" && (key === "enter" || key === " ")) { startScene(0, false); return; }
  if (game.screen === "clear" && (key === "enter" || key === " ")) { startScene(game.scene + 1, true); return; }
  if ((game.screen === "win" || game.screen === "timeup") && key === "enter") { game.screen = "title"; return; }
  if (key === "p" || key === "escape") {
    if (game.screen === "play") game.screen = "paused";
    else if (game.screen === "paused") game.screen = "play";
    return;
  }
  if (game.screen !== "play") return;
  if (key === "h") { useHint(); return; }
  if (key === "r") {
    const keep = game.score - game.sceneScore;
    startScene(game.scene, true);
    game.score = keep;
    return;
  }
  const ch = game.crosshair;
  const step = event.shiftKey ? 42 : 16;
  if (key === "tab") { ch.panel = 1 - ch.panel; ch.visible = true; }
  else if (key === "arrowleft" || key === "a") { ch.x = Math.max(8, ch.x - step); ch.visible = true; }
  else if (key === "arrowright" || key === "d") { ch.x = Math.min(PANEL_W - 8, ch.x + step); ch.visible = true; }
  else if (key === "arrowup" || key === "w") { ch.y = Math.max(8, ch.y - step); ch.visible = true; }
  else if (key === "arrowdown" || key === "s") { ch.y = Math.min(PANEL_H - 8, ch.y + step); ch.visible = true; }
  else if (key === " " || key === "enter") { ch.visible = true; markAt(ch.panel, ch.x, ch.y); }
});

/* ---------------- drawing helpers ---------------- */

function rr(x, y, w, h, r, fill) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function text(str, x, y, size, col, align, weight, font) {
  ctx.font = `${weight || 600} ${size}px ${font || "Georgia, 'Times New Roman', serif"}`;
  ctx.fillStyle = col; ctx.textAlign = align || "left"; ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}
function gearIcon(x, y, r, rot, col) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = col;
  for (let i = 0; i < 10; i++) {
    ctx.save(); ctx.rotate((i / 10) * Math.PI * 2);
    ctx.fillRect(r * 0.8, -r * 0.14, r * 0.36, r * 0.28);
    ctx.restore();
  }
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2); ctx.fill();
  ctx.globalCompositeOperation = "source-over";
  ctx.restore();
}

function drawBackground() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#17352e"); g.addColorStop(0.55, "#10261f"); g.addColorStop(1, "#0a1a15");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // faint turning gears in the corners
  ctx.save(); ctx.globalAlpha = 0.13;
  gearIcon(36, 40, 54, game.t * 0.12, "#d9a54e");
  gearIcon(1246, 684, 66, -game.t * 0.1, "#d9a54e");
  gearIcon(1252, 36, 40, game.t * 0.16, "#7fe3c0");
  gearIcon(30, 690, 44, -game.t * 0.14, "#7fe3c0");
  ctx.restore();
  // brass frame line
  ctx.strokeStyle = "rgba(217,165,78,0.5)"; ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, W - 20, H - 20);
  ctx.strokeStyle = "rgba(217,165,78,0.22)";
  ctx.strokeRect(16, 16, W - 32, H - 32);
}

function drawButton(x, y, w, h, label, action, primary) {
  const hovered = game.hover && game.hover.x >= x && game.hover.x <= x + w &&
    game.hover.y >= y && game.hover.y <= y + h;
  rr(x, y, w, h, h / 2, primary ? (hovered ? "#e8b45e" : "#d9a54e") : (hovered ? "rgba(255,240,210,0.22)" : "rgba(255,240,210,0.10)"));
  ctx.strokeStyle = primary ? "#8a5f1e" : "rgba(217,165,78,0.65)"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, 17, primary ? "#2c1c07" : "#f3e5c3", "center", 700);
  buttons.push({ x, y, w, h, label, action });
}

function drawHud() {
  // scene name + subtitle
  text(scene().name.toUpperCase(), 28, 40, 25, "#f3e5c3", "left", 700);
  text(scene().subtitle, 28, 68, 15.5, "#a8c8b8", "left", 400, "Verdana, sans-serif");

  // remaining counter — big and unmissable
  const cx = 640;
  rr(cx - 118, 24, 236, 66, 16, "rgba(0,0,0,0.34)");
  ctx.strokeStyle = "rgba(217,165,78,0.7)"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(cx - 118, 24, 236, 66, 16); ctx.stroke();
  text(String(remaining()), cx - 70, 58, 46, "#ffd76e", "center", 800);
  text(remaining() === 1 ? "difference" : "differences", cx + 30, 40, 16, "#f3e5c3", "center", 700, "Verdana, sans-serif");
  text("still hiding", cx + 30, 60, 16, "#f3e5c3", "center", 700, "Verdana, sans-serif");
  text(`${game.found.size} of ${scene().differences.length} found`, cx + 30, 80, 12.5, "#a8c8b8", "center", 400, "Verdana, sans-serif");
  // found pips
  const total = scene().differences.length;
  for (let i = 0; i < total; i++) {
    const px = cx - ((total - 1) * 22) / 2 + i * 22;
    ctx.beginPath(); ctx.arc(px, 102, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < game.found.size ? "#7fe3c0" : "rgba(255,255,255,0.16)";
    ctx.fill();
    if (i < game.found.size) {
      ctx.strokeStyle = "#0d2b21"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(px - 3.4, 102); ctx.lineTo(px - 1, 104.6); ctx.lineTo(px + 3.8, 99); ctx.stroke();
    }
  }

  // score / combo / timer on the right
  text("SCORE", 1004, 34, 12.5, "#a8c8b8", "right", 700, "Verdana, sans-serif");
  text(game.score.toLocaleString("en-US"), 1004, 58, 30, "#ffffff", "right", 800);
  if (game.combo >= 2) text(`COMBO ×${game.combo}`, 1004, 84, 15, "#ffd76e", "right", 800, "Verdana, sans-serif");

  const secs = Math.max(0, Math.ceil(game.timeLeft));
  const low = game.timeLeft <= 15 && game.screen === "play";
  text(`${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`,
    1092, 52, 34, low ? "#ff8f7d" : "#f3e5c3", "center", 800);
  // timer bar
  const frac = Math.max(0, game.timeLeft / scene().seconds);
  rr(1024, 76, 136, 10, 5, "rgba(255,255,255,0.14)");
  rr(1024, 76, 136 * frac, 10, 5, low ? "#ff6b57" : "#7fe3c0");

  drawButton(1180, 28, 72, 34, isMuted() ? "♪ off" : "♪ on", () => { say(toggleMute() ? "Sound off." : "Sound on.", 1.6); });
  drawButton(1180, 68, 72, 34, game.screen === "paused" ? "▶ go" : "❚❚", () => {
    if (game.screen === "play") game.screen = "paused";
    else if (game.screen === "paused") game.screen = "play";
  });
}

function drawPanels() {
  const shake = game.t < game.shakeUntil
    ? Math.sin(game.t * 90) * 5 * (game.shakeUntil - game.t) : 0;
  for (const [panel, px] of [[0, LEFT_X], [1, RIGHT_X]]) {
    ctx.save();
    ctx.translate(shake, 0);
    // frame + shadow
    ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
    rr(px - 7, PANEL_Y - 7, PANEL_W + 14, PANEL_H + 14, 24, "#6d4a2a");
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    rr(px - 7, PANEL_Y - 7, PANEL_W + 14, PANEL_H + 14, 24, null);
    ctx.strokeStyle = "#d9a54e"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.roundRect(px - 7, PANEL_Y - 7, PANEL_W + 14, PANEL_H + 14, 24); ctx.stroke();
    paintPanel(ctx, game.scene, panel === 1, px, PANEL_Y, game.t);
    ctx.restore();

    // found markers on both pictures
    for (const d of scene().differences) {
      if (!game.found.has(d.id)) continue;
      const mx = px + d.x, my = PANEL_Y + d.y;
      const pulse = 1 + Math.sin(game.t * 3.2) * 0.05;
      ctx.beginPath(); ctx.arc(mx, my, 34 * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,215,110,0.95)"; ctx.lineWidth = 4; ctx.stroke();
      ctx.beginPath(); ctx.arc(mx, my, 39 * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(127,227,192,0.75)"; ctx.lineWidth = 2.4; ctx.stroke();
      // tick badge
      ctx.beginPath(); ctx.arc(mx + 27, my - 27, 12, 0, Math.PI * 2);
      ctx.fillStyle = "#1d9e75"; ctx.fill();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(mx + 21.5, my - 27); ctx.lineTo(mx + 25.5, my - 22.5); ctx.lineTo(mx + 33, my - 32); ctx.stroke();
    }
    // hint ring
    if (game.hintId && game.t < game.hintUntil) {
      const d = scene().differences.find((v) => v.id === game.hintId);
      if (d) {
        const mx = px + d.x, my = PANEL_Y + d.y;
        const grow = 46 + Math.sin(game.t * 6) * 10;
        ctx.beginPath(); ctx.arc(mx, my, grow, 0, Math.PI * 2);
        ctx.setLineDash([10, 8]); ctx.lineDashOffset = -game.t * 40;
        ctx.strokeStyle = "#ffe98a"; ctx.lineWidth = 4; ctx.stroke();
        ctx.setLineDash([]);
        text("?", mx, my - grow - 14, 26, "#ffe98a", "center", 800);
      }
    }
    // miss marks
    for (const m of game.missMarks) {
      if (m.panel !== panel) continue;
      const alpha = Math.max(0, 1 - m.life / 0.9);
      ctx.strokeStyle = `rgba(255,107,87,${alpha})`; ctx.lineWidth = 5; ctx.lineCap = "round";
      const mx = px + m.x, my = PANEL_Y + m.y, s = 13;
      ctx.beginPath();
      ctx.moveTo(mx - s, my - s); ctx.lineTo(mx + s, my + s);
      ctx.moveTo(mx + s, my - s); ctx.lineTo(mx - s, my + s);
      ctx.stroke();
    }
  }
  // keyboard crosshair
  if (game.crosshair.visible && game.screen === "play") {
    const ch = game.crosshair;
    const mx = (ch.panel === 0 ? LEFT_X : RIGHT_X) + ch.x, my = PANEL_Y + ch.y;
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(mx, my, 17, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#ffd76e";
    ctx.beginPath();
    ctx.moveTo(mx - 26, my); ctx.lineTo(mx - 9, my);
    ctx.moveTo(mx + 9, my); ctx.lineTo(mx + 26, my);
    ctx.moveTo(mx, my - 26); ctx.lineTo(mx, my - 9);
    ctx.moveTo(mx, my + 9); ctx.lineTo(mx, my + 26);
    ctx.stroke();
  }
}

function drawFooter() {
  const msg = game.t < game.messageUntil ? game.message
    : "Click either picture where they differ. A wrong click costs 5 seconds.";
  text(msg, 28, 648, 19, "#f3e5c3", "left", 600);
  text("Arrows/WASD + Space to mark · Tab swaps picture · H hint · P pause · R restart · M sound",
    28, 682, 14.5, "#8fb3a2", "left", 400, "Verdana, sans-serif");
  drawButton(880, 634, 196, 46, `✦ Hint (${game.hintsLeft} left)`, useHint);
  drawButton(1092, 634, 160, 46, "↻ Restart room", () => {
    const keep = game.score - game.sceneScore;
    startScene(game.scene, true);
    game.score = keep;
  });
}

function drawTitle() {
  // live scene behind a veil, so the title already shows the game
  game.scene = 0;
  drawPanels();
  ctx.fillStyle = "rgba(8,22,17,0.62)"; ctx.fillRect(0, 0, W, H);
  rr(290, 92, 700, 470, 28, "rgba(13,36,28,0.94)");
  ctx.strokeStyle = "#d9a54e"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.roundRect(290, 92, 700, 470, 28); ctx.stroke();
  gearIcon(372, 168, 30, game.t * 0.4, "#d9a54e");
  gearIcon(908, 168, 30, -game.t * 0.4, "#d9a54e");
  text("THE CLOCKWORK", 640, 150, 30, "#a8c8b8", "center", 700);
  text("CONSERVATORY", 640, 204, 64, "#f3e5c3", "center", 800);
  text("A spot-the-difference hunt through three brass-and-glass rooms.", 640, 248, 19, "#cfe6d8", "center", 400, "Verdana, sans-serif");
  const lines = [
    "Two pictures, a handful of quiet changes. Click either picture to mark one.",
    "Finds build a combo. Wrong clicks cost 5 seconds. Hints cost 150 points.",
    "Clear all three rooms before the clock runs out.",
  ];
  lines.forEach((l, i) => text(l, 640, 292 + i * 30, 17.5, "#e8f2ea", "center", 400, "Verdana, sans-serif"));
  SCENES.forEach((s, i) => {
    const x = 352 + i * 196;
    rr(x, 396, 180, 74, 14, "rgba(255,240,210,0.08)");
    ctx.strokeStyle = "rgba(217,165,78,0.55)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(x, 396, 180, 74, 14); ctx.stroke();
    text(s.name.split("·")[1].trim(), x + 90, 420, 16.5, "#f3e5c3", "center", 700);
    text(`${s.differences.length} differences · ${s.seconds}s`, x + 90, 448, 14, "#a8c8b8", "center", 400, "Verdana, sans-serif");
  });
  drawButton(490, 492, 300, 56, "▶  Begin the hunt", () => startScene(0, false), true);
  if (game.best > 0) text(`Best score: ${game.best.toLocaleString("en-US")}`, 640, 586, 16, "#ffd76e", "center", 700, "Verdana, sans-serif");
  text("Mouse or keyboard — arrows + Space mark, Tab swaps picture, H for a hint.", 640, 664, 15, "#8fb3a2", "center", 400, "Verdana, sans-serif");
}

function starRow(x, y, n, size) {
  for (let i = 0; i < 3; i++) {
    const sx = x + (i - 1) * (size * 2.3);
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k / 10) * Math.PI * 2;
      const r = k % 2 === 0 ? size : size * 0.45;
      const px = sx + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = i < n ? "#ffd76e" : "rgba(255,255,255,0.18)";
    ctx.fill();
  }
}

function overlayCard(title, lines, buttonsSpec) {
  ctx.fillStyle = "rgba(8,22,17,0.58)"; ctx.fillRect(0, 0, W, H);
  rr(340, 150, 600, 420, 28, "rgba(13,36,28,0.96)");
  ctx.strokeStyle = "#d9a54e"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.roundRect(340, 150, 600, 420, 28); ctx.stroke();
  text(title, 640, 212, 40, "#f3e5c3", "center", 800);
  lines.forEach((l, i) => {
    if (l.stars !== undefined) starRow(640, 268 + i * 38, l.stars, 17);
    else text(l.text, 640, 268 + i * 38, l.size || 19, l.col || "#e8f2ea", "center", l.weight || 400, "Verdana, sans-serif");
  });
  if (buttonsSpec.length === 1) {
    drawButton(490, 470, 300, 54, buttonsSpec[0].label, buttonsSpec[0].action, true);
  } else {
    drawButton(420, 470, 210, 54, buttonsSpec[0].label, buttonsSpec[0].action, true);
    drawButton(650, 470, 210, 54, buttonsSpec[1].label, buttonsSpec[1].action, false);
  }
}

function drawEndScreens() {
  if (game.screen === "paused") {
    overlayCard("Paused", [
      { text: "The gears hold their breath.", size: 19 },
      { text: `${remaining()} differences still hiding in ${scene().name}.`, size: 17, col: "#a8c8b8" },
    ], [{ label: "▶  Keep hunting", action: () => { game.screen = "play"; } }]);
  } else if (game.screen === "clear") {
    overlayCard("Room complete!", [
      { stars: game.stars[game.scene] },
      { text: `${scene().name} is in perfect order.`, size: 19 },
      { text: `Score so far: ${game.score.toLocaleString("en-US")}`, size: 21, col: "#ffd76e", weight: 700 },
      { text: `Next: ${SCENES[game.scene + 1].name} — ${SCENES[game.scene + 1].differences.length} differences.`, size: 16, col: "#a8c8b8" },
    ], [{ label: "▶  Next room", action: () => startScene(game.scene + 1, true) }]);
  } else if (game.screen === "timeup") {
    overlayCard("Time's up!", [
      { text: `${remaining()} difference${remaining() === 1 ? "" : "s"} stayed hidden in ${scene().name}.`, size: 19 },
      { text: `You found ${game.found.size} of ${scene().differences.length}.`, size: 17, col: "#a8c8b8" },
      { text: `Score: ${game.score.toLocaleString("en-US")}`, size: 21, col: "#ffd76e", weight: 700 },
    ], [
      { label: "↻  Try again", action: () => { const keep = game.score - game.sceneScore; startScene(game.scene, true); game.score = keep; } },
      { label: "Title", action: () => { game.screen = "title"; } },
    ]);
  } else if (game.screen === "win") {
    const rank = rankFor(game.score);
    const totalStars = game.stars.reduce((a, b) => a + b, 0);
    overlayCard("The conservatory gleams!", [
      { stars: Math.min(3, Math.round(totalStars / 3)) },
      { text: rank.title, size: 27, col: "#ffd76e", weight: 800 },
      { text: rank.note, size: 16.5, col: "#cfe6d8" },
      { text: `Final score: ${game.score.toLocaleString("en-US")}   ·   Best combo ×${game.bestCombo}`, size: 19, weight: 700 },
      { text: `Hints used: ${game.hintsUsed}   ·   Stars: ${totalStars} of 9   ·   Best: ${game.best.toLocaleString("en-US")}`, size: 16, col: "#a8c8b8" },
    ], [{ label: "▶  Hunt again", action: () => startScene(0, false) }]);
  }
}

function drawEffects(dt) {
  for (const p of game.particles) {
    p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
    const a = Math.max(0, 1 - p.life / p.ttl);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.col; ctx.globalAlpha = a; ctx.fill(); ctx.globalAlpha = 1;
  }
  game.particles = game.particles.filter((p) => p.life < p.ttl);
  for (const f of game.floaters) {
    f.life += dt;
    const a = Math.max(0, 1 - f.life / 1.25);
    ctx.globalAlpha = a;
    text(f.text, f.x, f.y - f.life * 46, 24, f.good ? "#ffd76e" : "#ff8f7d", "center", 800, "Verdana, sans-serif");
    ctx.globalAlpha = 1;
  }
  game.floaters = game.floaters.filter((f) => f.life < 1.25);
  for (const m of game.missMarks) m.life += dt;
  game.missMarks = game.missMarks.filter((m) => m.life < 0.9);
}

/* ---------------- screenshot staging (?shot=…) ---------------- */

function stageShot(name) {
  game.t = 2.4;
  if (name === "title") { game.screen = "title"; return; }
  if (name === "cover") {
    startScene(1, false);
    game.found = new Set(["lantern", "orchid", "cat"]);
    game.score = 1450; game.combo = 3; game.bestCombo = 3;
    game.timeLeft = 74; game.hintsLeft = 2;
    say("The cat left its cushion! 4 still hiding.", 99);
    burst(LEFT_X + 424, PANEL_Y + 428, ["#ffd76e", "#7fe3c0", "#ffffff"]);
    game.particles.forEach((p) => { p.life = 0.18; p.x += p.vx * 0.18; p.y += p.vy * 0.18; });
    return;
  }
  if (name === "hint") {
    startScene(2, true);
    game.found = new Set(["moon", "saturn", "owl", "candles"]);
    game.score = 2980; game.combo = 4; game.bestCombo = 4;
    game.timeLeft = 63; game.hintsLeft = 2;
    game.hintId = "telescope"; game.hintUntil = 99;
    say("A brass ring glimmers where something changed… (−150)", 99);
    return;
  }
  if (name === "win") {
    startScene(2, true);
    game.found = new Set(SCENES[2].differences.map((d) => d.id));
    game.score = 4860; game.best = 4860; game.bestCombo = 7;
    game.hintsUsed = 1; game.stars = [3, 2, 3]; game.timeLeft = 41;
    game.screen = "win";
    say("Every difference found. The conservatory is in perfect order.", 99);
  }
}

/* ---------------- main loop ---------------- */

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) game.t += dt;

  if (game.screen === "play" && !shot) {
    game.timeLeft -= dt;
    game.elapsed += dt;
    const secs = Math.ceil(game.timeLeft);
    if (secs <= 10 && secs >= 1 && secs !== game.lastTickSecond) {
      game.lastTickSecond = secs; playTick();
    }
    if (game.timeLeft <= 0) { game.timeLeft = 0; timeUp(); }
  }

  buttons.length = 0;
  drawBackground();
  if (game.screen === "title") {
    drawTitle();
  } else {
    drawHud();
    drawPanels();
    drawFooter();
    if (game.screen !== "play") drawEndScreens();
  }
  drawEffects(shot ? 0 : dt);
  canvas.style.cursor = game.screen === "play" ? "crosshair" : "pointer";
  requestAnimationFrame(frame);
}

if (shot) stageShot(shot);
requestAnimationFrame(frame);
