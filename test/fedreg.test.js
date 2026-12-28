// The Federal Register, and appendices of the U.S. Code and the C.F.R.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../extension/src/format.js');
const R = require('../extension/src/fedreg.js');
const Short = require('../extension/src/shortform.js');

const reg = (regName, regVolume, regPage, regDate, regCfr = '', regKind = '') => ({ type: 'fedreg', regName, regVolume, regPage, regDate, regCfr, regKind });
const pasted = (text) => F.bluebook({ type: 'fedreg', ...R.parse(text) });
const code = (type, uscTitle, codeSection, codeYear) => F.bluebook({ type, uscTitle, codeSection, codeYear });

// Printed in the guides, read Dec 27, 2026. Pasted whole, each comes back the same.
const GUIDES = [
  // Basic Legal Citation, § 2-420 and § 6-540
  'Termination of the Designation of Haiti for Temporary Protected Status, 90 Fed. Reg. 28760 (July 1, 2025) (with an effective date of Sept. 2, 2025).',
  // Indigo Book 2.0: after R19.5, R20.2 and Table T2 (SEC)
  'Rates for Interstate Inmate Calling Services, 85 Fed. Reg. 67,450 (Oct. 23, 2020) (to be codified at 47 C.F.R. pt. 64).',
  'Rates for Interstate Inmate Calling Services, 85 Fed. Reg. 67,480 (proposed Oct. 23, 2020) (to be codified at 47 C.F.R. pt. 64).',
  'Prop. Treas. Reg. § 1.704-1, 48 Fed. Reg. 9871, 9872 (Mar. 9, 1983).',
  'SEC Staff Accounting Bulletin No. 99, 64 Fed. Reg. 45150 (Aug. 19, 1999).',
];

test('the guides\' own examples, pasted whole and from their boxes', () => {
  for (const cite of GUIDES) {
    assert.equal(pasted(cite), cite);
    const c = { type: 'fedreg', ...R.parse(cite) };
    assert.deepEqual(F.missingParts(c), [], cite);
    assert.equal(F.codeCheck(c), '', cite);
  }
  // LII prints this one's pages with spaces round the hyphen; other ranges here have none.
  assert.equal(pasted('Extension of Expiration Dates for 13 Body System Listings, 90 Fed. Reg. 43,911 - 43,912 (Sept. 11, 2025) (revising 20 C.F.R. § 401.85).'),
    'Extension of Expiration Dates for 13 Body System Listings, 90 Fed. Reg. 43,911-43,912 (Sept. 11, 2025) (revising 20 C.F.R. § 401.85).');
  // The Indigo Book's own slips: no point after "Reg", and April in full.
  assert.equal(pasted('SEC Whistleblower Rules, Exchange Act Release No. 75592, 80 Fed. Reg 47829 (Aug. 10, 2015).'), 'SEC Whistleblower Rules, Exchange Act Release No. 75592, 80 Fed. Reg. 47829 (Aug. 10, 2015).');
  assert.equal(pasted('Exec. Order 14,023, 86 Fed. Reg. 19569 (April 9, 2021).'), 'Exec. Order 14,023, 86 Fed. Reg. 19569 (Apr. 9, 2021).');
  // Cornell University Library: only a year, and a web address, which is left out.
  const loan = { type: 'fedreg', ...R.parse('Energy Efficiency and Conservation Loan Program, 78 Fed. Reg. 73356 (2013) (to be codified at 7 C.F.R. pts. 1710, 1717, 1721, 1724, 1730). https://www.govinfo.gov/app/details/FR-2013-12-05/2013-29158') };
  assert.equal(F.bluebook(loan), 'Energy Efficiency and Conservation Loan Program, 78 Fed. Reg. 73356 (2013) (to be codified at 7 C.F.R. pts. 1710, 1717, 1721, 1724, 1730).');
  assert.deepEqual(F.missingParts(loan), ['full date']);
});

