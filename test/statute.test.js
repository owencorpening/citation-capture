// Federal statutes: Cornell LII's U.S. Code pages, and the draft citation.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { load } = require('./helpers.js');
const S = require('../extension/src/scrapers.js');
const F = require('../extension/src/format.js');
const Short = require('../extension/src/shortform.js');

const cite = (uscTitle, codeSection, codeYear) => F.bluebook({ type: 'statute', uscTitle, codeSection, codeYear });
const read = (h1, path = '42/1983') => S.scrapePage(new JSDOM(`<h1 id="page_title">${h1}</h1>`).window.document, 'https://www.law.cornell.edu/uscode/text/' + path);

test('a section page fills in title, section and name, and no year', () => {
  const d = S.scrapePage(load('lii-section.html', 'https://www.law.cornell.edu/uscode/text/42/1983'), 'https://www.law.cornell.edu/uscode/text/42/1983');
  assert.deepEqual([d.source, d.type, d.uscTitle, d.codeSection, d.sectionName, d.manual], ['lii', 'statute', '42', '1983', 'Civil action for deprivation of rights', false]);
  assert.equal(d.codeYear, undefined);
  assert.equal(F.bluebook(d), '42 U.S.C. § 1983.');
});

test('other section numbers on LII', () => {
  for (const [h1, title, section, name] of [
    ['42 U.S. Code § 2000e-2 - Unlawful employment practices', '42', '2000e-2', 'Unlawful employment practices'],
    ['42 U.S. Code § 2000e\u20132 - Unlawful employment practices', '42', '2000e-2', 'Unlawful employment practices'],
    ['5 U.S. Code § 552a - Records maintained on individuals', '5', '552a', 'Records maintained on individuals'],
    ['42 U.S. Code § 1983', '42', '1983', ''],
  ]) { const d = read(h1); assert.deepEqual([d.uscTitle, d.codeSection, d.sectionName, d.manual], [title, section, name, false], h1); }
});

test('what can\'t be read is left blank', () => {
  for (const [h1, title] of [
    ['42 U.S. Code Chapter 21 - CIVIL RIGHTS', '42'],
    ['42 U.S. Code §§ 1973 to 1973p - Transferred', '42'],
    ['28a U.S. Code Appendix 28a - JUDICIAL PERSONNEL FINANCIAL DISCLOSURE REQUIREMENTS', ''],
    ['U.S. Code: Title 42 \u2014 THE PUBLIC HEALTH AND WELFARE', ''],
    ['', ''],
  ]) { const d = read(h1); assert.deepEqual([d.uscTitle, d.codeSection, d.sectionName, d.caseName, d.manual], [title, '', '', '', true], h1); }
});

test('only the U.S. Code part of LII is read as a statute', () => {
  assert.equal(S.detectSource('https://www.law.cornell.edu/uscode/text/42/1983#a'), 'lii');
  for (const u of ['https://www.law.cornell.edu/cfr/text/29/1604.11', 'https://www.law.cornell.edu/supremecourt/text/384/436', 'https://law.cornell.edu.example.com/uscode/text/42/1983']) assert.equal(S.detectSource(u), 'other', u);
});

test('the draft: subsections, several sections, and the year only when typed', () => {
  for (const [t, s, y, want] of [
    ['42', '1983(a)(1)', '', '42 U.S.C. § 1983(a)(1).'],
    ['Title 42', '\u00a7 1983 (a) (1)', '', '42 U.S.C. § 1983(a)(1).'],
    ['', '42 USC 1983', '', '42 U.S.C. § 1983.'],
    ['42 U.S.C.', 'section 1983.', '', '42 U.S.C. § 1983.'],
    ['42', '2000e-2', '', '42 U.S.C. § 2000e-2.'],
    ['42', '1983(a), (c)', '', '42 U.S.C. § 1983(a), (c).'],
    ['42', '1983(a) and (b)', '', '42 U.S.C. § 1983(a) and (b).'],
    ['42', '1981, 1983', '', '42 U.S.C. §§ 1981, 1983.'],
    ['28', '1346(b), 2671-2680', '', '28 U.S.C. §§ 1346(b), 2671-2680.'],
    ['42', '1981\u20131983', '', '42 U.S.C. §§ 1981-1983.'],
    ['42', '§§2000e-2000e-17', '', '42 U.S.C. §§ 2000e-2000e-17.'],
    ['42', '2000e to 2000e-17', '', '42 U.S.C. §§ 2000e to 2000e-17.'],
    ['42', '402(k)', '2025', '42 U.S.C. § 402(k) (2025).'],
    ['42', '402(k)(5)', '(2020) (prior to the 2025 amendment)', '42 U.S.C. § 402(k)(5) (2020) (prior to the 2025 amendment).'],
    ['42', '', '', '42 U.S.C.'],
    ['', '', '', ''],
  ]) assert.equal(cite(t, s, y), want, s);
});

test('missing parts are named; the C.F.R. is not taken for the U.S. Code', () => {
  const missing = (uscTitle, codeSection) => F.missingParts({ type: 'statute', uscTitle, codeSection });
  assert.deepEqual(missing('42', '§§ 1981, 1983'), []);
  assert.deepEqual(missing('', ''), ['title number', 'section number']);
  assert.deepEqual(missing('Cal. Civ.', '1983'), ['title number']);
  assert.deepEqual(missing('29', '29 C.F.R. § 1604.11'), ['section number']);
});

test('no short form; the row is typed; an old capture is a case', () => {
  const c = { type: 'statute', uscTitle: '42', codeSection: '1983', sectionName: 'Civil action', quote: 'liable' };
  assert.match(Short.shortForm(c).none, /cases only/);
  const row = F.toRow(c);
  assert.equal(row.length, F.HEADERS.length);
  assert.deepEqual([row[1], row[2], row[8], row[10], row[12]], ['Civil action', '42 U.S.C. § 1983', '42 U.S.C. § 1983.', 'liable', 'Statute']);
  const old = F.toRow({ caseName: 'A v. B', citation: '1 F.3d 2', court: '1st Cir.', dateDecided: '1993' });
  assert.deepEqual([old[1], old[2], old[12]], ['A v. B', '1 F.3d 2', 'Case']);
});

test('a quote on LII keeps the space between a heading and its text', () => {
  const { readSelection } = require('../extension/src/selection.js');
  const doc = new JSDOM('<div id="s"><span class="num">(a)</span><span class="heading"> Employer practices</span><span class="chapeau">It shall be unlawful</span></div>').window.document;
  doc.getSelection().selectAllChildren(doc.getElementById('s'));
  assert.equal(readSelection(doc, 'lii').quote, '(a) Employer practices It shall be unlawful');
});
