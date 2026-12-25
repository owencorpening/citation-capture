// The quote and its page, read from a selection. The fixture is written by hand
// from CourtListener's public source; it isn't a saved live page.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./helpers');
const { readSelection } = require('../extension/src/selection.js');
const { scrapePage } = require('../extension/src/scrapers.js');
const F = require('../extension/src/format.js');

const URL = 'https://www.courtlistener.com/opinion/1/alder-v-birch/';
const page = () => load('courtlistener-pages.html', URL);

// Selects from the first `from` inside one element to the end of `to` inside another.
function select(doc, from, to) {
  const at = (id, words, end) => {
    const walker = doc.createTreeWalker(doc.getElementById(id), 4);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const i = n.data.indexOf(words);
      if (i >= 0) return [n, i + (end ? words.length : 0)];
    }
    throw new Error('not found: ' + words);
  };
  const range = doc.createRange();
  range.setStart(...at(from[0], from[1], false));
  range.setEnd(...at(to[0], to[1], true));
  doc.getSelection().removeAllRanges();
  doc.getSelection().addRange(range);
}
function read(doc, cites, url = URL) {
  const data = scrapePage(doc, url);
  const all = cites || data.allCitations;
  const selection = readSelection(doc, data.source);
  return { quote: selection && selection.quote, ...F.findPincite(selection, { citation: F.pickCitation(all), regionalCitation: F.pickRegional(all) }, all) };
}
const pick = (from, to, change, cites) => {
  const doc = page();
  if (change) change(doc);
  select(doc, from, to || from);
  return read(doc, cites);
};

test('the page is the last number before the selection', () => {
  const r = pick(['p1', 'runs on']);
  assert.deepEqual([r.quote, r.pincite], ['runs on', '438']);
  assert.match(r.note, /^Page 438 comes from .*Check it/);
  assert.equal(F.bluebook({ caseName: 'Alder v. Birch', citation: '384 U.S. 436', court: 'U.S.', dateDecided: 'June 13, 1966', pincite: r.pincite }),
    'Alder v. Birch, 384 U.S. 436, 438 (1966).');
});

test('across a page number: a range, with the number and footnote marks out of the quote', () => {
  const r = pick(['p2', 'The rule'], ['p2', 'below.']);
  assert.deepEqual([r.quote, r.pincite], ['The rule is plain and it is old. It binds the courts below.', '438-39']);
  assert.match(r.note, /Footnote numbers were taken out/);
});

test('beginning right at a page number: the new page, whether or not the number is selected', () => {
  for (const start of ['*439', 'courts below']) assert.deepEqual([pick(['p2', start], ['p2', 'below.']).pincite, pick(['p2', start], ['p2', 'below.']).quote], ['439', 'courts below.']);
  // Ending on the number doesn't reach the next page.
  assert.equal(pick(['p2', 'It binds'], ['p2', '*439']).pincite, '438');
});

test('across paragraphs, the words stay apart', () => {
  assert.equal(pick(['p1', 'runs on.'], ['p2', 'The rule']).quote, 'runs on. The rule');
});

test('no page when it could be wrong, and the note says why', () => {
  const blank = (r, why, quote) => { assert.equal(r.pincite, ''); assert.match(r.note, why); if (quote !== undefined) assert.equal(r.quote, quote); };
  blank(pick(['p1', 'The opening']), /no page number before/, 'The opening');
  blank(pick(['p2', 'The rest']), /missing near/, 'The rest'); // *440 then *442: 440 or 441
  blank(pick(['d1', 'I would']), /no page number before.*Dissent by Dogwood/, 'I would');
  blank(pick(['f1', 'A note']), /in a footnote/, 'A note');
  blank(pick(['syl', 'It says']), /isn’t in an opinion/, '');
  blank(pick(['p3', 'Page 441'], ['d1', 'I would']), /more than one opinion/, '');
  blank(pick(['p1', 'runs on'], null, (d) => d.querySelectorAll('a.page-label').forEach((a) => a.remove())), /no page numbers in it/, 'runs on');
});

test('a dissent has a page, and the note says whose words they are', () => {
  const r = pick(['d1', 'The dissent']);
  assert.equal(r.pincite, '443');
  assert.match(r.note, /“Dissent by Dogwood”, not the court’s opinion/);
});

test('page numbers for another reporter are never used', () => {
  const at = ['p1', 'runs on'];
  const none = (r) => { assert.equal(r.pincite, ''); assert.match(r.note, /isn’t clear/); };
  none(pick(at, null, null, ['86 S. Ct. 1602', '16 L. Ed. 2d 694'])); // cited to S. Ct.; the numbers fit neither
  none(pick(at, null, null, ['384 U.S. 436', '12 X. Rep. 430'])); // two citations they could fit
  none(pick(at, null, null, ['384 U.S. 100', '86 S. Ct. 1602'])); // numbering starts too far in
  none(pick(at, null, null, ['2015 IL 436'])); // not a page number at all
  assert.match(pick(at, null, null, ['1966 U.S. LEXIS 2817']).note, /Westlaw’s or Lexis’s/);
  // A state case is cited to its regional reporter, so the official one's numbers don't count.
  none(pick(at, null, null, ['384 Cal. 436', '551 P.2d 334']));
  assert.equal(pick(at, null, null, ['17 Cal. 3d 25', '551 P.2d 436']).pincite, '438');
});

