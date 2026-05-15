'use strict';

// ─── Audio context (lazy init on first interaction) ───────────────────────────
let audioCtx = null;

function getAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

function playHeartbeat() {
  const ctx = getAudio();
  const now = ctx.currentTime;

  function thump(t, freq, decay) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.4, t + decay);
    gain.gain.setValueAtTime(0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + decay);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + decay);
  }

  thump(now,        60, 0.25);
  thump(now + 0.28, 55, 0.22);
}

function playCreak() {
  const ctx = getAudio();
  const now = ctx.currentTime;
  const buf = ctx.createBuffer(1, ctx.sampleRate * 1.2, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const t = i / ctx.sampleRate;
    data[i] = (Math.random() * 2 - 1) * 0.08 * Math.exp(-t * 2)
              * Math.sin(2 * Math.PI * (80 + 40 * Math.sin(t * 3)) * t);
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.6, now);
  gain.gain.linearRampToValueAtTime(0, now + 1.2);
  src.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
}

function playScream() {
  const ctx = getAudio();
  const now = ctx.currentTime;

  // White noise burst
  const buf = ctx.createBuffer(1, ctx.sampleRate * 0.8, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  const src = ctx.createBufferSource();
  src.buffer = buf;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(1.5, now + 0.02);
  gain.gain.linearRampToValueAtTime(0, now + 0.8);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1800, now);
  filter.frequency.linearRampToValueAtTime(800, now + 0.8);
  filter.Q.value = 0.5;

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);

  // High pitch shriek
  const osc = ctx.createOscillator();
  const og = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(900, now);
  osc.frequency.linearRampToValueAtTime(400, now + 0.7);
  og.gain.setValueAtTime(0.4, now);
  og.gain.linearRampToValueAtTime(0, now + 0.7);
  osc.connect(og);
  og.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.7);
}

function playAmbient() {
  const ctx = getAudio();
  const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    last = last * 0.998 + (Math.random() * 2 - 1) * 0.002;
    data[i] = last;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 400;

  const gain = ctx.createGain();
  gain.gain.value = 0.15;

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start();
  return src;
}

// ─── Custom cursor ─────────────────────────────────────────────────────────────
const cursorDot = document.getElementById('cursor-dot');
let mouseX = window.innerWidth / 2;
let mouseY = window.innerHeight / 2;

document.addEventListener('mousemove', (e) => {
  mouseX = e.clientX;
  mouseY = e.clientY;
  cursorDot.style.left = mouseX + 'px';
  cursorDot.style.top  = mouseY + 'px';
});

// ─── Fog canvas ────────────────────────────────────────────────────────────────
const fogCanvas = document.getElementById('fog');
const fogCtx = fogCanvas.getContext('2d');

function resizeFog() {
  fogCanvas.width  = window.innerWidth;
  fogCanvas.height = window.innerHeight;
}
resizeFog();
window.addEventListener('resize', resizeFog);

const fogParticles = [];
for (let i = 0; i < 18; i++) {
  fogParticles.push({
    x:     Math.random() * window.innerWidth,
    y:     Math.random() * window.innerHeight,
    r:     150 + Math.random() * 220,
    speed: 0.12 + Math.random() * 0.2,
    alpha: 0.04 + Math.random() * 0.06,
    drift: (Math.random() - 0.5) * 0.3,
  });
}

