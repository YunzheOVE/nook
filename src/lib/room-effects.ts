// Brings a still room picture to life on a canvas: weather on the glass, flickering lamps,
// lights that switch on as the session goes on, fireflies, stars, steam and a slow dusk-to-night shift.
import type { Rect, RoomEffects } from "@/rooms";

export type FrameState = { progress: number; rest: boolean; lit: boolean; still: boolean };

const TAU = Math.PI * 2;
let seed = 3;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const rand = (a: number, b: number) => a + rnd() * (b - a);

function glow(c: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, a: number) {
  if (r <= 0 || a <= 0) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}

/** The warm, bright pixels inside `areas`, as a sharp layer and a soft (downscaled) glow layer. */
function lightsLayer(img: HTMLImageElement, areas: Rect[]) {
  const iw = img.naturalWidth, ih = img.naturalHeight;
  const sharp = document.createElement("canvas");
  sharp.width = iw;
  sharp.height = ih;
  const o = sharp.getContext("2d")!;
  o.drawImage(img, 0, 0);
  const d = o.getImageData(0, 0, iw, ih), px = d.data;
  const boxes = areas.map(([x0, y0, x1, y1]) => [x0 * iw, y0 * ih, x1 * iw, y1 * ih]);
  for (let y = 0; y < ih; y++) {
    for (let x = 0; x < iw; x++) {
      const i = (y * iw + x) * 4, R = px[i], G = px[i + 1], B = px[i + 2];
      const inside = boxes.some(([a, b, c, e]) => x >= a && x <= c && y >= b && y <= e);
      px[i + 3] = inside && (R + G + B) / 3 > 150 && R > G && G > B && R - B > 40 ? 255 : 0;
    }
  }
  o.putImageData(d, 0, 0);
  const soft = document.createElement("canvas");
  soft.width = Math.ceil(iw / 5);
  soft.height = Math.ceil(ih / 5);
  soft.getContext("2d")!.drawImage(sharp, 0, 0, soft.width, soft.height);
  return { sharp, soft };
}

