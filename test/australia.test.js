// Australian cases (src/australia.js). AGLC and COURTS are citations as the sources in
// docs/evaluations/australia.md print them, read Jan 2, 2027: the boxes as someone would
// fill them in, and the citation. A full stop that ends the source's footnote is left out.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../extension/src/australia.js');
const F = require('../extension/src/format.js');

const au = (caseName, auNeutral = '', auReport = '', auPin = '', auForm = '') => ({ type: 'aucase', caseName, auNeutral, auReport, auPin, auForm });

const AGLC = [
  // Southern Cross University, rules 2.2 and 2.3
  [['Australian Woollen Mills Pty Ltd v Commonwealth', '', '(1953) 92 CLR 424', '430'], 'Australian Woollen Mills Pty Ltd v Commonwealth (1953) 92 CLR 424, 430'],
  [['Aldrick v EM Investments (Qld) Pty Ltd', '', '[2000] 2 Qd R 346', '349'], 'Aldrick v EM Investments (Qld) Pty Ltd [2000] 2 Qd R 346, 349'],
  [['Howarth v Miotti', '[2009] QSC 96', '', '2'], 'Howarth v Miotti [2009] QSC 96, [2]'],
  // Monash University
  [['Tame v New South Wales', '', '(2002) 211 CLR 317', '319'], 'Tame v New South Wales (2002) 211 CLR 317, 319'],
  [['Commonwealth v Tasmania', '', '(1983) 158 CLR 1'], 'Commonwealth v Tasmania (1983) 158 CLR 1'],
  // Deakin University
  [['Lodge v Lawton', '', '[1978] VR 112', '115'], 'Lodge v Lawton [1978] VR 112, 115'],
  [['Babic v The Queen', '', '(2010) 203 A Crim R 543'], 'Babic v The Queen (2010) 203 A Crim R 543'],
  [['R v De Gruchy', '[2006] VSCA 10', '', '4-5'], 'R v De Gruchy [2006] VSCA 10, [4]\u2013[5]'],
  [['Nichia Corporation v Arrow Electronics Australia Pty Ltd', '[2019] FCAFC 2', '', '11'], 'Nichia Corporation v Arrow Electronics Australia Pty Ltd [2019] FCAFC 2, [11]'],
  // Curtin University and the University of Technology Sydney
  [['R v Landmeter', '[2015] SASFC 3', '', '16'], 'R v Landmeter [2015] SASFC 3, [16]'],
  [['R v Tang', '', '(2008) 237 CLR 1', '7'], 'R v Tang (2008) 237 CLR 1, 7'],
  // James Cook University
  [['Mabo v Queensland', '', '(1992) 175 CLR 1', '9'], 'Mabo v Queensland (1992) 175 CLR 1, 9'],
  [['Abbott v Transport Accident Commission', '', '[1991] 2 VR 116'], 'Abbott v Transport Accident Commission [1991] 2 VR 116'],
];

const COURTS = [
  // The Federal Court's practice note GPN-AUTH, as a search engine quotes it
  [['D\u2019Arcy v Myriad Genetics Inc', '[2014] FCAFC 115', '(2014) 224 FCR 479'], 'D\u2019Arcy v Myriad Genetics Inc [2014] FCAFC 115; (2014) 224 FCR 479'],
  // The Judicial Commission of New South Wales, Civil and Criminal Trials Bench Books
  [['Jones v Dunkel', '', '(1959) 101 CLR 298'], 'Jones v Dunkel (1959) 101 CLR 298'],
  [['Ebner v Official Trustee in Bankruptcy', '', '(2000) 205 CLR 337', '[69]-[70]'], 'Ebner v Official Trustee in Bankruptcy (2000) 205 CLR 337 at [69]\u2013[70]'],
  [['Hogan v Hinch', '', '(2011) 243 CLR 506', '[23]'], 'Hogan v Hinch (2011) 243 CLR 506 at [23]'],
  [['Petty v The Queen', '', '(1991) 173 CLR 95', '99'], 'Petty v The Queen (1991) 173 CLR 95 at 99'],
  [['Breen v Williams', '', '(1994) 35 NSWLR 522', '532-3'], 'Breen v Williams (1994) 35 NSWLR 522 at 532\u2013533'],
  [['Lall v 53\u201355 Hall Street Pty Ltd', '', '[1978] 1 NSWLR 310', '313 to 314'], 'Lall v 53\u201355 Hall Street Pty Ltd [1978] 1 NSWLR 310 at 313\u2013314'],
  [['Brown v King', '[2022] NSWCA 75', '', '8-10 (Kirk JA)'], 'Brown v King [2022] NSWCA 75 at [8]\u2013[10] (Kirk JA)'],
  [['Anderson v Beldev MI Pty Ltd', '[2025] NSWSC 471', '', '40, 42-44 and 47'], 'Anderson v Beldev MI Pty Ltd [2025] NSWSC 471 at [40], [42]\u2013[44], [47]'],
  [['LH v R', '[2024] NSWCCA 165', '', '129-130'], 'LH v R [2024] NSWCCA 165 at [129]\u2013[130]'],
  [['Kain v R&B Investments Pty Ltd', '[2025] HCA 28', '', '35; 63'], 'Kain v R&B Investments Pty Ltd [2025] HCA 28 at [35], [63]'],
];

