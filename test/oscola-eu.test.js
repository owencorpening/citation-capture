// EU and Strasbourg cases in OSCOLA style (src/oscola.js, type 'eucase').
// FIFTH is every such case in OSCOLA 5th edition, 4.4.2 and 4.4.4, and FOURTH
// those in the 4th edition, 2.6.2 and 2.7.1, both read Dec 27, 2026:
//   www.law.ox.ac.uk/sites/default/files/2026-03/OSCOLA%205.pdf
//   www.law.ox.ac.uk/sites/default/files/migrated/oscola_4th_edn_hart_2012.pdf
// The full stop that closes a footnote is left off, as in oscola.test.js.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const O = require('../extension/src/oscola.js');
const F = require('../extension/src/format.js');

const eu = (boxes) => ({ type: 'eucase', ...boxes });
const filled = (boxes) => Object.fromEntries(Object.entries(boxes).filter(([, v]) => v));

const FIFTH = [
  ['Case C-403/03 Schempp v Finanzamt EU:C:2005:446 [19]',
    { caseName: 'Schempp v Finanzamt', euNumber: 'C-403/03', ecli: 'EU:C:2005:446', euPinpoint: '[19]' }],
  ['Case T-344/99 Arne Mathisen AS v Council EU:T:2002:174',
    { caseName: 'Arne Mathisen AS v Council', euNumber: 'T-344/99', ecli: 'EU:T:2002:174' }],
  ['Case C-189/16 Zaniewicz-Dybeck v Pensionsmyndigheten EU:C:2017:329, Opinion of AG Wathelet, point 51',
    { caseName: 'Zaniewicz-Dybeck v Pensionsmyndigheten', euNumber: 'C-189/16', ecli: 'EU:C:2017:329', euStage: 'Opinion of AG Wathelet', euPinpoint: 'point 51' }],
  ['Broniowski v Poland (Merits) (Judgment) [GC] ECtHR App No 31443/96 (22 June 2004)',
    { caseName: 'Broniowski v Poland', euNumber: '31443/96', euStage: '(Merits) (Judgment) [GC]', euDate: '22 June 2004' }],
  ['Tatuyev v Russia (Judgment) [Committee] ECtHR App No 3333/08 (21 July 2020)',
    { caseName: 'Tatuyev v Russia', euNumber: '3333/08', euStage: '(Judgment) [Committee]', euDate: '21 July 2020' }],
  ['Ukraine and the Netherlands v Russia (Jurisdiction and Admissibility) (Decision) [GC] ECtHR App Nos 8019/16, 43800/14 and 28525/20 (25 January 2023) [826]',
    { caseName: 'Ukraine and the Netherlands v Russia', euNumber: '8019/16, 43800/14 and 28525/20', euStage: '(Jurisdiction and Admissibility) (Decision) [GC]', euDate: '25 January 2023', euPinpoint: '[826]' }],
  ['Advisory Opinion Concerning the Recognition in Domestic Law of a Legal Parent-Child Relationship Between a Child Born Through a Gestational Surrogacy Arrangement Abroad and the Intended Mother [GC] ECtHR Request No P16-2018-001 (10 April 2019) [25]–[34]',
    { caseName: 'Advisory Opinion Concerning the Recognition in Domestic Law of a Legal Parent-Child Relationship Between a Child Born Through a Gestational Surrogacy Arrangement Abroad and the Intended Mother',
      euNumber: 'P16-2018-001', euStage: '[GC]', euDate: '10 April 2019', euPinpoint: '[25]–[34]' }],
];

// [pasted, the draft, the boxes]. The draft keeps the fifth edition's hyphen, [47] and "point".
const FOURTH = [
  ['Case 240/83 Procureur de la République v ADBHU [1985] ECR 531', 'Case 240/83 Procureur de la République v ADBHU [1985] ECR 531',
    { caseName: 'Procureur de la République v ADBHU', euNumber: 'Case 240/83', euReport: '[1985] ECR 531' }],
  ['Joined Cases C–430 and 431/93 Jereon van Schijndel v Stichting Pensioenfonds voor Fysiotherapeuten [1995] ECR I–4705',
    'Joined Cases C-430 and 431/93 Jereon van Schijndel v Stichting Pensioenfonds voor Fysiotherapeuten [1995] ECR I–4705',
    { caseName: 'Jereon van Schijndel v Stichting Pensioenfonds voor Fysiotherapeuten', euNumber: 'C-430 and 431/93', euReport: '[1995] ECR I–4705' }],
  ['Case C–176/03 Commission v Council [2005] ECR I–7879, paras 47–48', 'Case C-176/03 Commission v Council [2005] ECR I–7879 [47]–[48]',
    { caseName: 'Commission v Council', euNumber: 'C-176/03', euReport: '[2005] ECR I–7879', euPinpoint: 'paras 47–48' }],
  ['Case C–411/05 Palacios de la Villa v Cortefiel Servicios SA [2007] ECR I–8531, Opinion of AG Mazák, paras 79–100',
    'Case C-411/05 Palacios de la Villa v Cortefiel Servicios SA [2007] ECR I–8531, Opinion of AG Mazák, points 79–100',
    { caseName: 'Palacios de la Villa v Cortefiel Servicios SA', euNumber: 'C-411/05', euReport: '[2007] ECR I–8531', euStage: 'Opinion of AG Mazák', euPinpoint: 'paras 79–100' }],
  ['Johnston v Ireland (1986) Series A no 122', 'Johnston v Ireland (1986) Series A no 122', { caseName: 'Johnston v Ireland', euReport: '(1986) Series A no 122' }],
  ['Osman v UK ECHR 1998–VIII 3124', 'Osman v UK ECHR 1998–VIII 3124', { caseName: 'Osman v UK', euReport: 'ECHR 1998–VIII 3124' }],
  ['Balogh v Hungary App no 47940/99 (ECtHR, 20 July 2004)', 'Balogh v Hungary ECtHR App No 47940/99 (20 July 2004)',
    { caseName: 'Balogh v Hungary', euNumber: '47940/99', euDate: '20 July 2004' }],
  ['Omojudi v UK (2009) 51 EHRR 10', 'Omojudi v UK (2009) 51 EHRR 10', { caseName: 'Omojudi v UK', euReport: '(2009) 51 EHRR 10' }],
];

