# Sectionmark demo video plan

Shot-by-shot script for two cuts from one recording session. Every expected citation below is the exact string the bookmarklet's own tests require on the bookmarklet branch (commit 2d8f536). If the box shows anything else, stop: that is a bug, not a take.

- **Cut 1, LinkedIn:** 30 seconds, 1920 by 1080 plus a 1080 by 1080 square, captions burned in because LinkedIn plays muted.
- **Cut 2, install page:** 65 seconds, 1920 by 1080, same footage plus the install step.
- **Honest claims only:** Google Scholar and CourtListener. No Westlaw, Lexis, Fastcase or Google Sheets anywhere in the video.

## Step 0: prerequisites (cc checks these first)

cc runs every check on your machine and writes the results to docs/demo/prereqs.md. Recording starts only when every line says PASS.

1. **Branch:** \~/dev/citation-capture is on bookmarklet (or pilot-self-test with PR #6 merged), npm test passes, and dist/bookmarklet.txt matches a fresh build.
2. **Screen:** the display is at least 1920 by 1080.
3. **Recorder:** GNOME's version is printed, and its Print Screen recorder or OBS is installed. The older shortcut Ctrl+Shift+Alt+R is not used, because it can stop by itself after 30 seconds.
4. **ffmpeg:** installed, with libx264 and the drawtext filter (needed for captions).
5. **Font:** the brand font from the Sectionmark brand kit is installed, or cc names the fallback it will use.
6. **Chrome demo profile:** a separate Chrome profile named Demo, with no other bookmarks, no extensions showing, the bookmarks bar on, and the Sectionmark bookmarklet as the only bookmark. The unpacked extension is not loaded in this profile, so the red extension icon can't appear in shot.
7. **Practice brief page:** docs/demo/brief.html exists: a plain white page titled Brief, with an editable paragraph reading "As the court held in " and the cursor ready at the end. This replaces a Google Doc, so no account picture or name shows.
8. **Cards:** cc has rendered the title and end cards as PNGs (see Cut 1, shots 1 and 6) and shown you screenshots.

## Before each clip (not filmed)

1. In the Demo profile, open the page for the clip, set zoom to 125 percent with Ctrl and plus, and scroll to the top.
2. Put the mouse in the middle of the page and leave it still.
3. Start the recorder on the Chrome window only, wait 2 seconds, do the actions, wait 3 seconds, stop.
4. Rename the file at once to the clip name below, in \~/Videos/citation-capture-demo/.

How to reach each page:

- **Tarasoff:** scholar.google.com, pick Case law under the search box, search **Tarasoff v. Regents of University of California 17 Cal.3d 425**, open the result marked 17 Cal. 3d 425, Supreme Court of California, 1976.
- **Brown:** same steps, search **Brown v. Board of Education 347 U.S. 483**, open the result marked 347 US 483, Supreme Court, 1954.
- **Lotus:** same steps, search **Lotus v. Borland 49 F.3d 807**, open the result marked 49 F. 3d 807, Court of Appeals, 1st Circuit, 1995.
- **Miranda:** courtlistener.com, search **Miranda v. Arizona**, open the opinion marked 384 U.S. 436, Supreme Court, 1966.
- **Unsupported page:** scholar.google.com home page, nothing searched.
- **Install page:** docs/bookmarklet.html from your repo (Ctrl+O), in a Demo profile window where the bookmarklet has first been removed from the bar.

## Clips to record

| Clip | Page | Actions, in order | Box must show exactly |
| --- | --- | --- | --- |
| A-tarasoff | Tarasoff on Scholar | Click the Sectionmark bookmark. Hold 4 s. Click Copy. Press Ctrl+Tab to the Brief tab. Press Ctrl+V. Hold 3 s. | Tarasoff v. Regents of Univ. of Cal., 551 P.2d 334 (Cal. 1976). |
| B-brown | Brown on Scholar | Click the bookmark. Hold 4 s. | Brown v. Bd. of Educ., 347 U.S. 483 (1954). |
| C-lotus | Lotus on Scholar | Click the bookmark. Hold 4 s. | Lotus Dev. Corp. v. Borland Int'l, Inc., 49 F.3d 807 (1st Cir. 1995). |
| D-miranda | Miranda on CourtListener | Click the bookmark. Hold 4 s. | Miranda v. Arizona, 384 U.S. 436 (1966). |
| E-unsupported | Scholar home page | Click the bookmark. Hold 3 s. | Works on Google Scholar and CourtListener case pages. |
| F-install | Install page | Drag the Sectionmark button up to the bookmarks bar slowly. Hold 2 s. | The bookmark appears on the bar. |

For clip A the Brief tab must already be open as the second tab in that window.

If a click does nothing, or the text differs, stop and send the channel the clip name and a screenshot. Nothing goes out until every clip matches.

## Cut 1: LinkedIn, 30 seconds

| # | Time | Source | On screen | Caption |
| --- | --- | --- | --- | --- |
| 1 | 0:00 to 0:03 | Title card | Cite a case in one click. Below it: Sectionmark, An OAT tool | none |
| 2 | 0:03 to 0:07.2 | A-tarasoff, the click to just before Copy | The box with the Tarasoff citation | Bluebook-correct: regional reporter, standard abbreviations. |
| 3 | 0:07.2 to 0:12.7 | A-tarasoff, the Copy click (1.5 s), then cut to the Brief tab for the paste (4 s) | The citation lands in the brief | Copy. Paste. Done. |
| 4 | 0:12.7 to 0:19.6 | B-brown | The box with the Brown citation | Any case on Google Scholar. |
| 5 | 0:19.6 to 0:26 | D-miranda | The box with the Miranda citation | And on CourtListener. |
| 6 | 0:26 to 0:30 | End card | Free. Nothing to install from a store. Sends nothing anywhere. Below it: the install page address | none |

The square version crops each clip to the top-right of the page, where the box opens, so the citation stays readable on a phone. The paste is shown at the page's full height, letterboxed, so the whole pasted line fits. The wide version shows the page and the bookmarks bar, never the tabs or the address bar.

Timings fit the 2026-12-07 recordings, where the click comes about 6 s in and Copy about 3 s after it; the in-points are in tools/render-demo.sh.

## Cut 2: install page, 65 seconds

| # | Time | Source | Caption |
| --- | --- | --- | --- |
| 1 | 0:00 to 0:03 | Title card | none |
| 2 | 0:03 to 0:13 | F-install | 1. Drag it to your bookmarks bar. |
| 3 | 0:13 to 0:17.2 | A-tarasoff, the click to just before Copy | 2. Open a case. 3. Click it. |
| 4 | 0:17.2 to 0:24.2 | A-tarasoff, the Copy click (1.5 s), then cut to the Brief tab for the paste (5.5 s) | Copy it into your brief. |
| 5 | 0:24.2 to 0:31.2 | C-lotus | Federal circuits too. |
| 6 | 0:31.2 to 0:39 | B-brown | And the Supreme Court. |
| 7 | 0:39 to 0:46 | D-miranda | Works on CourtListener. |
| 8 | 0:46 to 0:53 | E-unsupported | It tells you when a page isn't supported. |
| 9 | 0:53 to 1:05 | End card | none |

Timings fit the 2026-12-07 recordings, as in Cut 1.

Cut 2 plays in a 600 px player on the install page, so its box and brief shots are zoomed in: a 1920 by 1080 crop of the 4K recording at the page's top right (the box twice its size in the wide view), and the same around the pasted line. F's drag and the click on the bookmark, the first 1.9 s of shot 3, stay wide so the bookmarks bar shows.

## Cards and captions

- **Colors:** the brand palette in docs/bookmarklet.html: background #6E2A35, text #F4F1EA, accent #D9A93A.
- **Title card:** "Cite a case in one click." in the cream text, large; "Sectionmark · An OAT tool" under it in the accent color.
- **End card:** "Free. Nothing to install from a store. Sends nothing anywhere." and the install page address. That address does not exist yet, so the final render waits until the page is live on your site.
- **Captions:** bottom centre, cream text on a 70 percent dark band, at least 48 px tall at 1920 by 1080, on screen for the whole shot.

## Editing (cc)

cc writes tools/render-demo.sh: it reads the six clips by name, cuts each to the times above, adds the cards and captions with ffmpeg, and writes dist/demo/linkedin-1920.mp4, dist/demo/linkedin-square.mp4 and dist/demo/install-page.mp4. It then pulls one frame per shot and checks each one by eye before reporting. The videos are not committed to git; only the script and cards are.

## cc prompt

Paste this into cc in \~/dev/citation-capture:

```
Read docs/demo/script.md (I'll paste the script there first, from my Claude Doc). Then:
1. Run every check under "Step 0: prerequisites" on this machine and write docs/demo/prereqs.md with PASS or FAIL and the evidence for each. Fix what you safely can (create docs/demo/brief.html, render the title and end cards as PNGs in the brand colors). Don't install system packages, don't change my Chrome profiles, and don't visit Google Scholar or CourtListener: list what I must do myself as numbered plain steps.
2. Write tools/render-demo.sh exactly to the Cut 1 and Cut 2 tables, reading clips from ~/Videos/citation-capture-demo/ by name. Test it on dummy clips you make with ffmpeg (a colored background with the clip name), take frame screenshots yourself and check the caption timing and readability.
3. Commit on a branch demo-video, push, open a PR, don't merge. Report the prereq results and the frame screenshot paths.
```

## Still open

- **Install page address:** done. The page is live at owensappliedthinking.com/tools/sectionmark (since 2026-12-11; the old /tools/citation-capture address redirects), and `node tools/demo-cards.js` puts that address on the end card.
- **Icons:** the cards leave the icon off. Real icons arrived after Cut 1 and Cut 2 were rendered (`extension/icons/`); a later card render can add them.
- **Live check:** the clips are also the first test of the bookmarklet on the real sites. A blocked site changes the script.
