importScripts("humanpointer.js");
const open = async () => {
  const url = chrome.runtime.getURL("app.html");
  try {
    if (chrome.tabs && chrome.tabs.query) {
      const existing = await chrome.tabs.query({ url: url + "*" });
      const hit = existing && existing.find(t => t && t.id != null);
      if (hit) {
        await chrome.tabs.update(hit.id, { active: true });
        if (chrome.windows && chrome.windows.update && hit.windowId != null) {
          await chrome.windows.update(hit.windowId, { focused: true }).catch(() => {});
        }
        return;
      }
    }
  } catch (_) {}
  chrome.tabs.create({ url });
};
chrome.action.onClicked.addListener(open);
chrome.runtime.onInstalled.addListener(d => { if (d.reason === "install") open(); });

// ---------- human-like pointer + background trusted CDP input ----------
const tabs = new Map(); // tabId -> { pos, plan, timer, focusEmulated }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const cdp = (tabId, method, params) => chrome.debugger.sendCommand({ tabId }, method, params);
const mouse = (tabId, p) => cdp(tabId, "Input.dispatchMouseEvent", Object.assign({ pointerType: "mouse" }, p));
const cdpRace = (tabId, method, params, timeoutMs = 2000) => Promise.race([
  cdp(tabId, method, params),
  sleep(timeoutMs).then(() => ({ __timedOut: true }))
]);

function arm(tabId) { const s = tabs.get(tabId); if (!s) return; clearTimeout(s.timer); s.timer = setTimeout(() => release(tabId), 60000); }
async function release(tabId) { const s = tabs.get(tabId); if (!s) return; clearTimeout(s.timer); tabs.delete(tabId); try { await chrome.debugger.detach({ tabId }); } catch (e) { /* already gone */ } }
async function attachWithRecovery(tabId) {
  try {
    await chrome.debugger.attach({ tabId }, "1.3");
  } catch (e) {
    const msg = String((e && e.message) || e);
    if (!/another debugger is already attached/i.test(msg)) throw e;
    await chrome.debugger.detach({ tabId }).catch(() => {});
    await chrome.debugger.attach({ tabId }, "1.3");
  }
}
async function ensure(tabId) {
  let s = tabs.get(tabId), fresh = false;
  if (!s) { await attachWithRecovery(tabId); s = { pos: null, plan: null, timer: null, focusEmulated: false }; tabs.set(tabId, s); fresh = true; }
  arm(tabId); return { s, fresh };
}
chrome.debugger.onDetach.addListener((src, reason) => {
  if (src.tabId == null) return;
  tabs.delete(src.tabId);
  if (reason === "canceled_by_user") chrome.tabs.sendMessage(src.tabId, { type: "od.detached" }).catch(() => {});
});
chrome.tabs.onRemoved.addListener(async id => {
  tabs.delete(id);
  try {
    const r = await chrome.storage.local.get(QKEY);
    const q = r && r[QKEY];
    if (q && q.backgroundConnect && q.bgTabId === id) {
      q.bgTabId = null;
      if (q.active) {
        q.paused = true; q.phase = "paused";
        q.lastStatus = "Background runner tab was closed. Click Resume to reopen it.";
        clearBgTimers();
      }
      await chrome.storage.local.set({ [QKEY]: q });
    }
  } catch (_) {}
});

