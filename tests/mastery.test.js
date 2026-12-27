// node --test tests/   A chapter's right count, the Mastered test and its days.
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../mastery.js');

const CH = 'chem11-01', qs = [...Array(20)].map((_, i) => ({ id: 'a' + i, pid: 'old' })), ids = qs.map(q => q.id);
const items = (list, r = 'c') => list.map(id => ({ id, r }));
const run = (list, r, x) => ({ kind: 'practice', chapterId: CH, items: items(list, r), ...x });
const mt = (day, right, n = 10, x) => ({ kind: 'practice', chapterId: CH, mt: 'full', day, known: ['old'], correct: right, items: ids.slice(0, n).map((id, i) => ({ id, r: i < right ? 'c' : 'w' })), ...x });
const state = (tests, today, q = qs, right = new Set(q.map(x => x.id))) => M.state(tests, CH, q, right, today);

test('right counts only in the chapter’s own Practice', () => {
  assert.deepEqual([...M.rights([run(['a0', 'a1'])])], ['a0', 'a1']);
  for (const t of [{ kind: 'review' }, { kind: 'real' }, { kind: 'practice', label: 'Practice, Chemistry' }, { kind: 'practice', revisit: 1 }, { kind: 'practice', chapterId: CH, mt: 'full' }])
    assert.equal(M.rights([{ ...t, items: items(['a0']) }], null, new Set(['Solutions'])).size, 0, JSON.stringify(t));
  assert.equal(M.rights([{ kind: 'practice', label: 'Practice, Solutions', items: items(['a0']) }], null, new Set(['Solutions'])).size, 1);
});

test('wrong or skipped anywhere takes it off; clearing it in Review does not bring it back, Practice does', () => {
  for (const t of [run(['a0'], 'w'), run(['a0'], 's'), { kind: 'real', items: items(['a0'], 'w') }, mt('2026-01-01', 0, 1)]) {
    const L = [run(['a0']), t, { kind: 'review', items: items(['a0']) }];
    assert.equal(M.rights(L).size, 0);
    assert.equal(M.rights([...L, run(['a0'])]).size, 1);
  }
  // never reached, or a spare Section B question: not sent to Review, so nothing changes
  assert.equal(M.rights([run(['a0']), { kind: 'real', items: [{ id: 'a0', r: 's', nr: 1 }] }, { kind: 'real', items: [{ id: 'a0', r: 's', ne: 1 }] }]).size, 1);
  // the open run counts as it goes
  assert.deepEqual([...M.rights([run(['a0'])], { kind: 'practice', chapterId: CH, res: { a0: { r: 'w' }, a1: { r: 'c' } } })], ['a1']);
});

test('the pass mark is 90%, rounded up', () => {
  assert.deepEqual([47, 124, 12, 10, 9, 5, 1].map(M.need), [43, 112, 11, 9, 9, 5, 1]);
});

test('the test opens when every question is right, with the whole chapter', () => {
  const s = state([], '2026-01-01');
  assert.equal(s.test, 'full'); assert.equal(s.size, 20); assert.equal(s.was, false); assert.equal(s.retest, false);
  assert.equal(M.pick(s, qs, a => a.slice()).length, 20);
  assert.equal(state([], '2026-01-01', qs, new Set(ids.slice(1))).test, null);
  assert.equal(state([], '2026-01-01', []).test, null);
});

test('Mastered lasts 14, 30, then 60 days', () => {
  const T = [mt('2026-01-01', 9)];
  let s = state(T, '2026-01-01');
  assert.ok(s.live); assert.equal(s.until, '2026-01-15'); assert.equal(s.days, 14); assert.equal(s.test, null);
  assert.equal(state(T, '2026-01-14').test, null);
  s = state(T, '2026-01-15'); assert.ok(s.live && s.due); assert.equal(s.test, 'full');
  s = state(T, '2026-01-16'); assert.ok(!s.live && s.was && s.retest); assert.equal(s.test, 'full'); assert.equal(s.size, 20);
  T.push(mt('2026-01-15', 10)); assert.equal(state(T, '2026-01-15').until, '2026-02-14');
  T.push(mt('2026-02-14', 10)); assert.equal(state(T, '2026-02-14').until, '2026-04-15');
  T.push(mt('2026-04-15', 10)); assert.equal(state(T, '2026-04-15').of, 60);
});

test('a fail takes the label away, waits a day and starts again at 14', () => {
  const T = [mt('2026-01-01', 9), mt('2026-01-15', 8)];
  let s = state(T, '2026-01-15'); assert.ok(!s.live && s.wait); assert.equal(s.test, null);
  s = state(T, '2026-01-16'); assert.equal(s.star, 1); assert.equal(s.test, 'full'); assert.equal(s.retest, false); assert.equal(s.size, 20);
  T.push(mt('2026-01-16', 9)); assert.equal(state(T, '2026-01-16').of, 14);
});

test('new questions: right once, then a test of all of them; the date stays', () => {
  const now = [...qs, ...[...Array(12)].map((_, i) => ({ id: 'n' + i, pid: 'new' }))], T = [mt('2026-01-01', 9)];
  let s = state(T, '2026-01-05', now, new Set(ids)); assert.ok(s.live); assert.equal(s.fresh.length, 12); assert.equal(s.test, null);
  s = state(T, '2026-01-05', now); assert.equal(s.test, 'new'); assert.equal(s.size, 12);
  assert.deepEqual(M.pick(s, now, a => a.slice()), s.fresh);
  const small = c => ({ kind: 'practice', chapterId: CH, mt: 'new', day: '2026-01-05', known: ['old', 'new'], correct: c, items: items(s.fresh) });
  const bad = state([...T, small(10)], '2026-01-05', now); assert.ok(bad.live && bad.wait);
  assert.equal(state([...T, small(10)], '2026-01-06', now).test, 'new');
  const good = state([...T, small(11)], '2026-01-05', now); assert.equal(good.fresh.length, 0); assert.equal(good.until, '2026-01-15');
  // the label ended first: the retest has all of them
  s = state(T, '2026-01-20', now); assert.equal(s.test, 'full'); assert.equal(s.size, 32);
  const p = M.pick(s, now, a => a.slice()); assert.equal(new Set(p).size, 32); assert.ok(s.fresh.every(id => p.includes(id)));
});

test('every retest is the whole chapter', () => {
  const T = [mt('2026-01-01', 18, 20)];
  for (const [day, of] of [['2026-01-15', 30], ['2026-02-14', 60], ['2026-04-15', 60]]) {
    const s = state(T, day); assert.equal(s.test, 'full'); assert.equal(s.size, 20);
    assert.deepEqual(M.pick(s, qs, a => a.slice()).sort(), ids.slice().sort());
    T.push(mt(day, 18, 20)); assert.equal(state(T, day).of, of); assert.equal(state(T, day).star, of / 30 + 1);
  }
});

test('a chapter is done from its first Mastered pass, also after a later fail', () => {
  const n = { kind: 'practice', chapterId: 'x', mt: 'new', day: '2026-01-01', correct: 1, items: items(['a0']) };
  assert.deepEqual(M.doneDays([n, mt('2026-01-01', 8), mt('2026-01-02', 9), mt('2026-01-16', 0)]), { [CH]: '2026-01-02' });
});
