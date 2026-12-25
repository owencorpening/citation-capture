// UK legislation in OSCOLA style (src/oscola.js, type 'uklaw'). GUIDE is every
// UK Act, statutory instrument, rule of court and bill cited as an example in
// OSCOLA, 5th edition, sections 1.1 to 2.5, and QUICK those in its Quick
// Reference Guide, both from the Oxford Law Faculty, read Dec 25, 2026 (the
// address is in src/oscola.js). Each row is the section, the boxes as someone
// would fill them in, and the citation as printed, without the full stop that
// closes a footnote or a "('SARAH')" short name.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const O = require('../extension/src/oscola.js');
const F = require('../extension/src/format.js');

const law = (lawTitle, lawYear, lawNumber, lawPart) => ({ type: 'uklaw', lawTitle, lawYear, lawNumber, lawPart });

const GUIDE = [
  // [section, title, year, number, part, as printed]
  ['1.1.2', 'Human Rights Act', '1998', '', '', 'Human Rights Act 1998'],
  ['1.1.2', 'Human Rights Act', '1998', '', 's 2', 'Human Rights Act 1998, s 2'],
  ['1.1.4', 'Social Action, Responsibility and Heroism Act', '2015', '', 's 4', 'Social Action, Responsibility and Heroism Act 2015, s 4'],
  ['1.1.4', 'Defamation Act', '2013', '', 's 1(1)', 'Defamation Act 2013, s 1(1)'],
  ['1.1.5', 'Constitutional Reform and Governance Act', '2010', '', 's 2', 'Constitutional Reform and Governance Act 2010, s 2'],
  ['1.1.5', 'Constitutional Reform Act', '2005', '', '', 'Constitutional Reform Act 2005'],
  ['2.4.1', 'Act of Supremacy', '1558', '', '', 'Act of Supremacy 1558'],
  ['2.4.1', 'Shipping and Trading Interests (Protection) Act', '1995', '', '', 'Shipping and Trading Interests (Protection) Act 1995'],
  ['2.4.1', 'Water Resources Act', '1991', 'UK', '', 'Water Resources Act 1991 (UK)'],
  ['2.4.2', 'Criminal Attempts Act', '1981', '', 'ss 1(1) and 4(3)', 'Criminal Attempts Act 1981, ss 1(1) and 4(3)'],
  ['2.4.2', 'Sexual Offences Act', '2003', '', 's 1(1)(c)', 'Sexual Offences Act 2003, s 1(1)(c)'],
  ['2.4.3', 'Crown Debts Act', '1801', '41 Geo 3 c 90', '', 'Crown Debts Act 1801 (41 Geo 3 c 90)'],
  ['2.4.4', 'Explanatory Notes to the Charities Act', '2006', '', 'para 15', 'Explanatory Notes to the Charities Act 2006, para 15'],
  ['2.4.5', 'Consolidated Fund HC Bill (2008–2009) [5]', '', '', '', 'Consolidated Fund HC Bill (2008–2009) [5]'],
  ['2.4.5', 'Academies HL Bill (2010–11) 1', '', '', 'cl 8(2)', 'Academies HL Bill (2010–11) 1, cl 8(2)'],
  ['2.4.6', 'Deddf Trawsblannu Dynol (Cymru)', '2013', 'dccc 5', '', 'Deddf Trawsblannu Dynol (Cymru) 2013 (dccc 5)'],
  ['2.4.6', 'Child (Abolition of Defence of Reasonable Punishment) (Wales) Act', '2020', 'anaw 3', '', 'Child (Abolition of Defence of Reasonable Punishment) (Wales) Act 2020 (anaw 3)'],
  ['2.4.6', 'Welsh Tax Acts etc (Power to Modify) Act', '2022', 'asc 2', '', 'Welsh Tax Acts etc (Power to Modify) Act 2022 (asc 2)'],
  ['2.4.6', 'Learner Travel (Wales) Measure', '2008', 'nawm 2', '', 'Learner Travel (Wales) Measure 2008 (nawm 2)'],
  ['2.4.6', 'Mesur Teithio gan Ddysgwyr (Cymru)', '2008', 'mccc 2', '', 'Mesur Teithio gan Ddysgwyr (Cymru) 2008 (mccc 2)'],
  ['2.4.6', 'Agriculture (Wales) Bill [as amended at Stage 2]', '2020', '', '', 'Agriculture (Wales) Bill [as amended at Stage 2] 2020'],
  ['2.4.6', 'Bil Diogelu’r Amgylchedd (Cynhyrchion Plastig Untro) (Cymru) [fel y’i cyflwynwyd]', '2022', '', '', 'Bil Diogelu’r Amgylchedd (Cynhyrchion Plastig Untro) (Cymru) [fel y’i cyflwynwyd] 2022'],
  ['2.4.7', 'Crofting Reform etc Act', '2007', 'asp 7', '', 'Crofting Reform etc Act 2007 (asp 7)'],
  ['2.4.7', 'SP Bill 4 Abolition of Feudal Tenure etc (Scotland) Bill [as introduced] Session 1 (1999)', '', '', '', 'SP Bill 4 Abolition of Feudal Tenure etc (Scotland) Bill [as introduced] Session 1 (1999)'],
  ['2.4.7', 'SP Bill 4A Abolition of Feudal Tenure etc (Scotland) Bill [as amended at Stage 2] Session 1 (2000)', '', '', '', 'SP Bill 4A Abolition of Feudal Tenure etc (Scotland) Bill [as amended at Stage 2] Session 1 (2000)'],
  ['2.4.8', 'Poultry Improvement Act (NI)', '1968', '', '', 'Poultry Improvement Act (NI) 1968'],
  ['2.4.8', 'Presumption of Death Act (Northern Ireland)', '2009', '', '', 'Presumption of Death Act (Northern Ireland) 2009'],
  ['2.4.8', 'Budget Bill (Northern Ireland) [as introduced]', '2020', '', '', 'Budget Bill (Northern Ireland) [as introduced] 2020'],
  ['2.4.8', 'Welfare Supplementary Payments (Amendment) Bill (Northern Ireland) [as amended at further consideration stage]', '2022', '', '',
    'Welfare Supplementary Payments (Amendment) Bill (Northern Ireland) [as amended at further consideration stage] 2022'],
  ['2.4.9', 'Assimilated Regulation (EC) No 593/2008 of the European Parliament and of the Council of 17 June 2008 on the law applicable to contractual obligations, as amended by SI 2019/834', '', '', 'reg 10',
    'Assimilated Regulation (EC) No 593/2008 of the European Parliament and of the Council of 17 June 2008 on the law applicable to contractual obligations, as amended by SI 2019/834, reg 10'],
  ['2.5.1', 'Penalties for Disorderly Behaviour (Amendment of Minimum Age) Order', '2004', 'SI 2004/3166', '', 'Penalties for Disorderly Behaviour (Amendment of Minimum Age) Order 2004, SI 2004/3166'],
  ['2.5.1', 'Russia (Sanctions) (EU Exit) Regulations', '2019', 'SI 2019/855', '', 'Russia (Sanctions) (EU Exit) Regulations 2019, SI 2019/855'],
  ['2.5.1', 'Hollow-ware and Galvanising Welfare Order', '1921', 'SR & O 1921/2032', '', 'Hollow-ware and Galvanising Welfare Order 1921, SR & O 1921/2032'],
  ['2.5.2', 'Eggs and Chicks (England) Regulations', '2009', 'SI 2009/2163', 'reg 7(2)', 'Eggs and Chicks (England) Regulations 2009, SI 2009/2163, reg 7(2)'],
  ['2.5.3', 'CPR', '', '', '5.2(1)(b)', 'CPR 5.2(1)(b)'],
  ['2.5.3', 'CPR', '', '', '7.1', 'CPR 7.1'],
  ['2.5.3', 'RSC', '', '', 'Ord 24 r 14A', 'RSC Ord 24 r 14A'],
  ['2.5.3', 'CCR', '', '', 'Ord 17 r 11', 'CCR Ord 17 r 11'],
  ['2.5.3', 'CrPR', '', '', '8.4', 'CrPR 8.4'],
  ['2.5.3', 'FPR', '', '', '15.2', 'FPR 15.2'],
  ['2.5.3', 'CPR', '', '', 'PD 7', 'CPR PD 7'],
  ['2.5.3', 'CPR', '', '', 'PD 52C', 'CPR PD 52C'],
  ['2.5.3', 'CrPR', '', '', 'PD 1', 'CrPR PD 1'],
  ['2.5.3', 'FPR', '', '', 'PD 2A', 'FPR PD 2A'],
  ['2.5.4', 'Learner Travel (Wales) Measure 2008 (Commencement No 2) Order', '', 'SI 2009/2819 (W 245)', '', 'Learner Travel (Wales) Measure 2008 (Commencement No 2) Order, SI 2009/2819 (W 245)'],
  ['2.5.5', 'Act of Adjournal (Criminal Appeals)', '2003', 'SSI 2003/387', '', 'Act of Adjournal (Criminal Appeals) 2003, SSI 2003/387'],
  ['2.5.5', 'Plant Health (EU Exit) Scotland (Amendment) (No 2) Regulations', '2021', 'SSI 2021/489', '', 'Plant Health (EU Exit) Scotland (Amendment) (No 2) Regulations 2021, SSI 2021/489'],
  ['2.5.5', 'Act of Sederunt (Lands Valuation Appeal Court)', '2023', 'SSI 2023/75', '', 'Act of Sederunt (Lands Valuation Appeal Court) 2023, SSI 2023/75'],
  ['2.5.6', 'Rates (Regional Rates) Order (Northern Ireland)', '2022', 'SR 2022/50', '', 'Rates (Regional Rates) Order (Northern Ireland) 2022, SR 2022/50'],
];
const QUICK = [
  ['Quick Reference Guide', 'Human Rights Act', '1998', '', 's 15(1)(b)', 'Human Rights Act 1998, s 15(1)(b)'],
  ['Quick Reference Guide', 'The Online Safety Act 2023 (Commencement No 1) Regulations', '2023', 'SI 2023/1242', '', 'The Online Safety Act 2023 (Commencement No 1) Regulations 2023, SI 2023/1242'],
];
// Printed another way in the guide: in a sentence (2.4.2), in a table of
// legislation (1.6.3), or with a short name before the section (1.2.1). Here
// they are in the footnote form that 2.4.2 gives.
const REWORDED = [
  ['1.2.1', 'Social Action, Responsibility and Heroism Act', '2015', '', 's 1', 'Social Action, Responsibility and Heroism Act 2015, s 1'],
  ['1.6.3', 'Carriage by Air Act', '1961', '', 's 1', 'Carriage by Air Act 1961, s 1'],
  ['1.6.3', 'Carriage by Air Act', '1961', '', 'sch 1B, art 29', 'Carriage by Air Act 1961, sch 1B, art 29'],
  ['1.6.3', 'Competition Act', '1988', '', 's 36', 'Competition Act 1988, s 36'],
  ['1.6.3', 'Consumer Protection Act', '1987', '', '', 'Consumer Protection Act 1987'],
  ['1.6.3', 'Consumer Rights Act', '2015', '', 's 47C(1)', 'Consumer Rights Act 2015, s 47C(1)'],
  ['2.4.2', 'Race Relations Act', '1976', '', 's 5(1)(a)', 'Race Relations Act 1976, s 5(1)(a)'],
  ['2.4.2', 'Limitation Act', '1980', '', 's 11(1A)', 'Limitation Act 1980, s 11(1A)'],
];

