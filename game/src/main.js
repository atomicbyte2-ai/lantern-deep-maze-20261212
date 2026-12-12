// main.js — LANTERN DEEP entry: screens (title, vault board, dive, results,
// run summary), the render loop, and ?seed / ?shot staging for screenshots.
import { VAULTS } from './vaultCatalog.js';
import { autoWalkTo, newProgress, setBanner, startVault, tickGame } from './gameState.js';
import { VIEW, cameraFor, drawMazeWorld, tileToScreen } from './wallRenderer.js';
import { drawLightingPass } from './lightingPass.js';
import { drawJuiceEffects, roundRect } from './juiceEffects.js';
import { drawMinimapChart } from './minimapChart.js';
import { drawObjectivePlate, drawToolBarAndFooter, drawTopGauges } from './hudGauges.js';
import { drawRouteBanner } from './routeBanner.js';
import { drawTitleScreen } from './titleScreen.js';
import { drawVaultBoard, vaultBoardIndexAt } from './vaultBoard.js';
import { drawResultsScreen, drawRunSummary } from './resultsScreen.js';
import { useChalkMark, useFlare, usePumpCharge } from './routeTools.js';
import { stageShot } from './shots.js';

// Keyboard and mouse: WASD/arrows move, click a tile to auto-walk along a
// seen path, 1-3 use tools, M big chart, Esc pause.
const KEY_DIRS = {
  ArrowUp: { x: 0, y: -1 }, KeyW: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 }, KeyS: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 }, KeyA: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }, KeyD: { x: 1, y: 0 },
};
function attachInput(canvasEl, handlers) {
  const held = new Set();
  window.addEventListener('keydown', (event) => {
    if (KEY_DIRS[event.code] || event.code === 'Space') event.preventDefault();
    if (!event.repeat) handlers.onKey(event.code);
    if (KEY_DIRS[event.code]) held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  canvasEl.addEventListener('pointerdown', (event) => {
    const rect = canvasEl.getBoundingClientRect();
    handlers.onClick(
      ((event.clientX - rect.left) / rect.width) * 1280,
      ((event.clientY - rect.top) / rect.height) * 800,
    );
  });
  return {
    heldDirection() {
      for (const code of held) if (KEY_DIRS[code]) return KEY_DIRS[code];
      return null;
    },
  };
}
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261212) >>> 0;
const progress = newProgress();
let screen = 'title';
let selected = 0;
let state = null;
let frame = 0;

function beginVault(index) {
  state = startVault(progress, index, seed);
  screen = 'play';
}
const staged = params.get('shot') ? stageShot(params.get('shot'), progress, seed) : null;
if (staged) {
  screen = staged.screen;
  if (staged.state) state = staged.state;
  if (typeof staged.selected === 'number') selected = staged.selected;
  if (screen === 'results' && state) state.screen = 'results';
}
const input = attachInput(canvas, {
  onKey(code) {
    if (screen === 'title') {
      if (code === 'Enter' || code === 'Space') beginVault(Math.min(progress.unlocked - 1, VAULTS.length - 1));
      if (code === 'KeyB') screen = 'board';
      return;
    }
    if (screen === 'board') {
      if (code === 'ArrowRight' || code === 'KeyD') selected = Math.min(VAULTS.length - 1, selected + 1);
      if (code === 'ArrowLeft' || code === 'KeyA') selected = Math.max(0, selected - 1);
      if (code === 'ArrowDown' || code === 'KeyS') selected = Math.min(VAULTS.length - 1, selected + 3);
      if (code === 'ArrowUp' || code === 'KeyW') selected = Math.max(0, selected - 3);
      if ((code === 'Enter' || code === 'Space') && selected + 1 <= progress.unlocked) beginVault(selected);
      if (code === 'Escape') screen = 'title';
      return;
    }
    if (screen === 'summary') {
      if (code === 'Enter' || code === 'Escape') screen = 'board';
      return;
    }
    if (!state) return;
    if (state.screen === 'results' || screen === 'results') {
      if (code === 'Enter' || code === 'Space') {
        const r = state.result;
        if (r.cleared && r.vaultIndex >= VAULTS.length - 1) screen = 'summary';
        else if (r.cleared) beginVault(r.vaultIndex + 1);
        else beginVault(r.vaultIndex);
      }
      if (code === 'KeyB' || code === 'Escape') screen = 'board';
      return;
    }
    if (code === 'Escape') state.paused = !state.paused;
    if (code === 'KeyM') state.bigMap = !state.bigMap;
    if (code === 'KeyR') beginVault(state.vaultIndex);
    if (code === 'KeyB') screen = 'board';
    if (state.paused) return;
    if (code === 'Digit1' || code === 'KeyQ') setBanner(state, useFlare(state));
    if (code === 'Digit2' || code === 'KeyE') setBanner(state, useChalkMark(state));
    if (code === 'Digit3' || code === 'KeyF') setBanner(state, usePumpCharge(state));
  },
  onClick(x, y) {
    if (screen === 'title') { beginVault(Math.min(progress.unlocked - 1, VAULTS.length - 1)); return; }
    if (screen === 'board') {
      const index = vaultBoardIndexAt(x, y);
      if (index >= 0) {
        selected = index;
        if (index + 1 <= progress.unlocked) beginVault(index);
      }
      return;
    }
    if (!state || state.screen !== 'play' || y < VIEW.top || y > VIEW.bottom) return;
    const cam = cameraFor(state);
    const tx = Math.round((x - VIEW.w / 2) / VIEW.tile + cam.x);
    const ty = Math.round((y - (VIEW.top + VIEW.bottom) / 2) / VIEW.tile + cam.y);
    const steps = autoWalkTo(state, tx, ty);
    if (steps) setBanner(state, `AUTO-WALK · ${steps} TILES ALONG THE CHART`, 2);
  },
});
function drawPlay() {
  const cam = drawMazeWorld(ctx, state);
  drawLightingPass(ctx, state, cam);
  drawTopGauges(ctx, state);
  drawObjectivePlate(ctx, state);
  drawRouteBanner(ctx, state);
  drawMinimapChart(ctx, state, 952, 80, 314, 224);
  drawJuiceEffects(ctx, state, cam);
  drawToolBarAndFooter(ctx, state);
  if (state.bigMap) {
    ctx.fillStyle = 'rgba(3,18,24,0.55)';
    ctx.fillRect(0, VIEW.top, VIEW.w, VIEW.bottom - VIEW.top);
    drawMinimapChart(ctx, state, 84, 162, 748, 512, true);
  }
  if (state.paused) {
    ctx.fillStyle = 'rgba(3,18,24,0.72)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = '#f7ead1';
    roundRect(ctx, 440, 300, 400, 170, 14); ctx.fill();
    ctx.fillStyle = '#10201f';
    ctx.textAlign = 'center';
    ctx.font = '900 44px Georgia, serif';
    ctx.fillText('PAUSED', 640, 368);
    ctx.font = '700 18px Arial';
    ctx.fillText('ESC RESUME · R RETRY VAULT · B BOARD', 640, 416);
  }
}
function draw() {
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  if (screen === 'title') drawTitleScreen(ctx, frame);
  else if (screen === 'board') drawVaultBoard(ctx, progress, selected);
  else if (screen === 'summary') drawRunSummary(ctx, progress);
  else if (state && (state.screen === 'results' || screen === 'results')) {
    drawMazeWorld(ctx, state);
    drawResultsScreen(ctx, state);
  } else if (state) drawPlay();
}
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  frame++;
  if (state && screen === 'play' && state.screen === 'play') {
    tickGame(state, dt, input.heldDirection());
    if (state.screen === 'results') screen = 'results';
  } else if (state) {
    state.frame++;
  }
  draw();
  if (staged && frame === 3) window.__shotReady = true;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
// Dev / playtest handle: lets a headless driver read the real simulation state.
window.__lantern = {
  get screen() { return screen; },
  get state() { return state; },
  get progress() { return progress; },
  beginVault,
  tileToScreen,
};
