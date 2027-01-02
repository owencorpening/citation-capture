<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/banner/citation-capture-readme-1280x320-dark.png">
  <img src="brand/banner/citation-capture-readme-1280x320.png" alt="Sectionmark: One-click citation logging for legal research." width="100%">
</picture>

# Sectionmark

[![version](https://img.shields.io/badge/version-0.2.0-blue)](#status)

Formerly Citation Capture.

**Log every case the moment you find it, tagged to the matter you're working on.**

Sectionmark is a free Chrome extension for legal research. One click on a case page reads the case name, citation, court and date into a box you can edit, tags it with your current matter and section, and saves it. Captures stay in your browser and export as CSV. There is no server, and nothing you capture passes through the developer.

---

## The Problem It Solves

Legal research is non-linear. Attorneys and clerks jump between Westlaw, Fastcase, CourtListener, Google Scholar, and slip opinions, often across several matters in one session. Citations get copied into scratch documents, sticky notes, and browser tabs left open "just in case."

Then the brief is due.

- **Time lost reconstructing sources** that were found but not logged
- **Write-offs** when you can't bill for time you can't document
- **Citation errors** from transcription: wrong reporter, wrong page, wrong year
- **Missed authority** that was found once and lost in the shuffle

Sectionmark closes the loop at the moment of discovery.

---

## What It Does

Click the toolbar button, or press **Alt+Shift+C**, on a case page:

1. **Reads** the case name, citation, court and date from the page into a confirm box you can edit
2. **Shows** a Bluebook-style citation as you go, for you to check before you file
3. **Tags** it with the matter and section typed at the top of the popup
4. **Saves** it to a list in your browser when you press Save, or copies the citation with one more click

The popup shows your latest 20 captures and keeps up to 500. **Export CSV** gives you all of them as a spreadsheet file. At 500, Save stops and asks: export first, drop the oldest, or don't save. Nothing is dropped until you choose. Saving straight to a Google Sheet in your own Drive is written but switched off until it is set up (see [Google Sheets](#google-sheets-optional-switched-off)).

---

## Where It Works

**Supported: CourtListener.** The extension fills in the case name, citation, court, date and docket number. Tested on three live cases (November and December 2026); the docket number has been tested only on saved pages, not live.

**Supported: the U.S. Code on Cornell LII** (law.cornell.edu/uscode). The extension fills in the title, section and section name. See [Federal Statutes](#federal-statutes).

**Supported: the C.F.R. on Cornell LII** (law.cornell.edu/cfr). It fills in the title, section or part, and name. See [Federal Regulations](#federal-regulations).

**Any other web page:** it fills in the page title and link, and you type the rest.

**Typed only: the statutes of the fifty states and D.C.** No state site is read. See [State Statutes](#state-statutes).

**Not supported: Google Scholar, Westlaw, Lexis and Fastcase / vLex.** The code has page readers for them, but the extension hasn't been tested on those sites live. If you use it there, check every field.

Everything lands in the editable confirm box first, so a page that reads wrong costs a few keystrokes, not a wrong citation in your list.

Typed citations are tidied when you leave the box: `384 us 436` becomes `384 U.S. 436`.

---

## Federal Statutes

On a U.S. Code section page at [Cornell LII](https://www.law.cornell.edu/uscode/text), the popup opens as a **Statute**, with a draft such as *42 U.S.C. § 1983.* On any other page, choose **Statute** at the top of the popup and type the title and section.

- **Subsections and several sections:** add them in the Section box, as in `1983(a)(1)`. `1981, 1983` and `1981-1983` get "§§". If a list or range isn't recognized, type `§§` yourself. You can also paste `42 U.S.C. § 1983` there.
- **The year** is left blank, and you add one only if it's needed. Cornell LII's Basic Legal Citation says no date is needed for a provision in force that hasn't changed recently. One that has been repealed or amended, or was only recently enacted or revised, takes the date of a code that contains the words you cite ([§ 2-320](https://www.law.cornell.edu/citation/2-300), read December 25, 2026). Sectionmark never takes a year from the page. It can't tell whether a section has changed, but it does warn you when LII lists one as "Omitted", "Transferred" or "Repealed".
- **What can't be read is left blank.** A chapter page gives the title only, and an appendix page gives nothing.
- **Saved with your cases:** a statute goes in the same list, keeps its selected quote, and can be edited, copied, filtered and deleted the same way. It has no court, docket number, page, Look up or short form.
- **Appendices:** type `app. § 4`, or paste `5 U.S.C. App. § 4`, for *5 U.S.C. app. § 4.* Neither Cornell LII's guide nor the Indigo Book has a form for one, and the popup says so. This is the Bluebook's (rule 12.3.1(g)), as [High Point University's guide](https://guides.highpoint.edu/c.php?g=1490712&p=11127372) gives it. The Solicitor General's [citation manual](https://www.justice.gov/sites/default/files/osg/legacy/2014/04/21/osg-citation-manual-2014.pdf) writes "App." (all read December 27, 2026). For an appendix with its own number, as in Title 18, no source was found.
- **Not covered:** the U.S.C.A. and U.S.C.S. forms.

The page reader was run on five live LII pages on December 25, 2026. The whole extension, from the toolbar button, hasn't been run there yet. As with cases, the citation is a draft: check it before you file.

---

## Federal Regulations

On a C.F.R. section page at [Cornell LII](https://www.law.cornell.edu/cfr/text), the popup opens as a **Regulation**, with a draft such as *29 C.F.R. § 1604.11.* On any other page, choose **Regulation** and type the title and section. It is saved, edited, copied, filtered and exported the same way as a statute.

- **Subsections and several sections** work as they do for a statute: `1604.11(a)`, or `1604.10, 1604.11` for "§§".
- **A whole part:** type `pt. 1604` for *29 C.F.R. pt. 1604*, or `pts. 223, 226` for more than one. LII's part pages fill this in. ([Cornell University Library's guide](https://guides.library.cornell.edu/citing_us_gov_docs/rulesRegulations).)
- **The year** is left blank for you to add if it's needed, never read from the page. Cornell LII's rule is the same as for statutes: none for a regulation in force that hasn't changed recently ([§ 2-410](https://www.law.cornell.edu/citation/2-400)). Other guides always give one, including the [Indigo Book](https://law.resource.org/pub/us/code/blue/IndigoBook.html) (R19.1), so check what your court wants.
- **The wrong box:** paste a C.F.R. citation as a statute or a case, or a U.S. Code one as a regulation, and it moves to the right type. If only the number looks wrong, such as `1604.11` as a statute, you get a warning.
- **Treasury regulations** (Title 26) are often cited as *Treas. Reg.* instead. The popup reminds you, but doesn't draft that form.
- **What can't be read is left blank.** A subpart, chapter or appendix page gives the title only.
- **Appendices:** type `pt. 84, app. A`, or paste `Appendix 1 to Subpart P of Part 404`, for *20 C.F.R. pt. 404, subpt. P, app. 1.* Neither guide has a form for one, and the popup says so. This is the Supreme Court's, in [*Bowen v. Yuckert*](https://www.law.cornell.edu/supremecourt/text/482/137) and [*Sutton v. United Air Lines*](https://www.law.cornell.edu/supremecourt/text/527/471) (read December 27, 2026), with "app." in small letters as in the Indigo Book's Table T13. The Court writes "App.", and some leave out the comma before it.
- **Not covered:** state regulations.

The page and quote readers were run on five live LII pages on December 25, 2026. The whole extension hasn't been run there yet.

---

## The Federal Register

Choose **Federal Register** on any page and type the name, volume, page and date of a rule, proposed rule or notice, or paste a whole citation in any of the first three boxes. No site is read. The draft looks like *Rates for Interstate Inmate Calling Services, 85 Fed. Reg. 67,450 (Oct. 23, 2020) (to be codified at 47 C.F.R. pt. 64).*

- **The C.F.R. part it will change** gets "to be codified at". Your own words, such as `revising 20 C.F.R. § 401.85`, stay as typed. Leave it blank for a notice that changes no regulation.
- **A proposed rule** has "proposed" before its date.
- **Sources:** Cornell LII's Basic Legal Citation ([§ 2-420](https://www.law.cornell.edu/citation/2-400)) and the [Indigo Book](https://indigobook.github.io/versions/indigobook-2.0.html) (R19.4, and the example after R19.5), both read December 27, 2026. Both print long page numbers with a comma and without, so yours stays as typed. The form for a proposed rule is the Indigo Book's alone.
- **Volume and date:** there is one volume a year, so you get a warning when they don't match.
- **The wrong box:** a Federal Register citation pasted as a case, statute or regulation moves here, and a U.S. Code or C.F.R. one pasted here moves to its own type.
- **Not covered:** executive orders and proclamations as a type of their own, and public comments.

---

## State Statutes

On any page, choose **State statute**, pick the state and type the section. Nothing is read from the page, and no state site is contacted. All fifty states and D.C. are covered:

| State | Draft | Also needs |
| --- | --- | --- |
| Alabama | *Ala. Code § 13A-6-2(a)(1).* | |
| Alaska | *Alaska Stat. § 11.41.100(a)(1).* | |
| Arizona | *Ariz. Rev. Stat. § 13-1105(A)(1).* | |
| Arkansas | *Ark. Code Ann. § 5-10-101(a)(1).* | |
| California | *Cal. Penal Code § 187(a).* | Subject code |
| Colorado | *Colo. Rev. Stat. § 18-3-102(1)(a).* | |
| Connecticut | *Conn. Gen. Stat. § 53a-54a(a).* | |
| Delaware | *Del. Code tit. 11, § 636(a)(1).* | Title |
| District of Columbia | *D.C. Code § 22-2101.* | |
| Florida | *Fla. Stat. § 90.506.* | |
| Georgia | *Ga. Code Ann. § 51-3-22.* | |
| Hawaii | *Haw. Rev. Stat. § 707-701.5(1).* | |
| Idaho | *Idaho Code § 18-4001.* | |
| Illinois | *720 Ill. Comp. Stat. 5/9-1(a)(1).* | Chapter |
| Indiana | *Ind. Code § 35-42-1-1.* | |
| Iowa | *Iowa Code § 707.2(1)(a).* | |
| Kansas | *Kan. Stat. Ann. § 21-5402(a)(1).* | |
| Kentucky | *Ky. Rev. Stat. Ann. § 507.020(1)(a).* | |
| Louisiana (Revised Statutes only) | *La. Stat. Ann. § 14:30(A)(1).* | |
| Maine | *Me. Stat. tit. 17-A, § 201(1)(A).* | Title |
| Maryland | *Md. Code, Crim. Law § 2-201(a).* | Article |
| Massachusetts | *Mass. Gen. Laws ch. 93A, § 9.* | Chapter |
| Michigan | *Mich. Comp. Laws § 440.1101.* | |
| Minnesota | *Minn. Stat. § 609.185(a)(1).* | |
| Mississippi | *Miss. Code Ann. § 97-3-19(1)(a).* | |
| Missouri | *Mo. Rev. Stat. § 565.020.* | |
| Montana | *Mont. Code Ann. § 45-5-102(1)(a).* | |
| Nebraska (Revised Statutes only) | *Neb. Rev. Stat. § 28-303(1).* | |
| Nevada | *Nev. Rev. Stat. § 200.030(1)(a).* | |
| New Hampshire | *N.H. Rev. Stat. Ann. § 630:1-a, I(a).* | |
| New Jersey | *N.J. Stat. Ann. § 2C:11-3(a)(1).* | |
| New Mexico | *N.M. Stat. Ann. § 30-2-1(A)(1).* | |
| New York | *N.Y. Penal Law § 125.25.* | Subject law |
| North Carolina | *N.C. Gen. Stat. § 14-415.1(a).* | |
| North Dakota | *N.D. Cent. Code § 12.1-16-01(1)(a).* | |
| Ohio | *Ohio Rev. Code § 2927.27.* | |
| Oklahoma | *Okla. Stat. tit. 21, § 701.7(A).* | Title |
| Oregon | *Or. Rev. Stat. § 163.115(1)(a).* | |
| Pennsylvania | *18 Pa. Cons. Stat. § 2502(a).* | Title |
| Rhode Island | *11 R.I. Gen. Laws § 11-23-1.* | Title (read from the section) |
| South Carolina | *S.C. Code Ann. § 16-3-20(A).* | |
| South Dakota | *S.D. Codified Laws § 22-16-4(1).* | |
| Tennessee | *Tenn. Code Ann. § 39-13-202(a).* | |
| Texas | *Tex. Penal Code § 19.02(b)(1).* | Subject code |
| Utah | *Utah Code § 76-5-202(2)(a).* | |
| Vermont | *Vt. Stat. Ann. tit. 13, § 1024(a)(1).* | Title |
| Virginia | *Va. Code Ann. § 18.2-31.* | |
| Washington | *Wash. Rev. Code § 9A.32.030(1)(a).* | |
| West Virginia | *W. Va. Code § 61-2-9(a).* | |
| Wisconsin | *Wis. Stat. § 940.01(1)(a).* | |
| Wyoming | *Wyo. Stat. Ann. § 6-2-101(a).* | |

- **Where the forms come from:** except for the seven states below, each is in both Cornell LII's [Basic Legal Citation](https://www.law.cornell.edu/citation/3-300) (2026, § 3-320) and the [Indigo Book](https://indigobook.github.io/versions/indigobook-2.0.html) (Table T3), read December 25, 2026, December 27 for the eighteen added then, or January 1, 2027 for the sixteen after them. The eighteen are Colorado, Indiana, Maryland, Missouri, North Carolina, Tennessee and Washington, then Alabama, Connecticut, D.C., Kentucky, Louisiana, Minnesota, Oklahoma, Oregon, South Carolina, Utah and Wisconsin. The sixteen are Alaska, Hawaii, Iowa, Kansas, Maine, Mississippi, Montana, Nebraska, Nevada, New Hampshire, North Dakota, Rhode Island, South Dakota, Vermont, West Virginia and Wyoming. For all thirty-four, the code's name was also checked on a site of the state's (or D.C.'s) own legislature or courts (for Hawaii, whose legislature's site refused the visit, a state agency's). The subject abbreviations, such as *Bus. & Prof.*, are the Indigo Book's. Without a publisher, the forms for Maryland and Utah are LII's alone: the Indigo Book always gives one. The form for Alaska with a publisher is the Indigo Book's alone. Both guides give one for Kentucky, so its form without one only follows LII's general rule (§ 2-335).
- **Seven states where the guides differ.** The draft follows the state's own law or court rule, read January 2, 2027, and the popup says so:

  | State | Cornell LII starts from | Indigo Book starts from | What the state says | Draft |
  | --- | --- | --- | --- | --- |
  | Arizona | Ariz. Rev. Stat. | Ariz. Rev. Stat. Ann. | "Arizona Revised Statutes": [A.R.S. § 1-101](https://www.azleg.gov/ars/1/00101.htm) | LII's |
  | Arkansas | Ark. Code | Ark. Code Ann. | Ark. Code Ann.: the Supreme Court's [House Style Guide](https://www.arcourts.gov/sites/default/files/House%20Style%20Guide%20September2010.pdf), 2.4 | Indigo's |
  | Delaware | Del. Code | Del. Code Ann. | "Delaware Code": [1 Del. C. § 101](https://delcode.delaware.gov/title1/c001/index.html) | LII's |
  | Idaho | Idaho Code Ann. | Idaho Code | "Idaho Code": [§ 73-202](https://legislature.idaho.gov/statutesrules/idstat/Title73/T73CH2/SECT73-202/) | Indigo's |
  | Illinois | 810 Ill. Comp. Stat. § 5/1-101 | the same, with no "§" | No "§", as in 720 ILCS 5/12-1: the courts' [Style Manual](https://www.illinoiscourts.gov/News/1477/Supreme-Court-adopts-new-style-manual/news-detail/) | Indigo's |
  | New Jersey | N.J. Rev. Stat. | N.J. Stat. Ann. | "Solely to the New Jersey Statutes Annotated": the courts' [Manual on Style](https://dspace.njstatelib.org/items/04152d4b-cb2d-4b56-88ac-c5a3e87877e2), read at the State Library | Indigo's |
  | New Mexico | N.M. Stat. | N.M. Stat. Ann. | "New Mexico Statutes Annotated": [Rule 23-112(C)](https://supremecourt.nmcourts.gov/wp-content/uploads/sites/2/2024/02/Rule-23-112-NMRA-1.pdf) | Indigo's |

  These settle the name, or the "§". The states' courts mostly write a shorter form, such as *A.R.S.* or *N.J.S.A.*, which the popup names.
- **Subject codes:** type the full name or the abbreviation, or pick from the list. One that the state doesn't have is flagged, and the draft is marked incomplete.
- **Paste a whole citation** in the Section box, such as `Tex. Penal Code Ann. § 19.02 (West 2021)`, and it fills the boxes. Pasted as a case or a federal statute, it moves here.
- **The year and the publisher** are blank until you type them. LII asks for a year only when a section is new, changed or repealed, and says nearly all appellate courts leave out the publisher. Other guides always want both, so check what your court wants. With a publisher, the draft uses the name of its edition: *Tex. Penal Code Ann. § 19.02 (West 2021).*
- **State courts often have a shorter form of their own**, such as *MCL 440.1101*. The popup tells you, but doesn't draft it.
- **Several sections:** `19.02, 19.03` gets "§§". In every state here except Alaska, California, Florida, Iowa, Kentucky, Michigan, Minnesota, Nevada, Ohio, Oregon, Pennsylvania, Texas and Wisconsin, a hyphen is part of the number (*§ 5-701*), so type a range with "to" or `§§`. In Kansas and Nebraska a number can also have a comma (*§ 60-6,196*), so put a space after the comma between two sections.
- **Illinois** sections start with the number of the act and a slash: `5/9-1`.
- **Not covered:** Louisiana's codes, such as the Civil Code: LII cites them with "§", the Indigo Book with "art." Also not covered: Nebraska's Uniform Commercial Code, which has section numbers of its own; the appendices to Vermont's titles; Maryland's General Provisions and Alcoholic Beverages and Cannabis articles, which have no abbreviation in the Indigo Book; state regulations, constitutions, court rules, session laws, Pennsylvania's older unconsolidated laws, Texas's uncodified statutes, and a few New York laws, such as the Surrogate's Court Procedure Act.

No lawyer has checked these drafts yet. Sectionmark can't tell whether a section exists or has changed.

---

## UK Cases (OSCOLA)

On any page, choose **UK case (OSCOLA)** and type the case. The draft follows the fifth edition of OSCOLA, the current one, from the [Oxford Law Faculty](https://www.law.ox.ac.uk/oscola) ([the guide](<https://www.law.ox.ac.uk/sites/default/files/2026-03/OSCOLA%205.pdf>), read December 25, 2026):

- *Corr v IBC Vehicles Ltd* [2008] UKHL 13, [2008] 1 AC 884
- *Page v Smith* [1996] AC 155 (HL)
- *Calvert v Gardiner* [2002] EWHC 1394 (QB)
- *Stubbs v Sayer* (CA, 8 November 1990)

How each box works:

- **Nothing is read for you** except the page title, as a first guess at the name, and a passage you selected.
- **Case name:** in italics, also when you copy it. Full stops go, *In re* becomes *Re*, and *ex parte* becomes *ex p*. No US abbreviation is used. OSCOLA shortens some words, such as Ltd, Co and DPP (section 5.2.4); type those yourself.
- **Law report:** type the year's brackets as the report has them: square when the year finds the volume, round when the volume number does. For some common series, the popup says if they look wrong.
- **Court:** needed only when there is no neutral citation and the case is from 1865 or later. The popup asks for it.
- **Paragraph or page:** with a neutral citation, `42` becomes [42]. Type `p 890` if you mean a page. Without one, a number is a page.
- **No full stop at the end.** In OSCOLA it closes the footnote, so add it there.
- **Neutral citations from before 2001** are left out of the draft, as the guide says, and the popup tells you.

It is saved, edited, copied, filtered and exported with everything else, and it has no Look up or short form.

**Covered:** cases from England and Wales, Scotland and Northern Ireland, the UK Supreme Court, the House of Lords and the Privy Council. Every such case cited in the guide is a test (`test/oscola.test.js`), but later history (*affd*, *sub nom*), a second report and yearbooks have to be typed in the Law report box.

**Not covered:** other countries' cases ([Canada's](#canadian-cases) and [Australia's](#australian-cases) have their own types), later citations such as *Corr* (n 1), and tables of cases. The draft is for you to check against the guide.

### EU and Strasbourg cases

Choose **EU or Strasbourg case (OSCOLA)** and type the case, or paste a whole citation into the name, number, ECLI or report box to fill in the rest. **No site is read:** nothing comes from the page except its title and a passage you selected, and CURIA, EUR-Lex and HUDOC are never opened. The draft follows sections 4.4.2 and 4.4.4 of the same guide, read December 27, 2026, with the name in italics:

- Case C-403/03 *Schempp v Finanzamt* EU:C:2005:446 [19]
- Case T-344/99 *Arne Mathisen AS v Council* EU:T:2002:174
- *Broniowski v Poland* (Merits) (Judgment) [GC] ECtHR App No 31443/96 (22 June 2004)

How it works:

- **EU cases** need the case number and the ECLI. For an Advocate General's opinion, type `AG Wathelet` in the Stage box; a number is then a point, not a paragraph.
- **Strasbourg cases** need the application number and date. In the Stage box, `Merits, Judgment, GC` becomes (Merits) (Judgment) [GC].
- **Report:** the fifth edition doesn't use one for these cases. If you have only a report, the draft follows the [fourth edition](https://www.law.ox.ac.uk/sites/default/files/migrated/oscola_4th_edn_hart_2012.pdf) (2.6.2 and 2.7.1), as in *Omojudi v UK* (2009) 51 EHRR 10, and the popup says so.
- **The popup says when something is the wrong kind**, such as a UK citation, a national court's ECLI, or a General Court number with a Court of Justice ECLI. A whole EU or Strasbourg citation pasted in a US or UK case's box moves to this type.

Every such example in both editions is a test (`test/oscola-eu.test.js`). The number, ECLI and date aren't checked against any source.

**Not covered:** decisions of the European Commission and the former European Commission of Human Rights, other international courts, later citations and tables of cases.

### UK Acts and statutory instruments

Choose **UK Act or SI (OSCOLA)** and type it. Nothing is read from the page except a passage you selected, and legislation.gov.uk is never opened. The draft follows sections 2.4 and 2.5 of the same guide, with nothing in italics:

- Human Rights Act 1998, s 15(1)(b)
- Criminal Attempts Act 1981, ss 1(1) and 4(3)
- Crofting Reform etc Act 2007 (asp 7)
- Eggs and Chicks (England) Regulations 2009, SI 2009/2163, reg 7(2)

How each box works:

- **Title and year:** the short title, with the year in either box.
- **Number:** a statutory instrument needs its SI number; `S.I. 2009 No. 2163` becomes SI 2009/2163. Type SSI for Scotland and SR for Northern Ireland, and add the Welsh number after an SI, as in `SI 2009/2819 (W 245)`. An Act needs one only if it was passed in Scotland (`asp 7`) or Wales (`asc 2`, `anaw 3`, `nawm 2`), or is an old one you cite by reign (`41 Geo 3 c 90`).
- **Section or other part:** `sections 1(1) and 4(3)` becomes ss 1(1) and 4(3), and `schedule 1 paragraph 2` becomes sch 1, para 2. A bare number is taken as a section of an Act or Measure, a regulation of Regulations, an article of an Order and a rule of Rules, so type the word if it's something else.
- **The popup says when something looks odd**, such as an SI number from another year. It changes nothing by itself.

**Covered:** Acts of the UK Parliament, the Scottish Parliament, the Senedd and the Northern Ireland Assembly, Welsh Measures, explanatory notes, statutory instruments, and rules of court (type `CPR` as the title and `5.2(1)(b)` as the part). Every example of these in the guide is a test (`test/oscola-legislation.test.js`).

**Type it whole:** bills. Put the full wording in the Title box; Sectionmark doesn't work out its form.

**Not covered:** other countries' legislation, except the EU's (next section), short names such as (‘SARAH’), and tables of legislation. The title and number aren't checked against any source.

### EU legislation

Choose **EU legislation (OSCOLA)** and type it, or paste a whole citation to fill in the boxes. EUR-Lex is never opened. The draft follows section 4.4.1 of the same guide, read December 27, 2026, with nothing in italics:

- Council Directive 2002/60/EC of 27 June 2002 laying down specific provisions for the control of African swine fever … [2002] OJ L192/27
- Regulation (EU) 2024/1083 of the European Parliament and Council of 11 April 2024 … [2024] OJ L 17.4.2024
- Consolidated Version of the Treaty on European Union [2020] OJ C202/1 (‘Maastricht Treaty’)

How each box works:

- **Name:** as on the act's first page, with its number and date. If the two halves of the number are the wrong way round, they are swapped, but only when the date shows which half is the year. In a regulation from before 2015 the year comes second (1984/2003); in most other acts it comes first (2002/60/EC, 2015/2283).
- **Official Journal reference:** EUR-Lex's `OJ L 192, 20.9.2002, p. 27` becomes [2002] OJ L192/27. Since October 2023 it has the date of publication instead of an issue and page. For 1952–72, type the Special Edition: [1968] OJ Spec Ed 302.
- **Article or recital:** `Article 6(1)` becomes art 6(1), after the Official Journal reference and a comma ([fourth edition](https://www.law.ox.ac.uk/sites/default/files/migrated/oscola_4th_edn_hart_2012.pdf), 2.6.1). Neither edition has a form for a recital, so Sectionmark writes the word out: recital 26.
- **Short name:** goes at the end of the first citation, as in (‘Rome I’).
- **Later citations:** the short form is the short name and the article (Rome I, art 6), or the kind of act and its number (Council Reg 1206/2001, art 17(1)). A treaty needs a short name.

**The UK's assimilated version** (once called retained EU law) is covered, because the guide has a form for it (2.4.9). Start the name with `Assimilated`, and type the statutory instrument that amended it in place of the Official Journal reference: Assimilated Regulation (EC) No 593/2008 …, as amended by SI 2019/834, reg 10.

Every example in those sections of both editions is a test (`test/oscola-eu-legislation.test.js`). The name, number and reference aren't checked against any source.

**Not covered:** the Commission's competition and merger decisions, which OSCOLA cites as cases (4.4.3), other Commission documents, and tables of legislation.

## Australian Cases

Choose **Australian case (AGLC)** and type the case: its neutral citation, its law report, or both. Nothing is read from the page except its title and a passage you selected, and no Australian site is opened. There are two forms:

- **AGLC guide:** *Mabo v Queensland (No 2)* (1992) 175 CLR 1, 42. The free [Australian Guide to Legal Citation](https://law.unimelb.edu.au/mulr/aglc/about) (4th edition) cites the report if there is one, and the neutral citation only if there isn't: *Howarth v Miotti* [2009] QSC 96, [2].
- **NSW, Federal Court:** *Mabo v Queensland (No 2)* [1992] HCA 23; (1992) 175 CLR 1 at 42. The Supreme Court of New South Wales and the Federal Court ask for both.

Type a page as 42 and a paragraph as [42]. A bare number is a paragraph if the draft starts with a neutral citation, and a page if it doesn't. **Not covered:** cases with neither kind of citation, whether a report is the authorised one, short titles and later citations, and Acts. The sources are in [docs/evaluations/australia.md](docs/evaluations/australia.md). The guide's publisher refused an automated visit, so its rules are from university libraries' guides, not the guide itself.

## Canadian Cases

Choose **Canadian case (COAL)** and type the case. It covers cases with a neutral citation, which Canadian courts began to give in 1998. Nothing is read from the page except its title and a passage you selected, and CanLII is never opened. There are two forms, because the courts differ:

- **COAL guide:** *R v Jordan*, 2016 SCC 27 at para 32. This is the free [Canadian Open Access Legal Citation Guide](https://canlii.ca/t/7nc6q), which the appeal courts of British Columbia and Saskatchewan point to.
- **Ontario, Nova Scotia:** *R. v. Jordan*, 2016 SCC 27, at para. 32. This is how those two Courts of Appeal print it.

Type the name and number either way; the draft follows the form you choose. **Not covered:** cases with no neutral citation (including those with only a CanLII number), a law report after the neutral citation, French paragraph references, later citations, and legislation. The sources, and which court wants which form, are in [docs/evaluations/canada.md](docs/evaluations/canada.md). CanLII refused an automated visit, so COAL's rules are from its editors' reference sheet and a university library's pages, not the guide itself.

---

## Look Up a Citation (optional, off)

A swapped digit, such as `384 U.S. 463` for `384 U.S. 436`, is easy to type and hard to see. **Look up on CourtListener** shows which case is listed at the citation you typed: "CourtListener lists 384 U.S. 436 as Miranda v. Arizona (1966)", with a link. If the name or year differs from yours, both are shown side by side. It never changes what you typed, and the result isn't saved.

To turn it on, open **Turn on Look up** in the popup, paste the token from [your CourtListener profile](https://www.courtlistener.com/profile/api-token/) (you need a CourtListener account) and allow access to courtlistener.com.

- **What is sent:** only the volume, reporter and page, plus your token, and only when you click the button.
- **What it covers:** reported cases, not statutes or journals. "Not found" doesn't mean the case isn't real, and a match doesn't mean the case says what you cite it for.
- **Limits:** CourtListener allows a standard account 5 requests a minute, 50 an hour and 125 a day ([its API page](https://wiki.free.law/c/courtlistener/help/api/rest/v4/overview), read December 24, 2026).

So far this has only been run against a stand-in for CourtListener in the tests, not the real one.

---

## Your Saved List

**All saved captures**, in the popup, opens the full list in a tab:

- **Copy, Edit or Delete** any capture. Delete has an Undo (button or Ctrl+Z, ⌘Z on a Mac) until you delete another or close the tab. An edit changes the list and the CSV; if the capture is already in your Google Sheet, the page says the sheet row was not changed.
- **Filter by matter**, or by "No matter". Export CSV and Copy list on that page cover what the filter shows.
- **Copy list** copies the citations grouped by brief section, with case names in italics, plus a plain-text version. It hasn't been pasted into Word or Google Docs yet.

Every action works from the keyboard, and after a delete it goes to the next capture. The citations are drafts: check each one before you file.

---

## Quotes and Page Numbers

Select a passage on the page **before** you open Sectionmark, and it goes in the Quote box. On CourtListener, Sectionmark also looks for the page:

- **Where the page comes from:** the last page number (`*444`) before your selection in the opinion. A passage that runs over a page number gets a range, as in `384 U.S. 436, 444-45 (1966)`.
- **When it's filled in:** only when the page numbers start where the case starts in the reporter being cited, and don't fit any other citation the page lists. CourtListener doesn't say whose page numbers they are, so this is worked out from the numbers. A reporter the page doesn't list can't be ruled out.
- **When it's blank:** the popup says why. That covers opinions with no page numbers, a page number missing near the passage, numbers that could be another reporter's, and anything before the first number in that opinion.
- **Footnotes:** the quote is kept and the page is left blank. Type it, as in `444 n.4`.
- **Dissents and concurrences:** the page is filled in, and the popup says whose opinion it is if CourtListener gives it a heading. In a combined opinion it can't tell.
- **Outside an opinion** (headmatter, syllabus, sidebar), or across two opinions: both boxes stay blank.
- **Westlaw and Lexis cites:** CourtListener doesn't say which of the two its star pages follow, so type the page. `7` becomes `at *7` in the draft.

Page numbers and footnote numbers are taken out of the quote. On any other site the quote is filled in and the page is left to you. You can edit both boxes. Check the quote and the page against the reporter before you file. On December 25, 2026 this was tried on 17 live opinions, and no wrong page was filled in.

---

## Matter Tagging

Type the matter and section at the top of the popup before you start:

> Matter: `Smith v. Jones` · Section: `Argument II.A`

Every capture is tagged with them until you change them, and they're remembered when you close the browser.

---

## Bookmarklet

No extension? The [bookmarklet](docs/bookmarklet.html) reads a Google Scholar or CourtListener case page and shows the case name, citation, court, date and a Bluebook-style citation to copy, in a small box on the page. It saves nothing and sends nothing. It doesn't read a selected quote or its page; only the extension does. Build it with `node tools/build-bookmarklet.js` (writes `dist/bookmarklet.txt` and the install page's button).

## What Gets Logged

| Column | Content |
| ------ | ------- |
| A | Timestamp |
| B | Case name |
| C | Citation (the official reporter for a state case) |
| D | Regional citation (P.2d, N.E.2d … for a state case, when the page lists one) |
| E | Court |
| F | Date decided |
| G | Matter / document section |
| H | Source URL |
| I | Full Bluebook-style string |
| J | Docket number |
| K | Quote |
| L | Pincite (the page of the quote) |
| M | Type (Case, Statute, Regulation, State statute, UK case (OSCOLA), UK legislation (OSCOLA), EU or Strasbourg case (OSCOLA), EU legislation (OSCOLA), Canadian case (COAL) or Australian case (AGLC)) |

For a federal or state statute or a regulation, column B is the section name, column C is the citation, and the columns that apply only to cases are empty. For a UK case, column C is the neutral citation and the law report, column I is the OSCOLA draft, and D and J are empty. For an EU or Strasbourg case, column C is the number, the ECLI and any report, E is the court and F is a Strasbourg case's date. For UK legislation, column B is the title and year, C is the SI or other number, I is the OSCOLA draft, L is the section or other part, and the rest of the case columns are empty. For a Canadian case, C is the neutral citation, I is the draft and L is the paragraph. An Australian case is the same, with any law report in C too, and the page or paragraph in L.

New columns go last. A Google Sheet made before a column existed keeps its old header row, so type the new headings in yourself.

The CSV export uses these columns. A cell that starts with `=`, `+`, `-` or `@` gets a leading apostrophe so a spreadsheet never runs it as a formula, and so does one of those signs right after a semicolon, where Excel in some countries starts a new cell. A cell longer than 32,000 characters is cut, because Excel can't hold more.

The Bluebook-style string cites a state case to its regional reporter with the court, as in *Tarasoff v. Regents of Univ. of Cal.*, 551 P.2d 334 (Cal. 1976), and abbreviates the case name by the Bluebook's Table T6 (and T10 for place names). It leaves the court out when the reporter already names it (384 U.S. 436 (1966)). The Bluebook-style string is a draft for you to check. It is not a substitute for checking the citation against *The Bluebook*.

**Unreported cases.** With no citation, or only a Westlaw or Lexis one, the draft uses the docket number and full date: *State v. Green*, No. 2012AP1475-CR, 2013 WL 5811261 (Wis. Ct. App. Oct. 30, 2013). If the docket number, court or full date is missing, the popup calls the draft incomplete and says what it needs. The form follows the [Indigo Book](https://law.resource.org/pub/us/code/blue/indigobook-2.0.html), R12.4. Type the page in the page box and the draft adds it as *at \*7*.

**Short form.** After a case is cited in full, later cites can be short: *Miranda*, 384 U.S. at 444. Open **Short form** in the popup, or beside a capture in the full list. You can change the name before you copy it. It is a draft for you to check, like the full citation, and it isn't in the CSV.

- **The name** is the first party, unless that is a government or a party in many cases (United States, a state, Commissioner); then it is the other one. When the choice is unsure, the box says so. *In re* and *Ex parte* names stay whole. ([Cornell LII, § 6-520](https://www.law.cornell.edu/citation/6-500); [Indigo Book 2.1](https://law.resource.org/pub/us/code/blue/indigobook-2.1.html), R15.2.)
- **The page** is the one saved with the capture. With none, there is a blank to fill in: *Miranda*, 384 U.S. at \_\_\_.
- **State cases** use the regional reporter, as the full citation does.
- **Westlaw and Lexis cases** keep the database number and drop the docket number: *Martin*, 1998 WL 98765, at \*1. ([Georgetown Law, Basic Bluebook](https://www.law.georgetown.edu/academics/wp-content/uploads/sites/58/2026/07/Basic-Bluebook-Combined.pdf), section 10.)
- **No short form** is offered for a case with only a docket number, or for a citation with numbered paragraphs (2023-Ohio-2720). We found no rule for them in those sources, and the box says to repeat the full citation.
- ***Id.*** is left out, because it depends on the citation before it, which Sectionmark can't see.

**Court names.** Federal district and bankruptcy courts are abbreviated (S.D.N.Y., Bankr. S.D.N.Y., D.D.C.). When Sectionmark has no abbreviation for a court, the popup asks you to check it.

---

## Privacy

- **What it reads:** only the tab you're on, and only when you click the button or press the shortcut. It has no permission to read any site in the background.
- **Where your data goes:** your captures, matter and section are stored in Chrome on your computer. Export CSV writes a file to your computer.
- **Nothing goes to the developer.** There is no server, no analytics, and no account with us.
- **Look up, if you turn it on:** each click sends the citation (volume, reporter and page) and your CourtListener token to courtlistener.com. The case name, quote, matter, section and page link are never sent. The token stays in this browser until you remove it.
- **Google Sheets, once switched on:** only if you choose to sign in. The extension then uses Google's `drive.file` permission, which lets it see only the one sheet it creates, nothing else in your Drive.
- **Delete** removes one capture, and **Clear list** removes them all. Removing the extension removes everything it stored.

Permissions it asks for: `activeTab` and `scripting` (read the page you clicked on), `storage` (keep your list), and `identity` (Google sign-in, used only if Sheets is switched on and you choose it). Access to `courtlistener.com` is optional: Chrome asks only when you turn on Look up.

---

## Install

Sectionmark isn't in a browser store yet. To install it from this repo:

1. On this repo's GitHub page, click **Code**, then **Download ZIP**, and unzip it somewhere it can stay.
2. In Chrome, open `chrome://extensions`.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose the **extension** folder inside the unzipped folder.
5. Click the puzzle-piece icon in the toolbar and pin **Sectionmark**.
6. Open a case on CourtListener and click the icon, or press **Alt+Shift+C**.

If you move the folder, Chrome loses the extension; load it again from the new place. After you download a newer version, click the reload arrow on the extension's card in `chrome://extensions`.

**Firefox:** there is a package for version 140 and later, not published yet. It has everything but Google Sheets. How to build and try it: [docs/firefox.md](docs/firefox.md).

---

## Google Sheets (optional, switched off)

The code to save each capture to a "Sectionmark" sheet in your own Google Drive is in `extension/src/sheets.js`. It needs a Google OAuth client ID, which the project owner sets up once. Until then the popup says it isn't set up, and everything else works.

To switch it on:

1. In [Google Cloud Console](https://console.cloud.google.com/), make a project and turn on the **Google Sheets API**.
2. Set up the OAuth consent screen with only the `https://www.googleapis.com/auth/drive.file` scope.
3. Make an OAuth client of type **Chrome Extension**, using the extension's ID from `chrome://extensions`.
4. An unpacked extension's ID changes if its folder moves, so keep the folder in one place, or add the store's public `key` to `manifest.json` once the item exists in the Chrome Web Store dashboard.
5. Replace `YOUR_CLIENT_ID.apps.googleusercontent.com` in `extension/manifest.json` with the client ID, and reload the extension.

A client ID is not a secret, but never commit a client *secret* or API key; this extension doesn't need either.

So far the Sheets code has only been run against a stand-in for Google in the tests, not against the real one.

---

## Development

No build step. The extension loads from `extension/` as it is.

```bash
npm install
npm test
```

Run these from the repo root. The tests use Node's built-in test runner with jsdom, on hand-built pages modeled on each site's structure (`test/fixtures/`). They live outside `extension/` so `node_modules` never ships with it.

To check whether the page readers still match a live site, open a case page, open Chrome DevTools (F12), paste `tools/selector-check.js` into the Console and press Enter. It only reads the page and prints a table of what each selector finds.

[SPEC.md](SPEC.md) says what version 1 does and the checklist for calling it done.

### Recording the demo clips

`tools/record-demo.mjs` records clips A–E from [docs/demo/script.md](docs/demo/script.md) on the live sites. It also checks each clip: it reads the box and compares the text with the script's "Box must show exactly" column.

```bash
node tools/record-demo.mjs                      # all five clips, live
node tools/record-demo.mjs --only D-miranda     # just one
node tools/record-demo.mjs --offline            # test the recorder on the saved pages; nothing is fetched
```

- **Browser:** Google Chrome with its own fresh profile at `~/.config/citation-capture-demo-chrome`; your everyday profile is never used. The window is 1280 by 800 at 125% zoom, with no extensions and one bookmark, the bookmarklet from `docs/bookmarklet.html`.
- **Video:** Playwright records only the page area, because GNOME on Wayland doesn't let it film the window. The toolbar and bookmarks bar aren't in shot, so a small dot stands in for the pointer.
- **The bookmarklet:** it's run by evaluating its exact code, which skips any Content Security Policy check a real bookmark click would face.
- **Output:** `~/Videos/citation-capture-demo/<clip>.mp4`, `<clip>-frame.png` and `results.json`. Videos are never committed.
- **Stop rules:** a CAPTCHA, an unusual-traffic page or CourtListener's empty 202 bot check marks the clip "needs Owen" and keeps whatever was filmed. Each site gets two tries per run at most; after that its clips are skipped. Pass `--blocked scholar` (or `courtlistener`) when a site already blocked earlier that day, so it gets only one more try.
- **Clip A:** it holds 6 s on the box, then clicks Copy, switches to the Brief tab (`docs/demo/brief.html`) and pastes. It checks that the brief then reads "As the court held in " plus the citation, and logs the second Copy was clicked.

---

## Releasing

```bash
bin/release --dry-run 0.3.0   # try it: nothing is committed, pushed or merged
bin/release 0.3.0
```

Run it from a clean, up-to-date `master`. What it does:

1. Sets the version in `extension/manifest.json`, `package.json`, its lock file, this README and the Edge checklist, and moves the "Unreleased" entries in [CHANGELOG.md](CHANGELOG.md) under it.
2. Rebuilds the Edge package (`docs/store/edge/sectionmark-edge-<version>.zip`, replacing the old one) and the bookmarklet, then runs `npm ci` and `npm test`.
3. Checks the files in the package, its version and its size, and that it has no Google Sheets code.
4. Commits the bump on a branch, opens a pull request, merges it and pulls.
5. Prints "Your steps", with every store field's text read from `docs/store/edge/`.

If something fails or you press Ctrl+C, it undoes its edits and says where things stand. A version with no tag can be released again: `bin/release 0.2.0` adds the "Unreleased" entries to 0.2.0.

What stays with the owner: trying the package in Edge, pushing the tag, and everything in Partner Center. The script never does those.

**Only the Edge package is set up.** A Chrome Web Store package would still need a real Google client ID in `extension/manifest.json` (or the Sheets code left out, as for Edge), a Chrome listing with its own privacy answers, and screenshots.

`npm run test:release` tests the script in temporary clones with a stand-in for GitHub.

GitHub runs both sets of tests on every pull request and every push to `master` (`.github/workflows/tests.yml`), so a release's own pull request waits for them.

---

## The ROI Case

*This is an illustration, not measured data.*

A mid-size litigation firm with 10 associates averaging 2 hours per week on citation reconstruction and error correction:

- **20 hours/week** of non-billable or written-off time
- **At \$300/hr blended rate: \$6,000/week, \$312,000/year**
- **Setup time per attorney: a few minutes to install the extension**
- **Cost: $0**

---

## Alternatives

- If you want a full reference library with sharing and sync across browsers, Zotero is free and open source, and its connector saves cases from Google Scholar and Lexis+.
- If you work with legal materials across many jurisdictions or languages, Jurism builds on Zotero for that.

See [docs/competitors.md](docs/competitors.md) for a sourced comparison.

---

## Status

Version 0.2.0. It supports CourtListener and, in the code since that version, federal statutes and regulations on Cornell LII. You can type in a case, a federal statute or regulation, or a statute of any state or D.C. from any other page. Saving to Google Sheets is switched off. Install it from this repo as above; it isn't in a browser store yet. For questions or ideas, open an issue.

---

*No server. Your data. Your sheet. Your tool.*

---

<sub>**AN OAT TOOL** from [Owen's Applied Thinking](https://owensappliedthinking.com/): *Where reasoning meets the real world.*</sub>
