// wrongTurnCost.js — a wrong turn costs something: entering a dead end burns
// oil and time, and the cost is shown as impact text on the spot.
import { isDeadEnd, keyOf } from './mazeGenerator.js';

export const DEAD_END_OIL_COST = 6;
export function checkWrongTurn(state, x, y) {
  const k = keyOf(x, y);
  if (!isDeadEnd(state.maze, x, y)) return null;
  if (x === state.maze.exit.x && y === state.maze.exit.y) return null;
  if (state.deadEndsPaid.has(k)) return null;
  state.deadEndsPaid.add(k);
  state.wrongTurns++;
  state.oil = Math.max(0, state.oil - DEAD_END_OIL_COST);
  const seconds = 4.2;
  state.time += seconds;
  return `DEAD END · -${DEAD_END_OIL_COST}% OIL · +${seconds.toFixed(1)} S`;
}
