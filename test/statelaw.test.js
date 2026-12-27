// State statutes: twenty-seven states and D.C., typed or pasted, and the draft citation.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../extension/src/format.js');
const S = require('../extension/src/states.js');
const Short = require('../extension/src/shortform.js');

const law = (state, codeSubject, codeSection, codePublisher = '', codeYear = '') => ({ type: 'statelaw', state, codeSubject, codeSection, codePublisher, codeYear });
const cite = (...a) => F.bluebook(law(...a));

// Forms: Introduction to Basic Legal Citation (Cornell LII, 2026), § 3-320, its own
// examples, with and without a publisher. "{date if needed}" is left out, or a year.
test('each state, as Cornell LII gives it', () => {
  for (const [args, want] of [
    [['CA', 'Civil', '1636'], 'Cal. Civ. Code § 1636.'],
    [['CA', 'Civil', '1636', 'Deering', '2025'], 'Cal. Civ. Code § 1636 (Deering 2025).'],
    [['CA', 'Probate', '13100', '', '(2020) (prior to 2024 amendment)'], 'Cal. Prob. Code § 13100 (2020) (prior to 2024 amendment).'],
    [['FL', '', '671.1-101'], 'Fla. Stat. § 671.1-101.'],
    [['FL', '', '671.1-101', 'LexisNexis', '2025'], 'Fla. Stat. Ann. § 671.1-101 (LexisNexis 2025).'],
    [['GA', '', '11-1-101'], 'Ga. Code Ann. § 11-1-101.'],
    [['GA', '', '11-1-101', 'West', '2025'], 'Ga. Code Ann. § 11-1-101 (West 2025).'],
    [['MA', '106', '1-101'], 'Mass. Gen. Laws ch. 106, § 1-101.'],
    [['MA', '106', '1-101', 'LexisNexis', '2025'], 'Mass. Ann. Laws ch. 106, § 1-101 (LexisNexis 2025).'],
    [['MA', '106', '1-101', 'West', '2025'], 'Mass. Gen. Laws Ann. ch. 106, § 1-101 (West 2025).'],
    [['MI', '', '440.1101'], 'Mich. Comp. Laws § 440.1101.'],
    [['MI', '', '440.1101', 'Lexis', '2025'], 'Mich. Comp. Laws Serv. § 440.1101 (LexisNexis 2025).'],
    [['MI', '', '440.1101', 'West', '2025'], 'Mich. Comp. Laws Ann. § 440.1101 (West 2025).'],
    [['NY', 'Uniform Commercial Code', '1-101', 'McKinney', '2025'], 'N.Y. U.C.C. Law § 1-101 (McKinney 2025).'],
    [['OH', '', '1301.01'], 'Ohio Rev. Code § 1301.01.'],
    [['OH', '', '1301.01', 'West', '2025'], 'Ohio Rev. Code Ann. § 1301.01 (West 2025).'],
    [['PA', '13', '1101'], '13 Pa. Cons. Stat. § 1101.'],
    [['PA', 'Title 13', '1101', 'West', '2025'], '13 Pa. Stat. and Cons. Stat. Ann. § 1101 (West 2025).'],
    [['TX', 'Business and Commerce', '1.101'], 'Tex. Bus. & Com. Code § 1.101.'],
    [['TX', 'Business and Commerce', '1.101', 'West', '2025'], 'Tex. Bus. & Com. Code Ann. § 1.101 (West 2025).'],
    [['CO', '', '4-1-101'], 'Colo. Rev. Stat. § 4-1-101.'],
    [['CO', '', '4-1-101', 'West', '2025'], 'Colo. Rev. Stat. Ann. § 4-1-101 (West 2025).'],
    [['IN', '', '26-1-1-101'], 'Ind. Code § 26-1-1-101.'],
    [['IN', '', '26-1-1-101', 'LexisNexis', '2025'], 'Ind. Code Ann. § 26-1-1-101 (LexisNexis 2025).'],
    [['IN', '', '26-1-1-101', 'West', '2025'], 'Ind. Code Ann. § 26-1-1-101 (West 2025).'],
    [['MD', 'Commercial Law', '1-101'], 'Md. Code, Com. Law § 1-101.'],
    [['MD', 'Commercial Law', '1-101', 'LexisNexis', '2025'], 'Md. Code Ann., Com. Law § 1-101 (LexisNexis 2025).'],
    [['MD', 'Commercial Law', '1-101', 'West', '2025'], 'Md. Code Ann., Com. Law § 1-101 (West 2025).'],
    [['MO', '', '400.1-101'], 'Mo. Rev. Stat. § 400.1-101.'],
    [['MO', '', '400.1-101', 'West', '2025'], 'Mo. Ann. Stat. § 400.1-101 (West 2025).'],
    [['NC', '', '25-1-101'], 'N.C. Gen. Stat. § 25-1-101.'],
    [['NC', '', '25-1-101', 'West', '2025'], 'N.C. Gen. Stat. Ann. § 25-1-101 (West 2025).'],
    [['TN', '', '47-1-101'], 'Tenn. Code Ann. § 47-1-101.'],
    [['TN', '', '47-1-101', 'West', '2025'], 'Tenn. Code Ann. § 47-1-101 (West 2025).'],
    [['WA', '', '62A.2-101'], 'Wash. Rev. Code § 62A.2-101.'],
    [['WA', '', '62A.2-101', 'LexisNexis', '2025'], 'Wash. Rev. Code Ann. § 62A.2-101 (LexisNexis 2025).'],
    [['WA', '', '62A.2-101', 'West', '2025'], 'Wash. Rev. Code Ann. § 62A.2-101 (West 2025).'],
    [['AL', '', '7-1-101'], 'Ala. Code § 7-1-101.'],
    [['AL', '', '7-1-101', 'LexisNexis', '2025'], 'Ala. Code § 7-1-101 (LexisNexis 2025).'],
    [['CT', '', '42a-1-101'], 'Conn. Gen. Stat. § 42a-1-101.'],
    [['CT', '', '42a-1-101', 'West', '2025'], 'Conn. Gen. Stat. Ann. § 42a-1-101 (West 2025).'],
    [['DC', '', '28:1-101'], 'D.C. Code § 28:1-101.'],
    [['DC', '', '28:1-101', 'West', '2025'], 'D.C. Code Ann. § 28:1-101 (West 2025).'],
    [['KY', '', '355.1-101', 'LexisNexis', '2025'], 'Ky. Rev. Stat. Ann. § 355.1-101 (LexisNexis 2025).'],
    [['KY', '', '355.1-101', 'West', '2025'], 'Ky. Rev. Stat. Ann. § 355.1-101 (West 2025).'],
    [['LA', '', '10:1-101'], 'La. Stat. Ann. § 10:1-101.'],
    [['MN', '', '336.1-101'], 'Minn. Stat. § 336.1-101.'],
    [['MN', '', '336.1-101', 'West', '2025'], 'Minn. Stat. Ann. § 336.1-101 (West 2025).'],
    [['OK', '12A', '1-101'], 'Okla. Stat. tit. 12A, § 1-101.'],
    [['OK', 'tit. 12a', '1-101', 'West', '2025'], 'Okla. Stat. Ann. tit. 12A, § 1-101 (West 2025).'],
    [['OR', '', '71.1010'], 'Or. Rev. Stat. § 71.1010.'],
    [['OR', '', '71.1010', 'West', '2025'], 'Or. Rev. Stat. Ann. § 71.1010 (West 2025).'],
    [['SC', '', '36-1-101'], 'S.C. Code Ann. § 36-1-101.'],
    [['UT', '', '70A-1-101'], 'Utah Code § 70A-1-101.'], // LII prints "70A 1-101"
    [['UT', '', '70A-1-101', 'LexisNexis', '2025'], 'Utah Code Ann. § 70A-1-101 (LexisNexis 2025).'],
    [['UT', '', '70A-1-101', 'West', '2025'], 'Utah Code Ann. § 70A-1-101 (West 2025).'],
    [['WI', '', '402.101'], 'Wis. Stat. § 402.101.'],
    [['WI', '', '402.101', 'West', '2025'], 'Wis. Stat. Ann. § 402.101 (West 2025).'],
    [['VA', '', '8.1-101'], 'Va. Code Ann. § 8.1-101.'],
    [['VA', '', '8.1-101', 'West', '2025'], 'Va. Code Ann. § 8.1-101 (West 2025).'],
  ]) { assert.equal(cite(...args), want); assert.deepEqual(F.missingParts(law(...args)), [], want); assert.equal(F.codeCheck(law(...args)), '', want); }
  assert.equal(Object.keys(S.STATES).length, 28);
});

