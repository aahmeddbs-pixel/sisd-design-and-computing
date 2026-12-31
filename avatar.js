/* Avatar usernames (31 Dec 2026: for every student).
   A student signs in once the usual way. A pop-up gives them an animal name ("Brave Falcon") and they choose a
   password. From then on they can sign in with those two alone: no name, no email, no PIN.
   - Every avatar name is checked against all the others before it is given out, so no two students share one.
   - The avatar + password open the student's own work key (the same key their old sign-in opens), so nothing moves.
     The old sign-in keeps working during the trial.
   - The full list is locked with the super admin's key (super admin page → Avatars).
   - A second copy is locked for the staff dashboard, so a teacher can tell their own student a forgotten avatar name
     (Students → 🦊 Avatar, or an avatar request). No email address is kept in either copy.
   - ALL = true: every student is asked at their next sign-in. ALL = false: only the TRIAL names (one-way codes).
   - Computer Science students get theirs in Computer Science (it opens Design too). Students with only a Design or IT account get it there.
   Needs sdc.js and python-pathways/pp-sync.js first. */
window.Avatar = (function(){
"use strict";
if (!window.SDC) return null;
const ALL = true, TRIAL = ["108aa8dfeb8f0c"];
const FIRST = "Brave Swift Clever Lucky Golden Silver Happy Gentle Mighty Cosmic Calm Bright Jolly Royal Speedy Noble Magic Snowy Stormy Kind Bold Quick Turbo Rocket Super Mega Neon Lunar Solar Arctic Desert Jungle Ocean Thunder Bouncy Dancing Singing Flying Hidden Curious".split(" ");
const LAST = { Falcon:"🦅", Eagle:"🦅", Hawk:"🦅", Tiger:"🐯", Dolphin:"🐬", Panda:"🐼", Lion:"🦁", Otter:"🦦", Owl:"🦉", Penguin:"🐧", Turtle:"🐢", Fox:"🦊", Koala:"🐨", Cheetah:"🐆", Leopard:"🐆", Gazelle:"🦌", Oryx:"🦌", Camel:"🐪", Whale:"🐳", Parrot:"🦜", Rabbit:"🐰", Seal:"🦭", Swan:"🦢", Zebra:"🦓", Giraffe:"🦒", Horse:"🐴", Bear:"🐻", Gecko:"🦎", Beaver:"🦫", Flamingo:"🦩", Raccoon:"🦝", Hedgehog:"🦔", Squirrel:"🐿️", Kangaroo:"🦘", Butterfly:"🦋", Octopus:"🐙" };
const ANIMALS = Object.keys(LAST), TE = new TextEncoder(), X = SDC._internal, esc = SDC.esc;
const hex = u8 => [...u8].map(v => v.toString(16).padStart(2, "0")).join("");
const sha = async t => new Uint8Array(await crypto.subtle.digest("SHA-256", TE.encode(t)));
const BY = {}; FIRST.forEach(a => ANIMALS.forEach(b => { BY[(a + b).toLowerCase()] = a + " " + b; }));
/* "brave falcon", "BraveFalcon", " Brave  falcon " → "Brave Falcon"; anything else → "" */
const name = t => BY[String(t || "").toLowerCase().replace(/[\s_-]+/g, "")] || "";
const is = t => !!name(t);
const icon = a => LAST[String(a).split(" ")[1]] || "🐾";
const key = a => "avatar:" + a.toLowerCase().replace(/\s+/g, "");      // can never be the same as a student's own name
const words = n => String(n || "").toLowerCase().split(/[^a-z\u0400-\u04ff]+/).filter(Boolean);
function eligible(n){ const w = words(n); return ALL || (w.length > 1 && TRIAL.indexOf(SDC.nameCode(w[0] + " " + w[w.length - 1])) >= 0); }
function pwProblem(pw, a){
  if (pw.length < 10) return "Use at least 10 characters. Three random words and a number are easy to remember.";
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return "Use at least one letter and one number.";
  const low = pw.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (a.toLowerCase().split(" ").some(w => low.includes(w))) return "Don't use your avatar name in your password.";
  if (/password|passw0rd|qwerty|12345|iloveyou|abcdef|letmein/.test(low) || /^(.)\1+$/.test(low) || new Set(low).size < 5) return "That's too easy to guess. Choose something different.";
  return "";
}

/* ---- this student's own avatar record, locked with their work key ---- */
const aes = async (dk, use) => crypto.subtle.importKey("raw", await sha("sdc-av-key|" + dk), "AES-GCM", false, use);
const mineId = async dk => hex(await sha("sdc-av-id|" + dk)).slice(0, 32);
async function mine(dk){
  const k = await aes(dk, ["decrypt"]);
  for (const r of await SDC.rows("AVS", await mineId(dk), 10)){ try { const u = X.d64(r.text);
    const o = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name:"AES-GCM", iv:u.slice(0, 12) }, k, u.slice(12)))); if (o && is(o.a)) return o; } catch(e){} }
  return null;
}
async function saveMine(dk, o){
  const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name:"AES-GCM", iv }, await aes(dk, ["encrypt"]), TE.encode(JSON.stringify(o))));
  const u = new Uint8Array(12 + ct.length); u.set(iv); u.set(ct, 12); SDC.sendRow("AVS", await mineId(dk), X.e64(u));
}
/* ---- the super admin's list: only the super admin's key opens an entry. "m" proves the entry came from the student's own account ---- */
const mac = async (dk, o) => { const k = await crypto.subtle.importKey("raw", await sha("sdc-av-mac|" + dk), { name:"HMAC", hash:"SHA-256" }, false, ["sign"]);
  return hex(new Uint8Array(await crypto.subtle.sign("HMAC", k, TE.encode([o.n, o.e, o.a, o.at].join("|"))))); };
