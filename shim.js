// Keeps the CRM's localStorage and chrome.storage.local in sync, so the LinkedIn panel and the CRM share one dataset.
// Each CRM tab remembers the last value it saw ("mine"), so several CRM tabs all hear about every change
// (comparing against localStorage alone made only the first tab notice, and the others kept stale data).
(() => {
const KEY = "outreachDesk.v2";
const rawSet = Storage.prototype.setItem;
let mine = localStorage.getItem(KEY);
Storage.prototype.setItem = function (k, v) { rawSet.call(this, k, v); if (k === KEY) { mine = v; chrome.storage.local.set({ [KEY]: v }); } };
chrome.storage.onChanged.addListener((c, a) => {
  if (a !== "local" || !c[KEY]) return;
  const v = c[KEY].newValue;
  if (v === undefined || v === mine) return;
  mine = v;
  rawSet.call(localStorage, KEY, v);
  window.dispatchEvent(new Event("outreach-external"));
});
chrome.storage.local.get(KEY).then(r => {
  if (r[KEY]) { mine = r[KEY]; rawSet.call(localStorage, KEY, r[KEY]); }
  else { const local = localStorage.getItem(KEY); if (local) { mine = local; chrome.storage.local.set({ [KEY]: local }); } }
  const s = document.createElement("script"); s.src = "app.js"; document.body.appendChild(s);
});
})();
