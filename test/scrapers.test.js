const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../extension/src/scrapers.js');
const F = require('../extension/src/format.js');
const { load } = require('./helpers.js');

test('detectSource', () => {
  assert.equal(S.detectSource('https://www.courtlistener.com/opinion/107252/miranda-v-arizona/'), 'courtlistener');
  assert.equal(S.detectSource('https://scholar.google.com/scholar_case?case=1'), 'scholar');
  assert.equal(S.detectSource('https://1.next.westlaw.com/Document/x'), 'westlaw');
  assert.equal(S.detectSource('https://plus.lexis.com/document/'), 'lexis');
  assert.equal(S.detectSource('https://app.vlex.com/vid/1'), 'fastcase');
  assert.equal(S.detectSource('https://evil-westlaw.com.example.org/'), 'other');
  assert.equal(S.detectSource('not a url'), 'other');
});

test('CourtListener: Miranda v. Arizona', () => {
  const url = 'https://www.courtlistener.com/opinion/107252/miranda-v-arizona/';
  const d = S.scrapePage(load('courtlistener-miranda.html', url), url);
  assert.equal(d.source, 'courtlistener');
  assert.equal(d.manual, false);
  assert.equal(d.caseName, 'Miranda v. Arizona');
  assert.equal(d.court, 'Supreme Court of the United States');
  assert.equal(d.dateDecided, 'June 13, 1966');
  assert.equal(d.allCitations.length, 7);
  const citation = F.pickCitation(d.allCitations);
  const court = F.courtAbbrev(d.court, citation);
  assert.equal(F.bluebook({ caseName: d.caseName, citation, court, dateDecided: d.dateDecided }),
    'Miranda v. Arizona, 384 U.S. 436 (1966).');
});

test('CourtListener: State v. Grant (Ohio)', () => {
  const url = 'https://www.courtlistener.com/opinion/9430659/state-v-grant/';
  const d = S.scrapePage(load('courtlistener-grant.html', url), url);
  const citation = F.pickCitation(d.allCitations);
  const court = F.courtAbbrev(d.court, citation);
  assert.equal(F.bluebook({ caseName: d.caseName, citation, court, dateDecided: d.dateDecided }),
    'State v. Grant, 2023-Ohio-2720 (Ohio Ct. App. 2023).');
});

test('Google Scholar (fixture not checked against a live page)', () => {
  const url = 'https://scholar.google.com/scholar_case?case=1';
  const d = S.scrapePage(load('scholar-miranda.html', url), url);
  assert.equal(d.caseName, 'Miranda v. Arizona');
  assert.equal(d.court, 'Supreme Court');
  assert.equal(d.dateDecided, '1966');
  const citation = F.pickCitation(d.allCitations);
  assert.equal(citation, '384 U.S. 436');
  const court = F.courtAbbrev(d.court, citation);
  assert.equal(court, 'U.S.');
  assert.equal(F.bluebook({ caseName: d.caseName, citation, court, dateDecided: d.dateDecided }), 'Miranda v. Arizona, 384 U.S. 436 (1966).');
});

test('Westlaw: case name only, citation typed by hand', () => {
  const url = 'https://1.next.westlaw.com/Document/abc';
  const d = S.scrapePage(load('westlaw-case.html', url), url);
  assert.equal(d.source, 'westlaw');
  assert.equal(d.manual, true);
  assert.equal(d.caseName, 'Smith v. Jones');
  assert.deepEqual(d.allCitations, []);
});

test('Westlaw without the selector falls back to the title', () => {
  const { JSDOM } = require('jsdom');
  const doc = new JSDOM('<title>Doe v. Roe | Westlaw</title><p>x</p>').window.document;
  const d = S.scrapePage(doc, 'https://next.westlaw.com/x');
  assert.equal(d.caseName, 'Doe v. Roe');
});

test('any other page uses the title', () => {
  const { JSDOM } = require('jsdom');
  const doc = new JSDOM('<title>Roe v. Wade - Some Site</title>').window.document;
  const d = S.scrapePage(doc, 'https://example.com/case');
  assert.equal(d.source, 'other');
  assert.equal(d.manual, true);
  assert.equal(d.caseName, 'Roe v. Wade - Some Site');
});

