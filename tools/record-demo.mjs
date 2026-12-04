#!/usr/bin/env node
// Records the Citation Capture demo clips A–E on the live sites, as a live
// check of the bookmarklet. See "Recording the demo clips" in README.md.
//
//   node tools/record-demo.mjs [--only A-tarasoff,B-brown] [--blocked scholar] [--out DIR]
//   --blocked: sites that already blocked once today; they get one more try.
//   node tools/record-demo.mjs --offline [--out DIR]
//   --offline: a test of this recorder, not demo footage. The live sites are
//   never contacted: their addresses are answered with the saved pages in
//   test/fixtures/ (the Scholar home page with a stand-in). Default output
//   ~/Videos/citation-capture-demo/offline-test/.
//
// - Clip names, the order and the exact strings the box must show come from
//   the "Clips to record" table in docs/demo/script.md, and how to reach each
//   page from its "How to reach each page" list. Nothing is hard-coded except
//   the CourtListener opinion address (the script's CourtListener search page
//   has a bot check; the opinion page doesn't).
// - The bookmarklet is the javascript: link in docs/bookmarklet.html, decoded
//   and evaluated as is.
// - Browser: Google Chrome with its own profile in
//   ~/.config/citation-capture-demo-chrome (never ~/.config/google-chrome),
//   1280x800, zoom 125% (the profile's default zoom), bookmarks bar on, no
//   extensions, and one bookmark, "Citation Capture", holding the bookmarklet.
// - Video: Playwright's recordVideo, page area only. On Wayland the window's
//   toolbar and bookmarks bar can't be filmed, so a small dot shows the
//   pointer and moves to each click; the bookmark click is shown at the top
//   edge, where the bar would be.
// - Each clip: page loaded, scrolled to the top, 2 s, the actions, 3 s. Clip A
//   holds 6 s after the click, then Copy, a switch to the Brief tab, Ctrl+V.
// - The box lives in a closed shadow root, so its text and the Copy button
//   are read through the DevTools protocol (DOM.getDocument pierce), without
//   changing the page.
// - Stop rules: a CAPTCHA, "not a robot" or unusual-traffic page, or
//   CourtListener's empty 202 bot check, marks the clip "needs Owen" and
//   saves what was recorded. Each site is tried at most twice in a run (the
//   first try and one retry on a later clip); after that its clips are
//   skipped without loading anything.
//
// Writes ~/Videos/citation-capture-demo/<clip>.mp4, a <clip>-frame.png from
// the middle of the box hold, and results.json with expected vs got.

import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PROFILE = path.join(os.homedir(), '.config', 'citation-capture-demo-chrome');
const COURTLISTENER_MIRANDA = 'https://www.courtlistener.com/opinion/107252/miranda-v-arizona/';
const W = 1280, H = 800, ZOOM = 1.25;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function args() {
  const a = process.argv.slice(2);
  const opt = { out: path.join(os.homedir(), 'Videos', 'citation-capture-demo'), only: null, blocked: [], offline: false };
  for (let i = 0; i < a.length; i += 2) {
    if (a[i] === '--offline') { opt.offline = true; i--; }
    else if (a[i] === '--out') opt.out = a[i + 1];
    else if (a[i] === '--only') opt.only = a[i + 1].split(',');
    else if (a[i] === '--blocked') opt.blocked = a[i + 1].split(',');   // sites already blocked once today
    else throw new Error(`unknown option ${a[i]}`);
  }
  return opt;
}

// ---------- the script: clips, expected strings, how to reach each page ----------