test('every EU and Strasbourg case in the fifth edition: typed, and pasted with its full stop', () => {
  for (const [printed, boxes] of FIFTH) {
    const c = eu(boxes);
    assert.equal(F.bluebook(c), printed);
    assert.deepEqual([F.missingParts(c), O.check(c)], [[], ''], printed);
    assert.deepEqual(O.parts(c).filter((p) => p.italic).map((p) => p.text), [boxes.caseName]); // the name only
    assert.deepEqual(filled(O.readEuCase(printed + '.')), boxes);
  }
});

test('the fourth edition\'s examples, pasted: a report is used when there is no ECLI or application number', () => {
  for (const [pasted, draft, boxes] of FOURTH) {
    assert.deepEqual(filled(O.readEuCase(pasted)), boxes);
    assert.equal(O.citation(eu(boxes)), draft);
    if (boxes.euReport) assert.match(O.missing(eu(boxes)).join() + O.check(eu(boxes)), /ECLI|fourth edition/);
  }
});

test('pasted as the courts and the guide\'s table of cases write it', () => {
  const read = (s) => { const b = O.readEuCase(s, true); return b && O.citation(eu(b)); };
  assert.equal(read('Schempp v Finanzamt (Case C-403/03) EU:C:2005:446'), 'Case C-403/03 Schempp v Finanzamt EU:C:2005:446'); // 1.6.2
  assert.equal(read('judgment of 12 July 2005, Schempp, C\u2011403/03, ECLI:EU:C:2005:446, paragraph 19'), 'Case C-403/03 Schempp EU:C:2005:446 [19]');
  assert.equal(read('Broniowski v. Poland [GC], no. 31443/96, § 5, ECHR 2004-V'), 'Broniowski v Poland [GC] ECtHR App No 31443/96 [5]');
  assert.equal(read('CASE OF BRONIOWSKI v. POLAND (Application no. 31443/96)'), 'BRONIOWSKI v POLAND ECtHR App No 31443/96');
  assert.equal(read('A v B (No 2) (Judgment) ECtHR App No 8139/09 (17 January 2012)'), 'A v B (No 2) (Judgment) ECtHR App No 8139/09 (17 January 2012)');
});

test('anything else pasted is left where it is', () => {
  for (const s of ['', 'Schempp v Finanzamt', 'C-403/03', 'EU:C:2005:446', 'Corr v IBC Vehicles Ltd [2008] UKHL 13, [2008] 1 AC 884', 'Miranda v. Arizona, 384 U.S. 436 (1966)',
    'Doe v. Smith, No. 05/123', 'Case 12-345 Smith v. Jones', 'In re Smith, App. No. 10/123,456', 'P v UK App No 13473/87 (Commission Decision, 11 July 1988)']) assert.equal(O.readEuCase(s), null, s);
  // A bare "no." could be a US docket number, so it's read only when this type is chosen.
  assert.equal(O.readEuCase('Broniowski v. Poland, no. 31443/96'), null);
  assert.equal(O.readEuCase('Broniowski v. Poland, no. 31443/96', true).euNumber, '31443/96');
});

