/* Ascension: the Study page and the session log .
   The page follows the NEET syllabus: live sky · title + quote · Classes · Schedule (Week / Month,
   with the chapter picker) · Study Timer | Sessions · Study Analytics · Study Performance, and Study → subject.
   Rules live in study-core.js (StudyCore), chapters in neet-syllabus.js (NEET_SYLLABUS). Stored in S.study (synced):
     since, sinceAt          the day and moment the Study update started on this profile (days before keep the old rules)
     sessions[]              {id, kind, auto, start, end, day, subj, chapterId, productivity, acc?, pace?, n?, ref?, ed?}
     running                 the one session on the clock, or null
     days{ds:{target,low}}   lowered days (low: a lowering spent this month)
     plan[]                  scheduled chapters {id, day, chapterId, rm?}
     ch                      no longer read: a chapter is done once its Mastered test is passed (mastery.js), and stays done
   Kept on this device only (localStorage 'ascension.study.ui'): the quote, the pictures, the sky and the view toggles.
   Manual sessions: Study and Revision on the timer. Automatic sessions: a real test, practice, a Review run or a formula
   run starts one when it opens and closes it when it is marked, with productivity from the answers and the pace.
   One session at a time. Styles: study.css (everything under .st-scope). */
(function () {
  'use strict';
  const SC = StudyCore, NS = NEET_SYLLABUS;

  /* ---------- helpers ---------- */
  const pad = n => String(n).padStart(2, '0');
  const hm = mins => { mins = Math.max(0, Math.round(mins)); const h = Math.floor(mins / 60), m = mins % 60; return h ? `${h}h ${pad(m)}m` : `${m}m`; };
  const clock = ms => { const t = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(t / 3600)}:${pad(Math.floor(t % 3600 / 60))}:${pad(t % 60)}`; };
  const tm = ms => new Date(ms).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  const pct = x => Math.round(x * 100) + '%';
  const hoursLabel = mins => (mins / 60) % 1 ? `${(mins / 60).toFixed(1)} h` : `${mins / 60} h`;
  const ICP = { cal: 'M6 5h12a2.5 2.5 0 0 1 2.5 2.5v10A2.5 2.5 0 0 1 18 20H6a2.5 2.5 0 0 1-2.5-2.5v-10A2.5 2.5 0 0 1 6 5ZM3.5 10h17M8 3v4M16 3v4', check: 'm5 12.5 4.5 4.5L19 7.5', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', chev: 'm6 9 6 6 6-6', close: 'M6 6l12 12M18 6 6 18',
    marker: 'M14.5 4.5l5 5L11 18H6v-5l8.5-8.5ZM4 21h16', play: 'M8 5v14l11-7L8 5Z', stop: 'M7 7h10v10H7z',
    clock: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z', star: 'm12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z',
    study: 'M12 6.5C10 5 7.2 4.5 3.5 5v13c3.7-.5 6.5 0 8.5 1.5 2-1.5 4.8-2 8.5-1.5V5c-3.7-.5-6.5 0-8.5 1.5Zm0 0v13', practice: 'M4.5 19.5h3.8L19 8.8a2.7 2.7 0 0 0-3.8-3.8L4.5 15.7v3.8Z', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm9 16-4-4' };
  const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICP[n]}"/></svg>`;
  const today_ = () => today(), P = SC.parse, D = SC.addDays, weekday = SC.weekday;
  const fmtD = (ds, o) => P(ds).toLocaleDateString('en-IN', o);
  const kindName = k => SC.KIND_NAME[k] || (k ? k[0].toUpperCase() + k.slice(1) : '');
  const sessMins = x => (x.end - x.start) / 60000;
  // done: the day the chapter was first Mastered (Study then defaults to Revision)
  const doneDays = memoT(() => MASTERY.doneDays(S.tests));
  const doneAt = id => doneDays()[id] || null, isDone = id => !!doneAt(id);
  const COURSES = NS.subjects;
  // the chapters that can be done: one without questions yet has no test to pass
  const countable = c => c.chapters.filter(ch => chapterQs(ch.id).length).length;
  const HUE = { bio11: 'var(--green)', chem11: 'var(--orange)', phy11: 'var(--indigo)', bio12: 'var(--teal)', chem12: 'var(--pink)', phy12: 'var(--purple)' };
  const hue = id => HUE[id] || 'var(--accent)';
  const DISC = { Biology: 'Bio', Chemistry: 'Chem', Physics: 'Phy', Mixed: 'Mix' };
  const AUTO_SHORT = { test: 'Test', practice: 'Prac', review: 'Rev' };
  const short = c => `${c.short} ${c.cls}`;
  // a chapter's name with its textbook number; what NEET adds to the textbooks has no number
  const chName = (ch, sep = ' - ') => (ch.n ? `Ch ${ch.n}${sep}` : '') + ch.title;

  // the rules the page reads
  const R = {
    minutesOn: ds => SC.minutesOn(S, ds, Date.now()),                 // the running session counts on screen
    sessionsOn: ds => SC.sessionsOn(S, ds),
    target: ds => SC.target(S, ds),
    chapter: id => { const m = id && NS.chapter(id); return m ? { course: m.subject, ch: m.ch } : null; },
    kindFor: id => id && isDone(id) ? 'revision' : 'study',
    effectiveness: ds => SC.effectiveness(S, ds),
    avgProductivity: ds => SC.avgProductivity(S, ds),
    weekEffectiveness: sun => { const t = today_(), ds = SC.weekDays(sun).filter(d => d <= t && d >= SC.since(S)); return ds.length ? ds.reduce((a, d) => a + SC.effectiveness(S, d), 0) / ds.length : null; },
    // up next: the last chapter studied if it isn't done, else the next one in its subject that isn't
    upNext: () => {
      const past = id => isDone(id) || !chapterQs(id).length;
      const last = S.study.sessions.filter(x => x.chapterId && NS.chapter(x.chapterId)).sort((a, b) => b.start - a.start)[0];
      if (last && !past(last.chapterId)) return last.chapterId;
      const c = last ? NS.chapter(last.chapterId).subject : COURSES[0], i = last ? c.chapters.findIndex(ch => ch.id === last.chapterId) : -1;
      const nx = c.chapters.slice(i + 1).find(ch => !past(ch.id)) || c.chapters.find(ch => !past(ch.id));
      if (nx) return nx.id;
      for (const s of COURSES) { const f = s.chapters.find(ch => !past(ch.id)); if (f) return f.id; }
      return null;
    }
  };
  const run = () => S.study && S.study.running;
  const elapsed = () => { const r = run(); return r ? SC.runningEnd(r, Date.now()) - r.start : 0; };

  /* ---------- device-only settings ---------- */
  const UK = 'ascension.study.ui';
  const conf = (() => { try { return JSON.parse(localStorage.getItem(UK) || '{}'); } catch (e) { return {}; } })();
  conf.sky = Object.assign({ atmosphere: 'golden', season: 'auto', weather: 'clear' }, conf.sky);
  const saveConf = () => { try { localStorage.setItem(UK, JSON.stringify(conf)); } catch (e) { plainToast('That picture is too large to keep on this device.'); } };
  const cal = { anchor: today() }, ui = { sess: 'today' };
  const plan = () => S.study.plan.filter(p => !p.rm);
  const sec = (key, cls, html) => `<section data-st="${key}" class="st-sec ${cls || ''}">${html}</section>`;
  const head2 = (title, cap, right) => `<div class="st-h"><div><h2 class="st-h2">${title}</h2>${cap ? `<p class="st-cap">${cap}</p>` : ''}</div>${right || ''}</div>`;
  const segb = (key, act, opts, cur) => `<div class="seg sm" data-seg="${key}"><span class="seg-ind" aria-hidden="true"></span>${opts.map(([v, l]) => `<button class="${cur === v ? 'on' : ''}" aria-pressed="${cur === v}" data-act="${act}" data-v="${v}">${l}</button>`).join('')}</div>`;

  /* ---------- setting up: S.study, and the passive seconds removed ---------- */
  function ensure() {
    if (!S || !S.setup) return;
    SC.init(S, today(), Date.now());
    let ch = false;
    for (const d of Object.values(S.days || {})) if (d && 'secs' in d) { delete d.secs; ch = true; }
    if (ch) save();
  }

  /* ---------- the open activity and its automatic session ---------- */
  function openActivity() {
    const c = [];
    if (S.active) c.push({ kind: 'test', ref: S.active.id, start: S.active.start, go: 'exam', name: 'The real test' });
    if (S.practice) c.push({ kind: S.practice.kind === 'review' ? 'review' : 'practice', ref: S.practice.id, start: S.practice.start, go: 'run', name: S.practice.kind === 'review' ? 'The Review run' : S.practice.mt ? 'The Mastered test' : 'The practice set' });
    return c.sort((a, b) => b.start - a.start);
  }
  let closing = null;
  function syncAuto() {
    if (!S || !S.setup || !S.study) return;
    const r = run(), open = openActivity();
    if (r && r.auto && r.ref !== closing && !open.some(a => a.ref === r.ref)) { SC.discard(S); save(); }   // ended with nothing answered
    if (!run() && open.length) {
      const a = open[0], now = Date.now();
      SC.start(S, { kind: a.kind, auto: true, ref: a.ref, start: a.start >= (S.study.sinceAt || 0) ? a.start : now, now });
      save();
    }
  }
  // o: a finished test; one that was paused is judged on all its time, and its earlier sessions get the same productivity
  function closeAuto(c, w, s, tags, per, o) {
    const r = run(), now = Date.now();
    const secs = o && o.mt ? o.dur : (SC.runningEnd(r, now) - r.start) / 1000, Pd = SC.productivity({ c, w, s, secs, per }), tg = SC.tag(tags);
    const res = SC.finish(S, { now, productivity: Pd.p, subj: tg.subj, chapterId: tg.chapterId, acc: Math.round(Pd.acc * 1000) / 1000, pace: Math.round(Pd.pace * 1000) / 1000, n: Pd.n });
    if (o && o.mt) S.study.sessions.forEach(x => { if (x.ref === o.id && x !== res.session) { x.productivity = Pd.p; x.ed = now; } });
    save();
    if (res.session) plainToast(`Session logged · ${kindName(res.session.kind)} · ${hm(sessMins(res.session))} · productivity ${Pd.p.toFixed(1)}`);
    checkDay();
  }
  const _ft = finishTest;
  finishTest = function (o) {
    const r = run(), mine = r && r.auto && r.ref === o.id;
    if (mine) closing = o.id;
    let t;
    try { t = _ft.apply(this, arguments); } finally { closing = null; }
    if (mine && t && run() && run().ref === o.id) {
      const items = t.items.filter(it => !it.ne);
      closeAuto(t.correct, t.wrong, items.length - t.correct - t.wrong, items.map(it => NS.forQuestion(QS[it.id])), SC.PACE.q, o);
    }
    return t;
  };
  /* ---------- modals in Study's look ---------- */
  const _modal = modal;
  modal = function (html) { const b = $('#modalbox'); b.className = 'box'; return _modal.apply(this, arguments); };
  function smodal(html) {
    _modal(html);
    const b = $('#modalbox'); b.className = 'box sheet-m glass st-scope st-m';
    b.querySelectorAll('.seg').forEach(placeSeg2); enhanceSelects(b);
  }

  /* ---------- one session at a time ---------- */
  function blockStart(what) {
    const r = run();
    if (r && !r.auto) {
      smodal(`<h2>A ${kindName(r.kind).toLowerCase()} session is running</h2><p>One session at a time. Stop it and fill in its chapter and productivity, then start ${what}.</p>
        <div class="m-actions"><button class="btn ghost" data-act="close">Keep studying</button><button class="btn" data-act="st-stop">${icon('stop')}Stop session</button></div>`);
      return true;
    }
    const open = openActivity();
    if (open.length) {
      smodal(`<h2>${open[0].name} is still open</h2><p>One session at a time. Finish it first, then start ${what}.</p>
        <div class="m-actions"><button class="btn ghost" data-act="close">Close</button><button class="btn" data-act="st-goopen">Go back to it</button></div>`);
      return true;
    }
    return false;
  }
  const guardAct = (k, what) => { const f = ACT[k]; if (f) ACT[k] = (...a) => { if (blockStart(what)) return; return f(...a); }; };
  guardAct('pstart', 'a practice set'); guardAct('rstart', 'a real test'); guardAct('rgo', 'a real test'); guardAct('rvpast', 'a practice set');
  const _rv = rvStart; rvStart = function () { if (blockStart('a Review run')) return; return _rv.apply(this, arguments); };
  ACT['st-goopen'] = () => { closeModal(); const a = openActivity()[0]; if (a) go(a.go); };

  /* ---------- the timer: start, stop sheet, 3-hour check, end-time edit ---------- */
  function startTimer(chapterId) {
    if (activeFreeze()) return;
    if (blockStart('a study session')) return;
    const m = R.chapter(chapterId);
    SC.start(S, { kind: R.kindFor(chapterId), chapterId: m ? chapterId : null, subj: m ? m.course.name : null, now: Date.now() });
    save(); render();
  }
  function stopTimer(endAt) {
    const r = run(); if (!r || r.auto) return;
    stopSheet({ start: r.start, end: endAt || SC.runningEnd(r, Date.now()), chapterId: r.chapterId || R.upNext() });
  }
  function stopSheet(p) {
    const mins = (p.end - p.start) / 60000, short = mins < SC.MIN_MANUAL;
    const cur = R.chapter(p.chapterId), cid = cur ? cur.course.id : COURSES[0].id;
    const chOptsM = c => c.chapters.map(ch => `<option value="${ch.id}" ${ch.id === p.chapterId ? 'selected' : ''}>${esc(chName(ch, ' · '))}</option>`).join('');
    if (short) return smodal(`<h2>Session too short</h2><p>${hm(mins)} logged. Study and Revision sessions under 20 minutes aren’t kept.</p>
      <div class="m-actions"><button class="btn ghost" data-act="close">Keep studying</button><button class="btn" data-act="st-discard">Discard</button></div>`);
    smodal(`<h2>Session done · ${hm(mins)}</h2><p>${tm(p.start)} – ${tm(p.end)}</p>
      <div class="field"><label>Subject</label><select id="m-course">${COURSES.map(c => `<option value="${c.id}" ${c.id === cid ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
      <div class="field"><label>Chapter</label><select id="m-ch">${chOptsM(COURSES.find(c => c.id === cid))}</select></div>
      <div class="field"><label>Type</label><div class="seg" id="m-kind" data-seg="m-kind"><span class="seg-ind" aria-hidden="true"></span>${['study', 'revision'].map(k => `<button data-k="${k}" class="${R.kindFor(p.chapterId) === k ? 'on' : ''}">${kindName(k)}</button>`).join('')}</div></div>
      <div class="field"><label>How productive was it?</label><div class="prod" id="m-prod">${[...Array(11)].map((_, i) => `<button class="bub" data-p="${i}" aria-label="${i} of 10">${i}</button>`).join('')}</div>
        <div class="prod-scale"><span>Distracted</span><span>Fully focused</span></div></div>
      <p class="error" id="m-err"></p>
      <div class="m-actions"><button class="btn" id="m-save">Save session</button></div>`);
    let prod = null, kind = R.kindFor(p.chapterId);
    const kinds = () => { document.querySelectorAll('#m-kind button').forEach(b => b.classList.toggle('on', b.dataset.k === kind)); placeSeg2($('#m-kind')); };
    const syncKind = () => { kind = R.kindFor($('#m-ch').value); kinds(); };
    $('#m-course').onchange = e => { $('#m-ch').innerHTML = chOptsM(COURSES.find(x => x.id === e.target.value)); syncKind(); };
    $('#m-ch').onchange = syncKind;
    $('#m-kind').onclick = e => { const b = e.target.closest('button'); if (!b) return; kind = b.dataset.k; kinds(); };
    $('#m-prod').onclick = e => { const b = e.target.closest('button'); if (!b) return; prod = +b.dataset.p; document.querySelectorAll('#m-prod .bub').forEach(x => { x.classList.toggle('filled', x === b); x.classList.remove('pop'); }); void b.offsetWidth; b.classList.add('pop'); $('#m-err').textContent = ''; };
    $('#m-save').onclick = () => {
      if (prod == null) { $('#m-err').textContent = 'Rate the session’s productivity first.'; return; }
      const chId = $('#m-ch').value, m = R.chapter(chId);
      const res = SC.finish(S, { now: p.end, kind, chapterId: chId, subj: m ? m.course.name : null, productivity: prod });
      save(); closeModal();
      if (res.discarded) plainToast('Under 20 minutes, so it wasn’t kept.'); else plainToast(`Session saved · ${hm(mins)}`);
      checkDay(); render();
    };
  }
  ACT['st-discard'] = () => { SC.discard(S); save(); closeModal(); render(); };
  ACT['st-stop'] = () => { closeModal(); stopTimer(); };
  ACT['st-keep'] = () => { const r = run(); if (r) { r.prompt = 'ok'; save(); } closeModal(); };
  ACT['st-start'] = () => { const ch = document.getElementById('st-ch'); startTimer(ch ? ch.value : null); };
  ACT['st-later'] = () => startTimer(null);
  ACT['st-startch'] = el => { closeModal(); startTimer(el.dataset.ch); };
  const stillStudying = auto => smodal(`<h2>Still studying?</h2><p>This session has passed 3 hours. If there’s no answer in 10 minutes, it ends at the 3-hour mark${auto ? '' : ' and you can adjust the end time after'}.</p>
    <div class="m-actions">${auto ? '' : '<button class="btn ghost" data-act="st-stop">Stop now</button>'}<button class="btn" data-act="st-keep">Keep going</button></div>`);
  function editEndModal(id) {
    const s = S.study.sessions.find(x => x.id === id), d = new Date(s.end);
    smodal(`<h2>Edit end time</h2><p>Started ${tm(s.start)}. Only today’s sessions can change.</p>
      <div class="field"><label>Ended at</label><input type="time" id="m-end" value="${pad(d.getHours())}:${pad(d.getMinutes())}"></div><p class="error" id="m-err"></p>
      <div class="m-actions"><button class="btn ghost" data-act="close">Cancel</button><button class="btn" id="m-save">Save</button></div>`);
    $('#m-save').onclick = () => {
      const [h, m] = $('#m-end').value.split(':').map(Number), e = new Date(s.start); e.setHours(h, m, 0, 0);
      const err = SC.editEnd(S, id, +e, Date.now(), today()); if (err) { $('#m-err').textContent = err; return; }
      save(); closeModal(); checkDay(); render(); plainToast('End time updated');
    };
  }
  ACT['edit-end'] = el => editEndModal(el.dataset.id);
  function targetModal() {
    const t = today(), cur = R.target(t), left = SC.lowersLeft(S, t), spent = !!(S.study.days[t] || {}).low;
    let v = cur < SC.DAY_MIN ? cur : Math.max(SC.FLOOR, cur - 30);
    const lo = SC.FLOOR, hi = SC.DAY_MIN;
    smodal(`<h2>Lower today’s target</h2>
      <p>Down to 4 hours at the lowest, any time of the day. ${spent ? 'Today already uses a lowering, so changing it again is free.' : `${left} of ${SC.LOWER_PER_MONTH} lowerings left this month.`} Now ${hoursLabel(cur)}.</p>
      <div class="field" style="align-items:center"><div class="stepper" style="transform:scale(1.15);margin:10px 0"><button id="m-dn" aria-label="Less">−</button><b id="m-v"></b><button id="m-up" aria-label="More">+</button></div></div>
      <p class="error" id="m-err"></p><div class="m-actions"><button class="btn ghost" data-act="close">Cancel</button><button class="btn" id="m-save">Set target</button></div>`);
    const draw = () => { $('#m-v').textContent = hoursLabel(v); $('#m-dn').disabled = v <= lo; $('#m-up').disabled = v >= hi; };
    draw();
    $('#m-dn').onclick = () => { v = Math.max(lo, v - 30); draw(); };
    $('#m-up').onclick = () => { v = Math.min(hi, v + 30); draw(); };
    $('#m-save').onclick = () => { const err = SC.setTarget(S, t, v, t, Date.now()); if (err) { $('#m-err').textContent = err; return; } save(); closeModal(); checkDay(); render(); plainToast(`Today’s target is ${hoursLabel(v)}`); };
  }
  ACT['st-lower'] = () => targetModal();

  /* ---------- every second: live numbers; the 3-hour check; break reminders ---------- */
  setInterval(() => {
    if (!S || !S.setup || !S.study) return;
    const r = run(), now = Date.now(), t = today();
    if (r && r.kind !== 'test') {
      if (!r.prompt && now - r.start >= SC.PROMPT_AT + SC.PROMPT_WAIT) { SC.capAt3h(r); r.prompt = 'timeout'; save(); }   // closed through the check
      if (SC.promptDue(r, now) && !$('#modal').classList.contains('open')) { r.prompt = 'asked'; r.askedAt = now; save(); stillStudying(r.auto); }
      if (SC.promptExpired(r, now)) { SC.capAt3h(r); r.prompt = 'timeout'; save(); closeModal(); if (r.auto) plainToast('No answer, so this session ended at the 3-hour mark.'); }
      if (r.capAt && !r.auto && !$('#modal').classList.contains('open')) stopTimer(r.capAt);
      if (view === 'run' && PREF.breaks === 'on' && now - (r.brk || r.start) >= 50 * 60e3) { r.brk = now; save(); breakNote(); }
    }
    const mins = R.minutesOn(t), tg = R.target(t);
    document.querySelectorAll('[data-study-min]').forEach(n => n.textContent = Math.round(mins));
    document.querySelectorAll('[data-ch-live]').forEach(e => e.textContent = clock(elapsed()));
    if (!document.querySelector('.st-page')) return;
    document.querySelectorAll('[data-live="elapsed"]').forEach(e => e.textContent = clock(elapsed()));
    document.querySelectorAll('[data-live="left"]').forEach(e => e.textContent = tg - mins > 0 ? hm(tg - mins) : 'Target met');
    if (!r) return;
    const q = s => document.querySelector(s), el = elapsed() / 60000;
    const live = q('.st-track .live'); if (live) live.style.width = Math.max(.6, el / 60 / AXH * 100) + '%';
    const g = q('[data-st-goal]'); if (g) g.style.width = Math.min(100, mins / tg * 100) + '%';
    const gt = q('[data-st-goaltx]'); if (gt) gt.textContent = hm(mins);
    const lm = q('[data-ss-live-min]'); if (lm) lm.textContent = Math.floor(el);
    const le = q('[data-ss-live-end]'); if (le) le.textContent = tm(SC.runningEnd(r, now));
    const sum = q('[data-ss-sum]'); if (sum) sum.textContent = Math.round(+sum.dataset.base + el);
  }, 1000);

  /* ================= the Study page ================= */
  VIEWS.study = function (arg) {
    ensure();
    if (arg && COURSES.some(c => c.id === arg)) return coursePage(arg);
    return `<div class="st-skyslot" aria-hidden="true"></div><div class="st-page">${titleBar()}${classes()}${week()}${sec('focus', 'st-focus', studyTimer() + sessions())}${analytics()}${performance()}</div>`;
  };

  /* ---------- 1 · title + quote (the live sky sits above) ---------- */
  const DEFAULT_QUOTE = 'How Can We Fail When We’re Destined To Win!';
  function titleBar() {
    return `<header class="st-cover-wrap">
      <div class="st-title"><h1>Study</h1></div>
      <div class="st-quote">${star()}<span contenteditable="plaintext-only" spellcheck="false" data-quote aria-label="Your quote. Click to edit">${esc(conf.quote || DEFAULT_QUOTE)}</span></div>
    </header>`;
  }
  function starLevel() { const t = today(), m = R.minutesOn(t), tg = R.target(t); return { m, tg, p: Math.min(1.25, m / tg) }; }
  function star() {
    const { m, tg, p } = starLevel();
    return `<span class="st-star ${p >= .5 ? 'bright' : ''}" style="--p:${p.toFixed(3)}" title="Today’s star: ${hm(m)} of ${hm(tg)}" role="img" aria-label="Today’s star, ${Math.round(Math.min(1, p) * 100)}% bright">
      <svg viewBox="0 0 48 48" aria-hidden="true"><defs><radialGradient id="stg" cx="50%" cy="42%" r="60%"><stop offset="0" stop-color="#FFF6C9"/><stop offset=".55" stop-color="#FFD25A"/><stop offset="1" stop-color="#F5A524"/></radialGradient><linearGradient id="stsh" x1="0" y1="0" x2="1" y2="0" gradientTransform="rotate(18)"><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".9"/><stop offset=".7" stop-color="#fff" stop-opacity="0"/><animateTransform attributeName="gradientTransform" type="translate" additive="sum" values="-1.1 0;1.1 0;1.1 0" keyTimes="0;.42;1" dur="4.2s" repeatCount="indefinite"/></linearGradient></defs>
        <path class="st-star-base" d="M24 5.5l5.4 11.6 12.6 1.5-9.3 8.7 2.5 12.5L24 33.6l-11.2 6.2 2.5-12.5-9.3-8.7 12.6-1.5Z"/>
        <path class="st-star-fill" d="M24 5.5l5.4 11.6 12.6 1.5-9.3 8.7 2.5 12.5L24 33.6l-11.2 6.2 2.5-12.5-9.3-8.7 12.6-1.5Z"/>
        <path class="st-star-sheen" d="M24 5.5l5.4 11.6 12.6 1.5-9.3 8.7 2.5 12.5L24 33.6l-11.2 6.2 2.5-12.5-9.3-8.7 12.6-1.5Z"/></svg>
      <i class="tw a"></i><i class="tw b"></i><i class="tw c"></i></span>`;
  }
  setInterval(() => {
    const el = document.querySelector('.st-star'); if (!el || !S || !S.study) return;
    const { m, tg, p } = starLevel(); el.style.setProperty('--p', p.toFixed(3)); el.classList.toggle('bright', p >= .5); el.title = `Today’s star: ${hm(m)} of ${hm(tg)}`;
  }, 15000);
  // pictures are scaled down before they're kept (on this device only)
  function readImage(file, maxW, cb) {
    const r = new FileReader();
    r.onload = () => { const im = new Image(); im.onload = () => {
      const s = Math.min(1, maxW / im.width), cv = document.createElement('canvas');
      cv.width = Math.round(im.width * s); cv.height = Math.round(im.height * s);
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      cb(cv.toDataURL('image/jpeg', .84));
    }; im.src = r.result; };
    r.readAsDataURL(file);
  }
  document.addEventListener('change', e => {
    const inp = e.target.closest && e.target.closest('[data-pick]'); if (inp && inp.files[0]) {
      const k = inp.dataset.pick;
      readImage(inp.files[0], 900, url => { if (k.startsWith('class:')) (conf.covers || (conf.covers = {}))[k.slice(6)] = url; else conf[k] = url; saveConf(); render(); });
    }
    if (e.target.id === 'st-course') { document.getElementById('st-ch').innerHTML = chOpts(e.target.value); syncKind(); }
    if (e.target.id === 'st-ch') syncKind();
  });
  document.addEventListener('focusout', e => {
    if (!e.target.matches || !e.target.matches('[data-quote]')) return;
    const v = e.target.textContent.trim(); conf.quote = v || DEFAULT_QUOTE; if (!v) e.target.textContent = DEFAULT_QUOTE; saveConf();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-quote]')) { e.preventDefault(); e.target.blur(); } }, true);

  /* ---------- 2 · classes: picture, subject name, one line of numbers ---------- */
  function classCard(c, o) {
    const pic = (conf.covers || {})[c.id];
    return `<div class="st-class-wrap" style="--hue:${hue(c.id)}"><button class="st-class ${pic ? 'has-pic' : ''}" data-act="go" data-v="${o.go}" data-arg="${o.arg}" aria-label="${esc(c.name)}">
        <span class="st-class-art">${pic ? `<img src="${pic}" alt="" loading="lazy">` : '<i></i><i></i><i></i>'}<span class="st-class-code">${esc(short(c))}</span></span>
        <span class="st-class-body"><b>${esc(c.name)}</b><span class="st-class-meta">${o.stats}</span></span></button>
      ${o.tools ? `<div class="st-class-tools"><label title="Change picture">${icon('marker')}<span>Picture</span><input type="file" accept="image/*" data-pick="class:${c.id}" hidden></label>${pic ? `<button data-act="st-rmcover" data-id="${c.id}" aria-label="Remove ${esc(c.name)} picture">${icon('close')}</button>` : ''}</div>` : ''}</div>`;
  }
  function classes() {
    const card = c => {
      const n = countable(c), done = c.chapters.filter(ch => isDone(ch.id)).length;
      const ss = S.study.sessions.filter(x => x.chapterId && x.chapterId.startsWith(c.id + '-'));
      const rev = ss.filter(x => x.kind === 'revision').length, test = ss.filter(x => x.auto).length;
      return classCard(c, { go: 'study', arg: c.id, tools: true,
        stats: `<span>Chapters <em>${done}<small>/${n}</small></em></span><span>Revision <em>${rev}</em></span><span>Test <em>${test}</em></span>` });
    };
    return sec('classes', '', `${head2('Classes')}<div class="st-classes">${COURSES.map(card).join('')}</div>`);
  }

  /* ---------- 3 · week + scheduler ---------- */
  function daysStudied(id) { return new Set(S.study.sessions.filter(x => x.chapterId === id).map(x => x.day)).size; }
  function statusOn(id, ds) {
    const da = doneAt(id), onDay = R.sessionsOn(ds).filter(x => x.chapterId === id);
    if (da === ds) return ['done', 'Completed'];
    if (onDay.length) return onDay.every(x => x.kind === 'revision') ? ['rev', 'Revision'] : onDay.every(x => x.auto) ? ['test', 'Test'] : ['prog', 'In progress'];
    if (isDone(id)) return ['done', 'Completed'];
    return ds < today() ? ['miss', 'Not studied'] : ['plan', 'Planned'];
  }
  const spans = () => SC.spans(plan(), doneDays()).filter(s => R.chapter(s.id));
  function entriesOn(ds, sp) {
    const out = new Map();
    plan().filter(p => p.day === ds).forEach(p => out.set(p.chapterId, p.id));
    R.sessionsOn(ds).forEach(x => { if (x.chapterId && !out.has(x.chapterId)) out.set(x.chapterId, null); });
    Object.keys(doneDays()).forEach(id => { if (doneAt(id) === ds && !out.has(id)) out.set(id, null); });
    (sp || []).forEach(s => { if (s.from <= ds && ds <= s.to) out.delete(s.id); });   // drawn as one long card
    return [...out].filter(([id]) => R.chapter(id));
  }
  const spanDays = s => { const n = []; for (let d = s.from; d <= s.to; d = D(d, 1)) n.push(d); return n; };
  const minsOf = (id, ds) => R.sessionsOn(ds).filter(x => x.chapterId === id).reduce((a, x) => a + sessMins(x), 0);
  const dayMon = ds => fmtD(ds, { day: 'numeric', month: 'short' });
  const rangeLab = (a, b) => a === b ? dayMon(a) : `${a.slice(0, 7) === b.slice(0, 7) ? +a.slice(8) : dayMon(a)} – ${dayMon(b)}`;
  const spanAttrs = p => `class="${p.cls} span ${p.cutL ? 'cut-l' : ''} ${p.cutR ? 'cut-r' : ''}" style="--hue:${hue(R.chapter(p.span.id).course.id)};--n:${p.b - p.a + 1}" data-act="st-card" data-ch="${p.span.id}" data-d="${p.span.to}" data-from="${p.span.from}" data-pid="${p.span.pid}"`;
  // the long cards of one day in the week: the card itself on its first day, room kept for it on the others
  function spanSlots(i, ds, lanes) {
    const here = lanes.filter(l => l.a <= i && i <= l.b), top = Math.max(-1, ...here.map(l => l.line));
    return [...Array(top + 1)].map((_, k) => {
      const l = here.find(x => x.line === k); if (!l) return '<span class="wk-slot"></span>';
      const s = l.span, m = R.chapter(s.id), days = spanDays(s), name = `${m.ch.n ? `Chapter ${m.ch.n} - ` : ''}${esc(m.ch.title)}`;
      if (l.a !== i) return `<button class="wk-slot on" style="--hue:${hue(m.course.id)}" data-act="st-card" data-ch="${s.id}" data-d="${s.to}" data-from="${s.from}" data-pid="${s.pid}" tabindex="-1"><span>${name}</span><small>${ds === s.to ? 'Completed' : `Day ${days.indexOf(ds) + 1} of ${days.length}`}</small></button>`;
      const seen = days.slice(days.indexOf(ds), days.indexOf(ds) + l.b - l.a + 1);
      return `<button ${spanAttrs(Object.assign({ cls: 'wk-card' }, l))} title="${esc(short(m.course) + ' · ' + chName(m.ch))}, ${rangeLab(s.from, s.to)}">
        <b>${icon('check')}<span>${name}</span></b><span class="wk-sub"><i></i>${esc(m.course.name)}</span>
        <span class="wk-line"><span class="wk-chip done"><i></i>Completed</span><span class="wk-meta">${rangeLab(s.from, s.to)} · ${days.length} days</span></span>
        <span class="wk-days" aria-hidden="true">${seen.map(d => { const mm = minsOf(s.id, d); return `<i class="${mm || d === s.to ? 'on' : ''}" title="${dayMon(d)}${mm ? ' · ' + hm(mm) : ''}"></i>`; }).join('')}</span></button>`;
    }).join('');
  }
  function cardsOn(ds, sp) {
    return entriesOn(ds, sp).map(([id, pid]) => {
      const m = R.chapter(id), [k, lab] = statusOn(id, ds), n = daysStudied(id), mins = R.sessionsOn(ds).filter(x => x.chapterId === id).reduce((a, x) => a + sessMins(x), 0);
      return `<button class="wk-card" style="--hue:${hue(m.course.id)}" data-act="st-card" data-ch="${id}" data-d="${ds}" data-pid="${pid || ''}" title="${esc(short(m.course) + ' · ' + chName(m.ch))}">
        <b>${icon(isDone(id) ? 'check' : 'study')}<span>${m.ch.n ? `Chapter ${m.ch.n} - ` : ''}${esc(m.ch.title)}</span></b>
        <span class="wk-sub"><i></i>${esc(m.course.name)}</span>
        <span class="wk-chip ${k}"><i></i>${lab}</span>
        <span class="wk-meta">${mins ? hm(mins) + ' · ' : ''}${n} ${n === 1 ? 'day' : 'days'}</span></button>`;
    }).join('');
  }
  function chipsOn(ds, i, lanes, sp) {
    const here = lanes.filter(l => l.a <= i && i <= l.b), top = Math.min(3, Math.max(-1, ...here.map(l => l.line)) + 1), over = here.filter(l => l.line > 2).length;
    const slots = [...Array(top)].map((_, k) => {
      const l = here.find(x => x.line === k); if (!l || l.a !== i) return '<span class="mo-slot"></span>';
      const m = R.chapter(l.span.id);
      return `<button ${spanAttrs(Object.assign({ cls: 'mo-chip done' }, l))} title="${esc(short(m.course) + ' · ' + chName(m.ch))}, ${rangeLab(l.span.from, l.span.to)}"><i></i><span>${esc(short(m.course))} · ${m.ch.n ? `Ch ${m.ch.n}` : esc(m.ch.title)}</span>${l.b > l.a ? `<small>${spanDays(l.span).length} days</small>` : ''}</button>`; }).join('');
    const es = entriesOn(ds, sp), shown = es.slice(0, 3 - top), more = es.length - shown.length + over;
    return slots + shown.map(([id, pid]) => { const m = R.chapter(id), [k] = statusOn(id, ds);
      return `<button class="mo-chip ${k}" style="--hue:${hue(m.course.id)}" data-act="st-card" data-ch="${id}" data-d="${ds}" data-pid="${pid || ''}" title="${esc(short(m.course) + ' · ' + chName(m.ch))}"><i></i><span>${esc(short(m.course))} · ${m.ch.n ? `Ch ${m.ch.n}` : esc(m.ch.title)}</span></button>`; }).join('')
      + (more ? `<button class="mo-more" data-act="st-mo-week" data-d="${ds}">+ ${more} more</button>` : '');
  }
  const schedMode = () => conf.sched === 'month' ? 'month' : 'week';
  // a lowered day carries a small pill with its target, in place of the Performance Day pill
  const lowMark = ds => SC.lowered(S, ds) ? `<i class="wk-perf wk-low" title="Lowered to ${hoursLabel(R.target(ds))}"><b>${hoursLabel(R.target(ds)).replace(' ', '')}</b></i>` : '';
  function week() {
    const t = today(), a = cal.anchor, mode = schedMode(), sp = spans();
    let title, body;
    if (mode === 'month') {
      const first = a.slice(0, 8) + '01', [yr, mo] = a.split('-').map(Number), dim = new Date(yr, mo, 0).getDate();
      const start = D(first, -weekday(first)), n = Math.ceil((weekday(first) + dim) / 7) * 7;
      title = fmtD(first, { month: 'long', year: 'numeric' });
      const rows = [...Array(n / 7)].map((_, r) => SC.lanes(sp, SC.weekDays(D(start, r * 7))));
      body = `<div class="wk-grid mo-grid"><div class="wk-dow">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<span>${d}</span>`).join('')}</div><div class="mo-cells">${[...Array(n)].map((_, i) => {
        const ds = D(start, i), mins = R.minutesOn(ds), out = ds.slice(0, 7) !== a.slice(0, 7);
        return `<div class="mo-cell ${out ? 'out' : ''} ${i % 7 === 0 || i % 7 === 6 ? 'wkend' : ''} ${ds === t ? 'is-today' : ''} ${ds < t ? 'past' : ''}">
          <div class="wk-top">${lowMark(ds)}${mins ? `<small>${hm(mins)}</small>` : ''}<span class="wk-dn">${+ds.slice(8)}</span></div>
          <div class="mo-list">${chipsOn(ds, i % 7, rows[Math.floor(i / 7)], sp)}</div>
          <button class="mo-add" data-act="st-plan" data-d="${ds}" aria-label="Plan a chapter for ${fmtD(ds, { weekday: 'long', day: 'numeric', month: 'long' })}">+</button></div>`;
      }).join('')}</div></div>`;
    } else {
      const sun = D(a, -weekday(a)), sat = D(sun, 6);
      title = sun.slice(0, 7) === sat.slice(0, 7) ? fmtD(sun, { month: 'long', year: 'numeric' }) : `${fmtD(sun, { month: 'short' })} – ${fmtD(sat, { month: 'short', year: 'numeric' })}`;
      const lanes = SC.lanes(sp, SC.weekDays(sun));
      const cols = [...Array(7)].map((_, i) => {
        const ds = D(sun, i), mins = R.minutesOn(ds);
        return `<div class="wk-col ${i === 0 || i === 6 ? 'wkend' : ''} ${ds === t ? 'is-today' : ''} ${ds < t ? 'past' : ''}">
          <div class="wk-top" data-dow="${fmtD(ds, { weekday: 'long' })}">${lowMark(ds)}${mins ? `<small>${hm(mins)}</small>` : ''}<span class="wk-dn">${+ds.slice(8)}</span></div>
          <div class="wk-list">${spanSlots(i, ds, lanes)}${cardsOn(ds, sp)}</div>
          <button class="wk-add" data-act="st-plan" data-d="${ds}" aria-label="Plan a chapter for ${fmtD(ds, { weekday: 'long', day: 'numeric', month: 'long' })}">+ Plan</button></div>`;
      }).join('');
      body = `<div class="wk-grid"><div class="wk-dow">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<span>${d}</span>`).join('')}</div><div class="wk-cols">${cols}</div></div>`;
    }
    const unit = mode === 'month' ? 'month' : 'week';
    return sec('week', 'st-card st-week', `<div class="wk-bar"><h2 class="st-h2">Schedule</h2><span class="wk-month">${title}</span>
        ${segb('st-sched', 'st-sched', [['week', 'Week'], ['month', 'Month']], mode)}
        <div class="wk-nav"><button class="st-ib" data-act="st-wk" data-d="-1" aria-label="Previous ${unit}">${icon('back')}</button><button class="st-today" data-act="st-wk-today">Today</button><button class="st-ib" data-act="st-wk" data-d="1" aria-label="Next ${unit}">${icon('next')}</button></div></div>
      ${body}`);
  }
  const pk = { course: null, ch: null, ds: null };
  function planModal(ds) {
    const next = R.upNext(), m = next && R.chapter(next);
    pk.course = m ? m.course.id : COURSES[0].id; pk.ch = next || null; pk.ds = ds;
    smodal(`<div class="pk"><span class="st-eyebrow">Plan a chapter</span><h2>${fmtD(ds, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
      <div class="pk-subj" role="tablist" aria-label="Subject">${pkSubjects()}</div>
      <label class="pk-search">${icon('search')}<input id="pk-q" type="search" placeholder="Search chapters" autocomplete="off" spellcheck="false"></label>
      <ul class="pk-list" id="pk-list" role="listbox" aria-label="Chapter">${pkList('')}</ul>
      <div class="m-actions"><button class="btn ghost" data-act="close">Cancel</button><button class="btn" id="pk-add" data-act="st-plan-add" data-d="${ds}" ${pk.ch ? '' : 'disabled'}>Add to schedule</button></div></div>`);
    $('#modalbox').classList.add('pk-m');
    requestAnimationFrame(() => { const l = document.getElementById('pk-list'), on = l && l.querySelector('.pk-row.on'); if (on) l.scrollTo({ top: on.parentNode.offsetTop - (l.clientHeight - on.offsetHeight) / 2, behavior: 'instant' }); pkGlide(); });
  }
  /* one pill behind the subjects and one behind the chapters: it glides to the chosen one, like the menu's */
  function glideTo(box, el, jump) {
    if (!box) return; let g = box.querySelector(':scope > .pk-glide');
    if (!g) { g = document.createElement(box.tagName === 'UL' ? 'li' : 'i'); g.className = 'pk-glide'; g.setAttribute('aria-hidden', 'true'); g.setAttribute('role', 'presentation'); box.prepend(g); jump = true; }
    if (!el) { g.style.opacity = 0; return; }
    const at = box.tagName === 'UL' ? el.parentNode : el;
    if (jump) g.style.transition = 'none';
    Object.assign(g.style, { opacity: 1, width: at.offsetWidth + 'px', height: at.offsetHeight + 'px', transform: `translate(${at.offsetLeft}px,${at.offsetTop}px)` });
    if (jump) { void g.offsetWidth; g.style.transition = ''; }
  }
  const pkGlide = jump => { glideTo(document.querySelector('.pk-subj'), document.querySelector('.pk-s.on')); glideTo(document.getElementById('pk-list'), document.querySelector('.pk-row.on'), jump); };
  addEventListener('resize', () => pkGlide(true));
  const pkSubjects = () => COURSES.map(c => {
    const done = c.chapters.filter(ch => isDone(ch.id)).length;
    return `<button class="pk-s ${c.id === pk.course ? 'on' : ''}" role="tab" aria-selected="${c.id === pk.course}" style="--hue:${hue(c.id)}" data-act="pk-s" data-id="${c.id}" title="${esc(c.name)}"><b><i></i>${esc(short(c))}</b><small>${done}/${countable(c)}</small></button>`;
  }).join('');
  function pkList(q) {
    const c = COURSES.find(x => x.id === pk.course), next = R.upNext(), ql = q.trim().toLowerCase();
    const rows = c.chapters.filter(ch => !ql || (`${ch.n || ''} ${ch.title}`).toLowerCase().includes(ql)).map(ch => {
      const done = isDone(ch.id), planned = plan().some(p => p.day === pk.ds && p.chapterId === ch.id), n = daysStudied(ch.id);
      const note = planned ? 'Already on this day' : done ? 'Done · revision' : ch.id === next ? 'Up next' : n ? `Studied on ${n} ${n === 1 ? 'day' : 'days'}` : 'Not started';
      return `<li><button class="pk-row ${ch.id === pk.ch ? 'on' : ''} ${done ? 'done' : ''}" role="option" aria-selected="${ch.id === pk.ch}" data-act="pk-ch" data-id="${ch.id}">
        <span class="pk-n">${ch.n || '–'}</span><span class="pk-t"><b>${esc(ch.title)}</b><small class="${ch.id === next ? 'nx' : ''}">${note}</small></span><span class="pk-radio">${icon('check')}</span></button></li>`;
    });
    return rows.length ? rows.join('') : `<li class="pk-none">No chapter matches “${esc(q)}”.</li>`;
  }
  document.addEventListener('input', e => {
    if (e.target.id !== 'pk-q') return;
    const l = document.getElementById('pk-list'); if (!l) return;
    l.innerHTML = pkList(e.target.value);
    if (!l.querySelector('.pk-row.on')) { const f = l.querySelector('.pk-row'); pk.ch = f ? f.dataset.id : null; if (f) { f.classList.add('on'); f.setAttribute('aria-selected', true); } }
    document.getElementById('pk-add').disabled = !pk.ch; pkGlide(true);
  });
  document.addEventListener('keydown', e => {
    if (e.target.id !== 'pk-q' || e.key !== 'Enter') return;
    e.preventDefault(); const first = document.querySelector('.pk-row'); if (first) first.click();
  });
  function cardModal(a) {
    const id = a.dataset.ch, ds = a.dataset.d, pid = a.dataset.pid, m = R.chapter(id), [, lab] = statusOn(id, ds), t = today();
    const from = a.dataset.from, ss = (from ? spanDays({ from, to: ds }) : [ds]).flatMap(d => R.sessionsOn(d)).filter(x => x.chapterId === id), dsn = daysStudied(id);
    smodal(`<span class="st-eyebrow">${esc(m.course.name)}</span><h2>${chLab(m)}</h2>
      <p class="muted">${from ? `Planned ${fmtD(from, { day: 'numeric', month: 'long' })}, completed ${fmtD(ds, { day: 'numeric', month: 'long' })} · ${spanDays({ from, to: ds }).length} days` : `${fmtD(ds, { weekday: 'long', day: 'numeric', month: 'long' })} · ${lab}`}${ss.length ? ` · ${hm(ss.reduce((s, x) => s + sessMins(x), 0))} in ${ss.length} ${ss.length === 1 ? 'session' : 'sessions'}` : ''}${dsn ? ` · studied on ${dsn} ${dsn === 1 ? 'day' : 'days'}` : ''}</p>
      <div class="m-actions">${pid ? `<button class="btn ghost" data-act="st-plan-rm" data-pid="${pid}">Remove from schedule</button>` : ''}
        <button class="btn ghost" data-act="st-open" data-arg="${m.course.id}">Open subject</button>
        ${ds === t && !run() ? `<button class="btn" data-act="st-startch" data-ch="${id}">${icon('play')}Start session</button>` : `<button class="btn" data-act="close">Close</button>`}</div>`);
  }

  /* ---------- 4a · study timer ---------- */
  const AX0 = 6, AXH = 18;   // day strip axis: 06:00 → 24:00
  const courseOpts = sel => COURSES.map(c => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
  const chOpts = (cid, sel) => COURSES.find(c => c.id === cid).chapters.map(ch => `<option value="${ch.id}" ${ch.id === sel ? 'selected' : ''}>${esc(chName(ch))}${isDone(ch.id) ? ' (done)' : ''}</option>`).join('');
  const chLab = m => esc(chName(m.ch));
  function studyTimer() {
    const t = today(), r = run(), mins = R.minutesOn(t), target = R.target(t);
    const next = R.upNext(), m = next && R.chapter(next), cid = m ? m.course.id : COURSES[0].id;
    const live = r && r.chapterId && R.chapter(r.chapterId), act = r && r.auto && openActivity().find(x => x.ref === r.ref);
    const picker = r
      ? `<div class="st-now-ch" style="--hue:${live ? hue(live.course.id) : 'var(--accent)'}">${live ? `<span class="st-mono sm st-badge"><b>${esc(live.course.short)}</b><small>${live.course.cls}</small></span>` : `<span class="st-mono sm st-badge"><b>${r.auto ? esc(DISC[r.subj] || AUTO_SHORT[r.kind] || '—') : '—'}</b></span>`}<div><b>${live ? chLab(live) : r.auto ? `${kindName(r.kind)} · logged when you finish` : 'Chapter picked when you stop'}</b><span>Started ${tm(r.start)}</span></div></div>`
      : `<div class="st-pick"><label><span>Subject</span><select id="st-course">${courseOpts(cid)}</select></label><label><span>Chapter</span><select id="st-ch">${chOpts(cid, next)}</select></label></div>`;
    const tag = r ? (r.auto ? `<span class="tag ${r.kind}" id="st-kind">${kindName(r.kind)}</span>` : '<span class="tag" id="st-kind">Live</span>') : `<span class="tag ${R.kindFor(next)}" id="st-kind">${kindName(R.kindFor(next))}</span>`;
    return `<div class="st-card st-timer ${r ? 'is-running' : ''}">
      <div class="st-trow"><span class="st-eyebrow">${r ? '<i class="st-dot st-run"></i>Session running' : 'Study timer'}</span>${tag}</div>
      <div class="st-clock ${!r && mins >= target ? 'met' : ''}" data-live="${r ? 'elapsed' : 'left'}">${r ? clock(elapsed()) : mins >= target ? 'Target met' : hm(target - mins)}</div>
      <p class="st-clock-sub">${r ? 'this session' : `left of today’s ${hm(target)}`}</p>
      ${picker}
      <div class="st-actions">${r ? (r.auto ? (act ? `<button class="btn st-btn" data-act="go" data-v="${act.go}">${icon('next')}Go back to it</button>` : '') : `<button class="btn st-btn stop" data-act="st-stop">${icon('stop')}Stop session</button>`)
        : `<button class="btn st-btn" data-act="st-start" ${activeFreeze() ? 'disabled' : ''}>${icon('play')}Start session</button><button class="st-later" data-act="st-later">Start, pick chapter later</button>`}</div>
      ${dayStrip()}</div>`;
  }
  function dayStrip() {
    const t = today(), target = R.target(t), mins = R.minutesOn(t), r = run();
    const seg = (ms, m, cls) => { const d = new Date(ms), h = d.getHours() + d.getMinutes() / 60; return `<i class="${cls || ''}" style="left:${Math.max(0, (h - AX0) / AXH * 100)}%;width:${Math.max(.6, m / 60 / AXH * 100)}%"></i>`; };
    return `<div class="st-strip"><div class="st-track">${R.sessionsOn(t).map(x => seg(x.start, sessMins(x))).join('')}${r && r.day === t ? seg(r.start, elapsed() / 60000, 'st-run live') : ''}</div>
      <div class="st-ticks"><span>6 am</span><span>12 pm</span><span>6 pm</span><span>12 am</span></div>
      <div class="st-goal"><span class="st-goalbar"><i data-st-goal style="width:${Math.min(100, mins / target * 100)}%"></i></span><span class="st-goaltx"><b data-st-goaltx>${hm(mins)}</b> of ${hm(target)}</span></div></div>`;
  }
  function syncKind() { const ch = document.getElementById('st-ch'), el = document.getElementById('st-kind'); if (!ch || !el) return; const k = R.kindFor(ch.value); el.className = 'tag ' + k; el.textContent = kindName(k); }

  /* ---------- 4b · sessions (the running session shows as a live row) ---------- */
  const ring = p => { const C = 2 * Math.PI * 7, f = Math.max(0, Math.min(10, p)) / 10; return `<svg class="ss-ring ${p >= 8 ? 'hi' : p >= 5 ? 'mid' : 'lo'}" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7"/><circle cx="9" cy="9" r="7" style="stroke-dasharray:${C};stroke-dashoffset:${C * (1 - f)}"/></svg>`; };
  const chCell = (m, subj) => `<td><div class="ss-ch" title="${m ? esc(m.course.name + ' · ' + chName(m.ch)) : esc(subj || '')}">${m ? `<span class="st-mono xs" style="--hue:${hue(m.course.id)}">${esc(short(m.course))}</span><span>${chLab(m)}</span>`
    : subj ? `<span class="st-mono xs">${esc(DISC[subj] || (subjOf(subj) ? short(subjOf(subj)) : subj.slice(0, 4)))}</span><span>${esc(subj === 'Mixed' ? 'Mixed subjects' : subj)}</span>` : '<span class="muted">No chapter yet</span>'}</div></td>`;
  const subjOf = name => COURSES.find(c => c.name === name);
  // Study holds the timer's sessions (Study, Revision); Practice holds the automatic ones (real tests, practice, Reviews)
  const sessKind = () => conf.sessKind === 'practice' ? 'practice' : 'study';
  const inKind = x => sessKind() === 'practice' ? !!x.auto : !x.auto;
  function sessions() {
    const t = today(), all = ui.sess === 'all', r = run(), sk = sessKind();
    const inRange = ds => !ui.from || (ui.from <= ds && ds <= ui.to), rng = all && ui.from ? rangeLab(ui.from, ui.to) : '';
    const list = (all ? S.study.sessions.filter(x => inRange(x.day)) : R.sessionsOn(t)).filter(inKind).sort((x, y) => all ? y.start - x.start : x.start - y.start);
    const serial = x => R.sessionsOn(x.day).filter(inKind).indexOf(x) + 1;
    const dayLab = ds => ds === t ? 'Today' : ds === D(t, -1) ? 'Yesterday' : fmtD(ds, { day: 'numeric', month: 'short' });
    const rows = list.map(x => { const ds = x.day;
      const tip = x.auto ? ` title="Accuracy ${pct(x.acc || 0)} · pace ${pct(x.pace || 0)}${x.n ? ` · ${x.n} questions` : ''}"` : '';
      return `<tr><td class="ss-ser">${serial(x)}</td>
        <td class="ss-time">${all ? dayLab(ds) + ' ' : ''}${tm(x.start)} → ${ds === t && !x.auto ? `<button class="link" data-act="edit-end" data-id="${x.id}" title="Edit end time">${tm(x.end)}</button>` : tm(x.end)}</td>
        <td><span class="tag ${x.kind}">${kindName(x.kind)}</span></td><td class="num">${Math.round(sessMins(x))}</td>
        <td class="ss-prod"${tip}><span>${x.auto ? (+x.productivity).toFixed(1) : x.productivity}</span>${ring(x.productivity)}</td>${chCell(R.chapter(x.chapterId), x.subj)}</tr>`; });
    const liveIn = r && inKind(r) && (all ? inRange(r.day) : r.day === t);
    if (liveIn) {
      const rd = r.day, m = R.chapter(r.chapterId), k = r.auto ? r.kind : R.kindFor(r.chapterId);
      const row = `<tr class="ss-live"><td class="ss-ser"><i class="st-dot st-run"></i>${R.sessionsOn(rd).filter(inKind).length + 1}</td>
        <td class="ss-time">${all ? dayLab(rd) + ' ' : ''}${tm(r.start)} → <span data-ss-live-end>${tm(SC.runningEnd(r, Date.now()))}</span></td>
        <td><span class="tag ${k}">${kindName(k)}</span></td><td class="num" data-ss-live-min>${Math.floor(elapsed() / 60000)}</td>
        <td class="ss-prod"><span class="muted">–</span></td>${chCell(m, r.subj)}</tr>`;
      if (all) rows.unshift(row); else rows.push(row);
    }
    const tot = list.reduce((a, x) => a + sessMins(x), 0), w = tot ? list.reduce((a, x) => a + x.productivity * sessMins(x), 0) / tot : 0;
    const tabs = `<div class="ss-tabs">${all ? `<div class="ss-date ${rng ? 'on' : ''}"><button data-act="st-dates" aria-haspopup="dialog" aria-expanded="${!!dp}">${icon('cal')}<span>${rng || 'All dates'}</span></button>${rng ? `<button class="x" data-act="st-dates-clear" aria-label="Show all dates">${icon('close')}</button>` : ''}</div>` : ''}${segb('st-sesk', 'st-sesk', [['study', 'Study'], ['practice', 'Practice']], sk)}${segb('st-sess', 'st-sess', [['today', 'Today'], ['all', 'View all']], all ? 'all' : 'today')}</div>`;
    const what = sk === 'practice' ? 'Real tests, practice and Reviews' : 'Study and Revision on the timer';
    return `<div class="st-card st-sessions">${head2('Sessions', `${what} · ${all ? (rng ? `${rng}, newest first` : 'every session, newest first') : 'today, in order'}`, tabs)}
      ${rows.length ? `<div class="ss-wrap"><table class="ss ${all ? 'all' : ''}"><thead><tr><th>S.no</th><th>Session time</th><th>Session</th><th class="num">Minutes</th><th>Productivity</th><th>Chapter</th></tr></thead><tbody>${rows.join('')}</tbody>
        <tfoot><tr><td></td><td></td><td></td><td class="num"><small>Sum</small><b data-ss-sum data-base="${tot}">${Math.round(tot + (liveIn ? elapsed() / 60000 : 0))}</b></td><td><small>Avg Pro</small><b>${list.length ? w.toFixed(2) : '–'}</b></td><td></td></tr></tfoot></table></div>`
        : `<div class="st-empty">${icon('clock')}<b>${rng ? `No ${sk === 'practice' ? 'practice' : 'study'} sessions on ${rng}` : all ? 'No sessions yet' : 'No sessions yet today'}</b><span>${rng ? 'Pick other dates, or clear them to see every session.' : sk === 'practice' ? 'Open a real test, practice or a Review. Each shows here straight away.' : 'Start the timer. The session shows here straight away.'}</span></div>`}</div>`;
  }

  /* ---------- the dates of View all: one day, or a first and a last day ----------
     After OpenSourceUI's date range picker, written again for this app. The first tap shows that day, the second makes it a range. */
  let dp = null;
  const dpHas = ds => S.study.sessions.some(x => x.day === ds && inKind(x));
  function dpBody() {
    const t = today(), [y, m] = dp.m.split('-').map(Number), first = dp.m + '-01';
    const note = dp.a ? `<b>${rangeLab(dp.a, dp.b || dp.a)}</b> · ${dp.b && dp.b !== dp.a ? Math.round((P(dp.b) - P(dp.a)) / 864e5) + 1 + ' days' : 'tap another day for a range'}` : 'Tap a day';
    const head = `<div class="dp-h"><button class="dp-t" data-dp="months" aria-expanded="${dp.months}">${dp.months ? y : fmtD(first, { month: 'long', year: 'numeric' })}${icon('chev')}</button>
      <span><button data-dp="-1" aria-label="Previous ${dp.months ? 'year' : 'month'}">${icon('back')}</button><button data-dp="1" aria-label="Next ${dp.months ? 'year' : 'month'}" ${(dp.months ? y >= +t.slice(0, 4) : dp.m >= t.slice(0, 7)) ? 'disabled' : ''}>${icon('next')}</button></span></div>
      <div class="dp-n"><span>${note}</span>${dp.a ? '<button data-dp="clear">Clear</button>' : ''}</div>`;
    if (dp.months) return head + `<div class="dp-ms">${[...Array(12)].map((_, i) => { const k = `${y}-${pad(i + 1)}`; return `<button data-dpm="${k}" class="${k === dp.m ? 'on' : ''}" ${k > t.slice(0, 7) ? 'disabled' : ''}>${fmtD(k + '-01', { month: 'short' })}</button>`; }).join('')}</div>`;
    const start = D(first, -weekday(first)), days = [...Array(42)].map((_, i) => D(start, i));
    return head + `<div class="dp-w" aria-hidden="true">${['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => `<span>${d}</span>`).join('')}</div><div class="dp-g">${days.map(ds =>
      `<button data-dpd="${ds}" class="${ds.slice(0, 7) !== dp.m ? 'out' : ''} ${ds === t ? 'now' : ''} ${dpHas(ds) ? 'has' : ''}" ${ds > t ? 'disabled' : ''} aria-label="${fmtD(ds, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}${dpHas(ds) ? ', has sessions' : ''}"><span>${+ds.slice(8)}</span></button>`).join('')}</div>`;
  }
  // the chosen days, or the range the pointer is about to make
  function dpMark(hover) {
    if (!dp || dp.months) return;
    let a = dp.a, b = dp.b || (dp.a && hover) || dp.a; if (a && b < a) [a, b] = [b, a];
    dp.el.querySelectorAll('[data-dpd]').forEach(x => { const d = x.dataset.dpd, inn = !!a && a <= d && d <= b;
      x.classList.toggle('in', inn && a !== b); x.classList.toggle('a', inn && d === a); x.classList.toggle('b', inn && d === b); x.setAttribute('aria-pressed', inn); });
  }
  function dpDraw(dir) {
    const box = dp.el, act = document.activeElement, key = box.contains(act) && (act.dataset.dp || act.dataset.dpd);
    box.innerHTML = dpBody(); dpMark();
    const g = box.querySelector('.dp-g, .dp-ms'); if (dir !== undefined && !calm()) g.animate([{ opacity: 0, transform: dir ? `translateX(${dir * 18}px)` : 'scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)' });
    if (key) { const f = box.querySelector(`[data-dp="${key}"], [data-dpd="${key}"]`); (f && !f.disabled ? f : box).focus({ preventScroll: true }); }
  }
  function dpPlace() {
    const b = document.querySelector('.ss-date'); if (!dp) return; if (!b) return dpClose();
    const r = b.getBoundingClientRect(), w = dp.el.offsetWidth, h = dp.el.offsetHeight, up = innerHeight - r.bottom < h + 14 && r.top > h + 14;
    const edge = Math.min(innerWidth - 12, b.closest('.st-sessions').getBoundingClientRect().right), left = r.left + w <= edge; dp.el.classList.toggle('left', left);
    dp.el.style.left = Math.max(12, left ? r.left : r.right - w) + 'px'; dp.el.style.top = (up ? r.top - h - 8 : Math.min(r.bottom + 8, Math.max(12, innerHeight - h - 12))) + 'px'; dp.el.classList.toggle('up', up);
  }
  function dpClose(focus) {
    if (!dp) return; const el = dp.el; dp = null; el.style.pointerEvents = 'none';
    const a = calm() ? null : el.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.97)' }], { duration: 140, easing: 'ease-out', fill: 'forwards' }); a ? a.onfinish = () => el.remove() : el.remove();
    const b = document.querySelector('.ss-date [data-act=st-dates]'); if (b) { b.setAttribute('aria-expanded', 'false'); if (focus) b.focus({ preventScroll: true }); }
  }
  function dpOpen() {
    if (dp) return dpClose(true);
    const el = document.createElement('div'); el.className = 'dpk st-scope'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Pick dates'); el.tabIndex = -1;
    dp = { el, m: (ui.to || today()).slice(0, 7), a: ui.from || null, b: ui.to || null, months: false };
    document.body.appendChild(el); dpDraw(); dpPlace(); el.focus({ preventScroll: true });
    const b = document.querySelector('.ss-date [data-act=st-dates]'); if (b) b.setAttribute('aria-expanded', 'true');
    el.addEventListener('pointerover', e => { const x = e.target.closest('[data-dpd]'); if (x && dp && dp.a && !dp.b && !x.disabled) dpMark(x.dataset.dpd); });
    el.addEventListener('pointerleave', () => dpMark());
    el.addEventListener('click', e => { const x = e.target.closest('button'); if (!x || !dp) return; const [y, m] = dp.m.split('-').map(Number);
      if (x.dataset.dp === 'clear') { dp.a = dp.b = null; ui.from = ui.to = null; render(); dpDraw(); dpPlace(); }
      else if (x.dataset.dp === 'months') { dp.months = !dp.months; dpDraw(0); }
      else if (x.dataset.dp) { const s = +x.dataset.dp; dp.m = SC.dstr(dp.months ? new Date(y + s, m - 1, 1) : new Date(y, m - 1 + s, 1)).slice(0, 7); if (dp.m > today().slice(0, 7)) dp.m = today().slice(0, 7); dpDraw(s); }
      else if (x.dataset.dpm) { dp.m = x.dataset.dpm; dp.months = false; dpDraw(0); }
      else if (x.dataset.dpd) dpPick(x.dataset.dpd); });
    el.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return dpClose(true); }
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!step || dp.months) return; e.preventDefault();
      const cur = document.activeElement.dataset.dpd, to = cur ? D(cur, step) : dp.b || dp.a || (dp.m === today().slice(0, 7) ? today() : dp.m + '-01'); if (to > today()) return;
      if (to.slice(0, 7) !== dp.m) { const s = to.slice(0, 7) > dp.m ? 1 : -1; dp.m = to.slice(0, 7); dpDraw(s); }
      const f = dp.el.querySelector(`[data-dpd="${to}"]`); if (f) { f.focus(); if (dp.a && !dp.b) dpMark(to); } });
  }
  function dpPick(ds) {
    const second = dp.a && !dp.b; if (second) { [dp.a, dp.b] = ds < dp.a ? [ds, dp.a] : [dp.a, ds]; } else { dp.a = ds; dp.b = null; }
    ui.from = dp.a; ui.to = dp.b || dp.a; render(); dpDraw(); dpPlace();
    if (second) { const me = dp; setTimeout(() => { if (dp === me) dpClose(true); }, calm() ? 0 : 320); }
  }
  document.addEventListener('pointerdown', e => { if (dp && !dp.el.contains(e.target) && !e.target.closest('.ss-date')) dpClose(); }, true);
  addEventListener('resize', dpPlace); addEventListener('scroll', dpPlace, { capture: true, passive: true });

  /* ---------- 5 · study analytics (the week on the schedule) ---------- */
  const ord = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
  function weekName(sun) { const n = Math.floor((+sun.slice(8) - 1) / 7) + 1; return `${fmtD(sun, { month: 'long' })} ${ord(n)} Week ${ord(+sun.slice(8))} - ${ord(+D(sun, 6).slice(8))}`; }
  function analytics() {
    const t = today(), sun = D(cal.anchor, -weekday(cal.anchor)), mode = conf.chart === 'bar' ? 'bar' : 'line';
    const items = [...Array(7)].map((_, i) => { const d = D(sun, i), has = d <= t && R.sessionsOn(d).length > 0;
      return { d, l: fmtD(d, { weekday: 'short' }), s: +d.slice(8), v: has ? R.effectiveness(d) : null, m: R.minutesOn(d), p: has ? R.avgProductivity(d) : null }; });
    const tHas = R.sessionsOn(t).length > 0, tEff = tHas ? R.effectiveness(t) : null, tMins = R.minutesOn(t);
    const MAX = Math.max(1.2, ...items.map(x => x.v || 0)) * 1.08, y = v => Math.min(v, MAX) / MAX * 100;
    const tip = x => x.v == null ? `${x.l} ${x.s}: no sessions` : `${x.l} ${x.s}: ${pct(x.v)} · ${hm(x.m)} · avg productivity ${x.p.toFixed(1)}`;
    let plot;
    if (mode === 'bar') {
      plot = items.map((x, i) => `<div class="an-col" title="${esc(tip(x))}"><span class="an-v" style="bottom:calc(${x.v == null ? 2 : y(x.v)}% + 6px)">${x.v == null ? '' : pct(x.v)}</span>
        <i class="an-bar ${x.v == null ? 'none' : x.v >= 1 ? 'ok' : ''} ${x.d === t ? 'today' : ''}" style="--h:${x.v == null ? 2 : Math.max(2, y(x.v))}%;--i:${i}"></i></div>`).join('');
    } else {
      const px = i => (i + .5) / 7 * 100, pts = items.map((x, i) => x.v == null ? null : [px(i), 100 - y(x.v)]);
      const runs = []; let cur = [];
      pts.forEach(p => { if (p) cur.push(p); else if (cur.length) { runs.push(cur); cur = []; } }); if (cur.length) runs.push(cur);
      const line = runs.map(r => 'M' + r.map(p => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join(' L')).join(' ');
      const area = runs.filter(r => r.length > 1).map(r => `M${r[0][0].toFixed(2)} 100 L` + r.map(p => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join(' L') + ` L${r[r.length - 1][0].toFixed(2)} 100 Z`).join(' ');
      plot = `<svg class="an-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="an-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".22"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>
          <path class="an-area" d="${area}"/><path class="an-line" d="${line}" vector-effect="non-scaling-stroke"/></svg>
        ${items.map((x, i) => x.v == null ? '' : `<span class="an-pt ${x.v >= 1 ? 'ok' : ''} ${x.d === t ? 'today' : ''}" style="left:${px(i)}%;bottom:${y(x.v)}%" title="${esc(tip(x))}"><b>${pct(x.v)}</b></span>`).join('')}`;
    }
    const toggle = segb('st-chart', 'st-chart', [['line', 'Chart'], ['bar', 'Bar']], mode);
    return sec('analytics', 'st-card st-effect', `${head2('Study Analytics', `Effectiveness of the day · ${weekName(sun)}`, toggle)}
      <div class="st-ebody"><div class="st-esum"><span class="st-eyebrow">Today so far</span><span class="st-num">${tEff == null ? '–' : pct(tEff)}</span>
        <span class="st-cap"><b>${hm(tMins)}</b> of ${hm(R.target(t))}${tHas ? ` · avg productivity <b>${R.avgProductivity(t).toFixed(1)}</b>` : ''}</span>
        <span class="an-meter"><i style="width:${tEff == null ? 0 : Math.min(100, tEff * 100)}%" class="${tEff >= 1 ? 'ok' : ''}"></i></span>
        <span class="st-cap">${tEff == null ? 'Finish a session to see today’s number.' : tEff >= 1 ? 'Past 100%. Keep it going.' : `${pct(1 - tEff)} to reach 100%`}</span></div>
        <div class="an-wrap mode-${mode}"><div class="an-plot"><i class="an-target" style="bottom:${y(1)}%"><span>100%</span></i>${plot}</div>
          <div class="an-x">${items.map(x => `<span class="${x.d === t ? 'today' : ''}">${x.l}<small>${x.s}</small><em>${x.m ? hm(x.m) : ''}</em></span>`).join('')}</div></div></div>`);
  }

  /* ---------- 6 · study performance: the weeks of the month against 70 h ---------- */
  // Awards: Bronze 50% of 70 h, Silver 70%, Gold 90%, Flaming Fire 100%
  const AWARDS = [...SC.AWARDS.map(a => [a[0] * SC.WEEK_MIN / 60, a[1], a[2], a[3]]), [0.01, 'start', 'Keep going', 'Every hour counts.']];
  const award = h => AWARDS.find(a => h >= a[0]);
  const flame = () => `<span class="st-flame" aria-hidden="true"><svg viewBox="0 0 32 40"><defs><linearGradient id="stfo" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#b91c1c"/><stop offset=".45" stop-color="#f97316"/><stop offset="1" stop-color="#fde047"/></linearGradient><linearGradient id="stfi" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fb923c"/><stop offset="1" stop-color="#fffbeb"/></linearGradient></defs>
    <path class="fo" d="M16 39c-8.3 0-13.5-5.6-13.5-12.6 0-7.4 5.4-11.4 7.6-18.4.9 4 3.1 6.4 5.3 7.5.5-5.8 3.2-11 7.5-15.2.4 6.6 10.1 12.5 10.1 22.6C33 33.1 27.4 39 16 39Z" fill="url(#stfo)"/>
    <path class="fi" d="M16 38c-4.6 0-7.4-3-7.4-6.9 0-4.1 3-6.2 4.2-10.1.5 2.2 1.7 3.5 2.9 4.1.3-3.2 1.8-6 4.1-8.4.2 3.6 5.6 6.9 5.6 12.4 0 5-3.1 8.9-9.4 8.9Z" fill="url(#stfi)"/></svg></span>`;
  const awIcon = aw => aw[1] === 'flame' ? flame() : '<i></i>';
  const dayGoal = d => R.target(d);
  function performance() {
    const t = today(), month = cal.anchor.slice(0, 7), [yr, mo] = month.split('-').map(Number), pm = conf.pfMode === 'month' ? 'month' : 'week';
    const all = [...Array(new Date(yr, mo, 0).getDate())].map((_, i) => SC.dstr(new Date(yr, mo - 1, i + 1)));
    const suns = all.filter(d => weekday(d) === 0);
    const daysCell = days => `<span class="pf-days">${days.map(d => { const m = R.minutesOn(d), g = dayGoal(d), f = d > t;
      return `<i class="${f ? 'f' : ''} ${d === t ? 'now' : ''} ${m >= g ? 'ok' : ''}" title="${fmtD(d, { weekday: 'short', day: 'numeric', month: 'short' })}${f ? '' : ' · ' + hm(m)}"><b style="height:${f ? 0 : Math.min(100, m / g * 100)}%"></b></i>`; }).join('')}</span>`;
    const rows = suns.map((s, i) => {
      const days = [...Array(7)].map((_, k) => D(s, k)), mins = days.reduce((a, d) => a + R.minutesOn(d), 0), h = mins / 60;
      const goal = SC.WEEK_MIN, score = mins / goal;
      const eff = R.weekEffectiveness(s), e = eff == null || isNaN(eff) ? 0 : eff, aw = award(h), cur = s <= t && t <= D(s, 6);
      if (s > t) return `<tr class="up"><td class="pf-wk">${icon('star')}Week ${i + 1}</td>
        <td class="pf-tl">${fmtD(s, { day: 'numeric', month: 'short' })} → ${fmtD(D(s, 6), { day: 'numeric', month: 'short' })}</td>
        <td>${daysCell(days)}</td><td class="num"><span class="muted">${goal / 60} h goal</span></td><td colspan="3"><span class="pf-up">Starts ${fmtD(s, { weekday: 'long' })}, ${fmtD(s, { day: 'numeric', month: 'short' })}</span></td></tr>`;
      return `<tr class="${cur ? 'cur' : ''}"><td class="pf-wk">${icon('star')}Week ${i + 1}</td>
        <td class="pf-tl">${fmtD(s, { day: 'numeric', month: 'short' })} → ${fmtD(D(s, 6), { day: 'numeric', month: 'short' })}</td>
        <td>${daysCell(days)}</td>
        <td class="num" title="${hm(mins)}">${Math.round(mins)}<small> min</small></td>
        <td><span class="pf-bar eff"><span><i style="width:${Math.min(100, e * 100)}%"></i></span>${pct(e)}</span></td>
        <td title="${h.toFixed(1)} h of ${goal / 60} h"><span class="pf-bar score ${score >= 1 ? 'ok' : ''}"><span><i style="width:${Math.min(100, score * 100)}%"></i></span>${pct(score)}</span></td>
        <td>${aw ? `<span class="pf-award row ${aw[1]}" title="${aw[3]}"><span>${awIcon(aw)}<b>${aw[2]}</b>${cur ? '<em>so far</em>' : ''}</span><small>${aw[3]}</small></span>` : '<span class="muted">–</span>'}</td></tr>`;
    }).join('');
    const ref = all[all.length - 1] < t ? all[all.length - 1] : all[0] > t ? all[0] : t, wSun = D(ref, -weekday(ref)), wDays = [...Array(7)].map((_, k) => D(wSun, k));
    const span = pm === 'week' ? wDays : all;
    const sMins = span.reduce((a, d) => a + R.minutesOn(d), 0), sGoal = pm === 'week' ? SC.WEEK_MIN : span.reduce((a, d) => a + SC.DAY_MIN, 0), sScore = sMins / sGoal;
    const sEff = pm === 'week' ? R.weekEffectiveness(wSun) : null, sAw = pm === 'week' ? award(sMins / 60) : null;
    const sLab = pm === 'week' ? (wDays.includes(t) ? 'This week so far' : `Week of ${fmtD(wSun, { day: 'numeric', month: 'short' })}`) : `${fmtD(month + '-01', { month: 'long' })} so far`;
    const pic = conf.perf ? `<img src="${conf.perf}" alt="">` : `<span class="pf-ph">${icon('star')}<b>Add a picture</b><small>Something that keeps you going</small></span>`;
    return sec('performance', 'st-perf', `${head2('Study Performance', fmtD(month + '-01', { month: 'long', year: 'numeric' }))}
      <div class="pf-body"><div class="pf-pic ${conf.perf ? '' : 'empty'}">${pic}<div class="pf-tools"><label>${conf.perf ? 'Change' : 'Choose'}<input type="file" accept="image/*" data-pick="perf" hidden></label>${conf.perf ? `<button data-act="st-rmimg" data-k="perf" aria-label="Remove picture">${icon('close')}</button>` : ''}</div></div>
        <div class="st-card pf-table ${sAw && sAw[1] === 'flame' ? 'on-fire' : ''}">
          <div class="pf-sum">
            <div class="pf-sum-n"><span class="st-eyebrow">${sLab}</span><b>${pct(sScore)}</b></div>
            <div class="pf-sum-m"><span class="pf-mbar"><i style="width:${Math.min(100, sScore * 100)}%" class="${sScore >= 1 ? 'ok' : ''}"></i></span>
              <div class="pf-facts"><span><b>${hm(sMins)}</b> studied</span><span><b>${Math.round(sGoal / 60)} h</b> ${pm === 'week' ? 'week' : 'month'} target</span><span><b>${sMins >= sGoal ? 'Met' : hm(sGoal - sMins)}</b> ${sMins >= sGoal ? 'target' : 'to go'}</span>${pm === 'week' ? `<span><b>${sEff == null || isNaN(sEff) ? '–' : pct(sEff)}</b> effectiveness</span>` : ''}${pm === 'week' && sAw ? `<span class="pf-award ${sAw[1]}">${awIcon(sAw)}<b>${sAw[2]}</b></span>` : ''}</div></div>
            ${segb('st-pf', 'st-pf', [['week', 'Week'], ['month', 'Month']], pm)}</div>
          ${rows ? `<div class="ss-wrap"><table class="ss pf"><thead><tr><th>Week No.</th><th>Timeline</th><th>Sun – Sat</th><th class="num">Week total</th><th>Effectiveness</th><th>Weekly score</th><th>Weekly award</th></tr></thead><tbody>${rows}</tbody></table></div>`
          : `<div class="st-empty">${icon('star')}<b>No weeks yet this month</b><span>Each week appears here from its Sunday.</span></div>`}</div></div>`);
  }

  /* ---------- chapter practice: every question in the bank tagged to a chapter ---------- */
  // built from the questions' own tags, so a new paper joins its chapters by itself
  let bank = null;
  function chapterQs(id) {
    if (!bank) { bank = {}; Object.values(QS).forEach(q => { const c = NS.forQuestion(q).ch; if (c) (bank[c] = bank[c] || []).push(q.id); }); }
    return bank[id] || [];
  }
  // only the questions still to get right, never answered first; the whole chapter once all are right. Shuffled for every new set
  function chapterOrder(id) {
    const seen = new Set(), ids = chapterQs(id), left = mastery(id).left, set = left.length ? left : ids;
    S.tests.forEach(t => (t.items || []).forEach(it => { if (it.r !== 's') seen.add(it.id); }));
    return [...shuffle(set.filter(q => !seen.has(q))), ...shuffle(set.filter(q => seen.has(q)))];
  }
  function practiceChapter(id) {
    if (S.practice && S.practice.chapterId === id) return go('run');
    const m = NS.chapter(id), order = m && !pausedTest(id) ? chapterOrder(id) : [];
    if (!order.length) return;
    const was = prCfg;                       // the Practice tab keeps its own choices
    prCfg = { pids: [], subj: 'all', count: order.length, noOpt: false, order, tmin: 0, label: `Practice, ${m.ch.title}`, chapterId: id };
    try { ACT.pstart(); } finally { prCfg = was; }
  }

  /* ---------- Mastered: the rules live in mastery.js ---------- */
  const TITLES = new Set(COURSES.flatMap(c => c.chapters.map(ch => ch.title)));
  const rightNow = () => MASTERY.rights(S.tests, S.practice, TITLES);
  const pairs = id => chapterQs(id).map(q => ({ id: q, pid: QS[q].pid }));
  const mastery = (id, right = rightNow(), tests = S.tests) => MASTERY.state(tests, id, pairs(id), right, today());
  const pausedTest = id => { const p = (S.paused || {})[id]; return p && !S.tests.some(t => t.id === p.id) ? p : null; };
  const dayName = ds => fmtD(ds, { day: 'numeric', month: 'long' }).replace(' ', '\u00a0');

  /* The test runs in the practice runner (S.practice with mt: 'full' | 'new'), with nothing marked until it is finished. */
  function testIntro(id) {
    const P = S.practice;
    if (P && P.mt && P.chapterId === id) return go('run');
    if (pausedTest(id)) return resumeTest(id);
    const st = mastery(id), m = NS.chapter(id); if (!st.test) return;
    const lasts = MASTERY.DAYS[Math.min(MASTERY.DAYS.indexOf(st.of) + 1, MASTERY.DAYS.length - 1)];
    smodal(`<h2>${st.test === 'new' ? 'Test the new questions' : st.retest ? 'Mastered retest' : 'Mastered test'}</h2><p>${esc(m.ch.title)}</p>
      <ul class="mt-facts"><li><b>${plural(st.size, 'question')}</b>, ${st.test === 'new' ? 'every new one' : 'the whole chapter'}</li><li><b>${MASTERY.need(st.size)} right</b> to pass. A skipped question counts as wrong</li>
        <li>Answers and solutions come at the end</li><li>Pause whenever you need to</li>${st.test === 'new' ? '' : `<li>Passing earns <b>Mastered</b> for ${lasts} days</li>`}</ul>
      <div class="m-actions"><button class="btn ghost" data-act="close">Not now</button><button class="btn" data-act="mt-go" data-ch="${id}">Start the test</button></div>`);
  }
  function startTest(id) {
    closeModal();
    if (activeFreeze() || blockStart('the Mastered test')) return;
    const st = mastery(id), m = NS.chapter(id); if (!st.test) return render();
    const ids = MASTERY.pick(st, pairs(id), shuffle), now = Date.now();
    S.practice = { id: 'p' + now, early: new Date().getHours() < 6, kind: 'practice', mt: st.test, known: [...new Set(Object.values(QS).map(q => q.pid))], label: `${st.test === 'new' ? 'New questions' : 'Mastered test'}, ${m.ch.title}`,
      chapterId: id, qids: ids, od: OPTIONS.forRun(S, ids, QS), typed: {}, noOpt: false, i: 0, ans: {}, res: {}, start: now, shownAt: now, time: {}, spent: 0, timer: null };
    save(); go('run');
  }
  function resumeTest(id) {
    const p = pausedTest(id); if (!p || blockStart('the test again')) return;
    delete S.paused[id]; p.start = p.shownAt = Date.now(); S.practice = p; save(); go('run');
  }
  // time on the question on screen
  const testTime = P => { const id = P.qids[P.i], now = Date.now(); P.time[id] = (P.time[id] || 0) + now - P.shownAt; P.shownAt = now; };
  // the time so far is logged; its productivity is only known when the test is finished
  function pauseTest() {
    const P = S.practice, r = run(), now = Date.now(); testTime(P);
    P.spent = (P.spent || 0) + now - P.start;
    if (r && r.ref === P.id) SC.finish(S, { now, productivity: 7, chapterId: P.chapterId, subj: NS.chapter(P.chapterId).subject.name });
    (S.paused = S.paused || {})[P.chapterId] = P; S.practice = null; save();
    go('study', NS.chapter(P.chapterId).subject.id); plainToast('Test paused. Carry on from its chapter.');
  }
  function endTest() {
    const P = S.practice; testTime(P);
    P.qids.forEach(id => { const ch = P.ans[id], q = QS[id];
      P.res[id] = { mode: 'mcq', ch: ch || null, r: !ch ? 's' : q.bonus || correctSet(q).includes(ch) ? 'c' : 'w', tm: Math.round((P.time[id] || 0) / 1000), ...(!ch && !(P.seen || {})[id] ? { nr: 1 } : {}) }; });
    closeModal(); justDone = P.id; _finish();
  }
  let justDone = null;                       // the test finished a moment ago
  const _finish = ACT.pfinish;
  ACT.pfinish = (...a) => {
    const P = S.practice; if (!P || !P.mt) return _finish(...a);
    const n = P.qids.filter(id => !P.ans[id]).length;
    if (n === P.qids.length) return smodal(`<h2>Leave the test?</h2><p>Nothing is answered yet, so it won’t count.</p><div class="m-actions"><button class="btn ghost" data-act="close">Keep going</button><button class="btn" data-act="mt-leave">Leave test</button></div>`);
    smodal(`<h2>Finish the test?</h2><p>${n ? `${plural(n, 'question')} not answered. ${n === 1 ? 'It counts' : 'They count'} as wrong.` : 'Every question is answered.'} ${MASTERY.need(P.qids.length)} of ${P.qids.length} right passes.</p>
      <div class="m-actions">${n ? '<button class="btn ghost" data-act="mt-gap">Go to the first unanswered</button>' : '<button class="btn ghost" data-act="close">Keep going</button>'}<button class="btn" data-act="mt-end">Finish test</button></div>`);
  };
  const _run = VIEWS.run;
  VIEWS.run = function () {
    const P = S.practice; if (!P || !P.mt) return _run.apply(this, arguments);
    const id = P.qids[P.i], q = QS[id], end = P.i === P.qids.length - 1, done = Object.keys(P.ans).length;
    (P.seen = P.seen || {})[id] = 1;
    return `<header class="run-head"><div><h1>${esc(P.label)}</h1><p class="muted">Question ${P.i + 1} of ${P.qids.length}, <span id="mt-n">${done}</span> answered</p></div>
      <div class="run-tools"><button class="btn quiet" data-act="mt-pause">Pause</button><button class="btn quiet focus-btn" data-act="focus" aria-pressed="${!!PREF.focus}" title="Focus mode (F)" aria-label="${PREF.focus ? 'Leave focus mode' : 'Focus mode'}">${svg('focus')}<span>${PREF.focus ? 'Leave focus' : 'Focus'}</span></button></div></header>
      <div class="pstrip${P.qids.length > 40 ? ' dense' : ''}" aria-hidden="true">${P.qids.map((x, i) => `<i class="${P.ans[x] ? 'a' : ''}${i === P.i ? ' cur' : ''}"></i>`).join('')}</div>
      <section class="sheet"><div class="qmeta"><b>${SUBJ[q.s]}</b><span>${esc(qLabel(q))}</span></div>${stemHTML(q)}
      <div class="opts" role="group" aria-label="Options">${OPTIONS.shown(P, id).map((n, i) => `<button class="opt" data-act="mt-pick" data-o="${n}" aria-pressed="${P.ans[id] === n}"><span class="bub ${P.ans[id] === n ? 'filled' : ''}">${i + 1}</span><span>${optText(q, n - 1)}</span></button>`).join('')}</div>
      <div class="exam-actions run-acts"><button class="btn quiet run-prev" data-act="pprev" ${P.i ? '' : 'disabled'}>Previous</button><button class="btn run-next run-main" data-act="pnext">${end ? 'Finish test' : 'Next question'}</button>${end ? '' : '<button class="btn quiet run-end" data-act="pfinish">Finish test</button>'}</div></section>`;
  };
  Object.assign(ACT, {
    'st-test': a => testIntro(a.dataset.ch), 'mt-go': a => startTest(a.dataset.ch), 'mt-pause': pauseTest, 'mt-end': endTest,
    'mt-leave': () => { closeModal(); const c = NS.chapter(S.practice.chapterId).subject.id; S.practice = null; save(); go('study', c); },
    'mt-gap': () => { closeModal(); const P = S.practice; pMove(P.qids.findIndex(id => !P.ans[id]) - P.i); },
    // an answer can be changed until the test is finished
    'mt-pick': a => { const P = S.practice; P.ans[P.qids[P.i]] = +a.dataset.o; save(); markPick('.opts', +a.dataset.o);
      const c = document.querySelector('.pstrip .cur'), n = $('#mt-n'); if (c) c.classList.add('a'); if (n) n.textContent = Object.keys(P.ans).length; }
  });
  // results of a chapter's test or Practice: what it means for the chapter
  const _results = VIEWS.results;
  VIEWS.results = function (id) {
    const html = _results.apply(this, arguments), at = S.tests.findIndex(t => t.id === id), t = S.tests[at < 0 ? S.tests.length - 1 : at], m = t && t.chapterId && NS.chapter(t.chapterId);
    if (!m) return html;
    const n = t.items.length, need = MASTERY.need(n), st = mastery(t.chapterId), ok = t.mt && MASTERY.passed(t);
    const then = t.mt === 'full' && ok ? mastery(t.chapterId, new Set(), S.tests.slice(0, S.tests.indexOf(t) + 1).filter(x => x.mt)) : null, till = then && SC.addDays(t.day, then.of || 14);
    const [h, p] = !t.mt ? [`${st.right} of ${plural(st.n, 'question')} right in this chapter`, st.test === 'full' ? 'All right. The Mastered test is open.' : st.test === 'new' ? 'The new questions are ready to test.' : st.left.length ? 'Practice brings back only the ones still to get right.' : 'Every question is right.']
      : ok ? t.mt === 'new' ? ['New questions passed', `${t.correct} of ${n} right. The chapter keeps its Mastered label.`] : ['Mastered', `${t.correct} of ${n} right. The chapter is complete, and the label lasts until ${dayName(till)}.`]
      : ['Not this time', `${t.correct} of ${n} right, and ${need} were needed. Get the missed ones right in this chapter’s Practice, then try again from ${dayName(SC.addDays(t.day, 1))}.`];
    // the star is won or lost here: it plays once, when the test has just been finished
    if (t.mt === 'full') {
      const till0 = S.tests.slice(0, S.tests.indexOf(t)).filter(x => x.mt), was = MASTERY.state(till0, t.chapterId, pairs(t.chapterId), new Set(), t.day), first = justDone === t.id; justDone = null;
      const star = ok ? then.star : was.live ? was.star : 0;
      if (star) {
        const head = ok ? MNAME[star] : `You lost the ${STARS[star]} star`;
        const line = ok ? `${t.correct} of ${n} right. The ${STARS[star]} star is yours until ${dayName(till)}.${star < 3 ? ` Pass the retest that day for the ${STARS[star + 1]} star.` : ' Pass the retest that day to keep it.'}` : `${p} Passing starts again from Mastered.`;
        const hero = STAR.html({ level: ok ? star : 0, size: 232, stage: true, hero: first ? (ok ? 'won' : 'lost') : '', from: ok ? (was.live ? was.star : 0) : star });
        return html.replace('</header>', () => `</header><section class="sheet star-card${first ? ' play' : ''}${ok ? '' : ' lost'}">${hero}<div><h2>${head}</h2><p>${line}</p><button class="btn" data-act="go" data-v="study" data-arg="${m.subject.id}">Back to chapters</button></div></section>`);
      }
    }
    const card = `<section class="sheet mt-res${ok ? ' ok' : ''}">${ok ? icon('star') : ''}<div><h2>${h}</h2><p>${p}</p></div><button class="btn${ok ? '' : ' quiet'}" data-act="go" data-v="study" data-arg="${m.subject.id}">Back to chapters</button></section>`;
    return html.replace('</header>', () => '</header>' + card);
  };

  /* ---------- Study → subject: the chapters ---------- */
  /* The ring around a chapter's number is how many of its questions count as right (mastery.js); once
     Mastered, its star stands there instead. The bar under the title is the same, one piece per chapter. */
  const chMinutes = (id, f) => S.study.sessions.filter(s => s.chapterId === id && f(s)).reduce((a, s) => a + sessMins(s), 0);
  const KINDS = [['study', 'Study', s => s.kind === 'study'], ['revision', 'Revision', s => s.kind === 'revision'], ['test', 'Test', s => s.auto]];
  /* The Mastered star (star.js): white, violet, then ember, one for each pass in a row. It takes the place of the ring, its
     light dims over the last five days, and once lost only the clear stone stays on the row. */
  const MNAME = ['', 'Mastered', 'Mastered²', 'Mastered³'], STARS = MNAME;
  const shine = st => Math.min(1, .3 + st.days * .14);
  function starModal(id) {
    const st = mastery(id), m = NS.chapter(id); if (!st.star) return;
    const next = Math.min(st.star + 1, 3), more = st.star < 3 ? `for the ${STARS[next]} star, which lasts ${MASTERY.DAYS[next - 1]} days` : 'to keep it for another 60 days';
    const head = st.live ? MNAME[st.star] : `You lost the ${STARS[st.star]} star`;
    const say = st.due ? `The ${STARS[st.star]} star is yours until tonight. ${st.left.length ? `Get the last ${plural(st.left.length, 'question')} right in Practice, then pass the retest today` : 'Pass the retest today'} ${more}.`
      : st.live ? `The ${STARS[st.star]} star is yours until ${dayName(st.until)}. Pass the retest that day ${more}.`
      : st.left.length ? `Get the last ${plural(st.left.length, 'question')} right in Practice, then pass the ${st.retest ? 'retest' : 'Mastered test'} to earn it back.`
      : st.wait ? 'The next test opens tomorrow. Pass it to start again from Mastered.'
      : st.retest ? `Its day passed without a retest. Pass one now ${more}.` : 'Pass the Mastered test to start again from Mastered.';
    const go = st.test === 'full' ? `<button class="btn" data-act="st-test" data-ch="${id}">${st.retest ? 'Take the retest' : 'Take the Mastered test'}</button>` : '';
    smodal(`<div class="star-m">${STAR.html({ level: st.live ? st.star : 0, life: shine(st), size: 232, stage: true })}<h2>${head}</h2><p class="star-ch">${esc(m.ch.title)}</p><p>${say}</p>
      <div class="star-go">${go}<button class="btn ${go ? 'ghost' : ''}" data-act="close">Close</button></div></div>`);
    STAR.scan();
  }
  ACT['st-star'] = a => starModal(a.dataset.ch);

  // the chapter on the clock now: a study session, or its own Practice
  function liveNow() {
    const r = run(); if (!r) return null;
    const P = S.practice, own = P && r.ref === P.id ? P.chapterId : null, id = r.chapterId || own;
    return id ? { id, kind: r.kind === 'study' || r.kind === 'revision' ? r.kind : 'test' } : null;
  }
  // all the time spent on the chapter in one figure; what it is made of shows on hover or a tap. A running session counts instead
  function chTime(id, live) {
    if (live && live.id === id) return `<span class="ch-live">${KINDS.find(k => k[0] === live.kind)[1]} <span data-ch-live>${clock(elapsed())}</span></span>`;
    const parts = KINDS.map(([, l, f]) => [l, chMinutes(id, f)]).filter(p => p[1] >= 1), sum = parts.reduce((a, p) => a + p[1], 0);
    return sum ? `<button class="ch-time" data-act="st-time" data-tip="${parts.map(p => `${p[0]} ${hm(p[1])}`).join(', ')}">${hm(sum)} spent</button>` : '';
  }
  ACT['st-time'] = () => {};                                    // the tap only brings up the tip
  function chapterRow(ch, x) {
    const dn = isDone(ch.id), P = S.practice, st = x.st[ch.id], n = st.n, t = esc(ch.title), mine = P && P.chapterId === ch.id ? P : null;
    const going = mine && !mine.mt, test = mine && mine.mt ? mine : pausedTest(ch.id), fresh = st.live ? st.fresh.length : 0;
    // one thing about the questions: where a run stands, or what is left
    const info = !n ? 'No questions yet' : test ? `${test === mine ? 'Test open' : 'Test paused'} at question ${test.i + 1} of ${test.qids.length}` : going ? `On question ${P.i + 1} of ${P.qids.length}`
      : st.live ? (st.left.length ? `${plural(st.left.length, fresh ? 'new question' : 'question')} to get right` : '') : st.wait ? 'Next test tomorrow' : st.test ? '' : st.right || st.was ? `${st.right} of ${plural(n, 'question')} right` : plural(n, 'question');
    // how long the star stays shows when the pointer is on it; on a phone, on its own page. The last day shows as the retest button
    const tip = !st.live ? '' : st.due ? `Last day${st.left.length ? '' : ', retest today'}` : `${plural(st.days, 'day')} left, until ${dayName(st.until)}`;
    const label = st.live ? ` <b class="ch-m" data-tip="${tip}">${MNAME[st.star]}</b>` : st.star ? ' <span class="ch-m">Star lost</span>' : ch.id === x.next ? ' <span class="ch-m">Up next</span>' : '';
    const share = n ? st.right / n : 0;
    const take = test ? 'Carry on with the test' : st.test === 'new' ? `Test the ${plural(st.size, 'new question')}` : st.test ? (st.retest ? 'Take the retest' : 'Take the Mastered test') : '';
    return `<li class="${dn ? 'done' : ''}${st.star ? ` star s${st.star}${st.live ? '' : ' out'}${st.due || st.live && st.days <= 5 ? ' soon' : ''}` : ''}${ch.id === x.next ? ' next' : ''}">
      ${st.star ? `<button class="ch-ring" data-act="st-star" data-ch="${ch.id}"${tip ? ` data-tip="${tip}"` : ''} aria-label="${st.live ? `${STARS[st.star]} star, ${tip}` : 'Lost star'}: ${t}">` : '<span class="ch-ring" aria-hidden="true">'}${st.star ? '' : `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="21.5"/>${share ? `<circle class="ch-got" cx="24" cy="24" r="21.5" pathLength="100" stroke-dasharray="${Math.max(3, share * 100).toFixed(1)} 100"/>` : ''}</svg>`}${st.star ? STAR.html({ level: st.live ? st.star : 0, life: shine(st), size: 46 }) + '</button>' : (dn ? icon('check') : ch.n ? `<b>${ch.n}</b>` : icon('practice')) + '</span>'}
      <div class="ch-t"><h3>${t}${label}</h3><p>${st.due && st.left.length ? '<b class="ch-soon">Last day</b>' : ''}${info ? `<span>${info}</span>` : ''}${take ? `<button class="ch-take" data-act="st-test" data-ch="${ch.id}" aria-label="${take}: ${t}">${take}</button>` : ''}${chTime(ch.id, x.live)}</p></div>
      <div class="ch-acts"><button class="btn small${ch.id === x.next ? '' : ' tint'}" data-act="st-startch" data-ch="${ch.id}" ${run() ? 'disabled title="A session is already running"' : ''} aria-label="${dn ? 'Revise' : 'Study'} ${t}">${dn ? 'Revise' : 'Study'}</button>
        <button class="btn small plain" data-act="st-practice" data-ch="${ch.id}" ${!n ? 'disabled' : test ? 'disabled title="Finish the test first"' : ''} aria-label="${going ? 'Carry on practising' : 'Practise'} ${t}">${going ? 'Carry on' : 'Practice'}</button></div></li>`;
  }
  function coursePage(id) {
    const c = COURSES.find(x => x.id === id), done = c.chapters.filter(ch => isDone(ch.id)).length, right = rightNow(), mts = S.tests.filter(t => t.mt), st = {};
    c.chapters.forEach(ch => { st[ch.id] = mastery(ch.id, right, mts); });
    const all = Object.values(st), sum = k => all.reduce((a, s) => a + s[k], 0), gold = all.filter(s => s.live).length;
    const up = R.upNext(), first = c.chapters.find(ch => !isDone(ch.id));
    const x = { st, live: liveNow(), next: up && up.startsWith(c.id + '-') ? up : first ? first.id : null };
    const list = l => `<ul class="chapters">${l.map(ch => chapterRow(ch, x)).join('')}</ul>`, book = c.chapters.filter(ch => ch.n), extra = c.chapters.filter(ch => !ch.n);
    const html = `<div class="st-course" style="--hue:${hue(c.id)}"><header class="page-head"><button class="link back" data-act="go" data-v="study">${icon('back')}Study</button><h1>${esc(c.name)}</h1>
      <div class="cp-bar" aria-hidden="true">${c.chapters.map(ch => { const s = st[ch.id], d = isDone(ch.id); return `<i title="${esc(chName(ch))}"><u style="width:${s.live || d ? 100 : s.n ? s.right / s.n * 100 : 0}%"></u></i>`; }).join('')}</div>
      <p class="cp-sum"><span><b>${done}</b> of ${countable(c)} chapters done</span>${gold ? `<span><b>${gold}</b> mastered</span>` : ''}<span><b>${sum('right').toLocaleString('en-IN')}</b> of ${sum('n').toLocaleString('en-IN')} questions right</span></p></header>
    <section class="card cp-list" data-stars>${list(book)}${extra.length ? `<h2 class="ch-more">Also in NEET</h2>${list(extra)}` : ''}</section></div>`;
    return html;
  }

  /* ---------- actions ---------- */
  Object.assign(ACT, {
    'st-wk': a => {
      if (schedMode() === 'month') { const [y, m] = cal.anchor.split('-').map(Number); cal.anchor = SC.dstr(new Date(y, m - 1 + +a.dataset.d, 1)); }
      else cal.anchor = D(cal.anchor, 7 * +a.dataset.d);
      reflow(+a.dataset.d);
    },
    'st-sched': a => { if (a.dataset.v === schedMode()) return; conf.sched = a.dataset.v; saveConf(); reflow(0); },
    'st-mo-week': a => { conf.sched = 'week'; cal.anchor = a.dataset.d; saveConf(); reflow(0); },
    'st-pf': a => { conf.pfMode = a.dataset.v; saveConf(); render(); },
    'pk-s': a => {
      pk.course = a.dataset.id;
      const c = COURSES.find(x => x.id === pk.course), next = R.upNext();
      if (!pk.ch || !pk.ch.startsWith(pk.course + '-')) pk.ch = next && next.startsWith(pk.course + '-') ? next : (c.chapters.find(ch => !isDone(ch.id)) || c.chapters[0]).id;
      document.querySelectorAll('.pk-s').forEach(b => { const on = b.dataset.id === pk.course; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
      const q = document.getElementById('pk-q'), l = document.getElementById('pk-list');
      if (q) q.value = '';
      if (l) { l.innerHTML = pkList(''); l.classList.remove('swap'); void l.offsetWidth; l.classList.add('swap'); const on = l.querySelector('.pk-row.on'); l.scrollTo({ top: on ? Math.max(0, on.parentNode.offsetTop + on.offsetHeight - l.clientHeight + 8) : 0, behavior: 'instant' }); }
      pkGlide(true);
      document.getElementById('pk-add').disabled = !pk.ch;
    },
    'pk-ch': a => {
      pk.ch = a.dataset.id;
      document.querySelectorAll('.pk-row').forEach(b => { const on = b === a; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); pkGlide();
      document.getElementById('pk-add').disabled = false;
    },
    'st-wk-today': () => { const d = cal.anchor < today() ? 1 : -1; cal.anchor = today(); reflow(d); },
    'st-sess': a => { ui.sess = a.dataset.v; dpClose(); render(); },
    'st-dates': () => dpOpen(),
    'st-dates-clear': () => { ui.from = ui.to = null; dpClose(); render(); },
    'st-sesk': a => { conf.sessKind = a.dataset.v; saveConf(); render(); },
    'st-plan': a => planModal(a.dataset.d),
    'st-plan-add': a => {
      const id = pk.ch, ds = a.dataset.d; if (!id) return;
      if (!plan().some(p => p.day === ds && p.chapterId === id)) S.study.plan.push({ id: 'p' + Date.now().toString(36), day: ds, chapterId: id });
      save(); closeModal(); render(); plainToast('Added to the schedule');
    },
    'st-plan-rm': a => { const p = S.study.plan.find(x => x.id === a.dataset.pid); if (p) p.rm = 1; save(); closeModal(); render(); },
    'st-card': a => cardModal(a),
    'st-open': a => { closeModal(); go('study', a.dataset.arg); },
    'st-chart': a => { conf.chart = a.dataset.v; saveConf(); render(); },
    'st-rmcover': a => { delete (conf.covers || {})[a.dataset.id]; saveConf(); render(); },
    'st-rmimg': a => { delete conf[a.dataset.k]; saveConf(); render(); },
    'st-practice': a => practiceChapter(a.dataset.ch)
  });

  /* ---------- segmented controls (a sliding pill) and select menus ---------- */
  const segAt = {};
  function placeSeg2(g) {
    if (!g) return;
    const key = g.dataset.seg || '';
    let ind = g.querySelector(':scope > .seg-ind');
    if (!ind) { ind = document.createElement('span'); ind.className = 'seg-ind'; ind.setAttribute('aria-hidden', 'true'); g.prepend(ind); }
    const b = g.querySelector(':scope > button.on');
    if (!b) { ind.style.opacity = 0; g.classList.add('ready'); return; }
    const to = { x: b.offsetLeft, y: b.offsetTop, w: b.offsetWidth, h: b.offsetHeight }, from = segAt[key];
    const put = p => { ind.style.width = p.w + 'px'; ind.style.height = p.h + 'px'; ind.style.transform = `translate(${p.x}px, ${p.y - 3}px)`; };
    ind.style.opacity = '';
    if (from && (from.x !== to.x || from.y !== to.y)) { ind.style.transition = 'none'; put(from); void ind.offsetWidth; ind.style.transition = ''; }
    else if (!g.classList.contains('ready')) { ind.style.transition = 'none'; put(to); void ind.offsetWidth; ind.style.transition = ''; }
    put(to); if (key) segAt[key] = to; g.classList.add('ready');
  }
  addEventListener('resize', () => document.querySelectorAll('.st-scope .seg').forEach(g => { g.classList.remove('ready'); placeSeg2(g); }));
  function enhanceSelects(root) {
    (root || document).querySelectorAll('select:not([data-fx]):not([multiple])').forEach(sel => {
      sel.dataset.fx = 1; sel.classList.add('fx-native'); sel.tabIndex = -1;
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'fx-sel';
      btn.setAttribute('aria-haspopup', 'listbox');
      const lab = sel.closest('label'); if (lab) { const tx = lab.querySelector('span'); tx && btn.setAttribute('aria-label', tx.textContent); }
      const sync = () => { const o = sel.options[sel.selectedIndex]; btn.innerHTML = `<span class="fx-v">${esc(o ? o.text : '')}</span>${icon('chev')}`; btn.disabled = sel.disabled; };
      sync(); sel.after(btn);
      new MutationObserver(sync).observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });
      sel.addEventListener('change', sync);
      btn.addEventListener('click', e => { e.preventDefault(); fxOpen(sel, btn); });
      btn.addEventListener('keydown', e => { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); fxOpen(sel, btn); } });
    });
  }
  let fx = null;
  function fxClose(focus) { if (!fx) return; fx.menu.remove(); fx.btn.classList.remove('open'); fx.btn.setAttribute('aria-expanded', 'false'); if (focus) fx.btn.focus(); fx = null; }
  function fxOpen(sel, btn) {
    if (fx && fx.sel === sel) return fxClose(true);
    fxClose();
    const menu = document.createElement('ul'); menu.className = 'fx-menu st-scope'; menu.setAttribute('role', 'listbox'); menu.tabIndex = -1;
    const opts = [...sel.options];
    menu.innerHTML = opts.map((o, i) => `<li role="option" data-i="${i}" aria-selected="${o.selected}" class="${o.disabled ? 'dim' : ''}">${icon('check')}<span>${esc(o.text)}</span></li>`).join('');
    document.body.appendChild(menu);
    const r = btn.getBoundingClientRect(), below = innerHeight - r.bottom - 12, above = r.top - 12;
    menu.style.minWidth = r.width + 'px'; menu.style.maxWidth = Math.max(r.width, Math.min(460, innerWidth - 24)) + 'px';
    const up = below < 240 && above > below, room = Math.min(340, (up ? above : below) - 6);
    menu.style.maxHeight = room + 'px'; menu.classList.toggle('up', up);
    const mw = menu.offsetWidth; menu.style.left = Math.min(r.left, innerWidth - mw - 12) + 'px';
    if (up) menu.style.bottom = (innerHeight - r.top + 6) + 'px'; else menu.style.top = (r.bottom + 6) + 'px';
    fx = { sel, btn, menu, act: Math.max(0, sel.selectedIndex) };
    btn.classList.add('open'); btn.setAttribute('aria-expanded', 'true');
    const hi = (i, scroll) => { fx.act = i; [...menu.children].forEach((li, k) => li.classList.toggle('act', k === i)); scroll && menu.children[i] && menu.children[i].scrollIntoView({ block: 'nearest' }); };
    const pick = i => { if (opts[i] && !opts[i].disabled) { sel.selectedIndex = i; sel.dispatchEvent(new Event('change', { bubbles: true })); } fxClose(true); };
    hi(fx.act, true); menu.focus({ preventScroll: true });
    menu.addEventListener('mousemove', e => { const li = e.target.closest('li'); if (li && +li.dataset.i !== fx.act) hi(+li.dataset.i); });
    menu.addEventListener('click', e => { const li = e.target.closest('li'); if (li) pick(+li.dataset.i); });
    let typed = '', tt;
    menu.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); hi(Math.min(opts.length - 1, fx.act + 1), true); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); hi(Math.max(0, fx.act - 1), true); }
      else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); hi(e.key === 'Home' ? 0 : opts.length - 1, true); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(fx.act); }
      else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); fxClose(true); }
      else if (e.key.length === 1) {
        typed += e.key.toLowerCase(); clearTimeout(tt); tt = setTimeout(() => typed = '', 700);
        const k = opts.findIndex(o => o.text.toLowerCase().startsWith(typed) || o.text.toLowerCase().includes(' ' + typed)); if (k >= 0) hi(k, true);
      }
    });
  }
  document.addEventListener('pointerdown', e => { if (fx && !fx.menu.contains(e.target) && !fx.btn.contains(e.target)) fxClose(); }, true);
  addEventListener('resize', () => fxClose());
  addEventListener('scroll', e => { if (fx && !fx.menu.contains(e.target)) fxClose(); }, true);

  /* ---------- the live sky (sky/sky.html, kept as built) ----------
     The frame is made once and never moved (moving an iframe reloads it in most browsers): it sits on the page over the
     .st-skyslot that Study leaves at the top, and hides on every other screen. */
  const skyWrap = document.createElement('section');
  skyWrap.id = 'skywrap'; skyWrap.className = 'sky card st-scope'; skyWrap.setAttribute('aria-label', 'Live sky'); skyWrap.hidden = true;
  skyWrap.innerHTML = '<iframe id="sky" title="Live sky"></iframe>';
  document.body.appendChild(skyWrap);
  function skySeason() {
    const s = conf.sky.season; if (s !== 'auto') return s;
    const m = new Date().getMonth() + 1;   // Indian year: Dec–Feb winter, Mar spring, Apr–Sep summer, Oct–Nov autumn
    return m === 12 || m <= 2 ? 'winter' : m === 3 ? 'spring' : m <= 9 ? 'summer' : 'autumn';
  }
  const skySrc = () => `sky/sky.html?embed&live&atmosphere=${conf.sky.atmosphere}&season=${skySeason()}&weather=${conf.sky.weather}`;
  let slot = null;
  const fitSky = () => {
    if (!slot || !slot.isConnected) { skyWrap.hidden = true; return; }
    const r = slot.getBoundingClientRect();
    Object.assign(skyWrap.style, { left: r.left + scrollX + 'px', top: r.top + scrollY + 'px', width: r.width + 'px', height: r.height + 'px' });
    skyWrap.hidden = false;
  };
  const ro = window.ResizeObserver ? new ResizeObserver(fitSky) : null;
  addEventListener('resize', fitSky);
  function placeSky() {
    if (ro && slot) ro.unobserve(slot);
    slot = document.querySelector('#main .st-skyslot');
    if (slot) {
      ro && ro.observe(slot); ro && ro.observe(document.body); ro && ro.observe($("#main"));
      const f = skyWrap.querySelector('iframe'), src = skySrc();
      if (f.dataset.src !== src) { f.dataset.src = src; f.src = src; }
    }
    fitSky();
  }

  /* ---------- Settings: the sky panel ---------- */
  const _settings = VIEWS.settings;
  VIEWS.settings = function () {
    const html = _settings.apply(this, arguments), k = conf.sky;
    const sg = (key, cur, opts) => `<div class="seg" role="group" data-sky="${key}"><span class="seg-ind" aria-hidden="true"></span>${opts.map(([v, l]) => `<button type="button" data-act="sky-set" data-k="${key}" data-v="${v}" aria-pressed="${cur === v}">${l}</button>`).join('')}</div>`;
    const row = (t, d, c) => `<div class="setrow"><div><b>${t}</b>${d ? `<span>${d}</span>` : ''}</div>${c}</div>`;
    const box = `<section class="sheet st-skyset"><h2>Sky panel</h2><p class="muted" style="margin:-8px 0 12px">The live sky at the top of Study. The scene itself stays as it was built.</p>
      ${row('Atmosphere', '', sg('atmosphere', k.atmosphere, [['golden', 'Golden'], ['pastel', 'Pastel'], ['crisp', 'Crisp'], ['moody', 'Moody']]))}
      ${row('Season', 'Follow the month uses the Indian year: winter Dec–Feb, spring March, summer Apr–Sep, autumn Oct–Nov.', sg('season', k.season, [['auto', 'Follow the month'], ['spring', 'Spring'], ['summer', 'Summer'], ['autumn', 'Autumn'], ['winter', 'Winter']]))}
      ${row('Weather', '', sg('weather', k.weather, [['clear', 'Clear'], ['rain', 'Rain'], ['snow', 'Snow']]))}</section>`;
    const i = html.indexOf('</section>');   // right after Comfort, before backup and Start over
    return i < 0 ? html + box : html.slice(0, i + 10) + box + html.slice(i + 10);
  };
  ACT['sky-set'] = el => { conf.sky[el.dataset.k] = el.dataset.v; saveConf(); render(); };

  /* ---------- Today's sheet (VIEWS.today calls this) ---------- */
  window.studySheet = (t, W, b1, b2) => {
    if (!S.study) return '';
    const tg = SC.target(S, t), fin = SC.minutesOn(S, t), r = run(), left = SC.lowersLeft(S, t);
    const canLower = tg > SC.FLOOR && (left > 0 || SC.lowered(S, t));
    const row1 = `<div class="omr-row"><span class="bub ${b1 ? 'filled' : ''}"></span><div><b>Study ${hoursLabel(tg)}${SC.lowered(S, t) ? ' <small class="st-lowtag">lowered</small>' : ''}</b><span>Logged today: <b>${hm(fin)} of ${hm(tg)}</b>.${canLower ? ` <button class="linkbtn" data-act="st-lower">Lower today’s target</button>` : ''}</span></div>${b1 ? '' : `<button class="btn" data-act="go" data-v="study">${r ? 'Open Study' : 'Start a session'}</button>`}</div>`;
    const row2 = `<div class="omr-row"><span class="bub ${b2 ? 'filled' : ''}"></span><div><b>${DAILY_Q} questions, then Review</b><span>${!W.t1 ? `Today: <b>${Math.min(W.qa, DAILY_Q)} of ${DAILY_Q}</b> questions. Review opens after them.` : b2 ? 'Done for today.' : plural(W.qLeft.length, 'question') + ' in Review still to answer right.'}</span></div>
      ${!W.t1 ? '<button class="btn" data-act="go" data-v="practice">Start a practice test</button>' : !b2 ? '<button class="btn" data-act="go" data-v="review">Open Review</button>' : ''}</div>`;
    return `<section class="sheet ${b1 && b2 ? 'is-done' : ''}"><h2>Today’s sheet</h2>${row1}${row2}
      <p class="muted st-rule">Both bubbles: a full day. One: a half day, which costs a purple heart. None: a blank day, which costs a red heart.</p></section>`;
  };

  /* ---------- achievements for the session system (the old study-time ones read the removed passive seconds) ---------- */
  const SS = () => (S.study && S.study.sessions) || [];
  const totH = () => SS().reduce((a, s) => a + sessMins(s), 0) / 60;
  const byDay = () => { const m = {}; SS().forEach(s => m[s.day] = (m[s.day] || 0) + sessMins(s)); return m; };
  const tenDays = () => Object.values(byDay()).filter(v => v >= SC.DAY_MIN).length;
  const bestWeek = () => { const suns = new Set(SS().map(s => SC.sunday(s.day))); return Math.max(0, ...[...suns].map(s => SC.weekMinutes(S, s))); };
  const effDay = () => Object.keys(byDay()).some(d => SC.effectiveness(S, d) >= 1);
  const focusWeek = () => [...new Set(SS().map(s => SC.sunday(s.day)))].some(s => SC.weekMinutes(S, s) >= 35 * 60 && SC.weekProductivity(S, s) >= 8);
  const fullMonth = () => { if (!S.study) return false; const cur = today().slice(0, 7); return [...new Set(SS().map(s => s.day.slice(0, 7)))].some(m => m < cur && m + '-01' >= SC.since(S) && !Object.entries(S.study.days).some(([d, x]) => d.slice(0, 7) === m && x.low)); };
  const NEW = [
    ['ss1', 'easy', 'On the Clock', 'Finish your first session of any kind', 'stopwatch', () => [Math.min(1, SS().length), 1]],
    ['sh25', 'moderate', 'Twenty-Five Hours', 'Log 25 hours of sessions', 'lamp', () => [Math.floor(totH()), 25]],
    ['sh100', 'hard', 'Hundred Hours', 'Log 100 hours of sessions', 'candle', () => [Math.floor(totH()), 100]],
    ['sh500', 'elite', 'Five Hundred Hours', 'Log 500 hours of sessions', 'hourglass', () => [Math.floor(totH()), 500]],
    ['sh1000', 'legendary', 'The Thousand', 'Log 1,000 hours of sessions', 'crown', () => [Math.floor(totH()), 1000]],
    ['sd10', 'moderate', 'Ten-Hour Day', 'Log 10 hours in one day', 'sun', () => [Math.min(1, tenDays()), 1]],
    ['sd10x7', 'hard', 'Seven Ten-Hour Days', 'Log 10 hours on seven days', 'sunrise', () => [tenDays(), 7]],
    ['sdeep', 'moderate', 'Deep Work', 'One Study or Revision session of 3 hours', 'mountain', () => [SS().some(s => !s.auto && sessMins(s) >= 180) ? 1 : 0, 1]],
    ['seff', 'hard', 'Full Effect', 'A day at 100% effectiveness or more', 'target', () => [effDay() ? 1 : 0, 1]],
    ['swb', 'moderate', 'Bronze Week', 'Log 35 hours in one Sunday-to-Saturday week', 'medal', () => [Math.min(35, Math.floor(bestWeek() / 60)), 35]],
    ['sws', 'hard', 'Silver Week', 'Log 49 hours in one week', 'medal', () => [Math.min(49, Math.floor(bestWeek() / 60)), 49]],
    ['swg', 'elite', 'Gold Week', 'Log 63 hours in one week', 'trophy', () => [Math.min(63, Math.floor(bestWeek() / 60)), 63]],
    ['swf', 'legendary', 'Flaming Fire', 'Log 70 hours in one week', 'flame', () => [Math.min(70, Math.floor(bestWeek() / 60)), 70]],
    ['sfocus', 'hard', 'Sharp Focus', 'A week of 35 hours or more at average productivity 8 or higher', 'eye', () => [focusWeek() ? 1 : 0, 1]],
    ['smonth', 'elite', 'No Shortcuts', 'A whole calendar month without lowering a day', 'shield', () => [fullMonth() ? 1 : 0, 1]]];
  NEW.forEach(([id, tier, name, desc, ic, prog]) => { if (!ACH.some(a => a.id === id)) { ACH.push({ id, cat: 'Study sessions', name, desc, icon: ic, prog }); ACH_TIER[tier].push(id); } });

  /* ---------- command palette ---------- */
  const _ck = ckCommands;
  ckCommands = function () { const l = _ck.apply(this, arguments); if (view !== 'exam') l.unshift({ ic: 'study', l: run() ? 'Open the running session' : 'Start a study session', g: 'Study', run: () => go('study') }); return l; };

  /* ---------- a change on Study repaints only the cards it changed; the sky, the timer and the rest stay as they are ---------- */
  let drawn = null;
  const cards = p => [...p.children].flatMap(s => s.dataset.st === 'focus' ? [...s.children] : [s]);
  PATCH.study = html => {
    const box = document.createElement('template'); box.innerHTML = html;
    const next = box.content.querySelector('.st-page'), page = document.querySelector('#main > .st-page'), old = drawn;
    if (!next) { drawn = null; return false; }
    const to = cards(next), at = page ? cards(page) : []; drawn = to.map(x => x.outerHTML);
    if (!page || !old || at.length !== to.length) return false;
    const act = document.activeElement;
    to.forEach((x, i) => { if (drawn[i] === old[i]) return;
      const sel = at[i].contains(act) && act.dataset && act.dataset.act ? `[data-act="${act.dataset.act}"]` + ['v', 'd', 'id'].filter(k => act.dataset[k]).map(k => `[data-${k}="${act.dataset[k]}"]`).join('') : '';
      x.style.animation = 'none'; at[i].replaceWith(x); if (sel) { const f = x.querySelector(sel); f && f.focus({ preventScroll: true }); } });
    return true;
  };
  // the schedule changes shape in place: its height eases to the new one while the days fade in
  function reflow(dir) {
    const was = document.querySelector('.st-week .wk-grid'), h = was ? was.offsetHeight : 0; render();
    const g = document.querySelector('.st-week .wk-grid'); if (!g || !h || calm()) return;
    const n = g.offsetHeight, ease = 'cubic-bezier(.22,1,.36,1)';
    if (n !== h) g.animate([{ height: h + 'px' }, { height: n + 'px' }], { duration: 380, easing: ease });
    [...g.children].forEach(c => { if (!c.matches('.wk-dow')) c.animate([{ opacity: 0, transform: `translateX(${dir * 14}px)` }, { opacity: 1, transform: 'none' }], { duration: 300, easing: ease }); });
  }

  /* ---------- every render: S.study ready, the open activity on the clock, the page in Study's look ---------- */
  const _render = render;
  render = function () {
    ensure(); syncAuto();
    const out = _render.apply(this, arguments);
    const main = $('#main'), on = view === 'study'; if (!on) dpClose();
    main.classList.toggle('st-scope', on);
    if (on) { main.querySelectorAll('.seg').forEach(placeSeg2); enhanceSelects(main); }
    document.querySelectorAll('.st-skyset .seg').forEach(g => placeSeg(g));
    placeSky(); STAR.scan();
    return out;
  };
  window.Study = { syncAuto, openActivity, conf, cal, ui, R };
  if (S && S.setup) { ensure(); syncAuto(); if (view !== 'exam' && !document.body.classList.contains('locked')) render(); }
})();
