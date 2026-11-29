// Draws a whole room in code: the view through the window (a city, a garden, mountains from a train, or the night sky),
// weather on the glass, and the room in front, lit by its lamp. Each room supplies its own window, view and props
// (src/lib/code-rooms.ts). Coordinates are scene units: the room is 1600 x 900, scaled to the canvas.
import type { Sky } from "../config.ts";

export const SW = 1600;
export const SH = 900;
type C = CanvasRenderingContext2D;
type RGB = number[];

type XY = [x: number, y: number];
type ViewBase = { seed: number; sunX: number; moonX: number };
export type View =
  | (ViewBase & {
      kind: "city";
      tower: { kind: "spire" | "lattice"; x: number };
      train?: number; // height of an elevated line above the window's bottom edge
      neon?: boolean; // signs on the near buildings
    })
  | (ViewBase & { kind: "forest" }) // a garden and woods beyond
  | (ViewBase & { kind: "mountains"; moving?: boolean; aurora?: boolean }) // snowy peaks; rushing past a train when moving
  | (ViewBase & { kind: "garden" }) // an autumn temple garden: maples, a pagoda, stone lanterns, falling leaves
  | (ViewBase & { kind: "ocean" }) // under the sea: light rays, kelp, fish and glowing jellyfish
  | (ViewBase & { kind: "sky" }); // an open dome: stars and the galaxy

export type CodeRoomDef = {
  window: [x0: number, y0: number, x1: number, y1: number]; // around all the glass; the room covers everything else
  view: View;
  lamp: { bulb: XY; pool: [x: number, y: number, rx: number]; glows?: [x: number, y: number, r: number][] };
  steam?: XY;
  zzz?: XY; // a sleeping cat
  fireflies?: [x0: number, y0: number, x1: number, y1: number];
  snow?: "streak" | "fall"; // snow streaking past a moving train, or falling softly
  fire?: [x: number, y: number, r: number]; // a fireplace's flickering light, which stays on with the lamp off
  sway?: boolean; // a gently rocking carriage
  draw: (c: C, s: { clock: number; lampK: number }) => void; // the room, leaving the glass clear
};

const smoothstep = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
/** How night it is at a local hour (0-24): day 9-15, dusk 15-20, night 20-5, dawn 5-9. */
export const nightAt = (h: number) => (h < 12 ? 1 - smoothstep(5, 9, h) : smoothstep(15, 20, h));

/** Where the light sits for each choice: 0 afternoon, 0.5 sunset, 1 night. */
export function skyAt(sky: Sky, d = new Date()) {
  if (sky === "day") return 0.08;
  if (sky === "sunset") return 0.5;
  if (sky === "night") return 0.92;
  return nightAt(d.getHours() + d.getMinutes() / 60);
}

// ---------- helpers ----------
const rng = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const smooth = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
export const mix = (a: RGB, b: RGB, k: number) => a.map((v, i) => v + (b[i] - v) * k);
export const rgb = (c: RGB, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const grey = (c: RGB, k: number) => {
  const l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
  return c.map((v) => v + (l * 0.92 - v) * k);
};
const makeCanvas = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: Math.max(1, w), height: Math.max(1, h) });
const ctx2d = (c: HTMLCanvasElement) => c.getContext("2d")!;

// ---------- light through the day ----------
type Palette = { skyTop: RGB; skyMid: RGB; skyBot: RGB; far: RGB; mid: RGB; near: RGB; haze: RGB; cloud: RGB; amb: number };
const KEYS: Palette[] = [
  { skyTop: [92, 138, 196], skyMid: [150, 184, 216], skyBot: [218, 224, 228], far: [150, 164, 184], mid: [110, 125, 148], near: [66, 76, 94], haze: [208, 218, 228], cloud: [248, 248, 252], amb: 1 },
  { skyTop: [42, 56, 118], skyMid: [184, 106, 140], skyBot: [252, 168, 106], far: [120, 98, 128], mid: [76, 66, 98], near: [40, 36, 58], haze: [224, 150, 140], cloud: [246, 166, 150], amb: 0.55 },
  { skyTop: [5, 8, 24], skyMid: [15, 21, 52], skyBot: [36, 40, 78], far: [30, 36, 66], mid: [19, 23, 47], near: [10, 12, 28], haze: [42, 48, 88], cloud: [42, 48, 80], amb: 0.18 },
];
function palette(t: number, rainK: number): Palette {
  const [a, b, k] = t < 0.5 ? [KEYS[0], KEYS[1], t * 2] : [KEYS[1], KEYS[2], t * 2 - 1];
  const p = { amb: a.amb + (b.amb - a.amb) * k } as Palette;
  for (const key of ["skyTop", "skyMid", "skyBot", "far", "mid", "near", "haze", "cloud"] as const) p[key] = mix(a[key], b[key], k);
  // rain greys the sky and the far city, and dims the day
  for (const key of ["skyTop", "skyMid", "skyBot", "haze", "cloud", "far"] as const) p[key] = grey(p[key], 0.55 * rainK).map((v) => v * (1 - 0.12 * rainK));
  p.amb *= 1 - 0.3 * rainK;
  return p;
}

// ---------- the city: three layers, windows grouped by colour so each colour is set once ----------
const LIGHTS = ["rgba(255,214,150,.95)", "rgba(255,190,120,.8)", "rgba(255,230,190,.7)", "rgba(196,220,255,.75)"];
const NEON: RGB[] = [[255, 84, 160], [80, 220, 255], [130, 255, 150], [255, 180, 70], [190, 120, 255]];
type Win = { x: number; y: number; u: number; tw: boolean; per: number; ph: number };
type Building = { x: number; w: number; h: number; top: number; step: number; ant: number; ph: number };
type Layer = { b: Building[]; buckets: { c: string; w: Win[] }[]; signs: { x: number; y: number; w: number; h: number; c: RGB; ph: number }[]; ww: number; wh: number };
type LayerOpts = { base: number; hMin: number; hMax: number; wMin: number; wMax: number; gapP: number; gapMax: number; win: [number, number, number, number]; margin: number; neon: boolean };

function layer(seed: number, o: LayerOpts): Layer {
  const r = rng(seed), b: Building[] = [], buckets = LIGHTS.map((c) => ({ c, w: [] as Win[] })), signs: Layer["signs"] = [];
  let x = -60;
  while (x < SW + 60) {
    const w = o.wMin + r() * (o.wMax - o.wMin), h = o.hMin + Math.pow(r(), 1.5) * (o.hMax - o.hMin);
    const step = r() < 0.3 ? 6 + r() * 14 : 0;
    const bd = { x, w, h, top: o.base - h, step, ant: h > o.hMin + (o.hMax - o.hMin) * 0.5 && r() < 0.45 ? 18 + r() * 44 : 0, ph: r() * 6.3 };
    b.push(bd);
    const [ww, wh, gx, gy] = o.win, m = o.margin;
    const cols = Math.floor((w - 2 * m + gx) / (ww + gx)), rows = Math.floor((h - m - step + gy) / (wh + gy));
    const ox = x + (w - (cols * (ww + gx) - gx)) / 2, style = r();
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        const u = r();
        const bucket = style < 0.15 ? 3 : u < 0.35 ? 0 : u < 0.7 ? 1 : 2;
        buckets[bucket].w.push({ x: ox + j * (ww + gx), y: bd.top + m + step + i * (wh + gy), u: (u + r()) / 2, tw: r() < 0.06, per: 14 + r() * 40, ph: r() * 6.3 });
      }
    if (o.neon && r() < 0.45) {
      const sw = Math.min(w - 10, 18 + r() * 40), sh = 10 + r() * 26;
      signs.push({ x: x + 5 + r() * (w - sw - 10), y: bd.top + 8 + r() * Math.max(4, h * 0.4), w: sw, h: sh, c: NEON[Math.floor(r() * NEON.length)], ph: r() * 6.3 });
    }
    x += w + (r() < o.gapP ? r() * o.gapMax : 0);
  }
  return { b, buckets, signs, ww: o.win[0], wh: o.win[1] };
}

