// Short forms. The sources for each rule are at the top of extension/src/shortform.js.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../extension/src/format.js');
const { shortName, shortForm } = require('../extension/src/shortform.js');

const text = (capture, name) => { const s = shortForm(capture, name); return s.none ? s.none : s.name + s.rest; };
const picks = (caseName, date = '1990') => shortName(caseName, date);

test("the sources' own examples", () => {
  // LII § 6-520
  assert.equal(text({ caseName: 'Brown v. Helvering', citation: '291 U.S. 193', pincite: '203' }), 'Brown, 291 U.S. at 203.');
  assert.equal(text({ caseName: 'Brown v. Helvering', citation: '291 U.S. 193', pincite: '203' }, ''), '291 U.S. at 203.');
  assert.equal(text({ caseName: 'United States v. Wilson', citation: '503 U.S. 329', pincite: '334-36' }), 'Wilson, 503 U.S. at 334-36.');
  assert.equal(text({ caseName: 'Opticians Association of America v. Independent Opticians of America', citation: '920 F.2d 187', pincite: '187' }, "Opticians Ass'n"),
    "Opticians Ass'n, 920 F.2d at 187.");
  // Indigo Book R15.2
  assert.equal(text({ caseName: 'Malletier v. Dooney & Bourke, Inc.', citation: '500 F. Supp. 2d 276', pincite: '281' }), 'Malletier, 500 F. Supp. 2d at 281.');
  assert.equal(text({ caseName: 'United States v. Carmel', citation: '548 F.3d 571', pincite: '573' }), 'Carmel, 548 F.3d at 573.');
  assert.equal(text({ caseName: 'Gonzales v. Raich', citation: '545 U.S. 1', pincite: '8', dateDecided: 'June 6, 2005' }), 'Raich, 545 U.S. at 8.');
  // Georgetown, Basic Bluebook, sec. 10
  assert.equal(text({ caseName: 'Martin v. Brez Machine Co.', citation: '1998 WL 98765', docketNumber: 'CIV.A.98-1234', pincite: '1' }), 'Martin, 1998 WL 98765, at *1.');
  assert.equal(text({ caseName: 'Coulter v. Sontag, Inc.', citation: '1997 U.S. App. LEXIS 5864', docketNumber: '96-6789', pincite: '*6-*7' }), 'Coulter, 1997 U.S. App. LEXIS 5864, at *6-7.');
});

test('the name is in its own part, for italics, and the comma is not in it', () => {
  const s = shortForm({ caseName: 'Miranda v. Arizona', citation: '384 us 436', pincite: 'pp. 444–45' });
  assert.deepEqual([s.name, s.rest, s.note, s.blank], ['Miranda', ', 384 U.S. at 444-45.', '', false]);
});

test('no page saved: a blank, never the first page', () => {
  const s = shortForm({ caseName: 'Miranda v. Arizona', citation: '384 U.S. 436' });
  assert.equal(s.name + s.rest, 'Miranda, 384 U.S. at ___.');
  assert.equal(s.blank, true);
  assert.equal(text({ caseName: 'Martin v. Brez', citation: '1998 WL 98765', pincite: '' }), 'Martin, 1998 WL 98765, at *___.');
  // Pages typed into the citation box aren't taken for the page of this cite.
  assert.equal(text({ caseName: 'Roe v. Wade', citation: '410 U.S. 113, 120' }), 'Roe, 410 U.S. at ___.');
});

