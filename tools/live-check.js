#!/usr/bin/env node
// Scores the live check of Google Scholar and Justia case pages (issue #30).
//
//   node tools/live-check.js ~/Downloads/sectionmark-2026-12-26.csv
//
// Reads Sectionmark's own CSV export and pilot/live-cases.json, and prints a
// report in Markdown. It opens no web page. The steps before it, done by hand
// in a normal browser, are in pilot/live-check.md.
//
// Exit code: 0 when every site in the export passes, 1 when one doesn't or
// none was checked, 2 when a file can't be read.
'use strict';
const fs = require('fs');
const path = require('path');
const F = require('../extension/src/format.js');
const S = require('../extension/src/scrapers.js');

const BAR = 18;
const FIELDS = ['name', 'citation', 'court', 'year'];
const SITES = { scholar: 'Google Scholar', justia: 'Justia' };
const COLUMNS = { name: 'Case name', citation: 'Citation', regional: 'Regional citation', court: 'Court', date: 'Date decided', url: 'Source URL', type: 'Type' };

// The CSV as rows of cells: quoted cells, doubled quotes, line breaks in quotes.
function parseCsv(textIn) {
  const text = String(textIn).replace(/^\uFEFF/, '');
  const rows = [];
  let row = [], cell = '', quoted = false;
  const endCell = () => { row.push(cell); cell = ''; };
  const endRow = () => { endCell(); if (row.some((c) => c !== '')) rows.push(row); row = []; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') endCell();
    else if (c === '\n') endRow();
    else if (c !== '\r') cell += c;
  }
  if (quoted) throw new Error('the file stops in the middle of a cell. Export it again.');
  endRow();
  return rows;
}

