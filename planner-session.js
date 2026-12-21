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
  let q=null;try{const u=new URLSearchParams(location.search);if(u.get('ps')){q={ps:+u.get('ps'),pb:u.get('pb')||'Study block',pd:u.get('pd')||'',pk:u.get('pk')||'',pc:u.get('pc')||'quiz'};sessionStorage.setItem('psess_req',JSON.stringify(q));}}catch(e){}
  if(!q){try{q=JSON.parse(sessionStorage.getItem('psess_req')||'null');}catch(e){}}
  return q&&q.ps>0?q:null;
 }
 function push(title,msg,close){
  const t=cfg&&cfg.ntfy;if(!t)return;const url='https://ntfy.sh/'+t;
  try{if(close&&navigator.sendBeacon){navigator.sendBeacon(url,title+': '+msg);return;}}catch(e){}
  try{fetch(url,{method:'POST',body:msg,headers:{Title:title,Tags:'hourglass',Priority:'high'},keepalive:true}).catch(()=>{});}catch(e){}
 }
 const awayTot=()=>S.away.reduce((a,x)=>a+x.ms,0)+(S.awayAt?now()-S.awayAt:0);
 const idleTot=()=>S.idle.reduce((a,x)=>a+x.ms,0);
 const plannedMs=()=>S.ps*60000;
 function verdict(){
  const longIdle=S.idle.some(x=>x.ms>=LONG_IDLE),longAway=S.away.some(x=>x.ms>=LONG_AWAY)||awayTot()>=LONG_AWAY;
  const engagedOk=S.active>=Math.min(plannedMs(),(S.doneAt?S.doneAt-S.t0:plannedMs()))*0.7;
  const disengaged=longIdle||longAway||!engagedOk;
  return{complete:!!S.doneAt&&!disengaged,disengaged,longIdle,longAway,engagedOk};
 }
 function stats(){
  const v=verdict();
  return `${S.who} · ${S.pb}${S.what?' · '+S.what:''}\nActive on the task: ${dur(S.active)} of ${S.ps} min planned\nOff screen: ${S.away.length}× (${dur(awayTot())})${S.away.length?' · longest '+dur(Math.max(...S.away.map(x=>x.ms))):''}\nNot engaging (no activity 2+ min): ${S.idle.length}× (${dur(idleTot())})`+(v.disengaged?`\n⚠ Long disengagement: counted as not completed`:'');
 }
 function ui(){
  if(!bar){bar=document.createElement('div');bar.id='psessBar';bar.style.cssText='position:fixed;left:10px;bottom:10px;z-index:99999;background:#1B2D4E;color:#fff;font:bold 13px Arial,sans-serif;padding:9px 13px;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.25);max-width:calc(100vw - 20px)';document.body.appendChild(bar);}
  const left=plannedMs()-(now()-S.t0);
  bar.textContent=S.ended?(S.ended==='done'?'✅ Session complete':'⛔ Session incomplete'):`⏱ ${S.pb}: ${left>0?clock(left)+' left':'time up'} · active ${clock(S.active)}${S.away.length?' · left screen '+S.away.length+'×':''}${S.doneAt?' · submitted ✓':''}`;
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
 }
 function step(){
  if(!S||S.ended)return;const t=now(),vis=!document.hidden,foc=document.hasFocus()||(document.activeElement&&document.activeElement.tagName==='IFRAME');
  let speaking=false;try{speaking=window.speechSynthesis&&speechSynthesis.speaking;}catch(e){}
  if(speaking||(vis&&document.activeElement&&document.activeElement.tagName==='IFRAME'))lastAct=t; // listening to Read to me, or watching an embedded video
  if(vis&&foc&&!S.awayAt){
   if(t-lastAct>IDLE){if(!S.idleAt)S.idleAt=lastAct+IDLE;}
   else{if(S.idleAt)endIdle();S.active+=1000;}
  }
  if(S.pc==='lesson'&&!S.doneAt&&S.active>=plannedMs()*0.8){S.doneAt=t;S.what='lesson';save();push('Lesson done: '+S.who,stats());}
  if(t-S.t0>=plannedMs())finish();
  if(S.active%5000===0)save();ui();
 }
 window.PSESS={
  init(o){
   cfg=o||{};const q=req();if(!q)return;
   const id=[q.pk,q.pd,q.pb].join('|');let old=load();
   S=old&&old.id===id?old:{id,who:cfg.who||'Student',pb:q.pb,pd:q.pd,ps:q.ps,pc:q.pc,t0:now(),active:0,away:[],idle:[],awayAt:null,idleAt:null,doneAt:0,what:'',ended:null,sent:0};
   if(S.awayAt){const ms=now()-S.awayAt;S.awayAt=null;if(ms>=1500)S.away.push({at:now()-ms,ms});}
   save();
   ['keydown','pointerdown','pointermove','input','change','wheel','touchstart','scroll'].forEach(ev=>window.addEventListener(ev,()=>{lastAct=now();},{capture:true,passive:true}));
   document.addEventListener('visibilitychange',()=>{document.hidden?leave():back();});
   window.addEventListener('blur',()=>setTimeout(()=>{const a=document.activeElement;if(!document.hasFocus()&&!(a&&a.tagName==='IFRAME')&&!document.hidden)leave();},400));
   window.addEventListener('focus',back);
   window.addEventListener('pagehide',()=>{if(!S||S.ended)return;save();push('Left the session: '+S.who,stats()+'\nClosed or left the page with '+clock(Math.max(0,plannedMs()-(now()-S.t0)))+' still to go.',true);});
   clearInterval(tick);tick=setInterval(step,1000);ui();
  },
  active(){return !!S&&!S.ended;},
  kind(){return S&&S.pc;},
  // the student handed the work in (a quiz, a set of maths problems, a topic's tasks)
  complete(what){
   if(!S||S.ended)return;if(S.pc==='lesson')return;
   endIdle();S.doneAt=now();S.what=String(what||'').slice(0,120);save();ui();
   push('Submitted: '+S.who,stats()+'\nSubmitted after '+dur(now()-S.t0)+'.');
  }

 };
})();
