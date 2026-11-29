// The code-drawn rooms. Each follows the Gemini picture it was made from (docs/room-art.md):
// the window, the props and where the lamp sits; the view behind the glass is generated (src/lib/code-scene.ts).
import { rgb, SH, SW, type CodeRoomDef } from "./code-scene.ts";

type C = CanvasRenderingContext2D;
type S = { clock: number; lampK: number };

function wall(c: C, win: [number, number, number, number], top: string, bottom: string) {
  const g = c.createLinearGradient(0, 0, 0, SH);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  c.fillStyle = g;
  c.beginPath();
  c.rect(0, 0, SW, SH);
  c.rect(win[0], win[1], win[2] - win[0], win[3] - win[1]);
  c.fill("evenodd");
}
function rects(c: C, fill: string, list: number[][]) {
  c.fillStyle = fill;
  for (const [x, y, w, h] of list) c.fillRect(x, y, w, h);
}
function deskTop(c: C, y: number, from: string, to: string, seed: number) {
  const g = c.createLinearGradient(0, y, 0, SH);
  g.addColorStop(0, from);
  g.addColorStop(1, to);
  c.fillStyle = g;
  c.fillRect(0, y, SW, SH - y);
  c.fillStyle = "rgba(255,230,200,.16)";
  c.fillRect(0, y, SW, 2);
  // wood grain
  for (let i = 0; i < 60; i++) {
    const a = Math.sin(seed + i * 12.9898) * 43758.5453, r = a - Math.floor(a);
    const b = Math.sin(seed + i * 78.233) * 12543.123, q = b - Math.floor(b);
    c.fillStyle = `rgba(30,16,8,${0.04 + q * 0.06})`;
    c.fillRect(r * SW, y + 8 + q * (SH - y), 200 + r * 600, 1.5);
  }
}
/** An angled desk lamp: base, two arms, and a shade pointing at `angle`; the mouth glows with lampK. */
function deskLamp(c: C, base: [number, number], elbow: [number, number], head: [number, number], angle: number, lampK: number, metal: [string, string, string]) {
  c.fillStyle = metal[1];
  c.beginPath();
  c.ellipse(base[0], base[1], 62, 14, 0, 0, 7);
  c.fill();
  c.fillStyle = "rgba(255,220,160,.25)";
  c.beginPath();
  c.ellipse(base[0], base[1] - 4, 50, 8, 0, 3.4, 6);
  c.fill();
  c.strokeStyle = metal[1];
  c.lineWidth = 9;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(base[0], base[1] - 8);
  c.lineTo(elbow[0], elbow[1]);
  c.lineTo(head[0] + 6, head[1] + 14);
  c.stroke();
  c.fillStyle = metal[2];
  c.beginPath();
  c.arc(elbow[0], elbow[1], 9, 0, 7);
  c.fill();
  c.save();
  c.translate(head[0], head[1]);
  c.rotate(angle);
  const sh = c.createLinearGradient(0, -56, 0, 56);
  sh.addColorStop(0, metal[0]);
  sh.addColorStop(1, metal[2]);
  c.fillStyle = sh;
  c.beginPath();
  c.moveTo(-26, -17);
  c.lineTo(-26, 17);
  c.lineTo(72, 56);
  c.lineTo(72, -56);
  c.fill();
  c.beginPath();
  c.arc(-26, 0, 17, 0, 7);
  c.fill();
  c.fillStyle = lampK > 0.05 ? `rgba(255,${200 + 40 * lampK},${150 + 60 * lampK},${0.35 + 0.65 * lampK})` : "rgb(60,46,34)";
  c.beginPath();
  c.ellipse(72, 0, 9, 56, 0, 0, 7);
  c.fill();
  c.restore();
}
function standingBooks(c: C, x: number, bottom: number, seed: number, n: number, hMin: number, hRange: number, cols: number[][]) {
  for (let i = 0; i < n; i++) {
    const a = Math.sin(seed + i * 4.7) * 9999, r = a - Math.floor(a);
    const w = 16 + r * 18, h = hMin + ((r * 7.3) % 1) * hRange;
    c.fillStyle = rgb(cols[i % cols.length]);
    c.fillRect(x, bottom - h, w, h);
    c.fillStyle = "rgba(255,240,210,.22)";
    c.fillRect(x + 2, bottom - h + 10, w - 4, 2);
    c.fillRect(x + 2, bottom - 14, w - 4, 2);
    c.fillStyle = "rgba(0,0,0,.18)";
    c.fillRect(x + w - 3, bottom - h, 3, h);
    x += w + 1;
  }
}
function leaves(c: C, x: number, y: number, n: number, spread: number, len: number, droop: number, cols: [string, string]) {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i - (n - 1) / 2) * spread + (Math.abs(i - (n - 1) / 2) > n / 3 ? droop : 0), l = len + (i % 3) * 12;
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.fillStyle = cols[i % 2];
    c.beginPath();
    c.ellipse(l * 0.55, 0, l * 0.55, 9, 0, 0, 7);
    c.fill();
    c.restore();
  }
}
function steamCup(c: C, x: number, top: number, cream = true) {
  c.fillStyle = cream ? "rgb(214,206,192)" : "rgb(206,186,150)";
  c.beginPath();
  c.ellipse(x, top + 78, 74, 13, 0, 0, 7);
  c.fill();
  c.fillStyle = "rgba(0,0,0,.12)";
  c.beginPath();
  c.ellipse(x, top + 80, 52, 8, 0, 0, 7);
  c.fill();
  c.strokeStyle = cream ? "rgb(222,214,200)" : "rgba(230,230,235,.7)";
  c.lineWidth = 9;
  c.beginPath();
  c.arc(x + 38, top + 30, 18, -1.2, 1.2);
  c.stroke();
  if (cream) {
    const mug = c.createLinearGradient(x - 40, 0, x + 40, 0);
    mug.addColorStop(0, "rgb(236,228,214)");
    mug.addColorStop(1, "rgb(190,182,168)");
    c.fillStyle = mug;
    c.beginPath();
    c.moveTo(x - 40, top);
    c.lineTo(x + 40, top);
    c.lineTo(x + 34, top + 70);
    c.quadraticCurveTo(x, top + 80, x - 34, top + 70);
    c.fill();
    c.fillStyle = "rgb(70,42,26)";
  } else {
    // a glass of amber tea
    c.fillStyle = "rgba(230,236,245,.25)";
    c.beginPath();
    c.moveTo(x - 44, top);
    c.lineTo(x + 44, top);
    c.lineTo(x + 38, top + 70);
    c.quadraticCurveTo(x, top + 80, x - 38, top + 70);
    c.fill();
    c.fillStyle = "rgba(196,110,40,.85)";
    c.beginPath();
    c.moveTo(x - 41, top + 18);
    c.lineTo(x + 41, top + 18);
    c.lineTo(x + 38, top + 70);
    c.quadraticCurveTo(x, top + 80, x - 38, top + 70);
    c.fill();
    c.fillStyle = "rgba(255,190,110,.9)";
    c.beginPath();
    c.ellipse(x, top + 18, 41, 6, 0, 0, 7);
    c.fill();
    c.fillStyle = "rgba(255,255,255,.35)";
    c.fillRect(x - 34, top + 6, 4, 56);
    return;
  }
  c.beginPath();
  c.ellipse(x, top + 2, 39, 7, 0, 0, 7);
  c.fill();
}

