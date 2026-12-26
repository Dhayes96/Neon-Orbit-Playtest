// v0.5.0 Odyssey: the campaign flies realm to realm, and every boss from Triarch on is a real 3D body in
// a real 3D arena. The picture is new; the fight is not. These tests hold both halves of that.
const { test, expect } = require('@playwright/test');
const { boot } = require('./harness');
const real = (errors) => errors.filter((e) => !/KHR_parallel_shader_compile|GPU stall/i.test(e));

const webgl = (page) => page.evaluate(() => {
  const gl = document.createElement('canvas').getContext('webgl2');
  gl?.getExtension('WEBGL_lose_context')?.loseContext(); return !!gl;
});
// 3D all the way, with the dials that only cost time on a processor turned down: these check what happens, not how it looks
const LEAN = { preset: 'custom', from: 'ultra', own: { res: 0.4, aa: 0, world: 'light', mirror: 0, glow: 100, parts: 0.4, blur: false, shafts: false } };
// A player whose game pauses itself after a freeze presses Resume. A machine that draws 3D on its processor can freeze
// for seconds, so the tests press it too, and say in the log how often and why.
const patient = (page) => page.evaluate(() => {
  window.__pauses = [];
  setInterval(() => {
    if (state !== 'paused' || !pauseInfo || pauseInfo.countdownStart || !['freeze', 'audio'].includes(pauseInfo.reason)) return;
    window.__pauses.push(pauseInfo.reason); requestResume();
  }, 200);
});
test.afterEach(async ({ page }, info) => {
  const pauses = await page.evaluate(() => window.__pauses || []).catch(() => []);
  if (pauses.length) console.log(`the game paused itself ${pauses.length}x (${[...new Set(pauses)].join(', ')}) in: ${info.title}`);
});
async function run(page, save = {}) {
  const errors = await boot(page, { save: { level: 60, hyperTutDone: true, flightDone: true, ...save, settings: { music: true, sfx: true, lowGraphics: false, spaceQuality: 'ultra', gfx: LEAN, ...(save.settings || {}) } } });
  await patient(page);
  // nobody taps in most of these: the run must not run dry before the test is through, however long the machine takes
  await page.evaluate(() => {
    const end = window.__end = window.endGame; window.__fed = setInterval(() => { if (state === 'playing' || state === 'bossBattle') energy = 100; }, 8);
    window.endGame = function (o) { if (window.__fed && !(o && o.toMenu) && energy <= 0) { energy = 100; return; } return end.apply(this, arguments); };
  });
  await page.click('#startBtn');
  await page.waitForFunction(() => state === 'playing');
  return errors;
}
// (Ultra: machines without a GPU otherwise start with the flat portraits. static.test.js covers the grades.)
// a steady pair of hands: taps each ring at its own time, and never runs dry
// (without a graphics chip one 3D frame can take over a second; every ring it swallows must not end the run mid-frame)
const bot = (page) => page.evaluate(() => { const end = window.endGame;
  if (!window.__bot) window.endGame = function (o) { if (!(o && o.toMenu) && energy <= 0) { energy = 100; return; } return end.apply(this, arguments); };
  window.__bot ||= setInterval(() => {
  if (state !== 'playing' && state !== 'bossBattle') return;
  energy = 100; const t = clockNow() - startTime;
  for (const n of notes) if (!n.hit && !n.missed && !n.__b && t >= n.hitTime + audioOffset() - .004) { n.__b = 1; handleTap(null, true); break; }
}, 8); });
const GIANTS = { triarch: 'triarch', vantaPrism: 'vantaPrism', eclipseSovereign: 'eclipseSovereign', cyberDragon: 'cyberDragon', ufo: 'ufo', archon: 'archon', mothership: 'mothership', metronox: 'metronox', kagero: 'kagero', nullstar: 'nullstar' };
const enter = (page, id) => page.evaluate((id) => {
  const at = { triarch: 30, vantaPrism: 40, eclipseSovereign: 50, metronox: 60, kagero: 70, nullstar: 80 }[id];
  if (at) { stage = at; startBossEncounter(at); return; }
  if (id === 'mothership') { stage = 90; Fleet.begin(clockNow() - startTime); return; }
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
    await page.waitForFunction(() => state === 'bossBattle' && bossHealth < bossMaxHealth, null, { timeout: 45000 });
    await page.waitForTimeout(500);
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
  for (const [id, at] of [['triarch', 30], ['vantaPrism', 40], ['eclipseSovereign', 50], ['metronox', 60], ['kagero', 70]]) {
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
  // (a run never ends while it is paused)
  await page.waitForFunction(() => {
    if (state !== 'bossBattle' || !TitanStage.on) return false;
    clearInterval(window.__fed); window.__fed = 0; energy = 0; endGame(); return true;
  }, null, { timeout: 45000, polling: 100 });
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
    expect(await page.evaluate(() => [riftEarned(), ownsCore('eventHorizon')]), 'its core, and not Rift Break yet').toEqual([false, true]);
    await page.click(choice === 'Continue' ? '#rvWinContinue' : '#rvWinFinish');
    if (choice === 'Continue') {
      await page.waitForFunction(() => state === 'playing' && stage === 51, null, { timeout: 15000 });
      expect(await page.evaluate(() => [bossActive, TitanStage.on])).toEqual([false, false]);
    } else {
      await expect(page.locator('#startBtn')).toBeVisible({ timeout: 15000 });
      await expect(page.locator('#rvRiftHub')).toBeHidden();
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
  await page.evaluate(() => { save.settings.gfx = { preset: 'ultra' }; RVGraphics.apply(); });   // everything on, for this one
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
      const inWorld = () => TitanStage.hull; draw(clockNow() - startTime); CanvasRenderingContext2D.prototype.drawImage = real;
      return { state, used, modelled: inWorld() };
    }, realm);
    // once the world of that sector's owner is in, the craft is the 3D model itself
    expect(got.used.length > 0 || got.modelled, String(realm)).toBe(true);
    for (const [mode, alpha] of got.used) { expect(mode).toBe('source-over'); expect(alpha).toBeGreaterThan(.75); }
  }
});

