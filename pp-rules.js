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

/* ---------- numbers (29 Nov 2026): a number answer counts whether it is typed as digits or written in words ----------
   R.numText("minus twenty-five point five") → "-25.5"; "three quarters" → "3/4"; "one hundred and two" → "102";
   French words too ("soixante-dix-sept" → "77"), Arabic-Indic digits (٣ → 3) and ½ ¼ ¾.
   R.nums(text) → every number in the text, in order; R.numOnly(text) → the value when the answer is just one number
   (a unit after it is fine), otherwise NaN. */
const NW = { zero:0, nought:0, nil:0, one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10, eleven:11, twelve:12, thirteen:13, fourteen:14, fifteen:15, sixteen:16, seventeen:17, eighteen:18, nineteen:19,
  twenty:20, thirty:30, forty:40, fourty:40, fifty:50, sixty:60, seventy:70, eighty:80, ninety:90, dozen:12,
  deux:2, trois:3, quatre:4, cinq:5, sept:7, huit:8, neuf:9, dix:10, onze:11, douze:12, treize:13, quatorze:14, quinze:15, seize:16, vingt:20, vingts:20, trente:30, quarante:40, cinquante:50, soixante:60 };
const NW_FR1 = { un:1, une:1 };
const NBIG = { hundred:100, hundreds:100, cent:100, cents:100, thousand:1000, thousands:1000, mille:1000, million:1e6, millions:1e6, billion:1e9, billions:1e9, milliard:1e9, milliards:1e9 };
const NFRAC = { half:2, halves:2, third:3, thirds:3, quarter:4, quarters:4, fourth:4, fourths:4, fifth:5, fifths:5, sixth:6, sixths:6, seventh:7, sevenths:7, eighth:8, eighths:8, ninth:9, ninths:9, tenth:10, tenths:10, hundredth:100, hundredths:100, demi:2, demie:2, tiers:3, quart:4, quarts:4 };
const NNEG = { minus:1, negative:1, moins:1 }, NPOINT = { point:1, virgule:1 }, NDIG = s => s === "oh" ? 0 : NW[s] != null && NW[s] < 10 ? NW[s] : null;
const VULGAR = { "½":"1/2", "¼":"1/4", "¾":"3/4", "⅓":"1/3", "⅔":"2/3", "⅕":"1/5", "⅛":"1/8", "⅜":"3/8", "⅝":"5/8", "⅞":"7/8" };
const fmtN = v => Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : String(+v.toFixed(6));
R.fmtNum = fmtN;
R.numText = (s, o) => {
  o = o || {};
  let t = String(s == null ? "" : s).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[−–—]/g, "-")
    .replace(/(\d)\s*([½¼¾⅓⅔⅕⅛⅜⅝⅞])/g, (m, d, f) => d + " " + VULGAR[f]).replace(/[½¼¾⅓⅔⅕⅛⅜⅝⅞]/g, f => VULGAR[f]);
  const low = w => w.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const toks = []; t.replace(/[\p{L}\p{M}]+/gu, (w, i) => { toks.push({ w, l: low(w), i, e: i + w.length }); return w; });
  if (!toks.length) return t;
  const val = l => NW[l] != null ? NW[l] : o.fr && NW_FR1[l] != null ? NW_FR1[l] : l === "quatrevingt" || l === "quatrevingts" ? 80 : null;
  const gap = (a, b) => t.slice(toks[a].e, toks[b].i);
  const joins = (a, b) => b < toks.length && /^[\s-]+$/.test(gap(a, b));
  const out = []; let i = 0;
  while (i < toks.length){
    let j = i, neg = false;
    if (NNEG[toks[j].l] && joins(j, j + 1) && (val(toks[j + 1].l) != null || (toks[j + 1].l === "a" && NBIG[(toks[j + 2] || {}).l]))) { neg = true; j++; }
    let total = 0, cur = 0, any = false, k = j, end = j - 1;
    /* "quatre-vingt(s)" is one number (80) */
    const v80 = x => toks[x] && toks[x].l === "quatre" && toks[x + 1] && /^vingts?$/.test(toks[x + 1].l) && /^-?\s*$/.test(gap(x, x + 1));
    while (k < toks.length){
      if (any && !joins(k - 1, k) && !(k === end + 1 && joins(end, k))) break;
      let l = toks[k].l, v = val(l), step = 1;
      if (v80(k)){ v = 80; step = 2; }
      if (!any && (l === "a" || l === "an") && joins(k, k + 1) && NBIG[toks[k + 1].l]) { cur = 1; any = true; end = k; k++; continue; }
      if (any && (l === "and" || l === "et") && joins(k, k + 1)){
        const nv = val(toks[k + 1].l) != null ? val(toks[k + 1].l) : v80(k + 1) ? 80 : null;
        const ok = l === "and" ? nv != null && nv < 100 && ((cur > 0 && cur % 100 === 0) || (cur === 0 && total > 0))
          : nv != null && (nv === 1 || nv === 11) && cur % 100 >= 20 && cur % 10 === 0;
        if (!ok) break; k++; continue;
      }
      if (v != null){
        const rem = cur % 100, hy = any && /-/.test(gap(k - 1, k));
        if (any && rem !== 0 && !((rem >= 20 && rem % 10 === 0 && v < 10) || ((rem === 60 || rem === 80) && v >= 10 && v < 20) || (hy && rem === 10 && v < 10))) break;
        cur += v; any = true; end = k + step - 1; k += step; continue;
      }
      if (NBIG[l] && (any || l === "cent" || l === "mille")){
        const b = NBIG[l];
        if (b === 100){ if (cur >= 100) break; cur = (cur || 1) * 100; }
        else { total += (cur || 1) * b; cur = 0; }
        any = true; end = k; k++; continue;
      }
      break;
    }
    if (!any){ i++; continue; }
    let num = fmtN(total + cur), last = end;
    /* "point five", "virgule deux" */
    if (NPOINT[(toks[last + 1] || {}).l] && joins(last, last + 1) && NDIG((toks[last + 2] || {}).l) != null && joins(last + 1, last + 2)){
      let d = "", x = last + 2; while (x < toks.length && NDIG(toks[x].l) != null && joins(x - 1, x)){ d += NDIG(toks[x].l); x++; }
      num += "." + d; last = x - 1;
    }
    /* "three quarters", "one half", "and a half" */
    else if (NFRAC[(toks[last + 1] || {}).l] && joins(last, last + 1) && total + cur < 100){ num = fmtN(total + cur) + "/" + NFRAC[toks[last + 1].l]; last++; }
    else if ((toks[last + 1] || {}).l === "and" && /^an?$/.test((toks[last + 2] || {}).l) && NFRAC[(toks[last + 3] || {}).l] && joins(last, last + 1) && joins(last + 1, last + 2) && joins(last + 2, last + 3)){
      num = fmtN(total + cur + 1 / NFRAC[toks[last + 3].l]); last += 3; }
    out.push({ i: toks[i].i, e: toks[last].e, s: (neg ? "-" : "") + num });
    i = last + 1;
  }
  /* "a half", "a quarter" on their own */
  for (let x = 0; x < toks.length - 1; x++){ if (/^(a|an|one)$/.test(toks[x].l) && NFRAC[toks[x + 1].l] && joins(x, x + 1) && !out.some(r => toks[x].i >= r.i && toks[x].i < r.e))
    out.push({ i: toks[x].i, e: toks[x + 1].e, s: "1/" + NFRAC[toks[x + 1].l] }); }
  out.sort((a, b) => b.i - a.i).forEach(r => { t = t.slice(0, r.i) + r.s + t.slice(r.e); });
  /* "minus 4", "negative 7" */
  return t.replace(/\b(minus|negative|moins)\s+(?=\d)/gi, "-");
};
const NUM_RE = /(?<![\d.)]\s*)(-?\d+)\s+(\d+)\s*\/\s*(\d+)(?![\d.])|(?<![\d.)]\s*)(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)(?![\d.])|(?<![\d.)]\s*)(-?\d*\.?\d+)|(?<=[\d)]\s*-\s*)(\d*\.?\d+)/g;
const numPrep = (s, o) => R.numText(s, o).replace(/(\d),(\d{3}),(\d{3})(?![\d,])/g, "$1$2$3").replace(/(\d),(\d{3})(?![\d,])/g, "$1$2").replace(/(^|[^\d)])-\s+(?=\d)/g, "$1-");
R.nums = (s, o) => { const out = []; numPrep(s, o).replace(NUM_RE, (m, a, b, c, d, e, f, g) => {
  if (a != null){ const v = Math.abs(+a) + (+b) / (+c); if (+c) out.push(+a < 0 || /^-/.test(a) ? -v : v); }
  else if (d != null){ if (+e) out.push(+d / +e); }
  else if (f != null) out.push(+f);
  else out.push(+g);
  return m; }); return out.filter(v => isFinite(v)); };
