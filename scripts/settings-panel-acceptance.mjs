// settings-panel acceptance (PLAN §6b, M8), printed as PASS/FAIL lines. Needs a running
// production server (npm run build && npx next start -p 3100) and playwright-cli, and the
// real settings store (settings-core): against the contract stubs the settings checks fail.
//
//   node scripts/settings-panel-acceptance.mjs [--base http://localhost:3100]
//
// Covers: settings apply at once to an idle timer and to the next session when running;
// switches and the chime are saved; reset confirms in the panel; a fresh profile shows the
// first-run hint until the first session; notifications blocked and storage blocked read
// right; nothing moves the timer bar; both widths. Screenshots go to docs/screenshots/settings-panel/.
// Sound locked/failed and art failed are the sound chip's and the room's (sounds-panel, cabin).
import { mkdirSync } from "node:fs";
import { baseFrom, session } from "./pw.mjs";

const base = baseFrom(process.argv.slice(2));
const { cli, run } = session("settings-panel");
const SHOTS = "docs/screenshots/settings-panel";
mkdirSync(SHOTS, { recursive: true });
let failed = 0;
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failed++;
};

const H = `
  const BASE = ${JSON.stringify(base)};
  const SHOTS = ${JSON.stringify(SHOTS)};
  const store = (p, k) => p.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), k);
  // a brand-new visitor: no nook:* and no ws.* data
  // (cleared from a page without the app, whose tick would write nook:session again)
  const firstRun = async (p) => {
    await p.goto(BASE + '/icon.svg');
    await p.evaluate(() => localStorage.clear());
    await p.goto(BASE + '/');
    await p.locator('[data-geo=primary]:not([disabled])').waitFor();
    await p.waitForTimeout(300);
  };
  const boxes = (p) => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-geo]')].map((e) => {
    const r = e.getBoundingClientRect(); return [e.dataset.geo, [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 10) / 10)];
  })));
  const diff = (a, b) => Object.keys(a).filter((k) => !b[k] || a[k].some((v, i) => Math.abs(v - b[k][i]) > 1));
  const clock = (p) => p.locator('[data-geo=clock]').innerText();
  const openSettings = async (p) => { await p.locator('[data-geo=nav-settings]').click(); await p.getByRole('dialog').waitFor(); await p.waitForTimeout(350); };
  const closeSheet = async (p) => { await p.keyboard.press('Escape'); await p.getByRole('dialog').waitFor({ state: 'hidden' }); };
  const sheet = (p) => p.getByRole('dialog');
  const tab = async (p, name) => { await p.getByRole('dialog').getByRole('tab', { name }).click(); await p.waitForTimeout(250); };
  // the sheet's body scroller: each tab has to fit without scrolling
  const fits = (p) => p.getByRole('dialog').evaluate((e) => { const b = e.querySelector('[class*=overflow-y-auto]'); return b.scrollHeight <= b.clientHeight + 1; });
`;

