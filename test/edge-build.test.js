// The Edge Add-ons package (tools/build-edge.js) and the zip committed from it.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { edgeManifest, edgeFiles, zipPath } = require('../tools/build-edge.js');

test('the Edge manifest asks only for what the package uses', () => {
  const m = edgeManifest();
  assert.deepEqual(m.permissions, ['activeTab', 'scripting', 'storage']);
  for (const key of ['oauth2', 'host_permissions', 'content_scripts', 'background', 'update_url', 'key']) assert.equal(m[key], undefined, key);
  assert.deepEqual(m.optional_host_permissions, ['https://www.courtlistener.com/*']);
  assert.equal(m.optional_permissions, undefined);
  assert.equal(m.name, 'Sectionmark');
  assert.ok(m.description.length <= 132, 'manifest description limit');
  assert.doesNotMatch(m.name + m.description, /chrome|google|sheet/i);
});

// src/lookup.js is the one file that may send anything, and only to CourtListener.
test('the Edge package has no network code or address but the CourtListener lookup', () => {
  for (const [name, data] of Object.entries(edgeFiles())) {
    if (name.endsWith('.png')) continue;
    let code = data.toString('utf8').replace(/https:\/\/www\.courtlistener\.com\b/g, '');
    // Links the user can click to the rules for a statute's and a regulation's year.
    if (name === 'popup.html') code = code.replace(/<a href="https:\/\/www\.law\.cornell\.edu\/citation\/2-[34]00"/g, '<a');
    const comments = name === 'src/lookup.js' ? /^\s*\/\/.*$/gm : /(?!)/g;
    assert.doesNotMatch(code.replace(comments, ''), /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|https?:\/\/|getAuthToken/, name);
    if (!['src/lookup.js', 'popup.js'].includes(name)) assert.doesNotMatch(code, /\bfetch\b|fetchFn/, name);
  }
});

test('every file the popup loads or injects is in the package', () => {
  const files = edgeFiles();
  const code = ['popup.html', 'list.html', 'popup.js'].map((f) => files[f].toString('utf8')).join('\n');
  const used = [...code.matchAll(/(?:src="|')((?:src\/)?[a-z]+\.js)['"]/g)].map((m) => m[1]);
  assert.ok(used.includes('src/selection.js'));
  for (const f of used) assert.ok(files[f], f);
});

// The zip is rebuilt only for a release, so between releases it may be behind
// extension/. bin/release sets RELEASE, and then it must match.
test('the committed zip matches a fresh build (rerun node tools/build-edge.js if not)', { todo: process.env.RELEASE ? false : 'bin/release rebuilds the zip' }, () => {
  const zip = zipPath();
  const files = edgeFiles();
  const names = execFileSync('unzip', ['-Z1', zip], { encoding: 'utf8' }).trim().split('\n');
  assert.deepEqual(names.sort(), Object.keys(files).sort());
  for (const [name, data] of Object.entries(files)) {
    assert.ok(execFileSync('unzip', ['-p', zip, name]).equals(data), name);
  }
});
