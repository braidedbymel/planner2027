/* My Yearly Planner 2027 — web app. Page indexes match the PDF planner (0-based, 120 pages). */
(function () {
"use strict";

/* ------------------------------------------------------------ constants */
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const MS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const WD = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const X0 = 107, X1 = 1813;
const PALETTES = [["blush", "Blush", "#F299C2"], ["rose", "Rose", "#FF93D4"], ["peach", "Peach", "#F09E95"], ["lilac", "Lilac", "#B9A5F0"], ["sky", "Sky", "#7EB9D7"], ["mint", "Mint", "#76C29F"]];
const coverBg = () => getComputedStyle(document.documentElement).getPropertyValue("--cover").trim() || "#F7C7DD";
const W1 = new Date(2026, 11, 28);            // Monday of the first weekly page (idx 18)
const DAY = 86400000;
const MOODS = [["Happy","#F6D575"],["Calm","#A9D2EE"],["Okay","#BFDDB2"],["Tired","#C9B9E8"],["Sad","#9DABCF"],["Stressed","#F4A3A3"]];
const INK_COLORS = ["#5E5E5E","#F299C2","#D9689A","#6FA9D4","#9B86CC","#7FB173"];

const P_HOME = 1, P_ABOUT = 2, P_VISION = 3, P_YEAR = 4, P_MONTH = 5, P_WEEKOV = 17, P_WEEK = 18, P_DAILY = 71,
      P_BUDGET = 72, P_SCHED = 85, P_GRAT = 86, P_SHOP = 87, P_WELL = 88, P_PASS = 101, P_HABIT = 102, P_GOALS = 115, P_DASH = 120, P_BILLS = 121, P_RESET = 122, P_TODAY = 135, P_NUTR = 136, NP = 149;

const NAV = [ // book tabs shared by every page (stage coordinates)
  [719,10,830,53,P_WEEKOV],[622,9,708,54,P_DAILY],[1386,9,1492,34,P_BUDGET],[1513,3,1593,34,P_SCHED],
  [1614,6,1695,35,P_VISION],[1710,6,1847,30,P_HOME],
  [1857,61,1920,122,5],[1857,134,1920,194,6],[1857,206,1920,266,7],[1857,284,1920,345,8],[1857,358,1920,419,9],
  [1857,430,1920,491,10],[1852,510,1915,571,11],[1853,577,1916,638,12],[1857,654,1920,715,13],[1857,736,1920,797,14],
  [1851,799,1914,860,15],[1853,878,1916,938,16],[1857,966,1920,1026,P_YEAR]
];
const MONTHLY_TAB = [494,12,596,33];
const COVER_HS = [[869,15,975,39,P_BUDGET],[995,15,1102,39,P_SCHED],[1122,15,1228,40,P_VISION],[1238,15,1375,40,P_HOME],
  [1413,72,1476,133,5],[1417,144,1481,205,6],[1417,216,1481,276,7],[1418,294,1481,354,8],[1417,368,1481,429,9],
  [1418,441,1481,501,10],[1418,520,1481,581,11],[1413,588,1476,648,12],[1418,664,1481,725,13],[1417,747,1481,807,14],
  [1417,816,1481,877,15],[1413,888,1476,948,16],[1417,976,1481,1037,P_YEAR],
  [592,14,676,43,P_HOME],[690,14,754,43,P_DAILY],[772,14,848,43,P_WEEKOV],[928,649,1062,759,P_HOME]];

/* ------------------------------------------------------------ helpers */
const $ = (s, r) => (r || document).querySelector(s);
const daysIn = m => new Date(2027, m + 1, 0).getDate();
const firstDow = m => (new Date(2027, m, 1).getDay() + 6) % 7;          // Monday = 0
const weekStart = i => new Date(2026, 11, 28 + 7 * (i - P_WEEK));
const pad = n => String(n).padStart(2, "0");
function weekIdxOf(y, m, d) {
  const dt = new Date(y, m, d); const mon = new Date(y, m, d - ((dt.getDay() + 6) % 7));
  return P_WEEK + Math.round((mon - W1) / (7 * DAY));
}
function weekRange(i) {
  const s = weekStart(i), e = new Date(s.getTime() + 6 * DAY);
  return `${pad(s.getDate())}.${pad(s.getMonth() + 1)} - ${pad(e.getDate())}.${pad(e.getMonth() + 1)}`;
}
function monthOfPage(i) {
  if (i >= 5 && i <= 16) return i - 5;
  if (i >= 73 && i <= 84) return i - 73;
  if (i >= 89 && i <= 100) return i - 89;
  if (i >= 137 && i <= 148) return i - 137;
  if (i >= 103 && i <= 114) return i - 103;
  if (i >= 123 && i <= 134) return i - 123;
  if (i >= P_WEEK && i < P_DAILY) { const th = new Date(weekStart(i).getTime() + 3 * DAY); return th.getFullYear() === 2026 ? 0 : th.getMonth(); }
  return null;
}
function defaultMonth() { const n = new Date(); return n.getFullYear() === 2027 ? n.getMonth() : 0; }

/* ------------------------------------------------------------ storage */
const KEY = "myp27.v1";
let store = { f: {}, ink: {}, imgs: {}, stk: {}, last: 0 };
let canSave = true;
try { const raw = localStorage.getItem(KEY); if (raw) { const o = JSON.parse(raw); store = Object.assign(store, o); } } catch (e) { canSave = false; }
let saveT = 0;
var syncHook = null;   // set by the cloud-sync code further down
function persist() {
  if (syncHook) syncHook();
  clearTimeout(saveT);
  saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { canSave = false; } }, 350);
}
(function migrate() { const ks = Object.keys(store.f).filter(k => /^d\./.test(k)); if (!ks.length) return; ks.forEach(k => { store.f["d20270101" + k.slice(1)] = store.f[k]; delete store.f[k]; }); })();
const getF = id => store.f[id] || "";
function setF(id, v) { if (v === "" || v === false || v == null) delete store.f[id]; else { store.f[id] = v; if (REW_RE.test(id)) rewardSoon(id); } (store.t || (store.t = {}))[id] = Date.now(); persist(); }
const REW_RE = /^(m\d+\.goal\.c\d+|w\d+\.goal\.c\d+|d\d{8}\.todo\.c\d+|bl\d+\.p\d+|h\d+\.hc\d+\.\d+|b\d+\.sav\d+\.[01])$/;
let pref = { layout: "auto", pencilOnly: "1", schedStart: "4", habits: "10" };
try { Object.assign(pref, JSON.parse(localStorage.getItem("myp27.pref") || "{}")); } catch (e) {}
document.documentElement.dataset.pal = (PALETTES.some(p => p[0] === pref.palette) ? pref.palette : "blush");
function setPref(k, v) { pref[k] = v; try { localStorage.setItem("myp27.pref", JSON.stringify(pref)); } catch (e) {} if (syncHook) syncHook(); }

/* ------------------------------------------------------------ language (English built in; French, Spanish, Chinese from i18n.js) */
const I18 = window.I18N || { tr: {}, months: {}, monthsShort: {}, weekdays: {}, initials: {}, locale: {}, langs: [["en", "English"]] };
const LANG = (() => { const l = pref.lang || (navigator.language || "en").slice(0, 2).toLowerCase(); return ["fr", "es", "zh", "de", "it"].includes(l) && I18.tr[l] ? l : "en"; })();
const TR = I18.tr[LANG] || {}, LOC = (I18.locale && I18.locale[LANG]) || "en-US";
const tx = s => (TR[s] !== undefined ? TR[s] : s);
const tf = (s, v) => tx(s).replace(/\{(\w+)\}/g, (_, k) => v[k]);
if (LANG !== "en") { MONTHS.splice(0, 12, ...I18.months[LANG]); MS.splice(0, 12, ...I18.monthsShort[LANG]); WD.splice(0, 7, ...I18.weekdays[LANG]); }
const WI = LANG !== "en" ? I18.initials[LANG] : "MTWTFSS";
const clk = () => pref.clock || (LANG === "en" ? "12" : "24");
document.documentElement.lang = LANG === "zh" ? "zh-CN" : LANG;
function trDom(root) {   // translate text, labels and placeholders already on the page (never what the person typed)
  if (LANG === "en" || !root) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => /^(TEXTAREA|INPUT|SCRIPT|STYLE)$/.test(n.parentNode.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
  const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
  nodes.forEach(n => { const raw = n.nodeValue, k = raw.trim(); if (k && TR[k] !== undefined) n.nodeValue = raw.replace(k, TR[k]); });
  root.querySelectorAll("[aria-label],[placeholder],[title],[alt],[data-tip]").forEach(e => ["aria-label", "placeholder", "title", "alt", "data-tip"].forEach(a => { const v = e.getAttribute(a); if (v && TR[v] !== undefined) e.setAttribute(a, TR[v]); }));
}

const _mc = document.createElement("canvas").getContext("2d");
function measure(str, size) { _mc.font = `${size}px "Pinyon Script", cursive`; return _mc.measureText(str).width; }
/* ------------------------------------------------------------ DOM builders (stage coordinates) */
let C;                                  // current content root
function R(x0, y0, x1, y1, cls, par, tag) {
  const e = document.createElement(tag || "div");
  e.className = "a " + (cls || "");
  e.style.cssText = `left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px`;
  if (cls && /(^|\s)(hl|vl|frame|rect|card|btn|pcirc)(\s|$)/.test(cls)) e.dataset.g = [x0, y0, x1, y1].join();   // snapped to device pixels in fit()
  (par || C).appendChild(e); return e;
}
function T(s, x, cy, size, cls, al, par) {
  const e = document.createElement("div");
  e.className = "t " + (cls || "sn") + (al ? " " + al : "");
  e.textContent = tx(s); e.style.fontSize = size + "px"; e.style.left = x + "px"; e.style.top = cy + "px";
  (par || C).appendChild(e); return e;
}
const sn = (s, x, base, size, col, al) => T(s, x, base - size * 0.3, size, "sn " + (col || "gy"), al);
const dg = (s, x, base, size, col, al) => T(s, x, base - size * 0.3, size, "dg " + (col || ""), al);
const hl = (x0, x1, y, p) => R(x0, Math.round(y), x1, Math.round(y) + 1, "hl" + (p === 2 ? " l" : p ? " p" : ""));
const vl = (x, y0, y1) => R(Math.round(x), y0, Math.round(x) + 1, y1, "vl");
function hs(r, target, label, nav) {
  const a = document.createElement("a"); a.className = "hs" + (nav ? " nav" : ""); a.href = "#/" + target; a.setAttribute("aria-label", label ? tx(label) : tx("Go to page ") + (target + 1));
  a.style.cssText = `left:${r[0]}px;top:${r[1]}px;width:${r[2] - r[0]}px;height:${r[3] - r[1]}px`;
  C.appendChild(a); return a;
}
function field(id, x, y, w, h, size, align) {
  const e = document.createElement("input"); e.type = "text"; e.className = "f"; e.value = getF(id); e.dataset.id = id;
  e.autocomplete = "off"; e.autocapitalize = "sentences"; e.spellcheck = false; e.setAttribute("aria-label", id);
  e.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;line-height:${h}px;font-size:${size || 19}px;${align ? "text-align:" + align : ""}`;
  e.addEventListener("input", () => setF(id, e.value)); C.appendChild(e); return e;
}
function area(id, x, y, w, h, lh, size) {
  const e = document.createElement("textarea"); e.className = "f"; e.value = getF(id); e.dataset.id = id; e.spellcheck = false;
  e.setAttribute("aria-label", id);
  e.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;line-height:${lh}px;font-size:${size || 19}px`;
  e.addEventListener("input", () => setF(id, e.value)); C.appendChild(e); return e;
}
function check(id, cx, cy, r) {
  const e = document.createElement("div"); e.className = "chk" + (getF(id) ? " on" : ""); e.setAttribute("role", "checkbox");
  e.style.cssText = `left:${cx - r}px;top:${cy - r}px;width:${r * 2}px;height:${r * 2}px`; e.setAttribute("aria-checked", !!getF(id));
  e.addEventListener("click", () => { const on = !e.classList.contains("on"); e.classList.toggle("on", on); e.setAttribute("aria-checked", on); setF(id, on ? "1" : ""); });
  C.appendChild(e); return e;
}
function rect(x0, y0, x1, y1, cls) { return R(x0, y0, x1, y1, cls || "rect"); }
function boxHeader(x0, x1, y, label, size) { sn(label, x0 + 18, y + 27, size || 20); hl(x0 + 17, x1 - 17, y + 40, true); }
function titled(title, right, rsize) {
  sn(title, 960, 78.8, 30, "gy", "c");
  if (title !== "My Yearly Planner") { const r = [X0, 48, X0 + 110, 90]; button(r, "Home", 20); hs(r, P_HOME, "Home"); }   // back to the index on (almost) every page
  if (right) sn(right, X1, 78.8, rsize || 26, "pk", "r");
  R(X0, 91, X1, 92, "hl").style.background = "#CFCFCF";
}
/* writing rows: baseline y0 + i*step, optional pink circle checkbox */
function rows(id, x0, x1, y0, n, step, opt) {
  opt = opt || {};
  for (let i = 0; i < n; i++) {
    const y = y0 + i * step, lx = x0 + (opt.circles ? (opt.ln || 28) : 0);
    hl(lx, x1, y);
    if (opt.circles) check(`${id}.c${i}`, x0 + (opt.cx || 8), y - 6, 7.2);
    const h = Math.min(step - 4, 34);
    field(`${id}.t${i}`, lx, y - h - 1, x1 - lx, h, opt.size);
  }
}
function dotNotes(id, x0, y0, x1, y1) {
  const g = R(x0, y0, x1, y1, "dots"); g.style.backgroundPosition = "0 0";
  const rowsN = Math.floor((y1 - y0) / 22);
  area(id, x0 - 6, y0 - 11 + 1, x1 - x0 + 12, rowsN * 22 + 11, 22, 19);
}
function button(r, label, size) {
  const b = R(r[0], r[1], r[2], r[3], "btn");
  sn(label, (r[0] + r[2]) / 2, (r[1] + r[3]) / 2 + 6.5, size || 19, "gy", "c"); return b;
}
function bigCard(r, name, num, size, caption) {
  R(r[0], r[1], r[2], r[3], "card");
  const cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2;
  dg(pad(num), cx, cy - size * 1.1 + 5, 15, "pk", "c");
  T(name, cx, cy + size * 0.02, size, "sn gy", "c");
  if (caption) { hl(cx - 28, cx + 28, cy + size * 0.28 + 20, true); T(caption, cx, cy + size * 1.32, 18, "sn cp", "c"); }
}

/* ------------------------------------------------------------ page renderers (tablet / exact layout) */
/* book-tab text is live (not baked into the picture) so every language can have it */
const TAB_CHROME = { left: [[539, 25, "Monthly"], [659, 24, "Daily"], [771, 24, "Weekly"]], dx: 24 };
const TAB_COVER = { left: [[634, 29, "Monthly"], [722, 29, "Daily"], [810, 29, "Weekly"]], dx: 34 };
const tabFit = (s, max, w) => Math.min(max, w / [...s].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 1 : 0.5), 0));
function tabLabels(cover, par) {
  const g = cover ? TAB_COVER : TAB_CHROME, months = (cover ? COVER_HS : NAV).filter(h => h[4] >= 5 && h[4] <= 16);
  g.left.forEach(([x, y, k]) => { const s = tx(k); const e = T(s, x, y, tabFit(s, 22, 64), "sn gy", "c", par); e.classList.add("tab"); });
  months.forEach(h => { const s = MS[h[4] - 5]; const e = T(s, h[0] + g.dx, (h[1] + h[3]) / 2, tabFit(s, 26, 48), "sn gy", "c", par); e.classList.add("tab"); });
  if (cover) { const e = T("open me", 995, 697, 22, "sn wh", "c", par); e.classList.add("tab"); }
}
function pCover() {
  const img = document.createElement("img"); img.src = "cover.jpg"; img.className = "a"; img.alt = "My Yearly Planner 2027 cover";
  img.style.cssText = "left:0;top:0;width:1920px;height:1080px;pointer-events:none"; C.appendChild(img);
  COVER_HS.forEach(h => hs(h, h[4]));
  tabLabels(true);
}

/* ---- Home dashboard data (everything is calculated from what the person already wrote) ---- */
const MOTTOS = ["Small steps every day add up to a big year.", "You don't have to do it all today. Just the next right thing.", "Progress, not perfection.", "Future you will thank you for what you do today.",
  "Make time for what matters and let the rest wait.", "A little planning today makes tomorrow lighter.", "Celebrate every tick, however small.", "Your goals are closer than they were yesterday.",
  "Rest is part of the plan.", "Be kind to yourself on the messy days.", "One page at a time. You've got this.", "Today is a fresh page."];
const WMSG = [
  ["Rest is part of the plan.", "Set up the week ahead, gently.", "Slow mornings count too."],
  ["A fresh week. Start with one small thing.", "Small steps this Monday, a big year ahead.", "Plan the week, then let it unfold."],
  ["Keep going. Steady beats fast.", "One page at a time. You've got this.", "Tuesday is for quiet progress."],
  ["Halfway through the week. You're doing well.", "Pause, breathe, then pick the next thing.", "Midweek check-in: what's going right?"],
  ["Nearly there. Keep your pace.", "Future you will thank you for today.", "Tie up one loose end today."],
  ["Finish what matters, then enjoy the weekend.", "Celebrate this week's small wins.", "Friday: a little tidy-up, a lot of calm."],
  ["Make time for what you love today.", "Be kind to yourself on the slow days.", "A little rest makes next week lighter."]];
const pctOf = (a, b) => b > 0 ? Math.max(0, Math.min(100, Math.round(a / b * 100))) : 0;
function billsAny() { for (let r = 0; r < 16; r++) if (getF(`bl${r}.n`).trim() || getF(`bl${r}.a`)) return true; return false; }
function billsDue(m) { const out = []; for (let r = 0; r < 16; r++) { const n = getF(`bl${r}.n`).trim(); if (n && !getF(`bl${r}.p${m}`) && getF(`bl${r}.f`) !== "y") out.push({ n, a: getF(`bl${r}.a`).trim(), d: getF(`bl${r}.d`).trim() }); } return out; }
function homeData() {
  const tk = (todayKey() >= "20261228" && todayKey() <= "20280102") ? todayKey() : "20270101", d = dayFromKey(tk), m = d.getFullYear() === 2027 ? d.getMonth() : (d.getFullYear() < 2027 ? 0 : 11);
  const wk = weekIdxOf(d.getFullYear(), d.getMonth(), d.getDate()), pre = `d${tk}`;
  const count = (n, tkey, ckey) => { let total = 0, done = 0; for (let i = 0; i < n; i++) { const t = getF(tkey(i)).trim(), c = getF(ckey(i)); if (t || c) { total++; if (c) done++; } } return { total, done }; };
  const bt = budgetTotals(`b${m}`), hs_ = habitStats(`h${m}`, daysIn(m), habitCount()), doy = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / DAY);
  return { tk, m, wk, pri: [0, 1, 2].map(i => getF(`${pre}.pri${i}`).trim()), pc: [0, 1, 2].map(i => !!getF(`${pre}.pri${i}.c`)),
    mlist: [0, 1, 2, 3].map(i => ({ t: getF(`m${m}.goal.t${i}`).trim(), c: !!getF(`m${m}.goal.c${i}`) })).filter(g => g.t || g.c),
    todo: count(13, i => `${pre}.todo.t${i}`, i => `${pre}.todo.c${i}`), habits: count(8, i => `${pre}.hab${i}`, i => `${pre}.hab${i}.c`),
    wgoals: [0, 1, 2, 3, 4].map(i => ({ t: getF(`w${wk}.goal.t${i}`).trim(), c: !!getF(`w${wk}.goal.c${i}`) })).filter(g => g.t || g.c),
    mgoals: count(4, i => `m${m}.goal.t${i}`, i => `m${m}.goal.c${i}`), hab: hs_, savp: bt.savp, sava: bt.sava, inc: bt.inc, spent: bt.cata, gpct: goalPct(yearData()), bills: billsDue(m), hasBills: billsAny(), motto: WMSG[d.getDay()][Math.floor(doy / 7) % 3] };
}
function pDashboard() {
  titled("My Dashboard", "2027"); const h = homeData();
  const cw = (X1 - X0 - 2 * 22) / 3, cx = i => Math.round(X0 + i * (cw + 22));
  const card = (i, y0, y1, title, target, label) => { const x0 = cx(i), x1 = Math.round(x0 + cw); rect(x0, y0, x1, y1); sn(title, x0 + 18, y0 + 28, 23, "gy"); hl(x0 + 17, x1 - 17, y0 + 42, true); hs([x0, y0, x1, y1], target, label); return [x0, x1]; };
  const clip = (e, w) => { e.style.maxWidth = w + "px"; e.style.whiteSpace = "nowrap"; e.style.overflow = "hidden"; e.style.textOverflow = "ellipsis"; return e; };
  const bar = (x0, x1, y, p) => { R(x0, y, x1, y + 12, "").style.cssText += ";background:#F1F1F1;border-radius:6px"; if (p) R(x0, y, x0 + Math.max(10, Math.round((x1 - x0) * p / 100)), y + 12, "").style.cssText += ";background:var(--pink);border-radius:6px"; };
  const R1 = [108, 408], R2 = [522, 802];
  { const [x0, x1] = card(0, R1[0], R1[1], "Today", dayTarget(h.tk), "Today"); dg(dayLabel(h.tk, true), x1 - 18, R1[0] + 30, 20, "pk", "r");
    if (!h.pri.some(Boolean)) sn("Tap to add today's priorities", x0 + 18, R1[0] + 92, 20, "cp");
    h.pri.forEach((p, i) => { if (p) { sn(`${i + 1}.`, x0 + 20, R1[0] + 92 + i * 38, 20, "gy"); clip(dg(p, x0 + 48, R1[0] + 92 + i * 38, 22, "", "l"), x1 - x0 - 72); } });
    hl(x0 + 17, x1 - 17, R1[0] + 206, 2);
    sn("To-dos", x0 + 18, R1[0] + 250, 21, "gy"); dg(h.todo.total ? tf("{a} of {b}", { a: h.todo.done, b: h.todo.total }) : "-", x1 - 18, R1[0] + 250, 22, "", "r");
    sn("Habits", x0 + 18, R1[0] + 286, 21, "gy"); dg(h.habits.total ? tf("{a} of {b}", { a: h.habits.done, b: h.habits.total }) : "-", x1 - 18, R1[0] + 286, 22, "", "r"); }
  { const [x0, x1] = card(1, R1[0], R1[1], MONTHS[h.m], 5 + h.m, MONTHS[h.m]);
    [["Habits", h.hab.overall, h.hab.overall === null ? "-" : h.hab.overall + "%"],
     ["Monthly goals", h.mgoals.total ? pctOf(h.mgoals.done, h.mgoals.total) : null, h.mgoals.total ? tf("{a} of {b}", { a: h.mgoals.done, b: h.mgoals.total }) : "-"],
     ["Savings", h.savp > 0 ? pctOf(h.sava, h.savp) : null, h.savp > 0 ? `${fmtNum(h.sava)} / ${fmtNum(h.savp)}` : (h.sava ? fmtNum(h.sava) : "-")]].forEach(([l, p, v], i) => {
      const y = R1[0] + 98 + i * 66; sn(l, x0 + 18, y, 21, "gy"); dg(v, x1 - 18, y, 22, "", "r"); bar(x0 + 18, x1 - 18, y + 14, p); }); }
  { const [x0, x1] = card(2, R1[0], R1[1], "Weekly Goals", h.wk, "Weekly Goals");
    if (!h.wgoals.length) sn("Tap to add this week's goals", x0 + 18, R1[0] + 92, 20, "cp");
    h.wgoals.forEach((g, i) => { const y = R1[0] + 92 + i * 40, c = R(x0 + 20, y - 19, x0 + 38, y - 1, "dot"); c.style.cssText += g.c ? ";background:var(--pink);border:1.3px solid var(--pink-d)" : ";background:#fff;border:1.3px solid #B8B8B8"; clip(dg(g.t, x0 + 52, y, 22, "", "l"), x1 - x0 - 76); }); }
  R(X0, 432, X1, 496, "card"); T(h.motto, 960, 464, 30, "sn gy", "c");
  { const [x0, x1] = card(0, R2[0], R2[1], "This month's money", 73 + h.m, "Monthly Budget");
    [["Income", h.inc], ["Spent", h.spent], ["Saved", h.sava]].forEach(([l, v], i) => { const y = R2[0] + 92 + i * 46; sn(l, x0 + 18, y, 21, "gy"); dg(v || h.savp || h.inc || h.spent ? fmtNum(v) : "-", x1 - 18, y, 23, "", "r"); hl(x0 + 17, x1 - 17, y + 12, 2); });
    sn("Savings goal", x0 + 18, R2[0] + 236, 21, "gy"); dg(h.gpct + "%", x1 - 18, R2[0] + 236, 22, "", "r"); bar(x0 + 18, x1 - 18, R2[0] + 248, h.gpct); }
  { const [x0, x1] = card(1, R2[0], R2[1], "Habits", 103 + h.m, "Habit & Mood");
    const hv = [["Habits done", h.hab.overall === null ? "-" : h.hab.overall + "%"], ["Most consistent", h.hab.best ? `${h.hab.best.name} \u00B7 ${h.hab.best.pct}%` : "-"], ["All habits done", h.hab.perfect ? tf(h.hab.perfect === 1 ? "{n} day" : "{n} days", { n: h.hab.perfect }) : "-"]];
    hv.forEach(([l, v], i) => { const y = R2[0] + 92 + i * 56; sn(l, x0 + 18, y, 21, "gy"); clip(dg(v, x1 - 18, y, 22, "", "r"), 200); hl(x0 + 17, x1 - 17, y + 12, 2); }); }
  { const [x0, x1] = card(2, R2[0], R2[1], "Bills to pay", P_BILLS, "Bills & Subscriptions");
    if (!h.bills.length) sn(h.hasBills ? "Nothing left to pay this month" : "Add your bills to see them here", x0 + 18, R2[0] + 92, 20, "cp");
    h.bills.slice(0, 5).forEach((b, i) => { const y = R2[0] + 92 + i * 38; clip(dg(b.n, x0 + 20, y, 22, "", "l"), x1 - x0 - 190); dg(b.a ? fmtNum(parseNum(b.a) === null ? 0 : parseNum(b.a)) : "", x1 - 18, y, 22, "", "r"); hl(x0 + 17, x1 - 17, y + 10, 2); }); }
  [["Today's page", dayTarget(h.tk)], ["This week", h.wk], ["This month", 5 + h.m], ["Monthly Reset", 123 + h.m], ["Monthly Budget", 73 + h.m], ["Habit & Mood", 103 + h.m]].forEach(([l, t], i) => {
    const x0 = cx(i % 3), y0 = 836 + Math.floor(i / 3) * 90, r = [x0, y0, Math.round(x0 + cw), y0 + 68]; button(r, l, 23); hs(r, t, l); });
}
function pHub() {
  titled("My Yearly Planner", "2027");
  rect(X0, 108, 1087, 1010); boxHeader(X0, 1087, 108, "Jump to a month");
  const gap = 18, ix0 = X0 + 17, ix1 = 1087 - 17, cw = (ix1 - ix0 - 3 * gap) / 4, iy0 = 170, ch = (1010 - 17 - iy0 - 2 * gap) / 3;
  for (let m = 0; m < 12; m++) {
    const rr = Math.floor(m / 4), cc = m % 4, x0 = ix0 + cc * (cw + gap), y0 = iy0 + rr * (ch + gap), r = [x0, y0, x0 + cw, y0 + ch];
    bigCard(r, MONTHS[m], m + 1, 24); hs(r, 5 + m, MONTHS[m]);
  }
  const groups = [["Plan", [["My Dashboard", P_TODAY], ["Yearly Overview", P_YEAR], ["Schedule", P_SCHED], ["Yearly Goals", P_GOALS], ["Monthly Reset", P_RESET], ["Vision Board", P_VISION]]],
    ["Track", [["Budget Tracker", P_BUDGET], ["Money Dashboard", P_DASH], ["Bills & Subscriptions", P_BILLS], ["Wellness & Nutrition", P_WELL], ["Habit & Mood Tracker", P_HABIT]]],
    ["More", [["About Me", P_ABOUT], ["Gratitude List", P_GRAT], ["My Wishlist & Shopping List", P_SHOP]]]];
  let y = 108; const rx0 = 1117, bh = 44, bg = 8;
  groups.forEach(([name, items]) => {
    const w = measure(tx(name), 21);
    sn(name, rx0 + 4, y + 24, 21, "pk"); hl(rx0 + 4 + w + 14, X1, y + 19, true); y += 36;
    items.forEach(([lab, t]) => { const r = [rx0, y, X1, y + bh]; button(r, lab, 21); hs(r, t, lab); y += bh + bg; });
    y += 14;
  });
}
/* Name for the greeting: the signed-in account's first name when an account is connected (key written by the future sign-in), otherwise the name typed in Settings. */
function acctInfo() { try { return JSON.parse(localStorage.getItem("myp27.acct") || "null"); } catch (e) { return null; } }
function displayName() { const a = acctInfo(), n = a && typeof a.name === "string" ? a.name.trim().split(/\s+/)[0] : ""; return n || (pref.name || "").trim(); }
/* Dashboard customisation. pref.dash = {order, hide, torder, thide}: card order, hidden cards, shortcut-tile order, hidden tiles. */
let dashEdit = false;
const DASH_CARDS = ["pri", "wk", "hab", "mg", "money", "bills", "meals", "shop", "short"];
const DASH_TILES = ["budget", "habit", "well", "nutr", "reset", "bills", "sched", "goals", "mdash", "grat", "shop"];
function dashCfg() {
  let c = pref.dash; if (typeof c === "string") { try { c = JSON.parse(c); } catch (e) { c = null; } } if (!c || typeof c !== "object") c = {};
  const full = (a, all) => { const o = (Array.isArray(a) ? a : []).filter((x, i, l) => all.includes(x) && l.indexOf(x) === i); all.forEach(x => { if (!o.includes(x)) o.push(x); }); return o; };
  const some = (a, all) => (Array.isArray(a) ? a : []).filter(x => all.includes(x));
  return { order: full(c.order, DASH_CARDS), hide: some(c.hide, DASH_CARDS), torder: full(c.torder, DASH_TILES), thide: some(c.thide, DASH_TILES) };
}
function dashAct(a) {
  const [act, id] = a.split(":"), c = dashCfg();
  if (act === "edit") dashEdit = true;
  else if (act === "done") dashEdit = false;
  else if (act === "reset") { setPref("dash", null); }
  else {
    const tile = act[0] === "t", ord = tile ? c.torder : c.order, hid = tile ? c.thide : c.hide, k = act.replace(/^t/, "");
    if (k === "show") { const j = hid.indexOf(id); if (j >= 0) hid.splice(j, 1); else hid.push(id); }
    else { const i = ord.indexOf(id), j = k === "up" ? i - 1 : i + 1; if (i >= 0 && j >= 0 && j < ord.length) { ord[i] = ord[j]; ord[j] = id; } }
    setPref("dash", c);
  }
  render(true, null, true);
}
/* Grocery staples (Nutrition page of the month, keys wlM.groN.K / .c) and meal prep (wlM.mealW.K) as dashboard widgets */
function groItems(m) { const a = []; for (let n = 0; n < 24; n++) { const k = `wl${m}.gro${n >> 1}.${n & 1}`, t = getF(k).trim(); if (t) a.push({ t, k: k + ".c", c: !!getF(k + ".c") }); } return a; }
function firstGroSlot(m) { for (let n = 0; n < 24; n++) { const k = `wl${m}.gro${n >> 1}.${n & 1}`; if (!getF(k).trim()) return [k, k + ".c"]; } return null; }
const ILL = (p) => `<svg class="ill" viewBox="0 0 48 48" aria-hidden="true">${p}</svg>`;
const ILLS = {
  sun: ILL('<circle cx="24" cy="26" r="7"/><path d="M24 12v3M24 37v3M10 26h3M35 26h3M14 16l2 2M32 34l2 2M34 16l-2 2M16 34l-2 2"/>'),
  target: ILL('<circle cx="22" cy="26" r="13"/><circle cx="22" cy="26" r="7"/><circle cx="22" cy="26" r="1.5"/><path d="M22 26L36 12M32 12h4v4"/>'),
  sprout: ILL('<path d="M24 40V22"/><path d="M24 26c0-7-5-10-12-10 0 7 5 10 12 10z"/><path d="M24 22c0-6 4-9 11-9 0 6-4 9-11 9z"/><path d="M16 40h16"/>'),
  basket: ILL('<path d="M9 19h30l-3 19H12z"/><path d="M17 19l5-9M31 19l-5-9"/><path d="M19 25v8M24 25v8M29 25v8"/>'),
  check: ILL('<circle cx="24" cy="24" r="15"/><path d="M17 24.5l5 5 9-10"/>')
};
const emptyH = (ill, txt) => `<p class="dempty">${ILLS[ill]}<span>${esc(tx(txt))}</span></p>`;
function phDash() {
  const h = homeData(), hr = new Date().getHours(), g = hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening", nm = displayName();
  const cnt = c => c.total ? tf("{a} of {b}", { a: c.done, b: c.total }) : "-";
  const meter = p => `<div class="dmeter" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p || 0}"><i style="width:${p || 0}%"></i></div>`;
  const line = (l, v) => `<div class="dline"><span>${esc(tx(l))}</span><b>${v}</b></div>`;
  const wg = h.wgoals, wgDone = wg.filter(x => x.c).length, habP = h.hab.overall, day = dayTarget(h.tk);
  const priN = h.pri.filter(Boolean).length, priDone = h.pri.filter((p, i) => p && h.pc[i]).length;
  const pri = priN ? h.pri.map((p, i) => p ? `<div class="dpri${h.pc[i] ? " done" : ""}"><button type="button" class="pchk" data-chk="d${h.tk}.pri${i}.c" aria-pressed="${h.pc[i]}" aria-label="${esc(tx("Done"))}"></button><span>${esc(p)}</span></div>` : "").join("") : `<a class="dempty" href="#/${day}">${ILLS.sun}<span>${esc(tx("Tap to add today's priorities"))}</span></a>`;
  const cfg = dashCfg();
  const tileDef = { budget: ["Budget Tracker", 73 + h.m, IC.wallet], habit: ["Habit & Mood Tracker", 103 + h.m, IC.check], well: ["Wellness", 89 + h.m, IC.heart], nutr: ["Nutrition", 137 + h.m, IC.utensils], reset: ["Monthly Reset", 123 + h.m, IC.refresh], bills: ["Bills & Subscriptions", P_BILLS, IC.receipt], sched: ["Schedule", P_SCHED, IC.clock], goals: ["Yearly Goals", P_GOALS, IC.flag], mdash: ["Money Dashboard", P_DASH, IC.coins], grat: ["Gratitude List", P_GRAT, IC.spark], shop: ["My Wishlist & Shopping List", P_SHOP, IC.bag] };
  const mv = (pre, id, i, n, lab) => `<button type="button" class="dmv" data-dash="${pre}up:${id}" aria-label="${esc(tx(lab[0]))}"${i === 0 ? " disabled" : ""}>${pre ? IC.left : IC.up}</button><button type="button" class="dmv" data-dash="${pre}down:${id}" aria-label="${esc(tx(lab[1]))}"${i === n - 1 ? " disabled" : ""}>${pre ? IC.right : IC.down}</button>`;
  const tiles = cfg.torder.filter(id => dashEdit || !cfg.thide.includes(id)).map((id, _i, vis) => { const [l, t, ic] = tileDef[id], off = cfg.thide.includes(id), i = cfg.torder.indexOf(id);
    return dashEdit ? `<div class="dtile dedit${off ? " off" : ""}"><button type="button" class="dtog" data-dash="tshow:${id}" aria-pressed="${!off}">${ic}<span>${esc(tx(l))}</span><em>${esc(tx(off ? "Hidden" : "Shown"))}</em></button><div class="dmvs">${mv("t", id, i, cfg.torder.length, ["Move earlier", "Move later"])}</div></div>`
      : `<a class="dtile" href="#/${t}">${ic}<span>${esc(tx(l))}</span></a>`; }).join("");
  const body = {
    pri: [null, `<div class="dhead"><h2>Today's priorities</h2><span>${priN ? `<b class="dcount" data-prin>${esc(tf("{a} of {b}", { a: priDone, b: priN }))}</b>` : ""}<a class="dopen" href="#/${day}">${esc(tx("Open"))}</a></span></div>${pri}${h.todo.total ? line("To-dos", cnt(h.todo)) + meter(pctOf(h.todo.done, h.todo.total)) : ""}`],
    wk: [`#/${h.wk}`, `<div class="dhead"><h2>Weekly Goals</h2><span>${wg.length ? tf("{a} of {b}", { a: wgDone, b: wg.length }) : ""}</span></div>${wg.length ? meter(pctOf(wgDone, wg.length)) + wg.map(x => `<div class="dgoal${x.c ? " done" : ""}"><i class="${x.c ? "ok" : ""}"></i><span>${esc(x.t)}</span></div>`).join("") : emptyH("sprout", "Tap to add this week's goals")}`],
    hab: [`#/${103 + h.m}`, `<div class="dhead"><h2>Habits</h2><span>${MONTHS[h.m]}<em class="dopen">${esc(tx("Open"))}</em></span></div><div class="dhab"><div class="dring" style="--p:${habP || 0}"><b>${habP === null ? "-" : habP + "%"}</b></div><div>${line("Today", cnt(h.habits))}${line("Most consistent", h.hab.best ? esc(h.hab.best.name) + " · " + h.hab.best.pct + "%" : "-")}${line("All habits done", habP === null ? "-" : tf(h.hab.perfect === 1 ? "{n} day" : "{n} days", { n: h.hab.perfect }))}</div></div>`, tx("Open habit tracker")],
    mg: [`#/${5 + h.m}`, `<div class="dhead"><h2>Monthly goals</h2><span>${h.mgoals.total ? `<b class="dcount">${h.mgoals.done}/${h.mgoals.total}</b>` : ""}${MONTHS[h.m]}</span></div>${h.mgoals.total ? meter(pctOf(h.mgoals.done, h.mgoals.total)) + h.mlist.map(x => `<div class="dgoal${x.c ? " done" : ""}"><i class="${x.c ? "ok" : ""}"></i><span>${esc(x.t)}</span></div>`).join("") : emptyH("target", "Tap to add this month\'s goals")}`],
    money: [`#/${73 + h.m}`, `<div class="dhead"><h2>This month's money</h2><span>${MONTHS[h.m]}</span></div>${line("Income", fmtNum(h.inc))}${line("Spent", fmtNum(h.spent))}${line("Saved", fmtNum(h.sava))}${h.savp > 0 ? line("Savings goal", fmtNum(h.sava) + " / " + fmtNum(h.savp)) + meter(pctOf(h.sava, h.savp)) : `<p class="dempty">${esc(tx("Plan your savings in the budget to track them here"))}</p>`}`],
    bills: [`#/${P_BILLS}`, `<div class="dhead"><h2>Bills to pay</h2><span>${MONTHS[h.m]}</span></div>${h.bills.length ? h.bills.slice(0, 5).map(b => line(b.n, b.a ? fmtNum(parseNum(b.a) || 0) : "")).join("") : emptyH(h.hasBills ? "check" : "basket", h.hasBills ? "Nothing left to pay this month" : "Add your bills to see them here")}`],
    short: [null, `<div class="dhead"><h2>Shortcuts</h2></div><div class="dtiles">${tiles}</div>`]
  };
  const items = groItems(h.m), todoN = items.filter(x => !x.c).length, sorted = items.filter(x => !x.c).concat(items.filter(x => x.c)), wkM = Math.min(4, Math.floor((dayFromKey(h.tk).getDate() - 1) / 7));
  body.shop = [null, `<div class="dhead"><h2>Grocery staples</h2><span>${items.length ? `<b class="dcount" data-shopn>${esc(todoN ? tf("{n} to buy", { n: todoN }) : tx("All done"))}</b>` : ""}<a class="dopen" href="#/${137 + h.m}">${esc(tx("Open"))}</a></span></div>
    ${sorted.length ? sorted.slice(0, 8).map(x => `<div class="dsi"><button type="button" class="pchk" data-chk="${x.k}" aria-pressed="${x.c}" aria-label="${esc(tx("Done"))}"></button><span>${esc(x.t)}</span></div>`).join("") + (sorted.length > 8 ? `<p class="dmore">${esc(tf("+{n} more", { n: sorted.length - 8 }))}</p>` : "") : emptyH("basket", "Your grocery list is empty")}
    <form class="dadd" data-qadd="${h.m}"><input type="text" placeholder="${esc(tx("Add an item"))}" aria-label="${esc(tx("Add an item"))}" autocomplete="off" enterkeyhint="done"><button type="submit">${esc(tx("Add"))}</button></form>`];
  const MEAL = [["Breakfast", IC.cup, "What's for breakfast?"], ["Lunch", IC.bowl, "What's for lunch?"], ["Dinner", IC.utensils, "What's for dinner?"]], mealId = k => `wl${h.m}.meal${wkM}.${k}`, mealN = MEAL.filter((_, k) => getF(mealId(k)).trim()).length;
  body.meals = [null, `<div class="dhead"><h2>Meals planned</h2><span><b class="dcount" data-mealn>${esc(tf("{a} of {b}", { a: mealN, b: 3 }))}</b><a class="dopen" href="#/${137 + h.m}">${esc(tx("Open"))}</a></span></div>
    ${MEAL.map(([l, ic, ph], k) => `<div class="dmeal"><span class="dmi">${ic}</span><label><span>${esc(tx(l))}</span><input type="text" data-f="${mealId(k)}" value="${esc(getF(mealId(k)))}" placeholder="${esc(tx(ph))}" autocomplete="off" spellcheck="false" aria-label="${esc(tx(l))}"></label></div>`).join("")}`];
  const shown = cfg.order.filter(id => dashEdit || !cfg.hide.includes(id));
  const cards = shown.map(id => { const [href, inner, ttl] = body[id], off = cfg.hide.includes(id), wide = id === "short", live = !href, i = cfg.order.indexOf(id);
    if (id === "short" && !dashEdit && !tiles) return "";
    if (dashEdit) return `<section class="pbox dcard dedit${wide ? " dwide" : ""}${off ? " off" : ""}"><div class="dctl"><button type="button" class="dtog" data-dash="show:${id}" aria-pressed="${!off}"><i></i>${esc(tx(off ? "Hidden" : "Shown"))}</button><div class="dmvs">${mv("", id, i, cfg.order.length, ["Move up", "Move down"])}</div></div><div class="dbody"${wide ? "" : " inert"}>${inner}</div></section>`;
    return wide ? `<section class="pbox dcard dwide" aria-label="Shortcuts">${inner}</section>` : live ? `<section class="pbox dcard">${inner}</section>` : `<a class="pbox dcard" href="${href}"${ttl ? ` title="${esc(ttl)}"` : ""}>${inner}</a>`; }).join("");
  const bar = dashEdit
    ? `<div class="dbar edit"><div><b>${esc(tx("Customize your dashboard"))}</b><p>${esc(tx("Show or hide cards, and move them up or down."))}</p></div><div class="dbtns"><button type="button" class="dreset" data-dash="reset">${esc(tx("Reset to default"))}</button><button type="button" class="ddone" data-dash="done">${esc(tx("Done"))}</button></div></div>`
    : `<div class="dbar"><button type="button" class="dcust" data-dash="edit">${IC.sliders}<span>${esc(tx("Customize"))}</span></button></div>`;
  const empty = !dashEdit && !cards.trim() ? `<p class="dempty dwide" style="text-align:center">${esc(tx("Everything is hidden. Tap Customize to bring cards back."))}</p>` : "";
  return `<header class="hero"><div class="hero-in"><span class="hdate">${esc(tx(g))} · ${esc(dayLabel(h.tk))}</span><h1>${esc(tx("Hello"))}${nm ? ", " + esc(nm) : ""}</h1><p>${esc(tx(h.motto))}</p>
    <nav class="qa" aria-label="Quick access"><a href="#/${day}">${IC.day}${esc(tx("Today's page"))}</a><a href="#/${h.wk}">${IC.week}${esc(tx("This week"))}</a><a href="#/${5 + h.m}">${IC.cal}${esc(tx("This month"))}</a></nav></div></header>
  <div class="pg dash">${bar}${cards}${empty}</div>`;
}
function pMonthHub(title, caption, first, extras) {
  titled(title, "Choose a month", 24);
  const gap = 28, cw = (X1 - X0 - 3 * gap) / 4, ch = ((extras ? 800 : 902) - 2 * gap) / 3;
  if (extras) extras.forEach(([l, t], i) => { const w = (X1 - X0 - 28 * (extras.length - 1)) / extras.length, r = [X0 + i * (w + 28), 936, X0 + i * (w + 28) + w, 1010]; button(r, l, 24); hs(r, t, l); });
  for (let m = 0; m < 12; m++) {
    const rr = Math.floor(m / 4), cc = m % 4, x0 = X0 + cc * (cw + gap), y0 = 108 + rr * (ch + gap), r = [x0, y0, x0 + cw, y0 + ch];
    bigCard(r, MONTHS[m], m + 1, 36, caption); hs(r, first + m, MONTHS[m]);
  }
}

