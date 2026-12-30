// Schule wie bei EduPage: Stundenplan, Hausaufgaben, Termine, Elternbriefe, Krankmeldungen
import { esc, icon, fmtDate, fmtDateTime, todayISO, dayNames, toast, compressImage } from "../ui.js";
import { loadLog, loadMat, logHtml, matHtml, extrasActions } from "./course-extras.js";
import { familyNotes, notesActions } from "./progress-notes.js";

const TABS = [["plan", "calendar", "timetable"], ["lessons", "letter", "sc_lessons"], ["homework", "book", "homework"], ["events", "star", "events"], ["letters", "letter", "letters"], ["sick", "thermo", "sick_notes"], ["progress", "check", "progress_tab"]];
const EV = { test: ["red", "ev_test"], trip: ["green", "ev_trip"], parents: ["navy", "ev_parents"], holiday: ["gold", "ev_holiday"], other: ["outline", "ev_other"] };
const PERIODS = 8, DAYS = 6;

export function enter(ctx) {
  const { S, api } = ctx; const tab = S.ui.schoolTab || "plan";
  if (tab === "lessons") { const c = curCourse(ctx); if (c) { loadMat(ctx, c); loadLog(ctx, c); } }
  if (tab === "homework") ctx.load("homework", () => api.homework());
  if (tab === "events") ctx.load("events", () => api.events());
  if (tab === "letters") ctx.load("posts", () => api.posts());
  if (tab === "progress") { ctx.load("myatt", () => api.myAttendance()); ctx.load("results", () => api.results()); ctx.load("myNotes", () => api.myProgressNotes().catch(() => [])); }
  if (tab === "sick") { ctx.load("sick", () => api.sickNotes()); if (S.me.role === "parent" && !S.data.children) ctx.load("children", () => api.children()); }
}
function curCourse(ctx) {
  const list = ctx.visibleCourses(); const S = ctx.S;
  if (!list.some((c) => c.id === S.ui.ttCourse)) S.ui.ttCourse = list[0]?.id || null;
  return S.ui.ttCourse;
}
const courseOpts = (ctx, withAll) => (withAll ? `<option value="">${esc(ctx.t("all_courses"))}</option>` : "") + ctx.visibleCourses().map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("");