const LIST = "list", ec = { name:"ECDH", namedCurve:"P-256" };
async function saveForAdmin(dk, p){
  const o = { n:p.name, e:"", g:String(p.grade || ""), t:p.teacher || "", a:p.a, at:p.at, d:p.ds ? 1 : 0 }; o.m = await mac(dk, o);
  const P = SDC.SIG_PUB, pub = await crypto.subtle.importKey("jwk", { kty:P.kty, crv:P.crv, x:P.x, y:P.y, ext:true }, ec, false, []);
  const eph = await crypto.subtle.generateKey(ec, true, ["deriveKey"]), e = await crypto.subtle.exportKey("jwk", eph.publicKey), iv = crypto.getRandomValues(new Uint8Array(12));
  const k = await crypto.subtle.deriveKey({ name:"ECDH", public:pub }, eph.privateKey, { name:"AES-GCM", length:256 }, false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name:"AES-GCM", iv }, k, TE.encode(JSON.stringify(o))));
  SDC.sendRow("AV", LIST, X.e64(TE.encode(JSON.stringify({ x:e.x, y:e.y, iv:X.e64(iv), ct:X.e64(ct) }))));
}
/* the staff copy: opened with the key every approved teacher's dashboard already has; the dashboard shows only their own students */
async function saveForStaff(dk, p){ const o = { n:p.n || p.name, e:"", g:String(p.g || p.grade || ""), t:p.t || p.teacher || "", a:p.a, at:p.at, d:p.ds || p.d ? 1 : 0 }; o.m = await mac(dk, o); SDC.sendRow("AVT", LIST, await PPSync.sealForStaff(o)); }
/* the student's own account keys, from their name (Computer Science) or their Design sign-in (staff only: needs the recovery key) */
async function keysOf(n, encJwk, email){ const L = await Promise.all([PPSync.escrows(String(n).trim().toLowerCase().replace(/\s+/g, " "), encJwk), email && PPSync.design ? PPSync.design.escrows(String(email).toLowerCase(), encJwk) : []]); return new Set(L.flat()); }
/* which of these entries (newest first) really came from the student's own account */
async function confirm(L, encJwk, email){ if (!L.length) return null; const dks = await keysOf(L[0].n, encJwk, email); for (const o of L) for (const dk of dks) if (await mac(dk, o) === o.m) return Object.assign({ ok:true, dk }, o); return Object.assign({ ok:false }, L[0]); }
/* one student's avatar, for the staff dashboard. null = none; ok:false = the entry didn't come from the student's own account */
let SL = null, SLT = 0;
async function forStaff(n, encJwk, email){
  if (!encJwk) throw new Error("keys");
  if (!SL || Date.now() - SLT > 60000){ const L = []; for (const r of await SDC.rows("AVT", LIST, 5000)){ const o = await PPSync.openForStaff(r.text, encJwk); if (o && o.n && is(o.a)) L.push(o); } SL = L; SLT = Date.now(); }
  const L = SL.filter(o => sameName(o.n) === sameName(n)).sort((a, b) => b.at - a.at); if (!L.length) return null;
  return confirm(L, encJwk, email);
}
/* avatars chosen before the staff copy existed: the super admin's page adds it (once each) */
async function addStaffCopies(all, encJwk){
  const have = new Set(); for (const r of await SDC.rows("AVT", LIST, 5000)){ const o = await PPSync.openForStaff(r.text, encJwk); if (o && o.n) have.add(sameName(o.n) + "|" + o.a); }
  let n = 0; for (const id of Object.keys(all)){ const o = all[id]; if (!o.ok || !o.dk || have.has(id + "|" + o.a)) continue; await saveForStaff(o.dk, o); n++; }
  if (n) SDC.flush(); return n;
}
/* super admin page: every entry, newest first per student. sigJwk = the super admin's private key; encJwk = the recovery key, used to check entries */
async function list(sigJwk){
  const me = await crypto.subtle.importKey("jwk", { kty:sigJwk.kty, crv:sigJwk.crv, x:sigJwk.x, y:sigJwk.y, d:sigJwk.d, ext:true }, ec, false, ["deriveKey"]), out = {};
  for (const r of await SDC.rows("AV", LIST, 5000)){ try {
    const w = JSON.parse(X.b64ToText(r.text)), pub = await crypto.subtle.importKey("jwk", { kty:"EC", crv:"P-256", x:w.x, y:w.y, ext:true }, ec, false, []);
    const k = await crypto.subtle.deriveKey({ name:"ECDH", public:pub }, me, { name:"AES-GCM", length:256 }, false, ["decrypt"]);
    const o = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name:"AES-GCM", iv:X.d64(w.iv) }, k, X.d64(w.ct))));
    if (!o || !o.n || !is(o.a)) continue; const id = words(o.n).join(" ");
    (out[id] = out[id] || []).push(o); } catch(e){} }
  const res = {}; for (const id of Object.keys(out)){ const L = out[id].sort((a, b) => b.at - a.at); res[id] = Object.assign({ ok:null, L }, L[0]); }   // ok: null = not checked yet (Avatar.confirm checks one student)
  return res;
}
const sameName = n => words(n).join(" ");
/* ---- after the old sign-in has stopped (SDC.OLD_OFF): may this correct old sign-in still be used, once, to get an avatar? ----
   Yes if the teacher has just reset the account, or has approved a request for a student who has no avatar. Otherwise no. */
