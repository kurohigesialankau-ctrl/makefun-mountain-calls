// One round of an ordinary encounter: the player picks a tactic, the creature answers.
// Every choice changes how the fight ends, and the ground underfoot matters: on ice
// without crampons a strike can miss, and a lantern makes a snow wolf flinch.
import { ENEMIES } from './config.js';
import { rollInt } from './rng.js';

/**
 * Resolve choice 1-4 for the open encounter on `state`. `log` writes to the game's log
 * and `die` ends the run. When the fight ends (kill, flee or retreat) the encounter
 * closes and play resumes.
 */
export function resolveEncounterChoice(state, choice, random, log, die) {
  const enc = state.encounter;
  if (!enc) return;
  const foe = enc.enemy;
  const def = ENEMIES[foe.kind];
  const p = state.player;
  const onIce = state.grid[p.y][p.x] === '~';
  const slippery = onIce && !state.gear.has('crampons');

  /** The creature's answer, unless it is dead, fled or the player slipped away. */
  function counter(damage, guarded) {
    if (foe.hp <= 0) return;
    let hit = damage;
    if (guarded) hit = Math.max(1, Math.floor(hit / 2));
    p.hp -= hit;
    log(`The ${def.name} hits you. -${hit} HP${guarded ? ' (guarded)' : ''}.`);
    if (p.hp <= 0) die(`slain by the ${def.name}`);
  }

  function endFight(reason) {
    state.encounter = null;
    state.phase = 'play';
    log(reason);
  }

  function foeDies() {
    state.kills += 1;
    const index = state.enemies.indexOf(foe);
    if (index !== -1) state.enemies.splice(index, 1);
    let line = `The ${def.name} falls.`;
    if (def.drop === 'herbs' && random() < 0.5) {
      state.herbs += 1;
      line += ` It drops Herb Tea (x${state.herbs}).`;
    }
    if (state.quest.kind === 'beast' && foe.kind === 'beast' && !state.objectiveDone) {
      state.objectiveDone = true;
      line += ' The Beast is driven out! Back to the Trailhead!';
    }
    endFight(line);
  }

  if (choice === 1) {
    // Strike: 3-5 damage, but on slick ice without crampons the blow can miss outright.
    if (slippery && random() < 0.25) {
      log('You slip on the ice - your blade finds only air!');
      counter(def.damage, false);
      return;
    }
    const dmg = 3 + rollInt(random, 3);
    foe.hp -= dmg;
    log(`You strike the ${def.name} for ${dmg}. (${Math.max(0, foe.hp)}/${foe.maxHp} HP left)`);
    if (foe.hp <= 0) {
      foeDies();
      return;
    }
    counter(def.damage, false);
  } else if (choice === 2) {
    // Guard: take half damage this round, then riposte for 2.
    log('You set your feet and guard.');
    counter(def.damage, true);
    if (p.hp <= 0 || state.phase !== 'encounter') return;
    foe.hp -= 2;
    log(`Riposte! You catch it for 2. (${Math.max(0, foe.hp)}/${foe.maxHp} HP left)`);
    if (foe.hp <= 0) foeDies();
  } else if (choice === 3) {
    // Use what you carry: the lantern against a wolf, herb tea to heal, else a thrown stone.
    if (foe.kind === 'wolf' && state.gear.has('lantern')) {
      foe.hp -= 4;
      log(`You raise the lantern - the Snow Wolf flinches from the light! -4 HP.`);
      if (foe.hp <= 0) {
        foeDies();
        return;
      }
      // The wolf backs off two tiles and the fight breaks off.
      const dx = Math.sign(foe.x - p.x);
      const dy = Math.sign(foe.y - p.y);
      for (let step = 0; step < 2; step += 1) {
        const nx = foe.x + dx;
        const ny = foe.y + dy;
        if (state.grid[ny] && state.grid[ny][nx] !== '#') {
          foe.x = nx;
          foe.y = ny;
        }
      }
      endFight('The wolf backs off into the dark. The way is clear.');
    } else if (state.herbs > 0) {
      state.herbs -= 1;
      p.hp = Math.min(p.maxHp, p.hp + 5);
      log(`You drink Herb Tea. +5 HP (${p.hp}/${p.maxHp}). Herbs left: ${state.herbs}.`);
      counter(def.damage, false);
    } else {
      foe.hp -= 1;
      log('No herbs, no lantern trick - you throw a stone. -1 HP. The creature steps back.');
      if (foe.hp <= 0) {
        foeDies();
        return;
      }
      endFight('You slip past while it shakes off the stone.');
    }
  } else if (choice === 4) {
    // Retreat: step back to where you came from; the creature gets a free hit.
    const back = state.prevTile;
    if (back) {
      p.x = back.x;
      p.y = back.y;
    }
    log('You retreat a step.');
    counter(def.damage, false);
    if (state.phase === 'encounter') endFight('You break away from the fight.');
  }
}