// ---- Two bodies. Half beaten, three of the bosses change into a higher form.
const HIGHER = { cyberDragon: 'THE HYDRA', archon: 'THE TRIBUNAL', nullstar: 'THE DEVOURER' };
for (const [id, title] of Object.entries(HIGHER)) {
  test(`${id}: changes into its higher form half way, fairly, and starts whole the next time`, async ({ page }) => {
    test.setTimeout(150000);
    const errors = await run(page);
    test.skip(!(await webgl(page)), 'needs WebGL 2');
    await page.waitForFunction(() => window.RVCubex?.ready, null, { timeout: 30000 });
    await bot(page);
    await page.evaluate((id) => { const real = RVCubex.duel; RVCubex.duel = (v) => { window.__seen = v.titan; return real(v); }; return RVCubex.titans.prepare(id, false).then(() => {}); }, id);
    await enter(page, id);
    await page.waitForFunction(() => state === 'bossBattle' && TitanStage.on, null, { timeout: 40000 });
    expect(await page.evaluate(() => [dodge.form, dodge.asc])).toEqual([0, null]);
    // one enormous hit cannot skip it: it holds until it has changed, and its last phase has to wait
    const held = await page.evaluate(() => { damageBoss(bossMaxHealth, true, true); return { hp: bossHealth / bossMaxHealth, phase: bossPhase, asc: dodge.asc, state }; });
    expect(held.hp).toBeGreaterThan(0.40); expect(held.hp).toBeLessThan(0.42);
    expect(held).toMatchObject({ phase: 1, asc: 'pending', state: 'bossBattle' });
    // while it changes nothing strikes, the rings keep coming, and the picture has both bodies to draw
    await page.waitForFunction(() => dodge.asc && dodge.asc.t1, null, { timeout: 40000 });
    const mid = await page.evaluate(() => new Promise((go) => { const out = { atk: 0, rings: 0, u: 0 }, tick = () => { if (!dodge || dodge.form) return go(out); if (dodge.atk) out.atk++; if (notes.some((n) => !n.hit && !n.missed)) out.rings++; if (window.__seen?.asc) out.u = Math.max(out.u, window.__seen.asc.u); requestAnimationFrame(tick); }; tick(); }));
    expect(mid.atk).toBe(0); expect(mid.rings).toBeGreaterThan(0); expect(mid.u).toBeGreaterThan(0.4);
    const up = await page.evaluate(() => ({ form: dodge.form, asc: dodge.asc, title: document.getElementById('bossSub').textContent, hp: bossHealth / bossMaxHealth }));
    expect(up).toMatchObject({ form: 1, asc: null, title }); expect(up.hp).toBeGreaterThan(held.hp);
    await page.waitForFunction(() => window.__seen?.form === 1 && !window.__seen.asc, null, { timeout: 10000 });
    // its first attack is one only the higher form has
    await page.waitForFunction(() => dodge.atk, null, { timeout: 20000 });
    expect(await page.evaluate(() => ['crossfire', 'rolling', 'tip', 'counterweight', 'grasp', 'undertow'].includes(dodge.atk.kind))).toBe(true);
    // the same boss again, in the same sitting: whole, alive and in its first body
    await page.waitForFunction(() => state === 'bossBattle', null, { timeout: 30000 });   // (not in the middle of a pause)
    await page.evaluate(() => { returnToMenu(); window.__seen = null; });
    await page.click('#startBtn'); await page.waitForFunction(() => state === 'playing');
    await enter(page, id);
    await page.waitForFunction(() => window.__seen, null, { timeout: 40000 });
    expect(await page.evaluate(() => [window.__seen.form, window.__seen.asc, window.__seen.dead])).toEqual([0, null, null]);
    expect(real(errors)).toEqual([]);
  });
}

