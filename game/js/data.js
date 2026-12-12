/*
   Original circus-performance game built on the recovered asset tree:
   juggling, trampoline, rope swing, seal balance (from JugglingBeam,
   TTrampoline, RopePendulum*, SealStand/SealBall paths). */
(function (root) {
  "use strict";

  const DATA = {
    title: "Red Cyan Ringmaster",
    subtitle: "Four acts under the red and cyan lights",
    acts: [
      { id: "juggle",  name: "JUGGLING",   asset: "Tools/JugglingBeam.brres",   duration: 30, par: 18 },
      { id: "tramp",   name: "TRAMPOLINE", asset: "Tools/TTrampoline.brres",    attempts: 5, par: 300 },
      { id: "rope",    name: "ROPE SWING", asset: "Tools/RopePendulumClown.brres", attempts: 3, par: 240 },
      { id: "seal",    name: "SEAL BALANCE", asset: "Tools/SealStand.brres",     duration: 30, par: 22 }
    ],
    juggle: {
      balls: 3, gravity: 9.8, tossV: 7.5, catchWindow: 0.35,
      scorePer: 10, dropPenalty: 5, respawnDelay: 0.8
    },
    tramp: {
      gravity: 12, bounceV: 11.0, targetLo: 6.5, targetHi: 9.0,
      perfectLo: 7.6, perfectHi: 8.4, attempts: 5,
      scoreBands: { perfect: 100, good: 60, weak: 25, off: 0 }
    },
    rope: {
      length: 1, gravity: 9.8, pumpGain: 0.6, maxPump: 1.4,
      targetX: 8.0, attempts: 3,
      scoreFalloff: 30   // points lost per tile of miss distance
    },
    seal: {
      tiltGain: 0.9, playerGain: 2.6, tiltDecay: 0.4,
      pushInterval: [1.2, 2.6], pushStrength: [0.25, 0.6],
      fallAt: 1.0, recoverBelow: 0.55, hearts: 3,
      scorePerSec: 5
    },
    colors: {
      bg: "#140b1e", ring: "#e8c96a", ball: "#ff8a5a", tramp: "#4d7dff",
      rope: "#d8e4cd", seal: "#c9a0ff", good: "#7ee08a", bad: "#ff6a55",
      ink: "#f0e6d2", dim: "#9a8fb0"
    }
  };

  root.GF_DATA = DATA;
  if (typeof module !== "undefined" && module.exports) module.exports = DATA;
})(typeof window !== "undefined" ? window : globalThis);
