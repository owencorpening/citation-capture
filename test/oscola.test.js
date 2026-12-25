// UK cases in OSCOLA style (src/oscola.js). GUIDE is every UK case cited in the
// guide itself, OSCOLA 5th edition, Oxford Law Faculty, read Dec 25, 2026:
//   www.law.ox.ac.uk/sites/default/files/2026-03/OSCOLA%205.pdf
// and QUICK those in its Quick Reference Guide. Each row is the section, the
// boxes as someone would fill them in, and the citation as printed. The guide's
// footnotes end with a full stop, which closes the footnote (1.1), so it isn't
// part of the citation and isn't in the draft.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const O = require('../extension/src/oscola.js');
const F = require('../extension/src/format.js');

const uk = (caseName, neutralCitation, lawReport, ukCourt, pinpoint, ukDate) =>
  ({ type: 'ukcase', caseName, neutralCitation, lawReport, ukCourt, pinpoint, ukDate });

const GUIDE = [
  // [section, name, neutral citation, law report, court, paragraph or page, date, as printed]
  ['1.1', '', '[2016] UKSC 42', '[2017] AC 467', '', '', '', '[2016] UKSC 42, [2017] AC 467'],
  ['1.1', '', '[2014] UKSC 47', '[2014] 1 WLR 2889', '', '', '', '[2014] UKSC 47, [2014] 1 WLR 2889'],
  ['1.1', '', '[2014] UKSC 55', '[2015] AC 430', '', '', '', '[2014] UKSC 55, [2015] AC 430'],
  ['1.1', 'Grondona v Stoffel & Co', '[2020] UKSC 42', '[2021] AC 540', '', '', '', 'Grondona v Stoffel & Co [2020] UKSC 42, [2021] AC 540'],
  ['1.1', 'Henderson v Dorset Healthcare University NHS Foundation Trust', '[2020] UKSC 43', '[2021] AC 563', '', '', '',
    'Henderson v Dorset Healthcare University NHS Foundation Trust [2020] UKSC 43, [2021] AC 563'],
  ['1.1.1', '', '[2018] UKSC 4', '[2018] AC 736', '', '', '', '[2018] UKSC 4, [2018] AC 736'],
  ['1.1.1', '', '', '[1990] 2 AC 605', 'HL', '', '', '[1990] 2 AC 605 (HL)'],
  ['1.1.1', '', '', '[1954] 2 QB 66', 'CA', '86', '', '[1954] 2 QB 66 (CA) 86'],
  ['1.1.1', '', '[2018] UKSC 50', '[2019] AC 831', '', '21', '', '[2018] UKSC 50, [2019] AC 831 [21]'],
  ['1.1.1', 'Sevilleja v Marex Financial Ltd', '[2020] UKSC 31', '[2021] AC 39', '', '3 (Lord Reed)', '', 'Sevilleja v Marex Financial Ltd [2020] UKSC 31, [2021] AC 39 [3] (Lord Reed)'],
  ['1.1.4', 'Brent v Haddon', '', '(1619) Cro Jac 555, 79 ER 476', '', '', '', 'Brent v Haddon (1619) Cro Jac 555, 79 ER 476'],
  ['1.1.4', 'Broder v Saillard', '', '(1876) 2 Ch D 692', 'Ch', '', '', 'Broder v Saillard (1876) 2 Ch D 692 (Ch)'],
  ['1.1.4', 'Pemberton v Bright', '', '[1960] 1 All ER 792', 'CA', '', '', 'Pemberton v Bright [1960] 1 All ER 792 (CA)'],
  ['1.1.4', 'Lachaux v Independent Print Ltd', '[2019] UKSC 27', '[2020] AC 612', '', '12-17, 20-26', '', 'Lachaux v Independent Print Ltd [2019] UKSC 27, [2020] AC 612 [12]–[17], [20]–[26]'],
  ['1.2.1', '', '[2009] UKHL 5', '[2009] AC 564', '', '', '', '[2009] UKHL 5, [2009] AC 564'],
  ['1.3.1', 'Malcolm v DPP', '[2007] EWHC 363 (Admin)', '[2007] 1 WLR 1230', '', '', '', 'Malcolm v DPP [2007] EWHC 363 (Admin), [2007] 1 WLR 1230'],
  ['1.5', 'Clingham and McCann', '[2002] UKHL 39', '[2003] 1 AC 787', '', '83 (Lord Hope)', '', 'Clingham and McCann [2002] UKHL 39, [2003] 1 AC 787 [83] (Lord Hope)'],
  ['1.5', 'R (Miller) v Secretary of State for Exiting the European Union', '[2017] UKSC 5', '[2018] AC 61', '', '274 (Lord Carnwath)', '',
    'R (Miller) v Secretary of State for Exiting the European Union [2017] UKSC 5, [2018] AC 61 [274] (Lord Carnwath)'],
  ['1.5', '', '[2008] UKHL 48', '[2009] 1 AC 61', '', '12 (emphasis added)', '', '[2008] UKHL 48, [2009] 1 AC 61 [12] (emphasis added)'],
  // A table of cases (1.6.2) prints names upright and "Re" last; these are the footnote forms.
  ['1.6.2', 'A v Bottrill', '[2002] UKPC 44', '[2003] 1 AC 449', '', '', '', 'A v Bottrill [2002] UKPC 44, [2003] 1 AC 449'],
  ['1.6.2', 'AB v South West Water Services Ltd', '', '[1993] 2 WLR 507', 'CA', '', '', 'AB v South West Water Services Ltd [1993] 2 WLR 507 (CA)'],
  ['1.6.2', 'Re Abacrombie & Co', '[2008] EWHC 2520 (Ch)', '', '', '', '', 'Re Abacrombie & Co [2008] EWHC 2520 (Ch)'],
  ['1.6.2', 'Abbar v Saudi Economic & Development Co (SEDCO) Real Estate Ltd', '[2013] EWHC 1414 (Ch)', '', '', '', '',
    'Abbar v Saudi Economic & Development Co (SEDCO) Real Estate Ltd [2013] EWHC 1414 (Ch)'],
  ['1.6.2', 'Addis v Gramophone Co Ltd', '', '[1909] AC 488', 'HL', '', '', 'Addis v Gramophone Co Ltd [1909] AC 488 (HL)'],
  ['2.1.1 and 2.1.3', 'Corr v IBC Vehicles Ltd', '[2008] UKHL 13', '[2008] 1 AC 884', '', '', '', 'Corr v IBC Vehicles Ltd [2008] UKHL 13, [2008] 1 AC 884'],
  ['2.1.1', 'Page v Smith', '', '[1996] AC 155', 'HL', '', '', 'Page v Smith [1996] AC 155 (HL)'],
  ['2.1.1', 'Barrett v Enfield LBC', '', '[2001] 2 AC 550', 'HL', '', '', 'Barrett v Enfield LBC [2001] 2 AC 550 (HL)'],
  ['2.1.1', 'R v East Sussex CC, ex p Ward', '', '(2000) 3 CCL Rep 132', 'QBD', '', '', 'R v East Sussex CC, ex p Ward (2000) 3 CCL Rep 132 (QBD)'],
  ['2.1.1', 'S (a child) v Birmingham HA', '', '(2001) 58 BMLR 66', 'QBD', '', '', 'S (a child) v Birmingham HA (2001) 58 BMLR 66 (QBD)'],
  ['2.1.2', 'R v Environmental Agency, ex p Turnbull', '', '[2000] Env LR 715', 'QBD', '', '', 'R v Environmental Agency, ex p Turnbull [2000] Env LR 715 (QBD)'],
  ['2.1.2', 'Re A (Children) (Conjoined Twins: Surgical Separation)', '', '[2001] Fam 147', 'CA', '', '', 'Re A (Children) (Conjoined Twins: Surgical Separation) [2001] Fam 147 (CA)'],
  ['2.1.2', 'Re Bernard L Madoff Investment Securities LLC', '[2009] EWHC 442 (Ch)', '[2010] BCC 328', '', '', '', 'Re Bernard L Madoff Investment Securities LLC [2009] EWHC 442 (Ch), [2010] BCC 328'],
  ['2.1.2', 'Emerald Supplies Ltd v British Airways plc', '[2009] EWHC 741 (Ch)', '[2010] Ch 48', '', '', '', 'Emerald Supplies Ltd v British Airways plc [2009] EWHC 741 (Ch), [2010] Ch 48'],
  ['2.1.2', 'Cardiff and Vale University Health Board v T (a minor)', '[2019] EWHC 1671 (Fam)', '', '', '', '', 'Cardiff and Vale University Health Board v T (a minor) [2019] EWHC 1671 (Fam)'],
  ['2.1.2', 'HXA v Surrey CC', '[2023] UKSC 52', '[2024] 1 WLR 335', '', '', '', 'HXA v Surrey CC [2023] UKSC 52, [2024] 1 WLR 335'],
  ['2.1.2, short forms', 'Phelps v Hillingdon LBC', '', '[2001] 2 AC 619', 'HL', '', '', 'Phelps v Hillingdon LBC [2001] 2 AC 619 (HL)'],
  ['2.1.2, short forms', 'Leigh & Sillivan Ltd v Aliakmon Shipping Co Ltd (The Aliakmon)', '', '[1986] AC 785', 'HL', '', '', 'Leigh & Sillivan Ltd v Aliakmon Shipping Co Ltd (The Aliakmon) [1986] AC 785 (HL)'],
  ['2.1.2, short forms', 'R v Evans', '[2009] EWCA Crim 650', '[2009] 1 WLR 13', '', '', '', 'R v Evans [2009] EWCA Crim 650, [2009] 1 WLR 13'],
  ['2.1.2, short forms', 'Evans', '[2009] EWCA Crim 650', '[2009] 1 WLR 13', '', '', '', 'Evans [2009] EWCA Crim 650, [2009] 1 WLR 13'],
  ['2.1.2, short forms', 'HMRC v Tooth', '[2021] UKSC 17', '[2021] 3 All ER 711', '', '', '', 'HMRC v Tooth [2021] UKSC 17, [2021] 3 All ER 711'],
  ['2.1.2, short forms', 'Tooth', '[2021] UKSC 17', '[2021] 3 All ER 711', '', '', '', 'Tooth [2021] UKSC 17, [2021] 3 All ER 711'],
  ['2.1.2, short forms', 'Mirage Studios v Counter-feat Clothing Co Ltd', '', '[1991] FSR 145', 'Ch D', '(‘Ninja Turtles case’)', '',
    'Mirage Studios v Counter-feat Clothing Co Ltd [1991] FSR 145 (Ch D) (‘Ninja Turtles case’)'],
  ['2.1.2, judicial review', 'R v Lord Chancellor, ex p Witham', '', '[1998] QB 575', 'QBD', '', '', 'R v Lord Chancellor, ex p Witham [1998] QB 575 (QBD)'],
  ['2.1.2, judicial review', 'R (Roberts) v Parole Board', '[2004] EWCA Civ 1031', '[2005] QB 410', '', '', '', 'R (Roberts) v Parole Board [2004] EWCA Civ 1031, [2005] QB 410'],
  ['2.1.2, references', 'Attorney General’s Reference (No 3 of 2004) (R v H)', '[2005] EWCA Crim 1882', '', '', '', '', 'Attorney General’s Reference (No 3 of 2004) (R v H) [2005] EWCA Crim 1882'],
  ['2.1.2, references', 'Attorney General’s Reference (Nos 56, 57 and 58 of 2008)', '[2009] EWCA Crim 235', '[2009] 2 Cr App R (S) 52', '', '', '',
    'Attorney General’s Reference (Nos 56, 57 and 58 of 2008) [2009] EWCA Crim 235, [2009] 2 Cr App R (S) 52'],
  ['2.1.2, variations', 'Gibbons v South West Water Services Ltd', '', '[1993] QB 507, sub nom AB v South West Water Services Ltd [1993] 2 WLR 507', 'CA', '', '',
    'Gibbons v South West Water Services Ltd [1993] QB 507, sub nom AB v South West Water Services Ltd [1993] 2 WLR 507 (CA)'],
  ['2.1.2, variations', 'R v Monopolies and Mergers Commission, ex p South Yorkshire Transport Ltd', '',
    '[1992] 1 WLR 291 (CA), affd sub nom South Yorkshire Transport Ltd v Monopolies and Mergers Commission [1993] 1 WLR 23', 'HL', '', '',
    'R v Monopolies and Mergers Commission, ex p South Yorkshire Transport Ltd [1992] 1 WLR 291 (CA), affd sub nom South Yorkshire Transport Ltd v Monopolies and Mergers Commission [1993] 1 WLR 23 (HL)'],
  ['2.1.3', 'Farraj v Kings NHS Healthcare Trust', '[2009] EWCA Civ 1203', '[2010] 1 WLR 2139', '', '', '', 'Farraj v Kings NHS Healthcare Trust [2009] EWCA Civ 1203, [2010] 1 WLR 2139'],
  ['2.1.3', 'Court v Despalliers', '[2009] EWHC 3340 (Ch)', '[2010] 2 All ER 451', '', '', '', 'Court v Despalliers [2009] EWHC 3340 (Ch), [2010] 2 All ER 451'],
  ['2.1.3', 'R (Mahfoud) v Secretary of State for the Home Department', '[2010] EWHC 2057 (Admin)', '', '', '', '', 'R (Mahfoud) v Secretary of State for the Home Department [2010] EWHC 2057 (Admin)'],
  ['2.1.3', 'Masterman-Lister v Brutton & Co (Nos 1 and 2)', '[2002] EWCA Civ 1889, [2003] EWCA Civ 70', '[2003] 1 WLR 1511', '', '', '',
    'Masterman-Lister v Brutton & Co (Nos 1 and 2) [2002] EWCA Civ 1889, [2003] EWCA Civ 70, [2003] 1 WLR 1511'],
  ['2.1.4', 'Taylor v Glass', '', '[1979] CLY 672', 'CA', '', '', 'Taylor v Glass [1979] CLY 672 (CA)'],
  ['2.1.4', 'Quainoo v Brent and Harrow AHA', '', '(1982) 132 NLJ 1100', 'QBD', '', '', 'Quainoo v Brent and Harrow AHA (1982) 132 NLJ 1100 (QBD)'],
  ['2.1.4', 'Powick v Malvern Wells Water Co', '', 'The Times, 28 September 1993', 'QBD', '', '', 'Powick v Malvern Wells Water Co The Times, 28 September 1993 (QBD)'],
  ['2.1.4', 'Stubbs v Sayer', '', '', 'CA', '', '8 November 1990', 'Stubbs v Sayer (CA, 8 November 1990)'],
  ['2.1.4', 'Calvert v Gardiner', '[2002] EWHC 1394 (QB)', '', '', '', '', 'Calvert v Gardiner [2002] EWHC 1394 (QB)'],
  ['2.1.4', 'Rozario v Post Office', '', '[1997] PIQR P15', 'CA', '', '', 'Rozario v Post Office [1997] PIQR P15 (CA)'],
  ['2.1.4', 'Thompson Holidays Ltd v Norwegian Cruise Lines Ltd', '[2002] EWCA Civ 1828', '[2003] RPC 32', '', '', '', 'Thompson Holidays Ltd v Norwegian Cruise Lines Ltd [2002] EWCA Civ 1828, [2003] RPC 32'],
  ['2.1.4', 'R v Kelly', '[2008] EWCA Crim 137', '[2008] 2 Cr App R 11', '', '', '', 'R v Kelly [2008] EWCA Crim 137, [2008] 2 Cr App R 11'],
  ['2.1.4', 'Re G', '[2022] EWFC 55', '[2023] 4 WLR 27', '', '', '', 'Re G [2022] EWFC 55, [2023] 4 WLR 27'],
  ['2.1.5', 'Donoghue v Stevenson', '', '[1932] AC 562', 'HL', '', '', 'Donoghue v Stevenson [1932] AC 562 (HL)'],
  ['2.1.5', 'Goldman v Hargrave', '', '[1967] 1 AC 645', 'PC', '', '', 'Goldman v Hargrave [1967] 1 AC 645 (PC)'],
  ['2.1.5', 'Froom v Butcher', '', '[1976] QB 286', 'CA', '', '', 'Froom v Butcher [1976] QB 286 (CA)'],
  ['2.1.5', 'JEB Fasteners Ltd v Marks, Bloom & Co', '', '[1981] 3 All ER 289', 'QBD', '', '', 'JEB Fasteners Ltd v Marks, Bloom & Co [1981] 3 All ER 289 (QBD)'],
  ['2.1.5', 'Corporacion Nacional del Cobre de Chile v Sogemin Metals Ltd', '', '[1997] 1 WLR 1396', 'Ch D', '', '', 'Corporacion Nacional del Cobre de Chile v Sogemin Metals Ltd [1997] 1 WLR 1396 (Ch D)'],
  ['2.1.5', 'Re KR (a child) (Abduction: Forcible Removal by Parents)', '', '[1999] 4 All ER 954', 'Fam', '', '', 'Re KR (a child) (Abduction: Forcible Removal by Parents) [1999] 4 All ER 954 (Fam)'],
  ['2.1.6', 'Callery v Gray', '[2001] EWCA Civ 1117', '[2001] 1 WLR 2112', '', '42, 45', '', 'Callery v Gray [2001] EWCA Civ 1117, [2001] 1 WLR 2112 [42], [45]'],
  ['2.1.6', 'Bunt v Tilley', '[2006] EWHC 407 (QB)', '[2006] 3 All ER 336', '', '1-37', '', 'Bunt v Tilley [2006] EWHC 407 (QB), [2006] 3 All ER 336 [1]–[37]'],
  ['2.1.6', 'Beattie v E & F Beattie Ltd', '', '[1938] Ch 708', 'CA', '720, 723', '', 'Beattie v E & F Beattie Ltd [1938] Ch 708 (CA) 720, 723'],
  ['2.1.6', 'R v Leeds County Court, ex p Morris', '', '[1990] 1 QB 523', 'QBD', '530-531', '', 'R v Leeds County Court, ex p Morris [1990] 1 QB 523 (QBD) 530–31'],
  ['2.1.6', 'Ryde Holdings Ltd v Rainbow Corp Ltd', '', '', 'PC', '3', '15 November 1993', 'Ryde Holdings Ltd v Rainbow Corp Ltd (PC, 15 November 1993) 3'],
  ['2.1.7', 'Crown River Cruises Ltd v Kimbolton Fireworks Ltd', '', '[1996] 2 Lloyd’s Rep 533', 'QB', '547 (Potter J)', '', 'Crown River Cruises Ltd v Kimbolton Fireworks Ltd [1996] 2 Lloyd’s Rep 533 (QB) 547 (Potter J)'],
  ['2.1.7', 'Graham and Graham v ReChem International Ltd', '', '[1996] Env LR 158', 'QB', '162 (Forbes J)', '', 'Graham and Graham v ReChem International Ltd [1996] Env LR 158 (QB) 162 (Forbes J)'],
  ['2.1.7', 'Arscott v The Coal Authority', '[2004] EWCA Civ 892', '[2005] Env LR 6', '', '27 (Laws LJ)', '', 'Arscott v The Coal Authority [2004] EWCA Civ 892, [2005] Env LR 6 [27] (Laws LJ)'],
  ['2.1.8', 'Roberts v Gable', '[2006] EWHC 1025 (QB)', '[2006] EMLR 23, affd [2007] EWCA Civ 721, [2008] QB 502', '', '', '', 'Roberts v Gable [2006] EWHC 1025 (QB), [2006] EMLR 23, affd [2007] EWCA Civ 721, [2008] QB 502'],
  ['2.1.9', 'Boulton v Jones', '', '(1857) 2 H&N 564, 157 ER 232', '', '', '', 'Boulton v Jones (1857) 2 H&N 564, 157 ER 232'],
  // A page in each of two reports: typed with them.
  ['2.1.9', 'Henly v Mayor of Lyme', '', '(1828) 5 Bing 91, 107; 130 ER 995, 1001', '', '', '', 'Henly v Mayor of Lyme (1828) 5 Bing 91, 107; 130 ER 995, 1001'],
  ['2.1.9', 'Henly v Mayor of Lyme', '', '(1828) 5 Bing 91, 107; 130 ER 995', '', '1001', '', 'Henly v Mayor of Lyme (1828) 5 Bing 91, 107; 130 ER 995, 1001'],
  ['2.1.9', 'James c Harmon', '', '(1514) 101 SS 24', '', '', '', 'James c Harmon (1514) 101 SS 24'],
  ['2.1.9', '', '', '(1400) YB Mich 2 Hen IV, fo 3v, pl 9', '', '', '', '(1400) YB Mich 2 Hen IV, fo 3v, pl 9'],
  ['2.1.9', 'Wootton v Brgeslay', '', '(1400) JH Baker, Baker & Milsom Sources of English Legal History: Private Law to 1750 (2nd edn, OUP 2019) 422', '', '', '',
    'Wootton v Brgeslay (1400) JH Baker, Baker & Milsom Sources of English Legal History: Private Law to 1750 (2nd edn, OUP 2019) 422'],
  ['2.1.9', 'Helton v Kene', '', '(1344) YB 18 & 19 Edw III, RS p 194', '', '', '', 'Helton v Kene (1344) YB 18 & 19 Edw III, RS p 194'],
  ['2.1.9', 'Petstede v Marreys', '', '(1310) YB 3 & 4 Edw II, 22 SS vol 29', '', '', '', 'Petstede v Marreys (1310) YB 3 & 4 Edw II, 22 SS vol 29'],
  ['2.1.9', 'Skyrne v Butolf', '', '(1388) YB Pas 11 Ric II, AF p 223, pl 12', '', '', '', 'Skyrne v Butolf (1388) YB Pas 11 Ric II, AF p 223, pl 12'],
  ['2.1.9', 'Blake v Lynch', '', '(1743) Lincoln’s Inn Nill MS 79, p 134', '', '', '', 'Blake v Lynch (1743) Lincoln’s Inn Nill MS 79, p 134'],
  ['2.2.1', 'Hislop v Durham', '', '(1842) 4 D 1168', '', '', '', 'Hislop v Durham (1842) 4 D 1168'],
  ['2.2.1', 'Adams v Advocate General', '', '2003 SC 171', 'OH', '175', '', 'Adams v Advocate General 2003 SC 171 (OH) 175'],
  ['2.2.1', 'Dodds v HM Advocate', '', '2003 JC 8', 'JC', '', '', 'Dodds v HM Advocate 2003 JC 8 (JC)'],
  ['2.2.1', 'Davidson v Scottish Ministers', '[2005] UKHL 74', '2006 SC (HL) 41', '', '10', '', 'Davidson v Scottish Ministers [2005] UKHL 74, 2006 SC (HL) 41 [10]'],
  ['2.2.1', 'Smart v HM Advocate', '[2006] HCJAC 12', '2006 JC 119', '', '23-24', '', 'Smart v HM Advocate [2006] HCJAC 12, 2006 JC 119 [23]–[24]'],
  ['2.2.1', 'Ponticelli Ltd v Gallagher', '[2023] CSIH 32', '2023 SLT 823', '', '', '', 'Ponticelli Ltd v Gallagher [2023] CSIH 32, 2023 SLT 823'],
  ['2.3.1', 'Hylands v McClintock', '', '[1999] NI 28', 'Ch D', '', '', 'Hylands v McClintock [1999] NI 28 (Ch D)'],
  ['2.3.1', 'Wilson v Commissioner of Valuation', '[2009] NICA 30', '[2010] NI 48', '', '', '', 'Wilson v Commissioner of Valuation [2009] NICA 30, [2010] NI 48'],
];
// Corr, Page and Callery are in it too, as above. This one is printed there as QB 523 (QB), in 2.1.6 as 1 QB 523 (QBD).
const QUICK = [['Quick Reference Guide', 'R v Leeds County Court, ex p Morris', '', '[1990] QB 523', 'QB', '530-31', '', 'R v Leeds County Court, ex p Morris [1990] QB 523 (QB) 530–31']];

