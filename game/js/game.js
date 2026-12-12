(function (root) {
  "use strict";

  const D = root.GF_DATA;
  const SIM = root.GF_SIM;
  const REN = root.GF_RENDER;
  const $ = (id) => (typeof document !== "undefined" ? document.getElementById(id) : null);
  const hasDOM = () => typeof document !== "undefined" && !!$("hud");

  let s = null, screen = "title", muted = false;
  const keys = {};

  let AC = null;
  function ac() { if (muted || typeof root.AudioContext === "undefined") return null; if (!AC) AC = new root.AudioContext(); return AC; }
  function tone(f, dur, type, vol, when) {
    const c = ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || "square"; o.frequency.value = f;
    g.gain.setValueAtTime(vol || 0.05, c.currentTime + (when || 0));
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + (when || 0) + dur);
    o.connect(g); g.connect(c.destination);
    o.start(c.currentTime + (when || 0)); o.stop(c.currentTime + (when || 0) + dur + 0.02);
  }
  const sfx = {
    toss()   { tone(660, 0.08, "triangle", 0.05); },
    bounce() { tone(220, 0.15, "sine", 0.07); },
    score()  { tone(880, 0.12, "triangle", 0.05); tone(1174, 0.15, "triangle", 0.05, 0.09); },
    act()    { [523, 659, 784].forEach((f, i) => tone(f, 0.18, "triangle", 0.05, i * 0.12)); },
    win()    { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, "triangle", 0.06, i * 0.15)); },
    click()  { tone(600, 0.05, "square", 0.03); }
  };
  let lastScore = 0;

  function setScreen(name) {
    screen = name;
    if (!hasDOM()) return;
    ["title", "briefing", "play", "end"].forEach(n => {
      const el = $("screen-" + n); if (el) el.style.display = n === name ? "block" : "none";
    });
    if (name === "end") {
      const rating = s ? s.rating : "BRONZE";
      $("endTitle").textContent = "SHOW COMPLETE";
      $("endText").textContent = `Final score ${s ? s.totalScore : 0} — the crowd gives you ${rating}.`;
      $("endStats").textContent = s ? D.acts.map((d, i) => `${d.name}: ${s.acts[i].score | 0}`).join(" · ") : "";
      sfx.win();
    }
  }

  function newShow() { s = SIM.createShow(); lastScore = 0; setScreen("briefing"); sfx.click(); }
  function launch() { setScreen("play"); sfx.click(); }
  function toTitle() { setScreen("title"); sfx.click(); }

  function inputState() {
    return {
      left: !!(keys.arrowleft || keys.a),
      right: !!(keys.arrowright || keys.d),
      space: !!(keys[" "] || keys.spacebar)
    };
  }

  let last = 0;
  function frame(now) {
    if (!last) last = now;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (screen === "play" && s) {
      const sub = 1 / 120, steps = Math.max(1, Math.round(dt / sub));
      for (let i = 0; i < steps; i++) SIM.step(s, inputState(), dt / steps);
      if (s.status === "won") setScreen("end");
      sfxWatch();
      renderHUD();
    }
    if (hasDOM() && $("scene")) drawScene();
    requestAnimationFrame(frame);
  }

  function sfxWatch() {
    if (!s || !s.act) return;
    const sc = Math.round(s.act.score + s.totalScore);
    if (sc > lastScore) { sfx.score(); lastScore = sc; }
    const aid = s.act.def.id;
    if (aid === "juggle" && s.spaceEdge) sfx.toss();
    if (aid === "tramp" && s.act.phase === "flight" && s.act.vy > 3 && !s._tossed) { sfx.bounce(); s._tossed = true; }
    if (aid === "tramp" && s.act.phase !== "flight") s._tossed = false;
    if (aid === "rope" && s.act.phase === "score") { sfx.act(); s._ropeScored = true; }
    if (aid === "rope" && s.act.phase !== "score") s._ropeScored = false;
  }

  function renderHUD() {
    if (!s) return;
    const dots = D.acts.map((d, i) => i < s.actIdx ? "●" : i === s.actIdx ? "◐" : "○").join(" ");
    const el = $("actText"); if (el) el.textContent = dots;
    const sc = $("scoreText"); if (sc) sc.textContent = "SCORE " + s.totalScore;
    const cur = s.act ? ` · ${s.act.def.name}` : "";
    const el2 = $("curText"); if (el2) el2.textContent = cur;
  }

  function drawScene() {
    const cv = $("scene"); if (!cv || !s) return;
    const ctx = cv.getContext("2d");
    const dpr = (typeof devicePixelRatio !== "undefined" ? devicePixelRatio : 1);
    const view = { w: cv.clientWidth || 960, h: cv.clientHeight || 540 };
    if (cv.width !== Math.round(view.w * dpr)) { cv.width = Math.round(view.w * dpr); cv.height = Math.round(view.h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    REN.render(ctx, s, view, performance.now() / 1000);
  }

  function init() {
    if (!hasDOM()) return;
    window.addEventListener("keydown", (e) => {
      const k = e.key.toLowerCase(); keys[k] = true;
      if (k === " " || k === "spacebar") e.preventDefault();
      if (k === "m") { muted = !muted; $("muteBtn").textContent = muted ? "MUTED" : "SOUND"; }
    });
    window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });
    $("btnNew").onclick = newShow;
    $("btnBegin").onclick = launch;
    $("btnAgain").onclick = newShow;
    $("btnTitle2").onclick = toTitle;
    $("muteBtn").onclick = () => { muted = !muted; $("muteBtn").textContent = muted ? "MUTED" : "SOUND"; };
    setScreen("title");
    requestAnimationFrame(frame);
  }

  const GF = { newShow, launch, toTitle, setScreen, inputState };
  root.GF = GF;
  if (typeof module !== "undefined" && module.exports) module.exports = GF;
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
})(typeof window !== "undefined" ? window : globalThis);
