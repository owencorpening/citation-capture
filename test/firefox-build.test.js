// The Firefox package (tools/build-firefox.js): the Edge package with two
// changes. test/firefox.test.mjs tries it in a real Firefox (npm run test:firefox).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { edgeManifest, edgeFiles, pack } = require('../tools/build-edge.js');
const { firefoxManifest, firefoxFiles } = require('../tools/build-firefox.js');

test('the Firefox package differs from the Edge one in the manifest and one line of lookup.js', () => {
  const edge = edgeFiles(), firefox = firefoxFiles();
  assert.deepEqual(Object.keys(firefox).sort(), Object.keys(edge).sort());
  const differ = Object.keys(edge).filter((f) => !edge[f].equals(firefox[f]));
  assert.deepEqual(differ.sort(), ['manifest.json', 'src/lookup.js']);
  const lines = (files) => files['src/lookup.js'].toString('utf8').split('\n');
  const changed = lines(firefox).filter((line, i) => line !== lines(edge)[i]);
  assert.deepEqual(changed, ["  const ACCESS = { origins: [SITE + '/*'], data_collection: ['authenticationInfo', 'websiteContent'] };"]);
});

test('the Firefox manifest adds only its own block, and declares what Look up sends', () => {
  const { browser_specific_settings: { gecko }, ...rest } = firefoxManifest();
  assert.deepEqual(rest, edgeManifest());
  assert.match(gecko.id, /^[\w.-]+@[\w.-]+$/);
  assert.equal(gecko.strict_min_version, '140.0');
  assert.deepEqual(gecko.data_collection_permissions, { required: ['none'], optional: ['authenticationInfo', 'websiteContent'] });
});

test('the same files always make the same zip', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sectionmark-test-'));
  try {
    const zips = ['a', 'b'].map((n) => {
      pack(firefoxFiles(), path.join(tmp, n), path.join(tmp, n + '.zip'));
      return fs.readFileSync(path.join(tmp, n + '.zip'));
    });
    assert.ok(zips[0].equals(zips[1]));
    const names = execFileSync('unzip', ['-Z1', path.join(tmp, 'a.zip')], { encoding: 'utf8' }).trim().split('\n');
    assert.deepEqual(names.sort(), Object.keys(firefoxFiles()).sort());
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});
