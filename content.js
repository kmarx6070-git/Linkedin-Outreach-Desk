(() => {
"use strict";
// Outreach Desk panel for LinkedIn profile pages.
// It reads the profile you have open and fills the message box. It never clicks Send.
const P = self.ODParse; // profile-parser.js is loaded first (see manifest.json)
const KEY = "outreachDesk.v2", PKEY = "outreachDesk.panel";
const STAGES = ["New lead","Connection request sent","Connected","Initial message sent","Follow-up 1 sent","Follow-up 2 sent","Follow-up 3 sent","Follow-up 4 sent","Replied","Qualified","Meeting booked","No reply","Nurture","Not interested","Disqualified"];
const LOCKED = ["Replied","Qualified","Meeting booked","Not interested","Disqualified"];
const BY_ID = {connect:"Connection request sent",intro:"Initial message sent",follow1:"Follow-up 1 sent",follow2:"Follow-up 2 sent",partner:"Initial message sent",meeting:"Initial message sent"};
const BY_NAME = {"Connection request":"Connection request sent","First message":"Initial message sent","Follow-up 1":"Follow-up 1 sent","Follow-up 2":"Follow-up 2 sent","MSP partnership":"Initial message sent","Meeting request":"Initial message sent"};
const SUGGEST = {"New lead":"connect","Connected":"intro","Connection request sent":"intro","Initial message sent":"follow1","Follow-up 1 sent":"follow2","Replied":"meeting"};
const CLASSMAP = {"Enterprise App & ERP":"app","Business Automation":"auto","Cloud Hyperscaler":"msp","Data AI & Analytics":"data","Cybersecurity & Networking":"sec","Infrastructure & Storage":"infra","Modern Workplace":"work"};
const QKEY = "outreachDesk.queue", NOTE_MAX = 200, SEND_CONFIRM_MS = 10000, IDXKEY = "outreachDesk.index", ACTKEY = "outreachDesk.active", DB_CAMP_KEY = "outreachDesk.dbCamp";
const STEP = {"New lead":"cr","Connection request sent":"fm","Connected":"fm","Initial message sent":"m2","Follow-up 1 sent":"m3","Follow-up 2 sent":"m4","Follow-up 3 sent":"fin"};

let panel = null, shadow = null, db = null, dbCamp = "", lead = null, rawSlug = "", slug = "", path = "", timer = null;
let prefs = { lastList: "", autoRead: false, min: false, queueMode: "ask", delayMin: 30, delayMax: 90, humanPointer: true, runHidden: false };
let view = "idle";            // "idle" | "reading" | "new" | "lead"
let prof = null, collected = null, form = null, showPaste = false, readToken = 0, shownSig = "", draftDirty = false;
let queue = null, autoDone = "", waitInfo = null, activeCamp = null, otherHits = [];
let conn = { session: 0, phase: "idle", msg: "", kind: "", withNote: false };

// ---------- campaigns ----------
async function loadCamp() {
  try {
    const r = await chrome.storage.local.get([ACTKEY, IDXKEY]); activeCamp = r[ACTKEY] || null;
    const camps = (r[IDXKEY] || {}).camps || {}; otherHits = [];
    Object.keys(camps).forEach(id => { if (activeCamp && id === activeCamp.id) return; const stIdx = camps[id].slugs && camps[id].slugs[slug]; if (stIdx !== undefined) otherHits.push({ id, name: camps[id].name, stage: STAGES[stIdx] || "" }); });
  } catch { activeCamp = null; otherHits = []; }
}
const othersHtml = () => {
  if (!otherHits.length) return "";
  const list = otherHits.map(h => "“" + esc(h.name) + "”" + (h.stage ? " (" + esc(h.stage) + ")" : "")).join(", ");
  return `<div class="warn" data-others>${lead ? "Also in another campaign: " : "Already in another campaign: "}<b>${list}</b>.${lead ? "" : " Adding it here makes a second copy."}</div>`;
};
function paintCamp() { const el = shadow && shadow.querySelector("[data-camp]"); if (el) { el.textContent = activeCamp ? activeCamp.name : ""; el.title = activeCamp ? "Open campaign: " + activeCamp.name : ""; } }
function refreshOthers() { if (!shadow) return; shadow.querySelectorAll("[data-others]").forEach(e => e.remove()); const o = othersHtml(); if (o) shadow.querySelector(".bd").insertAdjacentHTML("afterbegin", o); refreshStrip(); }

// ---------- small helpers ----------
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const safeDecode = s => { try { return decodeURIComponent(s); } catch { return s; } };
const slugOf = u => P ? P.slugFromUrl(u) : "";
const fullName = l => [l.firstName, l.lastName].filter(Boolean).join(" ");
const uid = () => "p_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
const visible = (el, opts) => {
  if (!el || el.nodeType !== 1) return false;
  const allowFade = !!(opts && opts.allowFade);
  const doc = el.ownerDocument || document;
  const win = doc.defaultView || window;
  if (!el.getClientRects().length) {
    if (!allowFade) return false;
    try { if (win.getComputedStyle(el).display !== "contents") return false; } catch { return false; }
  }
  let cur = el;
  for (let i = 0; cur && cur.nodeType === 1 && cur !== doc.documentElement && i < 14; i++) {
    try {
      const st = win.getComputedStyle(cur);
      if (st.display === "none" || st.visibility === "hidden" || st.visibility === "collapse") return false;
      if (!allowFade && parseFloat(st.opacity) <= 0.02) return false;
      if (allowFade && cur.getAttribute && cur.getAttribute("aria-hidden") === "true" && (i === 0 || (cur.matches && cur.matches('[role="dialog"], [aria-modal="true"], .artdeco-modal')))) return false;
      if (cur.classList && (cur.classList.contains("visually-hidden") || cur.classList.contains("artdeco-a11y"))) return false;
      if (!allowFade && i > 0 && cur !== doc.body && st.overflow === "hidden") {
        const r = cur.getBoundingClientRect();
        if (r.width <= 1 || r.height <= 1) return false;
      }
    } catch {}
    cur = cur.parentElement || (cur.getRootNode && cur.getRootNode().host) || null;
  }
  return true;
};
const sleepRaw = ms => new Promise(r => setTimeout(r, ms));
const sleep = async ms => { if (ms > 0 && document.visibilityState === "hidden") { const r = await ptrMsg({ type: "od.sleep", ms }); if (r && r.ok) return; } return sleepRaw(ms); };
const alive = () => { try { return !!(chrome.runtime && chrome.runtime.id); } catch { return false; } };
const load = async () => {
  try {
    const r = await chrome.storage.local.get([KEY, DB_CAMP_KEY, ACTKEY]);
    dbCamp = r[DB_CAMP_KEY] || (r[ACTKEY] && r[ACTKEY].id) || "";
    return r[KEY] ? JSON.parse(r[KEY]) : null;
  } catch { return null; }
};
const save = async expectedCamp => {
  try {
    const cur = await chrome.storage.local.get([DB_CAMP_KEY, ACTKEY]);
    const actId = (cur[ACTKEY] && cur[ACTKEY].id) || "";
    const liveCamp = cur[DB_CAMP_KEY] || actId || "";
    const targetCamp = expectedCamp !== undefined ? expectedCamp : dbCamp;
    if ((actId && targetCamp && actId !== targetCamp) || (liveCamp && targetCamp && liveCamp !== targetCamp)) return false;
    const writeCamp = targetCamp || liveCamp || "";
    await chrome.storage.local.set({ [KEY]: JSON.stringify(db), [DB_CAMP_KEY]: writeCamp });
    dbCamp = writeCamp;
    return true;
  } catch { return false; }
};
const PREF_DEFAULTS = { lastList: "", autoRead: false, min: false, queueMode: "ask", delayMin: 30, delayMax: 90, humanPointer: true, runHidden: false };
const loadPrefs = async () => { try { const r = await chrome.storage.local.get(PKEY); return { ...PREF_DEFAULTS, ...(r[PKEY] || {}) }; } catch { return { ...PREF_DEFAULTS }; } };
const savePrefs = async () => { try { await chrome.storage.local.set({ [PKEY]: prefs }); } catch { /* ignore */ } };
const waitFor = (fn, ms) => new Promise(res => { const t0 = Date.now(); (function tick() { const v = fn(); if (v || Date.now() - t0 > ms) res(v); else sleep(200).then(tick); })(); });
const hue = s => { let h = 0; for (const c of String(s || "?")) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const initials = n => { const t = String(n || "").trim().split(/\s+/).filter(Boolean); return ((t[0] || "?")[0] + (t.length > 1 ? t[t.length - 1][0] : "")).toUpperCase(); };
const leadSig = l => l ? [l.id, l.stage, l.firstName, l.lastName, l.company, l.role, l.ecosystem, l.segment, l.region, l.trigger, l.area].join("|") : "";
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch { /* fall through */ }
  try { const ta = document.createElement("textarea"); ta.value = t; ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0"; document.body.appendChild(ta); ta.select(); const ok = document.execCommand("copy"); ta.remove(); return ok; } catch { return false; }
}

function fill(body, l) {
  const info = P ? P.countryInfo(l.region) : null;
  const v = { firstName: l.firstName || "[first name]", lastName: l.lastName || "", fullName: fullName(l), company: l.company || "[company]", role: l.role || "[job title]", region: l.region || "[country]", country: l.region || "[country]", market: l.market || (info && info.dem) || "local", trigger: l.trigger || "[hook line]", area: l.area || "[specific area]", sender: (db.settings && db.settings.sender) || " " };
  return String(body || "").replace(/\{\{\s*(firstName|lastName|fullName|company|role|region|country|market|trigger|area|sender)\s*\}\}/g, (_, k) => v[k]);
}
function pickTpl(l, tpls) {
  const sg = l.segment || CLASSMAP[l.ecosystem] || "msp", st = STEP[l.stage];
  if (st === "fin") { const t = tpls.find(x => x.id === "obj_7"); if (t) return t; }
  if (st) { const v = st === "cr" ? (l.area ? "a" : "b") : st === "fm" ? (l.trigger ? "c" : "a") : "", t = tpls.find(x => x.id === sg + "_" + st + v); if (t) return t; }
  return tpls.find(t => t.id === (SUGGEST[l.stage] || "intro")) || tpls[0];
}
function optionsHtml(tpls, pick) {
  const g = new Map(); tpls.forEach(t => { const k = t.group || "My templates"; if (!g.has(k)) g.set(k, []); g.get(k).push(t); });
  return [...g].map(([k, ts]) => `<optgroup label="${esc(k)}">${ts.map(t => `<option value="${esc(t.id)}"${pick && t.id === pick.id ? " selected" : ""}>${esc(t.name)}</option>`).join("")}</optgroup>`).join("");
}

// ---------- LinkedIn message box (unchanged behaviour: fills it, never sends) ----------
function findBox() {
  const sel = 'div.msg-form__contenteditable[contenteditable="true"], .msg-form div[role="textbox"][contenteditable="true"], textarea#custom-message, [role="dialog"] textarea';
  const all = [...document.querySelectorAll(sel)].filter(visible);
  const first = (lead && lead.firstName || "").toLowerCase();
  return all.find(el => { const s = el.closest(".msg-overlay-conversation-bubble,[role=dialog]"); return first && s && s.innerText.toLowerCase().includes(first); }) || all[0] || null;
}
const findMessageBtn = () => [...document.querySelectorAll('main button[aria-label^="Message"], main a[aria-label^="Message"]')].find(visible);
function insert(el, text) {
  el.focus();
  if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
    Object.getOwnPropertyDescriptor(el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, "value").set.call(el, text);
    el.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    el.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  } else {
    document.execCommand("selectAll", false, null);
    document.execCommand("delete", false, null);
    text.split("\n").forEach((line, i) => { if (i > 0) document.execCommand("insertParagraph", false, null); if (line) document.execCommand("insertText", false, line); });
  }
}

function toast(msg, ms) {
  if (!shadow) return;
  const t = shadow.querySelector(".ts");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), ms || 5000);
}

async function fillBox() {
  const text = shadow.querySelector("textarea[data-a='draft']").value.trim();
  if (!text) return toast("The draft is empty.");
  let box = findBox();
  if (!box) { const b = findMessageBtn(); if (b) { try { await clickEl(b); } catch { /* fall back to copying the draft */ } box = await waitFor(findBox, 4000); } }
  if (!box) {
    const ok = await copyText(text);
    return toast(ok ? "No message box found, so the draft is copied. Open Message (or Connect, then Add a note) and paste it." : "No message box found. Select the draft and copy it.");
  }
  const cur = (box.value ?? box.innerText ?? "").trim();
  if (cur && !confirm("Replace what's already in the message box?")) return;
  insert(box, text);
  toast("Filled in. Check the recipient, then press Send yourself.");
}

async function logSent() {
  const body = shadow.querySelector("textarea[data-a='draft']").value.trim();
  if (!body) return toast("The draft is empty.");
  const id = lead.id, tplId = shadow.querySelector('[data-a="tpl"]').value, f = shadow.querySelector('[data-a="fu"]').value;
  const fresh = await load(); if (!fresh) return toast("Couldn't reach your data. Reload this page.");
  db = fresh; lead = db.leads.find(l => l.id === id);
  if (!lead) return;
  const t = db.templates.find(x => x.id === tplId) || {};
  const name = t.name || "Message", next = t.stage || BY_ID[t.id] || BY_NAME[name], now = new Date().toISOString();
  if (next && STAGES.indexOf(next) >= STAGES.indexOf(lead.stage) && !LOCKED.includes(lead.stage)) lead.stage = next;
  if (f) lead.nextFollowup = f;
  lead.updatedAt = now;
  db.activities.unshift({ id: uid(), leadId: id, type: "Message sent", detail: `${name} logged · ${body.slice(0, 115)}${body.length > 115 ? "…" : ""}`, at: now, name: fullName(lead) });
  if (f) db.activities.unshift({ id: uid(), leadId: id, type: "Follow-up scheduled", detail: `Next follow-up set for ${f}`, at: now, name: fullName(lead) });
  shownSig = leadSig(lead);
  await save(); draftDirty = false; draw(); toast("Logged in Outreach Desk.");
}


