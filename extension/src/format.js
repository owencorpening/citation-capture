// Citation Capture: citation cleanup, court abbreviations, the Bluebook-style
// string and CSV. Plain functions; loaded by popup.html and by the tests.
(function (root) {
  'use strict';

  // Reporter abbreviations, keyed by the letters and digits with dots,
  // spaces and apostrophes removed (upper case).
  const REPORTERS = {
    US: 'U.S.', SCT: 'S. Ct.', LED: 'L. Ed.', LED2D: 'L. Ed. 2d',
    F: 'F.', F2D: 'F.2d', F3D: 'F.3d', F4TH: 'F.4th',
    FSUPP: 'F. Supp.', FSUPP2D: 'F. Supp. 2d', FSUPP3D: 'F. Supp. 3d',
    FAPPX: "F. App'x", FEDAPPX: "F. App'x",
    NE: 'N.E.', NE2D: 'N.E.2d', NE3D: 'N.E.3d',
    NW: 'N.W.', NW2D: 'N.W.2d',
    SE: 'S.E.', SE2D: 'S.E.2d',
    SW: 'S.W.', SW2D: 'S.W.2d', SW3D: 'S.W.3d',
    A: 'A.', A2D: 'A.2d', A3D: 'A.3d',
    P: 'P.', P2D: 'P.2d', P3D: 'P.3d',
    SO: 'So.', SO2D: 'So. 2d', SO3D: 'So. 3d',
    CALRPTR: 'Cal. Rptr.', CALRPTR2D: 'Cal. Rptr. 2d', CALRPTR3D: 'Cal. Rptr. 3d',
    NYS2D: 'N.Y.S.2d', NYS3D: 'N.Y.S.3d',
    BR: 'B.R.', FRD: 'F.R.D.',
  };

  // Bluebook T10 state abbreviations.
  const STATES = {
    'Alabama': 'Ala.', 'Alaska': 'Alaska', 'Arizona': 'Ariz.', 'Arkansas': 'Ark.',
    'California': 'Cal.', 'Colorado': 'Colo.', 'Connecticut': 'Conn.', 'Delaware': 'Del.',
    'Florida': 'Fla.', 'Georgia': 'Ga.', 'Hawaii': 'Haw.', 'Idaho': 'Idaho',
    'Illinois': 'Ill.', 'Indiana': 'Ind.', 'Iowa': 'Iowa', 'Kansas': 'Kan.',
    'Kentucky': 'Ky.', 'Louisiana': 'La.', 'Maine': 'Me.', 'Maryland': 'Md.',
    'Massachusetts': 'Mass.', 'Michigan': 'Mich.', 'Minnesota': 'Minn.', 'Mississippi': 'Miss.',
    'Missouri': 'Mo.', 'Montana': 'Mont.', 'Nebraska': 'Neb.', 'Nevada': 'Nev.',
    'New Hampshire': 'N.H.', 'New Jersey': 'N.J.', 'New Mexico': 'N.M.', 'New York': 'N.Y.',
    'North Carolina': 'N.C.', 'North Dakota': 'N.D.', 'Ohio': 'Ohio', 'Oklahoma': 'Okla.',
    'Oregon': 'Or.', 'Pennsylvania': 'Pa.', 'Rhode Island': 'R.I.', 'South Carolina': 'S.C.',
    'South Dakota': 'S.D.', 'Tennessee': 'Tenn.', 'Texas': 'Tex.', 'Utah': 'Utah',
    'Vermont': 'Vt.', 'Virginia': 'Va.', 'Washington': 'Wash.', 'West Virginia': 'W. Va.',
    'Wisconsin': 'Wis.', 'Wyoming': 'Wyo.', 'District of Columbia': 'D.C.',
  };

  const CIRCUITS = {
    first: '1st', second: '2d', third: '3d', fourth: '4th', fifth: '5th', sixth: '6th',
    seventh: '7th', eighth: '8th', ninth: '9th', tenth: '10th', eleventh: '11th',
  };

  const squish = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();

  function reporterKey(rep) {
    return rep.replace(/[.\s'’]/g, '').toUpperCase();
  }

  // "384 US 436" -> "384 U.S. 436"; "223 N.E. 3d 1" -> "223 N.E.3d 1";
  // "2023 Ohio 2720" -> "2023-Ohio-2720". Unknown reporters are left alone.
  function normalizeCitation(cite) {
    const c = squish(cite);
    const ohio = c.match(/^(\d{4})[\s-]+Ohio[\s-]+(\d+)$/);
    if (ohio) return ohio[1] + '-Ohio-' + ohio[2];
    const m = c.match(/^(\d+)\s+(.+?)\s+(\d[\d,\s-]*)$/);
    if (!m) return c;
    const canon = REPORTERS[reporterKey(m[2])];
    return canon ? m[1] + ' ' + canon + ' ' + squish(m[3]) : c;
  }

  // Pick one citation from a parallel list: drop LEXIS and WL database cites,
  // prefer the U.S. Reports, else keep the page's first.
  function pickCitation(list) {
    const cites = (list || []).map(squish).filter(Boolean);
    const printed = cites.filter((c) => !/\bLEXIS\b|\bWL\b/.test(c));
    const pool = printed.length ? printed : cites;
    const us = pool.find((c) => / U\.? ?S\.? \d/.test(c));
    return normalizeCitation(us || pool[0] || '');
  }

  function closeUp(prefix, state) {
    // "S.D." + "N.Y." -> "S.D.N.Y."; "N.D." + "Cal." -> "N.D. Cal."
    return /^([A-Z]\.)+$/.test(state) ? prefix + state : prefix + ' ' + state;
  }

  function stateAbbr(name) {
    const n = squish(name).replace(/^the /i, '');
    return STATES[n] || null;
  }

  // Court name as a page shows it -> the court part of the parenthetical.
  // Returns '' when the reporter already names the court (U.S. Supreme Court).
  function courtAbbrev(court, citation) {
    const c = squish(court);
    const cite = squish(citation);
    if (!c) return '';
    if (/^(the )?Supreme Court( of the United States)?$/i.test(c) || /^U\.?S\.? Supreme Court$/i.test(c)) {
      return /\b(U\.S\.|S\. Ct\.|L\. Ed\.)/.test(cite) ? '' : 'U.S.';
    }
    let m = c.match(/Court of Appeals,? (?:for the )?(\w+) Circuit/i);
    if (m) {
      const k = m[1].toLowerCase();
      if (CIRCUITS[k]) return CIRCUITS[k] + ' Cir.';
      if (/^\d+(st|nd|rd|th|d)$/.test(k)) return k.replace(/nd$/, 'd').replace(/rd$/, 'd') + ' Cir.';
      if (k === 'federal') return 'Fed. Cir.';
    }
    if (/Court of Appeals,? (?:for the )?District of Columbia Circuit/i.test(c)) return 'D.C. Cir.';
    m = c.match(/^(?:United States )?Dist(?:rict|\.) Court,? (?:for the )?([NSEWMC])\.? ?D\.? (?:of )?(.+)$/i);
    if (m) {
      const st = stateAbbr(m[2]);
      if (st) return closeUp(m[1].toUpperCase() + '.D.', st);
    }
    m = c.match(/^(?:United States )?Dist(?:rict|\.) Court,? (?:for the )?(?:District of |D\.? )?(.+)$/i);
    if (m && stateAbbr(m[1])) return closeUp('D.', stateAbbr(m[1]));
    m = c.match(/^Supreme Court of (.+)$/i);
    if (m && stateAbbr(m[1])) return stateAbbr(m[1]);
    for (const [name, abbr] of Object.entries(STATES)) {
      const re = new RegExp('^(?:' + name + ' (Court of Criminal Appeals|Court of Appeals|Supreme Court)|(Court of Criminal Appeals|Court of Appeals|Supreme Court) of ' + name + ')$', 'i');
      const s = c.match(re);
      if (s) {
        const kind = (s[1] || s[2]).toLowerCase();
        if (kind === 'supreme court') return abbr;
        return abbr + (kind === 'court of criminal appeals' ? ' Crim. App.' : ' Ct. App.');
      }
    }
    // Fallback: shorten the common words and let the user finish it.
    return c
      .replace(/\bof the\b|\bof\b|\bthe\b/gi, ' ')
      .replace(/\bCourt\b/g, 'Ct.').replace(/\bAppeals\b|\bAppellate\b/g, 'App.')
      .replace(/\bCriminal\b/g, 'Crim.').replace(/\bDistrict\b/g, 'Dist.')
      .replace(/\bSupreme\b/g, 'Sup.').replace(/\bSuperior\b/g, 'Super.')
      .replace(/\bCircuit\b/g, 'Cir.').replace(/\s+/g, ' ').trim();
  }

  function yearOf(date) {
    const m = squish(date).match(/\b(1[6-9]\d\d|20\d\d)\b/);
    return m ? m[1] : '';
  }

  // "Case Name, Citation (Court Year)." A draft for the user to check.
  function bluebook({ caseName, citation, court, dateDecided }) {
    const name = squish(caseName);
    const cite = squish(citation);
    const paren = [squish(court), yearOf(dateDecided)].filter(Boolean).join(' ');
    let out = name;
    if (cite) out += (out ? ', ' : '') + cite;
    if (paren) out += (out ? ' ' : '') + '(' + paren + ')';
    return out ? out + '.' : '';
  }

  const HEADERS = ['Timestamp', 'Case name', 'Citation', 'Court', 'Date decided',
    'Matter / section', 'Source URL', 'Full Bluebook-style string'];

  function matterLabel(matter, section) {
    return [squish(matter), squish(section)].filter(Boolean).join(' — ');
  }

  function toRow(capture) {
    return [capture.timestamp, capture.caseName, capture.citation, capture.court,
      capture.dateDecided, matterLabel(capture.matter, capture.section), capture.url,
      bluebook(capture)].map((v) => (v == null ? '' : String(v)));
  }

  // CSV cell: quoted, and a leading = + - @ is defused so a spreadsheet
  // never runs it as a formula.
  function csvCell(v) {
    let s = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function toCsv(captures) {
    const lines = [HEADERS, ...captures.map(toRow)].map((r) => r.map(csvCell).join(','));
    return lines.join('\r\n') + '\r\n';
  }

  const api = { normalizeCitation, pickCitation, courtAbbrev, yearOf, bluebook,
    HEADERS, matterLabel, toRow, toCsv, squish };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CitationFormat = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
