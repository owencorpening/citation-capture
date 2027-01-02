// Sectionmark: the saved captures in chrome.storage.local, and their CSV and
// clipboard forms, shared by the popup and the full list page. Every change reads the stored list again under a
// lock, so two open windows can't overwrite each other.
(function (root) {
  'use strict';
  const { squish, clean, bluebook, bluebookCaseName, isCode, styleOf, toCsv } = root.CitationFormat;
  const MAX_KEPT = 500;

  const DAMAGED = 'damagedCaptures'; // entries that couldn't be read, or not whole, as they were

  // What can be read of a stored list: { captures, damaged }. An entry that
  // isn't a capture goes in damaged, and so does a copy of one with a part that
  // isn't text; the rest of that one is still a capture. Each capture gets an
  // ID of its own, the same one each time, so that deleting one never deletes two.
  function repair(stored) {
    const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
    const isCapture = (v) => isObject(v) && Object.entries(v).some(([k, x]) =>
      !['id', 'type', 'timestamp', 'synced', 'matter', 'section', 'url'].includes(k) && ['string', 'number'].includes(typeof x) && squish(clean(x)));
    const list = Array.isArray(stored) ? stored : stored == null ? [] : isObject(stored) && !isCapture(stored) ? Object.values(stored) : [stored];
    const captures = [], damaged = [], ids = new Set();
    list.forEach((entry) => {
      if (!isCapture(entry)) { damaged.push(entry); return; }
      let whole = true;
      const c = {};
      Object.entries(entry).forEach(([k, v]) => {
        if (k === 'synced') c.synced = v === true;
        else if (typeof v === 'string' || typeof v === 'number') c[k] = k === 'id' ? String(v) : clean(v);
        else if (v != null) whole = false;
      });
      if (!whole) damaged.push(entry);
      if (!c.id || ids.has(c.id)) {
        const base = (c.id || 'no-id') + '-' + hash(JSON.stringify(entry));
        let n = 1;
        do { c.id = base + '-' + n++; } while (ids.has(c.id));
      }
      ids.add(c.id);
      captures.push(c);
    });
    return { captures, damaged };
  }

  function hash(s) {
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }

  async function load() {
    return repair((await chrome.storage.local.get('captures')).captures).captures;
  }

  // Every damaged entry, the ones still in the list included.
  async function loadDamaged() {
    const stored = await chrome.storage.local.get(['captures', DAMAGED]);
    return [].concat(stored[DAMAGED] || [], repair(stored.captures).damaged);
  }

  // Empties the list. The damaged entries go too: "clear" means all of it.
  function clear() {
    return navigator.locks.request('sectionmark-captures', async () => {
      await chrome.storage.local.set({ captures: [] });
      await chrome.storage.local.remove(DAMAGED);
      return [];
    });
  }

  // Forgets the damaged entries; what could be read of them stays in the list.
  function forgetDamaged() {
    return navigator.locks.request('sectionmark-captures', async () => {
      await chrome.storage.local.set({ captures: await load() });
      await chrome.storage.local.remove(DAMAGED);
    });
  }

  // Why the list couldn't be changed, for the user. e: what change() threw.
  function whyNot(e) {
    return /quota/i.test(String(e && e.message))
      ? 'the browser\u2019s storage for Sectionmark is full. Export CSV, then delete captures you don\u2019t need in the full list.'
      : 'the browser couldn\u2019t change your saved list. Nothing in it was lost. Try again, or restart the browser.';
  }

  // fn gets the stored list (newest first) and returns the new one, or
  // undefined to change nothing. Resolves to the list as it then is, or throws
  // when the browser can't store it, and then the old list is still there.
  function change(fn) {
    return navigator.locks.request('sectionmark-captures', async () => {
      const stored = await chrome.storage.local.get(['captures', DAMAGED]);
      const { captures: now, damaged } = repair(stored.captures);
      const next = fn(now);
      if (!next) return now;
      await chrome.storage.local.set({ captures: next, ...(damaged.length && { [DAMAGED]: [].concat(stored[DAMAGED] || [], damaged) }) });
      return next;
    });
  }

  function markSynced(ids) {
    return change((list) => list.map((c) => (ids.includes(c.id) ? { ...c, synced: true } : c)));
  }

  // fn runs when any window changes the saved captures, this one included.
  function onChange(fn) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes.captures) fn(repair(changes.captures.newValue).captures);
    });
  }

  function stamp(date) {
    const p = (n) => String(n).padStart(2, '0');
    return date.getFullYear() + '-' + p(date.getMonth() + 1) + '-' + p(date.getDate()) + ' ' + p(date.getHours()) + ':' + p(date.getMinutes());
  }

  // Saves the captures as a CSV file, oldest first. label goes in its name. The
  // mark at the start tells Excel that it is UTF-8; without it, § shows as Â§.
  function download(captures, label) {
    saveFile('\ufeff' + toCsv(captures.slice().reverse()), 'text/csv', label, '.csv');
  }

  function saveFile(content, type, label, ending) {
    const slug = String(label || '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content], { type }));
    a.download = ['sectionmark', slug, stamp(new Date()).slice(0, 10)].filter(Boolean).join('-') + ending;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // The draft as [{ text, italic }], so the case name can be put in italics. A
  // statute or regulation has nothing in italics.
  function citationParts(capture) {
    if (styleOf(capture)) return styleOf(capture).parts(capture);
    const name = isCode(capture) ? '' : bluebookCaseName(capture.caseName);
    return [{ text: name, italic: true }, { text: bluebook(capture).slice(name.length) }].filter((p) => p.text);
  }

  // The same, to put on a page.
  function citationNodes(capture) {
    return citationParts(capture).map(({ text, italic }) => {
      if (!italic) return document.createTextNode(text);
      return Object.assign(document.createElement('i'), { textContent: text });
    });
  }

  // What "this matter" means everywhere: the same text once spaces are
  // squished; '' is the captures with no matter.
  function inMatter(captures, matter) {
    return captures.filter((c) => squish(c.matter) === matter);
  }

  // The matters in a list, by name, with '' (no matter) last if there is one.
  function matters(captures) {
    const all = [...new Set(captures.map((c) => squish(c.matter)))];
    return all.sort((a, b) => !a - !b || a.localeCompare(b, undefined, { numeric: true }));
  }

  const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const citationHtml = (capture) => partsHtml(citationParts(capture));
  function partsHtml(parts) {
    return parts.map((p) => (p.italic && p.text ? '<i>' + escapeHtml(p.text) + '</i>' : escapeHtml(p.text))).join('');
  }

  // One citation for the clipboard, as { html, text }.
  function copyOne(capture) {
    return { html: '<span>' + citationHtml(capture) + '</span>', text: bluebook(capture) };
  }

  // A short form (shortform.js) for the clipboard, its name in italics too.
  function copyShort({ name, rest, plain }) {
    return { html: '<span>' + partsHtml([{ text: name, italic: !plain }, { text: rest }]) + '</span>', text: name + rest };
  }

  // Puts { html, text } on the clipboard.
  function put({ html, text }) {
    return navigator.clipboard.write([new ClipboardItem({
      'text/html': new Blob([html], { type: 'text/html' }),
      'text/plain': new Blob([text], { type: 'text/plain' }),
    })]);
  }

  // Copies a short form; resolves to what to tell the user.
  async function putShort(short) {
    try {
      await put(copyShort(short));
      return short.blank ? 'Copied with a blank for the page. Fill it in, and check it before you file.' : 'Copied the short form. Check it before you file.';
    } catch (e) { return "Couldn't copy. Select the short form and press Ctrl+C."; }
  }

  // Citations grouped by brief section, as { html, text }. Sections and the
  // citations in them go in the order they were first captured; those with no
  // section come last. captures: newest first. More than one matter: each gets
  // a heading of its own.
  function copyList(captures) {
    const html = [], text = [];
    const heading = (s) => { html.push('<p><b>' + escapeHtml(s) + '</b></p>'); text.push((text.length ? '\n' : '') + s); };
    const all = matters(captures);
    all.forEach((matter) => {
      if (all.length > 1) heading(matter || 'No matter');
      const oldest = inMatter(captures, matter).reverse();
      const sections = [...new Set(oldest.map((c) => squish(c.section)))].sort((a, b) => !a - !b);
      sections.forEach((section) => {
        if (section || sections.length > 1) heading(section || 'No section');
        oldest.filter((c) => squish(c.section) === section).forEach((c) => {
          html.push('<p>' + citationHtml(c) + '</p>');
          text.push(bluebook(c));
        });
      });
    });
    return { html: html.join(''), text: text.join('\n') };
  }

  root.SavedCaptures = { MAX_KEPT, repair, load, loadDamaged, forgetDamaged, clear, whyNot, saveFile, change, markSynced, onChange, stamp, download, citationParts, citationNodes, inMatter, matters, copyOne, copyShort, copyList, put, putShort };
})(globalThis);
