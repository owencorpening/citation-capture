// Sectionmark: Canadian cases with a neutral citation, typed by hand. A draft for the
// user to check. Nothing here uses the US rules in format.js or OSCOLA's in oscola.js.
// Every rule is from a free source, read Jan 1, 2027; docs/evaluations/canada.md has
// them all, which court wants which form, and what isn't covered:
//   COAL: the Canadian Open Access Legal Citation Guide (2024 CanLIIDocs 830), which the
//     appeal courts of British Columbia and Saskatchewan point to. CanLII refused an
//     automated visit, so the rules are from its editors' reference sheet, the COAL
//     Diamond Guide (guides.library.ubc.ca/ld.php?content_id=38117192), and Queen's
//     University's pages on its sections 6.1.1 and 6.2
//     (guides.library.queensu.ca/legalcitation-COAL/cite-case-with-neutral-citation).
//   ON: the Court of Appeal for Ontario's Reference Guide for Citation Practices
//     (ontariocourts.ca/coa/how-to-proceed-court/practice-directions-guidelines/reference-guide-citation).
//   NS: the Nova Scotia Court of Appeal's directive on neutral citations
//     (courts.ns.ca/courts/court-of-appeal/practice-directives-court-of-appeal).
// COAL writes "R v Jordan, 2016 SCC 27 at para 32." ON and NS write "Smith v. Jones,
// 2006 NSCA 435, at paras. 34 and 36-39": full stops, and a comma before "at".
(function (root) {
  'use strict';
  const squish = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  const stops = (c) => c.caForm === 'stops';

  // COAL: no full stop after v, c (French names) or R; every other one stays, as in
  // "Radonna Investments Ltd. v Rubin" (6.2). ON and NS: "v.", and "R. v." is how the
  // courts that write "v." print the Crown.
  function caseName(name, withStops) {
    const s = squish(name).replace(/,$/, '').replace(/\s(?:vs?|versus)\.?\s/g, ' v ');
    const crown = /(^|\s[vc] )R\.?(?=$| [vc] )/g;
    return withStops ? s.replace(crown, '$1R.').replace(/ v /g, ' v. ') : s.replace(/ c\. /g, ' c ').replace(crown, '$1R');
  }

  // Year, the court's letters, number: "[2016] S.C.C. 27" is "2016 SCC 27".
  function neutralCitation(s) {
    const t = squish(s).replace(/[.,;]$/, '');
    const m = t.match(/^[[(]?(\d{4})[\])]?,?\s*((?:[a-z]\.?\s?){2,12}?)\s*(?:No\.?\s*)?(\d+)\b(.*)$/i);
    if (!m) return t;
    const letters = m[2].replace(/[.\s]/g, '');
    return m[1] + ' ' + (/^canlii$/i.test(letters) ? 'CanLII' : letters.toUpperCase()) + ' ' + m[3] + m[4];
  }

  // "paras. 4 to 6, [9]" is "4-6, 9", with several: true. null when it isn't paragraph numbers.
  function paragraphs(typed) {
    const s = squish(typed).replace(/^,?\s*at\s+/i, '').replace(/^(?:para(?:graph)?s?\b\.?|\u00b6+)\s*/i, '').replace(/[[\]]/g, '').replace(/[.,;]$/, '')
      .replace(/(\d)\s*(?:[-\u2013\u2014]|\bto\b)\s*(?=\d)/g, '$1-').replace(/\s*(?:,\s*)?(?:&|\band\b)\s*/g, ' and ').replace(/\s*[,;]\s*/g, ', ');
    return /^\d+(?:-\d+)?(?:(?:, | and )\d+(?:-\d+)?)*$/.test(s) ? { text: s, several: /\D/.test(s) } : null;
  }

  function pinpoint(c) {
    const typed = squish(c.caPara);
    if (!typed) return '';
    const p = paragraphs(typed);
    return p ? 'at ' + (p.several ? 'paras' : 'para') + (stops(c) ? '. ' : ' ') + p.text : 'at ' + typed.replace(/^,?\s*at\s+/i, '');
  }

  // The name in italics, "v" included (ON; COAL 6.2), then a comma. COAL's examples
  // end with a full stop, and Ontario's don't.
  function parts(c) {
    const name = caseName(c.caseName, stops(c));
    const neutral = neutralCitation(c.caNeutral);
    const pin = pinpoint(c);
    let rest = [neutral, pin].filter(Boolean).join(stops(c) ? ', ' : ' ');
    if (rest && name) rest = ', ' + rest;
    if (neutral && !stops(c)) rest += '.';
    return [{ text: name, italic: true }, { text: rest }].filter((p) => p.text);
  }
  const citation = (c) => parts(c).map((p) => p.text).join('');

  const missing = (c) => (squish(c.caNeutral) || !(squish(c.caseName) || squish(c.caPara)) ? [] : ['neutral citation']);

  // Things to check before saving, in words; '' when nothing looks odd.
  function check(c) {
    const out = [];
    const n = neutralCitation(c.caNeutral);
    const m = n.match(/^(\d{4}) (\w+) \d+(.*)$/);
    if (/ CanLII /.test(n)) out.push('That is a CanLII number, not a neutral citation. Without a neutral citation the court and any report are needed too, and Sectionmark doesn\u2019t draft that.');
    else if (m && /^(?:UK[A-Z]+|EW[A-Z]+|CSIH|CSOH|HCJAC|NICA)$/.test(m[2])) out.push('That looks like a UK court. If it is, choose UK case (OSCOLA).');
    else if (m && /^(?:HCA|FCAFC|NSWCA|NSWSC|VSCA?|QCA|WASCA?|SASCA?)$/.test(m[2])) out.push('That looks like an Australian court. Sectionmark doesn\u2019t cover Australia.');
    else if (m && Number(m[1]) < 1998) out.push('Canadian courts began to give neutral citations in 1998. Check this one.');
    else if (n && !m) out.push('\u201c' + n + '\u201d doesn\u2019t look like a neutral citation, such as 2016 SCC 27. A report, such as [2016] 1 SCR 631, isn\u2019t one.');
    if (m && /\bpara|\bat\b|,/.test(m[3])) out.push('Type only the neutral citation there. The paragraph has its own box, and reports aren\u2019t covered.');
    if (squish(c.caPara) && !paragraphs(c.caPara)) out.push('With a neutral citation, cite the paragraph: type its number, such as 32 or 4-6.');
    if (/\d{4} [A-Z]{2,} \d/.test(squish(c.caseName))) out.push('The name has a citation in it. Move that to its own box.');
    return out.join(' ');
  }

  const LABEL = { '': 'COAL style (check before you file)', stops: 'Ontario and Nova Scotia appeal court style (check before you file)' };

  const api = { caseName, neutralCitation, parts, citation, missing, check, label: (c) => LABEL[c.caForm] || LABEL[''],
    citationColumn: (c) => neutralCitation(c.caNeutral), pinpointColumn: pinpoint };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CitationCanada = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
