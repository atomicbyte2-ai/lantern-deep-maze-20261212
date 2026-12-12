// deadEndWarning.js — a dead end you can feel coming: corridors ahead that
// end inside the light radius dim their runes and warn before you commit.
import { DIRS, isDeadEnd, isWalkable } from './mazeGenerator.js';

export function deadEndAhead(state) {
  let { x, y } = state.player;
  for (let i = 0; i < 4; i++) {
    const nx = x + state.facing.x, ny = y + state.facing.y;
    if (!isWalkable(state.maze, nx, ny, { throughGates: true })) return i === 0 ? 0 : -1;
    x = nx; y = ny;
    if (isDeadEnd(state.maze, x, y) && !(x === state.maze.exit.x && y === state.maze.exit.y)) return i + 1;
    const exits = DIRS.filter((d) => isWalkable(state.maze, x + d.x, y + d.y, { throughGates: true }));
    if (exits.length > 2) return -1; // a junction ahead: no warning
  }
  return -1;
}
export function deadEndWarningText(state) {
  const tiles = deadEndAhead(state);
  if (tiles === 0) return 'WALL AHEAD';
  if (tiles > 0) return `DEAD END AHEAD · ${tiles} TILES · RUNES DIM`;
  return '';
}
