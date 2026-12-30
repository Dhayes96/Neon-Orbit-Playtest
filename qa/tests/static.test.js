// Fast source-level guards (node:test, no browser). Run: node --test tests/static.test.js
// They pin invariants that the audit found broken/missing so a fix can't silently regress.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const src = fs.readFileSync(require('path').resolve(process.env.GAME_DIR || require('path').resolve(__dirname, '../..'), 'index.html'), 'utf8');

const ABILITY_IDS = ['quantize', 'hexSaw', 'triLaser', 'prismGuard', 'eventHorizon', 'phantomStep', 'bigBang', 'starWarrior'];
test('Conductor.swing() returns the same swing the sequencer uses (not the never-assigned music.active.prof)', () => {
  const m = src.match(/swing\(\)\s*\{[\s\S]*?\n    \}/);
  assert.ok(m, 'Conductor.swing() not found');
  const body = m[0].replace(/\/\/.*$/gm, '');
  const readsDeadField = /music\.active\.prof/.test(body) && !/\.prof\s*=|prof\s*:/.test(src.replace(m[0], ''));
  assert.ok(!readsDeadField, 'Conductor.swing() reads music.active.prof, which is never assigned, so note swing is always 0');
});

// KNOWN PHASE 2 FAILURE (T14 / RV-06). Runs and reports, but as `todo` it doesn't fail CI. Remove `todo` when T14 lands.
test('audio output latency is compensated somewhere (outputLatency/baseLatency/getOutputTimestamp)', { todo: 'known Phase 2 failure: T14 / RV-06' }, () => {
  assert.ok(/outputLatency|getOutputTimestamp|baseLatency/.test(src), 'no output-latency compensation in source');
});

// KNOWN PHASE 2 FAILURE (T8 / RV-05). Runs and reports, but as `todo` it doesn't fail CI. Remove `todo` when T8 lands.
test('tap judgement uses the input event timestamp, not handler time', { todo: 'known Phase 2 failure: T8 / RV-05' }, () => {
  const m = src.match(/function handleTap\([\s\S]*?\n  \}\n/);
  assert.ok(m, 'handleTap not found');
  assert.ok(/timeStamp/.test(m[0]), 'handleTap judges with clockNow() at handler time (ignores e.timeStamp)');
});

test('exactly one gameplay sequencer interval (setInterval(musicTick)', () => {
  assert.strictEqual((src.match(/setInterval\(musicTick/g) || []).length, 1);
});

// ---- Release hygiene (v0.5.0). The game is now a page plus modules, so a missing or stray file is a release bug.
const path = require('path');
const ROOT = path.resolve(process.env.GAME_DIR || path.resolve(__dirname, '../..'));
const walk = (dir) => fs.existsSync(path.join(ROOT, dir)) ? fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })
  .flatMap((e) => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name).split(path.sep).join('/')]) : [];