function pMiniCals(title, weekLinks) {
  titled(title, "2027");
  const bw = (X1 - X0 - 72) / 4, bh = (902 - 44) / 3;
  for (let m = 0; m < 12; m++) {
    const rr = Math.floor(m / 4), cc = m % 4, x0 = X0 + cc * (bw + 24), y0 = 108 + rr * (bh + 22), x1 = x0 + bw;
    rect(x0, y0, x1, y0 + bh);
    sn(MONTHS[m], (x0 + x1) / 2, y0 + 27, 20, "pk", "c"); hl(x0 + 17, x1 - 17, y0 + 38, true);
    const colw = (bw - 28) / 7;
    WI.split("").forEach((ch, i) => sn(ch, x0 + 14 + colw * (i + .5), y0 + 62, 15, "cp", "c"));
    const first = firstDow(m), nd = daysIn(m), nrows = Math.ceil((first + nd) / 7), rowh = (bh - 74 - 12) / 6;
    for (let d = 1; d <= nd; d++) { const pos = first + d - 1, r2 = Math.floor(pos / 7), c2 = pos % 7;
      dg(String(d), x0 + 14 + colw * (c2 + .5), y0 + 74 + rowh * (r2 + .5) + 5, 15, "", "c"); }
    if (weekLinks) for (let r2 = 0; r2 < nrows; r2++) { const fd = Math.max(1, r2 * 7 - first + 1);
      hs([x0 + 8, y0 + 74 + rowh * r2, x1 - 8, y0 + 74 + rowh * (r2 + 1)], weekIdxOf(2027, m, fd), "Week of " + fd + " " + MONTHS[m]); }
    hs([x0 + 17, y0 + 6, x1 - 17, y0 + 36], 5 + m, MONTHS[m]);
  }
}

function pMonth(m) {
  monthTitled("Monthly Overview", m, 5);
  const first = firstDow(m), nd = daysIn(m), nrows = Math.ceil((first + nd) / 7);
  const cx0 = 107, cx1 = 1087, cy0 = 108, cy1 = 770, hdr = 36, cw = (cx1 - cx0) / 7, rh = (cy1 - cy0 - hdr) / nrows;
  R(cx0, cy0, cx1, cy1, "frame"); R(cx0, cy0, cx1, cy0 + hdr, "band");
  for (let i = 1; i < 7; i++) vl(cx0 + cw * i, cy0 + 1, cy1 - 1);
  for (let r = 0; r < nrows; r++) hl(cx0 + 1, cx1 - 1, cy0 + hdr + r * rh, 2);
  WD.forEach((w, i) => sn(w, cx0 + cw * (i + .5), cy0 + 24, 16, "gy", "c"));
  for (let d = 1; d <= nd; d++) { const pos = first + d - 1, r = Math.floor(pos / 7), c = pos % 7, x0 = cx0 + cw * c, y0 = cy0 + hdr + rh * r;
    dg(String(d), x0 + 12, y0 + 24, 15, "", "l"); hs([x0 + 1, y0 + 1, x0 + cw - 1, y0 + rh - 1], weekIdxOf(2027, m, d), `${d} ${MONTHS[m]}`).style.borderRadius = "0"; }
  rect(1117, 108, X1, 490); boxHeader(1117, X1, 108, "Monthly To-Do");
  const step = (490 - 14 - 148) / 8; rows(`m${m}.todo`, 1134, 1796, 148 + step, 8, step, { circles: 1 });
  rect(1117, 520, X1, 770); boxHeader(1117, X1, 520, "Notes"); dotNotes(`m${m}.notes`, 1141, 586, 1799, 756);
  rect(X0, 800, 1087, 1010); boxHeader(X0, 1087, 800, "My goals for the month");
  rows(`m${m}.goal`, 124, 1070, 878, 4, 38, { circles: 1 });
  [["Habit & Mood", 103 + m], ["Monthly Wellness", 89 + m], ["Monthly Budget", 73 + m], ["Monthly Reset", 123 + m]].forEach(([l, t], i) => {
    const r = [1117, 800 + i * 54, X1, 846 + i * 54]; button(r, l); hs(r, t, l); });
}

function pWeek(idx) {
  const s = weekStart(idx), id = `w${idx}`;
  titled("Weekly Plan"); pager(weekRange(idx), idx > P_WEEK ? idx - 1 : null, idx < P_DAILY - 1 ? idx + 1 : null, false);
  const y0 = 108, y1 = 720, hdr = 60, cw = (X1 - X0) / 7, step = (y1 - y0 - hdr) / 14;
  R(X0, y0, X1, y1, "frame"); R(X0, y0, X1, y0 + hdr, "band");
  for (let i = 1; i < 7; i++) vl(X0 + cw * i, y0 + 1, y1 - 1);
  for (let i = 0; i < 14; i++) hl(X0 + 1, X1 - 1, y0 + hdr + i * step, 2);
  WD.forEach((w, i) => { const cxm = X0 + cw * (i + .5), d = new Date(s.getTime() + i * DAY);
    sn(w, cxm, y0 + 28, 19, "gy", "c"); dg(String(d.getDate()), cxm, y0 + 50, 15, "pk", "c");
    hs([X0 + cw * i + 2, y0 + 2, X0 + cw * (i + 1) - 2, y0 + hdr - 2], dayTarget(dayKey(d)), `${w} ${d.getDate()} \u2013 open day`);
    area(`${id}.d${i}`, X0 + cw * i + 4, y0 + hdr + 4, cw - 8, y1 - y0 - hdr - 5, step, 18); });
  rect(X0, 750, 607, 1010); boxHeader(X0, 607, 750, "Weekly Goals"); rows(`${id}.goal`, 124, 590, 831, 5, 41, { circles: 1 });
  rect(637, 750, X1, 1010); boxHeader(637, X1, 750, "Notes"); dotNotes(`${id}.notes`, 661, 816, 1799, 996);
}

/* ---- daily pages: one saved page per date ---- */
const DAY_MIN = new Date(2026, 11, 28), DAY_MAX = new Date(2028, 0, 2);
const dayKey = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
const dayFromKey = k => new Date(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6, 8));
const clampDay = d => d < DAY_MIN ? DAY_MIN : d > DAY_MAX ? DAY_MAX : d;
function defaultDay() { const n = new Date(); const t = new Date(n.getFullYear(), n.getMonth(), n.getDate()); return (t.getFullYear() === 2027) ? dayKey(t) : "20270101"; }
function todayKey() { const n = new Date(); return dayKey(new Date(n.getFullYear(), n.getMonth(), n.getDate())); }
function dayLabel(k, short) { const d = dayFromKey(k); if (LANG !== "en") return new Intl.DateTimeFormat(LOC, short ? { weekday: "short", day: "numeric", month: "long" } : { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d); return `${(short ? WD[(d.getDay() + 6) % 7].slice(0, 3) : WD[(d.getDay() + 6) % 7])}, ${d.getDate()} ${MONTHS[d.getMonth()]}${short ? "" : " " + d.getFullYear()}`; }
function shiftDay(k, n) { const d = dayFromKey(k); return dayKey(clampDay(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n))); }
let curDay = defaultDay(), DP = "d" + curDay;
const dayTarget = k => `${P_DAILY}/${k}`;
function dailyNav() {
  const prev = shiftDay(curDay, -1), next = shiftDay(curDay, 1);
  T("\u2039", 1432, 68, 54, "dg pk", "c"); T("\u203A", 1790, 68, 54, "dg pk", "c");
  T(dayLabel(curDay), 1611, 70, 24, "dg pk", "c");
  hs([1396, 48, 1470, 92], dayTarget(prev), "Previous day"); hs([1752, 48, 1830, 92], dayTarget(next), "Next day");
  if (curDay !== todayKey() && todayKey() >= "20261228" && todayKey() <= "20280102") { const b = hs([X0 + 122, 52, X0 + 242, 90], dayTarget(todayKey()), "Today"); T("Today", X0 + 182, 71, 22, "sn pk", "c"); }
}
/* back / forward arrows in the page header (weekly + month pages); same look as the daily page */
function pager(label, prev, next, script) {
  if (prev !== null) { T("\u2039", 1432, 68, 54, "dg pk", "c"); hs([1396, 48, 1470, 92], prev, "Previous"); }
  if (next !== null) { T("\u203A", 1790, 68, 54, "dg pk", "c"); hs([1752, 48, 1830, 92], next, "Next"); }
  if (script) sn(label, 1611, 78.8, 28, "pk", "c"); else T(label, 1611, 70, 24, "dg pk", "c");
}
function monthTitled(title, m, first) { titled(title); if (first !== 5) { const r = [X0 + 122, 48, X0 + 412, 90]; button(r, "Monthly Overview", 20); hs(r, 5 + m, "Monthly Overview"); } pager(MONTHS[m], m > 0 ? first + m - 1 : null, m < 11 ? first + m + 1 : null, true); }
function dayChips() { return `<div class="chips"><a class="chip" href="#/${dayTarget(shiftDay(curDay, -1))}">\u2039 Previous day</a><a class="chip" href="#/${dayTarget(todayKey() >= "20261228" && todayKey() <= "20280102" ? todayKey() : "20270101")}">Today</a><a class="chip" href="#/${dayTarget(shiftDay(curDay, 1))}">Next day \u203A</a></div>`; }

function pDaily() {
  titled("Daily Plan"); dailyNav();
  const ax0 = 107, ax1 = 507, y0 = 108, y1 = 1010, hdr = 44, n = 16, step = (y1 - y0 - hdr) / n;
  R(ax0, y0, ax1, y1, "frame"); R(ax0, y0, ax1, y0 + hdr, "band"); sn("Daily Plan", ax0 + 16, y0 + 30, 20, "gy");
  for (let i = 0; i < n; i++) { hl(ax0 + 1, ax1 - 1, y0 + hdr + i * step, 2); field(`${DP}.t${i}.h`, ax0 + 2, y0 + hdr + i * step + 3, 66, step - 6, 17, "center");
    field(`${DP}.t${i}.x`, ax0 + 72, y0 + hdr + i * step + 3, 322, step - 6, 19); }
  vl(ax0 + 70, y0 + hdr, y1 - 1);
  const bx0 = 537, bx1 = 1077, lite = (pref.daily || "full") === "simple";
  rect(bx0, 108, bx1, 340); boxHeader(bx0, bx1, 108, "Top Priorities");
  for (let i = 0; i < 3; i++) { const y = 148 + 48 * (i + 1); sn(`${i + 1}.`, bx0 + 22, y - 3, 18, "gy"); hl(bx0 + 46, bx1 - 17, y); field(`${DP}.pri${i}`, bx0 + 46, y - 36, bx1 - 17 - bx0 - 46, 34, 20); }
  const cx0 = 1107;
  if (lite) {
    rect(bx0, 370, bx1, 1010); boxHeader(bx0, bx1, 370, "To Do"); rows(DP + ".todo", bx0 + 17, bx1 - 17, 453, 13, 43, { circles: 1 });
    rect(cx0, 108, X1, 1010); boxHeader(cx0, X1, 108, "Notes"); dotNotes(DP + ".notes", cx0 + 24, 174, X1 - 14, 996);
    return;
  }
  rect(bx0, 370, bx1, 720); boxHeader(bx0, bx1, 370, "To Do"); rows(DP + ".todo", bx0 + 17, bx1 - 17, 453, 7, 43, { circles: 1 });
  rect(bx0, 750, bx1, 1010); boxHeader(bx0, bx1, 750, "Gratitude"); rows(DP + ".grat", bx0 + 17, bx1 - 17, 838, 4, 48);
  const hy1 = 520, hs_ = (hy1 - 152) / 8;
  R(cx0, 108, X1, hy1, "frame"); R(cx0, 108, X1, 152, "band"); sn("Habit Tracker", cx0 + 16, 138, 20, "gy");
  for (let i = 0; i < 8; i++) { const yy = 152 + i * hs_; hl(cx0 + 1, X1 - 1, yy, 2); field(`${DP}.hab${i}`, cx0 + 4, yy + 4, X1 - cx0 - 60, hs_ - 8, 19); check(`${DP}.hab${i}.c`, X1 - 26, yy + hs_ / 2, 8); }
  vl(X1 - 52, 152, hy1 - 1);
  rect(cx0, 550, X1, 1010); boxHeader(cx0, X1, 550, "Notes"); dotNotes(DP + ".notes", cx0 + 24, 616, X1 - 14, 996);
}

const hrLabel = (h, c) => { h = ((h % 24) + 24) % 24; return c === "24" ? `${String(h).padStart(2, "0")}:00` : `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`; };
function schedSlots() {   // ten 2-hour blocks from the chosen start hour, in 12h or 24h style
  const c = clk(), s0 = parseInt(pref.schedStart, 10) || 0;
  return Array.from({ length: 10 }, (_, k) => { const a = s0 + 2 * k, b = a + 2;
    if (c === "24") return `${hrLabel(a, c)} - ${hrLabel(b, c)}`;
    const pa = ((a % 24) + 24) % 24 < 12, pb = ((b % 24) + 24) % 24 < 12;
    return pa === pb ? `${a % 12 || 12} - ${hrLabel(b, c)}` : `${hrLabel(a, c)} - ${hrLabel(b, c)}`; });
}
function pSchedule() {
  titled("Schedule"); sn("Week of", X1 - 150, 78.8, 22, "pk", "r"); hl(X1 - 140, X1, 79, true); field("s.week", X1 - 140, 52, 140, 26, 20);
  const y0 = 108, y1 = 1010, hdr = 44, tw = 150, cw = (X1 - X0 - tw) / 7;
  const slots = schedSlots();
  const rh = (y1 - y0 - hdr) / slots.length;
  R(X0, y0, X1, y1, "frame"); R(X0, y0, X1, y0 + hdr, "band"); vl(X0 + tw, y0 + 1, y1 - 1);
  for (let i = 1; i < 7; i++) vl(X0 + tw + cw * i, y0 + 1, y1 - 1);
  slots.forEach((s, i) => { hl(X0 + 1, X1 - 1, y0 + hdr + i * rh, 2); dg(s, X0 + tw / 2, y0 + hdr + rh * (i + .5) + 6, 18, "", "c");
    for (let d = 0; d < 7; d++) area(`s.c${i}.${d}`, X0 + tw + cw * d + 3, y0 + hdr + rh * i + 4, cw - 6, rh - 8, 24, 18); });
  WD.forEach((w, i) => sn(w, X0 + tw + cw * (i + .5), y0 + 30, 19, "gy", "c"));
}

function pGratitude() {
  titled("Gratitude", "2027"); const w = (X1 - X0 - 30) / 2;
  ["These are the things...", "I am grateful for..."].forEach((head, c) => { const x0 = X0 + c * (w + 30), x1 = x0 + w;
    rect(x0, 108, x1, 1010); boxHeader(x0, x1, 108, head, 22); const step = (1010 - 16 - 148) / 20; rows(`g${c}`, x0 + 17, x1 - 17, 148 + step, 20, step); });
}

function pAbout() {
  titled("About Me", "2027"); const w = (X1 - X0 - 30) / 2, lx0 = X0, lx1 = X0 + w, rx0 = X0 + w + 30, rx1 = X1;
  rect(lx0, 108, lx1, 1010); boxHeader(lx0, lx1, 108, "A Letter to My Future Self", 22);
  sn("Dear Future Me...", lx0 + 24, 205, 22, "gy"); sn("Before you read this, remember...", lx0 + 24, 243, 22, "gy");
  const step = (900 - 270) / 15; rows("a.letter", lx0 + 17, lx1 - 17, 270 + step, 15, step);
  sn("Love,", (lx0 + lx1) / 2, 950, 22, "gy", "c"); sn("January Me", (lx0 + lx1) / 2, 986, 22, "gy", "c");
  rect(rx0, 108, rx1, 1010); boxHeader(rx0, rx1, 108, "Profile", 22);
  const prompts = ["Name:","Age:","Birthday:","Occupation:","Where I live:","Current favourite song:","Current favourite book:","Current hobby:","Current comfort food:","One thing that made me smile lately:","How would my friends describe me:","One thing I want people to remember about me:"];
  const st = (1010 - 16 - 148) / prompts.length;
  prompts.forEach((lab, i) => { const y = 148 + st * (i + 1) - 6; sn(lab, rx0 + 24, y - 4, 19, "gy");
    const wl = measure(lab, 19); hl(rx0 + 24 + wl + 10, rx1 - 17, y); field(`a.p${i}`, rx0 + 24 + wl + 10, y - 33, rx1 - 17 - (rx0 + 24 + wl + 10), 32, 20); });
}

function pHabit(m) {
  monthTitled("Habit & Mood Tracker", m, 103);
  const NH = habitCount(), nd = daysIn(m), PC = 70, dc = (X1 - PC - 387) / 31, id = `h${m}`, rh = 38, hy1 = 154 + NH * rh + 30, dy = hy1 - 534, XP = X1 - PC, sy0 = 154 + NH * rh, dayEls = [];
  R(X0, 108, X1, hy1, "frame"); R(X0, 108, X1, 154, "band"); sn("Habit", 122, 140, 22, "gy"); sn("Done", XP + PC / 2, 140, 19, "gy", "c");
  const ov = document.createElement("div"); ov.className = "a calc tot"; ov.style.cssText = `left:250px;top:112px;width:130px;height:38px;line-height:38px`; C.appendChild(ov); sn("Overall", 262, 140, 17, "cp");
  const first = firstDow(m), pcs = [], upd = () => { pcs.forEach(([e, r]) => { const k = habitDays(id, r, nd); e.textContent = (k || getF(`${id}.hn${r}`)) ? Math.round(k / nd * 100) + "%" : ""; }); const st = habitStats(id, nd, NH); ov.textContent = st.overall === null ? "" : st.overall + "%"; dayEls.forEach((e, d) => { e.textContent = st.dayPct[d] ? st.dayPct[d] + "%" : ""; });
    if (stEls) { stEls.o.textContent = st.overall === null ? "" : st.overall + "%"; stEls.b.textContent = st.best ? `${st.best.name} \u00B7 ${st.best.pct}%` : ""; stEls.p.textContent = st.perfect ? tf(st.perfect === 1 ? "{n} day" : "{n} days", { n: st.perfect }) : (st.overall === null ? "" : tx("none yet")); } };
  let stEls = null;
  for (let d = 0; d < 31; d++) {
    const cx = 387 + dc * (d + .5);
    if (d < nd) { dg(String(d + 1), cx, 129, 15, "", "c"); sn(WI[(first + d) % 7], cx, 149, 12, "cp", "c"); }
    else R(387 + dc * d + 1, 109, 387 + dc * (d + 1) - 1, hy1 - 1, "").style.background = "repeating-linear-gradient(135deg,#f6f6f6 0 5px,#fff 5px 10px)";
  }
  for (let r = 0; r < NH; r++) { const y = 154 + r * rh; hl(X0 + 1, X1 - 1, y, 2);
    const nf = field(`${id}.hn${r}`, X0 + 6, y + 4, 270, rh - 8, 20); nf.addEventListener("input", upd);
    const pc = document.createElement("div"); pc.className = "a calc"; pc.style.cssText = `left:${XP + 2}px;top:${y + 4}px;width:${PC - 6}px;height:${rh - 8}px;line-height:${rh - 8}px;text-align:center`; C.appendChild(pc); pcs.push([pc, r]);
    for (let d = 0; d < nd; d++) { const e = document.createElement("div"); e.className = "hcell" + (getF(`${id}.hc${r}.${d}`) ? " on" : "");
      e.style.cssText = `left:${387 + dc * d}px;top:${y}px;width:${dc}px;height:${rh}px`; e.setAttribute("role", "checkbox");
      e.addEventListener("click", () => { const on = !e.classList.contains("on"); e.classList.toggle("on", on); setF(`${id}.hc${r}.${d}`, on ? "1" : ""); upd(); }); C.appendChild(e); } }
  hl(X0 + 1, X1 - 1, sy0, 2); R(X0 + 1, sy0 + 1, X1 - 1, hy1 - 1, "band").style.opacity = ".7"; sn("Daily completion", 122, sy0 + 23, 19, "gy");
  for (let d = 0; d < nd; d++) { const e = document.createElement("div"); e.className = "a calc dcp"; e.style.cssText = `left:${387 + dc * d}px;top:${sy0 + 2}px;width:${dc}px;height:26px;line-height:26px`; C.appendChild(e); dayEls.push(e); }
  for (let d = 1; d < 31; d++) R(387 + dc * d, 155, 387 + dc * d + 1, hy1 - 1, "vl");
  R(387, 109, 388, hy1 - 1, "vl").style.background = "#aaa"; R(XP, 109, XP + 1, hy1 - 1, "vl").style.background = "#aaa";
  // mood table
  R(X0, 560 + dy, X1, 794 + dy, "frame"); R(X0, 560 + dy, X1, 590 + dy, "band"); sn("Mood", 122, 582 + dy, 21, "gy"); sn("color the circle that fits your day", 182, 580 + dy, 13, "cp"); sn("Days", XP + PC / 2, 582 + dy, 17, "gy", "c");
  for (let d = 0; d < nd; d++) dg(String(d + 1), 387 + dc * (d + .5), 580 + dy, 13, "", "c");
  R(387, 561 + dy, 388, 793 + dy, "vl").style.background = "#aaa"; R(XP, 561 + dy, XP + 1, 793 + dy, "vl").style.background = "#aaa";
  MOODS.forEach(([name, col], r) => { const y = 590 + dy + r * 34; hl(X0 + 1, X1 - 1, y, 2);
    R(125, y + 11, 137, y + 23, "dot").style.background = col; sn(name, 152, y + 24, 18, "gy");
    const cnt = document.createElement("div"); cnt.className = "a calc"; cnt.style.cssText = `left:${XP + 2}px;top:${y + 2}px;width:${PC - 6}px;height:30px;line-height:30px;text-align:center`; C.appendChild(cnt);
    const cnts = () => { let c = 0; for (let d = 0; d < nd; d++) if (getF(`${id}.mc${r}.${d}`)) c++; cnt.textContent = c || ""; }; cnts();
    for (let d = 0; d < nd; d++) { const e = document.createElement("div"); e.className = "mcell"; const cx = 387 + dc * (d + .5);
      e.style.cssText = `left:${cx - 11}px;top:${y + 6}px;width:22px;height:22px;--mc:${col}`; e.setAttribute("role", "checkbox");
      const k = `${id}.mc${r}.${d}`; const on = getF(k); if (on) { e.style.background = col; e.style.borderColor = col; }
      e.addEventListener("click", () => { const o = !getF(k); setF(k, o ? "1" : ""); e.style.background = o ? col : ""; e.style.borderColor = o ? col : ""; cnts(); }); C.appendChild(e); } });
  for (let d = 1; d < 31; d++) R(387 + dc * d, 591 + dy, 387 + dc * d + 1, 793 + dy, "vl").style.opacity = ".55";
  const by0 = 818 + dy, by1 = 1005, nr = Math.max(3, Math.floor((by1 - by0 - 78) / 26) + 1), bw = (X1 - X0 - 3 * 20) / 4;
  [["What went well", 0], ["What to change", 1], ["This month", 9], ["Notes", 2]].forEach(([lab, k], i) => {
    const x0 = Math.round(X0 + i * (bw + 20)), x1 = Math.round(x0 + bw);
    rect(x0, by0, x1, by1); sn(lab, x0 + 20, by0 + 26, 21, "gy"); hl(x0 + 18, x1 - 18, by0 + 38, true);
    if (k === 9) { stEls = {};
      [["Habits done", "o"], ["Most consistent", "b"], ["All habits done", "p"]].forEach(([l, key], j) => { const yy = by0 + 74 + j * Math.min(38, (by1 - by0 - 90) / 2.4); sn(l, x0 + 20, yy, 19, "gy");
        const e = dg("", x1 - 18, yy + 1, 21, "", "r"); e.style.maxWidth = "190px"; e.style.whiteSpace = "nowrap"; e.style.overflow = "hidden"; e.style.textOverflow = "ellipsis"; stEls[key] = e; hl(x0 + 18, x1 - 18, yy + 8); }); upd(); }
    else if (k < 2) { for (let q = 0; q < nr; q++) hl(x0 + 18, x1 - 18, by0 + 64 + q * 26); area(`${id}.t${k}`, x0 + 14, by0 + 42, x1 - x0 - 28, nr * 26, 26, 19); }
    else dotNotes(`${id}.t2`, x0 + 22, by0 + 58, x1 - 18, by1 - 13);
  });
}

function pSoon(i) {
  let title = "Coming soon", sub = "";
  if (i === P_VISION) title = "Vision Board"; else if (i === P_SHOP) title = "Shopping List";
  else if (i >= P_GOALS) title = i === P_GOALS ? "Yearly Goals" : "Quarterly Goals";
  else if (i >= 73 && i <= 84) { title = "Budget Tracker"; sub = MONTHS[i - 73]; }
  else if (i >= 89 && i <= 100) { title = "Wellness & Nutrition"; sub = MONTHS[i - 89]; }
  titled(title, sub || "2027");
  R(560, 330, 1360, 700, "card");
  sn("This page is coming soon", 960, 520, 40, "gy", "c"); sn("It's being drawn in the same style as the rest of your planner.", 960, 580, 21, "cp", "c");
  const r = [800, 620, 1120, 676]; button(r, "Back to start", 21); hs(r, P_HOME, "Back to start");
}


