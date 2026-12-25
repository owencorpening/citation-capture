// The CourtListener lookup, against a stand-in for its API. The replies follow
// the API page (read 2026-12-24); nothing here has run against the real one.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
globalThis.CitationFormat = require('../extension/src/format.js');
require('../extension/src/lookup.js');
const L = globalThis.CitationLookup;
const TOKEN = 'a1b2c3d4e5'.repeat(4);

const miranda = { case_name: 'Miranda v. Arizona', date_filed: '1966-06-13', absolute_url: '/opinion/107252/miranda-v-arizona/' };
const item = (status, clusters, more) => ({ citation: '384 U.S. 436', normalized_citations: ['384 U.S. 436'], start_index: 0, end_index: 12, status, error_message: '', clusters, ...more });
function fake(status, body) {
  const calls = [];
  const fn = async (...args) => { calls.push(args); return new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }); };
  fn.calls = calls;
  return fn;
}

test('the whole request: the citation and the token, to courtlistener.com, and nothing else', async () => {
  const f = fake(200, [item(200, [miranda])]);
  await L.lookUp('384 us 436, 444 (1966)', TOKEN, f);
  assert.equal(f.calls.length, 1);
  const [url, { signal, body, ...options }] = f.calls[0];
  assert.equal(url, 'https://www.courtlistener.com/api/rest/v4/citation-lookup/');
  assert.equal(body.toString(), 'text=384+U.S.+436');
  assert.ok(signal instanceof AbortSignal);
  assert.deepEqual(options, { method: 'POST', headers: { Authorization: 'Token ' + TOKEN }, credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer' });
});

test('only a volume, reporter and page is ever sent', async () => {
  for (const [typed, sent] of [
    ['384 U.S. 436', '384 U.S. 436'], ['  384  us  436 ', '384 U.S. 436'], ['551 P.2d 334, 340 (Cal. 1976) (Smith matter)', '551 P.2d 334'],
    ['12 F. Supp. 3d 45', '12 F. Supp. 3d 45'], ['2013 WL 5811261', '2013 WL 5811261'],
  ]) assert.equal(L.citationOnly(typed), sent, typed);
  const f = fake(200, []);
  for (const typed of ['', 'Miranda v. Arizona, 384 U.S. 436', 'Smith v. Jones', '12 Smith v. Jones 34', '12 Smith v Jones 34', 'https://x.test/384 U.S. 436', '42 U.S.C. § 1983', 'Argument II.A']) {
    assert.match((await L.lookUp(typed, TOKEN, f)).message, /Nothing was sent/, typed);
  }
  assert.match((await L.lookUp('384 U.S. 436', '', f)).message, /Look up is off\. Nothing was sent/);
  assert.equal(f.calls.length, 0);
});

test('one match, several, and none', async () => {
  const at = async (body) => L.lookUp('384 U.S. 436', TOKEN, fake(200, body));
  const m = { name: 'Miranda v. Arizona', year: '1966', url: 'https://www.courtlistener.com/opinion/107252/miranda-v-arizona/' };
  assert.deepEqual(await at([item(200, [miranda])]), { kind: 'found', citation: '384 U.S. 436', matches: [m] });
  const several = await at([item(300, [miranda, { case_name: 'Fell v. Parke', date_filed: '1842-01-01', absolute_url: '/opinion/2/' }, miranda])]);
  assert.deepEqual(several.matches.map((x) => x.name), ['Miranda v. Arizona', 'Fell v. Parke']);
  assert.deepEqual(await at([item(404, [], { error_message: "Citation not found: '384 U.S. 436'" })]), { kind: 'none', citation: '384 U.S. 436' });
  for (const other of [[], [item(400, [])]]) assert.match((await at(other)).message, /couldn't look up 384 U\.S\. 436/);
});

test('links go only to courtlistener.com', async () => {
  for (const bad of ['https://evil.test/x', '//evil.test/x', 'javascript:alert(1)', 'http://www.courtlistener.com/x', '', null, undefined]) {
    const r = await L.lookUp('384 U.S. 436', TOKEN, fake(200, [item(200, [{ ...miranda, absolute_url: bad }])]));
    assert.equal(r.matches[0].url, '', String(bad));
  }
});

test('each problem has its own message, says saving still works, and never shows the token', async () => {
  const at = async (f) => { const r = await L.lookUp('384 U.S. 436', TOKEN, f); assert.equal(r.kind, 'problem'); assert.ok(!r.message.includes(TOKEN)); assert.match(r.message, /You can still save this case\.$/); return r.message; };
  assert.match(await at(fake(401, { detail: 'Invalid token.' })), /didn't accept your token/);
  assert.match(await at(fake(403, {})), /didn't accept your token/);
  assert.match(await at(fake(429, { wait_until: '2026-12-24T15:30:00' })), /limit for now\. Try again after (3|15):30/);
  assert.match(await at(fake(429, 'busy')), /limit for now\. Try again later/);
  assert.match(await at(fake(502, '<html>')), /error 502/);
  for (const odd of ['<html>', '', { detail: 'x' }]) assert.match(await at(fake(200, odd)), /couldn't read CourtListener's reply/);
  assert.match(await at(async () => { throw new TypeError('Failed to fetch'); }), /Couldn't reach CourtListener/);
});

test('a reply that never comes is given up on', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const r = L.lookUp('384 U.S. 436', TOKEN, (_url, o) => new Promise((_ok, no) => o.signal.addEventListener('abort', () => no(o.signal.reason))));
  t.mock.timers.tick(L.TIMEOUT_MS);
  assert.match((await r).message, /didn't answer in time/);
});

test('what counts as a different name or year', () => {
  const m = { name: 'Brown v. Board of Education', year: '1954' };
  for (const same of [{ name: 'BROWN v. BOARD OF EDUCATION', year: '1954' }, { name: 'Brown v. Bd. of Educ.', year: '' }, { name: '', year: '' }]) assert.equal(L.differs(same, m), false, JSON.stringify(same));
  for (const other of [{ name: 'Miranda v. Arizona', year: '1954' }, { name: 'Brown v. Board of Education', year: '1955' }]) assert.equal(L.differs(other, m), true);
});

test('the lookup never claims a citation is good', () => {
  for (const f of ['src/lookup.js', 'popup.html', 'popup.js']) {
    assert.doesNotMatch(fs.readFileSync(path.join(__dirname, '..', 'extension', f), 'utf8'), /\b(verified|valid|correct)\b/i, f);
  }
});
