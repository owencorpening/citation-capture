// Citation Capture: read case details from the page you are on.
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

  const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

  function hostMatches(host, domain) {
    return host === domain || host.endsWith('.' + domain);
  }

  function detectSource(url) {
    let host = '';
    try { host = new URL(url).hostname.toLowerCase(); } catch (e) { return 'other'; }
    if (hostMatches(host, 'courtlistener.com')) return 'courtlistener';
    if (/^scholar\.google\.[a-z.]+$/.test(host)) return 'scholar';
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
  // page's h1, the court is the h4 beside it, an li reads "Citations: ...",
  // and the date filed sits at the top of the same header box.
  function scrapeCourtListener(doc) {
    const h1 = doc.querySelector('h1#case-name') || doc.querySelector('h1');
    const box = h1 ? h1.parentElement : null;
    const court = box ? text(box.querySelector('h4')) : '';
    const citeLi = Array.from(doc.querySelectorAll('li')).find((li) => /^Citations:/.test(text(li)));
    const allCitations = citeLi ? splitCitations(text(citeLi).replace(/^Citations:\s*/, '')) : [];
    const dateMatch = box ? text(box).match(MONTH_DATE) : null;
    return {
      caseName: text(h1) || cleanTitle(doc.title),
      allCitations,
      court,
      dateDecided: dateMatch ? dateMatch[0] : '',
    };
  }

  // Google Scholar case page. Not yet confirmed on a live page: Scholar sent
  // the test browser to a Google sign-in. The title is read as
  // "Case, cite - Court Year - Google Scholar".
  function scrapeScholar(doc) {
    const fromTitle = String(doc.title || '').match(/^(.+?),\s*(.+?)\s+-\s+(.+?)\s+(\d{4})\s+-\s+Google Scholar$/);
    const caseName = text(doc.querySelector('#gsl_case_name')) || (fromTitle ? fromTitle[1] : cleanTitle(doc.title));
    const ref = text(doc.querySelector('#gsl_reference'));
    const allCitations = ref ? splitCitations(ref) : fromTitle ? [fromTitle[2]] : [];
    return {
      caseName,
      allCitations,
      court: fromTitle ? fromTitle[3] : '',
      dateDecided: fromTitle ? fromTitle[4] : '',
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
    return { caseName: caseName || cleanTitle(doc.title), allCitations: [], court: '', dateDecided: '' };
  }

  function scrapePage(doc, url) {
    const source = detectSource(url);
    let data;
    try {
      if (source === 'courtlistener') data = scrapeCourtListener(doc);
      else if (source === 'scholar') data = scrapeScholar(doc);
      else data = scrapeManual(doc, source);
    } catch (e) {
      data = { caseName: cleanTitle(doc.title), allCitations: [], court: '', dateDecided: '' };
    }
    return Object.assign({ source, url, manual: !(source === 'courtlistener' || source === 'scholar') }, data);
  }

  const api = { detectSource, scrapePage, scrapeCourtListener, scrapeScholar, scrapeManual,
    splitCitations, cleanTitle, MANUAL_HOSTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CitationCaptureScrapers = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
