// Sectionmark: UK cases and legislation in OSCOLA style, typed by hand. A draft for the user to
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

  // --- UK legislation (2.4, 2.5), type 'uklaw' ---
  // lawTitle, lawYear, lawNumber and lawPart: "Eggs and Chicks (England)
  // Regulations", "2009", "SI 2009/2163" and "reg 7(2)". Nothing is in italics (2.4.1).
  const COURT_RULES = /^(?:CPR|RSC|CCR|CrPR|FPR)\b/; // cited with no SI number or year (2.5.3)
  const COURT_RULES_NAME = /^(?:the )?(?:(?:Civil|Criminal|Family) Procedure Rules|Rules of the Supreme Court|County Court Rules)\b/i;
  const SI_NUMBER = /^(?:SI|SSI|SR|SR & O) \d{4}\/\d+/;
  // The unit a bare number is taken to be, by the last of these words in the title.
  const UNIT_OF = { act: 's', measure: 's', regulations: 'reg', order: 'art', rules: 'r' };

  function lawKind(title, number) {
    const words = title.match(/\b(?:Act of (?:Sederunt|Adjournal)|Act|Measure|Regulations|Order|Rules)\b/gi) || [];
    const last = (words[words.length - 1] || '').toLowerCase();
    if (COURT_RULES.test(title)) return { court: true };
    if (/^Explanatory Notes\b/i.test(title)) return { unit: 'para' }; // 2.4.4
    return { unit: UNIT_OF[last], act: /^(?:act|measure)$/.test(last) && !SI_NUMBER.test(number),
      si: SI_NUMBER.test(number) || /^(?:regulations|order|rules|act of .*)$/.test(last) };
  }

  // No comma before the year, and no "the" before an Act (2.4.1). The guide's
  // Quick Reference Guide keeps "The" on a statutory instrument, so that stays.
  function lawTitle(s) {
    const t = dropStops(s).replace(/,\s*(?=\d{4}$)/, ' ').replace(/,$/, '');
    return lawKind(t, '').act ? t.replace(/^the\s+/i, '') : t;
  }
  const lawYear = (s) => dropStops(s).replace(/^\((.*)\)$/, '$1');

  // "S.I. 2019 No. 855" is "SI 2019/855" (2.5.1); "(2007 asp 7)" is "asp 7"
  // (2.4.7); "41 Geo. 3, c. 90" is "41 Geo 3 c 90" (2.4.3). The rest is as typed.
  function lawNumber(s) {
    const n = dropStops(s).replace(/^\(([^()]*)\)$/, '$1').replace(/[,;]$/, '');
    let m = n.match(/^(SSI|SI|SR\s?(?:&|and)\s?O|SR)?\s*(\d{4})\s*(?:\/|No)\s*(\d+)\b\s*(.*)$/i);
    if (m) {
      const series = !m[1] ? 'SI' : /o$/i.test(m[1]) ? 'SR & O' : m[1].toUpperCase();
      const welsh = m[4].match(/^\(?(W|Cy)\s*(\d+)\)?$/i); // the Welsh number (2.5.4)
      const rest = welsh ? '(' + (/^w$/i.test(welsh[1]) ? 'W' : 'Cy') + ' ' + welsh[2] + ')' : m[4];
      return series + ' ' + m[2] + '/' + m[3] + (rest ? ' ' + rest : '');
    }
    m = n.match(/^(?:\d{4}\s+)?(asp|asc|dsc|anaw|dccc|nawm|mccc)\s*(\d+)$/i);
    if (m) return m[1].toLowerCase() + ' ' + Number(m[2]);
    return n.replace(/(^|,?\s)(?:chapter|cap|ch|c)\s*(?=\d+$)/i, (all, before) => (before ? ' ' : '') + 'c ');
  }

  // The title with its year, unless the title already ends with it.
  function lawName(c) {
    const title = lawTitle(c.lawTitle);
    const year = lawYear(c.lawYear);
    return !year || new RegExp('(?:^|\\s)' + year.replace(/\W/g, '\\$&') + '(?: \\([^()]*\\))?$').test(title) ? title : (title + ' ' + year).trim();
  }

  // The abbreviations of 2.4.2, 2.4.5 and 2.5.2: [one, several, what may be typed].
  const UNITS = [['sub-s', 'sub-ss', 'sub-?sections?|sub-?ss?'], ['subpara', 'subparas', 'sub-?paragraphs?|sub-?paras?'], ['para', 'paras', 'paragraphs?|paras?'],
    ['s', 'ss', 'sections?|sects?|secs?|ss?|\u00a7+'], ['sch', 'schs', 'schedules?|scheds?|schs?'], ['pt', 'pts', 'parts?|pts?'], ['art', 'arts', 'articles?|arts?'],
    ['reg', 'regs', 'regulations?|regs?'], ['r', 'rr', 'rules?|rr?'], ['cl', 'cls', 'clauses?|cls?']];
  const UNIT = new RegExp('(^|[\\s,;])(?:' + UNITS.map((u) => '(' + u[2] + ')').join('|') + ')(?=[\\s\\d(])\\s*(?=(\\S+))', 'gi');
  const NUMBER = /^\(\w{1,5}\)|^\(?(?:\d|[A-Z]{1,5}\d*[A-Z]*(?![a-z])|[ivxlc]+\b)/; // 7(2), (a), 1B, A1, IV

  // "1(1) and 4(3)" is several and "1(1) and (2)" is one: a number in brackets
  // counts only when the first one is in brackets too.
  function several(numbers) {
    const list = numbers.split(/\s*(?:[,;&\u2013]|\band\b|\bor\b)\s*/).filter(Boolean);
    return list.filter((n) => list[0][0] === '(' || n[0] !== '(').length > 1;
  }

  // "section 1(1), 4 (3)" is "ss 1(1), 4(3)"; "section 5, subsection (1)" is
  // "s 5(1)"; "schedule 1 paragraph 2" is "sch 1, para 2". A bare number gets
  // the unit that fits the title.
  function lawPart(typed, { unit, court: rules } = {}) {
    let s = dropStops(typed).replace(/^(?:[,;]|at\b)\s*/i, '').replace(/[,;]$/, '').replace(/\s*&\s*/g, ' and ');
    if (rules) return s.replace(/^(?:rules?|r)\s*(?=\d)/i, '').replace(/^Order\b/i, 'Ord').replace(/^(Ord \w+),? (?:rule|r) /i, '$1 r ');
    s = s.replace(/(\b\d\w*|\))\s+(?=\()/g, '$1') // 4 (3)
      .replace(/(\d[A-Z]*|\))\s*(?:[-\u2013\u2014]|\bto\b)\s*(?=[\d(])/g, '$1\u2013');
    if (unit && /^(?:\d|[A-Z]\d)/.test(s)) s = unit + ' ' + s;
    const found = [...s.matchAll(UNIT)].filter((m) => NUMBER.test(m[m.length - 1]));
    if (!found.length) return s;
    let out = s.slice(0, found[0].index);
    found.forEach((m, i) => {
      const numbers = s.slice(m.index + m[0].length, i + 1 < found.length ? found[i + 1].index : undefined).trim();
      const [one, many] = UNITS[m.slice(2, 2 + UNITS.length).findIndex(Boolean)];
      const inside = i && /^(?:sub-s|para|subpara)$/.test(one) && numbers[0] === '(' && /[\d)A-Z],?$/.test(out) && /\bs [^ ]+$/.test(out);
      if (inside) out = out.replace(/,$/, '') + numbers;
      else out += (!out ? '' : /[\dA-Z)]$/.test(out) ? ', ' : ' ') + (several(numbers.replace(/\s*(?:[,;&]|\band|\bor)$/, '')) ? many : one) + ' ' + numbers;
    });
    return out;
  }

  function readLaw(c) {
    const number = lawNumber(c.lawNumber);
    const name = lawName(c);
    const kind = lawKind(name, number);
    return { name, number, kind, part: lawPart(c.lawPart, kind) };
  }

  // Title and year; then ", SI 2019/855", or any other number in brackets; then
  // a comma and the part. Rules of court have no comma: "CPR 5.2(1)(b)".
  function lawCitation(c) {
    const { name, number, kind, part } = readLaw(c);
    const out = [name, number && !SI_NUMBER.test(number) && '(' + number + ')'].filter(Boolean).join(' ');
    return [out, SI_NUMBER.test(number) && number].filter(Boolean).join(', ') + (part ? (out || number ? (kind.court ? ' ' : ', ') : '') + part : '');
  }

  const endYear = (name) => Number((name.match(/\b(\d{4})(?: \([^()]*\))?$/) || [])[1]) || 0;

  function lawMissing(c) {
    const { name, number, kind, part } = readLaw(c);
    if (!lawTitle(c.lawTitle)) return name || number || part ? ['title'] : [];
    if (kind.court || COURT_RULES_NAME.test(name)) return [];
    return [!/\b\d{4}\b/.test(name) && 'year', kind.si && !SI_NUMBER.test(number) && 'SI number'].filter(Boolean);
  }

  function lawCheck(c) {
    const { name, number, kind, part } = readLaw(c);
    const out = [];
    const year = endYear(name);
    const typedYear = lawYear(c.lawYear);
    if (!name) return '';
    if (typedYear && !/^\d{4}$/.test(typedYear)) out.push('Type the year in four figures, such as 1998.');
    if (COURT_RULES_NAME.test(name)) out.push('OSCOLA cites these rules by initials, with no year or SI number: type CPR, CrPR, FPR, RSC or CCR as the title (2.5.3).');
    if (kind.court && (number || typedYear)) out.push('Rules of court have no year or SI number in OSCOLA (2.5.3). Clear those boxes.');
    if (/\b\d{4},? (?:ss?|sections?|schs?|schedules?|regs?|regulations?|arts?|articles?|rr?|rules?|paras?|paragraphs?|pts?|parts?) \d/i.test(name)) out.push('The title has a section or other part in it. Move that to its own box.');
    if (/\b(?:act|measure|regulations|order|rules)\b/.test(name)) out.push('OSCOLA uses capitals for the major words of a title, such as Human Rights Act (2.4.1).');
    const si = number.match(/^(?:SI|SSI|SR|SR & O) (\d{4})\//);
    if (si && year && Number(si[1]) !== year) out.push('The year in the title, ' + year + ', isn\u2019t the one in ' + number + '. Check both.');
    if (/^SI /.test(number) && /\((?:Scotland|Northern Ireland)\)|^Act of (?:Sederunt|Adjournal)/.test(name)) out.push('If the Scottish Parliament\u2019s number is meant, type SSI, and for a Northern Ireland statutory rule, SR (2.5.5, 2.5.6).');
    if (/^\d+$/.test(number)) out.push(kind.si ? 'Type the whole number, such as SI 2019/855.' : 'Say what the number is, such as asp ' + number + ' (2.4.7).');
    if (/^(?:\d{4} )?c \d+$/.test(number)) out.push('OSCOLA gives a chapter number only for an older Act, with the regnal year: 41 Geo 3 c 90 (2.4.3).');
    if (kind.act && !number && /\(Scotland\) Act/.test(name) && year >= 1999) out.push('If this is an Act of the Scottish Parliament, add its number, such as asp 7 (2.4.7).');
    if (kind.act && !number && /\(Wales\)/.test(name) && year >= 2008) out.push('If this was made in Wales, add its number: nawm for a Measure, anaw or asc for an Act (2.4.6).');
    if (/ Act \(Northern Ireland\) \d{4}$/.test(name) && year <= 1972) out.push('For an Act of the former Parliament of Northern Ireland, OSCOLA has (NI) in the title (2.4.8).');
    if (/ Act \(NI\) \d{4}$/.test(name) && year >= 1998) out.push('For an Act of the Northern Ireland Assembly, OSCOLA has (Northern Ireland) in the title (2.4.8).');
    if (/ of /.test(part)) out.push('Type the larger part first, such as sch 1, para 2.');
    if (!kind.court && /^\(?\d/.test(part)) out.push('Say what the number is: s, sch, reg, art, r or para (2.4.2, 2.5.2).');
    return out.join(' ');
  }
  const isLaw = (c) => c.type === 'uklaw';

  // Above the draft. No full stop is added, so say when one is needed.
  const LABEL = 'OSCOLA style (check before you file). To end a footnote with it, add a full stop.';

  const api = { LABEL, caseName, neutralCitation, lawReport, court, date, pinpoint, lawTitle, lawYear, lawNumber, lawPart, lawName,
    parts: (c) => (isLaw(c) ? [{ text: lawCitation(c) }].filter((p) => p.text) : parts(c)),
    citation: (c) => (isLaw(c) ? lawCitation(c) : citation(c)),
    citationColumn: (c) => (isLaw(c) ? lawNumber(c.lawNumber) : citationColumn(c)),
    pinpointColumn: (c) => (isLaw(c) ? readLaw(c).part : pinpointColumn(c)),
    missing: (c) => (isLaw(c) ? lawMissing(c) : missing(c)),
    check: (c) => (isLaw(c) ? lawCheck(c) : check(c)) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CitationOscola = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
