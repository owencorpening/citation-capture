// The popup in a real Chromium: proof for two boxes in SPEC.md's definition of
// done (matter and section survive a restart; copy, list and CSV need no sign-in).
// Runs on extension/ and on the Edge package. Skipped when Playwright's Chromium
// isn't installed (npx playwright install chromium), except in CI, where they fail. Loads no website: the case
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
const skip = process.env.CI || fs.existsSync(chromium.executablePath()) ? false : "Playwright's Chromium isn't installed";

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

test('unreported cases: old captures load, and the popup says what is missing', { skip, timeout: 90000 }, async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sectionmark-test-'));
  let ctx;
  try {
    let page;
    ({ ctx, page } = await open(path.join(tmp, 'profile'), EXTENSION));
    // A capture as 0.2.0 saved it, and a stand-in for the page being read.
    await page.evaluate(() => chrome.storage.local.set({ captures: [{ id: '1', timestamp: '2026-12-01 10:00', caseName: 'Old v. Case',
      citation: '1 F.3d 2', regionalCitation: '', court: '1st Cir.', dateDecided: '1993', matter: '', section: '', url: '', synced: false }] }));
    await page.addInitScript(() => {
      chrome.tabs.query = async () => [{ id: 1, url: 'https://www.courtlistener.com/opinion/1/x/' }];
      chrome.scripting.executeScript = async (o) => (o.files ? [] : [{ result: { caseName: 'Doe v. Roe', allCitations: [],
        court: 'District Court, Orleans', dateDecided: 'June 1, 1810', docketNumber: 'Unknown', manual: false } }]);
    });
    await page.reload();
    await page.waitForFunction(() => document.getElementById('preview').textContent);
    assert.match(await page.textContent('#list'), /Old v\. Case, 1 F\.3d 2 \(1st Cir\. 1993\)/);
    assert.match(await page.textContent('#missing'), /still needs: docket number\.$/);
    assert.equal(await page.textContent('#previewLabel'), 'Incomplete draft');
    assert.ok(await page.isVisible('#courtCheck'));
    await page.click('#copy');
    await page.waitForFunction(() => /^Copied an incomplete draft/.test(document.getElementById('status').textContent));
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT, fullPage: true });

    await page.fill('#court', 'D. Orleans');
    assert.ok(!(await page.isVisible('#courtCheck')));
    await page.fill('#docketNumber', 'No. 12');
    assert.ok(!(await page.isVisible('#missing')));
    assert.equal(await page.textContent('#preview'), 'Doe v. Roe, No. 12 (D. Orleans June 1, 1810).');
    assert.match(await page.textContent('#previewLabel'), /^Bluebook-style/);
    await page.click('#save');
    await page.waitForFunction(() => document.getElementById('status').textContent === 'Saved.');
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#export')]);
    const rows = fs.readFileSync(await download.path(), 'utf8').trim().split(/\r?\n/);
    assert.match(rows[0], /"Docket number","Quote","Pincite","Type"$/);
    assert.match(rows[1], /Old v\. Case.*,"","","","Case"$/);
    assert.match(rows[2], /Doe v\. Roe.*,"12","","","Case"$/);
  } finally {
    if (ctx) await ctx.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

// --- the full list (list.html) and the 500 limit ---
const old = (id, more) => ({ id: String(id), timestamp: '2026-12-01 10:00', caseName: 'Case ' + id + ' v. State', citation: id + ' F.3d 2',
  regionalCitation: '', court: '1st Cir.', dateDecided: '1993', matter: '', section: '', url: '', synced: false, ...more }); // no docketNumber, as 0.2.0 saved it

async function withList(captures, run, ext = () => EXTENSION) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sectionmark-test-'));
  let ctx;
  try {
    let page;
    ({ ctx, page } = await open(path.join(tmp, 'profile'), ext(path.join(tmp, 'ext'))));
    await page.evaluate((list) => chrome.storage.local.set({ captures: list }), captures);
    const popupUrl = page.url();
    const errors = [];
    const list = await ctx.newPage();
    for (const p of [page, list]) p.on('pageerror', (e) => errors.push(e.message));
    await list.goto(popupUrl.replace('popup.html', 'list.html'));
    await list.waitForSelector('#list > li');
    await run({ ctx, popup: page, list });
    assert.deepEqual(errors, []);
  } finally {
    if (ctx) await ctx.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
const stored = (page) => page.evaluate(async () => (await chrome.storage.local.get('captures')).captures);
const says = (page, re) => page.waitForFunction((src) => new RegExp(src).test(document.getElementById('status').textContent), re.source);
async function csv(page, button) {
  const [d] = await Promise.all([page.waitForEvent('download'), page.click(button)]);
  return { name: d.suggestedFilename(), rows: fs.readFileSync(await d.path(), 'utf8').trim().split(/\r?\n/) };
}
const clipboard = (page) => page.evaluate(async () => {
  const [item] = await navigator.clipboard.read();
  const get = async (t) => (await item.getType(t)).text();
  return { html: await get('text/html'), text: await get('text/plain') };
});

for (const [label, ext] of [['extension/', () => EXTENSION], ['the Edge package', unpackEdge]]) {
  test(`${label}: edit, delete and undo by keyboard`, { skip, timeout: 90000 }, () => withList(
    [old(3), old(2, { synced: true, matter: 'Smith' }), old(1)], async ({ list }) => {
      const act = (id, action) => list.focus(`li[data-id="${id}"] [data-action="${action}"]`).then(() => list.keyboard.press('Enter'));
      await act(2, 'edit');
      assert.ok(await list.isVisible('.in-sheet'), 'says the sheet row will not change');
      assert.equal(await list.evaluate(() => document.activeElement.name), 'caseName');
      await list.keyboard.press('Control+A');
      await list.keyboard.type('Roe v. Wade');
      await list.keyboard.press('Tab');
      await list.keyboard.press('Control+A');
      await list.keyboard.type('410 us 113');
      await list.keyboard.press('Enter');
      await says(list, /^Changes saved\..*Google Sheet was not changed/);
      assert.match(await list.textContent('li[data-id="2"]'), /Roe v\. Wade, 410 U\.S\. 113/);
      let c = (await stored(list))[1];
      assert.deepEqual([c.id, c.timestamp, c.citation, c.synced], ['2', '2026-12-01 10:00', '410 U.S. 113', true]);
      assert.match((await csv(list, '#export')).rows[2], /Roe v\. Wade.*410 U\.S\. 113/);

      await act(2, 'edit');
      await list.keyboard.type('x');
      await list.keyboard.press('Escape');
      await says(list, /^Nothing was changed/);
      assert.equal((await stored(list))[1].caseName, 'Roe v. Wade');

      await act(2, 'delete');
      await says(list, /^Deleted Roe v\. Wade\..*Google Sheet was not changed/);
      assert.deepEqual((await stored(list)).map((x) => x.id), ['3', '1']);
      assert.equal(await list.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Edit Case 1 v. State'); // the next row
      await list.keyboard.press('Control+z');
      await says(list, /^Restored Roe v\. Wade/);
      assert.deepEqual((await stored(list)).map((x) => x.id), ['3', '2', '1']);
    }, ext));
}

test('the full list: all captures, the filter, one matter as CSV, and the copied text', { skip, timeout: 90000 }, () => withList([
  ...Array.from({ length: 25 }, (_, i) => old(100 - i)),
  old(5, { matter: ' Smith  v. Jones ', section: 'II' }), old(4, { matter: 'Smith v. Jones', caseName: '<img src=x onerror=alert(1)> v. A & B' }),
  old(3, { matter: 'Smith v. Jones', section: 'I' }), old(2, { matter: 'Smith v. Jones', section: 'II' }), old(1, { matter: 'Other' }),
], async ({ popup, list }) => {
  assert.equal(await list.locator('#list > li').count(), 30);
  assert.deepEqual(await list.locator('#matterFilter option').allTextContents(),
    ['All matters (30)', 'Other (1)', 'Smith v. Jones (4)', 'No matter (25)']);
  await list.selectOption('#matterFilter', 'm:');
  assert.equal(await list.locator('#list > li').count(), 25);
  assert.equal((await csv(list, '#export')).rows.length, 26);
  await list.selectOption('#matterFilter', 'm:Smith v. Jones');
  assert.equal(await list.locator('#list > li').count(), 4);
  const one = await csv(list, '#export');
  assert.match(one.name, /^sectionmark-Smith-v-Jones-\d{4}-\d\d-\d\d\.csv$/);
  assert.equal(one.rows.length, 5);
  if (process.env.SHOT_LIST) await list.screenshot({ path: process.env.SHOT_LIST });

  await list.context().grantPermissions(['clipboard-read']);
  await list.bringToFront();
  await list.click('#copyList');
  await says(list, /^Copied 4 citations/);
  const copied = await clipboard(list);
  assert.equal(copied.text, ['II', 'Case 2 v. State, 2 F.3d 2 (1st Cir. 1993).', 'Case 5 v. State, 5 F.3d 2 (1st Cir. 1993).', '',
    'I', 'Case 3 v. State, 3 F.3d 2 (1st Cir. 1993).', '', 'No section', '<img src=x onerror=alert(1)> v. A & B, 4 F.3d 2 (1st Cir. 1993).'].join('\n'));
  assert.match(copied.html, /<b>II<\/b>.*<i>Case 2 v\. State<\/i>, 2 F\.3d 2 .*<b>I<\/b>.*<i>Case 3/);
  assert.match(copied.html, /<i>&lt;img src=x onerror=alert\(1\)&gt; v\. A &amp; B<\/i>/);
  assert.doesNotMatch(copied.html, /<img/);
  await list.click('li[data-id="3"] [data-action="copy"]');
  await says(list, /^Copied\. Check it/);
  assert.match((await clipboard(list)).html, /<i>Case 3 v\. State<\/i>, 3 F\.3d 2/);

  // The popup still exports everything, and its short list links here.
  assert.equal((await csv(popup, '#export')).rows.length, 31);
  assert.equal(await popup.locator('#list > li').count(), 20);
  assert.equal(await popup.getAttribute('#openList', 'href'), 'list.html');
}));

test('two open windows: neither overwrites the other', { skip, timeout: 90000 }, () => withList([old(2), old(1)], async ({ popup, list }) => {
  await list.click('li[data-id="1"] [data-action="edit"]');
  await list.fill('[name=court]', '9th Cir.');
  await saveCase(popup, 'New v. Case', '3 F.3d 4', '1994'); // from the popup, mid-edit
  assert.equal(await list.inputValue('[name=court]'), '9th Cir.', 'the open edit stays');
  // Another window changes this capture: a different field merges, the same field asks.
  const change = (more) => popup.evaluate((m) => window.SavedCaptures.change((l) => l.map((c) => (c.id === '1' ? { ...c, ...m } : c))), more);
  await change({ dateDecided: '1999', court: '5th Cir.' });
  await list.click('.editor [type=submit]');
  await list.waitForFunction(() => /Another window changed this too, to "5th Cir\."/.test(document.querySelector('.editor [role=alert]').textContent));
  assert.equal((await stored(list))[2].court, '5th Cir.');
  await list.click('.editor [type=submit]');
  await says(list, /^Changes saved/);
  const all = await stored(list);
  assert.deepEqual(all.map((c) => c.caseName), ['New v. Case', 'Case 2 v. State', 'Case 1 v. State']);
  assert.deepEqual([all[2].court, all[2].dateDecided], ['9th Cir.', '1999']);
  await list.click('li[data-id="2"] [data-action="delete"]');
  await popup.waitForFunction(() => document.querySelectorAll('#list > li').length === 2);
}));

test('at 500, Save drops nothing until the user chooses', { skip, timeout: 90000 }, () => withList(
  Array.from({ length: 500 }, (_, i) => old(500 - i)), async ({ popup, list }) => {
    await popup.waitForFunction(() => document.getElementById('count').textContent === '(500)');
    await popup.fill('#caseName', 'New v. Case');
    await popup.press('#caseName', 'Enter');
    await popup.waitForSelector('#full:not([hidden])');
    assert.match(await popup.textContent('#fullText'), /^Not saved yet: your list is full \(500 captures\)\. Saving this one drops the oldest, Case 1 v\. State/);
    assert.equal(await popup.evaluate(() => document.activeElement.id), 'fullExport');
    if (process.env.SHOT_FULL) await popup.screenshot({ path: process.env.SHOT_FULL, fullPage: true });
    assert.equal((await csv(popup, '#fullExport')).rows.length, 501);
    assert.equal((await stored(popup)).length, 500);
    await popup.click('#fullCancel');
    assert.equal((await stored(popup))[0].id, '500');

    await popup.click('#save');
    await popup.waitForSelector('#full:not([hidden])');
    // The oldest changes while the question is open: it asks again.
    await list.locator('li[data-id="1"] [data-action="delete"]').click();
    await list.click('#undo');
    await list.waitForFunction(() => document.getElementById('status').textContent.startsWith('Restored'));
    await popup.focus('#fullSave');
    await popup.keyboard.press('Enter');
    await says(popup, /^Saved/);
    const all = await stored(popup);
    assert.deepEqual([all.length, all[0].caseName, all[499].id], [500, 'New v. Case', '2']);
  }));

// --- Look up on CourtListener. The site is a stand-in; the browser's own
// permission question can't be answered by a test, so chrome.permissions is one too. ---
const TOKEN = 'a1b2c3d4e5'.repeat(4);
async function withLookup(ext, run) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sectionmark-test-'));
  let ctx;
  try {
    let page;
    ({ ctx, page } = await open(path.join(tmp, 'profile'), ext(path.join(tmp, 'ext'))));
    const real = await page.evaluate(async () => [await chrome.permissions.contains({ origins: ['https://www.courtlistener.com/*'] }), chrome.runtime.getManifest().optional_host_permissions]);
    assert.deepEqual(real, [false, ['https://www.courtlistener.com/*']], 'asks for nothing at install');
    await page.addInitScript(() => {
      window.calls = [];
      window.asked = [];
      window.answer = true;
      window.reply = async () => new Response('[]');
      window.fetch = (url, o) => { window.calls.push([url, String(o.body), o.headers]); return window.reply(); };
      const has = () => localStorage.getItem('granted') === '1';
      chrome.permissions.contains = async () => has();
      chrome.permissions.request = async (p) => { window.asked.push(p.origins[0]); if (window.answer) localStorage.setItem('granted', '1'); return window.answer; };
      chrome.permissions.remove = async (p) => { window.asked.push('removed ' + p.origins[0]); localStorage.removeItem('granted'); return true; };
    });
    await page.reload();
    await page.waitForFunction(() => !document.getElementById('notice').hidden);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await run(page);
    assert.deepEqual(errors, []);
  } finally {
    if (ctx) await ctx.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
const setReply = (page, status, body) => page.evaluate(([s, b]) => { window.reply = async () => new Response(JSON.stringify(b), { status: s }); }, [status, body]);
const result = async (page, re) => { await page.waitForFunction((src) => new RegExp(src).test(document.getElementById('lookupResult').textContent), re.source); return page.textContent('#lookupResult'); };

for (const [label, ext] of [['extension/', () => EXTENSION], ['the Edge package', unpackEdge]]) {
  test(`${label}: look up is off until a token is pasted, and changes nothing`, { skip, timeout: 90000 }, () => withLookup(ext, async (page) => {
    const type = async (name, cite, date) => { await page.fill('#caseName', name); await page.fill('#citation', cite); await page.fill('#dateDecided', date); };
    // Off: no button, and nothing sent by typing, saving, copying or exporting.
    assert.ok(!(await page.isVisible('#lookup')));
    await page.fill('#matter', 'Secret matter');
    await page.fill('#section', 'Secret section');
    await page.fill('#quote', 'Secret quote');
    await page.fill('#pincite', '444');
    await saveCase(page, 'Roe v. Wade', '410 U.S. 113', '1973');
    await page.click('#copy');
    await csv(page, '#export');
    assert.deepEqual(await page.evaluate(() => [window.calls, window.asked]), [[], []]);

    // Turning on: a bad paste asks for nothing, a refusal keeps nothing.
    await page.click('#lookupSetup summary');
    await page.fill('#lookupToken', 'nope');
    await page.press('#lookupToken', 'Enter');
    await page.waitForFunction(() => /doesn't look like/.test(document.getElementById('lookupStatus').textContent));
    assert.deepEqual(await page.evaluate(() => window.asked), []);
    await page.evaluate(() => { window.answer = false; });
    await page.fill('#lookupToken', TOKEN);
    await page.click('#lookupOn');
    await page.waitForFunction(() => /stays off/.test(document.getElementById('lookupStatus').textContent));
    const tokens = () => page.evaluate(async () => [JSON.stringify(await chrome.storage.local.get()), JSON.stringify(await chrome.storage.sync.get())]);
    assert.ok(!(await tokens()).join().includes(TOKEN));
    await page.evaluate(() => { window.answer = true; });
    await page.click('#lookupOn');
    await page.waitForSelector('#lookup:not([hidden])');
    assert.ok((await tokens())[0].includes(TOKEN));
    assert.equal((await tokens())[1], '{}');
    assert.equal(await page.inputValue('#lookupToken'), '');
    assert.deepEqual(await page.evaluate(() => window.calls), [], 'turning on sends nothing');

    // A swapped digit: the other case's name and year beside what was typed.
    await type('Miranda v. Arizona', '384 us 463', 'June 13, 1966');
    await setReply(page, 200, [{ status: 200, clusters: [{ case_name: '<b>Other</b> v. Case', date_filed: '1967-01-02', absolute_url: '/opinion/1/other/' }] }]);
    const before = await page.evaluate(() => [...document.querySelectorAll('#capture input')].map((i) => i.value));
    await page.focus('#lookup');
    await page.keyboard.press('Enter');
    assert.equal(await result(page, /You typed/), 'CourtListener lists 384 U.S. 463 as <b>Other</b> v. Case (1967)You typedMiranda v. Arizona (1966)CourtListener lists<b>Other</b> v. Case (1967)');
    assert.equal(await page.getAttribute('#lookupResult a', 'href'), 'https://www.courtlistener.com/opinion/1/other/');
    assert.deepEqual(await page.evaluate(() => window.calls), [['https://www.courtlistener.com/api/rest/v4/citation-lookup/', 'text=384+U.S.+463', { Authorization: 'Token ' + TOKEN }]]);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#capture input')].map((i) => i.value)), before);
    if (process.env.SHOT_LOOKUP) await page.screenshot({ path: process.env.SHOT_LOOKUP, fullPage: true });
    await page.fill('#citation', '384 U.S. 436');
    assert.ok(!(await page.isVisible('#lookupResult')), 'an old result goes when the citation changes');

    await setReply(page, 200, [{ status: 200, clusters: [{ case_name: 'Miranda v. Arizona', date_filed: '1966-06-13', absolute_url: '/opinion/107252/miranda-v-arizona/' }] }]);
    await page.click('#lookup');
    assert.equal(await result(page, /lists/), 'CourtListener lists 384 U.S. 436 as Miranda v. Arizona (1966)');
    await page.click('#save');
    await says(page, /^Saved/);
    const saved = (await stored(page))[0];
    assert.deepEqual(Object.keys(saved).sort(), Object.keys((await stored(page))[1]).sort(), 'the capture has no lookup field');
    const file = (await csv(page, '#export')).rows.join('\n');
    assert.ok(!/courtlistener/i.test(file) && !file.includes(TOKEN));

    await setReply(page, 200, [{ status: 300, clusters: [{ case_name: 'Fell v. Parke', date_filed: '1842-01-01' }, { case_name: 'Louis v. Steamboat Buckeye', date_filed: '1854-01-01' }] }]);
    await page.click('#lookup');
    assert.match(await result(page, /lists 2 cases/), /Fell v\. Parke \(1842\)Louis v\. Steamboat Buckeye \(1854\)You typed/);
    await setReply(page, 200, [{ status: 404, clusters: [] }]);
    await page.click('#lookup');
    assert.equal(await result(page, /Not found/), '384 U.S. 436: Not found on CourtListener. It may still be a real case.');

    // Every problem: a message, and Save still works.
    for (const [status, re] of [[401, /didn't accept your token/], [429, /limit for now/], [500, /error 500/]]) {
      await setReply(page, status, {});
      await page.click('#lookup');
      await result(page, re);
      await page.click('#save');
      await says(page, /^Saved/);
    }
    await page.evaluate(() => { window.reply = () => new Promise(() => {}); }); // slow
    await page.click('#lookup');
    await result(page, /Looking it up/);
    const n = (await stored(page)).length;
    await page.click('#save');
    await page.waitForFunction(async (k) => (await chrome.storage.local.get('captures')).captures.length === k, n + 1);

    // Off again: the token and the permission both go.
    await page.click('#lookupOff');
    await page.waitForFunction(() => /Token removed/.test(document.getElementById('lookupStatus').textContent));
    assert.ok(!(await page.isVisible('#lookup')));
    assert.ok(!(await tokens()).join().includes(TOKEN));
    assert.equal(await page.evaluate(() => window.asked.at(-1)), 'removed https://www.courtlistener.com/*');
  }));
}

test('a selected quote and its page: filled in, edited, saved, listed and exported', { skip, timeout: 90000 }, () => withList(
  [old(1)], async ({ ctx, popup, list }) => {
    // The real page readers, run on the fixture; chrome's tab calls are stand-ins.
    const html = fs.readFileSync(path.join(__dirname, 'fixtures', 'courtlistener-pages.html'), 'utf8');
    await popup.addInitScript((source) => {
      if (window.top !== window) return; // not in the fixture's own frame
      const frame = () => window.fixture || (window.fixture = (async () => {
        const f = document.createElement('iframe');
        document.body.append(f);
        f.contentDocument.write(source);
        f.contentDocument.close();
        const node = [...f.contentDocument.getElementById('p2').childNodes].find((n) => /It binds/.test(n.data));
        const end = f.contentDocument.getElementById('439').nextSibling;
        f.contentDocument.getSelection().setBaseAndExtent(node, node.data.indexOf('It binds'), end, 'courts below.'.length);
        for (const src of ['src/scrapers.js', 'src/selection.js']) await new Promise((done) => { const s = document.createElement('script'); s.src = src; s.onload = done; document.head.append(s); });
        return f.contentDocument;
      })());
      chrome.tabs.query = async () => [{ id: 1, url: 'https://www.courtlistener.com/opinion/1/x/' }];
      chrome.scripting.executeScript = async (o) => {
        const doc = await frame();
        if (o.files) return [];
        const result = window.CitationCaptureScrapers.scrapePage(doc, 'https://www.courtlistener.com/opinion/1/x/');
        result.selection = window.CitationCaptureSelection.readSelection(doc, result.source);
        return [{ result: JSON.parse(JSON.stringify(result)) }];
      };
    }, html);
    await popup.reload();
    await popup.waitForFunction(() => document.getElementById('preview').textContent);
    assert.equal(await popup.inputValue('#quote'), 'It binds the courts below.');
    assert.equal(await popup.inputValue('#pincite'), '438-39');
    assert.equal(await popup.textContent('#preview'), 'Alder v. Birch, 384 U.S. 436, 438-39 (1966).');
    if (process.env.SHOT_QUOTE) await popup.screenshot({ path: process.env.SHOT_QUOTE, fullPage: true });

    // Another reporter: the page no longer applies. Back again: it does.
    await popup.fill('#citation', '86 S. Ct. 1602');
    assert.equal(await popup.inputValue('#pincite'), '');
    assert.match(await popup.textContent('#pinciteNote'), /isn.t clear.*Type the page yourself/);
    await popup.fill('#citation', '384 U.S. 436');
    assert.equal(await popup.inputValue('#pincite'), '438-39');
    // A typed page stays, with a reminder when the citation changes.
    await popup.fill('#pincite', 'at 440');
    await popup.fill('#citation', '86 S. Ct. 1602');
    assert.match(await popup.textContent('#pinciteNote'), /Check that the page is still right/);
    await popup.fill('#citation', '384 U.S. 436');
    await popup.fill('#quote', '=cmd <b>bold</b>');
    await popup.click('#save');
    await says(popup, /^Saved/);
    const [saved, older] = await stored(popup);
    assert.deepEqual([saved.quote, saved.pincite, older.quote], ['=cmd <b>bold</b>', '440', undefined]);
    const rows = (await csv(popup, '#export')).rows;
    assert.match(rows[1], /Case 1 v\. State.*,"","","Case"$/);
    assert.match(rows[2], /384 U\.S\. 436, 440 \(1966\)\.".*,"'=cmd <b>bold<\/b>","440","Case"$/);

    const li = `li[data-id="${saved.id}"]`;
    await list.waitForSelector(li);
    assert.match(await list.textContent(li + ' .quote'), /=cmd <b>bold<\/b>/);
    await list.click(li + ' [data-action="edit"]');
    await list.fill('[name=pincite]', 'pp. 444–45');
    await list.fill('[name=citation]', '86 S. Ct. 1602');
    assert.ok(!(await list.isVisible('.pincite-check')), 'both were changed');
    await list.fill('[name=pincite]', '440');
    assert.ok(await list.isVisible('.pincite-check'));
    await list.fill('[name=citation]', '384 U.S. 436');
    await list.fill('[name=pincite]', 'pp. 444–45');
    await list.click('.editor [type=submit]');
    await says(list, /^Changes saved/);
    assert.equal((await stored(list))[0].pincite, '444-45');
    assert.match(await list.textContent(li), /384 U\.S\. 436, 444-45 \(1966\)/);
    if (process.env.SHOT_QUOTE_LIST) await list.screenshot({ path: process.env.SHOT_QUOTE_LIST, fullPage: true });
  }));

for (const [label, ext] of [['extension/', () => EXTENSION], ['the Edge package', unpackEdge]]) {
  test(`${label}: the short form, in the popup and the full list`, { skip, timeout: 90000 }, () => withList(
    [old(2, { caseName: 'United States v. Texas', pincite: '7' }), old(1, { caseName: '<b>Doe</b> v. State' })], async ({ ctx, popup, list }) => {
      await ctx.grantPermissions(['clipboard-read']);
      await popup.bringToFront();
      const at = (page, sel) => page.textContent(sel);
      await popup.fill('#caseName', 'Miranda v. Arizona');
      await popup.fill('#citation', '384 U.S. 436');
      await popup.focus('#short summary');
      await popup.keyboard.press('Enter');
      assert.equal(await at(popup, '#short .short-preview'), 'Miranda, 384 U.S. at ___.');
      assert.equal(await at(popup, '#short .short-preview i'), 'Miranda');
      assert.match(await at(popup, '#short .short-note'), /fill in the blank/);
      assert.match(await at(popup, '#short .preview-label'), /a draft, check it before you file/);
      await popup.click('#short .short-copy');
      await says(popup, /^Copied with a blank for the page/);
      await popup.fill('#pincite', '444');
      await popup.fill('#short .short-name', 'Ernesto & Co.');
      if (process.env.SHOT_SHORT) await popup.screenshot({ path: process.env.SHOT_SHORT, fullPage: true });
      await popup.press('#short .short-name', 'Enter');
      await says(popup, /^Copied the short form/);
      assert.deepEqual((({ html, text }) => [/<i>Ernesto &amp; Co\.<\/i>, 384 U\.S\. at 444\./.test(html), text])(await clipboard(popup)), [true, 'Ernesto & Co., 384 U.S. at 444.']);
      assert.equal((await stored(popup)).length, 2, 'Enter in the name box saves nothing');
      await popup.fill('#caseName', 'In re Winship');
      assert.equal(await popup.inputValue('#short .short-name'), 'In re Winship', 'a new case drops the typed name');
      await popup.fill('#citation', '');
      assert.match(await at(popup, '#short .short-note'), /No short form: there is no citation yet/);
      assert.ok(!(await popup.isVisible('#short .short-copy')));

      await list.bringToFront();
      await list.focus('li[data-id="2"] [data-action="short form"]');
      await list.keyboard.press('Enter');
      assert.equal(await list.evaluate(() => document.activeElement.className), 'short-name');
      assert.equal(await at(list, '.short-preview'), 'Texas, 2 F.3d at 7.');
      assert.match(await at(list, '.short-note'), /Both parties may be in many cases/);
      await list.fill('.short-name', 'Texas II');
      if (process.env.SHOT_SHORT_LIST) await list.screenshot({ path: process.env.SHOT_SHORT_LIST, fullPage: true });
      // Another window saves a case: the open box, its name and the focus stay.
      await popup.evaluate((c) => window.SavedCaptures.change((l) => [c, ...l]), old(3));
      await list.waitForSelector('li[data-id="3"]');
      assert.deepEqual(await list.evaluate(() => [document.activeElement.className, document.activeElement.value]), ['short-name', 'Texas II']);
      await list.click('.short-copy');
      await says(list, /^Copied the short form/);
      assert.equal((await clipboard(list)).text, 'Texas II, 2 F.3d at 7.');
      await list.click('li[data-id="2"] [data-action="short form"]');
      assert.equal(await list.locator('.short').count(), 0);
      await list.click('li[data-id="1"] [data-action="short form"]');
      assert.equal(await at(list, '.short-preview'), '<b>Doe</b>, 1 F.3d at ___.');
      assert.match((await csv(list, '#export')).rows[0], /"Quote","Pincite","Type"$/);
    }, ext));
}

// --- federal statutes ---
// Opens the popup on a page written by hand; chrome's tab calls are stand-ins.
async function popupOn(popup, fixture, url, select) {
  const html = fs.readFileSync(path.join(__dirname, 'fixtures', fixture), 'utf8');
  await popup.addInitScript(({ html, url, select }) => {
    if (window.top !== window) return;
    const frame = () => window.fixture || (window.fixture = (async () => {
      const f = document.createElement('iframe');
      document.body.append(f);
      f.contentDocument.write(html);
      f.contentDocument.close();
      if (select) f.contentDocument.getSelection().selectAllChildren(f.contentDocument.querySelector(select));
      for (const src of ['src/scrapers.js', 'src/selection.js']) await new Promise((done) => { const s = document.createElement('script'); s.src = src; s.onload = done; document.head.append(s); });
      return f.contentDocument;
    })());
    chrome.tabs.query = async () => [{ id: 1, url }];
    chrome.scripting.executeScript = async (o) => {
      const doc = await frame();
      if (o.files) return [];
      const result = window.CitationCaptureScrapers.scrapePage(doc, url);
      result.selection = window.CitationCaptureSelection.readSelection(doc, result.source);
      return [{ result: JSON.parse(JSON.stringify(result)) }];
    };
  }, { html, url, select });
  await popup.reload();
}
const CASE_ONLY = ['#caseName', '#citation', '#regionalCitation', '#docketNumber', '#court', '#dateDecided', '#pincite', '#short', '#lookupBox'];

for (const [label, ext] of [['extension/', () => EXTENSION], ['the Edge package', unpackEdge]]) {
  test(`${label}: a statute on Cornell LII, saved, edited, filtered, copied, exported and deleted`, { skip, timeout: 90000 }, () => withList(
    [old(1, { matter: 'Roe' })], async ({ ctx, popup, list }) => {
      await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
      await popupOn(popup, 'lii-section.html', 'https://www.law.cornell.edu/uscode/text/42/1983', '#words');
      await popup.waitForFunction(() => document.getElementById('preview').textContent === '42 U.S.C. § 1983.');
      for (const id of CASE_ONLY) assert.equal(await popup.isVisible(id), false, id);
      assert.equal(await popup.inputValue('#sectionName'), 'Civil action for deprivation of rights');
      assert.equal(await popup.inputValue('#codeYear'), '');
      assert.equal(await popup.inputValue('#quote'), 'shall be liable to the party injured');
      assert.match(await popup.textContent('#previewLabel'), /check before you file/);
      if (process.env.SHOT_STATUTE) await popup.screenshot({ path: process.env.SHOT_STATUTE, fullPage: true });
      await popup.fill('#codeSection', '1983 (a)(1)');
      await popup.fill('#matter', 'Smith');
      await popup.click('#save');
      await says(popup, /^Saved/);
      const [c] = await stored(popup);
      assert.deepEqual([c.type, c.uscTitle, c.codeSection, c.codeYear, c.quote, c.caseName, c.court, c.url],
        ['statute', '42', '1983(a)(1)', '', 'shall be liable to the party injured', undefined, undefined, 'https://www.law.cornell.edu/uscode/text/42/1983']);

      const li = `li[data-id="${c.id}"]`;
      await list.waitForSelector(li);
      assert.match(await list.textContent(li), /^42 U\.S\.C\. § 1983\(a\)\(1\)\.Civil action/);
      assert.equal(await list.locator(li + ' i').count(), 0);
      assert.equal(await list.locator(li + ' [data-action="short form"]').count(), 0);
      assert.equal(await list.locator('li[data-id="1"] [data-action="short form"]').count(), 1);
      await list.click(li + ' [data-action=copy]');
      await says(list, /^Copied/);
      assert.deepEqual(await clipboard(list).then((x) => [x.text, /<i>/.test(x.html)]), ['42 U.S.C. § 1983(a)(1).', false]);

      await list.click(li + ' [data-action=edit]');
      assert.equal(await list.evaluate(() => document.activeElement.name), 'uscTitle');
      for (const name of ['caseName', 'court', 'docketNumber', 'pincite']) assert.equal(await list.isVisible(`.editor [name=${name}]`), false, name);
      if (process.env.SHOT_STATUTE) await list.screenshot({ path: process.env.SHOT_STATUTE.replace('.png', '-edit.png') });
      await list.fill('.editor [name=codeSection]', '');
      await list.click('.editor [type=submit]');
      assert.match(await list.textContent('.editor [role=alert]'), /section number/);
      await list.fill('.editor [name=codeSection]', '42 USC §§ 1981, 1983');
      await list.fill('.editor [name=codeYear]', '2018');
      await list.keyboard.press('Enter');
      await says(list, /^Changes saved/);
      const edited = (await stored(list))[0];
      assert.deepEqual([edited.id, edited.type, edited.codeSection, edited.quote], [c.id, 'statute', '§§ 1981, 1983', c.quote]);

      await list.selectOption('#matterFilter', 'm:Smith');
      const { rows } = await csv(list, '#export');
      assert.equal(rows.length, 2);
      assert.match(rows[1], /,"Civil action for deprivation of rights","42 U\.S\.C\. §§ 1981, 1983 \(2018\)","","","","Smith",.*"shall be liable to the party injured","","Statute"$/);
      await list.click(li + ' [data-action=delete]');
      await says(list, /^Deleted 42 U\.S\.C\. §§ 1981, 1983 \(2018\)/);
      assert.deepEqual((await stored(list)).map((x) => x.id), ['1']);
      await list.click('#undo');
      await says(list, /^Restored 42 U\.S\.C\./);
      await list.selectOption('#matterFilter', 'm:Roe');
      assert.match((await csv(list, '#export')).rows[1], /"Case 1 v\. State".*"","","Case"$/);
    }, ext));
}

test('a statute typed on another page, and switching back to a case', { skip, timeout: 90000 }, () => withList(
  [old(1)], async ({ popup }) => {
    await popup.fill('#caseName', 'Miranda v. Arizona');
    await popup.focus('[name=type][value=case]');
    await popup.keyboard.press('ArrowRight');
    assert.equal(await popup.isVisible('#caseName'), false);
    assert.equal(await popup.isVisible('#lookupBox'), false);
    await popup.click('#save');
    await says(popup, /^Add a section number first/);
    await popup.fill('#codeSection', '42 U.S.C. § 2000e-2 (a)');
    await popup.press('#codeSection', 'Tab');
    assert.deepEqual([await popup.inputValue('#uscTitle'), await popup.inputValue('#codeSection')], ['42', '2000e-2(a)']);
    assert.equal(await popup.textContent('#preview'), '42 U.S.C. § 2000e-2(a).');
    await popup.fill('#uscTitle', '');
    assert.match(await popup.textContent('#missing'), /^This still needs: title number\.$/);
    await popup.check('[name=type][value=case]');
    assert.equal(await popup.textContent('#preview'), 'Miranda v. Arizona.');
    assert.equal(await popup.isVisible('#lookupBox'), true);
    assert.equal(await popup.isVisible('#codeSection'), false);
  }));

// --- state statutes ---
for (const [label, ext] of [['extension/', () => EXTENSION], ['the Edge package', unpackEdge]]) {
  test(`${label}: a state statute, typed, saved, edited, filtered, copied, exported and deleted`, { skip, timeout: 90000 }, () => withList(
    [old(1, { matter: 'Roe' })], async ({ ctx, popup, list }) => {
      await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
      await popup.check('[name=type][value=statelaw]');
      for (const id of [...CASE_ONLY, '#uscTitle', '#codeSubject']) assert.equal(await popup.isVisible(id), false, id);
      await popup.click('#save');
      await says(popup, /^Choose a state first/);
      assert.equal(await popup.evaluate(() => document.activeElement.id), 'state');
      await popup.selectOption('#state', 'FL');
      assert.equal(await popup.isVisible('#codeSubject'), false);
      await popup.selectOption('#state', 'TX');
      assert.equal(await popup.getByLabel('Subject code').isVisible(), true);
      assert.equal(await popup.locator('#subjects option').count(), 27);
      assert.match(await popup.textContent('#stateNote'), /Texas courts/);
      await popup.fill('#codeSection', '19.02 (b)(1)');
      await popup.fill('#codeSubject', 'maritime');
      assert.match(await popup.textContent('#codeCheck'), /isn.t on Sectionmark.s list for Texas/);
      assert.match(await popup.textContent('#missing'), /subject code/);
      await popup.fill('#codeSubject', 'penal code');
      await popup.press('#codeSubject', 'Tab');
      assert.equal(await popup.inputValue('#codeSubject'), 'Penal');
      assert.equal(await popup.isVisible('#codeCheck'), false);
      assert.equal(await popup.textContent('#preview'), 'Tex. Penal Code § 19.02(b)(1).');
      assert.match(await popup.textContent('#previewLabel'), /check before you file/);
      await popup.fill('#sectionName', 'Murder');
      await popup.fill('#quote', 'intentionally or knowingly');
      await popup.fill('#matter', 'Smith');
      if (process.env.SHOT_STATE) await popup.screenshot({ path: process.env.SHOT_STATE, fullPage: true });
      await popup.click('#save');
      await says(popup, /^Saved\.$/);
      const [c] = await stored(popup);
      assert.deepEqual([c.type, c.state, c.codeSubject, c.codeSection, c.codePublisher, c.codeYear, c.sectionName, c.uscTitle, c.caseName],
        ['statelaw', 'TX', 'Penal', '19.02(b)(1)', '', '', 'Murder', undefined, undefined]);

      const li = `li[data-id="${c.id}"]`;
      await list.waitForSelector(li);
      assert.match(await list.textContent(li), /^Tex\. Penal Code § 19\.02\(b\)\(1\)\.Murder/);
      assert.equal(await list.locator(li + ' [data-action="short form"]').count(), 0);
      await list.click(li + ' [data-action=copy]');
      await says(list, /^Copied/);
      assert.deepEqual(await clipboard(list).then((x) => [x.text, /<i>/.test(x.html)]), ['Tex. Penal Code § 19.02(b)(1).', false]);

      await list.click(li + ' [data-action=edit]');
      assert.deepEqual(await list.evaluate(() => [document.activeElement.name, document.activeElement.value]), ['state', 'TX']);
      for (const name of ['caseName', 'uscTitle', 'pincite']) assert.equal(await list.isVisible(`.editor [name=${name}]`), false, name);
      if (process.env.SHOT_STATE) await list.screenshot({ path: process.env.SHOT_STATE.replace('.png', '-edit.png') });
      await list.selectOption('.editor [name=state]', '');
      await list.click('.editor [type=submit]');
      assert.match(await list.textContent('.editor [role=alert]'), /Choose a state first/);
      await list.fill('.editor [name=codeSection]', 'N.Y. Gen. Oblig. Law \u00a7 5-701 (McKinney 2025)');
      await list.press('.editor [name=codeSection]', 'Tab');
      assert.equal(await list.inputValue('.editor [name=codePublisher]'), 'McKinney');
      await list.click('.editor [type=submit]');
      await says(list, /^Changes saved/);
      const edited = (await stored(list))[0];
      assert.deepEqual([edited.id, edited.type, edited.state, edited.codeSubject, edited.codeSection, edited.codeYear, edited.quote], [c.id, 'statelaw', 'NY', 'Gen. Oblig.', '5-701', '2025', c.quote]);

      await list.selectOption('#matterFilter', 'm:Smith');
      const { rows } = await csv(list, '#export');
      assert.equal(rows.length, 2);
      assert.match(rows[1], /,"Murder","N\.Y\. Gen\. Oblig\. Law § 5-701 \(McKinney 2025\)","","","","Smith",.*"intentionally or knowingly","","State statute"$/);
      await list.click(li + ' [data-action=delete]');
      await says(list, /^Deleted N\.Y\. Gen\. Oblig\. Law § 5-701/);
      await list.click('#undo');
      await says(list, /^Restored N\.Y\./);
    }, ext));
}

test('a statute pasted in another type\u2019s box moves to its own', { skip, timeout: 90000 }, () => withList(
  [old(1)], async ({ popup }) => {
    const boxes = () => popup.evaluate(() => [document.querySelector('[name=type]:checked').value, ...['state', 'codeSubject', 'codeSection', 'codePublisher', 'codeYear'].map((f) => document.getElementById(f).value)]);
    await popup.fill('#citation', 'Cal. Penal Code \u00a7 187(a) (West 2024)');
    await popup.press('#citation', 'Tab');
    assert.deepEqual(await boxes(), ['statelaw', 'CA', 'Penal', '187(a)', 'West', '2024']);
    assert.equal(await popup.inputValue('#citation'), '');
    assert.match(await popup.textContent('#notice'), /state code citation/);
    await popup.fill('#codeSection', '29 C.F.R. \u00a7 1604.11');
    await popup.press('#codeSection', 'Tab');
    assert.deepEqual(await popup.evaluate(() => [document.querySelector('[name=type]:checked').value, document.getElementById('preview').textContent]), ['regulation', '29 C.F.R. \u00a7 1604.11 (2024).']);
    await popup.fill('#codeSection', 'Ga. Code Ann. \u00a7 16-5-1');
    await popup.press('#codeSection', 'Enter'); // saves without leaving the box
    await says(popup, /^Saved\.$/);
    const [c] = await stored(popup);
    assert.deepEqual([c.type, c.state, c.codeSubject, c.codeSection, c.codePublisher, c.codeYear], ['statelaw', 'GA', '', '16-5-1', '', '']);
  }));

test('an LII page with no section leaves the boxes blank, and an omitted section says so', { skip, timeout: 90000 }, () => withList(
  [old(1)], async ({ ctx, popup }) => {
    const second = await ctx.newPage();
    await second.goto(popup.url());
    await popupOn(popup, 'lii-chapter.html', 'https://www.law.cornell.edu/uscode/text/42/chapter-21');
    await popup.waitForFunction(() => /No section was found/.test(document.getElementById('notice').textContent));
    assert.deepEqual([await popup.inputValue('#uscTitle'), await popup.inputValue('#codeSection'), await popup.inputValue('#sectionName')], ['42', '', '']);
    await popupOn(second, 'lii-omitted.html', 'https://www.law.cornell.edu/uscode/text/42/1984');
    await second.waitForFunction(() => /listed as .Omitted/.test(document.getElementById('yearCheck').textContent));
    await second.fill('#codeYear', '1946');
    assert.equal(await second.isVisible('#yearCheck'), false);
  }));

// --- federal regulations ---
for (const [label, ext] of [['extension/', () => EXTENSION], ['the Edge package', unpackEdge]]) {
  test(`${label}: a regulation on Cornell LII, saved, edited, filtered, copied, exported and deleted`, { skip, timeout: 90000 }, () => withList(
    [{ id: '2', type: 'statute', uscTitle: '42', codeSection: '1983', sectionName: 'Civil action', codeYear: '', timestamp: '2026-12-01 09:00', matter: 'Roe' }, old(1, { matter: 'Roe' })],
    async ({ ctx, popup, list }) => {
      await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
      await popupOn(popup, 'lii-cfr-section.html', 'https://www.law.cornell.edu/cfr/text/29/1604.11', '#words');
      await popup.waitForFunction(() => document.getElementById('preview').textContent === '29 C.F.R. § 1604.11.');
      for (const id of CASE_ONLY) assert.equal(await popup.isVisible(id), false, id);
      assert.deepEqual([await popup.isChecked('[value=regulation]'), await popup.inputValue('#sectionName'), await popup.inputValue('#codeYear'), await popup.inputValue('#quote')],
        [true, 'Sexual harassment', '', 'with words to select']);
      assert.equal(await popup.isVisible('[data-for=regulation] a[href$="/2-400"]'), true);
      assert.equal(await popup.isVisible('a[href$="/2-300"]'), false);
      if (process.env.SHOT_REGULATION) await popup.screenshot({ path: process.env.SHOT_REGULATION, fullPage: true });
      await popup.fill('#codeSection', '1604.11 (a)');
      await popup.fill('#matter', 'Smith');
      await popup.click('#save');
      await says(popup, /^Saved/);
      const [c] = await stored(popup);
      assert.deepEqual([c.type, c.uscTitle, c.codeSection, c.quote, c.caseName, c.url],
        ['regulation', '29', '1604.11(a)', 'with words to select', undefined, 'https://www.law.cornell.edu/cfr/text/29/1604.11']);

      const li = `li[data-id="${c.id}"]`;
      await list.waitForSelector(li);
      assert.match(await list.textContent(li), /^29 C\.F\.R\. § 1604\.11\(a\)\.Sexual harassment/);
      assert.match(await list.textContent('li[data-id="2"]'), /^42 U\.S\.C\. § 1983\.Civil action/);
      assert.equal(await list.locator(li + ' [data-action="short form"]').count(), 0);
      await list.click(li + ' [data-action=copy]');
      await says(list, /^Copied/);
      assert.equal((await clipboard(list)).text, '29 C.F.R. § 1604.11(a).');

      await list.click(li + ' [data-action=edit]');
      await list.fill('.editor [name=codeSection]', '1983');
      assert.match(await list.textContent('.editor .code-check'), /choose Statute/);
      await list.fill('.editor [name=codeSection]', 'part 1604');
      assert.equal(await list.isVisible('.editor .code-check'), false);
      await list.fill('.editor [name=codeYear]', '2025');
      await list.keyboard.press('Enter');
      await says(list, /^Changes saved/);
      assert.deepEqual((await stored(list)).map((x) => [x.type, x.codeSection]), [['regulation', 'pt. 1604'], ['statute', '1983'], [undefined, undefined]]);

      await list.selectOption('#matterFilter', 'm:Smith');
      const { rows } = await csv(list, '#export');
      assert.equal(rows.length, 2);
      assert.match(rows[1], /,"Sexual harassment","29 C\.F\.R\. pt\. 1604 \(2025\)","","","","Smith",.*"with words to select","","Regulation"$/);

      // A saved regulation that should have been a statute.
      await list.click(li + ' [data-action=edit]');
      await list.fill('.editor [name=codeSection]', '42 U.S.C. § 1985');
      await list.press('.editor [name=codeSection]', 'Tab');
      await list.click('.editor [type=submit]');
      await says(list, /^Changes saved/);
      assert.deepEqual((await stored(list)).slice(0, 1).map((x) => [x.type, x.uscTitle, x.codeSection]), [['statute', '42', '1985']]);

      await list.click(li + ' [data-action=delete]');
      await says(list, /^Deleted 42 U\.S\.C\. § 1985/);
      assert.deepEqual((await stored(list)).map((x) => x.id), ['2', '1']);
    }, ext));
}

test('U.S. Code and C.F.R. citations in the wrong box move or are flagged', { skip, timeout: 90000 }, () => withList(
  [old(1)], async ({ popup }) => {
    const boxes = async () => [await popup.isChecked('[value=regulation]'), await popup.inputValue('#uscTitle'), await popup.inputValue('#codeSection'), await popup.textContent('#preview')];
    await popup.fill('#citation', '29 CFR 1604.11');
    await popup.press('#citation', 'Tab');
    assert.deepEqual(await boxes(), [true, '29', '1604.11', '29 C.F.R. § 1604.11.']);
    assert.match(await popup.textContent('#notice'), /^Moved to Regulation/);
    await popup.fill('#codeSection', '42 U.S.C. § 1983');
    await popup.press('#codeSection', 'Tab');
    assert.deepEqual(await boxes(), [false, '42', '1983', '42 U.S.C. § 1983.']);
    assert.match(await popup.textContent('#notice'), /^Moved to Statute/);
    await popup.fill('#codeSection', '1604.11');
    assert.match(await popup.textContent('#codeCheck'), /choose Regulation/);
    await popup.check('[value=regulation]');
    assert.equal(await popup.isVisible('#codeCheck'), false);
    await popup.fill('#codeSection', '');
    await popup.click('#save');
    await says(popup, /^Add a section number first/);
    await popup.check('[value=case]');
    assert.equal(await popup.inputValue('#citation'), '');
    await popup.fill('#citation', '384 us 436');
    await popup.press('#citation', 'Tab');
    assert.equal(await popup.inputValue('#citation'), '384 U.S. 436');
    // Saved with Enter, before the box is left: the type still follows the citation.
    await popup.check('[value=statute]');
    await popup.fill('#codeSection', '29 C.F.R. pt. 1604');
    await popup.press('#codeSection', 'Enter');
    await says(popup, /^Saved/);
    const [c] = await stored(popup);
    assert.deepEqual([c.type, c.uscTitle, c.codeSection], ['regulation', '29', 'pt. 1604']);
  }));

for (const [label, ext] of [['extension/', () => EXTENSION], ['the Edge package', unpackEdge]]) {
  test(`${label}: a Federal Register rule and two appendices, pasted, typed, saved, edited and exported`, { skip, timeout: 90000 }, () => withList(
    [old(1)], async ({ popup, list }) => {
      const RULE = 'Rates for Interstate Inmate Calling Services, 85 Fed. Reg. 67,480 (proposed Oct. 23, 2020) (to be codified at 47 C.F.R. pt. 64).';
      const boxes = () => popup.evaluate(() => ['regName', 'regVolume', 'regPage', 'regKind', 'regDate', 'regCfr'].map((id) => document.getElementById(id).value));
      const all = ['Rates for Interstate Inmate Calling Services', '85', '67,480', 'proposed', 'Oct. 23, 2020', '47 C.F.R. pt. 64'];
      for (const [type, box] of [['case', 'citation'], ['case', 'caseName'], ['statute', 'codeSection'], ['regulation', 'codeSection'], ['statelaw', 'codeSection'], ['fedreg', 'regPage']]) {
        await popup.evaluate(() => ['regName', 'regVolume', 'regPage', 'regKind', 'regDate', 'regCfr'].forEach((id) => { document.getElementById(id).value = ''; }));
        await popup.check(`[name=type][value=${type}]`);
        await popup.fill('#' + box, RULE);
        await popup.press('#' + box, 'Tab');
        assert.ok(await popup.isChecked('[value=fedreg]'), type);
        assert.deepEqual(await boxes(), all, type + ' ' + box);
        assert.equal(await popup.textContent('#preview'), RULE);
        if (type !== 'fedreg') { assert.match(await popup.textContent('#notice'), /^Moved to Federal Register/); assert.equal(await popup.inputValue('#' + box), ''); }
      }
      await popup.fill('#regDate', 'Oct. 23, 2021');
      assert.match(await popup.textContent('#codeCheck'), /Volume 85/);
      await popup.fill('#regDate', '');
      assert.match(await popup.textContent('#missing'), /full date/);
      await popup.fill('#regDate', '2020-10-23');
      await popup.press('#regDate', 'Tab');
      assert.equal(await popup.isVisible('#codeCheck'), false);
      await popup.click('#save');
      await says(popup, /^Saved/);

      // From here, a C.F.R. or U.S. Code citation goes to its own type.
      await popup.fill('#regPage', '45 CFR Appendix A to Part 84');
      await popup.press('#regPage', 'Tab');
      assert.ok(await popup.isChecked('[value=regulation]'));
      assert.equal(await popup.textContent('#preview'), '45 C.F.R. pt. 84, app. A.');
      assert.match(await popup.textContent('#appendixNote'), /Supreme Court/);
      await popup.fill('#codeSection', '5 U.S.C. App. § 4');
      await popup.press('#codeSection', 'Tab');
      assert.ok(await popup.isChecked('[value=statute]'));
      assert.equal(await popup.textContent('#preview'), '5 U.S.C. app. § 4.');
      await popup.click('#save');
      await popup.waitForFunction(() => document.getElementById('count').textContent === '(3)');
      await popup.fill('#codeSection', '1983');
      assert.equal(await popup.isVisible('#appendixNote'), false);

      const [law, rule] = await stored(popup);
      assert.deepEqual([law.type, law.uscTitle, law.codeSection], ['statute', '5', 'app. § 4']);
      assert.deepEqual([rule.type, rule.regName, rule.regVolume, rule.regPage, rule.regKind, rule.regDate, rule.regCfr], ['fedreg', ...all]);
      const item = list.locator('#list > li', { hasText: 'Inmate' });
      await item.getByText('Edit', { exact: true }).click();
      assert.equal(await list.inputValue('[name=regKind]'), 'proposed');
      await list.fill('[name=regPage]', '');
      await list.click('#list [type=submit]');
      assert.match(await list.textContent('#list [role=alert]'), /Add a page number first/);
      await list.fill('[name=regPage]', '85 Fed. Reg. 67,450 (Oct. 23, 2020)');
      await list.press('[name=regPage]', 'Tab');
      assert.equal(await list.inputValue('[name=regPage]'), '67,450');
      await list.selectOption('[name=regKind]', '');
      await list.click('#list [type=submit]');
      await list.waitForFunction(() => document.getElementById('status').textContent === 'Changes saved.');
      const [, after] = await stored(popup);
      assert.deepEqual([after.regPage, after.regKind, after.regName], ['67,450', '', all[0]]);
      const [download] = await Promise.all([list.waitForEvent('download'), list.click('#export')]);
      const csv = fs.readFileSync(await download.path(), 'utf8');
      assert.match(csv, /"85 Fed\. Reg\. 67,450","","","Oct\. 23, 2020",.*"Federal Register"/);
    }, ext));
}

// --- UK cases in OSCOLA style, typed ---
for (const [label, ext] of [['extension/', () => EXTENSION], ['the Edge package', unpackEdge]]) {
  test(`${label}: a UK case typed, saved, edited, filtered, copied, exported and deleted`, { skip, timeout: 90000 }, () => withList(
    [{ id: '2', type: 'statute', uscTitle: '42', codeSection: '1983', sectionName: 'Civil action', codeYear: '', timestamp: '2026-12-01 09:00', matter: 'Roe' }, old(1, { matter: 'Roe' })],
    async ({ ctx, popup, list }) => {
      await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
      const before = await popup.locator('#list > li').allTextContents();
      await popup.fill('#caseName', 'Example page');
      await popup.fill('#citation', '384 U.S. 436');
      await popup.check('[value=ukcase]');
      for (const id of CASE_ONLY.filter((x) => x !== '#caseName')) assert.equal(await popup.isVisible(id), false, id);
      for (const id of ['#uscTitle', '#codeSection', '#codeYear', '#lookup']) assert.equal(await popup.isVisible(id), false, id);
      assert.match(await popup.textContent('#missing'), /^This still needs: neutral citation or law report\.$/);
      await popup.fill('#caseName', '');
      await popup.click('#save');
      await says(popup, /^Add a case name first/);
      await popup.fill('#caseName', 'National Transport Company v. Smith & Co.');
      await popup.fill('#lawReport', '[1932] A.C. 562');
      await popup.press('#lawReport', 'Tab');
      assert.equal(await popup.inputValue('#lawReport'), '[1932] AC 562');
      assert.match(await popup.textContent('#missing'), /^This still needs: court \(like HL or CA\)\.$/);
      await popup.fill('#ukCourt', 'HL');
      assert.equal(await popup.isVisible('#missing'), false);
      await popup.fill('#pinpoint', '580-581');
      assert.equal(await popup.textContent('#preview'), 'National Transport Company v Smith & Co [1932] AC 562 (HL) 580–81');
      assert.equal(await popup.textContent('#preview i'), 'National Transport Company v Smith & Co');
      assert.match(await popup.textContent('#previewLabel'), /^OSCOLA style \(check before you file\)/);
      await popup.fill('#neutralCitation', '2008 ukhl 13');
      assert.match(await popup.textContent('#ukCheck'), /court is left out/);
      if (process.env.SHOT_UK) await popup.screenshot({ path: process.env.SHOT_UK, fullPage: true });
      await popup.fill('#neutralCitation', '');
      assert.equal(await popup.isVisible('#ukCheck'), false);
      await popup.bringToFront();
      await popup.click('#copy');
      await says(popup, /^Copied\.$/);
      const cite = 'National Transport Company v Smith & Co [1932] AC 562 (HL) 580–81';
      const rich = /<i>National Transport Company v Smith &amp; Co<\/i> \[1932\] AC 562 \(HL\) 580–81/;
      let copied = await clipboard(popup);
      assert.equal(copied.text, cite);
      assert.match(copied.html, rich);
      await popup.fill('#matter', 'Smith');
      await popup.click('#save');
      await says(popup, /^Saved/);
      const [c] = await stored(popup);
      assert.deepEqual([c.type, c.neutralCitation, c.lawReport, c.ukCourt, c.pinpoint, c.citation, c.court], ['ukcase', '', '[1932] AC 562', 'HL', '580-581', undefined, undefined]);
      const recent = await popup.locator('#list > li').allTextContents();
      assert.ok(recent[0].startsWith(cite));
      assert.deepEqual(recent.slice(1), before); // older captures look as they did

      const li = `li[data-id="${c.id}"]`;
      await list.waitForSelector(li);
      assert.equal(await list.textContent(li + ' i'), 'National Transport Company v Smith & Co');
      assert.equal(await list.locator(li + ' [data-action="short form"]').count(), 0);
      assert.equal(await list.locator('li[data-id="1"] [data-action="short form"]').count(), 1);
      await list.bringToFront();
      await list.click(li + ' [data-action=copy]');
      await says(list, /^Copied/);
      copied = await clipboard(list);
      assert.equal(copied.text, cite);
      assert.match(copied.html, rich);

      await list.click(li + ' [data-action=edit]');
      for (const f of ['citation', 'court', 'docketNumber', 'pincite', 'codeSection']) assert.equal(await list.isVisible(`.editor [name=${f}]`), false, f);
      await list.fill('.editor [name=neutralCitation]', '[2008] ukhl 13');
      assert.match(await list.textContent('.editor .code-check'), /court is left out/);
      if (process.env.SHOT_UK_EDIT) await list.screenshot({ path: process.env.SHOT_UK_EDIT });
      await list.fill('.editor [name=ukCourt]', '');
      await list.fill('.editor [name=lawReport]', '[2008] 1 A.C. 884');
      await list.fill('.editor [name=pinpoint]', '42');
      assert.equal(await list.textContent('.editor .preview i'), 'National Transport Company v Smith & Co');
      await list.keyboard.press('Enter');
      await says(list, /^Changes saved/);
      assert.deepEqual((await stored(list)).map((x) => x.type), ['ukcase', 'statute', undefined]);

      await list.selectOption('#matterFilter', 'm:Smith');
      const { rows } = await csv(list, '#export');
      assert.equal(rows.length, 2);
      assert.match(rows[0], /"Pincite","Type"$/);
      assert.match(rows[1], /"National Transport Company v\. Smith & Co\.","\[2008\] UKHL 13, \[2008\] 1 AC 884","","","","Smith",.*"National Transport Company v Smith & Co \[2008\] UKHL 13, \[2008\] 1 AC 884 \[42\]","","","\[42\]","UK case \(OSCOLA\)"$/);
      await list.click('#copyList');
      await says(list, /^Copied 1 citation/);
      assert.match((await clipboard(list)).html, /<i>National Transport Company v Smith &amp; Co<\/i> \[2008\]/);
      await list.click(li + ' [data-action=delete]');
      await says(list, /^Deleted National Transport Company/);
      await list.click('#undo');
      await says(list, /^Restored/);

      // Back to a US case: its boxes are as they were, and the UK ones are gone.
      await popup.check('[name=type][value=case]');
      assert.equal(await popup.inputValue('#citation'), '384 U.S. 436');
      assert.equal(await popup.isVisible('#neutralCitation'), false);
      assert.equal(await popup.textContent('#preview'), "Nat'l Transp. Co. v. Smith & Co., 384 U.S. 436.");
    }, ext));
}

// --- Australian cases, typed ---
for (const [label, ext] of [['extension/', () => EXTENSION], ['the Edge package', unpackEdge]]) {
  test(`${label}: an Australian case typed, saved, edited and exported`, { skip, timeout: 90000 }, () => withList([old(1, { matter: 'Roe' })], async ({ ctx, popup, list }) => {
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
    await popup.check('[value=aucase]');
    for (const id of [...CASE_ONLY.filter((x) => x !== '#caseName'), '#neutralCitation', '#euNumber', '#caNeutral']) assert.equal(await popup.isVisible(id), false, id);
    await popup.fill('#caseName', 'Mabo v. Queensland (No. 2)');
    assert.match(await popup.textContent('#missing'), /^This still needs: medium neutral citation or law report\.$/);
    await popup.fill('#auReport', '[1992] 175 c.l.r. 1');
    assert.match(await popup.textContent('#ukCheck'), /round brackets/);
    await popup.fill('#auReport', '(1992) 175 c.l.r. 1');
    await popup.press('#auReport', 'Tab');
    assert.equal(await popup.inputValue('#auReport'), '(1992) 175 CLR 1');
    assert.equal(await popup.isVisible('#ukCheck'), false);
    await popup.fill('#auNeutral', '[1992] HCA 23');
    await popup.fill('#auPin', '42');
    assert.equal(await popup.textContent('#preview'), 'Mabo v Queensland (No 2) (1992) 175 CLR 1, 42');
    assert.equal(await popup.textContent('#preview i'), 'Mabo v Queensland (No 2)');
    assert.match(await popup.textContent('#previewLabel'), /^AGLC style/);
    await popup.selectOption('#auForm', 'courts');
    await popup.fill('#auPin', '83');
    if (process.env.SHOT_AU) await popup.screenshot({ path: process.env.SHOT_AU, fullPage: true });
    assert.equal(await popup.textContent('#preview'), 'Mabo v Queensland (No 2) [1992] HCA 23; (1992) 175 CLR 1 at [83]');
    assert.match(await popup.textContent('#previewLabel'), /^NSW and Federal Court/);
    await popup.bringToFront();
    await popup.click('#copy');
    await says(popup, /^Copied\.$/);
    assert.match((await clipboard(popup)).html, /<i>Mabo v Queensland \(No 2\)<\/i> \[1992\] HCA 23; \(1992\) 175 CLR 1 at \[83\]/);
    await popup.fill('#matter', 'Smith');
    await popup.click('#save');
    await says(popup, /^Saved/);
    const [c] = await stored(popup);
    assert.deepEqual([c.type, c.auNeutral, c.auReport, c.auPin, c.auForm, c.citation], ['aucase', '[1992] HCA 23', '(1992) 175 CLR 1', '83', 'courts', undefined]);

    const li = `li[data-id="${c.id}"]`;
    await list.waitForSelector(li);
    await list.bringToFront();
    await list.click(li + ' [data-action=edit]');
    for (const f of ['citation', 'neutralCitation', 'codeSection', 'caNeutral']) assert.equal(await list.isVisible(`.editor [name=${f}]`), false, f);
    assert.equal(await list.inputValue('.editor [name=auForm]'), 'courts');
    await list.selectOption('.editor [name=auForm]', '');
    await list.fill('.editor [name=auPin]', '70-71 (Brennan J)');
    assert.equal(await list.textContent('.editor .preview'), 'Mabo v Queensland (No 2) (1992) 175 CLR 1, 70\u20131 (Brennan J)');
    await list.click('.editor [type=submit]');
    await says(list, /^Changes saved/);
    await list.selectOption('#matterFilter', 'm:Smith');
    const { rows } = await csv(list, '#export');
    assert.match(rows[1], /"\[1992\] HCA 23; \(1992\) 175 CLR 1","","","","Smith",.*"70\u20131 \(Brennan J\)","Australian case \(AGLC\)"$/);
  }, ext));
}

// --- Canadian cases, typed ---
for (const [label, ext] of [['extension/', () => EXTENSION], ['the Edge package', unpackEdge]]) {
  test(`${label}: a Canadian case typed, saved, edited and exported`, { skip, timeout: 90000 }, () => withList([old(1, { matter: 'Roe' })], async ({ ctx, popup, list }) => {
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
    await popup.check('[value=cacase]');
    for (const id of [...CASE_ONLY.filter((x) => x !== '#caseName'), '#neutralCitation', '#euNumber']) assert.equal(await popup.isVisible(id), false, id);
    await popup.fill('#caseName', 'R. v. Jordan');
    assert.match(await popup.textContent('#missing'), /^This still needs: neutral citation\.$/);
    await popup.fill('#caNeutral', '1995 CanLII 3942');
    assert.match(await popup.textContent('#ukCheck'), /CanLII number/);
    await popup.fill('#caNeutral', '[2016] scc 27');
    await popup.press('#caNeutral', 'Tab');
    assert.equal(await popup.inputValue('#caNeutral'), '2016 SCC 27');
    assert.equal(await popup.isVisible('#ukCheck'), false);
    await popup.fill('#caPara', '32');
    assert.equal(await popup.textContent('#preview'), 'R v Jordan, 2016 SCC 27 at para 32.');
    assert.equal(await popup.textContent('#preview i'), 'R v Jordan');
    assert.match(await popup.textContent('#previewLabel'), /^COAL style/);
    if (process.env.SHOT_CA) await popup.screenshot({ path: process.env.SHOT_CA, fullPage: true });
    await popup.selectOption('#caForm', 'stops');
    assert.equal(await popup.textContent('#preview'), 'R. v. Jordan, 2016 SCC 27, at para. 32');
    assert.match(await popup.textContent('#previewLabel'), /^Ontario and Nova Scotia/);
    await popup.bringToFront();
    await popup.click('#copy');
    await says(popup, /^Copied\.$/);
    assert.match((await clipboard(popup)).html, /<i>R\. v\. Jordan<\/i>, 2016 SCC 27, at para\. 32/);
    await popup.fill('#matter', 'Smith');
    await popup.click('#save');
    await says(popup, /^Saved/);
    const [c] = await stored(popup);
    assert.deepEqual([c.type, c.caNeutral, c.caPara, c.caForm, c.citation], ['cacase', '2016 SCC 27', '32', 'stops', undefined]);

    const li = `li[data-id="${c.id}"]`;
    await list.waitForSelector(li);
    assert.equal(await list.textContent(li + ' i'), 'R. v. Jordan');
    await list.bringToFront();
    await list.click(li + ' [data-action=edit]');
    for (const f of ['citation', 'neutralCitation', 'codeSection', 'euNumber']) assert.equal(await list.isVisible(`.editor [name=${f}]`), false, f);
    assert.equal(await list.inputValue('.editor [name=caForm]'), 'stops');
    await list.selectOption('.editor [name=caForm]', '');
    await list.fill('.editor [name=caPara]', '4 to 6');
    assert.equal(await list.textContent('.editor .preview'), 'R v Jordan, 2016 SCC 27 at paras 4-6.');
    await list.click('.editor [type=submit]');
    await says(list, /^Changes saved/);
    await list.selectOption('#matterFilter', 'm:Smith');
    const { rows } = await csv(list, '#export');
    assert.match(rows[1], /"2016 SCC 27","","","","Smith",.*"R v Jordan, 2016 SCC 27 at paras 4-6\.","","","at paras 4-6","Canadian case \(COAL\)"$/);
  }, ext));
}

// --- EU and Strasbourg cases in OSCOLA style, pasted or typed ---
test('an EU or Strasbourg case: pasted from any case box, typed, saved, edited and exported', { skip, timeout: 90000 }, () => withList([old(1, { matter: 'Roe' })], async ({ popup, list }) => {
  const schempp = 'Case C-403/03 Schempp v Finanzamt EU:C:2005:446 [19]';
  // Pasted in a US case's citation box, it moves to its own type.
  await popup.fill('#caseName', 'Example page');
  await popup.fill('#citation', schempp + '.');
  await popup.press('#citation', 'Tab');
  assert.deepEqual([await popup.isChecked('[value=eucase]'), await popup.inputValue('#caseName'), await popup.inputValue('#euNumber'), await popup.inputValue('#ecli'), await popup.inputValue('#euPinpoint'), await popup.inputValue('#citation')],
    [true, 'Schempp v Finanzamt', 'C-403/03', 'EU:C:2005:446', '[19]', '']);
  assert.match(await popup.textContent('#notice'), /^Moved to EU or Strasbourg case/);
  for (const id of ['#citation', '#court', '#neutralCitation', '#lawTitle', '#codeSection']) assert.equal(await popup.isVisible(id), false, id);
  assert.equal(await popup.textContent('#preview'), schempp);
  assert.equal(await popup.textContent('#preview i'), 'Schempp v Finanzamt');
  await popup.fill('#ecli', 'EU:T:2005:446');
  assert.match(await popup.textContent('#ukCheck'), /Check both/);
  if (process.env.SHOT_EU) await popup.screenshot({ path: process.env.SHOT_EU, fullPage: true });
  // Another one pasted over it leaves nothing of the first.
  const poland = 'Broniowski v Poland (Merits) (Judgment) [GC] ECtHR App No 31443/96 (22 June 2004)';
  await popup.fill('#euNumber', poland);
  await popup.press('#euNumber', 'Tab');
  assert.deepEqual([await popup.inputValue('#ecli'), await popup.inputValue('#euPinpoint'), await popup.textContent('#preview'), await popup.isVisible('#ukCheck'), await popup.isVisible('#missing')], ['', '', poland, false, false]);
  await popup.fill('#euReport', '[2008] UKHL 13');
  assert.match(await popup.textContent('#ukCheck'), /choose UK case \(OSCOLA\)/);
  await popup.fill('#euReport', '');
  await popup.fill('#matter', 'Smith');
  await popup.click('#save');
  await says(popup, /^Saved/);
  const [c] = await stored(popup);
  assert.deepEqual([c.type, c.euNumber, c.euStage, c.euDate, c.citation, c.neutralCitation], ['eucase', '31443/96', '(Merits) (Judgment) [GC]', '22 June 2004', undefined, undefined]);
  const li = `li[data-id="${c.id}"]`;
  await list.waitForSelector(li);
  assert.equal(await list.textContent(li + ' i'), 'Broniowski v Poland');
  await list.bringToFront();
  await list.click(li + ' [data-action=edit]');
  assert.equal(await list.isVisible('.editor [name=neutralCitation]'), false);
  await list.fill('.editor [name=euNumber]', schempp);
  await list.press('.editor [name=euNumber]', 'Tab');
  assert.equal(await list.textContent('.editor .preview'), schempp);
  await list.press('.editor [name=ecli]', 'Enter');
  await says(list, /^Changes saved/);
  await list.selectOption('#matterFilter', 'm:Smith');
  const { rows } = await csv(list, '#export');
  assert.match(rows[1], /"Schempp v Finanzamt","C-403\/03, EU:C:2005:446","","CJEU","","Smith",.*"\[19\]","EU or Strasbourg case \(OSCOLA\)"$/);
}));

// --- EU legislation in OSCOLA style, pasted or typed ---
test('EU legislation: pasted in a UK Act box, saved, short form copied, edited and exported', { skip, timeout: 90000 }, () => withList([old(1, { matter: 'Roe' })], async ({ ctx, popup, list }) => {
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  const name = 'Regulation (EC) No 593/2008 of the European Parliament and of the Council of 17 June 2008 on the law applicable to contractual obligations';
  await popup.check('[value=uklaw]');
  await popup.fill('#lawTitle', name + ' (OJ L 177, 4.7.2008, p. 6), article 6 (‘Rome I’).');
  await popup.press('#lawTitle', 'Tab');
  assert.deepEqual([await popup.isChecked('[value=eulaw]'), await popup.inputValue('#euLawName'), await popup.inputValue('#euOj'), await popup.inputValue('#euLawPart'), await popup.inputValue('#euShort'), await popup.inputValue('#lawTitle')],
    [true, name, '[2008] OJ L177/6', 'art 6', 'Rome I', '']);
  assert.match(await popup.textContent('#notice'), /^Moved to EU legislation/);
  assert.equal(await focused(popup), 'euLawName');
  for (const id of ['#lawTitle', '#ecli', '#citation', '#caseName']) assert.equal(await popup.isVisible(id), false, id);
  assert.equal(await popup.textContent('#preview'), name + ' [2008] OJ L177/6, art 6 (‘Rome I’)');
  if (process.env.SHOT_EULAW) await popup.screenshot({ path: process.env.SHOT_EULAW, fullPage: true });
  await popup.click('#short summary');
  assert.equal(await popup.textContent('#short .short-preview'), 'Rome I, art 6');
  assert.equal(await popup.locator('#short .short-preview i').count(), 0);
  await popup.click('#short .short-copy');
  await says(popup, /^Copied the short form/);
  await popup.fill('#euOj', '[2003] OJ L177/6');
  assert.match(await popup.textContent('#ukCheck'), /Check both/);
  await popup.fill('#euOj', '');
  assert.match(await popup.textContent('#missing'), /Official Journal reference/);
  await popup.fill('#euOj', '[2008] OJ L177/6');
  await popup.fill('#matter', 'Smith');
  await popup.click('#save');
  await says(popup, /^Saved/);
  const [c] = await stored(popup);
  assert.deepEqual([c.type, c.euLawName, c.euOj, c.euLawPart, c.euShort, c.caseName, c.lawTitle], ['eulaw', name, '[2008] OJ L177/6', 'art 6', 'Rome I', undefined, undefined]);
  const li = `li[data-id="${c.id}"]`;
  await list.waitForSelector(li);
  await list.bringToFront();
  await list.click(li + ' [data-action="short form"]');
  assert.equal(await list.textContent(li + ' .short-preview'), 'Rome I, art 6');
  await list.click(li + ' .short-copy');
  await says(list, /^Copied the short form/);
  const copied = await clipboard(list);
  assert.equal(copied.text, 'Rome I, art 6');
  assert.doesNotMatch(copied.html, /<i>/);
  await list.click(li + ' [data-action=edit]');
  await list.fill('.editor [name=euLawName]', 'Council Directive 60/2002/EC of 27 June 2002 on swine fever [2002] OJ L192/27');
  await list.press('.editor [name=euLawName]', 'Tab');
  assert.equal(await list.textContent('.editor .preview'), 'Council Directive 2002/60/EC of 27 June 2002 on swine fever [2002] OJ L192/27');
  await list.press('.editor [name=euOj]', 'Enter');
  await says(list, /^Changes saved/);
  await list.selectOption('#matterFilter', 'm:Smith');
  const { rows } = await csv(list, '#export');
  assert.match(rows[1], /"Council Directive 2002\/60\/EC of 27 June 2002 on swine fever","\[2002\] OJ L192\/27",.*"EU legislation \(OSCOLA\)"$/);
}));

test('an LII subpart page gives the title only', { skip, timeout: 90000 }, () => withList(
  [old(1)], async ({ popup }) => {
    await popupOn(popup, 'lii-cfr-subpart.html', 'https://www.law.cornell.edu/cfr/text/40/part-60/subpart-A');
    await popup.waitForFunction(() => /No section was found/.test(document.getElementById('notice').textContent));
    assert.deepEqual([await popup.isChecked('[value=regulation]'), await popup.inputValue('#uscTitle'), await popup.inputValue('#codeSection'), await popup.inputValue('#sectionName')], [true, '40', '', '']);
  }));

// --- UK legislation in OSCOLA style, typed ---
const LAW_BOXES = ['#lawTitle', '#lawYear', '#lawNumber', '#lawPart'];
for (const [label, ext] of [['extension/', () => EXTENSION], ['the Edge package', unpackEdge]]) {
  test(`${label}: an Act and a statutory instrument typed, saved, edited, filtered, copied, exported and deleted`, { skip, timeout: 90000 }, () => withList(
    [{ id: '3', type: 'ukcase', caseName: 'Page v Smith', neutralCitation: '', lawReport: '[1996] AC 155', ukCourt: 'HL', ukDate: '', pinpoint: '', timestamp: '2026-12-02 09:00', matter: 'Roe' },
      { id: '2', type: 'statute', uscTitle: '42', codeSection: '1983', sectionName: 'Civil action', codeYear: '', timestamp: '2026-12-01 09:00', matter: 'Roe' }, old(1, { matter: 'Roe' })],
    async ({ ctx, popup, list }) => {
      await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
      const before = await popup.locator('#list > li').allTextContents();
      const listBefore = await list.locator('#list > li').allTextContents();
      for (const id of LAW_BOXES) assert.equal(await popup.isVisible(id), false, id);
      await popup.fill('#caseName', 'Example page');
      await popup.check('[value=uklaw]');
      for (const id of LAW_BOXES) assert.equal(await popup.isVisible(id), true, id);
      for (const id of [...CASE_ONLY, '#neutralCitation', '#lawReport', '#ukCourt', '#ukDate', '#pinpoint', '#uscTitle', '#codeSection', '#codeYear', '#lookup']) assert.equal(await popup.isVisible(id), false, id);
      assert.equal(await popup.inputValue('#lawTitle'), ''); // the page's title isn't used
      await popup.click('#save');
      await says(popup, /^Add a title first/);

      await popup.fill('#lawTitle', 'the Human Rights Act');
      assert.match(await popup.textContent('#missing'), /^This still needs: year\.$/);
      await popup.fill('#lawYear', '1998');
      await popup.fill('#lawPart', 'section 15(1)(b)');
      assert.equal(await popup.textContent('#preview'), 'Human Rights Act 1998, s 15(1)(b)');
      assert.equal(await popup.locator('#preview i').count(), 0);
      assert.equal(await popup.isVisible('#missing'), false);
      assert.match(await popup.textContent('#previewLabel'), /^OSCOLA style \(check before you file\)/);
      await popup.bringToFront();
      await popup.click('#copy');
      await says(popup, /^Copied\.$/);
      let copied = await clipboard(popup);
      assert.equal(copied.text, 'Human Rights Act 1998, s 15(1)(b)');
      assert.match(copied.html, /Human Rights Act 1998, s 15\(1\)\(b\)/);
      assert.doesNotMatch(copied.html, /<(?:i|em)\b/);
      await popup.fill('#matter', 'Smith');
      await popup.click('#save');
      await says(popup, /^Saved/);

      await popup.fill('#lawTitle', 'Eggs and Chicks (England) Regulations');
      await popup.fill('#lawYear', '2009');
      await popup.fill('#lawPart', '7(2)');
      assert.match(await popup.textContent('#missing'), /^This still needs: SI number\.$/);
      await popup.fill('#lawNumber', 'S.I. 2010 No. 2163');
      await popup.press('#lawNumber', 'Tab');
      assert.equal(await popup.inputValue('#lawNumber'), 'SI 2010/2163');
      assert.match(await popup.textContent('#ukCheck'), /Check both/);
      if (process.env.SHOT_LAW) await popup.screenshot({ path: process.env.SHOT_LAW, fullPage: true });
      await popup.click('#save');
      await popup.waitForFunction(() => document.querySelectorAll('#list > li').length === 5); // "Saved" was already there
      const [si, act] = await stored(popup);
      assert.deepEqual([act.type, act.lawTitle, act.lawYear, act.lawNumber, act.lawPart, act.caseName, act.citation], ['uklaw', 'Human Rights Act', '1998', '', 'section 15(1)(b)', undefined, undefined]);
      const recent = await popup.locator('#list > li').allTextContents();
      assert.ok(recent[1].startsWith('Human Rights Act 1998, s 15(1)(b)'));
      assert.deepEqual(recent.slice(2), before); // older captures look as they did

      const li = `li[data-id="${si.id}"]`;
      await list.waitForSelector(li);
      assert.deepEqual((await list.locator('#list > li').allTextContents()).slice(2), listBefore);
      assert.equal(await list.locator(li + ' [data-action="short form"]').count(), 0);
      await list.bringToFront();
      await list.click(li + ' [data-action=edit]');
      for (const f of ['caseName', 'citation', 'neutralCitation', 'lawReport', 'pinpoint', 'pincite', 'codeSection']) assert.equal(await list.isVisible(`.editor [name=${f}]`), false, f);
      assert.match(await list.textContent('.editor .code-check'), /Check both/);
      if (process.env.SHOT_LAW_EDIT) await list.screenshot({ path: process.env.SHOT_LAW_EDIT });
      await list.fill('.editor [name=lawTitle]', '');
      await list.keyboard.press('Enter');
      assert.match(await list.textContent('.editor [role=alert]'), /^Add a title first/);
      await list.fill('.editor [name=lawTitle]', 'Eggs and Chicks (England) Regulations');
      await list.fill('.editor [name=lawNumber]', '2009/2163');
      assert.equal(await list.textContent('.editor .preview'), 'Eggs and Chicks (England) Regulations 2009, SI 2009/2163, reg 7(2)');
      await list.keyboard.press('Enter');
      await says(list, /^Changes saved/);
      assert.deepEqual((await stored(list)).map((x) => x.type), ['uklaw', 'uklaw', 'ukcase', 'statute', undefined]);

      await list.selectOption('#matterFilter', 'm:Smith');
      const { rows } = await csv(list, '#export');
      assert.equal(rows.length, 3);
      assert.match(rows[1], /"Human Rights Act 1998","","","","","Smith",.*"Human Rights Act 1998, s 15\(1\)\(b\)","","","s 15\(1\)\(b\)","UK legislation \(OSCOLA\)"$/);
      assert.match(rows[2], /"Eggs and Chicks \(England\) Regulations 2009","SI 2009\/2163","","","","Smith",.*"reg 7\(2\)","UK legislation \(OSCOLA\)"$/);
      await list.click('#copyList');
      await says(list, /^Copied 2 citations/);
      copied = await clipboard(list);
      assert.match(copied.text, /Human Rights Act 1998, s 15\(1\)\(b\)\n+Eggs and Chicks/);
      assert.doesNotMatch(copied.html, /<(?:i|em)\b/);
      await list.click(li + ' [data-action=delete]');
      await says(list, /^Deleted Eggs and Chicks \(England\) Regulations 2009\./);
      await list.click('#undo');
      await says(list, /^Restored/);

      // Back to the other types: their boxes are as they were.
      await popup.check('[name=type][value=ukcase]');
      assert.equal(await popup.isVisible('#lawTitle'), false);
      assert.equal(await popup.inputValue('#caseName'), 'Example page');
      await popup.check('[name=type][value=case]');
      assert.equal(await popup.isVisible('#ukCheck'), false);
    }, ext));
}

// --- without a mouse, or without seeing the page ---
// What the browser hands a screen reader, for everything the keyboard can reach. No screen reader is run.
async function told(page) {
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  await cdp.detach();
  return nodes.filter((n) => !n.ignored && (n.properties || []).some((p) => p.name === 'focusable' && p.value.value) && n.role.value !== 'RootWebArea')
    .map((n) => ({ role: n.role.value, name: (n.name && n.name.value) || '', about: (n.description && n.description.value) || '',
      invalid: (n.properties || []).some((p) => p.name === 'invalid' && p.value.value === 'true') }));
}
const box = async (page, name) => {
  const found = (await told(page)).filter((n) => n.name === name || n.name.startsWith(name + ' '));
  assert.equal(found.length, 1, name + ': ' + JSON.stringify(found));
  return found[0];
};
const focused = (page) => page.evaluate(() => { const e = document.activeElement; return e.id || e.name || e.getAttribute('aria-label') || e.textContent.trim().slice(0, 40) || e.tagName; });

// Each message put in a live line that shows, from now on. The same words put in again count again, as a screen reader may read them again.
const listen = (page) => page.evaluate(() => {
  window.said = [];
  new MutationObserver((all) => all.forEach((m) => m.addedNodes.forEach((n) => {
    const live = m.target.closest('[role=status], [role=alert]');
    if (live && !live.closest('[hidden]') && n.textContent) window.said.push(n.textContent);
  }))).observe(document, { childList: true, subtree: true });
});
const said = (page) => page.evaluate(() => window.said.splice(0));

// The contrast of two colors, and the solid color behind an element.
const COLORS = `
  window.rgb = (c) => { const n = c.match(/[\\d.]+/g).map(Number); return n.length > 3 && n[3] < 1 ? null : n.slice(0, 3); };
  window.light = (c) => { const [r, g, b] = c.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  window.contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  window.behind = (e) => { for (; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c) return c; } return [255, 255, 255]; };`;

// Presses Tab from the top to the end of the page. Each stop must be on screen, uncovered, with a ring that stands out.
async function walk(page) {
  await page.evaluate(COLORS);
  await page.evaluate(() => { document.body.tabIndex = -1; document.body.focus(); document.body.removeAttribute('tabindex'); }); // the top
  const stops = [];
  for (let i = 0; i < 150; i++) {
    await page.keyboard.press('Tab');
    const at = await page.evaluate(() => {
      const e = document.activeElement;
      if (e === document.body) return null;
      const s = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      const top = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(r.height / 2, 8));
      return { ring: s.outlineStyle === 'solid' && parseFloat(s.outlineWidth) >= 2 && !!rgb(s.outlineColor) && contrast(rgb(s.outlineColor), behind(e.parentElement)) >= 3,
        seen: !!top && (e.contains(top) || top.contains(e)) };
    });
    if (!at) return stops;
    const name = await focused(page);
    assert.ok(at.ring, 'a focus ring on ' + name);
    assert.ok(at.seen, name + ' is on screen');
    stops.push(name);
  }
  throw new Error('Tab never reached the end');
}

// Every text on the page, and every hint in an empty box, with less contrast than 4.5:1.
const faint = (page) => page.evaluate(COLORS).then(() => page.evaluate(() => {
  const out = [];
  const look = (e, what, color) => { const c = contrast(rgb(color), behind(e)); if (c < 4.5) out.push(what.trim().slice(0, 30) + ' ' + c.toFixed(2)); };
  document.querySelectorAll('body *').forEach((e) => {
    if (!e.getClientRects().length) return;
    if ([...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) || e.value) look(e, e.value || e.textContent, getComputedStyle(e).color);
    if (e.placeholder) look(e, e.placeholder, getComputedStyle(e, '::placeholder').color);
  });
  return out;
}));

const TYPES = { case: 'citation', statute: 'uscTitle', regulation: 'uscTitle', fedreg: 'regName', statelaw: 'state', ukcase: 'neutralCitation', uklaw: 'lawTitle', eucase: 'euNumber', eulaw: 'euLawName', cacase: 'caNeutral', aucase: 'auNeutral' };

test('the popup by keyboard: every type of source, each stop named, with a ring you can see and readable text', { skip, timeout: 90000 }, () => withList([old(2, { matter: 'Smith' }), old(1)], async ({ popup }) => {
  await popup.focus('[name=type]:checked');
  for (const [type, own] of Object.entries(TYPES)) {
    assert.equal(await popup.evaluate(() => document.querySelector('[name=type]:checked').value), type);
    const stops = await walk(popup);
    const shown = await popup.evaluate(() => [...document.querySelectorAll('input, select, textarea, button, a')].filter((e) => e.type !== 'radio' && e.checkVisibility()).map((e) => e.id).filter(Boolean));
    assert.deepEqual(shown.filter((id) => !stops.includes(id)), [], type + ': Tab reaches every box and button');
    assert.ok(stops.includes(own));
    for (const n of await told(popup)) assert.ok(n.name, type + ': a ' + n.role + ' has no name');
    assert.deepEqual(await faint(popup), [], type);
    await popup.focus('[name=type]:checked');
    await popup.keyboard.press('ArrowRight');
  }
  // Again with every note, status line and closed section open.
  await popup.evaluate(() => {
    document.querySelectorAll('details').forEach((e) => { e.open = true; });
    document.querySelectorAll('[hidden]').forEach((e) => { e.hidden = false; });
    document.querySelectorAll('p, #lookupResult').forEach((e) => { if (!e.textContent) e.textContent = 'words'; });
  });
  assert.deepEqual(await faint(popup), []);
}));

test('Copied and Saved are said once each time, also the second time', { skip, timeout: 90000 }, () => withList([old(1)], async ({ popup, list }) => {
  await popup.focus('#caseName');
  for (const text of ['Miranda v. Arizona', '384 U.S. 436', '', '', '', 'June 13, 1966']) { await popup.keyboard.type(text); await popup.keyboard.press('Tab'); }
  await listen(popup);
  for (let i = 0; i < 2; i++) {
    await popup.focus('#copy');
    await popup.keyboard.press('Enter');
    await popup.waitForFunction(() => window.said.length); // the words are there already the second time
    await says(popup, /^Copied\.$/);
    assert.deepEqual(await said(popup), ['Copied.']);
    assert.equal(await focused(popup), 'copy');
  }
  for (let i = 0; i < 2; i++) {
    await popup.focus('#save');
    await popup.keyboard.press('Space');
    await popup.waitForFunction(() => window.said.length);
    await popup.waitForTimeout(150);
    assert.deepEqual(await said(popup), ['Saved.']);
    assert.equal(await focused(popup), 'save');
  }
  await popup.focus('#short summary');
  await popup.keyboard.press('Enter');
  await popup.keyboard.press('Tab');
  assert.match((await box(popup, 'Name to use')).about, /No page is saved/);
  await popup.keyboard.press('Tab');
  await popup.keyboard.press('Enter');
  await says(popup, /^Copied with a blank/);
  assert.deepEqual(await said(popup), ['Copied with a blank for the page. Fill it in, and check it before you file.']);

  // With a sheet, "Saved" is still said once.
  await popup.evaluate(() => Object.assign(window.CitationSheets, { isConfigured: () => true, isConnected: () => true, sheetUrl: () => '', appendRows: async () => {} }));
  await popup.focus('#save');
  await popup.keyboard.press('Enter');
  await says(popup, /^Added to your sheet\.$/);
  assert.deepEqual(await said(popup), ['Saved. Adding it to your sheet\u2026', 'Added to your sheet.']);

  await listen(list);
  for (let i = 0; i < 2; i++) {
    await list.focus('li[data-id="1"] [data-action=copy]');
    await list.keyboard.press('Enter');
    await list.waitForFunction(() => window.said.length);
    await says(list, /^Copied/);
    assert.deepEqual(await said(list), ['Copied. Check it before you file.']);
  }
}));

test('a warning is read with the box it is about, and only while it shows', { skip, timeout: 90000 }, () => withList([old(1)], async ({ popup }) => {
  await popup.focus('#save');
  await popup.keyboard.press('Enter'); // nothing typed
  assert.equal(await focused(popup), 'caseName');
  assert.deepEqual(await box(popup, 'Case name'), { role: 'textbox', name: 'Case name', about: 'Add a case name first.', invalid: true });
  await popup.check('[name=type][value=statute]');
  await popup.check('[name=type][value=case]');
  assert.equal(await popup.textContent('#status'), '', 'gone with the type it was about');
  await popup.focus('#save');
  await popup.keyboard.press('Enter');
  await popup.keyboard.type('Doe v. Roe');
  assert.deepEqual(await box(popup, 'Case name'), { role: 'textbox', name: 'Case name', about: '', invalid: false });

  assert.match((await box(popup, 'Docket number')).about, /still needs: docket number, court, full date/);
  await popup.fill('#docketNumber', '12');
  assert.doesNotMatch((await box(popup, 'Docket number')).about, /still needs/);
  assert.match((await box(popup, 'Court')).about, /still needs: court, full date/);
  await popup.fill('#citation', '1 F.3d 2');
  assert.equal((await box(popup, 'Court')).about, '');
  await popup.fill('#pincite', '3');
  await popup.fill('#citation', '1 F.3d 4');
  assert.match((await box(popup, 'Page of the quote')).about, /You changed the citation/);

  await popup.check('[name=type][value=statute]');
  await popup.fill('#uscTitle', '29');
  await popup.fill('#codeSection', '1604.11');
  assert.match((await box(popup, 'Section (§)')).about, /looks like a C\.F\.R\. section/);
  assert.doesNotMatch((await box(popup, 'Title')).about, /C\.F\.R/);
  await listen(popup);
  await popup.focus('#codeSection');
  await popup.keyboard.press('End');
  await popup.keyboard.type('(a)(1)');
  assert.deepEqual(await said(popup), [], 'the same warning isn\u2019t read again for each key');
  await popup.fill('#sectionName', 'Repealed.');
  await popup.press('#sectionName', 'Tab');
  assert.match((await box(popup, 'Year of the code, if it needs one')).about, /listed as/);

  await popup.check('[name=type][value=statelaw]');
  await popup.selectOption('#state', 'TX');
  assert.match((await box(popup, 'Subject code')).about, /still needs/);

  await popup.check('[name=type][value=ukcase]');
  await popup.fill('#neutralCitation', '[2008] UKHL 13');
  await popup.fill('#ukCourt', 'HL');
  assert.match((await box(popup, 'Court, if no neutral citation')).about, /The court is left out/);
  assert.equal((await box(popup, 'Paragraph or page')).about, '', 'not about this box');
  await popup.check('[name=type][value=case]');
  assert.equal((await box(popup, 'Case name')).about, '', 'the other type\u2019s warning is gone');
}));

test('the keyboard is never left on something that went away', { skip, timeout: 90000 }, () => withList([old(1)], async ({ popup }) => {
  const press = async (id) => { await popup.focus(id); await popup.keyboard.press('Enter'); };
  await popup.fill('#citation', '42 USC 1983');
  await popup.press('#citation', 'Tab'); // moves to Statute, which hides the box Tab was going to
  await popup.waitForFunction(() => document.activeElement.id === 'codeSection');

  // Look up: the button isn't disabled while it works, and a second press waits its turn.
  await popup.evaluate(() => {
    let on = true;
    window.asked = 0;
    Object.assign(window.CitationLookup, { isOn: async () => on, token: async () => 't', turnOff: async () => { on = false; },
      lookUp: () => { window.asked++; return new Promise((r) => { window.answer = () => r({ kind: 'none', citation: '1 F.3d 2' }); }); } });
  });
  await popup.check('[name=type][value=case]');
  await popup.evaluate(() => { document.getElementById('lookupRow').hidden = document.getElementById('lookupOff').hidden = false; });
  await popup.fill('#citation', '1 F.3d 2');
  await press('#lookup');
  await popup.waitForFunction(() => window.answer);
  await popup.keyboard.press('Enter');
  assert.equal(await focused(popup), 'lookup');
  await popup.evaluate(() => window.answer());
  await popup.waitForFunction(() => /Not found/.test(document.getElementById('lookupResult').textContent));
  assert.deepEqual([await focused(popup), await popup.evaluate(() => window.asked)], ['lookup', 1]);
  await press('#lookupOff');
  await popup.waitForFunction(() => document.activeElement.matches('#lookupSetup summary'));

  await popup.evaluate(() => {
    let on = false;
    Object.assign(window.CitationSheets, { isConfigured: () => true, isConnected: () => on, sheetUrl: () => '', connect: async () => { on = true; }, disconnect: async () => { on = false; }, appendRows: async () => {} });
    document.getElementById('signIn').hidden = false;
  });
  await press('#signIn');
  await popup.waitForFunction(() => document.activeElement.id === 'signOut');
  await press('#sendUnsent');
  await popup.waitForFunction(() => document.activeElement.id === 'signOut');
  await popup.keyboard.press('Enter');
  await popup.waitForFunction(() => document.activeElement.id === 'signIn');

  await press('#clear');
  await says(popup, /^This clears the whole list/);
  await popup.keyboard.press('Enter');
  await says(popup, /^List cleared/);
  assert.equal(await focused(popup), 'clear');
}));

test('the full list by keyboard: named, visible, and after a delete the next row', { skip, timeout: 90000 }, () => withList(
  [old(4), old(3, { matter: 'Smith', quote: 'words '.repeat(400) }), old(2, { synced: true }), old(1)], async ({ list }) => {
    const act = async (id, action) => { await list.focus(`li[data-id="${id}"] [data-action="${action}"]`); await list.keyboard.press('Enter'); };
    const stops = await walk(list);
    for (const id of [4, 3, 2, 1]) for (const a of ['Copy', 'Short form', 'Edit', 'Delete']) assert.ok(stops.includes(`${a} Case ${id} v. State`), a + ' ' + id);
    assert.ok(stops.includes('Quote'), 'a quote that scrolls');
    for (const n of await told(list)) assert.ok(n.name, 'a ' + n.role + ' has no name');
    assert.deepEqual(await faint(list), []);

    await listen(list);
    await act(3, 'delete');
    await says(list, /^Deleted Case 3 v\. State\. (Ctrl\+|\u2318)Z brings it back\.$/);
    assert.equal(await focused(list), 'Edit Case 2 v. State');
    await act(1, 'delete'); // the last row
    await says(list, /^Deleted Case 1/);
    assert.equal(await focused(list), 'Edit Case 2 v. State');
    assert.equal((await said(list)).length, 2, 'said once each');
    await list.keyboard.press('Control+z');
    await says(list, /^Restored Case 1/);
    assert.equal(await focused(list), 'Delete Case 1 v. State');
    await list.keyboard.press('Control+z'); // nothing more to bring back
    assert.deepEqual((await stored(list)).map((c) => c.id), ['4', '2', '1']);

    await act(2, 'edit');
    assert.match((await box(list, 'Save changes')).about, /already in your Google Sheet/);
    for (const n of await told(list)) assert.ok(n.name, 'a ' + n.role + ' has no name');
    await walk(list);
    assert.deepEqual(await faint(list), []);
    await list.focus('.editor [name=caseName]');
    await list.keyboard.press('Control+A');
    await list.keyboard.press('Delete');
    await list.keyboard.press('Enter');
    await list.waitForFunction(() => document.querySelector('.editor [role=alert]').textContent);
    const name = await box(list, 'Case name');
    assert.deepEqual([name.about, name.invalid, await focused(list)], ['Add a case name first.', true, 'caseName']);
    await list.keyboard.type('Roe v. Wade');
    await list.keyboard.press('Control+z'); // the box's own undo, not the list's
    assert.equal((await stored(list)).length, 3);
    await list.fill('.editor [name=caseName]', 'Roe v. Wade');
    await list.fill('.editor [name=citation]', '');
    assert.match((await box(list, 'Docket number')).about, /no docket number/);
    await list.keyboard.press('Escape');
    assert.equal(await focused(list), 'Edit Case 2 v. State');

    for (const id of [4, 2, 1]) { await act(id, 'delete'); await says(list, new RegExp('^Deleted Case ' + id)); }
    assert.equal(await list.textContent('#list'), 'Nothing saved yet.');
    assert.equal(await focused(list), 'undo');
  }));
