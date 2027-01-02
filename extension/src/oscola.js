// Sectionmark: UK and EU legislation, and UK, EU and Strasbourg cases, in OSCOLA style, typed by hand. A draft for the user to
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
    if ([c.caseName, c.neutralCitation, c.lawReport].some((s) => looksEu(squish(s)))) out.push('This looks like an EU or Strasbourg case. Choose EU or Strasbourg case (OSCOLA).');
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
    ['recital', 'recitals', 'recitals?'], ['reg', 'regs', 'regulations?|regs?'], ['r', 'rr', 'rules?|rr?'], ['cl', 'cls', 'clauses?|cls?']];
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

  // --- EU and Strasbourg cases (4.4.2, 4.4.4), type 'eucase' ---
  // caseName; euNumber, "C-403/03" or "31443/96"; ecli; euStage, "(Merits)
  // (Judgment) [GC]" or "Opinion of AG Wathelet"; euReport; euDate; euPinpoint.
  // The fifth edition cites an EU case by its ECLI and a Strasbourg one by its
  // application number. A report is the fourth edition's way (2.6.2, 2.7.1:
  // www.law.ox.ac.uk/sites/default/files/migrated/oscola_4th_edn_hart_2012.pdf,
  // both read Dec 27, 2026), so it is used only when the other is missing.
  const hyphens = (s) => squish(s).replace(/[\u2010-\u2015\u2212]/g, '-');
  const DASH = '[-\u2010-\u2015\u2212]';
  const AND = '\\s*(?:,\\s*(?:and\\s)?|&|\\band\\b)\\s*';
  const APP = '\\d+\\/\\d\\d\\b';
  const APPS = APP + '(?:' + AND + APP + ')*';
  const EU_LETTER = '[CTF]\\s?' + DASH + '?\\s?';
  const EU_CASES = '(?:' + EU_LETTER + ')?\\d+(?:\\/\\d\\d\\b)?(?:' + AND + '(?:' + EU_LETTER + ')?' + APP + ')*(?:\\s(?:P|PPU|RENV|REV|R|SA|AJ|DEP|OST)\\b)*';
  const EU_ECLI = /\b(?:ECLI:)?(EU:([CTF]):(\d{4}):\d+)\b/i;
  const EU_REPORT = /(?:[[(]\d{4}[\])]|\b\d{4})\s(?:\d+\s)?(?:ECR|CMLR)\b/;
  const ECHR_REPORT = /(?:\(\d{4}\)\s\d+\sEHRR\s(?:SE\s?)?\d+|\(\d{4}\)\sSeries A,?\sno\.?\s\d+(?:-[A-Z])?|\bECHR\s\d{4}[-\u2010-\u2015][IVXL]+(?:\s\d+)?)/;

  // "Case C\u2011403/03" is C-403/03 and "Application no. 31443/96" is
  // 31443/96. A short number with no letter could be either court's, so that
  // one keeps the word typed with it.
  function euNumber(s) {
    let t = hyphens(s).replace(/^\((.*)\)$/, '$1').replace(/[,;.]$/, '');
    const said = t.match(/^(?:(?:joined )?(cases?)|(?:ECtHR )?(app(?:lication|n)?s?)\b\.?)\s*(?:nos?\b\.?)?\s*/i) || t.match(/^nos?\b\.?\s*/i);
    if (said) t = t.slice(said[0].length);
    t = t.replace(/^Request No\.? /i, '').replace(/\s*&\s*/g, ' and ').replace(/\b([CTF])(?:\s?-\s?(?=\d)|\s?(?=\d+\/\d\d\b))/gi, (m, letter) => letter.toUpperCase() + '-');
    return said && /^\d{1,3}\/\d\d$/.test(t) ? (said[1] ? 'Case ' : said[2] ? 'App No ' : '') + t : t;
  }
  const bareNumber = (n) => n.replace(/^(?:Case|App No) /, '');

  // "ECLI:EU:C:2005:446" is EU:C:2005:446 (4.4.2).
  const ecli = (s) => hyphens(s).replace(/^ECLI:\s*(?=\w)/i, '').replace(/[,;.]$/, '').replace(/^\w+(?::\w+)+$/, (e) => e.toUpperCase());

  // "Merits, Judgment, Grand Chamber" is "(Merits) (Judgment) [GC]" (4.4.4), and
  // "Opinion of Advocate General Wathelet" is "Opinion of AG Wathelet" (4.4.2).
  function euStage(s) {
    const t = dropStops(s);
    const ag = t.match(/^(?:Opinion of )?(?:Mr |Mrs |Ms )?(?:AG|Advocate[ -]General) (.+)$/i);
    if (ag) return 'Opinion of AG ' + ag[1];
    const all = (t.match(/\([^()]*\)|\[[^[\]]*\]|[^,;()[\]]+/g) || []).map((p) => squish(p.replace(/^[[(]|[\])]$/g, ''))).filter(Boolean)
      .map((p) => (/^(?:GC|Grand Chamber)$/i.test(p) ? '[GC]' : /^Committee$/i.test(p) ? '[Committee]' : '(' + p[0].toUpperCase() + p.slice(1) + ')'));
    return [...all.filter((p) => p[0] === '('), ...all.filter((p) => p[0] === '[')].join(' ');
  }

  const euPinpoint = (typed, stage) => (/^Opinion of AG/.test(stage)
    ? { text: squish(typed).replace(/^(?:at\s+)?(?:points?|paras?|paragraphs?|\u00a7+)?\s*/i, '').replace(/[[\]]/g, '').replace(/(\d)\s*[-\u2013\u2014]\s*(?=\d)/g, '$1\u2013')
      .replace(/^(?=\d)/, () => (/\d.*(?:[,\u2013]|and).*\d/.test(typed.replace(/-/g, '\u2013')) ? 'points ' : 'point ')), point: true }
    : pinpoint(squish(typed).replace(/^\u00a7+\s*/, 'para '), true));

  // Which court: 'eu', 'echr', or '' when nothing typed says.
  function euCourt({ number, id, report, stage, date: day }) {
    if (/^CE:ECHR:/.test(id)) return 'echr';
    if (id || /^[CTF]-|^Case /.test(number) || /^Opinion of AG/.test(stage)) return 'eu';
    if (/^App No |^P16-|\d{4,}\/\d\d/.test(number)) return 'echr';
    if (EU_REPORT.test(report)) return 'eu';
    if (report || stage || day) return 'echr';
    return number ? 'eu' : '';
  }

  function readEu(c) {
    const r = { number: euNumber(c.euNumber), id: ecli(c.ecli), stage: euStage(c.euStage), report: lawReport(c.euReport), date: date(c.euDate) };
    r.from = euCourt(r);
    r.pin = euPinpoint(c.euPinpoint, r.stage);
    return r;
  }
  const manyNumbers = (n) => /\d\s*(?:,|and\b).*\d/.test(n);

  function euParts(c) {
    const { number, id, stage, report, date: day, from, pin } = readEu(c);
    const name = caseName(c.caseName);
    const n = bareNumber(number);
    let before = '';
    let rest;
    if (from === 'eu') {
      before = n && (manyNumbers(n) ? 'Joined Cases ' : 'Case ') + n;
      rest = [id || report, stage].filter(Boolean).join(', ');
    } else {
      const app = n && 'ECtHR ' + (/^P16-/.test(n) ? 'Request No ' : manyNumbers(n) ? 'App Nos ' : 'App No ') + n;
      rest = [stage, app || report, (app || !report) && day && '(' + (app ? '' : 'ECtHR, ') + day + ')'].filter(Boolean).join(' ');
    }
    if (pin.text) rest += (rest && pin.point ? ', ' : rest && pin.pages && !rest.endsWith(')') ? ', ' : rest ? ' ' : '') + pin.text;
    return [{ text: before + (before && (name || rest) ? ' ' : '') }, { text: name, italic: true }, { text: (name && rest ? ' ' : '') + rest }].filter((p) => p.text);
  }

  function euMissing(c) {
    const { number, id, stage, report, date: day, from, pin } = readEu(c);
    if (!(squish(c.caseName) || number || id || stage || report || day || pin.text)) return [];
    if (!from) return ['case number and ECLI, or application number and date'];
    if (from === 'eu') return [!number && 'case number', (!id || !EU_ECLI.test(id)) && 'ECLI'].filter(Boolean);
    if (!number && report) return [];
    return [!number && 'application number', !day && 'date'].filter(Boolean);
  }

  const COURT_LETTERS = { C: 'the Court of Justice', T: 'the General Court', F: 'the Civil Service Tribunal' };
  const caseYear = (n) => { const m = n.match(/\/(\d\d)\b/); return m ? Number(m[1]) + (m[1] >= '50' ? 1900 : 2000) : 0; };
  const looksUk = (s) => new RegExp('\\b\\d{4}\\b[\\])]?\\s*' + CODE + '\\s*\\d', 'i').test(squish(s));
  const looksEu = (s) => EU_ECLI.test(s) || EU_REPORT.test(s) || ECHR_REPORT.test(s) || /\bECtHR\b|\bEHRR\b|\bCE:ECHR:/.test(s);

  function euCheck(c) {
    const { number, id, stage, report, date: day, from } = readEu(c);
    const out = [];
    const n = bareNumber(number);
    if ([c.caseName, c.euNumber, c.ecli, c.euReport].some(looksUk)) out.push('That has a UK neutral citation in it. For a UK case, choose UK case (OSCOLA).');
    if (/\bCommission Decision\b/i.test([c.euNumber, c.euStage, c.euDate].join(' ')) || /^(?:IV|COMP|AT|M)[/.]/i.test(n)) out.push('Sectionmark doesn\u2019t draft decisions of either Commission (4.4.3, 4.4.5). See the guide.');
    if (from === 'eu') {
      const e = id.match(EU_ECLI);
      const letter = (n.match(/^([CTF])-/) || [])[1];
      if (id && !e) out.push(/^[A-Z]{2}:/.test(id) && !/^EU:/.test(id) ? 'That ECLI is from a national court. This type is for the EU\u2019s courts and Strasbourg only.' : '\u201c' + id + '\u201d doesn\u2019t look like an EU court\u2019s ECLI, such as EU:C:2005:446.');
      if (n && !(caseYear(n) && new RegExp('^' + EU_CASES + '$').test(n))) out.push('\u201c' + n + '\u201d doesn\u2019t look like an EU case number, such as C-403/03.');
      if (e && letter && e[2] !== letter) out.push(letter + '- is a case number of ' + COURT_LETTERS[letter] + ', and EU:' + e[2] + ' is an ECLI of ' + COURT_LETTERS[e[2]] + '. Check both.');
      if (e && caseYear(n) > Number(e[3])) out.push('The case number is from ' + caseYear(n) + ' and the ECLI from ' + e[3] + '. Check both.');
      if (!letter && caseYear(n) >= 1990) out.push('EU case numbers since 1989 start with C-, T- or F- (4.4.2). If this is a Strasbourg application, add its date and clear the ECLI.');
      if (letter && caseYear(n) && caseYear(n) < 1989) out.push('Case numbers from before 1989 have no C- (4.4.2).');
      if (id && report) out.push('The report is left out of the draft, because the fifth edition cites EU cases by ECLI (4.4.2).');
      if (day) out.push('The date is left out of the draft. OSCOLA gives it for a Strasbourg case only (4.4.4).');
      if (stage && !/^Opinion of AG/.test(stage)) out.push('(Judgment), [GC] and the like are for Strasbourg cases (4.4.4). For an EU case, use that box only for an Advocate General\u2019s opinion.');
    } else if (from === 'echr') {
      if (id) out.push('The ECLI is left out of the draft. OSCOLA cites a Strasbourg case by its application number and date (4.4.4).');
      if (n && !new RegExp('^(?:' + APPS + '|P16-\\d{4}-\\d+)$').test(n)) out.push('\u201c' + n + '\u201d doesn\u2019t look like an application number, such as 31443/96.');
      if (n && report) out.push('The report is left out of the draft, because the fifth edition cites a Strasbourg case by its application number (4.4.4).');
      if (!n && report && !/Commission Decision|\b(?:DR|CD|YB)\b/.test(report)) out.push('This is the fourth edition\u2019s form (2.7.1). The fifth uses the application number and date instead (4.4.4).');
      if (!n && report && day) out.push('The date is left out of the draft, because the report has the year.');
      if (n && !/^P16-/.test(n) && !/\((?:[^()]*\b)?(?:Judgment|Decision)\b/i.test(stage)) out.push('Say what it is, (Judgment) or (Decision), with [GC] for the Grand Chamber or [Committee] for three judges (4.4.4).');
    }
    return out.join(' ');
  }

  // A whole citation pasted in one box, as { boxes } for all of them, or null.
  // It reads the guide's forms, and those the two courts use themselves:
  // "judgment of 12 July 2005, Schempp, C-403/03, EU:C:2005:446, paragraph 19"
  // and "Broniowski v. Poland [GC], no. 31443/96, \u00a7 5". loose: also take a bare
  // "no. 31443/96", which a US docket number can look like.
  const PIN = /(?:^|[\s,;])((?:points?|paras?\.?|paragraphs?|\u00a7+|at(?= \[?\d))\s*\[?\d[\d\s,[\]\u2013\u2014-]*(?:(?:and|to)\s\[?\d[\d\s,[\]\u2013\u2014-]*)*|\[\d+\][\d\s,[\]\u2013\u2014-]*(?:and \[\d+\])?)/i;
  function readEuCase(text, loose) {
    const s = squish(text).replace(/\.$/, '');
    if (/Commission Decision/i.test(s) || looksUk(s)) return null;
    const trim = (x) => squish(x).replace(/^[\s,;:(]+|[\s,;:(]+$/g, '');
    const pinOf = (x) => trim((x.match(PIN) || [])[1] || '');
    const boxes = (name, more) => (name && /[a-z]/i.test(name) ? { caseName: name, euNumber: '', ecli: '', euStage: '', euReport: '', euDate: '', euPinpoint: '', ...more } : null);

    const id = s.match(EU_ECLI);
    const numbered = s.match(new RegExp('\\(?\\b(?:Joined )?Cases? (' + EU_CASES + ')\\)?', 'i')) || (id || loose ? s.match(new RegExp('\\(?\\b([CTF]\\s?' + DASH + '\\s?' + EU_CASES.replace('(?:' + EU_LETTER + ')?', '') + ')\\)?')) : null);
    const ecr = !id && s.match(/(?:\[\d{4}\]|\b\d{4})\s(?:\d+\s)?(?:ECR|CMLR)\s.*?(?=,\s*(?:Opinion|paras?\b|points?\b|\u00a7)|\s\[\d+\]|$)/);
    if (numbered && (id || ecr || loose || /[CTF]/i.test(numbered[1]))) {
      const cite = id || ecr;
      const without = (from, to) => { // the text between, with the case number taken out
        const a = numbered.index;
        return a >= from && a < to ? s.slice(from, a) + ' ' + s.slice(a + numbered[0].length, to) : s.slice(from, to);
      };
      let name = without(0, cite ? cite.index : s.length);
      const tail = cite ? without(cite.index + cite[0].length, s.length) : '';
      const ag = (cite ? tail : name).match(/Opinion of (?:AG|Advocate[ -]General) ([^,[]+)/i);
      const pin = pinOf(cite ? tail : name);
      if (!cite) name = name.replace(PIN, '').replace(ag ? ag[0] : /$^/, '');
      name = trim(name).replace(/^(?:Judgment|Order) of (?:the (?:General )?Court of )?\d{1,2} [A-Z][a-z]+ \d{4},?\s*/i, '');
      return boxes(trim(name), { euNumber: euNumber((/^\d/.test(numbered[1]) ? 'Case ' : '') + numbered[1]), ecli: id ? id[1].toUpperCase() : '', euReport: ecr ? ecr[0] : '', euStage: ag ? euStage(ag[0]) : '', euPinpoint: pin });
    }

    const app = s.match(new RegExp('\\(?(?:\\bECtHR\\s)?\\bApp(?:lication|n)?s?\\b\\.?\\s*(?:nos?\\b\\.?)?\\s*(' + APPS + ')', 'i')) || s.match(/(?:\bECtHR\s)?\bRequest No\.?\s(P16-\d{4}-\d+)/i) ||
      (loose || /\bECtHR\b|\bECHR\b/.test(s) ? s.match(new RegExp(',?\\s\\(?nos?\\b\\.?\\s(' + APPS + ')', 'i')) : null);
    const report = s.match(ECHR_REPORT);
    const cite = app || report;
    if (!cite) return null;
    let name = trim(s.slice(0, cite.index).replace(/^CASE OF /i, ''));
    // The brackets at the end of the name are the stage, but "(No 2)" is the name's.
    const stage = [];
    for (let m; (m = name.match(/\s*(\(([^()]*)\)|\[([^[\]]*)\])$/)) && !/^nos?\b/i.test(m[2] || ''); name = name.slice(0, m.index)) stage.unshift(m[1]);
    const tail = s.slice(cite.index + cite[0].length);
    const day = app && tail.match(/\(?(?:ECtHR,?\s)?(\d{1,2} [A-Z][a-z]+ \d{4})\)?/);
    return boxes(trim(name), { euNumber: app ? euNumber((app[1].length < 7 && app[1][0] !== 'P' ? 'App No ' : '') + app[1]) : '', euReport: report ? report[0] : '',
      euStage: euStage(stage.join(' ')), euDate: day ? day[1] : '', euPinpoint: pinOf(day ? tail.replace(day[0], ' ') : tail) });
  }
  const isEu = (c) => c.type === 'eucase';
  const euColumn = (c) => { const r = readEu(c); return [bareNumber(r.number), r.id, r.report].filter(Boolean).join(', '); };
  const euCourtName = (c) => { const r = readEu(c); const e = (r.id.match(EU_ECLI) || [])[2] || r.number[0]; return r.from === 'echr' ? 'ECtHR' : { C: 'CJEU', T: 'GC' }[r.from && e] || ''; };

  // --- EU legislation (4.4.1, 2.4.9), type 'eulaw' ---
  // euLawName, the whole name with its number: "Council Directive 2002/60/EC of
  // 27 June 2002 laying down ..."; euOj, "[2002] OJ L192/27"; euLawPart, "art 6";
  // euShort, "Rome I". Nothing is in italics. Read Dec 27, 2026, with 2.6.1 of
  // the fourth edition (address below), which adds that a part follows the OJ
  // reference and a comma. Neither edition has a form for a recital, so the word is written out.
  const ACT_WORD = '(Regulation|Directive|Decision|Recommendation|Opinion|Guideline)';
  const ACT = new RegExp('^((?:[\\w\u2019\'-]+ ){0,8}?)' + ACT_WORD + '\\s*(\\([^()]*\\)\\s*)?(No\\s*)?(\\d+)/(\\d+)((?:/[A-Z]+)*)(?![\\w/])', 'i');
  const EU_ACT = new RegExp('^(?:[\\w\u2019\'-]+ ){0,8}?(?:' + ACT_WORD + '|Treaty|Treaties|Protocol|Charter|Agreement|Convention)\\b', 'i');
  const DAY = '(\\d{1,2})[./](\\d{1,2})[./](\\d{4})';
  const OJ = new RegExp('\\(?(?:[[(](\\d{4})[\\])]\\s|^(\\d{4})\\s)?\\bO\\.?\\s?J\\.?,?\\s*(?:[[(](\\d{4})[\\])]\\s*)?(?:' +
    '(?:Eng(?:lish)?\\.?\\s)?Spec(?:ial)?\\.?\\sEd(?:n|ition)?\\b\\.?,?\\s*(?:(\\d{4})(?:\\s?\\(?[IVX]+\\)?)?,?\\s)?(?:pp?\\.?\\s?)?(\\d+)' + // [1968] OJ Spec Ed 302
    '|([LCS])\\.?\\s?(\\d+\\s?[A-Z]?)(?:\\s?/\\s?(\\d+)|,?\\s(?:of\\s)?' + DAY + ',?\\spp?\\.?\\s?(\\d+)(?:\\s?[-\u2013]\\s?\\d+)?)' + // L192/27, or EUR-Lex's "L 192, 20.9.2002, p. 27\u201346"
    '|([LC]),?\\s(?:(?:C/)?\\d{4}/\\d+,\\s)?' + DAY + '(?:,?\\sELI:?\\s\\S+)?)\\)?', 'i'); // L 17.4.2024, or EUR-Lex's "L, 2024/1083, 17.4.2024"
  const OJ_WHOLE = /^\[\d{4}\] OJ (?:Spec Ed \d+|[LCS]\d+[A-Z]?\/\d+|[LC] \d{1,2}\.\d{1,2}\.\d{4})$/;
  const AMENDED = /^as amended by /;
  const ASSIMILATED = /^Assimilated\b/i;

  // Any way of writing it, in the guide's form. For an assimilated act, the
  // statutory instrument that amended it goes here instead (2.4.9).
  function euOj(s) {
    const t = squish(s).replace(/[,;.]$/, '');
    const si = t.replace(/^(?:,\s*)?as amended by\s+/i, '');
    if (/^S\.?\s?I\.?\s?\d{4}/i.test(si)) return 'as amended by ' + si.split(/\s*(?:,|&|\band\b)\s*/).filter(Boolean).map(lawNumber).join(', ').replace(/, (?=[^,]*$)/, ' and ');
    const m = t.match(OJ);
    if (!m || squish(t.replace(m[0], ''))) return t;
    const year = m[1] || m[2] || m[3] || m[4] || m[11] || m[16];
    return (year ? '[' + year + '] ' : '') + 'OJ ' + (m[5] ? 'Spec Ed ' + m[5] : m[6] ? m[6].toUpperCase() + m[7].replace(/\s/g, '').toUpperCase() + '/' + (m[8] || m[12])
      : m[13].toUpperCase() + ' ' + Number(m[14]) + '.' + Number(m[15]) + '.' + m[16]);
  }
  const ojYear = (oj) => Number((oj.match(/^\[(\d{4})\]/) || [])[1]) || 0;
  const actYear = (name) => Number((name.match(/\bof \d{1,2} [A-Z][a-z]+ (\d{4})\b/) || [])[1]) || 0;

  // Which half of 1984/2003 is the year: the one that is the year of the act,
  // else of the year after, when it was published. 0 when neither or both are.
  function yearHalf(a, b, year) {
    const is = (n, y) => (n.length === 4 ? Number(n) === y : n.length === 2 && y < 2000 && Number(n) === y - 1900);
    for (const y of year ? [year, year + 1] : []) if (is(a, y) !== is(b, y)) return is(a, y) ? 1 : 2;
    return 0;
  }

  // The name as on the first page of the act (4.4.1). EUR-Lex prints the start in
  // capitals, and "(Text with EEA relevance)" after it. The year comes second in
  // a regulation's number before 2015 and first in every other; "Decision No
  // 1364/2006/EC", of Parliament and the Council, is as printed.
  function euLawName(s, oj) {
    let t = dropStops(s).replace(/\s*\(Text with EEA relevance\)/i, '').replace(/,$/, '');
    if (/^(?:[A-Z]{3,} )*(?:REGULATION|DIRECTIVE|DECISION|RECOMMENDATION|OPINION|GUIDELINE)\b/.test(t)) {
      t = t.replace(/\b(?:AND )?OF THE\b/g, (w) => w.toLowerCase()).replace(/\b(?:REGULATION|DIRECTIVE|DECISION|RECOMMENDATION|OPINION|GUIDELINE|ASSIMILATED|COUNCIL|COMMISSION|DELEGATED|IMPLEMENTING|FRAMEWORK|EUROPEAN|PARLIAMENT|CENTRAL|BANK)\b/g, (w) => w[0] + w.slice(1).toLowerCase());
    }
    const m = t.match(ACT);
    if (!m) return t;
    const [all, before, word, domain, no, a, b, after] = m;
    const half = yearHalf(a, b, actYear(t) || ojYear(oj || ''));
    const year = Number(half === 1 ? a : b);
    const regulation = /^regulation$/i.test(word);
    const first = regulation ? year >= 2015 && year < 2100 : true;
    const swap = half && (regulation || !no) && (half === 1) !== first;
    const newStyle = half && year >= 2015 && year < 2100 && domain;
    return before + word + (domain ? ' ' + domain.trim() : '') + ' ' + (no && !newStyle ? 'No ' : '') + (swap ? b + '/' + a : a + '/' + b) + after + t.slice(all.length);
  }

  const euLawPart = (typed) => lawPart(squish(typed).replace(/\brec(?:ital)?(s?)\b\.?\s*(?=\(?\d)/gi, (all, s) => 'recital' + s.toLowerCase() + ' ')
    .replace(/(recitals? |(?:,|and|to|[-\u2013])\s?)\((\d+)\)/g, (all, before, n, at, whole) => (/^recital/.test(whole) ? before + n : all)), { unit: 'art' });
  const euShort = (s) => squish(s).replace(/^\(?["'\u2018\u201c](.*)["'\u2019\u201d]\)?$/, '$1');

  function readLawEu(c) {
    const oj = euOj(c.euOj);
    return { name: euLawName(c.euLawName, oj), oj, part: euLawPart(c.euLawPart), short: euShort(c.euShort) };
  }
  function euLawCitation(c) {
    const { name, oj, part, short } = readLawEu(c);
    const out = [name, oj].filter(Boolean).join(AMENDED.test(oj) ? ', ' : ' ');
    return [[out, part].filter(Boolean).join(', '), short && '(\u2018' + short + '\u2019)'].filter(Boolean).join(' ');
  }
  // For later citations: "Rome I, art 6", or "Council Reg 1206/2001, art 17(1)".
  // name is the user's own. shown: the first citation has given that name.
  function euLawShort(c, name) {
    const r = readLawEu(c);
    const m = r.name.match(ACT);
    const number = m ? m[1] + ({ regulation: 'Reg', directive: 'Dir' }[m[2].toLowerCase()] || m[2]) + ' ' + m[5] + '/' + m[6] + m[7] : '';
    const use = squish(name) || r.short || number;
    return use && { name: use, rest: r.part ? ', ' + r.part : '', shown: use === r.short || use === number };
  }

  function euLawMissing(c) {
    const { name, oj, part, short } = readLawEu(c);
    if (!(name || oj || part || short)) return [];
    return [!name && 'title', new RegExp('^(?:[\\w\u2019\'-]+ ){0,8}?' + ACT_WORD + '\\b', 'i').test(name) && !/\d\/\d|\bNo \d/.test(name) && 'number of the act',
      !ASSIMILATED.test(name) && !OJ_WHOLE.test(oj) && 'Official Journal reference'].filter(Boolean);
  }

  function euLawCheck(c) {
    const { name, oj } = readLawEu(c);
    const out = [];
    if (!name) return '';
    const year = actYear(name);
    const published = ojYear(oj);
    const m = name.match(ACT);
    if (/\(Case (?:IV|COMP|AT|M)\b|\sv\s/.test(name)) out.push('Sectionmark doesn\u2019t draft the Commission\u2019s competition and merger decisions, which are cited as cases (4.4.3). See the guide.');
    else if (!EU_ACT.test(name)) out.push('Start with the kind of act and its number, as on its first page, such as Council Directive 2002/60/EC (4.4.1). For a UK Act, choose UK Act or SI (OSCOLA).');
    if (m && year && !yearHalf(m[5], m[6], year) && m[5] !== m[6]) out.push('Neither half of ' + m[5] + '/' + m[6] + ' is the year of the act, ' + year + '. Check both.');
    if (year && published && (published < year || published > year + 1)) out.push('The act is from ' + year + ' and the Official Journal reference from ' + published + '. Check both.');
    const day = oj.match(/ [LC] (\d+)\.(\d+)\.(\d{4})$/);
    if (day && Number(day[3]) !== published && published) out.push('The two years in the Official Journal reference differ. Check both.');
    if (day && Number(day[3]) * 100 + Number(day[2]) < 202310) out.push('Before October 2023 the reference has the issue and first page, such as [2015] OJ L327/1, not the date (4.4.1).');
    if (/ [LC]\d+[A-Z]?\/\d+$/.test(oj) && published >= 2024) out.push('Since October 2023 the reference has the date of publication, such as [2024] OJ L 17.4.2024, not an issue and page (4.4.1).');
    if (/^Retained\b/i.test(name)) out.push('The fifth edition writes Assimilated, not Retained, for the UK\u2019s version (2.4.9).');
    if (ASSIMILATED.test(name) && oj && !AMENDED.test(oj)) out.push('For an assimilated act, OSCOLA gives the UK statutory instrument that amended it, not the Official Journal (2.4.9).');
    if (!ASSIMILATED.test(name) && AMENDED.test(oj)) out.push('If this is the UK\u2019s version, start its name with Assimilated (2.4.9). If not, give the Official Journal reference.');
    return out.join(' ');
  }

  // A whole citation pasted in one box, as { boxes } for all of them, or null.
  function readEuLaw(text) {
    let s = squish(text).replace(/\.$/, '');
    if (!EU_ACT.test(s) || /^(?:Joined )?Cases?\b|\(Case |\sv\.?\s/i.test(s)) return null;
    const named = s.match(/\s*\((?:["\u2018\u201c]([^\u2019\u201d"]+)["\u2019\u201d]|'([^']+)')\)$/);
    if (named) s = s.slice(0, named.index);
    const cite = s.match(OJ) || (ASSIMILATED.test(s) && s.match(/,?\sas amended by (?:(?:,|\sand)?\s?S\.?I\.?\s\d{4}\/\d+)+/i));
    if (!cite) return null;
    return { euLawName: euLawName(s.slice(0, cite.index).replace(/[\s,]+$/, ''), euOj(cite[0])), euOj: euOj(cite[0]),
      euLawPart: euLawPart(s.slice(cite.index + cite[0].length).replace(/^[\s,]+/, '')), euShort: named ? named[1] || named[2] : '' };
  }
  const isEuLaw = (c) => c.type === 'eulaw';

  // Above the draft. No full stop is added, so say when one is needed.
  const LABEL = 'OSCOLA style (check before you file). To end a footnote with it, add a full stop.';

  const api = { LABEL, label: () => LABEL, caseName, neutralCitation, lawReport, court, date, pinpoint, lawTitle, lawYear, lawNumber, lawPart, lawName, euNumber, ecli, euStage, readEuCase, euCourtName, euLawName, euOj, euShort, euLawShort, readEuLaw,
    parts: (c) => (isEuLaw(c) ? [{ text: euLawCitation(c) }].filter((p) => p.text) : isEu(c) ? euParts(c) : isLaw(c) ? [{ text: lawCitation(c) }].filter((p) => p.text) : parts(c)),
    citation: (c) => (isEuLaw(c) ? euLawCitation(c) : isEu(c) ? euParts(c).map((p) => p.text).join('') : isLaw(c) ? lawCitation(c) : citation(c)),
    citationColumn: (c) => (isEuLaw(c) ? readLawEu(c).oj : isEu(c) ? euColumn(c) : isLaw(c) ? lawNumber(c.lawNumber) : citationColumn(c)),
    pinpointColumn: (c) => (isEuLaw(c) ? readLawEu(c).part : isEu(c) ? readEu(c).pin.text : isLaw(c) ? readLaw(c).part : pinpointColumn(c)),
    missing: (c) => (isEuLaw(c) ? euLawMissing(c) : isEu(c) ? euMissing(c) : isLaw(c) ? lawMissing(c) : missing(c)),
    check: (c) => (isEuLaw(c) ? euLawCheck(c) : isEu(c) ? euCheck(c) : isLaw(c) ? lawCheck(c) : check(c)) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CitationOscola = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
