// The four painted rooms. Each room is drawn on a canvas in two static layers
// (the view outside, the room) plus a few moving parts drawn every frame.
// Scenes are drawn in their own pixel size (w, h); the caller scales them to cover the screen.
/* eslint-disable */ // compact canvas drawing code; kept in plain JS on purpose
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const rand = (a, b) => a + rnd() * (b - a);
const TAU = Math.PI * 2;
const glow = (c, x, y, r, rgb, a) => {
  if (r <= 0 || a <= 0) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
};
const vgrad = (c, y0, y1, stops) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
const flick = (t, s = 0) => 0.86 + 0.08 * Math.sin(t * 9.1 + s) + 0.06 * Math.sin(t * 5.3 + s * 2);

// A table seen slightly from above: the back edge sits at `top`, the front edge runs off the bottom.
function table(c, w, h, top, back, front, face) {
  const fy = h * 0.93;
  c.fillStyle = vgrad(c, top, fy, [back, front]);
  c.beginPath(); c.moveTo(-w * 0.05, top); c.lineTo(w * 1.05, top); c.lineTo(w * 1.3, fy); c.lineTo(-w * 0.3, fy); c.fill();
  c.strokeStyle = "rgba(0,0,0,.12)"; c.lineWidth = 1;
  for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(w / 2 + i * w * 0.09, top); c.lineTo(w / 2 + i * w * 0.16, fy); c.stroke(); }
  c.fillStyle = "rgba(255,230,200,.07)"; c.fillRect(0, top, w, Math.max(1, h * 0.004));
  c.fillStyle = face; c.fillRect(0, fy, w, h - fy);
  c.fillStyle = "rgba(255,230,200,.06)"; c.fillRect(0, fy, w, Math.max(1, h * 0.004));
}

// Window: the view is drawn into its own layer; the room layer gets a hole cut for it.
function frame(c, win, col) {
  const { x, y, w, h, f } = win;
  c.clearRect(x, y, w, h);
  c.strokeStyle = col; c.lineWidth = f; c.strokeRect(x - f / 2, y - f / 2, w + f, h + f);
  c.fillStyle = col; c.fillRect(x, y + h * 0.15, w, f * 0.6);
  c.fillRect(x - f * 2.2, y + h + f * 0.5, w + f * 4.4, f * 0.9);
}

// Weather on and behind the glass.
function weather(kind, win, k) {
  const { x, y, w, h } = win;
  const inWin = () => ({ x: rand(x, x + w), y: rand(y, y + h) });
  if (kind === "snow") {
    const layers = [
      { n: 110, r: [0.5, 1.0], v: [8, 14], a: 0.45 },
      { n: 60, r: [1.1, 1.9], v: [16, 26], a: 0.7 },
      { n: 16, r: [2.4, 3.8], v: [30, 44], a: 0.55, soft: true },
    ];
    const flakes = layers.flatMap((L) => Array.from({ length: L.n }, () => ({ ...inWin(), r: rand(...L.r) * k, v: rand(...L.v) * k, a: L.a, soft: L.soft, ph: rand(0, TAU) })));
    return (c, t, dt, calm) => {
      for (const p of flakes) {
        p.y += p.v * dt * calm; p.x += (-4 * k + Math.sin(t * 0.7 + p.ph) * 7 * k) * dt;
        if (p.y > y + h * 0.93) { p.y = y - 6; p.x = rand(x, x + w + 20 * k); }
        if (p.x < x - 10) p.x += w + 10;
        if (p.soft) glow(c, p.x, p.y, p.r * 1.8, "240,245,255", p.a);
        else { c.fillStyle = `rgba(240,245,255,${p.a})`; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); }
      }
      c.fillStyle = vgrad(c, y + h * 0.7, y + h, ["rgba(220,230,250,0)", "rgba(220,230,250,.1)"]); c.fillRect(x, y + h * 0.7, w, h * 0.3);
    };
  }
  const streaks = Array.from({ length: 80 }, () => ({ ...inWin(), s: rand(0.6, 1.8) }));
  const drops = Array.from({ length: 130 }, () => ({ ...inWin(), r: rand(1, 3.2) * k }));
  const sliders = Array.from({ length: 7 }, () => ({ ...inWin(), r: rand(2.6, 4.2) * k, v: rand(28, 70) * k }));
  const drop = (c, px, py, r) => {
    const g = c.createRadialGradient(px - r * 0.35, py - r * 0.4, 0, px, py, r);
    g.addColorStop(0, "rgba(255,255,255,.5)"); g.addColorStop(0.5, "rgba(210,220,255,.12)"); g.addColorStop(1, "rgba(255,255,255,.03)");
    c.fillStyle = g; c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill();
    c.fillStyle = "rgba(0,0,0,.2)"; c.beginPath(); c.arc(px + r * 0.15, py + r * 0.35, r * 0.7, 0, Math.PI); c.fill();
  };
  const glass = document.createElement("canvas");
  glass.width = Math.ceil(w); glass.height = Math.ceil(h);
  const gc = glass.getContext("2d");
  for (const d of drops) drop(gc, d.x - x, d.y - y, d.r);
  return (c, t, dt, calm) => {
    c.strokeStyle = `rgba(200,210,240,${0.14 * calm + 0.04})`; c.lineWidth = 1;
    for (const s of streaks) {
      s.y += 220 * s.s * dt * k * calm; s.x -= 50 * s.s * dt * k * calm;
      if (s.y > y + h) { s.y = y - 10; s.x = rand(x, x + w + 40 * k); }
      c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - 3 * k, s.y + 12 * k * s.s); c.stroke();
    }
    c.drawImage(glass, x, y);
    for (const s of sliders) {
      s.y += s.v * dt * calm * (0.6 + 0.8 * Math.abs(Math.sin(t * 1.7 + s.x)));
      if (s.y > y + h) { s.y = y - rand(0, h * 0.4); s.x = rand(x, x + w); }
      c.strokeStyle = vgrad(c, s.y - 60 * k, s.y, ["rgba(220,230,255,0)", "rgba(220,230,255,.2)"]);
      c.lineWidth = s.r * 0.7; c.beginPath(); c.moveTo(s.x, s.y - 60 * k); c.lineTo(s.x, s.y); c.stroke();
      drop(c, s.x, s.y, s.r);
    }
  };
}

