// M2 acceptance (PLAN §6), printed as PASS/FAIL lines. Needs a running production server
// (npm run build && npx next start -p 3100) and playwright-cli. About a minute and a half.
//
//   node scripts/m2-acceptance.mjs [--base http://localhost:3100]
//
// Sessions are shortened by writing an end a few seconds away into nook:session, which the
// page's tick picks up; everything else is real clicks and keys.
import { baseFrom, session } from "./pw.mjs";

const base = baseFrom(process.argv.slice(2));
const { cli, run } = session("m2");
let failed = 0;
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failed++;
};

const H = `
  const BASE = ${JSON.stringify(base)};
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const store = (p, k) => p.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), k);
  const fresh = async (p, extra = {}) => {
    await p.goto(BASE + '/');
    await p.evaluate((extra) => {
      localStorage.clear();
      localStorage.setItem('nook:meta', JSON.stringify({ v: 2, migratedAt: Date.now(), from: 'fresh' }));
      localStorage.setItem('nook:settings', JSON.stringify({ v: 2, minutes: { focus: 25, short: 5, long: 15 }, roundsBeforeLongBreak: 4,
        autoStartBreaks: true, autoStartFocus: false, fadeWhileFocusing: true, checkIn: true, breakSuggestions: true,
        deskWindowOnStart: false, chime: 'bell', notifications: false, calmMotion: false, room: 'cabin', ...extra }));
    }, extra);
    await p.reload();
    await p.locator('[data-geo=primary]:not([disabled])').waitFor();
  };
  // ends the current focus (or break) a few seconds from now, as if it had been running
  const endSoon = (p, ms = 1500) => p.evaluate((ms) => {
    const s = JSON.parse(localStorage.getItem('nook:session'));
    const end = Date.now() + ms;
    localStorage.setItem('nook:session', JSON.stringify({ ...s, status: 'running', plannedMs: s.plannedMs, startedAt: s.startedAt ?? end - s.plannedMs,
      endsAt: end, remaining: ms, focusedMs: s.plannedMs - ms }));
  }, ms);
  const waitMode = (p, mode) => p.waitForFunction((m) => document.querySelector('main')?.dataset.mode === m, mode, { timeout: 15000 });
  const boxes = (p) => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-geo]')].map((e) => {
    const r = e.getBoundingClientRect(); return [e.dataset.geo, [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 10) / 10)];
  })));
  const diff = (a, b) => Object.keys(a).filter((k) => !b[k] || a[k].some((v, i) => Math.abs(v - b[k][i]) > 1));
  const card = (p) => p.locator('section[aria-label="How did it go?"], section[aria-label="Break"]');
  // a control is reachable when it sits inside the viewport and its own center hit-tests to it
  const reachable = (loc) => loc.evaluate((el) => {
    const r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
    const inside = r.width > 0 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
    const hit = document.elementFromPoint(x, y);
    return inside && !!hit && el.contains(hit) ? 'ok' : (el.getAttribute('aria-label') || el.textContent.trim()) + ' at ' + [r.left, r.top, r.right, r.bottom].map(Math.round) + ' hits ' + (hit?.closest('[data-geo]')?.dataset.geo ?? hit?.tagName);
  });
  const answers = (p) => [p.getByRole('button', { name: 'Close (Esc)' }), ...['Done', 'Partly', 'Not yet'].map((n) => p.getByRole('group', { name: 'Answer' }).getByRole('button', { name: n, exact: true }))];
`;

