// CrazyGames Basic Launch (b): the CrazyGames-only build (tools/build-crazygames.mjs).
// Acceptance (Jarvis's brief): 0 external network requests on load and through a full run;
// no googletagmanager / gtag( / playrhythmvoid.com / mailto: anywhere in the file; Shift+B and
// ?mapper=1 do nothing; Rename hidden; the live index.html is unchanged by the build; the ZIP
// holds index.html at the root and ships only production assets. Decision 4A: the CrazyGames build shows v1.0 on both
// version labels, while the live index.html keeps its own VERSION.
const { test, expect } = require('@playwright/test');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { writeResult } = require('./harness');

const GAME = path.resolve(process.env.GAME_DIR || path.resolve(__dirname, '../..'));
const OUT = path.join(GAME, 'dist', 'crazygames');
const URL_PATH = 'dist/crazygames/index.html';
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');

let build = null;
test.beforeAll(() => {
  const before = sha(path.join(GAME, 'index.html'));
  const out = execFileSync(process.execPath, [path.join(GAME, 'tools', 'build-crazygames.mjs')], { cwd: GAME }).toString();
  build = { log: JSON.parse(out), liveBefore: before, liveAfter: sha(path.join(GAME, 'index.html')) };
});

function zipEntries(file) {
  const b = fs.readFileSync(file);
  const eocd = b.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const count = b.readUInt16LE(eocd + 10), cdOff = b.readUInt32LE(eocd + 16);
  const names = []; let p = cdOff;
  for (let i = 0; i < count; i++) { const nl = b.readUInt16LE(p + 28), el = b.readUInt16LE(p + 30), cl = b.readUInt16LE(p + 32); names.push(b.slice(p + 46, p + 46 + nl).toString()); p += 46 + nl + el + cl; }
  return names;
}

