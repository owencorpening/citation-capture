# Live check: Google Scholar, then Justia

For issue #30. You open 20 case pages in your normal Chrome and save each one with Sectionmark. A script does the scoring.

**Now: parts 1 and 2, about 20 minutes.** Part 3 waits until Justia has a reader.

## Part 1: Google Scholar (about 15 minutes)

**Before you start**

1. Load the current `extension/` folder in Chrome (`chrome://extensions`, then the reload arrow on Sectionmark).
2. If your saved list has anything you want, click **Export CSV** to keep a copy. You don't have to clear it: the script leaves out everything that isn't on the list below.

**For each of the 20 cases**

1. Click its **Scholar** link, then click the case's title in the results. You want the page with the full opinion.
2. Press **Alt+Shift+C** (or click the Sectionmark button).
3. Click **Save**. **Don't fix anything first**, even if a field is empty or wrong. That is what's being measured.
4. Close the tab and go on to the next.

If the case isn't there, skip it. If Scholar shows "unusual traffic" or a sign-in page, stop and carry on another day; your saves are kept. Don't try to get around it.

**Then**

1. Click **Export CSV** in the popup.
2. From the repo's folder, with your file's name:

```bash
node tools/live-check.js ~/Downloads/sectionmark-2026-12-26.csv
```

It prints right, wrong and blank for each field, how many cases pass, and whether that meets 18 of 20. To keep the result:

```bash
node tools/live-check.js ~/Downloads/sectionmark-2026-12-26.csv > pilot/live-check-scholar.md
```

Then fill in its **Cause** column, or ask Claude Code to, and commit it. Don't commit the CSV: it has everything you ever saved.

A name marked wrong only because Scholar words it another way ("Dept." for "Department", say) can be added to that case's `names` in `pilot/live-cases.json`. Then run the script again.

## Part 2: save one Justia page (about 3 minutes)

Justia has no reader yet, so there is nothing to score. The reader has to be built from a real page.

1. Click any **Justia** link below, then a result on **law.justia.com** or **supreme.justia.com** that shows the case.
2. Press **Ctrl+S**. Choose **Webpage, HTML Only**.
3. Save it as `justia-<case>.html` in `test/fixtures/`, for example `justia-varnum.html`.
4. If you have another minute, do the same for one U.S. Supreme Court case (lc01 to lc04), because those are on a different part of the site and may be laid out differently.

Before committing, check that the page doesn't show your name or email, in case you were signed in. Then say on issue #30 that it's there.

## Part 3: Justia (about 15 minutes, later)

Once the reader is in, do part 1 again with the **Justia** links. The same script scores both sites, even from one CSV. Run before that, Justia gets 0 of 20, because everything but the page title is blank.

## The cases

The Justia links are Google searches limited to justia.com.

