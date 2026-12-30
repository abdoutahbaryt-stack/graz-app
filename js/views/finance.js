// Finanzen – nur für den Besitzer. Kursgebühren, Zahlungen, Fälligkeiten, Erinnerungen, Export für Google Sheets.
import { esc, icon, avatar, fmtDate, todayISO, loc, toast, downloadFile } from "../ui.js";
import { lang } from "../i18n.js";

export function enter(ctx) { ctx.load("fin", () => ctx.api.financeData()); }

// ---------- Rechnen mit Monaten ----------
const monthStart = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
function addMonths(iso, n) { const d = new Date(iso.slice(0, 10) + "T12:00:00"); d.setDate(1); d.setMonth(d.getMonth() + n); return monthStart(d); }
const money = (v) => new Intl.NumberFormat(loc(), { style: "currency", currency: "MAD", maximumFractionDigits: 0 }).format(Number(v) || 0);
const monthLabel = (iso) => new Date(iso.slice(0, 10) + "T12:00:00").toLocaleDateString(loc(), { month: "long", year: "numeric" });

function rows(ctx) {
  const d = ctx.S.data.fin; if (!d) return [];
  const td = todayISO(); const soon = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  return d.students.map((s) => {
    const fee = d.fees.find((f) => f.student_id === s.id);
    const pays = d.payments.filter((p) => p.student_id === s.id);
    const until = pays.reduce((m, p) => { const e = addMonths(p.period_start, p.months); return !m || e > m ? e : m; }, null); // erster NICHT bezahlter Monat
    let status = "nofee";
    if (fee && Number(fee.monthly_fee) > 0) status = !until || until <= td ? "overdue" : until <= soon ? "soon" : "paid";
    return { ...s, fee, pays, until, status, parents: d.parent_links.filter((l) => l.child_id === s.id).map((l) => l.parent_id) };
  });
}
const STATUS = { paid: ["green", "fin_paid"], soon: ["gold", "fin_soon"], overdue: ["red", "fin_overdue"], nofee: ["outline", "fin_nofee"] };