async function oldGate(p){
  await SDC.clockReady; if (!SDC.oldOff() || SDC.isTester(p.email) || p.temp) return { ok:true };
  try { const b = JSON.parse(sessionStorage.getItem("av_bond") || "null"); if (b && p.ds && b.email === p.ds) return { ok:true }; } catch(e){}   // linking a Design account to its avatar
  let o = null, rev = 0; try { if (p.dk){ await SDC.dirReady(); o = await mine(p.dk); rev = await (p.ds ? PPSync.design : PPSync).revokedAt(p.dk); } } catch(e){ return { ok:false, msg:"Your account couldn't be checked just now. Check the internet connection and try again." }; }
  if (rev > (o ? o.at : SDC.OLD_OFF)) return { ok:true };
  if (o) return { ok:false, msg:"Your old sign-in has stopped working. Sign in with your avatar name and avatar password. Forgotten the name? Press the \"Forgot your avatar name\" button. Forgotten the password? Ask your teacher to reset it." };
  try { const q = JSON.parse(sessionStorage.getItem("av_pass") || "null"); if (q && Date.now() - q.at < 3600000 && (!q.n || q.n === sameName(p.name))) return { ok:true }; } catch(e){}
  return { ok:false, none:true, msg:"Old sign-ins stopped on Sunday 10 January 2027. If you have an avatar, use its name and password. If you don't have one yet, ask your teacher." };
}
/* the first avatar sign-in after that date also switches the old PIN or password off in the online records, for every copy of the site.
   Order matters: the avatar's own key is renewed and read back first, so a student can never be left with neither. */