export function createCodeScene(canvas: HTMLCanvasElement, def: CodeRoomDef) {
  const ctx = ctx2d(canvas);
  const [WX0, WY0, WX1, WY1] = def.window;
  const S = canvas.width / SW; // canvas pixels per scene unit
  let ox = 0, oy = 0; // carriage sway
  const setT = (c: C) => c.setTransform(S, 0, 0, S, ox * S, oy * S);
  const v = def.view, base = WY1;
  const city = v.kind === "city" ? v : null;
  const FAR = layer(v.seed, { base: base + 50, hMin: 120, hMax: 420, wMin: 34, wMax: 84, gapP: 0.3, gapMax: 12, win: [3, 4, 3, 5], margin: 5, neon: false });
  const MID = layer(v.seed + 12, { base: base + 70, hMin: 90, hMax: 370, wMin: 52, wMax: 116, gapP: 0.35, gapMax: 34, win: [5, 7, 4, 6], margin: 7, neon: !!city?.neon });
  const NEAR = layer(v.seed + 26, { base: base + 110, hMin: 40, hMax: 210, wMin: 96, wMax: 196, gapP: 0.45, gapMax: 70, win: [9, 12, 7, 9], margin: 12, neon: !!city?.neon });
  const TR = rng(v.seed + 40);
  const trees = (n: number, hMin: number, hMax: number) =>
    Array.from({ length: n }, () => ({ x: WX0 - 60 + TR() * (WX1 - WX0 + 120), h: hMin + TR() * (hMax - hMin), w: 0.3 + TR() * 0.3, pine: TR() < 0.5 })).sort((a, b) => a.h - b.h);
  const FOREST = [trees(46, 90, 200), trees(30, 150, 300), trees(16, 240, 420)];
  // mountain skyline: 1 - |sin| gives pointed peaks and rounded valleys
  const peak = (x: number) => 1 - Math.abs(Math.sin(x));
  const ridgeY = (x: number) => base - 60 - (70 + 190 * peak(x / 230 + v.seed) ** 1.6 + 50 * peak(x / 97 + v.seed * 2) ** 2);
  const village = Array.from({ length: 40 }, () => ({ x: TR() * 3200, y: TR(), u: TR() }));
  const galaxy = makeCanvas(800, 420);
  if (v.kind === "sky") {
    // the milky way: a soft coloured band and thousands of faint stars across the dome
    const g = ctx2d(galaxy), r = rng(v.seed + 9);
    g.translate(400, 210);
    g.rotate(-0.5);
    for (const [col, k] of [["rgba(170,120,255,.10)", 1], ["rgba(255,150,200,.08)", 0.7], ["rgba(140,190,255,.08)", 1.2]] as const)
      for (let i = 0; i < 26; i++) {
        const x = (r() - 0.5) * 760, y = (r() - 0.5) * 70 * k, rad = 30 + r() * 70;
        const gr = g.createRadialGradient(x, y, 0, x, y, rad);
        gr.addColorStop(0, col);
        gr.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = gr;
        g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
    g.fillStyle = "rgba(255,255,255,.7)";
    for (let i = 0; i < 2600; i++) {
      const x = (r() - 0.5) * 820, y = (r() + r() + r() - 1.5) * 55, sz = r() < 0.04 ? 1.4 : 0.7;
      g.globalAlpha = 0.25 + r() * 0.6;
      g.fillRect(x, y, sz, sz);
    }
  }
  let shootAt = 3, shoot: { t0: number; x: number; y: number } | null = null;
  const flies = Array.from({ length: 70 }, () => ({ x: TR(), y: TR(), ph: TR() * 6.3, sp: 0.2 + TR() * 0.4, k: TR() }));
  // northern lights: one soft vertical strip, stretched along a wavy line
  const auroraStrip = makeCanvas(4, 160);
  {
    const g = ctx2d(auroraStrip), gr = g.createLinearGradient(0, 0, 0, 160);
    gr.addColorStop(0, "rgba(170,110,255,0)");
    gr.addColorStop(0.35, "rgba(150,120,255,.35)");
    gr.addColorStop(0.75, "rgba(90,255,170,.9)");
    gr.addColorStop(1, "rgba(90,255,170,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 4, 160);
  }
  const leavesFall = Array.from({ length: 34 }, () => ({ x: WX0 + TR() * (WX1 - WX0), y: WY0 + TR() * (WY1 - WY0), v: 18 + TR() * 30, ph: TR() * 6.3, c: TR() }));
  const maples = Array.from({ length: 9 }, (_, i) => ({ x: WX0 + 40 + TR() * (WX1 - WX0 - 80), y: base - 170 - TR() * 160, r: 50 + TR() * 50, hue: i % 3 }));
  const fish = Array.from({ length: 5 }, () => ({ x: TR() * SW, y: WY0 + 80 + TR() * (WY1 - WY0 - 200), v: 30 + TR() * 50, n: 10 + Math.floor(TR() * 14), ph: TR() * 6.3, dir: TR() < 0.5 ? 1 : -1 }));
  const jellies = Array.from({ length: 5 }, () => ({ x: WX0 + TR() * (WX1 - WX0), y: WY0 + TR() * (WY1 - WY0), s: 16 + TR() * 20, ph: TR() * 6.3, hue: TR() < 0.5 ? [140, 220, 255] : [255, 150, 220] }));
  const kelp = Array.from({ length: 16 }, (_, i) => ({ x: i < 8 ? WX0 + TR() * 260 : WX1 - TR() * 260, h: 160 + TR() * 260, ph: TR() * 6.3 }));
  const motes = Array.from({ length: 90 }, () => ({ x: WX0 + TR() * (WX1 - WX0), y: WY0 + TR() * (WY1 - WY0), v: 4 + TR() * 10, s: 0.8 + TR() * 1.6 }));

  const R = rng(v.seed + 5);
  const stars = Array.from({ length: 240 }, () => ({ x: WX0 + R() * (WX1 - WX0), y: WY0 + Math.pow(R(), 1.4) * 360, s: 0.6 + R() * 1.4, ph: R() * 6.3 }));
  const sprites = Array.from({ length: 6 }, (_, n) => {
    const c = makeCanvas(560, 180), g = ctx2d(c), r = rng(100 + n);
    for (let i = 0; i < 26; i++) {
      const x = 50 + r() * 460, y = 70 + r() * 70 - Math.sin((x / 560) * Math.PI) * 30, rad = 26 + r() * 62;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, "rgba(255,255,255,.5)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr;
      g.beginPath();
      g.arc(x, y, rad, 0, 7);
      g.fill();
    }
    return c;
  });
  const clouds = Array.from({ length: 11 }, (_, i) => ({ s: sprites[i % 6], x: -500 + R() * 2100, y: WY0 - 70 + R() * 260, k: 0.7 + R() * 0.8, v: 4 + R() * 9 }));
  const cloudLayer = makeCanvas(840, 300), cctx = ctx2d(cloudLayer);
  const drops = Array.from({ length: 300 }, () => ({ x: WX0 + R() * (WX1 - WX0 + 200), y: R() * SH, len: 12 + R() * 22, v: 650 + R() * 500, z: R() }));
  const beads = Array.from({ length: 300 }, () => ({ x: WX0 + R() * (WX1 - WX0), y: WY0 + R() * (WY1 - WY0), r: 0.8 + Math.pow(R(), 2.2) * 3.6 }));
  const sliders = Array.from({ length: 16 }, () => ({ x: WX0 + R() * (WX1 - WX0), y: WY0 + R() * (WY1 - WY0), v: 20 + R() * 50, r: 1.6 + R() * 1.6 }));
  const grain = makeCanvas(160, 160);
  {
    const g = ctx2d(grain), d = g.createImageData(160, 160), gr = rng(77);
    for (let i = 0; i < d.data.length; i += 4) {
      d.data[i] = d.data[i + 1] = d.data[i + 2] = 110 + gr() * 40;
      d.data[i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
  }
  const grainPat = ctx.createPattern(grain, "repeat")!;

  // the room is drawn on its own layer so the lamp lights only the room, not the sky
  const room = makeCanvas(canvas.width, canvas.height), rctx = ctx2d(room);
  const mask = makeCanvas(canvas.width, canvas.height), mctx = ctx2d(mask);
  const glowA = makeCanvas(Math.ceil(canvas.width / 6), Math.ceil(canvas.height / 6)), gA = ctx2d(glowA);
  const glowB = makeCanvas(Math.ceil(canvas.width / 14), Math.ceil(canvas.height / 14)), gB = ctx2d(glowB);
  const steam: { x: number; y: number; age: number; life: number; ph: number }[] = [];
  const zs: { x: number; y: number; age: number }[] = [];
  let lampK = 1, rainK = 1, first = true, fireClock = 0;

  function drawLayer(L: Layer, col: RGB, P: Palette, t: number, night: number, clock: number) {
    ctx.fillStyle = rgb(col);
    for (const b of L.b) {
      const s = b.step;
      if (s) {
        ctx.fillRect(b.x + s, b.top, b.w - 2 * s, s + 1);
        ctx.fillRect(b.x, b.top + s, b.w, b.h - s);
      } else ctx.fillRect(b.x, b.top, b.w, b.h);
      if (b.ant) ctx.fillRect(b.x + b.w * 0.5 - 1, b.top - b.ant, 2, b.ant);
    }
    ctx.fillStyle = "rgba(0,0,0,.16)";
    for (const b of L.b) ctx.fillRect(b.x + b.w * 0.6, b.top + b.step, b.w * 0.4, b.h - b.step);
    ctx.fillStyle = rgb(P.skyBot, 0.22);
    for (const b of L.b) ctx.fillRect(b.x + b.step, b.top, b.w - 2 * b.step, 1.5);
    // windows: reflections by day, more lit as night comes on
    const lit = 0.03 + 0.64 * smooth(0.3, 0.95, t), day = 1 - smooth(0.35, 0.8, t);
    if (day > 0.03) {
      ctx.fillStyle = rgb(P.skyMid, 0.28 * day);
      for (const k of L.buckets) for (const w of k.w) if (w.u > 0.35) ctx.fillRect(w.x, w.y, L.ww, L.wh);
    }
    ctx.globalAlpha = 0.25 + 0.75 * smooth(0.2, 0.8, t);
    for (const k of L.buckets) {
      ctx.fillStyle = k.c;
      for (const w of k.w) {
        let on = w.u < lit;
        if (w.tw && Math.sin((clock * 6.283) / w.per + w.ph) > 0.5) on = !on;
        if (on) ctx.fillRect(w.x, w.y, L.ww, L.wh);
      }
    }
    ctx.globalAlpha = 1;
    for (const s of L.signs) {
      const flick = Math.sin(clock * 0.9 + s.ph) > -0.92 ? 1 : 0.4;
      ctx.fillStyle = rgb(mix(col, s.c, 0.35 + 0.6 * smooth(0.25, 0.7, t)), 0.95 * flick);
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.fillStyle = rgb([255, 255, 255], 0.35 * night * flick);
      ctx.fillRect(s.x + 3, s.y + s.h * 0.4, s.w - 6, 2);
    }
    if (night > 0.15) {
      ctx.fillStyle = "rgba(255,70,60,.95)";
      for (const b of L.b) if (b.ant && Math.sin(clock * 2.2 + b.ph) > 0.35) ctx.fillRect(b.x + b.w * 0.5 - 1.5, b.top - b.ant - 2, 3, 3);
    }
  }
  function haze(P: Palette, y0: number, y1: number, a: number) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, rgb(P.haze, 0));
    g.addColorStop(1, rgb(P.haze, a));
    ctx.fillStyle = g;
    ctx.fillRect(WX0, y0, WX1 - WX0, y1 - y0);
  }
  function drawTower(P: Palette, night: number, clock: number) {
    if (!city) return;
    const x = city.tower.x, b = base + 70;
    if (city.tower.kind === "spire") {
      ctx.fillStyle = rgb(mix(P.mid, P.far, 0.35));
      ctx.fillRect(x - 48, b - 350, 96, 360);
      ctx.fillRect(x - 33, b - 410, 66, 62);
      ctx.fillRect(x - 19, b - 452, 38, 44);
      ctx.beginPath();
      ctx.moveTo(x - 8, b - 452);
      ctx.lineTo(x + 8, b - 452);
      ctx.lineTo(x, b - 562);
      ctx.fill();
      if (night > 0.05) {
        const g = ctx.createLinearGradient(0, b - 460, 0, b - 280);
        g.addColorStop(0, `rgba(255,214,140,${0.9 * night})`);
        g.addColorStop(1, "rgba(255,190,110,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x - 48, b - 350, 96, 70);
        ctx.fillRect(x - 33, b - 410, 66, 62);
        ctx.fillRect(x - 19, b - 452, 38, 44);
        ctx.fillStyle = `rgba(255,236,200,${0.9 * night})`;
        ctx.beginPath();
        ctx.moveTo(x - 4, b - 452);
        ctx.lineTo(x + 4, b - 452);
        ctx.lineTo(x, b - 540);
        ctx.fill();
        ctx.fillStyle = "rgba(255,206,140,.85)";
        for (let y = b - 270; y < base; y += 9) for (let xx = x - 40; xx < x + 42; xx += 8) if (Math.sin(xx * 12.9 + y * 7.1) > 0.1 - night * 0.6) ctx.fillRect(xx, y, 4, 5);
      }
      if (night > 0.05 && Math.sin(clock * 2.6) > 0.2) {
        ctx.fillStyle = "rgba(255,60,60,.95)";
        ctx.fillRect(x - 1.5, b - 564, 3, 3);
      }
      return;
    }
    // a red-and-white lattice tower that glows orange from dusk
    const top = b - 400, glowK = smooth(0.3, 0.7, 0.5 * night + 0.5 * (1 - P.amb));
    const col = mix([214, 96, 70], [255, 150, 70], glowK);
    const legs = (y: number) => 62 * Math.pow((y - top) / (b - top), 1.35) + 3;
    ctx.strokeStyle = rgb(col);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - legs(b), b);
    ctx.lineTo(x - 3, top);
    ctx.moveTo(x + legs(b), b);
    ctx.lineTo(x + 3, top);
    for (let y = top + 20; y < b; y += 22) {
      const a = legs(y), a2 = legs(y + 22);
      ctx.moveTo(x - a, y);
      ctx.lineTo(x + a2, y + 22);
      ctx.moveTo(x + a, y);
      ctx.lineTo(x - a2, y + 22);
    }
    ctx.stroke();
    ctx.fillStyle = rgb(mix(col, [255, 255, 255], 0.25));
    for (const [y, w] of [[b - 150, 58], [b - 278, 30]]) ctx.fillRect(x - w / 2, y, w, 12);
    ctx.fillRect(x - 1.5, top - 70, 3, 70);
    if (glowK > 0.05) {
      const g = ctx.createRadialGradient(x, b - 200, 0, x, b - 200, 260);
      g.addColorStop(0, `rgba(255,140,60,${0.22 * glowK})`);
      g.addColorStop(1, "rgba(255,140,60,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - 260, b - 460, 520, 520);
    }
  }
  function drawTrain(P: Palette, night: number, clock: number) {
    if (!city?.train) return;
    const TY = base - city.train;
    ctx.fillStyle = rgb(mix(P.near, P.mid, 0.5));
    ctx.fillRect(WX0 - 20, TY, WX1 - WX0 + 40, 7);
    for (let x = WX0; x < WX1; x += 150) ctx.fillRect(x, TY + 7, 9, 160);
    const head = -900 + ((clock + 6) % 24) * 320;
    if (head > 2400) return;
    for (let i = 0; i < 7; i++) {
      const x = head - i * 94;
      ctx.fillStyle = rgb(mix(P.near, [110, 116, 132], 0.35));
      ctx.fillRect(x, TY - 20, 88, 19);
      ctx.fillStyle = night > 0.2 ? `rgba(255,224,170,${0.35 + 0.6 * night})` : rgb(P.skyMid, 0.6);
      for (let j = 0; j < 7; j++) ctx.fillRect(x + 6 + j * 11.5, TY - 16, 7, 7);
    }
    if (night > 0.1) {
      const g = ctx.createRadialGradient(head + 92, TY - 10, 0, head + 92, TY - 10, 60);
      g.addColorStop(0, `rgba(255,250,230,${0.7 * night})`);
      g.addColorStop(1, "rgba(255,250,230,0)");
      ctx.fillStyle = g;
      ctx.fillRect(head + 32, TY - 70, 120, 120);
    }
  }

  function drawForest(P: Palette, t: number) {
    const green = (c: RGB, k: number) => mix(c, [44, 70, 56], k);
    FOREST.forEach((list, i) => {
      const col = green([P.far, P.mid, P.near][i], 0.35 + i * 0.1), y0 = base - 40 + i * 30;
      ctx.fillStyle = rgb(col);
      for (const tr of list) {
        const y = y0 - tr.h;
        ctx.fillRect(tr.x - 3, y + tr.h * 0.5, 6, tr.h * 0.5);
        ctx.beginPath();
        if (tr.pine)
          for (let k = 0; k < 3; k++) {
            const yy = y + k * tr.h * 0.22, ww = tr.h * tr.w * (0.5 + k * 0.25);
            ctx.moveTo(tr.x, yy);
            ctx.lineTo(tr.x + ww / 2, yy + tr.h * 0.4);
            ctx.lineTo(tr.x - ww / 2, yy + tr.h * 0.4);
          }
        else {
          const rr = tr.h * tr.w * 0.55;
          ctx.arc(tr.x, y + rr, rr, 0, 7);
          ctx.moveTo(tr.x - rr * 0.6 + rr * 0.7, y + rr * 1.5);
          ctx.arc(tr.x - rr * 0.6, y + rr * 1.5, rr * 0.7, 0, 7);
          ctx.moveTo(tr.x + rr * 0.6 + rr * 0.7, y + rr * 1.5);
          ctx.arc(tr.x + rr * 0.6, y + rr * 1.5, rr * 0.7, 0, 7);
        }
        ctx.fill();
      }
      ctx.fillRect(WX0, y0, WX1 - WX0, SH);
      haze(P, y0 - 260, y0 + 20, (0.42 - i * 0.12) * (1 + 0.5 * (1 - t)));
    });
  }
  function drawAurora(night: number, clock: number) {
    const k = smooth(0.55, 0.95, night) * (1 - 0.8 * rainK);
    if (k < 0.02) return;
    ctx.globalCompositeOperation = "lighter";
    for (let band = 0; band < 3; band++) {
      const top = WY0 + 40 + band * 50;
      for (let x = WX0; x < WX1; x += 5) {
        const y = top + Math.sin(x / 210 + clock * 0.25 + band * 2) * 46 + Math.sin(x / 90 - clock * 0.4 + band) * 14;
        const a = k * (0.35 + 0.35 * Math.sin(x / 60 + clock * 0.9 + band * 3)) * (band === 1 ? 1 : 0.6);
        if (a <= 0.02) continue;
        ctx.globalAlpha = a;
        ctx.drawImage(auroraStrip, x, y, 6, 160 + 60 * Math.sin(x / 130 + band));
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }
  function drawMountains(P: Palette, t: number, night: number, clock: number, moving: boolean, aurora: boolean) {
    // far peaks stand still; on a train the hills drift and the near snow and trees rush past
    if (aurora) drawAurora(night, clock);
    const snowTop = mix(mix(P.skyBot, [250, 250, 255], 0.6), [60, 66, 96], night * 0.6);
    let g = ctx.createLinearGradient(0, base - 300, 0, base - 60);
    g.addColorStop(0, rgb(snowTop));
    g.addColorStop(0.45, rgb(P.far));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(WX0 - 100, base);
    for (let x = WX0 - 100; x <= WX1 + 100; x += 12) ctx.lineTo(x, ridgeY(x));
    ctx.lineTo(WX1 + 100, base);
    ctx.fill();
    haze(P, base - 260, base - 40, 0.45);
    const off = moving ? (clock * 24) % 3200 : 400;
    const hill = (x: number) => base - 80 - 28 * Math.sin((x + off) / 170) - 18 * Math.sin((x + off) / 77 + 1);
    ctx.fillStyle = rgb(P.mid);
    ctx.beginPath();
    ctx.moveTo(WX0, base);
    for (let x = WX0; x <= WX1; x += 20) ctx.lineTo(x, hill(x));
    ctx.lineTo(WX1, base);
    ctx.fill();
    const lit = 0.15 + 0.85 * smooth(0.3, 0.8, t);
    ctx.fillStyle = "rgba(255,206,140,.95)";
    for (const l of village) {
      if (l.u > lit) continue;
      const x = ((l.x - off + 3200) % 3200) + WX0 - 200;
      if (x < WX0 || x > WX1) continue;
      ctx.fillRect(x, hill(x) + 14 + l.y * 40, 3, 3);
    }
    haze(P, base - 120, base, 0.3);
    g = ctx.createLinearGradient(0, base - 40, 0, base);
    g.addColorStop(0, rgb(mix(mix([226, 232, 244], P.skyBot, 0.25), [40, 46, 76], night * 0.75)));
    g.addColorStop(1, rgb(mix([200, 208, 226], [26, 30, 56], night * 0.8)));
    ctx.fillStyle = g;
    ctx.fillRect(WX0, base - 40, WX1 - WX0, 60);
    const fast = moving ? (clock * 420) % 2400 : 0, size = moving ? 1 : 1.8;
    const snowy = rgb(mix([236, 240, 250], [60, 66, 100], night * 0.7), 0.85);
    for (let i = 0; i < 24; i++) {
      const x = ((i * 137 + 60 - fast + 2400) % 2400) - 300, h = (40 + ((i * 53) % 50)) * size;
      ctx.fillStyle = rgb(mix(P.near, [20, 30, 28], 0.4));
      ctx.beginPath();
      ctx.moveTo(x, base - 30 - h);
      ctx.lineTo(x + h * 0.3, base - 28);
      ctx.lineTo(x - h * 0.3, base - 28);
      ctx.fill();
      if (!moving) {
        // snow resting on the branches
        ctx.fillStyle = snowy;
        for (let k = 0; k < 3; k++) {
          const yy = base - 30 - h + h * (0.2 + k * 0.28), w = h * 0.3 * (0.2 + k * 0.28);
          ctx.fillRect(x - w, yy, w * 2, 3);
        }
      }
    }
    if (moving) {
      const pole = ((clock * 900) % 1400) - 200;
      ctx.fillStyle = "rgba(14,12,18,.85)";
      ctx.fillRect(WX1 - pole, WY0, 14, base - WY0);
    }
  }
  function drawGarden(P: Palette, t: number, night: number, clock: number, dt: number) {
    // far hills, a pagoda, red maples, moss and gravel, stone lanterns, leaves drifting down
    ctx.fillStyle = rgb(mix(P.far, [60, 80, 60], 0.35));
    ctx.beginPath();
    ctx.moveTo(WX0, base);
    for (let x = WX0; x <= WX1; x += 30) ctx.lineTo(x, base - 230 - 50 * Math.sin(x / 260 + v.seed) - 20 * Math.sin(x / 90));
    ctx.lineTo(WX1, base);
    ctx.fill();
    haze(P, base - 300, base - 100, 0.4);
    // pagoda
    const px = v.sunX, pb = base - 120, wood = rgb(mix([70, 40, 34], P.near, 0.4)), roof = rgb(mix([46, 40, 44], P.near, 0.3));
    for (let i = 0; i < 5; i++) {
      const y = pb - i * 62, w = 120 - i * 16;
      ctx.fillStyle = wood;
      ctx.fillRect(px - w * 0.32, y - 40, w * 0.64, 40);
      ctx.fillStyle = roof;
      ctx.beginPath();
      ctx.moveTo(px - w * 0.62, y - 34);
      ctx.quadraticCurveTo(px, y - 60, px + w * 0.62, y - 34);
      ctx.lineTo(px + w * 0.4, y - 48);
      ctx.lineTo(px - w * 0.4, y - 48);
      ctx.fill();
      if (night > 0.2) {
        ctx.fillStyle = `rgba(255,200,120,${0.6 * night})`;
        ctx.fillRect(px - 8, y - 30, 16, 12);
      }
    }
    ctx.fillStyle = roof;
    ctx.fillRect(px - 2, pb - 360, 4, 60);
    // maples
    const autumn: RGB[] = [[196, 56, 36], [226, 110, 40], [214, 160, 60]];
    for (const m of maples) {
      ctx.fillStyle = rgb(mix(P.near, [40, 30, 26], 0.5));
      ctx.fillRect(m.x - 5, m.y, 10, base - m.y);
      const col = mix(autumn[m.hue], P.near, 0.15 + 0.5 * night);
      for (let k = 0; k < 7; k++) {
        ctx.fillStyle = rgb(mix(col, [255, 220, 160], (k % 3) * 0.08 * (1 - night)));
        ctx.beginPath();
        ctx.arc(m.x + Math.cos(k * 2.1) * m.r * 0.55, m.y - 10 + Math.sin(k * 1.7) * m.r * 0.35, m.r * (0.45 + (k % 2) * 0.12), 0, 7);
        ctx.fill();
      }
    }
    // moss, gravel and bushes
    ctx.fillStyle = rgb(mix([150, 146, 132], [40, 42, 56], night * 0.8));
    ctx.fillRect(WX0, base - 70, WX1 - WX0, 80);
    ctx.fillStyle = rgb(mix([72, 104, 60], [20, 30, 28], night * 0.7));
    for (let x = WX0 - 20; x < WX1; x += 90) {
      ctx.beginPath();
      ctx.ellipse(x + 40, base - 70, 70, 34, 0, Math.PI, 0);
      ctx.fill();
    }
    // stone lanterns, lit from dusk
    for (const lx of [WX0 + 170, WX1 - 160]) {
      ctx.fillStyle = rgb(mix([120, 118, 110], [36, 38, 48], night * 0.7));
      ctx.fillRect(lx - 8, base - 130, 16, 70);
      ctx.fillRect(lx - 26, base - 160, 52, 34);
      ctx.beginPath();
      ctx.moveTo(lx - 40, base - 160);
      ctx.lineTo(lx + 40, base - 160);
      ctx.lineTo(lx, base - 190);
      ctx.fill();
      const lit = smooth(0.3, 0.7, t);
      ctx.fillStyle = rgb(mix([60, 56, 50], [255, 196, 110], lit));
      ctx.fillRect(lx - 12, base - 152, 24, 18);
    }
    // falling leaves
    for (const l of leavesFall) {
      l.y += l.v * dt;
      l.x += Math.sin(clock * 1.3 + l.ph) * 20 * dt;
      if (l.y > base) {
        l.y = WY0 - 10;
        l.x = WX0 + R() * (WX1 - WX0);
      }
      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.rotate(clock * 1.5 + l.ph);
      ctx.fillStyle = rgb(mix(autumn[Math.floor(l.c * 3)], P.near, 0.4 * night));
      ctx.beginPath();
      ctx.ellipse(0, 0, 6, 3, 0, 0, 7);
      ctx.fill();
      ctx.restore();
    }
  }
  function drawOcean(t: number, night: number, clock: number, dt: number) {
    // water from sunlit teal to deep navy; at night the glowing life takes over
    const deep = smooth(0.3, 1, t);
    const g = ctx.createLinearGradient(0, WY0, 0, WY1);
    g.addColorStop(0, rgb(mix([46, 150, 180], [6, 22, 48], deep)));
    g.addColorStop(1, rgb(mix([10, 52, 92], [2, 6, 20], deep)));
    ctx.fillStyle = g;
    ctx.fillRect(WX0, WY0, WX1 - WX0, WY1 - WY0);
    // light rays from the surface
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 6; i++) {
      const x = WX0 + ((i + 0.5) / 6) * (WX1 - WX0) + Math.sin(clock * 0.2 + i * 1.7) * 60;
      const rg = ctx.createLinearGradient(0, WY0, 0, WY1);
      rg.addColorStop(0, `rgba(190,240,255,${0.16 * (1 - deep)})`);
      rg.addColorStop(1, "rgba(190,240,255,0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(x - 30, WY0);
      ctx.lineTo(x + 30, WY0);
      ctx.lineTo(x + 140, WY1);
      ctx.lineTo(x - 20, WY1);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
    // drifting specks
    ctx.fillStyle = `rgba(200,235,255,${0.3 + 0.3 * night})`;
    for (const m of motes) {
      m.y -= m.v * dt;
      if (m.y < WY0) m.y = WY1;
      ctx.fillRect(m.x + Math.sin(clock * 0.5 + m.y * 0.02) * 6, m.y, m.s, m.s);
    }
    // schools of fish
    for (const f of fish) {
      f.x += f.v * f.dir * dt;
      if (f.x > SW + 300) f.x = -300;
      if (f.x < -300) f.x = SW + 300;
      ctx.fillStyle = night > 0.5 ? `rgba(120,230,255,${0.4 + 0.4 * night})` : "rgba(200,230,245,.75)";
      for (let k = 0; k < f.n; k++) {
        const x = f.x - f.dir * ((k * 17) % 90) + Math.sin(k * 7.3) * 20, y = f.y + Math.sin(k * 3.1) * 30 + Math.sin(clock * 2 + k + f.ph) * 4;
        ctx.beginPath();
        ctx.ellipse(x, y, 9, 3, 0, 0, 7);
        ctx.moveTo(x - 9 * f.dir, y);
        ctx.lineTo(x - 15 * f.dir, y - 4);
        ctx.lineTo(x - 15 * f.dir, y + 4);
        ctx.fill();
      }
    }
    // kelp swaying up from the floor
    ctx.strokeStyle = rgb(mix([40, 110, 70], [8, 30, 30], deep));
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    for (const k of kelp) {
      ctx.beginPath();
      ctx.moveTo(k.x, WY1);
      for (let y = 0; y < k.h; y += 20) ctx.lineTo(k.x + Math.sin(clock * 0.8 + k.ph + y / 60) * (y / 10), WY1 - y);
      ctx.stroke();
    }
    // jellyfish, pulsing and rising slowly, glowing brighter at night
    ctx.globalCompositeOperation = "lighter";
    for (const j of jellies) {
      j.y -= 6 * dt;
      if (j.y < WY0 - 60) j.y = WY1 + 40;
      const pulse = 1 + 0.12 * Math.sin(clock * 2 + j.ph), x = j.x + Math.sin(clock * 0.3 + j.ph) * 20, a = 0.25 + 0.5 * night;
      const gl = ctx.createRadialGradient(x, j.y, 0, x, j.y, j.s * 3);
      gl.addColorStop(0, rgb(j.hue, 0.35 * a));
      gl.addColorStop(1, rgb(j.hue, 0));
      ctx.fillStyle = gl;
      ctx.fillRect(x - j.s * 3, j.y - j.s * 3, j.s * 6, j.s * 6);
      ctx.fillStyle = rgb(j.hue, 0.55 * a + 0.15);
      ctx.beginPath();
      ctx.ellipse(x, j.y, j.s * pulse, j.s * 0.7, 0, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = rgb(j.hue, 0.35 * a + 0.1);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let k = -2; k <= 2; k++) {
        ctx.moveTo(x + k * j.s * 0.35, j.y);
        ctx.quadraticCurveTo(x + k * j.s * 0.4 + Math.sin(clock * 1.5 + k) * 6, j.y + j.s * 1.4, x + k * j.s * 0.3, j.y + j.s * 2.6);
      }
      ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
    // the sea floor
    ctx.fillStyle = rgb(mix([40, 60, 70], [4, 10, 20], deep));
    ctx.beginPath();
    ctx.moveTo(WX0, WY1);
    for (let x = WX0; x <= WX1; x += 40) ctx.lineTo(x, WY1 - 30 - 20 * Math.sin(x / 120 + 2) - 10 * Math.sin(x / 37));
    ctx.lineTo(WX1, WY1);
    ctx.fill();
  }
  function drawSky(t: number, night: number, clock: number) {
    const k = smooth(0.55, 0.95, t) * (1 - 0.85 * rainK);
    if (k < 0.01) return;
    ctx.globalAlpha = k;
    ctx.globalCompositeOperation = "lighter";
    ctx.drawImage(galaxy, WX0, WY0, WX1 - WX0, (WX1 - WX0) * 0.525);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    if (night > 0.5 && clock > shootAt) {
      shootAt = clock + 4 + R() * 6;
      shoot = { t0: clock, x: WX0 + R() * (WX1 - WX0) * 0.7, y: WY0 + 40 + R() * 160 };
    }
    if (shoot && clock - shoot.t0 < 0.9) {
      const q = (clock - shoot.t0) / 0.9, x = shoot.x + q * 220, y = shoot.y + q * 110;
      const g = ctx.createLinearGradient(x - 90, y - 45, x, y);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(1, `rgba(255,255,255,${0.9 * (1 - q) * k})`);
      ctx.strokeStyle = g;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 90, y - 45);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  }

  function lightRoom(P: Palette) {
    // copy the room's shape, light it, then cut the light back to that shape
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.clearRect(0, 0, mask.width, mask.height);
    mctx.drawImage(room, 0, 0);
    setT(rctx);
    rctx.globalCompositeOperation = "source-atop";
    rctx.fillStyle = `rgba(16,14,32,${(1 - P.amb) * 0.8})`;
    rctx.fillRect(0, 0, SW, SH);
    if (P.amb > 0.3) {
      // a soft oval of daylight below the window, so it never shows as a box
      const r = (WX1 - WX0) * 0.55;
      rctx.save();
      rctx.translate((WX0 + WX1) / 2, WY1 + 40);
      rctx.scale(1, 0.4);
      const g = rctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, rgb(mix(P.skyBot, [255, 255, 255], 0.3), 0.16 * P.amb));
      g.addColorStop(1, rgb(P.skyBot, 0));
      rctx.fillStyle = g;
      rctx.fillRect(-r, -r, r * 2, r * 2);
      rctx.restore();
    }
    rctx.globalCompositeOperation = "lighter";
    if (lampK > 0.01) {
      const [hx, hy] = def.lamp.bulb, [px, py, prx] = def.lamp.pool;
      let g = rctx.createRadialGradient(hx, hy, 0, hx, hy, 680);
      g.addColorStop(0, `rgba(255,160,80,${0.22 * lampK})`);
      g.addColorStop(1, "rgba(255,160,80,0)");
      rctx.fillStyle = g;
      rctx.fillRect(0, 0, SW, SH);
      rctx.save();
      rctx.translate(px, py);
      rctx.scale(1, 0.34);
      g = rctx.createRadialGradient(0, 0, 0, 0, 0, prx);
      g.addColorStop(0, `rgba(255,190,110,${0.32 * lampK})`);
      g.addColorStop(1, "rgba(255,190,110,0)");
      rctx.fillStyle = g;
      rctx.fillRect(-prx, -prx, prx * 2, prx * 2);
      rctx.restore();
      for (const [x, y, r] of def.lamp.glows ?? []) {
        g = rctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
        g.addColorStop(0, `rgba(255,170,90,${0.2 * lampK})`);
        g.addColorStop(1, "rgba(255,170,90,0)");
        rctx.fillStyle = g;
        rctx.fillRect(x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8);
      }
    }
    if (def.fire) {
      const [x, y, r] = def.fire, f = 0.85 + 0.1 * Math.sin(fireClock * 9) + 0.05 * Math.sin(fireClock * 23);
      const g = rctx.createRadialGradient(x, y, 0, x, y, r * 4);
      g.addColorStop(0, `rgba(255,140,60,${0.3 * f})`);
      g.addColorStop(1, "rgba(255,140,60,0)");
      rctx.fillStyle = g;
      rctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
    }
    rctx.setTransform(1, 0, 0, 1, 0, 0);
    rctx.globalCompositeOperation = "destination-in";
    rctx.drawImage(mask, 0, 0);
    rctx.globalCompositeOperation = "source-over";
  }

  return {
    /** t: 0 afternoon, 0.5 sunset, 1 night. lamp and rain are targets the scene eases toward. */
    frame(clock: number, dt: number, s: { t: number; lamp: boolean; rain: boolean; still: boolean }) {
      const e = s.still || first ? 1 : Math.min(1, dt * 2.4);
      first = false;
      lampK += ((s.lamp ? 1 : 0) - lampK) * e;
      rainK += ((s.rain ? 1 : 0) - rainK) * e;
      if (s.still) dt = 0;
      fireClock = clock;
      if (def.sway && !s.still) {
        oy = Math.sin(clock * 2.4) * 1.2 + Math.sin(clock * 5.1) * 0.5;
        ox = Math.sin(clock * 1.3) * 0.6;
      }
      const t = s.t, P = palette(t, rainK), night = smooth(0.45, 1, t);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      setT(ctx);

      // the view, clipped to the glass
      ctx.save();
      ctx.beginPath();
      ctx.rect(WX0, WY0, WX1 - WX0, WY1 - WY0);
      ctx.clip();
      const sky = ctx.createLinearGradient(0, WY0, 0, base + 30);
      sky.addColorStop(0, rgb(P.skyTop));
      sky.addColorStop(0.58, rgb(P.skyMid));
      sky.addColorStop(1, rgb(P.skyBot));
      ctx.fillStyle = sky;
      ctx.fillRect(WX0, WY0, WX1 - WX0, WY1 - WY0);
      const starA = smooth(0.6, 1, t) * (1 - 0.85 * rainK);
      if (starA > 0.01) {
        ctx.fillStyle = "#fff";
        for (const st of stars) {
          ctx.globalAlpha = starA * (0.45 + 0.55 * Math.sin(clock * (1 + st.s) + st.ph) ** 2);
          ctx.fillRect(st.x, st.y, st.s, st.s);
        }
        ctx.globalAlpha = 1;
      }
      const moonA = smooth(0.62, 0.95, t) * (1 - 0.55 * rainK);
      if (moonA > 0.01) {
        const mx = v.moonX, my = WY0 + 110;
        const g = ctx.createRadialGradient(mx, my, 0, mx, my, 110);
        g.addColorStop(0, `rgba(230,232,255,${0.3 * moonA})`);
        g.addColorStop(1, "rgba(230,232,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(mx - 110, my - 110, 220, 220);
        ctx.fillStyle = `rgba(246,240,224,${moonA})`;
        ctx.beginPath();
        ctx.arc(mx, my, 19, 0, 7);
        ctx.fill();
        ctx.fillStyle = rgb(P.skyTop, 0.92 * moonA);
        ctx.beginPath();
        ctx.arc(mx + 9, my - 6, 17, 0, 7);
        ctx.fill();
      }
      const sunA = Math.exp(-(((t - 0.46) / 0.17) ** 2)) * (1 - 0.6 * rainK);
      if (sunA > 0.01) {
        const g = ctx.createRadialGradient(v.sunX, base - 110, 0, v.sunX, base - 110, 520);
        g.addColorStop(0, `rgba(255,196,120,${0.75 * sunA})`);
        g.addColorStop(0.3, `rgba(255,150,110,${0.3 * sunA})`);
        g.addColorStop(1, "rgba(255,150,110,0)");
        ctx.fillStyle = g;
        ctx.fillRect(v.sunX - 520, base - 630, 1040, 1040);
      }
      // clouds: white shapes, recoloured in one pass
      cctx.setTransform(0.5, 0, 0, 0.5, 20, 0);
      cctx.clearRect(-40, 0, 1800, 600);
      for (const c of clouds) {
        c.x += c.v * dt;
        if (c.x > 1700) c.x = -620;
        cctx.drawImage(c.s, c.x, c.y - WY0 + 70, 560 * c.k, 180 * c.k);
      }
      cctx.setTransform(1, 0, 0, 1, 0, 0);
      cctx.globalCompositeOperation = "source-in";
      const cg = cctx.createLinearGradient(0, 0, 0, 300);
      cg.addColorStop(0, rgb(mix(P.cloud, P.skyTop, 0.35)));
      cg.addColorStop(1, rgb(mix(P.cloud, P.skyBot, 0.45)));
      cctx.fillStyle = cg;
      cctx.fillRect(0, 0, 840, 300);
      cctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 0.6 + 0.4 * rainK;
      ctx.drawImage(cloudLayer, -40, WY0 - 70, 1680, 600);
      ctx.globalAlpha = 1;

      if (city) {
        drawLayer(FAR, P.far, P, t, night, clock);
        haze(P, base - 350, base + 50, 0.5 + 0.25 * rainK);
        drawTower(P, night, clock);
        drawLayer(MID, P.mid, P, t, night, clock);
        haze(P, base - 250, base + 70, 0.32 + 0.2 * rainK);
        drawTrain(P, night, clock);
        drawLayer(NEAR, P.near, P, t, night, clock);
        haze(P, base - 130, base + 110, 0.18 + 0.15 * rainK);
      } else if (v.kind === "forest") drawForest(P, t);
      else if (v.kind === "mountains") drawMountains(P, t, night, clock, !!v.moving, !!v.aurora);
      else if (v.kind === "garden") drawGarden(P, t, night, clock, dt);
      else if (v.kind === "ocean") drawOcean(t, night, clock, dt);
      else drawSky(t, night, clock);

      // bloom: shrink what's behind the glass and add it back softly, so lights glow
      const bloom = 0.15 + 0.55 * night;
      const bx = WX0 * S, by = WY0 * S, bw = (WX1 - WX0) * S, bh = (WY1 - WY0) * S;
      gA.clearRect(0, 0, glowA.width, glowA.height);
      gA.drawImage(canvas, bx, by, bw, bh, 0, 0, bw / 6, bh / 6);
      gB.clearRect(0, 0, glowB.width, glowB.height);
      gB.drawImage(glowA, 0, 0, bw / 6, bh / 6, 0, 0, bw / 14, bh / 14);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.35 * bloom;
      ctx.drawImage(glowA, 0, 0, bw / 6, bh / 6, bx, by, bw, bh);
      ctx.globalAlpha = 0.5 * bloom;
      ctx.drawImage(glowB, 0, 0, bw / 14, bh / 14, bx, by, bw, bh);
      ctx.restore();

      // snow falling softly past the glass
      if (def.snow === "fall") {
        ctx.fillStyle = "rgba(244,246,255,.85)";
        ctx.beginPath();
        for (const d of drops) {
          d.y += (24 + d.z * 50) * dt;
          d.x += Math.sin(clock * 0.7 + d.z * 9) * 10 * dt;
          if (d.y > WY1) {
            d.y = WY0 - 10;
            d.x = WX0 + R() * (WX1 - WX0);
          }
          const r = 0.8 + d.z * 2;
          ctx.moveTo(d.x + r, d.y);
          ctx.arc(d.x, d.y, r, 0, 7);
        }
        ctx.fill();
      }
      // snow streaking past a moving train
      if (def.snow === "streak") {
        ctx.fillStyle = "rgba(240,244,255,.8)";
        for (const d of drops) {
          d.x -= (300 + d.z * 900) * dt;
          d.y += 40 * dt;
          if (d.x < WX0 - 40) {
            d.x = WX1 + R() * 200;
            d.y = WY0 + R() * (WY1 - WY0);
          }
          ctx.globalAlpha = 0.3 + d.z * 0.5;
          ctx.fillRect(d.x, d.y, 6 + d.z * 26, 1 + d.z * 1.2);
        }
        ctx.globalAlpha = 1;
      }
      // falling rain, then beads and runs on the glass
      if (rainK > 0.02) {
        ctx.lineCap = "round";
        for (let pass = 0; pass < 2; pass++) {
          ctx.strokeStyle = pass ? `rgba(220,230,250,${0.3 * rainK})` : `rgba(200,212,236,${0.16 * rainK})`;
          ctx.lineWidth = pass ? 1.3 : 0.9;
          ctx.beginPath();
          for (const d of drops) {
            if (d.z > 0.6 !== !!pass) continue;
            d.y += d.v * dt;
            d.x -= d.v * dt * 0.16;
            if (d.y > WY1) {
              d.y = WY0 - 40 - R() * 100;
              d.x = WX0 + R() * (WX1 - WX0 + 200);
            }
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(d.x + d.len * 0.16, d.y - d.len);
          }
          ctx.stroke();
        }
        const warm = mix([255, 255, 255], [255, 214, 170], night);
        ctx.fillStyle = `rgba(255,255,255,${0.07 * rainK})`;
        ctx.beginPath();
        for (const b of beads) {
          ctx.moveTo(b.x + b.r, b.y);
          ctx.arc(b.x, b.y, b.r, 0, 7);
        }
        ctx.fill();
        ctx.fillStyle = `rgba(0,0,10,${0.18 * rainK})`;
        ctx.beginPath();
        for (const b of beads) {
          ctx.moveTo(b.x + b.r, b.y + b.r * 0.2);
          ctx.arc(b.x, b.y + b.r * 0.2, b.r, 0.2, 2.9);
        }
        ctx.fill();
        ctx.fillStyle = rgb(warm, 0.55 * rainK);
        ctx.beginPath();
        for (const b of beads) {
          const r = Math.max(0.5, b.r * 0.35);
          ctx.moveTo(b.x - b.r * 0.3 + r, b.y - b.r * 0.35);
          ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.35, r, 0, 7);
        }
        ctx.fill();
        for (const sl of sliders) {
          sl.y += sl.v * dt * (0.4 + Math.abs(Math.sin(clock * 1.7 + sl.x)));
          if (sl.y > WY1 + 10) {
            sl.y = WY0 - 20;
            sl.x = WX0 + R() * (WX1 - WX0);
          }
          const g = ctx.createLinearGradient(0, sl.y - 90, 0, sl.y);
          g.addColorStop(0, "rgba(220,230,255,0)");
          g.addColorStop(1, `rgba(220,230,255,${0.28 * rainK})`);
          ctx.strokeStyle = g;
          ctx.lineWidth = sl.r * 0.8;
          ctx.beginPath();
          ctx.moveTo(sl.x, sl.y - 90);
          ctx.lineTo(sl.x, sl.y);
          ctx.stroke();
          ctx.fillStyle = rgb(warm, 0.6 * rainK);
          ctx.beginPath();
          ctx.arc(sl.x, sl.y, sl.r, 0, 7);
          ctx.fill();
        }
      }
      // the lamp faintly reflected in the glass at night
      if (lampK > 0.01 && night > 0.05) {
        const [hx, hy] = def.lamp.bulb;
        const g = ctx.createRadialGradient(hx, hy - 60, 0, hx, hy - 60, 170);
        g.addColorStop(0, `rgba(255,190,120,${0.2 * lampK * night})`);
        g.addColorStop(1, "rgba(255,190,120,0)");
        ctx.globalCompositeOperation = "screen";
        ctx.fillStyle = g;
        ctx.fillRect(hx - 170, hy - 230, 340, 340);
        ctx.globalCompositeOperation = "source-over";
      }
      ctx.restore();

      // the room, lit by the lamp and the sky
      rctx.setTransform(1, 0, 0, 1, 0, 0);
      rctx.clearRect(0, 0, room.width, room.height);
      setT(rctx);
      def.draw(rctx, { clock, lampK });
      lightRoom(P);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(room, 0, 0);
      setT(ctx);

      // bulb glow, steam, sleepy z's
      ctx.globalCompositeOperation = "lighter";
      if (lampK > 0.01) {
        for (const [x, y, r] of [[...def.lamp.bulb, 120], ...(def.lamp.glows ?? [])]) {
          const g = ctx.createRadialGradient(x, y, 0, x, y, r);
          g.addColorStop(0, `rgba(255,214,150,${0.35 * lampK})`);
          g.addColorStop(1, "rgba(255,214,150,0)");
          ctx.fillStyle = g;
          ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
      }
      if (def.fireflies) {
        const [x0, y0, x1, y1] = def.fireflies, n = Math.round(14 + 50 * night);
        for (let i = 0; i < n; i++) {
          const f = flies[i];
          if (dt > 0) {
            f.x += Math.cos(clock * f.sp + f.ph) * 0.0006;
            f.y += Math.sin(clock * f.sp * 1.3 + f.ph) * 0.0005;
          }
          const blink = dt > 0 ? Math.max(0, Math.sin(clock * (0.8 + f.k) + f.ph)) : 0.7;
          const x = x0 + (((f.x % 1) + 1) % 1) * (x1 - x0), y = y0 + (((f.y % 1) + 1) % 1) * (y1 - y0), r = 7 + f.k * 5;
          const g = ctx.createRadialGradient(x, y, 0, x, y, r);
          g.addColorStop(0, `rgba(220,255,130,${0.7 * blink})`);
          g.addColorStop(1, "rgba(220,255,130,0)");
          ctx.fillStyle = g;
          ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
      }
      ctx.globalCompositeOperation = "screen";
      if (def.steam) {
        if (dt > 0 && R() < 5 * dt) steam.push({ x: def.steam[0] + (R() - 0.5) * 30, y: def.steam[1], age: 0, life: 3 + R() * 2, ph: R() * 6 });
        for (let i = steam.length - 1; i >= 0; i--) {
          const p = steam[i];
          p.age += dt;
          if (p.age > p.life) {
            steam.splice(i, 1);
            continue;
          }
          const k = p.age / p.life, x = p.x + Math.sin(clock * 1.4 + p.ph) * 10 * k, y = p.y - p.age * 34, r = 8 + k * 30;
          const g = ctx.createRadialGradient(x, y, 0, x, y, r);
          g.addColorStop(0, `rgba(236,236,242,${0.16 * Math.sin(Math.PI * k)})`);
          g.addColorStop(1, "rgba(236,236,242,0)");
          ctx.fillStyle = g;
          ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
      }
      ctx.globalCompositeOperation = "source-over";
      if (def.zzz) {
        if (dt > 0 && R() < 0.12 * dt) zs.push({ x: def.zzz[0], y: def.zzz[1], age: 0 });
        ctx.font = "20px Georgia, serif";
        ctx.textAlign = "center";
        for (let i = zs.length - 1; i >= 0; i--) {
          const z = zs[i];
          z.age += dt;
          if (z.age > 2.6) {
            zs.splice(i, 1);
            continue;
          }
          ctx.fillStyle = `rgba(244,233,216,${0.8 * Math.sin((Math.PI * z.age) / 2.6)})`;
          ctx.fillText("z", z.x - z.age * 14 + Math.sin(z.age * 3) * 4, z.y - z.age * 26);
        }
      }

      // film grain and vignette, so it reads as a painting rather than flat shapes
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = "soft-light";
      ctx.globalAlpha = 0.5;
      const gx = (clock * 997) % 160, gy = (clock * 613) % 160;
      ctx.translate(-gx, -gy);
      ctx.fillStyle = grainPat;
      ctx.fillRect(gx, gy, canvas.width, canvas.height);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      setT(ctx);
      const vg = ctx.createRadialGradient(SW / 2, SH * 0.45, SH * 0.35, SW / 2, SH * 0.5, SW * 0.72);
      vg.addColorStop(0, "rgba(0,0,0,0)");
      vg.addColorStop(1, "rgba(0,0,0,.42)");
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, SW, SH);
    },
  };
}
