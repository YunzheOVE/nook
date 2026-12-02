// M1 acceptance (PLAN §6), printed as PASS/FAIL lines. Needs a running production server
// (npm run build && npx next start -p 3100) and playwright-cli. Takes about two minutes.
//
//   node scripts/m1-acceptance.mjs [--base http://localhost:3100]
//
// Checks: the geometry of the bar, its controls and the nav across every state (§2, within
// 1 px) at 1440 × 900 and 390 × 844; ±5 per §3; a 1-minute focus that ends with the chime
// scheduled for its end and exactly one record, also after a reload at the end and with a
// second tab open; the clock after a reload mid-focus; tab title, keys, fade, live region.
import { baseFrom, session } from "./pw.mjs";

const base = baseFrom(process.argv.slice(2));
const { cli, run } = session("m1");
let failed = 0;
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failed++;
};

// helpers shared by every snippet, as source text
const H = `
  const BASE = ${JSON.stringify(base)};
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const store = (p, k) => p.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), k);
  const records = async (p) => { const d = await store(p, 'nook:days'); return d?.byDay?.[today()]?.records?.length ?? 0; };
  const fresh = async (p, focus = 1) => {
    await p.goto(BASE + '/');
    await p.evaluate((focus) => {
      localStorage.clear();
      localStorage.setItem('nook:meta', JSON.stringify({ v: 2, migratedAt: Date.now(), from: 'fresh' }));
      localStorage.setItem('nook:settings', JSON.stringify({ v: 2, minutes: { focus, short: 1, long: 2 }, roundsBeforeLongBreak: 4,
        autoStartBreaks: true, autoStartFocus: false, fadeWhileFocusing: true, checkIn: true, breakSuggestions: true,
        deskWindowOnStart: false, chime: 'bell', notifications: false, calmMotion: false, room: 'cabin' }));
    }, focus);
    await p.reload();
    await p.locator('[data-geo=primary]:not([disabled])').waitFor();
  };
  const clock = (p) => p.locator('[data-geo=clock]').innerText();
  const boxes = (p) => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-geo]')].map((e) => {
    const r = e.getBoundingClientRect(); return [e.dataset.geo, [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 10) / 10)];
  })));
  const diff = (a, b) => Object.keys(a).filter((k) => !b[k] || a[k].some((v, i) => Math.abs(v - b[k][i]) > 1));
`;