function drawFog() {
  fogCtx.clearRect(0, 0, fogCanvas.width, fogCanvas.height);
  for (const p of fogParticles) {
    const grad = fogCtx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
    grad.addColorStop(0, `rgba(80, 20, 20, ${p.alpha})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    fogCtx.fillStyle = grad;
    fogCtx.beginPath();
    fogCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    fogCtx.fill();

    p.x += p.speed + p.drift;
    p.y += p.drift * 0.4;
    if (p.x - p.r > fogCanvas.width) p.x = -p.r;
    if (p.y - p.r > fogCanvas.height) p.y = -p.r;
    if (p.y + p.r < 0) p.y = fogCanvas.height + p.r;
  }
  requestAnimationFrame(drawFog);
}
drawFog();

// ─── Blood drips ───────────────────────────────────────────────────────────────
const bloodContainer = document.getElementById('blood-drips');
for (let i = 0; i < 60; i++) {
  const d = document.createElement('div');
  d.className = 'drip';
  const h = 20 + Math.random() * 60;
  d.style.setProperty('--h', h + 'px');
  d.style.setProperty('--dur', (2.5 + Math.random() * 4) + 's');
  d.style.setProperty('--delay', (Math.random() * 8) + 's');
  d.style.marginLeft = (Math.random() * window.innerWidth / 60) + 'px';
  bloodContainer.appendChild(d);
}

// ─── Typewriter ────────────────────────────────────────────────────────────────
const messages = [
  'Ты слышишь это? Тихий шёпот из-за стены?',
  'Здесь кто-то был до тебя. Они не ушли.',
  'Закрой глаза. Нет. Не делай этого.',
  'Дверь в конце коридора не должна открываться.',
  'Оно знает, что ты читаешь это прямо сейчас.',
];
let msgIndex = 0;
let charIndex = 0;
let isDeleting = false;
const typeEl = document.getElementById('typewriter');
let typingStarted = false;

function typeWrite() {
  if (!typingStarted) return;
  const msg = messages[msgIndex];

  if (!isDeleting) {
    typeEl.textContent = msg.slice(0, charIndex + 1);
    charIndex++;
    if (charIndex === msg.length) {
      isDeleting = true;
      setTimeout(typeWrite, 2800);
      return;
    }
    setTimeout(typeWrite, 55 + Math.random() * 45);
  } else {
    typeEl.textContent = msg.slice(0, charIndex - 1);
    charIndex--;
    if (charIndex === 0) {
      isDeleting = false;
      msgIndex = (msgIndex + 1) % messages.length;
      setTimeout(typeWrite, 600);
      return;
    }
    setTimeout(typeWrite, 28);
  }
}

setTimeout(() => {
  typingStarted = true;
  typeWrite();
}, 3200);

// ─── Eyes in the dark ─────────────────────────────────────────────────────────
const eyesContainer = document.getElementById('eyes-container');

const whisperTexts = [
  'беги', 'ты не один', 'за тобой', 'не смотри', 'слышишь?',
  'выходи', 'оно здесь', 'молчи', 'не поворачивайся',
  'я вижу тебя', 'уходи', 'помогите',
];

function spawnEyes() {
  const pair = document.createElement('div');
  pair.className = 'eye-pair';

  const zone = Math.random();
  let x, y;
  if (zone < 0.25)      { x = Math.random() * 20;      y = Math.random() * 80 + 10; }
  else if (zone < 0.5)  { x = 80 + Math.random() * 18; y = Math.random() * 80 + 10; }
  else if (zone < 0.75) { x = Math.random() * 80 + 10; y = Math.random() * 15; }
  else                  { x = Math.random() * 80 + 10; y = 80 + Math.random() * 15; }

  pair.style.left = x + '%';
  pair.style.top  = y + '%';

  for (let i = 0; i < 2; i++) {
    const orb = document.createElement('div');
    orb.className = 'eye-orb';
    pair.appendChild(orb);
  }

  eyesContainer.appendChild(pair);
  setTimeout(() => pair.remove(), 6000);
}

setInterval(spawnEyes, 3500);

// Make eyes follow cursor
document.addEventListener('mousemove', () => {
  document.querySelectorAll('.eye-orb').forEach(orb => {
    const rect = orb.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top  + rect.height / 2;
    const dx = mouseX - cx;
    const dy = mouseY - cy;
    const angle = Math.atan2(dy, dx);
    const dist = Math.min(4, Math.hypot(dx, dy) * 0.1);
    orb.style.transform = `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist}px)`;
  });
});

// ─── Whispers ─────────────────────────────────────────────────────────────────
const whispersLayer = document.getElementById('whispers-layer');

function spawnWhisper() {
  const w = document.createElement('div');
  w.className = 'whisper';
  w.textContent = whisperTexts[Math.floor(Math.random() * whisperTexts.length)];
  w.style.left = (5 + Math.random() * 85) + '%';
  w.style.top  = (10 + Math.random() * 75) + '%';
  whispersLayer.appendChild(w);
  setTimeout(() => w.remove(), 4000);
}

setInterval(spawnWhisper, 4500);

// ─── Screen flicker ───────────────────────────────────────────────────────────
const flickerOverlay = document.getElementById('flicker-overlay');

function randomFlicker() {
  const duration = 60 + Math.random() * 120;
  flickerOverlay.style.opacity = 0.3 + Math.random() * 0.5;
  setTimeout(() => {
    flickerOverlay.style.opacity = 0;
    const next = 4000 + Math.random() * 10000;
    setTimeout(randomFlicker, next);
  }, duration);
}
setTimeout(randomFlicker, 5000);

// ─── Door button ──────────────────────────────────────────────────────────────
const doorBtn = document.getElementById('door-btn');

setTimeout(() => {
  doorBtn.classList.remove('hidden');
}, 8000);

doorBtn.addEventListener('click', () => {
  playCreak();
  getAudio();
  doorBtn.textContent = 'скрипит...';
  doorBtn.disabled = true;

  setTimeout(() => {
    doorBtn.textContent = 'открывается...';
  }, 1000);

  setTimeout(triggerScreamer, 2200);
});

// ─── Screamer ────────────────────────────────────────────────────────────────
const screamer = document.getElementById('screamer');
let screamerActive = false;

function triggerScreamer() {
  if (screamerActive) return;
  screamerActive = true;

  playScream();
  screamer.classList.remove('hidden');

  document.body.style.overflow = 'auto';

  setTimeout(() => {
    screamer.classList.add('hidden');
    screamerActive = false;
    doorBtn.textContent = 'закрыть';
    doorBtn.disabled = false;
    doorBtn.removeEventListener('click', triggerScreamer);
  }, 2500);
}

// ─── Heartbeat loop ──────────────────────────────────────────────────────────
let heartbeatInterval = null;

function startHeartbeat() {
  if (heartbeatInterval) return;
  playHeartbeat();
  heartbeatInterval = setInterval(playHeartbeat, 1100);
  playAmbient();
}

// Start audio on first interaction
let audioStarted = false;
function initAudio() {
  if (audioStarted) return;
  audioStarted = true;
  startHeartbeat();
}

document.addEventListener('mousemove', initAudio, { once: true });
document.addEventListener('click',     initAudio, { once: true });
document.addEventListener('keydown',   initAudio, { once: true });
