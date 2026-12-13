// Renders the staged scenes in headless Chrome and saves the screenshots (JPEG, 1280 x 720, under 256 KiB).
// usage: PW=<path to playwright-core index.mjs> node tools/shoot.mjs [outDir]
import http from 'node:http';
import { readFileSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, extname } from 'node:path';

const { chromium } = await import(process.env.PW);
const root = new URL('../game/', import.meta.url).pathname;
const outDir = process.argv[2] || new URL('../screenshots/', import.meta.url).pathname;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const p = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  try { const f = statSync(p).isDirectory() ? join(p, 'index.html') : p; res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f)); }
  catch { res.writeHead(404); res.end(); }
}).listen(8137);

const SHOTS = [['1-fight.jpg', 'fight'], ['2-landed.jpg', 'landed'], ['3-journal.jpg', 'journal'], ['4-shop.jpg', 'shop']];
const extra = process.env.EXTRA ? process.env.EXTRA.split(',').map((n) => [n + '.jpg', n]) : [];
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
for (const [file, scene] of (extra.length ? extra : SHOTS)) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const outside = []; const errors = [];
  page.on('request', (r) => { if (!r.url().startsWith('http://localhost:8137/')) outside.push(r.url()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('http://localhost:8137/index.html?shot=' + scene + '&seed=7');
  await page.waitForFunction(() => window.__fjord && window.__fjord.ready);
  await page.waitForTimeout(200);
  let q = 88, buf;
  do { buf = await page.locator('#view').screenshot({ type: 'jpeg', quality: q }); q -= 6; } while (buf.length > 250000 && q > 40);
  writeFileSync(join(outDir, file), buf);
  console.log(file, buf.length, 'bytes q' + (q + 6), outside.length ? 'OUTSIDE ' + outside : '', errors.length ? 'ERR ' + errors : '');
  await page.close();
}
await browser.close(); server.close();
