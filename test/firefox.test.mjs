// Tries the Firefox package in a real, headless Firefox with a temporary
// profile, on the pages in test/fixtures served as the real sites' addresses.
// Nothing reaches those sites, and your own clipboard isn't touched.
//
// Run: npm run test:firefox     (FIREFOX_PATH picks another Firefox)
//
// Not part of npm test. It talks to Firefox directly (WebDriver BiDi, and
// Marionette for the browser's own window), so it needs no packages. Nothing is a stand-in but the web pages: the extension is really
// installed, its toolbar button opens its popup, and Firefox asks its own
// permission question. The harness is the one in oat-searchgrid.

import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import net from 'node:net';
import path from 'node:path';
import fs from 'node:fs';

const { ID, zipPath } = createRequire(import.meta.url)('../tools/build-firefox.js');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PACKAGE = zipPath();
const UUID = '11111111-2222-4333-8444-555555555555';
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

// Inside the repo, because a Firefox installed as a snap can't see /tmp.
const profile = fs.mkdtempSync(path.join(ROOT, 'dist', 'firefox-profile-'));
const downloads = path.join(profile, 'downloads');
fs.mkdirSync(downloads);
fs.writeFileSync(path.join(profile, 'user.js'), [
  ['extensions.webextensions.uuids', JSON.stringify({ [ID]: UUID })], // so the list page's address is known
  ['browser.shell.checkDefaultBrowser', false],
  ['datareporting.policy.dataSubmissionEnabled', false],
  ['app.update.enabled', false],
  ['marionette.port', 0], // any free port; Firefox writes it in the profile
  ['browser.download.folderList', 2],
  ['browser.download.dir', downloads],
  // Pages come from this file. Anything else has nowhere to go.
  ['network.proxy.type', 1],
  ...['http', 'ssl'].flatMap((k) => [[`network.proxy.${k}`, '127.0.0.1'], [`network.proxy.${k}_port`, 9]]),
].map(([k, v]) => `user_pref(${JSON.stringify(k)}, ${JSON.stringify(v)});\n`).join(''));

const firefox = spawn(process.env.FIREFOX_PATH || 'firefox',
  ['--headless', '--no-remote', '--marionette', '--profile', profile, '--remote-debugging-port', '0', '--width', '1280', '--height', '1000'],
  {
    detached: true,
    stdio: ['ignore', 'ignore', 'pipe'],
    // Without this Firefox won't let a test open an extension's own page (the popup).
    env: { ...process.env, MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: '1' },
  });
let closed = false;
async function close() {
  if (closed) return;
  closed = true;
  try { process.kill(-firefox.pid, 'SIGTERM'); } catch { /* already gone */ }
  if (firefox.exitCode === null) await Promise.race([new Promise((done) => firefox.once('exit', done)), sleep(10000)]);
  try { process.kill(-firefox.pid, 'SIGKILL'); } catch { /* already gone */ }
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => close().then(() => process.exit(130)));

