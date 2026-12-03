// Linocut companion pets for the Snow Cabin (Cat, Dog, Owl).
// Drawn in two lightweight passes per frame:
//  1. `drawPet` (before night/moonlight/stove/lantern) so room lighting falls naturally on the pet.
//  2. `drawPetWarmth` (after lantern, before paper grain) for soft eye catchlights and the warm
//     affection glow + carved hearts when you pet your companion.
import { PET_INDEX } from "../../core/pet.ts";
import { BLACK, INK2, OCHRE, PAPER, RUST, clamp, lerp, lightPool, rgba, type Ctx } from "../ink.ts";
import type { StoryFrame } from "../types.ts";
import type { Geometry } from "./layout.ts";

const v = (f: StoryFrame, k: string) => f[k] ?? 0;

/** Smooth 0..1 blink factor (1 = closed) that happens gently every `period` seconds; 0 when t === 0. */
function blinkAt(t: number, period: number, offset = 0): number {
  if (t <= 0) return 0;
  const phase = ((t + offset) % period) / period;
  // Brief, soft slow blink near the end of each cycle
  if (phase < 0.93) return 0;
  const u = (phase - 0.93) / 0.07;
  return Math.sin(u * Math.PI);
}

/** Draws a crisp carved heart centered at (x, y) with radius r. */
function drawHeart(c: Ctx, x: number, y: number, r: number, fill: string, alpha: number) {
  if (alpha <= 0.02 || r <= 0.5) return;
  c.save();
  c.globalAlpha = alpha;
  c.beginPath();
  c.moveTo(x, y + r * 0.72);
  c.bezierCurveTo(x - r * 1.15, y + r * 0.05, x - r * 0.95, y - r * 0.85, x, y - r * 0.22);
  c.bezierCurveTo(x + r * 0.95, y - r * 0.85, x + r * 1.15, y + r * 0.05, x, y + r * 0.72);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = BLACK;
  c.lineWidth = Math.max(1, r * 0.22);
  c.lineJoin = "round";
  c.stroke();
  c.restore();
}

