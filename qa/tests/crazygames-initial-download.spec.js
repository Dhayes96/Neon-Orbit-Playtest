// Measures what the CrazyGames package downloads before a run starts, the way CrazyGames counts the
// initial download once the SDK reports "gameplay start". Test branch only; prints, asserts nothing.
const { test } = require('@playwright/test');
const fs = require('fs'); const path = require('path');
const dist = path.resolve(process.env.GAME_DIR);
const O = 'https://cdn.example.test';
const CT = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.webp': 'image/webp', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
for (const fresh of ['first visit']) test(`initial download: ${fresh}`, async ({ page }) => {
  test.setTimeout(420000);
  const seen = []; let phase = 'menu';
  await page.route(`${O}/**`, (r) => {
    const rel = decodeURIComponent(new URL(r.request().url()).pathname).replace(/^\//, '');
    const f = path.join(dist, rel);
    if (!f.startsWith(dist) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { seen.push({ rel, size: 0, phase, missing: true }); return r.fulfill({ status: 404, body: '' }); }
    seen.push({ rel, size: fs.statSync(f).size, phase });
    return r.fulfill({ contentType: CT[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  const mb = (p) => (seen.filter((s) => !p || p.includes(s.phase)).reduce((a, s) => a + s.size, 0) / 1e6).toFixed(1);
  const total = fs.readdirSync(dist, { recursive: true }).map((f) => path.join(dist, f)).filter((f) => fs.statSync(f).isFile() && !f.endsWith('.zip')).reduce((a, f) => a + fs.statSync(f).size, 0) / 1e6;
  console.log(`CGDL package total ${total.toFixed(1)} MB`);
  await page.goto(`${O}/index.html`);
  await page.waitForTimeout(20000);
  console.log(`CGDL menu, 20 s idle: ${mb(['menu'])} MB in ${seen.length} files`);
  phase = 'start';
  await page.click('#startBtn');
  await page.evaluate(() => { window.__fed = setInterval(() => { if (typeof energy !== 'undefined') energy = 100; }, 50); });
  const states = [];
  for (let i = 0; i < 36; i++) {
    const st = await page.evaluate(() => typeof state !== 'undefined' ? state : '?');
    if (states[states.length - 1] !== st) { states.push(st); console.log(`CGDL  state ${st} at ${i * 5} s, ${mb(['menu', 'start'])} MB so far`); }
    if (st === 'playing' || st === 'bossBattle') break;
    if (st === 'menu' && i === 2) await page.click('#startBtn').catch(() => {});
    await page.waitForTimeout(5000);
  }
  console.log(`CGDL at first play (gameplay start): ${mb(['menu', 'start'])} MB`);
  phase = 'play'; await page.waitForTimeout(60000);
  console.log(`CGDL after 60 s of play: ${mb()} MB; stage ${await page.evaluate(() => typeof stage !== 'undefined' ? stage : '?')}`);
  phase = 'boss';
  await page.evaluate(() => { stage = 60; startBossEncounter(60); }).catch((e) => console.log('CGDL boss jump failed', String(e).slice(0, 100)));
  await page.waitForTimeout(30000);
  console.log(`CGDL after jumping to the Stage 60 boss: ${mb()} MB`);
  for (const s of seen.filter((s) => s.size > 250000 || s.missing)) console.log(`CGDL  ${s.phase} ${(s.size / 1e6).toFixed(2)} ${s.rel}${s.missing ? ' MISSING' : ''}`);
  console.log('CGDL errors', JSON.stringify(errs.slice(0, 5)));
});
