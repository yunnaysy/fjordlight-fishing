// Screen geometry shared by every drawing and gameplay module (logical 1280 x 720 canvas).
export const W = 1280;
export const H = 720;
export const HORIZON = 286;      // where the far shore meets the fjord
export const SURFACE = 352;      // the near waterline: below it the cutaway shows the deep
export const PX_PER_M = 6;       // underwater depth scale
export const ROD_BASE = { x: 232, y: 300 };
export const HOOK_POINT = { x: 300, y: SURFACE + 10 };
export const HOOKED_SCALE = 2.2;       // a hooked fish is drawn larger than a swimming one

export const depthToY = (m) => SURFACE + m * PX_PER_M;
export const yToDepth = (y) => Math.max(0, (y - SURFACE) / PX_PER_M);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;

export const FONT_UI = '"Inter", "Helvetica Neue", "Segoe UI", Arial, sans-serif';
export const FONT_TITLE = '"Fraunces", "Playfair Display", Georgia, "Times New Roman", serif';
