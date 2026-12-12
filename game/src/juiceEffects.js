// juiceEffects.js — ripples behind the keeper, impact text with the numbers,
// and the finish burst on the exit gate. A finish that lands, in a still.
import { VIEW, tileToScreen } from './wallRenderer.js';

export function drawJuiceEffects(ctx, state, cam) {
  for (const ripple of state.ripples) {
    const { x: sx, y: sy } = tileToScreen(cam, ripple.x, ripple.y);
    const grow = 1 - ripple.ttl / 0.9;
    ctx.strokeStyle = `rgba(125,211,252,${0.55 * (1 - grow)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(sx + VIEW.tile / 2, sy + VIEW.tile / 2 + 12, 8 + grow * 22, 4 + grow * 9, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const p of state.particles) {
    const { x: sx, y: sy } = tileToScreen(cam, p.x, p.y);
    ctx.fillStyle = p.colour;
    ctx.globalAlpha = Math.min(1, p.ttl);
    ctx.beginPath(); ctx.arc(sx + VIEW.tile / 2, sy + VIEW.tile / 2, 4, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  state.impacts.forEach((impact, i) => {
    const { x: sx, y: sy } = tileToScreen(cam, state.player.px, state.player.py);
    const x = sx + VIEW.tile / 2;
    const y = sy - 34 - i * 34 - (2.4 - impact.ttl) * 9;
    ctx.font = '900 19px Arial';
    const w = ctx.measureText(impact.text).width + 26;
    ctx.fillStyle = 'rgba(8,24,26,0.92)';
    roundRect(ctx, x - w / 2, y - 24, w, 32, 7); ctx.fill();
    ctx.strokeStyle = impact.colour; ctx.lineWidth = 2;
    roundRect(ctx, x - w / 2, y - 24, w, 32, 7); ctx.stroke();
    ctx.fillStyle = impact.colour;
    ctx.textAlign = 'center';
    ctx.fillText(impact.text, x, y - 2);
  });
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
