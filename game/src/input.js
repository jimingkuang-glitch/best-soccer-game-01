// Kickoff Valley — keyboard and mouse input. One job: turn keys and clicks into intents.
export const ACTIONS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  pass: ['Space'],
  shoot: ['KeyJ'],
  tackle: ['KeyK'],
  switchPlayer: ['KeyQ'],
  confirm: ['Enter'],
};

export function createInput() {
  return {
    keys: new Set(),
    // Edge-triggered actions, consumed once by the game loop.
    pressed: new Set(),
    mouse: { x: 640, y: 360, moved: false },
    click: null,          // { x, y } in canvas pixels, consumed once
    rightClick: null,
  };
}

export function attachInput(input, canvas, onConfirm) {
  const toCanvas = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (!e.repeat) {
      input.keys.add(e.code);
      input.pressed.add(e.code);
      if (ACTIONS.confirm.includes(e.code)) onConfirm();
    }
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  window.addEventListener('blur', () => input.keys.clear());
  canvas.addEventListener('mousemove', (e) => {
    input.mouse = { ...toCanvas(e), moved: true };
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) input.click = toCanvas(e);
    if (e.button === 2) input.rightClick = toCanvas(e);
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

/** True while any of the codes in `list` is held. */
function held(input, list) {
  return list.some((c) => input.keys.has(c));
}

/** True if any of the codes in `list` was pressed since the last poll. */
function hit(input, list) {
  return list.some((c) => input.pressed.has(c));
}

/** Read the frame's input and clear the edge-triggered state. */
export function pollInput(input) {
  const moveX = (held(input, ACTIONS.right) ? 1 : 0) - (held(input, ACTIONS.left) ? 1 : 0);
  const moveY = (held(input, ACTIONS.down) ? 1 : 0) - (held(input, ACTIONS.up) ? 1 : 0);
  const frame = {
    moveX, moveY,
    sprint: held(input, ACTIONS.sprint),
    pass: hit(input, ACTIONS.pass),
    shoot: hit(input, ACTIONS.shoot),
    tackle: hit(input, ACTIONS.tackle),
    switchPlayer: hit(input, ACTIONS.switchPlayer),
    click: input.click,
    rightClick: input.rightClick,
    mouse: input.mouse,
  };
  input.pressed.clear();
  input.click = null;
  input.rightClick = null;
  return frame;
}
