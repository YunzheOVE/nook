// The owner's screenshot tour (headless): the main scene idle and on a break, and every sheet
// (Sounds Mix and Music, Day, Tasks, Settings' three tabs) at 1440 × 900 and 390 × 844, with
// a few realistic tasks and a finished session so the sheets show real content. Fails on any
// console or page error. Needs a running production server and playwright-cli.
//
//   node scripts/tour-screenshots.mjs [--base http://localhost:3100]
import { mkdirSync } from "node:fs";
import { baseFrom, session } from "./pw.mjs";

const base = baseFrom(process.argv.slice(2));
const SHOTS = "docs/screenshots/tour";
mkdirSync(SHOTS, { recursive: true });
const { cli, run } = session("tour");

cli("open", `${base}/`);
let errors = [];
try {
  for (const [tag, w, h] of [["desktop", 1440, 900], ["phone", 390, 844]]) {
    const r = run(`async page => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await page.setViewportSize({ width: ${w}, height: ${h} });
      await page.goto(${JSON.stringify(base)} + '/');
      await page.evaluate(() => {
        localStorage.clear();
        localStorage.setItem('nook:meta', JSON.stringify({ v: 2, migratedAt: Date.now(), from: 'fresh' }));
      });
      await page.reload();
      await page.locator('[data-geo=primary]:not([disabled])').waitFor();
      const shot = (name) => page.screenshot({ path: ${JSON.stringify(SHOTS)} + '/${tag}-' + name + '.png' });
      const sheet = page.getByRole('dialog');
      const open = async (id) => { await page.locator('[data-geo=nav-' + id + ']').click(); await sheet.waitFor(); await page.waitForTimeout(350); };
      const close = async () => { await page.keyboard.press('Escape'); await sheet.waitFor({ state: 'hidden' }); await page.waitForTimeout(200); };
      // tasks: the first becomes this focus, the rest queue up
      await open('tasks');
      for (const t of ['Outline chapter 3', 'Read the two papers', 'Email the supervisor']) { await sheet.getByLabel('Add a task').fill(t); await page.keyboard.press('Enter'); }
      await page.waitForTimeout(200);
      await shot('tasks');
      await close();
      await page.waitForTimeout(1600);
      await shot('main-idle');
      // a finished focus: the check-in and the break
      await page.locator('[data-geo=primary]').click();
      await page.evaluate(() => {
        const s = JSON.parse(localStorage.getItem('nook:session')), end = Date.now() + 1200;
        localStorage.setItem('nook:session', JSON.stringify({ ...s, status: 'running', endsAt: end, remaining: 1200, startedAt: end - s.plannedMs, focusedMs: s.plannedMs - 1200 }));
      });
      await page.waitForFunction(() => document.querySelector('main')?.dataset.mode === 'short', null, { timeout: 15000 });
      await page.waitForTimeout(2200);
      await shot('main-break-check-in');
      await page.getByRole('group', { name: 'Answer' }).getByRole('button', { name: 'Done', exact: true }).click();
      await page.waitForTimeout(1800);
      await shot('main-break');
      await open('sounds'); await shot('sounds-mix');
      await sheet.locator('[data-sounds-tab=music]').click(); await page.waitForTimeout(300); await shot('sounds-music');
      await close();
      await open('day'); await shot('day'); await close();
      await open('settings');
      for (const t of ['timer', 'session', 'alerts']) { await sheet.locator('[data-settings-tab=' + t + ']').click(); await page.waitForTimeout(300); await shot('settings-' + t); }
      await close();
      return JSON.stringify({ errors });
    }`);
    errors = errors.concat(r.errors.map((e) => `${tag}: ${e}`));
    console.log(`${tag}: ${SHOTS}/${tag}-{tasks,main-idle,main-break-check-in,main-break,sounds-mix,sounds-music,day,settings-timer,settings-session,settings-alerts}.png`);
  }
} finally {
  cli("close");
}
console.log(errors.length ? `FAIL  console or page errors:\n${errors.join("\n")}` : "PASS  no console or page errors on the tour");
process.exit(errors.length ? 1 : 0);
