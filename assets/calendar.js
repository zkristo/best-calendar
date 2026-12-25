"use strict";

/* Month-grid calendar for BEST group events.
   Events come from data/events.json, which the hourly email sync keeps up to date.
   Event times are local to the event, with their UTC offset, the way the emails state them. */

const DATA_URL = "data/events.json";
const FLIGHTS_URL = "data/flights.json"; // ways there and home from Zagreb, day by day (optional)
const STATE_URL = "data/sync-state.json"; // when the nightly routine last checked Gmail (optional)
const REFRESH_MS = 10 * 60 * 1000;

const TAGS = {
  meeting:     { label: "Meeting" },
  course:      { label: "Course" },
  competition: { label: "Competition" },
  social:      { label: "Social" },
  deadline:    { label: "Deadline" },
  other:       { label: "Other" },
};

/* What the site shows: the routine tags each email by type (above), and the site groups events the way
   BEST members think of them, from the title. A deadline takes the category of the event it belongs to. */
const CATS = { // short: the tag at the start of each bar in the month grid (Other events use their own name)
  rm:     { label: "Regional Meeting",     short: "RM",  icon: "meeting" },
  course: { label: "Course",               short: "CRS", icon: "course" },
  mw:     { label: "Motivational Weekend", short: "MW",  icon: "flame" },
  jam:    { label: "JAM",                  short: "JAM", icon: "music" },
  ce:     { label: "Cultural Exchange",    short: "CE",  icon: "globe" },
  other:  { label: "Other",                short: "",    icon: "other" },
};

const ICON = {
  meeting: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  course: '<path d="M22 10 12 5 2 10l10 5 10-5Z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/><path d="M22 10v6"/>',
  competition: '<path d="M8 21h8"/><path d="M12 17v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M17 5h3v2a3 3 0 0 1-3 3"/><path d="M7 5H4v2a3 3 0 0 0 3 3"/>',
  social: '<path d="M8 22h8"/><path d="M12 11v11"/><path d="m19 3-7 8-7-8Z"/>',
  deadline: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M5 3 2 6"/><path d="m22 6-3-3"/>',
  other: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  sliders: '<path d="M4 21v-7"/><path d="M4 10V3"/><path d="M12 21v-9"/><path d="M12 8V3"/><path d="M20 21v-5"/><path d="M20 12V3"/><path d="M2 14h4"/><path d="M10 8h4"/><path d="M18 16h4"/>',
  grid: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 10h18"/><path d="M9 10v11"/><path d="M15 10v11"/><path d="M3 15.5h18"/>',
  list: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  ban: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  ext: '<path d="M7 17 17 7"/><path d="M8 7h9v9"/>',
  plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
  bus: '<path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>',
  car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
};
const svg = (name, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name]}</svg>`;

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const NEW = '<span class="new">New</span>';

/* ---------- Dates ----------
   A "day" is an integer count of days since 1970-01-01 for a calendar date.
   Minutes-of-day stay local; `abs` (minutes, UTC) is only used for ordering and "how long ago". */
const WD = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const WD_LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MON_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?(Z|[+-]\d{2}:\d{2})?$/;

const dayOf = (y, m, d) => Date.UTC(y, m, d) / 864e5;
function parseWhen(s) {
  if (typeof s !== "string") return null;
  let m = DATE_RE.exec(s);
  if (m) {
    const day = dayOf(+m[1], +m[2] - 1, +m[3]);
    return { day, min: null, off: 0, abs: day * 1440 };
  }
  m = TIME_RE.exec(s);
  if (!m) return null;
  const off = m[6] && m[6] !== "Z" ? (m[6][0] === "-" ? -1 : 1) * (+m[6].slice(1, 3) * 60 + +m[6].slice(4, 6)) : 0;
  const day = dayOf(+m[1], +m[2] - 1, +m[3]);
  const min = +m[4] * 60 + +m[5];
  return { day, min, off, abs: day * 1440 + min - off };
}
function info(day) {
  const dt = new Date(day * 864e5);
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth(), d: dt.getUTCDate(), wd: (dt.getUTCDay() + 6) % 7 };
}
const pad = (n) => String(n).padStart(2, "0");
const fmtTime = (min) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
const fmtDay = (day) => { const i = info(day); return `${WD[i.wd]} ${i.d} ${MON[i.m]}`; };
const fmtDayLong = (day) => { const i = info(day); return `${WD_LONG[i.wd]} ${i.d} ${MON_LONG[i.m]} ${i.y}`; };

const nowDate = new Date();
const TODAY = dayOf(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate());
const nowAbs = () => Math.floor(Date.now() / 60000);

function ago(absMin) {
  const d = nowAbs() - absMin;
  if (d < 2) return "just now";
  if (d < 60) return `${d} min ago`;
  if (d < 48 * 60) return `${Math.round(d / 60)} h ago`;
  return `${Math.round(d / 1440)} days ago`;
}

/* ---------- Data ---------- */
let EVENTS = [];
let BY_ID = {};
let FLIGHTS = {};          // event id → ways there and home, day by day (data/flights.json)
let flightsOrigin = "Zagreb";
let updatedAt = null;      // when an email last changed the calendar
let checkedAt = null;      // when the routine last looked for new emails, changes or not
let loaded = false;

function prepare(raw) {
  const out = [];
  for (const r of raw) {
    const s = parseWhen(r && r.start);
    if (!s || !TAGS[r.tag] || !r.title || !r.id) continue;
    const e = r.end ? parseWhen(r.end) : null;
    const ev = { ...r, s, e, allDay: s.min === null, sDay: s.day };
    if (!e) ev.eDay = s.day;
    else if (e.min === null) ev.eDay = Math.max(e.day, s.day);
    else ev.eDay = Math.max(e.min === 0 && e.day > s.day ? e.day - 1 : e.day, s.day);
    ev.multi = ev.eDay > ev.sDay;
    ev.cancelled = r.status === "cancelled";
    const rec = r.source ? parseWhen(r.source.receivedAt) : null;
    ev.rec = rec && rec.min !== null ? rec : null;
    ev.isNew = !!ev.rec && nowAbs() - ev.rec.abs >= 0 && nowAbs() - ev.rec.abs < 1440;
    ev.dl = r.tag === "deadline";
    ev.cat = ev.dl ? null : categorise(ev);
    ev.dls = [];
    out.push(ev);
  }
  linkDeadlines(out);
  return out.sort((a, b) => a.s.abs - b.s.abs);
}

const fold = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
function catOfText(title) {
  const t = fold(title);
  if (/\b[as]?rm\b|regional meeting/.test(t)) return "rm"; // aRM, sRM, Joint aRM
  if (/motivational weekend|\bmw\b/.test(t)) return "mw";
  if (/jam\b/.test(t)) return "jam"; // JAM, Alpine Jam, RoJAM
  if (/cultural exchange|\bce\b/.test(t)) return "ce";
  if (/\bcourses?\b/.test(t) && !/t-?shirt|merch|order/.test(t)) return "course";
  return null;
}
const categorise = (e) => catOfText(e.title) || (e.tag === "course" && !/training/i.test(e.title) ? "course" : "other");

/* Match each deadline to its event: "Crasher applications close: aRM Athens" → the aRM held in Athens. */
const STOP = new Set(("applications application apply close closes closing opens due crasher crashers co organiser organisers " +
  "participant participants partner registration payment early bird delegate delegates extra the for and with " +
  "joint region regions arm srm motivational weekend cultural exchange course courses jam best lbg vol edition").split(" "));
const keyWords = (s) => fold(s).split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !STOP.has(w) && !/^20\d\d$/.test(w));
function linkDeadlines(all) {
  const events = all.filter((e) => !e.dl);
  const words = new Map(events.map((e) => [e, new Set(keyWords(`${e.title} ${e.location?.name || ""} ${e.location?.city || ""}`))]));
  for (const d of all.filter((x) => x.dl)) {
    const want = catOfText(d.title);
    const key = keyWords(d.title.includes(":") ? d.title.slice(d.title.indexOf(":") + 1) : d.title);
    let best = null, top = 0;
    for (const e of events) {
      if (e.eDay < d.sDay || (want && e.cat !== want)) continue;
      const score = key.filter((w) => words.get(e).has(w)).length;
      if (score > top || (score && score === top && (e.multi > best.multi || (e.multi === best.multi && e.sDay < best.sDay)))) {
        best = e; top = score;
      }
    }
    d.forEv = best;
    d.cat = best ? best.cat : want || "other";
    if (best) best.dls.push(d);
  }
}
const dlShort = (t) => (t.includes(":") ? t.slice(t.indexOf(":") + 1).trim() : t);
const catLabel = (e) => (e.dl ? `Deadline · ${CATS[e.cat].label}` : CATS[e.cat].label);
const feeText = (f) => (/^free$/i.test(f) ? "Free" : `Fee ${f}`);
// a fee given as a range shows as its average: "€34–50" → "€42"
function feeOf(e) {
  if (!e.fee) return "";
  const m = /^(\D*?)(\d+(?:\.\d+)?)\s?[–-]\s?(\d+(?:\.\d+)?)(.*)$/.exec(e.fee);
  return m ? `${m[1]}${Math.round((+m[2] + +m[3]) / 2)}${m[4]}` : e.fee;
}

/* What a bar says: tag, city, fee, then the trip price. "Hørsholm, Denmark" → "Hørsholm". */
function shortCity(e) {
  const L = e.location;
  if (!L || !L.name) return e.bus || "";
  if (/^online$/i.test(L.name.trim())) return "Online";
  const c = (L.city || (L.name.includes(",") ? L.name : "")).split(",")[0].replace(/^near\s+/i, "").trim();
  return c || e.bus || L.name;
}
function shortName(e) { // Other events have no tag, so their own name leads: "(aGA26)", "YEHS – …", "SCARLET Vol. XVI – …"
  const ab = /\(([^\s()]{2,10})\)/.exec(e.title);
  return ab ? ab[1] : e.title.split(/\s[–—-]\s|:\s|\s\(/)[0].trim();
}
// the name a bar shows after its tag: the LBG hosting the event ("MW Barcelona", held in Olot), else the city
const placeOf = (e) => e.lbg || shortCity(e);
const tagOf = (e) => CATS[e.cat].short || shortName(e);
// every deadline for the event has passed: applications are closed
const dlPassed = (d) => (d.allDay ? d.eDay < TODAY : d.s.abs < nowAbs());
const isClosed = (e) => !e.dl && e.dls.length > 0 && e.dls.every(dlPassed);
// the next deadline still ahead for an event, and the time left: "8d", or "5h" on the last day
const dueAbs = (d) => (d.allDay ? (d.eDay + 1) * 1440 : d.s.abs);
const nextDl = (e) => e.dls.filter((d) => !dlPassed(d)).sort((a, b) => dueAbs(a) - dueAbs(b))[0] || null;
function timeLeft(d) {
  const m = dueAbs(d) - nowAbs();
  if (m >= 1440) { const n = Math.floor(m / 1440); return { short: `${n}d`, long: `${n} ${n === 1 ? "day" : "days"}` }; }
  const h = Math.max(1, Math.ceil(m / 60));
  return { short: `${h}h`, long: `${h} ${h === 1 ? "hour" : "hours"}` };
}

/* ---------- State ---------- */
/* The bottom bar. RM, CRS, MW, JAM and CE: all on at first; the first tap narrows to that one, later taps add
   or remove. Other, the flag and ⊘ (closed applications) are plain on/off switches; only the flag starts on. The flag shows the deadlines of
   the categories that are on; deadlines of Other events belong to Other and come with it. */
let picked = null;     // the main categories the reader picked, or null for all of them
let otherOn = false;
let deadlinesOn = true;
let closedOn = false; // ⊘: events whose applications have closed, for the categories that are on
const catOn = (k) => (k === "other" ? otherOn : picked ? picked.has(k) : true);
const shows = (e) => catOn(e.cat) && (!e.dl || e.cat === "other" || deadlinesOn) && (closedOn || !isClosed(e));
const todayInfo = info(TODAY);
/* Pages of the grid: page 0 is six weeks starting this week, so nothing past fills the screen; pages 1, 2, …
   are whole months after that. There is no going back past this week. */
const WEEK0 = TODAY - todayInfo.wd;
const NEXT0 = info(WEEK0 + 42); // the month page 1 shows
let page = 0;
const pageMonth = (k) => { const d = new Date(Date.UTC(NEXT0.y, NEXT0.m + k - 1, 1)); return { y: d.getUTCFullYear(), m: d.getUTCMonth() }; };
const pageStart = (k) => { if (!k) return WEEK0; const { y, m } = pageMonth(k), f = dayOf(y, m, 1); return f - info(f).wd; };
const pageOf = (day) => { const i = info(day); return day < WEEK0 + 42 ? 0 : i.y * 12 + i.m - (NEXT0.y * 12 + NEXT0.m) + 1; };
const pageHash = () => { if (!page) return ""; const { y, m } = pageMonth(page); return `#${y}-${pad(m + 1)}`; };
// past events stay off the calendar (the agenda can still show them on request)
const visible = (withPast = false) => EVENTS.filter((e) =>
  (withPast || e.eDay >= TODAY) && shows(e));

