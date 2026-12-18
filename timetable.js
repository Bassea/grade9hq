"use strict";

/* ============================================================
   Grade 9 HQ — weekly timetable page
   Uses the shared data and helpers from app.js (loaded first).
   ============================================================ */

const TT_SUBJECT_COLORS = {
  "sub-biology": "#2c7a52",
  "sub-english-lit": "#7d4e8c",
  "sub-history": "#a34a32",
  "sub-spanish": "#b06f10",
  "sub-geography": "#2c6b73",
  "sub-drama": "#b0456b",
  "sub-dt": "#3f5f9c",
  "sub-english-lang": "#4a5568",
  "sub-maths": "#9a6b10"
};
const TT_FALLBACK_COLORS = ["#2c7a52", "#a34a32", "#7d4e8c", "#3f5f9c", "#b06f10", "#2c6b73", "#b0456b", "#4a5568"];

let ttWeeks = [];
let ttWeekIndex = 0;
let ttMobileDay = 0;
let ttActiveSession = null;
let ttTimer = { handle: null, remainingMs: 0, totalMs: 0, running: false, finished: false, endsAt: 0, stepMins: [] };

function ttSubjectColor(subjectId) {
  if (TT_SUBJECT_COLORS[subjectId]) return TT_SUBJECT_COLORS[subjectId];
  let hash = 0;
  for (const ch of String(subjectId || "")) hash = (hash * 31 + ch.charCodeAt(0)) % 9973;
  return TT_FALLBACK_COLORS[hash % TT_FALLBACK_COLORS.length];
}

function ttMondayOf(iso) {
  const d = fromISO(iso);
  if (!d) return iso;
  return addDays(iso, -((d.getDay() + 6) % 7));
}

function ttBuildWeeks(plan) {
  if (!plan || !Array.isArray(plan.days)) return [];
  const map = new Map();
  for (const day of plan.days) {
    const start = ttMondayOf(day.date);
    if (!map.has(start)) map.set(start, { start, days: [] });
    map.get(start).days.push(day);
  }
  return Array.from(map.values())
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((w, index) => ({
      index,
      start: w.start,
      days: w.days,
      first: w.days[0].date,
      last: w.days[w.days.length - 1].date
    }));
}

function ttWeekRangeLabel(week) {
  const a = fromISO(week.first);
  const b = fromISO(week.last);
  if (!a || !b) return week.first;
  const aM = MONTH_SHORT[a.getMonth()];
  const bM = MONTH_SHORT[b.getMonth()];
  if (a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()) {
    return `${a.getDate()}–${b.getDate()} ${bM} ${b.getFullYear()}`;
  }
  if (a.getFullYear() === b.getFullYear()) {
    return `${a.getDate()} ${aM} – ${b.getDate()} ${bM} ${b.getFullYear()}`;
  }
  return `${a.getDate()} ${aM} ${a.getFullYear()} – ${b.getDate()} ${bM} ${b.getFullYear()}`;
}

function ttWeekShortRange(week) {
  const a = fromISO(week.first);
  const b = fromISO(week.last);
  if (!a || !b) return "";
  const aM = MONTH_SHORT[a.getMonth()];
  const bM = MONTH_SHORT[b.getMonth()];
  if (a.getMonth() === b.getMonth()) return `${a.getDate()}–${b.getDate()} ${bM}`;
  return `${a.getDate()} ${aM}–${b.getDate()} ${bM}`;
}

function ttCurrentWeekIndex() {
  const today = todayISO();
  const idx = ttWeeks.findIndex((w) => today >= w.start && today <= addDays(w.start, 6));
  if (idx >= 0) return idx;
  if (state.plan && today < state.plan.start) return 0;
  return Math.max(0, ttWeeks.length - 1);
}

function ttDefaultMobileDay(week) {
  const today = todayISO();
  /* Show today only when it is part of the plan. Before the start date or in a
     gap week, show the first planned day instead of an empty column. */
  for (let off = 0; off < 7; off += 1) {
    const date = addDays(week.start, off);
    if (date === today && week.days.some((d) => d.date === date)) return off;
  }
  for (let off = 0; off < 7; off += 1) {
    if (week.days.some((d) => d.date === addDays(week.start, off))) return off;
  }
  return 0;
}

function ttSyncUrlWeek() {
  if (!IS_TIMETABLE_PAGE) return;
  try {
    const url = new URL(location.href);
    url.searchParams.set("week", String(ttWeekIndex + 1));
    url.searchParams.delete("session");
    history.replaceState(null, "", url.pathname + url.search + url.hash);
  } catch (err) { /* ignore */ }
}

function ttRecenterWeekStrip() {
  const strip = $("#ttWeekStrip");
  if (!strip) return;
  const activeChip = strip.querySelector(".tt-week-chip.is-active");
  if (!activeChip) return;
  const stripRect = strip.getBoundingClientRect();
  const chipRect = activeChip.getBoundingClientRect();
  if (!chipRect.width) return;
  const target = strip.scrollLeft + (chipRect.left - stripRect.left) - (strip.clientWidth - chipRect.width) / 2;
  strip.scrollLeft = Math.max(0, target);
}

