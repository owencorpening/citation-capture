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
  assert.equal(F.courtAbbrev(d.court, citation), '');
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
