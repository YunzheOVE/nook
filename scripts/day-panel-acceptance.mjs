// Day panel and note greeting acceptance (PLAN §6b day-panel, M7), printed as PASS/FAIL lines.
// Needs day-core merged (the numbers and the note rules), a running production server
// (npm run build && npx next start -p 3100) and playwright-cli. About a minute.
//
//   node scripts/day-panel-acceptance.mjs [--base http://localhost:3100]
//
// Sessions are shortened by writing an end a few seconds away into nook:session; the clock is
// moved two days forward with Playwright's clock for the greeting, in a context of its own. Everything else is real clicks.
// Screenshots go to docs/screenshots/day-panel/.
import { baseFrom, session } from "./pw.mjs";

const base = baseFrom(process.argv.slice(2));
const { cli, run } = session("day-panel");
let failed = 0;
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failed++;
};

const H = `
  const BASE = ${JSON.stringify(base)};
  const SETTINGS = { v: 2, minutes: { focus: 25, short: 5, long: 15 }, roundsBeforeLongBreak: 4,
    autoStartBreaks: true, autoStartFocus: false, fadeWhileFocusing: false, checkIn: true, breakSuggestions: true,
    deskWindowOnStart: false, chime: 'off', notifications: false, calmMotion: false, room: 'cabin' };
  const ready = (p) => p.locator('[data-geo=primary]:not([disabled])').waitFor();
  const fresh = async (p) => {
    await p.goto(BASE + '/');
    await p.evaluate((s) => {
      localStorage.clear();
      localStorage.setItem('nook:meta', JSON.stringify({ v: 2, migratedAt: Date.now(), from: 'fresh' }));
      localStorage.setItem('nook:settings', JSON.stringify(s));
    }, SETTINGS);
    await p.reload();
    await ready(p);
  };
  const endSoon = (p, ms = 1500) => p.evaluate((ms) => {
    const s = JSON.parse(localStorage.getItem('nook:session'));
    const end = Date.now() + ms;
    localStorage.setItem('nook:session', JSON.stringify({ ...s, status: 'running', startedAt: s.startedAt ?? end - s.plannedMs,
      endsAt: end, remaining: ms, focusedMs: s.plannedMs - ms }));
  }, ms);
  const waitMode = (p, mode) => p.waitForFunction((m) => document.querySelector('main')?.dataset.mode === m, mode, { timeout: 15000 });
  const focusWith = async (p, text, answer) => {
    await p.getByLabel('Focus task').fill(text);
    await p.locator('[data-geo=primary]').click();
    await endSoon(p);
    await waitMode(p, 'short');
    await p.locator('section[aria-label="How did it go?"]').getByRole('button', { name: answer }).click();
    await p.waitForTimeout(200);
    await endSoon(p, 800); // the break ends too, back to an idle focus
    await waitMode(p, 'focus');
  };
  const openDay = async (p) => {
    await p.locator('[data-geo=nav-day]').click();
    const sheet = p.getByRole('dialog', { name: 'Day' });
    await sheet.waitFor();
    await p.waitForTimeout(400);
    return sheet;
  };
  const closeSheet = async (p) => { await p.keyboard.press('Escape'); await p.waitForTimeout(400); };
  const greeting = (p) => p.locator('[data-note-greeting]');
`;

