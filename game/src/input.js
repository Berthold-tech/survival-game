// Keyboard and mouse input for Emberfall. Keys are tracked as held state; presses
// (craft menu, eat, attack, pause) are queued as one-shot actions the loop consumes.
export function createInput() {
  return {
    up: false, down: false, left: false, right: false,
    attack: false, gather: false,
    pressed: new Set(), // one-shot keys, consumed by the loop
    mouseX: 0, mouseY: 0, clicked: false, clickX: 0, clickY: 0,
    anyKey: false,
  };
}

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    const dir = KEYMAP[e.code];
    if (dir) input[dir] = true;
    if (e.code === 'Space') input.attack = true;
    if (e.code === 'KeyE') input.gather = true;
    if (!e.repeat) {
      input.pressed.add(e.code);
      input.anyKey = true;
    }
  });
  window.addEventListener('keyup', (e) => {
    const dir = KEYMAP[e.code];
    if (dir) input[dir] = false;
    if (e.code === 'Space') input.attack = false;
    if (e.code === 'KeyE') input.gather = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.clickX = (e.clientX - rect.left) * (canvas.width / rect.width);
    input.clickY = (e.clientY - rect.top) * (canvas.height / rect.height);
    input.clicked = true;
  });
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = false;
    input.attack = false;
    input.gather = false;
  });
}

export function consumePress(input, code) {
  if (input.pressed.has(code)) {
    input.pressed.delete(code);
    return true;
  }
  return false;
}

export function endFrame(input) {
  input.pressed.clear();
  input.clicked = false;
}