// The Indigo Book's own examples of these states (R17.2.1 to R17.3), typed, and pasted whole.
test('the Indigo Book\u2019s examples', () => {
  for (const [args, want] of [
    [['FL', '', '90.506', '', '2020'], 'Fla. Stat. § 90.506 (2020).'],
    [['PA', '18', '30.3', '', '2020'], '18 Pa. Cons. Stat. § 30.3 (2020).'],
    [['TX', 'Estates', '251.107', 'West', '2019'], 'Tex. Est. Code Ann. § 251.107 (West 2019).'],
    [['TX', 'Civil Practice and Remedies', '27.001', 'West', '2021'], 'Tex. Civ. Prac. & Rem. Code Ann. § 27.001 (West 2021).'],
  ]) { assert.equal(cite(...args), want); assert.equal(cite('', '', want), want); }
  assert.equal(cite('NY', 'Arts and Cultural Affairs', '60.03', 'McKinney', '2020'), 'N.Y. Arts & Cult. Aff. Law § 60.03 (McKinney 2020).');
  assert.equal(cite('', '', 'O.C.G.A. § 51-3-22 (2020).'), 'Ga. Code Ann. § 51-3-22 (2020).');
});

test('two with a form of their own', () => {
  assert.equal(cite('NY', 'Civil Practice Law and Rules', '3211(a)(7)', 'McKinney', '2025'), 'N.Y. C.P.L.R. 3211(a)(7) (McKinney 2025).');
  assert.equal(cite('NY', 'cplr', '3211, 3212'), 'N.Y. C.P.L.R. 3211, 3212.');
  assert.equal(cite('TX', 'Code of Criminal Procedure', 'art. 38.22'), 'Tex. Code Crim. Proc. art. 38.22.');
  assert.equal(cite('TX', 'Crim. Proc.', '38.22, 38.23', 'West', '2025'), 'Tex. Code Crim. Proc. Ann. arts. 38.22, 38.23 (West 2025).');
});

