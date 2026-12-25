# Test fixtures

These are small pages built by hand to match the structure seen on live pages, not saved copies of anyone's site.

- `courtlistener-miranda.html`, `courtlistener-grant.html`: built from CourtListener opinion pages as read on 2026-11-29 (case name in the page's h1, court in the h4 beside it, an li reading "Citations: ...", the date filed at the top of the same box).
- `scholar-miranda.html`: built from the title format and element ids in CLAUDE.md. **Not checked against a live Google Scholar page yet.**
- `scholar-brown.html`, `scholar-sinram.html`, `scholar-tarasoff.html`, `scholar-microsoft.html`, `scholar-lotus.html`, `scholar-inman.html`: real Google Scholar case pages, saved by Owen on 2026-12-01 (each checked to be an opinion page, not an error or "unusual traffic" page). `scholar-sinram.html` (*Sinram v. Pennsylvania R. Co.*, 2d Cir. 1932) was first saved as `scholar-palsgraf.html` by mistake; `scholar-inman.html` (*Inman v. Binghamton Hous. Auth.*, N.Y. 1957) is the New York Court of Appeals case in its place.
- `westlaw-case.html`: built from the CLAUDE.md selector. **Not checked against a live Westlaw page.**
- `lexis-case.html`, `fastcase-case.html`: built from the CLAUDE.md selectors. **Not checked against live Lexis or Fastcase/vLex pages.**
- `courtlistener-unreported.html`: the same CourtListener structure with an invented unreported case. Live pages say "Citations: None known" where this one has no such line; see `courtlistener-recent.html`.
- `courtlistener-recent.html`: written by hand to match five CourtListener opinions from December 2026, as read on 2026-12-25: "Citations: None known", a docket number with words in front, and a judge's name run together with "concurs". The case is made up.
- `courtlistener-pages.html`: an invented case with page numbers, a footnote and a dissent. **Written by hand, not saved from a live page**, from CourtListener's public source as read on 2026-12-24: `cl/opinion_page/templates/includes/opinion_tabs_content.html` (how opinions are laid out) and `cl/assets/static-global/js/opinions.js` (what its script turns page numbers and footnotes into).
- `courtlistener-courts.json`: federal trial court names from CourtListener's published court list; source, commit and date are in the file.
- `lii-cfr-section.html`, `lii-cfr-subpart.html`: written by hand to match Cornell LII's C.F.R. pages as read on 2026-12-25. The text is made up.
- `lii-section.html`, `lii-omitted.html`, `lii-chapter.html`: written by hand to match Cornell LII's U.S. Code pages as read on 2026-12-25 (the h1 with id `page_title`, and the page title). The text is cut down to a line.