// ---------- counters (same rule the CRM uses) ----------
const isConnReq = a => a.type === "Message sent" && /^Connection request/.test(a.detail || "");
const sentToday = () => { const d = new Date().toDateString(); return ((db && db.activities) || []).filter(a => isConnReq(a) && new Date(a.at).toDateString() === d).length; };
const sentWeek = () => ((db && db.activities) || []).filter(a => isConnReq(a) && Date.now() - new Date(a.at) < 6048e5).length;
const addDaysLocal = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

// ---------- the connect flow ----------
// It opens Connect (and Add a note), fills the note and highlights Send. It NEVER clicks Send.
const norm1 = s => String(s || "").replace(/\s+/g, " ").trim();
const txt = el => norm1(el && (el.innerText || el.textContent));
const cleanText = el => {
  if (!el) return "";
  try {
    if (el.querySelector && el.querySelector('.visually-hidden, .artdeco-a11y')) {
      const c = el.cloneNode(true);
      c.querySelectorAll('.visually-hidden, .artdeco-a11y').forEach(n => n.remove());
      return norm1(c.textContent);
    }
  } catch {}
  return txt(el);
};
const lab = el => norm1(el && el.getAttribute && el.getAttribute("aria-label"));
const sized = el => { const r = el.getBoundingClientRect(); return r.width >= 6 && r.height >= 6; };
const innerAction = el => (el && el.matches && !el.matches('button, a, [role="button"], [role="menuitem"]') && el.querySelector && el.querySelector('button, a, [role="button"], [role="menuitem"]')) || el;
const isDropdownWrapper = el => !!(el && el.classList && el.classList.contains("artdeco-dropdown__item") && !el.matches('button, a, [role="button"], [role="menuitem"]') && el.querySelector('button, a, [role="button"], [role="menuitem"]'));
const clickables = (root, opts) => [...root.querySelectorAll('button, a, [role="button"], [role="menuitem"], .artdeco-dropdown__item')].filter(el => visible(el, opts) && sized(el) && !isDropdownWrapper(el));
const isSendEl = el => /\bsend\b/i.test(cleanText(el)) || /\bsend\b/i.test(txt(el)) || /^\s*send\b/i.test(lab(el));
// ---------- clicking: a plain click, or (when switched on) the human-like pointer ----------
const ptrMsg = async m => { try { return await chrome.runtime.sendMessage(m); } catch (e) { return { ok: false, error: String((e && e.message) || e) }; } };
const rectOf = el => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; };
function topAt(x, y) { let e = document.elementFromPoint(x, y); for (let i = 0; i < 6 && e && e.shadowRoot; i++) { const inner = e.shadowRoot.elementFromPoint(x, y); if (!inner || inner === e) break; e = inner; } return e; }
const hitOk = (el, x, y) => { const e = topAt(x, y); return !!e && (e === el || el.contains(e)); };
let ptrUsed = 0, cal = { kx: 1, ky: 1, ox: 0, oy: 0 };       // cal: how my aim maps to where the page sees the pointer
const stepLog = []; let stepT0 = 0;
const logStep = m => { stepLog.push({ t: performance.now(), m }); if (stepLog.length > 80) stepLog.shift(); };
const seenMoves = [];                                          // real mouse movement as the page reports it
document.addEventListener("mousemove", e => { if (e.isTrusted) { seenMoves.push({ x: e.clientX, y: e.clientY, t: performance.now() }); if (seenMoves.length > 500) seenMoves.splice(0, 250); } }, true);
const aim = r => ({ left: (r.left - cal.ox) / cal.kx, top: (r.top - cal.oy) / cal.ky, width: r.width / cal.kx, height: r.height / cal.ky });
function fullClick(el) { // a fuller set of events, for pages that ignore a bare click or background tabs
  const r = el.getBoundingClientRect();
  const mx = Math.min(4, r.width / 4), my = Math.min(4, r.height / 4);
  const x = r.left + mx + Math.random() * Math.max(1, r.width - 2 * mx);
  const y = r.top + my + Math.random() * Math.max(1, r.height - 2 * my);
  const base = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, button: 0, view: window };
  try { if (el.focus) el.focus({ preventScroll: true }); } catch { /* ignore */ }
  for (const t of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"]) { const E = t.startsWith("pointer") && window.PointerEvent ? PointerEvent : MouseEvent; el.dispatchEvent(new E(t, { ...base, pointerType: "mouse", isPrimary: true })); }
}
// Glide to the button, then look at where the page says the pointer ended up. If it is off (zoom, screen scaling, a page that moved), learn the difference and aim again.
async function glideTo(el, r, hid) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const mark = performance.now();
    const m = await ptrMsg({ type: "od.move", rect: aim(r), viewport: { w: innerWidth, h: innerHeight } });
    if (!m || !m.ok) return { ok: false, error: (m && m.error) || "no answer from the extension" };
    await sleep(40);
    const evs = seenMoves.filter(x => x.t >= mark);
    if (!evs.length) return { ok: false, error: "the page did not see the pointer move" };
    const first = evs[0], last = evs[evs.length - 1];
    const want = { x: m.x * cal.kx + cal.ox, y: m.y * cal.ky + cal.oy }, err = Math.hypot(last.x - want.x, last.y - want.y);
    if (err > 3) {
      const dxI = m.x - m.fx, dyI = m.y - m.fy, dxS = last.x - first.x, dyS = last.y - first.y;
      let kx = cal.kx, ky = cal.ky;
      if (Math.abs(dxI) > 80 && Math.abs(dyI) > 80) { const a = dxS / dxI, b = dyS / dyI; if (a > 0.5 && a < 2 && b > 0.5 && b < 2) { kx = a; ky = b; } }
      cal = { kx, ky, ox: last.x - kx * m.x, oy: last.y - ky * m.y };
      logStep("pointer was " + err.toFixed(0) + " px off the aim; corrected (scale " + kx.toFixed(2) + " x " + ky.toFixed(2) + "), attempt " + attempt);
      continue;
    }
    const over = hitOk(el, last.x, last.y) && (hid || el.matches(":hover"));
    if (!over) { logStep("pointer in place but not over the button (attempt " + attempt + ")"); await sleep(120); r = rectOf(el); continue; }
    logStep("pointer over the button (off by " + err.toFixed(1) + " px)");
    return { ok: true, m, x: last.x, y: last.y };
  }
  cal = { kx: 1, ky: 1, ox: 0, oy: 0 };
  return { ok: false, error: "the pointer kept landing away from the button (something is in the way, or the page is zoomed)" };
}
async function clickEl(el, opts = {}) {
  if (!opts.allowSend && isSendEl(el)) throw new Error("refused: that is a Send button"); // the safety net for every click except an asked-for Send
  if (!prefs.humanPointer) { if (!opts.variant || opts.variant < 2) el.click(); else fullClick(el); return { ok: true, how: "plain" }; }
  const hid = document.visibilityState === "hidden";
  if (Date.now() - ptrUsed > 15000) { // attach first: Chrome's yellow bar pushes the page down, so let that settle before measuring anything
    const a = await ptrMsg({ type: "od.attach" }); if (!a || !a.ok) return { ok: false, error: (a && a.error) || "Chrome would not allow the debugger" };
    if (a.fresh) await sleep(500);
  }
  ptrUsed = Date.now();
  const inView = x => x.top >= 0 && x.left >= 0 && x.top + x.height <= innerHeight && x.left + x.width <= innerWidth;
  let r = rectOf(el);
  if (!inView(r)) { try { el.scrollIntoView({ block: "center", inline: "nearest" }); } catch { /* ignore */ } await sleep(400); logStep("scrolled the button into view"); }
  for (let i = 0; i < 8; i++) { const r0 = rectOf(el); await sleep(90); r = rectOf(el); if (Math.abs(r.left - r0.left) + Math.abs(r.top - r0.top) < 1.5) break; } // let it stop moving
  if (r.width < 6 || r.height < 6 || !inView(r)) return { ok: false, error: "the button is not on screen" };
  const g = await glideTo(el, r, hid);
  if (!g.ok) { await ptrMsg({ type: "od.release" }); ptrUsed = 0; return g; }
  let landed = false; const mark = () => { landed = true; }; el.addEventListener("click", mark, { capture: true, once: true });
  const p = await ptrMsg({ type: "od.press", x: g.m.x, y: g.m.y });
  if (!p || !p.ok) { el.removeEventListener("click", mark, true); return { ok: false, error: (p && p.error) || "the press failed" }; }
  await sleep(300); el.removeEventListener("click", mark, true);
  return landed ? { ok: true, how: "human" } : { ok: false, error: hid ? "the click did not land. This tab is hidden, so Chrome may ignore clicks. Bring the window forward" : "the click did not land on the button" };
}
const clickFail = r => "I couldn't click with the human-like pointer (" + r.error + "). I stopped. You can switch the pointer off in the Connect card to use normal clicks.";
// Wait until LinkedIn has really finished starting up (clicks before that are ignored): loaded, its page code running, the top card not moving.
async function pageReady(session, settle) {
  const t0 = performance.now();
  await waitFor(() => document.readyState === "complete", 12000);
  const body = document.body;
  if (body && (body.hasAttribute("data-rehydrated") || document.querySelector('script[src*="aero-v1"]'))) await waitFor(() => body.getAttribute("data-rehydrated") === "true", 7000);
  let last = "", still = 0;
  for (let i = 0; i < 45 && conn.session === session; i++) {
    const c = findCardEl(), r = c ? rectOf(c) : null, n = c ? clickables(c).length : 0, key = r ? [Math.round(r.top), Math.round(r.height), n].join("|") : "";
    if (key && key === last) still += 150; else still = 0;
    last = key; if (still >= 600 && n > 0) break;
    await sleep(150);
  }
  if (settle) await sleep(settle[0] + Math.random() * (settle[1] - settle[0])); // like someone glancing at the profile first
  logStep("page ready after " + Math.round(performance.now() - t0) + " ms (" + document.readyState + ", page code " + ((body && body.getAttribute("data-rehydrated")) || "n/a") + ")");
}
// Click something, check that it did what it should, and if not try again (up to 3 times).
async function stepClick(label, getEl, ok, o = {}) {
  const tries = o.tries || 3;
  for (let i = 1; i <= tries; i++) {
    const done = ok(); if (done) return { ok: true, value: done };
    const el = getEl();
    if (!el) { logStep(label + ": button not found (attempt " + i + ")"); await sleep(700); continue; }
    if (o.openCheck && o.openCheck(el)) { logStep(label + ": looks open already, waiting"); const v = await waitFor(ok, 1500); if (v) return { ok: true, value: v }; continue; } // do not click a toggle that is already open
    logStep(label + ": click attempt " + i);
    const c = await clickEl(el, { variant: i });
    if (!c.ok) { logStep(label + ": click failed: " + c.error); if (/not over|kept landing|did not land|not on screen|did not see/.test(c.error) && i < tries) { await sleep(900); continue; } return { ok: false, error: c.error, click: true }; }
    const v = await waitFor(ok, o.waitMs || 3000);
    if (v) { logStep(label + ": worked on attempt " + i); return { ok: true, value: v }; }
    logStep(label + ": nothing happened after attempt " + i);
  }
  return { ok: false, error: "nothing happened" };
}
const connectCandidates = () => deepAll('button, a, [role="button"], [role="menuitem"], .artdeco-dropdown__item').filter(e => visible(e) && sized(e) && !isDropdownWrapper(e) && isConnectEl(e));
const nearEl = (e, ref) => { const a = e.getBoundingClientRect(), b = ref.getBoundingClientRect(); return Math.abs(a.left - b.left) < 520 && Math.abs(a.top - b.top) < 720; };
const nameOk = e => {
  const l = lab(e);
  const m = l && l.match(/^invite\s+(.+?)\s+to connect\b/i);
  if (m) return dialogIsFor(m[1]);
  return !dialogSeemsWrongPerson(cleanText(e) + " " + l, lead);
};
const think = (a, b) => prefs.humanPointer ? sleep(a + Math.random() * (b - a)) : Promise.resolve(); // a moment to "read" the page before acting
const isConnectEl = el => {
  if (!el) return false;
  const ct = cleanText(el), t = txt(el), l = lab(el);
  if (/^(remove connection|disconnect|cancel|withdraw)/i.test(ct + " " + l)) return false;
  if (/^connect$/i.test(ct) || /^connect$/i.test(t) || /^connect\s+invite\b.*\bto connect\b/i.test(t)) return true;
  if (/^invite .+ to connect\b/i.test(l)) return true;
  const href = (el.tagName === "A" && el.getAttribute && el.getAttribute("href")) || "";
  return !!(href && /\/preload\/custom-invite\//i.test(href) && (!ct || /^connect\b/i.test(ct) || /\binvite\b/i.test(l)));
};
const isPendingEl = el => {
  const ct = cleanText(el), t = txt(el), l = lab(el);
  return /^pending\b/i.test(ct) || /^pending\b/i.test(t) || /^pending\b/i.test(l) || /^withdraw invitation\b/i.test(l);
};
const isMoreEl = el => {
  const ct = cleanText(el), t = txt(el), l = lab(el);
  return /^more(\s+actions)?$/i.test(ct) || /^more(\s+actions)?$/i.test(t) || /^more(\s+actions)?\b/i.test(l);
};
// LinkedIn draws some boxes (like the invite box) inside hidden layers of the page ("shadow DOM"). Look there too.
let rootsCache = { t: 0, list: [] };
function shadowRoots(fresh) {
  if (!fresh && Date.now() - rootsCache.t < 80) return rootsCache.list;
  const list = [];
  const walk = r => r.querySelectorAll("*").forEach(el => { const sr = el.shadowRoot; if (sr && el !== panel) { list.push(sr); walk(sr); } });
  walk(document);
  rootsCache = { t: Date.now(), list };
  return list;
}
const deepAll = (sel, fresh) => { const out = [...document.querySelectorAll(sel)]; shadowRoots(fresh).forEach(r => out.push(...r.querySelectorAll(sel))); return out; };
const menus = () => deepAll('[role="menu"], .artdeco-dropdown__content--is-open, .artdeco-dropdown__content[aria-hidden="false"]').filter(m => visible(m, { allowFade: true }));
const findCardEl = () => { try { return P.findCard(document, slug).card || null; } catch { return null; } };
function pageText() { return String((document.body && document.body.innerText) || "").slice(0, 40000); }
const checkpoint = () => /\/checkpoint\//.test(location.pathname) || /quick security check|security verification|verify (that )?you.?re (a )?human|are you a robot/i.test(pageText());

const DIALOG_SEL = '[role="dialog"], [role="alertdialog"], dialog[open], [aria-modal="true"], .artdeco-modal';
const isPreloadInvitePath = p => /\/preload\/custom-invite\//i.test(String(p || location.pathname || ""));
function dialogSearchRoots() {
  const roots = [document, ...shadowRoots(true)];
  document.querySelectorAll("iframe").forEach(f => {
    try { if (f.contentDocument && f.contentDocument.documentElement) roots.push(f.contentDocument); } catch {}
  });
  return roots;
}
function queryDialogRoots(sel) {
  const out = [];
  dialogSearchRoots().forEach(r => { try { out.push(...r.querySelectorAll(sel)); } catch {} });
  return out;
}
function dialogEls() {
  const fadeOpts = { allowFade: true };
  const els = queryDialogRoots(DIALOG_SEL).filter(d => visible(d, fadeOpts));
  if (els.length) return els;
  // Unfamiliar markup: find the box through its "Add a note" / "Send without a note" button instead.
  const btn = queryDialogRoots('button, a, [role="button"]').find(b => visible(b, fadeOpts) && /^(add (a )?note|send without( a)? note|send invitation|send invite|send now)$/i.test(cleanText(b) || txt(b) || lab(b)))
    || queryDialogRoots("textarea#custom-message, textarea[name='message']").find(t => visible(t, fadeOpts)); // the note step has a note field
  if (btn) {
    let el = btn, best = null;
    const ownerBody = (btn.ownerDocument && btn.ownerDocument.body) || document.body;
    const ownerDocEl = (btn.ownerDocument && btn.ownerDocument.documentElement) || document.documentElement;
    for (let i = 0; i < 10 && el; i++) {
      el = el.parentElement; // never climb out of the layer the button lives in
      if (!el || el === ownerBody || el === ownerDocEl) break;
      const t = txt(el);
      if (t.length > 1500) break;
      if (/invit|connect|note/i.test(t) && clickables(el, fadeOpts).length >= 2) best = el;
    }
    if (best) return [best];
  }
  if (isPreloadInvitePath()) {
    const root = document.querySelector("main") || document.body;
    if (root && clickables(root, fadeOpts).some(b => /^(add (a )?note|send without( a)? note|send invitation|send invite|send now|send)$/i.test(cleanText(b) || txt(b) || lab(b)))) {
      return [root];
    }
  }
  return [];
}
function classifyDialog() {
  const fadeOpts = { allowFade: true };
  const ds = dialogEls(), inv = ds.filter(d => /invit|add (a )?note|send without|connect/i.test(txt(d)));
  const el = (inv.length ? inv : ds).slice(-1)[0]; if (!el) return null;
  const text = txt(el), bs = clickables(el, fadeOpts);
  const byName = rx => bs.find(b => rx.test(cleanText(b)) || rx.test(txt(b)) || rx.test(lab(b)));
  const addNote = byName(/^add (a )?note$/i), sendNoNote = byName(/^send without( a)? note$/i);
  const send = bs.find(b => b !== sendNoNote && (/^(send|send now|send invitation|send invite)$/i.test(cleanText(b)) || /^(send|send now|send invitation|send invite)$/i.test(txt(b)) || /^(send|send now|send invitation|send invite)$/i.test(lab(b))));
  const textarea = [...el.querySelectorAll("textarea, [contenteditable='true']")].find(t => visible(t, fadeOpts)) || null;
  return {
    el, text, addNote, sendNoNote, send, textarea,
    weekly: /(weekly|week).{0,40}(invitation|invite).{0,40}limit|invitation limit|reached the weekly/i.test(text),
    emailReq: !!el.querySelector('input[type="email"]') || /(enter|their) email address|email address (is )?required|to verify (that )?you know/i.test(text),
    noteLimit: /(personali[sz]ed|custom).{0,50}(limit|reached|used up)|monthly limit|no more (personali[sz]ed|custom)/i.test(text) || !!(addNote && (addNote.disabled || addNote.getAttribute("aria-disabled") === "true"))
  };
}
function avoidDialog(el) {
  if (!panel || !el) return;
  restorePanel();
  const d = el.getBoundingClientRect(), p = panel.getBoundingClientRect();
  if (!(p.right > d.left && p.left < d.right && p.bottom > d.top && p.top < d.bottom)) return; // not in the way
  if (16 + p.width + 12 <= d.left) { panel.style.left = "16px"; panel.style.right = "auto"; return; } // room on the left
  const top = Math.round(d.bottom + 12);                                                            // otherwise tuck under the box
  if (innerHeight - top >= 260) { panel.style.top = top + "px"; panel.style.setProperty("--od-top", top + "px"); }
}
function restorePanel() { if (!panel) return; panel.style.right = "16px"; panel.style.left = "auto"; panel.style.top = "72px"; panel.style.setProperty("--od-top", "72px"); }
function highlight(el) {
  document.querySelectorAll("[data-od-hl]").forEach(x => { x.style.outline = ""; x.style.boxShadow = ""; x.removeAttribute("data-od-hl"); });
  el.setAttribute("data-od-hl", "1"); el.style.outline = "3px solid #4251f5"; el.style.outlineOffset = "3px"; el.style.boxShadow = "0 0 0 8px rgba(66,81,245,.28)";
  try { el.scrollIntoView({ block: "nearest" }); } catch { /* ignore */ }
}

const connectTpl = l => { const tpls = (db.templates || []).filter(t => t.kind !== "email"), sg = l.segment || CLASSMAP[l.ecosystem] || "msp"; return tpls.find(t => t.id === sg + "_cr" + (l.area ? "a" : "b")) || tpls.find(t => t.id === sg + "_cra") || tpls.find(t => t.id === "connect") || null; };
const connectFallbackPlainTpl = l => { const tpls = (db.templates || []).filter(t => t.kind !== "email"), sg = (l && (l.segment || CLASSMAP[l.ecosystem])) || "msp"; return tpls.find(t => t.id === sg + "_crb") || tpls.find(t => t.id === "connect") || null; };
const noteText = () => { const el = shadow && shadow.querySelector('[data-a="cnote"]'); return el ? el.value.trim() : ""; };

function paintConn() {
  if (!shadow) return;
  const sb = shadow.querySelector('[data-a="sendNow"]'); if (sb) sb.disabled = !(conn.phase === "ready" && conn.sendEl && conn.sendEl.isConnected);
  const chipEl = shadow.querySelector("[data-stage-chip]"); if (chipEl && lead) chipEl.textContent = lead.stage;
  const cs = shadow.querySelector("[data-cs]"); if (cs) { cs.textContent = conn.msg || ""; cs.className = "cstat " + (conn.kind || ""); }
  const busy = conn.phase === "working";
  shadow.querySelectorAll('[data-a="connNote"], [data-a="connPlain"]').forEach(b => { b.disabled = busy; });
  updateNoteCount();
}
function updateNoteCount() {
  const el = shadow && shadow.querySelector('[data-a="cnote"]'), c = shadow && shadow.querySelector("[data-nc]"); if (!el || !c) return;
  const n = el.value.length; c.textContent = n + " / " + NOTE_MAX; c.style.color = n > NOTE_MAX ? "#be123c" : "";
  const b = shadow.querySelector('[data-a="connNote"]'); if (b && conn.phase !== "working") b.disabled = !el.value.trim() || n > NOTE_MAX;
}

async function connectFlow(withNote, opts = {}) {
  const session = ++conn.session;
  conn = { session, phase: "working", msg: "Looking at the profile…", kind: "", withNote: false, auto: !!opts.auto, inQueue: !!opts.inQueue, sendEl: null, verified: false, sentAt: 0 };
  stepLog.length = 0; stepT0 = performance.now();
  logStep("started (" + (withNote ? "with note" : "no note") + (conn.auto ? ", auto-send" : "") + (conn.inQueue ? ", queue" : "") + ", pointer " + (prefs.humanPointer ? "on" : "off") + ")");
  paintConn();
  const say = (msg, kind, phase) => { if (conn.session !== session) return false; conn.msg = msg; conn.kind = kind || ""; if (phase) conn.phase = phase; paintConn(); return true; };
  const stop = (msg, kind) => { logStep("stopped: " + msg); const r = say(msg, kind || "bad", "stopped"); if (conn.inQueue && (kind || "bad") === "bad" && conn.session === session) haltQueue(msg); return r; }; // in a queue a failure stops the queue, it never skips anyone
  try {
    if (withNote) {
      const n = noteText();
      if (!n) return stop("The connection note is empty. Write it first, or use Connect without note.", "warn");
      if (n.length > NOTE_MAX) return stop("The note is " + n.length + " characters. LinkedIn allows " + NOTE_MAX + ". Shorten it first.", "warn");
    }
    say("Waiting for the page to finish loading…");
    await pageReady(session, conn.inQueue ? [1500, 3500] : null);
    if (conn.session !== session) return;
    say("Looking at the profile…");
    if (checkpoint()) return stop("LinkedIn is showing a security check. Finish it yourself, then try again. I clicked nothing.");
    const card = findCardEl();
    if (!card) return stop("I couldn't find the main profile card, so I clicked nothing. Use Copy what I see.");
    if (clickables(card).some(isPendingEl)) return say("This request is already pending. I clicked nothing.", "warn", "pending");

    // Connect: first in the main card, otherwise inside the More menu (never anywhere else on the page).
    let btn = clickables(card).find(isConnectEl), viaMenu = false;
    if (!btn) {
      viaMenu = true;
      const more0 = clickables(card).find(isMoreEl);
      if (!more0) return stop("There is no Connect button on this profile, and no More menu. I clicked nothing.");
      const snap = new Set(connectCandidates()), before = new Set(menus());
      const moreNow = () => clickables(findCardEl() || card).find(isMoreEl);
      const probe = () => {
        const m = menus().find(x => !before.has(x)); if (m) return { menu: m, connect: clickables(m).find(isConnectEl) || null };
        const mo = moreNow(); const c = mo && connectCandidates().find(e => !snap.has(e) && nearEl(e, mo) && nameOk(e)); // a menu of a kind I don't know: only a NEW Connect next to More, carrying this person's name
        return c ? { connect: c } : null;
      };
      await think(400, 1000);
      const r1 = await stepClick("More", moreNow, probe, { tries: 3, waitMs: 3000, openCheck: el => el.getAttribute("aria-expanded") === "true" });
      if (!r1.ok) return stop(r1.click ? clickFail({ error: r1.error }) : "The More menu didn't open, even after three tries. I clicked nothing else.");
      btn = r1.value.connect;
      if (!btn) { const m2 = moreNow(); if (m2) await clickEl(m2); return stop("There is no Connect option on this profile (I checked the buttons and the More menu). Nothing was sent."); }
    }
    say("Opening the connect box…");
    if (!viaMenu) await think(400, 1000);
    const r2 = await stepClick("Connect", () => (btn && btn.isConnected && visible(btn)) ? btn : (!viaMenu ? clickables(findCardEl() || card).find(isConnectEl) : null), () => classifyDialog(), { tries: 3, waitMs: 5000 });
    if (!r2.ok) return stop(r2.click ? clickFail({ error: r2.error }) : "The connect box didn't appear, even after three tries. Nothing was sent.");
    const dlg = r2.value;
    avoidDialog(dlg.el); conn.verified = dialogIsFor(dlg.text);
    if (dlg.weekly) { await queueStop(); return stop("LinkedIn says you've reached the weekly invitation limit. Stop for now. The queue is stopped.", "warn"); }
    if (dlg.emailReq) {
      if (onQueueLead()) { await queueGoNext("skip", "LinkedIn wants their email address"); return; }
      return stop("LinkedIn wants their email address before it will connect, so I skipped this one. Close the box yourself.", "warn");
    }

    let useNote = withNote, prefix = "";
    if (useNote && dlg.noteLimit) { useNote = false; prefix = "Your personalised-note limit is used up, so I switched to no note. "; }
    else if (useNote && !dlg.addNote && !dlg.textarea) { useNote = false; prefix = "This box has no note option, so I switched to no note. "; }

    if (useNote) {
      let d2 = dlg;
      if (!d2.textarea) {
        await think(500, 1400);
        const r3 = await stepClick("Add a note", () => (classifyDialog() || {}).addNote, () => { const c = classifyDialog(); return c && c.textarea ? c : null; }, { tries: 3, waitMs: 3500 });
        if (!r3.ok && r3.click) return stop(clickFail({ error: r3.error }));
        d2 = r3.ok ? r3.value : null;
        if (d2) avoidDialog(d2.el);
        if (!d2) { const d3 = classifyDialog(); const t = d3 && (d3.sendNoNote || d3.send); if (t) highlight(t); watchSent(session); return say("I couldn't open the note box. Press Send without a note yourself, or close this box.", "warn", "ready"); }
      }
      const note = noteText();
      insert(d2.textarea, note);
      const got = norm1(d2.textarea.value !== undefined ? d2.textarea.value : d2.textarea.innerText);
      if (got !== norm1(note)) { return say("I couldn't fill the note in. Paste it yourself (use Copy on the note), then press Send.", "warn", "ready"); }
      conn.withNote = true;
      if (d2.send) { conn.sendEl = d2.send; highlight(d2.send); }
      watchSent(session);
      say(d2.send ? (conn.auto ? "Note filled in. Sending in a moment…" : "Note filled in. Check it, then press Send yourself, or press Send it for me.") : "Note filled in, but I couldn't find Send in this box. Press it yourself.", d2.send ? "good" : "warn", "ready");
      if (conn.auto && d2.send) return autoSend(session);
      return;
    }
    const target = dlg.sendNoNote || dlg.send;
    if (!target) return stop("I couldn't find a Send button in this box. Use Copy what I see.");
    conn.sendEl = target; highlight(target);
    watchSent(session);
    say(prefix + (conn.auto ? "Ready. Sending in a moment…" : "Ready. Press Send yourself (highlighted, no note), or press Send it for me."), "good", "ready");
    if (conn.auto) return autoSend(session);
    return;
  } catch (e) {
    return stop("Something went wrong (" + (e && e.message ? e.message : "unknown") + "). I stopped. Use Copy what I see.");
  }
}

// ---------- sending (only when you ask for it) ----------
// The extension clicks Send in exactly two cases: you press "Send it for me", or the queue is set to send automatically.
const plainKey = x => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const dialogIsFor = text => { const f = plainKey(lead && lead.firstName).trim(); return !!f && plainKey(text).includes(f); };
const autoMode = () => prefs.queueMode === "autonote" || prefs.queueMode === "autononote";
const queueOn = async () => { const q = await loadQueue(); return !!(q && q.active); };

async function autoSend(session) {
  const ok = async () => conn.session === session && (!conn.inQueue || await queueOn());
  conn.msg = "Auto-send is on. I will click Send in a moment. Press Stop to cancel."; conn.kind = "warn"; paintConn();
  await sleep(1500 + Math.random() * 2500); // a short pause: time to see the box, and a chance to stop it
  if (!prefs.runHidden && document.visibilityState !== "visible") { conn.msg = "Waiting for this window to be on screen before sending…"; conn.kind = "warn"; paintConn(); }
  if (!(await whenVisible(ok)) || !(await ok())) { if (conn.session === session) { conn.phase = "stopped"; conn.msg = "Stopped. Nothing was sent."; conn.kind = "warn"; paintConn(); } return; }
  return doSend(session);
}
async function doSend(session) {
  if (conn.session !== session) return;
  const say = (msg, kind, phase) => { conn.msg = msg; conn.kind = kind || "warn"; if (phase) conn.phase = phase; paintConn(); };
  const target = conn.sendEl;
  if (!target || !target.isConnected || !visible(target)) return say("The Send button isn't there any more. Nothing was sent.", "warn", "stopped");
  const d = classifyDialog();
  if (!d) return say("The box closed. Nothing was sent.", "warn", "stopped");
  if (d.weekly) { await queueStop(); return say("LinkedIn says you've reached the weekly invitation limit. Nothing was sent. The queue is stopped.", "bad", "stopped"); }
  if (!conn.verified && !dialogIsFor(d.text)) return say("I couldn't confirm this box is for " + ((lead && lead.firstName) || "this person") + ", so I did not click Send. Press Send yourself if it looks right.", "warn", "ready");
  conn.phase = "sending"; conn.sentAt = Date.now(); say("Clicking Send…", "good", "sending");
  let r; try { r = await clickEl(target, { allowSend: true }); } catch (e) { r = { ok: false, error: String(e && e.message || e) }; } // <- the only Send click in the whole extension
  if (!r.ok) { if (conn.inQueue) haltQueue("I couldn't click Send (" + r.error + "). Nothing was sent."); return say("I couldn't click Send with the human-like pointer (" + r.error + "). Nothing was sent. Press Send yourself, or switch the pointer off.", "warn", "ready"); }
}

// A different wait each time, picked at random between your two numbers (neighbouring waits are kept visibly different).
function pickDelayMs(q) {
  const lo = Math.max(0, +prefs.delayMin || 0), hi = Math.max(lo, +prefs.delayMax || lo), span = hi - lo;
  const last = q && q.delays && q.delays.length ? q.delays[q.delays.length - 1] : null;
  let d = lo + Math.random() * span;
  for (let i = 0; i < 8 && last !== null && span >= 4 && Math.abs(d - last) < 0.2 * span; i++) d = lo + Math.random() * span;
  return Math.round(d * 1000);
}
function paintWait() { const el = shadow && shadow.querySelector("[data-wait]"); if (el && waitInfo) el.textContent = "Next profile in " + Math.max(0, Math.ceil((waitInfo.until - Date.now()) / 1000)) + " s"; }
async function queueCountdown(ms) {
  waitInfo = { until: Date.now() + ms, go: false };
  refreshStrip();
  while (Date.now() < waitInfo.until && !waitInfo.go) {
    if (!queue || !queue.active) { waitInfo = null; refreshStrip(); return false; } // Stop was pressed
    paintWait(); await sleep(250);
  }
  waitInfo = null; return true;
}

// Watches for the invitation going out, then logs it.
async function watchSent(session) {
  const t0 = Date.now(); let closedAt = 0;
  while (conn.session === session && Date.now() - t0 < 600000) {
    await sleep(400);
    if (!panel || location.pathname !== path) return;
    const cd = classifyDialog(), open = !!cd;
    if (cd) avoidDialog(cd.el); else restorePanel();
    if (cd && cd.weekly) { await queueStop(); conn.phase = "stopped"; conn.msg = "LinkedIn says you've reached the weekly invitation limit. The queue is stopped."; conn.kind = "bad"; paintConn(); return; }
    if (conn.phase === "sending" && checkpoint()) { await queueStop(); conn.phase = "stopped"; conn.msg = "LinkedIn is showing a security check. I stopped the queue. Finish the check yourself."; conn.kind = "bad"; paintConn(); return; }
    if (conn.phase === "sending" && Date.now() - conn.sentAt > SEND_CONFIRM_MS) { conn.phase = "idle"; conn.msg = "I clicked Send but I can't see LinkedIn confirm it. Check the page. Nothing is logged and the queue is stopped on this person."; conn.kind = "warn"; paintConn(); if (conn.inQueue) haltQueue("I clicked Send but couldn't see LinkedIn confirm it. Check the page, then use Mark sent, next if it went through."); return; }
    const toastHit = deepAll('[role="alert"], [role="status"], .artdeco-toast-item, [data-test-artdeco-toast-item]').some(el => /invitation sent|invite sent|your invitation was sent/i.test(txt(el)));
    const card = findCardEl(), pending = !!(card && clickables(card).some(isPendingEl));
    if (toastHit || (pending && !open)) return onSent(session);
    if (!open) { closedAt = closedAt || Date.now(); if (conn.phase !== "sending" && Date.now() - closedAt > 4000) { conn.phase = "idle"; conn.msg = "The box was closed and nothing was sent."; conn.kind = "warn"; paintConn(); return; } } else closedAt = 0;
  }
}
async function onSent(session) {
  if (conn.session !== session) return;
  const ok = await logConnect(conn.withNote);
  conn.phase = "sent"; conn.kind = ok ? "good" : "warn";
  conn.msg = ok ? "Sent. Logged: Connection request sent, follow-up in 3 days." : "Sent, but I couldn't log it. Press Mark as sent.";
  paintConn();
  if (ok) await queueGoNext("sent", "", { delay: conn.auto && conn.inQueue });
}

async function syncLeadStage(stage, detail) {
  if (!lead) return false;
  const id = lead.id;
  const fresh = await load(); if (!fresh) return false;
  db = fresh; lead = db.leads.find(l => l.id === id); if (!lead) return false;
  const prev = lead.stage;
  if (STAGES.indexOf(prev) >= STAGES.indexOf(stage) || LOCKED.includes(prev)) return true;
  const now = new Date().toISOString();
  lead.stage = stage;
  lead.updatedAt = now;
  if (stage === "Connection request sent" && !lead.nextFollowup) lead.nextFollowup = addDaysLocal(3);
  db.activities.unshift({ id: uid(), leadId: id, type: "Stage changed", detail: detail || (prev + " → " + stage), at: now, name: fullName(lead) });
  shownSig = leadSig(lead);
  const ok = await save();
  if (panel) draw();
  return ok;
}

async function logConnect(withNote, opts = {}) {
  if (!lead) return false;
  const id = lead.id, note = opts.note !== undefined ? String(opts.note).trim() : noteText();
  const fresh = await load(); if (!fresh) return false;
  if (opts.expectedCamp !== undefined && dbCamp !== opts.expectedCamp) return false;
  db = fresh; lead = db.leads.find(l => l.id === id); if (!lead) return false;
  if (db.activities.some(a => a.leadId === id && isConnReq(a) && Date.now() - new Date(a.at) < 120000)) return true; // already logged a moment ago
  const now = new Date().toISOString(), f = addDaysLocal(3);
  if (STAGES.indexOf(lead.stage) < STAGES.indexOf("Connection request sent") && !LOCKED.includes(lead.stage)) lead.stage = "Connection request sent";
  lead.nextFollowup = f; lead.updatedAt = now;
  db.activities.unshift({ id: uid(), leadId: id, type: "Message sent", detail: withNote && note ? "Connection request · " + note.slice(0, 115) + (note.length > 115 ? "…" : "") : "Connection request (no note)", at: now, name: fullName(lead) });
  db.activities.unshift({ id: uid(), leadId: id, type: "Follow-up scheduled", detail: "Next follow-up set for " + f, at: now, name: fullName(lead) });
  shownSig = leadSig(lead);
  return save(opts.expectedCamp);
}

// ---------- hidden windows: pause clearly, resume by itself ----------
let paused = false, keepOn = null;
function setPaused(on) {
  if (paused === on) return; paused = on; refreshStrip();
  try { const tag = "⏸ Queue paused · "; if (on) document.title = tag + document.title.replace(tag, ""); else if (document.title.startsWith(tag)) document.title = document.title.slice(tag.length); } catch { /* ignore */ }
}
async function whenVisible(stillOk) {
  if (prefs.runHidden || document.visibilityState === "visible") return true;
  setPaused(true);
  while (document.visibilityState !== "visible" && !prefs.runHidden && await stillOk()) await sleep(500);
  setPaused(false);
  return await stillOk();
}
function syncKeep() { const want = !!(queue && queue.active); if (want === keepOn) return; keepOn = want; ptrMsg({ type: "od.keep", on: want }); }

// ---------- the connect queue (started from the CRM's Today page) ----------
const loadQueue = async () => { try { const r = await chrome.storage.local.get(QKEY); return r[QKEY] || null; } catch { return null; } };
const saveQueue = async q => { try { if (q) await chrome.storage.local.set({ [QKEY]: q }); else await chrome.storage.local.remove(QKEY); } catch { /* ignore */ } };
const onQueueLead = () => !!(lead && queue && queue.active && !queue.backgroundConnect && queue.ids[queue.i] === lead.id);
async function queueStop() { queue = null; await saveQueue(null); }
async function haltQueue(reason) { const q = await loadQueue(); if (!q || !q.active) return; q.active = false; q.halted = reason; queue = q; await saveQueue(q); refreshStrip(); }
async function queueResume() {
  const q = await loadQueue(); if (!q || !q.halted) return;
  delete q.halted; q.active = true; queue = q; await saveQueue(q); refreshStrip();
  const cur = db.leads.find(l => l.id === q.ids[q.i]);
  if (onQueueLead()) { autoDone = lead.id; autoPrepare(); } else if (cur) location.assign(cur.linkedin);
}
async function queueGoNext(kind, reason, opts) {
  const q = await loadQueue(); if (!q || !q.active) return;
  const fresh = await load(); if (fresh) db = fresh;
  const cur = db.leads.find(l => l.id === q.ids[q.i]);
  if (kind === "sent") q.sent = (q.sent || 0) + 1;
  if (kind === "skip") { q.skipped = q.skipped || []; q.skipped.push({ id: q.ids[q.i], reason: reason || "skipped" }); q.notice = "Skipped " + (cur ? fullName(cur) : "this person") + (reason ? ": " + reason : "") + "."; }
  let i = q.i + 1, next = null;
  while (i < q.ids.length) { const l = db.leads.find(x => x.id === q.ids[i]); if (l && l.stage === "New lead" && slugOf(l.linkedin)) { next = l; break; } i++; }
  if (!next) { q.active = false; q.done = true; q.i = q.ids.length; queue = q; await saveQueue(q); draw(); return; }
  q.i = i; queue = q;
  if (opts && opts.delay) { // auto-send: a random wait before the next person
    const ms = pickDelayMs(q); q.delays = (q.delays || []).concat(+(ms / 1000).toFixed(1)).slice(-30); queue = q; await saveQueue(q);
    if (!(await queueCountdown(ms))) return;
  } else await saveQueue(q);
  location.assign(next.linkedin);
}
async function autoPrepare() {
  if (!lead || !onQueueLead()) return;
  if (lead.stage !== "New lead") return queueGoNext("skip", "already handled");
  const card = await waitFor(findCardEl, 9000);
  if (!card || !onQueueLead()) return;
  if (!(await whenVisible(async () => onQueueLead()))) return; // not from a hidden tab, unless you switched "keep going when hidden" on
  if (!onQueueLead()) return;
  connectFlow(prefs.queueMode === "note" || prefs.queueMode === "autonote", { auto: autoMode(), inQueue: true });
}
function queueStrip() {
  const q = queue; if (!q) return "";
  const counters = `Sent today <b>${sentToday()}</b> · this week <b>${sentWeek()}</b> of about 100`;
  if (!q.active && q.halted) return `<div class="qs"><div class="qs-h"><b>Queue stopped</b><span>${q.sent || 0} sent</span></div><div class="qs-c warnline">${esc(q.halted)}</div><div class="qs-c">Nobody was skipped. It stays on this person.</div><div class="row"><button class="btn" data-a="qResume">Try this person again</button><button class="btn" data-a="qDismiss">Dismiss</button></div></div>`;
  if (!q.active) return q.done ? `<div class="qs"><div class="qs-h"><b>Queue finished</b><span>${q.sent || 0} sent · ${(q.skipped || []).length} skipped</span></div><div class="qs-c">${counters}</div><div class="lnks"><button class="lnk" data-a="qDismiss">Dismiss</button></div></div>` : "";
  const cur = db && db.leads.find(l => l.id === q.ids[q.i]), here = onQueueLead();
  const modes = [["ask", "Ask me each time"], ["note", "Prepare with a note"], ["nonote", "Prepare without a note"], ["autonote", "Send automatically, with a note"], ["autononote", "Send automatically, no note"]].map(([v, t]) => `<option value="${v}"${prefs.queueMode === v ? " selected" : ""}>${t}</option>`).join("");
  return `<div class="qs"><div class="qs-h"><b>Queue · ${Math.min(q.i + 1, q.ids.length)} of ${q.ids.length}</b><span>${q.sent || 0} sent</span></div>
<div class="qs-c">${counters}</div>
${here || !cur ? "" : `<div class="qs-c">Waiting on <b>${esc(fullName(cur))}</b></div>`}
${waitInfo ? '<div class="qs-c" data-wait></div>' : ""}
${paused ? '<div class="qs-c warnline" data-paused>Paused: this window isn’t on screen. It carries on by itself when you bring it back.</div>' : ""}
<select data-a="qMode" aria-label="Queue mode">${modes}</select>
${autoMode() ? `<div class="qs-c warnline">Auto-send is on: I click Send for you.</div><div class="qs-c">Wait <input type="number" min="0" max="3600" step="1" data-a="dMin" value="${+prefs.delayMin || 0}" aria-label="Shortest wait in seconds"> to <input type="number" min="0" max="3600" step="1" data-a="dMax" value="${+prefs.delayMax || 0}" aria-label="Longest wait in seconds"> seconds between people. A different time is picked each time.</div>` : ""}
<label class="chk" title="Chrome slows and can freeze hidden tabs, so this is not reliable."><input type="checkbox" data-p="runHidden"${prefs.runHidden ? " checked" : ""}> Keep going when this tab is hidden (best effort)</label>
${prefs.runHidden ? '<div class="qs-c warnline">Best effort: Chrome may slow or block hidden tabs. If clicks stop landing, switch this off and keep the window visible.</div>' : ""}
<div class="row">${waitInfo ? '<button class="btn" data-a="qNow">Go now</button>' : here || !cur ? '<button class="btn" data-a="qSkip">Skip this one</button>' : '<button class="btn" data-a="qGo">Go to ' + esc(cur.firstName || "them") + "</button>"}<button class="btn" data-a="qStop">Stop</button></div></div>`;
}
function refreshStrip() { syncKeep(); if (!shadow) return; shadow.querySelectorAll(".qs").forEach(e => e.remove()); const s2 = queueStrip(); if (s2) shadow.querySelector(".bd").insertAdjacentHTML("afterbegin", s2); }

// ---------- reading the profile ----------
async function readProfile() {
  const token = ++readToken;
  view = "reading"; draw();
  const fresh = await load(); if (fresh) db = fresh;
  let t0 = Date.now(), cardAt = 0, c = null, p = null;
  for (;;) {
    if (token !== readToken) return; // the page changed or a new read started
    if (document.visibilityState !== "visible") { await sleep(500); t0 = Date.now(); continue; }
    c = P.collect(document, slug); p = P.combine(c);
    if (c.cardFound && !cardAt) cardAt = Date.now();
    const realCompany = p.company && p.companySource !== "headline";
    if (p.name && realCompany) break;
    if (p.name && cardAt && Date.now() - cardAt >= 2500) break; // the card is there, the company may simply not exist
    if (Date.now() - t0 >= 8000) break;
    await sleep(500);
  }
  collected = c; prof = p;
  buildForm(p);
  view = "new"; draw();
  if (!p.name) toast("Couldn't read the name. Type it in, or paste the profile text.");
}

function stageFor(p) { return p && p.status === "pending" ? "Connection request sent" : (p && p.degree === "1st" ? "Connected" : "New lead"); }

function buildForm(p) {
  const src = {};
  if (p.sources && p.sources.name) src.name = p.sources.name;
  if (p.companySource) src.company = p.companySource;
  if (p.country) src.country = p.countryGuess ? "guess" : (p.sources && p.sources.country) || "top card";
  form = { name: p.name || "", company: p.company || "", role: p.role || "", country: p.country || "", list: prefs.lastList || "", eco: "", src, orig: {}, edited: {} };
  applyDerived(true);
  ["name", "company", "role", "country"].forEach(k => form.orig[k] = form[k]);
}

// Work out company match, classification and country from the CRM (or a keyword guess).
function applyDerived(first) {
  const rec = P.matchCompany(db.companies, form.company);
  form.rec = rec;
  if (!form.edited.eco) {
    if (rec && rec.ecosystem) { form.eco = rec.ecosystem; form.src.eco = "crm"; }
    else { const g = P.guessClass(((prof && prof.headline) || "") + " " + form.company); form.eco = g.eco; form.src.eco = g.eco ? "guess" : ""; }
  }
  if (!form.country && rec && rec.country && !form.edited.country) { form.country = P.canonCountry(rec.country) || rec.country; form.src.country = "crm"; }
  form.dup = P.findDuplicate(db.leads, form.name, form.company, slug);
}

async function addLead() {
  if (!form || !form.name.trim()) return toast("Type a name first.");
  const fresh = await load(); if (!fresh) return toast("Couldn't reach your data. Click the Outreach Desk icon once, then try again.");
  db = fresh;
  const exists = db.leads.find(l => slugOf(l.linkedin) === slug);
  if (exists) { lead = exists; view = "lead"; shownSig = leadSig(lead); draw(); return toast("This person is already saved."); }
  readForm();
  const nm = P.splitName(form.name), now = new Date().toISOString();
  const rec = P.matchCompany(db.companies, form.company);
  const region = P.canonCountry(form.country) || form.country.trim();
  const info = P.countryInfo(region);
  const eco = form.eco || "";
  const seg = (rec && rec.segment && rec.ecosystem === eco && rec.segment) || P.CLASS_SEQ[eco] || (rec && rec.segment) || "";
  const stage = stageFor(prof);
  const l = {
    id: uid(), firstName: nm.first, lastName: nm.last, company: rec ? rec.name : form.company.trim(), role: form.role.trim(),
    linkedin: "https://www.linkedin.com/in/" + rawSlug + "/", email: "", region, source: "LinkedIn", stage, nextFollowup: "",
    trigger: "", area: "", segment: seg, ecosystem: eco, tags: form.list.trim(), market: info ? info.dem : "",
    notes: prof && prof.headline ? "LinkedIn headline: " + prof.headline : "", createdAt: now, updatedAt: now
  };
  db.leads.unshift(l);
  db.activities.unshift({ id: uid(), leadId: l.id, type: "Prospect added", detail: `${l.company || "Prospect"} added from a LinkedIn profile${stage !== "New lead" ? " · " + stage : ""}`, at: now, name: fullName(l) });
  const ok = await save();
  if (!ok) return toast("Couldn't save. Reload this page and try again.");
  if (form.list.trim()) { prefs.lastList = form.list.trim(); await savePrefs(); }
  lead = l; view = "lead"; draftDirty = false; shownSig = leadSig(l);
  draw(); toast("Added. Your draft is ready below.");
}

function readForm() {
  shadow.querySelectorAll("[data-f]").forEach(el => { form[el.dataset.f] = el.value; });
}

function pathOf(el) {
  const out = []; let n = el;
  for (let i = 0; i < 9 && n; i++) {
    const role = n.getAttribute && n.getAttribute("role") ? "[role=" + n.getAttribute("role") + "]" : "", am = n.getAttribute && n.getAttribute("aria-modal") ? "[aria-modal]" : "";
    out.push((n.tagName ? n.tagName.toLowerCase() : "#root") + (n.id ? "#" + n.id : "") + role + am);
    const next = n.parentElement; if (next) { n = next; continue; }
    const rt = n.getRootNode && n.getRootNode(); if (rt && rt.host) { out.push("(inside hidden layer of)"); n = rt.host; } else n = null;
  }
  return out.join(" < ");
}
function dialogReport() {
  const cut = (x, n) => { x = String(x || ""); return x.length > n ? x.slice(0, n - 1) + "…" : x; };
  const d = classifyDialog(), m = menus();
  const parts = [];
  if (d) parts.push("Open box: \"" + cut(d.text, 110) + "\" · buttons: " + (clickables(d.el).map(b => txt(b) || lab(b)).filter(Boolean).slice(0, 10).join(" | ") || "none") + " · note field: " + (d.textarea ? "yes" : "no") + " · email field: " + (d.emailReq ? "yes" : "no") + " · weekly limit text: " + (d.weekly ? "yes" : "no") + " · note limit text: " + (d.noteLimit ? "yes" : "no"));
  else parts.push("Open box: none");
  const lightN = [...document.querySelectorAll(DIALOG_SEL)].filter(visible).length, deepN = deepAll(DIALOG_SEL).filter(visible).length;
  parts.push("Hidden layers on the page: " + shadowRoots().length + " · interop-outlet: " + (document.getElementById("interop-outlet") ? "yes" : "no") + " · boxes by markup: normal " + lightN + ", incl. hidden layers " + deepN);
  const probe = deepAll('button, a, [role="button"]').find(b => visible(b) && /^(add a note|send without a note|send invitation|send now)$/i.test(txt(b) || lab(b)));
  if (probe) parts.push("Where 'Add a note' / 'Send without a note' lives: " + pathOf(probe));
  parts.push("Menu open: " + (m.length ? "yes (" + clickables(m[m.length - 1]).map(b => txt(b) || lab(b)).filter(Boolean).slice(0, 8).join(" | ") + ")" : "no") + " · security check text: " + (checkpoint() ? "yes" : "no"));
  if (stepLog.length) { parts.push("Steps of the last attempt:"); stepLog.slice(-30).forEach(x => parts.push("  +" + ((x.t - stepT0) / 1000).toFixed(1) + "s " + x.m)); }
  return parts.join("\n");
}
async function showDiag() {
  const c = P.collect(document, slug), p = P.combine(c);
  collected = c; if (!prof || !prof.pasted) prof = p;
  const text = P.report(c, p, { at: new Date().toISOString().slice(0, 16).replace("T", " "), visible: document.visibilityState === "visible", dialog: dialogReport() });
  const ok = await copyText(text);
  toast(ok ? "Copied what I see. Paste it into the chat." : "Couldn't copy. Allow clipboard access and try again.");
}

function retag(q) { // text that was pasted is not "the top card"
  Object.keys(q.sources || {}).forEach(k => { if (q.sources[k] === "top card") q.sources[k] = "pasted text"; });
  if (q.companySource === "top card text") q.companySource = "pasted text";
  return q;
}
function readPasted() {
  const ta = shadow.querySelector('[data-a="pasteText"]'), text = ta ? ta.value.trim() : "";
  if (!text) return toast("Paste the top of the profile first.");
  if (form) readForm();
  const q = retag(P.fromText(text));
  if (!q.name && !q.company && !q.country) return toast("Couldn't find a name in that text. Copy from the name down to the buttons.");
  const m = prof ? { ...prof } : { ...q };
  if (prof) {
    ["name", "firstName", "lastName", "company", "companySource", "country", "role", "headline", "degree", "location"].forEach(k => { if (q[k]) m[k] = q[k]; });
    if (q.status === "pending") m.status = "pending";
    m.sources = { ...(prof.sources || {}), ...(q.sources || {}) }; m.countryGuess = q.country ? q.countryGuess : prof.countryGuess;
  }
  m.pasted = true; prof = m;
  const keepList = form ? form.list : prefs.lastList;
  buildForm(m); form.list = keepList || ""; showPaste = false; view = "new"; draw();
  toast("Read the pasted text. Check the fields below.");
}

// ---------- drawing ----------
const STYLE = `
:host{all:initial}
*{box-sizing:border-box}
.card{width:360px;max-height:calc(100vh - var(--od-top,72px) - 24px);display:flex;flex-direction:column;background:#fff;color:#0f172a;border:1px solid #e3e7f1;border-radius:16px;box-shadow:0 1px 2px rgba(15,23,42,.06),0 18px 40px -16px rgba(15,23,42,.34);font:13px/1.45 "Segoe UI Variable Text","Segoe UI",system-ui,-apple-system,sans-serif;overflow:hidden}
.hd{display:flex;align-items:center;gap:9px;padding:9px 8px 9px 12px;border-bottom:1px solid #eef0f6}
.mark{width:24px;height:24px;border-radius:7px;background:linear-gradient(135deg,#4251f5,#7c5cf6);color:#fff;display:grid;place-items:center;font:700 13px system-ui}
.hd b{flex:1;font-size:13px;font-weight:600;letter-spacing:-.01em}
.campname{max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11.5px;font-weight:600;color:#3744d4;background:#eceeff;border-radius:999px;padding:2px 9px}.campname:empty{display:none}
.ib{width:28px;height:28px;border:0;border-radius:8px;background:transparent;color:#64748b;font:inherit;font-size:16px;cursor:pointer}
.ib:hover{background:#f1f3fa;color:#0f172a}
.bd{padding:14px;display:grid;gap:12px;overflow:auto;align-content:start}
.card.min .bd,.card.min .ts{display:none}.card.min .hd{border-bottom:0}
.id{display:flex;gap:11px;align-items:flex-start}
.av{flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font-size:13px;font-weight:600}
.id>div{min-width:0}.id b{display:block;font-size:15px;font-weight:600;letter-spacing:-.015em;overflow-wrap:anywhere}
.id .sub{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;color:#64748b;font-size:12.5px}
.chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}
.chip{display:inline-flex;align-items:center;gap:6px;height:22px;padding:0 9px;border-radius:999px;background:#f1f3fa;color:#334155;font-size:11.5px;font-weight:500;white-space:nowrap}
.chip.ok{background:#e8f7ee;color:#15803d}.chip.wait{background:#fef3c7;color:#92400e}.chip.pri{background:#eceeff;color:#3744d4}
.cc{font-style:normal;font-size:10px;font-weight:700;letter-spacing:.04em;background:#fff;border-radius:4px;padding:0 4px;line-height:15px;color:#475569}
.f{display:grid;gap:4px}
label{font-size:12px;font-weight:500;color:#475569}
input[type=text],input:not([type]),input[type=date],select,textarea{width:100%;border:1px solid #dfe4f0;border-radius:10px;padding:0 11px;height:36px;font:inherit;color:#0f172a;background:#fff;outline:none}
textarea{height:auto;min-height:150px;padding:9px 11px;resize:vertical;line-height:1.55}
input:focus-visible,select:focus-visible,textarea:focus-visible{border-color:#4251f5;box-shadow:0 0 0 3px rgba(66,81,245,.16)}
.two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.h{font-size:11.5px;color:#7a8799;min-height:0}.h:empty{display:none}.h.guess{color:#b45309}.h.miss{color:#be123c}
.warn{padding:9px 11px;border-radius:10px;background:#fffbeb;border:1px solid #fde68a;color:#92400e;font-size:12px}.warn:empty{display:none}
.note{padding:9px 11px;border-radius:10px;background:#f6f7fb;color:#475569;font-size:12px}
button{font:inherit}
.btn{height:38px;border-radius:10px;border:1px solid #dfe4f0;background:#fff;color:#1e293b;font-weight:600;font-size:13px;cursor:pointer;padding:0 14px}
.btn:hover{background:#f8f9fd;border-color:#cdd3e6}
.btn.primary{background:#4251f5;border-color:#4251f5;color:#fff;box-shadow:0 1px 2px rgba(66,81,245,.4),inset 0 1px 0 rgba(255,255,255,.2)}.btn.primary:hover{background:#3644e6}
.btn:disabled{opacity:.45;cursor:not-allowed}
.btn:focus-visible,.lnk:focus-visible,.ib:focus-visible{outline:2px solid #4251f5;outline-offset:2px}
.row{display:grid;grid-template-columns:1fr auto;gap:8px}
.lnks{display:flex;gap:14px;flex-wrap:wrap}
.lnk{border:0;background:none;padding:2px 0;color:#3744d4;font-weight:600;font-size:12.5px;cursor:pointer}.lnk:hover{text-decoration:underline}
.chk{display:flex;gap:8px;align-items:center;font-size:12px;color:#64748b;font-weight:400}.chk input{width:15px;height:15px;margin:0}
.meta{display:flex;justify-content:space-between;gap:8px;color:#7a8799;font-size:11.5px}
.msg{margin:0;color:#475569}
.rd{display:flex;gap:10px;align-items:center;color:#475569}.sp{width:16px;height:16px;border:2px solid #dfe3f5;border-top-color:#4251f5;border-radius:50%;animation:sp .8s linear infinite;flex:none}
@keyframes sp{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){.sp{animation:none}}
.small{font-size:11.5px;color:#7a8799;margin:0}
.ts{display:none;padding:9px 14px;background:#0f172a;color:#fff;font-size:12px}.ts.show{display:block}
.cbox{border:1px solid #e3e7f1;border-radius:12px;padding:12px;display:grid;gap:8px;background:#fbfcff}
.ctitle{font-weight:600;font-size:13px}
textarea[data-a="cnote"]{min-height:100px}
.cbox .btn{padding:0 6px;font-size:12.5px;white-space:nowrap}
.btn.warnbtn{border-color:#f0cf9a;background:#fff8ec;color:#8a4b08}.btn.warnbtn:hover{background:#fff1d9}.btn.warnbtn:disabled{background:#fff;border-color:#dfe4f0;color:#94a3b8}
.qs input[type=number]{width:60px;height:28px;border:1px solid #dfe4f0;border-radius:8px;padding:0 6px;font:inherit;margin:0 2px}
.warnline{color:#92400e}
.meta span:first-child{white-space:nowrap}.meta span:last-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.row2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.cstat{font-size:12px;border-radius:8px;padding:8px 10px;background:#f6f7fb;color:#475569}.cstat:empty{display:none}
.cstat.good{background:#e8f7ee;color:#15803d}.cstat.warn{background:#fffbeb;color:#92400e}.cstat.bad{background:#fff1f2;color:#be123c}
.qs{border:1px solid #d9defa;background:#f4f5ff;border-radius:12px;padding:10px 12px;display:grid;gap:8px}
.qs-h{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.qs-h b{font-size:13px}.qs-h span,.qs-c{font-size:12px;color:#5b6477}.qs-c b{color:#0f172a}
.qs select{height:32px;font-size:12px}
.qs .btn{height:32px;font-size:12px}
`;

function build() {
  panel = document.createElement("div");
  panel.id = "outreach-desk-panel";
  panel.style.cssText = "position:fixed;top:72px;right:16px;z-index:2147483000";
  shadow = panel.attachShadow({ mode: "open" });
  shadow.innerHTML = `<style>${STYLE}</style><div class="card"><div class="hd"><span class="mark">O</span><b>Outreach Desk</b><span class="campname" data-camp></span><button class="ib" data-a="min" title="Minimise" aria-label="Minimise panel">–</button></div><div class="bd"></div><div class="ts" role="status"></div></div>`;
  shadow.addEventListener("click", onClick);
  shadow.addEventListener("input", onInput);
  shadow.addEventListener("change", onChange);
  shadow.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches && e.target.matches('input[data-f]')) { e.preventDefault(); if (form && form.name.trim()) addLead(); } });
  ["keydown", "keyup", "keypress"].forEach(t => panel.addEventListener(t, e => e.stopPropagation())); // keep LinkedIn's own shortcuts out of our fields
  document.documentElement.appendChild(panel);
}
function removePanel() { readToken++; if (panel) { panel.remove(); panel = null; shadow = null; } }

