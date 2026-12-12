// wardenPathfinding.js — drowned wardens A*-pathfind toward your lantern light.
// They are drawn to brightness: a flare pulls them, darkness slows their hunt.
import { DIRS, isWalkable, keyOf } from './mazeGenerator.js';

export function aStarPath(maze, sx, sy, tx, ty) {
  const open = [{ x: sx, y: sy, g: 0, f: Math.abs(tx - sx) + Math.abs(ty - sy) }];
  const cameFrom = new Map();
  const gScore = new Map([[keyOf(sx, sy), 0]]);
  const closed = new Set();
  while (open.length) {
    let best = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[best].f) best = i;
    const cur = open.splice(best, 1)[0];
    const ck = keyOf(cur.x, cur.y);
    if (cur.x === tx && cur.y === ty) {
      const path = [{ x: tx, y: ty }];
      let k = ck;
      while (cameFrom.has(k)) {
        const prev = cameFrom.get(k);
        path.push(prev);
        k = keyOf(prev.x, prev.y);
      }
      return path.reverse();
    }
    if (closed.has(ck)) continue;
    closed.add(ck);
    for (const dir of DIRS) {
      const nx = cur.x + dir.x, ny = cur.y + dir.y, nk = keyOf(nx, ny);
      // Drowned wardens drift through rune gates and flooded cuts alike.
      if (!isWalkable(maze, nx, ny, { throughGates: true, throughFlooded: true, throughPits: true }) || closed.has(nk)) continue;
      const g = cur.g + 1;
      if (g >= (gScore.get(nk) ?? Infinity)) continue;
      gScore.set(nk, g);
      cameFrom.set(nk, { x: cur.x, y: cur.y });
      open.push({ x: nx, y: ny, g, f: g + Math.abs(tx - nx) + Math.abs(ty - ny) });
    }
  }
  return null;
}
export function wardenStepTowardLight(state, warden) {
  const target = state.flare && state.flare.tiles > 0 ? state.flare : state.player;
  const path = aStarPath(state.maze, warden.x, warden.y, target.x, target.y);
  if (path && path.length > 1) {
    warden.prevX = warden.x; warden.prevY = warden.y;
    warden.x = path[1].x; warden.y = path[1].y;
    warden.trail.push({ x: warden.x, y: warden.y });
    if (warden.trail.length > 7) warden.trail.shift();
    return path.length - 1;
  }
  return Infinity;
}
