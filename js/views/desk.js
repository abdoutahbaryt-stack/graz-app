// Rezeption: ein einziger, einfacher Arbeitsplatz.
// Suchen, neue Person eintragen, sehen wer heute zahlen muss, wer nicht bezahlt hat,
// Datum ändern und der Lehrkraft Bescheid geben. Alles andere bleibt im Büro.
import { esc, icon, avatar, todayISO, loc, toast, once, nameHit } from "../ui.js";
import { actions as payActions, moveForm, editForm, clearPayAtt, statusOf, feeOf, intlPhone, dmy, daysUntil, money } from "./pay.js";
import { parseDays, startOf, daysLabel } from "./school.js";
import { levelFields, readLevel, missingNote, skillLine } from "./placement-field.js";
import { loadDue, dueCard, doneBar, examActions, sendAccess, inviteBar, inviteActions } from "./level-exam.js";
import { isKid } from "./student-msg.js";

export function enter(ctx) {
  ctx.load("pay", () => ctx.api.payOverview());
  ctx.load("deskStaff", () => ctx.api.staffNames());
  ctx.load("leads", () => ctx.api.leads().catch(() => []));
  loadDue(ctx);
}

const digits = (p) => String(p || "").replace(/\D/g, "");
const first = (n) => String(n || "").trim().split(/\s+/)[0] || "";
const todayIdx = () => (new Date().getDay() + 6) % 7;
const courseOf = (d, s) => d.courses.find((c) => c.id === s.course_id);
const activeCourses = (d) => d.courses.filter((c) => c.active !== false);
const unpaidOf = (d) => d.students.filter((s) => s.active && (!s.next_payday || daysUntil(s.next_payday) < 0)).sort((a, b) => (a.next_payday || "").localeCompare(b.next_payday || ""));
const dueTodayOf = (d) => d.students.filter((s) => s.active && s.next_payday === todayISO()).sort((a, b) => a.name.localeCompare(b.name));
const hasClassToday = (c) => parseDays(c.days).includes(todayIdx());
const groupsToday = (d) => activeCourses(d).filter(hasClassToday).sort((a, b) => startOf(a.time_range).localeCompare(startOf(b.time_range)));
const teacherOf = (ctx, c) => {
  const n = first(c?.teacher_name).toLowerCase(); if (!n) return null;
  return (ctx.S.data.deskStaff || []).find((p) => first(p.display_name).toLowerCase() === n && p.id !== ctx.S.me.id) || null;
};

// Nachricht an die Lehrkraft – immer Arabisch, alle Mitarbeitenden lesen Arabisch
function tellText(c, list) {
  const n = first(c.teacher_name);
  if (list.length === 1) return `السلام عليكم ${n}، لم يتم بعد أداء واجب الشهر الخاص بـ ${list[0].name} من مجموعة «${c.name}» (تاريخ الأداء: ${dmy(list[0].next_payday)}). المرجو التذكير بالمرور بالاستقبال. شكرا لك!`;
  return `السلام عليكم ${n}، هؤلاء التلاميذ من مجموعة «${c.name}» لم يؤدوا واجب الشهر بعد:\n${list.map((s) => `• ${s.name} (${dmy(s.next_payday)})`).join("\n")}\nالمرجو إخبارهم بالمرور بالاستقبال. شكرا لك!`;
}