const chipCountry = c => { if (!c) return ""; const i = P.countryInfo(c); return `<span class="chip">${i ? `<i class="cc">${esc(i.code)}</i>` : ""}${esc(c)}</span>`; };
const chipsFor = (country, degree, status) => `<div class="chips">${chipCountry(country)}${degree ? `<span class="chip">${esc(degree)} degree</span>` : ""}${status === "pending" ? '<span class="chip wait">Request pending</span>' : status === "connected" ? '<span class="chip ok">Connected</span>' : ""}</div>`;
const avatar = name => `<span class="av" style="background:hsl(${hue(name)} 60% 92%);color:hsl(${hue(name)} 45% 30%)">${esc(initials(name))}</span>`;
const SRC_TEXT = { "page title": "Read from the page title", "top card": "Read from the top card", "h1": "Read from the page heading", "pasted text": "Read from the text you pasted", "company link": "From the company link on the profile", "current company label": "From the 'Current company' label", "top card text": "From the top card text", "headline": "Guess from the headline. Check it.", "crm": "From your company record", "guess": "Guess. Check it." };

function hintFor(k) {
  const v = (form[k] || "").trim();
  if (!v) return `<div class="h miss" data-h="${k}">Couldn't read this, type it in.</div>`;
  if (form.edited[k]) return `<div class="h" data-h="${k}"></div>`;
  const s = form.src[k];
  let t = SRC_TEXT[s] || "";
  const guess = s === "headline" || s === "guess";
  if (k === "company" && form.rec) t += (t ? " · " : "") + `Matches your company “${form.rec.name}”`;
  if (k === "role") t = "";
  return `<div class="h${guess ? " guess" : ""}" data-h="${k}">${esc(t)}</div>`;
}
function ecoHint() {
  if (!form.eco) return `<div class="h" data-h="eco">Not set. Pick one if you know it.</div>`;
  if (form.edited.eco) return `<div class="h" data-h="eco"></div>`;
  if (form.src.eco === "crm") return `<div class="h" data-h="eco">From your company “${esc(form.rec ? form.rec.name : "")}”</div>`;
  return `<div class="h guess" data-h="eco">Guess from the headline. Check it.</div>`;
}
const dupHtml = () => form.dup ? `Already saved: <b>${esc(fullName(form.dup))}${form.dup.company ? " · " + esc(form.dup.company) : ""}</b> with a different LinkedIn link. Adding this creates a second entry.` : "";

