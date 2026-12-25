# Changelog

What changed for people who use Sectionmark. New entries go under "Unreleased";
`bin/release` moves them to a version (README, "Releasing").

## Unreleased

- Unreported cases: the draft uses the docket number and full date, and the popup says what is missing. Bankruptcy courts are abbreviated. (#35)
- A full list of your saved captures: edit, delete with undo, copy, and filter by matter. At 500 captures, Save asks before it drops any. (#37)
- Select a passage before you open Sectionmark and it is saved with the case. On CourtListener opinions with page numbers, the page is filled in too. (#38)
- Look up a typed citation on CourtListener, with your own token. Off until you turn it on. (#39)
- Copy the short form of a citation for later cites (*Miranda*, 384 U.S. at 444.), from the popup or the full list. You can change the name first, and a missing page is left as a blank.
- Federal statutes: on Cornell LII's U.S. Code pages the title, section and section name are filled in, with a draft such as 42 U.S.C. § 1983. On any other page, choose Statute and type it. State codes and the C.F.R. aren't covered. The CSV gets a last column, Type.

## 0.2.0

- Renamed from Citation Capture to Sectionmark. (#24)
- Saves cases with matter and section, copies a Bluebook-style citation, and exports CSV. Supports CourtListener. (#28, #29)
