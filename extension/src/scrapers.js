// Sectionmark: read case details from the page you are on.
// Injected into the active tab only when you click the button or press the
// shortcut; also loaded by the tests. Reads the page, sends nothing.
(function (root) {
  'use strict';

  // Sites where the citation is typed by hand. Edit this list to add hosts.
  const MANUAL_HOSTS = {
    westlaw: ['westlaw.com'],
    lexis: ['lexis.com', 'lexisnexis.com'],
    fastcase: ['fastcase.com', 'vlex.com'],
  };

  // Case-name selectors for the typed-citation sites (from CLAUDE.md; not yet
  // confirmed on live pages). The page title is the fallback.
  const MANUAL_NAME_SELECTORS = {
    westlaw: ['.co_headtext', '#co_docHeaderTitleLine'],
    lexis: ['.titletext', 'h1.SS_DocumentTitle'],
    fastcase: ['.case-name'],
  };

  const MONTH_DATE = /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.? \d{1,2}, \d{4}(?!\d)/;

  const NAME_MAX = 2000, CITATIONS_MAX = 50; // longer than any real one: a page that isn't what it seems
  const cut = (s, max) => (s.length > max ? s.slice(0, max) + '\u2026' : s);

  // What an element says, without the code of a script or style inside it.
  function text(el) {
    if (!el) return '';
    let s = '';
    const walker = el.ownerDocument.createTreeWalker(el, 4); // text nodes
    while (walker.nextNode()) {
      if (!/^(?:SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/i.test(walker.currentNode.parentNode.nodeName)) s += walker.currentNode.data;
    }
    return s.replace(/\s+/g, ' ').trim();
  }

  // The page's title. A form or image named "title" takes the place of
  // document.title, so then the title element is read.
  function titleOf(doc) {
    const t = typeof doc.title === 'string' ? doc.title : text(doc.querySelector('head > title'));
    return cut(t, NAME_MAX);
  }

  function hostMatches(host, domain) {
    return host === domain || host.endsWith('.' + domain);
  }

  function detectSource(url) {
    let host = '';
    try { host = new URL(url).hostname.toLowerCase(); } catch (e) { return 'other'; }
    if (hostMatches(host, 'courtlistener.com')) return 'courtlistener';
    if (/^scholar\.google\.[a-z.]+$/.test(host)) return 'scholar';
    if (hostMatches(host, 'law.cornell.edu') && /^\/(uscode|cfr)\/text(\/|$)/.test(new URL(url).pathname)) return 'lii';
    for (const [source, domains] of Object.entries(MANUAL_HOSTS)) {
      if (domains.some((d) => hostMatches(host, d))) return source;
    }
    return 'other';
  }

  function splitCitations(s) {
    return String(s || '').split(/\s*[,;]\s*(?=\d)/).map((x) => x.trim()).filter(Boolean);
  }

  // Strip the site name from a page title: "Miranda v. Arizona – CourtListener.com".
  function cleanTitle(title) {
    return String(title || '')
      .replace(/\s*[|–—-]\s*(CourtListener\.com|Google Scholar|Westlaw.*|Lexis.*|Fastcase.*|vLex.*)$/i, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // CourtListener opinion page, as seen on Nov 29, 2026: the case name is the
  // page's h1, the court is the h4 beside it, one li reads "Citations: ..."
  // ("None known" on recent opinions, seen Dec 25, 2026) and
  // another "Docket Number: ..." ("Unknown" when CourtListener has none), and the date filed sits at the top of the same header box.
  function scrapeCourtListener(doc) {
    const h1 = doc.querySelector('h1#case-name') || doc.querySelector('h1');
    const box = h1 ? h1.parentElement : null;
    const court = box ? text(box.querySelector('h4')) : '';
    const items = Array.from(doc.querySelectorAll('li')).map(text);
    const cites = (items.find((t) => /^Citations:/.test(t)) || '').replace(/^Citations:\s*/, '');
    const docket = (items.find((t) => /^Docket Numbers?:/.test(t)) || '').replace(/^Docket Numbers?:\s*/, '');
    const allCitations = /^none known$/i.test(cites) ? [] : splitCitations(cites);
    const dateMatch = box ? text(box).match(MONTH_DATE) : null;
    return {
      caseName: text(h1) || cleanTitle(titleOf(doc)),
      allCitations,
      court,
      dateDecided: dateMatch ? dateMatch[0] : '',
      docketNumber: /^unknown$/i.test(docket) ? '' : docket,
    };
  }

  // Bluebook never abbreviates "United States" as a party ("US v. Microsoft Corp.").
  function partyNames(name) {
    return String(name || '').replace(/^U\.?S\.? v\./, 'United States v.').replace(/ v\. U\.?S\.?$/, ' v. United States');
  }

  // Google Scholar case page, as saved on 2026-12-01 (test/fixtures/scholar-*):
  // the title reads "Short Name, Cite - Court Year - Google Scholar", and the
  // opinion (#gs_opinion) opens with <center> lines: every citation ("17
  // Cal.3d 425 (1976)", "551 P.2d 334"), the full caption, the docket, the
  // court ("Supreme Court of California."), then the dates ("Decided June
  // 28, 2001." or a bare "November 14, 1932."). #gsl_case_name holds the full
  // caption in capitals ("BROWN ET AL. v. BOARD OF EDUCATION OF TOPEKA ET
  // AL."), so the title's short name is used instead.
  function scrapeScholar(doc) {
    const title = titleOf(doc).replace(/\s+-\s+Google Scholar$/, '');
    const parts = title.split(/\s+-\s+/);
    // The citation is the last "volume reporter page" after a comma, so a name
    // with a comma in it ("Borland Intern., Inc.") stays whole.
    const head = (parts[0] || '').match(/^(.*\S),\s*(\d+\s+\S.*?\s+\d+)$/);
    const tail = (parts[1] || '').match(/^(.*\S)\s+(\d{4})$/);
    const op = doc.querySelector('#gs_opinion');
    const lines = op ? Array.from(op.querySelectorAll('center')).slice(0, 15).map(text) : [];

    const citations = [];
    let i = 0;
    for (; i < lines.length; i++) {
      const cite = lines[i].replace(/\s*\(\d{4}\)\.?$/, '');
      if (/^\d+\s+\S.*?\s+\d+$/.test(cite)) citations.push(cite);
      else break;
    }
    const rest = lines.slice(i);
    const courtLine = rest.find((l) => /\bCourt\b/.test(l) && !MONTH_DATE.test(l));
    let date = '';
    for (const l of rest) {
      const decided = l.match(/^Decided:?\s+(.*)$/i);
      const bare = !/^(Argued|Reargued|Heard|Submitted|Filed|Rehearing)/i.test(l) && l.match(MONTH_DATE);
      if (decided && MONTH_DATE.test(decided[1])) { date = decided[1].match(MONTH_DATE)[0]; break; }
      if (bare && l.replace(/\.$/, '').trim() === bare[0]) { date = bare[0]; break; }
    }

    const ref = text(doc.querySelector('#gsl_reference'));
    const allCitations = citations.length ? citations : ref ? splitCitations(ref) : head ? [head[2]] : [];
    const caseName = head ? head[1] : text(doc.querySelector('#gsl_case_name')) || cleanTitle(titleOf(doc));
    return {
      caseName: partyNames(caseName),
      allCitations,
      court: courtLine ? courtLine.replace(/\.$/, '') : tail ? tail[1] : '',
      dateDecided: date || (tail ? tail[2] : ''),
    };
  }

  // Cornell LII's U.S. Code and C.F.R., as seen on Dec 25, 2026. A section
  // page's h1 is "42 U.S. Code § 1983 - Civil action for deprivation of rights"
  // or "29 CFR § 1604.11 - Sexual harassment."; a C.F.R. part's is "29 CFR Part
  // 1604 - GUIDELINES ...". A chapter or subpart page gives the title only. An
  // appendix of the U.S. Code ("28a U.S. Code ...") is cited another way, so
  // nothing is read from it. The page's year isn't read: see codeCitation in
  // format.js.
  function scrapeLii(doc, url) {
    const cfr = new URL(url).pathname.startsWith('/cfr/');
    const h1 = text(doc.querySelector('h1#page_title'));
    const title = h1.match(cfr ? /^(\d+) CFR\b/ : /^(\d+) U\.S\. Code\b/);
    const section = h1.match(cfr ? /^\d+ CFR § (\d[\w.\u2013-]*)(?: - (.+))?$/ : /^\d+ U\.S\. Code § (\d[\w\u2013-]*)(?: - (.+))?$/);
    const part = cfr && !section && h1.match(/^\d+ CFR Part (\d[\w\u2013-]*)(?: - (?!Subpart\b)(.+))?$/i);
    const found = section || part;
    return {
      type: cfr ? 'regulation' : 'statute',
      uscTitle: title ? title[1] : '',
      codeSection: found ? (part ? 'pt. ' : '') + found[1].replace(/\u2013/g, '-') : '',
      // The C.F.R. ends a section's name with a period; "etc." keeps its own.
      sectionName: ((found && found[2]) || '').replace(/(?<!\betc)(?<=[a-z]{3})\.$/, ''),
      manual: !found,
      caseName: '', allCitations: [], court: '', dateDecided: '',
    };
  }

  // Westlaw, Lexis, Fastcase: case name only; the user types the citation.
  function scrapeManual(doc, source) {
    const selectors = MANUAL_NAME_SELECTORS[source] || [];
    let caseName = '';
    for (const sel of selectors) {
      caseName = text(doc.querySelector(sel));
      if (caseName) break;
    }
    return { caseName: caseName || cleanTitle(titleOf(doc)), allCitations: [], court: '', dateDecided: '' };
  }

  function scrapePage(doc, url) {
    const source = detectSource(url);
    let data;
    try {
      if (source === 'courtlistener') data = scrapeCourtListener(doc);
      else if (source === 'scholar') data = scrapeScholar(doc);
      else if (source === 'lii') data = scrapeLii(doc, url);
      else data = scrapeManual(doc, source);
    } catch (e) {
      data = { caseName: cleanTitle(titleOf(doc)), allCitations: [], court: '', dateDecided: '' };
    }
    ['caseName', 'court', 'dateDecided', 'docketNumber', 'sectionName'].forEach((f) => { if (data[f]) data[f] = cut(data[f], NAME_MAX); });
    data.allCitations = data.allCitations.slice(0, CITATIONS_MAX).map((c) => cut(c, NAME_MAX));
    return Object.assign({ docketNumber: '', source, url, manual: !(source === 'courtlistener' || source === 'scholar') }, data);
  }

  const api = { detectSource, scrapePage, scrapeCourtListener, scrapeScholar, scrapeLii, scrapeManual,
    splitCitations, cleanTitle, MANUAL_HOSTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CitationCaptureScrapers = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
