/* SISD Design and Computing · past paper rules, shared by Study Plus (IB) and Study Plus UK. 29 Nov 2026.
   Exam conditions for every past paper:
   - each question has a time allowance (its share of the paper's time, by marks); reminders pop up when it runs out,
     and every extra minute on a question costs some of that question's marks (never more than half of them);
   - once a paper is started it must be finished: the paper's clock runs in real time, even when the page is closed,
     and when time is up the paper is marked as it stands;
   - grades: IB MYP 1–8, UK 1–9, always with a percentage, what went well and areas to develop;
   - every paper adds to a log, used for topic scores, the subject overview after each paper and the monthly report. */
(function(){
"use strict";
const MIN = 60000, GRACE = 30000;
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const R = window.PPR = {};

/* ---------- time and deductions ---------- */
R.allow = (mk, totalMk, paperMin) => Math.max(MIN, Math.round(paperMin * MIN * mk / Math.max(1, totalMk)));
/* every extra minute (after 30 s grace) costs 10% of the question's marks, rounded up to half marks, at most half */
R.deduct = (mk, usedMs, allowMs) => {
  const over = (usedMs || 0) - allowMs - GRACE; if (over <= 0 || !mk) return { lose:0, overMin:0 };
  const overMin = Math.ceil(over / MIN), lose = Math.min(mk / 2, Math.ceil(overMin * mk * 0.1 / 0.5) * 0.5);
  return { lose, overMin };
};
R.half = v => Math.round(v * 2) / 2;
R.fmtMin = ms => { const m = Math.max(0, Math.round(ms / 1000)); return Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0"); };

/* ---------- grades ---------- */
R.gradeIB = pct => pct >= 90 ? 8 : pct >= 80 ? 7 : pct >= 65 ? 6 : pct >= 50 ? 5 : pct >= 35 ? 4 : pct >= 20 ? 3 : pct >= 10 ? 2 : pct > 0 ? 1 : 0;
R.gradeUK = pct => pct >= 85 ? 9 : pct >= 75 ? 8 : pct >= 65 ? 7 : pct >= 57 ? 6 : pct >= 50 ? 5 : pct >= 42 ? 4 : pct >= 32 ? 3 : pct >= 22 ? 2 : pct >= 10 ? 1 : 0;
R.gradeText = (sys, g) => sys === "uk" ? (g ? "Grade " + g + " (1–9)" : "Grade U") : (g ? "Grade " + g + " (1–8)" : "Not yet");
R.gradeWord = (sys, g) => sys === "uk" ? (g >= 7 ? "Excellent" : g >= 5 ? "Strong pass" : g >= 4 ? "Standard pass" : g >= 1 ? "Working towards a pass" : "Ungraded")
  : ["Not yet assessed", "Limited", "Limited", "Adequate", "Adequate", "Substantial", "Substantial", "Excellent", "Excellent"][g];

/* ---------- the timer and the reminders on a paper page ----------
   R.track({ P, qs:[{ key, n, mk, allow }], deadline, onTimeUp, save }) — P.qms[key] collects time per question */
let T = null;
function banner(html, kind, ms){
  let b = document.getElementById("pprBanner");
  if (!b){ b = document.createElement("div"); b.id = "pprBanner"; b.setAttribute("role", "alert");
    b.style.cssText = "position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:2147483300;max-width:min(560px,92vw);padding:12px 16px;border-radius:12px;font:700 15px/1.4 Arial,Helvetica,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.3);display:flex;gap:10px;align-items:flex-start";
    document.body.appendChild(b); }
  b.style.background = kind === "bad" ? "#C0283A" : kind === "warn" ? "#B26A00" : "#1B2D4E"; b.style.color = "#fff";
  b.innerHTML = `<span style="flex:1">${html}</span><button type="button" aria-label="Close" style="background:transparent;border:0;color:#fff;font-size:20px;line-height:1;cursor:pointer">×</button>`;
  b.querySelector("button").onclick = () => b.remove();
  clearTimeout(b._t); b._t = setTimeout(() => b.remove(), ms || 9000);
}
R.banner = banner;
R.stop = () => { if (T){ clearInterval(T.iv); document.removeEventListener("focusin", T.fi, true); T = null; } const c = document.getElementById("pprClock"); if (c) c.remove(); };
/* the walking-man time bar at the top of every question: blue → green → orange → red as its time runs out */
const COLS = [[.5, "#2F6FE4", "On track"], [.75, "#1E9E5A", "Good pace"], [1, "#F08A00", "Nearly out of time"], [Infinity, "#D7263D", "Over time: losing marks"]];
const colFor = f => COLS.find(c => f < c[0]);
function css(){
  if (document.getElementById("pprCss")) return;
  const st = document.createElement("style"); st.id = "pprCss";
  st.textContent = `.pprBar{margin:0 0 10px;font:700 12.5px/1.3 Arial,Helvetica,sans-serif}
.pprBar .pprTop{display:flex;justify-content:space-between;gap:8px;margin-bottom:4px}
.pprBar .pprRail{position:relative;height:12px;border-radius:99px;background:#E6EAF2;margin:22px 14px 0}
.pprBar .pprFill{position:absolute;left:0;top:0;bottom:0;border-radius:99px;transition:width .9s linear,background .4s}
.pprBar .pprMan{position:absolute;top:-25px;font-size:24px;line-height:1;transform:translateX(-50%);transition:left .9s linear}
.pprBar .pprMan span{display:inline-block;transform:scaleX(-1)}
.pprBar.on .pprMan span{animation:pprWalk .55s steps(2) infinite}
.pprBar.over .pprMan span{animation:pprWalk .3s steps(2) infinite}
.pprBar .pprFlag{position:absolute;right:-12px;top:-23px;font-size:20px}
@keyframes pprWalk{0%{transform:scaleX(-1) translateY(0) rotate(-4deg)}100%{transform:scaleX(-1) translateY(-3px) rotate(4deg)}}
@media (prefers-reduced-motion:reduce){.pprBar .pprMan span{animation:none!important}.pprBar .pprFill,.pprBar .pprMan{transition:none}}`;
  document.head.appendChild(st);
}
function barFor(q){
  const box = document.querySelector(`[data-q="${q.key}"],[data-k="${q.key}"]`); if (!box) return null;
  let b = box.querySelector(":scope > .pprBar");
  if (!b){ b = document.createElement("div"); b.className = "pprBar"; b.setAttribute("aria-live", "off");
    b.innerHTML = `<div class="pprTop"><span class="pprTxt"></span><span class="pprState"></span></div><div class="pprRail"><div class="pprFill"></div><div class="pprMan" aria-hidden="true"><span>🚶</span></div><div class="pprFlag" aria-hidden="true">🏁</div></div>`;
    box.insertBefore(b, box.firstChild); }
  return b;
}
function paint(q, used, isCur, total){
  const b = barFor(q); if (!b) return;
  const f = used / q.allow, c = colFor(f), pos = Math.min(100, f * 100);
  b.classList.toggle("on", isCur && f < 1); b.classList.toggle("over", isCur && f >= 1);
  b.querySelector(".pprFill").style.cssText = `width:${pos}%;background:${c[1]}`;
  b.querySelector(".pprMan").style.left = pos + "%";
  b.querySelector(".pprMan span").textContent = f >= 1 ? "🏃" : "🚶";
  const d = R.deduct(q.mk, used, q.allow);
  b.querySelector(".pprTxt").innerHTML = `⏱ Question ${q.n} time: <span style="color:${c[1]}">${R.fmtMin(used)}</span> of ${R.fmtMin(q.allow)}${d.lose ? ` · <span style="color:#D7263D">−${d.lose} mark${d.lose === 1 ? "" : "s"}</span>` : ""}`;
  b.querySelector(".pprState").innerHTML = `<span style="color:${c[1]}">${isCur ? c[2] : used ? "Paused" : "Not started"}</span>`;
}
R.costLine = (q, total) => { const pp = total ? q.mk * 0.1 / total * 100 : 0;
  return `every extra minute costs 10% of this question's ${q.mk} mark${q.mk === 1 ? "" : "s"}, which is about ${pp < 1 ? pp.toFixed(1) : Math.round(pp * 10) / 10}% of your whole paper score (up to half the question's marks)`; };
R.track = o => {
  R.stop(); css();
  const P = o.P; P.qms = P.qms || {}; P.warned = P.warned || {};
  const total = o.qs.reduce((a, q) => a + (q.mk || 0), 0);
  let cur = o.qs.length ? o.qs[0].key : null, last = Date.now();
  const fi = e => { const el = e.target && e.target.closest && e.target.closest("[data-k],[data-q]"); if (el) cur = el.dataset.k || el.dataset.q; };
  document.addEventListener("focusin", fi, true);
  let clock = document.getElementById("pprClock");
  if (!clock){ clock = document.createElement("div"); clock.id = "pprClock";
    clock.style.cssText = "position:fixed;right:14px;bottom:14px;z-index:2147483200;background:#1B2D4E;color:#fff;padding:10px 14px;border-radius:12px;font:800 14px/1.35 Arial,Helvetica,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.3);text-align:right";
    document.body.appendChild(clock); }
  const tick = () => {
    const now = Date.now(), left = (P.deadline || o.deadline) - now, step = Math.min(5000, now - last); last = now;
    if (left <= 0){ R.stop(); banner("⏰ Time's up! Your paper is being marked now, as it stands.", "bad", 8000); o.onTimeUp(); return; }
    if (!document.hidden && cur && step > 0){ P.qms[cur] = (P.qms[cur] || 0) + step; }
    const q = o.qs.find(x => x.key === cur);
    o.qs.forEach(x => paint(x, P.qms[x.key] || 0, x.key === cur, total));
    if (q){ const used = P.qms[q.key] || 0, w = P.warned[q.key] || 0;
      if (used >= q.allow * .75 && !P.warned["o" + q.key]){ P.warned["o" + q.key] = 1; banner(`🟠 Question ${q.n}: a quarter of its time is left (${R.fmtMin(q.allow - used)}). Start finishing this answer.`, "warn", 6000); }
      if (used >= q.allow && w === 0){ P.warned[q.key] = 1; banner(`🔴 Question ${q.n}: its ${R.fmtMin(q.allow)} is up. From now on, ${R.costLine(q, total)}. Finish and move on.`, "bad", 12000); }
      else if (used >= q.allow + GRACE + w * MIN && w >= 1){ P.warned[q.key] = w + 1; const d = R.deduct(q.mk, used, q.allow), pp = total ? d.lose / total * 100 : 0;
        banner(`🔴 Question ${q.n} is ${d.overMin} minute${d.overMin > 1 ? "s" : ""} over time: −${d.lose} mark${d.lose === 1 ? "" : "s"} so far (−${Math.round(pp * 10) / 10}% of your paper score). Remember, ${R.costLine(q, total)}. Move on now.`, "bad", 12000); }
    }
    [10, 5, 1].forEach(m => { const k = "left" + m; if (left <= m * MIN && !P.warned[k]){ P.warned[k] = 1; banner(`⏳ ${m} minute${m > 1 ? "s" : ""} left on this paper. When time is up it is marked as it stands.`, m === 1 ? "bad" : "warn"); } });
    const qu = q ? P.qms[q.key] || 0 : 0;
    clock.innerHTML = `⏳ ${R.fmtMin(left)} left${q ? `<br><span style="font-weight:600;font-size:12.5px;color:${qu > q.allow ? "#FFB3BC" : "#CFE0FF"}">Q${q.n}: ${R.fmtMin(qu)} of ${R.fmtMin(q.allow)}</span>` : ""}`;
    if (o.save && now % 15000 < 1100) o.save();
  };
  T = { iv: setInterval(tick, 1000), fi }; tick();
};

/* ---------- the log (one entry per marked paper) ---------- */
R.log = DB => { const k = "pplog/all"; const o = DB.topics[k] = DB.topics[k] || { list:[] }; o.list = o.list || []; return o; };
R.add = (DB, e) => { const o = R.log(DB); if (o.list.some(x => x.id === e.id)) return; o.list.push(e); if (o.list.length > 800) o.list.splice(0, o.list.length - 800); };
/* topic scores: average of the last 3 papers for each topic of a subject (or every subject) */
R.topicScores = (DB, s) => {
  const m = {};
  R.log(DB).list.filter(e => !s || e.s === s).sort((a, b) => a.at - b.at).forEach(e => (e.tp || []).forEach(t => {
    const k = e.s + "|" + t.t, x = m[k] = m[k] || { s:e.s, sname:e.sname, t:t.t, tid:t.tid || "", runs:[] }; x.runs.push({ pct: t.max ? t.got / t.max * 100 : 0, at:e.at }); }));
  return Object.values(m).map(x => { const r = x.runs.slice(-3), avg = Math.round(r.reduce((a, b) => a + b.pct, 0) / r.length);
    return Object.assign(x, { avg, best: Math.round(Math.max(...x.runs.map(v => v.pct))), n: x.runs.length, last: x.runs[x.runs.length - 1].at }); });
};
/* places to read up on a topic: the topic's own Learn / Key knowledge page, then trusted free sites */
R.links = (sname, tname, sys) => {
  const q = encodeURIComponent((tname + " " + sname.replace(/\(.*\)/, "")).replace(/\s+/g, " ").trim()), out = [];
  out.push({ t:"BBC Bitesize", u:"https://www.bbc.co.uk/bitesize/search?q=" + q });
  if (/math|science|biolog|chemis|physic|comput|statist|probab/i.test(sname + " " + tname)) out.push({ t:"Khan Academy", u:"https://www.khanacademy.org/search?page_search_query=" + q });
  if (/french/i.test(sname)) out.push({ t:"Languages Online (French)", u:"https://www.languagesonline.org.uk/Hotpotatoes/Index.html" });
  return out;
};
/* the subject overview shown after every paper */
R.overviewHTML = (DB, s, sname, allTopics, sys, linkTopic) => {
  const sc = R.topicScores(DB, s), by = {}; sc.forEach(x => by[x.t] = x);
  const titles = allTopics && allTopics.length ? allTopics : sc.map(x => x.t);
  const strong = titles.filter(t => by[t] && by[t].avg >= 70), mid = titles.filter(t => by[t] && by[t].avg >= 55 && by[t].avg < 70), weak = titles.filter(t => by[t] && by[t].avg < 55), none = titles.filter(t => !by[t]);
  const row = t => `<li><b>${esc(t)}</b>${by[t] ? ` · ${by[t].avg}% <span class="muted small">(last ${Math.min(3, by[t].n)} of ${by[t].n} paper${by[t].n > 1 ? "s" : ""})</span>` : ""}</li>`;
  const weakRow = t => `<li><b>${esc(t)}</b> · ${by[t].avg}%<br><span class="small">${linkTopic ? linkTopic(t) : ""}${R.links(sname, t, sys).map(l => `<a href="${l.u}" target="_blank" rel="noopener">${esc(l.t)} ↗</a>`).join(" · ")}</span></li>`;
  return `<div class="card stack" style="gap:8px"><h3 style="margin:0">🧭 ${esc(sname)}: your topics so far</h3>
    ${strong.length ? `<div><b style="color:var(--ok,#1E8A55)">💪 Strong (70% or more)</b><ul class="ideas" style="margin:4px 0 0">${strong.map(row).join("")}</ul></div>` : ""}
    ${mid.length ? `<div><b style="color:var(--warn,#B26A00)">🙂 Nearly there (55–69%)</b><ul class="ideas" style="margin:4px 0 0">${mid.map(row).join("")}</ul></div>` : ""}
    ${weak.length ? `<div><b style="color:var(--bad,#C0283A)">🔁 Review these (below 55%)</b><p class="muted small" style="margin:2px 0 0">Re-read the topic, then use these to fill the gaps before your next paper.</p><ul class="ideas" style="margin:4px 0 0">${weak.map(weakRow).join("")}</ul></div>` : ""}
    ${none.length ? `<div class="muted small">Not tried yet: ${none.slice(0, 20).map(esc).join(", ")}${none.length > 20 ? "…" : ""}</div>` : ""}
  </div>`;
};

/* ---------- the monthly report (sent on the first visit of a new month, for each month not reported yet) ---------- */
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const ym = t => { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); };
R.ym = ym;
R.monthName = k => { const [y, m] = k.split("-"); return MONTHS[+m - 1] + " " + y; };
R.monthData = (DB, key) => {
  const L = R.log(DB).list.filter(e => ym(e.at) === key); if (!L.length) return null;
  const m = {}; L.forEach(e => (e.tp || []).forEach(t => { const k = e.s + "|" + t.t, x = m[k] = m[k] || { sname:e.sname, t:t.t, got:0, max:0, n:0, ms:0, ded:0, late:0 };
    x.got += t.got; x.max += t.max; x.n++; x.ms += (e.ms || 0) * (t.max / Math.max(1, e.max)); x.ded += (t.ded || 0); if (e.timedOut) x.late++; }));
  const topics = Object.values(m).map(x => Object.assign(x, { pct: x.max ? Math.round(x.got / x.max * 100) : 0 })).sort((a, b) => a.sname.localeCompare(b.sname) || b.pct - a.pct);
  const ms = L.reduce((a, e) => a + (e.ms || 0), 0), got = L.reduce((a, e) => a + e.got, 0), max = L.reduce((a, e) => a + e.max, 0), ded = L.reduce((a, e) => a + (e.ded || 0), 0);
  const onTime = L.filter(e => !e.timedOut).length, finished = L.length;
  const effort = Math.round(Math.min(100, 40 * Math.min(1, finished / 8) + 30 * (onTime / finished) + 30 * Math.max(0, 1 - ded / Math.max(1, max) * 5)));
  const develop = topics.filter(x => x.pct < 55).map(x => `${x.sname} · ${x.t}: ${x.pct}%. Re-read the topic and fill the gaps (BBC Bitesize${/math|science|comput/i.test(x.sname) ? ", Khan Academy" : ""}), then take another paper.`);
  if (ded > 0) develop.push(`Time: ${ded} mark${ded === 1 ? "" : "s"} lost for going over the time on questions. Keep to about a minute per mark.`);
  if (finished - onTime > 0) develop.push(`${finished - onTime} paper${finished - onTime > 1 ? "s" : ""} ran out of time. Answer every question briefly first, then come back to improve.`);
  return { key, name: R.monthName(key), papers: finished, onTime, ms, pct: max ? Math.round(got / max * 100) : 0, ded, effort, topics, develop };
};
R.monthHTML = M => !M ? "" : `<div class="card stack" style="gap:8px"><h3 style="margin:0">📅 ${esc(M.name)}</h3>
  <p class="small" style="margin:0"><b>${M.papers}</b> past paper${M.papers > 1 ? "s" : ""} · <b>${M.pct}%</b> overall · effort <b>${M.effort}%</b> · ${Math.round(M.ms / MIN)} min of exam work${M.ded ? ` · ${M.ded} mark${M.ded === 1 ? "" : "s"} lost to time` : ""}</p>
  <table style="width:100%;border-collapse:collapse;font-size:14px">${M.topics.map(x => `<tr style="border-top:1px solid var(--line,#ddd)"><td style="padding:5px 4px">${esc(x.sname)}</td><td style="padding:5px 4px">${esc(x.t)}</td><td style="padding:5px 4px;text-align:right"><b style="color:${x.pct >= 70 ? "var(--ok,#1E8A55)" : x.pct >= 55 ? "var(--warn,#B26A00)" : "var(--bad,#C0283A)"}">${x.pct}%</b> <span class="muted small">×${x.n}</span></td></tr>`).join("")}</table>
  ${M.develop.length ? `<div><b>🎯 Areas to develop</b><ul class="ideas" style="margin:4px 0 0">${M.develop.slice(0, 8).map(d => `<li>${esc(d)}</li>`).join("")}</ul></div>` : `<p class="small" style="margin:0">💪 No weak topics this month.</p>`}
</div>`;
/* sends any finished month that hasn't been reported; send(data) emails it */
R.monthlyDue = (DB, send, extra) => {
  const sent = (DB.topics["ppmonth/sent"] = DB.topics["ppmonth/sent"] || { m:{} }).m, now = ym(Date.now());
  const keys = [...new Set(R.log(DB).list.map(e => ym(e.at)))].filter(k => k < now && !sent[k]).sort();
  keys.slice(-3).forEach(k => { const M = R.monthData(DB, k); if (!M) return; sent[k] = Date.now();
    const strong = M.topics.filter(x => x.pct >= 70).map(x => `${x.sname} · ${x.t}: ${x.pct}% (${x.n} paper${x.n > 1 ? "s" : ""})`);
    send(Object.assign({ monthly: true, subject: "All subjects", sid: "monthly", topic: "Monthly report · " + M.name, tid: "month-" + k, round: 1, strand: M.papers + " past papers",
      score: M.pct, right: M.papers, n: M.papers, effort: M.effort, focus: M.papers ? Math.round(M.onTime / M.papers * 100) : 100, mins: Math.round(M.ms / MIN), secs: Math.round(M.ms / 1000),
      well: strong.length ? strong : ["Every past paper this month helps: keep going."], improve: M.develop.slice(0, 8).map(d => ({ q: d, right: "", given: "" })),
      topics: M.topics.map(x => `${x.sname} · ${x.t}: ${x.pct}% (${x.n})`), month: M.name, paper: true, got: 0, unsure: 0, need: 0, retry: false, fixed: 0, hints: 0, solutions: 0 }, extra || {}));
  });
  return keys.length;
};
/* a paper in progress elsewhere on the site: a band with the time left and a button back to it */
R.activeBand = (label, deadline, go) => `<div class="card" style="border-left:6px solid #C0283A;margin-bottom:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b style="flex:1;min-width:200px">📝 You have a past paper in progress: ${esc(label)}. ${R.fmtMin(deadline - Date.now())} left. Once started, it must be finished.</b><button class="btn red" id="pprBack">Continue the paper →</button></div>`;
})();