function row(ctx, s, d, showCourse) {
  const { t, S } = ctx; const st = statusOf(s, d, t); const fee = feeOf(s, d); const c = courseOf(d, s);
  const phone = intlPhone(s.phone);
  const late = s.next_payday && daysUntil(s.next_payday) <= 0; const tellArmed = S.ui.deskArm === "t" + s.id;
  return `
  <div class="pay-row st-${st.k}">
    <div class="pr-main">
      ${avatar(s.name, "student", 38)}
      <div class="pr-text">
        <button class="link-btn pr-name" data-act="payEdit" data-id="${esc(s.id)}"><b>${esc(s.name)}</b> ${isKid(s, c) ? "👦" : ""}</button>
        <small class="muted">${showCourse ? esc([c?.name || t("pay_r_no_group"), first(c?.teacher_name)].filter(Boolean).join(" · ")) + " · " : ""}${fee ? money(fee) + " DH" : ""}${s.next_payday ? ` · <span dir="ltr">${esc(dmy(s.next_payday))}</span>` : ""}</small>
        ${Number(s.part_paid) > 0 ? `<small class="desk-part">${esc(t("desk_part_info", { a: money(s.part_paid), r: money(Math.max(fee - s.part_paid, 0)) }))}</small>` : ""}
        ${s.insurance ? `<small class="muted">${esc(t("desk_insurance"))}: <span dir="ltr">${esc(s.insurance)}</span></small>` : ""}
        ${s.notes ? `<small class="desk-note">${icon("edit", 12)} ${esc(s.notes)}</small>` : ""}
        ${s.whatsapp_note ? `<small class="muted">${icon("chat", 12)} ${esc(s.whatsapp_note)}</small>` : ""}
      </div>
      <span class="pill ${st.c}">${esc(st.l)}</span>
    </div>
    ${S.ui.deskPay === s.id ? payForm(ctx, s, fee) : S.ui.payEdit === s.id ? editForm(ctx, s, d) : S.ui.payMove === s.id ? moveForm(ctx, s, d) : S.ui.deskNote === s.id ? `<form class="stack desk-date" data-form="deskNoteSave" data-id="${esc(s.id)}">
      <label for="dn-${esc(s.id)}">${esc(t("desk_note"))}<textarea id="dn-${esc(s.id)}" data-p rows="2" maxlength="500">${esc(s.notes || "")}</textarea></label>
      <div class="row"><button class="btn sm" type="submit">${icon("check", 15)} ${esc(t("save"))}</button><button class="btn ghost sm" type="button" data-act="deskNote" data-id="">${esc(t("cancel"))}</button></div>
    </form>` : S.ui.deskDate === s.id ? `<form class="row wrap desk-date" data-form="deskDateSave" data-id="${esc(s.id)}">
      <label for="dd-${esc(s.id)}">${esc(t("desk_next_date"))}<input id="dd-${esc(s.id)}" data-p type="date" required value="${esc(s.next_payday || todayISO())}"></label>
      <button class="btn sm" type="submit">${icon("check", 15)} ${esc(t("save"))}</button>
      <button class="btn ghost sm" type="button" data-act="deskDate" data-id="">${esc(t("cancel"))}</button>
    </form>` : `<div class="pr-btns">
      <button class="btn green-btn sm" data-act="deskPay" data-id="${esc(s.id)}">${icon("check", 16)} ${esc(t("pay_mark_paid"))}</button>
      ${s.active ? "" : `<button class="btn gold sm" data-act="deskActivate" data-id="${esc(s.id)}">${icon("user", 16)} ${esc(t("pay_set_active"))}</button>`}
      <button class="btn ghost sm" data-act="deskNote" data-id="${esc(s.id)}">${icon("edit", 16)} ${esc(t("desk_note"))}</button>
      <button class="btn ghost sm" data-act="deskDate" data-id="${esc(s.id)}">${icon("calendar", 16)} ${esc(t("desk_date"))}</button>
      <button class="btn ghost sm" data-act="payEdit" data-id="${esc(s.id)}">${icon("user", 16)} ${esc(t("ed_btn"))}</button>
      ${s.active ? (s.level ? `<span class="lvl-badge" title="${esc(t("lvl_level"))}">🎓 ${esc(s.level)}</span>` : `<button class="btn ghost sm" data-act="deskTest" data-id="${esc(s.id)}">🎓 ${esc(t("dt_btn"))}</button>`) : ""}
      ${late && s.active && c?.teacher_name ? `<button class="btn ${tellArmed ? "gold" : "ghost"} sm" data-act="deskTell" data-id="${esc(s.id)}">${icon("send", 16)} ${esc(tellArmed ? t("desk_tell_q", { n: first(c.teacher_name) }) : t("desk_tell"))}</button>` : ""}
      ${phone && s.active && fee > 0 ? `<button class="btn ghost sm" data-act="payWa" data-id="${esc(s.id)}" aria-label="WhatsApp">${icon("chat", 16)}<span> WhatsApp</span></button><a class="btn ghost sm" href="tel:+${esc(phone)}" aria-label="${esc(t("pay_call"))}">${icon("phone", 16)}</a>` : ""}
    </div>`}
  </div>`;
}

// Datum + n Monate wie in der Datenbank: am Monatsende auf den letzten Tag begrenzen
function addMonths(iso, n) {
  const [y, m, d] = iso.split("-").map(Number); const last = new Date(y, m - 1 + n + 1, 0).getDate();
  const x = new Date(y, m - 1 + n, Math.min(d, last));
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
}
function payPreview(t, s, fee, amount) {
  if (!(amount > 0)) return "";
  if (!fee) return t("desk_pv_full", { m: 1, d: dmy(addMonths(s.next_payday || todayISO(), 1)) });
  const credit = Number(s.part_paid || 0) + amount; const m = Math.floor(credit / fee); const rest = credit - m * fee;
  if (m < 1) return t("desk_pv_part", { r: money(fee - credit) });
  return t("desk_pv_full", { m, d: dmy(addMonths(s.next_payday || todayISO(), m)) }) + (rest > 0 ? " " + t("desk_pv_rest", { r: money(rest) }) : "");
}
// Code promo an der Kasse: Prüfen zeigt Preis, Abzug und Endbetrag (vom Server gerechnet)
export function promoBox(ctx, key, pr) {
  return ""; // Codes promo entfernt (Abdou, 02.12.)
  const { t } = ctx; const r = pr?.res;
  const line = (l, v, cls = "") => `<div class="row spread ${cls}"><span>${esc(l)}</span><b dir="ltr">${v}</b></div>`;
  return `<div class="pr-pay">
    <label for="dpc-${esc(key)}">${icon("gift", 15)} ${esc(t("pr_field"))}</label>
    <div class="row"><input id="dpc-${esc(key)}" data-p class="grow" dir="ltr" autocomplete="off" autocapitalize="characters" placeholder="GRZ-XXXX-XXXX" value="${esc(pr?.code || "")}"><button class="btn ghost sm" type="button" data-act="deskPromoCheck" data-id="${esc(key)}">${esc(t("pr_check"))}</button>${pr ? `<button class="icon-btn" type="button" data-act="deskPromoClear" aria-label="${esc(t("cancel"))}">${icon("close", 16)}</button>` : ""}</div>
    ${!r ? "" : r.status === "unknown" ? `<p class="desk-warn">${esc(t("pr_why_unknown"))}</p>`
      : r.eligible === false || (r.eligible == null && r.status !== "valid") ? `<p class="desk-warn">${icon("bell", 15)} ${esc(t("pr_why_" + (r.why || r.status)))}${r.used ? " · " + esc(t("pr_used_by", { n: r.used.student || "–", d: new Date(r.used.at).toLocaleDateString(), a: money(r.used.final) + " DH", s: r.used.staff || "–" })) : ""}</p>`
      : `<div class="pr-sum">
        <small class="muted">${esc(r.campaign.name)}</small>
        ${line(t("pr_original"), money(r.original) + " DH")}
        ${line(t("pr_minus"), "−" + money(r.discount) + " DH", "pr-minus")}
        ${line(t("pr_final"), money(r.final) + " DH", "pr-final")}
        ${r.campaign.story_required ? `<label class="inline pr-story"><input id="dps-${esc(key)}" data-p type="checkbox"> ${esc(t("pr_story_seen"))}</label>` : ""}
      </div>`}
  </div>`;
}
function payForm(ctx, s, fee) {
  const { t, S } = ctx; const open = Math.max(fee - Number(s.part_paid || 0), 0) || fee;
  const v = S.ui.deskAmt ?? String(open);
  const pr = S.ui.deskPromo?.key === s.id ? S.ui.deskPromo : null; const usePromo = pr?.res?.eligible;
  return `<form class="stack desk-date" data-form="deskPaySave" data-id="${esc(s.id)}">
    <div class="grid2">
      ${usePromo ? `<div></div>` : `<label for="dp-${esc(s.id)}">${esc(t("desk_amount"))} (DH)<input id="dp-${esc(s.id)}" data-p data-input="deskAmt" type="number" min="1" step="1" required value="${esc(v)}" dir="ltr"></label>`}
      <label for="dv-${esc(s.id)}">${esc(t("desk_insurance_add"))} (DH)<input id="dv-${esc(s.id)}" data-p type="number" min="0" step="10" placeholder="–" dir="ltr"></label>
    </div>
    ${usePromo ? "" : `<p class="desk-pv">${esc(payPreview(t, s, fee, Number(v)))}</p>`}
    ${promoBox(ctx, s.id, pr)}
    <div class="row"><button class="btn green-btn sm" type="submit">${icon("check", 15)} ${esc(usePromo ? t("pr_pay_final", { a: money(pr.res.final) }) : t("desk_pay_save"))}</button><button class="btn ghost sm" type="button" data-act="deskPay" data-id="">${esc(t("cancel"))}</button></div>
  </form>`;
}

