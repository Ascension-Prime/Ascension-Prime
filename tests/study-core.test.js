// node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../study-core.js');
const N = require('../neet-syllabus.js');

const at = (ds, h, m = 0) => { const d = C.parse(ds); d.setHours(h, m, 0, 0); return d.getTime(); };
const fresh = (since = '2026-12-21') => { const S = {}; C.init(S, since, at(since, 0)); return S; };
const add = (S, ds, h0, mins, kind = 'study', productivity = 8) =>
  S.study.sessions.push({ id: 'x' + S.study.sessions.length, kind, start: at(ds, h0), end: at(ds, h0) + mins * 60e3, day: ds, productivity });

test('productivity: NEET marking for accuracy, pace capped at 1', () => {
  // 40 questions, 32 right, 8 wrong, 50 minutes
  const r = C.productivity({ c: 32, w: 8, s: 0, secs: 50 * 60, per: 60 });
  assert.equal(r.acc, 0.75);
  assert.equal(r.pace, 0.8);
  assert.equal(r.p, 7.7);
  // fast and perfect: pace stays at 1
  assert.equal(C.productivity({ c: 10, w: 0, s: 0, secs: 60, per: 60 }).p, 10);
});

test('productivity: unanswered questions count and score 0; accuracy never below 0', () => {
  const a = C.productivity({ c: 10, w: 0, s: 0, secs: 600 }), b = C.productivity({ c: 10, w: 0, s: 10, secs: 600 });
  assert.ok(b.acc < a.acc);
  assert.equal(C.productivity({ c: 0, w: 10, s: 0, secs: 600 }).acc, 0);
});

test('target: 10 h by default; lower to 4 h or more, on two days a month', () => {
  const S = fresh();
  assert.equal(C.target(S, '2026-12-21'), 600);
  assert.match(C.setTarget(S, '2026-12-21', 200, '2026-12-21'), /4 hours/);
  assert.match(C.setTarget(S, '2026-12-21', 660, '2026-12-21'), /10 hours/);
  assert.match(C.setTarget(S, '2026-12-20', 300, '2026-12-21'), /today/);
  assert.equal(C.setTarget(S, '2026-12-21', 300, '2026-12-21'), null);
  assert.equal(C.target(S, '2026-12-21'), 300);
  assert.equal(C.setTarget(S, '2026-12-22', 480, '2026-12-22'), null);
  assert.match(C.setTarget(S, '2026-12-23', 480, '2026-12-23'), /Both lowerings/);
  // a new month renews them
  assert.equal(C.setTarget(S, '2027-01-02', 480, '2027-01-02'), null);
});

test('target: changing a lowered day again is free; raising it back does not refund the lowering', () => {
  const S = fresh();
  C.setTarget(S, '2026-12-21', 300, '2026-12-21');
  assert.equal(C.setTarget(S, '2026-12-21', 240, '2026-12-21'), null);
  assert.equal(C.lowersLeft(S, '2026-12-21'), 1);
  assert.equal(C.setTarget(S, '2026-12-21', 600, '2026-12-21'), null);
  assert.equal(C.target(S, '2026-12-21'), 600);
  assert.equal(C.lowersLeft(S, '2026-12-21'), 1);
});

test('bubble 1: finished sessions reach the target; the running one does not count', () => {
  const S = fresh(), ds = '2026-12-21';
  add(S, ds, 6, 300); add(S, ds, 12, 290);
  assert.equal(C.bubble1(S, ds), false);
  C.start(S, { kind: 'study', now: at(ds, 18) });
  assert.equal(C.bubble1(S, ds), false);
  assert.ok(C.minutesOn(S, ds, at(ds, 18, 30)) > 600);  // the screen shows it
  assert.equal(C.holdDay(S, ds), true);
  C.finish(S, { now: at(ds, 18, 30), productivity: 7 });
  assert.equal(C.bubble1(S, ds), true);
  assert.equal(C.pct(true, false), 50);
  assert.equal(C.pct(true, true), 100);
  assert.equal(C.pct(false, false), 0);
});

