#!/usr/bin/env node
// Citation Capture pilot over the CourtListener REST API (v4) instead of live pages.
//
//   node tools/pilot-api.js        writes pilot/results-api.json and pilot/results-api.md
//
// Why the API: the live opinion pages sit behind an AWS WAF challenge (HTTP 202)
// for automated loads. The token comes from pilot/.env (COURTLISTENER_TOKEN=...),
// which is git-ignored; it is only ever sent in the Authorization header and is
// never printed.
//
// What this tests: the extension's own pipeline from raw case fields to the
// logged capture: scrapers.js splitCitations, then format.js pickCitation,
// pickRegional and courtAbbrev, as popup.js runs them. The API returns the
// case's citations, name, court and date as data, not the page header that
// scrapeCourtListener reads, so the page-reading half is not tested here (the
// 2026-12-01 live-page run covered it).
//
// Each case also records what CourtListener itself says (all citations, case
// name, court, date filed), so a wrong expected value in pilot/cases.json shows up.
//
// Rate: at most 5 requests a minute (13 s apart). A 202, 401, 403 or 429 stops
// the run; the remaining cases are marked "not run".

'use strict';
const fs = require('fs');
const path = require('path');
const S = require('../extension/src/scrapers.js');
const F = require('../extension/src/format.js');

const ROOT = path.resolve(__dirname, '..');
const PILOT = path.join(ROOT, 'pilot');
const API = 'https://www.courtlistener.com/api/rest/v4';
const GAP_MS = 13000; // 60 s / 5 requests, plus a margin

