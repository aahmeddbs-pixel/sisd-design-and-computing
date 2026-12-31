/* Staff passwords (31 Dec 2026)
   Rules for every teacher account (the super admin has separate, stricter rules and email approval):
   - at least 8 characters, with letters, a capital letter, a number and a symbol
   - a new password every 60 days (a reminder shows in the last 7 days)
   A teacher changes their own password: the change is signed with the teacher's own key, which the super admin
   vouched for, and saved as a "TP" row in the sync sheet. Nobody else can make that change, except the super admin
   with "Reset password" on the Teachers tab. No password is ever stored, only a slow one-way check of it.
   Used by the staff dashboard (admin.html) and the Design course's teacher sign-in. Needs sdc.js first. */
window.StaffPW = (function(){
"use strict";
const DAYS = 60, WARN = 7, MIN = 8, ITER = 600000, OLD_HASH = 100000, OLD_WRAP = 200000, DAY = 86400000;
const PEND = "sdc_staffpw_pending";
const TE = new TextEncoder();
const e64 = u8 => btoa(String.fromCharCode(...u8)), d64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const norm = e => String(e || "").trim().toLowerCase();
const EASY = /p[a@4]ssw[o0]rd|qwerty|12345|abcd|letmein|welcome|admin|teacher|sisd|swiss/i;

/* every rule, with whether it is met: used for the live list and the final check */
function checks(pw, email){
  pw = String(pw || "");
  const parts = norm(email).split("@")[0].split(/[^a-z]+/).filter(x => x.length > 3), low = pw.toLowerCase();
  return [
    [pw.length >= MIN, "At least " + MIN + " characters"],
    [/[A-Za-z]/.test(pw), "Letters"],
    [/[A-Z]/.test(pw), "At least one capital letter"],
    [/[0-9]/.test(pw), "At least one number"],
    [/[^A-Za-z0-9\s]/.test(pw), "At least one symbol, for example ! ? # % &"],
    [!!pw && !EASY.test(pw) && !parts.some(p => low.includes(p)), "Not your name, the school, or an easy word like password"]
  ];
}
function problem(pw, email){ const bad = checks(pw, email).find(c => !c[0]); return bad ? "Your password needs: " + bad[1].charAt(0).toLowerCase() + bad[1].slice(1) + "." : ""; }

async function hash(pw, saltB64, it){
  const salt = saltB64 ? d64(saltB64) : crypto.getRandomValues(new Uint8Array(16)), n = it || (saltB64 ? OLD_HASH : ITER);
  const k = await crypto.subtle.importKey("raw", TE.encode(pw), "PBKDF2", false, ["deriveBits"]);
  return { salt: e64(salt), hash: e64(new Uint8Array(await crypto.subtle.deriveBits({ name:"PBKDF2", salt, iterations:n, hash:"SHA-256" }, k, 256))), it: n };
}
async function matches(pw, t){ return !!(t && t.salt && t.hash) && (await hash(pw, t.salt, t.it || OLD_HASH)).hash === t.hash; }
async function wrapKey(pw, salt, it){
  const b = await crypto.subtle.importKey("raw", TE.encode(pw), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name:"PBKDF2", salt, iterations:it, hash:"SHA-256" }, b, { name:"AES-GCM", length:256 }, false, ["encrypt", "decrypt"]);
}
/* the teacher's private key, locked with their password */
async function lock(pw, obj){
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  return { s: e64(salt), iv: e64(iv), it: ITER, ct: e64(new Uint8Array(await crypto.subtle.encrypt({ name:"AES-GCM", iv }, await wrapKey(pw, salt, ITER), TE.encode(JSON.stringify(obj))))) };
}
async function unlock(pw, w){
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name:"AES-GCM", iv:d64(w.iv) }, await wrapKey(pw, d64(w.s), w.it || OLD_WRAP), d64(w.ct))));
}

