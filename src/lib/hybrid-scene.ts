// Image-backed rooms: the photograph supplies the detail; Canvas supplies the life.
// All artwork, masks, effects and hotspots share the existing 1600 × 900 scene space.
import { SH, SW } from "./code-scene.ts";

type Point = readonly [number, number];
type Ellipse = readonly [x: number, y: number, rx: number, ry: number, angle?: number];
type FrameState = { t: number; lamp: boolean; rain: boolean; still: boolean };
type Atmosphere = "leaves" | "snow" | "train" | "fireflies" | "stars" | "aurora" | "ocean";

export type HybridRoomDef = {
  src: string;
  /** Normalized polygons of visible glass, traced around the furniture. */
  glass: readonly (readonly Point[])[];
  /** Multiplicative shadows remove the baked-in amber light when the lamp is off. */
  lamp: { pool: Ellipse; shade: Ellipse; reflection?: Ellipse };
  steam?: Point;
  beacon?: Point;
  /** Four normalized control points of a cubic curve following the railway. */
  rail?: readonly [Point, Point, Point, Point];
  atmosphere?: Atmosphere;
  /** Highlights on the existing artwork, in normalized coordinates. */
  lights?: readonly Point[];
  fire?: Ellipse;
  glow?: Ellipse;
  /** Additional room lights that respond to the same lamp switch. */
  extraShades?: readonly Ellipse[];
  /** Open-air and underwater scenes do not have droplet-covered glass. */
  openAir?: boolean;
};