| | Case | Scholar | Justia |
|---|---|---|---|
| lc01 | Marbury v. Madison, 5 U.S. 137 (1803) | [Scholar](https://scholar.google.com/scholar?hl=en&as_sdt=2006&q=Marbury+v.+Madison%2C+5+U.S.+137) | [Justia](https://www.google.com/search?q=site%3Ajustia.com+%225+U.S.+137%22+Marbury+v.+Madison) |
| lc02 | Erie Railroad v. Tompkins, 304 U.S. 64 (1938) | [Scholar](https://scholar.google.com/scholar?hl=en&as_sdt=2006&q=Erie+Railroad+v.+Tompkins%2C+304+U.S.+64) | [Justia](https://www.google.com/search?q=site%3Ajustia.com+%22304+U.S.+64%22+Erie+Railroad+v.+Tompkins) |
| lc03 | International Shoe Co. v. Washington, 326 U.S. 310 (1945) | [Scholar](https://scholar.google.com/scholar?hl=en&as_sdt=2006&q=International+Shoe+Co.+v.+Washington%2C+326+U.S.+310) | [Justia](https://www.google.com/search?q=site%3Ajustia.com+%22326+U.S.+310%22+International+Shoe+Co.+v.+Washington) |
| lc04 | Obergefell v. Hodges, 576 U.S. 644 (2015) | [Scholar](https://scholar.google.com/scholar?hl=en&as_sdt=2006&q=Obergefell+v.+Hodges%2C+576+U.S.+644) | [Justia](https://www.google.com/search?q=site%3Ajustia.com+%22576+U.S.+644%22+Obergefell+v.+Hodges) |
| lc05 | United States v. Carroll Towing Co., 159 F.2d 169 (1947) | [Scholar](https://scholar.google.com/scholar?hl=en&as_sdt=2006&q=United+States+v.+Carroll+Towing+Co.%2C+159+F.2d+169) | [Justia](https://www.google.com/search?q=site%3Ajustia.com+%22159+F.2d+169%22+United+States+v.+Carroll+Towing+Co.) |
| lc06 | ProCD, Inc. v. Zeidenberg, 86 F.3d 1447 (1996) | [Scholar](https://scholar.google.com/scholar?hl=en&as_sdt=2006&q=ProCD%2C+Inc.+v.+Zeidenberg%2C+86+F.3d+1447) | [Justia](https://www.google.com/search?q=site%3Ajustia.com+%2286+F.3d+1447%22+ProCD%2C+Inc.+v.+Zeidenberg) |
| lc07 | Authors Guild v. Google, Inc., 804 F.3d 202 (2015) | [Scholar](https://scholar.google.com/scholar?hl=en&as_sdt=2006&q=Authors+Guild+v.+Google%2C+Inc.%2C+804+F.3d+202) | [Justia](https://www.google.com/search?q=site%3Ajustia.com+%22804+F.3d+202%22+Authors+Guild+v.+Google%2C+Inc.) |
| lc08 | Oracle America, Inc. v. Google Inc., 750 F.3d 1339 (2014) | [Scholar](https://scholar.google.com/scholar?hl=en&as_sdt=2006&q=Oracle+America%2C+Inc.+v.+Google+Inc.%2C+750+F.3d+1339) | [Justia](https://www.google.com/search?q=site%3Ajustia.com+%22750+F.3d+1339%22+Oracle+America%2C+Inc.+v.+Google+Inc.) |
| lc09 | Zubulake v. UBS Warburg LLC, 220 F.R.D. 212 (2003) | [Scholar](https://scholar.google.com/scholar?hl=en&as_sdt=2006&q=Zubulake+v.+UBS+Warburg+LLC%2C+220+F.R.D.+212) | [Justia](https://www.google.com/search?q=site%3Ajustia.com+%22220+F.R.D.+212%22+Zubulake+v.+UBS+Warburg+LLC) |
| lc10 | Kitzmiller v. Dover Area School District, 400 F. Supp. 2d 707 (2005) | [Scholar](https://scholar.google.com/scholar?hl=en&as_sdt=2006&q=Kitzmiller+v.+Dover+Area+School+District%2C+400+F.+Supp.+2d+707) | [Justia](https://www.google.com/search?q=site%3Ajustia.com+%22400+F.+Supp.+2d+707%22+Kitzmiller+v.+Dover+Area+School+District) |
| lc11 | Palsgraf v. Long Island R.R. Co., 248 N.Y. 339 (1928) | [Scholar](https://scholar.google.com/scholar?hl=en&as_sdt=2006&q=Palsgraf+v.+Long+Island+R.R.+Co.%2C+248+N.Y.+339) | [Justia](https://www.google.com/search?q=site%3Ajustia.com+%22248+N.Y.+339%22+Palsgraf+v.+Long+Island+R.R.+Co.) |
| lc12 | Escola v. Coca Cola Bottling Co., 24 Cal. 2d 453 (1944) | [Scholar](https://scholar.google.com/scholar?hl=en&as_sdt=2006&q=Escola+v.+Coca+Cola+Bottling+Co.%2C+24+Cal.+2d+453) | [Justia](https://www.google.com/search?q=site%3Ajustia.com+%2224+Cal.+2d+453%22+Escola+v.+Coca+Cola+Bottling+Co.) |
| lc13 | Lucy v. Zehmer, 196 Va. 493 (1954) | [Scholar](https://scholar.google.com/scholar?hl=en&as_sdt=2006&q=Lucy+v.+Zehmer%2C+196+Va.+493) | [Justia](https://www.google.com/search?q=site%3Ajustia.com+%22196+Va.+493%22+Lucy+v.+Zehmer) |
| lc14 | Kerrigan v. Commissioner of Public Health, 289 Conn. 135 (2008) | [Scholar](https://scholar.google.com/scholar?hl=en&as_sdt=2006&q=Kerrigan+v.+Commissioner+of+Public+Health%2C+289+Conn.+135) | [Justia](https://www.google.com/search?q=site%3Ajustia.com+%22289+Conn.+135%22+Kerrigan+v.+Commissioner+of+Public+Health) |
| lc15 | Varnum v. Brien, 763 N.W.2d 862 (2009) | [Scholar](https://scholar.google.com/scholar?hl=en&as_sdt=2006&q=Varnum+v.+Brien%2C+763+N.W.2d+862) | [Justia](https://www.google.com/search?q=site%3Ajustia.com+%22763+N.W.2d+862%22+Varnum+v.+Brien) |
| lc16 | In Re Quinlan, 70 N.J. 10 (1976) | [Scholar](https://scholar.google.com/scholar?hl=en&as_sdt=2006&q=In+Re+Quinlan%2C+70+N.J.+10) | [Justia](https://www.google.com/search?q=site%3Ajustia.com+%2270+N.J.+10%22+In+Re+Quinlan) |
| lc17 | Boyles v. Kerr, 855 S.W.2d 593 (1993) | [Scholar](https://scholar.google.com/scholar?hl=en&as_sdt=2006&q=Boyles+v.+Kerr%2C+855+S.W.2d+593) | [Justia](https://www.google.com/search?q=site%3Ajustia.com+%22855+S.W.2d+593%22+Boyles+v.+Kerr) |
| lc18 | Baker v. State, 170 Vt. 194 (1999) | [Scholar](https://scholar.google.com/scholar?hl=en&as_sdt=2006&q=Baker+v.+State%2C+170+Vt.+194) | [Justia](https://www.google.com/search?q=site%3Ajustia.com+%22170+Vt.+194%22+Baker+v.+State) |
| lc19 | Grimshaw v. Ford Motor Co., 119 Cal. App. 3d 757 (1981) | [Scholar](https://scholar.google.com/scholar?hl=en&as_sdt=2006&q=Grimshaw+v.+Ford+Motor+Co.%2C+119+Cal.+App.+3d+757) | [Justia](https://www.google.com/search?q=site%3Ajustia.com+%22119+Cal.+App.+3d+757%22+Grimshaw+v.+Ford+Motor+Co.) |
| lc20 | Hoffman v. Jones, 280 So. 2d 431 (1973) | [Scholar](https://scholar.google.com/scholar?hl=en&as_sdt=2006&q=Hoffman+v.+Jones%2C+280+So.+2d+431) | [Justia](https://www.google.com/search?q=site%3Ajustia.com+%22280+So.+2d+431%22+Hoffman+v.+Jones) |

Names, citations, courts and years are from CourtListener, read 2026-12-25. Each case's page there is in [live-cases.json](live-cases.json).
