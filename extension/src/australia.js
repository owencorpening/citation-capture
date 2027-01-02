// Sectionmark: Australian cases, typed by hand. A draft for the user to check. Nothing
// here uses the US rules in format.js. Sources, all read Jan 2, 2027, what isn't covered
// and what nobody has checked yet: docs/evaluations/australia.md.
//   AGLC: the Australian Guide to Legal Citation, 4th edition (2018), free to read from its
//     publisher, whose site refused an automated visit. So the rules, with their numbers
//     in AGLC, are from university libraries' guides to it.
//   Courts: New South Wales Supreme Court Practice Note SC Gen 20 and the Federal Court's
//     GPN-AUTH ask for the neutral citation and the authorised report. The form is the one
//     in the Judicial Commission of NSW's Civil Trials Bench Book.
// AGLC: "Mabo v Queensland (No 2) (1992) 175 CLR 1, 42", never both (2.2.2, 2.3.1).
// Courts: "Mabo v Queensland (No 2) [1992] HCA 23; (1992) 175 CLR 1 at 42".
(function (root) {
  'use strict';
  const O = typeof module !== 'undefined' && module.exports ? require('./oscola.js') : root.CitationOscola;
  const squish = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  const courts = (c) => c.auForm === 'courts';

  // No full stops in abbreviations. Only the first party on each side (2.1.1); R when the
  // Crown comes first (2.1.4). AGLC writes Re for "In the matter of" (2.1.8); the courts'
  // own titles have it in full.
  function caseName(name, asCourts) {
    const s = O.lawReport(name).replace(/\s(?:vs|versus)\s/gi, ' v ').replace(/^(?:Regina|Rex|The (?:King|Queen)|R) v /i, 'R v ')
      .replace(/,?\s(?:and|&)\s(?:another|others|anor|ors)(?=$|\sv\s|\s\()/gi, '');
    return asCourts ? s : s.replace(/^(?:in re|in the matter of|re)\b:?\s+/i, 'Re ');
  }

  // "2020 h.c.a. 5" is "[2020] HCA 5". The family courts' letters are mixed.
  const MIXED = ['FamCA', 'FamCAFC', 'FedCFamC1A', 'FedCFamC1F', 'FedCFamC2F', 'FedCFamC2G'];
  const NEUTRAL = /^[[(]?(\d{4})[\])]?,?\s*([a-z](?:\.?\s?[a-z]){1,9}?\.?(?:C[12][AFG])?)\s*(?:No\.?\s*)?(\d+)$/i;
  function neutralCitation(s) {
    const t = squish(s).replace(/[.,;]$/, '');
    const m = t.match(NEUTRAL);
    if (!m) return t;
    const code = m[2].replace(/[.\s]/g, '');
    return '[' + m[1] + '] ' + (MIXED.find((x) => x.toLowerCase() === code.toLowerCase()) || code.toUpperCase()) + ' ' + m[3];
  }

  // "(1992) 175 C.L.R. 1" is "(1992) 175 CLR 1" (2.2.1 to 2.2.4).
  const SERIES = ['CLR', 'FCR', 'NSWLR', 'ALR', 'ALJR', 'FLR', 'VR', 'Qd R', 'SASR', 'WAR', 'Tas R', 'ACTLR', 'NTLR', 'A Crim R'];
  const lawReport = (s) => O.lawReport(s).replace(/ ([A-Za-z][A-Za-z ]*) (?=\d+$)/, (m, x) =>
    ' ' + (SERIES.find((k) => k.replace(/ /g, '').toLowerCase() === x.replace(/ /g, '').toLowerCase()) || x) + ' ');

  // What the draft cites: AGLC takes the report if there is one.
  function read(c) {
    const neutral = neutralCitation(c.auNeutral);
    const report = lawReport(c.auReport);
    return { neutral, report, cites: courts(c) ? [neutral, report].filter(Boolean) : [report || neutral].filter(Boolean) };
  }

  // Paragraphs are in square brackets, and pages aren't (1.1.6, 2.2.5, 2.3.1). A bare number is a
  // paragraph with a neutral citation in the draft, else a page. AGLC shortens pages, 77-8 but
  // 115-16; the courts print them both ways, so there they stay whole. A judge in round brackets
  // stays at the end. null when it isn't numbers.
  function pinpoint(c) {
    const typed = squish(c.auPin).replace(/^(?:,|at)\s*/i, '');
    if (!typed) return { text: '' };
    const [, body, judge] = typed.match(/^(.*?)((?:\s*\([^()]*\))?)$/);
    const said = body.match(/^(para(?:graph)?s?|pages?|pp?)\b\.?\s*(?=[\d[])/i);
    const paras = said ? /^para/i.test(said[1]) : read(c).cites[0] === read(c).neutral;
    const end = (a, b) => (b.length < a.length ? a.slice(0, a.length - b.length) + b : b);
    const short = (a, b) => {
      if (a.length !== b.length) return b;
      let i = 0;
      while (a[i] === b[i] && i < b.length - 1) i++;
      return i === b.length - 1 && b.length > 1 && b[i - 1] === '1' ? b.slice(i - 1) : b.slice(i);
    };
    const out = body.slice(said ? said[0].length : 0).split(/\s*[,;&]\s*|\s+and\s+/).filter(Boolean).map((t) => {
      if (/^\d+ \[\d+\]$/.test(t)) return t; // a page and its paragraph
      const m = t.match(/^(\[?)(\d+)\]?(?:\s*(?:[-\u2013\u2014]|\bto\b)\s*\[?(\d+)\]?)?$/);
      if (!m) return null;
      const last = m[3] && end(m[2], m[3]);
      if (paras || m[1]) return '[' + m[2] + ']' + (last ? '\u2013[' + last + ']' : '');
      return m[2] + (last ? '\u2013' + (courts(c) ? last : short(m[2], last)) : '');
    });
    const odd = !out.length || out.includes(null);
    return { text: (odd ? body : out.join(', ')) + (judge ? ' ' + judge.trim() : ''), odd };
  }

  // The name in italics, "v" included, and no comma after it. There is no full stop at the
  // end: AGLC's footnotes have one (1.1.4) and its bibliographies don't.
  function parts(c) {
    const name = caseName(c.caseName, courts(c));
    const pin = pinpoint(c).text;
    const cites = read(c).cites.join('; ');
    const rest = cites + (pin ? (courts(c) ? ' at ' : cites ? ', ' : '') + pin : '');
    return [{ text: name, italic: true }, { text: (name && rest ? ' ' : '') + rest }].filter((p) => p.text);
  }
  const citation = (c) => parts(c).map((p) => p.text).join('');

  const missing = (c) => (squish(c.auNeutral) || squish(c.auReport) || !(squish(c.caseName) || squish(c.auPin)) ? [] : ['medium neutral citation or law report']);

  // Things to check before saving, in words; '' when nothing looks odd.
  function check(c) {
    const out = [];
    const { neutral, report } = read(c);
    const n = neutral.match(/^\[(\d{4})\] (\w+) \d+$/);
    const r = report.match(/^([[(])(\d{4})[\])] (?:(\d+) )?([A-Za-z][A-Za-z ]*) \d+$/);
    if (n && /^(?:UK[A-Z]+|EW[A-Z]+|CSIH|CSOH|HCJAC|NICA)$/.test(n[2])) out.push('That looks like a UK court. If it is, choose UK case (OSCOLA).');
    else if (n && /^(?:SCC|(?:AB|BC|MB|NB|NL|NS|ON|PE|QC|SK|YK)(?:CA|SC|KB|QB))$/.test(n[2])) out.push('That looks like a Canadian court. If it is, choose Canadian case (COAL).');
    else if (n && Number(n[1]) < 1990 && n[2] !== 'HCA') out.push('Apart from the High Court\u2019s, neutral citations began in the 1990s. Check that the court gave this one.');
    else if (neutral && !n) out.push('\u201c' + neutral + '\u201d doesn\u2019t look like a neutral citation, such as [2020] HCA 5. A report and the paragraph have their own boxes.');
    if (r && !r[3] && /^[A-Z]{3,}$/.test(r[4]) && !SERIES.includes(r[4])) out.push('\u201c' + report + '\u201d may be a neutral citation. If it is, move it to its own box.');
    if (report && !r) out.push('\u201c' + report + '\u201d doesn\u2019t look like one law report, such as (1992) 175 CLR 1 or [2000] 2 Qd R 346.');
    if (r && r[1] === '[' && (/^(?:CLR|FCR|ALR|ALJR)$/.test(r[4]) || (/^(?:VR|NSWLR)$/.test(r[4]) && Number(r[2]) >= 2000))) out.push('The ' + r[4] + ' is numbered by volume, so the year goes in round brackets: (' + r[2] + ').');
    if (r && r[1] === '(' && !r[3]) out.push('With no volume number, the year goes in square brackets: [' + r[2] + '].');
    if (pinpoint(c).odd) out.push('Type only numbers for the page or paragraph, such as 42 or [12]\u2013[14]. A judge can follow in round brackets.');
    if (!courts(c) && /\sv R$/.test(caseName(c.caseName))) out.push('When the Crown is the second party, AGLC writes The King or The Queen in full.');
    if (/[[(]\d{4}[\])] /.test(squish(c.caseName))) out.push('The name has a citation in it. Move that to its own box.');
    return out.join(' ');
  }

  const LABEL = { '': 'AGLC style (check before you file)', courts: 'NSW and Federal Court style (check before you file)' };

  const api = { caseName, neutralCitation, lawReport, parts, citation, missing, check, label: (c) => LABEL[c.auForm] || LABEL[''],
    citationColumn: (c) => [read(c).neutral, read(c).report].filter(Boolean).join('; '), pinpointColumn: (c) => pinpoint(c).text };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CitationAustralia = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
