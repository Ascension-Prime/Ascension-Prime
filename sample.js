/* sample.js: made-up progress for "Look around first": 11th Biology, Chemistry and Physics in every stage of a chapter.
   Loaded only inside demo.js's frame, where nothing is stored. */
(function () {
  // [stage, days since its last test] or a share of the questions right
  const PLAN = {
    phy11: [['r60', 20], ['r30', 8], ['r30', 27], ['first', 3], ['first', 11], ['first', 14], ['first', 20], ['ready'], .8, .55, .3, .1, 0, 0],
    chem11: [['r60', 5], ['r30', 12], ['first', 6], ['first', 13], ['ready'], .7, .45, .2, 0, 0],
    bio11: [['r60', 41], ['r60', 9], ['r30', 4], ['r30', 22], ['first', 1], ['first', 9], ['first', 14], ['first', 19], ['ready'], .9, .65, .5, .35, .15, .05, 0, 0, 0, 0]
  };
  const now = Date.now(), T = [], sess = [], review = {}, known = [...new Set(Object.values(QS).map(q => q.pid))];
  const bank = {}; Object.values(QS).forEach(q => { const c = NEET_SYLLABUS.forQuestion(q).ch; if (c) (bank[c] = bank[c] || []).push(q.id); });
  let k = 0;
  // the moment `ago` days back, at hour h; never later than now
  const when = (ago, h) => { const d = new Date(now); d.setDate(d.getDate() - ago); d.setHours(h, (k * 7) % 60, 0, 0); return Math.min(+d, now - (30 - h) * 60000); };
  function test(ch, ids, wrong, ago, h, mt) {
    const id = 'p' + (when(ago, h) + k++), at = when(ago, h), secs = ids.length * 55, bad = new Set(ids.slice(0, wrong)), s = QS[ids[0]].s, m = NEET_SYLLABUS.chapter(ch);
    const items = ids.map(q => { const r = [].concat(QS[q].a); return { id: q, ch: bad.has(q) ? [1, 2, 3, 4].find(n => !r.includes(n)) : r[0], r: bad.has(q) ? 'w' : 'c', tm: 55, mode: 'mcq' }; });
    const c = ids.length - wrong, day = dstr(new Date(at));
    T.push({ id, kind: 'practice', label: (mt ? 'Mastered test, ' : 'Practice, ') + m.ch.title, day, at, items, score: c, max: ids.length, correct: c, wrong, skipped: 0, subj: { [s]: { c, w: wrong, s: 0 } }, dur: secs, toRev: wrong, rank: null, chapterId: ch, ...(mt ? { mt: 'full', known } : {}) });
    sess.push({ id: 's' + id, kind: 'practice', auto: true, ref: id, start: at - secs * 1000, end: at, day: dstr(new Date(at - secs * 1000)), subj: m.subject.name, chapterId: ch, productivity: 8.5 });
  }
  const study = (ch, ago, mins, kind) => { const end = when(ago, 11), m = NEET_SYLLABUS.chapter(ch); sess.push({ id: 'st' + k++, kind, start: end - mins * 60000, end, day: dstr(new Date(end - mins * 60000)), subj: m.subject.name, chapterId: ch, productivity: 8 }); };
  // a passed Mastered test, then its few wrong ones got right in Practice
  const pass = (ch, ids, ago) => { const w = Math.max(1, Math.floor(ids.length * .05)), l = shuffle(ids); test(ch, l, w, ago, 15, true); test(ch, l.slice(0, w), 0, ago, 17); };
  Object.entries(PLAN).forEach(([sid, plan]) => NEET_SYLLABUS.subjects.find(s => s.id === sid).chapters.forEach((c, i) => {
    const p = plan[i], ids = bank[c.id] || []; if (!p || !ids.length) return;
    if (typeof p === 'number') {
      const n = Math.max(1, Math.round(ids.length * p)), w = Math.min(ids.length - n, Math.ceil(n * .15)), l = ids.slice(0, n + w).reverse();
      study(c.id, 4 + i % 3, 60 + (i * 25) % 90, 'study'); test(c.id, l, w, 2 + i % 3, 15);
      l.slice(0, w).forEach(id => { review[id] = { added: addDays(today(), -(2 + i % 3)), wrong: 1, skip: 0, from: 'practice' }; });
      return;
    }
    const [stage, d = 0] = p, first = stage === 'r60' ? d + 44 : stage === 'r30' ? d + 14 : d;
    study(c.id, first + 6, 110 + (i * 20) % 80, 'study'); test(c.id, ids, 0, first + 2, 15);
    if (stage === 'ready') return;
    pass(c.id, ids, first);
    if (stage !== 'first') { study(c.id, d + (stage === 'r60' ? 31 : 1), 45, 'revision'); pass(c.id, ids, stage === 'r60' ? d + 30 : d); }
    if (stage === 'r60') pass(c.id, ids, d);
  }));
  { const ids = bank['phy11-10'] || []; study('phy11-10', 0, 95, 'study'); if (ids.length > 20) test('phy11-10', ids.slice(0, 24).reverse(), 4, 0, 16); }
  const day = today();
  S = blank();
  S.setup = { name: 'Aakash', created: day }; S.lastActive = S.lastOpenDay = day;
  S.tests = T.sort((a, b) => a.at - b.at); S.review = review;
  T.forEach(t => { const d = S.days[t.day] = S.days[t.day] || { tests: 0, answered: 0, correct: 0, rc: false, done: false }; if (t.items.length >= 50) d.tests++; d.answered += t.items.length; d.correct += t.correct; S.stats.answered += t.items.length; S.stats.correct += t.correct; S.xp += t.correct * 2; });
  StudyCore.init(S, day, now); S.study.sessions = sess.sort((a, b) => a.start - b.start);
  discInit(); ACH.forEach((a, i) => { if (achDone(a)) S.ach[a.id] = addDays(day, -(40 - i * 7 % 39)); });   // earned already, so no pop-ups
  go('today'); window.SAMPLE = 'ready';
})();
