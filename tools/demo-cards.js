#!/usr/bin/env node
// Renders the demo video's title and end cards (docs/demo/script.md, "Cards
// and captions") as PNGs in docs/demo/cards/, at 1920x1080 and 1080x1080.
//
//   node tools/demo-cards.js                  # end card shows the live install page's address
//   INSTALL_URL=example.org/x node tools/demo-cards.js   # another address
//   INSTALL_URL= node tools/demo-cards.js     # "Install page: address to come"
//
// Brand colours from brand/notes.txt; lettering in Source Serif 4 and Inter
// (docs/demo/fonts, SIL OFL). Uses Playwright's bundled Chromium; loads only
// local files, no network.

'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'docs', 'demo', 'cards');
const FONTS = path.join(ROOT, 'docs', 'demo', 'fonts');
// Inlined as data: URLs, since a page set from a string can't read file:// URLs.
const font = (f) => 'data:font/woff2;base64,' + fs.readFileSync(path.join(FONTS, f)).toString('base64');
const PLACEHOLDER = 'Install page: address to come';
// Live since 2026-12-07 (issue #9) at /tools/citation-capture/; since 2026-12-11 at /tools/sectionmark/ (the old address redirects).
const DEFAULT_URL = 'owensappliedthinking.com/tools/sectionmark';

const SIZES = { '1920': [1920, 1080], '1080': [1080, 1080] };

function html(card, w, h, url) {
  const square = w === h;
  const big = square ? 84 : 104;
  const lines = card === 'title'
    ? `<h1>Cite a case in one click.</h1>
       <p class="brand">Sectionmark · An OAT tool</p>`
    : `<h1 class="end">Free. Nothing to install from a store.<br>Sends nothing anywhere.</h1>
       <p class="brand ${url ? '' : 'todo'}">${url || PLACEHOLDER}</p>`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @font-face { font-family: "Source Serif 4"; src: url("${font('SourceSerif4.woff2')}") format("woff2"); font-weight: 200 900; }
    @font-face { font-family: "Inter"; src: url("${font('Inter.woff2')}") format("woff2"); font-weight: 100 900; }
    html, body { margin: 0; width: ${w}px; height: ${h}px; background: #6E2A35; }
    body { display: flex; flex-direction: column; justify-content: center; align-items: center;
      text-align: center; box-sizing: border-box; padding: 0 ${square ? 90 : 160}px; }
    h1 { margin: 0; color: #F4F1EA; font: 600 ${big}px/1.15 "Source Serif 4", serif; letter-spacing: -0.01em; }
    h1.end { font-size: ${Math.round(big * 0.72)}px; line-height: 1.25; }
    .brand { margin: ${square ? 44 : 52}px 0 0; color: #D9A93A; font: 600 ${square ? 38 : 44}px/1.3 Inter, sans-serif; letter-spacing: 0.02em; }
    .todo { border: 3px dashed #D9A93A; padding: 8px 22px; border-radius: 8px; }
  </style></head><body>${lines}</body></html>`;
}

async function main() {
  const url = (process.env.INSTALL_URL ?? DEFAULT_URL).trim();
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const written = [];
  try {
    for (const [tag, [w, h]] of Object.entries(SIZES)) {
      const page = await browser.newPage({ viewport: { width: w, height: h } });
      await page.route(/^https?:/, (r) => r.abort()); // local files only
      for (const card of ['title', 'end']) {
        await page.setContent(html(card, w, h, url), { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        const ok = await page.evaluate(() => document.fonts.check('600 40px "Source Serif 4"') && document.fonts.check('600 40px Inter'));
        if (!ok) throw new Error('brand fonts did not load from docs/demo/fonts');
        const file = path.join(OUT, `${card}-${tag}.png`);
        await page.screenshot({ path: file });
        written.push(path.relative(ROOT, file));
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
  console.log(written.join('\n'));
  if (!url) console.log(`end cards show "${PLACEHOLDER}"; rerun with INSTALL_URL=... once the page is live`);
}

main().catch((e) => { console.error(e.message); process.exit(1); });
