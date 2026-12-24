// The Signal: the story screen. Every page shows its words and its film or still, nothing runs off
// the screen, the tap page answers, the exits work, and the hidden word still opens what it opens.
const { test, expect } = require('@playwright/test');
const { boot } = require('./harness');

const open = async (page) => {
  await page.evaluate(() => document.getElementById('loreBtn').click());
  await page.waitForFunction(() => document.querySelector('.sg-ch.on') && document.querySelectorAll('.sg-line button').length === 13, null, { timeout: 20000 });
};
const go = (page, i) => page.evaluate((i) => document.querySelectorAll('.sg-line button')[i].click(), i);

for (const [w, h] of [[390, 844], [844, 390], [1366, 768]]) {
  test(`The Signal: thirteen pages, all on screen at ${w}x${h}`, async ({ page }) => {
    test.setTimeout(180000);
    await page.setViewportSize({ width: w, height: h });
    const errors = await boot(page);
    await open(page);
    const bad = [];
    for (let i = 0; i < 13; i++) {
      await go(page, i);
      await page.waitForFunction((i) => [...document.querySelectorAll('.sg-ch')].findIndex((c) => c.classList.contains('on')) === i, i, { timeout: 8000 });
      const r = await page.evaluate(() => { const c = document.querySelector('.sg-ch.on'), b = c.getBoundingClientRect(), n = document.querySelector('.sg-line').getBoundingClientRect(); return { id: c.dataset.id, words: c.querySelector('h3').textContent.trim().length, ok: b.top >= 0 && b.left >= 0 && b.right <= innerWidth + 1 && b.bottom <= n.top + 2 }; });
      if (!r.ok || r.words < 8) bad.push(r);
    }
    expect(bad).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('The Signal: memories stay locked until their Warden falls', async ({ page }) => {
  const errors = await boot(page);
  await open(page); await go(page, 4);
  const mem = () => page.evaluate(() => document.querySelector('.sg-ch[data-id="time"] .sg-mem').textContent);
  expect(await mem()).toMatch(/Stage 10/);
  await page.evaluate(() => { save.bossUnlocks.cubex = true; document.querySelector('.sg-x').click(); });
  await page.waitForFunction(() => document.getElementById('loreScreen').classList.contains('hidden') && !window.__signalOn);
  await open(page); await go(page, 4);
  expect(await mem()).not.toMatch(/Stage 10/);
  expect(errors).toEqual([]);
});

test('The Signal: reduced motion plays no film, and the hidden word still works', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = await boot(page);
  await open(page); await go(page, 6);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => document.querySelectorAll('#sg video').length)).toBe(0);
  await go(page, 11); await page.waitForTimeout(500);
  for (let i = 0; i < 4; i++) await page.evaluate(() => document.getElementById('loreSecret').click());
  await page.waitForFunction(() => doomMode && document.getElementById('loreScreen').classList.contains('hidden'), null, { timeout: 10000 });
  expect(errors).toEqual([]);
});
