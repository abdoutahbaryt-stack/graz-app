// Zahlungen – direkt in der App. Nur für Personen mit Zahlungs-Freigabe (Besitzer entscheidet).
// Reiter "Kurse": pro Kurs alle Schüler (aktiv/inaktiv), wann bezahlt, nächster Zahltag.
// Reiter "Fällig": alle, die überfällig sind oder in den nächsten 7 Tagen zahlen müssen.
// Reiter "Abrechnung": wie die Monatsblätter im Google Sheet – Einnahmen, Lehrer-Anteile, Kosten, Gewinn, Verlauf.
import { esc, icon, avatar, todayISO, loc, toast, once, nameHit } from "../ui.js";
import { lang } from "../i18n.js";
import { ownerTab as opOwnerTab, loadResults as opLoadResults } from "./opinions.js";
import { levelFields, readLevel, missingNote } from "./placement-field.js";
import { loyaltyTab, loadLoyalty, loyaltyActions } from "./loyalty.js";
import { SIMPLE_FROM, FLAT, PCT, isFlatCourse, partOf } from "../pay-simple.js";
import { isKid, payMsg } from "./student-msg.js";
import { daysLabel } from "./school.js";
import { makeAudit, auditSeen, markAuditSeen } from "../audit.js";
import { leadsTab, cashTab, statsTab, loadLeads, loadCash, loadStats, officeActions, famPanel, famActions, absentTab, loadAbsent } from "./office.js";

export function enter(ctx) {
  ctx.load("pay", () => ctx.api.payOverview()).then((d) => { if (d) { ctx.S.payBadge = overdueOf(d).length; ctx.render(); } });
  if (ctx.S.ui.payTab === "report" && ctx.S.me.can_finance) ctx.load("payReport", () => ctx.api.payReport());
  if (ctx.S.ui.payTab === "log" && ctx.S.me.can_finance) loadLog(ctx);
  if (ctx.S.ui.payTab === "leads") loadLeads(ctx);
  if (ctx.S.ui.payTab === "cash") loadCash(ctx);
  if (ctx.S.ui.payTab === "absent") loadAbsent(ctx);
  if (ctx.S.ui.payTab === "stats" && ctx.S.me.can_finance) loadStats(ctx);
  if (ctx.S.ui.payTab === "loyal" && ctx.S.me.can_finance) loadLoyalty(ctx);
  if (!ctx.S.data.leads) loadLeads(ctx);
  if (ctx.S.me.is_owner) ctx.load("payAccess", () => ctx.api.financeAccess());
}

export const daysUntil = (iso) => days(iso);
const days = (iso) => Math.round((new Date(iso + "T12:00:00") - new Date(todayISO() + "T12:00:00")) / 864e5);
export const dmy = (iso) => iso ? iso.slice(8, 10) + "." + iso.slice(5, 7) + "." + iso.slice(0, 4) : "";
export const money = (v) => (Number(v) || 0).toLocaleString(loc(), { maximumFractionDigits: 0 });
export const feeOf = (s, d) => Number(s.monthly_fee) || Number(d.courses.find((c) => c.id === s.course_id)?.price) || 0;
const dueAmount = (s, d) => { const f = feeOf(s, d); return Math.max(f - Number(s.part_paid || 0), 0) || f; };
export const clearPayAtt = (S) => Object.keys(S.data).filter((k) => k.startsWith("payAtt_")).forEach((k) => { delete S.data[k]; delete S.ui[k]; });
const graceOf = (d) => Number(d?.grace ?? 5);
const thisMonth = () => todayISO().slice(0, 7);
const shiftMonth = (m, n) => { const d = new Date(m + "-15T12:00:00"); d.setMonth(d.getMonth() + n); return d.toISOString().slice(0, 7); };
const monthLabel = (m) => new Date(m + "-15T12:00:00").toLocaleDateString(loc(), { month: "long", year: "numeric" });
const waLang = () => { try { return localStorage.getItem("glc-wa") || "ar"; } catch (e) { return "ar"; } };
export function intlPhone(p) {
  let d = String(p || "").replace(/\D/g, ""); if (!d) return "";
  if (d.startsWith("00")) d = d.slice(2);
  if (d.length === 10 && d.startsWith("0")) d = "212" + d.slice(1);
  else if (d.length === 9 && /^[5-7]/.test(d)) d = "212" + d;
  return d;
}
const WA = {
  ar: (s, a) => `السلام عليكم، تذكير من مركز غراتس للغات بالداخلة: موعد أداء واجب الشهر الخاص بـ ${s.name} هو ${dmy(s.next_payday)}. المبلغ: ${a} درهم. شكرا لكم!`,
  fr: (s, a) => `Bonjour, petit rappel du Graz Language Center Dakhla : le paiement mensuel de ${s.name} est prévu le ${dmy(s.next_payday)}. Montant : ${a} DH. Merci !`,
  de: (s, a) => `Guten Tag, eine Erinnerung vom Graz Language Center Dakhla: Die Monatsgebühr für ${s.name} ist am ${dmy(s.next_payday)} fällig. Betrag: ${a} DH. Vielen Dank!`,
  en: (s, a) => `Hello, a reminder from Graz Language Center Dakhla: the monthly fee for ${s.name} is due on ${dmy(s.next_payday)}. Amount: ${a} DH. Thank you!`,
};

// ======================= Status eines Schülers =======================
export function statusOf(s, d, t) {
  if (!s.active) return { k: "inactive", c: "outline", l: t("pay_inactive") };
  if (!s.next_payday) return { k: "none", c: "outline", l: t("pay_no_payday") };
  const n = days(s.next_payday); const g = graceOf(d);
  if (n < -g) return { k: "over", c: "red", l: t("pay_days_over", { n: -n }), risk: n < -30 };
  if (n < 0) return { k: "grace", c: "gold", l: t("pay_grace", { n: -n }) };
  if (n <= 7) return { k: "soon", c: "gold", l: n === 0 ? t("pay_today") : t("pay_due_on", { d: dmy(s.next_payday).slice(0, 5) }) };
  return { k: "paid", c: "green", l: t("pay_paid_until", { d: dmy(s.next_payday).slice(0, 5) }) };
}
const dueList = (d) => d.students.filter((s) => s.active && (!s.next_payday || days(s.next_payday) <= 7)).sort((a, b) => (a.next_payday || "").localeCompare(b.next_payday || ""));
const overdueOf = (d) => d.students.filter((s) => s.active && (!s.next_payday || days(s.next_payday) < -graceOf(d)));

// Eine Schüler-Zeile (in Kurs-Ansicht und in "Fällig")
function row(ctx, s, d, showCourse) {
  const { t, S } = ctx; const st = statusOf(s, d, t); const fee = dueAmount(s, d);
  const armed = S.ui.payArmed === s.id; const phone = intlPhone(s.phone);
  const course = d.courses.find((c) => c.id === s.course_id)?.name || t("pay_r_no_group");
  return `
  <div class="pay-row st-${st.k}">
    <div class="pr-main">
      ${avatar(s.name, "student", 38)}
      <div class="pr-text">
        <b>${esc(s.name)}</b>
        <small class="muted">${showCourse ? esc(course) + " · " : ""}${fee ? money(fee) + " DH" : ""}${s.last_payment ? ` · ${esc(t("pay_paid_on", { d: dmy(s.last_payment) }))}` : ""}</small>
        ${s.notes ? `<small class="desk-note">${icon("edit", 12)} ${esc(s.notes)}</small>` : ""}
        ${Number(s.part_paid) > 0 ? `<small class="desk-part">${esc(t("desk_part_info", { a: money(s.part_paid), r: money(fee) }))}</small>` : ""}
        ${s.whatsapp_note ? `<small class="muted">${icon("chat", 12)} ${esc(s.whatsapp_note)}</small>` : ""}
      </div>
      <span class="row pr-pills">${S.me.can_finance && s.active ? `<span class="pill ${Number(s.share) >= 50 ? "green" : Number(s.share) >= 45 ? "gold" : "outline"}" title="${esc(t("ex3_share_hint"))}">${Number(s.share) || 40}%</span>` : ""}${st.risk ? `<span class="pill red solid" title="${esc(t("risk_hint"))}">${icon("bell", 11)} ${esc(t("risk"))}</span>` : ""}<span class="pill ${st.c}">${esc(st.l)}</span></span>
    </div>
    <div class="pr-btns">
      ${s.active ? `<button class="btn ${armed ? "red" : "green-btn"} sm" data-act="payPaid" data-id="${esc(s.id)}">${icon("check", 16)} ${esc(armed ? t("pay_confirm", { a: money(fee) }) : t("pay_mark_paid"))}</button>` : ""}
      ${phone && s.active && fee > 0 ? `<button class="btn ghost sm" data-act="payWa" data-id="${esc(s.id)}" aria-label="WhatsApp">${icon("chat", 16)}<span class="hide-xs"> WhatsApp</span></button><a class="btn ghost sm" href="tel:+${esc(phone)}" aria-label="${esc(t("pay_call"))}">${icon("phone", 16)}</a>` : ""}
      ${s.last_payment ? `<button class="btn ghost sm" data-act="payReceipt" data-id="${esc(s.id)}" aria-label="${esc(t("rc_btn"))}">${icon("letter", 16)}<span class="hide-xs"> ${esc(t("rc_btn"))}</span></button>` : ""}
      <button class="btn ghost sm" data-act="payEdit" data-id="${esc(s.id)}">${icon("edit", 16)} ${esc(t("ed_btn"))}</button>
      <button class="btn ghost sm" data-act="payActive" data-id="${esc(s.id)}">${esc(s.active ? t("pay_set_inactive") : t("pay_set_active"))}</button>
    </div>
    ${S.ui.payMove === s.id ? moveForm(ctx, s, d) : ""}
    ${S.ui.payEdit === s.id ? editForm(ctx, s, d) : ""}
    ${S.ui.payStop === s.id ? stopForm(ctx, s) : ""}
    ${!s.active && s.stop_reason ? `<small class="muted">${icon("bell", 12)} ${esc(t("stop_r_" + s.stop_reason))}${s.stop_note ? " · " + esc(s.stop_note) : ""}</small>` : ""}
  </div>`;
}

