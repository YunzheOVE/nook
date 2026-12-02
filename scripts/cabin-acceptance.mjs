// Snow Cabin acceptance (PLAN §6b cabin, M4), printed as PASS/FAIL lines. Needs a running
// production server (npm run build && npx next start -p 3100) and playwright-cli.
//
//   node scripts/cabin-acceptance.mjs [--base http://localhost:3100]
//
// Covers, at 1440 × 900 and on a phone (390 × 844, DPR 3, touch): the story over a focus at
// 1 min = 1 s (stove burns down, dusk to night, moon rises, snow thickens, drifts climb), pause
// damps the stove and holds the room, the break warms the fire, glows the lantern low and boils
// the kettle, Restart eases back, the stove, lantern and window toggle by mouse, keyboard and
// touch with their sound link, the markers show without hovering, a tap on the empty room
// wakes faded controls, Calm motion stills the room but not the story, nothing moves the bar,
// every object's touch in every mode (idle, running, paused, short and long break) as a frame
// jump plus a pixel change above the room's own motion, and the draw budgets. Screenshots go to docs/screenshots/cabin/ for the owner.
import { mkdirSync } from "node:fs";
import { baseFrom, session } from "./pw.mjs";

const base = baseFrom(process.argv.slice(2));
const { cli, run } = session("cabin");
const SHOTS = "docs/screenshots/cabin";
mkdirSync(SHOTS, { recursive: true });
let failed = 0;
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failed++;
};
const r2 = (x) => Math.round(x * 100) / 100;

const H = `
  const BASE = ${JSON.stringify(base)};
  const SHOTS = ${JSON.stringify(SHOTS)};
  const MIN = 60000, FOCUS = 25 * MIN;
  const fresh = async (p) => {
    await p.goto(BASE + '/icon.svg');
    await p.evaluate(() => localStorage.clear());
    await p.addInitScript(() => { window.__nookProbe = true; }); // the room's stats (engine/loop.ts)
    await p.goto(BASE + '/');
    await p.locator('[data-geo=primary]:not([disabled])').waitFor();
    await p.locator('[data-object=stove]').waitFor();
    await p.waitForTimeout(1800);
  };
  const store = (p, k) => p.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), k);
  // writes a stored key the way another tab would, so every store re-reads it
  const put = (p, k, v) => p.evaluate(([k, v]) => {
    localStorage.setItem(k, JSON.stringify(v));
    window.dispatchEvent(new StorageEvent('storage', { key: k }));
  }, [k, v]);
  // jumps the running focus to progress f (as if that much time had passed)
  const seek = async (p, f, planned = FOCUS) => {
    const s = await store(p, 'nook:session'), now = await p.evaluate(() => Date.now());
    await put(p, 'nook:session', { ...s, mode: 'focus', status: 'running', plannedMs: planned, endsAt: now + (1 - f) * planned,
      remaining: (1 - f) * planned, startedAt: s.startedAt ?? now - f * planned, focusedMs: 0 });
  };
  const frame = (p) => p.evaluate(() => window.__nookRoom.frame);
  const settle = (p) => p.waitForTimeout(1900); // the room eases jumps over 1.5 s
  const boxes = (p) => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-geo]')].map((e) => {
    const r = e.getBoundingClientRect(); return [e.dataset.geo, [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 10) / 10)];
  })));
  const diff = (a, b) => Object.keys(a).filter((k) => !b[k] || a[k].some((v, i) => Math.abs(v - b[k][i]) > 1));
  const pixels = (p) => p.evaluate(() => {
    const d = document.querySelector('[data-room] canvas').toDataURL();
    let h = 0; for (let i = 0; i < d.length; i++) h = (h * 31 + d.charCodeAt(i)) | 0;
    return d.length + ':' + h;
  });
  const anchorCenter = (p, id) => p.evaluate((id) => {
    // the middle of the object's hit area, away from its marker
    const m = document.querySelector('[data-object=' + id + ']').getBoundingClientRect();
    return { x: m.x + m.width / 2, y: m.y + m.height / 2 };
  }, id);
  const objects = async (p) => (await store(p, 'nook:objects'))?.byRoom?.cabin ?? {};
  const resetObjects = (p) => put(p, 'nook:objects', { v: 2, byRoom: {} });
  const ctxFor = async (page, tag) => {
    if (tag === 'desktop') { await page.setViewportSize({ width: 1440, height: 900 }); return { p: page, close: async () => {} }; }
    const ctx = await page.context().browser().newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
    const p = await ctx.newPage();
    return { p, close: () => ctx.close() };
  };
`;

