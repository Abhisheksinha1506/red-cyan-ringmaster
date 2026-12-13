/* render.js — Canvas renderer for the circus show.
   Red-and-cyan big top: spotlight cones, ring-bulb marquee, detailed
   props per act — juggling pins, trampoline + power band, rope
   pendulum flight, seal balance on a tilting platform. Show HUD. */
(function (root) {
  "use strict";

  const FX = (typeof window !== "undefined" ? window.FX : require("./fx.js"));

  function render(ctx, s, view, t) {
    const D = root.GF_DATA, C = D.colors;
    const W = view.w, H = view.h;

    // ---- backdrop: midnight big top ----
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#0d0716"); bg.addColorStop(0.55, C.bg); bg.addColorStop(1, "#0a0512");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // spotlight cones (red + cyan)
    for (const [sx, col, ph] of [[W * 0.3, "255,80,120", 0], [W * 0.7, "80,220,255", 2]]) {
      const flick = 0.05 + 0.02 * Math.sin(t * 6 + ph);
      const g = ctx.createLinearGradient(sx, 0, sx, H);
      g.addColorStop(0, `rgba(${col},${flick * 2.2})`);
      g.addColorStop(0.7, `rgba(${col},${flick * 0.4})`);
      g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(sx - 14, 0); ctx.lineTo(sx + 14, 0);
      ctx.lineTo(sx + W * 0.12, H); ctx.lineTo(sx - W * 0.12, H);
      ctx.closePath(); ctx.fill();
    }

    // ring backdrop — two neon ellipses (red/cyan theme)
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(255,80,120,0.3)";
    ctx.beginPath(); ctx.ellipse(W / 2, H * 0.94, W * 0.44, H * 0.1, 0, Math.PI, 0); ctx.stroke();
    ctx.strokeStyle = "rgba(80,220,255,0.3)";
    ctx.beginPath(); ctx.ellipse(W / 2, H * 0.95, W * 0.4, H * 0.09, 0, Math.PI, 0); ctx.stroke();
    // ring rope bulbs
    for (let i = 0; i < 16; i++) {
      const a = Math.PI + (i + 0.5) / 16 * Math.PI;
      const bx = W / 2 + Math.cos(a) * W * 0.42, by = H * 0.94 + Math.sin(a) * H * 0.085;
      const on = Math.sin(t * 4 + i) > 0;
      ctx.fillStyle = on ? (i % 2 ? "#ff5078" : "#50dcff") : "rgba(255,255,255,0.15)";
      ctx.beginPath(); ctx.arc(bx, by, 3, 0, 7); ctx.fill();
    }
    // ground
    ctx.fillStyle = "#1a0f24"; ctx.fillRect(0, H * 0.86, W, H * 0.14);
    ctx.fillStyle = "rgba(232,201,106,0.12)";
    ctx.beginPath(); ctx.ellipse(W / 2, H * 0.88, W * 0.3, H * 0.05, 0, 0, 7); ctx.fill();

    if (!s.act) { drawShowCard(ctx, s, view, t); FX.vignette(ctx, W, H, 0.45); return; }
    const a = s.act;

    // ---- HUD strip ----
    ctx.fillStyle = "rgba(8,4,14,0.8)"; ctx.fillRect(0, 0, W, H * 0.1);
    ctx.fillStyle = C.ink; ctx.font = `bold ${Math.round(H * 0.045)}px 'Trebuchet MS', sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(a.def.name, W / 2, H * 0.032);
    ctx.fillStyle = C.dim; ctx.font = `${Math.round(H * 0.024)}px 'Trebuchet MS', sans-serif`;
    const hud = a.def.id === "tramp" ? `attempts ${a.attemptsLeft}/${D.tramp.attempts} · score ${Math.round(a.score)}`
      : a.def.id === "rope" ? `attempts ${a.attemptsLeft}/${D.rope.attempts} · best ${a.best}`
      : a.def.id === "seal" ? `hearts ${"♥".repeat(Math.max(0, a.hearts))}${"♡".repeat(Math.max(0, D.seal.hearts - a.hearts))} · score ${Math.round(a.score)}`
      : `score ${Math.round(a.score)} · time ${Math.max(0, a.timeLeft).toFixed(0)}s`;
    ctx.fillText(hud, W / 2, H * 0.072);

    if (a.def.id === "juggle") drawJuggle(ctx, a, view, t);
    else if (a.def.id === "tramp") drawTramp(ctx, a, view, t);
    else if (a.def.id === "rope") drawRope(ctx, a, view, t);
    else if (a.def.id === "seal") drawSeal(ctx, a, view, t);

    // score ticker
    ctx.fillStyle = C.dim; ctx.font = `${Math.round(H * 0.024)}px 'Trebuchet MS', sans-serif`;
    ctx.fillText(`TOTAL ${s.totalScore}`, W / 2, H * 0.97);
    FX.vignette(ctx, W, H, 0.45);
  }

  function drawShowCard(ctx, s, view, t) {
    const C = root.GF_DATA.colors;
    // ringmaster silhouette center stage
    const cx = view.w / 2, gy = view.h * 0.8;
    ctx.save(); ctx.translate(cx, gy);
    // top hat
    ctx.fillStyle = "#1c1226";
    ctx.fillRect(-16, -view.h * 0.16, 32, view.h * 0.05);
    ctx.fillRect(-22, -view.h * 0.115, 44, view.h * 0.015);
    ctx.fillStyle = "#e8c96a"; ctx.fillRect(-16, -view.h * 0.125, 32, view.h * 0.012);
    // body
    ctx.fillStyle = "#5a1c3a";
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.quadraticCurveTo(0, -view.h * 0.12, 14, 0); ctx.lineTo(18, view.h * 0.1); ctx.lineTo(-18, view.h * 0.1); ctx.closePath(); ctx.fill();
    // head
    ctx.fillStyle = "#f0c8a0"; ctx.beginPath(); ctx.arc(0, -view.h * 0.13, view.h * 0.035, 0, 7); ctx.fill();
    // mustache
    ctx.fillStyle = "#3a2a1a";
    ctx.beginPath(); ctx.ellipse(-4, -view.h * 0.115, 5, 2.5, 0.3, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(4, -view.h * 0.115, 5, 2.5, -0.3, 0, 7); ctx.fill();
    // whip arm
    ctx.strokeStyle = "#8a6a30"; ctx.lineWidth = 3;
    const wh = Math.sin(t * 2) * 8;
    ctx.beginPath(); ctx.moveTo(14, -view.h * 0.05); ctx.quadraticCurveTo(34, -view.h * 0.02 + wh, 44, -view.h * 0.06 + wh); ctx.stroke();
    ctx.restore();
    FX.glow(ctx, cx, gy - view.h * 0.1, 60, "#e8c96a", 0.25);

    ctx.fillStyle = C.ink; ctx.font = `bold ${Math.round(view.h * 0.065)}px 'Trebuchet MS', sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("THE SHOW", view.w / 2, view.h * 0.3);
    ctx.fillStyle = C.dim; ctx.font = `${Math.round(view.h * 0.03)}px 'Trebuchet MS', sans-serif`;
    ctx.fillText("curtain up…", view.w / 2, view.h * 0.38);
    ctx.fillStyle = "#50dcff";
    ctx.font = `${Math.round(view.h * 0.024)}px 'Trebuchet MS', sans-serif`;
    ctx.fillText("SPACE advances · keep the crowd happy", view.w / 2, view.h * 0.46);
  }

  /* ---------- acts ---------- */
  function juggler(ctx, x, y, size, t) {
    // small juggler figure
    ctx.fillStyle = "rgba(0,0,0,.4)";
    ctx.beginPath(); ctx.ellipse(x, y + 3, size * 0.5, size * 0.14, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "#ff8a5a"; ctx.lineWidth = size * 0.12; ctx.lineCap = "round";
    const st = Math.sin(t * 8) * size * 0.2;
    ctx.beginPath(); ctx.moveTo(x - size * 0.16, y - size * 0.1); ctx.lineTo(x - size * 0.2 + st, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + size * 0.16, y - size * 0.1); ctx.lineTo(x + size * 0.2 - st, y); ctx.stroke();
    ctx.fillStyle = "#ff8a5a";
    ctx.beginPath(); ctx.moveTo(x - size * 0.22, y - size * 0.42); ctx.quadraticCurveTo(x, y - size * 0.62, x + size * 0.22, y - size * 0.42); ctx.lineTo(x + size * 0.18, y - size * 0.1); ctx.lineTo(x - size * 0.18, y - size * 0.1); ctx.closePath(); ctx.fill();
    // arms up juggling
    ctx.strokeStyle = "#ff8a5a"; ctx.lineWidth = size * 0.1;
    ctx.beginPath(); ctx.moveTo(x - size * 0.18, y - size * 0.36); ctx.lineTo(x - size * 0.34, y - size * 0.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + size * 0.18, y - size * 0.36); ctx.lineTo(x + size * 0.34, y - size * 0.6); ctx.stroke();
    ctx.fillStyle = "#f0c8a0"; ctx.beginPath(); ctx.arc(x, y - size * 0.56, size * 0.14, 0, 7); ctx.fill();
    ctx.fillStyle = "#e8c96a"; ctx.beginPath(); ctx.arc(x, y - size * 0.66, size * 0.16, Math.PI, 0); ctx.fill();
    ctx.fillRect(x - size * 0.18, y - size * 0.67, size * 0.36, size * 0.05);
  }

  function drawJuggle(ctx, a, view, t) {
    const C = root.GF_DATA.colors;
    const groundY = view.h * 0.78, topY = view.h * 0.25;
    // juggling pins mat
    ctx.fillStyle = "rgba(232,201,106,0.08)";
    ctx.beginPath(); ctx.ellipse(view.w / 2, groundY + 14, view.w * 0.16, view.h * 0.03, 0, 0, 7); ctx.fill();
    // catch-height guide
    ctx.strokeStyle = "rgba(232,201,106,.35)"; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(view.w * 0.15, view.h * 0.62); ctx.lineTo(view.w * 0.85, view.h * 0.62); ctx.stroke();
    ctx.setLineDash([]);
    for (const b of a.balls) {
      const bx = view.w * (0.25 + b.x * 0.5);
      const by = groundY - Math.min(6, b.y) / 6 * (groundY - topY);
      if (b.state === "air") FX.glow(ctx, bx, by, 14, "#ff8a5a", 0.4);
      ctx.fillStyle = b.state === "ground" ? C.bad : C.ball;
      ctx.beginPath(); ctx.arc(bx, by, view.h * 0.028, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,.4)"; ctx.lineWidth = 2; ctx.stroke();
      // pin stripe
      ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(bx, by, view.h * 0.02, 0, Math.PI); ctx.stroke();
    }
    juggler(ctx, view.w * 0.5, groundY + view.h * 0.02, view.h * 0.16, t);
    ctx.fillStyle = C.dim; ctx.font = `${Math.round(view.h * 0.026)}px 'Trebuchet MS', sans-serif`;
    ctx.fillText("SPACE to catch & toss — don't drop!", view.w / 2, view.h * 0.9);
  }

  function drawTramp(ctx, a, view, t) {
    const C = root.GF_DATA.colors, D = root.GF_DATA;
    const groundY = view.h * 0.82;
    // trampoline frame
    ctx.strokeStyle = "#8a94a8"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(view.w * 0.28, groundY); ctx.lineTo(view.w * 0.72, groundY); ctx.stroke();
    // legs
    ctx.strokeStyle = "#5a6478"; ctx.lineWidth = 5;
    for (const lx of [0.3, 0.4, 0.5, 0.6, 0.7]) {
      ctx.beginPath(); ctx.moveTo(view.w * lx, groundY); ctx.lineTo(view.w * (lx - 0.04), groundY + view.h * 0.06); ctx.stroke();
    }
    // mat with sag when performer lands
    const sag = a.phase === "flight" ? 6 : 0;
    ctx.strokeStyle = C.tramp; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(view.w * 0.3, groundY); ctx.quadraticCurveTo(view.w * 0.5, groundY + sag, view.w * 0.7, groundY); ctx.stroke();
    // target band
    const bandTop = view.h * 0.82 - (D.tramp.targetHi / 12) * view.h * 0.55;
    const bandBot = view.h * 0.82 - (D.tramp.targetLo / 12) * view.h * 0.55;
    ctx.fillStyle = "rgba(126,224,138,.18)";
    ctx.fillRect(view.w * 0.3, bandTop, view.w * 0.4, bandBot - bandTop);
    ctx.strokeStyle = C.good; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.5;
    ctx.strokeRect(view.w * 0.3, bandTop, view.w * 0.4, bandBot - bandTop); ctx.setLineDash([]);
    // perfect zone
    const pTop = view.h * 0.82 - (D.tramp.perfectHi / 12) * view.h * 0.55;
    const pBot = view.h * 0.82 - (D.tramp.perfectLo / 12) * view.h * 0.55;
    ctx.fillStyle = "rgba(255,215,94,0.15)";
    ctx.fillRect(view.w * 0.3, pTop, view.w * 0.4, pBot - pTop);
    // performer
    const py = groundY - (a.y / 12) * view.h * 0.55;
    ctx.fillStyle = "rgba(0,0,0,.35)";
    ctx.beginPath(); ctx.ellipse(view.w * 0.5, groundY + 4, view.h * 0.04, view.h * 0.012, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(view.w * 0.5, py);
    if (a.phase === "flight") ctx.rotate(Math.sin(t * 10) * 0.3);
    // body
    ctx.fillStyle = C.ball;
    ctx.beginPath(); ctx.ellipse(0, -view.h * 0.035, view.h * 0.032, view.h * 0.05, 0, 0, 7); ctx.fill();
    // head
    ctx.beginPath(); ctx.arc(0, -view.h * 0.095, view.h * 0.026, 0, 7); ctx.fill();
    // limbs tucked
    ctx.strokeStyle = C.ball; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-8, -view.h * 0.06); ctx.lineTo(-14, -view.h * 0.02); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -view.h * 0.06); ctx.lineTo(14, -view.h * 0.02); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = C.dim; ctx.font = `${Math.round(view.h * 0.026)}px 'Trebuchet MS', sans-serif`;
    if (a.phase === "charging") {
      const bw = view.w * 0.4, bx = view.w * 0.3, by = view.h * 0.9;
      ctx.fillStyle = "#000"; ctx.fillRect(bx - 2, by - 2, bw + 4, view.h * 0.026);
      const pg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      pg.addColorStop(0, C.good); pg.addColorStop(0.75, "#ffd75e"); pg.addColorStop(1, C.bad);
      ctx.fillStyle = pg; ctx.fillRect(bx, by, bw * Math.min(1, a.charge / 1.4), view.h * 0.022);
      // target markers on bar
      ctx.fillStyle = "#fff";
      ctx.fillRect(bx + bw * (D.tramp.targetLo / 12), by - 3, 2, view.h * 0.028);
      ctx.fillRect(bx + bw * (D.tramp.targetHi / 12), by - 3, 2, view.h * 0.028);
      ctx.fillText("RELEASE in the green band!", view.w / 2, view.h * 0.85);
    } else {
      ctx.fillText("hold SPACE to charge · release to bounce", view.w / 2, view.h * 0.88);
    }
  }

  function drawRope(ctx, a, view, t) {
    const C = root.GF_DATA.colors, D = root.GF_DATA;
    const cx = view.w / 2, pivotY = view.h * 0.16, L = view.h * 0.5;
    // truss + pivot
    ctx.strokeStyle = "#5a6478"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx - view.w * 0.2, pivotY - 20); ctx.lineTo(cx + view.w * 0.2, pivotY - 20); ctx.stroke();
    ctx.fillStyle = "#8a94a8";
    ctx.beginPath(); ctx.arc(cx, pivotY - 8, 6, 0, 7); ctx.fill();
    if (a.phase === "swing" || a.phase === "next") {
      const bx = cx + Math.sin(a.theta) * L, by = pivotY + Math.cos(a.theta) * L;
      // rope
      ctx.strokeStyle = C.rope; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(cx, pivotY - 8); ctx.lineTo(bx, by); ctx.stroke();
      // swing arc guide
      ctx.strokeStyle = "rgba(216,228,205,.2)"; ctx.lineWidth = 1; ctx.setLineDash([3, 5]);
      ctx.beginPath(); ctx.arc(cx, pivotY - 8, L, Math.PI * 0.3, Math.PI * 0.7); ctx.stroke(); ctx.setLineDash([]);
      // performer at rope end
      ctx.save(); ctx.translate(bx, by);
      ctx.rotate(-a.theta * 0.8);
      ctx.fillStyle = C.ball;
      ctx.beginPath(); ctx.arc(0, -view.h * 0.03, view.h * 0.028, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, view.h * 0.015, view.h * 0.024, view.h * 0.045, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = C.ball; ctx.lineWidth = 5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-6, view.h * 0.03); ctx.lineTo(-12, view.h * 0.08); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(6, view.h * 0.03); ctx.lineTo(12, view.h * 0.08); ctx.stroke();
      ctx.restore();
      // speed indicator
      const spd = Math.abs(a.omega) * L;
      ctx.fillStyle = spd > 4 ? C.good : C.dim;
      ctx.font = `${Math.round(view.h * 0.02)}px 'Trebuchet MS', sans-serif`;
      ctx.fillText("SPEED " + spd.toFixed(1), cx, pivotY + L + view.h * 0.06);
      ctx.fillStyle = C.dim; ctx.font = `${Math.round(view.h * 0.026)}px 'Trebuchet MS', sans-serif`;
      ctx.fillText("hold SPACE to pump · release to let go", view.w / 2, view.h * 0.93);
    } else {
      // flight / landing / score
      const groundY = view.h * 0.82;
      const scale = view.w / 16;
      const tx = cx + (D.rope.targetX - 8) * scale;
      // target flag
      ctx.strokeStyle = C.good; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(tx, groundY); ctx.lineTo(tx, groundY - view.h * 0.14); ctx.stroke();
      const wave = Math.sin(t * 5) * 4;
      ctx.fillStyle = C.good;
      ctx.beginPath(); ctx.moveTo(tx, groundY - view.h * 0.14); ctx.lineTo(tx + 26, groundY - view.h * 0.13 + wave); ctx.lineTo(tx, groundY - view.h * 0.1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = C.good; ctx.font = `${Math.round(view.h * 0.024)}px 'Trebuchet MS', sans-serif`;
      ctx.fillText("TARGET " + D.rope.targetX, tx, groundY + view.h * 0.035);
      if (a.landX != null) {
        const lx = cx + (a.landX - 8) * scale;
        ctx.strokeStyle = C.ball; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(lx, groundY); ctx.lineTo(lx, groundY - view.h * 0.1); ctx.stroke();
        ctx.fillStyle = C.ink; ctx.font = `bold ${Math.round(view.h * 0.03)}px 'Trebuchet MS', sans-serif`;
        ctx.fillText(`landed ${a.landX.toFixed(1)} — +${a.best || a.score}pts`, view.w / 2, view.h * 0.5);
        // dust puff at landing
        FX.glow(ctx, lx, groundY, 30, "#c8a86a", 0.4);
      } else if (a.phase === "flight") {
        // flying performer dot
        const fx = cx + a.px * scale * 0.5, fy = groundY - 20 - Math.max(0, -a.py) * view.h * 0.05;
        ctx.fillStyle = C.ball;
        ctx.beginPath(); ctx.arc(fx, fy, view.h * 0.03, 0, 7); ctx.fill();
      }
    }
  }

  function drawSeal(ctx, a, view, t) {
    const C = root.GF_DATA.colors, D = root.GF_DATA;
    const cx = view.w / 2, cy = view.h * 0.52;
    // spotlight on seal
    FX.glow(ctx, cx, cy, view.w * 0.2, "#c9a0ff", 0.18);
    // balance platform + tilt
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a.tilt * 0.9);
    // ball
    const grad = ctx.createRadialGradient(-view.w * 0.02, -view.h * 0.02, 4, 0, 0, view.w * 0.08);
    grad.addColorStop(0, "#e0c8ff"); grad.addColorStop(1, C.seal);
    ctx.fillStyle = a.hearts <= 0 ? C.bad : grad;
    ctx.beginPath(); ctx.ellipse(0, 0, view.w * 0.07, view.h * 0.05, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.4)"; ctx.lineWidth = 2; ctx.stroke();
    // whiskers / face
    ctx.strokeStyle = "rgba(60,30,90,0.6)"; ctx.lineWidth = 1.5;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(s * view.w * 0.02, view.h * 0.01); ctx.lineTo(s * view.w * 0.06, view.h * 0.02); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * view.w * 0.02, view.h * 0.035); ctx.lineTo(s * view.w * 0.055, view.h * 0.045); ctx.stroke();
    }
    // eyes
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(-view.w * 0.022, -view.h * 0.005, view.h * 0.014, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(view.w * 0.022, -view.h * 0.005, view.h * 0.014, 0, 7); ctx.fill();
    ctx.fillStyle = "#2a1040";
    const look = Math.sign(a.omega || 0) * 3;
    ctx.beginPath(); ctx.arc(-view.w * 0.022 + look, -view.h * 0.005, view.h * 0.007, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(view.w * 0.022 + look, -view.h * 0.005, view.h * 0.007, 0, 7); ctx.fill();
    // nose
    ctx.fillStyle = "#4a2a70";
    ctx.beginPath(); ctx.arc(0, view.h * 0.015, view.h * 0.008, 0, 7); ctx.fill();
    ctx.restore();
    // platform
    ctx.strokeStyle = C.dim; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx - view.w * 0.32, cy + view.h * 0.2); ctx.lineTo(cx + view.w * 0.32, cy + view.h * 0.2); ctx.stroke();
    // tilt gauge
    const gw = view.w * 0.32, gx = cx - gw / 2, gy = view.h * 0.84;
    ctx.fillStyle = "#000"; ctx.fillRect(gx - 2, gy - 2, gw + 4, view.h * 0.03);
    const tx = gx + gw * (0.5 + a.tilt / 2 * 0.9);
    ctx.fillStyle = Math.abs(a.tilt) > 0.7 ? C.bad : C.good;
    ctx.fillRect(tx - 3, gy - 5, 6, view.h * 0.04);
    ctx.strokeStyle = C.dim; ctx.lineWidth = 1.5; ctx.strokeRect(gx, gy, gw, view.h * 0.03);
    // danger zone marks
    ctx.fillStyle = "rgba(255,106,85,0.4)";
    ctx.fillRect(gx, gy, gw * 0.08, view.h * 0.03); ctx.fillRect(gx + gw * 0.92, gy, gw * 0.08, view.h * 0.03);
    ctx.fillStyle = C.dim; ctx.font = `${Math.round(view.h * 0.026)}px 'Trebuchet MS', sans-serif`;
    ctx.fillText("← → to counter the pushes — don't fall!", view.w / 2, view.h * 0.94);
  }

  root.GF_RENDER = { render };
  if (typeof module !== "undefined" && module.exports) module.exports = root.GF_RENDER;
})(typeof window !== "undefined" ? window : globalThis);
