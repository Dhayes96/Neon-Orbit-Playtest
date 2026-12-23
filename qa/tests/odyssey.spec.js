// v0.5.0 Odyssey: the campaign flies realm to realm, and every boss from Triarch on is a real 3D body in
// a real 3D arena. The picture is new; the fight is not. These tests hold both halves of that.
const { test, expect } = require('@playwright/test');
const { boot } = require('./harness');
const real = (errors) => errors.filter((e) => !/KHR_parallel_shader_compile|GPU stall/i.test(e));

const webgl = (page) => page.evaluate(() => {
  const gl = document.createElement('canvas').getContext('webgl2');
  gl?.getExtension('WEBGL_lose_context')?.loseContext(); return !!gl;
});
async function run(page, save = {}) {
  const errors = await boot(page, { save: { level: 60, hyperTutDone: true, flightDone: true, ...save, settings: { music: true, sfx: true, lowGraphics: false, spaceQuality: 'ultra', ...(save.settings || {}) } } });
  await page.click('#startBtn');
  await page.waitForFunction(() => state === 'playing');
  return errors;
}
// (Ultra: machines without a GPU otherwise start with the flat portraits. static.test.js covers the grades.)
// a steady pair of hands: taps each ring at its own time, and never runs dry
const bot = (page) => page.evaluate(() => { window.__bot ||= setInterval(() => {
  if (state !== 'playing' && state !== 'bossBattle') return;
  energy = 100; const t = clockNow() - startTime;
  for (const n of notes) if (!n.hit && !n.missed && !n.__b && t >= n.hitTime + audioOffset() - .004) { n.__b = 1; handleTap(null, true); break; }
}, 8); });
const GIANTS = { triarch: 'triarch', vantaPrism: 'vantaPrism', eclipseSovereign: 'eclipseSovereign', cyberDragon: 'cyberDragon', ufo: 'ufo', archon: 'archon', mothership: 'mothership', metronox: 'metronox', nullstar: 'nullstar' };
const enter = (page, id) => page.evaluate((id) => {
  const at = { triarch: 30, vantaPrism: 40, eclipseSovereign: 50, metronox: 70, nullstar: 100 }[id];
  if (at) { stage = at; startBossEncounter(at); return; }
  if (id === 'mothership') { stage = 55; Fleet.begin(clockNow() - startTime); return; }
  startSecretGauntlet({ cyberDragon: 'abyss', ufo: 'planet', archon: 'architect' }[id]);
  doomStage = stage = doomCfg.stages; startDragonEncounter();
}, id);

for (const [stage, realm, boss] of [[10, 'home', 'cubex'], [20, 'hexatron', 'hexatron'], [30, 'triarch', 'triarch'], [40, 'vantaPrism', 'vantaPrism'], [50, 'eclipseSovereign', 'eclipseSovereign']]) {
  test(`Stage ${stage}: the gate opens the ${realm} flight, it fights back, and it lands in front of ${boss}`, async ({ page }) => {
    test.setTimeout(240000);
    const errors = await run(page);
    test.skip(!(await webgl(page)), 'needs WebGL 2');
    await page.waitForFunction(() => window.RVCubex?.ready, null, { timeout: 30000 });
    const before = await page.evaluate((n) => { stage = n; combo = 40; const s = score; FirstJump.descend(n); return { score: s, combo, phase: FirstJump.phase, spatial: FirstJump.spatial }; }, stage);
    expect(before).toMatchObject({ phase: 'descent', spatial: true });
    await page.waitForFunction(() => FlightBridge.riding, null, { timeout: 40000 });
    expect(await page.evaluate(() => ({ hyper: Hyper.active, linked: !!document.querySelector('.rv-flight-scene iframe').rvTraining, canvas: document.getElementById('rvFoundry').hidden }))).toEqual({ hyper: false, linked: true, canvas: false });
    // it is a flight you play: it takes the keyboard and it keeps score of what you shoot
    const hud = page.frameLocator('.rv-flight-scene iframe').locator('.stats');
    const first = await hud.innerText();
    await page.keyboard.down('KeyA'); await page.waitForTimeout(1500); await page.keyboard.up('KeyA');
    await expect.poll(() => hud.innerText().catch(() => 'landed'), { timeout: 60000 }).not.toBe(first);
    await page.waitForFunction((id) => bossActive && activeBoss.id === id, boss, { timeout: 150000 });
    const after = await page.evaluate(() => ({ state, phase: FirstJump.phase, bridge: FlightBridge.open, combo, health: bossHealth / bossMaxHealth }));
    expect(after).toMatchObject({ phase: 'base', bridge: false, combo: 40, health: 1 });      // the flight costs nothing and grants nothing
    expect(real(errors)).toEqual([]);
  });
}

