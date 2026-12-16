// Procedural painting for the three conservatory rooms. Every picture is
// drawn from shapes on a 600 x 500 panel; `right` flips the handful of
// details that are the differences. No images, no fonts, no network.

const TAU = Math.PI * 2;

function circ(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function ell(c, x, y, rx, ry, rot, fill) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function rr(c, x, y, w, h, r, fill) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function poly(c, pts, fill) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function line(c, x1, y1, x2, y2, stroke, width) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = stroke; c.lineWidth = width || 2; c.lineCap = "round"; c.stroke();
}
function grad(c, x, y, w, h, stops) {
  const g = c.createLinearGradient(x, y, x, y + h);
  for (const [at, col] of stops) g.addColorStop(at, col);
  return g;
}
function shadow(c, x, y, rx) { ell(c, x, y, rx, rx * 0.22, 0, "rgba(30,20,10,0.18)"); }

/* ---------- shared conservatory furniture ---------- */

function glassArches(c, frame, glass, sky) {
  c.fillStyle = sky; c.fillRect(0, 0, 600, 500);
  // arched window panes
  for (let i = 0; i < 4; i++) {
    const x = 28 + i * 148;
    c.beginPath();
    c.moveTo(x, 392); c.lineTo(x, 150);
    c.quadraticCurveTo(x + 62, 34, x + 124, 150);
    c.lineTo(x + 124, 392); c.closePath();
    c.fillStyle = glass; c.fill();
    c.strokeStyle = frame; c.lineWidth = 7; c.stroke();
    line(c, x + 62, 62, x + 62, 392, frame, 4);
    line(c, x + 4, 218, x + 120, 218, frame, 4);
    line(c, x + 4, 308, x + 120, 308, frame, 4);
    // diagonal shine
    c.save(); c.clip();
    c.fillStyle = "rgba(255,255,255,0.10)";
    poly(c, [[x + 18, 392], [x + 66, 90], [x + 92, 90], [x + 46, 392]], "rgba(255,255,255,0.10)");
    c.restore();
  }
  // cornice + hanging chains
  rr(c, 0, 0, 600, 26, 0, frame);
  rr(c, 0, 26, 600, 6, 0, "rgba(255,220,150,0.35)");
}

function tiledFloor(c, top, dark, light) {
  c.fillStyle = grad(c, 0, top, 600, 500 - top, [[0, light], [1, dark]]);
  c.fillRect(0, top, 600, 500 - top);
  c.strokeStyle = "rgba(60,40,20,0.25)"; c.lineWidth = 2;
  for (let i = 0; i <= 10; i++) line(c, i * 60 - 30, 500, 200 + i * 24, top, "rgba(60,40,20,0.22)", 2);
  for (let i = 1; i < 4; i++) line(c, 0, top + i * i * 9, 600, top + i * i * 9, "rgba(60,40,20,0.22)", 2);
  ell(c, 300, top + 52, 190, 30, 0, "rgba(255,240,200,0.13)");
}

function leaf(c, x, y, len, ang, col) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.beginPath(); c.moveTo(0, 0);
  c.quadraticCurveTo(len * 0.5, -len * 0.34, len, 0);
  c.quadraticCurveTo(len * 0.5, len * 0.34, 0, 0);
  c.fillStyle = col; c.fill();
  line(c, 2, 0, len - 3, 0, "rgba(0,0,0,0.18)", 1.6);
  c.restore();
}

function fern(c, x, y, s, cols) {
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.34;
    leaf(c, x, y, s * (0.75 + 0.3 * Math.cos(i * 2.1)), a, cols[i % cols.length]);
  }
}

function pot(c, x, y, w, col, rim) {
  shadow(c, x, y + w * 0.62, w * 0.62);
  poly(c, [[x - w / 2, y], [x + w / 2, y], [x + w * 0.36, y + w * 0.62], [x - w * 0.36, y + w * 0.62]], col);
  rr(c, x - w / 2 - 4, y - 12, w + 8, 16, 5, rim);
  ell(c, x, y - 4, w / 2 - 2, 7, 0, "#4a3220");
}

function flower(c, x, y, r, petal, centre) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    ell(c, x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72, r * 0.62, r * 0.4, a, petal);
  }
  circ(c, x, y, r * 0.42, centre);
  circ(c, x - r * 0.12, y - r * 0.12, r * 0.14, "rgba(255,255,255,0.5)");
}

function tulip(c, x, y, h, col) {
  line(c, x, y, x + 3, y - h, "#2e7d46", 4);
  leaf(c, x, y - h * 0.35, 30, -0.5, "#3f9e5f");
  const ty = y - h;
  poly(c, [[x - 13, ty], [x - 11, ty - 26], [x - 4, ty - 16], [x + 3, ty - 30], [x + 9, ty - 16], [x + 15, ty - 24], [x + 14, ty], [x, ty + 8]], col);
  ell(c, x - 4, ty - 12, 4, 11, 0.2, "rgba(255,255,255,0.35)");
}

