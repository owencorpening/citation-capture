<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/banner/citation-capture-readme-1280x320-dark.png">
  <img src="brand/banner/citation-capture-readme-1280x320.png" alt="Citation Capture: One-click citation logging for legal research." width="100%">
</picture>

# Citation Capture

**Every citation error is a write-off. Every missed source is a risk. This tool eliminates both.**

Citation Capture is a one-click browser tool that logs legal citations to a private Google Sheet at the moment of research — with zero friction, zero infrastructure cost, and zero data leaving your control.

Built on the same architecture used by journalists and content creators for attribution tracking, adapted for the specific demands of legal practice.

---

## The Problem It Solves

Legal research is non-linear. Attorneys and clerks jump between Westlaw, Fastcase, CourtListener, Google Scholar, and slip opinions — often across multiple matters in a single session. Citations get copied into scratch documents, sticky notes, browser tabs left open "just in case."

Then the brief is due.

- **Time lost reconstructing sources** that were found but not logged
- **Write-offs** when you can't bill for time you can't document
- **Citation errors** from transcription — wrong reporter, wrong page, wrong year
- **Malpractice exposure** from missed controlling authority that was found but lost in the shuffle

Citation Capture closes the loop at the moment of discovery, before anything gets lost.

---

## What It Does

A single click on any legal research page:

1. **Captures** case name, citation, court, date, and source URL from the page
2. **Logs** a Bluebook-style citation to your private Google Sheet
3. **Tags** the citation with the current matter and document section you're working on
4. **Confirms** with a one-line alert — then you're back to work

The entire interaction takes under two seconds.

---

## Why This Architecture

Citation Capture is a browser extension with no server behind it. This means:

- **Zero infrastructure cost** — there is nothing to host
- **Your data stays private** — citations stay in your browser, or go to a Google Sheet in your own Drive if you sign in, never to a third-party database
- **One narrow Google permission** — the extension can see only the sheet it creates, nothing else in your Drive
- **Works without Google** — copy, keep a local list, and export CSV without signing in

This is not a SaaS product. Nothing you capture ever passes through the developer.

---

## Matter Tagging

Before starting research on a new matter, type the matter and section in the extension's popup:

> Matter: `Smith v. Jones` · Section: `Argument II.A`

Every citation logged until you change it is tagged with that matter and section. Switch matters in two seconds, no context lost. Nothing about the matter leaves your browser unless you save to your own sheet.

---

## What Gets Logged

| Column | Content |
| ------ | ------- |
| A | Timestamp |
| B | Case name |
| C | Citation |
| D | Court |
| E | Date decided |
| F | Matter / document section |
| G | Source URL |
| H | Full Bluebook-style string |

---

## Planned Source Coverage

| Source | Case name | Citation | Court | Date |
| ------ | --------- | -------- | ----- | ---- |
| CourtListener | planned | planned | planned | planned |
| Google Scholar | planned | planned | planned | planned |
| Fastcase | planned | manual entry | manual entry | manual entry |
| Westlaw | planned | manual entry | manual entry | manual entry |
| Lexis | planned | manual entry | manual entry | manual entry |
| Any other page | from the page title | manual entry | manual entry | manual entry |

Everything captured lands in an editable confirm box before it is saved, so a page that changes its layout costs a few keystrokes, not a wrong citation.

---

## The ROI Case

*This is an illustration, not measured data.*

A mid-size litigation firm with 10 associates averaging 2 hours per week on citation reconstruction and error correction:

- **20 hours/week** of non-billable or written-off time
- **At \$300/hr blended rate: \$6,000/week, \$312,000/year**
- **Setup time per attorney: a few minutes to install the extension**
- **Cost: $0**

Citation errors that reach a filed brief carry additional risk that is harder to quantify and easier to avoid.

---

## Status

In development. Nothing ships yet. The browser extension is being built in `extension/`; see [SPEC.md](SPEC.md) for what version 1 does and when it counts as done.

**If you are interested in early access or want to shape the feature roadmap, open an issue or reach out directly.**

---

## Technical Overview

```text
[Toolbar button or Alt+Shift+C on a case page]
       ↓
[Reads case name, citation, court and date from the page you are on]
       ↓
[Editable confirm box, tagged with the matter and section from the popup]
       ↓
[Saved in your browser · copied · exported as CSV · or appended to your own Google Sheet]
```

---

## Install

Install will be from the Chrome Web Store once version 1 ships.

---

*Zero infrastructure. Your data. Your sheet. Your tool.*

---

<sub>**AN OAT TOOL** from [Owen's Applied Thinking](https://owensappliedthinking.com/): *Where reasoning meets the real world.*</sub>
