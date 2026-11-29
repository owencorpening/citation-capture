// Citation Capture selector check.
// Paste this whole file into the Chrome DevTools console on a case page
// (Google Scholar or CourtListener) and press Enter. It only reads the page.
// It never sends anything anywhere. Copy the table it prints and send it back.
(() => {
  const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  const rows = [];
  const tryIt = (field, how, fn) => {
    let value = '';
    try { value = fn() || ''; } catch (e) { value = 'error: ' + e.message; }
    rows.push({ field, 'selector tried': how, 'value found': value ? String(value).slice(0, 120) : 'none' });
  };

  tryIt('page', 'location.hostname', () => location.hostname);
  tryIt('title', 'document.title', () => document.title);

  // Google Scholar: selectors from CLAUDE.md (not yet confirmed on a live page).
  tryIt('case name', '#gsl_case_name', () => text(document.querySelector('#gsl_case_name')));
  tryIt('citation', '#gsl_reference', () => text(document.querySelector('#gsl_reference')));
  tryIt('header lines', '#gs_opinion center', () =>
    [...document.querySelectorAll('#gs_opinion center')].slice(0, 4).map(text).join(' | '));

  // CourtListener: CLAUDE.md selectors, then the page structure seen on Nov 29, 2026.
  tryIt('case name', 'h1#case-name', () => text(document.querySelector('h1#case-name')));
  tryIt('citation', '.citations', () => text(document.querySelector('.citations')));
  tryIt('case name', 'first h1', () => text(document.querySelector('h1')));
  tryIt('court', 'first h4 after the h1', () => {
    const h1 = document.querySelector('h1');
    return h1 && h1.parentElement ? text(h1.parentElement.querySelector('h4')) : '';
  });
  tryIt('citation', 'li starting "Citations:"', () => {
    const li = [...document.querySelectorAll('li')].find((x) => /^Citations:/.test(text(x)));
    return li ? text(li).replace(/^Citations:\s*/, '') : '';
  });
  tryIt('date', 'first date near the h1', () => {
    const h1 = document.querySelector('h1');
    const box = h1 && h1.parentElement ? text(h1.parentElement) : '';
    const m = box.match(/\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.? \d{1,2}, \d{4}(?!\d)/);
    return m ? m[0] : '';
  });

  // Any site: citation meta tags and JSON-LD.
  tryIt('meta tags', 'meta[name^="citation_"]', () =>
    [...document.querySelectorAll('meta[name^="citation_"]')].map((m) => m.name + '=' + m.content).join(' | '));
  tryIt('JSON-LD', 'script[type="application/ld+json"]', () =>
    [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent.slice(0, 80)).join(' | '));

  console.table(rows);
  return 'Citation Capture selector check done: ' + rows.length + ' rows';
})();
