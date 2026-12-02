// Sheets code against a fake chrome and a fake Google. This checks the
// requests the code would send; it does not talk to Google.
const test = require('node:test');
const assert = require('node:assert');
const format = require('../extension/src/format.js');
const sheets = require('../extension/src/sheets.js');

function setup({ clientId = sheets.PLACEHOLDER, responses = [] } = {}) {
  const store = {};
  const calls = [];
  const removed = [];
  const chrome = {
    runtime: { getManifest: () => ({ oauth2: { client_id: clientId } }) },
    storage: { local: {
      get: async (keys) => Object.fromEntries(keys.filter((k) => k in store).map((k) => [k, store[k]])),
      set: async (obj) => Object.assign(store, JSON.parse(JSON.stringify(obj))),
    } },
    identity: {
      getAuthToken: async () => ({ token: 'tok' + (removed.length) }),
      removeCachedAuthToken: async ({ token }) => { removed.push(token); },
    },
  };
  const fetch = async (url, opts) => {
    calls.push({ url, method: opts.method, auth: opts.headers && opts.headers.Authorization,
      body: opts.body ? JSON.parse(opts.body) : null });
    const r = responses.shift() || { status: 200, json: {} };
    return { status: r.status, ok: r.status >= 200 && r.status < 300, json: async () => r.json };
  };
  globalThis.__citationSheetsEnv = { chrome, fetch, format };
  sheets._reset();
  return { store, calls, removed };
}

test('placeholder client ID means Sheets is off', () => {
  setup();
  assert.strictEqual(sheets.isConfigured(), false);
  setup({ clientId: '1234-abc.apps.googleusercontent.com' });
  assert.strictEqual(sheets.isConfigured(), true);
});

test('connect creates one sheet with the README headers', async () => {
  const { calls, store } = setup({ responses: [{ status: 200, json: { spreadsheetId: 'S1', spreadsheetUrl: 'https://docs.google.com/spreadsheets/d/S1/edit' } }] });
  await sheets.connect();
  assert.strictEqual(calls.length, 1);
  assert.strictEqual(calls[0].url, 'https://sheets.googleapis.com/v4/spreadsheets');
  assert.strictEqual(calls[0].body.properties.title, 'Citation Capture');
  const headerCells = calls[0].body.sheets[0].data[0].rowData[0].values.map((v) => v.userEnteredValue.stringValue);
  assert.deepStrictEqual(headerCells, format.HEADERS);
  assert.strictEqual(sheets.isConnected(), true);
  assert.strictEqual(store.sheet.sheetId, 'S1');
});

test('appendRows posts RAW rows to Citations!A:I (one column per header)', async () => {
  const { calls } = setup({ responses: [{ status: 200, json: { spreadsheetId: 'S1' } }, { status: 200, json: {} }] });
  await sheets.connect();
  await sheets.appendRows([['a', 'b']], false);
  const u = calls[1].url;
  assert.ok(u.startsWith('https://sheets.googleapis.com/v4/spreadsheets/S1/values/Citations!A%3AI:append'), u);
  assert.ok(u.includes('valueInputOption=RAW'));
  assert.deepStrictEqual(calls[1].body, { values: [['a', 'b']] });
  assert.strictEqual(calls[1].auth, 'Bearer tok0');
});

test('a stale token is dropped and the call retried once', async () => {
  const { calls, removed } = setup({ responses: [{ status: 200, json: { spreadsheetId: 'S1' } }, { status: 401 }, { status: 200 }] });
  await sheets.connect();
  await sheets.appendRows([['x']], false);
  assert.deepStrictEqual(removed, ['tok0']);
  assert.strictEqual(calls.length, 3);
  assert.strictEqual(calls[2].auth, 'Bearer tok1');
});

test('a deleted sheet is made again', async () => {
  const { calls, store } = setup({ responses: [
    { status: 200, json: { spreadsheetId: 'OLD' } }, { status: 404 },
    { status: 200, json: { spreadsheetId: 'NEW' } }, { status: 200 }] });
  await sheets.connect();
  await sheets.appendRows([['x']], false);
  assert.strictEqual(store.sheet.sheetId, 'NEW');
  assert.ok(calls[3].url.includes('/NEW/values/'));
});

test('a failed append throws so the popup keeps the row as unsent', async () => {
  setup({ responses: [{ status: 200, json: { spreadsheetId: 'S1' } }, { status: 500 }] });
  await sheets.connect();
  await assert.rejects(sheets.appendRows([['x']], false));
});

test('sign out revokes the token and keeps the sheet ID', async () => {
  const { calls, store } = setup({ responses: [{ status: 200, json: { spreadsheetId: 'S1' } }, { status: 200 }] });
  await sheets.connect();
  await sheets.disconnect();
  assert.ok(calls[1].url.startsWith('https://oauth2.googleapis.com/revoke?token='));
  assert.strictEqual(sheets.isConnected(), false);
  assert.strictEqual(store.sheet.sheetId, 'S1');
});
