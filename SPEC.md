# Sectionmark v1 spec

Sectionmark v1 is a free Chrome extension (Manifest V3) that logs the case on the page you are reading, tagged with your current matter and section, to your browser or to a Google Sheet in your own Drive. There is no server.

## What v1 does

- **Capture:** the toolbar button or Alt+Shift+C reads case name, citation, court and date from the page and shows them in an editable confirm box.
- **Matter tagging:** the popup holds the current matter and section. They persist until you change them.
- **Log:** Save keeps the capture in the browser (up to 500; the popup shows the latest 20). If Google Sheets is switched on and you have signed in, it also appends a row to a "Sectionmark" sheet the extension created in your Drive.
- **No-Google mode:** Copy citation, the recent list and Export CSV all work without signing in.
- **No server:** data goes from the browser to your own sheet and never passes through the developer.

The old Apps Script and bookmarklet design is a possible later do-it-yourself option. It is not in v1.

## Sources

| Source | What is read automatically | What you type | Checked on a live page |
| --- | --- | --- | --- |
| CourtListener | Case name, citation, court, date | Nothing, unless a field is wrong | Yes, two cases on Nov 29 and three on Dec 23, 2026 |
| Google Scholar | Case name, citation, court, year | Nothing, unless a field is wrong | No |
| Westlaw, Lexis, Fastcase | Case name (page title fallback), URL | Citation, court, date | No |
| Any other page | Page title as case name, URL | Citation, court, date | n/a |

A typed citation is tidied when you leave the box (`384 us 436` becomes `384 U.S. 436`).

## Columns (sheet and CSV)

| Column | Content |
| --- | --- |
| A | Timestamp |
| B | Case name |
| C | Citation |
| D | Court |
| E | Date decided |
| F | Matter / section |
| G | Source URL |
| H | Full Bluebook-style string |

The Bluebook-style string is `Case Name, Citation (Court Year).` with the court left out when the reporter already names it (U.S.). It is a draft the user checks.

## Permissions

- `activeTab`, `scripting`: read the page only when you click the button or press the shortcut.
- `storage`: keep the matter, section and recent captures in the browser.
- `identity`: Google sign-in, used only if you choose to save to a sheet.
- Google scope: `https://www.googleapis.com/auth/drive.file` only, so the extension can see only files it created.

No host permissions. Nothing is sent anywhere except your own Google Sheet, and only after you sign in.

## Definition of done

v1 is done when every line is checked by hand, not assumed.

- [ ] On 20 Google Scholar and 20 CourtListener case pages, at least 18 of each log the right case name, citation, court and year with no typing.
- [ ] On Westlaw, Lexis and Fastcase, the case name and URL are captured, and the citation can be typed in the confirm box before saving.
- [ ] Matter and section survive a browser restart and appear on every row.
- [ ] Rows land in a sheet in the user's Drive, and the extension can see only files it created.
- [ ] Copy, local list and CSV export work without signing in.
- [ ] The listing is live on the Chrome Web Store with a privacy page, support page and screenshots, and the README matches what ships.
- [ ] Two real users use it through a week of real research.
- [ ] No private repo names appear in the listing, README or site.

## Microsoft Edge package

`node tools/build-edge.js` builds the Edge Add-ons zip from `extension/`, without Google Sheets, the `identity` permission or the `oauth2` block: Edge doesn't support `chrome.identity.getAuthToken`. The listing, privacy answers and submission checklist are in `docs/store/edge/`.

## Turning on Google Sheets

The Sheets code ships with the placeholder client ID `YOUR_CLIENT_ID.apps.googleusercontent.com`, so the sign-in button stays hidden and captures stay in the browser and CSV. The setup steps are in the README under "Google Sheets". After setup, check the Sheets box under Definition of done by hand.

## Not checked yet

- Google Scholar, Westlaw, Lexis and Fastcase page readers, on real pages. Scholar sent the cloud test browser to a Google sign-in; the plan is to run `tools/selector-check.js` by hand on 5 Scholar case pages.
- Sign-in, sheet creation and appending against the real Google APIs. They have only run against a stand-in in `test/sheets.test.js`.
- That the Sheets API answers the popup's requests with no host permission in the manifest (it is expected to, since Google's APIs allow cross-origin calls with a sign-in token).
- The full extension, with the Sheets code, loaded in a real Chrome. The Edge package (`tools/build-edge.js`: the same code without Sheets) was run in Chrome for Testing 151 on Dec 23, 2026: reading, saving, copying, CSV export and restart all worked on three CourtListener cases.
- Anything in Microsoft Edge itself.
- The Alt+Shift+C shortcut. It registers, but simulated key presses didn't trigger it in that run.
- The icons in `extension/icons/` (the brand kit's section-sign tile, with hand-tuned 16 and 32 px files) have been checked in a rendered preview, `docs/store/icon-preview.png`, not yet in a real Chrome or Edge toolbar.