export const HYBRID_ROOMS = {
  tokyo: {
    src: "/rooms/tokyo.webp",
    glass: [
      [[.028, 0], [.202, 0], [.202, .382], [.187, .405], [.173, .459], [.139, .504], [.101, .539], [.101, .565], [.028, .563]],
      [[.259, 0], [.749, 0], [.749, .724], [.704, .724], [.696, .765], [.294, .765], [.291, .67], [.279, .645], [.274, .603], [.259, .603], [.259, .549], [.273, .509], [.269, .478], [.259, .464]],
      [[.778, 0], [1, 0], [1, .563], [.967, .576], [.943, .624], [.948, .666], [.919, .765], [.778, .765]],
    ],
    lamp: {
      pool: [.173, .838, .33, .32, -.065],
      shade: [.232, .519, .044, .026, -.39],
      reflection: [.155, .56, .14, .22],
    },
    steam: [.728, .746],
    beacon: [.714, .273],
    rail: [[.83, .765], [.95, .697], [.932, .611], [.993, .548]],
  },
  newyork: {
    src: "/rooms/newyork.webp",
    glass: [
      [[.18, 0], [.222, 0], [.221, .132], [.144, .132], [.153, .077], [.176, .054]],
      [[.16, .158], [.218, .158], [.218, .19], [.19, .218], [.16, .283], [.158, .203]],
      [[.086, .317], [.124, .297], [.152, .265], [.172, .297], [.125, .371], [.086, .406]],
      [[.135, .385], [.203, .3], [.2, .409], [.133, .411]],
      [[.125, .439], [.204, .439], [.219, .505], [.183, .537], [.173, .58], [.15, .56]],
      [[.13, .48], [.155, .577], [.155, .68], [.13, .68]],
      [[.303, 0], [.769, 0], [.769, .689], [.322, .689], [.322, .679], [.303, .674], [.303, .401], [.326, .379], [.316, .345], [.303, .31]],
      [[.798, .058], [.944, .058], [.944, .583], [.909, .586], [.881, .601], [.857, .616], [.828, .608], [.806, .623], [.798, .675]],
      [[.799, 0], [.943, 0], [.943, .034], [.799, .034]],
      [[.955, .055], [1, .055], [1, .38], [.955, .38]],
      [[.955, .401], [1, .401], [1, .583], [.955, .58]],
    ],
    lamp: {
      pool: [.22, .846, .35, .33, -.02],
      shade: [.264, .394, .064, .029, -.3],
      reflection: [.331, .5, .15, .22],
    },
    steam: [.64, .718],
    beacon: [.878, .084],
    lights: [[.422, .466], [.422, .512], [.484, .663], [.569, .669], [.64, .59], [.752, .583], [.877, .4]],
  },
  kyoto: {
    src: "/rooms/kyoto.webp",
    glass: [
      [[.247, .084], [.765, .084], [.765, .807], [.658, .778], [.645, .765], [.595, .76], [.428, .76], [.426, .65], [.401, .66], [.382, .66], [.37, .645], [.367, .76], [.352, .76], [.35, .659], [.298, .656], [.296, .76], [.247, .76]],
    ],
    lamp: {
      pool: [.326, .843, .25, .24],
      shade: [.327, .73, .022, .062],
    },
    steam: [.62, .761],
    atmosphere: "leaves",
    lights: [[.533, .539], [.711, .57], [.491, .675]],
    openAir: true,
  },
  alps: {
    src: "/rooms/alps.webp",
    glass: [
      [[.19, .08], [.27, .012], [.27, .681], [.212, .68], [.179, .451], [.188, .32], [.197, .25]],
      [[.303, 0], [.812, 0], [.812, .692], [.303, .692]],
      [[.849, .02], [.923, .076], [.944, .29], [.898, .3], [.868, .33], [.85, .425]],
      [[.85, .45], [.867, .45], [.873, .504], [.849, .516]],
    ],
    lamp: {
      pool: [.884, .76, .28, .47],
      shade: [.916, .377, .059, .064],
    },
    steam: [.732, .72],
    atmosphere: "snow",
    fire: [.08, .57, .10, .16],
    lights: [[.412, .627], [.49, .627], [.58, .586], [.682, .535]],
  },
  iceland: {
    src: "/rooms/iceland.webp",
    glass: [
      [[.151, .081], [.948, .007], [.948, .211], [.903, .22], [.875, .25], [.873, .32], [.885, .363], [.857, .397], [.841, .451], [.846, .716], [.151, .7]],
    ],
    lamp: {
      pool: [.91, .855, .33, .38],
      shade: [.917, .594, .039, .128],
      reflection: [.86, .71, .12, .11],
    },
    steam: [.739, .727],
    atmosphere: "aurora",
    glow: [.43, .22, .50, .29, .1],
    fire: [.091, .57, .048, .093],
  },
  greenhouse: {
    src: "/rooms/greenhouse.webp",
    glass: [
      [[.222, .007], [.323, 0], [.28, .122], [.266, .184], [.205, .136]],
      [[.336, 0], [.447, 0], [.449, .036], [.375, .061], [.295, .14]],
      [[.466, 0], [.567, 0], [.588, .046], [.465, .036]],
      [[.584, 0], [.673, 0], [.72, .103], [.665, .145], [.6, .056]],
      [[.698, 0], [.804, 0], [.846, .065], [.781, .142], [.736, .12]],
      [[.318, .153], [.372, .086], [.377, .188], [.317, .19]],
      [[.387, .076], [.44, .054], [.443, .19], [.391, .19]],
      [[.468, .054], [.513, .055], [.514, .19], [.467, .19]],
      [[.531, .057], [.585, .082], [.588, .19], [.531, .19]],
      [[.607, .099], [.665, .184], [.607, .187]],
      [[.316, .216], [.674, .216], [.674, .659], [.365, .659], [.36, .623], [.35, .596], [.334, .618], [.316, .623]],
      [[.253, .245], [.306, .291], [.308, .385], [.255, .359]],
      [[.255, .37], [.308, .4], [.308, .486], [.257, .48]],
      [[.255, .495], [.308, .501], [.308, .608], [.267, .606]],
      [[.688, .29], [.73, .236], [.73, .365], [.688, .397]],
      [[.688, .409], [.73, .379], [.73, .474], [.688, .493]],
      [[.688, .507], [.73, .49], [.73, .61], [.688, .633]],
    ],
    lamp: {
      pool: [.775, .76, .31, .31],
      shade: [.791, .6, .047, .068],
    },
    steam: [.65, .701],
    atmosphere: "fireflies",
    openAir: true,
  },
  train: {
    src: "/rooms/train.webp",
    glass: [
      [[.237, .07], [.779, .07], [.808, .087], [.835, .183], [.842, .568], [.823, .622], [.57, .643], [.555, .607], [.547, .563], [.53, .526], [.471, .526], [.455, .563], [.443, .62], [.439, .642], [.202, .64], [.176, .626], [.161, .591], [.165, .2], [.2, .099]],
    ],
    lamp: {
      pool: [.5, .82, .26, .22],
      shade: [.5, .585, .053, .046],
    },
    extraShades: [[.059, .151, .037, .056], [.945, .152, .038, .057]],
    steam: [.599, .753],
    atmosphere: "train",
  },
  observatory: {
    src: "/rooms/observatory.webp",
    glass: [
      [[.352, 0], [.695, 0], [.745, .035], [.804, .125], [.854, .23], [.873, .311], [.823, .279], [.78, .236], [.767, .238], [.763, .268], [.789, .315], [.842, .376], [.862, .411], [.84, .452], [.815, .7], [.239, .696], [.235, .56], [.218, .48], [.195, .445], [.184, .405], [.201, .29], [.242, .163], [.284, .081]],
      [[.882, .437], [.895, .455], [.912, .57], [.908, .69], [.891, .699], [.862, .696], [.852, .538], [.86, .476]],
    ],
    lamp: {
      pool: [.102, .78, .34, .39],
      shade: [.078, .391, .072, .09],
    },
    steam: [.75, .709],
    atmosphere: "stars",
    openAir: true,
  },
  deepsea: {
    src: "/rooms/deepsea.webp",
    glass: [
      [[.146, .007], [.227, .002], [.266, .018], [.268, .102], [.246, .216], [.226, .351], [.219, .515], [.224, .648], [.19, .663], [.12, .661], [.081, .624], [.089, .548], [.13, .54], [.177, .519], [.196, .481], [.185, .456], [.155, .437], [.133, .411], [.112, .383], [.101, .39], [.097, .43], [.053, .485], [.037, .466], [.033, .36], [.071, .29], [.081, .143]],
      [[.331, .052], [.706, .075], [.73, .1], [.75, .219], [.77, .38], [.775, .556], [.761, .633], [.736, .663], [.295, .659], [.263, .614], [.251, .524], [.26, .338], [.286, .158]],
      [[.817, .07], [.94, .007], [.959, .054], [.964, .434], [.909, .464], [.903, .523], [.871, .553], [.853, .532], [.817, .545], [.802, .455], [.79, .27], [.781, .15]],
    ],
    lamp: {
      pool: [.132, .822, .29, .34],
      shade: [.148, .508, .053, .023, -.31],
      reflection: [.19, .56, .1, .13],
    },
    steam: [.166, .793],
    atmosphere: "ocean",
    glow: [.53, .22, .32, .48, -.2],
    openAir: true,
  },
} satisfies Record<string, HybridRoomDef>;

