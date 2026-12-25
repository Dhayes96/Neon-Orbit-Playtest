# Known failures and non-blocking checks (as of Phase 1, 2026-10-31)

Blocking in CI (PR gate `fast` job): `npm run test:static` (except the `todo` guards below) and
smoke on Chromium desktop, Pixel 7 emulation, Firefox and WebKit. Any new failure there is a
real regression.

## Known Phase 2 failures (reported, not blocking)

| Check | Where | Marked as | Fixed by |
|---|---|---|---|
| audio output latency is compensated somewhere | `tests/static.test.js` | node:test `todo` | T14 · RV-06 |
| tap judgement uses the input event timestamp | `tests/static.test.js` | node:test `todo` | T8 · RV-05 |

When the fixing task lands, remove the marker in the same PR.

**Fixed:** the RV-03 tab-resume test (`tests/timing.spec.js`) was a `test.fail()` known failure
until Phase 2 T6. It now passes and is a normal regression guard; its marker was removed in the T6 PR.

## Known flaky (blocking, with one visible retry)

- **Firefox smoke "start run"** (`firefox-smoke` project). On GitHub runners Firefox's AudioContext
  sometimes takes more than 5 s to reach `running`, even with the PulseAudio null sink (it failed 1 of 4
  runs on 2026-11-01). Firefox gets 15 s for audio start-up, and the project has `retries: 1`. A
  pass on retry shows as **flaky** in the report, so it isn't silent. Two failures in a row still fail CI.
  **2026-12-24, found and fixed:** in run 51564177852 the blank page played its tone and the game did not. The game
  waited 1.5 s for the AudioContext and then never looked again, so on a slow sound device the whole run stayed silent.
  It now waits as long as the run lasts (`lateStart` in `startGame`), with a test in `timing.spec.js`. The blank-page
  check stays: if that is silent too, the machine has no sound and the test is skipped with that reason in the log.
- **WebKit smoke "start run"** (`webkit-smoke` project). Once on 2026-11-01, WebKit's sequencer
  scheduled 29 sixteenth-steps in 10 s against the `> 30` floor (about 49 expected in real time). The
  floor is **not** lowered, because a low count means steps really were late or dropped. Instead the
  project has `retries: 1` (shown as flaky). Root cause belongs to Phase 2 **T7 (RV-14, scheduler
  headroom)**, which the 6× CPU-throttle stress test also reports (report-only).
  **2026-11-04 update:** it failed both tries on main `2415f61` (28 and 29). The check now counts steps
  against the **audio clock that actually elapsed** (±10%) instead of a wall-clock floor, and logs a
  `smoke-clocks` line (wall s, audio s, ratio, steps, expected range, grid gaps). Dropped or late steps
  still fail (a 1-in-6 drop mutant scores 41: it passed the old `> 30` floor and fails the new check).
  The audio clock must keep ≥ 0.5× wall time on every engine.
  **First CI result on PR #22 (automated):** CI WebKit's audio clock runs at real time (1.00×), and the
  sequencer **drops about 30% of steps** there (32–34 scheduled vs 45–55 expected, 13–14 grid gaps). So
  the WebKit failure is **not** a harness margin issue: it is the T7 scheduler-headroom problem showing up
  on a starved CI box. The `smoke-clocks` line also logs re-anchors, skipped steps and 25 ms timer lateness.

## Informational, non-blocking

- **Lighthouse CI** (`lighthouse` job, `continue-on-error: true`). Reports are still generated every run and kept as the private `lighthouse-reports` Actions artifact (30 days), so performance reporting is preserved. Its strict `lighthouse:no-pwa`
  preset fails on the single-file build (unminified inline JS/CSS, unused JS, viewport). Reports are
  written to the runner's filesystem only (`--upload.target=filesystem`); nothing is published to
  Lighthouse's public storage (Dennel, 2026-11-01).
- **perf: frame-time budget** (`tests/timing.spec.js`, nightly). The test is headless-only, as its
  title says ("headless = smoke only"). On a 2-core sandbox it sits at p95 33.4 ms on base and on
  every Phase 1 branch, because frames snap to vsync multiples. Treat it as a trend signal, not
  a gate. Real-device frame pacing is part of the manual checklist.
- **RV-08 soak** (`tests/rv08-soak.spec.js`): report-only by design; run with `RV_SOAK_MIN=10`.

## Out of date (not in the online run)

- **`phase2-pause.spec.js`**: three checks expect a pause to clear the rings and plan them again. Since v0.5.0 the pause
  keeps them where they are. Measured on 2026-12-24: the kept rings land on the beat after Resume (error under 0.001 ms,
  `timing.spec.js`), and the music is back at its old loudness within half a second.