test('the sources\u2019 own citations come out as printed, with nothing to check', () => {
  for (const [boxes, printed] of AGLC) {
    assert.equal(F.bluebook(au(...boxes)), printed);
    assert.equal(A.check(au(...boxes)), '', printed);
  }
  for (const [[name, neutral, report, pin], printed] of COURTS) {
    const c = au(name, neutral, report, pin, 'courts');
    assert.equal(F.bluebook(c), printed);
    assert.equal(A.check(c), '', printed);
  }
});

test('with both citations, AGLC takes the report and the courts want the two', () => {
  const mabo = (pin, form) => A.citation(au('Mabo v Queensland (No 2)', '[1992] HCA 23', '(1992) 175 CLR 1', pin, form));
  assert.equal(mabo('42', ''), 'Mabo v Queensland (No 2) (1992) 175 CLR 1, 42');
  assert.equal(mabo('p 42', 'courts'), 'Mabo v Queensland (No 2) [1992] HCA 23; (1992) 175 CLR 1 at 42');
  assert.equal(mabo('83', 'courts'), 'Mabo v Queensland (No 2) [1992] HCA 23; (1992) 175 CLR 1 at [83]');
  assert.equal(mabo('[83]', ''), 'Mabo v Queensland (No 2) (1992) 175 CLR 1, [83]');
  assert.deepEqual(A.parts(au('Mabo v Queensland (No 2)', '', '(1992) 175 CLR 1')), [{ text: 'Mabo v Queensland (No 2)', italic: true }, { text: ' (1992) 175 CLR 1' }]);
});

test('names: no full stops, the first party on each side, R and Re', () => {
  const both = (typed, aglc, courts = aglc) => assert.deepEqual([A.caseName(typed), A.caseName(typed, true)], [aglc, courts], typed);
  both('Mabo v. Queensland (No. 2)', 'Mabo v Queensland (No 2)');
  both('Mabo and Others v Queensland (No 2)', 'Mabo v Queensland (No 2)');
  both('Smith & Anor vs Jones Pty. Ltd. & Ors', 'Smith v Jones Pty Ltd');
  both('Regina v. Tang', 'R v Tang');
  both('The Queen v Tang', 'R v Tang');
  both('Murray v The Queen', 'Murray v The Queen');
  both('In the matter of Motio Ltd (No 2)', 'Re Motio Ltd (No 2)', 'In the matter of Motio Ltd (No 2)');
  both('In re Wakim', 'Re Wakim', 'In re Wakim');
  both('Rex Airlines v Smith', 'Rex Airlines v Smith');
  both('Reardon v Smith', 'Reardon v Smith');
});

test('neutral citations and reports are tidied', () => {
  for (const s of ['[2020] HCA 5', '2020 hca 5', '(2020) H.C.A. 5.', '[2020]  HCA  No 5']) assert.equal(A.neutralCitation(s), '[2020] HCA 5', s);
  assert.equal(A.neutralCitation('[2022] fedcfamc1a 12'), '[2022] FedCFamC1A 12');
  assert.equal(A.neutralCitation('2010 famcafc 7'), '[2010] FamCAFC 7');
  assert.equal(A.neutralCitation('(1992) 175 CLR 1'), '(1992) 175 CLR 1');
  for (const s of ['(1992) 175 CLR 1', '(1992) 175 C.L.R. 1', '(1992)175 clr 1,']) assert.equal(A.lawReport(s), '(1992) 175 CLR 1', s);
  assert.equal(A.lawReport('[2000] 2 Qd. R. 346'), '[2000] 2 Qd R 346');
});

