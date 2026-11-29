import './style.css';
import {
  createGame,
  startGame,
  restartGame,
  setFlap,
  togglePause,
  stepGame,
  type GameState,
  shareText,
  shareCode,
} from './core';
import { render, type Particle } from './ui/render';
import { AudioFX } from './ui/audio';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

const WORLD_W = 960;
const WORLD_H = 540;

function resize() {
  const scale = Math.min(window.innerWidth / WORLD_W, window.innerHeight / WORLD_H);
  canvas.width = Math.floor(WORLD_W * scale);
  canvas.height = Math.floor(WORLD_H * scale);
  canvas.style.width = `${canvas.width}px`;
  canvas.style.height = `${canvas.height}px`;
}
window.addEventListener('resize', resize);
resize();

const storage = typeof localStorage !== 'undefined' ? localStorage : null;
const state: GameState = createGame({
  bounds: { width: WORLD_W, height: WORLD_H },
  storage,
});

const audio = new AudioFX();

const shareBtn = document.getElementById('share') as HTMLButtonElement | null;
const toast = document.getElementById('toast') as HTMLDivElement | null;
let toastTimer = 0;
function showToast(msg: string): void {
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('show'), 1600);
}
async function copyShare(): Promise<void> {
  const text = shareText(state.seedCode, state.score, state.bestScore, state.collected, state.stars.stars.length);
  try {
    await navigator.clipboard.writeText(text);
    showToast('Copied seed to clipboard');
  } catch {
    // Fallback for non-secure contexts
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); showToast('Copied seed to clipboard'); }
    catch { showToast(`Seed: ${shareCode(state.seedCode)}`); }
    ta.remove();
  }
}
shareBtn?.addEventListener('click', (e) => { e.stopPropagation(); void copyShare(); });
const particles: Particle[] = [];
let lastTime = performance.now();
let lastCollected = 0;
let lastPhase = state.phase;
let lastPaused = state.paused;

function spawnBurst(x: number, y: number): void {
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 60 + Math.random() * 160;
    particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 40,
      life: 0.6 + Math.random() * 0.4,
      maxLife: 1,
      color: Math.random() < 0.5 ? '#ffd166' : '#fff3c4',
      size: 2 + Math.random() * 3,
    });
  }
}

function frame(now: number) {
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;

  if (state.phase === 'playing' && !state.paused) {
    stepGame(state, dt);
    if (state.collected > lastCollected) {
      spawnBurst(state.bird.x, state.bird.y);
      audio.star(state.stars.combo);
      lastCollected = state.collected;
    }
    // Wind ambience follows local wind strength
    const wind = state.zones.reduce((acc, z) => {
      const dx = Math.abs(state.bird.x - z.x);
      const dy = Math.abs(state.bird.y - z.y);
      if (dx < z.width / 2 && dy < z.height / 2) return acc + z.strength;
      return acc;
    }, 0);
    audio.setWindLevel(wind / 700);
  }

  if (state.phase === 'gameover' && lastPhase === 'playing') audio.over();
  if (state.paused && lastPhase === state.phase && !lastPaused) audio.pause();
  if (!state.paused && lastPaused) audio.resume();
  lastPaused = state.paused;
  lastPhase = state.phase;

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 300 * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }

  const scale = canvas.width / WORLD_W;
  ctx.save();
  ctx.scale(scale, scale);
  render(ctx, state, { time: now / 1000, particles });
  ctx.restore();

  requestAnimationFrame(frame);
}

function press() {
  audio.startWind();
  if (state.phase === 'menu') {
    startGame(state);
    setFlap(state, true);
    audio.flap();
  } else if (state.phase === 'gameover') {
    restartGame(state);
    setFlap(state, true);
    audio.flap();
  } else if (state.paused) {
    togglePause(state);
  } else {
    setFlap(state, true);
    audio.flap();
  }
}
function release() {
  setFlap(state, false);
}

function restart() {
  if (state.phase === 'playing' || state.phase === 'gameover') {
    restartGame(state);
    lastCollected = 0;
  }
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') {
    e.preventDefault();
    if (!e.repeat) press();
  } else if (e.code === 'KeyP' || e.code === 'Escape') {
    e.preventDefault();
    togglePause(state);
  } else if (e.code === 'KeyM') {
    audio.muted = !audio.muted;
  } else if (e.code === 'KeyR') {
    restart();
  } else if (e.code === 'KeyC') {
    void copyShare();
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') release();
});
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  press();
});
window.addEventListener('pointerup', release);
window.addEventListener('pointercancel', release);

requestAnimationFrame(frame);