/* ------------------------------------------------------------ remaining pages (tablet) */
function parseNum(v) { let t = String(v || "").replace(/\s/g, ""); if (!t) return null; if (/,\d{1,2}$/.test(t) && !/\./.test(t)) t = t.replace(",", "."); else t = t.replace(/,/g, ""); t = t.replace(/[^0-9.\-]/g, ""); const n = parseFloat(t); return isNaN(n) ? null : n; }
const fmtNum = n => { const r = Math.round(n * 100) / 100, w = Number.isInteger(r) ? 0 : 2; return r.toLocaleString(LOC, { minimumFractionDigits: w, maximumFractionDigits: w }); };
const curSym = () => pref.currency === "none" ? "" : (pref.currency || "\u20AC");
const money = n => (n < 0 ? "\u2212" : "") + curSym() + fmtNum(Math.abs(n));
const progPct = (a, p) => p > 0 ? Math.max(0, Math.round(a / p * 100)) : null;
const BCAT_PH = ["Housing", "Groceries", "Transport", "Utilities", "Eating out", "Health", "Fun", "Shopping", "Subscriptions", "Self-care", "Gifts", "Travel", "Education", "Other"], BSAV_PH = ["Emergency fund", "Holiday", "New car", "Personal savings", "Other"];
function bOverview(id) {   // the categories closest to (or over) their planned budget
  const rows = []; for (let r = 0; r < 14; r++) { const n = getF(`${id}.cat${r}.n`).trim(), a = parseNum(getF(`${id}.cat${r}.a`)) || 0, p = parseNum(getF(`${id}.cat${r}.p`)) || 0; if (p > 0) rows.push({ n: n || `${tx("Category")} ${r + 1}`, a, p, pct: Math.round(a / p * 100) }); }
  rows.sort((x, y) => y.pct - x.pct);
  return rows.length ? rows.slice(0, 5).map(x => `<div class="bov"><div class="bovh"><b>${esc(x.n)}</b><span>${money(x.a)} / ${money(x.p)}</span></div><div class="dmeter${x.pct > 100 ? " over" : ""}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100, x.pct)}"><i style="width:${Math.min(100, x.pct)}%"></i></div><small>${esc(tf("{n}% of budget used", { n: x.pct }))}</small></div>`).join("") : `<p class="bempty">${esc(tx("Add planned amounts to see how much of each budget you've used"))}</p>`;
}
function mealLive(root) {
  const mp = root.querySelector("[data-mprog]"); if (!mp) return; let n = 0;
  root.querySelectorAll("[data-wk]").forEach(e => { const k = e.dataset.wk, c = [0, 1, 2].filter(x => getF(`${k}.${x}`).trim()).length; n += c; e.textContent = c + "/3"; e.classList.toggle("full", c === 3); });
  mp.querySelector("[data-mptext]").textContent = tf("{a} of {b} meals planned", { a: n, b: 15 });
  const bar = mp.querySelector(".dmeter"); bar.setAttribute("aria-valuenow", pctOf(n, 15)); bar.querySelector("i").style.width = pctOf(n, 15) + "%";
}
function budgetLive(root) {
  const pg = root.querySelector("[data-bpage]"); if (!pg) return; const id = pg.dataset.bpage, t = budgetTotals(id), vals = { inc: t.inc, sava: t.sava, cata: t.cata, remain: t.inc - t.sava - t.cata };
  pg.querySelectorAll("[data-bcard]").forEach(e => { const v = vals[e.dataset.bcard]; e.textContent = money(v); e.classList.toggle("neg", e.dataset.bcard === "remain" && v < 0); });
  const bar = (el, p) => { el.querySelector("i").style.width = Math.min(100, p || 0) + "%"; };
  pg.querySelectorAll("[data-sp]").forEach(e => { const k = e.dataset.sp, p = progPct(parseNum(getF(k + ".1")) || 0, parseNum(getF(k + ".0")) || 0); bar(e.querySelector(".sbar"), p); e.querySelector("b").textContent = p === null ? "" : p + "%"; });
  const all = pg.querySelector("[data-sall]"); if (all) { const p = progPct(t.sava, t.savp); bar(all.querySelector(".sbar"), p); all.querySelector("b").textContent = p === null ? "-" : p + "%"; }
  const ov = pg.querySelector("[data-bover]"); if (ov) ov.innerHTML = bOverview(id);
}
function diffText(p, a) { const pn = parseNum(p), an = parseNum(a); if (pn === null && an === null) return ""; return fmtNum((pn || 0) - (an || 0)); }
function budgetTotals(id) {   // live sums for one budget month
  const sum = (k, n, c) => { let t = 0; for (let r = 0; r < n; r++) { const v = parseNum(getF(`${id}.${k}${r}.${c}`)); if (v !== null) t += v; } return t; };
  const inc = sum("inc", 8, 1), savp = sum("sav", 5, 0), sava = sum("sav", 5, 1), cata = sum("cat", 14, "a"), catp = sum("cat", 14, "p");
  return { inc, savp, sava, cata, catp, catd: catp - cata };
}
function headLabel(x0, x1, y, text, size) { sn(text, (x0 + x1) / 2, y, size || 18, "gy", "c"); }
function pill(r, label, size, target) {
  const b = R(r[0], r[1], r[2], r[3], "pillb"); sn(label, (r[0] + r[2]) / 2, (r[1] + r[3]) / 2 + 6, size || 20, "cp", "c");
  if (target !== undefined) hs(r, target, label); return b;
}

function pBudget(m) {
  const id = `b${m}`; monthTitled("Budget Tracker", m, 73);
  const watch = [], bt = (right, y0, label) => { const e = document.createElement("div"); e.className = "a btot"; e.style.cssText = `left:${right - 240}px;top:${y0}px;width:240px;height:44px`; e.innerHTML = `<i>${label}</i><b></b>`; C.appendChild(e); return e.querySelector("b"); };
  const tInc = bt(911, 108, "Total"), tSavP = bt(1369, 108, "Total"), tSavA = bt(1797, 108, "Total");
  [[107, 927, "Income", ["Source", "Amount"], 615, "inc"], [957, 1813, "Savings", ["Planned Savings", "Actual Savings"], 1385, "sav"]].forEach(([x0, x1, lab, cols, vx, key]) => {
    R(x0, 108, x1, 356, "frame"); R(x0, 108, x1, 152, "band"); sn(lab, x0 + 16, 138, 20, "gy");
    headLabel(x0, vx, 175, cols[0]); headLabel(vx, x1, 175, cols[1]); vl(vx, 152, 356);
    for (let r = 0; r < 5; r++) { const y = 186 + r * 34; hl(x0 + 1, x1 - 1, y, 2);
      [[x0, vx], [vx, x1]].forEach(([a, b], c) => { const f = field(`${id}.${key}${r}.${c}`, a + 4, y + 3, b - a - 8, 28, 19); if (key === "sav" || c === 1) watch.push(f); }); }
  });
  const xs = [107, 353, 542, 734, 927];
  R(107, 392, 927, 1010, "frame"); R(107, 392, 927, 436, "band"); R(109, 973, 925, 1009, "band");
  ["Categories", "Actual Spend", "Planned Spend", "Difference"].forEach((l, i) => headLabel(xs[i], xs[i + 1], 422, l, 20));
  for (let i = 1; i < 4; i++) vl(xs[i], 392, 1010);
  const RH = (972 - 436) / 14;
  for (let r = 0; r < 14; r++) { const y = 436 + r * RH; hl(108, 926, y, 2);
    field(`${id}.cat${r}.n`, 111, y + 4, 238, RH - 7, 19);
    const fa = field(`${id}.cat${r}.a`, 357, y + 4, 181, RH - 7, 19), fp = field(`${id}.cat${r}.p`, 546, y + 4, 184, RH - 7, 19); watch.push(fa, fp);
    const d = document.createElement("div"); d.className = "a calc"; d.style.cssText = `left:738px;top:${y + 4}px;width:185px;height:${RH - 7}px;line-height:${RH - 7}px`; C.appendChild(d);
    const upd = () => { d.textContent = diffText(fp.value, fa.value); const n = parseNum(d.textContent); d.classList.toggle("neg", n !== null && n < 0); }; upd(); fa.addEventListener("input", upd); fp.addEventListener("input", upd); }
  hl(108, 926, 972, 2); sn("Total", 123, 998, 21, "gy");
  const tot = (x, w) => { const e = document.createElement("div"); e.className = "a calc tot"; e.style.cssText = `left:${x}px;top:973px;width:${w}px;height:36px;line-height:36px`; C.appendChild(e); return e; };
  const tCatA = tot(357, 181), tCatP = tot(546, 184), tCatD = tot(738, 185);
  const sumUp = () => { const t = budgetTotals(id), show = (e, n, any) => { e.textContent = any ? fmtNum(n) : ""; };
    show(tInc, t.inc, true); show(tSavP, t.savp, true); show(tSavA, t.sava, true); show(tCatA, t.cata, true); show(tCatP, t.catp, true); show(tCatD, t.catd, true); tCatD.classList.toggle("neg", t.catd < 0); };
  watch.forEach(f => f.addEventListener("input", sumUp)); sumUp();
  rect(957, 392, X1, 1010); sn("Purchases", 975, 419, 20, "gy"); hl(974, 1796, 432, true);
  rows(`${id}.pur`, 974, 1796, 470, 15, 37.67, { circles: 1 });
}

function pWellness(m) {
  const id = `wl${m}`; monthTitled("Wellness & Nutrition", m, 89);
  rect(107, 108, 502, 330); sn("My Fitness Goals", 125, 135, 19, "gy"); hl(124, 485, 148, true);
  for (let i = 0; i < 4; i++) { const y = 187 + i * 41; sn(`${i + 1}.`, 129, y - 2, 18, "gy"); hl(151, 485, y); field(`${id}.fit${i}`, 151, y - 33, 334, 32, 19); }
  rect(532, 108, 927, 330); sn("My Wellness Goals", 550, 135, 19, "gy"); hl(549, 910, 148, true);
  ["Water:", "Sleep:", "Steps:", "Other:"].forEach((l, i) => { const y = 187 + i * 41; sn(l, 554, y - 2, 18, "gy"); const x = 554 + measure(l, 18) + 8; hl(x, 910, y); field(`${id}.well${i}`, x, y - 33, 910 - x, 32, 19); });
  rect(957, 108, X1, 330); sn("Monthly Grocery Staples", 975, 135, 19, "gy"); hl(974, 1796, 148, true);
  for (let i = 0; i < 4; i++) { const y = 187 + i * 41; [[982, 1002, 1370], [1408, 1428, 1796]].forEach(([cx, lx, ex], c) => { hl(lx, ex, y); check(`${id}.gro${i}.${c}.c`, cx, y - 6, 7.2); field(`${id}.gro${i}.${c}`, lx, y - 33, ex - lx, 32, 19); }); }
  // workout split
  R(107, 360, 927, 1010, "frame"); R(107, 360, 927, 404, "band"); sn("Current Workout Split", 123, 390, 20, "gy");
  const wx = [107, 517, 747, 927]; ["Workout", "Time", "Reps"].forEach((l, i) => headLabel(wx[i], wx[i + 1], 427, l, 18));
  vl(517, 404, 1010); vl(747, 404, 1010);
  for (let r = 0; r < 10; r++) { const y = 436 + r * 57.4; hl(108, 926, y, 2); for (let c = 0; c < 3; c++) field(`${id}.wo${r}.${c}`, wx[c] + 4, y + 10, wx[c + 1] - wx[c] - 8, 38, 19); }
  // meal prep
  R(957, 360, X1, 1010, "frame"); R(957, 360, X1, 404, "band"); sn("Weekly Meal Prep Planner", 973, 390, 20, "gy");
  vl(1075, 404, 1010); vl(1209, 404, 1010);
  const mh = (1010 - 404) / 15;
  for (let w = 0; w < 5; w++) { sn(tf("Week {n}", { n: w + 1 }), 1016, 404 + mh * (w * 3 + 1.5) + 6, 19, "gy", "c");
    ["Breakfast", "Lunch", "Dinner"].forEach((meal, k) => { const y = 404 + mh * (w * 3 + k); sn(meal, 1142, y + 25, 15, "cp", "c"); field(`${id}.meal${w}.${k}`, 1213, y + 4, 596, mh - 8, 19);
      if (k > 0) hl(1076, 1812, y, 2); });
    if (w > 0) hl(958, 1812, 404 + mh * w * 3); }
}

function pShopping() {
  titled("My Wishlist & Shopping List"); sn("Week of", X1 - 150, 78.8, 22, "pk", "r"); hl(X1 - 140, X1, 79, true); field("shop.week", X1 - 140, 52, 140, 26, 20);
  [[107, 945, 108, 548], [975, 1813, 108, 548], [107, 945, 570, 1010], [975, 1813, 570, 1010]].forEach(([x0, x1, y0, y1], b) => {
    rect(x0, y0, x1, y1); sn("Category:", x0 + 18, y0 + 27, 20, "gy"); const lx = x0 + 18 + measure("Category:", 20) + 8; field(`shop${b}.cat`, lx, y0 + 5, x1 - 18 - lx, 32, 20);
    hl(x0 + 17, x1 - 17, y0 + 40, true); rows(`shop${b}`, x0 + 17, x1 - 17, y0 + 78, 10, 38.44, { circles: 1 });
  });
}


/* ------------------------------------------------------------ money dashboard, bills & subscriptions, monthly reset, habits */
const STAR_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.2 1.2-6.5L2.5 9.5l6.6-.9z"/></svg>';
function yearData() {
  const rows = Array.from({ length: 12 }, (_, m) => budgetTotals("b" + m)), sum = k => rows.reduce((a, t) => a + t[k], 0);
  const used = rows.map((t, m) => { for (const k of ["inc", "savp", "sava", "cata", "catp"]) if (t[k]) return true; return false; });
  return { rows, used, inc: sum("inc"), savp: sum("savp"), sava: sum("sava"), cata: sum("cata"), catp: sum("catp"), remain: rows.reduce((a, t) => a + (t.catp > 0 ? t.catp - t.cata : 0), 0) };
}
function topCats(n) {
  const map = new Map();
  for (let m = 0; m < 12; m++) for (let r = 0; r < 14; r++) {
    const nm = getF(`b${m}.cat${r}.n`).trim(), v = parseNum(getF(`b${m}.cat${r}.a`)); if (!nm || v === null || v <= 0) continue;
    const k = nm.toLowerCase(), e = map.get(k) || { name: nm, v: 0 }; e.v += v; map.set(k, e);
  }
  return [...map.values()].sort((a, b) => b.v - a.v).slice(0, n);
}
const goalPct = d => { const g = parseNum(getF("dash.goal")); return g && g > 0 ? Math.max(0, Math.min(100, Math.round(d.sava / g * 100))) : 0; };
function pDash() {
  titled("Money Dashboard", "2027"); const d = yearData();
  const cw = (X1 - X0 - 3 * 22) / 4;
  [["Income", d.inc], ["Spent", d.cata], ["Saved", d.sava], ["Left in budget", d.remain]].forEach(([l, v], i) => {
    const x0 = X0 + i * (cw + 22), r = [x0, 108, x0 + cw, 220]; R(r[0], r[1], r[2], r[3], "card"); T(l, x0 + cw / 2, 134, 24, "sn gy", "c");
    const e = T(fmtNum(v), x0 + cw / 2, 183, 38, "dg", "c"); if (v < 0) e.style.color = "var(--pink-d)"; });
  /* month table */
  const xs = [107, 287, 487, 687, 887, 1087], y0 = 248, hh = 44, rh = 55, ty = y0 + hh + 12 * rh;
  R(107, y0, 1087, 1010, "frame"); R(107, y0, 1087, y0 + hh, "band"); R(108, ty, 1086, 1009, "band");
  ["Month", "Income", "Planned spend", "Actual spend", "Saved"].forEach((l, i) => headLabel(xs[i], xs[i + 1], y0 + 30, l, 19));
  for (let i = 1; i < 5; i++) vl(xs[i], y0, 1010);
  const maxS = Math.max(1, ...d.rows.map(t => t.cata));
  d.rows.forEach((t, m) => { const y = y0 + hh + m * rh; hl(108, 1086, y, 2);
    if (t.cata > 0) { const b = R(xs[3] + 12, y + rh - 14, xs[3] + 12 + Math.round((xs[4] - xs[3] - 24) * t.cata / maxS), y + rh - 8, ""); b.style.background = "var(--pink-l)"; b.style.borderRadius = "3px"; }
    sn(MONTHS[m], xs[0] + 18, y + 36, 22, "gy"); hs([108, y + 1, xs[1] - 1, y + rh - 1], 73 + m, MONTHS[m]).style.borderRadius = "0";
    [t.inc, t.catp, t.cata, t.sava].forEach((v, c) => { if (d.used[m]) { const e = dg(fmtNum(v), xs[c + 2] - 16, y + 34, 21, "", "r"); } }); });
  sn("Year", xs[0] + 18, ty + 38, 23, "gy"); [d.inc, d.catp, d.cata, d.sava].forEach((v, c) => { const e = dg(fmtNum(v), xs[c + 2] - 16, ty + 36, 22, "", "r"); e.style.fontWeight = "600"; });
  /* savings goal */
  const gx0 = 1117; rect(gx0, 248, X1, 470); boxHeader(gx0, X1, 248, "Savings goal");
  sn("My savings goal", gx0 + 18, 320, 21, "gy"); hl(gx0 + 17, X1 - 17, 326); const gf = field("dash.goal", gx0 + 230, 292, X1 - 17 - gx0 - 230, 34, 21, "right");
  const bx0 = gx0 + 18, bx1 = X1 - 18, pct = goalPct(d); R(bx0, 354, bx1, 380, "").style.cssText += ";background:#F1F1F1;border-radius:13px";
  const fillE = R(bx0, 354, bx0 + 26, 380, ""); fillE.style.cssText += ";background:var(--pink);border-radius:13px";
  sn("Saved so far", bx0, 436, 21, "gy"); const pctT = T(tf("{n}% of goal", { n: pct }), (bx0 + bx1) / 2 + 40, 424, 20, "dg", "c"); dg(fmtNum(d.sava), bx1, 434, 24, "", "r");
  const paintGoal = () => { const p = goalPct(d); fillE.style.width = Math.max(26, Math.round((bx1 - bx0) * p / 100)) + "px"; fillE.style.display = p > 0 ? "" : "none"; pctT.textContent = tf("{n}% of goal", { n: p }); }; paintGoal(); gf.addEventListener("input", paintGoal);
  rect(gx0, 500, X1, 686); boxHeader(gx0, X1, 500, "My money goal for the year"); rows("dash.mg", gx0 + 17, X1 - 17, 580, 3, 38);
  /* top spending */
  rect(gx0, 716, X1, 1010); boxHeader(gx0, X1, 716, "Where my money went"); const top = topCats(6);
  if (!top.length) { sn("Add category names and amounts in your monthly budgets to see this.", (gx0 + X1) / 2, 870, 19, "cp", "c"); }
  else { const mx = top[0].v; top.forEach((c, i) => { const y = 790 + i * 36, e = dg(c.name, gx0 + 20, y, 20, "", "l"); e.style.maxWidth = "190px"; e.style.whiteSpace = "nowrap"; e.style.overflow = "hidden"; e.style.textOverflow = "ellipsis";
    const bx = gx0 + 226, bw = X1 - 150 - bx; R(bx, y - 17, bx + bw, y - 3, "").style.cssText += ";background:#F6F6F6;border-radius:7px";
    R(bx, y - 17, bx + Math.max(8, Math.round(bw * c.v / mx)), y - 3, "").style.cssText += ";background:var(--pink);border-radius:7px"; dg(fmtNum(c.v), X1 - 18, y + 1, 20, "", "r"); }); }
}
function billTotals() {
  let mo = 0, yr = 0; for (let r = 0; r < 16; r++) { const a = parseNum(getF(`bl${r}.a`)); if (a === null) continue; if (getF(`bl${r}.f`) === "y") yr += a; else mo += a; }
  return { month: mo + yr / 12, year: mo * 12 + yr };
}
function pBills() {
  titled("Bills & Subscriptions", "2027");
  const xs = [107, 447, 597, 737, 877], mw = (X1 - 877) / 12, RH = 46, y0 = 108, hh = 44, ty = y0 + hh + 16 * RH;
  R(107, y0, X1, ty + 56, "frame"); R(107, y0, X1, y0 + hh, "band"); R(108, ty, X1 - 1, ty + 55, "band");
  ["Bill / Subscription", "Amount", "Due date", "Monthly / Yearly"].forEach((l, i) => headLabel(xs[i], xs[i + 1], y0 + 30, l, i === 3 ? 16 : 19));
  for (let m = 0; m < 12; m++) headLabel(877 + m * mw, 877 + (m + 1) * mw, y0 + 30, MS[m], 17);
  for (let i = 1; i < 4; i++) vl(xs[i], y0, ty + 56); vl(877, y0, ty + 56);
  for (let r = 0; r < 16; r++) { const y = y0 + hh + r * RH; hl(108, X1 - 1, y, 2);
    field(`bl${r}.n`, xs[0] + 4, y + 7, xs[1] - xs[0] - 8, 32, 20); field(`bl${r}.a`, xs[1] + 4, y + 7, xs[2] - xs[1] - 8, 32, 20, "right"); field(`bl${r}.d`, xs[2] + 4, y + 7, xs[3] - xs[2] - 8, 32, 20, "center");
    const fq = document.createElement("div"); fq.className = "a fq"; fq.setAttribute("role", "button"); fq.style.cssText = `left:${xs[3] + 6}px;top:${y + 7}px;width:${xs[4] - xs[3] - 12}px;height:32px;line-height:32px`;
    const showF = () => { const has = getF(`bl${r}.n`) || getF(`bl${r}.a`); fq.textContent = tx(getF(`bl${r}.f`) === "y" ? "Yearly" : "Monthly"); fq.classList.toggle("y", getF(`bl${r}.f`) === "y"); fq.classList.toggle("dim", !has); }; showF();
    fq.addEventListener("click", () => { setF(`bl${r}.f`, getF(`bl${r}.f`) === "y" ? "" : "y"); showF(); sumB(); }); C.appendChild(fq);
    C.querySelectorAll(`[data-id="bl${r}.n"],[data-id="bl${r}.a"]`).forEach(f => f.addEventListener("input", showF));
    for (let m = 0; m < 12; m++) check(`bl${r}.p${m}`, 877 + (m + .5) * mw, y + RH / 2, 11); }
  sn("Per month", 125, ty + 38, 22, "gy"); sn("Per year", 640, ty + 38, 22, "gy");
  const mkv = (x) => { const e = document.createElement("div"); e.className = "a calc tot"; e.style.cssText = `left:${x}px;top:${ty + 10}px;width:150px;height:36px;line-height:36px`; C.appendChild(e); return e; };
  const vM = mkv(432), vY = mkv(730);
  const sumB = () => { const t = billTotals(); vM.textContent = fmtNum(t.month); vY.textContent = fmtNum(t.year); }; sumB();
  C.querySelectorAll('[data-id^="bl"][data-id$=".a"]').forEach(f => f.addEventListener("input", sumB));
  sn("Tap Monthly / Yearly to switch. Tick a month when the bill is paid.", 960, 1000, 19, "cp", "c");
}
function pReset(m) {
  const id = `r${m}`; monthTitled("Monthly Reset", m, 123);
  const cols = [[107, 945], [975, 1813]], rowsY = [[108, 400], [428, 720], [748, 1010]];
  const box = (c, rw, label, key, n) => { const [x0, x1] = cols[c], [y0, y1] = rowsY[rw]; rect(x0, y0, x1, y1); boxHeader(x0, x1, y0, label);
    const k = n || Math.floor((y1 - y0 - 78 + 38 - 8) / 38); rows(`${id}.${key}`, x0 + 17, x1 - 17, y0 + 78, k, 38); };
  box(0, 0, "What went well?", "a"); box(1, 0, "What didn't go as planned?", "b"); box(0, 1, "What did I accomplish?", "c"); box(1, 1, "What do I want to improve?", "d");
  { const [x0, x1] = cols[0], [y0, y1] = rowsY[2]; rect(x0, y0, x1, y1); boxHeader(x0, x1, y0, "My priorities for next month");
    for (let i = 0; i < 5; i++) { const y = y0 + 78 + i * 38; sn(`${i + 1}.`, x0 + 22, y - 6, 19, "gy"); hl(x0 + 46, x1 - 17, y); field(`${id}.p${i}`, x0 + 46, y - 35, x1 - 17 - x0 - 46, 34, 20); } }
  { const [x0, x1] = cols[1], [y0, y1] = rowsY[2]; rect(x0, y0, x1, y1); boxHeader(x0, x1, y0, "Monthly rating");
    stars(`${id}.rate`, (x0 + x1) / 2, y0 + 112, 66, 26); T("tap a star", (x0 + x1) / 2, y0 + 168, 18, "sn cp", "c");
    sn("My word for the month", x0 + 18, y0 + 232, 21, "gy"); const lx = x0 + 18 + measure(tx("My word for the month"), 21) + 10; hl(lx, x1 - 17, y0 + 238); field(`${id}.word`, lx, y0 + 202, x1 - 17 - lx, 36, 22); }
}
function stars(id, cx, cy, size, gap) {
  const n = 5, w = size + gap, x0 = cx - (n * w - gap) / 2, els = [], cur = +getF(id) || 0;
  for (let i = 0; i < n; i++) { const e = document.createElement("div"); e.className = "a star" + (i < cur ? " on" : ""); e.setAttribute("role", "button"); e.setAttribute("aria-label", `${i + 1} / 5`);
    e.style.cssText = `left:${x0 + i * w}px;top:${cy - size / 2}px;width:${size}px;height:${size}px`; e.innerHTML = STAR_SVG;
    e.addEventListener("click", () => { const v = +getF(id) || 0, nv = v === i + 1 ? 0 : i + 1; setF(id, nv ? String(nv) : ""); els.forEach((x, k) => x.classList.toggle("on", k < nv)); });
    els.push(e); C.appendChild(e); }
}
const habitCount = () => { const n = parseInt(pref.habits, 10); return [5, 7, 10].includes(n) ? n : 10; };
function habitDays(id, r, nd) { let c = 0; for (let d = 0; d < nd; d++) if (getF(`${id}.hc${r}.${d}`)) c++; return c; }
function habitStats(id, nd, NH) {
  const used = []; for (let r = 0; r < NH; r++) if (habitDays(id, r, nd) || getF(`${id}.hn${r}`)) used.push(r);
  const dayPct = Array.from({ length: nd }, (_, d) => used.length ? Math.round(used.filter(r => getF(`${id}.hc${r}.${d}`)).length / used.length * 100) : 0);
  let best = null, tot = 0; used.forEach(r => { const k = habitDays(id, r, nd); tot += k; if (k > 0 && (!best || k > best.k)) best = { k, name: getF(`${id}.hn${r}`) || tf("Habit {n}", { n: r + 1 }) }; });
  return { overall: used.length ? Math.round(tot / (used.length * nd) * 100) : null, dayPct, perfect: used.length ? dayPct.filter(p => p === 100).length : 0, best: best ? { name: best.name, pct: Math.round(best.k / nd * 100) } : null };
}
function habitOverall(id, nd, NH) { let c = 0, rowsUsed = 0; for (let r = 0; r < NH; r++) { const k = habitDays(id, r, nd); if (k || getF(`${id}.hn${r}`)) { rowsUsed++; c += k; } } return rowsUsed ? Math.round(c / (rowsUsed * nd) * 100) : null; }

function pYearGoals() {
  titled("Yearly Goals");
  sn("Word of the Year", 107, 148, 20, "gy"); hl(251, 640, 152); field("yg.word", 251, 120, 389, 32, 20);
  sn("Intention for the Year", 700, 148, 20, "gy"); hl(878, X1, 152); field("yg.int", 878, 120, 935, 32, 20);
  const cols = [107, 685, 1263], names = [["Health", "Love & Family", "Career"], ["Finance", "Home", "Fun"]], ys = [190, 516];
  ys.forEach((y0, r) => cols.forEach((x0, c) => { const x1 = x0 + 550, k = r * 3 + c;
    rect(x0, y0, x1, y0 + (r ? 300 : 300)); sn(names[r][c], x0 + 22, y0 + 34, 23, "gy"); hl(x0 + 22, x0 + 92, y0 + 46, true);
    rows(`yg${k}`, x0 + 22, x1 - 22, y0 + 84, 5, 44, { circles: 1, ln: 22, cx: 8 }); }));
  sn("Goals by season", 107, 894, 22, "gy"); hl(107, 297, 906, true);
  ["Jan - Mar", "Apr - Jun", "Jul - Sep", "Oct - Dec"].forEach((l, i) => pill([400 + i * 326, 864, 700 + i * 326, 918], l, 21, P_GOALS + 1 + i));
  sn("tap a season to plan it", 1039, 954, 14, "cp", "c");
}

function pQuarter(q) {
  const id = `q${q}`, ms = [MONTHS[q * 3], MONTHS[q * 3 + 1], MONTHS[q * 3 + 2]];
  titled(`${tx("Goals:")} ${MS[q * 3]} - ${MS[q * 3 + 2]}`); pill([1643, 44, 1813, 82], "Yearly Goals", 19, P_GOALS);
  sn("Top 3 Priorities", 107, 132, 23, "gy"); hl(107, 177, 144, true);
  for (let i = 0; i < 3; i++) { const y0 = 165 + i * 126, c = R(110, y0, 148, y0 + 38, "dot pcirc"); dg(String(i + 1), 129, y0 + 26, 19, "", "c");
    [196, 238].forEach((ly, k) => { const y = ly + i * 126; hl(165, 527, y); field(`${id}.pri${i}.${k}`, 165, y - 32, 362, 31, 19); }); }
  sn("Milestones", 566, 132, 23, "gy"); hl(566, 636, 144, true);
  [[566, 964], [990, 1389], [1415, 1813]].forEach(([x0, x1], c) => { rect(x0, 162, x1, 536); sn(ms[c], x0 + 18, 192, 21, "gy"); hl(x0 + 18, x1 - 18, 203, true);
    rows(`${id}.ms${c}`, x0 + 18, x1 - 18, 240, 9, 34, { circles: 1, cx: 8, ln: 22 }); });
  sn("Habits to build", 107, 590, 23, "gy"); hl(107, 177, 602, true);
  rows(`${id}.hab`, 107, 527, 646, 5, 42, { circles: 1, cx: 8, ln: 22 });
  [["Wins", 566, 1176, "win"], ["Lessons", 1202, X1, "les"]].forEach(([l, x0, x1, k]) => { rect(x0, 562, x1, 826); sn(l, x0 + 18, 592, 21, "gy"); hl(x0 + 18, x1 - 18, 603, true);
    for (let i = 0; i < 6; i++) hl(x0 + 18, x1 - 18, 640 + i * 34); area(`${id}.${k}`, x0 + 14, 608, x1 - x0 - 28, 205, 34, 19); });
  rect(107, 856, X1, 1006); sn("Notes", 125, 884, 21, "gy"); dotNotes(`${id}.notes`, 132, 901, 1782, 999);
}

/* ------------------------------------------------------------ vision board collage (App mode) */
/* Items live in store.imgs["3"] (same list the book page shows): photo {id,src,r,w,x,y,a}, text {id,k:"t",txt,x,y,w,fs,f:"s"|"n",c,a,h}.
   Coordinates are on a virtual 1920 x 1440 board; the list order is the stacking order. Background colour is in store.f["vb.bg"]. */
