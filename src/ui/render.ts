// Canvas 2D renderer for Starling. Reads pure core state; no game logic here.

import type { GameState } from '../core/game';
import type { WindZone } from '../core/wind';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number; // 0..1 remaining
  maxLife: number;
  color: string;
  size: number;
}

export interface RenderInfo {
  time: number; // wall-clock seconds for animation
  particles: Particle[];
}

const SKY_TOP = '#1b2a52';
const SKY_MID = '#3a4a7a';
const SKY_BOTTOM = '#e8a56b';

function drawSky(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, SKY_TOP);
  g.addColorStop(0.55, SKY_MID);
  g.addColorStop(1, SKY_BOTTOM);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Sun
  const sx = w * 0.78;
  const sy = h * 0.22;
  const sun = ctx.createRadialGradient(sx, sy, 4, sx, sy, 90);
  sun.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
  sun.addColorStop(0.35, 'rgba(255, 214, 120, 0.55)');
  sun.addColorStop(1, 'rgba(255, 214, 120, 0)');
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(sx, sy, 90, 0, Math.PI * 2);
  ctx.fill();
}

function drawClouds(ctx: CanvasRenderingContext2D, w: number, h: number, time: number): void {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
  for (let i = 0; i < 4; i++) {
    const speed = 8 + i * 5;
    const cx = ((i * 320 + time * speed) % (w + 320)) - 160;
    const cy = h * (0.12 + (i % 3) * 0.14);
    const s = 0.7 + (i % 3) * 0.35;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70 * s, 18 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 40 * s, cy + 6 * s, 46 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 44 * s, cy + 8 * s, 40 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawVignette(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(5,8,20,0.38)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function drawHills(ctx: CanvasRenderingContext2D, w: number, h: number, time: number): void {
  const layers = [
    { color: '#2c3a5e', amp: 46, base: 0.78, speed: 6, freq: 0.004 },
    { color: '#1f2a45', amp: 60, base: 0.86, speed: 12, freq: 0.006 },
    { color: '#141c30', amp: 70, base: 0.94, speed: 20, freq: 0.008 },
  ];
  for (const L of layers) {
    ctx.fillStyle = L.color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) {
      const y =
        h * L.base -
        Math.sin((x + time * L.speed) * L.freq) * L.amp -
        Math.sin((x + time * L.speed * 0.6) * L.freq * 2.3) * L.amp * 0.35;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWindZone(ctx: CanvasRenderingContext2D, z: WindZone, time: number): void {
  const x0 = z.x - z.width / 2;
  const y0 = z.y - z.height / 2;
  const grad = ctx.createLinearGradient(0, y0, 0, y0 + z.height);
  grad.addColorStop(0, 'rgba(140, 220, 255, 0)');
  grad.addColorStop(0.5, 'rgba(140, 220, 255, 0.16)');
  grad.addColorStop(1, 'rgba(140, 220, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(x0, y0, z.width, z.height);

  // Flowing streaks
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, z.width, z.height);
  ctx.clip();
  ctx.strokeStyle = 'rgba(190, 235, 255, 0.55)';
  ctx.lineWidth = 2;
  const rows = Math.max(2, Math.floor(z.height / 22));
  for (let r = 0; r < rows; r++) {
    const ry = y0 + ((r + 0.5) / rows) * z.height;
    const phase = time * (60 + z.strength * 0.12) + r * 137;
    ctx.beginPath();
    for (let x = x0; x <= x0 + z.width; x += 14) {
      const yy = ry + Math.sin((x + phase) * 0.02) * 5;
      if (x === x0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, time: number, id: number): void {
  const pulse = 1 + Math.sin(time * 4 + id * 1.7) * 0.12;
  const rr = r * pulse;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(time * 1.5 + id) * 0.2);
  // Glow
  const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, rr * 2.4);
  glow.addColorStop(0, 'rgba(255, 224, 130, 0.8)');
  glow.addColorStop(1, 'rgba(255, 224, 130, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, rr * 2.4, 0, Math.PI * 2);
  ctx.fill();
  // 5-point star
  ctx.fillStyle = '#ffd166';
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? rr : rr * 0.45;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Sparkle glint
  const glint = (Math.sin(time * 3 + id * 2.3) + 1) / 2;
  if (glint > 0.55) {
    ctx.globalAlpha = (glint - 0.55) * 1.6;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.4;
    const gx = rr * 0.35, gy = -rr * 0.35, gl = rr * 0.55;
    ctx.beginPath();
    ctx.moveTo(gx - gl, gy); ctx.lineTo(gx + gl, gy);
    ctx.moveTo(gx, gy - gl); ctx.lineTo(gx, gy + gl);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawBird(ctx: CanvasRenderingContext2D, state: GameState, time: number): void {
  const { x, y, vx, vy } = state.bird;
  // Soft shadow on the ground
  const groundY = state.bounds.height - 8;
  const heightAbove = Math.max(0, groundY - y);
  const shadowScale = Math.max(0.25, 1 - heightAbove / 600);
  ctx.save();
  ctx.globalAlpha = 0.22 * shadowScale;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(x, groundY + 6, 16 * shadowScale, 4 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const angle = Math.max(-0.5, Math.min(0.6, vy * 0.0012));
  const flapPhase = state.flap ? time * 28 : time * 6;
  const wing = Math.sin(flapPhase);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(vx < -10 ? -1 : 1, 1);
  ctx.rotate(angle);

  // Tail
  ctx.fillStyle = '#5a3d2b';
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.lineTo(-24, -6);
  ctx.lineTo(-24, 6);
  ctx.closePath();
  ctx.fill();

  // Body
  const body = ctx.createLinearGradient(0, -10, 0, 10);
  body.addColorStop(0, '#8a5a3b');
  body.addColorStop(0.5, '#c98a5a');
  body.addColorStop(1, '#f0d9b5');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing (flaps)
  ctx.save();
  ctx.translate(-2, -2);
  ctx.rotate(-0.5 - wing * 0.7);
  ctx.fillStyle = '#6e452c';
  ctx.beginPath();
  ctx.ellipse(-4, -6, 12, 6, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a3b';
  ctx.beginPath();
  ctx.ellipse(-4, -5, 8, 3.5, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Head + beak
  ctx.fillStyle = '#c98a5a';
  ctx.beginPath();
  ctx.arc(12, -4, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4a259';
  ctx.beginPath();
  ctx.moveTo(17, -4);
  ctx.lineTo(25, -2);
  ctx.lineTo(17, 0);
  ctx.closePath();
  ctx.fill();
  // Eye
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(13.5, -5.5, 1.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  for (const p of particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * a + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHUD(ctx: CanvasRenderingContext2D, state: GameState, w: number): void {
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillText(`Score ${state.score}`, 17, 37);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`Score ${state.score}`, 16, 36);

  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(`Best ${state.bestScore}`, 16, 58);
  ctx.fillText(`Stars ${state.collected}/${state.stars.stars.length}`, 16, 78);

  if (state.stars.combo > 1) {
    ctx.textAlign = 'right';
    const pulse = 1 + Math.max(0, 1 - (state.time - state.stars.lastCollectAt) * 2) * 0.35;
    ctx.font = `bold ${Math.round(22 * pulse)}px system-ui, sans-serif`;
    ctx.fillStyle = '#ffd166';
    ctx.fillText(`x${(1 + (state.stars.combo - 1) * 0.5).toFixed(1)} combo ${state.stars.combo}`, w - 16, 36);
  }

  ctx.textAlign = 'right';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillText(`seed ${state.seedCode}`, w - 16, 58);
}

function drawOverlay(ctx: CanvasRenderingContext2D, state: GameState, w: number, h: number): void {
  ctx.fillStyle = 'rgba(10, 14, 32, 0.55)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';

  if (state.phase === 'menu') {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('Starling', w / 2, h / 2 - 60);
    ctx.fillStyle = '#ffffff';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Ride the wind currents. Collect the stars.', w / 2, h / 2 - 20);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('Hold SPACE / W / ↑ or press & hold to flap', w / 2, h / 2 + 12);
    ctx.fillText('Press SPACE or tap to begin', w / 2, h / 2 + 40);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('P pause · M mute · R restart', w / 2, h / 2 + 100);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`Daily seed: ${state.seedCode}`, w / 2, h / 2 + 76);
  } else if (state.phase === 'gameover') {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText('Run over', w / 2, h / 2 - 70);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(`Score ${state.score}`, w / 2, h / 2 - 18);
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(`Best ${state.bestScore}   ·   Best combo x${state.bestCombo}   ·   ${state.collected} stars`, w / 2, h / 2 + 16);
    ctx.fillText(`Run ${state.time.toFixed(1)}s   ·   Difficulty x${state.difficulty.toFixed(2)}`, w / 2, h / 2 + 40);
    if (state.newBest) {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText('★ New best! ★', w / 2, h / 2 + 70);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText('Press SPACE or tap to fly again', w / 2, h / 2 + (state.newBest ? 96 : 70));
  }
}

export function render(ctx: CanvasRenderingContext2D, state: GameState, info: RenderInfo): void {
  const w = state.bounds.width;
  const h = state.bounds.height;
  const time = info.time;

  drawSky(ctx, w, h);
  drawClouds(ctx, w, h, time);
  drawHills(ctx, w, h, time);

  for (const z of state.zones) drawWindZone(ctx, z, time);

  for (const s of state.stars.stars) {
    if (!s.collected) drawStar(ctx, s.x, s.y, s.radius, time, s.id);
  }

  drawParticles(ctx, info.particles);
  drawBird(ctx, state, time);
  drawHUD(ctx, state, w);

  drawVignette(ctx, w, h);

  if (state.phase === 'playing' && state.paused) {
    ctx.fillStyle = 'rgba(10, 14, 32, 0.55)';
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText('Paused', w / 2, h / 2 - 8);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Press P or Esc to resume', w / 2, h / 2 + 28);
  } else if (state.phase !== 'playing') {
    drawOverlay(ctx, state, w, h);
  }
}