export function readScript(md) {
  const rows = [];
  const table = md.split('## Clips to record')[1].split('\n## ')[0];
  for (const line of table.split('\n')) {
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    if (cells.length !== 4 || !/^[A-E]-/.test(cells[0])) continue;   // F-install is filmed by hand
    const hold = /Hold (\d+) s/.exec(cells[2]);
    rows.push({ clip: cells[0], page: cells[1], actions: cells[2], expected: cells[3], hold: hold ? Number(hold[1]) : 3 });
  }
  const reach = {};
  const list = md.split('How to reach each page:')[1].split('\n## ')[0];
  for (const m of list.matchAll(/- \*\*([^:*]+):\*\* (.+)/g)) {
    const q = /search \*\*(.+?)\*\*/.exec(m[2]);
    const mark = /open the (?:result|opinion) marked ([^,]+)/.exec(m[2]);
    reach[m[1].trim()] = { text: m[2], query: q && q[1], mark: mark && mark[1] };
  }
  for (const r of rows) {
    const key = Object.keys(reach).find((k) => r.page.toLowerCase().startsWith(k.toLowerCase().split(' ')[0]));
    r.reach = reach[key] || null;
    r.site = /CourtListener/i.test(r.page) ? 'courtlistener' : 'scholar';
  }
  return rows;
}

export function bookmarkletCode(html) {
  const m = /href="(javascript:[^"]+)"/.exec(html);
  if (!m) throw new Error('no javascript: link in docs/bookmarklet.html');
  return { url: m[1].replace(/&amp;/g, '&'), code: decodeURIComponent(m[1].replace(/&amp;/g, '&').slice('javascript:'.length)) };
}

// ---------- the profile ----------

function makeProfile(bookmarkUrl) {
  fs.rmSync(PROFILE, { recursive: true, force: true });
  const def = path.join(PROFILE, 'Default');
  fs.mkdirSync(def, { recursive: true });
  const zoom = Math.log(ZOOM) / Math.log(1.2);   // Chrome stores zoom as a power of 1.2
  fs.writeFileSync(path.join(def, 'Preferences'), JSON.stringify({
    partition: { default_zoom_level: { x: zoom } },
    bookmark_bar: { show_on_all_tabs: true },
    browser: { has_seen_welcome_page: true },
  }));
  const node = (id, name, url) => ({ date_added: '13380000000000000', id: String(id), name, type: 'url', url });
  const folder = (id, name, children) => ({ children, date_added: '13380000000000000', date_modified: '0', id: String(id), name, type: 'folder' });
  fs.writeFileSync(path.join(def, 'Bookmarks'), JSON.stringify({
    roots: {
      bookmark_bar: folder(1, 'Bookmarks bar', [node(4, 'Citation Capture', bookmarkUrl)]),
      other: folder(2, 'Other bookmarks', []),
      synced: folder(3, 'Mobile bookmarks', []),
    },
    version: 1,
  }, null, 1));
}

// ---------- pages ----------

async function blocked(page, response) {
  const url = page.url();
  if (/google\.[a-z.]+\/sorry/.test(url)) return 'Google "unusual traffic" page';
  if (response && response.status() === 202) return `HTTP 202 bot check (${new URL(url).host})`;
  if (response && response.status() >= 400) return `HTTP ${response.status()}`;
  const text = (await page.evaluate(() => document.body ? document.body.innerText : '').catch(() => '')).slice(0, 4000);
  if (/unusual traffic|not a robot|captcha|verify you are human/i.test(text)) return 'CAPTCHA / robot check';
  if (await page.$('iframe[src*="recaptcha"], iframe[src*="challenges.cloudflare"]')) return 'CAPTCHA frame';
  if (text.trim().length < 40) return 'empty page (bot check?)';
  return null;
}

// --offline: the saved pages, served at addresses on the real hosts so the
// bookmarklet sees the same URLs as live.
const OFFLINE = {
  'A-tarasoff': ['https://scholar.google.com/scholar_case?case=offline-tarasoff', 'scholar-tarasoff.html'],
  'B-brown': ['https://scholar.google.com/scholar_case?case=offline-brown', 'scholar-brown.html'],
  'C-lotus': ['https://scholar.google.com/scholar_case?case=offline-lotus', 'scholar-lotus.html'],
  'D-miranda': [COURTLISTENER_MIRANDA, 'courtlistener-miranda.html'],
  'E-unsupported': ['https://scholar.google.com/', null],
};
async function serveOffline(ctx) {
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => {
    const u = route.request().url();
    const hit = Object.values(OFFLINE).find(([url]) => url === u);
    if (!hit) return route.fulfill({ status: 204, body: '' });   // nothing leaves this machine
    const body = hit[1] ? fs.readFileSync(path.join(ROOT, 'test', 'fixtures', hit[1]), 'utf8')
      : '<!doctype html><title>Google Scholar</title><body style="font:16px Arial;margin:80px"><h1>Google Scholar (offline stand-in)</h1><p>Home page, nothing searched.</p>';
    return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body });
  });
}