test('sessions: one at a time; a session belongs to the day it started', () => {
  const S = fresh(), ds = '2026-12-21';
  assert.ok(C.start(S, { kind: 'study', now: at(ds, 23, 30) }));
  assert.equal(C.start(S, { kind: 'practice', auto: true, now: at(ds, 23, 40) }), 'busy');
  const r = C.finish(S, { now: at('2026-12-22', 0, 30), productivity: 6 });
  assert.equal(r.session.day, ds);
  assert.equal(C.minutesOn(S, ds), 60);
  assert.equal(C.minutesOn(S, '2026-12-22'), 0);
});

test('sessions: Study and Revision under 20 minutes are discarded; automatic ones of any length are kept', () => {
  const S = fresh(), ds = '2026-12-21';
  C.start(S, { kind: 'study', now: at(ds, 9) });
  assert.equal(C.finish(S, { now: at(ds, 9, 19), productivity: 9 }).discarded, true);
  C.start(S, { kind: 'study', now: at(ds, 10) });
  assert.equal(C.finish(S, { now: at(ds, 10, 25), kind: 'revision', productivity: 9 }).session.kind, 'revision');
  C.start(S, { kind: 'practice', auto: true, now: at(ds, 11) });
  assert.ok(C.finish(S, { now: at(ds, 11, 4), productivity: 8 }).session);
  C.start(S, { kind: 'study', now: at(ds, 12) });
  assert.equal(C.finish(S, { now: at(ds, 12, 10), kind: 'revision' }).discarded, true);
  assert.equal(S.study.sessions.length, 2);
});

test('3-hour check: unanswered for 10 minutes ends the session at the 3-hour mark; tests are never asked', () => {
  const S = fresh(), ds = '2026-12-21', t0 = at(ds, 8);
  const r = C.start(S, { kind: 'practice', auto: true, now: t0 });
  assert.equal(C.promptDue(r, t0 + 2 * 3600e3), false);
  assert.equal(C.promptDue(r, t0 + C.PROMPT_AT), true);
  r.prompt = 'asked'; r.askedAt = t0 + C.PROMPT_AT;
  assert.equal(C.promptExpired(r, t0 + C.PROMPT_AT + 5 * 60e3), false);
  assert.equal(C.promptExpired(r, t0 + C.PROMPT_AT + 10 * 60e3), true);
  C.capAt3h(r);
  const s = C.finish(S, { now: t0 + 6 * 3600e3, productivity: 5 }).session;
  assert.equal(C.mins(s), 180);
  const t = C.start(S, { kind: 'test', auto: true, now: t0 + 7 * 3600e3 });
  assert.equal(C.promptDue(t, t0 + 11 * 3600e3), false);
});

test('end-time edit: manual sessions, today only, not past now, not under 20 min, not into the next one', () => {
  const S = fresh(), ds = '2026-12-21', now = at(ds, 20);
  add(S, ds, 9, 60); add(S, ds, 11, 60);
  const id = S.study.sessions[0].id;
  assert.equal(C.editEnd(S, id, at(ds, 10, 30), now, ds), null);
  assert.match(C.editEnd(S, id, at(ds, 11, 30), now, ds), /next session/);
  assert.match(C.editEnd(S, id, at(ds, 9, 10), now, ds), /20 minutes/);
  assert.match(C.editEnd(S, id, at(ds, 10), now, '2026-12-22'), /today/);
  S.study.sessions[1].auto = true;
  assert.match(C.editEnd(S, S.study.sessions[1].id, at(ds, 11, 30), now, ds), /automatic/);
});

test('effectiveness: 10 h at average productivity 8 is 100%, not capped', () => {
  const S = fresh(), ds = '2026-12-21';
  add(S, ds, 6, 600, 'study', 8);
  assert.equal(C.effectiveness(S, ds), 1);
  add(S, ds, 17, 60, 'study', 8);
  assert.ok(C.effectiveness(S, ds) > 1);
  // a lowered day is measured against its own target
  const T = fresh();
  C.setTarget(T, ds, 300, ds);
  add(T, ds, 6, 300, 'practice', 4);
  assert.equal(C.effectiveness(T, ds), 0.5);
});

