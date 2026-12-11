// Boot and the one loop: the game is turn-based, so the loop polls the input queue
// every frame and applies at most one step, one choice or one wait per frame, then
// paints. Death and victory freeze play until R or N starts a new mountain.
//
// ?seed=N fixes the pass. ?shot=cover|encounter|return|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for
// a screenshot.
import { createRandom } from './rng.js';
import { createWorld, PHASE_ENCOUNTER, PHASE_OVER, PHASE_WON } from './world.js';
import { ACTION_NEW_SEED, ACTION_RESTART, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
let world = createWorld(createRandom(seed), seed);
const renderer = createRenderer(canvas);

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, world);
  // Paint on every frame, not just twice: a late viewport resize clears the canvas
  // (setting canvas.width resets it), and a shot that only paints twice can be left
  // blank by one. The scene itself never changes, so repainting it is free.
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene);
    painted += 1;
    if (painted === 2) window.__shotReady = true;
    requestAnimationFrame(paint);
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput();
  let lastPhase = world.state.phase;
  announce(`When the Mountain Calls. ${world.state.questText}. Move with arrow keys or WASD.`);

  function restart(newSeed) {
    const next = newSeed ? Math.floor(Math.random() * 4294967296) : seed;
    world = createWorld(createRandom(next), next);
    lastPhase = world.state.phase;
    announce(`A new mountain. Seed ${next}. ${world.state.questText}.`);
  }

  function frame() {
    requestAnimationFrame(frame);
    const actions = input.takeActions();
    if (actions & ACTION_RESTART) restart(false);
    else if (actions & ACTION_NEW_SEED) restart(true);

    const phase = world.state.phase;
    if (phase === PHASE_ENCOUNTER) {
      const choice = input.takeChoice();
      if (choice !== 0) world.encounterChoice(choice);
    } else if (phase !== PHASE_OVER && phase !== PHASE_WON) {
      const move = input.takeMove();
      if (move) world.move(move[0], move[1]);
      else if (input.takeWait()) world.wait();
    }

    if (world.state.phase !== lastPhase) {
      lastPhase = world.state.phase;
      if (lastPhase === PHASE_OVER) announce(`Dead. ${world.state.outcome}`);
      else if (lastPhase === PHASE_WON) announce(`Victory. ${world.state.outcome}`);
      else if (lastPhase === PHASE_ENCOUNTER) announce('An encounter. Choose 1 to 4.');
    }
    renderer.draw(world.state);
  }

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
