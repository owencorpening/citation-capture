# Changelog

What changed for people who use Sectionmark. New entries go under "Unreleased";
`bin/release` moves them to a version (README, "Releasing").

## Unreleased

- Unreported cases: the draft uses the docket number and full date, and the popup says what is missing. Bankruptcy courts are abbreviated. (#35)
- A full list of your saved captures: edit, delete with undo, copy, and filter by matter. At 500 captures, Save asks before it drops any. (#37)
- Select a passage before you open Sectionmark and it is saved with the case. On CourtListener opinions with page numbers, the page is filled in too. (#38)
- Look up a typed citation on CourtListener, with your own token. Off until you turn it on. (#39)
- Copy the short form of a citation for later cites (*Miranda*, 384 U.S. at 444.), from the popup or the full list. You can change the name first, and a missing page is left as a blank.
- Federal regulations: on Cornell LII's C.F.R. pages the title, section (or whole part) and name are filled in, with a draft such as 29 C.F.R. § 1604.11 or 29 C.F.R. pt. 1604. On any other page, choose Regulation and type it. A U.S. Code or C.F.R. citation pasted in the wrong box moves to the right one. The CSV's Type says Regulation; its columns are the same. State regulations aren't covered.
- Federal Register: choose Federal Register on any page and type a rule, proposed rule or notice, or paste its whole citation, for a draft such as Rates for Interstate Inmate Calling Services, 85 Fed. Reg. 67,450 (Oct. 23, 2020) (to be codified at 47 C.F.R. pt. 64). One pasted in the wrong box moves there. The CSV's Type says Federal Register; its columns are the same.
- Appendices of the U.S. Code and the C.F.R., typed or pasted: 5 U.S.C. app. § 4, or 20 C.F.R. pt. 404, subpt. P, app. 1. The popup says where the form comes from, because the usual free guides have none.
- Federal statutes: on Cornell LII's U.S. Code pages the title, section and section name are filled in, with a draft such as 42 U.S.C. § 1983. On any other page, choose Statute and type it. The CSV gets a last column, Type.
- State statutes: choose State statute on any page and type the section, for a draft such as Tex. Penal Code § 19.02(b)(1). All fifty states and the District of Columbia are covered. For seven (Arizona, Arkansas, Delaware, Idaho, Illinois, New Jersey and New Mexico) the two guides differ, so the draft follows the state's own law or court rule, and the popup says so. Louisiana and Nebraska are their Revised Statutes only. The year and the publisher are yours to add. A state citation pasted in the wrong box moves to the right one. The CSV's Type says State statute; its columns are the same.
- UK cases in OSCOLA style (fifth edition): choose UK case (OSCOLA) on any page and type the name, neutral citation, law report, court, and paragraph or page. The name is in italics when you copy it. The CSV's Type says UK case (OSCOLA); its columns are the same. Other countries aren't covered.
- UK Acts and statutory instruments in OSCOLA style: choose UK Act or SI (OSCOLA) on any page and type the title, year, number, and section or other part, for a draft such as Human Rights Act 1998, s 15(1)(b). Scottish, Welsh and Northern Irish legislation and rules of court are covered; bills have to be typed whole. The CSV's Type says UK legislation (OSCOLA); its columns are the same.
- EU and Strasbourg cases in OSCOLA style: choose EU or Strasbourg case (OSCOLA) on any page and type the case, or paste a whole citation to fill in the boxes, for a draft such as Case C-403/03 *Schempp v Finanzamt* EU:C:2005:446. It says when the citation is a UK one or its parts disagree. No site is read. The CSV's Type says EU or Strasbourg case (OSCOLA); its columns are the same.
- Canadian cases: choose Canadian case (COAL) on any page and type the name, neutral citation and paragraph, for a draft such as *R v Jordan*, 2016 SCC 27 at para 32. A second form has the full stops that the Ontario and Nova Scotia Courts of Appeal print. Cases with no neutral citation aren't covered. The CSV's Type says Canadian case (COAL); its columns are the same.
- Australian cases: choose Australian case (AGLC) on any page and type the name, neutral citation or law report, and page or paragraph, for a draft such as *Mabo v Queensland (No 2)* (1992) 175 CLR 1, 42. A second form gives both citations, as the NSW Supreme Court and the Federal Court ask. Cases with neither aren't covered, nor are Acts. The CSV's Type says Australian case (AGLC); its columns are the same.
- EU legislation in OSCOLA style: choose EU legislation (OSCOLA) on any page and type a treaty, regulation, directive or decision, or paste a whole citation, also as EUR-Lex prints it, for a draft such as Council Directive 2002/60/EC of 27 June 2002 … [2002] OJ L192/27. Articles, recitals, a short name and the UK's assimilated versions work, and you can copy the short form (Rome I, art 6) for later cites. EUR-Lex isn't read. The CSV's Type says EU legislation (OSCOLA); its columns are the same.
- Recent CourtListener opinions with no citation yet no longer get "None known" as their citation. The draft uses the docket number, and "Civil Action No." or "Misc. No." in front of it no longer gives a second "No." (#36)
- Firefox: a package for version 140 and later, not published yet. It has everything but Google Sheets. (docs/firefox.md)
- A judge's name with "concur" in it no longer makes the popup say a passage isn't from the court's opinion. (#32)
- Easier without a mouse or with a screen reader: a clear outline shows where the keyboard is, a warning is tied to the box it is about, and Copied and Saved are said once. After a delete in the full list the keyboard goes to the next capture, and Ctrl+Z brings the deleted one back. No screen reader has been tried yet.
- Safer with odd pages: invisible characters, marks that turn text around and code inside a heading no longer get into a citation, and a very long name no longer stretches the window. In the CSV, more kinds of text that Excel would run as a formula are made harmless, and the file now tells Excel that it is UTF-8, so § and é show correctly.
- A damaged saved list still opens. What can be read is shown, and the damaged data is kept and can be saved as a file from the full list. When the browser has no room left, Save says so and your list stays as it was.

## 0.2.0

- Renamed from Citation Capture to Sectionmark. (#24)
- Saves cases with matter and section, copies a Bluebook-style citation, and exports CSV. Supports CourtListener. (#28, #29)
