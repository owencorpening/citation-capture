// Federal regulations: Cornell LII's C.F.R. pages, and the draft citation.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { load } = require('./helpers.js');
const S = require('../extension/src/scrapers.js');
const F = require('../extension/src/format.js');
const Short = require('../extension/src/shortform.js');

const URL_ = 'https://www.law.cornell.edu/cfr/text/';
const read = (h1) => S.scrapePage(new JSDOM(`<h1 id="page_title">${h1}</h1>`).window.document, URL_ + '29/1604.11');
const reg = (uscTitle, codeSection, codeYear) => ({ type: 'regulation', uscTitle, codeSection, codeYear });
const fields = (d) => [d.type, d.uscTitle, d.codeSection, d.sectionName, d.manual];

test('a section page fills in title, section and name, and no year', () => {
  const d = S.scrapePage(load('lii-cfr-section.html', URL_ + '29/1604.11'), URL_ + '29/1604.11');
  assert.equal(d.source, 'lii');
  assert.deepEqual(fields(d), ['regulation', '29', '1604.11', 'Sexual harassment', false]);
  assert.equal(d.codeYear, undefined);
  assert.equal(F.bluebook(d), '29 C.F.R. § 1604.11.');
});

// Headings as LII showed them on December 25, 2026.
test('other section numbers, and a whole part', () => {
  for (const [h1, title, section, name, want] of [
    ['17 CFR § 240.10b-5 - Employment of manipulative and deceptive devices.', '17', '240.10b-5', 'Employment of manipulative and deceptive devices', '17 C.F.R. § 240.10b-5.'],
    ['41 CFR § 60-1.4 - Equal opportunity clause.', '41', '60-1.4', 'Equal opportunity clause', '41 C.F.R. § 60-1.4.'],
    ['26 CFR § 301.7701-3 - Classification of certain business entities.', '26', '301.7701-3', 'Classification of certain business entities', '26 C.F.R. § 301.7701-3.'],
    ['48 CFR § 52.212\u20134 - Terms, etc.', '48', '52.212-4', 'Terms, etc.', '48 C.F.R. § 52.212-4.'],
    ['29 CFR § 1604.11', '29', '1604.11', '', '29 C.F.R. § 1604.11.'],
    ['21 CFR Part 11 - ELECTRONIC RECORDS; ELECTRONIC SIGNATURES', '21', 'pt. 11', 'ELECTRONIC RECORDS; ELECTRONIC SIGNATURES', '21 C.F.R. pt. 11.'],
  ]) { const d = read(h1); assert.deepEqual(fields(d), ['regulation', title, section, name, false], h1); assert.equal(F.bluebook(d), want); }
});

test('what can\'t be read is left blank', () => {
  for (const [h1, title] of [
    ['40 CFR Part 60 - Subpart A - General Provisions', '40'],
    ['40 CFR Chapter I - ENVIRONMENTAL PROTECTION AGENCY', '40'],
    ['40 CFR Appendix A to Part 60 - Test Methods', '40'],
    ['42 U.S. Code § 1983 - Civil action', ''],
    ['Page not found', ''],
    ['', ''],
  ]) assert.deepEqual(fields(read(h1)), ['regulation', title, '', '', true], h1);
});

test('the draft: subsections, several sections, parts, and the year only when typed', () => {
  for (const [t, s, y, want] of [
    ['29', '\u00a7 1604.11 (a) (1)', '', '29 C.F.R. § 1604.11(a)(1).'],
    ['', '29 CFR 1604.11', '', '29 C.F.R. § 1604.11.'],
    ['29 C.F.R.', 'sec. 1604.11(a), (c)', '', '29 C.F.R. § 1604.11(a), (c).'],
    ['29', '1604.10, 1604.11', '', '29 C.F.R. §§ 1604.10, 1604.11.'],
    ['29', '1604.1\u20131604.11', '', '29 C.F.R. §§ 1604.1-1604.11.'],
    ['29', '1604.1 to 1604.11', '', '29 C.F.R. §§ 1604.1 to 1604.11.'],
    ['41', '§§ 60-1.4-60-1.7', '', '41 C.F.R. §§ 60-1.4-60-1.7.'],
    ['29', 'part 1604', '', '29 C.F.R. pt. 1604.'],
    ['', '29 C.F.R. Pt. 1604', '', '29 C.F.R. pt. 1604.'],
    ['50', 'parts 223, 226', '', '50 C.F.R. pts. 223, 226.'],
    ['50', 'pt. 223 and 226', '', '50 C.F.R. pts. 223 and 226.'],
    ['29', 'pt. 1600-1610', '', '29 C.F.R. pts. 1600-1610.'],
    ['41', 'pt. 60-250', '', '41 C.F.R. pt. 60-250.'],
    ['20', '404.1429', '2025', '20 C.F.R. § 404.1429 (2025).'],
    ['20', '404.1429', '(2025) (as revised in 2024)', '20 C.F.R. § 404.1429 (2025) (as revised in 2024).'],
    ['', '', '', ''],
  ]) assert.equal(F.bluebook(reg(t, s, y)), want, s);
});

