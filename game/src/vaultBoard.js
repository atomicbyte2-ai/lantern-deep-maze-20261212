// vaultBoard.js — breadth on one board: all 12 named vaults with depth, size,
// rule, par time, wardens, best time and grade. Cleared vaults show their grade.
import { VAULTS } from './vaultCatalog.js';
import { formatRunTime } from './runTimer.js';
import { roundRect } from './juiceEffects.js';

export function drawVaultBoard(ctx, progress, selected) {
  ctx.fillStyle = '#06222b';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = '#f3e6c8';
  ctx.fillRect(0, 0, 1280, 86);
  ctx.fillStyle = '#c9973f';
  ctx.fillRect(0, 82, 1280, 4);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#10201f';
  ctx.font = '900 44px Georgia, serif';
  ctx.fillText('THE VAULT BOARD', 36, 56);
  const clearedCount = Object.keys(progress.cleared).length;
  ctx.textAlign = 'right';
  ctx.font = '900 30px Georgia, serif';
  ctx.fillStyle = '#3f6212';
  ctx.fillText(`${clearedCount}/${VAULTS.length} CLEARED`, 1244, 40);
  ctx.font = '700 15px Arial';
  ctx.fillStyle = '#4a4232';
  ctx.fillText('CLICK A VAULT OR ARROWS + ENTER · EACH VAULT ADDS ONE RULE', 1244, 66);
  VAULTS.forEach((vault, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 30 + col * 414, y = 104 + row * 158;
    const cleared = progress.cleared[i];
    const locked = i + 1 > progress.unlocked;
    ctx.fillStyle = cleared ? '#e9f5c8' : locked ? '#12333a' : '#f7ead1';
    roundRect(ctx, x, y, 396, 144, 11); ctx.fill();
    ctx.strokeStyle = i === selected ? '#ffb340' : cleared ? '#65a30d' : '#c9973f';
    ctx.lineWidth = i === selected ? 6 : 3;
    roundRect(ctx, x, y, 396, 144, 11); ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = locked ? '#7fb0a8' : '#6b5320';
    ctx.font = '900 15px Arial';
    ctx.fillText(`VAULT ${i + 1} · ${vault.depth} M DEEP · ${vault.w}x${vault.h}`, x + 18, y + 30);
    ctx.fillStyle = locked ? '#d7ece6' : '#10201f';
    ctx.font = '900 25px Georgia, serif';
    ctx.fillText(vault.name, x + 18, y + 62);
    ctx.font = '800 16px Arial';
    ctx.fillStyle = locked ? '#a8cfc4' : '#0e7490';
    ctx.fillText(`RULE: ${vault.rule}`, x + 18, y + 88);
    ctx.fillStyle = locked ? '#8fb8ad' : '#4a4232';
    ctx.font = '700 15px Arial';
    ctx.fillText(`PAR ${formatRunTime(vault.par)} · WARDENS ${vault.wardens} · KEYS ${vault.keys} · RELICS ${vault.relics}`, x + 18, y + 114);
    ctx.textAlign = 'right';
    if (cleared) {
      ctx.fillStyle = '#65a30d';
      ctx.font = '900 44px Georgia, serif';
      ctx.fillText(cleared.grade, x + 372, y + 58);
      ctx.font = '800 14px Arial';
      ctx.fillText(`BEST ${formatRunTime(cleared.time)}`, x + 372, y + 82);
    } else if (locked) {
      ctx.fillStyle = '#7fb0a8';
      ctx.font = '900 17px Arial';
      ctx.fillText('SEALED', x + 372, y + 30);
    } else {
      ctx.fillStyle = '#b45309';
      ctx.font = '900 17px Arial';
      ctx.fillText('OPEN', x + 372, y + 30);
    }
  });
  ctx.fillStyle = '#0d2b2e';
  ctx.fillRect(0, 742, 1280, 58);
  ctx.fillStyle = '#f7ead1';
  ctx.font = '800 16px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('12 VAULTS · 365 M TO THE BOTTOM · EVERY RULE STACKS · GRADES S A B C D · ESC BACK', 640, 778);
}
export function vaultBoardIndexAt(mx, my) {
  for (let i = 0; i < VAULTS.length; i++) {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 30 + col * 414, y = 104 + row * 158;
    if (mx >= x && mx <= x + 396 && my >= y && my <= y + 144) return i;
  }
  return -1;
}
