// Pointer (mouse, pen and touch) and keyboard, mapped to the 1280 x 720 logical canvas.
// A pointer press that lands on a registered control is routed to that control only: it never
// becomes a world cast or strike. Aim follows the pointer in the water, not a button press.
import { W, H, SURFACE } from './layout.js';

export function createInput(canvas, getButtons = () => []) {
  const input = {
    mx: 700, my: 470, aimX: 700, aimY: 470,
    down: false, pressed: false, released: false, click: null,
    keys: {}, typed: [], reelHome: false, steer: 0,
    uiHit: null, action: null, pointerId: null,
  };
  let worldHeld = false, primaryHeld = false, spaceDown = false;

  const sync = () => {
    const was = input.down;
    input.down = worldHeld || primaryHeld || spaceDown;
    if (input.down && !was) input.pressed = true;
    if (!input.down && was) input.released = true;
  };
  const toLogical = (e) => {
    const r = canvas.getBoundingClientRect();
    input.mx = ((e.clientX - r.left) / r.width) * W;
    input.my = ((e.clientY - r.top) / r.height) * H;
  };
  const inWater = (x, y) => y >= SURFACE + 8 && y <= H;
  const trackAim = (x, y) => { if (inWater(x, y)) { input.aimX = x; input.aimY = y; } };
  const pick = (x, y) => {
    const list = getButtons() || [];
    for (let i = list.length - 1; i >= 0; i--) {
      const b = list[i];
      if (b.enabled !== false && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
    }
    return null;
  };

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    canvas.setPointerCapture?.(e.pointerId);
    toLogical(e);
    input.pointerId = e.pointerId;
    input.click = { x: input.mx, y: input.my };
    const b = pick(input.mx, input.my);
    if (b) {
      input.uiHit = b.id;
      if (b.id === 'primary') { primaryHeld = true; input.action = 'primary'; }
      else if (b.id === 'steerL') input.steer = -1;
      else if (b.id === 'steerR') input.steer = 1;
    } else {
      worldHeld = true;
      trackAim(input.mx, input.my);
    }
    sync();
  });

  canvas.addEventListener('pointermove', (e) => {
    toLogical(e);
    if (input.pointerId === null || e.pointerId === input.pointerId) {
      if (!input.uiHit) trackAim(input.mx, input.my);
    }
  });

  const endPointer = (e) => {
    if (input.pointerId !== null && e.pointerId !== undefined && e.pointerId !== input.pointerId) return;
    if (input.uiHit === 'primary') { primaryHeld = false; input.action = null; }
    if (input.uiHit === 'steerL' || input.uiHit === 'steerR') input.steer = 0;
    if (!input.uiHit) worldHeld = false;
    input.uiHit = null;
    input.pointerId = null;
    sync();
  };
  window.addEventListener('pointerup', endPointer);
  window.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); if (!spaceDown) { spaceDown = true; sync(); } }
    if (!input.keys[e.code]) input.typed.push(e.code);
    input.keys[e.code] = true;
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') { spaceDown = false; sync(); }
    input.keys[e.code] = false;
  });

  input.endFrame = () => {
    input.pressed = false; input.released = false; input.click = null;
    input.typed = []; input.reelHome = false;
  };
  return input;
}