// ---------- Wochenplan: kommt automatisch aus den Gruppen (Tage, Uhrzeit, Raum, Lehrkraft) ----------
const DAYKEYS = [["mo", "mon", "lun", "lu"], ["tu", "tue", "di", "die", "mar"], ["we", "wed", "mi", "mit", "mer"], ["th", "thu", "do", "don", "jeu", "je"], ["fr", "fri", "fre", "ven", "ve"], ["sa", "sat", "sam"], ["su", "sun", "so", "son", "dim", "di."]];
export function parseDays(str) {
  return [...new Set(String(str || "").toLowerCase().split(/[^a-zäöü.]+/).filter(Boolean).map((w) => DAYKEYS.findIndex((k) => k.includes(w) || k.includes(w.slice(0, 3)))).filter((i) => i >= 0))];
}
export function daysLabel(str) { const names = dayNames(); const list = parseDays(str); return list.length ? list.map((i) => names[i]).join(" · ") : String(str || ""); }
export const startOf = (tr) => (String(tr || "").match(/(\d{1,2})[:.h](\d{2})/) || [null, "99", "99"]).slice(1, 3).map((x) => x.padStart(2, "0")).join(":");
function plan(ctx) {
  const { t, S, isStaff, isAdmin } = ctx;
  const seeAll = isStaff() || S.me.role === "reception";
  const scope = S.ui.ttScope || (isAdmin() || S.me.role === "reception" ? "all" : "mine");
  const mine = S.courses.filter((c) => S.myCourses.includes(c.id));
  const list = (seeAll && scope === "all" ? S.courses : (isStaff() ? mine : ctx.visibleCourses())).filter((c) => c.active !== false && c.days && c.time_range);
  const sessions = []; list.forEach((c) => parseDays(c.days).forEach((d) => sessions.push({ d, c, at: startOf(c.time_range) })));
  sessions.sort((a, b) => a.at.localeCompare(b.at) || a.c.name.localeCompare(b.c.name));
  const names = dayNames(); const td = (new Date().getDay() + 6) % 7;
  const usedDays = [0, 1, 2, 3, 4, 5, 6].filter((d) => d < 6 || sessions.some((x) => x.d === d));
  const card = (x) => `<div class="wk-item"><b dir="ltr">${esc(x.c.time_range)}</b><span>${esc(x.c.name)}</span><small class="muted">${esc([x.c.room, x.c.teacher_name].filter(Boolean).join(" · "))}</small></div>`;
  const today = sessions.filter((x) => x.d === td);
  return `
  ${seeAll ? `<div class="chips">${[["mine", t("tt_mine")], ["all", t("tt_all")]].map(([k, l]) => `<button class="chip ${scope === k ? "on" : ""}" data-act="ttScope" data-k="${k}">${esc(l)}</button>`).join("")}</div>` : ""}
  ${!list.length ? `<div class="empty">${icon("calendar", 40)}<p>${esc(t(isStaff() || ctx.visibleCourses().length ? "tt_none" : "no_courses_mine"))}</p></div>` : `
  <section class="card wk-today"><h3>${icon("calendar", 18)} ${esc(t("tt_today"))} · ${esc(names[td])}</h3>
    ${today.length ? `<div class="wk-list">${today.map(card).join("")}</div>` : `<p class="muted">${esc(t("tt_no_class_today"))}</p>`}</section>
  <div class="wk-grid">${usedDays.map((d) => `<section class="wk-day ${d === td ? "today" : ""}"><h4>${esc(names[d])}</h4>${sessions.filter((x) => x.d === d).map(card).join("") || `<p class="muted small">–</p>`}</section>`).join("")}</div>`}
  <p class="muted small">${icon("chart", 13)} ${esc(t(isAdmin() ? "tt_auto_admin" : "tt_auto"))}</p>`;
}

function homework(ctx) {
  const { t, S, isStaff, courseName } = ctx; const list = S.data.homework; const td = todayISO();
  return `
  ${isStaff() ? (S.ui.hwForm ? `
  <form class="card stack" data-form="addHw">
    <div class="row spread"><h3>${esc(t("new_homework"))}</h3><button type="button" class="icon-btn" data-act="toggle" data-k="hwForm">${icon("close")}</button></div>
    <div class="grid3">
      <label for="hw-course">${esc(t("course"))}<select id="hw-course" data-p required>${ctx.S.ui.hwCourse ? courseOpts(ctx, false).replace(`value="${esc(ctx.S.ui.hwCourse)}"`, `value="${esc(ctx.S.ui.hwCourse)}" selected`) : courseOpts(ctx, false)}</select></label>
      <label for="hw-subject">${esc(t("subject"))}<input id="hw-subject" data-p maxlength="80"></label>
      <label for="hw-due">${esc(t("due"))}<input id="hw-due" type="date" data-p value="${todayISO(new Date(Date.now() + 864e5))}" required></label>
    </div>
    <label for="hw-body">${esc(t("task"))}<textarea id="hw-body" data-p rows="3" maxlength="2000" required></textarea></label>
    <button class="btn red" type="submit">${esc(t("add"))}</button>
  </form>` : `<button class="new-post-bar" data-act="toggle" data-k="hwForm">${icon("plus", 20)} ${esc(t("new_homework"))}</button>`) : ""}
  ${!list ? `<div class="skeleton row-sk"></div>` : list.length ? `<div class="list">${list.map((h) => {
    const late = h.due < td && !h.done;
    return `<div class="item hw ${h.done ? "done" : ""}">
      ${!isStaff() ? `<label class="check" for="hwd-${esc(h.id)}"><input type="checkbox" id="hwd-${esc(h.id)}" data-change="hwDone" data-id="${esc(h.id)}" ${h.done ? "checked" : ""}><span>${icon("check", 18)}</span></label>` : ""}
      <div class="grow">
        <div class="row wrap"><span class="pill navy">${esc(h.subject || t("homework"))}</span><span class="pill outline">${esc(courseName(h.course_id))}</span>
        <span class="date">${esc(t("due_on"))} ${esc(fmtDate(h.due))}</span>${h.due === td ? `<span class="pill gold">${esc(t("today"))}</span>` : late ? `<span class="pill red">${esc(t("overdue"))}</span>` : ""}</div>
        <p>${esc(h.body)}</p>
        ${subBlock(ctx, h)}
      </div>
      ${isStaff() ? `<button class="icon-btn subtle" data-act="delHw" data-id="${esc(h.id)}" aria-label="${esc(t("delete"))}">${icon("trash", 20)}</button>` : ""}
    </div>`; }).join("")}</div>` : `<div class="empty">${icon("book", 40)}<p>${esc(t("no_homework"))}</p></div>`}`;
}