for (const id of Object.keys(GIANTS)) {
  test(`${id}: stands in its arena in 3D, fights, and falls`, async ({ page }) => {
    test.setTimeout(150000);
    const errors = await run(page);
    test.skip(!(await webgl(page)), 'needs WebGL 2');
    await page.waitForFunction(() => window.RVCubex?.ready, null, { timeout: 30000 });
    await page.evaluate((k) => RVCubex.titans.prepare(k, false), id);
    await enter(page, id); await bot(page);
    await page.waitForFunction((id) => bossActive && activeBoss.id === id && TitanStage.on, id, { timeout: 45000 });
    await page.waitForFunction(() => state === 'bossBattle', null, { timeout: 45000 });
    await page.waitForTimeout(2500);
    const s = await page.evaluate(() => ({ on: TitanStage.on, failed: RVCubex.titans.failed(activeBoss.id), hidden: document.getElementById('rvFoundry').hidden,
      hit: bossHealth < bossMaxHealth, inFrame: bossX() > 0 && bossX() < W && bossY() > 0 && bossY() < H, target: [tgt.x > 0 && tgt.x < W, tgt.y > 0 && tgt.y < H] }));
    expect(s).toEqual({ on: true, failed: false, hidden: false, hit: true, inFrame: true, target: [true, true] });
    await page.evaluate(() => { if (dodge) dodge.legend = { done: true }; bossHealth = 0; defeatBoss(); });
    await page.waitForTimeout(1200);
    expect(await page.evaluate(() => bossHealth)).toBe(0);
    expect(real(errors)).toEqual([]);
  });
}

test('no WebGL: every boss still arrives, fights and falls with its flat portrait', async ({ page }) => {
  test.setTimeout(150000);
  await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/i.test(k) ? null : get.call(this, k, ...a); }; });
  const errors = await run(page);
  expect(await page.evaluate(() => !!window.RVCubex?.ready)).toBe(false);
  await bot(page);
  for (const [id, at] of [['triarch', 30], ['vantaPrism', 40], ['eclipseSovereign', 50], ['metronox', 70]]) {
    await page.evaluate((n) => { stage = n; startBossEncounter(n); }, at);
    await page.waitForFunction((id) => state === 'bossBattle' && activeBoss.id === id, id, { timeout: 30000 });
    await page.waitForTimeout(700);
    expect(await page.evaluate(() => TitanStage.on)).toBe(false);
    await page.evaluate(() => { bossActive = false; activeBoss = null; state = 'playing'; Flight.abort(); FirstJump.reset(); notes = []; });
  }
  expect(errors, 'a supported way to play: it logs no errors').toEqual([]);
});

