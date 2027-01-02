# Australia: can the style be done from free sources?

**Yes, and cases are built** (`extension/src/australia.js`): reported cases and those with a medium neutral citation. Everything below was read on January 2, 2027.

## The guide

| Question | Answer | Where |
|---|---|---|
| Is it free to read? | Yes. The Australian Guide to Legal Citation (AGLC) is a free PDF on its publisher's site. | [The publisher's page](https://law.unimelb.edu.au/mulr/aglc/about), [the PDF](https://law.unimelb.edu.au/__data/assets/pdf_file/0005/3181325/AGLC4-with-Bookmarks-1.pdf); [Monash University](https://guides.lib.monash.edu/aglc4) says it can be viewed and downloaded there |
| Which edition is current? | The fourth, November 2018. The two journals behind it have begun to consult on a fifth; no date was found. | [The publisher's page on a fifth edition](https://law.unimelb.edu.au/mulr/aglc/aglc-5) |
| May anyone type a citation in its form? | No rule against it was found, and it's what the guide is for. Universities print its forms with their own examples. **The publisher's own terms weren't read.** | The guides below |

**The publisher's site refused an automated visit,** and it wasn't worked around. What is said about its pages comes from a search engine's copy of them and from the universities that link to them. The case rules come from the universities' guides, which opened. Nothing in Sectionmark is copied from AGLC: the code is its own, and the names and citations in the tests are facts that courts and libraries print.

## Sources for the rules

| Source | What it settles |
|---|---|
| [Southern Cross University](https://libguides.scu.edu.au/aglc/cases) | The fullest, with AGLC's rule numbers: names (2.1.1, 2.1.4), reports (2.2), neutral citations (2.3.1), *v* or *&* (2.1.11) |
| [Monash University](https://guides.lib.monash.edu/aglc4/cases) | One citation only, never two side by side; paragraphs in square brackets |
| [Swinburne University](https://www.swinburne.edu.au/downloads/australian-guide-to-legal-citation-4th-edition-aglc4-quick-guide-482021.pdf) | Round or square brackets for the year; a page with its paragraph; no full stops after initials |
| [University of Wollongong](https://uow.libguides.com/refcite/aglc-4-case-law) | The Victorian Reports change from square to round brackets in 2000; a judge in round brackets at the end; the High Court has neutral citations back to 1903, and other courts from the 1990s |
| [Deakin](https://deakin.libguides.com/case-law/citing-cases), [Curtin](https://uniskills.library.curtin.edu.au/assets/docs/AGLC-referencing-printable-guide-UniSkills.pdf), [UTS](https://www.lib.uts.edu.au/sites/default/files/2020-10/AGLC4%20Condensed%20Guide.pdf), [James Cook](https://libguides.jcu.edu.au/law/case-law/understanding-case-citations) | More examples of the same forms; a comma before the page, and no "at" |

## What the courts want

The guide and the courts differ, so there is a choice of two forms.

| Court | What it says |
|---|---|
| Supreme Court of New South Wales | [Practice Note SC Gen 20](https://gazette.nsw.gov.au/gazette/2023/9/2023-424.pdf), from October 1, 2023: the neutral citation is acceptable for any case, and the authorised report should be noted too, as far as possible. Paragraph numbers are enough. No punctuation is given. |
| Federal Court | [GPN-AUTH](https://www.fedcourt.gov.au/law-and-practice/practice-documents/practice-notes/gpn-auth), May 7, 2025: the neutral citation where there is one, and the authorised report if possible. Its example is *D'Arcy v Myriad Genetics Inc* [2014] FCAFC 115; (2014) 224 FCR 479. Its site refused an automated visit; this is from a search engine's copy. |
| High Court, other states and territories | Not found, or not open to an automated visit. That isn't proof that there is nothing. |

The punctuation of the courts' form ("at [47]–[55]", "at 311") is how the Judicial Commission of New South Wales prints it in the [Civil Trials Bench Book](https://www.judcom.nsw.gov.au/publications/benchbks/civil/index.html), which it writes for the courts.

## What is built

The type **Australian case (AGLC)**: name, neutral citation, law report, page or paragraph, and form. 24 citations, as the sources above print them, are tests (`test/australia.test.js`): 13 from the university guides, one from the Federal Court and ten from the bench books, among them *Jones v Dunkel*, *Ebner* and *Hogan v Hinch*.

**Not covered:**
- Cases with neither a neutral citation nor a report. AGLC wants the court, judge and date (2.3.2).
- Which report is the authorised one. AGLC and the courts both prefer it; Sectionmark doesn't check.
- Short titles, later citations ("(n 18)", "Ibid"), transcripts, and a case's earlier or later history.
- Changing the law report's own abbreviation, except for 14 common ones typed in another case.
- Acts, regulations and everything else. The university guides have the forms, such as *Crimes Act 1900* (NSW) s 19, so Acts could be next.

**Judgment calls:**
- No full stop at the end. AGLC's footnotes have one and its bibliographies don't.
- In the guide's form, a range of pages is shortened: 77–8 is in the sources, but 115–16 isn't, and is the usual rule for 10 to 19. The courts print pages both ways, so there they stay whole.
- "In the matter of" becomes *Re* only in the guide's form, because the Supreme Court of New South Wales writes it out in its titles.

**To confirm by a person:** open the PDF above and compare rules 1.1.6, 2.1, 2.2 and 2.3.1 with the drafts, and read its copyright page. No Australian lawyer has checked this.