const pasteBox = () => `<div class="f"${showPaste ? "" : " hidden"} data-paste><label>Paste the top of the profile</label><textarea data-a="pasteText" style="min-height:96px" placeholder="Select from the name down to the buttons, copy, and paste here."></textarea><button class="btn" data-a="readPaste">Read pasted text</button></div>`;
const toolLinks = () => `<div class="lnks"><button class="lnk" data-a="paste">${showPaste ? "Hide paste box" : "Paste profile text"}</button><button class="lnk" data-a="diag">Copy what I see</button></div>`;

function draw() {
  if (!panel) build();
  drawView();
  paintCamp(); syncKeep();
  { const o = othersHtml(); if (o) shadow.querySelector(".bd").insertAdjacentHTML("afterbegin", o); }
  const strip = queueStrip(); if (strip) shadow.querySelector(".bd").insertAdjacentHTML("afterbegin", strip);
}
function drawView() {
  const bd = shadow.querySelector(".bd");
  shadow.querySelector(".card").classList.toggle("min", !!prefs.min);
  if (!P) { bd.innerHTML = '<p class="msg">The profile reader did not load. Reload the extension on chrome://extensions, then refresh this page.</p>'; return; }
  if (!alive()) { bd.innerHTML = '<p class="msg">Outreach Desk was updated. Refresh this page to keep going.</p>'; return; }
  if (!db) { bd.innerHTML = '<p class="msg">Click the Outreach Desk icon in the toolbar once to set up your data and templates.</p>'; return; }
  if (view === "lead" && lead) return drawLead(bd);
  if (view === "reading") { bd.innerHTML = `<div class="rd"><span class="sp"></span><span>Reading the top card…</span></div><p class="small">LinkedIn loads in pieces, so this can take a few seconds.</p>`; return; }
  if (view === "new" && form) return drawForm(bd);
  bd.innerHTML = `<div class="id">${avatar("")}<div><b>New profile</b><span class="sub">Not in Outreach Desk yet</span></div></div>
<button class="btn primary" data-a="read">Read this profile</button>${toolLinks()}${pasteBox()}
<label class="chk"><input type="checkbox" data-p="autoRead"${prefs.autoRead ? " checked" : ""}> Read profiles as soon as I open them</label>`;
}

