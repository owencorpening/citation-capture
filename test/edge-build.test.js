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
  assert.equal(m.name, 'Sectionmark');
  assert.ok(m.description.length <= 132, 'manifest description limit');
  assert.doesNotMatch(m.name + m.description, /chrome|google|sheet/i);
});

test('no network code or address ships in the Edge package', () => {
  for (const [name, data] of Object.entries(edgeFiles())) {
    if (name.endsWith('.png')) continue;
    assert.doesNotMatch(data.toString('utf8'), /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|https?:\/\/|getAuthToken/, name);
  }
});

test('the committed zip matches a fresh build (rerun node tools/build-edge.js if not)', () => {
  const zip = zipPath();
  const files = edgeFiles();
  const names = execFileSync('unzip', ['-Z1', zip], { encoding: 'utf8' }).trim().split('\n');
  assert.deepEqual(names.sort(), Object.keys(files).sort());
  for (const [name, data] of Object.entries(files)) {
    assert.ok(execFileSync('unzip', ['-p', zip, name]).equals(data), name);
  }
});