test('subsections and several sections; a hyphen inside a number isn\u2019t a range', () => {
  for (const [args, want] of [
    [['TX', 'Penal', '§ 19.02 (b) (1)'], 'Tex. Penal Code § 19.02(b)(1).'],
    [['TX', 'Penal', '19.02, 19.03'], 'Tex. Penal Code §§ 19.02, 19.03.'],
    [['TX', 'Penal', '19.02(a), (b)'], 'Tex. Penal Code § 19.02(a), (b).'],
    [['TX', 'Gov\u2019t', '552.001\u2013552.007'], "Tex. Gov't Code §§ 552.001-552.007."],
    [['CA', 'Penal', '187-189'], 'Cal. Penal Code §§ 187-189.'],
    [['OH', '', '2927.27 and 2927.28'], 'Ohio Rev. Code §§ 2927.27 and 2927.28.'],
    [['NY', 'General Obligations', '5-701'], 'N.Y. Gen. Oblig. Law § 5-701.'],
    [['NY', 'Estates, Powers and Trusts', '5-1.1-A'], 'N.Y. Est. Powers & Trusts Law § 5-1.1-A.'],
    [['VA', '', '18.2-57.2'], 'Va. Code Ann. § 18.2-57.2.'],
    [['VA', '', '18.2-51 to 18.2-57'], 'Va. Code Ann. §§ 18.2-51 to 18.2-57.'],
    [['GA', '', '§§ 16-5-1, 16-5-2'], 'Ga. Code Ann. §§ 16-5-1, 16-5-2.'],
    [['CO', '', '18-3-102 (1) (a)'], 'Colo. Rev. Stat. § 18-3-102(1)(a).'],
    [['IN', '', '35-42-1-1(1)'], 'Ind. Code § 35-42-1-1(1).'],
    [['MD', 'Criminal Law Article', '§ 2-201(a)(1)'], 'Md. Code, Crim. Law § 2-201(a)(1).'],
    [['MD', 'Health \u2013 General', '4-301, 4-302'], 'Md. Code, Health-Gen. §§ 4-301, 4-302.'],
    [['MO', '', '565.020.1(2)'], 'Mo. Rev. Stat. § 565.020.1(2).'],
    [['NC', '', '14-415.1(a)'], 'N.C. Gen. Stat. § 14-415.1(a).'],
    [['TN', '', '39-13-202(a)(1)'], 'Tenn. Code Ann. § 39-13-202(a)(1).'],
    [['WA', '', '9A.32.030(1)(a)'], 'Wash. Rev. Code § 9A.32.030(1)(a).'],
    [['WA', '', '9A.32.030 to 9A.32.050'], 'Wash. Rev. Code §§ 9A.32.030 to 9A.32.050.'],
    [['AL', '', '13A-6-2 (a) (1)'], 'Ala. Code § 13A-6-2(a)(1).'],
    [['CT', '', '53a-54a(a)'], 'Conn. Gen. Stat. § 53a-54a(a).'],
    [['CT', '', '53a-54a, 53a-54b'], 'Conn. Gen. Stat. §§ 53a-54a, 53a-54b.'],
    [['DC', '', '50-2303.03(b)'], 'D.C. Code § 50-2303.03(b).'],
    [['KY', '', '507.020(1)(a)'], 'Ky. Rev. Stat. Ann. § 507.020(1)(a).'],
    [['LA', '', '14:30(A)(1)'], 'La. Stat. Ann. § 14:30(A)(1).'],
    [['LA', '', '14:30 to 14:31'], 'La. Stat. Ann. §§ 14:30 to 14:31.'],
    [['MN', '', '609.185(a)(1)'], 'Minn. Stat. § 609.185(a)(1).'],
    [['MN', '', '609.185-609.195'], 'Minn. Stat. §§ 609.185-609.195.'],
    [['OK', '21', '701.7(A)'], 'Okla. Stat. tit. 21, § 701.7(A).'],
    [['OR', '', '163.115(1)(a)'], 'Or. Rev. Stat. § 163.115(1)(a).'],
    [['SC', '', '16-3-20(A)'], 'S.C. Code Ann. § 16-3-20(A).'],
    [['UT', '', '63G-4-301(1)(b)(iii)'], 'Utah Code § 63G-4-301(1)(b)(iii).'],
    [['WI', '', '940.01(1)(a)'], 'Wis. Stat. § 940.01(1)(a).'],
    [['MA', 'ch. 93a', '2, 9'], 'Mass. Gen. Laws ch. 93A, §§ 2, 9.'],
  ]) assert.equal(cite(...args), want);
});

