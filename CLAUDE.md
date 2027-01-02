# CLAUDE.md — citation-capture

## Status
- **State:** In Progress
- **Next action:** Owen loads `extension/` unpacked in Chrome (README, "Install") and tries it on a CourtListener case; then runs `tools/selector-check.js` on 5 Google Scholar case pages and sends back the tables.
- **Last updated:** 2026-11-29

## What this is

A legal citation logger. v1 is a Chrome Manifest V3 extension in `extension/`: one click on a case page reads case name, citation, court and date, shows them in an editable confirm box, tags them with the current matter and section, and saves to the browser, a CSV export, or a Google Sheet in the user's own Drive. There is no server. **SPEC.md is the source of truth for v1** (scope, permissions, definition of done).

The earlier design (bookmarklet → per-user Apps Script web app → Google Sheet, with `setmatter` and a local title server on port 9876, adapted from `~/dev/image-capture`) is replaced for v1. It may come back later as a do-it-yourself option.

## Layout

- `extension/` — the extension (no build step; load unpacked from this folder)
  - `manifest.json`
  - `src/scrapers.js` — page readers per source; plain functions, also loaded by the tests
  - `src/oscola.js` — UK and EU legislation, and UK, EU and Strasbourg cases, in OSCOLA style; no US rule applies there
  - `src/canada.js` — Canadian cases with a neutral citation, in two forms; sources in `docs/evaluations/canada.md`
  - `src/australia.js` — Australian cases with a neutral citation or law report, in two forms; sources in `docs/evaluations/australia.md`
  - `src/states.js` — state statutes (forty-three states and D.C.): the forms, the subject codes and their sources, pasted citations
  - `src/fedreg.js` — Federal Register rules and notices: the form, its sources, pasted citations
  - `src/format.js` — reporter cleanup, court abbreviations, the Bluebook-style string (cases, federal statutes and regulations), CSV
  - `src/shortform.js` — the short form of a citation, and the box that shows it in the popup and list
  - `src/sheets.js` — Google sign-in (`chrome.identity`, `drive.file` scope only) and sheet create/append
  - `src/lookup.js` — optional CourtListener lookup (off by default; the only code that contacts it)
  - `src/notes.js` — messages, warnings tied to their boxes, and where the keyboard goes, for both pages
  - `src/saved.js` — the saved list in `chrome.storage.local` (all changes go through `change()`, which locks), matter grouping, CSV download, clipboard text
  - `popup.html`, `popup.js`, `popup.css` — the UI
  - `list.html`, `list.js` — the full list page: copy, edit, delete, filter
  - `icons/` — `icon.svg` (brand-kit tile, 48 px and up), `icon-small.svg` (32 px), `icon-16.svg` (pixel-drawn 16 px); PNGs rebuilt by `python3 tools/render-icons.py`
- `test/` (repo root, kept out of `extension/` so `node_modules` never ships) — `node --test` with jsdom; fixtures are hand-built from page structure, not saved pages
- `docs/store/` — store-only assets (Edge Add-ons logo 300x300, icon preview sheet); kept out of `extension/`
  - `edge/` — Edge Add-ons submission: listing, privacy answers, checklist, screenshots (retake with `node tools/edge-screenshots.js`), and the zip built by `node tools/build-edge.js` (no Sheets: Edge lacks `identity.getAuthToken`); `bin/release` rebuilds it, so leave it alone in a feature change
- `docs/firefox.md` — the Firefox package (`tools/build-firefox.js`, the Edge files with two changes), what was tried and Owen's steps to submit it
- `CHANGELOG.md` — every change a user sees gets a line under "Unreleased"; `bin/release` (README, "Releasing") moves them to a version
- `PRIVACY.md` — the store privacy policy; keep it true to the code
- `tools/selector-check.js` — read-only console snippet for checking selectors on a live page
- `pilot/live-check.md`, `pilot/live-cases.json`, `tools/live-check.js` — the live check of Google Scholar and Justia (#30): 20 cases Owen opens and saves by hand, and the script that scores his CSV export. Nothing here may visit either site
- `docs/pitch.html` — swipeable pitch deck; keep its claims in step with the README
- `brand/` — README banners from the brand kit (see `brand/license.txt`)

## Commands

```bash
npm install && npm test   # from the repo root; popup-browser.test.js needs `npx playwright install chromium`, else it is skipped (in CI it fails)
```

## Source notes

| Source | How it is read | Verified on a live page |
| --- | --- | --- |
| CourtListener | first `h1` = case name; first `h4` beside it = court; `li` starting "Citations:"; first date in the header | Yes, 2026-11-29 and 2026-12-23 (Miranda v. Arizona; State v. Grant; Brown v. Board, December only) |
| Cornell LII, C.F.R. | `h1#page_title` = "29 CFR § 1604.11 - Sexual harassment." or "29 CFR Part 1604 - ..."; no year is read; a footnote number is `span.su` + `span.ftref` | Yes, 2026-12-25 (page and quote readers only: 29 § 1604.11, 17 § 240.10b-5, 41 § 60-1.4, 29 pt. 1604, a subpart page) |
| Cornell LII, U.S. Code | `h1#page_title` = "42 U.S. Code § 1983 - Civil action ..."; no year is read | Yes, 2026-12-25 (page reader only: 42 §§ 1983, 1984, 2000e-2; 28 § 1346; a chapter page) |
| Google Scholar | `#gsl_case_name`, `#gsl_reference`, then `document.title` ("Case, cite - Court Year - Google Scholar") | No: Scholar sent the cloud browser to a Google sign-in |
| Westlaw / Lexis / Fastcase | case name from `.co_headtext` / `.titletext` / `.case-name`, else `document.title`; citation typed by the user | No |

Docs rule: README, SPEC.md and `docs/pitch.html` claim only what has been checked; anything unchecked is labeled "not yet" or listed under SPEC.md's "Not checked yet".

The OAuth client ID in `manifest.json` is a placeholder. Owen creates the Google Cloud project and client himself; never paste keys or secrets into chat or commits.

## Target users

- Law students (moot court, clinics, law review)
- Law clerks (federal and state)
- Solo and small-firm attorneys
- Associates at litigation firms (later; firm IT and Google-account policies get in the way)

## Pitch contacts

- Owen's friend (recent law grad, daily citation work pain)
- Owen's brother (senior attorney, Bates ~'83, signs the checks)

## Key selling points

- Zero cost, zero vendor, data stays private
- A few minutes to install
- "Bluebook-style", never "Bluebook" in the product name (trademark of the Harvard Law Review Association)
- The ROI numbers in the README are an illustration, not data; keep them out of the store listing