function ttStateChanged() {
  if (IS_TIMETABLE_PAGE) {
    renderTimetablePage(false);
    return;
  }
  if (typeof renderAll === "function") renderAll();
}

/* ---------------- rendering ---------------- */

function renderTtSummary() {
  const el = $("#ttSummary");
  if (!el) return;
  const plan = state.plan;
  if (!plan) {
    el.innerHTML = "";
    return;
  }
  const allSessions = plan.days.flatMap((d) => d.sessions || []);
  const done = allSessions.filter((s) => s.done).length;
  const totalMin = allSessions.reduce((a, s) => a + (s.minutes || 0), 0);
  const doneMin = allSessions.filter((s) => s.done).reduce((a, s) => a + (s.minutes || 0), 0);
  const totalHours = Math.round(totalMin / 60);
  const doneHours = Math.round(doneMin / 60);
  const pct = allSessions.length ? Math.round((done / allSessions.length) * 100) : 0;
  const cov = coverageSummary(plan);
  const weekdayMin = Number(state.settings.weekday) || plan.weekday || 300;
  const sessionMin = Number(plan.sessionMinutes) || Number(state.settings.session) || 20;
  const sessionsPerDay = Math.floor(weekdayMin / sessionMin);
  const reducedCount = Object.keys(cleanReducedDates(state.settings.reducedDates || plan.reducedDates || {})).length;

  const today = todayISO();
  const next = allAssessments().find((a) => a.date >= today);
  let countdownHtml = `<p class="tt-stat-num">✓</p><p class="tt-stat-sub">All papers finished.</p>`;
  if (next) {
    const days = dayDiff(today, next.date);
    const kind = next.kind === "mock" ? "Mock" : "Exam";
    countdownHtml = `<p class="tt-stat-num">${days}<small>${days === 1 ? "day" : "days"}</small></p><p class="tt-stat-sub">${kind} · ${esc(subjectName(next.subjectId))} · ${fmtLongDate(next.date)}</p>`;
  }

  el.innerHTML = `
    <article class="tt-stat">
      <p class="tt-stat-label">Plan progress</p>
      <p class="tt-stat-num">${done}<small>/ ${allSessions.length}</small></p>
      <p class="tt-stat-sub">${doneHours}h done of ${totalHours}h planned · ${pct}%</p>
      <div class="tt-stat-bar"><span style="width:${pct}%"></span></div>
    </article>
    <article class="tt-stat ${cov.ok ? "is-ok" : "is-warn"}">
      <p class="tt-stat-label">Mock coverage</p>
      <p class="tt-stat-num">${cov.done}<small>/ ${cov.total}</small></p>
      <p class="tt-stat-sub">${cov.ok ? "Every topic is covered before its paper." : "Some topics miss their paper deadline."}${cov.redTotal ? ` Red ${cov.redDone}/${cov.redTotal}.` : ""}</p>
    </article>
    <article class="tt-stat">
      <p class="tt-stat-label">Daily aim</p>
      <p class="tt-stat-num">${esc(fmtDuration(weekdayMin))}<small>/ day</small></p>
      <p class="tt-stat-sub">${sessionsPerDay} × ${sessionMin}-min sessions${reducedCount ? ` · ${reducedCount} reduced days at 2h` : ""}</p>
    </article>
    <article class="tt-stat">
      <p class="tt-stat-label">Next up</p>
      ${countdownHtml}
    </article>`;
}

function renderTtNav() {
  const plan = state.plan;
  const week = ttWeeks[ttWeekIndex];
  const title = $("#ttWeekTitle");
  const strip = $("#ttWeekStrip");
  const prev = $("#ttPrev");
  const next = $("#ttNext");
  if (!week) return;

  let phase = "Your plan";
  if (plan.mockEnd) {
    if (week.last <= plan.mockEnd) phase = "Phase 1 · Mocks first";
    else if (week.first > plan.mockEnd) phase = "Phase 2 · Countdown to the real thing";
    else phase = "Mock week · Mocks finish this week";
  }
  if (title) {
    title.innerHTML = `<p class="eyebrow">${esc(phase)}</p><h2>Week ${week.index + 1} <span>· ${esc(ttWeekRangeLabel(week))}</span></h2>`;
  }
  if (prev) prev.disabled = ttWeekIndex <= 0;
  if (next) next.disabled = ttWeekIndex >= ttWeeks.length - 1;
  if (strip) {
    strip.innerHTML = ttWeeks.map((w) => {
      const cls = plan.mockEnd && w.last <= plan.mockEnd ? "is-mock" : "is-exam";
      const active = w.index === ttWeekIndex;
      return `<button type="button" class="tt-week-chip ${cls} ${active ? "is-active" : ""}" data-week="${w.index}" aria-pressed="${active ? "true" : "false"}" title="Week ${w.index + 1}: ${esc(ttWeekRangeLabel(w))}">
        <span>W${w.index + 1}</span><small>${esc(ttWeekShortRange(w))}</small>
      </button>`;
    }).join("");
    const activeChip = strip.querySelector(".tt-week-chip.is-active");
    if (activeChip) ttRecenterWeekStrip();
  }
}

