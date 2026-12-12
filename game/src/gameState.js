// gameState.js — one run of one vault: movement that answers at once, pickups,
// traps, currents, bridges, warden contact, win/lose. Pure simulation; the
// renderer and the screenshot staging both drive this same code.
import { VAULTS } from './vaultCatalog.js';
import { TILE, bfsPath, generateVault, isWalkable, keyOf, tileAt } from './mazeGenerator.js';
import { burnOilForStep, burnOilForTime, refillFromFlask } from './lanternOilModel.js';
import { revealAroundLantern } from './fogOfWarMap.js';
import { checkWrongTurn } from './wrongTurnCost.js';
import { tickFloodTimer } from './risingWaterTimer.js';
import { tryOpenRuneGate } from './keyAndGateLogic.js';
import { wardenStepTowardLight } from './wardenPathfinding.js';
import { gradeForRun } from './runTimer.js';

export const STEP_SECONDS = 0.16; // smooth tile-to-tile glide, input queued

export function newProgress() {
  return { cleared: {}, unlocked: 1, totalTime: 0, totalRelics: 0 };
}
export function startVault(progress, vaultIndex, seed) {
  const vault = VAULTS[vaultIndex];
  const maze = generateVault(vault, seed + vaultIndex * 7919);
  const state = {
    screen: 'play', progress, vault, vaultIndex, seed, maze,
    player: { x: maze.start.x, y: maze.start.y, px: maze.start.x, py: maze.start.y, fromX: maze.start.x, fromY: maze.start.y, moveT: 1 },
    facing: { x: 1, y: 0 },
    wardens: maze.wardenSpawns.map((s) => ({ x: s.x, y: s.y, px: s.x, py: s.y, prevX: s.x, prevY: s.y, spawnX: s.x, spawnY: s.y, trail: [], timer: 0 })),
    oil: 100, time: 0, floodLeft: vault.flood,
    steps: 0, wrongTurns: 0, nearMisses: 0, toolsUsed: 0,
    keysHeld: 0, keysUsed: 0, keysTotal: maze.keysPlaced,
    relicsGot: 0, relicsTotal: vault.relics,
    flares: 2, chalk: 6, pumps: 1, hasChart: false,
    seen: new Set(), visited: new Set([keyOf(maze.start.x, maze.start.y)]),
    deadEndsFound: new Set(), deadEndsPaid: new Set(), chalkMarks: new Set(),
    chartPercent: 0, flare: null, banner: '', bannerTtl: 0,
    impacts: [], particles: [], ripples: [],
    autoPath: null, paused: false, bigMap: false, finished: null,
    invuln: 0, stun: 0, wardenClock: 0, lastJunction: { ...maze.start },
    result: null, frame: 0,
  };
  revealAroundLantern(state);
  setBanner(state, `VAULT ${vaultIndex + 1} · ${vault.name} · ${vault.rule}`);
  return state;
}
export function setBanner(state, text, ttl = 4) {
  state.banner = text;
  state.bannerTtl = ttl;
}
export function addImpact(state, text, colour = '#ffd166') {
  state.impacts.push({ text, colour, x: state.player.x, y: state.player.y, ttl: 2.4 });
  if (state.impacts.length > 3) state.impacts.shift();
}
// One committed tile step — the atom every input, auto-walk and shot uses.
export function stepPlayer(state, dir) {
  if (state.finished || state.stun > 0) return false;
  state.facing = dir;
  const nx = state.player.x + dir.x;
  const ny = state.player.y + dir.y;
  const gate = tryOpenRuneGate(state, nx, ny);
  if (gate === 'locked') { addImpact(state, 'RUNE GATE · NEEDS A KEY', '#67e8f9'); return false; }
  if (gate === 'opened') addImpact(state, 'RUNE GATE OPEN · SHORTCUT', '#67e8f9');
  if (!isWalkable(state.maze, nx, ny)) {
    if (tileAt(state.maze, nx, ny) === TILE.FLOODED) addImpact(state, 'FLOODED CUT · PUMP CHARGE [3]', '#7dd3fc');
    return false;
  }
  const leaving = tileAt(state.maze, state.player.x, state.player.y);
  state.player.fromX = state.player.x;
  state.player.fromY = state.player.y;
  state.player.x = nx;
  state.player.y = ny;
  state.player.moveT = 0;
  state.steps++;
  burnOilForStep(state);
  state.visited.add(keyOf(nx, ny));
  state.ripples.push({ x: nx, y: ny, ttl: 0.9 });
  if (leaving === TILE.BRIDGE) {
    state.maze.tiles[state.player.fromY * state.maze.w + state.player.fromX] = TILE.PIT;
    addImpact(state, 'BRIDGE COLLAPSED BEHIND YOU', '#fca5a5');
  }
  const neighbours = [[1, 0], [-1, 0], [0, 1], [0, -1]]
    .filter(([dx, dy]) => isWalkable(state.maze, nx + dx, ny + dy, { throughGates: true })).length;
  if (neighbours >= 3) state.lastJunction = { x: nx, y: ny };
  collectAt(state, nx, ny);
  springTrapAt(state, nx, ny);
  const wrong = checkWrongTurn(state, nx, ny);
  if (wrong) addImpact(state, wrong, '#fb7185');
  const current = state.maze.currents.get(keyOf(nx, ny));
  // A current only carries you when you swim with it; fighting it is slow, not a loop.
  if (current && current.x === dir.x && current.y === dir.y
    && isWalkable(state.maze, nx + current.x, ny + current.y)) {
    state.currentPush = current;
  }
  revealAroundLantern(state);
  checkWardenContact(state);
  if (nx === state.maze.exit.x && ny === state.maze.exit.y) finishVault(state, true);
  else if (state.oil <= 0) finishVault(state, false, 'THE LANTERN DIED IN THE DARK');
  return true;
}
function collectAt(state, x, y) {
  const item = state.maze.items.get(keyOf(x, y));
  if (!item || item.taken) return;
  item.taken = true;
  if (item.kind === 'flask') addImpact(state, `OIL FLASK · +${refillFromFlask(state)}% OIL`, '#fbbf24');
  if (item.kind === 'key') { state.keysHeld++; addImpact(state, `RUNE KEY ${state.keysHeld + state.keysUsed}/${state.keysTotal}`, '#67e8f9'); }
  if (item.kind === 'relic') { state.relicsGot++; addImpact(state, `RELIC ${state.relicsGot}/${state.relicsTotal} RECOVERED`, '#c4b5fd'); }
  if (item.kind === 'chart') { state.hasChart = true; addImpact(state, 'CHART FRAGMENT · EXIT BEARING LIVE', '#a3e635'); }
  if (item.kind === 'flare') { state.flares++; addImpact(state, `FLARE +1 · NOW ${state.flares}`, '#fdba74'); }
  if (item.kind === 'pump') { state.pumps++; addImpact(state, `PUMP CHARGE +1 · NOW ${state.pumps}`, '#7dd3fc'); }
}
function springTrapAt(state, x, y) {
  const trap = state.maze.traps.get(keyOf(x, y));
  if (!trap || trap.sprung) return;
  trap.sprung = true;
  state.oil = Math.max(0, state.oil + trap.oil);
  state.time += trap.time;
  if (trap.id === 'eel') state.stun = 0.8;
  if (trap.id === 'bell') state.wardens.forEach((w) => { w.timer = 0; });
  addImpact(state, `${trap.name} · ${trap.note}`, '#fb7185');
}
export function checkWardenContact(state) {
  for (const warden of state.wardens) {
    const dist = Math.abs(warden.x - state.player.x) + Math.abs(warden.y - state.player.y);
    if (dist === 1 && state.invuln <= 0) {
      state.nearMisses++;
      addImpact(state, 'WARDEN CLOSE · NEAR MISS', '#f0abfc');
      state.invuln = 2.5;
    }
    if (dist === 0 && state.invuln <= 0) {
      state.oil = Math.max(0, state.oil - 15);
      state.player.x = state.lastJunction.x;
      state.player.y = state.lastJunction.y;
      state.player.fromX = state.player.x;
      state.player.fromY = state.player.y;
      state.invuln = 4;
      // The warden recoils to its shaft after a catch: one price, then a chase again.
      warden.x = warden.spawnX; warden.y = warden.spawnY;
      warden.px = warden.x; warden.py = warden.y;
      warden.trail = [];
      addImpact(state, 'WARDEN CAUGHT YOU · -15% OIL · BACK TO JUNCTION', '#e879f9');
      revealAroundLantern(state);
    }
  }
}
export function finishVault(state, cleared, reason = '') {
  if (state.finished) return;
  const grade = cleared
    ? gradeForRun(state.time, state.vault.par, state.relicsGot, state.relicsTotal, state.wrongTurns)
    : '—';
  state.finished = { cleared, reason };
  state.result = {
    cleared, reason, grade, time: state.time, par: state.vault.par,
    oilLeft: Math.round(state.oil), relicsGot: state.relicsGot, relicsTotal: state.relicsTotal,
    wrongTurns: state.wrongTurns, nearMisses: state.nearMisses,
    toolsUsed: state.toolsUsed, steps: state.steps,
    chartPercent: state.chartPercent, vaultIndex: state.vaultIndex,
  };
  if (cleared) {
    const prev = state.progress.cleared[state.vaultIndex];
    if (!prev || state.time < prev.time) {
      state.progress.cleared[state.vaultIndex] = { time: state.time, grade };
    }
    state.progress.unlocked = Math.max(state.progress.unlocked, Math.min(VAULTS.length, state.vaultIndex + 2));
    state.progress.totalTime += state.time;
    state.progress.totalRelics += state.relicsGot;
    burstAtExit(state);
  }
  state.screen = 'results';
}
function burstAtExit(state) {
  for (let i = 0; i < 46; i++) {
    const angle = (i / 46) * Math.PI * 2;
    state.particles.push({
      x: state.maze.exit.x, y: state.maze.exit.y,
      vx: Math.cos(angle) * (1.4 + (i % 5) * 0.5), vy: Math.sin(angle) * (1.4 + (i % 5) * 0.5),
      ttl: 1.6, colour: i % 3 ? '#a3e635' : '#ffd166',
    });
  }
}
// Real-time tick: glide, timers, warden hunt, auto-walk, juice decay.
export function tickGame(state, dt, heldDir) {
  state.frame++;
  if (state.paused) return;
  for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.ttl -= dt; }
  state.particles = state.particles.filter((p) => p.ttl > 0);
  for (const r of state.ripples) r.ttl -= dt;
  state.ripples = state.ripples.filter((r) => r.ttl > 0);
  for (const impact of state.impacts) impact.ttl -= dt;
  state.impacts = state.impacts.filter((i) => i.ttl > 0);
  if (state.screen !== 'play' || state.finished) return;
  state.time += dt; // the run timer is real elapsed dive time
  burnOilForTime(state, dt);
  const floodMsg = tickFloodTimer(state, dt);
  if (floodMsg) setBanner(state, floodMsg);
  if (state.bannerTtl > 0) state.bannerTtl -= dt;
  state.invuln = Math.max(0, state.invuln - dt);
  state.stun = Math.max(0, state.stun - dt);
  if (state.flare) { state.flare.ttl -= dt; if (state.flare.ttl <= 0) state.flare = null; }
  if (state.player.moveT < 1) {
    state.player.moveT = Math.min(1, state.player.moveT + dt / STEP_SECONDS);
  }
  const t = state.player.moveT;
  state.player.px = state.player.fromX + (state.player.x - state.player.fromX) * t;
  state.player.py = state.player.fromY + (state.player.y - state.player.fromY) * t;
  if (state.player.moveT >= 1 && state.currentPush) {
    const push = state.currentPush;
    state.currentPush = null;
    addImpact(state, 'CURRENT CARRIES YOU', '#7dd3fc');
    stepPlayer(state, push);
    return;
  }
  if (state.player.moveT >= 1) {
    if (state.autoPath && state.autoPath.length > 1) {
      const next = state.autoPath[1];
      const dir = { x: Math.sign(next.x - state.player.x), y: Math.sign(next.y - state.player.y) };
      state.autoPath.shift();
      if (!stepPlayer(state, dir)) state.autoPath = null;
    } else if (heldDir) {
      stepPlayer(state, heldDir);
    }
  }
  // Wardens hunt the light on their own clock; brighter = faster hunt.
  state.wardenClock += dt;
  const wardenPeriod = state.flare ? 0.42 : state.oil > 55 ? 0.55 : 0.78;
  if (state.wardenClock >= wardenPeriod) {
    state.wardenClock = 0;
    for (const warden of state.wardens) wardenStepTowardLight(state, warden);
    checkWardenContact(state);
  }
  for (const warden of state.wardens) {
    warden.px += (warden.x - warden.px) * Math.min(1, dt * 7);
    warden.py += (warden.y - warden.py) * Math.min(1, dt * 7);
  }
  if (state.oil <= 0 && !state.finished) finishVault(state, false, 'THE LANTERN DIED IN THE DARK');
}
export function autoWalkTo(state, tx, ty) {
  const path = bfsPath(state.maze, state.player.x, state.player.y, tx, ty, { throughGates: state.keysHeld > 0 });
  if (path && path.length > 1) {
    state.autoPath = path;
    return path.length - 1;
  }
  return 0;
}