cli("open", `${base}/`);
try {
  // ---- finish a focus with an intention: check-in and break together; one tap closes it ----
  const a = run(`async page => {${H}
    // console and page errors for the whole run, read back at the end
    page.__m2Errors = [];
    page.on('pageerror', (e) => page.__m2Errors.push(String(e)));
    page.on('console', (msg) => { if (msg.type() === 'error') page.__m2Errors.push(msg.text()); });
    await page.setViewportSize({ width: 1440, height: 900 });
    await fresh(page);
    const line = page.getByLabel('Focus task');
    await line.fill('Write the intro');
    await page.locator('[data-geo=primary]').click();
    // the line stays editable while the focus runs
    await line.fill('Write the intro, roughly');
    await line.fill('Write the intro');
    const r = { editable: await line.getAttribute('readonly') === null, typed: (await store(page, 'nook:session')).intention };
    await endSoon(page);
    await waitMode(page, 'short');
    await page.waitForTimeout(400);
    const c = card(page);
    r.asking = await c.getByText('How did it go?').isVisible();
    r.breakShown = await c.getByRole('heading', { name: 'Break. Leave the desk.' }).isVisible();
    r.suggestion = await c.locator('h2 + p').innerText();
    const t1 = await c.getByText(/Back to the desk in/).innerText();
    await page.waitForTimeout(2100);
    r.counting = [t1, await c.getByText(/Back to the desk in/).innerText()];
    await c.getByRole('button', { name: 'Partly' }).click();
    await page.waitForTimeout(300);
    r.closed = !(await page.getByText('How did it go?').isVisible());
    r.breakStill = await page.getByRole('heading', { name: 'Break. Leave the desk.' }).isVisible();
    const days = await store(page, 'nook:days');
    r.outcome = days.byDay[today()].records[0].outcome;
    r.intention = (await store(page, 'nook:session')).intention;
    return JSON.stringify(r);
  }`);
  check("the intention can be edited while focusing", a.editable && a.typed === "Write the intro", a.typed);
  check("check-in and break card show together", a.asking && a.breakShown);
  check("the break shows a suggestion", a.suggestion.length > 5, a.suggestion);
  check("the break counts down while the check-in is open", a.counting[0] !== a.counting[1], a.counting.join(" → "));
  check("one tap closes the check-in; the break card stays", a.closed && a.breakStill);
  check("the answer is saved on the record", a.outcome === "part", a.outcome);
  check("Partly keeps the intention", a.intention === "Write the intro", a.intention);

  // ---- Done finishes the task and pulls the next queued one; Esc closes; tick in the idle bar ----
  const d = run(`async page => {${H}
    await fresh(page);
    await page.getByLabel('Focus task').fill('Task A');
    await page.locator('[data-geo=nav-tasks]').click();
    for (const t of ['Task B', 'Task C']) { await page.getByLabel('Add a task').fill(t); await page.keyboard.press('Enter'); }
    await page.keyboard.press('Escape');
    await page.locator('[data-geo=primary]').click();
    await endSoon(page);
    await waitMode(page, 'short');
    await card(page).getByRole('button', { name: 'Done' }).click();
    await page.waitForTimeout(300);
    const r = { intention: (await store(page, 'nook:session')).intention, queue: await store(page, 'nook:queue'),
      done: (await store(page, 'nook:days')).byDay[today()].done, outcome: (await store(page, 'nook:days')).byDay[today()].records[0].outcome };
    // the next focus: Esc closes its check-in without an answer
    await page.locator('[data-geo=skip]').click();
    await page.locator('[data-geo=primary]').click();
    await endSoon(page);
    await waitMode(page, 'short');
    await page.locator('body').click({ position: { x: 700, y: 400 } });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    r.escClosed = !(await page.getByText('How did it go?').isVisible());
    r.noAnswer = (await store(page, 'nook:days')).byDay[today()].records[1].outcome;
    // the tick in the idle bar
    await page.locator('[data-geo=skip]').click();
    await page.locator('[data-geo=tick]').click();
    r.afterTick = { intention: (await store(page, 'nook:session')).intention, queue: await store(page, 'nook:queue'),
      done: (await store(page, 'nook:days')).byDay[today()].done };
    // picking a queued task swaps the current intention back to the top
    await page.locator('[data-geo=nav-tasks]').click();
    await page.getByLabel('Add a task').fill('Task D'); await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'Work on “Task D” now' }).click();
    await page.waitForTimeout(200);
    r.picked = { intention: (await store(page, 'nook:session')).intention, queue: await store(page, 'nook:queue') };
    return JSON.stringify(r);
  }`);
  check("Done moves the task to finished", JSON.stringify(d.done) === '["Task A"]', JSON.stringify(d.done));
  check("Done pulls the next queued task up", d.intention === "Task B" && JSON.stringify(d.queue) === '["Task C"]', `${d.intention} / ${JSON.stringify(d.queue)}`);
  check("Done is saved on the record", d.outcome === "done");
  check("Esc closes the check-in, leaving no answer", d.escClosed && d.noAnswer === null);
  check("the tick in the idle bar finishes the task too", d.afterTick.intention === "Task C" && d.afterTick.done.join() === "Task A,Task B", JSON.stringify(d.afterTick));
  check("picking a queued task puts the current one back on top", d.picked.intention === "Task D" && d.picked.queue[0] === "Task C", JSON.stringify(d.picked));

  // ---- the line changed during the break: Done on the check-in still finishes the focus's task ----
  const e = run(`async page => {${H}
    await fresh(page);
    const line = page.locator('[data-geo=intention] input');
    await page.getByLabel('Focus task').fill('Task A');
    await page.locator('[data-geo=nav-tasks]').click();
    await page.getByLabel('Add a task').fill('Task C'); await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    await page.locator('[data-geo=primary]').click();
    await endSoon(page);
    await waitMode(page, 'short');
    await line.fill('Task B'); await page.waitForTimeout(200);
    const r = { label: await card(page).locator('[data-checkin-task]').innerText() };
    await card(page).getByRole('button', { name: 'Done' }).click();
    await page.waitForTimeout(300);
    const days = (await store(page, 'nook:days')).byDay[today()];
    Object.assign(r, { bar: await line.inputValue(), intention: (await store(page, 'nook:session')).intention, queue: await store(page, 'nook:queue'),
      done: days.done, record: { intention: days.records[0].intention, outcome: days.records[0].outcome } });
    await page.locator('[data-geo=nav-tasks]').click(); await page.getByRole('dialog').waitFor();
    r.doneToday = await page.getByRole('dialog').getByRole('list', { name: 'Done today' }).innerText();
    await page.keyboard.press('Escape');
    return JSON.stringify(r);
  }`);
  check("the check-in names the focus's own task after the line was changed on the break", e.label === "Task A", e.label);
  check("Done on that check-in finishes Task A: in Finished today and on the record", e.done.join() === "Task A" && e.doneToday.includes("Task A") && !e.doneToday.includes("Task B")
    && e.record.intention === "Task A" && e.record.outcome === "done", JSON.stringify({ done: e.done, record: e.record, doneToday: e.doneToday }));
  check("the line keeps Task B, and the queue is untouched", e.bar === "Task B" && e.intention === "Task B" && e.queue.join() === "Task C", `${e.bar} / ${e.intention} / ${e.queue}`);

  // ---- the Tasks sheet: from the nav; reorder, bring up, remove, done today ----
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const k = run(`async page => {${H}
      await page.setViewportSize({ width: ${w}, height: ${h} });
      await fresh(page);
      const sheet = page.getByRole('dialog');
      const r = {};
      await page.locator('[data-geo=nav-tasks]').click(); await sheet.waitFor(); await page.waitForTimeout(300);
      r.title = await sheet.getByRole('heading', { level: 2 }).innerText();
      r.navPressed = await page.locator('[data-geo=nav-tasks]').getAttribute('aria-pressed');
      r.empty = await sheet.locator('[data-tasks=empty]').isVisible();
      await sheet.getByLabel('Focus task').fill('Write the intro');
      for (const t of ['Outline', 'Edit', 'Send']) { await sheet.getByLabel('Add a task').fill(t); await page.keyboard.press('Enter'); }
      await sheet.getByRole('button', { name: 'Move “Send” up' }).click();
      r.afterUp = await store(page, 'nook:queue');
      await sheet.getByRole('button', { name: 'Move “Outline” down' }).click();
      r.afterDown = await store(page, 'nook:queue');
      r.topUpDisabled = await sheet.getByRole('button', { name: 'Move “Send” up' }).isDisabled();
      await sheet.getByRole('button', { name: 'Remove “Edit”' }).click();
      r.afterRemove = await store(page, 'nook:queue');
      await sheet.getByRole('button', { name: 'Mark this task done' }).click();
      await page.waitForTimeout(200);
      r.intention = (await store(page, 'nook:session')).intention;
      r.doneToday = await sheet.getByRole('list', { name: 'Done today' }).innerText();
      r.scrollbar = await sheet.evaluate((e) => { const b = e.querySelector('[class*=overflow-y-auto]'); const cs = getComputedStyle(b); return { gutter: cs.scrollbarGutter, width: cs.scrollbarWidth, bar: b.offsetWidth - b.clientWidth }; });
      await page.screenshot({ path: 'docs/screenshots/m2/${w}-tasks-sheet.png' });
      // a queued row itself brings its task up to this focus
      await sheet.locator('[data-tasks=pick]', { hasText: 'Outline' }).click();
      r.rowPicked = { intention: (await store(page, 'nook:session')).intention, queue: await store(page, 'nook:queue') };
      await page.keyboard.press('Escape'); await sheet.waitFor({ state: 'hidden' });
      return JSON.stringify(r);
    }`);
    check(`${w}px the Tasks nav item opens the Tasks sheet`, k.title === "Tasks" && k.navPressed === "true", `${k.title} / ${k.navPressed}`);
    check(`${w}px the empty queue says what to do`, k.empty);
    check(`${w}px tasks move up and down`, k.afterUp.join() === "Outline,Send,Edit" && k.afterDown.join() === "Send,Outline,Edit" && k.topUpDisabled, `${k.afterUp} / ${k.afterDown}`);
    check(`${w}px a task can be removed`, k.afterRemove.join() === "Send,Outline", k.afterRemove.join());
    check(`${w}px done in the sheet finishes the task and lists it under Done today`, k.intention === "Send" && k.doneToday.includes("Write the intro"), `${k.intention} / ${k.doneToday}`);
    check(`${w}px the sheet shows no native scrollbar`, k.scrollbar.width === "none" && k.scrollbar.gutter !== "stable" && k.scrollbar.bar === 0, JSON.stringify(k.scrollbar));
    check(`${w}px clicking a queued row makes it this focus`, k.rowPicked.intention === "Outline" && k.rowPicked.queue.join() === "Send", JSON.stringify(k.rowPicked));
  }

  // ---- the bar is never blank while a task exists; edit and finish while a focus runs ----
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const b = run(`async page => {${H}
      await page.setViewportSize({ width: ${w}, height: ${h} });
      await fresh(page);
      const sheet = page.getByRole('dialog');
      const line = page.locator('[data-geo=intention] input');
      const tick = page.locator('[data-geo=tick]');
      const r = { tickOffBlank: await tick.isDisabled() };
      // the first task added in Tasks becomes this focus and shows on the bar at once
      await page.locator('[data-geo=nav-tasks]').click(); await sheet.waitFor();
      await sheet.getByLabel('Add a task').fill('Plan the essay'); await page.keyboard.press('Enter');
      await sheet.getByLabel('Add a task').fill('Read chapter 4'); await page.keyboard.press('Enter');
      r.sheetLine = await sheet.getByLabel('Focus task').inputValue();
      await page.keyboard.press('Escape'); await sheet.waitFor({ state: 'hidden' });
      r.bar = await line.inputValue();
      r.queue = await store(page, 'nook:queue');
      r.tickOn = !(await tick.isDisabled());
      r.shown = await line.evaluate((e) => { const cs = getComputedStyle(e); return { border: cs.borderTopWidth !== '0px' && cs.borderTopColor !== 'rgba(0, 0, 0, 0)', width: Math.round(e.getBoundingClientRect().width), clipped: e.scrollWidth > e.clientWidth + 1 }; });
      // while the focus runs: edit the line, then tick it done and get the next one
      await page.locator('[data-geo=primary]').click();
      await line.fill('Plan the essay outline');
      r.edited = (await store(page, 'nook:session')).intention;
      await tick.click(); await page.waitForTimeout(150);
      r.afterTick = { bar: await line.inputValue(), status: (await store(page, 'nook:session')).status, done: (await store(page, 'nook:days')).byDay[today()].done };
      // tasks added while a focus runs go to Up next; the bar keeps its task
      await page.locator('[data-geo=nav-tasks]').click(); await sheet.waitFor();
      await sheet.getByLabel('Add a task').fill('Send it'); await page.keyboard.press('Enter');
      await page.keyboard.press('Escape'); await sheet.waitFor({ state: 'hidden' });
      r.runningAdd = { bar: await line.inputValue(), queue: await store(page, 'nook:queue') };
      // clearing the line with tasks queued: the slot offers the next one instead of a blank bar
      await line.fill(''); await line.blur(); await page.waitForTimeout(100);
      const next = page.locator('[data-geo=next-task]');
      r.offer = (await next.isVisible()) ? await next.innerText() : null;
      await page.screenshot({ path: 'docs/screenshots/m2/${w}-next-task.png' });
      await next.click(); await page.waitForTimeout(100);
      r.afterOffer = { bar: await line.inputValue(), queue: await store(page, 'nook:queue') };
      await page.screenshot({ path: 'docs/screenshots/m2/${w}-running-task.png' });
      // finish the last one: an empty list leaves an empty field, never a stuck state
      await tick.click(); await page.waitForTimeout(150);
      r.empty = { bar: await line.inputValue(), placeholder: await line.getAttribute('placeholder'), tickOff: await tick.isDisabled(), offer: await next.count() };
      return JSON.stringify(r);
    }`);
    check(`${w}px with no task the tick is off`, b.tickOffBlank);
    check(`${w}px the first task added in Tasks shows on the bar at once`, b.bar === "Plan the essay" && b.sheetLine === "Plan the essay" && b.tickOn, `${b.bar} / ${b.sheetLine}`);
    check(`${w}px later tasks queue up next`, b.queue.join() === "Read chapter 4", b.queue.join());
    check(`${w}px the bar's field has a visible border and room for its text`, b.shown.border && b.shown.width >= 150 && !b.shown.clipped, JSON.stringify(b.shown));
    check(`${w}px the line can be edited while a focus runs`, b.edited === "Plan the essay outline", b.edited);
    check(`${w}px the tick finishes the task while running and pulls the next one in`, b.afterTick.bar === "Read chapter 4" && b.afterTick.status === "running" && b.afterTick.done.join() === "Plan the essay outline", JSON.stringify(b.afterTick));
    check(`${w}px a task added while running queues behind the current one`, b.runningAdd.bar === "Read chapter 4" && b.runningAdd.queue.join() === "Send it", JSON.stringify(b.runningAdd));
    check(`${w}px a blank line with tasks queued offers the next one`, b.offer !== null && b.offer.includes("Send it"), String(b.offer));
    check(`${w}px one tap on the offer makes it this focus`, b.afterOffer.bar === "Send it" && b.afterOffer.queue.length === 0, JSON.stringify(b.afterOffer));
    check(`${w}px with every task done the line is an empty field with a short placeholder`, b.empty.bar === "" && b.empty.placeholder === "Focus task…" && b.empty.tickOff && b.empty.offer === 0, JSON.stringify(b.empty));
  }

  // ---- auto-start focus: the right intention, no check-in left over ----
  const s = run(`async page => {${H}
    await fresh(page, { autoStartFocus: true });
    await page.getByLabel('Focus task').fill('Keep going');
    await page.locator('[data-geo=primary]').click();
    await endSoon(page);
    await waitMode(page, 'short');
    await endSoon(page, 1200); // the break ends while the check-in is still open
    await waitMode(page, 'focus');
    await page.waitForTimeout(400);
    const ses = await store(page, 'nook:session');
    return JSON.stringify({ status: ses.status, intention: ses.intention, checkIn: ses.checkIn, cardGone: (await card(page).count()) === 0 });
  }`);
  check("auto-started focus runs with the intention", s.status === "running" && s.intention === "Keep going", `${s.status} / ${s.intention}`);
  check("no check-in carried into the next focus", s.checkIn === null && s.cardGone);

  // ---- geometry: long intention, queue empty and full, the card, a focused input (phone keyboard) ----
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const g = run(`async page => {${H}
      await page.setViewportSize({ width: ${w}, height: ${h} });
      await fresh(page);
      const canvas = () => page.locator('main canvas').boundingBox();
      const base = await boxes(page), c0 = await canvas();
      const out = [];
      const snap = async (label) => out.push([label, diff(base, await boxes(page))]);
      const line = page.getByLabel('Focus task');
      await line.fill('A very long intention that keeps going '.repeat(6).slice(0, 200)); await snap('200-char intention');
      await line.focus(); await snap('intention focused');
      const c1 = await canvas();
      await page.locator('[data-geo=nav-tasks]').click(); await page.waitForTimeout(250); await snap('queue empty');
      for (let i = 0; i < 20; i++) { await page.getByLabel('Add a task').fill('Queued task number ' + i + ' with a fairly long name'); await page.keyboard.press('Enter'); }
      await snap('queue full'); const full = await page.getByPlaceholder('The list is full').count();
      await page.keyboard.press('Escape'); await page.waitForTimeout(250);
      await page.locator('[data-geo=primary]').click(); await endSoon(page); await waitMode(page, 'short'); await page.waitForTimeout(500);
      await snap('check-in and break card');
      const cb = await card(page).boundingBox(), bar = (await boxes(page)).bar;
      const overlap = cb.y + cb.height > bar[1];
      const buttons = [];
      for (const b of answers(page)) buttons.push(await reachable(b));
      await page.screenshot({ path: 'docs/screenshots/m2/${w}-check-in.png' });
      return JSON.stringify({ out, canvasSame: JSON.stringify(c0) === JSON.stringify(c1), full, overlap, buttons,
        overflow: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth) });
    }`);
    for (const [label, moved] of g.out) check(`${w}px geometry: ${label}`, moved.length === 0, moved.join(", "));
    check(`${w}px a focused intention doesn't reflow the room`, g.canvasSame);
    check(`${w}px the queue says when it is full`, g.full === 1);
    check(`${w}px the card stays clear of the bar; no horizontal scroll`, !g.overlap && !g.overflow);
    check(`${w}px with a 200-char intention, Close, Done, Partly and Not yet are on screen and reachable`, g.buttons.every((b) => b === 'ok'), g.buttons.filter((b) => b !== 'ok').join('; '));
  }

  // ---- tablet widths: the check-in's Close and the greeting's Dismiss sit clear of the header ----
  for (const w of [640, 768, 900, 1024, 1280]) {
    const t = run(`async page => {${H}
      await page.setViewportSize({ width: ${w}, height: 900 });
      await fresh(page);
      await page.getByLabel('Focus task').fill('Write the intro');
      await page.locator('[data-geo=primary]').click(); await endSoon(page); await waitMode(page, 'short'); await page.waitForTimeout(500);
      const checkIn = [];
      for (const b of answers(page)) checkIn.push(await reachable(b));
      await fresh(page);
      const y = new Date(); y.setDate(y.getDate() - 1);
      const key = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0');
      await page.evaluate((key) => localStorage.setItem('nook:note', JSON.stringify({ v: 2, text: 'Start with the outline', writtenOn: key, dismissed: false })), key);
      await page.reload(); await page.locator('[data-note-greeting]').waitFor();
      const dismiss = await reachable(page.getByRole('button', { name: 'Dismiss' }));
      return JSON.stringify({ checkIn, dismiss });
    }`);
    check(`${w}px the check-in's Close and answers are clear of the header`, t.checkIn.every((b) => b === 'ok'), t.checkIn.filter((b) => b !== 'ok').join('; '));
    check(`${w}px the greeting's Dismiss is clear of the header`, t.dismiss === 'ok', t.dismiss);
  }

  // ---- 320px: the header wraps to two rows; the check-in and the greeting sit below both ----
  const nar = run(`async page => {${H}
    await page.setViewportSize({ width: 320, height: 844 });
    const head = () => page.evaluate(() => ['room-name', 'sound', 'nav'].map((g) => { const r = document.querySelector('[data-geo=' + g + ']').getBoundingClientRect(); return [g, r.left, r.top, r.right, r.bottom]; }));
    const hits = (c, hs) => hs.filter(([, l, t, r, b]) => c.x < r && c.x + c.width > l && c.y < b && c.y + c.height > t).map(([g]) => g);
    await fresh(page);
    await page.getByLabel('Focus task').fill('Write the intro');
    await page.locator('[data-geo=primary]').click(); await endSoon(page); await waitMode(page, 'short'); await page.waitForTimeout(500);
    const ci = await page.locator('section[aria-label="How did it go?"]').boundingBox(), h1 = await head();
    const buttons = [];
    for (const b of answers(page)) buttons.push(await reachable(b));
    await page.screenshot({ path: 'docs/screenshots/m2/320-check-in.png' });
    await fresh(page);
    const y = new Date(); y.setDate(y.getDate() - 1);
    const key = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0');
    await page.evaluate((key) => localStorage.setItem('nook:note', JSON.stringify({ v: 2, text: 'Start with the outline', writtenOn: key, dismissed: false })), key);
    await page.reload(); await page.locator('[data-note-greeting]').waitFor(); await page.waitForTimeout(300);
    const gr = await page.locator('[data-note-greeting]').boundingBox(), h2 = await head();
    await page.screenshot({ path: 'docs/screenshots/m2/320-greeting.png' });
    return JSON.stringify({ wrapped: h1[0][2] > h1[2][4], checkIn: hits(ci, h1), greeting: hits(gr, h2), ciTop: ci.y, grTop: gr.y, nameBottom: h1[0][4], buttons,
      dismiss: await reachable(page.getByRole('button', { name: 'Dismiss' })) });
  }`);
  check("320x844 the check-in card overlaps neither the room name, the sound chip nor the nav", nar.checkIn.length === 0, `hits ${nar.checkIn}; card top ${nar.ciTop}, name bottom ${nar.nameBottom}, wrapped ${nar.wrapped}`);
  check("320x844 the greeting card overlaps neither the room name, the sound chip nor the nav", nar.greeting.length === 0, `hits ${nar.greeting}; card top ${nar.grTop}`);
  check("320x844 the check-in's Close and answers and the greeting's Dismiss are reachable", nar.buttons.every((b) => b === 'ok') && nar.dismiss === 'ok', [...nar.buttons, nar.dismiss].filter((b) => b !== 'ok').join('; '));

  // ---- 320px: the running timer's action keeps its icon ----
  const n = run(`async page => {${H}
    await page.setViewportSize({ width: 320, height: 640 });
    await fresh(page);
    await page.locator('[data-geo=primary]').click(); await page.waitForTimeout(300);
    const r = await page.locator('[data-geo=primary]').evaluate((b) => {
      const box = b.getBoundingClientRect(), icon = b.querySelector('svg').getBoundingClientRect();
      return { w: Math.round(icon.width), inside: icon.left >= box.left && icon.right <= box.right, name: b.textContent.trim(),
        overflow: document.documentElement.scrollWidth > innerWidth };
    });
    await page.screenshot({ path: 'docs/screenshots/m2/320-running.png' });
    return JSON.stringify(r);
  }`);
  check("320px the running action shows its icon inside the button and is named Pause", n.w >= 15 && n.inside && n.name === "Pause" && !n.overflow, JSON.stringify(n));
  const errs = run(`async page => JSON.stringify(page.__m2Errors ?? null)`);
  check("no console or page errors over the run", Array.isArray(errs) && errs.length === 0, JSON.stringify(errs).slice(0, 300));
} finally {
  cli("close");
}
console.log(failed ? `\nFAIL: ${failed} check(s) failed` : "\nPASS: all M2 checks");
process.exit(failed ? 1 : 0);