const hashMonth = /^#(\d{4})-(\d{2})$/.exec(location.hash);
if (hashMonth && +hashMonth[2] >= 1 && +hashMonth[2] <= 12) {
  page = Math.max(0, pageOf(dayOf(+hashMonth[1], +hashMonth[2] - 1, 1)));
}

/* The agenda (one scrolling list) is a sheet pulled up over the grid; #agenda opens it. */
let agendaOpen = false;
let showPast = false; // the agenda starts today unless the reader asks for earlier events

/* ---------- Event row (selected-day list) ---------- */
function timeCell(e, day) {
  const kind = !e.multi ? "single" : day === e.sDay ? "first" : day === e.eDay ? "last" : "middle";
  let big = "All day", small = "", word = true;
  if (kind === "single" && !e.allDay) {
    big = fmtTime(e.s.min);
    word = false;
    if (e.e && e.e.min !== null) small = `to ${fmtTime(e.e.min)}`;
    else if (e.dl) small = "Due";
  } else if (kind === "first" && !e.allDay) {
    big = fmtTime(e.s.min); small = "Starts"; word = false;
  } else if (kind === "last" && e.e && e.e.min !== null) {
    big = fmtTime(e.e.min); small = "Ends"; word = false;
  }
  return { kind, big, small, word };
}
const sortKeyOn = (e, day) => {
  const t = timeCell(e, day);
  if (t.word) return -1;
  return t.kind === "last" ? e.e.min : e.s.min;
};
function cityCountry(e) { // "Patras, Greece", "Online"; a venue name only when that's all there is
  const L = e.location;
  if (!L || !L.name) return e.bus || "";
  if (/^online$/i.test(L.name.trim())) return "Online";
  return L.city || L.name;
}
function fmtRange(a, b) { // "6–9 Nov", "30 Oct – 2 Nov", "6 Nov"
  const x = info(a), y = info(b);
  if (a === b) return `${x.d} ${MON[x.m]}`;
  return x.m === y.m ? `${x.d}–${y.d} ${MON[y.m]}` : `${x.d} ${MON[x.m]} – ${y.d} ${MON[y.m]}`;
}
function feeRange(e) { // the fee in euros as [low, high]; "€18/night" counts the event's nights
  if (!e.fee) return null;
  if (/^free$/i.test(e.fee)) return [0, 0];
  const m = /€\s?(\d+(?:\.\d+)?)(?:\s?[–-]\s?(\d+(?:\.\d+)?))?(\/night)?/.exec(e.fee);
  if (!m) return null;
  const n = m[3] ? Math.max(e.eDay - e.sDay, 1) : 1;
  return [+m[1] * n, +(m[2] ?? m[1]) * n];
}
function tripLine(e, t) { // the days are home to home
  const fee = feeRange(e);
  const sum = fee && fee[1] > 0
    ? `<span class="ev-sum">= ${euro(Math.round((fee[0] + fee[1]) / 2) + t.total)}</span>` : "";
  return `<span class="ev-trip">${svg(tripIcon(t), 14)}<span>${fmtRange(startOf(t.there).day, endOf(t.home).day)}</span>${priceTag(t.total)}${sum}</span>`;
}
const dlKind = (d) => (d.title.includes(":") ? d.title.slice(0, d.title.indexOf(":")) : d.title);
function evRow(e) {
  // the trip on the event's days, then the cheapest days when they save something worth mentioning
  const t = e.cancelled || isClosed(e) ? null : tripsOf(e); // no trips to plan once applications are closed
  const trips = !t ? [] : t.event.total - t.cheapest.total >= 5 ? [t.event, t.cheapest] : [t.event];
  const when = e.multi ? fmtRange(e.sDay, e.eDay)
    : e.allDay ? ""
    : e.dl ? `Due ${fmtTime(e.s.min)}`
    : e.e && e.e.min !== null ? `${fmtTime(e.s.min)}–${fmtTime(e.e.min)}` : fmtTime(e.s.min);
  const place = e.dl ? "" : cityCountry(e);
  const meta = [
    when && `<span>${when}</span>`,
    place && `<span>${svg("pin", 14)}${esc(place)}</span>`,
    e.fee && `<span>${esc(feeText(feeOf(e)))}</span>`,
  ].filter(Boolean);
  // a deadline points at its event; an event lists the deadlines still ahead (tap one to open it)
  const links = e.dl
    ? (e.forEv ? [`<span class="ev-dl tag-${e.forEv.cat}" data-open="${esc(e.forEv.id)}"><i class="sw"></i>${esc(e.forEv.title)}</span>`] : [])
    : e.dls.filter((d) => d.eDay >= TODAY).sort((p, q) => p.s.abs - q.s.abs).map((d) =>
        `<span class="ev-dl tag-${d.cat}" data-open="${esc(d.id)}">${svg("flag", 13)}${esc(dlKind(d))} · ${fmtDay(d.sDay)}</span>`);
  const cls = `ev-row tag-${e.cat}${e.dl ? " is-dl" : ""}${e.cancelled ? " is-cancelled" : ""}`;
  return `<button class="${cls}" type="button" data-id="${esc(e.id)}">
    <span class="ev-title">${e.dl ? svg("flag", 15) : ""}${isClosed(e) ? `<span class="ev-closed">Closed</span>` : ""}${esc(e.title)}${e.cancelled ? " (cancelled)" : ""}${e.isNew ? " " + NEW : ""}</span>
    ${meta.length ? `<span class="ev-meta">${meta.join("")}</span>` : ""}
    ${trips.length ? `<span class="ev-trips">${trips.map((t) => tripLine(e, t)).join("")}</span>` : ""}
    ${links.length ? `<span class="ev-dls">${links.join("")}</span>` : ""}
  </button>`;
}
const onDay = (evs, day) =>
  evs.filter((e) => e.sDay <= day && e.eDay >= day).sort((a, b) => sortKeyOn(a, day) - sortKeyOn(b, day));