const list = (ctx, rows, d, showCourse, empty) => rows.length
  ? `<div class="card pay-list">${rows.map((s) => row(ctx, s, d, showCourse)).join("")}</div>`
  : `<div class="empty">${icon("check", 36)}<p>${esc(empty)}</p></div>`;

function groupCard(ctx, c, d, withTime) {
  const { t } = ctx; const act = d.students.filter((s) => s.active && s.course_id === c.id);
  const open = act.filter((s) => !s.next_payday || daysUntil(s.next_payday) < 0).length;
  return `<button class="card pay-course" data-act="deskOpen" data-id="${esc(c.id)}">
    <div class="row spread"><b>${esc(c.name)}</b>${open ? `<span class="pill red">${open} ${esc(t("desk_unpaid_short"))}</span>` : `<span class="pill green">${icon("check", 12)}</span>`}</div>
    <small class="muted">${withTime && c.time_range ? `<b dir="ltr">${esc(c.time_range)}</b> · ` : ""}${esc([c.teacher_name, !withTime && daysLabel(c.days), !withTime && c.time_range, c.room].filter(Boolean).join(" · ") || "–")}</small>
    <small><b>${act.length}${c.capacity ? " / " + c.capacity : ""}</b> ${esc(t("pay_active_n"))}</small>
  </button>`;
}

function groupView(ctx, d) {
  const { t, S } = ctx; const c = d.courses.find((x) => x.id === S.ui.deskGroup);
  if (!c) { S.ui.deskGroup = null; return ""; }
  const all = d.students.filter((s) => s.course_id === c.id); const act = all.filter((s) => s.active); const inact = all.filter((s) => !s.active);
  const open = act.filter((s) => s.next_payday && daysUntil(s.next_payday) < 0);
  const noDate = act.filter((s) => !s.next_payday).length;
  const sorted = [...act].sort((a, b) => (a.next_payday || "9").localeCompare(b.next_payday || "9"));
  const armed = S.ui.deskArm === "g" + c.id;
  return `
  <div class="row pay-crumb"><button class="link-btn" data-act="deskOpen" data-id="">${icon("back", 16, "flip")} ${esc(t("desk_groups"))}</button></div>
  <div class="card pay-course-head">
    <h2>${esc(c.name)}</h2>
    <small class="muted">${esc([c.teacher_name, daysLabel(c.days), c.time_range, c.room].filter(Boolean).join(" · "))}</small>
    <div class="row wrap pch-stats"><span><b>${act.length}${c.capacity ? " / " + c.capacity : ""}</b> ${esc(t("pay_active_n"))}</span><span class="${open.length + noDate ? "bad" : "ok"}"><b>${open.length + noDate}</b> ${esc(t("desk_unpaid_short"))}</span></div>
    <div class="row wrap">
      <button class="btn sm" data-act="deskNew" data-id="${esc(c.id)}">${icon("plus", 16)} ${esc(t("desk_new"))}</button>
      ${open.length && c.teacher_name ? `<button class="btn ${armed ? "gold" : "ghost"} sm" data-act="deskTellAll" data-id="${esc(c.id)}">${icon("send", 16)} ${esc(armed ? t("desk_tell_q", { n: first(c.teacher_name) }) : t("desk_tell_all", { n: open.length }))}</button>` : ""}
    </div>
  </div>
  ${list(ctx, sorted, d, false, t("pay_none_here"))}
  ${inact.length ? `<details class="card desk-inact"><summary>${esc(t("pay_inactive_n"))} (${inact.length})</summary>${inact.map((s) => `<div class="row spread"><span>${esc(s.name)}</span><button class="btn ghost sm" data-act="deskActivate" data-id="${esc(s.id)}">${esc(t("pay_set_active"))}</button></div>`).join("")}</details>` : ""}`;
}

