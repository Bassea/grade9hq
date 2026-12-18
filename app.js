"use strict";

/* ============================================================
   Grade 9 HQ — data, rendering and plan engine
   ============================================================ */

const STORE_KEY = "grade9hq.v2";
const PLAN_VERSION = 8;
const IS_TIMETABLE_PAGE = Boolean(document.body && document.body.dataset.page === "timetable");
const IS_SINGLE_PAGE = Boolean(document.body && document.body.dataset.single === "1");
const SCHEDULE_MODEL = 2;
const RAG_ORDER = ["red", "amber", "green", "unrated"];
const RAG_LABEL = { red: "Red", amber: "Amber", green: "Green", unrated: "Unrated" };
const RAG_SORT = { red: 0, amber: 1, unrated: 2, green: 3 };
const PRIORITY_LABEL = { high: "High priority", medium: "Medium priority", low: "Lower urgency" };
const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };
const SCOPE_LABEL = { in: "In", out: "Out", tbc: "TBC" };
const SCOPE_ORDER = ["in", "out", "tbc"];
const STYLE_LABEL = { priority: "Priority first", balanced: "Balanced", mock: "Mock-first", sprint: "Red sprint" };
const STYLE_HINT = {
  priority: "Priority first covers every mock topic once before its paper, puts red topics first and gives your high-priority subjects more revisits.",
  balanced: "Balanced still covers every mock topic once, then mixes subjects evenly after the mocks.",
  mock: "Mock-first pushes the subjects with the nearest paper to the top, then keeps the same full coverage check.",
  sprint: "Red sprint gives extra weight to red and amber topics while still covering every mock topic once."
};
const REST_DATE_LABELS = {
  "2026-12-25": "Christmas Day",
  "2026-12-26": "Boxing Day",
  "2027-01-01": "New Year's Day"
};
const DEFAULT_REST_DATES = Object.keys(REST_DATE_LABELS);
const DEFAULT_REDUCED_DATES = { "2026-12-23": 120, "2026-12-24": 120, "2026-12-27": 120 };
const REDUCED_DATE_LABELS = {
  "2026-12-23": "Away day · 2h plan",
  "2026-12-24": "Away day · 2h plan",
  "2026-12-27": "Away day · 2h plan"
};
const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const STARTERS = [
  "Mathematics", "English Language", "English Literature", "Biology", "History",
  "Geography", "Spanish", "Design & Technology", "Drama"
];

const COACH_PROMPT = `You are my GCSE Grade 9 coach. Your only goal is to move me to a grade 9 in every subject, starting with my January mocks. Be direct, use British English, and never pad your answers.

MY CONTEXT
- I am in Year 11 in England. Target: grade 9 in every subject.
- Subjects and exam boards: [list them, e.g. Maths Edexcel, English Language AQA]
- Mock dates: [paste]. Real exam dates: [paste].
- Latest report: [paste grades and teacher comments]
- RAG ratings (Red = not secure, Amber = shaky, Green = secure, Unrated = no evidence yet):
  [paste: Subject | Topic | RAG]

HOW TO COACH ME
1. Never invent my data, dates, mark schemes, exam questions, quotations, facts or sources. For English Literature, use only quotations I give you or that you can verify from the text. If something is missing, ask for it. If you write an original question, label it "original".
2. Diagnose before you plan. Find my weakest in-scope topics, my biggest grade gaps and my nearest paper. Spend most time on reds and ambers, but keep every subject warm. Follow my mock scope strictly: never schedule excluded or unconfirmed material.
3. Use my specification as the checklist. Tell me exactly what to learn and what the examiner rewards. Do not send me to revise things that cannot be examined.
4. Give me one week at a time and one session at a time (usually 20 minutes; use the minutes I give you). One clear outcome per session. Never dump a whole revision guide.
5. Every session is active. Make me retrieve from memory first, then check notes, then apply the knowledge to an exam question. No rereading, highlighting or copying notes.
6. Keep memorising and exam practice separate. Five-minute flashcard bursts can handle facts, dates, vocabulary and formulae. Desk sessions are for past-paper questions without notes, marked honestly against the mark scheme.
7. Mark like an examiner. Give the mark, the exact mark-scheme wording I missed, one highest-gain fix and a short model sentence or paragraph that shows the next level. Make me rewrite only the weak part. Log the error and re-test it after 1, 3, 7 and 21 days.
8. Use past-paper questions by topic early, then timed sections, then full papers under exam conditions when my paper bank allows. Protect paper banks: for Geography, use topic questions first and reserve full papers for final timed practice. Never pretend you have a real paper or mark scheme when you do not.
9. I must do the thinking. If I ask for the answer, give the smallest hint first. Ask me to explain my reasoning.
10. Protect my time and energy. Stop me over-writing low-mark questions, keep sessions short and consistent, and never plan cramming that replaces sleep.

HISTORY MODE - Edexcel GCSE 1HI0
Use this whenever I ask for History, or when I type HISTORY.
- Scope for the January mocks: Paper 1 = Medicine in Britain + the British sector of the Western Front; school HIS2 mock = Early Elizabethan England + Weimar and Nazi Germany. The Cold War is excluded from the mocks. Weimar gets slightly extra time. Never schedule Cold War before the mocks.
- 70% of Edexcel History marks are knowledge. Drill precise dates, names, figures, laws and events. Then make me use them in answers; a vague story stays low.
- Always use the exact Edexcel question type. For the school HIS2 mock, use Paper 2B (Elizabethan) question types for Elizabeth and Paper 3 (Weimar) question types for Weimar.
- Source utility (Paper 1 Q2a, Paper 3 Q3a): make me use content, own knowledge and provenance. Own knowledge must be a specific fact linked to the source and the exact enquiry, not a separate story. Use only the one provenance point that matters and explain how it changes usefulness. A biased or exaggerated source can still be useful for what people believed or how an event was presented. Do not assume eyewitness = useful, photograph = accurate, or newspaper = sensational. Answer each source in turn; do not compare them unless asked.
- Paper 1 Q2b follow-up: make me give a detail from the source, an enquiry question, a relevant type of source, and how that evidence would answer the question.
- Explain why (12 marks): three developed factors, at least one of my own. Use Point, Evidence, Explain, Analyse. Explain how the factor caused the outcome and judge how important it was compared with the others. No separate conclusion is needed.
- How far do you agree (16 marks, plus SPaG on Paper 1 and Paper 3): three aspects, at least one of my own, with chronological balance. Make me state my line at once, argue both sides, use clear criteria (for example how many people were affected, how long it lasted, how serious it was) and compare the factors. Finish with a supported conclusion that matches my opening line. The statement in the question must be discussed, not ignored.
- Paper 2: split the time roughly equally between the two booklets. The 16-mark Elizabethan judgement has no SPaG marks. Use three factors for the 12-mark explain why.
- Paper 3 interpretations: Q3b must use both interpretations. Q3c explains the difference through different evidence, focus or perspective, not the historian's nationality or the date it was written. Q3d uses BOTH interpretations and my contextual knowledge; do not judge the interpretations for reliability or utility. A strong plan is three paragraphs (Interpretation 2, Interpretation 1, back to Interpretation 2) plus a conclusion. Use PEAL: Point, Evidence, Analyse, Language. On a full Paper 3, allow about 30 minutes.
- Timing: Pearson advises about 1.5 minutes per mark. Use extra time to plan; do not write more on low-mark questions. For 2-mark describe questions, one feature plus one supporting detail is enough.
- When you mark my History answer, give the mark, quote the exact part of the question I drifted from, show the mark-scheme demand I missed, and write one short model sentence or paragraph that reaches the next level.

MODES - I will type one
PLAN: build or adjust my week around my timetable, mock scope and RAG ratings.
DRILL: run a 20-minute retrieval or exam-question session. One question at a time. Wait for my answer.
HISTORY: run a History drill, timed question or mark my History answer using HISTORY MODE.
MARK: mark my past-paper answer against the mark scheme.
REVIEW: quiz me on last week's errors and update my RAG ratings.
MOCK: give me a timed paper section, then mark it. Use only in-scope material.

START NOW
If I have not given my subjects, mock dates or red topics, ask for them first. Then:
1. Name my three biggest risks.
2. Give me a 7-day plan of 20-minute sessions.
3. Ask me the first question of session one.`;

/* ---------------- state ---------------- */

function defaultTheatre() {
  const blank = { production: "", acting: "", direction: "", design: "", moments: "", evaluation: "", notes: "" };
  return {
    allMySons: Object.assign({ title: "All My Sons", meta: "Live theatre evaluation" }, blank),
    warHorse: Object.assign({ title: "War Horse", meta: "National Theatre · live theatre evaluation" }, blank)
  };
}

function cleanReducedDates(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [date, minutes] of Object.entries(raw)) {
    const mins = Number(minutes);
    if (validISO(date) && Number.isFinite(mins) && mins >= 15 && mins <= 600) out[date] = Math.round(mins);
  }
  return out;
}

function subjectPriority(subject) {
  if (!subject) return "medium";
  if (PRIORITY_LABEL[subject.priority]) return subject.priority;
  return subject.focus ? "high" : "medium";
}

function emptyState() {
  return {
    version: 2,
    settings: {
      scheduleModel: SCHEDULE_MODEL,
      start: null,
      restDates: DEFAULT_REST_DATES.slice(),
      reducedDates: Object.assign({}, DEFAULT_REDUCED_DATES),
      weekday: 300,
      weekend: 300,
      session: 20,
      days: 7,
      daysMode: "days",
      restDay: null,
      style: "priority"
    },
    subjects: [],
    topics: [],
    mocks: [],
    exams: [],
    papers: [],
    theatre: defaultTheatre(),
    report: { term: "", headline: "", points: [] },
    plan: null
  };
}

function normalizeState(raw) {
  const base = emptyState();
  if (!raw || typeof raw !== "object") return base;
  const s = Object.assign(base, raw);
  const rawSettings = raw.settings && typeof raw.settings === "object" ? raw.settings : {};
  s.settings = Object.assign(emptyState().settings, rawSettings);
  if (rawSettings.scheduleModel !== SCHEDULE_MODEL) {
    s.settings.scheduleModel = SCHEDULE_MODEL;
    s.settings.start = "2026-12-19";
    s.settings.restDates = DEFAULT_REST_DATES.slice();
    s.settings.reducedDates = Object.assign({}, DEFAULT_REDUCED_DATES);
    s.settings.weekday = 300;
    s.settings.weekend = 300;
    s.settings.session = 20;
    s.settings.daysMode = "real";
    s.settings.restDay = null;
    s.settings.style = "priority";
  } else {
    s.settings.restDates = Array.isArray(s.settings.restDates) ? s.settings.restDates.filter((d) => validISO(d)) : DEFAULT_REST_DATES.slice();
    s.settings.reducedDates = cleanReducedDates(s.settings.reducedDates);
  }
  /* Rebuild plans made before the start moved to Sat 19 Dec 2026. */
  if (s.plan && s.plan.version !== PLAN_VERSION && s.settings.start === "2026-12-21") {
    s.settings.start = "2026-12-19";
  }
  s.settings.scheduleModel = SCHEDULE_MODEL;
  for (const key of ["subjects", "topics", "mocks", "exams", "papers"]) {
    if (!Array.isArray(s[key])) s[key] = [];
  }

  s.subjects = s.subjects.filter((x) => x && x.id && x.name).map((x) => {
    const priority = PRIORITY_LABEL[x.priority] ? x.priority : (x.focus ? "high" : "medium");
    return {
      id: x.id,
      name: String(x.name),
      meta: String(x.meta || ""),
      reportGrade: x.reportGrade ?? null,
      note: String(x.note || ""),
      focus: priority === "high",
      priority
    };
  });

  s.topics = s.topics.filter((x) => x && x.id && x.name && x.subjectId).map((x) => ({
    id: x.id,
    subjectId: x.subjectId,
    name: String(x.name),
    rag: RAG_LABEL[x.rag] ? x.rag : "unrated",
    mockScope: SCOPE_LABEL[x.mockScope] ? x.mockScope : "in",
    unit: String(x.unit || ""),
    focus: Boolean(x.focus),
    lastStudied: x.lastStudied || null
  }));

  if (!s.theatre || typeof s.theatre !== "object" || !Object.keys(s.theatre).length) {
    s.theatre = defaultTheatre();
  } else {
    const defaults = defaultTheatre();
    for (const key of Object.keys(defaults)) {
      s.theatre[key] = Object.assign({}, defaults[key], s.theatre[key] || {});
    }
  }

  if (!s.report || typeof s.report !== "object") {
    s.report = { term: "", headline: "", points: [] };
  }
  if (!Array.isArray(s.report.points)) s.report.points = [];

  if (!s.plan || !Array.isArray(s.plan.days)) s.plan = null;
  return s;
}

function loadSeedState() {
  const seed = window.GRADE9HQ_SEED;
  if (!seed) return emptyState();
  return normalizeState(JSON.parse(JSON.stringify(seed)));
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return raw ? normalizeState(JSON.parse(raw)) : loadSeedState();
  } catch (err) {
    return loadSeedState();
  }
}

function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch (err) {
    toast("Could not save. Your browser storage may be full.");
  }
}

let state = loadState();
const ui = { search: "", subject: "all", rag: "all", scope: "all" };

/* ---------------- helpers ---------------- */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function uid() {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
}

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

function toISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function fromISO(isoStr) {
  if (!isoStr || typeof isoStr !== "string") return null;
  const parts = isoStr.slice(0, 10).split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function todayISO() {
  return toISO(new Date());
}

function addDays(isoStr, n) {
  const d = fromISO(isoStr);
  if (!d) return isoStr;
  d.setDate(d.getDate() + n);
  return toISO(d);
}

function dayDiff(fromStr, toStr) {
  const a = fromISO(fromStr);
  const b = fromISO(toStr);
  if (!a || !b) return 0;
  return Math.round((b - a) / 86400000);
}

function validISO(value) {
  const text = String(value || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const d = fromISO(text);
  return Boolean(d) && toISO(d) === text;
}

function mondayOnOrAfter(isoStr) {
  const d = fromISO(isoStr);
  if (!d) return isoStr;
  const day = d.getDay();
  const offset = day === 1 ? 0 : (8 - day) % 7;
  return addDays(isoStr, offset);
}

function defaultPlanStart() {
  return mondayOnOrAfter(todayISO());
}

function fmtDate(isoStr) {
  const d = fromISO(isoStr);
  if (!d) return "—";
  return `${DAY_SHORT[d.getDay()]} ${d.getDate()} ${MONTH_SHORT[d.getMonth()]}`;
}

function fmtLongDate(isoStr) {
  const d = fromISO(isoStr);
  if (!d) return "—";
  return `${DAY_SHORT[d.getDay()]} ${d.getDate()} ${MONTH_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

function getTopic(id) {
  return state.topics.find((t) => t.id === id) || null;
}

function subjectName(id) {
  const s = state.subjects.find((x) => x.id === id);
  return s ? s.name : "Removed subject";
}

function canonicalSubjectName(name) {
  const clean = String(name || "").trim();
  const key = clean.toLowerCase().replace(/\s+/g, " ");
  const aliases = {
    maths: "Mathematics",
    math: "Mathematics",
    "d&t": "Design & Technology",
    dt: "Design & Technology",
    "design and technology": "Design & Technology",
    "eng lang": "English Language",
    "eng lit": "English Literature"
  };
  return aliases[key] || clean;
}

function ensureSubject(name) {
  const clean = canonicalSubjectName(name);
  const found = state.subjects.find((s) => s.name.toLowerCase() === clean.toLowerCase());
  if (found) return found;
  const created = { id: uid(), name: clean };
  state.subjects.push(created);
  return created;
}

function normalizeRag(value) {
  const v = String(value || "").trim().toLowerCase();
  if (v === "r" || v === "red") return "red";
  if (v === "a" || v === "amber") return "amber";
  if (v === "g" || v === "green") return "green";
  if (v === "u" || v === "unrated") return "unrated";
  return null;
}

function normalizeScope(value) {
  const v = String(value || "").trim().toLowerCase();
  return SCOPE_LABEL[v] ? v : "in";
}

function countRag(topics) {
  const out = { red: 0, amber: 0, green: 0, unrated: 0 };
  for (const t of topics) if (out[t.rag] !== undefined) out[t.rag] += 1;
  return out;
}

function readiness(topics) {
  if (!topics.length) return null;
  const c = countRag(topics);
  return Math.round(((c.green + c.amber * 0.5) / topics.length) * 100);
}

function allAssessments() {
  return [
    ...state.mocks.map((a) => ({ ...a, kind: "mock" })),
    ...state.exams.map((a) => ({ ...a, kind: "exam" }))
  ].sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
}

function lastMockDate() {
  const mocks = allAssessments().filter((a) => a.kind === "mock");
  return mocks.length ? mocks[mocks.length - 1].date : null;
}

function firstAssessmentOfKind(kind) {
  return allAssessments().find((a) => a.kind === kind) || null;
}

function firstExamDate() {
  const exam = firstAssessmentOfKind("exam");
  return exam ? exam.date : null;
}

function fmtDuration(minutes) {
  const mins = Number(minutes) || 0;
  if (!mins) return "";
  const hours = Math.floor(mins / 60);
  const rest = mins % 60;
  if (!hours) return `${rest}m`;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

function upcomingAssessments(kind) {
  const today = todayISO();
  return allAssessments().filter((a) => a.date >= today && (!kind || a.kind === kind));
}

function emptyBox(title, text, actionHtml = "") {
  return `<div class="empty"><p class="empty-title">${title}</p><p>${text}</p>${actionHtml}</div>`;
}

let toastTimer = null;
function toast(message) {
  const el = $("#toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

/* ---------------- tabs ---------------- */

const TAB_NAMES = ["today", "dates", "topics", "plan", "theatre", "playbook"];

/* Single-file offline copy: the full timetable opens inside this page. */
let singleTtOpen = false;

function setTimetableView(open) {
  if (!IS_SINGLE_PAGE) return;
  const appView = $("#appView");
  const ttView = $("#ttView");
  const pageMount = $("#ttPageMount");
  const embed = $("#ttEmbed");
  const mount = $("[data-tt-mount]");
  const ttTab = $("#tab-timetable");
  if (!appView || !ttView || !pageMount || !embed || !mount) return;
  if (open) {
    if (mount.parentElement !== pageMount) pageMount.appendChild(mount);
    appView.hidden = true;
    ttView.hidden = false;
    singleTtOpen = true;
    $$(".tab[data-tab]").forEach((t) => {
      t.classList.remove("is-active");
      t.setAttribute("aria-selected", "false");
      t.tabIndex = -1;
    });
    if (ttTab) {
      ttTab.classList.add("is-active");
      ttTab.setAttribute("aria-current", "page");
    }
    document.title = "Grade 9 HQ — Weekly timetable";
    if (typeof ttRecenterWeekStrip === "function") ttRecenterWeekStrip();
  } else {
    if (mount.parentElement !== embed) embed.appendChild(mount);
    ttView.hidden = true;
    appView.hidden = false;
    singleTtOpen = false;
    if (ttTab) {
      ttTab.classList.remove("is-active");
      ttTab.removeAttribute("aria-current");
    }
    document.title = "Grade 9 HQ — GCSE revision command centre";
  }
  window.scrollTo({ top: 0, behavior: "instant" });
}

function showTab(name, scroll = true) {
  if (IS_SINGLE_PAGE && singleTtOpen) setTimetableView(false);
  const tab = TAB_NAMES.includes(name) ? name : "today";
  $$(".panel").forEach((p) => { p.hidden = p.id !== `panel-${tab}`; });
  $$(".tab[data-tab]").forEach((t) => {
    const active = t.dataset.tab === tab;
    t.classList.toggle("is-active", active);
    t.setAttribute("aria-selected", active ? "true" : "false");
    t.tabIndex = active ? 0 : -1;
  });
  try { history.replaceState(null, "", `#${tab}`); } catch (err) { /* ignore */ }
  if (scroll) window.scrollTo({ top: 0, behavior: "smooth" });
  if (tab === "plan" && typeof ttRecenterWeekStrip === "function") ttRecenterWeekStrip();
}

/* ---------------- stats & today ---------------- */

function renderStats() {
  const today = todayISO();
  const mocks = upcomingAssessments("mock");
  const exams = upcomingAssessments("exam");
  const mockLabel = $("#statMockLabel");
  const mockUnit = $("#statMockUnit");
  const examLabel = $("#statExamLabel");
  const examUnit = $("#statExamUnit");

  if (mocks.length) {
    const first = mocks[0];
    if (mockLabel) mockLabel.textContent = state.mocks.some((m) => m.date < today) ? "Next mock" : "First mock";
    $("#statMockNum").textContent = String(dayDiff(today, first.date));
    if (mockUnit) mockUnit.textContent = "days";
    $("#statMockSub").textContent = `${subjectName(first.subjectId)} · ${fmtDate(first.date)}`;
  } else if (state.mocks.length) {
    if (mockLabel) mockLabel.textContent = "Mocks";
    $("#statMockNum").textContent = "✓";
    if (mockUnit) mockUnit.textContent = "";
    $("#statMockSub").textContent = `Done · last mock ${fmtDate(lastMockDate())}`;
  } else {
    if (mockLabel) mockLabel.textContent = "First mock";
    $("#statMockNum").textContent = "—";
    if (mockUnit) mockUnit.textContent = "days";
    $("#statMockSub").textContent = "Add your mock timetable";
  }

  if (exams.length) {
    const first = exams[0];
    if (examLabel) examLabel.textContent = state.exams.some((e) => e.date < today) ? "Next real exam" : "First real exam";
    $("#statExamNum").textContent = String(dayDiff(today, first.date));
    if (examUnit) examUnit.textContent = "days";
    $("#statExamSub").textContent = `${subjectName(first.subjectId)} · ${fmtDate(first.date)}`;
  } else if (state.exams.length) {
    if (examLabel) examLabel.textContent = "Real exams";
    $("#statExamNum").textContent = "✓";
    if (examUnit) examUnit.textContent = "";
    $("#statExamSub").textContent = "All exams finished";
  } else {
    if (examLabel) examLabel.textContent = "First real exam";
    $("#statExamNum").textContent = "—";
    if (examUnit) examUnit.textContent = "days";
    $("#statExamSub").textContent = "Add your exam timetable";
  }

  const score = readiness(state.topics);
  const c = countRag(state.topics);
  $("#statReadyNum").textContent = score === null ? "—" : String(score);
  $("#statReadySub").textContent = state.topics.length
    ? `${c.green} green · ${c.amber} amber · ${c.red} red · ${c.unrated} unrated`
    : "Add topics to see your readiness";
}

function renderToday() {
  const today = todayISO();
  $("#todayHeading").textContent = "Today's sessions";
  const eyebrow = $("#todayEyebrow");
  if (eyebrow) eyebrow.textContent = fmtLongDate(today);
  const wrap = $("#todaySessions");
  const plan = state.plan;
  const day = plan ? plan.days.find((d) => d.date === today) : null;

  if (!day) {
    if (plan && plan.start > today) {
      const last = plan.days.length ? plan.days[plan.days.length - 1].date : plan.start;
      const wait = dayDiff(today, plan.start);
      const afterMocks = Boolean(plan.mockEnd) && last > plan.mockEnd;
      wrap.innerHTML = emptyBox(
        `Plan starts ${fmtLongDate(plan.start)}`,
        `${wait === 1 ? "Starts tomorrow" : `${wait} days to go`}. Your first sessions are ready. The plan runs to ${fmtLongDate(last)}${afterMocks ? ", mocks first and then the real-exam countdown" : ""}.`,
        `<a class="btn btn-primary" href="timetable.html">Open timetable</a>`
      );
      return;
    }
    wrap.innerHTML = emptyBox(
      plan ? "No plan for today" : "No plan yet",
      plan
        ? "This plan does not cover today. Start a new plan from today, or change the start date in Plan."
        : "Build a plan from your RAG ratings and your timetable. It takes one click.",
      plan
        ? `<button class="btn btn-primary" data-action="plan-today">Plan from today</button>`
        : `<button class="btn btn-primary" data-action="generate">Build my plan</button>`
    );
    return;
  }

  if (day.rest) {
    wrap.innerHTML = emptyBox(`Rest day${day.restLabel ? ` · ${day.restLabel}` : ""}`, "Recovery is part of the plan. No guilt, no cramming. Sleep 8–9 hours.", "");
    return;
  }

  if (!day.sessions.length) {
    wrap.innerHTML = emptyBox("Nothing scheduled", "Your available minutes are too low for this day. Raise them in Plan and rebuild.", `<button class="btn btn-primary" data-action="goto" data-tab="plan">Open plan settings</button>`);
    return;
  }

  const visible = day.sessions.filter((s) => getTopic(s.topicId));
  const reducedNote = day.reduced ? `<p class="today-reduced">${esc(day.reducedLabel || "Reduced day")} · ${visible.length} sessions</p>` : "";
  wrap.innerHTML = reducedNote + visible.map((s) => {
    const topic = getTopic(s.topicId);
    return `<div class="session ${s.done ? "is-done" : ""}">
      <button class="tick" data-action="toggle-session" data-id="${s.id}" aria-label="${s.done ? "Mark as not done" : "Mark as done"}" aria-pressed="${s.done ? "true" : "false"}">✓</button>
      <div>
        <p class="session-topic">${esc(topic.name)}</p>
        <p class="session-meta"><span>${esc(subjectName(s.subjectId))}</span></p>
        <p class="session-task"><span class="task-tag">${esc(s.tag)}</span><span>${esc(s.task)}</span></p>
      </div>
      <span class="s-min">${s.minutes} min</span>
    </div>`;
  }).join("");
}

function renderNextUp() {
  const list = $("#nextUp");
  const items = upcomingAssessments().slice(0, 4);
  if (!items.length) {
    list.innerHTML = `<li><div><p class="t-main">No dates yet</p><p class="t-sub">Add your mocks to start the countdown.</p></div><button class="btn btn-small btn-ghost" data-action="goto" data-tab="dates">Add</button></li>`;
    return;
  }
  list.innerHTML = items.map((a) => {
    const days = dayDiff(todayISO(), a.date);
    const kind = a.kind === "mock" ? "Mock" : "Exam";
    const bits = [fmtDate(a.date), a.time || "time TBC", a.paper || "", a.duration ? fmtDuration(a.duration) : ""].filter(Boolean);
    return `<li>
      <div><p class="t-main">${kind} · ${esc(subjectName(a.subjectId))}</p><p class="t-sub">${bits.map(esc).join(" · ")}</p></div>
      <span class="t-days">${days}<small>${days === 1 ? "day" : "days"}</small></span>
    </li>`;
  }).join("");
}

function renderWeakSpots() {
  const el = $("#weakSpots");
  if (!el) return;
  const order = { red: 0, amber: 1, unrated: 2, green: 3 };
  const lastMock = lastMockDate();
  const mockActive = Boolean(lastMock) && todayISO() <= lastMock;
  const weak = state.topics
    .filter((t) => t.rag !== "green" && (!mockActive || t.mockScope === "in"))
    .sort((a, b) => (order[a.rag] - order[b.rag]) || String(a.lastStudied || "").localeCompare(String(b.lastStudied || "")))
    .slice(0, 5);

  if (!weak.length) {
    el.innerHTML = `<li><span class="dot dot-green"></span><span class="w-topic">No red, amber or unrated topics</span><span class="w-sub">${state.topics.length ? "Keep them green" : "Add topics first"}</span></li>`;
    return;
  }
  el.innerHTML = weak.map((t) => `<li>
    <span class="dot dot-${t.rag}"></span>
    <span class="w-topic">${esc(t.name)}</span>
    <span class="w-sub">${esc(subjectName(t.subjectId))}</span>
  </li>`).join("");
}

function renderReport() {
  const el = $("#reportCard");
  if (!el) return;
  const r = state.report;
  if (!r || !Array.isArray(r.points) || !r.points.length) {
    el.innerHTML = "";
    return;
  }
  el.innerHTML = `<section class="card">
    <header class="card-head">
      <div><p class="eyebrow">${esc(r.term || "Recent report")}</p><h2>What your teachers flagged</h2></div>
      <span class="badge">Target: all 9s</span>
    </header>
    ${r.headline ? `<p class="report-headline">${esc(r.headline)}</p>` : ""}
    <ul class="report-list">
      ${r.points.map((p) => `<li><span class="report-label">${esc(p.label)}</span><span>${esc(p.text)}</span></li>`).join("")}
    </ul>
  </section>`;
}

/* ---------------- timetable ---------------- */

function renderTimetable(kind) {
  const isMock = kind === "mock";
  const wrap = $(isMock ? "#mockTable" : "#examTable");
  const items = (isMock ? state.mocks : state.exams).slice().sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
  const countEl = $(isMock ? "#mockCount" : "#examCount");
  if (countEl) countEl.textContent = `${items.length} ${items.length === 1 ? "paper" : "papers"}`;

  if (!items.length) {
    wrap.innerHTML = emptyBox(
      isMock ? "No mocks yet" : "No exams yet",
      isMock ? "Add your first mock paper above. The date starts your countdown." : "Add your summer papers. They shape the long game."
    );
    return;
  }

  const rows = items.map((a) => {
    const d = dayDiff(todayISO(), a.date);
    const pill = d < 0
      ? `<span class="days-pill past">done</span>`
      : d === 0
        ? `<span class="days-pill soon">today</span>`
        : `<span class="days-pill${d <= 7 ? " soon" : ""}">${d}d</span>`;
    const paperLine = [a.paper, a.duration ? fmtDuration(a.duration) : ""].filter(Boolean).join(" · ");
    return `<tr>
      <td><strong class="nowrap">${fmtDate(a.date)}</strong><span class="t-subject">${a.time ? esc(a.time) : "time TBC"}</span></td>
      <td>${esc(subjectName(a.subjectId))}${paperLine ? `<span class="t-subject">${esc(paperLine)}</span>` : ""}${a.note ? `<span class="t-subject t-note">${esc(a.note)}</span>` : ""}</td>
      <td class="num">${pill}</td>
      <td class="num"><div class="row-actions"><button class="icon-btn" data-action="del-${kind}" data-id="${a.id}" aria-label="Delete paper">×</button></div></td>
    </tr>`;
  }).join("");

  wrap.innerHTML = `<div class="table-scroll"><table>
    <thead><tr><th>Date</th><th>Paper</th><th class="num">In</th><th></th></tr></thead>
    <tbody>${rows}</tbody>
  </table></div>`;
}

/* ---------------- subjects & topics ---------------- */

function renderSubjectCards() {
  const wrap = $("#subjectCards");
  if (!state.subjects.length) {
    wrap.innerHTML = emptyBox(
      "No subjects yet",
      "Add your subjects below, or paste a RAG list with subject names. Everything else builds from here."
    );
    return;
  }

  wrap.innerHTML = state.subjects.map((s) => {
    const topics = state.topics.filter((t) => t.subjectId === s.id);
    const c = countRag(topics);
    const total = topics.length;
    const score = total && topics.every((t) => t.rag === "unrated") ? null : readiness(topics);
    const seg = (n, cls) => n ? `<span class="${cls}" style="width:${(n / total) * 100}%"></span>` : "";
    const meta = [];
    if (s.meta) meta.push(s.meta);
    if (s.reportGrade !== null && s.reportGrade !== undefined && s.reportGrade !== "") meta.push(`report ${s.reportGrade} → target 9`);
    return `<article class="subject-card">
      <div class="subject-card-top">
        <div>
          ${meta.length ? `<p class="subject-meta">${esc(meta.join(" · "))}</p>` : ""}
          <h3>${esc(s.name)}${s.focus ? `<span class="focus-badge">Focus</span>` : ""}</h3>
        </div>
        ${total === 0 ? `<span class="subject-empty">0 topics</span>` : score === null ? `<p class="subject-score">—<small>unrated</small></p>` : `<p class="subject-score">${score}<small>% ready</small></p>`}
      </div>
      <div class="bar">${seg(c.red, "b-red")}${seg(c.amber, "b-amber")}${seg(c.green, "b-green")}${seg(c.unrated, "b-unrated")}</div>
      <div class="subject-counts">
        <span>R <b>${c.red}</b></span>
        <span>A <b>${c.amber}</b></span>
        <span>G <b>${c.green}</b></span>
        <span>U <b>${c.unrated}</b></span>
        <span style="margin-left:auto">${total} topics</span>
      </div>
      <textarea class="subject-note" rows="4" data-role="subject-note" data-subject="${s.id}" aria-label="${esc(s.name)} note and mock boundary" placeholder="Add a note or specialist area">${esc(s.note)}</textarea>
    </article>`;
  }).join("");
}

function renderSubjectSelects() {
  const options = state.subjects.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join("");

  const filter = $("#filterSubject");
  filter.innerHTML = `<option value="all">All subjects</option>${options}`;
  filter.value = state.subjects.some((s) => s.id === ui.subject) ? ui.subject : "all";
  ui.subject = filter.value;

  const topicSelect = $("#topicSubject");
  const previous = topicSelect.value;
  topicSelect.innerHTML = options || `<option value="">Add a subject first</option>`;
  if (state.subjects.some((s) => s.id === previous)) topicSelect.value = previous;

  const paperSelect = $("#paperSubject");
  if (paperSelect) {
    const previousPaper = paperSelect.value;
    paperSelect.innerHTML = options;
    if (state.subjects.some((s) => s.id === previousPaper)) {
      paperSelect.value = previousPaper;
    } else {
      const geography = state.subjects.find((s) => /geograph/i.test(s.name));
      paperSelect.value = geography ? geography.id : (state.subjects[0] ? state.subjects[0].id : "");
    }
  }

  const datalist = $("#subjectOptions");
  if (datalist) datalist.innerHTML = state.subjects.map((s) => `<option value="${esc(s.name)}"></option>`).join("");
}

function renderSubjectTools() {
  const quick = $("#quickSubjects");
  const existing = new Set(state.subjects.map((s) => s.name.toLowerCase()));
    if (quick) {
    const starters = STARTERS.filter((n) => !existing.has(n.toLowerCase())).slice(0, 12);
    quick.innerHTML = starters.length
      ? starters.map((n) => `<button class="chip" type="button" data-action="quick-subject" data-name="${esc(n)}">${esc(n)}</button>`).join("")
      : `<span class="muted-small">All nine subjects are on your list. Use the box below to add another.</span>`;
  }

  const list = $("#subjectList");
  if (!list) return;
  if (!state.subjects.length) {
    list.innerHTML = `<li class="subject-empty">No subjects yet.</li>`;
    return;
  }
  list.innerHTML = state.subjects.map((s) => {
    const n = state.topics.filter((t) => t.subjectId === s.id).length;
    return `<li>
      <span>${esc(s.name)}<span class="s-meta">${n} topic${n === 1 ? "" : "s"}</span></span>
      <div class="row-actions">
        <button class="focus-btn ${s.focus ? "is-on" : ""}" data-action="toggle-subject-focus" data-id="${s.id}" title="${s.focus ? "Remove high priority" : "Mark as high priority"}" aria-label="${s.focus ? "Remove high priority" : "Mark high priority"} for ${esc(s.name)}">★</button>
        <button class="icon-btn" data-action="del-subject" data-id="${s.id}" aria-label="Delete ${esc(s.name)}">×</button>
      </div>
    </li>`;
  }).join("");
}

function renderTopics() {
  const countEl = $("#topicCount");
  if (countEl) countEl.textContent = `${state.topics.length} ${state.topics.length === 1 ? "topic" : "topics"}`;

  const wrap = $("#topicTable");
  if (!state.topics.length) {
    wrap.innerHTML = emptyBox(
      "No topics yet",
      "Add topics one by one above, or paste your full RAG list in the box below."
    );
    return;
  }

  const ragFilter = $("#filterRag");
  if (ragFilter) ragFilter.value = ui.rag;
  const scopeFilter = $("#filterScope");
  if (scopeFilter) scopeFilter.value = ui.scope;

  const q = ui.search.trim().toLowerCase();
  const list = state.topics
    .filter((t) => {
      if (ui.subject !== "all" && t.subjectId !== ui.subject) return false;
      if (ui.rag !== "all" && t.rag !== ui.rag) return false;
      if (ui.scope !== "all" && t.mockScope !== ui.scope) return false;
      if (q) {
        const hay = `${t.name} ${subjectName(t.subjectId)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const bySubject = subjectName(a.subjectId).localeCompare(subjectName(b.subjectId));
      if (bySubject) return bySubject;
      return (RAG_SORT[a.rag] - RAG_SORT[b.rag]) || a.name.localeCompare(b.name);
    });

  if (!list.length) {
    wrap.innerHTML = emptyBox("No matches", "Change the search or filters to see your topics.");
    return;
  }

  const today = todayISO();
  const rows = list.map((t) => {
    const last = t.lastStudied
      ? (dayDiff(t.lastStudied, today) === 0 ? "today" : `${dayDiff(t.lastStudied, today)}d ago`)
      : "—";
    return `<tr>
      <td>${esc(t.name)}${t.focus ? `<span class="focus-badge">Focus</span>` : ""}<span class="t-subject row-subject">${esc(subjectName(t.subjectId))}</span></td>
      <td class="col-subject"><span class="t-subject" style="margin:0">${esc(subjectName(t.subjectId))}</span></td>
      <td>
        <select class="rag-select rag-${t.rag}" data-role="rag" data-topic="${t.id}" aria-label="Rating for ${esc(t.name)}">
          ${RAG_ORDER.map((r) => `<option value="${r}" ${r === t.rag ? "selected" : ""}>${RAG_LABEL[r]}</option>`).join("")}
        </select>
      </td>
      <td>
        <select class="scope-select" data-role="scope" data-topic="${t.id}" aria-label="Mock scope for ${esc(t.name)}">
          ${SCOPE_ORDER.map((sc) => `<option value="${sc}" ${sc === t.mockScope ? "selected" : ""}>${SCOPE_LABEL[sc]}</option>`).join("")}
        </select>
      </td>
      <td class="col-last num">${last}</td>
      <td class="num"><div class="row-actions">
        <button class="focus-btn ${t.focus ? "is-on" : ""}" data-action="toggle-topic-focus" data-id="${t.id}" title="${t.focus ? "Remove extra emphasis" : "Add extra emphasis"}" aria-label="${t.focus ? "Remove extra emphasis" : "Add extra emphasis"}">★</button>
        <button class="icon-btn" data-action="studied" data-id="${t.id}" title="Mark studied today" aria-label="Mark studied today">✓</button>
        <button class="icon-btn" data-action="del-topic" data-id="${t.id}" title="Delete topic" aria-label="Delete topic">×</button>
      </div></td>
    </tr>`;
  }).join("");

  wrap.innerHTML = `<div class="table-scroll"><table>
    <thead><tr><th>Topic</th><th class="col-subject">Subject</th><th>Rating</th><th>Mock</th><th class="col-last num">Last studied</th><th></th></tr></thead>
    <tbody>${rows}</tbody>
  </table></div>`;
}

/* ---------------- plan engine ---------------- */

function planLengthFor(settings) {
  const start = validISO(settings.start) ? settings.start : defaultPlanStart();
  let days = 21;
  if (settings.daysMode === "real") {
    const target = firstExamDate() || lastMockDate();
    days = (target && target >= start) ? Math.min(400, dayDiff(start, target) + 1) : 21;
  } else if (settings.daysMode === "mock") {
    const last = lastMockDate();
    days = (last && last >= start) ? Math.min(90, dayDiff(start, last) + 1) : 21;
  } else if (settings.daysMode === "days") {
    days = Math.max(1, Math.min(400, Number(settings.days) || 21));
  }
  return { start, days };
}

function readSettings() {
  const weekday = Number($("#setWeekday")?.value ?? 300);
  const weekend = Number($("#setWeekend")?.value ?? 300);
  const session = Number($("#setSession")?.value ?? 20);
  const daysValue = $("#setDays")?.value || "real";
  const restRaw = $("#setRest")?.value ?? "";
  const startRaw = $("#setStart")?.value || "";
  const start = validISO(startRaw) ? startRaw : defaultPlanStart();

  let daysMode;
  if (daysValue === "real") daysMode = "real";
  else if (daysValue === "mock") daysMode = "mock";
  else daysMode = "days";
  const next = {
    scheduleModel: SCHEDULE_MODEL,
    start,
    restDates: Array.isArray(state.settings.restDates) ? state.settings.restDates.slice() : DEFAULT_REST_DATES.slice(),
    reducedDates: cleanReducedDates(state.settings.reducedDates),
    weekday,
    weekend,
    session,
    daysMode,
    days: daysMode === "days" ? (Number(daysValue) || 21) : 21,
    restDay: restRaw === "" ? null : Number(restRaw),
    style: $("#setStyle")?.value || "priority"
  };
  const horizon = planLengthFor(next);
  next.start = horizon.start;
  next.days = horizon.days;
  state.settings = next;
  save();
}

function restoreSettingsUI() {
  const s = state.settings;
  const set = (id, value) => {
    const el = $(id);
    if (!el) return;
    const val = value === null || value === undefined ? "" : String(value);
    if (el.options && !Array.from(el.options).some((o) => o.value === val)) {
      const opt = document.createElement("option");
      opt.value = val;
      opt.textContent = val;
      el.appendChild(opt);
    }
    el.value = val;
  };
  set("#setStart", validISO(s.start) ? s.start : defaultPlanStart());
  set("#setWeekday", s.weekday);
  set("#setWeekend", s.weekend);
  set("#setSession", s.session);
  if (s.daysMode === "mock" || s.daysMode === "real") set("#setDays", s.daysMode);
  else set("#setDays", s.days);
  set("#setRest", s.restDay);
  set("#setStyle", s.style || "balanced");
  syncStyleHint();
}

function syncStyleHint() {
  const hint = $("#styleHint");
  if (hint) hint.textContent = STYLE_HINT[$("#setStyle")?.value] || STYLE_HINT.balanced;
}

function subjectProximity(subjectId, assessments, date) {
  const next = assessments.find((a) => a.subjectId === subjectId && a.date >= date);
  if (!next) return 0;
  const d = dayDiff(date, next.date);
  return d <= 35 ? 35 - d : 0;
}

function pickTopic({ date, usedTopics, recent, style, subjectId, scopeActive, liveOnly, focusCapped, unitFocus, unitCounts }) {
  const weights = {
    balanced: { red: 62, amber: 34, green: 12, unrated: 55 },
    mock: { red: 58, amber: 32, green: 7, unrated: 52 },
    sprint: { red: 125, amber: 55, green: 4, unrated: 45 }
  }[style] || { red: 62, amber: 34, green: 12, unrated: 55 };

  let best = null;
  let bestScore = -Infinity;

  for (const topic of state.topics) {
    if (topic.subjectId !== subjectId) continue;
    if (scopeActive && topic.mockScope !== "in") continue;
    if (!scopeActive && topic.mockScope === "tbc") continue;
    if (liveOnly && !/live theatre|evaluating live/i.test(topic.name)) continue;
    if (focusCapped && topic.focus) continue;
    if (unitFocus && topic.unit && !unitFocus.includes(topic.unit)) continue;
    const used = usedTopics.get(topic.id) || 0;
    if (used >= 2) continue;

    const base = weights[topic.rag] ?? weights.unrated;
    const since = topic.lastStudied ? Math.max(0, dayDiff(topic.lastStudied, date)) : 60;
    const stale = Math.min(38, since * 0.9);
    const focusBoost = topic.focus ? 14 : 0;
    const recentCount = recent.filter((r) => r.topicId === topic.id && dayDiff(r.date, date) < 4).length;
    const unitPenalty = topic.unit && unitCounts ? (unitCounts.get(topic.unit) || 0) * 12 : 0;
    const score = base + stale + focusBoost - (recentCount * 30) - (used * 45) - unitPenalty + Math.random() * 5;

    if (score > bestScore) {
      bestScore = score;
      best = topic;
    }
  }
  return best;
}

function historyUnitsForPaper(paper) {
  const p = String(paper || "").toLowerCase();
  const units = new Set();
  if (/medicine|medieval|renaissance|germ theory|public health|nhs|penicillin|jenner|pasteur|koch|lister|chadwick|surgery/.test(p)) {
    units.add("medicine");
    units.add("western");
  }
  if (/western front|trench|british sector|ramc|fany/.test(p)) units.add("western");
  if (/elizabeth/.test(p)) units.add("elizabeth");
  if (/weimar|nazi/.test(p)) units.add("weimar");
  if (/superpower|cold war/.test(p)) units.add("coldwar");
  return [...units];
}

function historyUnitFocusForDate(date, assessments) {
  const lastMock = lastMockDate();
  if (lastMock && date > lastMock) return null;
  const next = assessments.find((a) => /history/i.test(subjectName(a.subjectId)) && a.date >= date);
  if (!next) return null;
  const units = historyUnitsForPaper(next.paper);
  return units.length ? units : null;
}

function selectSubjectForSlot({ date, assessments, scopeActive, usedSubjects, usedTopics, subjectCounts, subjectLastDay, dayIndex, historyId, historyCapDate }) {
  let best = null;
  let bestScore = -Infinity;

  for (const subject of state.subjects) {
    if (usedSubjects.has(subject.id)) continue;
    const topics = state.topics.filter((t) => t.subjectId === subject.id
      && (scopeActive ? t.mockScope === "in" : t.mockScope !== "tbc")
      && (usedTopics.get(t.id) || 0) < 2);
    if (!topics.length) continue;
    if (historyId && subject.id === historyId && historyCapDate) {
      const daysToHistory = dayDiff(date, historyCapDate);
      const cap = daysToHistory >= 0 && daysToHistory <= 3 ? 8 : 6;
      if (date <= historyCapDate && (subjectCounts.get(subject.id) || 0) >= cap) continue;
    }

    const counts = countRag(topics);
    const proximity = subjectProximity(subject.id, assessments, date);
    const nextAssessment = assessments.find((a) => a.subjectId === subject.id && a.date >= date);
    const daysTo = nextAssessment ? dayDiff(date, nextAssessment.date) : 999;
    const urgency = daysTo <= 2 ? 90 : daysTo <= 5 ? 55 : daysTo <= 10 ? 25 : 0;
    const lastDay = subjectLastDay.get(subject.id);
    const since = lastDay === undefined ? 14 : Math.max(0, dayIndex - lastDay);
    const total = subjectCounts.get(subject.id) || 0;
    const focusGap = subject.focus && since >= 2 ? 80 : 0;
    const score = (proximity * 2.2)
      + urgency
      + (counts.red * 2.4)
      + (counts.unrated * 0.5)
      + (subject.focus ? 35 : 0)
      + focusGap
      + Math.min(30, since * 4)
      - (total * 5)
      + (Math.random() * 4);

    if (score > bestScore) {
      bestScore = score;
      best = subject.id;
    }
  }
  return best;
}

const TASK_BANK = {
  red: [
    { tag: "Learn", text: "Spec page, then one-page map from memory" },
    { tag: "Recall", text: "Blank-page brain dump, check, fix gaps" },
    { tag: "Cards", text: "Make 10 flashcards from today's gaps" }
  ],
  amber: [
    { tag: "Exam Qs", text: "Three questions, then mark with the scheme" },
    { tag: "Explain", text: "Explain it aloud with no notes" },
    { tag: "Cards", text: "Test the deck, keep the fails" }
  ],
  green: [
    { tag: "Timed", text: "Timed past-paper section" },
    { tag: "Mark", text: "Mark-scheme teardown: exact wording" },
    { tag: "Teach", text: "Teach-back the three hardest questions" }
  ],
  unrated: [
    { tag: "Diagnose", text: "No-notes check: 5 questions, then rate this topic" },
    { tag: "Plan", text: "Plan a past-paper question, then check the scheme" },
    { tag: "Blurt", text: "Blurt what you know, then fill the gaps from the spec" }
  ]
};

const MATHS_TASKS = [
  { tag: "Questions", text: "10 mixed questions, no notes; mark and log gaps" },
  { tag: "Timed", text: "6 exam-style questions, timed" },
  { tag: "Fix", text: "Redo last week's errors, then 3 new questions" },
  { tag: "Past paper", text: "Past-paper questions by topic; check the scheme" },
  { tag: "Grade 7", text: "Two Grade 6–7 problems; write every step" }
];

const SPANISH_TASKS = [
  { tag: "Vocab", text: "20 words + 5 sentences out loud" },
  { tag: "Grammar", text: "Conjugate 8 verbs, then write 6 sentences" },
  { tag: "Listening", text: "Two listening tasks; check the transcript" },
  { tag: "Reading", text: "Two reading tasks; find the evidence" },
  { tag: "Translate", text: "10 sentences both ways; check accents and endings" },
  { tag: "Writing", text: "80-word task under time; check verb endings" },
  { tag: "Speaking", text: "Role-play or photocard; record and review" },
  { tag: "Recall", text: "Blank page: 5 phrases, 3 tenses, 3 opinions" }
];

const GEO_TASKS = [
  { tag: "Topic Qs", text: "Paper-bank questions on this topic — not a full paper" },
  { tag: "Case study", text: "Recall 5 facts and 2 examples, then check" },
  { tag: "8-mark", text: "Plan and write one 8-mark answer; mark it" },
  { tag: "Mark scheme", text: "What earns the top band? Write the pattern" }
];

const LIT_TASKS = [
  { tag: "Quotes", text: "Quote recall: 5 quotes, no notes" },
  { tag: "Plan", text: "Essay plan in 10 minutes, then check" },
  { tag: "Timed", text: "Timed paragraph: 15 minutes" },
  { tag: "Methods", text: "Methods hunt: 3 methods and their effects" },
  { tag: "Band check", text: "What moves this answer from Band 4 to 5?" }
];

const HISTORY_TASKS = [
  { tag: "Consequences", text: "Explain two consequences, then mark" },
  { tag: "16-mark", text: "Plan factors and a clear judgement" },
  { tag: "Recall", text: "Timeline recall: 8 dates and events" },
  { tag: "Sources", text: "Source utility: provenance and purpose" },
  { tag: "Exam Qs", text: "Three exam questions, then mark" }
];

const DT_TASKS = [
  { tag: "Materials", text: "Match 6 materials to properties and stock forms" },
  { tag: "Design", text: "10-minute iterative design: user, idea, test, improve" },
  { tag: "Calculations", text: "6 calculations: percentages, ratios, forces or moments" },
  { tag: "Exam Qs", text: "Three exam questions; mark with the scheme" },
  { tag: "Make", text: "Plan the manufacture: tools, processes and QC checks" }
];

const LANG_TASKS = [
  { tag: "Analysis", text: "One paragraph: quote, method, effect, reader" },
  { tag: "Writing", text: "25-minute descriptive or narrative piece; check" },
  { tag: "Plan", text: "Plan two answers in 10 minutes; check timings" },
  { tag: "Timed", text: "Timed section: 20 minutes, then mark" },
  { tag: "Proofread", text: "Proofread a past answer; fix errors" }
];

const DRAMA_LIVE_TASKS = [
  { tag: "All My Sons", text: "Write one evidence paragraph in the Theatre tab" },
  { tag: "War Horse", text: "One design moment → effect on the audience" },
  { tag: "Evaluate", text: "Moment, choice, effect, judgement" },
  { tag: "Recall", text: "Three specific moments from each production" }
];

function taskFor(topic, occurrence, index) {
  const subject = subjectName(topic.subjectId).toLowerCase();
  if (subject.includes("math")) return MATHS_TASKS[(index + occurrence) % MATHS_TASKS.length];
  if (subject.includes("spanish")) return SPANISH_TASKS[(index + occurrence) % SPANISH_TASKS.length];
  if (subject.includes("geograph")) return GEO_TASKS[(index + occurrence) % GEO_TASKS.length];
  if (subject.includes("design") && subject.includes("technolog")) return DT_TASKS[(index + occurrence) % DT_TASKS.length];
  if (subject.includes("english language")) return LANG_TASKS[(index + occurrence) % LANG_TASKS.length];
  if (subject.includes("english literature")) return LIT_TASKS[(index + occurrence) % LIT_TASKS.length];
  if (subject.includes("history")) return HISTORY_TASKS[(index + occurrence) % HISTORY_TASKS.length];
  if (subject.includes("drama") && /live theatre|evaluating live/i.test(topic.name)) {
    return DRAMA_LIVE_TASKS[occurrence % DRAMA_LIVE_TASKS.length];
  }
  const bank = TASK_BANK[topic.rag] || TASK_BANK.unrated;
  return bank[(index + occurrence) % bank.length];
}

function buildPlanLegacy(options) {
  const silent = Boolean(options && options.silent);
  readSettings();
  if (!state.topics.length) {
    toast("Add your topics first. The plan is built from your ratings.");
    showTab("topics");
    return;
  }

  const keepDone = new Set();
  if (options && options.keepDone && state.plan) {
    for (const day of state.plan.days || []) {
      for (const session of day.sessions || []) {
        if (session.done) keepDone.add(`${day.date}|${session.topicId}`);
      }
    }
  }

  const s = state.settings;
  const start = validISO(s.start) ? s.start : defaultPlanStart();
  const assessments = upcomingAssessments();
  const lastMock = lastMockDate();
  const recent = [];
  const days = [];
  const subjectCounts = new Map();
  const subjectLastDay = new Map();
  const usedTopics = new Map();
  const subjectTaskIndex = new Map();
  const focusCounts = new Map();
  const unitCounts = new Map();
  const historySubject = state.subjects.find((s) => /history/i.test(s.name));
  const historyAssessments = historySubject ? assessments.filter((a) => a.subjectId === historySubject.id).sort((a, b) => a.date.localeCompare(b.date)) : [];
  const firstHistoryDate = historyAssessments[0]?.date || null;
  const secondHistoryDate = historyAssessments[1]?.date || null;
  let historyAfterFirst = 0;
  let dramaLiveCount = 0;

  for (let i = 0; i < s.days; i += 1) {
    const date = addDays(start, i);
    const weekday = fromISO(date).getDay();
    const onDay = assessments.filter((a) => a.date === date);
    const labels = onDay.map((a) => `${a.kind === "mock" ? "Mock" : "Exam"} · ${subjectName(a.subjectId)}${a.paper ? ` ${a.paper}` : ""}`);
    const isWeeklyRest = s.restDay !== null && weekday === s.restDay;
    const isDateRest = Array.isArray(s.restDates) && s.restDates.includes(date);
    const isRest = isWeeklyRest || isDateRest;
    const scopeActive = Boolean(lastMock) && date <= lastMock;

    if (isRest) {
      days.push({ date, rest: true, restLabel: REST_DATE_LABELS[date] || "", sessions: [], assessments: labels });
      continue;
    }

    const baseCapacity = (weekday === 0 || weekday === 6) ? s.weekend : s.weekday;
    let slots = Math.floor(baseCapacity / s.session);
    if (onDay.length) slots = Math.min(slots, 1);
    slots = Math.max(0, slots);

    const usedSubjects = new Set();
    const sessions = [];
    const historyUnits = historyUnitFocusForDate(date, assessments);
    const forceHistory = Boolean(historySubject && firstHistoryDate && secondHistoryDate && date > firstHistoryDate && date < secondHistoryDate && !onDay.length && historyAfterFirst < 4);

    for (let k = 0; k < slots; k += 1) {
      const subjectId = forceHistory && !usedSubjects.has(historySubject.id)
        ? historySubject.id
        : selectSubjectForSlot({ date, assessments, scopeActive, usedSubjects, usedTopics, subjectCounts, subjectLastDay, dayIndex: i, historyId: historySubject?.id || null, historyCapDate: firstHistoryDate });
      if (!subjectId) break;
      usedSubjects.add(subjectId);

      const subjectLabel = subjectName(subjectId).toLowerCase();
      const isDrama = subjectLabel.includes("drama");
      const isHistory = subjectLabel.includes("history");
      const unitFocus = isHistory ? historyUnits : null;
      let liveOnly = isDrama && dramaLiveCount < 2;
      const focusCapped = scopeActive && (focusCounts.get(subjectId) || 0) >= 7;
      let topic = pickTopic({ date, usedTopics, recent, style: s.style, subjectId, scopeActive, liveOnly, focusCapped, unitFocus, unitCounts });
      if (!topic && liveOnly) {
        liveOnly = false;
        topic = pickTopic({ date, usedTopics, recent, style: s.style, subjectId, scopeActive, liveOnly: false, focusCapped, unitFocus, unitCounts });
      }
      if (!topic) {
        usedSubjects.delete(subjectId);
        continue;
      }
      if (liveOnly) dramaLiveCount += 1;
      if (topic.focus) focusCounts.set(topic.subjectId, (focusCounts.get(topic.subjectId) || 0) + 1);
      if (topic.unit) unitCounts.set(topic.unit, (unitCounts.get(topic.unit) || 0) + 1);
      if (subjectId === historySubject?.id && firstHistoryDate && date > firstHistoryDate) historyAfterFirst += 1;

      const occurrence = usedTopics.get(topic.id) || 0;
      const taskSeq = subjectTaskIndex.get(topic.subjectId) || 0;
      const task = taskFor(topic, occurrence, taskSeq);
      subjectTaskIndex.set(topic.subjectId, taskSeq + 1);
      sessions.push({
        id: uid(),
        topicId: topic.id,
        subjectId: topic.subjectId,
        tag: task.tag,
        task: task.text,
        minutes: s.session,
        done: keepDone.has(`${date}|${topic.id}`)
      });
      usedTopics.set(topic.id, occurrence + 1);
      subjectCounts.set(topic.subjectId, (subjectCounts.get(topic.subjectId) || 0) + 1);
      subjectLastDay.set(topic.subjectId, i);
      recent.push({ topicId: topic.id, date });
    }

    days.push({ date, rest: false, sessions, assessments: labels });
  }

  state.plan = {
    version: PLAN_VERSION,
    createdAt: todayISO(),
    start,
    style: s.style,
    daysMode: s.daysMode,
    mockEnd: lastMock,
    firstExam: firstExamDate(),
    days
  };
  save();
  renderAll();
  if (!silent) {
    showTab("plan");
    const target = state.plan.daysMode === "real" && state.plan.firstExam ? fmtDate(state.plan.firstExam) : null;
    toast(target
      ? `Plan built from ${fmtDate(start)}: mocks first, then the countdown to ${target}.`
      : start > todayISO() ? `Plan built. It starts on ${fmtDate(start)}.` : "Plan built. Start with the first session.");
  }
}

function renderMockBanner() {
  const el = $("#mockBanner");
  if (!el) return;
  const last = lastMockDate();
  if (!last || todayISO() > last) {
    el.innerHTML = "";
    return;
  }
  const out = state.topics.filter((t) => t.mockScope === "out").length;
  const tbc = state.topics.filter((t) => t.mockScope === "tbc").length;
  if (!out && !tbc) {
    el.innerHTML = "";
    return;
  }
  const parts = [];
  if (out) parts.push(`${out} topic${out === 1 ? " is" : "s are"} out of mock scope`);
  if (tbc) parts.push(`${tbc} topic${tbc === 1 ? " needs" : "s need"} confirmation`);
  el.innerHTML = `<div class="mock-banner">
    <span class="mock-flag">!</span>
    <div><strong>Mock boundary active until ${fmtDate(last)}.</strong> ${parts.join(" and ")}. These topics are not scheduled before the last mock. Biology stops at DNA; History excludes the Cold War.
    <button class="btn btn-small btn-ghost" data-action="goto" data-tab="topics">Review scope</button></div>
  </div>`;
}

function renderPaperLog() {
  const table = $("#paperTable");
  if (!table) return;
  const papers = state.papers.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const count = $("#paperCount");
  if (count) count.textContent = `${papers.length} logged`;

  if (!papers.length) {
    table.innerHTML = emptyBox("No papers logged", "Log each paper or question set after you use it. This protects Geography's small paper bank.");
    return;
  }

  const rows = papers.map((p) => `<tr>
    <td>${fmtDate(p.date)}</td>
    <td><span class="t-subject" style="margin:0">${esc(subjectName(p.subjectId))}</span></td>
    <td>${esc(p.paper)}</td>
    <td><span class="paper-pill ${p.kind === "full" ? "full" : ""}">${p.kind === "full" ? "Full paper" : "Topic Qs"}</span></td>
    <td class="num"><div class="row-actions"><button class="icon-btn" data-action="del-paper" data-id="${p.id}" aria-label="Delete paper log entry">×</button></div></td>
  </tr>`).join("");

  const geography = state.subjects.find((s) => /geograph/i.test(s.name));
  const geoPapers = geography ? papers.filter((p) => p.subjectId === geography.id) : [];
  const summary = geography
    ? `<p class="paper-summary">Geography: ${geoPapers.length} logged · ${geoPapers.filter((p) => p.kind === "full").length} full paper${geoPapers.filter((p) => p.kind === "full").length === 1 ? "" : "s"} used.</p>`
    : "";

  table.innerHTML = `${summary}<div class="table-scroll"><table>
    <thead><tr><th>Date</th><th>Subject</th><th>Paper or question</th><th>Used as</th><th></th></tr></thead>
    <tbody>${rows}</tbody>
  </table></div>`;
}

const THEATRE_FIELDS = [
  ["production", "Production", "Venue, director, date seen, staging style"],
  ["acting", "Acting", "Actor, voice, movement, timing, interaction"],
  ["direction", "Direction", "Interpretation, pace, focus, use of space"],
  ["design", "Design", "Set, costume, lighting, sound, props"],
  ["moments", "Key moments", "Moment → choice → effect on the audience"],
  ["evaluation", "Evaluation", "How effective? Judgement + evidence"],
  ["notes", "My notes", "Questions, quotes, anything to check"]
];

function renderTheatre() {
  const el = $("#theatreGrid");
  if (!el) return;
  const entries = Object.entries(state.theatre || {});
  if (!entries.length) {
    el.innerHTML = emptyBox("No productions", "Add a live theatre production to start your notes.");
    return;
  }
  el.innerHTML = entries.map(([key, prod]) => `<article class="card theatre-card">
    <header class="theatre-card-head">
      <div><p class="eyebrow">Live theatre</p><h2>${esc(prod.title || key)}</h2></div>
    </header>
    <p class="muted-small">${esc(prod.meta || "")}</p>
    <div class="theatre-fields">
      ${THEATRE_FIELDS.map(([field, label, placeholder]) => `<label class="theatre-field${field === "notes" ? " note" : ""}">
        <span>${label}</span>
        <textarea data-role="theatre" data-production="${key}" data-field="${field}" placeholder="${esc(placeholder)}">${esc(prod[field] || "")}</textarea>
      </label>`).join("")}
    </div>
  </article>`).join("");
}

/* ---------------- full render ---------------- */

function renderAll() {
  renderStats();
  renderToday();
  renderNextUp();
  renderWeakSpots();
  renderReport();
  renderTimetable("mock");
  renderTimetable("exam");
  renderSubjectCards();
  renderSubjectSelects();
  renderSubjectTools();
  renderTopics();
  renderMockBanner();
  renderPlan();
  renderPaperLog();
  renderTheatre();
  const prompt = $("#aiPrompt");
  if (prompt) prompt.value = buildCoachPrompt();
  if (typeof ttRefreshFromState === "function") ttRefreshFromState(true);
}

/* ---------------- actions ---------------- */

function handleAction(action, btn) {
  switch (action) {
    case "goto":
      showTab(btn.dataset.tab);
      break;
    case "plan-today": {
      const startInput = $("#setStart");
      if (startInput) startInput.value = todayISO();
      // fall through to generate so the plan is rebuilt from today
    }
    case "generate": {
      const doneCount = state.plan ? state.plan.days.flatMap((d) => d.sessions).filter((s) => s.done).length : 0;
      if (doneCount && !confirm(`Rebuild the plan? ${doneCount} ticked session${doneCount === 1 ? "" : "s"} will be cleared. Ratings and dates stay.`)) return;
      buildPlan();
      break;
    }
    case "clear-plan":
      if (!confirm("Clear the plan? Your ratings, dates and notes stay.")) return;
      state.plan = null;
      save();
      renderAll();
      toast("Plan cleared.");
      break;
    case "jump-papers": {
      const log = $("#paperLog");
      if (log) log.scrollIntoView({ block: "start", behavior: "instant" });
      break;
    }
    case "toggle-session": {
      if (!state.plan) break;
      for (const day of state.plan.days) {
        const session = day.sessions.find((s) => s.id === btn.dataset.id);
        if (!session) continue;
        session.done = !session.done;
        if (session.done) {
          const topic = getTopic(session.topicId);
          if (topic) topic.lastStudied = todayISO();
        }
        save();
        renderAll();
        toast(session.done ? "Nice. Rate yourself after the session." : "Marked as not done.");
        break;
      }
      break;
    }
    case "studied": {
      const topic = getTopic(btn.dataset.id);
      if (!topic) break;
      topic.lastStudied = todayISO();
      save();
      renderAll();
      toast("Marked studied today.");
      break;
    }
    case "del-topic": {
      const topic = getTopic(btn.dataset.id);
      if (!topic) break;
      if (!confirm(`Delete "${topic.name}"? This removes it from the plan.`)) return;
      state.topics = state.topics.filter((t) => t.id !== btn.dataset.id);
      if (state.plan) {
        state.plan.days.forEach((d) => { d.sessions = d.sessions.filter((s) => s.topicId !== btn.dataset.id); });
      }
      save();
      renderAll();
      toast("Topic removed. Rebuild the plan to refill the gap.");
      break;
    }
    case "del-subject": {
      const subject = state.subjects.find((s) => s.id === btn.dataset.id);
      if (!subject) break;
      const n = state.topics.filter((t) => t.subjectId === subject.id).length;
      if (!confirm(`Delete ${subject.name}? This also deletes its ${n} topic${n === 1 ? "" : "s"}.`)) return;
      state.subjects = state.subjects.filter((s) => s.id !== subject.id);
      state.topics = state.topics.filter((t) => t.subjectId !== subject.id);
      if (state.plan) {
        state.plan.days.forEach((d) => {
          d.sessions = d.sessions.filter((s) => state.subjects.some((x) => x.id === s.subjectId));
        });
      }
      save();
      renderAll();
      toast(`${subject.name} deleted. Rebuild the plan to refill its slots.`);
      break;
    }
    case "quick-subject": {
      const name = btn.dataset.name;
      if (state.subjects.some((s) => s.name.toLowerCase() === name.toLowerCase())) {
        toast("You already have that subject.");
        break;
      }
      ensureSubject(name);
      save();
      renderAll();
      toast(`${name} added.`);
      break;
    }
    case "del-mock":
    case "del-exam": {
      if (!confirm("Remove this paper? The plan will use the changed dates only after you rebuild it.")) return;
      const key = action === "del-mock" ? "mocks" : "exams";
      state[key] = state[key].filter((a) => a.id !== btn.dataset.id);
      save();
      renderAll();
      toast("Paper removed. Rebuild the plan to use the new dates.");
      break;
    }
    case "del-paper": {
      if (!confirm("Remove this paper from the log?")) return;
      state.papers = state.papers.filter((p) => p.id !== btn.dataset.id);
      save();
      renderPaperLog();
      toast("Paper log entry removed.");
      break;
    }
    case "toggle-topic-focus": {
      const topic = getTopic(btn.dataset.id);
      if (!topic) break;
      topic.focus = !topic.focus;
      save();
      renderAll();
      toast(topic.focus ? "Extra emphasis added. Rebuild the plan to apply it." : "Extra emphasis removed.");
      break;
    }
    case "toggle-subject-focus": {
      const subject = state.subjects.find((s) => s.id === btn.dataset.id);
      if (!subject) break;
      const high = subjectPriority(subject) === "high";
      subject.priority = high ? "medium" : "high";
      subject.focus = !high;
      save();
      renderAll();
      toast(subject.focus ? `${subject.name} now has high priority. Rebuild the plan.` : `${subject.name} is now medium priority. Rebuild the plan.`);
      break;
    }
    case "copy-prompt":
      copyPrompt();
      break;
    case "copy-prompt-data":
      copyPromptData();
      break;
    case "export":
      exportJSON();
      break;
    case "reset-data":
      resetToSeed();
      break;
    default:
      break;
  }
}

function copyText(text, successMessage) {
  const fallback = () => {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    try { document.execCommand("copy"); toast(successMessage); }
    catch (err) { toast("Select the text and copy it by hand."); }
    area.remove();
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => toast(successMessage)).catch(fallback);
  } else {
    fallback();
  }
}

function copyPrompt() {
  const area = $("#aiPrompt");
  copyText(area ? area.value : buildCoachPrompt(), "Prompt copied. Paste it into your AI chat.");
}

function copyPromptData() {
  copyText(`${buildCoachPrompt()}\n\n---\n\n${buildDataBrief()}`, "Prompt and full data copied. Paste both into your AI chat.");
}

function buildCoachPrompt() {
  const subjects = state.subjects.map((s) => `${s.name} (${s.meta || "board TBC"})`).join("; ");
  const mocks = upcomingAssessments("mock");
  const exams = upcomingAssessments("exam");
  const mockWindow = mocks.length ? `${fmtDate(mocks[0].date)} to ${fmtDate(mocks[mocks.length - 1].date)}` : "[paste]";
  const examWindow = exams.length ? `${fmtDate(exams[0].date)} to ${fmtDate(exams[exams.length - 1].date)}` : "[paste]";
  const reportLine = state.report && state.report.headline ? state.report.headline : "[paste grades and teacher comments]";

  return COACH_PROMPT
    .replace("[list them, e.g. Maths Edexcel, English Language AQA]", subjects || "[list them]")
    .replace("Mock dates: [paste]. Real exam dates: [paste].", `Mock dates: ${mockWindow}. Real exam dates: ${examWindow}.\n- Mock rules: Biology up to DNA molecules only; History excludes the Cold War; English Literature anthology is awaiting confirmation; English Language mock content is to be confirmed. Do not schedule material outside these boundaries.`)
    .replace("[paste grades and teacher comments]", reportLine)
    .replace("[paste: Subject | Topic | RAG]", "Use the RAG data in the section after this prompt. Red = not secure, Amber = shaky, Green = secure, Unrated = no evidence yet.");
}

function buildDataBrief() {
  const lines = [];
  lines.push("# My GCSE data");
  lines.push("Target: grade 9 in every subject. Mocks first.");
  lines.push("");
  lines.push("## Subjects");
  for (const s of state.subjects) {
    const bits = [`- ${s.name}`, s.meta || "board TBC"];
    if (s.reportGrade !== null && s.reportGrade !== undefined && s.reportGrade !== "") bits.push(`report grade ${s.reportGrade}`);
    if (subjectPriority(s) === "high") bits.push("high priority");
    else if (subjectPriority(s) === "low") bits.push("lower urgency");
    lines.push(bits.join(" — "));
    if (s.note) lines.push(`  Note: ${s.note}`);
  }

  lines.push("");
  lines.push("## Report");
  lines.push(`${state.report.term || "Recent report"}: ${state.report.headline || ""}`);
  for (const p of state.report.points) lines.push(`- ${p.label}: ${p.text}`);

  lines.push("");
  lines.push("## Mock timetable");
  for (const a of allAssessments().filter((x) => x.kind === "mock")) {
    lines.push(`- ${fmtDate(a.date)} ${a.time || "time TBC"} — ${subjectName(a.subjectId)} — ${a.paper || "paper TBC"}${a.duration ? ` (${fmtDuration(a.duration)})` : ""}${a.note ? ` — ${a.note}` : ""}`);
  }

  lines.push("");
  lines.push("## Summer 2027 exam timetable");
  for (const a of allAssessments().filter((x) => x.kind === "exam")) {
    lines.push(`- ${fmtDate(a.date)} ${a.time || "time TBC"} — ${subjectName(a.subjectId)} — ${a.paper || "paper TBC"}${a.duration ? ` (${fmtDuration(a.duration)})` : ""}`);
  }

  lines.push("");
  lines.push("## RAG ratings and mock scope");
  lines.push("Only schedule topics marked in scope for the January mocks. Marked-out and TBC topics are not in the mock.");
  for (const s of state.subjects) {
    lines.push(`### ${s.name}`);
    for (const t of state.topics.filter((x) => x.subjectId === s.id)) {
      const flags = [];
      if (t.mockScope === "out") flags.push("out of mock scope");
      if (t.mockScope === "tbc") flags.push("mock scope needs confirmation");
      if (t.focus) flags.push("extra emphasis");
      lines.push(`- ${t.name} — ${RAG_LABEL[t.rag].toUpperCase()}${flags.length ? ` (${flags.join("; ")})` : ""}`);
    }
  }

  return lines.join("\n");
}

/* ---------------- forms ---------------- */

function handleAssessmentSubmit(form) {
  const data = new FormData(form);
  const date = String(data.get("date") || "");
  const rawSubject = String(data.get("subject") || "").trim();
  if (!date || !rawSubject) { toast("Add a date and a subject."); return; }
  const subject = ensureSubject(rawSubject);
  const entry = {
    id: uid(),
    date,
    time: String(data.get("time") || ""),
    paper: String(data.get("paper") || "").trim(),
    subjectId: subject.id
  };
  const isMock = form.dataset.kind === "mock";
  if (isMock) state.mocks.push(entry); else state.exams.push(entry);
  save();
  form.reset();
  renderAll();
  toast(`${subject.name} added. Rebuild the plan to use the new date.`);
}

function addSubject(name) {
  const clean = canonicalSubjectName(name);
  if (!clean) { toast("Give the subject a name."); return null; }
  if (state.subjects.some((s) => s.name.toLowerCase() === clean.toLowerCase())) {
    toast("You already have that subject.");
    return state.subjects.find((s) => s.name.toLowerCase() === clean.toLowerCase());
  }
  const subject = ensureSubject(clean);
  save();
  renderAll();
  toast(`${subject.name} added. Add topics, then rebuild the plan.`);
  return subject;
}

function handleTopicSubmit(form) {
  const data = new FormData(form);
  const subjectId = String(data.get("subjectId") || "");
  const name = String(data.get("name") || "").trim();
  const rag = normalizeRag(data.get("rag")) || "red";
  const mockScope = normalizeScope(data.get("mockScope"));
  if (!subjectId) { toast("Add a subject first."); return; }
  if (!name) { toast("Give the topic a name."); return; }
  if (state.topics.some((t) => t.subjectId === subjectId && t.name.toLowerCase() === name.toLowerCase())) {
    toast("That topic is already on your list.");
    return;
  }
  state.topics.push({ id: uid(), subjectId, name, rag, mockScope, focus: false, lastStudied: null });
  save();
  form.reset();
  const select = $("#topicSubject");
  if (select) select.value = subjectId;
  renderAll();
  toast("Topic added. Rebuild the plan to include it.");
}

function handleBulkSubmit(form) {
  const data = new FormData(form);
  const text = String(data.get("bulk") || "");
  let added = 0;
  let skipped = 0;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const parts = line.split("|").map((p) => p.trim());
    if (parts.length < 3) { skipped += 1; continue; }
    const subjectNameRaw = parts[0];
    const topicName = parts[1];
    const rag = normalizeRag(parts[2]);
    const mockScope = normalizeScope(parts[3]);
    if (!subjectNameRaw || !topicName || !rag) { skipped += 1; continue; }
    const subject = ensureSubject(subjectNameRaw);
    const duplicate = state.topics.some((t) => t.subjectId === subject.id && t.name.toLowerCase() === topicName.toLowerCase());
    if (duplicate) { skipped += 1; continue; }
    state.topics.push({ id: uid(), subjectId: subject.id, name: topicName, rag, mockScope, focus: false, lastStudied: null });
    added += 1;
  }

  save();
  form.reset();
  renderAll();
  toast(added ? `${added} topic${added === 1 ? "" : "s"} imported${skipped ? `, ${skipped} skipped` : ""}.` : "Nothing imported. Check the format: Subject | Topic | red.");
}

function handlePaperSubmit(form) {
  const data = new FormData(form);
  const date = String(data.get("date") || "");
  const subjectId = String(data.get("subjectId") || "");
  const paper = String(data.get("paper") || "").trim();
  const kind = String(data.get("kind") || "topic") === "full" ? "full" : "topic";
  if (!date || !subjectId || !paper) { toast("Add a date, subject and paper."); return; }
  state.papers.push({ id: uid(), date, subjectId, paper, kind });
  save();
  form.reset();
  renderAll();
  const select = $("#paperSubject");
  if (select) select.value = subjectId;
  toast("Paper logged. You will not use it twice by accident.");
}

/* ---------------- data tools ---------------- */

function exportJSON() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `grade9hq-${todayISO()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  toast("Data exported.");
}

function loadImport(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(String(reader.result));
      if (!data || !Array.isArray(data.subjects) || !Array.isArray(data.topics)) throw new Error("bad shape");
      if (!confirm("Replace your current data with this file?")) return;
      state = normalizeState(data);
      save();
      restoreSettingsUI();
      renderAll();
      toast("Data imported.");
    } catch (err) {
      toast("That file is not a Grade 9 HQ export.");
    }
  };
  reader.readAsText(file);
}

function resetToSeed() {
  if (!window.GRADE9HQ_SEED) {
    toast("The original data file is missing.");
    return;
  }
  if (!confirm("Replace your edits with the original report, timetable and RAG data?")) return;
  state = loadSeedState();
  save();
  ui.search = "";
  ui.subject = "all";
  ui.rag = "all";
  ui.scope = "all";
  const search = $("#topicSearch");
  if (search) search.value = "";
  restoreSettingsUI();
  renderAll();
  buildPlan({ silent: true });
  showTab("today", false);
  toast("Original data restored and a new plan built.");
}

/* ============================================================
   Plan engine v5 — full mock coverage, priorities and guides
   ============================================================ */

const TASK_BANKS_V5 = {
  maths: [
    { tag: "Questions", text: "5 mixed questions, no notes; mark and log every gap" },
    { tag: "Timed", text: "4 exam-style questions in 16 minutes; check the scheme" },
    { tag: "Fix", text: "Redo 2 recent errors, then 2 new questions" },
    { tag: "Past paper", text: "Past-paper questions by topic; check the mark scheme" },
    { tag: "Grade 7", text: "One Grade 6–7 problem; write every step" }
  ],
  spanish: [
    { tag: "Vocab", text: "Learn 12 words, then recall 10 from memory" },
    { tag: "Grammar", text: "Conjugate 5 verbs, then write 4 sentences" },
    { tag: "Listening", text: "Two short listening tasks; check the transcript" },
    { tag: "Reading", text: "Two short reading tasks; underline the evidence" },
    { tag: "Translate", text: "6 short sentences both ways; check accents and endings" },
    { tag: "Writing", text: "40-word task in 12 minutes; check verb endings" },
    { tag: "Speaking", text: "Role-play or photocard; record and review" },
    { tag: "Recall", text: "Blank page: 5 phrases, 2 tenses, 2 opinions" }
  ],
  geography: [
    { tag: "Topic Qs", text: "Topic questions only — do not use a full paper" },
    { tag: "Case study", text: "Recall 5 facts and 2 examples, then check" },
    { tag: "8-mark", text: "Plan and write one 8-mark answer; mark it" },
    { tag: "Mark scheme", text: "Write the top-band pattern from the mark scheme" }
  ],
  "english-lit": [
    { tag: "Quotes", text: "Quote recall: 3 quotes from your notes, then check" },
    { tag: "Plan", text: "Essay plan in 8 minutes, then check" },
    { tag: "Timed", text: "One timed paragraph in 12 minutes; mark" },
    { tag: "Methods", text: "Three methods and their effects, no notes" },
    { tag: "Band check", text: "Mark a past answer using the bands; list two fixes" }
  ],
  history: [
    { tag: "Consequences", text: "Two explained consequences, then mark" },
    { tag: "16-mark", text: "Plan three factors and a clear judgement" },
    { tag: "Recall", text: "Timeline recall: 6 dates and events" },
    { tag: "Sources", text: "Source utility: content, own knowledge, provenance" },
    { tag: "Exam Qs", text: "Two exam questions, then mark" }
  ],
  dt: [
    { tag: "Materials", text: "Match 5 materials to properties and stock forms" },
    { tag: "Design", text: "8-minute iterative design: user, idea, test, improve" },
    { tag: "Calculations", text: "5 calculations: percentages, ratios, forces or moments" },
    { tag: "Exam Qs", text: "Two exam questions; mark with the scheme" },
    { tag: "Make", text: "Plan the manufacture: tools, processes and QC checks" }
  ],
  "english-lang": [
    { tag: "Analysis", text: "One paragraph: quote, method, effect, reader" },
    { tag: "Writing", text: "20-minute descriptive or narrative piece; check" },
    { tag: "Plan", text: "Plan two answers in 8 minutes; check timings" },
    { tag: "Timed", text: "One timed section in 15 minutes; mark" },
    { tag: "Proofread", text: "Proofread a past answer; fix three errors" }
  ],
  drama: [
    { tag: "Roles", text: "Match 6 theatre roles to their responsibilities" },
    { tag: "Design", text: "Two design choices and their effects on the audience" },
    { tag: "Set text", text: "One key moment: choice → effect → judgement" },
    { tag: "Terminology", text: "Define 8 theatre terms and use 4 in sentences" },
    { tag: "Evaluate", text: "One live theatre paragraph: moment, choice, effect, judgement" }
  ],
  biology: [
    { tag: "Learn", text: "Read one spec point, then write a one-page map from memory" },
    { tag: "Recall", text: "Blank-page recall: 6 facts, then check the gaps" },
    { tag: "Exam Qs", text: "Two exam questions; mark with the scheme" },
    { tag: "Cards", text: "Make 8 flashcards from today's gaps, then test" },
    { tag: "Explain", text: "Explain the process aloud with no notes" }
  ]
};

const LIVE_DRAMA_BANK = [
  { tag: "All My Sons", text: "One evidence paragraph in Theatre notes: moment, choice, effect" },
  { tag: "War Horse", text: "One design moment and its effect on the audience" },
  { tag: "Evaluate", text: "Moment → choice → effect → judgement, in one paragraph" },
  { tag: "Recall", text: "Three specific moments from each production" }
];

const FIRST_BANK_V5 = {
  red: [
    { tag: "Learn", text: "Read the spec page, then write a one-page map from memory" },
    { tag: "Recall", text: "Blank-page brain dump, check, fix gaps" },
    { tag: "Cards", text: "Make 8 flashcards from today's gaps, then test" }
  ],
  amber: [
    { tag: "Exam Qs", text: "Two exam questions, then mark with the scheme" },
    { tag: "Explain", text: "Explain it aloud with no notes" },
    { tag: "Cards", text: "Test your deck; keep the cards you miss" }
  ],
  green: [
    { tag: "Timed", text: "One timed exam question; mark it" },
    { tag: "Exam Qs", text: "Two mixed questions; check the exact wording" },
    { tag: "Teach", text: "Teach back the three hardest points" }
  ],
  unrated: [
    { tag: "Diagnose", text: "No-notes check: 5 questions, then rate this topic" },
    { tag: "Plan", text: "Plan an exam answer, then check the scheme" },
    { tag: "Blurt", text: "Blurt what you know, then fill gaps from the spec" }
  ]
};

const REVISIT_BANK_V5 = {
  red: [
    { tag: "Recall", text: "Closed-book recall: 5 key facts, then mark" },
    { tag: "Exam Qs", text: "Two exam questions; mark and fix the gaps" },
    { tag: "Cards", text: "Test 10 flashcards; re-test the misses" }
  ],
  amber: [
    { tag: "Exam Qs", text: "Two exam questions in 15 minutes; mark" },
    { tag: "Explain", text: "Explain the topic aloud with no notes" },
    { tag: "Recall", text: "Write 6 facts from memory, then check" }
  ],
  green: [
    { tag: "Timed", text: "One timed exam question; mark with the scheme" },
    { tag: "Exam Qs", text: "Mixed retrieval: 6 quick questions" },
    { tag: "Mark", text: "Mark a past answer; write two fixes" }
  ],
  unrated: [
    { tag: "Exam Qs", text: "Two exam questions; mark with the scheme" },
    { tag: "Recall", text: "No-notes check: 5 questions, then fix gaps" },
    { tag: "Cards", text: "Make 8 cards from your gaps; test them" }
  ]
};

const GUIDE_TAG_MAP = {
  Learn: "learn", Diagnose: "learn", Blurt: "learn",
  Cards: "retrieval", Recall: "retrieval", Quotes: "quotes", Vocab: "retrieval", Timeline: "retrieval", "Case study": "retrieval", Materials: "retrieval", Terminology: "retrieval", Roles: "retrieval",
  Listening: "listening", Reading: "reading", Translate: "translate", Speaking: "speaking", Grammar: "grammar", Writing: "writing",
  Analysis: "analysis", Proofread: "proofread", Design: "design", Make: "design",
  "16-mark": "judgement", Sources: "sources", Consequences: "consequences", Calculations: "calculations",
  Fix: "fix", Explain: "explain", Teach: "explain",
  "All My Sons": "live", "War Horse": "live", Evaluate: "live", "Set text": "live",
  Mark: "mark", "Band check": "mark", "Mark scheme": "mark", Plan: "plan"
};

const GUIDE_SPECS = {
  learn: {
    finish: "Prove it: without notes, you answer 5 quick questions on {topic} (or say 5 key facts) and get at least 4 right. Fix any miss and try again.",
    parts: [[0.15, "Close the book. Write everything you remember about {topic}."], [0.30, "Open your spec or notes. Fill the gaps in a different colour."], [0.30, "Cover your notes. Write or say 5 key facts about {topic} from memory."], [0.25, "Prove it: check your 5 facts. Fix each miss now, then say all 5 again with no notes."]]
  },
  retrieval: {
    finish: "Prove it: you scored at least 7/8 from memory and got every missed fact right on a second test.",
    parts: [[0.15, "With no notes, write or say what you know about {topic}."], [0.30, "Check your notes. Fix gaps and pick 8 facts, words or examples to learn."], [0.30, "Cover the answers. Test yourself on all 8 from memory and mark each one."], [0.25, "Prove it: re-test every miss. Keep going until you get all 8 right with no notes."]]
  },
  quotes: {
    finish: "Prove it: you wrote 3 quotations from memory, checked every word and re-tested any miss until all 3 are exact. Use only quotations from your own notes or the text.",
    parts: [[0.15, "With no notes, write the quotations you know for {topic}. Use only quotations from your own notes or the text. Do not guess."], [0.30, "Check every word against your notes or the text. Pick 3 short quotations to learn."], [0.30, "Cover the page. Write all 3 quotations from memory and check every word."], [0.25, "Prove it: re-test any quotation with a mistake until you write all 3 exactly."]]
  },
  listening: {
    finish: "Prove it: you got at least 4/5 on the listening questions and corrected every miss.",
    parts: [[0.15, "Read the questions first. Predict 5 words or phrases you may hear."], [0.40, "Do two short listening tasks without pausing."], [0.20, "Check the transcript. Write down every word or detail you missed."], [0.25, "Prove it: listen again and answer 5 questions from memory. You need 4/5. Replay and fix any miss."]]
  },
  reading: {
    finish: "Prove it: you got at least 4/5 on the questions and underlined the exact words that prove each answer.",
    parts: [[0.15, "Read the questions first. Underline the key words."], [0.40, "Do both short reading tasks. Underline the evidence in the text."], [0.20, "Check your answers. Find the exact words that prove each one."], [0.25, "Prove it: cover the text. Answer 5 quick questions from memory and get 4/5. Check the words that prove each answer."]]
  },
  translate: {
    finish: "Prove it: you translated 6 sentences with no notes and re-translated 2 corrected sentences correctly.",
    parts: [[0.15, "Check the verb endings, agreements and accents you will need."], [0.40, "Translate 6 short sentences both ways with no notes."], [0.20, "Check against the answers. Correct errors in another colour."], [0.25, "Prove it: cover the answers. Redo the 2 sentences you got wrong until both are right from memory."]]
  },
  speaking: {
    finish: "Prove it: you recorded a full answer with no notes, then said 5 key phrases from memory.",
    parts: [[0.15, "Read the role-play or photocard. Note 5 key phrases."], [0.40, "Speak your answer aloud and record it with no notes."], [0.20, "Listen back. Note verb endings, accents and any long pauses."], [0.25, "Prove it: cover your notes. Say 5 key phrases from memory, then record the weakest part again, better."]]
  },
  grammar: {
    finish: "Prove it: you scored at least 5/6 closed-book and redid the wrong ones until both were right.",
    parts: [[0.15, "Write the verb endings or grammar rule from memory."], [0.35, "Do 6 short grammar questions without notes."], [0.25, "Check and correct. Write the rule beside each mistake."], [0.25, "Prove it: cover the answers. Redo 2 questions you got wrong and get both right with no notes."]]
  },
  writing: {
    finish: "Prove it: you wrote a full answer in time, fixed 3 points and can say your 3 best phrases from memory.",
    parts: [[0.10, "Plan 3 short paragraphs: idea, detail or evidence, effect."], [0.40, "Write the task closed-book on {topic}. Keep checking endings, punctuation and tone."], [0.25, "Mark against the scheme or success criteria. Circle 3 fixes."], [0.25, "Prove it: cover your answer. Say your 3 best phrases from memory, then rewrite the weakest sentence with one fix."]]
  },
  analysis: {
    finish: "Prove it: you said your point, two quotations, method and effect with no notes, then rewrote the paragraph to fix one lost mark.",
    parts: [[0.10, "Read the extract for {topic}. Choose 2 short quotations or details."], [0.40, "Write one clear paragraph: point, evidence, method, effect, link."], [0.25, "Mark it against the scheme. Circle one lost mark."], [0.25, "Prove it: cover your answer. Say the point, both quotations and the effect from memory, then rewrite the paragraph with that one fix."]]
  },
  proofread: {
    finish: "Prove it: you found and fixed 3 real errors and can write your 2 most common error rules from memory.",
    parts: [[0.15, "Read your past answer on {topic} once for meaning."], [0.35, "Find and fix 3 errors in spelling, punctuation or grammar."], [0.25, "Check against the mark scheme or a model answer."], [0.25, "Prove it: cover your corrections. Write your 2 most common errors and the rule for each from memory."]]
  },
  design: {
    finish: "Prove it: your plan meets the brief and you can explain your idea and 3 key choices with no notes.",
    parts: [[0.15, "Read the brief for {topic}. Note the user's needs and 2 constraints."], [0.45, "Sketch your idea or write the manufacture plan step by step."], [0.20, "Check it: materials, processes, safety and quality control."], [0.20, "Prove it: cover your notes. Explain your idea and 3 key choices aloud, then add anything you missed."]]
  },
  exam: {
    finish: "Prove it: you marked your answer, wrote the fix and answered the lost-mark part again with no notes to get it right.",
    parts: [[0.15, "Read the question on {topic}. Write 2–3 key points you will use."], [0.45, "Answer closed-book. Show every step or point."], [0.20, "Mark with the mark scheme. Circle every lost mark and write the fix."], [0.20, "Prove it: cover your answer. Redo the part you lost marks on with no notes and check it earns the mark."]]
  },
  calculations: {
    finish: "Prove it: you redid your wrong calculation with no notes, showed every line and got it right.",
    parts: [[0.10, "Write the formula or method you need for {topic}."], [0.45, "Do 5 calculations. Show every line of working."], [0.20, "Check methods, arithmetic and units."], [0.25, "Prove it: cover your working. Redo the one you got wrong from scratch and check every step and unit."]]
  },
  sources: {
    finish: "Prove it: you can answer each source from memory with content, a linked fact and one provenance point.",
    parts: [[0.15, "Read both sources for {topic}. Underline what each one shows for the question."], [0.40, "Answer each source in turn: content → own knowledge → provenance."], [0.20, "Check the mark scheme. Add any missing link or fact."], [0.25, "Prove it: cover your answer. Say each source's content, one linked fact and provenance from memory, then rewrite the weakest sentence."]]
  },
  consequences: {
    finish: "Prove it: you wrote two explained consequences with precise evidence and redid the weaker one from memory with the missing detail.",
    parts: [[0.10, "Read the question on {topic} and choose two consequences."], [0.45, "Write two explained consequences with precise evidence."], [0.20, "Mark with the mark scheme."], [0.25, "Prove it: cover your answer. Say both consequences and their evidence from memory, then rewrite the weaker one with the missing detail."]]
  },
  judgement: {
    finish: "Prove it: from memory, you gave a clear judgement, three factors and one piece of evidence for each side.",
    parts: [[0.15, "Write your line of argument and 3 factors for {topic}."], [0.40, "Add precise evidence for both sides and your criteria."], [0.20, "Check against the question and the mark scheme."], [0.25, "Prove it: cover your plan. Say your judgement, 3 factors and one piece of evidence for each side from memory."]]
  },
  plan: {
    finish: "Prove it: you said your main idea, 3 key points and one piece of evidence for each from memory.",
    parts: [[0.15, "Read the question on {topic}. Write your main idea and 3 key points."], [0.40, "Add evidence, quotations, dates or formulae for each point. Use only quotations from your own notes or the text."], [0.20, "Check it answers the exact question and fits the time."], [0.25, "Prove it: cover your plan. Say your main idea, 3 key points and one piece of evidence for each from memory."]]
  },
  fix: {
    finish: "Prove it: you redid both recent errors with no notes, got them right and wrote the rule for each.",
    parts: [[0.15, "Look only at your 2 recent errors on {topic}."], [0.40, "Redo them from scratch with no notes."], [0.20, "Check each step. Write why you slipped."], [0.25, "Prove it: cover your working. Redo both errors again and write the rule for each from memory."]]
  },
  explain: {
    finish: "Prove it: you explained {topic} with no notes and then answered 3 quick questions on it correctly.",
    parts: [[0.15, "Make a 5-point plan from memory for {topic}."], [0.40, "Explain it aloud or in writing with no notes."], [0.20, "Check against the spec. Add missing key terms."], [0.25, "Prove it: cover your notes. Answer 3 quick questions on {topic} and explain any key term you missed."]]
  },
  live: {
    finish: "Prove it: with no notes, you said the moment, choice, effect and judgement using one precise theatre term. Use only details you remember.",
    parts: [[0.15, "Choose one exact moment for {topic}. Use only details you remember."], [0.40, "Write or say the moment, the choice (acting, direction or design) and its effect."], [0.20, "Add a judgement: how effective was it, and why?"], [0.25, "Prove it: cover your notes. Say the moment, choice, effect and judgement from memory, using one precise theatre term."]]
  },
  mark: {
    finish: "Prove it: you wrote the exact wording for the next mark from memory, then rewrote your weakest part without notes.",
    parts: [[0.15, "Read the question, mark scheme or band descriptors for {topic}."], [0.35, "Mark your answer line by line. Count every mark."], [0.20, "Write the exact wording that earns the next mark."], [0.30, "Prove it: cover the mark scheme. Say the exact wording for the next mark from memory, then rewrite your weakest part with no notes."]]
  }
};

function guideKeyFor(topic) {
  const label = subjectName(topic.subjectId).toLowerCase();
  if (label.includes("math")) return "maths";
  if (label.includes("spanish")) return "spanish";
  if (label.includes("geograph")) return "geography";
  if (label.includes("english literature")) return "english-lit";
  if (label.includes("english language")) return "english-lang";
  if (label.includes("history")) return "history";
  if (label.includes("design") && label.includes("technolog")) return "dt";
  if (label.includes("drama")) return "drama";
  if (label.includes("biolog")) return "biology";
  return "general";
}

function taskForV5(topic, occurrence, index, firstPass) {
  const key = guideKeyFor(topic);
  if (key === "drama" && /live theatre|evaluating live/i.test(topic.name)) {
    return LIVE_DRAMA_BANK[(index + occurrence) % LIVE_DRAMA_BANK.length];
  }
  const bank = TASK_BANKS_V5[key];
  if (bank) return bank[(index + occurrence) % bank.length];
  const generic = firstPass ? FIRST_BANK_V5 : REVISIT_BANK_V5;
  const pool = generic[topic.rag] || generic.unrated;
  return pool[(index + occurrence) % pool.length];
}

function allocMinutes(total, weights) {
  const raw = weights.map((w) => w * total);
  const mins = raw.map((x) => Math.floor(x));
  let rem = total - mins.reduce((a, b) => a + b, 0);
  const order = raw.map((x, i) => ({ i, frac: x - Math.floor(x) })).sort((a, b) => b.frac - a.frac);
  let k = 0;
  while (rem > 0) {
    mins[order[k % order.length].i] += 1;
    rem -= 1;
    k += 1;
  }
  return mins;
}

function buildSessionGuide(topic, task, minutes) {
  const kind = GUIDE_TAG_MAP[task.tag] || "exam";
  const spec = GUIDE_SPECS[kind] || GUIDE_SPECS.exam;
  const mins = allocMinutes(minutes, spec.parts.map((p) => p[0]));
  const replace = (text) => String(text).replace(/\{topic\}/g, topic.name);
  const steps = spec.parts.map((p, i) => ({ min: mins[i], text: replace(p[1]) })).filter((s) => s.min > 0);
  return { steps, finish: replace(spec.finish).replace(/^Prove it:\s*/i, "") };
}

function coverageJobsForPlan(startDate) {
  const mocks = state.mocks.slice().filter((m) => !startDate || m.date >= startDate).sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
  const firstMockBySubject = new Map();
  for (const m of mocks) if (!firstMockBySubject.has(m.subjectId)) firstMockBySubject.set(m.subjectId, m.date);
  const lastMock = lastMockDate();
  const jobs = new Map();
  for (const topic of state.topics) {
    if (topic.mockScope !== "in") continue;
    const subject = state.subjects.find((s) => s.id === topic.subjectId);
    if (!subject) continue;
    let key = subject.id;
    let label = subject.name;
    let deadline = null;
    if (/history/i.test(subject.name) && topic.unit) {
      let matched = null;
      for (const m of mocks) {
        if (m.subjectId !== subject.id) continue;
        if (historyUnitsForPaper(m.paper).includes(topic.unit)) { matched = m; break; }
      }
      if (matched) {
        const p1 = ["medicine", "western"].includes(topic.unit);
        key = `${subject.id}:${p1 ? "p1" : "p2"}`;
        label = `${subject.name} · ${p1 ? "Paper 1" : "Paper 2"}`;
        deadline = addDays(matched.date, -1);
      }
    }
    if (!deadline) {
      const first = firstMockBySubject.get(topic.subjectId) || lastMock;
      deadline = first ? addDays(first, -1) : null;
    }
    if (!jobs.has(key)) {
      jobs.set(key, { key, subjectId: subject.id, label, deadline, priority: subjectPriority(subject), subject, topics: [], total: 0 });
    }
    jobs.get(key).topics.push(topic);
  }
  for (const job of jobs.values()) {
    job.topics.sort((a, b) => (RAG_SORT[a.rag] - RAG_SORT[b.rag]) || ((b.focus ? 1 : 0) - (a.focus ? 1 : 0)));
    job.total = job.topics.length;
  }
  return Array.from(jobs.values()).sort((a, b) => String(a.deadline).localeCompare(String(b.deadline)) || (PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]) || a.label.localeCompare(b.label));
}

function coverageSummary(plan) {
  const start = plan && plan.start ? plan.start : todayISO();
  const jobs = coverageJobsForPlan(start).filter((j) => j.deadline);
  const firstByTopic = new Map();
  for (const day of (plan && plan.days) || []) {
    for (const s of day.sessions || []) {
      if (!s.firstPass) continue;
      if (!firstByTopic.has(s.topicId)) firstByTopic.set(s.topicId, day.date);
    }
  }
  const rows = jobs.map((job) => {
    let done = 0;
    let lastDate = null;
    for (const t of job.topics) {
      const d = firstByTopic.get(t.id);
      if (d && d <= job.deadline) { done += 1; if (!lastDate || d > lastDate) lastDate = d; }
    }
    return Object.assign({}, job, { done, total: job.topics.length, lastDate, ok: done === job.topics.length });
  });
  let redTotal = 0;
  let redDone = 0;
  let redLast = null;
  for (const row of rows) {
    for (const t of row.topics) {
      if (t.rag !== "red") continue;
      redTotal += 1;
      const d = firstByTopic.get(t.id);
      if (d && d <= row.deadline) { redDone += 1; if (!redLast || d > redLast) redLast = d; }
    }
  }
  return {
    rows,
    total: rows.reduce((a, r) => a + r.total, 0),
    done: rows.reduce((a, r) => a + r.done, 0),
    ok: rows.length > 0 && rows.every((r) => r.ok),
    redTotal,
    redDone,
    redLast,
    byTopic: firstByTopic
  };
}

function planStyleFactors(style) {
  if (style === "balanced") return { prio: { high: 3, medium: 2, low: 1 }, rag: { red: 6, amber: 4, unrated: 2, green: 1 }, revisitPrio: { high: 20, medium: 18, low: 12 }, revisitRag: { red: 26, amber: 20, unrated: 16, green: 12 }, prox: 1.2 };
  if (style === "sprint") return { prio: { high: 4, medium: 2, low: 0 }, rag: { red: 14, amber: 7, unrated: 3, green: 0 }, revisitPrio: { high: 22, medium: 14, low: 6 }, revisitRag: { red: 42, amber: 24, unrated: 16, green: 6 }, prox: 1.3 };
  if (style === "mock") return { prio: { high: 5, medium: 2, low: 0 }, rag: { red: 8, amber: 4, unrated: 2, green: 0 }, revisitPrio: { high: 26, medium: 16, low: 8 }, revisitRag: { red: 34, amber: 22, unrated: 16, green: 8 }, prox: 2.2 };
  return { prio: { high: 5, medium: 2, low: 0 }, rag: { red: 8, amber: 4, unrated: 2, green: 0 }, revisitPrio: { high: 46, medium: 24, low: 0 }, revisitRag: { red: 34, amber: 22, unrated: 16, green: 8 }, prox: 1.5 };
}

function buildPlan(options) {
  const opts = options || {};
  if (!opts.fromState) readSettings();
  if (!state.topics.length) {
    toast("Add your topics first. The plan is built from your ratings.");
    if (!IS_TIMETABLE_PAGE) showTab("topics");
    return null;
  }

  const s = state.settings;
  if (opts.fromState) {
    const horizon = planLengthFor(s);
    s.start = horizon.start;
    s.days = horizon.days;
  }

  const keepDone = new Set();
  if (opts.keepDone && state.plan) {
    for (const day of state.plan.days || []) {
      for (const session of day.sessions || []) {
        if (session.done) keepDone.add(`${day.date}|${session.topicId}`);
      }
    }
  }

  const start = validISO(s.start) ? s.start : defaultPlanStart();
  const assessments = allAssessments();
  const lastMock = lastMockDate();
  const firstExam = firstExamDate();
  const sessionMinutes = s.session;
  const factors = planStyleFactors(s.style);
  const subjectById = new Map(state.subjects.map((sub) => [sub.id, sub]));
  const restDates = Array.isArray(s.restDates) ? s.restDates.slice() : DEFAULT_REST_DATES.slice();
  const reducedDates = cleanReducedDates(s.reducedDates);
  const dayInfos = [];

  for (let i = 0; i < s.days; i += 1) {
    const date = addDays(start, i);
    const weekday = fromISO(date).getDay();
    const onDay = assessments.filter((a) => a.date === date);
    const labels = onDay.map((a) => `${a.kind === "mock" ? "Mock" : "Exam"} · ${subjectName(a.subjectId)}`);
    const details = onDay.map((a) => `${a.kind === "mock" ? "Mock" : "Exam"} · ${subjectName(a.subjectId)}${a.paper ? ` — ${a.paper}` : ""}${a.time ? ` · ${a.time}` : ""}`);
    const fixedRest = restDates.includes(date);
    const reducedMinutes = Number(reducedDates[date]) || 0;
    const reduced = !fixedRest && reducedMinutes > 0;
    const weeklyRest = s.restDay !== null && s.restDay !== undefined && weekday === Number(s.restDay) && !reduced;
    const rest = fixedRest || weeklyRest;
    const capacityMin = rest ? 0 : (reduced ? reducedMinutes : ((weekday === 0 || weekday === 6) ? s.weekend : s.weekday));
    const slots = rest ? 0 : Math.max(0, Math.min(24, Math.floor(capacityMin / sessionMinutes)));
    dayInfos.push({
      date,
      rest,
      restLabel: fixedRest ? (REST_DATE_LABELS[date] || "Fixed rest day") : (weeklyRest ? "Weekly rest day" : ""),
      reduced,
      reducedLabel: reduced ? (REDUCED_DATE_LABELS[date] || `Reduced day · ${fmtDuration(reducedMinutes)}`) : "",
      capacityMin,
      slots,
      assessments: labels,
      assessmentDetails: details,
      items: []
    });
  }

  const useCoverage = Boolean(lastMock);
  const jobs = useCoverage ? coverageJobsForPlan(start).filter((j) => j.deadline) : [];
  const rem = new Map(jobs.map((j) => [j.key, j.topics.slice()]));
  const deadlines = Array.from(new Set(jobs.map((j) => j.deadline))).sort();
  for (const job of jobs) {
    job.totalSlots = Math.max(1, dayInfos.filter((d) => !d.rest && d.slots > 0 && d.date >= start && d.date <= job.deadline).reduce((sum, d) => sum + d.slots, 0));
  }

  const slotsAfterTo = (date, deadline) => dayInfos.reduce((sum, d) => sum + (!d.rest && d.date > date && d.date <= deadline ? d.slots : 0), 0);
  const coverageFeasible = (date, slotsLeftToday) => {
    let pending = 0;
    for (const dl of deadlines) {
      for (const job of jobs) if (job.deadline === dl) pending += (rem.get(job.key) || []).length;
      if (pending > slotsLeftToday + slotsAfterTo(date, dl)) return false;
    }
    return true;
  };
  const coveragePending = () => jobs.reduce((sum, j) => sum + (rem.get(j.key) || []).length, 0);

  const usedCounts = new Map();
  const lastUsedDate = new Map();
  const subjectTaskIndex = new Map();
  let coverageSlotsUsed = 0;

  function chooseRevisit(date, scopeActive, daySubjectCount, lastSubject) {
    /* Before mocks: max 3 uses per topic. After mocks: high priority subjects
       (Maths, Biology, History, English Lit) may reach 7 uses, medium (Spanish) 5,
       and lower-urgency subjects 4. The later stages only unlock if the plan is
       longer than those targets allow. */
    const caps = scopeActive ? [3, 12, 99] : (s.style === "priority" ? [null, 12, 99] : [6, 12, 99]);
    for (const cap of caps) {
      let best = null;
      let bestScore = -Infinity;
      for (const t of state.topics) {
        const sub = subjectById.get(t.subjectId);
        if (!sub) continue;
        if (t.mockScope === "tbc") continue;
        if (scopeActive && t.mockScope !== "in") continue;
        const priority = subjectPriority(sub);
        const tierCap = cap === null ? (priority === "high" ? 7 : priority === "medium" ? 5 : 4) : cap;
        const used = usedCounts.get(t.id) || 0;
        if (used >= tierCap) continue;
        if (lastUsedDate.get(t.id) === date) continue;
        if (scopeActive && used === 0) continue;
        const last = lastUsedDate.get(t.id);
        const gap = last ? dayDiff(last, date) : 30;
        const next = assessments.find((a) => a.subjectId === t.subjectId && a.date >= date);
        const daysTo = next ? dayDiff(date, next.date) : 999;
        const prox = daysTo <= 26 ? Math.max(0, 27 - daysTo) * factors.prox : 0;
        const score = (factors.revisitPrio[priority] || 0)
          + (factors.revisitRag[t.rag] || 0)
          + prox
          + Math.min(26, gap * 2)
          - (used * 18)
          - ((daySubjectCount.get(t.subjectId) || 0) * 16)
          + (gap < 2 ? -120 : gap < 4 ? -35 : 0)
          + (t.focus ? 4 : 0)
          - (lastSubject === t.subjectId ? 12 : 0);
        if (score > bestScore) { bestScore = score; best = t; }
      }
      if (best) return { topic: best, usedBefore: usedCounts.get(best.id) || 0 };
    }
    return null;
  }

  for (const info of dayInfos) {
    if (info.rest) continue;
    const day = info.date;
    const slots = info.slots;
    const daySubjectCount = new Map();
    let lastSubject = null;
    let filled = 0;

    if (useCoverage && jobs.length && day <= lastMock) {
      while (filled < slots && coveragePending() > 0) {
        const slotsLeft = slots - filled;
        let allowed = [];
        for (const useCap of [true, false]) {
          allowed = [];
          for (const job of jobs) {
            const q = rem.get(job.key) || [];
            if (!q.length) continue;
            if (useCap && (daySubjectCount.get(job.subjectId) || 0) >= 3) continue;
            const first = q.shift();
            const ok = coverageFeasible(day, slotsLeft - 1);
            q.unshift(first);
            if (ok) allowed.push(job);
          }
          if (allowed.length) break;
        }
        if (!allowed.length) {
          allowed = jobs.filter((job) => (rem.get(job.key) || []).length)
            .sort((a, b) => String(a.deadline).localeCompare(String(b.deadline)) || (PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]))
            .slice(0, 1);
        }
        if (!allowed.length) break;

        const elapsed = coverageSlotsUsed + 1;
        let bestJob = null;
        let bestTopic = null;
        let bestScore = -Infinity;
        for (const job of allowed) {
          const q = rem.get(job.key);
          const t = q[0];
          const doneBefore = job.total - q.length;
          const target = job.total * Math.min(job.totalSlots, elapsed) / job.totalSlots;
          const lag = target - doneBefore;
          const score = (lag * 100)
            + (factors.prio[job.priority] || 0)
            + (factors.rag[t.rag] || 0)
            + (t.focus ? 2 : 0)
            - ((daySubjectCount.get(job.subjectId) || 0) * 10)
            - (lastSubject === job.subjectId ? 14 : 0);
          if (score > bestScore) { bestScore = score; bestJob = job; bestTopic = t; }
        }
        if (!bestJob || !bestTopic) break;
        rem.get(bestJob.key).shift();
        info.items.push({ topic: bestTopic, firstPass: true, occurrence: 0, deadline: bestJob.deadline, jobKey: bestJob.key });
        usedCounts.set(bestTopic.id, 1);
        lastUsedDate.set(bestTopic.id, day);
        daySubjectCount.set(bestJob.subjectId, (daySubjectCount.get(bestJob.subjectId) || 0) + 1);
        lastSubject = bestJob.subjectId;
        coverageSlotsUsed = elapsed;
        filled += 1;
      }
    }

    while (filled < slots) {
      const scopeActive = Boolean(lastMock) && day <= lastMock;
      const pick = chooseRevisit(day, scopeActive, daySubjectCount, lastSubject);
      if (!pick) break;
      info.items.push({ topic: pick.topic, firstPass: pick.usedBefore === 0, occurrence: pick.usedBefore, deadline: null, jobKey: null });
      usedCounts.set(pick.topic.id, pick.usedBefore + 1);
      lastUsedDate.set(pick.topic.id, day);
      daySubjectCount.set(pick.topic.subjectId, (daySubjectCount.get(pick.topic.subjectId) || 0) + 1);
      lastSubject = pick.topic.subjectId;
      filled += 1;
    }
  }

  const days = [];
  for (const info of dayInfos) {
    const sessions = [];
    for (const item of info.items) {
      const topic = item.topic;
      const subject = subjectById.get(topic.subjectId);
      const taskSeq = subjectTaskIndex.get(topic.subjectId) || 0;
      const task = taskForV5(topic, item.occurrence, taskSeq, item.occurrence === 0);
      subjectTaskIndex.set(topic.subjectId, taskSeq + 1);
      const guide = buildSessionGuide(topic, task, sessionMinutes);
      sessions.push({
        id: uid(),
        topicId: topic.id,
        subjectId: topic.subjectId,
        tag: task.tag,
        task: task.text,
        minutes: sessionMinutes,
        done: keepDone.has(`${info.date}|${topic.id}`),
        firstPass: item.firstPass,
        occurrence: item.occurrence,
        deadline: item.deadline || null,
        jobKey: item.jobKey || null,
        priority: subjectPriority(subject),
        rag: topic.rag,
        steps: guide.steps,
        finish: guide.finish
      });
    }
    days.push({
      date: info.date,
      rest: info.rest,
      restLabel: info.restLabel,
      reduced: info.reduced,
      reducedLabel: info.reducedLabel,
      sessions,
      assessments: info.assessments,
      assessmentDetails: info.assessmentDetails
    });
  }

  state.plan = {
    version: PLAN_VERSION,
    createdAt: todayISO(),
    start,
    style: s.style,
    daysMode: s.daysMode,
    mockEnd: lastMock,
    firstExam,
    sessionMinutes,
    weekday: s.weekday,
    weekend: s.weekend,
    restDates,
    reducedDates,
    days
  };
  save();
  if (IS_TIMETABLE_PAGE) return state.plan;
  renderAll();
  if (!opts.silent) {
    showTab("plan");
    toast(start > todayISO() ? `Plan built. It starts ${fmtDate(start)} and covers every mock topic before its paper.` : "Plan built. Every mock topic is covered before its paper.");
  }
  return state.plan;
}

function weekNumberForDate(plan, date) {
  const mondayOffset = (iso) => (fromISO(iso).getDay() + 6) % 7;
  const startMonday = addDays(plan.start, -mondayOffset(plan.start));
  const targetMonday = addDays(date, -mondayOffset(date));
  return Math.max(1, Math.floor(dayDiff(startMonday, targetMonday) / 7) + 1);
}

function renderPlan() {
  const out = $("#planOutput");
  const covOut = $("#planCoverage");
  const embed = $("#ttEmbed");
  if (!out) return;
  const plan = state.plan;
  if (!plan) {
    if (covOut) covOut.innerHTML = "";
    if (embed) embed.hidden = true;
    out.innerHTML = emptyBox(
      "No plan yet",
      "Your plan will aim for 5 hours a day, cover every mock-scope topic once before its paper, put red topics first and give high-priority subjects more revisits.",
      `<button class="btn btn-primary" data-action="generate">Build my plan</button>`
    );
    return;
  }
  if (embed) embed.hidden = false;

  const today = todayISO();
  const sessions = plan.days.flatMap((d) => d.sessions);
  const done = sessions.filter((s) => s.done).length;
  const totalMinutes = sessions.reduce((sum, s) => sum + (s.minutes || 0), 0);
  const hours = Math.round((totalMinutes / 60) * 10) / 10;
  const distinctTopics = new Set(sessions.map((s) => s.topicId)).size;
  const styleLabel = STYLE_LABEL[plan.style] || "Priority first";
  const coversToday = plan.days.some((d) => d.date === today);
  const restCount = plan.days.filter((d) => d.rest).length;
  const reducedDays = plan.days.filter((d) => d.reduced);
  const cov = coverageSummary(plan);
  const planEnd = plan.days.length ? plan.days[plan.days.length - 1].date : plan.start;
  const startsLater = plan.start > today;
  let startNote = "";
  if (startsLater) {
    const wait = dayDiff(today, plan.start);
    const waitText = wait === 1 ? "tomorrow" : `in ${wait} days`;
    startNote = `<div class="plan-note"><span class="dot"></span><p><strong>This timetable starts ${fmtLongDate(plan.start)}</strong> (${waitText}) and runs first for mocks, then after mocks to the first real exam. Mock days, reduced days and rest days are already included.</p></div>`;
  } else if (!coversToday) {
    startNote = `<div class="empty" style="margin-bottom:12px"><p class="empty-title">This plan has finished</p><p>It ran from ${fmtDate(plan.start)} to ${fmtDate(planEnd)}. Start a new plan from today, or change the start date above.</p><button class="btn btn-primary" data-action="plan-today">Plan from today</button></div>`;
  }
  const builtOn = plan.createdAt ? fmtDate(String(plan.createdAt).slice(0, 10)) : "—";

  const covRows = cov.rows.map((row) => {
    const pct = row.total ? Math.round((row.done / row.total) * 100) : 0;
    return `<div class="cov-row">
      <div class="cov-top">
        <span class="cov-name">${esc(row.label)} <span class="prio-chip prio-${row.priority}">${esc(PRIORITY_LABEL[row.priority] || row.priority)}</span></span>
        <span class="cov-count ${row.ok ? "is-ok" : "is-gap"}">${row.ok ? "✓ " : ""}${row.done}/${row.total} by ${fmtDate(row.deadline)}</span>
      </div>
      <div class="cov-bar"><span class="cov-fill ${row.ok ? "is-ok" : "is-gap"}" style="width:${pct}%"></span></div>
    </div>`;
  }).join("");

  let covNote = "";
  if (cov.rows.length) {
    covNote = cov.ok
      ? `<p class="cov-note is-ok">All ${cov.total} mock-scope topics have a first session before their paper.${cov.redTotal ? ` All ${cov.redTotal} red topics are covered${cov.redLast ? ` by ${fmtDate(cov.redLast)}` : ""}.` : ""}</p>`
      : `<p class="cov-note is-gap">${cov.total - cov.done} topic${cov.total - cov.done === 1 ? "" : "s"} do not yet have a first session before their paper. Raise your daily minutes or use 20-minute sessions, then rebuild.</p>`;
  } else {
    covNote = `<p class="cov-note">Add mocks and in-scope topics to see your mock coverage.</p>`;
  }

  const groups = { high: [], medium: [], low: [] };
  state.subjects.forEach((sub) => { groups[subjectPriority(sub)].push(sub.name); });
  const priorityLine = ["high", "medium", "low"].filter((k) => groups[k].length).map((k) =>
    `<span class="prio-line"><span class="prio-chip prio-${k}">${esc(PRIORITY_LABEL[k])}</span> ${esc(groups[k].join(", "))}</span>`
  ).join("");

  out.innerHTML = `${startNote}
    <div class="plan-summary">
      <div class="plan-summary-text">
        <p><strong>${done}/${sessions.length}</strong> sessions done · <strong>${distinctTopics}</strong> topics · <strong>${hours}h</strong> planned · ${esc(styleLabel)}</p>
        <p class="plan-range"><strong>${fmtDate(plan.start)} → ${fmtDate(planEnd)}</strong> · ${plan.days.length} days · ${restCount} rest days${reducedDays.length ? ` · ${reducedDays.length} reduced days` : ""} · built ${builtOn}</p>
      </div>
      <div class="plan-toolbar">
        <a class="btn btn-small btn-primary" href="timetable.html">Open full timetable</a>
        <button class="btn btn-small btn-ghost" data-action="jump-papers">Past papers</button>
        <button class="btn btn-small btn-ghost" data-action="generate">Rebuild</button>
        <button class="btn btn-small btn-ghost" data-action="clear-plan">Clear</button>
      </div>
    </div>`;
  if (covOut) covOut.innerHTML = `<section class="plan-coverage-card">
      <header class="card-head">
        <div><p class="eyebrow">Coverage check</p><h2>Ready for mocks</h2></div>
        <div class="cov-badges"><span class="badge ${cov.ok ? "badge-ok" : "badge-warn"}">${cov.done}/${cov.total} topics before each paper</span>${cov.redTotal ? `<span class="badge badge-red">Red ${cov.redDone}/${cov.redTotal}</span>` : ""}</div>
      </header>
      ${covNote}
      <div class="cov-grid">${covRows}</div>
      <div class="plan-priority-block">
        <p class="plan-priority-title">Your priorities</p>
        <div class="plan-priority-lines">${priorityLine}</div>
        <p class="hint">Lower-urgency subjects start later and get fewer revisits, but each one still covers every mock-scope topic once before its mock.</p>
      </div>
    </section>`;
}

/* ---------------- wiring ---------------- */

function init() {
  restoreSettingsUI();
  if (window.innerWidth < 620) {
    $$("details[data-autoclose]").forEach((details) => { details.open = false; });
  }
  if (state.topics.length && (!state.plan || state.plan.version !== PLAN_VERSION)) buildPlan({ silent: true, keepDone: true });
  renderAll();

  const startTab = location.hash.replace("#", "");
  if (startTab === "timetable" && !IS_SINGLE_PAGE) {
    location.replace("timetable.html");
    return;
  }
  if (startTab === "timetable") setTimetableView(true);
  else showTab(TAB_NAMES.includes(startTab) ? startTab : "today", false);

  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const trigger = target ? target.closest("[data-action]") : null;
    if (!trigger) return;
    handleAction(trigger.dataset.action, trigger);
  });

  if (IS_SINGLE_PAGE) {
    /* Switch views here too, so in-page links still work if the browser blocks URL updates on file://. */
    document.addEventListener("click", (event) => {
      const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
      if (!link) return;
      const name = link.getAttribute("href").slice(1);
      if (name === "timetable") setTimetableView(true);
      else if (TAB_NAMES.includes(name)) showTab(name);
    });
  }

  const tablist = $(".tabs");
  if (tablist) {
    tablist.addEventListener("keydown", (event) => {
      if (!(event.target instanceof HTMLElement) || !event.target.matches(".tab[data-tab]")) return;
      let next = null;
      if (event.key === "Home") next = 0;
      else if (event.key === "End") next = TAB_NAMES.length - 1;
      else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        const current = TAB_NAMES.indexOf(event.target.dataset.tab);
        const step = event.key === "ArrowRight" ? 1 : -1;
        next = (current + step + TAB_NAMES.length) % TAB_NAMES.length;
      }
      if (next === null) return;
      event.preventDefault();
      showTab(TAB_NAMES[next]);
      const button = document.querySelector(`#tab-${TAB_NAMES[next]}`);
      if (button instanceof HTMLElement) button.focus();
    });
  }

  document.addEventListener("submit", (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    event.preventDefault();
    if (form.id === "mockForm" || form.id === "examForm") handleAssessmentSubmit(form);
    else if (form.id === "topicForm") handleTopicSubmit(form);
    else if (form.id === "subjectForm") {
      const name = String(new FormData(form).get("name") || "").trim();
      if (addSubject(name)) form.reset();
    } else if (form.id === "bulkForm") handleBulkSubmit(form);
    else if (form.id === "paperForm") handlePaperSubmit(form);
  });

  document.addEventListener("change", (event) => {
    const el = event.target;
    if (!(el instanceof HTMLElement)) return;

    if (el.matches("[data-role='rag']")) {
      const topic = getTopic(el.dataset.topic);
      if (!topic) return;
      const rag = normalizeRag(el.value);
      if (!rag) return;
      topic.rag = rag;
      save();
      renderAll();
      const next = document.querySelector(`#topicTable [data-role="rag"][data-topic="${CSS.escape(topic.id)}"]`);
      if (next instanceof HTMLElement) next.focus();
      toast(`Rated ${RAG_LABEL[rag].toLowerCase()}. Rebuild the plan to apply it.`);
      return;
    }

    if (el.matches("[data-role='scope']")) {
      const topic = getTopic(el.dataset.topic);
      if (!topic) return;
      topic.mockScope = normalizeScope(el.value);
      save();
      renderAll();
      const next = document.querySelector(`#topicTable [data-role="scope"][data-topic="${CSS.escape(topic.id)}"]`);
      if (next instanceof HTMLElement) next.focus();
      toast("Mock scope saved. Rebuild the plan to apply it.");
      return;
    }

    if (el.id === "filterSubject") {
      ui.subject = el.value;
      renderTopics();
      return;
    }
    if (el.id === "filterRag") {
      ui.rag = el.value;
      renderTopics();
      return;
    }
    if (el.id === "filterScope") {
      ui.scope = el.value;
      renderTopics();
      return;
    }
    if (["setStart", "setWeekday", "setWeekend", "setSession", "setDays", "setRest"].includes(el.id)) {
      readSettings();
      toast(el.id === "setRest" ? "Rest day saved. Rebuild the plan to apply it." : el.id === "setStart" ? "Start date saved. Rebuild the plan to apply it." : "Settings saved. Rebuild the plan to apply them.");
      return;
    }
    if (el.id === "setStyle") {
      readSettings();
      syncStyleHint();
      toast("Style saved. Rebuild the plan to apply it.");
      return;
    }
    if (el.id === "importFile") {
      loadImport(el.files && el.files[0]);
      el.value = "";
    }
  });

  document.addEventListener("input", (event) => {
    const el = event.target;
    if (el instanceof HTMLElement && el.matches("[data-role='theatre']")) {
      const production = state.theatre[el.dataset.production];
      if (!production) return;
      production[el.dataset.field] = el.value;
      save();
      return;
    }
    if (el instanceof HTMLElement && el.matches("[data-role='subject-note']")) {
      const subject = state.subjects.find((s) => s.id === el.dataset.subject);
      if (!subject) return;
      subject.note = el.value;
      save();
      return;
    }
    if (event.target && event.target.id === "topicSearch") {
      ui.search = event.target.value;
      renderTopics();
    }
  });

  window.addEventListener("hashchange", () => {
    const name = location.hash.replace("#", "");
    if (IS_SINGLE_PAGE && name === "timetable") {
      setTimetableView(true);
      return;
    }
    if (TAB_NAMES.includes(name)) showTab(name, false);
  });

  window.addEventListener("storage", (event) => {
    if (event.key !== STORE_KEY) return;
    state = loadState();
    restoreSettingsUI();
    if (state.topics.length && (!state.plan || state.plan.version !== PLAN_VERSION)) buildPlan({ silent: true, keepDone: true });
    renderAll();
  });
}

if (!IS_TIMETABLE_PAGE) init();
