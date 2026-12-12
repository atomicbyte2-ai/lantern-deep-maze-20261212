// lightingPass.js — the warm amber lantern pool, flare beam, sparks and vignette.
// Feel shown statically: light falloff sells the oil economy in one still frame.
import { VIEW, tileToScreen } from './wallRenderer.js';
import { lightRadiusTiles } from './lanternOilModel.js';
import { tileHash } from './mazeGenerator.js';

export function drawLightingPass(ctx, state, cam) {
  const { x: sx, y: sy } = tileToScreen(cam, state.player.px, state.player.py);
  const cx = sx + VIEW.tile / 2, cy = sy + VIEW.tile / 2;
  const radius = lightRadiusTiles(state) * VIEW.tile;
  const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, radius);
  glow.addColorStop(0, 'rgba(255,196,86,0.34)');
  glow.addColorStop(0.55, 'rgba(255,160,60,0.13)');
  glow.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, VIEW.top, VIEW.w, VIEW.bottom - VIEW.top);
  if (state.flare) drawFlareBeam(ctx, state, cam);
  // Lantern sparks drifting in the pool of light.
  for (let i = 0; i < 26; i++) {
    const a = tileHash(i, 4, 1) * Math.PI * 2 + state.frame / 90;
    const d = 24 + tileHash(i, 8, 2) * radius * 0.72;
    const x = cx + Math.cos(a) * d;
    const y = cy + Math.sin(a) * d * 0.72 - ((state.frame + i * 17) % 44);
    ctx.fillStyle = `rgba(255,214,120,${0.35 + tileHash(i, 2, 3) * 0.5})`;
    ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  const vignette = ctx.createRadialGradient(VIEW.w / 2, 390, 300, VIEW.w / 2, 390, 780);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(1,8,12,0.52)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, VIEW.top, VIEW.w, VIEW.bottom - VIEW.top);
}
function drawFlareBeam(ctx, state, cam) {
  const f = state.flare;
  const start = tileToScreen(cam, f.x, f.y);
  const end = tileToScreen(cam, f.x + f.dir.x * 11, f.y + f.dir.y * 11);
  const sx = start.x + VIEW.tile / 2, sy = start.y + VIEW.tile / 2;
  const ex = end.x + VIEW.tile / 2, ey = end.y + VIEW.tile / 2;
  ctx.save();
  ctx.strokeStyle = 'rgba(251,146,60,0.30)';
  ctx.lineWidth = VIEW.tile * 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,237,213,0.55)';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.shadowColor = '#fb923c'; ctx.shadowBlur = 34;
  ctx.fillStyle = '#fff7ed';
  ctx.beginPath(); ctx.arc(ex, ey, 13, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
