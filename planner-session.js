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
  let q=null;try{const u=new URLSearchParams(location.search);if(u.get('ps')){q={ps:+u.get('ps'),pm:+(u.get('pm')||0),pq:+(u.get('pq')||0),pb:u.get('pb')||'Study block',pd:u.get('pd')||'',pi:u.get('pi')||'',pdy:u.get('pdy')||'',pk:u.get('pk')||'',pc:u.get('pc')||'quiz',pst:u.get('pst')===null?-1:+u.get('pst'),gk:((location.hash.match(/go=([^/&]+)/)||[])[1]||(()=>{try{return (sessionStorage.getItem('sp_goto')||'').split('/')[0]}catch(e){return ''}})()||'')};sessionStorage.setItem('psess_req',JSON.stringify(q));}}catch(e){}
  if(!q){try{q=JSON.parse(sessionStorage.getItem('psess_req')||'null');}catch(e){}}
  return q&&q.ps>0?q:null;
 }
 function push(title,msg,close){
  /* pages that ask for it (cfg.mail) also email Dad once, when the session ends */
  try{if(cfg&&cfg.mail&&window.FAMMAIL&&S&&!S.mailed&&/^(Session complete|Incomplete session|Left the session)/.test(title)){S.mailed=1;save();
    FAMMAIL.send(title.split(':')[0]+' · '+S.who+' · '+S.pb,{Child:S.who,'Study block':S.pb,Result:title.split(':')[0],'Active time':FAMMAIL.mins(S.active),'Started':FAMMAIL.time(S.t0),'Questions':(S.qn||0)+(S.oq||0)+(S.pq?' (target '+S.pq+')':''),'Score':((S.qn||0)+(S.oq||0))?Math.round(((S.right||0)+(S.or||0))/((S.qn||0)+(S.oq||0))*100)+'%':'–','Details':msg,
      'What was done':(S.log||[]).slice(-12).map(x=>'• '+x).join('\n')||'',
      'What went well':[gate().ok?'Met the planned time and questions':'',S.away.length?'':'Stayed on the screen the whole time',S.idle.length?'':'Kept working without long pauses',((S.qn||0)+(S.oq||0))&&Math.round(((S.right||0)+(S.or||0))/((S.qn||0)+(S.oq||0))*100)>=80?'High score: '+Math.round(((S.right||0)+(S.or||0))/((S.qn||0)+(S.oq||0))*100)+'%':''].filter(Boolean).map(x=>'• '+x).join('\n')||'• Started the session',
      'What to improve':[gate().ok?'':'Reach '+Math.round(minMs()/60000)+' active minutes'+(S.pq?' and '+S.pq+' questions':'')+' next time',S.away.length?'Stay on the work: left the screen '+S.away.length+'× ('+dur(awayTot())+')':'',S.idle.length?'Keep going without long pauses ('+S.idle.length+'× not engaging)':'',((S.qn||0)+(S.oq||0))&&Math.round(((S.right||0)+(S.or||0))/((S.qn||0)+(S.oq||0))*100)<70?'Under 70%: go over the questions that went wrong':''].filter(Boolean).map(x=>'• '+x).join('\n')||'• Keep this up',
      'Reflection':S.refl?'Learned: '+S.refl.l+'\nDifficult: '+S.refl.d+'\nWill improve: '+S.refl.i:'due in the last minutes of the session'},close,{kid:S.pk==='OA'?'OA':'MA',title:S.pb});}}catch(e){}
  /* 28 Dec 2026: no more phone alerts through ntfy.sh */
 }
 const awayTot=()=>S.away.reduce((a,x)=>a+x.ms,0)+(S.awayAt?now()-S.awayAt:0);
 const idleTot=()=>S.idle.reduce((a,x)=>a+x.ms,0);
 const plannedMs=()=>S.ps*60000,minMs=()=>(S.pm||Math.round(S.ps*25/30))*60000;
 const gate=()=>{const minLeft=Math.max(0,minMs()-S.active),ptsLeft=Math.max(0,Math.ceil((S.pq||0)-(S.pts||0)));return{ok:!minLeft&&!ptsLeft,minLeft,ptsLeft};};
 const summary=()=>S?{who:S.who,pb:S.pb,pi:S.pi,pdy:S.pdy,refl:S.refl||null,pd:S.pd,ended:S.ended,active:S.active,wall:(S.doneAt||now())-S.t0,t0:S.t0,awayN:S.away.length,awayMs:awayTot(),idleN:S.idle.length,idleMs:idleTot(),qn:S.qn||0,right:S.right||0,pq:S.pq||0,minMs:minMs(),maxMin:S.ps,text:stats()}:null;
 /* a finished block that met the time, the questions and 70%+ ticks its slot on the family planner */
 /* a block that met its time and questions ticks its slot on the family planner with the real minutes studied; extra time afterwards is sent too */
 /* 30 Dec 2026: EVERY session reports to the planner, finished or not, late or not: at the start, every 5 active minutes,
    at the end and when the page closes. ok:1 only once the block's time and questions are met; the planner works out make-up and penalties. */
 const planTick=(upd,closing)=>{try{if(!S||!S.pi||!S.pdy)return;
  const m=Math.round(S.active/60000),q=(S.qn||0)+(S.oq||0),sc=q?Math.round(((S.right||0)+(S.or||0))/q*100):0,ok=gate().ok?1:0;
  const sig=m+'|'+q+'|'+ok;if(S.tsig===sig)return;   // 31 Dec 2026: nothing new, nothing sent (keeps the planner's store from overflowing)S.tsig=sig;if(ok)S.ticked=1;save();
  window.FAMNET&&FAMNET.tick({k:S.pk,d:S.pdy,i:S.pi,sid:String(S.t0),m,q,sc,ok,at:now()},closing);}catch(e){}};
 const otMax=()=>S.ps*2*60000;   // extra time keeps counting after the session is complete, up to double the block
 function overtime(t){
  if(S.ended!=='done'||!S.ticked||S.otEnd)return false;
  if(S.active>=otMax()||t-S.t0>=otMax()+1800000){S.otEnd=1;save();planTick(true);ui();return false;}
  try{if(cfg.subj&&S.gk&&cfg.subj()!==S.gk)return false;}catch(e){}   // only while still on the same subject
  const vis=!document.hidden,foc=document.hasFocus()||(document.activeElement&&document.activeElement.tagName==='IFRAME');
  if(vis&&foc&&t-lastAct<=IDLE){S.active+=1000;S.ot=(S.ot||0)+1000;if(S.ot%600000===0){save();planTick(true);}if(S.ot%5000===0)save();ui();}
  return true;}
 const ended=()=>{if(S.sent)return;planTick();S.sent=1;S.endAt=now();save();repSend(S.ended);try{cfg.onEnd&&cfg.onEnd(summary())}catch(e){}};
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
 const dayOf=ms=>new Date(ms+4*3600000).toISOString().slice(0,10);
 function repSend(){}   // the slot report emails were retired with ntfy.sh (28 Dec 2026)
 /* the end-of-session reflection: 3 minutes before the end (or at hand-in). Missing it adds 5 minutes to the next day's study */
 const RMIN=()=>S&&S.pk==='OA'?4:8;
 const BAD=/^(nothing|none|no|idk|i don'?t know|n\/a|na|not sure|everything|nothing much|it was fine|good|ok|okay)\W*$/i;
 const rOK=v=>{v=String(v||'').trim();return!BAD.test(v)&&v.split(/\s+/).filter(Boolean).length>=RMIN();};
 const RG={MA:{l:['What I learned','Name the actual idea, rule or fact, not just the subject. Say it as if you were teaching it.','“I learned that to find the probability of two independent events you multiply them: P(head and 6) = ½ × ⅙ = 1/12.”'],
   d:['What I found difficult','Pick the exact step or question that went wrong, and say why.','“I found it hard to tell whether two events are independent, so I got questions 4 and 7 wrong.”'],
   i:['How I’ll improve so it isn’t difficult next time','A specific action you will actually do, and when.','“Next session I’ll redo questions 4 and 7 first, then make a flashcard: independent = one result doesn’t change the other.”']},
  OA:{l:['What I learned','Say one thing you learned, with an example.','“I learned that 7 × 8 = 56. A trick: 5, 6, 7, 8 → 56 = 7 × 8.”'],
   d:['What was hard for me','Say which part was tricky.','“The 8 times table was hard, especially 8 × 7.”'],
   i:['How I will make it easier','Say what you will do to get better.','“I will say the 8 times table 3 times before bed and ask Dad to test me.”']}};
 function reflectBox(o){o=o||{};const kid=o.kid||(S&&S.pk)||'MA',G=RG[kid==='OA'?'OA':'MA'],min=kid==='OA'?4:8,ok=v=>{v=String(v||'').trim();return!BAD.test(v)&&v.split(/\s+/).filter(Boolean).length>=min;};
  if(document.getElementById('psRefl'))return;const m=document.createElement('div');m.id='psRefl';m.style.cssText='position:fixed;inset:0;background:rgba(27,45,78,.85);z-index:100001;display:flex;align-items:center;justify-content:center;padding:12px;overflow:auto';
  const box=k=>`<div style="margin:10px 0;text-align:left"><b style="font-size:15px">${G[k][0]}</b><div style="font-size:12.5px;color:#5E6B7E;margin:2px 0">${G[k][1]}<br><i>Example: ${G[k][2]}</i></div><textarea data-k="${k}" style="width:100%;min-height:62px;border:1.5px solid #B9C3DC;border-radius:9px;padding:8px;font:15px Arial,sans-serif;box-sizing:border-box"></textarea><div data-w="${k}" style="font-size:12px;color:#C0283A"></div></div>`;
  m.innerHTML=`<div style="background:#fff;border-top:8px solid #C9962B;border-radius:16px;max-width:520px;width:100%;padding:18px 20px;font-family:Arial,sans-serif;color:#1B2D4E;max-height:94vh;overflow:auto">
   <div style="font-size:22px;font-weight:bold">📝 Reflect on this lesson${o.title?': '+o.title:''}</div>
   <p style="font-size:14px;margin:6px 0">Thinking about what you learned is how it sticks. Write at least ${min} words in each box, about <b>this</b> lesson. Answers like “nothing” or “it was fine” don’t count.${o.penalty===false?'':' <b>If you don’t reflect, 5 minutes are added to tomorrow’s study.</b>'}</p>
   ${box('l')}${box('d')}${box('i')}<button id="psRok" style="width:100%;border:0;border-radius:12px;padding:13px;font:bold 16px Arial;background:#1E8A55;color:#fff;margin-top:6px">Save my reflection</button></div>`;
  document.body.appendChild(m);
  m.querySelector('#psRok').onclick=()=>{const v={};let good=true;m.querySelectorAll('textarea').forEach(t=>{v[t.dataset.k]=t.value.trim();const w=m.querySelector('[data-w="'+t.dataset.k+'"]');
    if(!ok(t.value)){good=false;w.textContent=BAD.test(t.value.trim())?'Be specific: what exactly? Use the example to help you.':'Write a little more (at least '+min+' words).';}else w.textContent='';});
   if(!good)return;m.remove();o.onDone&&o.onDone({l:v.l,d:v.d,i:v.i,at:Date.now()});};}
 function reflected(r){if(!S)return;S.refl=r;save();repSend(S.ended||'run');try{window.FAMNET&&FAMNET.tick({t:'rfl',k:S.pk,d:S.pdy||dayOf(S.t0),i:S.pi||'',sid:String(S.t0),ok:1,at:now()});}catch(e){}
  modal('✅ Reflection saved','Well done, '+S.who+'. That is how learning sticks.','#1E8A55');}
 function askReflect(){if(!S||S.refl||document.getElementById('psRefl')||document.getElementById('psRwarn'))return;S.rAsked=S.rAsked||now();save();
  const w=document.createElement('div');w.id='psRwarn';w.style.cssText='position:fixed;inset:0;background:rgba(27,45,78,.75);z-index:100001;display:flex;align-items:center;justify-content:center;padding:16px';
  w.innerHTML=`<div style="background:#fff;border-top:8px solid #C0283A;border-radius:16px;max-width:420px;width:100%;padding:22px;text-align:center;font-family:Arial,sans-serif;color:#1B2D4E"><div style="font-size:24px;font-weight:bold">⚠️ Time to reflect</div><p style="font-size:15px;line-height:1.45">You must reflect on this lesson before the session ends: what you learned, what you found difficult, and how you will improve.<br><b>No reflection = 5 extra minutes of study tomorrow.</b></p><button style="width:100%;border:0;border-radius:12px;padding:13px;font:bold 16px Arial;background:#1B2D4E;color:#fff">Reflect now</button></div>`;
  w.querySelector('button').onclick=()=>{w.remove();reflectBox({kid:S.pk,title:S.pb,onDone:reflected});};document.body.appendChild(w);}
 function noReflect(close){if(!S||S.refl||S.rMiss)return;S.rMiss=1;save();
  try{window.FAMNET&&FAMNET.tick({t:'rfl',k:S.pk,d:S.pdy||dayOf(S.t0),i:S.pi||'',sid:String(S.t0),ok:0,at:now()},close);}catch(e){}}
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
  if(!S)return;
  if(now()-(S.lastRep||0)>120000&&(!S.ended||now()-(S.endAt||0)<900000)){S.lastRep=now();repSend();}
  if(!S.refl&&!S.rMiss){const left=Math.min(plannedMs()-S.active,plannedMs()-(now()-S.t0));if(left<=180000||S.doneAt||S.ended)askReflect();
   if(S.ended&&S.rAsked&&now()-Math.max(S.rAsked,S.endAt||0)>180000)noReflect();}
  if(S.ended){overtime(now());return;}const t=now(),vis=!document.hidden,foc=document.hasFocus()||(document.activeElement&&document.activeElement.tagName==='IFRAME');
  let speaking=false;try{speaking=window.speechSynthesis&&speechSynthesis.speaking;}catch(e){}
  if(speaking||(vis&&document.activeElement&&document.activeElement.tagName==='IFRAME'))lastAct=t; // listening to Read to me, or watching an embedded video
  if(vis&&foc&&!S.awayAt){
   if(t-lastAct>IDLE){if(!S.idleAt)S.idleAt=lastAct+IDLE;}
   else{if(S.idleAt)endIdle();S.active+=1000;if(S.active%600000===0)planTick();}
  }
  if(S.pc==='lesson'&&!S.doneAt&&S.active>=minMs()){S.doneAt=t;S.what='lesson';S.ended='done';save();ui();modal('⏰ Time is up!','Well done, '+S.who+'. You stayed on task for '+dur(S.active)+'.','#1E8A55');push('Session complete: '+S.who,stats());ended();return;}
  if(S.active>=plannedMs()||t-S.t0>=plannedMs()+1800000)finish();   // most active time reached, or far too long on the clock
  if(S.active%5000===0)save();ui();
 }
 /* 30 Dec 2026: a session started after its set time emails everyone on the list straight away (once per block per day) */
 const hm=m=>{m=Math.round(m);const h=Math.floor(m/60)%24,mm=m%60;return (h%12||12)+':'+pad(mm)+(h<12?' am':' pm');};
 function lateMail(){try{
  if(!S||S.lateSent||!(S.pst>=0)||!S.pdy||!window.FAMMAIL)return;
  const d=new Date(S.t0),day=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());if(day!==S.pdy)return;
  const sm=d.getHours()*60+d.getMinutes(),late=sm-S.pst;if(late<=2)return;
  const key='plate_'+S.pk+'_'+S.pdy+'_'+S.pi;S.lateSent=1;save();try{if(localStorage.getItem(key))return;localStorage.setItem(key,'1');}catch(e){}
  FAMMAIL.send('Late start · '+S.who+' · '+S.pb+' · '+late+' min late',{
   Child:S.who,'Study block':S.pb,'Set start time':hm(S.pst),'Actual start':hm(sm),'Started late by':late+' min',
   'Late penalty':'10 min of make-up study, taken from today\'s playtime',
   'Make-up owed so far':'10 min. The block still needs its full '+S.ps+' min; any of it not studied is added to the make-up when the session ends.',
   'How the planner changes':'The make-up block appears in today\'s playtime by itself within a minute. Anything that does not fit today moves to tomorrow.',
   'Valid reason?':'Only Dad can excuse a late start, on the planner. If he does, the 10 minutes come off; otherwise the make-up stays.'},
   'Start on time next session so no playtime is lost.',{kid:S.pk==='OA'?'OA':'MA',title:'Late start: '+S.pb,id:'late_'+S.pk+'_'+S.pdy+'_'+S.pi});
 }catch(e){}}
 window.PSESS={
  init(o){
   cfg=o||{};const q=req();if(!q)return;
   const id=[q.pk,q.pd,q.pb].join('|');let old=load();
   S=old&&old.id===id?old:{id,who:cfg.who||'Student',pb:q.pb,pd:q.pd,pi:q.pi,pdy:q.pdy,pk:q.pk,gk:q.gk,ot:0,oq:0,or:0,ps:q.ps,pm:q.pm,pq:q.pq,pts:0,qn:0,right:0,pc:q.pc,pst:(q.pst>=0?q.pst:-1),t0:now(),active:0,away:[],idle:[],awayAt:null,idleAt:null,doneAt:0,what:'',ended:null,sent:0};
   lateMail();planTick();   // the planner sees the start straight away
   if(S.awayAt){const ms=now()-S.awayAt;S.awayAt=null;if(ms>=1500)S.away.push({at:now()-ms,ms});}
   save();
   ['keydown','pointerdown','pointermove','input','change','wheel','touchstart','scroll'].forEach(ev=>window.addEventListener(ev,()=>{lastAct=now();},{capture:true,passive:true}));
   document.addEventListener('visibilitychange',()=>{document.hidden?leave():back();});
   window.addEventListener('blur',()=>setTimeout(()=>{const a=document.activeElement;if(!document.hasFocus()&&!(a&&a.tagName==='IFRAME')&&!document.hidden)leave();},400));
   window.addEventListener('focus',back);
   window.addEventListener('pagehide',()=>{if(S){repSend(S.ended||'closed',true);if(S.rAsked||S.ended)noReflect(true);}if(S){save();planTick(true,true);}if(!S||S.ended)return;save();push('Left the session: '+S.who,stats()+'\nClosed or left the page with '+clock(Math.max(0,plannedMs()-(now()-S.t0)))+' still to go.',true);});
   clearInterval(tick);tick=setInterval(step,1000);ui();if(!S.lastRep){S.lastRep=now();repSend('start');}
  },
  reflectBox,
  active(){return !!S&&!S.ended;},
  kind(){return S&&S.pc;},
  gate(){return S?gate():{ok:true};},
  summary(){return summary();},
  score(){return S&&S.qn?Math.round((S.right||0)/S.qn*100):0;},
  // work done after the session was complete: its questions count towards the slot's totals
  more(o){if(!S||S.ended!=='done'||!S.ticked||S.otEnd||(o.subj&&S.gk&&o.subj!==S.gk))return;S.oq=(S.oq||0)+(+o.qn||0);S.or=(S.or||0)+(+o.right||0);save();planTick(true);},
  notice(t,b,c){modal(t,b,c||'#1B2D4E');},
  // a piece of work handed in: adds its questions (pts: weighted by difficulty); returns true when the whole session is complete
  work(o){if(!S||S.ended)return true;if(o.what)S.log=(S.log||[]).concat([String(o.what).slice(0,80)]).slice(-12);S.qn=(S.qn||0)+(+o.qn||0);S.right=(S.right||0)+(+o.right||0);S.pts=(S.pts||0)+(+o.pts||(+o.qn||0));save();ui();
   const g=gate();if(!g.ok)return false;endIdle();S.doneAt=now();S.what=String(o.what||'').slice(0,120);S.ended=verdict().complete?'done':'inc';save();ui();
   if(S.ended==='done'){modal('✅ Handed in','Well done, '+S.who+'.\nActive on the task: '+dur(S.active)+' · '+S.qn+' questions.','#1E8A55');push('Submitted: '+S.who,stats());}
   else{modal('⛔ Incomplete session','You were off the task for too long, so this does not count as completed.','#C0283A');push('Incomplete session: '+S.who,stats());}
   ended();return true;},
  // what is still needed before the session can be handed in
  need(){if(!S)return'';const g=gate(),m=Math.ceil(g.minLeft/60000);return[m?m+' more minute'+(m>1?'s':'')+' of active work':'',g.ptsLeft?'about '+g.ptsLeft+' more question'+(g.ptsLeft>1?'s':''):''].filter(Boolean).join(' and ');}
 };
})();