// ---------- Abgabe mit Foto ----------
function subBlock(ctx, h) {
  const { t, S, isStaff, name } = ctx;
  if (isStaff()) {
    const n = h.sub_count || 0; const open = S.ui.subOpen === h.id; const list = S.data["subs_" + h.id];
    return `<div class="sub-box"><button class="link-btn" data-act="subToggle" data-id="${esc(h.id)}">${icon("image", 15)} ${esc(t("sub_n", { n }))}</button>
      ${open ? (!list ? `<div class="skeleton row-sk"></div>` : list.length ? `<div class="sub-list">${list.map((x) => `
        <div class="sub-item"><a href="${esc(x.url || "#")}" target="_blank" rel="noopener"><img src="${esc(x.url || "")}" alt="" loading="lazy"></a>
          <div class="grow"><b>${esc(name(x.user_id))}</b><small class="muted"> · ${esc(fmtDateTime(x.created_at))}</small>${x.note ? `<p class="small">${esc(x.note)}</p>` : ""}
            <form class="row" data-form="subFeedback" data-id="${esc(x.id)}" data-hw="${esc(h.id)}"><input id="fb-${esc(x.id)}" data-p maxlength="500" value="${esc(x.feedback || "")}" placeholder="${esc(t("sub_fb_ph"))}"><button class="btn sm ${x.checked_at ? "ghost" : "green-btn"}" type="submit">${icon("check", 14)}</button></form>
            ${x.checked_at ? `<small class="ok">${icon("check", 12)} ${esc(t("sub_checked"))}</small>` : ""}</div></div>`).join("")}</div>` : `<p class="muted small">${esc(t("sub_none"))}</p>`) : ""}</div>`;
  }
  const mine = h.my_sub;
  if (mine) return `<div class="sub-box mine"><span class="pill green">${icon("check", 12)} ${esc(t("sub_done"))}</span>${mine.feedback ? `<p class="sub-fb">${icon("chat", 13)} <b>${esc(t("sub_feedback"))}:</b> ${esc(mine.feedback)}</p>` : `<small class="muted">${esc(t("sub_wait"))}</small>`}</div>`;
  return `<div class="sub-box"><label class="btn ghost sm" for="sub-${esc(h.id)}">${icon("image", 15)} ${esc(S.ui.subBusy === h.id ? t("sub_sending") : t("sub_btn"))}</label><input id="sub-${esc(h.id)}" type="file" accept="image/*" capture="environment" data-change="subFile" data-id="${esc(h.id)}" hidden></div>`;
}