for (const [section, title, year, number, part, printed] of [...GUIDE, ...QUICK, ...REWORDED]) {
  test('OSCOLA ' + section + ': ' + printed, () => {
    const c = law(title, year, number, part);
    assert.equal(F.bluebook(c), printed);
    assert.deepEqual(O.parts(c), [{ text: printed }]); // nothing in italics (2.4.1)
    assert.deepEqual(O.missing(c), []);
    assert.equal(O.check(c), '');
    // Tidying each box when you leave it changes nothing that was right.
    assert.deepEqual([O.lawTitle(title), O.lawYear(year), O.lawNumber(number)], [title, year, number]);
  });
}

// The guide prints this one with no comma before "SI", against its own rule
// (2.5.1) and the English version above it. The draft follows the rule.
test('OSCOLA 2.5.4: the Welsh version of a statutory instrument, with the comma of 2.5.1', () => {
  assert.equal(F.bluebook(law('Gorchymyn Mesur Teithio gan Ddysgwyr (Cymru) 2008 (Cychwyn Rhif 2)', '', 'SI 2009/2819 (Cy 245)')),
    'Gorchymyn Mesur Teithio gan Ddysgwyr (Cymru) 2008 (Cychwyn Rhif 2), SI 2009/2819 (Cy 245)');
});