test('a subject code that doesn\u2019t exist is named, kept as typed, and never a complete draft', () => {
  const c = law('TX', 'Maritime', '1.01');
  assert.deepEqual(F.missingParts(c), ['subject code']);
  assert.match(F.codeCheck(c), /\u201cMaritime\u201d isn\u2019t on Sectionmark\u2019s list for Texas/);
  assert.equal(F.bluebook(c), 'Tex. Maritime Code § 1.01.');
  assert.deepEqual(F.missingParts(law('CA', 'Bus. & Com.', '1')), ['subject code']); // a Texas code
  assert.deepEqual(F.missingParts(law('NY', 'constructor', '1')), ['subject law']);
  assert.deepEqual(F.missingParts(law('MD', 'General Provisions', '4-101')), ['article']); // no abbreviation in a source
  assert.deepEqual(F.missingParts(law('TX', '', '')), ['subject code', 'section number']);
  assert.deepEqual(F.missingParts(law('PA', '', '1101')), ['title number']);
  assert.deepEqual(F.missingParts(law('OK', '', '701.7')), ['title number']);
  assert.deepEqual(F.missingParts(law('MA', 'Penal', '1')), ['chapter number']);
  assert.deepEqual(F.missingParts(law('', '', '')), ['state', 'section number']);
  assert.deepEqual(F.missingParts(law('constructor', '', '1')), ['state']);
  assert.deepEqual(F.missingParts(law('OH', '', 'Penal')), ['section number']);
});