cli("open", `${base}/`);
try {
  // ---- geometry: every swap keeps every box within 1 px, both layouts ----
  for (const [w, h] of [[1440, 900], [390, 844], [320, 700]]) {
    const g = run(`async page => {${H}
      await page.setViewportSize({ width: ${w}, height: ${h} });
      await fresh(page, 25);
      const base = await boxes(page);
      const shot = (n) => page.screenshot({ path: 'docs/screenshots/m1/${w}-' + n + '.png' });
      await shot('idle');
      const out = [];
      const snap = async (label) => out.push([label, diff(base, await boxes(page))]);
      const primary = page.locator('[data-geo=primary]');
      await primary.click(); await page.waitForTimeout(300); await snap('running');
      await page.locator('[data-geo=plus]').click(); await snap('+5');
      await page.locator('[data-geo=minus]').click(); await snap('-5');
      await primary.click(); await page.waitForTimeout(300); await snap('paused');
      await primary.click(); await page.waitForTimeout(3600); await snap('faded'); await shot('running-faded');
      await page.mouse.move(10, 10); await page.waitForTimeout(700); await snap('woken');
      for (const m of ['Short break', 'Long break', 'Focus']) {
        await page.locator('[data-geo=mode]').click();
        await page.getByRole('menuitem', { name: new RegExp('^' + m) }).click();
        await page.waitForTimeout(300); await snap('menu ' + m);
        await primary.click(); await page.waitForTimeout(300); await snap(m + ' running');
      }
      for (const n of ['tasks', 'sounds', 'day', 'settings']) {
        await page.locator('[data-geo=nav-' + n + ']').click(); await page.waitForTimeout(400); await snap('sheet ' + n);
        if (n === 'settings') await shot('sheet');
        await page.keyboard.press('Escape'); await page.waitForTimeout(400);
      }
      await page.keyboard.press('m'); await snap('muted');
      const b = await boxes(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      const overlap = (a, c) => a && c && a[0] < c[0] + c[2] && c[0] < a[0] + a[2] && a[1] < c[1] + c[3] && c[1] < a[1] + a[3];
      return JSON.stringify({ out, overflow, twoRows: b.primary[1] > b.clock[1] + b.clock[3] - 1,
        navOverBar: overlap(b.nav, b.bar), nameOverNav: overlap(b['room-name'], b.nav), soundOverNav: overlap(b.sound, b.nav),
        nameOneLine: await page.locator('[data-geo=room-name]').evaluate((e) => e.getClientRects().length === 1 && e.getBoundingClientRect().height <= parseFloat(getComputedStyle(e).fontSize) * 1.3),
        navInside: b.nav[0] >= 0 && b.nav[0] + b.nav[2] <= page.viewportSize().width });
    }`);
    for (const [label, moved] of g.out) check(`${w}px geometry: ${label}`, moved.length === 0, moved.join(", "));
    check(`${w}px no horizontal scroll`, !g.overflow);
    check(`${w}px nothing overlaps (nav, bar, room name, sound chip)`, !g.navOverBar && !g.nameOverNav && !g.soundOverNav);
    check(`${w}px the room name sits on one line and the nav fits the width`, g.nameOneLine && g.navInside);
    check(`${w}px bar is ${w < 640 ? "two rows" : "one row"}`, w < 640 ? g.twoRows : !g.twoRows);
  }

  // ---- ±5 (§3), keys, title, live region, fade ----
  const a = run(`async page => {${H}
    await page.setViewportSize({ width: 1440, height: 900 });
    await fresh(page, 1);
    const r = {};
    r.idle = await clock(page);
    r.minusIdleDisabled = await page.locator('[data-geo=minus]').isDisabled();
    await page.locator('[data-geo=plus]').click(); r.plus = await clock(page);
    await page.locator('[data-geo=minus]').click(); r.minus = await clock(page);
    await page.locator('body').click({ position: { x: 700, y: 300 } });
    await page.keyboard.press(' '); await page.waitForTimeout(1300);
    r.status = await page.locator('main').getAttribute('data-status');
    r.title = await page.title();
    r.live = await page.locator('[role=status]').innerText();
    await page.locator('[data-geo=plus]').click(); r.plusRun = await clock(page);
    await page.locator('[data-geo=minus]').click(); r.minusRun = await clock(page);
    r.minusRunDisabled = await page.locator('[data-geo=minus]').isDisabled();
    await page.locator('body').click({ position: { x: 700, y: 300 } }); // Space on a focused button presses that button
    await page.keyboard.press(' '); await page.waitForTimeout(350);
    r.paused = await page.locator('main').getAttribute('data-status');
    r.pausedTitle = await page.title();
    await page.keyboard.press('m'); r.muted = await page.locator('[data-geo=sound]').getAttribute('aria-pressed');
    await page.keyboard.press('m');
    await page.setViewportSize({ width: 1440, height: 900 });
    return JSON.stringify(r);
  }`);
  check("idle clock shows the set length", a.idle === "01:00", a.idle);
  check("−5 is off with a minute or less left", a.minusIdleDisabled && a.minusRunDisabled);
  check("+5 while idle adds five minutes", a.plus === "06:00", a.plus);
  check("−5 while idle takes them off again", a.minus === "01:00", a.minus);
  check("Space starts the session", a.status === "running");
  check("tab title counts down", /^00:\d\d · Focus$/.test(a.title), a.title);
  check("live region announces the start", a.live === "Focus started.", a.live);
  check("+5 while running", /^0[56]:\d\d$/.test(a.plusRun), a.plusRun);
  check("−5 while running leaves at least a minute", a.minusRun === "01:00" || a.minusRun === "00:59", a.minusRun);
  check("Space pauses; title says Paused", a.paused === "paused" && /· Paused$/.test(a.pausedTitle), a.pausedTitle);
  check("M mutes", a.muted === "true");

  // ---- a 1-minute focus to its end: chime set for the end, one record ----
  const e = run(`async page => {${H}
    page.setDefaultTimeout(120000);
    await fresh(page, 1);
    await page.locator('[data-geo=primary]').click();
    const ses = await store(page, 'nook:session');
    const chimeAtStart = await page.evaluate(() => (window.__nookChime || []).map((c) => ({ ...c })));
    await page.waitForFunction(() => document.querySelector('main')?.dataset.mode === 'short', null, { timeout: 75000, polling: 200 });
    const doneAt = Date.now();
    return JSON.stringify({ endsAt: ses.endsAt, id: ses.id, chime: chimeAtStart, doneAt, records: await records(page),
      next: await store(page, 'nook:session'), live: await page.locator('[role=status]').innerText() });
  }`);
  const c = e.chime.find((x) => x.id === e.id);
  check("chime scheduled on the audio clock for the session's end", !!c && c.dueAt === e.endsAt && c.scheduledAt < e.endsAt - 50_000, c ? `due ${c.dueAt - e.endsAt} ms from end` : "no schedule (audio locked?)");
  check("the end is noticed on time", e.doneAt - e.endsAt < 1500, `${e.doneAt - e.endsAt} ms`);
  check("one record written", e.records === 1, `${e.records}`);
  check("the break auto-starts from the focus's end", e.next.status === "running" && e.next.endsAt === e.endsAt + 60_000);
  check("live region announces the end", e.live === "Focus done. Time for a break.", e.live);

  // ---- reload at the end, and a second tab, still write one record ----
  const r = run(`async page => {${H}
    page.setDefaultTimeout(60000);
    await fresh(page, 1);
    const seed = (end) => page.evaluate((end) => {
      const s = JSON.parse(localStorage.getItem('nook:session'));
      const rem = Math.max(0, end - Date.now());
      localStorage.setItem('nook:session', JSON.stringify({ ...s, mode: 'focus', status: 'running', plannedMs: 60000, startedAt: end - 60000, endsAt: end, remaining: rem, focusedMs: 60000 - rem }));
    }, end);
    // reload right at the end
    let end = Date.now() + 2500;
    await seed(end);
    await page.reload();
    await page.waitForTimeout(end - Date.now() + 200);
    await page.reload();
    await page.waitForFunction(() => document.querySelector('main')?.dataset.mode === 'short');
    const afterReload = await records(page);
    // a second tab open on the same session
    await page.locator('[data-geo=skip]').click();
    end = Date.now() + 3000;
    await seed(end);
    await page.reload();
    const other = await page.context().newPage();
    await other.goto(BASE + '/');
    await other.locator('[data-geo=primary]:not([disabled])').waitFor();
    await page.waitForTimeout(end - Date.now() + 1500);
    const a = await store(page, 'nook:session'), b = await store(other, 'nook:session');
    const shown = [await page.locator('main').getAttribute('data-mode'), await other.locator('main').getAttribute('data-mode')];
    const result = { afterReload, afterTabs: await records(page), same: JSON.stringify(a) === JSON.stringify(b), shown };
    await other.close();
    return JSON.stringify(result);
  }`);
  check("reload at the end: one record", r.afterReload === 1, `${r.afterReload}`);
  check("second tab open: one more record, not two", r.afterTabs === 2, `${r.afterTabs}`);
  check("both tabs show the same follow-up", r.same && r.shown[0] === "short" && r.shown[1] === "short", r.shown.join("/"));

  // ---- reload mid-focus: the clock is right ----
  const m = run(`async page => {${H}
    await fresh(page, 25);
    await page.locator('[data-geo=primary]').click();
    await page.waitForTimeout(2200);
    await page.reload();
    await page.locator('[data-geo=primary]:not([disabled])').waitFor();
    await page.waitForTimeout(400);
    const s = await store(page, 'nook:session');
    const left = Math.ceil((s.endsAt - Date.now()) / 1000);
    return JSON.stringify({ clock: await clock(page), left, status: s.status });
  }`);
  const [mm, ss] = m.clock.split(":").map(Number);
  check("reload mid-focus keeps running with the right time", m.status === "running" && Math.abs(mm * 60 + ss - m.left) <= 1, `${m.clock} vs ${m.left}s`);
} finally {
  cli("close");
}
console.log(failed ? `\nFAIL: ${failed} check(s) failed` : "\nPASS: all M1 checks");
process.exit(failed ? 1 : 0);
