# Rhythm Void (Neon-Orbit-Playtest)

The public browser game. `index.html` is the page; everything else it needs ships beside it.

| Folder | What it holds |
|---|---|
| `hyperdrive/` | realm landscapes, the playable flights, the craft, and the vendored three.js |
| `titans/` | the 3D bosses and their arenas (from Triarch on), the camera director and the lens |
| `assets/` | cockpit, power and fallback boss art, realm skies, music |
| `rift/` | Rift Break, earned by reaching Stage 100 |
| `qa/` | tests; never shipped |
| `tools/` | the CrazyGames packager |

## Run it

    python3 -m http.server 8000      # then open http://localhost:8000/

There is no build step. Modules need a server, so opening the file directly will not work.

## Test it

    cd qa && npm ci && npx playwright install chromium firefox webkit
    npm run test:static
    npx playwright test tests/odyssey.spec.js --project=desktop-chrome

The PR gate in `.github/workflows/qa.yml` lists every suite that must pass.

## How a boss is drawn

Past Stage 50: 60 Metronox, 70 Kagero, 80 Nullstar, 90 the Mothership, 100 Rift Break. `titans/duel.js` holds Kagero's
rules and the sword it leaves behind; `titans/dark.js` holds the Eclipse and Nullstar powers.

`titans/bridge.js` reads the fight (where the boss is, its health, how close the next strike is) and hands that to
`titans/stage.mjs`, which draws it. Nothing in `titans/` owns a clock, a hit, a save or an input, and a boss's 3D
body always sits exactly at the aim point the game judges.

The picture has four grades: 3 the full lens, 2 a lighter lens, 1 the plain path, 0 the flat portrait. It starts at 3
and steps down by itself if a fight runs slower than the song did before it. Without WebGL, or without a GPU, the flat
portraits play.
