// Admin-Bereich: Übersicht, Benutzer anlegen (Benutzername + Passwort), Kurse verwalten
import { esc, icon, avatar, rolePill, fmtDate, toast, dayNames } from "../ui.js";
import { tIn } from "../i18n.js";
import { parseDays } from "./school.js";

const DAYS_EN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const timesOf = (tr) => (String(tr || "").match(/\d{1,2}[:.h]\d{2}/g) || []).map((x) => x.replace(/[.h]/, ":").padStart(5, "0"));

const ROLES = ["student", "parent", "teacher", "reception", "admin"];
export function enter(ctx) {
  const tab = ctx.S.ui.adminTab || "overview";
  if (tab === "overview") ctx.load("stats", () => ctx.api.stats());
  if (tab === "users" || tab === "courses") ctx.load("users", () => ctx.api.adminUsers());
}
function genPassword() {
  const a = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const r = crypto.getRandomValues(new Uint32Array(10)); return [...r].map((x) => a[x % a.length]).join("");
}
function suggestUser(name) {
  return String(name || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.|\.$/g, "").slice(0, 24);
}

function overview(ctx) {
  const { t, S } = ctx; const s = S.data.stats;
  if (!s) return `<div class="skeleton row-sk"></div>`;
  const days = s.xp_days || []; const max = Math.max(10, ...days.map((d) => d.xp));
  const W = 320, H = 140, bw = W / Math.max(days.length, 1);
  return `
  <div class="tiles">
    ${[["users", t("role_teacher_pl"), s.teachers, "navy"], ["users", t("app_parents"), s.parents, "gold"], ["users", t("app_students"), s.students, "green"], ["school", t("courses"), s.courses, "red"], ["image", t("posts"), s.posts, "navy"], ["chat", t("messages_week"), s.messages_week, "red"]].map(([ic, l, v, c]) => `<div class="tile ${c}">${icon(ic, 20)}<b>${v ?? 0}</b><small>${esc(l)}</small></div>`).join("")}
  </div>
  <div class="card">
    <div class="row spread"><h3>${esc(t("learning_week"))}</h3><span class="pill green">${s.learners_week || 0} ${esc(t("active_learners"))} · ${s.xp_week || 0} XP</span></div>
    <svg class="chart" viewBox="0 0 ${W} ${H + 24}" role="img" aria-label="${esc(t("learning_week"))}">
      ${[0.5, 1].map((f) => `<line x1="0" x2="${W}" y1="${H - H * f}" y2="${H - H * f}" class="grid"/>`).join("")}
      ${days.map((d, i) => { const h = Math.round((d.xp / max) * (H - 10)); return `<rect x="${i * bw + bw * 0.2}" y="${H - h}" width="${bw * 0.6}" height="${Math.max(h, 2)}" rx="6" class="bar ${i === days.length - 1 ? "now" : ""}"/><text x="${i * bw + bw / 2}" y="${H + 16}" text-anchor="middle" class="lbl">${esc(fmtDate(d.day, { weekday: "short" }))}</text>${d.xp ? `<text x="${i * bw + bw / 2}" y="${H - h - 5}" text-anchor="middle" class="val">${d.xp}</text>` : ""}`; }).join("")}
    </svg>
  </div>
  <div class="card"><h3>${icon("shield", 18)} ${esc(t("admin_tips_title"))}</h3><ul class="tips"><li>${esc(t("admin_tip1"))}</li><li>${esc(t("admin_tip2"))}</li><li>${esc(t("admin_tip3"))}</li></ul></div>`;
}

