// routeTools.js — tools that change the route: FLARE lights a long corridor
// and fills the chart, CHALK marks a junction on the map, PUMP drains a
// flooded shortcut, RUNE KEY opens a gate wall. Counts live on the tool bar.
import { TILE, tileAt } from './mazeGenerator.js';
import { revealAroundLantern } from './fogOfWarMap.js';

export const TOOL_DEFS = [
  { id: 'flare', key: '1', name: 'FLARE', hint: 'LIGHT 11 TILES' },
  { id: 'chalk', key: '2', name: 'CHALK MARK', hint: 'MARK JUNCTION' },
  { id: 'pump', key: '3', name: 'PUMP CHARGE', hint: 'DRAIN SHORTCUT' },
  { id: 'key', key: 'AUTO', name: 'RUNE KEY', hint: 'OPENS GATES' },
];
export function useFlare(state) {
  if (state.flares <= 0) return 'NO FLARES LEFT';
  state.flares--;
  state.toolsUsed++;
  state.flare = { x: state.player.x, y: state.player.y, dir: state.facing, tiles: 11, ttl: 7 };
  revealAroundLantern(state);
  return 'FLARE LIT · 11 TILES CHARTED · WARDENS SEE IT';
}
export function useChalkMark(state) {
  if (state.chalk <= 0) return 'NO CHALK LEFT';
  const k = `${state.player.x},${state.player.y}`;
  if (state.chalkMarks.has(k)) return 'ALREADY MARKED';
  state.chalk--;
  state.toolsUsed++;
  state.chalkMarks.add(k);
  return `CHALK MARK ${state.chalkMarks.size} SET ON THE CHART`;
}
export function usePumpCharge(state) {
  if (state.pumps <= 0) return 'NO PUMP CHARGES LEFT';
  let drained = 0;
  for (let y = state.player.y - 5; y <= state.player.y + 5; y++) {
    for (let x = state.player.x - 5; x <= state.player.x + 5; x++) {
      if (tileAt(state.maze, x, y) === TILE.FLOODED) {
        state.maze.tiles[y * state.maze.w + x] = TILE.FLOOR;
        drained++;
      }
    }
  }
  if (!drained) return 'NO FLOODED SHORTCUT IN REACH';
  state.pumps--;
  state.toolsUsed++;
  return `SHORTCUT DRAINED · ${drained} TILES OPEN`;
}
export function toolCounts(state) {
  return { flare: state.flares, chalk: state.chalk, pump: state.pumps, key: state.keysHeld };
}