test('each box is tidied', () => {
  for (const [typed, want] of [['case c\u2011403/03', 'C-403/03'], ['Joined Cases C–430/93 & C–431/93', 'C-430/93 and C-431/93'], ['T 344/99', 'T-344/99'], ['Case 240/83', 'Case 240/83'],
    ['Application no. 31443/96', '31443/96'], ['App. Nos. 8019/16, 43800/14 & 28525/20', '8019/16, 43800/14 and 28525/20'], ['ECtHR App No 332/57', 'App No 332/57'], ['', '']]) {
    assert.equal(O.euNumber(typed), want);
    assert.equal(O.euNumber(want), want); // leaving the box again changes nothing
  }
  assert.equal(O.ecli('ecli:eu:c:2005:446'), 'EU:C:2005:446');
  assert.equal(O.euStage('merits, Judgment, Grand Chamber'), '(Merits) (Judgment) [GC]');
  assert.equal(O.euStage('[GC] (Judgment)'), '(Judgment) [GC]');
  assert.equal(O.euStage('Advocate General Wathelet'), 'Opinion of AG Wathelet');
  assert.equal(O.citation(eu({ caseName: 'A v B', euNumber: 'C-1/16', ecli: 'EU:C:2017:1', euStage: 'AG Wathelet', euPinpoint: '51-53' })), 'Case C-1/16 A v B EU:C:2017:1, Opinion of AG Wathelet, points 51–53');
});

test('what is missing', () => {
  const missing = (boxes) => O.missing(eu({ caseName: 'A v B', ...boxes }));
  assert.deepEqual(O.missing(eu({})), []);
  assert.deepEqual(missing({}), ['case number and ECLI, or application number and date']);
  assert.deepEqual(missing({ euNumber: 'C-403/03' }), ['ECLI']);
  assert.deepEqual(missing({ ecli: 'EU:C:2005:446' }), ['case number']);
  assert.deepEqual(missing({ euNumber: '31443/96' }), ['date']);
  assert.deepEqual(missing({ euDate: '22 June 2004' }), ['application number']);
  assert.deepEqual(missing({ euReport: '(2009) 51 EHRR 10' }), []);
});

test('a wrong kind, or parts that disagree, are said, not changed', () => {
  const says = (re, boxes) => assert.match(O.check(eu({ caseName: 'A v B', ...boxes })), re);
  says(/choose UK case \(OSCOLA\)/, { euReport: '[2008] UKHL 13' });
  says(/choose UK case \(OSCOLA\)/, { caseName: 'Corr v IBC Vehicles Ltd [2008] UKHL 13' });
  says(/national court/, { euNumber: 'C-403/03', ecli: 'NL:HR:2020:1' });
  says(/doesn’t look like an EU court’s ECLI/, { euNumber: 'C-403/03', ecli: 'EU:C:446' });
  says(/doesn’t look like an EU case number/, { euNumber: 'C-403', ecli: 'EU:C:2005:446' });
  says(/T- is a case number of the General Court, and EU:C is an ECLI of the Court of Justice/, { euNumber: 'T-344/99', ecli: 'EU:C:2005:446' });
  says(/case number is from 2003 and the ECLI from 2002/, { euNumber: 'C-403/03', ecli: 'EU:C:2002:446' });
  says(/start with C-, T- or F-/, { euNumber: '403/03', ecli: 'EU:C:2005:446' });
  says(/before 1989 have no C-/, { euNumber: 'C-240/83', ecli: 'EU:C:1985:1' });
  says(/report is left out/, { euNumber: 'C-403/03', ecli: 'EU:C:2005:446', euReport: '[2005] ECR I-6421' });
  says(/date is left out/, { euNumber: 'C-403/03', ecli: 'EU:C:2005:446', euDate: '12 July 2005' });
  says(/are for Strasbourg cases/, { euNumber: 'C-403/03', ecli: 'EU:C:2005:446', euStage: 'Judgment' });
  says(/ECLI is left out/, { euNumber: '31443/96', ecli: 'ECLI:CE:ECHR:2004:0622JUD003144396', euDate: '22 June 2004' });
  says(/report is left out/, { euNumber: '31443/96', euReport: 'ECHR 2004-V', euDate: '22 June 2004' });
  says(/\(Judgment\) or \(Decision\)/, { euNumber: '31443/96', euDate: '22 June 2004' });
  says(/either Commission/, { euNumber: '13473/87', euDate: 'Commission Decision, 11 July 1988' });
  // And from a UK case's boxes to this type.
  for (const boxes of [{ lawReport: '(2009) 51 EHRR 10' }, { neutralCitation: 'EU:C:2005:446' }, { lawReport: '[1985] ECR 531' }]) {
    assert.match(O.check({ type: 'ukcase', caseName: 'A v B', ...boxes }), /Choose EU or Strasbourg case \(OSCOLA\)/);
  }
});

test('the CSV keeps its columns', () => {
  const row = (i) => F.toRow({ ...eu(FIFTH[i][1]), timestamp: 't', matter: 'M', url: 'u', quote: 'q' });
  assert.deepEqual(row(0), ['t', 'Schempp v Finanzamt', 'C-403/03, EU:C:2005:446', '', 'CJEU', '', 'M', 'u', FIFTH[0][0], '', 'q', '[19]', 'EU or Strasbourg case (OSCOLA)']);
  assert.deepEqual([row(1)[4], row(3)[2], row(3)[4], row(3)[5]], ['GC', '31443/96', 'ECtHR', '22 June 2004']);
  assert.equal(row(3).length, F.HEADERS.length);
  assert.match(require('../extension/src/shortform.js').shortForm(eu(FIFTH[0][1])).none, /OSCOLA/);
});
