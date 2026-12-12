// risingWaterTimer.js — the flood prices hesitation: a per-vault countdown,
// after which the water takes oil every second until you are out.
import { formatCountdown } from './runTimer.js';

export function tickFloodTimer(state, dt) {
  const before = state.floodLeft;
  state.floodLeft = Math.max(0, state.floodLeft - dt);
  if (before > 0 && state.floodLeft <= 0) return 'THE VAULT IS FLOODING — OIL DRAINS FAST';
  if (before > 30 && state.floodLeft <= 30) return 'FLOOD IN 30 S — SHORTCUTS CLOSE FIRST';
  return '';
}
export function floodGaugeText(state) {
  return state.floodLeft > 0 ? `FLOOD IN ${formatCountdown(state.floodLeft)}` : 'FLOODING NOW';
}
export function floodUrgency(state) {
  if (state.floodLeft <= 0) return 2;
  if (state.floodLeft <= 30) return 1;
  return 0;
}
