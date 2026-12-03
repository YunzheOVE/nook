// Snow Cabin Decor acceptance, printed as PASS/FAIL lines. Needs a running production server
// (npm run build && npx next start -p 3100) and playwright-cli.
//
//   node scripts/decor-acceptance.mjs [--base http://localhost:3100]
//
// Covers, at 1440 × 900, 390 × 844, and 320 × 844: floating bottom Decor tray stays low-profile
// with no blocking backdrop so both walls and furniture stay visible live, Hearth / Alcove / Nordic
// presets render distinct scenes, mix-and-match updates immediately even in Calm motion and shows
// the Custom badge, choices and companion persist across reload, the 5-button mobile top bar stays
// single-row at 390 px so the break card doesn't cover the window, and 320 px has zero horizontal
// overflow. Screenshots go to docs/screenshots/decor/.
import { mkdirSync } from "node:fs";
import { baseFrom, session } from "./pw.mjs";

const base = baseFrom(process.argv.slice(2));
const { cli, run } = session("decor-verify");
const SHOTS = "docs/screenshots/decor";
mkdirSync(SHOTS, { recursive: true });
let failed = 0;
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failed++;
};

cli("open", `${base}/`);
try {
  const res = run(`async page => {
    const BASE = ${JSON.stringify(base)};
    const SHOTS = ${JSON.stringify(SHOTS)};
    const errs = [];
    let watching = false;
    page.on('console', m => { if (watching && m.type() === 'error') errs.push(m.text()); });
    page.on('response', r => { if (watching && r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });
    page.on('pageerror', e => { if (watching) errs.push(String(e)); });

    const fresh = async (w, h) => {
      watching = false;
      await page.setViewportSize({ width: w, height: h });
      await page.goto(BASE + '/icon.svg', { waitUntil: 'networkidle' });
      await page.evaluate(() => localStorage.clear());
      watching = true;
      await page.goto(BASE + '/');
      await page.locator('[data-geo=primary]:not([disabled])').waitFor();
      await page.locator('[data-object=stove]').waitFor();
      await page.waitForTimeout(500);
    };
    const snap = () => page.evaluate(() => document.querySelector('[data-room] canvas').toDataURL());
    const trayBox = () => page.locator('[data-decor-tray]').evaluate(el => {
      const r = el.getBoundingClientRect();
      return { h: Math.round(r.height), top: Math.round(r.top), w: Math.round(r.width), overflowX: document.documentElement.scrollWidth > window.innerWidth };
    });

    // 1. Desktop 1440×900
    await fresh(1440, 900);
    const pHearth = await snap();

    await page.locator('[data-geo=nav-decor]').click();
    await page.locator('[data-decor-tray]').waitFor();
    await page.waitForTimeout(300);
    const dTray = await trayBox();
    await page.screenshot({ path: SHOTS + '/desktop-tray-presets.png' });

    // Switch to Right wall category and pick Bookcase — right wall must be 100% visible live!
    await page.locator('[data-decor-cat=rightWall]').click();
    await page.waitForTimeout(200);
    await page.getByRole('radio', { name: 'Bookcase' }).click();
    await page.waitForTimeout(250);
    await page.screenshot({ path: SHOTS + '/desktop-tray-rightwall.png' });

    // Switch back to Presets and test Alcove + Nordic
    await page.locator('[data-decor-cat=presets]').click();
    await page.waitForTimeout(150);
    await page.getByRole('button', { name: 'Alcove', exact: true }).click();
    await page.waitForTimeout(300);
    const pAlcove = await snap();
    await page.screenshot({ path: SHOTS + '/desktop-tray-alcove.png' });

    await page.getByRole('button', { name: 'Nordic', exact: true }).click();
    await page.waitForTimeout(300);
    const pNordic = await snap();
    await page.screenshot({ path: SHOTS + '/desktop-tray-nordic.png' });

    // Close via Escape
    await page.keyboard.press('Escape');
    await page.locator('[data-decor-tray]').waitFor({ state: 'hidden' });

    // Enable Calm motion in Settings
    await page.locator('[data-geo=nav-settings]').click();
    await page.getByRole('dialog').waitFor();
    await page.getByRole('dialog').getByRole('tab', { name: 'Session' }).click();
    await page.waitForTimeout(200);
    await page.getByRole('switch', { name: 'Calm motion' }).click();
    await page.waitForTimeout(200);
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({ state: 'hidden' });

    // Mix-and-match in Calm motion + Custom badge + Done button + persistence across reload
    await page.locator('[data-geo=nav-decor]').click();
    await page.locator('[data-decor-tray]').waitFor();
    const beforeCalmMix = await snap();
    await page.locator('[data-decor-cat=chair]').click();
    await page.getByRole('radio', { name: 'Wingback' }).click();
    await page.locator('[data-decor-cat=pet]').click();
    await page.getByRole('radio', { name: 'Owl' }).click();
    await page.waitForTimeout(300);
    const afterCalmMix = await snap();
    await page.locator('[data-decor-cat=presets]').click();
    await page.waitForTimeout(150);
    const customVisible = await page.locator('[data-decor-tray]').getByText('Custom', { exact: true }).evaluate(el => getComputedStyle(el).opacity === '1');
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await page.locator('[data-decor-tray]').waitFor({ state: 'hidden' });

    await page.reload();
    await page.locator('[data-geo=primary]:not([disabled])').waitFor();
    const persisted = await page.evaluate(() => ({
      decor: JSON.parse(localStorage.getItem('nook:decor') || 'null'),
      pet: JSON.parse(localStorage.getItem('nook:pet') || 'null'),
    }));

    // 2. Phone 390×844
    await fresh(390, 844);
    const p390 = await page.evaluate(() => ({
      headerBottom: parseInt(getComputedStyle(document.documentElement).getPropertyValue('--header-bottom'), 10),
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
    }));

    // Verify short break card does not block window marker on 390×844
    await page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('nook:session') || '{}');
      const now = Date.now();
      localStorage.setItem('nook:session', JSON.stringify({ ...s, mode: 'short', status: 'running', plannedMs: 300000, endsAt: now + 300000, remaining: 300000 }));
      window.dispatchEvent(new StorageEvent('storage', { key: 'nook:session' }));
    });
    await page.waitForTimeout(400);
    await page.locator('[data-object=window]').click({ timeout: 5000 });
    const winOpened = await page.locator('[data-object=window]').getAttribute('aria-pressed');

    // Decor tray on phone 390×844
    await fresh(390, 844);
    await page.locator('[data-geo=nav-decor]').click();
    await page.locator('[data-decor-tray]').waitFor();
    await page.waitForTimeout(300);
    const phTray = await trayBox();
    await page.screenshot({ path: SHOTS + '/phone-tray-presets.png' });

    await page.locator('[data-decor-cat=chair]').click();
    await page.getByRole('radio', { name: 'Club' }).click();
    await page.waitForTimeout(250);
    await page.screenshot({ path: SHOTS + '/phone-tray-chair.png' });

    await page.locator('[data-decor-cat=hearth]').click();
    await page.waitForTimeout(200);
    await page.screenshot({ path: SHOTS + '/phone-tray-hearth.png' });

    // 3. Narrow phone 320×844
    await fresh(320, 844);
    await page.locator('[data-geo=nav-decor]').click();
    await page.locator('[data-decor-tray]').waitFor();
    await page.waitForTimeout(250);
    const p320 = await trayBox();
    await page.screenshot({ path: SHOTS + '/phone-320-tray.png' });

    return JSON.stringify({
      errs,
      dTray,
      phTray,
      p320,
      presetsDiffer: pHearth !== pAlcove && pAlcove !== pNordic && pHearth !== pNordic,
      calmMixUpdated: beforeCalmMix !== afterCalmMix,
      customVisible,
      persistedOk: persisted.decor?.chair === 'wingback' && persisted.pet === 'owl',
      p390,
      winOpened,
    });
  }`);

  check("zero console/page errors", res.errs.length === 0, res.errs.join("; "));
  check("desktop Decor tray stays compact at bottom (<= 130px) with no overflow", res.dTray.h <= 130 && res.dTray.top >= 740 && !res.dTray.overflowX, JSON.stringify(res.dTray));
  check("phone Decor tray stays compact at bottom (<= 140px) with no overflow", res.phTray.h <= 140 && res.phTray.top >= 680 && !res.phTray.overflowX, JSON.stringify(res.phTray));
  check("phone 320px Decor tray has no horizontal overflow", !res.p320.overflowX && res.p320.w <= 320, JSON.stringify(res.p320));
  check("Hearth, Alcove, Nordic render distinct scenes", res.presetsDiffer);
  check("mix-and-match updates canvas immediately in Calm motion", res.calmMixUpdated);
  check("Custom badge appears when mixed", res.customVisible);
  check("decor & companion persist across reload", res.persistedOk);
  check("phone 390px top bar stays single-row with no overflow", res.p390.headerBottom <= 74 && !res.p390.overflowX, JSON.stringify(res.p390));
  check("phone short break window marker stays clickable", res.winOpened === "true", res.winOpened);
} finally {
  cli("close");
}
if (failed) process.exit(1);
console.log("\nall passed");
