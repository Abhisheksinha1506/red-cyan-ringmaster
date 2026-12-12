/*
   Circus-show engine: four skill acts (juggling, trampoline, rope
   swing, seal balance) sequenced as a show. No DOM — Node-testable. */
(function (root) {
  "use strict";

  const D = root.GF_DATA;

  function mkAct(idx) {
    const def = D.acts[idx];
    const a = { def, idx, score: 0, timeLeft: def.duration || 0, attemptsLeft: def.attempts || 0, done: false };
    switch (def.id) {
      case "juggle":
        a.balls = [];
        for (let i = 0; i < D.juggle.balls; i++) {
          a.balls.push({ x: 0.3 + i * 0.2, y: 0.5 + i * 1.1, v: D.juggle.tossV * (1 - i * 0.15), state: "air", t: 0 });
        }
        a.combo = 0;
        break;
      case "tramp":
        a.phase = "ready";       // ready -> charging -> flight -> landing -> ready
        a.charge = 0; a.vy = 0; a.y = 0; a.apex = 0;
        break;
      case "rope":
        a.theta = 0.5; a.omega = 0; a.phase = "swing"; // swing -> flight -> score -> next
        a.px = 0; a.py = 0; a.vx = 0; a.vy = 0; a.landX = null; a.best = 0;
        break;
      case "seal":
        a.tilt = 0; a.omega = 0; a.hearts = D.seal.hearts;
        a.pushT = 1.5; a.alive = true; a.elapsed = 0;
        break;
    }
    return a;
  }

  function createShow() {
    return {
      status: "playing", actIdx: 0, totalScore: 0,
      acts: D.acts.map((_, i) => mkAct(i)),
      act: null, prevSpace: false, spaceEdge: false, showT: 0
    };
  }

  function startAct(s) {
    s.act = s.acts[s.actIdx];
    if (!s.act._started) { /* acts pre-built in createShow */ }
  }

  /* ---------- JUGGLE ---------- */
  function stepJuggle(a, input, dt) {
    const J = D.juggle;
    a.timeLeft -= dt;
    for (const b of a.balls) {
      if (b.state === "air") {
        b.v -= J.gravity * dt;
        b.y += b.v * dt;
        if (b.v < 0 && b.y <= 1.4 && input.spaceEdge) {
          // caught near catch height -> re-toss
          b.v = J.tossV; b.y = Math.max(b.y, 1.2);
          a.score += J.scorePer; a.combo++;
        } else if (b.y <= 0) {
          b.state = "ground"; b.t = J.respawnDelay;
          a.score = Math.max(0, a.score - J.dropPenalty); a.combo = 0;
        }
      } else if (b.state === "ground") {
        b.t -= dt;
        if (b.t <= 0) { b.state = "air"; b.v = J.tossV * 0.8; b.y = 0.4; }
      }
    }
    if (a.timeLeft <= 0.001) a.done = true;
  }

  /* ---------- TRAMPOLINE ---------- */
  function stepTramp(a, input, dt) {
    const T = D.tramp;
    if (a.attemptsLeft <= 0) { a.done = true; return; }
    if (a.phase === "ready") {
      if (input.space) { a.phase = "charging"; a.charge = 0; }
    } else if (a.phase === "charging") {
      a.charge = Math.min(1.4, a.charge + dt * 0.9);
      if (!input.space) {
        // release -> jump
        a.vy = T.bounceV * a.charge;
        a.phase = "flight"; a.y = 0; a.apex = 0;
      }
    } else if (a.phase === "flight") {
      a.vy -= T.gravity * dt;
      a.y += a.vy * dt;
      a.apex = Math.max(a.apex, a.y);
      if (a.y <= 0 && a.vy < 0) {
        // landed: classify apex
        let pts = T.scoreBands.off;
        if (a.apex >= T.perfectLo && a.apex <= T.perfectHi) pts = T.scoreBands.perfect;
        else if (a.apex >= T.targetLo && a.apex <= T.targetHi) pts = T.scoreBands.good;
        else if (a.apex > 0.5) pts = T.scoreBands.weak;
        a.score += pts; a.attemptsLeft--; a.phase = "ready"; a.charge = 0;
      }
    }
  }

  /* ---------- ROPE SWING ---------- */
  function stepRope(a, input, dt) {
    const R = D.rope;
    if (a.attemptsLeft <= 0) { a.done = true; return; }
    if (a.phase === "swing") {
      // pendulum: theta oscillates; holding space pumps at bottom of arc
      const acc = -(R.gravity / R.length) * Math.sin(a.theta) - 0.15 * a.omega;
      a.omega += acc * dt;
      if (input.space && Math.abs(a.theta) < 0.35) {
        a.omega += R.pumpGain * dt * (a.omega >= 0 ? 1 : -1);
        a.omega = Math.max(-R.maxPump, Math.min(R.maxPump, a.omega));
      }
      a.theta += a.omega * dt;
      if (!input.space && a._wasSpace && Math.abs(a.omega) > 0.4) {
        // released the pump -> let go
        a.phase = "flight";
        const L = R.length * 6;
        a.px = Math.sin(a.theta) * L;
        a.py = -Math.cos(a.theta) * L;
        a.vx = Math.cos(a.theta) * a.omega * L;
        a.vy = -Math.sin(a.theta) * a.omega * L;
      }
      a._wasSpace = input.space;
      if (Math.abs(a.theta) > 1.2) { a.theta = Math.sign(a.theta) * 1.2; a.omega *= 0.5; }
    } else if (a.phase === "flight") {
      a.vy += R.gravity * dt * 0.55;   // scaled gravity for stage feel
      a.px += a.vx * dt; a.py += a.vy * dt;
      if (a.py >= 0) {
        a.landX = a.px; a.phase = "score";
      }
    } else if (a.phase === "score") {
      const miss = Math.abs(a.landX - R.targetX);
      const pts = Math.max(0, Math.round(D.acts[2].par - miss * R.scoreFalloff));
      a.score += pts; a.best = Math.max(a.best, pts);
      a.attemptsLeft--; a.phase = "next";
    } else if (a.phase === "next") {
      // brief pause then reset pendulum for next attempt
      a._nextT = (a._nextT || 0) + dt;
      if (a._nextT > 0.8) {
        a._nextT = 0; a.theta = 0.5; a.omega = 0; a.phase = "swing";
        a.px = a.py = a.vx = a.vy = 0; a.landX = null;
      }
    }
  }

  /* ---------- SEAL BALANCE ---------- */
  function stepSeal(a, input, dt) {
    const S = D.seal;
    a.timeLeft -= dt; a.elapsed += dt;
    if (a.hearts <= 0) { a.done = true; return; }
    // random pushes
    a.pushT -= dt;
    if (a.pushT <= 0) {
      a.pushT = S.pushInterval[0] + Math.random() * (S.pushInterval[1] - S.pushInterval[0]);
      const str = S.pushStrength[0] + Math.random() * (S.pushStrength[1] - S.pushStrength[0]);
      a.omega += (Math.random() < 0.5 ? -1 : 1) * str;
    }
    // player counter-torque
    if (input.left) a.omega -= S.playerGain * dt;
    if (input.right) a.omega += S.playerGain * dt;
    a.omega *= (1 - S.tiltDecay * dt);
    a.tilt += a.omega * dt;
    a.tilt = Math.max(-1.3, Math.min(1.3, a.tilt));
    a.score += S.scorePerSec * dt * Math.max(0, 1 - Math.abs(a.tilt));
    if (Math.abs(a.tilt) >= S.fallAt) {
      a.hearts--; a.tilt = 0; a.omega = 0;
    }
    if (a.timeLeft <= 0.001) a.done = true;
  }

  /* ---------- SHOW FLOW ---------- */
  function step(s, input, dt) {
    if (s.status !== "playing") return;
    s.showT += dt;
    s.spaceEdge = input.space && !s.prevSpace;
    s.prevSpace = !!input.space;
    input.spaceEdge = s.spaceEdge;   // expose edge to act steppers
    if (!s.act) startAct(s);
    const a = s.act;
    switch (a.def.id) {
      case "juggle":  stepJuggle(a, input, dt); break;
      case "tramp":   stepTramp(a, input, dt); break;
      case "rope":    stepRope(a, input, dt); break;
      case "seal":    stepSeal(a, input, dt); break;
    }
    if (a.done) {
      s.totalScore += Math.round(a.score);
      s.actIdx++;
      s.act = null;
      if (s.actIdx >= D.acts.length) {
        s.status = "won";
        s.rating = ratingFor(s.totalScore);
      }
    }
  }

  function ratingFor(total) {
    const par = D.acts.reduce((a, d) => a + (d.par || 0), 0);
    if (total >= par * 0.9) return "GOLD";
    if (total >= par * 0.6) return "SILVER";
    return "BRONZE";
  }

  const API = { createShow, step, ratingFor };
  root.GF_SIM = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