// ---------- New York: three tall panes over a rainy skyline, books and a lamp on the left, a cat on the sill ----------
const NY_WIN: [number, number, number, number] = [140, 50, 1460, 610];
const newyork: CodeRoomDef = {
  window: NY_WIN,
  view: { kind: "city", seed: 11, tower: { kind: "spire", x: 1130 }, train: 62, sunX: 1320, moonX: 1300 },
  lamp: { bulb: [372, 538], pool: [560, 800, 430] },
  steam: [1158, 726],
  zzz: [1190, 560],
  draw(c: C, { clock, lampK }: S) {
    wall(c, NY_WIN, "rgb(60,46,42)", "rgb(76,58,50)");
    rects(c, "rgb(36,28,26)", [[116, 28, 24, 600], [1460, 28, 24, 600], [116, 28, 1368, 24], [568, 50, 24, 560], [1008, 50, 24, 560], [140, 228, 428, 14], [1032, 228, 428, 14]]);
    rects(c, "rgba(255,225,190,.07)", [[116, 28, 2, 600], [568, 50, 2, 560], [1008, 50, 2, 560], [140, 228, 428, 2], [1032, 228, 428, 2]]);
    rects(c, "rgb(104,76,56)", [[96, 606, 1408, 30]]);
    rects(c, "rgba(255,230,200,.18)", [[96, 606, 1408, 3]]);
    rects(c, "rgb(70,50,38)", [[96, 632, 1408, 12]]);
    standingBooks(c, 168, 606, 9, 9, 66, 56, [[122, 62, 54], [62, 84, 98], [152, 122, 72], [70, 92, 72], [108, 98, 122], [184, 162, 132], [92, 58, 70]]);
    // plant on a stack of books
    rects(c, "rgb(120,92,70)", [[1366, 586, 96, 20]]);
    rects(c, "rgb(90,70,62)", [[1372, 570, 86, 16]]);
    c.fillStyle = "rgb(150,92,70)";
    c.beginPath();
    c.moveTo(1384, 526);
    c.lineTo(1444, 526);
    c.lineTo(1436, 570);
    c.lineTo(1392, 570);
    c.fill();
    leaves(c, 1414, 526, 11, 0.28, 46, 0, ["rgb(66,104,72)", "rgb(84,126,84)"]);
    // sleeping cat, tail curled round the front
    c.fillStyle = "rgb(64,60,66)";
    c.beginPath();
    c.ellipse(1262, 586, 74, 24, 0, 0, 7);
    c.fill();
    c.beginPath();
    c.arc(1196, 588, 20, 0, 7);
    c.fill();
    c.beginPath();
    c.moveTo(1182, 576);
    c.lineTo(1186, 556);
    c.lineTo(1196, 570);
    c.moveTo(1200, 570);
    c.lineTo(1212, 556);
    c.lineTo(1214, 576);
    c.fill();
    c.strokeStyle = "rgb(58,54,60)";
    c.lineWidth = 11;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(1334, 596);
    c.quadraticCurveTo(1300, 616 + Math.sin(clock * 0.8) * 2, 1226, 606);
    c.stroke();
    c.strokeStyle = "rgba(0,0,0,.22)";
    c.lineWidth = 3;
    for (const x of [1236, 1262, 1288]) {
      c.beginPath();
      c.moveTo(x, 566);
      c.quadraticCurveTo(x + 6, 582, x, 598);
      c.stroke();
    }
    deskTop(c, 690, "rgb(118,80,54)", "rgb(74,48,34)", 3);
    // open book, notebook and pens
    c.fillStyle = "rgba(0,0,0,.25)";
    c.beginPath();
    c.moveTo(642, 786);
    c.lineTo(1006, 786);
    c.lineTo(1014, 892);
    c.lineTo(632, 892);
    c.fill();
    c.fillStyle = "rgb(234,226,208)";
    c.beginPath();
    c.moveTo(650, 772);
    c.lineTo(822, 764);
    c.lineTo(822, 874);
    c.lineTo(640, 884);
    c.fill();
    c.fillStyle = "rgb(242,236,220)";
    c.beginPath();
    c.moveTo(822, 764);
    c.lineTo(992, 772);
    c.lineTo(1002, 884);
    c.lineTo(822, 874);
    c.fill();
    rects(c, "rgba(0,0,0,.12)", [[818, 764, 6, 110]]);
    c.strokeStyle = "rgba(48,52,90,.38)";
    c.lineWidth = 1.6;
    for (let i = 0; i < 9; i++) {
      const y = 788 + i * 10;
      c.beginPath();
      c.moveTo(664, y);
      for (let x = 664; x < 800 - (i % 3) * 22; x += 8) c.lineTo(x, y + Math.sin(x * 0.9 + i) * 1.4);
      c.stroke();
      if (i < 6) {
        c.beginPath();
        c.moveTo(838, y - 2);
        for (let x = 838; x < 972 - (i % 2) * 40; x += 8) c.lineTo(x, y - 2 + Math.sin(x * 0.8 + i * 2) * 1.4);
        c.stroke();
      }
    }
    c.lineCap = "round";
    for (const [x0, y0, x1, y1, col] of [[880, 862, 980, 826, "rgb(30,30,40)"], [1240, 852, 1312, 884, "rgb(190,60,60)"], [1262, 838, 1336, 868, "rgb(40,40,46)"], [1290, 824, 1360, 852, "rgb(226,220,206)"]] as const) {
      c.strokeStyle = col;
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.stroke();
    }
    steamCup(c, 1158, 728);
    deskLamp(c, [362, 740], [420, 578], [332, 478], 0.98, lampK, ["rgb(164,126,72)", "rgb(140,104,58)", "rgb(92,68,40)"]);
  },
};