function drawForm(bd) {
  const eco = P.CLASS_NAMES.map(n => `<option${n === form.eco ? " selected" : ""}>${esc(n)}</option>`).join("");
  const stage = stageFor(prof);
  const notes = (prof && prof.notes || []).map(n => `<div class="note">${esc(n)}</div>`).join("");
  bd.innerHTML = `<div class="id">${avatar(form.name)}<div><b data-live="name">${esc(form.name || "No name yet")}</b><span class="sub">${esc((prof && prof.headline) || "No headline found")}</span>${chipsFor(form.country, prof && prof.degree, prof && prof.status)}</div></div>
<div class="warn" data-w>${dupHtml()}</div>${notes}
<div class="f"><label for="od-name">Name</label><input id="od-name" data-f="name" value="${esc(form.name)}" autocomplete="off">${hintFor("name")}</div>
<div class="f"><label for="od-co">Company</label><input id="od-co" data-f="company" value="${esc(form.company)}" autocomplete="off">${hintFor("company")}</div>
<div class="f"><label for="od-role">Job title</label><input id="od-role" data-f="role" value="${esc(form.role)}" autocomplete="off">${hintFor("role")}</div>
<div class="two"><div class="f"><label for="od-ctry">Country</label><input id="od-ctry" data-f="country" list="od-countries" value="${esc(form.country)}" autocomplete="off">${hintFor("country")}</div>
<div class="f"><label for="od-list">List</label><input id="od-list" data-f="list" value="${esc(form.list)}" placeholder="e.g. AU MSPs" autocomplete="off"></div></div>
<datalist id="od-countries">${P.countryNames().map(n => `<option value="${esc(n)}">`).join("")}</datalist>
<div class="f"><label for="od-eco">Type of company</label><select id="od-eco" data-f="eco"><option value="">Not set</option>${eco}</select>${ecoHint()}</div>
<button class="btn primary" data-a="addDraft"${form.name.trim() ? "" : " disabled"}>Add and draft</button>
<p class="small" data-stage>${form.name.trim() ? `Saved as: ${esc(stage)}` : "Add needs a name. Type it in above."}</p>
${toolLinks()}${pasteBox()}
<label class="chk"><input type="checkbox" data-p="autoRead"${prefs.autoRead ? " checked" : ""}> Read profiles as soon as I open them</label>`;
}

