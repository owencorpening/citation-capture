# Demo video: prerequisites

The checks from "Step 0: prerequisites" in [script.md](script.md), run on Owen's machine on 2026-12-02 on branch `demo-video`. That branch is `pilot-self-test` with bookmarklet PR #6 merged.

**Result: 7 PASS, 1 FAIL.** The one FAIL is the Chrome Demo profile, which cc wasn't allowed to inspect. Recording can start once Owen has done steps 1 and 2 below.

| # | Check | Result | Evidence |
| --- | --- | --- | --- |
| 1 | Branch, tests, build | PASS | `demo-video` (from `pilot-self-test` at 21f0a13, the merge of PR #6). `npm test`: 44 pass, 0 fail. `dist/bookmarklet.txt` is identical to a fresh `bookmarkletUrl()` build (31,950 characters). |
| 2 | Screen at least 1920 by 1080 | PASS | `xrandr`: 3840x2160 at 59.98 Hz. |
| 3 | Recorder | PASS, with a note | The session is **KDE Plasma 6.6.6 on Wayland**, not GNOME. GNOME Shell 50.1 is installed but isn't running, so its Print Screen recorder and its Ctrl+Shift+Alt+R shortcut don't apply. Use **Spectacle** (KDE's screenshot tool, which records a single window) or **OBS** (`/usr/bin/obs`). Both are installed. SimpleScreenRecorder is installed too, but it only records X11, so skip it on Wayland. |
| 4 | ffmpeg with libx264 and drawtext | PASS | ffmpeg 8.0.1. The `libx264` encoder and the `drawtext` filter are both listed. |
| 5 | Brand font | PASS | The brand kit lettering is Source Serif 4 and Inter (brand/notes.txt). Inter is installed (`/usr/share/fonts/opentype/inter/`), so captions use Inter Medium. Source Serif 4 isn't installed system-wide. The cards load it from `docs/demo/fonts/` (copied from oat-standards, SIL OFL), so no fallback is used. |
| 6 | Chrome demo profile | **FAIL (not checked)** | cc was denied reading Chrome's settings folder, and was told not to change profiles. Owen sets it up and checks it (steps 1 and 2). |
| 7 | Practice brief page | PASS | `docs/demo/brief.html`: a white page titled Brief, with one editable paragraph "As the court held in ". The cursor goes to the end on load and whenever the tab gets focus, so it's ready after Ctrl+Tab. Paste is plain text only. The column is 560 px wide so the pasted citation stays inside the square crop. |
| 8 | Title and end cards | PASS, end card pending | Made by `node tools/demo-cards.js` as `docs/demo/cards/{title,end}-{1920,1080}.png`. Since 2026-12-07 the end card shows the live install page's address, owensappliedthinking.com/tools/citation-capture, by default. |

## What Owen does

1. **Make the Demo profile in Chrome.** Click the profile picture at the top right, then Add, then "Continue without an account", and name it **Demo**. In that profile:
   - Turn on the bookmarks bar with Ctrl+Shift+B.
   - Delete any bookmarks Chrome added.
   - Open the puzzle-piece menu and make sure no extension is pinned or installed. In particular, don't load the unpacked Citation Capture extension.
2. **Put the bookmarklet on the bar.** In the Demo profile, press Ctrl+O, open `docs/bookmarklet.html` from the repo, and drag the Citation Capture button onto the bookmarks bar. It should be the only bookmark. Then tell cc, and cc marks check 6 PASS.
3. **Record with Spectacle or OBS, window only.** In Spectacle: pick Recording, choose Window, set the format to MP4, then click the Chrome window.
4. **Hold clip A longer.** In clip A-tarasoff, hold **6 s** after the first click, not 4. Shot 2 of both cuts is 8 s long and runs from the start of the clip to just before Copy: 2 s of stillness, the click, then the hold. With a 4 s hold, the Copy click and the tab switch would end up in shot 2.
5. **Record F-install last.** First remove the bookmarklet from the bar (right-click it, then Delete). Then open the install page and drag the button back.
6. **Save the clips** to `~/Videos/citation-capture-demo/` as A-tarasoff, B-brown, C-lotus, D-miranda, E-unsupported and F-install. Any extension works.
7. **Note when Copy is clicked** in A-tarasoff, in seconds from the start of the clip, and give cc that number. It's `A_COPY`, about 8 s with the 6 s hold. cc then runs `A_COPY=<seconds> tools/render-demo.sh` and checks the frames.
8. **Render the cards again** with `node tools/demo-cards.js` before the final render, so the end card has the install page's address (live since 2026-12-07).

cc didn't visit Google Scholar or CourtListener, didn't install system packages and didn't change any Chrome profile.