const VB_W = 1920, VB_H = 1440;
const VB_BGS = [["#ffffff", "White"], ["#fff4f9", "Blush"], ["#fbdbe8", "Rose"], ["#fde8dc", "Peach"], ["#efe6f7", "Lilac"], ["#e4efe3", "Sage"], ["#f6efe2", "Cream"], ["#3d3238", "Plum"], ["p:dots", "Dots"], ["p:lines", "Lines"], ["p:grid", "Grid"]];
const VB_COLORS = [["#d9689a", "Pink"], ["#44363e", "Plum"], ["#ffffff", "White"], ["#b08a2c", "Gold"]];
const VB_QUOTES = ["This is my year", "I am capable of amazing things", "Choose joy", "Trust the process", "Make it happen", "Grow through what you go through"];
const vbBg = () => getF("vb.bg") || "#fff4f9";
function vbBgStyle(v) {
  const u = "calc(100cqw / 1920 * ";
  if (v === "p:dots") return `background:radial-gradient(circle,#eaa9c6 ${u}3),transparent ${u}4)) 0 0/${u}36) ${u}36),#fff4f9`;
  if (v === "p:lines") return `background:repeating-linear-gradient(0deg,#fff4f9 0,#fff4f9 ${u}44),#f6cfdf ${u}44),#f6cfdf ${u}46)),#fff4f9`;
  if (v === "p:grid") return `background:linear-gradient(#f3cfe0 ${u}2),transparent ${u}2)) 0 0/${u}48) ${u}48),linear-gradient(90deg,#f3cfe0 ${u}2),transparent ${u}2)) 0 0/${u}48) ${u}48),#fff9fc`;
  return `background:${v}`;
}
const vbList = () => { store.imgs = store.imgs || {}; return store.imgs["3"] || (store.imgs["3"] = []); };
const vbFont = o => o.f === "n" ? "Nunito,system-ui,sans-serif;font-weight:800" : "'Pinyon Script',cursive";
function vbPos(o) { return `left:${o.x / VB_W * 100}%;top:${o.y / VB_H * 100}%;width:${o.w / VB_W * 100}%;transform:rotate(${o.a || 0}deg)`; }
function vbItem(o) {
  const t = o.k === "t", inner = t ? `<span class="vbt" style="font-family:${vbFont(o)}">${esc(o.txt || "")}</span>` : `<img alt="${esc(tx("Vision board picture"))}" draggable="false" src="${o.src}" style="aspect-ratio:${1 / o.r}">`;
  return `<div class="vbi${t ? " vbtx" : ""}${vbSel === o.id ? " sel" : ""}" data-id="${o.id}" style="${vbPos(o)};${t ? `--fs:${o.fs};color:${esc(o.c || "#d9689a")}` : ""}">${inner}<button type="button" class="vbx" aria-label="${esc(tx("Remove"))}"></button><span class="vbh" aria-hidden="true"></span><span class="vbr" aria-hidden="true"></span></div>`;
}
function pVisionApp() {
  const sw = VB_BGS.map(([v, n]) => `<button type="button" class="vbsw${v.startsWith("p:") ? " pat" : ""}" data-vbbg="${v}" aria-label="${esc(tx(n))}" title="${esc(tx(n))}" aria-pressed="${vbBg() === v}" style="${v.startsWith("p:") ? `--p:${v.slice(2)}` : `background:${v}`}"></button>`).join("");
  const col = VB_COLORS.map(([v, n]) => `<button type="button" class="vbsw" data-vbc="${v}" aria-label="${esc(tx(n))}" title="${esc(tx(n))}" style="background:${v}"></button>`).join("");
  const q = VB_QUOTES.map(t => `<button type="button" class="vbq" data-vbq="${esc(t)}">${esc(tx(t))}</button>`).join("");
  const b = (a, ic, l) => `<button type="button" class="vbb" data-vbs="${a}" title="${esc(tx(l))}" aria-label="${esc(tx(l))}">${ic}<span>${esc(tx(l))}</span></button>`;
  const P = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  return `${phHead("My 2027")}<div class="pg vbpage"><section class="vbcard" data-vbcard>
    <div class="vbtools">
      <button type="button" class="vbb pri" data-vbt="photo">${P("M12 5v14M5 12h14")}<span>${esc(tx("Add photos"))}</span></button>
      <button type="button" class="vbb" data-vbt="text"><b class="vbaa">Aa</b><span>${esc(tx("Add text"))}</span></button>
      <button type="button" class="vbb" data-vbt="bg" aria-expanded="false">${P("M4 4h16v16H4zM4 14l5-5 6 6 2-2 3 3")}<span>${esc(tx("Background"))}</span></button>
      <button type="button" class="vbb" data-vbt="save">${P("M12 4v11M7 11l5 5 5-5M5 20h14")}<span>${esc(tx("Save as image"))}</span></button>
      <button type="button" class="vbb" data-vbt="full" aria-pressed="false">${P("M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5")}<span data-vbfull>${esc(tx("Full screen"))}</span></button>
      <input type="file" id="vbFile" accept="image/*" multiple hidden></div>
    <div class="vbbgs" hidden role="group" aria-label="${esc(tx("Background"))}">${sw}</div>
    <div class="vbsel" hidden>
      <div class="vbrow">${b("front", P("M12 4l-7 6h14zM5 14h14v6H5z"), "Bring to front")}${b("back", P("M5 4h14v6H5zM12 20l-7-6h14z"), "Send to back")}${b("small", P("M5 12h14"), "Smaller")}${b("large", P("M12 5v14M5 12h14"), "Larger")}${b("rot", P("M20 11a8 8 0 10-2.3 5.700M20 5v6h-6"), "Rotate")}${b("dup", P("M9 9h11v11H9zM5 15V4h11"), "Duplicate")}${b("del", P("M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"), "Delete")}</div>
      <div class="vbtp" hidden><input type="text" class="vbtin" autocomplete="off" spellcheck="false" aria-label="${esc(tx("Your words"))}" placeholder="${esc(tx("Your words"))}">
        <div class="vbrow"><button type="button" class="vbb" data-vbf="s"><span style="font-family:'Pinyon Script',cursive;font-size:20px">Aa</span></button><button type="button" class="vbb" data-vbf="n"><span style="font-weight:800">Aa</span></button><span class="vbcols">${col}</span></div>
        <div class="vbqs"><span class="vbql">${esc(tx("Quick words"))}</span>${q}</div></div></div>
    <div class="vbwrap"><div class="vb" data-vbboard style="${vbBgStyle(vbBg())}" aria-label="${esc(tx("Vision board"))}">${vbList().map(vbItem).join("")}
      <div class="vbempty"${vbList().length ? " hidden" : ""}><b>${esc(tx("Your 2027 vision board"))}</b><span>${esc(tx("Add photos and words that inspire your year, then drag them into a collage."))}</span></div></div></div>
    <p class="vbhint">${esc(tx("Tap a picture to move it. Drag the corner to resize, the top dot to rotate, or pinch with two fingers."))}</p></section></div>`;
}
let vbImgCache = {};
const vbLoad = src => vbImgCache[src] || (vbImgCache[src] = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }));
function vbWrap(g, txt, w) { const out = []; String(txt).split("\n").forEach(par => { let line = ""; par.split(" ").forEach(word => { const t = line ? line + " " + word : word; if (line && g.measureText(t).width > w) { out.push(line); line = word; } else line = t; }); out.push(line); }); return out; }
async function vbExport() {
  try { await Promise.all([document.fonts.load("100px 'Pinyon Script'"), document.fonts.load("800 100px Nunito")]); } catch (e) {}
  const c = document.createElement("canvas"); c.width = VB_W; c.height = VB_H; const g = c.getContext("2d"), v = vbBg();
  if (v.startsWith("p:")) { g.fillStyle = v === "p:grid" ? "#fff9fc" : "#fff4f9"; g.fillRect(0, 0, VB_W, VB_H);
    if (v === "p:dots") { g.fillStyle = "#eaa9c6"; for (let y = 18; y < VB_H; y += 36) for (let x = 18; x < VB_W; x += 36) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } }
    else if (v === "p:lines") { g.fillStyle = "#f6cfdf"; for (let y = 44; y < VB_H; y += 46) g.fillRect(0, y, VB_W, 2); }
    else { g.fillStyle = "#f3cfe0"; for (let x = 0; x < VB_W; x += 48) g.fillRect(x, 0, 2, VB_H); for (let y = 0; y < VB_H; y += 48) g.fillRect(0, y, VB_W, 2); } }
  else { g.fillStyle = v; g.fillRect(0, 0, VB_W, VB_H); }
  for (const o of vbList()) {
    g.save();
    if (o.k === "t") { const fs = o.fs, h = o.h || fs * 1.4; g.font = o.f === "n" ? `800 ${fs}px Nunito, sans-serif` : `${fs}px 'Pinyon Script', cursive`; g.fillStyle = o.c || "#d9689a"; g.textAlign = "center"; g.textBaseline = "top";
      const lines = vbWrap(g, o.txt || "", o.w), lh = fs * 1.25, hh = Math.max(h, lines.length * lh); g.translate(o.x + o.w / 2, o.y + hh / 2); g.rotate((o.a || 0) * Math.PI / 180); lines.forEach((l, i) => g.fillText(l, 0, -hh / 2 + i * lh)); }
    else { let im; try { im = await vbLoad(o.src); } catch (e) { g.restore(); continue; } const w = o.w, h = o.w * o.r;
      g.translate(o.x + w / 2, o.y + h / 2); g.rotate((o.a || 0) * Math.PI / 180); g.shadowColor = "rgba(80,40,60,.28)"; g.shadowBlur = 14; g.shadowOffsetY = 4; g.fillStyle = "#fff"; g.fillRect(-w / 2 - 6, -h / 2 - 6, w + 12, h + 12); g.shadowColor = "transparent"; g.drawImage(im, -w / 2, -h / 2, w, h); }
    g.restore();
  }
  return new Promise(ok => c.toBlob(ok, "image/png"));
}
function vbBind(root) {
  const card = root.querySelector("[data-vbcard]"); if (!card) return;
  const board = card.querySelector("[data-vbboard]"), sel = card.querySelector(".vbsel"), tp = card.querySelector(".vbtp"), tin = card.querySelector(".vbtin"), file = card.querySelector("#vbFile"), empty = card.querySelector(".vbempty");
  const find = id => vbList().find(o => o.id === id), cur_ = () => vbSel && find(vbSel), kf = () => VB_W / board.getBoundingClientRect().width;
  const el = id => board.querySelector(`.vbi[data-id="${id}"]`);
  const measure = o => { if (o.k !== "t") return; const e = el(o.id); if (e) { o.h = Math.round(e.offsetHeight * kf()); } };
  const apply = o => { const e = el(o.id); if (!e) return; e.style.cssText = vbPos(o) + (o.k === "t" ? `;--fs:${o.fs};color:${o.c || "#d9689a"}` : ""); if (o.k === "t") { const sp = e.querySelector(".vbt"); sp.textContent = o.txt || ""; sp.style.fontFamily = vbFont(o).split(";")[0]; sp.style.fontWeight = o.f === "n" ? 800 : 400; } };
  const wrap = card.querySelector(".vbwrap");
  const fit = () => { if (!card.classList.contains("full")) { wrap.style.width = ""; return; } wrap.style.width = "0px"; const top = wrap.getBoundingClientRect().top - card.getBoundingClientRect().top, hint = card.querySelector(".vbhint").offsetHeight + 24, availH = card.clientHeight - top - hint, availW = card.clientWidth - 28; wrap.style.width = Math.max(240, Math.min(availW, availH * 4 / 3)) + "px"; };
  window.addEventListener("resize", () => { if (card.isConnected) fit(); });
  const emptyUpd = () => { empty.hidden = vbList().length > 0; };
  const select = id => { vbSel = id; board.querySelectorAll(".vbi").forEach(e => e.classList.toggle("sel", e.dataset.id === id)); const o = cur_(); sel.hidden = !o; tp.hidden = !(o && o.k === "t"); fit();
    if (o && o.k === "t") { tin.value = o.txt || ""; card.querySelectorAll("[data-vbf]").forEach(b => b.setAttribute("aria-pressed", b.dataset.vbf === (o.f || "s"))); card.querySelectorAll("[data-vbc]").forEach(b => b.setAttribute("aria-pressed", b.dataset.vbc === (o.c || "#d9689a"))); } };
  const remove = o => { const l = vbList(); l.splice(l.indexOf(o), 1); const e = el(o.id); if (e) e.remove(); select(null); emptyUpd(); persist(); };
  const reorder = () => { vbList().forEach(o => { const e = el(o.id); if (e) board.insertBefore(e, empty); }); };
  const addText = () => { const o = { id: "t" + Date.now() + Math.floor(Math.random() * 99), k: "t", txt: tx("Dream big"), x: 480, y: 560, w: 960, fs: 170, f: "s", c: "#d9689a", a: 0 }; vbList().push(o); board.insertBefore(Object.assign(document.createElement("div"), { innerHTML: vbItem(o) }).firstElementChild, empty); measure(o); select(o.id); emptyUpd(); persist(); tin.focus(); tin.select(); };
  // toolbar
  card.querySelectorAll("[data-vbt]").forEach(b => b.addEventListener("click", async () => { const a = b.dataset.vbt;
    if (a === "photo") file.click();
    else if (a === "text") addText();
    else if (a === "bg") { const p = card.querySelector(".vbbgs"); p.hidden = !p.hidden; b.setAttribute("aria-expanded", !p.hidden); }
    else if (a === "full") { const on = !card.classList.contains("full"); card.classList.toggle("full", on); b.setAttribute("aria-pressed", on); card.querySelector("[data-vbfull]").textContent = tx(on ? "Exit full screen" : "Full screen"); document.body.classList.toggle("vbfs", on); fit(); }
    else if (a === "save") { b.disabled = true; try { const blob = await vbExport(), f = new File([blob], "vision-board-2027.png", { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: "My 2027 Vision Board" }); } catch (e) { if (e && e.name !== "AbortError") throw e; } }
        else { const u = URL.createObjectURL(blob), a2 = document.createElement("a"); a2.href = u; a2.download = "vision-board-2027.png"; document.body.appendChild(a2); a2.click(); a2.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); toast("Image saved"); } } catch (e) { toast("Couldn't save the image"); } b.disabled = false; } }));
  file.addEventListener("change", e => { addPictures(e.target.files); e.target.value = ""; });
  card.querySelectorAll("[data-vbbg]").forEach(b => b.addEventListener("click", () => { setF("vb.bg", b.dataset.vbbg); board.setAttribute("style", vbBgStyle(vbBg())); card.querySelectorAll("[data-vbbg]").forEach(x => x.setAttribute("aria-pressed", x === b)); }));
  // selection bar
  card.querySelectorAll("[data-vbs]").forEach(b => b.addEventListener("click", () => { const o = cur_(); if (!o) return; const a = b.dataset.vbs, l = vbList();
    if (a === "del") return remove(o);
    if (a === "front") { l.splice(l.indexOf(o), 1); l.push(o); reorder(); }
    else if (a === "back") { l.splice(l.indexOf(o), 1); l.unshift(o); reorder(); }
    else if (a === "small" || a === "large") { const s = a === "large" ? 1.12 : 1 / 1.12, nw = Math.max(100, Math.min(1800, Math.round(o.w * s))); if (o.k === "t") o.fs = Math.round(o.fs * nw / o.w); o.w = nw; apply(o); measure(o); }
    else if (a === "rot") { o.a = (((o.a || 0) + 15) % 360); apply(o); }
    else if (a === "dup") { const n = Object.assign({}, o, { id: (o.k === "t" ? "t" : "i") + Date.now() + Math.floor(Math.random() * 99), x: Math.min(VB_W - 120, o.x + 50), y: Math.min(VB_H - 120, o.y + 50) }); l.push(n); board.insertBefore(Object.assign(document.createElement("div"), { innerHTML: vbItem(n) }).firstElementChild, empty); select(n.id); }
    persist(); }));
  tin.addEventListener("input", () => { const o = cur_(); if (!o) return; o.txt = tin.value; apply(o); measure(o); persist(); });
  card.querySelectorAll("[data-vbf]").forEach(b => b.addEventListener("click", () => { const o = cur_(); if (!o) return; o.f = b.dataset.vbf; apply(o); measure(o); select(o.id); persist(); }));
  card.querySelectorAll("[data-vbc]").forEach(b => b.addEventListener("click", () => { const o = cur_(); if (!o) return; o.c = b.dataset.vbc; apply(o); select(o.id); persist(); }));
  card.querySelectorAll("[data-vbq]").forEach(b => b.addEventListener("click", () => { const o = cur_(); if (!o) return; o.txt = tx(b.dataset.vbq); apply(o); measure(o); select(o.id); persist(); }));
  // pointer gestures: drag, corner = resize, top dot = rotate, two fingers = pinch
  const ptrs = new Map(); let g = null;
  const center = e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  board.addEventListener("pointerdown", e => {
    const it = e.target.closest(".vbi");
    if (!it) { if (!ptrs.size) select(null); return; }
    const o = find(it.dataset.id); if (!o) return;
    if (e.target.classList.contains("vbx")) { e.preventDefault(); remove(o); return; }
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { board.setPointerCapture(e.pointerId); } catch (x) {}
    if (vbSel !== o.id) select(o.id);
    if (ptrs.size === 2) { const [a, b2] = [...ptrs.values()]; g = { mode: "pinch", d: Math.hypot(a.x - b2.x, a.y - b2.y) || 1, ang: Math.atan2(b2.y - a.y, b2.x - a.x), w: o.w, fs: o.fs, a: o.a || 0, o }; return; }
    if (ptrs.size > 2) return;
    const m = e.target.classList.contains("vbh") ? "rs" : e.target.classList.contains("vbr") ? "rot" : "mv";
    g = { mode: m, sx: e.clientX, sy: e.clientY, ox: o.x, oy: o.y, w: o.w, fs: o.fs, a: o.a || 0, o, c: center(it), it };
  });
  board.addEventListener("pointermove", e => {
    if (!ptrs.has(e.pointerId) || !g) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); const o = g.o, k = kf();
    if (g.mode === "pinch" && ptrs.size === 2) { const [a, b2] = [...ptrs.values()], d = Math.hypot(a.x - b2.x, a.y - b2.y) || 1, ang = Math.atan2(b2.y - a.y, b2.x - a.x), nw = Math.max(100, Math.min(1800, Math.round(g.w * d / g.d)));
      o.w = nw; if (o.k === "t") o.fs = Math.round(g.fs * nw / g.w); o.a = Math.round((g.a + (ang - g.ang) * 180 / Math.PI) * 10) / 10; apply(o); return; }
    if (g.mode === "mv") { const dx = (e.clientX - g.sx) * k, dy = (e.clientY - g.sy) * k, h = o.k === "t" ? (o.h || o.fs * 1.4) : o.w * o.r; o.x = Math.round(Math.max(-o.w * 0.05, Math.min(VB_W - o.w * 0.95, g.ox + dx))); o.y = Math.round(Math.max(-h * 0.05, Math.min(VB_H - h * 0.95, g.oy + dy))); }
    else if (g.mode === "rs") { const rad = (g.a * Math.PI) / 180, p = ((e.clientX - g.sx) * Math.cos(rad) + (e.clientY - g.sy) * Math.sin(rad)) * k, nw = Math.max(100, Math.min(1800, Math.round(g.w + p)));
      o.w = nw; if (o.k === "t") o.fs = Math.max(20, Math.round(g.fs * nw / g.w)); }
    else if (g.mode === "rot") { let a = Math.atan2(e.clientY - g.c.y, e.clientX - g.c.x) * 180 / Math.PI + 90; a = ((a % 360) + 360) % 360; if (a > 180) a -= 360; const sn = Math.round(a / 15) * 15; if (Math.abs(a - sn) < 4) a = sn; o.a = Math.round(a * 10) / 10; }
    apply(o);
  });
  const up = e => { if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId); if (!ptrs.size) { if (g) { measure(g.o); persist(); } g = null; } else if (g && g.mode === "pinch") { measure(g.o); persist(); g = null; } };
  board.addEventListener("pointerup", up); board.addEventListener("pointercancel", up);
  board.addEventListener("dblclick", e => { const it = e.target.closest(".vbtx"); if (it) { select(it.dataset.id); tin.focus(); tin.select(); } });
  // keyboard: arrows nudge, Delete removes
  const key = e => { if (!card.isConnected) { document.removeEventListener("keydown", key); return; } const o = cur_(); if (!o || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName)) { if (e.key === "Escape" && card.classList.contains("full")) card.querySelector('[data-vbt="full"]').click(); return; }
    if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); remove(o); } else if (e.key.startsWith("Arrow")) { e.preventDefault(); const d = e.shiftKey ? 50 : 10; o.x += e.key === "ArrowRight" ? d : e.key === "ArrowLeft" ? -d : 0; o.y += e.key === "ArrowDown" ? d : e.key === "ArrowUp" ? -d : 0; apply(o); persist(); }
    else if (e.key === "Escape") { if (card.classList.contains("full")) card.querySelector('[data-vbt="full"]').click(); else select(null); } };
  document.addEventListener("keydown", key);
  board.querySelectorAll(".vbtx").forEach(e => { const o = find(e.dataset.id); if (o && !o.h) { measure(o); } });
  if (vbSel && !cur_()) vbSel = null; select(vbSel);
}

function pVision() {
  titled("My 2027");
  mountImages();
}

