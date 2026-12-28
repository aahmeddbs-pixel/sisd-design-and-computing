/* ===== Planner session tracker: active on-screen engagement for a study block opened from the family planner =====
   Opened as ...?ps=<screen minutes>&pb=<block>&pd=<date>&pk=<kid>&pc=<quiz|maths|lesson>. Counts active time only while this
   screen is visible, focused and being used; logs every screen switch and every long spell with no engagement, with durations;
   tells the student when time is up; sends the parent a phone alert on submission, on an incomplete session and if the page is closed. */
(function(){
 if(window.PSESS)return;
 const IDLE=120000,LONG_IDLE=300000,LONG_AWAY=300000,KEY='psess_v1';
 const now=()=>Date.now(),pad=n=>String(n).padStart(2,'0');
 const dur=ms=>{const t=Math.round(Math.max(0,ms)/1000),m=Math.floor(t/60),s=t%60;return m?(m+' min'+(s?' '+s+' s':'')):s+' s';};
 const clock=ms=>{const t=Math.max(0,Math.round(ms/1000));return Math.floor(t/60)+':'+pad(t%60);};
 let cfg=null,S=null,lastAct=now(),bar=null,tick=null;
 const load=()=>{try{return JSON.parse(sessionStorage.getItem(KEY)||'null');}catch(e){return null;}};
 const save=()=>{try{sessionStorage.setItem(KEY,JSON.stringify(S));}catch(e){}};
 function req(){ // the session asked for by the planner link (kept for this tab, so a sign-in in between does not lose it)
  let q=null;try{const u=new URLSearchParams(location.search);if(u.get('ps')){q={ps:+u.get('ps'),pm:+(u.get('pm')||0),pq:+(u.get('pq')||0),pb:u.get('pb')||'Study block',pd:u.get('pd')||'',pi:u.get('pi')||'',pdy:u.get('pdy')||'',pk:u.get('pk')||'',pc:u.get('pc')||'quiz',gk:((location.hash.match(/go=([^/&]+)/)||[])[1]||'')};sessionStorage.setItem('psess_req',JSON.stringify(q));}}catch(e){}
  if(!q){try{q=JSON.parse(sessionStorage.getItem('psess_req')||'null');}catch(e){}}
  return q&&q.ps>0?q:null;
 }
 function push(title,msg,close){
  /* pages that ask for it (cfg.mail) also email Dad once, when the session ends */
  try{if(cfg&&cfg.mail&&window.FAMMAIL&&S&&!S.mailed&&/^(Session complete|Incomplete session|Left the session)/.test(title)){S.mailed=1;save();
    FAMMAIL.send(title.split(':')[0]+' · '+S.who+' · '+S.pb,{Child:S.who,'Study block':S.pb,Result:title.split(':')[0],'Active time':FAMMAIL.mins(S.active),'Started':FAMMAIL.time(S.t0),'Questions':(S.qn||0)+(S.oq||0)+(S.pq?' (target '+S.pq+')':''),'Score':((S.qn||0)+(S.oq||0))?Math.round(((S.right||0)+(S.or||0))/((S.qn||0)+(S.oq||0))*100)+'%':'–','Details':msg},close);}}catch(e){}
  const t=cfg&&cfg.ntfy;if(!t)return;const url='https://ntfy.sh/'+t;
  try{if(close&&navigator.sendBeacon){navigator.sendBeacon(url,title+': '+msg);return;}}catch(e){}
  try{fetch(url,{method:'POST',body:msg,headers:{Title:title,Tags:'hourglass',Priority:'high'},keepalive:true}).catch(()=>{});}catch(e){}
 }
 const awayTot=()=>S.away.reduce((a,x)=>a+x.ms,0)+(S.awayAt?now()-S.awayAt:0);
 const idleTot=()=>S.idle.reduce((a,x)=>a+x.ms,0);
 const plannedMs=()=>S.ps*60000,minMs=()=>(S.pm||Math.round(S.ps*25/30))*60000;
 const gate=()=>{const minLeft=Math.max(0,minMs()-S.active),ptsLeft=Math.max(0,Math.ceil((S.pq||0)-(S.pts||0)));return{ok:!minLeft&&!ptsLeft,minLeft,ptsLeft};};
 const summary=()=>S?{who:S.who,pb:S.pb,pd:S.pd,ended:S.ended,active:S.active,wall:(S.doneAt||now())-S.t0,t0:S.t0,awayN:S.away.length,awayMs:awayTot(),idleN:S.idle.length,idleMs:idleTot(),qn:S.qn||0,right:S.right||0,pq:S.pq||0,minMs:minMs(),maxMin:S.ps,text:stats()}:null;
 /* a finished block that met the time, the questions and 70%+ ticks its slot on the family planner */
 /* a block that met its time and questions ticks its slot on the family planner with the real minutes studied; extra time afterwards is sent too */
 const planTick=upd=>{try{if(!S.pi||!S.pdy)return;if(upd){if(!S.ticked)return;}else{if(S.ticked||!gate().ok)return;S.ticked=1;save();}
  const q=(S.qn||0)+(S.oq||0),sc=q?Math.round(((S.right||0)+(S.or||0))/q*100):0;
  fetch('https://ntfy.sh/sisd-plan-ticks-7f3a9c21e4',{method:'POST',body:JSON.stringify({k:S.pk,d:S.pdy,i:S.pi,sid:String(S.t0),m:Math.round(S.active/60000),q,sc,at:now()}),keepalive:true}).catch(()=>{});}catch(e){}};
 const otMax=()=>S.ps*2*60000;   // extra time keeps counting after the session is complete, up to double the block
 function overtime(t){
  if(S.ended!=='done'||!S.ticked||S.otEnd)return false;
  if(S.active>=otMax()||t-S.t0>=otMax()+1800000){S.otEnd=1;save();planTick(true);ui();return false;}
  try{if(cfg.subj&&S.gk&&cfg.subj()!==S.gk)return false;}catch(e){}   // only while still on the same subject
  const vis=!document.hidden,foc=document.hasFocus()||(document.activeElement&&document.activeElement.tagName==='IFRAME');
  if(vis&&foc&&t-lastAct<=IDLE){S.active+=1000;S.ot=(S.ot||0)+1000;if(S.ot%60000===0){save();planTick(true);}if(S.ot%5000===0)save();ui();}
  return true;}
 const ended=()=>{if(S.sent)return;planTick();S.sent=1;save();try{cfg.onEnd&&cfg.onEnd(summary())}catch(e){}};
 function verdict(){
  const longIdle=S.idle.some(x=>x.ms>=LONG_IDLE),longAway=S.away.some(x=>x.ms>=LONG_AWAY)||awayTot()>=LONG_AWAY;
  const engagedOk=S.active>=minMs();
  const disengaged=longIdle||longAway||!engagedOk;
  return{complete:!!S.doneAt&&!disengaged,disengaged,longIdle,longAway,engagedOk};
 }
 function stats(){
  const v=verdict();
  const sc=S.qn?Math.round((S.right||0)/S.qn*100):null;
  return `${S.who} · ${S.pb}${S.what?' · '+S.what:''}\nScore: ${sc==null?'no questions answered':sc+'% ('+(S.right||0)+' / '+S.qn+' right)'}\nQuestions completed: ${S.qn||0}${S.pq?' (target '+S.pq+')':''}\nActive on the task: ${dur(S.active)} (needed ${Math.round(minMs()/60000)}–${S.ps} min)\nOff screen: ${S.away.length}× (${dur(awayTot())})${S.away.length?' · longest '+dur(Math.max(...S.away.map(x=>x.ms))):''}\nNot engaging (no activity 2+ min): ${S.idle.length}× (${dur(idleTot())})`+(v.disengaged?`\n⚠ Long disengagement: counted as not completed`:'');
 }
 function ui(){
  if(!bar){bar=document.createElement('div');bar.id='psessBar';bar.style.cssText='position:fixed;left:10px;bottom:10px;z-index:99999;background:#1B2D4E;color:#fff;font:bold 13px Arial,sans-serif;padding:9px 13px;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.25);max-width:calc(100vw - 20px)';document.body.appendChild(bar);}
  const left=plannedMs()-(now()-S.t0);
  const g=gate();
  bar.textContent=S.ended?(S.ended==='done'?'✅ Session complete'+(S.ticked&&!S.otEnd?' · '+clock(S.active)+' studied · keep going, extra time counts':S.ticked?' · '+clock(S.active)+' studied':''):'⛔ Session incomplete'):`⏱ ${S.pb}: active ${clock(S.active)} of ${Math.round(minMs()/60000)}–${S.ps} min${S.pq?' · questions '+Math.round(S.pts||0)+' / '+S.pq:''}${S.away.length?' · left screen '+S.away.length+'×':''}${g.ok?' · you can hand in ✓':''}`;
  bar.style.background=S.ended==='inc'?'#C0283A':S.ended?'#1E8A55':'#1B2D4E';
 }
 function modal(title,body,col){
  const m=document.createElement('div');m.style.cssText='position:fixed;inset:0;background:rgba(27,45,78,.7);z-index:100000;display:flex;align-items:center;justify-content:center;padding:16px';
  m.innerHTML=`<div style="background:#fff;border-top:8px solid ${col};border-radius:16px;max-width:420px;width:100%;padding:22px;text-align:center;font-family:Arial,sans-serif;color:#1B2D4E"><div style="font-size:26px;font-weight:bold;margin-bottom:8px">${title}</div><div style="font-size:15px;line-height:1.45;white-space:pre-line">${body}</div><button style="margin-top:16px;width:100%;border:0;border-radius:10px;padding:13px;font-size:16px;font-weight:bold;background:${col};color:#fff">OK</button></div>`;
  m.querySelector('button').onclick=()=>m.remove();document.body.appendChild(m);
 }
 function endIdle(){if(S.idleAt){const ms=now()-S.idleAt;S.idle.push({at:S.idleAt,ms});S.idleAt=null;save();}}
 function leave(){if(!S||S.ended||S.awayAt)return;S.awayAt=now();save();}
 function back(){if(!S||!S.awayAt)return;const ms=now()-S.awayAt;S.awayAt=null;if(ms>=1500)S.away.push({at:now()-ms,ms});lastAct=now();save();ui();}
 function finish(){
  if(S.ended)return;endIdle();const v=verdict();S.ended=v.complete?'done':'inc';save();ui();
  if(v.complete)modal('⏰ Time is up!','Well done, '+S.who+'. This session is complete.\nActive on the task: '+dur(S.active)+'.','#1E8A55');
  else{modal('⏰ Time is up: incomplete session',(S.doneAt?'You submitted, but you were off the task for too long, so this does not count as completed.':'The task was not finished in the time.')+'\nActive on the task: '+dur(S.active)+' of '+S.ps+' min.','#C0283A');
   push('Incomplete session: '+S.who,stats()+(S.doneAt?'':'\nTask not submitted in time.'));}
  ended();
 }
 function step(){
  if(!S)return;if(S.ended){overtime(now());return;}const t=now(),vis=!document.hidden,foc=document.hasFocus()||(document.activeElement&&document.activeElement.tagName==='IFRAME');
  let speaking=false;try{speaking=window.speechSynthesis&&speechSynthesis.speaking;}catch(e){}
  if(speaking||(vis&&document.activeElement&&document.activeElement.tagName==='IFRAME'))lastAct=t; // listening to Read to me, or watching an embedded video
  if(vis&&foc&&!S.awayAt){
   if(t-lastAct>IDLE){if(!S.idleAt)S.idleAt=lastAct+IDLE;}
   else{if(S.idleAt)endIdle();S.active+=1000;}
  }
  if(S.pc==='lesson'&&!S.doneAt&&S.active>=minMs()){S.doneAt=t;S.what='lesson';S.ended='done';save();ui();modal('⏰ Time is up!','Well done, '+S.who+'. You stayed on task for '+dur(S.active)+'.','#1E8A55');push('Session complete: '+S.who,stats());ended();return;}
  if(S.active>=plannedMs()||t-S.t0>=plannedMs()+1800000)finish();   // most active time reached, or far too long on the clock
  if(S.active%5000===0)save();ui();
 }
 window.PSESS={
  init(o){
   cfg=o||{};const q=req();if(!q)return;
   const id=[q.pk,q.pd,q.pb].join('|');let old=load();
   S=old&&old.id===id?old:{id,who:cfg.who||'Student',pb:q.pb,pd:q.pd,pi:q.pi,pdy:q.pdy,pk:q.pk,gk:q.gk,ot:0,oq:0,or:0,ps:q.ps,pm:q.pm,pq:q.pq,pts:0,qn:0,right:0,pc:q.pc,t0:now(),active:0,away:[],idle:[],awayAt:null,idleAt:null,doneAt:0,what:'',ended:null,sent:0};
   if(S.awayAt){const ms=now()-S.awayAt;S.awayAt=null;if(ms>=1500)S.away.push({at:now()-ms,ms});}
   save();
   ['keydown','pointerdown','pointermove','input','change','wheel','touchstart','scroll'].forEach(ev=>window.addEventListener(ev,()=>{lastAct=now();},{capture:true,passive:true}));
   document.addEventListener('visibilitychange',()=>{document.hidden?leave():back();});
   window.addEventListener('blur',()=>setTimeout(()=>{const a=document.activeElement;if(!document.hasFocus()&&!(a&&a.tagName==='IFRAME')&&!document.hidden)leave();},400));
   window.addEventListener('focus',back);
   window.addEventListener('pagehide',()=>{if(S&&S.ended==='done'&&S.ticked&&S.ot&&!S.otEnd){save();planTick(true);}if(!S||S.ended)return;save();push('Left the session: '+S.who,stats()+'\nClosed or left the page with '+clock(Math.max(0,plannedMs()-(now()-S.t0)))+' still to go.',true);});
   clearInterval(tick);tick=setInterval(step,1000);ui();
  },
  active(){return !!S&&!S.ended;},
  kind(){return S&&S.pc;},
  gate(){return S?gate():{ok:true};},
  summary(){return summary();},
  score(){return S&&S.qn?Math.round((S.right||0)/S.qn*100):0;},
  // work done after the session was complete: its questions count towards the slot's totals
  more(o){if(!S||S.ended!=='done'||!S.ticked||S.otEnd||(o.subj&&S.gk&&o.subj!==S.gk))return;S.oq=(S.oq||0)+(+o.qn||0);S.or=(S.or||0)+(+o.right||0);save();planTick(true);},
  notice(t,b,c){modal(t,b,c||'#1B2D4E');},
  // a piece of work handed in: adds its questions (pts: weighted by difficulty); returns true when the whole session is complete
  work(o){if(!S||S.ended)return true;S.qn=(S.qn||0)+(+o.qn||0);S.right=(S.right||0)+(+o.right||0);S.pts=(S.pts||0)+(+o.pts||(+o.qn||0));save();ui();
   const g=gate();if(!g.ok)return false;endIdle();S.doneAt=now();S.what=String(o.what||'').slice(0,120);S.ended=verdict().complete?'done':'inc';save();ui();
   if(S.ended==='done'){modal('✅ Handed in','Well done, '+S.who+'.\nActive on the task: '+dur(S.active)+' · '+S.qn+' questions.','#1E8A55');push('Submitted: '+S.who,stats());}
   else{modal('⛔ Incomplete session','You were off the task for too long, so this does not count as completed.','#C0283A');push('Incomplete session: '+S.who,stats());}
   ended();return true;},
  // what is still needed before the session can be handed in
  need(){if(!S)return'';const g=gate(),m=Math.ceil(g.minLeft/60000);return[m?m+' more minute'+(m>1?'s':'')+' of active work':'',g.ptsLeft?'about '+g.ptsLeft+' more question'+(g.ptsLeft>1?'s':''):''].filter(Boolean).join(' and ');}
 };
})();
