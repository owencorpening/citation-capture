# Edge Add-ons listing: Sectionmark

Paste-ready text for Partner Center. Field rules are from Microsoft's [Publish a Microsoft Edge extension](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension) (page dated 2026-11-23, read 2026-12-23), steps 5 and 7, unless another page is named.

| Field | Rule | Ours |
| --- | --- | --- |
| Extension name | Read-only; comes from `name` in the manifest. No length given on that page | Sectionmark (11 characters) |
| Short description | Read-only; comes from `description` in the manifest. No length given on that page; Chrome's manifest format, which Edge shares, allows [132 characters](https://developer.chrome.com/docs/extensions/reference/manifest/description) | 110 characters |
| Description | 250 to 10,000 characters | `bin/release` prints it |
| Search terms | At most 7 terms, 30 characters each, 21 words in all | 7 terms, 13 words |
| Logo | 1:1, 300 x 300 recommended, 128 x 128 minimum | 300 x 300 |
| Screenshots | At most 6, each 640 x 480 or 1280 x 800 | 3, each 1280 x 800 |

The [developer policies](https://learn.microsoft.com/en-us/legal/microsoft-edge/extensions/developer-policies) (1.1.2) also say a listing must not reference other browsers and must state important limitations, so the text below names no other browser and says which site is supported and which aren't.

## Extension name

```
Sectionmark
```

## Short description

Already in the package's manifest. To change it, edit `DESCRIPTION` in `tools/build-edge.js`, rebuild and upload again.

```
One-click case citation logging for legal research, tagged to your matter. Your captures stay in your browser.
```

## Description

**OWEN:** the state statutes line, the UK cases, UK Acts, Canadian cases and Australian cases lines, and "the University of Oxford" near the end, are a draft to check. The package in this folder doesn't have the feature until the next release, so don't paste them before then.

```
Log every case the moment you find it, tagged to the matter you're working on.

Sectionmark is a free tool for legal research. Open a case, click the Sectionmark button, and it reads the case name, citation, court and date into a box you can edit. Press Save and the case joins a list in your browser, tagged with your current matter and section.

WHAT IT DOES
• Reads the case details from the page, only when you open it
• Shows a Bluebook-style citation as you go, for you to check before you file
• Tags each case with the matter and section you type, and remembers them until you change them
• Copies the citation with one click
• Keeps a passage you selected on the page, with its page number on CourtListener opinions that show page breaks
• Keeps up to 500 cases in a full list you can edit, filter by matter, copy or delete from, and asks before it drops any
• Exports the whole list as a CSV file you can open in a spreadsheet

WHERE IT WORKS
• Supported: CourtListener case pages. Fills in the case name, citation, court and date. Tested on live case pages.
• Supported: U.S. Code section pages on Cornell LII. Fills in the title, section and section name, and drafts a citation such as 42 U.S.C. § 1983. You add a year if it needs one.
• Supported: C.F.R. section and part pages on Cornell LII. Drafts a citation such as 29 C.F.R. § 1604.11. Appendices are typed by you. State regulations are not covered.
• Federal Register rules, proposed rules and notices, typed or pasted by you on any page: drafts a citation such as Rates for Interstate Inmate Calling Services, 85 Fed. Reg. 67,450 (Oct. 23, 2020) (to be codified at 47 C.F.R. pt. 64). No site is read.
• Any other web page: fills in the page title and link; you type the rest, for a case, a federal statute or a federal regulation.
• State statutes, typed by you on any page: the District of Columbia and every state except Arizona, Arkansas, Delaware, Idaho, Illinois, New Jersey and New Mexico. Louisiana and Nebraska are their Revised Statutes only. Drafts a citation such as Tex. Penal Code § 19.02(b)(1). Nothing is read from state sites. Other states and state regulations are not covered.
• UK cases, typed by you on any page: drafts an OSCOLA-style citation (fifth edition), such as Page v Smith [1996] AC 155 (HL). Nothing is read from UK sites.
• UK Acts and statutory instruments, typed by you on any page: drafts an OSCOLA-style citation, such as Human Rights Act 1998, s 15(1)(b).
• EU treaties, regulations, directives and decisions, typed or pasted by you on any page: drafts an OSCOLA-style citation with the Official Journal reference, and a short form for later cites. EUR-Lex is not read.
• EU and European Court of Human Rights cases, typed or pasted by you on any page: drafts an OSCOLA-style citation, such as Case C-403/03 Schempp v Finanzamt EU:C:2005:446. No EU or Strasbourg site is read.
• Australian cases, typed by you on any page: drafts a citation in the style of the free AGLC guide, such as Mabo v Queensland (No 2) (1992) 175 CLR 1, 42, or with both citations, as the Supreme Court of New South Wales and the Federal Court ask. No Australian site is read.
• Canadian cases with a neutral citation, typed by you on any page: drafts a citation in the style of the free COAL guide, such as R v Jordan, 2016 SCC 27 at para 32, or the form with full stops that the Ontario and Nova Scotia Courts of Appeal print. CanLII is not read.
• Not supported: Google Scholar, Westlaw, Lexis and Fastcase. Some details may fill in there, but it has not been tested on those sites, so check every field.

Everything lands in an editable box first, so you can fix a detail before you save it. A typed citation is tidied for you: 384 us 436 becomes 384 U.S. 436.

PRIVATE BY DESIGN
Your captures stay on your computer. There is no server, no analytics and no ads, and the extension sends nothing to the developer. One optional feature is off until you turn it on with your own CourtListener token: Look up sends the citation, and nothing else about your work, to CourtListener when you click it. It can read a page only when you open it there.

GOOD TO KNOW
The Bluebook-style citation is a draft for you to check, not a substitute for the citation manual or your court's rules. Sectionmark is an independent tool. It is not affiliated with or endorsed by CourtListener, Cornell's Legal Information Institute, Google, Westlaw, Lexis, Fastcase, the University of Oxford or the publishers of any citation manual.

An OAT tool from Owen's Applied Thinking.
```

## Category

**Productivity.** The category list shows only after sign-in, so if that name isn't in the dropdown, pick the closest one.

## Search terms

One per box:

```
legal research
case citation
citation logger
Bluebook-style citation
case law
CourtListener
law student
```

## Links

| Field (page) | Value | Checked 2026-12-23 |
| --- | --- | --- |
| Website (Properties) | `https://owensappliedthinking.com/tools/sectionmark/` | Opens. **OWEN:** it describes the bookmarklet, not the extension, and its video still shows the old name (issue #25). The field is optional; leave it empty if you'd rather wait. |
| Support contact detail (Properties) | `https://github.com/owencorpening/citation-capture/issues` | Public repo, so anyone can read it; opening an issue needs a GitHub account. **OWEN:** use an email address instead if you prefer; it will be shown publicly. |
| Privacy Policy URL (Privacy) | `https://github.com/owencorpening/citation-capture/blob/master/PRIVACY.md` | Works once this branch is merged. |

## Images

- Logo: `docs/store/edge-logo-300.png`
- Screenshots, in this order:
  1. `screenshot-1-capture.png`: Miranda v. Arizona read into the box, docket number included
  2. `screenshot-2-state-case.png`: State v. Grant, a state case with its regional citation, and a passage selected on the page with its page number. The popup is scrolled down to Case name
  3. `screenshot-3-saved-list.png`: three cases saved to one matter, with the link to the full list, and Look up turned off. The popup is scrolled to the end

How they were made: `node tools/edge-screenshots.js`, which makes all three again in under a minute. It loads the current Edge package in Playwright's Chromium (Edge isn't installed on this machine) with an empty profile, opens the live CourtListener pages, clicks the real toolbar button and grabs the window. Last run 2026-12-24. The tab strip is cropped off to leave 1280 x 800, CourtListener's donation banner was closed with its own button, scroll bars are the kind that hide when idle, and nothing was retouched. A browser gives a popup at most 600 pixels of height and this one is taller, so 2 and 3 are scrolled. "Smith v. Jones" is a made-up matter.

**Google Sheets shot:** none, on purpose. The Edge package has no Sheets feature (see [privacy-answers.md](privacy-answers.md)). For a store whose browser supports it, once the client ID is set up: load `extension/` in a separate profile signed in to a Google account with nothing private in it, save a case, click **Save to Google Sheets**, finish the sign-in, then shoot the popup saying *Saving to the "Sectionmark" sheet in your Google Drive* at 1280 x 800, with no account name or picture in view.

Not made: the promotional tiles (440 x 280 and 1400 x 560) and a YouTube video. Both are optional.
