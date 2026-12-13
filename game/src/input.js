// Keyboard and mouse, mapped to the 1280 x 720 logical canvas, with per-frame press and release edges.
import { W, H } from './layout.js';

export function createInput(canvas) {
  const input = { mx: 700, my: 470, down: false, pressed: false, released: false, click: null, keys: {}, typed: [], reelHome: false };
  let mouseDown = false, spaceDown = false;
  const sync = () => { const was = input.down; input.down = mouseDown || spaceDown; if (input.down && !was) input.pressed = true; if (!input.down && was) input.released = true; };
  const toLogical = (e) => { const r = canvas.getBoundingClientRect(); input.mx = ((e.clientX - r.left) / r.width) * W; input.my = ((e.clientY - r.top) / r.height) * H; };
  canvas.addEventListener('mousemove', toLogical);
  canvas.addEventListener('mousedown', (e) => { toLogical(e); mouseDown = true; input.click = { x: input.mx, y: input.my }; sync(); });
  window.addEventListener('mouseup', () => { mouseDown = false; sync(); });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); if (!spaceDown) { spaceDown = true; sync(); } }
    if (!input.keys[e.code]) input.typed.push(e.code);
    input.keys[e.code] = true;
  });
  window.addEventListener('keyup', (e) => { if (e.code === 'Space') { spaceDown = false; sync(); } input.keys[e.code] = false; });
  input.endFrame = () => { input.pressed = false; input.released = false; input.click = null; input.typed = []; input.reelHome = false; };
  return input;
}
