/* Ascension: the main copy of the progress, online (Supabase), after Continue with Google.
   Every device logged in to the same account loads from it and saves to it. The device keeps its own copy first, so clicks
   stay instant and the app works offline. Two devices that both changed are joined with mergeProfiles (merge.js), so
   neither loses anything.
   The key in prime.js is Supabase's publishable key: it is meant to be public, and opens nothing without a login. */
(function(){
  const URL_=(window.PRIME||{}).url||'', PUB=(window.PRIME||{}).key||''; // prime.js
  const CK='ascension.cloud', PK='ascension.cloud.pkce', EVERY=60000, BUSY=2*60000, web=/^https?:/.test(location.protocol)&&!!URL_&&!window.SAMPLE;
  // {uid,email,access,refresh,exp,epoch,tests,at,stop}
  const get=()=>{try{return JSON.parse(localStorage.getItem(CK))||{}}catch(e){return{}}};
  const put=p=>{const c=Object.assign(get(),p);localStorage.setItem(CK,JSON.stringify(c));return c};
  let busy='',failed='',running=null;
  // of this tab only: the online version that S already holds, and the S.updatedAt that is online
  let rev=null,done=null,timer=null,due=0,lastPull=0;

  // ---------- talking to the backend ----------
  async function post(path,body,token){
    const r=await fetch(URL_+path,{method:'POST',headers:Object.assign({apikey:PUB,'Content-Type':'application/json'},token?{Authorization:'Bearer '+token}:{}),body:JSON.stringify(body)});
    const j=await r.json().catch(()=>null);
    if(!r.ok)throw Object.assign(new Error((j&&(j.message||j.msg||j.error_description))||'HTTP '+r.status),{status:r.status});
    return j;
  }
  const keep=t=>put({access:t.access_token,refresh:t.refresh_token,exp:Date.now()+t.expires_in*1000});
  async function token(){
    const c=get();if(!c.refresh)throw Object.assign(new Error('logged out'),{out:true});
    if(c.exp-Date.now()>60000)return c.access;
    try{return keep(await post('/auth/v1/token?grant_type=refresh_token',{refresh_token:c.refresh})).access}
    catch(e){if(e.status>=400&&e.status<500&&e.status!==429){put({access:null,refresh:null});e.out=true}throw e}
  }
  const rpc=async(fn,args)=>post('/rest/v1/rpc/'+fn,args||{},await token());

  // ---------- login: Google, with a one-time proof (PKCE) that only this browser holds ----------
  const b64=u8=>btoa(String.fromCharCode(...u8)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const home=()=>location.origin+location.pathname.replace(/index\.html$/,'');
  async function login(){
    const v=b64(crypto.getRandomValues(new Uint8Array(48))),ch=b64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v))));
    localStorage.setItem(PK,v);if(saveT)saveNow();
    location.href=URL_+'/auth/v1/authorize?'+new URLSearchParams({provider:'google',redirect_to:home(),code_challenge:ch,code_challenge_method:'s256',prompt:'select_account'});
  }
  async function back(){ // returning from Google
    const q=new URLSearchParams(location.search),code=q.get('code'),v=localStorage.getItem(PK);
    if(!v||!(code||q.get('error')))return;
    localStorage.removeItem(PK);history.replaceState(null,'',location.pathname);
    if(!code)return Login.note(/not registered/i.test(q.get('error_description')||'')?'not registered':'Google login was not finished. Please try again.');
    busy='Logging in…';paint();
    try{
      const t=await post('/auth/v1/token?grant_type=pkce',{auth_code:code,code_verifier:v});
      const was=get().uid;if(was!==t.user.id)localStorage.removeItem(CK);
      if(was&&was!==t.user.id){S=blank();saveNow();boot()} // someone else on this browser: their progress is their own, and stays online
      keep(t);put({uid:t.user.id,email:t.user.email,stop:get().stop==='locked'?'locked':null}); // only the backend opens a locked app
      rev=done=null;
    }catch(e){busy='';return Login.note('Login did not work. Please try again.')}
    busy='';paint();
  }
  function logout(quiet){
    const a=get().access;put({access:null,refresh:null});paint();if(!quiet)plainToast('Logged out. Your progress here is unchanged.');
    if(!quiet)Login.check();
    if(a)fetch(URL_+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:PUB,Authorization:'Bearer '+a}}).catch(()=>{});
  }

  // ---------- loading and saving ----------
  const idle=()=>!S.active&&!S.practice;
  const bare=()=>!S.tests.length&&!S.xp&&!Object.keys(S.review).length&&!(S.study&&S.study.sessions.length);
  // bring an online version into this device; an open test or practice set stays exactly as it is
  function take(remote){
    const was=S,free=idle(),clean=S.updatedAt===done,before=JSON.stringify(S);
    // a browser just set up has nothing of its own: every single value comes from online
    const m=mergeProfiles(bare()?Object.assign({},S,{updatedAt:0}):S,remote);
    m.setup=Object.assign({},was.setup,{name:(m.setup&&m.setup.name)||was.setup.name});
    if(!free)['active','practice'].forEach(k=>{m[k]=was[k]});
    else['active','practice'].forEach(k=>{if(m[k]&&m.tests.some(t=>t.id===m[k].id))m[k]=null}); // finished on another device
    S=m;if(clean)done=S.updatedAt;
    if(JSON.stringify(S)===before)return;
    try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
    const el=document.activeElement,typing=el&&/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
    if(!free||view==='setup'||document.body.classList.contains('locked'))return;
    if(activeFreeze()){view='today';render();return showFreeze()}
    if(!typing&&!$('#modal').classList.contains('open'))render();
  }
  async function sync(pull){
    let c=get();if(!c.refresh||!S||!S.setup)return;
    if(saveT)saveNow();
    if(rev==null||c.stop||(pull&&idle())){
      if(c.epoch==null)await rpc('rv_join',{p_app:'ascension',p_name:String(S.setup.name||'').trim().slice(0,40)||'Learner'});
      const g=await rpc('rv_load_progress');lastPull=Date.now();
      if(g.locked)return put({stop:'locked'}); // a fall in Rivalry: lock.js
      if(c.epoch!=null&&g.epoch!==c.epoch)return put({stop:'paused'});
      c=put({epoch:g.epoch,stop:null});
      if(g.data&&g.rev!==rev)take(g.data);
      rev=g.rev;
    }
    for(let i=0;i<4;i++){
      if(saveT)saveNow();
      const mark=S.updatedAt||0;if(done===mark)return put({at:Date.now(),tests:S.tests.length});
      let r;
      try{r=await rpc('rv_save_progress',{p_data:S,p_rev:rev,p_epoch:c.epoch})}
      catch(e){if(e.message==='locked')return put({stop:'locked'});throw e}
      if(r.ok){rev=r.rev;done=mark;return put({at:Date.now(),tests:S.tests.length})}
      if(r.why!=='newer')return put({stop:'paused'});
      if(r.data)take(r.data); // another device saved in between: join it here first, then save the joined version
      rev=r.rev||0;
    }
    throw new Error('busy');
  }
  function copy(asked,pull){
    if(!web||running)return running;
    clearTimeout(timer);timer=null;
    const run=async()=>{
      try{await sync(asked||pull);failed='';if(asked)plainToast(get().stop?'Online storage is paused.':'Your progress is saved online.')}
      catch(e){
        if(/other app/.test(e.message)){logout(true);failed='other'}else failed=e.out?'':'net';
        if(e.out||failed==='other')Login.check();
        if(asked)plainToast(e.out?'Please log in again.':'Could not save online just now.');
      }
    };
    if(asked){busy='Saving…';paint()}
    return running=(navigator.locks?navigator.locks.request('ascension.cloud',run):run()).finally(()=>{running=null;busy='';paint();if(lock)lock.check();if(S&&S.setup&&rev!=null&&!failed&&S.updatedAt!==done)queue()});
  }
  // a few seconds after a change; at most every two minutes while a test or practice set is open
  function queue(){
    if(!get().refresh)return;const at=Date.now()+(S&&!idle()?BUSY:5000);
    if(timer&&due<=at)return;clearTimeout(timer);due=at;timer=setTimeout(()=>{timer=null;copy()},at-Date.now());
  }
  // is the online copy working?
  window.Cloud={me:get,token,rpc,login,logout,copy:()=>copy(false,true)}; // login.js and the Rivalry page
  window.cloudMain=()=>{const c=get();return web&&!!c.refresh&&!c.stop&&!failed&&rev!=null};

  // ---------- Settings card ----------
  function cardHTML(){
    if(!URL_)return'';
    const c=get(),dis=busy?' disabled':'';
    const when=c.at?`Saved online ${new Date(c.at).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})}, ${plural(c.tests||0,'test')}.`:'Not saved online yet.';
    const st=busy||(c.stop?'Online storage is paused. Your progress here is unchanged.':when+(failed==='net'?' Could not reach it just now; it will try again.':' Saves and loads by itself on every device you log in on.'));
    return`<section class="sheet" id="cloudcard"><h2>Online storage</h2>${c.refresh
      ?`<p id="cloudstat" aria-live="polite" style="margin-bottom:6px">${esc(st)}</p><p class="muted" style="margin-bottom:14px">Logged in as ${esc(c.email)}.</p><div class="row">${c.stop?'':`<button class="btn" data-act="clcopy"${dis}>Sync now</button>`}<button class="btn quiet" data-act="clout"${dis}>Log out</button></div>`
      :`<p style="margin-bottom:14px">${busy?esc(busy):!web?'Google login works on the web address only.':c.uid&&failed!=='other'?'Logged out. Log in to keep saving online.':'Log in and your progress is saved online, and loads on every device you log in on.'}</p>
       ${failed==='other'?'<div class="error" style="margin-bottom:14px">That Google account belongs to someone else’s study app. Log in with your own.</div>':''}${web?`<button class="btn" data-act="clin"${dis}>Continue with Google</button>`:''}`}</section>`}
  function paint(){const n=document.getElementById('cloudcard');if(n&&view==='settings')n.outerHTML=cardHTML()}
  const _set=VIEWS.settings;VIEWS.settings=a=>{const h=_set(a),i=h.indexOf('<section class="sheet"><h2>Learner');return i<0?h+cardHTML():h.slice(0,i)+cardHTML()+h.slice(i)};
  ACT.clin=()=>login();ACT.clout=()=>logout();ACT.clcopy=()=>copy(true);

  // ---------- closed after a fall in Rivalry (lock.js) ----------
  const lock=web&&RivalryLock({app:'Ascension',locked:()=>get().stop==='locked',out:()=>!get().refresh,busy:()=>!!(S&&(S.active||S.practice||(S.study&&S.study.running))),rpc,login,
    opened:()=>{put({stop:null});plainToast('Ascension is open again.');copy(false,true)}});

  if(web){
    const _save=saveNow;saveNow=function(){_save();queue()};
    back().then(()=>{if(get().refresh)Login.check();copy(false,true)});
    setInterval(()=>{if(S&&S.setup&&(failed||get().stop||(!document.hidden&&idle()&&Date.now()-lastPull>=EVERY-1000)))copy(false,true)},EVERY);
    addEventListener('online',()=>copy(false,true));
    document.addEventListener('visibilitychange',()=>{if(!S||!S.setup)return;document.hidden?setTimeout(()=>copy(),400):copy(false,true)});
  }

  // ---------- Rivalry: the scoreboard and its notifications fill themselves from here; nothing below changes S ----------
  // look: what the app knows now -> { live, ended, week, days, ach }; rpc: the logged-in backend; ready: progress is in step
  // Each thing goes out once. The backend also ignores repeats, so two devices never announce the same thing twice.
  function rivalry(KEY, look, rpc, ready) {
    const mem = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
    const keep = m => { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) {} };
    let busy = false, wait = 0;
    async function run() {
      const uid = ready(); if (!uid || busy || Date.now() < wait) return;
      busy = true;
      let m = mem(); if (m.uid !== uid) m = { uid, days: {}, ev: [] };
      if (m.v !== 2) { m.v = 2; m.days = {}; }   // days are taken from 27 December: tell them again
      const now = Date.now(), n = look();
      // a refusal (a closed day) is final; no connection, or a locked account, is tried again
      const send = async (fn, args) => { try { await rpc(fn, args); } catch (e) { if (e.status !== 400 || e.out || e.message === 'locked') throw e; } };
      const event = async (kind, key, data) => { const k = kind + ':' + key; if (m.ev.includes(k)) return; await send('rv_post_event', { p_kind: kind, p_key: key, p_data: data }); m.ev = [...m.ev, k].slice(-120); keep(m); };
      try {
        const L = n.live, sig = L ? L.id + '|' + L.subject + (L.practice ? '|p' : '') : '';
        if (L ? sig !== m.live || now - m.liveAt > 3600e3 : m.live) {
          await send('rv_live', { p_on: !!L, p_subject: L ? L.subject : '', p_since: new Date(L ? L.since : now).toISOString(), p_practice: !!(L && L.practice) });
          m.live = sig; m.liveAt = now; keep(m);
        }
        // a run of short sessions is announced once: no second start is told within 30 minutes. Practice is never told at its start
        if (L && !L.practice && now - L.since < 30 * 60e3 && !m.ev.includes('session_start:' + L.id)) {
          if (now - m.toldAt < 30 * 60e3) m.ev.push('session_start:' + L.id);
          else { await event('session_start', L.id, { subject: L.subject }); m.toldAt = now; }
          keep(m);
        }
        // a finished session is told with its length; practice only from 30 minutes. Sessions from before this device was connected are not news
        if (!m.fin) m.fin = n.ended.map(s => s.id);
        else for (const s of n.ended) if (!m.fin.includes(s.id)) {
          if (s.minutes >= (s.practice ? 30 : 1)) await event(s.practice ? 'practice_end' : 'session_end', s.id, { subject: s.subject, minutes: s.minutes, end: s.end });
          m.fin = [...m.fin, s.id].slice(-120); keep(m);
        }
        for (const d of n.days) {
          const s = [d.minutes, d.target, d.productivity, d.bubbles].join();
          if (m.days[d.day] !== s && (m.days[d.day] || d.minutes || d.bubbles)) {
            await send('rv_report_day', { p_day: d.day, p_minutes: d.minutes, p_target: d.target, p_productivity: d.productivity, p_bubbles: d.bubbles });
            m.days[d.day] = s; keep(m);
          }
          if (d.lowered) await event('day_lowered', d.day + ':' + d.lowered.now, d.lowered);
          if (d.minutes >= d.target) await event('day_goal', d.day, { minutes: d.target });
        }
        Object.keys(m.days).forEach(k => { if (!n.days.some(d => d.day === k)) delete m.days[k]; });
        if (n.week.minutes >= n.week.target) await event('week_goal', n.week.sunday, { minutes: n.week.target });
        // achievements from before this device was connected are not news
        const had = m.ach; if (!had) m.ach = n.ach.map(a => a.id);
        else for (const a of n.ach) if (!had.includes(a.id)) { if (a.today) await event('achievement', a.id, { name: a.name }); had.push(a.id); }
        keep(m);
      } catch (e) { wait = Date.now() + 30000; }
      busy = false;
    }
    setInterval(run, 4000); setTimeout(run, 1500);
    document.addEventListener('visibilitychange', () => setTimeout(run, 300)); addEventListener('online', () => { wait = 0; run(); });
    return run;
  }

  const SC=StudyCore;
  function look(){
    const t=today(),sunday=SC.sunday(t),r=S.study.running;
    const day=d=>{const x=S.study.days[d]||{},target=SC.target(S,d);
      return{day:d,minutes:Math.floor(SC.minutesOn(S,d)+1e-6),target,productivity:Math.round(SC.avgProductivity(S,d)*100)/100,bubbles:Math.round(dayLevel(d)/50),
        lowered:d===t&&x.low&&target<SC.DAY_MIN?{was:SC.DAY_MIN,now:target}:null}};
    return{
      live:r?{id:r.id,since:r.start,subject:r.subj&&r.subj!=='Mixed'?r.subj:'',practice:!!r.auto}:null,
      ended:S.study.sessions.filter(s=>s.end>Date.now()-12*3600e3).map(s=>({id:s.id,end:s.end,minutes:Math.floor((s.end-s.start)/60000),subject:s.subj&&s.subj!=='Mixed'?s.subj:'',practice:!!s.auto})),
      days:[SC.addDays(t,-1),t].filter(d=>SC.active(S,d)).map(day),
      week:{sunday,minutes:SC.weekMinutes(S,sunday),target:SC.WEEK_MIN},
      ach:Object.keys(S.ach).map(id=>({id,name:(ACH.find(a=>a.id===id)||{}).name||'',today:S.ach[id]===t}))
    };
  }
  window.rvLook=look;
  if(web)window.rvRun=rivalry('ascension.rivalry',look,rpc,()=>S&&S.setup&&S.study&&cloudMain()?get().uid:null);
})();
