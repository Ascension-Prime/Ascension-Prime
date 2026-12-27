/* merge.js: joins two copies of one learner's progress (this device's and the online one, cloud.js) without losing anything. */
(function(){
  window.mergeProfiles=function(a,b){ // a = this device, b = the online copy; the newer one wins for single values, lists are joined
    const newer=(a.updatedAt||0)>=(b.updatedAt||0)?a:b,older=newer===a?b:a,m=Object.assign({},older,newer);
    const byId=new Map();[...(older.tests||[]),...(newer.tests||[])].forEach(t=>byId.set(t.id,t));
    m.tests=[...byId.values()].sort((x,y)=>(x.at||0)-(y.at||0));
    m.days=Object.assign({},older.days||{});for(const[d,r]of Object.entries(newer.days||{})){const o=m.days[d];m.days[d]=o?Object.assign({},o,r,{tests:Math.max(o.tests||0,r.tests||0),done:!!(o.done||r.done),t2:!!(o.t2||r.t2),rq:Object.assign({},o.rq,r.rq),clr:Object.assign({},o.clr,r.clr)}):r}
    m.disc=mergeDisc(a.disc,b.disc);
    // Study (study-core.js): sessions joined by id, lowerings kept, plans and chapters merged
    m.study=window.StudyCore?StudyCore.merge(a.study,b.study):(newer.study||older.study);
    m.ach=Object.assign({},older.ach||{},newer.ach||{});
    m.cleared=Object.assign({},older.cleared||{},newer.cleared||{});
    // Review: both lists joined; a question cleared on either browser after it was added stays cleared
    m.review=Object.assign({},older.review||{},newer.review||{});
    for(const id of Object.keys(m.review)){const c=m.cleared[id];if(c&&c>=(m.review[id].added||''))delete m.review[id]}
    // Mastered tests paused on either browser, until they are finished
    m.paused=Object.assign({},older.paused||{},newer.paused||{});
    for(const[c,p]of Object.entries(m.paused))if(byId.has(p.id)||(m.practice&&m.practice.id===p.id))delete m.paused[c];
    m.xp=Math.max(a.xp||0,b.xp||0);
    m.stats=Object.assign({},older.stats||{},newer.stats||{});
    m.updatedAt=Math.max(a.updatedAt||0,b.updatedAt||0);
    return m;
  };
  // every save is stamped, so the newer copy can be told
  const _saveNow=saveNow;saveNow=function(){if(S)S.updatedAt=Date.now();_saveNow()};
})();
