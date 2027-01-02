// Sectionmark: citation cleanup, court abbreviations, the Bluebook-style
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

  // Places with a federal court that aren't in STATES (Indigo Book T12.1; Canal
  // Zone from its T3). Used for federal court names only.
  const TERRITORIES = {
    'Guam': 'Guam', 'Northern Mariana Islands': 'N. Mar. I.', 'Puerto Rico': 'P.R.',
    'Virgin Islands': 'V.I.', 'Canal Zone': 'C.Z.',
  };

  // Month names in citations (Indigo Book T17).
  const MONTHS = ['Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];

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

  // Text from a page or the saved list, without what can't be seen but still
  // does something: control characters, marks that turn the writing direction
  // around, soft hyphens, zero-width spaces and halves of a character. A line
  // break or tab becomes a space. The joiners (U+200C, U+200D) stay: some
  // scripts need them.
  const UNSEEN = /[\0-\x08\x0e-\x1f\x7f-\x84\x86-\x9f\u00ad\u061c\u180e\u200b\u200e\u200f\u202a-\u202e\u2060-\u206f\ufeff\ufff9-\ufffb\u{e0000}-\u{e007f}]|\p{Cs}/gu;
  const clean = (s) => String(s == null ? '' : s).replace(/[\t\n\v\f\r\x85\u2028\u2029]/g, ' ').replace(UNSEEN, '');
  // At most max characters, with an ellipsis where something was cut.
  const cut = (s, max) => (s.length > max ? s.slice(0, max).replace(/[\ud800-\udbff]$/, '') + '\u2026' : s);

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
  const DATABASE = /\bLEXIS\b|\bWL\b/;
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

  // The district in a federal trial court's name: "S.D. New York", "SD New York"
  // or "Southern District of New York" -> "S.D.N.Y."; "D. Guam" -> "D. Guam";
  // "District of Columbia" -> "D.D.C."; '' when it isn't one we know.
  function districtAbbrev(name) {
    const n = squish(name);
    const place = (s) => stateAbbr(s) || TERRITORIES[squish(s)];
    if (place(n)) return closeUp('D.', place(n));
    let m = n.match(/^([NSEWMC])\.? ?D\.? (?:of )?(.+)$/i) || n.match(/^([NSEWMC])(?:orthern|outhern|astern|estern|iddle|entral) District of (.+)$/i);
    if (m && place(m[2])) return closeUp(m[1].toUpperCase() + '.D.', place(m[2]));
    m = n.match(/^(?:District of |D\.? )(.+)$/i);
    return m && place(m[1]) ? closeUp('D.', place(m[1])) : '';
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
    return courtName(court) || shortenCourt(court);
  }

  // False when no rule covers this court, so courtAbbrev() could only shorten
  // its words and the user should check it.
  function courtKnown(court) {
    return !!courtName(court);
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

  // The abbreviation when a rule covers this court, else ''.
  function courtName(court) {
    const c = squish(court).replace(/([a-z])\.$/, '$1'); // CourtListener has "S.D. Florida."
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
    // "Bankr. S.D.N.Y.", "B.A.P. 9th Cir." (Indigo Book T1, federal courts)
    m = c.match(/^(?:(?:United States|U\.?S\.?) )?(Dist|Bankr)(?:rict|uptcy|\.) Court,? (?:for the )?(.+)$/i);
    if (m && districtAbbrev(m[2])) return (/^b/i.test(m[1]) ? 'Bankr. ' : '') + districtAbbrev(m[2]);
    m = c.match(/^(?:United States )?Bankruptcy Appellate Panel (?:of|for) the (\w+) Circuit$/i);
    if (m && CIRCUITS[m[1].toLowerCase()]) return 'B.A.P. ' + CIRCUITS[m[1].toLowerCase()] + ' Cir.';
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
    return '';
  }

  // Fallback: shorten the common words and let the user finish it. A bankruptcy
  // court no rule covers keeps its whole name.
  function shortenCourt(court) {
    const c = squish(court);
    if (/bankruptcy/i.test(c)) return c;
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

  // "October 30, 2013", "30 Oct. 2013" or "2013-10-30" -> "Oct. 30, 2013"; ''
  // unless day, month and year are all there. 10/3/2013 is left out: it can
  // mean two different days.
  function fullDate(date) {
    const d = squish(date);
    const word = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?';
    const names = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
    let m = d.match(new RegExp('\\b' + word + ' (\\d{1,2}),? (\\d{4})\\b', 'i'));
    let parts = m && [m[3], names.indexOf(m[1].toLowerCase()), m[2]];
    if (!m && (m = d.match(new RegExp('\\b(\\d{1,2}) ' + word + ',? (\\d{4})\\b', 'i')))) parts = [m[3], names.indexOf(m[2].toLowerCase()), m[1]];
    if (!m && (m = d.match(/^(\d{4})-(\d\d)-(\d\d)$/))) parts = [m[1], m[2] - 1, m[3]];
    if (!parts || !yearOf(parts[0])) return '';
    const [year, month, day] = parts.map(Number);
    const real = new Date(Date.UTC(year, month, day));
    return real.getUTCMonth() === month && real.getUTCDate() === day ? MONTHS[month] + ' ' + day + ', ' + year : '';
  }

  // The number alone, without "No.", "Docket", "Case No." or "Civil Action No."
  // in front; '' for "Unknown",
  // which is what CourtListener shows when it has none.
  function normalizeDocket(docket) {
    const d = squish(docket).replace(/^(?:dockets?\b\.?:?\s*|(?:civil action|case)\s+(?=nos?\b))?(?:(?:nos?\.|numbers?:?|nos?(?=\s+\d))\s*)?/i, '');
    return /^(?:unknown|none|n\/a)?\.?$/i.test(d) ? '' : d;
  }

  // No reporter prints it: there is no citation, or only a database one (WL, LEXIS).
  function isUnreported({ citation, regionalCitation }) {
    const cite = squish(regionalCitation) || squish(citation);
    return !cite || DATABASE.test(cite);
  }

  // What an unreported case's draft still needs (Indigo Book R12.4), in words
  // for the popup. Empty for a reported case, or before there is a case name.
  function missingParts(capture) {
    if (styleOf(capture)) return styleOf(capture).missing(capture);
    if (isStateLaw(capture)) return States.missing(capture);
    if (isFedReg(capture)) return FedReg.missing(capture);
    if (isCode(capture)) {
      const { type, uscTitle, codeSection } = tidyCode(capture);
      // Another source's words in the box, such as "90 Fed. Reg. 28760", aren't a section.
      const odd = type === 'statute' ? /U\.?S\.?C|C\.?F\.?R/i : /U\.?S\.?C|C\.?F\.?R|\bRegs?\b|\bCode\b/i;
      const start = type === 'statute' ? /^(§§ )?\d|^app\./ : /^(§§ |pts?\. )?\d/;
      return [!/^\d+$/.test(uscTitle) && 'title number', (!start.test(codeSection) || odd.test(codeSection)) && 'section number'].filter(Boolean);
    }
    if (!squish(capture.caseName) || !isUnreported(capture)) return [];
    return [
      !normalizeDocket(capture.docketNumber) && 'docket number',
      !squish(capture.court) && 'court',
      !fullDate(capture.dateDecided) && 'full date',
    ].filter(Boolean);
  }

  // --- the page a quote is on (pincite) ---

  // A typed page, tidied: "at 444", "p. 444" and "pp. 444–45" lose the words, and
  // a dash between pages becomes a hyphen. The "at *" of a WL or LEXIS cite is added by withPincite.
  function normalizePincite(pincite) {
    return squish(pincite).replace(/^at\s+/i, '').replace(/^pp?\.?\s*(?=[\d*])/i, '').replace(/(\d)\s*[-–—]\s*(?=[\d*])/g, '$1-');
  }

  // "384 U.S. 436" and "444" -> "384 U.S. 436, 444"; "2013 WL 5811261" and "7"
  // -> "2013 WL 5811261, at *7".
  function withPincite(cite, pincite) {
    const page = normalizePincite(pincite);
    if (!cite || !page) return cite;
    if (!DATABASE.test(cite)) return cite + ', ' + page;
    return cite + ', at ' + page.replace(/-\*/g, '-').replace(/^(?=\d)/, '*');
  }

  // 444 to 445 -> "444-45": the last two digits, or more if more changed.
  function pageRange(start, end) {
    if (end === start) return String(start);
    const a = String(start), b = String(end);
    let keep = b.length;
    if (a.length === b.length) while (keep > 2 && a.slice(0, b.length - keep + 1) === b.slice(0, b.length - keep + 1)) keep--;
    return a + '-' + b.slice(b.length - keep);
  }

  // The page a citation starts on. A database cite starts at *1. null when the
  // number isn't a page: a public-domain cite (2023-Ohio-2720, 2015 IL 117021).
  function firstPage(cite) {
    if (DATABASE.test(cite)) return 1;
    const m = cite.match(/^(\d+)\s+(.+?)\s+(\d+)$/);
    return m && !/^(?:1[6-9]|20)\d\d$/.test(m[1]) ? Number(m[3]) : null;
  }

  const CLOSE = 10; // a numbering starts at most this many pages into its own case
  const FAR = 50; // and any other citation must be more than this many pages from fitting

  // The page numbers a page shows don't say whose they are. They are taken to
  // be the cited reporter's only when they start at its first page and could
  // not have started at any other citation the case has.
  function belongsTo(group, cite, allCitations) {
    const into = (c) => { const p = firstPage(c); return p === null ? -1 : group.first - p; };
    if (into(cite) < 0 || into(cite) > CLOSE) return false;
    return allCitations.map(normalizeCitation).every((c) => c === cite || into(c) < 0 || into(c) > FAR);
  }

  // The pincite for a selection read by selection.js, for the reporter the
  // draft cites: { pincite, note }. When the page can't be known, pincite is ''
  // and note says why. It is never a guess.
  function findPincite(selection, { citation, regionalCitation }, allCitations) {
    if (!selection) return { pincite: '', note: '' };
    const blank = (note) => ({ pincite: '', note });
    if (selection.where === 'outside') return blank('Your selection isn\u2019t in an opinion, so the quote and page are blank.');
    if (selection.where === 'several') return blank('Your selection runs across more than one opinion, so the quote and page are blank.');
    if (selection.where === 'long') return blank('Your selection is too long to keep as a quote, so the quote and page are blank.');
    const extra = (selection.heading ? ' This is from \u201c' + selection.heading + '\u201d, not the court\u2019s opinion: say so when you cite it.' : '') +
      (selection.notes ? ' Footnote numbers were taken out of the quote.' : '');
    const type = (why) => blank(why + ' Type the page yourself.' + extra);
    if (selection.where === 'other') return type('Page numbers are read only on CourtListener.');
    if (selection.where === 'footnote') return type('Your selection is in a footnote, so the page is blank.');
    const cite = normalizeCitation(squish(regionalCitation) || squish(citation));
    if (!cite) return type('There is no citation to match a page to.');
    if (!selection.groups.length) return type('This opinion has no page numbers in it.');
    if (DATABASE.test(cite)) return type('The page doesn\u2019t say if its page numbers are Westlaw\u2019s or Lexis\u2019s.');
    const mine = selection.groups.filter((g) => g.first !== null && belongsTo(g, cite, allCitations || []));
    if (selection.groups.some((g) => g.problem === 'mixed') || mine.length !== 1) return type('It isn\u2019t clear that the page numbers here are for ' + cite + '.');
    const [g] = mine;
    if (g.problem === 'none') return type('There is no page number before your selection in this opinion.');
    if (g.problem) return type('A page number is missing near your selection.');
    return { pincite: pageRange(g.start, g.end), note: 'Page ' + pageRange(g.start, g.end) + ' comes from the page numbers in the opinion. Check it before you file.' + extra };
  }

  // "Case Name, Citation (Court Year)." A draft for the user to check. The
  // court is left out when the reporter already names it ("384 U.S. 436 (1966)").
  // A state case with a regional cite (P.2d, N.E.2d ...) is cited to the
  // regional reporter, with the court: "551 P.2d 334 (Cal. 1976)".
  // An unreported case has its docket number and full date instead: "Doe v.
  // Roe, No. 12-34, 2013 WL 5811261 (D. Mass. Oct. 30, 2013)."
  // --- federal statutes and regulations ---
  // A capture with type 'statute' (U.S. Code) or 'regulation' (C.F.R.) has
  // uscTitle, codeSection, sectionName and codeYear in place of the case
  // fields. uscTitle is the title number in either code; the name is from when
  // there were only statutes. No type means a case: captures saved before
  // statutes were added have none.
  const CODES = { statute: 'U.S.C.', regulation: 'C.F.R.' };
  // Types 'ukcase', 'uklaw' (an Act or a statutory instrument), 'eucase' (EU or Strasbourg) and 'eulaw' (EU legislation) are in OSCOLA style, drafted by oscola.js. (The
  // bookmarklet has this file alone; it never sees one.)
  const Oscola = typeof module !== 'undefined' && module.exports ? require('./oscola.js') : root.CitationOscola;
  // Type 'cacase' is a Canadian case with a neutral citation, drafted by canada.js.
  const Canada = typeof module !== 'undefined' && module.exports ? require('./canada.js') : root.CitationCanada;
  // Type 'aucase' is an Australian case, drafted by australia.js.
  const Australia = typeof module !== 'undefined' && module.exports ? require('./australia.js') : root.CitationAustralia;
  // Type 'statelaw' is a state statute, drafted by states.js; its section, section name and year use the same fields.
  const States = typeof module !== 'undefined' && module.exports ? require('./states.js') : root.CitationStates;
  // Type 'fedreg' is a rule or notice in the Federal Register, drafted by fedreg.js from its own fields.
  const FedReg = typeof module !== 'undefined' && module.exports ? require('./fedreg.js') : root.CitationFedReg;
  function isFedReg(capture) { return !!capture && capture.type === 'fedreg'; }
  function isStateLaw(capture) { return !!capture && capture.type === 'statelaw'; }
  function isUkLaw(capture) { return !!capture && capture.type === 'uklaw'; }
  function isEuCase(capture) { return !!capture && capture.type === 'eucase'; }
  function isEuLaw(capture) { return !!capture && capture.type === 'eulaw'; }
  function isOscola(capture) { return isUkLaw(capture) || isEuLaw(capture) || isEuCase(capture) || (!!capture && capture.type === 'ukcase'); }

  function isCaCase(capture) { return !!capture && capture.type === 'cacase'; }
  function isAuCase(capture) { return !!capture && capture.type === 'aucase'; }

  // The code that drafts a type in another country's style, or null for a US one.
  function styleOf(capture) { return isOscola(capture) ? Oscola : isCaCase(capture) ? Canada : isAuCase(capture) ? Australia : null; }

  // Any US statute or regulation, federal or state, the Federal Register included.
  function isCode(capture) { return isStateLaw(capture) || isFedReg(capture) || (!!capture && Object.hasOwn(CODES, capture.type || '')); }

  const USC = 'U\\.?\\s?S\\.?\\s?C(?:ode\\b|\\.?)';
  const CFR = 'C\\.?\\s?F\\.?\\s?R\\.?';
  const TITLE_AND_CODE = new RegExp('^(\\d+)\\s*(?:(' + USC + ')|' + CFR + ')(\\s*app(?:endix|x?\\.)?)?$', 'i');
  const WHOLE = new RegExp('^(\\d+)\\s*(?:(' + USC + ')|' + CFR + ')\\s*(?=§|sec|pts?\\b|parts?\\b|app(?:endix|x?\\.|\\b)|\\d)(.+)$', 'i');

  // --- appendices ---
  // Neither Basic Legal Citation nor the Indigo Book has a form for one (both
  // read Dec 27, 2026); "app." and "pt." are in the Indigo Book's Table T13.
  //   U.S. Code  "5 U.S.C. app. § 4": the Bluebook's rule 12.3.1(g), as High Point
  //              University gives it (guides.highpoint.edu/c.php?g=1490712&p=11127372).
  //   C.F.R.     "pt. 404, subpt. P, app. 1", "pt. 35, app. A, § 35.104" and
  //              "pt. 1630, app. § 1630.2(j)": the Supreme Court's, in Bowen v.
  //              Yuckert, 482 U.S. 137, and Sutton v. United Air Lines, 527 U.S.
  //              471 (law.cornell.edu/supremecourt/text/482/137 and /527/471).
  // The Court and the Solicitor General's citation manual (2014) write "App.".
  const APP = 'app(?:endix\\b|x?\\.|\\b)';
  const SUBPART = 'subp(?:ar)?t\\.?\\s+([a-z0-9]+)';
  const PART = '(?:pt\\.?|part)\\s*(\\d+(?:-\\d+)?)';
  const APP_TO_PART = new RegExp('^' + APP + '\\s*(?:([\\w.-]+)\\s+)?to\\s+(?:' + SUBPART + '\\s+(?:of|to)\\s+)?' + PART + '(?![\\w.]),?\\s*(.*)$', 'i');
  const PART_APP = new RegExp('^' + PART + ',?\\s*(?:' + SUBPART + ',?\\s*)?' + APP + '\\s*(.*)$', 'i');
  const CODE_APP = new RegExp('^' + APP + ',?\\s*(?:([IVX]+|\\d+[a-z]?)(?=,?\\s*(?:§|sec)),?\\s*)?(.*)$', 'i');
  const plural = (section) => (/^§\s*§/.test(section) ? '§§ ' : severalSections(section) ? '§§ ' : '§ ');
  const bare = (section) => section.replace(/^(?:§\s*§?|sections?\b|secs?\b\.?)\s*/i, '');

  // An appendix in one form, however it was typed: "Appendix A to Part 84" is
  // "pt. 84, app. A". '' when the section isn't in an appendix.
  function appendix(type, title, section) {
    let m = section.match(APP_TO_PART);
    if (m) m = [m[0], m[3], m[2], [m[1], m[4].replace(/^[-\u2014].*/, '')].filter(Boolean).join(' ')]; // its name goes
    else m = section.match(PART_APP);
    if (m) {
      const [, label, rest] = m[3].match(/^((?!§|sec)[\w.-]*\w)?[,.]?\s*(.*)$/i);
      const tail = /^(?:§|sec)/i.test(rest) ? plural(rest) + bare(rest) : rest;
      return 'pt. ' + m[1] + (m[2] ? ', subpt. ' + m[2].toUpperCase() : '') + ', app.' + (label ? ' ' + (/^[a-z]$/.test(label) ? label.toUpperCase() : label) : '') +
        (tail && (label ? ', ' : ' ') + tail);
    }
    m = type === 'statute' && section.match(CODE_APP);
    if (!m) return '';
    // Title 18's appendices have numbers of their own, so a number alone may be one.
    if (!m[1] && title === '18' && /^(?:[IVX]+|\d+[a-z]?)$/i.test(m[2])) return 'app. ' + m[2];
    return 'app.' + (m[1] ? ' ' + m[1] : '') + (m[2] ? ' ' + plural(m[2]) + bare(m[2]) : '');
  }

  // For the popup: where the form of an appendix comes from, since the two guides have none.
  function appendixNote(capture) {
    if (!isCode(capture) || isStateLaw(capture) || isFedReg(capture)) return '';
    const { type, uscTitle, codeSection } = tidyCode(capture);
    if (type === 'regulation' && /^pt\..*, app\./.test(codeSection)) {
      return 'Cornell LII\u2019s guide and the Indigo Book have no form for a C.F.R. appendix. This is the Supreme Court\u2019s, which writes \u201cApp.\u201d Some leave out the comma before it.';
    }
    if (type !== 'statute' || !/^app\./.test(codeSection)) return '';
    return 'Cornell LII\u2019s guide and the Indigo Book have no form for a U.S. Code appendix. This is the Bluebook\u2019s, from a law library guide; the Solicitor General writes \u201cApp.\u201d' +
      (/^app\. (?:[IVX]|\d)/i.test(codeSection) ? ' For an appendix with a number, no source was found: check it.' : '') +
      (uscTitle === '50' ? ' LII lists the Title 50 appendix as eliminated, so its sections may have new numbers.' : '');
  }

  // Tidies a typed title and section: "Title 42" is 42, "§ 1983 (a) (1)" is
  // 1983(a)(1), and "part 1604" is "pt. 1604". A whole citation pasted in the
  // section box fills both, and its code decides the type, so a regulation
  // pasted as a statute becomes a regulation. "§§" and "pts." are kept, since
  // they say there is more than one.
  function tidyCode(capture) {
    if (isStateLaw(capture)) return States.tidy(capture);
    if (isFedReg(capture)) return FedReg.tidy(capture);
    let { type, uscTitle, codeSection } = capture;
    let title = squish(uscTitle).replace(/^title\s+/i, '');
    let section = squish(codeSection).replace(/\u2013/g, '-');
    const named = (m) => { title = m[1]; type = m[2] ? 'statute' : 'regulation'; };
    const inTitle = title.match(TITLE_AND_CODE);
    if (inTitle) named(inTitle);
    if (inTitle && inTitle[3] && !/^app/i.test(section)) section = 'app. ' + section; // "5 U.S.C. app." typed as the title
    const whole = section.match(WHOLE);
    if (whole) { named(whole); section = whole[3]; }
    section = section.replace(/^(?:§(?!\s*§)|sections?\b|secs?\b\.?)\s*/i, '').replace(/^§\s*§\s*/, '§§ ')
      .replace(/(\d[a-z]{0,2}|\))\s+(?=\([a-z0-9]{1,5}\))/gi, '$1').replace(/\.$/, '');
    if (type === 'regulation') section = section.replace(/^(?:pts?\b\.?|parts?\b)\s*(?=\d)/i, (m) => (/s/i.test(m) ? 'pts. ' : 'pt. '));
    section = appendix(type, title, section) || section;
    return { type, uscTitle: title, codeSection: section };
  }

  // Two or more sections: "§§" typed, a list ("1983, 1985"), "1981 to 1983", or
  // a range of plain numbers ("1981-1983") or of C.F.R. sections
  // ("1604.1-1604.11"). "2000e-2" and "240.10b-5" are one section, and so is
  // "1983(a), (c)".
  function severalSections(section) {
    if (/^(?:§§|pts\.)/.test(section)) return true;
    if (section.split(/\s*[,;&]\s*|\s+(?:and|to|through)\s+/).filter((s) => /^(?:pts?\. )?\d/.test(s)).length > 1) return true;
    if (/^\d+\.\d+[a-z]*-\d+\.\d+[a-z]*$/i.test(section)) return true;
    const range = section.match(/^(?:pt\. )?(\d+)-(\d+)$/);
    return !!range && Number(range[2]) > Number(range[1]);
  }

  // "§ 1983", "§§ 1981, 1983", "pt. 1604" or "pts. 1604, 1605".
  function sectionLabel(title, section) {
    if (/\bapp\./.test(section)) return section; // tidyCode has put the signs in
    // Title 41 has parts with a hyphen in the number: 60-250 is one part.
    const several = title === '41' && /^pt\. [\d-]+$/.test(section) ? false : severalSections(section);
    const number = section.replace(/^(?:§§|pts?\.)\s*/, '');
    return number && (/^pts?\./.test(section) ? (several ? 'pts. ' : 'pt. ') : several ? '§§ ' : '§ ') + number;
  }

  // "42 U.S.C. § 1983" or "29 C.F.R. § 1604.11". The forms and the date rule are
  // Cornell LII's Basic Legal Citation, §§ 2-320 and 2-410 (law.cornell.edu/
  // citation/2-300 and /2-400, read Dec 25, 2026): no date for a provision in
  // force that hasn't changed recently, otherwise the date of a compilation
  // with the language cited. So the year is only ever what the user typed.
  // "pt." and "pts." for whole parts: Cornell University Library
  // (guides.library.cornell.edu/citing_us_gov_docs/rulesRegulations, same day).
  function codeCitation(capture) {
    if (isStateLaw(capture)) return States.citation(capture);
    if (isFedReg(capture)) return FedReg.citation(capture);
    const { type, uscTitle, codeSection } = tidyCode(capture);
    if (!uscTitle && !codeSection) return '';
    const year = squish(capture.codeYear).replace(/^\((.*)\)$/, '$1');
    return [uscTitle, CODES[type], sectionLabel(uscTitle, codeSection), year && '(' + year + ')'].filter(Boolean).join(' ');
  }

  // Something to check before saving, in words; '' when nothing looks odd.
  // Section numbers in the C.F.R. have a point (part.section); those in the
  // U.S. Code don't.
  function codeCheck(capture) {
    if (isStateLaw(capture)) return States.check(capture);
    if (isFedReg(capture)) return FedReg.check(capture);
    const { type, uscTitle, codeSection } = tidyCode(capture);
    const number = codeSection.replace(/^§§\s*/, '');
    if (type === 'statute' && /^\d+[a-z]*(?:-\d+)?\.\d/i.test(number)) return 'This looks like a C.F.R. section, because of the point in its number. If it is, choose Regulation.';
    if (type === 'statute' && /^(?:pts?\b\.?|parts?\b)\s*\d/i.test(number)) return 'This looks like a part of the C.F.R. If it is, choose Regulation.';
    if (type !== 'regulation' || !number) return '';
    if (/^\d[^.]*$/.test(number)) return 'C.F.R. section numbers have a point, like 1604.11. For a whole part, type pt. before the number. If this is the U.S. Code, choose Statute.';
    if (uscTitle === '26') return 'Treasury regulations, in Title 26, are often cited another way: Treas. Reg. § 1.61-1, not 26 C.F.R. (Indigo Book, R20.2). Sectionmark doesn\u2019t draft that form.';
    return '';
  }

  // What to call a capture in a message. A very long name is cut there.
  function captureName(capture) { return cut(longName(capture), 100); }
  function longName(capture) { return isCode(capture) ? codeCitation(capture) : isUkLaw(capture) ? Oscola.lawName(capture) : isEuLaw(capture) ? (Oscola.euLawShort(capture) || {}).name || Oscola.euLawName(capture.euLawName, capture.euOj) : squish(capture.caseName); }

  function bluebook(capture) {
    if (styleOf(capture)) return styleOf(capture).citation(capture);
    if (isCode(capture)) { const cite = codeCitation(capture); return cite && cite.replace(/\.$/, '') + '.'; }
    const { caseName, citation, regionalCitation, court, dateDecided, docketNumber, pincite } = capture;
    const name = bluebookCaseName(caseName);
    const cite = squish(regionalCitation) || squish(citation);
    const shownCourt = reporterNamesCourt(court, cite) ? '' : squish(court);
    const unreported = isUnreported({ citation, regionalCitation });
    const date = (unreported && fullDate(dateDecided)) || yearOf(dateDecided);
    const paren = [shownCourt, date].filter(Boolean).join(' ');
    let out = name;
    const docket = unreported ? normalizeDocket(docketNumber) : '';
    // Two or more numbers are "Nos." ("104,562-0" is one). "Misc. No. 2026-0188" has its own "No."
    const label = /^\D*\bNos?\. ?\S*\d/i.test(docket) ? '' : /\d.*(?:[;&]|\band\b|,(?!\d{3}(?!\d))).*\d/.test(docket) ? 'Nos. ' : 'No. ';
    if (docket) out += (out ? ', ' : '') + label + docket;
    if (cite) out += (out ? ', ' : '') + withPincite(cite, pincite);
    if (paren) out += (out ? ' ' : '') + '(' + paren + ')';
    return out ? out + '.' : '';
  }

  // New columns go last, so a sheet someone already uses keeps its columns.
  const HEADERS = ['Timestamp', 'Case name', 'Citation', 'Regional citation', 'Court', 'Date decided',
    'Matter / section', 'Source URL', 'Full Bluebook-style string', 'Docket number', 'Quote', 'Pincite', 'Type'];

  function matterLabel(matter, section) {
    return [squish(matter), squish(section)].filter(Boolean).join(' — ');
  }

  // A statute's or regulation's section name and citation go in the case name and citation columns.
  // A UK case's neutral citation and law report share the citation column. An
  // Act or statutory instrument has its title and year in the first, its number in the second.
  // An EU or Strasbourg case has its number, ECLI and report in the second.
  // The Federal Register: its name, volume and page, and date in the case's columns.
  function toRow(capture) {
    if (isFedReg(capture)) {
      const { regName, regDate } = FedReg.tidy(capture);
      return [capture.timestamp, regName, FedReg.reporter(capture), '', '', regDate, matterLabel(capture.matter, capture.section), capture.url, bluebook(capture), '', capture.quote, '', 'Federal Register']
        .map((v) => (v == null ? '' : String(v)));
    }
    if (isCaCase(capture) || isAuCase(capture)) {
      return [capture.timestamp, capture.caseName, styleOf(capture).citationColumn(capture), '', '', '', matterLabel(capture.matter, capture.section), capture.url, bluebook(capture), '', capture.quote,
        styleOf(capture).pinpointColumn(capture), isCaCase(capture) ? 'Canadian case (COAL)' : 'Australian case (AGLC)'].map((v) => (v == null ? '' : String(v)));
    }
    if (isOscola(capture)) {
      const law = isUkLaw(capture);
      const euLaw = isEuLaw(capture);
      const eu = isEuCase(capture);
      return [capture.timestamp, law ? Oscola.lawName(capture) : euLaw ? Oscola.euLawName(capture.euLawName, capture.euOj) : capture.caseName, Oscola.citationColumn(capture), '', eu ? Oscola.euCourtName(capture) : capture.ukCourt, eu ? capture.euDate : capture.ukDate, matterLabel(capture.matter, capture.section),
        capture.url, bluebook(capture), '', capture.quote, Oscola.pinpointColumn(capture), law ? 'UK legislation (OSCOLA)' : euLaw ? 'EU legislation (OSCOLA)' : eu ? 'EU or Strasbourg case (OSCOLA)' : 'UK case (OSCOLA)'].map((v) => (v == null ? '' : String(v)));
    }
    const code = isCode(capture);
    return [capture.timestamp, code ? capture.sectionName : capture.caseName, code ? codeCitation(capture) : capture.citation, capture.regionalCitation, capture.court,
      capture.dateDecided, matterLabel(capture.matter, capture.section), capture.url,
      bluebook(capture), capture.docketNumber, capture.quote, capture.pincite,
      code ? { statute: 'Statute', regulation: 'Regulation', statelaw: 'State statute' }[tidyCode(capture).type] : 'Case'].map((v) => (v == null ? '' : String(v)));
  }

  // CSV cell: quoted, and a leading = + - @ gets an apostrophe in front, so a
  // spreadsheet never runs it as a formula. So do the wide forms of those signs,
  // which some versions of Excel take for the same. Excel in a country that
  // separates cells with semicolons starts a new cell at one inside the text,
  // so a sign right after a semicolon gets one too. A cell in Excel holds
  // 32,767 characters, and longer text would spill into others.
  function csvCell(v) {
    const s = cut(clean(v), 32000)
      .replace(/^(?=[\s\u200c\u200d]*[=+\-@\uff1d\uff0b\uff0d\uff20])/, "'")
      .replace(/;(?=[\s"\u200c\u200d]*[=+\-@\uff1d\uff0b\uff0d\uff20])/g, ";'");
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function toCsv(captures) {
    const lines = [HEADERS, ...captures.map(toRow)].map((r) => r.map(csvCell).join(','));
    return lines.join('\r\n') + '\r\n';
  }

  const api = { normalizeCitation, pickCitation, pickRegional, bluebookCaseName, courtAbbrev, courtKnown, reporterNamesCourt, yearOf, fullDate,
    normalizeDocket, isUnreported, missingParts, normalizePincite, findPincite, bluebook,
    isStateLaw, isFedReg, isUkLaw, isEuCase, isEuLaw, isOscola, isCaCase, isAuCase, styleOf, isCode, tidyCode, codeCitation, codeCheck, appendixNote, captureName,
    HEADERS, matterLabel, toRow, toCsv, squish, clean, cut };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CitationFormat = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
