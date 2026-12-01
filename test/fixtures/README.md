# Test fixtures

These are small pages built by hand to match the structure seen on live pages, not saved copies of anyone's site.

- `courtlistener-miranda.html`, `courtlistener-grant.html`: built from CourtListener opinion pages as read on 2026-11-29 (case name in the page's h1, court in the h4 beside it, an li reading "Citations: ...", the date filed at the top of the same box).
- `scholar-miranda.html`: built from the title format and element ids in CLAUDE.md. **Not checked against a live Google Scholar page yet.**
- `scholar-brown.html`, `scholar-palsgraf.html`, `scholar-tarasoff.html`, `scholar-microsoft.html`, `scholar-lotus.html`: real Google Scholar case pages, saved by Owen on 2026-12-01 (each checked to be an opinion page, not an error or "unusual traffic" page). **`scholar-palsgraf.html` is not Palsgraf:** it's *Sinram v. Pennsylvania R. Co.*, 61 F.2d 767 (2d Cir. 1932), a case that cites Palsgraf. The tests expect what the page shows.
- `westlaw-case.html`: built from the CLAUDE.md selector. **Not checked against a live Westlaw page.**
- `lexis-case.html`, `fastcase-case.html`: built from the CLAUDE.md selectors. **Not checked against live Lexis or Fastcase/vLex pages.**