test('a citation from the other code changes the type, either way', () => {
  assert.deepEqual(F.tidyCode({ type: 'statute', uscTitle: '', codeSection: '29 C.F.R. § 1604.11(a)' }), { type: 'regulation', uscTitle: '29', codeSection: '1604.11(a)' });
  assert.deepEqual(F.tidyCode({ type: 'statute', uscTitle: '29 CFR', codeSection: 'part 1604' }), { type: 'regulation', uscTitle: '29', codeSection: 'pt. 1604' });
  for (const s of ['42 U.S.C. § 1983', '42 USC 1983', '42 U.S. Code § 1983']) assert.deepEqual(F.tidyCode({ type: 'regulation', uscTitle: '29', codeSection: s }), { type: 'statute', uscTitle: '42', codeSection: '1983' }, s);
  assert.equal(F.tidyCode({ type: 'case', codeSection: '384 U.S. 436' }).type, 'case');
});

test('a number that looks like the other code is flagged, not changed', () => {
  const check = (type, uscTitle, codeSection) => F.codeCheck({ type, uscTitle, codeSection });
  assert.match(check('statute', '29', '1604.11'), /choose Regulation/);
  assert.match(check('statute', '41', '60-1.4'), /choose Regulation/);
  assert.match(check('statute', '29', 'pt. 1604'), /choose Regulation/);
  assert.match(check('regulation', '42', '1983'), /choose Statute/);
  assert.match(check('regulation', '26', '1.61-1'), /Treas\. Reg\./);
  for (const c of [['statute', '42', '2000e-2(a)(1)'], ['statute', '42', '§§ 1981, 1983'], ['regulation', '29', '1604.11'], ['regulation', '29', 'pt. 1604'], ['regulation', '29', '']]) assert.equal(check(...c), '', c.join(' '));
});

test('missing parts are named, and other sources aren\'t taken for a section', () => {
  assert.deepEqual(F.missingParts(reg('29', 'pt. 1604')), []);
  assert.deepEqual(F.missingParts(reg('29', '§§ 1604.10, 1604.11')), []);
  assert.deepEqual(F.missingParts(reg('', '')), ['title number', 'section number']);
  for (const s of ['90 Fed. Reg. 28,760', 'Cal. Code Regs. tit. 8, § 3203', '9 N.Y. Code § 4']) assert.deepEqual(F.missingParts(reg('29', s)), ['section number'], s);
});

test('no short form; the row is typed and the columns are the same', () => {
  const c = Object.assign(reg('29', '1604.11'), { sectionName: 'Sexual harassment', quote: 'words' });
  assert.match(Short.shortForm(c).none, /cases only/);
  const row = F.toRow(c);
  assert.deepEqual(F.HEADERS.slice(-3), ['Quote', 'Pincite', 'Type']);
  assert.equal(row.length, 13);
  assert.deepEqual([row[1], row[2], row[8], row[10], row[12]], ['Sexual harassment', '29 C.F.R. § 1604.11', '29 C.F.R. § 1604.11.', 'words', 'Regulation']);
});

test('a footnote number is left out of a quote on LII; an exponent stays', () => {
  const { readSelection } = require('../extension/src/selection.js');
  const doc = new JSDOM('<p id="s">Title VII. <span class="su">1</span><span class="ftref"></span> At 10<span class="su">6</span> units</p>').window.document;
  doc.getSelection().selectAllChildren(doc.getElementById('s'));
  const got = readSelection(doc, 'lii');
  assert.deepEqual([got.quote, got.notes], ['Title VII. At 106 units', true]);
});
