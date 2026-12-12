// wallRenderer.js — walls and corridors that read instantly: pale carved stone
// with cyan rune inlays over deep teal water, thick dark edges, chunky tiles.
// The exit sluice owns chartreuse; nothing else in the game uses that colour.
import { TILE, isDeadEnd, keyOf, tileAt, tileHash } from './mazeGenerator.js';
import { lightRadiusTiles } from './lanternOilModel.js';

export const VIEW = { w: 1280, h: 800, top: 66, bottom: 700, tile: 54 };
export const PALETTE = {
  water: '#07303c', waterAlt: '#093a47', stone: '#8fc4b4', stoneDark: '#4d8577',
  stoneEdge: '#0b2422', rune: '#67e8f9', amber: '#ffb340', cream: '#f7ead1',
  brass: '#c9973f', ink: '#10201f', warden: '#e879f9', exit: '#a3e635', rose: '#fb7185',
};
export function cameraFor(state) {
  const cols = VIEW.w / VIEW.tile, rows = (VIEW.bottom - VIEW.top) / VIEW.tile;
  // Soft clamp: the keeper stays near centre even at the vault edge, so the
  // chart plate never covers the player and the exit stays in frame.
  const cx = Math.max(cols / 2 - 5, Math.min(state.maze.w - cols / 2 + 5.5, state.player.px));
  const cy = Math.max(rows / 2 - 3.5, Math.min(state.maze.h - rows / 2 + 3, state.player.py));
  return { x: cx, y: cy, cols, rows };
}
export function tileToScreen(cam, x, y) {
  return {
    x: (x - cam.x) * VIEW.tile + VIEW.w / 2 - VIEW.tile / 2,
    y: (y - cam.y) * VIEW.tile + (VIEW.top + VIEW.bottom) / 2 - VIEW.tile / 2,
  };
}
function litFactor(state, x, y) {
  const radius = lightRadiusTiles(state);
  const d = Math.hypot(x - state.player.px, y - state.player.py);
  let lit = Math.max(0, 1 - d / (radius + 0.6));
  if (state.flare) {
    const f = state.flare;
    const along = (x - f.x) * f.dir.x + (y - f.y) * f.dir.y;
    const side = Math.abs((x - f.x) * f.dir.y - (y - f.y) * f.dir.x);
    if (along >= 0 && along <= 11 && side <= 2) lit = Math.max(lit, 0.95 - side * 0.18);
  }
  return lit;
}
export function drawMazeWorld(ctx, state) {
  const cam = cameraFor(state);
  ctx.fillStyle = '#03161c';
  ctx.fillRect(0, VIEW.top, VIEW.w, VIEW.bottom - VIEW.top);
  const x0 = Math.floor(cam.x - cam.cols / 2) - 1, x1 = Math.ceil(cam.x + cam.cols / 2) + 1;
  const y0 = Math.floor(cam.y - cam.rows / 2) - 1, y1 = Math.ceil(cam.y + cam.rows / 2) + 1;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (x < 0 || y < 0 || x >= state.maze.w || y >= state.maze.h) continue;
    drawTile(ctx, state, cam, x, y);
  }
  drawItemsAndMarks(ctx, state, cam);
  for (const warden of state.wardens) drawWarden(ctx, state, cam, warden);
  drawKeeper(ctx, state, cam);
  return cam;
}
function drawTile(ctx, state, cam, x, y) {
  const { x: sx, y: sy } = tileToScreen(cam, x, y);
  const t = VIEW.tile;
  const tile = tileAt(state.maze, x, y);
  const seen = state.seen.has(keyOf(x, y));
  const lit = litFactor(state, x, y);
  const shade = seen ? 0.52 + lit * 0.48 : 0.16 + lit * 0.34;
  ctx.save();
  ctx.globalAlpha = 1;
  if (tile === TILE.WALL) {
    ctx.fillStyle = mix('#123a3a', PALETTE.stone, shade);
    ctx.fillRect(sx, sy, t, t);
    ctx.fillStyle = mix('#0d2c2c', '#c2e6d4', shade);
    ctx.fillRect(sx + 3, sy + 3, t - 6, t - 16);
    ctx.strokeStyle = PALETTE.stoneEdge;
    ctx.lineWidth = 3;
    ctx.strokeRect(sx + 1.5, sy + 1.5, t - 3, t - 3);
    ctx.fillStyle = 'rgba(6,30,32,0.55)';
    ctx.fillRect(sx + 3, sy + t - 13, t - 6, 10);
    if (tileHash(x, y, 3) > 0.55 && shade > 0.3) drawRune(ctx, sx + t / 2, sy + t / 2 - 4, x, y, shade);
  } else {
    ctx.fillStyle = mix('#02141a', (x + y) % 2 ? PALETTE.water : PALETTE.waterAlt, 0.25 + shade * 0.75);
    ctx.fillRect(sx, sy, t, t);
    ctx.strokeStyle = 'rgba(103,232,249,0.10)';
    ctx.lineWidth = 1;
    ctx.strokeRect(sx + 0.5, sy + 0.5, t - 1, t - 1);
    if (shade > 0.35) drawWaterLines(ctx, sx, sy, x, y, state.frame);
    if (tile === TILE.BRIDGE) drawBridge(ctx, sx, sy);
    if (tile === TILE.PIT) { ctx.fillStyle = '#010708'; ctx.fillRect(sx + 4, sy + 4, t - 8, t - 8); }
    if (tile === TILE.FLOODED) drawFloodedCut(ctx, sx, sy, shade);
    if (tile === TILE.GATE) drawRuneGate(ctx, sx, sy, shade);
    const current = state.maze.currents.get(keyOf(x, y));
    if (current && shade > 0.3) drawCurrentArrow(ctx, sx, sy, current);
    if (isDeadEnd(state.maze, x, y) && lit > 0.25 && !(x === state.maze.exit.x && y === state.maze.exit.y)) {
      ctx.strokeStyle = `rgba(251,113,133,${0.35 + lit * 0.5})`;
      ctx.lineWidth = 4;
      ctx.strokeRect(sx + 4, sy + 4, t - 8, t - 8);
    }
  }
  if (x === state.maze.exit.x && y === state.maze.exit.y) drawExitSluice(ctx, sx, sy, state.frame);
  if (lit < 0.98) {
    ctx.fillStyle = `rgba(2,10,16,${(1 - lit) * (seen ? 0.24 : 0.66)})`;
    ctx.fillRect(sx, sy, t, t);
  }
  ctx.restore();
}
function mix(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}
function drawRune(ctx, cx, cy, x, y, shade) {
  ctx.strokeStyle = `rgba(103,232,249,${0.35 + shade * 0.6})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  const kind = Math.floor(tileHash(x, y, 9) * 3);
  ctx.moveTo(cx, cy - 11); ctx.lineTo(cx, cy + 11);
  if (kind === 0) { ctx.moveTo(cx, cy - 6); ctx.lineTo(cx + 9, cy + 2); ctx.moveTo(cx, cy + 2); ctx.lineTo(cx - 9, cy + 10); }
  if (kind === 1) { ctx.moveTo(cx - 9, cy - 4); ctx.lineTo(cx + 9, cy - 4); ctx.moveTo(cx - 9, cy + 6); ctx.lineTo(cx + 9, cy + 6); }
  if (kind === 2) { ctx.moveTo(cx, cy - 11); ctx.lineTo(cx + 10, cy); ctx.lineTo(cx, cy + 11); ctx.lineTo(cx - 10, cy); ctx.closePath(); }
  ctx.stroke();
}
function drawWaterLines(ctx, sx, sy, x, y, frame) {
  ctx.strokeStyle = 'rgba(125,211,252,0.28)';
  ctx.lineWidth = 2;
  const off = Math.sin(frame / 28 + x * 1.7 + y) * 3;
  ctx.beginPath();
  ctx.arc(sx + 16 + off, sy + 38, 9, Math.PI * 1.08, Math.PI * 1.72);
  ctx.arc(sx + 40 - off, sy + 18, 7, Math.PI * 1.08, Math.PI * 1.72);
  ctx.stroke();
}
function drawBridge(ctx, sx, sy) {
  ctx.fillStyle = '#8a5a2b';
  for (let i = 0; i < 4; i++) ctx.fillRect(sx + 4, sy + 6 + i * 12, VIEW.tile - 8, 8);
  ctx.strokeStyle = '#3f2812'; ctx.lineWidth = 2;
  ctx.strokeRect(sx + 4, sy + 4, VIEW.tile - 8, VIEW.tile - 8);
}
function drawFloodedCut(ctx, sx, sy, shade) {
  ctx.fillStyle = `rgba(56,189,248,${0.45 + shade * 0.4})`;
  ctx.fillRect(sx + 3, sy + 3, VIEW.tile - 6, VIEW.tile - 6);
  ctx.fillStyle = '#e0f2fe';
  ctx.font = '800 11px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('PUMP', sx + VIEW.tile / 2, sy + 32);
}
function drawRuneGate(ctx, sx, sy, shade) {
  ctx.fillStyle = '#164e63';
  ctx.fillRect(sx + 2, sy + 2, VIEW.tile - 4, VIEW.tile - 4);
  ctx.fillStyle = `rgba(103,232,249,${0.5 + shade * 0.5})`;
  for (let i = 0; i < 4; i++) ctx.fillRect(sx + 8 + i * 11, sy + 5, 5, VIEW.tile - 10);
  ctx.fillStyle = '#ecfeff';
  ctx.font = '800 10px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('KEY', sx + VIEW.tile / 2, sy + VIEW.tile - 6);
}
function drawCurrentArrow(ctx, sx, sy, dir) {
  ctx.save();
  ctx.translate(sx + VIEW.tile / 2, sy + VIEW.tile / 2);
  ctx.rotate(Math.atan2(dir.y, dir.x));
  ctx.fillStyle = 'rgba(125,211,252,0.9)';
  ctx.beginPath();
  ctx.moveTo(15, 0); ctx.lineTo(-8, -9); ctx.lineTo(-3, 0); ctx.lineTo(-8, 9); ctx.closePath();
  ctx.fill();
  ctx.restore();
}
function drawExitSluice(ctx, sx, sy, frame) {
  const pulse = 0.75 + Math.sin(frame / 9) * 0.25;
  ctx.save();
  ctx.shadowColor = PALETTE.exit;
  ctx.shadowBlur = 26 * pulse;
  ctx.fillStyle = '#365314';
  ctx.fillRect(sx - 2, sy - 8, VIEW.tile + 4, VIEW.tile + 8);
  ctx.fillStyle = PALETTE.exit;
  ctx.fillRect(sx + 5, sy - 2, VIEW.tile - 10, VIEW.tile - 2);
  ctx.fillStyle = '#1a2e05';
  for (let i = 0; i < 3; i++) ctx.fillRect(sx + 12 + i * 13, sy + 4, 6, VIEW.tile - 16);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ecfccb';
  ctx.font = '900 15px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('EXIT', sx + VIEW.tile / 2, sy - 13);
  ctx.restore();
}
function drawItemsAndMarks(ctx, state, cam) {
  for (const item of state.maze.items.values()) {
    if (item.taken || !state.seen.has(keyOf(item.x, item.y))) continue;
    const { x: sx, y: sy } = tileToScreen(cam, item.x, item.y);
    const cx = sx + VIEW.tile / 2, cy = sy + VIEW.tile / 2;
    ctx.save();
    ctx.shadowBlur = 14;
    if (item.kind === 'flask') {
      ctx.shadowColor = PALETTE.amber; ctx.fillStyle = PALETTE.amber;
      ctx.beginPath(); ctx.arc(cx, cy + 5, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(cx - 4, cy - 15, 8, 10);
      label(ctx, 'OIL', cx, cy + 24, '#fde68a');
    } else if (item.kind === 'key') {
      ctx.shadowColor = '#facc15'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(cx - 7, cy, 8, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 16, cy); ctx.moveTo(cx + 11, cy); ctx.lineTo(cx + 11, cy + 8); ctx.stroke();
      label(ctx, 'KEY', cx, cy + 24, '#fef08a');
    } else if (item.kind === 'relic') {
      ctx.shadowColor = '#c4b5fd'; ctx.fillStyle = '#a78bfa';
      ctx.beginPath(); ctx.moveTo(cx, cy - 16); ctx.lineTo(cx + 12, cy); ctx.lineTo(cx, cy + 16); ctx.lineTo(cx - 12, cy); ctx.closePath(); ctx.fill();
      label(ctx, 'RELIC', cx, cy + 26, '#ddd6fe');
    } else if (item.kind === 'chart') {
      ctx.shadowColor = PALETTE.exit; ctx.fillStyle = '#f7ead1';
      ctx.fillRect(cx - 14, cy - 10, 28, 20);
      ctx.strokeStyle = '#365314'; ctx.lineWidth = 2; ctx.strokeRect(cx - 14, cy - 10, 28, 20);
      label(ctx, 'CHART', cx, cy + 24, '#d9f99d');
    } else if (item.kind === 'flare') {
      ctx.shadowColor = '#fb923c'; ctx.fillStyle = '#fb923c';
      ctx.fillRect(cx - 4, cy - 15, 8, 26);
      label(ctx, 'FLARE', cx, cy + 24, '#fed7aa');
    } else if (item.kind === 'pump') {
      ctx.shadowColor = '#38bdf8'; ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI * 2); ctx.fill();
      label(ctx, 'PUMP', cx, cy + 24, '#bae6fd');
    }
    ctx.restore();
  }
  for (const trap of state.maze.traps.values()) {
    if (trap.sprung || !state.seen.has(keyOf(trap.x, trap.y))) continue;
    const { x: sx, y: sy } = tileToScreen(cam, trap.x, trap.y);
    ctx.fillStyle = 'rgba(251,113,133,0.92)';
    ctx.font = '900 22px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(trap.mark, sx + VIEW.tile / 2, sy + 36);
  }
  for (const mark of state.chalkMarks) {
    const [x, y] = mark.split(',').map(Number);
    const { x: sx, y: sy } = tileToScreen(cam, x, y);
    ctx.strokeStyle = 'rgba(255,247,237,0.85)'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sx + 19, sy + 19); ctx.lineTo(sx + VIEW.tile - 19, sy + VIEW.tile - 19);
    ctx.moveTo(sx + VIEW.tile - 19, sy + 19); ctx.lineTo(sx + 19, sy + VIEW.tile - 19);
    ctx.stroke();
  }
}
function label(ctx, text, x, y, colour) {
  ctx.shadowBlur = 0;
  ctx.fillStyle = colour;
  ctx.font = '800 10px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
}
function drawKeeper(ctx, state, cam) {
  const { x: sx, y: sy } = tileToScreen(cam, state.player.px, state.player.py);
  const cx = sx + VIEW.tile / 2, cy = sy + VIEW.tile / 2;
  const bob = Math.sin(state.frame / 7) * 2;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 20, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0f766e';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 22 + bob);
  ctx.quadraticCurveTo(cx + 19, cy - 4 + bob, cx + 15, cy + 20);
  ctx.lineTo(cx - 15, cy + 20);
  ctx.quadraticCurveTo(cx - 19, cy - 4 + bob, cx, cy - 22 + bob);
  ctx.fill();
  ctx.fillStyle = '#f7ead1';
  ctx.beginPath(); ctx.arc(cx, cy - 9 + bob, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#10201f';
  ctx.fillRect(cx - 6, cy - 12 + bob, 3, 4);
  ctx.fillRect(cx + 3, cy - 12 + bob, 3, 4);
  const lx = cx + state.facing.x * 20, ly = cy + 7 + bob + state.facing.y * 8;
  ctx.shadowColor = PALETTE.amber; ctx.shadowBlur = 30;
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(lx, ly, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 3;
  ctx.strokeRect(lx - 8, ly - 11, 16, 22);
  ctx.restore();
}
function drawWarden(ctx, state, cam, warden) {
  const { x: sx, y: sy } = tileToScreen(cam, warden.px, warden.py);
  const cx = sx + VIEW.tile / 2, cy = sy + VIEW.tile / 2;
  ctx.save();
  warden.trail.forEach((p, i) => {
    const s = tileToScreen(cam, p.x, p.y);
    ctx.fillStyle = `rgba(232,121,249,${0.05 + i * 0.035})`;
    ctx.beginPath();
    ctx.arc(s.x + VIEW.tile / 2, s.y + VIEW.tile / 2, 8 + i * 1.6, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.shadowColor = PALETTE.warden; ctx.shadowBlur = 24;
  ctx.fillStyle = '#a21caf';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 24);
  ctx.quadraticCurveTo(cx + 20, cy - 10, cx + 16, cy + 18);
  ctx.lineTo(cx + 7, cy + 11); ctx.lineTo(cx, cy + 19); ctx.lineTo(cx - 7, cy + 11); ctx.lineTo(cx - 16, cy + 18);
  ctx.quadraticCurveTo(cx - 20, cy - 10, cx, cy - 24);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fdf4ff';
  ctx.beginPath(); ctx.arc(cx - 7, cy - 7, 4.5, 0, Math.PI * 2); ctx.arc(cx + 7, cy - 7, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#701a75';
  ctx.font = '900 10px Arial'; ctx.textAlign = 'center';
  ctx.fillStyle = '#f5d0fe';
  ctx.fillText('WARDEN', cx, cy - 30);
  ctx.restore();
}