test('a pasted citation fills the boxes, odd spaces and all', () => {
  const t = (s) => { const c = S.tidy({ type: 'statelaw', codeSection: s }); return [c.state, c.codeSubject, c.codeSection, c.codePublisher, c.codeYear]; };
  for (const [text, want] of [
    ['  Tex.\u00a0 Penal\u2009Code   Ann. \u00a7\u00a0 19.02 (b)(1)  (West\u00a0 2021). ', ['TX', 'Penal', '19.02(b)(1)', 'West', '2021']],
    ['Tex.Penal Code\u00a719.02', ['TX', 'Penal', '19.02', '', '']],
    ['TEX. HEALTH & SAFETY CODE \u00a7 481.115', ['TX', 'Health & Safety', '481.115', '', '']],
    ['Tex. Code Crim.\nProc. Ann. art. 38.22', ['TX', 'Crim. Proc.', '38.22', '', '']],
    ['Texas Penal Code section 19.02', ['TX', 'Penal', '19.02', '', '']],
    ['Cal. Bus. &\tProf. Code \u200b\u00a7 17200', ['CA', 'Bus. & Prof.', '17200', '', '']],
    ['Cal. Gov\u2019t Code \u00a7\u00a7 810\u2013996.6 (Deering 2024)', ['CA', "Gov't", '§§ 810-996.6', 'Deering', '2024']],
    ['N. Y. Penal Law \u00a7 125.25 (McKinney)', ['NY', 'Penal', '125.25', 'McKinney', '']],
    ['N.Y. U.C.C. Law \u00a7 2-207', ['NY', 'U.C.C.', '2-207', '', '']],
    ['N.Y. C.P.L.R. 3211(a)', ['NY', 'C.P.L.R.', '3211(a)', '', '']],
    ['CPLR 3211', ['NY', 'C.P.L.R.', '3211', '', '']],
    ['Fla. Stat. Ann. \u00a7 90.506(a)', ['FL', '', '90.506(a)', '', '']],
    ['18 Pa.C.S. \u00a7 2502(a)', ['PA', '18', '2502(a)', '', '']],
    ['18 Pa. C.S.A. \u00a7 2502', ['PA', '18', '2502', '', '']],
    ['O.R.C. 2927.27', ['OH', '', '2927.27', '', '']],
    ['Mass. Gen. Laws Ann. ch. 93A, \u00a7 9', ['MA', '93A', '9', '', '']],
    ['G. L. c. 93A, \u00a7 9', ['MA', '93A', '9', '', '']],
    ['MCL 440.1101', ['MI', '', '440.1101', '', '']],
    ['Mich. Comp. Laws Serv. \u00a7 440.1101 (LexisNexis 2020)', ['MI', '', '440.1101', 'LexisNexis', '2020']],
    ['OCGA \u00a7 16-5-1', ['GA', '', '16-5-1', '', '']],
    ['Va. Code \u00a7 18.2-31', ['VA', '', '18.2-31', '', '']],
    ['Colo. Rev. Stat. Ann. \u00a7 18-3-102(1)(a) (West 2024)', ['CO', '', '18-3-102(1)(a)', 'West', '2024']],
    ['C.R.S. \u00a7 13-21-111.5', ['CO', '', '13-21-111.5', '', '']],
    ['Ind. Code \u00a7 35-42-1-1 (2024)', ['IN', '', '35-42-1-1', '', '2024']],
    ['I.C. \u00a7 35-42-1-1(1)', ['IN', '', '35-42-1-1(1)', '', '']],
    ['IC 6-1.1-12-37', ['IN', '', '6-1.1-12-37', '', '']],
    ['Md. Code Ann., Crim. Law \u00a7 2-201(a) (LexisNexis 2021)', ['MD', 'Crim. Law', '2-201(a)', 'LexisNexis', '2021']],
    ['Md. Code, Commercial Law Art., \u00a7 1-101', ['MD', 'Com. Law', '1-101', '', '']],
    ['Md. Code Ann., Health\u2013Gen. \u00a7 4-301', ['MD', 'Health-Gen.', '4-301', '', '']],
    ['Md. Code Ann. Corps. & Ass\u2019ns section 2-405.1', ['MD', "Corps. & Ass'ns", '2-405.1', '', '']],
    ['Mo. Rev. Stat. \u00a7 565.020 (2016)', ['MO', '', '565.020', '', '2016']],
    ['Mo. Ann. Stat. \u00a7 400.1-101 (West 2025)', ['MO', '', '400.1-101', 'West', '2025']],
    ['RSMo 565.020.1', ['MO', '', '565.020.1', '', '']],
    ['N.C. Gen. Stat. Ann. \u00a7 14-17(a) (West)', ['NC', '', '14-17(a)', 'West', '']],
    ['N.C.G.S. \u00a7 14-415.1', ['NC', '', '14-415.1', '', '']],
    ['Tenn. Code Ann. \u00a7 39-13-202(a)', ['TN', '', '39-13-202(a)', '', '']],
    ['T.C.A. \u00a7 39-13-202', ['TN', '', '39-13-202', '', '']],
    ['Wash. Rev. Code \u00a7 9A.32.030(1)(a)', ['WA', '', '9A.32.030(1)(a)', '', '']],
    ['RCW 62A.2-101', ['WA', '', '62A.2-101', '', '']],
    ['Ala. Code \u00a7 13A-6-2(a)(1) (LexisNexis 2015)', ['AL', '', '13A-6-2(a)(1)', 'LexisNexis', '2015']],
    ['Ala. Code 1975, \u00a7 13A-6-2', ['AL', '', '13A-6-2', '', '']],
    ['Conn. Gen. Stat. Ann. \u00a7 53a-54a(a) (West 2024)', ['CT', '', '53a-54a(a)', 'West', '2024']],
    ['C.G.S. \u00a7 53a-54a', ['CT', '', '53a-54a', '', '']],
    ['D.C. Code \u00a7 1-301.42 (2001)', ['DC', '', '1-301.42', '', '2001']],
    ['D.C. Code Ann. \u00a7 28:1-101 (West)', ['DC', '', '28:1-101', 'West', '']],
    ['D.C. Code 1981, \u00a7 22-2401', ['DC', '', '22-2401', '', '1981']],
    ['Ky. Rev. Stat. Ann. \u00a7 507.020(1)(a) (LexisNexis 2014)', ['KY', '', '507.020(1)(a)', 'LexisNexis', '2014']],
    ['KRS 342.730(1)(c)2', ['KY', '', '342.730(1)(c)2', '', '']],
    ['La. Stat. Ann. \u00a7 14:30(A)(1) (2024)', ['LA', '', '14:30(A)(1)', '', '2024']],
    ['La. R.S. 18:492(A)(7)', ['LA', '', '18:492(A)(7)', '', '']],
    ['LSA-R.S. 10:1-101', ['LA', '', '10:1-101', '', '']],
    ['Minn. Stat. \u00a7 609.185(a)(1) (2024)', ['MN', '', '609.185(a)(1)', '', '2024']],
    ['Okla. Stat. Ann. tit. 21, \u00a7 701.7(A) (West 2024)', ['OK', '21', '701.7(A)', 'West', '2024']],
    ['12A O.S. \u00a7 1-101', ['OK', '12A', '1-101', '', '']],
    ['21 O.S. 2021, \u00a7 701.7', ['OK', '21', '701.7', '', '2021']],
    ['Or. Rev. Stat. \u00a7 163.115(1)(a) (2023)', ['OR', '', '163.115(1)(a)', '', '2023']],
    ['ORS 163.115', ['OR', '', '163.115', '', '']],
    ['S.C. Code Ann. \u00a7 16-3-20(A) (2015)', ['SC', '', '16-3-20(A)', '', '2015']],
    ['Utah Code section 63G-4-301(1)(a)', ['UT', '', '63G-4-301(1)(a)', '', '']],
    ['Utah Code Ann. \u00a7 76-5-202 (LexisNexis 2017)', ['UT', '', '76-5-202', 'LexisNexis', '2017']],
    ['Wis. Stat. \u00a7 940.01(1)(a) (2023)', ['WI', '', '940.01(1)(a)', '', '2023']],
  ]) assert.deepEqual(t(text), want, text);
});

