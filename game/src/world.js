// The mountain pass: nine connected regions, the seeded quest, the gear, the monsters
// and the way the pass changes behind you. No drawing and no browser in here: the world
// holds the grid and the rules, and answers what happened as events the caller reacts to.
// One keyboard press is one turn; monsters move once per turn.
import {
  CHASM_FROM, CHASM_TO, DARK_REGION, ENEMIES, GEAR, GRID, ICE_REGION,
  REGION_H, REGION_NAMES, REGION_W, REGION_X, REGION_Y, T,
} from './config.js';
import { chooseQuest, buildClue, questLine } from './quest.js';
import { resolveEncounterChoice } from './combat.js';
import { rollInt, rollPick } from './rng.js';

export const PHASE_PLAY = 'play';
export const PHASE_ENCOUNTER = 'encounter';
export const PHASE_OVER = 'over';
export const PHASE_WON = 'won';

/** The change the pass can show when you walk a region a second time. */
const CHANGE_KINDS = ['rockfall', 'nest', 'ice', 'storm'];

function regionRect(index) {
  const col = index % 3;
  const row = Math.floor(index / 3);
  return { x: REGION_X[col], y: REGION_Y[row], w: REGION_W, h: REGION_H };
}

function regionCentre(index) {
  const r = regionRect(index);
  return { x: r.x + Math.floor(r.w / 2), y: r.y + Math.floor(r.h / 2) };
}

export function regionOf(x, y) {
  for (let index = 0; index < 9; index += 1) {
    const r = regionRect(index);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return index;
  }
  return -1;
}

