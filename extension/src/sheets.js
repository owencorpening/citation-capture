// Citation Capture: optional copy to a Google Sheet in the user's own Drive.
// Uses chrome.identity with the drive.file scope only, so the extension can
// see only the sheet it creates. No server: the popup talks to Google directly.
// Until a real OAuth client ID replaces the placeholder in manifest.json,
// isConfigured() is false and the popup hides the sign-in button.
(function (root) {
  'use strict';

  const PLACEHOLDER = 'YOUR_CLIENT_ID.apps.googleusercontent.com';
  const API = 'https://sheets.googleapis.com/v4/spreadsheets';
  const SHEET_TITLE = 'Citation Capture';
  const TAB = 'Citations';

  function deps() {
    const env = root.__citationSheetsEnv || {};
    return {
      chrome: env.chrome || root.chrome,
      fetch: env.fetch || (root.fetch && root.fetch.bind(root)),
      format: env.format || root.CitationFormat,
    };
  }

  let state = { connected: false, sheetId: '', sheetUrl: '' };

  function clientId() {
    const m = deps().chrome.runtime.getManifest();
    return (m.oauth2 && m.oauth2.client_id) || '';
  }

  function isConfigured() {
    const id = clientId();
    return !!id && id !== PLACEHOLDER && /\.apps\.googleusercontent\.com$/.test(id);
  }

  function isConnected() { return !!state.connected; }
  function sheetUrl() { return state.sheetUrl || ''; }

  async function load() {
    const s = await deps().chrome.storage.local.get(['sheet']);
    if (s && s.sheet) state = Object.assign({ connected: false, sheetId: '', sheetUrl: '' }, s.sheet);
  }

  async function persist() { await deps().chrome.storage.local.set({ sheet: state }); }

  // Chrome resolves getAuthToken to { token } (newer) or a bare string (older).
  async function getToken(interactive) {
    const r = await deps().chrome.identity.getAuthToken({ interactive: !!interactive });
    const token = typeof r === 'string' ? r : r && r.token;
    if (!token) throw new Error('No Google token');
    return token;
  }

  // One retry after dropping a stale token (Google answers 401).
  async function call(method, url, body, interactive) {
    const { chrome, fetch } = deps();
    for (let attempt = 0; attempt < 2; attempt++) {
      const token = await getToken(interactive);
      const res = await fetch(url, {
        method,
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (res.status === 401 && attempt === 0) {
        await chrome.identity.removeCachedAuthToken({ token });
        continue;
      }
      return res;
    }
    throw new Error('unreachable');
  }

  async function createSheet(interactive) {
    const headers = deps().format.HEADERS;
    const res = await call('POST', API, {
      properties: { title: SHEET_TITLE },
      sheets: [{
        properties: { title: TAB, gridProperties: { frozenRowCount: 1 } },
        data: [{ startRow: 0, startColumn: 0, rowData: [{
          values: headers.map((h) => ({ userEnteredValue: { stringValue: h } })),
        }] }],
      }],
    }, interactive);
    if (!res.ok) throw new Error('Could not create the sheet (' + res.status + ')');
    const json = await res.json();
    state.sheetId = json.spreadsheetId;
    state.sheetUrl = json.spreadsheetUrl || ('https://docs.google.com/spreadsheets/d/' + json.spreadsheetId + '/edit');
    await persist();
  }

  async function connect() {
    await getToken(true);
    if (!state.sheetId) await createSheet(true);
    state.connected = true;
    await persist();
  }

  async function disconnect() {
    const { chrome, fetch } = deps();
    try {
      const token = await getToken(false);
      try { await fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(token), { method: 'POST' }); } catch (e) { /* offline is fine */ }
      await chrome.identity.removeCachedAuthToken({ token });
    } catch (e) { /* no token cached */ }
    state.connected = false;
    await persist();
  }

  // rows: arrays in the README column order. RAW means Sheets stores text as
  // typed and never runs it as a formula.
  async function appendRows(rows, interactive) {
    if (!rows || !rows.length) return;
    if (!state.sheetId) await createSheet(interactive);
    const url = () => API + '/' + encodeURIComponent(state.sheetId) + '/values/' +
      encodeURIComponent(TAB + '!A:' + String.fromCharCode(64 + deps().format.HEADERS.length)) + ':append?valueInputOption=RAW&insertDataOption=INSERT_ROWS';
    let res = await call('POST', url(), { values: rows }, interactive);
    if (res.status === 404) {
      // The sheet was deleted from Drive: make a new one and try once more.
      state.sheetId = '';
      await createSheet(interactive);
      res = await call('POST', url(), { values: rows }, interactive);
    }
    if (!res.ok) throw new Error('Could not add rows (' + res.status + ')');
  }

  const api = { isConfigured, isConnected, sheetUrl, load, connect, disconnect, appendRows, PLACEHOLDER,
    _reset() { state = { connected: false, sheetId: '', sheetUrl: '' }; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CitationSheets = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