function readToken() {
  const envPath = path.join(PILOT, '.env');
  const m = fs.existsSync(envPath) && fs.readFileSync(envPath, 'utf8').match(/^COURTLISTENER_TOKEN=\s*(\S+)\s*$/m);
  if (!m) { console.error('pilot/.env has no COURTLISTENER_TOKEN=...'); process.exit(1); }
  return m[1];
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let lastRequest = 0;
let requests = 0;

async function get(url, token) {
  const wait = lastRequest + GAP_MS - Date.now();
  if (wait > 0) await sleep(wait);
  lastRequest = Date.now();
  requests += 1;
  const res = await fetch(url, { headers: { Authorization: `Token ${token}`, Accept: 'application/json' } });
  if (res.status !== 200) {
    const waf = res.headers.get('x-amzn-waf-action');
    const retry = res.headers.get('retry-after');
    const err = new Error(`HTTP ${res.status}${waf ? ` (WAF ${waf})` : ''}${retry ? ` (Retry-After ${retry})` : ''} for ${url.replace(API, '')}`);
    err.stop = true;
    throw err;
  }
  return res.json();
}

const courtCache = new Map();

async function fetchCase(clusterId, token) {
  const cluster = await get(`${API}/clusters/${clusterId}/?fields=case_name,case_name_full,citations,date_filed,docket`, token);
  const docket = await get(`${cluster.docket.replace(/^http:/, 'https:')}?fields=court_id,court`, token);
  const courtId = docket.court_id || String(docket.court || '').match(/courts\/([^/]+)\//)[1];
  if (!courtCache.has(courtId)) courtCache.set(courtId, await get(`${API}/courts/${courtId}/?fields=id,full_name,short_name,citation_string`, token));
  const court = courtCache.get(courtId);
  const citations = (cluster.citations || []).map((c) => `${c.volume} ${c.reporter} ${c.page}`);
  return { caseName: cluster.case_name, caseNameFull: cluster.case_name_full, citations, dateFiled: cluster.date_filed, court };
}

// The same comparison as tools/pilot-run.js.
const norm = (s) => String(s || '').toLowerCase().replace(/[’']/g, "'").replace(/\bv\.?(?=\s)/g, 'v').replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
const normCite = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const yearOf = (s) => { const m = String(s || '').match(/\b(1[6-9]\d\d|20\d\d)\b/); return m ? m[1] : ''; };

function compare(expected, got) {
  const checks = {
    caseName: norm(got.caseName) === norm(expected.caseName),
    citation: [].concat(expected.citation).map(normCite).includes(normCite(got.citation)),
    court: [].concat(expected.court).map(normCite).includes(normCite(got.court)),
    year: yearOf(got.dateDecided) === String(expected.year),
  };
  return { checks, pass: Object.values(checks).every(Boolean) };
}

// Does CourtListener's own record agree with the expected values in cases.json?
function audit(expected, cl) {
  const issues = [];
  const clCites = cl.citations.map(normCite);
  const missing = [].concat(expected.citation).filter((c) => !clCites.includes(normCite(c)));
  if (missing.length) issues.push(`expected cite ${missing.join(', ')} not in CourtListener's list`);
  if (yearOf(cl.dateFiled) !== String(expected.year)) issues.push(`CourtListener date ${cl.dateFiled}, expected ${expected.year}`);
  if (norm(cl.caseName) !== norm(expected.caseName)) issues.push(`CourtListener name "${cl.caseName}"`);
  return issues;
}

const cell = (s) => String(s == null ? '' : s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const showList = (v) => [].concat(v).join(' or ');

function table(results, summary) {
  const lines = [
    '# Citation Capture pilot: CourtListener API run',
    '',
    `Run ${summary.ranAt} with \`node tools/pilot-api.js\`, ${summary.requests} API requests at most 5 a minute.`,
    '',
    'Case data comes from the CourtListener REST API v4 (cluster, docket, court). The extension\'s own',
    '`splitCitations`, `pickCitation`, `pickRegional` and `courtAbbrev` turn it into the capture, as',
    '`popup.js` does. This tests the formatting half of the extension; the page-reading half',
    '(`scrapeCourtListener`) is not exercised, because the API does not return the page header.',
    '',
    '| # | Case | Expected | Parser got | CourtListener says | Match |',
    '|---|---|---|---|---|---|',
  ];
  results.forEach((r, i) => {
    const e = r.expected;
    const exp = `${cell(showList(e.citation))}; ${cell(showList(e.court))}; ${e.year}`;
    if (!r.got) {
      lines.push(`| ${i + 1} | ${cell(e.caseName)} | ${exp} | | | ${cell(r.outcome)}${r.notes ? ': ' + cell(r.notes) : ''} |`);
      return;
    }
    const g = r.got;
    const got = `${cell(g.citation || '(none)')}${g.regionalCitation ? ` [regional ${cell(g.regionalCitation)}]` : ''}; ${cell(g.court || '(none)')}; ${yearOf(g.dateDecided)}`;
    const cl = `${cell(r.cl.citations.join(', '))}; ${cell(r.cl.court.full_name)}; ${cell(r.cl.dateFiled)}`;
    const bad = Object.keys(r.checks).filter((k) => !r.checks[k]);
    const match = (r.outcome === 'pass' ? 'pass' : `FAIL (${bad.join(', ')})`) + (r.audit.length ? `; cases.json check: ${cell(r.audit.join('; '))}` : '');
    lines.push(`| ${i + 1} | [${cell(e.caseName)}](${r.url}) | ${exp} | ${got} | ${cl} | ${match} |`);
  });
  if (summary.notRun === summary.total) {
    lines.push('', `**No score: the run stopped before any case was fetched** (${cell(results[0].notes)}).`, '');
    return lines.join('\n');
  }
  lines.push('', `**Score: ${summary.passed} of ${summary.total} passed (bar: 18 of 20) — ${summary.passed >= 18 ? 'PASS' : summary.passed + summary.notRun >= 18 ? 'INCOMPLETE' : 'FAIL'}.**${summary.notRun ? ` ${summary.notRun} not run.` : ''}`, '');
  return lines.join('\n');
}

async function main() {
  const token = readToken();
  const cases = JSON.parse(fs.readFileSync(path.join(PILOT, 'cases.json'), 'utf8'))
    .filter((c) => c.source === 'CourtListener' && c.status !== 'excluded' && c.expected);
  // Resume: keep cases the last run already fetched, so a stopped run costs no repeat requests.
  const prevPath = path.join(PILOT, 'results-api.json');
  const prev = new Map();
  if (fs.existsSync(prevPath)) for (const r of JSON.parse(fs.readFileSync(prevPath, 'utf8')).results) if (r.cl) prev.set(r.id, r);
  const results = [];
  let stopped = '';
  for (const c of cases) {
    if (prev.has(c.id)) { results.push(prev.get(c.id)); console.log(`${c.id}  (kept from last run) ${prev.get(c.id).outcome}`); continue; }
    if (stopped) { results.push({ ...c, outcome: 'not run', notes: stopped }); continue; }
    const m = c.url.match(/\/opinion\/(\d+)\//);
    if (!m) { results.push({ ...c, outcome: 'not run', notes: 'no cluster id in URL' }); continue; }
    let cl;
    try {
      cl = await fetchCase(m[1], token);
    } catch (e) {
      if (e.stop) stopped = e.message;
      results.push({ ...c, outcome: e.stop ? 'not run' : 'error', notes: e.message });
      console.log(`${c.id}  STOP  ${e.message}`);
      continue;
    }
    // popup.js's pipeline, fed the API's fields in place of the page's.
    const allCitations = S.splitCitations(cl.citations.join(', '));
    const citation = F.pickCitation(allCitations);
    const got = {
      caseName: cl.caseName,
      citation,
      regionalCitation: F.pickRegional(allCitations),
      court: F.courtAbbrev(cl.court.full_name, citation),
      dateDecided: cl.dateFiled,
    };
    const { checks, pass } = compare(c.expected, got);
    const issues = audit(c.expected, cl);
    results.push({ ...c, cl, got, checks, outcome: pass ? 'pass' : 'fail', audit: issues });
    console.log(`${c.id}  ${pass ? 'PASS' : 'FAIL ' + Object.keys(checks).filter((k) => !checks[k]).join(',')}${issues.length ? '  [cases.json: ' + issues.join('; ') + ']' : ''}`);
  }
  const summary = {
    ranAt: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
    requests,
    total: cases.length,
    passed: results.filter((r) => r.outcome === 'pass').length,
    notRun: results.filter((r) => r.outcome === 'not run' || r.outcome === 'error').length,
  };
  fs.writeFileSync(path.join(PILOT, 'results-api.json'), JSON.stringify({ summary, results }, null, 2) + '\n');
  fs.writeFileSync(path.join(PILOT, 'results-api.md'), table(results, summary));
  console.log(`\n${summary.passed} of ${summary.total} passed; ${summary.notRun} not run; ${requests} requests`);
}

main().catch((e) => { console.error(e.message); process.exit(1); });