function bokeh(v, win, k, hues, n, y0 = 0.3) {
  v.globalCompositeOperation = "lighter";
  for (let i = 0; i < n; i++) glow(v, rand(win.x, win.x + win.w), win.y + win.h * rand(y0, 0.95), rand(5, 22) * k, hues[i % hues.length], rand(0.1, 0.4));
  v.globalCompositeOperation = "source-over";
}
function skyline(v, win, cols) {
  cols.forEach(([col, top]) => {
    v.fillStyle = col;
    for (let xx = win.x; xx < win.x + win.w;) {
      const bw = rand(0.07, 0.15) * win.w, t = win.y + win.h * (top + rand(-0.06, 0.12));
      v.fillRect(xx, t, bw, win.y + win.h - t); xx += bw;
    }
  });
}
function pines(v, win, k, cols, snowy) {
  cols.forEach((col, layer) => {
    for (let xx = win.x - 20; xx < win.x + win.w + 20; xx += rand(18, 34) * k) {
      const th = win.h * rand(0.3, 0.6) * (0.75 + layer * 0.2), tw = rand(24, 40) * k, base = win.y + win.h;
      v.fillStyle = col; v.beginPath(); v.moveTo(xx, base - th); v.lineTo(xx + tw / 2, base); v.lineTo(xx - tw / 2, base); v.fill();
      if (snowy) { v.fillStyle = `rgba(230,238,250,${0.55 - layer * 0.12})`; v.beginPath(); v.moveTo(xx, base - th); v.lineTo(xx + tw * 0.16, base - th * 0.68); v.lineTo(xx - tw * 0.16, base - th * 0.68); v.fill(); }
    }
  });
}