cli("open", `${base}/`);
try {
  for (const tag of ["desktop", "phone"]) {
    const touch = tag === "phone";

    // ---- first run, the start of the story, and the first touch ----
    const a = run(`async page => {${H}
      const { p, close } = await ctxFor(page, '${tag}');
      await fresh(p);
      const r = { start: await frame(p) };
      const bar = await p.locator('[data-geo=bar]').boundingBox();
      r.marks = await p.evaluate((barTop) => [...document.querySelectorAll('[data-object]')].map((b) => {
        const box = b.getBoundingClientRect(), dot = b.firstElementChild;
        return { id: b.dataset.object, above: box.bottom <= barTop, inside: box.left >= 0 && box.right <= innerWidth && box.top >= 0,
          visible: getComputedStyle(b.parentElement).opacity > 0.9 && getComputedStyle(dot).opacity > 0.5 && box.width >= 44 };
      }), bar.y);
      await p.screenshot({ path: SHOTS + '/${tag}-1-start.jpg', quality: 85 });
      r.hint = await p.locator('[data-hint=touch]').isVisible();
      const before = await boxes(p);
      const c = await anchorCenter(p, 'stove');
      const s = await p.evaluate(() => document.querySelector('[data-object=stove]').getBoundingClientRect().height);
      // the stove's belly, below its marker on the top plate
      const at = { x: c.x, y: c.y + s * 0.9 };
      ${touch ? "await p.touchscreen.tap(at.x, at.y);" : "await p.mouse.click(at.x, at.y);"}
      await p.waitForTimeout(400);
      r.stove = (await objects(p)).stove;
      // the stoke shows on screen at once: the drawn frame climbs and the marker lights
      r.stokeEarly = (await frame(p)).stove;
      r.markOn = await p.locator('[data-object=stove]').getAttribute('data-on');
      r.markGlow = await p.evaluate(() => getComputedStyle(document.querySelector('[data-object=stove]').firstElementChild).boxShadow);
      await settle(p);
      r.stokeSettled = (await frame(p)).stove;
      await p.screenshot({ path: SHOTS + '/${tag}-1b-stoked.jpg', quality: 85 });
      r.hintGone = !(await p.locator('[data-hint=touch]').isVisible());
      r.fire = await store(p, 'nook:sounds');
      r.moved = diff(before, await boxes(p));
      await close();
      return JSON.stringify(r);
    }`);
    check(`${tag}: the room starts at dusk with the stove at its resting burn`, a.start.night < 0.05 && a.start.stove > 0.55 && a.start.stove < 0.7, `night ${r2(a.start.night)}, stove ${r2(a.start.stove)}`);
    for (const m of a.marks) check(`${tag}: the ${m.id} marker shows without hovering, above the bar`, m.visible && m.above && m.inside, JSON.stringify(m));
    check(`${tag}: the first-run hint shows, then goes on the first touch`, a.hint && a.hintGone);
    check(`${tag}: ${touch ? "a tap" : "a click"} on the stove stokes it`, a.stove === true);
    check(`${tag}: stoking at the start of a focus visibly raises the fire within 0.4 s`, a.stokeEarly - a.start.stove > 0.15, `stove ${r2(a.start.stove)} → ${r2(a.stokeEarly)}`);
    check(`${tag}: the stoked fire settles at full blaze`, a.stokeSettled > 0.98 && a.stokeSettled - a.start.stove > 0.3, `stove ${r2(a.start.stove)} → ${r2(a.stokeSettled)}`);
    check(`${tag}: the stove marker lights up as on`, a.markOn === "true" && /rgba?\(226, 161, 69/.test(a.markGlow), a.markGlow);
    check(`${tag}: stoking brings the stove's sound in`, a.fire.levels.fire > 0 && !a.fire.off.includes("fire"), `fire ${a.fire.levels.fire}`);
    check(`${tag}: touching an object moves nothing on the bar`, a.moved.length === 0, a.moved.join(", "));

    // ---- a focus at 1 min = 1 s: the story moves one way ----
    const b = run(`async page => {${H}
      const { p, close } = await ctxFor(page, '${tag}');
      await fresh(p);
      await p.locator('[data-geo=primary]').click();
      await p.waitForTimeout(300);
      // 1 min = 1 s: a 25-minute story told in a 25-second focus, sampled once a second
      await seek(p, 0, 25000);
      await p.waitForTimeout(200);
      const samples = [];
      for (let sec = 0; sec < 24; sec++) {
        samples.push(await frame(p));
        if (sec === 12) await p.screenshot({ path: SHOTS + '/${tag}-2-mid-focus.jpg', quality: 85 });
        await p.waitForTimeout(1000);
      }
      samples.push(await frame(p));
      await seek(p, 0.994); await settle(p);
      const end = await frame(p);
      await p.screenshot({ path: SHOTS + '/${tag}-3-end-of-focus.jpg', quality: 85 });
      // pause: the stove damps, the room holds
      await seek(p, 0.6); await settle(p);
      const running = await frame(p);
      await p.locator('[data-geo=primary]').click();
      await p.waitForTimeout(400);
      await p.screenshot({ path: SHOTS + '/${tag}-4-paused-mid-damping.jpg', quality: 85 });
      await settle(p);
      const paused = await frame(p);
      await p.screenshot({ path: SHOTS + '/${tag}-4-paused.jpg', quality: 85 });
      await p.waitForTimeout(1500);
      const held = await frame(p);
      // Restart eases back to dusk instead of snapping
      await p.locator('[data-geo=restart]').click();
      await p.waitForTimeout(450);
      const easing = await frame(p);
      await settle(p);
      const restarted = await frame(p);
      await close();
      return JSON.stringify({ samples, end, running, paused, held, easing, restarted });
    }`);
    const mono = (k, up) => b.samples.every((f, i) => i === 0 || (up ? f[k] >= b.samples[i - 1][k] - 1e-3 : f[k] <= b.samples[i - 1][k] + 1e-3));
    const first = b.samples[0], last = b.samples.at(-1);
    check(`${tag}: dusk turns to night, steadily`, mono("night", true) && last.night > 0.95, `${r2(first.night)} → ${r2(last.night)}`);
    check(`${tag}: the moon rises`, mono("moon", true) && last.moon > 0.95, `${r2(first.moon)} → ${r2(last.moon)}`);
    check(`${tag}: the stove burns down to embers`, mono("stove", false) && last.stove < 0.25, `${r2(first.stove)} → ${r2(last.stove)}`);
    check(`${tag}: the snow thickens and the drifts climb the sill`, mono("snow", true) && mono("drift", true) && last.snow > 0.95 && last.drift > 0.95, `snow ${r2(first.snow)} → ${r2(last.snow)}, drift ${r2(first.drift)} → ${r2(last.drift)}`);
    check(`${tag}: the end of a focus reaches the end look`, b.end.night > 0.97 && b.end.stove < 0.25);
    check(`${tag}: pause damps the stove`, b.paused.paused === 1 && b.running.paused === 0, `paused ${b.paused.paused}`);
    check(`${tag}: pause holds the room`, Math.abs(b.held.night - b.paused.night) < 0.005 && Math.abs(b.paused.night - b.running.night) < 0.02, `night ${r2(b.running.night)} → ${r2(b.held.night)}`);
    check(`${tag}: Restart eases back over ~1.5 s, no snap`, b.easing.night > 0.05 && b.easing.night < b.paused.night && b.restarted.night < 0.01, `night ${r2(b.paused.night)} → ${r2(b.easing.night)} at 0.45 s → ${r2(b.restarted.night)}`);

    // ---- the end of a focus and the break ----
    const c = run(`async page => {${H}
      const { p, close } = await ctxFor(page, '${tag}');
      await fresh(p);
      await p.locator('[data-geo=primary]').click();
      await seek(p, 0.999, FOCUS); // the focus ends in ~1.5 s and the break starts by itself
      await p.waitForTimeout(2500);
      const s = await store(p, 'nook:session');
      await p.waitForTimeout(1500);
      const brk = await frame(p);
      await p.screenshot({ path: SHOTS + '/${tag}-5-break.jpg', quality: 85 });
      await close();
      return JSON.stringify({ mode: s.mode, status: s.status, brk });
    }`);
    check(`${tag}: the focus ends into a break`, c.mode !== "focus" && c.status === "running", `${c.mode} ${c.status}`);
    check(`${tag}: the break warms the fire to its resting burn, glows the lantern low and boils the kettle`, c.brk.stove > 0.55 && c.brk.stove < 0.7 && c.brk.lantern > 0.2 && c.brk.lantern < 0.5 && c.brk.steam > 0.97,
      `stove ${r2(c.brk.stove)}, lantern ${r2(c.brk.lantern)}, steam ${r2(c.brk.steam)}`);

    // ---- each object at night, by mouse, keyboard and touch; markers and the empty room ----
    const d = run(`async page => {${H}
      const { p, close } = await ctxFor(page, '${tag}');
      await fresh(p);
      await p.locator('[data-geo=primary]').click();
      await seek(p, 0.9); await settle(p);
      const r = { night: await frame(p) };
      await p.screenshot({ path: SHOTS + '/${tag}-6-night-objects-off.jpg', quality: 85 });
      const tapAt = async (id) => { const m = await anchorCenter(p, id); ${touch ? "await p.touchscreen.tap(m.x, m.y);" : "await p.mouse.click(m.x, m.y);"} };
      // stove: on its marker
      await tapAt('stove'); await settle(p);
      r.stove = { stored: (await objects(p)).stove, frame: (await frame(p)).stove };
      await p.screenshot({ path: SHOTS + '/${tag}-7-stove-stoked.jpg', quality: 85 });
      await tapAt('stove'); await settle(p);
      // lantern: by keyboard on desktop (Tab to its chip, Enter), by touch on the phone
      ${touch ? "await tapAt('lantern');" : `
        await p.locator('[data-object=stove]').focus();
        await p.keyboard.press('Tab');
        r.focused = await p.evaluate(() => document.activeElement?.dataset.object);
        await p.keyboard.press('Enter');`}
      await settle(p);
      r.lantern = { stored: (await objects(p)).lantern, frame: (await frame(p)).lantern };
      await p.screenshot({ path: SHOTS + '/${tag}-8-lantern-lit.jpg', quality: 85 });
      await tapAt('lantern'); await settle(p);
      // window: a click (or tap) on the glass itself, away from the marker
      const w = await p.evaluate(() => { const b = document.querySelector('[data-object=window]').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y - 40 }; });
      ${touch ? "await p.touchscreen.tap(w.x, w.y);" : "await p.mouse.click(w.x, w.y);"}
      await settle(p);
      r.window = { stored: (await objects(p)).window, frame: (await frame(p)).windowOpen, label: await p.locator('[data-object=window]').getAttribute('aria-label') };
      await p.screenshot({ path: SHOTS + '/${tag}-9-window-open.jpg', quality: 85 });
      // all three together
      await tapAt('stove'); await tapAt('lantern'); await settle(p);
      await p.screenshot({ path: SHOTS + '/${tag}-10-all-on.jpg', quality: 85 });
      // the empty room: controls fade after 3 s of a running focus; a tap on the wall brings them back
      await p.waitForTimeout(3600);
      r.faded = await p.locator('[data-geo=room-name]').getAttribute('data-away');
      const before = await objects(p);
      ${touch ? "await p.touchscreen.tap(20, 300);" : "await p.mouse.click(1380, 300);"}
      await p.waitForTimeout(200);
      r.woke = await p.locator('[data-geo=room-name]').getAttribute('data-away');
      r.untouched = JSON.stringify(before) === JSON.stringify(await objects(p));
      await close();
      return JSON.stringify(r);
    }`);
    check(`${tag}: the stove toggles from its marker`, d.stove.stored === true && d.stove.frame > 0.97, `stove ${r2(d.stove.frame)} (embers ${r2(d.night.stove)})`);
    if (!touch) check("desktop: Tab reaches the lantern's chip", d.focused === "lantern", d.focused);
    check(`${tag}: the lantern lights${touch ? " by touch" : " by keyboard"}`, d.lantern.stored === true && d.lantern.frame > 0.97);
    check(`${tag}: the window opens from the glass`, d.window.stored === true && d.window.frame > 0.97, d.window.label);
    check(`${tag}: controls fade while focusing`, d.faded === "true");
    check(`${tag}: a tap on the empty room brings them back and touches nothing`, d.woke === "false" && d.untouched);
  }

  // ---- Calm motion and reduced motion: the room stills, the story still moves ----
  const e = run(`async page => {${H}
    await page.setViewportSize({ width: 1440, height: 900 });
    await fresh(page); // idle: the story holds, so only motion can change a pixel
    const moving = [await pixels(page)]; await page.waitForTimeout(400); moving.push(await pixels(page));
    const s = await store(page, 'nook:settings');
    await put(page, 'nook:settings', { ...s, calmMotion: true });
    await page.waitForTimeout(500);
    const calm = [await pixels(page)]; await page.waitForTimeout(600); calm.push(await pixels(page));
    await page.locator('[data-geo=primary]').click();
    const before = await frame(page);
    await seek(page, 0.8); await settle(page);
    const after = await frame(page);
    await page.screenshot({ path: SHOTS + '/desktop-11-calm-motion.jpg', quality: 85 });
    await page.locator('[data-geo=primary]').click(); // pause: the story holds again
    await put(page, 'nook:settings', { ...s, calmMotion: false });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForTimeout(2000);
    const reduced = [await pixels(page)]; await page.waitForTimeout(600); reduced.push(await pixels(page));
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    return JSON.stringify({ moving: moving[0] !== moving[1], calm: calm[0] === calm[1], reduced: reduced[0] === reduced[1], before: before.night, after: after.night, stoveBefore: before.stove, stoveAfter: after.stove });
  }`);
  check("the snow and fire move by default", e.moving);
  check("Calm motion stills the room", e.calm);
  check("system reduced motion stills the room", e.reduced);
  check("in Calm motion the story still moves (night falls, the stove burns down)", e.after > e.before + 0.3 && e.stoveAfter < e.stoveBefore, `night ${r2(e.before)} → ${r2(e.after)}`);

  // ---- budgets: draw time per frame and the static print, on the phone proxy and the desktop ----
  // ---- every object answers a touch in every mode: frame jump and a real pixel change ----
  const MODES = ["idle", "focus running", "paused", "short break", "long break"];
  for (const tag of ["desktop", "phone"]) {
    for (const mode of MODES) {
      const m = run(`async page => {${H}
        const { p, close } = await ctxFor(page, '${tag}');
        const errors = [];
        p.on('pageerror', (e) => errors.push(String(e)));
        p.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
        await fresh(p);
        const mode = ${JSON.stringify(mode)};
        if (mode === 'focus running' || mode === 'paused') { await p.locator('[data-geo=primary]').click(); await seek(p, 0.5); }
        if (mode === 'paused') { await p.waitForTimeout(300); await p.locator('[data-geo=primary]').click(); }
        if (mode.endsWith('break')) {
          await p.locator('[data-geo=mode]').click();
          await p.getByRole('menuitem', { name: new RegExp('^' + (mode === 'short break' ? 'Short' : 'Long') + ' break') }).click();
          await p.locator('[data-geo=primary]').click();
        }
        await settle(p);
        // mean RGB difference over the object's neighbourhood on the room canvas, in device pixels
        const grab = (id) => p.evaluate((id) => {
          const cv = document.querySelector('[data-room] canvas'), b = cv.getBoundingClientRect(), k = cv.width / b.width;
          const m = document.querySelector('[data-object=' + id + ']').getBoundingClientRect();
          // the window is big and its sash swings at the edge: sample all of its glass
          const R = id === 'window' ? Math.min(240, innerWidth * 0.3) : 110, x0 = Math.max(0, Math.round((m.x + m.width / 2 - b.x - R) * k)), y0 = Math.max(0, Math.round((m.y + m.height / 2 - b.y - R) * k));
          const w = Math.min(cv.width - x0, Math.round(2 * R * k)), h = Math.min(cv.height - y0, Math.round(2 * R * k));
          const c = document.createElement('canvas'); c.width = w; c.height = h;
          const x = c.getContext('2d'); x.drawImage(cv, x0, y0, w, h, 0, 0, w, h);
          return Array.from(x.getImageData(0, 0, w, h).data.filter((_, i) => i % 4 !== 3 && (i >> 2) % 3 === 0));
        }, id);
        const delta = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };
        const touch = async (id) => {
          const b = await p.locator('[data-object=' + id + ']').boundingBox();
          await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2 + 2); await p.waitForTimeout(250); // wakes faded controls
          await p.locator('[data-object=' + id + ']').click();
        };
        const r = { status: (await store(p, 'nook:session')).status, sessionMode: (await store(p, 'nook:session')).mode, objects: {} };
        for (const [id, key] of [['stove', 'stove'], ['lantern', 'lantern'], ['window', 'windowOpen']]) {
          const a0 = await grab(id), f0 = (await frame(p))[key];
          await p.waitForTimeout(1900);
          const noise = delta(a0, await grab(id)); // the room's own motion (snow, flicker) over the same wait
          const a1 = await grab(id);
          await touch(id); await settle(p);
          const f1 = (await frame(p))[key], change = delta(a1, await grab(id));
          if (id === 'stove' && mode === 'short break') await p.screenshot({ path: SHOTS + '/${tag}-12-break-stoked.jpg', quality: 85 });
          await touch(id); await settle(p);
          r.objects[id] = { f0: Math.round(f0 * 100) / 100, f1: Math.round(f1 * 100) / 100, noise: Math.round(noise * 10) / 10, change: Math.round(change * 10) / 10,
            back: Math.round((await frame(p))[key] * 100) / 100 };
        }
        r.errors = errors;
        await close();
        return JSON.stringify(r);
      }`);
      const wantStatus = mode === "idle" ? "idle" : mode === "paused" ? "paused" : "running";
      const wantMode = mode === "short break" ? "short" : mode === "long break" ? "long" : "focus";
      check(`${tag} ${mode}: the session is in that mode`, m.status === wantStatus && m.sessionMode === wantMode, `${m.sessionMode} ${m.status}`);
      for (const [id, o] of Object.entries(m.objects))
        check(`${tag} ${mode}: touching the ${id} jumps its frame and visibly changes its pixels, and a second touch undoes it`,
          o.f1 - o.f0 >= 0.3 && o.change >= Math.max(2, 3 * o.noise) && Math.abs(o.back - o.f0) < 0.05, JSON.stringify(o));
      check(`${tag} ${mode}: no console or page errors`, m.errors.length === 0, m.errors.slice(0, 2).join(" | "));
    }
  }

  // ---- 320px: each marker's label stays inside the room, the stove's by the left edge too ----
  const n = run(`async page => {${H}
    const ctx = await page.context().browser().newContext({ viewport: { width: 320, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const p = await ctx.newPage();
    const errors = [];
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
    await fresh(p);
    const labels = () => p.evaluate(() => [...document.querySelectorAll('[data-object]')].map((b) => {
      const r = b.lastElementChild.getBoundingClientRect();
      return { id: b.dataset.object, text: b.lastElementChild.textContent, x: Math.round(r.x * 10) / 10, right: Math.round(r.right * 10) / 10, w: innerWidth };
    }));
    const before = await labels();
    const m = await anchorCenter(p, 'stove');
    await p.touchscreen.tap(m.x, m.y); await settle(p);
    const stoked = (await objects(p)).stove;
    await p.locator('[data-object=stove]').focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); // focus-visible shows the label
    await p.waitForTimeout(300);
    const after = await labels();
    await p.screenshot({ path: SHOTS + '/320-stove-label.jpg', quality: 85 });
    await ctx.close();
    return JSON.stringify({ stoked, before, after, errors });
  }`);
  const stove = n.after.find((l) => l.id === "stove");
  check("320px: after stoking, the stove's label starts at x ≥ 8", n.stoked === true && stove.x >= 8, JSON.stringify(stove));
  check("320px: every marker label stays 8 px inside the room before and after", [...n.before, ...n.after].every((l) => l.x >= 8 && l.right <= l.w - 8),
    JSON.stringify([...n.before, ...n.after].filter((l) => !(l.x >= 8 && l.right <= l.w - 8))));
  check("320px: no console or page errors", n.errors.length === 0, n.errors.slice(0, 2).join(" | "));

  const f = run(`async page => {${H}
    const out = {};
    const browser = page.context().browser();
    for (const [tag, vp, dpr, rate] of [['phone', { width: 390, height: 844 }, 3, 4], ['desktop', { width: 1440, height: 900 }, 2, 1]]) {
      const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: dpr });
      const p = await ctx.newPage();
      await fresh(p);
      await p.locator('[data-geo=primary]').click();
      // every layer on: the break (fire, lantern, steam) with the window open
      await put(p, 'nook:objects', { v: 2, byRoom: { cabin: { window: true, lantern: true, stove: true } } });
      await seek(p, 0.5); await settle(p);
      const cdp = await ctx.newCDPSession(p);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate });
      // a fresh print at this size: resize by a pixel and back
      await p.setViewportSize({ width: vp.width - 1, height: vp.height }); await p.waitForTimeout(600);
      await p.setViewportSize(vp); await p.waitForTimeout(600);
      const print = await p.evaluate(() => window.__nookRoom.printMs);
      await p.evaluate(() => { window.__nookRoom.draws.length = 0; });
      await p.waitForTimeout(6000);
      const s = await p.evaluate(() => { const d = [...window.__nookRoom.draws].sort((a, b) => a - b), q = (k) => d[Math.min(d.length - 1, Math.ceil(d.length * k) - 1)];
        return { n: d.length, median: q(0.5), p95: q(0.95), dpr: window.__nookRoom.dpr, fps: window.__nookRoom.fps }; });
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      out[tag] = { ...s, print };
      await ctx.close();
    }
    return JSON.stringify(out);
  }`);
  for (const [tag, m] of Object.entries(f)) {
    const label = tag === "phone" ? "phone proxy (390 × 844, DPR 3, 4× CPU)" : "desktop (1440 × 900, DPR 2)";
    check(`${label}: draw per frame median ≤ 6 ms, p95 ≤ 12 ms`, m.median <= 6 && m.p95 <= 12, `median ${r2(m.median)}, p95 ${r2(m.p95)} ms over ${m.n} frames at DPR ${m.dpr}, ${m.fps} fps`);
    check(`${label}: still layers print in ≤ 50 ms${tag === "desktop" ? " (one-off per resize)" : ""}`, tag === "desktop" || m.print <= 50, `${r2(m.print)} ms`);
  }
} finally {
  cli("close");
}
console.log(failed ? `\n${failed} check(s) failed` : "\nAll checks passed");
process.exit(failed ? 1 : 0);