// Inaktiv setzen: immer mit Grund. Die Lehrkraft sieht den Grund (außer "mit der Lehrkraft unzufrieden" – das sieht nur das Büro).
export const STOP_REASONS = ["moved", "price", "time", "school", "unhappy", "other"];
export function stopForm(ctx, s) {
  const { t } = ctx;
  return `<form class="stack lead-edit" data-form="payStopSave" data-id="${esc(s.id)}">
    <b>${esc(t("stop_title", { n: s.name }))}</b>
    <label for="ps-reason">${esc(t("stop_reason"))}<select id="ps-reason" data-p required><option value="">–</option>${STOP_REASONS.map((r) => `<option value="${r}">${esc(t("stop_r_" + r))}</option>`).join("")}</select></label>
    <label for="ps-note">${esc(t("stop_note"))}<input id="ps-note" data-p maxlength="200"></label>
    <small class="muted">${esc(t("stop_hint"))}</small>
    <div class="row"><button class="btn red sm" type="submit">${icon("check", 15)} ${esc(t("pay_set_inactive"))}</button><button class="btn ghost sm" type="button" data-act="payActive" data-id="">${esc(t("cancel"))}</button></div>
  </form>`;
}

// Gruppe wechseln: nur course_id ändert sich, Zahlungen, Zahltag und Verlauf bleiben bei der Person.
export function moveForm(ctx, s, d) {
  const { t } = ctx;
  const opts = d.courses.filter((c) => c.active !== false || c.id === s.course_id).sort((a, b) => a.name.localeCompare(b.name));
  return `<form class="row wrap desk-date" data-form="payMoveSave" data-id="${esc(s.id)}">
    <label for="mv-${esc(s.id)}">${esc(t("move_to"))}<select id="mv-${esc(s.id)}" data-p required>${opts.map((c) => `<option value="${esc(c.id)}" ${c.id === s.course_id ? "selected" : ""}>${esc(c.name)}${c.price ? ` · ${money(c.price)} DH` : ""}</option>`).join("")}</select></label>
    <button class="btn sm" type="submit">${icon("check", 15)} ${esc(t("save"))}</button>
    <button class="btn ghost sm" type="button" data-act="payMove" data-id="">${esc(t("cancel"))}</button>
  </form>`;
}