// ---------- The four rooms ----------
export const SCENES = {
  study: {
    name: "Rainy study", blurb: "A desk by a wet window. The candle burns down as you focus.",
    timer: "<b>Timer:</b> the candle burns down. <b>Break:</b> the desk lamp switches on and the rain eases.",
    build(r, v, w, h, k) {
      const win = { x: w * 0.3, y: h * 0.07, w: w * 0.4, h: h * 0.5, f: Math.max(4, h * 0.022) };
      v.fillStyle = vgrad(v, win.y, win.y + win.h, ["#0c1230", "#262a58", "#4b3760"]); v.fillRect(win.x, win.y, win.w, win.h);
      skyline(v, win, [["#262a58", 0.45], ["#141a3c", 0.62]]);
      bokeh(v, win, k, ["255,176,92", "255,140,96", "120,196,214", "190,150,255", "255,226,170"], 70);
      r.fillStyle = vgrad(r, 0, h, ["#151b3a", "#231d3d"]); r.fillRect(0, 0, w, h);
      frame(r, win, "#2d3566");
      const top = h * 0.64;
      table(r, w, h, top, "#3a2840", "#20152a", "#140d18");
      r.fillStyle = "#e9e1d0"; r.beginPath(); r.moveTo(w * 0.6, h * 0.76); r.lineTo(w * 0.72, h * 0.75); r.lineTo(w * 0.75, h * 0.85); r.lineTo(w * 0.61, h * 0.865); r.fill();
      r.strokeStyle = "rgba(60,60,90,.35)"; r.lineWidth = 1;
      for (let i = 1; i < 6; i++) { r.beginPath(); r.moveTo(w * (0.605 + i * 0.002), h * (0.76 + i * 0.017)); r.lineTo(w * (0.722 + i * 0.005), h * (0.75 + i * 0.017)); r.stroke(); }
      ["#3d3561", "#5a3a3a", "#2f4552", "#55503a", "#4a3050"].forEach((c, i) => { const bh = h * (0.12 + (i % 3) * 0.02); r.fillStyle = c; r.fillRect(w * (0.8 + i * 0.026), top + h * 0.01 - bh, w * 0.022, bh); });
      return { win, weather: weather("rain", win, k) };
    },
    draw(c, w, h, k, t, p, rest, lamp, ex, lit) {
      const top = h * 0.64;
      c.globalCompositeOperation = "lighter";
      if (lamp > 0.01) {
        glow(c, w * 0.13, top - h * 0.2, w * 0.34, "255,160,110", 0.22 * lamp);
        c.fillStyle = vgrad(c, top - h * 0.2, top + h * 0.1, [`rgba(255,170,120,${0.2 * lamp})`, `rgba(255,170,120,${0.03 * lamp})`]);
        c.beginPath(); c.moveTo(w * 0.09, top - h * 0.2); c.lineTo(w * 0.17, top - h * 0.2); c.lineTo(w * 0.27, top + h * 0.1); c.lineTo(w * 0.0, top + h * 0.1); c.fill();
      }
      const f = flick(t);
      if (lit) { glow(c, w * 0.5, h * 0.78, w * 0.4 * f * (0.7 + 0.3 * p), "255,150,70", 0.16); glow(c, w * 0.5, h * 0.6, w * 0.14 * f, "255,190,110", 0.22); }
      c.globalCompositeOperation = "source-over";
      c.fillStyle = "#14121f"; c.fillRect(w * 0.127, top - h * 0.2, w * 0.007, h * 0.22); c.fillRect(w * 0.1, top + h * 0.015, w * 0.06, h * 0.012);
      c.fillStyle = lamp > 0.5 ? "#e8957a" : "#3b3354";
      c.beginPath(); c.moveTo(w * 0.1, top - h * 0.3); c.lineTo(w * 0.16, top - h * 0.3); c.lineTo(w * 0.18, top - h * 0.2); c.lineTo(w * 0.08, top - h * 0.2); c.fill();
      const cx = w * 0.5, base = h * 0.8, cw = w * 0.036, ch = h * 0.17 * (0.1 + 0.9 * p), ctop = base - ch;
      c.fillStyle = "rgba(0,0,0,.28)"; c.beginPath(); c.ellipse(cx, base, cw * 1.5, h * 0.014, 0, 0, TAU); c.fill();
      const g = c.createLinearGradient(cx - cw / 2, 0, cx + cw / 2, 0); g.addColorStop(0, "#fff3df"); g.addColorStop(0.75, "#e9d8bc"); g.addColorStop(1, "#bfa888");
      c.fillStyle = g; c.fillRect(cx - cw / 2, ctop, cw, ch);
      c.fillStyle = "rgba(200,170,130,.6)"; c.beginPath(); c.ellipse(cx, ctop + 1, cw * 0.38, h * 0.006, 0, 0, TAU); c.fill();
      if (lit) {
        c.globalCompositeOperation = "lighter"; glow(c, cx, ctop - h * 0.03, h * 0.06, "255,200,120", 0.5 * f); c.globalCompositeOperation = "source-over";
        c.fillStyle = "#ffd48a"; c.beginPath(); c.ellipse(cx, ctop - h * 0.028, cw * 0.17, h * 0.025 * f, 0, 0, TAU); c.fill();
        c.fillStyle = "#fff4d6"; c.beginPath(); c.ellipse(cx, ctop - h * 0.02, cw * 0.07, h * 0.01, 0, 0, TAU); c.fill();
      } else { c.strokeStyle = "#2a1f1a"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx, ctop); c.lineTo(cx, ctop - h * 0.012); c.stroke(); }
    },
  },

  xmas: {
    name: "Christmas cabin", blurb: "Snow outside, a crackling fire, hot cocoa. The tree lights up as you focus.",
    timer: "<b>Timer:</b> the tree's lights come on one by one, and the star lights at the end. <b>Break:</b> the fire flares up and the lights twinkle.",
    build(r, v, w, h, k) {
      const win = { x: w * 0.34, y: h * 0.07, w: w * 0.32, h: h * 0.43, f: Math.max(5, h * 0.026) };
      // the view: moonlit snow, hills, pines, a far cabin
      v.fillStyle = vgrad(v, win.y, win.y + win.h, ["#0b1230", "#1c2a52", "#3a4a72"]); v.fillRect(win.x, win.y, win.w, win.h);
      glow(v, win.x + win.w * 0.76, win.y + win.h * 0.26, win.w * 0.3, "210,222,255", 0.22);
      v.fillStyle = "#eef2fa"; v.beginPath(); v.arc(win.x + win.w * 0.76, win.y + win.h * 0.26, h * 0.02, 0, TAU); v.fill();
      [[0.62, "#56668f", 0.55], [0.74, "#7d8db0", 0.65], [0.86, "#b9c6dc", 0.8]].forEach(([yy, col, amp], i) => {
        v.fillStyle = col; v.beginPath(); v.moveTo(win.x, win.y + win.h);
        for (let s = 0; s <= 1.0001; s += 0.05) v.lineTo(win.x + win.w * s, win.y + win.h * (yy - 0.06 * amp * Math.sin(s * 5 + i * 2)));
        v.lineTo(win.x + win.w, win.y + win.h); v.fill();
      });
      glow(v, win.x + win.w * 0.22, win.y + win.h * 0.7, h * 0.03, "255,190,110", 0.7);
      v.fillStyle = "#2a2230"; v.fillRect(win.x + win.w * 0.18, win.y + win.h * 0.66, win.w * 0.09, win.h * 0.07);
      v.fillStyle = "#e9eef7"; v.beginPath(); v.moveTo(win.x + win.w * 0.16, win.y + win.h * 0.67); v.lineTo(win.x + win.w * 0.225, win.y + win.h * 0.6); v.lineTo(win.x + win.w * 0.29, win.y + win.h * 0.67); v.fill();
      v.fillStyle = "#ffc777"; v.fillRect(win.x + win.w * 0.21, win.y + win.h * 0.68, win.w * 0.025, win.h * 0.025);
      const tree = (x, base, th) => {
        for (let i = 0; i < 4; i++) {
          const y0 = base - th + th * i * 0.22, hw = th * (0.14 + i * 0.07);
          v.fillStyle = i % 2 ? "#173129" : "#1c3a30"; v.beginPath(); v.moveTo(x, y0); v.lineTo(x + hw, y0 + th * 0.32); v.lineTo(x - hw, y0 + th * 0.32); v.fill();
          v.fillStyle = "rgba(235,242,252,.8)"; v.beginPath(); v.moveTo(x, y0); v.lineTo(x + hw * 0.5, y0 + th * 0.12); v.quadraticCurveTo(x, y0 + th * 0.16, x - hw * 0.5, y0 + th * 0.12); v.fill();
        }
      };
      [[0.08, 0.5], [0.44, 0.42], [0.6, 0.62], [0.92, 0.48], [0.82, 0.36]].forEach(([xx, s]) => tree(win.x + win.w * xx, win.y + win.h * 0.97, win.h * s));
      v.fillStyle = vgrad(v, win.y + win.h * 0.88, win.y + win.h, ["#f1f5fb", "#cdd8ea"]);
      v.beginPath(); v.moveTo(win.x, win.y + win.h);
      for (let i = 0; i <= 10; i++) v.quadraticCurveTo(win.x + win.w * (i - 0.5) / 10, win.y + win.h * (0.88 + (i % 2) * 0.03), win.x + win.w * i / 10, win.y + win.h * 0.9);
      v.lineTo(win.x + win.w, win.y + win.h); v.fill();

      // log walls: each log shaded round
      const wallB = h * 0.7, logH = h * 0.058;
      for (let y = 0; y < wallB; y += logH) {
        const g = r.createLinearGradient(0, y, 0, y + logH);
        g.addColorStop(0, "#5a3a26"); g.addColorStop(0.35, "#4a2f1f"); g.addColorStop(0.85, "#2e1c12"); g.addColorStop(1, "#1e120b");
        r.fillStyle = g; r.fillRect(0, y, w, logH);
        r.strokeStyle = "rgba(20,10,5,.25)"; r.lineWidth = 1;
        for (let i = 0; i < 6; i++) { const xx = rand(0, w); r.beginPath(); r.moveTo(xx, y + logH * rand(0.3, 0.7)); r.lineTo(xx + rand(20, 60) * k, y + logH * rand(0.3, 0.7)); r.stroke(); }
      }
      // window: hole, deep wooden frame, snow on the outside sill shows through
      r.clearRect(win.x, win.y, win.w, win.h);
      const fr = win.f;
      r.strokeStyle = "#2a190f"; r.lineWidth = fr * 1.6; r.strokeRect(win.x - fr * 0.8, win.y - fr * 0.8, win.w + fr * 1.6, win.h + fr * 1.6);
      r.strokeStyle = "#6b4630"; r.lineWidth = fr * 0.5; r.strokeRect(win.x - fr * 1.35, win.y - fr * 1.35, win.w + fr * 2.7, win.h + fr * 2.7);
      r.fillStyle = "#2a190f"; r.fillRect(win.x, win.y + win.h * 0.2, win.w, fr * 0.5);
      r.fillStyle = vgrad(r, win.y + win.h + fr, win.y + win.h + fr * 2.4, ["#7a5236", "#3e2616"]); r.fillRect(win.x - fr * 2.4, win.y + win.h + fr * 0.9, win.w + fr * 4.8, fr * 1.4);
      // floor
      r.fillStyle = vgrad(r, wallB, h, ["#2a1a10", "#170e08"]); r.fillRect(0, wallB, w, h - wallB);
      r.strokeStyle = "rgba(0,0,0,.3)"; r.lineWidth = 1;
      for (let i = -8; i <= 8; i++) { r.beginPath(); r.moveTo(w / 2 + i * w * 0.07, wallB); r.lineTo(w / 2 + i * w * 0.2, h); r.stroke(); }
      r.fillStyle = "rgba(0,0,0,.35)"; r.fillRect(0, wallB, w, h * 0.012);

      // stone fireplace with a mantel
      const fx0 = w * 0.72, fx1 = w * 0.985, fy0 = h * 0.3, fy1 = wallB;
      r.fillStyle = "#2a2426"; r.fillRect(fx0, fy0, fx1 - fx0, fy1 - fy0);
      for (let y = fy0; y < fy1; y += h * 0.04) {
        let x = fx0 + (Math.round((y - fy0) / (h * 0.04)) % 2) * -w * 0.015;
        while (x < fx1) {
          const sw = rand(0.03, 0.05) * w, sx = Math.max(fx0, x), ex = Math.min(fx1, x + sw);
          if (ex - sx > 4) {
            const tone = rand(0, 1);
            const g = r.createLinearGradient(0, y, 0, y + h * 0.04);
            g.addColorStop(0, `rgb(${110 + tone * 30},${100 + tone * 25},${96 + tone * 20})`); g.addColorStop(1, `rgb(${62 + tone * 20},${56 + tone * 16},${56 + tone * 14})`);
            r.fillStyle = g; r.beginPath(); r.roundRect(sx + 1.5, y + 1.5, ex - sx - 3, h * 0.04 - 3, Math.min(6, h * 0.012)); r.fill();
          }
          x += sw;
        }
      }
      const ox0 = w * 0.775, ox1 = w * 0.93, oy0 = h * 0.47;
      r.fillStyle = "#0d0807"; r.beginPath(); r.moveTo(ox0, fy1); r.lineTo(ox0, oy0 + h * 0.06); r.quadraticCurveTo((ox0 + ox1) / 2, oy0 - h * 0.05, ox1, oy0 + h * 0.06); r.lineTo(ox1, fy1); r.fill();
      r.fillStyle = vgrad(r, fy0 - h * 0.03, fy0 + h * 0.01, ["#7a5034", "#3e2414"]); r.fillRect(fx0 - w * 0.02, fy0 - h * 0.035, fx1 - fx0 + w * 0.03, h * 0.045);
      // stockings
      [[0.775, "#a8302c"], [0.88, "#2f6a48"]].forEach(([sx, col]) => {
        const x = w * sx, y = fy0 + h * 0.01;
        r.fillStyle = col; r.beginPath(); r.moveTo(x, y + h * 0.02); r.lineTo(x + w * 0.028, y + h * 0.02); r.lineTo(x + w * 0.028, y + h * 0.1); r.quadraticCurveTo(x + w * 0.03, y + h * 0.135, x + w * 0.005, y + h * 0.13); r.lineTo(x - w * 0.012, y + h * 0.13); r.quadraticCurveTo(x - w * 0.02, y + h * 0.105, x, y + h * 0.1); r.fill();
        r.fillStyle = "#f1ebe0"; r.beginPath(); r.roundRect(x - w * 0.003, y + h * 0.008, w * 0.034, h * 0.025, 3); r.fill();
      });
      // garland draped along the mantel
      r.strokeStyle = "#1f4a32"; r.lineWidth = Math.max(4, h * 0.018); r.lineCap = "round";
      r.beginPath(); r.moveTo(fx0 - w * 0.015, fy0 - h * 0.025);
      for (let i = 0; i < 4; i++) { const a = fx0 - w * 0.015 + (i + 0.5) * (fx1 - fx0 + w * 0.025) / 4, b = fx0 - w * 0.015 + (i + 1) * (fx1 - fx0 + w * 0.025) / 4; r.quadraticCurveTo(a, fy0 + h * 0.02, b, fy0 - h * 0.025); }
      r.stroke();
      r.strokeStyle = "rgba(90,150,100,.35)"; r.lineWidth = Math.max(1, h * 0.004); r.stroke();

      // the tree, drawn tier by tier from the bottom; lit from the fire on the right
      const tx = w * 0.16, tTop = h * 0.11, tBot = h * 0.68, tiers = 6;
      r.fillStyle = "#3a2414"; r.fillRect(tx - w * 0.01, tBot - h * 0.01, w * 0.02, h * 0.05);
      const hwAt = (y) => w * 0.13 * Math.min(1, (y - tTop) / (tBot - tTop)) + w * 0.005;
      for (let i = tiers - 1; i >= 0; i--) {
        const y0 = tTop + (tBot - tTop) * (i / tiers) * 0.92, y1 = tTop + (tBot - tTop) * ((i + 1.35) / tiers);
        const hw = hwAt(Math.min(tBot, y1));
        const g = r.createLinearGradient(tx - hw, 0, tx + hw, 0);
        g.addColorStop(0, "#0f2619"); g.addColorStop(0.55, "#1d4430"); g.addColorStop(1, "#2f6044");
        r.fillStyle = g; r.beginPath(); r.moveTo(tx, y0);
        r.quadraticCurveTo(tx + hw * 0.5, y0 + (y1 - y0) * 0.5, tx + hw, Math.min(tBot, y1));
        const bumps = 3 + i;
        for (let b = 1; b <= bumps; b++) {
          const bx = tx + hw - (2 * hw * b) / bumps;
          r.quadraticCurveTo(bx + hw / bumps, Math.min(tBot, y1) - h * 0.025, bx, Math.min(tBot, y1));
        }
        r.quadraticCurveTo(tx - hw * 0.5, y0 + (y1 - y0) * 0.5, tx, y0); r.fill();
        r.fillStyle = "rgba(0,0,0,.18)"; r.fillRect(tx - hw, Math.min(tBot, y1) - h * 0.008, hw * 2, h * 0.008);
      }
      r.strokeStyle = "rgba(120,170,120,.16)"; r.lineWidth = 1;
      for (let i = 0; i < 260; i++) {
        const y = rand(tTop + h * 0.04, tBot - h * 0.01), hw = hwAt(y) * 0.92, x = tx + rand(-hw, hw);
        r.beginPath(); r.moveTo(x, y); r.lineTo(x + rand(-4, 4) * k, y + rand(3, 7) * k); r.stroke();
      }
      const ornaments = [];
      for (let i = 0; i < 16; i++) {
        const y = tTop + (tBot - tTop) * rand(0.2, 0.92), hw = hwAt(y) * 0.8;
        ornaments.push([tx + rand(-hw, hw), y, ["#b8322e", "#d9a23a", "#b8322e", "#8a2f6a"][i % 4]]);
      }
      for (const [ox, oy, col] of ornaments) {
        const rr = h * 0.012, g = r.createRadialGradient(ox - rr * 0.4, oy - rr * 0.4, 0, ox, oy, rr);
        g.addColorStop(0, "#fff3e0"); g.addColorStop(0.25, col); g.addColorStop(1, "#1a0c08");
        r.fillStyle = g; r.beginPath(); r.arc(ox, oy, rr, 0, TAU); r.fill();
      }
      // presents
      [[0.06, 0.055, 0.06, "#8e2a2a", "#e8c66a"], [0.13, 0.065, 0.045, "#2f5a74", "#f0ece4"], [0.22, 0.05, 0.05, "#c9a24a", "#9e2b2b"]].forEach(([px, pw, ph, col, rib]) => {
        const x = w * px, y = wallB + h * 0.01 - h * ph;
        r.fillStyle = vgrad(r, y, y + h * ph, [col, "#120a08"]); r.fillRect(x, y, w * pw, h * ph);
        r.fillStyle = rib; r.fillRect(x + w * pw * 0.44, y, w * pw * 0.12, h * ph); r.fillRect(x, y + h * ph * 0.35, w * pw, h * ph * 0.14);
      });
      table(r, w, h, h * 0.79, "#5a3624", "#341f12", "#1f120b");
      // a plate of cookies by the mug
      r.fillStyle = "#e9e2d6"; r.beginPath(); r.ellipse(w * 0.735, h * 0.86, w * 0.045, h * 0.018, 0, 0, TAU); r.fill();
      [[0.722, 0.852], [0.748, 0.856]].forEach(([cx, cy]) => { r.fillStyle = "#b9803f"; r.beginPath(); r.ellipse(w * cx, h * cy, w * 0.016, h * 0.009, 0, 0, TAU); r.fill(); r.fillStyle = "#5a3218"; for (let i = 0; i < 3; i++) { r.beginPath(); r.arc(w * cx + (i - 1) * w * 0.006, h * cy + (i % 2 ? 1 : -1) * h * 0.002, 1.5, 0, TAU); r.fill(); } });

      seed = 41;
      const lights = Array.from({ length: 22 }, (_, i) => {
        const tt = (i + 0.5) / 22, y = tTop + h * 0.04 + (tBot - tTop - h * 0.06) * tt, hw = hwAt(y) * 0.85;
        return { x: tx + Math.sin(i * 2.2) * hw, y, c: ["255,214,140", "255,110,90", "255,214,140", "120,190,255", "160,230,150"][i % 5] };
      });
      const embers = Array.from({ length: 14 }, () => ({ x: rand(-1, 1), y: rand(0, 1), s: rand(0.6, 1.3) }));
      return { win, weather: weather("snow", win, k), lights, embers, star: [tx, tTop], fire: [(ox0 + ox1) / 2, fy1 - h * 0.025, (ox1 - ox0) * 0.7, h * 0.15] };
    },
    draw(c, w, h, k, t, p, rest, lamp, ex) {
      const [fx, fb, fw, fh] = ex.fire, f = flick(t, 1) * (1 + 0.3 * lamp);
      c.globalCompositeOperation = "lighter";
      glow(c, fx, fb - fh * 0.3, w * 0.55 * f, "255,120,50", 0.16);
      glow(c, fx, fb, w * 0.16 * f, "255,160,70", 0.35);
      c.globalCompositeOperation = "source-over";
      c.fillStyle = "#1a0e08";
      c.save(); c.translate(fx, fb); c.rotate(0.12); c.beginPath(); c.roundRect(-fw * 0.55, -h * 0.012, fw * 1.1, h * 0.026, h * 0.013); c.fill(); c.restore();
      c.save(); c.translate(fx, fb + h * 0.004); c.rotate(-0.1); c.beginPath(); c.roundRect(-fw * 0.5, -h * 0.012, fw, h * 0.026, h * 0.013); c.fill(); c.restore();
      c.fillStyle = "rgba(255,120,40,.7)"; c.fillRect(fx - fw * 0.35, fb + h * 0.006, fw * 0.7, h * 0.004);
      c.globalCompositeOperation = "lighter";
      const layers = [["255,80,30", 6, 1, 0.55], ["255,150,50", 5, 0.75, 0.6], ["255,225,140", 3, 0.45, 0.75]];
      layers.forEach(([rgb, n, scale, a], li) => {
        for (let j = 0; j < n; j++) {
          const x = fx + (j - (n - 1) / 2) * fw * 0.18 * scale, ww = fw * 0.12 * (0.8 + scale * 0.4);
          const hh = fh * scale * f * (0.7 + 0.3 * Math.sin(t * (5 + j) + j * 1.7 + li)), sway = Math.sin(t * 3 + j * 2 + li) * ww * 0.6;
          const g = c.createLinearGradient(0, fb, 0, fb - hh); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
          c.fillStyle = g; c.beginPath(); c.moveTo(x - ww, fb);
          c.bezierCurveTo(x - ww, fb - hh * 0.5, x + sway - ww * 0.3, fb - hh * 0.75, x + sway, fb - hh);
          c.bezierCurveTo(x + sway + ww * 0.3, fb - hh * 0.75, x + ww, fb - hh * 0.5, x + ww, fb); c.fill();
        }
      });
      for (const e of ex.embers) {
        const life = (t * 0.4 * e.s + e.y) % 1, ex2 = fx + e.x * fw * 0.4 + Math.sin(t * 2 + e.s * 9) * fw * 0.1, ey = fb - life * fh * 1.6;
        glow(c, ex2, ey, 3 * k + 1, "255,170,80", 0.8 * (1 - life));
      }
      // tree lights and star: the timer
      const lit = rest ? ex.lights.length : Math.floor((1 - p) * ex.lights.length + 0.0001);
      ex.lights.forEach((L, i) => {
        const on = i < lit && (!rest || Math.sin(t * 3 + i * 1.7) > -0.4);
        if (on) glow(c, L.x, L.y, h * 0.035, L.c, 0.45);
      });
      const done = rest || p < 0.02;
      if (done) glow(c, ex.star[0], ex.star[1], h * 0.1, "255,216,106", 0.45);
      c.globalCompositeOperation = "source-over";
      ex.lights.forEach((L, i) => { c.fillStyle = i < lit ? `rgb(${L.c})` : "#33443a"; c.beginPath(); c.arc(L.x, L.y, h * 0.0055, 0, TAU); c.fill(); });
      c.fillStyle = done ? "#ffdd7a" : "#7a6a3a";
      c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? h * 0.012 : h * 0.03; c.lineTo(ex.star[0] + Math.cos(a) * rr, ex.star[1] + Math.sin(a) * rr); } c.fill();
      // hot cocoa in a ceramic mug
      const mx = w * 0.64, my = h * 0.83, mw = w * 0.046, mh = h * 0.085;
      c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath(); c.ellipse(mx, my + mh * 0.5, mw * 0.85, h * 0.014, 0, 0, TAU); c.fill();
      c.strokeStyle = "#e6dccb"; c.lineWidth = Math.max(3, w * 0.007); c.beginPath(); c.arc(mx + mw * 0.5, my, mh * 0.24, -1.2, 1.2); c.stroke();
      const mg = c.createLinearGradient(mx - mw / 2, 0, mx + mw / 2, 0); mg.addColorStop(0, "#b8ab98"); mg.addColorStop(0.35, "#f4ebdc"); mg.addColorStop(1, "#9a8c78");
      c.fillStyle = mg; c.beginPath(); c.roundRect(mx - mw / 2, my - mh / 2, mw, mh, [2, 2, 8, 8]); c.fill();
      c.fillStyle = "#a8302c"; c.fillRect(mx - mw / 2, my - mh * 0.1, mw, mh * 0.16);
      c.fillStyle = "#e9dfcf"; c.beginPath(); c.ellipse(mx, my - mh / 2, mw / 2, h * 0.011, 0, 0, TAU); c.fill();
      c.fillStyle = "#4a2414"; c.beginPath(); c.ellipse(mx, my - mh / 2 + 1, mw / 2 - 2.5, h * 0.008, 0, 0, TAU); c.fill();
      c.fillStyle = "#fbf6ee"; [[-0.18, 0], [0.1, -0.25], [0.2, 0.2], [-0.02, 0.3]].forEach(([dx, dy]) => { c.beginPath(); c.roundRect(mx + dx * mw - w * 0.005, my - mh / 2 + dy * h * 0.008 - w * 0.004, w * 0.01, w * 0.008, 2); c.fill(); });
      c.lineCap = "round";
      for (let i = 0; i < 3; i++) {
        c.strokeStyle = `rgba(255,255,255,${0.07 + 0.03 * i})`; c.lineWidth = Math.max(2, w * (0.008 - i * 0.002));
        c.beginPath(); for (let s = 0; s <= 1; s += 0.08) { const yy = my - mh / 2 - h * 0.012 - s * h * 0.11, xx = mx + (i - 1) * w * 0.008 + Math.sin(s * 5 + t * 1.2 + i * 2) * w * 0.007 * (0.4 + s); s ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke();
      }
    },
  },

  cafe: {
    name: "Café", blurb: "A window seat in a café on a rainy night. Your latte empties as you focus.",
    timer: "<b>Timer:</b> the latte in the glass goes down. <b>Break:</b> the pendant lamps brighten and the rain eases.",
    build(r, v, w, h, k) {
      const win = { x: w * 0.27, y: h * 0.1, w: w * 0.46, h: h * 0.48, f: Math.max(4, h * 0.02) };
      v.fillStyle = vgrad(v, win.y, win.y + win.h, ["#141226", "#2b2236", "#4a3036"]); v.fillRect(win.x, win.y, win.w, win.h);
      skyline(v, win, [["#2a2134", 0.35], ["#1c1626", 0.55]]);
      v.fillStyle = "#121018"; v.fillRect(win.x, win.y + win.h * 0.82, win.w, win.h * 0.18);
      bokeh(v, win, k, ["255,190,110", "255,120,90", "255,230,180", "140,200,200"], 60);
      r.fillStyle = "#2b1d18"; r.fillRect(0, 0, w, h);
      for (let row = 0; row * h * 0.035 < h * 0.7; row++) for (let col = -1; col * w * 0.06 < w; col++) {
        const bx = col * w * 0.06 + (row % 2) * w * 0.03, by = row * h * 0.035;
        r.fillStyle = ["#4a2a20", "#55301f", "#432519", "#5a3424"][(row * 7 + col * 3) & 3];
        r.fillRect(bx + 1, by + 1, w * 0.06 - 2, h * 0.035 - 2);
      }
      r.fillStyle = "rgba(20,10,8,.35)"; r.fillRect(0, 0, w, h * 0.7);
      frame(r, win, "#1c1310");
      r.fillStyle = "#1e2420"; r.fillRect(w * 0.04, h * 0.18, w * 0.17, h * 0.3);
      r.strokeStyle = "#6b4a34"; r.lineWidth = Math.max(3, h * 0.008); r.strokeRect(w * 0.04, h * 0.18, w * 0.17, h * 0.3);
      r.strokeStyle = "rgba(240,236,226,.55)"; r.lineWidth = Math.max(1, w * 0.002);
      [0.25, 0.3, 0.34, 0.38, 0.42].forEach((yy, i) => { r.beginPath(); r.moveTo(w * 0.06, h * yy); r.lineTo(w * (0.13 + (i % 2) * 0.03), h * yy); r.stroke(); r.beginPath(); r.moveTo(w * 0.17, h * yy); r.lineTo(w * 0.19, h * yy); r.stroke(); });
      r.font = `${Math.round(h * 0.03)}px "Young Serif", Georgia, serif`; r.fillStyle = "rgba(240,236,226,.8)"; r.fillText("Menu", w * 0.065, h * 0.225);
      table(r, w, h, h * 0.66, "#6a4630", "#3c2618", "#24160e");
      r.fillStyle = "#e8e2d6"; r.beginPath(); r.ellipse(w * 0.66, h * 0.8, w * 0.05, h * 0.02, 0, 0, TAU); r.fill();
      r.fillStyle = "#c98a3c"; r.beginPath(); r.ellipse(w * 0.66, h * 0.79, w * 0.03, h * 0.016, 0.2, 0, TAU); r.fill();
      return { win, weather: weather("rain", win, k) };
    },
    draw(c, w, h, k, t, p, rest, lamp) {
      const b = 0.75 + 0.35 * lamp;
      [0.16, 0.84].forEach((px) => {
        c.strokeStyle = "#0d0907"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(w * px, 0); c.lineTo(w * px, h * 0.13); c.stroke();
        c.globalCompositeOperation = "lighter";
        glow(c, w * px, h * 0.17, w * 0.18 * b, "255,180,100", 0.22 * b);
        c.fillStyle = vgrad(c, h * 0.16, h * 0.66, [`rgba(255,190,120,${0.14 * b})`, "rgba(255,190,120,0)"]);
        c.beginPath(); c.moveTo(w * (px - 0.03), h * 0.16); c.lineTo(w * (px + 0.03), h * 0.16); c.lineTo(w * (px + 0.12), h * 0.66); c.lineTo(w * (px - 0.12), h * 0.66); c.fill();
        c.globalCompositeOperation = "source-over";
        c.fillStyle = "#2f3b36"; c.beginPath(); c.moveTo(w * (px - 0.035), h * 0.17); c.quadraticCurveTo(w * px, h * 0.1, w * (px + 0.035), h * 0.17); c.fill();
        c.fillStyle = "#ffe2a8"; c.beginPath(); c.ellipse(w * px, h * 0.17, w * 0.012, h * 0.008, 0, 0, TAU); c.fill();
      });
      const gx = w * 0.5, gb = h * 0.86, gw = w * 0.05, gh = h * 0.2;
      c.fillStyle = "rgba(0,0,0,.3)"; c.beginPath(); c.ellipse(gx, gb, gw * 0.9, h * 0.014, 0, 0, TAU); c.fill();
      const fill = 0.12 + 0.8 * p, ftop = gb - gh * fill;
      c.fillStyle = vgrad(c, ftop, gb, ["#d9b48a", "#8a5530", "#5a3218"]); c.fillRect(gx - gw / 2 + 2, ftop, gw - 4, gb - ftop);
      c.fillStyle = "#f2e6d2"; c.fillRect(gx - gw / 2 + 2, ftop, gw - 4, h * 0.018);
      c.strokeStyle = "rgba(230,240,255,.55)"; c.lineWidth = Math.max(1.5, w * 0.0025); c.strokeRect(gx - gw / 2, gb - gh, gw, gh);
      c.fillStyle = "rgba(255,255,255,.12)"; c.fillRect(gx - gw / 2 + 3, gb - gh + 3, gw * 0.12, gh - 6);
      if (p > 0.1) {
        c.strokeStyle = "rgba(255,255,255,.12)"; c.lineWidth = Math.max(1.5, w * 0.003);
        for (let i = 0; i < 2; i++) { c.beginPath(); for (let s = 0; s <= 1; s += 0.1) { const yy = gb - gh - s * h * 0.08, xx = gx + (i - 0.5) * w * 0.012 + Math.sin(s * 6 + t * 1.3 + i) * w * 0.006; s ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); }
      }
    },
  },

  forest: {
    name: "Forest cabin", blurb: "Rain and mist in the pines, a lantern on the table. A sprout grows as you focus.",
    timer: "<b>Timer:</b> a sprout grows leaves and blooms when the session ends. <b>Break:</b> the lantern glows brighter and the rain eases.",
    build(r, v, w, h, k) {
      const win = { x: w * 0.27, y: h * 0.07, w: w * 0.46, h: h * 0.5, f: Math.max(4, h * 0.022) };
      v.fillStyle = vgrad(v, win.y, win.y + win.h, ["#0d1814", "#1e3329", "#3d5446"]); v.fillRect(win.x, win.y, win.w, win.h);
      pines(v, win, k, ["#1d3328", "#152820", "#0e1c16"], false);
      v.fillStyle = vgrad(v, win.y + win.h * 0.3, win.y + win.h, ["rgba(170,200,180,0)", "rgba(170,200,180,.22)"]); v.fillRect(win.x, win.y, win.w, win.h);
      bokeh(v, win, k, ["170,210,150", "230,220,160"], 18, 0.5);
      for (let i = 0; i * w * 0.05 < w; i++) { r.fillStyle = i % 2 ? "#1c2620" : "#202b24"; r.fillRect(i * w * 0.05, 0, w * 0.05, h); r.fillStyle = "rgba(0,0,0,.3)"; r.fillRect(i * w * 0.05, 0, 1.5, h); }
      frame(r, win, "#2b2016");
      r.fillStyle = "#3a2a1c"; r.fillRect(w * 0.03, h * 0.3, w * 0.18, h * 0.018); r.fillRect(w * 0.79, h * 0.36, w * 0.18, h * 0.018);
      [[0.06, 0.3, "#3b6a46"], [0.13, 0.3, "#4f7a3e"], [0.84, 0.36, "#2f5a3e"], [0.92, 0.36, "#5a7a4a"]].forEach(([px, py, col]) => {
        r.fillStyle = "#8a5a3c"; r.fillRect(w * px - w * 0.016, h * py - h * 0.05, w * 0.032, h * 0.05);
        r.fillStyle = col; for (let i = 0; i < 5; i++) { r.beginPath(); r.ellipse(w * px + (i - 2) * w * 0.007, h * py - h * 0.07, w * 0.008, h * 0.03, (i - 2) * 0.4, 0, TAU); r.fill(); }
      });
      r.strokeStyle = "#3a5a40"; r.lineWidth = Math.max(1.5, w * 0.003); r.beginPath(); r.moveTo(w * 0.22, 0); r.lineTo(w * 0.22, h * 0.08); r.stroke();
      r.fillStyle = "#7a4e32"; r.beginPath(); r.ellipse(w * 0.22, h * 0.1, w * 0.03, h * 0.025, 0, 0, TAU); r.fill();
      r.fillStyle = "#3f6e48"; for (let i = 0; i < 9; i++) { r.beginPath(); r.ellipse(w * (0.205 + (i % 3) * 0.015), h * (0.13 + i * 0.025), w * 0.008, h * 0.014, i, 0, TAU); r.fill(); }
      table(r, w, h, h * 0.66, "#4a3a2a", "#2c2218", "#1a140e");
      return { win, weather: weather("rain", win, k) };
    },
    draw(c, w, h, k, t, p, rest, lamp) {
      const lx = w * 0.72, ly = h * 0.8, f = flick(t, 2) * (0.85 + 0.35 * lamp);
      c.globalCompositeOperation = "lighter";
      glow(c, lx, ly - h * 0.06, w * 0.38 * f, "255,170,90", 0.16);
      glow(c, lx, ly - h * 0.06, w * 0.05 * f, "255,210,140", 0.6);
      c.globalCompositeOperation = "source-over";
      c.strokeStyle = "#1a1612"; c.lineWidth = Math.max(2, w * 0.004);
      c.strokeRect(lx - w * 0.025, ly - h * 0.12, w * 0.05, h * 0.12);
      c.beginPath(); c.arc(lx, ly - h * 0.12, w * 0.015, Math.PI, 0); c.stroke();
      c.fillStyle = "#1a1612"; c.fillRect(lx - w * 0.03, ly - h * 0.005, w * 0.06, h * 0.012);
      c.fillStyle = "#ffcf80"; c.beginPath(); c.ellipse(lx, ly - h * 0.06, w * 0.005, h * 0.02 * f, 0, 0, TAU); c.fill();
      const px = w * 0.5, pb = h * 0.86, grow = rest ? 1 : 1 - p;
      c.fillStyle = "rgba(0,0,0,.3)"; c.beginPath(); c.ellipse(px, pb, w * 0.045, h * 0.014, 0, 0, TAU); c.fill();
      c.fillStyle = "#9a5f3c"; c.beginPath(); c.moveTo(px - w * 0.035, pb - h * 0.07); c.lineTo(px + w * 0.035, pb - h * 0.07); c.lineTo(px + w * 0.027, pb); c.lineTo(px - w * 0.027, pb); c.fill();
      c.fillStyle = "#7d4a2c"; c.fillRect(px - w * 0.037, pb - h * 0.075, w * 0.074, h * 0.014);
      const sh = h * (0.03 + 0.2 * grow), sway = Math.sin(t * 0.8) * w * 0.003;
      c.strokeStyle = "#4f8a4a"; c.lineWidth = Math.max(2, w * 0.004); c.beginPath(); c.moveTo(px, pb - h * 0.075); c.quadraticCurveTo(px + sway * 2, pb - h * 0.075 - sh * 0.5, px + sway, pb - h * 0.075 - sh); c.stroke();
      const leaves = Math.floor(grow * 6);
      for (let i = 0; i < leaves; i++) {
        const ly2 = pb - h * 0.075 - sh * (0.25 + i * 0.12), side = i % 2 ? 1 : -1;
        c.fillStyle = i % 2 ? "#5fa356" : "#4f9150";
        c.save(); c.translate(px + sway * (i / 6), ly2); c.rotate(side * 0.9); c.beginPath(); c.ellipse(side * w * 0.012, 0, w * 0.014, h * 0.011, 0, 0, TAU); c.fill(); c.restore();
      }
      if (grow > 0.95) {
        const fx = px + sway, fy = pb - h * 0.075 - sh;
        c.fillStyle = "#f2a0b8"; for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + t * 0.2; c.beginPath(); c.ellipse(fx + Math.cos(a) * w * 0.009, fy + Math.sin(a) * w * 0.009, w * 0.008, w * 0.005, a, 0, TAU); c.fill(); }
        c.fillStyle = "#ffd86a"; c.beginPath(); c.arc(fx, fy, w * 0.005, 0, TAU); c.fill();
      }
    },
  },
};