export function createRoomScene(ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement, fx: RoomEffects = {}) {
  seed = 9;
  const lights = fx.ignite?.length ? lightsLayer(img, fx.ignite) : null;
  const drops = Array.from({ length: 160 }, () => ({ x: rnd(), y: rnd(), s: rand(0.6, 1.6) }));
  const sliders = Array.from({ length: 9 }, () => ({ x: rnd(), y: rnd(), v: rand(0.03, 0.08), s: rand(1, 1.6) }));
  const flakes = Array.from({ length: 140 }, () => ({ x: rnd(), y: rnd(), z: rnd() }));
  const flies = Array.from({ length: 70 }, () => ({ x: rnd(), y: rand(0.1, 0.95), ph: rand(0, TAU), sp: rand(0.2, 0.6), k: rnd() }));
  const stars = Array.from({ length: 160 }, () => ({ a: rand(0, TAU), rr: Math.sqrt(rnd()), ph: rand(0, TAU), s: rand(0.5, 1.6) }));
  let poleAt = 0, pole = -1, shootAt = 2, shoot: { t0: number; x: number; y: number } | null = null;

  // The picture covers the canvas, slightly zoomed so the camera can drift without showing edges.
  const s = Math.max(W / img.naturalWidth, H / img.naturalHeight) * 1.05;
  const iw = img.naturalWidth * s, ih = img.naturalHeight * s;

  return {
    frame(t: number, dt: number, { progress, rest, lit, still }: FrameState) {
      const p = rest ? 0 : Math.min(1, Math.max(0, 1 - progress)); // 0 at the start of focus, 1 at the end
      const calm = rest ? 0.4 : 1;
      if (still) dt = 0;
      const tm = still ? 0 : t;
      let ox = (W - iw) / 2 + Math.sin(tm * 0.07) * W * 0.008;
      let oy = (H - ih) / 2 + Math.cos(tm * 0.05) * H * 0.008;
      if (fx.sway && !still) {
        oy += Math.sin(t * 2.4) * 1.2 + Math.sin(t * 5.1) * 0.5;
        ox += Math.sin(t * 1.3) * 0.6;
      }
      const P = (nx: number, ny: number): [number, number] => [ox + nx * iw, oy + ny * ih];
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(img, ox, oy, iw, ih);

      if (fx.stars) {
        const [cx, cy, rx, ry] = fx.stars.dome, [ex, ey] = P(cx, cy);
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(ex, ey, rx * iw, ry * ih, 0, Math.PI, TAU);
        ctx.clip();
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = 0.15 + 0.55 * p;
        ctx.drawImage(img, ox, oy, iw, ih);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "lighter";
        for (const st of stars) {
          const tw = 0.5 + 0.5 * Math.sin(tm * (1.5 + st.s) + st.ph);
          glow(ctx, ex + Math.cos(st.a) * st.rr * rx * iw, ey - Math.abs(Math.sin(st.a)) * st.rr * ry * ih, st.s * 2.2, "230,235,255", 0.5 * tw * (0.5 + 0.5 * p));
        }
        if (!still && t > shootAt) {
          shootAt = t + rand(3, 7);
          shoot = { t0: t, x: rand(0.3, 0.7), y: rand(0.05, 0.2) };
        }
        if (shoot && t - shoot.t0 < 0.9) {
          const k = (t - shoot.t0) / 0.9, [sx, sy] = P(shoot.x + k * 0.18, shoot.y + k * 0.1);
          const g = ctx.createLinearGradient(sx - 60, sy - 33, sx, sy);
          g.addColorStop(0, "rgba(255,255,255,0)");
          g.addColorStop(1, `rgba(255,255,255,${0.9 * (1 - k)})`);
          ctx.strokeStyle = g;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(sx - 60, sy - 33);
          ctx.lineTo(sx, sy);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (fx.windows?.length) {
        ctx.save();
        ctx.beginPath();
        for (const [x0, y0, x1, y1] of fx.windows) {
          const [a, b] = P(x0, y0), [c, d] = P(x1, y1);
          ctx.rect(a, b, c - a, d - b);
        }
        ctx.clip();
        if (fx.snow) {
          ctx.fillStyle = "rgba(240,244,255,.8)";
          for (const f of flakes) {
            if (fx.snow === "streak") {
              f.x -= (0.35 + f.z * 0.9) * dt * calm;
              f.y += 0.05 * dt * calm;
            } else {
              f.y += (0.04 + f.z * 0.08) * dt * calm;
              f.x += Math.sin(tm * 0.7 + f.z * 9) * 0.004 * dt;
            }
            if (f.x < -0.02) { f.x = 1.02; f.y = rnd(); }
            if (f.y > 1.02) { f.y = -0.02; f.x = rnd(); }
            const [x, y] = P(f.x, f.y);
            ctx.globalAlpha = 0.35 + f.z * 0.5;
            if (fx.snow === "streak") ctx.fillRect(x, y, (6 + f.z * 22) * calm + 1, 1 + f.z * 1.2);
            else { ctx.beginPath(); ctx.arc(x, y, 0.8 + f.z * 1.8, 0, TAU); ctx.fill(); }
          }
          ctx.globalAlpha = 1;
        }
        if (fx.poles && !rest && !still && t > poleAt) {
          poleAt = t + rand(1.5, 4);
          pole = t;
        }
        if (pole >= 0 && t - pole < 0.45) {
          const k = (t - pole) / 0.45, [x] = P(0.75 - k * 0.5, 0), [, y0] = P(0, 0.05), [, y1] = P(0, 0.56);
          ctx.fillStyle = "rgba(10,12,20,.75)";
          ctx.fillRect(x, y0, iw * 0.012, y1 - y0);
          ctx.fillStyle = "rgba(10,12,20,.25)";
          ctx.fillRect(x + iw * 0.012, y0, iw * 0.03, y1 - y0);
        }
        if (fx.rain) {
          for (const d of drops) {
            const [x, y] = P(d.x, d.y), rr = d.s * iw * 0.0025;
            const g = ctx.createRadialGradient(x - rr * 0.3, y - rr * 0.4, 0, x, y, rr);
            g.addColorStop(0, "rgba(255,255,255,.5)");
            g.addColorStop(1, "rgba(255,255,255,.04)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(x, y, rr, 0, TAU);
            ctx.fill();
          }
          for (const sl of sliders) {
            sl.y += sl.v * dt * calm * (0.5 + Math.abs(Math.sin(t * 1.7 + sl.x * 20)));
            if (sl.y > 0.75) { sl.y = rand(-0.2, 0); sl.x = rnd(); }
            const [x, y] = P(sl.x, sl.y), rr = sl.s * iw * 0.004;
            const g = ctx.createLinearGradient(0, y - ih * 0.12, 0, y);
            g.addColorStop(0, "rgba(220,230,255,0)");
            g.addColorStop(1, "rgba(220,230,255,.22)");
            ctx.strokeStyle = g;
            ctx.lineWidth = rr * 0.7;
            ctx.beginPath();
            ctx.moveTo(x, y - ih * 0.12);
            ctx.lineTo(x, y);
            ctx.stroke();
            ctx.fillStyle = "rgba(235,240,255,.45)";
            ctx.beginPath();
            ctx.arc(x, y, rr, 0, TAU);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      // Dusk at the start of a session, deep blue by the end, warmer again on a break.
      const night = rest ? 0.15 : p;
      ctx.globalCompositeOperation = "soft-light";
      ctx.fillStyle = `rgba(255,150,90,${0.35 * (1 - night)})`;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "multiply";
      ctx.fillStyle = `rgba(40,50,110,${0.4 * night})`;
      ctx.fillRect(0, 0, W, H);

      ctx.globalCompositeOperation = "lighter";
      if (lights) {
        const on = rest ? 0.9 : Math.min(1, p * 1.25);
        ctx.globalAlpha = on * (0.85 + 0.15 * Math.sin(tm * 7));
        ctx.drawImage(lights.soft, ox, oy, iw, ih);
        ctx.globalAlpha = on * 0.6;
        ctx.drawImage(lights.sharp, ox, oy, iw, ih);
        ctx.globalAlpha = 1;
      }
      for (const [lx, ly, lr] of fx.lamps ?? []) {
        const f = 0.85 + 0.08 * Math.sin(tm * 9 + lx * 30) + 0.07 * Math.sin(tm * 5.3 + ly * 20), [x, y] = P(lx, ly);
        glow(ctx, x, y, lr * iw * f, "255,180,100", 0.22 * (rest ? 1.3 : lit ? 1.1 : 1));
      }
      if (fx.fireflies) {
        const n = Math.round(12 + 58 * (rest ? 0.6 : p));
        for (let i = 0; i < n; i++) {
          const f = flies[i];
          f.x += Math.cos(tm * f.sp + f.ph) * 0.0006 * calm * (dt > 0 ? 1 : 0);
          f.y += Math.sin(tm * f.sp * 1.3 + f.ph) * 0.0005 * calm * (dt > 0 ? 1 : 0);
          const blink = still ? 0.7 : Math.max(0, Math.sin(t * (0.8 + f.k) + f.ph)), [x, y] = P(f.x, f.y);
          glow(ctx, x, y, 7 + f.k * 5, "220,255,130", 0.7 * blink);
        }
      }
      if (fx.steam) {
        ctx.globalCompositeOperation = "screen";
        for (let i = 0; i < 4; i++) {
          const k = (tm * 0.18 + i / 4) % 1;
          const [x, y] = P(fx.steam[0] + Math.sin(tm * 1.3 + i) * 0.006 * (1 + k * 3), fx.steam[1] - k * 0.22);
          glow(ctx, x, y, 10 + k * 26, "235,235,240", 0.16 * (1 - k));
        }
      }
      ctx.globalCompositeOperation = "source-over";
      // a soft vignette keeps the eye in the room and the clock readable
      const v = ctx.createRadialGradient(W / 2, H * 0.42, H * 0.35, W / 2, H * 0.5, W * 0.75);
      v.addColorStop(0, "rgba(0,0,0,0)");
      v.addColorStop(1, "rgba(0,0,0,.35)");
      ctx.fillStyle = v;
      ctx.fillRect(0, 0, W, H);
    },
  };
}
