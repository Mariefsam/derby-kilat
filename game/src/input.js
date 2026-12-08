// Derby Kilat — keyboard and mouse input. One job: turn keys and clicks into intents.
export function createInput() {
  return {
    up: false, down: false, left: false, right: false,
    sprint: false, pass: false, shoot: false, shootReleased: false,
    switchPlayer: false, restart: false, start: false,
    clickX: null, clickY: null, clickFresh: false,
    // Staging autopilot may override these fields directly; the loop reads them the same way.
    override: null,
  };
}

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
  KeyX: 'pass',
  KeyZ: 'shoot',
  Space: 'switchPlayer',
  KeyR: 'restart',
  Enter: 'start',
};

export function attachInput(input, canvas) {
  const down = (e) => {
    const field = KEYMAP[e.code];
    if (!field) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (field === 'shoot' && !input.shoot) input.shootReleased = false;
    if (field === 'switchPlayer' && !input.switchPlayer) input.switchFresh = true;
    if (field === 'pass' && !input.pass) input.passFresh = true;
    if (field === 'start' && !input.start) input.startFresh = true;
    if (field === 'restart' && !input.restart) input.restartFresh = true;
    input[field] = true;
  };
  const up = (e) => {
    const field = KEYMAP[e.code];
    if (!field) return;
    input[field] = false;
    if (field === 'shoot') input.shootReleased = true;
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.clickX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    input.clickY = ((e.clientY - rect.top) / rect.height) * canvas.height;
    input.clickFresh = true;
  });
  window.addEventListener('blur', () => {
    for (const key of Object.keys(input)) if (typeof input[key] === 'boolean') input[key] = false;
  });
}

export function moveVector(input) {
  const src = input.override || input;
  let x = 0;
  let y = 0;
  if (src.left) x -= 1;
  if (src.right) x += 1;
  if (src.up) y -= 1;
  if (src.down) y += 1;
  if (x !== 0 && y !== 0) {
    x *= Math.SQRT1_2;
    y *= Math.SQRT1_2;
  }
  return { x, y };
}
