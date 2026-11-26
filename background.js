importScripts("humanpointer.js");
const open = () => chrome.tabs.create({ url: chrome.runtime.getURL("app.html") });
chrome.action.onClicked.addListener(open);
chrome.runtime.onInstalled.addListener(d => { if (d.reason === "install") open(); });

// ---------- human-like pointer ----------
// Only used when "Human-like pointer" is on in the panel. It tells the page, through Chrome's debugger,
// that a real mouse moved and clicked. Chrome shows a yellow "debugging" bar while this is attached.
const tabs = new Map(); // tabId -> { pos, plan, timer }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const cdp = (tabId, method, params) => chrome.debugger.sendCommand({ tabId }, method, params);
const mouse = (tabId, p) => cdp(tabId, "Input.dispatchMouseEvent", Object.assign({ pointerType: "mouse" }, p));

function arm(tabId) { const s = tabs.get(tabId); if (!s) return; clearTimeout(s.timer); s.timer = setTimeout(() => release(tabId), 25000); }
async function release(tabId) { const s = tabs.get(tabId); if (!s) return; clearTimeout(s.timer); tabs.delete(tabId); try { await chrome.debugger.detach({ tabId }); } catch (e) { /* already gone */ } }
async function ensure(tabId) {
  let s = tabs.get(tabId);
  if (!s) { await chrome.debugger.attach({ tabId }, "1.3"); s = { pos: null, plan: null, timer: null }; tabs.set(tabId, s); }
  arm(tabId); return s;
}
chrome.debugger.onDetach.addListener((src, reason) => {
  if (src.tabId == null) return;
  tabs.delete(src.tabId);
  if (reason === "canceled_by_user") chrome.tabs.sendMessage(src.tabId, { type: "od.detached" }).catch(() => {});
});
chrome.tabs.onRemoved.addListener(id => tabs.delete(id));

async function glide(tabId, msg) {
  const s = await ensure(tabId);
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
  return { ok: true, x: s.pos.x, y: s.pos.y, fx: plan.moves[0].x, fy: plan.moves[0].y };
}
async function press(tabId, msg) {
  const s = tabs.get(tabId); if (!s || !s.plan) return { ok: false, error: "the pointer was not in place" };
  await mouse(tabId, { type: "mousePressed", x: msg.x, y: msg.y, button: "left", buttons: 1, clickCount: 1 });
  await sleep(s.plan.hold);
  await mouse(tabId, { type: "mouseReleased", x: msg.x, y: msg.y, button: "left", buttons: 0, clickCount: 1 });
  s.pos = { x: msg.x, y: msg.y }; s.plan = null; arm(tabId);
  return { ok: true };
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (!msg || typeof msg.type !== "string" || msg.type.indexOf("od.") !== 0) return;
  const tabId = sender.tab && sender.tab.id;
  (async () => {
    if (msg.type === "od.attach") { const had = tabId != null && tabs.has(tabId); if (tabId == null) return { ok: false, error: "no tab" }; await ensure(tabId); return { ok: true, fresh: !had }; }
    if (msg.type === "od.ping") return { ok: !!(chrome.debugger && chrome.debugger.attach) };
    // A hidden tab's own timers are slowed by Chrome (down to once a minute). Waiting here is not.
    if (msg.type === "od.sleep") { await sleep(Math.max(0, Math.min(+msg.ms || 0, 120000))); return { ok: true }; }
    if (msg.type === "od.keep") { if (tabId != null) { try { await chrome.tabs.update(tabId, { autoDiscardable: !msg.on }); } catch (e) { /* ignore */ } } return { ok: true }; } // stop Chrome unloading the queue tab to save memory
    if (tabId == null) return { ok: false, error: "no tab" };
    if (msg.type === "od.move") return glide(tabId, msg);
    if (msg.type === "od.press") return press(tabId, msg);
    if (msg.type === "od.release") { await release(tabId); return { ok: true }; }
    return { ok: false, error: "unknown request" };
  })().then(reply, e => reply({ ok: false, error: String((e && e.message) || e) }));
  return true; // answer comes later
});