function events(ctx) {
  const { t, S, isStaff, courseName } = ctx; const list = S.data.events;
  return `
  ${isStaff() ? (S.ui.evForm ? `
  <form class="card stack" data-form="addEvent">
    <div class="row spread"><h3>${esc(t("new_event"))}</h3><button type="button" class="icon-btn" data-act="toggle" data-k="evForm">${icon("close")}</button></div>
    <label for="ev-title">${esc(t("title"))}<input id="ev-title" data-p maxlength="140" required></label>
    <div class="grid3">
      <label for="ev-date">${esc(t("date"))}<input id="ev-date" type="date" data-p value="${todayISO()}" required></label>
      <label for="ev-time">${esc(t("time"))}<input id="ev-time" type="time" data-p></label>
      <label for="ev-place">${esc(t("place"))}<input id="ev-place" data-p maxlength="80"></label>
      <label for="ev-kind">${esc(t("kind"))}<select id="ev-kind" data-p>${Object.entries(EV).map(([k, [, l]]) => `<option value="${k}">${esc(t(l))}</option>`).join("")}</select></label>
      <label for="ev-course">${esc(t("for"))}<select id="ev-course" data-p>${courseOpts(ctx, true)}</select></label>
    </div>
    <button class="btn red" type="submit">${esc(t("add"))}</button>
  </form>` : `<button class="new-post-bar" data-act="toggle" data-k="evForm">${icon("plus", 20)} ${esc(t("new_event"))}</button>`) : ""}
  ${!list ? `<div class="skeleton row-sk"></div>` : list.length ? `<div class="list">${list.map((e) => {
    const [c, l] = EV[e.kind] || EV.other; const d = new Date(e.date + "T12:00:00");
    return `<div class="item event">
      <div class="cal-leaf"><small>${esc(d.toLocaleDateString(undefined, { month: "short" }))}</small><b>${d.getDate()}</b></div>
      <div class="grow"><div class="row wrap"><span class="pill ${c}">${esc(t(l))}</span><span class="pill outline">${esc(courseName(e.course_id))}</span></div>
        <h3>${esc(e.title)}</h3><small class="muted">${esc(fmtDate(e.date))}${e.time ? " · " + esc(e.time) : ""}${e.place ? " · " + esc(e.place) : ""}</small></div>
      ${isStaff() ? `<button class="icon-btn subtle" data-act="delEvent" data-id="${esc(e.id)}" aria-label="${esc(t("delete"))}">${icon("trash", 20)}</button>` : ""}
    </div>`; }).join("")}</div>` : `<div class="empty">${icon("star", 40)}<p>${esc(t("no_events"))}</p></div>`}`;
}

function letters(ctx) {
  const { t, S, isStaff, courseName } = ctx; const list = (S.data.posts || []).filter((p) => p.kind === "letter");
  return `
  ${isStaff() ? `<button class="new-post-bar" data-act="newLetter">${icon("plus", 20)} ${esc(t("new_letter"))}</button>` : ""}
  ${!S.data.posts ? `<div class="skeleton row-sk"></div>` : list.length ? `<div class="list">${list.map((p) => `
    <div class="item letter-item">
      <span class="letter-ic">${icon("letter", 24)}</span>
      <div class="grow"><div class="row wrap"><span class="pill outline">${esc(courseName(p.course_id))}</span><small class="muted">${esc(fmtDate(p.created_at))}</small></div>
        <h3>${esc(p.title || t("kind_letter"))}</h3><p>${esc(p.body)}</p></div>
      ${p.needs_ack ? (isStaff() ? `<span class="pill navy">${p.ack_count} ${esc(t("confirmations"))}</span>` : p.acked ? `<span class="pill green">${icon("check", 14)} ${esc(t("confirmed"))}</span>` : `<button class="btn red" data-act="ackLetter" data-id="${esc(p.id)}">${esc(t("confirm_read"))}</button>`) : ""}
    </div>`).join("")}</div>` : `<div class="empty">${icon("letter", 40)}<p>${esc(t("no_letters"))}</p></div>`}`;
}

