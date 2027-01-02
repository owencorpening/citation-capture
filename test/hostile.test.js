// Made-up pages and saved lists meant to break things: what a page says is
// text, never code, a formula or a layout; a damaged list loses nothing.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const { chromium } = require('playwright');
const F = require('../extension/src/format.js');
const Scrapers = require('../extension/src/scrapers.js');
const L = require('../tools/live-check.js');

const EXTENSION = path.resolve(__dirname, '..', 'extension');
const skip = process.env.CI || fs.existsSync(chromium.executablePath()) ? false : "Playwright's Chromium isn't installed";
const SIGNS = '=+\\-@\uff1d\uff0b\uff0d\uff20';
const RUNS = new RegExp('^[\\s\\u200c\\u200d]*[' + SIGNS + ']');

// --- the CSV ---
test('no cell of the CSV starts a formula, and each is still readable', () => {
  const names = ['=1+1 v. State', '+Plus Corp. v. Doe', '-Minus v. Doe', '@Home Corp. v. Doe', ' =1+1', '\u00a0=1+1', '\t=1+1', '\r\n=1+1', '\u200b=1+1',
    '\u202e=1+1', '\ufeff=1+1', '\u0000=1+1', '\uff1d1+1', '\uff20SUM(1)', '=HYPERLINK("http://x.example","Click")', '=cmd|\'/c calc\'!A1', 'Doe v. Roe; =1+1', 'Doe";=1+1;"'];
  for (const caseName of names) {
    for (const field of ['caseName', 'citation', 'court', 'docketNumber', 'quote', 'pincite', 'matter', 'url']) {
      const csv = F.toCsv([{ id: '1', timestamp: '2026-12-01 10:00', [field]: caseName }]);
      const [, row, ...more] = L.parseCsv(csv);
      assert.equal(more.length, 0, 'one row');
      assert.equal(row.length, F.HEADERS.length, 'no cell is split');
      // Each part that Excel sees, where commas separate cells and where semicolons do.
      for (const part of [...row, ...csv.split('\r\n')[1].split(';')]) assert.doesNotMatch(part.replace(/^[\s"]+/, ''), RUNS, JSON.stringify(caseName) + ' in ' + field);
    }
  }
  assert.match(F.toCsv([{ caseName: '=Equals, Inc. v. Doe' }]), /"'=Equals, Inc\. v\. Doe"/);
  assert.match(F.toCsv([{ caseName: 'Smith-Jones v. A+B = C; D' }]), /"Smith-Jones v\. A\+B = C; D"/, 'signs elsewhere are left alone');
});

test('a cell holds no more than Excel can, and no half characters', () => {
  const [, row] = L.parseCsv(F.toCsv([{ quote: 'x'.repeat(31999) + '\u{1F600}' + 'y'.repeat(9000) }]));
  const quote = row[F.HEADERS.indexOf('Quote')];
  assert.ok(quote.length <= 32767 && quote.endsWith('x\u2026'));
});

test('clean() takes out what cannot be seen and leaves real text alone', () => {
  assert.equal(F.clean('A\u202eB\u200bC\u0007D\ufeffE\u00adF\ud800G\u{e0041}H'), 'ABCDEFGH');
  assert.equal(F.clean('a\tb\r\nc\u2028d'), 'a b  c d');
  for (const s of ['Café § 5 “x” — ¶ 7', '\u05db\u05d4\u05df v. \u0644\u0648\u064a', 'می\u200cخواهم', '\u{1F469}\u200d\u2696', '日本']) assert.equal(F.clean(s), s);
});

// --- pages ---
const scrape = (html, url = 'https://www.courtlistener.com/opinion/1/x/') => Scrapers.scrapePage(new JSDOM(html, { url }).window.document, url);

test('code inside a heading is not part of the name, and a form named title does no harm', () => {
  assert.equal(scrape('<title>x</title><h1>Doe <script>steal()</script><style>b{}</style>v. Roe</h1>').caseName, 'Doe v. Roe');
  const clobbered = scrape('<head><title>Doe v. Roe</title></head><body><form name="title"><input name="replace"></form></body>', 'https://example.com/case');
  assert.match(clobbered.caseName, /Doe v\. Roe/);
});

test('a page with an endless name gives a name that is cut, and says so', () => {
  const { caseName } = scrape('<h1>' + 'W'.repeat(1e6) + '</h1>');
  assert.ok(caseName.length < 2100 && caseName.endsWith('\u2026'));
});

// --- the real extension ---
async function open(run) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sectionmark-test-'));
  let ctx;
  try {
    ctx = await chromium.launchPersistentContext(path.join(tmp, 'profile'), { channel: 'chromium', headless: true, acceptDownloads: true,
      args: [`--disable-extensions-except=${EXTENSION}`, `--load-extension=${EXTENSION}`] });
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
    const page = await ctx.newPage();
    await page.goto('chrome://extensions');
    const id = await page.evaluate(async () => (await chrome.developerPrivate.getExtensionsInfo()).find((e) => e.name === 'Sectionmark').id);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('dialog', (d) => { errors.push('a dialog: ' + d.message()); d.dismiss(); });
    const go = async (file) => {
      await page.goto(`chrome-extension://${id}/${file}`);
      await page.waitForFunction((f) => (f === 'popup.html' ? !document.getElementById('notice').hidden || document.getElementById('preview').textContent : document.getElementById('matterFilter').options.length), file);
    };
    await go('popup.html');
    await run(page, go);
    assert.deepEqual(errors, []);
  } finally {
    if (ctx) await ctx.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
const says = (page, re) => page.waitForFunction((src) => new RegExp(src).test(document.getElementById('status').textContent), re.source);
const put = (page, captures) => page.evaluate((c) => chrome.storage.local.set({ captures: c }), captures);
const stored = (page) => page.evaluate(() => chrome.storage.local.get(null));
const clipboard = (page) => page.evaluate(async () => {
  const [item] = await navigator.clipboard.read();
  const out = {};
  for (const t of item.types) out[t] = await (await item.getType(t)).text();
  return out;
});
async function file(page, button) {
  const [d] = await Promise.all([page.waitForEvent('download'), page.click(button)]);
  return fs.readFileSync(await d.path(), 'utf8');
}
const wide = (page) => page.evaluate(() => [document.documentElement, document.body, document.getElementById('list')].some((e) => e.scrollWidth > e.clientWidth));
const planted = (page) => page.evaluate(() => document.querySelectorAll('#list img, #list script, #list b, #preview img, #preview script, #preview b').length + (window.ran ? 1 : 0));

const good = { id: '1', timestamp: '2026-12-01 10:00', caseName: 'Good v. Case', citation: '1 F.3d 2', regionalCitation: '', court: '1st Cir.', dateDecided: '1993',
  matter: 'Smith', section: '', url: '', synced: false };

const HOSTILE = {
  HTML: '&lt;img src=x onerror="window.ran=1"&gt;&lt;b&gt;Doe&lt;/b&gt; v. Roe &lt;script&gt;window.ran=1&lt;/script&gt;',
  formula: '=HYPERLINK("http://x.example","Doe") v. Roe',
  marks: '\u202eDoe\u202c\u200b\u2066 v.\u00a0\u2003Roe\u200f',
  long: 'W'.repeat(1500) + ' v. Roe',
};
for (const [label, name] of Object.entries(HOSTILE)) {
  test(`a hostile page (${label}) through the popup, the list, the clipboard and the CSV`, { skip, timeout: 90000 }, () => open(async (page, go) => {
    const result = scrape(`<title>t</title><h1>${name}</h1>`);
    await page.addInitScript((r) => {
      chrome.tabs.query = async () => [{ id: 1, url: 'https://www.courtlistener.com/opinion/1/x/' }];
      chrome.scripting.executeScript = async (o) => (o.files ? [] : [{ result: r }]);
    }, { ...result, allCitations: ['1 F.3d 2'], court: '', dateDecided: 'May 1, 1993' });
    await go('popup.html');
    await page.waitForFunction(() => document.getElementById('caseName').value);
    const shown = F.squish(F.clean(result.caseName));
    assert.equal(F.squish(await page.inputValue('#caseName')), shown);
    await page.click('#copy');
    await says(page, /^Copied/);
    assert.equal(await planted(page), 0);

    // A style with italics, so the copy has formatting.
    await page.check('[name=type][value=cacase]');
    await page.fill('#caNeutral', '2016 SCC 27');
    await page.click('#copy');
    await says(page, /^Copied\.$/);
    const one = await clipboard(page);
    await page.click('#save');
    await says(page, /^Saved/);
    assert.ok(!(await wide(page)), 'the popup is no wider than its window');
    assert.equal(await planted(page), 0);

    await go('list.html');
    assert.ok(!(await wide(page)), 'the list is no wider than its window');
    assert.equal(await planted(page), 0);
    await page.click('#copyList');
    await says(page, /^Copied/);
    const all = await clipboard(page);
    for (const { 'text/html': html, 'text/plain': text } of [one, all]) {
      const doc = new JSDOM(html).window.document;
      const tags = new Set([...doc.body.querySelectorAll('*')].map((e) => e.localName));
      tags.forEach((t) => assert.ok(['i', 'p', 'span', 'br', 'div'].includes(t), 'only plain formatting, not ' + t));
      [...doc.body.querySelectorAll('*')].forEach((e) => [...e.attributes].forEach((a) => assert.equal(a.name, 'style'))); // Chromium's own
      assert.equal(F.squish(doc.body.textContent), F.squish(text), 'both say the same');
      assert.equal(F.clean(text.replace(/\r?\n/g, ' ')), text.replace(/\r?\n/g, ' '), 'nothing that cannot be seen');
      assert.match(text, /2016 SCC 27/);
    }
    const csv = await file(page, '#export');
    assert.ok(csv.startsWith('\ufeff'), 'Excel can tell that it is UTF-8');
    const [, row] = L.parseCsv(csv);
    row.forEach((cell) => assert.doesNotMatch(cell, RUNS));
    assert.ok(row[1].replace(/^'/, '').startsWith(shown.slice(0, 40)), 'the name can be read');
  }));
}

test('a damaged list opens, says so, and keeps every damaged entry', { skip, timeout: 90000 }, () => open(async (page, go) => {
  const broken = [null, 'junk', 7, good, { ...good, caseName: 'Half v. Broken', citation: { a: 1 } }, { ...good, caseName: 'Twin v. Case' }, { ...good, id: undefined, caseName: 'Nameless v. Id' }, {}];
  await put(page, broken);
  await go('popup.html');
  await says(page, /^5 saved entries are damaged/);
  assert.match(await page.textContent('#list'), /Good v\. Case[\s\S]*Half v\. Broken[\s\S]*Twin v\. Case[\s\S]*Nameless v\. Id/);
  assert.deepEqual((await stored(page)).captures.length, broken.length, 'opening changes nothing');

  await go('list.html');
  assert.match(await page.textContent('#damagedText'), /^5 saved entries are damaged/);
  assert.equal(await page.locator('#list > li').count(), 4);
  // Two entries with the same ID: deleting one leaves the other.
  await page.locator('#list > li', { hasText: 'Twin v. Case' }).locator('[data-action=delete]').click();
  await says(page, /^Deleted Twin/);
  const after = await stored(page);
  assert.deepEqual(after.captures.map((c) => c.caseName), ['Good v. Case', 'Half v. Broken', 'Nameless v. Id']);
  assert.equal(after.damagedCaptures.length, 5, 'kept apart, as they were');
  assert.deepEqual(JSON.parse(await file(page, '#damagedSave')).find((e) => e && e.caseName === 'Half v. Broken').citation, { a: 1 });

  await go('list.html');
  assert.match(await page.textContent('#damagedText'), /^5 saved entries/, 'counted once');
  await page.click('#damagedForget');
  await says(page, /^The damaged data is gone/);
  assert.ok(!(await page.isVisible('#damaged')));
  assert.equal((await stored(page)).captures.length, 3);
}));

for (const [label, value, names] of [['text', 'oops', []], ['an object', { 0: good }, ['Good v. Case']], ['one capture', good, ['Good v. Case']]]) {
  test(`a saved list that is ${label} instead of a list still opens`, { skip, timeout: 90000 }, () => open(async (page, go) => {
    await put(page, value);
    for (const f of ['popup.html', 'list.html']) {
      await go(f);
      for (const n of names) assert.match(await page.textContent('#list'), new RegExp(n));
    }
    await go('popup.html');
    await page.fill('#caseName', 'New v. Case');
    await page.click('#save');
    await says(page, /^Saved/);
    const now = await stored(page);
    assert.deepEqual(now.captures.map((c) => c.caseName), ['New v. Case', ...names]);
    assert.deepEqual(now.damagedCaptures, names.length ? undefined : ['oops']);
  }));
}

test('when the browser has no room left, Save says so and the list is unchanged', { skip, timeout: 90000 }, () => open(async (page, go) => {
  await put(page, [good]);
  await page.evaluate(async () => {
    const used = await chrome.storage.local.getBytesInUse(null);
    await chrome.storage.local.set({ filler: 'x'.repeat(chrome.storage.local.QUOTA_BYTES - used - 60) });
  });
  await go('popup.html');
  assert.match(await page.textContent('#list'), /Good v\. Case/);
  await page.fill('#caseName', 'New v. Case');
  await page.click('#save');
  await says(page, /^Not saved: .*storage for Sectionmark is full\. Export CSV/);
  assert.equal(await page.inputValue('#caseName'), 'New v. Case', 'what was typed is still there');
  assert.deepEqual((await stored(page)).captures, [good]);
  assert.match(await file(page, '#export'), /Good v\. Case/);
}));
