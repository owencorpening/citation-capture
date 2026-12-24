// Sectionmark: looks one citation up on CourtListener, with the user's own
// token. Off until they paste one. The only thing sent is the citation (volume,
// reporter and page), to courtlistener.com, when they click Look up.
// API: https://wiki.free.law/c/courtlistener/help/api/rest/v4/citation-lookup
// (read 2026-12-24).
(function (root) {
  'use strict';
  const { squish, normalizeCitation, bluebookCaseName, yearOf } = root.CitationFormat;
  const SITE = 'https://www.courtlistener.com';
  const API = SITE + '/api/rest/v4/citation-lookup/';
  const ACCESS = { origins: [SITE + '/*'] };
  const KEY = 'courtListenerToken';
  const TIMEOUT_MS = 15000;
  const SAVING = ' You can still save this case.';

  async function token() { return (await chrome.storage.local.get(KEY))[KEY] || ''; }

  // On means a token and the browser's permission. One without the other (the
  // user said no, or took the permission away in the browser) is cleaned up.
  async function isOn() {
    const [t, allowed] = await Promise.all([token(), chrome.permissions.contains(ACCESS)]);
    if (t && !allowed) await chrome.storage.local.remove(KEY);
    return !!t && allowed;
  }

  // Call this straight from the click: the browser asks only then. The token is
  // stored first because the question can close the popup.
  async function turnOn(text) {
    const t = squish(text).replace(/^Token /i, '');
    if (!/^[A-Za-z0-9]{20,100}$/.test(t)) return { on: false, message: "That doesn't look like a CourtListener token. Copy it again from your profile page." };
    const stored = chrome.storage.local.set({ [KEY]: t });
    const allowed = await chrome.permissions.request(ACCESS).catch(() => false);
    await stored;
    if (allowed) return { on: true, message: 'Look up is on.' };
    await chrome.storage.local.remove(KEY);
    return { on: false, message: 'Look up stays off: it needs your permission to reach courtlistener.com. The token was not kept.' };
  }

  async function turnOff() {
    await chrome.storage.local.remove(KEY);
    await chrome.permissions.remove(ACCESS);
  }

  // "384 us 436, 444 (1966)" -> "384 U.S. 436". '' unless the text starts with a
  // volume, reporter and page, so a case name typed in the box is never sent.
  function citationOnly(text) {
    const m = squish(text).match(/^(\d{1,4}) ([A-Za-z][A-Za-z0-9.'\u2019& ]{0,40}?) (\d{1,7})(?=$|[\s,.;(*])/);
    return !m || /\bvs?\b/i.test(m[2]) ? '' : normalizeCitation(m[0]);
  }

  function clock(iso) {
    const d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }

  function link(path) {
    try {
      const u = new URL(path, SITE);
      return path && u.origin === SITE ? u.href : '';
    } catch (e) { return ''; }
  }

  // Resolves, and never throws, to one of:
  //   { kind: 'found', citation, matches: [{ name, year, url }] }
  //   { kind: 'none', citation }
  //   { kind: 'problem', message }
  async function lookUp(text, tok, fetchFn) {
    const problem = (message) => ({ kind: 'problem', message });
    const citation = citationOnly(text);
    if (!citation) return problem('Look up needs a volume, reporter and page, like 384 U.S. 436. Nothing was sent.');
    if (!tok) return problem('Look up is off. Nothing was sent.');
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), TIMEOUT_MS);
    try {
      const res = await fetchFn(API, {
        method: 'POST',
        headers: { Authorization: 'Token ' + tok },
        body: new URLSearchParams({ text: citation }),
        credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer',
        signal: stop.signal,
      });
      if (res.status === 401 || res.status === 403) return problem("CourtListener didn't accept your token. Remove it below and paste it again." + SAVING);
      if (res.status === 429) {
        const when = clock((await res.json().catch(() => ({}))).wait_until);
        return problem("You've reached CourtListener's limit for now. Try again " + (when ? 'after ' + when : 'later') + '.' + SAVING);
      }
      if (!res.ok) return problem('CourtListener had a problem (error ' + res.status + '). Try again later.' + SAVING);
      return read(await res.json(), citation);
    } catch (e) {
      if (stop.signal.aborted) return problem("CourtListener didn't answer in time. Try again later." + SAVING);
      if (e instanceof SyntaxError) return problem("Sectionmark couldn't read CourtListener's reply." + SAVING);
      return problem("Couldn't reach CourtListener. Check your connection." + SAVING);
    } finally {
      clearTimeout(timer);
    }
  }

  function read(reply, citation) {
    if (!Array.isArray(reply)) throw new SyntaxError('not a list');
    const matches = [];
    reply.flatMap((r) => (r && r.clusters) || []).forEach((c) => {
      const m = { name: squish(c.case_name || c.case_name_full), year: yearOf(c.date_filed), url: link(c.absolute_url) };
      if (!matches.some((x) => x.name === m.name && x.year === m.year && x.url === m.url)) matches.push(m);
    });
    if (matches.length) return { kind: 'found', citation, matches };
    if (reply.some((r) => r && r.status === 404)) return { kind: 'none', citation };
    return { kind: 'problem', message: "CourtListener couldn't look up " + citation + '. It covers reported cases, not statutes or journals.' + SAVING };
  }

  // Whether what the user typed differs from a match. An empty box doesn't.
  function differs(typed, match) {
    const plain = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const sameName = plain(typed.name) === plain(match.name) || plain(bluebookCaseName(typed.name)) === plain(bluebookCaseName(match.name));
    return !!(typed.name && !sameName) || !!(typed.year && match.year && typed.year !== match.year);
  }

  root.CitationLookup = { TIMEOUT_MS, token, isOn, turnOn, turnOff, citationOnly, lookUp, differs };
})(globalThis);