async function glide(tabId, msg) {
  const { s, fresh } = await ensure(tabId);
  const from = s.pos || ODPointer.startPoint(msg.viewport.w, msg.viewport.h);
  const plan = ODPointer.planClick(from, msg.rect);
  s.plan = plan;
  for (const m of plan.moves) { await sleep(m.dt); await mouse(tabId, { type: "mouseMoved", x: m.x, y: m.y, button: "none", buttons: 0 }); s.pos = { x: m.x, y: m.y }; }
  for (let i = 0; i < plan.settle; i++) { // a hand never rests perfectly still
    await sleep(30 + Math.random() * 60);
    const x = plan.to.x + (Math.random() - 0.5) * 1.6, y = plan.to.y + (Math.random() - 0.5) * 1.6;
    await mouse(tabId, { type: "mouseMoved", x, y, button: "none", buttons: 0 }); s.pos = { x, y };
  }
  await sleep(plan.dwell);
  arm(tabId);
  return { ok: true, fresh, x: s.pos.x, y: s.pos.y, fx: plan.moves[0].x, fy: plan.moves[0].y };
}
async function press(tabId, msg) {
  const s = tabs.get(tabId); if (!s || !s.plan) return { ok: false, error: "the pointer was not in place" };
  await mouse(tabId, { type: "mousePressed", x: msg.x, y: msg.y, button: "left", buttons: 1, clickCount: 1 });
  await sleep(s.plan.hold);
  await mouse(tabId, { type: "mouseReleased", x: msg.x, y: msg.y, button: "left", buttons: 0, clickCount: 1 });
  s.pos = { x: msg.x, y: msg.y }; s.plan = null; arm(tabId);
  return { ok: true };
}
async function bgTrustedClick(tabId, msg) {
  const { s } = await ensure(tabId);
  if (!s.focusEmulated) {
    s.focusEmulated = true;
    await cdpRace(tabId, "Emulation.setFocusEmulationEnabled", { enabled: true }, 1200).catch(() => {});
  }
  const r = msg.rect || {};
  const w = Math.max(8, +r.width || 24), h = Math.max(8, +r.height || 18);
  const x = Math.round((+r.left || 0) + w / 2 + (Math.random() - 0.5) * Math.min(6, w * 0.2));
  const y = Math.round((+r.top || 0) + h / 2 + (Math.random() - 0.5) * Math.min(4, h * 0.2));
  const mouseRace = p => cdpRace(tabId, "Input.dispatchMouseEvent", Object.assign({ pointerType: "mouse" }, p), 1600);
  await mouseRace({ type: "mouseMoved", x, y, button: "none", buttons: 0 });
  await sleep(25 + Math.random() * 25);
  await mouseRace({ type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1 });
  await sleep(45 + Math.random() * 45);
  await mouseRace({ type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1 });
  s.pos = { x, y };
  arm(tabId);
  return { ok: true, x, y };
}

// ---------- background Connect queue coordinator ----------
const DB_KEY = "outreachDesk.v2", DB_CAMP_KEY = "outreachDesk.dbCamp", ACTKEY = "outreachDesk.active", QKEY = "outreachDesk.queue", PKEY = "outreachDesk.panel", BG_ALARM = "od_bg_connect_tick";
let bgTimer = null, bgTickInFlight = false, bgDispatchedSig = "", bgSendInFlight = false;

function clearBgTimers() {
  if (bgTimer) { clearTimeout(bgTimer); bgTimer = null; }
  if (chrome.alarms && chrome.alarms.clear) chrome.alarms.clear(BG_ALARM);
}

function scheduleBgTick(delayMs) {
  clearBgTimers();
  const waitMs = Math.max(400, Number(delayMs) || 1000);
  bgTimer = setTimeout(() => { bgTimer = null; runBgConnectTick(); }, waitMs);
  if (chrome.alarms && chrome.alarms.create) {
    chrome.alarms.create(BG_ALARM, { when: Date.now() + Math.max(waitMs + 3000, 31000) });
  }
}