// Angaben einer Person ändern: Name, Telefon, Gruppe, Kind/Erwachsen, Name der Eltern, Sprache der Nachrichten
export function editForm(ctx, s, d) {
  const { t } = ctx; const c = d.courses.find((x) => x.id === s.course_id);
  const opts = d.courses.filter((x) => x.active !== false || x.id === s.course_id).sort((a, b) => a.name.localeCompare(b.name));
  const kid = s.is_kid === true ? "kid" : s.is_kid === false ? "adult" : "";
  return `<form class="stack desk-date ed-form" data-form="payEditSave" data-id="${esc(s.id)}">
    <b>${icon("edit", 15)} ${esc(t("ed_title"))}</b>
    <div class="grid2">
      <label for="ed-name">${esc(t("name"))}<input id="ed-name" required maxlength="80" value="${esc(s.name)}"></label>
      <label for="ed-phone">${esc(t("pay_phone"))}<input id="ed-phone" type="tel" dir="ltr" maxlength="20" value="${esc(s.phone || "")}"></label>
      <label for="ed-group">${esc(t("desk_group"))}<select id="ed-group">${opts.map((x) => `<option value="${esc(x.id)}" ${x.id === s.course_id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label>
      <label for="ed-kid">${esc(t("ed_who"))}<select id="ed-kid">
        <option value="" ${kid === "" ? "selected" : ""}>${esc(t("ed_auto", { w: t(isKid({}, c) ? "ed_kid" : "ed_adult") }))}</option>
        <option value="kid" ${kid === "kid" ? "selected" : ""}>👦 ${esc(t("ed_kid"))}</option>
        <option value="adult" ${kid === "adult" ? "selected" : ""}>🧑 ${esc(t("ed_adult"))}</option></select></label>
      <label for="ed-parent">${esc(t("ed_parent"))}<input id="ed-parent" maxlength="60" value="${esc(s.parent_name || "")}" placeholder="${esc(t("ed_parent_ph"))}"></label>
      <label for="ed-lang">${esc(t("ed_lang"))}<select id="ed-lang"><option value="ar" ${s.msg_lang !== "fr" ? "selected" : ""}>العربية</option><option value="fr" ${s.msg_lang === "fr" ? "selected" : ""}>Français</option></select></label>
    </div>
    ${s.level ? `<label class="inline" for="ed-retest"><input id="ed-retest" type="checkbox"> ${esc(t("ed_retest", { l: s.level }))}</label>` : ""}
    <small class="muted">${esc(t("ed_hint"))}</small>
    <div class="row"><button class="btn sm" type="submit">${icon("check", 15)} ${esc(t("save"))}</button><button class="btn ghost sm" type="button" data-act="payEdit" data-id="">${esc(t("cancel"))}</button></div>
  </form>`;
}

// ======================= Reiter "Kurse" =======================
function coursesTab(ctx) {
  const { t, S } = ctx; const d = S.data.pay;
  if (!d) return `<div class="skeleton row-sk"></div><div class="skeleton row-sk"></div>`;
  if (S.ui.payCourse !== undefined && S.ui.payCourse !== null) return courseView(ctx, d);
  const groups = [...d.courses.filter((c) => c.active !== false), { id: "", name: t("pay_r_no_group") }]
    .map((c) => { const list = d.students.filter((s) => (s.course_id || "") === c.id); const act = list.filter((s) => s.active);
      return { c, act: act.length, inact: list.length - act.length, over: act.filter((s) => statusOf(s, d, t).k === "over").length, paid: act.filter((s) => statusOf(s, d, t).k === "paid").length, wait: (S.data.leads || []).filter((l) => l.status === "waitlist" && l.course_id === c.id).length }; })
    .filter((g) => g.c.id || g.act + g.inact);
  const q = (S.ui.payQ || "").toLowerCase();
  const hits = q ? d.students.filter((s) => nameHit(s.name, q)).slice(0, 30) : [];
  return `
    <input id="pay-q" class="pay-search" data-p data-change="payQ" type="search" placeholder="${esc(t("pay_search_all"))}" value="${esc(S.ui.payQ || "")}">
    ${q ? `<div class="card pay-list">${hits.map((s) => row(ctx, s, d, true)).join("") || `<p class="muted">${esc(t("no_results"))}</p>`}</div>` : `
    <div class="pay-courses">${groups.map((g) => `
      <button class="card pay-course" data-act="payOpenCourse" data-id="${esc(g.c.id)}">
        <div class="row spread"><b>${esc(g.c.name)}</b><span class="row pr-pills">${g.c.capacity && g.act >= g.c.capacity ? `<span class="pill red solid">${esc(t("cap_full"))}</span>` : ""}${g.over ? `<span class="pill red">${g.over} ${esc(t("pay_overdue_short"))}</span>` : `<span class="pill green">${icon("check", 12)}</span>`}</span></div>
        <small class="muted">${esc([g.c.teacher_name, g.c.time_range].filter(Boolean).join(" · ") || "–")}</small>
        <div class="pc-bar"><i style="width:${g.act ? Math.round(g.paid / g.act * 100) : 0}%"></i><i class="o" style="width:${g.act ? Math.round(g.over / g.act * 100) : 0}%"></i></div>
        <small><b>${g.act}${g.c.capacity ? " / " + g.c.capacity : ""}</b> ${esc(t("pay_active_n"))} · <span class="muted">${g.inact} ${esc(t("pay_inactive_n"))}</span>${g.wait ? ` · <b class="warn">${esc(t("cap_wait_n", { n: g.wait }))}</b>` : ""}</small>
      </button>`).join("")}</div>`}`;
}

function courseView(ctx, d) {
  const { t, S } = ctx; const id = S.ui.payCourse;
  const c = d.courses.find((x) => x.id === id) || { id: "", name: t("pay_r_no_group") };
  const f = S.ui.payCF || "active";
  const all = d.students.filter((s) => (s.course_id || "") === id);
  const order = { over: 0, grace: 1, soon: 2, none: 3, paid: 4, inactive: 5 };
  const list = all.filter((s) => f === "all" || (f === "active" ? s.active : !s.active))
    .sort((a, b) => order[statusOf(a, d, t).k] - order[statusOf(b, d, t).k] || (a.next_payday || "").localeCompare(b.next_payday || "") || a.name.localeCompare(b.name));
  const act = all.filter((s) => s.active);
  const income = act.reduce((x, s) => x + feeOf(s, d), 0);
  return `
    <div class="row pay-crumb"><button class="link-btn" data-act="payOpenCourse" data-id="__back">${icon("back", 16, "flip")} ${esc(t("pay_all_courses"))}</button></div>
    <div class="card pay-course-head">
      <h2>${esc(c.name)}</h2>
      <small class="muted">${esc([c.teacher_name, daysLabel(c.days), c.time_range, c.room].filter(Boolean).join(" · ") || "")}</small>
      <div class="row wrap pch-stats">
        <span><b>${act.length}</b> ${esc(t("pay_active_n"))}</span>
        <span class="ok"><b>${act.filter((s) => statusOf(s, d, t).k === "paid").length}</b> ${esc(t("pay_paid_n"))}</span>
        <span class="bad"><b>${act.filter((s) => statusOf(s, d, t).k === "over").length}</b> ${esc(t("pay_overdue_short"))}</span>
        ${S.me.can_finance ? `<span class="muted">≈ ${money(income)} DH / ${esc(t("pay_month"))}</span>` : ""}
        ${c.capacity ? `<span class="${act.length >= c.capacity ? "bad" : "ok"}">${esc(t("cap_places", { a: act.length, c: c.capacity }))}</span>` : ""}
      </div>
      ${c.id && (ctx.isAdmin() || S.me.can_finance) ? `<form class="row cap-form" data-form="payCap" data-id="${esc(c.id)}"><label for="cap-n" class="small muted">${esc(t("cap_label"))}</label><input id="cap-n" data-p type="number" min="1" max="200" value="${esc(c.capacity ?? "")}" placeholder="–"><button class="btn ghost sm" type="submit">${icon("check", 14)}</button></form>` : ""}
      ${(() => { const w = (S.data.leads || []).filter((l) => l.status === "waitlist" && l.course_id === c.id); return w.length ? `<div class="cap-wait"><b>${icon("users", 14)} ${esc(t("cap_wait_n", { n: w.length }))}:</b> ${w.map((l) => esc(l.name)).join(", ")} <button class="link-btn" data-act="payTab" data-k="leads">${esc(t("cap_to_leads"))}</button></div>` : ""; })()}
    </div>
    ${c.id ? famPanel(ctx, c.id) : ""}
    <div class="seg pay-cf">${[["active", t("pay_active_n") + " (" + act.length + ")"], ["inactive", t("pay_inactive_n") + " (" + (all.length - act.length) + ")"], ["all", t("pay_all") + " (" + all.length + ")"]].map(([k, l]) => `<button class="${f === k ? "on" : ""}" data-act="payCF" data-k="${k}">${esc(l)}</button>`).join("")}</div>
    <div class="card pay-list">${list.map((s) => row(ctx, s, d, false)).join("") || `<p class="muted">${esc(t("pay_none_here"))}</p>`}</div>
    <details class="card pay-add" ${S.ui.payAddOpen ? "open" : ""}>
      <summary>${icon("plus", 16)} ${esc(t("pay_add_student"))}</summary>
      <form class="stack" data-form="payAddStudent" data-course="${esc(c.id)}">
        <div class="grid3">
          <label for="pa-name">${esc(t("name"))}<input id="pa-name" data-p required maxlength="80"></label>
          <label for="pa-phone">${esc(t("pay_phone"))}<input id="pa-phone" data-p type="tel" inputmode="tel" maxlength="20"></label>
          <label for="pa-fee">${esc(t("pay_fee"))} (DH)<input id="pa-fee" data-p type="number" min="0" step="10" value="${esc(c.price ?? "")}"></label>
          <label for="pa-date">${esc(t("pay_start"))}<input id="pa-date" data-p type="date" value="${todayISO()}"></label>
        </div>
        ${levelFields(ctx, "pa", {}, c.teacher_name)}
        ${missingNote(ctx, "pa")}
        <label class="inline" for="pa-paid"><input id="pa-paid" data-p type="checkbox" checked> ${esc(t("pay_paid_first"))}</label>
        <button class="btn" type="submit">${icon("plus", 16)} ${esc(t("add"))}</button>
      </form>
    </details>`;
}

// ======================= Reiter "Fällig" =======================
function dueTab(ctx) {
  const { t, S } = ctx; const d = S.data.pay;
  if (!d) return `<div class="skeleton row-sk"></div>`;
  const all = dueList(d); const riskN = all.filter((s) => statusOf(s, d, t).risk).length;
  const list = S.ui.dueRisk ? all.filter((s) => statusOf(s, d, t).risk) : all; const over = all.filter((s) => ["over", "none"].includes(statusOf(s, d, t).k));
  const wl = waLang();
  return `
    <div class="tiles">
      <div class="tile red">${icon("bell", 20)}<b>${over.length}</b><small>${esc(t("pay_overdue"))}</small></div>
      <div class="tile gold">${icon("calendar", 20)}<b>${all.length - over.length}</b><small>${esc(t("pay_week"))}</small></div>
      <button class="tile red ${S.ui.dueRisk ? "on" : ""}" data-act="dueRisk">${icon("bell", 20)}<b>${riskN}</b><small>${esc(t("risk_tile"))}</small></button>
      ${S.me.can_finance ? `<div class="tile green">${icon("wallet", 20)}<b>${money(d.income)} DH</b><small>${esc(t("pay_income"))}</small></div>` : ""}
    </div>
    <div class="row wrap pay-tools">
      <label class="row small muted">${esc(t("pay_msg_lang"))}
        <select data-change="payWaLang">${[["ar", "العربية"], ["fr", "Français"], ["de", "Deutsch"], ["en", "English"]].map(([k, l]) => `<option value="${k}" ${wl === k ? "selected" : ""}>${l}</option>`).join("")}</select></label>
    </div>
    ${list.length ? `<div class="card pay-list">${list.map((s) => row(ctx, s, d, true)).join("")}</div>` : `<div class="empty">${icon("check", 40)}<p>${esc(t("pay_all_good"))}</p></div>`}
    ${!S.me.can_finance ? "" : `<div class="card row wrap spread pay-grace">
      <span><b>${icon("calendar", 16)} ${esc(t("pay_grace_title"))}</b><br><small class="muted">${esc(t("pay_grace_hint", { n: graceOf(d) }))}</small></span>
      <select data-change="payGrace" aria-label="${esc(t("pay_grace_title"))}">${[0, 2, 3, 5, 7, 10].map((n) => `<option value="${n}" ${graceOf(d) === n ? "selected" : ""}>${esc(t("pay_n_days", { n }))}</option>`).join("")}</select>
    </div>`}`;
}

// ======================= Reiter "Änderungen" (nur volle Freigabe) =======================
function loadLog(ctx) {
  ctx.S.ui.logSeen = ctx.S.ui.logSeen ?? auditSeen();
  return ctx.load("payLog", () => ctx.api.auditLog()).then((rows) => { if (rows?.[0]) markAuditSeen(rows[0].at); });
}
function logTab(ctx) {
  const { S } = ctx; const rows = S.data.payLog;
  if (!rows) return `<div class="skeleton row-sk"></div><div class="skeleton row-sk"></div>`;
  const courses = S.data.pay?.courses || [];
  const whoList = [...new Set(rows.map((r) => r.user_name || ""))];
  return makeAudit(lang()).html(rows, { courses, lastSeen: S.ui.logSeen, who: S.ui.logWho || "", whoList, canMore: rows.length >= 200 && !S.ui.logEnd });
}

// ======================= Reiter "Abrechnung" =======================
// Ergebnis eines Monats: aus dem Google-Sheet-Verlauf (alte Monate) oder live aus den Buchungen
function monthResult(r, m) {
  const costs = r.costs.filter((c) => c.month.slice(0, 7) === m);
  const costSum = costs.reduce((s, c) => s + Number(c.amount), 0);
  const ex = { sum: 0, insurance: 0, book: 0, other: 0 }; (r.extras || []).filter((x) => x.paid_on.slice(0, 7) === m).forEach((x) => { ex.sum += Number(x.amount); ex[x.kind] += Number(x.amount); });
  const hist = r.history.find((h) => h.month.slice(0, 7) === m);
  if (hist) {
    const teachers = (hist.teachers || []).filter((x) => x.a || x.t).map((x) => ({ name: x.t, pay: Number(x.a) || 0 }));
    const teach = teachers.reduce((s, x) => s + x.pay, 0);
    return { m, source: "sheet", income: Number(hist.income) + ex.sum, base: Number(hist.income), ex, teachers, teach, costs, costSum, profit: Number(hist.income) + ex.sum - teach - costSum };
  }
  const pays = r.payments.filter((p) => p.paid_on.slice(0, 7) === m);
  const simple = m >= SIMPLE_FROM;
  const by = {};
  pays.forEach((p, i) => {
    const c = r.courses.find((x) => x.id === p.course_id); const name = c?.teacher_name || "";
    const o = (by[name] ||= { name, income: 0, count: 0, flat: new Map(), pctIncome: 0, part: 0 }); o.income += Number(p.amount); o.count++;
    const f = simple ? partOf(p.signing_date, m) : 1; if (f < 1) o.part++;                          // neu im Monat: nur ab dem ersten Tag
    if (isFlatCourse(c)) o.flat.set(p.student_id || "p" + i, f); else o.pctIncome += Number(p.amount) * f;   // 200 DH pro Person, nicht pro Teilzahlung
  });
  const teachers = Object.values(by).map((o) => {
    const sh = r.shares.find((s) => s.teacher_name === o.name);
    const fixed = sh?.fixed_amount != null ? Number(sh.fixed_amount) : null;
    if (simple) { const flatN = Math.round([...o.flat.values()].reduce((a, b) => a + b, 0) * 100) / 100; return { ...o, simple, flatN, pct: PCT, fixed, per: null, pay: !o.name ? 0 : fixed != null ? fixed : Math.round(flatN * FLAT + o.pctIncome * PCT / 100) }; }
    const pct = sh ? Number(sh.percent) : 40; const per = sh?.per_student != null ? Number(sh.per_student) : null;
    return { ...o, pct, fixed, per, pay: !o.name ? 0 : fixed != null ? fixed : per != null ? per * o.count : Math.round(o.income * pct / 100) };
  }).sort((a, b) => (a.name ? 0 : 1) - (b.name ? 0 : 1) || a.name.localeCompare(b.name));
  // Lehrkräfte mit festem Betrag, die in diesem Monat (noch) keine Buchung haben, trotzdem zeigen
  r.shares.filter((s) => s.fixed_amount != null && !by[s.teacher_name]).forEach((s) => teachers.push({ name: s.teacher_name, income: 0, count: 0, pct: Number(s.percent), fixed: Number(s.fixed_amount), pay: Number(s.fixed_amount) }));
  const base = pays.reduce((s, p) => s + Number(p.amount), 0); const income = base + ex.sum;
  const teach = teachers.reduce((s, x) => s + x.pay, 0);
  return { m, source: "live", simple, income, base, ex, teachers, teach, costs, costSum, profit: income - teach - costSum };
}

// Auszahlung nach Anwesenheit (gilt seit November 2026, Rechnung in der Datenbank)
function attPayCard(ctx, m) {
  const { t, S } = ctx; if (m < "2026-11" || m >= SIMPLE_FROM) return "";
  const k = "payAtt_" + m; if (S.data[k] === undefined && !S.ui[k]) { S.ui[k] = true; ctx.load(k, () => ctx.api.payByAttendance(m + "-01").catch((e) => { console.warn(e); return { failed: true }; })); }
  const rows = S.data[k]; if (!rows) return `<div class="skeleton row-sk"></div>`;
  if (rows.failed) return `<div class="card row wrap spread warn-card"><span>⚠️ ${esc(t("tp_failed"))}</span><button class="btn sm ghost" data-act="payAttRetry" data-m="${m}">${esc(t("try_again"))}</button></div>`;
  if (!rows.length) return "";
  return `<div class="card stack">
    <h3>${icon("check", 18)} ${esc(t("tp_owner_title"))}</h3>
    <div class="tt-wrap"><table class="fin-table"><thead><tr><th>${esc(t("pay_r_teacher"))}</th><th class="num">${esc(t("tp_earned"))}</th><th class="num">${esc(t("tp_waiting"))}</th><th class="num">${esc(t("tp_forecast"))}</th>${rows.some((r) => r.old != null) ? `<th class="num">${esc(t("tp_old"))}</th>` : ""}</tr></thead><tbody>
      ${rows.map((r) => `<tr><td><b>${esc(r.teacher_name)}</b> <button class="link-btn small no-print" data-act="payProof" data-t="${esc(r.teacher_name)}" data-m="${m}">📄 ${esc(t("pp_btn"))}</button>${r.unmarked ? `<br><small class="bad">${esc(t("tp_unmarked_short", { n: r.unmarked }))}</small>` : ""}</td><td class="num"><b>${money(r.fixed ?? r.earned)}</b></td><td class="num">${money(r.waiting)}</td><td class="num">${money(r.fixed ?? r.forecast)}</td>${r.old != null ? `<td class="num muted">${money(r.old)}</td>` : ""}</tr>`).join("")}
    </tbody></table></div>
    <small class="muted">${esc(t(rows.some((r) => r.old != null) ? "tp_new_rules" : "tp_hint"))}${m === "2026-11" ? " " + esc(t("tp_start_note")) : ""}</small>
  </div>`;
}

// Ab November 2026 gilt die Auszahlung nach Anwesenheit, auch für den Gewinn
function withAttendance(ctx, res) {
  if (res.m < "2026-11" || res.m >= SIMPLE_FROM) return res;   // ab Dezember: einfache Regel, ohne Anwesenheit
  const { S } = ctx; const k = "payAtt_" + res.m;
  if (S.data[k] === undefined && !S.ui[k]) { S.ui[k] = true; ctx.load(k, () => ctx.api.payByAttendance(res.m + "-01").catch((e) => { console.warn(e); return { failed: true }; })); }
  const rows = S.data[k]; if (!rows) return { ...res, att: true };
  if (rows.failed) return res; // Server nicht erreicht: lieber die alte Rechnung (40 %) als 0 DH
  const teach = rows.reduce((x, y) => x + Number(y.fixed ?? y.earned), 0);
  return { ...res, att: true, teach, profit: res.income - teach - res.costSum };
}

// ---------- Nachweis (PDF) für eine Lehrkraft: pro Gruppe und Schüler:in ----------
function proofHtml(ctx) {
  const { t, S } = ctx; const pp = S.ui.payProof; const k = "payProof_" + pp.m + "_" + pp.t;
  if (S.data[k] === undefined && !S.ui[k]) { S.ui[k] = true; ctx.load(k, () => ctx.api.payDetail(pp.m + "-01", pp.t)); }
  const rows = S.data[k];
  const bar = `<div class="row wrap no-print pp-bar"><button class="link-btn" data-act="payProofBack">${icon("back", 16, "flip")} ${esc(t("back"))}</button><button class="btn" data-act="payProofPrint">📄 ${esc(t("pp_print"))}</button></div>`;
  if (!rows) return bar + `<div class="skeleton row-sk"></div>`;
  const sum = (f) => rows.reduce((a, r) => a + Number(r[f] || 0), 0);
  const earned = sum("earned"), waiting = sum("waiting"), unm = sum("unmarked");
  const groups = [...new Set(rows.map((r) => r.course_id))].map((id) => rows.filter((r) => r.course_id === id));
  const today = new Date().toLocaleDateString(loc());
  return `${bar}<article class="pp">
    <div class="pp-hd"><div><h1>${esc(t("pp_title", { n: pp.t }))}</h1><small>${esc(monthLabel(pp.m))} · ${esc(t("pp_printed", { d: today }))}</small></div><img src="assets/logo-wide.jpg" alt="Graz Language Center"></div>
    <div class="pp-sum">
      <div class="ok"><small>${esc(t("pp_earned"))}</small><b dir="ltr">${money(earned)} DH</b></div>
      <div><small>${esc(t("pp_waiting"))}</small><b class="wait" dir="ltr">${money(waiting)} DH</b></div>
      <div><small>${esc(t("pp_unmarked"))}</small><b class="${unm ? "bad" : ""}">${unm}</b></div>
      <div><small>${esc(t("pp_students"))}</small><b>${rows.length}</b></div>
    </div>
    ${groups.map((g) => `<h2>${esc(g[0].course_name)} · ${esc(daysLabel(g[0].days))} · ${esc(t("pp_lessons", { n: g[0].planned }))}</h2>
      <div class="tt-wrap"><table class="pp-t"><thead><tr><th>${esc(t("pp_student"))}</th><th>${esc(t("pp_fee"))}</th><th>${esc(t("pp_rate"))}</th><th>${esc(t("pp_came"))}</th><th>${esc(t("pp_absent"))}</th><th>${esc(t("pp_auto"))}</th><th>${esc(t("pp_unm"))}</th><th>${esc(t("pp_pay"))}</th><th>${esc(t("pp_wait"))}</th></tr></thead><tbody>
      ${g.map((r) => `<tr><td><b>${esc(r.student_name)}</b></td><td dir="ltr">${money(r.fee)}${Number(r.discount) ? ` <s>−${money(r.discount)}</s>` : ""}</td><td dir="ltr">${(Number(r.rate) || 0).toFixed(2)}</td><td class="ok">${r.came}</td><td>${r.absent}</td><td>${r.auto || ""}</td><td class="${r.unmarked ? "bad" : ""}">${r.unmarked || ""}</td><td><b>${money(r.earned)}</b></td><td class="wait">${Number(r.waiting) ? money(r.waiting) : ""}</td></tr>`).join("")}
      <tr class="sum"><td>${esc(t("pay_r_total"))}</td><td></td><td></td><td>${g.reduce((a, r) => a + r.came, 0)}</td><td>${g.reduce((a, r) => a + r.absent, 0)}</td><td></td><td>${g.reduce((a, r) => a + r.unmarked, 0) || ""}</td><td><b>${money(g.reduce((a, r) => a + Number(r.earned), 0))}</b></td><td>${money(g.reduce((a, r) => a + Number(r.waiting), 0)) || ""}</td></tr>
      </tbody></table></div>`).join("") || `<p class="muted">${esc(t("pay_r_none"))}</p>`}
    <div class="pp-rule"><b>${esc(t("pp_how"))}</b> ${esc(t("pp_rule"))}</div>
    ${unm ? `<div class="pp-warn">⚠️ ${esc(t("pp_lost", { n: unm }))}</div>` : ""}
    <div class="pp-sig"><span>${esc(t("pp_sig_teacher"))}</span><span>${esc(t("pp_sig_office"))}</span></div>
  </article>`;
}

// Monatsende-Vorschau (nur aktueller Monat): schon eingenommen, noch offen (wenn alle zahlen), Lehrkräfte, Kosten, Gewinn, Kasse jetzt
function forecastCard(ctx, res, r) {
  const { t, S } = ctx; const d = S.data.pay; if (!d) return "";
  if (S.data.cashNow === undefined && !S.ui.cashNowL) { S.ui.cashNowL = true; ctx.load("cashNow", () => ctx.api.cashDay(todayISO()).then((x) => x?.status || null).catch(() => null)); }
  const end = thisMonth() + "-31";
  const open = d.students.filter((s) => s.active !== false && s.next_payday && s.next_payday <= end);
  const owe = open.reduce((a, s) => a + Math.max(0, feeOf(s, d) - (Number(s.part_paid) || 0)), 0);
  // Lehrkräfte grob nach Abmachung: Anteil (40 % / DH pro Schüler:in / fester Betrag) vom Geld dieses Monats
  const base = monthResult(r, thisMonth()); const tNow = base.teach;
  const shareOf = (tn) => r.shares.find((x) => x.teacher_name === tn) || {};
  const tAll = tNow + open.reduce((a, s) => { const tn = d.courses.find((c) => c.id === s.course_id)?.teacher_name; const sh = shareOf(tn); if (!tn || sh.fixed_amount != null) return a;
    return a + (sh.per_student != null ? Number(sh.per_student) : Math.max(0, feeOf(s, d) - (Number(s.part_paid) || 0)) * (sh.percent != null ? Number(sh.percent) : 40) / 100); }, 0);
  const pNow = res.income - tNow - res.costSum, pAll = Math.round(res.income + owe - tAll - res.costSum);
  const cash = S.data.cashNow?.balance;
  const line = (l, v, cls = "") => `<div class="fc-l ${cls}"><span>${esc(l)}</span><b dir="ltr">${money(v)} DH</b></div>`;
  return `<section class="card stack fc">
    <h3>🔮 ${esc(t("fc_title"))}</h3>
    <div class="fc-two">
      <div class="fc-col now"><small>${esc(t("fc_now"))}</small><b dir="ltr">${money(pNow)} DH</b><span>${esc(t("fc_now_sub"))}</span></div>
      <div class="fc-col all"><small>${esc(t("fc_all"))}</small><b dir="ltr">${money(pAll)} DH</b><span>${esc(t("fc_all_sub", { n: open.length }))}</span></div>
    </div>
    <div class="fc-lines">
      ${line(t("fc_in"), res.income, "plus")}
      ${line(t("fc_open", { n: open.length }), owe, "plus soft")}
      ${line(t("fc_teach"), -Math.round(tAll), "minus")}
      ${line(t("fc_costs"), -res.costSum, "minus")}
    </div>
    ${cash != null ? `<div class="fc-cash">💵 ${esc(t("fc_cash"))} <b dir="ltr">${money(cash)} DH</b></div>` : S.data.cashNow !== undefined ? `<div class="fc-cash muted">💵 ${esc(t("fc_cash_none"))}</div>` : ""}
    <small class="muted">${esc(t("fc_hint"))}</small>
  </section>`;
}

// Wer hat noch nicht bezahlt? Aktive Schüler:innen, deren Zahltag erreicht ist – pro Lehrkraft
export function unpaidCard(ctx) {
  const { t, S } = ctx; const d = S.data.pay; if (!d) return "";
  const today = todayISO(); const by = {};
  d.students.filter((s) => s.active !== false && (!s.next_payday || s.next_payday <= today)).forEach((s) => {
    const c = d.courses.find((x) => x.id === s.course_id); const name = c?.teacher_name || "";
    const owe = Math.max(0, feeOf(s, d) - (Number(s.part_paid) || 0));
    const o = (by[name] ||= { name, sum: 0, list: [] }); o.sum += owe; o.list.push({ s, c, owe });
  });
  const groups = Object.values(by).sort((a, b) => (a.name ? 0 : 1) - (b.name ? 0 : 1) || b.list.length - a.list.length);
  const n = groups.reduce((a, g) => a + g.list.length, 0); const sum = groups.reduce((a, g) => a + g.sum, 0);
  return `<div class="card stack unpaid">
    <div class="row spread wrap"><h3>${icon("bell", 18)} ${esc(t("pay_unpaid_title"))}</h3>${n ? `<span class="pill red"><b>${n}</b> · <span dir="ltr">${money(sum)} DH</span></span>` : ""}</div>
    ${!n ? `<p class="muted">✅ ${esc(t("pay_unpaid_none"))}</p>` : groups.map((g) => `<details class="unpaid-g"><summary><b class="grow">${esc(g.name || t("pay_r_no_group"))}</b><span class="count red">${g.list.length}</span><span class="unpaid-sum" dir="ltr">${money(g.sum)} DH</span></summary>
      ${g.list.sort((a, b) => String(a.s.next_payday || "").localeCompare(String(b.s.next_payday || ""))).map(({ s, c, owe }) => `<div class="row spread unpaid-row"><span class="grow"><b dir="auto">${esc(s.name)}</b><small class="muted"> · ${esc(c?.name || "–")}${s.next_payday ? ` · <span dir="ltr">${esc(s.next_payday.slice(8, 10) + "." + s.next_payday.slice(5, 7) + ".")}</span>` : ""}</small></span><b dir="ltr">${money(owe)} DH</b></div>`).join("")}
    </details>`).join("")}
  </div>`;
}

function reportTab(ctx) {
  const { t, S } = ctx; const r = S.data.payReport;
  if (!r) return `<div class="skeleton row-sk"></div><div class="skeleton row-sk"></div>`;
  const m = S.ui.payMonth || thisMonth(); const res = withAttendance(ctx, monthResult(r, m));
  const edit = S.ui.payShareEdit;
  const months = [...new Set([...r.history.map((h) => h.month.slice(0, 7)), ...r.payments.map((p) => p.paid_on.slice(0, 7)), thisMonth()])].sort().reverse();
  const all = months.map((x) => withAttendance(ctx, monthResult(r, x))); const max = Math.max(1, ...all.map((x) => x.income));
  return `
    <div class="row spread pay-month">
      <button class="icon-btn" data-act="payMonth" data-n="-1" aria-label="${esc(t("pay_prev_month"))}">${icon("back", 20, "flip")}</button>
      <b>${esc(monthLabel(m))}</b>
      <button class="icon-btn" data-act="payMonth" data-n="1" aria-label="${esc(t("pay_next_month"))}" ${m >= thisMonth() ? "disabled" : ""}>${icon("back", 20, "fwd")}</button>
    </div>
    ${res.source === "sheet" ? `<p class="muted small center">${icon("chart", 14)} ${esc(t("pay_from_sheet"))}</p>` : ""}
    ${m === thisMonth() ? forecastCard(ctx, res, r) : ""}
    <div class="tiles">
      <div class="tile green">${icon("wallet", 20)}<b>${money(res.income)}</b><small>${esc(t("pay_r_income"))} (DH)</small></div>
      <div class="tile">${icon("users", 20)}<b>${money(res.teach)}</b><small>${esc(t("pay_r_teachers"))} (DH)</small></div>
      <div class="tile gold">${icon("home", 20)}<b>${money(res.costSum)}</b><small>${esc(t("pay_r_costs"))} (DH)</small></div>
      <div class="tile ${res.profit >= 0 ? "green" : "red"}">${icon("chart", 20)}<b>${money(res.profit)}</b><small>${esc(t("pay_r_profit"))} (DH)</small></div>
    </div>

    ${res.ex.sum ? `<div class="card row wrap spread"><b>${esc(t("ex_extra_title"))}</b><span>${[["insurance", res.ex.insurance], ["book", res.ex.book], ["other", res.ex.other]].filter((x) => x[1]).map(([k, v]) => `${esc(t("ex_" + k))}: <b dir="ltr">${money(v)} DH</b>`).join(" · ")}</span><small class="muted">${esc(t("ex_no_share"))}</small></div>` : ""}
    ${attPayCard(ctx, m)}
    <div class="card stack">
      <h3>${icon("users", 18)} ${esc(t("pay_r_who_gets"))}</h3>
      ${res.teachers.length ? `<div class="tt-wrap"><table class="fin-table pay-teach"><thead><tr><th>${esc(t("pay_r_teacher"))}</th>${res.source === "live" ? `<th class="num">${esc(t("pay_r_students"))}</th><th class="num">${esc(t("pay_r_income"))}</th><th>${esc(t("pay_r_share"))}</th>` : ""}${res.att ? "" : `<th class="num">${esc(t("pay_r_payout"))}</th>`}</tr></thead><tbody>
        ${res.teachers.map((x) => res.source === "live" ? `<tr>
          <td><b>${esc(x.name || t("pay_r_no_group"))}</b></td>
          <td class="num">${x.count}</td><td class="num">${money(x.income)}</td>
          <td>${!x.name ? "–" : x.simple && edit !== x.name ? `<button class="link-btn" data-act="payShareEdit" data-name="${esc(x.name)}">${x.fixed != null ? esc(t("pay_r_fixed")) : [x.flatN ? `${String(x.flatN).replace(".", ",")} × ${FLAT} DH` : "", x.pctIncome ? `${PCT} %` : ""].filter(Boolean).join(" + ") || `${PCT} %`}${x.part ? ` <small class="muted">(${esc(t("pay_r_part", { n: x.part }))})</small>` : ""} ${icon("edit", 13)}</button>` : x.simple ? `<form class="row pay-share" data-form="payShare" data-name="${esc(x.name)}"><input id="ps-pct" type="hidden" value="${PCT}"><input id="ps-per" type="hidden" value=""><input id="ps-fix" data-p type="number" min="0" step="50" value="${x.fixed ?? ""}" placeholder="DH fix" aria-label="DH"><button class="btn sm" type="submit">${icon("check", 15)}</button></form>` : edit === x.name ? `<form class="row pay-share" data-form="payShare" data-name="${esc(x.name)}"><input id="ps-pct" data-p type="number" min="0" max="100" step="1" value="${x.fixed != null ? "" : x.pct}" placeholder="%" aria-label="%"><span class="muted">${esc(t("pay_r_or"))}</span><input id="ps-fix" data-p type="number" min="0" step="50" value="${x.fixed ?? ""}" placeholder="DH fix" aria-label="DH"><span class="muted">${esc(t("pay_r_or"))}</span><input id="ps-per" data-p type="number" min="0" step="10" value="${x.per ?? ""}" placeholder="${esc(t("pay_r_per_ph"))}" aria-label="${esc(t("pay_r_per_ph"))}"><button class="btn sm" type="submit">${icon("check", 15)}</button></form>` : `<button class="link-btn" data-act="payShareEdit" data-name="${esc(x.name)}">${x.per != null ? esc(t("pay_r_per", { a: x.per })) : x.fixed != null ? esc(t("pay_r_fixed")) : x.pct + " %"} ${icon("edit", 13)}</button>`}</td>
          ${res.att ? "" : `<td class="num"><b>${money(x.pay)} DH</b></td>`}</tr>` : `<tr><td><b>${esc(x.name)}</b></td><td class="num"><b>${money(x.pay)} DH</b></td></tr>`).join("")}
        <tr class="sum"><td>${esc(t("pay_r_total"))}</td>${res.source === "live" ? `<td class="num">${res.teachers.reduce((s, x) => s + x.count, 0)}</td><td class="num">${money(res.base)}</td><td></td>` : ""}${res.att ? "" : `<td class="num"><b>${money(res.teach)} DH</b></td>`}</tr>
      </tbody></table></div>` : `<p class="muted">${esc(t("pay_r_none"))}</p>`}
      ${res.source === "live" ? `<small class="muted">${esc(t(res.simple ? "pay_r_rule_simple" : "pay_r_rule"))}</small>` : ""}
    </div>
    ${m === thisMonth() ? unpaidCard(ctx) : ""}

    <div class="card stack">
      <h3>${icon("home", 18)} ${esc(t("pay_r_costs"))}</h3>
      ${res.costs.map((c) => `<div class="row spread pay-cost"><span>${esc(c.label)}</span><span class="row"><b>${money(c.amount)} DH</b><button class="icon-btn subtle" data-act="payCostDel" data-id="${esc(c.id)}" aria-label="${esc(t("delete"))}">${icon(S.ui.armed === "cost" + c.id ? "check" : "trash", 16)}</button></span></div>`).join("") || `<p class="muted">${esc(t("pay_r_no_costs"))}</p>`}
      ${!res.costs.length ? `<button class="btn ghost sm" data-act="payCostCopy">${icon("plus", 15)} ${esc(t("pay_r_copy_costs"))}</button>` : ""}
      <form class="row wrap pay-cost-add" data-form="payCostAdd">
        <input id="pc-label" data-p maxlength="60" placeholder="${esc(t("pay_r_cost_ph"))}" required>
        <input id="pc-amt" data-p type="number" min="0" step="10" placeholder="DH" required>
        <button class="btn sm" type="submit">${icon("plus", 15)} ${esc(t("add"))}</button>
      </form>
    </div>

    <div class="card stack">
      <h3>${icon("chart", 18)} ${esc(t("pay_r_history"))}</h3>
      <div class="pay-hist">${all.map((x) => `
        <button class="pay-hist-row ${x.m === m ? "on" : ""}" data-act="payGoMonth" data-m="${x.m}">
          <span class="ph-m">${esc(monthLabel(x.m))}</span>
          <span class="ph-bar"><i style="width:${Math.round(x.income / max * 100)}%"></i><i class="p ${x.profit < 0 ? "neg" : ""}" style="width:${Math.round(Math.abs(x.profit) / max * 100)}%"></i></span>
          <span class="ph-v"><b>${money(x.income)}</b><small class="${x.profit < 0 ? "neg" : "pos"}">${x.profit >= 0 ? "+" : ""}${money(x.profit)}</small></span>
        </button>`).join("")}</div>
      <small class="muted">${esc(t("pay_r_hist_hint"))}</small>
    </div>`;
}

// ======================= Zugriff (nur Besitzer) =======================
function accessCard(ctx) {
  const { t, S } = ctx; const list = S.data.payAccess;
  if (!S.me.is_owner) return "";
  return `
  <div class="card stack">
    <h3>${icon("lock", 18)} ${esc(t("pay_access"))}</h3>
    <small class="muted">${esc(t("pay_access_hint"))}</small>
    ${!list ? `<div class="skeleton row-sk"></div>` : list.map((p) => `
      <label class="row spread pay-acc">
        <span class="row">${avatar(p.display_name, p.role, 34, p.avatar_url)}<span><b>${esc(p.display_name)}</b><br><small class="muted"><span dir="ltr">@${esc(p.username)}</span> · ${esc(t("role_" + p.role))}</small></span></span>
        ${p.is_owner ? `<span class="pill outline">${esc(t("pay_owner"))}</span>` : `<select class="acc-sel" data-change="payAccess" data-id="${esc(p.id)}" aria-label="${esc(t("pay_access"))}">${["none", "table", "all"].map((k) => `<option value="${k}" ${(p.can_finance ? "all" : p.can_registry ? "table" : "none") === k ? "selected" : ""}>${esc(t("acc_" + k))}</option>`).join("")}</select>`}
      </label>`).join("")}
    <small class="muted">${esc(t("acc_hint2"))}</small>
  </div>`;
}

export function html(ctx) {
  const { t, S, DEMO } = ctx;
  if (!ctx.hasPay()) return `<div class="page"><div class="empty">${icon("lock", 40)}<p>${esc(t("err_denied"))}</p></div></div>`;
  const full = !!S.me.can_finance;
  if (full && S.ui.payProof) return `<div class="page pay">${proofHtml(ctx)}</div>`; // nur der Nachweis, sauber zum Drucken
  let tab = S.ui.payTab || "courses"; if (!full && ["report", "log", "stats", "loyal", "opinions"].includes(tab)) tab = "courses";
  return `
  <div class="page pay">
    <div class="row spread wrap"><h1 class="page-title">${icon("wallet", 26)} ${esc(t("pay"))}</h1><a class="btn sm" href="#desk">${icon("home", 15)} ${esc(t("desk"))}</a>${S.me.is_owner ? `<a class="btn sm" href="#month">📊 ${esc(t("ap_title"))}</a>` : ""}${ctx.isStaff() ? `<a class="btn ghost sm" href="#teach">${icon("users", 15)} ${esc(t("tc_view_btn"))}</a>` : ""}<span class="pill outline">${icon("lock", 12)} ${esc(t("pay_private"))}</span></div>
    <div class="seg pay-tabs" role="tablist">
      ${[["courses", "school", t("pay_tab_courses")], ["due", "bell", t("pay_tab_due")], ["leads", "users", t("pay_tab_leads")], ["absent", "user", t("pay_tab_absent")], ["cash", "wallet", t("pay_tab_cash")], ...(full ? [["loyal", "trophy", t("ly_tab")], ["stats", "chart", t("pay_tab_stats")], ["report", "wallet", t("pay_tab_report")], ["log", "book", t("pay_tab_log")]] : [])].map(([k, ic, l]) => `<button role="tab" class="${tab === k ? "on" : ""}" aria-selected="${tab === k}" data-act="payTab" data-k="${k}">${icon(ic, 16)} ${esc(l)}${k === "due" && S.payBadge ? ` <i class="count red">${S.payBadge}</i>` : ""}${k === "leads" && S.leadBadge ? ` <i class="count red">${S.leadBadge}</i>` : ""}</button>`).join("")}
    </div>
    ${S.ui.lastReceipt ? `<div class="card row wrap spread rc-bar"><span>${icon("letter", 16)} ${esc(t("rc_send_q"))}</span><span class="row"><button class="btn green-btn sm" data-act="receiptWa">${icon("chat", 15)} WhatsApp</button><button class="icon-btn" data-act="receiptClose" aria-label="${esc(t("cancel"))}">${icon("close", 18)}</button></span></div>` : ""}
    ${tab === "courses" ? coursesTab(ctx) : tab === "due" ? dueTab(ctx) : tab === "leads" ? leadsTab(ctx) : tab === "cash" ? cashTab(ctx) : tab === "absent" ? absentTab(ctx) : tab === "stats" ? statsTab(ctx) : tab === "loyal" ? loyaltyTab(ctx) : tab === "log" ? logTab(ctx) : tab === "opinions" ? opOwnerTab(ctx) : reportTab(ctx)}
    <div class="row wrap">
      ${DEMO ? "" : `<a class="btn ghost" href="tabelle.html">${icon("chart", 18)} ${esc(t("pay_table"))}</a>`}
      ${full ? `<a class="btn ghost" href="${DEMO ? "finanzen.html?demo" : "finanzen.html"}">${icon("download", 18)} ${esc(t("pay_backup"))}</a>` : ""}
    </div>
    ${tab === "report" ? accessCard(ctx) : ""}
  </div>`;
}

const reloadReport = (ctx) => ctx.load("payReport", () => ctx.api.payReport());

export const actions = {
  payMove(ctx, el) { Object.assign(ctx.S.ui, { payMove: el.dataset.id || null, deskPay: null, deskNote: null, deskDate: null }); ctx.render(); },
  payMoveSave: once(async (ctx, f) => {
    const { S, t } = ctx; const d = S.data.pay; const s = d.students.find((x) => x.id === f.dataset.id); if (!s) return;
    const cid = f.querySelector("select").value; const c = d.courses.find((x) => x.id === cid);
    if (!c || cid === s.course_id) { S.ui.payMove = null; ctx.render(); return; }
    await ctx.act(() => ctx.api.payDetails(s.id, { course_id: cid }), t("move_done", { n: s.name, g: c.name }));
    s.course_id = cid; S.ui.payMove = null; S.data.payReport = null; clearPayAtt(S); ctx.render();
  }),
  ...officeActions,
  ...famActions,
  ...loyaltyActions,
  payTab(ctx, el) {
    const k = el.dataset.k; ctx.S.ui.payTab = k;
    if (k === "opinions") opLoadResults(ctx);
    if (k === "report") { clearPayAtt(ctx.S); if (!ctx.S.data.payReport) reloadReport(ctx); }
    if (k === "log") loadLog(ctx);
    if (k === "leads") loadLeads(ctx);
    if (k === "cash") { ctx.S.data.cash = null; loadCash(ctx); }
    if (k === "absent") { ctx.S.data.absent = null; loadAbsent(ctx); }
    if (k === "stats") loadStats(ctx);
    if (k === "loyal") { ctx.S.data.loyalty = null; loadLoyalty(ctx); }
    ctx.render();
  },
  auditWho(ctx, el) { ctx.S.ui.logWho = el.value; ctx.render(); },
  async auditMore(ctx) {
    const rows = ctx.S.data.payLog; const more = await ctx.act(() => ctx.api.auditLog(rows[rows.length - 1].at));
    if (more.length < 200) ctx.S.ui.logEnd = true; ctx.S.data.payLog = rows.concat(more); ctx.render();
  },
  payOpenCourse(ctx, el) { ctx.S.ui.payCourse = el.dataset.id === "__back" ? null : el.dataset.id; ctx.S.ui.payCF = "active"; ctx.S.ui.payAddOpen = false; window.scrollTo(0, 0); ctx.render(); },
  dueRisk(ctx) { ctx.S.ui.dueRisk = !ctx.S.ui.dueRisk; ctx.render(); },
  async payCap(ctx, f) {
    const v = f.querySelector("#cap-n").value; const n = v === "" ? null : Math.max(1, Math.min(200, Number(v)));
    await ctx.act(() => ctx.api.setCapacity(f.dataset.id, n), ctx.t("saved"));
    const c = ctx.S.data.pay.courses.find((x) => x.id === f.dataset.id); if (c) c.capacity = n; ctx.render();
  },
  payCF(ctx, el) { ctx.S.ui.payCF = el.dataset.k; ctx.render(); },
  async payActive(ctx, el) {
    const d = ctx.S.data.pay; const s = d.students.find((x) => x.id === el.dataset.id);
    if (!s) { ctx.S.ui.payStop = null; ctx.render(); return; }
    if (s.active) { ctx.S.ui.payStop = ctx.S.ui.payStop === s.id ? null : s.id; ctx.render(); return; }   // erst Grund wählen
    await ctx.act(() => ctx.api.paySetActive(s.id, true), ctx.t("saved"));
    Object.assign(s, { active: true, stop_reason: null, stop_note: null, stopped_at: null }); ctx.S.payBadge = overdueOf(d).length; ctx.render();
  },
  payStopSave: once(async (ctx, f) => {
    const d = ctx.S.data.pay; const s = d.students.find((x) => x.id === f.dataset.id); if (!s) return;
    const reason = f.querySelector("#ps-reason").value; if (!reason) return;
    const note = f.querySelector("#ps-note").value.trim() || null;
    await ctx.act(() => ctx.api.paySetActive(s.id, false, { reason, note }), ctx.t("saved"));
    Object.assign(s, { active: false, stop_reason: reason, stop_note: note, stopped_at: todayISO() });
    ctx.S.ui.payStop = null; ctx.S.payBadge = overdueOf(d).length; ctx.render();
  }),
  payAddStudent: once(async (ctx, f) => {
    const v = (id) => f.querySelector("#" + id).value.trim(); const d = ctx.S.data.pay;
    const lvl = readLevel(ctx, f, "pa"); if (!lvl) { ctx.S.ui.payAddOpen = true; return; }
    const row = await ctx.act(() => ctx.api.payAddStudent({ name: v("pa-name"), phone: v("pa-phone") || null, course_id: f.dataset.course || null, monthly_fee: v("pa-fee") === "" ? null : Number(v("pa-fee")), start: v("pa-date") || todayISO(), paid: f.querySelector("#pa-paid").checked, ...lvl }), ctx.t("saved"));
    d.students.push(row); if (f.querySelector("#pa-paid").checked) d.income += Number(row.monthly_fee || 0);
    ctx.S.ui.payAddOpen = true; f.reset(); ctx.render();
  }),
  payQ(ctx, el) { ctx.S.ui.payQ = el.value; ctx.render(); },
  payWaLang(ctx, el) { try { localStorage.setItem("glc-wa", el.value); } catch (e) { /* egal */ } ctx.render(); },
  payEdit(ctx, el) { Object.assign(ctx.S.ui, { payEdit: el.dataset.id && ctx.S.ui.payEdit !== el.dataset.id ? el.dataset.id : null, payMove: null, deskPay: null, deskNote: null, deskDate: null }); ctx.render(); },
  payEditSave: once(async (ctx, f) => {
    const { S, t } = ctx; const d = S.data.pay; const s = d.students.find((x) => x.id === f.dataset.id); if (!s) return;
    const v = (id) => f.querySelector("#" + id).value.trim(); const k = v("ed-kid");
    const retest = !!f.querySelector("#ed-retest")?.checked;
    const patch = { ...(retest ? { level: null, level_at: null, level_source: null, test_skills: null } : {}), name: v("ed-name") || s.name, phone: v("ed-phone") || null, course_id: v("ed-group") || s.course_id, is_kid: k === "kid" ? true : k === "adult" ? false : null, parent_name: v("ed-parent") || null, msg_lang: v("ed-lang") === "fr" ? "fr" : "ar" };
    await ctx.act(() => ctx.api.payDetails(s.id, patch), t("saved"));
    if (patch.course_id !== s.course_id) { S.data.payReport = null; clearPayAtt(S); }
    Object.assign(s, patch); S.ui.payEdit = null; ctx.render();
  }),
  payWa(ctx, el) {
    const d = ctx.S.data.pay; const s = d.students.find((x) => x.id === el.dataset.id); if (!s) return;
    const c = d.courses.find((x) => x.id === s.course_id);
    const text = ["ar", "fr"].includes(s.msg_lang) || !["de", "en"].includes(waLang()) ? payMsg({ ...s, msg_lang: s.msg_lang || waLang() }, c, money(feeOf(s, d))) : WA[waLang()](s, money(feeOf(s, d)));
    window.open(`https://wa.me/${intlPhone(s.phone)}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    const note = ctx.t("pay_reminded", { d: dmy(todayISO()) });
    ctx.api.payNote(s.id, note).then(() => { s.whatsapp_note = note; ctx.render(); }).catch(() => {});
  },
  payPaid: once(async (ctx, el) => {
    const { S, t } = ctx; const id = el.dataset.id;
    if (S.ui.payArmed !== id) { S.ui.payArmed = id; ctx.render(); clearTimeout(S.ui.payArmT); S.ui.payArmT = setTimeout(() => { if (S.ui.payArmed === id) { S.ui.payArmed = null; ctx.render(); } }, 5000); return; }
    S.ui.payArmed = null;
    const d = S.data.pay; const s = d.students.find((x) => x.id === id); const fee = dueAmount(s, d);
    try {
      const row = await ctx.act(() => ctx.api.payRecord(id, fee));
      d.income += fee;
      Object.assign(s, row);
      S.payBadge = overdueOf(d).length; S.data.payReport = null; clearPayAtt(S);
      toast(t("pay_saved", { d: dmy(row.next_payday) }), "ok"); ctx.render();
    } catch (e) { ctx.render(); }
  }),
  async payGrace(ctx, el) {
    const n = Number(el.value);
    try { await ctx.act(() => ctx.api.setGraceDays(n), ctx.t("saved")); ctx.S.data.pay.grace = n; ctx.S.payBadge = overdueOf(ctx.S.data.pay).length; } catch (e) { /* Meldung kam schon */ }
    ctx.render();
  },
  payProof(ctx, el) { ctx.S.ui.payProof = { t: el.dataset.t, m: el.dataset.m }; window.scrollTo(0, 0); ctx.render(); },
  payProofBack(ctx) { ctx.S.ui.payProof = null; ctx.render(); },
  payProofPrint() { window.print(); },
  payAttRetry(ctx, el) { const k = "payAtt_" + el.dataset.m; delete ctx.S.data[k]; ctx.S.ui[k] = false; ctx.render(); },
  payMonth(ctx, el) { const m = ctx.S.ui.payMonth || thisMonth(); const next = shiftMonth(m, Number(el.dataset.n)); if (next <= thisMonth()) { ctx.S.ui.payMonth = next; ctx.S.ui.payShareEdit = null; ctx.render(); } },
  payGoMonth(ctx, el) { ctx.S.ui.payMonth = el.dataset.m; ctx.S.ui.payShareEdit = null; window.scrollTo({ top: 0, behavior: "smooth" }); ctx.render(); },
  payShareEdit(ctx, el) { ctx.S.ui.payShareEdit = el.dataset.name; ctx.render(); },
  async payShare(ctx, f) {
    const name = f.dataset.name; const pct = f.querySelector("#ps-pct").value; const fix = f.querySelector("#ps-fix").value; const per = f.querySelector("#ps-per").value;
    await ctx.act(() => ctx.api.setTeacherShare(name, pct === "" ? 40 : Number(pct), fix === "" ? null : Number(fix), per === "" ? null : Number(per)), ctx.t("saved"));
    ctx.S.ui.payShareEdit = null; Object.keys(ctx.S.data).filter((k) => k.startsWith("payAtt_") || k.startsWith("payProof_")).forEach((k) => { delete ctx.S.data[k]; ctx.S.ui[k] = false; }); reloadReport(ctx);
  },
  async payCostAdd(ctx, f) {
    const label = f.querySelector("#pc-label").value.trim(); const amount = Number(f.querySelector("#pc-amt").value);
    if (!label) return;
    await ctx.act(() => ctx.api.addMonthCost((ctx.S.ui.payMonth || thisMonth()) + "-01", label, amount));
    f.reset(); reloadReport(ctx);
  },
  async payCostDel(ctx, el) {
    const { S } = ctx; const k = "cost" + el.dataset.id;
    if (S.ui.armed !== k) { S.ui.armed = k; ctx.render(); return; }
    S.ui.armed = null; await ctx.act(() => ctx.api.deleteMonthCost(el.dataset.id)); reloadReport(ctx);
  },
  async payCostCopy(ctx) {
    const r = ctx.S.data.payReport; const m = ctx.S.ui.payMonth || thisMonth();
    const prev = [...new Set(r.costs.map((c) => c.month.slice(0, 7)))].filter((x) => x < m).sort().pop();
    if (!prev) return;
    await ctx.act(() => ctx.api.copyMonthCosts(prev + "-01", m + "-01"), ctx.t("saved")); reloadReport(ctx);
  },
  async payAccess(ctx, el) {
    const id = el.dataset.id; const level = el.value;
    try { await ctx.act(() => ctx.api.setAccessLevel(id, level), ctx.t("saved")); const p = ctx.S.data.payAccess.find((x) => x.id === id); if (p) { p.can_finance = level === "all"; p.can_registry = level !== "none"; } }
    catch (e) { /* Meldung kam schon */ }
    ctx.render();
  },
};