// Reaches the clip's page. Returns null or the reason it was blocked.
async function reach(page, clip) {
  if (OFFLINE_MODE) return blocked(page, await page.goto(OFFLINE[clip.clip][0], { waitUntil: 'load' }));
  if (clip.site === 'courtlistener') {
    return blocked(page, await page.goto(COURTLISTENER_MIRANDA, { waitUntil: 'load' }));
  }
  if (!clip.reach || !clip.reach.query) {   // the unsupported page: Scholar's home page
    return blocked(page, await page.goto('https://scholar.google.com/', { waitUntil: 'load' }));
  }
  const q = new URLSearchParams({ hl: 'en', as_sdt: '2006', q: clip.reach.query });   // 2006 = Case law
  const why = await blocked(page, await page.goto(`https://scholar.google.com/scholar?${q}`, { waitUntil: 'load' }));
  if (why) return why;
  // The result whose source line starts with the cite the script names.
  const mark = clip.reach.mark.replace(/\s+/g, ' ').trim();
  const href = await page.evaluate((mark) => {
    for (const r of document.querySelectorAll('.gs_r')) {
      const a = r.querySelector('.gs_rt a');
      const src = (r.querySelector('.gs_a') || {}).textContent || '';
      if (a && src.replace(/\s+/g, ' ').includes(mark)) return a.href;
    }
    return null;
  }, mark);
  if (!href) return `no result marked "${mark}" on the search page`;
  return blocked(page, await page.goto(href, { waitUntil: 'load' }));
}