function userForm(ctx, u) {
  const { t, S } = ctx; const isNew = !u; const users = S.data.users || [];
  const role = S.ui.formRole || u?.role || "student";
  const students = users.filter((x) => x.role === "student");
  const id = (k) => `${isNew ? "nu" : "eu"}-${k}`;
  return `
  <form class="card stack" data-form="${isNew ? "createUser" : "updateUser"}" data-id="${esc(u?.id || "")}">
    <div class="row spread"><h3>${esc(isNew ? t("new_user") : t("edit_user"))}</h3><button type="button" class="icon-btn" data-act="closeForm">${icon("close")}</button></div>
    <div class="grid2">
      <label for="${id("name")}">${esc(t("full_name"))}<input id="${id("name")}" data-p value="${esc(u?.display_name || "")}" maxlength="80" required ${isNew ? 'data-change="nameTyped"' : ""}></label>
      ${isNew ? `<label for="nu-user">${esc(t("username"))}<input id="nu-user" data-p maxlength="32" pattern="[a-z0-9._\\-]{3,32}" autocapitalize="none" spellcheck="false" required dir="ltr"></label>` : `<label>${esc(t("username"))}<input value="${esc(u.username)}" disabled dir="ltr"></label>`}
      <label for="${id("role")}">${esc(t("role"))}<select id="${id("role")}" data-p data-change="formRole">${ROLES.map((r) => `<option value="${r}" ${r === role ? "selected" : ""}>${esc(t("role_" + r))}</option>`).join("")}</select></label>
      ${isNew ? `<label for="nu-pass">${esc(t("start_password"))}<span class="row"><input id="nu-pass" data-p value="${esc(S.ui.genPw || "")}" minlength="8" required dir="ltr"><button type="button" class="btn ghost" data-act="genPw">${icon("key", 16)}</button></span></label>`
        : `<label class="inline" for="eu-active"><input type="checkbox" id="eu-active" data-p ${u.active ? "checked" : ""}> ${esc(t("account_active"))}</label>`}
    </div>
    ${!["parent", "reception"].includes(role) ? `<fieldset><legend>${esc(t("courses"))}</legend><div class="checks">${S.courses.map((c) => `<label class="inline" for="${id("c-" + c.id)}"><input type="checkbox" id="${id("c-" + c.id)}" data-p data-course="${esc(c.id)}" ${u?.course_ids?.includes(c.id) ? "checked" : ""}> ${esc(c.name)}</label>`).join("") || `<span class="muted">${esc(t("no_courses"))}</span>`}</div></fieldset>` : ""}
    ${role === "parent" ? `<fieldset><legend>${esc(t("children"))}</legend><div class="checks">${students.map((s) => `<label class="inline" for="${id("k-" + s.id)}"><input type="checkbox" id="${id("k-" + s.id)}" data-p data-child="${esc(s.id)}" ${u?.child_ids?.includes(s.id) ? "checked" : ""}> ${esc(s.display_name)}</label>`).join("") || `<span class="muted">${esc(t("no_students"))}</span>`}</div><small class="muted">${esc(t("children_hint"))}</small></fieldset>` : ""}
    <button class="btn red big" type="submit">${esc(isNew ? t("create_user") : t("save"))}</button>
    ${!isNew ? `
      <div class="danger-zone">
        <div class="row wrap"><input id="eu-newpw" data-p value="${esc(S.ui.genPw || "")}" placeholder="${esc(t("new_password"))}" dir="ltr" class="w-auto"><button type="button" class="btn ghost" data-act="genPw">${icon("key", 16)}</button><button type="button" class="btn gold" data-act="resetPw" data-id="${esc(u.id)}">${esc(t("reset_password"))}</button></div>
        ${u.id !== S.me.id ? `<button type="button" class="btn ghost" data-act="inviteOne" data-id="${esc(u.id)}">${icon("send", 16)} ${esc(t("invite_one"))}</button>` : ""}
        ${u.id !== S.me.id ? `<button type="button" class="btn ghost danger" data-act="delUser" data-id="${esc(u.id)}">${icon("trash", 16)} ${esc(S.ui.armed === "u" + u.id ? t("tap_again_delete") : t("delete_user"))}</button>` : ""}
      </div>` : ""}
  </form>`;
}