function detail(ctx, r) {
  const { t, S, courseName } = ctx; const next = r.until || monthStart();
  return `
  <div class="card fin-detail">
    <div class="row spread"><div class="row">${avatar(r.display_name, "student", 44)}<div><h3>${esc(r.display_name)}</h3><small class="muted">${r.course_ids.map(courseName).map(esc).join(", ") || "–"}</small></div></div>
      <button class="icon-btn" data-act="finClose" aria-label="${esc(t("cancel"))}">${icon("close")}</button></div>
    <div class="row wrap"><span class="pill ${STATUS[r.status][0]}">${esc(t(STATUS[r.status][1]))}</span>${r.until ? `<span class="muted small">${esc(t("fin_paid_until", { m: monthLabel(addMonths(r.until, -1)) }))}</span>` : ""}</div>

    <form class="grid3 fin-fee" data-form="finFee">
      <label for="ff-fee">${esc(t("fin_monthly_fee"))} (MAD)<input id="ff-fee" data-p type="number" min="0" step="10" inputmode="decimal" value="${esc(r.fee?.monthly_fee ?? "")}"></label>
      <label for="ff-note">${esc(t("fin_note"))}<input id="ff-note" data-p maxlength="120" value="${esc(r.fee?.note || "")}"></label>
      <button class="btn ghost" type="submit">${esc(t("save"))}</button>
    </form>

    <form class="stack fin-pay" data-form="finPay">
      <h3>${icon("plus", 18)} ${esc(t("fin_new_payment"))}</h3>
      <div class="grid3">
        <label for="fp-amount">${esc(t("fin_amount"))} (MAD)<input id="fp-amount" data-p type="number" min="0" step="10" inputmode="decimal" value="${esc(r.fee?.monthly_fee ?? "")}" required></label>
        <label for="fp-date">${esc(t("fin_paid_on"))}<input id="fp-date" data-p type="date" value="${todayISO()}" required></label>
        <label for="fp-start">${esc(t("fin_for_month"))}<input id="fp-start" data-p type="month" value="${next.slice(0, 7)}" required></label>
        <label for="fp-months">${esc(t("fin_months"))}<select id="fp-months" data-p>${[1, 2, 3, 6, 12].map((n) => `<option value="${n}">${n}</option>`).join("")}</select></label>
        <label for="fp-method">${esc(t("fin_method"))}<select id="fp-method" data-p>${["cash", "transfer", "card", "other"].map((m) => `<option value="${m}">${esc(t("fin_m_" + m))}</option>`).join("")}</select></label>
        <label for="fp-note">${esc(t("fin_note"))}<input id="fp-note" data-p maxlength="120"></label>
      </div>
      <button class="btn red" type="submit">${icon("check", 18)} ${esc(t("fin_record"))}</button>
    </form>

    <div class="row wrap">
      <button class="btn gold" data-act="finRemind" data-id="${esc(r.id)}">${icon("bell", 18)} ${esc(t("fin_remind"))}</button>
      <small class="muted">${esc(r.parents.length ? t("fin_remind_parents", { n: r.parents.length }) : t("fin_remind_student"))}</small>
    </div>

    <h3>${esc(t("fin_history"))}</h3>
    ${r.pays.length ? `<div class="tt-wrap"><table class="fin-table"><thead><tr><th>${esc(t("fin_paid_on"))}</th><th>${esc(t("fin_period"))}</th><th>${esc(t("fin_amount"))}</th><th>${esc(t("fin_method"))}</th><th></th></tr></thead><tbody>
      ${r.pays.map((p) => `<tr><td>${esc(fmtDate(p.paid_on, { day: "numeric", month: "short", year: "numeric" }))}</td><td>${esc(monthLabel(p.period_start))}${p.months > 1 ? ` +${p.months - 1}` : ""}</td><td class="num">${esc(money(p.amount))}</td><td>${esc(t("fin_m_" + p.method))}${p.note ? `<br><small class="muted">${esc(p.note)}</small>` : ""}</td>
        <td class="nowrap"><button class="icon-btn subtle" data-act="finReceipt" data-id="${esc(p.id)}" title="${esc(t("fin_receipt"))}" aria-label="${esc(t("fin_receipt"))}">${icon("letter", 18)}</button><button class="icon-btn subtle" data-act="finSendReceipt" data-id="${esc(p.id)}" title="${esc(t("fin_send_receipt"))}" aria-label="${esc(t("fin_send_receipt"))}">${icon("send", 18)}</button><button class="icon-btn subtle" data-act="finDelPay" data-id="${esc(p.id)}" aria-label="${esc(t("delete"))}">${icon(S.ui.armed === "pay" + p.id ? "check" : "trash", 18)}</button></td></tr>`).join("")}
    </tbody></table></div>` : `<p class="muted">${esc(t("fin_no_payments"))}</p>`}
  </div>`;
}