test('weekly awards: 50/70/90/100% of 70 h', () => {
  assert.equal(C.award(34.9 * 60), null);
  assert.equal(C.award(35 * 60).id, 'bronze');
  assert.equal(C.award(49 * 60).id, 'silver');
  assert.equal(C.award(63 * 60).id, 'gold');
  assert.equal(C.award(69.9 * 60).id, 'gold');
  assert.equal(C.award(70 * 60).id, 'flame');
  const S = fresh('2026-12-20');
  C.weekDays('2026-12-20').forEach(d => add(S, d, 6, 600));
  assert.equal(C.award(C.weekMinutes(S, '2026-12-20')).id, 'flame');
});

test('tagging: one subject or Mixed; a chapter only when every item shares it', () => {
  assert.deepEqual(C.tag([{ subj: 'Physics', ch: 'phy-02' }, { subj: 'Physics', ch: 'phy-02' }]), { subj: 'Physics', chapterId: 'phy-02' });
  assert.deepEqual(C.tag([{ subj: 'Physics', ch: 'phy-02' }, { subj: 'Physics', ch: 'phy-03' }]), { subj: 'Physics', chapterId: null });
  assert.deepEqual(C.tag([{ subj: 'Physics', ch: 'phy-02' }, { subj: 'Botany', ch: 'bot-01' }]), { subj: 'Mixed', chapterId: null });
});

test('syllabus: six subjects by class, NCERT chapters tied to the official units, bank chapters map by class', () => {
  assert.deepEqual(N.subjects.map(s => s.name), ['11th Biology', '11th Chemistry', '11th Physics', '12th Biology', '12th Chemistry', '12th Physics']);
  assert.deepEqual(N.subjects.map(s => s.chapters.length), [19, 10, 14, 13, 12, 15]);
  assert.ok(N.subjects.every(s => s.chapters.every(c => /^Unit \d+ · /.test(c.unit))));
  assert.deepEqual(N.forQuestion({ s: 'P', cls: 11, ch: 'Motion in a Plane' }), { subj: '11th Physics', ch: 'phy11-03' });
  assert.deepEqual(N.forQuestion({ s: 'C', cls: 11, ch: 'Thermodynamics' }), { subj: '11th Chemistry', ch: 'chem11-05' });
  assert.deepEqual(N.forQuestion({ s: 'P', cls: 11, ch: 'Thermodynamics' }), { subj: '11th Physics', ch: 'phy11-11' });
  assert.deepEqual(N.forQuestion({ s: 'C', cls: 11, ch: 'Organic Chemistry – Some Basic Principles and Techniques' }), { subj: '11th Chemistry', ch: 'chem11-09' });
  assert.deepEqual(N.forQuestion({ s: 'C', cls: 12, ch: 'The p-Block Elements' }), { subj: '12th Chemistry', ch: 'chem12-04' });
  assert.deepEqual(N.forQuestion({ s: 'B', cls: 11, sub: 'Botany', ch: 'Biomolecules' }), { subj: '11th Biology', ch: 'bio11-09' });
  // left out of the 2026 syllabus: subject only; no class: the discipline
  assert.deepEqual(N.forQuestion({ s: 'C', cls: 11, ch: 'States of Matter' }), { subj: '11th Chemistry', ch: null });
  assert.deepEqual(N.forQuestion({ s: 'B', cls: 12, ch: 'Environmental Issues' }), { subj: '12th Biology', ch: null });
  assert.deepEqual(N.forQuestion({ s: 'P' }), { subj: 'Physics', ch: null });
});

