// lanternOilModel.js — the light is the core resource: oil drains as you move,
// the light radius shrinks as oil burns, flasks in side passages refill it.
export const OIL_PER_STEP = 0.42;
export const OIL_PER_SECOND = 0.10;
export const FLASK_REFILL = 34;
export function lightRadiusTiles(state) {
  const base = 3.2 + (Math.max(0, state.oil) / 100) * 4.2;
  const flareBoost = state.flare && state.flare.tiles > 0 ? 1.6 : 0;
  return (base + flareBoost) * state.vault.dark;
}
export function burnOilForStep(state) {
  state.oil = Math.max(0, state.oil - OIL_PER_STEP);
}
export function burnOilForTime(state, dt) {
  const floodPenalty = state.floodLeft <= 0 ? 0.55 : 0;
  state.oil = Math.max(0, state.oil - (OIL_PER_SECOND + floodPenalty) * dt);
}
export function refillFromFlask(state) {
  const before = state.oil;
  state.oil = Math.min(100, state.oil + FLASK_REFILL);
  return Math.round(state.oil - before);
}
export function oilWarning(state) {
  if (state.oil <= 12) return 'LANTERN DYING — FIND A FLASK';
  if (state.oil <= 30) return 'OIL LOW — LIGHT SHRINKING';
  return '';
}
