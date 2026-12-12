/* render.js — Canvas renderer for the circus show.
   Per-act visuals: juggling balls, trampoline bounce + power bar,
   rope pendulum + flight, seal balance meter. Plus show HUD strip. */
(function (root) {
  "use strict";

  function render(ctx, s, view, t) {
    const D = root.GF_DATA, C = D.colors;
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, view.w, view.h);
    // ring backdrop
    ctx.strokeStyle = C.ring; ctx.globalAlpha = 0.25; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(view.w / 2, view.h * 0.92, view.w * 0.42, view.h * 0.1, 0, Math.PI, 0); ctx.stroke();
    ctx.globalAlpha = 1;

    if (!s.act) { drawShowCard(ctx, s, view); return; }
    const a = s.act;
    ctx.fillStyle = C.ink; ctx.font = `bold ${Math.round(view.h * 0.055)}px monospace`;
    ctx.textAlign = "center";
    ctx.fillText(a.def.name, view.w / 2, view.h * 0.1);
    ctx.fillStyle = C.dim; ctx.font = `${Math.round(view.h * 0.028)}px monospace`;
    const hud = a.def.id === "tramp" ? `attempts ${a.attemptsLeft}/${D.tramp.attempts} · score ${Math.round(a.score)}`
      : a.def.id === "rope" ? `attempts ${a.attemptsLeft}/${D.rope.attempts} · best ${a.best}`
      : a.def.id === "seal" ? `hearts ${"♥".repeat(Math.max(0, a.hearts))}${"♡".repeat(Math.max(0, D.seal.hearts - a.hearts))} · score ${Math.round(a.score)}`
      : `score ${Math.round(a.score)} · time ${Math.max(0, a.timeLeft).toFixed(0)}s`;
    ctx.fillText(hud, view.w / 2, view.h * 0.14);

    if (a.def.id === "juggle") drawJuggle(ctx, a, view);
    else if (a.def.id === "tramp") drawTramp(ctx, a, view);
    else if (a.def.id === "rope") drawRope(ctx, a, view);
    else if (a.def.id === "seal") drawSeal(ctx, a, view);

    // score ticker
    ctx.fillStyle = C.dim; ctx.font = `${Math.round(view.h * 0.024)}px monospace`;
    ctx.fillText(`TOTAL ${s.totalScore}`, view.w / 2, view.h * 0.96);
  }

  function drawShowCard(ctx, s, view) {
    const C = root.GF_DATA.colors;
    ctx.fillStyle = C.ink; ctx.font = `bold ${Math.round(view.h * 0.07)}px monospace`;
    ctx.textAlign = "center";
    ctx.fillText("THE SHOW", view.w / 2, view.h * 0.4);
    ctx.fillStyle = C.dim; ctx.font = `${Math.round(view.h * 0.03)}px monospace`;
    ctx.fillText("curtain up…", view.w / 2, view.h * 0.48);
  }

  function drawJuggle(ctx, a, view) {
    const C = root.GF_DATA.colors;
    const groundY = view.h * 0.78, topY = view.h * 0.25;
    // catch-height guide
    ctx.strokeStyle = "rgba(232,201,106,.35)"; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(view.w * 0.15, view.h * 0.62); ctx.lineTo(view.w * 0.85, view.h * 0.62); ctx.stroke();
    ctx.setLineDash([]);
    for (const b of a.balls) {
      const bx = view.w * (0.25 + b.x * 0.5);
      const by = groundY - Math.min(6, b.y) / 6 * (groundY - topY);
      ctx.fillStyle = b.state === "ground" ? C.bad : C.ball;
      ctx.beginPath(); ctx.arc(bx, by, view.h * 0.028, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,.4)"; ctx.stroke();
    }
    // juggler
    ctx.fillStyle = C.ink;
    ctx.beginPath(); ctx.arc(view.w * 0.5, groundY + view.h * 0.02, view.h * 0.05, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(view.w * 0.5 - view.h * 0.02, groundY, view.h * 0.04, view.h * 0.06);
    ctx.fillStyle = C.dim; ctx.font = `${Math.round(view.h * 0.026)}px monospace`;
    ctx.fillText("SPACE to catch & toss — don't drop!", view.w / 2, view.h * 0.88);
  }

  function drawTramp(ctx, a, view) {
    const C = root.GF_DATA.colors, D = root.GF_DATA;
    const groundY = view.h * 0.82;
    // trampoline bed
    ctx.strokeStyle = C.tramp; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(view.w * 0.3, groundY); ctx.lineTo(view.w * 0.7, groundY); ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(view.w * 0.3, groundY); ctx.lineTo(view.w * 0.36, groundY + view.h * 0.05);
    ctx.moveTo(view.w * 0.7, groundY); ctx.lineTo(view.w * 0.64, groundY + view.h * 0.05); ctx.stroke();
    // target band
    const bandTop = view.h * 0.82 - (D.tramp.targetHi / 12) * view.h * 0.55;
    const bandBot = view.h * 0.82 - (D.tramp.targetLo / 12) * view.h * 0.55;
    ctx.fillStyle = "rgba(126,224,138,.15)";
    ctx.fillRect(view.w * 0.3, bandTop, view.w * 0.4, bandBot - bandTop);
    ctx.strokeStyle = C.good; ctx.setLineDash([4, 4]);
    ctx.strokeRect(view.w * 0.3, bandTop, view.w * 0.4, bandBot - bandTop); ctx.setLineDash([]);
    // performer
    const py = groundY - (a.y / 12) * view.h * 0.55;
    ctx.fillStyle = C.ball;
    ctx.beginPath(); ctx.arc(view.w * 0.5, py - view.h * 0.03, view.h * 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.dim; ctx.font = `${Math.round(view.h * 0.026)}px monospace`;
    if (a.phase === "charging") {
      // power bar
      const bw = view.w * 0.4, bx = view.w * 0.3, by = view.h * 0.9;
      ctx.fillStyle = "#000"; ctx.fillRect(bx, by, bw, view.h * 0.02);
      ctx.fillStyle = a.charge > 0.9 ? C.bad : C.good;
      ctx.fillRect(bx, by, bw * Math.min(1, a.charge / 1.4), view.h * 0.02);
      ctx.fillText("RELEASE in the green band!", view.w / 2, view.h * 0.86);
    } else {
      ctx.fillText("hold SPACE to charge · release to bounce", view.w / 2, view.h * 0.86);
    }
  }

  function drawRope(ctx, a, view) {
    const C = root.GF_DATA.colors, D = root.GF_DATA;
    const cx = view.w / 2, pivotY = view.h * 0.18, L = view.h * 0.5;
    if (a.phase === "swing" || a.phase === "next") {
      const bx = cx + Math.sin(a.theta) * L, by = pivotY + Math.cos(a.theta) * L;
      ctx.strokeStyle = C.rope; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx, pivotY); ctx.lineTo(bx, by); ctx.stroke();
      ctx.fillStyle = C.ball;
      ctx.beginPath(); ctx.arc(bx, by, view.h * 0.04, 0, Math.PI * 2); ctx.fill();
      // swing arc guide
      ctx.strokeStyle = "rgba(216,228,205,.2)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, pivotY, L, Math.PI * 0.28, Math.PI * 0.72); ctx.stroke();
      ctx.fillStyle = C.dim; ctx.font = `${Math.round(view.h * 0.026)}px monospace`;
      ctx.fillText("hold SPACE to pump · release to let go", view.w / 2, view.h * 0.9);
    } else {
      // flight/score: show trajectory result
      const groundY = view.h * 0.82;
      const scale = view.w / 14;
      const tx = cx + (D.rope.targetX - 7) * scale;
      ctx.strokeStyle = C.good; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(tx, groundY); ctx.lineTo(tx, groundY - view.h * 0.12); ctx.stroke();
      ctx.fillStyle = C.good; ctx.font = `${Math.round(view.h * 0.026)}px monospace`;
      ctx.fillText("TARGET", tx, groundY + view.h * 0.035);
      if (a.landX != null) {
        const lx = cx + (a.landX - 7) * scale;
        ctx.strokeStyle = C.ball; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(lx, groundY); ctx.lineTo(lx, groundY - view.h * 0.1); ctx.stroke();
        ctx.fillStyle = C.ink; ctx.font = `${Math.round(view.h * 0.03)}px monospace`;
        ctx.fillText(`landed ${a.landX.toFixed(1)} — +${a.best || a.score}pts`, view.w / 2, view.h * 0.5);
      }
    }
  }

  function drawSeal(ctx, a, view) {
    const C = root.GF_DATA.colors, D = root.GF_DATA;
    const cx = view.w / 2, cy = view.h * 0.55;
    // balance platform + tilt indicator
    ctx.strokeStyle = C.dim; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - view.w * 0.3, cy + view.h * 0.18); ctx.lineTo(cx + view.w * 0.3, cy + view.h * 0.18); ctx.stroke();
    // tilt gauge
    const gw = view.w * 0.3, gx = cx - gw / 2, gy = view.h * 0.82;
    ctx.fillStyle = "#000"; ctx.fillRect(gx, gy, gw, view.h * 0.025);
    const tx = gx + gw * (0.5 + a.tilt / 2 * 0.9);
    ctx.fillStyle = Math.abs(a.tilt) > 0.7 ? C.bad : C.good;
    ctx.fillRect(tx - 3, gy - 4, 6, view.h * 0.045);
    ctx.strokeStyle = C.dim; ctx.strokeRect(gx, gy, gw, view.h * 0.025);
    // seal blob tilted
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a.tilt * 0.9);
    ctx.fillStyle = a.hearts <= 0 ? C.bad : C.seal;
    ctx.beginPath(); ctx.ellipse(0, 0, view.w * 0.07, view.h * 0.05, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(-view.w * 0.025, -view.h * 0.01, view.h * 0.012, 0, Math.PI * 2);
    ctx.arc(view.w * 0.025, -view.h * 0.01, view.h * 0.012, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = C.dim; ctx.font = `${Math.round(view.h * 0.026)}px monospace`;
    ctx.fillText("← → to counter the pushes — don't fall!", view.w / 2, view.h * 0.93);
  }

  root.GF_RENDER = { render };
  if (typeof module !== "undefined" && module.exports) module.exports = root.GF_RENDER;
})(typeof window !== "undefined" ? window : globalThis);