test('what isn\u2019t one of these codes isn\u2019t taken for one', () => {
  for (const s of ['42 U.S.C. § 1983', '29 C.F.R. § 1604.11', '551 P.2d 334', '17 Cal. 3d 425', '131 Cal. Rptr. 14', '1 Va. App. 2', '3 Ga. 4', 'W. Va. Code § 46-1-101', '67 Pa. Code § 471.3',
    '810 Ill. Comp. Stat. § 5/1-101', 'N.J. Stat. Ann. § 12A:1-101', 'Ohio Rev. Code', '19.02(b)(1)', '1 Mass. 2', 'Cal. Code Regs. tit. 14, § 757', 'Va. Code Comm. 12', 'I.C. § 18-4001', 'I.C. § 28-1-101', 'Md. Code Regs. 10.01.01.01', 'Md. Code Ann., Art. 27, § 35', '45 Ind. Admin. Code 1-1-64', '3 Colo. Code Regs. § 702-4',
    'Wash. Admin. Code § 1-1-1', 'Ariz. Rev. Stat. § 13-1105', '1 Wash. 2d 3', '2 Tenn. App. 4', '100 N.C. App. 5', '300 Md. 6',
    '1 Ala. 2', 'Ala. Admin. Code r. 480-5-5-.12', 'Regs., Conn. State Agencies § 5-241-2', '3 Conn. App. 4', 'D.C. Code Mun. Regs. tit. 1, § 2', '5 D.C. 6', '7 Ky. 8', 'K.S.A. 21-5402', 'La. Civ. Code Ann. art. 2315', 'La. Code Civ. Proc. Ann. art. 2168',
    'La. Admin. Code tit. 7, § 8791', 'R.S. 39:4-50', 'N.J.S.A. 2C:11-3', '9 Minn. 1', 'Okla. Admin. Code § 715:10-15-10(3)', '10 Okla. 2', '3 Or. App. 4', 'S.C. Code Ann. Regs. 61-40', '317 S.C. 55', 'Utah Admin. Code r. 212-8', '2 Utah 2d 3', 'Wis. Admin. Code § Trans. 101.04(3)', '4 Wis. 2d 5', 'U.C.C. § 2-207', '', undefined]) assert.equal(S.parse(s), null, s);
  assert.match(F.codeCheck(law('TX', 'Penal', '42 U.S.C. § 1983')), /federal citation/);
  assert.ok(F.missingParts(law('OH', '', '42 U.S.C. § 1983')).includes('section number'));
});

