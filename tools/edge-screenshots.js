// Takes the three Edge Add-ons screenshots again: node tools/edge-screenshots.js
//
// Loads the Edge package (tools/build-edge.js) in Playwright's Chromium with an
// empty profile, opens live CourtListener pages, clicks the real toolbar button
// and grabs the window at 1280 x 800, below the tab strip. Nothing is drawn or
// edited afterward. It all happens on a display of its own, so your screen,
// browser and profile aren't touched. If CourtListener can't be read, it stops
// and leaves the old pictures alone.
//
// Linux only. Needs kwin_wayland, Xwayland, ImageMagick (import), python3 with
// libXtst, and npx playwright install chromium.
// --out <folder> writes the pictures somewhere else, to look at them first.

'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, execFileSync } = require('child_process');
const { chromium } = require('playwright');
const { edgeFiles } = require('./build-edge.js');

const OUT = path.resolve(process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : path.join(__dirname, '..', 'docs', 'store', 'edge'));
const W = 1280, H = 800;
const EDGE = 2; // the window's own border, right and bottom, cropped off
const TABS = 41; // height of the tab strip above the toolbar, cropped off
const BUTTON = [W + EDGE - 150, TABS + 25]; // Sectionmark's button, pinned, at this window width
const SITE = 'https://www.courtlistener.com/opinion/';

// The three scenes in docs/store/edge/listing.md. `quote` is selected on the
// page before the popup opens, as a user would. `show` is the part of the popup
// to scroll to: it is taller than the 600 pixels a browser gives a popup.
const SCENES = [
  { file: 'screenshot-1-capture.png', page: '107252/miranda-v-arizona/', name: 'Miranda v. Arizona', show: 'top' },
  { file: 'screenshot-2-state-case.png', page: '9430659/state-v-grant/', name: 'State v. Grant', show: 'case', quote: 'Police do not have to provide additional warnings to a suspect beyond what Miranda requires.' },
  { file: 'screenshot-3-saved-list.png', page: '105221/brown-v-board-of-education/', name: 'Brown v. Board of Education', show: 'bottom', saveFirst: true },
];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(what, test, ms = 30000) {
  for (const end = Date.now() + ms; Date.now() < end; await wait(200)) {
    const v = await test();
    if (v) return v;
  }
  throw new Error('Gave up waiting for ' + what);
}

// An X display that nobody sees: Xwayland in one window, inside a virtual KWin.
async function startDisplay(tmp) {
  let n = 90;
  while (fs.existsSync(`/tmp/.X11-unix/X${n}`) || fs.existsSync(`/tmp/.X${n}-lock`)) n++;
  const env = { ...process.env, XDG_CONFIG_HOME: path.join(tmp, 'kwin'), QT_QPA_PLATFORM: 'offscreen' };
  delete env.DISPLAY;
  delete env.WAYLAND_DISPLAY;
  const kwin = spawn('dbus-run-session', ['kwin_wayland', '--virtual', '--width', String(W + 100), '--height', String(H + 200), '--no-lockscreen', '--socket', `sectionmark-${n}`,
    '--exit-with-session', `Xwayland :${n} -geometry ${W + EDGE}x${H + TABS + EDGE} -noreset`], { env, detached: true, stdio: 'ignore' });
  const stop = () => { try { process.kill(-kwin.pid, 'SIGTERM'); } catch (e) { /* already gone */ } };
  try { await until('the off-screen display', () => fs.existsSync(`/tmp/.X11-unix/X${n}`)); } catch (e) { stop(); throw e; }
  return { display: `:${n}`, stop };
}

// A real click, so the browser treats it as the user opening the extension.
function click(display, [x, y]) {
  execFileSync('python3', ['-I', '-c', `
import ctypes, sys, time
x11, xt = ctypes.CDLL('libX11.so.6'), ctypes.CDLL('libXtst.so.6')
x11.XOpenDisplay.restype = ctypes.c_void_p
d = ctypes.c_void_p(x11.XOpenDisplay(None))
xt.XTestFakeMotionEvent(d, -1, int(sys.argv[1]), int(sys.argv[2]), 0); x11.XFlush(d); time.sleep(.3)
for down in (1, 0): xt.XTestFakeButtonEvent(d, 1, down, 0); x11.XFlush(d); time.sleep(.1)
`, String(x), String(y)], { env: { ...process.env, DISPLAY: display } });
}