for (const [section, name, neutral, report, court, pin, date, printed] of [...GUIDE, ...QUICK]) {
  test('OSCOLA ' + section + ': ' + printed, () => {
    const c = uk(name, neutral, report, court, pin, date);
    assert.equal(F.bluebook(c), printed);
    assert.deepEqual(O.missing(c), []);
    assert.equal(O.check(c), '');
    // Tidying each box when you leave it changes nothing that was right.
    assert.deepEqual([O.neutralCitation(neutral), O.lawReport(report), O.court(court), O.date(date)], [neutral, report, court, date]);
    assert.deepEqual(O.parts(c).filter((p) => p.italic).map((p) => p.text)[0], name || undefined);
  });
}
// Not drafted, so not above: later citations of a case already cited in full
// ("Austin (n 1) [34]", 1.2.1 and 2.1.2), which need the footnote's number.

test('names are in italics and nothing else is, a second name after "sub nom" included (2.1.1, 2.1.2)', () => {
  const italics = (row) => O.parts(uk(...row)).filter((p) => p.italic).map((p) => p.text);
  assert.deepEqual(italics(['R v Kelly', '[2008] EWCA Crim 137', '[2008] 2 Cr App R 11']), ['R v Kelly']);
  assert.deepEqual(italics(['Gibbons v South West Water Services Ltd', '', '[1993] QB 507, sub nom AB v South West Water Services Ltd [1993] 2 WLR 507', 'CA']),
    ['Gibbons v South West Water Services Ltd', 'AB v South West Water Services Ltd']);
  assert.deepEqual(O.parts(uk('', '[2016] UKSC 42')), [{ text: '[2016] UKSC 42' }]);
});

