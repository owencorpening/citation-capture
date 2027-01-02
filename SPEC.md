# Sectionmark v1 spec

Sectionmark v1 is a free Chrome extension (Manifest V3) that logs the case on the page you are reading, tagged with your current matter and section, to your browser or to a Google Sheet in your own Drive. There is no server.

## What v1 does

- **Capture:** the toolbar button or Alt+Shift+C reads case name, citation, court, date and docket number from the page and shows them in an editable confirm box.
- **Quote and page:** a passage selected before the popup opens fills an editable Quote box (`src/selection.js`). On CourtListener the page (pincite) comes from the last page number before the selection in the same opinion, never from the scroll position. `findPincite` in `src/format.js` fills it only when that numbering starts 0 to 10 pages into the cited citation and more than 50 pages from fitting any other listed one, the numbers never go down, and none is missing around the passage. Otherwise it is blank and the popup says why. Blank with the quote kept: footnotes, WL and LEXIS cites, other sites. Both blank: outside an opinion, or across two. A dissent or concurrence with its own heading is filled in and named. Changing the citation works the page out again unless the user typed it.
- **Federal statutes:** on Cornell LII's U.S. Code section pages the popup switches to Statute and reads the title, section and section name from the page's h1; on any page the user can choose Statute and type them. The draft is `42 U.S.C. § 1983.`, with "§§" for more than one section. The form and the year rule are Cornell LII's Basic Legal Citation, § 2-320 (law.cornell.edu/citation/2-300, read Dec 25, 2026): no date for a provision in force and not recently changed, so the year is only ever typed. Stored with `type: 'statute'`; a capture with no type is a case. Case-only boxes, Look up and the short form are hidden. Appendices: `5 U.S.C. app. § 4.`, typed or pasted; neither guide has a form, so it is the Bluebook's rule 12.3.1(g) as High Point University's guide gives it (guides.highpoint.edu/c.php?g=1490712&p=11127372, read Dec 27, 2026), and the popup says so. Out of scope: U.S.C.A. and U.S.C.S.
- **Federal regulations:** the same boxes, list and exports for the C.F.R., stored with `type: 'regulation'` and the statute's field names. LII's section pages (`29 CFR § 1604.11 - ...`) and part pages (`29 CFR Part 1604 - ...`) are read; a subpart or chapter page gives the title only. Drafts: `29 C.F.R. § 1604.11.`, `29 C.F.R. pt. 1604.` and `50 C.F.R. pts. 223, 226.` The form and the year rule are Basic Legal Citation, § 2-410 (law.cornell.edu/citation/2-400); "pt." and "pts." are from Cornell University Library's guide (guides.library.cornell.edu/citing_us_gov_docs/rulesRegulations), both read Dec 25, 2026. The year is only ever typed. A pasted citation's own code decides the type, in the case boxes too; a number that only looks like the other code is flagged, not changed. Title 26 gets a note that Treasury regulations are often cited as Treas. Reg. (Indigo Book, R20.2); that form isn't drafted. Appendices: `20 C.F.R. pt. 404, subpt. P, app. 1.` and `28 C.F.R. pt. 35, app. A, § 35.104.`, typed or pasted; neither guide has a form, so it is the Supreme Court's in 482 U.S. 137 and 527 U.S. 471 with a small "app." (Indigo Book, Table T13), read Dec 27, 2026, and the popup says so. LII's appendix pages are still not read. Out of scope: state regulations.
- **Federal Register:** typed or pasted on any page, never read from one. Stored with `type: 'fedreg'` and `regName`, `regVolume`, `regPage` (as typed, comma or not), `regKind` (blank or `proposed`), `regDate` and `regCfr`; drafted by `src/fedreg.js`. Forms: Basic Legal Citation, § 2-420, and the Indigo Book 2.0, R19.4 and the example after R19.5, both read Dec 27, 2026. They agree on name, volume, page and date. LII has no federal proposed rule, so that form is the Indigo Book's. A C.F.R. citation in `regCfr` gets "to be codified at"; other words stay. A volume that doesn't match the date's year is flagged. A paste that can't all be placed is left where it is. In the CSV: name, `85 Fed. Reg. 67,450` and date in the case's columns, Type "Federal Register". Out of scope: executive orders and proclamations, comments.
- **State statutes:** typed on any page, never read from one; no state site is contacted. The fifty states and the District of Columbia. Stored with `type: 'statelaw'` and `state`, `codeSubject` (a subject code, Maryland's article, a title in Delaware, Maine, Oklahoma, Pennsylvania, Rhode Island and Vermont, or a chapter in Illinois and Massachusetts), `codeSection`, `codePublisher`, `codeYear` and `sectionName`; drafted by `src/states.js`. Forty-three states and D.C. are in because Basic Legal Citation (Cornell LII, 2026, § 3-320) and the Indigo Book (2d ed., Table T3), both read Dec 25, 2026 (Dec 27 for the eighteen added then: Colorado, Indiana, Maryland, Missouri, North Carolina, Tennessee and Washington, then Alabama, Connecticut, D.C., Kentucky, Louisiana, Minnesota, Oklahoma, Oregon, South Carolina, Utah and Wisconsin; Jan 1, 2027 for the sixteen after them: Alaska, Hawaii, Iowa, Kansas, Maine, Mississippi, Montana, Nebraska, Nevada, New Hampshire, North Dakota, Rhode Island, South Dakota, Vermont, West Virginia and Wyoming), give its code the same name, apart from "Ann." and the publisher, which LII explains in § 2-335. For Arizona, Arkansas, Delaware, Idaho, Illinois, New Jersey and New Mexico the two differ, on "Ann.", the name or Illinois's "§". There the state's own law or court rule decides, read at its source Jan 2, 2027 and listed in `src/states.js`; the draft is always a form that one of the guides has, and the note in the popup says the guides differ. Louisiana's codes differ too (LII "§", Indigo "art."), so Louisiana is its Revised Statutes only. Nebraska is its Revised Statutes only, because its Uniform Commercial Code has section numbers of its own. For those added since Dec 27, the code's name was also checked on a site of the state's (or D.C.'s) legislature or courts (Hawaii: a state agency's), listed in `src/states.js`. The forms with no publisher for Maryland and Utah are LII's alone, Kentucky's only follows § 2-335 (both sources show a publisher), and two of Maryland's articles are left out because the Indigo Book has no abbreviation for them. Subject abbreviations are from the Indigo Book alone. Year and publisher are only ever typed; a publisher brings its edition's name (`Mich. Comp. Laws Serv.`). Two forms of their own: `N.Y. C.P.L.R. 3211` and `Tex. Code Crim. Proc. art. 38.22`. For the second, only the annotated form is in a source; "Ann." is dropped by the rule in § 2-335. An unknown subject is kept as typed, flagged, and the draft is incomplete. A whole citation pasted in the section, statute or case box fills the boxes. Courts' own short names (MCL, R.C., OCGA, RCW, KRS, ORS, La. R.S., 21 O.S.) are understood when pasted, and named in a note, but not drafted. Out of scope: state regulations, constitutions, court rules, session laws, unconsolidated and uncodified laws.
- **UK cases (OSCOLA):** typed on any page, never read from one. Stored with `type: 'ukcase'` and `caseName`, `neutralCitation`, `lawReport`, `ukCourt`, `ukDate`, `pinpoint`; drafted by `src/oscola.js`, which shares no rule with the US code. The source is OSCOLA, fifth edition, from the Oxford Law Faculty (https://www.law.ox.ac.uk/sites/default/files/2026-03/OSCOLA%205.pdf, read Dec 25, 2026). Neutral citation, then report; the court only when there is no neutral citation and the case isn't from before 1865; with neither citation, court and date. Name in italics in the popup, the list and rich copies; no full stop at the end, since the guide's closes the footnote (1.1). Year brackets are as typed, with a warning for some series. Neutral citations from before 2001 are left out of the draft, and the popup says so (2.1.3). Case-only boxes, Look up and the short form are hidden. Every UK case the guide cites is in `test/oscola.test.js` with its section. Out of scope: EU and Strasbourg cases, other countries, later citations with (n 1), tables of cases, abbreviating words in names.
- **UK legislation (OSCOLA):** typed on any page, never read from one; nothing contacts legislation.gov.uk. Stored with `type: 'uklaw'` and `lawTitle`, `lawYear`, `lawNumber`, `lawPart`, as typed for the part and tidied for the rest; drafted by `src/oscola.js` from sections 2.4 and 2.5 of the same guide. Title and year, then `, SI 2019/855` or any other number in brackets, then a comma and the part; nothing in italics. An Act needs no number; Regulations, Orders, Rules and Acts of Sederunt or Adjournal are incomplete without one. A bare part number gets the unit that fits the title (s, reg, art, r). Rules of court are title and part only (CPR 5.2(1)(b)). What looks odd is said, not changed. Every UK legislation example in the guide is in `test/oscola-legislation.test.js` with its section; bills pass because they are typed whole, and so does assimilated EU law, which has its own form under EU legislation. Section ranges keep every digit: the guide's rule for shortening ranges (1.3.2) has no legislation example. Out of scope: other countries, short names, tables of legislation.
- **EU legislation (OSCOLA):** typed or pasted on any page, never read from one; nothing contacts EUR-Lex. Stored with `type: 'eulaw'` and `euLawName`, `euOj`, `euLawPart`, `euShort`; drafted by `src/oscola.js` from sections 4.4.1 and 2.4.9 of the same guide, and 2.6.1 of the fourth edition for where a part goes. Name, Official Journal reference, then a comma and the part, then the short name in brackets; nothing in italics. The halves of a number are swapped only when the act's date, or else the Journal's year, says which one is the year: second in a regulation from before 2015, first otherwise, and "Decision No 1364/2006/EC" as printed. An act needs its number and Official Journal reference; an assimilated one needs neither the reference nor an SI. A recital is written out, since the guide has no form for it. The short form is the short name, or the kind of act and its number, with the part. Every example in those sections is in `test/oscola-eu-legislation.test.js`. Out of scope: Commission competition and merger decisions (4.4.3), other Commission documents, tables of legislation.
- **Australian cases:** typed on any page, never read from one. Cases with a neutral citation, a law report or both. Stored with `type: 'aucase'` and `caseName`, `auNeutral`, `auReport`, `auPin`, `auForm` (`''` for AGLC, which cites one of them, `'courts'` for the NSW Supreme Court and the Federal Court, which want both); drafted by `src/australia.js`. Sources and what isn't covered: `docs/evaluations/australia.md`.
- **Canadian cases:** typed on any page, never read from one; nothing contacts CanLII. Only cases with a neutral citation. Stored with `type: 'cacase'` and `caseName`, `caNeutral`, `caPara`, `caForm` (`''` for COAL, `'stops'` for the Ontario and Nova Scotia Courts of Appeal); drafted by `src/canada.js`. Sources, courts and what isn't covered: `docs/evaluations/canada.md`.
- **Matter tagging:** the popup holds the current matter and section. They persist until you change them.
- **Log:** Save keeps the capture in the browser (up to 500; the popup shows the latest 20). At 500, Save drops nothing until the user picks: export, drop the oldest, or don't save. If Google Sheets is switched on and you have signed in, it also appends a row to a "Sectionmark" sheet the extension created in your Drive.
- **Saved list:** `list.html`, linked from the popup, shows every capture, with Copy, Edit, Delete (with Undo) and a matter filter. Export CSV and Copy list there cover what the filter shows; "this matter" means the same text once spaces are tidied, and captures with no matter are their own group. Copy list puts rich text (case names in italics) and plain text on the clipboard, grouped by brief section in the order captured. An edit keeps the capture's id and date and never changes a sheet row; the page says so.
- **Two windows:** every change re-reads storage under a lock (`src/saved.js`). If another window changed the same field, the edit asks before replacing it.
- **Short form:** the popup and the full list can copy a short form for later cites, with a name the user can change. It is a draft, never guesses a page, isn't stored or exported, and gives a reason when there is none. The rules and their sources are in `extension/src/shortform.js` and the README. No *Id.*
- **No-Google mode:** Copy citation, the recent list and Export CSV all work without signing in.
- **No server:** data goes from the browser to your own sheet and never passes through the developer.

The old Apps Script and bookmarklet design is a possible later do-it-yourself option. It is not in v1.

## Sources

| Source | What is read automatically | What you type | Checked on a live page |
| --- | --- | --- | --- |
| CourtListener | Case name, citation, court, date, docket number | Nothing, unless a field is wrong | Yes, two cases on Nov 29 and three on Dec 23, 2026; the docket number no |
| Cornell LII, C.F.R. | Title, section or part, name | Subsections; a year if it needs one | Page and quote readers only, five pages on Dec 25, 2026 |
| Cornell LII, U.S. Code | Title, section, section name | Subsections; a year if it needs one | Page reader only, five pages on Dec 25, 2026 |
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
| D | Regional citation |
| E | Court |
| F | Date decided |
| G | Matter / section |
| H | Source URL |
| I | Full Bluebook-style string |
| J | Docket number |
| K | Quote |
| L | Pincite |
| M | Type (Case, Statute, Regulation, State statute, UK case (OSCOLA), UK legislation (OSCOLA), EU or Strasbourg case (OSCOLA), EU legislation (OSCOLA), Canadian case (COAL) or Australian case (AGLC)) |

A statute (federal or state) or regulation puts its section name in B and its citation in C, and leaves the case-only columns empty. A UK case puts its neutral citation and law report in C and its OSCOLA draft in I, and leaves D and J empty. UK legislation puts its title and year in B, its SI or other number in C, its draft in I and its part in L. EU legislation does the same, with its name in B and its Official Journal reference in C. An EU or Strasbourg case puts its number, ECLI and any report in C, its court (CJEU, GC or ECtHR) in E, a Strasbourg case's date in F and its OSCOLA draft in I. It is typed or pasted: no EU or Strasbourg site is read. A Canadian case puts its neutral citation in C, its draft in I and its paragraph in L. An Australian case does the same, with any law report in C too.

New columns go last, so a sheet already in use keeps its columns.

The Bluebook-style string is `Case Name, Citation (Court Year).` with the court left out when the reporter already names it (U.S.). An unreported case (no citation, or only a WL or LEXIS one) is `Case Name, No. X, YYYY WL N (Court Mon. D, YYYY).`; the popup calls it incomplete while the docket number, court or full date is missing. It is a draft the user checks.

## Permissions

- `activeTab`, `scripting`: read the page only when you click the button or press the shortcut.
- `storage`: keep the matter, section and recent captures in the browser.
- `identity`: Google sign-in, used only if you choose to save to a sheet.
- Google scope: `https://www.googleapis.com/auth/drive.file` only, so the extension can see only files it created.

- Optional: `https://www.courtlistener.com/*`, asked for only when the user turns on Look up, and given back when they turn it off.

No host permissions at install. Two things can send data, both off until the user turns them on: your own Google Sheet, after you sign in, and Look up, which sends one citation and the user's token to CourtListener on each click (`extension/src/lookup.js`; `test/lookup.test.js` checks the whole request).

## Definition of done

v1 is done when every line is ticked. A box is ticked only with proof (a test, a merged PR or a file), named beside it.

- [ ] On 20 Google Scholar and 20 CourtListener case pages, at least 18 of each log the right case name, citation, court and year with no typing.
  - Open: no Scholar page has been run live in the extension. On CourtListener, `pilot/results-api.md` passes 20 of 20 but tests only the formatting half; reading live pages is confirmed on 3 cases.
- [ ] On Westlaw, Lexis and Fastcase, the case name and URL are captured, and the citation can be typed in the confirm box before saving.
  - Open: only hand-built pages in `test/scrapers.test.js`; never run on the live sites.
- [x] Matter and section survive a browser restart and appear on every row.
  - Proof: `test/popup-browser.test.js` closes and reopens a real Chromium, then checks both boxes, the list and every CSV row, for `extension/` and the Edge package.
- [ ] Rows land in a sheet in the user's Drive, and the extension can see only files it created.
  - Open: the client ID is a placeholder, so this has only run against a stand-in (`test/sheets.test.js`).
- [x] Copy, local list and CSV export work without signing in.
  - Proof: `test/popup-browser.test.js`, same run, with no Google account.
- [ ] The listing is live on the Chrome Web Store with a privacy page, support page and screenshots, and the README matches what ships.
  - Open: not submitted, and there is no Chrome Web Store listing.
- [ ] Two real users use it through a week of real research.
  - Open: no record of it.
- [x] No private repo names appear in the listing, README or site.
  - Proof: on Dec 23, 2026, the owner's 21 private repo names were searched for, ignoring case, in `docs/store/edge/listing.md`, `README.md`, `docs/bookmarklet.html` and the live page at owensappliedthinking.com/tools/sectionmark/: no matches. Check again when a Chrome Web Store listing is written.

## Microsoft Edge package

`node tools/build-edge.js` builds the Edge Add-ons zip from `extension/`, without Google Sheets, the `identity` permission or the `oauth2` block: Edge doesn't support `chrome.identity.getAuthToken`. The listing, privacy answers and submission checklist are in `docs/store/edge/`.

## Turning on Google Sheets

The Sheets code ships with the placeholder client ID `YOUR_CLIENT_ID.apps.googleusercontent.com`, so the sign-in button stays hidden and captures stay in the browser and CSV. The setup steps are in the README under "Google Sheets". After setup, check the Sheets box under Definition of done by hand.

## Checked on live pages

On Dec 25, 2026, the Edge package ran in Chromium on 17 live CourtListener opinions, 12 with page numbers and 5 without. The tables are on issues #32 and #36.

- **Quote and page:** no wrong page in 32 selections, which included passages across a page number, dissents, concurrences and footnotes. The page stayed blank in *Tarasoff* and *Lucy v. Zehmer* (the numbers are another reporter's) and in *New York Times v. Sullivan*, where CourtListener numbers one page "0", so the numbers go down.
- **Docket number:** read on all 17, five of them with no citation yet. That turned up drafts saying "None known" for the citation, now fixed.

## Accessibility

Checked on Dec 27, 2026 in Chromium, on the popup (all seven types of source) and the full list. Proof: the last five tests in `test/popup-browser.test.js`.

- **Keyboard:** Tab reaches every box and button that shows, and each has an outline at least 3:1 against what is around it. The arrow keys choose the type. Copy, Save, the short form, edit, delete and undo work with no mouse. When a button or box goes away while the keyboard is on it, the keyboard moves to the next useful one. After a delete that is the next capture's Edit, so a second press of Enter doesn't delete that one too.
- **Names:** the browser gives a screen reader a name for everything the keyboard reaches. A warning is part of the description of the box it is about.
- **Announcements:** Copied and Saved are put in the status line once for each press. A warning is announced when it changes, not on each key.
- **Contrast:** all text, and the hints in empty boxes, is at least 4.5:1.
- axe-core 4.14.1, run once by hand, found one thing: it asks for a Tab stop on every quote that scrolls. Chromium gives it one by itself, which the tests check.

Not checked: any screen reader (none was used), Firefox and Edge, 200% zoom, Windows high contrast, and the Google sign-in window. The boxes' own borders are pale, about 1.5:1; WCAG asks for 3:1 where the border is what shows the box.

## Not checked yet

- State statutes, by anyone who practises in a state or D.C. The forms are from two citation guides, and for seven states a law or court rule picks between them. None is from a lawyer. The subject abbreviations for California and New York are from the Indigo Book alone; those legislatures' sites refused an automated visit. Maryland's are too, though the names of its articles matched its legislature's on Dec 27, 2026. Texas's list of codes matched its legislature's on Dec 25, 2026. A citation with the section first (`§ 565.020, RSMo 2016`), as Alabama, Colorado, Florida and Missouri courts write it, isn't understood when pasted.
- The full extension on a live Cornell LII page. The page and quote readers were run on five live U.S. Code pages and five live C.F.R. pages; the popup has run only on pages written by hand (`test/fixtures/lii-*.html`).
- Look up against the real CourtListener, and the browser's own permission question. The tests use stand-ins for both.
- Google Scholar, Westlaw, Lexis and Fastcase page readers, on real pages. Scholar sent the cloud test browser to a Google sign-in; the plan is to run `tools/selector-check.js` by hand on 5 Scholar case pages.
- Sign-in, sheet creation and appending against the real Google APIs. They have only run against a stand-in in `test/sheets.test.js`.
- That the Sheets API answers the popup's requests with no host permission in the manifest (it is expected to, since Google's APIs allow cross-origin calls with a sign-in token).
- The full extension, with the Sheets code, on a live case page. Its popup runs in Chromium in `test/popup-browser.test.js`, with the case typed in. The Edge package (`tools/build-edge.js`: the same code without Sheets) was run in Chrome for Testing 151 on Dec 23, 2026: reading, saving, copying, CSV export and restart all worked on three CourtListener cases.
- Copy list pasted into Word or Google Docs. `test/popup-browser.test.js` checks the clipboard's HTML and plain text only.
- Anything in Microsoft Edge itself.
- The Alt+Shift+C shortcut. It registers, but simulated key presses didn't trigger it in that run.
- The icons in `extension/icons/` (the brand kit's section-sign tile, with hand-tuned 16 and 32 px files) have been checked in a rendered preview, `docs/store/icon-preview.png`, not yet in a real Chrome or Edge toolbar.
