// The linocut kit every room is drawn with (PLAN §7, owned by the cabin feature): the inks,
// carved edges and gouge hatching, paper grain and flecks, stepped light pools, and the moving
// parts (sky and moon, snow, flames, steam, smoke). Moved here from the art spike, whose page
// keeps its own copy. Moving parts take t in seconds; a frozen t is how Calm motion stops them.
export const INK = "#1f2547";
export const INK2 = "#2c3463";
export const DEEP = "#11152c";
export const BLACK = "#0a0c1e";
export const PAPER = "#efe6d2";
export const OCHRE = "#e2a145";
export const RUST = "#b4533a";
export const MOON = "#9fb0e8";

export type Pt = [number, number];
export type Rect = [number, number, number, number]; // x0, y0, x1, y1
export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (a: number, b: number, x: number) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const rgba = (h: string, a: number) => `rgba(${hex(h).join(",")},${a})`;
export const mix = (a: string, b: string, k: number) => {
  const A = hex(a), B = hex(b);
  return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], k))).join(",")})`;
};
export const box = (x0: number, y0: number, x1: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** A closed outline whose edges wobble a little, the way a gouge never cuts a perfect line. */
export function carvedPath(c: Ctx, pts: Pt[], seed: number, wobble = 1.1, step = 14) {
  const r = rng(seed);
  c.beginPath();
  pts.forEach(([x, y], i) => {
    const [nx, ny] = pts[(i + 1) % pts.length];
    const len = Math.hypot(nx - x, ny - y), n = Math.max(1, Math.round(len / step));
    const ux = (ny - y) / (len || 1), uy = -(nx - x) / (len || 1);
    if (i === 0) c.moveTo(x, y);
    for (let k = 1; k <= n; k++) {
      const f = k / n, j = k === n ? 0 : (r() - 0.5) * 2 * wobble;
      c.lineTo(lerp(x, nx, f) + ux * j, lerp(y, ny, f) + uy * j);
    }
  });
  c.closePath();
}

/** Fill a shape in one ink with a carved edge; `line` adds the dark cut around it. */
export function cut(c: Ctx, pts: Pt[], color: string, seed: number, line = 0) {
  carvedPath(c, pts, seed);
  c.fillStyle = color;
  c.fill();
  if (line) {
    c.strokeStyle = BLACK;
    c.lineWidth = line;
    c.lineJoin = "round";
    c.stroke();
  }
}

type HatchOpts = { gap?: number; angle?: number; color?: string; alpha?: number; width?: number; seed?: number; broken?: number; dash?: [number, number] };
/** Carved hatching: tapered parallel gouge cuts of paper colour across a shape. */
export function hatch(c: Ctx, pts: Pt[], o: HatchOpts = {}) {
  const { gap = 7, angle = 0, color = PAPER, alpha = 0.5, width = 1.3, seed = 1, broken = 0.25, dash = [14, 60] } = o;
  const r = rng(seed);
  c.save();
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.clip();
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const span = Math.hypot(x1 - x0, y1 - y0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const ca = Math.cos(angle), sa = Math.sin(angle);
  c.fillStyle = color;
  c.globalAlpha *= alpha;
  for (let v = -span / 2; v < span / 2; v += gap) {
    let u = -span / 2 + r() * dash[1];
    while (u < span / 2) {
      const seg = dash[0] + r() * dash[1];
      if (r() > broken) {
        // a gouge cut: thin at both ends, widest in the middle
        const w = width * (0.7 + r() * 0.6), ax = cx + ca * u - sa * v, ay = cy + sa * u + ca * v, bx = ax + ca * seg, by = ay + sa * seg;
        c.beginPath();
        c.moveTo(ax, ay);
        c.quadraticCurveTo((ax + bx) / 2 - sa * w, (ay + by) / 2 + ca * w, bx, by);
        c.quadraticCurveTo((ax + bx) / 2 + sa * w, (ay + by) / 2 - ca * w, ax, ay);
        c.fill();
      }
      u += seg + 4 + r() * 8;
    }
  }
  c.restore();
}

/** Flecks of paper where the ink didn't take, over the dark areas of a print. */
export function specks(c: Ctx, W: number, H: number, seed: number, n: number) {
  const r = rng(seed);
  c.save();
  c.globalCompositeOperation = "source-atop";
  c.fillStyle = rgba(PAPER, 0.16);
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * H, s = 0.6 + r() * 1.6;
    c.beginPath();
    c.ellipse(x, y, s * (1 + r()), s, r() * 3, 0, 7);
    c.fill();
  }
  c.restore();
}

export function grainTile(size = 160, strength = 40, seed = 13) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = size;
  const x = tile.getContext("2d")!, d = x.createImageData(size, size), r = rng(seed);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = 128 + (r() - 0.5) * strength * 2;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
    d.data[i + 3] = 255;
  }
  x.putImageData(d, 0, 0);
  return tile;
}

export function overlayGrain(c: Ctx, pattern: CanvasPattern, W: number, H: number, alpha = 0.14) {
  c.save();
  c.globalAlpha = alpha;
  c.globalCompositeOperation = "overlay";
  c.fillStyle = pattern;
  c.fillRect(0, 0, W, H);
  c.restore();
}

/** Dusk to night sky with the moon climbing, inside a rect. */
export function sky(c: Ctx, [x0, y0, x1, y1]: Rect, night: number, p: number) {
  const w = x1 - x0, h = y1 - y0;
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, mix("#4a5290", "#141938", night));
  g.addColorStop(1, mix("#9a87a6", "#262c58", night));
  c.fillStyle = g;
  c.fillRect(x0, y0, w, h);
  const mx = x0 + w * lerp(0.15, 0.62, p), my = y0 + h * lerp(0.62, 0.16, smooth(0, 1, p)), mr = Math.max(4, w * 0.05);
  c.fillStyle = PAPER;
  c.beginPath();
  c.arc(mx, my, mr, 0, 7);
  c.fill();
  c.save();
  c.strokeStyle = PAPER;
  c.globalAlpha = 0.3 * night;
  c.setLineDash([3, 6]);
  for (let i = 1; i <= 3; i++) {
    c.beginPath();
    c.arc(mx, my, mr * (1.4 + i * 0.5), 0, 7);
    c.stroke();
  }
  c.restore();
}

/** Snowfall inside the window panes; `amount` 0..1. */
export function snow(c: Ctx, panes: Rect[], [x0, y0, x1, y1]: Rect, amount: number, t: number) {
  const w = x1 - x0, h = y1 - y0;
  c.save();
  c.beginPath();
  for (const [a, b, cc, d] of panes) c.rect(a, b, cc - a, d - b);
  c.clip();
  c.fillStyle = PAPER;
  const n = Math.round(170 * amount), s = Math.max(1, w / 260);
  for (let i = 0; i < n; i++) {
    const sp = 0.4 + (i % 9) * 0.07;
    const x = x0 + ((((i * 71.3 + Math.sin(t * 0.6 + i) * 8) % w) + w) % w);
    const y = y0 + ((i * 37.9 + t * 22 * sp) % h);
    const r = s * (1 + (i % 3) * 0.7);
    c.fillRect(x, y, r, r);
  }
  c.restore();
}

/** Flames in the stove mouth, burning down with `fire` 0..1, carved as flat tongues. */
export function flames(c: Ctx, [x0, y0, x1, y1]: Rect, fire: number, t: number) {
  const w = x1 - x0, h = y1 - y0;
  c.save();
  c.beginPath();
  c.rect(x0, y0, w, h);
  c.clip();
  const n = 5, base = y1 - h * 0.12;
  for (let i = 0; i < n; i++) {
    const fx = x0 + w * (0.14 + (i * 0.72) / (n - 1));
    const fh = h * 0.78 * fire * (0.6 + 0.4 * Math.abs(Math.sin(t * 3 + i * 1.7)));
    const hw = w * 0.11;
    c.fillStyle = i % 2 ? OCHRE : RUST;
    c.beginPath();
    c.moveTo(fx - hw, base);
    c.quadraticCurveTo(fx - hw * 0.2, base - fh * 0.7, fx + Math.sin(t * 5 + i) * hw * 0.4, base - fh);
    c.quadraticCurveTo(fx + hw * 0.2, base - fh * 0.6, fx + hw, base);
    c.fill();
  }
  // embers: a row of hot coals that glows more as the flames drop
  c.fillStyle = rgba("#ff8a4a", 0.55 + 0.35 * (1 - fire));
  for (let i = 0; i < 7; i++) c.fillRect(x0 + w * (0.06 + i * 0.13), base, w * 0.09, h * 0.07);
  c.restore();
}

/** A thread of steam from the kettle spout. */
export function steam(c: Ctx, x: number, y: number, k: number, t: number, unit: number) {
  if (k < 0.05) return;
  c.save();
  c.strokeStyle = rgba(PAPER, 0.7 * k);
  c.lineWidth = Math.max(1.5, unit * 0.004);
  c.lineCap = "round";
  c.beginPath();
  for (let i = 0; i < 14; i++) {
    const px = x + i * unit * 0.006, py = y - i * unit * 0.009 + Math.sin(t * 2 + i * 0.7) * unit * 0.006;
    if (i) c.lineTo(px, py);
    else c.moveTo(px, py);
  }
  c.stroke();
  c.restore();
}

/** A curl of smoke rising from a doused fire; k 0..1 fades it. */
export function smoke(c: Ctx, x: number, y: number, k: number, t: number, unit: number) {
  if (k < 0.05) return;
  c.save();
  c.lineCap = "round";
  for (let j = 0; j < 2; j++) {
    c.strokeStyle = rgba("#b9b4c8", 0.45 * k * (1 - j * 0.4));
    c.lineWidth = Math.max(2, unit * (0.007 - j * 0.002));
    c.beginPath();
    for (let i = 0; i < 18; i++) {
      const px = x + j * unit * 0.012 + Math.sin(t * 1.3 + i * 0.5 + j) * unit * 0.008 * (i / 18 + 0.3);
      const py = y - i * unit * 0.011 * (0.6 + 0.4 * k);
      if (i) c.lineTo(px, py);
      else c.moveTo(px, py);
    }
    c.stroke();
  }
  c.restore();
}

/**
 * A pool of light printed over what is already drawn: three flat steps with carved edges, the
 * warm ink laid in by colour and then lifted, and a ring of short radial gouge cuts around each
 * step, so it reads as cut light rather than a round spotlight. It shrinks with k (0..1).
 */
export function lightPool(c: Ctx, x: number, y: number, r: number, squash: number, k: number, seed: number, warm = OCHRE) {
  if (k <= 0.02) return;
  const kk = Math.min(1, k), rr0 = r * (0.45 + 0.55 * kk);
  for (let i = 0; i < 3; i++) {
    const rr = rr0 * (1 - i * 0.3), ry = rr * squash, pts: Pt[] = [];
    const jag = rng(seed * 7 + i);
    for (let a = 0; a < 30; a++) {
      const th = (a / 30) * Math.PI * 2, j = 1 + (jag() - 0.5) * 0.08;
      pts.push([x + Math.cos(th) * rr * j, y + Math.sin(th) * ry * j]);
    }
    c.save();
    carvedPath(c, pts, seed + i, Math.max(1.5, rr * 0.04), Math.max(6, rr * 0.2));
    c.clip();
    c.fillStyle = warm;
    c.globalAlpha = kk * 0.2;
    c.globalCompositeOperation = "color";
    c.fillRect(x - rr * 1.1, y - ry * 1.1, rr * 2.2, ry * 2.2);
    c.globalAlpha = kk * 0.13;
    c.globalCompositeOperation = "screen";
    c.fillRect(x - rr * 1.1, y - ry * 1.1, rr * 2.2, ry * 2.2);
    c.restore();
    // radial gouges fanning out past the step's edge
    const n = Math.round(10 + rr / 14), g = rng(seed * 13 + i);
    c.save();
    c.fillStyle = rgba(warm, 0.22 * kk * (1 - i * 0.3));
    c.globalCompositeOperation = "screen";
    for (let j = 0; j < n; j++) {
      if (g() < 0.25) continue;
      const th = ((j + g() * 0.6) / n) * Math.PI * 2, ca = Math.cos(th), sa = Math.sin(th);
      const r0 = 0.93 + g() * 0.05, r1 = 1.02 + g() * 0.07, w = Math.max(1.2, rr * 0.018) * (0.7 + g() * 0.6);
      const ax = x + ca * rr * r0, ay = y + sa * ry * r0, bx = x + ca * rr * r1, by = y + sa * ry * r1;
      c.beginPath();
      c.moveTo(ax, ay);
      c.quadraticCurveTo((ax + bx) / 2 - sa * w, (ay + by) / 2 + ca * w, bx, by);
      c.quadraticCurveTo((ax + bx) / 2 + sa * w, (ay + by) / 2 - ca * w, ax, ay);
      c.fill();
    }
    c.restore();
  }
}
