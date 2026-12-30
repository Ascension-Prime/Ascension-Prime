/* Ascension: Study rules (sessions, daily target, bubble 1, productivity, weeks and awards).
   Pure functions: no DOM, no clock (every call that needs the time takes `now`), so `node --test tests/` can check them.
   Loaded before the app script, so the day judgement in index.html can use it from the first render.

   Rules:
   - One session at a time: study, revision, test, practice or review.
   - Study and Revision are manual (timer). Shorter than 20 minutes: discarded. Productivity 0-10 typed by hand.
   - Tests, practice and Review log their own session: wall-clock time from start to finish.
     Productivity = 10 x (0.7 x accuracy + 0.3 x pace)
       accuracy = max(0, (4 x right - wrong) / (4 x questions)), unanswered questions count and score 0
       pace     = min(1, expected time / actual time), 60 s a question (180 in 180 min)
   - A session belongs to the day it started. A day whose session is still running is not judged yet.
   - Daily target 10 h. Lower it to anything from 4 h, any time of the day, on 2 days a calendar month.
     A lowering is spent once used, even if the day is raised back to 10 h.
   - Bubble 1: finished sessions reach the day's target. Bubble 2 (index.html): 50 questions, then Review.
     Both: full day. One: half day (purple heart). None: blank day (red heart). No Performance Day, no win-back.
   - Effectiveness = (minutes / target) x (time-weighted productivity / 8). Not capped.
   - Weeks run Sunday to Saturday against 70 h: Bronze 50%, Silver 70%, Gold 90%, Flaming Fire 100%. */