test('every new attack leaves a way out one step at a time, from any spot', async ({ page }) => {
  await boot(page);
  const stuck = await page.evaluate(() => {
    const bad = [], keep = dodge;
    for (const kind of ['crossfire', 'rolling', 'tip', 'counterweight', 'grasp', 'undertow']) for (const phase of [1, 2, 3]) for (const side of [0, 2]) for (const from of [0, 1, 2]) {
      const K = DODGE_KINDS[kind], S = K.build({ kind, phase, side }, from);
      if (S.at(-1).k !== K.span(phase)) bad.push([kind, phase, 'its length does not match its plan']);
      // walk it: a step takes a moment, a shut or burning spot cannot be entered, a drag puts you where it wants
      const step = 0.2, end = S.at(-1).k;
      const walk = (k, at, S) => {
        if (k > end + 0.001) return true;
        const now = Math.round(k * 10) / 10;
        let list = S;
        for (const s of S) {
          if (s.drag && Math.abs(s.k - s.drag - now) < 0.051) at = s.danger[0];
          if (s.dyn === 'track' && Math.abs(s.k - s.lead - now) < 0.051) { list = list.map((x) => x === s ? { ...s, danger: [at] } : x); }
        }
        const burning = (i) => list.some((s) => s.danger && s.linger && s.danger.includes(i) && now >= s.k && now < s.k + s.linger);
        const shut = (i) => list.some((s) => s.holds && s.holds.includes(i) && now >= s.k && now < s.k + s.hold);
        for (const s of list) if (Math.abs(s.k - now) < 0.051 && s.danger && s.danger.includes(at)) return false;
        if (burning(at)) return false;
        for (const next of [at, at - 1, at + 1]) {
          if (next < 0 || next > 2 || next !== at && (shut(next) || shut(at) || burning(next))) continue;
          if (walk(Math.round((k + step) * 10) / 10, next, list)) return true;
        }
        return false;
      };
      if (!walk(-3, from, S)) bad.push([kind, phase, side, from, 'no way through']);
    }
    void keep; return bad;
  });
  expect(stuck).toEqual([]);
});

test('Hexatron throws its own blades: they leave the wheel, land on the strike and come home', async ({ page }) => {
  test.setTimeout(90000);
  const errors = await run(page);
  await bot(page);
  await page.evaluate(() => { stage = 20; startBossEncounter(20); });
  await page.waitForFunction(() => state === 'bossBattle' && dodge.atk && dodge.atk.locked, null, { timeout: 40000 });
  const r = await page.evaluate(() => {
    const a = dodge.atk, on = (t) => dodgeSaws(t), all = a.strikes.map((s) => ({ hit: on(s.at).filter((f) => Math.abs(f.to) < 1e-6).map((f) => f.lane).sort(), danger: [...s.danger].sort() })), last = a.strikes.at(-1).at;
    const during = []; for (let t = a.T - 1; t < last + 1; t += 0.02) { const p = on(t).map((f) => f.plate); if (new Set(p).size !== p.length) during.push(t); }
    return { all, twice: during, before: on(a.T - 0.8).length, after: on(last + 1).length };
  });
  for (const s of r.all) expect(s.hit).toEqual(s.danger);        // a blade on every spot it takes, and nowhere else
  expect(r.twice).toEqual([]);                                     // no blade is ever in two places
  expect([r.before, r.after]).toEqual([0, 0]);
  await page.waitForFunction(() => !dodge.atk || dodge.atk.done, null, { timeout: 20000 });
  expect(real(errors)).toEqual([]);
});