/* ---------- Month ----------
   The grid fills the screen. Each week fits as many lanes of bars as its row has room for (bars get thinner
   on short screens so at least four fit); a day with more says "+N" beside its date. */
function weekBars(evs, w0, lanes) {
  const w1 = w0 + 6;
  const items = evs
    .filter((e) => e.sDay <= w1 && e.eDay >= w0)
    .map((e) => ({ e, a: Math.max(e.sDay, w0) - w0, b: Math.min(e.eDay, w1) - w0 }))
    .sort((p, q) => p.e.dl - q.e.dl || p.a - q.a || (q.b - q.a) - (p.b - p.a) || q.e.multi - p.e.multi || q.e.allDay - p.e.allDay || p.e.s.abs - q.e.s.abs);
  const occ = [];
  for (const it of items) {
    let lane = 0;
    for (;;) {
      occ[lane] ??= Array(7).fill(false);
      let free = true;
      for (let c = it.a; c <= it.b; c++) if (occ[lane][c]) { free = false; break; }
      if (free) break;
      lane++;
    }
    for (let c = it.a; c <= it.b; c++) occ[lane][c] = true;
    it.lane = lane;
  }
  const hidden = Array(7).fill(0);
  let bars = "";
  for (const it of items) {
    if (it.lane >= lanes) { for (let c = it.a; c <= it.b; c++) hidden[c]++; continue; }
    bars += monthItem(it, w0);
  }
  return { bars, hidden };
}
function monthTitle(pg) {
  const pm = pg ? pageMonth(pg) : null, g0 = pageStart(pg), a = info(g0), z = info(g0 + 41);
  return pm ? `${MON[pm.m].toUpperCase()} ${pm.y}`
    : a.m === z.m ? `${MON[a.m].toUpperCase()} ${a.y}` : `${MON[a.m].toUpperCase()} – ${MON[z.m].toUpperCase()} ${z.y}`;
}
const setTitle = () => { document.getElementById("top-nav").innerHTML = `<h2 aria-live="polite">${monthTitle(page)}</h2>`; };
function renderMonth() {
  const view = document.getElementById("view");
  linkOn = null;
  monthSlides.finish();
  setTitle();
  view.innerHTML = "";
  monthGrid(page, view);
}
/* Page pg of the grid, put into host (so it can be measured) and filled: as many lanes as fit, "+N" for the rest. */
function monthGrid(pg, host) {
  const pm = pg ? pageMonth(pg) : null; // null: the rolling first page
  const g0 = pageStart(pg);
  let weeks = "";
  for (let w = 0; w < 6; w++) {
    let days = "";
    for (let c = 0; c < 7; c++) {
      const d = g0 + w * 7 + c, i = info(d);
      const cls = ["md", pm && i.m !== pm.m && "out", c >= 5 && "wkend", d === TODAY && "today", d < TODAY && "past"].filter(Boolean).join(" ");
      const num = i.d === 1 && !pm ? `${i.d} ${MON[i.m].toUpperCase()}` : i.d; // on the rolling page, mark where a month starts
      days += `<button class="${cls}" type="button" data-day="${d}" aria-label="${fmtDayLong(d)}"><span class="md-num">${num}</span></button>`;
    }
    weeks += `<div class="mw"><div class="mw-days">${days}</div><div class="mw-items"></div></div>`;
  }
  const wd = WD.map((n) => `<span><span class="long">${n}</span><span class="short">${n[0]}</span></span>`).join("");
  const tmp = document.createElement("div");
  tmp.innerHTML = `<div class="mgrid"><div class="m-wd">${wd}</div>${weeks}</div>`;
  const grid = tmp.firstElementChild;
  host.append(grid);
  const rows = grid.querySelectorAll(".mw-items");
  const h = rows[0].clientHeight, gap = parseFloat(getComputedStyle(rows[0]).rowGap) || 0;
  const lane = Math.max(12, Math.min(parseFloat(getComputedStyle(grid).getPropertyValue("--lane")) || 21, Math.floor((h + gap) / 4) - gap));
  grid.style.setProperty("--lane", `${lane}px`);
  grid.classList.toggle("dense", lane < 15);
  const lanes = Math.max(1, Math.floor((h + gap) / (lane + gap)));
  const evs = visible();
  rows.forEach((el, w) => {
    const { bars, hidden } = weekBars(evs, g0 + w * 7, lanes);
    el.innerHTML = bars;
    const days = el.previousElementSibling.children;
    hidden.forEach((n, c) => {
      if (!n) return;
      days[c].insertAdjacentHTML("beforeend", `<span class="md-more" aria-hidden="true">+${n}</span>`);
      days[c].setAttribute("aria-label", `${days[c].getAttribute("aria-label")}, ${n} more`);
    });
  });
  fitTickers(grid);
  return grid;
}

/* Pointing at a bar (or tabbing to it) links an event with its deadlines: they stay lit and get a ring,
   everything else on the grid fades. Only when at least two of them are on the page. */
let linkOn = null;
function showLink(id) {
  if (id === linkOn) return;
  linkOn = id;
  const grid = document.querySelector("#view .mgrid");
  if (!grid) return;
  grid.querySelectorAll(".mi.linked").forEach((x) => x.classList.remove("linked"));
  const e = id ? BY_ID[id] : null, ev = e && (e.dl ? e.forEv : e);
  const ids = new Set(ev ? [ev.id, ...ev.dls.map((d) => d.id)] : []);
  const bars = [...grid.querySelectorAll(".mi[data-id]")].filter((x) => ids.has(x.dataset.id));
  const on = new Set(bars.map((x) => x.dataset.id)).size > 1;
  if (on) bars.forEach((x) => x.classList.add("linked"));
  grid.classList.toggle("linking", on);
}
{
  const view = document.getElementById("view");
  view.addEventListener("pointerover", (ev) => { if (ev.pointerType === "mouse") showLink(ev.target.closest(".mi[data-id]")?.dataset.id || null); });
  view.addEventListener("pointerleave", () => showLink(null));
  view.addEventListener("focusin", (ev) => { const b = ev.target.closest(".mi[data-id]"); showLink(b && b.matches(":focus-visible") ? b.dataset.id : null); });
  view.addEventListener("focusout", () => showLink(null));
}

/* Text that doesn't fit its bar scrolls sideways, like the display on a train: two copies side by side,
   moved left by one copy's width so the loop is seamless. Reduced motion keeps it still and cut off. */
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const TICK_SPEED = 30; // px per second
function fitTickers(root) {
  if (calm.matches) return;
  for (const run of root.querySelectorAll(".mi-run")) {
    const txt = run.firstElementChild;
    if (txt.scrollWidth <= run.clientWidth + 1) continue;
    run.parentElement.classList.add("tick");
    const copy = txt.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    const track = document.createElement("span");
    track.className = "mi-track";
    track.append(txt, copy);
    run.append(track);
    const d = txt.offsetWidth;
    track.style.setProperty("--d", `${d}px`);
    track.style.animationDuration = `${(d / TICK_SPEED / 0.75).toFixed(1)}s`; // a quarter of each loop rests at the start
  }
}

const priceKey = () => (TIER_CUTS
  ? `<p class="m-legend price-key">Trip prices<span class="keys"><span class="key tier-cheap">cheap</span><span class="key tier-mid">mid</span><span class="key tier-dear">pricey</span></span></p>`
  : "");

