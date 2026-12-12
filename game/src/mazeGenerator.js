// mazeGenerator.js — carves a solvable vault: recursive backtracker, braid loops
// for route choice, then gates / flooded shortcuts / currents / bridges placed
// ONLY on optional loops, so the exit is always reachable with the keys given.
import { TRAPS } from './trapCatalog.js';

// Deterministic seeded random: every vault is reproducible from ?seed=N.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function nextRandom() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function rngShuffle(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
export function tileHash(x, y, salt = 0) {
  let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 57, 668265263) ^ Math.imul(salt + 7, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export const TILE = { WALL: 0, FLOOR: 1, GATE: 2, FLOODED: 3, BRIDGE: 4, PIT: 5 };
export const DIRS = [
  { x: 1, y: 0, name: 'E' }, { x: -1, y: 0, name: 'W' },
  { x: 0, y: 1, name: 'S' }, { x: 0, y: -1, name: 'N' },
];
export const keyOf = (x, y) => `${x},${y}`;
export function tileAt(maze, x, y) {
  if (x < 0 || y < 0 || x >= maze.w || y >= maze.h) return TILE.WALL;
  return maze.tiles[y * maze.w + x];
}
export function isWalkable(maze, x, y, opts = {}) {
  const t = tileAt(maze, x, y);
  if (t === TILE.FLOOR || t === TILE.BRIDGE) return true;
  if (t === TILE.GATE) return !!opts.throughGates;
  if (t === TILE.FLOODED) return !!opts.throughFlooded;
  if (t === TILE.PIT) return !!opts.throughPits;
  return false;
}
// Breadth-first distances + parents; the solvability oracle for the whole game.
export function bfsField(maze, sx, sy, opts = {}) {
  const dist = new Map([[keyOf(sx, sy), 0]]);
  const parent = new Map();
  const queue = [{ x: sx, y: sy }];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const d = dist.get(keyOf(cur.x, cur.y));
    for (const dir of DIRS) {
      const nx = cur.x + dir.x, ny = cur.y + dir.y, k = keyOf(nx, ny);
      if (dist.has(k) || !isWalkable(maze, nx, ny, opts)) continue;
      dist.set(k, d + 1);
      parent.set(k, cur);
      queue.push({ x: nx, y: ny });
    }
  }
  return { dist, parent };
}
export function bfsPath(maze, sx, sy, tx, ty, opts = {}) {
  const { dist, parent } = bfsField(maze, sx, sy, opts);
  if (!dist.has(keyOf(tx, ty))) return null;
  const path = [{ x: tx, y: ty }];
  let cur = { x: tx, y: ty };
  while (!(cur.x === sx && cur.y === sy)) {
    cur = parent.get(keyOf(cur.x, cur.y));
    if (!cur) return null;
    path.push(cur);
  }
  return path.reverse();
}
export function openNeighbours(maze, x, y) {
  return DIRS.filter((d) => isWalkable(maze, x + d.x, y + d.y, { throughGates: true, throughFlooded: true }));
}
export function isDeadEnd(maze, x, y) {
  return isWalkable(maze, x, y, { throughGates: true }) && openNeighbours(maze, x, y).length === 1;
}