/* ------------------------------------------------------------ stickers on any page */
const STK = window.STK || [];
const STK_CATS = [["labels", "Labels"], ["icons", "Icons"], ["decor", "Decor"], ["washi", "Washi"], ["words", "Words"]];
let trayCat = "labels";
const VW = 800;   // virtual width of the phone sticker board
const stkDict = () => phone ? (store.pstk = store.pstk || {}) : (store.stk = store.stk || {});
function stkList(create) { const D = stkDict(), k = String(cur); if (!D[k] && create) D[k] = []; return D[k] || []; }
const boardK = () => { const w = $("#pbin"); return w ? (w.clientWidth || 1) / VW : 1; };
const stkPx = () => phone ? boardK() : 1;               // virtual -> CSS px
const stkScr = () => phone ? boardK() : stageScale();   // virtual -> screen px
/* App mode: stickers live in a transparent layer over the page content, so they can be placed anywhere and scroll with the page. Only editable while the sticker tray is open. */
function phBoard() { return `<div class="pstkl" id="pbin"></div>`; }
function sizeBoard() {}
function relayoutStk() { document.querySelectorAll(".stk").forEach(d => d._place && d._place()); }
function revealBoard() {}
function stkMeta(f) { return STK.find(x => x[0] === f); }
function mountStickers(host) {
  stkList().forEach(o => {
    const m = stkMeta(o.f); if (!m) return;
    const d = document.createElement("div"); d.className = "a stk"; d.dataset.id = o.id; d.setAttribute("role", "img"); d.setAttribute("aria-label", "Sticker: " + m[4]);
    const place = () => { const K = stkPx(); d.style.cssText = `left:${o.x * K}px;top:${o.y * K}px;width:${o.w * K}px;height:${o.w * m[3] / m[2] * K}px;transform:rotate(${o.rot || 0}deg)`; };
    d._place = place; place();
    d.innerHTML = `<img alt="" draggable="false" src="stk/${o.f}"><button class="sx" aria-label="Remove sticker">×</button><button class="sd" aria-label="Duplicate sticker"><svg viewBox="0 0 24 24"><rect x="8" y="8" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 012-2h9"/></svg></button><span class="sr" aria-label="Rotate sticker"></span><span class="sh" aria-label="Resize sticker"></span>`;
    let drag = null;
    const centre = () => { const r = d.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    d.addEventListener("pointerdown", e => {
      if (document.body.classList.contains("drawing")) return;
      selectStk(d); const t = e.target; if (t.closest(".sx") || t.closest(".sd")) return;
      const list = stkList(), i = list.indexOf(o); if (i >= 0 && i !== list.length - 1) { list.splice(i, 1); list.push(o); d.parentNode.appendChild(d); }
      d.setPointerCapture(e.pointerId); const [cx, cy] = centre();
      const mode = t.classList.contains("sh") ? "rs" : t.classList.contains("sr") ? "ro" : "mv";
      drag = { mode, sx: e.clientX, sy: e.clientY, ox: o.x, oy: o.y, ow: o.w, cx, cy, d0: Math.hypot(e.clientX - cx, e.clientY - cy) || 1 };
    });
    d.addEventListener("pointermove", e => {
      if (!drag) return; const k = 1 / stkScr();
      if (drag.mode === "mv") { o.x = Math.round(drag.ox + (e.clientX - drag.sx) * k); o.y = Math.round(drag.oy + (e.clientY - drag.sy) * k);
        if (phone) { const cx = o.x + o.w / 2, cy = o.y + o.w * m[3] / m[2] / 2; if (cx < 0) o.x -= cx; else if (cx > VW) o.x -= cx - VW; if (cy < 0) o.y -= cy; const hh = d.parentNode.clientHeight / boardK(); if (hh && cy > hh) o.y -= cy - hh; } }
      else if (drag.mode === "rs") { const nw = Math.max(40, Math.min(1500, Math.round(drag.ow * Math.hypot(e.clientX - drag.cx, e.clientY - drag.cy) / drag.d0))); const ccx = drag.ox + drag.ow / 2, ccy = drag.oy + drag.ow * m[3] / m[2] / 2; o.w = nw; o.x = Math.round(ccx - nw / 2); o.y = Math.round(ccy - nw * m[3] / m[2] / 2); }
      else { let a = Math.atan2(e.clientY - drag.cy, e.clientX - drag.cx) * 180 / Math.PI + 90; a = ((a % 360) + 360) % 360; if (a > 356 || a < 4) a = 0; o.rot = Math.round(a); }
      place();
    });
    const end = () => { if (drag) { drag = null; persist(); if (phone) sizeBoard(); } };
    d.addEventListener("pointerup", end); d.addEventListener("pointercancel", end);
    d.querySelector(".sx").addEventListener("click", () => { const l = stkList(); l.splice(l.indexOf(o), 1); if (!l.length) delete stkDict()[String(cur)]; persist(); d.remove(); trayCount(); if (phone) sizeBoard(); });
    d.querySelector(".sd").addEventListener("click", () => { const l = stkList(), nid = "k" + Date.now() + Math.floor(Math.random() * 99); l.push(Object.assign({}, o, { id: nid, x: o.x + 36, y: o.y + 36 })); persist(); render(true, nid, true); });
    host.appendChild(d);
  });
}
function selectStk(d) { document.querySelectorAll(".stk.sel").forEach(x => x !== d && x.classList.remove("sel")); d && d.classList.add("sel"); }
document.addEventListener("pointerdown", e => { if (!e.target.closest || !e.target.closest(".stk")) selectStk(null); }, true);
function addSticker(f) {
  const m = stkMeta(f); if (!m || cur === 0) return;
  const l = stkList(true), n = l.length % 8, w = Math.round(m[2] * (m[1] === "icons" ? 0.62 : m[1] === "decor" ? 0.55 : 0.72) * (phone ? 1.45 : 1)), h = w * m[3] / m[2];
  let cx = phone ? VW / 2 : 972, cy = phone ? 250 : 524; const off = phone ? 22 : 26;
  if (phone) { const L = $("#pbin"); if (L) { const v = viewport.getBoundingClientRect(), lr = L.getBoundingClientRect(), th = trayOpen() ? $("#tray").offsetHeight : 0, vy = v.top + Math.max(0, (v.height - th)) / 2; cy = Math.max(h / 2 + 10, Math.min(L.clientHeight / boardK() - h / 2, (vy - lr.top) / boardK())); } }
  l.push({ id: "k" + Date.now() + Math.floor(Math.random() * 99), f, w, x: Math.round(cx - w / 2 + n * off), y: Math.round(cy - h / 2 + n * off), rot: 0 }); persist();
  const keep = $("#traySc") ? $("#traySc").scrollLeft : 0; render(true, l[l.length - 1].id, true); if ($("#traySc")) $("#traySc").scrollLeft = keep; revealBoard();
}
function trayCount() { const c = $("#trayCount"); if (c) c.textContent = stkList().length ? tf("{n} on this page", { n: stkList().length }) : tx("Tap a sticker to add it"); }
function trayOpen() { return !$("#tray").hidden; }
function openTray(on) {
  const t = $("#tray"); t.hidden = !on; document.body.classList.toggle("traying", on); const b = $("#bStk"); if (b) b.setAttribute("aria-pressed", on);
  if (!on) return; document.body.classList.remove("drawing"); setDrawBtn();
  t.innerHTML = `<div class="trayhead"><div class="chips" role="tablist" aria-label="Sticker groups">${STK_CATS.map(([k, l]) => `<button class="chip${k === trayCat ? " on" : ""}" role="tab" data-cat="${k}" aria-selected="${k === trayCat}">${l}</button>`).join("")}</div><span class="hint" id="trayCount"></span><button class="tb" id="trayAll" aria-label="Remove all stickers on this page">Clear page</button><button class="tb" id="trayX" aria-label="Close stickers">Done</button></div>
    <div class="traysc" id="traySc">${STK.filter(x => x[1] === trayCat).map(x => `<button class="tsk" data-f="${x[0]}" aria-label="Add ${x[4]}"><img alt="" src="stk/${x[0]}" draggable="false"></button>`).join("")}</div>`;
  trDom(t); trayCount(); document.body.style.setProperty("--trayh", t.offsetHeight + "px"); if (phone && !stkList().length && !t.dataset.hinted) { t.dataset.hinted = 1; toast("Tap a sticker, then drag it anywhere on the page"); }
  t.querySelectorAll("[data-cat]").forEach(b => b.onclick = () => { trayCat = b.dataset.cat; openTray(true); });
  t.querySelectorAll("[data-f]").forEach(b => b.onclick = () => addSticker(b.dataset.f));
  $("#trayX").onclick = () => openTray(false);
  $("#trayAll").onclick = e => { const b = e.currentTarget; if (!stkList().length) return; if (b.dataset.sure) { delete stkDict()[String(cur)]; persist(); render(true, null, true); toast("Stickers cleared from this page"); } else { b.dataset.sure = 1; b.textContent = tx("Tap again"); setTimeout(() => { b.textContent = tx("Clear page"); delete b.dataset.sure; }, 2500); } };
}

/* vision board pictures */
const stageScale = () => stage.getBoundingClientRect().width / 1920;
function imgList() { store.imgs = store.imgs || {}; return store.imgs[String(cur)] || (store.imgs[String(cur)] = []); }
function mountImages() {
  imgList().forEach(o => {
    const t = o.k === "t", d = document.createElement("div"); d.className = "a vimg" + (t ? " vtxt" : ""); d.dataset.id = o.id;
    d.style.cssText = `left:${o.x}px;top:${o.y}px;width:${o.w}px;${t ? "" : `height:${o.w * o.r}px;`}transform:rotate(${o.a || 0}deg)`;
    d.innerHTML = (t ? `<span class="vtx" style="font-size:${o.fs}px;color:${esc(o.c || "#d9689a")};font-family:${o.f === "n" ? "Nunito,sans-serif;font-weight:800" : "'Pinyon Script',cursive"}">${esc(o.txt || "")}</span>` : `<img alt="Vision board picture" draggable="false" src="${o.src}">`) + `<button class="x" aria-label="Remove picture">×</button><span class="h" aria-label="Resize picture"></span>`;
    let drag = null;
    d.addEventListener("pointerdown", e => {
      if (document.body.classList.contains("drawing")) return;
      document.querySelectorAll(".vimg.sel").forEach(x => x !== d && x.classList.remove("sel")); d.classList.add("sel");
      const list = imgList(), i = list.indexOf(o); if (i >= 0) { list.splice(i, 1); list.push(o); d.parentNode.appendChild(d); }
      if (e.target.classList.contains("x")) return;
      d.setPointerCapture(e.pointerId); drag = { mode: e.target.classList.contains("h") ? "rs" : "mv", sx: e.clientX, sy: e.clientY, ox: o.x, oy: o.y, ow: o.w, ofs: o.fs };
    });
    d.addEventListener("pointermove", e => { if (!drag) return; const k = 1 / stageScale(), dx = (e.clientX - drag.sx) * k, dy = (e.clientY - drag.sy) * k;
      if (drag.mode === "mv") { o.x = Math.round(drag.ox + dx); o.y = Math.round(drag.oy + dy); } else { o.w = Math.max(90, Math.min(1500, Math.round(drag.ow + Math.max(dx, o.r ? dy / o.r : dx)))); if (t) { o.fs = Math.round(drag.ofs * o.w / drag.ow); d.querySelector(".vtx").style.fontSize = o.fs + "px"; } }
      d.style.left = o.x + "px"; d.style.top = o.y + "px"; d.style.width = o.w + "px"; d.style.height = t ? "auto" : o.w * o.r + "px"; });
    const end = () => { if (drag) { drag = null; persist(); } }; d.addEventListener("pointerup", end); d.addEventListener("pointercancel", end);
    d.querySelector(".x").addEventListener("click", () => { const l = imgList(); l.splice(l.indexOf(o), 1); persist(); d.remove(); if (phone) render(); });
    C.appendChild(d);
  });
}
let vbSel = null;
function addPictures(files) {
  [...files].forEach(f => { const url = URL.createObjectURL(f), im = new Image();
    im.onload = () => { const mx = 760, k = Math.min(1, mx / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      const g = c.getContext("2d"), png = f.type === "image/png" || f.type === "image/webp"; if (!png) { g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); } g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      const src = png ? c.toDataURL("image/png") : c.toDataURL("image/jpeg", 0.8), r = c.height / c.width, l = imgList(), n = l.length, id = "i" + Date.now() + Math.floor(Math.random() * 99);
      if (phone && cur === P_VISION) { const w = r > 1.3 ? 420 : 560, h = w * r; l.push({ id, src, r, w, x: Math.round(80 + Math.random() * Math.max(40, VB_W - w - 160)), y: Math.round(60 + Math.random() * Math.max(40, VB_H - h - 120)), a: Math.round((Math.random() - 0.5) * 10) }); vbSel = id; }
      else l.push({ id, src, r, w: 420, x: 300 + (n % 6) * 40, y: 160 + (n % 6) * 40 });
      persist(); render(true, null, true); setTimeout(() => { if (!canSave) toast("This device is out of storage. Save a backup and remove some pictures."); }, 600); };
    im.onerror = () => toast("That file couldn't be opened as a picture"); im.src = url; });
}
const BUILD = (i) => {
  if (i === 0) return pCover();
  if (i === P_HOME) return pHub();
  if (i === P_ABOUT) return pAbout();
  if (i === P_VISION) return pVision();
  if (i === P_SHOP) return pShopping();
  if (i === P_GOALS) return pYearGoals();
  if (i > P_GOALS && i < 120) return pQuarter(i - P_GOALS - 1);
  if (i >= 73 && i <= 84) return pBudget(i - 73);
  if (i >= 89 && i <= 100) return pWellness(i - 89);
  if (i === P_YEAR) return pMiniCals("My Year at a Glance", false);
  if (i >= 5 && i <= 16) return pMonth(i - 5);
  if (i === P_WEEKOV) return pMiniCals("Weekly Overview", true);
  if (i >= P_WEEK && i < P_DAILY) return pWeek(i);
  if (i === P_DAILY) return pDaily();
  if (i === P_TODAY) return pDashboard();
  if (i === P_DASH) return pDash();
  if (i === P_BILLS) return pBills();
  if (i === P_RESET) return pMonthHub("Monthly Reset", "Look back & plan ahead", 123);
  if (i >= 123 && i <= 134) return pReset(i - 123);
  if (i === P_BUDGET) return pMonthHub("Budget Tracker", "Income & spending", 73, [["Money Dashboard", P_DASH], ["Bills & Subscriptions", P_BILLS]]);
  if (i === P_SCHED) return pSchedule();
  if (i === P_GRAT) return pGratitude();
  if (i === P_WELL) return pMonthHub("Wellness & Nutrition", "Fitness & meals", 89);
  if (i === P_HABIT) return pMonthHub("Habit & Mood Tracker", "Habits & mood", 103);
  if (i >= 103 && i <= 114) return pHabit(i - 103);
  return pSoon(i);
};

/* ------------------------------------------------------------ phone / stacked layout */
const PH = {};
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
function pbox(title, inner) { return `<section class="pbox">${title ? `<h2>${esc(title)}</h2>` : ""}${inner}</section>`; }
function prow(id, o) { o = o || {}; const on = getF(id + ".c");
  return `<div class="prow">${o.circles ? `<button class="pchk" data-chk="${id}.c" aria-pressed="${!!on}" aria-label="Done"></button>` : ""}${o.label ? `<label>${esc(o.label)}</label>` : ""}<input type="text" data-f="${id}" value="${esc(getF(id))}" autocomplete="off" spellcheck="false"${o.ph ? ` placeholder="${esc(tx(o.ph))}"` : ""} aria-label="${esc(o.label || o.ph || id)}"></div>`; }
const PLUS_IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
/* A long list shows its filled rows plus a blank one; a "+" button reveals more. items = [{h: html, u: used?}]; lists of 4 or fewer stay fully open. */
function plist(items, o) {
  o = o || {}; const n = items.length; if (n <= (o.always == null ? 4 : o.always)) return items.map(x => x.h).join("");
  let last = -1; items.forEach((x, i) => { if (x.u) last = i; });
  const vis = Math.min(n, Math.max(o.min == null ? 2 : o.min, last + 2));
  return `<div class="plist" data-step="${o.step || (n >= 15 ? 3 : 1)}">${items.map((x, i) => i < vis ? x.h : x.h.replace(/^<(\w+)/, "<$1 hidden")).join("")}${vis < n ? `<button type="button" class="padd" data-padd>${PLUS_IC}<span>${esc(tx(o.label || "Add a line"))}</span></button>` : ""}</div>`;
}
function prows(id, n, o) { const items = []; for (let i = 0; i < n; i++) items.push({ h: prow(`${id}.t${i}`, o).replace(`data-chk="${id}.t${i}.c"`, `data-chk="${id}.c${i}"`), u: !!(getF(`${id}.t${i}`).trim() || getF(`${id}.c${i}`)) }); return plist(items, o); }
function pta(id, o) { return `<textarea class="pta${o && o.dots ? " dotted" : ""}" data-f="${id}" rows="${(o && o.rows) || 3}" spellcheck="false" aria-label="${esc((o && o.label) || id)}">${esc(getF(id))}</textarea>`; }
function pbtn(label, t) { return `<a class="pbtn" href="#/${t}">${esc(label)}</a>`; }
function chipsFor(first, cur) { return `${first !== 5 ? `<a class="pback" href="#/${5 + cur}">\u2039 ${esc(tx("Monthly Overview"))}</a>` : ""}<div class="chips" role="navigation" aria-label="Months">${MS.map((m, k) => `<a class="chip${k === cur ? " on" : ""}" href="#/${first + k}">${m}</a>`).join("")}</div>`; }

function phHead(title, right, chips) { return `<div class="ph-top"><div class="ph-title"><h1>${esc(title)}</h1>${right ? `<span${/\d\d\.\d\d/.test(right) ? ' class="num"' : ""}>${esc(right)}</span>` : ""}</div>${title !== "My Yearly Planner" ? `<a class="pback phome" href="#/${P_HOME}">\u2039 ${esc(tx("Home"))}</a>` : ""}${chips || ""}</div>`; }
function phMiniMonth(m, link) {
  const f = firstDow(m), nd = daysIn(m); let g = "";
  WI.split("").forEach(c => g += `<div class="h">${c}</div>`);
  for (let i = 0; i < f; i++) g += "<span></span>";
  for (let d = 1; d <= nd; d++) g += link ? `<a href="#/${weekIdxOf(2027, m, d)}" aria-label="${d} ${MONTHS[m]}">${d}</a>` : `<span>${d}</span>`;
  for (let i = (f + nd) % 7 ? 7 - (f + nd) % 7 : 0; i > 0; i--) g += "<span></span>";   // finish the last row so every line is drawn
  return `<div class="cal">${g}</div>`;
}
function phGrid(first, caption) { return `<div class="mgrid">${MONTHS.map((n, k) => `<a class="mcard" href="#/${first + k}"><small>${pad(k + 1)}</small><b>${n}</b>${caption ? `<i>${caption}</i>` : ""}</a>`).join("")}</div>`; }


/* ---- phone layouts for the remaining pages ---- */
function pfield(id, label, ph, style) { return `<input type="text" data-f="${id}" value="${esc(getF(id))}" aria-label="${esc(label || id)}" placeholder="${esc(ph || "")}"${style ? ` style="${style}"` : ""}>`; }
function phMore(i) {
  const MN = MONTHS;
  if (i >= 73 && i <= 84) { const m = i - 73, id = `b${m}`; let inc = "", sav = "", cat = "";
    const iI = [], sI = [], cI = [], any = (...k) => k.some(x => getF(x).trim()), R = "text-align:right";
    for (let r = 0; r < 8; r++) iI.push({ h: `<div class="brow b2">${pfield(`${id}.inc${r}.0`, "Income source", "Income source")}${pfield(`${id}.inc${r}.1`, "Amount", "Amount", R)}</div>`, u: any(`${id}.inc${r}.0`, `${id}.inc${r}.1`) });
    for (let r = 0; r < 5; r++) sI.push({ h: `<div class="brow bsav">${pfield(`${id}.sav${r}.n`, "Savings goal", BSAV_PH[r])}${pfield(`${id}.sav${r}.0`, "Planned savings", "Planned", R)}${pfield(`${id}.sav${r}.1`, "Actual savings", "Actual", R)}<div class="sprog" data-sp="${id}.sav${r}"><span class="sbar"><i></i></span><b></b></div></div>`, u: any(`${id}.sav${r}.n`, `${id}.sav${r}.0`, `${id}.sav${r}.1`) });
    inc = plist(iI, { label: "Add income", always: 2, min: 5 }); sav = plist(sI, { label: "Add a goal", always: 2, min: 3 });
    for (let r = 0; r < 14; r++) cI.push({ h: `<div class="brow bcat">${pfield(`${id}.cat${r}.n`, "Category", BCAT_PH[r])}${pfield(`${id}.cat${r}.p`, "Planned spend", "Planned", R)}${pfield(`${id}.cat${r}.a`, "Actual spend", "Actual", R)}<span class="pcalc" data-diff="${id}.cat${r}" aria-label="Difference"></span></div>`, u: any(`${id}.cat${r}.n`, `${id}.cat${r}.a`, `${id}.cat${r}.p`) });
    cat = plist(cI, { label: "Add a category", min: 6 });
    const ptot = cells => `<div class="ptot">${cells.map(([l, k]) => `<div><small>${l}</small><b data-bsum="${k}" data-bid="${id}"></b></div>`).join("")}</div>`;
    const card = (k, l) => `<div class="bcard"><small>${l}</small><b data-bcard="${k}"></b></div>`, hd = (cls, cols) => `<div class="bhead ${cls}" aria-hidden="true">${cols.map(c => `<span>${c}</span>`).join("")}</div>`;
    return `${phHead("Budget Tracker", MN[m], chipsFor(73, m))}<div class="pg bpage" data-bpage="${id}">
      <div class="pgroup">Monthly Financial Overview</div><div class="bcards">${card("inc", "Total income")}${card("sava", "Total saved")}${card("cata", "Total spent")}${card("remain", "Remaining this month")}</div>
      ${pbox("Income", hd("b2", ["Source", "Amount"]) + inc + ptot([["Total income", "inc"]]))}
      ${pbox("Savings", hd("bsav", ["Savings goal", "Planned", "Actual", "Progress"]) + sav + ptot([["Total planned", "savp"], ["Total actual", "sava"]]) + `<div class="sall" data-sall><small>${esc(tx("Overall savings progress"))}</small><span class="sbar"><i></i></span><b></b></div>`)}
      ${pbox("Spending Breakdown", hd("bcat", ["Category", "Planned", "Actual", "Difference"]) + cat + ptot([["Total planned", "catp"], ["Total actual", "cata"], ["Difference", "catd"]]) + `<h3 class="bsub">${esc(tx("Spending overview"))}</h3><div data-bover></div>`)}
      ${pbox("Upcoming Purchases", prows(`${id}.pur`, 15, { circles: 1 }))}</div>`; }
  if (i >= 89 && i <= 100) { const m = i - 89, id = `wl${m}`; let fit = "", wel = "", wo = "";
    for (let k = 0; k < 4; k++) { fit += prow(`${id}.fit${k}`, { label: `${k + 1}.` }); wel += prow(`${id}.well${k}`, { label: ["Water:", "Sleep:", "Steps:", "Other:"][k] }); }
    const wI = [], any2 = (...k) => k.some(x => getF(x).trim() || false);
    for (let r = 0; r < 10; r++) wI.push({ h: `<div class="prow ptwo">${pfield(`${id}.wo${r}.0`, "Workout", "Workout", "flex:2")}${pfield(`${id}.wo${r}.1`, "Time", "Time")}${pfield(`${id}.wo${r}.2`, "Reps", "Reps")}</div>`, u: any2(`${id}.wo${r}.0`, `${id}.wo${r}.1`, `${id}.wo${r}.2`) });
    wo = plist(wI, { label: "Add an exercise", min: 2 });
    return `${phHead("Wellness", MN[m], chipsFor(89, m))}<div class="pg">${pbox("My Fitness Goals", fit)}${pbox("My Wellness Goals", wel)}${pbox("Current Workout Split", wo)}${pbtn("Nutrition & Meals", 137 + m)}</div>`; }
  if (i >= 137 && i <= 148) { const m = i - 137, id = `wl${m}`, nd = daysIn(m), gI = [];
    for (let k = 0; k < 24; k++) { const kk = `${id}.gro${k >> 1}.${k & 1}`; gI.push({ h: prow(kk, { circles: 1, ph: "Add an item" }), u: !!(getF(kk).trim() || getF(kk + ".c")) }); }
    const wk = w => { const a = w * 7 + 1, b = Math.min(nd, w * 7 + 7), n = [0, 1, 2].filter(k => getF(`${id}.meal${w}.${k}`).trim()).length;
      return `<section class="pbox mweek"><div class="mwh"><span class="mwn" aria-hidden="true">${w + 1}</span><div class="mwt"><b>${esc(tf("Week {n}", { n: w + 1 }))}</b><small>${a <= nd ? `${a}\u2013${b} ${MS[m]}` : ""}</small></div><span class="wcount${n === 3 ? " full" : ""}" data-wk="${id}.meal${w}">${n}/3</span></div>${["Breakfast", "Lunch", "Dinner"].map((l, k) => prow(`${id}.meal${w}.${k}`, { label: l })).join("")}</section>`; };
    const planned = [].concat(...[0, 1, 2, 3, 4].map(w => [0, 1, 2].map(k => getF(`${id}.meal${w}.${k}`).trim()))).filter(Boolean).length;
    return `${phHead("Nutrition Planner", MN[m], chipsFor(137, m))}<div class="pg nutpg"><div class="pnav sm"><a class="chip" href="#/${89 + m}">${esc(tx("Wellness"))} \u203A</a></div>
      <div class="nutgrid"><div class="ncol">${pbox("Monthly Grocery Staples", `<p class="pnote">${esc(tx("Your regular food and grocery essentials for the month."))}</p>` + plist(gI, { always: 0, min: 8, step: 1, label: "Add an item" }))}</div>
      <div class="ncol"><div class="pgroup">Weekly Meal Prep Planner</div><div class="mprog" data-mprog="${id}"><span data-mptext>${esc(tf("{a} of {b} meals planned", { a: planned, b: 15 }))}</span><div class="dmeter" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pctOf(planned, 15)}"><i style="width:${pctOf(planned, 15)}%"></i></div></div>${[0, 1, 2, 3, 4].map(wk).join("")}</div></div></div>`; }
  if (i === P_NUTR) return `${phHead("Nutrition Planner", "Choose a month")}<div class="pg">${phGrid(137, "Meals & groceries")}</div>`;
  if (i === P_SHOP) { let b = ""; for (let k = 0; k < 4; k++) b += pbox("", prow(`shop${k}.cat`, { label: "Category:" }) + prows(`shop${k}`, 10, { circles: 1 }));
    return `${phHead("My Wishlist & Shopping List")}<div class="pg">${pbox("", prow("shop.week", { label: "Week of" }))}${b}</div>`; }
  if (i === P_GOALS) return pYearGoalsApp();
  if (i > P_GOALS && i < 120) { const q = i - P_GOALS - 1, id = `q${q}`; let pri = "";
    for (let k = 0; k < 3; k++) pri += qLinked(`${id}.pri${k}.y`, prow(`${id}.pri${k}.0`, { label: `${k + 1}.` })) + prow(`${id}.pri${k}.1`, { label: " " });
    const msBox = c => { const items = []; for (let n = 0; n < 9; n++) { const kk = `${id}.ms${c}`; items.push({ h: qLinked(`${kk}.y${n}`, prow(`${kk}.t${n}`, { circles: 1 }).replace(`data-chk="${kk}.t${n}.c"`, `data-chk="${kk}.c${n}"`)), u: !!(getF(`${kk}.t${n}`).trim() || getF(`${kk}.c${n}`) || getF(`${kk}.y${n}`)) }); } return plist(items, {}); };
    const qc = `<div class="chips">${[0, 1, 2, 3].map(k => `<a class="chip${k === q ? " on" : ""}" href="#/${P_GOALS + 1 + k}">Q${k + 1}</a>`).join("")}<a class="chip" href="#/${P_GOALS}">Yearly Goals</a></div>`;
    return `${phHead(`${tx("Goals:")} ${MS[q * 3]} - ${MS[q * 3 + 2]}`, "", qc)}<div class="pg qpage">${qYearBox(q)}${pbox("Top 3 Priorities", pri)}${[0, 1, 2].map(c => pbox(MN[q * 3 + c], msBox(c))).join("")}${pbox("Habits to build", prows(`${id}.hab`, 5, { circles: 1 }))}
      ${pbox("Wins", pta(`${id}.win`, { rows: 5 }))}${pbox("Lessons", pta(`${id}.les`, { rows: 5 }))}${pbox("Notes", pta(`${id}.notes`, { dots: 1, rows: 4 }))}</div>`; }
  if (i === P_VISION) return pVisionApp();
  if (i === P_DASH) { const d = yearData(), pct = goalPct(d), top = topCats(6), mx = top.length ? top[0].v : 1;
    const tile = (l, v) => `<div class="pstat"><small>${esc(l)}</small><b${v < 0 ? ' class="neg"' : ""}>${fmtNum(v)}</b></div>`;
    const mrows = d.rows.map((t, m) => `<a class="mrow" href="#/${73 + m}"><b>${MS[m]}</b>${d.used[m] ? `<span><small>Income</small>${fmtNum(t.inc)}</span><span><small>Spent</small>${fmtNum(t.cata)}</span><span><small>Saved</small>${fmtNum(t.sava)}</span>` : `<i>Open this month's budget</i>`}</a>`).join("");
    return `${phHead("Money Dashboard", "2027")}<div class="pg"><div class="pstats">${tile("Income", d.inc)}${tile("Spent", d.cata)}${tile("Saved", d.sava)}${tile("Left in budget", d.remain)}</div>
      ${pbox("Savings goal", prow("dash.goal", { label: "My savings goal" }) + `<div class="pbar"><i data-gbar style="width:${pct}%"></i></div><p class="pbarl"><span data-gtxt>${esc(tf("{n}% of goal", { n: pct }))}</span><b>${fmtNum(d.sava)}</b></p>`)}
      ${pbox("Month by month", mrows)}
      ${pbox("Where my money went", top.length ? top.map(c => `<div class="pcat"><span>${esc(c.name)}</span><b>${fmtNum(c.v)}</b><div class="pbar s"><i style="width:${Math.max(4, Math.round(c.v / mx * 100))}%"></i></div></div>`).join("") : `<p class="pnote">Add category names and amounts in your monthly budgets to see this.</p>`)}
      ${pbox("My money goal for the year", prows("dash.mg", 3))}</div>`; }
  if (i === P_BILLS) { let b = "";
    const bI = [];
    for (let r = 0; r < 16; r++) bI.push({ u: !!(getF(`bl${r}.n`).trim() || getF(`bl${r}.a`).trim() || getF(`bl${r}.d`).trim()), h: pbox(tf("Bill {n}", { n: r + 1 }), prow(`bl${r}.n`, { label: "Name" }) + `<div class="prow ptwo">${pfield(`bl${r}.a`, "Amount", "Amount")}${pfield(`bl${r}.d`, "Due date", "Due date")}<button class="chip" data-cyc="bl${r}.f"></button></div>
      <p class="pnote" style="margin:10px 0 6px">Paid</p><div class="pmo">${MS.map((n, m) => `<button class="tmo" data-tg="bl${r}.p${m}" aria-pressed="${!!getF(`bl${r}.p${m}`)}">${n}</button>`).join("")}</div>`) });
    b = plist(bI, { label: "Add a bill", min: 2, always: 1, step: 1 });
    return `${phHead("Bills & Subscriptions", "2027")}<div class="pg"><div class="pstats"><div class="pstat"><small>Per month</small><b data-bill="month"></b></div><div class="pstat"><small>Per year</small><b data-bill="year"></b></div></div>${b}</div>`; }
  if (i >= 123 && i <= 134) { const m = i - 123, id = `r${m}`, stars5 = `<div class="pstars" data-star="${id}.rate" role="group" aria-label="Monthly rating">${[1, 2, 3, 4, 5].map(n => `<button aria-label="${n} / 5" aria-pressed="false">${STAR_SVG}</button>`).join("")}</div>`;
    return `${phHead("Monthly Reset", MN[m], chipsFor(123, m))}<div class="pg">${pbox("What went well?", pta(`${id}.a`, { rows: 4 }))}${pbox("What didn't go as planned?", pta(`${id}.b`, { rows: 4 }))}${pbox("What did I accomplish?", pta(`${id}.c`, { rows: 4 }))}${pbox("What do I want to improve?", pta(`${id}.d`, { rows: 4 }))}
      ${pbox("My priorities for next month", [0, 1, 2, 3, 4].map(k => prow(`${id}.p${k}`, { label: `${k + 1}.` })).join(""))}${pbox("Monthly rating", stars5 + prow(`${id}.word`, { label: "My word for the month" }))}${pbtn("Monthly Overview", 5 + m)}</div>`; }
  return null;
}

function coverLabelsHTML() {
  const lab = (s, x, y, size, cls) => `<i class="cvl ${cls || ""}" style="left:${(x / 19.2).toFixed(2)}%;top:${(y / 10.8).toFixed(2)}%;font-size:${(size / 19.2).toFixed(3)}cqw">${esc(s)}</i>`;
  let h = TAB_COVER.left.map(([x, y, k]) => { const s = tx(k); return lab(s, x, y, tabFit(s, 22, 64)); }).join("");
  h += COVER_HS.filter(c => c[4] >= 5 && c[4] <= 16).map(c => { const s = MS[c[4] - 5]; return lab(s, c[0] + TAB_COVER.dx, (c[1] + c[3]) / 2, tabFit(s, 26, 48)); }).join("");
  return h + lab(tx("open me"), 995, 697, 22, "wh");
}
function phPage(i) {
  if (i !== P_TODAY) dashEdit = false;
  const more = phMore(i); if (more) return more;
  if (i === 0) return `${phHead("My Yearly Planner", "2027")}<div class="pg"><a href="#/1" class="cvw"><img class="cover-img" src="cover.jpg" alt="Open the planner">${coverLabelsHTML()}</a>${pbtn("Open my planner", 1)}</div>`;
  if (i === P_HOME) return `${phHead("My Yearly Planner", "2027")}<div class="pg">${pbox("Jump to a month", phGrid(5))}
    <div class="pgroup">Plan</div>${pbtn("My Dashboard", P_TODAY)}${pbtn("Yearly Overview", P_YEAR)}${pbtn("Schedule", P_SCHED)}${pbtn("Yearly Goals", P_GOALS)}${pbtn("Monthly Reset", P_RESET)}${pbtn("Vision Board", P_VISION)}
    <div class="pgroup">Track</div>${pbtn("Budget Tracker", P_BUDGET)}${pbtn("Money Dashboard", P_DASH)}${pbtn("Bills & Subscriptions", P_BILLS)}${pbtn("Wellness", P_WELL)}${pbtn("Nutrition", P_NUTR)}${pbtn("Habit & Mood Tracker", P_HABIT)}
    <div class="pgroup">More</div>${pbtn("About Me", P_ABOUT)}${pbtn("Gratitude List", P_GRAT)}${pbtn("My Wishlist & Shopping List", P_SHOP)}</div>`;
  if (i === P_YEAR) return `${phHead("My Year at a Glance", "2027")}<div class="pg">${MONTHS.map((n, m) => pbox(n, phMiniMonth(m, false)).replace(`<h2>${n}</h2>`, `<h2><a href="#/${5 + m}" style="color:inherit;text-decoration:none">${n}</a></h2>`)).join("")}</div>`;
  if (i === P_WEEKOV) return `${phHead("Weekly Overview", "2027")}<div class="pg">${MONTHS.map((n, m) => pbox(n, phMiniMonth(m, true))).join("")}</div>`;
  if (i >= 5 && i <= 16) { const m = i - 5, id = `m${m}`;
    return `${phHead("Monthly Overview", MONTHS[m], chipsFor(5, m))}<div class="pg">${pbox("", phMiniMonth(m, true))}${pbox("Monthly To-Do", prows(id + ".todo", 8, { circles: 1 }))}
      ${pbox("My goals for the month", prows(id + ".goal", 4, { circles: 1 }))}${pbox("Notes", pta(id + ".notes", { dots: 1, rows: 4 }))}
      ${pbtn("Habit & Mood", 103 + m)}${pbtn("Monthly Wellness", 89 + m)}${pbtn("Monthly Nutrition", 137 + m)}${pbtn("Monthly Budget", 73 + m)}${pbtn("Monthly Reset", 123 + m)}</div>`; }
  if (i >= P_WEEK && i < P_DAILY) { const s = weekStart(i), id = `w${i}`, m = monthOfPage(i);
    const days = WD.map((w, k) => { const d = new Date(s.getTime() + k * DAY); return pbox(`${w} ${d.getDate()}`, pta(`${id}.d${k}`, { rows: 7, label: w }) + `<a class="chip" style="margin-top:10px" href="#/${dayTarget(dayKey(d))}">Plan this day \u203A</a>`); }).join("");
    return `${phHead("Weekly Plan", weekRange(i))}<div class="pg"><div class="pnav">${i > P_WEEK ? `<a class="chip" href="#/${i - 1}">‹ Previous week</a>` : ""}${i < P_DAILY - 1 ? `<a class="chip" href="#/${i + 1}" style="margin-left:auto">Next week ›</a>` : ""}</div>
      ${days}${pbox("Weekly Goals", prows(id + ".goal", 5, { circles: 1 }))}${pbox("Notes", pta(id + ".notes", { dots: 1, rows: 6 }))}${pbtn(tf("{m} overview", { m: MONTHS[m] }), 5 + m)}</div>`; }
  if (i === P_DAILY) { const lite = pref.daily ? pref.daily === "simple" : true, mine = Object.keys(store.f).filter(k => k.startsWith(DP + "."));
    const det = (t, inner, test) => lite ? `<details class="pbox pdet"${mine.some(test) ? " open" : ""}><summary><h2>${esc(t)}</h2></summary>${inner}</details>` : pbox(t, inner);
    let hours = ""; for (let k = 0; k < 16; k++) hours += `<div class="prow"><input type="text" style="flex:none;width:78px;text-align:center" data-f="${DP}.t${k}.h" value="${esc(getF(`${DP}.t${k}.h`))}" aria-label="Time"><input type="text" data-f="${DP}.t${k}.x" value="${esc(getF(`${DP}.t${k}.x`))}" aria-label="Plan"></div>`;
    let hab = ""; for (let k = 0; k < 8; k++) hab += `<div class="prow">${prow(`${DP}.hab${k}`).replace('class="prow"', 'style="display:contents"')}<button class="pchk" data-chk="${DP}.hab${k}.c" aria-pressed="${!!getF(`${DP}.hab${k}.c`)}" aria-label="Done"></button></div>`;
    return `${phHead("Daily Plan", dayLabel(curDay, true), dayChips())}<div class="pg">${pbox("Top Priorities", [0, 1, 2].map(k => prow(`${DP}.pri${k}`, { label: `${k + 1}.`, circles: 1 })).join(""))}
      ${pbox("To Do", prows(DP + ".todo", 7, { circles: 1 }))}${lite ? pbox("Notes", pta(DP + ".notes", { dots: 1, rows: 5 })) : ""}${det("Schedule", hours, k => /\.t\d+\./.test(k))}${det("Gratitude", prows(DP + ".grat", 4), k => k.includes(".grat"))}${det("Habit Tracker", hab, k => k.includes(".hab"))}${lite ? "" : pbox("Notes", pta(DP + ".notes", { dots: 1, rows: 5 }))}</div>`; }
  if (i === P_SCHED) { const slots = schedSlots();
    return `${phHead("Schedule")}<div class="pg">${pbox("", prow("s.week", { label: "Week of" }))}${WD.map((w, d) => pbox(w, slots.map((s, k) => `<div class="prow"><label style="width:96px;font:400 16px/1 'Cormorant Garamond',serif;color:var(--ink-2)">${s}</label><input type="text" data-f="s.c${k}.${d}" value="${esc(getF(`s.c${k}.${d}`))}" aria-label="${w} ${s}"></div>`).join(""))).join("")}</div>`; }
  if (i === P_GRAT) return `${phHead("Gratitude", "2027")}<div class="pg">${pbox("These are the things...", prows("g0", 20))}${pbox("I am grateful for...", prows("g1", 20))}</div>`;
  if (i === P_ABOUT) { const prompts = ["Name:","Age:","Birthday:","Occupation:","Where I live:","Current favourite song:","Current favourite book:","Current hobby:","Current comfort food:","One thing that made me smile lately:","How would my friends describe me:","One thing I want people to remember about me:"];
    return `${phHead("About Me", "2027")}<div class="pg">${pbox("A Letter to My Future Self", `<p style="font:400 22px 'Pinyon Script',cursive;margin:6px 0 0">Dear Future Me...</p><p style="font:400 22px 'Pinyon Script',cursive;margin:4px 0 2px">Before you read this, remember...</p>${pta("a.letter", { rows: 9 })}<p style="font:400 22px 'Pinyon Script',cursive;text-align:center;margin:10px 0 0">Love,<br>January Me</p>`)}
      ${pbox("Profile", prompts.map((p, k) => `<div class="prow" style="flex-wrap:wrap;gap:0 10px"><label style="flex:none;padding-top:8px">${p}</label><input type="text" data-f="a.p${k}" value="${esc(getF(`a.p${k}`))}" aria-label="${esc(p)}" style="flex:1 1 100%"></div>`).join(""))}</div>`; }
  if (i === P_BUDGET) return `${phHead("Budget Tracker", "Choose a month")}<div class="pg">${phGrid(73, "Income & spending")}${pbtn("Money Dashboard", P_DASH)}${pbtn("Bills & Subscriptions", P_BILLS)}</div>`;
  if (i === P_TODAY) return phDash();
  if (i === P_RESET) return `${phHead("Monthly Reset", "Choose a month")}<div class="pg">${phGrid(123, "Look back & plan ahead")}</div>`;
  if (i === P_WELL) return `${phHead("Wellness", "Choose a month")}<div class="pg">${phGrid(89, "Fitness & workouts")}</div>`;
  if (i === P_HABIT) return `${phHead("Habit & Mood Tracker", "Choose a month")}<div class="pg">${phGrid(103, "Habits & mood")}</div>`;
  if (i >= 103 && i <= 114) { const m = i - 103, id = `h${m}`, nd = daysIn(m), f = firstDow(m);
    let head = `<th class="nm">Habit</th>`, body = "";
    for (let d = 0; d < nd; d++) head += `<th>${d + 1}<small>${WI[(f + d) % 7]}</small></th>`; head += `<th class="hp">%</th>`;
    const NH = habitCount();
    for (let r = 0; r < NH; r++) { body += `<tr><td class="nm"><input type="text" data-f="${id}.hn${r}" value="${esc(getF(`${id}.hn${r}`))}" aria-label="Habit ${r + 1}"></td>`;
      for (let d = 0; d < nd; d++) body += `<td><button class="tc" data-tg="${id}.hc${r}.${d}" aria-pressed="${!!getF(`${id}.hc${r}.${d}`)}" aria-label="Habit ${r + 1}, day ${d + 1}"></button></td>`; body += `<td class="hp"><b data-hpct="${id}.${r}" data-nd="${nd}"></b></td></tr>`; }
    let mh = `<th class="nm">Mood</th>`, mb = ""; for (let d = 0; d < nd; d++) mh += `<th>${d + 1}</th>`;
    MOODS.forEach(([n, c], r) => { mb += `<tr><td class="nm"><div class="mn"><i style="background:${c}"></i>${n}</div></td>`;
      for (let d = 0; d < nd; d++) mb += `<td><button class="tm" style="--mc:${c}" data-tg="${id}.mc${r}.${d}" aria-pressed="${!!getF(`${id}.mc${r}.${d}`)}" aria-label="${n}, day ${d + 1}"></button></td>`; mb += "</tr>"; });
    const hst = [["Habits done", "o"], ["Most consistent", "b"], ["All habits done", "p"]].map(([l, k]) => `<div class="pstatrow"><span>${l}</span><b data-hstat="${k}" data-hid="${id}" data-nd="${nd}"></b></div>`).join("");
    return `${phHead("Habit & Mood Tracker", MONTHS[m], chipsFor(103, m))}<div class="pg">${pbox("This month", hst)}<div class="scroll"><table class="ht"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>
      <div class="scroll"><table class="ht"><thead><tr>${mh}</tr></thead><tbody>${mb}</tbody></table></div>
      ${pbox("What went well", pta(`${id}.t0`, { rows: 3 }))}${pbox("What to change", pta(`${id}.t1`, { rows: 3 }))}${pbox("Notes", pta(`${id}.t2`, { dots: 1, rows: 3 }))}</div>`; }
  let t = "Coming soon", sub = "2027";
  if (i === P_VISION) t = "Vision Board"; else if (i === P_SHOP) t = "Shopping List";
  else if (i >= P_GOALS) t = i === P_GOALS ? "Yearly Goals" : "Quarterly Goals";
  else if (i >= 73 && i <= 84) { t = "Budget Tracker"; sub = MONTHS[i - 73]; } else if (i >= 89 && i <= 100) { t = "Wellness & Nutrition"; sub = MONTHS[i - 89]; }
  return `${phHead(t, sub)}<div class="pg"><section class="pbox soon"><b>This page is coming soon</b><p>It's being drawn in the same style as the rest of your planner.</p>${pbtn("Back to start", P_HOME)}</section></div>`;
}

/* ------------------------------------------------------------ yearly goals (App mode): goal fields, progress, links to quarters */
const YG_CATS = ["Health", "Love & Family", "Career", "Finance", "Home", "Fun"], YG_MAX = 12, YG_SUF = ["t", "c", "w", "d", "s", "n", "q"];
const YG_IC = ['<svg viewBox="0 0 24 24"><path d="M12 19s-7-4.4-7-9.5A3.9 3.9 0 0112 7.6a3.9 3.9 0 017 1.9C19 14.6 12 19 12 19z"/></svg>',
  '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M3.5 19c.5-3.4 2.8-5 5.500-5s5 1.600 5.500 5M15 14.200c2.800-.4 5 .9 5.500 4.300"/></svg>',
  '<svg viewBox="0 0 24 24"><rect x="3.500" y="7.500" width="17" height="11.500" rx="2"/><path d="M9 7.500V6a1.500 1.500 0 011.500-1.500h3A1.500 1.500 0 0115 6v1.500M3.500 13h17"/></svg>',
  '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.500"/><path d="M14.500 9.200c-.6-.8-1.500-1.100-2.500-1.100-1.400 0-2.500.7-2.500 1.800 0 2.400 5 1.200 5 3.700 0 1.100-1.100 1.900-2.600 1.900-1 0-2-.4-2.600-1.200M12 6.500v1.600M12 15.900v1.600"/></svg>',
  '<svg viewBox="0 0 24 24"><path d="M4 11l8-6.500 8 6.500M6 9.800V19h12V9.800M10 19v-5h4v5"/></svg>',
  '<svg viewBox="0 0 24 24"><path d="M12 4l1.800 5.200L19 11l-5.200 1.800L12 18l-1.800-5.200L5 11l5.200-1.800z"/><path d="M18.500 4v3M17 5.500h3"/></svg>'];
const YG_LINK_IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 005.700 0l3-3a4 4 0 00-5.700-5.700l-1 1M14 10a4 4 0 00-5.700 0l-3 3a4 4 0 005.700 5.700l1-1"/></svg>';
const YG_CHEV_IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg>';
const ygOpen = new Set();
const ygCat = k => k === 4 && TR["Category: Home"] !== undefined ? TR["Category: Home"] : tx(YG_CATS[k]);
const ygG = (k, i, p) => getF(`yg${k}.${p}${i}`);
const ygSt = (k, i) => ygG(k, i, "c") ? 2 : ygG(k, i, "s") === "p" ? 1 : 0;
const ygTitled = (k, i) => !!ygG(k, i, "t").trim();
const ygUsed = (k, i) => YG_SUF.some(p => ygG(k, i, p).trim()) ;
const ST_LBL = ["Not started", "In progress", "Completed"];
function ygStats() {
  const cats = YG_CATS.map((_, k) => { let tot = 0, done = 0; for (let i = 0; i < YG_MAX; i++) if (ygTitled(k, i)) { tot++; if (ygSt(k, i) === 2) done++; } return { tot, done }; });
  const tot = cats.reduce((a, c) => a + c.tot, 0), done = cats.reduce((a, c) => a + c.done, 0);
  return { cats, tot, done, pct: tot ? pctOf(done, tot) : 0 };
}
function ygList() { const o = []; YG_CATS.forEach((_, k) => { for (let i = 0; i < YG_MAX; i++) if (ygTitled(k, i)) o.push({ k, i, t: ygG(k, i, "t").trim() }); }); return o; }
function ygGet(v) { const m = /^(\d+)\.(\d+)$/.exec(v || ""); if (!m) return null; const k = +m[1], i = +m[2]; return ygTitled(k, i) ? { k, i, t: ygG(k, i, "t").trim() } : null; }
function ygQKeys() { const o = []; for (let q = 0; q < 4; q++) { for (let j = 0; j < 3; j++) o.push({ q, key: `q${q}.pri${j}.y`, text: `q${q}.pri${j}.0` }); for (let c = 0; c < 3; c++) for (let i = 0; i < 9; i++) o.push({ q, key: `q${q}.ms${c}.y${i}`, text: `q${q}.ms${c}.t${i}` }); } return o; }
function ygLinkMap() { const m = new Map(); ygQKeys().forEach(e => { const v = getF(e.key); if (v) { if (!m.has(v)) m.set(v, []); m.get(v).push({ q: e.q, t: getF(e.text).trim() }); } }); return m; }
function ygDel(k, i) {
  for (let j = i; j < YG_MAX; j++) YG_SUF.forEach(p => setF(`yg${k}.${p}${j}`, j + 1 < YG_MAX ? getF(`yg${k}.${p}${j + 1}`) : ""));
  ygQKeys().forEach(e => { const v = getF(e.key), m = /^(\d+)\.(\d+)$/.exec(v); if (!m || +m[1] !== k) return; const j = +m[2]; if (j === i) setF(e.key, ""); else if (j > i) setF(e.key, `${k}.${j - 1}`); });
}
function ygDue(v) { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v || ""); return m ? `${+m[3]} ${MS[+m[2] - 1] || ""}${m[1] !== "2027" ? " " + m[1] : ""}` : ""; }
function ygGoal(k, i, lm) {
  const st = ygSt(k, i), qs = ygG(k, i, "q"), id = `${k}.${i}`, open = ygOpen.has(id), rel = lm.get(id) || [];
  const seg = ST_LBL.map((l, v) => `<button type="button" class="ygseg" data-ygs="${v}" aria-pressed="${v === st}">${esc(tx(l))}</button>`).join("");
  const qch = [0, 1, 2, 3].map(q => `<button type="button" class="qchip" data-ygq="${q}" aria-pressed="${qs.includes(String(q))}" aria-label="${esc(tx("Plan this goal in") + " Q" + (q + 1))}">Q${q + 1}</button>`).join("");
  return `<div class="ygoal${st === 2 ? " done" : ""}" data-yg="${id}" data-s="${st}" id="yg-${k}-${i}">
    <div class="ygmain"><button type="button" class="pchk" data-chk="yg${k}.c${i}" aria-pressed="${st === 2}" aria-label="${esc(tx("Done"))}"></button>
      <input type="text" class="ygt" data-f="yg${k}.t${i}" value="${esc(ygG(k, i, "t"))}" autocomplete="off" spellcheck="false" placeholder="${esc(tx("Add a goal"))}" aria-label="${esc(tx("Goal title"))}">
      <span class="ygchip" data-ygchip></span><button type="button" class="ygx" data-ygx aria-expanded="${open}" aria-label="${esc(tx("Goal details"))}">${YG_CHEV_IC}</button></div>
    <div class="ygmeta" data-ygmeta></div>
    <div class="ygdet"${open ? "" : " hidden"}>
      <label class="ygl"><span>${esc(tx("Why this goal matters to me"))}</span><textarea class="ygta" data-f="yg${k}.w${i}" rows="2" spellcheck="false">${esc(ygG(k, i, "w"))}</textarea></label>
      <div class="ygtwo"><label class="ygl"><span>${esc(tx("Target date"))}</span><input type="date" class="ygin" data-f="yg${k}.d${i}" value="${esc(ygG(k, i, "d"))}"></label>
        <label class="ygl"><span>${esc(tx("Next step"))}</span><input type="text" class="ygin" data-f="yg${k}.n${i}" value="${esc(ygG(k, i, "n"))}" autocomplete="off" spellcheck="false"></label></div>
      <div class="ygl"><span>${esc(tx("Status"))}</span><div class="ygsegs" role="group" aria-label="${esc(tx("Status"))}">${seg}</div></div>
      <div class="ygl"><span>${esc(tx("Plan it in"))}</span><div class="qchips">${qch}</div><div class="ygqlinks" data-ygql></div></div>
      ${rel.length ? `<div class="ygl"><span>${esc(tx("In my quarterly plans"))}</span><div class="ygrel">${rel.map(r => `<a class="qrel" href="#/${P_GOALS + 1 + r.q}"><b>Q${r.q + 1}</b> ${esc(r.t || tx("Untitled"))}</a>`).join("")}</div></div>` : ""}
      <button type="button" class="ygdel" data-ygdel>${esc(tx("Delete goal"))}</button>
    </div></div>`;
}
function pYearGoalsApp() {
  const lm = ygLinkMap();
  const cats = YG_CATS.map((n, k) => { const items = []; for (let i = 0; i < YG_MAX; i++) items.push({ h: ygGoal(k, i, lm), u: ygUsed(k, i) });
    return `<section class="pbox ygcat" data-cat="${k}"><div class="ygch"><span class="ygi">${YG_IC[k]}</span><h2>${esc(ygCat(k))}</h2><small class="ygcc" data-ycat="${k}"></small></div>${plist(items, { always: 0, min: 2, step: 1, label: "Add a goal" })}</section>`; }).join("");
  let pri = ""; for (let k = 0; k < 3; k++) pri += `<div class="ygpr"><span class="ygpn">${k + 1}</span><input type="text" data-f="yg.pri${k}" value="${esc(getF(`yg.pri${k}`))}" autocomplete="off" spellcheck="false" placeholder="${esc(tx("What matters most this year?"))}" aria-label="${esc(tx("Top priority") + " " + (k + 1))}"></div>`;
  return `${phHead("Yearly Goals")}<div class="pg ygpage" data-ygpage>
    <section class="pbox ygsum" data-ygsum aria-label="${esc(tx("Progress summary"))}"><div class="ygstats"><div><b data-ys="tot">0</b><span>${esc(tx("Goals"))}</span></div><div><b data-ys="done">0</b><span>${esc(tx("Completed"))}</span></div><div><b data-ys="pct">0%</b><span>${esc(tx("Overall progress"))}</span></div></div>
      <div class="dmeter" role="progressbar" aria-label="${esc(tx("Overall progress"))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div></section>
    <div class="ygtop"><section class="pbox ygword"><h2>${esc(tx("Word of the Year"))}</h2><input type="text" class="ygw" data-f="yg.word" value="${esc(getF("yg.word"))}" autocomplete="off" spellcheck="false" placeholder="${esc(tx("Your word"))}" aria-label="${esc(tx("Word of the Year"))}"></section>
      <section class="pbox ygint"><h2>${esc(tx("Intention for the Year"))}</h2>${pta("yg.int", { rows: 3, label: tx("Intention for the Year") })}</section></div>
    <section class="pbox ygpri"><h2>${esc(tx("My Top 3 Priorities"))}</h2>${pri}</section>
    <div class="ygcats">${cats}</div>
    <div class="pgroup">Goals by season</div><div class="ygseas">${pbtn("Jan - Mar", P_GOALS + 1)}${pbtn("Apr - Jun", P_GOALS + 2)}${pbtn("Jul - Sep", P_GOALS + 3)}${pbtn("Oct - Dec", P_GOALS + 4)}</div></div>`;
}
function ygLive(root) {
  const pg = root.querySelector("[data-ygpage]"); if (!pg) return;
  const S = ygStats(), set = (k, t) => { const e = pg.querySelector(`[data-ys="${k}"]`); if (e) e.textContent = t; };
  set("tot", S.tot); set("done", S.done); set("pct", S.pct + "%");
  const mt = pg.querySelector(".ygsum .dmeter"); if (mt) { mt.setAttribute("aria-valuenow", S.pct); mt.querySelector("i").style.width = S.pct + "%"; }
  pg.querySelectorAll("[data-ycat]").forEach(e => { const c = S.cats[+e.dataset.ycat]; e.textContent = c.tot ? tf("{a} of {b} done", { a: c.done, b: c.tot }) : ""; e.classList.toggle("all", c.tot > 0 && c.done === c.tot); });
  pg.querySelectorAll(".ygoal").forEach(el => {
    const [k, i] = el.dataset.yg.split(".").map(Number), st = ygSt(k, i), titled = ygTitled(k, i), qs = ygG(k, i, "q");
    el.dataset.s = st; el.classList.toggle("done", st === 2);
    const ck = el.querySelector(".pchk"); if (ck) ck.setAttribute("aria-pressed", st === 2);
    el.querySelectorAll("[data-ygs]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.ygs === st));
    const chip = el.querySelector("[data-ygchip]"); chip.textContent = titled ? tx(ST_LBL[st]) : ""; chip.hidden = !titled;
    el.querySelectorAll("[data-ygq]").forEach(b => b.setAttribute("aria-pressed", qs.includes(b.dataset.ygq)));
    const parts = [], due = ygDue(ygG(k, i, "d")), nx = ygG(k, i, "n").trim();
    if (due) parts.push(tf("Due {d}", { d: due })); if (qs) parts.push(qs.split("").map(q => "Q" + (+q + 1)).join(" · ")); if (nx) parts.push(tf("Next: {s}", { s: nx }));
    const meta = el.querySelector("[data-ygmeta]"); meta.textContent = parts.join("  ·  "); meta.hidden = !parts.length;
    const ql = el.querySelector("[data-ygql]"); if (ql) ql.innerHTML = qs.split("").map(q => `<a class="qopen" href="#/${P_GOALS + 1 + +q}">${esc(tx("Open"))} Q${+q + 1} ›</a>`).join("");
  });
}
function ygBind(root) {
  const pg = root.querySelector("[data-ygpage]"); if (!pg) return;
  pg.querySelectorAll(".ygoal").forEach(el => { const [k, i] = el.dataset.yg.split(".").map(Number), id = el.dataset.yg;
    el.querySelector("[data-ygx]").addEventListener("click", e => { const b = e.currentTarget, d = el.querySelector(".ygdet"), o = d.hidden; d.hidden = !o; b.setAttribute("aria-expanded", o); if (o) ygOpen.add(id); else ygOpen.delete(id); });
    el.querySelectorAll("[data-ygs]").forEach(b => b.addEventListener("click", () => { const v = +b.dataset.ygs; setF(`yg${k}.c${i}`, v === 2 ? "1" : ""); setF(`yg${k}.s${i}`, v === 1 ? "p" : ""); ygLive(root); }));
    el.querySelectorAll("[data-ygq]").forEach(b => b.addEventListener("click", () => { const q = b.dataset.ygq, set = new Set(ygG(k, i, "q").split("")); set.has(q) ? set.delete(q) : set.add(q); setF(`yg${k}.q${i}`, [...set].sort().join("")); ygLive(root); }));
    const del = el.querySelector("[data-ygdel]");
    del.addEventListener("click", () => { if (!del.dataset.sure) { del.dataset.sure = 1; del.classList.add("sure"); del.textContent = tx("Tap again to confirm"); setTimeout(() => { if (del.isConnected) { delete del.dataset.sure; del.classList.remove("sure"); del.textContent = tx("Delete goal"); } }, 3000); return; }
      ygDel(k, i); ygOpen.clear(); render(true, null, true); }); });
  const m = /^#\/\d+\/yg(\d+)\.(\d+)/.exec(location.hash);
  if (m) setTimeout(() => { const el = pg.querySelector(`.ygoal[data-yg="${m[1]}.${m[2]}"]`); if (!el) return; el.hidden = false; ygOpen.add(el.dataset.yg); el.querySelector(".ygdet").hidden = false; el.querySelector("[data-ygx]").setAttribute("aria-expanded", "true");
    el.scrollIntoView({ block: "center" }); el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 2200); }, 40);
}
function ygSel(key) { const list = ygList(), cur = getF(key); let h = `<option value="">${esc(tx("Choose a yearly goal"))}</option>`;
  YG_CATS.forEach((n, k) => { const g = list.filter(x => x.k === k); if (g.length) h += `<optgroup label="${esc(ygCat(k))}">${g.map(x => `<option value="${x.k}.${x.i}"${cur === `${x.k}.${x.i}` ? " selected" : ""}>${esc(x.t)}</option>`).join("")}</optgroup>`; });
  return h; }
function qLinked(key, rowHtml) {
  const v = getF(key), g = ygGet(v);
  return `<div class="qgl" data-qgl>${rowHtml.replace(/<\/div>$/, `<button type="button" class="qlb${g ? " on" : ""}" data-qlb aria-label="${esc(tx("Link to a yearly goal"))}" title="${esc(tx("Link to a yearly goal"))}">${YG_LINK_IC}</button></div>`)}
    <div class="qlnk"${g ? "" : " hidden"}>${g ? `<a class="ylink" href="#/${P_GOALS}/yg${g.k}.${g.i}">${esc(tx("Supports"))}: <b>${esc(tx(YG_CATS[g.k]))}</b> · ${esc(g.t)}</a>` : ""}<select class="qsel" data-ylink="${key}" hidden aria-label="${esc(tx("Link to a yearly goal"))}">${ygSel(key)}</select></div></div>`;
}
function qBind(root) {
  root.querySelectorAll("[data-qgl]").forEach(w => { const btn = w.querySelector("[data-qlb]"), box = w.querySelector(".qlnk"), sel = w.querySelector(".qsel");
    btn.addEventListener("click", () => { if (sel.hidden) { box.hidden = false; sel.hidden = false; sel.focus(); } else { sel.hidden = true; if (!sel.value) box.hidden = true; } });
    sel.addEventListener("change", () => { setF(sel.dataset.ylink, sel.value); render(true, null, true); }); });
}
function qYearBox(q) {
  const items = ygList().filter(g => ygG(g.k, g.i, "q").includes(String(q)));
  const body = items.length ? `<div class="qyl">${items.map(g => `<a class="qyg" href="#/${P_GOALS}/yg${g.k}.${g.i}" data-s="${ygSt(g.k, g.i)}"><span class="qyd" aria-hidden="true"></span><span class="qyt">${esc(g.t)}</span><small>${esc(ygCat(g.k))}</small></a>`).join("")}</div>`
    : `<p class="pnote">${esc(tx("No yearly goals are planned for this quarter yet. Open a yearly goal and choose its quarter."))}</p>`;
  return pbox(tf("Yearly goals for Q{n}", { n: q + 1 }), body);
}

function phBind(root) {
  const upd = () => { root.querySelectorAll("[data-diff]").forEach(e => { const b = e.dataset.diff; e.textContent = diffText(getF(b + ".p"), getF(b + ".a")); const pn = parseNum(getF(b + ".p")), an = parseNum(getF(b + ".a")), d = (pn || 0) - (an || 0), has = pn !== null || an !== null; e.classList.toggle("pos", has && d > 0); e.classList.toggle("neg", has && d < 0); e.classList.toggle("zero", has && d === 0); });
    root.querySelectorAll("[data-gbar]").forEach(e => { const p = goalPct(yearData()); e.style.width = p + "%"; const t = root.querySelector("[data-gtxt]"); if (t) t.textContent = tf("{n}% of goal", { n: p }); });
    root.querySelectorAll("[data-hstat]").forEach(e => { const st = habitStats(e.dataset.hid, +e.dataset.nd, habitCount()), k = e.dataset.hstat;
      e.textContent = k === "o" ? (st.overall === null ? "" : st.overall + "%") : k === "b" ? (st.best ? `${st.best.name} \u00B7 ${st.best.pct}%` : "") : (st.perfect ? tf(st.perfect === 1 ? "{n} day" : "{n} days", { n: st.perfect }) : (st.overall === null ? "" : tx("none yet"))); });
    root.querySelectorAll("[data-hpct]").forEach(e => { const [hid, r] = e.dataset.hpct.split("."), nd = +e.dataset.nd, k = habitDays(hid, +r, nd); e.textContent = (k || getF(`${hid}.hn${r}`)) ? Math.round(k / nd * 100) + "%" : ""; });
    root.querySelectorAll("[data-bill]").forEach(e => { const t = billTotals(); e.textContent = fmtNum(e.dataset.bill === "year" ? t.year : t.month); });
    root.querySelectorAll("[data-bsum]").forEach(e => { const n = budgetTotals(e.dataset.bid)[e.dataset.bsum]; e.textContent = money(n); e.classList.toggle("neg", e.dataset.bsum === "catd" && n < 0); e.classList.toggle("pos", e.dataset.bsum === "catd" && n > 0); }); budgetLive(root); mealLive(root); ygLive(root); };
  root.addEventListener("input", upd); upd(); ygBind(root); qBind(root); vbBind(root);
  root.querySelectorAll(".dpri .pchk").forEach(b => b.addEventListener("click", () => setTimeout(() => { b.parentElement.classList.toggle("done", b.getAttribute("aria-pressed") === "true"); const c = root.querySelector("[data-prin]"); if (c) c.textContent = tf("{a} of {b}", { a: root.querySelectorAll('.dpri .pchk[aria-pressed="true"]').length, b: root.querySelectorAll(".dpri .pchk").length }); }, 0)));
  root.querySelectorAll(".dmeal input").forEach(i => i.addEventListener("input", () => { const c = root.querySelector("[data-mealn]"); if (c) c.textContent = tf("{a} of {b}", { a: [...root.querySelectorAll(".dmeal input")].filter(x => x.value.trim()).length, b: 3 }); }));
  root.querySelectorAll(".dsi .pchk").forEach(b => b.addEventListener("click", () => setTimeout(() => { const c = root.querySelector("[data-shopn]"); if (!c) return; const n = root.querySelectorAll('.dsi .pchk[aria-pressed="false"]').length; c.textContent = n ? tf("{n} to buy", { n }) : tx("All done"); }, 0)));
  root.querySelectorAll("[data-padd]").forEach(b => b.addEventListener("click", () => { const list = b.parentElement, step = +list.dataset.step || 1; let first = null;
    for (let i = 0; i < step; i++) { const h = list.querySelector(":scope > [hidden]"); if (!h) break; h.hidden = false; if (!first) first = h; }
    if (!list.querySelector(":scope > [hidden]")) b.remove();
    if (first) { const inp = first.querySelector("input,textarea"); first.scrollIntoView({ block: "nearest", behavior: "smooth" }); if (inp) inp.focus({ preventScroll: true }); } }));
  root.querySelectorAll("[data-qadd]").forEach(f => f.addEventListener("submit", e => { e.preventDefault(); const inp = f.querySelector("input"), v = inp.value.trim(); if (!v) return;
    const slot = firstGroSlot(+f.dataset.qadd); if (!slot) { toast("Your grocery list is full"); return; }
    setF(slot[0], v); setF(slot[1], ""); render(true, null, true); const n = flow.querySelector("[data-qadd] input"); if (n) n.focus(); }));
  root.querySelectorAll("[data-dash]").forEach(b => b.addEventListener("click", () => {
    if (b.dataset.dash === "reset" && !b.dataset.sure) { b.dataset.sure = 1; b.classList.add("sure"); b.textContent = tx("Tap again to confirm"); setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.classList.remove("sure"); b.textContent = tx("Reset to default"); } }, 3000); return; }
    dashAct(b.dataset.dash); }));
  root.querySelectorAll("[data-rm]").forEach(b => b.addEventListener("click", () => { const l = store.imgs["3"]; const k = l.findIndex(o => o.id === b.dataset.rm); if (k >= 0) { l.splice(k, 1); persist(); render(); } }));
  root.querySelectorAll("[data-f]").forEach(e => { const grow = () => { if (e.tagName === "TEXTAREA") { e.style.height = "auto"; e.style.height = Math.max(e.scrollHeight, (+e.getAttribute("rows") || 3) * 40) + "px"; } };
    e.addEventListener("input", () => { setF(e.dataset.f, e.value); grow(); }); grow(); });
  root.querySelectorAll("[data-chk],[data-tg]").forEach(e => { const k = e.dataset.chk || e.dataset.tg;
    e.addEventListener("click", () => { const on = e.getAttribute("aria-pressed") !== "true"; e.setAttribute("aria-pressed", on); setF(k, on ? "1" : ""); upd(); }); });
  root.querySelectorAll("[data-cyc]").forEach(b => { const k = b.dataset.cyc, show = () => { const y = getF(k) === "y"; b.textContent = tx(y ? "Yearly" : "Monthly"); b.classList.toggle("on", y); };
    show(); b.addEventListener("click", () => { setF(k, getF(k) === "y" ? "" : "y"); show(); upd(); }); });
  root.querySelectorAll("[data-star]").forEach(g => { const k = g.dataset.star, btns = [...g.querySelectorAll("button")], paint = () => { const v = +getF(k) || 0; btns.forEach((b, i) => b.setAttribute("aria-pressed", i < v)); }; paint();
    btns.forEach((b, i) => b.addEventListener("click", () => { const v = +getF(k) || 0; setF(k, v === i + 1 ? "" : String(i + 1)); paint(); })); });
}