R.numOnly = (s, o) => { const t = numPrep(s, o).trim().replace(/^(-?\d+),(\d{1,2})(?=\D*$)/, "$1.$2").replace(/^[a-z]\s*=\s*/i, "").replace(/^(=|answer\s*:?|the answer is|it is|it's)\s*/i, "");
  const v = R.nums(t, o); if (v.length !== 1) return NaN;
  const rest = t.replace(NUM_RE, "").replace(/\s+/g, " ").trim();
  return /\d/.test(rest) || rest.split(" ").length > 3 ? NaN : v[0]; };
/* the same number? Also accepts a sensibly rounded answer (3.33 for 3.3333…) */
R.sameNum = (g, want, tol) => { if (!isFinite(g) || !isFinite(want)) return false; const t = tol || 1e-6 * Math.max(1, Math.abs(want));
  if (Math.abs(g - want) <= t) return true;
  const dp = (String(g).split(".")[1] || "").length, wdp = (fmtN(want).split(".")[1] || "").length;
  return dp >= 1 && wdp > dp && Math.abs(g - want) <= 0.5 * Math.pow(10, -dp) + 1e-9; };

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
R.stop = () => { if (T){ clearInterval(T.iv); document.removeEventListener("focusin", T.fi, true); document.removeEventListener("input", T.fi, true); T = null; } CTX = null; R._paused = false; const ch = document.getElementById("pprChal"); if (ch){ clearInterval(ch._iv); ch.remove(); } const c = document.getElementById("pprClock"); if (c) c.remove(); };
/* the walking-man time bar at the top of every question: blue → green → orange → red as its time runs out */
const COLS = [[.5, "#2F6FE4", "On track"], [.75, "#1E9E5A", "Good pace"], [1, "#F08A00", "Nearly out of time"], [Infinity, "#D7263D", "Over time: losing marks"]];
const colFor = f => COLS.find(c => f < c[0]);
/* a smooth colour: blue at the start, green at half time, orange at three-quarters, red when the time is up */
const STOPS = [[0, [47, 111, 228]], [.5, [30, 158, 90]], [.75, [240, 138, 0]], [1, [215, 38, 61]]];
const mixCol = f => { f = Math.max(0, Math.min(1, f)); let i = 0; while (i < STOPS.length - 2 && f > STOPS[i + 1][0]) i++;
  const [a, ca] = STOPS[i], [b, cb] = STOPS[i + 1], t = (f - a) / (b - a); return "rgb(" + ca.map((v, k) => Math.round(v + (cb[k] - v) * t)).join(",") + ")"; };
/* the walker, facing right, in a 44×66 box: shoulders (22,20), hips (22,37), knees 13 below the hips, elbows 10 below the shoulders.
   Every joint is turned by code on every frame (not by CSS), so the arms and legs always swing, on any device. */
const SVGNS = "http://www.w3.org/2000/svg";
function el(tag, at, kids){ const e = document.createElementNS(SVGNS, tag); for (const k in at) e.setAttribute(k, at[k]); (kids || []).forEach(c => e.appendChild(c)); return e; }
function limbLeg(c){ const shoe = el("path", { d:"M19.6 61.2 h7.6 a2.2 2.2 0 0 1 0 4.2 h-7.6 z", fill:c });
  const knee = el("g", {}, [el("line", { x1:22, y1:50, x2:22, y2:62, stroke:c, "stroke-width":4.6, "stroke-linecap":"round" }), shoe]);
  const hip = el("g", {}, [el("line", { x1:22, y1:37, x2:22, y2:50, stroke:c, "stroke-width":5.4, "stroke-linecap":"round" }), knee]); return { g: hip, hip, knee, shoe }; }
function limbArm(c){ const elb = el("g", {}, [el("line", { x1:22, y1:30, x2:22, y2:38.5, stroke:c, "stroke-width":3.6, "stroke-linecap":"round" }), el("circle", { cx:22, cy:40, r:2.3, fill:c })]);
  const sh = el("g", {}, [el("line", { x1:22, y1:20, x2:22, y2:30, stroke:c, "stroke-width":4.2, "stroke-linecap":"round" }), elb]); return { g: sh, sh, elb }; }
function makeWalker(){
  const FAR = "#7D8AA6", NEAR = "#1B2D4E";
  const svg = el("svg", { viewBox:"0 0 44 66", "aria-hidden":"true" });
  const aB = limbArm(FAR), lB = limbLeg(FAR), lF = limbLeg(NEAR), aF = limbArm(NEAR);
  const shirt = el("path", { d:"M22 19 L22 38", stroke:"#2F6FE4", "stroke-width":8.5, "stroke-linecap":"round" });
  const head = el("g", {}, [el("rect", { x:20.6, y:14, width:3, height:5, fill:NEAR, rx:1 }), el("circle", { cx:23, cy:9, r:6.2, fill:NEAR })]);
  const body = el("g", {}, [aB.g, lB.g, lF.g, shirt, head, aF.g]);
  svg.appendChild(body);
  return { svg, body, shirt, aB, lB, lF, aF, phase: 0 };
}
const rot = (g, a, x, y) => g.setAttribute("transform", `rotate(${a.toFixed(2)} ${x} ${y})`);
const bump = (x, c, w) => Math.exp(-Math.pow((x - c) / w, 2));
const TAU = Math.PI * 2;
/* one gait pose at phase p (0…2π). Positive angles turn clockwise, so for a figure facing right a negative hip angle is a forward leg. */
function pose(W, p, run){
  const A = run ? 1.55 : 1, legSwing = (run ? 34 : 23);
  const leg = (L, ph) => { const q = ((ph % TAU) + TAU) % TAU;
    const hip = -legSwing * Math.cos(q);                                   // forward at q = 0 (heel strike), back at q = π
    const knee = (run ? 12 : 4) + (run ? 95 : 58) * bump(q, 1.42 * Math.PI, 0.3 * Math.PI) + (run ? 18 : 9) * bump(q, 0.18 * Math.PI, 0.16 * Math.PI);
    const ankle = -12 * bump(q, 0.85 * Math.PI, 0.18 * Math.PI) + 10 * bump(q, 1.55 * Math.PI, 0.25 * Math.PI);
    rot(L.hip, hip, 22, 37); rot(L.knee, knee, 22, 50); rot(L.shoe, ankle, 22, 62); };
  const arm = (R2, ph) => { const q = ((ph % TAU) + TAU) % TAU;
    rot(R2.sh, 24 * A * Math.cos(q), 22, 20);                              // arms swing opposite the leg on the same side
    rot(R2.elb, -(run ? 78 : 14) - (run ? 18 : 22) * (1 - Math.cos(q)) / 2, 22, 30); };
  leg(W.lF, p); leg(W.lB, p + Math.PI); arm(W.aF, p + Math.PI); arm(W.aB, p);
  const bob = -(run ? 3.2 : 1.7) * Math.pow(Math.sin(p), 2);              // highest over the standing foot
  W.body.setAttribute("transform", `translate(0 ${bob.toFixed(2)})` + (run ? " rotate(9 22 62)" : ""));
}
function stand(W){ rot(W.lF.hip, -3, 22, 37); rot(W.lB.hip, 3, 22, 37); [W.lF, W.lB].forEach(L => { rot(L.knee, 2, 22, 50); rot(L.shoe, 0, 22, 62); });
  rot(W.aF.sh, 4, 22, 20); rot(W.aB.sh, -4, 22, 20); rot(W.aF.elb, -10, 22, 30); rot(W.aB.elb, -10, 22, 30); W.body.removeAttribute("transform"); }
let RAF = 0, lastT = 0;
function animate(t){
  const dt = lastT ? Math.min(100, t - lastT) : 16; lastT = t; let any = false;
  document.querySelectorAll(".pprBar").forEach(b => { const W = b._w; if (!W) return;
    const run = b.classList.contains("over"), go = run || b.classList.contains("on");
    if (!go){ if (W.moving){ W.moving = false; stand(W); } return; }
    any = true; W.moving = true; W.phase = (W.phase + TAU * dt / (run ? 620 : 1100)) % TAU; pose(W, W.phase, run); });
  RAF = any || document.querySelector(".pprBar") ? requestAnimationFrame(animate) : 0; if (!RAF) lastT = 0;
}
const startAnim = () => { if (!RAF){ lastT = 0; RAF = requestAnimationFrame(animate); } };
function css(){
  if (document.getElementById("pprCss")) return;
  const st = document.createElement("style"); st.id = "pprCss";
  st.textContent = `.pprBar{margin:0 0 10px;font:700 12.5px/1.3 Arial,Helvetica,sans-serif}
.pprBar .pprTop{display:flex;justify-content:space-between;gap:8px;margin-bottom:4px}
.pprBar .pprRail{position:relative;height:12px;border-radius:99px;background:#E6EAF2;margin:62px 18px 0}
.pprBar .pprFill{position:absolute;left:0;top:0;bottom:0;border-radius:99px;transition:width 1s linear,background-color 1s linear}
.pprBar .pprMan{position:absolute;bottom:6px;width:40px;height:60px;margin-left:-20px;transition:left 1s linear}
.pprBar .pprMan svg{width:40px;height:60px;overflow:visible;display:block}
.pprBar .pprFlag{position:absolute;right:-14px;bottom:8px;font-size:22px;line-height:1}
.pprHint{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:8px}
.pprHBtn{font:800 12.5px Arial,Helvetica,sans-serif;padding:6px 12px;border-radius:99px;border:2px solid #B26A00;background:#FFF6E5;color:#7A4A00;cursor:pointer}
.pprHBtn:disabled{border-color:#C9CED8;background:#F1F3F7;color:#8A93A5;cursor:not-allowed}
.pprWal{color:#5B6477;font-weight:700}
.pprHBox .pprH{margin-top:8px;padding:9px 12px;border-radius:10px;background:#FFF6E5;border-left:4px solid #F08A00;font-weight:600;line-height:1.45}
#pprChal{position:fixed;inset:0;z-index:2147483400;background:rgba(15,25,45,.55);display:flex;align-items:center;justify-content:center;padding:16px}
#pprChal .pprCard{background:#fff;color:#1B2D4E;border-radius:16px;max-width:560px;width:100%;padding:18px 20px;font:600 15px/1.45 Arial,Helvetica,sans-serif;box-shadow:0 18px 50px rgba(0,0,0,.35)}
#pprChal .pprOpt{display:block;width:100%;text-align:left;margin-top:8px;padding:10px 12px;border-radius:10px;border:2px solid #D5DBE6;background:#F7F9FC;font:700 15px Arial,Helvetica,sans-serif;cursor:pointer;color:#1B2D4E}
#pprChal .pprOpt.ok{border-color:#1E9E5A;background:#E7F7EE}#pprChal .pprOpt.no{border-color:#D7263D;background:#FDECEE}
#pprChal .pprT{height:10px;border-radius:99px;background:#E6EAF2;overflow:hidden;margin:10px 0}#pprChal .pprT i{display:block;height:100%;background:#2F6FE4;transition:width 1s linear}
#pprChal .pprBtns{display:flex;gap:8px;justify-content:flex-end;margin-top:14px}
#pprChal .pprBtns button{font:800 14px Arial,Helvetica,sans-serif;padding:9px 14px;border-radius:10px;border:0;cursor:pointer}`;
  document.head.appendChild(st);
}
function barFor(q){
  const box = document.querySelector(`[data-q="${q.key}"],[data-k="${q.key}"]`); if (!box) return null;
  let b = box.querySelector(":scope > .pprBar");
  if (!b){ b = document.createElement("div"); b.className = "pprBar"; b.setAttribute("aria-live", "off");
    b.innerHTML = `<div class="pprTop"><span class="pprTxt"></span><span class="pprState"></span></div><div class="pprRail"><div class="pprFill"></div><div class="pprMan" aria-hidden="true"></div><div class="pprFlag" aria-hidden="true">🏁</div></div>
      <div class="pprHint"><button type="button" class="pprHBtn"></button><span class="pprWal"></span></div><div class="pprHBox"></div>`;
    box.insertBefore(b, box.firstChild);
    b._w = makeWalker(); b.querySelector(".pprMan").appendChild(b._w.svg); stand(b._w); startAnim();
    b.querySelector(".pprHBtn").onclick = () => useHint(q); }
  return b;
}
function paint(q, used, isCur, total){
  const b = barFor(q); if (!b) return;
  const f = used / q.allow, c = colFor(f), pos = Math.min(100, f * 100);
  b.classList.toggle("on", isCur && f < 1); b.classList.toggle("over", isCur && f >= 1);
  const col = mixCol(f), fill = b.querySelector(".pprFill"); fill.style.width = pos + "%"; fill.style.backgroundColor = col;
  b.querySelector(".pprMan").style.left = pos + "%"; if (b._w) b._w.shirt.setAttribute("stroke", col);
  const d = R.deduct(q.mk, used, q.allow);
  b.querySelector(".pprTxt").innerHTML = `⏱ Question ${q.n} time: <span style="color:${col};transition:color 1s linear">${R.fmtMin(used)}</span> of ${R.fmtMin(q.allow)}${d.lose ? ` · <span style="color:#D7263D">−${d.lose} mark${d.lose === 1 ? "" : "s"}</span>` : ""}`;
  b.querySelector(".pprState").innerHTML = `<span style="color:${col}">${isCur ? c[2] : used ? "Paused" : "Not started"}</span>`;
  paintHint(q, b);
}
R.costLine = (q, total) => { const pp = total ? q.mk * 0.1 / total * 100 : 0;
  return `every extra minute costs 10% of this question's ${q.mk} mark${q.mk === 1 ? "" : "s"}, which is about ${pp < 1 ? pp.toFixed(1) : Math.round(pp * 10) / 10}% of your whole paper score (up to half the question's marks)`; };
/* ---------- hint points: a hint costs 5, a right answer in practice earns 1 (up to 15 a day),
   a 30-second warm-up question when stuck on a past paper earns 10 ---------- */
const WK = "pphint/wallet", COST = 5, WIN = 10, START = 10, DAY_CAP = 15, HMAX = 3, CHAL_SEC = 30;
R.HINT_COST = COST; R.HINT_WIN = WIN;
let CTX = null;   // the paper being tracked: { DB, P, o, total }
R.wallet = DB => { const w = DB.topics[WK] = DB.topics[WK] || { pts: START, u: Date.now(), log: [] }; if (typeof w.pts !== "number") w.pts = START; w.log = w.log || []; return w; };
const note = (w, d, why) => { w.u = Date.now(); w.log.push({ at: Date.now(), d, why: String(why || "").slice(0, 60) }); if (w.log.length > 200) w.log.splice(0, w.log.length - 200); };
R.spend = (DB, n, why) => { const w = R.wallet(DB); if (w.pts < n) return false; w.pts -= n; note(w, -n, why); repaintHints(); return true; };
R.earn = (DB, n, why) => { const w = R.wallet(DB); w.pts += n; note(w, n, why); repaintHints(); return true; };
R.earnPractice = DB => { const w = R.wallet(DB), d = new Date().toDateString(); if (w.day !== d){ w.day = d; w.dayN = 0; } if ((w.dayN || 0) >= DAY_CAP) return false; w.dayN = (w.dayN || 0) + 1; R.earn(DB, 1, "practice"); return true; };
R.hintsUsed = P => Object.values((P && P.hints) || {}).reduce((a, b) => a + b, 0);

/* the hint ladder for a written question: never the answer, only how to think about it */
const HSTOP = new Set("a an the of to in on at for by with and or but is are was were be been it its this that these those as from into than then so such any one two can will would should could has have had not no yes also more most very their there they them which what when where who why how your you our we he she his her".split(" "));
const hw = t => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").match(/[\p{L}\p{N}]+/gu) || [];
const stem = w => w.slice(0, Math.max(4, Math.min(6, w.length - 1)));
R.mask = (text, model) => { const bad = new Set(hw(model).filter(w => w.length > 3 && !HSTOP.has(w)).map(stem));
  return String(text || "").replace(/[\p{L}\p{N}]+/gu, w => { const l = w.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); return l.length > 3 && bad.has(stem(l)) ? "___" : w; }); };
const CMDS = {
  Calculate: ["work it out with numbers and show every step", "1) Write down what you are given. 2) Choose the formula or method that links it to what you want. 3) Put the numbers in and show each step. 4) Give the final answer, with its unit."],
  Explain: ["give the reason or cause, not just what happens", "Make a point, then add 'because…' and 'this means that…'. Each separate reason usually earns a mark."],
  Describe: ["say what it is like or what happens, in detail", "Go step by step, in order, using the topic's key words. One clear detail for each mark."],
  Outline: ["give the main points briefly", "List the main points in short sentences. One point for each mark."],
  State: ["give a short, precise answer", "One exact word, value or fact is enough. Use the proper key term, not a description of it."],
  Identify: ["pick out the right thing clearly", "Name it exactly. You don't need to explain unless the question also says 'explain'."],
  Define: ["give the exact meaning of the term", "Start with 'It is…' and give the meaning in one clear sentence, using the key term correctly."],
  Compare: ["give similarities AND differences", "Write 'Both…' for something the same, and '…whereas…' for something different. Cover both things in each sentence."],
  Evaluate: ["weigh up strengths and weaknesses, then judge", "Give a strength, then a limitation, then 'Overall, I think… because…'."],
  Discuss: ["look at more than one side", "Give one side, then the other, then your conclusion with a reason."],
  Justify: ["give reasons that support your answer", "State your answer, then back it up with evidence or a reason: 'This is because…'."],
  Analyse: ["break it down and show how the parts link", "Pick out each part, then say what it shows or causes: 'This shows that…', 'This leads to…'."],
  Suggest: ["use what you know in a new situation", "There may be more than one good answer. Give a sensible idea and the reason it would work."],
  Write: ["write it accurately in full sentences", "Check the verb form, the word order and the agreement before you write. Re-read it once at the end."],
  Translate: ["write the same meaning in the other language", "Do it chunk by chunk: who, does what, when. Then check verb endings and agreement."],
  Read: ["find the answer in the text", "Go back to the text. Find the sentence the question is about and use its words as evidence."]
};
const CMAP = { calculate:"Calculate", work:"Calculate", find:"Calculate", solve:"Calculate", simplify:"Calculate", expand:"Calculate", factorise:"Calculate", factorize:"Calculate", convert:"Calculate", show:"Calculate", estimate:"Calculate", draw:"Calculate", plot:"Calculate",
  explain:"Explain", why:"Explain", how:"Explain", describe:"Describe", outline:"Outline", state:"State", name:"State", give:"State", list:"State", what:"State", write:"Write", rewrite:"Write", correct:"Write", conjugate:"Write", translate:"Translate", "écris":"Write", "traduis":"Translate",
  identify:"Identify", which:"Identify", classify:"Identify", define:"Define", compare:"Compare", contrast:"Compare", evaluate:"Evaluate", assess:"Evaluate", discuss:"Discuss", justify:"Justify", analyse:"Analyse", analyze:"Analyse", interpret:"Analyse", suggest:"Suggest", predict:"Suggest", read:"Read", use:"Explain" };
R.cmdOf = (q, given) => { if (given && CMDS[given]) return given; const ws = hw(q); for (const w of ws.slice(0, 4)) if (CMAP[w]) return CMAP[w]; return /\d/.test(q) && /[=+×÷^]|\bcm\b|\bkg\b/.test(q) ? "Calculate" : "Explain"; };
const kindOf = p => { const t = String(p || ""); if (t[0] === "#") return "the correct final value"; if (/method|working/i.test(t)) return "your working"; if (/^a correct reason/i.test(t)) return "a reason"; if (/^['‘"“]/.test(t.trim()) || /^states? /i.test(t)) return "the correct key term"; return "a key idea"; };
/* h = { q, mk, model, points[], cmd, topic, ideas[] } → three hints, each a step closer, none with the answer */
R.hintLadder = h => {
  const cmd = R.cmdOf(h.q, h.cmd), C = CMDS[cmd] || CMDS.Explain, mk = h.mk || 1;
  const kinds = (h.points || []).map(kindOf), cnt = {}; kinds.forEach(k => cnt[k] = (cnt[k] || 0) + 1);
  const want = Object.keys(cnt).length ? " It looks for: " + Object.entries(cnt).map(([k, n]) => (n > 1 ? n + " × " : "") + k).join(", ") + "." : "";
  const one = `🎯 What it's asking: "${cmd}" means ${C[0]}. It's worth ${mk} mark${mk > 1 ? "s" : ""}, so the marker wants ${mk} separate ${cmd === "Calculate" ? "step" : "point"}${mk > 1 ? "s" : ""}.${want}`;
  const two = `🧱 Plan your answer: ${C[1]}`;
  const qw = new Set(hw(h.q).filter(w => w.length > 3 && !HSTOP.has(w)).map(stem));
  let best = "", sc = -1; (h.ideas || []).forEach(i => { const m = R.mask(i, h.model), blanks = (m.match(/___/g) || []).length, n = hw(i).filter(w => qw.has(stem(w))).length - blanks * 0.5; if (n > sc && blanks <= 3){ sc = n; best = m; } });
  const three = `🧠 Memory jog${h.topic ? " (" + h.topic + ")" : ""}: ` + (best && sc > 0 ? `remember this idea from your learning: "${best}". How does it link to this question?` : `think back to the Learn page and the worked example for this topic. Jot down every key word you remember, then build your answer from them.`) + " Now try writing your answer.";
  return [one, two, three];
};
function paintHint(q, b){
  if (!CTX) return; const P = CTX.P, n = (P.hints || {})[q.key] || 0, w = R.wallet(CTX.DB), btn = b.querySelector(".pprHBtn"), box = b.querySelector(".pprHBox");
  const full = n >= HMAX, poor = w.pts < COST;
  btn.disabled = full || poor; btn.textContent = full ? "💡 No more hints for this question" : `💡 Hint ${n + 1} of ${HMAX} · costs ${COST} points`;
  btn.title = poor && !full ? "You need 5 points. Earn them by getting topic practice questions right." : "";
  b.querySelector(".pprWal").textContent = `You have ${w.pts} hint point${w.pts === 1 ? "" : "s"}${poor && !full ? ": earn more with right answers in topic practice" : ""}`;
  if (box.dataset.n != n){ box.dataset.n = n; const H = n && CTX.o.hints ? CTX.o.hints(q.key) || [] : [];
    box.innerHTML = H.slice(0, n).map(x => `<div class="pprH" dir="auto">${esc(x)}</div>`).join(""); }
}
function repaintHints(){ if (!CTX) return; CTX.o.qs.forEach(q => { const b = barFor(q); if (b) paintHint(q, b); }); }
function useHint(q){
  if (!CTX) return; const P = CTX.P; P.hints = P.hints || {}; const n = P.hints[q.key] || 0; if (n >= HMAX) return;
  if (R.wallet(CTX.DB).pts < COST) return banner("You need 5 hint points for a hint. Get topic practice questions right (+1 each) to earn more.", "warn");
  if (!P.hintOK && !confirm(`Use a hint for ${COST} points?\n\nPast-paper hints guide your thinking: they never give you the answer. Try your best first, then use a hint if you're really stuck.`)) return;
  P.hintOK = 1; if (!R.spend(CTX.DB, COST, "hint")) return;
  P.hints[q.key] = n + 1; repaintHints(); if (CTX.o.save) CTX.o.save();
}

/* the 30-second warm-up: offered (not often) when a student seems stuck on a past-paper question */
R.challengeFrom = (tasks, avoid) => { const bad = new Set((avoid || []).map(x => hw(x).join(" ")));
  const ok = (tasks || []).filter(x => x && x.q && (x.k === "mcq" && x.o && x.o.length >= 2 && x.o[x.a] != null || x.k === "tf") && !bad.has(hw(x.q).join(" ")));
  if (!ok.length) return null; const x = ok[Math.floor(Math.random() * ok.length)];
  return x.k === "tf" ? { q: String(x.q).replace(/^true or false:\s*/i, "True or false: "), o: ["True", "False"], a: x.a ? 0 : 1, x: x.x || "" } : { q: x.q, o: x.o.slice(), a: x.a, x: x.x || "" }; };
function challenge(q, C){
  const P = CTX.P; R._paused = true;
  const d = document.createElement("div"); d.id = "pprChal"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true");
  d.innerHTML = `<div class="pprCard"><div style="font-weight:900;font-size:17px">🧩 Stuck on Question ${q.n}? Try a 30-second warm-up</div>
    <p style="margin:6px 0 0;color:#5B6477">A quick question on the same topic. Get it right to win <b>${WIN} hint points</b>. Your time on Question ${q.n} pauses while you do it.</p>
    <div class="pprBtns"><button type="button" data-x style="background:#E6EAF2;color:#1B2D4E">No thanks</button><button type="button" data-go style="background:#2F6FE4;color:#fff">Start (30 seconds)</button></div></div>`;
  document.body.appendChild(d);
  const close = () => { clearInterval(d._iv); d.remove(); R._paused = false; if (CTX && CTX.o.save) CTX.o.save(); };
  d.querySelector("[data-x]").onclick = close;
  d.querySelector("[data-go]").onclick = () => {
    const card = d.querySelector(".pprCard"); let left = CHAL_SEC, done = false;
    card.innerHTML = `<div style="display:flex;justify-content:space-between;font-weight:900"><span>🧩 Warm-up question</span><span data-s>${left}s</span></div><div class="pprT"><i style="width:100%"></i></div>
      <div dir="auto" style="font-weight:800;font-size:16px">${esc(C.q)}</div>${C.o.map((t, i) => `<button type="button" class="pprOpt" data-o="${i}" dir="auto"><b>${"ABCDEF"[i]})</b> ${esc(t)}</button>`).join("")}<div data-r style="margin-top:10px"></div>`;
    const end = (msg, good) => { if (done) return; done = true; clearInterval(d._iv); card.querySelectorAll(".pprOpt").forEach(b => { b.disabled = true; if (+b.dataset.o === C.a) b.classList.add("ok"); });
      card.querySelector("[data-r]").innerHTML = `<div style="font-weight:800;color:${good ? "#1E9E5A" : "#D7263D"}">${msg}</div>${C.x ? `<div style="margin-top:4px;color:#5B6477" dir="auto">${esc(String(C.x).slice(0, 220))}</div>` : ""}<div class="pprBtns"><button type="button" data-back style="background:#2F6FE4;color:#fff">Back to Question ${q.n} →</button></div>`;
      card.querySelector("[data-back]").onclick = close; };
    card.querySelectorAll(".pprOpt").forEach(b => b.onclick = () => { const i = +b.dataset.o; if (i === C.a){ R.earn(CTX.DB, WIN, "warm-up"); P.chalWon = (P.chalWon || 0) + 1; end(`✓ Correct! +${WIN} hint points. Now use what you remembered on Question ${q.n}.`, true); } else { b.classList.add("no"); end("✗ Not this time. The right answer is highlighted. Use it to help you think about Question " + q.n + ".", false); } });
    d._iv = setInterval(() => { left--; const s2 = card.querySelector("[data-s]"), bar = card.querySelector(".pprT i"); if (s2) s2.textContent = left + "s"; if (bar){ bar.style.width = (left / CHAL_SEC * 100) + "%"; if (left <= 10) bar.style.background = "#D7263D"; }
      if (left <= 0) end("⏱ Time's up. The right answer is highlighted.", false); }, 1000);
  };
}
/* stuck: at least 60% of the question's time used, nothing typed for a minute and very little written.
   At most 2 warm-ups a paper, one per question, 6 minutes apart, never in the first 3 minutes. */
function maybeChallenge(q, now){
  const P = CTX.P, o = CTX.o; if (!o.challenge || R._paused || document.getElementById("pprChal")) return;
  P.chalQ = P.chalQ || {}; if ((P.chalN || 0) >= 2 || P.chalQ[q.key] || now - (P.chalAt || 0) < 6 * MIN || now - (P.startedAt || P.at || now) < 3 * MIN) return;
  const used = P.qms[q.key] || 0, len = String(o.answerOf ? o.answerOf(q.key) : "").trim().length;
  if (used < q.allow * 0.6 || now - (CTX.typed[q.key] || 0) < MIN || len > Math.max(25, q.mk * 12)) return;
  const C = o.challenge(q.key); P.chalQ[q.key] = 1; if (!C) return;
  P.chalN = (P.chalN || 0) + 1; P.chalAt = now; challenge(q, C);
}
R.banner = (m, k, ms) => banner(m, k, ms);
R.track = o => {
  R.stop(); css();
  const P = o.P; P.qms = P.qms || {}; P.warned = P.warned || {};
  const total = o.qs.reduce((a, q) => a + (q.mk || 0), 0);
  let cur = o.qs.length ? o.qs[0].key : null, last = Date.now();
  CTX = { DB: o.DB, P, o, total, typed: {} }; R._paused = false;
  const fi = e => { const el = e.target && e.target.closest && e.target.closest("[data-k],[data-q]"); if (el) cur = el.dataset.k || el.dataset.q; if (e.type === "input" && cur) CTX.typed[cur] = Date.now(); };
  document.addEventListener("focusin", fi, true); document.addEventListener("input", fi, true);
  let clock = document.getElementById("pprClock");
  if (!clock){ clock = document.createElement("div"); clock.id = "pprClock";
    clock.style.cssText = "position:fixed;right:14px;bottom:14px;z-index:2147483200;background:#1B2D4E;color:#fff;padding:10px 14px;border-radius:12px;font:800 14px/1.35 Arial,Helvetica,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.3);text-align:right";
    document.body.appendChild(clock); }
  const tick = () => {
    const now = Date.now(), left = (P.deadline || o.deadline) - now, step = Math.min(5000, now - last); last = now;
    if (left <= 0){ R.stop(); banner("⏰ Time's up! Your paper is being marked now, as it stands.", "bad", 8000); o.onTimeUp(); return; }
    /* o.countAway (IB): time away from the page still counts on the current question, so leaving to look things up uses up its time */
    if ((o.countAway || !document.hidden) && cur && step > 0 && !R._paused){ P.qms[cur] = (P.qms[cur] || 0) + step; }
    /* o.onLock (IB): a question locks when its time plus o.lockGrace runs out */
    if (o.onLock){ P.lock = P.lock || {}; o.qs.forEach(x => { if (!P.lock[x.key] && (P.qms[x.key] || 0) >= x.allow + (o.lockGrace || 0)){ P.lock[x.key] = 1; try { o.onLock(x); } catch(e){} } }); }
    const q = o.qs.find(x => x.key === cur);
    o.qs.forEach(x => paint(x, P.qms[x.key] || 0, x.key === cur, total));
    if (q && o.DB) try { maybeChallenge(q, now); } catch(e){}
    if (q){ const used = P.qms[q.key] || 0, w = P.warned[q.key] || 0;
      if (used >= q.allow * .75 && !P.warned["o" + q.key]){ P.warned["o" + q.key] = 1; banner(`🟠 Question ${q.n}: a quarter of its time is left (${R.fmtMin(q.allow - used)}). Start finishing this answer.`, "warn", 6000); }
      if (o.onLock && used >= q.allow && w === 0){ P.warned[q.key] = 1; banner(`🔴 Question ${q.n}: time is up. It locks in ${Math.round((o.lockGrace || 0) / 1000)} seconds, so finish your sentence and move on.`, "bad", 8000); }
      else if (o.onLock){ }
      else if (used >= q.allow && w === 0){ P.warned[q.key] = 1; banner(`🔴 Question ${q.n}: its ${R.fmtMin(q.allow)} is up. From now on, ${R.costLine(q, total)}. Finish and move on.`, "bad", 12000); }
      else if (used >= q.allow + GRACE + w * MIN && w >= 1){ P.warned[q.key] = w + 1; const d = R.deduct(q.mk, used, q.allow), pp = total ? d.lose / total * 100 : 0;
        banner(`🔴 Question ${q.n} is ${d.overMin} minute${d.overMin > 1 ? "s" : ""} over time: −${d.lose} mark${d.lose === 1 ? "" : "s"} so far (−${Math.round(pp * 10) / 10}% of your paper score). Remember, ${R.costLine(q, total)}. Move on now.`, "bad", 12000); }
    }
    [10, 5, 1].forEach(m => { const k = "left" + m; if (left <= m * MIN && !P.warned[k]){ P.warned[k] = 1; banner(`⏳ ${m} minute${m > 1 ? "s" : ""} left on this paper. When time is up it is marked as it stands.`, m === 1 ? "bad" : "warn"); } });
    const qu = q ? P.qms[q.key] || 0 : 0;
    clock.innerHTML = `⏳ ${R.fmtMin(left)} left${q ? `<br><span style="font-weight:600;font-size:12.5px;color:${qu > q.allow ? "#FFB3BC" : "#CFE0FF"}">Q${q.n}: ${P.lock && P.lock[q.key] ? "locked" : R.fmtMin(qu) + " of " + R.fmtMin(q.allow)}</span>` : ""}`;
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
