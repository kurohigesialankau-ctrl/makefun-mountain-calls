// Every tuning number, name and colour in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends on the
// screen size. The map is a 60x30 ASCII grid; the panel on the right always shows the
// seed, the region, the quest, the clue and the gear.
export const FIELD = { width: 1280, height: 720 };

/** Map grid, in characters. */
export const GRID = { cols: 60, rows: 30, cellW: 16, cellH: 20, x: 8, y: 40 };
/** Side panel, in pixels. */
export const PANEL = { x: 976, width: 296, y: 40, height: 608 };

/** Nine regions in a 3x3 layout; each is a room of 17x8 cells inside the grid. */
export const REGION_W = 17;
export const REGION_H = 8;
export const REGION_X = [1, 21, 41];
export const REGION_Y = [1, 10, 19];
export const REGION_NAMES = [
  'Trailhead', 'Pine Shelf', 'Goat Track',
  'Icefall', 'Old Shrine', 'Wolf Den',
  'Bell Hollow', 'The Dark Cut', 'Summit Approach',
];

/** Terrain glyphs. */
export const T = {
  ROCK: '#', FLOOR: '.', SCREE: ',', ICE: '~', CHASM: '=', BRIDGE: '=',
  RUBBLE: '%', SNOW: '*', CURSED: 'x', WALL: '#',
};

/** The corridor the chasm bridge sits on: between region 5 and region 6 (0-based 4 -> 5). */
export const CHASM_FROM = 4;
export const CHASM_TO = 5;
/** The region that is dark without a lantern (0-based 7, "The Dark Cut"). */
export const DARK_REGION = 7;
/** The region whose floor is ice (0-based 3, "Icefall"). */
export const ICE_REGION = 3;

export const PLAYER = { maxHp: 12, baseDamage: [3, 5] };

/** Gear: id, glyph on the map, short name, panel name, what it gates. */
export const GEAR = {
  rope: { glyph: 'R', name: 'Rope', gates: 'Cross the chasm bridge (regions 5-6)' },
  lantern: { glyph: 'L', name: 'Lantern', gates: 'See in The Dark Cut (region 8); wolves flinch' },
  crampons: { glyph: 'C', name: 'Crampons', gates: 'Walk the Icefall (region 4) without slipping' },
  ward: { glyph: 'W', name: 'Ward Charm', gates: 'Break the curse at the monolith' },
  herbs: { glyph: '+', name: 'Herb Tea', gates: 'Drink in a fight to heal 5 HP' },
};

/** Enemy kinds: glyph, name, hp, damage, how it moves, what it drops. */
export const ENEMIES = {
  imp: { glyph: 'g', name: 'Crag Imp', hp: 6, damage: 2, range: 6, drop: 'herbs' },
  wolf: { glyph: 'w', name: 'Snow Wolf', hp: 8, damage: 3, range: 7, drop: null },
  sentinel: { glyph: 's', name: 'Stone Sentinel', hp: 12, damage: 2, range: 5, drop: 'herbs' },
  beast: { glyph: 'B', name: 'The Beast of the Pass', hp: 20, damage: 4, range: 8, drop: null },
};

/** Quest kinds, one per seed. */
export const QUESTS = {
  relic: { verb: 'Recover', target: 'the Sunken Bell', glyph: '&', goal: 'relic' },
  curse: { verb: 'Break', target: 'the Curse of the White Peak', glyph: 'T', goal: 'curse' },
  beast: { verb: 'Drive out', target: 'the Beast of the Pass', glyph: 'B', goal: 'beast' },
};

export const PALETTE = {
  backdrop: '#0d1117',
  title: '#e8c15a',
  text: '#e6e1d3',
  muted: '#9aa3ad',
  dim: '#5c6672',
  panel: '#161d27',
  panelLine: '#2a3442',
  player: '#ffd23f',
  floor: '#c9c2ae',
  scree: '#8a7f63',
  ice: '#7fd4e6',
  chasm: '#e5534b',
  rock: '#4a5568',
  rubble: '#7a6a4f',
  snow: '#dfe9f2',
  cursed: '#b678e6',
  gear: '#f2a541',
  quest: '#7ee787',
  enemy: '#ff7b72',
  beast: '#ff9e64',
  hp: '#ff7b72',
  hpGood: '#7ee787',
  clue: '#a5d6ff',
  change: '#ffa657',
};

export const FONT = '"DejaVu Sans Mono", "Liberation Mono", Menlo, monospace';
export const BEST_KEY = 'mountain-calls.best';