test('Lexis and Fastcase: case name only, citation typed by hand (fixtures not checked live)', () => {
  for (const [file, url, source] of [
    ['lexis-case.html', 'https://plus.lexis.com/document/?pdmfid=1', 'lexis'],
    ['fastcase-case.html', 'https://app.vlex.com/vid/miranda-1', 'fastcase'],
  ]) {
    const d = S.scrapePage(load(file, url), url);
    assert.equal(d.source, source);
    assert.equal(d.manual, true);
    assert.equal(d.caseName, 'Miranda v. Arizona');
    assert.deepEqual(d.allCitations, []);
    assert.equal(d.url, url);
  }
});

// Google Scholar case pages saved from Scholar on 2026-12-01 (test/fixtures/
// scholar-*.html). Expected values are read from
// each saved page: the short case name in its title ("US" written out, as
// Bluebook does), the citation in its header, the court and the decision year.
function scholarCapture(file) {
  const url = 'https://scholar.google.com/scholar_case?case=1';
  const d = S.scrapePage(load(file, url), url);
  const citation = F.pickCitation(d.allCitations);
  const regionalCitation = F.pickRegional(d.allCitations);
  const court = F.courtAbbrev(d.court, citation);
  return { source: d.source, caseName: d.caseName, citation, regionalCitation, court, year: F.yearOf(d.dateDecided),
    bluebook: F.bluebook({ caseName: d.caseName, citation, regionalCitation, court, dateDecided: d.dateDecided }) };
}

// The Bluebook string cites a state case to its regional reporter with the
// court, and abbreviates case names by Table T6 (and T10 for places).
const SCHOLAR_CASES = [
  ['scholar-brown.html', { caseName: 'Brown v. Board of Education', citation: '347 U.S. 483', regionalCitation: '', court: 'U.S.', year: '1954',
    bluebook: 'Brown v. Bd. of Educ., 347 U.S. 483 (1954).' }],
  ['scholar-sinram.html', { caseName: 'Sinram v. Pennsylvania R. Co.', citation: '61 F.2d 767', regionalCitation: '', court: '2d Cir.', year: '1932',
    bluebook: 'Sinram v. Pa. R.R. Co., 61 F.2d 767 (2d Cir. 1932).' }],
  ['scholar-tarasoff.html', { caseName: 'Tarasoff v. Regents of University of California', citation: '17 Cal. 3d 425',
    regionalCitation: '551 P.2d 334', court: 'Cal.', year: '1976',
    bluebook: 'Tarasoff v. Regents of Univ. of Cal., 551 P.2d 334 (Cal. 1976).' }],
  ['scholar-microsoft.html', { caseName: 'United States v. Microsoft Corp.', citation: '253 F.3d 34', regionalCitation: '', court: 'D.C. Cir.', year: '2001',
    bluebook: 'United States v. Microsoft Corp., 253 F.3d 34 (D.C. Cir. 2001).' }],
  // The saved Inman page shows only 3 N.Y.2d 137, so the regional cite is empty
  // until the user types it (see the next test).
  ['scholar-inman.html', { caseName: 'Inman v. Binghamton Hous. Auth.', citation: '3 N.Y.2d 137', regionalCitation: '', court: 'N.Y.', year: '1957',
    bluebook: 'Inman v. Binghamton Hous. Auth., 3 N.Y.2d 137 (1957).' }],
  ['scholar-lotus.html', { caseName: 'Lotus Development Corp. v. Borland Intern., Inc.', citation: '49 F.3d 807', regionalCitation: '', court: '1st Cir.', year: '1995',
    bluebook: "Lotus Dev. Corp. v. Borland Int'l, Inc., 49 F.3d 807 (1st Cir. 1995)." }],
];

test('Inman with the regional cite typed in: cited to N.E.2d with the court', () => {
  const c = scholarCapture('scholar-inman.html');
  const regionalCitation = F.normalizeCitation('143 NE2d 895');
  assert.equal(regionalCitation, '143 N.E.2d 895');
  assert.equal(F.bluebook({ caseName: c.caseName, citation: c.citation, regionalCitation, court: c.court, dateDecided: '1957' }),
    'Inman v. Binghamton Hous. Auth., 143 N.E.2d 895 (N.Y. 1957).');
});

for (const [file, want] of SCHOLAR_CASES) {
  test(`Google Scholar saved page: ${want.caseName}`, () => {
    assert.deepEqual(scholarCapture(file), { source: 'scholar', ...want });
  });
}
