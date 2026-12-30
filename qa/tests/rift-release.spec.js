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

test('old preview links and direct URLs never grant the reward; Stage 99 is not Stage 100', async ({ page }) => {
  const errors = await boot(page, { save: { level: 100, bestStage: 99, order: 2, bossUnlocks: { eclipseSovereign: true } } });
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

test('temporary inventory is restored before asking what an older save had earned', async ({ page }) => {
  const errors = await boot(page, { save: { bossUnlocks: { eclipseSovereign: true },
    dev: { on: true, snap: { bossUnlocks: { cubex: true } }, earned: [{ boss: 'hexatron' }] } } });
  const result = await page.evaluate(() => ({ flags: save.bossUnlocks, allowed: riftEarned() }));
  expect(result.flags).toMatchObject({ cubex: true, hexatron: true, eclipseSovereign: false });
  expect(result.allowed).toBe(false);
  await expect(page.locator('#rvRiftHub')).toBeHidden();
  expect(errors).toEqual([]);
});

test('Stage 100 opens Rift Break, says so once, and turns a key; the win persists, opens the 3D Rift, and pause exit returns to the menu', async ({ page }) => {
  const errors = await boot(page);
  await page.click('#startBtn');
  await page.waitForFunction(() => state === 'playing');
  // Advance the long campaign to its last step; the real stage and save handlers must run.
  const flags = await page.evaluate(() => {
    window.breakCombo = function () {}; setInterval(() => { if (state === 'playing') energy = 100; }, 20);
    save.bossUnlocks.eclipseSovereign = true; stage = 99; save.bestStage = 99; const before = riftEarned();
    hitsTotal = stageHitsNeeded(100, diff); stageUp(100);
    return { before, after: riftEarned(), saved: JSON.parse(localStorage.getItem('rhythmVoidSave.v1')).bestStage };
  });
  expect(flags).toEqual({ before: false, after: true, saved: 100 });
  const said = page.locator('#rvHundred'); await expect(said).toBeVisible({ timeout: 20000 });
  await expect(said).toContainText(/Congratulations\.\s*Rift Break unlocked\./); await expect(said).toContainText('One key to the briefcase is yours');
  await expect(page.locator('#hxStage')).toHaveClass(/on/); await expect(page.locator('#hxLvl')).not.toHaveClass(/on/);
  expect(await page.evaluate(() => state)).toBe('paused');
  await page.click('#rvHundredGo'); await expect(said).toBeHidden(); await page.waitForFunction(() => state === 'playing', null, { timeout: 20000 });
  await page.evaluate(() => { hitsTotal = stageHitsNeeded(101, diff); stageUp(101); }); await page.waitForTimeout(4500);
  await expect(said, 'once').toBeHidden();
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

test('a save from the older order keeps what it had: Rift Break from the Sovereign, Phantom Step from the clock', async ({ page }) => {
  const errors = await boot(page, { save: { level: 60, bestStage: 71, equippedAbility: 'phantomStep', bossUnlocks: { eclipseSovereign: true, metronox: true } } });
  expect(await page.evaluate(() => ({ rift: riftEarned(), step: ownsCore('phantomStep'), worn: save.equippedAbility, blade: save.bossUnlocks.kagero, best: save.bestStage, order: save.order })))
    .toEqual({ rift: true, step: true, worn: 'phantomStep', blade: false, best: 71, order: 2 });
  await expect(page.locator('#rvRiftHub')).toBeVisible();
  // and one that starts now earns them where they are
  const next = await page.context().newPage(); await next.addInitScript(() => localStorage.setItem('rhythmVoidSave.v1', JSON.stringify({ order: 2, bestStage: 71, bossUnlocks: { eclipseSovereign: true, metronox: true } })));
  await next.route(analytics, r => r.fulfill({ contentType: 'application/javascript', body: '' })); await next.goto('index.html');
  await next.waitForFunction(() => typeof riftEarned === 'function' && typeof save === 'object');
  expect(await next.evaluate(() => [riftEarned(), ownsCore('phantomStep')])).toEqual([false, false]);
  await next.close(); expect(errors).toEqual([]);
});

// The 150 streak used to launch a stand-alone flight. It keeps its score bonus and does nothing else;
// flights now open at each realm's gate (odyssey.spec.js flies them).
test('a 150 streak keeps its bonus and never opens the retired route', async ({ page }) => {
  const errors = await boot(page);
  await page.click('#startBtn');
  await page.waitForFunction(() => state === 'playing');
  const gained = await page.evaluate(() => {
    combo = 150; comboTier = COMBO_MILESTONES.findIndex(m => m.combo === 150);
    const before = score; checkComboMilestones(); return score - before;
  });
  expect(gained).toBe(4000);
  for (let i = 0; i < 6; i++) {
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => ({ hyper: Hyper.active, bridge: FlightBridge.open, flight: Flight.on })))
      .toEqual({ hyper: false, bridge: false, flight: false });
  }
  // Nothing else in the page can open it either.
  expect(await page.evaluate(() => { Hyper.start(clockNow() - startTime); return Hyper.active; })).toBe(false);
  await expect(page.locator('.rv-flight-scene')).toHaveCount(0);
  expect(errors).toEqual([]);
});
