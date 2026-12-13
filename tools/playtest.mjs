// Headless play-through: casts, waits for a bite, strikes and reels, logging the phases and any page error.
import http from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
const { chromium } = await import(process.env.PW);
const root = new URL('../game/', import.meta.url).pathname;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((req, res) => { const p = join(root, new URL(req.url, 'http://x').pathname); try { const f = statSync(p).isDirectory() ? join(p, 'index.html') : p; res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f)); } catch { res.writeHead(404); res.end(); } }).listen(8138);
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
await page.goto('http://localhost:8138/index.html?seed=11');
await page.waitForFunction(() => window.__fjord.ready);
const st = () => page.evaluate(() => { const g = window.__fjord.game; return { phase: g.phase, overlay: g.overlay, stage: g.wait && g.wait.stage, t: g.fight && +g.fight.tension.toFixed(2), log: g.dayLog.length, money: g.money }; });
await page.mouse.move(640, 400); await page.keyboard.press('Space'); await page.waitForTimeout(300);

// Verify the on-screen primary control: aim in the water, then press & hold the CAST button.
await page.mouse.move(640, 400);
await page.mouse.move(1181, 690); await page.mouse.down(); await page.waitForTimeout(300); await page.mouse.up();
console.log('on-screen cast', JSON.stringify(await st()));

let landed = 0;
for (let attempt = 0; attempt < 10 && landed < 2; attempt++) {
  await page.mouse.move(560, 430); await page.mouse.down(); await page.waitForTimeout(450); await page.mouse.up();
  for (let i = 0; i < 160; i++) {
    const s = await st();
    if (s.phase === 'wait' && s.stage === 'bite') { await page.keyboard.press('Space'); }
    if (s.phase === 'fight') { if (s.t > 0.8) await page.mouse.up(); else await page.mouse.down(); }
    if (s.overlay === 'card') { landed++; console.log('landed', JSON.stringify(s)); await page.mouse.up(); await page.keyboard.press('Space'); break; }
    if (s.phase === 'aim' && i > 10) { console.log('back to aim', JSON.stringify(s)); break; }
    await page.waitForTimeout(100);
  }
  await page.mouse.up();
}
await page.keyboard.press('KeyT'); await page.waitForTimeout(200); await page.keyboard.press('KeyT');
console.log('final', JSON.stringify(await st()), 'errors', errors);
await browser.close(); server.close();