test('the picture never moves the fight: aim points, rings and strike times are the same with the 3D stage and without it', async ({ page }) => {
  test.setTimeout(120000);
  await run(page);
  test.skip(!(await webgl(page)), 'needs WebGL 2');
  await page.waitForFunction(() => window.RVCubex?.ready, null, { timeout: 30000 });
  await page.evaluate(() => RVCubex.titans.prepare('triarch', false));
  await enter(page, 'triarch');
  await page.waitForFunction(() => state === 'bossBattle' && dodge && TitanStage.on, null, { timeout: 30000 });
  const same = await page.evaluate(() => {
    const read = (t) => JSON.stringify([bossX(), bossY(), bossR(), tgt.x, tgt.y, targetR, notes.map((n) => [n.hitTime, noteRadius(n, t)]), dodge.atk && dodge.atk.strikes && dodge.atk.strikes.map((s) => [s.at, s.from]), energy, score, bossHealth]);
    const t = clockNow() - startTime, a = read(t); TitanStage.begin(t); TitanStage.campaign(t); FirstJump.backdrop(t); return a === read(t);
  });
  expect(same).toBe(true);
});

test('losing to a giant leaves it standing behind the result, and the next run starts clean', async ({ page }) => {
  test.setTimeout(90000);
  const errors = await run(page);
  test.skip(!(await webgl(page)), 'needs WebGL 2');
  await page.waitForFunction(() => window.RVCubex?.ready, null, { timeout: 30000 });
  await page.evaluate(() => RVCubex.titans.prepare('triarch', false));
  await enter(page, 'triarch');
  await page.waitForFunction(() => state === 'bossBattle' && TitanStage.on, null, { timeout: 30000 });
  await page.waitForTimeout(500);
  // A slow machine can trip the game's own stall pause here. A run never ends while it is paused, so resume first.
  await page.waitForFunction(() => {
    if (state === 'paused') { document.getElementById('pauseResumeBtn').click(); return false; }
    if (state !== 'bossBattle' || !TitanStage.on || !document.getElementById('pauseOverlay').hidden && document.getElementById('pauseOverlay').classList.contains('show')) return false;
    energy = 0; endGame(); return true;
  }, null, { timeout: 30000, polling: 200 });
  await page.waitForSelector('#overScreen:not(.hidden)');
  await page.waitForFunction(() => document.getElementById('rvFoundry').hidden, null, { timeout: 15000 });
  await page.click('#retryBtn');
  await page.waitForFunction(() => state === 'playing' && stage === 1);
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => ({ on: TitanStage.on, covers: TitanStage.covers, boss: bossActive, opacity: document.getElementById('rvFoundry').style.opacity }))).toEqual({ on: false, covers: false, boss: false, opacity: '' });
  expect(real(errors)).toEqual([]);
});

test('a save from before the rename keeps its Triarch core, records and unlocks', async ({ page }) => {
  for (const [was, key] of [['triLaser', 'rhythmVoidSave.v1'], ['laser', 'rhythmVoidSave.v1'], ['pulseGuard', 'neonOrbitSave.v1'], ['basaltSpikes', 'rhythmVoidSave.v1']]) {
    const next = await page.context().newPage();
    await next.route(/googletagmanager/, (r) => r.fulfill({ contentType: 'application/javascript', body: '' }));
    await next.addInitScript(([was, key]) => { localStorage.clear(); localStorage.setItem(key, JSON.stringify({ level: 41, xp: 7, tutorialDone: true, bests: { arcade: 123456 }, bossUnlocks: { cubex: true, hexatron: true, triarch: true }, equippedAbility: was, vibeUnlocks: { cybermetal: true }, settings: { music: false } })); }, [was, key]);
    await next.goto('index.html');
    await next.waitForFunction(() => typeof clockNow === 'function' && typeof save === 'object');
    expect(await next.evaluate(() => ({ core: save.equippedAbility, name: ABILITIES[save.equippedAbility].name, best: save.bests.arcade, level: save.level, tri: save.bossUnlocks.triarch, prism: save.bossUnlocks.vantaPrism, song: save.vibeUnlocks.cybermetal })), was)
      .toEqual({ core: 'triLaser', name: 'Basalt Spikes', best: 123456, level: 41, tri: true, prism: false, song: true });
    await next.close();
  }
});

