// Exercise release HTML as served, with no instrumentation of its source.
const { test, expect } = require('@playwright/test');
const { boot } = require('./harness');
const analytics = /googletagmanager|google-analytics/;
async function openRealSave(page) {
  // A separate document has no harness preload that would replace the new win.
  const next = await page.context().newPage();
  await next.route(analytics, r => r.fulfill({ contentType: 'application/javascript', body: '' }));
  await next.goto('index.html');
  return next;
}
const webgl = () => {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (gl) gl.getExtension('WEBGL_lose_context')?.loseContext();
  return !!gl;
};

test('old preview links, direct URLs and a high stage alone never grant the reward', async ({ page }) => {
  const errors = await boot(page, { save: { level: 100, bestStage: 100 } });
  await page.goto('index.html?rift=3d&mapper=1&debug&map=0&outfit=3');
  await page.keyboard.press('Shift+B');
  await expect(page.locator('#polishLab, #polishLabBtn, #rvRiftDemo, #rvRift3D, #mapperOverlay')).toHaveCount(0);
  await expect(page.locator('#rvRiftHub')).toBeHidden();
  await page.evaluate(() => {
    document.getElementById('rvRiftHub').click();
    document.getElementById('rvRiftPause').click();
  });
  await expect(page.locator('#rvRift iframe')).toHaveCount(0);
  for (const url of ['rift/?source=lab&view=3d', 'rift/index.html?source=menu', 'hyperdrive/index.html']) {
    await page.goto(url, { waitUntil: 'commit' });
    await expect(page.locator('#startBtn')).toBeVisible();
    await expect(page.locator('#rvRiftHub')).toBeHidden();
    await expect(page.locator('#rvRift iframe')).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test('temporary inventory is restored before checking Eclipse victory', async ({ page }) => {
  const errors = await boot(page, { save: { bossUnlocks: { eclipseSovereign: true },
    dev: { on: true, snap: { bossUnlocks: { cubex: true } }, earned: [{ boss: 'hexatron' }] } } });
  const result = await page.evaluate(() => ({ flags: save.bossUnlocks, allowed: riftEarned() }));
  expect(result.flags).toMatchObject({ cubex: true, hexatron: true, eclipseSovereign: false });
  expect(result.allowed).toBe(false);
  await expect(page.locator('#rvRiftHub')).toBeHidden();
  expect(errors).toEqual([]);
});

test('the actual Stage 50 win persists, opens the 3D Rift, and pause exit returns to the menu', async ({ page }) => {
  const errors = await boot(page);
  await page.click('#startBtn');
  await page.waitForFunction(() => state === 'playing');
  // Advance the long campaign to the boss; its real reward and save handlers must run.
  const flags = await page.evaluate(() => {
    stage = 50;
    startBossEncounter(stage);
    const before = riftEarned();
    defeatBoss();
    return { before, after: riftEarned(), saved: JSON.parse(localStorage.getItem('rhythmVoidSave.v1')).bossUnlocks.eclipseSovereign };
  });
  expect(flags).toEqual({ before: false, after: true, saved: true });
  const carry = await openRealSave(page);
  carry.on('pageerror', e => errors.push(e.message));
  const capable = await carry.evaluate(webgl);
  await carry.click('#rvRiftHub');
  const frame = carry.frameLocator('#rvRift iframe[data-live]');
  await expect(frame.locator('#start')).toBeEnabled({ timeout: 18000 });
  await expect(frame.locator('body')).toHaveAttribute('data-renderer', capable ? 'webgl' : 'fallback');
  await expect(frame.locator('body')).toHaveAttribute('data-arena', /^[0-3]$/);
  await frame.locator('#wardrobeDeck summary').click();
  await frame.locator('[data-fit][data-idx="2"]').click();
  await expect(frame.locator('body')).toHaveAttribute('data-outfit', '2');
  await frame.locator('#start').click();
  await expect(frame.locator('body')).toHaveAttribute('data-state', 'play', { timeout: 25000 });
  await frame.locator('#pause').click();
  await frame.locator('#exit').click();
  await expect(carry.locator('#rvRift iframe')).toHaveCount(0, { timeout: 10000 });
  await expect(carry.locator('#rvRiftHub')).toBeVisible();
  await carry.close();
  expect(errors).toEqual([]);
});

test('Arcade flight uses the integrated renderer or its real no-WebGL fallback', async ({ page }) => {
  const errors = await boot(page);
  const capable = await page.evaluate(webgl);
  await page.click('#startBtn');
  await page.waitForFunction(() => state === 'playing');
  await page.evaluate(() => { combo = 150; checkComboMilestones(); });
  await page.waitForFunction(() => Hyper.active && (FlightBridge.riding || Flight.on), null, { timeout: 16000 });
  expect(await page.evaluate(() => FlightBridge.riding)).toBe(capable);
  if (capable) {
    await expect(page.frameLocator('.rv-flight-scene iframe').locator('#screen canvas')).toBeVisible();
  }
  expect(errors.filter(e => !(!capable && /WebGL/.test(e)))).toEqual([]);
});