/* ------------------------------------------------------------ router + shell */
let cur = 0, phone = false;
const stage = $("#stage"), viewport = $("#viewport"), flow = $("#flow");
function isPhone() { return pref.layout !== "planner"; }   // modern app on every device; "Book pages" is the old planner layout
function snapGrid(s, ox, oy) {   // put every line / frame edge on a whole device pixel so nothing drops out on iPad Safari
  if (!C) return; const dpr = window.devicePixelRatio || 1, px = v => Math.max(1, Math.round(v * dpr)) / dpr / s;
  const sx = v => (Math.round((ox + v * s) * dpr) / dpr - ox) / s, sy = v => (Math.round((oy + v * s) * dpr) / dpr - oy) / s;
  C.querySelectorAll("[data-g]").forEach(e => {
    const [x0, y0, x1, y1] = e.dataset.g.split(",").map(Number), c = " " + e.className + " ", st = e.style;
    if (c.includes(" hl ")) { st.left = sx(x0) + "px"; st.width = (sx(x1) - sx(x0)) + "px"; st.top = sy(y0) + "px"; st.setProperty("height", px(c.includes(" p ") ? 1.8 : 1.25) + "px", "important"); }
    else if (c.includes(" vl ")) { st.top = sy(y0) + "px"; st.height = (sy(y1) - sy(y0)) + "px"; st.left = sx(x0) + "px"; st.setProperty("width", px(1.25) + "px", "important"); }
    else { st.left = sx(x0) + "px"; st.top = sy(y0) + "px"; st.width = (sx(x1) - sx(x0)) + "px"; st.height = (sy(y1) - sy(y0)) + "px"; st.borderWidth = px(1.6) + "px"; }
  });
}
function fit() {
  const w = viewport.clientWidth, h = viewport.clientHeight, s = Math.min(w / 1920, h / 1080);
  document.body.style.setProperty("--barh", ($("#bar") ? $("#bar").offsetHeight : 68) + "px");
  stage.style.setProperty("--hair", Math.max(1, 1.25 / s).toFixed(2) + "px"); stage.style.setProperty("--hairp", Math.max(1.4, 1.8 / s).toFixed(2) + "px"); stage.style.setProperty("--bd", Math.max(1.2, 1.7 / s).toFixed(2) + "px");
  stage.style.transform = `translate(${(w - 1920 * s) / 2}px,${(h - 1080 * s) / 2}px) scale(${s})`;
  if (!phone) { const vr = viewport.getBoundingClientRect(); snapGrid(s, vr.left + (w - 1920 * s) / 2, vr.top + (h - 1080 * s) / 2); }
}
function pageFromHash() { const m = /^#\/(\d+)(?:\/(\d{8}))?/.exec(location.hash); const n = m ? +m[1] : (pref.layout === "planner" ? (store.last || 0) : P_TODAY); if (m && m[2] && n === P_DAILY) { const d = dayFromKey(m[2]); curDay = dayKey(clampDay(d)); } if (pref.layout === "planner" && n >= P_NUTR && n < NP) return n === P_NUTR ? P_WELL : 89 + (n - 137);
  return n === P_PASS ? P_HOME : (n === 0 && pref.layout !== "planner" ? P_TODAY : (n >= 0 && n < NP ? n : 0)); }
let ctxMonth = defaultMonth();
function render(keepTray, selId, keepScroll) {
  const st = viewport.scrollTop;
  cur = pageFromHash(); store.last = cur; DP = "d" + curDay; persist();
  const mp = monthOfPage(cur); if (mp !== null) ctxMonth = mp;
  phone = isPhone(); document.body.classList.toggle("phone", phone);
  document.body.classList.remove("drawing"); setDrawBtn();
  if (phone) { stage.style.background = viewport.style.background = document.body.style.background = ""; flow.innerHTML = phPage(cur); trDom(flow); phBind(flow);
    if (cur !== 0) { const pg = flow.querySelector(".pg"); if (pg) { pg.insertAdjacentHTML("beforeend", phBoard()); trDom(pg.lastElementChild); mountStickers($("#pbin")); if (selId) selectStk($(`.stk[data-id="${selId}"]`)); } }
    viewport.scrollTop = keepScroll ? st : 0; flow.setAttribute("aria-label", tx("Planner page")); }
  else {
    const old = $("#content"); if (old) old.remove();
    C = document.createElement("div"); C.id = "content"; stage.insertBefore(C, $("#ink"));
    BUILD(cur); if (cur !== 0) mountStickers(C);
    if (cur !== 0) {
      NAV.forEach(n => hs(n, n[4], n[4] === 1 ? "Home" : n[4] === 17 ? "Weekly" : n[4] === 71 ? "Daily" : n[4] === 72 ? "Budget" : n[4] === 85 ? "Schedule" : n[4] === 3 ? "Vision board" : n[4] === 4 ? "Year" : MS[n[4] - 5], true));
      hs(MONTHLY_TAB, (cur >= 5 && cur <= 16) ? cur : 5 + ctxMonth, "Monthly", true);
      tabLabels(false);
    }
    stage.classList.toggle("cover", cur === 0);
    const bgc = cur === 0 ? coverBg() : ""; stage.style.background = bgc; viewport.style.background = bgc; document.body.style.background = bgc;
    $("#chrome").style.visibility = cur === 0 ? "hidden" : "visible";
    $("#ink").style.display = (cur === 0) ? "none" : "block";
    inkLoad();
    if (selId) selectStk($(`.stk[data-id="${selId}"]`));
  }
  if (!keepTray || cur === 0) { const tr = $("#tray"); if (tr) tr.hidden = true; document.body.classList.remove("traying"); }
  applyBg(); syncBar(); document.title = "My Yearly Planner 2027";
}

/* ------------------------------------------------------------ ink (Apple Pencil) */
const cv = $("#ink"), ctx = cv.getContext("2d");
const IW = 1752, IH = 968, SC = 2;
cv.width = IW * SC; cv.height = IH * SC;
let tool = "pen", color = INK_COLORS[0], size = 2, drawing = false, strokes = [], curStroke = null;
const WID = { 1: [1.6, 12], 2: [2.6, 20], 3: [4.2, 30] };    // [pen, marker]
function strokeKey() { return String(cur); }
function inkLoad() { strokes = store.ink[strokeKey()] || (store.ink[strokeKey()] = []); if (!strokes.length) delete store.ink[strokeKey()]; strokes = store.ink[strokeKey()] || []; redraw(); }
function inkSave() { if (strokes.length) store.ink[strokeKey()] = strokes; else delete store.ink[strokeKey()]; persist(); }
function drawStroke(s, upTo) {
  const p = s.p, n = upTo || p.length; if (!n) return;
  ctx.save(); ctx.scale(SC, SC); ctx.lineCap = "round"; ctx.lineJoin = "round";
  if (s.k === "m") { ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = .38; }
  ctx.strokeStyle = s.c; ctx.fillStyle = s.c;
  if (n === 1) { ctx.beginPath(); ctx.arc(p[0][0], p[0][1], s.w / 2, 0, 7); ctx.fill(); ctx.restore(); return; }
  if (s.k === "m") { ctx.lineWidth = s.w; ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < n - 1; i++) { const mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2; ctx.quadraticCurveTo(p[i][0], p[i][1], mx, my); } ctx.lineTo(p[n - 1][0], p[n - 1][1]); ctx.stroke(); }
  else { // pressure-sensitive pen: segment by segment
    for (let i = 1; i < n; i++) { const a = p[i - 1], b = p[i]; ctx.lineWidth = s.w * (0.55 + 0.9 * ((a[2] + b[2]) / 2)); ctx.beginPath();
      const m0 = i > 1 ? [(p[i - 2][0] + a[0]) / 2, (p[i - 2][1] + a[1]) / 2] : [a[0], a[1]]; const m1 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      ctx.moveTo(m0[0], m0[1]); ctx.quadraticCurveTo(a[0], a[1], m1[0], m1[1]); if (i === n - 1) ctx.lineTo(b[0], b[1]); ctx.stroke(); } }
  ctx.restore();
}
function redraw() { ctx.clearRect(0, 0, cv.width, cv.height); strokes.forEach(s => drawStroke(s)); }
function pt(e) { const r = cv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * IW * 10) / 10, Math.round((e.clientY - r.top) / r.height * IH * 10) / 10]; }
function eraseAt(x, y) { const rad = 14; const before = strokes.length;
  strokes = strokes.filter(s => !s.p.some(q => (q[0] - x) ** 2 + (q[1] - y) ** 2 < rad * rad)); if (strokes.length !== before) { store.ink[strokeKey()] = strokes; redraw(); return true; } return false; }
let tapStart = null;
cv.addEventListener("pointerdown", e => {
  if (!document.body.classList.contains("drawing")) return;
  if (e.pointerType === "touch" && pref.pencilOnly === "1") { tapStart = { x: e.clientX, y: e.clientY, t: Date.now() }; return; }
  e.preventDefault(); cv.setPointerCapture(e.pointerId); drawing = true;
  const [x, y] = pt(e), pr = e.pointerType === "pen" ? (e.pressure || .5) : .5;
  if (tool === "eraser") { eraseAt(x, y); curStroke = null; return; }
  curStroke = { k: tool === "marker" ? "m" : "p", c: color, w: WID[size][tool === "marker" ? 1 : 0], p: [[x, y, pr]] };
  strokes.push(curStroke); drawStroke(curStroke);
});
cv.addEventListener("pointermove", e => {
  if (!drawing) return;
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; const list = evs.length ? evs : [e];
  for (const ev of list) { const [x, y] = pt(ev), pr = ev.pointerType === "pen" ? (ev.pressure || .5) : .5;
    if (tool === "eraser") { eraseAt(x, y); continue; }
    if (!curStroke) continue; const l = curStroke.p[curStroke.p.length - 1]; if ((l[0] - x) ** 2 + (l[1] - y) ** 2 < 1.2) continue;
    curStroke.p.push([x, y, Math.round(pr * 100) / 100]);
    if (curStroke.k === "m") { redraw(); } else { const n = curStroke.p.length; const tmp = { k: "p", c: curStroke.c, w: curStroke.w, p: curStroke.p.slice(Math.max(0, n - 4)) }; drawStroke(tmp); } }
});
function endStroke(e) {
  if (tapStart && e.pointerType === "touch") { // finger tap while Pencil-only: pass the tap through to the field underneath
    const dx = e.clientX - tapStart.x, dy = e.clientY - tapStart.y; if (dx * dx + dy * dy < 100 && Date.now() - tapStart.t < 500) passThrough(e.clientX, e.clientY); tapStart = null; return; }
  if (!drawing) return; drawing = false;
  if (tool !== "eraser" && curStroke) { if (curStroke.k === "m") redraw(); } inkSave(); curStroke = null; syncBar();
}
cv.addEventListener("pointerup", endStroke); cv.addEventListener("pointercancel", endStroke);
function passThrough(x, y) {
  const els = document.elementsFromPoint(x, y).filter(el => el !== cv);
  for (const el of els) { if (el.classList && (el.classList.contains("f") || el.classList.contains("chk") || el.classList.contains("hcell") || el.classList.contains("mcell"))) {
    document.body.classList.remove("drawing"); setDrawBtn(); if (el.classList.contains("f")) el.focus(); else el.click(); return; }
    if (el.tagName === "A") { location.hash = el.getAttribute("href"); return; } }
}

/* ------------------------------------------------------------ toolbar */
const bar = $("#bar");
const IC = {
  pencil: '<svg viewBox="0 0 24 24"><path d="M4 20l1-4L16.5 4.5a2 2 0 013 3L8 19l-4 1z"/><path d="M14 7l3 3"/></svg>',
  type: '<svg viewBox="0 0 24 24"><path d="M5 6V4h14v2M12 4v16M9 20h6"/></svg>',
  marker: '<svg viewBox="0 0 24 24"><path d="M9 3l6 6-7 9H4v-4l5-11z" /><path d="M4 21h16"/></svg>',
  eraser: '<svg viewBox="0 0 24 24"><path d="M8 20h11M4.5 14.5l8-8a2 2 0 012.8 0l3.2 3.2a2 2 0 010 2.8L11 19H8l-3.5-3.5a1 1 0 010-1z"/></svg>',
  undo: '<svg viewBox="0 0 24 24"><path d="M9 7L4 12l5 5"/><path d="M4 12h10a6 6 0 010 12" transform="translate(0 -4)"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  save: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  sliders: '<svg viewBox="0 0 24 24"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M6 14l6-6 6 6"/></svg>',
  left: '<svg viewBox="0 0 24 24"><path d="M14 6l-6 6 6 6"/></svg>',
  right: '<svg viewBox="0 0 24 24"><path d="M10 6l6 6-6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M6 10l6 6 6-6"/></svg>',
  wallet: '<svg viewBox="0 0 24 24"><path d="M4 8a2 2 0 012-2h11v3"/><rect x="4" y="8" width="16" height="11" rx="2"/><path d="M16 13.5h2"/></svg>',
  check: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M8.5 12.2l2.4 2.4 4.6-5"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M12 19s-7-4.4-7-9.5A3.9 3.9 0 0112 7.6a3.9 3.9 0 017 1.9C19 14.6 12 19 12 19z"/></svg>',
  refresh: '<svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 01-12 4.9M5 12a7 7 0 0112-4.9"/><path d="M17 4v3.5h-3.5M7 20v-3.5h3.5"/></svg>',
  receipt: '<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/></svg>',
  flag: '<svg viewBox="0 0 24 24"><path d="M6 21V4M6 5h11l-2 4 2 4H6"/></svg>',
  coins: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="7" rx="6" ry="3"/><path d="M6 7v5c0 1.7 2.7 3 6 3s6-1.3 6-3V7M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>',
  spark: '<svg viewBox="0 0 24 24"><path d="M12 4l1.8 4.7L18.5 10l-4.7 1.8L12 16.5l-1.8-4.7L5.5 10l4.7-1.3z"/><path d="M18 16v4M16 18h4"/></svg>',
  bag: '<svg viewBox="0 0 24 24"><path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 016 0"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M5 5.5A1.5 1.5 0 016.5 4H19v15H6.5A1.5 1.5 0 005 20.5z"/><path d="M5 20.5V5.5M9 8h6"/></svg>',
  grid: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/></svg>',
  home: '<svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7M6 10v10h12V10"/></svg>',
  cal: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',
  week: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 10v10M15 10v10"/></svg>',
  day: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/></svg>',
  pic: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M4 18l5-5 4 4 3-3 4 4"/></svg>',
  cup: '<svg viewBox="0 0 24 24"><path d="M5 10h11v4a5 5 0 01-5 5H10a5 5 0 01-5-5z"/><path d="M16 11h1.5a2.5 2.5 0 010 5H16M8 3.5v2M11 3.5v2"/></svg>',
  bowl: '<svg viewBox="0 0 24 24"><path d="M3.5 11h17a8.5 8.5 0 01-17 0z"/><path d="M8 20h8M9 8c0-1.5 1.2-1.5 1.2-3M13 8c0-1.5 1.2-1.5 1.2-3"/></svg>',
  utensils: '<svg viewBox="0 0 24 24"><path d="M7 3v7a2 2 0 004 0V3M9 10v11M17 21V3c-2.2 1.5-3 4-3 7 0 1.7 1.3 3 3 3"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 3l2.4 5.6 6 .6-4.5 4 1.4 6-5.3-3.2L6.7 19.2l1.4-6-4.5-4 6-.6z"/></svg>',
  menu: '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21M8.5 21h7"/></svg>'
};
const picBtn = () => cur === P_VISION ? `<button class="tb" id="bPic" aria-label="Add picture">${IC.pic}<span>Picture</span></button><input type="file" id="fPic" accept="image/*" multiple hidden>` : "";
/* Side-menu shortcuts (App mode, screens >= 900px). pref.rail = {order, hide}; unset = the four defaults. */
const RAIL_IDS = ["nutr", "budget", "habit", "goals", "well", "mdash", "bills", "reset", "sched", "grat", "shop", "vision"];
const RAIL_HIDE0 = ["well", "mdash", "bills", "reset", "sched", "grat", "shop", "vision"];
function railDef(id) { const m = ctxMonth; return ({
  nutr: ["Meal Planner", 137 + m, IC.utensils, cur >= 136 && cur <= 148], budget: ["My Budget", 73 + m, IC.wallet, cur >= 72 && cur <= 84],
  habit: ["Habits & Mood", 103 + m, IC.check, cur >= 102 && cur <= 114], goals: ["Goals", P_GOALS, IC.flag, cur >= 115 && cur <= 119],
  well: ["Wellness", 89 + m, IC.heart, cur >= 88 && cur <= 100], mdash: ["Money Dashboard", P_DASH, IC.coins, cur === P_DASH],
  bills: ["Bills & Subscriptions", P_BILLS, IC.receipt, cur === P_BILLS], reset: ["Monthly Reset", 123 + m, IC.refresh, cur >= 122 && cur <= 134],
  sched: ["Schedule", P_SCHED, IC.clock, cur === P_SCHED], grat: ["Gratitude List", P_GRAT, IC.spark, cur === P_GRAT],
  shop: ["My Wishlist & Shopping List", P_SHOP, IC.bag, cur === P_SHOP], vision: ["Vision Board", P_VISION, IC.pic, cur === P_VISION] })[id]; }
function railCfg() {
  let c = pref.rail; if (typeof c === "string") { try { c = JSON.parse(c); } catch (e) { c = null; } } if (!c || typeof c !== "object") c = null;
  const order = (c && Array.isArray(c.order) ? c.order : []).filter((x, i, l) => RAIL_IDS.includes(x) && l.indexOf(x) === i); RAIL_IDS.forEach(x => { if (!order.includes(x)) order.push(x); });
  return { order, hide: c ? (Array.isArray(c.hide) ? c.hide : []).filter(x => RAIL_IDS.includes(x)) : RAIL_HIDE0.slice() };
}
function railAct(a) {
  const [act, id] = a.split(":"), c = railCfg();
  if (act === "reset") setPref("rail", null);
  else { if (act === "show") { const j = c.hide.indexOf(id); if (j >= 0) c.hide.splice(j, 1); else c.hide.push(id); }
    else { const i = c.order.indexOf(id), j = act === "up" ? i - 1 : i + 1; if (i >= 0 && j >= 0 && j < c.order.length) { c.order[i] = c.order[j]; c.order[j] = id; } }
    setPref("rail", c); }
  railUI(); syncBar();
}
function railUI() {
  const box = $("#sRailBox"); if (!box) return; const c = railCfg();
  box.innerHTML = `<div class="rlist">${c.order.map((id, i) => { const [l, , ic] = railDef(id), off = c.hide.includes(id);
    return `<div class="rrow${off ? " off" : ""}"><button type="button" class="rtog" data-rs="show:${id}" aria-pressed="${!off}">${ic}<span>${esc(tx(l))}</span><em>${esc(tx(off ? "Hidden" : "Shown"))}</em></button><div class="dmvs"><button type="button" class="dmv" data-rs="up:${id}" aria-label="${esc(tx("Move up"))}"${i === 0 ? " disabled" : ""}>${IC.up}</button><button type="button" class="dmv" data-rs="down:${id}" aria-label="${esc(tx("Move down"))}"${i === c.order.length - 1 ? " disabled" : ""}>${IC.down}</button></div></div>`; }).join("")}</div>
    <div class="row"><button type="button" class="tb" data-rs="reset">${esc(tx("Reset to default"))}</button></div>`;
  box.querySelectorAll("[data-rs]").forEach(b => b.onclick = () => railAct(b.dataset.rs));
}
function barHTML() {
  if (phone) { const on = p => cur === p; const tab = (href, ic, lab, act) => `<a class="ntab${act ? " on" : ""}" href="#/${href}"${act ? ' aria-current="page"' : ""}>${ic}<span>${lab}</span></a>`;
    const inMonth = cur >= 5 && cur <= 16;
    return `<nav class="tabs" aria-label="Main">${tab(P_TODAY, IC.home, "Home", cur === P_TODAY)}${tab(P_DAILY, IC.day, "Day", cur === P_DAILY)}${tab(5 + ctxMonth, IC.cal, "Month", inMonth)}${tab(P_HOME, IC.grid, "All Pages", cur === P_HOME)}<button class="ntab" id="bBackup" aria-label="Settings">${IC.gear}<span>Settings</span></button></nav>
    <nav class="railnav" aria-label="Shortcuts"><div class="railcap"><span>Shortcuts</span><button type="button" id="bRailEdit" aria-label="Edit shortcuts" title="Edit shortcuts">${IC.sliders}</button></div>${(c => c.order.filter(id => !c.hide.includes(id)).map(id => { const [l, h, ic, a] = railDef(id); return tab(h, ic, l, a); }).join(""))(railCfg())}</nav>
    <div class="railx"><button class="ntab" id="bPlanner" aria-label="Switch to planner mode">${IC.book}<span>Planner mode</span></button></div>
    <div class="fabs"><button class="tb fab" id="bStk" aria-pressed="false" aria-label="Open stickers" title="Stickers" data-tip="Stickers">${IC.star}<span>Stickers</span></button>${micBtn(true).replace('class="tb"', 'class="tb fab" title="Dictate" data-tip="Dictate"')}${picBtn().replace('class="tb"', 'class="tb fab" title="Add picture" data-tip="Add picture"')}</div>`; }
  return `<div class="grp"><button class="tb" id="bDraw" aria-pressed="false" aria-label="Draw with Apple Pencil">${IC.pencil}<span id="bDrawL">Write</span></button><button class="tb" id="bStk" aria-pressed="false" aria-label="Open stickers">${IC.star}<span>Stickers</span></button>${micBtn(true)}</div>
    <div class="grp" id="tools"><div class="sep"></div>
      <button class="tb" data-tool="pen" aria-pressed="${tool === "pen"}" aria-label="Pen">${IC.pencil.replace('<path d="M14 7l3 3"/>', "")}</button>
      <button class="tb" data-tool="marker" aria-pressed="${tool === "marker"}" aria-label="Highlighter">${IC.marker}</button>
      <button class="tb" data-tool="eraser" aria-pressed="${tool === "eraser"}" aria-label="Eraser">${IC.eraser}</button>
      <div class="sep"></div>
      ${INK_COLORS.map(c => `<button class="sw" data-c="${c}" style="background:${c}" aria-pressed="${c === color}" aria-label="Colour ${c}"></button>`).join("")}
      <div class="sep"></div>
      ${[1, 2, 3].map(n => `<button class="wd" data-w="${n}" aria-pressed="${n === size}" aria-label="Line size ${n}"><i style="width:${4 + n * 3}px;height:${4 + n * 3}px"></i></button>`).join("")}
      <div class="sep"></div>
      <button class="tb" id="bUndo" aria-label="Undo last stroke">${IC.undo}</button>
      <button class="tb" id="bClear" aria-label="Clear drawing on this page">${IC.trash}</button></div>
    <span class="sp"></span>${picBtn()}<button class="tb" id="bApp" aria-label="Switch to app mode">${IC.grid}<span>App mode</span></button><button class="tb" id="bBackup" aria-label="Settings">${IC.gear}<span>Settings</span></button>`;
}
function micBtn(label) { return dictAvailable() ? `<button class="tb" id="bMic" aria-pressed="false" aria-label="Dictate: speak to type into the selected note box">${IC.mic}${label ? "<span>Dictate</span>" : ""}</button>` : ""; }

/* ------------------------------------------------------------ dictation (speak to type)
   Web / Safari: the browser's speech recognition. Native app: @capacitor-community/speech-recognition.
   Text is typed into the note box you last tapped, at the cursor. */