test('other ways to type or paste it', () => {
  for (const [text, want] of [
    ['90 FR 5590, Jan. 17, 2025', '90 Fed. Reg. 5590 (Jan. 17, 2025).'],
    ['90 F.R. 5590', '90 Fed. Reg. 5590.'],
    ['60 Federal Register 50379 (1995-09-29)', '60 Fed. Reg. 50379 (Sept. 29, 1995).'],
    ['85 F.R. 76262 (proposed November 27, 2020) (to be codified at 50 CFR parts 223, 226)', '85 Fed. Reg. 76262 (proposed Nov. 27, 2020) (to be codified at 50 C.F.R. pts. 223, 226).'],
    ['85 Fed. Reg. 1 (proposed on Jan. 2, 2020)', '85 Fed. Reg. 1 (proposed Jan. 2, 2020).'],
    ['90 Fed. Reg. 5590 (revising 20 C.F.R. § 401.85(a))', '90 Fed. Reg. 5590 (revising 20 C.F.R. § 401.85(a)).'],
  ]) assert.equal(pasted(text), want, text);
  assert.equal(F.bluebook(reg('A Rule,', 'vol. 85', 'p. 67450', '2020-10-23', '(to be codified at 47 CFR part 64)')), 'A Rule, 85 Fed. Reg. 67450 (Oct. 23, 2020) (to be codified at 47 C.F.R. pt. 64).');
  assert.equal(F.bluebook(reg('A Rule', '85 Fed. Reg.', '67450', '(proposed Oct. 23, 2020)')), 'A Rule, 85 Fed. Reg. 67450 (proposed Oct. 23, 2020).');
  // The whole citation without a name, pasted in the page box: the name stays.
  assert.equal(F.bluebook(reg('A Rule', '', '85 Fed. Reg. 67,450 (Oct. 23, 2020)', '')), 'A Rule, 85 Fed. Reg. 67,450 (Oct. 23, 2020).');
  assert.equal(F.bluebook(reg('85 Fed. Reg. 67,450', '', '', '')), '85 Fed. Reg. 67,450.');
  assert.equal(F.bluebook(reg('', '', '', '')), '');
  const once = R.tidy(reg('', '', GUIDES[2], ''));
  assert.deepEqual(R.tidy(once), once, 'tidied twice is the same');
});

test('what isn\'t a Federal Register citation, or can\'t all be placed, isn\'t read', () => {
  for (const s of ['', '384 U.S. 436', '100 F.R.D. 5', '1 F.3d 2', '20 CFR 404.1', '449 Minn. Reg. 1022 (March 3, 2025)', '90 Fed. Reg.', '90 Fed. Reg. 28760 and see 91 Fed. Reg. 5', 'Fed. Reg. Weekly']) assert.equal(R.parse(s), null, s);
});

test('what is missing or looks odd is said', () => {
  assert.deepEqual(F.missingParts(reg('', '', '', '')), ['name', 'volume number', 'page number', 'full date']);
  assert.deepEqual(F.missingParts(reg('A Rule', '90', '1', '2025')), ['full date']);
  assert.match(F.codeCheck(reg('A', '90', '1', 'July 1, 2024')), /Volume 90 .* 2025, but the date is in 2024/);
  assert.match(F.codeCheck(reg('A', '90', '1', 'July 1, 2025', '47 C.F.R. 64')), /type pt\./);
  assert.equal(F.codeCheck(reg('A', '90', '1', 'July 1, 2025', '47 C.F.R. pt. 64')), '');
});

test('the CSV row, and no short form', () => {
  const c = { ...R.tidy(reg('', '', GUIDES[1], '')), quote: 'words', matter: 'Doe' };
  const row = F.toRow(c);
  assert.equal(row.length, F.HEADERS.length);
  assert.deepEqual([row[1], row[2], row[5], row[8], row[10], row[12]], ['Rates for Interstate Inmate Calling Services', '85 Fed. Reg. 67,450', 'Oct. 23, 2020', GUIDES[1], 'words', 'Federal Register']);
  assert.match(Short.shortForm(c).none, /cases only/);
});

test('a U.S. Code appendix', () => {
  for (const [t, s, y, want] of [
    ['', '5 U.S.C. app. § 4 (2018)', '', null], // the year has its own box
    ['', '5 U.S.C. app. § 4', '2018', '5 U.S.C. app. § 4 (2018).'], // High Point University's example
    ['5', 'App. § 4', '', '5 U.S.C. app. § 4.'],
    ['5', 'appendix 4', '', '5 U.S.C. app. § 4.'],
    ['5 U.S.C. App.', '4', '', '5 U.S.C. app. § 4.'],
    ['5 U.S.C. app.', 'app. § 4', '', '5 U.S.C. app. § 4.'],
    ['50', 'app. §§ 1, 5 (b)', '', '50 U.S.C. app. §§ 1, 5(b).'],
    ['50', 'app. 501-597', '', '50 U.S.C. app. §§ 501-597.'],
    ['', '28 U.S.C. app.', '', '28 U.S.C. app.'],
    ['', '18 USC App. 3 § 4', '', '18 U.S.C. app. 3 § 4.'],
    ['18', 'app. 3', '', '18 U.S.C. app. 3.'],
    ['18', 'App. III, § 4', '', '18 U.S.C. app. III § 4.'],
  ]) {
    if (want) assert.equal(code('statute', t, s, y), want, s);
    const once = F.tidyCode({ type: 'statute', uscTitle: t, codeSection: s });
    assert.deepEqual(F.tidyCode(once), once, s);
    if (want) assert.deepEqual([F.missingParts(once), F.codeCheck(once)], [[], ''], s);
  }
  assert.equal(code('statute', '3', '301 app.'), '3 U.S.C. § 301 app.', 'printed after a section, not a title\'s appendix');
});

