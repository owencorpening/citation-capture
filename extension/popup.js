// Sectionmark popup.
(function () {
  'use strict';
  const F = window.CitationFormat;
  const S = window.CitationSheets; // undefined until the Sheets code is present
  const Saved = window.SavedCaptures;
  const Lookup = window.CitationLookup;
  const short = window.CitationShortForm.panel(async (s) => setStatus(await Saved.putShort(s)));
  const { MAX_KEPT, stamp } = Saved;
  const SHOWN = 20;

  const $ = (id) => document.getElementById(id);
  const fields = ['caseName', 'citation', 'regionalCitation', 'docketNumber', 'court', 'dateDecided', 'quote', 'pincite'];
  let captures = [];
  let pageUrl = '';
  let clearArmed = false;
  let selected = null; // { selection, allCitations } read from the page
  let pinciteTyped = false;

  function setStatus(msg) { $('status').textContent = msg || ''; }

  function notice(msg) {
    $('notice').textContent = msg || '';
    $('notice').hidden = !msg;
  }

  function currentDraft() {
    const d = {};
    fields.forEach((f) => { d[f] = $(f).value.trim(); });
    d.docketNumber = F.normalizeDocket(d.docketNumber);
    d.quote = F.squish(d.quote);
    d.pincite = F.normalizePincite(d.pincite);
    return d;
  }

  function updatePreview() {
    const d = currentDraft();
    const missing = F.missingParts(d);
    $('preview').textContent = F.bluebook(d);
    $('previewLabel').textContent = missing.length ? 'Incomplete draft' : 'Bluebook-style (check before you file)';
    $('missing').textContent = missing.length ? 'With no reporter citation, this still needs: ' + needs(missing) + '.' : '';
    $('missing').hidden = !missing.length;
    short.update(d);
  }

  function needs(missing) {
    return missing.join(', ').replace('full date', 'full date (like Oct. 30, 2013)');
  }

  // Shown when the page's court has no abbreviation rule; gone once you edit it.
  function courtCheck(show) {
    $('courtCheck').textContent = show ? 'Check the court: Sectionmark has no abbreviation for this one.' : '';
    $('courtCheck').hidden = !show;
  }

  function pinciteNote(msg) {
    $('pinciteNote').textContent = msg || '';
    $('pinciteNote').hidden = !msg;
  }

  // The page number belongs to one reporter, so it is worked out again when the
  // citation changes. A page you typed is yours: it stays, with a reminder.
  function fillPincite() {
    if (pinciteTyped) {
      if ($('pincite').value.trim()) pinciteNote('You changed the citation. Check that the page is still right for it.');
      return;
    }
    if (!selected) return;
    const { pincite, note } = F.findPincite(selected.selection, currentDraft(), selected.allCitations);
    $('pincite').value = pincite;
    pinciteNote(note);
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
      const missing = F.missingParts(c);
      if (missing.length) {
        const m = document.createElement('div');
        m.className = 'unsent';
        m.textContent = 'Incomplete: no ' + missing.join(', no ');
        li.appendChild(m);
      }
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
      ? "Saving to Google Sheets is off. Captures stay in your browser, and Export CSV gives you all of them."
      : connected
        ? 'Saving to the "Sectionmark" sheet in your Google Drive. The extension can see only that sheet.'
        : 'Optional: keep a copy in a Google Sheet in your own Drive. The extension can see only the sheet it creates.';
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
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['src/scrapers.js', 'src/selection.js'] });
      const [res] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          const page = globalThis.CitationCaptureScrapers.scrapePage(document, location.href);
          try { page.selection = globalThis.CitationCaptureSelection.readSelection(document, page.source); } catch (e) { page.selection = null; }
          return page;
        },
      });
      const data = res && res.result;
      if (!data) throw new Error('no result');
      const citation = F.pickCitation(data.allCitations);
      $('caseName').value = data.caseName || '';
      $('citation').value = citation;
      $('regionalCitation').value = F.pickRegional(data.allCitations);
      $('court').value = F.courtAbbrev(data.court, citation);
      courtCheck(!!data.court && !F.courtKnown(data.court));
      $('docketNumber').value = F.normalizeDocket(data.docketNumber);
      $('dateDecided').value = data.dateDecided || '';
      if (data.selection) {
        selected = { selection: data.selection, allCitations: data.allCitations };
        $('quote').value = data.selection.quote;
        fillPincite();
      }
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
    await store(capture, null);
  }

  // Saves a capture. At the limit nothing is dropped until the user says so:
  // drop is null, or the id of the oldest capture they agreed to drop.
  let pending = null;
  async function store(capture, drop) {
    let over = null;
    captures = await Saved.change((list) => {
      over = list.slice(MAX_KEPT - 1);
      if (over.length && over[over.length - 1].id !== drop) return undefined;
      over = null;
      return [capture, ...list.slice(0, MAX_KEPT - 1)];
    });
    if (over) { askToDrop(capture, over); return; }
    closeFull();
    const missing = F.missingParts(capture);
    const gap = missing.length ? ' Still missing: ' + missing.join(', ') + '.' : '';
    setStatus('Saved.' + gap);
    if (sheetsOn()) {
      try {
        await S.appendRows([F.toRow(capture)], false);
        captures = await Saved.markSynced([capture.id]);
        setStatus('Saved, and added to your sheet.' + gap);
      } catch (e) {
        setStatus("Saved here. Couldn't reach your sheet, so use Send unsent rows later.");
      }
    }
    renderList();
  }

  function askToDrop(capture, over) {
    const oldest = over[over.length - 1];
    pending = { capture, drop: oldest.id };
    $('fullText').textContent = 'Not saved yet: your list is full (' + captures.length + ' captures). Saving this one drops ' +
      (over.length === 1 ? 'the oldest, ' : 'the ' + over.length + ' oldest, back to ') + (oldest.caseName || 'an unnamed case') + ' (' + oldest.timestamp +
      '). Export CSV first to keep a copy of everything, or delete captures you don\u2019t need in the full list.';
    $('full').hidden = false;
    setStatus('');
    $('fullExport').focus();
    renderList();
  }

  function closeFull() {
    pending = null;
    $('full').hidden = true;
  }

  // --- Look up on CourtListener. Shows the result and changes nothing else:
  // it isn't put in the boxes, the draft, the saved capture or the CSV. ---
  const el = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
  const described = (name, year) => (name || 'a case with no name') + (year ? ' (' + year + ')' : '');
  let lookups = 0; // a reply that arrives after a newer click or an edit is dropped

  async function renderLookup() {
    const on = await Lookup.isOn();
    $('lookupRow').hidden = !on;
    $('lookupSetup').hidden = on;
    $('lookupOff').hidden = !on;
    $('lookupText').textContent = on
      ? 'Look up is on. It sends the citation to CourtListener only when you click the button.'
      : 'Optional: look up a citation you typed on CourtListener. Off, so nothing is sent.';
    if (!on) clearLookup();
  }

  function clearLookup() {
    lookups++;
    $('lookupResult').hidden = true;
    $('lookupResult').textContent = '';
    $('lookup').disabled = false;
  }

  function showLookup(...parts) {
    $('lookupResult').replaceChildren(...parts);
    $('lookupResult').hidden = false;
  }

  async function onLookup() {
    clearLookup();
    const mine = lookups;
    const d = currentDraft();
    const typed = { name: d.caseName, year: F.yearOf(d.dateDecided) };
    $('lookup').disabled = true;
    showLookup(el('p', 'Looking it up\u2026'));
    const r = await Lookup.lookUp(d.citation || d.regionalCitation, await Lookup.token(), fetch.bind(window));
    if (mine !== lookups) return;
    $('lookup').disabled = false;
    if (r.kind === 'problem') { showLookup(el('p', r.message)); return; }
    if (r.kind === 'none') { showLookup(el('p', r.citation + ': Not found on CourtListener. It may still be a real case.')); return; }
    const parts = [];
    if (r.matches.length > 1) parts.push(el('p', 'CourtListener lists ' + r.matches.length + ' cases at ' + r.citation + ':'));
    r.matches.forEach((m) => {
      const p = el('p', r.matches.length > 1 ? '' : 'CourtListener lists ' + r.citation + ' as ');
      const a = el(m.url ? 'a' : 'span', described(m.name, m.year));
      if (m.url) Object.assign(a, { href: m.url, target: '_blank', rel: 'noopener noreferrer' });
      p.append(a);
      parts.push(p);
    });
    // Side by side when what you typed matches none of them.
    if (r.matches.every((m) => Lookup.differs(typed, m))) {
      const row = el('div', '');
      row.className = 'compare';
      const cell = (head, lines) => {
        const c = el('div', '');
        c.append(el('b', head), ...lines.map((t) => el('div', t)));
        return c;
      };
      row.append(cell('You typed', [described(typed.name, typed.year)]),
        cell('CourtListener lists', r.matches.map((m) => described(m.name, m.year))));
      parts.push(row);
    }
    showLookup(...parts);
  }

  async function onLookupOn() {
    const r = await Lookup.turnOn($('lookupToken').value);
    if (r.on) $('lookupToken').value = '';
    await renderLookup();
    $('lookupStatus').textContent = r.message;
    if (r.on) $('lookup').focus();
  }

  async function onLookupOff() {
    await Lookup.turnOff();
    await renderLookup();
    $('lookupStatus').textContent = 'Token removed. Look up is off.';
  }

  async function onCopy() {
    const text = $('preview').textContent;
    if (!text) { setStatus('Nothing to copy yet.'); return; }
    try {
      await navigator.clipboard.writeText(text);
      const missing = F.missingParts(currentDraft());
      setStatus(missing.length ? 'Copied an incomplete draft. Still missing: ' + missing.join(', ') + '.' : 'Copied.');
    } catch (e) {
      setStatus("Couldn't copy. Select the citation above and press Ctrl+C.");
    }
  }

  function onExport() {
    if (!captures.length) { setStatus('Nothing to export yet.'); return; }
    Saved.download(captures);
    setStatus('Exported ' + captures.length + ' rows.');
  }

  async function onClear() {
    if (!clearArmed) {
      clearArmed = true;
      $('clear').textContent = 'Click again to clear';
      setTimeout(() => { clearArmed = false; $('clear').textContent = 'Clear list'; }, 4000);
      return;
    }
    captures = await Saved.change(() => []);
    closeFull();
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
      captures = await Saved.markSynced(unsent.map((c) => c.id));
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
    $('pincite').addEventListener('input', () => { pinciteTyped = true; pinciteNote(''); });
    ['citation', 'regionalCitation'].forEach((id) => $(id).addEventListener('input', fillPincite));
    fields.forEach((f) => $(f).addEventListener('input', updatePreview));
    $('court').addEventListener('input', () => courtCheck(false));
    // A typed citation is tidied when you leave the box: "384 us 436" becomes "384 U.S. 436".
    ['citation', 'regionalCitation'].forEach((id) => $(id).addEventListener('blur', () => {
      const tidy = F.normalizeCitation($(id).value);
      if (tidy !== $(id).value.trim()) { $(id).value = tidy; updatePreview(); }
    }));
    $('docketNumber').addEventListener('blur', () => { $('docketNumber').value = F.normalizeDocket($('docketNumber').value); });
    $('pincite').addEventListener('blur', () => { $('pincite').value = F.normalizePincite($('pincite').value); });
    $('capture').addEventListener('submit', onSave);
    $('copy').addEventListener('click', onCopy);
    $('short').append(short.box);
    ['caseName', 'citation', 'regionalCitation', 'dateDecided'].forEach((id) => $(id).addEventListener('input', clearLookup));
    $('lookup').addEventListener('click', onLookup);
    $('lookupOn').addEventListener('click', onLookupOn);
    $('lookupOff').addEventListener('click', onLookupOff);
    $('lookupToken').addEventListener('keydown', (e) => { if (e.key === 'Enter') onLookupOn(); });
    $('export').addEventListener('click', onExport);
    $('clear').addEventListener('click', onClear);
    $('fullExport').addEventListener('click', onExport);
    $('fullSave').addEventListener('click', () => { if (pending) store(pending.capture, pending.drop); });
    $('fullCancel').addEventListener('click', () => { closeFull(); setStatus('Not saved.'); $('save').focus(); });
    Saved.onChange((list) => { captures = list; renderList(); });
    if (S) {
      await S.load();
      $('signIn').addEventListener('click', onSignIn);
      $('signOut').addEventListener('click', onSignOut);
      $('sendUnsent').addEventListener('click', onSendUnsent);
    } else {
      $('sheetBox').hidden = true;
    }
    renderList();
    await renderLookup();
    await readPage();
    updatePreview();
  }

  init();
})();