// The pointer stand-in: a small dark dot with a light ring, eased between clicks.
async function addDot(page) {
  await page.evaluate(({ x, y }) => {
    const d = document.createElement('div');
    d.id = '__demo_dot';
    d.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;` +
      'background:#1E2226;border:2px solid #fff;box-shadow:0 0 0 1px #1E2226;z-index:2147483647;pointer-events:none;' +
      'transition:left .6s ease,top .6s ease,transform .15s';
    document.documentElement.appendChild(d);
  }, { x: W / ZOOM / 2, y: H / ZOOM / 2 });
}
async function moveDot(page, x, y, press = true) {
  await page.evaluate(({ x, y }) => { const d = document.getElementById('__demo_dot'); if (d) { d.style.left = x + 'px'; d.style.top = y + 'px'; } }, { x, y });
  await sleep(700);
  if (press) {
    await page.evaluate(() => { const d = document.getElementById('__demo_dot'); if (d) d.style.transform = 'scale(.7)'; });
    await sleep(150);
    await page.evaluate(() => { const d = document.getElementById('__demo_dot'); if (d) d.style.transform = ''; });
  }
}

// The box, read through the closed shadow root: { cite, msg, status, copy: {x,y} }.
async function readBox(cdp) {
  const { root } = await cdp.send('DOM.getDocument', { depth: -1, pierce: true });
  const out = { found: false };
  const text = (n) => (n.children || []).map((c) => (c.nodeType === 3 ? c.nodeValue : text(c))).join('');
  const walk = async (n, inBox) => {
    const attrs = {};
    for (let i = 0; i < (n.attributes || []).length; i += 2) attrs[n.attributes[i]] = n.attributes[i + 1];
    if (attrs.id === 'citation-capture-bookmarklet') { out.found = true; inBox = true; }
    if (inBox && attrs.class === 'cite') out.cite = text(n);
    if (inBox && attrs.class === 'msg') out.msg = text(n);
    if (inBox && attrs.class === 'status') out.status = text(n);
    if (inBox && attrs.class === 'copy') {
      const { model } = await cdp.send('DOM.getBoxModel', { backendNodeId: n.backendNodeId });
      const q = model.content;
      out.copy = { x: (q[0] + q[2] + q[4] + q[6]) / 4, y: (q[1] + q[3] + q[5] + q[7]) / 4 };
    }
    for (const c of [...(n.children || []), ...(n.shadowRoots || [])]) await walk(c, inBox);
  };
  await walk(root, false);
  return out;
}

// ---------- video ----------

function ffmpeg(argv) {
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...argv], { stdio: 'inherit' });
}
const enc = ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-r', '25', '-an'];

// ---------- one clip ----------

let OFFLINE_MODE = false;

async function recordClip(ctx, clip, code, out, log) {
  const res = { clip: clip.clip, expected: clip.expected, got: null, match: false, note: '' };
  const page = await ctx.newPage();
  const t0 = Date.now();
  let brief = null, tB0 = 0;
  if (clip.clip.startsWith('A-')) {   // the Brief tab must already be open as the second tab
    brief = await ctx.newPage();
    tB0 = Date.now();
    await brief.goto('file://' + path.join(ROOT, 'docs', 'demo', 'brief.html'));
    await page.bringToFront();
  }
  const why = await reach(page, clip).catch((e) => `couldn't load: ${e.message.split('\n')[0]}`);
  if (why) {
    res.note = `needs Owen: ${why}`;
    res.blocked = true;
    await page.screenshot({ path: path.join(out, `${clip.clip}-blocked.png`) }).catch(() => {});
    await finish(page, brief, out, clip.clip, null);
    return res;
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await addDot(page);
  await sleep(300);
  const tStart = Date.now();                        // the clip starts here
  await sleep(2000);
  await moveDot(page, 40, 2);                       // where the bookmark sits on the bar
  await page.evaluate(code);                        // the bookmarklet, exactly as built
  const cdp = await ctx.newCDPSession(page);
  const holdMs = (clip.clip.startsWith('A-') ? 6 : clip.hold) * 1000;
  await sleep(Math.min(1500, holdMs / 2));
  const box = await readBox(cdp);
  res.frameAt = (Date.now() - tStart) / 1000;
  await sleep(holdMs - Math.min(1500, holdMs / 2));
  res.got = box.found ? (box.cite ?? box.msg ?? '') : '(no box)';
  res.match = res.got === clip.expected;
  let tSwitch = null;
  if (brief) {
    if (!box.copy) { res.note = 'no Copy button'; }
    else {
      await moveDot(page, box.copy.x, box.copy.y, false);
      await page.mouse.click(box.copy.x, box.copy.y);
      res.copyAt = (Date.now() - tStart) / 1000;
      log(`${clip.clip}: Copy clicked at ${res.copyAt.toFixed(1)} s`);
      await sleep(1000);
      res.status = (await readBox(cdp)).status || '';
      tSwitch = Date.now();
      await brief.bringToFront();                    // Ctrl+Tab to the Brief tab
      await sleep(800);
      await brief.keyboard.press('Control+V');
      await sleep(3000);                             // "Hold 3 s"
      res.pasted = await brief.evaluate(() => document.getElementById('brief').innerText);
      res.pasteMatch = res.pasted.replace(/ /g, ' ') === 'As the court held in ' + clip.expected;
      if (!res.pasteMatch) res.note = `pasted text differs: ${JSON.stringify(res.pasted)}`;
    }
  }
  await sleep(3000);                                 // closing pause
  const tEnd = Date.now();
  await cdp.detach().catch(() => {});
  await finish(page, brief, out, clip.clip, { t0, tB0, tStart, tSwitch, tEnd, frameAt: res.frameAt });
  return res;
}

// Closes the pages, then cuts and joins their videos into <clip>.mp4.
async function finish(page, brief, out, name, t) {
  const v1 = page.video(), v2 = brief && brief.video();
  await page.close();
  if (brief) await brief.close();
  const p1 = v1 && await v1.path(), p2 = v2 && await v2.path();
  const mp4 = path.join(out, `${name}.mp4`);
  if (!t) {   // blocked: keep what there is, untrimmed
    if (p1) ffmpeg(['-i', p1, ...enc, mp4]);
    return;
  }
  const s = (ms) => (ms / 1000).toFixed(3);
  if (!p2 || !t.tSwitch) {
    ffmpeg(['-ss', s(t.tStart - t.t0), '-to', s(t.tEnd - t.t0), '-i', p1, ...enc, mp4]);
  } else {
    ffmpeg(['-ss', s(t.tStart - t.t0), '-to', s(t.tSwitch - t.t0), '-i', p1,
      '-ss', s(t.tSwitch - t.tB0), '-to', s(t.tEnd - t.tB0), '-i', p2,
      '-filter_complex', '[0:v]fps=25,setsar=1[a];[1:v]fps=25,setsar=1[b];[a][b]concat=n=2:v=1[v]', '-map', '[v]', ...enc, mp4]);
  }
  ffmpeg(['-ss', String(t.frameAt + 0.5), '-i', mp4, '-frames:v', '1', path.join(out, `${name}-frame.png`)]);
}

// ---------- main ----------

async function main() {
  const opt = args();
  const script = fs.readFileSync(path.join(ROOT, 'docs', 'demo', 'script.md'), 'utf8');
  const { url, code } = bookmarkletCode(fs.readFileSync(path.join(ROOT, 'docs', 'bookmarklet.html'), 'utf8'));
  let clips = readScript(script);
  if (opt.only) clips = clips.filter((c) => opt.only.includes(c.clip));
  if (opt.offline) { OFFLINE_MODE = true; if (!process.argv.includes('--out')) opt.out = path.join(opt.out, 'offline-test'); }
  fs.mkdirSync(opt.out, { recursive: true });
  const log = (s) => console.log(s);
  makeProfile(url);
  const ctx = await chromium.launchPersistentContext(PROFILE, {
    channel: 'chrome', headless: false,
    viewport: { width: W, height: H },
    args: [`--window-size=${W},${H + 140}`, '--disable-extensions', '--no-first-run', '--no-default-browser-check'],
    ignoreDefaultArgs: ['--enable-automation'],
    permissions: ['clipboard-read', 'clipboard-write'],
    recordVideo: { dir: path.join(opt.out, '.raw'), size: { width: W, height: H } },
  });
  if (opt.offline) await serveOffline(ctx);
  // The start tab stays open all run: Chrome closes a window with no tabs left.
  // Its video isn't used.
  const tries = { scholar: 0, courtlistener: 0 };
  const blockedSite = { scholar: false, courtlistener: false };
  for (const site of opt.blocked) { tries[site] = 1; blockedSite[site] = true; }
  const results = [];
  for (const clip of clips) {
    if (blockedSite[clip.site] && tries[clip.site] >= 2) {
      results.push({ clip: clip.clip, expected: clip.expected, got: null, match: false, blocked: true,
        note: `needs Owen: ${clip.site} blocked twice already; not loaded` });
      log(`${clip.clip}: skipped (${clip.site} blocked twice)`);
      continue;
    }
    tries[clip.site]++;
    log(`${clip.clip}: recording`);
    const r = await recordClip(ctx, clip, code, opt.out, log);
    if (r.blocked) blockedSite[clip.site] = true;
    results.push(r);
    log(`${clip.clip}: ${r.blocked ? r.note : r.match ? 'match' : 'MISMATCH'}`);
    if (!opt.offline) await sleep(clip.site === 'courtlistener' ? 10000 : 4000);   // gentle on the sites
  }
  await ctx.close();
  fs.rmSync(path.join(opt.out, '.raw'), { recursive: true, force: true });
  fs.writeFileSync(path.join(opt.out, 'results.json'), JSON.stringify(results, null, 1) + '\n');
  console.log('\nclip | expected | got | match');
  for (const r of results) console.log(`${r.clip} | ${r.expected} | ${r.got ?? '—'} | ${r.blocked ? 'needs Owen' : r.match ? 'yes' : 'NO'}${r.note ? ' (' + r.note + ')' : ''}`);
  return results.every((r) => r.match) ? 0 : 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().then((rc) => process.exit(rc), (e) => { console.error(e); process.exit(2); });
}
