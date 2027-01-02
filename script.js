const NAME = 'Scuttumaniiii 🎀';
const LOVE = 'I love You ❤️';
const FONT = 'Georgia, "Times New Roman", serif';
const INK = '#f1ece4';

const canvas = document.getElementById('magic');
const ctx = canvas.getContext('2d');
const portrait = document.getElementById('portrait');
const hint = document.getElementById('hint');
const mute = document.getElementById('mute');

let w, h, particles = [], hearts = [], text = NAME, stage = 0, timer;
const pointer = { x: -999, y: -999, down: false };

// Draw the text off screen, sized to the window, and return the points it covers.
function textPoints(message) {
  const off = document.createElement('canvas');
  off.width = w; off.height = h;
  const o = off.getContext('2d', { willReadFrequently: true });
  o.font = `100px ${FONT}`;
  const size = Math.min(100 * w * 0.9 / o.measureText(message).width, h * 0.25);
  o.font = `${size}px ${FONT}`;
  o.textAlign = 'center';
  o.textBaseline = 'middle';
  o.fillStyle = INK;
  o.fillText(message, w / 2, h / 2);
  const data = o.getImageData(0, 0, w, h).data;
  const gap = Math.max(3, Math.round(size / 22));
  const points = [];
  for (let y = 0; y < h; y += gap)
    for (let x = 0; x < w; x += gap)
    {
      const i = (y * w + x) * 4;
      if (data[i + 3] > 128) points.push({ x, y, r: gap * 0.45, c: `rgb(${data[i] & 240},${data[i + 1] & 240},${data[i + 2] & 240})` });
    }
  return points;
}

function setText(message) {
  text = message;
  particles = textPoints(message).map((p, i) => ({
    x: particles[i] ? particles[i].x : Math.random() * w,
    y: particles[i] ? particles[i].y : Math.random() * h,
    tx: p.x, ty: p.y, r: p.r, c: p.c
  }));
}

function resize() {
  w = window.innerWidth;
  h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2); // sharp on laptop and phone screens
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  setText(text);
  setTiles();
}

// The portrait is cut into small tiles so it can break apart under the cursor or finger.
let tiles = [], box, backdrop, fade = 0;
function setTiles() {
  tiles = [];
  if (!portrait.naturalWidth) return;
  const iw = portrait.naturalWidth, ih = portrait.naturalHeight;
  const k = Math.min(w / iw, h / ih);
  box = { x: (w - iw * k) / 2, y: (h - ih * k) / 2, w: iw * k, h: ih * k };
  // Faint "ILoveYou" fills the screen around the square portrait, at the portrait's letter size.
  const cw = box.w / 170, cell = document.createElement('canvas');
  cell.width = Math.round(cw * 8);
  cell.height = Math.round(cw * 1.4);
  const o = cell.getContext('2d');
  o.font = `bold ${cw * 1.7}px monospace`;
  o.textBaseline = 'middle';
  o.fillStyle = 'rgba(241, 236, 228, .2)';
  o.fillText('ILoveYou', 0, cell.height / 2, cell.width);
  backdrop = ctx.createPattern(cell, 'repeat');
  const cols = 70, rows = Math.round(cols * ih / iw);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const tx = box.x + c * box.w / cols, ty = box.y + r * box.h / rows;
      tiles.push({ sx: c * iw / cols, sy: r * ih / rows, sw: iw / cols, sh: ih / rows,
                   x: tx, y: ty, tx, ty, w: box.w / cols, h: box.h / rows });
    }
}
portrait.addEventListener('load', setTiles);

// Push a piece away from the pointer, then let it drift home.
function drift(p, cx, cy, reach) {
  const dx = p.x + cx - pointer.x, dy = p.y + cy - pointer.y, d = Math.hypot(dx, dy) || 1;
  if (d < reach) { const push = (reach - d) / reach * 12; p.x += dx / d * push; p.y += dy / d * push; }
  p.x += (p.tx - p.x) * 0.06;
  p.y += (p.ty - p.y) * 0.06;
}