function gear(c, x, y, r, teeth, rot, brass, dark) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.fillStyle = brass;
  for (let i = 0; i < teeth; i++) {
    c.save(); c.rotate((i / teeth) * TAU);
    rr(c, r * 0.82, -r * 0.13, r * 0.34, r * 0.26, 3, brass);
    c.restore();
  }
  circ(c, 0, 0, r, brass);
  circ(c, 0, 0, r * 0.78, dark);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    circ(c, Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52, r * 0.17, brass);
  }
  circ(c, 0, 0, r * 0.3, brass);
  c.restore();
}

function butterfly(c, x, y, s, wing, spot, t) {
  const flap = 0.55 + 0.45 * Math.sin(t * 9 + x);
  c.save(); c.translate(x, y + Math.sin(t * 2.2 + x) * 5);
  for (const dir of [-1, 1]) {
    ell(c, dir * s * 0.62 * flap, -s * 0.34, s * 0.66 * flap, s * 0.46, dir * -0.5, wing);
    ell(c, dir * s * 0.52 * flap, s * 0.34, s * 0.52 * flap, s * 0.38, dir * 0.55, wing);
    circ(c, dir * s * 0.66 * flap, -s * 0.36, s * 0.16, spot);
    circ(c, dir * s * 0.5 * flap, s * 0.34, s * 0.11, spot);
  }
  ell(c, 0, 0, s * 0.14, s * 0.62, 0, "#33241a");
  circ(c, 0, -s * 0.66, s * 0.2, "#33241a");
  line(c, 0, -s * 0.8, -s * 0.4, -s * 1.15, "#33241a", 2);
  line(c, 0, -s * 0.8, s * 0.4, -s * 1.15, "#33241a", 2);
  c.restore();
}

function bird(c, x, y, body, belly) {
  ell(c, x, y, 24, 18, -0.25, body);
  ell(c, x + 5, y + 6, 15, 11, -0.25, belly);
  circ(c, x + 19, y - 13, 12, body);
  poly(c, [[x + 29, y - 14], [x + 42, y - 10], [x + 29, y - 6]], "#f2a03d");
  circ(c, x + 22, y - 16, 3, "#1c1410");
  circ(c, x + 23, y - 17, 1.2, "#fff");
  poly(c, [[x - 20, y - 2], [x - 44, y - 14], [x - 38, y + 4], [x - 20, y + 8]], body);
  ell(c, x - 2, y - 3, 15, 9, -0.5, "rgba(0,0,0,0.18)");
  line(c, x + 2, y + 16, x + 2, y + 26, "#8a5a2b", 3);
  line(c, x + 12, y + 15, x + 12, y + 25, "#8a5a2b", 3);
}

function hangingPlant(c, x, y, s, cols) {
  line(c, x, 26, x, y - 14, "rgba(70,50,25,0.7)", 3);
  poly(c, [[x - s, y - 14], [x + s, y - 14], [x + s * 0.55, y + s * 0.8], [x - s * 0.55, y + s * 0.8]], "#8a5a33");
  rr(c, x - s - 3, y - 22, s * 2 + 6, 12, 5, "#a06a3a");
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.42;
    leaf(c, x, y - 18, s * 1.5, a, cols[i % cols.length]);
  }
  for (const dx of [-s * 0.8, 0, s * 0.8]) {
    c.beginPath(); c.moveTo(x + dx, y + 6);
    c.quadraticCurveTo(x + dx * 1.25, y + s * 1.3, x + dx * 0.9, y + s * 2.1);
    c.strokeStyle = cols[1]; c.lineWidth = 3; c.stroke();
    leaf(c, x + dx * 1.1, y + s * 1.1, 20, 0.7, cols[0]);
    leaf(c, x + dx * 0.95, y + s * 1.8, 17, 2.4, cols[2]);
  }
}

/* ---------- scene I: the dawn glasshouse ---------- */