// ---------- Tokyo: a wide window over the city at dusk, a lattice tower, trains below; a long desk ----------
const TK_WIN: [number, number, number, number] = [44, 0, 1556, 690];
const tokyo: CodeRoomDef = {
  window: TK_WIN,
  view: { kind: "city", seed: 41, tower: { kind: "lattice", x: 1150 }, train: 70, neon: true, sunX: 1420, moonX: 520 },
  lamp: { bulb: [366, 482], pool: [470, 790, 420] },
  steam: [1210, 706],
  draw(c: C, { lampK }: S) {
    wall(c, TK_WIN, "rgb(34,30,32)", "rgb(48,40,38)");
    rects(c, "rgb(26,24,28)", [[30, 0, 24, 700], [1546, 0, 24, 700], [330, 0, 44, 700], [1236, 0, 36, 700], [30, 680, 1540, 14]]);
    rects(c, "rgba(255,225,190,.08)", [[330, 0, 2, 700], [1236, 0, 2, 700]]);
    deskTop(c, 692, "rgb(126,84,54)", "rgb(72,46,32)", 7);
    // pothos spilling over the left edge
    c.fillStyle = "rgb(224,216,200)";
    c.beginPath();
    c.moveTo(4, 610);
    c.lineTo(92, 610);
    c.lineTo(84, 712);
    c.lineTo(12, 712);
    c.fill();
    leaves(c, 48, 610, 9, 0.36, 50, 0.9, ["rgb(74,120,62)", "rgb(98,146,74)"]);
    standingBooks(c, 70, 712, 21, 9, 120, 70, [[40, 40, 46], [226, 222, 212], [70, 66, 70], [196, 190, 178], [56, 50, 48], [150, 140, 126], [36, 34, 40]]);
    // pencil cup
    c.strokeStyle = "rgb(60,56,60)";
    c.lineWidth = 3;
    c.beginPath();
    for (let i = 0; i < 7; i++) {
      c.moveTo(420 + i * 7, 610);
      c.lineTo(406 + i * 9, 560 + (i % 3) * 8);
    }
    c.stroke();
    rects(c, "rgb(212,200,180)", [[400, 606, 66, 100]]);
    rects(c, "rgba(0,0,0,.12)", [[446, 606, 20, 100]]);
    // spiral notebook and pen
    c.fillStyle = "rgb(238,232,218)";
    c.beginPath();
    c.moveTo(262, 800);
    c.lineTo(560, 776);
    c.lineTo(606, 868);
    c.lineTo(286, 896);
    c.fill();
    c.fillStyle = "rgb(60,60,66)";
    for (let i = 0; i < 12; i++) c.fillRect(268 + i * 2, 804 + i * 7.6, 6, 3);
    c.strokeStyle = "rgb(28,28,34)";
    c.lineWidth = 7;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(380, 840);
    c.lineTo(520, 800);
    c.stroke();
    // closed laptop
    const lap = c.createLinearGradient(0, 752, 0, 800);
    lap.addColorStop(0, "rgb(150,150,160)");
    lap.addColorStop(1, "rgb(104,104,114)");
    c.fillStyle = lap;
    c.beginPath();
    c.moveTo(640, 752);
    c.lineTo(1040, 752);
    c.lineTo(1062, 796);
    c.lineTo(618, 796);
    c.fill();
    rects(c, "rgb(80,80,88)", [[618, 796, 444, 6]]);
    rects(c, "rgba(255,255,255,.14)", [[640, 752, 400, 2]]);
    steamCup(c, 1210, 712, false);
    // books stacked on the right, and a sprig of a plant
    rects(c, "rgb(150,104,66)", [[1380, 788, 220, 26]]);
    rects(c, "rgb(176,130,86)", [[1392, 760, 196, 28]]);
    rects(c, "rgba(255,240,210,.25)", [[1392, 760, 196, 3], [1380, 788, 220, 3]]);
    c.fillStyle = "rgb(222,214,198)";
    c.beginPath();
    c.moveTo(1500, 690);
    c.lineTo(1580, 690);
    c.lineTo(1572, 760);
    c.lineTo(1508, 760);
    c.fill();
    leaves(c, 1540, 690, 13, 0.18, 70, 0.3, ["rgb(150,160,70)", "rgb(120,140,60)"]);
    deskLamp(c, [300, 724], [252, 560], [330, 420], 1.05, lampK, ["rgb(196,150,84)", "rgb(168,124,64)", "rgb(110,80,44)"]);
  },
};

// ---------- shared props for the next rooms ----------
/** A fern or palm: fronds curving out from a base, each lined with leaflets. */
function fern(c: C, x: number, y: number, n: number, len: number, from: number, to: number, col: string) {
  c.strokeStyle = col;
  c.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const a = from + ((to - from) * i) / Math.max(1, n - 1), l = len * (0.75 + ((i * 37) % 10) / 40);
    const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l + l * 0.25, cx = x + Math.cos(a) * l * 0.5, cy = y + Math.sin(a) * l * 0.5 - l * 0.2;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(cx, cy, ex, ey);
    c.stroke();
    for (let k = 1; k < 13; k++) {
      const u = k / 13, px = (1 - u) ** 2 * x + 2 * (1 - u) * u * cx + u * u * ex, py = (1 - u) ** 2 * y + 2 * (1 - u) * u * cy + u * u * ey;
      const s = (1 - u * 0.7) * l * 0.09;
      c.beginPath();
      c.ellipse(px, py, s, s * 0.32, a + 1.2, 0, 7);
      c.ellipse(px, py, s, s * 0.32, a - 1.2, 0, 7);
      c.fill();
    }
  }
}
function blooms(c: C, list: [x: number, y: number, r: number][], col: string, light: string) {
  for (const [x, y, r] of list) {
    c.fillStyle = col;
    for (let i = 0; i < 6; i++) {
      c.beginPath();
      c.arc(x + Math.cos(i) * r * 0.6, y + Math.sin(i * 1.3) * r * 0.5, r * 0.55, 0, 7);
      c.fill();
    }
    c.fillStyle = light;
    c.beginPath();
    c.arc(x - r * 0.2, y - r * 0.25, r * 0.35, 0, 7);
    c.fill();
  }
}
const glowColor = (lampK: number, off = "rgb(60,50,40)") => (lampK > 0.05 ? `rgba(255,${196 + 40 * lampK},${130 + 70 * lampK},${0.35 + 0.65 * lampK})` : off);

