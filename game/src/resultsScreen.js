// resultsScreen.js — the finish that lands: VAULT CLEARED with the time and
// grade, then a stats table (par, oil, relics, wrong turns, near-misses, tools).
import { VAULTS } from './vaultCatalog.js';
import { formatRunTime } from './runTimer.js';
import { roundRect } from './juiceEffects.js';

export function drawResultsScreen(ctx, state) {
  const r = state.result;
  const vault = VAULTS[r.vaultIndex];
  ctx.fillStyle = 'rgba(3,18,24,0.88)';
  ctx.fillRect(0, 0, 1280, 800);
  // Finish burst frozen behind the plate.
  for (let i = 0; i < 84; i++) {
    const a = (i / 84) * Math.PI * 2;
    const d = 330 + (i % 7) * 42;
    ctx.strokeStyle = i % 3 ? 'rgba(163,230,53,0.75)' : 'rgba(255,209,102,0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(640 + Math.cos(a) * (d - 34), 394 + Math.sin(a) * (d - 34) * 0.72);
    ctx.lineTo(640 + Math.cos(a) * d, 394 + Math.sin(a) * d * 0.72);
    ctx.stroke();
    ctx.fillStyle = i % 3 ? 'rgba(163,230,53,0.9)' : 'rgba(255,209,102,0.95)';
    ctx.beginPath();
    ctx.arc(640 + Math.cos(a) * (d + 16), 394 + Math.sin(a) * (d + 16) * 0.72, 4 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f7ead1';
  roundRect(ctx, 300, 84, 680, 620, 16); ctx.fill();
  ctx.strokeStyle = r.cleared ? '#65a30d' : '#be123c';
  ctx.lineWidth = 6;
  roundRect(ctx, 300, 84, 680, 620, 16); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#6b5320';
  ctx.font = '900 17px Arial';
  ctx.fillText(`VAULT ${r.vaultIndex + 1}/${VAULTS.length} · ${vault.name} · ${vault.depth} M`, 640, 126);
  ctx.fillStyle = r.cleared ? '#3f6212' : '#be123c';
  ctx.font = '900 58px Georgia, serif';
  ctx.fillText(r.cleared ? 'VAULT CLEARED' : 'THE DIVE FAILED', 640, 188);
  if (!r.cleared && r.reason) {
    ctx.fillStyle = '#be123c';
    ctx.font = '800 19px Arial';
    ctx.fillText(r.reason, 640, 222);
  }
  ctx.fillStyle = '#10201f';
  ctx.font = '900 44px Georgia, serif';
  ctx.fillText(`${formatRunTime(r.time)} · GRADE ${r.grade}`, 640, 252);
  const rows = [
    ['TIME vs PAR', `${formatRunTime(r.time)} / ${formatRunTime(r.par)}`, r.time <= r.par ? 'UNDER PAR' : 'OVER PAR'],
    ['OIL LEFT', `${r.oilLeft}%`, r.oilLeft > 40 ? 'LANTERN BRIGHT' : 'BARELY LIT'],
    ['RELICS', `${r.relicsGot}/${r.relicsTotal}`, r.relicsGot === r.relicsTotal ? 'EVERY RELIC' : 'SOME LEFT BEHIND'],
    ['WRONG TURNS', `${r.wrongTurns}`, 'DEAD ENDS PAID IN OIL'],
    ['NEAR MISSES', `${r.nearMisses}`, 'WARDEN AT ARM\'S LENGTH'],
    ['TOOLS USED', `${r.toolsUsed}`, 'FLARE · CHALK · PUMP · KEY'],
    ['STEPS', `${r.steps}`, `CHART ${r.chartPercent}% INKED`],
  ];
  rows.forEach(([label, value, note], i) => {
    const y = 302 + i * 46;
    if (i % 2 === 0) { ctx.fillStyle = '#efe0bd'; ctx.fillRect(340, y - 30, 600, 42); }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#6b5320';
    ctx.font = '900 16px Arial';
    ctx.fillText(label, 362, y);
    ctx.fillStyle = '#10201f';
    ctx.font = '900 26px Georgia, serif';
    ctx.fillText(value, 560, y + 2);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#4a4232';
    ctx.font = '700 14px Arial';
    ctx.fillText(note, 918, y);
  });
  const last = r.vaultIndex >= VAULTS.length - 1;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#a3e635';
  roundRect(ctx, 420, 632, 440, 54, 9); ctx.fill();
  ctx.fillStyle = '#1a2e05';
  ctx.font = '900 22px Arial';
  ctx.fillText(r.cleared ? (last ? 'ENTER — FULL RUN SUMMARY' : 'ENTER — NEXT VAULT') : 'ENTER — DIVE AGAIN', 640, 667);
}
export function drawRunSummary(ctx, progress) {
  ctx.fillStyle = '#06222b';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb340';
  ctx.font = '800 19px Arial';
  ctx.fillText('365 METRES DOWN · THE SLUICE OPENS ON MORNING', 640, 150);
  ctx.fillStyle = '#f7ead1';
  ctx.font = '900 76px Georgia, serif';
  ctx.fillText('THE DEEP IS CHARTED', 640, 240);
  const cleared = Object.entries(progress.cleared);
  ctx.font = '700 24px Arial';
  ctx.fillText(`VAULTS CLEARED ${cleared.length}/${VAULTS.length} · TOTAL TIME ${formatRunTime(progress.totalTime)} · RELICS ${progress.totalRelics}`, 640, 330);
  cleared.forEach(([index, record], i) => {
    const col = i % 4, row = Math.floor(i / 4);
    ctx.fillStyle = '#e9f5c8';
    roundRect(ctx, 150 + col * 255, 390 + row * 96, 235, 80, 10); ctx.fill();
    ctx.fillStyle = '#10201f';
    ctx.font = '900 20px Georgia, serif';
    ctx.fillText(`VAULT ${Number(index) + 1} · ${record.grade}`, 267 + col * 255, 424 + row * 96);
    ctx.font = '700 16px Arial';
    ctx.fillText(formatRunTime(record.time), 267 + col * 255, 450 + row * 96);
  });
  ctx.fillStyle = '#a3e635';
  ctx.font = '900 24px Arial';
  ctx.fillText('ENTER — BACK TO THE VAULT BOARD', 640, 730);
}