test('every core and every power has its picture, and the loadout shows them', async ({ page }) => {
  test.setTimeout(180000);
  const errors = await boot(page, { save: { bossUnlocks: { cubex: true, hexatron: true, triarch: true, vantaPrism: true, eclipseSovereign: true, metronox: true, kagero: true, nullstar: true, fleet: false } } });
  test.skip(!(await webgl(page)), 'needs WebGL 2');
  await page.waitForFunction(() => window.RVCubex?.ready, null, { timeout: 30000 });
  await page.evaluate(() => { const s = RVCubex.trophies; s.want(...ABILITY_ORDER, ...Object.values(s.GEAR).flat(), 'disc'); });
  await page.waitForFunction(() => RVCubex.trophies.pending === 0, null, { timeout: 150000 });
  const blank = await page.evaluate(() => {
    const s = RVCubex.trophies, ink = (c) => { const g = document.createElement('canvas').getContext('2d'); g.canvas.width = g.canvas.height = 32; g.drawImage(c, 0, 0, 32, 32); const d = g.getImageData(0, 0, 32, 32).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++; return n; };
    return [...ABILITY_ORDER.filter((id) => !s.core(id) || ink(s.core(id).frames[0]) < 60), ...[...Object.values(s.GEAR).flat(), 'disc'].filter((id) => !s.part(id) || ink(s.part(id).img) < 60)];
  });
  expect(blank).toEqual([]);
  await page.evaluate(() => { showScreen('settings'); refreshSettings(); });
  await expect.poll(() => page.locator('#abilityGrid canvas.ab-core').count()).toBe(7);
  expect(real(errors)).toEqual([]);
});

// The world is up before the first ring. Machines without a graphics chip never wait, so the test plays both parts:
// a real chip, and a world that is still on its way.
const slowWorld = async (page) => {
  const errors = await boot(page, { save: { level: 60, hyperTutDone: true, flightDone: true, tutorialDone: true, settings: { music: true, lowGraphics: false } } });
  await page.waitForFunction(() => window.RVCubex?.ready); await patient(page);
  await page.evaluate(() => { window.__up = false; window.RVCubex = Object.create(window.RVCubex, { slow: { value: false }, up: { get: () => window.__up } }); });
  return errors;
};
const seen = (page) => page.evaluate(() => ({ state, rings: notes.length, energy, misses: runStats.misses, waiting: TitanStage.arriving, t: clockNow() - startTime }));
test('a run opens on its world: no ring, no drain and no miss before the land is there', async ({ page }) => {
  const errors = await slowWorld(page);
  await page.evaluate(() => startGame(false)); await page.waitForTimeout(2500);
  // a long freeze while the world is still coming is no reason to pause: nothing is in play
  await page.evaluate(() => { const end = performance.now() + 3400; while (performance.now() < end); }); await page.waitForTimeout(600);
  expect(await page.evaluate(() => window.__pauses)).toEqual([]);
  const wait = await seen(page); expect(wait).toMatchObject({ state: 'levelup', rings: 0, misses: 0, waiting: true }); expect(wait.energy).toBe(100);
  await page.evaluate(() => { window.__first = null; const end = setInterval(() => { if (notes.length) { window.__first = notes[0].hitTime - (clockNow() - startTime); clearInterval(end); } }, 4); window.__up = true; });
  await page.waitForFunction(() => state === 'playing' && window.__first !== null);
  expect(await page.evaluate(() => window.__first / leadTime), 'the first ring comes with its full approach').toBeGreaterThan(0.6);
  expect((await seen(page)).waiting).toBe(false);
  // the next run finds the world standing: nothing to wait for
  await page.evaluate(() => startGame(false)); expect((await seen(page)).state).toBe('playing');
  expect(real(errors)).toEqual([]);
});
test('a world that never arrives does not keep the player waiting for ever, and pausing the wait is safe', async ({ page }) => {
  const errors = await slowWorld(page);
  await page.evaluate(() => startGame(false)); await page.waitForTimeout(600);
  await page.evaluate(() => pauseGame()); await page.waitForTimeout(600); expect((await seen(page)).state).toBe('paused');
  await page.evaluate(() => requestResume());
  await page.waitForFunction(() => state === 'playing', null, { timeout: 30000 });
  await page.waitForFunction(() => notes.length > 0); expect(real(errors)).toEqual([]);
});