// Einladungslinks (nach "Lehrkräfte anlegen" oder "Einladungslink" bei einer Person)
const inviteUrl = (token) => `${location.origin}${location.pathname}#invite=${token}`;
function invitePanel(ctx) {
  const { t, S } = ctx; const list = S.ui.invites; if (!list) return "";
  return `
  <div class="card stack invite-panel">
    <div class="row spread"><h3>${icon("send", 18)} ${esc(t("invite_links"))}</h3><button class="icon-btn" data-act="closeInvites" aria-label="${esc(t("cancel"))}">${icon("close")}</button></div>
    <p class="muted small">${esc(t("invite_links_hint"))}</p>
    ${list.map((x, i) => x.error ? `<div class="row spread"><b>${esc(x.name)}</b><span class="pill red">${esc(x.error)}</span></div>` : `
      <div class="invite-row">
        <div class="row">${avatar(x.name, "teacher", 36)}<div><b>${esc(x.name)}</b><br><small class="muted" dir="ltr">@${esc(x.username)}${x.courses != null ? ` · ${esc(t("invite_courses", { n: x.courses }))}` : ""}${x.created ? ` · <span class="ok">${esc(t("invite_new"))}</span>` : ""}</small></div></div>
        <div class="row wrap"><button class="btn green-btn sm" data-act="inviteWa" data-i="${i}">${icon("chat", 16)} WhatsApp</button><button class="btn ghost sm" data-act="inviteCopy" data-i="${i}">${icon("letter", 16)} ${esc(t("copy"))}</button></div>
      </div>`).join("")}
  </div>`;
}

function users(ctx) {
  const { t, S, courseName } = ctx; const list = S.data.users;
  const q = (S.ui.userQ || "").toLowerCase(); const rf = S.ui.roleFilter || "";
  const shown = (list || []).filter((u) => (!rf || u.role === rf) && (!q || u.display_name.toLowerCase().includes(q) || u.username.includes(q)));
  const cred = S.ui.cred;
  return `
  ${cred ? `<div class="card cred"><div class="row spread"><h3>${icon("key", 18)} ${esc(t("credentials_for"))} ${esc(cred.name)}</h3><button class="icon-btn" data-act="closeCred">${icon("close")}</button></div>
    <div class="cred-box" dir="ltr"><div><small>${esc(t("username"))}</small><b class="select">${esc(cred.user)}</b></div><div><small>${esc(t("password"))}</small><b class="select">${esc(cred.pw)}</b></div></div>
    <p class="muted small">${esc(t("credentials_hint"))}</p><button class="btn" data-act="copyCred">${esc(t("copy"))}</button></div>` : ""}
  ${invitePanel(ctx)}
  ${S.ui.userForm === "new" ? userForm(ctx, null) : S.ui.userForm ? userForm(ctx, (list || []).find((u) => u.id === S.ui.userForm)) : `<button class="new-post-bar" data-act="newUser">${icon("plus", 20)} ${esc(t("new_user"))}</button>
  <button class="btn ghost import-teachers" data-act="importTeachers">${icon("users", 18)} ${esc(t("invite_import"))}</button>`}
  <div class="row wrap">
    <input id="user-q" data-p data-input="userQ" placeholder="${esc(t("search"))}" class="w-auto grow" autocomplete="off">
    <div class="chips">${["", ...ROLES].map((r) => `<button class="chip ${rf === r ? "on" : ""}" data-act="roleFilter" data-r="${r}">${esc(r ? t("role_" + r + "_pl") : t("all"))}</button>`).join("")}</div>
  </div>
  ${!list ? `<div class="skeleton row-sk"></div>` : shown.length ? `<div class="list">${shown.map((u) => `
    <button class="item user-row ${u.active ? "" : "locked"}" data-act="editUser" data-id="${esc(u.id)}">
      ${avatar(u.display_name, u.role, 40)}
      <span class="grow"><span class="row wrap"><b>${esc(u.display_name)}</b>${rolePill(u.role)}${u.active ? "" : `<span class="pill red">${esc(t("locked"))}</span>`}${u.must_change_password ? `<span class="pill outline">${esc(t("first_login_pending"))}</span>` : ""}</span>
      <small class="muted" dir="auto">@${esc(u.username)}${u.course_ids?.length ? " · " + u.course_ids.map(courseName).map(esc).join(", ") : ""}${u.child_ids?.length ? " · " + esc(t("children")) + ": " + u.child_ids.map((c) => esc(list.find((x) => x.id === c)?.display_name || "")).join(", ") : ""}</small></span>
      ${icon("edit", 18)}
    </button>`).join("")}</div>` : `<div class="empty"><p>${esc(t("no_users"))}</p></div>`}`;
}

