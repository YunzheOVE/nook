// M0 acceptance (PLAN §6, M11): load a profile holding ws.* data, open / once, check nook:* and
// nook:meta, check ws.* is unchanged, then use the app on the same profile (start, pause, each
// panel, a reload) and check the migration never runs again and ws.* is still byte-for-byte the
// same, so the old build, if rolled back, finds its data intact.
//
//   node scripts/m0-acceptance.mjs [fixture|path/to/export.json] [--base http://localhost:3100]
//
// A fixture name comes from src/core/fixtures.ts (default: heavy). To use real data, export it in the
// browser console on the old app:  copy(JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k]) => k.startsWith("ws.")))))
// and save it to a file outside the repo.
// Needs a running server (npm run build && npx next start -p 3100) and playwright-cli.
import { readFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
import { FIXTURE_NAMES, expected, makeFixtures } from "../src/core/fixtures.ts";
import { oracle } from "./ws-oracle.mjs";
import { baseFrom, session } from "./pw.mjs";

const args = process.argv.slice(2);
const base = baseFrom(args);
const source = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--base") ?? "heavy";
const isFixture = FIXTURE_NAMES.includes(source);
const seedNow = Date.now();
// fixtures are placed relative to now, so a "running" one is still running in the browser
const seed = isFixture ? makeFixtures(seedNow)[source] : JSON.parse(readFileSync(source, "utf8"));
const shots = join("docs", "screenshots", "m0");
mkdirSync(shots, { recursive: true });
const { cli, run } = session("m0");

cli("open", `${base}/`);
try {
  // 1. seed the profile and load / once
  const state = run(`async page => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('about:blank'); // the page cli open loaded can't write after the seed
    // Seed and record from an init script, so both happen before the app's own scripts run on the
    // load: the app can't migrate (or write anything) between the clear and the seed. Since M1 the
    // app completes an expired timer right after the migration, so record what the migration itself
    // wrote: the first write of each nook:* key on this load. The seed runs once per tab.
    await page.addInitScript((seed) => {
      if (!sessionStorage.getItem('m0-seeded')) {
        sessionStorage.setItem('m0-seeded', '1');
        localStorage.clear();
        for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
      }
      const first = (window.__m0First = {});
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (this === window.localStorage && k.startsWith('nook:') && !(k in first)) first[k] = String(v);
        return set.call(this, k, v);
      };
    }, ${JSON.stringify(seed)});
    await page.goto(${JSON.stringify(base + "/")});
    await page.waitForFunction(() => localStorage.getItem('nook:meta') !== null, null, { timeout: 10000 });
    await page.screenshot({ path: ${JSON.stringify(join(shots, "desktop.png"))} });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: ${JSON.stringify(join(shots, "phone.png"))} });
    await page.setViewportSize({ width: 1440, height: 900 });
    return JSON.stringify(await page.evaluate(() => ({
      ...Object.fromEntries(Object.entries(localStorage).filter(([k]) => !k.startsWith('nook:'))),
      ...window.__m0First,
    })));
  }`);

  const wsOf = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => k.startsWith("ws.")));
  assert.deepEqual(wsOf(state), wsOf(seed), "ws.* unchanged");
  const nook = (k) => JSON.parse(state[`nook:${k}`]);
  const meta = nook("meta");
  assert.equal(meta.v, 2);
  assert.ok(meta.migratedAt >= seedNow && meta.migratedAt <= Date.now(), "meta.migratedAt is the load time");
  assert.equal(meta.from, Object.keys(wsOf(seed)).length ? "ws" : "fresh");
  const KEYS = ["settings", "sounds", "session", "days", "queue", "note", "objects"];
  if (isFixture) {
    // every key, in full, against values written by hand (src/core/fixtures.ts)
    const want = expected(source, seedNow, meta.migratedAt);
    for (const k of KEYS) assert.deepEqual(nook(k), want[k], `nook:${k}`);
    console.log(`✓ migration from "${source}": every nook:* key matches the hand-written expectation; ws.* unchanged`);
  } else {
    // real data: every key, in full, against ws-oracle.mjs, an independent statement of §4.2
    const want = oracle(seed, meta.migratedAt);
    for (const k of KEYS) assert.deepEqual(nook(k), want[k], `nook:${k}`);
    console.log(`✓ migration from ${source}: every nook:* key matches the independent oracle; ws.* unchanged (${Object.keys(wsOf(seed)).length} keys)`);
  }

  // 2. use the app on the same profile: start, pause, each panel, a reload. The migration has
  // run (nook:meta stays as written) and ws.* is never touched.
  const use = run(`async page => {
    const log = [];
    const meta = () => page.evaluate(() => localStorage.getItem('nook:meta'));
    const before = await meta();
    await page.goto(${JSON.stringify(base + "/")});
    const primary = page.locator('[data-geo=primary]:not([disabled])');
    await primary.waitFor();
    if (/Pause/.test(await primary.innerText())) await primary.click();
    await primary.click();
    await page.waitForTimeout(1500);
    log.push('after start:' + (await primary.innerText()).trim());
    await primary.click();
    log.push('after pause:' + (await primary.innerText()).trim());
    for (const id of ['tasks', 'sounds', 'day', 'settings']) {
      await page.locator('[data-geo=nav-' + id + ']').click();
      await page.waitForTimeout(400);
      log.push(id + ':' + (await page.locator('[data-geo=nav-' + id + ']').getAttribute('aria-pressed')));
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
    }
    await page.reload();
    await primary.waitFor();
    return JSON.stringify({ log, sameMeta: before === (await meta()),
      ws: await page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => k.startsWith('ws.')))) });
  }`);
  console.log("  app:", use.log.join(" | "));
  assert.match(use.log[0], /Pause/);
  assert.match(use.log[1], /Resume|Start/);
  assert.deepEqual(use.log.slice(2).map((s) => s.split(":")[1]), ["true", "true", "true", "true"]);
  assert.ok(use.sameMeta, "the migration ran once (nook:meta unchanged after use and a reload)");
  assert.deepEqual(use.ws, wsOf(seed), "ws.* unchanged after using the app");
  console.log("✓ after using the app and a reload: no second migration, ws.* still unchanged");
  console.log("✓ M0 acceptance passed");
} finally {
  cli("close");
}