test('two numberings: told apart by index, blank when mixed together', () => {
  const add = (index) => (doc) => doc.querySelectorAll('.subopinion-content a.page-label').forEach((a, i) => {
    const b = a.cloneNode();
    b.id = '';
    b.setAttribute('data-citation-index', index);
    b.setAttribute('data-label', String(1603 + i));
    b.textContent = '*' + (1603 + i);
    a.after(b);
  });
  assert.equal(pick(['p1', 'runs on'], null, add('2')).pincite, '438');
  const mixed = pick(['p1', 'runs on'], null, add('1'));
  assert.equal(mixed.pincite, '');
  assert.match(mixed.note, /isn’t clear/);
});

test('page numbers as CourtListener sends them, before its script runs', () => {
  const raw = (make) => (doc) => doc.querySelectorAll('a.page-label').forEach((a) => {
    const t = doc.createElement('template');
    t.innerHTML = make(a.dataset.label);
    a.replaceWith(t.content);
  });
  for (const make of [(n) => `<page-number citation-index="1" label="${n}">*${n}</page-number>`,
    (n) => `<span class="star-pagination"> *${n} </span>`, (n) => `<span class="star-pagination">*Page ${n}</span>`,
    (n) => `<span class="star-pagination" pagescheme="1" number="P9">*9</span><span class="star-pagination" pagescheme="2" number="${n}">*${n}</span>`]) {
    const r = pick(['p2', 'It binds'], ['p2', 'below.'], raw(make));
    assert.deepEqual([r.quote, r.pincite], ['It binds the courts below.', '438-39'], make(1));
  }
});

test('nothing selected, a caret, or another site', () => {
  const doc = page();
  assert.deepEqual(read(doc), { quote: null, pincite: '', note: '' });
  doc.getSelection().collapse(doc.getElementById('p1').firstChild, 3);
  assert.equal(read(doc).quote, null);
  select(doc, ['p1', 'runs on'], ['p1', 'runs on']);
  const other = read(doc, ['384 U.S. 436'], 'https://example.com/');
  assert.deepEqual([other.quote, other.pincite], ['runs on', '']);
  assert.match(other.note, /only on CourtListener/);
});

test('pincites as typed, and in the draft', () => {
  for (const [raw, want] of [['444', '444'], ['at 444', '444'], ['p. 444', '444'], ['pp. 444–45', '444-45'], ['at *7', '*7'], ['444 n.4', '444 n.4'], ['', ''], [undefined, '']]) {
    assert.equal(F.normalizePincite(raw), want);
  }
  const draft = (citation, pincite, more) => F.bluebook({ caseName: 'Doe v. Roe', citation, court: 'D. Mass.', dateDecided: 'Oct. 30, 2013', docketNumber: '12-34', pincite, ...more });
  for (const p of ['7', '*7', 'at *7']) assert.equal(draft('2013 WL 5811261', p), 'Doe v. Roe, No. 12-34, 2013 WL 5811261, at *7 (D. Mass. Oct. 30, 2013).');
  assert.equal(draft('2013 U.S. Dist. LEXIS 1', '*7-*8'), 'Doe v. Roe, No. 12-34, 2013 U.S. Dist. LEXIS 1, at *7-8 (D. Mass. Oct. 30, 2013).');
  assert.equal(draft('1 F.3d 2', '4'), 'Doe v. Roe, 1 F.3d 2, 4 (D. Mass. 2013).');
  assert.equal(draft('1 F.3d 2', ''), 'Doe v. Roe, 1 F.3d 2 (D. Mass. 2013).');
  assert.equal(draft('', '4'), 'Doe v. Roe, No. 12-34 (D. Mass. Oct. 30, 2013).');
});

test('page ranges keep the last two digits, or more if more changed', () => {
  const g = (start, end) => F.findPincite({ where: 'opinion', groups: [{ first: start, start, end, problem: '' }] }, { citation: '1 U.S. ' + start }, []).pincite;
  assert.deepEqual([g(444, 444), g(444, 445), g(99, 101), g(198, 201), g(1044, 1046), g(1099, 1101), g(7, 8)], ['444', '444-45', '99-101', '198-201', '1044-46', '1099-101', '7-8']);
});

test('a quote from the page is only text in the CSV', () => {
  const r = pick(['p3', '=1+1'], ['p3', 'starts.']);
  const csv = F.toCsv([{ caseName: 'Alder v. Birch', quote: r.quote, pincite: '-1' }]);
  assert.match(csv, /,"'=1\+1 is how this paragraph starts\.","'-1","Case"\r\n$/);
});

// Seen live on 2026-12-25: CourtListener ran "Kirsch" and "concurs" together into one judge's name.
test('a judge\u2019s name with "concur" in it doesn\u2019t make the court\u2019s opinion a separate one', () => {
  const doc = load('courtlistener-recent.html', URL);
  select(doc, ['lead', 'The motion'], ['lead', 'below.']);
  assert.equal(readSelection(doc, 'courtlistener').heading, '');
  doc.querySelector('.opinion-section-title').textContent = 'Concurrence Opinion by Roe';
  assert.equal(readSelection(doc, 'courtlistener').heading, 'Concurrence Opinion by Roe');
});
