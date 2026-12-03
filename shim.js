// Keeps the CRM's localStorage and chrome.storage.local in sync, so the LinkedIn panel and the CRM share one dataset.
// Each CRM tab remembers the last value it saw ("mine") and tags writes with the owning campaign ID ("outreachDesk.dbCamp")
// so switching campaigns in one tab never makes another tab overwrite a different campaign's folder.
(() => {
const KEY = "outreachDesk.v2", CAMP_KEY = "outreachDesk.dbCamp";
const rawSet = Storage.prototype.setItem;
let mine = localStorage.getItem(KEY), seq = 0;
Storage.prototype.setItem = function (k, v) {
  rawSet.call(this, k, v);
  if (k === KEY) {
    seq++;
    mine = v;
    const cid = localStorage.getItem(CAMP_KEY) || "";
    chrome.storage.local.set({ [KEY]: v, [CAMP_KEY]: cid });
  }
};
chrome.storage.onChanged.addListener(async (c, a) => {
  if (a !== "local" || !c[KEY]) return;
  const v = c[KEY].newValue;
  if (v === undefined || v === mine) return;
  const mySeq = ++seq;
  let incomingCamp = c[CAMP_KEY] ? (c[CAMP_KEY].newValue || "") : null;
  if (incomingCamp === null) {
    const r = await chrome.storage.local.get([KEY, CAMP_KEY]);
    if (mySeq !== seq) return;
    if (r[KEY] !== undefined && r[KEY] !== v) return;
    incomingCamp = r[CAMP_KEY] || "";
  }
  if (v === mine) return;
  mine = v;
  rawSet.call(localStorage, CAMP_KEY, incomingCamp);
  rawSet.call(localStorage, KEY, v);
  window.dispatchEvent(new CustomEvent("outreach-external", { detail: { campId: incomingCamp } }));
});
chrome.storage.local.get([KEY, CAMP_KEY]).then(r => {
  if (r[KEY]) {
    mine = r[KEY];
    rawSet.call(localStorage, KEY, r[KEY]);
    if (r[CAMP_KEY] !== undefined) rawSet.call(localStorage, CAMP_KEY, r[CAMP_KEY] || "");
  } else {
    const local = localStorage.getItem(KEY);
    if (local) {
      mine = local;
      chrome.storage.local.set({ [KEY]: local, [CAMP_KEY]: localStorage.getItem(CAMP_KEY) || "" });
    }
  }
  const s = document.createElement("script"); s.src = "app.js"; document.body.appendChild(s);
});
})();