// ---------- Greenhouse: an iron-and-glass house in the rain, ferns and flowers, a lantern on a little desk ----------
const greenhouse: CodeRoomDef = {
  window: [0, 0, 1600, 660],
  view: { kind: "forest", seed: 3, sunX: 1250, moonX: 420 },
  lamp: { bulb: [985, 670], pool: [880, 760, 360] },
  fireflies: [0, 40, 1600, 860],
  draw(c: C, { lampK }: S) {
    const floor = c.createLinearGradient(0, 660, 0, SH);
    floor.addColorStop(0, "rgb(46,48,46)");
    floor.addColorStop(1, "rgb(22,24,24)");
    c.fillStyle = floor;
    c.fillRect(0, 660, SW, SH - 660);
    rects(c, "rgb(36,38,38)", [[0, 640, SW, 30]]);
    rects(c, "rgba(255,240,210,.08)", [[0, 640, SW, 2]]);
    // the iron frame: arched roof, uprights and glazing bars
    c.strokeStyle = "rgb(26,32,30)";
    c.lineWidth = 18;
    c.beginPath();
    c.arc(800, 760, 790, Math.PI, 2 * Math.PI);
    c.stroke();
    c.lineWidth = 10;
    c.beginPath();
    c.arc(800, 760, 600, Math.PI, 2 * Math.PI);
    for (let x = 100; x < SW; x += 140) {
      c.moveTo(x, 0);
      c.lineTo(x, 650);
    }
    c.stroke();
    c.lineWidth = 6;
    c.beginPath();
    for (const y of [150, 300, 450, 570]) {
      c.moveTo(0, y);
      c.lineTo(SW, y);
    }
    c.stroke();
    // vines hanging from the roof
    c.strokeStyle = "rgb(40,64,44)";
    c.lineWidth = 3;
    for (const [x, l] of [[1180, 380], [1250, 300], [1320, 440], [560, 160], [610, 120]]) {
      c.beginPath();
      c.moveTo(x, 0);
      c.quadraticCurveTo(x + 20, l * 0.5, x - 6, l);
      c.stroke();
      c.fillStyle = "rgb(58,92,58)";
      for (let y = 20; y < l; y += 26) {
        c.beginPath();
        c.ellipse(x + 10 * Math.sin(y * 0.05) + 6, y, 9, 5, 0.6, 0, 7);
        c.fill();
      }
    }
    // little desk with books, an open book and the lantern, set low so the timer's buttons stay clear of it
    c.save();
    c.translate(0, 70);
    rects(c, "rgb(52,36,28)", [[560, 658, 480, 180]]);
    rects(c, "rgba(0,0,0,.25)", [[600, 690, 180, 3], [820, 690, 180, 3], [560, 838, 18, 62], [1022, 838, 18, 62]]);
    rects(c, "rgb(74,50,38)", [[540, 640, 520, 20]]);
    rects(c, "rgba(255,230,200,.15)", [[540, 640, 520, 2]]);
    standingBooks(c, 610, 640, 31, 5, 52, 34, [[96, 60, 44], [70, 66, 58], [124, 84, 52], [60, 52, 46], [110, 96, 70]]);
    c.fillStyle = "rgb(232,224,204)";
    c.beginPath();
    c.moveTo(790, 626);
    c.lineTo(860, 622);
    c.lineTo(930, 626);
    c.lineTo(936, 642);
    c.lineTo(784, 642);
    c.fill();
    rects(c, "rgba(0,0,0,.15)", [[858, 622, 4, 20]]);
    // brass lantern
    rects(c, "rgb(70,52,30)", [[956, 630, 58, 10]]);
    c.fillStyle = glowColor(lampK);
    c.fillRect(964, 568, 42, 62);
    c.strokeStyle = "rgb(84,62,34)";
    c.lineWidth = 4;
    c.strokeRect(962, 566, 46, 66);
    c.beginPath();
    c.moveTo(985, 566);
    c.lineTo(985, 632);
    c.stroke();
    c.fillStyle = "rgb(84,62,34)";
    c.beginPath();
    c.moveTo(956, 568);
    c.lineTo(1014, 568);
    c.lineTo(985, 540);
    c.fill();
    c.beginPath();
    c.arc(985, 532, 9, 0, 7);
    c.stroke();
    // iron chair in front of the desk
    c.strokeStyle = "rgb(30,30,32)";
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(640, 900);
    c.lineTo(650, 700);
    c.quadraticCurveTo(700, 610, 750, 700);
    c.lineTo(760, 900);
    c.moveTo(620, 760);
    c.lineTo(780, 760);
    c.stroke();
    c.restore();
    // ferns, palms and flowers crowding both sides
    fern(c, 180, 700, 9, 300, -2.6, -0.7, "rgb(44,78,50)");
    fern(c, 60, 820, 7, 340, -2.2, -0.9, "rgb(58,98,60)");
    fern(c, 300, 860, 6, 240, -2.4, -1.1, "rgb(70,112,66)");
    blooms(c, [[330, 620, 20], [370, 668, 16], [300, 690, 14]], "rgb(196,56,70)", "rgba(255,170,170,.6)");
    fern(c, 1420, 720, 9, 300, -2.4, -0.5, "rgb(44,78,50)");
    fern(c, 1560, 820, 7, 330, -2.6, -1.2, "rgb(58,98,60)");
    fern(c, 1250, 870, 6, 220, -2.3, -0.9, "rgb(70,112,66)");
    blooms(c, [[1280, 600, 26], [1340, 640, 22], [1240, 650, 18]], "rgb(214,130,170)", "rgba(255,220,235,.6)");
    blooms(c, [[1390, 690, 26], [1450, 660, 20]], "rgb(206,196,214)", "rgba(255,255,255,.55)");
  },
};

// ---------- Train journey: a panelled sleeper car, snowy mountains rushing past, lamps and a warm cup ----------
const TRAIN_HOLES: [number, number, number, number, number][] = [[470, 80, 660, 430, 26], [0, 80, 180, 280, 14], [1420, 80, 180, 280, 14]];
function armchair(c: C) {
  const velvet = c.createLinearGradient(0, 380, 0, 900);
  velvet.addColorStop(0, "rgb(76,62,62)");
  velvet.addColorStop(1, "rgb(42,34,36)");
  c.fillStyle = velvet;
  c.beginPath();
  c.roundRect(80, 380, 250, 400, 48);
  c.roundRect(40, 690, 360, 150, 36);
  c.roundRect(300, 620, 120, 210, 40);
  c.fill();
  c.strokeStyle = "rgba(0,0,0,.22)";
  c.lineWidth = 3;
  c.beginPath();
  for (const x of [150, 205, 260]) {
    c.moveTo(x, 410);
    c.lineTo(x, 680);
  }
  c.stroke();
  rects(c, "rgba(255,230,220,.08)", [[90, 386, 230, 3]]);
}
const train: CodeRoomDef = {
  window: [0, 80, 1600, 510],
  view: { kind: "mountains", moving: true, seed: 5, sunX: 1050, moonX: 760 },
  lamp: { bulb: [800, 742], pool: [800, 800, 320], glows: [[300, 150, 70], [1300, 150, 70]] },
  steam: [1260, 690],
  snow: "streak",
  sway: true,
  draw(c: C, { lampK }: S) {
    const g = c.createLinearGradient(0, 0, 0, SH);
    g.addColorStop(0, "rgb(78,48,32)");
    g.addColorStop(1, "rgb(46,28,20)");
    c.fillStyle = g;
    c.beginPath();
    c.rect(0, 0, SW, SH);
    for (const [x, y, w, h, r] of TRAIN_HOLES) c.roundRect(x, y, w, h, r);
    c.fill("evenodd");
    rects(c, "rgba(0,0,0,.2)", [[0, 0, SW, 40], [200, 40, 4, 860], [440, 40, 4, 860], [1156, 40, 4, 860], [1396, 40, 4, 860]]);
    rects(c, "rgb(98,64,42)", [[0, 556, SW, 16]]);
    c.strokeStyle = "rgb(40,26,18)";
    c.lineWidth = 16;
    for (const [x, y, w, h, r] of TRAIN_HOLES) {
      c.beginPath();
      c.roundRect(x - 8, y - 8, w + 16, h + 16, r + 6);
      c.stroke();
    }
    // curtains tied back either side of the big window
    for (const x of [380, 1100]) {
      const cg = c.createLinearGradient(x, 0, x + 120, 0);
      cg.addColorStop(0, "rgb(108,90,76)");
      cg.addColorStop(0.5, "rgb(140,120,102)");
      cg.addColorStop(1, "rgb(96,80,68)");
      c.fillStyle = cg;
      c.beginPath();
      c.moveTo(x, 40);
      c.lineTo(x + 120, 40);
      c.quadraticCurveTo(x + 96, 300, x + 84, 330);
      c.quadraticCurveTo(x + 112, 450, x + 120, 560);
      c.lineTo(x, 560);
      c.quadraticCurveTo(x + 10, 440, x + 36, 330);
      c.quadraticCurveTo(x + 22, 300, x, 40);
      c.fill();
      c.strokeStyle = "rgba(0,0,0,.18)";
      c.lineWidth = 3;
      c.beginPath();
      for (const k of [0.3, 0.55, 0.8]) {
        c.moveTo(x + 120 * k, 50);
        c.lineTo(x + 30 + 60 * k, 330);
        c.lineTo(x + 120 * k, 550);
      }
      c.stroke();
      rects(c, "rgb(170,130,70)", [[x + 30, 322, 60, 10]]);
    }
    // wall sconces
    for (const x of [300, 1300]) {
      rects(c, "rgb(150,112,60)", [[x - 6, 130, 12, 50]]);
      c.fillStyle = glowColor(lampK);
      c.beginPath();
      c.moveTo(x - 26, 112);
      c.quadraticCurveTo(x, 182, x + 26, 112);
      c.closePath();
      c.fill();
    }
    // armchairs either side, the right one mirrored
    armchair(c);
    c.save();
    c.translate(SW, 0);
    c.scale(-1, 1);
    armchair(c);
    c.restore();
    // a low table between them, below the timer's buttons: a small lamp, a cup, salt and pepper
    rects(c, "rgb(70,44,28)", [[780, 812, 40, 90]]);
    rects(c, "rgb(96,60,40)", [[600, 790, 400, 24]]);
    rects(c, "rgba(255,230,200,.18)", [[600, 790, 400, 2]]);
    rects(c, "rgb(170,130,70)", [[795, 756, 10, 34]]);
    c.fillStyle = "rgb(170,130,70)";
    c.beginPath();
    c.ellipse(800, 788, 32, 7, 0, 0, 7);
    c.fill();
    c.fillStyle = glowColor(lampK, "rgb(150,136,110)");
    c.beginPath();
    c.moveTo(756, 700);
    c.lineTo(844, 700);
    c.lineTo(864, 758);
    c.lineTo(736, 758);
    c.fill();
    rects(c, "rgb(190,184,176)", [[880, 758, 14, 32], [900, 760, 14, 30]]);
    c.fillStyle = "rgb(226,220,208)";
    c.beginPath();
    c.ellipse(680, 788, 36, 7, 0, 0, 7);
    c.fill();
    rects(c, "rgb(236,230,218)", [[662, 758, 36, 28]]);
    // a table in the foreground with a steaming cup
    const tg = c.createLinearGradient(0, 770, 0, SH);
    tg.addColorStop(0, "rgb(92,58,38)");
    tg.addColorStop(1, "rgb(60,36,24)");
    c.fillStyle = tg;
    c.beginPath();
    c.roundRect(980, 770, 700, 160, 22);
    c.fill();
    rects(c, "rgba(255,230,200,.18)", [[1000, 770, 600, 2]]);
    steamCup(c, 1260, 700);
  },
};