test('titles and years are tidied (1.3.1, 2.4.1)', () => {
  const name = (...a) => O.lawName(law(...a));
  assert.equal(name('the Human Rights Act', '1998'), 'Human Rights Act 1998');
  assert.equal(name('Human Rights Act, 1998'), 'Human Rights Act 1998');
  assert.equal(name('Human Rights Act 1998', '1998'), 'Human Rights Act 1998');
  assert.equal(name('Water Resources Act 1991 (UK)', '1991'), 'Water Resources Act 1991 (UK)');
  assert.equal(name('Online Safety Act 2023 (Commencement No. 1) Regulations', '2023'), 'Online Safety Act 2023 (Commencement No 1) Regulations 2023');
  assert.equal(name('Theft Act', '(1968)'), 'Theft Act 1968');
  assert.equal(name('', ''), '');
});

test('numbers are tidied (2.4.3, 2.4.7, 2.5)', () => {
  for (const [typed, want] of [['S.I. 2019 No. 855', 'SI 2019/855'], ['2019/855', 'SI 2019/855'], ['si2019/855', 'SI 2019/855'], ['S.S.I. 2003/387', 'SSI 2003/387'],
    ['S.R. & O. 1921/2032', 'SR & O 1921/2032'], ['SR&O 1921/2032', 'SR & O 1921/2032'], ['S.R. 2022 No. 50', 'SR 2022/50'], ['SI 2009/2819 W. 245', 'SI 2009/2819 (W 245)'],
    ['SI 2009/2819 (Cy.245)', 'SI 2009/2819 (Cy 245)'], ['(2007 asp 7)', 'asp 7'], ['ASP 07', 'asp 7'], ['41 Geo. 3, c. 90', '41 Geo 3 c 90'], ['(41 Geo 3 ch 90)', '41 Geo 3 c 90'], ['', '']]) {
    assert.equal(O.lawNumber(typed), want, typed);
    assert.equal(O.lawNumber(want), want);
  }
});