/* ---------- Agenda ---------- */
function renderAgenda() {
  const evs = visible(showPast);
  // each event once: on its first day, or under today while it is running
  const groups = new Map();
  for (const e of evs) {
    if (!showPast && e.eDay < TODAY) continue;
    const day = !showPast && e.sDay < TODAY ? TODAY : e.sDay;
    if (!groups.has(day)) groups.set(day, []);
    groups.get(day).push(e);
  }
  if (evs.length && !groups.has(TODAY)) groups.set(TODAY, []); // today is always there to find your place
  let body = "", month = null;
  for (const d of [...groups.keys()].sort((a, b) => a - b)) {
    const i = info(d);
    if (i.y * 12 + i.m !== month) {
      month = i.y * 12 + i.m;
      body += `<h3 class="ag-month">${MON[i.m].toUpperCase()} ${i.y}</h3>`;
    }
    const list = groups.get(d).sort((a, b) => a.dl - b.dl || sortKeyOn(a, d) - sortKeyOn(b, d));
    body += `<section class="ag-day${d === TODAY ? " today" : d < TODAY ? " past" : ""}" id="ag-${d}" aria-label="${fmtDayLong(d)}">
      <div class="ag-date"><b>${i.d}</b><span>${WD[i.wd]}</span>${d === TODAY ? "<em>Today</em>" : ""}</div>
      ${list.length ? `<div class="ev-list">${list.map((e) => evRow(e)).join("")}</div>` : `<p class="ag-none">Nothing today.</p>`}
    </section>`;
  }
  const empty = !EVENTS.length
    ? `<p class="m-legend">No events yet. They appear here when BEST International emails arrive.</p>`
    : !evs.length ? `<p class="m-legend">No events match these categories. <button class="linkbtn" type="button" data-showall>Reset categories</button></p>` : "";
  document.getElementById("ag-scroll").innerHTML = `<div class="ag">
    ${empty || `${showPast ? "" : `<button class="linkbtn ag-past" type="button" data-past>Show past events</button>`}
    <div class="ag-list">${body}</div>
    <p class="m-legend">That's everything announced so far.</p>`}
    ${priceKey()}${statusHtml()}
  </div>`;
}
const agendaEl = document.getElementById("agenda"), agScroll = document.getElementById("ag-scroll"), grip = document.getElementById("grip");
function setAgenda(open) {
  if (open === agendaOpen) return;
  agendaOpen = open;
  if (open) { renderAgenda(); agScroll.scrollTop = 0; }
  agendaEl.classList.toggle("open", open);
  agScroll.inert = !open;
  grip.setAttribute("aria-expanded", String(open));
  grip.setAttribute("aria-label", open ? "Close the agenda" : "Open the agenda");
  try { history.replaceState(null, "", open ? "#agenda" : pageHash() || location.pathname); } catch {}
}
const scrollToToday = () => document.getElementById(`ag-${TODAY}`)?.scrollIntoView({ behavior: "smooth", block: "start" });

const tripFare = (e) => (e.cancelled || isClosed(e) ? null : tripsOf(e)?.event.total ?? null); // on the event's days
function barText(e) {
  if (e.dl) { // a deadline names the event it belongs to, in that event's colour
    const f = e.forEv;
    const what = f ? [`<b>${esc(tagOf(f))}</b>`, placeOf(f) && `<span>${esc(placeOf(f))}</span>`] : [`<span>${esc(dlShort(e.title))}</span>`];
    return svg("flag", 11) + what.filter(Boolean).join("");
  }
  const fare = tripFare(e), tier = tierOf(fare), city = placeOf(e);
  if (isClosed(e)) {
    const words = [`<b>${esc(tagOf(e))}</b>`, city && esc(city), e.fee && esc(feeOf(e))].filter(Boolean).join("&ensp;");
    return `${svg("ban", 11)}<span class="x">${words}</span>`;
  }
  const due = nextDl(e), left = due && timeLeft(due);
  return [
    `<b>${esc(tagOf(e))}</b>`,
    city && `<span>${esc(city)}</span>`,
    left && `<span class="mi-due">${svg("flag", 10)}${left.short}</span>`,
    e.fee && `<span class="mi-fee">${esc(feeOf(e))}</span>`,
    fare != null && `<span class="mi-p${tier ? " tier-" + tier : ""}">${svg(tripIcon(tripsOf(e).event), 11)}€${Math.round(fare)}</span>`,
  ].filter(Boolean).join("");
}
function monthItem(it, w0) {
  const e = it.e;
  const fare = tripFare(e);
  const tier = tierOf(fare);
  const contL = e.sDay < w0 + it.a, contR = e.eDay > w0 + it.b;
  const pos = `grid-column:${it.a + 1}/${it.b + 2};grid-row:${it.lane + 1}`;
  const when = e.allDay ? fmtDay(e.sDay) : `${fmtDay(e.sDay)} ${fmtTime(e.s.min)}`;
  const due = !e.dl && !e.cancelled && nextDl(e);
  const label = `${catLabel(e)}${e.cancelled ? ", cancelled" : ""}${isClosed(e) ? ", applications closed" : ""}: ${e.title}, ${when}${due ? `, ${dlKind(due).toLowerCase()} in ${timeLeft(due).long}` : ""}${e.fee ? `, ${feeText(feeOf(e)).toLowerCase()}` : ""}` +
    `${fare != null ? `, trip ${euro(fare)}${tier ? ` (${TIER_WORD[tier]})` : ""}` : ""}`;
  const cls = ["mi", `tag-${e.cat}`, e.dl && "dl", contL && "cont-l", contR && "cont-r", e.cancelled && "is-cancelled", isClosed(e) && "is-closed"].filter(Boolean).join(" ");
  return `<button class="${cls}" type="button" style="${pos}" data-id="${esc(e.id)}" aria-label="${esc(label)}"><span class="mi-run"><span class="mi-txt">${barText(e)}</span></span></button>`;
}

/* ---------- Detail drawer ---------- */
const drawer = document.getElementById("drawer");
const scrim = document.getElementById("scrim");
document.getElementById("dr-close").innerHTML = svg("close");
let lastFocus = null;

function lengthNote(e) {
  if (!e.e) return "";
  if (e.multi && (e.allDay || e.e.min === null)) return `${e.eDay - e.sDay + 1} days`;
  const mins = e.e.abs - e.s.abs;
  if (mins <= 0) return "";
  if (mins >= 1440) return `${e.eDay - e.sDay + 1} days`;
  const h = Math.floor(mins / 60), m = mins % 60;
  return [h ? `${h}h` : "", m ? `${m}m` : ""].filter(Boolean).join(" ");
}
function whenHtml(e) {
  const len = lengthNote(e);
  const note = len ? `<p class="note">${len}</p>` : "";
  if (!e.multi) {
    if (e.allDay) return `<div class="when-one"><span class="lbl">When</span><b>${fmtDayLong(e.sDay)}</b><span>All day</span></div>`;
    if (!e.e && e.dl) {
      return `<div class="when-one"><span class="lbl">Due</span><b>${fmtDayLong(e.sDay)}</b><span class="mono">${fmtTime(e.s.min)}</span></div>`;
    }
    const range = e.e && e.e.min !== null ? `${fmtTime(e.s.min)} – ${fmtTime(e.e.min)}` : fmtTime(e.s.min);
    return `<div class="when-one"><span class="lbl">When</span><b>${fmtDayLong(e.sDay)}</b><span class="mono">${range}</span></div>${note}`;
  }
  const endDay = e.e && e.e.min !== null ? e.e.day : e.eDay;
  const sT = e.allDay ? "" : `<span class="mono">${fmtTime(e.s.min)}</span>`;
  const eT = e.e && e.e.min !== null ? `<span class="mono">${fmtTime(e.e.min)}</span>` : "";
  return `<div class="when">
      <div><span class="lbl">Starts</span><b>${fmtDay(e.sDay)}</b>${sT}</div>
      <div class="arrow" aria-hidden="true">→</div>
      <div class="r"><span class="lbl">Ends</span><b>${fmtDay(endDay)}</b>${eT}</div>
    </div>${note}`;
}
function safeUrl(u) {
  try {
    const url = new URL(u);
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}
function fmtReceived(r) {
  const when = r.day === TODAY ? "Today" : r.day === TODAY - 1 ? "Yesterday" : fmtDay(r.day);
  return `${when}, ${fmtTime(r.min)}`;
}

/* ---------- Getting there (data/flights.json) ----------
   Every event lists the days you could arrive ("there") and the days you could head home ("home"), each with
   up to three options, cheapest first. The two directions are separate tickets, so a trip is any way there
   with any way home that leaves after you've arrived. */
const euro = (n) => "€" + (Math.round(n * 100) / 100).toFixed(2).replace(/\.00$/, "");
const SELLER = { ryanair: "Ryanair", wizz: "Wizz Air", easyjet: "easyJet", kiwi: "Kiwi.com" };
const AIRLINE_SITE = { // airlines whose own prices we can't look up
  "Pegasus": "https://www.flypgs.com/", "Volotea": "https://www.volotea.com/en/", "Vueling": "https://www.vueling.com/en",
  "Croatia Airlines": "https://www.croatiaairlines.com/", "Air Serbia": "https://www.airserbia.com/", "Turkish Airlines": "https://www.turkishairlines.com/",
  "Aeroitalia": "https://www.aeroitalia.com/", "Air France": "https://www.airfrance.com/", "Lufthansa": "https://www.lufthansa.com/", "Austrian Airlines": "https://www.austrian.com/",
};
const wall = (w) => w.day * 1440 + w.min;
const timedSteps = (leg) =>
  (leg?.steps || []).filter((s) => s.kind !== "transfer")
    .map((s) => ({ s, a: parseWhen(s.dep), b: parseWhen(s.arr) }))
    .filter((x) => x.a && x.b && x.a.min !== null && x.b.min !== null);
const startOf = (leg) => timedSteps(leg)[0].a;
const endOf = (leg) => timedSteps(leg).at(-1).b;
const fits = (there, home) => wall(startOf(home)) > wall(endOf(there));
const flies = (leg) => leg.steps.some((s) => s.kind === "flight");
const tripIcon = (t) => (flies(t.there) || flies(t.home) ? "plane" : "bus");

let TRIPS = new Map(); // event id → { event, cheapest }, worked out once per load
function readDays(list) { // [{ day: "2027-04-14", options }] → day numbers, and only options with usable times
  return (Array.isArray(list) ? list : [])
    .map((d) => ({ day: parseWhen(d.day)?.day, options: (d.options || []).filter((o) => typeof o.total === "number" && timedSteps(o).length) }))
    .filter((d) => d.day != null);
}
/* The trip on the event's own days (or the nearest days that have one), and the cheapest trip on any days */
function tripsOf(e) {
  if (TRIPS.has(e.id)) return TRIPS.get(e.id);
  const f = FLIGHTS[e.id], all = [];
  for (const a of f?.there || []) for (const b of f?.home || []) {
    a.options.forEach((there, i) => b.options.forEach((home, k) => {
      if (!fits(there, home)) return;
      all.push({ there, home, total: there.total + home.total, off: Math.abs(a.day - e.sDay) + Math.abs(b.day - e.eDay),
        pick: { there: [a.day, i], home: [b.day, k] } });
    }));
  }
  const first = (...by) => all.reduce((m, t) => { for (const k of by) if (t[k] !== m[k]) return t[k] < m[k] ? t : m; return m; }, all[0]);
  const trips = all.length ? { event: first("off", "total"), cheapest: first("total", "off") } : null;
  TRIPS.set(e.id, trips);
  return trips;
}

/* Price colours: every trip price is compared with the other events' trips.
   Cheapest third green, middle third yellow, priciest third red. */
const TIER_WORD = { cheap: "cheap", mid: "mid-priced", dear: "pricey" };
let TIER_CUTS = null; // [top of the cheap third, top of the middle third], or null when too few prices
function computeTiers() {
  const ref = Object.keys(FLIGHTS)
    .filter((id) => BY_ID[id] && !BY_ID[id].cancelled)
    .map((id) => tripsOf(BY_ID[id])?.event.total)
    .filter((n) => typeof n === "number")
    .sort((a, b) => a - b);
  const n = ref.length;
  TIER_CUTS = n >= 3 ? [ref[Math.ceil(n / 3) - 1], ref[Math.ceil((2 * n) / 3) - 1]] : null;
}
const tierOf = (n) => (!TIER_CUTS || typeof n !== "number" ? "" : n <= TIER_CUTS[0] ? "cheap" : n <= TIER_CUTS[1] ? "mid" : "dear");
function priceTag(n) {
  const t = tierOf(n);
  if (!t) return `<b class="price">${euro(n)}</b>`;
  return `<b class="price tier-${t}" title="${TIER_WORD[t]} compared with the other events' trips">${euro(n)}<span class="vh"> (${TIER_WORD[t]})</span></b>`;
}

/* ---------- Travel line: riding, waiting, riding, drawn to scale ----------
   dep/arr are local clock times where each step happens. Waits are always measured in one place, so
   they are exact; flights use their real air time ("minutes") because their two ends can be in different
   time zones. A connecting flight is drawn as its parts, with the wait between them. */
const fmtDur = (min) => {
  const h = Math.floor(min / 60), m = Math.round(min % 60);
  return h ? (m ? `${h}h ${pad(m)}m` : `${h}h`) : `${m}m`;
};
function overnight(a, b) { // does the local span a..b touch 00:00–06:00?
  for (let d = Math.floor(a / 1440); d <= Math.floor(b / 1440); d++) if (d * 1440 < b && d * 1440 + 360 > a) return true;
  return false;
}
function legSegments(leg) {
  const segs = [];
  let prev = null;
  for (const { s, a, b } of timedSteps(leg)) {
    const parts = s.kind === "flight" && s.parts?.length > 1
      ? s.parts.map((p) => ({ a: parseWhen(p.dep), b: parseWhen(p.arr), real: p.minutes }))
      : [{ a, b, real: s.minutes, approx: s.kind === "flight" && (typeof s.minutes !== "number" || s.approxArrival) }];
    for (const p of parts) {
      if (prev && wall(p.a) > wall(prev)) {
        segs.push({ kind: overnight(wall(prev), wall(p.a)) ? "night" : "wait", min: wall(p.a) - wall(prev), a: prev, b: p.a });
      }
      segs.push({ kind: s.kind === "flight" ? "flight" : "bus", min: Math.max(p.real ?? wall(p.b) - wall(p.a), 0), a: p.a, b: p.b, approx: p.approx });
      prev = p.b;
    }
  }
  return segs;
}
const SEG = { bus: ["Bus", "bus"], flight: ["Flight", "plane"], wait: ["Wait"], night: ["Overnight wait", "moon"] };
function lineHtml(leg) {
  const segs = legSegments(leg);
  if (segs.length < 2) return ""; // one ride: the line above says it all
  const dur = (g) => (g.approx ? "≈" : "") + fmtDur(g.min);
  const bar = segs.map((g) =>
    `<i class="seg ${g.kind}" style="flex-grow:${Math.max(g.min, 1)}" title="${SEG[g.kind][0]} ${fmtTime(g.a.min)}–${fmtTime(g.b.min)} (${dur(g)})">${SEG[g.kind][1] ? svg(SEG[g.kind][1], 12) : ""}<span>${dur(g)}</span></i>`).join("");
  return `<div class="tl-bar" aria-hidden="true">${bar}</div><p class="vh">${segs.map((g) => `${SEG[g.kind][0]} ${dur(g)}`).join(", ")}</p>`;
}

/* ---------- One way of getting there or home ---------- */
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
/* "20:45", or "Tue 20:45" when the journey runs over midnight */
const stamp = (w, days) => `${days ? WD[info(w.day).wd] + " " : ""}${fmtTime(w.min)}`;
const crossesMidnight = (leg) => startOf(leg).day !== endOf(leg).day;
const cityOf = (city, name, code) => city || name || code;
function howText(leg, way) { // "bus, then flight from Venice"
  const flights = leg.steps.filter((s) => s.kind === "flight"), bus = leg.steps.find((s) => s.kind === "bus");
  if (!flights.length) return bus.changes ? `bus with ${plural(bus.changes, "change")}` : "direct bus";
  if (flights.length > 1) return `two flights via ${cityOf(flights[0].toCity, flights[0].toName, leg.airportName)}`;
  const stops = flights[0].via?.length || 0;
  const flight = stops ? `flight with ${plural(stops, "stop")}` : bus ? "flight" : "direct flight";
  if (!bus) return flight;
  return way === "there" ? `bus, then ${flight} from ${leg.airportName}` : `${flight} to ${leg.airportName}, then bus`;
}
/* Kiwi often charges a little more than the airline, so its flights point to the airline's own site too.
   Not for Ryanair, Wizz Air and easyJet (the price finder already took the cheaper of the two), nor when
   two airlines are combined (only Kiwi sells those as one booking). */
function ownSiteHtml(s) {
  const [name, other] = new Set(s.carriers || []);
  if (!name || other || (s.source && s.source !== "kiwi") || /^(Ryanair|Wizz|easyJet)/i.test(name)) return "";
  const words = `${esc(name)}${/Airlines$/.test(name) ? "'" : "'s"} own site`, site = AIRLINE_SITE[name];
  return `<small class="own">Often a few euros cheaper on ${site ? `<a href="${site}" target="_blank" rel="noopener">${words}</a>` : words}</small>`;
}
function stepHtml(s, days) {
  const flight = s.kind === "flight", a = parseWhen(s.dep), b = parseWhen(s.arr);
  if (!a || !b) return "";
  const stops = flight ? (s.parts || []).slice(0, -1).map((p, i) => {
    const wait = wall(parseWhen(s.parts[i + 1].dep)) - wall(parseWhen(p.arr));
    return `change in ${cityOf(p.toCity, p.toName, p.to)} (${fmtDur(wait)})`;
  }) : [];
  const airline = (s.carriers || []).join(" + "), seller = SELLER[s.source] || "Kiwi.com";
  const by = flight
    ? [airline === seller ? airline : `${airline}, sold by ${seller}`, ...(stops.length ? stops : s.via?.length ? [`via ${s.via.join(", ")}`] : [])]
    : ["FlixBus", s.changes ? plural(s.changes, "change") : ""];
  const url = s.url ? safeUrl(s.url) : null;
  const place = (city, name, code) => esc(cityOf(city, name, code) === code ? code : `${cityOf(city, name)} (${code})`);
  return `<li class="st">${svg(flight ? "plane" : "bus", 16)}
    <div>
      <p><b>${stamp(a, days)}</b> <span>${flight ? place(s.fromCity, s.fromName, s.from) : esc(s.from)}</span></p>
      <p><b>${s.approxArrival ? "≈" : ""}${stamp(b, days)}</b> <span>${flight ? place(s.toCity, s.toName, s.to) : esc(s.to)}</span></p>
      <small>${esc(by.filter(Boolean).join(", "))}</small>
    </div>
    ${url ? `<a class="book" href="${esc(url.href)}" target="_blank" rel="noopener" aria-label="Book the ${flight ? "flight" : "bus"}, ${euro(s.price)}, opens ${esc(flight ? seller : "FlixBus")}">Book ${euro(s.price)}</a>` : `<span class="st-p">${euro(s.price)}</span>`}
    ${flight ? ownSiteHtml(s) : ""}
  </li>`;
}
function groundHtml(text, minutes, price) {
  return `<li class="st ground">${svg("car", 16)}<div><small>${esc(text)}, ${minutes} min</small></div>${price ? `<span class="st-p">${euro(price)}</span>` : ""}</li>`;
}
function stepsHtml(leg, way) {
  const days = crossesMidnight(leg);
  return `<ol class="steps">${leg.steps.map((s) => {
    if (s.kind === "transfer") return groundHtml(way === "there" ? "Home to Zagreb airport" : "Zagreb airport to home", s.minutes, s.price);
    const row = stepHtml(s, days);
    if (s.kind !== "bus" || !s.transfer) return row;
    return way === "there" ? row + groundHtml("Bus stop to the terminal", s.transfer.minutes, s.transfer.price)
      : groundHtml("Terminal to the bus stop", s.transfer.minutes, s.transfer.price) + row;
  }).join("")}</ol>`;
}
function optionHtml(leg, way, i, on, alone) {
  const days = crossesMidnight(leg);
  const head = `<span class="opt-t">${stamp(startOf(leg), days)}<i aria-hidden="true">–</i><span class="vh"> to </span>${stamp(endOf(leg), days)}</span>
    <span class="opt-p">${euro(leg.total)}</span>
    <span class="opt-how">${fmtDur(leg.minutes)}, ${esc(howText(leg, way))}</span>`;
  return `<div class="opt${on ? " is-on" : ""}">
    ${alone ? `<div class="opt-head">${head}</div>` : `<button class="opt-head" type="button" data-trip="${way}:opt:${i}" aria-pressed="${on}"><i class="dot" aria-hidden="true"></i>${head}</button>`}
    ${on ? `<div class="opt-body">${lineHtml(leg)}${stepsHtml(leg, way)}</div>` : ""}
  </div>`;
}

/* ---------- Choosing the days ----------
   A strip of four calendar days for each direction, with the event's own bar running over the days it's on. */
let pick = null; // the open event's choice: { id, there: [day, option index], home: [day, option index] }
const optionOf = (f, way) => f[way].find((d) => d.day === pick[way][0])?.options[pick[way][1]];
function choose(f, way, day, i) {
  pick[way] = [day, i];
  if (way === "home") return;
  const there = optionOf(f, "there");
  if (fits(there, optionOf(f, "home"))) return;
  for (const d of f.home) { // arriving later than the way home leaves: take the first way home that still works
    const k = d.options.findIndex((o) => fits(there, o));
    if (k >= 0) { pick.home = [d.day, k]; return; }
  }
}
function stripHtml(e, f, way) {
  const list = f[way], there = optionOf(f, "there");
  const usable = (d) => (way === "home" ? d.options.filter((o) => fits(there, o)) : d.options.filter((o) => f.home.some((h) => h.options.some((x) => fits(o, x)))));
  const from = list.map((d) => Math.min(...usable(d).map((o) => o.total)));
  const lows = from.filter(Number.isFinite), low = Math.min(...lows), varied = Math.max(...lows) - low >= 1;
  const on = list.map((d, i) => (d.day >= e.sDay && d.day <= e.eDay ? i : -1)).filter((i) => i >= 0);
  const cells = list.map((d, i) => {
    const x = info(d.day), ok = Number.isFinite(from[i]), first = i === 0 || x.d === 1;
    const why = d.options.length ? "before you arrive" : "nothing found";
    return `<button class="day" type="button" data-trip="${way}:day:${d.day}" aria-pressed="${d.day === pick[way][0]}"${ok ? "" : " disabled"}
      aria-label="${way === "there" ? "Arrive" : "Leave"} ${fmtDay(d.day)}, ${ok ? `from ${euro(from[i])}` : why}">
      <span>${WD[x.wd]}</span><b>${x.d}${first ? `<small>${MON[x.m]}</small>` : ""}</b>
      <em${ok && varied && from[i] - low < 1 ? ' class="low"' : ""}>${ok ? `€${Math.round(from[i])}` : "–"}</em></button>`;
  }).join("");
  const word = e.sDay === e.eDay ? "Event" : way === "there" ? "Event starts" : "Event ends";
  const bar = on.length
    ? `<i class="strip-ev${e.sDay >= list[0].day ? " starts" : ""}${e.eDay <= list.at(-1).day ? " ends" : ""}" style="grid-column:${on[0] + 1}/${on.at(-1) + 2}" aria-hidden="true">${word}</i>` : "";
  return `<div class="strip ${way}">${bar}${cells}</div>`;
}
function wayHtml(e, f, way) {
  const [day, at] = pick[way], there = optionOf(f, "there");
  const options = f[way].find((d) => d.day === day).options.map((leg, i) => [leg, i]).filter(([leg]) => way === "there" || fits(there, leg));
  return `<div class="way" role="group" aria-label="${way === "there" ? "Getting there" : "Going home"}">
    <h4>${way === "there" ? "Arrive" : "Leave"} <span>${fmtDay(day)}</span></h4>
    ${stripHtml(e, f, way)}
    <div class="opts">${options.map(([leg, i]) => optionHtml(leg, way, i, i === at, options.length === 1)).join("")}</div>
  </div>`;
}
function presetsHtml(e, trips, total) { // jump between the event's own days and the cheapest ones
  const { event, cheapest } = trips;
  if (event.total - cheapest.total < 1) return "";
  const same = (t) => String([t.pick.there, t.pick.home]) === String([pick.there, pick.home]);
  const button = (t, key, word) =>
    `<button type="button" data-trip="preset:${key}" aria-pressed="${same(t)}"><span>${word}</span><b>€${Math.round(t.total)}</b></button>`;
  return `<div class="presets">${button(event, "event", event.off ? "Closest days" : "Event days")}${button(cheapest, "cheapest", "Cheapest days")}</div>`;
}
function tripInner(e) {
  const f = FLIGHTS[e.id], trips = tripsOf(e);
  const checked = parseWhen(f.searchedAt);
  const when = checked && checked.min !== null ? `Prices checked ${ago(checked.abs)}` : "Prices";
  const head = `<h3 class="trip-head">${svg(trips ? tripIcon(trips.event) : "plane", 16)} Getting there from Zagreb</h3>`;
  if (!trips) return `${head}<p class="trip-note">Nothing found for these days yet. ${when === "Prices" ? "" : when + ". "}They're searched again every night.</p>`;
  const there = optionOf(f, "there"), home = optionOf(f, "home"), total = there.total + home.total;
  const at = (w) => `${fmtDay(w.day)}, ${fmtTime(w.min)}`;
  return `${head}
    <div class="trip-sum">${priceTag(total)}<dl><dt>Out</dt><dd>${at(startOf(there))}</dd><dt>Back</dt><dd>${at(endOf(home))}</dd></dl></div>
    ${presetsHtml(e, trips, total)}
    ${wayHtml(e, f, "there")}
    ${wayHtml(e, f, "home")}
    <p class="trip-note">${when}, for one person with a small bag. They change quickly, so check before you pay. Every bus and flight is its own ticket and won't wait if the one before is late. The last stretch to the venue isn't included.${f.missed ? " Some flight searches got no answer this time, so there may be something cheaper." : ""}</p>`;
}
function flightsHtml(e) {
  if (!FLIGHTS[e.id] || e.cancelled) return "";
  const trips = tripsOf(e);
  pick = trips && { id: e.id, there: [...trips.event.pick.there], home: [...trips.event.pick.home] };
  return `<section class="trip" id="trip" aria-live="off">${tripInner(e)}</section>`;
}
document.getElementById("drawer").addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-trip]");
  if (!b || !pick) return;
  const e = BY_ID[pick.id], f = FLIGHTS[pick.id], [way, kind, value] = b.dataset.trip.split(":");
  if (way === "preset") {
    const t = tripsOf(e)[kind];
    pick = { id: e.id, there: [...t.pick.there], home: [...t.pick.home] };
  } else if (kind === "day") {
    const d = f[way].find((x) => x.day === +value), there = optionOf(f, "there");
    const i = d.options.findIndex((o) => (way === "home" ? fits(there, o) : f.home.some((h) => h.options.some((x) => fits(o, x)))));
    choose(f, way, d.day, i);
  } else {
    choose(f, way, pick[way][0], +value);
  }
  const section = document.getElementById("trip");
  section.innerHTML = tripInner(e);
  fitBars(section);
  section.querySelector(`[data-trip="${b.dataset.trip}"]`)?.focus({ preventScroll: true });
});

