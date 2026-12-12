// trapCatalog.js — 6 named traps; each prices a route differently.
export const TRAPS = [
  { id: 'spike',  name: 'SPIKE GRATE',   mark: '^', oil: -7,  time: 0,   note: '-7% OIL' },
  { id: 'eel',    name: 'EEL NEST',      mark: '~', oil: -3,  time: 2.5, note: 'STUNNED +2.5 S' },
  { id: 'bell',   name: 'SIREN BELL',    mark: '!', oil: 0,   time: 0,   note: 'WARDENS HEARD YOU' },
  { id: 'tar',    name: 'TAR POOL',      mark: 'o', oil: -5,  time: 1.5, note: 'SLOWED -5% OIL' },
  { id: 'glass',  name: 'GLASS SHARDS',  mark: '*', oil: -4,  time: 1.0, note: '-4% OIL +1.0 S' },
  { id: 'siphon', name: 'OIL SIPHON',    mark: 'v', oil: -10, time: 0,   note: '-10% OIL' },
];
export function trapById(id) { return TRAPS.find((t) => t.id === id) || TRAPS[0]; }