cli("open", `${base}/`);
try {
  for (const w of [1440, 390]) {
    const h = w === 1440 ? 900 : 844;
    const r = run(`async root => {${H}
      const ctx = await root.context().browser().newContext({ viewport: { width: ${w}, height: ${h} } });
      const page = await ctx.newPage();
      const r = {};

      // ---- empty state on a fresh profile ----
      await fresh(page);
      let sheet = await openDay(page);
      r.empty = await sheet.locator('[data-day=empty]').isVisible();
      r.emptyText = await sheet.locator('[data-day=empty]').innerText().catch(() => '');
      r.emptyTotal = await sheet.locator('[data-day=total]').innerText();
      await page.screenshot({ path: 'docs/screenshots/day-panel/${w}-empty.png' });
      await closeSheet(page);

      // ---- two sessions with check-ins: two cards with intentions and outcomes ----
      await focusWith(page, 'Write the intro', 'Done');
      await focusWith(page, 'Fix the chart labels', 'Not yet');
      sheet = await openDay(page);
      const cards = sheet.locator('[data-day=card]');
      r.cards = await cards.count();
      r.cardText = await cards.allInnerTexts();
      r.outcomes = await sheet.locator('[data-outcome]').evaluateAll((els) => els.map((e) => e.dataset.outcome));
      r.finished = await sheet.getByRole('list', { name: 'Finished today' }).innerText().catch(() => '');
      r.bars = await sheet.locator('[data-day=week] li').count();
      await page.screenshot({ path: 'docs/screenshots/day-panel/${w}-two-sessions.png' });

      // ---- the note: written today, no greeting today ----
      const field = sheet.getByRole('textbox', { name: 'Note to tomorrow' });
      await field.fill('Start with the chart labels, then email Sam.');
      await page.waitForTimeout(200);
      r.noteStored = JSON.parse(await page.evaluate(() => localStorage.getItem('nook:note')) || 'null');
      await page.screenshot({ path: 'docs/screenshots/day-panel/${w}-note.png' });
      await closeSheet(page);
      await page.reload(); await ready(page); await page.waitForTimeout(400);
      r.greetingToday = await greeting(page).count();
      sheet = await openDay(page);
      r.noteKept = await sheet.getByRole('textbox', { name: 'Note to tomorrow' }).inputValue();
      await closeSheet(page);

      // ---- two days later: the greeting, after a reload too, gone on Dismiss ----
      await page.clock.install({ time: Date.now() + 2 * 86400000 });
      await page.reload(); await ready(page); await page.waitForTimeout(500);
      r.greetingLater = await greeting(page).isVisible();
      r.greetingText = await greeting(page).innerText().catch(() => '');
      await page.screenshot({ path: 'docs/screenshots/day-panel/${w}-greeting.png' });
      await page.reload(); await ready(page); await page.waitForTimeout(500);
      r.greetingReload = await greeting(page).isVisible();
      if (r.greetingReload) {
        await greeting(page).getByRole('button', { name: 'Dismiss' }).click();
        await page.waitForTimeout(300);
        r.goneNow = await greeting(page).count();
        await page.reload(); await ready(page); await page.waitForTimeout(500);
        r.goneReload = await greeting(page).count();
      }
      await ctx.close();
      return JSON.stringify(r);
    }`);
    check(`${w}px empty state on a fresh profile`, r.empty && /No sessions yet today/.test(r.emptyText), r.emptyTotal);
    check(`${w}px two sessions show as two cards`, r.cards === 2, String(r.cards));
    check(
      `${w}px cards carry their intentions and outcomes`,
      r.cardText.some((t) => t.includes("Write the intro") && t.includes("Done")) &&
        r.cardText.some((t) => t.includes("Fix the chart labels") && t.includes("Not yet")),
      r.cardText.join(" | ").replace(/\n/g, " "),
    );
    check(`${w}px Done lists the task as finished`, r.finished.includes("Write the intro"), r.finished);
    check(`${w}px the week shows seven bars`, r.bars === 7, String(r.bars));
    check(`${w}px the note is saved and kept in the field`, r.noteStored?.text?.startsWith("Start with") && r.noteKept.startsWith("Start with"));
    check(`${w}px no greeting on the day the note was written`, r.greetingToday === 0);
    check(`${w}px the note greets you two days later`, r.greetingLater && r.greetingText.includes("Start with the chart labels"), r.greetingText.replace(/\n/g, " "));
    check(`${w}px the greeting survives a reload`, r.greetingReload);
    check(`${w}px Dismiss removes it, also after a reload`, r.greetingReload && r.goneNow === 0 && r.goneReload === 0);
  }

  // ---- migrated history: totals and "Details start from …"; the greeting waits for an idle focus ----
  const m = run(`async root => {${H}
    const ctx = await root.context().browser().newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const key = (t) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    const day = 86400000;
    await page.goto(BASE + '/');
    await page.evaluate(({ log }) => {
      localStorage.clear();
      localStorage.setItem('ws.log', JSON.stringify(log));
      localStorage.setItem('ws.task', JSON.stringify('Carry on'));
    }, { log: { days: { [key(Date.now() - day)]: { sessions: 3, minutes: 75 }, [key(Date.now() - 3 * day)]: { sessions: 2, minutes: 50 } },
      tasks: [{ id: '1', text: 'Old finished task', day: key(Date.now() - day), done: true }] } });
    await page.reload(); await ready(page);
    const r = { meta: await page.evaluate(() => !!localStorage.getItem('nook:meta')) };
    // details start with the first session the new app records
    await focusWith(page, 'First tracked session', 'Partly');
    const sheet = await openDay(page);
    r.details = await sheet.locator('[data-day=details-from]').innerText().catch(() => '');
    r.week = await sheet.locator('[data-day=week]').innerText();
    r.weekLine = await sheet.locator('[data-day=week] + p').innerText();
    await page.screenshot({ path: 'docs/screenshots/day-panel/1440-migrated.png' });
    await closeSheet(page);

    // a note from yesterday shows at idle, hides while a focus runs
    await page.evaluate((k) => localStorage.setItem('nook:note', JSON.stringify({ v: 2, text: 'Yesterday me says hi', writtenOn: k, dismissed: false })), key(Date.now() - day));
    await page.reload(); await ready(page); await page.waitForTimeout(400);
    r.idle = await greeting(page).isVisible();
    r.idleText = await greeting(page).innerText().catch(() => '');
    await page.locator('[data-geo=primary]').click(); await page.waitForTimeout(400);
    r.focusing = await greeting(page).count();
    await ctx.close();
    return JSON.stringify(r);
  }`);
  check("migration ran", m.meta);
  check('migrated history says "Details start from …"', /^Details start from \d+ \w+\.$/.test(m.details), m.details);
  check("migrated minutes reach the week", m.week.includes("1 h 15 min") && m.week.includes("50 min"), m.weekLine);
  check('a note from yesterday reads "From yesterday"', m.idle && /yesterday/i.test(m.idleText), m.idleText.replace(/\n/g, " "));
  check("the greeting never shows during a focus", m.focusing === 0);

  // ---- two tabs with Day open: a note written in A shows in B, and B's next edit builds on it ----
  const tt = run(`async root => {${H}
    const ctx = await root.context().browser().newContext({ viewport: { width: 1440, height: 900 } });
    const a = await ctx.newPage();
    await fresh(a);
    const b = await ctx.newPage();
    await b.goto(BASE + '/'); await ready(b);
    const fieldA = (await openDay(a)).getByRole('textbox', { name: 'Note to tomorrow' });
    const fieldB = (await openDay(b)).getByRole('textbox', { name: 'Note to tomorrow' });
    await fieldA.fill('Written in A');
    await b.waitForFunction(() => document.getElementById('day-note-field')?.value === 'Written in A', null, { timeout: 5000 }).catch(() => {});
    const r = { shownInB: await fieldB.inputValue() };
    await fieldB.press('End'); await fieldB.pressSequentially(', then B');
    await b.waitForTimeout(200);
    r.stored = JSON.parse(await b.evaluate(() => localStorage.getItem('nook:note')) || 'null')?.text;
    await ctx.close();
    return JSON.stringify(r);
  }`);
  check("a note written in tab A shows in tab B's open Day panel", tt.shownInB === "Written in A", tt.shownInB);
  check("tab B's next edit keeps tab A's note", tt.stored === "Written in A, then B", tt.stored);
} finally {
  cli("close");
}
console.log(failed ? `\nFAIL: ${failed} check(s) failed` : "\nPASS: all day-panel checks");
process.exit(failed ? 1 : 0);
