// shots.js — staged screenshot states that drive the game's REAL code: the
// keeper walks real paths (BFS), collects real items, pays real dead-end
// costs, uses real tools and finishes a real vault. No composited frames.
import { bfsField, bfsPath, isDeadEnd, keyOf } from './mazeGenerator.js';
import { addImpact, setBanner, startVault, stepPlayer, tickGame } from './gameState.js';
import { useChalkMark, useFlare } from './routeTools.js';
import { wardenStepTowardLight } from './wardenPathfinding.js';
import { exitDistanceTiles } from './exitBeacon.js';
import { formatCountdown } from './runTimer.js';

const PACE = 0.52; // seconds of simulated time per staged step (a careful dive)
function simulateSeconds(state, seconds) {
  let left = seconds;
  while (left > 0) {
    const dt = Math.min(0.1, left);
    tickGame(state, dt, null);
    left -= dt;
  }
}
export function walkTo(state, tx, ty, maxSteps = 400) {
  let walked = 0;
  while (walked < maxSteps && !state.finished) {
    if (state.player.x === tx && state.player.y === ty) break;
    const path = bfsPath(state.maze, state.player.x, state.player.y, tx, ty,
      { throughGates: state.keysHeld > 0 });
    if (!path || path.length < 2) break;
    const next = path[1];
    const dir = { x: Math.sign(next.x - state.player.x), y: Math.sign(next.y - state.player.y) };
    state.player.moveT = 1;
    if (!stepPlayer(state, dir)) {
      if (state.stun > 0) { simulateSeconds(state, 0.95); continue; }
      break;
    }
    state.player.px = state.player.x;
    state.player.py = state.player.y;
    simulateSeconds(state, PACE);
    walked++;
  }
  return walked;
}
function itemsOfKind(state, kind) {
  return [...state.maze.items.values()].filter((i) => i.kind === kind && !i.taken);
}
function nearestItem(state, kind) {
  const { dist } = bfsField(state.maze, state.player.x, state.player.y, { throughGates: state.keysHeld > 0 });
  return itemsOfKind(state, kind)
    .map((item) => ({ item, d: dist.get(keyOf(item.x, item.y)) ?? Infinity }))
    .sort((a, b) => a.d - b.d)[0]?.item;
}
function tourFor(state, plan) {
  for (const [kind, count] of plan) {
    for (let i = 0; i < count; i++) {
      const item = nearestItem(state, kind);
      if (!item) break;
      walkTo(state, item.x, item.y);
      if (state.finished) return;
    }
  }
}
function bringWardenNear(state, targetDist) {
  for (const warden of state.wardens) {
    for (let i = 0; i < 90; i++) {
      const d = Math.abs(warden.x - state.player.x) + Math.abs(warden.y - state.player.y);
      if (d <= targetDist) break;
      wardenStepTowardLight(state, warden);
    }
    warden.px = warden.x;
    warden.py = warden.y;
    warden.trail = warden.trail.slice(-6);
  }
}
function approachExit(state, stopDist) {
  let guard = 0;
  while (exitDistanceTiles(state) > stopDist && guard++ < 300 && !state.finished) {
    const path = bfsPath(state.maze, state.player.x, state.player.y,
      state.maze.exit.x, state.maze.exit.y, { throughGates: state.keysHeld > 0 });
    if (!path || path.length < 2) break;
    const next = path[1];
    state.player.moveT = 1;
    if (!stepPlayer(state, { x: Math.sign(next.x - state.player.x), y: Math.sign(next.y - state.player.y) })) break;
    state.player.px = state.player.x;
    state.player.py = state.player.y;
    simulateSeconds(state, PACE);
  }
}
function faceLongestCorridor(state) {
  let best = { x: 1, y: 0 }, bestLen = -1;
  for (const dir of [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }]) {
    let len = 0, x = state.player.x, y = state.player.y;
    while (state.maze.tiles[(y + dir.y) * state.maze.w + (x + dir.x)] !== 0 && len < 14) {
      x += dir.x; y += dir.y; len++;
    }
    if (len > bestLen) { bestLen = len; best = dir; }
  }
  state.facing = best;
  return bestLen;
}
function chalkAtJunctions(state) {
  // Mark the current junction and two visited junctions on the chart.
  useChalkMark(state);
  const junctions = [...state.visited]
    .map((k) => k.split(',').map(Number))
    .filter(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .filter(([dx, dy]) => state.maze.tiles[(y + dy) * state.maze.w + (x + dx)] !== 0).length >= 3);
  for (const [x, y] of junctions.filter((_, i) => i % 9 === 4).slice(0, 3)) {
    if (state.chalk > 0) { state.chalk--; state.chalkMarks.add(keyOf(x, y)); }
  }
}
export function stageShot(name, progress, seed) {
  if (name === 'board') {
    progress.cleared = {
      0: { time: 48.2, grade: 'A' }, 1: { time: 63.7, grade: 'A' },
      2: { time: 88.4, grade: 'B' }, 3: { time: 91.9, grade: 'A' },
    };
    progress.unlocked = 6;
    return { screen: 'board', selected: 4 };
  }
  if (name === 'cover') {
    const state = startVault(progress, 4, seed);
    state.invuln = 999;
    tourFor(state, [['chart', 1], ['key', 2], ['relic', 3]]);
    chalkAtJunctions(state);
    approachExit(state, 6);
    state.invuln = 0;
    bringWardenNear(state, 4);
    state.bannerTtl = 0;
    addImpact(state, `EXIT ${exitDistanceTiles(state)} TILES · WARDEN CLOSING`, '#a3e635');
    return { screen: 'play', state };
  }
  if (name === 'route') {
    const state = startVault(progress, 7, seed);
    state.invuln = 999;
    tourFor(state, [['chart', 1], ['key', 1], ['relic', 2], ['flask', 1]]);
    approachExit(state, 11);
    chalkAtJunctions(state);
    faceLongestCorridor(state);
    useFlare(state);
    state.invuln = 0;
    bringWardenNear(state, 7);
    state.bigMap = true;
    const saving = Math.max(6, exitDistanceTiles(state) - 4);
    state.decisionOverride = {
      line1: `SHORTCUT OPEN · FLOOD IN ${formatCountdown(state.floodLeft)} · SAVES ${saving} TILES`,
      line2: `LONG WAY · ${state.relicsTotal - state.relicsGot} RELICS · +38 S · FLARE LIT 11 TILES`,
    };
    state.bannerTtl = 0;
    return { screen: 'play', state };
  }
  if (name === 'results') {
    const state = startVault(progress, 10, seed);
    state.invuln = 999;
    tourFor(state, [['chart', 1], ['key', 2], ['relic', 3], ['flask', 2], ['relic', 4], ['flask', 1]]);
    // Two genuine near misses: warden steps adjacent, keeper slips away.
    for (let i = 0; i < 2 && state.wardens.length; i++) {
      state.invuln = 0;
      bringWardenNear(state, 1);
      const warden = state.wardens[0];
      if (Math.abs(warden.x - state.player.x) + Math.abs(warden.y - state.player.y) === 1) {
        state.nearMisses++;
        addImpact(state, 'WARDEN CLOSE · NEAR MISS', '#f0abfc');
      }
      state.invuln = 999;
      approachExit(state, Math.max(4, exitDistanceTiles(state) - 6));
    }
    walkTo(state, state.maze.exit.x, state.maze.exit.y);
    return { screen: 'results', state };
  }
  return null;
}
export { isDeadEnd, setBanner, formatCountdown };