function addForm(ctx, d) {
  const { t, S } = ctx; const groups = activeCourses(d).sort((a, b) => a.name.localeCompare(b.name));
  const pick = S.ui.deskPick || ""; const c = groups.find((x) => x.id === pick);
  const n = c ? d.students.filter((s) => s.active && s.course_id === c.id).length : 0;
  // Neue Testergebnisse (Einstufungstest per QR/Tablet), noch nicht eingetragen
  const tests = (S.data.leads || []).filter((l) => l.placement && !["enrolled", "lost"].includes(l.status)).slice(0, 5);
  const pre = S.ui.deskTest ? tests.find((l) => l.id === S.ui.deskTest) : null;
  return `
  ${tests.length ? `<section class="card stack lvl-results">
    <h3>${icon("star", 18)} ${esc(t("lvl_results"))}</h3>
    ${tests.map((l) => `<div class="row spread lvl-res ${pre?.id === l.id ? "on" : ""}">
      <span><b>${esc(l.name)}</b> <span class="lvl-badge">${esc(l.placement.level)}</span><br><small class="muted">${esc([l.placement.teacher, l.course_lang, skillLine(ctx, l.placement)].filter(Boolean).join(" · "))}</small></span>
      <button class="btn ghost sm" type="button" data-act="deskUseTest" data-id="${esc(l.id)}">${icon("check", 15)} ${esc(t("lvl_use"))}</button>
    </div>`).join("")}
  </section>` : ""}
  <form class="card stack desk-add" data-form="deskAdd">
    <h3>${icon("plus", 18)} ${esc(t("desk_new"))}</h3>
    <label for="da-name">${esc(t("name"))}<input id="da-name" data-p required maxlength="80" autocomplete="off" value="${esc(pre?.name || "")}"></label>
    <label for="da-phone">${esc(t("pay_phone"))}<input id="da-phone" data-p type="tel" inputmode="tel" maxlength="20" dir="ltr" autocomplete="off" value="${esc(pre?.phone || "")}"></label>
    <label for="da-group">${esc(t("desk_group"))}<select id="da-group" data-change="deskPick">
      <option value="">${esc(t("pay_r_no_group"))}</option>
      ${groups.map((x) => `<option value="${esc(x.id)}" ${x.id === pick ? "selected" : ""}>${esc([x.name, first(x.teacher_name), x.time_range].filter(Boolean).join(" · "))}</option>`).join("")}
    </select></label>
    ${c?.capacity && n >= c.capacity ? `<p class="desk-warn">${icon("bell", 15)} ${esc(t("desk_full", { a: n, c: c.capacity }))}</p>` : ""}
    ${levelFields(ctx, "da", pre ? { level: pre.placement.level, source: "test", summary: skillLine(ctx, pre.placement) } : {}, c?.teacher_name)}
    ${missingNote(ctx, "da")}
    <div class="grid2">
      <label for="da-fee">${esc(t("pay_fee"))} (DH)<input id="da-fee" data-p type="number" min="0" step="10" value="${esc(c?.price ?? "")}" dir="ltr"></label>
      <label for="da-date">${esc(t("pay_start"))}<input id="da-date" data-p type="date" value="${todayISO()}"></label>
    </div>
    <label for="da-ins">${esc(t("desk_insurance_add"))} (DH)<input id="da-ins" data-p type="number" min="0" step="10" placeholder="–" dir="ltr"></label>
    <label for="da-note">${esc(t("desk_note"))}<textarea id="da-note" data-p rows="2" maxlength="500"></textarea></label>
    <label class="inline" for="da-paid"><input id="da-paid" data-p type="checkbox" checked> ${esc(t("pay_paid_first"))}</label>
    ${promoBox(ctx, "new", S.ui.deskPromo?.key === "new" ? S.ui.deskPromo : null)}
    ${S.ui.deskDup ? `<p class="desk-warn">${icon("bell", 15)} ${esc(t("desk_dup", { n: S.ui.deskDup }))}</p>` : ""}
    <button class="btn big" type="submit">${icon("check", 18)} ${esc(S.ui.deskDup ? t("desk_add_anyway") : t("add"))}</button>
  </form>`;
}

