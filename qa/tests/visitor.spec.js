// The Visitor (Dennel, Dec 26): a true secret. He is never on the playfield. He comes to the cockpit window, past Stage 50,
// after a whole minute there; left alone he goes by himself; touched four times he takes you to his fight.
// And past the last guardian the ship stays in open space until the run is over.
const { test, expect } = require('@playwright/test');
const { boot, jump, patient } = require('./harness');
const real = (errors) => errors.filter((e) => !/KHR_parallel_shader_compile|GPU stall|Failed to load resource/i.test(e));
const FIVE = { cubex: true, hexatron: true, triarch: true, vantaPrism: true, eclipseSovereign: true };

async function at(page, stage) {
  await page.evaluate((n) => { startGame(false); stage = n; hitsTotal = stageHitsNeeded(n, diff); score = 4321; }, stage);
  await page.waitForFunction(() => state === 'playing', null, { timeout: 60000 });
  await page.evaluate(() => { clearInterval(window.__fed); window.__fed = setInterval(() => { energy = Math.max(energy, 80); }, 20); });
}
const sit = (page) => page.evaluate(() => { if (state !== 'paused') pauseGame('button'); IrisBridge.open(); return IrisBridge.inCockpit; });
const waited = (page, s) => page.evaluate((s) => { IrisBridge.caller.waited = s; }, s);
const here = (page) => page.evaluate(() => IrisBridge.caller.here);

test('the Visitor: only at the cockpit window, only past Stage 50, only after a minute, and he leaves by himself', async ({ page }) => {
  test.setTimeout(240000);
  const errors = await boot(page, { save: { level: 60, tutorialDone: true, flightDone: true, hyperTutDone: true, bossUnlocks: FIVE, settings: { lowGraphics: true } } });
  await at(page, 45); expect(await sit(page)).toBe(true); await waited(page, 200); await page.waitForTimeout(2500);
  expect(await here(page), 'not before the crown').toBe(false); expect(await page.evaluate(() => IrisBridge.caller.waited), 'nor does the time count').toBe(0);
  await at(page, 55); await page.waitForTimeout(400); expect(await page.evaluate(() => typeof realmPlanet), 'never on the playfield').toBe('undefined');
  expect(await sit(page)).toBe(true); await page.waitForFunction(() => IrisBridge.caller.waited > 2, null, { timeout: 30000 }); expect(await here(page)).toBe(false);
  await waited(page, 58); await page.click('#rvIrisBack'); await sit(page); await page.waitForTimeout(3000);
  expect(await here(page), 'leaving the window starts the minute again').toBe(false); expect(await page.evaluate(() => IrisBridge.caller.waited)).toBeLessThan(20);
  await waited(page, 59); await page.waitForFunction(() => IrisBridge.caller.here, null, { timeout: 60000 });
  await page.waitForFunction(() => { const q = RVIris.strangerAt(); return q && q.x > 0 && q.x < innerWidth && q.y > 0 && q.y < innerHeight * .62; }, null, { timeout: 20000 });
  await page.waitForFunction(() => !IrisBridge.caller.present, null, { timeout: 90000 });                                  // nobody touched him
  expect(await page.evaluate(() => [state, stage, score, doomMode, IrisBridge.inCockpit]), 'the run is as it was').toEqual(['paused', 55, 4321, false, true]);
  expect(await page.evaluate(() => IrisBridge.caller.waited), 'and he does not come straight back').toBeLessThan(30);
  expect(real(errors)).toEqual([]);
});

test('the Visitor: four touches and he takes you with him, and the run you were on is kept', async ({ page }) => {
  test.setTimeout(240000);
  const errors = await boot(page, { save: { level: 60, tutorialDone: true, flightDone: true, hyperTutDone: true, bossUnlocks: FIVE, settings: { lowGraphics: true } } });
  await at(page, 62); await sit(page); await waited(page, 59); await page.waitForFunction(() => IrisBridge.caller.here, null, { timeout: 60000 }); await page.waitForTimeout(1800);
  for (let i = 1; i <= 4; i++) {
    // where he is now, and a finger there, in one go: a machine that draws a frame a second would let him slip away in between
    await page.waitForFunction((i) => {
      const c = IrisBridge.caller, q = RVIris.strangerAt(), look = document.getElementById('rvIrisLook'), r = look.getBoundingClientRect(); if (!q || !c.here || c.clock - (window.__t || -9) < .5) return false; window.__t = c.clock;
      const at = { bubbles: true, pointerId: 5, isPrimary: true, button: 0, clientX: r.left + q.x, clientY: r.top + q.y }; for (const k of ['pointerdown', 'pointerup']) look.dispatchEvent(new PointerEvent(k, at)); return c.touched === i;
    }, i, { timeout: 60000 });
    if (i < 4) expect(await page.evaluate(() => state)).toBe('paused');
  }
  await page.waitForFunction(() => doomMode && state === 'playing', null, { timeout: 60000 });
  expect(await page.evaluate(() => [doomCfg.id, stage, IrisBridge.visible, IrisBridge.busy, document.getElementById('pauseOverlay').classList.contains('show')])).toEqual(['planet', 1, false, false, false]);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('rhythmVoidSave.v1')).bests.arcade), 'the run went into the book first').toBeGreaterThanOrEqual(4321);
  expect(real(errors)).toEqual([]);
});

test('past the last guardian the ship stays in open space', async ({ page }) => {
  test.setTimeout(420000);
  const errors = await boot(page, { save: { level: 95, tutorialDone: true, flightDone: true, hyperTutDone: true, equippedAbility: 'hexSaw', bossUnlocks: { ...FIVE, metronox: true, kagero: true, nullstar: true }, settings: { lowGraphics: true } } });
  expect(await page.evaluate(() => [50, 60, 70, 80, 90, 91, 100, 101, 140, 999].map((n) => RVRealm.worldFor(n).id))).toEqual(['eclipseSovereign', 'metronox', 'kagero', 'nullstar', 'mothership', 'deep', 'deep', 'deep', 'deep', 'deep']);
  test.skip(!(await page.evaluate(() => !!window.RVCubex?.ready)), 'the jump needs WebGL');
  await patient(page); await at(page, 90); await page.evaluate(() => startBossEncounter(90)); await page.waitForFunction(() => state === 'bossBattle', null, { timeout: 90000 });
  await page.evaluate(() => { if (dodge) dodge.legend = { done: true }; bossHealth = 0; defeatBoss(); });
  await page.waitForFunction(() => IrisBridge.routeLocked, null, { timeout: 120000 }); await expect(page.locator('#rvRouteSummary')).toHaveText('Next · Open Space');
  await jump(page, 91);
  await page.waitForFunction(() => state === 'playing' && window.RVCubex.realm === 'deep', null, { timeout: 90000 });
  expect(await page.evaluate(() => [RVCubex.realm, FirstJump.painted])).toEqual(['deep', false]);
  // ten stages on, and ten more: nothing calls it back
  for (const n of [100, 101, 111]) {
    await page.evaluate((n) => { save.hundred = true; hitsTotal = stageHitsNeeded(n, diff); stageUp(n); }, n); await page.waitForFunction(() => state === 'playing', null, { timeout: 60000 }); await page.waitForTimeout(1200);
    expect(await page.evaluate(() => [stage, state, FirstJump.cinematic, bossActive, RVRealm.worldFor(stage).id])).toEqual([n, 'playing', false, false, 'deep']);
  }
  expect(real(errors)).toEqual([]);
});
