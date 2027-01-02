// Messages and warnings that work without seeing the page: said once, tied to
// the box they are about, and never leaving the keyboard on a hidden button.
// Used by the popup and the full list.
(function (root) {
  'use strict';
  const F = root.CitationFormat;
  const wrong = new WeakMap(); // the box each status line is about, if any

  // Adds or takes away a note's words from what a screen reader says of a box.
  function describe(box, note, on) {
    const ids = (box.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
    if (ids.includes(note.id) === !!on) return;
    const next = on ? [...ids, note.id] : ids.filter((id) => id !== note.id);
    if (next.length) box.setAttribute('aria-describedby', next.join(' '));
    else box.removeAttribute('aria-describedby');
  }

  // Shows a warning, or hides it when there is none. The same words put in again
  // are read out again, so on each key typed they are left alone.
  function warn(note, msg) {
    if (note.textContent !== (msg || '')) note.textContent = msg || '';
    note.hidden = !msg;
  }

  // Shows a message in a line with role="status" or "alert". With a box, the
  // message is what is wrong there: the keyboard goes to it, and typing in it
  // clears the message.
  function say(line, msg, box) {
    const was = wrong.get(line);
    if (was) { was.removeAttribute('aria-invalid'); describe(was, line, false); }
    wrong.delete(line);
    line.textContent = msg || '';
    if (!box) return;
    wrong.set(line, box);
    box.setAttribute('aria-invalid', 'true');
    describe(box, line, true);
    box.addEventListener('input', () => { if (wrong.get(line) === box) say(line, ''); }, { once: true });
    box.focus();
  }

  // The boxes that fill each part missingParts() names. Any other part is a state's subject.
  const FILLS = { 'docket number': ['docketNumber'], court: ['court', 'ukCourt'], 'full date': ['dateDecided', 'regDate'], name: ['regName'], 'volume number': ['regVolume'], 'page number': ['regPage'], date: ['ukDate', 'euDate'],
    'title number': ['uscTitle', 'codeSubject'], 'section number': ['codeSection'], state: ['state'],
    'neutral citation': ['caNeutral'], 'medium neutral citation or law report': ['auNeutral', 'auReport'], 'neutral citation or law report': ['neutralCitation', 'lawReport'], title: ['lawTitle', 'euLawName'], 'number of the act': ['euLawName'], 'Official Journal reference': ['euOj'], year: ['lawYear'], 'SI number': ['lawNumber'],
    'case number and ECLI, or application number and date': ['euNumber', 'ecli'], 'case number': ['euNumber'], 'application number': ['euNumber'], ECLI: ['ecli'] };

  const check = (draft) => (F.isCode(draft) ? F.codeCheck(draft) : F.styleOf(draft) ? F.styleOf(draft).check(draft) : '');

  // Ties what a draft needs to the empty boxes, and what looks odd in it to the
  // boxes that caused it: those whose words, taken out, change the warning.
  // boxes: { field: element }, for every type; odd: the note shown for this draft, others: the ones that aren't.
  function tie(draft, boxes, { missing, odd, others = [] }) {
    const needed = F.missingParts(draft).flatMap((part) => FILLS[part] || ['codeSubject']);
    const says = check(draft);
    Object.entries(boxes).forEach(([f, box]) => {
      describe(box, missing, f in draft && needed.includes(f));
      if (odd) describe(box, odd, !!says && !!draft[f] && check({ ...draft, [f]: '' }) !== says);
      others.forEach((note) => describe(box, note, false));
    });
  }

  // Puts the keyboard on the first of these that shows, if what had it is gone.
  function keepFocus(...next) {
    const at = document.activeElement;
    if (at && at !== document.body && at.getClientRects().length) return;
    const to = next.find((e) => e.getClientRects().length);
    if (to) to.focus();
  }

  root.SectionmarkNotes = { describe, warn, say, tie, keepFocus };
})(globalThis);