const BOOK_TITLES = ["Deutsch in Dakhla A1 Kursbuch", "Deutsch in Dakhla A1 Arbeitsbuch", "Deutsch in Dakhla A1.2 Arbeitsbuch"];
function saleForm(ctx) {
  const { t } = ctx;
  return `<form class="card stack desk-add" data-form="deskSale">
    <h3>${icon("book", 18)} ${esc(t("desk_sale"))}</h3>
    <label for="ds-kind">${esc(t("desk_kind"))}<select id="ds-kind" data-p>${["book", "insurance", "other"].map((k) => `<option value="${k}">${esc(t("ex_" + k))}</option>`).join("")}</select></label>
    <label for="ds-name">${esc(t("desk_what"))}<input id="ds-name" data-p required maxlength="120" list="ds-books" autocomplete="off" dir="auto"><datalist id="ds-books">${BOOK_TITLES.map((b) => `<option value="${b}">`).join("")}</datalist></label>
    <label for="ds-who">${esc(t("desk_who"))}<input id="ds-who" data-p maxlength="38" autocomplete="off"></label>
    <label for="ds-amt">${esc(t("desk_amount"))} (DH)<input id="ds-amt" data-p type="number" min="1" step="1" required dir="ltr"></label>
    <small class="muted">${esc(t("ex_no_share"))}</small>
    <button class="btn big" type="submit">${icon("check", 18)} ${esc(t("save"))}</button>
  </form>`;
}

function searchResults(ctx, d, q) {
  const { t } = ctx; const low = q.toLowerCase(); const num = digits(q);
  const people = d.students.filter((s) => nameHit(s.name, q) || (num.length >= 3 && digits(s.phone).includes(num))).slice(0, 30);
  const groups = activeCourses(d).filter((c) => [c.name, c.teacher_name, c.time_range].filter(Boolean).join(" ").toLowerCase().includes(low)).slice(0, 12);
  if (!people.length && !groups.length) return `<div class="empty"><p>${esc(t("no_results"))}</p></div>`;
  return `${groups.length ? `<div class="pay-courses">${groups.map((c) => groupCard(ctx, c, d)).join("")}</div>` : ""}${people.length ? list(ctx, people, d, true, "") : ""}`;
}

export function html(ctx) {
  const { t, S } = ctx;
  if (!ctx.hasPay()) return `<div class="page"><div class="empty">${icon("lock", 40)}<p>${esc(t("err_denied"))}</p></div></div>`;
  const d = S.data.pay;
  const head = `<div class="row spread wrap"><h1 class="page-title">${icon("home", 26)} ${esc(t("desk"))}</h1><small class="muted">${esc(new Date().toLocaleDateString(loc(), { weekday: "long", day: "numeric", month: "long" }))}</small></div>`;
  if (!d) return `<div class="page pay desk">${head}<div class="skeleton row-sk"></div><div class="skeleton row-sk"></div></div>`;
  const tab = S.ui.deskTab || "today"; const q = (S.ui.deskQ || "").trim();
  const unpaid = unpaidOf(d); const due = dueTodayOf(d); const today = groupsToday(d);
  const tile = (k, ic, c, n, l) => `<button class="tile ${c} ${tab === k && !q ? "on" : ""}" data-act="deskTab" data-k="${k}">${icon(ic, 20)}<b>${n}</b><small>${esc(l)}</small></button>`;
  let body;
  if (q) body = searchResults(ctx, d, q);
  else if (tab === "new") body = addForm(ctx, d);
  else if (tab === "sale") body = saleForm(ctx);
  else if (tab === "unpaid") { const grace = Number(d.grace ?? 5); const none = unpaid.filter((s) => !s.next_payday).length; const over = unpaid.filter((s) => s.next_payday && daysUntil(s.next_payday) < -grace).length;
    body = `<p class="muted small">${esc(t("desk_breakdown", { a: over, b: unpaid.length - over - none, c: none }))}</p>` + list(ctx, unpaid, d, true, t("pay_all_good")); }
  else if (tab === "groups") body = S.ui.deskGroup ? groupView(ctx, d) : `<div class="pay-courses">${[...activeCourses(d)].sort((a, b) => (hasClassToday(b) - hasClassToday(a)) || a.name.localeCompare(b.name)).map((c) => groupCard(ctx, c, d)).join("")}</div>`;
  else body = `
    <h3 class="desk-h">${icon("wallet", 18)} ${esc(t("desk_due_today"))}</h3>
    ${list(ctx, due, d, true, t("desk_none_today"))}
    <h3 class="desk-h">${icon("school", 18)} ${esc(t("desk_groups_today"))}</h3>
    ${today.length ? `<div class="pay-courses">${today.map((c) => groupCard(ctx, c, d, true)).join("")}</div>` : `<div class="empty"><p>${esc(t("desk_no_class"))}</p></div>`}`;
  return `
  <div class="page pay desk">
    ${head}
    ${S.ui.deskUndo ? `<div class="card row wrap spread rc-bar"><span>${icon("check", 16)} ${esc(t("desk_undo_q", { n: S.ui.deskUndo.name, a: money(S.ui.deskUndo.amount) }))}</span><span class="row"><button class="btn ghost sm" data-act="deskUndo">${esc(t("desk_undo"))}</button><button class="icon-btn" data-act="deskUndoClose" aria-label="${esc(t("cancel"))}">${icon("close", 18)}</button></span></div>` : ""}
    <input id="desk-q" class="pay-search" data-p data-input="deskQ" type="search" placeholder="${esc(t("desk_search"))}" value="${esc(S.ui.deskQ || "")}" autocomplete="off">
    <div class="desk-acts"><button class="btn big" data-act="deskNew" data-id="">${icon("plus", 20)} ${esc(t("desk_new"))}</button><button class="btn big ghost" data-act="deskTab" data-k="sale">${icon("book", 20)} ${esc(t("desk_sale"))}</button></div>
    <div class="row wrap desk-quick"><button class="btn ghost" data-act="deskGo" data-k="leads">${icon("users", 18)} ${esc(t("pay_tab_leads"))}${S.leadBadge ? ` <i class="count red">${S.leadBadge}</i>` : ""}</button><button class="btn ghost" data-act="deskGo" data-k="absent">${icon("user", 18)} ${esc(t("pay_tab_absent"))}</button><button class="btn ghost" data-act="deskGo" data-k="cash">${icon("wallet", 18)} ${esc(t("pay_tab_cash"))}</button><a class="btn ghost" href="#calls">📞 ${esc(t("cl_title"))}</a><a class="btn ghost" href="#pay">${icon("school", 18)} ${esc(t("desk_office"))}</a></div>
    <div class="tiles">
      ${tile("today", "calendar", "gold", due.length, t("desk_today"))}
      ${tile("unpaid", "bell", "red", unpaid.length, t("desk_unpaid"))}
      ${tile("groups", "school", "", today.length + " / " + activeCourses(d).length, t("desk_groups"))}
    </div>
    ${doneBar(ctx)}
    ${inviteBar(ctx)}
    ${q ? "" : dueCard(ctx, "desk")}
    ${body}
  </div>`;
}

