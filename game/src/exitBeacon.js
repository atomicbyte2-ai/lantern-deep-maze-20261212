// exitBeacon.js — a way out worth finding: chartreuse sluice gate, compass
// bearing + tile distance once the vault's chart fragment is found.
import { bfsField, keyOf } from './mazeGenerator.js';

export function exitDistanceTiles(state) {
  const { dist } = bfsField(state.maze, state.player.x, state.player.y, { throughGates: true, throughFlooded: true });
  return dist.get(keyOf(state.maze.exit.x, state.maze.exit.y)) ?? Infinity;
}
export function exitBearing(state) {
  const dx = state.maze.exit.x - state.player.x;
  const dy = state.maze.exit.y - state.player.y;
  const ns = dy < 0 ? 'N' : dy > 0 ? 'S' : '';
  const ew = dx > 0 ? 'E' : dx < 0 ? 'W' : '';
  return (ns + ew) || 'HERE';
}
export function exitBeaconText(state) {
  if (!state.hasChart && !state.seen.has(keyOf(state.maze.exit.x, state.maze.exit.y))) {
    return 'EXIT UNCHARTED — FIND THE CHART FRAGMENT';
  }
  return `EXIT ${exitDistanceTiles(state)} TILES ${exitBearing(state)}`;
}
export function exitIsSeen(state) {
  return state.seen.has(keyOf(state.maze.exit.x, state.maze.exit.y));
}
