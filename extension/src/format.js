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

  const STATE_REPORTER = new RegExp('^(?:' + Object.values(STATES).map((a) => a.replace(/[.\s]/g, '').toUpperCase()).join('|') +
    ')(?:ST|APP)?(?:2D|3D|4TH|5TH)?$');
  function stateReporter(key) { return STATE_REPORTER.test(key); }
  // T10 place names in case names, longest first ("West Virginia" before "Virginia").
  const STATE_RE = Object.entries(STATES).filter(([name, abbr]) => name !== abbr).sort((a, b) => b[0].length - a[0].length)
    .map(([name, abbr]) => [new RegExp('(^|[\\s(,])' + name + '(?=$|[\\s),])', 'g'), abbr]);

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
    const canon = REPORTERS[reporterKey(m[2])] || stateReporterName(reporterKey(m[2]));
    return canon ? m[1] + ' ' + canon + ' ' + squish(m[3]) : c;
  }

  // A state's own reporter in Bluebook form, from its key: "CAL3D" -> "Cal. 3d",
  // "NY2D" -> "N.Y.2d", "OHIOST3D" -> "Ohio St. 3d", "CALAPP4TH" -> "Cal. App.
  // 4th". A series closes up after single capitals (N.Y.2d), else takes a space.
  function stateReporterName(key) {
    if (!stateReporter(key)) return '';
    const abbrs = Object.values(STATES).sort((a, b) => b.length - a.length);
    const state = abbrs.find((a) => key.startsWith(a.replace(/[.\s]/g, '').toUpperCase()));
    if (!state) return '';
    const rest = key.slice(state.replace(/[.\s]/g, '').length).match(/^(ST)?(APP)?(2D|3D|4TH|5TH)?$/);
    if (!rest) return '';
    let name = state + (rest[1] ? ' St.' : '') + (rest[2] ? ' App.' : '');
    if (rest[3]) name += (/(?:^|\s)(?:[A-Z]\.)+$/.test(name) ? '' : ' ') + rest[3].toLowerCase();
    return name;
  }

  // Reporters by kind, keyed like REPORTERS (see reporterKey).
  const FEDERAL = new Set(['F', 'F2D', 'F3D', 'F4TH', 'FSUPP', 'FSUPP2D', 'FSUPP3D', 'FAPPX', 'FEDAPPX', 'BR', 'FRD']);
  // West's regional reporters, and its two single-state ones (Cal. Rptr., N.Y.S.).
  const REGIONAL_ONLY = new Set(['A', 'A2D', 'A3D', 'NE', 'NE2D', 'NE3D', 'NW', 'NW2D', 'SE', 'SE2D', 'SW', 'SW2D', 'SW3D',
    'P', 'P2D', 'P3D', 'SO', 'SO2D', 'SO3D']);
  const REGIONAL = new Set([...REGIONAL_ONLY, 'CALRPTR', 'CALRPTR2D', 'CALRPTR3D', 'NYS', 'NYS2D', 'NYS3D']);
  const SCOTUS_UNOFFICIAL = new Set(['SCT', 'LED', 'LED2D']);
  // A state's own reporter: its Bluebook abbreviation, maybe with "St." or
  // "App." and a series ("N.Y.", "Cal. 3d", "Ohio St. 3d", "Cal. App. 4th").
  const NEVER = /\bLEXIS\b|\bWL\b|\bA\.\s?L\.\s?R\./; // database cites and A.L.R. annotations

  // How good a citation is to cite: 0 best. Specialty reporters (U.S.P.Q.,
  // Media L. Rep., Cal. Comp. Cases ...) and anything unknown come last.
  function citationRank(cite) {
    if (NEVER.test(cite)) return 9;
    if (/^\d{4}-[A-Za-z.]+-\d+$/.test(cite)) return 2; // public-domain cite, e.g. 2023-Ohio-2720
    const m = cite.match(/^(\d+)\s+(.+?)\s+(\d[\d,\s-]*)$/);
    if (!m) return 8;
    const key = reporterKey(m[2]);
    if (key === 'US') return 0;
    if (FEDERAL.has(key)) return 1;
    if (stateReporter(key)) return 2;
    if (REGIONAL.has(key)) return 3;
    if (SCOTUS_UNOFFICIAL.has(key)) return 4;
    return 8;
  }

  // Pick one citation from a parallel list: the U.S. Reports, then a federal
  // reporter, then the state's official reporter, then the regional one (P.2d,
  // N.E.). LEXIS and WL cites, A.L.R. annotations and specialty reporters are
  // used only when the page lists nothing else. Ties keep the page's order.
  function pickCitation(list) {
    const cites = (list || []).map(squish).filter(Boolean).map(normalizeCitation);
    if (!cites.length) return '';
    let best = cites[0];
    for (const c of cites) if (citationRank(c) < citationRank(best)) best = c;
    return best;
  }

  // The regional reporter cite (P.2d, N.E.2d ...) of a state case, when the
  // page lists one besides the official cite the Citation field holds; ''
  // otherwise. Cal. Rptr. and N.Y.S. aren't regional.
  function pickRegional(list) {
    const cites = (list || []).map(squish).filter(Boolean).map(normalizeCitation);
    const official = pickCitation(cites);
    const regional = cites.find((c) => {
      const m = c.match(/^(\d+)\s+(.+?)\s+(\d[\d,\s-]*)$/);
      return m && REGIONAL_ONLY.has(reporterKey(m[2]));
    });
    return regional && regional !== official ? regional : '';
  }

  // Bluebook Table T6 (words in case names) and T10 (place names), as used
  // in citations. Each entry: the word's forms, then the abbreviation.
  const T6 = [
    ['Academy', 'Acad.'], ['Administrative|Administration', 'Admin.'], ['Administrator', "Adm'r"], ['Administratrix', "Adm'x"],
    ['America|American', 'Am.'], ['And', '&'], ['Associate', 'Assoc.'], ['Association', "Ass'n"], ['Atlantic', 'Atl.'],
    ['Authority', 'Auth.'], ['Automobile|Automotive', 'Auto.'], ['Avenue', 'Ave.'], ['Board', 'Bd.'],
    ['Broadcast|Broadcasting', 'Broad.'], ['Brotherhood', 'Bhd.'], ['Brothers', 'Bros.'], ['Building', 'Bldg.'],
    ['Business', 'Bus.'], ['Casualty', 'Cas.'], ['Center|Centre', 'Ctr.'], ['Central', 'Cent.'], ['Chemical', 'Chem.'],
    ['Coalition', 'Coal.'], ['College', 'Coll.'], ['Commission', "Comm'n"], ['Commissioner', "Comm'r"],
    ['Committee', 'Comm.'], ['Communication|Communications', "Commc'n"], ['Community', 'Cmty.'], ['Company', 'Co.'],
    ['Compensation', 'Comp.'], ['Condominium', 'Condo.'], ['Congress|Congressional', 'Cong.'],
    ['Consolidated', 'Consol.'], ['Construction', 'Constr.'], ['Continental', "Cont'l"], ['Cooperative', 'Coop.'],
    ['Corporation', 'Corp.'], ['Correction|Corrections|Correctional', 'Corr.'], ['Defense', 'Def.'],
    ['Department', "Dep't"], ['Detention', 'Det.'], ['Development', 'Dev.'], ['Director', 'Dir.'], ['Discount', 'Disc.'],
    ['Distributor|Distributing', 'Distrib.'], ['District', 'Dist.'], ['Division', 'Div.'], ['East|Eastern', 'E.'],
    ['Economic|Economics|Economical|Economy', 'Econ.'], ['Education|Educational', 'Educ.'],
    ['Electric|Electrical|Electricity|Electronic', 'Elec.'], ['Engineer', "Eng'r"], ['Engineering', "Eng'g"],
    ['Enterprise', 'Enter.'], ['Entertainment', 'Ent.'], ['Environment', "Env't"], ['Environmental', 'Envtl.'],
    ['Equality', 'Equal.'], ['Equipment', 'Equip.'], ['Exchange', 'Exch.'], ['Executive', 'Exec.'], ['Executor', "Ex'r"],
    ['Executrix', "Ex'x"], ['Federal', 'Fed.'], ['Federation', "Fed'n"], ['Fidelity', 'Fid.'],
    ['Finance|Financial|Financing', 'Fin.'], ['Foundation', 'Found.'], ['General', 'Gen.'], ['Government', "Gov't"],
    ['Guaranty', 'Guar.'], ['Hospital', 'Hosp.'], ['Housing', 'Hous.'], ['Incorporated', 'Inc.'], ['Indemnity', 'Indem.'],
    ['Independent', 'Indep.'], ['Industry|Industries|Industrial', 'Indus.'], ['Information', 'Info.'],
    ['Institute|Institution', 'Inst.'], ['Insurance', 'Ins.'], ['International|Intern\\.', "Int'l"], ['Investment', 'Inv.'],
    ['Laboratory|Laboratories', 'Lab.'], ['Liability', 'Liab.'], ['Limited', 'Ltd.'], ['Litigation', 'Litig.'],
    ['Machine|Machinery', 'Mach.'], ['Maintenance', 'Maint.'], ['Management', 'Mgmt.'], ['Manufacturer', 'Mfr.'],
    ['Manufacturing', 'Mfg.'], ['Maritime', 'Mar.'], ['Market', 'Mkt.'], ['Marketing', 'Mktg.'], ['Mechanic|Mechanical', 'Mech.'],
    ['Medical|Medicine', 'Med.'], ['Memorial', "Mem'l"], ['Merchant|Merchandise|Merchandising', 'Merch.'],
    ['Metropolitan', 'Metro.'], ['Mortgage', 'Mortg.'], ['Municipal', 'Mun.'], ['Mutual', 'Mut.'], ['National', "Nat'l"],
    ['North|Northern', 'N.'], ['Northeast|Northeastern', 'Ne.'], ['Northwest|Northwestern', 'Nw.'], ['Number', 'No.'],
    ['Organization|Organizing', 'Org.'], ['Pacific', 'Pac.'], ['Partnership', "P'ship"], ['Personal|Personnel', 'Pers.'],
    ['Pharmaceutic|Pharmaceutics|Pharmaceutical', 'Pharm.'], ['Preserve|Preservation', 'Pres.'], ['Probation', 'Prob.'],
    ['Product|Products|Production', 'Prod.'], ['Professional', "Prof'l"], ['Property', 'Prop.'], ['Protection', 'Prot.'],
    ['Public', 'Pub.'], ['Publication', "Publ'n"], ['Publishing', "Publ'g"], ['Railroad', 'R.R.'], ['Railway', 'Ry.'],
    ['Refining', 'Ref.'], ['Regional', "Reg'l"], ['Rehabilitation', 'Rehab.'], ['Reproduction|Reproductive', 'Reprod.'],
    ['Resource|Resources', 'Res.'], ['Restaurant', 'Rest.'], ['Retirement', 'Ret.'], ['Road', 'Rd.'], ['Savings', 'Sav.'],
    ['School|Schools', 'Sch.'], ['Science', 'Sci.'], ['Secretary', "Sec'y"], ['Security|Securities', 'Sec.'],
    ['Service|Services', 'Serv.'], ['Shareholder', "S'holder"], ['Social', 'Soc.'], ['Society', "Soc'y"],
    ['South|Southern', 'S.'], ['Southeast|Southeastern', 'Se.'], ['Southwest|Southwestern', 'Sw.'],
    ['Steamship|Steamships', 'S.S.'], ['Street', 'St.'], ['Subcommittee', 'Subcomm.'], ['Surety', 'Sur.'],
    ['System|Systems', 'Sys.'], ['Technology', 'Tech.'], ['Telecommunication|Telecommunications', 'Telecomm.'],
    ['Telephone|Telegraph', 'Tel.'], ['Temporary', 'Temp.'], ['Township', 'Twp.'], ['Transcontinental', 'Transcon.'],
    ['Transport|Transportation', 'Transp.'], ['Trustee', 'Tr.'], ['Turnpike', 'Tpk.'], ['Uniform', 'Unif.'],
    ['University', 'Univ.'], ['Utility|Utilities', 'Util.'], ['Village', 'Vill.'], ['West|Western', 'W.'],
  ];
  const T6_RE = T6.map(([forms, abbr]) => [new RegExp('(^|[\\s(,])(?:' + forms + ')(?=$|[\\s),])', 'g'), abbr]);

  // A party name with T6 words and T10 place names abbreviated. "United States"
  // never is, and a place that is the whole party ("Arizona") stays whole.
  function abbreviateParty(party) {
    const p = squish(party);
    if (/^(the )?United States( of America)?$/i.test(p) || STATES[p]) return p;
    let out = p.replace(/\bUnited States\b/g, '\u0000');
    for (const [name, abbr] of STATE_RE) out = out.replace(name, '$1' + abbr);
    for (const [re, abbr] of T6_RE) out = out.replace(re, '$1' + abbr);
    // A lone "R." before a company word is the railroad: "Pennsylvania R. Co." -> "Pa. R.R. Co."
    // (anywhere else "R." may be someone's initial, so it's left alone).
    out = out.replace(/(^|\s)R\.(?=\s+(?:Co\.|Corp\.|Company|Corporation)(?:$|[\s,]))/g, '$1R.R.');
    return out.replace(/\u0000/g, 'United States');
  }

  // The case name as it goes in a citation: each party abbreviated by T6/T10.
  function bluebookCaseName(name) {
    return squish(name).split(/\s+v\.\s+/).map(abbreviateParty).join(' v. ');
  }

  function closeUp(prefix, state) {
    // "S.D." + "N.Y." -> "S.D.N.Y."; "N.D." + "Cal." -> "N.D. Cal."
    return /^([A-Z]\.)+$/.test(state) ? prefix + state : prefix + ' ' + state;
  }

  function stateAbbr(name) {
    const n = squish(name).replace(/^the /i, '');
    return STATES[n] || null;
  }

  // Courts whose names don't follow the usual pattern (Bluebook T1, T7). A high
  // court can be a "Court of Appeals" (N.Y., Md. before 2022, D.C.), a "Supreme
  // Judicial Court" (Mass., Me.) or a "Supreme Court of Appeals" (W. Va.); New
  // York's "Supreme Court" is a trial court.
  const COURT_EXCEPTIONS = [
    [/^(?:U\.?S\.? )?Court of Appeals,? (?:for the )?(?:D\.C\.|District of Columbia) Circuit$/i, 'D.C. Cir.'],
    [/^(?:New York Court of Appeals|Court of Appeals of (?:the State of )?New York)$/i, 'N.Y.'],
    [/^(?:Maryland Court of Appeals|Court of Appeals of Maryland)$/i, 'Md.'],
    [/^(?:District of Columbia Court of Appeals|Court of Appeals (?:of|for) the District of Columbia)$/i, 'D.C.'],
    [/^(?:Massachusetts Supreme Judicial Court|Supreme Judicial Court of Massachusetts)$/i, 'Mass.'],
    [/^(?:Maine Supreme Judicial Court|Supreme Judicial Court of Maine)$/i, 'Me.'],
    [/^(?:West Virginia Supreme Court(?: of Appeals)?|Supreme Court of Appeals of West Virginia)$/i, 'W. Va.'],
    [/Appellate Division/i, null], // New York: handled below with the department left off
    [/^(?:New York Supreme Court|Supreme Court of (?:the State of )?New York)$/i, 'N.Y. Sup. Ct.'],
    [/^(?:California Court of Appeal|Court of Appeal of California)s?$/i, 'Cal. Ct. App.'],
  ];

  // Court name as a page shows it -> its Bluebook abbreviation, always filled
  // in ("U.S.", "N.Y.", "9th Cir."), so the Court column is never blank.
  // Whether it goes in the citation's parenthetical is bluebook()'s call
  // (see reporterNamesCourt).
  function courtAbbrev(court, citation) {
    return courtName(court, citation);
  }

  // True when the reporter already says which court decided the case, so
  // Bluebook leaves the court out of the parenthetical: the U.S. Reports, S. Ct.
  // and L. Ed. for the Supreme Court; a state's own reporter for its high
  // court ("248 N.Y. 339") or, with "App.", for its intermediate court.
  function reporterNamesCourt(court, citation) {
    const abbr = squish(court);
    const m = squish(citation).match(/^\d+\s+(.+?)\s+\d/);
    if (!abbr || !m) return false;
    const key = reporterKey(m[1]);
    if (abbr === 'U.S.') return key === 'US' || SCOTUS_UNOFFICIAL.has(key);
    const state = Object.values(STATES).find((a) => abbr === a || abbr === a + ' Ct. App.');
    if (!state || !stateReporter(key)) return false;
    const sameState = key.startsWith(state.replace(/[.\s]/g, '').toUpperCase());
    return sameState && /APP/.test(key) === /Ct\. App\.$/.test(abbr);
  }

  function courtName(court, citation) {
    const c = squish(court);
    const cite = squish(citation);
    if (!c) return '';
    if (/^(the )?Supreme Court( of (the )?United States)?$/i.test(c) || /^U\.?S\.? Supreme Court$/i.test(c)) return 'U.S.';
    for (const [re, abbr] of COURT_EXCEPTIONS) {
      if (!re.test(c)) continue;
      if (abbr) return abbr;
      if (/New York/i.test(c)) return 'N.Y. App. Div.';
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

  // "Case Name, Citation (Court Year)." A draft for the user to check. The
  // court is left out when the reporter already names it ("384 U.S. 436 (1966)").
  // A state case with a regional cite (P.2d, N.E.2d ...) is cited to the
  // regional reporter, with the court: "551 P.2d 334 (Cal. 1976)".
  function bluebook({ caseName, citation, regionalCitation, court, dateDecided }) {
    const name = bluebookCaseName(caseName);
    const cite = squish(regionalCitation) || squish(citation);
    const shownCourt = reporterNamesCourt(court, cite) ? '' : squish(court);
    const paren = [shownCourt, yearOf(dateDecided)].filter(Boolean).join(' ');
    let out = name;
    if (cite) out += (out ? ', ' : '') + cite;
    if (paren) out += (out ? ' ' : '') + '(' + paren + ')';
    return out ? out + '.' : '';
  }

  const HEADERS = ['Timestamp', 'Case name', 'Citation', 'Regional citation', 'Court', 'Date decided',
    'Matter / section', 'Source URL', 'Full Bluebook-style string'];

  function matterLabel(matter, section) {
    return [squish(matter), squish(section)].filter(Boolean).join(' — ');
  }

  function toRow(capture) {
    return [capture.timestamp, capture.caseName, capture.citation, capture.regionalCitation, capture.court,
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

  const api = { normalizeCitation, pickCitation, pickRegional, bluebookCaseName, courtAbbrev, reporterNamesCourt, yearOf, bluebook,
    HEADERS, matterLabel, toRow, toCsv, squish };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CitationFormat = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
