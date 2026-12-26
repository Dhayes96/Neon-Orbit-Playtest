// The end of the climb (Dennel, Dec 25): Stage 60 the clock, 70 KAGERO and its blade, 80 Nullstar, 90 the
// Mothership, 100 the door to Rift Break. These hold the rules of what is new there, not its looks.
const { test, expect } = require('@playwright/test');
const { boot } = require('./harness');
const real = (errors) => errors.filter((e) => !/KHR_parallel_shader_compile|GPU stall|Failed to load resource/i.test(e));
const FIVE = { cubex: true, hexatron: true, triarch: true, vantaPrism: true, eclipseSovereign: true };

// A player who taps every ring on its time and steps out of every strike that can be stepped out of.
// __still: stands its ground instead, and answers strikes with a tap (the blade's test).
async function fight(page, save = {}) {
  const errors = await boot(page, { save: { level: 80, order: 2, hyperTutDone: true, flightDone: true, tutorialDone: true, bossUnlocks: FIVE, ...save, settings: { music: true, sfx: true, lowGraphics: true, ...(save.settings || {}) } } });
  await page.evaluate(() => startGame(false)); await page.waitForFunction(() => state === 'playing');
  await page.evaluate(() => {
    const q = window.__q = { toasts: [], kinds: {}, broke: 0, death: [], clash: 0, forms: 0, energy: [], lent: null, tapped: 0 };
    const say = window.showToast; window.showToast = function (a, c, b) { q.toasts.push([a, b || '']); return say.apply(this, arguments); };
    const hurt = window.damageBoss; window.damageBoss = function () { const h = bossHealth, r = hurt.apply(this, arguments); q.last = h - bossHealth; return r; };
    setInterval(() => { if ((state === 'playing' || state === 'bossBattle') && !window.__free) energy = Math.max(energy, 60); }, 8);
    // The hands are as good as the game's own clock: whatever is due when a frame begins is done at its exact time,
    // so a machine that drops frames plays the same fight as one that does not.
    const at = (t, f) => { const real = window.clockNow; window.clockNow = () => startTime + t; try { f(); } finally { window.clockNow = real; } };
    const hands = () => {
      if (state !== 'bossBattle' || window.__hands) return; const t = clockNow() - startTime, off = audioOffset(), due = [];
      for (const n of notes) if (!n.hit && !n.missed && !n.__b && t >= n.hitTime + off) due.push([n.hitTime + off, () => { n.__b = 1; if (n.death) q.death.push(n.hitTime); lastTapAt = 0; handleTap(null, true); }]);
      const a = dodge && dodge.atk;
      if (a && a.locked) {
        if (!a.__k) { a.__k = 1; q.kinds[a.kind] = (q.kinds[a.kind] || 0) + 1; } if (dodge.form) q.forms = 1;
        const s = a.strikes.find((x) => !x.done && x.danger && !x.clash && x.danger.includes(dodge.st));
        if (s && !s.__s) {
          if (window.__still) { if (t >= s.at + off) due.push([s.at + off, () => { s.__s = 1; const left = Duel.state.blade ? Duel.state.blade.left : null; lastTapAt = 0; handleTap(null, true); if (Duel.state.blade) (q.blade ||= []).push([left, Duel.state.blade.left, a.hit]); }]); }
          else if (t >= s.at - a.unit * a.b + off) due.push([Math.max(s.from + .02, s.at - a.unit * a.b + off), () => { s.__s = 1; const safe = [0, 1, 2].filter((i) => !s.danger.includes(i)).sort((x, y) => Math.abs(x - dodge.st) - Math.abs(y - dodge.st))[0]; dodgeStep(Math.sign(safe - dodge.st)); }]);
        }
      }
      due.sort((x, y) => x[0] - y[0]).forEach(([when, f]) => at(when, f));
    };
    const tick = window.update; window.update = function () { hands(); return tick.apply(this, arguments); };
  });
  return errors;
}
// Past Stage 50 a win docks like 10-40: what was won goes into the ship, then the pilot sends it on.
async function launch(page, next) {
  await page.waitForFunction(() => { const b = document.getElementById('rvRouteConfirm'); return document.getElementById('rvBridge').classList.contains('show') && b && !b.hidden && !b.disabled && !IrisBridge.installing; }, null, { timeout: 90000 });
  const cabin = await page.evaluate(() => ({ title: document.getElementById('rvBridgeTitle').textContent, voice: document.getElementById('rvCoreVoice').textContent, core: FirstJump.reward || null, prize: FirstJump.prize || null }));
  await page.evaluate(() => document.getElementById('rvRouteConfirm').click());
  await page.waitForFunction((n) => state === 'playing' && stage === n, next, { timeout: 90000 });
  return cabin;
}
const go = (page, n) => page.evaluate((n) => { stage = n; startBossEncounter(n); }, n);

