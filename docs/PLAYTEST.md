# Playtest — Red Cyan Ringmaster

## Automated (headless)

`node game/tests/smoke.js` — PASS. Covers:

- Juggle: act completes in 30 s, ball state finite, catch-toss scoring.
- Tramp: all 5 attempts consumed, points scored (125 in bot run).
- Rope: attempts consumed, flight/score phases exercised.
- Seal: completes, hearts bounded, balance scoring (144 in bot run).
- Full show: scripted bot finishes → `won` + rating assigned.
- Rating thresholds: max → GOLD, zero → BRONZE.

## Manual checklist (browser)

- [ ] Title → RAISE THE CURTAIN → briefing → CURTAIN UP.
- [ ] Juggle: SPACE catches falling balls; drops cost points.
- [ ] Tramp: hold SPACE charges bar; release in green band scores.
- [ ] Rope: hold SPACE pumps swing; release flies to target.
- [ ] Seal: ←/→ counters pushes; falls cost hearts.
- [ ] Act transitions show progress dots; final rating + per-act scores.
- [ ] ENCORE restarts cleanly; M toggles mute.

## Known rough edges accepted for this scope

- Rope release timing is the hardest skill; scoring is forgiving
  (floored at 0).
- One show, no persistence, no multiplayer.
