const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../extension/src/format.js');

test('normalizeCitation cleans common reporters', () => {
  assert.equal(F.normalizeCitation('384 US 436'), '384 U.S. 436');
  assert.equal(F.normalizeCitation('384 U. S. 436'), '384 U.S. 436');
  assert.equal(F.normalizeCitation('86 S.Ct. 1602'), '86 S. Ct. 1602');
  assert.equal(F.normalizeCitation('16 L.Ed.2d 694'), '16 L. Ed. 2d 694');
  assert.equal(F.normalizeCitation('223 N.E. 3d 1'), '223 N.E.3d 1');
  assert.equal(F.normalizeCitation('500 F. 3d 100'), '500 F.3d 100');
  assert.equal(F.normalizeCitation('12 F.Supp.2d 34'), '12 F. Supp. 2d 34');
  assert.equal(F.normalizeCitation('45 So.3d 67'), '45 So. 3d 67');
  assert.equal(F.normalizeCitation('2023 Ohio 2720'), '2023-Ohio-2720');
  assert.equal(F.normalizeCitation('10 Ohio Misc. 9'), '10 Ohio Misc. 9', 'unknown reporters are left alone');
});

test('pickCitation prefers U.S. Reports and skips LEXIS', () => {
  assert.equal(F.pickCitation(['1966 U.S. LEXIS 2817', '86 S. Ct. 1602', '384 U.S. 436']), '384 U.S. 436');
  assert.equal(F.pickCitation(['2023 Ohio 2720', '223 N.E.3d 1']), '2023-Ohio-2720');
  assert.equal(F.pickCitation([]), '');
});

test('courtAbbrev', () => {
  assert.equal(F.courtAbbrev('Supreme Court of the United States', '384 U.S. 436'), 'U.S.');
  assert.equal(F.courtAbbrev('Supreme Court', '384 U.S. 436'), 'U.S.');
  assert.equal(F.courtAbbrev('Ohio Court of Appeals', '2023-Ohio-2720'), 'Ohio Ct. App.');
  assert.equal(F.courtAbbrev('Court of Appeals for the Ninth Circuit', '1 F.4th 1'), '9th Cir.');
  assert.equal(F.courtAbbrev('Court of Appeals, 2nd Circuit', '1 F.4th 1'), '2d Cir.');
  assert.equal(F.courtAbbrev('District Court, S.D. New York', '1 F. Supp. 3d 1'), 'S.D.N.Y.');
  assert.equal(F.courtAbbrev('Dist. Court, ND California', '1 F. Supp. 3d 1'), 'N.D. Cal.');
  assert.equal(F.courtAbbrev('District Court, D. Massachusetts', '1 F. Supp. 3d 1'), 'D. Mass.');
  assert.equal(F.courtAbbrev('Supreme Court of Texas', '1 S.W.3d 1'), 'Tex.');
  assert.equal(F.courtAbbrev('Court of Criminal Appeals of Tennessee', ''), 'Tenn. Crim. App.');
  assert.equal(F.courtAbbrev('', ''), '');
});

test('bluebook string', () => {
  assert.equal(
    F.bluebook({ caseName: 'Miranda v. Arizona', citation: '384 U.S. 436', court: '', dateDecided: 'June 13, 1966' }),
    'Miranda v. Arizona, 384 U.S. 436 (1966).');
  assert.equal(
    F.bluebook({ caseName: 'State v. Grant', citation: '2023-Ohio-2720', court: 'Ohio Ct. App.', dateDecided: 'Aug. 7, 2023' }),
    'State v. Grant, 2023-Ohio-2720 (Ohio Ct. App. 2023).');
  assert.equal(F.bluebook({ caseName: 'Smith v. Jones', citation: '', court: '', dateDecided: '' }), 'Smith v. Jones.');
  assert.equal(F.bluebook({}), '');
});

test('CSV has the README columns and defuses formulas', () => {
  const csv = F.toCsv([{ timestamp: '2026-11-29 12:00', caseName: '=HYPERLINK("x")', citation: '1 U.S. 1',
    court: '', dateDecided: '1999', matter: 'Smith v. Jones', section: 'Arg "II"', url: 'https://example.com' }]);
  const lines = csv.trim().split('\r\n');
  assert.equal(lines[0], F.HEADERS.map((h) => '"' + h + '"').join(','));
  assert.equal(F.HEADERS.length, 10);
  assert.match(lines[1], /^"2026-11-29 12:00","'=HYPERLINK\(""x""\)","1 U\.S\. 1"/);
  assert.match(lines[1], /"Smith v\. Jones — Arg ""II"""/);
});

test('a typed citation is tidied, and Westlaw or Lexis cites are kept when typed', () => {
  assert.equal(F.normalizeCitation('384 us 436'), '384 U.S. 436');
  assert.equal(F.normalizeCitation('45 so 3d 12'), '45 So. 3d 12');
  assert.equal(F.normalizeCitation('2024 WL 1234567'), '2024 WL 1234567');
});
