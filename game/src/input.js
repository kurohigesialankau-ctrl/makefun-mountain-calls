// Keyboard input for a turn-based roguelike. Arrow keys and WASD queue one step each
// (a held key repeats through the OS, so holding a key walks); digits 1-4 queue one
// encounter choice; R restarts the run, N rolls a new seed, Space waits one turn.
// One-shot presses are queued and taken once by the loop, so a press between two
// frames is never lost and never counted twice.
export const ACTION_RESTART = 1;
export const ACTION_NEW_SEED = 2;

const MOVES = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};
const CHOICES = { Digit1: 1, Digit2: 2, Digit3: 3, Digit4: 4, Numpad1: 1, Numpad2: 2, Numpad3: 3, Numpad4: 4 };
const WAIT = new Set(['Space', 'Period']);

export function createInput() {
  const moveQueue = [];
  let choice = 0;
  let actions = 0;
  let wait = false;

  window.addEventListener('keydown', (event) => {
    if (MOVES[event.code]) {
      moveQueue.push(MOVES[event.code]);
    } else if (CHOICES[event.code] && !event.repeat) {
      choice = CHOICES[event.code];
    } else if (event.code === 'KeyR' && !event.repeat) {
      actions |= ACTION_RESTART;
    } else if (event.code === 'KeyN' && !event.repeat) {
      actions |= ACTION_NEW_SEED;
    } else if (WAIT.has(event.code) && !event.repeat) {
      wait = true;
    } else {
      return;
    }
    event.preventDefault();
  });

  return {
    /** The next queued step, or null. */
    takeMove() {
      return moveQueue.shift() ?? null;
    },
    /** The queued encounter choice (1-4), or 0. */
    takeChoice() {
      const taken = choice;
      choice = 0;
      return taken;
    },
    /** True once when Space / . was pressed: wait one turn. */
    takeWait() {
      const taken = wait;
      wait = false;
      return taken;
    },
    /** The one-shot actions since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
