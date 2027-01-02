// Sectionmark's full list: every saved capture, with copy, edit and delete.
// Page text goes in with textContent, or escaped in the copied rich text.
(function () {
  'use strict';
  const F = window.CitationFormat;
  const O = window.CitationOscola;
  const Canada = window.CitationCanada;
  const Australia = window.CitationAustralia;
  const States = window.CitationStates;
  const FedReg = window.CitationFedReg;
  const Saved = window.SavedCaptures;
  const Short = window.CitationShortForm;
  const Notes = window.SectionmarkNotes;
  const $ = (id) => document.getElementById(id);
  const CASE_FIELDS = ['caseName', 'citation', 'regionalCitation', 'docketNumber', 'court', 'dateDecided', 'quote', 'pincite', 'matter', 'section'];
  const CODE_FIELDS = ['uscTitle', 'codeSection', 'sectionName', 'codeYear', 'quote', 'matter', 'section'];
  const STATE_FIELDS = ['state', 'codeSubject', 'codeSection', 'sectionName', 'codePublisher', 'codeYear', 'quote', 'matter', 'section'];
  const REG_FIELDS = ['regName', 'regVolume', 'regPage', 'regKind', 'regDate', 'regCfr', 'quote', 'matter', 'section'];
  const UK_FIELDS = ['caseName', 'neutralCitation', 'lawReport', 'ukCourt', 'ukDate', 'pinpoint', 'quote', 'matter', 'section'];
  const LAW_FIELDS = ['lawTitle', 'lawYear', 'lawNumber', 'lawPart', 'quote', 'matter', 'section'];
  const EU_FIELDS = ['caseName', 'euNumber', 'ecli', 'euStage', 'euDate', 'euReport', 'euPinpoint', 'quote', 'matter', 'section'];
  const EULAW_FIELDS = ['euLawName', 'euOj', 'euLawPart', 'euShort', 'quote', 'matter', 'section'];
  const CA_FIELDS = ['caseName', 'caNeutral', 'caPara', 'caForm', 'quote', 'matter', 'section'];
  const AU_FIELDS = ['caseName', 'auNeutral', 'auReport', 'auPin', 'auForm', 'quote', 'matter', 'section'];
  const typeOf = (c) => (F.isCode(c) || F.styleOf(c) ? c.type : 'case');
  const fieldsOf = (c) => (F.isStateLaw(c) ? STATE_FIELDS : F.isFedReg(c) ? REG_FIELDS : F.isCode(c) ? CODE_FIELDS : F.isUkLaw(c) ? LAW_FIELDS : F.isEuCase(c) ? EU_FIELDS : F.isEuLaw(c) ? EULAW_FIELDS : F.isCaCase(c) ? CA_FIELDS : F.isAuCase(c) ? AU_FIELDS : F.isOscola(c) ? UK_FIELDS : CASE_FIELDS);
  const TIDY = { citation: F.normalizeCitation, regionalCitation: F.normalizeCitation, docketNumber: F.normalizeDocket, quote: F.squish, pincite: F.normalizePincite,
    neutralCitation: O.neutralCitation, lawReport: O.lawReport, ukCourt: O.court, ukDate: O.date,
    lawTitle: O.lawTitle, lawYear: O.lawYear, lawNumber: O.lawNumber,
    euNumber: O.euNumber, ecli: O.ecli, euStage: O.euStage, euReport: O.lawReport, euDate: O.date,
    euLawName: (s) => O.euLawName(s), euOj: O.euOj, euShort: O.euShort, caNeutral: Canada.neutralCitation,
    auNeutral: Australia.neutralCitation, auReport: Australia.lawReport };

  let captures = [];
  let editing = null; // { id, original, form } while a capture is being edited
  let deleted = null; // { capture, after } for Undo
  let short = null; // { id, panel } while a capture's short form is open
  const say = (msg) => Notes.say($('status'), msg);

  // --- which captures are shown ---
  // The filter's value: 'all', or 'm:' and the matter ('m:' alone is no matter).
  const filter = () => $('matterFilter').value || 'all';
  const shown = () => (filter() === 'all' ? captures : Saved.inMatter(captures, filter().slice(2)));
  const filterName = () => (filter() === 'all' ? '' : filter().slice(2) || 'No matter');

  function renderFilter() {
    const before = filter();
    const add = (value, text) => { const o = document.createElement('option'); o.value = value; o.textContent = text; $('matterFilter').appendChild(o); };
    $('matterFilter').textContent = '';
    add('all', 'All matters (' + captures.length + ')');
    Saved.matters(captures).forEach((m) => add('m:' + m, (m || 'No matter') + ' (' + Saved.inMatter(captures, m).length + ')'));
    $('matterFilter').value = before;
    if (!$('matterFilter').value) $('matterFilter').value = 'all';
  }

  function line(className, text) {
    const div = document.createElement('div');
    div.className = className;
    div.textContent = text;
    return div;
  }

  function button(action, c, run) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = action;
    b.dataset.action = action.toLowerCase();
    b.setAttribute('aria-label', action + ' ' + (F.captureName(c) || 'this capture'));
    b.addEventListener('click', () => run(c));
    return b;
  }

  function item(c) {
    const li = document.createElement('li');
    li.dataset.id = c.id;
    const cite = document.createElement('div');
    cite.append(...Saved.citationNodes(c));
    li.append(cite);
    if (F.isCode(c) && c.sectionName) li.append(line('section-name', c.sectionName));
    li.append(line('meta', [c.timestamp, F.matterLabel(c.matter, c.section)].filter(Boolean).join(' · ')));
    if (c.quote) {
      const quote = line('quote', '\u201c' + c.quote + '\u201d');
      quote.setAttribute('role', 'group'); // a long one scrolls, so the keyboard stops on it
      quote.setAttribute('aria-label', 'Quote');
      li.append(quote);
    }
    const missing = F.missingParts(c);
    if (missing.length) li.append(line('unsent', 'Incomplete: no ' + missing.join(', no ')));
    const buttons = document.createElement('div');
    buttons.className = 'buttons';
    const shortButton = button('Short form', c, onShort);
    buttons.append(button('Copy', c, onCopy), ...(['case', 'eulaw'].includes(typeOf(c)) ? [shortButton] : []), button('Edit', c, openEditor), button('Delete', c, onDelete));
    li.append(buttons);
    const open = !!short && short.id === c.id;
    shortButton.setAttribute('aria-expanded', open);
    if (open) { short.panel.update(c); li.append(short.panel.box); }
    return li;
  }

  function render() {
    renderFilter();
    if (editing) return; // what's being typed stays; closing the editor draws the list again
    $('list').replaceChildren(...shown().map(item));
    if (!captures.length) $('list').append(Object.assign(document.createElement('li'), { className: 'meta', textContent: 'Nothing saved yet.' }));
  }

  const row = (id) => [...$('list').children].find((li) => li.dataset.id === String(id));
  function focusOn(id, action) {
    const li = row(id);
    if (li) li.querySelector('[data-action="' + action + '"]').focus();
    else $('matterFilter').focus();
  }

  // --- copy ---
  async function onCopy(c) {
    try {
      await Saved.put(Saved.copyOne(c));
      const missing = F.missingParts(c);
      say(missing.length ? 'Copied an incomplete draft. Still missing: ' + missing.join(', ') + '.' : 'Copied. Check it before you file.');
    } catch (e) { say("Couldn't copy. Select the citation and press Ctrl+C."); }
  }

  // Opens the short form under a capture, or closes it.
  function onShort(c) {
    if (editing) return say('Save or cancel your edit first.');
    const closing = short && short.id === c.id;
    short = closing ? null : { id: c.id, panel: Short.panel(async (s) => say(await Saved.putShort(s))) };
    say('');
    render();
    if (closing || short.panel.input.closest('[hidden]')) focusOn(c.id, 'short form');
    else short.panel.input.focus();
  }

  async function onCopyList() {
    const list = shown();
    if (!list.length) return say('Nothing to copy yet.');
    try {
      await Saved.put(Saved.copyList(list));
      const gaps = list.filter((c) => F.missingParts(c).length).length;
      say('Copied ' + count(list) + '.' + (gaps ? ' ' + gaps + ' incomplete.' : '') + ' Check each one before you file.');
    } catch (e) { say("Couldn't copy. Use Export CSV instead."); }
  }

  const count = (list) => list.length + (list.length === 1 ? ' citation' : ' citations');

  function onExport() {
    const list = shown();
    if (!list.length) return say('Nothing to export yet.');
    Saved.download(list, filterName());
    say('Exported ' + list.length + (list.length === 1 ? ' row.' : ' rows.'));
  }

  // --- delete and undo ---
  async function onDelete({ id }) {
    if (editing) return say('Save or cancel your edit first.');
    const at = shown().findIndex((c) => c.id === id);
    let gone = null;
    try {
      captures = await Saved.change((list) => {
        const i = list.findIndex((c) => c.id === id);
        if (i < 0) return undefined;
        gone = { capture: list[i], after: i ? list[i - 1].id : null };
        return list.filter((c) => c.id !== id);
      });
    } catch (e) { return say('Not deleted: ' + Saved.whyNot(e)); }
    render();
    if (!gone) return say('That capture was already deleted in another window.');
    deleted = gone;
    $('undo').hidden = false;
    // The keyboard goes to the next capture, or the last one left. To its Edit,
    // not its Delete, so a second press of Enter doesn't delete that one too.
    const left = shown();
    if (left.length) focusOn(left[Math.min(Math.max(at, 0), left.length - 1)].id, 'edit');
    else $('undo').focus();
    say('Deleted ' + (F.captureName(gone.capture) || 'the capture') + '. ' + UNDO_KEYS + ' brings it back.' + (gone.capture.synced ? ' The row in your Google Sheet was not changed.' : ''));
  }

  const UNDO_KEYS = /Mac/.test(navigator.platform) ? '\u2318Z' : 'Ctrl+Z';
  async function onUndo() {
    const back = deleted;
    if (!back) return;
    deleted = null;
    try {
      captures = await Saved.change((list) => {
        if (list.some((c) => c.id === back.capture.id)) return undefined;
        const at = back.after === null ? list.findIndex((c) => c.timestamp <= back.capture.timestamp) : list.findIndex((c) => c.id === back.after) + 1;
        const next = list.slice();
        next.splice(at < 0 ? next.length : at, 0, back.capture);
        return next;
      });
    } catch (e) { deleted = back; return say('Not restored: ' + Saved.whyNot(e)); } // Undo can be pressed again
    $('undo').hidden = true;
    render();
    focusOn(back.capture.id, 'delete');
    say('Restored ' + (F.captureName(back.capture) || 'the capture') + '.');
  }

  // --- edit ---
  function openEditor(c) {
    if (editing) { editing.form.elements[editing.fields[0]].focus(); return say('Save or cancel this edit first.'); }
    const form = $('editor').content.firstElementChild.cloneNode(true);
    const original = {};
    const fields = fieldsOf(c);
    const type = typeOf(c);
    form.querySelectorAll('[data-for]').forEach((e) => { e.hidden = !e.dataset.for.split(' ').includes(type); });
    const fit = F.isStateLaw(c) ? States.fit((f) => form.elements[f], document) : () => {};
    fields.forEach((f) => { original[f] = c[f] || ''; form.elements[f].value = original[f]; });
    fit();
    if (type !== 'case') original.type = type;
    editing = { id: c.id, type, fields, original, form };
    form.querySelector('.in-sheet').hidden = !c.synced;
    form.addEventListener('input', () => { fit(); preview(form); });
    form.addEventListener('focusout', (ev) => {
      const tidy = TIDY[ev.target.name];
      if (!editing) return;
      const eu = editing.type === 'eucase' ? ['caseName', 'euNumber', 'ecli', 'euReport'].includes(ev.target.name) && O.readEuCase(ev.target.value, true)
        : editing.type === 'eulaw' && ['euLawName', 'euOj'].includes(ev.target.name) && O.readEuLaw(ev.target.value);
      if (eu) { Object.entries(eu).forEach(([f, v]) => { form.elements[f].value = v; }); preview(form); return; } // a whole citation, pasted
      if (tidy) ev.target.value = tidy(ev.target.value);
      else if (editing.type === 'statelaw' && ['codeSubject', 'codeSection', 'codePublisher'].includes(ev.target.name)) {
        const v = values(form); // a pasted "Tex. Penal Code § 19.02" fills the boxes
        ['state', 'codeSubject', 'codeSection', 'codePublisher', 'codeYear'].forEach((f) => { form.elements[f].value = v[f]; });
        fit();
      }
      else if (editing.type === 'fedreg' && ev.target.name.startsWith('reg')) {
        const v = FedReg.tidy(values(form)); // a whole citation, pasted, fills the boxes
        REG_FIELDS.filter((f) => f.startsWith('reg')).forEach((f) => { form.elements[f].value = v[f]; });
      }
      else if (ev.target.name === 'uscTitle' || ev.target.name === 'codeSection') {
        const v = values(form); // a pasted "42 U.S.C. § 1983" fills both boxes, and may change the type
        editing.type = v.type;
        form.elements.uscTitle.value = v.uscTitle;
        form.elements.codeSection.value = v.codeSection;
      } else return;
      preview(form);
    });
    form.addEventListener('submit', onSaveEdit);
    form.querySelector('.cancel').addEventListener('click', () => { closeEditor(); say('Nothing was changed.'); });
    form.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { closeEditor(); say('Nothing was changed.'); } });
    form.setAttribute('aria-label', 'Edit ' + (F.captureName(c) || 'this capture'));
    Notes.describe(form.querySelector('[type=submit]'), form.querySelector('.in-sheet'), c.synced);
    row(c.id).replaceChildren(form);
    preview(form);
    say('');
    form.elements[fields[0]].focus();
  }

  function values(form) {
    const v = { type: editing.type };
    editing.fields.forEach((f) => { const s = F.clean(form.elements[f].value).trim(); v[f] = TIDY[f] ? TIDY[f](s) : s; });
    return F.isCode(v) ? Object.assign(v, F.tidyCode(v)) : v;
  }

  function preview(form) {
    const v = values(form);
    const missing = F.missingParts(v);
    const was = editing.original;
    form.querySelector('.pincite-check').hidden = !v.pincite || v.pincite !== was.pincite ||
      (v.citation === was.citation && v.regionalCitation === was.regionalCitation);
    Notes.describe(form.elements.pincite, form.querySelector('.pincite-check'), !form.querySelector('.pincite-check').hidden);
    const check = form.querySelector('.code-check');
    Notes.warn(check, F.isCode(v) ? F.codeCheck(v) : F.styleOf(v) ? F.styleOf(v).check(v) : '');
    Notes.tie(v, Object.fromEntries(editing.fields.map((f) => [f, form.elements[f]])), { missing: form.querySelector('.preview-label'), odd: check });
    if (F.styleOf(v)) form.querySelector('.preview').replaceChildren(...Saved.citationNodes(v));
    else form.querySelector('.preview').textContent = F.bluebook(v);
    form.querySelector('.preview-label').textContent = missing.length ? 'Incomplete draft: no ' + missing.join(', no ') : F.styleOf(v) ? F.styleOf(v).label(v) : 'Bluebook-style (check before you file)';
  }

  function closeEditor() {
    const { id } = editing;
    editing = null;
    render();
    focusOn(id, 'edit');
  }

  async function onSaveEdit(ev) {
    ev.preventDefault();
    const { id, type, fields, original, form } = editing;
    const complain = (msg, field) => Notes.say(form.querySelector('[role=alert]'), msg, field && form.elements[field]);
    const v = values(form);
    if (F.isStateLaw(v) && !v.state) return complain('Choose a state first.', 'state');
    if (F.isFedReg(v) && !v.regPage) return complain('Add a page number first.', 'regPage');
    if (F.isCode(v) && !F.isFedReg(v) && !v.codeSection) return complain('Add a section number first.', 'codeSection');
    if (F.isUkLaw(v) && !v.lawTitle) return complain('Add a title first.', 'lawTitle');
    if (F.isEuLaw(v) && !v.euLawName) return complain('Add a name first.', 'euLawName');
    if (!F.isCode(v) && !F.isUkLaw(v) && !F.isEuLaw(v) && !v.caseName) return complain('Add a case name first.', 'caseName');
    // Only what was changed here is written, so another window's change to
    // another field stays. The same field changed in both: ask.
    const mine = fields.filter((f) => v[f] !== original[f]);
    if (type !== 'case' && v.type !== original.type) mine.push('type');
    let found = null;
    let clash = [];
    try {
      captures = await Saved.change((list) => {
        found = list.find((c) => c.id === id);
        if (!found) return undefined;
        clash = mine.filter((f) => (found[f] || '') !== original[f] && (found[f] || '') !== v[f]);
        if (clash.length || !mine.length) return undefined;
        const next = { ...found };
        mine.forEach((f) => { next[f] = v[f]; });
        return list.map((c) => (c.id === id ? next : c));
      });
    } catch (e) { return complain('Not saved: ' + Saved.whyNot(e)); }
    if (!found) return complain('This capture was deleted in another window, so there is nothing to change. Copy what you need, then Cancel.');
    if (clash.length) {
      const theirs = clash.map((f) => '"' + (found[f] || 'blank') + '"').join(', ');
      clash.forEach((f) => { original[f] = found[f] || ''; });
      return complain('Another window changed this too, to ' + theirs + '. Save again to replace that with yours, or Cancel to keep it.');
    }
    closeEditor();
    say(!mine.length ? 'Nothing was changed.' : 'Changes saved.' + (found.synced ? ' The row in your Google Sheet was not changed.' : ''));
  }

  // --- damaged entries ---
  async function renderDamaged() {
    const n = (await Saved.loadDamaged()).length;
    $('damagedText').textContent = n ? n + (n === 1 ? ' saved entry is' : ' saved entries are') + ' damaged. What could be read is in the list below, so check it. ' +
      'The damaged data is kept apart and isn\u2019t in the CSV. Save it as a file if you want someone to look at it.' : '';
    $('damaged').hidden = !n;
  }

  async function onForget() {
    try { await Saved.forgetDamaged(); } catch (e) { return say('Not removed: ' + Saved.whyNot(e)); }
    await renderDamaged();
    $('matterFilter').focus();
    say('The damaged data is gone. The list is unchanged.');
  }

  async function init() {
    try {
      captures = await Saved.load();
      await renderDamaged();
    } catch (e) {
      say('Your saved list can\u2019t be opened. Nothing in it was changed. Reload this page, or restart the browser.');
      return;
    }
    $('damagedSave').addEventListener('click', async () => Saved.saveFile(JSON.stringify(await Saved.loadDamaged(), null, 2), 'application/json', 'damaged', '.json'));
    $('damagedForget').addEventListener('click', onForget);
    $('matterFilter').addEventListener('change', () => {
      say('');
      if (editing) { closeEditor(); $('matterFilter').focus(); say('Your edit was closed without saving.'); } else render();
    });
    $('copyList').addEventListener('click', onCopyList);
    $('export').addEventListener('click', onExport);
    $('undo').addEventListener('click', onUndo);
    document.addEventListener('keydown', (ev) => {
      if (!(ev.ctrlKey || ev.metaKey) || ev.shiftKey || ev.altKey || ev.key.toLowerCase() !== 'z') return;
      if (editing || !deleted || ev.target.matches('input, textarea')) return; // a box has its own undo
      ev.preventDefault();
      onUndo();
    });
    render();
    Saved.onChange((list) => {
      if (JSON.stringify(list) === JSON.stringify(captures)) return; // this window's own change
      captures = list;
      const at = document.activeElement;
      const li = at && at.closest && at.closest('#list > li');
      render();
      if (at && at.isConnected && at.closest('.short')) return at.focus(); // the open short form is kept as it was
      if (!editing && li) focusOn(li.dataset.id, at.dataset.action || 'edit');
    });
  }

  init();
})();