export function createWorld(random, seed) {
  const quest = chooseQuest(random);
  const grid = [];
  for (let y = 0; y < GRID.rows; y += 1) grid.push(new Array(GRID.cols).fill(T.ROCK));

  const regions = REGION_NAMES.map((name, index) => ({
    index, name, visited: false, changed: false, storm: false,
  }));

  // Carve the nine rooms.
  for (let index = 0; index < 9; index += 1) {
    const r = regionRect(index);
    for (let y = r.y; y < r.y + r.h; y += 1) {
      for (let x = r.x; x < r.x + r.w; x += 1) grid[y][x] = T.FLOOR;
    }
  }

  // Carve L-shaped corridors between neighbouring regions (the full 3x3 grid graph).
  function carveCorridor(a, b) {
    const ca = regionCentre(a);
    const cb = regionCentre(b);
    let x = ca.x;
    let y = ca.y;
    while (x !== cb.x) {
      grid[y][x] = T.FLOOR;
      x += Math.sign(cb.x - x);
    }
    while (y !== cb.y) {
      grid[y][x] = T.FLOOR;
      y += Math.sign(cb.y - y);
    }
    grid[y][x] = T.FLOOR;
  }
  for (let index = 0; index < 9; index += 1) {
    if (index % 3 < 2) carveCorridor(index, index + 1);
    if (index < 6) carveCorridor(index, index + 3);
  }

  // The chasm: the three crossings from the middle row to the bottom row are bridges
  // that only a rope lets you cross. The bottom row is the far side of the pass.
  for (let col = 0; col < 3; col += 1) {
    const c = regionCentre(col + 3);
    grid[REGION_Y[2] - 1][c.x] = T.BRIDGE;
  }
  void CHASM_FROM;
  void CHASM_TO;

  // Floor variety: scree everywhere, snow in the top row, ice across the Icefall.
  for (let index = 0; index < 9; index += 1) {
    const r = regionRect(index);
    for (let y = r.y; y < r.y + r.h; y += 1) {
      for (let x = r.x; x < r.x + r.w; x += 1) {
        if (grid[y][x] !== T.FLOOR) continue;
        const roll = random();
        if (index === ICE_REGION) {
          if (roll < 0.55) grid[y][x] = T.ICE;
        } else if (roll < 0.08) grid[y][x] = T.SCREE;
        else if (index < 3 && roll < 0.13) grid[y][x] = T.SNOW;
      }
    }
  }

  // A random empty floor tile inside a region.
  function freeTile(index, tries = 60) {
    const r = regionRect(index);
    for (let attempt = 0; attempt < tries; attempt += 1) {
      const x = r.x + 1 + rollInt(random, r.w - 2);
      const y = r.y + 1 + rollInt(random, r.h - 2);
      if (grid[y][x] === T.FLOOR || grid[y][x] === T.SCREE) return { x, y };
    }
    const c = regionCentre(index);
    return { x: c.x, y: c.y };
  }

  // The cairn in region 2 carries the true clue.
  const cairn = freeTile(1);
  const clueText = buildClue(quest, REGION_NAMES[quest.targetRegion]);

  // The quest's goal in the target region.
  const goalSpot = freeTile(quest.targetRegion);
  const goal = { kind: quest.goal, x: goalSpot.x, y: goalSpot.y, glyph: quest.glyph };
  if (quest.kind === 'curse') {
    // Cursed ground rings the monolith.
    for (let attempt = 0; attempt < 9; attempt += 1) {
      const x = goal.x + rollInt(random, 5) - 2;
      const y = goal.y + rollInt(random, 5) - 2;
      if (x >= 0 && x < GRID.cols && y >= 0 && y < GRID.rows && grid[y][x] === T.FLOOR) grid[y][x] = T.CURSED;
    }
  }

  // Gear, placed so each piece is found before the danger it gates.
  const items = [];
  function placeGear(kind, regionChoices) {
    const spot = freeTile(rollPick(random, regionChoices));
    items.push({ kind, x: spot.x, y: spot.y, glyph: GEAR[kind].glyph });
  }
  placeGear('rope', [1, 2]);
  placeGear('lantern', [3, 4]);
  placeGear('crampons', [1, 2, 4]);
  if (quest.kind === 'curse') placeGear('ward', [4, 5]);
  placeGear('herbs', [1, 3, 4]);
  placeGear('herbs', [2, 5, 6]);
  placeGear('herbs', [4, 6, 7]);

  // Monsters: one or two per region, tougher deeper in; the Beast dens in the target.
  const enemies = [];
  function placeEnemy(kind, region, count) {
    for (let n = 0; n < count; n += 1) {
      const spot = freeTile(region);
      const def = ENEMIES[kind];
      enemies.push({ kind, x: spot.x, y: spot.y, hp: def.hp, maxHp: def.hp, region });
    }
  }
  placeEnemy('imp', 1, 1);
  placeEnemy('imp', 2, 1);
  placeEnemy('wolf', 3, 1);
  placeEnemy('imp', 3, 1);
  placeEnemy('wolf', 4, 1);
  placeEnemy('wolf', 5, 1);
  placeEnemy('sentinel', 5, 1);
  placeEnemy('sentinel', 6, 1);
  placeEnemy('sentinel', 7, 1);
  placeEnemy('sentinel', 8, 1);
  if (quest.kind === 'beast') {
    const def = ENEMIES.beast;
    enemies.push({ kind: 'beast', x: goal.x, y: goal.y, hp: def.hp, maxHp: def.hp, region: quest.targetRegion });
  } else {
    placeEnemy('wolf', quest.targetRegion, 1);
  }

  const start = regionCentre(0);
  const state = {
    seed,
    grid,
    regions,
    quest,
    questText: questLine(quest),
    clueText,
    clueFound: false,
    cairn,
    goal,
    items,
    enemies,
    player: { x: start.x, y: start.y, hp: 12, maxHp: 12 },
    gear: new Set(),
    herbs: 0,
    turns: 0,
    region: 0,
    phase: PHASE_PLAY,
    encounter: null,
    prevTile: null,
    objectiveDone: false,
    changes: [],
    log: [`The mountain calls. ${questLine(quest)}.`],
    outcome: '',
    deathCause: '',
    kills: 0,
    darkRegion: DARK_REGION,
    iceRegion: ICE_REGION,
  };
  regions[0].visited = true;

  function log(message) {
    state.log.push(message);
    if (state.log.length > 40) state.log.shift();
  }

  function hasGear(kind) {
    return state.gear.has(kind);
  }

  function tileAt(x, y) {
    if (x < 0 || x >= GRID.cols || y < 0 || y >= GRID.rows) return T.ROCK;
    return grid[y][x];
  }

  function isWalkable(x, y) {
    const tile = tileAt(x, y);
    if (tile === T.ROCK || tile === T.RUBBLE) return false;
    if (tile === T.BRIDGE) return hasGear('rope');
    if (x === goal.x && y === goal.y && quest.kind === 'curse') return false;
    return true;
  }

  function enemyAt(x, y) {
    return state.enemies.find((e) => e.x === x && e.y === y) ?? null;
  }

  function die(cause) {
    state.phase = PHASE_OVER;
    state.deathCause = cause;
    const causeSentence = cause.charAt(0).toUpperCase() + cause.slice(1);
    state.outcome = `${causeSentence}. ` +
      `Quest unfinished: ${state.questText.toLowerCase()}. ` +
      `${state.turns} turns, ${regions.filter((r) => r.visited).length}/9 regions crossed.`;
    log(`You die. ${cause}.`);
  }

  function win() {
    state.phase = PHASE_WON;
    state.outcome = `${state.questText}, done in ${state.turns} turns. ` +
      `You walk out of the mountains alive, ${state.kills} foe${state.kills === 1 ? '' : 's'} beaten, ` +
      `and the trailhead fires are lit behind you.`;
    log('You made it home. The quest is done.');
  }

  /** The pass changes when you walk a region a second time: rockfall, a new nest, spreading ice, a storm. */
  function applyReturnChange(index) {
    const region = regions[index];
    if (region.changed) return;
    region.changed = true;
    const kind = rollPick(random, CHANGE_KINDS);
    const r = regionRect(index);
    if (kind === 'rockfall') {
      let placed = 0;
      for (let attempt = 0; attempt < 24 && placed < 4; attempt += 1) {
        const x = r.x + 1 + rollInt(random, r.w - 2);
        const y = r.y + 1 + rollInt(random, r.h - 2);
        if (grid[y][x] === T.FLOOR || grid[y][x] === T.SCREE) {
          grid[y][x] = T.RUBBLE;
          placed += 1;
        }
      }
      const spot = freeTile(index);
      const def = ENEMIES.imp;
      enemies.push({ kind: 'imp', x: spot.x, y: spot.y, hp: def.hp, maxHp: def.hp, region: index });
      const text = `Rockfall litters ${region.name} - a crag imp nests in the rubble.`;
      state.changes.push(text);
      log(`PASS CHANGED: ${text}`);
    } else if (kind === 'nest') {
      placeEnemy(random() < 0.5 ? 'wolf' : 'imp', index, 2);
      const text = `A new nest in ${region.name} - two more creatures prowl it.`;
      state.changes.push(text);
      log(`PASS CHANGED: ${text}`);
    } else if (kind === 'ice') {
      let placed = 0;
      for (let attempt = 0; attempt < 24 && placed < 5; attempt += 1) {
        const x = r.x + 1 + rollInt(random, r.w - 2);
        const y = r.y + 1 + rollInt(random, r.h - 2);
        if (grid[y][x] === T.FLOOR || grid[y][x] === T.SCREE) {
          grid[y][x] = T.ICE;
          placed += 1;
        }
      }
      const text = `Ice spreads across ${region.name} - the floor is treacherous now.`;
      state.changes.push(text);
      log(`PASS CHANGED: ${text}`);
    } else {
      region.storm = true;
      const text = `A snowstorm closes over ${region.name} - you can barely see ahead.`;
      state.changes.push(text);
      log(`PASS CHANGED: ${text}`);
    }
  }

  function checkRegion() {
    const index = regionOf(state.player.x, state.player.y);
    if (index === -1) return;
    if (index !== state.region) {
      const region = regions[index];
      if (region.visited) applyReturnChange(index);
      else {
        region.visited = true;
        log(`You enter ${region.name} (Region ${index + 1}/9).`);
      }
      state.region = index;
    }
  }

  function stepOnTile() {
    const p = state.player;
    const tile = tileAt(p.x, p.y);
    // Pick up gear lying here.
    const itemIndex = state.items.findIndex((it) => it.x === p.x && it.y === p.y);
    if (itemIndex !== -1) {
      const item = state.items[itemIndex];
      state.items.splice(itemIndex, 1);
      if (item.kind === 'herbs') {
        state.herbs += 1;
        log(`Picked up Herb Tea (x${state.herbs}). Drink it in a fight with [3].`);
      } else {
        state.gear.add(item.kind);
        log(`Picked up the ${GEAR[item.kind].name}. ${GEAR[item.kind].gates}.`);
      }
    }
    // The cairn: the true clue.
    if (p.x === cairn.x && p.y === cairn.y && !state.clueFound) {
      state.clueFound = true;
      log(`You read the cairn. CLUE: ${clueText}`);
    }
    // The relic, lying in the open.
    if (quest.kind === 'relic' && p.x === goal.x && p.y === goal.y && !state.objectiveDone) {
      state.objectiveDone = true;
      log('You lift the Sunken Bell from the snow. Now get back to the Trailhead!');
    }
    // The monolith: standing beside it with the ward breaks the curse.
    if (quest.kind === 'curse' && !state.objectiveDone) {
      const near = Math.abs(p.x - goal.x) + Math.abs(p.y - goal.y) === 1;
      if (near) {
        if (hasGear('ward')) {
          state.objectiveDone = true;
          log('You raise the Ward Charm - the monolith cracks, and the curse lifts like fog. Back to the Trailhead!');
        } else {
          state.player.hp -= 2;
          log('The monolith hums with cold. It burns: -2 HP. You need a WARD CHARM.');
          if (state.player.hp <= 0) {
            die('the curse took you at the monolith');
            return;
          }
        }
      }
    }
    // Ice underfoot without crampons: a slip can cost blood.
    if (tile === T.ICE && !hasGear('crampons') && random() < 0.25) {
      state.player.hp -= 1;
      log('You slip on the ice. -1 HP.');
      if (state.player.hp <= 0) die('a slip on the ice, alone in the cold');
    }
    // Cursed ground without the ward.
    if (tile === T.CURSED && quest.kind === 'curse' && !hasGear('ward') && !state.objectiveDone) {
      state.player.hp -= 1;
      log('The cursed ground bites. -1 HP.');
      if (state.player.hp <= 0) die('the cursed ground drank you dry');
    }
    // Home again with the quest done: the run is won.
    if (state.objectiveDone && state.region === 0) win();
  }

  /** Each enemy in range takes one step toward you; one beside you attacks. */
  function moveEnemies() {
    for (const enemy of state.enemies) {
      const dx = state.player.x - enemy.x;
      const dy = state.player.y - enemy.y;
      const dist = Math.abs(dx) + Math.abs(dy);
      if (dist > ENEMIES[enemy.kind].range) continue;
      if (dist === 1) {
        const dmg = ENEMIES[enemy.kind].damage;
        state.player.hp -= dmg;
        log(`The ${ENEMIES[enemy.kind].name} hits you. -${dmg} HP.`);
        if (state.player.hp <= 0) {
          die(`slain by the ${ENEMIES[enemy.kind].name}`);
          return;
        }
        continue;
      }
      // One greedy step closer, never onto rock, a bridge without rope, or another creature.
      const steps = [];
      if (Math.abs(dx) >= Math.abs(dy)) {
        steps.push([Math.sign(dx), 0], [0, Math.sign(dy)]);
      } else {
        steps.push([0, Math.sign(dy)], [Math.sign(dx), 0]);
      }
      for (const [sx, sy] of steps) {
        const nx = enemy.x + sx;
        const ny = enemy.y + sy;
        if (!isWalkable(nx, ny)) continue;
        if (enemyAt(nx, ny)) continue;
        if (nx === state.player.x && ny === state.player.y) continue;
        enemy.x = nx;
        enemy.y = ny;
        enemy.region = regionOf(nx, ny);
        break;
      }
    }
  }

  /**
   * One keyboard turn: step in (dx, dy). Bumping a creature opens an encounter instead of
   * moving; bumping rock or a bridgeless chasm costs no turn. Returns true when a turn passed.
   */
  function move(dx, dy) {
    if (state.phase !== PHASE_PLAY) return false;
    const p = state.player;
    const nx = p.x + dx;
    const ny = p.y + dy;
    const tile = tileAt(nx, ny);
    if (tile === T.ROCK || tile === T.RUBBLE) {
      log('Solid rock. No way through.');
      return false;
    }
    if (tile === T.BRIDGE && !hasGear('rope')) {
      log('The bridge is down - a gap of black air. You need a ROPE to cross.');
      return false;
    }
    if (nx === goal.x && ny === goal.y && quest.kind === 'curse') {
      log('The monolith blocks the way. Stand beside it - with a Ward Charm - to break the curse.');
      return false;
    }
    const foe = enemyAt(nx, ny);
    if (foe) {
      state.prevTile = { x: p.x, y: p.y };
      state.encounter = { enemy: foe, guarded: false, round: 1 };
      state.phase = PHASE_ENCOUNTER;
      log(`A ${ENEMIES[foe.kind].name} bars the way! Choose: [1] Strike [2] Guard [3] Use item [4] Retreat`);
      return false;
    }
    p.x = nx;
    p.y = ny;
    state.turns += 1;
    checkRegion();
    stepOnTile();
    if (state.phase === PHASE_PLAY) moveEnemies();
    return true;
  }

  /** Resolve one encounter choice (keys 1-4); see combat.js for the tactics. */
  function encounterChoice(choice) {
    if (state.phase !== PHASE_ENCOUNTER || !state.encounter) return;
    resolveEncounterChoice(state, choice, random, log, die);
    if (state.phase === PHASE_ENCOUNTER) state.encounter.round += 1;
  }

  /** Wait one turn in place: the ground still bites and the creatures still come. */
  function wait() {
    if (state.phase !== PHASE_PLAY) return false;
    state.turns += 1;
    stepOnTile();
    if (state.phase === PHASE_PLAY) moveEnemies();
    return true;
  }

  function newRun(newSeed) {
    // A fresh pass from a new seed is a fresh world; the caller rebuilds instead.
    void newSeed;
  }

  return {
    state, move, encounterChoice, wait, newRun,
    tileAt, isWalkable, regionOf, hasGear,
    log,
  };
}