/** Cozy oval floor cushion resting on the rust rug (for cat & dog). */
function drawCushion(c: Ctx, x: number, y: number, ps: number, lw: number) {
  // Grounding shadow
  c.fillStyle = rgba(BLACK, 0.34);
  c.beginPath();
  c.ellipse(x, y + ps * 0.08, ps * 0.6, ps * 0.16, 0, 0, Math.PI * 2);
  c.fill();

  // Cushion body
  c.fillStyle = "#262d5a";
  c.strokeStyle = BLACK;
  c.lineWidth = lw;
  c.beginPath();
  c.ellipse(x, y + ps * 0.01, ps * 0.56, ps * 0.16, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Warm ochre top piping
  c.fillStyle = "#313a70";
  c.beginPath();
  c.ellipse(x, y - ps * 0.01, ps * 0.48, ps * 0.11, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = rgba(OCHRE, 0.75);
  c.lineWidth = Math.max(1, lw * 0.65);
  c.beginPath();
  c.ellipse(x, y - ps * 0.005, ps * 0.49, ps * 0.115, 0, 0.15, Math.PI - 0.15);
  c.stroke();

  // Carved paper stitches along the cushion edge
  c.strokeStyle = rgba(PAPER, 0.48);
  c.lineWidth = Math.max(1, ps * 0.018);
  c.lineCap = "round";
  for (let i = -2; i <= 2; i++) {
    const a = Math.PI * 0.5 + i * 0.28;
    const sx = x + Math.cos(a) * ps * 0.44;
    const sy = y + ps * 0.015 + Math.sin(a) * ps * 0.11;
    c.beginPath();
    c.moveTo(sx - ps * 0.024, sy);
    c.lineTo(sx + ps * 0.024, sy);
    c.stroke();
  }
}

/** Shared eye helper for happy (^ ^), sleeping (︶ ︶), or open blinking eyes. */
function drawExpressionEyes(
  c: Ctx,
  ex: number,
  ey: number,
  spread: number,
  r: number,
  lw: number,
  happy: number,
  asleep: number,
  blink: number,
  iris: string,
  slitPupil: boolean,
) {
  for (const dir of [-1, 1]) {
    const x = ex + dir * spread;
    if (happy > 0.35) {
      // Blissful closed smile eyes (^ ^)
      c.strokeStyle = BLACK;
      c.lineWidth = Math.max(1.4, lw * 0.95);
      c.lineCap = "round";
      c.beginPath();
      c.arc(x, ey + r * 0.35, r * 0.95, Math.PI * 1.16, Math.PI * 1.84);
      c.stroke();
    } else if (asleep > 0.55 || blink > 0.65) {
      // Peaceful downward curved sleeping/blinking eyes (︶ ︶)
      c.strokeStyle = BLACK;
      c.lineWidth = Math.max(1.3, lw * 0.85);
      c.lineCap = "round";
      c.beginPath();
      c.arc(x, ey - r * 0.25, r * 0.9, Math.PI * 0.18, Math.PI * 0.82);
      c.stroke();
    } else {
      const openScale = clamp(1 - blink * 1.3, 0.25, 1);
      c.fillStyle = iris;
      c.strokeStyle = BLACK;
      c.lineWidth = Math.max(1, lw * 0.65);
      c.beginPath();
      c.ellipse(x, ey, r, r * openScale, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Pupil
      c.fillStyle = BLACK;
      c.beginPath();
      if (slitPupil) {
        c.ellipse(x, ey, r * 0.36, r * 0.72 * openScale, 0, 0, Math.PI * 2);
      } else {
        c.arc(x, ey, r * 0.56 * openScale, 0, Math.PI * 2);
      }
      c.fill();

      // Crisp paper catchlight
      c.fillStyle = PAPER;
      c.beginPath();
      c.arc(x - r * 0.26, ey - r * 0.24 * openScale, Math.max(0.8, r * 0.24), 0, Math.PI * 2);
      c.fill();
    }
  }
}

// ---- 1. Cabin Cat ----

function drawCat(c: Ctx, x: number, y: number, ps: number, f: StoryFrame, t: number) {
  const lw = clamp(ps * 0.024, 1.3, 2.2);
  const pet = v(f, "pet");
  const rest = v(f, "steam");
  const paused = v(f, "paused");
  const sleep = v(f, "petSleep") * (1 - 0.85 * paused);
  const breath = t > 0 ? Math.sin(t * lerp(1.5, 1.0, sleep)) * ps * lerp(0.013, 0.019, sleep) : 0;
  const tailFreq = lerp(1.4, 3.2, Math.max(pet, rest * 0.6));
  const tailWag = t > 0 ? Math.sin(t * tailFreq) * (1 - sleep * 0.7) : 0;

  drawCushion(c, x, y, ps, lw);

  // Tail sweeping around the right side of the body
  const tailLift = (pet * 0.22 + rest * 0.1) * ps;
  c.save();
  c.strokeStyle = BLACK;
  c.lineWidth = ps * 0.13 + lw * 1.4;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x + ps * 0.3, y - ps * 0.08);
  c.bezierCurveTo(
    x + ps * 0.56,
    y - ps * 0.02 - tailLift * 0.4,
    x + ps * 0.52 + tailWag * ps * 0.05,
    y - ps * 0.32 - tailLift,
    x + ps * 0.34 + tailWag * ps * 0.09,
    y - ps * 0.36 - tailLift - tailWag * ps * 0.04,
  );
  c.stroke();

  c.strokeStyle = "#d9923b";
  c.lineWidth = ps * 0.115;
  c.stroke();

  // Cream tail tip
  const tipX = x + ps * 0.34 + tailWag * ps * 0.09;
  const tipY = y - ps * 0.36 - tailLift - tailWag * ps * 0.04;
  c.fillStyle = PAPER;
  c.strokeStyle = BLACK;
  c.lineWidth = lw * 0.8;
  c.beginPath();
  c.arc(tipX, tipY, ps * 0.056, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.restore();

  // Plump curled/loafed cat body
  const bodyTop = y - ps * 0.36 - breath + sleep * ps * 0.05;
  c.fillStyle = "#d9923b";
  c.strokeStyle = BLACK;
  c.lineWidth = lw;
  c.beginPath();
  c.moveTo(x - ps * 0.34, y - ps * 0.01);
  c.bezierCurveTo(x - ps * 0.38, bodyTop + ps * 0.06, x - ps * 0.08, bodyTop - ps * 0.04, x + ps * 0.16, bodyTop + ps * 0.02);
  c.bezierCurveTo(x + ps * 0.38, bodyTop + ps * 0.08, x + ps * 0.4, y - ps * 0.08, x + ps * 0.32, y + ps * 0.01);
  c.quadraticCurveTo(x, y + ps * 0.06, x - ps * 0.34, y - ps * 0.01);
  c.closePath();
  c.fill();
  c.stroke();

  // Warm rust tabby stripes along the back
  c.strokeStyle = "#8f3d2c";
  c.lineWidth = Math.max(1.5, ps * 0.042);
  c.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const sx = x + ps * (0.0 + i * 0.11);
    const sy = bodyTop + ps * (0.04 + i * 0.03);
    c.beginPath();
    c.moveTo(sx, sy);
    c.quadraticCurveTo(sx + ps * 0.03, sy + ps * 0.09, sx - ps * 0.01, sy + ps * 0.15);
    c.stroke();
  }

  // Soft cream chest bib
  c.fillStyle = PAPER;
  c.beginPath();
  c.ellipse(x - ps * 0.15, y - ps * 0.1, ps * 0.13, ps * 0.11, -0.1, 0, Math.PI * 2);
  c.fill();

  // Tucked front paws
  c.fillStyle = PAPER;
  c.strokeStyle = BLACK;
  c.lineWidth = lw * 0.85;
  for (const pxOff of [-0.24, -0.08]) {
    c.beginPath();
    c.ellipse(x + ps * pxOff, y + ps * 0.01, ps * 0.075, ps * 0.045, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }

  // Head (tucks down gently when napping, lifts & tilts slightly when petted or paused)
  const hx = x - ps * 0.17;
  const hy = y - ps * lerp(0.39, 0.27, sleep) - pet * ps * 0.035 - breath * 0.6;
  const tilt = paused * 0.11 + pet * (t > 0 ? Math.sin(t * 2.4) * 0.05 : 0.04) - sleep * 0.06;

  c.save();
  c.translate(hx, hy);
  c.rotate(tilt);

  // Pointed carved ears
  const earRelax = sleep * 0.16;
  for (const dir of [-1, 1]) {
    c.save();
    c.rotate(dir * earRelax);
    c.fillStyle = "#d9923b";
    c.strokeStyle = BLACK;
    c.lineWidth = lw;
    c.beginPath();
    c.moveTo(dir * ps * 0.05, -ps * 0.14);
    c.lineTo(dir * ps * 0.21, -ps * 0.31);
    c.lineTo(dir * ps * 0.22, -ps * 0.08);
    c.closePath();
    c.fill();
    c.stroke();

    // Inner ear warm rust
    c.fillStyle = RUST;
    c.beginPath();
    c.moveTo(dir * ps * 0.09, -ps * 0.14);
    c.lineTo(dir * ps * 0.18, -ps * 0.25);
    c.lineTo(dir * ps * 0.18, -ps * 0.11);
    c.closePath();
    c.fill();
    c.restore();
  }

  // Head silhouette
  c.fillStyle = "#e2a145";
  c.strokeStyle = BLACK;
  c.lineWidth = lw;
  c.beginPath();
  c.ellipse(0, 0, ps * 0.22, ps * 0.185, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Forehead tabby M-ticks
  c.strokeStyle = "#8f3d2c";
  c.lineWidth = Math.max(1.2, ps * 0.025);
  c.lineCap = "round";
  for (const d of [-1, 0, 1]) {
    c.beginPath();
    c.moveTo(d * ps * 0.045, -ps * 0.155);
    c.lineTo(d * ps * 0.032, -ps * 0.095);
    c.stroke();
  }

  // Soft cream muzzle
  c.fillStyle = PAPER;
  c.beginPath();
  c.ellipse(0, ps * 0.065, ps * 0.115, ps * 0.072, 0, 0, Math.PI * 2);
  c.fill();

  // Rosy warmth blush when petted
  if (pet > 0.15) {
    c.fillStyle = rgba(RUST, 0.55 * pet);
    for (const dir of [-1, 1]) {
      c.beginPath();
      c.ellipse(dir * ps * 0.135, ps * 0.045, ps * 0.036, ps * 0.02, 0, 0, Math.PI * 2);
      c.fill();
    }
  }

  // Eyes
  const blink = blinkAt(t, 6.4, 1.2);
  drawExpressionEyes(c, 0, -ps * 0.015, ps * 0.085, ps * 0.036, lw, pet, sleep, blink, "#f6efdf", true);

  // Tiny rust nose & gentle smile
  c.fillStyle = RUST;
  c.beginPath();
  c.moveTo(-ps * 0.028, ps * 0.032);
  c.lineTo(ps * 0.028, ps * 0.032);
  c.lineTo(0, ps * 0.062);
  c.closePath();
  c.fill();

  c.strokeStyle = BLACK;
  c.lineWidth = Math.max(1, lw * 0.65);
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(0, ps * 0.06);
  c.quadraticCurveTo(-ps * 0.025, ps * 0.095, -ps * 0.052, ps * 0.078);
  c.moveTo(0, ps * 0.06);
  c.quadraticCurveTo(ps * 0.025, ps * 0.095, ps * 0.052, ps * 0.078);
  c.stroke();

  // Whiskers
  c.strokeStyle = rgba(BLACK, 0.72);
  c.lineWidth = Math.max(0.9, ps * 0.014);
  for (const dir of [-1, 1]) {
    c.beginPath();
    c.moveTo(dir * ps * 0.13, ps * 0.035);
    c.lineTo(dir * ps * 0.29, ps * 0.015);
    c.moveTo(dir * ps * 0.13, ps * 0.068);
    c.lineTo(dir * ps * 0.28, ps * 0.082);
    c.stroke();
  }

  c.restore();
}

// ---- 2. Hearth Dog ----

function drawDog(c: Ctx, x: number, y: number, ps: number, f: StoryFrame, t: number) {
  const lw = clamp(ps * 0.024, 1.3, 2.2);
  const pet = v(f, "pet");
  const rest = v(f, "steam");
  const paused = v(f, "paused");
  const sleep = v(f, "petSleep") * (1 - 0.85 * paused);
  const breath = t > 0 ? Math.sin(t * lerp(1.6, 1.05, sleep)) * ps * lerp(0.014, 0.02, sleep) : 0;
  const wagSpeed = lerp(2.2, 6.2, Math.max(pet, rest * 0.55));
  const wagAmp = (0.04 + pet * 0.12 + rest * 0.05) * (1 - sleep * 0.85);
  const wag = t > 0 ? Math.sin(t * wagSpeed) * wagAmp : pet * 0.07;

  drawCushion(c, x, y, ps, lw);

  // Fluffy wagging tail to the right
  c.save();
  c.translate(x + ps * 0.34, y - ps * 0.12);
  c.rotate(-0.35 + wag * 3.6 - pet * 0.25);
  c.fillStyle = "#b86736";
  c.strokeStyle = BLACK;
  c.lineWidth = lw;
  c.beginPath();
  c.moveTo(0, ps * 0.04);
  c.quadraticCurveTo(ps * 0.22, -ps * 0.02, ps * 0.24, -ps * 0.2);
  c.quadraticCurveTo(ps * 0.12, -ps * 0.22, 0, -ps * 0.06);
  c.closePath();
  c.fill();
  c.stroke();
  // Cream tail tip
  c.fillStyle = PAPER;
  c.beginPath();
  c.arc(ps * 0.2, -ps * 0.17, ps * 0.055, 0, Math.PI * 2);
  c.fill();
  c.restore();

  // Warm resting hound body
  const bodyTop = y - ps * 0.36 - breath + sleep * ps * 0.05;
  c.fillStyle = "#b86736";
  c.strokeStyle = BLACK;
  c.lineWidth = lw;
  c.beginPath();
  c.moveTo(x - ps * 0.34, y + ps * 0.01);
  c.bezierCurveTo(x - ps * 0.38, bodyTop + ps * 0.05, x - ps * 0.05, bodyTop - ps * 0.05, x + ps * 0.2, bodyTop + ps * 0.02);
  c.bezierCurveTo(x + ps * 0.42, bodyTop + ps * 0.08, x + ps * 0.42, y - ps * 0.06, x + ps * 0.34, y + ps * 0.02);
  c.quadraticCurveTo(x, y + ps * 0.06, x - ps * 0.34, y + ps * 0.01);
  c.closePath();
  c.fill();
  c.stroke();

  // Darker rust saddle patch on back
  c.fillStyle = "#873e25";
  c.beginPath();
  c.ellipse(x + ps * 0.12, bodyTop + ps * 0.11, ps * 0.18, ps * 0.085, 0.15, 0, Math.PI * 2);
  c.fill();

  // Cream chest ruff
  c.fillStyle = PAPER;
  c.beginPath();
  c.ellipse(x - ps * 0.16, y - ps * 0.12, ps * 0.14, ps * 0.12, -0.05, 0, Math.PI * 2);
  c.fill();

  // Front paws resting forward on the cushion
  c.fillStyle = PAPER;
  c.strokeStyle = BLACK;
  c.lineWidth = lw * 0.85;
  for (const pxOff of [-0.27, -0.07]) {
    c.beginPath();
    c.ellipse(x + ps * pxOff, y + ps * 0.02, ps * 0.09, ps * 0.048, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }

  // Head
  const hx = x - ps * 0.18;
  const hy = y - ps * lerp(0.41, 0.26, sleep) - pet * ps * 0.03 - breath * 0.6;
  const tilt = paused * 0.13 + pet * (t > 0 ? Math.sin(t * 2.8) * 0.06 : 0.05) - sleep * 0.08;

  c.save();
  c.translate(hx, hy);
  c.rotate(tilt);

  // Floppy carved ears (behind head edges, perk slightly when alert/petted)
  const earLift = (pet * 0.14 + paused * 0.12 + rest * 0.08 - sleep * 0.12);
  for (const dir of [-1, 1]) {
    c.save();
    c.translate(dir * ps * 0.18, -ps * 0.09);
    c.rotate(dir * (0.28 - earLift));
    c.fillStyle = "#7a3620";
    c.strokeStyle = BLACK;
    c.lineWidth = lw;
    c.beginPath();
    c.ellipse(dir * ps * 0.04, ps * 0.11, ps * 0.082, ps * 0.155, dir * 0.12, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();
  }

  // Head shape
  c.fillStyle = "#c8763e";
  c.strokeStyle = BLACK;
  c.lineWidth = lw;
  c.beginPath();
  c.ellipse(0, -ps * 0.01, ps * 0.22, ps * 0.19, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Cute cream brow dots
  c.fillStyle = PAPER;
  for (const dir of [-1, 1]) {
    c.beginPath();
    c.ellipse(dir * ps * 0.075, -ps * 0.1, ps * 0.032, ps * 0.018, dir * 0.2, 0, Math.PI * 2);
    c.fill();
  }

  // Cream muzzle
  c.fillStyle = PAPER;
  c.strokeStyle = BLACK;
  c.lineWidth = lw * 0.7;
  c.beginPath();
  c.ellipse(0, ps * 0.068, ps * 0.125, ps * 0.088, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Warm cheek blush when petted
  if (pet > 0.15) {
    c.fillStyle = rgba(RUST, 0.5 * pet);
    for (const dir of [-1, 1]) {
      c.beginPath();
      c.ellipse(dir * ps * 0.14, ps * 0.04, ps * 0.035, ps * 0.02, 0, 0, Math.PI * 2);
      c.fill();
    }
  }

  // Eyes
  const blink = blinkAt(t, 5.8, 2.1);
  drawExpressionEyes(c, 0, -ps * 0.032, ps * 0.085, ps * 0.035, lw, pet, sleep, blink, "#3a2219", false);

  // Dark button nose
  c.fillStyle = BLACK;
  c.beginPath();
  c.ellipse(0, ps * 0.028, ps * 0.048, ps * 0.034, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = rgba(PAPER, 0.6);
  c.beginPath();
  c.arc(-ps * 0.014, ps * 0.02, Math.max(0.8, ps * 0.01), 0, Math.PI * 2);
  c.fill();

  // Gentle smile & happy little rust tongue when petted or on a break
  c.strokeStyle = BLACK;
  c.lineWidth = Math.max(1, lw * 0.65);
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(0, ps * 0.062);
  c.quadraticCurveTo(-ps * 0.03, ps * 0.105, -ps * 0.06, ps * 0.086);
  c.moveTo(0, ps * 0.062);
  c.quadraticCurveTo(ps * 0.03, ps * 0.105, ps * 0.06, ps * 0.086);
  c.stroke();

  if ((pet > 0.35 || (rest > 0.5 && sleep < 0.3)) && sleep < 0.4) {
    c.fillStyle = RUST;
    c.strokeStyle = BLACK;
    c.lineWidth = Math.max(0.9, lw * 0.55);
    c.beginPath();
    c.ellipse(0, ps * 0.115, ps * 0.032, ps * 0.036, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }

  c.restore();
}

// ---- 3. Snow Owl ----

function drawOwl(c: Ctx, x: number, y: number, ps: number, f: StoryFrame, t: number) {
  const lw = clamp(ps * 0.024, 1.3, 2.2);
  const pet = v(f, "pet");
  const rest = v(f, "steam");
  const paused = v(f, "paused");
  const sleep = v(f, "petSleep") * (1 - 0.85 * paused);
  const breath = t > 0 ? Math.sin(t * lerp(1.3, 0.9, sleep)) * ps * lerp(0.012, 0.018, sleep) : 0;
  const fluff = pet * 0.07 + sleep * 0.05;

  // Grounding shadow
  c.fillStyle = rgba(BLACK, 0.34);
  c.beginPath();
  c.ellipse(x, y + ps * 0.09, ps * 0.46, ps * 0.12, 0, 0, Math.PI * 2);
  c.fill();

  // Carved wooden hearth footstool / perch
  c.fillStyle = "#3a2219";
  c.strokeStyle = BLACK;
  c.lineWidth = lw * 0.9;
  for (const lx of [-0.26, 0.2]) {
    c.beginPath();
    c.rect(x + ps * lx, y - ps * 0.06, ps * 0.075, ps * 0.14);
    c.fill();
    c.stroke();
  }
  c.fillStyle = "#5a3324";
  c.beginPath();
  c.roundRect(x - ps * 0.38, y - ps * 0.13, ps * 0.76, ps * 0.1, ps * 0.04);
  c.fill();
  c.stroke();
  // Warm ochre wood grain highlight
  c.strokeStyle = rgba(OCHRE, 0.55);
  c.lineWidth = Math.max(1, ps * 0.016);
  c.beginPath();
  c.moveTo(x - ps * 0.28, y - ps * 0.085);
  c.lineTo(x + ps * 0.26, y - ps * 0.085);
  c.stroke();

  // Little ochre talons gripping the perch
  c.strokeStyle = OCHRE;
  c.lineWidth = Math.max(1.4, ps * 0.032);
  c.lineCap = "round";
  for (const fx of [-0.1, 0.1]) {
    for (const toe of [-0.032, 0, 0.032]) {
      c.beginPath();
      c.moveTo(x + ps * fx, y - ps * 0.15);
      c.lineTo(x + ps * (fx + toe), y - ps * 0.09);
      c.stroke();
    }
  }

  // Plump owl torso
  const cy = y - ps * 0.37 - breath * 0.5 + sleep * ps * 0.03;
  const rx = ps * (0.27 + fluff);
  const ry = ps * (0.26 - sleep * 0.02 + breath / ps * 0.4);

  // Folded slate-indigo wings on each side (puff slightly outward when petted!)
  const wingSpread = pet * 0.14 + (rest > 0.5 && t > 0 ? Math.max(0, Math.sin(t * 1.1)) * 0.05 : 0);
  for (const dir of [-1, 1]) {
    c.save();
    c.translate(x + dir * (rx * 0.85), cy - ps * 0.02);
    c.rotate(dir * (-0.12 - wingSpread));
    c.fillStyle = INK2;
    c.strokeStyle = BLACK;
    c.lineWidth = lw;
    c.beginPath();
    c.ellipse(0, ps * 0.06, ps * 0.105, ps * 0.21, dir * 0.1, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    // Carved paper wing flecks
    c.strokeStyle = rgba(PAPER, 0.6);
    c.lineWidth = Math.max(1, ps * 0.018);
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.moveTo(dir * ps * -0.02, ps * (-0.03 + i * 0.075));
      c.lineTo(dir * ps * 0.04, ps * (0.0 + i * 0.075));
      c.stroke();
    }
    c.restore();
  }

  // Snow-paper belly
  c.fillStyle = PAPER;
  c.strokeStyle = BLACK;
  c.lineWidth = lw;
  c.beginPath();
  c.ellipse(x, cy, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Carved feather scallops on the owl's chest
  c.strokeStyle = rgba(INK2, 0.55);
  c.lineWidth = Math.max(1, ps * 0.02);
  c.lineCap = "round";
  for (const [rowY, cols] of [[0.03, [-0.1, 0, 0.1]], [0.11, [-0.06, 0.06]]] as const) {
    for (const cxOff of cols) {
      c.beginPath();
      c.arc(x + ps * cxOff, cy + ps * rowY, ps * 0.035, Math.PI * 0.15, Math.PI * 0.85);
      c.stroke();
    }
  }

  // Owl head (turns/tilts gently with curiosity when paused or periodically when awake)
  const hy = cy - ps * lerp(0.24, 0.19, sleep) - pet * ps * 0.02;
  const idleTilt = t > 0 && sleep < 0.4 ? Math.sin(t * 0.55) * 0.05 : 0;
  const tilt = paused * 0.16 + idleTilt + pet * (t > 0 ? Math.sin(t * 2.2) * 0.05 : 0.04);

  c.save();
  c.translate(x, hy);
  c.rotate(tilt);

  // Tufted ear feathers
  const tuftUp = (paused * 0.05 + rest * 0.03 - sleep * 0.04) * ps;
  for (const dir of [-1, 1]) {
    c.fillStyle = INK2;
    c.strokeStyle = BLACK;
    c.lineWidth = lw * 0.9;
    c.beginPath();
    c.moveTo(dir * ps * 0.08, -ps * 0.13);
    c.lineTo(dir * ps * 0.24, -ps * 0.24 - tuftUp);
    c.lineTo(dir * ps * 0.2, -ps * 0.06);
    c.closePath();
    c.fill();
    c.stroke();
  }

  // Crown & head
  c.fillStyle = INK2;
  c.strokeStyle = BLACK;
  c.lineWidth = lw;
  c.beginPath();
  c.ellipse(0, -ps * 0.01, ps * 0.235, ps * 0.18, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Heart-shaped snow-paper facial disc
  c.fillStyle = PAPER;
  c.beginPath();
  c.ellipse(-ps * 0.08, ps * 0.015, ps * 0.12, ps * 0.115, 0, 0, Math.PI * 2);
  c.ellipse(ps * 0.08, ps * 0.015, ps * 0.12, ps * 0.115, 0, 0, Math.PI * 2);
  c.fill();

  // Subtle warm ochre blush when petted
  if (pet > 0.15) {
    c.fillStyle = rgba(RUST, 0.45 * pet);
    for (const dir of [-1, 1]) {
      c.beginPath();
      c.ellipse(dir * ps * 0.14, ps * 0.06, ps * 0.034, ps * 0.02, 0, 0, Math.PI * 2);
      c.fill();
    }
  }

  // Big iconic golden owl eyes
  const blink = blinkAt(t, 7.2, 0.7);
  drawExpressionEyes(c, 0, -ps * 0.005, ps * 0.092, ps * 0.052, lw, pet, sleep, blink, OCHRE, false);

  // Carved ochre diamond beak
  c.fillStyle = OCHRE;
  c.strokeStyle = BLACK;
  c.lineWidth = Math.max(1, lw * 0.7);
  c.beginPath();
  c.moveTo(0, ps * 0.012);
  c.lineTo(ps * 0.036, ps * 0.055);
  c.lineTo(0, ps * 0.098);
  c.lineTo(-ps * 0.036, ps * 0.055);
  c.closePath();
  c.fill();
  c.stroke();

  c.restore();
}

// ---- Public layer entrypoints ----

function petKindOf(f: StoryFrame): number {
  return "petKind" in f ? Math.round(f.petKind) : PET_INDEX.cat;
}

export function drawPet(c: Ctx, L: Geometry, f: StoryFrame, t: number) {
  const kind = petKindOf(f);
  if (kind === PET_INDEX.off) return;
  const [px, py] = L.pet;
  const ps = L.ps;
  if (kind === PET_INDEX.dog) drawDog(c, px, py, ps, f, t);
  else if (kind === PET_INDEX.owl) drawOwl(c, px, py, ps, f, t);
  else drawCat(c, px, py, ps, f, t);
}

/**
 * Drawn after nightfall and lantern light (before grain):
 *  - Soft golden warmth pool and rising carved hearts when petted
 *  - Subtle peaceful sleep wisp when deeply napping during late focus
 *  - Gentle warm eye glint at night so your companion always feels present
 */
export function drawPetWarmth(c: Ctx, L: Geometry, f: StoryFrame, t: number) {
  const kind = petKindOf(f);
  if (kind === PET_INDEX.off) return;
  const [px, py] = L.pet;
  const ps = L.ps;
  const pet = v(f, "pet");
  const paused = v(f, "paused");
  const sleep = v(f, "petSleep") * (1 - 0.85 * paused);
  const night = v(f, "night");

  // Affection warmth pool + carved floating hearts
  if (pet > 0.04) {
    lightPool(c, px, py - ps * 0.26, ps * 1.15, 0.82, pet * 0.65, 430, OCHRE);
    const heartBaseY = py - ps * (kind === PET_INDEX.owl ? 0.78 : 0.66);
    const heartBaseX = px - ps * (kind === PET_INDEX.owl ? 0 : 0.12);
    if (t <= 0) {
      // Calm motion: one steady carved heart floating gently above the pet
      drawHeart(c, heartBaseX, heartBaseY - ps * 0.14, ps * 0.085 * pet, OCHRE, 0.92 * pet);
    } else {
      for (let i = 0; i < 3; i++) {
        const life = (t * 0.42 + i * 0.33) % 1;
        const hx = heartBaseX + Math.sin(t * 2.1 + i * 2.4) * ps * 0.12 + (i - 1) * ps * 0.1;
        const hy = heartBaseY - life * ps * 0.42;
        const fade = Math.sin(life * Math.PI);
        const r = ps * (0.06 + (i % 2) * 0.022) * (0.7 + 0.3 * fade);
        drawHeart(c, hx, hy, r, i % 2 ? PAPER : OCHRE, fade * pet * 0.92);
      }
    }
    return;
  }

  // Quiet peaceful sleep wisp when deeply asleep during late focus (moving mode only)
  if (sleep > 0.68 && t > 0) {
    const k = clamp((sleep - 0.68) / 0.32);
    const life = (t * 0.22) % 1;
    const fade = Math.sin(life * Math.PI) * k * 0.48;
    if (fade > 0.04) {
      const zx = px - ps * 0.1 + life * ps * 0.16;
      const zy = py - ps * 0.56 - life * ps * 0.26;
      const sz = ps * (0.045 + life * 0.03);
      c.save();
      c.strokeStyle = rgba(PAPER, fade);
      c.lineWidth = Math.max(1.2, ps * 0.018);
      c.lineCap = "round";
      c.lineJoin = "round";
      c.beginPath();
      c.moveTo(zx - sz, zy - sz);
      c.lineTo(zx + sz, zy - sz);
      c.lineTo(zx - sz, zy + sz);
      c.lineTo(zx + sz, zy + sz);
      c.stroke();
      c.restore();
    }
    return;
  }

  // Gentle eye catchlight at deep night when awake so the companion stays warmly visible
  if (night > 0.35 && sleep < 0.55) {
    const a = clamp((night - 0.35) / 0.65) * 0.55;
    const ex = kind === PET_INDEX.owl ? px : px - ps * 0.175;
    const ey = kind === PET_INDEX.owl ? py - ps * 0.61 : py - ps * 0.41;
    const spread = kind === PET_INDEX.owl ? ps * 0.092 : ps * 0.085;
    const dot = Math.max(1.1, ps * 0.014);
    c.fillStyle = rgba(kind === PET_INDEX.owl ? OCHRE : PAPER, a);
    for (const dir of [-1, 1]) {
      c.beginPath();
      c.arc(ex + dir * spread - dot * 0.6, ey - dot * 0.6, dot, 0, Math.PI * 2);
      c.fill();
    }
  }
}