test('pages and paragraphs', () => {
  const pin = (typed, form, neutral = '') => A.pinpointColumn(au('A v B', neutral, neutral ? '' : '(1992) 175 CLR 1', typed, form));
  const both = (typed, aglc, courts) => assert.deepEqual([pin(typed), pin(typed, 'courts')], [aglc, courts], typed);
  both('42', '42', '42');
  both('at 42', '42', '42');
  both('77-78', '77\u20138', '77\u201378');
  both('174 to 5', '174\u20135', '174\u2013175');
  both('115-116', '115\u201316', '115\u2013116');
  both('98-103', '98\u2013103', '98\u2013103');
  both('110-110', '110\u201310', '110\u2013110');
  both('517 [21]', '517 [21]', '517 [21]');
  both('para 21', '[21]', '[21]');
  both('70 (Brennan J)', '70 (Brennan J)', '70 (Brennan J)');
  assert.equal(pin('p 3', '', '[2020] HCA 5'), '3');
  assert.equal(pin('120-4, 130', '', '[2020] HCA 5'), '[120]\u2013[124], [130]');
  assert.equal(pin(''), '');
});

test('what is missing or looks odd is said', () => {
  assert.deepEqual(F.missingParts(au('A v B')), ['medium neutral citation or law report']);
  assert.deepEqual(F.missingParts(au('A v B', '[2020] HCA 5')), []);
  assert.deepEqual(F.missingParts(au('A v B', '', '(1992) 175 CLR 1')), []);
  assert.deepEqual(F.missingParts(au('')), []);
  const says = (re, ...boxes) => assert.match(A.check(au('A v B', ...boxes)), re);
  says(/choose UK case/, '[2008] UKHL 13');
  says(/choose Canadian case/, '2016 SCC 27');
  says(/began in the 1990s/, '[1985] NSWCA 4');
  says(/doesn\u2019t look like a neutral citation/, '(1992) 175 CLR 1');
  says(/doesn\u2019t look like a neutral citation/, '[2020] HCA 5 at [12]');
  says(/may be a neutral citation/, '', '[2020] HCA 5');
  says(/doesn\u2019t look like one law report/, '', '(1992) 175 CLR 1; 107 ALR 1');
  says(/round brackets: \(1992\)/, '', '[1992] 175 CLR 1');
  says(/round brackets: \(2003\)/, '', '[2003] 6 VR 1');
  says(/square brackets: \[1978\]/, '', '(1978) VR 112');
  says(/Type only numbers/, '[2020] HCA 5', '', 'headnote');
  assert.match(A.check(au('LH v R', '[2024] NSWCCA 165')), /The King or The Queen/);
  assert.match(A.check(au('Mabo v Queensland (No 2) (1992) 175 CLR 1', '[1992] HCA 23')), /Move that to its own box/);
  for (const ok of ['[2013] FMCA 5', '[2015] FCCA 9', '[1903] HCA 2', '[2001] NTSC 4', '[2004] WASCA 8', '[2022] FedCFamC2F 3']) assert.equal(A.check(au('A v B', ok)), '', ok);
});

test('the CSV keeps its columns, and there is no short form', () => {
  const c = { ...au('Mabo v Queensland (No 2)', '[1992] HCA 23', '(1992) 175 CLR 1', '42'), timestamp: 't', matter: 'M', section: 'II', url: 'u', quote: 'q' };
  assert.deepEqual(F.toRow(c), ['t', 'Mabo v Queensland (No 2)', '[1992] HCA 23; (1992) 175 CLR 1', '', '', '', 'M \u2014 II', 'u', 'Mabo v Queensland (No 2) (1992) 175 CLR 1, 42', '', 'q', '42', 'Australian case (AGLC)']);
  assert.equal(F.toRow(c).length, F.HEADERS.length);
  assert.match(require('../extension/src/shortform.js').shortForm(c).none, /AGLC/);
  assert.equal(F.captureName(c), 'Mabo v Queensland (No 2)');
});

test('boxes with anything in them don\u2019t break the draft', () => {
  for (const v of [undefined, null, '', ' ', '(', '[', '\\', '1'.repeat(5000), 'a '.repeat(3000), '[1] [2', '<b>']) {
    for (const form of ['', 'courts', 'other']) {
      const c = au(v, v, v, v, form);
      assert.equal(typeof A.citation(c) + typeof A.check(c) + typeof A.label(c), 'stringstringstring');
    }
  }
});
