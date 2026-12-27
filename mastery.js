/* Ascension: when a chapter's question counts as right, and when the chapter is Mastered.
   Pure functions: no DOM, no clock, so `node --test tests/` can check them. Nothing is stored here: everything is read from
   the finished tests (S.tests), so two synced browsers always agree.

   Rules:
   - A question counts as right once it is answered right in its chapter's own Practice. A right answer in Review, in a paper
     or in any other practice does not count. Whatever sends it to Review (wrong or skipped, anywhere) takes it off again.
   - All right: the Mastered test opens. The whole chapter, 90% to pass.
   - A pass earns Mastered for 14 days, the next pass in a row 30, then 60 every time. The retest opens on the last day
     and is the whole chapter again, 90% to pass. The chapter stays done from its first pass.
   - A fail takes the label away and the days start again at 14. The next test opens the day after.
   - Questions from papers added since the last pass are new: each right once, then a test of all of them, 90% to pass.
     The label and its date stay as they are. If the label ends first, the retest includes every new question. */
(function (root) {
  'use strict';
  const M = { DAYS: [14, 30, 60], PASS: 90 };
  const SC = root.StudyCore || require('./study-core.js');

  M.need = n => Math.ceil(n * M.PASS / 100);
  M.passed = t => t.correct >= M.need(t.items.length);

  // the ids that count as right now; `practice` is the open run, `titles` the chapter titles (older runs carry only their label)
  M.rights = (tests, practice, titles) => {
    const ok = new Set(), own = t => t.kind === 'practice' && !t.mt && !!(t.chapterId || (titles && String(t.label).startsWith('Practice, ') && titles.has(t.label.slice(10))));
    (tests || []).forEach(t => {
      const mine = own(t);
      (t.items || []).forEach(it => {
        if (it.r === 'c') { if (mine) ok.add(it.id); }
        else if (t.kind !== 'review' && !it.ne && !it.nr) ok.delete(it.id);
      });
    });
    if (practice && own(practice)) Object.entries(practice.res || {}).forEach(([id, r]) => r.r === 'c' ? ok.add(id) : ok.delete(id));
    return ok;
  };

  /* a chapter now. qs: its questions {id, pid}.
     n, right, left; live (the label shows), until, days (left), of (how long it was given for), was (mastered before);
     fresh: the new questions; test: 'full' | 'new' | null, the test open now; wait: open tomorrow; size: its questions;
     star: 1, 2 or 3, the mastery held now, or the last one held when the label is gone;
     retest: the label was earned and not lost by a fail */
  M.state = (tests, ch, qs, right, today) => {
    let level = 0, star = 0, until = null, of = 0, known = null, failed = null, failedNew = null;
    (tests || []).forEach(t => {
      if (!t.mt || t.chapterId !== ch) return;
      const ok = M.passed(t);
      if (t.mt === 'new') { if (ok) { known = [...new Set([...(known || []), ...(t.known || [])])]; failedNew = null; } else failedNew = t.day; return; }
      if (ok) { star = level = Math.min(level + 1, M.DAYS.length); of = M.DAYS[level - 1]; until = SC.addDays(t.day, of); known = t.known || []; failed = failedNew = null; }
      else { level = of = 0; until = null; failed = t.day; }
    });
    const n = qs.length, left = qs.filter(q => !right.has(q.id)), live = !!until && today <= until, due = live && today === until;
    const fresh = known ? qs.filter(q => !known.includes(q.pid)) : [];
    const days = live ? Math.round((SC.parse(until) - SC.parse(today)) / 864e5) : 0;
    let test = null, wait = false;
    if (live && !due) { if (fresh.length && fresh.every(q => right.has(q.id))) test = 'new'; wait = test && failedNew === today; }
    else if (n && !left.length) { test = 'full'; wait = failed === today; }
    if (wait) test = null;
    return { n, right: n - left.length, left: left.map(q => q.id), live, star, due, until, days, of, was: !!known, fresh: fresh.map(q => q.id), test, wait: !!wait, retest: !!until,
      size: live && !due ? fresh.length : n };
  };

  // {chapter: the day it was first Mastered}. A chapter is done from then on, also after the label ends
  M.doneDays = tests => { const d = {}; (tests || []).forEach(t => { if (t.mt === 'full' && !d[t.chapterId] && M.passed(t)) d[t.chapterId] = t.day; }); return d; };

  // the questions of the test that is open: every new one, or the whole chapter
  M.pick = (st, qs, shuffle) => shuffle(st.test === 'new' ? st.fresh : qs.map(q => q.id));

  root.MASTERY = M;
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