function readExport(text) {
  const [head, ...rows] = parseCsv(text);
  const at = {};
  for (const [key, title] of Object.entries(COLUMNS)) {
    at[key] = (head || []).indexOf(title);
    if (at[key] < 0) throw new Error(`there is no "${title}" column, so this isn't a Sectionmark export.`);
  }
  // csvCell in format.js puts ' before a cell that a spreadsheet would run.
  const clean = (v) => F.squish(String(v || '').replace(/(^|;)'(?=[\s"\u200c\u200d]*[=+\-@\uff1d\uff0b\uff0d\uff20])/g, '$1'));
  return rows.map((r) => Object.fromEntries(Object.entries(at).map(([key, i]) => [key, clean(r[i])])));
}

function siteOf(url) {
  if (S.detectSource(url) === 'scholar') return 'scholar';
  try { return /(^|\.)justia\.com$/i.test(new URL(url).hostname) ? 'justia' : ''; } catch { return ''; }
}

// "Erie Railroad Co. v. Tompkins", "Erie R. Co. v. Tompkins" and "ERIE R.R. v.
// TOMPKINS" are the same name. A different or missing party is not.
const FORMS = new Set(['co', 'corp', 'inc', 'llc', 'ltd', 'lp', 'llp', 'the']);
function nameKey(name) {
  return F.bluebookCaseName(F.squish(name).replace(/\bvs?\.?(?= )/gi, 'v.')).toLowerCase()
    .replace(/[’']/g, '').replace(/\br\.? ?r\b\.?/g, 'r').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ')
    .split(' ').filter((w) => w && !FORMS.has(w)).join(' ');
}
const citeKey = (c) => F.normalizeCitation(F.squish(c)).toLowerCase().replace(/[^a-z0-9]+/g, '');
const courtKey = (c) => F.squish(c).toLowerCase().replace(/[^a-z0-9]+/g, '');

// 'right', 'wrong' or 'blank' for each field.
function grade(want, row) {
  const cites = want.citations.map(citeKey);
  const judge = (got, ok) => (!got ? 'blank' : ok ? 'right' : 'wrong');
  const given = [row.citation, row.regional].filter(Boolean);
  return {
    name: judge(row.name, want.names.map(nameKey).includes(nameKey(row.name))),
    // One right citation doesn't excuse a wrong one beside it.
    citation: judge(given.length, given.every((c) => cites.includes(citeKey(c)))),
    court: judge(row.court, want.courts.map(courtKey).includes(courtKey(row.court))),
    year: judge(row.date, F.yearOf(row.date) === String(want.year)),
  };
}

// Which case on the list a row is, by citation, then by name. A site with no
// reader puts its whole page title in the name, so a citation in there counts.
function whichCase(cases, row) {
  const cites = [row.citation, row.regional].filter(Boolean).map(citeKey);
  const inTitle = (c) => (' ' + row.name.toLowerCase().replace(/[^a-z0-9]+/g, ' ') + ' ').replace(/ /g, '|').includes('|' + c.toLowerCase().replace(/[^a-z0-9]+/g, '|').replace(/\|$/, '') + '|');
  return cases.find((c) => c.citations.some((x) => cites.includes(citeKey(x))))
    || cases.find((c) => c.names.some((n) => nameKey(n) === nameKey(row.name)))
    || cases.find((c) => c.citations.some(inTitle)) || null;
}

function score(cases, rows) {
  const sites = {};
  for (const site of Object.keys(SITES)) sites[site] = cases.map((c) => ({ want: c, saves: [] }));
  const unknown = [], elsewhere = [];
  for (const row of rows) {
    const site = siteOf(row.url);
    const want = whichCase(cases, row);
    if (!site) { if (want) elsewhere.push({ want, row }); continue; } // someone's other captures
    if (!want) { unknown.push({ site, row }); continue; }
    sites[site].find((r) => r.want === want).saves.push({ row, marks: grade(want, row) });
  }
  const report = {};
  for (const [site, results] of Object.entries(sites)) {
    const stray = unknown.filter((u) => u.site === site).map((u) => u.row);
    if (!stray.length && results.every((r) => !r.saves.length)) { report[site] = null; continue; }
    for (const r of results) {
      const good = (s) => FIELDS.every((f) => s.marks[f] === 'right');
      // Saved twice: both must be right, so a second try can't hide a failure.
      r.shown = r.saves.find((s) => !good(s)) || r.saves[0] || null;
      r.pass = r.saves.length > 0 && r.saves.every(good);
    }
    const count = (f, mark) => results.filter((r) => r.shown && r.shown.marks[f] === mark).length;
    const passed = results.filter((r) => r.pass).length;
    report[site] = {
      results, stray, passed, total: cases.length, meetsBar: passed >= BAR,
      missing: results.filter((r) => !r.saves.length).map((r) => r.want),
      twice: results.filter((r) => r.saves.length > 1).map((r) => r.want),
      elsewhere: elsewhere.filter((e) => !results.find((r) => r.want === e.want).saves.length),
      fields: Object.fromEntries(FIELDS.map((f) => [f, { right: count(f, 'right'), wrong: count(f, 'wrong'), blank: count(f, 'blank') }])),
    };
  }
  return report;
}

const cell = (s) => String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/\|/g, '\\|');
const gotOf = (row) => ({ name: row.name, citation: [row.citation, row.regional].filter(Boolean).join('; '), court: row.court, year: row.date });
const wantOf = (want) => ({ name: want.names[0], citation: want.citations.join(' or '), court: want.courts.join(' or '), year: want.year });

function render(report) {
  const out = [];
  for (const [site, r] of Object.entries(report)) {
    out.push(`## ${SITES[site]}`, '');
    if (!r) { out.push('Not checked: the export has no pages from this site.', ''); continue; }
    out.push(`**${r.passed} of ${r.total} cases pass. The bar is ${BAR}: ${r.meetsBar ? 'met' : 'not met'}.** A case passes when all four fields are right.`, '',
      '| Field | Right | Wrong | Blank | Not saved |', '|---|---|---|---|---|');
    for (const f of FIELDS) out.push(`| ${f} | ${r.fields[f].right} | ${r.fields[f].wrong} | ${r.fields[f].blank} | ${r.missing.length} |`);
    out.push('');
    const failed = r.results.filter((x) => x.shown && !x.pass);
    if (failed.length) {
      out.push('| Case | Field | Result | Extension read | Should be | Cause |', '|---|---|---|---|---|---|');
      for (const x of failed) {
        const got = gotOf(x.shown.row), want = wantOf(x.want);
        for (const f of FIELDS) if (x.shown.marks[f] !== 'right') out.push(`| ${x.want.id} ${cell(x.want.names[0])} | ${f} | ${x.shown.marks[f]} | ${cell(got[f])} | ${cell(want[f])} | |`);
      }
      out.push('');
    }
    const list = (cases) => cases.map((c) => `${c.id} ${c.names[0]}`).join('; ');
    if (r.missing.length) out.push(`- **Not saved, so not passed:** ${list(r.missing)}`);
    if (r.elsewhere.length) out.push(`- **Saved from another site instead:** ${r.elsewhere.map((e) => `${e.want.id} (${cell(hostOf(e.row.url))})`).join('; ')}`);
    if (r.twice.length) out.push(`- **Saved more than once** (every copy has to be right): ${list(r.twice)}`);
    if (r.stray.length) out.push(`- **From this site, but not on the list, or not recognised** (not scored): ${r.stray.map((x) => cell(x.name) || '(no name)').join('; ')}`);
    if (out[out.length - 1] !== '') out.push('');
  }
  return out.join('\n');
}
function hostOf(url) { try { return new URL(url).hostname; } catch { return 'no address'; } }

function main(args) {
  if (args.length !== 1) { console.error('Usage: node tools/live-check.js <the CSV that Export CSV saved>'); return 2; }
  let report;
  try {
    const cases = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'pilot', 'live-cases.json'), 'utf8')).cases;
    report = score(cases, readExport(fs.readFileSync(args[0], 'utf8')));
  } catch (e) {
    console.error(`Couldn't score ${args[0]}: ${e.message}`);
    return 2;
  }
  console.log(render(report));
  const checked = Object.values(report).filter(Boolean);
  return checked.length && checked.every((r) => r.meetsBar) ? 0 : 1;
}

module.exports = { parseCsv, readExport, siteOf, nameKey, grade, whichCase, score, render, BAR };
if (require.main === module) process.exitCode = main(process.argv.slice(2));
