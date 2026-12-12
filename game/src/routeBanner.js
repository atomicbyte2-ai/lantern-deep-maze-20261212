// routeBanner.js — the centre banner states the current route decision in
// numbers: shortcut saving vs the long way's relics, flood and exit distance.
import { bfsField, keyOf } from './mazeGenerator.js';
import { exitBearing } from './exitBeacon.js';
import { formatCountdown } from './runTimer.js';
import { roundRect } from './juiceEffects.js';

export function routeDecisionText(state) {
  if (state.decisionOverride) return state.decisionOverride;
  const open = bfsField(state.maze, state.player.x, state.player.y).dist
    .get(keyOf(state.maze.exit.x, state.maze.exit.y)) ?? Infinity;
  const viaTools = bfsField(state.maze, state.player.x, state.player.y, { throughGates: true, throughFlooded: true }).dist
    .get(keyOf(state.maze.exit.x, state.maze.exit.y)) ?? Infinity;
  const saving = open - viaTools;
  const relicsLeft = state.relicsTotal - state.relicsGot;
  if (saving >= 4) {
    return {
      line1: `SHORTCUT SAVES ${saving} TILES · NEEDS KEY OR PUMP`,
      line2: `LONG WAY · ${relicsLeft} RELICS · +${Math.round(saving * 1.4)} S · FLOOD ${formatCountdown(state.floodLeft)}`,
    };
  }
  return {
    line1: `EXIT ${open} TILES ${exitBearing(state)} · FLOOD IN ${formatCountdown(state.floodLeft)}`,
    line2: `${relicsLeft} RELICS OFF ROUTE · OIL ${Math.round(state.oil)}% · CHART ${state.chartPercent}% INKED`,
  };
}
export function drawRouteBanner(ctx, state) {
  const decision = state.bannerTtl > 0 && state.banner
    ? { line1: state.banner, line2: routeDecisionText(state).line2 }
    : routeDecisionText(state);
  const w = 596, x = 332, y = 80;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 14;
  ctx.fillStyle = '#0d2b2e';
  roundRect(ctx, x, y, w, 66, 9); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, 66, 9); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f7ead1';
  ctx.font = '900 23px Arial';
  ctx.fillText(decision.line1, x + w / 2, y + 29);
  ctx.fillStyle = '#ffb340';
  ctx.font = '900 20px Arial';
  ctx.fillText(decision.line2, x + w / 2, y + 55);
  ctx.restore();
}
