// minimapChart.js — the parchment-and-brass chart that fills as you go: visited
// trail, seen exit, dead ends marked as found, chalk marks, keys and flasks.
import { TILE, keyOf, tileAt } from './mazeGenerator.js';
import { roundRect } from './juiceEffects.js';

export function drawMinimapChart(ctx, state, x, y, w, h, big = false) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 16;
  ctx.fillStyle = '#e8d5a8';
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#8a6420'; ctx.lineWidth = 4;
  roundRect(ctx, x, y, w, h, 10); ctx.stroke();
  ctx.strokeStyle = 'rgba(138,100,32,0.5)'; ctx.lineWidth = 1.5;
  roundRect(ctx, x + 7, y + 7, w - 14, h - 14, 7); ctx.stroke();
  ctx.fillStyle = '#4a3410';
  ctx.font = `900 ${big ? 24 : 17}px Georgia, serif`;
  ctx.textAlign = 'left';
  ctx.fillText(big ? `THE CHART · ${state.chartPercent}% INKED` : `CHART ${state.chartPercent}% INKED`, x + 16, y + (big ? 36 : 27));
  ctx.font = `700 ${big ? 15 : 12}px Arial`;
  ctx.textAlign = 'right';
  ctx.fillText(big ? `DEAD ENDS ${state.deadEndsFound.size} · CHALK ${state.chalkMarks.size}` : `DEAD ${state.deadEndsFound.size} · CHALK ${state.chalkMarks.size}`, x + w - 16, y + (big ? 36 : 27));
  const mapY = y + (big ? 48 : 36);
  const mapH = h - (big ? 92 : 46);
  const cell = Math.min((w - 28) / state.maze.w, mapH / state.maze.h);
  const ox = x + (w - cell * state.maze.w) / 2;
  const oy = mapY + (mapH - cell * state.maze.h) / 2;
  for (let ty = 0; ty < state.maze.h; ty++) for (let tx = 0; tx < state.maze.w; tx++) {
    const k = keyOf(tx, ty);
    if (!state.seen.has(k)) continue;
    const tile = tileAt(state.maze, tx, ty);
    ctx.fillStyle = tile === TILE.WALL ? '#31534c'
      : tile === TILE.GATE ? '#0891b2'
      : tile === TILE.FLOODED ? '#38bdf8'
      : state.visited.has(k) ? '#f2c14e' : '#f7ead1';
    ctx.fillRect(ox + tx * cell, oy + ty * cell, Math.ceil(cell), Math.ceil(cell));
  }
  // Visited trail as an inked route line.
  ctx.strokeStyle = 'rgba(180,83,9,0.75)';
  ctx.lineWidth = Math.max(2, cell * 0.32);
  ctx.beginPath();
  let started = false;
  for (const k of state.visited) {
    const [tx, ty] = k.split(',').map(Number);
    const px = ox + (tx + 0.5) * cell, py = oy + (ty + 0.5) * cell;
    if (!started) { ctx.moveTo(px, py); started = true; } else ctx.lineTo(px, py);
  }
  ctx.stroke();
  for (const item of state.maze.items.values()) {
    if (item.taken || !state.seen.has(keyOf(item.x, item.y))) continue;
    ctx.fillStyle = item.kind === 'key' ? '#ca8a04' : item.kind === 'flask' ? '#ea580c'
      : item.kind === 'relic' ? '#7c3aed' : '#65a30d';
    ctx.beginPath();
    ctx.arc(ox + (item.x + 0.5) * cell, oy + (item.y + 0.5) * cell, Math.max(2.6, cell * 0.3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#be123c'; ctx.lineWidth = 2;
  for (const k of state.deadEndsFound) {
    const [tx, ty] = k.split(',').map(Number);
    const px = ox + tx * cell, py = oy + ty * cell;
    ctx.beginPath();
    ctx.moveTo(px + 1, py + 1); ctx.lineTo(px + cell - 1, py + cell - 1);
    ctx.moveTo(px + cell - 1, py + 1); ctx.lineTo(px + 1, py + cell - 1);
    ctx.stroke();
  }
  for (const mark of state.chalkMarks) {
    const [tx, ty] = mark.split(',').map(Number);
    ctx.strokeStyle = '#fff7ed'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ox + (tx + 0.5) * cell, oy + (ty + 0.5) * cell, cell * 0.62, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (state.seen.has(keyOf(state.maze.exit.x, state.maze.exit.y)) || state.hasChart) {
    const ex = ox + (state.maze.exit.x + 0.5) * cell;
    const ey = oy + (state.maze.exit.y + 0.5) * cell;
    ctx.fillStyle = '#65a30d';
    ctx.beginPath(); ctx.arc(ex, ey, Math.max(5, cell * 0.62), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a2e05';
    ctx.font = `900 ${Math.max(9, cell * 0.8)}px Arial`;
    ctx.textAlign = 'center';
    ctx.fillText('EXIT', ex, ey - cell * 0.8);
  }
  for (const warden of state.wardens) {
    if (!state.seen.has(keyOf(warden.x, warden.y))) continue;
    ctx.fillStyle = '#c026d3';
    ctx.beginPath();
    ctx.arc(ox + (warden.x + 0.5) * cell, oy + (warden.y + 0.5) * cell, Math.max(3.4, cell * 0.4), 0, Math.PI * 2);
    ctx.fill();
  }
  const px = ox + (state.player.x + 0.5) * cell, py = oy + (state.player.y + 0.5) * cell;
  ctx.fillStyle = '#ffb340';
  ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(px, py, Math.max(4.5, cell * 0.55), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (big) {
    ctx.fillStyle = '#4a3410';
    ctx.font = '700 15px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('AMBER TRAIL · RED X DEAD END · WHITE RING CHALK · GREEN EXIT · MAGENTA WARDEN', x + w / 2, y + h - 18);
  }
  ctx.restore();
}
