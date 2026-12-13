// One frame, back to front: sky and ridges, mirrored water, the deep, fish, boat, line, weather, HUD, panels.
import { W, H } from './layout.js';
import { drawSkyAndRidges } from './sky.js';
import { captureAbove, drawWaterPlane, drawDeep, drawSeabed, drawWaterline, drawWeatherFront } from './water.js';
import { drawFishes, drawFishShape } from './fishes.js';
import { drawBoat, drawRod, drawLine, drawLure, drawSplashes } from './angler.js';
import { drawHud } from './hud.js';
import { drawCatchCard, drawJournal, drawShop, drawDayLedger, drawTitle } from './panels.js';

function drawHookedFish(ctx, game) {
  const f = game.fight; if (!f) return;
  const angle = Math.atan2(f.mouthY - f.y, f.mouthX - f.x) * 0 + Math.sin(f.phase) * 0.08 - f.heading * 0.12;
  drawFishShape(ctx, f.sp, f.fish.len * 1.7, f.x, f.y, f.heading, f.phase * 1.6, { angle });
  ctx.fillStyle = 'rgba(230,246,250,0.55)';
  for (let i = 0; i < 6; i++) { const k = (game.t * 0.8 + i / 6) % 1; ctx.beginPath(); ctx.arc(f.x - f.heading * 20 + Math.sin(i * 3 + game.t * 3) * 6, f.y - k * 60, 1.5 + i % 3, 0, 7); ctx.fill(); }
}

export function renderFrame(ctx, game) {
  game.buttons = [];
  ctx.clearRect(0, 0, W, H);
  drawSkyAndRidges(ctx, game);
  captureAbove(ctx.canvas, ctx.canvas.width / W);
  drawWaterPlane(ctx, game);
  drawDeep(ctx, game);
  drawSeabed(ctx, game);
  drawFishes(ctx, game);
  drawHookedFish(ctx, game);
  drawBoat(ctx, game);
  drawWaterline(ctx, game);
  const tip = drawRod(ctx, game);
  drawLine(ctx, game, tip);
  drawLure(ctx, game);
  drawSplashes(ctx, game);
  drawWeatherFront(ctx, game);
  if (game.overlay !== 'title') drawHud(ctx, game);
  if (game.overlay === 'card') drawCatchCard(ctx, game);
  else if (game.overlay === 'journal') drawJournal(ctx, game);
  else if (game.overlay === 'shop') drawShop(ctx, game);
  else if (game.overlay === 'ledger') drawDayLedger(ctx, game);
  else if (game.overlay === 'title') drawTitle(ctx, game);
}