// From the cockpit you can turn all the way round, and what is outside is the place you are in.
const sit = async (page) => {
  await page.waitForFunction(() => { if (state === 'paused') { if (pauseInfo.reason !== 'manual') { requestResume(); return false; } return true; } pauseGame('manual'); return state === 'paused'; }, null, { timeout: 60000 });
  await page.locator('#pauseOverlay button', { hasText: /enter cockpit/i }).click();
  await page.waitForFunction(() => document.getElementById('rvBridge').classList.contains('show'));
};
test('Stage 1 from the cockpit: there is ground in every direction', async ({ page }) => {
  test.setTimeout(150000);
  const errors = await run(page);
  test.skip(!(await webgl(page)), 'needs WebGL 2');
  await page.waitForFunction(() => window.RVCubex?.up && RVCubex.realm === 'home' && FirstJump.spatial, null, { timeout: 60000 });
  await page.waitForTimeout(1500); await sit(page);
  const light = await page.evaluate(() => {
    const cv = document.getElementById('rvFoundry'), t = document.createElement('canvas'); t.width = 24; t.height = 50;
    const x = t.getContext('2d', { willReadFrequently: true }), out = [];
    for (let yaw = -2; yaw < 2; yaw += 0.5) {
      RVCubex.seat(innerWidth, innerHeight, yaw, 0, 0, 'pause'); x.drawImage(cv, 0, 0, 24, 50);
      const d = x.getImageData(0, 26, 24, 2).data; let low = 1e9;                 // just above the dashboard
      for (let c = 0; c < 24; c += 4) { let s = 0; for (let i = 0; i < 4; i++) s += d[(c + i) * 4] + d[(c + i) * 4 + 1] + d[(c + i) * 4 + 2]; low = Math.min(low, s / 12); }
      out.push(Math.round(low));
    }
    return out;
  });
  console.log('ground by direction', light.join(' '));
  expect(light.filter((v) => v < 20).length, `dark directions in ${light}`).toBeLessThanOrEqual(1);   // the canyon behind is allowed to be dark
  expect(real(errors)).toEqual([]);
});
test('Metronox from the cockpit: his own hall, dark until it has come, never another place', async ({ page }) => {
  test.setTimeout(200000);
  let open; const gate = new Promise((k) => { open = k; });
  await page.route(/worlds\/metronox\.bin/, async (r) => { await gate; await r.continue().catch(() => {}); });
  const errors = await run(page, { level: 60 });
  test.skip(!(await webgl(page)), 'needs WebGL 2');
  await page.waitForFunction(() => window.RVCubex?.ready, null, { timeout: 30000 });
  await enter(page, 'metronox'); await page.waitForFunction(() => state === 'bossBattle', null, { timeout: 60000 });
  await sit(page); await page.waitForTimeout(1500);
  const view = () => page.evaluate(() => ({ world: document.getElementById('rvBridge').classList.contains('rv-live-world'), hall: RVCubex.hall, hidden: document.getElementById('rvFoundry').hidden }));
  expect(await view()).toEqual({ world: true, hall: false, hidden: true });
  open();
  await expect.poll(view, { timeout: 90000 }).toEqual({ world: true, hall: true, hidden: false });
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  await page.evaluate(() => requestResume()); await page.waitForFunction(() => state === 'bossBattle', null, { timeout: 60000 });
  expect(real(errors)).toEqual([]);
});
test('cores switch in the cockpit: on the dial, in their cradles, and never while a power runs', async ({ page }) => {
  test.setTimeout(200000);
  const errors = await run(page, { equippedAbility: 'quantize', bossUnlocks: { cubex: true, hexatron: true, triarch: true, vantaPrism: true } });
  test.skip(!(await webgl(page)), 'needs WebGL 2');
  const now = () => page.evaluate(() => [abilityId, abStagesLeft, abReady]);
  await page.waitForFunction(() => window.RVCubex?.ready && abilityId === 'quantize', null, { timeout: 60000 });
  await page.evaluate(() => { tickAbilityStages(); tickAbilityStages(); }); expect(await now()).toEqual(['quantize', 2, false]);
  await sit(page); await expect(page.locator('#rvRouteOptions [data-rv-core]')).toContainText('Core 1 / 4');
  await page.waitForFunction(() => RVIris.round(), null, { timeout: 60000 });          // the cabin itself, not the drawn one that stands in for it
  // the arrows only look; the key puts it in, and you watch it go
  const key = page.locator('#rvRouteOptions [data-rv-core]'), going = () => page.evaluate(() => IrisBridge.installing);
  // a slow machine can be through the whole scene before the next question reaches it: every one that starts is written down
  await page.evaluate(() => { const b = document.getElementById('rvBridge'); window.__went = []; new MutationObserver(() => { const id = IrisBridge.installing; if (b.classList.contains('rv-installing') && id && __went.at(-1) !== id) __went.push(id); }).observe(b, { attributes: true, attributeFilter: ['class'] }); });
  const went = () => page.evaluate(() => window.__went);
  await page.click('#rvCoreNext'); expect(await now()).toEqual(['quantize', 2, false]); await expect(key).toContainText(/tap to load/i);
  await expect(page.locator('#rvAlloyHint')).toHaveText('Hex Saw · 3 stages to charge');
  await key.click(); expect(await now()).toEqual(['hexSaw', 3, false]); expect(await went()).toEqual(['hexSaw']);
  await expect.poll(() => page.evaluate(() => document.getElementById('rvIrisPanel').inert || !IrisBridge.installing), { timeout: 15000 }).toBe(true);
  await expect.poll(going, { timeout: 30000 }).toBe(null);
  await expect(page.locator('#rvAlloyHint')).toHaveText('Hex Saw loaded · 3 stages to charge');
  expect(await page.evaluate(() => [shipCore(), RVCubex.portrait.core])).toEqual(['hexSaw', 'hexSaw']);
  await expect(page.locator('#rvFlightCharge')).toHaveText('2 / 5');
  // turn to the right, where the next cradle stands, and tap the core in it
  await page.focus('#rvIrisLook'); let spot = null;
  for (let i = 0; i < 14 && !spot; i++) {
    await page.keyboard.press('ArrowRight'); await page.waitForTimeout(400);
    spot = await page.evaluate(() => { const r = document.getElementById('rvIrisLook').getBoundingClientRect(), panel = document.getElementById('rvIrisPanel');
      for (let y = 40; y < r.height - 40; y += 10) for (let x = 40; x < r.width - 40; x += 10) { const id = RVIris.coreAt(x, y), over = document.elementFromPoint(r.left + x + 8, r.top + y + 8); if (id && id !== abilityId && !panel.contains(over)) return [r.left + x + 8, r.top + y + 8, id]; }
      return null; });
  }
  expect(spot, 'a core in reach').not.toBeNull();
  await page.mouse.click(spot[0], spot[1]); expect((await now())[0]).toBe(spot[2]); expect(await went()).toEqual(['hexSaw', spot[2]]);
  // enough: a tap ends it, and it is in all the same
  await page.waitForTimeout(500); await page.mouse.click(300, 200); await expect.poll(going).toBe(null); expect((await now())[0]).toBe(spot[2]);
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  await page.evaluate(() => requestResume()); await page.waitForFunction(() => state === 'playing', null, { timeout: 60000 });
  expect(await page.evaluate(() => [save.equippedAbility, document.getElementById('abilityStatus').classList.contains('show')])).toEqual([spot[2], true]);
  // a running power keeps its core
  await page.evaluate(() => { abReady = true; activateAbility(); }); expect(await page.evaluate(() => abActive)).toBe(true);
  await sit(page); await page.click('#rvCoreNext'); await key.click(); expect((await now())[0]).toBe(spot[2]); expect(await going()).toBe(null);
  await expect(page.locator('#rvAlloyHint')).toContainText('still running');
  expect(real(errors)).toEqual([]);
});
test('Midnight, Relic and Tempest are won from their bosses, once, and the choice is kept', async ({ page }) => {
  test.setTimeout(300000);
  const errors = await run(page, { level: 1 });
  expect(await page.evaluate(() => UFOS.map((u) => u.won()))).toEqual([true, true, false, false, false]);
  expect(await page.evaluate(() => { save.craft = 'relic'; const flown = craftFinish(); save.craft = 'saucer'; return flown; }), 'a finish that has not been won is never flown').toBe(0);
  const fall = async (at) => {
    await page.evaluate((n) => { stage = n; if (n === 90) { Fleet.begin(clockNow() - startTime); return; } startBossEncounter(n); }, at); if (at === 90) await bot(page);
    await page.waitForFunction(() => state === 'bossBattle', null, { timeout: 150000 });
    await page.evaluate(() => { window.__said = ''; bossHealth = 0; defeatBoss(); window.__said = bossRewardLabelEl.textContent + ' ' + bossRewardValueEl.textContent; });
    await page.waitForFunction((n) => !bossActive && stage === n + 1 && state === 'playing', at, { timeout: 90000 });
    return page.evaluate(() => window.__said);
  };
  const over = async () => {                                      // a run is over: whatever was won in it is handed over there
    await page.evaluate(() => { clearInterval(window.__fed); clearInterval(window.__bot); window.__fed = window.__bot = 0; window.endGame = window.__end || window.endGame; });
    await page.waitForFunction(() => { if (state === 'playing') energy = 0; return state === 'gameover'; }, null, { timeout: 60000 });
  };
  // the clock at Stage 60: Midnight, and where the thing in the Abyss answers
  expect(await fall(60)).toMatch(/Midnight/i);
  expect(await page.evaluate(() => [UFOS.find((u) => u.id === 'midnight').won(), save.craft, save.dossier.id])).toEqual([true, 'saucer', 'metronox']);
  expect(await page.evaluate(() => save.dossier.line)).toMatch(/Signal.*four times.*Voraxis/);
  expect(await fall(60), 'once').not.toMatch(/Midnight/i);
  await over(); await expect(page.locator('#overUfo')).toContainText('Midnight'); await page.click('#overUfo button');
  expect(await page.evaluate(() => [save.craft, craftFinish()])).toEqual(['midnight', 1]);
  // the secret one: its card says what to do and never who has it
  await page.evaluate(() => showScreen('settings'));
  const card = page.locator('#craftGrid [data-ufo=relic]'); await expect(card).toContainText('hidden 9-stage gauntlet'); await expect(card).not.toContainText(/visitor/i);
  await card.click(); expect(await page.evaluate(() => save.craft)).toBe('midnight');
  await enter(page, 'ufo'); await page.waitForFunction(() => bossActive && activeBoss.id === 'ufo', null, { timeout: 60000 });
  await page.evaluate(() => { if (dodge) dodge.legend = { done: true }; bossHealth = 0; defeatBoss(); });
  await expect(page.locator('#overUfo')).toContainText('Relic', { timeout: 60000 }); await page.waitForFunction(() => state === 'gameover', null, { timeout: 60000 });
  await page.evaluate(() => showScreen('settings')); await card.click(); await expect(card).toHaveAttribute('aria-pressed', 'true');
  if (await webgl(page)) expect(await page.evaluate(() => RVCubex.portrait.look)).toBe(2);
  // the last one there is comes from the last boss there is
  await expect(page.locator('#craftGrid [data-ufo=tempest]')).toContainText('last boss');
  await page.evaluate(() => startGame(false)); await page.waitForFunction(() => state === 'playing', null, { timeout: 60000 });
  expect(await fall(90)).toMatch(/Star-Fleet Command[\s\S]*Tempest/i);
  await over(); await expect(page.locator('#overUfo')).toContainText('Tempest'); expect(await page.evaluate(() => save.craft)).toBe('relic');
  const next = await page.context().newPage(); await next.goto(page.url()); await next.waitForFunction(() => typeof craftFinish === 'function' && typeof save === 'object');
  expect(await next.evaluate(() => [save.craft, craftFinish()])).toEqual(['relic', 2]); await next.close();
  expect(real(errors)).toEqual([]);
});
