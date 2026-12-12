// fogOfWarMap.js — a map that fills as you go: tiles the lantern has lit stay
// charted (visited trail, seen exit, found dead ends, spotted keys and flasks).
import { isDeadEnd, keyOf } from './mazeGenerator.js';
import { lightRadiusTiles } from './lanternOilModel.js';

export function revealAroundLantern(state) {
  const radius = lightRadiusTiles(state);
  const r = Math.ceil(radius);
  let newly = 0;
  for (let y = state.player.y - r; y <= state.player.y + r; y++) {
    for (let x = state.player.x - r; x <= state.player.x + r; x++) {
      if (Math.hypot(x - state.player.x, y - state.player.y) > radius) continue;
      if (!hasLineOfSight(state.maze, state.player.x, state.player.y, x, y)) continue;
      const k = keyOf(x, y);
      if (!state.seen.has(k)) { state.seen.add(k); newly++; }
      if (isDeadEnd(state.maze, x, y)) state.deadEndsFound.add(k);
    }
  }
  if (state.flare && state.flare.tiles > 0) revealFlareCorridor(state);
  state.chartPercent = Math.min(100, Math.round((state.seen.size / (state.maze.w * state.maze.h)) * 100));
  return newly;
}
export function revealFlareCorridor(state) {
  const { x, y, dir } = state.flare;
  for (let i = 0; i < 11; i++) {
    for (let side = -2; side <= 2; side++) {
      const tx = x + dir.x * i + (dir.y ? side : 0);
      const ty = y + dir.y * i + (dir.x ? side : 0);
      state.seen.add(keyOf(tx, ty));
      if (isDeadEnd(state.maze, tx, ty)) state.deadEndsFound.add(keyOf(tx, ty));
    }
  }
}
function hasLineOfSight(maze, x0, y0, x1, y1) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2;
  for (let i = 1; i < steps; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / steps);
    const y = Math.round(y0 + ((y1 - y0) * i) / steps);
    if (x === x1 && y === y1) break;
    if (maze.tiles[y * maze.w + x] === 0) return false;
  }
  return true;
}
