// The popup in a real Chromium: proof for two boxes in SPEC.md's definition of
// done (matter and section survive a restart; copy, list and CSV need no sign-in).
// Runs on extension/ and on the Edge package. Skipped when Playwright's Chromium
// isn't installed (npx playwright install chromium). Loads no website: the case
// is typed, so page reading isn't covered here.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');
const { edgeFiles } = require('../tools/build-edge.js');

const EXTENSION = path.resolve(__dirname, '..', 'extension');
const skip = fs.existsSync(chromium.executablePath()) ? false : "Playwright's Chromium isn't installed";

function unpackEdge(dir) {
  for (const [name, data] of Object.entries(edgeFiles())) {
    fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    fs.writeFileSync(path.join(dir, name), data);
  }
  return dir;
}

async function open(profile, ext) {
  const ctx = await chromium.launchPersistentContext(profile, {
    channel: 'chromium', // the full browser in headless mode, which loads extensions
    headless: true,
    acceptDownloads: true,
    args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`],
  });
  try {
    // No background worker to ask, so read the extension's ID off chrome://extensions.
    const page = await ctx.newPage();
    await page.goto('chrome://extensions');
    const id = await page.evaluate(async () => (await chrome.developerPrivate.getExtensionsInfo()).find((e) => e.name === 'Sectionmark').id);
    await page.goto(`chrome-extension://${id}/popup.html`);
    await page.waitForFunction(() => !document.getElementById('notice').hidden); // init() has finished
    return { ctx, page };
  } catch (e) { await ctx.close(); throw e; }
}

async function saveCase(page, name, cite, date) {
  await page.fill('#caseName', name);
  await page.fill('#citation', cite);
  await page.fill('#dateDecided', date);
  await page.click('#save');
  await page.waitForFunction(() => document.getElementById('status').textContent.startsWith('Saved'));
}

for (const [label, prepare] of [['extension/', () => EXTENSION], ['the Edge package', unpackEdge]]) {
  test(`${label}: matter survives a restart; copy, list and CSV work signed out`, { skip, timeout: 90000 }, async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sectionmark-test-'));
    const profile = path.join(tmp, 'profile');
    let ctx;
    try {
      const ext = prepare(path.join(tmp, 'ext'));
      let page;
      ({ ctx, page } = await open(profile, ext));
      await page.fill('#matter', 'Smith v. Jones');
      await page.fill('#section', 'Argument II.A');
      await saveCase(page, 'Miranda v. Arizona', '384 us 436', 'June 13, 1966');
      await ctx.close(); // quit the browser

      ({ ctx, page } = await open(profile, ext)); // same profile, new browser
      assert.equal(await page.inputValue('#matter'), 'Smith v. Jones');
      assert.equal(await page.inputValue('#section'), 'Argument II.A');
      await saveCase(page, 'Brown v. Board of Education', '347 U.S. 483', 'May 17, 1954');

      const items = await page.locator('#list > li').allTextContents();
      assert.equal(items.length, 2);
      for (const text of items) assert.match(text, /Smith v\. Jones.*Argument II\.A/);

      await page.click('#copy');
      await page.waitForFunction(() => document.getElementById('status').textContent === 'Copied.');
      const shown = await page.textContent('#preview');
      await page.fill('#caseName', ''); // paste it back to see what was copied
      await page.press('#caseName', 'Control+V');
      const copied = await page.inputValue('#caseName');
      assert.equal(copied, shown);
      assert.match(copied, /347 U\.S\. 483 \(1954\)\.$/);

      const [download] = await Promise.all([page.waitForEvent('download'), page.click('#export')]);
      assert.match(download.suggestedFilename(), /^sectionmark-\d{4}-\d\d-\d\d\.csv$/);
      const rows = fs.readFileSync(await download.path(), 'utf8').trim().split(/\r?\n/);
      assert.equal(rows.length, 3);
      assert.match(rows[1], /Miranda v\. Arizona.*384 U\.S\. 436/);
      assert.match(rows[2], /Brown v\. Board of Education.*347 U\.S\. 483/);
      for (const row of rows.slice(1)) assert.match(row, /Smith v\. Jones.*Argument II\.A/);
    } finally {
      if (ctx) await ctx.close();
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
}