test('merge: sessions joined by id, the later edit wins; a lowering is never lost; a finished running session is dropped', () => {
  const A = fresh(), B = fresh('2026-12-20'), ds = '2026-12-21';
  add(A, ds, 9, 60); add(B, ds, 9, 60); B.study.sessions[0].id = 'b0';
  A.study.sessions.push({ id: 'e', kind: 'study', start: 1, end: 2, day: ds, productivity: 5, ed: 10 });
  B.study.sessions.push({ id: 'e', kind: 'study', start: 1, end: 3, day: ds, productivity: 5, ed: 20 });
  A.study.days[ds] = { target: 600, low: 1, at: 5 }; B.study.days[ds] = { target: 300, low: 0, at: 1 };
  A.study.running = { id: 'b0', day: ds, start: 0 };
  const m = C.merge(A.study, B.study);
  assert.equal(m.since, '2026-12-20');
  assert.equal(m.sessions.length, 3);
  assert.equal(m.sessions.find(s => s.id === 'e').end, 3);
  assert.equal(m.days[ds].low, 1);
  assert.equal(m.days[ds].target, 600);
  assert.equal(m.running, null);
});

test('syllabus: chapter numbers are the current NCERT ones; p-Block follows them; the practical units come last without a number; ids stay put', () => {
  const N = require('../neet-syllabus.js'), of = id => N.subjects.find(s => s.id === id).chapters;
  assert.deepEqual(of('chem11').map(c => [c.n, c.id]), [[1, 'chem11-01'], [2, 'chem11-02'], [3, 'chem11-03'], [4, 'chem11-04'], [5, 'chem11-05'], [6, 'chem11-06'],
    [7, 'chem11-07'], [8, 'chem11-09'], [9, 'chem11-10'], [10, 'chem11-08']]);
  assert.deepEqual(of('chem12').map(c => [c.n, c.id]), [[1, 'chem12-01'], [2, 'chem12-02'], [3, 'chem12-03'], [4, 'chem12-05'], [5, 'chem12-06'], [6, 'chem12-07'],
    [7, 'chem12-08'], [8, 'chem12-09'], [9, 'chem12-10'], [10, 'chem12-11'], [11, 'chem12-04'], [null, 'chem12-12']]);
  assert.deepEqual(N.subjects.map(s => s.chapters.filter(c => c.n).length), [19, 10, 14, 13, 11, 14]);
  assert.equal(N.chapter('chem11-08').ch.title, 'The p-Block Elements (Groups 13 and 14)');
  assert.equal(N.chapter('phy12-15').ch.n, null);
});

test('calendar: a chapter finished on a later day is one long card from its first planned day; a week cuts it where it ends', () => {
  const plan = [{ id: 'p1', chapterId: 'a', day: '2026-12-28' }, { id: 'p2', chapterId: 'a', day: '2026-12-29' }, { id: 'p3', chapterId: 'b', day: '2026-12-30' },
    { id: 'p4', chapterId: 'c', day: '2026-12-29' }, { id: 'p5', chapterId: 'd', day: '2026-12-20', rm: 1 }, { id: 'p6', chapterId: 'e', day: '2026-12-25' }];
  const sp = C.spans(plan, { a: '2026-12-30', b: '2026-12-30', d: '2026-12-22', e: '2026-12-28' });
  // b was done on its own day, c is not done, d was taken off the plan
  assert.deepEqual(sp.map(s => [s.id, s.pid, s.from, s.to]), [['e', 'p6', '2026-12-25', '2026-12-28'], ['a', 'p1', '2026-12-28', '2026-12-30']]);
  const week = ['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'];
  assert.deepEqual(C.lanes(sp, week).map(l => [l.span.id, l.a, l.b, l.line, l.cutL, l.cutR]), [['e', 0, 1, 0, true, false], ['a', 1, 3, 1, false, false]]);
  assert.deepEqual(C.lanes(sp, ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26']).map(l => [l.span.id, l.a, l.b, l.cutR]), [['e', 5, 6, true]]);
  assert.deepEqual(C.lanes(sp, ['2027-01-03', '2027-01-04']), []);
});