(function (root) {
  'use strict';
  const C = {};
  C.DAY_MIN = 600; C.FLOOR = 240; C.LOWER_PER_MONTH = 2; C.MIN_MANUAL = 20;
  C.PROMPT_AT = 3 * 3600e3; C.PROMPT_WAIT = 10 * 60e3; C.FULL_PROD = 8; C.WEEK_MIN = 7 * C.DAY_MIN;
  C.PACE = { q: 60 };
  C.MANUAL = ['study', 'revision']; C.AUTO = ['test', 'practice', 'review'];
  C.KIND_NAME = { study: 'Study', revision: 'Revision', test: 'Test', practice: 'Practice', review: 'Review' };
  C.AWARDS = [[1, 'flame', 'Flaming Fire', 'Seventy hours. The whole target.'], [0.9, 'gold', 'Gold', 'Outstanding week.'],
    [0.7, 'silver', 'Silver', 'Solid grind. Keep the momentum.'], [0.5, 'bronze', 'Bronze', 'Half the target. Build on it.']];

  /* ---------- dates (local time) ---------- */
  const pad = n => String(n).padStart(2, '0');
  C.dstr = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  C.parse = ds => { const [y, m, d] = ds.split('-').map(Number); return new Date(y, m - 1, d); };
  C.dayOf = ms => C.dstr(new Date(ms));
  C.addDays = (ds, n) => { const d = C.parse(ds); d.setDate(d.getDate() + n); return C.dstr(d); };
  C.weekday = ds => C.parse(ds).getDay();
  C.sunday = ds => C.addDays(ds, -C.weekday(ds));
  C.weekDays = sun => [0, 1, 2, 3, 4, 5, 6].map(i => C.addDays(sun, i));

  /* ---------- state ---------- */
  C.init = (S, today, now) => {
    if (!S.study) S.study = { v: 1, since: today, sinceAt: now || 0, sessions: [], running: null, days: {}, plan: [], ch: {} };
    const st = S.study;
    st.sessions = st.sessions || []; st.days = st.days || {}; st.plan = st.plan || []; st.ch = st.ch || {};
    if (st.running === undefined) st.running = null;
    return st;
  };
  // Study was first tried on 21 Dec 2026, then held back; its rules count from the day it went live
  C.LIVE = '2026-12-25';
  C.since = S => { const d = S && S.study && S.study.since; return d ? (d > C.LIVE ? d : C.LIVE) : null; };
  C.active = (S, ds) => { const d = C.since(S); return !!d && ds >= d; };
  C.mins = s => (s.end - s.start) / 60000;

  /* ---------- time on a day ---------- */
  C.sessionsOn = (S, ds) => ((S.study && S.study.sessions) || []).filter(s => s.day === ds).sort((a, b) => a.start - b.start);
  C.runningEnd = (r, now) => Math.min(now, r.capAt || Infinity);
  // finished sessions only; pass `now` to add the running one (what the screen shows, never what judges the day)
  C.minutesOn = (S, ds, now) => {
    let m = C.sessionsOn(S, ds).reduce((a, s) => a + C.mins(s), 0);
    const r = S.study && S.study.running;
    if (now && r && r.day === ds) m += Math.max(0, C.runningEnd(r, now) - r.start) / 60000;
    return m;
  };
  C.holdDay = (S, ds) => !!(S && S.study && S.study.running && S.study.running.day === ds);

  /* ---------- target and lowering ---------- */
  C.target = (S, ds) => { const d = S.study && S.study.days[ds]; return d && d.target ? d.target : C.DAY_MIN; };
  C.lowered = (S, ds) => C.target(S, ds) < C.DAY_MIN;
  C.lowersUsed = (S, month, except) => Object.entries((S.study && S.study.days) || {})
    .filter(([d, x]) => d.slice(0, 7) === month && d !== except && x.low).length;
  C.lowersLeft = (S, ds) => Math.max(0, C.LOWER_PER_MONTH - C.lowersUsed(S, ds.slice(0, 7), ds) - ((S.study.days[ds] || {}).low ? 1 : 0));
  C.setTarget = (S, ds, mins, today, now) => {
    if (ds !== today) return 'Only today’s target can be changed.';
    mins = Math.round(mins);
    if (!(mins >= C.FLOOR)) return 'The lowest a day can go is 4 hours.';
    if (mins > C.DAY_MIN) return 'A day’s target is 10 hours at most.';
    const cur = S.study.days[ds] || {};
    if (mins < C.DAY_MIN && !cur.low && C.lowersUsed(S, ds.slice(0, 7), ds) >= C.LOWER_PER_MONTH) return 'Both lowerings for this month are used.';
    if (mins === C.DAY_MIN && !cur.low) { delete S.study.days[ds]; return null; }
    S.study.days[ds] = { target: mins, low: cur.low || mins < C.DAY_MIN ? 1 : 0, at: now || 0 };
    return null;
  };

  /* ---------- bubbles ---------- */
  C.bubble1 = (S, ds) => C.minutesOn(S, ds) >= C.target(S, ds);
  C.pct = (b1, b2) => (b1 ? 50 : 0) + (b2 ? 50 : 0);

  /* ---------- productivity of an automatic session ---------- */
  C.productivity = ({ c = 0, w = 0, s = 0, secs = 0, per = C.PACE.q }) => {
    const n = c + w + s;
    const acc = n ? Math.max(0, (4 * c - w) / (4 * n)) : 0;
    const pace = secs > 0 && n ? Math.min(1, (n * per) / secs) : n ? 1 : 0;
    return { n, acc, pace, p: Math.round((7 * acc + 3 * pace) * 10 + 1e-9) / 10 };   // one decimal, halves round up
  };
  // the subject and chapter of a session from what it practised: one subject or 'Mixed'; a chapter only if all share it
  C.tag = items => {
    const subs = new Set(items.map(x => x.subj).filter(Boolean)), chs = new Set(items.map(x => x.ch || null));
    const subj = subs.size === 1 ? [...subs][0] : subs.size ? 'Mixed' : null;
    const ch = chs.size === 1 ? [...chs][0] : null;
    return { subj, chapterId: subj && subj !== 'Mixed' ? ch : null };
  };

  /* ---------- the running session ---------- */
  C.uid = now => 's' + now.toString(36) + Math.floor(Math.random() * 1296).toString(36).padStart(2, '0');
  C.start = (S, o) => {
    const st = S.study;
    if (st.running) return 'busy';
    if (!C.KIND_NAME[o.kind]) return 'kind';
    st.running = { id: C.uid(o.now), kind: o.kind, auto: !!o.auto, ref: o.ref || null, start: o.start || o.now, day: C.dayOf(o.start || o.now),
      subj: o.subj || null, chapterId: o.chapterId || null, prompt: null };
    return st.running;
  };
  // ends the running session. Manual Study/Revision under 20 minutes are discarded, everything else is kept.
  C.finish = (S, o) => {
    const st = S.study, r = st.running;
    if (!r) return { error: 'none' };
    const kind = o.kind || r.kind;
    const s = { id: r.id, kind, auto: r.auto, start: r.start, end: Math.max(r.start, C.runningEnd(r, o.now)), day: r.day,
      subj: o.subj !== undefined ? o.subj : r.subj, chapterId: o.chapterId !== undefined ? o.chapterId : r.chapterId,
      productivity: Math.max(0, Math.min(10, +o.productivity || 0)) };
    if (r.ref) s.ref = r.ref;
    ['acc', 'pace', 'n'].forEach(k => { if (o[k] !== undefined) s[k] = o[k]; });
    st.running = null;
    if (C.MANUAL.includes(kind) && C.mins(s) < C.MIN_MANUAL) return { discarded: true, session: s };
    st.sessions.push(s);
    return { session: s };
  };
  C.discard = S => { S.study.running = null; };
  // the 3-hour check: real tests end on their own clock, so they are never asked
  C.promptDue = (r, now) => !!r && r.kind !== 'test' && !r.prompt && now - r.start >= C.PROMPT_AT;
  C.promptExpired = (r, now) => !!r && r.prompt === 'asked' && now - r.askedAt >= C.PROMPT_WAIT;
  C.capAt3h = r => { r.capAt = r.start + C.PROMPT_AT; r.prompt = 'timeout'; };

  /* ---------- editing a manual session's end (today only, never past now, never into the next session) ---------- */
  C.editEnd = (S, id, end, now, today) => {
    const st = S.study, s = st.sessions.find(x => x.id === id);
    if (!s) return 'Session not found.';
    if (s.auto) return 'An automatic session ends when its test or practice ends.';
    if (s.day !== today) return 'Only today’s sessions can be edited.';
    if (end > now) return 'The end can’t be in the future.';
    if (end - s.start < C.MIN_MANUAL * 60e3) return 'A session must be at least 20 minutes.';
    const next = st.sessions.filter(x => x.start > s.start).map(x => x.start).concat(st.running ? [st.running.start] : []);
    if (next.length && end > Math.min(...next)) return 'That runs into the next session.';
    s.end = end; s.ed = now; return null;
  };

  /* ---------- effectiveness ---------- */
  C.avgProductivity = (S, ds) => {
    const ss = C.sessionsOn(S, ds), w = ss.reduce((a, s) => a + C.mins(s), 0);
    return w ? ss.reduce((a, s) => a + s.productivity * C.mins(s), 0) / w : 0;
  };
  C.effectiveness = (S, ds) => { const m = C.minutesOn(S, ds); return m ? (m / C.target(S, ds)) * (C.avgProductivity(S, ds) / C.FULL_PROD) : 0; };

  /* ---------- weeks and awards ---------- */
  C.weekMinutes = (S, sun) => C.weekDays(sun).reduce((a, d) => a + C.minutesOn(S, d), 0);
  C.award = mins => { const a = C.AWARDS.find(x => mins >= x[0] * C.WEEK_MIN); return a ? { at: a[0], id: a[1], name: a[2], line: a[3] } : null; };
  C.weekProductivity = (S, sun) => {
    const ss = C.weekDays(sun).flatMap(d => C.sessionsOn(S, d)), w = ss.reduce((a, s) => a + C.mins(s), 0);
    return w ? ss.reduce((a, s) => a + s.productivity * C.mins(s), 0) / w : 0;
  };

  /* ---------- two copies of S.study (sync): nothing is lost ---------- */
  C.merge = (a, b) => {
    if (!a) return b; if (!b) return a;
    const m = { v: 1, since: a.since < b.since ? a.since : b.since, sinceAt: Math.min(a.sinceAt || 0, b.sinceAt || 0) || a.sinceAt || b.sinceAt || 0 };
    const ss = new Map();
    [...(b.sessions || []), ...(a.sessions || [])].forEach(s => { const o = ss.get(s.id); if (!o || (s.ed || 0) > (o.ed || 0)) ss.set(s.id, s); });
    m.sessions = [...ss.values()].sort((x, y) => x.start - y.start);
    m.days = Object.assign({}, b.days || {});
    for (const [d, x] of Object.entries(a.days || {})) { const o = m.days[d]; m.days[d] = !o ? x : Object.assign({}, (x.at || 0) >= (o.at || 0) ? x : o, { low: o.low || x.low ? 1 : 0 }); }
    const pl = new Map();[...(b.plan || []), ...(a.plan || [])].forEach(p => { const o = pl.get(p.id); pl.set(p.id, o && o.rm ? o : p); });
    m.plan = [...pl.values()];
    m.ch = Object.assign({}, b.ch || {});
    for (const [id, x] of Object.entries(a.ch || {})) { const o = m.ch[id]; m.ch[id] = !o || (x.at || 0) >= (o.at || 0) ? x : o; }
    const run = a.running || b.running;
    m.running = run && !ss.has(run.id) ? run : null;
    return m;
  };

  /* ---------- the schedule: a chapter planned on one day and finished on a later one is one card over all the days between ---------- */
  C.spans = (plan, done) => {
    const m = {};
    plan.forEach(p => { const to = done[p.chapterId]; if (p.rm || !to || p.day >= to) return; const o = m[p.chapterId]; if (!o || p.day < o.from) m[p.chapterId] = { id: p.chapterId, pid: p.id, from: p.day, to }; });
    return Object.values(m).sort((a, b) => a.from < b.from ? -1 : a.from > b.from ? 1 : a.to > b.to ? -1 : a.to < b.to ? 1 : 0);
  };
  // the pieces of those cards inside one row of days, each on the first free line: a..b are columns, cutL/cutR say it goes on
  C.lanes = (spans, days) => {
    const lines = [], first = days[0], last = days[days.length - 1];
    return spans.filter(s => s.from <= last && s.to >= first).map(s => {
      const a = Math.max(0, days.indexOf(s.from)), b = s.to > last ? days.length - 1 : days.indexOf(s.to);
      let line = lines.findIndex(end => end < a); if (line < 0) line = lines.length; lines[line] = b;
      return { span: s, a, b, line, cutL: s.from < first, cutR: s.to > last };
    });
  };

  root.StudyCore = C;
  if (typeof module !== 'undefined' && module.exports) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