export function generateVault(vault, seed) {
  const rng = makeRng(seed);
  const { w, h } = vault;
  const tiles = new Array(w * h).fill(TILE.WALL);
  const set = (x, y, t) => { tiles[y * w + x] = t; };
  // Recursive backtracker over odd cells.
  const stack = [{ x: 1, y: 1 }];
  set(1, 1, TILE.FLOOR);
  const seenCell = new Set(['1,1']);
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = DIRS
      .map((d) => ({ x: cur.x + d.x * 2, y: cur.y + d.y * 2, wx: cur.x + d.x, wy: cur.y + d.y }))
      .filter((c) => c.x > 0 && c.y > 0 && c.x < w - 1 && c.y < h - 1 && !seenCell.has(keyOf(c.x, c.y)));
    if (!options.length) { stack.pop(); continue; }
    const next = options[Math.floor(rng() * options.length)];
    set(next.wx, next.wy, TILE.FLOOR);
    set(next.x, next.y, TILE.FLOOR);
    seenCell.add(keyOf(next.x, next.y));
    stack.push({ x: next.x, y: next.y });
  }
  const maze = { w, h, tiles, currents: new Map(), traps: new Map(), items: new Map() };
  const start = { x: 1, y: 1 };
  // Braid: knock extra walls to make loops — a route choice, not a corridor.
  const braidWalls = [];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    if (tileAt(maze, x, y) !== TILE.WALL) continue;
    const horiz = tileAt(maze, x - 1, y) === TILE.FLOOR && tileAt(maze, x + 1, y) === TILE.FLOOR;
    const vert = tileAt(maze, x, y - 1) === TILE.FLOOR && tileAt(maze, x, y + 1) === TILE.FLOOR;
    if (horiz !== vert) braidWalls.push({ x, y });
  }
  const braidCount = Math.floor(braidWalls.length * vault.braid);
  const braided = rngShuffle(rng, braidWalls).slice(0, braidCount);
  for (const b of braided) set(b.x, b.y, TILE.FLOOR);
  // Exit = farthest floor from the start on the open (gate-free) graph.
  let field = bfsField(maze, start.x, start.y);
  let exit = start, exitDist = 0;
  for (const [k, d] of field.dist) {
    if (d > exitDist) { exitDist = d; const [x, y] = k.split(',').map(Number); exit = { x, y }; }
  }
  const solution = new Set((bfsPath(maze, start.x, start.y, exit.x, exit.y) || []).map((p) => keyOf(p.x, p.y)));
  // Shortcut walls: a wall between two floors far apart on the solution becomes
  // a rune gate (key) or a flooded cut (pump). Optional by construction.
  const shortcutWalls = braidWalls.filter((b) => tileAt(maze, b.x, b.y) === TILE.WALL);
  const scored = shortcutWalls.map((b) => {
    const a = field.dist.get(keyOf(b.x - 1, b.y)) ?? field.dist.get(keyOf(b.x, b.y - 1)) ?? 0;
    const c = field.dist.get(keyOf(b.x + 1, b.y)) ?? field.dist.get(keyOf(b.x, b.y + 1)) ?? 0;
    return { ...b, saving: Math.abs(a - c) };
  }).filter((b) => b.saving >= 8).sort((p, q) => q.saving - p.saving);
  const gateCount = Math.min(vault.keys, Math.max(1, Math.floor(scored.length / 3)));
  scored.slice(0, gateCount).forEach((b) => set(b.x, b.y, TILE.GATE));
  scored.slice(gateCount, gateCount + 2).forEach((b) => set(b.x, b.y, TILE.FLOODED));
  // Collapsing bridges + one-way currents live on loop tiles off the solution.
  const loopTiles = [];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    if (tileAt(maze, x, y) === TILE.FLOOR && !solution.has(keyOf(x, y)) && openNeighbours(maze, x, y).length >= 2) {
      loopTiles.push({ x, y });
    }
  }
  const shuffledLoops = rngShuffle(rng, loopTiles);
  shuffledLoops.slice(0, Math.min(5, shuffledLoops.length)).forEach((t) => set(t.x, t.y, TILE.BRIDGE));
  shuffledLoops.slice(5, 13).forEach((t) => {
    const dirs = openNeighbours(maze, t.x, t.y);
    if (dirs.length) maze.currents.set(keyOf(t.x, t.y), dirs[Math.floor(rng() * dirs.length)]);
  });
  // Items: dead ends and far tiles reward the detour; never on the solution's
  // first steps, never blocking the exit.
  field = bfsField(maze, start.x, start.y);
  const deadEnds = [], farTiles = [];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    if (tileAt(maze, x, y) !== TILE.FLOOR) continue;
    const d = field.dist.get(keyOf(x, y)) ?? 0;
    if (d < 6 || (x === exit.x && y === exit.y)) continue;
    if (isDeadEnd(maze, x, y)) deadEnds.push({ x, y, d });
    else if (d > exitDist * 0.35) farTiles.push({ x, y, d });
  }
  const spots = rngShuffle(rng, deadEnds).concat(rngShuffle(rng, farTiles));
  let spotIndex = 0;
  const place = (kind, count) => {
    let placed = 0;
    while (placed < count && spotIndex < spots.length) {
      const s = spots[spotIndex++];
      if (maze.items.has(keyOf(s.x, s.y))) continue;
      maze.items.set(keyOf(s.x, s.y), { kind, x: s.x, y: s.y, taken: false });
      placed++;
    }
    return placed;
  };
  const keysPlaced = place('key', vault.keys);
  place('relic', vault.relics);
  place('flask', vault.flasks);
  place('chart', 1);
  place('flare', 2);
  place('pump', 1);
  // Traps on mid-route floor, announced by their marks once lit.
  const trapSpots = rngShuffle(rng, farTiles.filter((t) => !maze.items.has(keyOf(t.x, t.y))));
  trapSpots.slice(0, 4 + Math.floor(vault.depth / 60)).forEach((t, i) => {
    maze.traps.set(keyOf(t.x, t.y), { ...TRAPS[i % TRAPS.length], x: t.x, y: t.y, sprung: false });
  });
  // Wardens start far from the player but on the reachable graph.
  const wardenSpawns = rngShuffle(rng, farTiles.filter((t) => t.d > exitDist * 0.55)).slice(0, vault.wardens);
  maze.start = start;
  maze.exit = exit;
  maze.exitDist = exitDist;
  maze.keysPlaced = keysPlaced;
  maze.wardenSpawns = wardenSpawns;
  maze.solvable = bfsPath(maze, start.x, start.y, exit.x, exit.y) !== null;
  return maze;
}