// ---------- Starry observatory: a domed stone room open to the sky, telescopes, a lamp-lit desk ----------
function telescope(c: C, x: number, y: number, angle: number, len: number, r: number) {
  c.strokeStyle = "rgb(76,54,34)";
  c.lineWidth = 6;
  c.beginPath();
  for (const dx of [-70, 10, 60]) {
    c.moveTo(x, y);
    c.lineTo(x + dx, SH);
  }
  c.stroke();
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  const g = c.createLinearGradient(0, -r / 2, 0, r / 2);
  g.addColorStop(0, "rgb(196,152,88)");
  g.addColorStop(0.5, "rgb(150,108,58)");
  g.addColorStop(1, "rgb(92,64,34)");
  c.fillStyle = g;
  c.fillRect(-len * 0.35, -r / 2, len, r);
  c.fillRect(len * 0.65 - 8, -r / 2 - 5, 22, r + 10);
  rects(c, "rgba(0,0,0,.25)", [[-len * 0.1, -r / 2, 6, r], [len * 0.3, -r / 2, 6, r]]);
  rects(c, "rgb(70,50,30)", [[-len * 0.35 - 16, -r / 4, 16, r / 2]]);
  c.restore();
}
const observatory: CodeRoomDef = {
  window: [330, 0, 1270, 430],
  view: { kind: "sky", seed: 8, sunX: 1000, moonX: 1060 },
  lamp: { bulb: [612, 660], pool: [740, 780, 380] },
  draw(c: C, { lampK }: S) {
    // the dome's wooden ribs around the opening
    const g = c.createLinearGradient(0, 0, 0, 430);
    g.addColorStop(0, "rgb(40,30,26)");
    g.addColorStop(1, "rgb(62,46,38)");
    c.fillStyle = g;
    c.beginPath();
    c.rect(0, 0, SW, SH);
    c.moveTo(1260, 430);
    c.arc(800, 430, 460, 0, Math.PI, true);
    c.closePath();
    c.fill("evenodd");
    c.strokeStyle = "rgba(0,0,0,.28)";
    c.lineWidth = 6;
    c.beginPath();
    for (let a = Math.PI * 1.02; a < Math.PI * 2; a += 0.16) {
      c.moveTo(800 + Math.cos(a) * 480, 430 + Math.sin(a) * 480);
      c.lineTo(800 + Math.cos(a) * 1300, 430 + Math.sin(a) * 1300);
    }
    c.stroke();
    c.strokeStyle = "rgb(36,26,22)";
    c.lineWidth = 24;
    c.beginPath();
    c.arc(800, 430, 472, Math.PI, 2 * Math.PI);
    c.stroke();
    // stone wall
    rects(c, "rgb(70,70,78)", [[0, 400, SW, 320]]);
    for (let row = 0; row < 7; row++) {
      const y = 400 + row * 46;
      for (let x = -((row % 2) * 60); x < SW; x += 120) {
        c.fillStyle = `rgba(${row % 3 ? 255 : 0},${row % 3 ? 255 : 0},${row % 3 ? 255 : 0},${0.03 + ((x * 7 + row * 13) % 5) / 100})`;
        c.fillRect(x + 2, y + 2, 116, 42);
      }
      rects(c, "rgba(0,0,0,.3)", [[0, y, SW, 2]]);
    }
    rects(c, "rgb(36,26,22)", [[0, 390, SW, 14]]);
    // maps and a star chart
    rects(c, "rgb(170,150,116)", [[930, 470, 140, 96], [1080, 462, 150, 112]]);
    c.strokeStyle = "rgba(80,60,40,.45)";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(950, 500);
    c.bezierCurveTo(990, 470, 1020, 540, 1050, 510);
    c.moveTo(1100, 520);
    c.bezierCurveTo(1140, 480, 1180, 560, 1210, 500);
    c.stroke();
    rects(c, "rgb(40,52,90)", [[1250, 448, 120, 150]]);
    c.strokeStyle = "rgba(220,220,255,.5)";
    c.beginPath();
    c.arc(1310, 523, 46, 0, 7);
    c.stroke();
    // shelf with a brass wheel and instruments
    c.strokeStyle = "rgb(170,130,70)";
    c.lineWidth = 8;
    c.beginPath();
    c.arc(190, 500, 70, 0, 7);
    for (let a = 0; a < Math.PI; a += Math.PI / 4) {
      c.moveTo(190 + Math.cos(a) * 70, 500 + Math.sin(a) * 70);
      c.lineTo(190 - Math.cos(a) * 70, 500 - Math.sin(a) * 70);
    }
    c.stroke();
    rects(c, "rgb(84,58,40)", [[40, 590, 300, 14], [40, 700, 300, 14], [40, 810, 300, 14], [40, 590, 12, 310], [328, 590, 12, 310]]);
    rects(c, "rgb(150,112,62)", [[80, 650, 30, 40], [140, 662, 50, 28], [230, 640, 16, 50]]);
    standingBooks(c, 70, 810, 51, 8, 60, 30, [[110, 60, 50], [70, 80, 96], [140, 112, 70], [90, 70, 60]]);
    // barrel
    c.fillStyle = "rgb(96,64,42)";
    c.beginPath();
    c.roundRect(1330, 700, 110, 200, 20);
    c.fill();
    rects(c, "rgb(60,50,46)", [[1330, 730, 110, 8], [1330, 850, 110, 8]]);
    telescope(c, 500, 600, -0.62, 300, 30);
    telescope(c, 1360, 520, Math.PI + 0.42, 380, 40);
    // desk with lamp, book, pencils and a globe, set low so the timer's buttons stay clear of it
    c.save();
    c.translate(0, 60);
    rects(c, "rgb(84,56,40)", [[580, 722, 600, 178]]);
    rects(c, "rgba(0,0,0,.22)", [[600, 760, 260, 3], [920, 760, 240, 3]]);
    rects(c, "rgb(112,76,52)", [[560, 700, 640, 24]]);
    rects(c, "rgba(255,230,200,.16)", [[560, 700, 640, 2]]);
    c.fillStyle = "rgb(150,112,62)";
    c.beginPath();
    c.ellipse(612, 662, 24, 36, 0, 0, 7);
    c.fill();
    rects(c, "rgb(120,88,50)", [[590, 690, 44, 10]]);
    c.fillStyle = glowColor(lampK, "rgb(160,146,120)");
    c.beginPath();
    c.moveTo(574, 552);
    c.lineTo(650, 552);
    c.lineTo(676, 622);
    c.lineTo(548, 622);
    c.fill();
    c.fillStyle = "rgb(236,228,210)";
    c.beginPath();
    c.moveTo(760, 686);
    c.lineTo(830, 680);
    c.lineTo(900, 686);
    c.lineTo(906, 702);
    c.lineTo(754, 702);
    c.fill();
    rects(c, "rgb(120,90,60)", [[930, 650, 34, 50]]);
    c.strokeStyle = "rgb(60,56,52)";
    c.lineWidth = 3;
    c.beginPath();
    for (let i = 0; i < 4; i++) {
      c.moveTo(938 + i * 6, 650);
      c.lineTo(934 + i * 8, 620);
    }
    c.stroke();
    const gl = c.createRadialGradient(1048, 626, 6, 1060, 640, 42);
    gl.addColorStop(0, "rgb(120,150,170)");
    gl.addColorStop(1, "rgb(60,70,64)");
    c.fillStyle = gl;
    c.beginPath();
    c.arc(1060, 640, 40, 0, 7);
    c.fill();
    c.strokeStyle = "rgb(150,112,62)";
    c.lineWidth = 4;
    c.beginPath();
    c.arc(1060, 640, 48, 1.9, 4.4);
    c.stroke();
    rects(c, "rgb(150,112,62)", [[1040, 692, 40, 8]]);
    c.restore();
  },
};