async function bootCG(page, query = '') {
  const external = [];
  // The CrazyGames SDK is the one outside script, CrazyGames' own; stubbed here so no test reaches it.
  await page.route('https://sdk.crazygames.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
  page.on('request', (r) => { const u = r.url(); if (!/^(data:|blob:|about:)/.test(u) && !/^https:\/\/sdk\.crazygames\.com\/crazygames-sdk-v3\.js$/.test(u) && !/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(u)) external.push(u); });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console.error: ' + m.text()); });
  await page.addInitScript(() => {
    let a = 1234 >>> 0;
    Math.random = function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    localStorage.setItem('rhythmVoidSave.v1', JSON.stringify({ tutorialDone: true, settings: { music: true, sfx: true } }));
  });
  await page.goto(URL_PATH + query);
  await page.waitForFunction(() => typeof clockNow === 'function' && typeof state === 'string');
  return { external, errors };
}

const LITE = process.env.CG_LITE === '1';   // the light-only fallback copy
test('CrazyGames build: file contents, ZIP and the live index.html are as required', async () => {
  const html = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
  const banned = ['googletagmanager', 'gtag(', 'playrhythmvoid.com', 'mailto:'].filter((b) => html.includes(b));
  const zip = zipEntries(path.join(OUT, 'rhythm-void-crazygames.zip'));
  writeResult('cg-build-static', { build: build.log, bannedFound: banned, zipEntries: zip, liveUnchanged: build.liveBefore === build.liveAfter });
  expect(banned, 'banned strings in the CrazyGames file').toEqual([]);
  const essential = ['index.html','assets/project-zero/footage.mp4','assets/project-zero/poster.jpg','assets/project-zero/score.mp4',
    'assets/void-metal-flight.mp3','assets/rift-v2.webp','hyperdrive/index.html','hyperdrive/vendor/three.module.min.js',
    'rift/index.html','rift/game.js','rift/graveyard3d.mjs',
    'hyperdrive/cubex.mjs','assets/drive-effects.js','assets/space/triarch.webp','titans/bridge.js','titans/duel.js','titans/dark.js','titans/kagero.mjs','titans/katana.mjs','titans/drape.mjs','titans/mask.mjs','titans/relic.mjs','worlds/kagero.bin','worlds/kagero-lite.bin','worlds/metronox.bin','worlds/nullstar.bin','worlds/mothership.bin','titans/blade.mjs','titans/stage.mjs','titans/triarch.mjs',
    'assets/graphics.js','hyperdrive/terra.mjs','worlds/home.bin','worlds/home-lite.bin','worlds/rivals.bin','worlds/scan-rock-a.jpg','worlds/scan-rock-n.jpg','hyperdrive/stagehand.mjs','titans/recipes.mjs'];
  // Light-only fallback: a full-detail world that has a lite twin stays out of the package.
  if (LITE) for (let i = essential.length - 1; i >= 0; i--) { const m = /^worlds\/(.+)\.bin$/.exec(essential[i]); if (m && !m[1].endsWith('-lite') && fs.existsSync(path.join(GAME, 'worlds', m[1] + '-lite.bin'))) essential.splice(i, 1); }
  expect(zip[0]).toBe('index.html');
  expect(zip).toEqual(expect.arrayContaining(essential));
  // Under CrazyGames' 50 MB limit for games without their SDK: lite worlds only, and
  // The Signal without its film clips (it shows each chapter's still instead).
  const fullWithLite = fs.readdirSync(path.join(GAME, 'worlds')).filter((f) => /\.bin$/.test(f) && !/-lite\.bin$/.test(f) && fs.existsSync(path.join(GAME, 'worlds', f.replace(/\.bin$/, '-lite.bin'))));
  expect(fullWithLite.length, 'full-detail worlds with a lite twin exist in the source').toBeGreaterThan(0);
  if (LITE) {
    expect(zip.filter((f) => fullWithLite.includes(f.replace(/^worlds\//, '')) && f.startsWith('worlds/')), 'no full-detail world that has a lite twin').toEqual([]);
    expect(zip.filter((f) => /^assets\/signal\/[^/]+\.mp4$/.test(f)), "no Signal film clips").toEqual([]);
  } else {
    expect(zip, 'every full-detail world ships').toEqual(expect.arrayContaining(fullWithLite.map((f) => 'worlds/' + f)));
    const clips = fs.readdirSync(path.join(GAME, 'assets', 'signal')).filter((f) => /\.mp4$/.test(f)).map((f) => 'assets/signal/' + f);
    expect(clips.length, "The Signal's film clips exist in the source").toBeGreaterThan(0);
    expect(zip, "The Signal's film clips ship").toEqual(expect.arrayContaining(clips));
  }
  expect(zip).toEqual(expect.arrayContaining(['assets/signal/signal.mjs']));
  const total = zip.reduce((a, f) => a + fs.statSync(path.join(OUT, f)).size, 0);
  // With the SDK: 250 MB in all; the download before the first gameplayStart (50 MB at most) is
  // measured by crazygames-initial-download.spec.js.
  expect(total, 'package size in bytes (CrazyGames: 250 MB with the SDK)').toBeLessThanOrEqual(250 * 1000 * 1000);
  const cg = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
  expect(cg, 'CrazyGames SDK script').toContain('<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>');
  expect(cg, 'gameplayStart wired').toContain("call('gameplayStart')");
  expect(zip.length, 'file count (CrazyGames: 1,500 at most)').toBeLessThanOrEqual(1500);
  // Two shipped files carry the lite-worlds switch; everything else is byte for byte the source.
  const edited = !LITE ? {} : {
    'hyperdrive/orbits.mjs': ['export const dials={lite:false,parts:1};', 'export const dials={lite:true,parts:1};'],
    'assets/graphics.js': ["Object.assign(d,PRESETS.low);\n    return d;", "Object.assign(d,PRESETS.low);\n    d.world='light';"],
  };
  for(const file of zip.slice(1)){
    expect(file).toMatch(/^(?:assets\/|hyperdrive\/|rift\/|titans\/|worlds\/)/);
    expect(file).not.toMatch(/(?:^|\/)(?:boss-concepts|preview|qa-phone|qa-pad|qa-audio|dev\.html|flight-check|soundtrack)(?:[./-]|$)/i);
    if (/\.html$/.test(file) && !edited[file]) {
      // sub-pages only get the 11 px text floor: same text once every font size is set to the floor
      const norm = (t) => t.replace(/(font-size\s*:\s*|font\s*:\s*(?:[\w-]+\s+){0,3}|clamp\(\s*)(\d+(?:\.\d+)?)px/g, (m, a, v) => a + (+v < 11 ? 11 : v) + 'px');
      expect(norm(fs.readFileSync(path.join(OUT, file), 'utf8')), file).toBe(norm(fs.readFileSync(path.join(GAME, file), 'utf8')));
      continue;
    }
    if (edited[file]) {
      const [was, now] = edited[file];
      expect(fs.readFileSync(path.join(GAME, file), 'utf8'), file + ' source').toContain(was);
      expect(fs.readFileSync(path.join(OUT, file), 'utf8'), file + ' in the build').toContain(now);
      continue;
    }
    expect(fs.readFileSync(path.join(OUT,file))).toEqual(fs.readFileSync(path.join(GAME,file)));
  }
  if (LITE) expect(html, 'World detail offers Light only').not.toContain('data-v="full"');
  else expect(html, 'World detail offers Full').toContain('data-v="full"');
  // Text at least 11 px in every stylesheet, and body user-select with every prefix (CrazyGames gameplay + technical rules).
  for (const file of zip.filter((f) => /\.html$/.test(f))) {
    const t = fs.readFileSync(path.join(OUT, file), 'utf8');
    const small = [...t.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].flatMap((m) => [...m[1].matchAll(/(?:font-size\s*:\s*|font\s*:\s*(?:[\w-]+\s+){0,3}|clamp\(\s*)(\d+(?:\.\d+)?)px/g)]).filter((f) => +f[1] < 11).map((f) => f[0]);
    expect(small, file + ': CSS text under 11 px').toEqual([]);
  }
  for (const p of ['-webkit-user-select: none', '-moz-user-select: none', '-ms-user-select: none']) expect(html, 'body ' + p).toContain(p);
  expect(build.liveAfter, 'live index.html unchanged by the build').toBe(build.liveBefore);
  expect(html).toContain('id="renameBtn" hidden');
  expect(html).not.toContain('id="feedbackLink"');
  // Decision 4A: exactly one VERSION declaration, and it is v1.0; the live file keeps its own.
  const live = fs.readFileSync(path.join(GAME, 'index.html'), 'utf8');
  const cgDecls = html.match(/const VERSION = '[^']*';/g) || [];
  const liveDecls = live.match(/const VERSION = '[^']*';/g) || [];
  expect(cgDecls, 'CrazyGames VERSION declaration').toEqual(["const VERSION = 'v1.0';"]);
  expect(liveDecls.length, 'live VERSION declaration').toBe(1);
  expect(liveDecls[0], 'live VERSION is not changed by the build').not.toBe("const VERSION = 'v1.0';");
});

test('CrazyGames build: 0 external requests through load + a full run; share text has no link; dev tools and Rename unreachable', async ({ page }) => {
  const { external, errors } = await bootCG(page);
  // full run: start, autoplay a bit, end, results
  await page.click('#startBtn');
  await page.waitForFunction(() => state === 'playing' && audioCtx && audioCtx.state === 'running', null, { timeout: 8000 });
  await page.evaluate(() => { (function tick() { const t = clockNow() - startTime; for (const n of notes) if (!n.__t && t >= n.hitTime) { n.__t = 1; handleTap(null, true); break; } if (state === 'playing' || state === 'levelup' || state === 'bossBattle') requestAnimationFrame(tick); })(); });
  await page.waitForTimeout(12000);
  await page.evaluate(() => endGame());
  await page.waitForSelector('#overScreen:not(.hidden)', { timeout: 8000 });
  await page.click('#copyResultBtn');
  const share = await page.evaluate(() => lastShareText);
  // leaderboard: Rename hidden, Share Best text has no link
  await page.click('#overMenuBtn');
  await page.click('#boardBtn');
  const rename = await page.evaluate(() => { const b = document.getElementById('renameBtn'); return { hidden: b.hidden, display: getComputedStyle(b).display, rendered: b.getBoundingClientRect().width > 0 }; });
  const boardCopy = await page.evaluate(() => document.getElementById('boardSoon').textContent.trim());
  await page.click('#boardShareBtn');
  const shareBest = await page.evaluate(() => lastShareText);
  // Shift+B must not open the Beat Mapper
  await page.keyboard.press('Shift+KeyB');
  await page.waitForTimeout(300);
  const mapperAfterShiftB = await page.evaluate(() => ({ open: typeof Mapper !== 'undefined' && Mapper.open, shown: !!document.getElementById('mapperOverlay') && getComputedStyle(document.getElementById('mapperOverlay')).display !== 'none' }));
  // Decision 4A: what the player actually sees on the menu and in Settings.
  const labels = await page.evaluate(() => ({
    VERSION,
    menuTag: (document.querySelector('.version-tag') || {}).textContent,
    settings: (document.getElementById('settingsVersion') || {}).textContent,
  }));
  const res = { external, share, shareBest, rename, boardCopy, mapperAfterShiftB, labels, errors };
  writeResult('cg-build-runtime', res);
  expect(errors).toEqual([]);
  expect(external, 'external network requests').toEqual([]);
  expect(share).not.toMatch(/https?:\/\//);
  expect(shareBest).not.toMatch(/https?:\/\//);
  expect(rename.rendered, 'Rename hidden').toBe(false);
  expect(boardCopy).not.toMatch(/coming soon/i);
  expect(mapperAfterShiftB).toEqual({ open: false, shown: false });
  expect(labels, 'version labels (decision 4A)').toEqual({ VERSION: 'v1.0', menuTag: 'v1.0', settings: 'Rhythm Void v1.0' });
  expect(share, 'share text carries no old version').not.toContain('v0.');
});

test('CrazyGames build: ?mapper=1 does nothing', async ({ page }) => {
  const { external, errors } = await bootCG(page, '?mapper=1');
  await page.waitForTimeout(2500);
  const m = await page.evaluate(() => ({ open: typeof Mapper !== 'undefined' && Mapper.open, shown: !!document.getElementById('mapperOverlay') && getComputedStyle(document.getElementById('mapperOverlay')).display !== 'none' }));
  writeResult('cg-build-mapper-flag', { m, external, errors });
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
  expect(m).toEqual({ open: false, shown: false });
});
