#!/usr/bin/env node
// Builds the package for Firefox Add-ons (addons.mozilla.org):
//
//   npm run package:firefox     # writes dist/sectionmark-firefox-<version>.zip
//                               # and the same files unpacked in dist/firefox/
//
// It is the Edge package (tools/build-edge.js: extension/ without the Google
// Sheets part, whose sign-in Firefox doesn't have either) with two changes:
// the manifest gets a Firefox block, and Look up also asks for Firefox's
// data consent. docs/firefox.md says why. extension/ itself is not changed.

'use strict';
const path = require('path');
const { ROOT, edgeManifest, edgeFiles, pack } = require('./build-edge.js');

// It can be changed until the first upload to Mozilla, and never after.
const ID = 'sectionmark@owensappliedthinking.com';
// What Look up sends when it is on: the user's own CourtListener token, and a
// citation, which may have been read from the page. Names are Mozilla's.
const LOOKUP_DATA = ['authenticationInfo', 'websiteContent'];
const ACCESS = "const ACCESS = { origins: [SITE + '/*'] };";

function firefoxManifest() {
  return {
    ...edgeManifest(),
    browser_specific_settings: {
      gecko: {
        id: ID,
        strict_min_version: '140.0', // the first with data_collection_permissions
        data_collection_permissions: { required: ['none'], optional: LOOKUP_DATA },
      },
    },
  };
}

function firefoxFiles() {
  const files = edgeFiles();
  const lookup = files['src/lookup.js'].toString('utf8');
  if (lookup.split(ACCESS).length !== 2) throw new Error('src/lookup.js no longer sets ACCESS the way this script expects');
  files['manifest.json'] = Buffer.from(JSON.stringify(firefoxManifest(), null, 2) + '\n');
  files['src/lookup.js'] = Buffer.from(lookup.replace(ACCESS,
    `const ACCESS = { origins: [SITE + '/*'], data_collection: ${JSON.stringify(LOOKUP_DATA).replace(/"/g, "'").replace(',', ', ')} };`));
  return files;
}

const STAGE = path.join(ROOT, 'dist', 'firefox');
const zipPath = () => path.join(ROOT, 'dist', `sectionmark-firefox-${edgeManifest().version}.zip`);

module.exports = { ID, STAGE, firefoxManifest, firefoxFiles, zipPath };
if (require.main === module) pack(firefoxFiles(), STAGE, zipPath());
