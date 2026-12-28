// EU legislation in OSCOLA style (src/oscola.js, type 'eulaw'). GUIDE is every
// example in OSCOLA, 5th edition, sections 2.4.9 and 4.4.1, and FOURTH those in
// 2.6.1 of the 4th edition, both from the Oxford Law Faculty, read Dec 27, 2026
// (the addresses are in src/oscola.js). Each row is the section, the boxes, and
// the citation as printed, without the full stop that closes a footnote.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const O = require('../extension/src/oscola.js');
const F = require('../extension/src/format.js');
const { shortForm } = require('../extension/src/shortform.js');

const law = (euLawName = '', euOj = '', euLawPart = '', euShort = '') => ({ type: 'eulaw', euLawName, euOj, euLawPart, euShort });
const ROME = 'Regulation (EC) No 593/2008 of the European Parliament and of the Council of 17 June 2008 on the law applicable to contractual obligations';
const SWINE = 'Council Directive 2002/60/EC of 27 June 2002 laying down specific provisions for the control of African swine fever and amending Directive 92/119/EEC as regards Teschen disease and African swine fever';
const EVIDENCE = 'Council Regulation (EC) No 1206/2001 of 28 May 2001 on cooperation between the courts of the Member States in the taking of evidence in civil or commercial matters';
const MEDIA = 'Regulation (EU) 2024/1083 of the European Parliament and Council of 11 April 2024 establishing a common framework for media services in the internal market and amending Directive 2010/13/EU (European Media Freedom Act)';
const TUNA = 'of 8 April 2003 introducing a system for the statistical monitoring of trade in bluefin tuna, swordfish and big eye tuna within the Community';
const CARTELS = 'Council Regulation (EEC) 1017/68 applying rules of competition to transport by rail, road and inland waterway';

const GUIDE = [
  ['2.4.9', ROME, '[2008] OJ L177/6', '', 'Rome I Regulation (EU)', ROME + ' [2008] OJ L177/6 (‘Rome I Regulation (EU)’)'],
  ['2.4.9', 'Assimilated ' + ROME, 'as amended by SI 2019/834', 'reg 10', 'Rome I Regulation (Assimilated)', 'Assimilated ' + ROME + ', as amended by SI 2019/834, reg 10 (‘Rome I Regulation (Assimilated)’)'],
  ['4.4.1', 'Protocol to the Agreement on the Member States that do not fully apply the Schengen acquis – Joint Declarations', '[2007] OJ L129/35', '', '',
    'Protocol to the Agreement on the Member States that do not fully apply the Schengen acquis – Joint Declarations [2007] OJ L129/35'],
  ['4.4.1', 'Consolidated Version of the Treaty on European Union', '[2020] OJ C202/1', '', 'Maastricht Treaty', 'Consolidated Version of the Treaty on European Union [2020] OJ C202/1 (‘Maastricht Treaty’)'],
  ['4.4.1', SWINE, '[2002] OJ L192/27', '', '', SWINE + ' [2002] OJ L192/27'],
  ['4.4.1', 'Council Regulation (EC) No 1984/2003 ' + TUNA, '[2003] OJ L295/1', '', '', 'Council Regulation (EC) No 1984/2003 ' + TUNA + ' [2003] OJ L295/1'],
  ...[['Council Regulation (EU) 2015/159 of 27 January 2015 amending Regulation (EC) No 2532/98 concerning the powers of the European Central Bank to impose sanctions', '[2015] OJ L27/1'],
    ['Commission Decision (EU, Euratom) 2015/444 of 13 March 2015 on the security rules for protecting EU classified information', '[2015] OJ L72/53'],
    ['Regulation (EU) 2015/2283 of the European Parliament and of the Council of 25 November 2015 on novel foods, amending Regulation (EU) No 258/97 of the European Parliament and of the Council and repealing Regulation (EC) No 258/97 of the European Parliament and of the Council and Commission Regulation (EC) No 1852/2001', '[2015] OJ L327/1'],
    [MEDIA, '[2024] OJ L 17.4.2024'], [CARTELS, '[1968] OJ Spec Ed 302'], [EVIDENCE, '[2001] OJ L174/1']].map(([name, oj]) => ['4.4.1', name, oj, '', '', name + ' ' + oj]),
  ['4.4.1', ROME, '[2008] OJ L177/6', '', 'Rome I', ROME + ' [2008] OJ L177/6 (‘Rome I’)'],
];
const FOURTH = [
  ['Protocol to the Agreement on the Member States that do not fully apply the Schengen acquis—Joint Declarations', '[2007] OJ L129/35'],
  ['Consolidated Version of the Treaty on European Union', '[2008] OJ C115/13'], [SWINE, '[2002] OJ L192/27'],
  ['Council Regulation (EC) 1984/2003 ' + TUNA, '[2003] OJ L295/1'], [CARTELS, '[1968] OJ Spec Ed 302'],
].map(([name, oj]) => ['4th edition, 2.6.1', name, oj, '', '', name + ' ' + oj]);