for (const choice of ['Continue', 'Finish']) {
  test(`Stage 50 is won: ${choice}`, async ({ page }) => {
    test.setTimeout(120000);
    const errors = await run(page);
    await page.evaluate(() => { stage = 50; startBossEncounter(50); });
    await page.waitForFunction(() => bossActive && activeBoss.id === 'eclipseSovereign');
    await page.evaluate(() => { bossHealth = 0; defeatBoss(); });
    await expect(page.locator('#rvSovereignWin')).toBeVisible({ timeout: 45000 });
    expect(await page.evaluate(() => riftEarned())).toBe(true);
    await page.click(choice === 'Continue' ? '#rvWinContinue' : '#rvWinFinish');
    if (choice === 'Continue') {
      await page.waitForFunction(() => state === 'playing' && stage === 51, null, { timeout: 15000 });
      expect(await page.evaluate(() => [bossActive, TitanStage.on])).toEqual([false, false]);
    } else {
      await expect(page.locator('#startBtn')).toBeVisible({ timeout: 15000 });
      await expect(page.locator('#rvRiftHub')).toBeVisible();
    }
    expect(real(errors)).toEqual([]);
  });
}

test('the full lens draws a giant at every size, and a drop in grade keeps the fight going', async ({ page }) => {
  test.setTimeout(150000);
  const errors = await run(page);
  test.skip(!(await webgl(page)), 'needs WebGL 2');
  await page.waitForFunction(() => window.RVCubex?.ready, null, { timeout: 30000 });
  await page.evaluate(() => { RVCubex.titans.grade = 3; return RVCubex.titans.prepare('metronox', false); });
  await bot(page); await enter(page, 'metronox');
  await page.waitForFunction(() => state === 'bossBattle' && TitanStage.on, null, { timeout: 45000 });
  for (const [width, height] of [[390, 844], [844, 390], [820, 1180], [1280, 720]]) {
    await page.setViewportSize({ width, height }); await page.waitForTimeout(1500);
    const lit = await page.evaluate(() => { const c = document.getElementById('rvFoundry'), k = document.createElement('canvas'); k.width = k.height = 32;
      return new Promise((r) => requestAnimationFrame(() => { TitanStage.begin(clockNow() - startTime); const g = k.getContext('2d'); g.drawImage(c, 0, 0, 32, 32); const d = g.getImageData(0, 0, 32, 32).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 24) n++; r({ lit: n / 1024, w: c.clientWidth, h: c.clientHeight }); })); });
    expect(lit).toMatchObject({ w: width, h: height }); expect(lit.lit, `${width}x${height} is not blank`).toBeGreaterThan(.2);
  }
  for (const grade of [2, 1, 0]) {
    await page.evaluate((g) => { RVCubex.titans.grade = g; }, grade); await page.waitForTimeout(900);
    expect(await page.evaluate(() => ({ on: TitanStage.on, state }))).toEqual({ on: grade > 0, state: 'bossBattle' });
  }
  expect(real(errors)).toEqual([]);
});

// v0.5.1: a giant attacks with its own body. The strike is still the game's; the picture has to meet it.
for (const id of Object.keys(GIANTS)) {
  test(`${id}: its attack leaves its own body, and the flat stand-ins stay off the 3D stage`, async ({ page }) => {
    test.setTimeout(150000);
    const errors = await run(page);
    test.skip(!(await webgl(page)), 'needs WebGL 2');
    await page.waitForFunction(() => window.RVCubex?.ready, null, { timeout: 30000 });
    await page.evaluate((k) => RVCubex.titans.prepare(k, false).then(() => {}), GIANTS[id]);
    await enter(page, id); await bot(page);
    await page.waitForFunction(() => bossActive && state === 'bossBattle' && dodge?.atk?.locked && TitanStage.on, null, { timeout: 90000 });
    const shot = await page.waitForFunction(() => { const m = TitanStage.muzzle(); return m && dodge?.atk?.locked ? { m, eye: dodgeEye(), b: [bossX(), bossY(), bossR()], solid: TitanStage.strikes } : null; }, null, { timeout: 60000 }).then((h) => h.jsonValue());
    expect(shot.solid).toBe(true);
    expect(shot.eye).toEqual(shot.m);                                                        // every line of fire starts at the weapon
    expect(Math.hypot(shot.m[0] - shot.b[0], shot.m[1] - shot.b[1])).toBeLessThan(shot.b[2] * 2.4);
    if (id === 'cyberDragon') expect(Math.hypot(shot.m[0] - shot.b[0], shot.m[1] - shot.b[1])).toBeGreaterThan(shot.b[2] * .3);   // its jaws, not its middle
    expect(await page.evaluate(() => _fxErr)).toBe(0);
    expect(real(errors)).toEqual([]);
  });
}

