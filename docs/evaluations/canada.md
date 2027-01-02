# Canada: can the style be done from free sources?

**Yes for cases with a neutral citation, and that part is built** (`extension/src/canada.js`). Canada no longer depends on the paid McGill Guide: a free guide, COAL, came out in 2024, and the appeal courts of British Columbia and Saskatchewan now point to it. Every source below was read on January 1, 2027.

## Free sources, and what each settles

| Source | What it settles |
|---|---|
| [COAL, the Canadian Open Access Legal Citation Guide](https://canlii.ca/t/7nc6q) (2024 CanLIIDocs 830), by law librarians from seven provinces. Free, and revised since. | Everything a guide covers: cases, tribunals, legislation, books. **Not read directly:** CanLII refused an automated visit, so the rules here come from the next three sources. |
| [COAL Diamond Guide](https://guides.library.ubc.ca/ld.php?content_id=38117192), its editors' two-page reference sheet | The form with a neutral citation, *R v Jordan*, 2016 SCC 27 at para 32., and the forms for CanLII numbers, reports, tribunals, statutes, regulations and books |
| [Queen's University's COAL pages](https://guides.library.queensu.ca/legalcitation-COAL/cite-case-with-neutral-citation) | COAL 6.1.1 and 6.2: names in italics; no full stop after "v", "c" or "R", every other one stays; the paragraph, never a page |
| [Comparison of COAL and McGill](https://guides.library.queensu.ca/ld.php?content_id=37714299), Thompson Rivers University | With a neutral citation the two guides give the same form. They differ on pages ("at p 6"), later citations (COAL has no *supra* or *ibid*), and books. |
| [A Neutral Citation Standard for Case Law](https://lexum.com/ccc-ccr/neutr/neutr.jur_en.html), Canadian Citation Committee for the Canadian Judicial Council, 2000 | What a neutral citation is: year, the court's letters, number. It marks paragraphs with ¶, which none of the courts below ask for. |
| The courts' own directions, in the next table | Which form each court wants |

## Which court wants which form

| Court | What it says | Form |
|---|---|---|
| British Columbia Court of Appeal | [Directive](<https://www.bccourts.ca/Court_of_Appeal/practice_and_procedure/civil_and_criminal_practice_directives/PDF/(CandC)Citation_of_Authorities.pdf>), from September 8, 2026: parties "are requested to comply" with COAL | COAL |
| Saskatchewan Court of Appeal | [Civil directive 11](https://sasklawcourts.ca/wp-content/uploads/2025/12/2026-01-01-Civil-Practice-Directive_No11.pdf), from January 1, 2026: must comply with COAL | COAL |
| Saskatchewan King's Bench | [Directive 6](https://sasklawcourts.ca/wp-content/uploads/2026/05/KB_GA-PD-6.pdf), revised April 1, 2026: must comply with COAL | COAL |
| Saskatchewan Provincial Court | [Criminal directive XI](https://sasklawcourts.ca/wp-content/uploads/2025/12/PC_PD-XI_Citation_of_Authorities.pdf), from January 1, 2026: criminal cases must use COAL | COAL |
| Supreme Court of Yukon | [Direction General-13](https://www.yukoncourts.ca/sites/default/files/2021-09/General-13%20Neutral%20Citation%20of%20Judgments%20amended%20sept%203%202021.pdf), 2021: the neutral citation is required and enough. Its example is *Smith v Jones*, 2012 YKSC 3. | Matches COAL; silent on paragraphs |
| Court of Appeal for Ontario | [Reference guide](https://www.ontariocourts.ca/coa/how-to-proceed-court/practice-directions-guidelines/reference-guide-citation/), 2017, "for information purposes only": *Housen v. Nikolaisen*, 2002 SCC 33, [2002] 2 S.C.R. 235, at para. 18. A second source is "helpful", not required. | Full stops |
| Nova Scotia Court of Appeal | [Directive](https://courts.ns.ca/courts/court-of-appeal/practice-directives-court-of-appeal), 2010: the neutral citation is required, and comes first. Smith v. Jones, 2006 NSCA 435, at paras. 34 and 36-39. | Full stops |
| Prince Edward Island | [Authorities](https://www.courts.pe.ca/sites/test.courts.pe.ca/files/Forms%20and%20Rules/Part%20III%20G-Authorities.docx): neutral citation first, then a report if there is one. Smith v. Brown, 2010 PESC 123. | Full stops; silent on paragraphs; wants the report, which isn't built |
| Supreme Court of Canada | [Filing guide](https://scc-csc.ca/filing-depot/guide/): in the table of contents, the neutral citation, then any report | No style given there |
| Federal Court | [Practice guidelines](https://www.fct-cf.ca/Content/assets/pdf/base/2025-06-20__Amended-Consolidated-General-Practice-Guidelines.pdf), June 2025: neutral citation where possible, with a paragraph or page; a report may follow | No style given there |
| Federal Court of Appeal | [Practice direction](https://www.fca-caf.ca/en/pages/how-to-proceed-in-the-court/consolidated-practice-direction): footnotes or in the text, in 12-point type | No style given there |

**The forms don't agree.** They share the order (name, neutral citation, paragraph) and differ in two things: "v" and "para", or "v." and "para."; and whether a comma comes before "at". So the popup has a choice of two forms.

**Not found or not open to an automated visit:** current directions for Alberta, Manitoba, New Brunswick, Newfoundland and Labrador, Quebec, the Northwest Territories and Nunavut, and for the trial courts of British Columbia and Ontario. That isn't proof there are none.

## What only the paid guide settles

The McGill Guide (the Canadian Guide to Uniform Legal Citation), which wasn't bought or read for this, still matters where a court, school or journal names it. Free library pages, such as [UBC's](https://guides.library.ubc.ca/legalcitation/cases), cover its common forms, but only the book settles its appendices of report and journal abbreviations, its choice among several reports, and its less common sources. None of that is needed with a neutral citation.

## What is built

The type **Canadian case (COAL)**: name, neutral citation, paragraph and form. Every complete example of a neutral citation with nothing after it but a paragraph, in the COAL pages and the Ontario and Nova Scotia directions above, is a test (`test/canada.test.js`).

**Not covered:**
- Cases with no neutral citation: most from before about 2000, including those with only a CanLII number.
- A report after the neutral citation, which Prince Edward Island wants and Ontario finds helpful.
- "(Div Ct)" and the like are kept if typed, but not checked.
- French paragraph references ("au para"). COAL has had a French version since [February 2026](https://www.slaw.ca/2026/03/27/exciting-news-from-coal-rjal/).
- Later citations, such as *Jordan* at para 40.
- Statutes, regulations and everything else. COAL's reference sheet has the forms, so CanLII numbers and federal statutes could be next.

**Judgment calls:** COAL's examples end with a full stop and Ontario's don't, so the drafts do the same. "R." in the full-stop form is from the list of cases in Prince Edward Island's directions. A check warns about a year before 1998, when Alberta's courts were first to adopt them, by the list in Saskatchewan's [2014 guide](https://sasklawcourts.ca/wp-content/uploads/2020/09/Citation_Guide_2015_revisions.pdf) (since replaced by COAL).

**To confirm by a person:** open COAL on CanLII and compare sections 6.1.1 and 6.2 with the drafts. No Canadian lawyer has checked this.

Australia's guide wasn't looked at, because Canada could be built.