function connectCardHtml() {
  const t = connectTpl(lead), note = t ? fill(t.body, lead) : "";
  return `<div class="cbox"><div class="ctitle">Connect on LinkedIn</div>
<label for="od-note">Connection note</label><textarea id="od-note" data-a="cnote" aria-label="Connection note">${esc(note)}</textarea>
<div class="meta"><span data-nc></span><span>${esc(t ? t.name : "No connection template found")}</span></div>
<div class="row2"><button class="btn primary" data-a="connNote">Connect with note</button><button class="btn" data-a="connPlain">Connect without note</button></div>
<div class="cstat ${esc(conn.kind)}" data-cs>${esc(conn.msg)}</div>
<button class="btn warnbtn" data-a="sendNow" disabled>Send it for me</button>
<div class="lnks"><button class="lnk" data-a="markSent">Mark as sent</button>${onQueueLead() ? '<button class="lnk" data-a="markNext">Mark sent, next</button>' : ""}<button class="lnk" data-a="diag">Copy what I see</button></div>
<label class="chk" title="Uses Chrome's debugger to move and click like a real mouse. Chrome shows a yellow bar while it works."><input type="checkbox" data-p="humanPtr"${prefs.humanPointer ? " checked" : ""}> Human-like pointer <span style="color:#7a8799">(Chrome shows a yellow bar)</span></label></div>`;
}
function drawLead(bd) {
  const tpls = (db.templates || []).filter(t => t.kind !== "email");
  const pick = pickTpl(lead, tpls);
  const week = (db.activities || []).filter(a => a.type === "Message sent" && Date.now() - new Date(a.at) < 6048e5).length;
  const cls = lead.ecosystem ? `<span class="chip pri">${esc(lead.ecosystem)}</span>` : "";
  bd.innerHTML = `<div class="id">${avatar(fullName(lead))}<div><b>${esc(fullName(lead))}</b><span class="sub">${esc([lead.role, lead.company].filter(Boolean).join(" · ") || "Role not added")}</span><div class="chips"><span class="chip ok" data-stage-chip>${esc(lead.stage)}</span>${cls}${chipCountry(lead.region)}</div></div></div>
${connectCardHtml()}
<div class="f"><label for="od-tpl">Message</label><select id="od-tpl" data-a="tpl">${optionsHtml(tpls, pick)}</select></div>
<textarea data-a="draft" aria-label="Message draft">${esc(pick ? fill(pick.body, lead) : "")}</textarea>
<div class="meta"><span data-c></span><span>${week} logged in the last 7 days</span></div>
<div class="f"><label for="od-fu">Next follow-up</label><input id="od-fu" type="date" data-a="fu" value="${esc(lead.nextFollowup || "")}"></div>
<div class="row"><button class="btn primary" data-a="fill">Fill message box</button><button class="btn" data-a="copy">Copy</button></div>
<button class="btn" data-a="sent">Log as sent</button>
<p class="small">I only click Send when you press “Send it for me”, or when the queue is set to send automatically.</p>`;
  updateCount(); paintConn();
}
const draftEl = () => shadow && shadow.querySelector("textarea[data-a='draft']");
function updateCount() {
  const ta = draftEl(), c = shadow && shadow.querySelector("[data-c]"); if (!ta || !c) return;
  const t = (db.templates || []).find(x => x.id === (shadow.querySelector('[data-a="tpl"]') || {}).value) || {};
  c.textContent = ta.value.length + (t.limit ? " / " + t.limit : "") + " characters";
}