function openEvent(id) {
  const e = BY_ID[id];
  if (!e) return;
  sheetDay = null;
  daySlides.finish();
  drawer.classList.remove("is-day");
  lastFocus = document.activeElement;
  const L = e.location;
  let where = "";
  if (L && L.name) {
    const sub = [L.address, L.city].filter(Boolean).join(", ");
    const online = /^online$/i.test(L.name.trim());
    const maps = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent([L.name, L.address, L.city].filter(Boolean).join(", "));
    where = `<div><dt class="lbl">Where</dt><dd><span>${esc(L.name)}</span>${sub ? `<span class="muted">${esc(sub)}</span>` : ""}${online ? "" : `<a href="${esc(maps)}" target="_blank" rel="noopener">Open in Maps ${svg("ext", 14)}</a>`}</dd></div>`;
  }
  const fee = e.fee ? `<div><dt class="lbl">Fee</dt><dd>${esc(feeOf(e))}${feeOf(e) !== e.fee ? `<span class="muted">average of ${esc(e.fee)}</span>` : ""}</dd></div>` : "";
  const url = e.url ? safeUrl(e.url) : null;
  const link = url ? `<div><dt class="lbl">Link</dt><dd><a href="${esc(url.href)}" target="_blank" rel="noopener">Open link ${svg("ext", 14)}</a><span class="muted">${esc(url.hostname)}</span></dd></div>` : "";
  const linked = e.dl && e.forEv
    ? `<div><dt class="lbl">For</dt><dd><button class="evlink tag-${e.forEv.cat}" type="button" data-open="${esc(e.forEv.id)}"><i class="sw"></i>${esc(e.forEv.title)}</button><span class="muted">${fmtDay(e.forEv.sDay)}</span></dd></div>`
    : !e.dl && e.dls.length
      ? `<div><dt class="lbl">Deadlines</dt><dd class="dl-list">${e.dls.slice().sort((a, b) => a.s.abs - b.s.abs).map((d) =>
          `<button class="evlink tag-${d.cat}${d.eDay < TODAY ? " past" : ""}" type="button" data-open="${esc(d.id)}">${svg("flag", 13)}<span>${esc(d.title.includes(":") ? d.title.slice(0, d.title.indexOf(":")) : d.title)}</span><span class="muted">${fmtDay(d.sDay)}</span></button>`).join("")}</dd></div>`
      : "";
  const src = e.source || {};
  const srcRows = [
    src.from ? `<div><dt class="lbl">From</dt><dd>${esc(src.from)}</dd></div>` : "",
    src.subject ? `<div><dt class="lbl">Subject</dt><dd>${esc(src.subject)}</dd></div>` : "",
    e.rec ? `<div><dt class="lbl">Received</dt><dd>${fmtReceived(e.rec)}</dd></div>` : "",
  ].join("");
  document.getElementById("dr-body").innerHTML = `<article class="ticket tag-${e.cat}">
    <div class="tk-band">${svg(e.dl ? "flag" : CATS[e.cat].icon, 18)}<span>${esc(catLabel(e))}${e.cancelled ? " · Cancelled" : ""}</span></div>
    <div class="tk-body">
      <h2 class="tk-title${e.cancelled ? " is-cancelled" : ""}" id="tk-title">${esc(e.title)}${e.isNew ? NEW : ""}</h2>
      ${whenHtml(e)}
      ${where || fee || link || linked ? `<dl class="fields">${linked}${where}${fee}${link}</dl>` : ""}
      ${e.description ? `<p class="desc">${esc(e.description)}</p>` : ""}
      ${flightsHtml(e)}
    </div>
    ${srcRows ? `<div class="perf" aria-hidden="true"><i></i><i></i></div>
    <div class="src">
      <p class="src-head">${svg("mail", 16)} Added from email</p>
      <dl class="fields">${srcRows}</dl>
    </div>` : ""}
  </article>`;
  showDrawer();
}
let sheetDay = null; // the day the drawer is showing, when it shows a day
function openDay(day) {
  const fresh = drawer.hidden;
  if (fresh) lastFocus = document.activeElement;
  sheetDay = day;
  daySlides.finish();
  drawer.classList.add("is-day"); // a day sheet keeps one size from day to day (CSS)
  document.getElementById("dr-body").innerHTML = dayHtml(day, true);
  if (fresh) showDrawer();
  else drawer.scrollTop = 0;
}
function dayHtml(day, current) { // only the day showing carries the id the dialog is labelled by
  const items = onDay(visible(), day);
  return `<section class="day-sheet">
    <h2 class="day-title"${current ? ' id="tk-title"' : ""}>${fmtDayLong(day)}${day === TODAY ? "<small>Today</small>" : ""}</h2>
    ${items.length ? `<div class="ev-list">${items.map((e) => evRow(e)).join("")}</div>` : `<p class="m-legend">Nothing on this day.</p>`}
  </section>`;
}
function fitBars(root) {
  for (const bar of root.querySelectorAll(".tl-bar")) {
    if (bar.scrollWidth > bar.clientWidth + 1) bar.classList.add("tight");
    if (bar.scrollWidth > bar.clientWidth + 1) bar.classList.add("tighter");
    if (bar.scrollWidth > bar.clientWidth + 1) bar.classList.add("tightest");
  }
}
function showDrawer() {
  drawer.hidden = false;
  scrim.hidden = false;
  drawer.scrollTop = 0;
  requestAnimationFrame(() => { drawer.classList.add("open"); scrim.classList.add("open"); });
  fitBars(drawer);
  document.getElementById("dr-close").focus();
}
function closeDrawer() {
  if (drawer.hidden) return;
  drawer.classList.remove("open");
  scrim.classList.remove("open");
  drawer.hidden = true;
  scrim.hidden = true;
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
}
document.getElementById("dr-close").addEventListener("click", closeDrawer);
scrim.addEventListener("click", closeDrawer);