const pending = () => { try { return JSON.parse(localStorage.getItem(PEND)) || {}; } catch(e){ return {}; } };
const setPending = p => { try { localStorage.setItem(PEND, JSON.stringify(p)); } catch(e){} };
/* is this signed change really from this teacher, and newer than what we have? */
async function read(text, email, after){
  const o = await SDC.verify(text);
  return o && o.ty === "staffpw" && norm(o.by) === email && norm(o.e) === email && o.salt && o.hash && o.wpriv
    && +o.at > after && +o.at < Date.now() + DAY ? o : null;
}
/* the teacher's record with their newest password. Throws if the online list can't be reached. */
async function current(t){
  const email = norm(t.email), base = +t.pwAt || 0; let best = null;
  const R = await SDC.rows("TP", await SDC.idOf(email, ""), 50), mine = pending()[email];
  for (const x of (mine ? [mine] : []).concat(R.map(r => r.text))){ const o = await read(x, email, best ? +best.at : base); if (o) best = o; }
  if (mine && R.some(r => r.text === mine)){ const p = pending(); delete p[email]; setPending(p); }
  return best ? Object.assign({}, t, { salt:best.salt, hash:best.hash, it:best.it, wpriv:best.wpriv, pwAt:+best.at, pwTemp:false }) : t;
}
/* days left before a new password is needed: 0 = now (also when no date is known, or it is a temporary one) */
function daysLeft(t){
  if (!t || t.pwTemp || !+t.pwAt) return 0;
  return Math.max(0, Math.ceil((+t.pwAt + DAYS * DAY - Date.now()) / DAY));
}
/* save a new password. t = current(t), oldPw = the password just used, key/cert = the teacher's signing key and certificate.
   Resolves { rec, seen }: seen = the change was read back online, so it works on every computer already. */
async function change(t, oldPw, newPw, key, cert){
  const email = norm(t.email), bad = problem(newPw, email); if (bad) throw new Error(bad);
  if (newPw === oldPw || await matches(newPw, t)) throw new Error("Choose a new password, not the one you use now.");
  const priv = await unlock(oldPw, t.wpriv), h = await hash(newPw), wpriv = await lock(newPw, priv);
  const o = { ty:"staffpw", e:email, salt:h.salt, hash:h.hash, it:h.it, wpriv, at: Math.max(Date.now(), (+t.pwAt || 0) + 1) };
  const json = JSON.stringify(o), sig = new Uint8Array(await crypto.subtle.sign({ name:"ECDSA", hash:"SHA-256" }, key, TE.encode(json)));
  const text = "T." + e64(TE.encode(json)) + "." + e64(sig) + "." + e64(TE.encode(JSON.stringify(cert)));
  if (!(await read(text, email, 0))) throw new Error("Your account couldn't sign the change. Ask the super admin to press Reset password for you.");
  const id = await SDC.idOf(email, ""), p = pending(); p[email] = text; setPending(p);
  SDC.sendRow("TP", id, text); SDC.flush();
  let seen = false;
  for (let i = 0; i < 8 && !seen; i++){ await new Promise(r => setTimeout(r, i ? 2500 : 1500)); try { seen = (await SDC.rows("TP", id, 50)).some(r => r.text === text); } catch(e){} }
  if (seen){ const q = pending(); delete q[email]; setPending(q); }
  return { rec: Object.assign({}, t, { salt:h.salt, hash:h.hash, it:h.it, wpriv, pwAt:o.at, pwTemp:false }), seen };
}
/* a temporary password that meets the rules (the teacher must replace it at the next sign-in) */
function temp(){
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ", a = "abcdefghijkmnpqrstuvwxyz", n = "23456789", pick = s => s[crypto.getRandomValues(new Uint32Array(1))[0] % s.length];
  const run = (s, k) => Array.from({ length:k }, () => pick(s)).join("");
  return pick(A) + run(a, 4) + "-" + run(n, 4) + "-" + pick(A) + run(a, 4);
}
return { DAYS, WARN, MIN, checks, problem, hash, matches, lock, unlock, current, daysLeft, change, temp };
})();
