#!/usr/bin/env node
// Builds the package Owen uploads to Microsoft Edge Add-ons:
//
//   node tools/build-edge.js     # writes docs/store/edge/sectionmark-edge-<version>.zip
//                                # and the same files unpacked in dist/edge/
//
// It is extension/ without the Google Sheets part. That part signs in with
// chrome.identity.getAuthToken, which Microsoft Edge doesn't support, and the
// store asks for no permission the package doesn't use. So the Edge manifest
// drops "identity" and "oauth2" and doesn't mention a sheet, and src/sheets.js
// is left out (popup.js hides the Sheets box when that file is absent).
// extension/ itself is not changed.

'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'extension');
const STAGE = path.join(ROOT, 'dist', 'edge');
const OUT = path.join(ROOT, 'docs', 'store', 'edge');
const DESCRIPTION = 'One-click case citation logging for legal research, tagged to your matter. Your captures stay in your browser.';
const SHEETS_TAG = '  <script src="src/sheets.js"></script>\n';

function edgeManifest() {
  const m = JSON.parse(fs.readFileSync(path.join(SRC, 'manifest.json'), 'utf8'));
  m.description = DESCRIPTION;
  m.permissions = m.permissions.filter((p) => p !== 'identity');
  delete m.oauth2;
  return m;
}

// Every file in the package: { relative path: contents }.
function edgeFiles() {
  const read = (f) => fs.readFileSync(path.join(SRC, f));
  const html = read('popup.html').toString('utf8');
  if (!html.includes(SHEETS_TAG)) throw new Error('popup.html no longer loads src/sheets.js the way this script expects');
  const files = {
    'manifest.json': Buffer.from(JSON.stringify(edgeManifest(), null, 2) + '\n'),
    'popup.html': Buffer.from(html.replace(SHEETS_TAG, '')),
  };
  for (const f of ['popup.css', 'popup.js', 'list.html', 'list.js', 'src/oscola.js', 'src/canada.js', 'src/australia.js', 'src/states.js', 'src/fedreg.js', 'src/format.js', 'src/notes.js', 'src/shortform.js', 'src/saved.js', 'src/lookup.js', 'src/scrapers.js', 'src/selection.js',
    'icons/icon-16.png', 'icons/icon-32.png', 'icons/icon-48.png', 'icons/icon-128.png']) files[f] = read(f);
  return files;
}

function zipPath() { return path.join(OUT, `sectionmark-edge-${edgeManifest().version}.zip`); }

// Writes files unpacked in stage, and zipped as zip. The same files always give the same zip.
function pack(files, stage, zip) {
  fs.rmSync(stage, { recursive: true, force: true });
  const fixed = new Date('2026-01-01T00:00:00Z');
  for (const [name, data] of Object.entries(files)) {
    const f = path.join(stage, name);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, data);
    fs.utimesSync(f, fixed, fixed);
  }
  fs.mkdirSync(path.dirname(zip), { recursive: true });
  fs.rmSync(zip, { force: true });
  execFileSync('zip', ['-q', '-X', '-D', zip, ...Object.keys(files)], { cwd: stage, env: { ...process.env, TZ: 'UTC' } });
  console.log(path.relative(ROOT, zip));
}

module.exports = { ROOT, edgeManifest, edgeFiles, zipPath, pack };
if (require.main === module) pack(edgeFiles(), STAGE, zipPath());
