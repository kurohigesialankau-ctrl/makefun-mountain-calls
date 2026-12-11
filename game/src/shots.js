// The screenshot scenes behind ?shot=cover|encounter|return|end. Each one plays the real
// rules forward from a fresh world: a breadth-first walk to a tile, bumping a creature
// to open a fight, picking up gear, crossing the bridge. Nothing is posed by hand, so
// the frame is what a short game really looks like and the same seed always gives the
// same frame.
//
// Two things the walker must respect: a creature moves every turn, so its position is
// read live on every step, never cached; and a creature in the way is not a wall, it is
// a fight - the walker walks straight at it and strikes until the way is clear, the way
// a player would.
import { GRID } from './config.js';
import { PHASE_ENCOUNTER, PHASE_OVER, PHASE_WON } from './world.js';

const MAX_STEPS = 600;

/**
 * Breadth-first path from the player to (tx, ty); only rock, rubble and a bridgeless
 * chasm block it. The search first routes around creatures, and only walks through
 * one when no way around exists (a one-wide corridor) - the goal tile itself is
 * always reachable, so walking at a creature bumps it.
 */
function findPath(world, tx, ty, avoidEnemies = true) {
  const state = world.state;
  const start = state.player;
  if (start.x === tx && start.y === ty) return [];
  const key = (x, y) => y * GRID.cols + x;
  const search = (avoid) => {
    const came = new Map([[key(start.x, start.y), null]]);
    const queue = [[start.x, start.y]];
    while (queue.length > 0) {
      const [x, y] = queue.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || nx >= GRID.cols || ny < 0 || ny >= GRID.rows) continue;
        if (came.has(key(nx, ny)) || !world.isWalkable(nx, ny)) continue;
        const onCreature = state.enemies.some((e) => e.x === nx && e.y === ny);
        if (avoid && onCreature && !(nx === tx && ny === ty)) continue;
        came.set(key(nx, ny), [x, y]);
        if (nx === tx && ny === ty) {
          const path = [];
          let at = [nx, ny];
          while (at) {
            path.unshift(at);
            at = came.get(key(at[0], at[1]));
          }
          return path.slice(1);
        }
        queue.push([nx, ny]);
      }
    }
    return null;
  };
  const avoided = search(true);
  if (avoided === null) return search(false);
  // A short step around a creature is worth it; a long detour around a corridor
  // camper is not - walking straight at it and fighting is the shorter play.
  const straight = search(false);
  if (straight !== null && straight.length < avoided.length * 0.6) return straight;
  return avoided;
}

/** The walker's fight policy: win the fight, but stay alive to finish the walk. */
function fightChoice(state) {
  const enc = state.encounter;
  if (!enc) return 1;
  if (enc.enemy.kind === 'wolf' && state.gear.has('lantern')) return 3;
  if (state.player.hp <= 6 && state.herbs > 0) return 3;
  if (state.player.hp <= 6) return 2;
  return 1;
}

/**
 * Walk the player to (tx, ty) one real turn at a time. A creature stepped into opens
 * an encounter: with `stopOnEncounter` the walk ends there and reports 'encounter',
 * otherwise the walker strikes until the fight ends and carries on. Returns true when
 * the tile is reached, 'encounter' when a fight opened, false when the run ends or
 * the tile cannot be reached.
 */
function walkTo(world, tx, ty, budget = MAX_STEPS, stopOnEncounter = false) {
  const state = world.state;
  const recent = [];
  for (let step = 0; step < budget; step += 1) {
    if (state.phase === PHASE_OVER || state.phase === PHASE_WON) return false;
    if (state.player.x === tx && state.player.y === ty) return true;
    if (state.phase === PHASE_ENCOUNTER) {
      if (stopOnEncounter) return 'encounter';
      world.encounterChoice(fightChoice(state));
      continue;
    }
    // A creature mirroring the walker's sidesteps is a fight, not a detour: if the
    // last four steps went A-B-A-B, break the cycle by bumping the nearest creature.
    const pos = `${state.player.x},${state.player.y}`;
    recent.push(pos);
    if (recent.length > 4) recent.shift();
    if (recent.length === 4 && recent[0] === recent[2] && recent[1] === recent[3]) {
      const foe = nearestEnemy(world);
      recent.length = 0;
      if (foe && bumpInto(world, foe)) {
        if (stopOnEncounter) return 'encounter';
        continue;
      }
    }
    const path = findPath(world, tx, ty);
    if (!path || path.length === 0) return false;
    const [nx, ny] = path[0];
    world.move(nx - state.player.x, ny - state.player.y);
  }
  return state.player.x === tx && state.player.y === ty;
}