function sick(ctx) {
  const { t, S, isStaff, name, ensureNames } = ctx; const list = S.data.sick;
  if (isStaff()) {
    if (list) ensureNames(list.map((n) => n.sender_id));
    return !list ? `<div class="skeleton row-sk"></div>` : list.length ? `<div class="list">${list.map((n) => `
      <div class="item ${n.seen ? "" : "unseen"}">
        <span class="letter-ic red">${icon("thermo", 24)}</span>
        <div class="grow"><div class="row wrap"><b>${esc(n.child_name || name(n.sender_id))}</b><small class="muted">${esc(t("sent_by"))} ${esc(name(n.sender_id))} · ${esc(fmtDateTime(n.created_at))}</small></div>
          <p><span class="date">${esc(fmtDate(n.date_from))} – ${esc(fmtDate(n.date_to))}</span>${n.reason ? " · " + esc(n.reason) : ""}</p></div>
        ${n.seen ? `<span class="pill green">${icon("check", 14)} ${esc(t("seen"))}</span>` : `<button class="btn" data-act="sickSeen" data-id="${esc(n.id)}">${esc(t("mark_seen"))}</button>`}
      </div>`).join("")}</div>` : `<div class="empty">${icon("thermo", 40)}<p>${esc(t("no_sick"))}</p></div>`;
  }
  const kids = S.data.children || [];
  return `
  <form class="card stack" data-form="sendSick">
    <h3>${esc(t("sick_title"))}</h3>
    <p class="muted small">${esc(t("sick_hint"))}</p>
    ${S.me.role === "parent" ? `<label for="sk-child">${esc(t("child"))}${kids.length ? `<select id="sk-child" required>${kids.map((k) => `<option>${esc(k.display_name)}</option>`).join("")}</select>` : `<input id="sk-child" data-p maxlength="80" required>`}</label>` : ""}
    <div class="grid2">
      <label for="sk-from">${esc(t("from"))}<input id="sk-from" type="date" data-p value="${todayISO()}" required></label>
      <label for="sk-to">${esc(t("to"))}<input id="sk-to" type="date" data-p value="${todayISO()}" required></label>
    </div>
    <label for="sk-reason">${esc(t("reason_opt"))}<input id="sk-reason" data-p maxlength="200"></label>
    <button class="btn red big" type="submit">${icon("send", 18)} ${esc(t("sick_send"))}</button>
  </form>
  ${list && list.length ? `<h3 class="sub">${esc(t("my_sick_notes"))}</h3><div class="list">${list.map((n) => `<div class="item"><div class="grow"><b>${esc(n.child_name || S.me.display_name)}</b> <span class="date">${esc(fmtDate(n.date_from))} – ${esc(fmtDate(n.date_to))}</span></div>${n.seen ? `<span class="pill green">${icon("check", 14)} ${esc(t("seen"))}</span>` : `<span class="pill outline">${esc(t("sent"))}</span>`}</div>`).join("")}</div>` : ""}`;
}

const ATTC = { present: ["green", "att_present"], late: ["gold", "att_late"], absent: ["red", "att_absent"], excused: ["navy", "att_excused"] };
function progress(ctx) {
  const { t, S, name, courseName, ensureNames, isStaff } = ctx; const att = S.data.myatt; const res = S.data.results;
  if (!att || !res) return `<div class="skeleton row-sk"></div>`;
  const students = [...new Set([...att.map((a) => a.student_id), ...res.map((r) => r.student_id)])];
  ensureNames(students);
  const notes = familyNotes(ctx, S.data.myNotes);
  if (!students.length) return notes || `<div class="empty">${icon("check", 40)}<p>${esc(t("progress_none"))}</p></div>`;
  return notes + students.slice(0, isStaff() ? 30 : 10).map((sid) => {
    const a = att.filter((x) => x.student_id === sid); const r = res.filter((x) => x.student_id === sid);
    const cnt = (k) => a.filter((x) => x.status === k).length;
    const rate = a.length ? Math.round(((cnt("present") + cnt("late")) / a.length) * 100) : null;
    return `<section class="card">
      <div class="row spread wrap"><h3>${esc(sid === S.me.id ? t("you") : name(sid))}</h3>${rate !== null ? `<span class="pill ${rate >= 90 ? "green" : rate >= 75 ? "gold" : "red"}">${rate} % ${esc(t("att_rate"))}</span>` : ""}</div>
      <div class="row wrap">${Object.entries(ATTC).map(([k, [c, l]]) => `<span class="pill ${c}">${cnt(k)} ${esc(t(l))}</span>`).join("")}</div>
      ${a.length ? `<div class="att-strip">${a.slice(0, 30).map((x) => `<span class="att-day ${x.status}" title="${esc(fmtDate(x.day))} · ${esc(t(ATTC[x.status][1]))} · ${esc(courseName(x.course_id))}"><b>${new Date(x.day + "T12:00:00").getDate()}</b></span>`).join("")}</div>` : ""}
      ${r.length ? `<h3 class="sub">${icon("star", 16)} ${esc(t("results"))}</h3><div class="list">${r.map((x) => `<div class="item"><div class="grow"><div class="row wrap"><b>${esc(x.title)}</b>${x.level ? `<span class="pill gold">${esc(x.level)}</span>` : ""}${x.passed === true ? `<span class="pill green">${esc(t("res_passed_yes"))}</span>` : x.passed === false ? `<span class="pill red">${esc(t("res_passed_no"))}</span>` : ""}</div><p>${x.score ? `<b>${esc(x.score)}</b> · ` : ""}<span class="muted">${esc(fmtDate(x.day))} · ${esc(courseName(x.course_id))}</span></p>${x.note ? `<small class="muted">${esc(x.note)}</small>` : ""}</div></div>`).join("")}</div>` : ""}
    </section>`;
  }).join("");
}

