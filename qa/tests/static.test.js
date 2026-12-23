// Fast source-level guards (node:test, no browser). Run: node --test tests/static.test.js
// They pin invariants that the audit found broken/missing so a fix can't silently regress.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const src = fs.readFileSync(require('path').resolve(process.env.GAME_DIR || require('path').resolve(__dirname, '../..'), 'index.html'), 'utf8');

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
const shipped = ['index.html', ...['assets', 'hyperdrive', 'rift', 'titans'].flatMap(walk)];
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
  for (const n of ['relief', 'highlands', 'bands']) need('hyperdrive', `luna-${n}.webp`);
  assert.deepStrictEqual(missing, []);
});

test('live analytics keep their consent-safe allow-list and the public save key is unchanged', () => {
  assert.ok(/googletagmanager\.com\/gtag\/js\?id=G-/.test(src));
  assert.ok(/if \(GA_EVENTS\.indexOf\(name\) === -1\) return;/.test(src));
  assert.ok(src.includes("const SAVE_KEY = 'rhythmVoidSave.v1';") && src.includes("const OLD_SAVE_KEY = 'neonOrbitSave.v1';"));
});

test('every 3D boss module exports a builder and the stage knows all nine', () => {
  const stage = text['titans/stage.mjs'];
  for (const [id, file] of Object.entries({ triarch: 'triarch', vantaPrism: 'prism', eclipseSovereign: 'eclipse', cyberDragon: 'voraxis', ufo: 'visitor', archon: 'archon', mothership: 'mothership', metronox: 'metronox', nullstar: 'nullstar' })) {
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
  feed(d, 60, true, 4); assert.strictEqual(d.grade, 0, 'still too slow: the flat portrait');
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
