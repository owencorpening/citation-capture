// Sectionmark: the short form of a case citation, for use after the full one:
// "Miranda, 384 U.S. at 444." A draft for the user to check, like the full
// form. The rules, each from a page anyone can open (read Dec 24, 2026):
//   LII   Cornell LII, Basic Legal Citation, § 6-520 (Short Form Citations: Cases)
//         www.law.cornell.edu/citation/6-500
//   IB    The Indigo Book 2.1, R15.2 (Short Citations in Citation Sentences and Clauses)
//         law.resource.org/pub/us/code/blue/indigobook-2.1.html
//   GT    Georgetown Law, Basic Bluebook, sec. 10 (Short Cites Examples for Westlaw/Lexis)
//         www.law.georgetown.edu/academics/wp-content/uploads/sites/58/2026/07/Basic-Bluebook-Combined.pdf
// Id. is left out: it depends on the citation before it, which this can't see.
(function (root) {
  'use strict';
  const F = typeof module !== 'undefined' && module.exports ? require('./format.js') : root.CitationFormat;
  const Oscola = typeof module !== 'undefined' && module.exports ? require('./oscola.js') : root.CitationOscola;
  const { squish, normalizeCitation, normalizePincite, normalizeDocket, isUnreported, bluebookCaseName, yearOf } = F;
  const BLANK = '___';

  // --- which party ---
  const STATE = '(?:Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming|District of Columbia|Puerto Rico|Guam|Virgin Islands)';
  // In nearly every court's cases: the last choice.
  const EVERYWHERE = new RegExp('^(?:the )?(?:United States(?: of America)?|U\\.\\s?S\\.(?: ?A\\.)?|(?:State|People|Commonwealth|Territory|Government)(?: of .+)?|Comm(?:issione|\')r\\b.*|' +
    'Internal Revenue Service|I\\.?R\\.?S\\.?)$', 'i');
  // Any other government or official.
  const GOVERNMENT = new RegExp('^(?:the )?(?:' + STATE + '|(?:City|County|Town|Township|Village|Borough|Parish|Republic|Kingdom)(?: (?:and|&) County)? of .+|.+ (?:County|Parish|Township)|' +
    '(?:.+ )?(?:Department|Dep\'t|Bureau|Board|Bd\\.|Commission|Comm\'n|Agency|Administration|Authority|Division|Office) (?:of|for|on) .+|' +
    '.+ (?:Commission|Comm\'n|Agency|Authority|School District|Sch\\. Dist\\.|Labor Relations Board|Police Department|Department of .+)|' +
    '(?:.+ )?(?:Attorney General|Secretary|Sec\'y|Director|Warden|Superintendent|Administrator|Governor|Sheriff)(?: (?:of|for) .+)?|' +
    'E\\.?P\\.?A\\.?|F\\.?T\\.?C\\.?|S\\.?E\\.?C\\.?|N\\.?L\\.?R\\.?B\\.?|I\\.?N\\.?S\\.?|F\\.?C\\.?C\\.?|E\\.?E\\.?O\\.?C\\.?)$', 'i');
  // Attorneys General and Social Security Commissioners since 1993, sued by
  // surname in thousands of cases. IB's own example is Gonzales v. Raich -> Raich.
  const OFFICIALS = /(?:^|\s)(?:Reno|Ashcroft|Gonzale[sz]|Mukasey|Holder|Lynch|Sessions|Barr|Garland|Bondi|Barnhart|Astrue|Colvin|Berryhill|Saul|Kijakazi|O[’']Malley|Bisignano)$/i;

  // 0: names this case. 1 and 2: a party in many cases, 2 more than 1.
  function common(party, year) {
    const p = squish(party).replace(/’/g, "'").replace(/,? et al\.?$/i, '');
    if (EVERYWHERE.test(p)) return 2;
    if (GOVERNMENT.test(p)) return 1;
    return year >= 1993 && p.split(' ').length <= 3 && OFFICIALS.test(p) ? 1 : 0;
  }

  // The name to start from: { name, note }. The first party, unless it is a
  // government or in many cases; then the other one (LII; IB R15.2.3). note is
  // set when the choice is unsure. In re and Ex parte names have one party and
  // stay whole: neither source has an example, and a whole name is always "an
  // identifiable portion of the case name" (LII).
  function shortName(caseName, dateDecided) {
    const whole = bluebookCaseName(caseName);
    if (!whole) return { name: '', note: '' };
    const parties = squish(caseName).split(/\s+v\.\s+/);
    if (parties.length === 1) {
      const one = /^(?:in re|ex parte|(?:in the )?matter of|estate of)\b/i.test(whole);
      return { name: whole, note: one ? '' : 'There is no \u201cv.\u201d in this name, so all of it is used. Shorten it if a part is enough.' };
    }
    if (parties.length > 2) return { name: bluebookCaseName(parties[0]), note: 'This name has more than one \u201cv.\u201d Check which party to use.' };
    const year = Number(yearOf(dateDecided)) || 0;
    const ranks = parties.map((p) => common(p, year));
    const at = ranks[1] < ranks[0] ? 1 : 0;
    const name = bluebookCaseName(parties[at]);
    const other = bluebookCaseName(parties[1 - at]);
    let note = '';
    if (parties.some((p) => /\bex rel\. /i.test(p))) note = 'This case was brought for someone else (\u201cex rel.\u201d). Check which name to use.';
    else if (ranks[at]) note = 'Both parties may be in many cases. Check that \u201c' + name + '\u201d is clear, or use \u201c' + other + '\u201d.';
    else if (at === 1 && ranks[0] === 1 && !GOVERNMENT.test(squish(parties[0]))) note = '\u201c' + other + '\u201d looks like an official sued in many cases, so the other party is used. Check it.';
    return { name, note };
  }

  // --- the citation without its first page ---
  // { cite, database } or { none }, why there is no short form.
  function shortCite(capture) {
    const cite = normalizeCitation(squish(capture.regionalCitation) || squish(capture.citation));
    if (isUnreported(capture)) {
      if (!cite) return { none: normalizeDocket(capture.docketNumber)
        ? 'No short form: this case has only a docket number, and Sectionmark has no rule for that. Repeat the full citation.'
        : 'No short form: there is no citation yet.' };
      // GT: "Martin, 1998 WL 98765, at *1." The number stays and the docket number goes.
      return /^\d{4} .*(?:\bWL|\bLEXIS) \d+$/.test(cite) ? { cite, database: true } : { none: 'No short form: \u201c' + cite + '\u201d isn\u2019t a Westlaw or Lexis number like 2013 WL 5811261.' };
    }
    if (/^\d{4}-[A-Za-z.-]+-\d+(?:-[A-Z]+)?$/.test(cite) || /^(?:19|20)\d\d\s/.test(cite)) {
      return { none: 'No short form: ' + cite + ' has numbered paragraphs instead of pages, and Sectionmark has no rule for that. Add a regional citation, or repeat the full one.' };
    }
    // Volume, reporter, first page, and maybe pages typed after it.
    const m = cite.match(/^(\d+)\s+(\D.*?)\s+\d+(?:\s*[,-]\s*\d+)*$/);
    if (!m || /,/.test(m[2])) return { none: 'No short form: \u201c' + cite + '\u201d isn\u2019t one volume, reporter and page, like 384 U.S. 436.' };
    return { cite: m[1] + ' ' + m[2] };
  }

  // The short form in two parts, so the name can go in italics: { name, rest,
  // note, blank }, or { none } with the reason. name, when given, is the
  // user's own; an empty one leaves the citation alone, as in "291 U.S. at
  // 203." (LII). With no page saved there is a blank to fill in, never a guess.
  function shortForm(capture, name) {
    if (['statute', 'regulation', 'fedreg', 'statelaw'].includes(capture.type)) return { none: 'No short form: Sectionmark drafts them for cases only.' };
    if (['ukcase', 'eucase'].includes(capture.type)) return { none: 'No short form: OSCOLA has its own way to cite a case again.' };
    if (capture.type === 'aucase') return { none: 'No short form: AGLC cites a case again by a short title and the number of the first footnote.' };
    if (capture.type === 'cacase') return { none: 'No short form: Canadian guides have their own way to cite a case again.' };
    if (capture.type === 'uklaw') return { none: 'No short form: OSCOLA has its own way to cite legislation again.' };
    if (capture.type === 'eulaw') { // OSCOLA 4.4.1: no full stop, and nothing in italics
      const s = Oscola.euLawShort(capture, name);
      if (!s) return { none: 'No short form yet: type a short name for it.' };
      return { name: s.name, rest: s.rest, plain: true, note: s.shown ? '' : 'Give this name in the first citation too: type it in the Short name box.' };
    }
    const { cite, database, none } = shortCite(capture);
    if (none) return { none };
    if (name === undefined && !squish(capture.caseName)) return { none: 'No short form: there is no case name yet.' };
    const chosen = name === undefined ? shortName(capture.caseName, capture.dateDecided) : { name: squish(name), note: '' };
    const page = normalizePincite(capture.pincite);
    const at = database ? ', at ' + (page ? page.replace(/-\*/g, '-').replace(/^(?=\d)/, '*') : '*' + BLANK) : ' at ' + (page || BLANK);
    return { name: chosen.name, rest: (chosen.name ? ', ' : '') + cite + at + '.', note: chosen.note, blank: !page };
  }

  // --- the box that shows it, in the popup and in the full list ---
  // copy gets { name, rest } and does the copying. update(capture) redraws; a
  // name the user typed stays until the case name changes.
  let made = 0;
  function panel(copy) {
    const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
    const id = 'shortName' + (++made);
    const input = el('input', { type: 'text', id, className: 'short-name', autocomplete: 'off' });
    input.setAttribute('aria-describedby', id + 'Note');
    const field = el('label', { htmlFor: id }, 'Name to use ', input);
    const label = el('p', { className: 'preview-label', textContent: 'Short form: a draft, check it before you file. Cite it in full first.' });
    const preview = el('p', { className: 'preview short-preview' });
    const note = el('p', { id: id + 'Note', className: 'notice short-note' });
    note.setAttribute('role', 'status');
    const button = el('button', { type: 'button', className: 'short-copy', textContent: 'Copy short form' });
    const box = el('div', { className: 'short' }, field, label, preview, note, button);
    let capture = {};
    let typed; // undefined until the user changes the name

    function draw() {
      const s = shortForm(capture, typed);
      field.hidden = label.hidden = preview.hidden = button.hidden = !!s.none;
      if (typed === undefined) input.value = s.name || '';
      preview.replaceChildren();
      if (!s.none) preview.append(s.plain ? s.name : el('i', { textContent: s.name }), s.rest);
      const says = s.none || [s.note, s.blank && 'No page is saved, so fill in the blank.'].filter(Boolean).join(' ');
      if (note.textContent !== says) note.textContent = says; // the same words put in again would be read out again
      note.hidden = !says;
      return s;
    }
    input.addEventListener('input', () => { typed = input.value; draw(); });
    input.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); button.click(); } });
    button.addEventListener('click', () => { const s = draw(); if (!s.none) copy(s); });
    return {
      box,
      input,
      update(next) {
        if (['caseName', 'euLawName', 'euShort'].some((f) => squish(next[f]) !== squish(capture[f]))) typed = undefined;
        capture = next;
        draw();
      },
    };
  }

  const api = { shortName, shortForm, panel };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CitationShortForm = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
