# Build Plan — Red Cyan Ringmaster

## base

Gameplay rules Unknown.

## Platform decision

Browser (HTML5 Canvas + Web Audio).

## Architecture

- `game/js/sim.js` — show engine: act state machines (juggle physics,
  tramp charge/flight, rope pendulum/ballistics, seal tilt physics),
  scoring, rating. No DOM.
- `game/js/render.js` — per-act canvas visuals + show HUD.
- `game/js/game.js` — input (SPACE/arrows), screens, audio.
- `game/tests/smoke.js` — scripted-input bots per act + full show.

## Verification

- `node --check` all JS.
- `node game/tests/smoke.js` — structure, per-act completion/scoring,
  full-show win + rating, thresholds.

## Cycles

Max 12 per batch-config. First smoke run exposed real sim bugs:
tramp act def carried `duration` instead of `attempts` (instant-skip),
juggle read `input.spaceEdge` before it existed, and duration checks
suffered float-epsilon stalls — all fixed; smoke PASS.
