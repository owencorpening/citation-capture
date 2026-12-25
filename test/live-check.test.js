// tools/live-check.js, on made-up exports written by the extension's own toCsv.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const F = require('../extension/src/format.js');
const L = require('../tools/live-check.js');

const ROOT = path.join(__dirname, '..');
const { cases } = JSON.parse(fs.readFileSync(path.join(ROOT, 'pilot', 'live-cases.json'), 'utf8'));
const URLS = { scholar: 'https://scholar.google.com/scholar_case?case=1', justia: 'https://law.justia.com/cases/x/', other: 'https://www.courtlistener.com/opinion/1/x/' };

// What a perfect reader would have saved, with any field changed.
const save = (c, change = {}, site = 'scholar') => ({ timestamp: '2026-12-26 09:00', caseName: c.names[0], citation: c.citations[0], regionalCitation: '',
  court: c.courts[0], dateDecided: String(c.year), url: URLS[site], ...change });
const all = (site, change = () => ({})) => cases.map((c, i) => save(c, change(c, i), site));
const run = (captures) => L.score(cases, L.readExport(F.toCsv(captures)));

test('the list: 20 cases, half federal and half state, old and new, each with a source and two addresses', () => {
  assert.equal(cases.length, 20);
  assert.equal(new Set(cases.map((c) => c.id)).size, 20);
  assert.equal(cases.filter((c) => c.kind === 'federal').length, 10);
  assert.equal(cases.filter((c) => c.kind === 'state').length, 10);
  assert.ok(cases.filter((c) => c.year < 1950).length >= 5 && cases.filter((c) => c.year >= 2000).length >= 5);
  for (const c of cases) {
    assert.match(c.source, /^https:\/\/www\.courtlistener\.com\/opinion\/\d+\//);
    assert.match(c.scholar, /^https:\/\/scholar\.google\.com\/scholar\?/);
    assert.match(c.justia, /site%3Ajustia\.com/);
    assert.ok(c.names.length && c.citations.length && c.courts.length && Number.isInteger(c.year), c.id);
    // The form the extension itself would write.
    assert.equal(F.normalizeCitation(c.citations[0]), c.citations[0], c.id);
  }
});

test('no case can be taken for another, and the page Owen follows has the same list', () => {
  const page = fs.readFileSync(path.join(ROOT, 'pilot', 'live-check.md'), 'utf8');
  for (const c of cases) {
    for (const cite of c.citations) assert.equal(L.whichCase(cases, { name: '', citation: cite, regional: '' }), c);
    assert.equal(L.whichCase(cases, { name: c.names[0], citation: '', regional: '' }), c);
    assert.ok(page.includes(`| ${c.id} | ${c.names[0]}, ${c.citations[0]} (${c.year}) | [Scholar](${c.scholar}) | [Justia](${c.justia}) |`), c.id);
  }
});

test('a perfect run passes, and the other site is "not checked", not failed', () => {
  const r = run(all('scholar'));
  assert.deepEqual([r.scholar.passed, r.scholar.meetsBar, r.scholar.missing.length], [20, true, 0]);
  assert.equal(r.justia, null);
  assert.match(L.render(r), /20 of 20 cases pass\. The bar is 18: met/);
  assert.match(L.render(r), /## Justia\n\nNot checked/);
});

test('18 meets the bar and 17 does not', () => {
  for (const [bad, met] of [[2, true], [3, false]]) {
    const r = run(all('scholar', (c, i) => (i < bad ? { dateDecided: '1700' } : {}))).scholar;
    assert.deepEqual([r.passed, r.meetsBar], [20 - bad, met]);
  }
});

test('blank and wrong are counted apart, for each field', () => {
  const r = run(all('scholar', (c, i) => [{ court: '' }, { court: 'Mars' }, { citation: '', dateDecided: '' }, { caseName: '' }, { citation: '1 F.4th 1' }][i] || {})).scholar;
  assert.deepEqual(r.fields.court, { right: 18, wrong: 1, blank: 1 });
  assert.deepEqual(r.fields.citation, { right: 18, wrong: 1, blank: 1 });
  assert.deepEqual(r.fields.year, { right: 19, wrong: 0, blank: 1 });
  assert.deepEqual(r.fields.name, { right: 19, wrong: 0, blank: 1 });
  assert.equal(r.passed, 15);
  const text = L.render({ scholar: r, justia: null });
  assert.match(text, /\| court \| wrong \| Mars \|/);
  assert.match(text, /\| court \| blank \|  \|/);
});

test('a right citation beside a wrong one is wrong', () => {
  assert.equal(L.grade(cases[0], L.readExport(F.toCsv([save(cases[0], { regionalCitation: '1 F.4th 1' })]))[0]).citation, 'wrong');
});

test('a case missing is not passed, and is named', () => {
  const r = run(all('scholar').slice(1)).scholar;
  assert.deepEqual([r.passed, r.missing.map((c) => c.id)], [19, [cases[0].id]]);
  assert.match(L.render({ scholar: r }), new RegExp(`Not saved, so not passed:\\*\\* ${cases[0].id} `));
});

test('a case saved twice counts once, and a good copy does not hide a bad one', () => {
  const same = run([...all('scholar'), save(cases[0])]).scholar;
  assert.deepEqual([same.passed, same.twice.map((c) => c.id)], [20, [cases[0].id]]);
  for (const pair of [[{}, { court: '' }], [{ court: '' }, {}]]) {
    const r = run([...pair.map((x) => save(cases[0], x)), ...all('scholar').slice(1)]).scholar;
    assert.deepEqual([r.passed, r.fields.court.blank], [19, 1]);
  }
});

test('a case saved from the wrong site is not counted for this one', () => {
  const r = run([save(cases[0], {}, 'other'), ...all('scholar').slice(1)]).scholar;
  assert.equal(r.passed, 19);
  assert.match(L.render({ scholar: r }), new RegExp(`Saved from another site instead:\\*\\* ${cases[0].id} \\(www\\.courtlistener\\.com\\)`));
  assert.equal(L.siteOf('https://justia.com.example.net/'), '');
  assert.equal(L.siteOf('https://supreme.justia.com/cases/federal/us/5/137/'), 'justia');
});

test("Justia has no reader: a page title in the name finds its case, and the rest is blank", () => {
  const r = run(all('justia', (c) => ({ caseName: `${c.names[0]} | ${c.citations[0]} (${c.year}) | Justia`, citation: '', court: '', dateDecided: '' }))).justia;
  assert.deepEqual([r.passed, r.missing.length, r.fields.name.wrong, r.fields.citation.blank], [0, 0, 20, 20]);
});

test('other captures in the same export are left out', () => {
  const mine = [save({ names: ['Client v. Secret'], citations: ['9 F.4th 9'], courts: ['9th Cir.'], year: 2021 }, { matter: 'Private matter' }, 'other')];
  assert.doesNotMatch(L.render(run([...all('scholar'), ...mine])), /Secret|Private/);
  const r = run([...all('scholar'), save({ names: ['Not v. Listed'], citations: ['9 F.4th 9'], courts: ['9th Cir.'], year: 2021 })]).scholar;
  assert.deepEqual([r.passed, r.stray.length], [20, 1]);
});

test('names: spelling of the same parties is right, another party is not', () => {
  const same = (a, b) => L.nameKey(a) === L.nameKey(b);
  assert.ok(same('Erie Railroad Co. v. Tompkins', 'Erie R. Co. v. Tompkins'));
  assert.ok(same('Erie Railroad Co. v. Tompkins', 'ERIE R.R. v. TOMPKINS'));
  assert.ok(same('Palsgraf v. Long Island R.R. Co.', 'Palsgraf v. Long Island Railroad'));
  assert.ok(!same('Erie Railroad Co. v. Tompkins', 'Erie Railroad Co. v. Smith'));
  assert.ok(!same('Erie Railroad Co. v. Tompkins', 'Erie Railroad Co.'));
  assert.ok(!same('Goodridge v. Department of Public Health', 'Goodridge v. Department'));
});

test('CSV: quotes, commas and line breaks in a cell; a file cut short or from elsewhere is refused', () => {
  assert.deepEqual(L.parseCsv('\uFEFF"a ""b"", c","d\ne"\r\n"x",\r\n'), [['a "b", c', 'd\ne'], ['x', '']]);
  assert.throws(() => L.parseCsv('"a","b'), /middle of a cell/);
  assert.throws(() => L.readExport('Name,Cite\r\nA,B\r\n'), /isn't a Sectionmark export/);
  assert.throws(() => L.readExport(''), /isn't a Sectionmark export/);
});

test('the command: 0 when it passes, 1 when it does not or nothing was checked, 2 for a bad file', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'live-check-'));
  const go = (name, text) => {
    const file = path.join(dir, name);
    if (text != null) fs.writeFileSync(file, text);
    return spawnSync(process.execPath, [path.join(ROOT, 'tools', 'live-check.js'), file], { encoding: 'utf8' });
  };
  try {
    assert.equal(go('good.csv', F.toCsv(all('scholar'))).status, 0);
    assert.equal(go('bad.csv', F.toCsv(all('scholar').slice(3))).status, 1);
    assert.equal(go('none.csv', F.toCsv([])).status, 1);
    const gone = go('gone.csv');
    assert.equal(gone.status, 2);
    assert.match(gone.stderr, /Couldn't score/);
    assert.equal(go('other.csv', 'a,b\r\n').status, 2);
  } finally { fs.rmSync(dir, { recursive: true }); }
});