function courses(ctx) {
  const { t, S } = ctx; const users = S.data.users || [];
  const editing = S.ui.courseEdit;
  const form = (c) => `
    <form class="card stack" data-form="saveCourse" data-id="${esc(c?.id || "")}">
      <div class="row spread"><h3>${esc(c ? t("edit_course") : t("new_course"))}</h3><button type="button" class="icon-btn" data-act="closeCourse">${icon("close")}</button></div>
      <div class="grid2">
        <label for="co-name">${esc(t("course_name"))}<input id="co-name" data-p value="${esc(c?.name || "")}" maxlength="80" required></label>
        <label for="co-lang">${esc(t("language"))}${langSelect(c?.language)}</label>
        <label for="co-level">${esc(t("level"))}<input id="co-level" data-p value="${esc(c?.level || "")}" maxlength="20" placeholder="A1"></label>
        <label for="co-teacher">${esc(t("co_teacher"))}<input id="co-teacher" data-p list="co-teachers" value="${esc(c?.teacher_name || "")}" maxlength="60"></label>
      </div>
      <datalist id="co-teachers">${[...new Set(S.courses.map((x) => x.teacher_name).filter(Boolean))].map((n) => `<option value="${esc(n)}"></option>`).join("")}</datalist>
      <fieldset><legend>${esc(t("co_days"))}</legend><div class="checks">${dayNames().slice(0, 6).map((n, i) => `<label class="inline" for="co-d${i}"><input id="co-d${i}" data-p type="checkbox" ${parseDays(c?.days).includes(i) ? "checked" : ""}> ${esc(n)}</label>`).join("")}</div></fieldset>
      <div class="grid2">
        <label for="co-from">${esc(t("co_from"))}<input id="co-from" data-p type="time" value="${esc(timesOf(c?.time_range)[0] || "")}"></label>
        <label for="co-to">${esc(t("co_to"))}<input id="co-to" data-p type="time" value="${esc(timesOf(c?.time_range)[1] || "")}"></label>
        <label for="co-room">${esc(t("co_room"))}<input id="co-room" data-p value="${esc(c?.room || "")}" maxlength="40" placeholder="Salle 1"></label>
        <label for="co-price">${esc(t("pay_fee"))} (DH)<input id="co-price" data-p type="number" min="0" step="10" value="${esc(c?.price ?? "")}" dir="ltr"></label>
      </div>
      <label class="inline" for="co-active"><input id="co-active" data-p type="checkbox" ${c?.active === false ? "" : "checked"}> ${esc(t("co_active"))}</label>
      <p class="muted small">${esc(t("co_member_hint"))}</p>
      <div class="row"><button class="btn red" type="submit">${esc(t("save"))}</button>
      ${c ? `<button type="button" class="btn ghost danger" data-act="delCourse" data-id="${esc(c.id)}">${icon("trash", 16)} ${esc(S.ui.armed === "c" + c.id ? t("tap_again_delete") : t("delete"))}</button>` : ""}</div>
    </form>`;
  return `
  ${editing === "new" ? form(null) : editing ? form(S.courses.find((c) => c.id === editing)) : `<button class="new-post-bar" data-act="newCourse">${icon("plus", 20)} ${esc(t("new_course"))}</button>`}
  ${S.courses.length ? `<div class="course-grid">${S.courses.map((c) => {
    const m = users.filter((u) => u.course_ids?.includes(c.id));
    return `<button class="course-card" data-act="editCourse" data-id="${esc(c.id)}">
      <span class="row wrap">${c.language ? `<span class="pill navy">${esc(c.language)}</span>` : ""}${c.level ? `<span class="pill gold">${esc(c.level)}</span>` : ""}</span>
      <b>${esc(c.name)}</b>${c.active === false ? `<span class="pill red">${esc(t("co_inactive"))}</span>` : ""}${c.schedule || c.time_range ? `<small class="muted">${icon("calendar", 14)} ${esc([c.teacher_name, c.schedule || c.time_range, c.room].filter(Boolean).join(" · "))}</small>` : ""}
      <small class="muted">${m.filter((u) => u.role === "student").length} ${esc(t("role_student_pl"))} · ${m.filter((u) => ["teacher", "admin"].includes(u.role)).length} ${esc(t("role_teacher_pl"))}</small>
    </button>`; }).join("")}</div>` : `<div class="empty">${icon("school", 40)}<p>${esc(t("no_courses"))}</p></div>`}`;
}

