// Büro-Reiter: Anfragen (Interessenten) und Kasse / Tagesabschluss, dazu Quittungen.
// Teil der Seite "Zahlungen" (pay.js). Nur für Personen mit Zugriff auf die Schul-Tabelle.
import { esc, icon, avatar, todayISO, loc, toast, once } from "../ui.js";
import { levelFields, readLevel, missingNote, skillLine } from "./placement-field.js";
import { absentMsg } from "./student-msg.js";

const STATUS = [["new", "red"], ["contacted", "gold"], ["trial", "navy"], ["waitlist", "gold"], ["enrolled", "green"], ["lost", "outline"]];
const SOURCES = ["web", "phone", "walkin", "instagram", "whatsapp", "other"];
const LANGS = ["Deutsch", "English", "Français", "Español", "العربية"];
const dmy = (iso) => iso ? iso.slice(8, 10) + "." + iso.slice(5, 7) + "." + iso.slice(0, 4) : "";
const money = (v) => (Number(v) || 0).toLocaleString(loc(), { maximumFractionDigits: 0 });
const time = (ts) => new Date(ts).toLocaleTimeString(loc(), { hour: "2-digit", minute: "2-digit" });
function intlPhone(p) {
  let d = String(p || "").replace(/\D/g, ""); if (!d) return "";
  if (d.startsWith("00")) d = d.slice(2);
  if (d.length === 10 && d.startsWith("0")) d = "212" + d.slice(1);
  else if (d.length === 9 && /^[5-7]/.test(d)) d = "212" + d;
  return d;
}
export const contactUrl = () => new URL("kontakt.html", location.href.split("#")[0]).href;

export function loadLeads(ctx) { return ctx.load("leads", () => ctx.api.leads()).then((l) => { if (l) { ctx.S.leadBadge = l.filter((x) => x.status === "new").length; ctx.render(); } }); }
export function loadCash(ctx) {
  const day = ctx.S.ui.cashDay || todayISO();
  if (!ctx.S.data.staffNames) ctx.load("staffNames", () => ctx.api.staffNames());
  return ctx.load("cash", () => ctx.api.cashDay(day));
}

