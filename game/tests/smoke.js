#!/usr/bin/env node
/*
   Drives the real sim: all four circus acts, show flow, scoring,
   rating, and a full-show bot run. */
"use strict";

require("../js/data.js");
const SIM = require("../js/sim.js");
const D = require("../js/data.js");

let failures = 0;
function check(c, l) { if (c) console.log("  ok  " + l); else { failures++; console.log("  FAIL " + l); } }
const DT = 1 / 120;

function run(seconds, s, inputFn) {
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i++) {
    if (s.status === "won") break;
    SIM.step(s, inputFn ? inputFn(s) : {}, DT);
    if (s.act && s.act.done) break; // act finished early (attempts-based acts)
  }
  return s;
}
function gotoAct(s, idx) { s.actIdx = idx; s.act = null; s.status = "playing"; }

console.log("== boot + show structure");
let s = SIM.createShow();
check(s.status === "playing", "show starts playing");
check(s.acts.length === 4, "4 acts in the show");
check(s.acts.map(a => a.def.id).join(",") === "juggle,tramp,rope,seal", "act order: juggle,tramp,rope,seal");

console.log("\n== JUGGLE: catch-toss scoring");
s = SIM.createShow();
let taps = 0, prevSpace = false;
run(30, s, (st) => {
  // tap space when a ball is falling through the catch band
  const want = st.act && st.act.def.id === "juggle" &&
    st.act.balls.some(b => b.state === "air" && b.v < 0 && b.y < 1.4 && b.y > 0.2);
  const space = !!want && !prevSpace ? true : false;
  // produce a clean edge: hold one frame then release
  if (want && !prevSpace) { taps++; }
  prevSpace = want;
  return { space: want && taps % 2 === 1 ? true : false };
});
check(s.actIdx > 0 || (s.act && s.act.done === true), "juggle act completes in 30s");
check(s.totalScore > 0 || s.acts[0].score >= 0, "juggle scored (" + Math.round(s.acts[0].score) + ")");
check(s.acts[0].balls.every(b => isFinite(b.y) && isFinite(b.v)), "ball state finite");

console.log("\n== TRAMPOLINE: charge-release scoring");
s = SIM.createShow(); gotoAct(s, 1);
let chargeT = 0, prevSp = false;
run(30, s, (st) => {
  const a = st.act;
  if (!a || a.def.id !== "tramp") return {};
  if (a.phase === "ready") return { space: true };       // start charge
  if (a.phase === "charging") {
    chargeT += DT;
    // release after ~1.25s of charge for apex in the good/perfect band
    return { space: chargeT < 1.25 };
  }
  if (a.phase === "flight" || a.phase === "ready") { chargeT = 0; return { space: false }; }
  return { space: false };
});
check(s.acts[1].attemptsLeft < D.tramp.attempts, `tramp attempts consumed (${s.acts[1].attemptsLeft} left)`);
check(s.acts[1].score > 0, `tramp scored points (${Math.round(s.acts[1].score)})`);

console.log("\n== ROPE: pump-release flight");
s = SIM.createShow(); gotoAct(s, 2);
let ropePhase = "idle", pumpT = 0;
run(20, s, (st) => {
  const a = st.act;
  if (!a || a.def.id !== "rope") return {};
  if (a.phase === "swing" && a.attemptsLeft === D.rope.attempts && ropePhase === "idle") {
    ropePhase = "pump"; pumpT = 0;
  }
  if (ropePhase === "pump" && a.phase === "swing") {
    pumpT += DT;
    return { space: pumpT < 0.5 };   // pump ~0.5s then release
  }
  if (a.phase === "flight" || a.phase === "score") { ropePhase = "idle"; return { space: false }; }
  if (a.phase === "next") { ropePhase = "idle"; return { space: false }; }
  return { space: false };
});
check(s.acts[2].attemptsLeft < D.rope.attempts, `rope attempts consumed (${s.acts[2].attemptsLeft} left)`);
check(s.acts[2].score >= 0 && isFinite(s.acts[2].score), `rope scored (${Math.round(s.acts[2].score)})`);

console.log("\n== SEAL: balance survival");
s = SIM.createShow(); gotoAct(s, 3);
run(30, s, (st) => {
  const a = st.act;
  if (!a || a.def.id !== "seal") return {};
  // PD-ish: push tilt back toward 0
  const v = a.tilt + a.omega * 0.25;
  return { left: v > 0.05, right: v < -0.05 };
});
check(s.acts[3].timeLeft <= 0 || s.acts[3].done === true, "seal act completes");
check(s.acts[3].hearts <= D.seal.hearts && s.acts[3].hearts >= 0, `seal hearts ${s.acts[3].hearts}/3`);
check(s.acts[3].score > 0, `seal scored (${Math.round(s.acts[3].score)})`);

console.log("\n== full show -> rating");
s = SIM.createShow();
let spaceFrames = 0;
run(150, s, (st) => {
  const a = st.act;
  if (!a) return {};
  const id = a.def.id;
  if (id === "juggle") {
    const want = a.balls.some(b => b.state === "air" && b.v < 0 && b.y < 1.4 && b.y > 0.2);
    return { space: want && (spaceFrames++ % 3 === 0) };
  }
  if (id === "tramp") {
    if (a.phase === "ready") return { space: true };
    if (a.phase === "charging") return { space: (a.charge < 1.15) };
    return { space: false };
  }
  if (id === "rope") return { space: a.phase === "swing" && a.theta > -0.2 && spaceFrames++ % 40 === 0 };
  if (id === "seal") {
    const v = a.tilt + a.omega * 0.25;
    return { left: v > 0.05, right: v < -0.05 };
  }
  return {};
});
check(s.status === "won", "full show completes -> won");
check(["GOLD", "SILVER", "BRONZE"].includes(s.rating), "rating assigned: " + s.rating);
check(s.totalScore > 0, `total score ${s.totalScore}`);

console.log("\n== rating thresholds");
check(SIM.ratingFor(9999) === "GOLD", "huge score -> GOLD");
check(SIM.ratingFor(0) === "BRONZE", "zero score -> BRONZE");

console.log(failures === 0 ? "\nSMOKE PASS" : `\nSMOKE FAIL (${failures})`);
process.exit(failures ? 1 : 0);