function slugFromUrl(u) {
  const m = String(u || "").match(/linkedin\.com\/in\/([^/?#]+)/i);
  if (!m) return "";
  try { return decodeURIComponent(m[1]).toLowerCase(); } catch { return m[1].toLowerCase(); }
}

function cleanLinkedInUrl(u) {
  u = String(u || "").trim();
  if (!u) return "";
  try {
    const x = new URL(/^https?:\/\//i.test(u) ? u : "https://" + u);
    const m = x.pathname.match(/^\/in\/([^/]+)/i);
    return m ? "https://www.linkedin.com/in/" + m[1] + "/" : x.toString();
  } catch { return u; }
}

function countConnectSends(db) {
  const acts = (db && Array.isArray(db.activities)) ? db.activities : [];
  const dStr = new Date().toDateString();
  const wkAgo = Date.now() - 6048e5;
  let today = 0, week = 0;
  for (const a of acts) {
    if (!a || a.type !== "Message sent" || !/^Connection request/.test(a.detail || "")) continue;
    const t = new Date(a.at).getTime();
    if (!Number.isFinite(t)) continue;
    if (new Date(t).toDateString() === dStr) today++;
    if (t >= wkAgo) week++;
  }
  return { today, week };
}

function pickBgDelayMs(q, prefs) {
  const lo = Math.max(0, Number(prefs && prefs.delayMin != null ? prefs.delayMin : 30));
  const hi = Math.max(lo, Number(prefs && prefs.delayMax != null ? prefs.delayMax : 90));
  const brEvery = Math.max(0, Number(prefs && prefs.breakEvery != null ? prefs.breakEvery : 6));
  const sendsDone = (q && q.sent) || 0;
  if (brEvery > 0 && sendsDone > 0 && sendsDone % brEvery === 0) {
    const bLo = Math.max(15, Number(prefs && prefs.breakMin != null ? prefs.breakMin : 180));
    const bHi = Math.max(bLo, Number(prefs && prefs.breakMax != null ? prefs.breakMax : 420));
    const bSec = bLo + Math.random() * (bHi - bLo);
    return { ms: Math.round(bSec * 1000), sec: Math.round(bSec), isBreak: true };
  }
  const span = hi - lo;
  const last = q && q.delays && q.delays.length ? q.delays[q.delays.length - 1] : null;
  let sec = lo + Math.random() * span;
  for (let k = 0; k < 8 && last !== null && span >= 4 && Math.abs(sec - last) < 0.2 * span; k++) {
    sec = lo + Math.random() * span;
  }
  return { ms: Math.round(sec * 1000), sec: +(sec.toFixed(1)), isBreak: false };
}

async function notifyBg(title, message) {
  if (chrome.notifications && chrome.notifications.create) {
    await chrome.notifications.create("od_bg_" + Date.now(), {
      type: "basic",
      iconUrl: "icon128.png",
      title: String(title || "Outreach Desk"),
      message: String(message || "")
    }).catch(() => {});
  }
}

async function loadBgState() {
  const r = await chrome.storage.local.get([DB_KEY, DB_CAMP_KEY, ACTKEY, QKEY, PKEY]);
  let db = null;
  try { db = r[DB_KEY] ? (typeof r[DB_KEY] === "string" ? JSON.parse(r[DB_KEY]) : r[DB_KEY]) : null; } catch (_) {}
  const defPrefs = { delayMin: 30, delayMax: 90, breakEvery: 6, breakMin: 180, breakMax: 420, dailyCap: 20, weeklyCap: 85 };
  return {
    db: db || { leads: [], activities: [], templates: [], settings: {} },
    dbCamp: r[DB_CAMP_KEY] || "",
    activeCamp: r[ACTKEY] || null,
    queue: r[QKEY] || null,
    prefs: Object.assign(defPrefs, r[PKEY] || {})
  };
}

function bgWrongCampaign(q, dbCamp, activeCamp) {
  if (!q || !q.campaignId) return false;
  if (activeCamp && activeCamp.id && activeCamp.id !== q.campaignId) return true;
  if (dbCamp && dbCamp !== q.campaignId) return true;
  return false;
}

function findNextConnectLead(db, q, startIdx) {
  const leads = (db && Array.isArray(db.leads)) ? db.leads : [];
  const ids = (q && Array.isArray(q.ids)) ? q.ids : [];
  for (let i = startIdx; i < ids.length; i++) {
    const l = leads.find(x => x && x.id === ids[i]);
    if (l && l.stage === "New lead" && slugFromUrl(l.linkedin)) return { idx: i, lead: l };
  }
  return null;
}

async function dispatchBgConnect(tabId, sig) {
  const { db, dbCamp, activeCamp, queue } = await loadBgState();
  if (!queue || !queue.active || !queue.backgroundConnect || queue.paused) return;
  if (bgWrongCampaign(queue, dbCamp, activeCamp)) {
    clearBgTimers();
    if (queue.bgTabId != null) await release(queue.bgTabId);
    await chrome.storage.local.remove(QKEY);
    return;
  }
  if (queue.bgTabId !== tabId) return;

  const hit = findNextConnectLead(db, queue, queue.i || 0);
  if (!hit) {
    queue.active = false; queue.done = true; queue.phase = "done"; queue.nextRunAt = 0;
    queue.lastStatus = `Finished background queue (${queue.sent || 0} sent, ${(queue.skipped || []).length} skipped).`;
    clearBgTimers();
    if (queue.bgTabId != null) await release(queue.bgTabId);
    await chrome.storage.local.set({ [QKEY]: queue });
    await notifyBg("Outreach Desk — Background Connect Complete", queue.lastStatus);
    return;
  }

  const key = sig || `${queue.id || "bg"}:${hit.lead.id}:${queue.tickSeq || 0}`;
  if (bgDispatchedSig === key) return;
  bgDispatchedSig = key;

  const fullName = [hit.lead.firstName, hit.lead.lastName].filter(Boolean).join(" ") || "Prospect";
  queue.i = hit.idx;
  queue.phase = "executing";
  queue.currentLeadId = hit.lead.id;
  queue.currentLeadName = fullName;
  queue.lastStatus = `Sending connect (${queue.connectMode || "autonote"}) to ${fullName} in background...`;
  await chrome.storage.local.set({ [QKEY]: queue });

  let resp = null;
  const payload = {
    type: "od.bgExecConnect",
    queueId: queue.id || "bg",
    tickSeq: queue.tickSeq || 0,
    leadId: hit.lead.id,
    connectMode: queue.connectMode || "autonote"
  };
  bgSendInFlight = true;
  try {
    for (let attempt = 1; attempt <= 10; attempt++) {
      try {
        const tNow = await chrome.tabs.get(tabId).catch(() => null);
        if (tNow && tNow.status === "loading") { await sleep(700); continue; }
        resp = await chrome.tabs.sendMessage(tabId, payload);
        if (resp) break;
      } catch (_) {
        await sleep(700);
      }
    }
  } finally {
    bgSendInFlight = false;
  }
  if (!resp) {
    resp = { outcome: "halt", detail: "Could not reach LinkedIn content script in background tab. Reload extension or click Focus Tab & Resume." };
  }

  const after = await loadBgState();
  const qNow = after.queue;
  if (!qNow || qNow.id !== queue.id || !qNow.backgroundConnect) return;

  qNow.results = Array.isArray(qNow.results) ? qNow.results : [];
  qNow.results.unshift({ leadId: hit.lead.id, name: fullName, outcome: resp.outcome, detail: resp.detail || "", at: new Date().toISOString() });
  if (qNow.results.length > 100) qNow.results.length = 100;

  if (resp.outcome === "halt") {
    qNow.active = false; qNow.paused = false; qNow.phase = "halted"; qNow.halted = resp.detail || "Halted cleanly."; qNow.nextRunAt = 0; qNow.lastStatus = qNow.halted;
    clearBgTimers();
    if (qNow.bgTabId != null) await release(qNow.bgTabId);
    await chrome.storage.local.set({ [QKEY]: qNow });
    await notifyBg("Outreach Desk — Connect Queue Halted", qNow.halted);
    return;
  }

  if (resp.outcome === "sent") {
    qNow.sent = (qNow.sent || 0) + 1;
  } else if (resp.outcome === "skip") {
    qNow.skipped = Array.isArray(qNow.skipped) ? qNow.skipped : [];
    qNow.skipped.push({ id: hit.lead.id, reason: resp.detail || "skipped" });
  }

  qNow.i = hit.idx + 1;
  qNow.tickSeq = (qNow.tickSeq || 0) + 1;

  const nextHit = findNextConnectLead(after.db, qNow, qNow.i);
  if (!nextHit) {
    qNow.active = false; qNow.done = true; qNow.phase = "done"; qNow.nextRunAt = 0;
    qNow.lastStatus = `Finished background queue (${qNow.sent || 0} sent, ${(qNow.skipped || []).length} skipped).`;
    clearBgTimers();
    if (qNow.bgTabId != null) await release(qNow.bgTabId);
    await chrome.storage.local.set({ [QKEY]: qNow });
    await notifyBg("Outreach Desk — Background Connect Complete", qNow.lastStatus);
    return;
  }

  const delayInfo = resp.outcome === "sent" ? pickBgDelayMs(qNow, after.prefs) : { ms: 2000, sec: 2, isBreak: false };
  if (resp.outcome === "sent") qNow.delays = (qNow.delays || []).concat(delayInfo.sec).slice(-30);
  qNow.phase = "waiting_next";
  qNow.nextRunAt = Date.now() + delayInfo.ms;
  qNow.lastStatus = `${resp.outcome === "sent" ? "Sent" : resp.outcome === "dry_ok" ? "Verified" : "Skipped"} ${fullName} (${resp.detail || ""}). ${delayInfo.isBreak ? "Cooldown break" : "Next in"} ~${Math.round(delayInfo.ms / 1000)}s.`;
  await chrome.storage.local.set({ [QKEY]: qNow });
  scheduleBgTick(delayInfo.ms);
}

async function runBgConnectTick() {
  if (bgTickInFlight) return;
  bgTickInFlight = true;
  try {
    const { db, dbCamp, activeCamp, queue, prefs } = await loadBgState();
    if (!queue || !queue.active || !queue.backgroundConnect || queue.paused) return;
    if (bgWrongCampaign(queue, dbCamp, activeCamp)) {
      clearBgTimers();
      if (queue.bgTabId != null) await release(queue.bgTabId);
      await chrome.storage.local.remove(QKEY);
      return;
    }

    const hit = findNextConnectLead(db, queue, queue.i || 0);
    if (!hit) {
      queue.active = false; queue.done = true; queue.phase = "done"; queue.nextRunAt = 0;
      queue.lastStatus = `Finished background queue (${queue.sent || 0} sent, ${(queue.skipped || []).length} skipped).`;
      clearBgTimers();
      if (queue.bgTabId != null) await release(queue.bgTabId);
      await chrome.storage.local.set({ [QKEY]: queue });
      return;
    }

    if (queue.connectMode !== "dry") {
      const counts = countConnectSends(db);
      const dCap = Math.max(0, Number(prefs.dailyCap != null ? prefs.dailyCap : 20));
      const wCap = Math.max(0, Number(prefs.weeklyCap != null ? prefs.weeklyCap : 85));
      if (dCap > 0 && counts.today >= dCap) {
        queue.active = false; queue.phase = "halted"; queue.halted = `Daily safety cap reached (${counts.today}/${dCap} today).`; queue.lastStatus = queue.halted;
        clearBgTimers();
        if (queue.bgTabId != null) await release(queue.bgTabId);
        await chrome.storage.local.set({ [QKEY]: queue });
        await notifyBg("Outreach Desk — Daily Cap Reached", queue.halted);
        return;
      }
      if (wCap > 0 && counts.week >= wCap) {
        queue.active = false; queue.phase = "halted"; queue.halted = `Weekly safety cap reached (${counts.week}/${wCap} this week).`; queue.lastStatus = queue.halted;
        clearBgTimers();
        if (queue.bgTabId != null) await release(queue.bgTabId);
        await chrome.storage.local.set({ [QKEY]: queue });
        await notifyBg("Outreach Desk — Weekly Cap Reached", queue.halted);
        return;
      }
    }

    const url = cleanLinkedInUrl(hit.lead.linkedin);
    const expectedSlug = slugFromUrl(url);
    const fullName = [hit.lead.firstName, hit.lead.lastName].filter(Boolean).join(" ") || "Prospect";
    queue.i = hit.idx;
    queue.currentLeadId = hit.lead.id;
    queue.currentLeadName = fullName;
    queue.nextRunAt = 0;

    let tab = null;
    if (queue.bgTabId != null) {
      try { tab = await chrome.tabs.get(queue.bgTabId); } catch (_) { tab = null; }
    }

    if (!tab) {
      queue.phase = "navigating";
      queue.lastStatus = `Opening ${fullName} in inactive background tab...`;
      tab = await chrome.tabs.create({ url, active: false });
      await chrome.tabs.update(tab.id, { autoDiscardable: false }).catch(() => {});
      queue.bgTabId = tab.id;
      await chrome.storage.local.set({ [QKEY]: queue });
      if (tab.status === "complete" && slugFromUrl(tab.url || "") === expectedSlug) {
        await sleep(1200);
        await dispatchBgConnect(tab.id, `${queue.id || "bg"}:${hit.lead.id}:${queue.tickSeq || 0}`);
      }
      return;
    }

    await chrome.tabs.update(tab.id, { autoDiscardable: false }).catch(() => {});
    if (slugFromUrl(tab.url || "") === expectedSlug && tab.status === "complete") {
      await chrome.storage.local.set({ [QKEY]: queue });
      await sleep(700);
      await dispatchBgConnect(tab.id, `${queue.id || "bg"}:${hit.lead.id}:${queue.tickSeq || 0}`);
      return;
    }

    queue.phase = "navigating";
    queue.lastStatus = `Loading ${fullName}'s profile in background tab...`;
    await chrome.storage.local.set({ [QKEY]: queue });
    await chrome.tabs.update(tab.id, { url });
  } finally {
    bgTickInFlight = false;
  }
}

if (chrome.alarms && chrome.alarms.onAlarm) {
  chrome.alarms.onAlarm.addListener(a => { if (a && a.name === BG_ALARM) runBgConnectTick(); });
}

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (!changeInfo || changeInfo.status !== "complete") return;
  const { db, queue } = await loadBgState();
  if (!queue || !queue.active || !queue.backgroundConnect || queue.paused || queue.bgTabId !== tabId) return;
  const urlNow = (tab && tab.url) || "";
  if (/\/checkpoint\//i.test(urlNow)) {
    queue.active = false; queue.phase = "halted";
    queue.halted = "LinkedIn security check detected. Open the background tab to solve it, then Resume.";
    queue.lastStatus = queue.halted;
    clearBgTimers();
    if (queue.bgTabId != null) await release(queue.bgTabId);
    await chrome.storage.local.set({ [QKEY]: queue });
    await notifyBg("Outreach Desk — Security Check", queue.halted);
    return;
  }
  if (/\/(?:uas\/login|login|authwall)\b/i.test(urlNow)) {
    queue.active = false; queue.phase = "halted";
    queue.halted = "LinkedIn appears logged out. Click Focus tab to sign in, then Resume.";
    queue.lastStatus = queue.halted;
    clearBgTimers();
    if (queue.bgTabId != null) await release(queue.bgTabId);
    await chrome.storage.local.set({ [QKEY]: queue });
    await notifyBg("Outreach Desk — Sign In Needed", queue.halted);
    return;
  }
  const hit = findNextConnectLead(db, queue, queue.i || 0);
  if (!hit) return;
  const tabSlug = slugFromUrl(urlNow);
  const targetSlug = slugFromUrl(hit.lead.linkedin);
  if ((tabSlug && (tabSlug === targetSlug || (queue.phase === "navigating" && /linkedin\.com\/in\//i.test(urlNow)))) || /\/preload\/custom-invite\//i.test(urlNow)) {
    if (bgSendInFlight) return;
    await sleep(1100);
    await dispatchBgConnect(tabId, `${queue.id || "bg"}:${hit.lead.id}:${queue.tickSeq || 0}`);
  }
});

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (!msg || typeof msg.type !== "string" || msg.type.indexOf("od.") !== 0) return;
  const tabId = sender.tab && sender.tab.id;
  (async () => {
    if (msg.type === "od.attach") { const had = tabId != null && tabs.has(tabId); if (tabId == null) return { ok: false, error: "no tab" }; const { fresh } = await ensure(tabId); return { ok: true, fresh: fresh || !had }; }
    if (msg.type === "od.ping") return { ok: !!(chrome.debugger && chrome.debugger.attach), bgConnect: true };
    // A hidden tab's own timers are slowed by Chrome (down to once a minute). Waiting here is not.
    if (msg.type === "od.sleep") { await sleep(Math.max(0, Math.min(+msg.ms || 0, 120000))); return { ok: true }; }
    if (msg.type === "od.keep") { if (tabId != null) { try { await chrome.tabs.update(tabId, { autoDiscardable: !msg.on }); } catch (e) { /* ignore */ } } return { ok: true }; } // stop Chrome unloading the queue tab to save memory
    if (msg.type === "od.bgQueue.start") {
      clearBgTimers(); bgDispatchedSig = "";
      const q = Object.assign({ id: "bg_" + Date.now().toString(36), active: true, backgroundConnect: true, paused: false, i: 0, sent: 0, skipped: [], results: [], tickSeq: 0, phase: "starting" }, msg.queue || {});
      await chrome.storage.local.set({ [QKEY]: q });
      runBgConnectTick();
      return { ok: true, queue: q };
    }
    if (msg.type === "od.bgQueue.pause") {
      clearBgTimers();
      const { queue } = await loadBgState();
      if (!queue) return { ok: false, error: "No queue" };
      queue.paused = true; queue.phase = "paused"; queue.lastStatus = "Paused by user.";
      if (queue.bgTabId != null) await release(queue.bgTabId);
      await chrome.storage.local.set({ [QKEY]: queue });
      return { ok: true, queue };
    }
    if (msg.type === "od.bgQueue.resume") {
      clearBgTimers(); bgDispatchedSig = "";
      const { queue } = await loadBgState();
      if (!queue) return { ok: false, error: "No queue" };
      queue.active = true; queue.paused = false; delete queue.halted; queue.nextRunAt = 0; queue.tickSeq = (queue.tickSeq || 0) + 1;
      await chrome.storage.local.set({ [QKEY]: queue });
      runBgConnectTick();
      return { ok: true, queue };
    }
    if (msg.type === "od.bgQueue.nextNow") {
      clearBgTimers(); bgDispatchedSig = "";
      const { queue } = await loadBgState();
      if (!queue || !queue.active) return { ok: false, error: "No active queue" };
      queue.paused = false; queue.nextRunAt = 0;
      await chrome.storage.local.set({ [QKEY]: queue });
      runBgConnectTick();
      return { ok: true, queue };
    }
    if (msg.type === "od.bgQueue.skip") {
      clearBgTimers(); bgDispatchedSig = "";
      const { queue } = await loadBgState();
      if (!queue) return { ok: false, error: "No queue" };
      queue.skipped = Array.isArray(queue.skipped) ? queue.skipped : [];
      if (queue.currentLeadId) queue.skipped.push({ id: queue.currentLeadId, reason: "Skipped by user" });
      queue.i = (queue.i || 0) + 1; queue.active = true; queue.paused = false; queue.nextRunAt = 0; queue.tickSeq = (queue.tickSeq || 0) + 1;
      await chrome.storage.local.set({ [QKEY]: queue });
      runBgConnectTick();
      return { ok: true, queue };
    }
    if (msg.type === "od.bgQueue.stop") {
      clearBgTimers();
      const { queue } = await loadBgState();
      if (queue && queue.bgTabId != null) await release(queue.bgTabId);
      await chrome.storage.local.remove(QKEY);
      return { ok: true };
    }
    if (msg.type === "od.bgQueue.setMode") {
      const { queue } = await loadBgState();
      if (!queue) return { ok: false, error: "No queue" };
      if (msg.connectMode) queue.connectMode = msg.connectMode;
      await chrome.storage.local.set({ [QKEY]: queue });
      return { ok: true, queue };
    }
    if (msg.type === "od.bgQueue.focus") {
      const { queue } = await loadBgState();
      if (!queue || queue.bgTabId == null) return { ok: false, error: "No background tab open" };
      const t = await chrome.tabs.update(queue.bgTabId, { active: true });
      if (t && t.windowId != null) await chrome.windows.update(t.windowId, { focused: true });
      return { ok: true };
    }
    if (tabId == null) return { ok: false, error: "no tab" };
    if (msg.type === "od.move") return glide(tabId, msg);
    if (msg.type === "od.press") return press(tabId, msg);
    if (msg.type === "od.bgTrustedClick") return bgTrustedClick(tabId, msg);
    if (msg.type === "od.release") { await release(tabId); return { ok: true }; }
    return { ok: false, error: "unknown request" };
  })().then(reply, e => reply({ ok: false, error: String((e && e.message) || e) }));
  return true; // answer comes later
});