test('the order of the climb: who stands where, what each gives, and nobody at 100', async ({ page }) => {
  const errors = await boot(page);
  const r = await page.evaluate(() => ({ at: BOSS_STAGES, who: BOSS_STAGES.slice(5).map((n) => [BOSSES[n].id, BOSSES[n].ability || null]), every: BOSS_STAGES.every((n) => BOSSES[n].hp > 0 && DODGE_BOSSES[BOSSES[n].id]), hundred: !!BOSSES[100],
    hp: BOSS_STAGES.map((n) => BOSSES[n].hp), cores: ABILITY_ORDER.map((id) => [id, ABILITIES[id].name]).slice(4) }));
  expect(r.at).toEqual([10, 20, 30, 40, 50, 60, 70, 80, 90]);
  expect(r.who).toEqual([['metronox', null], ['kagero', 'phantomStep'], ['nullstar', 'bigBang'], ['mothership', 'starWarrior']]);
  expect([r.every, r.hundred]).toEqual([true, false]);
  expect(r.hp.at(-1), 'the last boss is the longest fight').toBe(Math.max(...r.hp));
  expect(r.cores).toEqual([['eventHorizon', 'Alignment'], ['phantomStep', 'Phantom Step'], ['bigBang', 'The Fold'], ['starWarrior', 'Star-Fleet Command']]);
  expect(errors).toEqual([]);
});

test('KAGERO: Phantom Step is yours on its water, his guard can be broken, the Ronin becomes the Six-Armed Phantom, and he leaves you his blade', async ({ page }) => {
  test.setTimeout(540000);
  const errors = await fight(page, { equippedAbility: 'hexSaw' }); await go(page, 70);
  await page.waitForFunction(() => state === 'bossBattle', null, { timeout: 60000 });
  expect(await page.evaluate(() => [activeBoss.id, abilityId, abReady, Duel.lent, Duel.state.blade, document.getElementById('postureBar').classList.contains('on')]), 'lent for the fight; its own blade is not yours yet').toEqual(['kagero', 'phantomStep', true, true, null, true]);
  await page.waitForFunction(() => state !== 'bossBattle', null, { timeout: 330000 });
  const q = await page.evaluate(() => ({ ...window.__q, state, won: save.bossUnlocks.kagero, posture: document.getElementById('postureBar').classList.contains('on') })), said = q.toasts.map((t) => t[0]);
  expect(q.state).toBe('bossDefeat'); expect(q.won).toBe(true);
  for (const k of ['iai', 'clash', 'flurry', 'mirage', 'twin', 'wheel', 'lastBreath']) expect(q.kinds[k], k).toBeGreaterThan(0);
  expect(said.filter((s) => s === 'GUARD BROKEN').length).toBeGreaterThan(0); const open = said.filter((s) => s === 'GUARD BROKEN').length - q.death.length; expect([0, 1], 'one red ring for every broken guard, unless it falls first').toContain(open);
  expect(said).toContain('DEATHBLOW'); expect(said).toContain('DEFLECT'); expect(q.forms, 'the second form').toBe(1); expect(await page.evaluate(() => [BOSSES[70].subtitle, DODGE_BOSSES.kagero.higher.title])).toEqual(['THE RONIN', 'THE SIX-ARMED PHANTOM']);
  const cabin = await launch(page, 71); expect(cabin.title).toBe('Kagero secured'); expect(cabin.core).toBe('phantomStep'); expect(cabin.voice).toContain('The counter blade flies with you');
  expect(await page.evaluate(() => [abilityId, save.equippedAbility]), 'what he left stays loaded').toEqual(['phantomStep', 'phantomStep']);
  expect(await page.evaluate(() => [Duel.lent, save.dossier.id, document.getElementById('postureBar').classList.contains('on')])).toEqual([false, 'kagero', false]);
  expect(real(errors)).toEqual([]);
});