// ---------- shared props for the cabins ----------
function planks(c: C, y: number, from: string, to: string, gap: number) {
  const g = c.createLinearGradient(0, y, 0, SH);
  g.addColorStop(0, from);
  g.addColorStop(1, to);
  c.fillStyle = g;
  c.fillRect(0, y, SW, SH - y);
  c.fillStyle = "rgba(0,0,0,.22)";
  for (let yy = y + gap; yy < SH; yy += gap * (1 + (yy - y) / 300)) c.fillRect(0, yy, SW, 2);
  rects(c, "rgba(255,230,200,.12)", [[0, y, SW, 2]]);
}
/** Flickering flames over a few logs, inside a firebox. */
function flames(c: C, x: number, bottom: number, w: number, clock: number) {
  rects(c, "rgb(60,34,22)", [[x - w / 2, bottom - 18, w * 0.55, 16], [x - w * 0.05, bottom - 16, w * 0.5, 14]]);
  for (let i = 0; i < 6; i++) {
    const fx = x - w * 0.36 + (i / 5) * w * 0.72, h = w * (0.42 + 0.18 * Math.sin(clock * (6 + i) + i * 2)) * (i % 2 ? 0.8 : 1);
    const g = c.createLinearGradient(0, bottom - 16 - h, 0, bottom - 16);
    g.addColorStop(0, "rgba(255,230,140,0)");
    g.addColorStop(0.35, "rgba(255,190,80,.9)");
    g.addColorStop(1, "rgba(240,90,30,.95)");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(fx - w * 0.09, bottom - 16);
    c.quadraticCurveTo(fx - w * 0.08 + Math.sin(clock * 5 + i) * 6, bottom - 16 - h * 0.6, fx + Math.sin(clock * 7 + i) * 8, bottom - 16 - h);
    c.quadraticCurveTo(fx + w * 0.08, bottom - 16 - h * 0.5, fx + w * 0.09, bottom - 16);
    c.fill();
  }
}
function tableLamp(c: C, x: number, top: number, lampK: number) {
  c.fillStyle = "rgb(150,112,62)";
  c.beginPath();
  c.ellipse(x, top + 96, 20, 30, 0, 0, 7);
  c.fill();
  rects(c, "rgb(120,88,50)", [[x - 22, top + 122, 44, 8]]);
  c.fillStyle = glowColor(lampK, "rgb(160,146,120)");
  c.beginPath();
  c.moveTo(x - 32, top);
  c.lineTo(x + 32, top);
  c.lineTo(x + 50, top + 60);
  c.lineTo(x - 50, top + 60);
  c.fill();
}

// ---------- Alps lodge: a log cabin with a gabled window onto snowy peaks, a stone fireplace, armchair and sofa ----------
const ALPS_GABLE: [number, number][] = [[330, 690], [330, 300], [800, 60], [1270, 300], [1270, 690]];
const alps: CodeRoomDef = {
  window: [330, 60, 1270, 690],
  view: { kind: "mountains", seed: 17, sunX: 1100, moonX: 1010 },
  lamp: { bulb: [1320, 560], pool: [1240, 700, 280] },
  fire: [170, 650, 90],
  snow: "fall",
  draw(c: C, { clock, lampK }: S) {
    // log walls around the gable
    const g = c.createLinearGradient(0, 0, 0, 700);
    g.addColorStop(0, "rgb(104,66,40)");
    g.addColorStop(1, "rgb(132,86,52)");
    c.fillStyle = g;
    c.beginPath();
    c.rect(0, 0, SW, SH);
    ALPS_GABLE.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fill("evenodd");
    for (let y = 20; y < 700; y += 36) rects(c, "rgba(40,20,10,.35)", [[0, y, SW, 3]]);
    for (let y = 24; y < 700; y += 36) rects(c, "rgba(255,220,180,.07)", [[0, y, SW, 2]]);
    // roof beams and the window frame
    c.strokeStyle = "rgb(62,38,24)";
    c.lineWidth = 30;
    c.beginPath();
    c.moveTo(800, -30);
    c.lineTo(-40, 410);
    c.moveTo(800, -30);
    c.lineTo(1640, 410);
    c.stroke();
    c.lineWidth = 22;
    c.beginPath();
    ALPS_GABLE.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.stroke();
    c.lineWidth = 12;
    c.beginPath();
    for (const [x, y] of [[560, 180], [800, 60], [1040, 180]]) {
      c.moveTo(x, y);
      c.lineTo(x, 690);
    }
    c.moveTo(330, 300);
    c.lineTo(1270, 300);
    c.stroke();
    // a deck rail outside the glass
    rects(c, "rgba(40,26,18,.85)", [[330, 600, 940, 8], [330, 640, 940, 6]]);
    for (let x = 350; x < 1270; x += 46) rects(c, "rgba(40,26,18,.85)", [[x, 600, 6, 90]]);
    planks(c, 690, "rgb(118,78,48)", "rgb(70,44,28)", 26);
    // rug
    c.fillStyle = "rgb(120,52,40)";
    c.beginPath();
    c.ellipse(820, 840, 420, 56, 0, 0, 7);
    c.fill();
    c.strokeStyle = "rgba(230,190,140,.35)";
    c.lineWidth = 4;
    c.beginPath();
    c.ellipse(820, 840, 380, 44, 0, 0, 7);
    c.stroke();
    // stone fireplace and chimney
    rects(c, "rgb(96,92,90)", [[20, 180, 300, 590]]);
    for (let i = 0; i < 70; i++) {
      const a = Math.sin(i * 12.9898) * 43758.5453, r = a - Math.floor(a);
      const x = 30 + ((i * 53) % 280), y = 190 + ((i * 37) % 560);
      c.fillStyle = `rgba(${r < 0.5 ? 150 : 60},${r < 0.5 ? 146 : 58},${r < 0.5 ? 140 : 56},.45)`;
      c.beginPath();
      c.roundRect(x, y, 34 + r * 20, 22 + r * 10, 8);
      c.fill();
    }
    rects(c, "rgb(70,44,28)", [[0, 500, 340, 26]]);
    c.fillStyle = "rgb(24,16,14)";
    c.beginPath();
    c.moveTo(80, 760);
    c.lineTo(80, 600);
    c.quadraticCurveTo(170, 548, 260, 600);
    c.lineTo(260, 760);
    c.fill();
    flames(c, 170, 752, 150, clock);
    rects(c, "rgb(80,76,74)", [[60, 756, 220, 16]]);
    // plaid armchair
    c.fillStyle = "rgb(140,54,46)";
    c.beginPath();
    c.roundRect(370, 600, 190, 220, 34);
    c.roundRect(350, 730, 240, 110, 26);
    c.fill();
    c.strokeStyle = "rgba(30,20,20,.35)";
    c.lineWidth = 3;
    c.beginPath();
    for (let x = 390; x < 560; x += 28) {
      c.moveTo(x, 606);
      c.lineTo(x, 840);
    }
    for (let y = 630; y < 840; y += 28) {
      c.moveTo(354, y);
      c.lineTo(586, y);
    }
    c.stroke();
    // coffee table with a mug
    rects(c, "rgb(84,54,34)", [[660, 770, 300, 26], [680, 796, 14, 40], [926, 796, 14, 40]]);
    rects(c, "rgba(255,230,200,.16)", [[660, 770, 300, 2]]);
    rects(c, "rgb(226,220,208)", [[780, 740, 34, 30]]);
    // side table with a lamp, and a leather sofa
    rects(c, "rgb(84,54,34)", [[1276, 650, 96, 16], [1316, 666, 16, 150]]);
    tableLamp(c, 1324, 528, lampK);
    const sofa = c.createLinearGradient(0, 600, 0, 880);
    sofa.addColorStop(0, "rgb(128,80,50)");
    sofa.addColorStop(1, "rgb(78,46,28)");
    c.fillStyle = sofa;
    c.beginPath();
    c.roundRect(1400, 600, 240, 220, 30);
    c.roundRect(1380, 720, 260, 140, 26);
    c.fill();
    c.fillStyle = "rgb(150,120,88)";
    c.beginPath();
    c.roundRect(1430, 640, 90, 80, 18);
    c.fill();
  },
};