for (const [section, name, oj, part, short, printed] of [...GUIDE, ...FOURTH]) {
  test('OSCOLA ' + section + ': ' + printed.slice(0, 60) + ' ... ' + printed.slice(-30), () => {
    const c = law(name, oj, part, short);
    assert.equal(F.bluebook(c), printed);
    assert.deepEqual(O.parts(c), [{ text: printed }]); // nothing in italics
    assert.deepEqual([O.missing(c), O.check(c)], [[], '']);
    assert.deepEqual([O.euLawName(name), O.euOj(oj), O.euShort(short)], [name, oj, short]); // tidying changes nothing that was right
    // The whole citation, pasted, fills the same boxes.
    assert.deepEqual(O.readEuLaw(printed + '.'), { euLawName: name, euOj: oj, euLawPart: part, euShort: short });
  });
}

test('later citations: the guide’s "Rome I, art 6" and "Council Reg 1206/2001, art 17(1)" (4.4.1)', () => {
  const later = (c, name) => { const s = shortForm(c, name); return s.none || s.name + s.rest; };
  assert.equal(later(law(ROME, '[2008] OJ L177/6', 'article 6', 'Rome I')), 'Rome I, art 6');
  assert.equal(later(law(EVIDENCE, '[2001] OJ L174/1', '17(1)')), 'Council Reg 1206/2001, art 17(1)');
  assert.equal(later(law(SWINE, '[2002] OJ L192/27')), 'Council Dir 2002/60/EC');
  assert.equal(later(law('Commission Decision (EU, Euratom) 2015/444 of 13 March 2015 on security')), 'Commission Decision 2015/444');
  assert.match(later(law('Consolidated Version of the Treaty on European Union')), /type a short name/);
  assert.equal(shortForm(law(ROME, '', '', 'Rome I')).note, '');
  assert.match(shortForm(law(ROME, '', '', 'Rome I'), 'Rome').note, /first citation/);
});

test('the year goes second in a regulation from before 2015, and first in the rest', () => {
  for (const [typed, want] of [
    ['Council Regulation (EC) No 2003/1984 of 8 April 2003 on tuna', 'Council Regulation (EC) No 1984/2003 of 8 April 2003 on tuna'], // both halves look like years
    ['Regulation (EU) No 2283/2015 of 25 November 2015 on novel foods', 'Regulation (EU) 2015/2283 of 25 November 2015 on novel foods'],
    ['Council Directive 60/2002/EC of 27 June 2002 on swine', 'Council Directive 2002/60/EC of 27 June 2002 on swine'],
    ['Council Directive 119/92/EEC of 17 December 1992 on swine', 'Council Directive 92/119/EEC of 17 December 1992 on swine'],
    ['Commission Delegated Regulation (EU) 2015/1 of 30 September 2014 on ratings', 'Commission Delegated Regulation (EU) 2015/1 of 30 September 2014 on ratings'], // published the year after
    ['Regulation (EC) No 2004/2003 of 4 November 2003 on parties', 'Regulation (EC) No 2004/2003 of 4 November 2003 on parties'],
    ['Decision No 1364/2006/EC of 6 September 2006 on energy', 'Decision No 1364/2006/EC of 6 September 2006 on energy'],
    ['Council Directive 60/2002/EC on swine', 'Council Directive 60/2002/EC on swine'], // no date says which is the year
  ]) assert.equal(O.euLawName(typed), want);
  assert.match(F.bluebook(law('Council Regulation (EEC) 68/1017 applying rules', '[1968] OJ Spec Ed 302')), /1017\/68/); // the year of the Journal
});

test('names as EUR-Lex prints them', () => {
  assert.equal(O.euLawName('REGULATION (EU) 2016/679 OF THE EUROPEAN PARLIAMENT AND OF THE COUNCIL of 27 April 2016 on data (Text with EEA relevance)'),
    'Regulation (EU) 2016/679 of the European Parliament and of the Council of 27 April 2016 on data');
  assert.equal(O.euLawName('COMMISSION IMPLEMENTING DECISION (EU) 2021/914 of 4 June 2021 on clauses'), 'Commission Implementing Decision (EU) 2021/914 of 4 June 2021 on clauses');
});