test('Cubex and Hexatron throw their weight into the strike, and only the picture moves', async ({ page }) => {
  test.setTimeout(120000);
  await run(page);
  const seen = await page.evaluate(async () => {
    const out = [];
    for (const n of [10, 20]) {
      stage = n; startBossEncounter(n); bossIntroUntil = 0;
      const t0 = performance.now(); while (!(state === 'bossBattle' && dodge) && performance.now() - t0 < 20000) await new Promise((r) => setTimeout(r, 50));
      const t = 100, b = .5, at = t + 2, s = { at, from: at - 1.5, danger: [0], done: false };
      dodge.atk = { kind: 'crush', K: {}, T: at, b, cb: b, called: true, locked: true, done: false, callAt: at - 2, lockAt: at - 1.5, last: at, from: 1, side: 0, phase: 0, strikes: [s] };
      const aim = [bossX(), bossY()], pose = (d) => { s.done = d >= 0; return TitanStage.pose(at + d); };
      out.push({ far: pose(-1.4), back: pose(-.2), hit: pose(0), gone: pose(.6), still: aim[0] === bossX() && aim[1] === bossY() });
      dodge.atk = null; bossHealth = 1; defeatBoss(); await new Promise((r) => setTimeout(r, 200));
    }
    return out;
  });
  for (const k of seen) {
    expect(k.far.wind + k.far.blow).toBeLessThan(.05); expect(k.back.wind).toBeGreaterThan(.6); expect(k.back.y).toBeLessThan(0);
    expect(k.hit.blow).toBeCloseTo(1, 5); expect(k.hit.x).toBeLessThan(0); expect(k.gone.blow).toBe(0); expect(k.still).toBe(true);
  }
});

test('secret realms and the sectors past 50 show the real craft, solid on every sky', async ({ page }) => {
  test.setTimeout(120000);
  await run(page);
  test.skip(!(await webgl(page)), 'needs WebGL 2');
  await page.waitForFunction(() => window.RVCubex?.ready, null, { timeout: 30000 });
  const solid = await page.evaluate(() => {
    const { hull } = RVCubex.portrait, g = hull.getContext('2d'), a = (x, y) => g.getImageData(hull.width * x | 0, hull.height * y | 0, 1, 1).data[3];
    return { middle: a(.5, .5), wing: a(.24, .53), sky: a(.02, .04) };
  });
  expect(solid).toEqual({ middle: 255, wing: 255, sky: 0 });
  for (const realm of ['abyss', 'planet', 'architect', null]) {
    const got = await page.evaluate(async (realm) => {
      if (realm) startSecretGauntlet(realm); else { startGame(false, 53, true); }
      await new Promise((r) => setTimeout(r, 1200)); energy = 100;
      const real = CanvasRenderingContext2D.prototype.drawImage, used = [];
      CanvasRenderingContext2D.prototype.drawImage = function (src, ...a) { if (src === RVCubex.portrait.hull) used.push([this.globalCompositeOperation, this.globalAlpha]); return real.call(this, src, ...a); };
      draw(clockNow() - startTime); CanvasRenderingContext2D.prototype.drawImage = real;
      return { state, used };
    }, realm);
    expect(got.used.length, String(realm)).toBeGreaterThan(0);
    for (const [mode, alpha] of got.used) { expect(mode).toBe('source-over'); expect(alpha).toBeGreaterThan(.75); }
  }
});
