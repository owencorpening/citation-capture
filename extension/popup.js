// Sectionmark popup.
(function () {
  'use strict';
  const F = window.CitationFormat;
  const S = window.CitationSheets; // undefined until the Sheets code is present
  const MAX_KEPT = 500;
  const SHOWN = 20;

  const $ = (id) => document.getElementById(id);
  const fields = ['caseName', 'citation', 'regionalCitation', 'court', 'dateDecided'];
  let captures = [];
  let pageUrl = '';
  let clearArmed = false;

  function setStatus(msg) { $('status').textContent = msg || ''; }

  function notice(msg) {
    $('notice').textContent = msg || '';
    $('notice').hidden = !msg;
  }

  function currentDraft() {
    const d = {};
    fields.forEach((f) => { d[f] = $(f).value.trim(); });
    return d;
  }

  function updatePreview() { $('preview').textContent = F.bluebook(currentDraft()); }

  function stamp(date) {
    const p = (n) => String(n).padStart(2, '0');
    return date.getFullYear() + '-' + p(date.getMonth() + 1) + '-' + p(date.getDate()) + ' ' + p(date.getHours()) + ':' + p(date.getMinutes());
  }

  function sheetsOn() { return !!(S && S.isConfigured() && S.isConnected()); }

  function renderList() {
    const list = $('list');
    list.textContent = '';
    captures.slice(0, SHOWN).forEach((c) => {
      const li = document.createElement('li');
      li.textContent = F.bluebook(c);
      const meta = document.createElement('div');
      meta.className = 'meta';
      meta.textContent = [c.timestamp, F.matterLabel(c.matter, c.section)].filter(Boolean).join(' · ');
      li.appendChild(meta);
      if (sheetsOn() && !c.synced) {
        const u = document.createElement('div');
        u.className = 'unsent';
        u.textContent = 'Not in your sheet yet';
        li.appendChild(u);
      }
      list.appendChild(li);
    });
    $('count').textContent = captures.length ? '(' + captures.length + ')' : '';
    if (S) renderSheet();
  }

  function renderSheet() {
    const configured = S && S.isConfigured();
    const connected = configured && S.isConnected();
    const unsent = captures.filter((c) => !c.synced).length;
    $('signIn').hidden = !configured || connected;
    $('signOut').hidden = !connected;
    $('openSheet').hidden = !connected || !S.sheetUrl();
    if (connected && S.sheetUrl()) $('openSheet').href = S.sheetUrl();
    $('sendUnsent').hidden = !connected || unsent === 0;
    $('sheetText').textContent = !configured
      ? "Saving to Google Sheets isn't set up in this build yet. Captures stay in your browser and in Export CSV."
      : connected
        ? 'Saving to the "Sectionmark" sheet in your Google Drive. The extension can see only that sheet.'
        : 'Optional: keep a copy in a Google Sheet in your own Drive. The extension can see only the sheet it creates.';
  }

  async function saveStorage() {
    await chrome.storage.local.set({ captures: captures.slice(0, MAX_KEPT) });
  }

  async function readPage() {
    let tab;
    try {
      [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    } catch (e) { tab = null; }
    pageUrl = (tab && tab.url) || '';
    if (!tab || !/^https?:/.test(pageUrl)) {
      notice("This page can't be read. Type the case details below.");
      return;
    }
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['src/scrapers.js'] });
      const [res] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => globalThis.CitationCaptureScrapers.scrapePage(document, location.href),
      });
      const data = res && res.result;
      if (!data) throw new Error('no result');
      const citation = F.pickCitation(data.allCitations);
      $('caseName').value = data.caseName || '';
      $('citation').value = citation;
      $('regionalCitation').value = F.pickRegional(data.allCitations);
      $('court').value = F.courtAbbrev(data.court, citation);
      $('dateDecided').value = data.dateDecided || '';
      if (data.manual) {
        notice('Type the citation from the page. Case name and link are filled in.');
        $('citation').focus();
      } else {
        $('caseName').focus();
      }
    } catch (e) {
      notice("This page can't be read. Type the case details below.");
    }
  }

  async function onSave(ev) {
    ev.preventDefault();
    const d = currentDraft();
    if (!d.caseName) { setStatus('Add a case name first.'); $('caseName').focus(); return; }
    const capture = Object.assign(d, {
      id: Date.now() + '-' + Math.random().toString(36).slice(2, 8),
      timestamp: stamp(new Date()),
      matter: $('matter').value.trim(),
      section: $('section').value.trim(),
      url: pageUrl,
      synced: false,
    });
    captures.unshift(capture);
    await saveStorage();
    setStatus(d.citation ? 'Saved.' : 'Saved without a citation. You can add it in the exported CSV.');
    if (sheetsOn()) {
      try {
        await S.appendRows([F.toRow(capture)], false);
        capture.synced = true;
        await saveStorage();
        setStatus('Saved, and added to your sheet.');
      } catch (e) {
        setStatus("Saved here. Couldn't reach your sheet, so use Send unsent rows later.");
      }
    }
    renderList();
  }

  async function onCopy() {
    const text = $('preview').textContent;
    if (!text) { setStatus('Nothing to copy yet.'); return; }
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Copied.');
    } catch (e) {
      setStatus("Couldn't copy. Select the citation above and press Ctrl+C.");
    }
  }

  function onExport() {
    if (!captures.length) { setStatus('Nothing to export yet.'); return; }
    const blob = new Blob([F.toCsv(captures.slice().reverse())], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'sectionmark-' + stamp(new Date()).slice(0, 10) + '.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setStatus('Exported ' + captures.length + ' rows.');
  }

  async function onClear() {
    if (!clearArmed) {
      clearArmed = true;
      $('clear').textContent = 'Click again to clear';
      setTimeout(() => { clearArmed = false; $('clear').textContent = 'Clear list'; }, 4000);
      return;
    }
    captures = [];
    await saveStorage();
    clearArmed = false;
    $('clear').textContent = 'Clear list';
    setStatus(sheetsOn() ? 'List cleared. Your sheet is untouched.' : 'List cleared.');
    renderList();
  }

  async function onSignIn() {
    try {
      await S.connect();
      setStatus('Connected to your sheet.');
    } catch (e) {
      setStatus('Google sign-in did not finish.');
    }
    renderList();
  }

  async function onSignOut() {
    await S.disconnect();
    setStatus('Signed out. Your sheet stays in your Drive.');
    renderList();
  }

  async function onSendUnsent() {
    const unsent = captures.filter((c) => !c.synced).reverse();
    if (!unsent.length) return;
    try {
      await S.appendRows(unsent.map(F.toRow), false);
      unsent.forEach((c) => { c.synced = true; });
      await saveStorage();
      setStatus('Sent ' + unsent.length + ' rows to your sheet.');
    } catch (e) {
      setStatus("Couldn't reach your sheet. Try again later.");
    }
    renderList();
  }

  async function init() {
    const stored = await chrome.storage.local.get(['captures', 'matter', 'section']);
    captures = stored.captures || [];
    $('matter').value = stored.matter || '';
    $('section').value = stored.section || '';
    $('matter').addEventListener('input', () => chrome.storage.local.set({ matter: $('matter').value }));
    $('section').addEventListener('input', () => chrome.storage.local.set({ section: $('section').value }));
    fields.forEach((f) => $(f).addEventListener('input', updatePreview));
    // A typed citation is tidied when you leave the box: "384 us 436" becomes "384 U.S. 436".
    ['citation', 'regionalCitation'].forEach((id) => $(id).addEventListener('blur', () => {
      const tidy = F.normalizeCitation($(id).value);
      if (tidy !== $(id).value.trim()) { $(id).value = tidy; updatePreview(); }
    }));
    $('capture').addEventListener('submit', onSave);
    $('copy').addEventListener('click', onCopy);
    $('export').addEventListener('click', onExport);
    $('clear').addEventListener('click', onClear);
    if (S) {
      await S.load();
      $('signIn').addEventListener('click', onSignIn);
      $('signOut').addEventListener('click', onSignOut);
      $('sendUnsent').addEventListener('click', onSendUnsent);
    } else {
      $('sheetBox').hidden = true;
    }
    renderList();
    await readPage();
    updatePreview();
  }

  init();
})();