const NAT_SR = (() => { try { const C = window.Capacitor; return C && C.isNativePlatform && C.isNativePlatform() ? C.registerPlugin("SpeechRecognition") : null; } catch (e) { return null; } })();
const WEB_SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
function dictAvailable() { return !!(NAT_SR || WEB_SR); }
const isTextBox = el => !!el && el.isConnected && !el.closest("#sheet") && (el.tagName === "TEXTAREA" || (el.tagName === "INPUT" && /^(text|search)?$/.test(el.type || "text")));
let dictField = null, dict = null;
document.addEventListener("focusin", e => { if (isTextBox(e.target)) { if (dict && dict.el !== e.target) stopDictation(); dictField = e.target; } });
const DICT_LANGS = [["", "Automatic (same as app language)"], ["en-US", "English (US)"], ["en-GB", "English (UK)"], ["de-DE", "Deutsch"], ["es-ES", "Español (España)"], ["es-MX", "Español (México)"], ["fr-FR", "Français"], ["it-IT", "Italiano"], ["pt-BR", "Português (Brasil)"], ["pt-PT", "Português (Portugal)"], ["nl-NL", "Nederlands"], ["sv-SE", "Svenska"], ["da-DK", "Dansk"], ["pl-PL", "Polski"], ["tr-TR", "Türkçe"], ["ru-RU", "Русский"], ["ja-JP", "日本語"], ["ko-KR", "한국어"], ["zh-CN", "中文（简体）"], ["ar-SA", "العربية"]];
function dictLang() { return pref.dictLang || LOC; }
function dictFormat(pre, post, said) {   // join spoken words to the text already there
  said = said.replace(/\s+/g, " ").trim(); if (!said) return "";
  if (!pre || /[.!?]\s*$/.test(pre) || /\n\s*$/.test(pre)) said = said.charAt(0).toLocaleUpperCase() + said.slice(1);
  return (pre && !/\s$/.test(pre) ? " " : "") + said + (post && !/^\s/.test(post) && !/^[.,!?;:]/.test(post) ? " " : "");
}
function dictWrite(text) {
  if (!dict) return; const el = dict.el, ins = dictFormat(dict.pre, dict.post, text);
  const v = dict.pre + ins + dict.post; if (el.value === v) return;
  el.value = v; const c = dict.pre.length + ins.length - (dict.post && ins.endsWith(" ") ? 1 : 0);
  try { el.setSelectionRange(c, c); } catch (e) {}
  el.dispatchEvent(new Event("input", { bubbles: true }));   // saves it, like typing
}
function dictUI(on) { const b = $("#bMic"); if (b) { b.setAttribute("aria-pressed", on); b.classList.toggle("listening", on); const l = b.querySelector("span"); if (l) l.textContent = tx(on ? "Listening…" : "Dictate"); } document.body.classList.toggle("dictating", on); }
function dictEnd() { if (!dict) return; const d = dict; dict = null; dictUI(false); try { if (d.rec) d.rec.onend = d.rec.onerror = d.rec.onresult = null; } catch (e) {} if (NAT_SR) NAT_SR.removeAllListeners().catch(() => {}); }
function stopDictation() { if (!dict) return; const d = dict; if (NAT_SR) NAT_SR.stop().catch(() => {}); else try { d.rec.stop(); } catch (e) {} dictEnd(); }
async function toggleDictation() {
  if (dict) return stopDictation();
  const el = isTextBox(document.activeElement) ? document.activeElement : (isTextBox(dictField) ? dictField : null);
  if (!el) { toast("Tap a note box first, then press the microphone"); return; }
  const a = el.selectionStart == null ? el.value.length : el.selectionStart, b = el.selectionEnd == null ? a : el.selectionEnd;
  dict = { el, pre: el.value.slice(0, a), post: el.value.slice(b) }; dictUI(true);
  try {
    if (NAT_SR) {
      const perm = await NAT_SR.requestPermissions(); if (perm.speechRecognition !== "granted") throw { name: "not-allowed" };
      await NAT_SR.removeAllListeners();
      await NAT_SR.addListener("partialResults", r => dictWrite((r.matches && r.matches[0]) || ""));
      await NAT_SR.addListener("listeningState", r => { if (r.status === "stopped") dictEnd(); });
      await NAT_SR.start({ language: dictLang(), maxResults: 1, partialResults: true, popup: false });
    } else {
      const rec = new WEB_SR(); rec.lang = dictLang(); rec.continuous = true; rec.interimResults = true; dict.rec = rec;
      rec.onresult = ev => { let t = ""; for (let i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript + " "; dictWrite(t); };
      rec.onerror = ev => { dictEnd(); if (ev.error === "not-allowed" || ev.error === "service-not-allowed") toast("Microphone is off. Allow it in your browser or Settings, then try again"); else if (ev.error !== "no-speech" && ev.error !== "aborted") toast("Couldn't hear that. Please try again"); };
      rec.onend = () => dictEnd();
      rec.start();
    }
  } catch (e) { dictEnd(); toast(e && (e.name === "not-allowed" || /denied|permission/i.test(String(e.message || e))) ? "Microphone is off. Allow it in Settings, then try again" : "Voice typing isn't available here"); }
}
window.addEventListener("hashchange", () => { if (dict) stopDictation(); });

function syncBar() {
  bar.innerHTML = barHTML(); trDom(bar); bindBar();
  if (!phone) { const hasInk = cur !== 0; $("#bDraw").disabled = !hasInk; $("#tools").style.display = document.body.classList.contains("drawing") ? "flex" : "none"; }
  fit();
}
function setDrawBtn() { const b = $("#bDraw"); if (!b) return; const on = document.body.classList.contains("drawing"); b.setAttribute("aria-pressed", on); $("#bDrawL").textContent = tx(on ? "Done drawing" : "Draw"); $("#tools").style.display = on ? "flex" : "none"; fit(); }
function bindBar() {
  const d = $("#bDraw"); if (d) { $("#bDrawL").textContent = tx("Draw"); d.onclick = () => { document.body.classList.toggle("drawing"); if (document.body.classList.contains("drawing")) { $("#tray").hidden = true; const b = $("#bStk"); if (b) b.setAttribute("aria-pressed", false); } setDrawBtn(); }; }
  bar.querySelectorAll("[data-tool]").forEach(b => b.onclick = () => { tool = b.dataset.tool; bar.querySelectorAll("[data-tool]").forEach(x => x.setAttribute("aria-pressed", x === b)); });
  bar.querySelectorAll("[data-c]").forEach(b => b.onclick = () => { color = b.dataset.c; if (tool === "eraser") { tool = "pen"; bar.querySelectorAll("[data-tool]").forEach(x => x.setAttribute("aria-pressed", x.dataset.tool === "pen")); } bar.querySelectorAll("[data-c]").forEach(x => x.setAttribute("aria-pressed", x === b)); });
  bar.querySelectorAll("[data-w]").forEach(b => b.onclick = () => { size = +b.dataset.w; bar.querySelectorAll("[data-w]").forEach(x => x.setAttribute("aria-pressed", x === b)); });
  const u = $("#bUndo"); if (u) u.onclick = () => { if (strokes.length) { strokes.pop(); inkSave(); redraw(); } };
  const c = $("#bClear"); if (c) c.onclick = () => { if (!strokes.length) return; if (c.dataset.sure) { strokes = []; inkSave(); redraw(); delete c.dataset.sure; c.classList.remove("on"); toast("Drawing on this page cleared"); } else { c.dataset.sure = 1; c.classList.add("on"); toast("Tap the bin again to clear this page's drawing"); setTimeout(() => { delete c.dataset.sure; c.classList.remove("on"); }, 3000); } };
  const sb = $("#bStk"); if (sb) { sb.disabled = cur === 0; sb.setAttribute("aria-pressed", trayOpen()); sb.onclick = () => openTray(!trayOpen()); }
  const pb = $("#bPic"); if (pb) { pb.onclick = () => $("#fPic").click(); $("#fPic").onchange = e => addPictures(e.target.files); }
  const mb = $("#bMic"); if (mb) { mb.onpointerdown = e => e.preventDefault(); mb.onmousedown = e => e.preventDefault(); mb.onclick = toggleDictation; }
  const bk = $("#bBackup"); if (bk) bk.onclick = () => openSheet();
  const re = $("#bRailEdit"); if (re) re.onclick = () => openSheet("nav");
  const pm = $("#bPlanner"); if (pm) pm.onclick = () => { setPref("layout", "planner"); render(); };
  const am = $("#bApp"); if (am) am.onclick = () => { setPref("layout", "stacked"); render(); };
}

/* ------------------------------------------------------------ backup / settings sheet */
let toastT = 0;
function toast(msg) { const t = $("#toast"); t.textContent = tx(msg); t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 2600); }
const BK_EXTRA = ["myp27.rewards", "myp27.bg", "myp27.bgimg"];
function exportJSON() { const extra = {}; try { BK_EXTRA.forEach(k => { const v = localStorage.getItem(k); if (v) extra[k] = v; }); } catch (e) {}
  const prefs = Object.assign({}, pref); delete prefs.layout;
  return JSON.stringify({ app: "my-yearly-planner-2027", v: 2, saved: new Date().toISOString(), f: store.f, ink: store.ink, imgs: store.imgs || {}, stk: store.stk || {}, pstk: store.pstk || {}, prefs, extra }); }
/* ------------------------------------------------------------ reward moments: raining gold flakes + a chime */
const REW_KEY = "myp27.rewards", rewDone = (() => { try { return JSON.parse(localStorage.getItem(REW_KEY) || "{}") || {}; } catch (e) { return {}; } })();
function rewSeen(k) { if (rewDone[k]) return true; rewDone[k] = 1; try { localStorage.setItem(REW_KEY, JSON.stringify(rewDone)); } catch (e) {} if (syncHook) syncHook(); return false; }
const rewOn = () => pref.rewards !== "off", rewSoundOn = () => pref.rsound !== "off";
let rewT = 0, rewBusy = false, actx = null;
function rewardSoon(id) { if (!rewOn()) return; clearTimeout(rewT); rewT = setTimeout(() => rewardCheck(id), /^b\d+\.sav/.test(id) ? 1600 : 450); }
function rewardCheck(id) {
  const all = (n, tk, ck) => { let t = 0, d = 0; for (let i = 0; i < n; i++) { const a = getF(tk(i)).trim(), c = getF(ck(i)); if (a || c) { t++; if (c) d++; } } return t >= 2 && d === t; };
  let x;
  if ((x = /^m(\d+)\.goal\.c/.exec(id))) { const k = +x[1]; if (all(4, i => `m${k}.goal.t${i}`, i => `m${k}.goal.c${i}`) && !rewSeen("mg" + k)) celebrate(tf("{m} goals complete!", { m: MONTHS[k] }), ""); }
  else if ((x = /^w(\d+)\.goal\.c/.exec(id))) { const k = +x[1]; if (all(5, i => `w${k}.goal.t${i}`, i => `w${k}.goal.c${i}`) && !rewSeen("wg" + k)) celebrate(tx("Weekly goals complete!"), ""); }
  else if ((x = /^d(\d{8})\.todo\.c/.exec(id))) { const k = x[1]; if (all(13, i => `d${k}.todo.t${i}`, i => `d${k}.todo.c${i}`) && !rewSeen("td" + k)) celebrate(tx("To-dos all done!"), ""); }
  else if ((x = /^bl\d+\.p(\d+)$/.exec(id))) { const k = +x[1]; let named = 0; for (let r = 0; r < 16; r++) if (getF(`bl${r}.n`).trim() && getF(`bl${r}.f`) !== "y") named++;
    if (named && !billsDue(k).length && !rewSeen("bl" + k)) celebrate(tf("All bills paid for {m}!", { m: MONTHS[k] }), "", "money"); }
  else if ((x = /^h(\d+)\.hc(\d+)\.(\d+)$/.exec(id))) { const m = +x[1], r = +x[2], d = +x[3], on = (dd) => dd >= 0 && dd < daysIn(m) && !!getF(`h${m}.hc${r}.${dd}`);
    let a = d, b = d; while (on(a - 1)) a--; while (on(b + 1)) b++; const run = b - a + 1, ms = [7, 14, 21, 28].filter(v => run >= v && !rewSeen(`st${m}.${r}.${v}`));
    if (ms.length) celebrate(tf("{n}-day streak!", { n: ms[ms.length - 1] }), tf("{h}: {n} days in a row.", { h: getF(`h${m}.hn${r}`).trim() || tx("Habit"), n: run }), "streak"); }
  else if ((x = /^b(\d+)\.sav/.exec(id))) { const k = +x[1], t = budgetTotals("b" + k); if (t.savp > 0 && t.sava >= t.savp && !rewSeen("sv" + k)) celebrate(tx("Savings goal reached!"), tf("You've saved {a} of the {b} you planned for {m}.", { a: fmtNum(t.sava), b: fmtNum(t.savp), m: MONTHS[k] }), "money"); }
}
function unlockAudio() { try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; actx = actx || new AC(); if (actx.state === "suspended") actx.resume(); } catch (e) {} }
["pointerdown", "keydown", "touchend"].forEach(ev => document.addEventListener(ev, unlockAudio, { capture: true, passive: true }));
function goldChime() {
  try { unlockAudio(); if (!actx || actx.state !== "running") return; const t0 = actx.currentTime + 0.03, out = actx.createGain(); out.gain.value = 0.2; out.connect(actx.destination);
    const bell = (f, t, len, vol) => [[1, 1], [2.76, .35], [5.4, .12]].forEach(([r, v]) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = "sine"; o.frequency.value = f * r;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len / r ** 0.5); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.1); });
    [659.25, 830.61, 987.77, 1318.51].forEach((f, i) => bell(f, t0 + i * 0.11, 1.9, 0.5));
    bell(1975.53, t0 + 0.5, 1.6, 0.22); bell(2637.02, t0 + 0.62, 1.4, 0.14);
    for (let i = 0; i < 9; i++) bell([2093, 2349, 2637, 3136, 3520][i % 5], t0 + 0.7 + i * 0.13 + Math.random() * 0.05, 0.45, 0.05);
  } catch (e) {}
}
function goldRain(cv, ms) {
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.width = Math.round(innerWidth * dpr), H = cv.height = Math.round(innerHeight * dpr), g = cv.getContext("2d");
  const cols = ["#fff2b8", "#f7d774", "#e9b949", "#d4a017", "#f3c65a", "#c9972b"], N = Math.round(Math.min(170, Math.max(70, innerWidth / 5)));
  const mk = init => ({ x: Math.random() * W, y: init ? -Math.random() * H * 0.7 - 10 : -20 * dpr, w: (4 + Math.random() * 7) * dpr, h: (6 + Math.random() * 9) * dpr, vy: (2.4 + Math.random() * 3.4) * dpr, vx: (Math.random() - 0.5) * dpr, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.24, ph: Math.random() * 6.28, sw: (0.4 + Math.random() * 1.1) * dpr, c: cols[Math.floor(Math.random() * cols.length)] });
  let P = Array.from({ length: N }, () => mk(true)); const t0 = performance.now();
  return new Promise(done => { const step = now => { const spawning = now - t0 < ms; g.clearRect(0, 0, W, H);
    P = P.filter(q => { q.ph += 0.05; q.rot += q.vr; q.y += q.vy; q.x += q.vx + Math.sin(q.ph) * q.sw; if (q.y > H + 24 * dpr) { if (!spawning) return false; Object.assign(q, mk(false)); }
      const fl = Math.cos(q.rot); g.save(); g.translate(q.x, q.y); g.rotate(q.rot * 0.4); g.scale(1, fl); g.fillStyle = Math.abs(fl) < 0.22 ? "#fffbe0" : q.c; g.globalAlpha = 0.95; g.fillRect(-q.w / 2, -q.h / 2, q.w, q.h); g.restore(); return true; });
    if (P.length) requestAnimationFrame(step); else { g.clearRect(0, 0, W, H); done(); } }; requestAnimationFrame(step); });
}
const REW_MSG = {
  general: ["You did well today.", "One step closer to your future.", "Look at you go!", "Proud of you. Keep going.", "Small steps add up to big things.", "You showed up, and it shows.", "Future you is smiling right now.", "You're building something good.", "Every tick counts."],
  money: ["Money well spent.", "Future you says thank you.", "Smart choices, one at a time.", "Your money has a plan, and so do you.", "Look at you taking care of your future."],
  streak: ["Consistency is your superpower.", "Showing up every day is how it's done.", "Habits build the person you're becoming.", "One day at a time, and look how far you've come."],
  btn: ["Thank you", "Yay!", "Onwards!", "Love it!"]
};
function rewPick(kind) { const k = "~" + kind, list = REW_MSG[kind], n = (+rewDone[k] || 0); rewDone[k] = n + 1; try { localStorage.setItem(REW_KEY, JSON.stringify(rewDone)); } catch (e) {} if (syncHook) syncHook(); return list[n % list.length]; }
function celebrate(title, detail, kind) {
  if (rewBusy) return; rewBusy = true;
  const aff = rewPick(kind || "general"), btn = rewPick("btn");
  const ov = document.createElement("div"); ov.className = "rew"; ov.setAttribute("role", "status"); ov.setAttribute("aria-live", "polite");
  ov.innerHTML = `<canvas class="rew-cv" aria-hidden="true"></canvas><div class="rew-card"><div class="rew-star">${IC.spark}</div><h2>${esc(title)}</h2>${detail ? `<p class="rew-det">${esc(detail)}</p>` : ""}<p class="rew-aff">${esc(tx(aff))}</p><button type="button">${esc(tx(btn))}</button></div>`;
  document.body.appendChild(ov); let gone = false;
  const close = () => { if (gone) return; gone = true; ov.classList.add("out"); setTimeout(() => { ov.remove(); rewBusy = false; }, 300); };
  ov.querySelector("button").addEventListener("click", close); setTimeout(close, 7000);
  if (rewSoundOn()) goldChime();
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) ov.querySelector("canvas").remove(); else goldRain(ov.querySelector("canvas"), 3200).then(() => { if (!gone) ov.querySelector("canvas").remove(); });
}

/* ------------------------------------------------------------ backgrounds: all pages, or one page */
const BG_KEY = "myp27.bg", BGI_KEY = "myp27.bgimg";
let bgData = (() => { try { const o = JSON.parse(localStorage.getItem(BG_KEY) || "null"); return { all: (o && o.all) || null, pages: (o && o.pages) || {} }; } catch (e) { return { all: null, pages: {} }; } })();
let bgImgs = (() => { try { return JSON.parse(localStorage.getItem(BGI_KEY) || "{}") || {}; } catch (e) { return {}; } })();
function bgSave() { try { localStorage.setItem(BG_KEY, JSON.stringify(bgData)); localStorage.setItem(BGI_KEY, JSON.stringify(bgImgs)); if (syncHook) syncHook(); return true; } catch (e) { toast("Not enough space to save that"); return false; } }
const bgLayer = (() => { const d = document.createElement("div"); d.id = "bglayer"; d.setAttribute("aria-hidden", "true"); document.body.insertBefore(d, document.body.firstChild); return d; })();
const BG_COLORS = [["Blush", "#FDE8EF"], ["Rose", "#F9D5E0"], ["Peach", "#FFE5D6"], ["Butter", "#FFF4CC"], ["Mint", "#DDF3E6"], ["Sage", "#E4EDD9"], ["Sky", "#DCEBFA"], ["Lilac", "#E9DEF8"], ["Cream", "#FBF6EC"], ["Cloud", "#F1F1F5"], ["White", "#FFFFFF"]];
const BG_GRADS = [["Sunrise", "#FFE3D8", "#FBC8DC"], ["Dreamy", "#E9DEF8", "#CFE8FB"], ["Fresh", "#DDF3E6", "#FFF4CC"], ["Candy", "#FDD6E7", "#E6DAFB"]];
const BG_PATS = [["none", "None"], ["dots", "Dots"], ["grid", "Grid"], ["lines", "Lines"], ["hearts", "Hearts"], ["stars", "Stars"]];
const bgSvg = x => `url("data:image/svg+xml,${encodeURIComponent(x)}")`;
const BG_PAT_CSS = {
  dots: [["radial-gradient(rgba(110,60,85,.2) 1.5px,transparent 1.8px)", "22px 22px"]],
  grid: [["linear-gradient(rgba(110,60,85,.12) 1px,transparent 1px)", "28px 28px"], ["linear-gradient(90deg,rgba(110,60,85,.12) 1px,transparent 1px)", "28px 28px"]],
  lines: [["repeating-linear-gradient(0deg,transparent 0 27px,rgba(110,60,85,.14) 27px 28px)", "auto"]],
  hearts: [[bgSvg("<svg xmlns='http://www.w3.org/2000/svg' width='46' height='46' viewBox='0 0 46 46'><path d='M23 31s-8.5-5.3-8.5-11a4.7 4.7 0 018.5-2.9 4.7 4.7 0 018.5 2.9C31.5 25.700 23 31 23 31z' fill='rgba(214,90,140,.17)'/></svg>"), "46px 46px"]],
  stars: [[bgSvg("<svg xmlns='http://www.w3.org/2000/svg' width='46' height='46' viewBox='0 0 46 46'><polygon points='23,12 25.800,19 33,19.500 27.400,24.200 29.300,31.500 23,27.500 16.700,31.500 18.600,24.200 13,19.500 20.200,19' fill='rgba(214,160,40,.22)'/></svg>"), "46px 46px"]]
};
const bgKey = () => cur === P_DAILY ? cur + "/" + curDay : String(cur);
const bgSpec = k => bgData.pages[k] || bgData.all || null;
function bgSoft(hex) { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ""); if (!m) return "#FFFFFF"; const n = parseInt(m[1], 16), c = [n >> 16, (n >> 8) & 255, n & 255], lum = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; if (lum >= 0.78) return "#" + m[1].toUpperCase(); const t = (0.78 - lum) / (1 - lum); return "#" + c.map(v => Math.round(v + (255 - v) * t).toString(16).padStart(2, "0")).join("").toUpperCase(); }
function bgStyle(sp) {
  if (sp.t === "photo") return bgImgs[sp.id] ? `background-color:#fff;background-image:linear-gradient(rgba(255,255,255,.3),rgba(255,255,255,.3)),url("${bgImgs[sp.id]}");background-size:cover,cover;background-position:center;background-repeat:no-repeat` : "";
  const L = [], S = []; (BG_PAT_CSS[sp.pat] || []).forEach(([i, z]) => { L.push(i); S.push(z); });
  if (sp.t === "grad") { L.push(`linear-gradient(160deg,${sp.a},${sp.b})`); S.push("auto"); }
  return `background-color:${sp.t === "grad" ? sp.a : (sp.c || "#FFFFFF")};` + (L.length ? `background-image:${L.join(",")};background-size:${S.join(",")};background-repeat:repeat` : "");
}
function applyBg() {
  const sp = (cur === 0 && !phone) ? null : bgSpec(bgKey()), css = sp ? bgStyle(sp) : "";
  document.body.classList.toggle("hasbg", !!css); bgLayer.style.cssText = css;
}
function bgPageName() { let n = ""; if (phone) { const h = flow.querySelector(".ph-title h1"), sp = flow.querySelector(".ph-title span"); n = h ? h.textContent + (sp ? " · " + sp.textContent : "") : ""; } else { const e = C && C.querySelector(".sn"); n = e ? e.textContent : ""; } return n || tx("This page"); }
function bgReadPhoto(file) { return new Promise((res, rej) => { const url = URL.createObjectURL(file), im = new Image(); im.onload = () => { const k = Math.min(1, 1400 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL("image/jpeg", 0.72)); }; im.onerror = () => { URL.revokeObjectURL(url); rej(new Error("img")); }; im.src = url; }); }
let bgScope = "all";
const bgEditing = () => bgScope === "page" ? (bgData.pages[bgKey()] || bgData.all || null) : bgData.all;
function bgSet(patch, quiet) {
  const sp = Object.assign({}, bgEditing() || { t: "color", c: "#FFFFFF", pat: "none" }, patch);
  if (bgScope === "page") bgData.pages[bgKey()] = sp; else bgData.all = sp;
  applyBg(); if (!quiet) { bgSave(); bgUI(); }
}
function bgUI() {
  const box = $("#sBg"); if (!box) return; const key = bgKey(), sp = bgEditing(), own = bgScope === "page" ? !!bgData.pages[key] : !!bgData.all, pat = (sp && sp.pat) || "none";
  const used = id => (bgData.all && bgData.all.id === id) || Object.values(bgData.pages).some(x => x && x.id === id);
  box.innerHTML = `<div class="seg" role="group" aria-label="Apply background to"><button class="tb" data-bs="all" aria-pressed="${bgScope === "all"}">All pages</button><button class="tb" data-bs="page" aria-pressed="${bgScope === "page"}">This page only</button></div>
    ${bgScope === "page" ? `<p class="bgnote">${esc(tx("This page:"))} <b>${esc(bgPageName())}</b>${own ? "" : " · " + esc(tx(bgData.all ? "using the all-pages background" : "no background yet"))}</p>` : ""}
    <h4 class="stgsub">${esc(tx("Colours & gradients"))}</h4><div class="bgsw" role="group" aria-label="Colours">${BG_COLORS.map(([n, c]) => `<button type="button" class="bgc" data-c="${c}" style="background:${c}" aria-label="${esc(tx(n))}" title="${esc(tx(n))}" aria-pressed="${!!(sp && sp.t === "color" && sp.c === c)}"></button>`).join("")}${BG_GRADS.map(([n, a, b]) => `<button type="button" class="bgc" data-g="${a}|${b}" style="background:linear-gradient(160deg,${a},${b})" aria-label="${esc(tx(n))}" title="${esc(tx(n))}" aria-pressed="${!!(sp && sp.t === "grad" && sp.a === a && sp.b === b)}"></button>`).join("")}<label class="bgc bgpick" title="${esc(tx("Custom colour"))}"><span class="sr-only">${esc(tx("Custom colour"))}</span><input type="color" id="sBgC" value="${sp && sp.t === "color" ? sp.c : "#fde8ef"}"></label></div>
    <p class="bgnote">${esc(tx("Darker colours are softened so your text stays easy to read."))}</p>
    <h4 class="stgsub">${esc(tx("Patterns"))}</h4><div class="seg" role="group" aria-label="Pattern">${BG_PATS.map(([v, l]) => `<button type="button" class="tb" data-p="${v}" aria-pressed="${pat === v}">${esc(tx(l))}</button>`).join("")}</div>
    <h4 class="stgsub">${esc(tx("My photos"))}</h4><div class="row"><label class="tb" style="cursor:pointer">${esc(tx("Choose a photo"))}<input id="sBgF" type="file" accept="image/*" hidden></label></div>
    <p class="bgnote">${esc(tx("Best photo: a soft, light JPEG or PNG, at least 1400 px on the long side. Use a portrait photo for your phone and a landscape one for your laptop. Big files are fine, they are shrunk on your device."))}</p>
    ${Object.keys(bgImgs).length ? `<div class="bgsw" role="group" aria-label="${esc(tx("Your photos"))}">${Object.keys(bgImgs).map(id => `<button type="button" class="bgc bgthumb" data-id="${id}" style="background-image:url('${bgImgs[id]}')" aria-label="${esc(tx("Your photos"))}" aria-pressed="${!!(sp && sp.t === "photo" && sp.id === id)}"></button>`).join("")}</div>` : ""}
    <h4 class="stgsub">${esc(tx("Manage"))}</h4><div class="row"><button type="button" class="tb" id="sBgOff"${own ? "" : " disabled"}>${esc(tx(bgScope === "page" ? "Use the all-pages background" : "Remove background"))}</button><button type="button" class="tb" id="sBgReset">${esc(tx("Remove all backgrounds"))}</button></div>`;
  trDom(box);
  box.querySelectorAll("[data-bs]").forEach(b => b.onclick = () => { bgScope = b.dataset.bs; bgUI(); });
  box.querySelectorAll("[data-c]").forEach(b => b.onclick = () => bgSet({ t: "color", c: b.dataset.c }));
  box.querySelectorAll("[data-g]").forEach(b => b.onclick = () => { const [a, c] = b.dataset.g.split("|"); bgSet({ t: "grad", a, b: c }); });
  box.querySelectorAll("[data-p]").forEach(b => b.onclick = () => bgSet({ pat: b.dataset.p }));
  box.querySelectorAll("[data-id]").forEach(b => b.onclick = () => bgSet({ t: "photo", id: b.dataset.id }));
  const pc = $("#sBgC"); pc.oninput = () => bgSet({ t: "color", c: bgSoft(pc.value) }, true); pc.onchange = () => { bgSet({ t: "color", c: bgSoft(pc.value) }); };
  $("#sBgF").onchange = async e => { const f = e.target.files[0]; if (!f) return;
    try { const ids = Object.keys(bgImgs); if (ids.length >= 6) { const old = ids.find(i => !used(i)); if (!old) { toast("Remove a photo background first"); return; } delete bgImgs[old]; }
      const url = await bgReadPhoto(f), id = "p" + Date.now(); bgImgs[id] = url; if (!bgSave()) { delete bgImgs[id]; return; } bgSet({ t: "photo", id }); } catch (err) { toast("Couldn't read that picture"); } };
  $("#sBgOff").onclick = () => { if (bgScope === "page") delete bgData.pages[key]; else bgData.all = null; bgSave(); applyBg(); bgUI(); };
  const rs = $("#sBgReset"); rs.onclick = () => { if (!rs.dataset.sure) { rs.dataset.sure = 1; rs.textContent = tx("Tap again to confirm"); setTimeout(() => { if (rs.isConnected) { delete rs.dataset.sure; rs.textContent = tx("Remove all backgrounds"); } }, 3000); return; }
    bgData = { all: null, pages: {} }; bgImgs = {}; bgSave(); applyBg(); bgUI(); };
}

/* ------------------------------------------------------------ settings: a short hub with five categories (phone: full screen, iPad/computer: two columns) */
Object.assign(IC, {
  gear: '<svg viewBox="0 0 24 24"><path d="M12.22 2h-.44a2 2 0 00-2 2v.18a2 2 0 01-1 1.73l-.43.25a2 2 0 01-2 0l-.15-.08a2 2 0 00-2.73.73l-.22.38a2 2 0 00.73 2.73l.15.1a2 2 0 011 1.72v.51a2 2 0 01-1 1.74l-.15.09a2 2 0 00-.73 2.73l.22.38a2 2 0 002.73.73l.15-.08a2 2 0 012 0l.43.25a2 2 0 011 1.73V20a2 2 0 002 2h.44a2 2 0 002-2v-.18a2 2 0 011-1.73l.43-.25a2 2 0 012 0l.15.08a2 2 0 002.73-.73l.22-.39a2 2 0 00-.73-2.73l-.15-.08a2 2 0 01-1-1.74v-.5a2 2 0 011-1.74l.15-.09a2 2 0 00.73-2.73l-.22-.38a2 2 0 00-2.73-.73l-.15.08a2 2 0 01-2 0l-.43-.25a2 2 0 01-1-1.73V4a2 2 0 00-2-2z"/><circle cx="12" cy="12" r="3"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2.2 2.2L15.5 10"/></svg>',
  palette: '<svg viewBox="0 0 24 24"><path d="M12 4a8 8 0 100 16c1.2 0 1.8-.8 1.8-1.6 0-1.4-1.2-1.4-1.2-2.6 0-1 .8-1.6 1.8-1.6H17a3 3 0 003-3C20 6.8 16.4 4 12 4z"/><circle cx="8" cy="11" r="1"/><circle cx="11" cy="7.8" r="1"/><circle cx="15.2" cy="8.6" r="1"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><rect x="7" y="3" width="10" height="18" rx="2.4"/><path d="M11 18h2"/></svg>',
  compass: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></svg>',
  life: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.2"/><path d="M6 6l3.8 3.8M14.2 14.2L18 18M18 6l-3.8 3.8M9.8 14.2L6 18"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'
});
const STG_CATS = [
  ["account", "Account & Backup", "Sync, backup and restore", IC.shield],
  ["appearance", "Appearance", "Colours, backgrounds and patterns", IC.palette],
  ["planner", "Planner Preferences", "Daily page, schedule and habits", IC.sliders],
  ["app", "App Preferences", "Language, mode and accessibility", IC.phone],
  ["nav", "Navigation & Shortcuts", "Organise your side menu", IC.compass]
];
const STG_HELP = "support@throughtheweek.org", STG_VER = "My Yearly Planner 2027 \u00B7 Version 1.0";
const stg = { cat: null, wide: false };
const stgWide = () => window.matchMedia("(min-width: 900px)").matches;
const stgCats = () => STG_CATS.filter(c => c[0] !== "nav" || isPhone());
const sT = s => esc(tx(s));
const devTag = () => `<span class="stgdev">${sT("This device only")}</span>`;

function syWhen() { return syncSt.last ? (Date.now() - syncSt.last < 60000 ? tx("Synced just now") : tf("Synced at {time}", { time: new Date(syncSt.last).toLocaleTimeString(LOC, { hour: "2-digit", minute: "2-digit", hour12: clk() === "12" }) })) : ""; }
function stgState() {   // what the account card says: [tone, title, line]
  if (!sess) return null;
  if (sy.pending) return ["warn", "Needs attention", "This device already holds a planner from another account. Replace it with this account's planner?"];
  const s = sy.status;
  if (s === "syncing") return ["warn", "Syncing\u2026", ""];
  if (s === "offline") return ["warn", "Offline", SY_ST.offline];
  if (s === "error" || s === "toobig" || s === "signin") return ["err", "Needs attention", SY_ST[s] || SY_ST.error];
  return ["ok", "Protected", "Cloud sync is up to date"];
}
function stgCardUpdate() {
  const c = $("#stgCard"); if (!c) return; const s = stgState();
  c.className = "stgc " + (s ? s[0] : "");
  c.innerHTML = s ? `<div class="stgct"><span class="stgdot"></span><b>${sT(s[1])}</b></div>${s[2] ? `<p>${sT(s[2])}</p>` : ""}${sy.status === "error" && sy.why ? `<small>${sT("Details")}: ${esc(sy.why)}</small>` : ""}${syWhen() && s[0] === "ok" ? `<small>${esc(syWhen())}</small>` : ""}<small>${tf("Signed in as {email}", { email: esc(sess.email || "") })}</small><button type="button" class="tb" id="stgManage">${sT("Manage account & backup")}</button>`
    : `<div class="stgct"><span class="stgdot"></span><b>${sT("Saved on this device")}</b></div><p>${sT("Your planner is stored locally.")}</p><button type="button" class="tb" id="stgUnlock">${sT("Unlock cloud backup & sync")}</button><small>${sT("You can still export a backup file for free.")}</small>`;
  const go = $("#stgManage") || $("#stgUnlock"); if (go) go.onclick = () => stgGo("account");
}
function stgGo(cat) { stg.cat = cat; stgRender(); }

