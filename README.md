# When the Mountain Calls: The ASCII Roguelike

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/kurohigesialankau-ctrl/makefun-mountain-calls/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/kurohigesialankau-ctrl/makefun-mountain-calls/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original desktop browser roguelike drawn in ASCII, built for the
[make.fun bounty](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890).
One adventurer (`@`) crosses a seeded mountain pass of nine connected regions, one
keyboard turn at a time.

## The game

Each seed sets exactly one quest — recover the Sunken Bell, break the Curse of the
White Peak, or drive out the Beast of the Pass. A cairn in Region 2 carries the one
true clue: it names the region that holds the goal and the gear the crossing needs.

- **Gear gates danger.** The bridge to the far side of the pass is down: only a
  **Rope** lets you cross. **Crampons** keep you from slipping on the Icefall,
  a **Lantern** lights The Dark Cut (and makes snow wolves flinch), and a
  **Ward Charm** is the only way to stand beside the cursed monolith.
- **Ordinary encounters are tactical.** Bumping a creature opens a choice: strike,
  guard and riposte, use what you carry (lantern, herb tea, a thrown stone), or
  retreat at the cost of a free hit. Fighting on ice without crampons, you can slip
  and miss outright.
- **The pass changes behind you.** Walk a region a second time and the mountain
  answers: rockfall, a new nest, spreading ice, a snowstorm — each change is written
  on screen in the panel and the log.
- **Death ends the run**, and the run reports its outcome: quest, turns, regions
  crossed, and what killed you. Finish the quest and walk home to the Trailhead to win.

## Play

Serve `game/` with any static server and open it in desktop Chrome — no network,
no build step:

```sh
node serve.ts
# open http://localhost:8080
```

Arrows / WASD move (one turn each), `1-4` choose in a fight, `Space` waits a turn,
`R` restarts the run, `N` rolls a new seed.

## Layout

- `game/src/rng.js` — seeded random (mulberry32)
- `game/src/quest.js` — the seed's one quest and its true clue
- `game/src/world.js` — the nine regions, gear, monsters, hazards, pass changes
- `game/src/combat.js` — one round of an encounter: the four tactical choices
- `game/src/render.js` — the ASCII grid, the panel, the encounter modal, the outcome
- `game/src/input.js` — keyboard turns
- `game/src/shots.js` — the four staged screenshot scenes, played by the real rules
- `game/src/main.js` — boot and the one loop
- `main.ts` — the make.fun hand-in program (Node 22, stdlib only)

## Screenshots

`shots.json` lists the four scenes; each is a real render of this game's own code in
a browser (`?shot=cover|encounter|return|end&seed=7`):

1. `1-cover.jpg` — the pass, the quest panel, the clue read from the cairn
2. `2-encounter.jpg` — an ordinary encounter with its four tactical choices
3. `3-return.jpg` — the way back through a region the pass has changed
4. `4-end.jpg` — death ends the run, and the outcome is shown

## Credits

All ASCII art is original, drawn in code for this game. No external art, no asset
packs, no libraries. Built as an entry for make.fun.