test('a C.F.R. appendix', () => {
  for (const [t, s, want] of [
    // Bowen v. Yuckert and Sutton v. United Air Lines, as the Court prints them
    ['', '20 CFR pt. 404, subpt. P, App. 1', '20 C.F.R. pt. 404, subpt. P, app. 1.'],
    ['', '28 CFR pt. 35, App. A, §35.104', '28 C.F.R. pt. 35, app. A, § 35.104.'],
    ['', '29 CFR pt. 1630, App. §1630.2(j)', '29 C.F.R. pt. 1630, app. § 1630.2(j).'],
    // the headings on LII's pages
    ['', '40 CFR Appendix A-1 to Part 60 \u2014 Test Methods 1 through 2F', '40 C.F.R. pt. 60, app. A-1.'],
    ['20', 'Appendix 1 to Subpart P of Part 404\u2014Listing of Impairments', '20 C.F.R. pt. 404, subpt. P, app. 1.'],
    ['45', 'part 84 app. a', '45 C.F.R. pt. 84, app. A.'],
    ['41', 'pt. 60-250, appendix B', '41 C.F.R. pt. 60-250, app. B.'],
    ['29', 'Appendix to Part 1630', '29 C.F.R. pt. 1630, app.'],
    ['34', 'pt. 300, app. A.II', '34 C.F.R. pt. 300, app. A.II.'],
    ['20', 'pt. 404, subpart P, appendix 1 \u00a7 12.04', '20 C.F.R. pt. 404, subpt. P, app. 1, § 12.04.'],
    ['28', 'pt. 35, app. A, §§ 35.104, 35.105', '28 C.F.R. pt. 35, app. A, §§ 35.104, 35.105.'],
  ]) {
    assert.equal(code('regulation', t, s), want, s);
    const once = F.tidyCode({ type: 'regulation', uscTitle: t, codeSection: s });
    assert.deepEqual(F.tidyCode(once), once, s);
    assert.deepEqual([F.missingParts(once), F.codeCheck(once)], [[], ''], s);
  }
  assert.equal(code('regulation', '45', 'pt. 84, app. A', '2020'), '45 C.F.R. pt. 84, app. A (2020).');
  assert.equal(code('regulation', '29', '1630.2(l) app.'), '29 C.F.R. § 1630.2(l) app.');
  assert.deepEqual(F.missingParts({ type: 'regulation', uscTitle: '45', codeSection: 'app. A' }), ['section number']);
});

test('an appendix of the other code moves or is flagged, and the note says where the form is from', () => {
  assert.equal(F.tidyCode({ type: 'statute', codeSection: '45 C.F.R. pt. 84, App. A' }).type, 'regulation');
  assert.equal(F.tidyCode({ type: 'regulation', codeSection: '5 U.S.C. App. § 4' }).type, 'statute');
  assert.equal(F.tidyCode({ type: 'case', codeSection: '5 U.S.C. App. § 4' }).type, 'statute');
  assert.match(F.codeCheck({ type: 'statute', uscTitle: '45', codeSection: 'Appendix A to Part 84' }), /choose Regulation/);
  const note = (type, uscTitle, codeSection) => F.appendixNote({ type, uscTitle, codeSection });
  assert.match(note('regulation', '45', 'pt. 84, app. A'), /no form for a C\.F\.R\. appendix.*Supreme Court/);
  assert.match(note('statute', '5', 'app. § 4'), /no form for a U\.S\. Code appendix.*Solicitor General writes \u201cApp\.\u201d$/);
  assert.match(note('statute', '18', 'app. 3 § 4'), /no source was found/);
  assert.match(note('statute', '50', 'app. § 5'), /eliminated/);
  for (const c of [['statute', '42', '1983'], ['regulation', '29', 'pt. 1604'], ['regulation', '29', '1604.11']]) assert.equal(note(...c), '');
  assert.equal(F.appendixNote(reg('A', '90', '1', '')), '');
});