// ---------- events ----------
async function onClick(e) {
  const b = e.target.closest && e.target.closest("[data-a]"); if (!b || b.tagName === "TEXTAREA" || b.tagName === "SELECT" || b.tagName === "INPUT") return;
  const a = b.dataset.a;
  if (a === "min") { prefs.min = !prefs.min; await savePrefs(); return draw(); }
  if (a === "read") return readProfile();
  if (a === "paste") { if (form) readForm(); showPaste = !showPaste; return draw(); }
  if (a === "readPaste") return readPasted();
  if (a === "diag") return showDiag();
  if (a === "addDraft") { if (form) readForm(); return addLead(); }
  if (a === "fill") return fillBox();
  if (a === "copy") { const ok = await copyText(draftEl().value); return toast(ok ? "Copied." : "Couldn't copy. Select the text and copy it."); }
  if (a === "sent") return logSent();
  if (a === "sendNow") return doSend(conn.session);
  if (a === "qResume") return queueResume();
  if (a === "qNow") { if (waitInfo) waitInfo.go = true; return; }
  if (a === "connNote") return connectFlow(true);
  if (a === "connPlain") return connectFlow(false);
  if (a === "markSent") { const ok = await logConnect(!!conn.withNote); conn.kind = ok ? "good" : "warn"; conn.phase = ok ? "sent" : conn.phase; conn.msg = ok ? "Logged: Connection request sent, follow-up in 3 days." : "Couldn't log it. Reload this page and try again."; return paintConn(); }
  if (a === "markNext") { const ok = await logConnect(!!conn.withNote); if (!ok) { conn.kind = "warn"; conn.msg = "Couldn't log it. Reload this page and try again."; return paintConn(); } return queueGoNext("sent"); }
  if (a === "qSkip") return queueGoNext("skip");
  if (a === "qStop") { await queueStop(); return draw(); }
  if (a === "qDismiss") { await queueStop(); return draw(); }
  if (a === "qGo") { const cur = queue && db.leads.find(l => l.id === queue.ids[queue.i]); if (cur) location.assign(cur.linkedin); return; }
}
function onInput(e) {
  const el = e.target;
  if (el.dataset && el.dataset.f && form) {
    const k = el.dataset.f; form[k] = el.value; form.edited[k] = form.orig[k] !== undefined ? el.value !== form.orig[k] : true;
    if (k === "name") {
      const add = shadow.querySelector('[data-a="addDraft"]'), st = shadow.querySelector("[data-stage]"), nm = shadow.querySelector('[data-live="name"]');
      if (add) add.disabled = !el.value.trim();
      if (st) st.textContent = el.value.trim() ? "Saved as: " + stageFor(prof) : "Add needs a name. Type it in above.";
      if (nm) nm.textContent = el.value.trim() || "No name yet";
      refreshDerived();
    }
  }
  if (el.matches && el.matches("textarea[data-a='draft']")) { draftDirty = true; updateCount(); }
  if (el.matches && el.matches("textarea[data-a='cnote']")) updateNoteCount();
}
async function onChange(e) {
  const el = e.target;
  if (el.dataset && el.dataset.p === "runHidden") { prefs.runHidden = el.checked; await savePrefs(); refreshStrip(); return toast(el.checked ? "I will keep going even when this tab is hidden. This is best effort." : "I will pause whenever this window isn't on screen."); }
  if (el.dataset && el.dataset.p === "humanPtr") {
    prefs.humanPointer = el.checked; await savePrefs();
    if (!el.checked) return toast("Human-like pointer is off. I will use normal clicks.");
    const r = await ptrMsg({ type: "od.ping" });
    return toast(r && r.ok ? "Human-like pointer is on. Chrome will show a yellow bar while it clicks." : "Chrome has not allowed the debugger permission yet. Reload the extension at chrome://extensions and approve it.", 9000);
  }
  if (el.dataset && el.dataset.p === "autoRead") { prefs.autoRead = el.checked; await savePrefs(); return toast(el.checked ? "I will read each new profile when you open it." : "I will only read when you click Read this profile."); }
  if (el.dataset && el.dataset.f === "company" && form) { applyDerived(false); refreshDerived(true); }
  if (el.dataset && el.dataset.a === "qMode") {
    const v = el.value, goingAuto = (v === "autonote" || v === "autononote") && !autoMode();
    if (goingAuto && !confirm("Auto-send means I click Send on LinkedIn for you, one person after another, with a random wait between them.\n\nLinkedIn can restrict accounts that use tools like this, and this account is shared. Turn it on?")) { el.value = prefs.queueMode; return; }
    prefs.queueMode = v; await savePrefs(); refreshStrip();
    return toast(v === "ask" ? "I will wait for you to press Connect." : (v === "note" || v === "nonote") ? "I will prepare each profile for you. You still press Send." : "Auto-send is on. I will click Send for you, with a random wait between people.");
  }
  if (el.dataset && (el.dataset.a === "dMin" || el.dataset.a === "dMax")) {
    const num = sel => Math.max(0, Math.min(3600, Math.round(+shadow.querySelector(sel).value || 0)));
    let lo = num('[data-a="dMin"]'), hi = num('[data-a="dMax"]');
    if (hi < lo) { if (el.dataset.a === "dMin") hi = lo; else lo = hi; }
    prefs.delayMin = lo; prefs.delayMax = hi; await savePrefs(); refreshStrip();
    return toast("Waits are picked at random between " + lo + " and " + hi + " seconds.");
  }
  if (el.dataset && el.dataset.f === "eco" && form) { form.edited.eco = true; refreshDerived(); }
  if (el.dataset && el.dataset.a === "tpl") { const t = (db.templates || []).find(x => x.id === el.value); if (t) { draftEl().value = fill(t.body, lead); draftDirty = false; updateCount(); } }
}
// Update only the hint lines, the warning and the type select, so what you are typing is not disturbed.
function refreshDerived(full) {
  if (!form || !shadow) return;
  form.dup = P.findDuplicate(db.leads, form.name, form.company, slug);
  const w = shadow.querySelector("[data-w]"); if (w) w.innerHTML = dupHtml();
  if (!full) return;
  const set = (k, html) => { const old = shadow.querySelector(`[data-h="${k}"]`); if (old) old.outerHTML = html; };
  set("company", hintFor("company"));
  set("eco", ecoHint());
  const sel = shadow.querySelector('[data-f="eco"]'); if (sel) sel.value = form.eco || "";
  const ct = shadow.querySelector('[data-f="country"]'); if (ct && ct.value !== form.country) { ct.value = form.country; set("country", hintFor("country")); }
}