// Sprache einer Gruppe: aus einer Liste wählen (Abdou, 12.12.), damit der richtige Test kommt. Alte Werte bleiben wählbar.
const LANGS = [["Deutsch", "🇩🇪", /deut|germ|alle/i], ["English", "🇬🇧", /engl|angl/i], ["Français", "🇫🇷", /fran|fren/i], ["Español", "🇪🇸", /espa|span/i]];
function langSelect(cur) {
  const hit = LANGS.find(([, , re]) => re.test(cur || ""));
  const extra = cur && !hit ? `<option value="${esc(cur)}" selected>${esc(cur)}</option>` : "";
  return `<select id="co-lang" data-p><option value="">—</option>${LANGS.map(([v, f]) => `<option value="${v}" ${hit && hit[0] === v ? "selected" : ""}>${f} ${v}</option>`).join("")}${extra}</select>`;
}

export function html(ctx) {
  const { t, S } = ctx; const tab = S.ui.adminTab || "overview";
  return `
  <div class="page admin">
    <h1 class="page-title">${icon("shield", 26)} ${esc(t("admin_area"))}</h1>
    ${ctx.api.viewAsList?.().length ? `<section class="card va-card"><b>👁 ${esc(t("va_title"))}</b><small class="muted">${esc(t("va_hint"))}</small>
      <div class="row wrap">${ctx.api.viewAsList().map((x) => `<button class="btn ghost sm" data-act="viewAs" data-id="${esc(x.id)}">${esc(x.name)}</button>`).join("")}</div>
      <button class="link-btn" data-act="resetDemo">🔄 ${esc(t("demo_reset"))}</button></section>` : ""}
    <div class="seg">${[["overview", "chart", "overview"], ["users", "users", "users"], ["courses", "school", "courses"]].map(([k, ic, l]) => `<button class="${tab === k ? "on" : ""}" data-act="adminTab" data-k="${k}">${icon(ic, 18)}<span>${esc(t(l))}</span></button>`).join("")}</div>
    <section class="stack">${{ overview, users, courses }[tab](ctx)}</section>
  </div>`;
}

const collect = (f, attr) => [...f.querySelectorAll(`[data-${attr}]`)].filter((i) => i.checked).map((i) => i.dataset[attr]);
const arm = (ctx, key) => { if (ctx.S.ui.armed === key) { ctx.S.ui.armed = null; return true; } ctx.S.ui.armed = key; toast(ctx.t("tap_again_delete")); setTimeout(() => { if (ctx.S.ui.armed === key) { ctx.S.ui.armed = null; ctx.render(); } }, 3500); ctx.render(); return false; };