export function html(ctx) {
  const { t, S } = ctx; const tab = S.ui.schoolTab || "plan";
  const body = { plan, lessons, homework, events, letters, sick, progress }[tab](ctx);
  return `
  <div class="page">
    <h1 class="page-title">${esc(t("school"))}</h1>
    <div class="seg" role="tablist">${TABS.map(([k, ic, l]) => `<button role="tab" aria-selected="${tab === k}" class="${tab === k ? "on" : ""}" data-act="tab" data-k="${k}">${icon(ic, 18)}<span>${esc(t(l))}</span></button>`).join("")}</div>
    <section class="stack">${body}</section>
  </div>`;
}

// ---------- Unterricht: Material + was im Kurs dran war ----------
function lessons(ctx) {
  const { t, S } = ctx; const cid = curCourse(ctx); const c = S.courses.find((x) => x.id === cid);
  if (!c) return `<div class="empty">${icon("letter", 40)}<p>${esc(t("no_courses_mine"))}</p></div>`;
  return `
  <select id="sc-course" data-change="scCourse" aria-label="${esc(t("course"))}" class="w-auto">${ctx.visibleCourses().map((x) => `<option value="${esc(x.id)}" ${x.id === cid ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select>
  <h3>${icon("letter", 18)} ${esc(t("mt_tab"))}</h3>${matHtml(ctx, c, false)}
  <h3>${icon("book", 18)} ${esc(t("lg_tab"))}</h3>${logHtml(ctx, c, false)}`;
}

export const actions = {
  ...extrasActions,
  ...notesActions,
  async subToggle(ctx, el) {
    const id = el.dataset.id; ctx.S.ui.subOpen = ctx.S.ui.subOpen === id ? null : id; ctx.render();
    if (ctx.S.ui.subOpen) { const list = await ctx.load("subs_" + id, () => ctx.api.submissions(id)); ctx.ensureNames((list || []).map((x) => x.user_id)); }
  },
  async subFile(ctx, el) {
    const file = el.files?.[0]; if (!file) return; const id = el.dataset.id;
    ctx.S.ui.subBusy = id; ctx.render();
    try {
      const img = await compressImage(file, 1600, 0.75);
      await ctx.act(() => ctx.api.submitHomework(id, img), ctx.t("sub_sent"));
      const h = (ctx.S.data.homework || []).find((x) => x.id === id); if (h) { h.my_sub = { feedback: null }; h.done = true; }
    } catch (e) { /* Meldung kam schon */ }
    ctx.S.ui.subBusy = null; ctx.render();
  },
  async subFeedback(ctx, f) {
    const v = f.querySelector("input").value.trim();
    await ctx.act(() => ctx.api.feedbackSubmission(f.dataset.id, v || null), ctx.t("saved"));
    const x = (ctx.S.data["subs_" + f.dataset.hw] || []).find((y) => y.id === f.dataset.id); if (x) { x.feedback = v || null; x.checked_at = new Date().toISOString(); }
    ctx.render();
  },
  scCourse(ctx, el) { ctx.S.ui.ttCourse = el.value; loadMat(ctx, el.value); loadLog(ctx, el.value); ctx.render(); },
  ttScope(ctx, el) { ctx.S.ui.ttScope = el.dataset.k; ctx.render(); },
  tab(ctx, el) { ctx.S.ui.schoolTab = el.dataset.k; ctx.S.ui.ttEdit = false; enter(ctx); ctx.render(); },
  toggle(ctx, el) { ctx.S.ui[el.dataset.k] = !ctx.S.ui[el.dataset.k]; ctx.render(); },
  ttCourse(ctx, el) { ctx.S.ui.ttCourse = el.value; ctx.S.ui.ttEdit = false; enter(ctx); },
  ttEdit(ctx) { ctx.S.ui.ttEdit = !ctx.S.ui.ttEdit; ctx.render(); },
  async ttSave(ctx) {
    const c = ctx.S.ui.ttCourse; const slots = [];
    document.querySelectorAll("[data-cell]").forEach((i) => {
      const v = i.value.trim(); if (!v) return; const [d, p] = i.dataset.cell.split("-").map(Number);
      const [label, ...room] = v.split("·"); slots.push({ day: d, period: p, label: label.trim(), room: room.join("·").trim() || null });
    });
    await ctx.act(() => ctx.api.saveTimetable(c, slots), ctx.t("saved"));
    ctx.S.ui.ttEdit = false; enter(ctx);
  },
  async addHw(ctx, f) {
    const v = (id) => f.querySelector("#" + id).value.trim();
    await ctx.act(() => ctx.api.addHomework({ course_id: v("hw-course"), subject: v("hw-subject"), due: v("hw-due"), body: v("hw-body") }), ctx.t("added"));
    ctx.S.ui.hwCourse = null;
    f.querySelector("#hw-body").value = ""; f.querySelector("#hw-subject").value = ""; enter(ctx);
  },
  async delHw(ctx, el) { const k = "hw" + el.dataset.id; if (ctx.S.ui.armed !== k) { ctx.S.ui.armed = k; toast(ctx.t("tap_again_delete")); ctx.render(); return; } ctx.S.ui.armed = null; await ctx.act(() => ctx.api.deleteHomework(el.dataset.id), ctx.t("deleted")); enter(ctx); },
  async hwDone(ctx, el) {
    const h = ctx.S.data.homework.find((x) => x.id === el.dataset.id); h.done = el.checked; ctx.render();
    await ctx.act(() => ctx.api.setDone(h.id, h.done));
  },
  async addEvent(ctx, f) {
    const v = (id) => f.querySelector("#" + id).value.trim();
    await ctx.act(() => ctx.api.addEvent({ title: v("ev-title"), date: v("ev-date"), time: v("ev-time") || null, place: v("ev-place") || null, kind: v("ev-kind"), course_id: v("ev-course") || null }), ctx.t("added"));
    f.querySelector("#ev-title").value = ""; f.querySelector("#ev-place").value = ""; enter(ctx);
  },
  async delEvent(ctx, el) { const k = "ev" + el.dataset.id; if (ctx.S.ui.armed !== k) { ctx.S.ui.armed = k; toast(ctx.t("tap_again_delete")); ctx.render(); return; } ctx.S.ui.armed = null; await ctx.act(() => ctx.api.deleteEvent(el.dataset.id), ctx.t("deleted")); enter(ctx); },
  newLetter(ctx) { ctx.S.ui.composer = true; ctx.S.ui.ackDefault = true; ctx.S.ui.composeKind = "letter"; ctx.go("feed"); },
  async ackLetter(ctx, el) { await ctx.act(() => ctx.api.ack(el.dataset.id), ctx.t("confirmed")); enter(ctx); },
  async sendSick(ctx, f) {
    const v = (id) => f.querySelector("#" + id)?.value.trim() || "";
    if (v("sk-to") < v("sk-from")) { toast(ctx.t("err_dates"), "bad"); return; }
    await ctx.act(() => ctx.api.sendSick({ child_name: v("sk-child") || ctx.S.me.display_name, date_from: v("sk-from"), date_to: v("sk-to"), reason: v("sk-reason") || null }), ctx.t("sick_sent"));
    f.querySelector("#sk-reason").value = ""; enter(ctx);
  },
  async sickSeen(ctx, el) { await ctx.act(() => ctx.api.markSickSeen(el.dataset.id)); enter(ctx); },
};
