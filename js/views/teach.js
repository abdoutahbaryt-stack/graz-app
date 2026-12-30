// Lehrer-Bereich: eigene Kurse – Schüler:innen & Zugänge, Anwesenheit, Prüfungsergebnisse
import { esc, icon, avatar, toast, todayISO, fmtDate, loc, once } from "../ui.js";
import { parseDays } from "./school.js";
import { levelBadge } from "./placement-field.js";
import { loadNotes, notesTab, notesActions } from "./progress-notes.js";
import { loadDue, dueCard as examDueCard } from "./level-exam.js";
import { startOf } from "./school.js";
import { loadLog, loadMat, logHtml, matHtml, certificate, extrasActions } from "./course-extras.js";
import { loadBook, bookTab, bookTeacherActions } from "./workbook-teacher.js";

import { loadTeacher as opLoad, teacherCard as opCard, opinionActions } from "./opinions.js";
export function enter(ctx) {
  opLoad(ctx);
  ctx.load("teach", () => ctx.api.teacherOverview()).then(() => { if (ctx.S.route === "home") todaysCourses(ctx).forEach((c) => ctx.load(`att_${c.id}_${todayISO()}`, () => ctx.api.regAttendance(c.id, todayISO()))); else loadTab(ctx); });
  if (ctx.isStaff() && ctx.api.teacherDue) ctx.load("teachDue", () => ctx.api.teacherDue());
  if (ctx.isStaff() && ctx.api.studentStats) ctx.load("myStats", () => ctx.api.studentStats());
  if (ctx.isStaff() && ctx.api.examsDue) loadDue(ctx);
}
function loadTab(ctx) {
  const c = current(ctx); if (!c) return; const tab = ctx.S.ui.tcTab || "attendance";
  ctx.load("roster_" + c.id, () => ctx.api.roster(c.id));
  if (tab === "attendance") { loadNotes(ctx, c.id); const d = ctx.S.ui.attDay || todayISO(); ctx.load(`att_${c.id}_${d}`, () => ctx.api.regAttendance(c.id, d)); ctx.load(`blk_${c.id}_${d}`, () => ctx.api.lessonBlock(c.id, d).then((b) => b || false)); }
  if (tab === "results") ctx.load("results", () => ctx.api.results());
  if (tab === "notes") loadNotes(ctx, c.id);
  if (tab === "log") loadLog(ctx, c.id);
  if (tab === "mat") loadMat(ctx, c.id);
  if (tab === "book") loadBook(ctx, c);
  if (tab === "tests") { const ids = c.member_ids || []; ctx.load("tests_" + c.id, () => ctx.api.examResults(ids)); }
}

// ---------- Tests: Ergebnisse des Prüfungstrainings pro Kurs ----------
const courseLang = (c) => /german|deutsch|allemand/i.test(c.name + " " + (c.language || "")) ? "de" : /english|englisch|anglais/i.test(c.name + " " + (c.language || "")) ? "en" : /french|fran|französisch/i.test(c.name + " " + (c.language || "")) ? "fr" : null;
const LNAME = { de: "Deutsch", en: "English", fr: "Français" };
function testsTab(ctx, c, inCourse) {
  const { t, S } = ctx; const rows = S.data["tests_" + c.id];
  if (!rows) return `<div class="skeleton row-sk"></div>`;
  const cl = courseLang(c); const f = S.ui.tcTestLang ?? cl ?? "";
  const mine = rows.filter((r) => !f || r.lang === f);
  const per = inCourse.map((s) => {
    const a = mine.filter((r) => r.user_id === s.id);
    const place = a.find((r) => r.level === "placement");
    const best = {}; a.filter((r) => r.level !== "placement").forEach((r) => { const k = r.lang + " " + r.level; const p = Math.round(r.score / r.total * 100); if (!(k in best) || p > best[k]) best[k] = p; });
    return { s, a, place, best, last: a[0]?.created_at };
  }).sort((x, y) => (y.last || "").localeCompare(x.last || ""));
  const tested = per.filter((p) => p.a.length).length;
  const dist = {}; per.forEach((p) => { if (p.place?.rec_level) dist[p.place.rec_level] = (dist[p.place.rec_level] || 0) + 1; });
  const date = (ts) => new Date(ts).toLocaleDateString(undefined, { day: "2-digit", month: "2-digit" });
  return `
    <div class="chips">${[["", t("all")], ["de", "Deutsch"], ["en", "English"], ["fr", "Français"]].map(([k, l]) => `<button class="chip ${f === k ? "on" : ""}" data-act="tcTestLang" data-k="${k}">${esc(l)}</button>`).join("")}</div>
    <div class="tiles">
      <div class="tile">${icon("users", 20)}<b>${tested}/${inCourse.length}</b><small>${esc(t("ex_t_tested"))}</small></div>
      ${["A1", "A2", "B1", "B2"].map((l) => `<div class="tile ${dist[l] ? "green" : ""}"><b>${dist[l] || 0}</b><small>${esc(t("ex_t_rec", { l }))}</small></div>`).join("")}
    </div>
    ${!inCourse.length ? `<div class="empty"><p>${esc(t("ex_t_no_students"))}</p></div>` : `
    <div class="card pay-list">${per.map((p) => `
      <div class="pay-row">
        <div class="pr-main">${avatar(p.s.display_name, "student", 36)}
          <div class="pr-text"><b>${esc(p.s.display_name)}</b>
            <small class="muted">${p.a.length ? esc(t("ex_t_last", { d: date(p.last), n: p.a.length })) : esc(t("ex_t_none"))}</small></div>
          ${p.place ? `<span class="pill ${p.place.rec_level ? "navy" : "outline"}">${esc(t("ex_t_place"))}: ${esc(p.place.rec_level || "–")}${f ? "" : " · " + esc(LNAME[p.place.lang])}</span>` : ""}
        </div>
        ${Object.keys(p.best).length ? `<div class="row wrap ex-best">${Object.entries(p.best).sort().map(([k, v]) => `<span class="pill ${v >= 60 ? "green" : "gold"}">${esc(f ? k.split(" ")[1] : k.toUpperCase())} · ${v}%</span>`).join("")}</div>` : ""}
      </div>`).join("")}</div>`}
    <p class="muted small">${esc(t("ex_t_hint"))}</p>`;
}