export const actions = {
  resetDemo(ctx) { if (!confirm(ctx.t("demo_reset") + "?")) return; ctx.api.resetDemo?.(); location.reload(); },
  adminTab(ctx, el) { ctx.S.ui.adminTab = el.dataset.k; ctx.S.ui.userForm = null; ctx.S.ui.courseEdit = null; enter(ctx); ctx.render(); },
  newUser(ctx) { ctx.S.ui.userForm = "new"; ctx.S.ui.formRole = "student"; ctx.S.ui.genPw = genPassword(); ctx.S.ui.cred = null; ctx.render(); },
  editUser(ctx, el) { document.querySelector("form[data-form=updateUser]")?.remove(); ctx.S.ui.userForm = el.dataset.id; ctx.S.ui.formRole = null; ctx.S.ui.genPw = ""; ctx.render(); window.scrollTo({ top: 0, behavior: "smooth" }); },
  closeForm(ctx) { ctx.S.ui.userForm = null; ctx.S.ui.formRole = null; ctx.render(); },
  formRole(ctx, el) { ctx.S.ui.formRole = el.value; ctx.render(); },
  nameTyped(ctx, el) { const u = document.getElementById("nu-user"); if (u && !u.value) { u.value = suggestUser(el.value); } },
  genPw(ctx) { ctx.S.ui.genPw = genPassword(); const a = document.getElementById("nu-pass") || document.getElementById("eu-newpw"); if (a) a.value = ctx.S.ui.genPw; },
  userQ(ctx, el) { ctx.S.ui.userQ = el.value; ctx.render(); },
  roleFilter(ctx, el) { ctx.S.ui.roleFilter = el.dataset.r; ctx.render(); },
  async createUser(ctx, f) {
    const v = (id) => f.querySelector("#" + id).value.trim();
    const role = v("nu-role"); const u = { display_name: v("nu-name"), username: v("nu-user").toLowerCase(), password: v("nu-pass"), role, course_ids: ["parent", "reception"].includes(role) ? [] : collect(f, "course"), child_ids: role === "parent" ? collect(f, "child") : [] };
    await ctx.act(() => ctx.api.adminCreate(u), ctx.t("user_created"));
    ctx.S.ui.cred = { name: u.display_name, user: u.username, pw: u.password };
    ctx.S.ui.userForm = null; ctx.S.ui.genPw = "";
    ["nu-name", "nu-user", "nu-pass"].forEach((id) => { const el = f.querySelector("#" + id); if (el) el.value = ""; });
    enter(ctx);
  },
  async updateUser(ctx, f) {
    const v = (id) => f.querySelector("#" + id).value.trim(); const role = v("eu-role");
    await ctx.act(() => ctx.api.adminUpdate({ id: f.dataset.id, display_name: v("eu-name"), role, active: f.querySelector("#eu-active").checked, course_ids: ["parent", "reception"].includes(role) ? [] : collect(f, "course"), child_ids: role === "parent" ? collect(f, "child") : [] }), ctx.t("saved"));
    ctx.S.ui.userForm = null; enter(ctx);
  },
  async resetPw(ctx, el) {
    const pw = document.getElementById("eu-newpw").value.trim(); if (pw.length < 8) { toast(ctx.t("err_weak_password"), "bad"); return; }
    const u = ctx.S.data.users.find((x) => x.id === el.dataset.id);
    await ctx.act(() => ctx.api.adminReset(el.dataset.id, pw), ctx.t("password_reset_done"));
    ctx.S.ui.cred = { name: u.display_name, user: u.username, pw }; ctx.S.ui.userForm = null; enter(ctx);
  },
  async delUser(ctx, el) {
    if (!arm(ctx, "u" + el.dataset.id)) return;
    await ctx.act(() => ctx.api.adminDelete(el.dataset.id), ctx.t("deleted")); ctx.S.ui.userForm = null; enter(ctx);
  },
  closeCred(ctx) { ctx.S.ui.cred = null; ctx.render(); },
  async importTeachers(ctx, el) {
    el.disabled = true;
    try { ctx.S.ui.invites = await ctx.act(() => ctx.api.adminImportTeachers(), ctx.t("saved")); enter(ctx); } catch (e) { /* Meldung kam schon */ }
    el.disabled = false; ctx.render(); window.scrollTo({ top: 0, behavior: "smooth" });
  },
  async inviteOne(ctx, el) {
    const u = ctx.S.data.users.find((x) => x.id === el.dataset.id);
    const token = await ctx.act(() => ctx.api.adminInvite(u.id));
    ctx.S.ui.invites = [{ id: u.id, name: u.display_name, username: u.username, token }]; ctx.S.ui.userForm = null; ctx.render(); window.scrollTo({ top: 0, behavior: "smooth" });
  },
  closeInvites(ctx) { ctx.S.ui.invites = null; ctx.render(); },
  inviteWa(ctx, el) {
    const x = ctx.S.ui.invites[Number(el.dataset.i)];
    const text = tIn("ar", "invite_msg", { n: x.name.split(" ")[0], u: x.username, link: inviteUrl(x.token) });
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  },
  async inviteCopy(ctx, el) {
    const x = ctx.S.ui.invites[Number(el.dataset.i)];
    const text = tIn("ar", "invite_msg", { n: x.name.split(" ")[0], u: x.username, link: inviteUrl(x.token) });
    try { await navigator.clipboard.writeText(text); toast(ctx.t("copied"), "ok"); } catch (e) { toast(ctx.t("copy_failed")); }
  },
  async copyCred(ctx) {
    const c = ctx.S.ui.cred; const text = `${ctx.CONFIG.SCHOOL_NAME}\n${ctx.t("username")}: ${c.user}\n${ctx.t("password")}: ${c.pw}\n${location.origin}${location.pathname}`;
    try { await navigator.clipboard.writeText(text); toast(ctx.t("copied"), "ok"); } catch (e) { toast(ctx.t("copy_failed")); }
  },
  newCourse(ctx) { ctx.S.ui.courseEdit = "new"; ctx.render(); },
  editCourse(ctx, el) { document.querySelector("form[data-form=saveCourse]")?.remove(); ctx.S.ui.courseEdit = el.dataset.id; ctx.render(); window.scrollTo({ top: 0, behavior: "smooth" }); },
  closeCourse(ctx) { ctx.S.ui.courseEdit = null; ctx.render(); },
  async saveCourse(ctx, f) {
    const v = (id) => f.querySelector("#" + id).value.trim();
    const days = DAYS_EN.filter((_, i) => f.querySelector("#co-d" + i).checked).join("-") || null;
    const from = v("co-from"), to = v("co-to"); const time_range = from && to ? `${from} - ${to}` : null;
    if (from && to && to <= from) { toast(ctx.t("co_time_bad"), "bad"); return; }
    const c = { name: v("co-name"), language: v("co-lang") || null, level: v("co-level") || null, teacher_name: v("co-teacher") || null, days, time_range,
      schedule: [days, time_range].filter(Boolean).join(" ") || null, room: v("co-room") || null, price: v("co-price") === "" ? null : Number(v("co-price")), active: f.querySelector("#co-active").checked,
};
    if (f.dataset.id) c.id = f.dataset.id;
    await ctx.act(() => ctx.api.saveCourse(c), ctx.t("saved")); ctx.S.ui.courseEdit = null; await ctx.reloadCourses();
  },
  async delCourse(ctx, el) {
    if (!arm(ctx, "c" + el.dataset.id)) return;
    await ctx.act(() => ctx.api.deleteCourse(el.dataset.id), ctx.t("deleted")); ctx.S.ui.courseEdit = null; await ctx.reloadCourses();
  },
};
