import './style.css';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

let t = 0;
function frame(now: number) {
  t = now / 1000;
  ctx.fillStyle = '#0b1026';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 48px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Starling', canvas.width / 2, canvas.height / 2 - 10);
  ctx.fillStyle = '#8ecae6';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('wind currents · stars · daily seed', canvas.width / 2, canvas.height / 2 + 28);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