/* ---------- Chrome: header, filters, navigation ---------- */
document.getElementById("mark-mon").textContent = MON[todayInfo.m];
document.getElementById("mark-day").textContent = todayInfo.d;

function statusHtml() {
  const parts = [];
  const fresh = EVENTS.filter((e) => e.isNew).length;
  if (fresh) parts.push(`<span class="new">New</span><span><strong>${fresh} ${fresh === 1 ? "event" : "events"}</strong> added in the last day</span>`);
  const absOf = (s) => { const t = Date.parse(s); return Number.isNaN(t) ? parseWhen(s)?.abs : Math.floor(t / 60000); };
  const checked = checkedAt ? absOf(checkedAt) : null, changed = updatedAt ? absOf(updatedAt) : null;
  if (checked != null) parts.push(`<span>Checked for new emails ${ago(checked)}</span>`);
  if (changed != null && (checked == null || checked - changed > 60)) parts.push(`<span>· last change ${ago(changed)}</span>`);
  if (checked == null && changed == null && loaded) parts.push(`<span>Waiting for the first email sync</span>`);
  return parts.length ? `<p class="status">${parts.join("")}</p>` : "";
}
function renderFilters() {
  document.getElementById("filters").innerHTML =
    Object.entries(CATS).map(([k, c]) =>
      `<button class="fchip tag-${k}" type="button" data-cat="${k}" aria-pressed="${catOn(k)}" title="${c.label}">${c.short || c.label}${c.short ? `<span class="vh"> (${c.label})</span>` : ""}</button>`
    ).join("") +
    `<button class="fchip dl-chip" type="button" data-cat="dl" aria-pressed="${deadlinesOn}" title="Deadlines">${svg("flag", 15)}<span class="vh">Deadlines</span></button>` +
    `<button class="fchip dl-chip" type="button" data-cat="closed" aria-pressed="${closedOn}" title="Closed applications">${svg("ban", 16)}<span class="vh">Closed applications</span></button>`;
}
function render() {
  renderFilters();
  renderMonth();
  if (agendaOpen) renderAgenda();
}
function goMonth(delta) {
  const next = Math.max(0, page + delta);
  if (next === page) return;
  page = next;
  try { history.replaceState(null, "", pageHash() || location.pathname); } catch {}
  renderMonth();
}

