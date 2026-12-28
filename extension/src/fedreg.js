// Rules, proposed rules and notices in the Federal Register, typed by the user,
// and the draft citation. Type 'fedreg': regName, regVolume, regPage, regDate,
// regKind ('' or 'proposed') and regCfr. Nothing is read from a page.
//
// Sources, both read Dec 27, 2026:
//   LII     Basic Legal Citation (Cornell LII, 2026), § 2-420, Special Case 1:
//           the name first, and where the rule will be in the C.F.R., or what it
//           changes there, in parentheses. law.cornell.edu/citation/2-400
//   Indigo  The Indigo Book 2.0, R19.4 and the note after R19.5: "(to be codified
//           at 47 C.F.R. pt. 64)", and "(proposed Oct. 23, 2020)" for a proposed
//           rule. indigobook.github.io/versions/indigobook-2.0.html
// Both print page numbers with a comma (67,450) and without (28760), so the page
// stays as typed. LII has no form for a federal proposed rule.
(function (root) {
  'use strict';
  const squish = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  // Asked for when it is needed: format.js loads this file first.
  const format = () => (typeof module !== 'undefined' && module.exports ? require('./format.js') : root.CitationFormat);

  const REPORTER = '(?:Fed(?:eral|\\.)?\\s*Reg(?:ister|\\.)?|F\\.?\\s?R\\.?)';
  const WHOLE = new RegExp('^(?:(.*\\S),\\s+)?(\\d+)\\s+' + REPORTER + '\\s+(?:at\\s+|pp?\\.\\s*)?(\\d[\\d,]*(?:(?:\\s*[-\\u2013]\\s*|\\s+)\\d[\\d,]*)*)(.*)$', 'i');
  const PROPOSED = /^proposed\s+(?:on\s+)?/i;

  const isFedReg = (capture) => !!capture && capture.type === 'fedreg';

  // A whole citation, such as "Name, 90 Fed. Reg. 28760 (July 1, 2025) (to be
  // codified at 8 C.F.R. pt. 1)": the parts it has, or null. A web address at
  // the end is left out. Anything else it can't place, and it isn't read at all.
  function parse(text) {
    const m = squish(text).match(WHOLE);
    if (!m) return null;
    const out = { regVolume: m[2], regPage: page(m[3]) };
    if (m[1]) out.regName = m[1];
    let rest = m[4].replace(/,?\s*https?:\/\/\S+$/i, '').trim();
    const loose = rest.match(/^,?\s*([^()]+?)\.?$/);
    const first = rest.match(/^\(([^()]*)\)\s*/);
    const day = squish(loose ? loose[1] : first ? first[1] : '');
    if (format().fullDate(day) || new RegExp('^(?:proposed (?:on )?)?\\d{4}$', 'i').test(day)) {
      Object.assign(out, { regDate: date(day), regKind: PROPOSED.test(day) ? 'proposed' : '' });
      rest = loose ? '' : rest.slice(first[0].length);
    }
    const last = rest.match(/^\((.+)\)\.?$/);
    if (last) out.regCfr = place(last[1]);
    return last || /^\.?$/.test(rest) ? out : null;
  }

  // "p. 28760" and "43,911 - 43,912" lose the word and the spaces.
  function page(typed) {
    return squish(typed).replace(/^(?:at\s+|pp?\.?\s*(?=\d))/i, '').replace(/(\d)\s*[-\u2013]\s*(?=\d)/g, '$1-').replace(/[,.]$/, '');
  }
  function date(typed) {
    const d = squish(typed).replace(/^\((.*)\)$/, '$1').replace(PROPOSED, '');
    return format().fullDate(d) || d;
  }
  // A C.F.R. citation is tidied. Your own words ("revising 20 C.F.R. § 401.85") stay.
  function place(typed) {
    const p = squish(typed).replace(/^\((.*)\)$/, '$1').replace(/^to be codified (?:at|in)\s+/i, '');
    const code = format().tidyCode({ type: 'case', codeSection: p });
    return code.type === 'regulation' ? format().codeCitation(code) : p;
  }

  // The typed boxes, tidied. A whole citation in one of the first three fills them all.
  function tidy(capture) {
    const whole = parse(capture.regName) || parse(capture.regVolume) || parse(capture.regPage);
    const c = { ...capture, ...whole };
    if (whole && !whole.regName && parse(capture.regName)) c.regName = '';
    return { type: 'fedreg', regName: squish(c.regName).replace(/,$/, ''),
      regVolume: squish(c.regVolume).replace(/^vol(?:ume|\.)?\s*/i, '').replace(new RegExp('\\s*' + REPORTER + '$', 'i'), ''),
      regPage: page(c.regPage), regDate: date(c.regDate), regKind: c.regKind === 'proposed' || PROPOSED.test(squish(c.regDate).replace(/^\(/, '')) ? 'proposed' : '', regCfr: place(c.regCfr) };
  }

  // "90 Fed. Reg. 28760", with no name or date.
  function reporter(capture) {
    const { regVolume, regPage } = tidy(capture);
    return regVolume || regPage ? [regVolume, 'Fed. Reg.', regPage].filter(Boolean).join(' ') : '';
  }

  function citation(capture) {
    const { regName, regDate, regKind, regCfr } = tidy(capture);
    const day = [regDate && regKind, regDate].filter(Boolean).join(' ');
    return [[regName, reporter(capture)].filter(Boolean).join(', '), day && '(' + day + ')',
      regCfr && '(' + (/^\d/.test(regCfr) ? 'to be codified at ' : '') + regCfr + ')'].filter(Boolean).join(' ');
  }

  function missing(capture) {
    const c = tidy(capture);
    return [!c.regName && 'name', !/^\d+$/.test(c.regVolume) && 'volume number', !/^\d/.test(c.regPage) && 'page number',
      !format().fullDate(c.regDate) && 'full date'].filter(Boolean);
  }

  // Volume 1 was 1936, and there is one a year: 90 is 2025.
  function check(capture) {
    const { regVolume, regDate, regCfr } = tidy(capture);
    const year = Number(format().yearOf(regDate));
    const volume = /^\d+$/.test(regVolume) ? Number(regVolume) : 0;
    if (year && volume && volume + 1935 !== year) return 'Volume ' + volume + ' of the Federal Register is from ' + (volume + 1935) + ', but the date is in ' + year + '. Check both.';
    if (/^\d+ C\.F\.R\. § [\d-]+$/.test(regCfr)) return 'C.F.R. section numbers have a point, like 64.1. For a whole part, type pt. before the number.';
    return '';
  }

  const api = { isFedReg, parse, tidy, reporter, citation, missing, check };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CitationFedReg = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