test('KAGERO is fair: every attack in every phase leaves a way out one step away, and what cannot be stepped out of can be tapped', async ({ page }) => {
  const errors = await boot(page);
  const bad = await page.evaluate(() => { const bad = [];
    for (const kind of ['iai', 'flurry', 'mirage', 'clash', 'twin', 'wheel', 'lastBreath']) for (let phase = 0; phase < 4; phase++) for (const side of [0, 2]) for (const st of [0, 1, 2]) {
      const K = DODGE_KINDS[kind], a = { kind, K, phase, side }, S = K.build(a, st), at = K.clashAt ? K.clashAt(phase) : [];
      for (const [i, s] of S.entries()) {
        if (s.clash) { if (!at.some((k) => Math.abs(k - s.k) < 1e-6)) bad.push([kind, phase, 'a blow with no ring to meet it with', s.k]); continue; }
        if (s.danger && s.danger.length > 2) bad.push([kind, phase, 'nowhere to go', s.k]);
        if (i && !s.clash && !S[i - 1].clash && s.k - S[i - 1].k < .99) bad.push([kind, phase, 'too quick to step', s.k]);
        if (s.dyn && !(s.lead >= .85)) bad.push([kind, phase, 'shown too late', s.k]);
      }
      const first = S[0]; if (first.danger && !first.clash && first.danger.includes(st) && ![st - 1, st + 1].some((x) => x >= 0 && x < 3 && !first.danger.includes(x))) bad.push([kind, phase, st, 'the first step is too far']);
      if (K.span && Math.abs(K.span(phase) - S.at(-1).k) > 1.01) bad.push([kind, phase, 'span', K.span(phase), S.at(-1).k]);
    } return bad; });
  expect(bad).toEqual([]); expect(errors).toEqual([]);
});

test('the blade: with Phantom Step loaded it turns three strikes a fight back on the boss, on the beat only, and rests', async ({ page }) => {
  test.setTimeout(180000);
  const errors = await fight(page, { equippedAbility: 'phantomStep', bossUnlocks: { ...FIVE, kagero: true } });
  await page.evaluate(() => { window.__still = true; }); await go(page, 30);
  await page.waitForFunction(() => state === 'bossBattle', null, { timeout: 60000 });
  expect(await page.evaluate(() => Duel.state.blade.left)).toBe(3);
  await page.waitForFunction(() => window.__q.blade?.length >= 4 || state !== 'bossBattle', null, { timeout: 120000 });
  const q = await page.evaluate(() => window.__q);
  expect(q.blade.slice(0, 3).map((b) => b.slice(0, 2))).toEqual([[3, 2], [2, 1], [1, 0]]);
  expect(q.blade.slice(0, 3).every((b) => !b[2]), 'nothing it turned aside landed').toBe(true);
  if (q.blade[3]) expect(q.blade[3].slice(0, 2), 'spent').toEqual([0, 0]);
  // it is never there without its core, nor before it is won
  const other = await page.evaluate(() => { const seen = {}; const was = abilityId; abilityId = 'hexSaw'; seen.core = Duel.blade(clockNow() - startTime); abilityId = was; return seen; });
  expect(other).toEqual({ core: null });
  await page.evaluate(() => endGame({ toMenu: true })); await page.evaluate(() => { save.bossUnlocks.kagero = false; save.kept.phantomStep = true; startGame(false); });
  await page.waitForFunction(() => state === 'playing', null, { timeout: 30000 }); await go(page, 10); await page.waitForFunction(() => state === 'bossBattle', null, { timeout: 60000 });
  expect(await page.evaluate(() => [abilityId, Duel.state.blade])).toEqual(['phantomStep', null]);
  expect(real(errors)).toEqual([]);
});

test('Alignment: nine clean hits bring three rings into line and fire through them; in the meantime a miss costs nothing', async ({ page }) => {
  test.setTimeout(150000);
  const errors = await fight(page, { equippedAbility: 'eventHorizon' }); await go(page, 30);
  await page.waitForFunction(() => state === 'bossBattle', null, { timeout: 60000 }); await page.waitForTimeout(1500);
  const r0 = await page.evaluate(() => { combo = 40; abReady = true; abStagesLeft = 0; window.__shots = []; const f = fireBossShot; window.fireBossShot = function (kind, dmg) { window.__shots.push([kind, dmg]); return f.apply(this, arguments); }; activateAbility(); return { on: abActive, h: bossHealth, max: bossMaxHealth }; });
  expect(r0.on).toBe(true);
  await page.evaluate(() => { window.__hands = true; window.__m = { c: combo }; });      // hands off: rings go by
  await page.waitForTimeout(3000);
  expect(await page.evaluate(() => [combo >= window.__m.c, abActive]), 'the combo is kept').toEqual([true, true]);
  await page.evaluate(() => { window.__hands = false; });
  await page.waitForFunction(() => window.__shots.some((s) => s[0] === 'beam'), null, { timeout: 40000 });
  await page.waitForFunction(() => !abActive, null, { timeout: 40000 }); await page.waitForTimeout(1200);
  const r1 = await page.evaluate(() => ({ h: bossHealth, said: window.__q.toasts.map((t) => t[0]), left: abStagesLeft, beam: window.__shots.find((s) => s[0] === 'beam')[1] }));
  expect(r1.said).toContain('ALIGNMENT'); expect(r1.beam, 'a real blow').toBeGreaterThanOrEqual(Math.round((40 + r0.max * .022) * .34)); expect(r1.h).toBeLessThan(r0.h - r1.beam); expect(r1.left).toBeGreaterThan(0);
  expect(real(errors)).toEqual([]);
});

