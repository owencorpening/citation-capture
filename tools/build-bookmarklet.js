#!/usr/bin/env node
// Builds the Sectionmark bookmarklet: extension/src/scrapers.js and
// format.js plus a small overlay, bundled into one self-contained javascript:
// URL. It loads no remote script and makes no network call of any kind.
//
//   node tools/build-bookmarklet.js
//
// Minified with terser (a devDependency; build time only). Writes
// dist/bookmarklet.txt, and puts the same URL into the draggable
// button of docs/bookmarklet.html (the <a id="cc-bookmarklet"> link).

'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'extension', 'src');
const OUT = path.join(ROOT, 'dist', 'bookmarklet.txt');
const PAGE = path.join(ROOT, 'docs', 'bookmarklet.html');

const STYLE = `
:host { all: initial; }
.box { position: fixed; top: 16px; right: 16px; z-index: 2147483647; width: 340px; max-width: calc(100vw - 32px);
  box-sizing: border-box; padding: 12px 14px 10px; background: #F4F1EA; color: #1E2226;
  font: 13px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif; text-align: left;
  border: 1px solid #d8d2c4; border-top: 4px solid #6E2A35; border-radius: 6px; box-shadow: 0 6px 24px rgba(0,0,0,.25); }
.head { display: flex; align-items: center; justify-content: space-between; margin: 0 0 8px; }
h1 { margin: 0; font: 600 15px Georgia, "Source Serif 4", serif; color: #6E2A35; }
.x { all: unset; cursor: pointer; font-size: 18px; line-height: 1; padding: 2px 6px; color: #5c5f63; border-radius: 4px; }
.x:hover, .x:focus-visible { color: #6E2A35; outline: 2px solid #D9A93A; }
dl { margin: 0 0 8px; display: grid; grid-template-columns: auto 1fr; gap: 3px 10px; }
dt { color: #5c5f63; font-size: 11px; padding-top: 1px; }
dd { margin: 0; word-break: break-word; }
.label { margin: 6px 0 2px; font-size: 11px; color: #5c5f63; }
.cite { margin: 0 0 8px; padding: 6px 8px; background: #fff; border: 1px dashed #d8d2c4; border-radius: 4px; user-select: all; }
.copy { all: unset; cursor: pointer; padding: 5px 12px; border-radius: 4px; background: #6E2A35; color: #fff; font: inherit; }
.copy:hover, .copy:focus-visible { background: #511E27; outline: 2px solid #D9A93A; }
.status { margin-left: 8px; font-size: 12px; color: #6E2A35; }
.msg { margin: 0 0 8px; }
.foot { margin-top: 10px; font-size: 10px; color: #5c5f63; }
.foot strong { color: #6E2A35; letter-spacing: .04em; }
`;