test('sections, schedules and other parts get the guide’s abbreviations (2.4.2, 2.5.2)', () => {
  const part = (title, typed) => O.pinpointColumn(law(title, '2000', '', typed));
  for (const [typed, want] of [
    ['1', 's 1'], ['section 1(1)(c)', 's 1(1)(c)'], ['Section 5 (1) (a)', 's 5(1)(a)'], ['s.11(1A)', 's 11(1A)'], ['§ 2', 's 2'], ['§§ 2, 3', 'ss 2, 3'],
    ['1(1) and 4(3)', 'ss 1(1) and 4(3)'], ['sections 1, 2 and 5', 'ss 1, 2 and 5'], ['s 1(1) and (2)', 's 1(1) and (2)'], ['ss 5', 's 5'], ['ss.1 & 2', 'ss 1 and 2'], ['s 1-3', 'ss 1–3'], ['sections 1 to 3', 'ss 1–3'], ['s 1(1)-(3)', 's 1(1)–(3)'],
    ['section 5, subsection (1), paragraph (a)', 's 5(1)(a)'], ['subsection (1)', 'sub-s (1)'], ['subsections (1) and (2)', 'sub-ss (1) and (2)'],
    ['schedule 1', 'sch 1'], ['Schedules 1 and 2', 'schs 1 and 2'], ['schedule 1 paragraph 2', 'sch 1, para 2'], ['Sch. 1, paras 2, 3', 'sch 1, paras 2, 3'], ['sch 1, para 2, subparagraph (1)', 'sch 1, para 2, subpara (1)'],
    ['Schedule A1', 'sch A1'], ['Part IV', 'pt IV'], ['parts 1 and 2', 'pts 1 and 2'], ['section 1 and schedule 2', 's 1 and sch 2'], ['ss 1, 2 and sch 3', 'ss 1, 2 and sch 3'], ['s 1, sch 2', 's 1, sch 2'],
    ['the long title', 'the long title'], ['part of it', 'part of it'], ['', ''],
  ]) {
    assert.equal(part('Theft Act', typed), want, typed);
    assert.equal(part('Theft Act', want), want, 'again: ' + want);
  }
  assert.equal(part('Eggs Regulations', '7(2)'), 'reg 7(2)');
  assert.equal(part('Eggs Regulations', 'regulations 7 and 8'), 'regs 7 and 8');
  assert.equal(part('Eggs Order', '3'), 'art 3');
  assert.equal(part('Eggs Order', 'articles 3, 4'), 'arts 3, 4');
  assert.equal(part('Insolvency Rules', '4.1'), 'r 4.1');
  assert.equal(part('Insolvency Rules', 'rules 4 and 5'), 'rr 4 and 5');
  assert.equal(part('Theft Act 1968 (Commencement) Order', '2'), 'art 2');
  assert.equal(part('Explanatory Notes to the Charities Act', '15'), 'para 15');
  assert.equal(part('CPR', 'rule 5.2(1)(b)'), '5.2(1)(b)');
  assert.equal(part('RSC', 'Order 24, rule 14A'), 'Ord 24 r 14A');
});