test('warnings: an odd publisher, a publisher with no year, a title too high', () => {
  assert.match(F.codeCheck(law('GA', '', '16-5-1', 'McKinney', '2025')), /knows West as publishers/);
  assert.match(F.codeCheck(law('SC', '', '16-3-20', 'West', '2025')), /no publisher for South Carolina/);
  assert.match(F.codeCheck(law('CA', 'Penal', '187', 'West')), /also give the year/);
  assert.match(F.codeCheck(law('PA', '80', '1')), /79 titles/);
  for (const s of Object.keys(S.STATES)) assert.ok(S.note(s), s);
});

test('every subject on the lists is found by its full name and by its abbreviation, and only once', () => {
  for (const [code, { subjects, form }] of Object.entries(S.STATES)) {
    if (!subjects) continue;
    assert.equal(new Set(subjects.map((x) => x.abbr)).size, subjects.length, code);
    for (const { name, abbr } of subjects) for (const typed of [name, abbr, name.toUpperCase(), name.replace(/ and /g, ' & '), name + (code === 'NY' ? ' Law' : ' Code')]) {
      assert.equal(F.tidyCode(law(code, typed, '1')).codeSubject, abbr, code + ' ' + typed);
    }
    for (const { abbr } of subjects.filter((x) => !/C\.P\.L\.R|Crim\. Proc/.test(x.abbr))) {
      const text = form.replace('{}', () => abbr) + ' § 12.3(a).';
      assert.equal(F.bluebook(law('', '', text)), text);
    }
  }
});

test('no short form; the row is typed; tidying twice changes nothing', () => {
  const c = { ...law('TX', 'Penal', '19.02', 'West', '2021'), sectionName: 'Murder', quote: 'intentionally' };
  assert.match(Short.shortForm(c).none, /cases only/);
  const row = F.toRow(c);
  assert.equal(row.length, F.HEADERS.length);
  assert.deepEqual([row[1], row[2], row[3], row[4], row[8], row[10], row[12]], ['Murder', 'Tex. Penal Code Ann. § 19.02 (West 2021)', '', '', 'Tex. Penal Code Ann. § 19.02 (West 2021).', 'intentionally', 'State statute']);
  assert.equal(F.captureName(c), 'Tex. Penal Code Ann. § 19.02 (West 2021)');
  const once = F.tidyCode(c);
  assert.deepEqual(F.tidyCode(once), once);
});