export function html(ctx) {
  const { t, S, courseName } = ctx;
  if (!S.me.can_finance) return `<div class="page"><div class="empty">${icon("lock", 40)}<p>${esc(t("err_denied"))}</p></div></div>`;
  const d = S.data.fin; const all = rows(ctx);
  const cm = monthStart().slice(0, 7);
  const income = d ? d.payments.filter((p) => p.paid_on.slice(0, 7) === cm).reduce((s, p) => s + Number(p.amount), 0) : 0;
  const count = (k) => all.filter((r) => r.status === k).length;
  const f = S.ui.finFilter || ""; const q = (S.ui.finQ || "").toLowerCase();
  const shown = all.filter((r) => (!f || r.status === f) && (!q || r.display_name.toLowerCase().includes(q))).sort((a, b) => ["overdue", "soon", "nofee", "paid"].indexOf(a.status) - ["overdue", "soon", "nofee", "paid"].indexOf(b.status));
  const open = all.find((r) => r.id === S.ui.finOpen);
  return `
  <div class="page finance">
    <div class="row spread wrap"><h1 class="page-title">${icon("wallet", 26)} ${esc(t("finance"))}</h1><span class="pill outline">${icon("lock", 12)} ${esc(t("fin_owner_only"))}</span></div>
    ${!d ? `<div class="skeleton row-sk"></div>` : `
    <div class="tiles">
      <div class="tile navy">${icon("wallet", 20)}<b>${esc(money(income))}</b><small>${esc(t("fin_income_month"))}</small></div>
      <button class="tile green ${f === "paid" ? "on" : ""}" data-act="finFilter" data-k="paid">${icon("check", 20)}<b>${count("paid")}</b><small>${esc(t("fin_paid"))}</small></button>
      <button class="tile gold ${f === "soon" ? "on" : ""}" data-act="finFilter" data-k="soon">${icon("bell", 20)}<b>${count("soon")}</b><small>${esc(t("fin_soon"))}</small></button>
      <button class="tile red ${f === "overdue" ? "on" : ""}" data-act="finFilter" data-k="overdue">${icon("calendar", 20)}<b>${count("overdue")}</b><small>${esc(t("fin_overdue"))}</small></button>
    </div>
    ${open ? detail(ctx, open) : ""}
    <div class="row wrap">
      <input id="fin-q" data-p data-change="finQ" placeholder="${esc(t("search"))}" class="w-auto grow" autocomplete="off">
      <div class="chips">${["", "overdue", "soon", "paid", "nofee"].map((k) => `<button class="chip ${f === k ? "on" : ""}" data-act="finFilter" data-k="${k}">${esc(k ? t(STATUS[k][1]) : t("all"))}</button>`).join("")}</div>
    </div>
    ${shown.length ? `<div class="list">${shown.map((r) => `
      <button class="item fin-row ${r.id === S.ui.finOpen ? "sel" : ""}" data-act="finOpen" data-id="${esc(r.id)}">
        <span class="status-dot ${r.status}"></span>
        <span class="grow"><b>${esc(r.display_name)}</b><small class="muted">${r.course_ids.map(courseName).map(esc).join(", ") || "–"}</small></span>
        <span class="fin-right"><b class="num">${r.fee ? esc(money(r.fee.monthly_fee)) : "–"}</b><small class="muted">${r.until ? esc(t("fin_due_from", { d: fmtDate(r.until, { day: "numeric", month: "short" }) })) : esc(t(STATUS[r.status][1]))}</small></span>
      </button>`).join("")}</div>` : `<div class="empty"><p>${esc(t("no_users"))}</p></div>`}

    <section class="card">
      <h2>${icon("download", 20)} ${esc(t("fin_export"))}</h2>
      <p class="muted small">${esc(t("fin_export_hint"))}</p>
      <div class="row wrap"><button class="btn red" data-act="finBackup">${icon("shield", 18)} ${esc(t("backup_all"))}</button></div>
      <p class="muted small">${esc(t("backup_hint"))}</p>
      <div class="row wrap"><button class="btn" data-act="finCsv" data-k="overview">${icon("download", 18)} ${esc(t("fin_export_overview"))}</button><button class="btn ghost" data-act="finCsv" data-k="payments">${icon("download", 18)} ${esc(t("fin_export_payments"))}</button></div>
    </section>`}
  </div>`;
}