async function main() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sectionmark-shots-'));
  let screen, ctx;
  try {
    const ext = path.join(tmp, 'ext');
    for (const [name, data] of Object.entries(edgeFiles())) {
      fs.mkdirSync(path.dirname(path.join(ext, name)), { recursive: true });
      fs.writeFileSync(path.join(ext, name), data);
    }
    screen = await startDisplay(tmp);
    ctx = await chromium.launchPersistentContext(path.join(tmp, 'profile'), {
      headless: false, viewport: null, colorScheme: null,
      ignoreDefaultArgs: ['--enable-automation'], // its banner would cover the page
      env: { ...process.env, DISPLAY: screen.display, WAYLAND_DISPLAY: '' },
      args: ['--enable-features=OverlayScrollbar', '--disable-features=ReadAnythingOmniboxChip', `--disable-extensions-except=${ext}`, `--load-extension=${ext}`, '--ozone-platform=x11', '--window-position=0,0', `--window-size=${W + EDGE},${H + TABS + EDGE}`],
    });
    const page = ctx.pages()[0] || await ctx.newPage();
    await page.goto('chrome://extensions');
    const id = await page.evaluate(async () => {
      const { id } = (await chrome.developerPrivate.getExtensionsInfo()).find((e) => e.name === 'Sectionmark');
      await chrome.developerPrivate.updateExtensionConfiguration({ extensionId: id, pinnedToToolbar: true });
      return id;
    });
    // A tab of the extension's own, kept behind: the only thing that can reach into the open popup.
    const helper = await ctx.newPage();
    await helper.goto(`chrome-extension://${id}/popup.html`);
    await helper.fill('#matter', 'Smith v. Jones'); // a made-up matter
    await helper.fill('#section', 'Argument II.A');
    await helper.goto(`chrome-extension://${id}/list.html`);
    const inPopup = (fn, arg) => helper.evaluate(`(() => {
      const w = chrome.extension.getViews({ type: 'popup' })[0];
      return w ? (${fn})(w, w.document, ${JSON.stringify(arg ?? null)}) : null;
    })()`);
    await page.bringToFront();

    const shots = [];
    for (const s of SCENES) {
      await page.goto(SITE + s.page, { waitUntil: 'load', timeout: 60000 });
      await until(`"${s.name}" on the live page`, async () => (await page.locator('h1, h2').allTextContents().catch(() => [])).some((t) => t.includes(s.name))); // the site may load itself again first
      await wait(1500);
      // The site's own donation banner, closed the way a reader would.
      const banner = page.getByRole('button', { name: /close|dismiss/i }).first();
      if (await banner.isVisible().catch(() => false)) await banner.click();
      if (s.quote) {
        await page.evaluate((quote) => {
          for (const p of document.querySelectorAll('p')) {
            const nodes = [];
            for (let w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), t; (t = w.nextNode());) nodes.push(t);
            // Where each character of the paragraph is, white space squeezed as it shows on the page.
            const at = [];
            let text = '';
            for (const t of nodes) {
              [...t.data].forEach((c, k) => {
                if (/\s/.test(c) && text.endsWith(' ')) return;
                text += /\s/.test(c) ? ' ' : c;
                at.push([t, k]);
              });
            }
            const start = text.indexOf(quote);
            if (start < 0) continue;
            const [first, last] = [at[start], at[start + quote.length - 1]];
            getSelection().setBaseAndExtent(first[0], first[1], last[0], last[1] + 1);
            return;
          }
          throw new Error('The passage to quote is not on the page');
        }, s.quote);
      }
      click(screen.display, BUTTON);
      await until('the popup to read the page', () => inPopup((w, d, name) => d.getElementById('caseName')?.value.includes(name), s.name));
      const save = async () => {
        await inPopup((w, d) => d.getElementById('save').click() || true);
        await until('the case to be saved', () => inPopup((w, d) => d.getElementById('status').textContent === 'Saved.'));
      };
      if (s.saveFirst) await save();
      await inPopup((w, d, show) => {
        const label = d.getElementById('caseName').parentElement.getBoundingClientRect().top;
        w.scrollTo(0, { top: 0, case: label - 12, bottom: d.body.scrollHeight }[show]);
      }, s.show);
      await wait(700);
      const shot = path.join(tmp, s.file);
      execFileSync('import', ['-window', 'root', '-crop', `${W}x${H}+0+${TABS}`, '+repage', '-strip', `PNG24:${shot}`], { env: { ...process.env, DISPLAY: screen.display } });
      shots.push(shot);
      if (!s.saveFirst) await save();
      await inPopup((w) => w.close());
      await until('the popup to close', () => helper.evaluate(() => !chrome.extension.getViews({ type: 'popup' }).length));
    }
    fs.mkdirSync(OUT, { recursive: true });
    for (const shot of shots) { // all three, or none
      fs.copyFileSync(shot, path.join(OUT, path.basename(shot)));
      console.log(path.join(OUT, path.basename(shot)));
    }
  } finally {
    if (ctx) await ctx.close().catch(() => {});
    if (screen) screen.stop();
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 });
  }
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; });