document.addEventListener("click", (ev) => {
  if (ev.target.closest("#grip")) { setAgenda(!agendaOpen); return; }
  const chip = ev.target.closest("[data-cat]");
  if (chip) {
    const k = chip.dataset.cat;
    if (k === "dl") deadlinesOn = !deadlinesOn;
    else if (k === "closed") closedOn = !closedOn;
    else if (k === "other") otherOn = !otherOn;
    else if (!picked) picked = new Set([k]); // the first tap narrows to that one
    else if (picked.has(k)) { picked.delete(k); if (!picked.size) picked = null; }
    else picked.add(k); // later taps add more
    render();
    return;
  }
  if (ev.target.closest("[data-past]")) {
    showPast = true;
    renderAgenda();
    document.getElementById(`ag-${TODAY}`)?.scrollIntoView({ block: "start" });
    return;
  }
  if (agendaOpen && ev.target.closest("[data-today]")) { scrollToToday(); return; }
  if (ev.target.closest("[data-showall]")) {
    picked = null;
    render();
    return;
  }
  const jump = ev.target.closest("#drawer [data-open], #drawer [data-id], #view [data-open], #agenda [data-open]");
  if (jump) {
    const back = lastFocus, inDrawer = !!jump.closest("#drawer");
    openEvent(jump.dataset.open || jump.dataset.id);
    if (inDrawer) lastFocus = back; // closing still returns focus to where the reader started
    return;
  }
  if (ev.target.closest("[data-retry]")) { load(); return; }
  const evBtn = ev.target.closest("#view [data-id], #agenda [data-id]");
  if (evBtn) { openEvent(evBtn.dataset.id); return; }
  if (ev.target.closest("[data-today]")) {
    goMonth(-page);
    return;
  }
  const dayBtn = ev.target.closest("#view [data-day]");
  if (dayBtn) openDay(+dayBtn.dataset.day);
});
document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape") {
    if (!drawer.hidden) closeDrawer();
    else if (agendaOpen) { setAgenda(false); grip.focus(); }
    return;
  }
  if (!drawer.hidden && sheetDay !== null && (ev.key === "ArrowLeft" || ev.key === "ArrowRight")) {
    daySlides.go(ev.key === "ArrowLeft" ? -1 : 1);
    return;
  }
  if (!drawer.hidden || !loaded || agendaOpen || ev.altKey || ev.ctrlKey || ev.metaKey) return;
  if (ev.target.closest && ev.target.closest("input, textarea, select, [contenteditable]")) return;
  if (ev.key === "ArrowLeft") monthSlides.go(-1);
  if (ev.key === "ArrowRight") monthSlides.go(1);
});

