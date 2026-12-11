// The seed's one quest: exactly one of recover a relic, break a curse or drive out a
// beast, and the one true clue that points at it. The clue is always honest: it names
// the region that holds the quest's goal and the gear the crossing needs.
import { QUESTS } from './config.js';
import { rollPick } from './rng.js';

/** The quest's goal always sits in the bottom row (regions 7-9), past the chasm. */
const TARGET_REGIONS = [6, 7, 8];

export function chooseQuest(random) {
  const kinds = ['relic', 'curse', 'beast'];
  const kind = kinds[Math.floor(random() * kinds.length)];
  const targetRegion = rollPick(random, TARGET_REGIONS);
  const def = QUESTS[kind];
  return {
    kind,
    verb: def.verb,
    target: def.target,
    glyph: def.glyph,
    goal: def.goal,
    targetRegion,
    /** The gear the clue says to bring: the rope always, then one for this quest. */
    gearHint: kind === 'curse' ? 'Ward Charm' : kind === 'beast' ? 'Herb Tea' : 'Crampons',
  };
}

/** The cairn's inscription: region number (1-9), region name, and the gear to bring. */
export function buildClue(quest, regionName) {
  const regionNo = quest.targetRegion + 1;
  if (quest.kind === 'relic') {
    return `The Sunken Bell rests in Region ${regionNo}, ${regionName}. ` +
      `The bridge past the middle row is down - bring the ROPE. ` +
      `The Icefall bites: CRAMPONS help.`;
  }
  if (quest.kind === 'curse') {
    return `The cursed monolith stands in Region ${regionNo}, ${regionName}. ` +
      `The bridge past the middle row is down - bring the ROPE. ` +
      `Only a WARD CHARM lets you stand beside it.`;
  }
  return `The Beast dens in Region ${regionNo}, ${regionName}. ` +
    `The bridge past the middle row is down - bring the ROPE. ` +
    `It hits hard - carry HERB TEA.`;
}

/** Short quest line for the panel, e.g. "Recover the Sunken Bell". */
export function questLine(quest) {
  return `${quest.verb} ${quest.target}`;
}
