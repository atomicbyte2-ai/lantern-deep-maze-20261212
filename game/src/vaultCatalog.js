// vaultCatalog.js — breadth catalogue: 12 named vaults, each adding one named rule.
// Mazes that get harder for a reason: size, braid loops, flood, currents, gates,
// wardens, collapsing bridges, darkness and flooded shortcuts on a ladder.
export const VAULTS = [
  { name: 'THE FIRST SLUICE',   depth: 12,  w: 21, h: 15, rule: 'LEARN THE LIGHT',      par: 55,  flood: 110, wardens: 0, keys: 1, relics: 3, flasks: 3, braid: 0.04, dark: 1.00 },
  { name: 'THE OIL GALLERY',    depth: 28,  w: 23, h: 17, rule: 'BRAID LOOPS',          par: 70,  flood: 125, wardens: 0, keys: 1, relics: 4, flasks: 3, braid: 0.16, dark: 1.00 },
  { name: 'THE DROWNED CHOIR',  depth: 46,  w: 25, h: 17, rule: 'RISING WATER',         par: 82,  flood: 137, wardens: 1, keys: 1, relics: 4, flasks: 4, braid: 0.12, dark: 0.95 },
  { name: 'THE WEEPING STAIR',  depth: 67,  w: 27, h: 19, rule: 'ONE-WAY CURRENTS',     par: 95,  flood: 150, wardens: 1, keys: 2, relics: 5, flasks: 4, braid: 0.14, dark: 0.92 },
  { name: 'THE RUNE VAULT',     depth: 91,  w: 29, h: 19, rule: 'RUNE GATES + KEYS',    par: 108,  flood: 163, wardens: 1, keys: 3, relics: 6, flasks: 4, braid: 0.18, dark: 0.90 },
  { name: 'THE WARDEN SHAFT',   depth: 118, w: 29, h: 21, rule: 'WARDENS HUNT LIGHT',   par: 118,  flood: 173, wardens: 2, keys: 2, relics: 6, flasks: 5, braid: 0.16, dark: 0.88 },
  { name: 'THE GLASS BRIDGES',  depth: 149, w: 31, h: 21, rule: 'COLLAPSING BRIDGES',   par: 128,  flood: 183, wardens: 2, keys: 3, relics: 7, flasks: 5, braid: 0.20, dark: 0.86 },
  { name: 'THE SUNKEN MARKET',  depth: 184, w: 31, h: 23, rule: 'FLOODED SHORTCUTS',    par: 138,  flood: 193,  wardens: 2, keys: 3, relics: 7, flasks: 6, braid: 0.22, dark: 0.84 },
  { name: 'THE BLACK CISTERN',  depth: 223, w: 33, h: 23, rule: 'DARKNESS',             par: 150,  flood: 205,  wardens: 2, keys: 3, relics: 8, flasks: 6, braid: 0.20, dark: 0.62 },
  { name: 'THE EEL LABYRINTH',  depth: 266, w: 33, h: 25, rule: 'CURRENTS + WARDENS',   par: 162,  flood: 217,  wardens: 3, keys: 3, relics: 8, flasks: 7, braid: 0.24, dark: 0.80 },
  { name: 'THE LAST CHART ROOM',depth: 312, w: 35, h: 25, rule: 'EVERY RULE AT ONCE',   par: 178,  flood: 233,  wardens: 3, keys: 4, relics: 9, flasks: 7, braid: 0.26, dark: 0.74 },
  { name: 'THE LANTERN DEEP',   depth: 365, w: 37, h: 27, rule: 'THE FINAL DIVE',       par: 205,  flood: 260,  wardens: 3, keys: 4, relics: 9, flasks: 8, braid: 0.28, dark: 0.68 },
];
export const RULE_COUNT = 8; // braid, flood, currents, gates, wardens, bridges, flooded, darkness
export function totalRelics() { return VAULTS.reduce((n, v) => n + v.relics, 0); }
export function mazeSizeCount() { return new Set(VAULTS.map((v) => `${v.w}x${v.h}`)).size; }
export function vaultLabel(index) { return `VAULT ${index + 1}/${VAULTS.length}`; }