// ======================= Anfragen =======================
function leadCard(ctx, l, d) {
  const { t, S } = ctx; const ph = intlPhone(l.phone); const open = S.ui.leadOpen === l.id; const enrolling = S.ui.leadEnroll === l.id;
  const st = STATUS.find(([k]) => k === l.status) || STATUS[0];
  return `
  <div class="card lead-card st-${l.status}">
    <div class="row spread">
      <div class="row">${avatar(l.name, "student", 40)}<div><b>${esc(l.name)}</b><br><small class="muted">${esc([l.course_lang, l.level, l.for_whom && t("for_" + l.for_whom) !== "for_" + l.for_whom ? t("for_" + l.for_whom) : l.for_whom, l.pref_time].filter(Boolean).join(" · ") || "–")}</small></div></div>
      <span class="pill ${st[1]}">${esc(t("ls_" + l.status))}</span>
    </div>
    ${l.message ? `<p class="lead-msg">${esc(l.message)}</p>` : ""}
    ${l.course_id ? `<small>${icon("school", 12)} ${esc((d?.courses || []).find((c) => c.id === l.course_id)?.name || "")}</small>` : ""}
    <small class="muted">${icon("calendar", 12)} ${esc(dmy(l.created_at.slice(0, 10)))} ${esc(time(l.created_at))} · ${esc(t("src_" + l.source))}${l.trial_date ? ` · ${esc(t("lead_trial_on", { d: dmy(l.trial_date) }))}` : ""}</small>
    ${l.notes && !open ? `<small>${icon("edit", 12)} ${esc(l.notes)}</small>` : ""}
    <div class="row wrap pay-btns">
      ${ph ? `<a class="btn ghost sm" href="https://wa.me/${ph}?text=${encodeURIComponent(ctx.tIn(waL(), "lead_wa_msg", { n: l.name.split(" ")[0] }))}" target="_blank" rel="noopener" data-act="leadContacted" data-id="${esc(l.id)}">${icon("chat", 16)} WhatsApp</a><a class="btn ghost sm" href="tel:+${ph}">${icon("phone", 16)}</a>` : ""}
      ${ph && l.promo_code ? `<a class="btn sm gift-remind" href="https://wa.me/${ph}?text=${encodeURIComponent(ctx.tIn("ar", "lead_gift_msg", { n: l.name.split(" ")[0], a: l.promo_discount, c: l.promo_code, d: dmy(l.promo_until || "") }))}" target="_blank" rel="noopener" data-act="leadContacted" data-id="${esc(l.id)}">${icon("gift", 16)} ${esc(t("lead_gift_remind"))}</a>` : ""}
      <button class="btn ghost sm" data-act="leadOpen" data-id="${esc(l.id)}">${icon("edit", 16)} ${esc(t("lead_edit"))}</button>
      ${l.status !== "enrolled" ? `<button class="btn green-btn sm" data-act="leadEnroll" data-id="${esc(l.id)}">${icon("plus", 16)} ${esc(t("lead_enroll"))}</button>` : ""}
    </div>
    ${open ? `<form class="stack lead-edit" data-form="leadSave" data-id="${esc(l.id)}">
      <div class="grid3">
        <label for="le-status">${esc(t("lead_status"))}<select id="le-status" data-p>${STATUS.map(([k]) => `<option value="${k}" ${l.status === k ? "selected" : ""}>${esc(t("ls_" + k))}</option>`).join("")}</select></label>
        <label for="le-trial">${esc(t("lead_trial"))}<input id="le-trial" data-p type="date" value="${esc(l.trial_date || "")}"></label>
        <label for="le-phone">${esc(t("pay_phone"))}<input id="le-phone" data-p type="tel" value="${esc(l.phone || "")}" maxlength="30"></label>
        <label for="le-course">${esc(t("lead_course"))}<select id="le-course" data-p><option value="">–</option>${(d?.courses || []).filter((c) => c.active !== false).map((c) => `<option value="${c.id}" ${l.course_id === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>
      </div>
      <label for="le-notes">${esc(t("pay_note_lbl"))}<textarea id="le-notes" data-p maxlength="600" rows="2">${esc(l.notes || "")}</textarea></label>
      <div class="row"><button class="btn sm" type="submit">${icon("check", 15)} ${esc(t("save"))}</button><button class="btn ghost sm danger" type="button" data-act="leadDelete" data-id="${esc(l.id)}">${icon(S.ui.armed === "lead" + l.id ? "check" : "trash", 15)} ${esc(t("delete"))}</button></div>
    </form>` : ""}
    ${enrolling ? `<form class="stack lead-edit" data-form="leadEnrollSave" data-id="${esc(l.id)}">
      <b>${esc(t("lead_enroll_title", { n: l.name }))}</b>
      <div class="grid3">
        <label for="lx-course">${esc(t("c_group_lbl"))}<select id="lx-course" data-p data-change="leadCourse" required><option value="">–</option>${(d?.courses || []).filter((c) => c.active !== false).map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select></label>
        <label for="lx-fee">${esc(t("pay_fee"))} (DH)<input id="lx-fee" data-p type="number" min="0" step="10"></label>
        <label for="lx-date">${esc(t("pay_start"))}<input id="lx-date" data-p type="date" value="${todayISO()}"></label>
        <label for="lx-ins">${esc(t("desk_insurance_add"))} (DH)<input id="lx-ins" data-p type="number" min="0" step="10" placeholder="–" dir="ltr"></label>
      </div>
      ${levelFields(ctx, "lx", { level: l.placement?.level || (["A0", "A1", "A2", "B1", "B2", "C1", "C2"].includes(l.level) ? l.level : ""), source: l.placement ? "test" : "oral", summary: skillLine(ctx, l.placement) })}
      ${missingNote(ctx, "lx")}
      <label class="inline" for="lx-paid"><input id="lx-paid" data-p type="checkbox" checked> ${esc(t("pay_paid_first"))}</label>
      <div class="row"><button class="btn green-btn sm" type="submit">${icon("check", 15)} ${esc(t("lead_enroll"))}</button><button class="btn ghost sm" type="button" data-act="leadEnroll" data-id="">${esc(t("cancel"))}</button></div>
    </form>` : ""}
  </div>`;
}

export function leadsTab(ctx) {
  const { t, S } = ctx; const list = S.data.leads; const d = S.data.pay;
  if (!list) return `<div class="skeleton row-sk"></div><div class="skeleton row-sk"></div>`;
  const f = S.ui.leadF || "open";
  const shown = list.filter((l) => f === "all" || (f === "open" ? !["enrolled", "lost"].includes(l.status) : l.status === f));
  const cnt = (k) => list.filter((l) => l.status === k).length;
  return `
    <div class="card row wrap spread lead-link">
      <span><b>${icon("send", 16)} ${esc(t("lead_form_title"))}</b><br><small class="muted">${esc(t("lead_form_hint"))}</small><br><code dir="ltr">${esc(contactUrl())}</code></span>
      <span class="row wrap"><button class="btn ghost sm" data-act="leadCopyLink">${icon("letter", 15)} ${esc(t("copy"))}</button><a class="btn ghost sm" href="${esc(contactUrl())}" target="_blank" rel="noopener">${icon("back", 15, "fwd")} ${esc(t("lead_open_form"))}</a><a class="btn ghost sm" href="plakat.html" target="_blank" rel="noopener">${icon("download", 15)} ${esc(t("lead_poster"))}</a></span>
    </div>
    <div class="chips">${[["open", t("lead_f_open"), list.filter((l) => !["enrolled", "lost"].includes(l.status)).length], ...STATUS.map(([k]) => [k, t("ls_" + k), cnt(k)]), ["all", t("pay_all"), list.length]].map(([k, l, n]) => `<button class="chip ${f === k ? "on" : ""}" data-act="leadF" data-k="${k}">${esc(l)} <i class="count">${n}</i></button>`).join("")}</div>
    <details class="card pay-add" ${S.ui.leadAddOpen ? "open" : ""}>
      <summary>${icon("plus", 16)} ${esc(t("lead_add"))}</summary>
      <form class="stack" data-form="leadAdd">
        <div class="grid3">
          <label for="la-name">${esc(t("name"))}<input id="la-name" data-p required maxlength="80"></label>
          <label for="la-phone">${esc(t("pay_phone"))}<input id="la-phone" data-p type="tel" maxlength="30"></label>
          <label for="la-src">${esc(t("lead_source"))}<select id="la-src" data-p>${SOURCES.filter((s) => s !== "web").map((s) => `<option value="${s}">${esc(t("src_" + s))}</option>`).join("")}</select></label>
          <label for="la-lang">${esc(t("lead_lang"))}<select id="la-lang" data-p><option value="">–</option>${LANGS.map((x) => `<option>${esc(x)}</option>`).join("")}</select></label>
          <label for="la-level">${esc(t("lead_level"))}<select id="la-level" data-p><option value="">–</option>${["A0", "A1", "A2", "B1", "B2", "C1"].map((x) => `<option>${x}</option>`).join("")}</select></label>
          <label for="la-for">${esc(t("lead_for"))}<select id="la-for" data-p><option value="">–</option><option value="kid">${esc(t("for_kid"))}</option><option value="adult">${esc(t("for_adult"))}</option></select></label>
        </div>
        <label for="la-time">${esc(t("lead_time"))}<input id="la-time" data-p maxlength="60"></label>
        <label for="la-notes">${esc(t("pay_note_lbl"))}<textarea id="la-notes" data-p maxlength="600" rows="2"></textarea></label>
        <button class="btn" type="submit">${icon("plus", 16)} ${esc(t("add"))}</button>
      </form>
    </details>
    ${shown.length ? `<div class="stack">${shown.map((l) => leadCard(ctx, l, d)).join("")}</div>` : `<div class="empty">${icon("users", 40)}<p>${esc(t("lead_none"))}</p></div>`}`;
}

// ======================= Kasse / Tagesabschluss =======================
// Kassenbuch: Kassenstand, Ausgabe/Entnahme, Zählung, Anfangsbestand.
const signed = (v) => (Number(v) > 0 ? "+" : "") + money(v);
function cashBook(ctx, c, day) {
  const { t, S } = ctx; const st = c.status; const fin = !!S.me.can_finance; const form = S.ui.cashForm;
  const openForm = () => `<form class="card stack" data-form="cashOpen">
      <b>${icon("lock", 16)} ${esc(t("cash_open_title"))}</b><p class="muted small">${esc(t("cash_open_hint"))}</p>
      <label class="stack small" for="cs-amt">${esc(t("cash_open_amt"))}<input id="cs-amt" data-p type="number" min="0" step="1" inputmode="numeric" required value="${st.opening ? Number(st.opening.amount) : ""}"></label>
      <label class="stack small" for="cs-day">${esc(t("cash_open_day"))}<input id="cs-day" data-p type="date" max="${todayISO()}" required value="${st.opening ? st.opening.day : todayISO()}"></label>
      <button class="btn green-btn" type="submit">${icon("check", 16)} ${esc(t("save"))}</button></form>`;
  const kinds = ["salary", "rent", "owner", "other"];
  return `
    ${st.opening && !fin ? "" : st.opening ? `<div class="card stack cash-now">
      <small class="muted">${esc(t("cash_now"))}</small>
      <b class="cash-big" dir="ltr">${money(st.balance)} DH</b>
      <small class="muted">${esc(t("cash_since", { d: dmy(st.opening.day), a: money(st.opening.amount) }))}</small>
      ${Number(st.balance) < 0 ? `<p class="desk-warn">${icon("bell", 15)} ${esc(t("cash_negative"))}</p>` : ""}
    </div>` : fin ? openForm() : ""}
    <div class="row wrap">
      <button class="btn ${form === "out" ? "" : "ghost"}" data-act="cashForm" data-k="out">${icon("wallet", 16)} ${esc(t("cash_out_btn"))}</button>
      ${st.opening ? `<button class="btn ${form === "count" ? "" : "ghost"}" data-act="cashForm" data-k="count">${icon("check", 16)} ${esc(t("cash_count_btn"))}</button>` : ""}
      ${st.opening && fin ? `<button class="link-btn" data-act="cashForm" data-k="open">${esc(t("cash_open_edit"))}</button>` : ""}
    </div>
    ${form === "open" && st.opening && fin ? openForm() : ""}
    ${form === "out" ? `<form class="card stack" data-form="cashOut">
      <b>${esc(t("cash_out_btn"))} · <span dir="ltr">${esc(dmy(day))}</span></b>
      <label class="stack small" for="co-amt">${esc(t("cash_amount"))}<input id="co-amt" data-p type="number" min="1" step="1" inputmode="numeric" required></label>
      <label class="stack small" for="co-kind">${esc(t("cash_kind"))}<select id="co-kind" data-p>${kinds.map((k) => `<option value="${k}">${esc(t("cash_k_" + k))}</option>`).join("")}</select></label>
      <label class="stack small" for="co-who">${esc(t("cash_who"))}<input id="co-who" data-p maxlength="80" required autocomplete="off"></label>
      <label class="stack small" for="co-why">${esc(t("cash_why"))}<input id="co-why" data-p maxlength="300" autocomplete="off"></label>
      <button class="btn green-btn" type="submit">${icon("check", 16)} ${esc(t("save"))}</button></form>` : ""}
    ${form === "count" && st.opening ? `<form class="card stack" data-form="cashCount">
      <b>${esc(t("cash_count_btn"))}</b>
      <label class="stack small" for="cn-amt">${esc(t("cash_counted_lbl"))}<input id="cn-amt" data-p type="number" min="0" step="1" inputmode="numeric" required></label>
      <label class="stack small" for="cn-why">${esc(t("cash_why"))}<input id="cn-why" data-p maxlength="300" autocomplete="off"></label>
      <button class="btn green-btn" type="submit">${icon("check", 16)} ${esc(t("save"))}</button></form>` : ""}`;
}
// Rezeption: nur die Ausgaben des Tages, keine Summen, kein Kassenstand
function cashOutOnly(ctx, c) {
  const { t, S } = ctx; const st = c.status; const mine = st.movements.filter((m) => m.created_by === S.me.id);
  if (!mine.length) return "";
  return `<div class="card stack"><b>${esc(t("cash_out_title"))}</b>${mine.map((m) => { const can = !m.voided_at && Date.now() - new Date(m.created_at).getTime() < 864e5; return `<div class="row spread cash-cl ${m.voided_at ? "cash-void" : ""}"><span><b>${esc(t("cash_k_" + m.kind))}</b> · ${esc(m.taken_by)}${m.reason ? `<br><small class="muted">${esc(m.reason)}</small>` : ""}</span><span class="row"><b dir="ltr">−${money(m.amount)} DH</b>${can ? `<button class="icon-btn" data-act="cashVoid" data-id="${esc(m.id)}" aria-label="${esc(t("delete"))}">${icon(S.ui.armed === "cv" + m.id ? "check" : "trash", 16)}</button>` : ""}</span></div>`; }).join("")}</div>`;
}
function cashDayBlock(ctx, c, day, names, people, sum) {
  const { t, S } = ctx; const st = c.status; const fin = !!S.me.can_finance;
  const dayCount = st.counts.find((x) => todayISO(new Date(x.created_at)) === day);
  const open = people.filter((u) => u && c.payments.some((p) => p.created_by === u && p.method === "cash") && !c.closings.some((x) => x.day === day && x.user_id === u));
  const diffPill = (x) => { const d = Number(x.counted) - Number(x.expected); return d === 0 ? `<span class="pill green">${icon("check", 12)} ${esc(t("cash_diff_ok"))}</span>` : `<span class="pill red" dir="ltr">${signed(d)} DH</span>`; };
  return `
    <div class="card stack">
      <b>${esc(t("cash_out_title"))}</b>
      ${st.movements.length ? st.movements.map((m) => { const can = !m.voided_at && (fin || (m.created_by === S.me.id && Date.now() - new Date(m.created_at).getTime() < 864e5)); return `<div class="row spread cash-cl ${m.voided_at ? "cash-void" : ""}"><span><b>${esc(t("cash_k_" + m.kind))}</b> · ${esc(m.taken_by)}<br><small class="muted">${esc(time(m.created_at))} · ${esc(names[m.created_by] || t("cash_unknown"))}${m.reason ? " · " + esc(m.reason) : ""}${m.voided_at ? " · " + esc(t("cash_voided")) : ""}</small></span><span class="row"><b dir="ltr">−${money(m.amount)} DH</b>${can ? `<button class="icon-btn subtle" data-act="cashVoid" data-id="${esc(m.id)}" aria-label="${esc(t("delete"))}">${icon(S.ui.armed === "cv" + m.id ? "check" : "trash", 16)}</button>` : ""}</span></div>`; }).join("") : `<p class="muted">${esc(t("cash_out_none"))}</p>`}
    </div>
    ${st.opening && st.counts.length ? `<div class="card stack"><b>${esc(t("cash_counts_title"))}</b>${st.counts.slice(0, 5).map((x) => `<div class="row spread cash-cl"><span><b dir="ltr">${esc(dmy(todayISO(new Date(x.created_at))))} ${esc(time(x.created_at))}</b> · ${esc(names[x.created_by] || t("cash_unknown"))}<br><small class="muted">${esc(t("cash_count_line", { a: money(x.counted), b: money(x.expected) }))}${x.note ? " · " + esc(x.note) : ""}</small></span>${diffPill(x)}</div>`).join("")}</div>` : ""}
    <div class="card stack">
      <b>${icon("chart", 16)} ${esc(t("cash_owner_title"))}</b>
      <div class="row spread"><span>${esc(t("cash_cash"))}</span><b dir="ltr">${money(st.day_in)} DH</b></div>
      <div class="row spread"><span>${esc(t("cash_day_out"))}</span><b dir="ltr">${Number(st.day_out) > 0 ? "−" : ""}${money(st.day_out)} DH</b></div>
      <div class="row spread"><span>${esc(t("cash_day_net"))}</span><b dir="ltr">${signed(Number(st.day_in) - Number(st.day_out))} DH</b></div>
      ${st.day_end !== null ? `<div class="row spread"><span>${esc(t("cash_day_end"))}</span><b dir="ltr">${money(st.day_end)} DH</b></div>` : ""}
      ${dayCount ? `<div class="row spread"><span>${esc(t("cash_day_count"))}</span>${diffPill(dayCount)}</div>` : ""}
      ${people.length ? (open.length ? `<p class="desk-warn">${icon("bell", 15)} ${esc(t("cash_not_closed", { a: open.map((u) => names[u] || t("cash_unknown")).join(", ") }))}</p>` : `<p class="muted small">${esc(t("cash_all_closed"))}</p>`) : ""}
    </div>`;
}

export function cashTab(ctx) {
  const { t, S } = ctx; const c = S.data.cash; const fin = !!S.me.can_finance; const day = fin ? (S.ui.cashDay || todayISO()) : todayISO();
  const names = Object.fromEntries((S.data.staffNames || []).map((x) => [x.id, x.display_name]));
  const stu = Object.fromEntries((S.data.pay?.students || []).map((x) => [x.id, x.name]));
  if (!c) return `<div class="skeleton row-sk"></div>`;
  const sum = (arr, cash) => arr.filter((p) => (p.method === "cash") === cash).reduce((s, p) => s + Number(p.amount), 0);
  const mine = c.payments.filter((p) => p.created_by === S.me.id);
  const myClosing = c.closings.find((x) => x.day === day && x.user_id === S.me.id);
  const people = [...new Set(c.payments.map((p) => p.created_by || ""))];
  return `
    ${cashBook(ctx, c, day)}
    <div class="row wrap spread">
      ${fin ? "" : `<b>${esc(t("cash_today_only"))} · <span dir="ltr">${esc(dmy(day))}</span></b>`}${!fin ? "" : `<label class="row small" for="cash-day">${esc(t("cash_day"))} <input id="cash-day" type="date" value="${day}" max="${todayISO()}" data-change="cashDay"></label>`}
    </div>
    <div class="tiles">
      <div class="tile green">${icon("wallet", 20)}<b>${money(sum(c.payments, true))} DH</b><small>${esc(t("cash_cash"))}</small></div>
      <div class="tile">${icon("chart", 20)}<b>${money(sum(c.payments, false))} DH</b><small>${esc(t("cash_other"))}</small></div>
      <div class="tile gold">${icon("check", 20)}<b>${c.payments.length}</b><small>${esc(t("cash_count"))}</small></div>
    </div>
    ${fin && people.length > 1 ? `<div class="card stack"><b>${esc(t("cash_by_person"))}</b>${people.map((u) => { const a = c.payments.filter((p) => (p.created_by || "") === u); return `<div class="row spread"><span>${esc(names[u] || t("cash_unknown"))}</span><span><b>${money(sum(a, true))} DH</b> ${esc(t("cash_cash_short"))} · ${a.length}</span></div>`; }).join("")}</div>` : ""}
    <div class="card pay-list">${c.payments.length ? c.payments.map((p) => `<div class="pay-row"><div class="pr-main"><span class="pill ${p.method === "cash" ? "green" : "outline"}">${esc(t("pay_m_" + p.method))}</span><div class="pr-text"><b>${esc(p.kind ? t("ex_" + p.kind) + " · " + p.name : stu[p.student_id] || "–")}</b><small class="muted">${esc(time(p.created_at))} · ${esc(names[p.created_by] || t("cash_unknown"))}${p.note ? " · " + esc(p.note) : ""}</small></div><b dir="ltr">${money(p.amount)} DH</b>${p.kind && (S.me.can_finance || (p.created_by === S.me.id && day === todayISO())) ? `<button class="icon-btn subtle" data-act="extraDel" data-id="${esc(p.id)}" aria-label="${esc(t("delete"))}">${icon(S.ui.armed === "ex" + p.id ? "check" : "trash", 16)}</button>` : ""}</div></div>`).join("") : `<p>${esc(t("cash_none"))}</p>`}</div>
    ${fin ? cashDayBlock(ctx, c, day, names, people, sum) : cashOutOnly(ctx, c)}
    <div class="card stack">
      <b>${icon("lock", 16)} ${esc(t("cash_close_title"))}</b>
      ${myClosing ? `<p>${esc(t("cash_closed_mine", { a: money(myClosing.cash_total) }))} ${myClosing.confirmed_at ? `<span class="pill green">${icon("check", 12)} ${esc(t("cash_confirmed"))}</span>` : `<span class="pill gold">${esc(t("cash_waiting"))}</span>`}</p>
           ${sum(mine, true) !== Number(myClosing.cash_total) ? `<p class="desk-warn">${icon("bell", 15)} ${esc(t("cash_changed", { a: money(sum(mine, true)) }))}</p>${myClosing.confirmed_at ? "" : `<form class="row wrap" data-form="cashClose"><input id="cc-note" data-p maxlength="300" placeholder="${esc(t("pay_note_lbl"))}" class="grow"><button class="btn sm" type="submit">${icon("check", 15)} ${esc(t("cash_update_btn"))}</button></form>`}` : ""}`
        : `<p class="muted small">${esc(t("cash_close_hint", { a: money(sum(mine, true)), n: mine.length }))}</p>
           <form class="row wrap" data-form="cashClose"><input id="cc-note" data-p maxlength="300" placeholder="${esc(t("pay_note_lbl"))}" class="grow"><button class="btn sm" type="submit" ${mine.length ? "" : "disabled"}>${icon("check", 15)} ${esc(t("cash_close_btn"))}</button></form>`}
    </div>
    <div class="card stack">
      <b>${esc(t("cash_history"))}</b>
      ${(fin ? c.closings : c.closings.filter((x) => x.user_id === S.me.id)).length ? (fin ? c.closings : c.closings.filter((x) => x.user_id === S.me.id)).map((x) => `<div class="row spread cash-cl"><span><b>${esc(dmy(x.day))}</b> · ${esc(names[x.user_id] || t("cash_unknown"))}<br><small class="muted">${esc(t("cash_cash"))}: <b dir="ltr">${money(x.cash_total)} DH</b> · ${esc(t("cash_other"))}: ${money(x.other_total)} DH · ${x.payments}${x.note ? " · " + esc(x.note) : ""}</small></span>
        ${x.confirmed_at ? `<span class="pill green">${icon("check", 12)} ${esc(t("cash_confirmed"))}</span>` : S.me.can_finance ? `<button class="btn green-btn sm" data-act="cashConfirm" data-id="${esc(x.id)}">${icon("check", 15)} ${esc(t("cash_confirm_btn"))}</button>` : `<span class="pill gold">${esc(t("cash_waiting"))}</span>`}</div>`).join("") : `<p class="muted">${esc(t("cash_no_history"))}</p>`}
    </div>`;
}

// ======================= Abwesenheiten =======================
// Morgens zeigt der Reiter den Vortag (Unterricht ist abends), ab 17 Uhr den heutigen Tag.
const waL = () => { try { return localStorage.getItem("glc-wa") || "ar"; } catch (e) { return "ar"; } };
const absDay = (ctx) => ctx.S.ui.absDay || (new Date().getHours() < 17 ? todayISO(new Date(Date.now() - 864e5)) : todayISO());
export function loadAbsent(ctx) { return ctx.load("absent", () => ctx.api.absenceReport(absDay(ctx))); }
export function absentTab(ctx) {
  const { t, S } = ctx; const r = S.data.absent; const day = absDay(ctx);
  const head = `<div class="row wrap spread"><label class="row small" for="abs-day">${esc(t("cash_day"))} <input id="abs-day" type="date" value="${day}" max="${todayISO()}" data-change="absDay"></label></div>`;
  if (!r) return head + `<div class="skeleton row-sk"></div>`;
  const n = (k) => r.rows.filter((x) => x.status === k).length;
  const groups = []; r.rows.forEach((x) => { let g = groups.find((y) => y.id === x.course_id); if (!g) groups.push(g = { id: x.course_id, name: x.course, teacher: x.teacher, list: [] }); g.list.push(x); });
  const pill = { absent: "red", excused: "outline", late: "gold" };
  const row = (x) => { const ph = intlPhone(x.phone); return `<div class="row spread cash-cl"><span><b>${esc(x.name)}</b> <span class="pill ${pill[x.status]}">${esc(t("att_" + x.status))}</span></span>
    <span class="row">${ph && x.status !== "late" ? `<a class="btn ghost sm" href="https://wa.me/${ph}?text=${encodeURIComponent(["de", "en"].includes(waL()) && !x.msg_lang ? ctx.tIn(waL(), "abs_wa_msg", { n: x.name, d: dmy(day) }) : absentMsg({ ...x, msg_lang: x.msg_lang || waL() }, { name: x.course }, day))}" target="_blank" rel="noopener">${icon("chat", 15)} WhatsApp</a><a class="btn ghost sm" href="tel:+${ph}" aria-label="${esc(t("pay_call"))}">${icon("phone", 15)}</a>` : ""}</span></div>`; };
  return `${head}
    <div class="tiles">
      <div class="tile red">${icon("user", 20)}<b>${n("absent") + n("excused")}</b><small>${esc(t("att_absent"))}</small></div>
      <div class="tile gold">${icon("calendar", 20)}<b>${n("late")}</b><small>${esc(t("att_late"))}</small></div>
      <div class="tile green">${icon("check", 20)}<b>${r.present}</b><small>${esc(t("att_present"))}</small></div>
    </div>
    ${(r.blocked || []).length ? `<div class="card stack"><b>${icon("lock", 16)} ${esc(t("abs_blocked_title"))}</b>${r.blocked.map((b) => `<div class="row spread cash-cl"><span>${esc(b.course)}${b.note ? `<br><small class="muted">${esc(b.note)}</small>` : ""}</span><small class="muted">${esc(b.teacher || "")}</small></div>`).join("")}</div>` : ""}
    ${r.unmarked.length ? `<div class="card stack"><b>${icon("bell", 16)} ${esc(t("abs_unmarked_title", { n: r.unmarked.length, m: r.lessons }))}</b>${r.unmarked.map((u) => `<div class="row spread cash-cl"><span>${esc(u.course)}</span><small class="muted">${esc([u.teacher, u.time].filter(Boolean).join(" · "))}</small></div>`).join("")}</div>` : ""}
    ${groups.length ? groups.map((g) => `<div class="card stack"><b>${icon("school", 16)} ${esc(g.name)}</b>${g.teacher ? `<small class="muted">${esc(g.teacher)}</small>` : ""}${g.list.map(row).join("")}</div>`).join("")
      : `<p class="muted">${esc(r.lessons && r.unmarked.length === r.lessons ? t("abs_none_marked") : t("abs_all_here"))}</p>`}`;
}

// ======================= Quittung =======================
export async function receipt(ctx, s, course) {
  const p = await ctx.act(() => ctx.api.lastPayment(s.id));
  if (!p) { toast(ctx.t("rc_none")); return; }
  const no = "GLC-" + p.paid_on.replace(/-/g, "").slice(2) + "-" + p.id.slice(0, 4).toUpperCase();
  const M = { cash: ["نقدا", "Espèces"], transfer: ["تحويل", "Virement"], card: ["بطاقة", "Carte"], other: ["أخرى", "Autre"] }[p.method] || ["", ""];
  const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${no}</title><link rel="stylesheet" href="${new URL("css/fonts.css", location.href.split("#")[0]).href}">
  <style>body{font-family:Tajawal,Arial,sans-serif;max-width:560px;margin:24px auto;padding:0 16px;color:#0e1626}h1{font-size:22px;margin:0}table{width:100%;border-collapse:collapse;margin:16px 0}td{padding:8px;border-bottom:1px solid #ddd}td.l{color:#666;width:42%}.fr{direction:ltr;text-align:left;color:#555;font-size:13px}.top{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #0e2a5c;padding-bottom:10px}.sig{margin-top:40px;display:flex;justify-content:space-between;color:#666}.no{color:#666;font-size:13px}@media print{button{display:none}}</style></head><body>
  <div class="top"><div><h1>وصل الأداء</h1><div class="fr">Reçu de paiement</div><div class="no">${no}</div></div><img src="${new URL("assets/logo-wide.jpg", location.href.split("#")[0]).href}" alt="" style="height:56px"></div>
  <table>
   <tr><td class="l">الاسم <span class="fr">Nom</span></td><td><b>${esc(s.name)}</b></td></tr>
   <tr><td class="l">المجموعة <span class="fr">Groupe</span></td><td>${esc(course?.name || "–")}</td></tr>
   <tr><td class="l">المبلغ <span class="fr">Montant</span></td><td><b>${money(p.amount)} درهم / DH</b></td></tr>
   <tr><td class="l">تاريخ الأداء <span class="fr">Payé le</span></td><td>${dmy(p.paid_on)}</td></tr>
   <tr><td class="l">عدد الأشهر <span class="fr">Mois</span></td><td>${Number(p.amount) < Number(s.monthly_fee ?? course?.price ?? 0) ? "أداء جزئي / Paiement partiel" : p.months}</td></tr>
   <tr><td class="l">طريقة الأداء <span class="fr">Mode</span></td><td>${M[0]} / ${M[1]}</td></tr>
   <tr><td class="l">موعد الأداء القادم <span class="fr">Prochaine échéance</span></td><td>${dmy(s.next_payday)}</td></tr>
  </table>
  <p>شكرا لكم! <span class="fr">Merci pour votre paiement !</span></p>
  <p class="fr">Graz Language Center · Dakhla · ${ctx.CONFIG.CONTACT_PHONES.join(" · ")}</p>
  <div class="sig"><span>التوقيع / الختم</span><span class="fr">Signature / Cachet</span></div>
  <p><button onclick="print()">طباعة / Imprimer</button></p></body></html>`;
  const w = window.open("", "_blank");
  if (w) { w.document.write(html); w.document.close(); } else toast(ctx.t("rc_popup"));
  const ph = intlPhone(s.phone);
  if (ph) ctx.S.ui.lastReceipt = { ph, text: `مركز غراتس للغات – وصل الأداء ${no}\nالاسم: ${s.name}\nالمبلغ: ${money(p.amount)} درهم\nتاريخ الأداء: ${dmy(p.paid_on)}\nموعد الأداء القادم: ${dmy(s.next_payday)}\nشكرا لكم!` };
  ctx.render();
}

export const officeActions = {
  leadF(ctx, el) { ctx.S.ui.leadF = el.dataset.k; ctx.render(); },
  leadOpen(ctx, el) { ctx.S.ui.leadOpen = ctx.S.ui.leadOpen === el.dataset.id ? null : el.dataset.id; ctx.S.ui.leadEnroll = null; ctx.render(); },
  leadEnroll(ctx, el) { ctx.S.ui.leadEnroll = el.dataset.id || null; ctx.S.ui.leadOpen = null; ctx.render(); },
  leadCourse(ctx, el) { const c = ctx.S.data.pay?.courses.find((x) => x.id === el.value); const fee = document.getElementById("lx-fee"); if (c && fee) fee.value = c.price ?? ""; },
  async leadCopyLink(ctx) { try { await navigator.clipboard.writeText(contactUrl()); toast(ctx.t("copied"), "ok"); } catch (e) { toast(ctx.t("copy_failed")); } },
  leadContacted(ctx, el) {
    window.open(el.href, "_blank", "noopener");
    const l = ctx.S.data.leads.find((x) => x.id === el.dataset.id);
    if (l && l.status === "new") ctx.api.updateLead(l.id, { status: "contacted" }).then(() => { l.status = "contacted"; ctx.S.leadBadge = ctx.S.data.leads.filter((x) => x.status === "new").length; ctx.render(); }).catch(() => {});
  },
  async leadAdd(ctx, f) {
    const v = (id) => f.querySelector("#" + id).value.trim();
    const row = await ctx.act(() => ctx.api.addLead({ name: v("la-name"), phone: v("la-phone") || null, source: v("la-src"), course_lang: v("la-lang") || null, level: v("la-level") || null, for_whom: v("la-for") || null, pref_time: v("la-time") || null, notes: v("la-notes") || null }), ctx.t("saved"));
    ctx.S.data.leads.unshift(row); ctx.S.ui.leadAddOpen = false; f.reset(); ctx.render();
  },
  async leadSave(ctx, f) {
    const id = f.dataset.id; const v = (x) => f.querySelector("#" + x).value.trim();
    const patch = { status: v("le-status"), trial_date: v("le-trial") || null, phone: v("le-phone") || null, notes: v("le-notes") || null, course_id: v("le-course") || null };
    await ctx.act(() => ctx.api.updateLead(id, patch), ctx.t("saved"));
    Object.assign(ctx.S.data.leads.find((x) => x.id === id), patch); ctx.S.ui.leadOpen = null;
    ctx.S.leadBadge = ctx.S.data.leads.filter((x) => x.status === "new").length; ctx.render();
  },
  async leadDelete(ctx, el) {
    const k = "lead" + el.dataset.id;
    if (ctx.S.ui.armed !== k) { ctx.S.ui.armed = k; ctx.render(); return; }
    ctx.S.ui.armed = null; await ctx.act(() => ctx.api.deleteLead(el.dataset.id), ctx.t("deleted"));
    ctx.S.data.leads = ctx.S.data.leads.filter((x) => x.id !== el.dataset.id); ctx.render();
  },
  leadEnrollSave: once(async (ctx, f) => {
    const l = ctx.S.data.leads.find((x) => x.id === f.dataset.id); const v = (x) => f.querySelector("#" + x).value.trim();
    const lvl = readLevel(ctx, f, "lx"); if (!lvl) return;
    const row = await ctx.act(() => ctx.api.payAddStudent({ name: l.name, phone: l.phone || null, course_id: v("lx-course") || null, monthly_fee: v("lx-fee") === "" ? null : Number(v("lx-fee")), start: v("lx-date") || todayISO(), paid: f.querySelector("#lx-paid").checked, notes: l.notes || null, ...lvl }));
    const ins = Number(v("lx-ins")); const d = ctx.S.data.pay;
    if (f.querySelector("#lx-paid").checked && d) d.income += Number(row.monthly_fee || 0);
    if (ins > 0) { await ctx.act(async () => { await ctx.api.addExtra({ kind: "insurance", name: row.name, amount: ins, student_id: row.id, paid_on: todayISO() }); await ctx.api.payDetails(row.id, { insurance: String(ins) }); }); row.insurance = String(ins); if (d) d.income += ins; }
    await ctx.act(() => ctx.api.updateLead(l.id, { status: "enrolled", registry_student_id: row.id }), ctx.t("lead_enrolled"));
    l.status = "enrolled"; l.registry_student_id = row.id; ctx.S.data.pay?.students.push(row); ctx.S.ui.leadEnroll = null;
    ctx.S.leadBadge = ctx.S.data.leads.filter((x) => x.status === "new").length; ctx.render();
  }),
  cashDay(ctx, el) { ctx.S.ui.cashDay = el.value || todayISO(); ctx.S.data.cash = null; loadCash(ctx); ctx.render(); },
  absDay(ctx, el) { ctx.S.ui.absDay = el.value || null; ctx.S.data.absent = null; loadAbsent(ctx); ctx.render(); },
  cashForm(ctx, el) { ctx.S.ui.cashForm = ctx.S.ui.cashForm === el.dataset.k ? null : el.dataset.k; ctx.render(); },
  cashOut: once(async (ctx, f) => {
    const { t } = ctx; const amount = Number(f.querySelector("#co-amt").value); const kind = f.querySelector("#co-kind").value;
    const who = f.querySelector("#co-who").value.trim(); const why = f.querySelector("#co-why").value.trim();
    if (!(amount > 0) || !who) { toast(t("cash_fill"), "bad"); return; }
    if (kind === "other" && !why) { toast(t("cash_fill_why"), "bad"); return; }
    await ctx.act(() => ctx.api.addCashMovement({ kind, amount, who, why, day: ctx.S.ui.cashDay || todayISO() }), t("saved"));
    ctx.S.ui.cashForm = null; ctx.S.data.cash = null; loadCash(ctx); ctx.render();
  }),
  async cashVoid(ctx, el) {
    const k = "cv" + el.dataset.id; if (ctx.S.ui.armed !== k) { ctx.S.ui.armed = k; ctx.render(); return; }
    ctx.S.ui.armed = null; await ctx.act(() => ctx.api.voidCashMovement(el.dataset.id), ctx.t("saved")); ctx.S.data.cash = null; loadCash(ctx); ctx.render();
  },
  cashCount: once(async (ctx, f) => {
    const { t } = ctx; const raw = f.querySelector("#cn-amt").value; const amount = Number(raw);
    if (raw === "" || !(amount >= 0)) { toast(t("cash_fill"), "bad"); return; }
    const r = await ctx.act(() => ctx.api.recordCashCount(amount, f.querySelector("#cn-why").value.trim()));
    const d = Number(r.counted) - Number(r.expected);
    if (!ctx.S.me.can_finance) toast(t("saved"), "ok"); else toast(d === 0 ? t("cash_diff_ok") : t("cash_diff", { a: signed(d) }), d === 0 ? "ok" : "bad");
    ctx.S.ui.cashForm = null; ctx.S.data.cash = null; loadCash(ctx); ctx.render();
  }),
  cashOpen: once(async (ctx, f) => {
    const raw = f.querySelector("#cs-amt").value; const amount = Number(raw); const day = f.querySelector("#cs-day").value;
    if (raw === "" || !(amount >= 0) || !day) { toast(ctx.t("cash_fill"), "bad"); return; }
    await ctx.act(() => ctx.api.setCashOpening(amount, day), ctx.t("saved"));
    ctx.S.ui.cashForm = null; ctx.S.data.cash = null; loadCash(ctx); ctx.render();
  }),
  async extraDel(ctx, el) {
    const k = "ex" + el.dataset.id; if (ctx.S.ui.armed !== k) { ctx.S.ui.armed = k; ctx.render(); return; }
    ctx.S.ui.armed = null; const amt = Number(ctx.S.data.cash?.payments.find((p) => p.id === el.dataset.id)?.amount || 0);
    await ctx.act(() => ctx.api.deleteExtra(el.dataset.id), ctx.t("deleted")); ctx.S.data.payReport = null; if (ctx.S.data.pay) ctx.S.data.pay.income -= amt; ctx.S.data.cash = null; loadCash(ctx); ctx.render();
  },
  async cashClose(ctx, f) {
    const c = ctx.S.data.cash; const day = ctx.S.ui.cashDay || todayISO(); const mine = c.payments.filter((p) => p.created_by === ctx.S.me.id);
    const cash = mine.filter((p) => p.method === "cash").reduce((s, p) => s + Number(p.amount), 0);
    await ctx.act(() => ctx.api.saveClosing({ day, cash_total: cash, other_total: mine.reduce((s, p) => s + Number(p.amount), 0) - cash, payments: mine.length, note: f.querySelector("#cc-note").value.trim() || null }), ctx.t("saved"));
    ctx.S.data.cash = null; loadCash(ctx);
  },
  async cashConfirm(ctx, el) { await ctx.act(() => ctx.api.confirmClosing(el.dataset.id), ctx.t("saved")); ctx.S.data.cash = null; loadCash(ctx); },
  async payReceipt(ctx, el) {
    const d = ctx.S.data.pay; const s = d.students.find((x) => x.id === el.dataset.id); if (!s) return;
    await receipt(ctx, s, d.courses.find((c) => c.id === s.course_id));
  },
  receiptWa(ctx) { const r = ctx.S.ui.lastReceipt; if (!r) return; window.open(`https://wa.me/${r.ph}?text=${encodeURIComponent(r.text)}`, "_blank", "noopener"); ctx.S.ui.lastReceipt = null; ctx.render(); },
  receiptClose(ctx) { ctx.S.ui.lastReceipt = null; ctx.render(); },
};

// ======================= Statistik (nur volle Freigabe) =======================
export function loadStats(ctx) { return ctx.load("stats", () => ctx.api.monthlyStats(6)); }
export function statsTab(ctx) {
  const { t, S } = ctx; const st = S.data.stats;
  if (!st) return `<div class="skeleton row-sk"></div><div class="skeleton row-sk"></div>`;
  const ms = st.months || []; const cur = ms[ms.length - 1] || {}; const prev = ms[ms.length - 2] || {};
  const lbl = (m) => new Date(m + "-15T12:00:00").toLocaleDateString(loc(), { month: "short", year: "2-digit" });
  const delta = (a, b, money_, inv) => { const d = (Number(a) || 0) - (Number(b) || 0); if (!d) return `<span class="muted">±0</span>`; return `<span class="${(d > 0) !== !!inv ? "pos" : "neg"}">${d > 0 ? "▲" : "▼"} ${money_ ? money(Math.abs(d)) + " DH" : Math.abs(d)}</span>`; };
  const conv = (m) => m.leads ? Math.round(m.leads_enrolled / m.leads * 100) + "%" : "–";
  const maxInc = Math.max(1, ...ms.map((m) => Number(m.income) || 0));
  const groups = st.groups || [];
  return `
    <p class="muted small">${esc(t("st_hint"))}</p>
    <div class="tiles st-tiles">
      <div class="tile green">${icon("wallet", 20)}<b>${money(cur.income)} DH</b><small>${esc(t("st_income"))} · ${delta(cur.income, prev.income, true)}</small></div>
      <div class="tile">${icon("users", 20)}<b>${st.active}</b><small>${esc(t("st_active"))}</small></div>
      <div class="tile green">${icon("plus", 20)}<b>${cur.new_students || 0}</b><small>${esc(t("st_new"))} · ${delta(cur.new_students, prev.new_students)}</small></div>
      <div class="tile red">${icon("close", 20)}<b>${cur.deactivated || 0}</b><small>${esc(t("st_left"))} · ${delta(cur.deactivated, prev.deactivated, false, true)}</small></div>
      <div class="tile gold">${icon("send", 20)}<b>${cur.leads || 0}</b><small>${esc(t("st_leads"))} · ${esc(t("st_conv", { p: conv(cur) }))}</small></div>
    </div>
    <div class="card stack">
      <b>${icon("chart", 16)} ${esc(t("st_months"))}</b>
      <div class="tt-wrap"><table class="fin-table st-table"><thead><tr><th>${esc(t("month_lbl"))}</th><th class="num">${esc(t("st_income"))}</th><th class="num">${esc(t("st_new"))}</th><th class="num">${esc(t("st_left"))}</th><th class="num">${esc(t("st_leads"))}</th><th class="num">${esc(t("st_conv_short"))}</th></tr></thead><tbody>
        ${ms.slice().reverse().map((m) => `<tr><td class="nowrap">${esc(lbl(m.month))}</td><td class="num"><span class="st-bar"><i style="width:${Math.round((Number(m.income) || 0) / maxInc * 100)}%"></i></span> ${money(m.income)}</td><td class="num">${m.new_students}</td><td class="num">${m.deactivated}</td><td class="num">${m.leads}</td><td class="num">${conv(m)}</td></tr>`).join("")}
      </tbody></table></div>
    </div>
    <div class="card stack">
      <b>${icon("school", 16)} ${esc(t("st_groups"))}</b>
      ${groups.map((g) => { const pct = g.capacity ? Math.min(100, Math.round(g.active / g.capacity * 100)) : null; return `<div class="st-group"><span><b>${esc(g.name)}</b><small class="muted"> ${esc(g.room || "")}</small></span><span class="st-cap"><span class="pc-bar"><i style="width:${pct ?? 0}%"></i></span><b dir="ltr">${g.active}${g.capacity ? " / " + g.capacity : ""}</b>${pct != null && pct >= 100 ? `<span class="pill red">${esc(t("cap_full"))}</span>` : ""}</span></div>`; }).join("")}
      <small class="muted">${esc(t("st_cap_hint"))}</small>
    </div>`;
}

// ======================= App-Zugänge für eine ganze Gruppe =======================
const famUrl = (token) => `${location.origin}${location.pathname}#invite=${token}`;
export function famPanel(ctx, courseId) {
  const { t, S } = ctx; const r = S.ui.famInv;
  const btn = `<button class="btn ghost sm" data-act="famImport" data-id="${esc(courseId)}" ${S.ui.famBusy ? "disabled" : ""}>${icon("users", 15)} ${esc(S.ui.famBusy ? t("fam_busy") : t("fam_btn"))}</button>`;
  if (!r || r.course !== courseId) return `<div class="fam-box"><small class="muted">${esc(t("fam_hint"))}</small> ${btn}</div>`;
  const todo = r.list.filter((x) => x.token); const done = r.list.filter((x) => x.active); const err = r.list.filter((x) => x.error);
  return `
  <div class="card stack invite-panel">
    <div class="row spread"><b>${icon("send", 16)} ${esc(t("fam_title", { n: todo.length }))}</b><button class="icon-btn" data-act="famClose" aria-label="${esc(t("cancel"))}">${icon("close", 18)}</button></div>
    <small class="muted">${esc(t("fam_panel_hint"))}</small>
    ${todo.map((x, i) => `<div class="invite-row"><div class="row spread"><span><b>${esc(x.name)}</b><br><small class="muted" dir="ltr">@${esc(x.username)}${x.phone ? " · " + esc(x.phone) : ""}</small></span>${x.created ? `<span class="pill green">${esc(t("invite_new"))}</span>` : ""}</div>
      <div class="row wrap">${x.phone ? `<button class="btn green-btn sm" data-act="famWa" data-i="${i}">${icon("chat", 15)} WhatsApp</button>` : `<small class="muted">${esc(t("pay_no_phone"))}</small>`}<button class="btn ghost sm" data-act="famCopy" data-i="${i}">${icon("letter", 15)} ${esc(t("copy"))}</button></div></div>`).join("")}
    ${done.length ? `<small class="muted">${icon("check", 12)} ${esc(t("fam_already", { n: done.length }))}: ${done.map((x) => esc(x.name)).join(", ")}</small>` : ""}
    ${err.length ? `<small class="bad">${esc(t("fam_errors", { n: err.length }))}: ${err.map((x) => esc(x.name) + " (" + esc(x.error) + ")").join(", ")}</small>` : ""}
  </div>`;
}
function famText(ctx, x) {
  return ctx.tIn("ar", "fam_invite_msg", { n: x.name, u: x.username, link: famUrl(x.token) });
}
export const famActions = {
  async famImport(ctx, el) {
    ctx.S.ui.famBusy = true; ctx.render();
    try { const list = await ctx.act(() => ctx.api.importCourseStudents(el.dataset.id)); ctx.S.ui.famInv = { course: el.dataset.id, list: list.filter((x) => !x.error || true) }; }
    catch (e) { /* Meldung kam schon */ }
    ctx.S.ui.famBusy = false; ctx.render();
  },
  famClose(ctx) { ctx.S.ui.famInv = null; ctx.render(); },
  famWa(ctx, el) {
    const x = ctx.S.ui.famInv.list.filter((y) => y.token)[Number(el.dataset.i)]; if (!x) return;
    let d = String(x.phone || "").replace(/\D/g, ""); if (d.startsWith("00")) d = d.slice(2); if (d.length === 10 && d.startsWith("0")) d = "212" + d.slice(1); else if (d.length === 9 && /^[5-7]/.test(d)) d = "212" + d;
    window.open(`https://wa.me/${d}?text=${encodeURIComponent(famText(ctx, x))}`, "_blank", "noopener");
  },
  async famCopy(ctx, el) {
    const x = ctx.S.ui.famInv.list.filter((y) => y.token)[Number(el.dataset.i)]; if (!x) return;
    try { await navigator.clipboard.writeText(famText(ctx, x)); toast(ctx.t("copied"), "ok"); } catch (e) { toast(ctx.t("copy_failed")); }
  },
};