// ---------- Icelandic cabin: an A-frame window onto snowy mountains and the northern lights ----------
const iceland: CodeRoomDef = {
  window: [180, 20, 1420, 700],
  view: { kind: "mountains", aurora: true, seed: 29, sunX: 1150, moonX: 560 },
  lamp: { bulb: [1330, 628], pool: [1240, 740, 280] },
  draw(c: C, { lampK }: S) {
    const g = c.createLinearGradient(0, 0, 0, 700);
    g.addColorStop(0, "rgb(36,28,26)");
    g.addColorStop(1, "rgb(58,44,36)");
    c.fillStyle = g;
    c.beginPath();
    c.rect(0, 0, SW, SH);
    c.moveTo(180, 700);
    c.lineTo(800, 20);
    c.lineTo(1420, 700);
    c.closePath();
    c.fill("evenodd");
    for (let x = 20; x < SW; x += 44) rects(c, "rgba(0,0,0,.22)", [[x, 0, 3, 700]]);
    // the A-frame and its glazing bars
    c.strokeStyle = "rgb(28,22,20)";
    c.lineWidth = 30;
    c.beginPath();
    c.moveTo(170, 712);
    c.lineTo(800, 8);
    c.lineTo(1430, 712);
    c.stroke();
    c.lineWidth = 12;
    c.beginPath();
    c.moveTo(517, 330);
    c.lineTo(1083, 330);
    for (const x of [620, 800, 980]) {
      c.moveTo(x, x === 800 ? 30 : 330);
      c.lineTo(x, 700);
    }
    c.stroke();
    planks(c, 700, "rgb(70,52,40)", "rgb(36,26,22)", 24);
    // sheepskin rug
    c.fillStyle = "rgb(226,222,214)";
    c.beginPath();
    for (let a = 0; a < 7; a += 0.5) c.lineTo(800 + Math.cos(a) * (150 + 14 * Math.sin(a * 5)), 830 + Math.sin(a) * (40 + 6 * Math.sin(a * 7)));
    c.fill();
    // lounge chair and ottoman on the left
    c.fillStyle = "rgb(40,32,30)";
    c.beginPath();
    c.moveTo(250, 560);
    c.quadraticCurveTo(230, 780, 330, 800);
    c.lineTo(470, 800);
    c.quadraticCurveTo(420, 700, 380, 600);
    c.quadraticCurveTo(320, 540, 250, 560);
    c.fill();
    c.fillStyle = "rgb(120,96,74)";
    c.beginPath();
    c.moveTo(270, 580);
    c.quadraticCurveTo(260, 760, 340, 776);
    c.lineTo(440, 776);
    c.quadraticCurveTo(400, 690, 370, 616);
    c.quadraticCurveTo(320, 566, 270, 580);
    c.fill();
    c.beginPath();
    c.roundRect(500, 744, 120, 44, 14);
    c.fill();
    rects(c, "rgb(30,26,24)", [[320, 800, 8, 60], [430, 800, 8, 60], [520, 788, 8, 50], [592, 788, 8, 50]]);
    // low sofa with a blanket, and a side table with a lantern
    c.fillStyle = "rgb(58,60,68)";
    c.beginPath();
    c.roundRect(1380, 640, 260, 200, 26);
    c.fill();
    c.fillStyle = "rgb(140,118,92)";
    c.beginPath();
    c.moveTo(1420, 700);
    c.lineTo(1560, 690);
    c.lineTo(1580, 820);
    c.lineTo(1440, 830);
    c.fill();
    rects(c, "rgb(70,52,40)", [[1290, 680, 90, 14], [1328, 694, 14, 140]]);
    c.fillStyle = glowColor(lampK);
    c.fillRect(1312, 606, 36, 52);
    c.strokeStyle = "rgb(30,26,24)";
    c.lineWidth = 4;
    c.strokeRect(1310, 604, 40, 56);
    rects(c, "rgb(30,26,24)", [[1306, 596, 48, 10], [1306, 660, 48, 20]]);
  },
};

