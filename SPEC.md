# Citation Capture v1 spec

Citation Capture v1 is a free Chrome extension (Manifest V3) that logs the case on the page you are reading, tagged with your current matter and section, to your browser or to a Google Sheet in your own Drive. There is no server.

## What v1 does

- **Capture:** the toolbar button or Alt+Shift+C reads case name, citation, court and date from the page and shows them in an editable confirm box.
- **Matter tagging:** the popup holds the current matter and section. They persist until you change them.
- **Log:** Save keeps the capture in the browser. If you have signed in with Google, it also appends a row to a "Citation Capture" sheet the extension created in your Drive.
- **No-Google mode:** Copy citation, the recent list and Export CSV all work without signing in.
- **No server:** data goes from the browser to your own sheet and never passes through the developer.

The old Apps Script and bookmarklet design is a possible later do-it-yourself option. It is not in v1.

## Sources

| Source | What is read automatically | What you type |
| --- | --- | --- |
| CourtListener | Case name, citation, court, date | Nothing, unless a field is wrong |
| Google Scholar | Case name, citation, court, year | Nothing, unless a field is wrong |
| Westlaw, Lexis, Fastcase | Case name (page title fallback), URL | Citation, court, date |
| Any other page | Page title as case name, URL | Citation, court, date |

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

## Turning on Google Sheets (Owen, later)

The Sheets code ships with a placeholder client ID, so the sign-in button stays hidden and captures stay in the browser and CSV. To turn it on:

1. In Google Cloud Console, make a project, turn on the Google Sheets API, and set up the OAuth consent screen with only the `drive.file` scope.
2. Make an OAuth client of type "Chrome Extension", using the extension's ID from `chrome://extensions`.
3. An unpacked extension's ID changes if the folder moves, so either keep the folder in one place or add the store's public `key` to `manifest.json` once the item exists in the Chrome Web Store dashboard.
4. Put the client ID (it is not a secret) in `manifest.json` under `oauth2.client_id`, reload the extension, and check the box under Definition of done.

Not checked yet: sign-in, sheet creation and appending have only been run against a fake Google in `test/sheets.test.js`, not the real one.