let failed = 0;
function check(test, got, expect) {
  const ok = JSON.stringify(got) === JSON.stringify(expect);
  if (!ok) failed++;
  console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${test}${ok ? '' : `: got ${JSON.stringify(got)}, expected ${JSON.stringify(expect)}`}`);
}

// --- WebDriver BiDi ---

await new Promise((done, fail) => {
  let said = '';
  firefox.stderr.on('data', (data) => {
    said += data;
    const m = said.match(/WebDriver BiDi listening on (ws:\S+)/);
    if (m) done();
  });
  firefox.once('error', fail);
  firefox.once('exit', () => fail(new Error('Firefox closed: ' + said.slice(-500))));
  setTimeout(() => fail(new Error('Firefox did not start in 60 seconds: ' + said.slice(-500))), 60000).unref();
}).catch(async (e) => { await close(); throw e; });

// Firefox's own window, for the toolbar button, the permission question and the
// clipboard. Through Marionette, because BiDi reaches it only in newer versions.
let marionette;
async function connectWindow() { // starts the session that BiDi then joins
  const port = Number(fs.readFileSync(path.join(profile, 'MarionetteActivePort'), 'utf8'));
  const line = net.connect(port, '127.0.0.1');
  const replies = new Map();
  let got = Buffer.alloc(0), n = 0;
  line.on('data', (data) => {
    got = Buffer.concat([got, data]);
    for (;;) { // each message is its length, a colon and JSON
      const colon = got.indexOf(':'), end = colon + 1 + Number(got.subarray(0, colon));
      if (colon < 0 || got.length < end) return;
      const [, id, error, result] = [].concat(JSON.parse(got.subarray(colon + 1, end)));
      got = got.subarray(end);
      const waiter = replies.get(id);
      if (waiter) error ? waiter.fail(new Error(error.message)) : waiter.done(result);
    }
  });
  await new Promise((done, fail) => { line.once('connect', done); line.once('error', fail); });
  marionette = (name, params = {}) => new Promise((done, fail) => {
    replies.set(++n, { done, fail });
    const message = JSON.stringify([0, n, name, params]);
    line.write(Buffer.byteLength(message) + ':' + message);
  });
  const { capabilities } = await marionette('WebDriver:NewSession', { webSocketUrl: true });
  await marionette('Marionette:SetContext', { value: 'chrome' });
  return capabilities;
}
const capabilities = await connectWindow().catch(async (e) => { await close(); throw e; });

const socket = new WebSocket(capabilities.webSocketUrl);
await new Promise((done, fail) => { socket.onopen = done; socket.onerror = () => fail(new Error('No connection to Firefox')); });
const waiting = new Map();
let count = 0;
const pages = new Map(); // address -> what it answers
let onRequest = () => {};
socket.onmessage = ({ data }) => {
  const message = JSON.parse(data);
  if (message.type === 'event') {
    if (message.method === 'network.beforeRequestSent' && message.params.isBlocked) answer(message.params.request);
    return;
  }
  const { done, fail } = waiting.get(message.id);
  waiting.delete(message.id);
  if (message.type === 'error') fail(new Error(`${message.error}: ${message.message}`));
  else done(message.result);
};
function send(method, params = {}) {
  const id = ++count;
  return new Promise((done, fail) => {
    waiting.set(id, { done, fail });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
function answer(asked) {
  const { request, url } = asked;
  onRequest(asked);
  const html = pages.get(url);
  send('network.provideResponse', {
    request,
    statusCode: html ? 200 : 404,
    reasonPhrase: html ? 'OK' : 'Not Found',
    headers: [{ name: 'Content-Type', value: { type: 'string', value: 'text/html; charset=utf-8' } }],
    body: { type: 'base64', value: Buffer.from(html || '').toString('base64') }, // as text, Firefox 140 garbles "§"
  }).catch((e) => console.log('  (could not answer ' + url + ': ' + e.message + ')'));
}
async function run(context, expression) {
  const r = await send('script.evaluate', {
    expression: `(async () => JSON.stringify(await (${expression})))()`,
    target: { context }, awaitPromise: true, resultOwnership: 'none', userActivation: true });
  if (r.type === 'exception') throw new Error(r.exceptionDetails.text);
  return r.result.value === undefined ? undefined : JSON.parse(r.result.value);
}
async function until(context, expression, seconds = 10) {
  for (const end = Date.now() + seconds * 1000; Date.now() < end; await sleep(50)) if (await run(context, expression)) return true;
  return false;
}
const open = async () => (await send('browsingContext.create', { type: 'tab' })).context;
const go = (context, url) => send('browsingContext.navigate', { context, url, wait: 'complete' });

// --- the browser window and the popup ---

const MIRANDA = 'https://www.courtlistener.com/opinion/107252/miranda-v-arizona/';
const API = 'https://www.courtlistener.com/api/rest/v4/citation-lookup/';
const LIST = `moz-extension://${UUID}/list.html`;
const TOKEN = 'a1b2c3d4e5'.repeat(4);
const fixture = (name) => fs.readFileSync(path.join(ROOT, 'test', 'fixtures', name), 'utf8');

async function inWindow(code) {
  const { value } = await marionette('WebDriver:ExecuteScript', { script: `return (async () => JSON.stringify(await (${code})))()`, args: [], sandbox: 'system' });
  return value === null ? undefined : JSON.parse(value);
}
async function windowUntil(code, seconds = 10) {
  for (const end = Date.now() + seconds * 1000; Date.now() < end; await sleep(50)) if (await inWindow(code)) return true;
  return false;
}
const POPUP = `[...document.querySelectorAll('browser.webextension-popup-browser')].find((b) => b.currentURI.spec.startsWith('moz-extension://${UUID}/'))`;

// The same code as a click on the toolbar button or the shortcut.
async function openPopup() {
  await inWindow(`(() => {
    const { ExtensionParent } = ChromeUtils.importESModule('resource://gre/modules/ExtensionParent.sys.mjs');
    ExtensionParent.apiManager.global.browserActionFor(WebExtensionPolicy.getByID('${ID}').extension).triggerAction(window);
  })()`);
  if (!await windowUntil(`!!${POPUP}`)) throw new Error('the popup did not open');
  await popupUntil(`document.getElementById('lookupText').textContent && (document.getElementById('caseName').value || document.getElementById('uscTitle').value || !document.getElementById('notice').hidden)`);
}
const popupIsOpen = () => inWindow(`!!${POPUP}`);
async function closePopup() {
  await inWindow(`(() => { const b = ${POPUP}; if (b) b.closest('panel').hidePopup(); })()`);
  await windowUntil(`!${POPUP}`);
}
// Runs an expression in the popup, with `popup` as its window. BiDi lists only
// tabs, so it goes through the extension's list page in a tab of its own.
let helper;
const inPopup = (expression) => run(helper, `(async () => {
  const popup = chrome.extension.getViews({ type: 'popup' })[0];
  if (!popup) throw new Error('the popup is closed');
  const { document } = popup;
  return (${expression});
})()`);
async function popupUntil(expression, seconds = 10) {
  for (const end = Date.now() + seconds * 1000; Date.now() < end; await sleep(50)) if (await inPopup(`!!(${expression})`)) return true;
  return false;
}
const value = (id) => inPopup(`document.getElementById('${id}').value`);
const text = (id) => inPopup(`document.getElementById('${id}').textContent`);
const type = (id, v) => inPopup(`(() => { const e = document.getElementById('${id}'); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new popup.Event('input', { bubbles: true })); })()`);
// A real mouse press in the window, which the clipboard and the permission question need.
// The popup resizes as it fills in, so wait until the spot stops moving.
async function click(selector) {
  let spot, before;
  for (let i = 0; i < 40; i++, await sleep(100)) {
    const at = await inPopup(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2; return e.contains(document.elementFromPoint(x, y)) ? [x, y] : null; })()`);
    const box = await inWindow(`(() => { const r = ${POPUP}.getBoundingClientRect(); return [r.left, r.top]; })()`);
    spot = at && [Math.round(box[0] + at[0]), Math.round(box[1] + at[1])];
    if (spot && String(spot) === String(before)) break;
    before = spot;
  }
  if (!spot) throw new Error(selector + ' is not on show');
  await marionette('WebDriver:PerformActions', { actions: mouse(...spot) });
}
const mouse = (x, y) => [{ type: 'pointer', id: 'mouse', actions: [
  { type: 'pointerMove', x, y }, { type: 'pointerDown', button: 0 }, { type: 'pointerUp', button: 0 }] }];
const clipboard = () => inWindow(`(() => {
  const get = (flavor) => {
    const t = Cc['@mozilla.org/widget/transferable;1'].createInstance(Ci.nsITransferable);
    t.init(null);
    t.addDataFlavor(flavor);
    Services.clipboard.getData(t, Ci.nsIClipboard.kGlobalClipboard);
    const out = {};
    try { t.getTransferData(flavor, out); } catch (e) { return ''; }
    return out.value.QueryInterface(Ci.nsISupportsString).data;
  };
  return { html: get('text/html'), text: get('text/plain') };
})()`);
async function downloaded(count) {
  let names = [];
  for (let i = 0; i < 100; i++, await sleep(50)) {
    names = fs.readdirSync(downloads).filter((f) => f.endsWith('.csv') && fs.statSync(path.join(downloads, f)).size);
    if (names.length === count && !fs.readdirSync(downloads).some((f) => f.endsWith('.part'))) break;
  }
  const newest = names.sort((a, b) => fs.statSync(path.join(downloads, a)).mtimeMs - fs.statSync(path.join(downloads, b)).mtimeMs).at(-1);
  return { name: newest || '', rows: newest ? fs.readFileSync(path.join(downloads, newest), 'utf8').trim().split(/\r?\n/) : [] };
}
// Firefox's permission question: waits for it, and presses a button.
async function answerPrompt(button) {
  const shown = await windowUntil(`PopupNotifications.panel.state === 'open' && !!PopupNotifications.panel.firstElementChild`);
  if (!shown) return '';
  await sleep(700); // Firefox ignores a press right after it asks
  return inWindow(`(() => { const n = PopupNotifications.panel.firstElementChild; const said = n.textContent + ' ' + (n.getAttribute('label') || ''); n.${button}.click(); return said.replace(/\\s+/g, ' '); })()`);
}

// --- the checks ---

async function tryIt() {
  await send('session.subscribe', { events: ['network.beforeRequestSent'] });
  await send('network.addIntercept', { phases: ['beforeRequestSent'],
    urlPatterns: ['www.courtlistener.com', 'scholar.google.com', 'www.law.cornell.edu'].map((hostname) => ({ type: 'pattern', protocol: 'https', hostname })) });
  helper = await open();
  await go(helper, LIST);
  const tab = await open();
  pages.set(MIRANDA, fixture('courtlistener-miranda.html'));

  await go(tab, MIRANDA);
  await openPopup();
  check('reads the case', [await value('caseName'), await value('citation'), await value('dateDecided')], ['Miranda v. Arizona', '384 U.S. 436', 'June 13, 1966']);
  check('no Google Sheets box', await inPopup(`document.getElementById('sheetBox').hidden`), true);
  const size = await inPopup(`[document.documentElement.scrollWidth <= popup.innerWidth, popup.innerHeight]`);
  check('the popup fits its window', size[0], true);
  await type('matter', 'Smith v. Jones');
  await type('section', 'Argument II.A');
  await click('#save');
  check('saves it', await popupUntil(`document.getElementById('status').textContent === 'Saved.'`), true);
  const full = await text('preview');
  await click('#copy');
  await popupUntil(`/opied|copy/.test(document.getElementById('status').textContent)`);
  check('copies the citation', [await text('status'), (await clipboard()).text], ['Copied.', full]);
  await click('#short summary');
  await click('.short-copy');
  await popupUntil(`/short form/.test(document.getElementById('status').textContent)`);
  const short = await clipboard();
  check('copies the short form, with the name in italics', [/<i>Miranda<\/i>, 384 U\.S\. at/.test(short.html), /^Miranda, 384 U\.S\. at/.test(short.text)], [true, true]);
  await click('#export');
  const one = await downloaded(1);
  check('exports the CSV from the popup', [/^sectionmark-\d{4}-\d\d-\d\d\.csv$/.test(one.name), one.rows.length, /Miranda v\. Arizona/.test(one.rows[1])], [true, 2, true]);
  await closePopup();

  // A passage selected on the page comes with it.
  const ALDER = 'https://www.courtlistener.com/opinion/1/alder-v-birch/';
  pages.set(ALDER, fixture('courtlistener-pages.html'));
  await go(tab, ALDER);
  await run(tab, `(() => { const node = [...document.getElementById('p2').childNodes].find((n) => /It binds/.test(n.data));
    getSelection().setBaseAndExtent(node, node.data.indexOf('It binds'), document.getElementById('439').nextSibling, 'courts below.'.length); })()`);
  await openPopup();
  check('matter and section are remembered', [await value('matter'), await value('section')], ['Smith v. Jones', 'Argument II.A']);
  check('a selected passage and its page', [await value('quote'), await value('pincite')], ['It binds the courts below.', '438-39']);
  await click('#save');
  await popupUntil(`document.getElementById('status').textContent === 'Saved.'`);
  await closePopup();

  for (const [url, file, want] of [
    ['https://scholar.google.com/scholar_case?case=1', 'scholar-brown.html', ['caseName', /Brown v\. Board/]],
    ['https://www.law.cornell.edu/uscode/text/42/1983', 'lii-section.html', ['codeSection', /^1983$/]],
  ]) {
    pages.set(url, fixture(file));
    await go(tab, url);
    await openPopup();
    check(`reads ${file}`, [want[1].test(await value(want[0])), await text('notice')], [true, '']);
    await closePopup();
  }
  await go(tab, 'about:license');
  await openPopup();
  check('a page Firefox keeps to itself: says so', await text('notice'), "This page can't be read. Type the details below.");
  await closePopup();

  // The full list, from the link in the popup.
  await go(tab, MIRANDA);
  await openPopup();
  await click('#openList');
  let list;
  for (let i = 0; i < 100 && !list; i++, await sleep(50)) list = (await send('browsingContext.getTree')).contexts.find((c) => c.url === LIST && c.context !== helper)?.context;
  check('the link opens the full list in a tab', !!list, true);
  if (!list) return;
  if (await popupIsOpen()) await closePopup();
  check('the list has both cases', await until(list, `document.querySelectorAll('#list > li[data-id]').length === 2`), true);
  const pressInList = async (selector) => {
    await run(list, `document.querySelector(${JSON.stringify(selector)}).scrollIntoView({ block: 'center' })`);
    const [x, y] = await run(list, `(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; })()`);
    await send('input.performActions', { context: list, actions: mouse(x, y) });
  };
  await pressInList('#copyList');
  await until(list, `/opied|copy/.test(document.getElementById('status').textContent)`);
  const all = await clipboard();
  check('copies the list with its formatting', [/<b>Argument II\.A<\/b>/.test(all.html), /<i>Miranda v\. Arizona<\/i>, 384 U\.S\. 436/.test(all.html), /<i>Alder v\. Birch<\/i>/.test(all.html), all.text.includes('<')], [true, true, true, false]);
  await pressInList('#export');
  const two = await downloaded(2);
  check('exports the CSV from the list', [two.rows.length, two.rows.some((r) => /It binds the courts below\..*438-39/.test(r))], [3, true]);

  // Look up on CourtListener: Firefox's own question, refused and then allowed.
  await send('browsingContext.close', { context: list });
  const asks = [];
  onRequest = (request) => { if (request.url === API) asks.push({ method: request.method, auth: request.headers.find((h) => h.name.toLowerCase() === 'authorization')?.value.value }); };
  const granted = () => inWindow(`(async () => { const { ExtensionPermissions } = ChromeUtils.importESModule('resource://gre/modules/ExtensionPermissions.sys.mjs');
    const p = await ExtensionPermissions.get('${ID}'); return { origins: p.origins, data: p.data_collection }; })()`);
  const kept = () => inPopup(`popup.CitationLookup.token()`);
  const ask = async (button) => {
    if (!await inPopup(`document.getElementById('lookupSetup').open`)) await click('#lookupSetup summary');
    await type('lookupToken', TOKEN);
    await click('#lookupOn');
    const said = await answerPrompt(button);
    await sleep(500);
    const stayed = await popupIsOpen();
    if (!stayed) await openPopup();
    return { said, stayed };
  };
  await openPopup();
  const refused = await ask('secondaryButton');
  console.log(`  Firefox asked: ${refused.said}`);
  console.log(`  The popup ${refused.stayed ? 'stayed open' : 'closed'} while Firefox asked.`);
  check('refused: off, and the token is not kept', [await inPopup(`document.getElementById('lookupRow').hidden`), await kept(), (await granted()).origins], [true, '', []]);
  await ask('button');
  check('allowed: on, with both permissions', [await popupUntil(`!document.getElementById('lookupRow').hidden`), await kept(), await granted()],
    [true, TOKEN, { origins: ['https://www.courtlistener.com/*'], data: ['authenticationInfo', 'websiteContent'] }]);
  check('turning it on sends nothing', asks.length, 0);
  pages.set(API, JSON.stringify([{ status: 200, clusters: [{ case_name: 'Miranda v. Arizona', date_filed: '1966-06-13', absolute_url: '/opinion/107252/miranda-v-arizona/' }] }]));
  // BiDi can't answer for a request the popup makes, so the popup's goes out
  // through the extension's other page. That page has the same access to the site.
  await inPopup(`(popup.fetch = (url, options) => fetch(url, options), true)`);
  await click('#lookup');
  await popupUntil(`/lists|Couldn't|problem/.test(document.getElementById('lookupResult').textContent)`);
  check('looks the citation up', await text('lookupResult'), 'CourtListener lists 384 U.S. 436 as Miranda v. Arizona (1966)');
  check('one request, with the token', asks.filter((a) => a.method === 'POST'), [{ method: 'POST', auth: 'Token ' + TOKEN }]);
  await click('#lookupOff');
  await popupUntil(`document.getElementById('lookupRow').hidden`);
  check('turned off: token and permissions gone', [await kept(), await granted()], ['', { origins: [], data: [] }]);
  await closePopup();
}

try {
  console.log(`Firefox ${capabilities.browserVersion}, ${path.basename(PACKAGE)}`);
  const { extension } = await send('webExtension.install', { extensionData: { type: 'archivePath', path: PACKAGE } });
  check('installs, with the ID in the manifest', extension, ID);
  await tryIt();
} catch (e) {
  failed++;
  console.log('  FAIL  ' + e.message);
} finally {
  await close();
}
console.log(failed ? `${failed} failed.` : 'All checks passed.');
process.exit(failed ? 1 : 0);
