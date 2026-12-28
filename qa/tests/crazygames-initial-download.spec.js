// CrazyGames counts as the initial download what loads before the SDK's first gameplayStart.
// This serves the CrazyGames package with a stand-in SDK, plays a first visit, and measures the
// bytes fetched before that first call (must be 50 MB or less), then checks the later calls and
// that the SDK's muteAudio setting silences the game.
const { test, expect } = require('@playwright/test');
const fs = require('fs'); const path = require('path');
const dist = path.resolve(process.env.GAME_DIR || path.resolve(__dirname, '../../dist/crazygames'));
const O = 'https://cdn.example.test';
const CT = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.webp': 'image/webp', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const stub = (mute) => `window.__cg={calls:[]};window.CrazyGames={SDK:{environment:'crazygames',init:function(){return Promise.resolve()},game:{settings:{muteAudio:${mute}},addSettingsChangeListener:function(f){window.__cg.listen=f},
  gameplayStart:function(){window.__cg.calls.push('start');if(window.__cgStart)window.__cgStart()},gameplayStop:function(){window.__cg.calls.push('stop')},happytime:function(){window.__cg.calls.push('happy')}}}};`;
async function serve(page, seen, mute) {
  await page.route('https://sdk.crazygames.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: stub(mute) }));
  await page.route(`${O}/**`, (r) => {
    const rel = decodeURIComponent(new URL(r.request().url()).pathname).replace(/^\//, '');
    const f = path.join(dist, rel);
    if (!f.startsWith(dist) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    seen.push({ rel, size: fs.statSync(f).size, before: !seen.started });
    return r.fulfill({ contentType: CT[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
}
const mb = (seen, pick) => seen.filter(pick).reduce((a, s) => a + s.size, 0) / 1e6;
async function intoRun(page) {
  await page.evaluate(() => { window.__fed = setInterval(() => { if (typeof energy !== 'undefined') energy = 100; }, 50); });
  let prev = '';
  for (let i = 0; i < 40; i++) {
    const st = await page.evaluate(() => typeof state !== 'undefined' ? state : '?');
    const shown = await page.evaluate(() => [...document.querySelectorAll('.show[id], [role=dialog][id]:not(.hidden), .screen[id]:not(.hidden)')].map((e) => e.id).slice(0, 6).join(','));
    if (st + shown !== prev) { prev = st + shown; console.log(`CGDL   ${i * 3} s: state ${st}; showing ${shown}`); }
    if (st === 'playing' || st === 'bossBattle') return st;
    if (st === 'menu' && await page.locator('#tutNext').isVisible().catch(() => false)) { await page.click('#tutNext', { timeout: 4000 }).catch(() => {}); await page.waitForTimeout(600); continue; }
    if (st === 'menu' && i % 4 === 1) await page.click('#startBtn', { timeout: 4000 }).catch((e) => console.log('CGDL   start click: ' + String(e).split('\n').slice(0, 3).join(' | ').slice(0, 220)));
    await page.waitForTimeout(3000);
  }
  return await page.evaluate(() => state);
}
test('first visit: the download before the first gameplayStart stays at 50 MB or less', async ({ page }) => {
  test.setTimeout(480000);
  const seen = []; await serve(page, seen, false);
  await page.exposeFunction('__cgStart', () => { if (!seen.started) { seen.started = true; seen.at = mb(seen, () => true); } });
  const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  const total = fs.readdirSync(dist, { recursive: true }).map((f) => path.join(dist, f)).filter((f) => fs.statSync(f).isFile() && !f.endsWith('.zip')).reduce((a, f) => a + fs.statSync(f).size, 0) / 1e6;
  await page.goto(`${O}/index.html`);
  await page.waitForTimeout(20000);
  console.log(`CGDL package ${total.toFixed(1)} MB; menu after 20 s: ${mb(seen, () => true).toFixed(1)} MB; gameplayStart yet: ${!!seen.started}`);
  const st = await intoRun(page);
  await page.waitForTimeout(3000);
  console.log(`CGDL run state ${st}; before first gameplayStart: ${seen.started ? seen.at.toFixed(1) : 'never called'} MB`);
  await page.waitForTimeout(45000);
  await page.evaluate(() => { stage = 60; startBossEncounter(60); }).catch(() => {});
  await page.waitForTimeout(30000);
  console.log(`CGDL after play and the Stage 60 boss: ${mb(seen, () => true).toFixed(1)} MB fetched; later than gameplayStart: ${mb(seen, (s) => !s.before).toFixed(1)} MB`);
  for (const s of seen.filter((s) => s.size > 400000)) console.log(`CGDL  ${s.before ? 'before' : 'after '} ${(s.size / 1e6).toFixed(2)} ${s.rel}`);
  await page.evaluate(() => requestPause && requestPause()).catch(() => {}); await page.waitForTimeout(1500);
  const calls = await page.evaluate(() => window.__cg.calls);
  console.log(`CGDL SDK calls ${JSON.stringify(calls.slice(0, 12))}; errors ${JSON.stringify(errs.slice(0, 4))}`);
  expect(seen.started, 'gameplayStart is called once a run starts').toBe(true);
  expect(seen.at, 'initial download, MB').toBeLessThanOrEqual(50);
});
test('the SDK\'s muteAudio setting silences the game', async ({ page }) => {
  test.setTimeout(240000);
  const seen = []; await serve(page, seen, true);
  await page.goto(`${O}/index.html`); await page.waitForTimeout(8000);
  await intoRun(page); await page.waitForTimeout(3000);
  const g = await page.evaluate(() => masterGain ? masterGain.gain.value : null);
  console.log(`CGDL muted master gain ${g}`);
  expect(g).toBe(0);
  await page.evaluate(() => window.__cg.listen({ muteAudio: false })); await page.waitForTimeout(800);
  expect(await page.evaluate(() => masterGain.gain.value)).toBeGreaterThan(0.5);
});

// What a player sees when CrazyGames' script never arrives, or a boss's world comes slowly or not at all.
async function seeded(page, worldDelayMs, worldFails) {
  const seen = [];
  await page.addInitScript(() => localStorage.setItem('rhythmVoidSave.v1', JSON.stringify({ level: 60, tutorialDone: true, hyperTutDone: true, flightDone: true, settings: { music: true, sfx: true, spaceQuality: 'ultra' } })));
  await page.route(`${O}/**`, async (r) => {
    const rel = decodeURIComponent(new URL(r.request().url()).pathname).replace(/^\//, '');
    const f = path.join(dist, rel);
    if (!f.startsWith(dist) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    const boss = /^worlds\/(metronox|kagero|nullstar|mothership|eclipseSovereign|hexatron|triarch|vantaPrism)(-lite)?\.bin$/.test(rel);
    seen.push({ rel, t: Date.now() });
    if (boss && worldFails) return r.abort('failed');
    if (boss && worldDelayMs) await new Promise((ok) => setTimeout(ok, worldDelayMs));
    return r.fulfill({ contentType: CT[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  return seen;
}
async function bossWatch(page, label, seen) {
  const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  await page.goto(`${O}/index.html`); await page.waitForTimeout(6000);
  await page.click('#startBtn', { timeout: 10000 });
  await page.waitForFunction(() => state === 'playing', null, { timeout: 120000 });
  await page.evaluate(() => { window.__fed = setInterval(() => { energy = 100; }, 50); });
  const t0 = Date.now();
  await page.evaluate(() => { stage = 60; startBossEncounter(60); });
  let prev = '', bossAt = null, pauses = 0;
  for (let i = 0; i < 40; i++) {
    // The game pauses itself after a long freeze (a slow test machine building a full world);
    // a player taps Resume, so the test does the same and counts it.
    if (await page.evaluate(() => state === 'paused')) { pauses++; await page.evaluate(() => requestResume()).catch(() => {}); }
    const v = await page.evaluate(() => [state, typeof activeBoss !== 'undefined' && activeBoss ? activeBoss.id : '', [...document.querySelectorAll('.show[id]')].map((e) => e.id).join(',')].join(' | '));
    if (v !== prev) { prev = v; console.log(`CGSLOW ${label} ${((Date.now() - t0) / 1000).toFixed(1)} s: ${v}`); }
    if (v.startsWith('bossBattle') && bossAt === null) bossAt = (Date.now() - t0) / 1000;
    await page.waitForTimeout(1000);
  }
  const worlds = seen.filter((s) => /\.bin$/.test(s.rel)).map((s) => s.rel.replace('worlds/', '')).join(', ');
  console.log(`CGSLOW ${label}: fight began ${bossAt === null ? 'never' : bossAt.toFixed(1) + ' s'} after the boss was called; automatic pauses resumed: ${pauses}; worlds asked for: ${worlds}; errors ${JSON.stringify(errs.slice(0, 4))}`);
  return { bossAt, errs };
}
test('CrazyGames\' script fails to load: the game still boots and plays', async ({ page }) => {
  test.setTimeout(240000);
  const seen = await seeded(page, 0, false);
  await page.route('https://sdk.crazygames.com/**', (r) => r.abort('failed'));
  const { bossAt, errs } = await bossWatch(page, 'no SDK', seen);
  expect(errs).toEqual([]); expect(bossAt).not.toBeNull();
});
for (const [label, delay, fails] of [['world 10 s late', 10000, false], ['world never arrives', 0, true]]) test(`a boss world that is ${label}: what the player sees`, async ({ page }) => {
  test.setTimeout(240000);
  const seen = await seeded(page, delay, fails);
  await page.route('https://sdk.crazygames.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: stub(false) }));
  const { bossAt, errs } = await bossWatch(page, label, seen);
  expect(errs).toEqual([]); expect(bossAt, 'the fight still begins').not.toBeNull();
});
