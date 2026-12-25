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
    assert.match(rows[0], /"Docket number","Quote","Pincite"$/);
    assert.match(rows[1], /Old v\. Case.*,"","",""$/);
    assert.match(rows[2], /Doe v\. Roe.*,"12","",""$/);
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
      assert.equal(await list.evaluate(() => document.activeElement.id), 'undo');
      await list.keyboard.press('Enter');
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
    assert.match(rows[1], /Case 1 v\. State.*,"",""$/);
    assert.match(rows[2], /384 U\.S\. 436, 440 \(1966\)\.".*,"'=cmd <b>bold<\/b>","440"$/);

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
      assert.match((await csv(list, '#export')).rows[0], /"Quote","Pincite"$/);
    }, ext));
}