test('typing is tidied: no full stops, brackets and capitals in neutral citations (1.3.1, 2.1.1, 5.1)', () => {
  assert.equal(F.bluebook(uk('Corr v. I.B.C. Vehicles Ltd.', '2008 ukhl 13', '[2008] 1 A.C. 884.')), 'Corr v IBC Vehicles Ltd [2008] UKHL 13, [2008] 1 AC 884');
  assert.equal(O.neutralCitation('(2009) ewhc 3340 (ch)'), '[2009] EWHC 3340 (Ch)');
  assert.equal(O.neutralCitation('[2004]EWCACiv 1031'), '[2004] EWCA Civ 1031');
  assert.equal(O.neutralCitation('[2020] SC EDI 12'), '[2020] SC EDI 12');
  assert.equal(O.lawReport('[2008] 2 Cr. App. R. (S.) 11'), '[2008] 2 Cr App R (S) 11');
  assert.equal(O.lawReport('[1960] 1 All E.R. 792'), '[1960] 1 All ER 792');
  assert.deepEqual(['House of Lords', '(H.L.)', "Queen's Bench Division", 'QB', 'Outer House'].map(O.court), ['HL', 'HL', 'QBD', 'QB', 'OH']);
  assert.deepEqual(['Nov. 8, 1990', '8 Nov 1990', '1990-11-08', 'Michaelmas 1990'].map(O.date), ['8 November 1990', '8 November 1990', '8 November 1990', 'Michaelmas 1990']);
});