// Versicherung: als Einnahme buchen (Kasse, kein Lehrer-Anteil) und bei der Person vermerken
async function bookInsurance(ctx, s, amount) {
  await ctx.act(async () => { await ctx.api.addExtra({ kind: "insurance", name: s.name, amount: Number(amount), student_id: s.id, paid_on: todayISO() }); await ctx.api.payDetails(s.id, { insurance: String(amount) }); });
  s.insurance = String(amount);
}

const armOr = (ctx, key) => { if (ctx.S.ui.deskArm === key) { ctx.S.ui.deskArm = null; return true; } ctx.S.ui.deskArm = key; ctx.render(); setTimeout(() => { if (ctx.S.ui.deskArm === key) { ctx.S.ui.deskArm = null; ctx.render(); } }, 5000); return false; };

async function tell(ctx, c, students) {
  const { t, api } = ctx; const text = tellText(c, students); const who = teacherOf(ctx, c);
  if (who) {
    await ctx.act(async () => { const conv = await api.startDirect(who.id); await api.sendMessage(conv, text); }, t("desk_sent", { n: first(c.teacher_name) }));
  } else {
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  }
  const note = t("desk_told", { d: dmy(todayISO()).slice(0, 5) });
  students.forEach((s) => api.payNote(s.id, note).then(() => { s.whatsapp_note = note; ctx.render(); }).catch(() => {}));
}