function paintDawn(c, right, t) {
  glassArches(c, "#7a4b21", "rgba(255,214,150,0.20)",
    grad(c, 0, 0, 600, 500, [[0, "#ffe3ae"], [0.45, "#ffd9a0"], [0.75, "#f7c489"], [1, "#e8a869"]]));

  // sun — difference: smaller and pink on the right
  const sx = 104, sy = 88;
  const sunR = right ? 24 : 34;
  const glow = c.createRadialGradient(sx, sy, 4, sx, sy, 92);
  glow.addColorStop(0, right ? "rgba(255,150,170,0.55)" : "rgba(255,190,80,0.65)");
  glow.addColorStop(1, "rgba(255,190,80,0)");
  c.fillStyle = glow; c.fillRect(sx - 95, sy - 95, 190, 190);
  c.save(); c.translate(sx, sy); c.rotate(t * 0.05);
  for (let i = 0; i < 12; i++) {
    c.save(); c.rotate((i / 12) * TAU);
    poly(c, [[sunR + 4, -5], [sunR + 22, 0], [sunR + 4, 5]], right ? "#f49bb4" : "#f7b733");
    c.restore();
  }
  c.restore();
  circ(c, sx, sy, sunR, right ? "#f78fb0" : "#ffb340");
  circ(c, sx - sunR * 0.3, sy - sunR * 0.3, sunR * 0.45, right ? "#ffc2d4" : "#ffd98a");

  // distant rooftops + hills through the glass
  poly(c, [[0, 392], [0, 330], [90, 300], [180, 338], [270, 306], [370, 342], [470, 312], [600, 346], [600, 392]], "rgba(146,96,52,0.35)");
  for (const [hx, hy] of [[70, 322], [300, 330], [505, 330]]) {
    rr(c, hx, hy, 44, 34, 2, "rgba(120,72,40,0.5)");
    poly(c, [[hx - 5, hy], [hx + 22, hy - 20], [hx + 49, hy]], "rgba(96,54,30,0.55)");
  }

  tiledFloor(c, 392, "#b07a45", "#e0aa6e");

  // clock — difference: hands move on the right
  line(c, 512, 26, 512, 52, "#5d3a17", 5);
  circ(c, 512, 92, 42, "#6d421c");
  circ(c, 512, 92, 36, "#c9974f");
  circ(c, 512, 92, 31, "#fff6e3");
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    line(c, 512 + Math.cos(a) * 25, 92 + Math.sin(a) * 25, 512 + Math.cos(a) * 29, 92 + Math.sin(a) * 29, "#7a4b21", 2.4);
  }
  const hourA = right ? -Math.PI / 2 + (3 / 12) * TAU : -Math.PI / 2 + (10.17 / 12) * TAU;
  const minA = right ? -Math.PI / 2 : -Math.PI / 2 + (2 / 60) * TAU;
  line(c, 512, 92, 512 + Math.cos(hourA) * 17, 92 + Math.sin(hourA) * 17, "#3a2410", 5);
  line(c, 512, 92, 512 + Math.cos(minA) * 25, 92 + Math.sin(minA) * 25, "#3a2410", 3.4);
  circ(c, 512, 92, 4.5, "#b03a2e");

  hangingPlant(c, 238, 96, 30, ["#3f9e5f", "#2e7d46", "#63bd7d"]);
  hangingPlant(c, 392, 78, 24, ["#57a773", "#35794e", "#7cc793"]);

  // butterfly — difference: wing colour
  butterfly(c, 452, 146, 30, right ? "#1fa8a0" : "#8e5cc7", right ? "#d8fff6" : "#ffe3f2", t);
  butterfly(c, 180, 196, 18, "#f28c4b", "#fff1d6", t + 2);

  // back shelf of small pots
  rr(c, 150, 330, 300, 10, 4, "#7a4b21");
  line(c, 170, 340, 170, 392, "#6d421c", 7); line(c, 430, 340, 430, 392, "#6d421c", 7);
  const shelfCols = ["#c65d3b", "#3f7d8c", "#c9974f", "#7d4b8c", "#4b8c5a"];
  for (let i = 0; i < 5; i++) {
    const px = 182 + i * 60;
    fern(c, px, 306, 34, ["#3f9e5f", "#2e7d46", "#63bd7d"]);
    pot(c, px, 306, 34, shelfCols[i], shelfCols[i]);
    if (i % 2 === 0) flower(c, px + 12, 278, 9, i === 2 ? "#f6c453" : "#ef7fa8", "#fff3c4");
  }

  // tulip pot — difference: yellow tulip missing on the right
  fern(c, 96, 446, 46, ["#35794e", "#2e7d46", "#4da866"]);
  tulip(c, 66, 448, 66, "#e34b5f");
  if (!right) tulip(c, 96, 450, 84, "#f6c453");
  tulip(c, 126, 448, 60, "#ef7fa8");
  pot(c, 96, 446, 74, "#b0532f", "#8f3f22");

  // round tea table + teapot — difference: teapot colour
  shadow(c, 306, 472, 92);
  ell(c, 306, 424, 96, 17, 0, "#8a5a33");
  ell(c, 306, 418, 96, 17, 0, "#c9974f");
  ell(c, 306, 416, 82, 13, 0, "#e3b96e");
  line(c, 306, 432, 306, 468, "#6d421c", 10);
  ell(c, 306, 472, 44, 8, 0, "#6d421c");
  const tea = right ? "#2e6fb7" : "#c0392b";
  const teaDark = right ? "#1d4e82" : "#922b21";
  ell(c, 306, 392, 40, 30, 0, tea);
  ell(c, 292, 380, 16, 11, -0.5, "rgba(255,255,255,0.35)");
  poly(c, [[268, 386], [240, 368], [246, 356], [274, 374]], teaDark); // spout
  c.beginPath(); c.arc(348, 390, 17, -1.2, 1.25); c.strokeStyle = teaDark; c.lineWidth = 8; c.stroke();
  ell(c, 306, 364, 17, 8, 0, teaDark);
  circ(c, 306, 355, 7, "#f6c453");
  // steam curls
  c.strokeStyle = "rgba(255,255,255,0.75)"; c.lineWidth = 3.4;
  for (const dx of [-8, 8]) {
    c.beginPath();
    for (let i = 0; i <= 20; i++) {
      const yy = 344 - i * 2.1, xx = 306 + dx + Math.sin(i * 0.55 + t * 3) * 5;
      if (i === 0) c.moveTo(xx, yy); else c.lineTo(xx, yy);
    }
    c.stroke();
  }
  // two cups
  for (const cx of [238, 376]) {
    poly(c, [[cx - 15, 404], [cx + 15, 404], [cx + 11, 420], [cx - 11, 420]], "#fff6e3");
    ell(c, cx, 404, 15, 4.5, 0, "#8a5a2b");
    ell(c, cx, 423, 19, 4, 0, "#e8dcc2");
  }

  // watering can + big fern, right foreground
  fern(c, 512, 448, 58, ["#2e7d46", "#3f9e5f", "#63bd7d"]);
  pot(c, 512, 448, 66, "#3f7d8c", "#2f5f6b");
  flower(c, 486, 398, 12, "#ef7fa8", "#ffe9a8");
  flower(c, 540, 404, 10, "#f6c453", "#c65d3b");
  const canX = 428, canY = 462;
  rr(c, canX - 26, canY - 30, 52, 34, 8, "#5b8c5a");
  poly(c, [[canX - 24, canY - 22], [canX - 56, canY - 44], [canX - 48, canY - 52], [canX - 18, canY - 32]], "#4a7549");
  circ(c, canX - 54, canY - 50, 8, "#3c5f3b");
  c.beginPath(); c.arc(canX + 30, canY - 16, 15, -1.3, 1.3); c.strokeStyle = "#4a7549"; c.lineWidth = 6; c.stroke();
  for (let i = 0; i < 5; i++) {
    const dx = canX - 62 - (i % 3) * 7, dy = canY - 34 + ((t * 46 + i * 13) % 30);
    ell(c, dx, dy, 2.6, 4.4, 0.3, "rgba(120,190,230,0.8)");
  }

  // gears peeking behind the plants (the clockwork heart)
  gear(c, 40, 250, 34, 10, t * 0.25, "#c9974f", "#8a5a33");
  gear(c, 566, 238, 28, 9, -t * 0.3, "#b98a45", "#7a4b21");
}