test('names follow 2.1.2, and no US abbreviation is applied', () => {
  for (const [typed, want] of [
    ['R. v. Smith', 'R v Smith'], ['Smith vs Jones', 'Smith v Jones'],
    ['In the matter of the Companies Act 1985', 'Re the Companies Act 1985'], ['In re G', 'Re G'],
    ['R v Lord Chancellor ex parte Witham', 'R v Lord Chancellor, ex p Witham'], ['Ex parte Smith', 'Ex p Smith'],
    ['R (on the application of Roberts) v Parole Board', 'R (Roberts) v Parole Board'],
    ['Smith and another v Jones and others', 'Smith v Jones'], ['Clingham and McCann', 'Clingham and McCann'],
    ['Moneysupermarket.com Ltd v X', 'Moneysupermarket.com Ltd v X'],
    ['National Insurance Commissioner v Western Railway Company', 'National Insurance Commissioner v Western Railway Company'],
    ['Secretary of State for the Home Department v International Transport Limited', 'Secretary of State for the Home Department v International Transport Limited'],
  ]) assert.equal(F.bluebook(uk(typed, '[2010] UKSC 1')), want + ' [2010] UKSC 1');
});

test('paragraphs and pages (2.1.6), and ranges (1.3.2)', () => {
  const pin = (typed, neutral) => O.pinpoint(typed, neutral).text;
  // The guide's own ranges.
  for (const [typed, want] of [['1-6', '1–6'], ['11-17', '11–17'], ['121-221', '121–221'], ['1782-1812', '1782–812'], ['1782-1783', '1782–83'], ['1782-3', '1782–83'], ['201-203', '201–203'], ['201-03', '201–203'], ['1001-1005', '1001–1005']]) {
    assert.equal(pin(typed, false), want);
  }
  assert.equal(pin('120-123', true), '[120]–[123]');
  assert.equal(pin('[120]-[23]', true), '[120]–[123]');
  assert.equal(pin('at paras 21 and 23 to 25', false), '[21], [23]–[25]');
  assert.equal(pin('p. 547', true), '547');
  assert.equal(pin('pp 547-548', true), '547–48');
  assert.equal(pin('[26](b)', true), '[26](b)');
  assert.equal(pin('', true), '');
  // A comma parts two bare numbers, and nothing else.
  assert.equal(F.bluebook(uk('Corr v IBC Vehicles Ltd', '[2008] UKHL 13', '[2008] 1 AC 884', '', 'p 890')), 'Corr v IBC Vehicles Ltd [2008] UKHL 13, [2008] 1 AC 884, 890');
  assert.equal(F.bluebook(uk('Hislop v Durham', '', '(1842) 4 D 1168', '', '1170')), 'Hislop v Durham (1842) 4 D 1168, 1170');
});

