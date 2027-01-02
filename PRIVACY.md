# Sectionmark privacy policy

*Last updated: December 25, 2026*

This policy covers the Sectionmark browser extension published at Microsoft Edge Add-ons. Sectionmark is made by Owen Corpening (Owen's Applied Thinking).

**In short:** Sectionmark keeps what you capture on your own computer. It has no server, no analytics and no ads, and it sends nothing to the developer. One optional feature, off until you turn it on, sends a citation to CourtListener when you click **Look up**.

## What it reads, and when

Only the tab you are looking at, and only when you open Sectionmark by clicking its button or using its keyboard shortcut. From that page it reads the case name, citations, court, decision date, docket number, page title and page address. On a U.S. Code or C.F.R. page at Cornell LII it reads the title, section and section name instead. If you selected a passage first, it also reads that passage and the page numbers in the opinion. It can't read pages in the background.

## What it stores, and where

These are stored on your computer, in Microsoft Edge's extension storage:

- **Each case, statute or regulation you save:** the case name, citations, court, date and docket number (or the statute's or regulation's title, section, section name and year, and for a state statute the state, subject code and publisher, or a UK case's neutral citation, law report, court, date, and paragraph or page, or a Canadian or Australian case's neutral citation, law report, page or paragraph, and form, or a UK Act's or statutory instrument's title, year, number and part), the quote and its page if there is one, the page address, the time you saved it, and the matter and section you typed. It keeps up to 500 captures.
- **The matter and section** you typed last, so they are there next time.
- **Your CourtListener token**, only if you turn on Look up. It isn't synced to other devices and isn't in the CSV.
- **Damaged entries**, only if part of your saved list can't be read: a copy of each, as it was, so nothing is lost.

Nothing about a page is stored unless you press **Save**. A Look up result is shown and never stored.

## What it shares

Nothing, unless you turn on Look up. Without it, the extension makes no network requests. The developer can't see your captures, your token or what you look up. Your data isn't sold, transferred or used for advertising.

**Look up on CourtListener** is off when you install Sectionmark. You turn it on by pasting your own CourtListener token and allowing the extension to reach courtlistener.com. Then, each time you click **Look up**, and at no other time, it sends to courtlistener.com:

- the citation: volume, reporter and page, such as "384 U.S. 436"
- your token, which tells CourtListener whose account is asking

It never sends the case name, the quote or its page, the matter, the section, the page address or your saved cases. As with any web request, CourtListener also sees your internet address and browser type. CourtListener is run by the nonprofit Free Law Project, not by us. Its [API page](https://wiki.free.law/c/courtlistener/help/api/rest/v4/citation-lookup) says the lookup "does not keep submitted data after processing is complete" (read December 24, 2026); its own privacy policy covers your account.

These actions put your data somewhere else, and only when you choose them: **Copy citation** (or **Copy** and **Copy list** in the full list) puts citations on your clipboard, and **Export CSV** saves a file to your computer. If saved entries are damaged, **Save damaged data** in the full list does too.

## Your controls

- **See it:** the latest 20 captures are in the Sectionmark window, and **All saved captures** there opens the full list; **Export CSV** gives you all of them.
- **Correct it:** **Edit** in the full list changes a saved case.
- **Delete it:** **Delete** in the full list removes one case, and **Clear list** removes every saved case. The copies of damaged entries go with **Clear list**, or with **Remove it** in the full list. Removing the extension removes everything it stored. CSV files you exported are yours to delete.
- **Change the matter or section:** edit or empty the boxes at the top.
- **Turn off Look up:** **Remove token and turn off** deletes the token and gives up access to courtlistener.com. You can also cancel the token in your CourtListener profile.

## Google Sheets

The Microsoft Edge version has no Google Sheets feature and no Google sign-in. The source code on GitHub has an optional one, which is switched off. If a later Edge version adds it, this policy will be updated first.

## Changes and questions

Changes to this policy are made on this page, with a new date at the top. For questions, open an issue at <https://github.com/owencorpening/citation-capture/issues>. Issues are public, so leave out client and matter details.