// The overlay. Runs inside the bundle with S (scrapers) and F (format).
function overlay(S, F, doc, win) {
  var ID = 'citation-capture-bookmarklet';
  var old = doc.getElementById(ID);
  if (old) { old.remove(); return; } // a second click closes it

  var data = S.scrapePage(doc, win.location.href);
  var known = (data.source === 'scholar' || data.source === 'courtlistener') &&
    (data.allCitations.length > 0 || data.court);

  var host = doc.createElement('div');
  host.id = ID;
  var root = host.attachShadow({ mode: 'closed' });
  try {
    var sheet = new win.CSSStyleSheet();
    sheet.replaceSync(__STYLE__);
    root.adoptedStyleSheets = [sheet];
  } catch (e) {
    var st = doc.createElement('style');
    st.textContent = __STYLE__;
    root.appendChild(st);
  }

  function el(tag, cls, text) {
    var n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  var box = el('div', 'box');
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'Sectionmark');
  var head = el('div', 'head');
  head.appendChild(el('h1', null, 'Sectionmark'));
  var x = el('button', 'x', '×');
  x.setAttribute('aria-label', 'Close');
  x.addEventListener('click', function () { host.remove(); });
  head.appendChild(x);
  box.appendChild(head);

  if (!known) {
    box.appendChild(el('p', 'msg', 'Works on Google Scholar and CourtListener case pages.'));
  } else {
    var citation = F.pickCitation(data.allCitations);
    var regional = F.pickRegional(data.allCitations);
    var court = F.courtAbbrev(data.court, citation);
    var bluebook = F.bluebook({ caseName: data.caseName, citation: citation, regionalCitation: regional,
      court: court, dateDecided: data.dateDecided, docketNumber: data.docketNumber });
    var missing = F.missingParts({ caseName: data.caseName, citation: citation, regionalCitation: regional,
      court: court, dateDecided: data.dateDecided, docketNumber: data.docketNumber });
    var dl = el('dl');
    [['Case', data.caseName], ['Citation', citation], ['Regional', regional],
      ['Docket', F.isUnreported({ citation: citation, regionalCitation: regional }) && F.normalizeDocket(data.docketNumber)], ['Court', court], ['Date', data.dateDecided]]
      .forEach(function (row) {
        if (!row[1] && (row[0] === 'Regional' || row[0] === 'Docket')) return;
        dl.appendChild(el('dt', null, row[0]));
        dl.appendChild(el('dd', null, row[1] || '—'));
      });
    box.appendChild(dl);
    if (data.court && !F.courtKnown(data.court)) box.appendChild(el('p', 'msg', 'Check the court: there is no abbreviation for this one.'));
    box.appendChild(el('p', 'label', missing.length ? 'Incomplete draft' : 'Bluebook-style (check before you file)'));
    box.appendChild(el('p', 'cite', bluebook));
    if (missing.length) box.appendChild(el('p', 'msg', 'With no reporter citation, this still needs: ' + missing.join(', ') + '.'));
    var copy = el('button', 'copy', 'Copy');
    var status = el('span', 'status');
    copy.addEventListener('click', function () {
      function done(ok) { status.textContent = ok ? 'Copied.' : 'Select the citation and press Ctrl+C.'; }
      if (win.navigator.clipboard && win.navigator.clipboard.writeText) {
        win.navigator.clipboard.writeText(bluebook).then(function () { done(true); }, function () { done(false); });
      } else {
        done(false);
      }
    });
    box.appendChild(copy);
    box.appendChild(status);
  }
  var foot = el('p', 'foot');
  foot.appendChild(el('strong', null, 'AN OAT TOOL'));
  foot.appendChild(doc.createTextNode(" from Owen's Applied Thinking"));
  box.appendChild(foot);
  root.appendChild(box);
  doc.documentElement.appendChild(host);
  x.focus();
}

// The bundled code: plain JavaScript, ready for eval or a javascript: URL.
function bundle() {
  const scrapers = fs.readFileSync(path.join(SRC, 'scrapers.js'), 'utf8');
  const format = fs.readFileSync(path.join(SRC, 'format.js'), 'utf8');
  const overlaySrc = overlay.toString().replace(/__STYLE__/g, JSON.stringify(STYLE.trim()));
  return [
    '(function () {',
    // Stand-ins, so the two files attach to a private object and never see the
    // page's own globalThis, module or exports.
    'var globalThis = {}; var module; var exports;',
    scrapers,
    format,
    'var S = globalThis.CitationCaptureScrapers, F = globalThis.CitationFormat;',
    '(' + overlaySrc + ')(S, F, document, window);',
    '})();',
  ].join('\n');
}

// Minified (terser, at build time only) so the bookmark stays small.
async function bookmarkletUrl() {
  const { minify } = require('terser');
  const out = await minify(bundle(), { compress: { passes: 2 }, mangle: true, format: { comments: false } });
  return 'javascript:' + encodeURIComponent(out.code);
}

async function build() {
  const url = await bookmarkletUrl();
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, url + '\n');
  const page = fs.readFileSync(PAGE, 'utf8');
  const updated = page.replace(/(<a id="cc-bookmarklet"[^>]*\shref=")[^"]*(")/, (_, a, b) => a + url + b);
  if (updated === page && !page.includes(url)) throw new Error('docs/bookmarklet.html has no <a id="cc-bookmarklet" href="...">');
  fs.writeFileSync(PAGE, updated);
  return url;
}

module.exports = { bundle, bookmarkletUrl, build, STYLE };

if (require.main === module) {
  build().then((url) => {
    console.log(`dist/bookmarklet.txt: ${url.length} characters (${Buffer.byteLength(url)} bytes); docs/bookmarklet.html updated`);
  }).catch((e) => { console.error(e.message); process.exit(1); });
}
