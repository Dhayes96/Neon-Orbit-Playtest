// The Signal: a short opening, then dossiers that open as the guardians fall. Every page shows its words
// on the screen, the tap page answers, the exits work, nothing is given away early, and the hidden word
// still opens what it opens. Plus the story outside it: first words, cores, the Stage 50 ending.
const { test, expect } = require('@playwright/test');
const { boot } = require('./harness');

const OPENING = ['map', 'sealed', 'wake', 'call', 'pulse', 'five', 'stop', 'you'];
const FILES = { cubex: 'cubex', hexatron: 'hexatron', triarch: 'triarch', vantaPrism: 'prism', eclipseSovereign: 'eclipse' };
const open = async (page) => {
  await page.evaluate(() => document.getElementById('loreBtn').click());
  await page.waitForFunction(() => document.querySelector('.sg-ch.on') && document.querySelectorAll('.sg-line button').length > 8, null, { timeout: 20000 });
};
const close = async (page) => {
  await page.evaluate(() => document.querySelector('.sg-x').click());
  await page.waitForFunction(() => document.getElementById('loreScreen').classList.contains('hidden') && !window.__signalOn);
};
const count = (page) => page.evaluate(() => document.querySelectorAll('.sg-line button').length);
const go = (page, i) => page.evaluate((i) => document.querySelectorAll('.sg-line button')[i].click(), i);
const here = (page) => page.evaluate(() => { const c = document.querySelector('.sg-ch.on'); return { id: c.dataset.id, text: c.innerText }; });
const walk = async (page) => { const out = []; for (let i = 0, n = await count(page); i < n; i++) { await go(page, i); out.push(await here(page)); } return out; };

for (const [w, h] of [[390, 844], [844, 390], [820, 1180], [1180, 820], [1366, 768]]) {
  test(`The Signal: every page is on screen at ${w}x${h}`, async ({ page }) => {
    test.setTimeout(180000);
    await page.setViewportSize({ width: w, height: h });
    const errors = await boot(page);
    for (const all of [false, true]) {
      if (all) await page.evaluate((ids) => ids.forEach((id) => { save.bossUnlocks[id] = true; }), Object.keys(FILES));
      await open(page);
      const bad = [];
      for (let i = 0, n = await count(page); i < n; i++) {
        await go(page, i);
        const r = await page.evaluate(() => { const c = document.querySelector('.sg-ch.on'), b = c.getBoundingClientRect(), n = document.querySelector('.sg-line').getBoundingClientRect(), t = document.querySelector('.sg-top p').getBoundingClientRect(); return { id: c.dataset.id, words: c.querySelector('h3').textContent.trim().length, top: Math.round(b.top), bottom: Math.round(b.bottom), ok: b.top >= t.bottom - 1 && b.left >= 0 && b.right <= innerWidth + 1 && b.bottom <= n.top + 2 }; });
        if (!r.ok || r.words < 8) bad.push(r);
      }
      expect(bad).toEqual([]);
      await close(page);
    }
    expect(errors).toEqual([]);
  });
}

test('The Signal: a new pilot sees the opening, one sealed file and the radio, and none of the answers', async ({ page }) => {
  const errors = await boot(page);
  await open(page);
  const pages = await walk(page);
  expect(pages.map((p) => p.id)).toEqual([...OPENING, 'sealedfile', 'radio']);
  const said = pages.map((p) => p.text).join('\n');
  expect(said).not.toMatch(/World Forty-One|cubex|hexatron|triarch|vanta|sovereign|regent|architect|knocked|\bsigned/i);
  expect(said).toMatch(/Stage 10/);
  expect((said.match(/no signal/g) || []).length).toBe(5);
  expect(errors).toEqual([]);
});

test('The Signal: dossiers and radio lines open one at a time as guardians fall', async ({ page }) => {
  test.setTimeout(120000);
  const errors = await boot(page);
  const won = [];
  for (const [boss, file] of Object.entries(FILES)) {
    won.push(file);
    await page.evaluate((id) => { save.bossUnlocks[id] = true; }, boss);
    await open(page);
    const pages = await walk(page), last = won.length === 5;
    expect(pages.map((p) => p.id)).toEqual([...OPENING, ...won, ...(last ? [] : ['sealedfile']), 'radio']);
    const radio = pages.at(-1).text;
    expect((radio.match(/no signal/g) || []).length).toBe(5 - won.length);
    await close(page);
  }
  expect(errors).toEqual([]);
});