/* ---------- scene II: the orchid gallery ---------- */

function paintOrchid(c, right, t) {
  glassArches(c, "#4a3a5e", "rgba(190,170,230,0.16)",
    grad(c, 0, 0, 600, 500, [[0, "#cdbcf0"], [0.4, "#b7a3dd"], [0.75, "#9a86c4"], [1, "#7d6aa8"]]));

  // misty garden beyond the glass
  for (let i = 0; i < 7; i++) {
    const x = 40 + i * 86;
    ell(c, x, 356, 52, 62, 0, "rgba(84,110,84,0.35)");
    ell(c, x + 22, 322, 34, 44, 0, "rgba(104,138,100,0.3)");
  }
  tiledFloor(c, 392, "#5e4a72", "#8a76a8");

  // lantern — difference: lit amber vs dark green glass
  line(c, 112, 26, 112, 74, "#3a2c4a", 4);
  if (!right) {
    const glow = c.createRadialGradient(112, 118, 4, 112, 118, 86);
    glow.addColorStop(0, "rgba(255,196,86,0.7)"); glow.addColorStop(1, "rgba(255,196,86,0)");
    c.fillStyle = glow; c.fillRect(24, 30, 176, 176);
  }
  poly(c, [[88, 84], [136, 84], [128, 66], [96, 66]], "#3a2c4a");
  rr(c, 90, 84, 44, 66, 9, right ? "#2e5e4e" : "#ffb340");
  rr(c, 97, 92, 30, 50, 6, right ? "#1e4236" : "#ffd98a");
  if (!right) { ell(c, 112, 122, 7, 13, 0, "#fff3c4"); ell(c, 112, 128, 3.6, 7, 0, "#f28c4b"); }
  line(c, 90, 104, 134, 104, "#3a2c4a", 4); line(c, 90, 130, 134, 130, "#3a2c4a", 4);
  rr(c, 94, 150, 36, 9, 4, "#3a2c4a");
  circ(c, 112, 168, 5, "#c9974f");

  // branch with bird — difference: bird gone on the right
  c.beginPath(); c.moveTo(238, 108);
  c.quadraticCurveTo(330, 138, 430, 104);
  c.strokeStyle = "#5d3a2a"; c.lineWidth = 11; c.lineCap = "round"; c.stroke();
  c.beginPath(); c.moveTo(352, 124); c.quadraticCurveTo(392, 96, 428, 92);
  c.lineWidth = 6; c.stroke();
  for (const [lx, ly, a] of [[262, 106, -0.7], [300, 122, 2.6], [392, 106, -0.4], [424, 96, -1.1], [330, 132, 2.9]]) {
    leaf(c, lx, ly, 34, a, "#4da866");
  }
  flower(c, 282, 98, 11, "#ef7fa8", "#ffe9a8");
  flower(c, 412, 118, 9, "#f6c453", "#c65d3b");
  if (!right) bird(c, 336, 104, "#3f7db7", "#dceefb");

  // gear window — difference: ruby vs sapphire heart
  gear(c, 486, 142, 46, 12, t * 0.18, "#c9974f", "#6d4a7a");
  circ(c, 486, 142, 15, right ? "#2e6fb7" : "#c0392b");
  circ(c, 480, 136, 5, "rgba(255,255,255,0.65)");
  gear(c, 540, 208, 26, 9, -t * 0.24, "#a87f42", "#5e4a72");

  hangingPlant(c, 196, 84, 24, ["#4da866", "#35794e", "#7cc793"]);

  // orchid stand — difference: one bloom white on the right
  shadow(c, 238, 402, 78);
  line(c, 196, 402, 212, 330, "#4a3a5e", 8); line(c, 280, 402, 264, 330, "#4a3a5e", 8);
  rr(c, 196, 326, 84, 10, 4, "#5e4a72");
  pot(c, 238, 326, 58, "#7d4b8c", "#5e3568");
  fern(c, 238, 322, 40, ["#35794e", "#2e7d46", "#4da866"]);
  c.beginPath(); c.moveTo(238, 318); c.quadraticCurveTo(196, 250, 208, 196);
  c.strokeStyle = "#2e7d46"; c.lineWidth = 5; c.stroke();
  c.beginPath(); c.moveTo(240, 318); c.quadraticCurveTo(282, 256, 268, 206);
  c.stroke();
  const blooms = [[208, 196], [222, 238], [206, 278], [268, 206], [256, 250]];
  for (const [bx, by] of blooms) {
    flower(c, bx, by, 21, "#e5639e", "#7d2450");
    flower(c, bx + 24, by + 16, 13, "#f2a7c6", "#a83a6e");
  }
  // The one bloom that changes: pink on the left, white on the right,
  // sitting low over the pot where scenes.js points (238, 292).
  flower(c, 238, 292, 17, right ? "#fdfbf4" : "#e5639e", "#f6c453");
  ell(c, 232, 286, 5, 3.4, -0.6, "rgba(255,255,255,0.55)");

  // book stack on a side table — difference: top cover colour
  shadow(c, 516, 404, 62);
  rr(c, 462, 392, 108, 10, 4, "#5d3a2a");
  line(c, 478, 402, 478, 448, "#4a2c1e", 8); line(c, 554, 402, 554, 448, "#4a2c1e", 8);
  const bookCols = ["#3f7d8c", "#c9974f", right ? "#4b8c5a" : "#c0392b"];
  bookCols.forEach((col, i) => {
    const by = 392 - (i + 1) * 24;
    rr(c, 478 + (i % 2) * 6, by, 76, 22, 4, col);
    rr(c, 484 + (i % 2) * 6, by + 4, 64, 14, 2, "#f7ecd2");
    rr(c, 478 + (i % 2) * 6, by, 12, 22, 4, "rgba(0,0,0,0.22)");
  });
  circ(c, 516, 348 - 12, 0.1, "rgba(0,0,0,0)"); // anchor for the diff point
  // reading glasses on the books
  circ(c, 502, 312, 11, null); c.strokeStyle = "#c9974f"; c.lineWidth = 3;
  c.beginPath(); c.arc(502, 312, 11, 0, TAU); c.stroke();
  c.beginPath(); c.arc(530, 312, 11, 0, TAU); c.stroke();
  line(c, 513, 312, 519, 312, "#c9974f", 3);

  // koi pond — difference: orange koi missing on the right
  ell(c, 168, 452, 118, 38, 0, "#8a76a8");
  ell(c, 168, 448, 108, 33, 0, "#3f7d9e");
  ell(c, 140, 440, 62, 17, -0.1, "rgba(180,225,245,0.35)");
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.ellipse(120 + i * 44, 452, 26 + Math.sin(t * 2 + i) * 4, 8, 0, 0, TAU);
    c.strokeStyle = "rgba(220,245,255,0.5)"; c.lineWidth = 2.4; c.stroke();
  }
  const koi = (x, y, col, flip) => {
    c.save(); c.translate(x, y); c.scale(flip, 1);
    ell(c, 0, 0, 27, 10, 0, col);
    poly(c, [[-24, 0], [-42, -11], [-38, 0], [-42, 11]], col);
    circ(c, 12, -3, 6, "rgba(255,255,255,0.55)");
    circ(c, 19, 2, 2.4, "#1c1410");
    c.restore();
  };
  if (!right) koi(168, 448, "#f28c2e", 1);
  koi(104, 464, "#f4f0e6", -1);
  koi(238, 462, "#e5639e", 1);
  // lily pads
  for (const [lx, ly] of [[84, 434], [258, 436]]) {
    c.beginPath(); c.moveTo(lx, ly);
    c.arc(lx, ly, 17, 0.5, TAU - 0.5); c.closePath();
    c.fillStyle = "#3f9e5f"; c.fill();
  }
  flower(c, 258, 432, 10, "#f2a7c6", "#ffe9a8");

  // bench + cat — difference: cat gone on the right
  shadow(c, 424, 470, 96);
  rr(c, 340, 438, 168, 14, 6, "#5d3a2a");
  rr(c, 340, 396, 168, 12, 6, "#6d4530");
  line(c, 356, 452, 356, 478, "#4a2c1e", 9); line(c, 492, 452, 492, 478, "#4a2c1e", 9);
  line(c, 356, 408, 356, 438, "#4a2c1e", 7); line(c, 492, 408, 492, 438, "#4a2c1e", 7);
  ell(c, 424, 434, 62, 13, 0, "#a83a6e");
  ell(c, 424, 430, 62, 12, 0, "#c94f86");
  if (!right) {
    ell(c, 424, 420, 46, 20, 0, "#e8a24b");               // curled body
    ell(c, 424, 414, 40, 15, 0, "#f2b96e");
    circ(c, 388, 414, 17, "#f2b96e");                      // head
    poly(c, [[376, 402], [378, 388], [388, 398]], "#e8a24b");
    poly(c, [[392, 400], [400, 388], [404, 402]], "#e8a24b");
    poly(c, [[379, 399], [380, 392], [385, 397]], "#f2a7c6");
    // closed happy eyes + nose
    c.strokeStyle = "#5d3a17"; c.lineWidth = 2.6;
    c.beginPath(); c.arc(382, 414, 4.5, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    c.beginPath(); c.arc(395, 414, 4.5, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    poly(c, [[386, 420], [391, 420], [388.5, 424]], "#c94f86");
    // stripes + tail curling round
    for (const dx of [-6, 8, 22]) {
      c.beginPath(); c.arc(424 + dx, 416, 13, -1.1, -0.2);
      c.strokeStyle = "rgba(160,90,30,0.65)"; c.lineWidth = 4; c.stroke();
    }
    c.beginPath(); c.arc(462, 428, 17, -0.4, 2.4);
    c.strokeStyle = "#e8a24b"; c.lineWidth = 9; c.stroke();
    c.beginPath(); c.arc(462, 428, 17, 1.9, 2.4);
    c.strokeStyle = "#fff3e0"; c.lineWidth = 9; c.stroke();
    // floating zzz
    c.fillStyle = "rgba(255,255,255,0.85)";
    c.font = "bold 15px Georgia, serif";
    c.fillText("z", 368, 392 + Math.sin(t * 2) * 3);
    c.font = "bold 20px Georgia, serif";
    c.fillText("z", 356, 374 + Math.sin(t * 2 + 1) * 3);
  }

  butterfly(c, 120, 238, 20, "#7cc7e8", "#ffffff", t + 1);
  fern(c, 52, 452, 52, ["#35794e", "#2e7d46", "#4da866"]);
  pot(c, 52, 452, 54, "#5e4a72", "#4a3a5e");

  // drifting fireflies in the violet dusk (same paths in both pictures)
  for (let i = 0; i < 14; i++) {
    const fx = 60 + ((i * 173) % 480) + Math.sin(t * 0.9 + i * 2.3) * 16;
    const fy = 180 + ((i * 97) % 190) + Math.cos(t * 1.1 + i * 1.9) * 12;
    const glow = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.2 + i * 1.4));
    circ(c, fx, fy, 7, `rgba(255,233,138,${(0.16 * glow).toFixed(2)})`);
    circ(c, fx, fy, 2.4, `rgba(255,243,180,${glow.toFixed(2)})`);
  }
  // string of tiny brass bulbs along the cornice
  c.beginPath(); c.moveTo(0, 40);
  c.quadraticCurveTo(300, 78, 600, 40);
  c.strokeStyle = "rgba(58,44,74,0.8)"; c.lineWidth = 2.4; c.stroke();
  for (let i = 0; i < 13; i++) {
    const u = i / 12, bx = u * 600;
    const by = 40 + 38 * 2 * u * (1 - u) + 8;
    circ(c, bx, by, 5.5, i % 2 ? "#ffd76e" : "#f2a7c6");
    circ(c, bx - 1.6, by - 1.6, 1.8, "rgba(255,255,255,0.8)");
  }
}