function genPassword() {
  const a = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return [...crypto.getRandomValues(new Uint32Array(10))].map((x) => a[x % a.length]).join("");
}
function suggestUser(name) {
  return String(name || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.|\.$/g, "").slice(0, 24);
}
const shiftDay = (iso, n) => { const x = new Date(iso + "T12:00:00"); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
// Abdou / volle Freigabe: Ansicht einer bestimmten Lehrkraft
const canViewAs = (ctx) => ctx.S.me.role === "admin" && ctx.S.me.can_finance;
const shownCourses = (ctx) => { const all = (ctx.S.data.teach?.courses || []).filter((c) => c.active !== false); const as = canViewAs(ctx) ? ctx.S.ui.tcAs : null; return as ? all.filter((c) => c.teacher_name === as) : all; };
function viewAsBar(ctx) {
  const { t, S } = ctx; if (!canViewAs(ctx)) return ""; const names = [...new Set((S.data.teach?.courses || []).map((c) => c.teacher_name).filter(Boolean))].sort();
  return `<section class="card stack"><b>${icon("users", 16)} ${esc(t("tc_view_as"))}</b>
    <div class="chips">${[["", t("all")], ...names.map((n) => [n, n])].map(([k, l]) => `<button class="chip ${(S.ui.tcAs || "") === k ? "on" : ""}" data-act="tcAs" data-k="${esc(k)}">${esc(l)}</button>`).join("")}</div>
    ${S.ui.tcAs ? `<small class="muted">${esc(t("tc_view_hint", { n: S.ui.tcAs }))}</small>` : ""}</section>`;
}

function current(ctx) {
  const cs = shownCourses(ctx);
  if (!cs.some((c) => c.id === ctx.S.ui.tcCourse)) ctx.S.ui.tcCourse = cs[0]?.id || null;
  return cs.find((c) => c.id === ctx.S.ui.tcCourse) || null;
}
const ATT = [["present", "green", "check", "att_present"], ["late", "gold", "calendar", "att_late"], ["absent", "red", "close", "att_absent"], ["excused", "navy", "thermo", "att_excused"]];

function studentsTab(ctx, c, inCourse, data) {
  const { t, S } = ctx; const cred = S.ui.tcCred;
  const q = (S.ui.tcQ || "").toLowerCase();
  const addable = data.students.filter((s) => !c.member_ids.includes(s.id) && (!q || s.display_name.toLowerCase().includes(q) || s.username.includes(q)));
  return `
    <div class="quick">
      <button class="btn red" data-act="tcForm" data-k="new">${icon("plus", 18)} ${esc(t("new_student"))}</button>
      <button class="btn ghost" data-act="tcForm" data-k="add">${icon("users", 18)} ${esc(t("add_existing"))}</button>
      <button class="btn ghost" data-act="tcPost">${icon("image", 18)} ${esc(t("post_to_course"))}</button>
      <button class="btn ghost" data-act="tcHomework">${icon("book", 18)} ${esc(t("give_homework"))}</button>
      ${!c.days || parseDays(c.days).includes((new Date().getDay() + 6) % 7) ? `<button class="btn ghost danger" data-act="tcCancel">${icon("close", 18)} ${esc(S.ui.armed === "cancel" + c.id ? t("cancel_confirm") : t("cancel_class"))}</button>` : ""}
    </div>
    ${cred ? `<div class="card cred"><div class="row spread"><h3>${icon("key", 18)} ${esc(t("credentials_for"))} ${esc(cred.name)}</h3><button class="icon-btn" data-act="tcCloseCred" aria-label="${esc(t("cancel"))}">${icon("close")}</button></div>
      <div class="cred-box" dir="ltr"><div><small>${esc(t("username"))}</small><b class="select">${esc(cred.user)}</b></div><div><small>${esc(t("password"))}</small><b class="select">${esc(cred.pw)}</b></div></div>
      <p class="muted small">${esc(t("credentials_hint"))}</p><button class="btn" data-act="tcCopy">${esc(t("copy"))}</button></div>` : ""}
    ${S.ui.tcForm === "new" ? `
    <form class="card stack" data-form="tcCreate">
      <div class="row spread"><h3>${esc(t("new_student"))} · ${esc(c.name)}</h3><button type="button" class="icon-btn" data-act="tcForm" data-k="">${icon("close")}</button></div>
      <div class="grid3">
        <label for="tc-name">${esc(t("full_name"))}<input id="tc-name" data-p maxlength="80" required data-change="tcName"></label>
        <label for="tc-user">${esc(t("username"))}<input id="tc-user" data-p maxlength="32" pattern="[a-z0-9._\\-]{3,32}" autocapitalize="none" spellcheck="false" required dir="ltr"></label>
        <label for="tc-pass">${esc(t("start_password"))}<span class="row"><input id="tc-pass" data-p value="${esc(S.ui.genPw || "")}" minlength="8" required dir="ltr"><button type="button" class="btn ghost" data-act="tcGen" aria-label="${esc(t("new_password"))}">${icon("key", 16)}</button></span></label>
      </div>
      <p class="muted small">${esc(t("new_student_hint"))}</p>
      <button class="btn red big" type="submit">${esc(t("create_access"))}</button>
    </form>` : ""}
    ${S.ui.tcForm === "add" ? `
    <div class="card stack">
      <div class="row spread"><h3>${esc(t("add_existing"))}</h3><button type="button" class="icon-btn" data-act="tcForm" data-k="">${icon("close")}</button></div>
      <input id="tc-q" data-p data-input="tcQ" placeholder="${esc(t("search"))}" autocomplete="off">
      ${addable.length ? `<div class="conv-list">${addable.slice(0, 40).map((s) => `<div class="conv-row">${avatar(s.display_name, "student", 38)}<span class="grow"><b>${esc(s.display_name)}</b><small dir="ltr">@${esc(s.username)}</small></span><button class="btn" data-act="tcAdd" data-id="${esc(s.id)}">${icon("plus", 16)} ${esc(t("add"))}</button></div>`).join("")}</div>` : `<p class="muted">${esc(t("all_students_in"))}</p>`}
    </div>` : ""}
    ${inCourse.length ? `<div class="list">${inCourse.map((s) => `
      <div class="item student-row ${s.active ? "" : "locked"}">
        ${avatar(s.display_name, "student", 42)}
        <div class="grow">
          <div class="row wrap"><b>${esc(s.display_name)}</b>${s.must_change_password ? `<span class="pill outline">${esc(t("first_login_pending"))}</span>` : `<span class="pill green">${icon("check", 12)} ${esc(t("active_account"))}</span>`}${s.photo_consent ? "" : `<span class="pill red" title="${esc(t("no_photo_hint"))}">${icon("image", 12)} ${esc(t("no_photo"))}</span>`}${s.active ? "" : `<span class="pill red">${esc(t("locked"))}</span>`}</div>
          <small class="muted" dir="ltr">@${esc(s.username)}</small>
          ${S.ui.tcReset === s.id ? `<div class="row wrap reset-row"><input id="tc-newpw" data-p value="${esc(S.ui.genPw || "")}" dir="ltr" class="w-auto" aria-label="${esc(t("new_password"))}"><button class="btn ghost" data-act="tcGen" aria-label="${esc(t("new_password"))}">${icon("key", 16)}</button><button class="btn gold" data-act="tcResetGo" data-id="${esc(s.id)}">${esc(t("reset_password"))}</button><button class="link-btn muted" data-act="tcReset" data-id="">${esc(t("cancel"))}</button></div>` : ""}
        </div>
        <button class="icon-btn subtle" data-act="tcCert" data-id="${esc(s.id)}" title="${esc(t("cert_btn"))}" aria-label="${esc(t("cert_btn"))}">${icon("star", 20)}</button>
        <button class="icon-btn subtle" data-act="tcReset" data-id="${esc(s.id)}" title="${esc(t("reset_password"))}" aria-label="${esc(t("reset_password"))}">${icon("key", 20)}</button>
        <button class="icon-btn subtle" data-act="tcRemove" data-id="${esc(s.id)}" title="${esc(t("remove_from_course"))}" aria-label="${esc(t("remove_from_course"))}">${icon(S.ui.armed === "r" + s.id ? "check" : "close", 20)}</button>
      </div>`).join("")}</div>` : `<div class="empty">${icon("users", 40)}<p>${esc(t("no_students_course"))}</p></div>`}`;
}

// Erinnerung: jeden Unterrichtstag eine:n Schüler:in eine Rückmeldung geben (Wochen-Notiz), der Reihe nach –
// zuerst wer noch nie oder am längsten keine Notiz bekommen hat. Nur eine Erinnerung, keine Pflicht.
function fbToday(ctx, c, roster) {
  const { t, S } = ctx; const notes = S.data["pn_" + c.id]; if (!notes || !roster.length) return "";
  const last = (sid) => notes.filter((n) => n.student_id === sid && n.kind === "week").map((n) => n.day).sort().pop() || "";
  const wk = (() => { const x = new Date(); x.setHours(12); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return todayISO(x); })();
  const pick = roster.slice().sort((a, b) => last(a.id).localeCompare(last(b.id)) || String(a.name).localeCompare(String(b.name)))[0];
  const l = last(pick.id);
  if (l >= wk) return `<div class="card row wrap fb-today done">✅ ${esc(t("fbt_all_done"))}</div>`;
  return `<div class="card stack fb-today"><b>📝 ${esc(t("fbt_title"))}</b>
    <div class="row wrap spread"><span><b>${esc(pick.name)}</b><br><small class="muted">${esc(l ? t("fbt_last", { d: l.split("-").reverse().join(".") }) : t("fbt_never"))}</small></span>
    <button class="btn sm" data-act="lvNote" data-id="${esc(pick.id)}">✍️ ${esc(t("fbt_write"))}</button></div>
    <small class="muted">${esc(t("fbt_hint"))}</small></div>`;
}
function attendanceTab(ctx, c) {
  const { t, S } = ctx; const d = S.ui.attDay || todayISO(); const roster = S.data["roster_" + c.id]; const marks = S.data[`att_${c.id}_${d}`];
  if (!roster || !marks) return `<div class="skeleton row-sk"></div><div class="skeleton row-sk"></div>`;
  const blk = S.data[`blk_${c.id}_${d}`]; const fin = !!S.me.can_finance; const armed = S.ui.armed === "blk" + c.id + d;
  const blkCard = blk ? `<div class="card stack blk-card"><b>${icon("lock", 16)} ${esc(t("blk_banner"))}</b>${blk.note ? `<small class="muted">${esc(blk.note)}</small>` : ""}<small class="muted">${esc(t("blk_hint"))}</small>${fin ? `<div class="row"><button class="btn ghost sm" data-act="blkSet" data-k="0">${icon("check", 15)} ${esc(t("blk_off"))}</button></div>` : ""}</div>`
    : fin ? (armed ? `<form class="card stack" data-form="blkSave"><b>${icon("lock", 16)} ${esc(t("blk_q", { n: c.teacher_name || "", d: d.split("-").reverse().join(".") }))}</b><input id="blk-why" data-p maxlength="300" placeholder="${esc(t("blk_why"))}"><div class="row"><button class="btn red sm" type="submit">${icon("lock", 15)} ${esc(t("blk_btn"))}</button><button class="btn ghost sm" type="button" data-act="blkArm">${esc(t("cancel"))}</button></div></form>`
      : `<button class="link-btn" data-act="blkArm">${icon("lock", 14)} ${esc(t("blk_btn"))}</button>`) : "";
  if (blk) return `<div class="row wrap spread"><label class="inline" for="att-day">${icon("calendar", 18)} <input id="att-day" type="date" value="${esc(d)}" max="${todayISO()}" ${fin ? "" : `min="${shiftDay(todayISO(), -7)}"`} data-change="attDay" class="w-auto"></label></div>${blkCard}`;
  const cur = (id) => marks.find((a) => a.student_id === id)?.status || null;
  const counts = Object.fromEntries(ATT.map(([k]) => [k, roster.filter((s) => cur(s.id) === k).length]));
  const open = roster.filter((s) => !cur(s.id)).length; const unpaid = roster.filter((s) => s.unpaid).length;
  const min = S.me.can_finance ? "" : `min="${shiftDay(todayISO(), -7)}"`;
  return `
    ${d === todayISO() ? fbToday(ctx, c, roster) : ""}
    <div class="row wrap spread">
      <label class="inline" for="att-day">${icon("calendar", 18)} <input id="att-day" type="date" value="${esc(d)}" max="${todayISO()}" ${min} data-change="attDay" class="w-auto"></label>
      ${open ? `<button class="btn ghost" data-act="attAll">${icon("check", 16)} ${esc(t("att_rest_present", { n: open }))}</button>` : ""}
    </div>
    ${blkCard}
    <div class="row wrap">${ATT.map(([k, col, , l]) => `<span class="pill ${col}">${counts[k]} ${esc(t(l))}</span>`).join("")}${unpaid ? `<span class="pill red solid">${unpaid} ${esc(t("att_unpaid"))}</span>` : ""}</div>
    ${roster.length ? `<div class="list">${roster.map((s) => `
      <div class="item att-row">
        ${avatar(s.name, "student", 38)}<span class="grow"><b>${esc(s.name)}</b> ${levelBadge(s)}${s.unpaid ? `<br><small class="att-unpaid">${icon("bell", 11)} ${esc(t("att_unpaid"))}</small>` : ""}</span>
        <div class="att-btns" role="group" aria-label="${esc(s.name)}">${ATT.map(([k, col, ic, l]) => `<button class="att-btn ${col} ${cur(s.id) === k ? "on" : ""}" data-act="attSet" data-id="${esc(s.id)}" data-k="${k}" title="${esc(t(l))}" aria-label="${esc(t(l))}" aria-pressed="${cur(s.id) === k}">${icon(ic, 18)}</button>`).join("")}</div>
      </div>`).join("")}</div>
      <small class="muted">${esc(t("att_autosave"))}</small>` : `<div class="empty"><p>${esc(t("no_students_course"))}</p></div>`}`;
}

// Reiter "Niveau": Ergebnis des Einstufungstests pro Schüler:in (Niveau, Datum, Fähigkeiten)
function levelsTab(ctx, c) {
  const { t, S } = ctx; const roster = S.data["roster_" + c.id];
  if (!roster) return `<div class="skeleton row-sk"></div>`;
  const done = roster.filter((s) => s.level); const open = roster.filter((s) => !s.level);
  const SK = { g: "lvl_sk_g", v: "lvl_sk_v", r: "lvl_sk_r", l: "lvl_sk_l" };
  const bars = (sk) => sk ? `<div class="lv-skills">${Object.entries(sk).map(([k, v]) => `<span><small>${esc(t(SK[k] || k))}</small><span class="ly-bar"><i class="${v >= 75 ? "green" : v >= 50 ? "gold" : "red"}" style="width:${v}%"></i></span><b>${v}%</b></span>`).join("")}</div>` : "";
  return `<div class="tiles"><div class="tile green">${icon("trophy", 20)}<b>${done.length} / ${roster.length}</b><small>${esc(t("lv_done"))}</small></div></div>
    <div class="list">${done.map((s) => `<div class="item lv-row"><div class="row spread"><b>${esc(s.name)}</b><span class="row"><span class="lvl-badge">${esc(s.level)}</span><button class="btn ghost sm" data-act="lvNote" data-id="${esc(s.id)}">${icon("edit", 14)} ${esc(t("lv_note"))}</button></span></div>
      <small class="muted">${esc(t(s.level_source === "oral" ? "lv_oral" : "lv_test"))}${s.level_at ? " · " + esc(String(s.level_at).split("-").reverse().join(".")) : ""}</small>${bars(s.test_skills)}</div>`).join("")}</div>
    ${open.length ? `<p class="desk-warn">${icon("bell", 15)} ${esc(t("lv_open", { n: open.length }))}: ${open.map((s) => esc(s.name)).join(", ")}</p>` : ""}`;
}

// Meine Schüler:innen: nur Zahlen, kein Geld. Wer aufgehört hat, steht mit Grund da.
function studentsCard(ctx) {
  const { t, S } = ctx; const as = S.ui.tcAs && canViewAs(ctx) ? S.ui.tcAs : null;
  const st = as ? S.data["myStats_" + as] : S.data.myStats; if (!st) return "";
  const lost = st.stopped.length; const base = st.active + lost; const keep = base ? Math.round((st.active / base) * 100) : 100;
  return `<section class="card stack">
    <h3>${icon("users", 18)} ${esc(t("ms_title"))}</h3>
    <div class="tiles">
      <div class="tile ${lost ? "red" : "green"}">${icon("users", 20)}<b>${st.active}${lost ? ` <small class="ms-down">↓${lost}</small>` : ""}</b><small>${esc(t("ms_active"))}</small></div>
      <div class="tile ${keep >= 90 ? "green" : keep >= 80 ? "gold" : "red"}">${icon("check", 20)}<b>${keep}%</b><small>${esc(t("ms_keep"))}</small></div>
      <div class="tile green">${icon("star", 20)}<b>${st.long3}</b><small>${esc(t("ms_long3"))}</small></div>
      <div class="tile green">${icon("trophy", 20)}<b>${st.passed}</b><small>${esc(t("ms_passed"))}</small></div>
    </div>
    ${lost ? `<div class="stack"><b class="small">${icon("bell", 14)} ${esc(t("ms_lost_h", { n: lost }))}</b>
      ${st.stopped.map((x) => `<div class="row spread ms-lost"><span><b>${esc(x.name)}</b> <small class="muted">${esc(x.course)}</small></span><span class="pill outline">${esc(t("stop_r_" + (x.reason || "other")))}</span></div>`).join("")}</div>` : ""}
    <small class="muted">${esc(t("ms_rule"))}</small>
  </section>`;
}


// Heute: welche Gruppen dieser Lehrkraft haben heute Unterricht?
function todayCard(ctx, courses) {
  const { t, S } = ctx; const idx = (new Date().getDay() + 6) % 7;
  const list = courses.filter((c) => parseDays(c.days).includes(idx)).sort((a, b) => startOf(a.time_range).localeCompare(startOf(b.time_range)));
  return `<section class="card stack">
    <h3>${icon("calendar", 18)} ${esc(t("tc_today"))}</h3>
    ${list.length ? `<div class="pay-list">${list.map((c) => `<button class="book-row" data-act="tcToday" data-id="${esc(c.id)}"><span class="grow"><b>${esc(c.name)}</b><small class="muted"><span dir="ltr">${esc(c.time_range || "")}</span>${c.room ? " · " + esc(c.room) : ""}</small></span><span class="btn sm ${S.ui.tcCourse === c.id && (S.ui.tcTab || "attendance") === "attendance" ? "" : "ghost"}">${icon("check", 14)} ${esc(t("attendance"))}</span></button>`).join("")}</div>` : `<p class="muted">${esc(t("tc_no_today"))}</p>`}
  </section>`;
}

function resultsTab(ctx, c, inCourse) {
  const { t, S, name } = ctx; const all = S.data.results;
  const ids = new Set(inCourse.map((s) => s.id));
  const list = (all || []).filter((r) => r.course_id === c.id || (!r.course_id && ids.has(r.student_id)));
  const nm = (id) => inCourse.find((s) => s.id === id)?.display_name || name(id);
  return `
    <form class="card stack" data-form="resAdd">
      <h3>${icon("star", 18)} ${esc(t("res_new"))}</h3>
      <div class="grid3">
        <label for="rs-student">${esc(t("role_student"))}<select id="rs-student" data-p required>${inCourse.map((s) => `<option value="${esc(s.id)}">${esc(s.display_name)}</option>`).join("")}</select></label>
        <label for="rs-title">${esc(t("res_title"))}<input id="rs-title" data-p maxlength="80" placeholder="${esc(t("res_title_ph"))}" required></label>
        <label for="rs-day">${esc(t("date"))}<input id="rs-day" type="date" data-p value="${todayISO()}"></label>
        <label for="rs-score">${esc(t("res_score"))}<input id="rs-score" data-p maxlength="20" placeholder="18/20"></label>
        <label for="rs-level">${esc(t("level"))}<input id="rs-level" data-p maxlength="20" placeholder="A1"></label>
        <label for="rs-passed">${esc(t("res_passed"))}<select id="rs-passed" data-p><option value="">–</option><option value="yes">${esc(t("yes"))}</option><option value="no">${esc(t("no"))}</option></select></label>
      </div>
      <label for="rs-note">${esc(t("res_note"))}<input id="rs-note" data-p maxlength="200"></label>
      <button class="btn red" type="submit">${esc(t("save"))}</button>
    </form>
    ${!all ? `<div class="skeleton row-sk"></div>` : list.length ? `<div class="list">${list.map((r) => `
      <div class="item">
        <span class="letter-ic ${r.passed === false ? "red" : ""}">${icon(r.passed === false ? "close" : "star", 22)}</span>
        <div class="grow"><div class="row wrap"><b>${esc(nm(r.student_id))}</b>${r.level ? `<span class="pill gold">${esc(r.level)}</span>` : ""}${r.passed === true ? `<span class="pill green">${esc(t("res_passed_yes"))}</span>` : r.passed === false ? `<span class="pill red">${esc(t("res_passed_no"))}</span>` : ""}</div>
          <p>${esc(r.title)}${r.score ? ` · <b>${esc(r.score)}</b>` : ""} · <span class="muted">${esc(fmtDate(r.day))}</span></p>${r.note ? `<small class="muted">${esc(r.note)}</small>` : ""}</div>
        <button class="icon-btn subtle" data-act="resDel" data-id="${esc(r.id)}" aria-label="${esc(t("delete"))}">${icon(S.ui.armed === "res" + r.id ? "check" : "trash", 18)}</button>
      </div>`).join("")}</div>` : `<div class="empty"><p>${esc(t("res_none"))}</p></div>`}`;
}

// Wer in meinen Kursen müsste gerade zahlen? (nur Namen + Zahltag, keine Beträge)
function dueCard(ctx) {
  const { t, S } = ctx; const list = S.data.teachDue;
  if (!list || !list.length) return "";
  const open = S.ui.dueOpen;
  return `
  <section class="card due-card">
    <button class="row spread due-head" data-act="dueToggle" aria-expanded="${!!open}">
      <span class="row">${icon("bell", 20)}<b>${esc(t("due_teacher_title", { n: list.length }))}</b></span>${icon("back", 16, open ? "rot90" : "rotm90")}
    </button>
    ${open ? `<p class="muted small">${esc(t("due_teacher_hint"))}</p>
    <div class="due-list">${list.map((s) => `<div class="row spread"><span class="row">${avatar(s.name, "student", 30)}<span><b>${esc(s.name)}</b><br><small class="muted">${esc(s.course_name)}</small></span></span><span class="pill ${s.days_over > 5 ? "red" : "gold"}">${esc(s.days_over > 0 ? t("due_since", { n: s.days_over }) : t("pay_today"))}</span></div>`).join("")}</div>` : ""}
  </section>`;
}

// Aufgaben von heute: abhaken geht von selbst, wenn es erledigt ist
const tdy = () => todayISO();
function todaysCourses(ctx) { const idx = (new Date().getDay() + 6) % 7; return shownCourses(ctx).filter((c) => parseDays(c.days).includes(idx)); }
function testBanner(ctx) {
  const { t, S } = ctx; const all = S.data.examsDue; if (!all) return "";
  const place = all.filter((s) => s.kind === "place").length, exam = all.length - place;
  if (!all.length) return `<div class="tk-alert g">🟢 ${esc(t("tk_all_tests"))}</div>`;
  return `<a class="tk-alert o" href="#students">🟠 ${esc(t("tk_tests_open", { a: place, b: exam }))} ›</a>`;
}
function tasksCard(ctx) {
  const { t, S } = ctx; const cs = todaysCourses(ctx); const d = tdy();
  const marked = cs.filter((c) => (S.data[`att_${c.id}_${d}`] || []).length).length;
  const absent = cs.reduce((a, c) => a + (S.data[`att_${c.id}_${d}`] || []).filter((x) => x.status === "absent").length, 0);
  const due = S.data.examsDue || []; const place = due.filter((s) => s.kind === "place").length, exam = due.length - place;
  const op = S.data.opMine;
  const it = (done, label, sub, href) => `<a class="tk-item ${done ? "done" : ""}" href="${href}"><span class="tk-box">${icon("check", 15)}</span><span class="grow"><b>${esc(label)}</b>${sub ? `<small class="muted">${esc(sub)}</small>` : ""}</span>${done ? "" : "›"}</a>`;
  const daily = cs.length ? [
    it(marked === cs.length, t("tk_att"), t("tk_att_sub", { a: marked, b: cs.length }), "#teach"),
    it(false, t("tk_fb"), t("tk_fb_sub"), "#teach"),
    it(!place, t("tk_tests"), place ? t("tk_tests_sub", { n: place }) : t("tk_none"), "#students"),
    it(marked === cs.length && !absent, t("tk_absent"), absent ? t("tk_absent_sub", { n: absent }) : t("tk_none"), "#teach"),
  ] : [`<p class="muted small">${esc(t("tk_no_class"))}</p>`];
  const done = cs.length ? [marked === cs.length, !place].filter(Boolean).length : 0;
  return `<section class="card stack tk">
    <div class="row spread"><h3>${esc(t("tk_daily"))}</h3>${cs.length ? `<span class="pill ${done === 2 ? "green" : "gold"}">${done} / 4</span>` : ""}</div>${daily.join("")}
    <h3>${esc(t("tk_weekly"))}</h3>${it(false, t("tk_champ"), t("tk_soon"), "#home")}${it(false, t("tk_hw"), "", "#school")}
    <h3>${esc(t("tk_monthly"))}</h3>${it(!exam, t("tk_exams"), exam ? t("tk_tests_sub", { n: exam }) : t("tk_none"), "#students")}${op ? it(!!op.done, t("tk_op"), "", "#home") : ""}
  </section>`;
}

export function html(ctx) {
  const { t, S } = ctx; const data = S.data.teach;
  const head = `<div><h1 class="page-title">${icon("users", 26)} ${esc(t("teach_area"))}</h1><p class="muted small">${esc(t("teach_hint"))}</p></div>`;
  if (!data) return `<div class="page">${head}<div class="skeleton row-sk"></div><div class="skeleton row-sk"></div></div>`;
  if (!data.courses.length) return `<div class="page">${head}<div class="empty">${icon("school", 40)}<p>${esc(t("teach_no_courses"))}</p></div></div>`;
  const c = current(ctx);
  if (!c) return `<div class="page">${head}${viewAsBar(ctx)}<div class="empty">${icon("school", 40)}<p>${esc(t("teach_no_courses"))}</p></div></div>`;
  const byId = Object.fromEntries(data.students.map((s) => [s.id, s]));
  const inCourse = c.member_ids.map((id) => byId[id]).filter(Boolean);
  const tab = S.ui.tcTab || "attendance";
  // Drei Seiten (Abdou, 02.12.): #home = Aufgaben von heute, #students = Meine Schüler, #teach = Meine Gruppen
  const ph = (k, ic) => `<h1 class="page-title">${icon(ic, 26)} ${esc(t(k))}</h1>`;
  if (S.route === "home") return `<div class="page teach">${ph("tk_title", "check")}${testBanner(ctx)}${tasksCard(ctx)}${todayCard(ctx, shownCourses(ctx))}</div>`;
  if (S.route === "students") return `<div class="page teach">${ph("tk_students", "users")}${viewAsBar(ctx)}${testBanner(ctx)}${studentsCard(ctx)}${examDueCard(ctx, "teacher")}${dueCard(ctx)}</div>`;
  return `
  <div class="page teach">
    ${ph("tk_groups", "school")}
    ${viewAsBar(ctx)}
    <div class="seg">${shownCourses(ctx).map((x) => `<button class="${x.id === c.id ? "on" : ""}" data-act="tcCourse" data-id="${esc(x.id)}">${icon("school", 16)}<span>${esc(x.name)}</span><i class="count">${x.member_ids.filter((id) => byId[id]).length}</i></button>`).join("")}</div>
    <section class="card course-head">
      <div class="row wrap">${c.language ? `<span class="pill navy">${esc(c.language)}</span>` : ""}${c.level ? `<span class="pill gold">${esc(c.level)}</span>` : ""}${c.schedule ? `<span class="pill outline">${icon("calendar", 13)} ${esc(c.schedule)}</span>` : ""}</div>
      <h2>${esc(c.name)}</h2>
      <p class="muted">${esc(t("tc_counts", { a: S.data["roster_" + c.id]?.length ?? "…", b: inCourse.length }))}</p>
    </section>
    <div class="seg sub-seg">${[["attendance", "check", "attendance"], ["levels", "trophy", "lv_tab"], ["notes", "star", "pn_tab"], ["book", "book", "wb_t_tab"], ["students", "users", "role_student_pl"], ["results", "star", "results"], ["tests", "chart", "ex_t_tab"], ["log", "book", "lg_tab"], ["mat", "letter", "mt_tab"]].map(([k, ic, l]) => `<button class="${tab === k ? "on" : ""}" data-act="tcTab" data-k="${k}">${icon(ic, 16)}<span>${esc(t(l))}</span></button>`).join("")}</div>
    <section class="stack">${tab === "attendance" ? attendanceTab(ctx, c) : tab === "levels" ? levelsTab(ctx, c) : tab === "notes" ? notesTab(ctx, c) : tab === "book" ? bookTab(ctx, c) : tab === "results" ? resultsTab(ctx, c, inCourse) : tab === "tests" ? testsTab(ctx, c, inCourse) : tab === "log" ? logHtml(ctx, c, true) : tab === "mat" ? matHtml(ctx, c, true) : studentsTab(ctx, c, inCourse, data)}</section>
  </div>`;
}

const arm = (ctx, key, msg) => { if (ctx.S.ui.armed === key) { ctx.S.ui.armed = null; return true; } ctx.S.ui.armed = key; toast(ctx.t(msg)); setTimeout(() => { if (ctx.S.ui.armed === key) { ctx.S.ui.armed = null; ctx.render(); } }, 3500); ctx.render(); return false; };

export const actions = {
  ...opinionActions,
  async tcCancel(ctx) {
    const c = current(ctx); if (!c) return;
    if (!arm(ctx, "cancel" + c.id, "cancel_tap_again")) { ctx.render(); return; }
    const d = new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
    await ctx.act(() => ctx.api.createPost({ kind: "cancel", course_id: c.id, title: ctx.t("cancel_post_title"), body: ctx.t("cancel_post_body", { c: c.name, d }) }), ctx.t("cancel_sent"));
    ctx.render();
  },
  ...extrasActions,
  ...notesActions,
  ...bookTeacherActions,
  // Aus dem Reiter "Niveau" direkt die Wochen-Notiz für diese Person schreiben
  lvNote(ctx, el) { Object.assign(ctx.S.ui, { tcTab: "notes", pnOpen: { id: el.dataset.id, kind: "week" } }); loadTab(ctx); ctx.render(); setTimeout(() => document.querySelector(".pn-row.on")?.scrollIntoView({ block: "center" }), 150); },
  tcCert(ctx, el) { const c = current(ctx); const s = ctx.S.data.teach.students.find((x) => x.id === el.dataset.id); if (c && s) certificate(ctx, s, c); },
  tcTestLang(ctx, el) { ctx.S.ui.tcTestLang = el.dataset.k; ctx.render(); },
  dueToggle(ctx) { ctx.S.ui.dueOpen = !ctx.S.ui.dueOpen; ctx.render(); },
  tcCourse(ctx, el) { document.querySelectorAll(".teach form").forEach((f) => f.remove()); Object.assign(ctx.S.ui, { tcCourse: el.dataset.id, tcForm: null, tcReset: null, tcCred: null }); loadTab(ctx); ctx.render(); },
  tcTab(ctx, el) { ctx.S.ui.tcTab = el.dataset.k; loadTab(ctx); ctx.render(); },
  tcForm(ctx, el) { const k = el.dataset.k || null; Object.assign(ctx.S.ui, { tcForm: ctx.S.ui.tcForm === k ? null : k, tcReset: null, tcCred: null }); if (k === "new") ctx.S.ui.genPw = genPassword(); ctx.render(); },
  tcName(ctx, el) { const u = document.getElementById("tc-user"); if (u && !u.value) u.value = suggestUser(el.value); },
  tcGen(ctx) { ctx.S.ui.genPw = genPassword(); const i = document.getElementById("tc-pass") || document.getElementById("tc-newpw"); if (i) i.value = ctx.S.ui.genPw; },
  tcQ(ctx, el) { ctx.S.ui.tcQ = el.value; ctx.render(); },
  async tcCreate(ctx, f) {
    const v = (id) => f.querySelector("#" + id).value.trim();
    const p = { display_name: v("tc-name"), username: v("tc-user").toLowerCase(), password: v("tc-pass"), course_id: ctx.S.ui.tcCourse };
    await ctx.act(() => ctx.api.teacherCreateStudent(p), ctx.t("student_created"));
    ["tc-name", "tc-user", "tc-pass"].forEach((id) => (f.querySelector("#" + id).value = ""));
    Object.assign(ctx.S.ui, { tcForm: null, genPw: "", tcCred: { name: p.display_name, user: p.username, pw: p.password } });
    enter(ctx);
  },
  async tcAdd(ctx, el) { await ctx.act(() => ctx.api.teacherAddStudent(ctx.S.ui.tcCourse, el.dataset.id), ctx.t("added_to_course")); enter(ctx); },
  async tcRemove(ctx, el) {
    if (!arm(ctx, "r" + el.dataset.id, "tap_again_remove")) return;
    await ctx.act(() => ctx.api.teacherRemoveStudent(ctx.S.ui.tcCourse, el.dataset.id), ctx.t("removed_from_course")); enter(ctx);
  },
  tcReset(ctx, el) { document.getElementById("tc-newpw")?.remove(); ctx.S.ui.tcReset = ctx.S.ui.tcReset === el.dataset.id ? null : el.dataset.id || null; ctx.S.ui.genPw = genPassword(); ctx.render(); },
  async tcResetGo(ctx, el) {
    const pw = document.getElementById("tc-newpw").value.trim(); if (pw.length < 8) { toast(ctx.t("err_weak_password"), "bad"); return; }
    const s = ctx.S.data.teach.students.find((x) => x.id === el.dataset.id);
    await ctx.act(() => ctx.api.teacherResetPassword(s.id, pw), ctx.t("password_reset_done"));
    Object.assign(ctx.S.ui, { tcReset: null, tcCred: { name: s.display_name, user: s.username, pw } }); enter(ctx);
  },
  tcCloseCred(ctx) { ctx.S.ui.tcCred = null; ctx.render(); },
  async tcCopy(ctx) {
    const c = ctx.S.ui.tcCred; const text = `${ctx.CONFIG.SCHOOL_NAME}\n${ctx.t("username")}: ${c.user}\n${ctx.t("password")}: ${c.pw}\n${location.origin}${location.pathname}`;
    try { await navigator.clipboard.writeText(text); toast(ctx.t("copied"), "ok"); } catch (e) { toast(ctx.t("copy_failed")); }
  },
  tcPost(ctx) { const c = ctx.S.ui.tcCourse; ctx.S.ui.composer = true; ctx.S.ui.composeCourse = c; ctx.go("feed"); },
  tcHomework(ctx) { const c = ctx.S.ui.tcCourse; ctx.S.ui.schoolTab = "homework"; ctx.S.ui.hwForm = true; ctx.S.ui.hwCourse = c; ctx.go("school"); },

  // Anwesenheit
  blkArm(ctx) { const c = current(ctx); const d = ctx.S.ui.attDay || todayISO(); const k = "blk" + c.id + d; ctx.S.ui.armed = ctx.S.ui.armed === k ? null : k; ctx.render(); },
  blkSave: once(async (ctx, f) => {
    const c = current(ctx); const d = ctx.S.ui.attDay || todayISO(); const why = f.querySelector("#blk-why").value.trim();
    await ctx.act(() => ctx.api.setLessonBlock(c.id, d, true, why), ctx.t("blk_done"));
    ctx.S.ui.armed = null; ctx.S.data[`blk_${c.id}_${d}`] = { note: why || null }; ctx.S.data[`att_${c.id}_${d}`] = []; ctx.S.data.absent = null; ctx.render();
  }),
  async blkSet(ctx) {
    const c = current(ctx); const d = ctx.S.ui.attDay || todayISO();
    await ctx.act(() => ctx.api.setLessonBlock(c.id, d, false), ctx.t("blk_removed"));
    ctx.S.data[`blk_${c.id}_${d}`] = false; ctx.S.data.absent = null; ctx.render();
  },
  attDay(ctx, el) { ctx.S.ui.attDay = el.value || todayISO(); loadTab(ctx); ctx.render(); },
  async attSet(ctx, el) {
    const c = current(ctx); const d = ctx.S.ui.attDay || todayISO(); const k = `att_${c.id}_${d}`; const list = ctx.S.data[k]; const id = el.dataset.id;
    const old = list.find((a) => a.student_id === id); const before = old?.status;
    if (old) old.status = el.dataset.k; else list.push({ student_id: id, status: el.dataset.k }); ctx.render();
    try { await ctx.act(() => ctx.api.setRegAttendance(c.id, d, [{ student_id: id, status: el.dataset.k }])); }
    catch (e) { if (old) old.status = before; else ctx.S.data[k] = list.filter((a) => a.student_id !== id); ctx.render(); }
  },
  async attAll(ctx) {
    const c = current(ctx); const d = ctx.S.ui.attDay || todayISO(); const k = `att_${c.id}_${d}`; const list = ctx.S.data[k];
    const rows = ctx.S.data["roster_" + c.id].filter((s) => !list.some((a) => a.student_id === s.id)).map((s) => ({ student_id: s.id, status: "present" })); if (!rows.length) return;
    await ctx.act(() => ctx.api.setRegAttendance(c.id, d, rows), ctx.t("saved")); ctx.S.data[k] = list.concat(rows); ctx.render();
  },
  tcAs(ctx, el) {
    document.querySelectorAll(".teach form").forEach((f) => f.remove());
    const k = el.dataset.k || null; ctx.S.ui.tcAs = k; ctx.S.ui.tcCourse = null;
    if (k) ctx.load("myStats_" + k, () => ctx.api.studentStats(k));
    loadTab(ctx); ctx.render();
  },
  tcToday(ctx, el) { Object.assign(ctx.S.ui, { tcCourse: el.dataset.id, tcTab: "attendance", attDay: todayISO() }); if (ctx.S.route !== "teach") { ctx.go("teach"); return; } loadTab(ctx); ctx.render(); setTimeout(() => document.querySelector(".sub-seg")?.scrollIntoView({ behavior: "smooth", block: "start" }), 120); },

  // Ergebnisse
  async resAdd(ctx, f) {
    const v = (id) => f.querySelector("#" + id).value.trim(); const pv = v("rs-passed");
    await ctx.act(() => ctx.api.addResult({ student_id: v("rs-student"), course_id: ctx.S.ui.tcCourse, title: v("rs-title"), day: v("rs-day") || todayISO(), score: v("rs-score") || null, level: v("rs-level") || null, passed: pv === "yes" ? true : pv === "no" ? false : null, note: v("rs-note") || null }), ctx.t("saved"));
    ["rs-title", "rs-score", "rs-note"].forEach((id) => (f.querySelector("#" + id).value = "")); loadTab(ctx);
  },
  async resDel(ctx, el) { if (!arm(ctx, "res" + el.dataset.id, "tap_again_delete")) return; await ctx.act(() => ctx.api.deleteResult(el.dataset.id), ctx.t("deleted")); loadTab(ctx); },
};