const shipped = ['index.html', ...['assets', 'hyperdrive', 'rift', 'titans', 'worlds'].flatMap(walk)];
const text = Object.fromEntries(shipped.filter((f) => /\.(html|m?js|css)$/.test(f) && !/vendor\//.test(f)).map((f) => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')]));

test('no private tool ships: no dev page, test drill, practice hook or unreleased song, by file or by name', () => {
  for (const f of ['dev.html', 'flight-check.html', 'soundtrack.html', 'assets/rap-pocket-reference.mp3']) assert.ok(!fs.existsSync(path.join(ROOT, f)), f + ' must stay private');
  for (const [f, s] of Object.entries(text)) for (const word of ['rvDev', 'dev.html', 'flight-check', 'soundtrack.html', 'rvPractice', 'Private playtest', 'private build', 'polishLab'])
    assert.ok(!s.includes(word), `${f} mentions "${word}"`);
});

test('no URL parameter, hash or key opens hidden content; the retired combo route is shut', () => {
  assert.ok(!/location\.(search|hash)/.test(src), 'index.html reads no URL switch');
  assert.strictEqual(src.split('const RETIRED_ROUTE_OPEN = false;').length, 2);
  assert.ok(!/combo: 150[^\n]*hyper/.test(src), 'combo 150 is a score bonus only');
});

test('every local file the page and its modules name is shipped', () => {
  const missing = [];
  const need = (from, ref) => { const f = path.posix.normalize(path.posix.join(from, ref)); if (!shipped.includes(f)) missing.push(f); };
  for (const m of src.matchAll(/<script[^>]* src="\.\/([^"]+)"/g)) need('', m[1]);
  for (const [f, s] of Object.entries(text)) {
    if (!/\.m?js$/.test(f)) continue;
    const dir = path.posix.dirname(f);
    for (const m of s.matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.{1,2}\/[^'"]+)['"]/g)) need(dir, m[1]);
    for (const m of s.matchAll(/['"](\.\/[\w./-]+\.(?:webp|png|mp3|mp4))['"]/g)) need(dir, m[1]);
  }
  for (const id of ['hexatron', 'triarch', 'vantaPrism', 'eclipseSovereign']) for (const k of ['', 'gate-', 'arena-', ...(id === 'hexatron' ? [] : ['terrain-'])]) need('assets/space', k + id + '.webp');
  // names put together in code
  for (const id of ['home', 'hexatron', 'triarch', 'vantaPrism', 'eclipseSovereign']) for (const k of ['', '-lite']) need('worlds', id + k + '.bin');
  for (const id of ['cyberDragon', 'archon', 'metronox', 'nullstar', 'mothership', 'rivals']) need('worlds', id + '.bin');
  const looks = text['hyperdrive/orbits.mjs'], paint = text['hyperdrive/terra.mjs'];
  for (const m of looks.matchAll(/sky:'(\w+)'/g)) need('worlds', 'sky-' + m[1] + '.webp');
  for (const m of looks.matchAll(/\['(\w+)',-?\d+,-?\d+,-\d+/g)) need('worlds', 'orb-' + m[1] + '.webp');
  for (const m of (looks + paint).matchAll(/(?:tex:|stone:|dust:|deckTex:|\|\|)'(rock|dust|stone|slab|panel|ice|snow)'/g)) for (const half of ['-a', '-n']) need('worlds', 'scan-' + m[1] + half + '.jpg');
  for (const m of text['hyperdrive/deep.mjs'].matchAll(/\['(\w+)',-?\d/g)) need('worlds', 'orb-' + m[1] + '.webp');           // the galaxies and clouds of open space
  need('worlds', 'sky-deep.webp'); for (const id of ['deep', 'visitor', 'metronox', 'kagero', 'nullstar', 'mothership']) need('assets/space', id + '.webp');
  assert.deepStrictEqual(missing, []);
});

test('live analytics keep their consent-safe allow-list and the public save key is unchanged', () => {
  assert.ok(/googletagmanager\.com\/gtag\/js\?id=G-/.test(src));
  assert.ok(/if \(GA_EVENTS\.indexOf\(name\) === -1\) return;/.test(src));
  assert.ok(src.includes("const SAVE_KEY = 'rhythmVoidSave.v1';") && src.includes("const OLD_SAVE_KEY = 'neonOrbitSave.v1';"));
});

test('every 3D boss module exports a builder and the stage knows all ten', () => {
  const stage = text['titans/stage.mjs'];
  for (const [id, file] of Object.entries({ triarch: 'triarch', vantaPrism: 'prism', eclipseSovereign: 'eclipse', cyberDragon: 'voraxis', ufo: 'visitor', archon: 'archon', mothership: 'mothership', metronox: 'metronox', kagero: 'kagero', nullstar: 'nullstar' })) {
    assert.ok(new RegExp(id + ":\\(\\)=>import\\('\\./" + file + "\\.mjs'\\)").test(stage), id);
    assert.ok(/export async function create\(/.test(text[`titans/${file}.mjs`]), file);
  }
});

// ---- The 3D bosses must never cost the player the beat. The stage watches the frame rate of the fight against
// the frame rate of the song before it, and lowers only the picture.
const { pathToFileURL } = require('url');
const director = async (o = {}) => { const m = await import(pathToFileURL(path.join(ROOT, 'titans/stage.mjs')).href);
  return m.createDirector({ renderer: {}, cam: {}, resize() {}, saucer() {}, rig: {}, ...o }); };
const feed = (d, ms, giant, sec) => { for (let i = 0; i < sec * 1000 / ms; i++) d.pace(ms, giant); };

test('picture grades: a healthy phone keeps the full lens, on 60 Hz, 120 Hz and in a 30 fps battery saver', async () => {
  for (const ms of [8.3, 16.7, 33.3]) { const d = await director(); feed(d, ms, false, 20); feed(d, ms, true, 90); assert.strictEqual(d.grade, 3, ms + ' ms'); }
});
test('picture grades: a fight slower than its song steps down one grade at a time and settles where it is smooth', async () => {
  const d = await director(); feed(d, 16.7, false, 20);
  feed(d, 40, true, 2); assert.strictEqual(d.grade, 2);
  feed(d, 40, true, 3.2); assert.strictEqual(d.grade, 1);
  feed(d, 17, true, 60); assert.strictEqual(d.grade, 1, 'smooth again: it stays');
  const full = d.grain; feed(d, 60, true, 3); assert.strictEqual(d.grade, 1); assert.ok(d.grain < full, 'fewer pixels first');
  feed(d, 60, true, 12); assert.strictEqual(d.grade, 0, 'under 20 a second even so: the flat portrait');
  d.again(); assert.strictEqual(d.grade, 1, 'a new run is a new chance');
});
test('picture grades: a phone that holds 30 frames a second never loses its worlds', async () => {
  for (const ms of [33.3, 40]) { const d = await director(); feed(d, 16.7, false, 20); feed(d, ms, true, 300); assert.strictEqual(d.grade, 1, ms + ' ms'); assert.ok(d.coming('cyberDragon')); }
});
test('picture grades: one hitch or a tab switch changes nothing; Ultra holds the lens; software rendering starts flat', async () => {
  const d = await director(); feed(d, 16.7, false, 20); feed(d, 16.7, true, 5); for (const ms of [180, 900, 5000, 120]) d.pace(ms, true); feed(d, 16.7, true, 5); assert.strictEqual(d.grade, 3);
  const u = await director(); u.insist(true); feed(u, 16.7, false, 20); feed(u, 60, true, 60); assert.strictEqual(u.grade, 2);
  const s = await director({ slow: true }); assert.strictEqual(s.grade, 0); assert.strictEqual(s.prepare('triarch'), null); s.insist(true); assert.strictEqual(s.grade, 1); feed(s, 90, true, 60); assert.strictEqual(s.grade, 1, 'Ultra was asked for: it stays');
});

test('every blow lands on its strike: drawn back before it, all the way in on it, home after it', async () => {
  const { swing } = await import(require('node:url').pathToFileURL(path.join(ROOT, 'titans/fury.mjs')).href);
  for (const beat of [.34, .46, .6]) for (const gap of [1, 2]) {
    const at = [0, 1, 2, 3].map((i) => 3 + i * gap * beat), act = (t) => ({ strikes: at.map((k, i) => ({ i, to: k - t, age: t - (i ? at[i - 1] : k - 4 * beat), aim: [i % 3], done: t >= k })) });
    for (const k of at) assert.ok(Math.abs(swing(act(k), null).blow - 1) < 1e-9, 'contact is the strike itself');
    let last = swing(act(0), null).pose;
    for (let t = 0; t < at[3] + 1.5; t += 1 / 240) { const now = swing(act(t), null).pose; assert.ok(Math.abs(now - last) < .24, `no jump at ${t.toFixed(3)}`); last = now; }
    assert.equal(swing(act(at[3] + 1), null).pose, 0);
  }
});

test('a claw or a weight that comes down to stay stays down for as long as the rule says', async () => {
  const { swing } = await import(require('node:url').pathToFileURL(path.join(ROOT, 'titans/fury.mjs')).href);
  const act = (t) => ({ strikes: [{ i: 0, to: 2 - t, age: t, aim: [0, 1], hold: 1.2, holds: [0], done: t >= 2 }] });
  assert.equal(swing(act(3.1), 0).blow, 1); assert.ok(swing(act(3.1), 1).blow === 0); assert.equal(swing(act(3.9), 0).blow, 0);
});

// ---- Worlds. A world is a header and planes of numbers; a truncated or mismatched file would draw as noise.
const zlib = require('node:zlib');
test('every world unpacks: each part has its vertices, and no triangle points outside them', () => {
  for (const f of walk('worlds').filter((n) => n.endsWith('.bin'))) {
    const raw = zlib.inflateSync(fs.readFileSync(path.join(ROOT, f))), size = raw.readUInt32LE(0), head = JSON.parse(raw.subarray(4, 4 + size).toString());
    let o = 4 + size, tris = 0;
    for (const p of head.parts) {
      o += p.n * 6 + p.n * 3 + ([2, 3, 4, 5].includes(p.k) ? p.n * 4 : 0) + p.n * 4 + p.n * 4;
      let top = 0; for (let i = 0; i < p.t; i++) { const d = raw[o + i] | raw[o + p.t + i] << 8, v = top - d; assert.ok(v >= 0 && v < p.n, `${f}: triangle outside its part`); if (!d) top++; }
      assert.strictEqual(top, p.n, f + ': unused or missing vertices'); o += p.t * 2; tris += p.t / 3;
    }
    assert.strictEqual(o, raw.length, f + ': length'); assert.ok(tris < 1300000, f + ' has ' + tris + ' triangles');
  }
});

// ---- The runs last 25 seconds, and the realm is built exactly that long.
const load = (f) => import(pathToFileURL(path.join(ROOT, f)).href);
test('a Hyperdrive run lasts 25 seconds and ends where the arena begins', async () => {
  const { duration, sectors } = await load('hyperdrive/flight.mjs'), cubex = text['hyperdrive/cubex.mjs'];
  assert.strictEqual(duration, 25);
  assert.ok(/RUN=850,END=935/.test(cubex.replace(/\s/g, '')) || (/RUN\s*=\s*850/.test(cubex) && /END\s*=\s*935/.test(cubex)), '34 m/s for 25 s is 850 m');
  assert.ok(sectors[2].route.at(-1)[0] > 21 && sectors[2].route.at(-1)[0] < 24.5, 'wreckage drifts through the whole run');
});

// Pilots of different skill fly every realm against the new squadrons.
const fly = async (realm, skill) => {
  const { combat, stepFight } = await load('hyperdrive/dogfight.mjs'), { newFlight, update, duration } = await load('hyperdrive/flight.mjs');
  const f = combat(2, [], { enemyCap: 6, realm }), s = newFlight(), q = [], seen = { lance: 1, rams: 1, volleys: 0, crowd: 0 };
  while (!s.done && s.t < duration) {
    let x = 0, y = 0;
    if (skill) {
      const danger = [];
      for (const b of f.bolts) { const t = -b.z / b.vz; if (t > 0 && t < .75) danger.push([b.tx, b.ty, 1.15, .75]); }
      for (const e of f.enemies) { if (e.marked && e.hp > 0) danger.push([e.markX, e.markY, 1.6, 1.05]); if (e.attack === 'lance' && e.lockX !== undefined) danger.push([e.lockX, e.lockY, 1.1, .8]); }
      for (const b of f.beams) danger.push([b.x, b.y, 1.1, .8]);
      const prey = f.enemies.filter((e) => e.hp > 0 && e.z < -3 && e.z > -46).sort((a, b) => b.z - a.z)[0]; let best = -1e9;
      for (let i = 0; i <= 14; i++) for (let j = 0; j <= 8; j++) { const u = -4.6 + i * .66, w = -3.4 + j * .85; let v = -Math.hypot(u - s.x, w - s.y) * .12; for (const d of danger) if (Math.hypot((u - d[0]) / d[2], (w - d[1]) / d[3]) < 1.15) v -= 25; if (prey) v -= Math.hypot(u - prey.x, w - prey.y) * 1.1; if (v > best) { best = v; x = u; y = w; } }
      q.push([x, y]); [x, y] = q[Math.max(0, q.length - 1 - Math.round(skill * 60))];
    }
    const before = f.volleys;
    for (let i = 0; i < 2; i++) { update(s, 1 / 120, x, y, 0, new Set([0, 1, 2, 3, 4, 5, 6]), f.protect); stepFight(f, s, 1 / 120, true); }
    if (f.volleys > before) seen.volleys++;
    seen.crowd = Math.max(seen.crowd, f.enemies.length);
  }
  return { f, s, seen };
};
const REALMS = ['home', 'hexatron', 'triarch', 'vantaPrism', 'eclipseSovereign'];
test('the new pilots are a real fight: standing still loses the hull, flying keeps it, in every realm', async () => {
  for (const realm of REALMS) {
    const still = await fly(realm, 0), good = await fly(realm, .2);
    assert.strictEqual(still.s.hull, 0, realm + ': a parked craft is brought down'); assert.ok(still.s.t > 6, realm + ': but not at once');
    assert.ok(good.s.hull > 0 && good.s.t >= 24.9, realm + ': a pilot who dodges reaches the arena'); assert.ok(good.f.kills >= 12, realm + ': ' + good.f.kills + ' down');
    assert.ok(good.seen.crowd <= 9 && good.f.ace, realm + ': one ace, never a swarm');
  }
});
test('nothing hits without a warning: every volley charges, a lance shows its line, a ram marks its lane', async () => {
  const { combat, stepFight, tell } = await load('hyperdrive/dogfight.mjs'), { newFlight } = await load('hyperdrive/flight.mjs');
  for (const realm of REALMS) {
    const f = combat(2, [], { enemyCap: 6, realm }), s = newFlight(), charge = new Map(), line = new Map(), mark = new Map();
    for (; s.t < 25; s.t += 1 / 120) {
      s.hull = 100; s.done = false; const beams = new Set(f.beams.map((b) => b.id)), bolts = new Set(f.bolts.map((b) => b.id));
      for (const e of f.enemies) { if (e.charge > 0 && !charge.has(e.id)) charge.set(e.id, s.t); if (e.lockX !== undefined && !line.has(e.id)) line.set(e.id, s.t); if (e.marked && !mark.has(e.id)) mark.set(e.id, s.t); }
      const was = new Map(f.enemies.map((e) => [e.id, e.charge]));
      stepFight(f, s, 1 / 120, false);
      for (const b of f.beams) if (!beams.has(b.id)) assert.ok(s.t - line.get(b.e.id) > .35, realm + ': the lance burned ' + (s.t - line.get(b.e.id)).toFixed(2) + ' s after its line');
      if (f.bolts.some((b) => !bolts.has(b.id))) assert.ok([...was.values()].some((c) => c > .9), realm + ': a volley without a charge');
      for (const e of f.enemies) if (e.passed && e.marked && e.z < 0 && !e.checked) { e.checked = 1; assert.ok(s.t - mark.get(e.id) > .35, realm + ': rammed after ' + (s.t - mark.get(e.id)).toFixed(2) + ' s'); }
      for (const e of f.enemies) if (e.lockX === undefined) line.delete(e.id);
    }
    assert.ok(f.lances > 0 && f.dives > 0, realm);
  }
  assert.ok(tell('lance') > .8);
});

// ---- Graphics settings: old saves keep what they had, presets and dials agree, the older switches follow.
test('graphics settings: old choices carry over, every preset maps to the engine, one dial makes it custom', () => {
  const vm = require('node:vm'), run = (settings, act = '') => { const ctx = { save: { settings }, navigator: { hardwareConcurrency: 8, deviceMemory: 8 }, document: { getElementById: () => null, querySelectorAll: () => [], activeElement: null }, window: {}, persist() {}, tone() {}, buzz() {}, refreshSettings() {}, SpaceFX: { low: false }, performance, requestAnimationFrame() {} };
    vm.createContext(ctx); vm.runInContext(text['assets/graphics.js'].replace('return {wire,', 'return {pick,tune,wire,') + `;const G=createGraphics();G.dials();${act};out={g:save.settings,d:G.dials()}`, ctx); return ctx.out; };
  assert.strictEqual(run({ lowGraphics: true }).g.gfx.preset, 'low'); assert.strictEqual(run({ spaceQuality: 'ultra' }).g.gfx.preset, 'ultra'); assert.strictEqual(run({ spaceQuality: 'lite' }).g.gfx.preset, 'medium'); assert.strictEqual(run({}).g.gfx.preset, 'auto');
  const low = run({}, "G.pick('low')"), ultra = run({ lowGraphics: true }, "G.pick('ultra')"), own = run({}, "G.pick('high');G.tune('mirror',0);G.tune('glow',60)"), auto = run({ lowGraphics: true }, "G.pick('auto')");
  assert.deepStrictEqual([low.g.lowGraphics, low.g.spaceQuality, low.d.world], [true, 'lite', 'light']);
  assert.deepStrictEqual([ultra.g.lowGraphics, ultra.g.spaceQuality, ultra.d.res], [false, 'ultra', 1.5]);
  assert.deepStrictEqual([own.g.gfx.preset, own.d.mirror, own.d.glow, own.d.aa, own.d.blur], ['custom', 0, 60, 4, true]);
  assert.deepStrictEqual([auto.g.gfx.preset, 'lowGraphics' in auto.g], ['auto', false]);
});

// ---------------------------------------------------------------- the craft, its powers and its cabin
test('a Hyperdrive dodge is longer to watch, never longer in the game\'s own time, and the shot it steps out of does not land', async () => {
  const { triggerCore, stepCore, coreFlightCue } = await load('hyperdrive/core-powers.mjs'), { combat, stepFight } = await load('hyperdrive/dogfight.mjs'), { newFlight } = await load('hyperdrive/flight.mjs');
  // two rounds, straight at a craft that does not move
  const run = (reduced, lead, still = false) => {
    const f = combat(2, [], { enemyCap: 0, realm: 'home' }), s = newFlight(), seen = []; f.enemies.length = 0; f.nextSpawn = 1e9;
    const round = () => f.bolts.push({ id: f.uid++, x: 0, y: 0, z: -25 * lead, vx: 0, vy: 0, vz: 25, tx: 0, ty: 0, at: s.t, travel: lead });
    if (!still) triggerCore(f, s, 'phantomStep'); round(); let was = null, sent = 1;
    for (let i = 0; i < 60 * 6 && (f.core || still) && s.t < 4; i++) {
      const cue = coreFlightCue(f, s, reduced), own = 1 / 60 * cue.rate, game = own * cue.timeScale, d = f.core?.dash;
      if (d && f.core.age < d.until) { if (d !== was) { was = d; seen.push({ wall: 0, game: 0 }); } seen.at(-1).wall += 1 / 60; seen.at(-1).game += game; }
      s.t += game; f.enemies.length = 0; stepFight(f, s, game, false); f.enemies.length = 0; if (f.core) stepCore(f, s, game, own);
      if (sent === 1 && s.t > 1.4) { sent = 2; round(); }
    }
    return { s, seen };
  };
  assert.ok(run(false, .5, true).s.hull < 100, 'the same round lands without the power');
  for (const lead of [.30, .5]) {
    const film = run(false, lead), calm = run(true, lead);
    for (const r of [film, calm]) { assert.strictEqual(r.s.hull, 100, 'the round it dodged landed'); assert.strictEqual(r.seen.length, 2); for (const d of r.seen) assert.ok(Math.abs(d.game - .404) < .03, 'game time ' + d.game.toFixed(3)); }
    assert.ok(film.seen[0].wall > .95 && film.seen[0].wall < 1.35, 'the first is held: ' + film.seen[0].wall.toFixed(2)); assert.ok(film.seen[1].wall < film.seen[0].wall - .2, 'the next is quicker');
    for (const d of calm.seen) assert.ok(Math.abs(d.wall - .64) < .04, 'reduced motion keeps the short one: ' + d.wall.toFixed(2));
  }
});
test('the cabin is whole at every screen shape, and its cradles are where the cores are hung', async () => {
  const { cabin, CRADLES } = await load('assets/cabin.mjs'), { LIVERY } = await load('hyperdrive/livery.mjs'), T = await load('hyperdrive/vendor/three.module.min.js');
  const seats = src.match(/const seats=\[([^\]]+)\]/); assert.ok(seats, 'the overlay names its seats'); assert.deepStrictEqual(seats[1].split(',').map(Number), CRADLES);
  for (const [w, h] of [[1280, 720], [390, 844], [844, 390], [1024, 768]]) {
    const width = Math.min(620, w * .87), height = Math.max(166, Math.min(216, h * .225)), top = Math.round(h - height - Math.max(12, h * .069)), f = h * 1.3025, y0 = (h * .5 - top) * .72 / f, y1 = (h * .5 - top - height) * .62 / f;
    const g = cabin(T, w, h, { width, height, top, point: (x, y) => [.62 * x / f, y0 + (y1 - y0) * y / height, -.72 + .10 * y / height] }); let tris = 0, grown = 0;
    g.traverse((o) => { if (!o.geometry) return; const p = o.geometry.attributes.position, i = o.geometry.index; for (const a of Object.values(o.geometry.attributes)) for (let k = 0; k < a.array.length; k++) if (!Number.isFinite(a.array[k])) assert.fail('a point nowhere, at ' + w + 'x' + h); if (i) { tris += i.count / 3; for (let k = 0; k < i.count; k++) if (i.array[k] >= p.count) assert.fail('a loose index'); }
      // nothing solid stands between the pilot and the window; what is worn at the front stays with the tray
      if (o.material.name === 'Cabin • alloy') { const tray = !grown++ ? -9 : y0 * (.80 / .72) + .10; for (let k = 0; k < p.count; k++) assert.ok(p.getY(k) < Math.max(.02, tray), 'metal in the window at ' + w + 'x' + h); } });
    assert.ok(tris > 60000 && tris < 110000, tris + ' triangles'); g.userData.update(1); for (const id of [null, ...Object.keys(LIVERY)]) g.userData.dress(null, id, 9); g.userData.dress('hexSaw', 'triLaser', .6); g.userData.cores([[151, 218, 252], null, null, null, null, null, null, [1, 2, 3]]);
  }
});
test('every power has its armour, and a flight without it keeps the drawn look', async () => {
  const { RIGS, createGear } = await load('titans/gear.mjs'), { powers } = await load('hyperdrive/core-powers.mjs');
  for (const p of powers) if (p.id !== 'eventHorizon') assert.strictEqual(typeof RIGS[p.id], 'function', p.id);
  assert.strictEqual(typeof RIGS.sawVolley, 'function'); assert.strictEqual(typeof RIGS.bigBang, 'function');
  const none = createGear({ renderer: {}, rehearse: async () => {}, slow: true }); none.want('quantize'); assert.strictEqual(none.ready('quantize'), false); none.hide();
});
test('the UFO is hull, glass and lamps, with nothing drifting round it', async () => {
  const any = new Proxy({}, { get: (o, k) => k === 'createImageData' ? (a, b) => ({ data: new Uint8ClampedArray(a * b * 4) }) : () => any, set: () => true });
  const had = [globalThis.document, globalThis.window]; globalThis.document = { createElement: () => ({ getContext: () => any }) }; globalThis.window = globalThis;
  try {
    const { createSaucer } = await load('hyperdrive/saucer.mjs'), { ship, animate } = createSaucer(), { body, glow } = ship.userData, parts = [];
    ship.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) parts.push(o); });
    assert.deepStrictEqual([ship.children, parts.length, parts.some((o) => o.isPoints)], [[body, glow], 2, false]);
    // the hull lights keep the song's beat, and hold still for reduced motion
    const beat = body.children[0].material.uniforms.beat;
    globalThis.musicBeatFloat = () => 12; animate(false, 0.4); assert.strictEqual(beat.value, 1);
    globalThis.musicBeatFloat = () => 12.5; animate(false, 0.4); assert.strictEqual(beat.value, 0.25);
    animate(true, 0.4); assert.strictEqual(beat.value, 0);
  } finally { [globalThis.document, globalThis.window] = had; delete globalThis.musicBeatFloat; }
});
test('every core has a livery, only Tempest carries steam, and it wears the core like the rest', async () => {
  const any = new Proxy({}, { get: (o, k) => k === 'createImageData' ? (a, b) => ({ data: new Uint8ClampedArray(a * b * 4) }) : () => any, set: () => true });
  const had = [globalThis.document, globalThis.window]; globalThis.document = { createElement: () => ({ getContext: () => any }) }; globalThis.window = globalThis;
  try {
    const { LIVERY } = await load('hyperdrive/livery.mjs'), { cores } = await load('titans/trophies.mjs'), { createSaucer } = await load('hyperdrive/saucer.mjs');
    assert.deepStrictEqual(Object.keys(LIVERY).sort(), Object.keys(cores).filter((id) => ABILITY_IDS.includes(id)).sort()); assert.deepStrictEqual(Object.keys(LIVERY).sort(), [...ABILITY_IDS].sort());
    const parts = (look, core) => { globalThis.craftFinish = () => look; globalThis.shipCore = () => core; const { ship, animate } = createSaucer(); animate(false, 0.4); let n = 0, loose = 0; ship.traverse((o) => { if (o.visible && (o.isMesh || o.isPoints || o.isLine || o.isSprite)) { n++; loose += +!!o.isPoints; } }); return { ship, animate, n, loose }; };
    for (const look of [0, 1, 2, 3]) for (const core of ['none', 'triLaser']) assert.strictEqual(parts(look, core).n, 2, 'finish ' + look);
    assert.ok(parts(4, 'triLaser').n > 2, 'the last one brings its weather');
  } finally { [globalThis.document, globalThis.window] = had; delete globalThis.craftFinish; delete globalThis.shipCore; }
});
test('a core goes into the drive: it leaves its place, ends in the seat, and the colour goes out once', async () => {
  const { plan, story, when, LENGTH, BEATS, SEAT } = await load('assets/drive-bay.mjs');
  assert.ok(LENGTH.quick < LENGTH.full * .6, 'a swap in the middle of a run is the short one'); assert.ok(LENGTH.full < 7.5);
  const flat = (o, n = []) => { for (const v of Object.values(o)) if (typeof v === 'number') n.push(v); else if (v && typeof v === 'object') flat(v, n); return n; };
  for (const kind of ['full', 'quick']) for (const tall of [false, true]) {
    const from = [-.6, -.022, -.527], seen = []; let front = -2, out = 0, lit = [], up = false;
    for (let t = 0; t <= LENGTH[kind] + 1e-9; t += 1 / 60) {
      const s = story(kind, t), p = plan(s, { from, look: [.3, -.2], tall }); assert.ok(flat(p).every(Number.isFinite), kind + ' ' + t.toFixed(2)); seen.push(p);
      if (p.phase === 'in' && s < BEATS.home) { assert.ok(p.front >= front - 1e-9, 'the colour never goes back'); front = p.front; } else if (p.phase === 'out') out++;
      // a flash is a rise past half strength of what a flash can be; never more than three in any second
      const on = p.flash > .18; if (on && !up) lit.push(t); up = on;
    }
    assert.ok(out / 60 > 1.2, 'you see it from outside'); for (const t of lit) assert.ok(lit.filter((x) => x >= t && x < t + 1).length <= 3, 'too many flashes in a second');
    const a = seen[0].core.at, z = plan(BEATS.engage, { from }).core.at; for (let i = 0; i < 3; i++) { assert.ok(Math.abs(a[i] - from[i]) < .04); assert.ok(Math.abs(z[i] - SEAT[i]) < .02); }
    for (const [i, k] of ['lift', 'over', 'seated', 'engage', 'out', 'home', 'end'].entries()) { const t = when(kind, k); assert.ok(Math.abs(story(kind, t) - BEATS[k]) < .02, k + ' ' + t); if (i) assert.ok(t > when(kind, 'lift')); }
  }
});
test('switching cores in the cockpit never makes or loses charge', () => {
  const page = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), cut = (a, b) => { const i = page.indexOf(a), j = page.indexOf(b, i); assert.ok(i > 0 && j > i, a); return page.slice(i, j); };
  const run = new Function(`let abilityId='quantize',abHeld=0,abStagesLeft=4,abReady=false,abActive=false,abUsedThisRun=false,abUsesLeft,abBossDmgLeft,abUntil,abHoldStart,abHoldProgress,abFlash,abLoopTimer,riftOpen=false;
    const T={quantize:{stages:4},hexSaw:{stages:5},triLaser:{stages:6},eventHorizon:{stages:7}},save={},owned=new Set(['quantize','hexSaw','triLaser','eventHorizon']);
    const entitledCore=id=>owned.has(id),tuningFor=id=>T[id]||null,abTuning=()=>tuningFor(abilityId),riftEarned=()=>riftOpen,persist=()=>{},updateAbilityHud=()=>{},Fleet={prewarm(){}},Duel={keep(){}},showToast=()=>{},tone=()=>{},theme={},ABILITIES=new Proxy({},{get:()=>({name:''})}),bossActive=false,state='levelup',$=()=>null;
    ${cut('  function swapCore(id){', '  // Original beatless pad.')}
    ${cut('  function tickAbilityStages(fromBoss) {', '  // betweenStages:')}
    return {swapCore,clear:n=>{while(n--)tickAbilityStages()},spend(){abReady=false;abHeld=0;abStagesLeft=abTuning().stages},busy(v){abActive=v},rift(){riftOpen=true},save,get now(){return [abilityId,abStagesLeft,abReady]}};`);
  const g = run();
  g.clear(3); assert.deepStrictEqual(g.now, ['quantize', 1, false]);
  assert.ok(g.swapCore('triLaser')); assert.deepStrictEqual(g.now, ['triLaser', 3, false]); assert.strictEqual(g.save.equippedAbility, 'triLaser');
  for (const id of ['hexSaw', 'quantize', 'hexSaw', 'triLaser', 'quantize']) g.swapCore(id);
  assert.deepStrictEqual(g.now, ['quantize', 1, false], 'going round the cabin changes nothing');
  g.clear(1); assert.deepStrictEqual(g.now, ['quantize', 0, true]);
  g.swapCore('hexSaw'); assert.deepStrictEqual(g.now, ['hexSaw', 1, false]); g.swapCore('quantize'); assert.deepStrictEqual(g.now, ['quantize', 0, true]);
  g.spend(); g.swapCore('triLaser'); assert.deepStrictEqual(g.now, ['triLaser', 6, false], 'one spent core empties them all');
  g.busy(true); assert.strictEqual(g.swapCore('quantize'), false); g.busy(false);
  assert.strictEqual(g.swapCore('bigBang'), false, 'a core that has not been won'); assert.strictEqual(g.swapCore('triLaser'), false);
  g.clear(6); assert.deepStrictEqual(g.now, ['triLaser', 0, true]);
  g.spend(); g.rift(); g.swapCore('eventHorizon'); assert.deepStrictEqual(g.now, ['eventHorizon', 7, false], 'the Eclipse core is a power like the rest: Rift Break is no part of it');
  g.swapCore('quantize'); assert.deepStrictEqual(g.now, ['quantize', 4, false]);
});
test('waiting for shaders always ends, even when a material is thrown away meanwhile', async () => {
  const { patient } = await import(pathToFileURL(path.join(ROOT, 'hyperdrive/stagehand.mjs')).href);
  for (const parallel of [null, {}]) {
    const a = {}, b = {}, known = new Map([[a, { currentProgram: { isReady: () => known.get(b) === undefined } }], [b, { currentProgram: { isReady: () => false } }]]);
    const r = patient({ compile: () => new Set([a, b]), properties: { get: (m) => known.get(m) || {} }, extensions: { get: () => parallel } });
    setTimeout(() => known.delete(b), 25);
    assert.strictEqual(await Promise.race([r.compileAsync('scene'), new Promise((no) => setTimeout(() => no('hung'), 1500))]), 'scene');
  }
});