function stgNavHTML(cats) {
  return `<nav class="stgnav" aria-label="${sT("Settings")}"><div id="stgCard" class="stgc"></div>
    <div class="stglist">${cats.map(([id, t, sub, ic]) => `<button type="button" class="stgrow" data-cat="${id}"${stg.cat === id ? ' aria-current="true"' : ""}><span class="stgic">${ic}</span><span class="stgt"><b>${sT(t)}</b><small>${sT(sub)}</small></span><span class="stgch">${IC.right}</span></button>`).join("")}</div>
    <div class="stglist"><a class="stgrow stghelp" href="mailto:${STG_HELP}"><span class="stgic">${IC.life}</span><span class="stgt"><b>${sT("Help & support")}</b><small>${STG_HELP}</small></span><span class="stgch">${IC.right}</span></a></div>
    <p class="stgfoot">${sT(STG_VER)}</p></nav>`;
}
function stgRender() {
  const sh = $("#sheet"), wide = stgWide(), cats = stgCats(); stg.wide = wide;
  if (stg.cat && !cats.some(c => c[0] === stg.cat)) stg.cat = null;
  if (wide && !stg.cat) stg.cat = "account";
  const cur = stg.cat ? cats.find(c => c[0] === stg.cat) : null, backBtn = cur && !wide;
  sh.innerHTML = `<div class="stghead">${backBtn ? `<button type="button" class="stgib" id="stgBack" aria-label="${sT("Settings")}">${IC.left}</button>` : `<span class="stgib ph"></span>`}<h2>${sT(cur && !wide ? cur[1] : "Settings")}</h2><button type="button" class="stgib" id="stgClose" aria-label="${sT("Close")}">${IC.close}</button></div>
    <div class="stgmain">${wide || !cur ? stgNavHTML(cats) : ""}${cur ? `<section class="stgbody" aria-label="${sT(cur[1])}"><h1 class="stgtitle">${sT(cur[1])}</h1>${stgPage(cur[0])}</section>` : ""}</div>`;
  trDom(sh); stgCardUpdate();
  $("#stgClose").onclick = stgClose; { const b = $("#stgBack"); if (b) b.onclick = () => { stg.cat = null; stgRender(); }; }
  sh.querySelectorAll("[data-cat]").forEach(b => b.onclick = () => stgGo(b.dataset.cat));
  if (cur) stgBind(cur[0], sh);
  const mn = $(".stgmain", sh); if (mn) mn.scrollTop = 0; { const bd = $(".stgbody", sh); if (bd) bd.scrollTop = 0; }
}
const stgClose = () => { $("#scrim").hidden = true; };
function openSheet(cat) {
  const sc = $("#scrim"), sh = $("#sheet"); bgScope = "all";
  sc.classList.add("stgscrim"); sh.className = "sheet stgsheet"; sh.setAttribute("aria-label", tx("Settings"));
  stg.cat = typeof cat === "string" ? cat : null; stgRender(); sc.hidden = false; sc.onclick = e => { if (e.target === sc) stgClose(); };
  if (sess) syncNow("open"); sh.focus && sh.focus();
}
window.addEventListener("resize", () => { if (!$("#scrim").hidden && stgWide() !== stg.wide) stgRender(); });

function stgPage(cat) {
  const count = Object.keys(store.f).length, inkPages = Object.keys(store.ink).length;
  if (cat === "account") return `<p class="stgintro">${sT("Your planner is saved on this device. Cloud backup keeps it protected and lets you open it on all your devices.")}</p>
    <h3>${sT("Account & cloud sync")}</h3><div id="sSync"></div>
    <h3>${sT("Backup")}</h3>
    <p>${canSave ? tf("Everything you write is saved on this device. Entries: {n}, pages with drawings: {k}. Save a backup file now and then so nothing gets lost if you change device.", { n: count, k: inkPages }) : sT("Saving to this browser isn't available here, so your entries last only until you close the page. Use the backup below to keep them.")}</p>
    <div class="row"><button class="tb" id="sSave">${IC.save}<span>Save backup file</span></button><button class="tb" id="sCopy"><span>Copy backup text</span></button></div>
    <p style="margin-top:10px">${sT("Backups also keep your settings, page backgrounds and rewards.")}</p>
    <h3>${sT("Restore")}</h3><p>${sT("Choose a backup file, or paste the backup text below.")}</p>
    <div class="row"><label class="tb" style="cursor:pointer">${sT("Choose file")}<input id="sFile" type="file" accept=".json,application/json" hidden></label></div>
    <textarea id="sText" placeholder="${sT("Paste backup text here")}" aria-label="${sT("Backup text")}"></textarea>
    <div class="row"><button class="tb" id="sRestore">${sT("Restore from text")}</button></div><div id="sRestAsk"></div>
    <div id="sDangerWrap"${sess ? "" : " hidden"}><h3 class="stgdanger">${sT("Danger zone")}</h3><div id="sDanger"></div></div>`;
  if (cat === "appearance") return `<h3>${sT("Colour palette")}</h3><div class="seg" role="group" aria-label="${sT("Colour palette")}">${PALETTES.map(([v, n, c]) => `<button class="sw" data-pal="${v}" style="background:${c}" aria-label="${n}" title="${n}" aria-pressed="${document.documentElement.dataset.pal === v}"></button>`).join("")}</div>
    <h3>${sT("Page backgrounds")}</h3><div id="sBg"></div>`;
  if (cat === "planner") return `<h3>${sT("Your name")}</h3>${(() => { const a = acctInfo(), an = a && a.name ? a.name.trim().split(/\s+/)[0] : ""; return an ? `<input class="fld" id="sName" type="text" disabled aria-label="${sT("Your name")}" value="${esc(an)}"><p>${sT("Using the name from your account")}</p>` : `<input class="fld" id="sName" type="text" maxlength="30" autocomplete="given-name" placeholder="${sT("Shown in your greeting")}" aria-label="${sT("Your name")}" value="${esc(pref.name || "")}">`; })()}
    <h3>${sT("Currency")}</h3><div class="seg" role="group" aria-label="${sT("Currency")}">${[["\u20AC", "\u20AC"], ["$", "$"], ["\u00A3", "\u00A3"], ["none", "No symbol"]].map(([v, l]) => `<button class="tb" data-cur="${v}" aria-pressed="${(pref.currency || "\u20AC") === v}">${sT(l)}</button>`).join("")}</div>
    <h3>${sT("Daily page")}</h3><div class="seg" role="group" aria-label="${sT("Daily page")}">${[["full", "Full planner"], ["simple", "Simple"]].map(([v, l]) => `<button class="tb" data-daily="${v}" aria-pressed="${(pref.daily || (isPhone() ? "simple" : "full")) === v}">${sT(l)}</button>`).join("")}</div>
    <p style="margin:8px 0 0">${sT("Simple keeps Top Priorities, To Do and Notes in front. Schedule, Gratitude and Habits stay one tap away and nothing you wrote is lost.")}</p>
    <h3>${sT("Habits to track")}</h3><div class="seg" role="group" aria-label="${sT("Habits to track")}">${["5", "7", "10"].map(v => `<button class="tb" data-hab="${v}" aria-pressed="${String(habitCount()) === v}">${v}</button>`).join("")}</div>
    <h3>${sT("Schedule starts at")}</h3><div class="seg"><select id="sStart" class="tb" aria-label="${sT("First schedule time slot")}">${Array.from({ length: 24 }, (_, h) => `<option value="${h}"${String(h) === String(pref.schedStart) ? " selected" : ""}>${hrLabel(h, clk())}</option>`).join("")}</select></div>
    <p style="margin:8px 0 0">${sT("The weekly Schedule shows ten 2-hour blocks from this time. Anything you've already written stays in its row.")}</p>
    <h3>${sT("Rewards")}</h3><div class="seg" role="group" aria-label="${sT("Rewards")}"><button class="tb" id="sRew" aria-pressed="${rewOn()}">${sT("Celebrations")}</button><button class="tb" id="sRs" aria-pressed="${rewSoundOn()}">${sT("Sound")}</button><button class="tb" id="sRp">${sT("Preview")}</button></div>
    <p style="margin:8px 0 0">${sT("Gold confetti and a chime when you finish a month's goals, a week's goals, a day's to-dos, all bills for a month, a savings goal or a 7-day habit streak.")}</p>`;
  if (cat === "app") return `<h3>${sT("Language")}</h3><div class="seg" role="group" aria-label="${sT("Language")}">${I18.langs.map(([v, l]) => `<button class="tb" data-lang="${v}" aria-pressed="${LANG === v}">${l}</button>`).join("")}</div>
    <h3>${sT("Mode")}${devTag()}</h3><div class="seg" role="group" aria-label="${sT("Layout")}">${[["stacked", "App mode"], ["planner", "Planner mode"]].map(([v, l]) => `<button class="tb" data-lay="${v}" aria-pressed="${(pref.layout === "planner") === (v === "planner")}">${sT(l)}</button>`).join("")}</div>
    <h3>${sT("Time format")}</h3><div class="seg" role="group" aria-label="${sT("Time format")}">${[["12", "12-hour (AM / PM)"], ["24", "24-hour"]].map(([v, l]) => `<button class="tb" data-clk="${v}" aria-pressed="${clk() === v}">${sT(l)}</button>`).join("")}</div>
    ${dictAvailable() ? `<h3>${sT("Dictation language")}${devTag()}</h3><div class="seg"><select id="sLang" class="tb" aria-label="${sT("Language for the microphone button")}">${DICT_LANGS.map(([v, l]) => `<option value="${v}"${(pref.dictLang || "") === v ? " selected" : ""}>${l}</option>`).join("")}</select></div>
    <p style="margin:8px 0 0">${sT("The language you speak when you press the microphone. Switch it any time.")}</p>` : ""}
    <h3>${sT("Apple Pencil")}${devTag()}</h3><div class="seg"><button class="tb" id="sPO" aria-pressed="${pref.pencilOnly === "1"}">${sT("Pencil draws, finger taps & types")}</button></div>
    <p style="margin:8px 0 0">${sT("Used in Planner mode.")}</p>`;
  if (cat === "nav") return `<p class="stgintro">${sT("Choose which pages appear in the side menu on iPad and computer screens, and in what order.")}</p><div id="sRailBox"></div>`;
  return "";
}

function saveBackupFile() { try { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([exportJSON()], { type: "application/json" })); a.download = "my-yearly-planner-2027-backup.json"; document.body.appendChild(a); a.click(); a.remove(); toast("Backup file saved"); } catch (e) { const t = $("#sText"); if (t) t.value = exportJSON(); toast("Couldn't save a file here. Copy the text instead"); } }
function doRestore(txt) { const sc = $("#scrim");
  try { const o = JSON.parse(txt); if (o.app !== "my-yearly-planner-2027") throw 0; store.f = o.f || {}; store.ink = o.ink || {}; store.imgs = o.imgs || {}; store.stk = o.stk || {}; store.pstk = o.pstk || {};
    let reload = false;   // settings, backgrounds and rewards come back too (older backups simply don't have them); this device keeps its own layout choice
    if (o.prefs && typeof o.prefs === "object") { const np = Object.assign({}, o.prefs); if (pref.layout !== undefined) np.layout = pref.layout; else delete np.layout; try { localStorage.setItem("myp27.pref", JSON.stringify(np)); reload = true; } catch (e) {} }
    if (o.extra && typeof o.extra === "object") BK_EXTRA.forEach(k => { if (typeof o.extra[k] === "string") { try { localStorage.setItem(k, o.extra[k]); reload = true; } catch (e) {} } });
    clearTimeout(saveT); try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { persist(); }
    sc.hidden = true; toast("Backup restored"); if (reload) setTimeout(() => location.reload(), 500); else render(); } catch (e) { toast("That doesn't look like a planner backup"); } }
function askRestore(txt) {
  try { if (JSON.parse(txt).app !== "my-yearly-planner-2027") throw 0; } catch (e) { toast("That doesn't look like a planner backup"); return; }
  const a = $("#sRestAsk"); if (!a) return;
  a.innerHTML = `<div class="stgwarn" role="alert"><p>${sT("Restoring replaces what is in this planner on this device. Save a backup first if you're not sure.")}</p><div class="row"><button type="button" class="tb" id="sRaSave">${sT("Save a backup first")}</button><button type="button" class="tb" id="sRaGo">${sT("Restore now")}</button><button type="button" class="tb" id="sRaNo">${sT("Cancel")}</button></div></div>`;
  $("#sRaSave").onclick = saveBackupFile; $("#sRaNo").onclick = () => { a.innerHTML = ""; }; $("#sRaGo").onclick = () => doRestore(txt);
}
function stgBind(cat, sh) {
  const on = (sel, fn) => { const b = $(sel, sh); if (b) b.onclick = fn; };
  if (cat === "account") {
    on("#sSave", saveBackupFile);
    on("#sCopy", async () => { const j = exportJSON(); try { await navigator.clipboard.writeText(j); toast("Backup text copied"); } catch (e) { $("#sText").value = j; $("#sText").select(); toast("Select and copy the text below"); } });
    on("#sRestore", () => { const t = $("#sText").value.trim(); if (!t) { toast("Paste the backup text first"); return; } askRestore(t); });
    const f = $("#sFile", sh); if (f) f.onchange = e => { const fl = e.target.files[0]; if (fl) fl.text().then(askRestore); };
    syUI();
  }
  if (cat === "appearance") {
    sh.querySelectorAll("[data-pal]").forEach(b => b.onclick = () => { setPref("palette", b.dataset.pal); document.documentElement.dataset.pal = b.dataset.pal; sh.querySelectorAll("[data-pal]").forEach(x => x.setAttribute("aria-pressed", x === b)); render(true); });
    bgUI();
  }
  if (cat === "planner") {
    const nm = $("#sName", sh); if (nm) nm.oninput = () => setPref("name", nm.value.trim());
    sh.querySelectorAll("[data-cur]").forEach(b => b.onclick = () => { setPref("currency", b.dataset.cur); sh.querySelectorAll("[data-cur]").forEach(x => x.setAttribute("aria-pressed", x === b)); render(true, null, true); });
    sh.querySelectorAll("[data-daily]").forEach(b => b.onclick = () => { setPref("daily", b.dataset.daily); sh.querySelectorAll("[data-daily]").forEach(x => x.setAttribute("aria-pressed", x === b)); render(true); });
    sh.querySelectorAll("[data-hab]").forEach(b => b.onclick = () => { setPref("habits", b.dataset.hab); sh.querySelectorAll("[data-hab]").forEach(x => x.setAttribute("aria-pressed", x === b)); render(true); });
    $("#sStart", sh).onchange = e => { setPref("schedStart", e.target.value); render(); };
    const r1 = $("#sRew", sh), r2 = $("#sRs", sh), r3 = $("#sRp", sh);
    r1.onclick = () => { setPref("rewards", rewOn() ? "off" : "on"); r1.setAttribute("aria-pressed", rewOn()); };
    r2.onclick = () => { setPref("rsound", rewSoundOn() ? "off" : "on"); r2.setAttribute("aria-pressed", rewSoundOn()); };
    r3.onclick = () => celebrate(tx("Well done!"), "");
  }
  if (cat === "app") {
    sh.querySelectorAll("[data-lang]").forEach(b => b.onclick = () => { setPref("lang", b.dataset.lang); try { sessionStorage.setItem("myp27.reopen", "app"); } catch (e) {} location.reload(); });
    sh.querySelectorAll("[data-lay]").forEach(b => b.onclick = () => { setPref("layout", b.dataset.lay); stgClose(); render(); });
    sh.querySelectorAll("[data-clk]").forEach(b => b.onclick = () => { setPref("clock", b.dataset.clk); sh.querySelectorAll("[data-clk]").forEach(x => x.setAttribute("aria-pressed", x === b)); render(); });
    const sl = $("#sLang", sh); if (sl) sl.onchange = e => { if (dict) stopDictation(); setPref("dictLang", e.target.value); toast("Dictation language changed"); };
    on("#sPO", e => { setPref("pencilOnly", pref.pencilOnly === "1" ? "0" : "1"); e.currentTarget.setAttribute("aria-pressed", pref.pencilOnly === "1"); });
  }
  if (cat === "nav") railUI();
}

/* ------------------------------------------------------------ cloud backup & sync (Supabase: email code sign-in, one private row per person) */
const SB_URL = "https://zlnciddcelqdejcsxcvm.supabase.co", SB_KEY = "sb_publishable_dTcXEBOc3Eu04O-6OpUYkA_-r6gGNWh";
const SESS_KEY = "myp27.sess", SYNC_KEY = "myp27.sync";
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const lsDel = k => { try { localStorage.removeItem(k); } catch (e) {} };
let sess = lsGet(SESS_KEY), syncSt = lsGet(SYNC_KEY) || {};   // sess {at, rt, exp, uid, email}; syncSt {uid, sv (cloud copy we last saw), base (hash of every item at that moment), last, dirtySec}
const sy = { why: "", status: sess ? "idle" : "off", busy: false, again: false, step: "email", email: "", msg: "", pending: false, t: 0, sure: 0 };
const SY_SECS = ["f", "ink", "imgs", "stk", "pstk", "prefs", "extra"], SY_NOPREF = ["layout", "pencilOnly", "dictLang"];

/* small hash so we can tell "did this item change since the last sync" without keeping a second copy of every photo */
function h53(str) { let h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (let i = 0; i < str.length; i++) { const ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36); }
const hv = v => (v === undefined ? "0" : h53(JSON.stringify(v)));
const sySame = (a, b) => { const ka = Object.keys(a || {}), kb = Object.keys(b || {}); return ka.length === kb.length && ka.every(k => (a || {})[k] === (b || {})[k]); };
function syHashes(L) { const o = {}; SY_SECS.forEach(s => { o[s] = {}; Object.keys(L[s] || {}).forEach(k => { o[s][k] = hv(L[s][k]); }); }); return o; }
function syLocal() {
  const prefs = Object.assign({}, pref); SY_NOPREF.forEach(k => delete prefs[k]);
  const extra = {}; try { BK_EXTRA.forEach(k => { const v = localStorage.getItem(k); if (v) extra[k] = v; }); } catch (e) {}
  return { f: store.f, ink: store.ink || {}, imgs: store.imgs || {}, stk: store.stk || {}, pstk: store.pstk || {}, prefs, extra, t: store.t || {} };
}
const syHasData = L => ["f", "ink", "imgs", "stk", "pstk"].some(s => Object.keys(L[s] || {}).length);
function syPayload(M) { return { v: 1, f: M.f, t: M.t, ink: M.ink, imgs: M.imgs, stk: M.stk, pstk: M.pstk, prefs: M.prefs, extra: M.extra, st: M.st }; }
function mergeRew(a, b) { try { const x = JSON.parse(a || "{}") || {}, y = JSON.parse(b || "{}") || {}, o = Object.assign({}, x); Object.keys(y).forEach(k => { o[k] = (typeof y[k] === "number" && typeof o[k] === "number") ? Math.max(o[k], y[k]) : (o[k] !== undefined ? o[k] : y[k]); }); return JSON.stringify(o); } catch (e) { return a || b; } }

/* three-way merge, item by item: L = this device now, R = cloud copy, B = what both agreed on at the last sync.
   An item changed on only one side takes that side's version; changed on both, the newer edit wins. */
function syMerge(L, R, B) {
  R = R || {}; const M = { t: {}, st: {} }, ch = { local: false, remote: false, conflicts: 0 }, secRemote = {};
  SY_SECS.forEach(sec => {
    const l = L[sec] || {}, r = R[sec] || {}, b = (B && B[sec]) || {}, out = {};
    new Set([].concat(Object.keys(l), Object.keys(r), Object.keys(b))).forEach(k => {
      const lh = hv(l[k]), rh = hv(r[k]), bh = b[k] || "0"; let v, src;
      if (lh === rh) { v = l[k]; src = "l"; }
      else if (lh === bh) { v = r[k]; src = "r"; }
      else if (rh === bh) { v = l[k]; src = "l"; }
      else {
        ch.conflicts++;
        const lt = sec === "f" ? ((L.t || {})[k] || 0) : ((syncSt.dirtySec || {})[sec] || 0), rt = sec === "f" ? ((R.t || {})[k] || 0) : ((R.st || {})[sec] || 0);
        if (sec === "extra" && k === REW_KEY) { v = mergeRew(l[k], r[k]); src = "l"; } else if (rt > lt) { v = r[k]; src = "r"; } else { v = l[k]; src = "l"; }
      }
      if (v !== undefined) out[k] = v;
      const vh = hv(v); if (vh !== lh) ch.local = true; if (vh !== rh) { ch.remote = true; secRemote[sec] = true; }
      if (sec === "f" && v !== undefined) { const tt = src === "r" ? ((R.t || {})[k] || (L.t || {})[k]) : ((L.t || {})[k] || (R.t || {})[k]); if (tt) M.t[k] = tt; }
    });
    M[sec] = out;
  });
  SY_SECS.forEach(sec => { if (sec !== "f") M.st[sec] = secRemote[sec] ? ((syncSt.dirtySec || {})[sec] || Date.now()) : ((R.st || {})[sec] || 0); });
  return { M, ch };
}
/* put the merged result on this device; returns true when settings/backgrounds changed, which need a reload */
function syApply(M) {
  store.f = M.f; store.ink = M.ink; store.imgs = M.imgs; store.stk = M.stk; store.pstk = M.pstk; store.t = M.t;
  clearTimeout(saveT); try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { persist(); }
  let reload = false; const sorted = o => JSON.stringify(Object.keys(o).sort().map(k => [k, o[k]]));
  const np = Object.assign({}, M.prefs); SY_NOPREF.forEach(k => { if (pref[k] !== undefined) np[k] = pref[k]; });
  if (sorted(np) !== sorted(pref)) { try { localStorage.setItem("myp27.pref", JSON.stringify(np)); reload = true; } catch (e) {} }
  BK_EXTRA.forEach(k => { let cur = null; try { cur = localStorage.getItem(k); } catch (e) {} const nv = M.extra[k];
    if (nv !== undefined && nv !== cur) { try { localStorage.setItem(k, nv); reload = true; } catch (e) {} } else if (nv === undefined && cur) { lsDel(k); reload = true; } });
  return reload;
}
/* wait until the person has stopped typing before swapping data under their cursor */
function syIdle(fn) { return new Promise(res => { const go = n => { const a = document.activeElement; if (n < 40 && a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && !a.closest("#scrim")) setTimeout(() => go(n + 1), 1500); else res(fn()); }; go(0); }); }

/* ---- network (plain fetch against Supabase's auth and REST endpoints, so nothing extra to download or cache) */
async function sbFetch(path, opt, auth) {
  opt = opt || {}; const headers = Object.assign({ apikey: SB_KEY, "Content-Type": "application/json" }, opt.headers || {});
  if (auth) headers.Authorization = "Bearer " + (await syToken());
  let res; try { res = await fetch(SB_URL + path, { method: opt.method || "GET", headers, body: opt.body !== undefined ? JSON.stringify(opt.body) : undefined }); } catch (e) { const er = new Error("offline"); er.offline = true; throw er; }
  const txt = await res.text(); let js = null; try { js = txt ? JSON.parse(txt) : null; } catch (e) {}
  if (!res.ok) { const er = new Error((js && (js.msg || js.message || js.error_description || js.error)) || ("HTTP " + res.status)); er.status = res.status; er.js = js; throw er; }
  return js;
}
async function sbRest(path, opt) { try { return await sbFetch(path, opt, true); } catch (e) { if (e.status === 401 && sess && !(opt && opt._r)) { sess.exp = 0; return sbFetch(path, Object.assign({}, opt, { _r: 1 }), true); } throw e; } }
let refreshP = null;
function setSess(j, email) { sess = { at: j.access_token, rt: j.refresh_token, exp: j.expires_at || (Math.floor(Date.now() / 1000) + (j.expires_in || 3600)), uid: (j.user && j.user.id) || (sess && sess.uid), email: (j.user && j.user.email) || email }; lsSet(SESS_KEY, sess); }
async function syToken() {
  if (!sess) throw Object.assign(new Error("signed out"), { signedOut: true });
  if (sess.exp - Date.now() / 1000 > 60) return sess.at;
  if (!refreshP) refreshP = (async () => { try { const j = await sbFetch("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: { refresh_token: sess.rt } }, false); setSess(j, sess.email); }
    catch (e) { if (e.status === 400 || e.status === 401 || e.status === 403) { sess = null; lsDel(SESS_KEY); sy.status = "signin"; e.signedOut = true; } throw e; } finally { refreshP = null; } })();
  await refreshP; return sess.at;
}

/* ---- the sync itself */
async function syncNow(why) {
  if (!sess || sy.pending) return;
  if (sy.busy) { sy.again = true; return; }
  if (navigator.onLine === false) { sy.status = "offline"; syUI(); return; }
  sy.busy = true; sy.status = "syncing"; syUI(); let reloadAfter = false;
  try {
    let done = false;
    for (let round = 0; round < 4 && !done; round++) {
      const uid = sess.uid, same = syncSt.uid === uid, B = same ? syncSt.base : null;
      const head = await sbRest(`/rest/v1/planner_data?select=updated_at&user_id=eq.${uid}`), rsv = head && head[0] ? head[0].updated_at : null;
      const lh = syHashes(syLocal()), dirty = !B || SY_SECS.some(s => !sySame(lh[s], B[s]));
      syncSt.dirtySec = syncSt.dirtySec || {}; ["ink", "imgs", "stk", "pstk", "prefs", "extra"].forEach(s => { if (!sySame(lh[s], B && B[s]) && !syncSt.dirtySec[s]) syncSt.dirtySec[s] = Date.now(); });
      const remoteSame = !!rsv && same && rsv === syncSt.sv;
      if (remoteSame && !dirty) { syncSt.last = Date.now(); lsSet(SYNC_KEY, syncSt); done = true; break; }       // nothing new on either side
      let R = null;
      if (rsv && !remoteSame) { const full = await sbRest(`/rest/v1/planner_data?select=data&user_id=eq.${uid}`); R = full && full[0] ? full[0].data : null; }
      const first = !same || !syncSt.sv;
      const out = await syIdle(() => {
        const L2 = syLocal(); let r;
        if (remoteSame) r = { M: Object.assign({}, L2, { st: Object.assign({}, syncSt.st || {}) }), ch: { local: false, remote: true, conflicts: 0 } };
        else r = syMerge(L2, R, B);
        if (remoteSame) SY_SECS.forEach(sec => { if (sec !== "f" && !sySame(syHashes(L2)[sec], B && B[sec])) r.M.st[sec] = syncSt.dirtySec[sec] || Date.now(); });
        const wasData = syHasData(L2); let reload = false;
        if (r.ch.local) reload = syApply(r.M);
        return { r, reload, merged: first && wasData && !!R && syHasData(R) };
      });
      const M = out.r.M, ch = out.r.ch; let newSv = rsv;
      if (out.r.ch.local && !out.reload) render(true, null, true);
      if (ch.remote && (rsv || syHasData(M))) {
        const data = syPayload(M), at = new Date().toISOString(); let up = null;
        if (rsv) up = await sbRest(`/rest/v1/planner_data?user_id=eq.${uid}&updated_at=eq.${encodeURIComponent(rsv)}&select=updated_at`, { method: "PATCH", body: { data, updated_at: at }, headers: { Prefer: "return=representation" } });
        else { try { up = await sbRest("/rest/v1/planner_data?select=updated_at", { method: "POST", body: { user_id: uid, data, updated_at: at }, headers: { Prefer: "return=representation" } }); } catch (e) { if (e.status !== 409) throw e; } }
        if (!up || !up[0]) continue;                       // someone else saved in between: fetch theirs and merge again
        newSv = up[0].updated_at;
      }
      syncSt = { uid, sv: newSv, base: syHashes(M), st: M.st, last: Date.now(), dirtySec: {} }; lsSet(SYNC_KEY, syncSt);
      if (out.merged) toast("Your planner was combined with your cloud copy");
      if (out.reload) reloadAfter = true;
      done = true;
    }
    sy.status = done ? "ok" : "error"; sy.why = done ? "" : "the cloud copy kept changing";
  } catch (e) { sy.status = e.signedOut ? "signin" : e.offline ? "offline" : e.status === 413 ? "toobig" : "error"; sy.why = e.offline ? "" : ((e.status ? e.status + " " : "") + String(e.message || "")).slice(0, 160); }
  sy.busy = false; syUI();
  if (reloadAfter) { setTimeout(() => location.reload(), 400); return; }
  if (sy.again) { sy.again = false; setTimeout(() => syncNow("again"), 800); }
}
function syncSchedule() { if (!sess) return; clearTimeout(sy.t); sy.t = setTimeout(() => syncNow("edit"), 4000); }
syncHook = syncSchedule;

/* ---- sign-in, sign-out, delete (settings sheet) */
function syWipeLocal() { store.f = {}; store.ink = {}; store.imgs = {}; store.stk = {}; store.pstk = {}; store.t = {}; clearTimeout(saveT); lsSet(KEY, store); BK_EXTRA.forEach(lsDel); }
function sySignOut() { const t = sess && sess.at; sess = null; lsDel(SESS_KEY); lsDel("myp27.acct"); clearTimeout(sy.t); sy.status = "off"; sy.pending = false; sy.msg = ""; sy.sure = 0;
  if (t) { try { fetch(SB_URL + "/auth/v1/logout", { method: "POST", headers: { apikey: SB_KEY, Authorization: "Bearer " + t } }).catch(() => {}); } catch (e) {} } syUI(); }
const SY_MSG = { mail: "Please type a valid email address.", send: "Couldn't send the code. Check the email address and try again.", many: "Too many tries. Please wait a minute and try again.", offline: "You're offline. Connect to the internet to sign in.", badcode: "That code didn't work. Check it or ask for a new one.", code: "That code didn't work. Check it or ask for a new one.", deleted: "Your account and cloud copy were deleted. Your planner is still on this device.", delfail: "Couldn't delete the account right now. Try again in a moment." };
const SY_ST = { syncing: "Syncing\u2026", offline: "Offline. Your changes stay on this device and sync when you're back online.", error: "Couldn't sync. We'll try again.", toobig: "Your planner is too big to sync right now. Try removing a few large photos. Your backup file still works.", signin: "Please sign in again." };
function syUI() {
  stgCardUpdate();
  const box = $("#sSync"); if (!box) return;
  const msg = sy.msg && SY_MSG[sy.msg] ? `<p class="syerr" role="alert" style="color:#a8325a;margin:8px 0 0;font-size:16px">${esc(tx(SY_MSG[sy.msg]))}</p>` : "";
  let h;
  if (sess && sy.pending) h = `<p>${esc(tx("This device already holds a planner from another account. Replace it with this account's planner?"))}</p><div class="row"><button class="tb" id="sSyReplace">${esc(tx("Replace with this account's planner"))}</button><button class="tb" id="sSyCancel">${esc(tx("Cancel"))}</button></div>`;
  else if (sess) {
    const st = sy.status === "ok" || sy.status === "idle" ? (syncSt.last ? syWhen() : tx("Syncing\u2026")) : tx(SY_ST[sy.status] || SY_ST.error);
    h = `<p style="margin:0"><b>${tf("Signed in as {email}", { email: esc(sess.email || "") })}</b></p><p class="systat" style="margin:6px 0 0">${esc(st)}</p>${sy.status === "error" && sy.why ? `<p class="sywhy" style="margin:4px 0 0;font-size:14px;opacity:.8">${esc(tx("Details"))}: ${esc(sy.why)}</p>` : ""}
      <div class="row"><button class="tb" id="sSyNow">${esc(tx("Sync now"))}</button><button class="tb" id="sSyOut">${esc(tx("Sign out"))}</button></div>`;
  } else if (sy.step === "code") h = `<p>${tf("We sent a code to {email}. Type it here.", { email: esc(sy.email) })}</p><input class="fld" id="sCode" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="${esc(tx("Code"))}" aria-label="${esc(tx("Code from your email"))}">
      <div class="row"><button class="tb" id="sCodeGo">${esc(tx("Confirm"))}</button><button class="tb" id="sCodeBack">${esc(tx("Use a different email"))}</button></div>`;
  else h = `<p>${esc(tx("Keep your planner safe and the same on all your devices. Sign in with your email \u2014 no password needed."))}</p><input class="fld" id="sMail" type="email" autocomplete="email" placeholder="${esc(tx("Your email address"))}" aria-label="${esc(tx("Your email address"))}" value="${esc(sy.email)}">
      <div class="row"><button class="tb" id="sMailGo">${esc(tx("Send me a code"))}</button></div>`;
  box.innerHTML = h + msg;
  { const dw = $("#sDangerWrap"), dz = $("#sDanger"); if (dw && dz) { dw.hidden = !sess; dz.innerHTML = sess ? `<p>${esc(tx("Deleting your account removes your cloud copy. Your planner stays on this device."))}</p><div class="row"><button class="tb stgdel" id="sSyDel">${esc(tx(sy.sure ? "Tap again to delete your account and cloud copy" : "Delete my account and cloud copy"))}</button></div>` : ""; } }
  const on = (id, fn) => { const b = $(id); if (b) b.onclick = fn; };
  on("#sMailGo", async e => { const b = e.currentTarget, em = $("#sMail", box).value.trim().toLowerCase(); sy.email = em;
    if (!/^\S+@\S+\.\S+$/.test(em)) { sy.msg = "mail"; return syUI(); }
    b.disabled = true; try { await sbFetch("/auth/v1/otp", { method: "POST", body: { email: em, create_user: true } }, false); sy.step = "code"; sy.msg = ""; } catch (er) { sy.msg = er.offline ? "offline" : er.status === 429 ? "many" : "send"; } syUI(); });
  on("#sCodeBack", () => { sy.step = "email"; sy.msg = ""; syUI(); });
  on("#sCodeGo", async e => { const b = e.currentTarget, code = $("#sCode", box).value.replace(/\s/g, "");
    if (!/^\d{4,10}$/.test(code)) { sy.msg = "code"; return syUI(); }
    b.disabled = true; try { const j = await sbFetch("/auth/v1/verify", { method: "POST", body: { type: "email", email: sy.email, token: code } }, false);
      setSess(j, sy.email); lsSet("myp27.acct", { email: sess.email }); sy.step = "email"; sy.msg = "";
      if (syncSt.uid && syncSt.uid !== sess.uid && syHasData(syLocal())) sy.pending = true; else { toast("You're signed in"); syncNow("signin"); }
    } catch (er) { sy.msg = er.offline ? "offline" : "badcode"; } syUI(); });
  on("#sSyNow", () => syncNow("manual"));
  on("#sSyOut", () => sySignOut());
  on("#sSyCancel", () => sySignOut());
  on("#sSyReplace", () => { const uid = sess.uid; syWipeLocal(); syncSt = { uid }; lsSet(SYNC_KEY, syncSt); sy.pending = false; location.reload(); });
  on("#sSyDel", async () => { if (!sy.sure) { sy.sure = 1; syUI(); setTimeout(() => { if (sy.sure) { sy.sure = 0; syUI(); } }, 3500); return; }
    sy.sure = 0; try { await sbRest("/rest/v1/rpc/delete_my_account", { method: "POST", body: {} }); sess = null; lsDel(SESS_KEY); lsDel("myp27.acct"); lsDel(SYNC_KEY); syncSt = {}; sy.status = "off"; sy.msg = "deleted"; }
    catch (er) { sy.msg = er.offline ? "offline" : "delfail"; } syUI(); });
}
document.addEventListener("visibilitychange", () => { if (!sess) return; if (document.visibilityState === "visible") syncNow("focus"); else { clearTimeout(sy.t); syncNow("hide"); } });
window.addEventListener("online", () => { if (sess) syncNow("online"); });
window.addEventListener("offline", () => { if (sess) { sy.status = "offline"; syUI(); } });
setInterval(() => { if (sess && document.visibilityState === "visible") syncNow("tick"); }, 90000);
if (sess) setTimeout(() => syncNow("start"), 800);

/* ------------------------------------------------------------ boot */
window.addEventListener("hashchange", () => render(true));
let lastBW = 0;
window.addEventListener("resize", () => { const p = isPhone(); if (p !== phone) render(); else { fit(); const w = $("#pbin"); if (phone && w && w.clientWidth !== lastBW) { lastBW = w.clientWidth; relayoutStk(); } } });
window.addEventListener("keydown", e => { if (e.key === "Escape") $("#scrim").hidden = true; });
window.addEventListener("pagehide", () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} });
trDom(document.getElementById("app")); trDom(document.getElementById("scrim"));
/* opening the planner on the real day: a fresh launch (no page in the address) lands on today's daily page while today is inside the planner's dates */
const inPlannerYear = () => todayKey() >= "20261228" && todayKey() <= "20280102";
let bootDay = todayKey();
if (!location.hash) location.hash = inPlannerYear() ? "#/" + dayTarget(todayKey()) : "#/0"; else render();
/* if the app was left open overnight, jump to the new day when it comes back to the front (never while typing) */
document.addEventListener("visibilitychange", () => { if (document.visibilityState !== "visible" || todayKey() === bootDay) return; bootDay = todayKey();
  const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return; if (inPlannerYear()) location.hash = "#/" + dayTarget(todayKey()); });
try { const ro = sessionStorage.getItem("myp27.reopen"); if (ro) { sessionStorage.removeItem("myp27.reopen"); setTimeout(() => openSheet(ro), 350); } } catch (e) {}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!phone && !document.activeElement.classList.contains("f")) render(); });
window.__planner = { go: i => (location.hash = "#/" + i), get page() { return cur; } };
})();
