// Sectionmark: read the passage selected on the page, and the page numbers
// around it. Injected with scrapers.js, only when you open Sectionmark; also
// loaded by the tests. Reads the page, sends nothing, and never looks at the
// scroll position. Which reporter the page numbers belong to is decided in
// format.js (findPincite), not here.
(function (root) {
  'use strict';

  // CourtListener's page numbers ("*444"). Its own script turns the first two
  // into the third; all are read, in case that script hasn't run.
  const MARKER = 'page-number, .star-pagination, a.page-label';
  // The small numbers that point to a footnote, and the arrow back from one.
  // The last is Cornell LII's C.F.R.; its other raised numbers, like exponents, stay.
  const NOTE_MARK = 'footnotemark, a.footnote, sup > a[href^="#"], a.jumpback, span.su:has(+ span.ftref)';
  const NOTE = 'footnote, footnote_body, div.footnote, .footnotes';
  const BLOCK = 'p, div, blockquote, li, td, h1, h2, h3, h4, h5, h6, pre, footnote, author, ' +
    'span.heading, span.chapeau'; // the last two are Cornell LII's, each on its own line there
  const MAX_QUOTE = 10000;

  const FOLLOWING = 4, PRECEDING = 2; // Node.compareDocumentPosition
  const isAfter = (a, b) => !!(b.compareDocumentPosition(a) & FOLLOWING);
  const isBefore = (a, b) => !!(b.compareDocumentPosition(a) & PRECEDING);

  // The selected text, one piece per text node, page numbers and footnote marks left out.
  function pieces(range) {
    const top = range.commonAncestorContainer;
    const doc = top.ownerDocument || top;
    const walker = doc.createTreeWalker(top, 4); // text nodes
    const out = [];
    let notes = false;
    for (let n = top.nodeType === 3 ? top : walker.nextNode(); n; n = n === top ? null : walker.nextNode()) {
      if (!range.intersectsNode(n)) continue;
      const from = n === range.startContainer ? range.startOffset : 0;
      const to = n === range.endContainer ? range.endOffset : n.data.length;
      const el = n.parentElement;
      if (from >= to || !el || el.closest('script, style')) continue;
      if (el.closest(MARKER)) { out.push({ marker: true }); continue; }
      if (el.closest(NOTE_MARK)) { if (n.data.trim()) notes = true; continue; }
      out.push({ node: n, el, text: n.data.slice(from, to) });
    }
    return { out, notes };
  }

  function join(list) {
    let s = '';
    let last = null;
    let marker = false;
    for (const p of list) {
      if (p.marker) { marker = true; continue; }
      const newBlock = last && last.el.closest(BLOCK) !== p.el.closest(BLOCK);
      // "in*445the" had its space inside the page number; "consti-*445tutional" didn't.
      const lostSpace = marker && /[^\s-]$/.test(s) && /^[^\s.,;:!?)\]’”]/.test(p.text);
      s += (newBlock || lostSpace ? ' ' : '') + p.text;
      last = p;
      marker = false;
    }
    return s.replace(/\s+/g, ' ').trim();
  }

  function label(m) {
    if (/P/.test(m.getAttribute('number') || '')) return ''; // a second numbering CourtListener hides
    const raw = [m.getAttribute('pagescheme') && m.getAttribute('number'), m.getAttribute('data-label'), m.getAttribute('label'), m.textContent].find((v) => v !== null && v !== undefined);
    return String(raw).replace(/^\s*\*?\s*(?:Page\s+)?/, '').trim();
  }

  // The page numbers on the page, one group per numbering CourtListener tells
  // apart. first: where that numbering starts. start and end: the selection's
  // pages. problem: why start and end can't be trusted.
  function pageGroups(doc, opinion, first, last) {
    const all = Array.from((opinion.closest('#opinion') || doc).querySelectorAll(MARKER))
      .map((el) => ({ el, label: label(el), key: el.getAttribute('data-citation-index') || el.getAttribute('citation-index') || '',
        note: !!el.closest(NOTE) }))
      .filter((m) => m.label);
    return [...new Set(all.map((m) => m.key))].map((key) => {
      const mine = all.filter((m) => m.key === key);
      const body = mine.filter((m) => !m.note);
      const num = (m) => (/^\d+$/.test(m.label) ? Number(m.label) : NaN);
      const pages = body.map(num);
      const group = { first: pages.length ? pages[0] : null, start: null, end: null, problem: '' };
      // Numbers that go down, or aren't numbers, can be two reporters mixed together.
      if (!pages.length || pages.some((p, i) => Number.isNaN(p) || p < pages[i - 1])) return { ...group, problem: 'mixed' };
      const before = body.filter((m) => isBefore(m.el, first));
      const prior = before[before.length - 1];
      // A page that starts in another opinion on the page may have ended in its footnotes.
      if (!prior || !opinion.contains(prior.el)) return { ...group, problem: 'none' };
      const inside = body.filter((m) => isAfter(m.el, first) && isBefore(m.el, last));
      const next = body.find((m) => isAfter(m.el, last));
      const run = [prior, ...inside, ...(next ? [next] : [])].map(num);
      // *444 then *446: the start of 445 isn't marked, so it could be either page.
      const hidden = mine.some((m) => m.note && !(num(m) <= run[0]) && isAfter(m.el, prior.el) && isBefore(m.el, last));
      if (hidden || run.some((p, i) => i && p > run[i - 1] + 1)) return { ...group, problem: 'gap' };
      return { ...group, start: run[0], end: run[inside.length] };
    });
  }

  // The heading CourtListener puts over an opinion that isn't the court's:
  // "Dissent by Harlan". '' for the lead opinion, or when there's no heading.
  function separateOpinion(opinion) {
    for (let el = opinion; el && el.id !== 'opinion'; el = el.parentElement) {
      for (let sib = el.previousElementSibling; sib; sib = sib.previousElementSibling) {
        if (!sib.matches('.opinion-section-title')) continue;
        const heading = sib.textContent.replace(/\s+/g, ' ').trim();
        // Only the kind counts, not the judge's name after "by".
        return /dissent|concur|in part/i.test(heading.replace(/ by .*$/, '')) ? heading : '';
      }
    }
    return '';
  }

  // null when nothing is selected. where: 'opinion', 'footnote', 'outside' (not
  // in an opinion), 'several' (more than one opinion), 'long', or 'other' (not
  // CourtListener, so no page numbers are read).
  function readSelection(doc, source) {
    const sel = doc.getSelection ? doc.getSelection() : null;
    if (!sel || sel.rangeCount !== 1 || sel.isCollapsed) return null;
    const { out, notes } = pieces(sel.getRangeAt(0));
    const quote = join(out);
    if (!quote) return null;
    const none = { quote: '', notes: false, heading: '', groups: [] };
    if (quote.length > MAX_QUOTE) return { ...none, where: 'long' };
    if (source !== 'courtlistener') return { ...none, quote, notes, where: 'other' };
    const said = out.filter((p) => !p.marker && p.text.trim());
    const opinions = new Set(said.map((p) => p.el.closest('.subopinion-content')));
    if ([...opinions].filter(Boolean).length > 1) return { ...none, where: 'several' };
    if (opinions.has(null)) return { ...none, where: 'outside' };
    const [opinion] = opinions;
    const heading = separateOpinion(opinion);
    if (said.some((p) => p.el.closest(NOTE))) return { ...none, quote, notes, heading, where: 'footnote' };
    return { quote, notes, heading, where: 'opinion', groups: pageGroups(doc, opinion, said[0].node, said[said.length - 1].node) };
  }

  const api = { readSelection };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CitationCaptureSelection = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
