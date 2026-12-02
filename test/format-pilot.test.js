// The four format.js failures from the self-test pilot (pilot/results.md), on
// the real CourtListener pages: the court name and the "Citations:" line are
// read from the pages saved in pilot/survey/ (each page's visible top, saved
// 2026-12-01), and run through what the popup does with them.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const F = require('../extension/src/format.js');

const SURVEY = path.join(__dirname, '..', 'pilot', 'survey');

// The court line sits right above "Citations: ..." at the top of the page.
function savedPage(id) {
  const lines = fs.readFileSync(path.join(SURVEY, id + '.txt'), 'utf8').split('\n').map((l) => l.trim());
  const at = lines.findIndex((l) => l.startsWith('Citations:'));
  assert.ok(at > 0, id + ': no Citations line in the saved page');
  const citations = lines[at].replace(/^Citations:\s*/, '').split(/\s*,\s*(?=\d)/);
  return { court: lines[at - 1], citations };
}

// What the popup fills in: the picked citation, and the court for it.
function popupFields(id) {
  const { court, citations } = savedPage(id);
  const citation = F.pickCitation(citations);
  return { court: F.courtAbbrev(court, citation), citation };
}

test('D.C. Circuit: "Court of Appeals for the D.C. Circuit" is D.C. Cir. (United States v. Microsoft)', () => {
  assert.equal(savedPage('cl10').court, 'Court of Appeals for the D.C. Circuit');
  assert.deepEqual(popupFields('cl10'), { citation: '253 F.3d 34', court: 'D.C. Cir.' });
});

test('New York Court of Appeals is the high court: N.Y. (MacPherson, Palsgraf)', () => {
  assert.equal(savedPage('cl17').court, 'New York Court of Appeals');
  assert.deepEqual(popupFields('cl17'), { citation: '217 N.Y. 382', court: 'N.Y.' });
  // Palsgraf's page lists an A.L.R. annotation first.
  assert.equal(savedPage('cl16').citations[0], '59 A.L.R. 1253');
  assert.deepEqual(popupFields('cl16'), { citation: '248 N.Y. 339', court: 'N.Y.' });
  assert.equal(F.courtAbbrev('New York Court of Appeals', '162 N.E. 99'), 'N.Y.');
});

test('the official reporter is picked over A.L.R. annotations, workers\' comp cases and the regional reporter (Tarasoff, Li)', () => {
  assert.equal(savedPage('cl18').citations[0], '83 A.L.R. 3d 1166');
  assert.deepEqual(popupFields('cl18'), { citation: '17 Cal. 3d 425', court: 'Cal.' });
  assert.equal(savedPage('cl19').citations[0], '40 Cal. Comp. Cases 258');
  assert.deepEqual(popupFields('cl19'), { citation: '13 Cal. 3d 804', court: 'Cal.' });
});

test('the cases that already passed still come out right', () => {
  assert.deepEqual(popupFields('cl01'), { citation: '384 U.S. 436', court: 'U.S.' }); // Miranda
  assert.deepEqual(popupFields('cl08'), { citation: '159 F.2d 169', court: '2d Cir.' }); // Carroll Towing
  assert.deepEqual(popupFields('cl15'), { citation: '750 F.3d 1339', court: 'Fed. Cir.' }); // Oracle v. Google
  assert.deepEqual(popupFields('cl20'), { citation: '24 Cal. 2d 453', court: 'Cal.' }); // Escola
  assert.deepEqual(popupFields('cl21'), { citation: '196 Va. 493', court: 'Va.' }); // Lucy v. Zehmer
});

test('pickCitation ranks: U.S., federal, official state, regional, then S. Ct.; database cites and A.L.R. last', () => {
  assert.equal(F.pickCitation(['86 S. Ct. 1602', '384 U.S. 436']), '384 U.S. 436');
  assert.equal(F.pickCitation(['346 U.S. App. D.C. 330', '253 F.3d 34']), '253 F.3d 34');
  assert.equal(F.pickCitation(['551 P.2d 334', '17 Cal. 3d 425']), '17 Cal. 3d 425');
  assert.equal(F.pickCitation(['131 Cal. Rptr. 14', '551 P.2d 334']), '131 Cal. Rptr. 14'); // both West regional-type; page order
  assert.equal(F.pickCitation(['1 Media L. Rep. (BNA) 1527', '84 S. Ct. 710']), '84 S. Ct. 710');
  assert.equal(F.pickCitation(['83 A.L.R. 3d 1166', '1976 Cal. LEXIS 297']), '83 A.L.R. 3d 1166'); // nothing better listed
  assert.equal(F.pickCitation(['2023 Ohio 2720', '223 N.E.3d 1']), '2023-Ohio-2720');
});

