// hudGauges.js — brass-and-glass diving gauges with BIG numbers: oil, flood,
// run timer and counters always on screen, tool bar and content-count footer.
import { VAULTS, RULE_COUNT, mazeSizeCount, totalRelics } from './vaultCatalog.js';
import { formatCountdown, formatRunTime } from './runTimer.js';
import { exitBeaconText } from './exitBeacon.js';
import { deadEndWarningText } from './deadEndWarning.js';
import { oilWarning } from './lanternOilModel.js';
import { floodUrgency } from './risingWaterTimer.js';
import { TOOL_DEFS, toolCounts } from './routeTools.js';
import { TRAPS } from './trapCatalog.js';
import { roundRect } from './juiceEffects.js';

export function drawTopGauges(ctx, state) {
  ctx.fillStyle = '#f3e6c8';
  ctx.fillRect(0, 0, 1280, 66);
  ctx.fillStyle = '#c9973f';
  ctx.fillRect(0, 62, 1280, 4);
  gauge(ctx, 14, 'VAULT', `${state.vaultIndex + 1}/${VAULTS.length}`, state.vault.name, '#10201f');
  gauge(ctx, 218, 'LANTERN OIL', `${Math.round(state.oil)}%`, oilWarning(state) || 'LIGHT RADIUS FALLS WITH OIL',
    state.oil <= 30 ? '#be123c' : '#b45309');
  drawOilBar(ctx, 218, state.oil);
  gauge(ctx, 430, 'FLOOD IN', formatCountdown(state.floodLeft), `${state.vault.depth} M DEEP · ${state.vault.rule}`,
    floodUrgency(state) ? '#be123c' : '#0e7490');
  gauge(ctx, 640, 'RUN TIME', formatRunTime(state.time), `PAR ${formatRunTime(state.vault.par)}`, '#10201f');
  gauge(ctx, 828, 'KEYS', `${state.keysHeld + state.keysUsed}/${state.keysTotal}`, `HELD ${state.keysHeld} · OPENED ${state.keysUsed}`, '#0369a1');
  gauge(ctx, 992, 'RELICS', `${state.relicsGot}/${state.relicsTotal}`, `STEPS ${state.steps} · WRONG ${state.wrongTurns}`, '#6d28d9');
  gauge(ctx, 1140, 'CHART', `${state.chartPercent}%`, state.hasChart ? 'EXIT BEARING LIVE' : 'EXIT UNCHARTED', '#3f6212', 126);
}
function gauge(ctx, x, label, value, sub, colour, w = 196) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6b5320';
  ctx.font = '800 12px Arial';
  ctx.fillText(label, x, 17);
  ctx.fillStyle = colour;
  ctx.font = '900 34px Georgia, serif';
  ctx.fillText(value, x, 49);
  ctx.fillStyle = '#4a4232';
  ctx.font = '700 10.5px Arial';
  ctx.fillText(sub.length > 34 ? `${sub.slice(0, 34)}…` : sub, x, 62 - 1);
  ctx.strokeStyle = 'rgba(138,100,32,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x + w, 8); ctx.lineTo(x + w, 56); ctx.stroke();
}
function drawOilBar(ctx, x, oil) {
  ctx.fillStyle = '#d8c49a';
  ctx.fillRect(x + 92, 28, 96, 13);
  ctx.fillStyle = oil <= 30 ? '#e11d48' : '#f59e0b';
  ctx.fillRect(x + 92, 28, (96 * Math.max(0, oil)) / 100, 13);
  ctx.strokeStyle = '#8a6420'; ctx.lineWidth = 2;
  ctx.strokeRect(x + 92, 28, 96, 13);
}
export function drawObjectivePlate(ctx, state) {
  const warning = deadEndWarningText(state);
  ctx.save();
  ctx.fillStyle = 'rgba(13,43,46,0.94)';
  roundRect(ctx, 14, 80, 292, 104, 9); ctx.fill();
  ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 3;
  roundRect(ctx, 14, 80, 292, 104, 9); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb340';
  ctx.font = '900 15px Arial';
  ctx.fillText(`VAULT ${state.vaultIndex + 1} · ${state.vault.name}`, 28, 104);
  ctx.fillStyle = '#f7ead1';
  ctx.font = '700 14px Arial';
  ctx.fillText(`RULE: ${state.vault.rule}`, 28, 126);
  ctx.fillText(exitBeaconText(state), 28, 148);
  ctx.fillStyle = warning ? '#fb7185' : '#a3e635';
  ctx.font = '900 14px Arial';
  ctx.fillText(warning ? warning.replace(' · RUNES DIM', '') : `WARDENS ${state.wardens.length} · HUNTING YOUR LIGHT`, 28, 170);
  ctx.restore();
}
export function drawToolBarAndFooter(ctx, state) {
  ctx.fillStyle = '#f3e6c8';
  ctx.fillRect(0, 700, 1280, 78);
  ctx.fillStyle = '#c9973f';
  ctx.fillRect(0, 700, 1280, 4);
  const counts = toolCounts(state);
  TOOL_DEFS.forEach((tool, i) => {
    const x = 14 + i * 238;
    const active = tool.id === 'flare' && state.flare;
    ctx.fillStyle = active ? '#7c2d12' : '#10201f';
    roundRect(ctx, x, 710, 226, 58, 8); ctx.fill();
    ctx.strokeStyle = active ? '#fb923c' : '#c9973f'; ctx.lineWidth = 2.5;
    roundRect(ctx, x, 710, 226, 58, 8); ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffb340';
    ctx.font = '900 15px Arial';
    ctx.fillText(`[${tool.key}] ${tool.name}`, x + 13, 733);
    ctx.fillStyle = '#f7ead1';
    ctx.font = '700 12px Arial';
    ctx.fillText(tool.hint, x + 13, 755);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 34px Georgia, serif';
    ctx.fillText(`x${counts[tool.id]}`, x + 212, 752);
  });
  ctx.textAlign = 'left';
  ctx.fillStyle = '#10201f';
  ctx.font = '800 13px Arial';
  ctx.fillText('WASD / ARROWS MOVE', 982, 726);
  ctx.fillText('CLICK TILE = AUTO-WALK', 982, 746);
  ctx.fillText('M BIG CHART · ESC PAUSE', 982, 766);
  ctx.fillStyle = '#0d2b2e';
  ctx.fillRect(0, 778, 1280, 22);
  ctx.fillStyle = '#f7ead1';
  ctx.font = '800 13.5px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(
    `${VAULTS.length} VAULTS · ${mazeSizeCount()} MAZE SIZES · ${RULE_COUNT} RULES · 4 TOOLS · ${TRAPS.length} TRAPS · ${totalRelics()} RELICS · ${VAULTS.reduce((n, v) => n + v.wardens, 0)} WARDENS`,
    640, 794,
  );
}