function csv(rowsArr) {
  const cell = (v) => { const s = String(v ?? ""); return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return "﻿" + rowsArr.map((r) => r.map(cell).join(",")).join("\n");
}
const download = (name, text) => downloadFile(name, text, "text/csv;charset=utf-8");
const RECEIPT = {
  de: { t: "Quittung", no: "Nr.", d: "Datum", n: "Name", a: "Betrag", p: "Zeitraum", m: "Zahlungsart", thanks: "Vielen Dank für Ihre Zahlung!", sign: "Unterschrift / Stempel", msg: "Zahlungsbestätigung: {amount} für {name} ({period}) am {date} erhalten. Vielen Dank! – Graz Language Center" },
  en: { t: "Receipt", no: "No.", d: "Date", n: "Name", a: "Amount", p: "Period", m: "Method", thanks: "Thank you for your payment!", sign: "Signature / stamp", msg: "Payment confirmation: {amount} for {name} ({period}) received on {date}. Thank you! – Graz Language Center" },
  fr: { t: "Reçu", no: "N°", d: "Date", n: "Nom", a: "Montant", p: "Période", m: "Mode de paiement", thanks: "Merci pour votre paiement !", sign: "Signature / cachet", msg: "Confirmation de paiement : {amount} pour {name} ({period}) reçu le {date}. Merci ! – Graz Language Center" },
  ar: { t: "وصل أداء", no: "رقم", d: "التاريخ", n: "الاسم", a: "المبلغ", p: "الفترة", m: "طريقة الدفع", thanks: "شكرا على أدائكم!", sign: "التوقيع / الختم", msg: "تأكيد الأداء: تم استلام {amount} عن {name} ({period}) بتاريخ {date}. شكرا لكم! – مركز غراتس للغات" },
};
function periodText(p, l) {
  const f = (iso) => new Date(iso + "T12:00:00").toLocaleDateString({ de: "de-AT", en: "en-GB", fr: "fr-FR", ar: "ar-MA" }[l], { month: "long", year: "numeric" });
  return p.months > 1 ? `${f(p.period_start)} – ${f(addMonths(p.period_start, p.months - 1))}` : f(p.period_start);
}
function receiptHtml(ctx, p, r) {
  const l = lang(); const R = RECEIPT[l]; const dir = l === "ar" ? "rtl" : "ltr";
  const dt = new Date(p.paid_on + "T12:00:00").toLocaleDateString(loc(), { day: "numeric", month: "long", year: "numeric" });
  const row = (k, v) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`;
  return `<!doctype html><html lang="${l}" dir="${dir}"><head><meta charset="utf-8"><title>${esc(R.t)} ${esc(p.id.slice(0, 8).toUpperCase())}</title>
  <style>body{font:15px/1.5 system-ui,sans-serif;color:#121a2b;max-width:620px;margin:30px auto;padding:0 20px}img{width:200px}h1{color:#13305e;margin:10px 0}
  .stripe{height:2px;background:#062a55;margin:10px 0 20px}table{width:100%;border-collapse:collapse}th,td{text-align:start;padding:10px;border-bottom:1px solid #e3e8f1}th{color:#66708a;width:40%}
  .amount{font-size:26px;font-weight:800;color:#13305e}.sign{margin-top:60px;border-top:1px solid #121a2b;width:240px;padding-top:6px;color:#66708a}@media print{button{display:none}}</style></head>
  <body><img src="${location.origin}${location.pathname.replace(/[^/]*$/, "")}assets/logo-wide.jpg" alt=""><div class="stripe"></div><h1>${esc(R.t)}</h1>
  <table>${row(R.no, p.id.slice(0, 8).toUpperCase())}${row(R.d, dt)}${row(R.n, r.display_name)}<tr><th>${esc(R.a)}</th><td class="amount">${esc(money(p.amount))}</td></tr>${row(R.p, periodText(p, l))}${row(R.m, ctx.t("fin_m_" + p.method))}</table>
  <p>${esc(R.thanks)}</p><p>${esc(ctx.CONFIG.SCHOOL_NAME)} · ${esc(ctx.CONFIG.SCHOOL_CITY)} · ${esc(ctx.CONFIG.CONTACT_PHONES.join(" · "))}</p><div class="sign">${esc(R.sign)}</div>
  <p><button onclick="print()">🖨 PDF / Print</button></p><script>setTimeout(()=>print(),400)<\/script></body></html>`;
}

const REMIND = {
  de: "Guten Tag! Eine freundliche Erinnerung: Die Kursgebühr für {name} ({amount}) ist ab {date} fällig. Vielen Dank! – Graz Language Center",
  en: "Hello! A friendly reminder: the course fee for {name} ({amount}) is due from {date}. Thank you! – Graz Language Center",
  fr: "Bonjour ! Petit rappel : les frais de cours de {name} ({amount}) sont dus à partir du {date}. Merci ! – Graz Language Center",
  ar: "السلام عليكم! تذكير لطيف: رسوم الدورة الخاصة بـ {name} ({amount}) مستحقة ابتداء من {date}. شكرا لكم! – مركز غراتس للغات",
};

export const actions = {
  finFilter(ctx, el) { ctx.S.ui.finFilter = ctx.S.ui.finFilter === el.dataset.k ? "" : el.dataset.k; ctx.render(); },
  finQ(ctx, el) { ctx.S.ui.finQ = el.value; ctx.render(); },
  finOpen(ctx, el) { ctx.S.ui.finOpen = el.dataset.id; ctx.render(); window.scrollTo({ top: 0, behavior: "smooth" }); },
  finClose(ctx) { ctx.S.ui.finOpen = null; ctx.render(); },
  async finFee(ctx, f) {
    const fee = Number(f.querySelector("#ff-fee").value) || 0;
    await ctx.act(() => ctx.api.saveFee(ctx.S.ui.finOpen, { monthly_fee: fee, note: f.querySelector("#ff-note").value.trim() }), ctx.t("saved")); enter(ctx);
  },
  async finPay(ctx, f) {
    const v = (id) => f.querySelector("#" + id).value.trim();
    const p = { student_id: ctx.S.ui.finOpen, amount: Number(v("fp-amount")) || 0, paid_on: v("fp-date"), period_start: v("fp-start") + "-01", months: Number(v("fp-months")) || 1, method: v("fp-method"), note: v("fp-note") || null };
    if (!p.amount) { toast(ctx.t("err_required"), "bad"); return; }
    await ctx.act(() => ctx.api.addPayment(p), ctx.t("fin_recorded")); f.querySelector("#fp-note").value = ""; enter(ctx);
  },
  async finDelPay(ctx, el) {
    const key = "pay" + el.dataset.id;
    if (ctx.S.ui.armed !== key) { ctx.S.ui.armed = key; toast(ctx.t("tap_again_delete")); setTimeout(() => { if (ctx.S.ui.armed === key) { ctx.S.ui.armed = null; ctx.render(); } }, 3500); return ctx.render(); }
    ctx.S.ui.armed = null; await ctx.act(() => ctx.api.deletePayment(el.dataset.id), ctx.t("deleted")); enter(ctx);
  },
  async finRemind(ctx, el) {
    const r = rows(ctx).find((x) => x.id === el.dataset.id); if (!r) return;
    const to = r.parents.length ? r.parents : [r.id];
    const langs = await ctx.api.userLangs(to).catch(() => ({}));
    const date = r.until || monthStart();
    await ctx.act(async () => {
      for (const pid of to) {
        const l = langs[pid] in REMIND ? langs[pid] : "ar";
        const text = REMIND[l].replace("{name}", r.display_name).replace("{amount}", r.fee ? money(r.fee.monthly_fee) : "–").replace("{date}", new Date(date + "T12:00:00").toLocaleDateString({ de: "de-AT", en: "en-GB", fr: "fr-FR", ar: "ar-MA" }[l], { day: "numeric", month: "long" }));
        const conv = await ctx.api.startDirect(pid); await ctx.api.sendMessage(conv, text);
      }
    }, ctx.t("fin_reminded"));
  },
  finReceipt(ctx, el) {
    const all = rows(ctx); const p = ctx.S.data.fin.payments.find((x) => x.id === el.dataset.id); const r = all.find((x) => x.id === p.student_id);
    const w = window.open("", "_blank"); if (!w) { toast(ctx.t("err_popup"), "bad"); return; }
    w.document.write(receiptHtml(ctx, p, r)); w.document.close();
  },
  async finSendReceipt(ctx, el) {
    const all = rows(ctx); const p = ctx.S.data.fin.payments.find((x) => x.id === el.dataset.id); const r = all.find((x) => x.id === p.student_id);
    const to = r.parents.length ? r.parents : [r.id]; const langs = await ctx.api.userLangs(to).catch(() => ({}));
    await ctx.act(async () => {
      for (const pid of to) {
        const l = langs[pid] in RECEIPT ? langs[pid] : "ar";
        const date = new Date(p.paid_on + "T12:00:00").toLocaleDateString({ de: "de-AT", en: "en-GB", fr: "fr-FR", ar: "ar-MA" }[l], { day: "numeric", month: "long" });
        const text = RECEIPT[l].msg.replace("{amount}", money(p.amount)).replace("{name}", r.display_name).replace("{period}", periodText(p, l)).replace("{date}", date);
        const conv = await ctx.api.startDirect(pid); await ctx.api.sendMessage(conv, text);
      }
    }, ctx.t("fin_receipt_sent"));
  },
  async finBackup(ctx) {
    const data = await ctx.act(() => ctx.api.backup());
    downloadFile(`graz-backup-${todayISO()}.json`, JSON.stringify(data, null, 1));
    toast(ctx.t("backup_done"), "ok");
  },
  finCsv(ctx, el) {
    const all = rows(ctx); const d = ctx.S.data.fin; const day = todayISO();
    if (el.dataset.k === "overview") {
      download(`graz-zahlungsstand-${day}.csv`, csv([["Name", "Benutzername", "Kurse", "Monatsgebühr (MAD)", "Bezahlt bis einschließlich", "Nächste Fälligkeit", "Status", "Notiz"],
        ...all.map((r) => [r.display_name, r.username, r.course_ids.map(ctx.courseName).join(" | "), r.fee?.monthly_fee ?? "", r.until ? addMonths(r.until, -1).slice(0, 7) : "", r.until || "", ctx.t(STATUS[r.status][1]), r.fee?.note || ""])]));
    } else {
      const nameOf = Object.fromEntries(d.students.map((s) => [s.id, s.display_name]));
      download(`graz-zahlungen-${day}.csv`, csv([["Datum", "Name", "Betrag (MAD)", "Ab Monat", "Monate", "Zahlungsart", "Notiz"],
        ...d.payments.map((p) => [p.paid_on, nameOf[p.student_id] || "", p.amount, p.period_start.slice(0, 7), p.months, ctx.t("fin_m_" + p.method), p.note || ""])]));
    }
    toast(ctx.t("fin_exported"), "ok");
  },
};