function ttSessionCard(s) {
  const topic = getTopic(s.topicId);
  const sub = state.subjects.find((x) => x.id === s.subjectId);
  const subName = sub ? sub.name : subjectName(s.subjectId);
  const priority = s.priority || subjectPriority(sub);
  const rag = topic ? topic.rag : (s.rag || "unrated");
  const star = priority === "high" ? `<span class="tt-star" title="High priority" aria-label="High priority">★</span>` : "";
  const doneMark = s.done ? `<span class="tt-done-mark" aria-label="Done">✓</span>` : "";
  const ariaBits = [`${esc(subName)}`, `${esc(topic ? topic.name : "topic removed")}`, `${Number(s.minutes) || 20} minutes`, `${esc((PRIORITY_LABEL[priority] || "Medium priority").toLowerCase())}`, `${esc((RAG_LABEL[rag] || "Unrated").toLowerCase())}`, s.done ? "done" : "not done"];
  return `<button type="button" class="tt-session prio-${esc(priority)} ${s.done ? "is-done" : ""}" style="--sc:${ttSubjectColor(s.subjectId)}" data-session="${esc(s.id)}" aria-haspopup="dialog" aria-label="Open session: ${ariaBits.join(", ")}">
    <span class="tt-session-top"><span class="tt-subj">${esc(subName)}</span><span class="tt-flags">${star}${doneMark}</span></span>
    <span class="tt-topic">${esc(topic ? topic.name : "Topic removed")}</span>
    <span class="tt-smeta"><span class="tt-ragwrap"><span class="dot dot-${esc(rag)}"></span><span class="task-tag">${esc(s.tag || "Revise")}</span></span><span>${Number(s.minutes) || 20}m</span></span>
  </button>`;
}

function renderTtWeek(updateMobile = false) {
  const wrap = $("#ttWeek");
  const plan = state.plan;
  if (!wrap) return;
  if (!plan || !ttWeeks.length) {
    wrap.innerHTML = emptyBox(
      "No timetable yet",
      "Build your plan first. It takes one click and uses your topics, dates and ratings.",
      `<a class="btn btn-primary" href="index.html#plan">Go to Plan</a>`
    );
    return;
  }
  const week = ttWeeks[ttWeekIndex];
  if (!week) return;
  if (updateMobile) ttMobileDay = ttDefaultMobileDay(week);
  ttMobileDay = Math.max(0, Math.min(6, ttMobileDay));
  const today = todayISO();
  const byDate = new Map((week.days || []).map((d) => [d.date, d]));
  const mobileBtns = [];
  let cols = "";

  for (let off = 0; off < 7; off += 1) {
    const date = addDays(week.start, off);
    const d = fromISO(date);
    const day = byDate.get(date) || null;
    const isToday = date === today;
    const activeMobile = off === ttMobileDay;
    const dow = DAY_SHORT[d.getDay()];
    const dateLabel = `${d.getDate()} ${MONTH_SHORT[d.getMonth()]}`;

    let loadLabel = "—";
    if (day) {
      if (day.rest) loadLabel = "Rest";
      else loadLabel = fmtDuration((day.sessions || []).reduce((a, s) => a + (s.minutes || 0), 0)) || "0m";
    }

    let body = "";
    if (!day) {
      body = `<div class="tt-day-body"><div class="tt-empty-day">Not in this plan.</div></div>`;
    } else if (day.rest) {
      body = `<div class="tt-day-body"><div class="tt-rest"><span class="tt-rest-icon" aria-hidden="true">☕</span><strong>Rest day</strong><p>${esc(day.restLabel || "Recovery day")}. No sessions. Sleep, walk, no guilt.</p></div></div>`;
    } else {
      const visible = (day.sessions || []).filter((s) => getTopic(s.topicId));
      if (!visible.length) {
        body = `<div class="tt-day-body"><div class="tt-empty-day">No sessions scheduled.</div></div>`;
      } else {
        const blockSize = 3;
        let blocks = "";
        if (day.reduced) blocks += `<div class="tt-reduced">${esc(day.reducedLabel || "Reduced day")}</div>`;
        for (let b = 0; b < visible.length; b += blockSize) {
          const part = visible.slice(b, b + blockSize);
          const mins = part.reduce((a, s) => a + (s.minutes || 0), 0);
          blocks += `<div class="tt-block">
            <p class="tt-block-label"><span>Hour ${Math.floor(b / blockSize) + 1}</span><span>${esc(fmtDuration(mins))}</span></p>
            ${part.map(ttSessionCard).join("")}
          </div>`;
        }
        body = `<div class="tt-day-body">${blocks}</div>`;
      }
    }

    const assess = (day && day.assessments) || [];
    const assessHtml = assess.length
      ? `<div class="tt-assess-row">${assess.map((a, i) => {
          const detail = (day.assessmentDetails || [])[i] || a;
          return `<span class="tt-assess" title="${esc(detail)}">${esc(a)}</span>`;
        }).join("")}</div>`
      : "";

    const cls = ["tt-day", isToday ? "is-today" : "", day && day.rest ? "is-rest" : "", day && day.reduced ? "is-reduced" : "", assess.length ? "has-assess" : "", activeMobile ? "is-mobile-active" : ""].filter(Boolean).join(" ");
    cols += `<section class="${cls}" data-tt-day="${off}" aria-label="${esc(fmtLongDate(date))}">
      <header class="tt-day-head">
        <div><span class="tt-dow">${dow}${isToday ? " · Today" : ""}</span><span class="tt-date">${dateLabel}</span></div>
        <span class="tt-load">${esc(loadLabel)}</span>
      </header>
      ${assessHtml}
      ${body}
    </section>`;

    mobileBtns.push(`<button type="button" class="tt-mobile-day ${activeMobile ? "is-active" : ""} ${day && day.rest ? "is-rest" : ""}" data-mobile-day="${off}" aria-pressed="${activeMobile ? "true" : "false"}" aria-label="${esc(fmtLongDate(date))}${day && day.rest ? ", rest day" : ""}">
      <span>${dow}</span><b>${d.getDate()}</b>
    </button>`);
  }

  wrap.innerHTML = `<div class="tt-mobile-days" role="group" aria-label="Choose a day">${mobileBtns.join("")}</div>
    <div class="tt-week-grid">${cols}</div>
    <p class="tt-swipe-hint">Pick a day above to see its sessions.</p>`;
}