/* ---------- scene III: the midnight orrery ---------- */

function paintOrrery(c, right, t) {
  glassArches(c, "#2c3350", "rgba(140,170,255,0.10)",
    grad(c, 0, 0, 600, 500, [[0, "#101736"], [0.45, "#1b2450"], [0.78, "#27305e"], [1, "#323c6e"]]));

  // stars (seeded pattern, same both panels)
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 110; i++) {
    const x = rand() * 600, y = 30 + rand() * 330, r = 0.8 + rand() * 1.9;
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.6 + i * 1.7));
    circ(c, x, y, r, `rgba(255,246,214,${(0.35 + 0.6 * tw).toFixed(2)})`);
  }

  // moon — difference: full vs crescent
  const glow = c.createRadialGradient(104, 92, 6, 104, 92, 96);
  glow.addColorStop(0, "rgba(255,240,190,0.5)"); glow.addColorStop(1, "rgba(255,240,190,0)");
  c.fillStyle = glow; c.fillRect(4, -6, 200, 200);
  circ(c, 104, 92, 36, "#f7ecd2");
  circ(c, 92, 80, 7, "#e3d3ae"); circ(c, 116, 104, 5.5, "#e3d3ae"); circ(c, 110, 76, 4, "#e9dcbc");
  if (right) circ(c, 126, 82, 31, "#141b3d");

  // comet — difference: tail flips side
  const cx = 330, cy = 78, dir = right ? -1 : 1;
  for (let i = 0; i < 5; i++) {
    const len = 96 - i * 15;
    poly(c, [[cx, cy - 5 + i * 2.4], [cx + dir * len, cy - 26 + i * 11], [cx, cy + 6 - i * 1.6]],
      `rgba(150,220,255,${0.30 - i * 0.045})`);
  }
  circ(c, cx, cy, 11, "#eaf7ff");
  circ(c, cx, cy, 6.5, "#ffffff");

  // saturn — difference: ring missing on the right
  const satGlow = c.createRadialGradient(478, 112, 4, 478, 112, 80);
  satGlow.addColorStop(0, "rgba(246,196,83,0.4)"); satGlow.addColorStop(1, "rgba(246,196,83,0)");
  c.fillStyle = satGlow; c.fillRect(396, 30, 164, 164);
  if (!right) {
    c.beginPath(); c.ellipse(478, 112, 58, 16, -0.28, Math.PI, TAU);
    c.strokeStyle = "#e8c98a"; c.lineWidth = 9; c.stroke();
  }
  circ(c, 478, 112, 30, "#f0c169");
  ell(c, 478, 102, 29, 9, 0, "#f7d894");
  ell(c, 478, 120, 28, 8, 0, "#d9a54e");
  if (!right) {
    c.beginPath(); c.ellipse(478, 112, 58, 16, -0.28, 0, Math.PI);
    c.strokeStyle = "#f2d9a0"; c.lineWidth = 9; c.stroke();
    c.beginPath(); c.ellipse(478, 112, 68, 19, -0.28, 0, Math.PI);
    c.strokeStyle = "rgba(232,201,138,0.55)"; c.lineWidth = 4; c.stroke();
  }
  circ(c, 540, 64, 9, "#b7d8f0"); circ(c, 424, 176, 7, "#f2a7c6");

  // constellation — difference: extra star + line on the right
  const stars = [[176, 140], [202, 118], [228, 138], [216, 176], [186, 190]];
  c.strokeStyle = "rgba(190,215,255,0.55)"; c.lineWidth = 2;
  c.beginPath();
  stars.forEach(([x, y], i) => (i === 0 ? c.moveTo(x, y) : c.lineTo(x, y)));
  c.stroke();
  if (right) {
    line(c, 228, 138, 258, 168, "rgba(190,215,255,0.55)", 2);
    circ(c, 258, 168, 5.5, "#fff6d6");
    circ(c, 258, 168, 10, "rgba(255,246,214,0.25)");
  }
  for (const [x, y] of stars) {
    circ(c, x, y, 4.6, "#fff6d6");
    circ(c, x, y, 9, "rgba(255,246,214,0.22)");
  }

  tiledFloor(c, 392, "#232a4a", "#3d4778");

  // banner — difference: colours swap
  line(c, 232, 196, 368, 196, "#c9974f", 5);
  circ(c, 232, 196, 6, "#f6c453"); circ(c, 368, 196, 6, "#f6c453");
  const bannerCols = right
    ? ["#2e8c7d", "#f6c453", "#2e8c7d"]
    : ["#7d3a8c", "#ef7fa8", "#7d3a8c"];
  bannerCols.forEach((col, i) => {
    const bx = 240 + i * 42;
    poly(c, [[bx, 198], [bx + 38, 198], [bx + 38, 238], [bx + 19, 226], [bx, 238]], col);
    circ(c, bx + 19, 212, 6, "rgba(255,246,214,0.9)");
  });

  // owl on a perch — difference: eyes open vs shut
  line(c, 486, 306, 578, 306, "#4a3520", 9);
  leaf(c, 500, 304, 30, 2.7, "#2e5e46"); leaf(c, 562, 304, 28, 0.4, "#35794e");
  ell(c, 532, 266, 27, 34, 0, "#8a6a45");
  ell(c, 532, 278, 18, 22, 0, "#e8dcc2");
  poly(c, [[510, 240], [514, 222], [526, 236]], "#8a6a45");
  poly(c, [[554, 240], [550, 222], [538, 236]], "#8a6a45");
  ell(c, 509, 268, 10, 24, 0.25, "#75572f");
  ell(c, 555, 268, 10, 24, -0.25, "#75572f");
  circ(c, 521, 252, 10, "#f7ecd2"); circ(c, 543, 252, 10, "#f7ecd2");
  if (right) {
    c.strokeStyle = "#3a2a16"; c.lineWidth = 3;
    c.beginPath(); c.arc(521, 250, 6, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke();
    c.beginPath(); c.arc(543, 250, 6, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke();
  } else {
    circ(c, 521, 252, 5.4, "#241a10"); circ(c, 543, 252, 5.4, "#241a10");
    circ(c, 523, 250, 1.8, "#fff"); circ(c, 545, 250, 1.8, "#fff");
  }
  poly(c, [[527, 260], [537, 260], [532, 268]], "#f2a03d");
  line(c, 522, 300, 522, 308, "#f2a03d", 4); line(c, 542, 300, 542, 308, "#f2a03d", 4);

  // orrery gears + orbiting planets, left of centre
  gear(c, 150, 282, 42, 12, t * 0.22, "#c9974f", "#2c3350");
  gear(c, 206, 318, 27, 10, -t * 0.3, "#a87f42", "#232a4a");
  circ(c, 150, 282, 11, "#f6c453");
  const orb = t * 0.7;
  line(c, 150, 282, 150 + Math.cos(orb) * 66, 282 + Math.sin(orb) * 30, "#c9974f", 3);
  circ(c, 150 + Math.cos(orb) * 66, 282 + Math.sin(orb) * 30, 9, "#5fb7d9");
  line(c, 150, 282, 150 + Math.cos(orb + 2.6) * 50, 282 + Math.sin(orb + 2.6) * 22, "#c9974f", 3);
  circ(c, 150 + Math.cos(orb + 2.6) * 50, 282 + Math.sin(orb + 2.6) * 22, 7, "#e5639e");

  // telescope — difference: swings the other way
  shadow(c, 292, 472, 86);
  const ang = right ? 0.62 : -0.62;
  c.save(); c.translate(292, 392); c.rotate(ang);
  rr(c, -16, -88, 34, 104, 13, "#7d4b2a");
  rr(c, -16, -88, 34, 22, 10, "#c9974f");
  rr(c, -13, -30, 28, 12, 5, "#c9974f");
  ell(c, 1, -88, 15, 6, 0, "#bfe3f7");
  rr(c, -7, 14, 16, 26, 6, "#5d3a1e");
  c.restore();
  circ(c, 292, 392, 13, "#c9974f");
  line(c, 292, 398, 248, 470, "#6d4a2a", 9);
  line(c, 292, 398, 292, 472, "#6d4a2a", 9);
  line(c, 292, 398, 338, 470, "#6d4a2a", 9);

  // candle desk — difference: middle flame out on the right
  shadow(c, 128, 470, 84);
  rr(c, 52, 438, 152, 12, 5, "#4a3520");
  line(c, 68, 450, 68, 480, "#3a2a16", 9); line(c, 188, 450, 188, 480, "#3a2a16", 9);
  const candleHeights = [34, 48, 28];
  candleHeights.forEach((h, i) => {
    const x = 88 + i * 40, top = 438 - h;
    rr(c, x - 9, top, 18, h, 4, "#f7ecd2");
    ell(c, x, top, 9, 3.6, 0, "#fff8e8");
    ell(c, x - 6, top + 9, 3.4, 8, 0, "#efe0c0");
    const lit = !(right && i === 1);
    if (lit) {
      const flick = Math.sin(t * 11 + i * 2.4) * 1.6;
      const glow2 = c.createRadialGradient(x, top - 13, 2, x, top - 13, 42);
      glow2.addColorStop(0, "rgba(255,196,86,0.55)"); glow2.addColorStop(1, "rgba(255,196,86,0)");
      c.fillStyle = glow2; c.fillRect(x - 44, top - 56, 88, 88);
      ell(c, x + flick, top - 13, 6, 12, flick * 0.04, "#ffb340");
      ell(c, x + flick, top - 9, 3, 6.5, 0, "#fff3c4");
    } else {
      c.beginPath(); c.moveTo(x, top - 2);
      c.quadraticCurveTo(x + 7, top - 18, x + 1, top - 32);
      c.strokeStyle = "rgba(200,205,225,0.65)"; c.lineWidth = 2.6; c.stroke();
    }
    line(c, x, top, x, top - 5, "#3a2a16", 2.4);
  });
  // open star atlas on the desk
  poly(c, [[150, 438], [182, 430], [182, 412], [150, 420]], "#f7ecd2");
  poly(c, [[182, 430], [214, 438], [214, 420], [182, 412]], "#efe0c0");
  circ(c, 166, 424, 3, "#7d3a8c"); circ(c, 196, 422, 2.4, "#2e6fb7");
  line(c, 156, 430, 176, 426, "rgba(90,70,40,0.6)", 1.8);
  line(c, 188, 428, 208, 432, "rgba(90,70,40,0.6)", 1.8);

  // globe — difference: an island missing on the right
  shadow(c, 438, 478, 56);
  line(c, 438, 452, 438, 474, "#6d4a2a", 9);
  ell(c, 438, 478, 38, 7, 0, "#4a3520");
  c.beginPath(); c.arc(438, 424, 37, 0.4, TAU - 1.1);
  c.strokeStyle = "#c9974f"; c.lineWidth = 5; c.stroke();
  circ(c, 438, 424, 33, "#2e6fb7");
  ell(c, 424, 410, 15, 10, -0.5, "#4da866");
  ell(c, 452, 436, 13, 9, 0.4, "#3f9e5f");
  ell(c, 446, 404, 9, 6, 0.2, "#63bd7d");
  if (!right) ell(c, 420, 438, 10, 7, -0.3, "#f0c169");
  ell(c, 426, 408, 12, 6, -0.6, "rgba(255,255,255,0.4)");

  fern(c, 552, 452, 46, ["#2e5e46", "#35794e", "#4da866"]);
  pot(c, 552, 452, 52, "#2c3350", "#1f2542");
  flower(c, 532, 410, 9, "#b7a3dd", "#ffe9a8");
}

const PAINTERS = [paintDawn, paintOrchid, paintOrrery];

/** Paint one picture of `sceneIndex` into the 600x500 box at (x, y). */
export function paintPanel(c, sceneIndex, right, x, y, t) {
  c.save();
  c.translate(x, y);
  c.beginPath(); c.roundRect(0, 0, 600, 500, 18); c.clip();
  PAINTERS[sceneIndex](c, right, t);
  // soft vignette so both panels feel like framed prints
  const v = c.createRadialGradient(300, 240, 240, 300, 250, 460);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(20,12,6,0.20)");
  c.fillStyle = v; c.fillRect(0, 0, 600, 500);
  c.restore();
}