test('what is missing: a court only when there is no neutral citation and the case is from 1865 or later (2.1.5)', () => {
  assert.deepEqual(O.missing(uk('A v B', '', '[1932] AC 562')), ['court']);
  assert.deepEqual(O.missing(uk('A v B', '', '[1932] AC 562 (HL)')), []);
  assert.deepEqual(O.missing(uk('A v B', '', '(1864) 2 H&N 564')), []);
  assert.deepEqual(O.missing(uk('A v B', '', '(1865) 2 H&N 564')), ['court']);
  assert.deepEqual(O.missing(uk('A v B', '[2008] UKHL 13')), []);
  assert.deepEqual(O.missing(uk('A v B')), ['neutral citation or law report']);
  assert.deepEqual(O.missing(uk('A v B', '', '', 'CA')), ['date']);
  assert.deepEqual(O.missing(uk('A v B', '', '', '', '', '8 November 1990')), ['court']);
  assert.deepEqual(O.missing(uk()), []);
  // A court typed in the report too isn't said twice.
  assert.equal(F.bluebook(uk('A v B', '', '[1932] AC 562 (HL)', 'HL', '580')), 'A v B [1932] AC 562 (HL) 580');
});

test('what looks odd is said, not changed', () => {
  const says = (re, ...boxes) => assert.match(O.check(uk('A v B', ...boxes)), re);
  says(/^OSCOLA doesn’t use neutral citations from before 2001/, '[1998] UKHL 13', '[1998] AC 1', 'HL');
  assert.equal(F.bluebook(uk('A v B', '[1998] UKHL 13', '[1998] AC 1', 'HL')), 'A v B [1998] AC 1 (HL)'); // 1.1.1, 2.1.3
  says(/doesn’t look like a neutral citation/, '[1932] AC 562');
  says(/part of the High Court/, '[2009] EWHC 3340');
  says(/chamber/, '[2019] UKUT 5');
  says(/Move that to its own box/, '', '[2008] UKHL 13');
  says(/square brackets/, '', '(1932) AC 562', 'HL');
  says(/square brackets/, '', '1996 1 WLR 5', 'CA');
  says(/no brackets/, '', '[2003] SC 171', 'OH');
  says(/Add the year/, '', '58 BMLR 66', 'QBD');
  says(/court is left out/, '[2008] UKHL 13', '', 'HL');
  says(/date is left out/, '[2008] UKHL 13', '', '', '', '2008');
});

test('the CSV keeps its columns, and Type says UK case (OSCOLA)', () => {
  const c = { ...uk('A v B', '[2008] UKHL 13', '[2008] 1 AC 884', '', '42'), timestamp: 't', matter: 'M', section: 'II', url: 'u', quote: 'q' };
  assert.deepEqual(F.toRow(c), ['t', 'A v B', '[2008] UKHL 13, [2008] 1 AC 884', '', '', '', 'M — II', 'u', 'A v B [2008] UKHL 13, [2008] 1 AC 884 [42]', '', 'q', '[42]', 'UK case (OSCOLA)']);
  assert.equal(F.toRow(c).length, F.HEADERS.length);
  assert.equal(F.HEADERS.length, 13);
  assert.deepEqual(F.toRow(uk('A v B', '', '', 'CA', '', '8 November 1990')).slice(4, 6), ['CA', '8 November 1990']);
  assert.equal(F.toRow(uk('=1+1')).length, 13);
  assert.match(require('../extension/src/shortform.js').shortForm(c).none, /OSCOLA/);
});