/**
 * Build one room for a canvas of w by h pixels.
 * Call frame() with the session state on every animation frame.
 * progress: 1 at the start of a focus session, 0 at its end. rest: on a break. lit: a focus session is running.
 */
export function createScene(ctx, w, h, id) {
  const sc = SCENES[id] ?? SCENES.study;
  seed = 11;
  const k = w / 800;
  const view = document.createElement("canvas"); view.width = w; view.height = h;
  const room = document.createElement("canvas"); room.width = w; room.height = h;
  const built = sc.build(room.getContext("2d"), view.getContext("2d"), w, h, k);
  const vig = ctx.createRadialGradient(w / 2, h * 0.45, h * 0.35, w / 2, h * 0.5, w * 0.75);
  vig.addColorStop(0, "rgba(0,0,0,0)"); vig.addColorStop(1, "rgba(0,0,0,.4)");
  let lamp = -1;
  return {
    frame(t, dt, { progress, rest, lit, still }) {
      if (lamp < 0) lamp = rest ? 1 : 0;
      lamp += ((rest ? 1 : 0) - lamp) * Math.min(1, dt * 2.5);
      const p = rest ? 1 : Math.max(0, Math.min(1, progress));
      ctx.drawImage(view, 0, 0, w, h);
      ctx.save(); const { x, y, w: ww, h: wh } = built.win; ctx.beginPath(); ctx.rect(x, y, ww, wh); ctx.clip();
      built.weather(ctx, t, still ? 0 : dt, rest ? 0.45 : 1);
      ctx.restore();
      ctx.drawImage(room, 0, 0, w, h);
      sc.draw(ctx, w, h, k, still ? 0 : t, p, rest, lamp, built, lit);
      ctx.fillStyle = vig; ctx.fillRect(0, 0, w, h);
    },
  };
}
