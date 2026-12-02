// Outreach Desk · profile reading helpers.
// Reads the LinkedIn profile you have open. It never clicks, types or sends anything.
// Pure text parsing plus one DOM collector, so the parsing can be tested without a browser.
(function (root) {
"use strict";

const VERSION = "2.2.0";

// ---------- countries (same table as the CRM, plus a wider list so more countries are recognised) ----------
const CRM_TABLE = "Australia|AU|Australia/Sydney|Australian|AU;New Zealand|NZ|Pacific/Auckland|New Zealand|NZ;South Africa|ZA|Africa/Johannesburg|South African|ZA;Saudi Arabia|SA|Asia/Riyadh|Saudi|KSA;United Arab Emirates|AE|Asia/Dubai|Emirati|UAE,Dubai;Qatar|QA|Asia/Qatar|Qatari|;Kuwait|KW|Asia/Kuwait|Kuwaiti|;Bahrain|BH|Asia/Bahrain|Bahraini|;Oman|OM|Asia/Muscat|Omani|;Egypt|EG|Africa/Cairo|Egyptian|;Kenya|KE|Africa/Nairobi|Kenyan|;Nigeria|NG|Africa/Lagos|Nigerian|;Morocco|MA|Africa/Casablanca|Moroccan|;Turkey|TR|Europe/Istanbul|Turkish|;Israel|IL|Asia/Jerusalem|Israeli|;India|IN|Asia/Kolkata|Indian|IN;Pakistan|PK|Asia/Karachi|Pakistani|;Sri Lanka|LK|Asia/Colombo|Sri Lankan|;Singapore|SG|Asia/Singapore|Singaporean|SG;Malaysia|MY|Asia/Kuala_Lumpur|Malaysian|;Indonesia|ID|Asia/Jakarta|Indonesian|;Philippines|PH|Asia/Manila|Filipino|;Hong Kong|HK|Asia/Hong_Kong|Hong Kong|HK;Japan|JP|Asia/Tokyo|Japanese|;South Korea|KR|Asia/Seoul|Korean|Korea;China|CN|Asia/Shanghai|Chinese|;United Kingdom|GB|Europe/London|British|UK,England;Ireland|IE|Europe/Dublin|Irish|;Germany|DE|Europe/Berlin|German|;France|FR|Europe/Paris|French|;Netherlands|NL|Europe/Amsterdam|Dutch|Holland;Spain|ES|Europe/Madrid|Spanish|;Italy|IT|Europe/Rome|Italian|;Switzerland|CH|Europe/Zurich|Swiss|;United States|US|America/New_York|American|USA,US;Canada|CA|America/Toronto|Canadian|";
const EXTRA_COUNTRIES = "Afghanistan,Albania,Algeria,Andorra,Angola,Argentina,Armenia,Austria,Azerbaijan,Bahamas,Bangladesh,Barbados,Belarus,Belgium,Belize,Bhutan,Bolivia,Bosnia and Herzegovina,Botswana,Brazil,Brunei,Bulgaria,Cambodia,Cameroon,Chile,Colombia,Costa Rica,Croatia,Cuba,Cyprus,Czechia,Denmark,Dominican Republic,Ecuador,El Salvador,Estonia,Ethiopia,Fiji,Finland,Georgia,Ghana,Greece,Guatemala,Guyana,Haiti,Honduras,Hungary,Iceland,Iran,Iraq,Ivory Coast,Jamaica,Jordan,Kazakhstan,Kosovo,Kyrgyzstan,Laos,Latvia,Lebanon,Libya,Liechtenstein,Lithuania,Luxembourg,Maldives,Malta,Mauritius,Mexico,Moldova,Monaco,Mongolia,Montenegro,Mozambique,Myanmar,Namibia,Nepal,Nicaragua,North Macedonia,Norway,Panama,Papua New Guinea,Paraguay,Peru,Poland,Portugal,Romania,Russia,Rwanda,Senegal,Serbia,Slovakia,Slovenia,Somalia,Sudan,Suriname,Sweden,Syria,Taiwan,Tajikistan,Tanzania,Thailand,Trinidad and Tobago,Tunisia,Turkmenistan,Uganda,Ukraine,Uruguay,Uzbekistan,Venezuela,Vietnam,Yemen,Zambia,Zimbabwe".split(",");
const EXTRA_ALIASES = { "turkiye": "Turkey", "czech republic": "Czechia", "russian federation": "Russia", "viet nam": "Vietnam", "cote d ivoire": "Ivory Coast", "republic of ireland": "Ireland", "the netherlands": "Netherlands", "great britain": "United Kingdom", "scotland": "United Kingdom", "wales": "United Kingdom", "northern ireland": "United Kingdom", "united states of america": "United States", "america": "United States", "hong kong sar": "Hong Kong", "republic of korea": "South Korea", "burma": "Myanmar", "macedonia": "North Macedonia" };

const norm = s => String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const COUNTRIES = CRM_TABLE.split(";").map(r => { const p = r.split("|"); return { name: p[0], code: p[1], tz: p[2], dem: p[3], al: (p[4] || "").split(",").filter(Boolean) }; });
const COUNTRY_KEY = new Map();
COUNTRIES.forEach(c => { COUNTRY_KEY.set(norm(c.name), c.name); c.al.forEach(a => COUNTRY_KEY.set(norm(a), c.name)); });
EXTRA_COUNTRIES.forEach(n => { if (!COUNTRY_KEY.has(norm(n))) COUNTRY_KEY.set(norm(n), n); });
Object.keys(EXTRA_ALIASES).forEach(a => COUNTRY_KEY.set(norm(a), EXTRA_ALIASES[a]));
const canonCountry = s => COUNTRY_KEY.get(norm(s).replace(/^the /, "")) || "";
const countryInfo = name => { const n = canonCountry(name); return COUNTRIES.find(c => c.name === n) || null; };
const countryNames = () => [...new Set([...COUNTRIES.map(c => c.name), ...EXTRA_COUNTRIES])];

// ---------- classification (same rules as the CRM's smart import) ----------
const CLS_RULES = [["Enterprise App & ERP",/\b(erp|sap|salesforce|crm|dynamics 365|netsuite|odoo|sage|workday|infor|syspro|epicor|business central|oracle fusion)\b/g],["Business Automation",/\b(automation|low[- ]?code|no[- ]?code|power platform|power apps|power automate|uipath|rpa|robotic process|workflow|servicenow|zapier|mulesoft)\b/g],["Cloud Hyperscaler",/\b(cloud|aws|amazon web services|azure|gcp|google cloud|devops|kubernetes|cloud migration|managed services?|msp|hosting|iaas|landing zone)\b/g],["Data AI & Analytics",/\b(data|analytics|business intelligence|ai|artificial intelligence|machine learning|power bi|snowflake|databricks|big data|data warehouse|tableau)\b/g],["Cybersecurity & Networking",/\b(cyber ?security|security|firewall|network(?:ing)?|soc|siem|penetration|zero trust|infosec|vpn|sd-wan)\b/g],["Infrastructure & Storage",/\b(infrastructure|hardware|servers?|storage|data ?cent(?:er|re)s?|vmware|dell|hpe|netapp|backup|hyperconverged|colocation)\b/g],["Modern Workplace",/\b(microsoft 365|office 365|m365|modern workplace|workplace|collaboration|google workspace|intune|endpoint|help ?desk|exchange online|microsoft teams|sharepoint)\b/g]];
const CLASS_SEQ = { "Enterprise App & ERP": "app", "Business Automation": "auto", "Cloud Hyperscaler": "msp", "Data AI & Analytics": "data", "Cybersecurity & Networking": "sec", "Infrastructure & Storage": "infra", "Modern Workplace": "work" };
const CLASS_NAMES = Object.keys(CLASS_SEQ);
// One generic word on its own ("ai", "data") is not enough to call a classification.
const WEAK_WORDS = new Set(["ai", "data", "security", "network", "networking", "workflow", "workplace", "collaboration", "backup", "storage", "hardware", "server", "servers", "crm", "sage", "soc", "infrastructure", "dell"]);
function guessClass(text) {
  const t = " " + String(text || "").toLowerCase().replace(/\b(sales|service|marketing|experience|commerce|communications|financial services|health|revenue|nonprofit|data|industries|field service|manufacturing|loyalty) cloud\b/g, " salesforce ") + " ";
  const scores = CLS_RULES.map(([k, re]) => {
    const words = new Set((t.match(re) || []).map(x => x.trim()));
    return { k, n: words.size, strong: [...words].some(w => !WEAK_WORDS.has(w)) };
  }).sort((a, b) => b.n - a.n);
  const top = scores[0], second = scores[1];
  if (!top || top.n === 0 || (top.n < 2 && !top.strong)) return { eco: "", seq: "", weak: true };
  return { eco: top.k, seq: CLASS_SEQ[top.k] || "", weak: top.n - second.n < 1 };
}

// ---------- company matching (same cleaning as the CRM) ----------
const normCo = n => String(n || "").toLowerCase().replace(/\s*\([^)]*\)\s*/g, " ").replace(/\b(proprietary limited|proprietary|pty ltd|pty|ltd|limited|inc|llc|llp|gmbh|corporation|corp|plc|pvt|est|co|company)\b\.?/g, " ").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
function matchCompany(companies, name) {
  const p = normCo(name); if (!p) return null;
  const keys = (companies || []).map(c => [normCo(c.name), c]).filter(k => k[0]);
  const hit = keys.find(k => k[0] === p) || keys.find(k => k[0].length >= 4 && (p.startsWith(k[0] + " ") || k[0].startsWith(p + " ")));
  return hit ? hit[1] : null;
}
const slugFromUrl = u => { const m = String(u || "").match(/linkedin\.com\/in\/([^/?#]+)/i); if (!m) return ""; try { return decodeURIComponent(m[1]).toLowerCase(); } catch (e) { return m[1].toLowerCase(); } };
function findDuplicate(leads, name, company, slug) {
  const n = norm(name), c = normCo(company); if (!n || !c) return null;
  return (leads || []).find(l => norm([l.firstName, l.lastName].filter(Boolean).join(" ")) === n && normCo(l.company) === c && slugFromUrl(l.linkedin) !== slug) || null;
}

// ---------- small text helpers ----------
const BUTTON_WORDS = new Set(["message", "pending", "more", "connect", "follow", "following", "unfollow", "withdraw", "resources", "save in sales navigator", "view in sales navigator", "send profile in a message", "add profile section", "enhance profile", "open to", "contact info", "get introduced", "request introduction", "inmail", "try premium", "premium", "show all", "see all", "visit my website", "book an appointment", "view my services", "get in touch"]);
const isButtonLine = l => BUTTON_WORDS.has(String(l).trim().toLowerCase());
const isStatLine = l => /^\d[\d,.]*\+?\s*(connections?|followers?)$/i.test(l);
const isMutual = l => /mutual connection|^followed by\b/i.test(l);
const isPronoun = l => /^\(?\s*(he|she|they|him|her|them|it)\s*\/\s*(him|her|them|his|hers|theirs|its)\s*\)?$/i.test(l);
const isBadge = l => /^(premium|verified|open to work|#opentowork|hiring|providing services|she\/her|he\/him)$/i.test(l);
const SCHOOL_RX = /\b(universit(y|ies|é|ät)|universidad|universidade|college|school|institute|institution|academy|polytechnic|faculty|campus|seminary|hochschule)\b/i;
const isSchoolName = s => SCHOOL_RX.test(String(s || ""));
const UI_NAME_RX = /^(skip to|home$|my network|jobs$|messaging|notifications|me$|for business|try |sign in|join now|linkedin|unknown|open to|hiring|#opentowork|provides services|looking for|premium|view |show |see |message$|connect$|follow$|more$|pending$|contact info)/i;

function parseDegree(line) {
  const m = String(line).match(/^[·•\s]*(1st|2nd|3rd)\+?(?:\s*degree connection)?[\s·•]*$/i);
  return m ? m[1].toLowerCase() : "";
}
function cleanName(s) {
  s = String(s || "").replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
  s = s.split(",")[0].trim();
  s = s.replace(/^(dr|mr|mrs|ms|miss|prof|professor|eng|sir)\.?\s+/i, "").trim();
  if (!s || s.length < 2 || s.length > 60) return "";
  if (UI_NAME_RX.test(s)) return "";
  if (/[0-9|•·@:/\\]/.test(s)) return "";
  if (!/\p{L}/u.test(s)) return "";
  if (s.split(" ").length > 6) return "";
  if (/\b(connections?|followers?)\b/i.test(s)) return "";
  return s;
}
function cleanDocTitle(t) {
  let s = String(t || "").replace(/\s+/g, " ").trim();
  s = s.replace(/^\(\d+\+?\)\s*/, "");
  s = s.replace(/\s*[|\-–—]\s*LinkedIn\s*$/i, "");
  s = s.split(/\s+[-–—|]\s+/)[0];
  return cleanName(s);
}
function cleanCompany(s) {
  s = String(s || "").replace(/\s+logo$/i, "").replace(/^current company:?\s*/i, "").replace(/\s+/g, " ").trim();
  if (!s || s.length < 2 || s.length > 80) return "";
  if (!/\p{L}/u.test(s)) return "";
  if (isButtonLine(s) || isStatLine(s) || /^(show|see|view)\b/i.test(s)) return "";
  return s;
}
const companyFromAria = a => { const m = /^current company:?\s*(.+?)(?:\.\s+(?:click|tap|press)\b.*)?$/i.exec(String(a || "").trim()); return m ? m[1].trim() : ""; };
function companyFromHeadline(h) {
  const m = String(h || "").match(/(?:\bat\b|@)\s*([^|•·–—]+?)(?=\s*(?:[|•·]|\s[–—-]\s)|$)/i);
  if (!m) return "";
  let c = m[1].split(/,\s+(?!inc\b|llc\b|ltd\b|pty\b|gmbh\b|corp\b)/i)[0].trim();
  if (!/^[\p{Lu}0-9]/u.test(c) || c.length > 60) return "";
  return cleanCompany(c);
}
function roleFromHeadline(h) {
  let r = String(h || "").split(/\s+(?:at|@)\s+|\s*@\s*|\s*[|•·]\s*|\s+[–—]\s+|\s+-\s+/i)[0].trim().replace(/[,;]+$/, "");
  if (r.length > 80) r = r.slice(0, 80).replace(/\s+\S*$/, "");
  return r;
}
const splitName = full => { const t = String(full || "").trim().split(/\s+/).filter(Boolean); return { first: t.shift() || "", last: t.join(" ") }; };

function normLines(input) {
  const raw = Array.isArray(input) ? input : String(input || "").split(/\r?\n/);
  const out = [];
  for (let l of raw) {
    l = String(l).replace(/[\u200b-\u200d\ufeff]/g, "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
    if (!l || /^[·•|\-–—]+$/.test(l)) continue;
    if (out.length && out[out.length - 1].toLowerCase() === l.toLowerCase()) continue; // LinkedIn repeats some lines for screen readers
    out.push(l);
  }
  return out;
}

function splitCountry(location) {
  const parts = String(location || "").split(",").map(s => s.trim()).filter(Boolean);
  if (!parts.length) return { country: "", guess: false };
  const last = parts[parts.length - 1].replace(/\s*\(.*?\)\s*$/, "");
  const c = canonCountry(last);
  if (c) return { country: c, guess: false };
  if (parts.length >= 3) return { country: last, guess: true }; // "City, Region, Country" with a country we don't know
  return { country: "", guess: false };
}
const looksLikeLocation = l => l.length <= 90 && (/\b(area|region|metropolitan)\b/i.test(l) || (l.includes(",") && !!splitCountry(l).country));

// ---------- the line parser (works on top-card lines or on pasted text) ----------
function parseLines(input) {
  const lines = normLines(input);
  const r = { lines, name: "", degree: "", headline: "", location: "", country: "", countryGuess: false, company: "", status: "none", connections: "", buttons: [], entities: [], canConnect: false, canMessage: false, locIdx: -1, nameIdx: -1 };

  // 1. The location sits right before "Contact info".
  let locIdx = -1, boundary = -1;
  const ci = lines.findIndex(l => /contact info\s*$/i.test(l));
  if (ci >= 0) {
    const before = lines[ci].replace(/\s*[·•|]?\s*contact info\s*$/i, "").trim();
    if (before) { locIdx = ci; r.location = before; }
    else if (ci > 0 && looksLikeLocation(lines[ci - 1])) { locIdx = ci - 1; r.location = lines[ci - 1]; }
    boundary = locIdx >= 0 ? locIdx : ci;
  } else {
    for (let i = 1; i < Math.min(lines.length, 12); i++) if (looksLikeLocation(lines[i])) { locIdx = i; r.location = lines[i]; boundary = i; break; }
  }
  r.locIdx = locIdx;
  const sc = splitCountry(r.location); r.country = sc.country; r.countryGuess = sc.guess;

  // 2. Name: the first sensible line at the top (the degree may sit on the same line).
  const limit = boundary >= 0 ? boundary : Math.min(lines.length, 8);
  for (let i = 0; i < limit; i++) {
    const l = lines[i];
    if (parseDegree(l) || isButtonLine(l) || isStatLine(l)) continue;
    const nd = l.match(/^(.*?)\s*[·•]\s*(1st|2nd|3rd)\+?$/i);
    const n = cleanName(nd ? nd[1] : l);
    if (n) { r.name = n; r.nameIdx = i; if (nd) r.degree = nd[2].toLowerCase(); break; }
  }
  // 3. Degree: a "· 3rd" line close to the name.
  if (!r.degree) for (let i = Math.max(r.nameIdx, 0); i < Math.min(lines.length, Math.max(r.nameIdx, 0) + 4); i++) { const d = parseDegree(lines[i]); if (d) { r.degree = d; break; } }

  // 4. Headline: the text block above the location (or the first block under the name when there is no location).
  const hStart = r.nameIdx + 1, hEnd = boundary >= 0 ? boundary : Math.min(lines.length, hStart + 6);
  let head = "";
  for (let i = hStart; i < hEnd; i++) {
    const l = lines[i];
    if (parseDegree(l) || isPronoun(l) || isBadge(l) || isButtonLine(l) || isStatLine(l) || isMutual(l) || l === r.name) continue;
    if (boundary >= 0) head = l; else { head = l; break; }
  }
  r.headline = head;

  // 5. Under the location: buttons, stats and the company / school names.
  const afterFrom = locIdx >= 0 ? locIdx + 1 : (ci >= 0 ? ci + 1 : hStart);
  for (const l of lines.slice(afterFrom)) {
    if (isStatLine(l)) { r.connections = r.connections || l; continue; }
    if (isButtonLine(l)) { r.buttons.push(l); continue; }
    if (/^(about|activity|experience|education|featured|highlights|skills|analytics|suggested for you|people also viewed|people you may know|people similar to|more profiles for you|interests|recommendations|licenses|projects|languages)\b/i.test(l)) break;
    if (isMutual(l) || parseDegree(l) || isPronoun(l) || isBadge(l) || l === r.headline || l === r.name) continue;
    if (r.entities.length < 4 && l.length <= 90 && !/[.!?]$/.test(l)) r.entities.push(l);
  }
  const lower = r.buttons.map(b => b.toLowerCase());
  r.status = lower.includes("pending") ? "pending" : (r.degree === "1st" ? "connected" : "none");
  r.canConnect = lower.includes("connect");
  r.canMessage = lower.includes("message");
  r.company = (r.entities.map(cleanCompany).find(e => e && !isSchoolName(e))) || "";
  return r;
}

// ---------- combine every signal into one answer ----------
const sameish = (a, b) => { a = norm(a); b = norm(b); return !!a && !!b && (a === b || a.includes(b) || b.includes(a)); };

function combine(c) {
  c = c || {};
  const p = parseLines(c.lines || []);
  const notes = [], sources = {};
  const res = {
    name: "", firstName: "", lastName: "", headline: p.headline, role: "", location: p.location, country: p.country, countryGuess: p.countryGuess,
    company: "", degree: p.degree, status: p.status, canConnect: p.canConnect, canMessage: p.canMessage, connections: p.connections,
    sources, notes, missing: [], companySource: "", lines: p.lines, buttons: p.buttons
  };

  // Name: page title, top card, h1. If one disagrees with the other two, go with the two that agree.
  // If LinkedIn is still showing the previous profile (stale page), the page title is stale too, so don't trust it.
  const stale = !!(c.contactStale && !c.cardFound);
  if (stale) notes.push("The page is still showing the previous profile. Wait a moment, then read again.");
  const cands = [["page title", stale ? "" : cleanDocTitle(c.docTitle)], ["top card", p.name], ["h1", stale ? "" : cleanName(c.h1)]].filter(x => x[1]);
  let best = null, bestAgree = -1;
  cands.forEach(x => { const agree = cands.filter(y => y !== x && sameish(x[1], y[1])).length; if (agree > bestAgree) { best = x; bestAgree = agree; } });
  if (best) {
    res.name = best[1]; sources.name = best[0];
    if (cands.length > 1 && bestAgree === 0) notes.push("The page title, top card and h1 gave different names. Check the name.");
  }
  if (best && cands.length === 1 && best[0] === "page title" && !stale) {
    const slugTokens = norm(c.slug || "");
    const looksRight = !slugTokens || norm(best[1]).split(" ").some(w => w.length >= 2 && slugTokens.includes(w));
    notes.push(looksRight ? "Only the page title gave a name, because the top card was not found. Check it." : "Only the page title gave a name, and it does not match the web address. The page may still be loading. Check it.");
  }
  if (c.onMainPage === false && !c.cardFound) notes.push("This looks like a sub-page of the profile. Open the main profile page, then read again.");
  const nm = splitName(res.name); res.firstName = nm.first; res.lastName = nm.last;

  // Buttons collected from the page (text or aria-label).
  (c.buttons || []).forEach(b => {
    const t = (b.text || "").trim(), a = (b.aria || "").trim();
    if (/^pending\b/i.test(t) || /^pending\b/i.test(a)) res.status = "pending";
    if (/^connect$/i.test(t) || /^invite .+ to connect/i.test(a)) res.canConnect = true;
    if (/^message$/i.test(t) || /^message\b/i.test(a)) res.canMessage = true;
  });
  if (res.status !== "pending" && res.degree === "1st") res.status = "connected";

  // Company: company link, then the "Current company" label, then top-card text, then "at X" in the headline.
  let company = "", csrc = "";
  for (const k of (c.companyLinks || [])) {
    const n = cleanCompany(k.text || companyFromAria(k.aria) || k.alt || k.parentText);
    if (n && !isSchoolName(n)) { company = n; csrc = "company link"; break; }
  }
  if (!company) { const n = cleanCompany(companyFromAria(c.currentCompanyAria)); if (n) { company = n; csrc = "current company label"; } }
  if (!company && p.company) { company = p.company; csrc = "top card text"; }
  if (!company) { const n = companyFromHeadline(p.headline); if (n && !isSchoolName(n)) { company = n; csrc = "headline"; } }
  res.company = company; res.companySource = csrc; if (csrc) sources.company = csrc;
  if (!company && ((c.schoolLinks || []).length || p.entities.some(isSchoolName))) notes.push("Only a school was found, no current company.");

  if (res.country) sources.country = "top card";
  if (res.headline) sources.headline = "top card";
  res.role = roleFromHeadline(res.headline);

  ["name", "company", "country"].forEach(k => { if (!res[k]) res.missing.push(k); });
  return res;
}
const fromText = text => { const r = combine({ lines: normLines(text), docTitle: "", h1: "", buttons: [], companyLinks: [], schoolLinks: [] }); r.pasted = true; return r; };

// ---------- finds the main profile card (never the "People similar to" cards) ----------
function findCard(doc, slug, mainEl) {
  const res = { card: null, anchor: null, stale: false, contactVia: "", cardVia: "" };
  const main = mainEl || doc.querySelector("main") || doc.body;
  if (!main) return res;
  const vis = el => !!el && el.getClientRects().length > 0;
  // The "Contact info" link sits in the main card on every profile, so we walk up from it.
  let anchor = null;
  for (const a of main.querySelectorAll('a[href*="/overlay/contact-info"]')) {
    const m = (a.getAttribute("href") || "").match(/\/in\/([^/?#]+)/i);
    let other = "";
    if (m) { try { other = decodeURIComponent(m[1]).toLowerCase(); } catch (e) { other = m[1].toLowerCase(); } }
    if (other && slug && other !== slug) { res.stale = true; continue; } // the page still shows the previous profile
    if (vis(a)) { anchor = a; res.contactVia = "link"; break; }
  }
  if (!anchor && !res.stale) {
    const tw = doc.createTreeWalker(main, 4);
    let n;
    while ((n = tw.nextNode())) {
      if (/^\s*contact info\s*$/i.test(n.nodeValue || "") && vis(n.parentElement)) { anchor = n.parentElement; res.contactVia = "text"; break; }
    }
  }
  
  let card = null;
  if (anchor) {
    const tooBig = el => (el.innerText || "").length > 3000;
    card = anchor.closest("section");
    if (card && !tooBig(card)) res.cardVia = "section";
    else {
      card = null;
      let el = anchor.parentElement, best = null;
      for (let i = 0; i < 12 && el && el !== main && el !== doc.body; i++, el = el.parentElement) {
        const n = (el.innerText || "").length;
        if (n >= 60 && n <= 2500) best = el;
        if (n > 2500) break;
      }
      card = best || anchor.parentElement; res.cardVia = "climb";
    }
  } else if (!res.stale) { // no Contact info link at all: last resort is the section around the h1
    const h = main.querySelector("h1");
    if (h && h.closest("section")) { card = h.closest("section"); res.cardVia = "h1 section"; }
  }
  res.anchor = anchor; res.card = card;
  return res;
}

// ---------- DOM collector (browser only). Looks at the main profile card, never at the side cards. ----------
function collect(doc, slug) {
  const out = { docTitle: doc.title || "", h1: "", lines: [], buttons: [], companyLinks: [], schoolLinks: [], currentCompanyAria: "", cardFound: false, cardVia: "", contactLink: false, contactVia: "", contactStale: false, dialogOpen: false, onMainPage: true, path: "", slug: slug || "" };
  const win = doc.defaultView || root;
  const vis = el => !!el && el.getClientRects().length > 0;
  const clean = s => String(s || "").replace(/[\u200b-\u200d\ufeff]/g, "").replace(/\s+/g, " ").trim();
  try { out.path = win.location.pathname; out.onMainPage = /^\/in\/[^/]+\/?$/.test(out.path); } catch (e) { /* ignore */ }
  const main = doc.querySelector("main") || doc.body;
  if (!main) return out;
  try { out.dialogOpen = [...doc.querySelectorAll('[role="dialog"], dialog[open]')].some(vis); } catch (e) { /* ignore */ }

  const found = findCard(doc, slug, main);
  const card = found.card;
  out.contactStale = found.stale; out.contactLink = !!found.anchor; out.contactVia = found.contactVia; out.cardVia = found.cardVia;
  const h1 = (card && card.querySelector("h1")) || main.querySelector("h1");
  if (h1) out.h1 = clean(h1.innerText || h1.textContent);
  if (!card) return out;
  out.cardFound = true;

  out.lines = String(card.innerText || "").split("\n");
  const seen = new Set();
  card.querySelectorAll('button, a[role="button"], [role="button"], a').forEach(b => {
    if (!vis(b)) return;
    const tag = b.tagName.toLowerCase(), text = clean(b.innerText || b.textContent), aria = clean(b.getAttribute("aria-label") || "");
    if (tag === "a" && b.getAttribute("role") !== "button" && text.length > 24) return;
    if (!text && !aria) return;
    const k = tag + "|" + text + "|" + aria;
    if (seen.has(k)) return; seen.add(k);
    out.buttons.push({ tag, text, aria: aria.slice(0, 90) });
  });
  out.buttons = out.buttons.slice(0, 24);
  const linkInfo = a => { const img = a.querySelector("img"), par = a.parentElement; return { href: (a.getAttribute("href") || "").slice(0, 120), text: clean((a.innerText || "").split("\n")[0]), aria: clean(a.getAttribute("aria-label") || ""), alt: clean((img && img.alt) || ""), parentText: clean(((par && par.innerText) || "").split("\n")[0]) }; };
  card.querySelectorAll('a[href*="/company/"]').forEach(a => { if (vis(a)) out.companyLinks.push(linkInfo(a)); });
  card.querySelectorAll('a[href*="/school/"]').forEach(a => { if (vis(a)) out.schoolLinks.push(linkInfo(a)); });
  const ca = card.querySelector('[aria-label^="Current company" i]');
  if (ca) out.currentCompanyAria = clean(ca.getAttribute("aria-label"));
  return out;
}

// ---------- the short report behind "Copy what I see" ----------
function report(c, r, extra) {
  c = c || {}; r = r || {}; extra = extra || {};
  const yn = v => v ? "yes" : "no";
  const cut = (s, n) => { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
  const L = [];
  L.push("Outreach Desk report · extension v" + VERSION + (extra.at ? " · " + extra.at : ""));
  L.push("Page: " + (c.onMainPage === false ? "NOT the main profile page (" + cut(c.path, 40) + ")" : "main profile page") + " · tab visible: " + yn(extra.visible !== false));
  L.push("Top card found: " + yn(c.cardFound) + (c.cardVia ? " (via " + c.cardVia + ")" : ""));
  L.push("Contact info link found: " + yn(c.contactLink) + (c.contactVia ? " (" + c.contactVia + ")" : "") + (c.contactStale ? " · page still showing another profile" : ""));
  L.push("Company link (/company/) found: " + yn((c.companyLinks || []).length) + " · school links: " + (c.schoolLinks || []).length + " · 'Current company' label: " + yn(c.currentCompanyAria));
  L.push("Dialog open: " + yn(c.dialogOpen));
  if (extra.dialog) L.push(extra.dialog);
  L.push("Top-card buttons: " + ((c.buttons || []).map(b => (b.text || b.aria) + (b.text && b.aria && b.aria !== b.text ? " [" + cut(b.aria, 40) + "]" : "")).join(" | ") || "none found"));
  L.push("Page title: " + cut(c.docTitle, 70) + " · h1: " + cut(c.h1, 40));
  L.push("Parsed → name: " + (r.name || "(empty)") + (r.sources && r.sources.name ? " [" + r.sources.name + "]" : "")
    + " · company: " + (r.company || "(empty)") + (r.companySource ? " [" + r.companySource + "]" : "")
    + " · country: " + (r.country || "(empty)") + " · degree: " + (r.degree || "-") + " · status: " + (r.status || "-"));
  L.push("Headline: " + (cut(r.headline, 90) || "(empty)") + " · location: " + (cut(r.location, 50) || "(empty)"));
  if (r.notes && r.notes.length) L.push("Notes: " + r.notes.join(" "));
  L.push("First lines of the top card:");
  (r.lines || c.lines || []).slice(0, 14).forEach((l, i) => L.push("  " + (i + 1) + ". " + cut(l, 56)));
  return L.join("\n");
}

const api = { VERSION, findCard, parseLines, combine, fromText, collect, report, normLines, cleanDocTitle, cleanName, cleanCompany, companyFromAria, companyFromHeadline, roleFromHeadline, splitName, splitCountry, canonCountry, countryInfo, countryNames, guessClass, matchCompany, findDuplicate, normCo, slugFromUrl, isSchoolName, CLASS_NAMES, CLASS_SEQ, COUNTRIES };
if (typeof module !== "undefined" && module.exports) module.exports = api;
root.ODParse = api;
})(typeof self !== "undefined" ? self : this);
