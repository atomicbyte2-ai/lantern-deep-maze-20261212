// dev/playtest.mjs — logic playtest in Node: every vault solvable across seeds,
// a full scripted run (tools, dead end, gate, warden, exit, results, board data).
import { VAULTS } from '../game/src/vaultCatalog.js';
import { bfsField, bfsPath, generateVault, keyOf, TILE, tileAt } from '../game/src/mazeGenerator.js';
import { newProgress, startVault, stepPlayer, tickGame } from '../game/src/gameState.js';
import { useChalkMark, useFlare, usePumpCharge } from '../game/src/routeTools.js';
import { walkTo } from '../game/src/shots.js';

let failures = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`);
  if (!ok) failures++;
};
// 1) Solvability: 12 vaults x 25 seeds, exit + every key reachable gate-free.
let solvable = 0, total = 0, keysOk = 0;
for (let seed = 1; seed <= 25; seed++) {
  VAULTS.forEach((vault, i) => {
    const maze = generateVault(vault, seed * 1000 + i * 7919);
    total++;
    if (maze.solvable) solvable++;
    const { dist } = bfsField(maze, maze.start.x, maze.start.y);
    const keys = [...maze.items.values()].filter((it) => it.kind === 'key');
    if (keys.length === vault.keys && keys.every((k) => dist.has(keyOf(k.x, k.y)))) keysOk++;
  });
}
check('all vaults solvable', solvable === total, `${solvable}/${total}`);
check('all keys placed + reachable', keysOk === total, `${keysOk}/${total}`);

// 2) Full run on vault 5 (rune gates): chart, key, gate, tools, dead end, exit.
const progress = newProgress();
const state = startVault(progress, 4, 20261212);
state.invuln = 999;
const item = (kind) => [...state.maze.items.values()].find((i) => i.kind === kind && !i.taken);
walkTo(state, item('chart').x, item('chart').y);
check('chart fragment picked up', state.hasChart);
walkTo(state, item('key').x, item('key').y);
check('rune key picked up', state.keysHeld >= 1, `held=${state.keysHeld}`);
check('flare tool works', useFlare(state).includes('FLARE LIT') && state.flare !== null);
check('chalk tool works', useChalkMark(state).includes('CHALK MARK'));
const pumpMsg = usePumpCharge(state);
check('pump tool answers', typeof pumpMsg === 'string' && pumpMsg.length > 0, pumpMsg);
// Open a rune gate for real: walk beside one, step in with a key.
let gateOpened = false;
outer: for (let y = 0; y < state.maze.h; y++) for (let x = 0; x < state.maze.w; x++) {
  if (tileAt(state.maze, x, y) !== TILE.GATE) continue;
  for (const d of [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }]) {
    const ax = x + d.x, ay = y + d.y;
    if (tileAt(state.maze, ax, ay) === TILE.WALL) continue;
    if (!bfsPath(state.maze, state.player.x, state.player.y, ax, ay)) continue;
    walkTo(state, ax, ay);
    const before = state.keysUsed;
    stepPlayer(state, { x: -d.x, y: -d.y });
    if (state.keysUsed > before) { gateOpened = true; break outer; }
  }
}
check('rune gate opened with key', gateOpened || state.keysUsed >= 1, `keysUsed=${state.keysUsed}`);
// Dead end costs oil + counts a wrong turn.
const wrongBefore = state.wrongTurns;
let deadEnd = null;
for (let y = 1; y < state.maze.h - 1 && !deadEnd; y++) for (let x = 1; x < state.maze.w - 1; x++) {
  const open = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => tileAt(state.maze, x + dx, y + dy) !== TILE.WALL).length;
  if (tileAt(state.maze, x, y) === TILE.FLOOR && open === 1 && !(x === state.maze.exit.x && y === state.maze.exit.y)
    && bfsPath(state.maze, state.player.x, state.player.y, x, y, { throughGates: state.keysHeld > 0 })) deadEnd = { x, y };
}
if (deadEnd) walkTo(state, deadEnd.x, deadEnd.y);
check('dead end counted as wrong turn', state.wrongTurns >= 1, `wrong=${state.wrongTurns} (was ${wrongBefore})`);
// Warden hunts: tick real time, warden must close distance or catch/near-miss.
const warden = state.wardens[0];
const distBefore = Math.abs(warden.x - state.player.x) + Math.abs(warden.y - state.player.y);
state.invuln = 0;
for (let i = 0; i < 140 && !state.finished; i++) tickGame(state, 0.1, null);
const distAfter = Math.abs(warden.x - state.player.x) + Math.abs(warden.y - state.player.y);
check('warden pathfinds toward light', distAfter < distBefore || state.nearMisses > 0,
  `${distBefore} -> ${distAfter}, nearMisses=${state.nearMisses}`);
// Escape to the exit and land on results.
state.invuln = 999;
state.oil = Math.max(state.oil, 45);
walkTo(state, state.maze.exit.x, state.maze.exit.y, 600);
check('reached exit, results ready', state.screen === 'results' && state.result?.cleared === true,
  JSON.stringify(state.result));
check('progress recorded + next unlocked', !!progress.cleared[4] && progress.unlocked >= 6);
check('chart filled as we went', state.chartPercent > 25, `${state.chartPercent}%`);
console.log(failures ? `\n${failures} FAILURES` : '\nALL PLAYTEST CHECKS PASSED');
process.exit(failures ? 1 : 0);