test('courtAbbrev: high courts with unusual names, and the circuits', () => {
  const cases = [
    ['Court of Appeals for the District of Columbia Circuit', '1 F.4th 1', 'D.C. Cir.'],
    ['Court of Appeals for the Federal Circuit', '1 F.4th 1', 'Fed. Cir.'],
    ['Court of Appeals for the Eleventh Circuit', '1 F.4th 1', '11th Cir.'],
    ['Court of Appeals of Maryland', '1 A.3d 1', 'Md.'],
    ['District of Columbia Court of Appeals', '1 A.3d 1', 'D.C.'],
    ['Massachusetts Supreme Judicial Court', '1 N.E.3d 1', 'Mass.'],
    ['Maine Supreme Judicial Court', '1 A.3d 1', 'Me.'],
    ['Supreme Court of Appeals of West Virginia', '1 S.E.2d 1', 'W. Va.'],
    ['New York Supreme Court', '1 N.Y.S.3d 1', 'N.Y. Sup. Ct.'],
    ['Appellate Division of the Supreme Court of the State of New York', '1 N.Y.S.3d 1', 'N.Y. App. Div.'],
    ['California Court of Appeal', '1 P.3d 1', 'Cal. Ct. App.'],
    ['California Court of Appeal', '100 Cal. App. 4th 1', 'Cal. Ct. App.'],
    ['California Supreme Court', '551 P.2d 334', 'Cal.'],
    ['Supreme Court of Virginia', '84 S.E.2d 516', 'Va.'],
  ];
  for (const [court, cite, want] of cases) assert.equal(F.courtAbbrev(court, cite), want, court + ' + ' + cite);
});

test('the court is always in the Court field; the Bluebook string leaves it out when the reporter names it', () => {
  const pairs = [
    ['U.S.', '384 U.S. 436', true], ['U.S.', '86 S. Ct. 1602', true],
    ['N.Y.', '248 N.Y. 339', true], ['N.Y.', '3 N.Y.2d 137', true], ['N.Y.', '162 N.E. 99', false],
    ['Cal.', '17 Cal. 3d 425', true], ['Cal.', '551 P.2d 334', false], ['Cal.', '100 Cal. App. 4th 1', false],
    ['Cal. Ct. App.', '100 Cal. App. 4th 1', true], ['Cal. Ct. App.', '17 Cal. 3d 425', false],
    ['Va.', '196 Va. 493', true], ['9th Cir.', '239 F.3d 1004', false],
  ];
  for (const [court, cite, named] of pairs) assert.equal(F.reporterNamesCourt(court, cite), named, court + ' + ' + cite);
  assert.equal(F.bluebook({ caseName: 'Palsgraf v. Long Island R.R. Co.', citation: '248 N.Y. 339', court: 'N.Y.', dateDecided: 'May 29, 1928' }),
    'Palsgraf v. Long Island R.R. Co., 248 N.Y. 339 (1928).');
  assert.equal(F.bluebook({ caseName: 'Palsgraf v. Long Island R.R. Co.', citation: '162 N.E. 99', court: 'N.Y.', dateDecided: 'May 29, 1928' }),
    'Palsgraf v. Long Island R.R. Co., 162 N.E. 99 (N.Y. 1928).');
});

test('T6: a lone "R." before a company word is the railroad; an initial is not', () => {
  assert.equal(F.bluebookCaseName('Sinram v. Pennsylvania R. Co.'), 'Sinram v. Pa. R.R. Co.');
  assert.equal(F.bluebookCaseName('Smith v. Baltimore & Ohio Railroad Co.'), 'Smith v. Baltimore & Ohio R.R. Co.');
  assert.equal(F.bluebookCaseName('Palsgraf v. Long Island R.R. Co.'), 'Palsgraf v. Long Island R.R. Co.');
  assert.equal(F.bluebookCaseName('John R. Smith v. Jones'), 'John R. Smith v. Jones');
});
