// The bookmarklet, as built: the javascript: URL from tools/build-bookmarklet.js
// run on saved Scholar and CourtListener pages (test/fixtures) in jsdom.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const { bookmarkletUrl } = require('../tools/build-bookmarklet.js');

let codePromise;
const code = () => (codePromise ??= bookmarkletUrl().then((url) => decodeURIComponent(url.replace(/^javascript:/, ''))));

// A page from a fixture, with a hook that keeps each shadow root the
// bookmarklet makes (it's closed, so the page itself can't reach it).
function page(fixture, url) {
  const html = fs.readFileSync(path.join(__dirname, 'fixtures', fixture), 'utf8');
  const dom = new JSDOM(html, { url, runScripts: 'outside-only' });
  const proto = dom.window.Element.prototype;
  const attach = proto.attachShadow;
  proto.attachShadow = function (opts) { const r = attach.call(this, opts); this.__testRoot = r; return r; };
  return dom.window;
}

async function click(win) { win.eval(await code()); }

function overlay(win) {
  const host = win.document.getElementById('citation-capture-bookmarklet');
  if (!host) return null;
  const root = host.__testRoot;
  const dts = [...root.querySelectorAll('dt')].map((n) => n.textContent);
  const dds = [...root.querySelectorAll('dd')].map((n) => n.textContent);
  const fields = Object.fromEntries(dts.map((k, i) => [k, dds[i]]));
  const text = (sel) => (root.querySelector(sel) || {}).textContent;
  return { host, root, fields, cite: text('.cite'), msg: text('.msg'), foot: text('.foot') };
}

test('Google Scholar: Tarasoff shows the case, both cites and the Bluebook string', async () => {
  const win = page('scholar-tarasoff.html', 'https://scholar.google.com/scholar_case?case=1');
  await click(win);
  const o = overlay(win);
  assert.deepEqual(o.fields, {
    Case: 'Tarasoff v. Regents of University of California', Citation: '17 Cal. 3d 425',
    Regional: '551 P.2d 334', Court: 'Cal.', Date: 'July 1, 1976',
  });
  assert.equal(o.cite, 'Tarasoff v. Regents of Univ. of Cal., 551 P.2d 334 (Cal. 1976).');
  assert.match(o.foot, /^AN OAT TOOL/);
  assert.ok(o.root.querySelector('button.copy') && o.root.querySelector('button.x'));
});

test('Google Scholar: Lotus and Brown', async () => {
  for (const [file, want] of [
    ['scholar-lotus.html', "Lotus Dev. Corp. v. Borland Int'l, Inc., 49 F.3d 807 (1st Cir. 1995)."],
    ['scholar-brown.html', 'Brown v. Bd. of Educ., 347 U.S. 483 (1954).'],
  ]) {
    const win = page(file, 'https://scholar.google.com/scholar_case?case=1');
    await click(win);
    assert.equal(overlay(win).cite, want, file);
  }
});

test('CourtListener: Miranda', async () => {
  const win = page('courtlistener-miranda.html', 'https://www.courtlistener.com/opinion/107252/miranda-v-arizona/');
  await click(win);
  const o = overlay(win);
  assert.equal(o.fields.Case, 'Miranda v. Arizona');
  assert.equal(o.fields.Court, 'U.S.');
  assert.equal(o.fields.Date, 'June 13, 1966');
  assert.equal(o.cite, 'Miranda v. Arizona, 384 U.S. 436 (1966).');
});

test('CourtListener: an unreported case shows its docket number, or says it is missing', async () => {
  const url = 'https://www.courtlistener.com/opinion/1/x/';
  const win = page('courtlistener-unreported.html', url);
  await click(win);
  assert.equal(overlay(win).fields.Docket, '1:24-cv-10001');
  assert.equal(overlay(win).cite, 'Doe v. Acme Corp., No. 1:24-cv-10001 (D. Mass. Sept. 3, 2025).');
  assert.equal(overlay(win).msg, undefined);
  const without = page('courtlistener-unreported.html', url);
  without.document.querySelector('li').remove();
  await click(without);
  assert.match(overlay(without).msg, /still needs: docket number\.$/);
  assert.equal(overlay(without).root.querySelector('.label').textContent, 'Incomplete draft');
});

test('an unsupported page says where it works', async () => {
  for (const [file, url] of [
    ['westlaw-case.html', 'https://1.next.westlaw.com/Document/x'],
    ['courtlistener-miranda.html', 'https://example.com/some-page'],
  ]) {
    const win = page(file, url);
    await click(win);
    const o = overlay(win);
    assert.equal(o.msg, 'Works on Google Scholar and CourtListener case pages.', url);
    assert.equal(o.root.querySelector('dl'), null);
  }
});

test('a second click closes it; the close X closes it', async () => {
  const win = page('scholar-brown.html', 'https://scholar.google.com/scholar_case?case=1');
  await click(win);
  assert.ok(overlay(win));
  await click(win);
  assert.equal(overlay(win), null);
  await click(win);
  overlay(win).root.querySelector('button.x').click();
  assert.equal(overlay(win), null);
});

test('it leaves the host page alone: no globals, no page styles, the page\'s own module untouched', async () => {
  const win = page('scholar-brown.html', 'https://scholar.google.com/scholar_case?case=1');
  win.eval('var module = { exports: { mine: true } };');
  const styles = win.document.querySelectorAll('style, link[rel=stylesheet]').length;
  const keys = new Set(Object.keys(win));
  await click(win);
  assert.equal(win.CitationFormat, undefined);
  assert.equal(win.CitationCaptureScrapers, undefined);
  assert.equal(JSON.stringify(win.module.exports), '{"mine":true}');
  assert.equal(win.document.querySelectorAll('style, link[rel=stylesheet]').length, styles);
  // The overlay's host element has an id, which browsers also expose on window by name.
  assert.deepEqual(Object.keys(win).filter((k) => !keys.has(k) && k !== 'citation-capture-bookmarklet'), []);
});

test('no network and no remote code in the bundle', async () => {
  const c = await code();
  for (const banned of ['fetch(', 'XMLHttpRequest', 'sendBeacon', 'WebSocket', 'EventSource', 'import(',
    'importScripts', '.src=', 'createElement("script")', "createElement('script')", 'http://', 'https://']) {
    assert.ok(!c.includes(banned), 'bundle contains ' + banned);
  }
});

test('dist/bookmarklet.txt and the install page hold the current build', async () => {
  const url = await bookmarkletUrl();
  assert.equal(fs.readFileSync(path.join(__dirname, '..', 'dist', 'bookmarklet.txt'), 'utf8').trim(), url,
    'run node tools/build-bookmarklet.js');
  const pageHtml = fs.readFileSync(path.join(__dirname, '..', 'docs', 'bookmarklet.html'), 'utf8');
  assert.ok(pageHtml.includes(`<a id="cc-bookmarklet" href="${url}"`), 'docs/bookmarklet.html is out of date');
});