test('a government or a common party gives way to the other one', () => {
  for (const [caseName, name] of [
    ['Miranda v. Arizona', 'Miranda'], ['Arizona v. Fulminante', 'Fulminante'], ['State v. Green', 'Green'], ['State of Ohio v. Smith', 'Smith'],
    ['People v. Anderson', 'Anderson'], ['Commonwealth v. Hunt', 'Hunt'], ['Commissioner v. Glenshaw Glass Co.', 'Glenshaw Glass Co.'],
    ['Commissioner of Internal Revenue v. Duberstein', 'Duberstein'], ['United States of America v. Leon', 'Leon'], ['U.S. v. Jones', 'Jones'],
    ['City of Los Angeles v. Lyons', 'Lyons'], ['Securities and Exchange Commission v. Chenery Corp.', 'Chenery Corp.'], ['Secretary of State v. Munson', 'Munson'],
    ['Board of Education v. Earls', 'Earls'], ['Brown v. Board of Education', 'Brown'], ['Tarasoff v. Regents of University of California', 'Tarasoff'],
    ['Commonwealth Edison Co. v. Montana', 'Commonwealth Edison Co.'], ['Washington Mutual Bank v. Jones', 'Wash. Mut. Bank'],
  ]) assert.deepEqual(picks(caseName), { name, note: '' }, caseName);
});

test('unsure choices say so', () => {
  assert.deepEqual([picks('United States v. Texas').name, picks('Massachusetts v. Environmental Protection Agency').name], ['Texas', 'Massachusetts']);
  assert.match(picks('United States v. Texas').note, /^Both parties may be in many cases.*“Texas”.*“United States”/);
  assert.match(picks('Massachusetts v. EPA').note, /^Both parties/);
  assert.match(picks('Gonzales v. Raich', '2005').note, /looks like an official/);
  assert.deepEqual(picks('Lynch v. Donnelly', '1984'), { name: 'Lynch', note: '' }, 'a mayor, long before the Attorney General');
  assert.match(picks('United States ex rel. Touhy v. Ragen').note, /ex rel/);
  assert.match(picks('The Paquete Habana').note, /no “v\.”/);
  assert.match(picks('A v. B v. C').note, /more than one/);
});

test('In re and Ex parte names stay whole', () => {
  assert.deepEqual(picks('In re Winship'), { name: 'In re Winship', note: '' });
  assert.deepEqual(picks('Ex parte Young'), { name: 'Ex parte Young', note: '' });
  assert.equal(text({ caseName: 'In re Winship', citation: '397 U.S. 358', pincite: '364' }), 'In re Winship, 397 U.S. at 364.');
});

test('a state case uses the regional reporter, as the full form does', () => {
  const c = { caseName: 'Tarasoff v. Regents of University of California', citation: '17 Cal. 3d 425', regionalCitation: '551 P.2d 334', court: 'Cal.', dateDecided: '1976', pincite: '340' };
  assert.match(F.bluebook(c), /551 P\.2d 334, 340 \(Cal\. 1976\)/);
  assert.equal(text(c), 'Tarasoff, 551 P.2d at 340.');
  assert.equal(text({ ...c, regionalCitation: '' }), 'Tarasoff, 17 Cal. 3d at 340.');
});

test('no short form, and why', () => {
  const none = (c) => shortForm({ caseName: 'Doe v. Roe', pincite: '3', ...c }).none;
  assert.match(none({ docketNumber: '12-34' }), /only a docket number.*Repeat the full citation/);
  assert.match(none({}), /no citation yet/);
  assert.match(none({ citation: '2023-Ohio-2720' }), /numbered paragraphs/);
  assert.match(none({ citation: '2015 IL 117021' }), /numbered paragraphs/);
  assert.equal(none({ citation: '2023-Ohio-2720', regionalCitation: '223 N.E.3d 1' }), undefined);
  assert.match(none({ citation: '384 U.S. 436, 86 S. Ct. 1602' }), /isn’t one volume/);
  assert.match(none({ citation: 'WL pending' }), /isn’t a Westlaw or Lexis number/);
  assert.match(none({ caseName: '', citation: '384 U.S. 436' }), /no case name/);
});

test('the CSV is unchanged: no short form in it', () => {
  assert.equal(F.HEADERS.length, 12);
  assert.ok(!F.HEADERS.some((h) => /short/i.test(h)));
});
