/* host.js: what login.js, demo.js and the Rivalry page need to know about this app. */
window.HOST = {
  name: 'Ascension', app: 'ascension', look: 'asc', cloud: 'ascension.cloud', line: 'Every NEET chapter, until it’s mastered.',
  miss: 'Miss a day’s target and you lose one.', subjects: ['Physics', 'Chemistry', 'Biology'],
  joined: () => !!(S && S.setup), who: () => S && S.setup ? S.setup.name : '', nameIn: d => d.setup && d.setup.name,
  begin(name) { S.setup = { name: name.slice(0, 40), created: today() }; S.lastActive = today(); saveNow(); boot(); },
  /* the guided look around (demo.js); w is the window of the sample */
  tour(w) {
    const q = s => d => [...d.querySelectorAll(s)], head = t => d => q('h2')(d).filter(h => h.textContent.trim() === t).map(h => h.closest('section,.card,.sheet'));
    const RUN = `(()=>{const ids=Object.values(QS).filter(q=>NEET_SYLLABUS.forQuestion(q).ch==='phy11-10'&&!q.qi&&!q.bonus&&q.q.length<260&&q.o.every(Boolean)).sort((a,b)=>!!a.si-!!b.si).slice(0,10).map(q=>q.id),now=Date.now();
      S.practice={id:'p'+now,kind:'practice',label:'Practice, Thermal Properties of Matter',chapterId:'phy11-10',qids:ids,od:OPTIONS.forRun(S,ids,QS),typed:{},i:0,res:{},start:now,shownAt:now,time:{},timer:null};
      S.practice.res[ids[0]]={mode:'mcq',ch:correctSet(QS[ids[0]])[0],r:'c',tm:41}})()`;
    const CBT = `(()=>{const P=DATA.papers[0],ids=P.questions.map(q=>q.id),now=Date.now(),A=S.active={id:'t'+now,kind:'real',label:P.label+' real test',qids:ids,od:OPTIONS.forRun(S,ids,QS),pids:[P.id],ans:{},mark:{},seen:{},time:{},cur:ids.findIndex((id,i)=>i>=20&&!QS[id].qi),start:now-38*6e4,end:now+142*6e4,warned:{},shownAt:now};
      ids.slice(0,24).forEach((id,i)=>{A.seen[id]=1;if(i%7!==4)A.ans[id]=1+i%4;if(i%9===5)A.mark[id]=1})})()`;
    return { go: a => w.eval('go')(...a), undo: () => w.eval('S.practice=null;S.active=null;closeModal()'), list: [
      { go: ['today'], at: head('Today’s sheet'), t: 'Start here every day.', x: 'Reach the study target, then answer the day’s questions. Each part fills a bubble.' },
      { go: ['today'], at: q('.hearts-box'), pad: 14, t: 'Protect your hearts.', x: 'You get five a month. A day that falls short costs one. Run out, or leave three days blank, and you’re locked out.' },
      { go: ['study'], at: d => { const t = q('.st-timer')(d); return t.length ? t : q('.st-focus')(d); }, t: 'Time your study.', x: 'Pick a chapter and start the timer. Each session counts towards your day, your week and that chapter.' },
      { go: ['study', 'phy11'], at: d => q('.chapters>li')(d).slice(5, 10), t: 'Open a subject.', x: 'Every chapter shows how much of it you have right and the time you’ve spent. Study it or practise it from the same row.' },
      { go: ['study', 'phy11'], after: 1, on: () => w.eval(`ACT['st-star']({dataset:{ch:'phy11-01'}})`), pad: 16, at: d => q('.star-m>*')(d).slice(0, 3), t: 'Master the chapter.', x: 'Get every question right, then score 90% in its test to earn a star. It lasts 14 days. Pass again to hold it for 30, then 60.' },
      { go: ['practice'], at: d => q('main section.sheet')(d).slice(0, 1), t: 'Choose what to practise.', x: 'Take whole papers, one subject or a single chapter, with a timer or without.' },
      { on: () => w.eval(RUN), go: ['run'], at: d => q('main section.sheet')(d).slice(0, 1), t: 'Learn from each answer.', x: 'Check one question at a time. The explanation opens below it straight away.' },
      { go: ['review'], at: q('.rv-hero'), t: 'Mistakes come back.', x: 'Anything you get wrong or skip waits here until you answer it right.' },
      { go: ['real'], at: d => q('main section.sheet')(d).slice(0, 1), t: 'Sit a full paper.', x: '180 questions in 180 minutes, marked like NEET: +4 for right, −1 for wrong.' },
      { on: () => w.eval(CBT), go: ['exam'], at: q('.exam'), t: 'Ready for NEET on a computer.', x: 'NEET is planned to move on screen. Practise with a running clock, a question grid and Mark for review, so it already feels familiar.' },
      { go: ['achievements'], pad: 14, at: d => q('.adv-cat')(d).slice(0, 1), t: 'See your work add up.', x: 'Achievements unlock as you study, practise and improve. Each one keeps the date you earned it.' },
      { go: ['rivalry'], at: HOST.inRivalry('.stage'), t: 'Beat one person.', x: 'Invite someone who also uses Ascension and follow each other’s week here. When you both reach the week’s hours, the higher score wins.' }] };
  },
  // something inside the Rivalry page, placed where the page shows it
  inRivalry: s => d => { const f = d.querySelector('#rv'), e = f && f.contentDocument && f.contentDocument.querySelector(s); return e ? [{ getBoundingClientRect() { const a = f.getBoundingClientRect(), b = e.getBoundingClientRect(); return { left: a.left + b.left, right: a.left + b.right, top: a.top + b.top, bottom: Math.min(a.bottom, a.top + b.bottom) }; } }] : []; }
};