export const actions = {
  // Wieder aktiv ohne Zahlung: Wer lange weg war, zahlt ab heute (erscheint sofort bei "Heute zahlen", rutscht nicht durch).
  deskActivate: once(async (ctx, el) => {
    const d = ctx.S.data.pay; const s = d.students.find((x) => x.id === el.dataset.id); if (!s) return;
    const patch = { active: true }; if (!s.next_payday || s.next_payday < todayISO()) patch.next_payday = todayISO();
    await ctx.act(() => ctx.api.payDetails(s.id, patch), ctx.t("desk_reactivated", { d: dmy(patch.next_payday || s.next_payday) }));
    Object.assign(s, patch); ctx.render();
  }),
  deskGo(ctx, el) { const k = el.dataset.k; ctx.S.ui.payTab = k; if (k === "cash") ctx.S.data.cash = null; else if (k === "absent") ctx.S.data.absent = null; else ctx.S.data.leads = null; if (location.hash === "#pay") ctx.render(); else location.hash = "#pay"; },
  ...payActions,
  ...examActions,
  ...inviteActions,
  deskQ(ctx, el) { ctx.S.ui.deskQ = el.value; ctx.render(); },
  deskTab(ctx, el) { Object.assign(ctx.S.ui, { deskTab: el.dataset.k, deskQ: "", deskGroup: null, deskDate: null, deskPay: null, deskNote: null }); const q = document.getElementById("desk-q"); if (q) q.value = ""; ctx.render(); },
  deskOpen(ctx, el) { Object.assign(ctx.S.ui, { deskTab: "groups", deskGroup: el.dataset.id || null, deskQ: "", deskDate: null }); const q = document.getElementById("desk-q"); if (q) q.value = ""; window.scrollTo(0, 0); ctx.render(); },
  deskNew(ctx, el) { Object.assign(ctx.S.ui, { deskTab: "new", deskPick: el.dataset.id || "", deskQ: "", deskDup: null }); const q = document.getElementById("desk-q"); if (q) q.value = ""; window.scrollTo(0, 0); ctx.render(); },
  deskDate(ctx, el) { Object.assign(ctx.S.ui, { deskDate: el.dataset.id || null, deskPay: null, deskNote: null, payMove: null }); ctx.render(); },
  deskNote(ctx, el) { Object.assign(ctx.S.ui, { deskNote: el.dataset.id || null, deskPay: null, deskDate: null, payMove: null }); ctx.render(); },
  deskPay(ctx, el) { Object.assign(ctx.S.ui, { deskPay: el.dataset.id || null, deskAmt: null, deskNote: null, deskDate: null, payMove: null, deskPromo: null }); ctx.render(); },
  // Code prüfen: bei einer Person mit Person (Endbetrag vom Server), bei „neue Person“ nur den Code + Gruppenpreis
  async deskPromoCheck(ctx, el) {
    const { S, t } = ctx; const key = el.dataset.id; const code = (document.getElementById("dpc-" + key)?.value || "").trim(); if (!code) return;
    const res = await ctx.act(() => ctx.api.promoCheck(code, key === "new" ? null : key));
    if (key === "new" && res.status !== "unknown") {
      const c = S.data.pay.courses.find((x) => x.id === document.getElementById("da-group")?.value); const feeV = document.getElementById("da-fee")?.value;
      const fee = feeV === "" || feeV == null ? Number(c?.price) || 0 : Number(feeV);
      const ids = res.campaign.course_ids; const disc = Math.min(Number(res.campaign.discount), fee);
      const lg = res.campaign.lang; const langOk = !lg || String(c?.language || "").toLowerCase().startsWith({ en: "engl", fr: "fran", de: "deut" }[lg]);
      const kid = /kids|enfant|أطفال/i.test(c?.name || "");
      res.why = res.status !== "valid" ? res.status : !c || !langOk ? "course" : kid ? "kids" : ids && !ids.includes(c.id) ? "course" : fee <= 0 ? "no_price" : null;
      Object.assign(res, { eligible: res.why === null, original: fee, discount: disc, final: fee - disc });
    }
    S.ui.deskPromo = { key, code: res.code || code, res }; ctx.render(); if (res.eligible) toast(t("pr_ok_hint"), "ok");
  },
  deskPromoClear(ctx) { ctx.S.ui.deskPromo = null; ctx.render(); },
  deskAmt(ctx, el) { ctx.S.ui.deskAmt = el.value; ctx.render(); },
  deskPaySave: once(async (ctx, f) => {
    const { S, t } = ctx; const d = S.data.pay; const s = d.students.find((x) => x.id === f.dataset.id); if (!s) return;
    const ins = f.querySelector(`#dv-${s.id}`).value.trim(); const insAmount = Number(ins) > 0 ? Number(ins) : 0;
    const pr = S.ui.deskPromo?.key === s.id && S.ui.deskPromo.res?.eligible ? S.ui.deskPromo : null;
    if (pr) {
      const story = !!f.querySelector(`#dps-${s.id}`)?.checked;
      if (pr.res.campaign.story_required && !story) { toast(t("pr_why_story_needed"), "bad"); return; }
      const r = await ctx.act(() => ctx.api.promoCheckout(s.id, pr.code, story, insAmount));
      d.income += Number(r.final) + insAmount; Object.assign(s, r.student); S.data.payReport = null; clearPayAtt(S);
      S.ui.deskUndo = { id: s.id, name: s.name, amount: Number(r.final), insAmount };
      Object.assign(S.ui, { deskPay: null, deskAmt: null, deskPromo: null });
      toast(t("pr_paid_ok", { a: money(r.final), o: money(r.original), d: money(r.discount) }), "ok"); ctx.render(); return;
    }
    const amount = Number(f.querySelector(`#dp-${s.id}`).value); if (!(amount > 0)) return;
    // Rückkehrer nach Pause: zuerst aktiv ab heute, sonst würde die Zahlung alte Monate abdecken.
    if (!s.active && (!s.next_payday || s.next_payday < todayISO())) { await ctx.act(() => ctx.api.payDetails(s.id, { active: true, next_payday: todayISO() })); Object.assign(s, { active: true, next_payday: todayISO() }); }
    const row = await ctx.act(() => ctx.api.payRecord(s.id, amount, insAmount));
    d.income += amount + insAmount; Object.assign(s, row); S.data.payReport = null; clearPayAtt(S); S.ui.deskUndo = { id: s.id, name: s.name, amount, insAmount };
    Object.assign(S.ui, { deskPay: null, deskAmt: null });
    toast(Number(s.part_paid) > 0 && daysUntil(s.next_payday) <= 0 ? t("desk_saved_part") : t("pay_saved", { d: dmy(s.next_payday) }), "ok"); ctx.render();
  }),
  deskUndo: once(async (ctx) => {
    const { S, t } = ctx; const u = S.ui.deskUndo; if (!u) return; const d = S.data.pay; const s = d.students.find((x) => x.id === u.id);
    const row = await ctx.act(() => ctx.api.payUndo(u.id), t("desk_undone")); Object.assign(s, row); d.income -= u.amount + (u.insAmount || 0); S.data.payReport = null; clearPayAtt(S); S.ui.deskUndo = null; ctx.render();
  }),
  deskUndoClose(ctx) { ctx.S.ui.deskUndo = null; ctx.render(); },
  deskSale: once(async (ctx, f) => {
    const v = (id) => f.querySelector("#" + id).value.trim(); const amount = Number(v("ds-amt")); if (!(amount > 0) || !v("ds-name")) return;
    const name = v("ds-name") + (v("ds-who") ? " · " + v("ds-who") : "");
    await ctx.act(() => ctx.api.addExtra({ kind: v("ds-kind"), name, amount, paid_on: todayISO() }), ctx.t("saved"));
    ctx.S.data.pay.income += amount; ctx.S.data.payReport = null; f.reset(); ctx.render();
  }),
  async deskNoteSave(ctx, f) {
    const d = ctx.S.data.pay; const s = d.students.find((x) => x.id === f.dataset.id); if (!s) return;
    const notes = f.querySelector("textarea").value.trim() || null;
    await ctx.act(() => ctx.api.payDetails(s.id, { notes }), ctx.t("saved"));
    s.notes = notes; ctx.S.ui.deskNote = null; ctx.render();
  },
  deskPick(ctx, el) {
    ctx.S.ui.deskPick = el.value; const c = ctx.S.data.pay.courses.find((x) => x.id === el.value);
    const fee = document.getElementById("da-fee"); if (fee) fee.value = c?.price ?? "";
    ctx.render();
  },
  async deskDateSave(ctx, f) {
    const d = ctx.S.data.pay; const s = d.students.find((x) => x.id === f.dataset.id); if (!s) return;
    const date = f.querySelector("input[type=date]").value; if (!date) return;
    await ctx.act(() => ctx.api.paySetDate(s.id, date), ctx.t("saved"));
    s.next_payday = date; clearPayAtt(ctx.S); ctx.S.ui.deskDate = null; ctx.render();
  },
  async deskTell(ctx, el) {
    if (!armOr(ctx, "t" + el.dataset.id)) return;
    const d = ctx.S.data.pay; const s = d.students.find((x) => x.id === el.dataset.id); const c = courseOf(d, s);
    await tell(ctx, c, [s]); ctx.render();
  },
  async deskTellAll(ctx, el) {
    if (!armOr(ctx, "g" + el.dataset.id)) return;
    const d = ctx.S.data.pay; const c = d.courses.find((x) => x.id === el.dataset.id);
    await tell(ctx, c, d.students.filter((s) => s.active && s.course_id === c.id && s.next_payday && daysUntil(s.next_payday) < 0)); ctx.render();
  },
  deskAdd: once(async (ctx, f) => {
    const { S, t } = ctx; const d = S.data.pay; const v = (id) => f.querySelector("#" + id).value.trim();
    const name = v("da-name"); if (!name) return; const phone = digits(v("da-phone"));
    const dup = d.students.find((s) => s.name.toLowerCase() === name.toLowerCase() || (phone.length >= 8 && digits(s.phone).endsWith(phone.slice(-8))));
    const sig = dup ? `${dup.name}${courseOf(d, dup) ? " (" + courseOf(d, dup).name + ")" : ""}` : null;
    if (dup && S.ui.deskDup !== sig) { S.ui.deskDup = sig; ctx.render(); return; }
    const lvl = readLevel(ctx, f, "da"); if (!lvl) return;
    const course_id = v("da-group") || null; const c = d.courses.find((x) => x.id === course_id);
    const fee = v("da-fee") === "" ? Number(c?.price) || null : Number(v("da-fee"));
    const pr = S.ui.deskPromo?.key === "new" && S.ui.deskPromo.res?.eligible ? S.ui.deskPromo : null;
    const story = !!f.querySelector("#dps-new")?.checked;
    if (pr && pr.res.campaign.story_required && !story) { toast(t("pr_why_story_needed"), "bad"); return; }
    // Mit Code: erst eintragen (noch nicht bezahlt), dann bezahlt der Server den ersten Monat mit Abzug
    const paid = f.querySelector("#da-paid").checked && !pr;
    let row = await ctx.act(() => ctx.api.payAddStudent({ name, phone: v("da-phone") || null, course_id, monthly_fee: fee, start: v("da-date") || todayISO(), paid, insurance: v("da-ins") || null, notes: v("da-note") || null, ...lvl }), t("desk_added", { n: name }));
    if (pr) {
      try {
        const r = await ctx.act(() => ctx.api.promoCheckout(row.id, pr.code, story, 0));
        row = { ...row, ...r.student }; d.income += Number(r.final); S.ui.deskPromo = null;
        S.ui.deskUndo = { id: row.id, name: row.name, amount: Number(r.final), insAmount: 0 };
        toast(t("pr_paid_ok", { a: money(r.final), o: money(r.original), d: money(r.discount) }), "ok");
      } catch (e) { toast(t("pr_added_unpaid"), "bad"); S.ui.deskPromo = null; }
    }
    const test = S.ui.deskTest && (S.data.leads || []).find((l) => l.id === S.ui.deskTest);
    if (test) { await ctx.api.updateLead(test.id, { status: "enrolled", registry_student_id: row.id }).catch(() => {}); test.status = "enrolled"; }
    d.students.push(row); if (paid) d.income += Number(fee || 0);
    if (Number(v("da-ins")) > 0) { await bookInsurance(ctx, row, v("da-ins")); d.income += Number(v("da-ins")); }
    S.ui.deskDup = null; S.ui.deskPick = ""; S.ui.deskTest = null; f.reset(); ctx.render();
    if (!lvl.level && course_id) { await sendAccess(ctx, course_id, name, phone, { course: c?.name || "" }); delete S.data.examsDue; loadDue(ctx); }
  }),
  // Zugang + Test per WhatsApp für genau diese Person (Kind → Eltern, Erwachsen → Person)
  async deskTest(ctx, el) {
    const d = ctx.S.data.pay; const s = d.students.find((x) => x.id === el.dataset.id); if (!s) return;
    const c = courseOf(d, s); await sendAccess(ctx, s.course_id, s.name, s.phone, { ...s, course: c?.name || "" }); scrollTo(0, 0);
  },
  deskUseTest(ctx, el) {
    const { S } = ctx; S.ui.deskTest = S.ui.deskTest === el.dataset.id ? null : el.dataset.id; S.ui.lvlMissing = null; ctx.render();
    const l = (S.data.leads || []).find((x) => x.id === S.ui.deskTest); const set = (id, v) => { const e = document.getElementById(id); if (e) e.value = v; };
    if (l) { set("da-name", l.name || ""); set("da-phone", l.phone || ""); set("da-level", l.placement?.level || ""); set("da-lsrc", "test"); }
    document.getElementById("da-name")?.scrollIntoView({ block: "center" });
  },
};