function renderTimetablePage(updateMobile = false) {
  renderTtSummary();
  if (!state.plan || !ttWeeks.length) {
    const nav = $("#ttNavCard");
    if (nav) nav.hidden = true;
    renderTtWeek();
    return;
  }
  const nav = $("#ttNavCard");
  if (nav) nav.hidden = false;
  renderTtNav();
  renderTtWeek(updateMobile);
}

/* ---------------- timer and session dialog ---------------- */

function ttFmtClock(sec) {
  const safe = Math.max(0, Math.round(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function ttTimerLeftMs() {
  if (!ttTimer) return 0;
  if (ttTimer.running && ttTimer.endsAt) return Math.max(0, ttTimer.endsAt - Date.now());
  return Math.max(0, ttTimer.remainingMs || 0);
}

function ttUpdateTimerUI() {
  const clock = $("#sdClock");
  if (!clock) return;
  const panel = $("#sdTimer");
  const segs = $$("#sdBar .sd-seg");
  const stepEls = $$("#sessionDialog .sd-step");
  const status = $("#sdStatus");
  const toggle = $("#sdToggle");
  const reset = $("#sdReset");
  const leftMs = ttTimerLeftMs();
  const totalMs = ttTimer.totalMs || 1;
  const elapsed = Math.max(0, totalMs - leftMs);
  const started = ttTimer.running || elapsed > 0 || ttTimer.finished;
  clock.textContent = ttFmtClock(Math.ceil(leftMs / 1000));
  const stepMins = Array.isArray(ttTimer.stepMins) ? ttTimer.stepMins : [];
  const sumMins = stepMins.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  stepMins.forEach((mins, i) => {
    const segStart = (acc / sumMins) * totalMs;
    acc += mins;
    const segEnd = (acc / sumMins) * totalMs;
    const span = Math.max(1, segEnd - segStart);
    const frac = ttTimer.finished ? 0 : Math.max(0, Math.min(1, (segEnd - elapsed) / span));
    const active = started && !ttTimer.finished && elapsed >= segStart && elapsed < segEnd;
    const past = elapsed > 0 && elapsed >= segEnd;
    const seg = segs[i];
    if (seg) {
      const fill = seg.querySelector(".sd-seg-fill");
      if (fill) fill.style.width = `${frac * 100}%`;
      seg.classList.toggle("is-active", active);
      seg.classList.toggle("is-past", past);
    }
    const stepEl = stepEls[i];
    if (stepEl) {
      stepEl.classList.toggle("is-current", active);
      stepEl.classList.toggle("is-past", past);
    }
  });
  if (panel) {
    panel.classList.toggle("is-running", ttTimer.running);
    panel.classList.toggle("is-paused", !ttTimer.running && !ttTimer.finished && leftMs < ttTimer.totalMs);
    panel.classList.toggle("is-finished", ttTimer.finished);
  }
  if (status) {
    if (ttTimer.finished) status.textContent = "Time is up. Do the proof check, then mark the session done.";
    else if (ttTimer.running) status.textContent = "Focus. Phone in another room. One task only.";
    else if (leftMs < ttTimer.totalMs) status.textContent = "Paused. Pick it up when you are ready.";
    else status.textContent = "Ready when you are. Phone in another room.";
  }
  if (toggle) {
    toggle.textContent = ttTimer.finished ? "Start again" : (ttTimer.running ? "Pause" : (leftMs < ttTimer.totalMs ? "Resume" : "Start timer"));
  }
  if (reset) reset.disabled = !ttTimer.finished && !ttTimer.running && leftMs >= ttTimer.totalMs;
}

/* The timer keeps real time by saving the end time (endsAt), not by counting
   ticks down. Hidden tabs and locked phones slow timers, but the clock does
   not stop, so every wake-up recalculates the time left from Date.now(). */
function ttFinishTimer(announce) {
  ttTimer.remainingMs = 0;
  ttTimer.endsAt = 0;
  ttTimer.running = false;
  ttTimer.finished = true;
  if (ttTimer.handle) clearInterval(ttTimer.handle);
  ttTimer.handle = null;
  ttUpdateTimerUI();
  if (announce) toast("Time is up. Mark the session done.");
}

function ttSyncTimer(announce = true) {
  if (!ttTimer.running) return;
  const left = ttTimerLeftMs();
  ttTimer.remainingMs = left;
  if (left <= 0) {
    ttFinishTimer(announce);
    return;
  }
  ttUpdateTimerUI();
}

function ttTick() {
  ttSyncTimer(true);
}

function ttStartTimer() {
  if (ttTimer.running) return;
  if (ttTimer.remainingMs <= 0) ttTimer.remainingMs = ttTimer.totalMs;
  ttTimer.finished = false;
  ttTimer.running = true;
  ttTimer.endsAt = Date.now() + ttTimer.remainingMs;
  if (ttTimer.handle) clearInterval(ttTimer.handle);
  ttTimer.handle = setInterval(ttTick, 250);
  ttUpdateTimerUI();
}

function ttPauseTimer() {
  if (ttTimer.handle) clearInterval(ttTimer.handle);
  ttTimer.handle = null;
  if (!ttTimer.running) return;
  const left = ttTimerLeftMs();
  ttTimer.remainingMs = left;
  ttTimer.endsAt = 0;
  ttTimer.running = false;
  if (left <= 0) ttTimer.finished = true;
  ttUpdateTimerUI();
}

function ttResetTimer() {
  ttPauseTimer();
  ttTimer.remainingMs = ttTimer.totalMs;
  ttTimer.finished = false;
  ttTimer.running = false;
  ttTimer.endsAt = 0;
  ttUpdateTimerUI();
}

function ttToggleTimer() {
  if (ttTimer.running) ttPauseTimer();
  else if (ttTimer.finished) {
    ttTimer.remainingMs = ttTimer.totalMs;
    ttTimer.finished = false;
    ttStartTimer();
  } else {
    ttStartTimer();
  }
}

function ttFindSession(sessionId) {
  if (!state.plan) return null;
  for (const day of state.plan.days) {
    const list = day.sessions || [];
    const idx = list.findIndex((s) => s.id === sessionId);
    if (idx >= 0) return { day, session: list[idx], index: idx, total: list.length, topic: getTopic(list[idx].topicId) };
  }
  return null;
}

function ttStepsFor(session, topic) {
  if (Array.isArray(session.steps) && session.steps.length) return session.steps;
  const mins = Math.max(1, Number(session.minutes) || 20);
  const ms = allocMinutes(mins, [0.15, 0.5, 0.25, 0.1]);
  return [
    { min: ms[0], text: `Read the task for ${topic ? topic.name : "this topic"} and plan 2–3 key points.` },
    { min: ms[1], text: "Work closed-book. Show every step or point." },
    { min: ms[2], text: "Mark with the mark scheme. Circle every lost mark." },
    { min: ms[3], text: "Prove it: cover your answer. Redo the part you lost marks on with no notes and check it earns the mark." }
  ].filter((s) => s.min > 0);
}

function ttWhy(session, topic, day) {
  const sub = state.subjects.find((x) => x.id === session.subjectId);
  const priorityLabel = PRIORITY_LABEL[subjectPriority(sub)] || "Medium priority";
  const ragLabel = RAG_LABEL[topic ? topic.rag : (session.rag || "unrated")] || "Unrated";
  if (session.firstPass && session.deadline) {
    return `First pass: cover this topic once before your ${subjectName(session.subjectId)} mock on ${fmtLongDate(session.deadline)}. ${ragLabel} topic · ${priorityLabel}.`;
  }
  if (session.occurrence === 0) {
    return `First full pass in the after-mocks countdown. ${ragLabel} topic · ${priorityLabel}.`;
  }
  const after = state.plan.mockEnd && day.date > state.plan.mockEnd;
  return `Revisit for spaced practice${after ? " in the countdown to the real exams" : " before your mocks"}. ${ragLabel} topic · ${priorityLabel}. Mark your work, then take the proof check.`;
}

function ttOpenSession(sessionId) {
  const found = ttFindSession(sessionId);
  if (!found) { toast("That session is not in this plan. Rebuild the plan and try again."); return; }
  const dialog = $("#sessionDialog");
  if (!dialog) return;
  ttPauseTimer();
  ttActiveSession = sessionId;
  const { day, session: s, index, total, topic } = found;
  const sub = state.subjects.find((x) => x.id === s.subjectId);
  const priority = s.priority || subjectPriority(sub);
  const minutes = Number(s.minutes) || 20;
  const steps = ttStepsFor(s, topic);
  ttTimer = { handle: null, remainingMs: minutes * 60000, totalMs: minutes * 60000, running: false, finished: false, endsAt: 0, stepMins: steps.map((step) => Math.max(0, Number(step.min) || 0)) };

  const rateChoices = [["red", "Red"], ["amber", "Amber"], ["green", "Green"]];
  const chips = [];
  chips.push(`<span class="tt-chip" style="--sc:${ttSubjectColor(s.subjectId)}">${esc(subjectName(s.subjectId))}</span>`);
  chips.push(`<span class="prio-chip prio-${esc(priority)}">${esc(PRIORITY_LABEL[priority] || priority)}</span>`);
  if (topic) chips.push(`<span class="rag-pill rag-${esc(topic.rag)}">${esc(RAG_LABEL[topic.rag] || "Unrated")}</span>`);
  chips.push(`<span class="tt-chip">${esc(fmtDuration(minutes))}</span>`);
  if (s.firstPass && s.deadline) chips.push(`<span class="tt-chip">First pass · by ${esc(fmtDate(s.deadline))}</span>`);
  else if (s.occurrence > 0) chips.push(`<span class="tt-chip">Revisit</span>`);
  if (s.done) chips.push(`<span class="tt-chip tt-chip-done">Done</span>`);

  const why = ttWhy(s, topic, day);
  dialog.innerHTML = `<div class="sd-inner">
    <header class="sd-top">
      <div class="sd-head-copy">
        <p class="eyebrow">${esc(fmtLongDate(day.date))} · Session ${index + 1} of ${total}</p>
        <h2 id="sdTitle">${esc(topic ? topic.name : "Topic removed")}</h2>
        <div class="sd-chips">${chips.join("")}</div>
      </div>
      <button type="button" class="sd-close" data-sd="close" id="sdClose" aria-label="Close session">×</button>
    </header>
    <div class="sd-body">
      <div class="sd-timer" id="sdTimer">
        <div class="sd-timer-top"><span class="sd-timer-label">Session timer</span><span class="sd-timer-total">${minutes} min</span></div>
        <div class="sd-clock" id="sdClock" role="timer" aria-live="off">${ttFmtClock(minutes * 60)}</div>
        <div class="sd-bar" id="sdBar" role="img" aria-label="Time plan: ${esc(steps.map((step, i) => `step ${i + 1} lasts ${Number(step.min) || 0} minutes`).join(", "))}.">
          ${steps.map((step) => {
            const m = Math.max(0, Number(step.min) || 0);
            return `<span class="sd-seg" style="flex:${Math.max(1, m)} 1 0"><span class="sd-seg-track"><span class="sd-seg-fill"></span></span><span class="sd-seg-label">${m}m</span></span>`;
          }).join("")}
        </div>
        <div class="sd-timer-controls">
          <button type="button" class="btn btn-primary" data-sd="toggle" id="sdToggle">Start timer</button>
          <button type="button" class="btn btn-ghost" data-sd="reset" id="sdReset">Reset</button>
        </div>
        <p class="sd-status" id="sdStatus" aria-live="polite">Ready when you are. Phone in another room.</p>
      </div>
      <section class="sd-section">
        <h3 class="sd-section-title">How to revise this session</h3>
        <ol class="sd-steps">
          ${steps.map((step, i) => `<li class="sd-step" data-step="${i}"><b>${Number(step.min) || 0} min</b><p>${esc(step.text)}</p></li>`).join("")}
        </ol>
      </section>
      <div class="sd-finish"><strong>Proof check:</strong> ${esc(s.finish || "You marked your work, redid the lost-mark part with no notes and got it right.")}</div>
      <p class="sd-why">${esc(why)}</p>
      <div class="sd-actions">
        <button type="button" class="btn ${s.done ? "btn-ghost" : "btn-primary"}" data-sd="done" id="sdDone">${s.done ? "✓ Done — mark as not done" : "Mark session done"}</button>
        <a class="btn btn-ghost" href="index.html#topics">Open topic tracker</a>
      </div>
      ${topic ? `<div class="sd-rate" id="sdRate" ${s.done ? "" : "hidden"}>
        <div class="sd-rate-head">
          <h3 class="sd-section-title">Rate this topic</h3>
          <p>How did it go? Pick red, amber or green for this topic. Red means not secure yet. Green means secure.</p>
        </div>
        <div class="sd-rate-options" role="group" aria-label="Topic rating">
          ${rateChoices.map(([value, label]) => `<button type="button" class="sd-rate-btn" data-sd="rag" data-rag="${value}" aria-pressed="${topic.rag === value ? "true" : "false"}"><span class="dot dot-${value}" aria-hidden="true"></span>${label}</button>`).join("")}
        </div>
        <p class="sd-rate-note" id="sdRateNote">${topic.rag === "unrated" ? "Not rated yet." : `Current rating: ${esc(RAG_LABEL[topic.rag] || "Unrated")}.`}</p>
      </div>` : ""}
    </div>
  </div>`;

  if (typeof dialog.showModal === "function") {
    if (!dialog.open) dialog.showModal();
  } else {
    dialog.setAttribute("open", "");
  }
  ttUpdateTimerUI();
}

function ttCloseSession() {
  const dialog = $("#sessionDialog");
  if (!dialog) return;
  ttPauseTimer();
  if (typeof dialog.close === "function" && dialog.open) dialog.close();
  else dialog.removeAttribute("open");
  ttActiveSession = null;
}

function ttToggleDone() {
  if (!ttActiveSession || !state.plan) return;
  const found = ttFindSession(ttActiveSession);
  if (!found) return;
  const s = found.session;
  s.done = !s.done;
  if (s.done && found.topic) found.topic.lastStudied = todayISO();
  save();
  ttStateChanged();
  const btn = $("#sdDone");
  if (btn) {
    btn.textContent = s.done ? "✓ Done — mark as not done" : "Mark session done";
    btn.classList.toggle("btn-primary", !s.done);
    btn.classList.toggle("btn-ghost", s.done);
  }
  const chips = $(".sd-chips");
  if (chips) {
    const old = chips.querySelector(".tt-chip-done");
    if (s.done && !old) {
      const chip = document.createElement("span");
      chip.className = "tt-chip tt-chip-done";
      chip.textContent = "Done";
      chips.appendChild(chip);
    } else if (!s.done && old) {
      old.remove();
    }
  }
  ttSyncRateUI();
  if (s.done) {
    const rate = $("#sdRate");
    if (rate && !rate.hidden && typeof rate.scrollIntoView === "function") rate.scrollIntoView({ block: "nearest" });
  }
  toast(s.done ? "Session done. Rate yourself before you move on." : "Marked as not done.");
}

function ttSyncRateUI() {
  const found = ttActiveSession ? ttFindSession(ttActiveSession) : null;
  const box = $("#sdRate");
  if (!box || !found || !found.topic) return;
  const topic = found.topic;
  box.hidden = !found.session.done;
  $$(".sd-rate-btn", box).forEach((btn) => {
    btn.setAttribute("aria-pressed", btn.getAttribute("data-rag") === topic.rag ? "true" : "false");
  });
  const pill = $("#sessionDialog .sd-chips .rag-pill");
  if (pill) {
    pill.className = `rag-pill rag-${topic.rag}`;
    pill.textContent = RAG_LABEL[topic.rag] || "Unrated";
  }
  const why = $("#sessionDialog .sd-why");
  if (why) why.textContent = ttWhy(found.session, topic, found.day);
  const note = $("#sdRateNote");
  if (note) note.textContent = topic.rag === "unrated" ? "Not rated yet." : `Current rating: ${RAG_LABEL[topic.rag] || "Unrated"}.`;
}

function ttRateTopic(value) {
  if (!ttActiveSession) return;
  const rag = normalizeRag(value);
  if (!rag || rag === "unrated") return;
  const found = ttFindSession(ttActiveSession);
  if (!found || !found.topic || !found.session.done) return;
  if (found.topic.rag === rag) {
    ttSyncRateUI();
    return;
  }
  found.topic.rag = rag;
  save();
  ttStateChanged();
  ttSyncRateUI();
  toast(`Saved. This topic is now rated ${RAG_LABEL[rag].toLowerCase()}.`);
}

function ttSetWeek(index) {
  const next = Math.max(0, Math.min(ttWeeks.length - 1, index));
  if (next === ttWeekIndex) return;
  ttWeekIndex = next;
  ttMobileDay = ttDefaultMobileDay(ttWeeks[ttWeekIndex]);
  ttSyncUrlWeek();
  renderTimetablePage(false);
}

function ttSelectMobileDay(off) {
  ttMobileDay = Math.max(0, Math.min(6, off));
  $$(".tt-day", $("#ttWeek")).forEach((el) => {
    el.classList.toggle("is-mobile-active", Number(el.dataset.ttDay) === ttMobileDay);
  });
  $$(".tt-mobile-day", $("#ttWeek")).forEach((el) => {
    const active = Number(el.dataset.mobileDay) === ttMobileDay;
    el.classList.toggle("is-active", active);
    el.setAttribute("aria-pressed", active ? "true" : "false");
  });
}

/* ---------------- init ---------------- */

function ttRefreshFromState(keepWeek = true) {
  ttWeeks = state.plan ? ttBuildWeeks(state.plan) : [];
  if (!ttWeeks.length) {
    ttWeekIndex = 0;
    renderTimetablePage(false);
    return;
  }
  if (!keepWeek) ttWeekIndex = ttCurrentWeekIndex();
  ttWeekIndex = Math.max(0, Math.min(ttWeeks.length - 1, ttWeekIndex));
  ttMobileDay = ttDefaultMobileDay(ttWeeks[ttWeekIndex]);
  renderTimetablePage(false);
}

function initTimetablePage() {
  const mount = $("[data-tt-mount]");
  if (!mount) return;
  mount.innerHTML = `<section id="ttSummary" class="tt-summary" aria-label="Timetable summary"></section>
    <section class="card tt-nav-card" id="ttNavCard" aria-label="Choose a week">
      <div class="tt-nav-top">
        <div class="tt-week-title" id="ttWeekTitle"></div>
        <div class="tt-nav-actions">
          <button class="btn btn-small btn-ghost" type="button" data-tt="prev" id="ttPrev">← Previous</button>
          <button class="btn btn-small btn-ghost" type="button" data-tt="today" id="ttToday">This week</button>
          <button class="btn btn-small btn-ghost" type="button" data-tt="next" id="ttNext">Next →</button>
        </div>
      </div>
      <div class="tt-week-strip" id="ttWeekStrip" role="group" aria-label="All weeks"></div>
    </section>
    <div id="ttWeek"></div>`;

  const dialog = $("#sessionDialog");
  if (dialog) {
    dialog.addEventListener("close", () => {
      ttPauseTimer();
      ttActiveSession = null;
    });
    dialog.addEventListener("cancel", () => { ttPauseTimer(); });
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) ttCloseSession();
    });
  }

  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const sdTrigger = target.closest("[data-sd]");
    if (sdTrigger) {
      const action = sdTrigger.getAttribute("data-sd");
      if (action === "close") ttCloseSession();
      else if (action === "toggle") ttToggleTimer();
      else if (action === "reset") ttResetTimer();
      else if (action === "done") ttToggleDone();
      else if (action === "rag") ttRateTopic(sdTrigger.getAttribute("data-rag"));
      return;
    }

    const navBtn = target.closest("[data-tt]");
    if (navBtn) {
      const action = navBtn.getAttribute("data-tt");
      if (action === "prev") ttSetWeek(ttWeekIndex - 1);
      else if (action === "next") ttSetWeek(ttWeekIndex + 1);
      else if (action === "today") ttSetWeek(ttCurrentWeekIndex());
      return;
    }

    const weekChip = target.closest("[data-week]");
    if (weekChip) {
      ttSetWeek(Number(weekChip.getAttribute("data-week")));
      return;
    }

    const mobileBtn = target.closest("[data-mobile-day]");
    if (mobileBtn) {
      ttSelectMobileDay(Number(mobileBtn.getAttribute("data-mobile-day")));
      return;
    }

    const sessionBtn = target.closest("[data-session]");
    if (sessionBtn) {
      ttOpenSession(sessionBtn.getAttribute("data-session"));
    }
  });

  if (IS_TIMETABLE_PAGE && state.topics.length && (!state.plan || state.plan.version !== PLAN_VERSION)) {
    buildPlan({ silent: true, keepDone: true, fromState: true });
  }
  ttWeeks = state.plan ? ttBuildWeeks(state.plan) : [];
  ttWeekIndex = ttCurrentWeekIndex();
  const params = IS_TIMETABLE_PAGE ? new URLSearchParams(location.search) : null;
  if (params && ttWeeks.length) {
    const wParam = Number(params.get("week"));
    if (Number.isInteger(wParam) && wParam >= 1 && wParam <= ttWeeks.length) ttWeekIndex = wParam - 1;
  }
  if (ttWeeks.length) ttMobileDay = ttDefaultMobileDay(ttWeeks[ttWeekIndex]);
  renderTimetablePage(false);

  const sParam = params ? params.get("session") : null;
  if (sParam) {
    const found = ttFindSession(sParam);
    if (found && state.plan) {
      const matchIdx = ttWeeks.findIndex((w) => w.days.some((d) => d.date === found.day.date));
      if (matchIdx >= 0 && matchIdx !== ttWeekIndex) {
        ttWeekIndex = matchIdx;
        ttMobileDay = ttDefaultMobileDay(ttWeeks[ttWeekIndex]);
        renderTimetablePage(false);
      }
      ttOpenSession(sParam);
    }
  }

  const wakeTimer = () => {
    const dlg = $("#sessionDialog");
    if (!dlg || !dlg.open) return;
    ttSyncTimer(true);
  };
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) wakeTimer();
  });
  window.addEventListener("focus", wakeTimer);
  window.addEventListener("pageshow", wakeTimer);

  if (IS_TIMETABLE_PAGE) {
    window.addEventListener("storage", (event) => {
      if (event.key !== STORE_KEY) return;
      state = loadState();
      if (state.topics.length && (!state.plan || state.plan.version !== PLAN_VERSION)) {
        buildPlan({ silent: true, keepDone: true, fromState: true });
      }
      ttRefreshFromState(true);
    });
  }
}

if ($("[data-tt-mount]")) initTimetablePage();