test('Official Journal references, in the guide’s form', () => {
  for (const [typed, want] of [
    ['OJ L 192, 20.9.2002, p. 27', '[2002] OJ L192/27'], ['(OJ L 119, 4.5.2016, p. 1–88)', '[2016] OJ L119/1'], ['O.J. [2002] L. 192/27', '[2002] OJ L192/27'],
    ['2002 OJ L192/27', '[2002] OJ L192/27'], ['OJ C 202, 7.6.2016, p. 13', '[2016] OJ C202/13'], ['OJ L, 2024/1083, 17.4.2024', '[2024] OJ L 17.4.2024'],
    ['OJ L, 2024/1083, 17.04.2024, ELI: http://data.europa.eu/eli/reg/2024/1083/oj', '[2024] OJ L 17.4.2024'], ['OJ English Special Edition 1968, p. 302', '[1968] OJ Spec Ed 302'],
    ['S.I. 2019 No. 834', 'as amended by SI 2019/834'], ['SI 2019/834 & SI 2020/1574', 'as amended by SI 2019/834 and SI 2020/1574'], ['page 27', 'page 27'], ['', ''],
  ]) { assert.equal(O.euOj(typed), want, typed); assert.equal(O.euOj(want), want); }
});

test('articles, paragraphs and recitals', () => {
  for (const [typed, want] of [['6', 'art 6'], ['Article 6 (1)(a)', 'art 6(1)(a)'], ['articles 5 and 6', 'arts 5 and 6'], ['Art. 17(1)', 'art 17(1)'], ['article 5, paragraph 2', 'art 5, para 2'],
    ['recital 26', 'recital 26'], ['Recital (26)', 'recital 26'], ['rec. 26', 'recital 26'], ['recitals (26) and (27)', 'recitals 26 and 27'], ['Annex I, paragraph 2', 'Annex I, para 2'], ['', '']]) {
    assert.equal(O.pinpointColumn(law('x', '', typed)), want, typed);
    assert.equal(O.pinpointColumn(law('x', '', want)), want);
  }
  assert.ok(F.bluebook(law(SWINE, '[2002] OJ L192/27', '3')).endsWith(' [2002] OJ L192/27, art 3'));
});

test('pasted: EUR-Lex’s own form, and what isn’t EU legislation', () => {
  assert.deepEqual(O.readEuLaw(ROME + ' (OJ L 177, 4.7.2008, p. 6), Article 6 ("Rome I")'), { euLawName: ROME, euOj: '[2008] OJ L177/6', euLawPart: 'art 6', euShort: 'Rome I' });
  for (const not of ['Case C-403/03 Schempp v Finanzamt EU:C:2005:446', 'Alcatel/Telettra (Case IV/M.042) Commission Decision 91/251/EEC [1991] OJ L122/48', 'Human Rights Act 1998, s 2',
    'Eggs and Chicks (England) Regulations 2009, SI 2009/2163', 'Miranda v. Arizona, 384 U.S. 436', ROME, '']) assert.equal(O.readEuLaw(not), null, not);
  assert.equal(O.readEuCase(SWINE + ' [2002] OJ L192/27', true), null);
});

test('what is missing', () => {
  assert.deepEqual(O.missing(law()), []);
  assert.deepEqual(O.missing(law('', '[2002] OJ L192/27')), ['title']);
  assert.deepEqual(O.missing(law('Council Directive on swine')), ['number of the act', 'Official Journal reference']);
  assert.deepEqual(O.missing(law(ROME, 'OJ L177/6')), ['Official Journal reference']);
  assert.deepEqual(O.missing(law('Assimilated ' + ROME)), []);
  assert.deepEqual(O.missing(law('EEC Council Regulation No 17', '[1962] OJ Spec Ed 87')), []);
});

test('what looks odd is said, not changed', () => {
  const says = (re, ...boxes) => assert.match(O.check(law(...boxes)), re);
  says(/Neither half/, 'Council Directive 2001/60/EC of 27 June 2005 on swine', '[2005] OJ L1/1');
  says(/act is from 2008/, ROME, '[2003] OJ L177/6');
  says(/issue and first page/, ROME, '[2008] OJ L 4.7.2008');
  says(/date of publication/, MEDIA, '[2024] OJ L100/1');
  says(/not Retained/, 'Retained ' + ROME, 'SI 2019/834');
  says(/not the Official Journal/, 'Assimilated ' + ROME, '[2008] OJ L177/6');
  says(/start its name with Assimilated/, ROME, 'SI 2019/834');
  says(/choose UK Act/, 'Human Rights Act 1998', '');
  says(/cited as cases/, 'Alcatel/Telettra (Case IV/M.042) Commission Decision 91/251/EEC', '[1991] OJ L122/48');
  assert.equal(O.check(law()), '');
});

test('the CSV keeps its columns, and Type says EU legislation (OSCOLA)', () => {
  const c = { ...law(ROME, '[2008] OJ L177/6', '6', 'Rome I'), timestamp: 't', matter: 'M', section: 'II', url: 'u', quote: 'q' };
  assert.deepEqual(F.toRow(c), ['t', ROME, '[2008] OJ L177/6', '', '', '', 'M — II', 'u', ROME + ' [2008] OJ L177/6, art 6 (‘Rome I’)', '', 'q', 'art 6', 'EU legislation (OSCOLA)']);
  assert.equal(F.toRow(c).length, F.HEADERS.length);
  assert.equal(F.captureName(c), 'Rome I');
});