// ---------- Kyoto temple: shoji screens and tatami framing an autumn garden, a paper lamp and tea ----------
function shoji(c: C, x0: number, x1: number) {
  rects(c, "rgb(226,218,198)", [[x0, 134, x1 - x0, 556]]);
  c.fillStyle = "rgb(58,40,30)";
  for (let x = x0; x <= x1; x += (x1 - x0) / 5) c.fillRect(x - 3, 134, 6, 556);
  for (let y = 134; y <= 690; y += 62) c.fillRect(x0, y - 2, x1 - x0, 4);
  rects(c, "rgb(58,40,30)", [[x0, 130, x1 - x0, 12], [x0, 600, x1 - x0, 90]]);
}
const kyoto: CodeRoomDef = {
  window: [330, 130, 1270, 680],
  view: { kind: "garden", seed: 13, sunX: 1120, moonX: 520 },
  lamp: { bulb: [1400, 680], pool: [1260, 800, 320] },
  steam: [866, 772],
  draw(c: C, { lampK }: S) {
    // transom lattice and the beams over the opening
    rects(c, "rgb(150,140,120)", [[0, 0, SW, 130]]);
    c.fillStyle = "rgb(46,32,24)";
    for (let x = 0; x < SW; x += 18) c.fillRect(x, 10, 6, 100);
    rects(c, "rgb(46,32,24)", [[0, 0, SW, 14], [0, 104, SW, 30]]);
    shoji(c, 0, 300);
    shoji(c, 1300, 1600);
    rects(c, "rgb(52,36,26)", [[296, 0, 40, 720], [1264, 0, 40, 720]]);
    // veranda edge, then tatami
    rects(c, "rgb(112,82,58)", [[0, 680, SW, 40]]);
    rects(c, "rgba(255,230,200,.18)", [[0, 680, SW, 2]]);
    const mat = c.createLinearGradient(0, 720, 0, SH);
    mat.addColorStop(0, "rgb(196,182,120)");
    mat.addColorStop(1, "rgb(150,136,84)");
    c.fillStyle = mat;
    c.fillRect(0, 720, SW, SH - 720);
    c.fillStyle = "rgba(90,80,40,.18)";
    for (let y = 726; y < SH; y += 6) c.fillRect(0, y, SW, 1.5);
    rects(c, "rgb(40,46,36)", [[0, 720, SW, 8], [800, 720, 8, 180], [0, 860, SW, 8]]);
    // floor cushion, low table, teapot and cup
    c.fillStyle = "rgb(54,60,96)";
    c.beginPath();
    c.roundRect(540, 830, 150, 40, 12);
    c.fill();
    rects(c, "rgb(52,34,26)", [[660, 800, 300, 20], [680, 820, 16, 30], [924, 820, 16, 30]]);
    rects(c, "rgba(255,230,200,.15)", [[660, 800, 300, 2]]);
    c.fillStyle = "rgb(44,40,38)";
    c.beginPath();
    c.ellipse(750, 784, 32, 22, 0, 0, 7);
    c.fill();
    rects(c, "rgb(44,40,38)", [[778, 772, 22, 6], [742, 756, 16, 8]]);
    c.fillStyle = "rgb(150,182,160)";
    c.beginPath();
    c.moveTo(848, 778);
    c.lineTo(884, 778);
    c.lineTo(878, 800);
    c.lineTo(854, 800);
    c.fill();
    // paper floor lamp (andon)
    rects(c, "rgb(46,32,24)", [[1356, 600, 8, 170], [1436, 600, 8, 170], [1350, 596, 100, 10], [1350, 760, 100, 10]]);
    c.fillStyle = glowColor(lampK, "rgb(200,190,170)");
    c.fillRect(1364, 606, 72, 154);
    c.fillStyle = "rgba(46,32,24,.7)";
    c.fillRect(1364, 680, 72, 4);
  },
};

// ---------- Deep-sea observatory: curved windows onto the ocean, a brass desk lamp, maps and a globe ----------
const SEA_HOLES: [number, number, number, number, number][] = [[60, 150, 400, 490, 90], [520, 30, 560, 610, 160], [1140, 150, 400, 490, 90]];
const deepsea: CodeRoomDef = {
  window: [60, 30, 1540, 640],
  view: { kind: "ocean", seed: 21, sunX: 800, moonX: 800 },
  lamp: { bulb: [470, 612], pool: [700, 740, 380], glows: [[1560, 420, 40]] },
  draw(c: C, { lampK }: S) {
    const g = c.createLinearGradient(0, 0, 0, SH);
    g.addColorStop(0, "rgb(36,30,28)");
    g.addColorStop(1, "rgb(56,42,34)");
    c.fillStyle = g;
    c.beginPath();
    c.rect(0, 0, SW, SH);
    for (const [x, y, w, h, r] of SEA_HOLES) c.roundRect(x, y, w, h, r);
    c.fill("evenodd");
    c.strokeStyle = "rgb(30,24,22)";
    c.lineWidth = 26;
    for (const [x, y, w, h, r] of SEA_HOLES) {
      c.beginPath();
      c.roundRect(x - 10, y - 10, w + 20, h + 20, r + 10);
      c.stroke();
    }
    // brass rivets around the frames
    c.fillStyle = "rgb(150,112,62)";
    for (const [x, y, w, h] of SEA_HOLES) {
      for (let k = x + 30; k < x + w - 20; k += 40) {
        c.beginPath();
        c.arc(k, y + h + 12, 3.5, 0, 7);
        c.fill();
      }
    }
    // wall light on the right
    c.fillStyle = glowColor(lampK);
    c.beginPath();
    c.arc(1560, 420, 16, 0, 7);
    c.fill();
    // rolled charts leaning on the left
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate(120 + i * 34, 880);
      c.rotate(-0.25 + i * 0.08);
      c.fillStyle = i % 2 ? "rgb(200,182,140)" : "rgb(178,160,122)";
      c.beginPath();
      c.roundRect(-14, -240, 28, 240, 12);
      c.fill();
      c.restore();
    }
    // the desk
    rects(c, "rgb(70,46,32)", [[320, 716, 960, 184]]);
    rects(c, "rgba(0,0,0,.22)", [[360, 760, 400, 3], [840, 760, 400, 3]]);
    rects(c, "rgb(104,70,48)", [[300, 690, 1000, 26]]);
    rects(c, "rgba(255,230,200,.16)", [[300, 690, 1000, 2]]);
    // chart spread on the desk
    c.fillStyle = "rgb(200,184,146)";
    c.beginPath();
    c.moveTo(620, 676);
    c.lineTo(920, 672);
    c.lineTo(940, 692);
    c.lineTo(600, 692);
    c.fill();
    // brass lamp
    rects(c, "rgb(150,112,62)", [[466, 630, 8, 60], [440, 684, 60, 8]]);
    c.fillStyle = glowColor(lampK, "rgb(120,140,110)");
    c.beginPath();
    c.moveTo(430, 584);
    c.lineTo(510, 584);
    c.lineTo(530, 632);
    c.lineTo(410, 632);
    c.fill();
    // globe and a brass instrument
    const gl = c.createRadialGradient(1088, 626, 6, 1100, 640, 42);
    gl.addColorStop(0, "rgb(120,150,170)");
    gl.addColorStop(1, "rgb(60,70,64)");
    c.fillStyle = gl;
    c.beginPath();
    c.arc(1100, 640, 40, 0, 7);
    c.fill();
    c.strokeStyle = "rgb(150,112,62)";
    c.lineWidth = 4;
    c.beginPath();
    c.arc(1100, 640, 48, 1.9, 4.4);
    c.moveTo(1200, 690);
    c.lineTo(1230, 620);
    c.lineTo(1260, 690);
    c.moveTo(1200, 660);
    c.arc(1230, 690, 30, Math.PI, 2 * Math.PI);
    c.stroke();
    rects(c, "rgb(150,112,62)", [[1080, 682, 40, 8]]);
  },
};

export const CODE_ROOMS = { newyork, tokyo, greenhouse, train, observatory, alps, iceland, kyoto, deepsea } satisfies Record<string, CodeRoomDef>;
export type CodeRoomId = keyof typeof CODE_ROOMS;
