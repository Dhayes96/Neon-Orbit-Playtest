// Legacy canvas flight, arena and tunnel suites inspect closure state.
// Insert the probes only into their intercepted response, never the release.
const base = require('./harness');
const probes = [
  ['      get title() { return FinalDuels.titles[env] || TITLES[env]; },\n',
`      _s: () => ({ cx, cy, gx, gy, vx, vy, bank, sx: P0[0], sy: P0[1], rm: RM, shield, protectUntil, env, age: age(), steered, rocks, orbs, shots, foes, G: geo(), chr: CHR, win: WIN, q: q(), art: art().how, bakeMs, bakeHow, bakedQ, open: !!(arena && arena.open), V, beat0, bdur }),
      _foePos: (f, t) => foePos(f, t),
      _foe: (kind, o) => { const F = FOES[kind]; const f = Object.assign({ isFoe: true, kind, n: 777 + foes.length, born: clockNow() - startTime, stay: F.stay, hx: 0, hy: -0.5, ax: 0.4, ay: 0.2, w: 0.9, ph: 0, side: 1, zh: F.z, hp: F.hp, inc: 0, hitT: -9, dead: false, gone: false, chargeAt: 0, fireAt: 0, shots: 0, blink: kind === 'echo', cls: 'viper' }, o || {}); foes.push(f); return f; },
      _safe: (t) => safeAt(t, geo()),
      _lat: (o, t) => lat(o, t),
      _dist: (o, t, x, y) => dist(o, t, x, y),
      _z: (o, t) => zOf(o, t),
      _env: (e) => { forceEnv = e || null; },
      _quiet: (v) => { quiet = !!v; if (quiet) { rocks = rocks.filter((o) => o.deco); orbs = []; foes = []; } },
      _set: (o) => { if ('gx' in o) gx = o.gx; if ('gy' in o) gy = o.gy; if (o.snap) { cx = gx; cy = gy; vx = vy = 0; } if ('shield' in o) shield = o.shield; },
      _seed: (n) => { seed = n | 0; p1 = hash(seed + 1) * 6.283; p2 = hash(seed + 2) * 6.283; beat0 = t0; lastBeat = -1; giantAt = Math.round(14.5 / bdur); rocks = []; orbs = []; foes = []; foeNext = 0; foeWaves = 0; foeTurn = 0; },   // (a fixed field, on a beat grid from the start)
      _art: () => art()
`],
  ['      get flight() { return active && !classic && !FlightBridge.open; },\n',
`      _classic(v) { classic = !!v; },                     // (the tunnel's own tests fly the old course)
      _geo: () => geo(),                                  // (read-only, for the layout tests)
      _holeR: () => lastRs,                               // (read-only: the black hole's shadow radius last drawn)
      _span: () => [t0, window.__flightEnd ?? -1e9],      // (read-only: when the last flight started and ended, game time)
      // Hitting combo 150 no longer opens this route (hyperdrive.spec.js pins that). These suites still
      // guard its engine, which the boss finales use, so they ask for it here and only here.
      request() { const id = setInterval(() => { if (active) return clearInterval(id); if (state === 'playing' && !bossActive && !doomMode) { clearInterval(id); start(nowT()); } }, 4); },
`],
  ['      active = false; core = null;\n', '      window.__flightEnd = t;\n'],
  ['      drawBoss, mothershipDown, warpHome, drawShip,\n',
`      _allies: () => allies,                                             // (read-only, for tests)
      _ships: () => ships, _bolts: () => bolts, _galaxy: () => [gx, gy],
`],
];
function withProbes(html) {
  for (const [anchor, extra] of probes) {
    if (html.split(anchor).length !== 2) throw new Error('Flight probe anchor drift: ' + anchor);
    html = html.replace(anchor, anchor + extra);
  }
  const shut = 'const RETIRED_ROUTE_OPEN = false;';
  if (html.split(shut).length !== 2) throw new Error('Flight probe anchor drift: ' + shut);
  html = html.replace(shut, 'const RETIRED_ROUTE_OPEN = true;');
  return html;
}
const seen = new WeakSet();
async function boot(page, options) {
  if (!seen.has(page)) {
    seen.add(page);
    await page.route(/\/index\.html$/, async route => {
      if (route.request().frame() !== page.mainFrame()) return route.continue();
      const response = await route.fetch();
      await route.fulfill({ response, body: withProbes(await response.text()) });
    });
  }
  return base.boot(page, options);
}
module.exports = { ...base, boot, withProbes };