async function loadFlights() {
  try {
    const res = await fetch(FLIGHTS_URL, { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    FLIGHTS = data && typeof data.events === "object" && data.events ? data.events : {};
    for (const f of Object.values(FLIGHTS)) for (const way of ["there", "home"]) f[way] = readDays(f[way]);
    TRIPS = new Map();
    flightsOrigin = (data && data.origin) || "Zagreb";
  } catch {
    // travel prices are optional; the calendar works without them
  }
}

async function loadState() {
  try {
    const res = await fetch(STATE_URL, { cache: "no-store" });
    if (res.ok) checkedAt = (await res.json())?.lastCheckedAt || null;
  } catch {
    // optional: without it the site shows when the calendar last changed
  }
}
async function load() {
  try {
    const flights = loadFlights(), state = loadState();
    const res = await fetch(DATA_URL, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    await flights;
    await state;
    EVENTS = prepare(Array.isArray(data.events) ? data.events : []);
    BY_ID = Object.fromEntries(EVENTS.map((e) => [e.id, e]));
    computeTiers();
    updatedAt = data.updatedAt || null;
    const first = !loaded;
    loaded = true;
    render();
    if (first && location.hash === "#agenda") setAgenda(true);
  } catch (err) {
    if (loaded) return; // keep showing the last good data during a background refresh
    console.warn("Could not load events:", err);
    document.getElementById("view").innerHTML =
      `<div class="state"><p>Couldn't load the events. Check your connection and try again.</p><button class="btn" type="button" data-retry>Try again</button></div>`;
  }
}

let refit = 0;
const refitMonth = () => { if (loaded) renderMonth(); };
addEventListener("resize", () => { clearTimeout(refit); refit = setTimeout(refitMonth, 150); });
document.fonts?.ready.then(refitMonth);

const viewEl = document.getElementById("view");

/* Slides: dragging sideways moves the page with the finger and brings the next one in beside it, like
   swiping photos. Let go past a third of the width, or flick, and it turns; otherwise it springs back.
   Keys and the wheel slide the same way. Reduced motion turns pages without moving them. */
function slides(host, { current, make, turn, enabled = () => true }) {
  const GAP = 16, MS = 280;
  let drag = null, run = null;
  const place = (el, x, ms) => {
    el.style.transition = ms ? `transform ${ms}ms cubic-bezier(0.2, 0.8, 0.2, 1)` : "";
    el.style.transform = x ? `translateX(${x}px)` : "";
  };
  function finish() { // end the slide that is running, at once
    if (!run) return;
    const r = run;
    run = null;
    clearTimeout(r.timer);
    if (r.go) { r.cur.remove(); r.peer.classList.remove("peer"); place(r.peer, 0, 0); turn(r.dir, r.peer); }
    else { r.peer?.remove(); place(r.cur, 0, 0); }
  }
  function settle(cur, peer, dir, go, dx = 0) {
    const w = host.clientWidth + GAP;
    run = { cur, peer, dir, go };
    if (calm.matches) { finish(); return; }
    const ms = Math.round(MS * Math.max(0.45, 1 - Math.abs(dx) / w)); // the further the finger went, the less is left to do
    run.timer = setTimeout(finish, ms + 40);
    place(cur, go ? -dir * w : 0, ms);
    if (peer) place(peer, go ? 0 : dir * w, ms);
  }
  function peerFor(dir) {
    const el = make(dir);
    if (el) { el.classList.add("peer"); place(el, dir * (host.clientWidth + GAP), 0); }
    return el;
  }
  host.addEventListener("touchstart", (ev) => {
    finish();
    drag = ev.touches.length === 1 && enabled()
      ? { x0: ev.touches[0].clientX, y0: ev.touches[0].clientY, t0: performance.now(), axis: null, dir: 0, dx: 0, peer: null, cur: current() }
      : null;
  }, { passive: true });
  host.addEventListener("touchmove", (ev) => {
    if (!drag || !drag.cur || holding) return;
    const dx = ev.touches[0].clientX - drag.x0, dy = ev.touches[0].clientY - drag.y0;
    if (!drag.axis) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      drag.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    }
    if (drag.axis !== "x") return;
    if (ev.cancelable) ev.preventDefault();
    if (calm.matches) return;
    const dir = dx < 0 ? 1 : -1;
    if (dir !== drag.dir) { drag.peer?.remove(); drag.dir = dir; drag.peer = peerFor(dir); }
    drag.dx = drag.peer ? dx : dx / 4; // nothing that way: it gives a little and springs back
    place(drag.cur, drag.dx, 0);
    if (drag.peer) place(drag.peer, drag.dx + dir * (host.clientWidth + GAP), 0);
  }, { passive: false });
  const end = (ev) => {
    const d = drag;
    drag = null;
    if (!d || d.axis !== "x" || !d.cur) return;
    const t = ev.changedTouches && ev.changedTouches[0];
    const dx = t ? t.clientX - d.x0 : 0, dir = dx < 0 ? 1 : -1;
    const fast = Math.abs(dx) > 30 && Math.abs(dx) / (performance.now() - d.t0) > 0.4;
    const far = Math.abs(dx) > (calm.matches ? 60 : host.clientWidth / 3);
    if (calm.matches) { if (ev.type === "touchend" && (far || fast)) go(dir); return; }
    settle(d.cur, d.peer, d.dir, ev.type === "touchend" && !!d.peer && dir === d.dir && (far || fast), d.dx);
  };
  host.addEventListener("touchend", end);
  host.addEventListener("touchcancel", end);
  function go(dir) { // turn one page without a finger
    finish();
    const cur = current();
    if (!cur || !enabled()) return;
    const peer = peerFor(dir);
    if (!peer) return;
    peer.getBoundingClientRect(); // start from where peerFor put it
    settle(cur, peer, dir, true);
  }
  return { go, finish };
}
const monthSlides = slides(viewEl, {
  current: () => viewEl.querySelector(".mgrid:not(.peer)"),
  make: (dir) => (page + dir < 0 ? null : monthGrid(page + dir, viewEl)),
  turn: (dir) => {
    page += dir;
    linkOn = null;
    setTitle();
    try { history.replaceState(null, "", pageHash() || location.pathname); } catch {}
  },
});
const drBody = document.getElementById("dr-body");
const daySlides = slides(drBody, {
  enabled: () => !drawer.hidden && sheetDay !== null,
  current: () => drBody.querySelector(".day-sheet:not(.peer)"),
  make: (dir) => {
    drBody.insertAdjacentHTML("beforeend", dayHtml(sheetDay + dir, false));
    return drBody.lastElementChild;
  },
  turn: (dir, el) => {
    const d = sheetDay + dir, g0 = pageStart(page);
    if (d < g0 || d > g0 + 41) goMonth(pageOf(d) - page); // keep the grid behind on a page showing this day
    sheetDay = d;
    el.querySelector(".day-title").id = "tk-title";
    drawer.scrollTop = 0;
  },
});

/* Phones have no hover: hold a finger on a bar and its event and deadlines light up, the rest fades;
   let go and it clears, without opening anything. */
let holding = false;
{
  let timer = 0, at = null;
  const wait = () => { clearTimeout(timer); timer = 0; };
  viewEl.addEventListener("touchstart", (ev) => {
    wait();
    const bar = ev.touches.length === 1 && ev.target.closest(".mi[data-id]");
    if (!bar) return;
    at = { x: ev.touches[0].clientX, y: ev.touches[0].clientY };
    timer = setTimeout(() => { timer = 0; holding = true; showLink(bar.dataset.id); navigator.vibrate?.(8); }, 400);
  }, { passive: true });
  viewEl.addEventListener("touchmove", (ev) => {
    if (timer && Math.hypot(ev.touches[0].clientX - at.x, ev.touches[0].clientY - at.y) > 10) wait(); // a swipe, not a hold
  }, { passive: true });
  const lift = (ev) => {
    wait();
    if (!holding) return;
    holding = false;
    showLink(null);
    if (ev.cancelable) ev.preventDefault(); // no tap after a hold
  };
  viewEl.addEventListener("touchend", lift);
  viewEl.addEventListener("touchcancel", lift);
  viewEl.addEventListener("contextmenu", (ev) => { if (ev.target.closest(".mi")) ev.preventDefault(); });
}
// mouse wheel or trackpad over the grid turns the month (the grid itself never scrolls)
let wheelSum = 0, wheelLock = 0, wheelLast = 0;
viewEl.addEventListener("wheel", (ev) => {
  if (ev.ctrlKey || viewEl.scrollHeight > viewEl.clientHeight + 1) return; // a short window scrolls the grid
  ev.preventDefault();
  const now = Date.now();
  if (now < wheelLock) { wheelLock = now + 250; return; } // let a trackpad's flick run out before the next month
  if (now - wheelLast > 300) wheelSum = 0; // a fresh gesture starts from zero
  wheelLast = now;
  const px = ev.deltaMode === 1 ? 40 : ev.deltaMode === 2 ? 800 : 1; // lines or pages, on some mice
  wheelSum += (Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY) * px;
  if (Math.abs(wheelSum) >= 50) { monthSlides.go(wheelSum > 0 ? 1 : -1); wheelSum = 0; wheelLock = now + 400; }
}, { passive: false });

/* Swipes: sideways on the grid changes month and on a day sheet changes day; up from the grid or the
   category bar pulls the agenda up, and down (from the top of the list) puts it away. */
function onSwipe(el, go) {
  let t0 = null;
  el.addEventListener("touchstart", (ev) => {
    t0 = ev.touches.length === 1 ? { x: ev.touches[0].clientX, y: ev.touches[0].clientY } : null;
  }, { passive: true });
  el.addEventListener("touchend", (ev) => {
    if (!t0) return;
    const t = ev.changedTouches[0], dx = t.clientX - t0.x, dy = t.clientY - t0.y;
    t0 = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) go(dx < 0 ? "left" : "right");
    else if (Math.abs(dy) > 50 && Math.abs(dy) > 2 * Math.abs(dx)) go(dy < 0 ? "up" : "down");
  }, { passive: true });
}
onSwipe(viewEl, (dir) => { if (dir === "up") setAgenda(true); });
onSwipe(document.querySelector(".catbar"), (dir) => { if (dir === "up" || dir === "down") setAgenda(dir === "up"); });
let agAtTop = true;
agendaEl.addEventListener("touchstart", () => { agAtTop = agScroll.scrollTop <= 0; }, { passive: true });
onSwipe(agendaEl, (dir) => {
  if (dir === "up" && !agendaOpen) setAgenda(true);
  if (dir === "down" && agAtTop) setAgenda(false);
});
load();
setInterval(() => { if (drawer.hidden) load(); }, REFRESH_MS);
