// Unreported cases (docket number, full date) and federal trial court names: issue #31.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const F = require('../extension/src/format.js');
const S = require('../extension/src/scrapers.js');
const { load } = require('./helpers.js');
const { courts } = require('./fixtures/courtlistener-courts.json');

const CL = 'https://www.courtlistener.com/opinion/1/x/';
const green = { caseName: 'State v. Green', court: 'Wis. Ct. App.', dateDecided: 'October 30, 2013', docketNumber: '2012AP1475-CR' };

test('CourtListener: the docket number is read, and "Unknown" is blank', () => {
  assert.equal(S.scrapePage(load('courtlistener-grant.html', CL), CL).docketNumber, '11-22-08');
  const doc = load('courtlistener-grant.html', CL);
  const li = [...doc.querySelectorAll('li')].find((n) => n.textContent.startsWith('Docket Number'));
  li.innerHTML = '<strong>Docket Number:</strong> Unknown';
  assert.equal(S.scrapePage(doc, CL).docketNumber, '');
  li.remove();
  assert.equal(S.scrapePage(doc, CL).docketNumber, '');
});

test('CourtListener page of an unreported case, start to finish', () => {
  const d = S.scrapePage(load('courtlistener-unreported.html', CL), CL);
  const citation = F.pickCitation(d.allCitations);
  const draft = { ...d, citation, court: F.courtAbbrev(d.court, citation) };
  assert.equal(F.bluebook(draft), 'Doe v. Acme Corp., No. 1:24-cv-10001 (D. Mass. Sept. 3, 2025).');
  assert.deepEqual(F.missingParts(draft), []);
});

// As seen on five live opinions from December 2026.
test('CourtListener: "Citations: None known" is no citation', () => {
  const d = S.scrapePage(load('courtlistener-recent.html', CL), CL);
  assert.deepEqual(d.allCitations, []);
  assert.equal(d.docketNumber, 'Civil Action No. 2026-0001');
  const draft = { ...d, citation: F.pickCitation(d.allCitations), court: F.courtAbbrev(d.court, '') };
  assert.deepEqual(F.missingParts(draft), []);
  assert.equal(F.bluebook(draft), 'Roe v. Example Agency, No. 2026-0001 (D.D.C. Dec. 23, 2026).');
});