export type HybridRoomId = keyof typeof HYBRID_ROOMS;

const assets = new Map<string, Promise<HTMLImageElement>>();
/** One decoded image can be shared by the room and the gallery's still preview. */
export function loadHybridArtwork(src: string): Promise<HTMLImageElement> {
  const existing = assets.get(src);
  if (existing) return existing;
  const pending = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load room artwork: ${src}`));
    image.src = src;
  });
  assets.set(src, pending);
  void pending.catch(() => assets.delete(src));
  return pending;
}

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };

/** Day/sunset/night are matched grades of the same composition, not different images. */
export function skyBlend(t: number): { from: number; to: number; amount: number } {
  if (t <= .5) return { from: 0, to: 1, amount: smooth((t - .08) / .42) };
  return { from: 1, to: 2, amount: smooth((t - .5) / .42) };
}

export function railPoint(rail: NonNullable<HybridRoomDef["rail"]>, t: number): Point {
  const u = clamp(t), v = 1 - u;
  const axis = (i: 0 | 1) => v ** 3 * rail[0][i] + 3 * v * v * u * rail[1][i] + 3 * v * u * u * rail[2][i] + u ** 3 * rail[3][i];
  return [axis(0), axis(1)];
}

type Motion = { elapsed: number; lamp: number; rain: number; first: boolean };
/** Effects advance only while motion is allowed; controls still work on a frozen frame. */
export function advanceHybridMotion(m: Motion, dt: number, s: Pick<FrameState, "lamp" | "rain" | "still">): Motion {
  const step = Math.min(.1, Math.max(0, dt));
  const easing = m.first || s.still ? 1 : Math.min(1, step * 4);
  return {
    elapsed: m.elapsed + (s.still ? 0 : step),
    lamp: m.lamp + (Number(s.lamp) - m.lamp) * easing,
    rain: m.rain + (Number(s.rain) - m.rain) * easing,
    first: false,
  };
}

function pathFor(polygons: HybridRoomDef["glass"]) {
  const path = new Path2D();
  for (const points of polygons) {
    points.forEach(([x, y], i) => i === 0 ? path.moveTo(x * SW, y * SH) : path.lineTo(x * SW, y * SH));
    path.closePath();
  }
  return path;
}

function surface(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(w / SW, 0, 0, h / SH, 0, 0);
  return { canvas, ctx };
}

function ellipseGradient(ctx: CanvasRenderingContext2D, e: Ellipse, stops: readonly [number, string][]) {
  const [x, y, rx, ry, angle = 0] = e;
  ctx.save();
  ctx.translate(x * SW, y * SH);
  ctx.rotate(angle);
  ctx.scale(rx * SW, ry * SH);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function seeded(seed: number) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}

export function createHybridScene(canvas: HTMLCanvasElement, def: HybridRoomDef, image: HTMLImageElement) {
  const ctx = canvas.getContext("2d")!;
  const w = Math.min(SW, canvas.width), h = Math.round(w * SH / SW);
  const glass = pathFor(def.glass);
  const interior = new Path2D();
  interior.rect(0, 0, SW, SH);
  interior.addPath(glass);

  // Cache the three expensive full-image grades at scene resolution (smaller for thumbnails).
  // No per-frame pixel readback, shader compilation or photo regeneration.
  const keys = [
    { room: "brightness(1.08) saturate(.9)", outside: "brightness(1.36) contrast(.87) saturate(.68)", wash: "rgba(188,220,246,.10)" },
    { room: "none", outside: "none", wash: "transparent" },
    { room: "brightness(.73) saturate(.85)", outside: "brightness(.52) contrast(1.18) saturate(1.05)", wash: "rgba(18,38,89,.10)" },
  ].map((grade) => {
    const layer = surface(w, h);
    const c = layer.ctx;
    c.filter = grade.room;
    c.drawImage(image, 0, 0, SW, SH);
    c.save();
    c.clip(glass);
    c.filter = grade.outside;
    c.drawImage(image, 0, 0, SW, SH);
    c.filter = "none";
    c.fillStyle = grade.wash;
    c.fillRect(0, 0, SW, SH);
    c.restore();
    return layer.canvas;
  });

  const shadow = surface(w, h);
  shadow.ctx.save();
  shadow.ctx.clip(interior, "evenodd");
  ellipseGradient(shadow.ctx, def.lamp.pool, [[0, "rgba(76,104,151,.90)"], [.38, "rgba(101,125,160,.82)"], [.72, "rgba(141,158,184,.45)"], [1, "rgba(180,195,215,0)"]]);
  ellipseGradient(shadow.ctx, def.lamp.shade, [[0, "rgba(25,32,43,.98)"], [.78, "rgba(33,42,55,.96)"], [1, "rgba(62,72,91,.05)"]]);
  for (const shade of def.extraShades ?? []) {
    ellipseGradient(shadow.ctx, shade, [[0, "rgba(25,32,43,.98)"], [.72, "rgba(33,42,55,.9)"], [1, "rgba(62,72,91,0)"]]);
  }
  shadow.ctx.restore();
  if (def.lamp.reflection) {
    shadow.ctx.save();
    shadow.ctx.clip(glass);
    ellipseGradient(shadow.ctx, def.lamp.reflection, [[0, "rgba(102,131,174,.27)"], [1, "rgba(119,145,190,0)"]]);
    shadow.ctx.restore();
  }

  const base = surface(w, h);
  let previousT = -1;
  const updateBase = (t: number) => {
    if (t === previousT) return;
    previousT = t;
    const { from, to, amount } = skyBlend(t);
    base.ctx.globalAlpha = 1;
    base.ctx.drawImage(keys[from], 0, 0, SW, SH);
    if (amount > 0) {
      base.ctx.globalAlpha = amount;
      base.ctx.drawImage(keys[to], 0, 0, SW, SH);
      base.ctx.globalAlpha = 1;
    }
  };

  const rand = seeded(281);
  const drops = Array.from({ length: 136 }, () => ({ x: rand(), y: rand(), speed: .10 + rand() * .25, length: 10 + rand() * 38, alpha: .08 + rand() * .23, width: .5 + rand() * .75 }));
  const beads = Array.from({ length: 118 }, () => ({ x: rand() * SW, y: rand() * SH * .77, r: .6 + rand() * 1.2 }));
  const motes = Array.from({ length: 82 }, () => ({ x: rand(), y: rand(), speed: .015 + rand() * .045, phase: rand() * Math.PI * 2, size: .5 + rand() * 2.5 }));
  let motion: Motion = { elapsed: 0, lamp: 1, rain: 0, first: true };

  function weather() {
    const { rain, elapsed } = motion;
    // The Alpine "Weather outside" hotspot intensifies snow instead of adding
    // a conflicting layer of liquid rain to the frozen landscape.
    if (rain < .005 || def.atmosphere === "snow") return;
    ctx.save();
    ctx.clip(glass);
    ctx.fillStyle = `rgba(24,38,58,${rain * .065})`;
    ctx.fillRect(0, 0, SW, SH);
    for (const d of drops) {
      const y = ((d.y + elapsed * d.speed) % 1) * SH;
      const x = ((d.x + elapsed * d.speed * .018) % 1) * SW;
      const g = ctx.createLinearGradient(x, y - d.length, x + d.length * .08, y);
      g.addColorStop(0, "rgba(211,232,255,0)");
      g.addColorStop(1, `rgba(218,235,255,${d.alpha * rain})`);
      ctx.strokeStyle = g;
      ctx.lineWidth = d.width;
      ctx.beginPath();
      ctx.moveTo(x, y - d.length);
      ctx.lineTo(x + d.length * .08, y);
      ctx.stroke();
    }
    for (const b of def.openAir ? [] : beads) {
      ctx.fillStyle = `rgba(12,22,37,${.22 * rain})`;
      ctx.beginPath(); ctx.ellipse(b.x, b.y, b.r, b.r * 1.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(225,240,255,${.31 * rain})`;
      ctx.beginPath(); ctx.ellipse(b.x - b.r * .25, b.y - b.r * .6, b.r * .48, b.r * .52, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function steam() {
    if (!def.steam) return;
    const [sx, sy] = def.steam;
    const { elapsed } = motion;
    const x = sx * SW, y = sy * SH;
    ctx.save();
    ctx.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      const age = (elapsed * .15 + i / 3) % 1;
      const fade = Math.sin(age * Math.PI) * .13;
      const top = y - 25 - age * 80;
      const sway = Math.sin(elapsed * .9 + i * 2) * 10;
      const g = ctx.createLinearGradient(x, y, x, top);
      g.addColorStop(0, `rgba(238,235,225,${fade * .12})`);
      g.addColorStop(.4, `rgba(238,235,225,${fade})`);
      g.addColorStop(1, "rgba(238,235,225,0)");
      ctx.strokeStyle = g;
      ctx.lineWidth = 2.5 + age * 4;
      ctx.shadowColor = "rgba(240,235,225,.15)";
      ctx.shadowBlur = 5;
      ctx.beginPath();
      ctx.moveTo(x + i * 4 - 4, y - age * 25);
      ctx.bezierCurveTo(x - 18 + sway, y - 35, x + 22 + sway, top + 20, x + sway, top);
      ctx.stroke();
    }
    ctx.restore();
  }

  function cityLights(t: number) {
    const { elapsed } = motion;
    const night = .36 + .64 * clamp(t);
    ctx.save();
    ctx.clip(glass);
    ctx.globalCompositeOperation = "screen";
    if (def.beacon) {
      const pulse = .19 + (.5 + .5 * Math.sin(elapsed * 1.9)) ** 4 * .55;
      ellipseGradient(ctx, [...def.beacon, .004, .007], [[0, `rgba(255,120,94,${pulse * night})`], [1, "rgba(255,120,94,0)"]]);
    }
    for (const [i, light] of (def.lights ?? []).entries()) {
      const shimmer = .2 + .2 * Math.sin(elapsed * (1.1 + i * .17) + i * 2.7);
      ellipseGradient(ctx, [...light, .008, .013], [[0, `rgba(255,207,135,${shimmer * night})`], [1, "rgba(255,180,100,0)"]]);
    }
    if (def.rail) {
      const phase = (elapsed % 18) / 18;
      // A restrained light sweep follows the rail's actual perspective rather than a flat sprite.
      if (phase < .58) {
        const p = phase / .58;
        for (let i = 0; i < 6; i++) {
          const u = p - i * .032;
          if (u < 0 || u > 1) continue;
          const [x, y] = railPoint(def.rail, u);
          const opacity = Math.sin(u * Math.PI) * night * (i === 0 ? .82 : .42);
          const r = .006 - u * .0025;
          ellipseGradient(ctx, [x, y, r, r * 1.7], [[0, `rgba(255,222,169,${opacity})`], [.42, `rgba(255,175,100,${opacity * .5})`], [1, "rgba(255,180,100,0)"]]);
        }
      }
    }
    ctx.restore();
  }

  // Scene-specific motion remains on the existing artwork rather than replacing the
  // composition with sprites. All outdoor particles are clipped to each traced opening.
  function atmosphere(t: number) {
    if (!def.atmosphere && !def.fire) return;
    const { elapsed } = motion;
    const night = .35 + .65 * clamp(t);
    const wrap = (v: number) => ((v % 1) + 1) % 1;
    ctx.save();
    ctx.clip(glass);
    switch (def.atmosphere) {
      case "leaves":
        for (const m of motes.slice(0, 22)) {
          const x = wrap(m.x + elapsed * m.speed * .17 + Math.sin(elapsed * .7 + m.phase) * .024) * SW;
          const y = wrap(m.y + elapsed * m.speed * .56) * SH;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(m.phase + elapsed * .55);
          const color = m.phase > Math.PI ? "203,102,38" : "152,54,22";
          ctx.fillStyle = `rgba(${color},${.72 * night})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, m.size * 1.55, m.size * .65, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        break;
      case "snow":
      case "train": {
        const moving = def.atmosphere === "train";
        for (const m of motes) {
          const storm = moving ? 0 : motion.rain;
          const x = wrap(m.x - elapsed * m.speed * (moving ? 4 : .16 + storm * .23) + Math.sin(elapsed * .6 + m.phase) * .012) * SW;
          const y = wrap(m.y + elapsed * m.speed * (moving ? .25 : .55)) * SH;
          ctx.fillStyle = `rgba(223,238,255,${moving ? .16 : .22 + m.size * .08 + storm * .2})`;
          ctx.beginPath();
          ctx.ellipse(x, y, moving ? m.size * 3.2 : m.size * .8, m.size * .68, moving ? -.14 : 0, 0, Math.PI * 2);
          ctx.fill();
        }
        if (moving) {
          ctx.globalCompositeOperation = "screen";
          for (const m of motes.slice(0, 6)) {
            const x = wrap(m.x - elapsed * .04);
            const y = .43 + m.y * .12;
            ellipseGradient(ctx, [x, y, .014, .005], [[0, `rgba(255,204,135,${.21 * night})`], [1, "rgba(255,180,100,0)"]]);
          }
        }
        break;
      }
      case "fireflies":
        ctx.globalCompositeOperation = "screen";
        for (const m of motes.slice(0, 38)) {
          const x = wrap(m.x + Math.sin(elapsed * .2 + m.phase) * .035);
          const y = wrap(.22 + m.y * .59 + Math.cos(elapsed * .3 + m.phase) * .025);
          const a = Math.max(0, Math.sin(elapsed * .7 + m.phase)) ** 2 * night;
          ellipseGradient(ctx, [x, y, .005 + m.size * .001, .011 + m.size * .002], [[0, `rgba(219,250,143,${a * .85})`], [.28, `rgba(164,206,80,${a * .25})`], [1, "rgba(151,224,87,0)"]]);
        }
        break;
      case "stars":
        ctx.globalCompositeOperation = "screen";
        for (const m of motes) {
          const a = (.16 + .34 * (.5 + .5 * Math.sin(elapsed * .8 + m.phase)) ** 2) * night;
          ctx.fillStyle = `rgba(210,229,255,${a})`;
          ctx.beginPath();
          ctx.arc(m.x * SW, m.y * SH * .7, m.size * .46, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      case "aurora":
      case "ocean": {
        ctx.globalCompositeOperation = "screen";
        const e = def.glow;
        if (e) {
          const [x, y, rx, ry, angle] = e;
          const a = (.07 + .065 * Math.sin(elapsed * .23)) * night;
          ellipseGradient(ctx, [x + Math.sin(elapsed * .13) * .035, y, rx, ry, angle], [[0, `rgba(78,217,185,${a})`], [.5, `rgba(65,170,205,${a * .45})`], [1, "rgba(41,160,210,0)"]]);
        }
        if (def.atmosphere === "ocean") {
          for (const m of motes) {
            const x = wrap(m.x + elapsed * m.speed * .12 + Math.sin(elapsed * .35 + m.phase) * .012);
            const y = wrap(m.y - elapsed * m.speed * .08);
            ctx.fillStyle = `rgba(134,216,240,${.12 + .13 * Math.sin(m.phase + elapsed * .4) ** 2})`;
            ctx.beginPath();
            ctx.arc(x * SW, y * SH, m.size * .66, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        break;
      }
    }
    ctx.restore();
    if (def.fire) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const flicker = .16 + .07 * Math.sin(elapsed * 3) + .04 * Math.sin(elapsed * 7.1);
      ellipseGradient(ctx, def.fire, [[0, `rgba(255,161,67,${flicker})`], [.4, `rgba(255,106,35,${flicker * .4})`], [1, "rgba(255,90,20,0)"]]);
      ctx.restore();
    }
  }

  return {
    frame(_clock: number, dt: number, s: FrameState) {
      motion = advanceHybridMotion(motion, dt, s);
      updateBase(s.t);
      ctx.setTransform(canvas.width / SW, 0, 0, canvas.height / SH, 0, 0);
      ctx.drawImage(base.canvas, 0, 0, SW, SH);
      if (motion.lamp < .999) {
        ctx.save();
        ctx.globalCompositeOperation = "multiply";
        ctx.globalAlpha = 1 - motion.lamp;
        ctx.drawImage(shadow.canvas, 0, 0, SW, SH);
        ctx.restore();
      }
      cityLights(s.t);
      atmosphere(s.t);
      weather();
      steam();
    },
  };
}