test('what is missing', () => {
  assert.deepEqual(O.missing(law()), []);
  assert.deepEqual(O.missing(law('', '1998')), ['title']);
  assert.deepEqual(O.missing(law('Theft Act')), ['year']);
  assert.deepEqual(O.missing(law('Theft Act 1968')), []);
  assert.deepEqual(O.missing(law('Eggs Regulations', '2009')), ['SI number']);
  assert.deepEqual(O.missing(law('Eggs Regulations', '', '855')), ['year', 'SI number']);
  assert.deepEqual(O.missing(law('Act of Sederunt (Lands)', '2023')), ['SI number']);
  assert.deepEqual(O.missing(law('CPR')), []);
});

test('what looks odd is said, not changed', () => {
  const says = (re, ...boxes) => assert.match(O.check(law(...boxes)), re);
  says(/four figures/, 'Theft Act', '68');
  says(/by initials/, 'Civil Procedure Rules', '1998', 'SI 1998/3132');
  says(/Clear those boxes/, 'CPR', '1998');
  says(/its own box/, 'Human Rights Act 1998 s 2');
  says(/capitals/, 'human rights act', '1998');
  says(/isn’t the one in SI 2019\/855/, 'Eggs Regulations', '2009', 'SI 2019/855');
  says(/type SSI/, 'Eggs (Scotland) Regulations', '2009', '2009/1');
  says(/whole number/, 'Eggs Regulations', '2009', '855');
  says(/asp 7/, 'Crofting Act', '2007', '7');
  says(/regnal year/, 'Theft Act', '1968', '1968 c. 60');
  says(/Act of the Scottish Parliament/, 'Land Reform (Scotland) Act', '2003');
  says(/made in Wales/, 'Housing (Wales) Act', '2014');
  says(/has \(NI\)/, 'Poultry Improvement Act (Northern Ireland)', '1968');
  says(/has \(Northern Ireland\)/, 'Presumption of Death Act (NI)', '2009');
  says(/larger part first/, 'Theft Act', '1968', '', 'para 2 of sch 1');
  says(/Say what the number is: s/, 'Act of Sederunt (Lands)', '2023', 'SSI 2023/75', '3');
  assert.equal(O.check(law('Land Reform (Scotland) Act', '1998')), '');
  assert.equal(O.check(law()), '');
});

test('the CSV keeps its columns, and Type says UK legislation (OSCOLA)', () => {
  const c = { ...law('Eggs and Chicks (England) Regulations', '2009', 'SI 2009/2163', '7(2)'), timestamp: 't', matter: 'M', section: 'II', url: 'u', quote: 'q' };
  assert.deepEqual(F.toRow(c), ['t', 'Eggs and Chicks (England) Regulations 2009', 'SI 2009/2163', '', '', '', 'M — II', 'u',
    'Eggs and Chicks (England) Regulations 2009, SI 2009/2163, reg 7(2)', '', 'q', 'reg 7(2)', 'UK legislation (OSCOLA)']);
  assert.equal(F.toRow(c).length, F.HEADERS.length);
  assert.equal(F.captureName(c), 'Eggs and Chicks (England) Regulations 2009');
  assert.match(require('../extension/src/shortform.js').shortForm(c).none, /OSCOLA/);
});