async function retireOld(a, pw, dk, ds){
  try { await SDC.clockReady; if (!SDC.oldOff()) return; const sp = ds ? PPSync.design : PPSync; if ((await sp.revokedAt(dk)) >= SDC.OLD_OFF) return;
    const o = await mine(dk); if (!o || o.a !== a) return; const t = Date.now();
    await PPSync.avatarWrap(key(a), pw, dk, ds, t + 2000); await saveMine(dk, { a, at:t + 2000 }); SDC.flush();
    for (let i = 0; i < 20; i++){ await wait(3000); try { const x = await PPSync.avatarOpen(key(a), pw), m = await mine(dk); if (x && x.dk === dk && x.ver >= t + 2000 && m && m.at >= t + 2000){ localStorage.setItem(await doneKey(dk), JSON.stringify({ a, at:t + 2000 })); await sp.revokeBefore(dk, t); return; } } catch(e){} }
  } catch(e){}
}

/* ---- the pop-up ---- */
const pick = l => l[crypto.getRandomValues(new Uint32Array(1))[0] % l.length];
async function fresh(){   // a name nobody has. Throws if the online list can't be read: never guess
  for (let i = 0; i < 30; i++){ const a = pick(FIRST) + " " + pick(ANIMALS); if (!(await PPSync.emailTaken(key(a)))) return a; }
  throw new Error("none free");
}
const wait = ms => new Promise(r => setTimeout(r, ms));
let open = false;
function remember(n, a){ try { localStorage.setItem("pyl_lastAvatar", JSON.stringify({ n:sameName(n), a })); } catch(e){} }
/* what to put in the sign-in box on this computer: the avatar, if the last student has one */
function lastFor(n){ try { const o = JSON.parse(localStorage.getItem("pyl_lastAvatar") || "null"); if (o && o.n === sameName(n) && is(o.a)) return o.a; } catch(e){} return n || ""; }
async function offer(p){
  if (open) return; open = true;
  const bg = document.createElement("div"); bg.id = "avPop";
  bg.setAttribute("style", "position:fixed;inset:0;z-index:2147483600;background:rgba(15,28,51,.66);display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto;font:16px/1.45 Arial,Helvetica,sans-serif");
  const inp = "display:block;width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:11px 12px;border:1.5px solid #C5CEDD;border-radius:10px;margin-top:4px;background:#fff;color:#16223A";
  const btn = "width:100%;font:800 16px Arial,Helvetica,sans-serif;padding:13px;border:0;border-radius:10px;background:#DC2B3E;color:#fff;cursor:pointer;margin-top:12px";
  const box = h => { bg.innerHTML = '<div role="dialog" aria-modal="true" aria-label="Your avatar name" style="background:#fff;color:#16223A;border-radius:16px;max-width:420px;width:100%;padding:22px;box-shadow:0 12px 40px rgba(0,0,0,.35);margin:auto">' + h + "</div>"; };
  const later = '<button type="button" data-later style="display:block;margin:10px auto 0;background:none;border:0;color:#5B6782;font:700 14px Arial,Helvetica,sans-serif;text-decoration:underline;cursor:pointer">Do this later</button>';
  const close = () => { bg.remove(); open = false; }, bindLater = () => { const b = bg.querySelector("[data-later]"); if (b) b.onclick = () => { try { sessionStorage.setItem("av_later", "1"); } catch(e){} close(); }; };
  document.body.appendChild(bg);
  box('<p style="margin:0;text-align:center;font-weight:700">Choosing your avatar…</p>');
  let a = p.a || "";
  try {
    const K = "av_pick_" + SDC.nameCode(sameName(p.name)); if (!a) try { a = name(localStorage.getItem(K)); } catch(e){}
    if (a && !p.a && await PPSync.emailTaken(key(a))) a = "";
    if (!a){ a = await fresh(); try { localStorage.setItem(K, a); } catch(e){} }
  } catch(e){ box('<p style="margin:0 0 4px;font-weight:800">Your avatar isn\'t ready yet</p><p style="margin:0">The internet connection is slow just now. Carry on with your work: you\'ll be asked again next time.</p>' + '<button type="button" data-later style="' + btn + '">OK</button>'); bindLater(); return; }
  box('<div style="text-align:center"><div style="font-size:60px;line-height:1.1" aria-hidden="true">' + icon(a) + '</div><p style="margin:6px 0 0;color:#5B6782;font-weight:700">Your avatar name is</p><h2 class="notranslate" translate="no" style="margin:2px 0 6px;font-size:30px;color:#DC2B3E">' + esc(a) + '</h2>'
    + '<p style="margin:0 0 12px;font-size:15px">Next time, sign in with this name and your own password. You won\'t need your school email or PIN.</p>' + (p.a ? '<p style="margin:0 0 12px;font-size:15px"><b>Your sign-in was reset, so make a new avatar password.</b> Your avatar name stays the same.</p>' : '') + '</div>'
    + '<form autocomplete="off"><label style="display:block;font-weight:700">Make up a password<input name="a" type="password" autocomplete="new-password" style="' + inp + '"></label><p style="margin:5px 0 10px;font-size:13.5px;color:#5B6782">At least 10 characters with a letter and a number. Three random words and a number work well.</p>'
    + '<label style="display:block;font-weight:700">Type it again<input name="b" type="password" autocomplete="new-password" style="' + inp + '"></label>'
    + '<div data-m role="status" aria-live="polite" style="min-height:1.4em;margin-top:8px;font-weight:700;color:#C0283A;font-size:14.5px"></div><button data-go style="' + btn + '">Save my avatar</button></form>' + later);
  bindLater(); if (SDC.oldOff()){ const l = bg.querySelector("[data-later]"); if (l) l.remove(); }   // no other way to sign in any more
  const f = bg.querySelector("form"), m = bg.querySelector("[data-m]"), go = bg.querySelector("[data-go]"); f.a.focus();
  f.onsubmit = async ev => {
    ev.preventDefault(); const pw = f.a.value, say = (t, ok) => { m.style.color = ok ? "#1E8A55" : "#C0283A"; m.textContent = t; };
    const bad = pwProblem(pw, a); if (bad) return say(bad); if (pw !== f.b.value) return say("The two passwords don't match.");
    go.disabled = true; f.a.disabled = f.b.disabled = true; const lb = bg.querySelector("[data-later]"); if (lb) lb.style.display = "none"; say("Saving… this can take up to a minute.", true);
    try {
      if (!p.a && await PPSync.emailTaken(key(a))) throw new Error("taken");   // somebody got it in the last few minutes
      await PPSync.avatarWrap(key(a), pw, p.dk, p.ds); await PPSync.flush();
      let ok = false; for (let i = 0; i < 14 && !ok; i++){ await wait(i ? 3000 : 1500); try { ok = (await PPSync.findKey(key(a), pw)) === p.dk; } catch(e){} }   // only say "ready" once it really opens this account
      if (!ok) throw new Error("slow");
      const at = Date.now(); await saveMine(p.dk, { a, at }); await saveForAdmin(p.dk, Object.assign({}, p, { a, at })); await saveForStaff(p.dk, Object.assign({}, p, { a, at })); SDC.flush(); remember(p.name, a); SDC.patchGate({ avName:a }); try { localStorage.setItem(await doneKey(p.dk), JSON.stringify({ a, at })); } catch(e){}
      box('<div style="text-align:center"><div style="font-size:60px;line-height:1.1" aria-hidden="true">' + icon(a) + '</div><h2 style="margin:6px 0">You\'re all set!</h2><p style="margin:0 0 10px">Sign in with</p><p class="notranslate" translate="no" style="margin:0;font-size:26px;font-weight:900;color:#DC2B3E">' + esc(a) + '</p><p style="margin:10px 0 0">and the password you just made. Forgot your avatar name? Ask your teacher.</p></div><button type="button" style="' + btn + '">Carry on</button>');
      bg.querySelector("button").onclick = close; bg.querySelector("button").focus();
    } catch(e){
      go.disabled = false; f.a.disabled = f.b.disabled = false; if (lb) lb.style.display = "block";
      if (e.message === "taken"){ try { localStorage.removeItem("av_pick_" + SDC.nameCode(sameName(p.name))); } catch(x){} open = false; bg.remove(); return offer(p); }
      say("That didn't save yet. Check the internet and press Save again. Your usual sign-in still works.");
    }
  };
}
/* after a sign-in (Computer Science or Design), once the student's own account is open */
let looked = "", tries = 0;
const doneKey = async dk => "sdc_avset_" + (await mineId(dk)).slice(0, 16);
async function check(){
  try {
    if (open || !window.PPSync || !PPSync.avatarOpen || (sessionStorage.getItem("av_later") && !SDC.oldOff())) return;
    const g = SDC.gate(), p = g && g.av; if (!p || !p.dk || !p.name || !g.logged || !eligible(p.name) || SDC.isTester(p.email) || looked === p.dk) return;
    await SDC.clockReady; if (document.querySelector('[role="dialog"], .modal-bg')) return;   // another message is open: ask afterwards
    looked = p.dk; const K = await doneKey(p.dk); let o = null;
    try { await SDC.dirReady(); try { o = JSON.parse(localStorage.getItem(K) || "null"); } catch(e){} if (!o || !is(o.a)) o = await mine(p.dk);
      if (o){ remember(p.name, o.a); SDC.patchGate({ avName:o.a }); try { localStorage.setItem(K, JSON.stringify({ a:o.a, at:o.at })); } catch(e){}
        if ((await (p.ds ? PPSync.design : PPSync).revokedAt(p.dk)) <= o.at) return; }   // the teacher has reset this account since: same avatar, new password
    } catch(e){ if (++tries < 5) looked = ""; return; }   // couldn't be read: try again in a moment
    offer(Object.assign({}, p, o ? { a:o.a } : {}));
  } catch(e){}
}
if (!/admin\.html/.test(location.pathname)) setInterval(check, 2500);
/* "Get my avatar now" on the reminder */
function now(){ try { sessionStorage.removeItem("av_later"); } catch(e){} looked = ""; tries = 0; check(); }
return { now, oldGate, retireOld, is, name, icon, key, eligible, mine, list, forStaff, addStaffCopies, confirm, keysOf, sameName, lastFor, remember, pwProblem, _check: check };
})();