test('The Fold: what a boss throws goes in one door and out of the other at its back, and while it is charged it saves your life, once', async ({ page }) => {
  test.setTimeout(120000);
  const errors = await fight(page, { equippedAbility: 'bigBang', bossUnlocks: { ...FIVE, nullstar: true } });
  await page.evaluate(() => { window.__hands = true; }); await go(page, 40);
  await page.waitForFunction(() => state === 'bossBattle', null, { timeout: 60000 });
  await page.evaluate(() => { window.__free = true; abReady = true; abStagesLeft = 0; energy = 0.5; });
  await page.waitForFunction(() => abActive, null, { timeout: 30000 });
  const s = await page.evaluate(() => ({ state, id: abilityId, energy: Math.round(energy), hits: dodge.hits, h: bossHealth }));
  expect(s).toMatchObject({ state: 'bossBattle', id: 'bigBang' }); expect(s.energy).toBeGreaterThan(90);
  await page.waitForFunction(() => !abActive, null, { timeout: 40000 });
  const e = await page.evaluate(() => ({ hits: dodge.hits, h: bossHealth, ready: abReady, said: window.__q.toasts.map((t) => t[0]) }));
  expect(e.hits, 'its attacks went through the door').toBe(s.hits); expect(e.h, 'and came out at its back').toBeLessThan(s.h); expect(e.ready).toBe(false); expect(e.said).toContain('FOLDED');
  await page.evaluate(() => { energy = 0; }); await page.waitForFunction(() => state === 'gameover', null, { timeout: 20000 });      // spent: this time it is over
  expect(real(errors)).toEqual([]);
});

test("a boss's last words are said once, put away, and kept on a screen in the ship", async ({ page }) => {
  test.setTimeout(240000);
  const errors = await fight(page); await go(page, 60);
  await page.waitForFunction(() => state === 'bossBattle', null, { timeout: 60000 });
  await page.evaluate(() => { bossHealth = 0; defeatBoss(); });
  const line = page.locator('#rvCoreVoice'); await expect(line).toBeVisible({ timeout: 60000 }); await expect(line).toContainText('four times'); await expect(line).toContainText('Midnight');
  expect(await page.evaluate(() => document.getElementById('lastWords').hidden), 'said in one place only').toBe(true);
  await expect(line, 'it does not stay').toBeHidden({ timeout: 40000 });
  const cabin = await launch(page, 61); expect([cabin.title, cabin.prize]).toEqual(['Metronox secured', 'overclock']);
  expect(await page.evaluate(() => [save.dossier.id, JSON.parse(localStorage.getItem('rhythmVoidSave.v1')).dossier.id])).toEqual(['metronox', 'metronox']);
  expect(real(errors)).toEqual([]);
});

test('Singularity lights the score board and touches nothing else', async ({ page }) => {
  const errors = await boot(page, { save: { level: 80, tutorialDone: true, settings: { music: true, lowGraphics: true } } });
  await page.evaluate(() => startGame(false)); await page.waitForFunction(() => state === 'playing');
  const r = await page.evaluate(() => { setFeverLevel(2); const a = { waves: shockwaves.length, shake, parts: particles.length }; feverLevel = 2; setFeverLevel(3);
    return { level: feverLevel, waves: shockwaves.length - a.waves, shake: shake - a.shake, parts: particles.length - a.parts, label: comboLabel.textContent, lit: [...document.querySelectorAll('.hud > .panel')].map((p) => getComputedStyle(p).animationName !== 'none') }; });
  expect(r).toEqual({ level: 3, waves: 0, shake: 0, parts: 0, label: 'Singularity ×3', lit: [true, true, true] });
  expect(errors).toEqual([]);
});
