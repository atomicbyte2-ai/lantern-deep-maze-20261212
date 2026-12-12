// keyAndGateLogic.js — rune keys open rune gates: shortcut walls that trade a
// key found in a side passage for a shorter, safer route to the sluice.
import { TILE, tileAt } from './mazeGenerator.js';

export function tryOpenRuneGate(state, x, y) {
  if (tileAt(state.maze, x, y) !== TILE.GATE) return 'not-a-gate';
  if (state.keysHeld <= 0) return 'locked';
  state.keysHeld--;
  state.keysUsed++;
  state.maze.tiles[y * state.maze.w + x] = TILE.FLOOR;
  state.toolsUsed++;
  return 'opened';
}
export function nearestGateDistance(state) {
  let best = Infinity;
  for (let y = 0; y < state.maze.h; y++) for (let x = 0; x < state.maze.w; x++) {
    if (tileAt(state.maze, x, y) === TILE.GATE) {
      best = Math.min(best, Math.abs(x - state.player.x) + Math.abs(y - state.player.y));
    }
  }
  return best;
}