test('The Signal: the tap page answers, Play plays, Dossiers opens the files', async ({ page }) => {
  const errors = await boot(page);
  await open(page); await go(page, 4);
  await page.evaluate(() => document.getElementById('sgNext').click());
  expect((await here(page)).id).toBe('pulse');                                   // the first press is the answer
  await page.evaluate(() => document.getElementById('sgNext').click());
  expect((await here(page)).id).toBe('five');
  await go(page, 7); await page.evaluate(() => document.getElementById('sgFiles').click());
  expect((await here(page)).id).toBe('sealedfile');
  expect(await page.evaluate(() => document.querySelector('.sg-top p').textContent)).toBe('Dossiers');
  await go(page, 7); await page.evaluate(() => document.getElementById('sgPlay').click());
  await page.waitForFunction(() => document.getElementById('loreScreen').classList.contains('hidden') && !window.__signalOn);
  expect(errors).toEqual([]);
});

test('The Signal: reduced motion plays no film, and the hidden word still works', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = await boot(page);
  await open(page); await go(page, 6);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => document.querySelectorAll('#sg video').length)).toBe(0);
  await go(page, (await count(page)) - 1); await page.waitForTimeout(500);
  for (let i = 0; i < 4; i++) await page.evaluate(() => document.getElementById('loreSecret').click());
  await page.waitForFunction(() => doomMode && document.getElementById('loreScreen').classList.contains('hidden'), null, { timeout: 10000 });
  expect(errors).toEqual([]);
});

test('The Severance: one timeline, honest cores, and an ending that keeps the last gate shut', async ({ page }) => {
  const errors = await boot(page);
  const s = await page.evaluate(() => ({
    hails: [10, 20, 30, 40, 50].map((n) => [BOSSES[n].subtitle, BOSSES[n].hail]),
    all: document.getElementById('sg').textContent + [10, 20, 30, 40, 50].map((n) => BOSSES[n].hail).join(' '),
    end: document.getElementById('rvSovereignWin').textContent, late: [BOSSES[70].introLine, BOSSES[100].introLine],
    cores: ['quantize', 'hexSaw', 'triLaser', 'prismGuard', 'eventHorizon'].map((id) => ({ id, text: ABILITIES[id].flavor + ' ' + ABILITIES[id].desc, t: ABILITY_TUNING[id] })), hold: ABILITY_HOLD_MS }));
  for (const [sub, said] of s.hails) { expect(sub.length).toBeGreaterThan(5); expect(said.length).toBeGreaterThan(5); expect(said.length).toBeLessThan(44); }
  expect(s.all + s.end).not.toMatch(/voraxis|visitor|archon|metronox|nullstar|project zero|mothership|star-eater/i);
  // the alarm was the first public warning, never the first anyone knew
  expect(s.all).not.toMatch(/first alarm/i); expect(s.all).toMatch(/one hour before the public alarm/);
  expect(s.end).toMatch(/Forty worlds are back/); expect(s.end).toMatch(/forty-first gate stays sealed/); expect(s.end).toMatch(/None of the forty sent it/);
  expect(s.late).toEqual(['THE CLOCK STRIKES SEVENTY', 'THE SONG HAS AN END']);       // the endgame is not decided here
  // what a core promises is what its numbers do
  expect(s.hold).toBe(500);
  for (const c of s.cores) {
    expect(c.text, c.id).toMatch(/for half a second/);
    if (c.id === 'eventHorizon') continue;
    expect(c.text, c.id).toMatch(new RegExp(`${c.t.dur} seconds`)); expect(c.text, c.id).toMatch(new RegExp(`every ${c.t.stages} stages`));
    if (c.t.uses < 999) expect(c.text, c.id).toMatch(new RegExp(`${c.t.uses} (cuts|rings)`));
  }
  expect(errors).toEqual([]);
});

test('a secret realm that is late is dark, never the flat place it used to be', async ({ page }) => {
  test.setTimeout(120000);
  await page.route(/worlds\/cyberDragon\.bin/, async (r) => { await new Promise((k) => setTimeout(k, 9000)); await r.continue().catch(() => {}); });
  const errors = await boot(page);
  await page.waitForFunction(() => window.RVCubex && RVCubex.ready, null, { timeout: 30000 });
  await page.evaluate(() => { save.settings.spaceQuality = 'ultra'; RVCubex.titans.grade = 1; window.__drawn = 0; const w = WorldFX.render; WorldFX.render = function () { window.__drawn++; return w.apply(this, arguments); }; setInterval(() => { energy = 100; }, 20); startDoomMode(); });
  await page.waitForTimeout(7000);
  expect(await page.evaluate(() => [doomMode, window.__drawn, RVCubex.titans.coming('cyberDragon')])).toEqual([true, 0, true]);
  expect(errors).toEqual([]);
});
