const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

function load(name, url) {
  const html = fs.readFileSync(path.join(__dirname, 'fixtures', name), 'utf8');
  return new JSDOM(html, { url }).window.document;
}

module.exports = { load };
