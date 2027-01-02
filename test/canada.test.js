// Canadian cases with a neutral citation (src/canada.js). PRINTED is every such example
// in the free sources listed in docs/evaluations/canada.md, read Jan 1, 2027: the boxes
// as someone would fill them in, and the citation as the source prints it.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../extension/src/canada.js');
const F = require('../extension/src/format.js');

const ca = (caseName, caNeutral, caPara = '', caForm = '') => ({ type: 'cacase', caseName, caNeutral, caPara, caForm });

const PRINTED = [
  // COAL's editors, in the COAL Diamond Guide
  [['R v Jordan', '2016 SCC 27', '32'], 'R v Jordan, 2016 SCC 27 at para 32.'],
  [['O.R. v Saskatchewan Government Insurance', '2023 SKAIA 28', '3'], 'O.R. v Saskatchewan Government Insurance, 2023 SKAIA 28 at para 3.'],
  // Queen's University, on COAL 6.1.1 and 6.2
  [['Radonna Investments Ltd. v Rubin', '2012 ONCA 321'], 'Radonna Investments Ltd. v Rubin, 2012 ONCA 321.'],
  [['Radonna Investments Ltd. v Rubin', '2012 ONCA 321', '2'], 'Radonna Investments Ltd. v Rubin, 2012 ONCA 321 at para 2.'],
  // Thompson Rivers University, comparing COAL with the McGill Guide
  [['Tran v Armstrong', '2015 ABKB 343', '23'], 'Tran v Armstrong, 2015 ABKB 343 at para 23.'],
  // Ontario Court of Appeal
  [['Law v. Order', '2014 ONCA 45', '', 'stops'], 'Law v. Order, 2014 ONCA 45'],
  // Nova Scotia Court of Appeal; its full stop ends the sentence
  [['Smith v. Jones', '2006 NSCA 435', '', 'stops'], 'Smith v. Jones, 2006 NSCA 435'],
  [['Smith v. Jones', '2006 NSCA 435', '34 and 36-39', 'stops'], 'Smith v. Jones, 2006 NSCA 435, at paras. 34 and 36-39'],
];

test('the sources\u2019 own examples come out as printed', () => {
  for (const [boxes, printed] of PRINTED) assert.equal(F.bluebook(ca(...boxes)), printed);
});

test('each form is drafted from a name typed the other way, in italics with its v', () => {
  const both = (name, coal, stops) => assert.deepEqual([C.caseName(name), C.caseName(name, true)], [coal, stops]);
  both('R. v. Jordan', 'R v Jordan', 'R. v. Jordan');
  both('R v Jordan', 'R v Jordan', 'R. v. Jordan');
  both('Smith vs. Jones Ltd.', 'Smith v Jones Ltd.', 'Smith v. Jones Ltd.');
  both('A.B. v. C.R.', 'A.B. v C.R.', 'A.B. v. C.R.');
  both('Jordan c. R.', 'Jordan c R', 'Jordan c. R.');
  both('Reference re Supreme Court Act, ss 5 and 6', 'Reference re Supreme Court Act, ss 5 and 6', 'Reference re Supreme Court Act, ss 5 and 6');
  assert.deepEqual(C.parts(ca('R. v. Jordan', '2016 SCC 27')), [{ text: 'R v Jordan', italic: true }, { text: ', 2016 SCC 27.' }]);
});

test('the neutral citation is tidied', () => {
  for (const s of ['2016 SCC 27', '[2016] S.C.C. 27', '2016 scc 27.', '2016 SCC No. 27', '2016  SCC  27,']) assert.equal(C.neutralCitation(s), '2016 SCC 27', s);
  assert.equal(C.neutralCitation('2014 onsc 941 (Div Ct)'), '2014 ONSC 941 (Div Ct)');
  assert.equal(C.neutralCitation('1995 canlii 3942'), '1995 CanLII 3942');
  assert.equal(C.neutralCitation('[2016] 1 SCR 631'), '[2016] 1 SCR 631');
});

test('paragraphs: one, several and ranges', () => {
  const pin = (typed, form) => C.pinpointColumn(ca('A v B', '2016 SCC 27', typed, form));
  for (const s of ['32', 'para 32', 'at para. 32', '[32]', '\u00b6 32']) assert.deepEqual([pin(s), pin(s, 'stops')], ['at para 32', 'at para. 32'], s);
  for (const s of ['4-6', '4 to 6', 'paras 4\u20136', '[4]-[6]']) assert.deepEqual([pin(s), pin(s, 'stops')], ['at paras 4-6', 'at paras. 4-6'], s);
  assert.equal(pin('12-29; 36 - 39'), 'at paras 12-29, 36-39');
  assert.equal(pin('3, 5, & 9'), 'at paras 3, 5 and 9');
  assert.equal(pin(''), '');
});

test('what is missing or looks odd is said', () => {
  assert.deepEqual(F.missingParts(ca('A v B', '')), ['neutral citation']);
  assert.deepEqual(F.missingParts(ca('A v B', '2016 SCC 27')), []);
  assert.deepEqual(F.missingParts(ca('', '')), []);
  for (const [boxes] of PRINTED) assert.equal(C.check(ca(...boxes)), '');
  const says = (re, ...boxes) => assert.match(C.check(ca('A v B', ...boxes)), re);
  says(/CanLII number, not a neutral citation/, '1995 CanLII 3942');
  says(/choose UK case/, '[2008] UKHL 13');
  says(/choose Australian case/, '[2020] HCA 5');
  says(/began to give neutral citations in 1998/, '1986 SCC 7');
  says(/doesn\u2019t look like a neutral citation/, '[2016] 1 SCR 631');
  says(/Type only the neutral citation/, '2016 SCC 27 at para 32');
  says(/Type only the neutral citation/, '2016 SCC 27, [2016] 1 SCR 631');
  says(/cite the paragraph/, '2016 SCC 27', 'p 12');
  assert.match(C.check(ca('R v Jordan, 2016 SCC 27', '2016 SCC 27')), /Move that to its own box/);
});

test('the CSV keeps its columns, and there is no short form', () => {
  const c = { ...ca('R v Jordan', '2016 SCC 27', '32'), timestamp: 't', matter: 'M', section: 'II', url: 'u', quote: 'q' };
  assert.deepEqual(F.toRow(c), ['t', 'R v Jordan', '2016 SCC 27', '', '', '', 'M \u2014 II', 'u', 'R v Jordan, 2016 SCC 27 at para 32.', '', 'q', 'at para 32', 'Canadian case (COAL)']);
  assert.equal(F.toRow(c).length, F.HEADERS.length);
  assert.match(require('../extension/src/shortform.js').shortForm(c).none, /Canadian/);
  assert.equal(F.captureName(c), 'R v Jordan');
});