function drawPortrait() {
  fade = Math.min(1, fade + 0.008);
  ctx.globalAlpha = fade;
  ctx.fillStyle = '#0e0d0c';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = backdrop;
  ctx.fillRect(0, 0, w, h);
  let moved = false;
  for (const t of tiles) {
    drift(t, t.w / 2, t.h / 2, pointer.down ? 130 : 80);
    if (Math.abs(t.x - t.tx) + Math.abs(t.y - t.ty) > 0.3) moved = true;
  }
  if (moved) for (const t of tiles) ctx.drawImage(portrait, t.sx, t.sy, t.sw, t.sh, t.x, t.y, t.w + 0.5, t.h + 0.5);
  else ctx.drawImage(portrait, box.x, box.y, box.w, box.h); // at rest: one clean image, no seams
  ctx.globalAlpha = 1;
}

// 0: name, 1: I love You, 2: portrait. A tap moves on; it also moves on by itself.
function go(next) {
  clearTimeout(timer);
  stage = next;
  fade = 0;
  setText(stage === 0 ? NAME : LOVE);
  hint.textContent = stage === 2 ? 'Tap to see it again' : 'Tap me';
  if (stage === 0) timer = setTimeout(() => go(1), 8000);
  if (stage === 1 && portrait.naturalWidth) timer = setTimeout(() => go(2), 5000);
}

// A short original music-box loop, made in the browser so there is no audio file.
let audio, music, step = 0;
const notes = [523, 659, 784, 988, 880, 784, 659, 0, 587, 698, 880, 1047, 988, 880, 784, 0];
function playNote() {
  const f = notes[step++ % notes.length];
  if (!f) return;
  const osc = audio.createOscillator(), gain = audio.createGain();
  osc.type = 'triangle';
  osc.frequency.value = f;
  gain.gain.setValueAtTime(0.08, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 1.2);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + 1.2);
}
function setMusic(on) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  audio = audio || new AudioCtx();
  audio.resume();
  clearInterval(music);
  music = on ? setInterval(playNote, 380) : null;
  mute.hidden = false;
  mute.textContent = on ? 'Music off' : 'Music on';
}
mute.addEventListener('click', () => setMusic(!music));

// Pointer events cover both mouse and finger.
let start;
function move(e) { pointer.x = e.clientX; pointer.y = e.clientY; }
canvas.addEventListener('pointerdown', e => { move(e); pointer.down = true; start = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointermove', move);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('pointerleave', release);
canvas.addEventListener('pointerup', e => {
  if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 12) {
    if (!audio) setMusic(true);
    go(portrait.naturalWidth ? (stage + 1) % 3 : (stage + 1) % 2);
  }
  release();
});
function release() { pointer.down = false; pointer.x = pointer.y = -999; start = null; }

function drawHeart(x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.3);
  ctx.bezierCurveTo(x - s, y - s * 0.5, x - s * 0.4, y - s, x, y - s * 0.4);
  ctx.bezierCurveTo(x + s * 0.4, y - s, x + s, y - s * 0.5, x, y + s * 0.3);
  ctx.fill();
}

function frame() {
  requestAnimationFrame(frame);
  // While the portrait fades in, the last text frame stays underneath it.
  if (stage === 2 && tiles.length) return drawPortrait();
  ctx.clearRect(0, 0, w, h);

  if (hearts.length < 25 && Math.random() < 0.06)
    hearts.push({ x: Math.random() * w, y: h + 20, s: 6 + Math.random() * 12, v: 0.4 + Math.random() });
  ctx.fillStyle = 'rgba(176, 40, 52, .55)';
  hearts = hearts.filter(q => q.y > -20);
  for (const q of hearts) { q.y -= q.v; drawHeart(q.x, q.y, q.s); }

  const reach = pointer.down ? 130 : 70;
  for (const p of particles) {
    drift(p, 0, 0, reach);
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

window.addEventListener('resize', resize);
resize();
go(0);
frame();
