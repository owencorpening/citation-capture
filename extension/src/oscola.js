// Sectionmark: UK cases in OSCOLA style, typed by hand. A draft for the user to
// check. The rules are the fifth edition of OSCOLA, the current one, from the
// Oxford Law Faculty, read Dec 25, 2026; numbers such as 2.1.4 are its sections:
//   www.law.ox.ac.uk/sites/default/files/2026-03/OSCOLA%205.pdf
// (its page is www.law.ox.ac.uk/oscola). Nothing here uses the US rules in
// format.js, and no word in a case name is abbreviated: the guide's own list
// (5.2.4) isn't applied word for word in its examples ("the Home Department").
(function (root) {
  'use strict';
  const squish = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();

  // No full stops in abbreviations (1.3.1, 2.1.1): "A.C." is AC, "Cr. App. R."
  // is Cr App R, "Smith Ltd." is Smith Ltd. One inside a word stays (example.com).
  function dropStops(s) {
    return squish(s).replace(/\b([A-Za-z])\.(?=[A-Za-z]\b)/g, '$1').replace(/([A-Za-z])\.(?=[A-Z\d])/g, '$1 ')
      .replace(/\.(?=[\s,;:)\]]|$)/g, '');
  }

  // --- the parts ---
  // "R. v. Smith" is "R v Smith"; "In re" and "In the matter of" are "Re"; "ex
  // parte" is "ex p"; "and another" goes; "R (on the application of X)" is
  // "R (X)" (2.1.2). Every other word is as typed.
  function caseName(name) {
    return dropStops(name)
      .replace(/\s(?:vs|versus)\s/g, ' v ')
      .replace(/^(?:in re|in the matter of|re)\b:?\s+/i, 'Re ')
      .replace(/\bex parte\b/gi, (m) => m[0] + 'x p').replace(/,?\sex p(?=\s)/g, ', ex p')
      .replace(/\((?:on the application of|oao)\s+/gi, '(')
      .replace(/,?\s(?:and|&)\s(?:another|others|anor|ors)(?=$|\sv\s|\s\()/gi, '');
  }

  // Appendix 5.1. The number after the year is one judgment's.
  const COURTS = ['UKSC', 'UKHL', 'UKPC', 'EWCA Civ', 'EWCA Crim', 'EWCOP', 'EWFC', 'EWHC', 'CSIH', 'CSOH', 'HCJAC', 'HCJT', 'SAC Civ', 'SAC Crim',
    'NICA', 'NIKB', 'NIQB', 'NIFam', 'NICh', 'NICC', 'NIMaster', 'CAT', 'UKEAT', 'UKFTT', 'UKSIAC', 'UKUT'];
  const DIVISIONS = ['Admin', 'Admlty', 'Comm', 'Ch', 'Fam', 'KB', 'Pat', 'QB', 'TCC', 'HESC', 'SEC', 'WPAFCC', 'AAC', 'IAC', 'LC'];
  const proper = (list, s) => list.find((x) => x.toLowerCase() === squish(s).toLowerCase()) || s;
  const CODE = '(?:' + COURTS.map((c) => c.replace(' ', '\\s*')).join('|') + ')';
  const NEUTRAL = new RegExp('[\\[(]?\\b(\\d{4})\\b[\\])]?\\s*(' + CODE + ')\\s*(\\d+)\\b(?:\\s*\\(([A-Za-z0-9]+)\\))?', 'gi');
  const ONE_NEUTRAL = new RegExp('^\\[\\d{4}\\] (?:' + COURTS.join('|') + ') \\d+(?: \\([A-Za-z0-9]+\\))?$');
  const SHERIFF = /^\[\d{4}\] SC [A-Z]+ \d+$/; // the court's own letters come between (5.1.3)

  // "2009 ewhc 3340 (ch)" is "[2009] EWHC 3340 (Ch)" (2.1.3).
  function neutralCitation(s) {
    return dropStops(s).replace(NEUTRAL, (m, year, code, number, division) =>
      '[' + year + '] ' + proper(COURTS, COURTS.find((c) => c.replace(' ', '').toLowerCase() === code.replace(/\s/g, '').toLowerCase())) + ' ' + number +
      (division ? ' (' + proper(DIVISIONS, division) + ')' : '')).replace(/[,;]$/, '');
  }

  // Neutral citations made up later for cases before 2001 "should never be
  // used" (1.1.1, 2.1.3), so they aren't in the draft; check() says so.
  const tooOld = (one) => ONE_NEUTRAL.test(one) && Number(one.slice(1, 5)) < 2001;
  const neutrals = (c) => neutralCitation(c.neutralCitation).split(/\s*[,;]\s*/).filter(Boolean);

  function lawReport(s) {
    return dropStops(s).replace(/([\])])(?=[A-Za-z\d])/g, '$1 ').replace(/[,;]$/, '');
  }

  // The identifiers of 2.1.5, and Scotland's two houses (2.2.1).
  const COURT_NAMES = [[/^(?:the )?House of Lords$/i, 'HL'], [/^(?:the )?(?:Judicial Committee of the )?Privy Council$/i, 'PC'], [/^(?:the )?Court of Appeal$/i, 'CA'],
    [/^King['\u2019]?s Bench(?: Division)?$/i, 'KBD'], [/^Queen['\u2019]?s Bench(?: Division)?$/i, 'QBD'], [/^(?:Chancery Division|ChD)$/i, 'Ch D'], [/^Family Division$/i, 'Fam'],
    [/^Inner House$/i, 'IH'], [/^Outer House$/i, 'OH']];
  function court(s) {
    const c = dropStops(s).replace(/^\((.*)\)$/, '$1');
    const known = COURT_NAMES.find(([re]) => re.test(c));
    return known ? known[1] : c;
  }

  // "Nov. 8, 1990", "8 Nov 1990" or "1990-11-08" is "8 November 1990"; anything else is as typed.
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function date(s) {
    const d = dropStops(s);
    const month = (word) => MONTHS.find((m) => m.slice(0, 3).toLowerCase() === word.slice(0, 3).toLowerCase());
    let m = d.match(/^(\d{1,2})(?:st|nd|rd|th)? ([a-z]{3,9}),? (\d{4})$/i);
    if (m && month(m[2])) return Number(m[1]) + ' ' + month(m[2]) + ' ' + m[3];
    m = d.match(/^([a-z]{3,9}) (\d{1,2}),? (\d{4})$/i);
    if (m && month(m[1])) return Number(m[2]) + ' ' + month(m[1]) + ' ' + m[3];
    m = d.match(/^(\d{4})-(\d\d)-(\d\d)$/);
    return m && MONTHS[m[2] - 1] ? Number(m[3]) + ' ' + MONTHS[m[2] - 1] + ' ' + m[1] : d;
  }

  // --- the paragraph or page (2.1.6, 1.3.2) ---
  // The whole last number of a range typed short: 530 and 31 are 530 to 531.
  const wholeEnd = (a, b) => (b.length < a.length && Number(b) < Number(a) ? a.slice(0, a.length - b.length) + b : b);
  // As few figures as possible, but two at least, both for 11 to 19, and never starting with 0.
  function pages(a, b) {
    const end = wholeEnd(a, b);
    if (end.length !== a.length || end.length < 3) return a + '\u2013' + end;
    let from = 0;
    while (end[from] === a[from] && from < end.length - 2) from++;
    while (from > 0 && end[from] === '0') from--;
    return a + '\u2013' + end.slice(from);
  }

  // { text, pages }: pages is true for page numbers. Every case with a neutral citation has numbered
  // paragraphs (2.1.3), so a bare number is one there, and a page anywhere else.
  // "p 547" or "para 21" says which. A judge or "(emphasis added)" stays at the end.
  function pinpoint(typed, hasNeutral) {
    const s = squish(typed).replace(/^at\s+/i, '');
    const [, body, tail] = s.match(/^(.*?)((?:(?:^|\s+)\([^()]*\))*)$/);
    const said = body.match(/^(p|para)(?:ge|graph)?s?\b\.?\s*(?=[\d[])|^pp\.?\s*(?=\d)/i);
    const numbers = said ? body.slice(said[0].length) : body;
    const paragraphs = /\[\d/.test(numbers) || (said ? /^para/i.test(said[0]) : hasNeutral);
    const wrap = (n) => (paragraphs ? '[' + n + ']' : n);
    const tokens = numbers.split(/\s*[,;&]\s*|\s+and\s+/).filter(Boolean).map((t) => {
      const range = t.match(/^\[?(\d+)\]?\s*(?:[-\u2013\u2014]|\bto\b)\s*\[?(\d+)\]?$/);
      if (range) return paragraphs ? wrap(range[1]) + '\u2013' + wrap(wholeEnd(range[1], range[2])) : pages(range[1], range[2]);
      const one = t.match(/^\[?(\d+[A-Za-z]?)\]?$/);
      return one ? wrap(one[1]) : null;
    });
    const text = tokens.includes(null) ? numbers : tokens.join(', ');
    return { text: [text, tail.trim()].filter(Boolean).join(' '), pages: !!text && !paragraphs };
  }

  // --- the citation ---
  function read(c) {
    const typed = neutrals(c);
    const neutral = typed.filter((n) => !tooOld(n));
    return { typed, neutral, report: lawReport(c.lawReport), court: court(c.ukCourt), date: date(c.ukDate) };
  }

  // Neutral citation, then the report, then the court when there is no neutral
  // citation (2.1.1, 2.1.3 to 2.1.5). With neither, the court and date (2.1.4).
  function cites(c) {
    const r = read(c);
    let out = [...r.neutral, r.report].filter(Boolean).join(', ');
    const id = r.neutral.length ? '' : r.report ? r.court : [r.court, r.date].filter(Boolean).join(', ');
    if (id && !out.endsWith('(' + id + ')')) out += (out ? ' ' : '') + '(' + id + ')';
    return out;
  }

  // The draft as [{ text, italic }]. Names are in italics and the rest isn't
  // (2.1.1), a second name after "sub nom" included (2.1.2). There is no full
  // stop at the end: the stop in the guide's footnotes closes the footnote
  // (1.1), and its tables of cases have none (1.6.2).
  function parts(c) {
    const name = caseName(c.caseName);
    let rest = cites(c);
    const pin = pinpoint(c.pinpoint, read(c).neutral.length > 0);
    // "(CA) 86" and "[2019] AC 831 [21]", but a comma between two bare numbers: "5 Bing 91, 107" (2.1.9).
    if (pin.text && rest) rest += (pin.pages && !rest.endsWith(')') ? ', ' : ' ') + pin.text;
    const out = [{ text: name, italic: true }];
    let at = 0;
    for (const m of rest.matchAll(/\bsub nom (.+?)(?= [[(]?\d{4}\b)/g)) {
      const start = m.index + 'sub nom '.length;
      out.push({ text: rest.slice(at, start) }, { text: m[1], italic: true });
      at = start + m[1].length;
    }
    out.push({ text: rest.slice(at) });
    if (name && rest) out[1].text = ' ' + out[1].text;
    return out.filter((p) => p.text);
  }
  const citation = (c) => parts(c).map((p) => p.text).join('');

  // The neutral citation and the law report as typed, for the CSV's Citation column.
  const citationColumn = (c) => { const r = read(c); return [...r.typed, r.report].filter(Boolean).join(', '); };
  const pinpointColumn = (c) => pinpoint(c.pinpoint, read(c).neutral.length > 0).text;

  // --- what is missing or looks odd ---
  const reportYear = (report) => Number((report.match(/\b(1\d{3}|20\d\d)\b/) || [])[1]) || 0;
  const NAMES_COURT = /\((?:HL|PC|CA|KBD?|QBD?|Ch D|Ch|Fam|IH|OH|JC)\)$/; // typed at the end of the report

  function missing(c) {
    const r = read(c);
    if (r.neutral.length || !(squish(c.caseName) || r.typed.length || r.report || r.court || r.date)) return [];
    if (r.report) { // no court for a case before 1865 (2.1.5)
      const year = reportYear(r.report);
      return r.court || NAMES_COURT.test(r.report) || (year && year < 1865) ? [] : ['court'];
    }
    if (!r.court && !r.date) return ['neutral citation or law report'];
    return [!r.court && 'court', !r.date && 'date'].filter(Boolean);
  }

  // Series the guide shows with the year in square brackets, because the year
  // finds the volume, and Scotland's, which have none around it (2.2.1).
  const BY_YEAR = '(?:AC|QB|KB|Ch|Fam|P|WLR|All ER|FSR|BCC|Env LR|RPC|PIQR)';
  const SCOTS = '(?:SC|JC|SLT|SCLR|SCCR)';

  // Things to check before saving, in words; '' when nothing looks odd.
  function check(c) {
    const r = read(c);
    const out = [];
    const old = r.typed.filter(tooOld);
    if (old.length) out.push('OSCOLA doesn\u2019t use neutral citations from before 2001 (2.1.3), so ' + old.join(', ') + ' is left out of the draft.');
    r.neutral.forEach((n) => {
      if (!ONE_NEUTRAL.test(n) && !SHERIFF.test(n)) out.push('\u201c' + n + '\u201d doesn\u2019t look like a neutral citation, such as [2008] UKHL 13. If it\u2019s a law report, use the next box.');
      else if (/ (?:EWHC|UKFTT|UKUT) \d+$/.test(n)) out.push('Add the ' + (/EWHC/.test(n) ? 'part of the High Court' : 'chamber') + ' in brackets after ' + n + ', such as ' + (/EWHC/.test(n) ? '(Ch)' : '(AAC)') + ' (5.1).');
    });
    if (new RegExp('^[\\[(]?\\d{4}[\\])]? ' + CODE + ' \\d', 'i').test(r.report)) out.push('The law report starts with a neutral citation. Move that to its own box.');
    const report = r.report.match(new RegExp('^([\\[(]?)(\\d{4})[\\])]? (?:\\d+ )?(?:' + BY_YEAR + '|(' + SCOTS + '))(?: \\(|\\s\\d)'));
    if (r.report && !reportYear(r.report)) out.push('Add the year to the law report, as in [1932] AC 562 or (2001) 58 BMLR 66.');
    else if (report && report[3] && report[1]) out.push('Scottish reports found by their year have no brackets around it: 2003 SC 171 (2.2.1).');
    else if (report && !report[3] && report[1] !== '[' && report[2] >= 1900) out.push('This series is found by its year, so the year goes in square brackets: [1932] AC 562 (2.1.1).');
    if (r.neutral.length && r.court) out.push('The court is left out of the draft, because the neutral citation names it (2.1.3).');
    if (r.date && (r.neutral.length || r.report)) out.push('The date is left out of the draft. It\u2019s only for a case with no neutral citation and no report (2.1.4).');
    return out.join(' ');
  }

  // Above the draft. No full stop is added, so say when one is needed.
  const LABEL = 'OSCOLA style (check before you file). To end a footnote with it, add a full stop.';

  const api = { LABEL, caseName, neutralCitation, lawReport, court, date, pinpoint, parts, citation, citationColumn, pinpointColumn, missing, check };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CitationOscola = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
