// Synthesised sound: glassy chimes for finds, a soft wooden knock for
// misses, a ticking clock under time pressure and a little fanfare.
// Everything is WebAudio oscillators — no audio files at all.

let ctx = null;
let master = null;
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, at, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || "sine";
  osc.frequency.setValueAtTime(freq, at);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, at + dur);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(vol, at + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(at); osc.stop(at + dur + 0.05);
}

export function playFind(combo) {
  if (!ctx) return;
  const now = ctx.currentTime;
  const base = 659.25 * Math.pow(2, Math.min(combo, 8) / 12); // rises with combo
  tone(base, now, 0.5, "sine", 0.32);
  tone(base * 2, now, 0.34, "sine", 0.12);
  tone(base * 1.5, now + 0.07, 0.44, "triangle", 0.2);
  tone(base * 2.02, now + 0.14, 0.5, "sine", 0.1);
}

export function playMiss() {
  if (!ctx) return;
  const now = ctx.currentTime;
  tone(196, now, 0.22, "triangle", 0.3, 130);
  tone(98, now, 0.26, "sine", 0.28, 74);
}

export function playHint() {
  if (!ctx) return;
  const now = ctx.currentTime;
  [880, 1108.7, 1318.5].forEach((f, i) => tone(f, now + i * 0.09, 0.4, "sine", 0.16));
}

export function playTick() {
  if (!ctx) return;
  tone(1174.7, ctx.currentTime, 0.06, "square", 0.05);
}

export function playSceneClear() {
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
    tone(f, now + i * 0.11, 0.6, "triangle", 0.24);
    tone(f * 2, now + i * 0.11, 0.4, "sine", 0.07);
  });
}

export function playFanfare() {
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
  notes.forEach((f, i) => {
    tone(f, now + i * 0.14, 0.7, "triangle", 0.26);
    tone(f / 2, now + i * 0.14, 0.7, "sine", 0.14);
  });
  tone(1568, now + notes.length * 0.14, 1.1, "sine", 0.18);
}

export function playTimeUp() {
  if (!ctx) return;
  const now = ctx.currentTime;
  [392, 329.63, 261.63].forEach((f, i) => tone(f, now + i * 0.2, 0.55, "triangle", 0.24));
}