cli("open", `${base}/`);
try {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const tag = w > 500 ? "desktop" : "phone";

    // ---- first run: the hint, until the first session ----
    const f = run(`async page => {${H}
      await page.setViewportSize({ width: ${w}, height: ${h} });
      await firstRun(page);
      const hint = page.locator('[data-hint=touch]');
      const r = { hint: await hint.isVisible(), clock: await clock(page) };
      await page.waitForTimeout(600); // let the hint's 700 ms slide-in land before measuring it
      const hb = await hint.boundingBox(), bb = await page.locator('[data-geo=bar]').boundingBox();
      r.aboveBar = !!hb && !!bb && hb.y + hb.height <= bb.y - 4 && hb.x >= 0 && hb.x + hb.width <= ${w};
      r.focused = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '');
      r.withHint = await boxes(page);
      await page.screenshot({ path: SHOTS + '/${tag}-first-run.png' });
      await page.locator('[data-geo=primary]').click();
      await page.waitForTimeout(300);
      r.goneOnStart = !(await hint.isVisible());
      r.moved = diff(r.withHint, await boxes(page)).filter((k) => !['clock'].includes(k));
      await page.locator('[data-geo=primary]').click(); // pause
      await page.locator('[data-geo=restart]').click();
      await page.reload();
      await page.locator('[data-geo=primary]:not([disabled])').waitFor();
      await page.waitForTimeout(300);
      r.goneAfterReload = !(await hint.isVisible());
      return JSON.stringify(r);
    }`);
    check(`${tag}: a fresh profile shows the first-run hint`, f.hint, f.clock);
    check(`${tag}: the clock reads 25:00 on first run`, f.clock.includes("25:00"), f.clock);
    check(`${tag}: the hint floats above the bar, inside the window`, f.aboveBar);
    if (tag === "desktop") check("desktop: the intention line is focused on first run", f.focused.startsWith("Focus task"), f.focused);
    else check("phone: the intention line is not focused on arrival", !f.focused.startsWith("Focus task"), f.focused || "nothing");
    check(`${tag}: the hint goes on the first Start`, f.goneOnStart);
    check(`${tag}: the hint never moves the bar or its controls`, f.moved.length === 0, f.moved.join(", "));
    check(`${tag}: the hint stays gone after a reload`, f.goneAfterReload);

    // ---- settings apply: idle at once, running at the next session ----
    const s = run(`async page => {${H}
      await page.setViewportSize({ width: ${w}, height: ${h} });
      await firstRun(page);
      const before = await boxes(page);
      await openSettings(page);
      const sh = sheet(page);
      await tab(page, 'Timer');
      const r = { barStill: diff(before, await boxes(page)).filter((k) => k.startsWith('bar') || k === 'primary') };
      r.overflowX = await sh.evaluate((e) => [...e.querySelectorAll('*')].some((c) => c.scrollWidth > c.clientWidth + 1 && getComputedStyle(c).overflowX !== 'visible'));
      await sh.getByRole('button', { name: 'Longer focus' }).click();
      await page.waitForTimeout(200);
      r.idleClock = await clock(page);
      r.saved = (await store(page, 'nook:settings')).minutes.focus;
      await sh.getByRole('button', { name: 'Shorter short break' }).click();
      r.short = (await store(page, 'nook:settings')).minutes.short;
      await sh.getByRole('button', { name: 'More rounds before a long break' }).click();
      r.rounds = (await store(page, 'nook:settings')).roundsBeforeLongBreak;
      r.tabs = await sh.getByRole('tab').allInnerTexts();
      r.fit = {};
      for (const name of ['Timer', 'Session', 'Alerts']) {
        await tab(page, name);
        r.fit[name] = await fits(page);
        r.selected = await sh.getByRole('tab', { name }).getAttribute('aria-selected');
        await page.screenshot({ path: SHOTS + '/${tag}-settings-' + name.toLowerCase() + '.png' });
      }
      await closeSheet(page);
      await openSettings(page);
      r.reopenTab = await sheet(page).getByRole('tab', { selected: true }).innerText();
      await tab(page, 'Timer');
      await closeSheet(page);
      // running: the change waits for the next focus
      await page.locator('[data-geo=primary]').click();
      await page.waitForTimeout(300);
      await openSettings(page);
      await sheet(page).getByRole('button', { name: 'Longer focus' }).click();
      await closeSheet(page);
      await page.waitForTimeout(300);
      r.runningClock = await clock(page);
      await page.locator('[data-geo=skip]').click(); // to the break
      await page.locator('[data-geo=skip]').click(); // to the next focus
      await page.waitForTimeout(300);
      r.nextClock = await clock(page);
      return JSON.stringify(r);
    }`);
    check(`${tag}: opening Settings doesn't move the bar`, s.barStill.length === 0, s.barStill.join(", "));
    check(`${tag}: nothing in the panel scrolls sideways`, !s.overflowX);
    check(`${tag}: Settings has three tabs: Timer, Session, Alerts`, s.tabs.join() === "Timer,Session,Alerts", s.tabs.join());
    for (const [name, ok] of Object.entries(s.fit)) check(`${tag}: the ${name} tab fits without scrolling`, ok);
    check(`${tag}: the selected tab is marked selected`, s.selected === "true");
    check(`${tag}: Settings reopens on the tab you left`, s.reopenTab.trim() === "Alerts", s.reopenTab);
    check(`${tag}: a longer focus applies at once to the idle timer`, s.idleClock.includes("30:00") && s.saved === 30, `${s.idleClock}, saved ${s.saved}`);
    check(`${tag}: short break and rounds steppers save`, s.short === 4 && s.rounds === 5, `short ${s.short}, rounds ${s.rounds}`);
    check(`${tag}: a change while running leaves the running clock alone`, /^(29|30):/.test(s.runningClock.trim()), s.runningClock);
    check(`${tag}: and applies to the next focus`, s.nextClock.includes("35:00"), s.nextClock);
  }

  // ---- switches, chime, reset (desktop) ----
  const t = run(`async page => {${H}
    await page.setViewportSize({ width: 1440, height: 900 });
    await firstRun(page);
    await openSettings(page);
    const sh = sheet(page);
    await tab(page, 'Session');
    await sh.getByRole('switch', { name: 'Ask how it went' }).click();
    await sh.getByRole('switch', { name: 'Calm motion' }).click();
    await tab(page, 'Alerts');
    await sh.getByRole('radio', { name: 'Bowl' }).click();
    const r = { saved: await store(page, 'nook:settings') };
    r.testOn = await sh.getByRole('button', { name: 'Test' }).isEnabled();
    await sh.getByRole('radio', { name: 'Off' }).click();
    r.testOffDisabled = await sh.getByRole('button', { name: 'Test' }).isDisabled();
    const foot = sh.locator('footer');
    const fb = await foot.boundingBox();
    await sh.getByRole('button', { name: 'Reset to defaults…' }).click();
    r.confirm = await sh.getByText('Reset every setting to its default?').isVisible();
    r.footSame = JSON.stringify(fb) === JSON.stringify(await foot.boundingBox());
    await page.screenshot({ path: SHOTS + '/desktop-reset-confirm.png' });
    await sh.getByRole('button', { name: 'Cancel' }).click();
    r.afterCancel = (await store(page, 'nook:settings')).chime;
    await sh.getByRole('button', { name: 'Reset to defaults…' }).click();
    await sh.getByRole('button', { name: 'Reset settings' }).click();
    await page.waitForTimeout(200);
    r.reset = await store(page, 'nook:settings');
    r.stillOpen = await sh.isVisible();
    return JSON.stringify(r);
  }`);
  check("switches save (check-in off, calm motion on)", t.saved.checkIn === false && t.saved.calmMotion === true);
  check("the chime chip saves, Test works and is off for Off", t.saved.chime === "bowl" && t.testOn && t.testOffDisabled);
  check("reset asks first, in the panel, without moving the footer", t.confirm && t.footSame);
  check("Cancel keeps the settings", t.afterCancel === "off", t.afterCancel);
  check("Reset restores the defaults", t.reset.chime === "wind" && t.reset.checkIn === true && t.reset.calmMotion === false && t.reset.minutes.focus === 25);
  check("the panel stays open after a reset", t.stillOpen);

  // ---- error states: notifications blocked, storage blocked (fresh pages with init scripts) ----
  const e = run(`async page => {${H}
    const ctx = page.context();
    const r = {};
    const n = await ctx.newPage();
    await n.setViewportSize({ width: 1440, height: 900 });
    await n.addInitScript(() => { try { Object.defineProperty(Notification, 'permission', { get: () => 'denied' }); } catch {} });
    await firstRun(n);
    await openSettings(n);
    await tab(n, 'Alerts');
    r.denied = await sheet(n).getByText('Notifications are blocked in your browser settings.').isVisible();
    r.deniedOff = await sheet(n).getByRole('switch', { name: 'Notification' }).isDisabled();
    await n.screenshot({ path: SHOTS + '/desktop-notifications-blocked.png' });
    await n.close();

    for (const [w, h, tag] of [[1440, 900, 'desktop'], [390, 844, 'phone']]) {
      const b = await ctx.newPage();
      await b.setViewportSize({ width: w, height: h });
      await b.goto(BASE + '/icon.svg');
      await b.evaluate(() => localStorage.clear());
      await b.goto(BASE + '/');
      await b.addInitScript(() => { Storage.prototype.setItem = function () { throw new DOMException('blocked', 'SecurityError'); }; });
      await b.reload();
      await b.locator('[data-geo=primary]:not([disabled])').waitFor();
      await b.waitForTimeout(300);
      const text = "This browser isn't saving Nook's data; it lasts until you close the tab.";
      const note = b.getByRole('status').filter({ hasText: text });
      r[tag + 'Room'] = await note.isVisible();
      const nb = await note.boundingBox(), bb = await b.locator('[data-geo=bar]').boundingBox();
      r[tag + 'Above'] = !!nb && nb.y + nb.height <= bb.y && nb.x >= 0 && nb.x + nb.width <= w + 0.5;
      await b.screenshot({ path: SHOTS + '/' + tag + '-storage-blocked.png' });
      await openSettings(b);
      r[tag + 'Panel'] = await sheet(b).getByText(text).isVisible();
      await b.screenshot({ path: SHOTS + '/' + tag + '-storage-blocked-settings.png' });
      await closeSheet(b);
      await note.getByRole('button', { name: 'Close' }).click();
      r[tag + 'Closes'] = !(await note.isVisible());
      await b.close();
    }
    return JSON.stringify(r);
  }`);
  check("notifications blocked reads right and the switch is off", e.denied && e.deniedOff);
  for (const tag of ["desktop", "phone"]) {
    check(`${tag}: storage blocked shows a one-line notice over the room, above the bar`, e[tag + "Room"] && e[tag + "Above"]);
    check(`${tag}: storage blocked shows in Settings`, e[tag + "Panel"]);
    check(`${tag}: the room notice can be closed`, e[tag + "Closes"]);
  }
} finally {
  cli("close");
}
console.log(failed ? `\n${failed} failed` : "\nall passed");
process.exit(failed ? 1 : 0);
