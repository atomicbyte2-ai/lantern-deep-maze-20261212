// titleScreen.js — LANTERN DEEP: name, the dive in one breath, controls, start.
import { VAULTS, totalRelics } from './vaultCatalog.js';
import { roundRect } from './juiceEffects.js';

export function drawTitleScreen(ctx, frame) {
  const grad = ctx.createLinearGradient(0, 0, 0, 800);
  grad.addColorStop(0, '#06222b');
  grad.addColorStop(1, '#03141a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 800);
  for (let i = 0; i < 90; i++) {
    const x = (i * 173) % 1280;
    const y = (i * 97 + Math.sin(frame / 40 + i) * 6) % 800;
    ctx.fillStyle = `rgba(125,211,252,${0.12 + (i % 5) * 0.05})`;
    ctx.beginPath(); ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2); ctx.fill();
  }
  const glow = ctx.createRadialGradient(640, 300, 20, 640, 300, 430);
  glow.addColorStop(0, 'rgba(255,196,86,0.42)');
  glow.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb340';
  ctx.font = '800 19px Arial';
  ctx.fillText('A FLOODED CATACOMB · TWELVE VAULTS · ONE LANTERN', 640, 118);
  ctx.fillStyle = '#f7ead1';
  ctx.font = '900 104px Georgia, serif';
  ctx.fillText('LANTERN DEEP', 640, 228);
  ctx.fillStyle = '#a3e635';
  ctx.font = '800 22px Arial';
  ctx.fillText('OIL IS LIGHT. LIGHT IS THE MAP. THE FLOOD IS COMING.', 640, 272);
  ctx.fillStyle = 'rgba(13,43,46,0.95)';
  roundRect(ctx, 290, 310, 700, 252, 14); ctx.fill();
  ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 3;
  roundRect(ctx, 290, 310, 700, 252, 14); ctx.stroke();
  ctx.fillStyle = '#f7ead1';
  ctx.font = '700 20px Arial';
  const lines = [
    'Dive vault by vault. Your lantern burns oil as you walk,',
    'so the light — and the chart it inks — shrinks with every wrong turn.',
    'Grab rune keys, drain flooded shortcuts, chalk the junctions,',
    'outrun the wardens that hunt your light, and reach the sluice',
    'before the flood takes the vault.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 356 + i * 31));
  ctx.fillStyle = '#ffb340';
  ctx.font = '900 21px Arial';
  ctx.fillText('WASD / ARROWS MOVE · CLICK = AUTO-WALK · 1 FLARE · 2 CHALK · 3 PUMP · M CHART', 640, 532);
  ctx.fillStyle = '#a3e635';
  roundRect(ctx, 490, 596, 300, 64, 10); ctx.fill();
  ctx.fillStyle = '#1a2e05';
  ctx.font = '900 28px Arial';
  ctx.fillText('ENTER — DIVE', 640, 638);
  ctx.fillStyle = '#f7ead1';
  ctx.font = '800 16px Arial';
  ctx.fillText(`${VAULTS.length} VAULTS · ${totalRelics()} RELICS · 8 RULES · 4 TOOLS · 6 TRAPS · B TO OPEN THE VAULT BOARD`, 640, 716);
}