/** Walk straight at the creature `foe` (its position read live) until bumping it opens a fight. */
function bumpInto(world, foe) {
  const state = world.state;
  for (let step = 0; step < 200; step += 1) {
    if (state.phase === PHASE_ENCOUNTER) return true;
    if (state.phase === PHASE_OVER || state.phase === PHASE_WON) return false;
    const p = state.player;
    if (Math.abs(p.x - foe.x) + Math.abs(p.y - foe.y) === 1) {
      world.move(foe.x - p.x, foe.y - p.y);
      return state.phase === PHASE_ENCOUNTER;
    }
    const result = walkTo(world, foe.x, foe.y, 60, true);
    if (result === 'encounter') return true;
    if (result === false && state.phase !== 'play') return false;
  }
  return false;
}

function nearestEnemy(world) {
  const state = world.state;
  let best = null;
  let bestDist = Infinity;
  for (const enemy of state.enemies) {
    const d = Math.abs(enemy.x - state.player.x) + Math.abs(enemy.y - state.player.y);
    if (d < bestDist) {
      bestDist = d;
      best = enemy;
    }
  }
  return best;
}

function regionCentre(index) {
  const col = index % 3;
  const row = Math.floor(index / 3);
  return { x: [1, 21, 41][col] + 8, y: [1, 10, 19][row] + 4 };
}

/**
 * Set `world` to the named scene and return it; the renderer paints from the state.
 * cover: read the cairn, clue on the panel. encounter: an ordinary fight, choices open.
 * return: cross to the far side and come back through a changed region. end: fight
 * until the mountain claims you, and the outcome shows.
 */
export function stageShot(name, world) {
  const state = world.state;
  if (name === 'encounter') {
    const foe = nearestEnemy(world);
    if (foe) bumpInto(world, foe);
    return state;
  }
  if (name === 'return') {
    const rope = state.items.find((it) => it.kind === 'rope');
    if (rope) walkTo(world, rope.x, rope.y);
    // Cross the nearest bridge one tile into the far side, then come straight back.
    const bridges = [9, 29, 49];
    const px = state.player.x;
    const bx = bridges.reduce((best, x) => (Math.abs(x - px) < Math.abs(best - px) ? x : best), bridges[0]);
    walkTo(world, bx, 19);
    // Come back through the middle row: re-entering a visited region changes the pass.
    const home = regionCentre(1);
    walkTo(world, home.x, home.y);
    return state;
  }
  if (name === 'end') {
    // Fight creature after creature with plain strikes until the run ends.
    for (let round = 0; round < 40 && state.phase !== PHASE_OVER; round += 1) {
      const foe = nearestEnemy(world);
      if (!foe) break;
      if (!bumpInto(world, foe)) break;
      while (state.phase === PHASE_ENCOUNTER) world.encounterChoice(1);
      if (state.phase === PHASE_OVER) break;
      // If the fight left the player standing beside a foe, wait there and take the hits.
      while (state.phase !== PHASE_OVER && state.phase !== PHASE_WON) {
        const near = state.enemies.some((e) => Math.abs(e.x - state.player.x) + Math.abs(e.y - state.player.y) === 1);
        if (!near) break;
        world.wait();
      }
    }
    return state;
  }
  // cover (and anything else): walk to the cairn, read the clue, step on toward region 2,
  // stopping short of any creature so the cover stays a quiet map, not a fight.
  walkTo(world, state.cairn.x, state.cairn.y);
  const onward = regionCentre(1);
  for (let step = 0; step < 4; step += 1) {
    if (state.phase !== 'play') break;
    const path = findPath(world, onward.x, onward.y);
    if (!path || path.length === 0) break;
    const [nx, ny] = path[0];
    if (state.enemies.some((e) => e.x === nx && e.y === ny)) break;
    world.move(nx - state.player.x, ny - state.player.y);
  }
  return state;
}
