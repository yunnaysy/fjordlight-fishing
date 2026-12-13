// One frame, back to front: sky and ridges, the reflected surface, the deep, wildlife, boat, tackle,
// event effects, weather and UI. The world shakes; the HUD, overlays and controls stay pin-sharp.
import { W, H, SURFACE, HOOKED_SCALE } from './layout.js';
import { drawSkyAndRidges } from './sky.js';
import { drawSkyLife, drawWaterLife } from './ambient.js';
import {
  captureAbove, drawWaterPlane, drawDeep, drawSeabed, drawWaterline,
  drawWeatherFront, drawRippleRings,
} from './water.js';
import { drawFishes } from './fishes.js';
import { drawFishIllustration } from './fish-art.js';
import { drawBoat, drawRod, drawLine, drawLure, drawSplashes } from './angler.js';
import { drawEffects } from './effects.js';
import { drawCelebration } from './celebration.js';
import { shakeOffset } from './screen-shake.js';
import { drawHud, drawCounterGlow } from './hud.js';
import { drawControls } from './controls.js';
import { drawCatchCard, drawJournal, drawShop, drawDayLedger, drawTitle, drawHelp, drawPause } from './panels.js';

function drawHookedFish(ctx, game) {
  const f = game.fight;
  if (!f) return;
  const thrash = f.thrash || 0;
  const depthT = Math.max(0, Math.min(1, (f.y - SURFACE) / (H - SURFACE)));
  drawFishIllustration(ctx, f.sp, {
    x: f.x, y: f.y, len: f.fish.len * HOOKED_SCALE, heading: f.heading,
    phase: f.phase * 1.5, thrash: thrash + 0.65,
    angle: Math.sin(f.phase) * (0.06 + thrash * 0.12) - f.heading * 0.08,
    haze: depthT * 0.35, detail: true,
  });

  ctx.save();
  for (let i = 0; i < 7; i++) {
    const k = (game.t * (0.6 + thrash) + i / 7) % 1;
    const x = f.mouthX + Math.sin(i * 3.1 + game.t * 2.6) * (5 + thrash * 8) + f.heading * 6;
    const y = f.y - k * (38 + thrash * 34);
    ctx.fillStyle = 'rgba(228,248,252,' + ((1 - k) * (0.28 + thrash * 0.35)) + ')';
    ctx.beginPath();
    ctx.arc(x, y, 1.2 + (1 - k) * 2.2 + thrash, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function renderFrame(ctx, game) {
  game.buttons = [];
  ctx.clearRect(0, 0, W, H);

  const sh = shakeOffset(game);
  ctx.save();
  ctx.translate(sh.x, sh.y);
  drawSkyAndRidges(ctx, game);
  drawSkyLife(ctx, game);
  captureAbove(ctx.canvas, ctx.canvas.width / W);

  drawWaterPlane(ctx, game);
  drawDeep(ctx, game);
  drawSeabed(ctx, game);
  drawFishes(ctx, game);
  drawHookedFish(ctx, game);
  drawWaterLife(ctx, game);

  drawBoat(ctx, game);
  drawRippleRings(ctx, game);
  drawWaterline(ctx, game);

  const { tip } = drawRod(ctx, game);
  drawLine(ctx, game, tip);
  drawLure(ctx, game);
  drawSplashes(ctx, game);
  drawWeatherFront(ctx, game);
  drawEffects(ctx, game);
  ctx.restore();

  if (game.overlay !== 'title') drawHud(ctx, game);
  if (game.overlay === 'card') drawCatchCard(ctx, game);
  else if (game.overlay === 'journal') drawJournal(ctx, game);
  else if (game.overlay === 'shop') drawShop(ctx, game);
  else if (game.overlay === 'ledger') drawDayLedger(ctx, game);
  else if (game.overlay === 'help') drawHelp(ctx, game);
  else if (game.overlay === 'paused') drawPause(ctx, game);
  else if (game.overlay === 'title') drawTitle(ctx, game);
  if (game.overlay === 'card') drawCounterGlow(ctx, game);
  drawCelebration(ctx, game);
  drawControls(ctx, game);
}
