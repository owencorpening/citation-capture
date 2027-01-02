// Sectionmark popup.
(function () {
  'use strict';
  const F = window.CitationFormat;
  const O = window.CitationOscola;
  const Canada = window.CitationCanada;
  const Australia = window.CitationAustralia;
  const States = window.CitationStates;
  const FedReg = window.CitationFedReg;
  const S = window.CitationSheets; // undefined until the Sheets code is present
  const Saved = window.SavedCaptures;
  const Lookup = window.CitationLookup;
  const { describe, warn, say, tie, keepFocus } = window.SectionmarkNotes;
  const short = window.CitationShortForm.panel(async (s) => setStatus(await Saved.putShort(s)));
  const { MAX_KEPT, stamp } = Saved;
  const SHOWN = 20;

  const $ = (id) => document.getElementById(id);
  const FIELDS = {
    case: ['caseName', 'citation', 'regionalCitation', 'docketNumber', 'court', 'dateDecided', 'quote', 'pincite'],
    statute: ['uscTitle', 'codeSection', 'sectionName', 'codeYear', 'quote'],
    statelaw: ['state', 'codeSubject', 'codeSection', 'sectionName', 'codePublisher', 'codeYear', 'quote'],
    fedreg: ['regName', 'regVolume', 'regPage', 'regKind', 'regDate', 'regCfr', 'quote'],
    ukcase: ['caseName', 'neutralCitation', 'lawReport', 'ukCourt', 'ukDate', 'pinpoint', 'quote'],
    uklaw: ['lawTitle', 'lawYear', 'lawNumber', 'lawPart', 'quote'],
    eucase: ['caseName', 'euNumber', 'ecli', 'euStage', 'euDate', 'euReport', 'euPinpoint', 'quote'],
    eulaw: ['euLawName', 'euOj', 'euLawPart', 'euShort', 'quote'],
    cacase: ['caseName', 'caNeutral', 'caPara', 'caForm', 'quote'],
    aucase: ['caseName', 'auNeutral', 'auReport', 'auPin', 'auForm', 'quote'],
  };
  FIELDS.regulation = FIELDS.statute; // the same boxes, for the other code
  const EXAMPLES = { statute: ['42', '1983(a)(1), or §§ 1981, 1983'], regulation: ['29', '1604.11(a), or pt. 1604'] };
  const ALL = [...new Set(Object.values(FIELDS).flat())];
  const UK_TIDY = { neutralCitation: O.neutralCitation, lawReport: O.lawReport, ukCourt: O.court, ukDate: O.date,
    lawTitle: O.lawTitle, lawYear: O.lawYear, lawNumber: O.lawNumber,
    euNumber: O.euNumber, ecli: O.ecli, euStage: O.euStage, euReport: O.lawReport, euDate: O.date,
    euLawName: (s) => O.euLawName(s), euOj: O.euOj, euShort: O.euShort, caNeutral: Canada.neutralCitation,
    auNeutral: Australia.neutralCitation, auReport: Australia.lawReport };
  const EU_PASTE = ['caseName', 'citation', 'neutralCitation', 'lawReport', 'euNumber', 'ecli', 'euReport']; // boxes that take a whole EU or Strasbourg citation
  const EULAW_PASTE = ['caseName', 'citation', 'neutralCitation', 'lawReport', 'lawTitle', 'euNumber', 'euLawName', 'euOj']; // boxes that take whole EU legislation
  const REG_PASTE = ['regName', 'regVolume', 'regPage']; // boxes that take a whole Federal Register citation
  const fitState = States.fit($, document); // the boxes for the state chosen
  let type = 'case';
  const typeNotice = { case: '', statute: 'Type the title and section.', regulation: 'Type the title and section, or the part.',
    statelaw: 'Choose the state and type the section.',
    fedreg: 'Type the name, volume, page and date, or paste the citation.',
    ukcase: 'Type the case\u2019s details. Check the name first: it may be the title of this page.',
    uklaw: 'Type the title and year of the Act or statutory instrument.',
    eucase: 'Type or paste the citation. Check the name first: it may be the title of this page.',
    eulaw: 'Type or paste the citation.',
    cacase: 'Type the case\u2019s details. Check the name first: it may be the title of this page.',
    aucase: 'Type the case\u2019s details. Check the name first: it may be the title of this page.' }; // shown while that type is chosen
  let captures = [];
  let pageUrl = '';
  let clearArmed = false;
  let selected = null; // { selection, allCitations } read from the page
  let pinciteTyped = false;

  const setStatus = (msg, box) => say($('status'), msg, box);

  function notice(msg) {
    warn($('notice'), msg);
  }

  // Shows the boxes for this type. What was typed in the others stays there, but isn't saved.
  function setType(next) {
    type = next;
    document.querySelectorAll('[name=type]').forEach((r) => { r.checked = r.value === type; });
    document.querySelectorAll('[data-for]').forEach((e) => { e.hidden = !e.dataset.for.split(' ').includes(type); });
    if (EXAMPLES[type]) [$('uscTitle').placeholder, $('codeSection').placeholder] = EXAMPLES[type];
    if (type === 'statelaw') fitState();
    notice(typeNotice[type]);
    if (type === 'case' && pinciteTyped) pinciteNote('');
    else fillPincite();
    updatePreview();
  }

  function moveTo(next) {
    setType(next);
    notice('Moved to ' + { statute: 'Statute, because that is a U.S. Code citation.', regulation: 'Regulation, because that is a C.F.R. citation.',
      fedreg: 'Federal Register, because that is a citation to it.',
      statelaw: 'State statute, because that is a state code citation.', eucase: 'EU or Strasbourg case, because that is a citation of one.', eulaw: 'EU legislation, because that is a citation of it.' }[next]);
    // The box you were in is hidden now, and so may be the one Tab was going to.
    setTimeout(() => keepFocus($({ eucase: 'euNumber', eulaw: 'euLawName', fedreg: 'regName' }[next] || 'codeSection')));
  }

  // A statute or regulation pasted in the box of another type moves to its own.
  function movePasted(id) {
    const mine = type === 'case' ? ['citation', 'regionalCitation', 'caseName'] : type === 'fedreg' ? REG_PASTE : F.isCode({ type }) ? ['codeSection'] : [];
    if (!mine.includes(id)) return false;
    const text = $(id).value;
    const reg = FedReg.parse(text);
    if (id === 'caseName' && !reg) return false;
    const state = !reg && States.parse(text);
    const code = reg ? { type: 'fedreg', ...reg } : state ? States.tidy({ type: 'statelaw', ...state }) : F.tidyCode({ type: 'case', codeSection: text });
    if (code.type === 'case' || code.type === type) return false;
    if (type === 'case' || type === 'fedreg' || reg) $(id).value = ''; // a box the new type doesn't use
    FIELDS[code.type].forEach((f) => { if (f in code) $(f).value = code[f]; });
    moveTo(code.type);
    return true;
  }

  // A whole EU or Strasbourg citation pasted in a case's box fills in its own boxes.
  function pastedEu(id) {
    if (!['case', 'ukcase', 'eucase'].includes(type)) return false;
    const eu = O.readEuCase($(id).value, type === 'eucase');
    if (!eu) return false;
    if (!(id in eu)) $(id).value = '';
    Object.entries(eu).forEach(([f, v]) => { $(f).value = v; });
    if (type === 'eucase') updatePreview();
    else moveTo('eucase');
    return true;
  }

  // Whole EU legislation pasted in an OSCOLA box, or a case's, does the same.
  function pastedEuLaw(id) {
    if (!['case', 'ukcase', 'uklaw', 'eucase', 'eulaw'].includes(type)) return false;
    const law = O.readEuLaw($(id).value);
    if (!law) return false;
    if (!(id in law)) $(id).value = '';
    Object.entries(law).forEach(([f, v]) => { $(f).value = v; });
    if (type === 'eulaw') updatePreview();
    else moveTo('eulaw');
    return true;
  }

  function currentDraft() {
    const d = { type };
    FIELDS[type].forEach((f) => { d[f] = F.clean($(f).value).trim(); });
    if (F.styleOf(d)) {
      FIELDS[type].forEach((f) => { if (UK_TIDY[f]) d[f] = UK_TIDY[f](d[f]); });
      return Object.assign(d, { quote: F.squish(d.quote) });
    }
    if (type !== 'case') return Object.assign(d, F.tidyCode(d), { quote: F.squish(d.quote) });
    d.docketNumber = F.normalizeDocket(d.docketNumber);
    d.quote = F.squish(d.quote);
    d.pincite = F.normalizePincite(d.pincite);
    return d;
  }

  function updatePreview() {
    const d = currentDraft();
    const missing = F.missingParts(d);
    if (F.styleOf(d)) $('preview').replaceChildren(...Saved.citationNodes(d));
    else $('preview').textContent = F.bluebook(d);
    $('previewLabel').textContent = missing.length ? 'Incomplete draft' : F.styleOf(d) ? F.styleOf(d).label(d) : 'Bluebook-style (check before you file)';
    $('missing').textContent = missing.length ? (type === 'case' ? 'With no reporter citation, this' : 'This') + ' still needs: ' + needs(missing) + '.' : '';
    $('missing').hidden = !missing.length;
    const odd = $(F.styleOf(d) ? 'ukCheck' : 'codeCheck');
    tie(d, Object.fromEntries(ALL.map((f) => [f, $(f)])), { missing: $('missing'), odd, others: [$('ukCheck'), $('codeCheck')].filter((n) => n !== odd) });
    if (type === 'case' || type === 'eulaw') short.update(d);
    if (type === 'case') return;
    if (F.styleOf(d)) {
      warn($('ukCheck'), F.styleOf(d).check(d));
    } else {
      yearCheck(d);
      warn($('codeCheck'), F.codeCheck(d));
      warn($('appendixNote'), F.appendixNote(d));
      if (type === 'statelaw') $('stateNote').textContent = States.note($('state').value);
    }
  }

  // LII gives a section that is gone a name like "Omitted" or "Transferred".
  function yearCheck({ sectionName, codeYear }) {
    const gone = !codeYear && /^\[?(Repealed|Omitted|Transferred|Renumbered|Reserved|Removed)\b/i.test(sectionName);
    warn($('yearCheck'), gone ? 'This section is listed as \u201c' + sectionName + '\u201d. Check whether it is still in force. If it isn\u2019t, add the year.' : '');
  }

  function needs(missing) {
    return missing.join(', ').replace('full date', 'full date (like Oct. 30, 2013)').replace(/^court$/, type === 'ukcase' ? 'court (like HL or CA)' : 'court');
  }

  // Shown when the page's court has no abbreviation rule; gone once you edit it.
  function courtCheck(show) {
    $('courtCheck').textContent = show ? 'Check the court: Sectionmark has no abbreviation for this one.' : '';
    $('courtCheck').hidden = !show;
  }

  function pinciteNote(msg) {
    warn($('pinciteNote'), msg);
    describe($('pincite'), $('pinciteNote'), msg && type === 'case');
    describe($('quote'), $('pinciteNote'), msg && type !== 'case');
  }

  // The page number belongs to one reporter, so it is worked out again when the
  // citation changes. A page you typed is yours: it stays, with a reminder.
  function fillPincite() {
    if (type !== 'case') { // no page, but say why a quote is missing
      const long = selected && selected.selection.where === 'long' && !$('quote').value;
      const notes = selected && selected.selection.notes && $('quote').value;
      pinciteNote(long ? 'Your selection is too long to keep as a quote, so the quote is blank.' : notes ? 'Footnote numbers were taken out of the quote.' : '');
      return;
    }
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
      if (F.styleOf(c)) li.append(...Saved.citationNodes(c));
      else li.textContent = F.bluebook(c) + (F.isCode(c) && c.sectionName ? ' ' + c.sectionName : '');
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

  // The same, with every text in it cleaned.
  const cleanAll = (v) => (typeof v === 'string' ? F.clean(v) : Array.isArray(v) ? v.map(cleanAll)
    : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, cleanAll(x)])) : v);

  async function readPage() {
    let tab;
    try {
      [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    } catch (e) { tab = null; }
    pageUrl = (tab && tab.url) || '';
    if (!tab || !/^https?:/.test(pageUrl)) {
      notice(typeNotice.case = "This page can't be read. Type the details below.");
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
      const data = cleanAll(res && res.result);
      if (!data) throw new Error('no result');
      if (F.isCode(data)) {
        ['uscTitle', 'codeSection', 'sectionName'].forEach((f) => { $(f).value = data[f] || ''; });
        if (data.selection) {
          selected = { selection: data.selection, allCitations: [] };
          $('quote').value = data.selection.quote;
        }
        typeNotice[data.type] = data.manual ? 'No section was found on this page. ' + typeNotice[data.type] : '';
        setType(data.type);
        $(data.uscTitle ? 'codeSection' : 'uscTitle').focus();
        return;
      }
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
        notice(typeNotice.case = 'Type the citation from the page. Case name and link are filled in.');
        $('citation').focus();
      } else {
        $('caseName').focus();
      }
    } catch (e) {
      notice(typeNotice.case = "This page can't be read. Type the details below.");
    }
  }

  async function onSave(ev) {
    ev.preventDefault();
    movePasted(document.activeElement.id); // Enter saves without leaving the box
    const d = currentDraft();
    if (F.isStateLaw(d) && !d.state) return setStatus('Choose a state first.', $('state'));
    if (F.isFedReg(d) && !d.regPage) return setStatus('Add a page number first.', $('regPage'));
    if (F.isCode(d) && !F.isFedReg(d) && !d.codeSection) return setStatus('Add a section number first.', $('codeSection'));
    if (F.isUkLaw(d) && !d.lawTitle) return setStatus('Add a title first.', $('lawTitle'));
    if (F.isEuLaw(d) && !d.euLawName) return setStatus('Add a name first.', $('euLawName'));
    if (!F.isCode(d) && !F.isUkLaw(d) && !F.isEuLaw(d) && !d.caseName) return setStatus('Add a case name first.', $('caseName'));
    const capture = Object.assign(d, {
      id: Date.now() + '-' + Math.random().toString(36).slice(2, 8),
      timestamp: stamp(new Date()),
      matter: F.clean($('matter').value).trim(),
      section: F.clean($('section').value).trim(),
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
    try {
      captures = await Saved.change((list) => {
        over = list.slice(MAX_KEPT - 1);
        if (over.length && over[over.length - 1].id !== drop) return undefined;
        over = null;
        return [capture, ...list.slice(0, MAX_KEPT - 1)];
      });
    } catch (e) { return setStatus('Not saved: ' + Saved.whyNot(e)); }
    if (over) { askToDrop(capture, over); return; }
    closeFull();
    keepFocus($('save'));
    const missing = F.missingParts(capture);
    const gap = missing.length ? ' Still missing: ' + missing.join(', ') + '.' : '';
    setStatus('Saved.' + (sheetsOn() ? ' Adding it to your sheet\u2026' : gap));
    if (sheetsOn()) {
      try {
        await S.appendRows([F.toRow(capture)], false);
        captures = await Saved.markSynced([capture.id]);
        setStatus('Added to your sheet.' + gap); // "Saved" was said above
      } catch (e) {
        setStatus("It's in your list here. Couldn't reach your sheet, so use Send unsent rows later.");
      }
    }
    renderList();
  }

  function askToDrop(capture, over) {
    const oldest = over[over.length - 1];
    pending = { capture, drop: oldest.id };
    $('fullText').textContent = 'Not saved yet: your list is full (' + captures.length + ' captures). Saving this one drops ' +
      (over.length === 1 ? 'the oldest, ' : 'the ' + over.length + ' oldest, back to ') + (F.captureName(oldest) || 'an unnamed case') + ' (' + oldest.timestamp +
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
    $('lookup').removeAttribute('aria-disabled');
  }

  function showLookup(...parts) {
    $('lookupResult').replaceChildren(...parts);
    $('lookupResult').hidden = false;
  }

  async function onLookup() {
    if ($('lookup').hasAttribute('aria-disabled')) return; // still looking; not "disabled", which would drop the keyboard
    clearLookup();
    const mine = lookups;
    const d = currentDraft();
    const typed = { name: d.caseName, year: F.yearOf(d.dateDecided) };
    $('lookup').setAttribute('aria-disabled', 'true');
    showLookup(el('p', 'Looking it up\u2026'));
    const r = await Lookup.lookUp(d.citation || d.regionalCitation, await Lookup.token(), fetch.bind(window));
    if (mine !== lookups) return;
    $('lookup').removeAttribute('aria-disabled');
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
    say($('lookupStatus'), r.message);
    if (r.on) $('lookup').focus();
  }

  async function onLookupOff() {
    await Lookup.turnOff();
    await renderLookup();
    keepFocus($('lookupSetup').querySelector('summary'));
    say($('lookupStatus'), 'Token removed. Look up is off.');
  }

  async function onCopy() {
    const text = $('preview').textContent;
    if (!text) { setStatus('Nothing to copy yet.'); return; }
    try {
      if (F.styleOf({ type })) await Saved.put(Saved.copyOne(currentDraft())); // a case's name in italics
      else await navigator.clipboard.writeText(text);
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

  const SURE = 'This clears the whole list. Press the button again if you\u2019re sure.';
  async function onClear() {
    if (!clearArmed) {
      clearArmed = true;
      $('clear').textContent = 'Click again to clear';
      setStatus(SURE);
      setTimeout(() => {
        clearArmed = false;
        $('clear').textContent = 'Clear list';
        if ($('status').textContent === SURE) setStatus('');
      }, 10000); // long enough to hear the message and press again
      return;
    }
    clearArmed = false;
    $('clear').textContent = 'Clear list';
    try { captures = await Saved.clear(); } catch (e) { return setStatus('Not cleared: ' + Saved.whyNot(e)); }
    closeFull();
    setStatus(sheetsOn() ? 'List cleared. Your sheet is untouched.' : 'List cleared.');
    renderList();
  }

  const sheetButtons = () => ['openSheet', 'signIn', 'signOut'].map($);
  async function onSignIn() {
    try {
      await S.connect();
      setStatus('Connected to your sheet.');
    } catch (e) {
      setStatus('Google sign-in did not finish.');
    }
    renderList();
    keepFocus(...sheetButtons());
  }

  async function onSignOut() {
    await S.disconnect();
    setStatus('Signed out. Your sheet stays in your Drive.');
    renderList();
    keepFocus(...sheetButtons());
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
    keepFocus(...sheetButtons());
  }

  async function init() {
    let stored = {};
    let trouble = '';
    try {
      stored = await chrome.storage.local.get(['matter', 'section']);
      captures = await Saved.load();
      const damaged = (await Saved.loadDamaged()).length;
      if (damaged) trouble = damaged + (damaged === 1 ? ' saved entry is' : ' saved entries are') + ' damaged. Open \u201cAll saved captures\u201d to see what is left.';
    } catch (e) { trouble = 'Your saved list can\u2019t be opened, so it isn\u2019t shown. Nothing in it was changed. Try again, or restart the browser.'; }
    const text = (v) => (typeof v === 'string' ? F.clean(v) : '');
    $('matter').value = text(stored.matter);
    $('section').value = text(stored.section);
    $('matter').addEventListener('input', () => chrome.storage.local.set({ matter: $('matter').value }));
    $('section').addEventListener('input', () => chrome.storage.local.set({ section: $('section').value }));
    $('pincite').addEventListener('input', () => { pinciteTyped = true; pinciteNote(''); });
    ['citation', 'regionalCitation'].forEach((id) => $(id).addEventListener('input', fillPincite));
    new Set([...FIELDS.case, ...FIELDS.statute, ...FIELDS.statelaw, ...FIELDS.fedreg, ...FIELDS.ukcase, ...FIELDS.uklaw, ...FIELDS.eucase, ...FIELDS.eulaw, ...FIELDS.cacase, ...FIELDS.aucase]).forEach((f) => $(f).addEventListener('input', updatePreview));
    document.querySelectorAll('[name=type]').forEach((r) => r.addEventListener('change', () => { setStatus(''); setType(r.value); }));
    // "§ 1983 (a)" becomes "1983(a)", and a pasted "42 U.S.C. § 1983" fills both
    // boxes. One from the other code changes the type to match.
    $('state').addEventListener('input', () => { fitState(); updatePreview(); });
    ['uscTitle', 'codeSubject', 'codeSection', 'codePublisher'].forEach((id) => $(id).addEventListener('blur', () => {
      if (movePasted(id)) return;
      if (type === 'statelaw') {
        const law = currentDraft();
        ['state', 'codeSubject', 'codeSection', 'codePublisher', 'codeYear'].forEach((f) => { $(f).value = law[f]; });
        fitState();
        updatePreview();
        return;
      }
      const tidy = F.tidyCode({ type, uscTitle: $('uscTitle').value, codeSection: $('codeSection').value });
      ['uscTitle', 'codeSection'].forEach((f) => { if ($(f).value !== tidy[f]) $(f).value = tidy[f]; });
      if (F.isCode({ type }) && tidy.type !== type) moveTo(tidy.type);
      else updatePreview();
    }));
    // A whole Federal Register citation in one box fills them all; a U.S. Code or C.F.R. one moves.
    FIELDS.fedreg.filter((f) => f.startsWith('reg')).forEach((id) => $(id).addEventListener('blur', () => {
      if (movePasted(id)) return;
      Object.entries(FedReg.tidy(currentDraft())).forEach(([f, v]) => { if (f !== 'type' && $(f).value !== v) $(f).value = v; });
      updatePreview();
    }));
    $('caseName').addEventListener('blur', () => movePasted('caseName'));
    $('court').addEventListener('input', () => courtCheck(false));
    EU_PASTE.forEach((id) => $(id).addEventListener('blur', () => pastedEu(id))); // before the boxes are tidied
    EULAW_PASTE.forEach((id) => $(id).addEventListener('blur', () => pastedEuLaw(id)));
    // A typed citation is tidied when you leave the box: "384 us 436" becomes "384 U.S. 436".
    ['citation', 'regionalCitation'].forEach((id) => $(id).addEventListener('blur', () => {
      if (movePasted(id)) return;
      const tidy = F.normalizeCitation($(id).value);
      if (tidy !== $(id).value.trim()) { $(id).value = tidy; updatePreview(); }
    }));
    Object.entries(UK_TIDY).forEach(([id, tidy]) => $(id).addEventListener('blur', () => { $(id).value = tidy($(id).value); updatePreview(); }));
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
    if (trouble && !$('status').textContent) setStatus(trouble);
  }

  init();
})();