// ---------- background Connect executor (isolated from foreground panel flow) ----------
let bgExecLastKey = "";
const diagLabels = els => els.slice(0, 12).map(e => cleanText(e) || lab(e) || txt(e)).filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(" | ");
function findBgMainProfileActions() {
  const card = findCardEl();
  const main = document.querySelector("main") || document.body;
  const scope = card || main;
  const isNoise = el => {
    if (!el || !el.closest) return false;
    if (el.closest("aside, .pv-browsemap-section, [data-view-name*='browsemap'], [data-view-name*='similar'], .pv-profile-pymk, [data-view-name*='pymk'], [aria-hidden='true']")) return true;
    const sticky = el.closest(".pv-profile-sticky-header-v2, .pvs-sticky-header-profile-actions");
    if (sticky && !sticky.classList.contains("pv-profile-sticky-header-v2--is-visible")) return true;
    const r = el.getBoundingClientRect();
    if (r.bottom <= 0) return true;
    return false;
  };
  const list = [...scope.querySelectorAll('button, a, [role="button"]')].filter(el => visible(el) && sized(el) && !isNoise(el) && nameOk(el));
  if (list.length) return { card: card || scope, btns: list };
  const h1 = main && main.querySelector("h1");
  const h1Sec = h1 && h1.closest("section");
  const fbRoot = h1Sec || main || document;
  const fb = [...fbRoot.querySelectorAll('button, a, [role="button"]')].filter(el => {
    if (!visible(el) || !sized(el) || isNoise(el) || !nameOk(el)) return false;
    if (!h1Sec && el.getBoundingClientRect().top > 950) return false;
    return true;
  });
  if (fb.length) return { card: card || h1Sec || scope, btns: fb };
  const deep = deepAll('button, a, [role="button"]').filter(el => visible(el) && sized(el) && !isNoise(el) && nameOk(el) && el.getBoundingClientRect().top <= 950);
  return { card: card || h1Sec || scope, btns: deep };
}
let bgLastClickInfo = "";
async function trustedTap(el) {
  if (!el || !el.isConnected) return { ok: false, error: "detached" };
  let r = rectOf(el);
  if (r.width < 4 || r.height < 4 || r.top < 0 || r.bottom > window.innerHeight || r.left < 0 || r.right > window.innerWidth) {
    try { el.scrollIntoView({ block: "center", inline: "nearest" }); } catch {}
    await sleep(160);
    r = rectOf(el);
  }
  try {
    if (el.ownerDocument && el.ownerDocument !== document && el.ownerDocument.defaultView && el.ownerDocument.defaultView.frameElement) {
      const fr = el.ownerDocument.defaultView.frameElement.getBoundingClientRect();
      r = { left: r.left + fr.left, top: r.top + fr.top, width: r.width, height: r.height };
    }
  } catch {}
  if (r.width < 4 || r.height < 4) return { ok: false, error: "zero-rect" };
  return ptrMsg({ type: "od.bgTrustedClick", rect: r });
}
async function bgClickUntil(getEl, checkFn, waitMs, opts) {
  const preferTrusted = !!(opts && opts.preferTrusted);
  const maxTries = preferTrusted ? 1 : (opts && opts.allowTrustedFallback ? 3 : 2);
  for (let attempt = 1; attempt <= maxTries; attempt++) {
    const done0 = checkFn();
    if (done0) return done0;
    const rawEl = typeof getEl === "function" ? getEl() : getEl;
    if (!rawEl) return checkFn() || null;
    const el = innerAction(rawEl);
    const useNative = !!(opts && opts.preferNative && typeof el.click === "function");
    const useTrusted = preferTrusted || attempt === 3;
    let seenDefPrev = null, modeTag = useTrusted ? "trusted" : (useNative ? "nat" : (attempt === 1 ? "full" : "alt")), trErr = "";
    const trackClick = ev => { seenDefPrev = !!ev.defaultPrevented; };
    try { el.addEventListener("click", trackClick, false); } catch {}
    document.addEventListener("click", trackClick, false);
    try {
      if (useTrusted) {
        const tr = await trustedTap(el);
        if (!tr || !tr.ok) trErr = (tr && tr.error) || "failed";
      } else {
        if (el.focus) el.focus({ preventScroll: true });
        if (attempt === 1 && !useNative) {
          fullClick(el);
        } else {
          const inner = (el.querySelector && el.querySelector('[aria-hidden="true"], span, strong')) || null;
          if (!useNative) fullClick(inner || el);
          if ((el.tagName !== "A" || (opts && opts.allowAnchorClick)) && typeof el.click === "function") el.click();
        }
      }
    } catch (err) {
      trErr = String((err && err.message) || err);
    } finally {
      try { el.removeEventListener("click", trackClick, false); } catch {}
      document.removeEventListener("click", trackClick, false);
      bgLastClickInfo = `att=${attempt}:${modeTag}:defPrev=${seenDefPrev === null ? "none" : seenDefPrev}${trErr ? ":trErr=" + trErr : ""}`;
    }
    const waitSlice = useTrusted ? Math.max(2200, Math.round((waitMs || 3500) * 0.75)) : Math.round((waitMs || 3500) / (attempt === 1 ? 1.8 : 1.3));
    const res = await waitFor(checkFn, waitSlice);
    if (res) return res;
  }
  return checkFn() || null;
}
function bgClickDiag(btn, viaMenu) {
  const lbl = btn ? (cleanText(btn) || lab(btn) || txt(btn) || "?") : "none";
  const tag = btn ? btn.tagName : "-";
  const aria = btn ? (lab(btn) || "-") : "-";
  const hrefRaw = btn && btn.tagName === "A" ? (btn.getAttribute("href") || "") : "";
  const href = hrefRaw ? hrefRaw.split("?")[0].slice(0, 48) : "-";
  const rehydr = (document.body && document.body.getAttribute("data-rehydrated")) || "n/a";
  const allDlgs = queryDialogRoots(DIALOG_SEL);
  const dlgsVis = allDlgs.filter(d => visible(d, { allowFade: true })).length;
  const dlgSample = allDlgs.slice(0, 3).map(d => {
    try {
      const r = d.getBoundingClientRect(), st = (d.ownerDocument.defaultView || window).getComputedStyle(d);
      return `${Math.round(r.width)}x${Math.round(r.height)}:${st.display}/${st.visibility}/o${st.opacity}:${txt(d).slice(0, 22)}`;
    } catch { return "?"; }
  }).join(",");
  const noteHits = queryDialogRoots('button, a, [role="button"], textarea')
    .filter(b => /(add (a )?note|send without|invitation|custom-message)/i.test(cleanText(b) + " " + lab(b) + " " + (b.id || "")))
    .slice(0, 5)
    .map(b => `${cleanText(b) || lab(b) || b.id}(${visible(b, { allowFade: true }) ? "V" : "H"})`)
    .join(",");
  const shRoots = shadowRoots(true).length;
  const iframes = document.querySelectorAll("iframe").length;
  const menusOpen = menus().length;
  return `label=${lbl}; via=${viaMenu ? "more" : "direct"}; ${bgLastClickInfo || "-"}; tag=${tag}; aria=${aria}; href=${href}; rehydr=${rehydr}; dlgs=${allDlgs.length}/${dlgsVis}[${dlgSample || "-"}]; hits=[${noteHits || "-"}]; menus=${menusOpen}; sh=${shRoots}; if=${iframes}; nav=${location.pathname.slice(0, 32)}`;
}
function dialogSeemsWrongPerson(dialogText, targetLead) {
  const m = String(dialogText || "").match(/\binvite\s+([a-z][a-z'’-]{1,25})\s+to connect\b/i);
  if (!m) return false;
  const named = plainKey(m[1]);
  const f = plainKey((targetLead && targetLead.firstName) || "").trim();
  return !!(f && named !== f);
}
async function bgExecuteConnectStep(msg) {
  const execKey = `${msg.queueId || "bg"}:${msg.leadId}:${msg.tickSeq || 0}`;
  if (bgExecLastKey === execKey) return { outcome: "skip", detail: "Duplicate dispatch ignored" };
  bgExecLastKey = execKey;

  try {
    if (!alive() || !P) return { outcome: "halt", detail: "Extension context unavailable." };
    prefs = await loadPrefs();
    const fresh = await load();
    if (!fresh) return { outcome: "halt", detail: "Could not read CRM database." };
    const startCamp = dbCamp;
    db = fresh;
    lead = db.leads.find(l => l.id === msg.leadId) || null;
    if (!lead) return { outcome: "skip", detail: "Lead not found in CRM." };
    const startedOnPreload = isPreloadInvitePath();
    rawSlug = (!startedOnPreload && slugOf(location.href)) || slugOf(lead.linkedin) || rawSlug;
    slug = rawSlug;
    path = location.pathname;
    if (lead.stage !== "New lead") return { outcome: "skip", detail: "Already at stage: " + lead.stage };

    const qLive = await loadQueue();
    const mode = (qLive && qLive.connectMode) || msg.connectMode || "autonote";
    const withNote = mode === "autonote";
    let note = "";

    if (withNote) {
      const tpl = connectTpl(lead);
      note = tpl ? fill(tpl.body, lead).trim() : "";
      if (/\[[^\]]+\]/.test(note)) {
        const fb = connectFallbackPlainTpl(lead);
        const fbTxt = fb ? fill(fb.body, lead).trim() : "";
        if (fbTxt && !/\[[^\]]+\]/.test(fbTxt) && fbTxt.length <= NOTE_MAX) note = fbTxt;
      }
      if (!note) return { outcome: "skip", detail: "Connection note resolved empty (switch to blank request or set template)." };
      if (/\[[^\]]+\]/.test(note)) return { outcome: "skip", detail: "Connection note has unfilled [placeholder]." };
      if (note.length > NOTE_MAX) return { outcome: "skip", detail: `Connection note too long (${note.length}/${NOTE_MAX}).` };
    }

    const bodyEl = document.body;
    await waitFor(() => {
      if (document.readyState !== "complete") return false;
      if (checkpoint()) return true;
      if (bodyEl && (bodyEl.hasAttribute("data-rehydrated") || document.querySelector('script[src*="aero-v1"]')) && bodyEl.getAttribute("data-rehydrated") !== "true") {
        return false;
      }
      if (isPreloadInvitePath()) return !!(classifyDialog() || /invitation sent|your invitation (was|has been) sent/i.test(pageText()));
      const { btns } = findBgMainProfileActions();
      return btns.some(e => isConnectEl(e) || isPendingEl(e) || isMoreEl(e) || /^message$/i.test(cleanText(e) || txt(e)));
    }, 15000);
    await sleep(startedOnPreload ? 350 : 550);

    if (checkpoint()) return { outcome: "halt", detail: "LinkedIn security check detected. Open background tab to finish it, then Resume." };

    const isPendingOrSent = () => {
      const toastHit = deepAll('[role="alert"], [role="status"], .artdeco-toast-item, [data-test-artdeco-toast-item]', true)
        .some(el => /invitation sent|invite sent|your invitation (was|has been) sent/i.test(txt(el)));
      if (toastHit) return true;
      if (startedOnPreload) {
        if (!isPreloadInvitePath()) return true;
        if (!classifyDialog() && /invitation sent|your invitation (was|has been) sent/i.test(pageText())) return true;
        return false;
      }
      return findBgMainProfileActions().btns.some(isPendingEl);
    };
    const dlgOrInstant = () => classifyDialog() || (isPendingOrSent() ? { instantSent: true } : null);

    let connectBtn = null, viaMenu = false, dlgOrSent = null;
    if (isPreloadInvitePath()) {
      dlgOrSent = await waitFor(dlgOrInstant, 6000);
    } else {
      const actState = findBgMainProfileActions();
      if (!actState.card) return { outcome: "skip", detail: `Profile page did not render main card (${location.pathname}).` };

      if (actState.btns.some(isPendingEl)) {
        await syncLeadStage("Connection request sent", "Already pending on LinkedIn");
        return { outcome: "skip", detail: "Already pending on LinkedIn (synced stage)" };
      }
      const parsedNow = P.combine(P.collect(document, slug || slugOf(lead.linkedin)));
      if (parsedNow.degree === "1st") {
        await syncLeadStage("Connected", "Already 1st-degree connected on LinkedIn");
        return { outcome: "skip", detail: "Already 1st-degree connected (synced stage)" };
      }

      connectBtn = actState.btns.find(e => isConnectEl(e) && nameOk(e));
      if (connectBtn) {
        dlgOrSent = await bgClickUntil(
          () => (connectBtn && connectBtn.isConnected && visible(connectBtn)) ? connectBtn : findBgMainProfileActions().btns.find(e => isConnectEl(e) && nameOk(e)),
          dlgOrInstant,
          6500,
          { allowAnchorClick: true, allowTrustedFallback: true }
        );
      } else {
        viaMenu = true;
        const moreBtn = actState.btns.find(isMoreEl);
        if (!moreBtn) return { outcome: "skip", detail: `No Connect or More button found (visible: ${diagLabels(actState.btns) || "none"}).` };
        for (let round = 1; round <= 3 && !dlgOrSent; round++) {
          const snap = new Set(connectCandidates()), before = new Set(menus());
          const findMenuConnect = () => {
            const m = menus().find(x => !before.has(x)) || menus().slice(-1)[0];
            if (m) return clickables(m, { allowFade: true }).find(e => isConnectEl(e) && nameOk(e)) || null;
            return connectCandidates().find(e => !snap.has(e) && nearEl(e, moreBtn) && nameOk(e)) || null;
          };
          const menuHit = await bgClickUntil(
            () => findBgMainProfileActions().btns.find(isMoreEl) || moreBtn,
            findMenuConnect,
            4200,
            { allowTrustedFallback: round >= 2 }
          );
          if (!menuHit) {
            if (round < 3) continue;
            const openMenuTxt = menus().map(m => diagLabels(clickables(m, { allowFade: true }))).filter(Boolean).join(" ; ");
            return { outcome: "skip", detail: `No Connect option inside More menu (menu: ${openMenuTxt || "empty"}; main: ${diagLabels(actState.btns) || "none"}).` };
          }
          await sleep(180);
          connectBtn = innerAction(menuHit);
          const clickOpts = round === 1
            ? { allowAnchorClick: true }
            : (round === 2 ? { preferNative: true, allowAnchorClick: true } : { preferTrusted: true });
          dlgOrSent = await bgClickUntil(
            () => (connectBtn && connectBtn.isConnected && visible(connectBtn, { allowFade: true })) ? connectBtn : findMenuConnect(),
            dlgOrInstant,
            4500,
            clickOpts
          );
        }
      }
    }
    if (!dlgOrSent) return { outcome: "skip", detail: `Clicking Connect opened neither modal nor Pending state (${bgClickDiag(connectBtn, viaMenu)}).` };

    if (dlgOrSent.instantSent) {
      if (mode === "dry") return { outcome: "dry_ok", detail: "Direct Connect available (no modal)." };
      const ok = await logConnect(false, { note: "", expectedCamp: startCamp });
      if (!ok) return { outcome: "halt", detail: "Invite sent directly on LinkedIn, but campaign changed or failed writing to storage." };
      if (panel) draw();
      return { outcome: "sent", detail: "Sent blank invite directly (no note dialog)" };
    }

    const dlg = dlgOrSent;
    if (dlg.weekly) return { outcome: "halt", detail: "LinkedIn weekly invitation limit reached." };
    if (dlg.emailReq) return { outcome: "skip", detail: "LinkedIn requested email verification to connect." };
    if (dialogSeemsWrongPerson(dlg.text, lead)) {
      return { outcome: "skip", detail: "Modal appeared to target a different person — skipped safely." };
    }

    let activeDlg = dlg;
    if (withNote) {
      if (dlg.noteLimit) return { outcome: "skip", detail: "Personalized note limit reached or disabled on LinkedIn." };
      if (!dlg.textarea) {
        if (!dlg.addNote) return { outcome: "skip", detail: "Add a note button not shown in connect modal (try Blank request)." };
        activeDlg = await bgClickUntil(
          () => (classifyDialog() || {}).addNote,
          () => { const c = classifyDialog(); return (c && c.textarea) ? c : null; },
          4500,
          { allowTrustedFallback: true }
        );
        if (!activeDlg || !activeDlg.textarea) return { outcome: "skip", detail: "Could not open connection note textarea." };
      }
      insert(activeDlg.textarea, note);
      const got = norm1(activeDlg.textarea.value !== undefined ? activeDlg.textarea.value : activeDlg.textarea.innerText);
      if (got !== norm1(note)) return { outcome: "halt", detail: "Failed inserting connection note into dialog textarea." };
    }

    if (mode === "dry") {
      try { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); } catch (_) {}
      return { outcome: "dry_ok", detail: withNote ? `Verified Connect + Note (${note.length}/${NOTE_MAX} chars)` : "Verified Blank Connect (no note)" };
    }

    const sendTarget = withNote ? activeDlg.send : (activeDlg.sendNoNote || activeDlg.send);
    if (!sendTarget || sendTarget.disabled || sendTarget.getAttribute("aria-disabled") === "true") {
      return { outcome: "halt", detail: "Send invitation button missing or disabled." };
    }

    await sleep(900 + Math.random() * 800);
    const confirmed = await bgClickUntil(
      () => {
        const dNow = classifyDialog();
        if (!dNow) return null;
        return withNote ? dNow.send : (dNow.sendNoNote || dNow.send);
      },
      () => {
        if (checkpoint()) return "checkpoint";
        const curD = classifyDialog();
        if (curD && curD.weekly) return "weekly";
        if (isPendingOrSent() && !curD) return "sent";
        if (isPendingOrSent()) return "sent";
        return null;
      },
      9500,
      { allowTrustedFallback: true }
    );

    if (confirmed === "checkpoint") return { outcome: "halt", detail: "Security check appeared after clicking Send." };
    if (confirmed === "weekly") return { outcome: "halt", detail: "LinkedIn weekly invitation limit reached." };
    if (confirmed !== "sent") return { outcome: "halt", detail: "Clicked Send Invite in background, but could not confirm Invitation Sent." };

    const ok = await logConnect(withNote, { note, expectedCamp: startCamp });
    if (!ok) return { outcome: "halt", detail: "Invitation sent on LinkedIn, but campaign changed or failed writing to storage." };
    if (panel) draw();
    return { outcome: "sent", detail: withNote ? `Sent with note (${note.length} chars)` : "Sent blank request (no note)" };
  } catch (err) {
    return { outcome: "halt", detail: "Background connect error: " + String((err && err.message) || err) };
  }
}

// ---------- start-up ----------
async function init() {
  const m = location.pathname.match(/^\/in\/([^/?#]+)/i);
  if (!m) { removePanel(); return; }
  rawSlug = m[1]; slug = safeDecode(rawSlug).toLowerCase(); path = location.pathname;
  readToken++; // stop any read that belongs to the previous profile
  prefs = await loadPrefs(); db = await load(); queue = await loadQueue(); await loadCamp();
  waitInfo = null; cal = { kx: 1, ky: 1, ox: 0, oy: 0 }; ptrUsed = 0;
  conn = { session: conn.session + 1, phase: "idle", msg: "", kind: "", withNote: false, sendEl: null }; // cancels any watcher from the previous profile
  lead = db && P ? db.leads.find(l => slugOf(l.linkedin) === slug) || null : null;
  if (lead) lead.stage = STAGES.find(s => s.toLowerCase() === String(lead.stage).toLowerCase()) || lead.stage;
  prof = null; collected = null; form = null; showPaste = false; draftDirty = false;
  view = lead ? "lead" : "idle"; shownSig = leadSig(lead);
  draw();
  if (!lead && db && P && prefs.autoRead) readProfile();
  if (queue && queue.notice) { toast(queue.notice, 9000); queue.notice = ""; saveQueue(queue); }
  if (lead && onQueueLead() && prefs.queueMode !== "ask" && autoDone !== lead.id) { autoDone = lead.id; autoPrepare(); }
}

path = location.pathname; init();
timer = setInterval(() => {
  if (!alive()) { clearInterval(timer); if (panel) draw(); return; }
  if (location.pathname !== path) { path = location.pathname; init(); }
}, 1000);
try {
  chrome.runtime.onMessage.addListener((m, _sender, reply) => {
    if (!m) return;
    if (m.type === "od.detached") {
      conn.session++; // cancels anything in flight
      queueStop().then(() => { conn.phase = "stopped"; conn.msg = "You closed Chrome's debugging bar, so I stopped. Nothing more will be clicked."; conn.kind = "warn"; paintConn(); refreshStrip(); toast("Stopped: the debugging bar was closed.", 8000); });
      return;
    }
    if (m.type === "od.bgExecConnect") {
      bgExecuteConnectStep(m).then(reply, e => reply({ outcome: "halt", detail: String(e) }));
      return true;
    }
  });
} catch { /* the extension was reloaded */ }
try {
  chrome.storage.onChanged.addListener(async (c, a) => {
    if (a !== "local" || !panel || !alive()) return;
    if (c[PKEY]) { const p = await loadPrefs(); prefs.lastList = p.lastList; prefs.queueMode = p.queueMode; prefs.delayMin = p.delayMin; prefs.delayMax = p.delayMax; prefs.humanPointer = p.humanPointer; prefs.runHidden = p.runHidden; }
    if (c[QKEY]) { queue = c[QKEY].newValue || null; refreshStrip(); }
    if (c[ACTKEY] || c[IDXKEY]) { await loadCamp(); paintCamp(); refreshOthers(); }
    if (!c[KEY]) return;
    const fresh = await load(); if (fresh) db = fresh;
    const now = db && P ? db.leads.find(l => slugOf(l.linkedin) === slug) || null : null, sig = leadSig(now);
    if (sig !== shownSig) { // this person changed (or appeared) in the CRM
      lead = now; shownSig = sig;
      if (now) { view = "lead"; draftDirty = false; } else if (view === "lead") { view = "idle"; }
      draw();
    }
  });
} catch { /* the extension was reloaded; the page needs a refresh */ }
})();