test('a docket number that says what kind it is keeps that, without a second "No."', () => {
  const draft = (docketNumber) => F.bluebook({ ...green, docketNumber }).match(/Green, (.*) \(/)[1];
  for (const [raw, want] of [['Misc. No. 2026-0188', 'Misc. No. 2026-0188'], ['Criminal Nos. 24-1, 24-2', 'Criminal Nos. 24-1, 24-2'],
    ['Civil Action Nos. 24-1, 24-2', 'Nos. 24-1, 24-2'], ['Case No. 12-CV-6666 (KMK)', 'No. 12-CV-6666 (KMK)'], ['104,562-0', 'No. 104,562-0'],
    ['No. 13 Civ. 1599 CM', 'No. 13 Civ. 1599 CM'], ['SJC 13861', 'No. SJC 13861'], ['S291235', 'No. S291235']]) assert.equal(draft(raw), want, raw);
});

test('draft forms: no citation, WL and LEXIS', () => {
  assert.equal(F.bluebook(green), 'State v. Green, No. 2012AP1475-CR (Wis. Ct. App. Oct. 30, 2013).');
  assert.equal(F.bluebook({ ...green, citation: '2013 WL 5811261' }),
    'State v. Green, No. 2012AP1475-CR, 2013 WL 5811261 (Wis. Ct. App. Oct. 30, 2013).');
  assert.equal(F.bluebook({ ...green, citation: '2013 Wisc. App. LEXIS 912' }),
    'State v. Green, No. 2012AP1475-CR, 2013 Wisc. App. LEXIS 912 (Wis. Ct. App. Oct. 30, 2013).');
  assert.match(F.bluebook({ ...green, docketNumber: '06-55405, 06-55406' }), /, Nos\. 06-55405, 06-55406 \(/);
});

test('a reported case shows the year only, and no docket number', () => {
  for (const extra of [{ citation: '1 F.4th 2' }, { citation: '2023-Ohio-2720' }, { citation: '2013 WL 1', regionalCitation: '840 N.W.2d 1' }]) {
    const draft = { ...green, ...extra };
    assert.equal(F.bluebook(draft), `State v. Green, ${extra.regionalCitation || extra.citation} (Wis. Ct. App. 2013).`);
    assert.deepEqual(F.missingParts(draft), []);
    assert.deepEqual(F.missingParts({ ...draft, docketNumber: '', dateDecided: '2013' }), []);
  }
});

test('missingParts names what an unreported draft lacks', () => {
  assert.deepEqual(F.missingParts({ ...green, docketNumber: 'Unknown' }), ['docket number']);
  assert.deepEqual(F.missingParts({ ...green, dateDecided: '2013' }), ['full date']);
  assert.deepEqual(F.missingParts({ caseName: 'Doe v. Roe', citation: '2013 WL 1' }), ['docket number', 'court', 'full date']);
  assert.deepEqual(F.missingParts({}), []);
  assert.equal(F.bluebook({ ...green, docketNumber: 'Unknown', dateDecided: '2013' }), 'State v. Green (Wis. Ct. App. 2013).');
});

test('normalizeDocket, on the forms CourtListener shows (pilot/survey)', () => {
  for (const [raw, want] of [['Unknown', ''], ['', ''], [undefined, ''], ['NO. 1', '1'], ['No. 12-34', '12-34'], ['Docket 13-4829-cv', '13-4829-cv'],
    ['Docket No. 7', '7'], ['Nos. 1, 2', '1, 2'], ['S.F. 23042', 'S.F. 23042'], ['Record 4272', 'Record 4272'], ['1:24-cv-10001', '1:24-cv-10001']]) {
    assert.equal(F.normalizeDocket(raw), want, String(raw));
  }
});

test('fullDate', () => {
  for (const [raw, want] of [['June 13, 1966', 'June 13, 1966'], ['Aug. 7, 2023', 'Aug. 7, 2023'], ['Sept 3 2025', 'Sept. 3, 2025'], ['3 September 2025', 'Sept. 3, 2025'],
    ['2025-09-03', 'Sept. 3, 2025'], ['2025', ''], ['Sept. 2025', ''], ['9/3/2025', ''], ['February 30, 2025', ''], ['', ''], [undefined, '']]) {
    assert.equal(F.fullDate(raw), want, String(raw));
  }
});

test('a capture saved by 0.2.0 still exports, with its columns where they were', () => {
  const old = { id: '1', timestamp: '2026-12-01 10:00', caseName: 'Miranda v. Arizona', citation: '384 U.S. 436', regionalCitation: '',
    court: 'U.S.', dateDecided: 'June 13, 1966', matter: 'M', section: 'S', url: 'https://example.com', synced: true };
  assert.deepEqual(F.toRow(old), ['2026-12-01 10:00', 'Miranda v. Arizona', '384 U.S. 436', '', 'U.S.', 'June 13, 1966', 'M — S',
    'https://example.com', 'Miranda v. Arizona, 384 U.S. 436 (1966).', '', '', '', 'Case']);
  assert.deepEqual(F.HEADERS, ['Timestamp', 'Case name', 'Citation', 'Regional citation', 'Court', 'Date decided',
    'Matter / section', 'Source URL', 'Full Bluebook-style string', 'Docket number', 'Quote', 'Pincite', 'Type']);
  assert.equal(F.toRow({ ...old, docketNumber: '759' })[9], '759');
  assert.match(F.toCsv([{ ...old, docketNumber: '759' }]), /"759","","","Case"\r\n$/);
});

test('every bankruptcy court on CourtListener\'s list', () => {
  const list = courts.filter((c) => c.type === 'FB');
  assert.equal(list.length, 95);
  for (const { name } of list) {
    const got = F.courtAbbrev(name);
    // The same district's trial court, with "Bankr." in front.
    assert.equal(got, 'Bankr. ' + F.courtAbbrev(name.replace('Bankruptcy', 'District')), name);
    assert.match(got, /^Bankr\. [NSEWMC]?\.?D\. ?[A-Z]/, name);
    assert.ok(F.courtKnown(name), name);
  }
  for (const [name, want] of [['S.D. New York', 'Bankr. S.D.N.Y.'], ['N.D. California', 'Bankr. N.D. Cal.'], ['S.D. Florida.', 'Bankr. S.D. Fla.'],
    ['D. Guam', 'Bankr. D. Guam'], ['D. Puerto Rico', 'Bankr. D.P.R.'], ['D. Virgin Islands', 'Bankr. D.V.I.'],
    ['Northern Mariana Islands', 'Bankr. D. N. Mar. I.'], ['District of Columbia', 'Bankr. D.D.C.']]) {
    assert.equal(F.courtAbbrev('United States Bankruptcy Court, ' + name), want);
  }
  assert.equal(F.bluebook({ caseName: 'In re Smith', citation: '500 B.R. 1', dateDecided: '2013',
    court: F.courtAbbrev('United States Bankruptcy Court, S.D. New York', '500 B.R. 1') }), 'In re Smith, 500 B.R. 1 (Bankr. S.D.N.Y. 2013).');
});

test('D.D.C. and other district court forms', () => {
  for (const [name, want] of [['District Court, District of Columbia', 'D.D.C.'], ['United States District Court for the District of Columbia', 'D.D.C.'],
    ['United States District Court for the Southern District of New York', 'S.D.N.Y.'], ['District Court, Canal Zone', 'D.C.Z.'],
    ['District Court, N.D. West Virginia', 'N.D. W. Va.'], ['District Court, D. Guam', 'D. Guam']]) assert.equal(F.courtAbbrev(name), want);
});

test('the federal district and bankruptcy courts that reach the fallback', (t) => {
  const unknown = courts.filter((c) => !F.courtKnown(c.name)).map((c) => c.name);
  t.diagnostic('No abbreviation, so the popup asks the user to check: ' + unknown.join('; '));
  // Closed in the 1800s or 1912, or a state's appellate panel: no abbreviation found in the Indigo Book.
  assert.deepEqual(unknown.sort(), [
    'Bankruptcy Appellate Panel of Massachusetts', 'Bankruptcy Appellate Panel, D. Maine', 'Circuit Court for California',
    'District Court, Orleans', 'U.S. Circuit Court for the District of Delaware', 'U.S. Circuit Court for the District of North Carolina',
    'U.S. Circuit Court for the District of Tennessee',
  ]);
  assert.equal(F.courtAbbrev('Bankruptcy Appellate Panel, D. Maine'), 'Bankruptcy Appellate Panel, D. Maine', 'left spelled out');
  assert.equal(F.courtAbbrev('Bankruptcy Appellate Panel of the First Circuit'), 'B.A.P. 1st Cir.');
});
