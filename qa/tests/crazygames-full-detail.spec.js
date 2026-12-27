// Test branch only: the CrazyGames copy with full worlds and film (CG_FULL=1). For a first visit with
// the default graphics and with the desktop "high" preset, measures the bytes fetched before the first
// gameplayStart and before the first ring, the time from Start to the first ring, and which world files
// load; then calls the Stage 60 boss and times its start.
const { test } = require('@playwright/test');
const fs = require('fs'); const path = require('path');
const dist = path.resolve(process.env.GAME_DIR);
const O = 'https://cdn.example.test';
const CT = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.webp': 'image/webp', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const stub = `window.__cg={calls:[]};window.CrazyGames={SDK:{environment:'crazygames',init:function(){return Promise.resolve()},game:{settings:{muteAudio:false},addSettingsChangeListener:function(){},gameplayStart:function(){window.__cg.calls.push('start');if(window.__cgStart)window.__cgStart()},gameplayStop:function(){},happytime:function(){}}}};`;
for (const [label, save] of [['default graphics', null], ['desktop high preset', { tutorialDone: false, settings: { music: true, sfx: true, gfx: { preset: 'high' } } }]]) test(`full detail, first visit, ${label}`, async ({ page }) => {
  test.setTimeout(420000);
  const seen = []; let started = null;
  if (save) await page.addInitScript((s) => localStorage.setItem('rhythmVoidSave.v1', JSON.stringify(s)), save);
  await page.route('https://sdk.crazygames.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: stub }));
  await page.route(`${O}/**`, (r) => {
    const rel = decodeURIComponent(new URL(r.request().url()).pathname).replace(/^\//, '');
    const f = path.join(dist, rel);
    if (!f.startsWith(dist) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    seen.push({ rel, size: fs.statSync(f).size, before: started === null });
    return r.fulfill({ contentType: CT[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await page.exposeFunction('__cgStart', () => { if (started === null) started = seen.reduce((a, s) => a + s.size, 0) / 1e6; });
  const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  const mb = () => seen.reduce((a, s) => a + s.size, 0) / 1e6;
  await page.goto(`${O}/index.html`); await page.waitForTimeout(15000);
  console.log(`CGFULL ${label}: menu after 15 s ${mb().toFixed(1)} MB; world detail ${await page.evaluate(() => window.RVGraphics?.dials?.().world)}`);
  await page.evaluate(() => { window.__fed = setInterval(() => { if (typeof energy !== 'undefined') energy = 100; }, 50); });
  const t0 = Date.now(); let ringAt = null, ringMb = null;
  for (let i = 0; i < 120 && ringAt === null; i++) {
    const st = await page.evaluate(() => [typeof state !== 'undefined' ? state : '?', typeof notes !== 'undefined' ? notes.length : 0]);
    if (st[0] === 'playing' && st[1] > 0) { ringAt = (Date.now() - t0) / 1000; ringMb = mb(); break; }
    if (st[0] === 'menu') {
      if (await page.locator('#tutNext').isVisible().catch(() => false)) await page.click('#tutNext', { timeout: 3000 }).catch(() => {});
      else await page.click('#startBtn', { timeout: 3000 }).catch(() => {});
    }
    await page.waitForTimeout(500);
  }
  console.log(`CGFULL ${label}: first ring ${ringAt === null ? 'never' : ringAt.toFixed(1) + ' s after Start'}; before first gameplayStart ${started === null ? 'never' : started.toFixed(1)} MB; before first ring ${ringMb === null ? '?' : ringMb.toFixed(1)} MB`);
  await page.waitForTimeout(30000);
  const b0 = Date.now(); await page.evaluate(() => { stage = 60; startBossEncounter(60); }).catch(() => {});
  await page.waitForFunction(() => state === 'bossBattle', null, { timeout: 120000 }).catch(() => {});
  console.log(`CGFULL ${label}: Stage 60 fight began ${((Date.now() - b0) / 1000).toFixed(1)} s after the boss was called; ${mb().toFixed(1)} MB fetched by then`);
  console.log(`CGFULL ${label}: worlds ${seen.filter((s) => /\.bin$/.test(s.rel)).map((s) => (s.before ? 'before ' : 'after ') + s.rel.replace('worlds/', '') + ' ' + (s.size / 1e6).toFixed(1)).join(', ')}; errors ${JSON.stringify(errs.slice(0, 4))}`);
});
